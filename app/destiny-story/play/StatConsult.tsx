"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/app/components/ds/Button/Button";
import { READING_COPY_KO } from "../reading-copy.mjs";
import { fillCopy } from "../shelf-copy";
import { CONSULT_COPY_KO } from "./play-copy.mjs";
import styles from "./play.module.css";

// 응답 모양의 정본은 lib/destiny-story/reading/stat-consult.mjs 의 buildStatConsult 다.
type Evidence = { kind: "group"; group: string; count: number; total: number } | { kind: "strength"; strong: boolean };
type ConsultStat = { key: string; base: number; growth: boolean; tier: "strong" | "steady" | "room"; evidence: Evidence };
export type Consult = {
  nature: string;
  stats: ConsultStat[];
  leadKey: string | null;
  fillKey: string | null;
  grow: string;
  mend: { text: string; help: string } | null;
  attitudeKey: string | null;
  timeUnknown: boolean;
};
export const isConsult = (value: unknown): value is Consult => {
  const consult = value as Consult | null;
  return Boolean(consult && Array.isArray(consult.stats) && consult.stats.length > 0 && typeof consult.nature === "string");
};

const copy: Record<string, string> = CONSULT_COPY_KO;
const readingCopy: Record<string, string> = READING_COPY_KO;
const statName = (key: string) => readingCopy[`stat.${key}`] || key;
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const reducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const evidenceLine = (evidence: Evidence) => {
  if (evidence.kind === "strength") return copy[evidence.strong ? "ev.strong" : "ev.weak"];
  const name = copy[`group.${evidence.group}`] || "";
  return fillCopy(copy[evidence.count > 0 ? "ev.group" : "ev.none"], { total: String(evidence.total), name, count: String(evidence.count) });
};

/** 능력치 한 줄. 숫자는 0 에서 세어 올라가고 막대는 왼쪽에서 자란다(움직임 줄이기 설정이면 바로 보인다). */
function StatReading({ stat, anchor }: { stat: ConsultStat; anchor?: (node: HTMLElement | null) => void }) {
  const value = clamp(stat.base);
  const [count, setCount] = useState(value);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const from = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - from) / 800);
      setCount(Math.round(value * (1 - (1 - progress) ** 4)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setCount(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const name = statName(stat.key);
  return (
    <li className={styles.consultStat} ref={anchor} data-consult="stat" data-tier={stat.tier}>
      <div className={styles.stat}>
        <h3 className={styles.consultName}>
          {name}
          <span className={styles.tier} data-tier={stat.tier}>{copy[`tier.${stat.tier}`]}</span>
          {stat.growth ? <span className={styles.badge}>{readingCopy.growthBadge}</span> : null}
        </h3>
        <span className={styles.consultValue} aria-hidden="true">{count}</span>
        <span className={styles.bar} role="img" aria-label={fillCopy(copy.valueAria, { stat: name, value: String(value) })}>
          <span className={`${styles.gain} ${styles.grow}`} style={{ width: `${value}%` }} />
        </span>
      </div>
      <p className={styles.consultWhat}>{copy[`what.${stat.key}`]}</p>
      <p className={styles.consultBody}>{copy[`${stat.key}.${stat.tier}`]}</p>
      {stat.growth ? <p className={styles.consultBody}>{copy.growth}</p> : null}
      <p className={styles.consultEvidence}><span>{readingCopy.evidenceLabel}</span> {evidenceLine(stat.evidence)}</p>
    </li>
  );
}

type Props = { consult: Consult; starting: boolean; onStart: () => void; onBack: () => void };

/** 이야기 시작 전 능력치 상담. 영냥이가 여섯 가지 힘을 하나씩 읽어 주고, 마지막에 상태창으로 정리한다. */
export default function StatConsult({ consult, starting, onStart, onBack }: Props) {
  const total = consult.stats.length;
  // 0 = 인사와 타고난 결, 1..total = 그만큼의 힘이 보임, total+1 = 상태창 정리
  const [step, setStep] = useState(0);
  const newestRef = useRef<HTMLElement | null>(null);
  const done = step > total;

  useEffect(() => {
    if (step === 0) return;
    newestRef.current?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [step]);

  const shown = consult.stats.slice(0, Math.min(step, total));
  const nextLabel = step === 0 ? copy.first : step < total ? fillCopy(copy.next, { n: String(step + 1), total: String(total) }) : copy.toSummary;
  const attitude = consult.attitudeKey ? readingCopy[consult.attitudeKey] : "";

  return (
    <section className={styles.consult} aria-labelledby="destiny-consult-title" data-play="consult-room" data-step={step}>
      <header className={styles.consultHead}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 기존 표정 배지 원본을 그대로 쓴다(영냥이 원본 변형 금지). */}
        <img className={styles.consultPortrait} src="/assets/yeongnyangi/expressions/calm.webp" width={128} height={128} alt="" decoding="async" />
        <div>
          <p className={styles.kicker}>{copy.guide}</p>
          <h1 className={styles.consultTitle} id="destiny-consult-title">{copy.title}</h1>
        </div>
      </header>
      <p className={styles.say}>{copy.hello}</p>
      {consult.nature ? <p className={styles.say}>{fillCopy(copy.nature, { nature: consult.nature })}</p> : null}
      {consult.timeUnknown ? <p className={styles.sub}>{readingCopy.timeUnknown}</p> : null}

      {shown.length ? (
        <ol className={styles.consultList} aria-label={copy.statsLabel} aria-live="polite">
          {shown.map((stat, index) => (
            <StatReading key={stat.key} stat={stat} anchor={index === shown.length - 1 && !done ? (node) => { newestRef.current = node; } : undefined} />
          ))}
        </ol>
      ) : null}

      {done ? (
        <section className={styles.sheet} aria-labelledby="destiny-consult-sheet" data-play="consult-sheet" ref={(node) => { newestRef.current = node; }}>
          <h2 className={styles.blockTitle} id="destiny-consult-sheet">{copy.summaryTitle}</h2>
          <p className={styles.sub}>{copy.summaryLead}</p>
          <dl className={styles.sheetGrid}>
            {consult.stats.map((stat) => (
              <div key={stat.key} className={styles.sheetCell} data-lead={stat.key === consult.leadKey || undefined}>
                <dt>{statName(stat.key)}</dt>
                <dd>
                  <span className={styles.sheetValue}>{clamp(stat.base)}</span>
                  {stat.key === consult.leadKey ? <span className={styles.tier} data-tier="strong">{copy.leadBadge}</span> : null}
                  {stat.key === consult.fillKey ? <span className={styles.badge}>{copy.fillBadge}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
          {consult.grow ? (
            <div className={styles.sheetBlock}>
              <h3 className={styles.sheetLabel}>{readingCopy.growLabel}</h3>
              <p className={styles.consultBody}>{consult.grow}</p>
              {consult.leadKey ? <p className={styles.sub}>{fillCopy(readingCopy.growStat, { stat: statName(consult.leadKey) })}</p> : null}
            </div>
          ) : null}
          {consult.mend ? (
            <div className={styles.sheetBlock}>
              <h3 className={styles.sheetLabel}>{readingCopy.mendLabel}</h3>
              <p className={styles.consultBody}>{consult.mend.text}</p>
              <p className={styles.consultBody}><strong>{readingCopy.helpLabel}</strong> {consult.mend.help}</p>
            </div>
          ) : null}
          <p className={styles.motto}>{readingCopy["attitude.motto"]}</p>
          {attitude ? <p className={styles.consultBody}>{attitude}</p> : null}
          <p className={styles.sub}>{copy.summaryHint}</p>
        </section>
      ) : null}

      <div className={styles.consultActions}>
        {done ? (
          <>
            <Button tier="primary" size="lg" block loading={starting} onClick={onStart} data-play="start">{copy.begin}</Button>
            {starting ? <p className={styles.sub} role="status">{copy.beginNote}</p> : (
              <button type="button" className={styles.textButton} onClick={onBack} data-play="consult-back">{copy.back}</button>
            )}
          </>
        ) : (
          <>
            <Button tier="primary" size="lg" block onClick={() => setStep(step + 1)} data-play="consult-next">{nextLabel}</Button>
            <button type="button" className={styles.textButton} onClick={() => setStep(total + 1)} data-play="consult-all">{copy.all}</button>
          </>
        )}
      </div>
    </section>
  );
}
