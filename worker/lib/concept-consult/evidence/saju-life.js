// 컨셉 상담 사주 근거 — 대운·세운·재성·식상·배우자 자리·배우자 별. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/03-products/money-bowl.md 2절, marriage-secret.md 2절.
// 엔진은 고치지 않고 정본을 읽기만 한다:
//   · 대운: lib/korean-calendar daeun(절기 시계, { gender, birthCivilYear }). 순역·기운 나이·간지를 여기서 다시 세지 않는다.
//   · 세운: lib/korean-calendar sexagenaryYearIndexes(연 간지) + nodeTerms(입춘일). 해는 양력 1월 1일이 아니라 입춘에 바뀐다.
//   · 십성·합충: lib/saju/natal-core/tables.mjs(지지는 본기로 본다), 형: lib/saju/natal-core/shinsal/tables.mjs.
// 🔴 반합은 레포 정본대로 왕지를 낀 두 글자만 인정한다. 표를 바꾸려면 명리 검수가 먼저다.
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import { HYEONG_TRIADS, SANGHYEONG_PAIR, JAHYEONG_BRANCHES } from "../../../../lib/saju/natal-core/shinsal/tables.mjs";
import {
  STEM_KO, BRANCH_KO, STEM_EL, BRANCH_EL, EL_KO, relationOf, tenGod, mainHidden,
  BRANCH_LIUHE, BRANCH_CHUNG, SAMHAP, ELEMENT_OF_RELATION,
} from "../../../../lib/saju/natal-core/tables.mjs";
import {
  calculateNatalSaju, daeun, ganji, nodeTerms, sexagenaryYearIndexes, STEM_HANJA, BRANCH_HANJA, TERM_NAME_KO,
} from "../../../../lib/korean-calendar/index.js";

export const CONCEPT_SAJU_LIFE_FIELDS = Object.freeze(["luckCycle", "yearFlow", "wealthStar", "outputStar", "spouseSeat", "spouseStar"]);

// 십성군 이름. 규칙(rules/*.js)이 이 글자로 읽는다.
export const SAJU_LIFE_GROUPS = Object.freeze({ self: "비겁", output: "식상", wealth: "재성", officer: "관성", parent: "인성" });
// 세운을 몇 해 낼지(올해 포함)와 대운을 몇 칸 낼지(지금 대운 포함).
const YEAR_SPAN = 10;
const CYCLE_SPAN = 4;
const SLOTS = Object.freeze([["year", "연"], ["month", "월"], ["day", "일"], ["hour", "시"]]);
const SPOUSE_STAR = Object.freeze({ male: ["wealth", "정재", "편재", "남성"], female: ["officer", "정관", "편관", "여성"] });

const pad = (value) => String(value).padStart(2, "0");
const isoDate = (term) => `${term.year}-${pad(term.month)}-${pad(term.day)}`;
const koGanji = (stem, branch) => `${STEM_KO[stem]}${BRANCH_KO[branch]}`;
const isClock = (at) => Boolean(at) && ["year", "month", "day", "hour", "minute"].every((key) => Number.isInteger(at[key]));

function genderOf(value) {
  const text = String(value || "").trim().toLowerCase();
  if (["male", "m", "남", "남성"].includes(text)) return "male";
  if (["female", "f", "여", "여성"].includes(text)) return "female";
  return null;
}

// 형: 삼형(寅巳申·丑戌未 가운데 서로 다른 두 글자), 상형(子卯), 자형(辰午酉亥 같은 글자).
function isPunish(a, b) {
  if (a === b) return JAHYEONG_BRANCHES.includes(a);
  return HYEONG_TRIADS.some((triad) => triad.includes(a) && triad.includes(b)) || (SANGHYEONG_PAIR.includes(a) && SANGHYEONG_PAIR.includes(b));
}

const isHalfTriad = (a, b) => a !== b && SAMHAP.some(({ members }) => members.includes(a) && members.includes(b) && [a, b].includes(members[1]));

// 그 해의 입춘일(KST). 지원 범위 밖이면 null.
function ipchun(year) {
  const term = (Number.isInteger(year) ? nodeTerms(year) : null)?.find((row) => TERM_NAME_KO[row.index] === "입춘");
  return term ? isoDate(term) : null;
}

// 대운 계산에 쓰는 절기 시계. 어댑터가 준 값(termClock)이 있으면 그대로 쓰고, 없으면 출생 정보로 정본 명식 계산기를 부른다.
function termClockOf(birth) {
  if (isClock(birth?.termClock)) return { at: birth.termClock, civilYear: Number.isInteger(birth.civilYear) ? birth.civilYear : birth.termClock.year };
  if (!birth?.birthDate || !birth?.birthTime) return null;
  try {
    const meta = calculateNatalSaju({
      birthDate: birth.birthDate, birthTime: birth.birthTime, birthTimeUnknown: false,
      calendarType: birth.calendarType || "solar", isLeapMonth: birth.isLeapMonth === true,
      ...(birth.birthPlace && typeof birth.birthPlace === "object" ? { birthPlace: birth.birthPlace } : {}),
    }).calculationMeta;
    return isClock(meta?.termClock) ? { at: meta.termClock, civilYear: meta.civil.year } : null;
  } catch {
    return null;
  }
}

/**
 * 대운·세운(시점)과 재성·식상·배우자 자리·배우자 별(원국)을 낸다. 명식을 읽을 수 없으면 아무것도 내지 않는다.
 * @param {object} args
 * @param {{ year: unknown, month: unknown, day: unknown, hour?: unknown }} args.pillars 사주 어댑터의 네 기둥(한자·한글 모두 읽는다).
 * @param {boolean} [args.timeKnown=true] 태어난 시간을 아는가. 모르면 시주를 보지 않고 대운을 내지 않는다(레포 정본과 같다).
 * @param {string} [args.gender] "male" | "female". 없으면 배우자 별과 대운을 내지 않는다.
 * @param {object} [args.birth] 대운 입력. { termClock, civilYear }(사주 어댑터 calculationMeta.termClock·civil.year) 를 먼저 쓰고,
 *   없으면 { birthDate, birthTime, calendarType, isLeapMonth, birthPlace? } 로 정본 명식 계산기를 부른다.
 * @param {string} [args.targetDate] 기준일(YYYY-MM-DD). 없으면 대운·세운을 내지 않는다(현재 시각을 읽지 않는다).
 * @returns {{ facts: object[], timing: object[] }}
 */
export function buildSajuLifeEvidence({ pillars, timeKnown = true, gender, birth, targetDate } = {}) {
  const chart = normalizeShinsalChart({ pillars: { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null }, timeUnknown: !timeKnown });
  if (!chart.valid) return { facts: [], timing: [] };
  const natal = SLOTS.filter(([key]) => chart.natal[key]).map(([key, ko]) => ({ key, ko, stem: chart.natal[key].stem, branch: chart.natal[key].branch }));
  const dayStem = chart.natal.day.stem;
  const dayBranch = chart.natal.day.branch;
  const dayEl = STEM_EL[dayStem];
  const who = genderOf(gender);
  const groupOf = (element) => SAJU_LIFE_GROUPS[relationOf(dayEl, element)];
  const timeNote = chart.timeUnknown ? " 태어난 시간을 몰라 시주는 세지 않았습니다." : "";

  // 십성군이 원국 어디에 있는가: 일간을 뺀 천간, 네 지지의 본기.
  const starHits = (relation) => natal.flatMap((slot) => {
    const main = mainHidden(slot.branch);
    return [
      slot.key !== "day" && relationOf(dayEl, STEM_EL[slot.stem]) === relation
        ? { pillar: `${slot.ko}간`, char: STEM_KO[slot.stem], tenGod: tenGod(dayStem, slot.stem) } : null,
      relationOf(dayEl, STEM_EL[main]) === relation
        ? { pillar: `${slot.ko}지`, char: BRANCH_KO[slot.branch], tenGod: tenGod(dayStem, main) } : null,
    ].filter(Boolean);
  });
  const hitText = (found) => found.map((hit) => `${hit.pillar} ${hit.char} ${hit.tenGod}`).join(", ");
  const starFact = (id, relation, source) => {
    const found = starHits(relation);
    const label = SAJU_LIFE_GROUPS[relation];
    const element = EL_KO[ELEMENT_OF_RELATION(dayEl, relation)];
    return {
      id, label, value: found.length ? `${found.length}개 (${hitText(found)})` : "없음",
      plain: `일간 ${STEM_KO[dayStem]}(${EL_KO[dayEl]})에게 ${label}은 ${element} 오행입니다. 일간을 뺀 천간과 지지 본기에서 ${found.length ? `${found.length}개가 보입니다` : "보이지 않습니다"}.${timeNote}`,
      source, detail: { element, count: found.length, found },
    };
  };
  const facts = [starFact("wealthStar", "wealth", "saju.tenGods.wealth"), starFact("outputStar", "output", "saju.tenGods.output")];

  // 원국 지지와 어떤 글자가 만나는가(충·형·합). 운의 지지에도, 일지에도 같은 표를 쓴다.
  const meets = (branch, slots) => {
    const clash = [];
    const punish = [];
    const combine = [];
    for (const slot of slots) {
      const where = `${slot.ko}지`;
      if (BRANCH_CHUNG[branch] === slot.branch) clash.push(where);
      if (isPunish(branch, slot.branch)) punish.push(where);
      if (BRANCH_LIUHE[branch]?.[0] === slot.branch) combine.push({ with: where, kind: "육합" });
      else if (isHalfTriad(branch, slot.branch)) combine.push({ with: where, kind: "반합" });
    }
    // 운의 지지가 원국 두 지지와 삼합을 채우면 그 두 자리는 삼합으로 적는다.
    const triad = SAMHAP.find(({ members }) => members.includes(branch))?.members.filter((member) => member !== branch) || [];
    if (triad.length === 2 && triad.every((member) => slots.some((slot) => slot.branch === member))) {
      for (const slot of slots.filter((row) => triad.includes(row.branch))) {
        const where = `${slot.ko}지`;
        const row = combine.find((item) => item.with === where);
        if (row) row.kind = "삼합"; else combine.push({ with: where, kind: "삼합" });
      }
    }
    return { ...(clash.length ? { clash } : {}), ...(punish.length ? { punish } : {}), ...(combine.length ? { combine } : {}) };
  };

  // 배우자 자리: 일지와 그 본기의 십성, 원국의 다른 지지가 일지를 충·형·합 하는가.
  const seatMain = mainHidden(dayBranch);
  const seatTenGod = tenGod(dayStem, seatMain);
  const seatMeets = meets(dayBranch, natal.filter((slot) => slot.key !== "day"));
  const seatClash = (seatMeets.clash || []).map((where) => `${where} ${BRANCH_KO[natal.find((slot) => `${slot.ko}지` === where).branch]}`);
  facts.push({
    id: "spouseSeat", label: "배우자 자리(일지)",
    value: `${BRANCH_KO[dayBranch]}(${EL_KO[BRANCH_EL[dayBranch]]}) · 본기 ${STEM_KO[seatMain]} ${seatTenGod}`,
    plain: `일지 ${BRANCH_KO[dayBranch]}의 본기는 ${STEM_KO[seatMain]}이고 일간 ${STEM_KO[dayStem]}에게 ${seatTenGod}(${groupOf(STEM_EL[seatMain])})입니다. `
      + `${seatClash.length ? `원국에서 일지를 충하는 자리는 ${seatClash.join(", ")}입니다.` : "원국에 일지를 충하는 글자는 없습니다."}${timeNote}`,
    source: "saju.pillars.day.branch",
    detail: { branch: BRANCH_KO[dayBranch], element: EL_KO[BRANCH_EL[dayBranch]], mainStem: STEM_KO[seatMain], tenGod: seatTenGod, group: groupOf(STEM_EL[seatMain]), ...seatMeets },
  });

  // 배우자 별: 남성은 재성(정재 먼저), 여성은 관성(정관 먼저). 성별을 모르면 내지 않는다.
  if (who) {
    const [relation, first, second, whoKo] = SPOUSE_STAR[who];
    const found = starHits(relation);
    const primary = [first, second].find((name) => found.some((hit) => hit.tenGod === name)) || null;
    const element = EL_KO[ELEMENT_OF_RELATION(dayEl, relation)];
    facts.push({
      id: "spouseStar", label: "배우자 별",
      value: primary ? `${primary} (${hitText(found.filter((hit) => hit.tenGod === primary))})` : "원국에 없음",
      plain: `${whoKo} 명식의 배우자 별은 ${SAJU_LIFE_GROUPS[relation]}(${element} 오행)입니다. 먼저 보는 별은 ${first}, 없으면 ${second}입니다. `
        + `${found.length ? `원국에서 보이는 자리는 ${hitText(found)}입니다.` : "원국의 천간과 지지 본기에는 보이지 않습니다."}${timeNote}`,
      source: "saju.tenGods.spouse",
      detail: { gender: who, group: SAJU_LIFE_GROUPS[relation], element, primary, count: found.length, found },
    });
  }

  const timing = [];
  const target = /^\d{4}-\d{2}-\d{2}$/.test(String(targetDate || "")) ? String(targetDate) : "";
  const thisSpring = target ? ipchun(Number(target.slice(0, 4))) : null;
  if (!thisSpring) return { facts, timing };
  // 기준일이 입춘 전이면 아직 지난해 세운이다.
  const baseYear = Number(target.slice(0, 4)) - (target >= thisSpring ? 0 : 1);
  const luckRow = (stem, branch) => ({
    pillar: koGanji(stem, branch),
    stemTenGod: tenGod(dayStem, stem), branchTenGod: tenGod(dayStem, mainHidden(branch)),
    stemGroup: groupOf(STEM_EL[stem]), branchGroup: groupOf(BRANCH_EL[branch]),
    ...meets(branch, natal),
  });

  // 대운: 정본 계산기의 칸을 그대로 읽는다. 0번 칸(미입운)은 간지가 없어 뺀다. 시간·성별을 모르면 내지 않는다.
  let cycles = [];
  const clock = who && !chart.timeUnknown ? termClockOf(birth) : null;
  const born = clock ? ganji(clock.at) : null;
  // 넘겨받은 출생 정보의 월주가 명식과 다르면 다른 사람의 대운이다. 내지 않는다.
  if (born && STEM_HANJA[born.month.stemIndex] === chart.natal.month.stem && BRANCH_HANJA[born.month.branchIndex] === chart.natal.month.branch) {
    const result = daeun(clock.at, { gender: who === "male" ? "M" : "F", birthCivilYear: clock.civilYear });
    cycles = (result?.cycles || []).filter((cycle) => Number.isInteger(cycle.stemIndex)).map((cycle) => ({
      stem: STEM_HANJA[cycle.stemIndex], branch: BRANCH_HANJA[cycle.branchIndex],
      startYear: cycle.startYear, endYear: cycle.endYear, startAge: cycle.startAge, endAge: cycle.endAge,
    }));
    const ahead = cycles.filter((cycle) => cycle.endYear >= baseYear).slice(0, CYCLE_SPAN);
    if (ahead.length) {
      timing.push({
        id: "luckCycle", label: "대운",
        value: ahead.map((cycle) => ({
          ...luckRow(cycle.stem, cycle.branch),
          startYear: cycle.startYear, endYear: cycle.endYear, startAge: cycle.startAge, endAge: cycle.endAge,
          ...(cycle.startYear <= baseYear ? { current: true } : {}),
        })),
        plain: `대운은 ${result.forward ? "순행" : "역행"}이고 10년마다 바뀝니다. 나이는 세는 나이입니다.`,
        from: ["saju.daeun", "saju.monthPillar", "saju.dayMaster"],
      });
    }
  }

  // 세운: 올해부터 열 해. 해는 입춘에 바뀌고, 그 해에 걸린 대운을 함께 적는다.
  const flow = [];
  for (let index = 0; index < YEAR_SPAN; index += 1) {
    const year = baseYear + index;
    const from = ipchun(year);
    const until = ipchun(year + 1);
    if (!from || !until) break;
    const { stemIndex, branchIndex } = sexagenaryYearIndexes(year);
    const cycle = cycles.find((row) => row.startYear <= year && year <= row.endYear);
    flow.push({
      year, from, until, scope: index === 0 ? "올해" : index <= 3 ? "앞으로 3년" : "그 뒤",
      ...luckRow(STEM_HANJA[stemIndex], BRANCH_HANJA[branchIndex]),
      ...(cycle ? { luck: koGanji(cycle.stem, cycle.branch) } : {}),
    });
  }
  if (flow.length) timing.push({ id: "yearFlow", label: "세운", value: flow, from: ["saju.yearPillars", "saju.dayMaster"] });
  return { facts, timing };
}

/**
 * 규칙(rules/*.js)이 세운·대운 행을 읽는 한 가지 길. 기준일에 이미 끝난 해와 대운은 돌려주지 않는다.
 * @param {Array<{ id: string, value: unknown }>} timing 근거 묶음의 timing.
 * @param {string} targetDate 기준일(YYYY-MM-DD).
 * @returns {{ years: object[], cycles: object[], hasCycles: boolean } | null} 세운 행이 없거나 기준일을 읽을 수 없으면 null.
 */
export function upcomingSajuLife(timing, targetDate) {
  const target = String(targetDate || "");
  const rows = (id) => {
    const value = Array.isArray(timing) ? timing.find((row) => row?.id === id)?.value : null;
    return Array.isArray(value) ? value : [];
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target) || !rows("yearFlow").length) return null;
  const years = rows("yearFlow").filter((row) => Number.isInteger(row?.year) && String(row.until || "") > target);
  const firstYear = years[0]?.year ?? Number(target.slice(0, 4));
  const cycles = rows("luckCycle").filter((row) => Number.isInteger(row?.endYear) && row.endYear >= firstYear);
  return { years, cycles, hasCycles: rows("luckCycle").length > 0 };
}
