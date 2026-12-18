// 운명의 만남 장소. 명식(네 기둥)에서 계산한 사실로만 장소·도시·시기를 고른다. 해시·난수는 쓰지 않는다.
//   반기는 오행·꺼리는 오행   lib/saju/favoured-elements.mjs (승인 엔진의 최종 용신)
//   십성 무리                 lib/saju/natal-core visibleCounts (일간 자신은 뺀다)
//   도화·홍염·화개·역마       lib/saju/natal-core/shinsal (승인 신살 표)
// 장소 점수는 50에서 시작해 사실 하나가 움직인 만큼만 더하고 뺀다(POINTS). 움직인 이유는 scoreNote·baziInsight 로 화면에 나간다.
import type { SajuEngineResult } from "@/app/saju/animal-destiny/lib/types";
import { favouredElements } from "@/lib/saju/favoured-elements.mjs";
import { normalizeChart, visibleCounts } from "@/lib/saju/natal-core/relations.mjs";
import { computeShinsal, normalizeShinsalChart } from "@/lib/saju/natal-core/shinsal/index.mjs";
import { BRANCH_EL, BRANCH_KO, EL_KO, GENERATES, STEM_EL, STEM_KO, controllerOf, parentOf, relationOf } from "@/lib/saju/natal-core/tables.mjs";
import { withJosa } from "@/lib/saju/remedy/copy.ko.mjs";
import {
  AVOID_PLACE_BY_ELEMENT,
  AVOID_REASON_BY_ELEMENT,
  COUNTRY_POOL_BY_ELEMENT,
  DAY_MASTER_STYLE,
  DESTINY_ITEM_BY_ELEMENT,
  DIRECTION_ELEMENT,
  ELEMENT_LABEL,
  ELEMENT_SCENE,
  ELEMENT_TIMING_MAP,
  PLACE_POOL_BY_ELEMENT,
  SIGNAL_STYLE,
  STYLING_GUIDE_BY_ELEMENT,
  TEN_STAR_MEETING_STYLE,
  type CountryDirection,
  type MeetingSignal,
  type TenStarGroup,
} from "./destinyMeetingPlaceMappings";
import type { DestinyElement, DestinyMeetingPlaceResult, MeetingEnergyProfile } from "./destinyMeetingPlaceTypes";

const DESTINY_MEETING_PLACE_ENGINE_TEXT_TRANSLATIONS = {
  ko: {
    "destinyMeetingPlace.010": "힘이 되는 오행을 공간으로 옮겨 인연의 기운을 키우는 길이에요.",
    "destinyMeetingPlace.011": "인연 장소 리딩",
    "destinyMeetingPlace.012": "첫 대화 문장",
    "destinyMeetingPlace.013": "데이트 동선 설계",
    "destinyMeetingPlace.014": "여행 인연 시나리오",
    "destinyMeetingPlace.015": "매력 스타일링",
    "destinyMeetingPlace.016": "피해야 할 인연 흐름",
    "destinyMeetingPlace.017": "7일 인연 의식",
    "destinyMeetingPlace.018": "사주로 보는 운명의 장소",
  },
} as const;

function destinyMeetingPlaceEngineText(key: keyof typeof DESTINY_MEETING_PLACE_ENGINE_TEXT_TRANSLATIONS.ko): string {
  return DESTINY_MEETING_PLACE_ENGINE_TEXT_TRANSLATIONS.ko[key] || "Translation pending";
}

const ELEMENT_KEYS: DestinyElement[] = ["wood", "fire", "earth", "metal", "water"];

// 점수표. 기본 50점에 더하고 뺀다. 첫째 용신의 무게가 나머지를 다 합친 것보다 크지 않으면 첫 자리와 머리글이 어긋난다.
const BASE_SCORE = 50;
const POINTS = {
  mainFirst: 22, main: 10, mainAvoid: -18, // 장소의 주기운이 첫째 용신 · 다음 용신 · 꺼리는 오행
  sideFirst: 9, side: 6, sideAvoid: -9, // 장소의 보조기운이 같은 경우
  spouse: 4, // 배우자 자리(일지)와 같은 오행
  group: 6, // 가장 큰 십성 무리가 힘을 내는 자리
  signal: 4, // 실제로 있는 신살과 맞는 자리(신살마다)
  dayMaster: 4, // 일간과 맞는 자리
} as const;

// 지지 방합이 가리키는 쪽. 해자축(북쪽)은 도시 표에 없어 비워 둔다.
const DIRECTION_OF_BRANCH: Record<string, CountryDirection> = { 寅: "동쪽", 卯: "동쪽", 辰: "동쪽", 巳: "남쪽", 午: "남쪽", 未: "남쪽", 申: "서쪽", 酉: "서쪽", 戌: "서쪽" };
const SIGNAL_RULES: Record<MeetingSignal, string> = { dohwa: "nyeonsal", hongyeom: "hongyeom", hwagae: "hwagaesal", yeokma: "yeokmasal" };
const SIGNAL_KEYS = Object.keys(SIGNAL_RULES) as MeetingSignal[];
const GROUP_OF_RELATION: Record<string, TenStarGroup> = { self: "peer", parent: "resource", output: "expression", wealth: "wealth", officer: "officer" };

// 간지는 문자열로 들어온다. strict 로 검사하는 토스 빌드에서도 글자로 찾을 수 있게 표의 타입만 넓힌다.
const stemElement = (stem: string) => (STEM_EL as Record<string, string>)[stem] as DestinyElement;
const branchElement = (branch: string) => (BRANCH_EL as Record<string, string>)[branch] as DestinyElement;
const stemKo = (stem: string) => (STEM_KO as Record<string, string>)[stem];
const branchKo = (branch: string) => (BRANCH_KO as Record<string, string>)[branch];
/** '화(火)는'처럼 괄호 뒤 조사를 오행 한글 이름에 맞춘다. */
const elementWith = (el: DestinyElement, josa: string) => ELEMENT_LABEL[el] + withJosa(EL_KO[el], josa).slice(EL_KO[el].length);

type EnrichedRecommendedPlace = DestinyMeetingPlaceResult["recommendedPlaces"][number] & {
  secondaryElement?: DestinyElement;
  categoryLabel?: string;
  destinyGrade?: string;
  elementalProfile?: string;
  baziInsight?: string;
  fitStrategy?: string;
  avoidWhen?: string;
  bestTimeHint?: string;
  ritual?: string;
  purposeTags?: string[];
};

type PoolPlace = (typeof PLACE_POOL_BY_ELEMENT)[DestinyElement][number] & { element: DestinyElement };
/** 점수를 움직인 사실 하나. label 은 점수 내역, text 는 풀이 문장이다. 같은 id 의 문장은 결과 전체에서 한 번만 쓴다. */
type ScoreReason = { id: string; label: string; points: number; text: string };

function uniqueBy<T>(items: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

type ReadPillar = { stem: string; branch: string };
function readChart(sajuResult: SajuEngineResult) {
  const root = sajuResult as Record<string, unknown>;
  const pillars = root.pillars || { year: root.yearPillar, month: root.monthPillar, day: root.dayPillar, hour: root.hourPillar };
  const source = { pillars, timeUnknown: root.timeUnknown === true };
  const { valid, natal } = normalizeShinsalChart(source) as unknown as { valid: boolean; natal: Record<"year" | "month" | "day" | "hour", ReadPillar | null> };
  if (!valid) throw new Error("MEETING_PLACE_CHART_UNREADABLE");
  const core = (pillar: ReadPillar | null) => (pillar ? { g: pillar.stem, j: pillar.branch } : null);
  return { source, day: natal.day!, month: natal.month!, pillars: { y: core(natal.year)!, m: core(natal.month)!, d: core(natal.day)!, h: core(natal.hour) } };
}

/** 일간을 뺀 글자에서 가장 많은 십성 무리. 같으면 월지(타고난 계절), 그다음 일지가 속한 쪽을 고른다. */
function dominantGroup(byRelation: Record<string, number>, dayElement: DestinyElement, monthBranch: string, dayBranch: string): TenStarGroup {
  const counts: Record<string, number> = { ...byRelation, self: byRelation.self - 1 };
  const order = uniqueBy([relationOf(dayElement, branchElement(monthBranch)), relationOf(dayElement, branchElement(dayBranch)), ...Object.keys(GROUP_OF_RELATION)], (rel) => rel);
  return GROUP_OF_RELATION[order.reduce((best, rel) => (counts[rel] > counts[best] ? rel : best))];
}

function deriveMeetingEnergyProfile(sajuResult: SajuEngineResult): MeetingEnergyProfile {
  const { source, pillars, day, month } = readChart(sajuResult);
  const favoured = favouredElements(pillars);
  if (!favoured) throw new Error("MEETING_PLACE_CHART_UNREADABLE");
  const dayElement = stemElement(day.stem);
  const spouse = { label: `${branchKo(day.branch)}(${day.branch})`, name: branchKo(day.branch), element: branchElement(day.branch), direction: DIRECTION_OF_BRANCH[day.branch] };
  // 시를 모르는 사주 가운데 강약이 시에 따라 꼭 반반으로 갈리는 명식은 용신이 하나로 서지 않는다.
  // 그때는 배우자 자리(일지)의 오행을 따르고, 그것을 꺼리면 그 오행이 낳는 쪽을 따른다.
  const balanced = !favoured.useful.length;
  const seat = favoured.lean[spouse.element] < 0 ? ((GENERATES as Record<string, string>)[spouse.element] as DestinyElement) : spouse.element;
  const useful = balanced ? [seat] : (favoured.useful as DestinyElement[]);
  const { byEl, byRel } = visibleCounts(normalizeChart(pillars)) as unknown as { byEl: Record<DestinyElement, number>; byRel: Record<string, number> };
  const byCount = [...ELEMENT_KEYS].sort((a, b) => byEl[b] - byEl[a]);
  // 덜어낼 오행이 여럿이면 사주에 실제로 많은 것부터 말한다.
  const avoid = [...(favoured.avoid as DestinyElement[])].sort((a, b) => byEl[b] - byEl[a]);
  // 용신이 하나뿐이면 그 용신을 낳는 오행이 곁에서 돕는다(희신 자리). 그것을 꺼리는 명식이면 용신 하나로 읽는다.
  const helper = parentOf(useful[0]) as DestinyElement;
  const hits = new Set(computeShinsal(source).hits.map((hit: { ruleId: string }) => hit.ruleId));
  const stem = stemKo(day.stem);
  const style = DAY_MASTER_STYLE[stem];
  const dayName = `${stem}${EL_KO[dayElement]}`;
  const dayLabel = `${dayName}(${day.stem}${ELEMENT_LABEL[dayElement].charAt(2)})`;
  // 강약에서 나온 엔진 문장에는 주어가 없어 일간을 앞에 세운다. 조후·종격 문장은 "…한 사주라"로 이미 서 있다.
  const reason = favoured.reason.includes("사주라") ? favoured.reason : `당신을 나타내는 ${dayLabel}${withJosa(dayName, "은").slice(dayName.length)} ${favoured.reason}`;

  return {
    dayMasterLabel: `${dayLabel} 일간`,
    dayMasterStem: stem,
    usefulElements: useful,
    avoidElements: avoid,
    needReason: balanced ? `여섯 글자의 힘이 꼭 반반이라 어느 쪽으로도 기울지 않은 사주예요. 그래서 인연의 자리는 배우자 자리인 일지, ${spouse.label}에서 이어지는 ${ELEMENT_LABEL[seat]} 기운을 따라가요.` : `${reason} 그 기운이 도는 자리부터 고르면 도움이 돼요.`,
    balanced,
    strongestElement: byCount[0],
    weakestElement: byCount[byCount.length - 1],
    primaryElement: useful[0],
    secondaryElement: useful[1] || (avoid.includes(helper) ? useful[0] : helper),
    spouseBranch: spouse,
    relationshipPattern: style.relationTone,
    meetingStyle: style.meetingStyle,
    dominantTenStarGroup: dominantGroup(byRel, dayElement, month.branch, day.branch),
    sinsalSignals: Object.fromEntries(SIGNAL_KEYS.map((key) => [key, hits.has(SIGNAL_RULES[key])])) as MeetingEnergyProfile["sinsalSignals"],
  };
}

function buildMeetingPlaceTypes(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["meetingPlaceTypes"] {
  const dominantStyle = TEN_STAR_MEETING_STYLE[profile.dominantTenStarGroup];
  return [
    { title: dominantStyle.title, description: dominantStyle.description, whyItFits: dominantStyle.placeReason, examplePlaces: dominantStyle.examples, caution: dominantStyle.caution },
    {
      title: `${ELEMENT_LABEL[profile.primaryElement]} 공명 루트`,
      description: destinyMeetingPlaceEngineText("destinyMeetingPlace.010"),
      whyItFits: profile.needReason || `${elementWith(profile.primaryElement, "은")} 당신의 사주가 가장 먼저 찾는 기운이에요.`,
      examplePlaces: PLACE_POOL_BY_ELEMENT[profile.primaryElement].slice(0, 3).map((item) => item.name),
      caution: "하루에 여러 곳을 돌면 금방 지쳐요. 한 곳에 한 시간만 머물면 도움이 돼요.",
    },
    ...SIGNAL_KEYS.filter((key) => profile.sinsalSignals[key]).map((key) => {
      const style = SIGNAL_STYLE[key];
      return { title: style.title, description: style.description, whyItFits: style.placeReason, examplePlaces: style.examples, caution: style.caution };
    }),
  ].slice(0, 4);
}

function scorePlace(profile: MeetingEnergyProfile, item: PoolPlace): ScoreReason[] {
  const reasons: ScoreReason[] = [];
  const add = (id: string, label: string, points: number, text: string) => reasons.push({ id, label, points, text });
  const { usefulElements: useful, avoidElements: avoid, spouseBranch: spouse } = profile;
  const main = item.element, side = item.secondaryElement;
  const first = profile.balanced ? "배우자 자리에서 이어지는" : "가장 먼저 찾는";

  if (main === useful[0]) add("main-first", `${first} ${ELEMENT_LABEL[main]}`, POINTS.mainFirst, `${elementWith(main, "은")} ${profile.balanced ? "배우자 자리에서 이어지는" : "당신의 사주가 가장 먼저 찾는"} 기운이라, 여기서는 처음 만난 사람에게도 말이 편하게 나와요.`);
  else if (useful.includes(main)) add("main", `힘이 되는 ${ELEMENT_LABEL[main]}`, POINTS.main, `${ELEMENT_LABEL[main]}도 당신에게 힘이 되는 기운이라, 이 자리에서는 오래 이야기해도 기운이 남아요.`);
  else if (avoid.includes(main)) add("main-avoid", `덜어낼 ${ELEMENT_LABEL[main]}`, POINTS.mainAvoid, `${elementWith(main, "은")} 덜어낼 기운이라 오래 머물면 지쳐요. 한 시간 안에 자리를 옮기면 도움이 돼요.`);

  if (side === useful[0]) add("side-first", `곁의 ${ELEMENT_LABEL[side]}`, POINTS.sideFirst, `${first} ${ELEMENT_LABEL[side]} 기운이 곁에 함께 있어서 마음이 놓여요.`);
  else if (useful.includes(side)) add("side", `곁의 ${ELEMENT_LABEL[side]}`, POINTS.side, `곁에 도는 ${ELEMENT_LABEL[side]} 기운도 당신 편이라, 대화가 끊기지 않고 이어져요.`);
  else if (avoid.includes(side)) add("side-avoid", `곁에 섞인 ${ELEMENT_LABEL[side]}`, POINTS.sideAvoid, `${ELEMENT_LABEL[side]} 기운이 섞여 있어 두 시간을 넘기면 지쳐요. 그 전에 자리를 옮기면 도움이 돼요.`);

  if (main === spouse.element && !profile.balanced) add("spouse", "배우자 자리와 같은 기운", POINTS.spouse, `배우자 자리인 일지가 ${spouse.label}${withJosa(spouse.name, "이") === `${spouse.name}이` ? "이라" : "라"}, 같은 ${ELEMENT_LABEL[main]} 기운의 자리에서 만난 사람이 편안하게 느껴져요.`);
  if (item.groups.includes(profile.dominantTenStarGroup)) {
    const group = TEN_STAR_MEETING_STYLE[profile.dominantTenStarGroup];
    add("group", group.label, POINTS.group, group.placeReason);
  }
  const style = DAY_MASTER_STYLE[profile.dayMasterStem];
  if (style.placeTypes.includes(item.type)) add("day", "일간과 맞는 자리", POINTS.dayMaster, style.placeLine);
  for (const key of item.signals) if (profile.sinsalSignals[key]) add(`signal:${key}`, SIGNAL_STYLE[key].label, POINTS.signal, SIGNAL_STYLE[key].placeReason);
  return reasons;
}

const totalOf = (reasons: ScoreReason[]) => reasons.reduce((sum, reason) => sum + reason.points, BASE_SCORE);

function buildPlaceDestinyGrade(score: number): string {
  if (score >= 85) return "대길지";
  if (score >= 75) return "길지";
  return "보완지";
}

function buildRecommendedPlaces(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["recommendedPlaces"] {
  // 같은 점수면 아직 고르지 않은 종류의 자리를, 그다음은 표의 순서(반기는 오행이 앞)를 따른다.
  const order = uniqueBy([...profile.usefulElements, ...ELEMENT_KEYS], (el) => el);
  const left = order.flatMap((element) => PLACE_POOL_BY_ELEMENT[element].map((item): PoolPlace => ({ ...item, element })))
    .map((item) => ({ item, reasons: scorePlace(profile, item) }))
    .map((row) => ({ ...row, score: totalOf(row.reasons) }));
  const picked: typeof left = [];
  while (picked.length < 5) {
    const repeats = (row: (typeof left)[number]) => picked.filter((other) => other.item.type === row.item.type).length;
    const next = left.reduce((best, row) => (row.score > best.score || (row.score === best.score && repeats(row) < repeats(best)) ? row : best));
    picked.push(next);
    left.splice(left.indexOf(next), 1);
  }

  // 같은 근거를 장소마다 되풀이하지 않는다. 앞에서 푼 사실은 점수 내역에만 남긴다.
  const said = new Set<string>();
  return picked.map(({ item, reasons, score }, index) => {
    const fresh = reasons.filter((reason) => !said.has(reason.id)).slice(0, index ? 2 : 3);
    fresh.forEach((reason) => said.add(reason.id));
    const enrichedPlace: EnrichedRecommendedPlace = {
      rank: index + 1,
      name: item.name,
      type: item.type,
      element: item.element,
      secondaryElement: item.secondaryElement,
      categoryLabel: item.categoryLabel,
      destinyGrade: buildPlaceDestinyGrade(score),
      elementalProfile: `주기운 ${ELEMENT_LABEL[item.element]} · 보조기운 ${ELEMENT_LABEL[item.secondaryElement]}`,
      baziInsight: fresh.map((reason) => reason.text).join(" "),
      scoreNote: [`기본 ${BASE_SCORE}`, ...reasons.map((reason) => `${reason.label} ${reason.points > 0 ? "+" : "−"}${Math.abs(reason.points)}`)].join(" · ") + ` = ${score}점`,
      fitStrategy: item.fitStrategy,
      avoidWhen: item.avoidWhen,
      bestTimeHint: item.bestTimeHint,
      ritual: item.ritual,
      purposeTags: item.purposeTags,
      sceneDescription: item.scene,
      conversationOpener: item.opener,
      reason: item.reason,
      actionTip: item.actionTip,
      romancePotential: score,
    };
    return enrichedPlace;
  });
}

function buildRecommendedCountries(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["recommendedCountries"] {
  const far = profile.sinsalSignals.yeokma;
  const rows = uniqueBy([profile.primaryElement, profile.secondaryElement], (el) => el).flatMap((element, rank) =>
    COUNTRY_POOL_BY_ELEMENT[element].map((item) => {
      const side = DIRECTION_ELEMENT[item.direction], home = item.direction === "국내";
      const sideScore = profile.usefulElements.includes(side) ? 3 : profile.avoidElements.includes(side) ? -3 : 0;
      const spouseSide = profile.spouseBranch.direction === item.direction;
      const facts = [
        rank ? `${ELEMENT_LABEL[element]} 기운이 곁에서 당신을 받쳐 줘요.` : `당신에게 가장 먼저 필요한 ${ELEMENT_LABEL[element]} 기운이 도는 곳이에요.`,
        home ? "" : sideScore > 0 ? `${item.direction}은 ${ELEMENT_LABEL[side]}의 방향이라 당신에게 힘이 되${spouseSide ? "고, 배우자 자리인 일지도 같은 쪽을 가리켜요" : "는 쪽이에요"}.` : spouseSide ? `배우자 자리인 일지가 ${item.direction}을 가리켜요.` : "",
      ].filter(Boolean);
      return { item, element, facts, score: (rank ? 0 : 2) + sideScore + (home === far ? 0 : 2) + (spouseSide ? 1 : 0) };
    }));
  const said = new Set<string>();
  // 정렬은 안정적이라 같은 점수는 표의 순서를 지킨다.
  return uniqueBy(rows.sort((a, b) => b.score - a.score), (row) => row.item.country).slice(0, 5).map(({ item, element, facts }, index, picked) => {
    const fresh = facts.filter((fact) => !said.has(fact) && said.add(fact));
    // 앞에서 다 말한 근거뿐이면, 같은 기운으로 고른 앞 나라에 이어 말한다.
    const twin = picked.find((row) => row.element === element)!.item.country;
    return {
      rank: index + 1,
      country: item.country,
      cities: item.cities,
      element,
      reason: [item.mood, ...(fresh.length ? fresh : [`${withJosa(twin, "과")} 같은 ${ELEMENT_LABEL[element]} 기운이 도는 곳이에요.`])].join(" "),
      bestFor: item.bestFor,
      travelMood: item.travelMood,
    };
  });
}

function buildLuckyTiming(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["luckyTiming"] {
  const primaryTiming = ELEMENT_TIMING_MAP[profile.primaryElement];
  const secondaryTiming = ELEMENT_TIMING_MAP[profile.secondaryElement];
  const merge = (first: string[], second: string[], size: number) => uniqueBy([...first, ...second], (value) => value).slice(0, size);

  return {
    bestSeasons: merge(primaryTiming.seasons, secondaryTiming.seasons, 2),
    bestMonths: merge(primaryTiming.months, secondaryTiming.months, 4),
    bestTimeOfDay: merge(primaryTiming.times, secondaryTiming.times, 3),
    explanation: `${elementWith(profile.primaryElement, "이")} 가장 힘을 얻는 때라, 이때 잡은 약속에서는 목소리가 편안하게 나와요. ${profile.sinsalSignals.yeokma
      ? "길을 떠나야 사람이 들어오는 사주이니, 한 번은 사는 동네 밖으로 약속을 옮겨 보세요."
      : "한곳에 오래 머물수록 사람이 다가오는 사주이니, 같은 요일 같은 시간에 세 번 가 보세요."}`,
  };
}

function buildDestinyItems(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["destinyItems"] {
  return uniqueBy([profile.primaryElement, profile.secondaryElement], (el) => el)
    .flatMap((element) => DESTINY_ITEM_BY_ELEMENT[element].map((item) => ({ ...item, element })))
    .slice(0, 5);
}

function buildAvoidGuide(profile: MeetingEnergyProfile): DestinyMeetingPlaceResult["avoidGuide"] {
  // 덜어낼 오행이 또렷하지 않은 명식은 용신을 누르는 오행을 조심한다.
  const avoidElement = profile.avoidElements[0] || (controllerOf(profile.primaryElement) as DestinyElement);
  const group = TEN_STAR_MEETING_STYLE[profile.dominantTenStarGroup];
  // 화면에는 좋은 달·시간이 몇 개만 나가므로, 힘이 되는 두 오행의 때를 모두 빼고 남은 것만 조심할 때로 말한다.
  const good = [profile.primaryElement, profile.secondaryElement].map((element) => ELEMENT_TIMING_MAP[element]);
  const months = ELEMENT_TIMING_MAP[avoidElement].months.filter((month) => !good.some((row) => row.months.includes(month)));
  const hours = ELEMENT_TIMING_MAP[avoidElement].times.filter((time) => !good.some((row) => row.times.includes(time)));

  return {
    avoidPlaces: AVOID_PLACE_BY_ELEMENT[avoidElement],
    avoidTiming: [months.length ? `${months.join("·")}에 몰아 잡은 약속` : "", hours.length ? `${hours[0]}의 긴 자리` : ""].filter(Boolean),
    avoidPatterns: group.avoidPatterns,
    reason: `${ELEMENT_LABEL[avoidElement]} 기운이 넘치는 자리에서는 ${AVOID_REASON_BY_ELEMENT[avoidElement]} ${group.help}`,
  };
}

function buildPracticalPlan(profile: MeetingEnergyProfile, places: DestinyMeetingPlaceResult["recommendedPlaces"], countries: DestinyMeetingPlaceResult["recommendedCountries"]): DestinyMeetingPlaceResult["practicalPlan"] {
  const style = STYLING_GUIDE_BY_ELEMENT[profile.primaryElement];
  return {
    todayAction: `${places[0].name}에 같이 가고 싶은 사람을 한 명 정하고, 언제 시간이 되는지 오늘 먼저 물어보세요.`,
    thisWeekAction: `${withJosa(places[1].name, "을")} 이번 주 일정에 넣으세요. 혼자 가도 좋고, 한 시간이면 충분해요.`,
    thisMonthAction: `${style.colors[0]} 색을 한 곳에만 쓰고 세 번 외출해 보세요. ${ELEMENT_LABEL[profile.primaryElement]} 기운의 색이라 당신의 첫인상을 또렷하게 해 줘요.`,
    travelAction: `다음 여행지는 ${countries[0].country} ${withJosa(countries[0].cities[0], "으로")} 정해 보세요. 가기 전에 해 보고 싶은 일 하나만 적어 두면 돼요.`,
    toneReminder: TEN_STAR_MEETING_STYLE[profile.dominantTenStarGroup].reminder,
    microActions: [
      "좋아하는 것을 하나 묻고, 내 대답도 짧게 덧붙이기",
      "헤어진 뒤 10분 안에 기억에 남은 것을 한 줄로 적기",
      "약속보다 12분 먼저 도착해 숨을 고르기",
    ],
  };
}

function buildPromptPack(
  profile: MeetingEnergyProfile,
  places: DestinyMeetingPlaceResult["recommendedPlaces"],
  countries: DestinyMeetingPlaceResult["recommendedCountries"],
  luckyTiming: DestinyMeetingPlaceResult["luckyTiming"],
  stylingGuide: DestinyMeetingPlaceResult["stylingGuide"],
  avoidGuide: DestinyMeetingPlaceResult["avoidGuide"],
  practicalPlan: DestinyMeetingPlaceResult["practicalPlan"],
): DestinyMeetingPlaceResult["promptPack"] {
  const topPlace = places[0];
  const secondPlace = places[1];
  const travel = countries[0];
  const primaryLabel = ELEMENT_LABEL[profile.primaryElement];
  const secondaryLabel = ELEMENT_LABEL[profile.secondaryElement];
  const bestTime = luckyTiming.bestTimeOfDay.join(", ");
  const bestMonths = luckyTiming.bestMonths.join(", ");
  const microActions = practicalPlan.microActions?.join("\n- ") || "첫 대화의 온도, 이동 동선, 마무리 인사를 차분히 기록하기";

  return {
    title: `${profile.dayMasterLabel} 인연 프롬프트 북`,
    intro: `더 깊이 묻고 싶을 때 그대로 복사해 쓰는 질문이에요. ${primaryLabel} 기운의 장소와 시간, 오늘의 실천까지 이미 적어 두었어요.`,
    prompts: [
      {
        id: "meeting-place-oracle",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.011"),
        category: "장소",
        intent: "나에게 맞는 만남의 공간을 깊게 해석할 때",
        relatedPlace: topPlace?.name,
        prompt: [
          "당신은 사주 명리와 관계 심리를 함께 읽는 인연 상담가입니다.",
          `나의 일간은 ${profile.dayMasterLabel}, 핵심 인연 기운은 ${primaryLabel}, 보조 기운은 ${secondaryLabel}입니다.`,
          `추천 장소는 ${topPlace?.name || "차분한 산책 공간"}이고, 이 장소의 장면은 "${topPlace?.sceneDescription || profile.meetingStyle}"입니다.`,
          `이 장소가 나의 관계 패턴 "${profile.relationshipPattern}"과 어떻게 맞물리는지, 첫 만남의 감정선과 신뢰가 열리는 장면을 중심으로 풀어주세요.`,
          "문장은 신비롭지만 현실적인 톤으로 쓰고, 마지막에는 오늘 바로 실행할 작은 행동 하나를 제안해주세요.",
        ].join("\n"),
      },
      {
        id: "conversation-opener",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.012"),
        category: "대화",
        intent: "어색함 없이 첫 문장을 열고 싶을 때",
        relatedPlace: topPlace?.name,
        prompt: [
          "당신은 사주 흐름에 맞는 첫 대화의 문장을 고르는 관계 코치입니다.",
          `나는 ${primaryLabel} 기운이 살아나는 ${topPlace?.name || "편안한 공간"}에서 인연운이 열립니다.`,
          `기본 대화 실마리는 "${topPlace?.conversationOpener || "이 공간에서 가장 마음이 편해지는 지점이 어디인가요?"}"입니다.`,
          "이 문장을 바탕으로 부담 없이 시작할 수 있는 첫 대화 문장 7개를 만들어주세요.",
          "각 문장은 상대를 시험하지 않고, 취향과 감각을 자연스럽게 열어주는 말이어야 합니다.",
        ].join("\n"),
      },
      {
        id: "date-route",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.013"),
        category: "동선",
        intent: "장소를 실제 만남 루트로 바꾸고 싶을 때",
        relatedPlace: `${topPlace?.name || "첫 장소"} · ${secondPlace?.name || "두 번째 장소"}`,
        prompt: [
          "당신은 사주 오행과 장소 무드를 엮어 만남의 동선을 설계하는 기획자입니다.",
          `나에게 좋은 장소는 ${topPlace?.name || "첫 장소"}와 ${secondPlace?.name || "두 번째 장소"}입니다.`,
          `좋은 시간대는 ${bestTime}, 좋은 달은 ${bestMonths}입니다.`,
          `나의 관계 흐름은 "${profile.meetingStyle}"이고, 오늘의 실천 문장은 "${practicalPlan.todayAction}"입니다.`,
          "첫 만남, 두 번째 만남, 관계가 깊어지는 세 번째 만남까지 이어지는 동선을 제안해주세요.",
          "각 동선에는 머무는 시간, 대화 주제, 피해야 할 과속 지점을 함께 담아주세요.",
        ].join("\n"),
      },
      {
        id: "travel-romance",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.014"),
        category: "여행",
        intent: "도시·해외 인연운을 상상하고 준비할 때",
        relatedPlace: travel ? `${travel.country} ${travel.cities[0]}` : undefined,
        prompt: [
          "당신은 사주와 도시의 기운을 함께 읽는 여행 인연 큐레이터입니다.",
          `나에게 어울리는 여행 무드는 ${travel?.country || "따뜻한 도시"}의 ${travel?.cities.join(", ") || "고요한 거리"}입니다.`,
          `이 여행지는 "${travel?.travelMood || "낯선 풍경 속에서 마음이 천천히 열리는 흐름"}"을 품고 있습니다.`,
          `핵심 오행은 ${primaryLabel}, 보조 오행은 ${secondaryLabel}입니다.`,
          "이 도시에서 인연을 만나기 좋은 장소, 시간, 대화의 시작점, 혼자 있을 때의 태도를 하나의 짧은 여행 리딩으로 써주세요.",
        ].join("\n"),
      },
      {
        id: "style-scent",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.015"),
        category: "스타일",
        intent: "첫인상을 사주 기운에 맞게 정리할 때",
        prompt: [
          "당신은 사주 오행과 첫인상 이미지를 함께 다루는 매력 스타일리스트입니다.",
          `나의 인연 무드는 "${stylingGuide.mood}"입니다.`,
          `어울리는 색은 ${stylingGuide.colors.join(", ")}이며, 의상 방향은 "${stylingGuide.outfit}"입니다.`,
          `향과 장신구 힌트는 "${stylingGuide.fragrance || "은은한 잔향"}", "${stylingGuide.accessory || "작고 선명한 포인트"}"입니다.`,
          "첫 만남에서 과하지 않게 매력이 살아나는 스타일링 리딩을 써주세요.",
          "옷, 향, 표정, 첫 인사, 자리 선택까지 한 번에 실천할 수 있게 정리해주세요.",
        ].join("\n"),
      },
      {
        id: "avoid-shadow",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.016"),
        category: "주의",
        intent: "관계가 어긋나는 장소와 타이밍을 피하고 싶을 때",
        prompt: [
          "당신은 인연운의 밝은 문과 그림자를 함께 읽는 사주 상담가입니다.",
          `내가 피해야 할 장소는 ${avoidGuide.avoidPlaces.join(", ")}입니다.`,
          `주의할 시간은 ${avoidGuide.avoidTiming.join(", ")}이고, 반복하기 쉬운 패턴은 ${avoidGuide.avoidPatterns.join(", ")}입니다.`,
          `그 이유는 "${avoidGuide.reason}"입니다.`,
          "이 흐름을 겁주는 말이 아니라 품위 있는 경계 문장으로 풀어주세요.",
          "마지막에는 같은 에너지를 좋은 방향으로 바꾸는 대체 장소와 대체 행동을 제안해주세요.",
        ].join("\n"),
      },
      {
        id: "seven-day-ritual",
        title: destinyMeetingPlaceEngineText("destinyMeetingPlace.017"),
        category: "실천",
        intent: "이번 주 인연운을 실제 행동으로 열고 싶을 때",
        prompt: [
          "당신은 사주 흐름을 일상 속 작은 의식으로 바꾸는 라이프 리딩 전문가입니다.",
          `오늘의 행동은 "${practicalPlan.todayAction}"입니다.`,
          `이번 주 행동은 "${practicalPlan.thisWeekAction}"입니다.`,
          `이번 달 흐름은 "${practicalPlan.thisMonthAction}"입니다.`,
          `마이크로 액션은 다음과 같습니다.\n- ${microActions}`,
          "이 내용을 바탕으로 7일 동안 실천할 수 있는 인연 의식 플랜을 만들어주세요.",
          "각 날짜는 한 문장의 마음가짐, 하나의 행동, 하나의 기록 질문으로 구성해주세요.",
        ].join("\n"),
      },
    ],
  };
}

/** 타고난 결 한 줄(lib/saju/temperament-headline.mjs)에 넘길 일간·월지. 명식을 못 읽으면 null 이다(장소 결과는 그대로 나간다). */
export function meetingChartStems(sajuResult: SajuEngineResult): { dayStem: string; monthBranch: string } | null {
  try {
    const { day, month } = readChart(sajuResult);
    return day?.stem && month?.branch ? { dayStem: day.stem, monthBranch: month.branch } : null;
  } catch {
    return null;
  }
}

export function generateDestinyMeetingPlaceResult(sajuResult: SajuEngineResult): DestinyMeetingPlaceResult {
  const profile = deriveMeetingEnergyProfile(sajuResult);
  const primary = ELEMENT_LABEL[profile.primaryElement];

  const recommendedPlaces = buildRecommendedPlaces(profile);
  const recommendedCountries = buildRecommendedCountries(profile);
  const luckyTiming = buildLuckyTiming(profile);
  const avoidGuide = buildAvoidGuide(profile);
  const practicalPlan = buildPracticalPlan(profile, recommendedPlaces, recommendedCountries);
  const stylingGuide = STYLING_GUIDE_BY_ELEMENT[profile.primaryElement];

  return {
    summary: {
      title: destinyMeetingPlaceEngineText("destinyMeetingPlace.018"),
      oneLine: `당신의 인연은 ${ELEMENT_SCENE[profile.primaryElement]}에서 먼저 눈을 떠요. ${elementWith(profile.primaryElement, "이")} 당신을 가장 잘 받쳐 주는 기운이라, 그 기운이 도는 곳에서는 애쓰지 않아도 표정이 풀려요.`,
      mainEnergy: primary,
      romanceKeyword: DAY_MASTER_STYLE[profile.dayMasterStem].romanceKeyword,
      placeTheme: `${primary} 기운이 도는 장소`,
    },
    energyProfile: {
      dayMaster: profile.dayMasterLabel,
      usefulElements: profile.usefulElements,
      avoidElements: profile.avoidElements,
      strongestElement: profile.strongestElement,
      weakestElement: profile.weakestElement,
      relationshipPattern: profile.relationshipPattern,
      meetingStyle: profile.meetingStyle,
      needReason: profile.needReason,
    },
    recommendedPlaces,
    recommendedCountries,
    meetingPlaceTypes: buildMeetingPlaceTypes(profile),
    luckyTiming,
    destinyItems: buildDestinyItems(profile),
    stylingGuide,
    avoidGuide,
    practicalPlan,
    promptPack: buildPromptPack(profile, recommendedPlaces, recommendedCountries, luckyTiming, stylingGuide, avoidGuide, practicalPlan),
  };
}
