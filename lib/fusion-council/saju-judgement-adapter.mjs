// 사주 판단 사실을 읽는 단일 경계. 초융합 회의와 영냥이 근거층은 사주 용신·조후·운 판단·신살을
// 이 파일을 거쳐서만 읽는다(정본 모듈을 고치지 않고 읽기만 한다).
//   - 용신·조후·천간 관계·운 판단: worker/lib/saju-luck-judgement.js
//   - 신살: lib/saju/shinsal-facts-block.mjs(프롬프트 블록) + 같은 정본 computeShinsal(구조화 hit)
// 기둥 입력은 서비스마다 모양이 달라 sajuPillarsFrom 으로 먼저 맞춘다.
import {
  SAJU_LUCK_JUDGEMENT_VERSION,
  buildLuckJudgementRows,
  buildNatalJudgementFacts,
  judgementPillar,
} from "../../worker/lib/saju-luck-judgement.js";
import { buildShinsalFactsBlock } from "../saju/shinsal-facts-block.mjs";
import { computeShinsal } from "../saju/natal-core/index.mjs";

const POSITIONS = ["year", "month", "day", "hour"];
const KO_POSITIONS = { 년주: "year", 연주: "year", 월주: "month", 일주: "day", 시주: "hour" };

/**
 * 서비스별 기둥 모양을 `{ year, month, day, hour }`(한자 간지 2자, 없으면 '')로 맞춘다.
 *   - `{ pillars: { year, month, day, hour } }` (초융합 사주 어댑터, 영냥이 pillars 사실)
 *   - `{ pillars: [{ label: '년주', pillar }] }` (흑월 분석)
 *   - `{ yearPillar, monthPillar, dayPillar, hourPillar }` (calculateLifeBookAiSaju 원본)
 * 기둥 값은 문자열('갑자'·'甲子') 또는 `{ ganji | pillar | stem+branch }` 객체를 받는다.
 */
export function sajuPillarsFrom(source) {
  const out = { year: "", month: "", day: "", hour: "" };
  if (!source || typeof source !== "object") return out;
  const pillars = source.pillars ?? source;
  if (Array.isArray(pillars)) {
    for (const row of pillars) {
      const key = KO_POSITIONS[String(row?.label || "").trim()] || (POSITIONS.includes(row?.key) ? row.key : "");
      if (key) out[key] = judgementPillar(row.pillar ?? row.ganji ?? row);
    }
    return out;
  }
  for (const key of POSITIONS) out[key] = judgementPillar(pillars?.[key] ?? source[`${key}Pillar`]);
  return out;
}

/**
 * 사주 판단 사실을 한 번에 읽는다. 던지지 않는다 — 읽을 수 없는 칸은 null·빈 배열·''로 둔다.
 * @param {{ pillars: object, timeUnknown?: boolean, periods?: Array<{daeun?, seun?, wolun?, label?}>, shinsalOptions?: object }} input
 */
export function readSajuJudgement({ pillars, timeUnknown = false, periods = [], shinsalOptions = {} } = {}) {
  const natalPillars = sajuPillarsFrom({ pillars });
  if (timeUnknown) natalPillars.hour = "";
  const read = (fn, fallback) => {
    try { return fn() ?? fallback; } catch { return fallback; }
  };
  const shinsal = read(() => computeShinsal({ pillars: natalPillars, timeUnknown }), null);
  const hits = shinsal?.valid === true ? shinsal.hits : [];
  return {
    version: SAJU_LUCK_JUDGEMENT_VERSION,
    pillars: natalPillars,
    natal: read(() => buildNatalJudgementFacts(natalPillars, { timeUnknown }), null),
    luck: read(() => buildLuckJudgementRows(natalPillars, periods, { timeUnknown }), []),
    shinsal: { valid: shinsal?.valid === true, hits, ruleIds: [...new Set(hits.map((hit) => hit.ruleId))].sort() },
    shinsalBlock: buildShinsalFactsBlock({ pillars: natalPillars, timeUnknown }, shinsalOptions),
  };
}
