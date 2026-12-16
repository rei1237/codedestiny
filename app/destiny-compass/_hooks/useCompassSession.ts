/**
 * 운명의 나침반 세션 — [히어로 → 생년 → 선택 무대(고민 입력) → 처리 → 결과 → 오늘].
 * 고민 제출 시 computeDirectionField(결정론)를 실행하고, 최소 연출 시간(안개/사고)을 함께 대기.
 * dateSeed는 UI에서 KST 민용일 주입(엔진은 순수 — Date는 여기서만).
 */
import { useEffect, useCallback, useMemo, useRef, useState } from "react";
import type { AnimalDestinyInput } from "@/app/saju/animal-destiny/lib/types";
import type { CompassInput, DirectionField } from "../_engine/types";
import { COMPASS_ENGINE_VERSION, computeDirectionField } from "../_engine/directionScore";
import { drawTodayCard } from "../_lib/today-card";
import { useDestinyCompassCopy } from "../_lib/copy";

export type CompassStep = "hub" | "birth" | "map" | "processing" | "reveal" | "result" | "crossroad" | "futureSim" | "voyage" | "today" | "arrival";
/** 무대 위상 — 낮에 길을 정하고, 밤에 별을 읽는다. */
export type StagePhase = "day" | "dusk" | "night";

/**
 * 처리 화면 최소 노출.
 * 이전 3,400ms 는 순수 연출 타이머였다. 지금은 낮→황혼→밤 전환(400 + 1,200 + 900ms)이
 * 끝까지 보이도록 보장하는 하한일 뿐이고, 실제 종료 시점은 computeDirectionField 가 정한다.
 */
const PROCESS_MIN_MS = 2200;
const DUSK_AT_MS = 250;
const NIGHT_AT_MS = 650;

function kstDateSeed(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sha256Hex(raw: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 결제 리다이렉트 복귀는 새 문서라 birth·situation·input·field 가 전부 사라진다.
 * 잎 화면(갈림길·미래 시뮬·항로)과 심층 리포트는 그 넷이 없으면 아예 렌더되지 않으므로
 * 계산이 성공한 시점에 이 탭에만 남겨 두고 재개 때 되살린다.
 */
const SESSION_SNAPSHOT_KEY = "cd-compass:session.v1";

type CompassSnapshot = {
  birth: AnimalDestinyInput;
  situation: string;
  input: CompassInput;
  field: DirectionField;
};

function writeSnapshot(snapshot: CompassSnapshot): void {
  try {
    sessionStorage.setItem(SESSION_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    /* storage 불가 시 무시 — 재개만 포기한다 */
  }
}

function readSnapshot(): CompassSnapshot | null {
  try {
    const raw = sessionStorage.getItem(SESSION_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompassSnapshot;
    return parsed?.birth && parsed?.input && parsed?.field ? parsed : null;
  } catch {
    return null;
  }
}

function clearSnapshot(): void {
  try {
    sessionStorage.removeItem(SESSION_SNAPSHOT_KEY);
  } catch {
    /* storage 불가 시 무시 */
  }
}

function readCache(key: string): DirectionField | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as DirectionField) : null;
  } catch {
    return null;
  }
}
function writeCache(key: string, field: DirectionField): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(field));
  } catch {
    /* storage 불가 시 무시 */
  }
}

export function useCompassSession(initialStep: CompassStep = "birth") {
  const copy = useDestinyCompassCopy();
  const [step, setStep] = useState<CompassStep>(initialStep);
  const [birth, setBirth] = useState<AnimalDestinyInput | null>(null);
  const [situation, setSituation] = useState("");
  const [field, setField] = useState<DirectionField | null>(null);
  // 리포트 호출에 그대로 넘겨야 하므로 계산에 쓴 입력을 보관한다(생년+감정+dateSeed).
  const [input, setInput] = useState<CompassInput | null>(null);
  const [stagePhase, setStagePhase] = useState<StagePhase>("day");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phaseTimers = useRef<number[]>([]);
  const revision = useRef(0);
  const currentStep = useRef(step); currentStep.current = step;

  const clearPhaseTimers = useCallback(() => {
    for (const id of phaseTimers.current) window.clearTimeout(id);
    phaseTimers.current = [];
  }, []);

  const submitConcern = useCallback(
    async (concern: string) => {
      if (!birth) return;
      const ticket = ++revision.current;
      setSituation(concern);
      setError(null);
      setLoading(true);
      setStep("processing");

      // 낮 → 황혼 → 밤. 토큰은 원자적으로 갈아끼우고 배경만 크로스페이드한다(map.module.css).
      clearPhaseTimers();
      phaseTimers.current.push(window.setTimeout(() => setStagePhase("dusk"), DUSK_AT_MS));
      phaseTimers.current.push(window.setTimeout(() => setStagePhase("night"), NIGHT_AT_MS));

      const dateSeed = kstDateSeed();
      const owner = await sha256Hex(JSON.stringify(birth));
      const cacheKey = "cd-compass:" + (await sha256Hex(JSON.stringify({ v: COMPASS_ENGINE_VERSION, b: birth, s: concern, d: dateSeed })));
      if (ticket !== revision.current) return;
      const nextInput: CompassInput = { birth, situation: concern, answers: [], dateSeed, tarotCard: drawTodayCard(dateSeed, owner) };
      try {
        const cached = readCache(cacheKey);
        const [result] = await Promise.all([
          cached ? Promise.resolve(cached) : computeDirectionField(nextInput),
          sleep(PROCESS_MIN_MS),
        ]);
        if (ticket !== revision.current) return;
        if (!cached) writeCache(cacheKey, result);
        setInput(nextInput);
        setField(result);
        writeSnapshot({ birth, situation: concern, input: nextInput, field: result });
        setStep("reveal"); // 길 발견(맵에 빛나는 경로) → 사용자가 결과로 진입
      } catch {
        if (ticket !== revision.current) return;
        clearPhaseTimers();
        setStagePhase("day");
        setError(copy.fogErrorMessage);
        setStep("map");
      } finally {
        if (ticket === revision.current) setLoading(false);
      }
    },
    [birth, clearPhaseTimers, copy],
  );

  /**
   * 결제 복귀 재개용 — 스냅샷이 있으면 세션을 되살린다.
   * `false` 면 호출부가 재개를 포기하고 '지금 열기' 카드로 떨어진다.
   * 예전 점수 판으로 저장된 스냅샷은 같은 입력·같은 날짜로 다시 계산한다(아직 열어 보지 않은 결과라 바뀌는 구매본은 없다).
   */
  const restoreSnapshot = useCallback(async () => {
    const snapshot = readSnapshot();
    if (!snapshot) return false;
    let { input: savedInput, field: savedField } = snapshot;
    if (savedField.engineVersion !== COMPASS_ENGINE_VERSION) {
      try {
        const owner = await sha256Hex(JSON.stringify(snapshot.birth));
        savedInput = { birth: snapshot.birth, situation: snapshot.situation, answers: [], dateSeed: savedInput.dateSeed, tarotCard: drawTodayCard(savedInput.dateSeed, owner) };
        // seed 는 심층 리포트의 구매·저장 키다. 이미 산 리포트를 그대로 찾도록 옛 값을 지킨다.
        savedField = { ...(await computeDirectionField(savedInput)), seed: savedField.seed };
        writeSnapshot({ ...snapshot, input: savedInput, field: savedField });
      } catch {
        return false;
      }
    }
    setBirth(snapshot.birth);
    setSituation(snapshot.situation || "");
    setInput(savedInput);
    setField(savedField);
    setError(null);
    setStagePhase("night");
    return true;
  }, []);

  const reset = useCallback(() => {
    revision.current++;
    setLoading(false);
    clearPhaseTimers();
    clearSnapshot();
    setField(null);
    setInput(null);
    setSituation("");
    setError(null);
    setStagePhase("day");
    setStep("map");
  }, [clearPhaseTimers]);

  useEffect(() => {
    const clear = () => {
      reset(); setBirth(null); setStep('hub');
      try { Object.keys(sessionStorage).filter(key => key.startsWith('cd-compass:')).forEach(key => sessionStorage.removeItem(key)); } catch {}
    };
    const events = ['cd:auth-changed', 'cd:auth-session-invalidated', 'cd:profile-changed', 'destiny:profile-changed', 'cd:current-profile-changed'];
    const back = () => { revision.current++; clearPhaseTimers(); setLoading(false); if (currentStep.current === 'processing') setStep('map'); };
    const storage = (event: StorageEvent) => { if (!event.key || /auth|profile|cdToken/.test(event.key)) clear(); };
    document.addEventListener('destinyProfileChanged', clear);
    events.forEach(event => window.addEventListener(event, clear)); window.addEventListener('popstate', back); window.addEventListener('storage', storage);
    return () => { document.removeEventListener('destinyProfileChanged', clear); revision.current++; clearPhaseTimers(); events.forEach(event => window.removeEventListener(event, clear)); window.removeEventListener('popstate', back); window.removeEventListener('storage', storage); };
  }, [reset, clearPhaseTimers]);

  return useMemo(
    () => ({ step, setStep, birth, setBirth, situation, field, input, stagePhase, loading, error, submitConcern, reset, restoreSnapshot }),
    [step, birth, situation, field, input, stagePhase, loading, error, submitConcern, reset, restoreSnapshot],
  );
}
