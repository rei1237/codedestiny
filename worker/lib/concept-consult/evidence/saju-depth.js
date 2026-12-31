// 컨셉 상담 사주 근거 — 일간의 힘(강약·계절)과 십성이 놓인 자리. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/02-framework.md 5절.
// 같은 십성도 일간이 강한지 약한지, 어느 기둥에 있는지에 따라 다르게 드러난다. 개수만 세는 tenGods 를 이 두 근거가 받쳐 준다.
// 🔴 강약은 공통 해석기(buildSajuNatalAnalysis)가 정한 것을 읽기만 한다. 여기서 점수를 다시 매기지 않는다.
import { BRANCH_KO, STEM_KO, mainHidden, tenGod } from "../../../../lib/saju/natal-core/tables.mjs";
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import { buildSajuNatalAnalysis } from "../../saju-natal-analysis.js";

export const CONCEPT_SAJU_DEPTH_FIELDS = Object.freeze(["dayPower", "starPlaces"]);

const SLOTS = Object.freeze([
  { key: "year", ko: "년주", about: "집안과 처음 만나는 사람 앞" },
  { key: "month", ko: "월주", about: "일터와 사회생활" },
  { key: "day", ko: "일주", about: "나 자신과 가장 가까운 사이" },
  { key: "hour", ko: "시주", about: "속마음과 앞으로 이루려는 일" },
]);

/**
 * @param {{ pillars: object, timeKnown?: boolean }} args pillars 는 사주 어댑터가 낸 네 기둥.
 * @returns {{ facts: object[] }} 명식이 서지 않으면 빈 묶음. 강약을 내지 못하면 dayPower 만 빠진다.
 */
export function buildSajuDepthEvidence({ pillars, timeKnown = true } = {}) {
  const chart = normalizeShinsalChart({ pillars: { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null }, timeUnknown: !timeKnown });
  if (!chart.valid) return { facts: [] };
  const natal = chart.natal;
  const day = natal.day.stem;
  const facts = [];

  const core = Object.fromEntries(SLOTS.map(({ key }) => [key, natal[key]?.ganji || ""]));
  const { power, johu, jong } = buildSajuNatalAnalysis(core, { timeUnknown: chart.timeUnknown });
  if (power) {
    const strong = Boolean(power.isStrong);
    const notes = [
      chart.timeUnknown ? "태어난 시간을 몰라 세 기둥으로만 본 결과입니다." : "",
      jong?.confirmationRequired ? "한 기운이 유난히 많은 명식이라 강하다, 약하다를 한 번에 못 박지 않습니다." : "",
    ].filter(Boolean);
    facts.push({
      id: "dayPower", label: "일간의 힘",
      value: `${strong ? "강한 편" : "약한 편"}${johu?.season ? ` · ${BRANCH_KO[natal.month.branch]}월(${johu.season})에 태어남` : ""}`,
      plain: [
        strong
          ? "나를 돕는 기운이 넉넉해 스스로 정하고 밀고 가는 힘이 있습니다. 이 힘은 밖으로 써서 결과로 바꿀 때 풀립니다."
          : "나를 돕는 기운보다 써야 하는 기운이 많아 일을 한꺼번에 떠안으면 빨리 지칩니다. 도움과 쉬는 때를 먼저 마련할 때 풀립니다.",
        ...notes,
      ].join(" "),
      source: "saju.natalAnalysis.power",
      detail: { strong, season: johu?.season || "", timeUnknown: Boolean(chart.timeUnknown), conditional: Boolean(jong?.confirmationRequired) },
    });
  }

  const places = SLOTS.filter(({ key }) => natal[key]).map(({ key, ko, about }) => ({
    pillar: ko, about,
    ...(key === "day" ? {} : { stem: tenGod(day, natal[key].stem) }),
    branch: tenGod(day, mainHidden(natal[key].branch)),
  }));
  facts.push({
    id: "starPlaces", label: "십성이 놓인 자리",
    value: places.map((row) => `${row.pillar} ${[row.stem, row.branch].filter(Boolean).join("·")}`).join(" / "),
    plain: `같은 십성도 놓인 자리에 따라 드러나는 곳이 다릅니다. ${places.map((row) => `${row.pillar}는 ${row.about}`).join(", ")}에서 드러나는 모습입니다.`,
    source: "saju.tenGods.places",
    detail: { day: STEM_KO[day], places },
  });
  return { facts };
}
