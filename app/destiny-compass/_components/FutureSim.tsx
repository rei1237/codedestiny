"use client";
import { useReadingAccess } from '@/app/_lib/use-reading-access';
import { useFreeReadingGuard } from '@/app/_lib/use-free-reading-guard';
import { useReadingIdentityReset } from '@/app/_lib/use-reading-identity-reset';
import { freeReadingCopy } from '@/app/_lib/free-reading-copy';
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";

/**
 * STEP 8 미래 시뮬레이션 — 지도 경로 위 시점 마커(현재/30일/90일/1년)를 눌러 구간 이야기를 본다.
 * DirectionField.timeline(이미 계산된 결정론 데이터) 읽기 전용. 무료 계산형 3프리뷰 중 하나. 추가 계산 없음.
 * 로그인 확인 뒤 계산형 시점을 무료로 펼치며, 과거 구매 복원은 유지한다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PaidResumeArgs, PaidResumeDescriptor } from "@/app/hooks/usePaidResume";
import { Starfield } from "./Starfield";
import { PigFace } from "./PigFace";
import { useDestinyCompassCopy } from "../_lib/copy";
import { saveCompassArchive } from "../_lib/archive";
import { detectLocale } from "@/lib/i18n/dictionary";
import styles from "./map.module.css";
import type { DirectionField, PhaseKey, TimelineKey, Weather } from "../_engine/types";
import { futureSimConsult } from "../_lib/compass-consult";
import { ConsultCard, ConsultPracticeBlock, ScoreFacts, consultSections, phaseArchiveBody } from "./ConsultView";

interface Stop {
  key: PhaseKey;
  label: string;
  x: number;
  y: number;
  momentum: number;
  weather: Weather;
}

export function FutureSim({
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
  const { free, label, start: startReading } = useReadingAccess("destiny-compass-future-sim");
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
      const access = await startReading({ reason: copy.futureSimGateReason, resume: () => buildResume?.() });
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

  // 지금(이달 운) + 30/90/1년(timeline). 지도 경로 위 좌표(%)로 배치.
  const stops = useMemo<Stop[]>(() => {
    const T = (k: TimelineKey) => field.timeline[k];
    return [
      { key: "now", label: copy.futureSimStopLabel.now, x: 10, y: 72, momentum: field.now.momentum, weather: field.now.weather },
      { key: "d30", label: copy.futureSimStopLabel.d30, x: 36, y: 52, momentum: T("d30").momentum, weather: T("d30").weather },
      { key: "d90", label: copy.futureSimStopLabel.d90, x: 62, y: 60, momentum: T("d90").momentum, weather: T("d90").weather },
      { key: "y1", label: copy.futureSimStopLabel.y1, x: 88, y: 30, momentum: T("y1").momentum, weather: T("y1").weather },
    ];
  }, [field, copy]);
  const [sel, setSel] = useState<PhaseKey>("now");
  const active = stops.find((s) => s.key === sel) ?? stops[0];
  const w = copy.futureSimWeather[active.weather];
  const ko = detectLocale() === "ko";
  const consult = useMemo(() => (revealed && ko ? futureSimConsult(field) : null), [revealed, ko, field]);
  const phases = field.raw.saju?.saju?.phases;
  const activeConsult = consult?.phases.find((row) => row.key === active.key);

  useEffect(() => {
    const paid = paidRef.current;
    if (!revealed || !paid) return;
    paidRef.current = null;
    saveCompassArchive("destiny-compass-future-sim", {
      ...paid,
      facts: Object.fromEntries(stops.map((s) => [s.key === "now" ? "score" : s.key, s.momentum])),
      sections: consultSections(consult, stops.map((s) => {
        const row = consult?.phases.find((item) => item.key === s.key);
        return {
          title: row?.title ?? s.label,
          body: phaseArchiveBody({
            head: `${copy.futureSimWeather[s.weather].label} · ${copy.cruiseIndexSuffix} ${s.momentum}`,
            paragraphs: row?.paragraphs ?? [copy.futureSimWeather[s.weather].head],
            facts: phases?.[s.key].facts ?? [], ko,
          }),
        };
      })),
    });
  }, [revealed, stops, copy, consult, phases, ko]);

  // 경로 폴리라인 좌표(viewBox 100×100)
  const poly = stops.map((s) => `${s.x},${s.y}`).join(" ");

  return (
    <div className={`${styles.resultStage} ${styles.nightStage}`}>
      <Starfield />
      <header className={styles.mapHeader}>
        <span className={styles.mapKicker}>The Future Voyage</span>
        <h1 className={styles.mapTitle}>{copy.futureSimTitle}</h1>
      </header>

      <div className={styles.resultBody}>
        {!revealed && detectLocale() === "ko" && <div style={{width:"100%",maxWidth:540,margin:"0 auto 24px",color:"#463a31",background:"#eee7dc",borderRadius:12}}><CraftedProductDisclosure featureKey="destiny-compass-future-sim" summaryLabel="미래 시뮬레이션 상세 안내" /></div>}
        <div className={styles.resultSpeak}>
          <PigFace expression="talk" height={78} className={styles.speakPigDark} />
          <div className={styles.resultBubble}>
            <div className={styles.resultWho}>{copy.pigSpeakerName}</div>
            <p>{revealed ? copy.futureSimRevealedPigLine : copy.futureSimNotRevealedPigLine}</p>
          </div>
        </div>

        {revealed ? (
          <>
            {/* 지도 경로 + 시점 마커 */}
            <div className={styles.simField}>
              <svg className={styles.simPath} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points={poly} fill="none" stroke="rgba(232,213,163,.5)" strokeWidth="1.2" strokeDasharray="2 3" strokeLinecap="round" />
                <polyline points={poly} fill="none" stroke="rgba(255,240,184,.85)" strokeWidth="0.7" strokeLinecap="round" />
              </svg>
              {stops.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`${styles.simStop} ${sel === s.key ? styles.simStopOn : ""}`}
                  style={{ left: `${s.x}%`, top: `${s.y}%` }}
                  data-tone={s.weather}
                  onClick={() => setSel(s.key)}
                  aria-pressed={sel === s.key}
                  aria-label={copy.futureSimStopAriaLabel(s.label, copy.futureSimWeather[s.weather].label, s.momentum)}
                >
                  <span className={styles.simStar} aria-hidden="true" />
                  <span className={styles.simStopLabel}>{s.label}</span>
                </button>
              ))}
            </div>

            {/* 선택 시점 스토리 */}
            <div className={styles.simStory} data-tone={active.weather}>
              <div className={styles.simStoryTop}>
                <span className={styles.simStoryPeriod}>{active.label}</span>
                <span className={styles.simStoryWeather}>{w.label} · {copy.cruiseIndexSuffix} {active.momentum}</span>
              </div>
              <span className={styles.voyageBar}>
                <i style={{ transform: `scaleX(${active.momentum / 100})` }} />
              </span>
              {activeConsult
                ? <><strong className={styles.consultPhase}>{activeConsult.title}</strong>{activeConsult.paragraphs.map((text) => <p key={text} className={styles.simStoryHead}>{text}</p>)}</>
                : <p className={styles.simStoryHead}>{w.head}</p>}
              <ScoreFacts facts={phases?.[active.key].facts ?? []} />
            </div>
            {consult && <><ConsultCard chapter={consult.answer} /><ConsultCard chapter={consult.temperament} /><ConsultPracticeBlock rows={consult.practice} /></>}
          </>
        ) : (
          <div className={styles.voyageLock}>
            <span className={styles.voyageLockIcon} aria-hidden="true">🧭</span>
            <p className={styles.voyageLockText}>{copy.futureSimLockText}</p>
          </div>
        )}

        {error && <p className={styles.gateError} role="alert">{error}</p>}

        <div className={styles.resultCtas}>
          {!revealed && (
            <button type="button" data-cd-reading-action="primary" className={styles.resultCta} disabled={isPaying} onClick={reveal}>
              {isPaying ? (free ? freeCopy.checking : copy.revealButtonBusy) : `${copy.futureSimRevealButton} · ${label}`}
            </button>
          )}
          <button type="button" className={styles.resultCtaGhost} onClick={onBack}>
            ← {copy.backToCompassButton}
          </button>
        </div>
      </div>
    </div>
  );
}
