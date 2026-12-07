import a0Cards from "@/data/curated/A0.json";
import type { WordItem } from "@/types/vocabulary";
import type { WordAssociation } from "@/lib/wordAssociations";
import type { MemoryRelationType } from "@/lib/relationEngine";

// 手写定稿词卡（记忆路径 + 能说的一句 + 联想泡泡）。
// 单词页对有定稿的词只读这里的内容，不再现场生成；界面不变，只换数据来源。
// 定稿目前只有中文说明，所以只在中文界面使用。

export type CuratedWordCard = {
  id: string;
  nl: string;
  article: string;
  zh: string;
  en: string;
  level: string;
  memoryPath: {
    strategy: string;
    strategyZh: string;
    steps: { label: string; text: string }[];
  };
  sayIt: { nl: string; zh: string };
  bubbles: { nl: string; relation: string; why: string }[];
};

const cards = new Map<string, CuratedWordCard>();
for (const card of a0Cards as CuratedWordCard[]) cards.set(card.id, card);

export function curatedWordCardFor(wordId: string | undefined) {
  return wordId ? cards.get(wordId) : undefined;
}

// 只用来选泡泡颜色，标签文字直接用定稿里写的关系名。
function bubbleToneType(relation: string): MemoryRelationType {
  if (/反义|反向/.test(relation)) return "opposite";
  if (/近义/.test(relation)) return "synonym";
  if (/易混/.test(relation)) return "confusion-pair";
  if (/构词|词族|词根|拆词|复合|部件/.test(relation)) return "word-family";
  if (/动词|比较级|原级/.test(relation)) return "verb-form";
  if (/同类|下位|上位|同规则|同结构|问句/.test(relation)) return "category-member";
  if (/动作|对象|搭配|工具|放/.test(relation)) return "action-object";
  return "scenario-word";
}

const stripArticle = (value: string) => value.trim().toLowerCase().replace(/^(de|het)\s+/, "");

export function curatedBubbleLinks(card: CuratedWordCard, allWords: WordItem[]): WordAssociation[] {
  return card.bubbles.map((bubble) => {
    const key = stripArticle(bubble.nl);
    const target = allWords.find((word) => word.dutch.trim().toLowerCase() === key);
    return {
      dutch: bubble.nl,
      wordId: target?.id,
      meaning: target?.meaning,
      targetExistsInVocabulary: Boolean(target),
      type: bubbleToneType(bubble.relation),
      kind: { zh: bubble.relation, en: bubble.relation },
      reason: { zh: bubble.why, en: bubble.why },
    };
  });
}
