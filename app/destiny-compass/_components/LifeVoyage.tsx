"use client";
import { useReadingAccess } from '@/app/_lib/use-reading-access';
import { useFreeReadingGuard } from '@/app/_lib/use-free-reading-guard';
import { useReadingIdentityReset } from '@/app/_lib/use-reading-identity-reset';
import { freeReadingCopy } from '@/app/_lib/free-reading-copy';
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";

/**
 * STEP 8·11 삶의 항로 — DirectionField.timeline(30일/90일/1년/3년 · weather/momentum)을
 * 항해 메타포로 연출(연이 내레이션). 읽기 전용 소비, 추가 계산 없음.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PaidResumeArgs, PaidResumeDescriptor } from "@/app/hooks/usePaidResume";
import { Starfield } from "./Starfield";
import { PigFace } from "./PigFace";
import { useDestinyCompassCopy } from "../_lib/copy";
import { saveCompassArchive } from "../_lib/archive";
import { detectLocale } from "@/lib/i18n/dictionary";
import styles from "./map.module.css";
import type { DirectionField, TimelineKey, Weather } from "../_engine/types";
import { voyageConsult } from "../_lib/compass-consult";
import { ConsultCard, ConsultPracticeBlock, ScoreFacts, consultSections, phaseArchiveBody } from "./ConsultView";

const PERIOD_KEYS: TimelineKey[] = ["d30", "d90", "y1", "y3"];

/** 날씨 이모지 — 로케일 무관(장식 아이콘). */
const WEATHER_ICON: Record<Weather, string> = { clear: "☀️", breeze: "⛵", fog: "🌫️", storm: "🌊" };

export function LifeVoyage({
  field,
  onBack,
  buildResume,
  autoRevealed = false,
  resumeRequestId = "",
}: {
  field: DirectionField;
  onBack: () => void;
  /** 결제 복귀 재개 서술자 생성기. 핸들러 등록은 항상 떠 있는 CompassApp 이 한다. */
  buildResume?: (args?: PaidResumeArgs) => PaidResumeDescriptor;
  /** 결제 복귀로 이 화면이 열렸으면 처음부터 공개 상태다(결제는 이미 끝났다). */
  autoRevealed?: boolean;
  /** 결제 복귀면 그 결제의 requestId — 보관함 저장 증빙이다. */
  resumeRequestId?: string;
}) {
  const copy = useDestinyCompassCopy();
  const freeCopy = freeReadingCopy(detectLocale());
  const { free, label, start: startReading } = useReadingAccess("destiny-compass-life-voyage");
  const [isPaying, setIsPaying] = useState(false);
  const [revealed, setRevealed] = useState(autoRevealed);
  const [error, setError] = useState<string | null>(null);
  // 결제가 끝나 아직 보관함에 보내지 않은 결제. 공개되면 한 번 보내고 비운다.
  const paidRef = useRef<{ requestId: string; accessMethod?: string } | null>(
    autoRevealed && resumeRequestId ? { requestId: resumeRequestId } : null,
  );

  const beginFreeReading = useFreeReadingGuard(JSON.stringify(field));
  useReadingIdentityReset(() => { setRevealed(false); paidRef.current = null; setError(null); setIsPaying(false); });
  const reveal = useCallback(async () => {

    const request = beginFreeReading(); if (!request) return;
    setIsPaying(true); setError(null);
    try {
      const access = await startReading({ reason: copy.lifeVoyageGateReason, resume: () => buildResume?.() });
      if (!request.valid()) return;
      if (!access.ok) {
        if (access.code !== "PAYMENT_CANCELLED") setError(access.code === "AUTH_REQUIRED" ? copy.loginRequiredError : access.message || copy.paymentFailedError);
        return;
      }
      paidRef.current = access.receipt;
      setRevealed(true);
    } catch { if (request.valid()) setError(copy.paymentFailedError); }
    finally { if (request.latest()) setIsPaying(false); request.finish(); }
  }, [beginFreeReading, copy, startReading, buildResume]);

  const ko = detectLocale() === "ko";
  const consult = useMemo(() => (revealed && ko ? voyageConsult(field) : null), [revealed, ko, field]);
  const phases = field.raw.saju?.saju?.phases;

  useEffect(() => {
    const paid = paidRef.current;
    if (!revealed || !paid) return;
    paidRef.current = null;
    saveCompassArchive("destiny-compass-life-voyage", {
      ...paid,
      facts: { score: field.primary.score, ...Object.fromEntries(PERIOD_KEYS.map((key) => [key, field.timeline[key].momentum])) },
      sections: consultSections(consult, PERIOD_KEYS.map((key) => {
        const phase = field.timeline[key];
        const w = copy.lifeVoyageWeather[phase.weather];
        const row = consult?.phases.find((item) => item.key === key);
        return {
          title: row?.title ?? `${copy.voyagePeriodLabel[key]}${copy.voyagePeriodSuffix}`,
          body: phaseArchiveBody({ head: `${w.label} · ${copy.cruiseIndexSuffix} ${phase.momentum}`, paragraphs: row?.paragraphs ?? [w.head], facts: phases?.[key].facts ?? [], ko }),
        };
      })),
    });
  }, [revealed, field, copy, consult, phases, ko]);

  return (
    <div className={`${styles.resultStage} ${styles.nightStage}`}>
      <Starfield />
      <header className={styles.mapHeader}>
        <span className={styles.mapKicker}>The Life Voyage</span>
        <h1 className={styles.mapTitle}>{copy.lifeVoyageTitle}</h1>
      </header>

      <div className={styles.resultBody}>
        {!revealed && detectLocale() === "ko" && <div style={{width:"100%",maxWidth:540,margin:"0 auto 24px",color:"#463a31",background:"#eee7dc",borderRadius:12}}><CraftedProductDisclosure featureKey="destiny-compass-life-voyage" summaryLabel="삶의 항로 상세 안내" /></div>}
        <div className={styles.resultSpeak}>
          <PigFace expression="talk" height={80} className={styles.speakPigDark} />
          <div className={styles.resultBubble}>
            <div className={styles.resultWho}>{copy.pigSpeakerName}</div>
            <p>{revealed ? copy.lifeVoyageRevealedPigLine : copy.lifeVoyageNotRevealedPigLine}</p>
          </div>
        </div>

        {revealed ? (
          <>
          {consult && <ConsultCard chapter={consult.temperament} />}
          <ol className={styles.voyageTrack}>
            {PERIOD_KEYS.map((key, i) => {
              const phase = field.timeline[key];
              const w = copy.lifeVoyageWeather[phase.weather];
              const row = consult?.phases.find((item) => item.key === key);
              return (
                <li key={key} className={styles.voyageStop} data-tone={phase.weather}>
                  <div className={styles.voyageMark}>
                    <span className={styles.voyageIcon} aria-hidden="true">{WEATHER_ICON[phase.weather]}</span>
                    {i < PERIOD_KEYS.length - 1 && <span className={styles.voyageLink} aria-hidden="true" />}
                  </div>
                  <div className={styles.voyageCard}>
                    <div className={styles.voyagePeriod}>{row?.title ?? `${copy.voyagePeriodLabel[key]}${copy.voyagePeriodSuffix}`}</div>
                    <div className={styles.voyageWeather}>
                      {w.label} <span aria-hidden="true">·</span> {copy.cruiseIndexSuffix} {phase.momentum}
                    </div>
                    <span className={styles.voyageBar}>
                      <i style={{ transform: `scaleX(${phase.momentum / 100})` }} />
                    </span>
                    {(row?.paragraphs ?? [w.head]).map((text) => <p key={text} className={styles.voyageHead}>{text}</p>)}
                    <ScoreFacts facts={phases?.[key].facts ?? []} />
                  </div>
                </li>
              );
            })}
          </ol>
          {consult && <><ConsultCard chapter={consult.answer} /><ConsultPracticeBlock rows={consult.practice} /></>}
          </>
        ) : (
          <div className={styles.voyageLock}>
            <span className={styles.voyageLockIcon} aria-hidden="true">🧭</span>
            <p className={styles.voyageLockText}>{copy.lifeVoyageLockText}</p>
          </div>
        )}

        <div className={styles.resultCtas}>
          {!revealed && (
            <button type="button" data-cd-reading-action="primary" className={styles.resultCta} disabled={isPaying} onClick={reveal}>
              {isPaying ? (free ? freeCopy.checking : copy.revealButtonBusy) : `${copy.lifeVoyageRevealButton} · ${label}`}
            </button>
          )}
          <button type="button" className={styles.resultCtaGhost} onClick={onBack}>
            ← {copy.backToCompassButton}
          </button>
        </div>
        {error && (
          <p className={styles.gateError} role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
