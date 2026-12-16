"use client";
/** 나침반 심화 3종의 공용 상담 조각 — 장 카드, 점수 내역, 실천표, 보관함 본문. 화면과 보관함이 같은 글을 쓴다. */
import ActionPlanBlock from "@/components/fortune/ActionPlanBlock";
import { detectLocale } from "@/lib/i18n/dictionary";
import type { LoadingLocale } from "@/constants/loadingMessages";
import type { ScoreFact } from "../_engine/types";
import { FACT_BASE_LINE, factLine, practiceLines, type ConsultChapter, type ConsultPractice } from "../_lib/compass-consult";
import { getPathCopy } from "../_lib/path-copy";
import styles from "./map.module.css";

export function ConsultCard({ chapter }: { chapter: ConsultChapter }) {
  return (
    <section className={styles.consultCard}>
      <h2 className={styles.consultTitle}>{chapter.title}</h2>
      {chapter.paragraphs.map((text) => <p key={text}>{text}</p>)}
    </section>
  );
}

export function ScoreFacts({ facts }: { facts: readonly ScoreFact[] }) {
  if (!facts.length) return null;
  const locale = detectLocale() as LoadingLocale;
  return (
    <details className={styles.factBox}>
      <summary>{getPathCopy(locale).basis}</summary>
      {locale === "ko" && <p className={styles.factBase}>{FACT_BASE_LINE}</p>}
      <ul>
        {facts.map((fact) => (
          <li key={fact.id}>
            <b data-sign={fact.points > 0 ? "up" : "down"}>{fact.points > 0 ? "+" : "−"}{Math.abs(fact.points)}</b>
            <span>{locale === "ko" ? fact.ko : fact.glyph}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ConsultPracticeBlock({ rows }: { rows: readonly ConsultPractice[] }) {
  return <div className={styles.consultPractice}><ActionPlanBlock data={{ actionPlan: rows }} tone="night" /></div>;
}

export function phaseArchiveBody({ head, paragraphs, facts, ko }: { head: string; paragraphs: readonly string[]; facts: readonly ScoreFact[]; ko: boolean }): string {
  return [head, ...paragraphs, ...(facts.length ? ["", ...(ko ? [FACT_BASE_LINE] : []), ...facts.map((fact) => factLine(fact, ko))] : [])].join("\n");
}

interface Section { title: string; body: string }
/** 한국어 상담 글이 있으면 타고난 결 → 본문 → 답 → 실천 순으로 싣는다. 없으면 본문만 싣는다. */
export function consultSections(consult: { temperament: ConsultChapter; answer: ConsultChapter; practice: ConsultPractice[] } | null, body: Section[]): Section[] {
  if (!consult) return body;
  const section = (chapter: ConsultChapter): Section => ({ title: chapter.title, body: chapter.paragraphs.join("\n") });
  return [section(consult.temperament), ...body, section(consult.answer), { title: "실천표", body: practiceLines(consult.practice) }];
}
