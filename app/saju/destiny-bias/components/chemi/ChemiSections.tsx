"use client";

import type { ChemiCopy, ChemiReading } from "@/lib/idol-chemi";
import styles from "../../destiny-bias.module.css";
import art from "../../stage-art.module.css";

type Props = {
  copy: ChemiCopy;
};

const TONE_CLASS: Record<string, string> = {
  harmony: styles.readingMarkHarmony,
  friction: styles.readingMarkFriction,
  neutral: styles.readingMarkNeutral,
};

/** 옛 저장 기록(chemi-copy-2.0.0 이하)에는 풀이가 없다. 모양이 맞을 때만 그린다. */
function usableReading(reading: ChemiCopy["reading"]): ChemiReading | null {
  if (!reading || typeof reading !== "object") return null;
  if (!reading.summary || typeof reading.summary.headline !== "string") return null;
  if (!Array.isArray(reading.steps) || reading.steps.length === 0) return null;
  if (!reading.steps.every((s) => s && typeof s.headline === "string" && typeof s.text === "string")) return null;
  return reading;
}

function ReadingSections({ reading }: { reading: ChemiReading }) {
  const roles = reading.roles && Array.isArray(reading.roles.items) ? reading.roles.items : [];
  return (
    <>
      <section className={styles.sectionCard} aria-labelledby="dbk-reading-title">
        <h3 id="dbk-reading-title" className={styles.sectionTitle}>{reading.label}</h3>
        <div className={styles.readingSummary}>
          <p className={styles.readingSummaryHead}>{reading.summary.headline}</p>
          <p className={styles.readingSummaryText}>{reading.summary.text}</p>
          {reading.summary.best || reading.summary.watch ? (
            <ul className={styles.readingSummaryList}>
              {reading.summary.best ? (
                <li>
                  <span className={`${styles.readingMark} ${styles.readingMarkHarmony}`}>찰떡</span>
                  {reading.summary.best}
                </li>
              ) : null}
              {reading.summary.watch ? (
                <li>
                  <span className={`${styles.readingMark} ${styles.readingMarkFriction}`}>스파크</span>
                  {reading.summary.watch}
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
        <ol className={styles.readingList}>
          {reading.steps.map((step, index) => (
            <li key={step.key} className={styles.readingStep}>
              <div className={styles.readingStepTop}>
                <span className={styles.readingStepNo} aria-hidden>{index + 1}</span>
                <span className={styles.readingStepLabel}>{step.label}</span>
                {step.mark ? (
                  <span className={`${styles.readingMark} ${TONE_CLASS[step.mark.tone] || styles.readingMarkNeutral}`}>{step.mark.label}</span>
                ) : null}
              </div>
              {step.pair ? (
                <p className={styles.readingPair}>
                  <span><small>나</small>{step.pair.me}</span>
                  <i aria-hidden>×</i>
                  <span><small>최애</small>{step.pair.partner}</span>
                </p>
              ) : null}
              <p className={styles.readingHeadline}>{step.headline}</p>
              <p className={styles.pointText}>{step.text}</p>
              <details className={styles.readingHow}>
                <summary>어떻게 봤나요?</summary>
                <p>{step.method}</p>
                <p className={styles.pointEvidence}>
                  <span>근거</span> {step.evidenceKo}
                </p>
              </details>
            </li>
          ))}
        </ol>
      </section>

      {roles.length > 0 ? (
        <section className={styles.sectionCard} aria-labelledby="dbk-roles-title">
          <h3 id="dbk-roles-title" className={styles.sectionTitle}>{reading.roles.label}</h3>
          <ul className={styles.roleList}>
            {roles.map((role) => (
              <li key={role.label} className={styles.roleItem}>
                <p className={styles.roleTop}>
                  <span className={styles.roleLabel}>{role.label}</span>
                  <b className={styles.roleWho}>{role.who}</b>
                </p>
                <p className={styles.roleText}>{role.text}</p>
                <p className={styles.pointEvidence}>
                  <span>근거</span> {role.evidenceKo}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** 결과 상세: 궁합 5단계 풀이·상상 역할표(옛 기록은 케미 포인트 3 · 상상 장면(라벨) · 티키타카 주의 구간 · 오늘의 덕질 한 줄 · 고지. */
export default function ChemiSections({ copy }: Props) {
  const reading = usableReading(copy.reading);
  return (
    <div className={styles.sections}>
      <div className={`${art.band} ${art.bandBackstage}`} aria-hidden>
        <p className={art.bandLabel}>
          After the show
          <b>Chemi report</b>
        </p>
      </div>
      {reading ? (
        <ReadingSections reading={reading} />
      ) : (
      <section className={styles.sectionCard} aria-labelledby="dbk-points-title">
        <h3 id="dbk-points-title" className={styles.sectionTitle}>케미 포인트</h3>
        <ol className={styles.pointList}>
          {copy.points.map((p) => (
            <li key={p.label} className={styles.pointItem}>
              <span className={styles.pointLabel}>{p.label}</span>
              <p className={styles.pointText}>{p.text}</p>
              <p className={styles.pointEvidence}>
                <span>근거</span> {p.evidenceKo}
              </p>
            </li>
          ))}
        </ol>
      </section>
      )}

      <section className={`${styles.sectionCard} ${styles.scenarioCard}`} aria-labelledby="dbk-scenario-title">
        <p className={styles.scenarioTag}>{copy.scenario.label} · 상상 시나리오</p>
        <h3 id="dbk-scenario-title" className={styles.sectionTitle}>{copy.scenario.setting}</h3>
        <p className={styles.scenarioText}>{copy.scenario.text}</p>
      </section>

      <section className={styles.sectionCard} aria-labelledby="dbk-caution-title">
        <h3 id="dbk-caution-title" className={styles.sectionTitle}>{copy.caution.label}</h3>
        <p className={styles.sectionBody}>{copy.caution.text}</p>
        <p className={styles.pointEvidence}>
          <span>근거</span> {copy.caution.evidenceKo}
        </p>
      </section>

      <section className={`${styles.sectionCard} ${styles.finishCard}`} aria-labelledby="dbk-finish-title">
        <h3 id="dbk-finish-title" className={styles.sectionTitle}>{copy.finish.label}</h3>
        <p className={styles.finishText}>{copy.finish.text}</p>
      </section>

      <ul className={styles.noticeList} aria-label="안내">
        {copy.notices.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}
