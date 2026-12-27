// 컨셉 상담 사주 근거 — 평생 대운의 간지 여덟 칸. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/03-products/saju-tier.md 2절.
// 대운의 순역과 간지는 정본(lib/korean-calendar daeun)이 정한 것을 읽기만 한다. 간지는 연간의 음양·성별과 월주로 정해지고
// 태어난 시간은 시작 나이만 바꾼다. 그래서 시간을 몰라도 간지는 내고, 시작 나이는 여기서 말하지 않는다(나이는 luckCycle 이 낸다).
// 기준일을 읽지 않는다. 같은 생일이면 언제 보아도 같은 값이다.
import { STEM_KO, BRANCH_KO } from "../../../../lib/saju/natal-core/tables.mjs";
import { daeun, ganji, STEM_HANJA, BRANCH_HANJA } from "../../../../lib/korean-calendar/index.js";
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";

export const CONCEPT_SAJU_LUCK_PATH_FIELDS = Object.freeze(["luckPath"]);
export const LUCK_PATH_SPAN = 8;

const GENDER = Object.freeze({ male: "M", m: "M", 남: "M", 남성: "M", female: "F", f: "F", 여: "F", 여성: "F" });
const isClock = (at) => Boolean(at) && ["year", "month", "day", "hour", "minute"].every((key) => Number.isInteger(at[key]));

/**
 * @param {{ pillars: object, timeKnown?: boolean, gender?: string, birth?: { termClock?: object, civilYear?: number } }} args
 * @returns {{ facts: object[] }} 성별이나 절기 시계가 없으면 빈 묶음.
 */
export function buildSajuLuckPathEvidence({ pillars, timeKnown = true, gender, birth } = {}) {
  const chart = normalizeShinsalChart({ pillars: { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null }, timeUnknown: !timeKnown });
  const sex = GENDER[String(gender || "").trim().toLowerCase()];
  const at = birth?.termClock;
  if (!chart.valid || !sex || !isClock(at)) return { facts: [] };
  // 넘겨받은 절기 시계의 월주가 명식과 다르면 다른 사람의 대운이다. 내지 않는다.
  const born = ganji(at);
  if (STEM_HANJA[born.month.stemIndex] !== chart.natal.month.stem || BRANCH_HANJA[born.month.branchIndex] !== chart.natal.month.branch) return { facts: [] };
  const result = daeun(at, { gender: sex, birthCivilYear: Number.isInteger(birth.civilYear) ? birth.civilYear : at.year });
  const path = (result?.cycles || []).filter((cycle) => Number.isInteger(cycle.stemIndex)).slice(0, LUCK_PATH_SPAN)
    .map((cycle) => `${STEM_KO[STEM_HANJA[cycle.stemIndex]]}${BRANCH_KO[BRANCH_HANJA[cycle.branchIndex]]}`);
  if (path.length < LUCK_PATH_SPAN) return { facts: [] };
  return {
    facts: [{
      id: "luckPath", label: "평생 대운의 순서", value: path.join(" "),
      plain: `대운은 10년마다 바뀌는 큰 흐름입니다. 월주에서 ${result.forward ? "앞으로" : "뒤로"} 한 칸씩 움직여 ${path.join(", ")} 순서로 들어옵니다.`,
      source: "saju.daeun", detail: { forward: Boolean(result.forward), pillars: path },
    }],
  };
}
