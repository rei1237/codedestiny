"use client";
import { chapterAdviceTopics } from '@/js/recommendations-context.mjs';
import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import ReviewRewardBanner from "@/app/components/ReviewRewardBanner";
import ResultBenefits from '@/app/components/activation/ResultBenefits';
import {shouldInvitePaidReview} from '@/js/review-reward-copy.mjs';
import type { ReactNode } from "react";
import ReadingCharts from "@/app/yeongnyangi/_components/ReadingCharts";
import BlockChartHints from "@/app/yeongnyangi/_components/BlockChartHints";
import type { ReadingChart } from "@/worker/yeongnyangi/fortune/reading-presentation";
import type { ChapterBody } from "@/worker/yeongnyangi/fortune/book-contracts";
import type { ChatConsultation } from "./consultation-api";
import { RESULT_ORDER, SECTION_LABEL, type ResultSection } from "./consultation-world";
import { PersonaAvatar } from "./PersonaAvatar";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import styles from "./consultation.module.css";
import salon from "./yeoni-salon.module.css";

type Answer = NonNullable<ChapterBody["questionAnswers"]>[number];
// 이용 안내는 상담 전 화면에서 한다. 결과에는 마음 돌봄 안내 한 줄만, 결과 전체에서 한 번 남긴다
// (2026-12-15 consultation-voice 2.1d, D3). limited 답변은 해명 없이 답만 보여 준다.
const CARE_NOTE = "혼자 버겁게 느껴질 때는 주변 사람이나 전문가의 도움도 함께 받아 주세요.";

function Body({ chapter, charts }: { chapter: ChapterBody; charts?: ReadingChart[] }) {
  return (
    <>
      {chapter.blocks?.length
        ? chapter.blocks.map((block, b) => (
            <div key={block.id || b} className={styles.block}>
              {block.title && <h4>{block.title}</h4>}
              <BlockChartHints block={block} charts={charts} />
              {block.paragraphs.map((text, i) => <p key={i}>{text}</p>)}
            </div>
          ))
        : chapter.analysis.map((text, i) => <p key={i}>{text}</p>)}
      {chapter.example && <p className={styles.example}>{chapter.example}</p>}
    </>
  );
}

/**
 * 상담 결과. 섹션 순서는 상담자 세계를 따른다(consultation-world.ts) — 연이는 핵심 답변 → 요약 카드 → 근거 →
 * 흐름 → 시기 → 행동, 네오는 핵심 판단 → 지금 할 일 → 시기 → 판단 근거 → 판세 → 장별 브리핑. 마무리는 늘 끝이다.
 * 저장된 챕터만 그리며, 생성 중이면 남은 챕터 수를 함께 알린다.
 */
export default function ConsultationResult({ row, onNew, readOnly = false }: { row: ChatConsultation; onNew: () => void; readOnly?: boolean }) {
  const chapters = row.chapters || [];
  const manifest = row.manifest || [];
  const first = chapters[0];
  if (!first) return null;
  const label = SECTION_LABEL[row.persona] || SECTION_LABEL.yeoni;
  const order = RESULT_ORDER[row.persona] || RESULT_ORDER.yeoni;
  const answers = chapters.flatMap((c) => c.questionAnswers || []);
  const core: Answer | undefined = answers[0];
  const careAnswer = answers.find((a) => a.mode === "care");
  const questionText = (a: Answer) => row.consultation?.questions?.find((q) => q.id === a.questionId)?.text;
  const theme = (i: number) => manifest[i]?.theme;
  const title = (i: number) => chapters[i]?.title || manifest[i]?.title || `${i + 1}장`;
  const indexed = chapters.map((chapter, index) => ({ chapter, index }));
  const flow = indexed.filter(({ index }) => theme(index) !== "timing" && theme(index) !== "action");
  const timing = indexed.filter(({ index }) => theme(index) === "timing");
  const action = indexed.filter(({ index }) => theme(index) === "action");
  const closing = [...chapters].reverse().find((c) => c.persona)?.persona;
  const writing = chapters.length < manifest.length;
  const available = new Set(manifest.slice(0, chapters.length).map((c) => c.id));

  const sections: Record<ResultSection, () => ReactNode> = {
    core: () => (
      <section key="core" className={styles.core} data-moon-cover aria-labelledby="consultation-core">
        <span className="moon-ornament" aria-hidden="true" />
        <p className={styles.kicker} id="consultation-core">{label.core}</p>
        {(core && questionText(core)) || row.consultation?.question
          ? <blockquote className={styles.question}>{(core && questionText(core)) || row.consultation?.question}</blockquote>
          : null}
        {core && core === careAnswer && <p className={styles.modeNote} role="note">{CARE_NOTE}</p>}
        <p className={styles.coreAnswer}>{core?.answer || first.summary}</p>
        <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>
      </section>
    ),
    summary: () => (
      <section key="summary" aria-labelledby="consultation-summary">
        <h3 id="consultation-summary" className={styles.sectionTitle}>{label.summary}</h3>
        <ol className={styles.summaryCards}>
          {chapters.map((chapter, i) => (
            <li key={manifest[i]?.id || i}><strong>{title(i)}</strong><p>{chapter.summary}</p></li>
          ))}
        </ol>
      </section>
    ),
    evidence: () => (
      <section key="evidence" aria-labelledby="consultation-evidence">
        <h3 id="consultation-evidence" className={styles.sectionTitle}>{label.evidence}</h3>
        {core?.reason && <p>{core.reason}</p>}
        {!!first.highlights?.length && <ul className={styles.highlights}>{first.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>}
        {!!row.charts?.length && (
          <details className={styles.charts}>
            <summary>{row.product?.systems?.[0] === "tarot" ? "펼친 카드 다시 보기" : "명식 자료 펼쳐 보기"}</summary>
            <ReadingCharts charts={row.charts} available={available} titles={Object.fromEntries(manifest.map((c, i) => [c.id, title(i)]))} locale={row.locale} />
          </details>
        )}
      </section>
    ),
    flow: () => (
      <section key="flow" aria-labelledby="consultation-flow">
        <h3 id="consultation-flow" className={styles.sectionTitle}>{label.flow}</h3>
        {answers.slice(1).map((a) => (
          <article key={a.questionId} className={styles.chapter}>
            <h4>{questionText(a) || "함께 물어본 것"}</h4>
            {a === careAnswer && <p className={styles.modeNote} role="note">{CARE_NOTE}</p>}
            <p>{a.answer}</p>
            {a.reason && <p className={styles.muted}>{a.reason}</p>}
          </article>
        ))}
        {flow.map(({ chapter, index }) => (
          <article key={manifest[index]?.id || index} className={styles.chapter}>
            <h4>{title(index)}</h4>
            <Body chapter={chapter} charts={row.charts} />
          </article>
        ))}
      </section>
    ),
    timing: () => (core?.timing || timing.length > 0) && (
      <section key="timing" aria-labelledby="consultation-timing">
        <h3 id="consultation-timing" className={styles.sectionTitle}>{label.timing}</h3>
        {core?.timing && <p className={styles.callout}>{core.timing}</p>}
        {timing.map(({ chapter, index }) => (
          <article key={manifest[index]?.id || index} className={styles.chapter}>
            <h4>{title(index)}</h4>
            <Body chapter={chapter} charts={row.charts} />
          </article>
        ))}
      </section>
    ),
    action: () => (core?.action || action.length > 0 || first.advice) && (
      <section key="action" aria-labelledby="consultation-action">
        <h3 id="consultation-action" className={styles.sectionTitle}>{label.action}</h3>
        {(core?.action || first.advice) && <p className={styles.callout}>{core?.action || first.advice}</p>}
        {action.map(({ chapter, index }) => (
          <article key={manifest[index]?.id || index} className={styles.chapter}>
            <h4>{title(index)}</h4>
            <Body chapter={chapter} charts={row.charts} />
            {chapter.advice && <p className={styles.callout}>{chapter.advice}</p>}
          </article>
        ))}
      </section>
    ),
  };

  return (
    <div className={`${styles.result} ${row.persona === "yeoni" ? salon.result : ""}`} data-consultation-result data-persona={row.persona} data-moon-reader="chat" data-moon-theme={row.persona === "neo" ? "night" : "paper"}>
      {order.map((key) => sections[key]())}

      {!readOnly && shouldInvitePaidReview(row) && <ReviewRewardBanner afterResult reviewProductId="fortune-chat"/>}
      {!readOnly && row.state === 'COMPLETED' && <ResultBenefits requestId={row.id} locale={row.locale||'ko'}/>}
      {writing ? (
        <p className={styles.progress} role="status" aria-live="polite">
          남은 이야기를 이어서 쓰는 중이에요 · {chapters.length} / {manifest.length}
        </p>
      ) : (
        <section className={styles.closing} aria-labelledby="consultation-closing">
          <h3 id="consultation-closing" className={styles.sectionTitle}>{label.closing}</h3>
          <div className={styles.closingLine}>
            <PersonaAvatar persona={row.persona} mood="cheer" size="sm" decorative />
            {closing && <p>{closing}</p>}
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={onNew}>새 상담 시작하기</button>
          </div>
        </section>
      )}
      {row.state === "COMPLETED" && !readOnly && <RecommendationResult service="fortune-chat" brand={row.persona} practiceTags={chapterAdviceTopics(row.chapters)}/>}
    </div>
  );
}
