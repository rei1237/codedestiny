"use client";

import Link from "next/link";
import { useLocale, useTPick } from "@/lib/i18n/useT";
import { trustRecordCopy } from "@/lib/marketing/trust-record.mjs";
import { hasResultSummary, hasSummaryCard, type ResultSummary, type SummaryTone } from "@/lib/consultation/result-summary.mjs";
import styles from "./result-summary-header.module.css";

// 유료 상담 결과 맨 위 요약(2026-12-24, 마스터 지시서 7-4·10-2): 한 줄 결론 · 핵심 키워드 · 요약 카드 · 달별 흐름 · 풀이 기준 한 줄.
// 저장된 결과에서 뽑은 값(lib/consultation/result-summary.mjs)만 그린다. 값이 없는 조각은 자리도 만들지 않는다.
// 풀이 기준 문구의 정본은 lib/marketing/trust-record.mjs 다(한국어 정본이라 한국어 화면에서만 보인다).
// 색은 토큰으로만: garden 은 꿀꿀 --cd-*, night 는 영냥이 --yn-* (ActionPlanBlock 과 같은 규칙).

const COPY_KO = {
  aria: "한눈에 보는 결과",
  conclusion: "한 줄 결론",
  keywords: "핵심 키워드",
  good: "좋은 시기",
  caution: "주의할 시기",
  now: "지금 할 일",
  timeline: "달별 흐름",
  toneGood: "좋음",
  toneCaution: "주의",
  toneSteady: "무난",
  basis: "어떤 기준으로 봤나요",
} as const;
type CopyKey = keyof typeof COPY_KO;

const TONE_KEY: Record<SummaryTone, CopyKey> = { good: "toneGood", caution: "toneCaution", steady: "toneSteady" };
/** 달이 이보다 적으면 흐름으로 읽히지 않아 그리지 않는다. */
const TIMELINE_MIN = 3;

function monthLabel(month: number, locale: string) {
  if (locale === "ko") return `${month}월`;
  try {
    return new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2020, month - 1, 1)));
  } catch {
    return String(month);
  }
}

type Props = {
  summary: ResultSummary;
  tone?: "garden" | "night";
  /** 풀이 기준 한 줄. 한 화면에 한 번만 둔다. */
  basis?: boolean;
  className?: string;
};

export default function ResultSummaryHeader({ summary, tone = "garden", basis = false, className = "" }: Props) {
  const locale = useLocale();
  const pick = useTPick("resultSummary", "ko");
  const t = (key: CopyKey) => pick("resultSummary." + key, COPY_KO[key]) || COPY_KO[key];
  const showBasis = basis && locale === "ko";
  const showSummary = hasResultSummary(summary);
  if (!showSummary && !showBasis) return null;

  const months = (list: number[]) => list.map((month) => monthLabel(month, locale)).join(" · ");
  const good = summary.good.length ? summary.good : summary.goodMonths.length ? [months(summary.goodMonths)] : [];
  const caution = summary.caution.length ? summary.caution : summary.cautionMonths.length ? [months(summary.cautionMonths)] : [];
  const timeline = summary.timeline.length >= TIMELINE_MIN ? summary.timeline : [];

  return (
    <section
      id="cd-result-summary"
      className={`${styles.root} ${className}`.trim()}
      data-tone={tone}
      data-yn-night={tone === "night" ? "" : undefined}
      data-cd-result-summary=""
      aria-label={t("aria")}
    >
      {summary.conclusion && (
        <div className={styles.lead}>
          <p className={styles.label}>{t("conclusion")}</p>
          <p className={styles.conclusion}>{summary.conclusion}</p>
        </div>
      )}
      {summary.keywords.length > 0 && (
        <ul className={styles.keywords} aria-label={t("keywords")}>
          {summary.keywords.map((keyword) => <li key={keyword}>{keyword}</li>)}
        </ul>
      )}
      {hasSummaryCard(summary) && (
        <dl className={styles.card}>
          {good.length > 0 && (
            <div className={styles.row} data-kind="good">
              <dt>{t("good")}</dt>
              {good.map((item) => <dd key={item}>{item}</dd>)}
            </div>
          )}
          {caution.length > 0 && (
            <div className={styles.row} data-kind="caution">
              <dt>{t("caution")}</dt>
              {caution.map((item) => <dd key={item}>{item}</dd>)}
            </div>
          )}
          {summary.action && (
            <div className={styles.row} data-kind="now">
              <dt>{t("now")}</dt>
              <dd>
                {summary.action.period && <span className={styles.period}>{summary.action.period}</span>}
                {summary.action.text}
              </dd>
            </div>
          )}
        </dl>
      )}
      {timeline.length > 0 && (
        <div className={styles.timeline}>
          <p className={styles.label}>{t("timeline")}</p>
          <ol
            className={styles.months}
            data-wide={timeline.length > 6 ? "" : undefined}
            style={timeline.length > 6 ? undefined : { gridTemplateColumns: `repeat(${timeline.length}, minmax(0, 1fr))` }}
          >
            {timeline.map((item) => (
              <li key={item.month} className={styles.month} data-tone={item.tone}>
                <span className={styles.monthName}>{monthLabel(item.month, locale)}</span>
                <span className={styles.mark} aria-hidden="true" />
                <span className={styles.toneName}>{t(TONE_KEY[item.tone])}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {showBasis && (
        <p className={styles.basis} lang="ko" data-cd-result-basis="">
          <span className={styles.basisLabel}>{t("basis")}</span>
          {trustRecordCopy.short}{" "}
          <Link className={styles.basisLink} href={trustRecordCopy.href} prefetch={false}>
            {trustRecordCopy.link} <span aria-hidden="true">›</span>
          </Link>
        </p>
      )}
    </section>
  );
}
