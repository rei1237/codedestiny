/**
 * 사주 어댑터 — 기존 명식 계산(resolveAnimalTwelveResult)의 네 기둥을 읽기 전용으로 받아
 * 십성·용신·대운·세운으로 여덟 방향과 시기를 읽는다(_engine/sajuReading.ts). 계산 경로는 수정하지 않는다.
 */
import type { EngineAdapter } from "./types";
import type { CompassInput, DirectionKey, EngineContribution, Evidence } from "../types";
import { resolveAnimalTwelveResult } from "@/app/saju/animal-destiny/lib/sajuAdapter";
import { DIRECTION_KEYS } from "../constants";
import { readSajuCompass, totalOf } from "../sajuReading";

const PILLAR_KO: Record<string, string> = { year: "연주", month: "월주", day: "일주", hour: "시주" };

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** {stem, branch} → "갑자". 어느 한쪽이라도 없으면 null(빈 간지를 근거로 내보내지 않는다). */
function ganjiOf(value: unknown): string | null {
  const p = asRecord(value);
  const stem = String(p?.stem ?? "").trim();
  const branch = String(p?.branch ?? "").trim();
  return stem && branch ? `${stem}${branch}` : null;
}

export const sajuAdapter: EngineAdapter = {
  system: "saju",
  baseWeight: 0.4,
  // 사주는 로컬 결정론 계산이라 항상 가용.
  isAvailable(): boolean {
    return true;
  },
  async contribute(input: CompassInput): Promise<EngineContribution> {
    const resolved = await resolveAnimalTwelveResult(input.birth);
    const sajuResult = asRecord(resolved.sajuResult);
    const pillars = asRecord(sajuResult?.pillars);
    // 네 기둥이 없으면 던진다 — 방향장은 사주 없이 점수를 만들지 않는다(directionScore).
    const saju = readSajuCompass(input, pillars ?? {});
    const directions: Partial<Record<DirectionKey, number>> = {};
    for (const key of DIRECTION_KEYS) directions[key] = totalOf(saju.directions[key]) / 100;
    const stance = { move: totalOf(saju.stance.move) / 100, stay: totalOf(saju.stance.stay) / 100 };
    const stage = resolved.representativeStage?.labelKo;

    // 시주 결측 시 품질 감점. 계산 실패(ok=false)면 크게 감점.
    const timeUnknown = !input.birth.birthTime;
    const dataQuality = resolved.ok ? (timeUnknown ? 0.75 : 1) : 0.4;

    // 🔴 evidence[0] 고정: 기존 소비처(CompassReport의 체계별 근거 라벨)가 인덱스 0을 읽는다.
    //    신규 항목은 반드시 아래로만 append 한다.
    const evidence: Evidence[] = [];
    if (stage) {
      evidence.push({
        system: "saju",
        term: `십이운성 ${stage}`,
        detail: "일간 기준 대표 단계",
        id: "saju.stage",
        group: "core",
      });
    }

    if (pillars) {
      const text = (["year", "month", "day", "hour"] as const)
        .map((k) => {
          const gz = ganjiOf(pillars[k]);
          return gz ? `${PILLAR_KO[k]} ${gz}` : null;
        })
        .filter(Boolean)
        .join(" · ");
      if (text) {
        evidence.push({ system: "saju", term: "사주 명식", detail: text, id: "saju.pillars", group: "structure" });
      }
    }
    const dayStem = String(sajuResult?.dayStem ?? "").trim();
    if (dayStem) {
      evidence.push({ system: "saju", term: `일간 ${dayStem}`, detail: "명식의 주체", id: "saju.dayStem", group: "core" });
    }

    // 주별 십이운성 — 대표 단계 하나만으로는 '어느 자리에서 강한지'가 드러나지 않는다.
    const stageRows = (resolved.allStages || [])
      .map((s) => (s?.pillar && s?.labelKo ? `${PILLAR_KO[s.pillar] || s.pillar} ${s.labelKo}` : null))
      .filter(Boolean);
    if (stageRows.length) {
      evidence.push({
        system: "saju",
        term: "주별 십이운성",
        detail: stageRows.join(" · "),
        id: "saju.stagesByPillar",
        group: "structure",
      });
    }

    // 운의 흐름 — 시기별 순항도의 뿌리. 앞은 월운, 1년·3년 뒤는 세운이다.
    const { now, d30, d90, y1, y3 } = saju.phases;
    evidence.push({
      system: "saju",
      term: "운의 흐름",
      detail: [
        now.decade ? `대운 ${now.decade}` : "",
        `올해 세운 ${now.year}`,
        ...[["이달", now], ["30일 뒤", d30], ["90일 뒤", d90], ["1년 뒤", y1], ["3년 뒤", y3]].map(([label, phase]) => {
          const p = phase as typeof now;
          return `${label} ${p.pillar}${p.scope === "month" ? "월" : "년"} ${p.momentum}`;
        }),
      ].filter(Boolean).join(" · "),
      id: "saju.luck",
      group: "flow",
    });

    return { directions, stance, saju, dataQuality, evidence };
  },
};
