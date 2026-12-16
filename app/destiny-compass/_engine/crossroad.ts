/**
 * Layer 2 — 운명의 갈림길(A/B) 비교.
 * 적은 글자는 점수에 들어가지 않는다. 손님이 확인한 길의 성격(무엇에 관한 길인지 · 옮기는 길인지 지키는 길인지)을
 * 명식의 십성·용신·올해 운, 자미 궁, 숙요·카드·바라가 가리키는 방향과 견준다.
 * 같은 명식·같은 성격이면 글자가 달라도 점수가 같다.
 */
import type { CrossroadOption, CrossroadResult, DirectionField, PathKind, SystemKey } from "./types";
import { totalOf } from "./sajuReading";

const clamp0100 = (n: number) => Math.max(0, Math.min(100, n));
/** 자미에서 방향 궁과 자세 궁(천이·전택)을 섞는 비율 */
const ZIWEI_DIRECTION_SHARE = 0.65;
/** 한두 방향만 가리키는 체계는 기준 50에서 가리킨 만큼만 더한다. */
const ACCENT_SPAN = 45;

export const samePath = (a: PathKind, b: PathKind) => a.direction === b.direction && a.stance === b.stance;

export function computeCrossroad(field: DirectionField, optionA: string, optionB: string, kinds: { a: PathKind; b: PathKind }): CrossroadResult {
  if (samePath(kinds.a, kinds.b)) throw new Error("CROSSROAD_PATHS_IDENTICAL");
  const saju = field.raw.saju?.saju;
  if (!saju) throw new Error("COMPASS_SAJU_REQUIRED");

  const build = (id: "A" | "B", label: string, kind: PathKind): CrossroadOption & { exact: number } => {
    const facts = [...saju.directions[kind.direction], ...saju.stance[kind.stance]];
    const systemScores: Partial<Record<SystemKey, number>> = {};
    let sum = 0;
    let weights = 0;
    for (const system of field.sources) {
      const c = field.raw[system];
      const weight = field.weights[system] || 0;
      if (!c || !weight) continue;
      const toward = c.directions[kind.direction] || 0;
      const score = system === "saju"
        ? totalOf(facts)
        : system === "ziwei"
          ? (toward * ZIWEI_DIRECTION_SHARE + (c.stance?.[kind.stance] ?? 0.5) * (1 - ZIWEI_DIRECTION_SHARE)) * 100
          : 50 + toward * ACCENT_SPAN;
      systemScores[system] = Math.round(clamp0100(score));
      sum += clamp0100(score) * weight;
      weights += weight;
    }
    const exact = sum / (weights || 1);
    return { id, labelKey: label.trim() || id, systemScores, total: Math.round(exact), exact, direction: kind.direction, stance: kind.stance, facts };
  };

  const a = build("A", optionA, kinds.a);
  const b = build("B", optionB, kinds.b);
  // 총점이 같으면 사주 점수, 그것도 같으면 지키는 길을 먼저 권한다(적은 순서와 무관).
  const lead = a.exact - b.exact || (a.systemScores.saju ?? 0) - (b.systemScores.saju ?? 0) || (a.stance === "stay" ? 1 : -1);
  const recommended: "A" | "B" = lead >= 0 ? "A" : "B";
  const strip = (row: CrossroadOption & { exact: number }): CrossroadOption => {
    const { id, labelKey, systemScores, total, direction, stance, facts } = row;
    return { id, labelKey, systemScores, total, direction, stance, facts };
  };
  return { options: [strip(a), strip(b)], recommended, gap: Math.abs(a.total - b.total) };
}
