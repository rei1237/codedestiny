/**
 * 사주로 읽는 나침반 점수 — 여덟 방향과 시기.
 *
 * 점수는 50에서 시작해 계산된 사실 하나가 움직인 만큼만 더하고 뺀다. 움직인 이유는 facts 에 그대로 남아
 * 화면 글과 심층 리포트 근거가 같은 값을 읽는다. 해시·난수·현재 시각을 쓰지 않는다(날짜는 dateSeed 로만 받는다).
 *   - 원국·용신: lib/saju/natal-core(강약·십성 분포·억부/조후 용신)
 *   - 대운·세운·월운: lib/korean-calendar(간지·대운) + lib/saju/luck-dynamics(합·충·형·입묘·대운 바탕)
 */
import { daeun, formatPillar, ganji, lunarToSolar, solarDayIndex, solarFromDayIndex } from "@/lib/korean-calendar";
import { analyzeNatalCore } from "@/lib/saju/natal-core/index.mjs";
import {
  BRANCH_CHUNG as CHUNG_TABLE, BRANCH_EL as BRANCH_EL_TABLE, BRANCH_LIUHE as LIUHE_TABLE, EL_HAN, EL_KO, ELEMENT_OF_RELATION,
  RELATION_KO, SAMHAP, STEM_EL as STEM_EL_TABLE, relationOf,
} from "@/lib/saju/natal-core/tables.mjs";
import { evaluateLuckDynamics } from "@/lib/saju/luck-dynamics.mjs";
import { withJosa } from "@/lib/saju/remedy/copy.ko.mjs";
import { judgementChart } from "@/worker/lib/saju-luck-judgement.js";
import type { CompassInput, DirectionKey, PathStance, PhaseKey, SajuCompassReading, SajuPhase, ScoreFact } from "./types";

type Relation = "self" | "output" | "wealth" | "officer" | "parent";
type Element = "wood" | "fire" | "earth" | "metal" | "water";
type Pillar = { stem: string; branch: string };

// 간지는 문자열로 들어온다. strict 로 검사하는 토스 빌드에서도 글자로 찾을 수 있게 표의 키 타입만 넓힌다.
const STEM_EL: Record<string, string> = STEM_EL_TABLE;
const BRANCH_EL: Record<string, string> = BRANCH_EL_TABLE;
const BRANCH_CHUNG: Record<string, string> = CHUNG_TABLE;
const BRANCH_LIUHE: Record<string, string[]> = LIUHE_TABLE;

export const BASE_SCORE = 50;
/** 운 판정 점수 1점이 순항도 몇 점인지. luck-dynamics 의 '좋은 흐름' 기준(1.5)이 순풍 안쪽에 오도록 잡았다. */
export const LUCK_POINT = 7;

/** 방향 → 십성. 사랑은 남자는 재성, 여자는 관성을 본다. 건강·쉼은 강약과 오행 치우침으로 따로 읽는다. */
const DIRECTION_RELATION: Partial<Record<DirectionKey, Relation>> = {
  career: "officer", venture: "output", study: "parent", relationship: "self", wealth: "wealth",
};
const PHASE_DAYS: Record<PhaseKey, number> = { now: 0, d30: 30, d90: 90, y1: 365, y3: 1096 };
/** 앞의 세 시점은 그 달의 월운, 1년·3년 뒤는 그 해의 세운으로 읽는다. */
const MONTH_PHASES: readonly PhaseKey[] = ["now", "d30", "d90"];

const clampScore = (n: number) => Math.max(5, Math.min(95, Math.round(n)));
const elementName = (el: Element) => `${EL_KO[el]}(${EL_HAN[el]})`;
/** '화(火)는'처럼 괄호 뒤 조사를 오행 한글 이름에 맞춘다. */
const elementWith = (el: Element, josa: string) => elementName(el) + withJosa(EL_KO[el], josa).slice(EL_KO[el].length);

export function totalOf(facts: readonly ScoreFact[]): number {
  return clampScore(facts.reduce((sum, fact) => sum + fact.points, BASE_SCORE));
}

function pillarAt(index: { stemIndex: number; branchIndex: number }): Pillar {
  const text = formatPillar(index.stemIndex, index.branchIndex, "hanja");
  return { stem: text[0], branch: text[1] };
}

function dateParts(seed: string): { year: number; month: number; day: number } {
  const [year, month, day] = seed.split("-").map(Number);
  if (![year, month, day].every(Number.isInteger)) throw new RangeError("INVALID_DATE_SEED");
  return { year, month, day };
}

/** 태어난 날 기준 대운 표. 성별을 모르면 순행·역행을 정할 수 없어 비운다. */
function majorLuck(birth: CompassInput["birth"]) {
  if (birth.gender !== "male" && birth.gender !== "female") return null;
  let date = dateParts(birth.birthDate);
  if (birth.calendarType === "lunar") {
    const solar = lunarToSolar(date.year, date.month, date.day, Boolean(birth.lunarLeap));
    if (!solar) return null;
    date = { year: solar.year, month: solar.month, day: solar.day };
  }
  const [hour, minute] = /^\d{2}:\d{2}$/.test(birth.birthTime || "") ? birth.birthTime!.split(":").map(Number) : [12, 0];
  return daeun({ ...date, hour, minute }, { gender: birth.gender === "male" ? "M" : "F", birthCivilYear: date.year });
}

function luckPillars(birth: CompassInput["birth"], dateSeed: string, days: number) {
  const start = dateParts(dateSeed);
  const at = solarFromDayIndex(solarDayIndex(start.year, start.month, start.day) + days);
  const gz = ganji({ ...at, hour: 12, minute: 0 });
  if (!gz) return null;
  const table = majorLuck(birth);
  // 대운은 시작일이 아니라 세는 해 단위로 바뀐다(daeun.js 의 startYear/endYear 관례).
  const cycle = table?.cycles.find((row) => row.index >= 1 && row.startYear <= at.year && at.year <= row.endYear) as { stemIndex: number; branchIndex: number } | undefined;
  return {
    date: `${at.year}-${String(at.month).padStart(2, "0")}-${String(at.day).padStart(2, "0")}`,
    month: pillarAt(gz.month),
    year: pillarAt(gz.year),
    decade: cycle ? pillarAt(cycle) : null,
  };
}

interface LuckModifier { kind: string; delta: number; text: string }

/** 이유 문장에서 손님이 읽기 어려운 규칙 메모(십간 짝)는 쉬운 한 줄로 바꾼다. 점수는 그대로다. */
function modifierFact(mod: LuckModifier, glyph: string, index: number): ScoreFact {
  const ko = mod.kind === "stem-pair"
    ? (mod.delta > 0 ? `들어온 천간 ${withJosa(glyph[0], "이")} 원국 천간과 만나 힘을 돋워요.` : `들어온 천간 ${withJosa(glyph[0], "이")} 원국 천간과 맞서 힘을 깎아요.`)
    : mod.text;
  return { id: `luck.${mod.kind}.${index}`, points: Math.round(mod.delta * LUCK_POINT), glyph, ko };
}

function readPhase(key: PhaseKey, chart: Record<"y" | "m" | "d" | "h", { g: string; j: string }>, dayElement: Element, input: CompassInput): SajuPhase {
  const luck = luckPillars(input.birth, input.dateSeed, PHASE_DAYS[key]);
  if (!luck) throw new RangeError("LUCK_CALENDAR_OUT_OF_RANGE");
  const monthly = MONTH_PHASES.includes(key);
  const target = monthly ? luck.month : luck.year;
  const result = evaluateLuckDynamics({
    natal: chart, ...(luck.decade ? { daeun: luck.decade } : {}), seun: luck.year, ...(monthly ? { wolun: luck.month } : {}),
  }) as { status: string; verdict: "good" | "mixed" | "caution"; headline: string; base: number; reasons: string[]; modifiers: LuckModifier[] };
  if (result.status !== "ok") throw new Error("LUCK_INSUFFICIENT");
  const glyph = target.stem + target.branch;
  // 같은 종류의 십간 짝이 여럿이면 한 줄로 합친다(같은 문장이 되풀이되지 않게).
  const pair = result.modifiers.filter((mod) => mod.kind === "stem-pair").reduce((sum, mod) => sum + mod.delta, 0);
  const modifiers = [...result.modifiers.filter((mod) => mod.kind !== "stem-pair"), ...(pair ? [{ kind: "stem-pair", delta: pair, text: "" }] : [])];
  const facts: ScoreFact[] = [
    { id: "luck.base", points: Math.round(result.base * LUCK_POINT), glyph, ko: result.reasons[0] },
    ...modifiers.map((mod, index) => modifierFact(mod, glyph, index)),
  ].filter((fact) => fact.points !== 0);
  return {
    key, scope: monthly ? "month" : "year", date: luck.date, pillar: glyph,
    year: luck.year.stem + luck.year.branch, decade: luck.decade ? luck.decade.stem + luck.decade.branch : null,
    verdict: result.verdict, headline: result.headline, facts,
    stemRelation: relationOf(dayElement, STEM_EL[target.stem]) as Relation,
    branchRelation: relationOf(dayElement, BRANCH_EL[target.branch]) as Relation,
    momentum: totalOf(facts),
  };
}

/** 원국의 십성 자리 하나가 지금 얼마나 열려 있는지. */
function relationFacts(
  relation: Relation, dayElement: Element,
  core: { counts: { byRel: Record<Relation, number>; total: number } },
  yongsin: { yongsin: Element; useful: Element[]; avoid: Element[] },
  chart: Record<"y" | "m" | "d" | "h", { g: string; j: string }>, year: SajuPhase, label = RELATION_KO[relation],
): ScoreFact[] {
  const el = ELEMENT_OF_RELATION(dayElement, relation) as Element;
  const name = label;
  const count = core.counts.byRel[relation] || 0;
  const share = Math.max(-12, Math.min(18, Math.round((count / (core.counts.total || 1) - 0.2) * 60)));
  const role = el === yongsin.yongsin ? 14 : yongsin.useful.includes(el) ? 10 : el === yongsin.avoid[0] ? -12 : yongsin.avoid.includes(el) ? -8 : 0;
  const facts: ScoreFact[] = [
    count
      ? { id: `natal.${relation}.share`, points: share, glyph: EL_HAN[el], ko: `원국에서 ${withJosa(name, "이")} ${core.counts.total}칸 가운데 ${count}칸을 차지해요.` }
      : { id: `natal.${relation}.share`, points: share, glyph: EL_HAN[el], ko: `원국에 ${withJosa(name, "이")} 비어 있어 이 자리는 스스로 채워야 해요.` },
  ];
  if (role) facts.push({
    id: `natal.${relation}.role`, points: role, glyph: EL_HAN[el],
    ko: role > 0 ? `${withJosa(name, "으로")} 들어오는 ${elementWith(el, "은")} 이 사주가 꼭 필요로 하는 기운이에요.` : `${withJosa(name, "으로")} 들어오는 ${elementWith(el, "은")} 이 사주에 무게를 더하는 기운이에요.`,
  });
  if (BRANCH_EL[chart.m.j] === el) facts.push({ id: `natal.${relation}.month`, points: 6, glyph: chart.m.j, ko: `태어난 달 ${withJosa(chart.m.j, "이")} ${withJosa(name, "을")} 키우는 계절이에요.` });
  const arrives = [STEM_EL[year.pillar[0]], BRANCH_EL[year.pillar[1]]].filter((x) => x === el).length;
  if (arrives) {
    const points = (role > 0 ? 5 : role < 0 ? -4 : 2) * arrives;
    facts.push({
      id: `luck.${relation}.year`, points, glyph: year.pillar,
      ko: points > 0 ? `올해 ${withJosa(`${year.pillar}년`, "이")} ${name} 자리를 채워 줘요.` : `올해 ${withJosa(`${year.pillar}년`, "이")} ${name} 자리의 짐을 더해요.`,
    });
  }
  return facts.filter((fact) => fact.points !== 0);
}

/**
 * @param pillars 어댑터가 이미 계산한 네 기둥(KASI 보정 포함). 여기서 원국을 다시 세우지 않는다.
 */
export function readSajuCompass(input: CompassInput, pillars: Record<string, unknown>): SajuCompassReading {
  const chart = judgementChart(pillars, { timeUnknown: !input.birth.birthTime }) as Record<"y" | "m" | "d" | "h", { g: string; j: string }> | null;
  if (!chart) throw new Error("SAJU_CHART_MISSING");
  const core = analyzeNatalCore(chart);
  const yongsin = core.yongsinMethods?.final;
  if (core.status !== "ok" || !yongsin?.yongsin) throw new Error("SAJU_JUDGEMENT_MISSING");
  const dayElement = STEM_EL[chart.d.g] as Element;

  const phases = Object.fromEntries((Object.keys(PHASE_DAYS) as PhaseKey[]).map((key) => [key, readPhase(key, chart, dayElement, input)])) as Record<PhaseKey, SajuPhase>;
  // '올해'는 지금 이 순간의 세운이다(입춘 기준).
  const thisYear: SajuPhase = { ...phases.now, pillar: phases.now.year };

  const facts = {} as Record<DirectionKey, ScoreFact[]>;
  for (const [direction, relation] of Object.entries(DIRECTION_RELATION) as [DirectionKey, Relation][]) {
    facts[direction] = relationFacts(relation, dayElement, core, yongsin, chart, thisYear);
  }

  // 사랑: 배우자 별(남 재성·여 관성) + 배우자 자리(일지)와 올해 지지의 합·충. 성별을 모르면 자리만 본다.
  const spouse: Relation | null = input.birth.gender === "male" ? "wealth" : input.birth.gender === "female" ? "officer" : null;
  facts.love = spouse ? relationFacts(spouse, dayElement, core, yongsin, chart, thisYear, `배우자 별인 ${spouse === "wealth" ? "재성" : "관성"}`) : [];
  const yearBranch = thisYear.pillar[1];
  if (BRANCH_LIUHE[yearBranch]?.[0] === chart.d.j) facts.love.push({ id: "luck.spouse.harmony", points: 8, glyph: yearBranch + chart.d.j, ko: `올해 ${withJosa(yearBranch, "이")} 배우자 자리 ${withJosa(chart.d.j, "과")} 육합으로 손을 잡아요.` });
  if (BRANCH_CHUNG[yearBranch] === chart.d.j) facts.love.push({ id: "luck.spouse.clash", points: -8, glyph: yearBranch + chart.d.j, ko: `올해 ${withJosa(yearBranch, "이")} 배우자 자리 ${withJosa(chart.d.j, "을")} 흔들어요.` });

  // 건강: 오행이 고르게 놓였는지, 일간이 뿌리를 내렸는지, 이달 운이 거드는지.
  const byEl = core.counts.byEl as Record<Element, number>;
  const ranked = (Object.entries(byEl) as [Element, number][]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const missing = ranked.filter(([, n]) => !n).map(([el]) => el);
  const [topEl, topCount] = ranked[0];
  facts.health = [
    missing.length
      ? { id: "natal.balance", points: -6 * missing.length, glyph: missing.map((el) => EL_HAN[el]).join(""), ko: `원국 겉자리에 ${missing.map(elementName).join("·")} 기운이 비어 있어 몸의 리듬이 한쪽으로 쏠려요.` }
      : { id: "natal.balance", points: 12, glyph: "五行", ko: "다섯 기운이 원국에 모두 놓여 있어 회복의 바탕이 고르게 깔려요." },
    ...(topCount / core.counts.total >= 0.4 ? [{ id: "natal.excess", points: -6, glyph: EL_HAN[topEl], ko: `${elementName(topEl)} 기운이 ${topCount}칸으로 몰려 있어 그 기운을 덜어 내는 쉼이 필요해요.` }] : []),
    core.strength.evidence.dayRoots.effective
      ? { id: "natal.root", points: 8, glyph: chart.d.g, ko: `일간 ${withJosa(chart.d.g, "이")} 지지에 뿌리를 두어 버티는 힘이 있어요.` }
      : { id: "natal.root", points: -6, glyph: chart.d.g, ko: `일간 ${withJosa(chart.d.g, "이")} 지지에 뿌리가 얕아 무리하면 먼저 몸에 나타나요.` },
    ...(phases.now.verdict !== "mixed" ? [{ id: "luck.month", points: phases.now.verdict === "good" ? 5 : -5, glyph: phases.now.pillar, ko: phases.now.verdict === "good" ? `이달 ${withJosa(`${phases.now.pillar}월`, "이")} 몸을 가볍게 해 줘요.` : `이달 ${withJosa(`${phases.now.pillar}월`, "이")} 체력을 더 쓰게 해요.` }] : []),
  ];

  // 쉼: 지금 얼마나 쉬어야 득이 되는지. 신약하고 운이 거칠수록 쉼의 값이 커진다.
  const strong = core.strength.isStrong;
  const parent = ELEMENT_OF_RELATION(dayElement, "parent") as Element;
  facts.rest = [
    strong
      ? { id: "natal.strength", points: -6, glyph: chart.d.g, ko: `일간 ${withJosa(chart.d.g, "이")} 강해 오래 멈추면 오히려 답답해져요.` }
      : { id: "natal.strength", points: 10, glyph: chart.d.g, ko: `일간 ${withJosa(chart.d.g, "이")} 여려 쉬면서 채울 때 힘이 살아나요.` },
    ...(yongsin.useful.includes(parent) ? [{ id: "natal.parent.role", points: 8, glyph: EL_HAN[parent], ko: `나를 채워 주는 인성 ${elementWith(parent, "이")} 꼭 필요한 기운이라 쉼이 곧 보약이에요.` }] : []),
    ...(phases.now.verdict !== "mixed" ? [{ id: "luck.month", points: phases.now.verdict === "caution" ? 10 : -5, glyph: phases.now.pillar, ko: phases.now.verdict === "caution" ? `이달 ${withJosa(`${phases.now.pillar}월`, "이")} 거칠어 속도를 늦춘 만큼 남아요.` : `이달 ${withJosa(`${phases.now.pillar}월`, "이")} 밀어 주는 때라 오래 쉬기에는 아까워요.` }] : []),
  ];

  // 두 갈래 길의 자세: 옮겨 가는 힘과 지키는 힘.
  const move: ScoreFact[] = [];
  const stay: ScoreFact[] = [];
  const both = (id: string, glyph: string, movePoints: number, moveKo: string, stayPoints: number, stayKo: string) => {
    move.push({ id, glyph, points: movePoints, ko: moveKo });
    stay.push({ id, glyph, points: stayPoints, ko: stayKo });
  };
  const clashed = ([["d", "일지"], ["m", "월지"]] as const).find(([pos]) => BRANCH_CHUNG[yearBranch] === chart[pos].j);
  if (clashed) both("stance.clash", yearBranch + chart[clashed[0]].j, 10, `올해 ${withJosa(yearBranch, "이")} ${clashed[1]} ${withJosa(chart[clashed[0]].j, "을")} 흔들어(충) 자리를 옮기는 힘이 커요.`, -6, `올해 ${withJosa(yearBranch, "이")} ${clashed[1]} ${withJosa(chart[clashed[0]].j, "을")} 흔들어(충) 그대로 버티기에는 바닥이 출렁여요.`);
  if (BRANCH_LIUHE[yearBranch]?.[0] === chart.d.j) both("stance.harmony", yearBranch + chart.d.j, -4, `올해 ${withJosa(yearBranch, "이")} 일지 ${withJosa(chart.d.j, "을")} 붙잡아(육합) 떠나려는 발을 늦춰요.`, 8, `올해 ${withJosa(yearBranch, "이")} 일지 ${withJosa(chart.d.j, "을")} 감싸(육합) 지금 자리를 단단히 묶어 줘요.`);
  // 역마: 년지·일지가 속한 삼합의 첫 글자(생지)와 부딪치는 지지.
  const horse = [chart.y.j, chart.d.j].map((branch) => BRANCH_CHUNG[SAMHAP.find((group) => group.members.includes(branch))?.members[0] ?? ""]).filter(Boolean);
  const horseAt = [["올해", yearBranch], ["이달", phases.now.pillar[1]]].find(([, branch]) => horse.includes(branch));
  if (horseAt) both("stance.horse", horseAt[1], 8, `${horseAt[0]} ${withJosa(horseAt[1], "이")} 역마로 들어와 움직일수록 길이 열려요.`, -4, `${horseAt[0]} ${withJosa(horseAt[1], "이")} 역마로 들어와 가만히 있으면 마음이 먼저 떠나요.`);
  const pull = Math.round((phases.y1.momentum - BASE_SCORE) * 0.25);
  if (pull) both("stance.year", phases.y1.pillar, pull, pull > 0 ? `1년 뒤 ${withJosa(`${phases.y1.pillar}년`, "이")} 새로 벌인 일을 밀어 줘요.` : `1년 뒤 ${withJosa(`${phases.y1.pillar}년`, "이")} 새로 벌인 일에 힘을 보태지 않아요.`, -pull, pull > 0 ? `1년 뒤 ${withJosa(`${phases.y1.pillar}년`, "은")} 나아가는 사람 편이라 머문 자리는 조용해져요.` : `1년 뒤 ${withJosa(`${phases.y1.pillar}년`, "은")} 지킨 사람에게 남는 운이에요.`);

  return {
    dayMaster: { stem: chart.d.g, element: dayElement, strong },
    yongsin: { element: yongsin.yongsin, useful: yongsin.useful, avoid: yongsin.avoid, reason: yongsin.reason },
    directions: facts,
    stance: { move, stay } satisfies Record<PathStance, ScoreFact[]>,
    phases,
  };
}
