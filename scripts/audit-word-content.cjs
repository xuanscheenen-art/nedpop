// Runs the example / memory-bubble / memory-path generators for every word and
// writes what learners would see, so two runs (before/after a rule change) can be diffed.
// Usage: OUT=word-content.json node scripts/audit-word-content.cjs  (needs the typescript package)
const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const originalResolveFilename = Module._resolveFilename;

require.extensions[".ts"] = function compileTs(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

Module._resolveFilename = function resolveAlias(request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    return originalResolveFilename.call(this, path.join(root, request.slice(2)), parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

const { wordItems } = require("@/data/vocabularyPlan");
const { dailyWordPacks } = require("@/data/dailyWordPacks");
const { generateExamplesForWord } = require("@/lib/exampleSentenceGenerator");
const { memoryAssociationsFor } = require("@/lib/wordAssociations");
const { generateMemoryPath } = require("@/lib/memoryPathEngine");
const { checkMemoryPathQuality } = require("@/lib/checkMemoryPathQuality");
const { getEffectiveWordBubble } = require("@/lib/contentStore");

const packsByWord = new Map();
for (const p of dailyWordPacks) {
  const ids = [...(p.newWords||[]), ...(p.reviewWords||[]), ...(p.recognitionWords||[])].map(w => w.wordId);
  for (const id of ids) { if (!packsByWord.has(id)) packsByWord.set(id, []); packsByWord.get(id).push(p); }
}
const sig = (mp) => JSON.stringify([mp.strategy, mp.memoryHookZh, (mp.steps||[]).map(s=>s.contentZh), (mp.outputSentences||[]).map(s=>s.dutch), (mp.phraseChunks||[]).map(c=>c.dutch)]);
const rows = [];
const t0 = Date.now();
for (const word of wordItems) {
  const r = { id: word.id, dutch: word.dutch, level: word.level, theme: word.theme };
  try {
    const ex = generateExamplesForWord(word);
    r.examples = ex.map(e => ({ d: e.dutch, zh: e.meaningZh, type: e.type, conf: e.confidence, review: e.needsHumanReview, issues: e.qualityIssues, tpl: e.templateId }));
    const assoc = memoryAssociationsFor(word, wordItems, 8);
    r.assoc = assoc.map(a => ({ d: a.dutch, type: a.type, zh: a.reason?.zh }));
    const bubble = getEffectiveWordBubble(word.id);
    const packs = packsByWord.get(word.id) || [];
    const paths = (packs.length ? packs : [{ phraseChunks: [] }]).map(p => generateMemoryPath(word, { allWords: wordItems, phraseChunks: p.phraseChunks, examples: bubble?.exampleSentences }));
    const sigs = new Set(paths.map(sig));
    r.packCount = packs.length; r.pathVariants = sigs.size;
    const mp = paths[0];
    r.path = { strategy: mp.strategy, hook: mp.memoryHookZh, expl: mp.explanationZh, steps: (mp.steps||[]).map(s=>`${s.labelZh}: ${s.contentZh}${s.dutchExample? ' | '+s.dutchExample:''}`), out: (mp.outputSentences||[]).map(s=>s.dutch), chunks: (mp.phraseChunks||[]).map(c=>c.dutch), warnings: mp.warnings };
    if (sigs.size > 1) r.pathAlt = paths.map(p => ({ strategy: p.strategy, hook: p.memoryHookZh, out: (p.outputSentences||[]).map(s=>s.dutch) }));
    const q = checkMemoryPathQuality(mp, word); r.pathIssues = q.issues; r.pathConf = q.confidence;
  } catch (e) { r.error = String(e && e.stack || e).slice(0, 300); }
  rows.push(r);
}
fs.writeFileSync(process.env.OUT || "audit.json", JSON.stringify(rows, null, 1));
console.log("words", rows.length, "secs", (Date.now()-t0)/1000);
