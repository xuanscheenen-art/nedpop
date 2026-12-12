import a0Cards from "@/data/curated/A0.json";
import a1Cards from "@/data/curated/A1.json";
import a2Cards from "@/data/curated/A2.json";
import b1Cards from "@/data/curated/B1.json";
import type { WordItem } from "@/types/vocabulary";
import type { WordAssociation } from "@/lib/wordAssociations";
import type { MemoryRelationType } from "@/lib/relationEngine";

// 定稿词卡：记忆路径、我能说的一句、联想泡泡存成固定数据，页面只读这里，不再现场生成。
// A0、A1 的底稿是原来页面上显示的内容（A0 2026-12-07、A1 2026-12-08 抓取），之后只在这个底稿上做有记录的修改。
// 界面不变，只换数据来源。内容是中文说明，所以只在中文界面使用。

export type CuratedWordCard = {
  id: string;
  nl: string;
  memoryPath: {
    title: string;
    explanation: string;
    steps: { label: string; text: string }[];
  };
  sayIt: { nl: string; zh: string } | null;
  exactFormOnly?: boolean;
  bubbles: { nl: string; label: string; why: string; meaning?: string }[];
};

const cards = new Map<string, CuratedWordCard>();
for (const card of [...a0Cards, ...a1Cards, ...a2Cards, ...b1Cards] as CuratedWordCard[]) cards.set(card.id, card);

export function curatedWordCardFor(wordId: string | undefined) {
  return wordId ? cards.get(wordId) : undefined;
}

// 泡泡颜色沿用原来的关系类型。
const toneByLabel: Record<string, MemoryRelationType> = {
  "系列关系": "semantic-series",
  "同词族": "word-family",
  "词里小块": "compound-part",
  "反义/对比": "opposite",
  "反义词": "opposite",
  "短语组成": "part-related",
  "短语小块": "part-related",
  "代词家族": "pronoun-family",
  "同义词": "synonym",
  "同组拼词": "compound-family",
  "易混词": "confusion-pair",
  "词族联想": "verb-noun-pair",
  "比较级 / 最高级": "comparative-superlative",
  "时间对照": "time-contrast",
  "反义": "opposite",
  "对比/成对": "opposite",
  "近义": "synonym",
  "时间单位换算": "time-contrast",
};

const stripArticle = (value: string) => value.trim().toLowerCase().replace(/^(de|het)\s+/, "");

export function curatedBubbleLinks(card: CuratedWordCard, allWords: WordItem[]): WordAssociation[] {
  return card.bubbles.map((bubble) => {
    const key = stripArticle(bubble.nl);
    const target = allWords.find((word) => word.dutch.trim().toLowerCase() === key);
    return {
      dutch: bubble.nl,
      wordId: target?.id,
      meaning: bubble.meaning ? { zh: bubble.meaning, en: bubble.meaning } : undefined,
      targetExistsInVocabulary: Boolean(target),
      type: toneByLabel[bubble.label] ?? "scenario-word",
      kind: { zh: bubble.label, en: bubble.label },
      reason: { zh: bubble.why, en: bubble.why },
    };
  });
}
