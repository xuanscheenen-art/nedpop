"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  ListChecks,
  Phone,
  RotateCcw,
  Star,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  knmEliminationTip,
  knmExamFacts,
  knmLastChecked,
  knmLastTen,
  knmLegend,
  knmNumbers,
  knmPhoneNumbers,
  knmPrinciples,
  knmThemes,
  knmWhoDoesWhat,
  type KnmQuestion,
  type KnmTable,
  type KnmTheme,
} from "@/data/knmHandbook";
import { useLanguage } from "@/lib/i18n";

const quickRefId = "overzicht";

function speakDutch(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replace(/\s*\/\s*/g, ", ").replace(/\s*\(.*?\)\s*/g, " "));
  utterance.lang = "nl-NL";
  utterance.rate = 0.86;
  window.speechSynthesis.speak(utterance);
}

function getThemeFromUrl() {
  if (typeof window === "undefined") return knmThemes[0].id;
  const id = new URLSearchParams(window.location.search).get("thema");
  if (id === quickRefId) return quickRefId;
  return knmThemes.find((theme) => theme.id === id)?.id ?? knmThemes[0].id;
}

function SpeakButton({ text, language }: { text: string; language: "zh" | "en" }) {
  return (
    <button
      type="button"
      onClick={() => speakDutch(text)}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-black text-ocean ring-1 ring-blue-100 transition hover:bg-blue-50"
      aria-label={language === "zh" ? "听荷兰语朗读" : "Play Dutch audio"}
    >
      <Volume2 size={15} />
      {language === "zh" ? "听" : "Play"}
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-black tracking-[0.16em] text-pop">{children}</p>;
}

function DataTable({ table }: { table: KnmTable }) {
  return (
    <div className="overflow-x-auto rounded-[24px] bg-white ring-1 ring-blue-100">
      <table className="w-full min-w-[30rem] text-left text-sm">
        <thead className="bg-skywash text-ocean">
          <tr>
            {table.columns.map((column) => (
              <th key={column} className="px-4 py-3 font-black">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.join("|")} className="border-t border-blue-50 align-top">
              {row.map((cell, index) => (
                <td
                  key={`${index}-${cell}`}
                  className={`px-4 py-3 leading-6 ${index === 0 ? "font-black sm:whitespace-nowrap text-ink" : "font-bold text-ocean/80"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuizQuestion({
  question,
  index,
  picked,
  onPick,
  language,
}: {
  question: KnmQuestion;
  index: number;
  picked: number | undefined;
  onPick: (option: number) => void;
  language: "zh" | "en";
}) {
  const answered = picked !== undefined;
  const correct = picked === question.answer;

  return (
    <article className="flex h-full flex-col rounded-[26px] bg-white p-5 ring-1 ring-blue-100">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-[0.14em] text-pop">
            {language === "zh" ? `第 ${index + 1} 题` : `Question ${index + 1}`}
          </p>
          <p className="mt-2 text-base font-black leading-7 text-ink">{question.question}</p>
          <p className="mt-1 text-sm font-bold leading-6 text-ocean/60">{question.zh}</p>
        </div>
        <SpeakButton text={question.question} language={language} />
      </div>

      <div className="mt-4 grid gap-2">
        {question.options.map((option, optionIndex) => {
          const isAnswer = optionIndex === question.answer;
          const isPicked = optionIndex === picked;
          let style = "bg-slate-50 text-ocean ring-blue-100 hover:bg-blue-50";
          if (answered && isAnswer) style = "bg-mint text-ink ring-emerald-200";
          else if (answered && isPicked) style = "bg-red-50 text-red-700 ring-red-200";
          else if (answered) style = "bg-slate-50 text-ocean/50 ring-blue-50";

          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => onPick(optionIndex)}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-black ring-1 transition disabled:cursor-default ${style}`}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-xs ring-1 ring-blue-100">
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="flex-1">{option}</span>
              {answered && isAnswer ? <CheckCircle2 size={18} className="shrink-0 text-emerald-600" /> : null}
              {answered && isPicked && !isAnswer ? <XCircle size={18} className="shrink-0 text-red-500" /> : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className={`mt-4 rounded-2xl p-4 ${correct ? "bg-mint" : "bg-peach"}`}>
          <p className={`text-xs font-black tracking-[0.12em] ${correct ? "text-emerald-700" : "text-pop"}`}>
            {correct ? (language === "zh" ? "答对了" : "Correct") : language === "zh" ? "再记一下" : "Remember this"}
          </p>
          <p className="mt-2 text-sm font-bold leading-6 text-ocean">{question.explain}</p>
        </div>
      ) : null}
    </article>
  );
}

function ThemeQuiz({ theme, language }: { theme: KnmTheme; language: "zh" | "en" }) {
  const [picks, setPicks] = useState<Record<string, number>>({});

  useEffect(() => {
    setPicks({});
  }, [theme.id]);

  const answeredCount = Object.keys(picks).length;
  const correctCount = theme.questions.filter((question) => picks[question.id] === question.answer).length;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionLabel>{language === "zh" ? "练习题" : "PRACTICE"}</SectionLabel>
          <h3 className="mt-1 text-2xl font-black text-ink">
            {language === "zh" ? "按考试格式练：荷兰语题干，三选一" : "Exam format: Dutch question, three options"}
          </h3>
          <p className="mt-2 max-w-2xl text-sm font-bold leading-6 text-ocean/60">
            {language === "zh"
              ? "NedPop 原创题，考的点和 DUO 官方样题一致，但不是官方原题。"
              : "Original NedPop questions on the same points as the official DUO samples, not official items."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-skywash px-4 py-2 text-sm font-black text-ocean">
            {correctCount} / {theme.questions.length}
            {language === "zh" ? " 答对" : " correct"}
          </span>
          {answeredCount > 0 ? (
            <button
              type="button"
              onClick={() => setPicks({})}
              className="inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-black text-ocean ring-1 ring-blue-100 transition hover:bg-blue-50"
            >
              <RotateCcw size={15} />
              {language === "zh" ? "重做" : "Reset"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {theme.questions.map((question, index) => (
          <QuizQuestion
            key={question.id}
            question={question}
            index={index}
            picked={picks[question.id]}
            onPick={(option) => setPicks((current) => ({ ...current, [question.id]: option }))}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}

function ThemeSection({ theme, language }: { theme: KnmTheme; language: "zh" | "en" }) {
  return (
    <section className="rounded-[34px] border border-blue-100 bg-white p-6 shadow-soft sm:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-peach text-2xl font-black text-pop">
            {theme.no}
          </span>
          <div>
            <p className="text-sm font-black tracking-[0.18em] text-pop">{theme.dutchTitle}</p>
            <h2 className="mt-1 text-3xl font-black text-ink sm:text-4xl">
              {language === "zh" ? theme.zhTitle : theme.enTitle}
            </h2>
          </div>
        </div>
        <span className="w-fit rounded-full bg-skywash px-4 py-2 text-sm font-black text-ocean">
          {language === "zh" ? `官方样卷题量 ${theme.sampleCount}` : `Official sample questions ${theme.sampleCount}`}
        </span>
      </div>

      <div className="mt-6 rounded-2xl bg-ink p-5 text-white">
        <p className="text-xs font-black tracking-[0.14em] text-orange-200">{language === "zh" ? "一句话记住" : "ONE-LINER"}</p>
        <p className="mt-2 text-lg font-black leading-8">{theme.oneLiner}</p>
      </div>

      {theme.mustKnow?.map((group) => (
        <div key={group.title ?? "must"} className="mt-8">
          <SectionLabel>MUST KNOW{group.title ? ` · ${group.title}` : ""}</SectionLabel>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {group.items.map((item) => (
              <div key={item.term} className="rounded-[22px] bg-slate-50 p-4 ring-1 ring-blue-100">
                <p className="flex items-center gap-2 text-base font-black text-ink">
                  {item.term}
                  {item.star ? <Star size={15} className="fill-pop text-pop" aria-label="★" /> : null}
                </p>
                <p className="mt-1 text-sm font-bold leading-6 text-ocean/75">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      ))}

      {theme.tables?.map((table) => (
        <div key={table.title} className="mt-8">
          <SectionLabel>MUST KNOW · {table.title}</SectionLabel>
          <div className="mt-3">
            <DataTable table={table} />
          </div>
        </div>
      ))}

      {theme.goodToKnow.length ? (
        <div className="mt-8">
          <SectionLabel>GOOD TO KNOW</SectionLabel>
          <ul className="mt-3 grid gap-2 rounded-[22px] bg-skywash p-5 ring-1 ring-blue-100">
            {theme.goodToKnow.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm font-bold leading-6 text-ocean/80">
                <Lightbulb size={16} className="mt-1 shrink-0 text-pop" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-8">
        <SectionLabel>{language === "zh" ? "易混淆" : "EASY TO MIX UP"}</SectionLabel>
        <div className="mt-3 grid gap-2">
          {theme.confusions.map(([a, b]) => (
            <div key={a} className="grid gap-2 rounded-[20px] bg-peach p-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <p className="rounded-2xl bg-white px-4 py-3 text-sm font-black leading-6 text-ink">{a}</p>
              <p className="text-center text-xs font-black text-pop">vs</p>
              <p className="rounded-2xl bg-white px-4 py-3 text-sm font-bold leading-6 text-ocean">{b}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <ThemeQuiz theme={theme} language={language} />
      </div>

      <div className="mt-10">
        <SectionLabel>{language === "zh" ? "高频词汇" : "KEY WORDS"}</SectionLabel>
        <p className="mt-1 text-sm font-bold text-ocean/60">
          {language === "zh" ? "★ = A2 考试高频词，优先背。点 ▶ 听发音。" : "★ = high-frequency A2 exam word. Tap ▶ to listen."}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {theme.vocab.map((word) => (
            <div key={word.nl} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-blue-100">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-black text-ink">
                  {word.nl}
                  {word.star ? <Star size={13} className="shrink-0 fill-pop text-pop" aria-label="★" /> : null}
                </p>
                <p className="text-xs font-bold text-ocean/65">{word.zh}</p>
              </div>
              <button
                type="button"
                onClick={() => speakDutch(word.nl)}
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-ocean ring-1 ring-blue-100 transition hover:bg-blue-50"
                aria-label={language === "zh" ? `听 ${word.nl}` : `Play ${word.nl}`}
              >
                <Volume2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function QuickReference({ language }: { language: "zh" | "en" }) {
  return (
    <section className="rounded-[34px] border border-blue-100 bg-white p-6 shadow-soft sm:p-8">
      <p className="text-sm font-black tracking-[0.18em] text-pop">WIE DOET WAT?</p>
      <h2 className="mt-1 text-3xl font-black text-ink sm:text-4xl">
        {language === "zh" ? "全局速记总表" : "Quick reference"}
      </h2>

      <div className="mt-6">
        <SectionLabel>{language === "zh" ? "去哪里申请 / 告知？一张表搞定" : "WHERE DO I GO?"}</SectionLabel>
        <div className="mt-3">
          <DataTable table={{ title: "", columns: ["事情", "找谁"], rows: knmWhoDoesWhat }} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionLabel>
            <span className="inline-flex items-center gap-2">
              <Phone size={15} />
              {language === "zh" ? "电话号码" : "PHONE NUMBERS"}
            </span>
          </SectionLabel>
          <div className="mt-3">
            <DataTable table={{ title: "", columns: ["号码", "用途"], rows: knmPhoneNumbers }} />
          </div>
        </div>
        <div>
          <SectionLabel>{language === "zh" ? "数字 / 年龄速记" : "NUMBERS & AGES"}</SectionLabel>
          <div className="mt-3">
            <DataTable table={{ title: "", columns: ["数字", "意思"], rows: knmNumbers }} />
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-[28px] bg-ink p-6 text-white">
        <p className="inline-flex items-center gap-2 text-sm font-black tracking-[0.14em] text-orange-200">
          <ListChecks size={16} />
          {language === "zh" ? "考前 10 分钟最后过一遍" : "LAST 10 MINUTES"}
        </p>
        <ol className="mt-4 grid gap-2 md:grid-cols-2">
          {knmLastTen.map((item, index) => (
            <li key={item} className="flex items-start gap-3 text-sm font-bold leading-6">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-black">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function KnmPage() {
  const { language } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>(knmThemes[0].id);
  const selectedTheme = knmThemes.find((theme) => theme.id === selectedId);

  useEffect(() => {
    const sync = () => setSelectedId(getThemeFromUrl());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const selectTheme = (id: string) => {
    setSelectedId(id);
    window.history.replaceState(null, "", `/knm?thema=${id}`);
    document.getElementById("knm-content")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[34px] border border-blue-100 bg-white p-6 shadow-soft sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div>
            <p className="text-sm font-black tracking-[0.18em] text-pop">KENNIS VAN DE NEDERLANDSE MAATSCHAPPIJ</p>
            <h1 className="mt-3 text-4xl font-black leading-tight text-ink sm:text-5xl">
              {language === "zh" ? "KNM 速记手册" : "KNM Cheat Sheet"}
            </h1>
            <p className="mt-4 max-w-3xl text-lg font-bold leading-8 text-ocean/70">
              {language === "zh"
                ? "按 DUO 官方 8 大主题分区：必考点、加分项、易混淆对照、高频词，每个主题都有按考试格式出的练习题。工作收入 + 机构两块约占 40%，优先复习。"
                : "Organised by DUO's 8 official KNM themes: must-know facts, extras, easy-to-confuse pairs, key words and exam-style practice for every theme. Work & income plus government bodies make up about 40% of the exam."}
            </p>
            {language === "en" ? (
              <p className="mt-4 rounded-2xl bg-peach px-4 py-3 text-sm font-black leading-6 text-pop">
                The notes on this page are written in Chinese with Dutch key terms. Practice questions are in Dutch, as in the real exam.
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              {knmLegend.map((item) => (
                <span key={item.tag} className="rounded-full bg-skywash px-3 py-2 text-xs font-black text-ocean ring-1 ring-blue-100">
                  <span className="text-pop">{item.tag}</span> {item.meaning}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] bg-skywash p-5 ring-1 ring-blue-100">
            <p className="text-sm font-black text-pop">{language === "zh" ? "考试概况（DUO 官方）" : "Exam facts (DUO)"}</p>
            <ul className="mt-3 grid gap-2">
              {knmExamFacts.map((fact) => (
                <li key={fact} className="flex items-start gap-2 text-sm font-bold leading-6 text-ocean">
                  <CheckCircle2 size={16} className="mt-1 shrink-0 text-pop" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/exam-practice?level=A2"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-black text-white shadow-soft transition hover:bg-ocean"
            >
              {language === "zh" ? "去做 DUO 官方 KNM 样卷" : "Try the official DUO KNM samples"}
              <ExternalLink size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-7 rounded-[34px] border border-blue-100 bg-white p-6 shadow-soft sm:p-8">
        <SectionLabel>{language === "zh" ? "6 条万能答题原则（选不出来时用）" : "6 RULES WHEN YOU ARE UNSURE"}</SectionLabel>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {knmPrinciples.map((principle, index) => (
            <div key={principle.title} className="rounded-[22px] bg-slate-50 p-4 ring-1 ring-blue-100">
              <p className="flex items-center gap-2 text-base font-black text-ink">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-peach text-sm text-pop">
                  {index + 1}
                </span>
                {principle.title}
              </p>
              <p className="mt-2 text-sm font-bold leading-6 text-ocean/75">{principle.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-[22px] bg-peach p-4">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-pop" />
          <p className="text-sm font-bold leading-6 text-ocean">
            <span className="font-black text-pop">{language === "zh" ? "排除法：" : "Elimination: "}</span>
            {knmEliminationTip}
          </p>
        </div>
      </section>

      <nav
        id="knm-content"
        className="sticky top-[4.25rem] z-30 mt-7 scroll-mt-20 rounded-[26px] border border-blue-100 bg-white/95 p-3 shadow-soft backdrop-blur"
        aria-label={language === "zh" ? "KNM 主题" : "KNM themes"}
      >
        <div className="flex gap-2 overflow-x-auto">
          {knmThemes.map((theme) => {
            const active = theme.id === selectedId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => selectTheme(theme.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-black transition ${
                  active ? "bg-ink text-white" : "bg-skywash text-ocean hover:bg-blue-100"
                }`}
              >
                <span className={active ? "text-orange-200" : "text-pop"}>{theme.no}</span>{" "}
                {language === "zh" ? theme.zhTitle : theme.enTitle}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => selectTheme(quickRefId)}
            className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-black transition ${
              selectedId === quickRefId ? "bg-pop text-ink" : "bg-peach text-pop hover:bg-orange-100"
            }`}
          >
            {language === "zh" ? "速记总表" : "Quick reference"}
          </button>
        </div>
      </nav>

      <div className="mt-7">
        {selectedTheme ? <ThemeSection theme={selectedTheme} language={language} /> : <QuickReference language={language} />}
      </div>

      <p className="mt-7 px-2 text-xs font-bold leading-6 text-ocean/50">
        {language === "zh"
          ? `资料核对于 ${knmLastChecked}：参考 inburgeren.nl「Kennisexamens」页面和官方 KNM 样卷（2025 版）、Rijksoverheid「Kabinet-Jetten」。金额和年龄每年可能调整，以官方最新信息为准。练习题为 NedPop 原创。`
          : `Checked ${knmLastChecked} against inburgeren.nl (Kennisexamens, official KNM sample exams 2025) and Rijksoverheid (Kabinet-Jetten). Amounts and ages can change each year; check official sources. Practice questions are original NedPop items.`}
      </p>
    </main>
  );
}
