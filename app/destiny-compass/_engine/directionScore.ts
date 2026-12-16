/**
 * Layer 2 오케스트레이터 — 가용 엔진 어댑터 기여를 가중 blend해 결정론적 DirectionField를 만든다.
 * 점수는 모두 계산된 사실에서 나온다: 방향은 사주 십성·용신과 자미 궁의 세력에 숙요·타로·바라가 힘을 보태고,
 * 시기는 사주 대운·세운·월운 판정(_engine/sajuReading.ts) 그대로다. 해시로 점수를 흔들지 않는다.
 * 결정론: Math.random/Date 미사용. 시간 의존은 input.dateSeed(명시 주입)만.
 * 근거: docs/destiny-compass/step3-architecture.md §3.
 */
import type {
  CompassInput,
  DirectionField,
  DirectionScore,
  EngineContribution,
  SajuPhase,
  ScoreBand,
  Severity,
  SystemKey,
  TimelineKey,
  TimelinePhase,
  Weather,
} from "./types";
import { BAND_THRESHOLD, DIRECTION_KEYS, WEATHER_THRESHOLD } from "./constants";
import { availableAdapters, normalizedWeights } from "./adapters/registry";

/** 점수 계산 판. 값이 달라지는 변경마다 올린다 — 세션 스냅샷·캐시가 옛 판과 섞이지 않는다. */
export const COMPASS_ENGINE_VERSION = "compass-grounded-20261216";

const TIMELINE_KEYS: readonly TimelineKey[] = ["d30", "d90", "y1", "y3"];
/** 여덟 방향을 모두 읽는 체계. 나머지(숙요·타로·바라)는 해당하는 방향에만 힘을 보탠다. */
const FULL_SYSTEMS: readonly SystemKey[] = ["saju", "ziwei"];
/** 보태는 체계의 기여 1.0이 가중치 1.0일 때의 점수. 세 체계를 다 합쳐도 한 방향에 10점 남짓이다. */
const ACCENT_POINTS = 40;

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}
function clamp0100(n: number): number {
  return n < 0 ? 0 : n > 100 ? 100 : n;
}
// 상단 톤다운: 90 초과 구간을 90~97로 눌러 '100' 극단을 지운다(운세는 단정 지양).
// 밴드 경계(strong 70 / steady 45)엔 영향이 없도록 90 이하는 그대로 둔다.
function softenScore(n: number): number {
  return n <= 90 ? n : Math.round(90 + (n - 90) * 0.7);
}
function bandOf(score: number): ScoreBand {
  if (score >= BAND_THRESHOLD.strong) return "strong";
  if (score >= BAND_THRESHOLD.steady) return "steady";
  return "caution";
}
function weatherOf(momentum: number): Weather {
  for (const [threshold, w] of WEATHER_THRESHOLD) if (momentum >= threshold) return w;
  return "storm";
}

// 결정론 시드: 동일 입력 → 동일 문자열
function buildSeed(input: CompassInput): string {
  const b = input.birth;
  return [
    b.birthDate,
    b.birthTime || "",
    b.gender,
    b.calendarType || "solar",
    b.lunarLeap ? 1 : 0,
    COMPASS_ENGINE_VERSION,
    input.tarotCard ?? "",
    input.emotion ?? "",
    input.answers.map((a) => `${a.qid}:${a.choice}`).join("|"),
    input.dateSeed,
  ].join("~");
}

interface Contribution {
  system: SystemKey;
  weight: number;
  c: EngineContribution;
}

function toPhase(key: string, phase: SajuPhase): TimelinePhase {
  const weather = weatherOf(phase.momentum);
  return { weather, momentum: phase.momentum, headlineKey: `compass.timeline.${key}.${weather}` };
}

export async function computeDirectionField(input: CompassInput): Promise<DirectionField> {
  const adapters = availableAdapters(input);
  const weights = normalizedWeights(adapters);

  const raw: Partial<Record<SystemKey, EngineContribution | null>> = {};
  const contributions: Contribution[] = [];
  for (const a of adapters) {
    let c: EngineContribution | null = null;
    try {
      c = await a.contribute(input);
    } catch {
      c = null; // 한 엔진 실패해도 나머지로 진행(결과 왜곡 없음)
    }
    raw[a.system] = c;
    if (c) contributions.push({ system: a.system, weight: weights.get(a.system) || 0, c });
  }

  // 시기와 방향의 바탕은 사주다. 사주 계산이 실패하면 점수를 지어내지 않고 다시 시도하게 한다.
  const saju = contributions.find((row) => row.system === "saju")?.c.saju;
  if (!saju) throw new Error("COMPASS_SAJU_REQUIRED");

  const qualitySum = contributions.reduce((sum, { weight, c }) => sum + c.dataQuality * weight, 0);
  const directions: DirectionScore[] = DIRECTION_KEYS.map((key) => {
    const rows = contributions.filter(({ c }) => (c.directions[key] || 0) > 0);
    const full = rows.filter(({ system }) => FULL_SYSTEMS.includes(system));
    const fullWeight = full.reduce((sum, { weight }) => sum + weight, 0);
    const base = fullWeight ? (full.reduce((sum, { weight, c }) => sum + c.directions[key]! * weight, 0) / fullWeight) * 100 : 50;
    const accent = rows.filter(({ system }) => !FULL_SYSTEMS.includes(system)).reduce((sum, { weight, c }) => sum + c.directions[key]! * weight * ACCENT_POINTS, 0);
    const score = softenScore(clamp0100(Math.round(base + accent)));
    return { key, labelKey: key, score, band: bandOf(score), contributingSystems: rows.map(({ system }) => system) };
  });
  // 안정 정렬: 점수 내림차순, 동점은 key 사전순(결정론)
  directions.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));

  const primary = directions[0];
  const strong = directions[0];
  const blocked = directions[directions.length - 1];
  const severity: Severity = blocked.band === "caution" ? "high" : blocked.band === "steady" ? "mid" : "low";

  const seed = buildSeed(input);

  // 신뢰도 = 데이터 품질 + 대표 방향의 선명도(평균 대비 두드러짐).
  // 운세는 단정을 지양 → 최대 0.95로 상한(신뢰도 100% 미표시).
  const quality = clamp01(qualitySum);
  const meanScore = directions.reduce((s, d) => s + d.score, 0) / directions.length;
  const decisiveness = clamp01((primary.score - meanScore) / 40);
  const confidence = clamp01(0.5 + quality * 0.25 + decisiveness * 0.2);

  return {
    engineVersion: COMPASS_ENGINE_VERSION,
    directions,
    primary,
    strongArea: { key: strong.key, labelKey: strong.key },
    blockedArea: { key: blocked.key, labelKey: blocked.key, severity },
    now: toPhase("now", saju.phases.now),
    timeline: Object.fromEntries(TIMELINE_KEYS.map((key) => [key, toPhase(key, saju.phases[key])])) as Record<TimelineKey, TimelinePhase>,
    weights: Object.fromEntries(contributions.map((row) => [row.system, row.weight])),
    lucky: { element: saju.yongsin.element },
    confidence,
    sources: contributions.map((c) => c.system),
    seed,
    raw,
  };
}
