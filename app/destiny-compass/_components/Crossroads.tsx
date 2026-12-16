"use client";
import { useReadingAccess } from '@/app/_lib/use-reading-access';
import { useFreeReadingGuard } from '@/app/_lib/use-free-reading-guard';
import { useReadingIdentityReset } from '@/app/_lib/use-reading-identity-reset';
import { freeReadingCopy } from '@/app/_lib/free-reading-copy';
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";

/**
 * STEP 7 운명의 갈림길 — 두 선택지(A/B)의 기운을 명식에 견준다(computeCrossroad).
 * 손님이 확인한 길의 성격(무엇에 관한 길 · 나아감/지킴)만 점수에 들어간다. 적은 말은 성격을 미리 골라 주는 데만 쓴다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PaidResumeArgs, PaidResumeDescriptor } from "@/app/hooks/usePaidResume";
import { Starfield } from "./Starfield";
import { PigFace } from "./PigFace";
import { computeCrossroad, samePath } from "../_engine/crossroad";
import { DIRECTION_KEYS } from "../_engine/constants";
import { getPathCopy, guessPathKind, readPathKind } from "../_lib/path-copy";
import { crossroadConsult } from "../_lib/compass-consult";
import { ConsultCard, ConsultPracticeBlock, ScoreFacts, consultSections, phaseArchiveBody } from "./ConsultView";
import type { LoadingLocale } from "@/constants/loadingMessages";
import { useDestinyCompassCopy } from "../_lib/copy";
import { saveCompassArchive } from "../_lib/archive";
import { detectLocale } from "@/lib/i18n/dictionary";
import styles from "./map.module.css";
import type { DirectionField, DirectionKey, PathKind, PathStance, SystemKey } from "../_engine/types";

/** 손님이 직접 고른 값. hint 는 예시 버튼이 채운 값이라 글을 고치면 다시 짐작한다. */
interface PathPick { direction?: DirectionKey; stance?: PathStance; hint?: boolean }
/** copy.crossroadsHints 네 쌍의 길 성격(모든 언어가 같은 순서). 넷째는 무엇에 관한 일인지 손님이 고른다. */
const HINT_PICKS: readonly [PathPick, PathPick][] = [
  [{ direction: "career", stance: "move" }, { direction: "career", stance: "stay" }],
  [{ direction: "love", stance: "move" }, { direction: "love", stance: "stay" }],
  [{ direction: "venture", stance: "move" }, { direction: "career", stance: "move" }],
  [{ stance: "move" }, { stance: "stay" }],
];

function PathKindFields({ kind, onPick }: { kind: Partial<PathKind>; onPick: (pick: PathPick) => void }) {
  const copy = useDestinyCompassCopy();
  const path = getPathCopy(detectLocale() as LoadingLocale);
  return (
    <>
      <label className={styles.xField}>
        <span>{path.areaLabel}</span>
        <select className={styles.xInput} value={kind.direction ?? ""} onChange={(e) => onPick({ direction: (e.target.value || undefined) as DirectionKey | undefined })}>
          <option value="">{path.choose}</option>
          {DIRECTION_KEYS.map((key) => <option key={key} value={key}>{copy.directionLabel[key]}</option>)}
        </select>
      </label>
      <label className={styles.xField}>
        <span>{path.stanceLabel}</span>
        <select className={styles.xInput} value={kind.stance ?? ""} onChange={(e) => onPick({ stance: (e.target.value || undefined) as PathStance | undefined })}>
          <option value="">{path.choose}</option>
          {(["move", "stay"] as const).map((key) => <option key={key} value={key}>{path.stance[key]}</option>)}
        </select>
      </label>
    </>
  );
}

export function Crossroads({
  field,
  onBack,
  buildResume,
  resumed = null,
}: {
  field: DirectionField;
  onBack: () => void;
  /** 결제 복귀 재개 서술자 생성기. 핸들러 등록은 항상 떠 있는 CompassApp 이 한다. */
  buildResume?: (args?: PaidResumeArgs) => PaidResumeDescriptor;
  /** 결제 복귀로 열렸으면 결제 직전에 입력했던 두 선택지를 되살려 바로 비교를 보여준다. */
  resumed?: { a: string; b: string; kindA?: PathKind | null; kindB?: PathKind | null; requestId?: string } | null;
}) {
  const copy = useDestinyCompassCopy();
  const freeCopy = freeReadingCopy(detectLocale());
  const { free, label, start: startReading } = useReadingAccess("destiny-compass-crossroads");
  const [isPaying, setIsPaying] = useState(false);
  const [a, setA] = useState(resumed?.a || "");
  const [b, setB] = useState(resumed?.b || "");
  const [pickA, setPickA] = useState<PathPick>(resumed?.kindA ?? {});
  const [pickB, setPickB] = useState<PathPick>(resumed?.kindB ?? {});
  const locale = detectLocale() as LoadingLocale;
  const path = getPathCopy(locale);
  const draft = useMemo(() => {
    const guessA = guessPathKind(a);
    const guessB = guessPathKind(b);
    // "고백한다 / 지켜본다"처럼 한쪽에만 주제가 적히면 다른 쪽도 같은 주제로 채운다.
    const topicA = pickA.direction ?? guessA.direction ?? undefined;
    const topicB = pickB.direction ?? guessB.direction ?? undefined;
    const one = { direction: topicA ?? (a.trim() ? topicB : undefined), stance: pickA.stance ?? guessA.stance ?? undefined };
    const two = { direction: topicB ?? (b.trim() ? topicA : undefined), stance: pickB.stance ?? guessB.stance ?? undefined };
    return { a: one, b: two };
  }, [a, b, pickA, pickB]);
  const kinds = useMemo(() => {
    const kindA = readPathKind(draft.a);
    const kindB = readPathKind(draft.b);
    return kindA && kindB ? { a: kindA, b: kindB } : null;
  }, [draft]);
  const identical = Boolean(kinds && samePath(kinds.a, kinds.b));
  // 결제를 마치고 돌아왔는데 길의 성격이 비어 있으면(예전 화면에서 결제) 성격만 고르게 하고 다시 결제하지 않는다.
  const [prepaid, setPrepaid] = useState(Boolean(resumed?.requestId) && !(kinds && !identical));
  const [compared, setCompared] = useState(Boolean(resumed?.a && resumed?.b && kinds && !identical));
  const [error, setError] = useState<string | null>(null);

  const result = useMemo(
    () => (compared && kinds && !identical && a.trim() && b.trim() ? computeCrossroad(field, a, b, kinds) : null),
    [compared, field, a, b, kinds, identical],
  );
  const ko = locale === "ko";
  const consult = useMemo(() => (result && ko ? crossroadConsult(field, result) : null), [result, ko, field]);
  const systems = useMemo(
    () => (field.sources.length ? field.sources : (["saju", "ziwei"] as SystemKey[])),
    [field.sources],
  );
  // 결제가 끝나 아직 보관함에 보내지 않은 결제. 비교가 그려지면 한 번 보내고 비운다.
  const paidRef = useRef<{ requestId: string; accessMethod?: string } | null>(
    resumed?.requestId ? { requestId: resumed.requestId } : null,
  );

  useEffect(() => {
    const paid = paidRef.current;
    if (!result || !paid) return;
    paidRef.current = null;
    const [optA, optB] = result.options;
    const rec = result.options.find((o) => o.id === result.recommended) ?? optA;
    saveCompassArchive("destiny-compass-crossroads", {
      ...paid,
      facts: { optionA: optA.labelKey, optionB: optB.labelKey, recommended: rec.labelKey, score: rec.total, scoreA: optA.total, scoreB: optB.total },
      sections: consultSections(consult, [
        ...result.options.map((opt, index) => ({
          title: opt.id === result.recommended ? `${opt.labelKey} · ${copy.recommendedBadge}` : opt.labelKey,
          body: phaseArchiveBody({
            head: [`${copy.totalEnergyLabel} ${opt.total}`, ...systems.map((sys) => `${copy.systemLabel[sys]} ${opt.systemScores[sys] ?? 0}`)].join("\n"),
            paragraphs: consult?.paths[index].paragraphs ?? [`${copy.directionLabel[opt.direction]} · ${path.stance[opt.stance]}`],
            facts: opt.facts, ko,
          }),
        })),
        ...(consult ? [] : [{ title: copy.pigSpeakerName, body: copy.crossroadsResultPigLine(rec.labelKey) }]),
      ]),
    });
  }, [result, copy, systems, consult, path, ko]);

  const beginFreeReading = useFreeReadingGuard(JSON.stringify([field, a, b]));
  useReadingIdentityReset(() => { setCompared(false); setA(""); setB(""); setPickA({}); setPickB({}); setPrepaid(false); paidRef.current = null; setError(null); setIsPaying(false); });
  const compare = useCallback(async () => {
    if (!a.trim() || !b.trim() || !kinds || identical) return;
    if (prepaid && paidRef.current) { setPrepaid(false); setCompared(true); return; }
    const request = beginFreeReading(); if (!request) return;
    setIsPaying(true); setError(null);
    try {
      const access = await startReading({ reason: copy.crossroadsGateReason, resume: () => buildResume?.({ a, b, directionA: kinds.a.direction, stanceA: kinds.a.stance, directionB: kinds.b.direction, stanceB: kinds.b.stance }) });
      if (!request.valid()) return;
      if (!access.ok) {
        if (access.code !== "PAYMENT_CANCELLED") setError(access.code === "AUTH_REQUIRED" ? copy.loginRequiredError : access.message || copy.paymentFailedError);
        return;
      }
      paidRef.current = access.receipt;
      setCompared(true);
    } catch { if (request.valid()) setError(copy.paymentFailedError); }
    finally { if (request.latest()) setIsPaying(false); request.finish(); }
  }, [beginFreeReading, copy, a, b, kinds, identical, prepaid, startReading, buildResume]);

  return (
    <div className={`${styles.resultStage} ${styles.nightStage}`}>
      <Starfield />
      <header className={styles.mapHeader}>
        <span className={styles.mapKicker}>The Crossroad</span>
        <h1 className={styles.mapTitle}>{copy.crossroadsTitle}</h1>
      </header>

      <div className={styles.resultBody}>
        {!result && detectLocale() === "ko" && <div style={{width:"100%",maxWidth:540,margin:"0 auto 24px",color:"#463a31",background:"#eee7dc",borderRadius:12}}><CraftedProductDisclosure featureKey="destiny-compass-crossroads" summaryLabel="갈림길 기운 비교 상세 안내" /></div>}
        {!result ? (
          <>
            <div className={styles.resultSpeak}>
              <PigFace expression="think" height={72} className={styles.speakPigDark} />
              <div className={styles.resultBubble}>
                <div className={styles.resultWho}>{copy.pigSpeakerName}</div>
                <p>{copy.crossroadsPigIntro}</p>
              </div>
            </div>

            <div className={styles.xForm}>
              <label className={styles.xField}>
                <span>{copy.fieldALabel}</span>
                <input
                  className={styles.xInput}
                  value={a}
                  onChange={(e) => { setA(e.target.value); if (pickA.hint) setPickA({}); }}
                  placeholder={copy.fieldAPlaceholder}
                  aria-label={copy.fieldAAriaLabel}
                  maxLength={40}
                />
              </label>
              <span className={styles.xVs} aria-hidden="true">VS</span>
              <label className={styles.xField}>
                <span>{copy.fieldBLabel}</span>
                <input
                  className={styles.xInput}
                  value={b}
                  onChange={(e) => { setB(e.target.value); if (pickB.hint) setPickB({}); }}
                  placeholder={copy.fieldBPlaceholder}
                  aria-label={copy.fieldBAriaLabel}
                  maxLength={40}
                />
              </label>
            </div>

            <div className={styles.xHints}>
              {copy.crossroadsHints.map(([ha, hb], index) => (
                <button
                  key={ha}
                  type="button"
                  className={styles.xHint}
                  onClick={() => {
                    setA(ha);
                    setB(hb);
                    setPickA({ ...HINT_PICKS[index]?.[0], hint: true });
                    setPickB({ ...HINT_PICKS[index]?.[1], hint: true });
                  }}
                >
                  {ha} vs {hb}
                </button>
              ))}
            </div>

            <div className={styles.xKinds}>
              <fieldset><legend>{a.trim() || copy.fieldALabel}</legend><PathKindFields kind={draft.a} onPick={(pick) => setPickA((prev) => ({ ...prev, ...pick, hint: false }))} /></fieldset>
              <fieldset><legend>{b.trim() || copy.fieldBLabel}</legend><PathKindFields kind={draft.b} onPick={(pick) => setPickB((prev) => ({ ...prev, ...pick, hint: false }))} /></fieldset>
            </div>
            {identical && <p className={styles.gateError} role="status">{path.samePath}</p>}

            <div className={styles.resultCtas}>
              <button
                type="button"
                data-cd-reading-action="primary" className={styles.resultCta}
                disabled={!a.trim() || !b.trim() || !kinds || identical || isPaying}
                onClick={compare}
              >
                {isPaying ? (free ? freeCopy.checking : copy.compareButtonBusy) : prepaid ? `${copy.compareButton} →` : `${copy.compareButton} · ${label} →`}
              </button>
              <button type="button" className={styles.resultCtaGhost} onClick={onBack}>
                {copy.backButton}
              </button>
            </div>
            {error && (
              <p className={styles.gateError} role="alert">
                {error}
              </p>
            )}
          </>
        ) : (
          <>
            <div className={styles.xCards}>
              {result.options.map((opt) => {
                const isRec = opt.id === result.recommended;
                return (
                  <div key={opt.id} className={`${styles.xCard} ${isRec ? styles.xCardRec : ""}`}>
                    {isRec && <span className={styles.xBadge}>{copy.recommendedBadge}</span>}
                    <div className={styles.xOptLabel}>{opt.labelKey}</div>
                    <div className={styles.xKindLine}>{copy.directionLabel[opt.direction]} · {path.stance[opt.stance]}</div>
                    <div className={styles.xTotal}>
                      {opt.total}
                      <span>{copy.totalEnergyLabel}</span>
                    </div>
                    {systems.map((sys) => (
                      <div key={sys} className={styles.xSysRow}>
                        <span className={styles.xSysLabel}>{copy.systemLabel[sys]}</span>
                        <span className={styles.xSysTrack}>
                          <i style={{ transform: `scaleX(${(opt.systemScores[sys] ?? 0) / 100})` }} />
                        </span>
                        <span className={styles.xSysVal}>{opt.systemScores[sys] ?? 0}</span>
                      </div>
                    ))}
                    <ScoreFacts facts={opt.facts} />
                  </div>
                );
              })}
            </div>

            {consult ? (
              <>
                <ConsultCard chapter={consult.answer} />
                <ConsultCard chapter={consult.temperament} />
                {consult.paths.map((chapter) => <ConsultCard key={chapter.title} chapter={chapter} />)}
                <ConsultPracticeBlock rows={consult.practice} />
              </>
            ) : <div className={styles.resultSpeak}>
              <PigFace expression="talk" height={72} className={styles.speakPigDark} />
              <div className={styles.resultBubble}>
                <div className={styles.resultWho}>{copy.pigSpeakerName}</div>
                <p>{copy.crossroadsResultPigLine(result.options.find((o) => o.id === result.recommended)?.labelKey ?? "")}</p>
              </div>
            </div>}

            <div className={styles.resultCtas}>
              <button type="button" className={styles.resultCtaGhost} onClick={() => setCompared(false)}>
                {copy.compareAgainButton}
              </button>
              <button type="button" className={styles.resultCtaText} onClick={onBack}>
                {copy.backToCompassButton}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
