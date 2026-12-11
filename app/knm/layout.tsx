import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "KNM 速记手册｜荷兰社会知识考试 8 大主题｜NedPop内德泡泡",
  description:
    "按 DUO 官方 8 个 KNM 主题整理的中文速记手册：必考知识点、易混淆对照、高频词汇和原创练习题，帮你准备荷兰融入考试 KNM。",
  path: "/knm",
  keywords: ["KNM", "KNM考试", "Kennis van de Nederlandse Maatschappij", "荷兰融入考试", "inburgering KNM"],
});

export default function KnmLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
