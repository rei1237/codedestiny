/**
 * 신살 풀이 어댑터. 정본 엔진이 낸 적중·관계를 읽기만 하고 다시 판정하지 않는다.
 * engine.ts 가 FREE_SAJU_SHINSAL_READING_ENABLED 일 때만 동적으로 불러온다.
 */
import { computeShinsal, SHINSAL_CATALOG_BY_ID } from "@/lib/saju/natal-core/shinsal/index.mjs";
import { GEONROK_BY_STEM, YANGIN_BY_STEM, gongmangBranches, samhapGroup } from "@/lib/saju/natal-core/shinsal/tables.mjs";
import {
  BRANCHES, ELEMENTS, STEMS, branchElement, countElements, stemElement,
  type EarthlyBranch, type ElementKey, type HeavenlyStem, type NatalPillars,
} from "./compute";
import {
  ELEMENT_EXCESS, ELEMENT_LACK, RELATION_LINES, SHINSAL_READING_COPY, TEN_GOD_LINES, TEN_GOD_MEANING, TWELVE_COPY,
  type PillarId, type PlaceKey, type ShinsalTone, type TenGodGroup,
} from "./shinsal-copy.ko";

type Position = "stem" | "branch";
type Node = { pillar: PillarId; position: Position; char: string };
type Hit = {
  ruleId: string; name: string; category: string; pillar: string; position: "stem" | "branch" | "pillar"; char: string;
  basisKey: string; basisChar: string; pair?: { pillar: string; char: string }[]; detail?: string;
};
type Modifier = {
  when: "clash" | "combine" | "void" | "excess" | "lack" | "tenGod";
  value?: string; effect: "stronger" | "softer" | "redirected"; text: string;
};
export type ShinsalReading = {
  id: string; name: string; tone: ShinsalTone; oneLiner: string;
  /** 근거 글자. 원국표 강조와 "어디에 있나"에 쓴다. */
  basis: (Node & { matchedWith: string })[];
  /** 강조할 칸(근거 글자와 짝이 된 글자). "year:stem" 꼴. */
  cells: string[];
  where: string; why: string; pillarMeaning: string; modifiers: Modifier[]; useIt: string; watchOut: string;
};
export type TwelveRow = { pillar: PillarId; place: string; name: string; meaning: string };
export type ShinsalReadings = { items: ShinsalReading[]; twelve: { year: TwelveRow[]; day: TwelveRow[] } };

const PILLARS: PillarId[] = ["year", "month", "day", "hour"];
const PILLAR_KO: Record<PillarId, string> = { year: "태어난 해", month: "태어난 달", day: "태어난 날", hour: "태어난 시" };
const ELEMENT_KO: Record<ElementKey, string> = { wood: "나무", fire: "불", earth: "흙", metal: "쇠", water: "물" };
const READ: Record<string, string> = Object.fromEntries([
  ...STEMS.map((char, i) => [char, "갑을병정무기경신임계"[i]]), ...BRANCHES.map((char, i) => [char, "자축인묘진사오미신유술해"[i]]),
]);
const say = (chars: string) => `${chars}(${[...chars].map((char) => READ[char]).join("")})`;
/** 한글 읽기의 받침으로 조사를 고른다. pair 는 "은/는"처럼 받침 있는 쪽을 먼저 적는다. */
function josa(word: string, pair: string): string {
  const [closed, open] = pair.split("/");
  const last = [...word.replace(/[^가-힣]/g, "")].pop() || "";
  return (last.charCodeAt(0) - 0xac00) % 28 ? closed : open;
}
const withJosa = (chars: string, pair: string) => `${say(chars)}${josa(say(chars), pair)}`;
const word = (text: string, pair: string) => `${text}${josa(text, pair)}`;

const GROUPS: TenGodGroup[] = ["비겁", "식상", "재성", "관성", "인성"];
/** 십성 다섯 묶음은 일간 오행에서 상생 순서로 몇 칸 떨어졌는지와 같다. */
const groupOf = (day: ElementKey, target: ElementKey) => GROUPS[(ELEMENTS.indexOf(target) - ELEMENTS.indexOf(day) + 5) % 5];

function nodesOf(hit: Hit): Node[] {
  if (hit.pair?.length) return hit.pair.map((node) => ({ pillar: node.pillar as PillarId, position: "branch", char: node.char }));
  const pillar = hit.pillar as PillarId;
  if (hit.position !== "pillar") return [{ pillar, position: hit.position, char: hit.char }];
  return [{ pillar, position: "stem", char: hit.char[0] }, { pillar, position: "branch", char: hit.char[1] }];
}

/** 이 이름이 붙은 까닭. 엔진 규칙이 본 두 글자를 그대로 짚는다. */
function whyOf(hits: Hit[], pillars: NatalPillars): string {
  const hit = hits[0];
  const stem = pillars.day[0];
  const month = pillars.month[1];
  const me = `태어난 날 글자 ${say(stem)}`;
  const char = hit.char;
  const rok = (GEONROK_BY_STEM as Record<string, string>)[stem];
  const [a, b] = (hit.pair || []).map((node) => node.char);
  const place = PILLAR_KO[hit.pillar as PillarId];
  const found = `그 글자가 ${place}에 있어요.`;
  switch (hit.ruleId) {
    case "cheoneul": return `${me}에게 ${withJosa(char, "은/는")} 귀인으로 정해진 글자예요. ${found}`;
    case "taegeuk": return `${me}에게 ${withJosa(char, "은/는")} 처음과 끝을 잇는 자리로 보는 글자예요. ${found}`;
    case "munchang": return `${me}에게 ${withJosa(char, "은/는")} 글과 말의 자리로 정해진 글자예요. ${found}`;
    case "hakdang": return `${me}${josa(READ[stem], "은/는")} ${say(char)}에서 처음 힘을 얻어 자라기 시작해요. 이 자리를 장생이라 부르고 배움터로 봐요. ${found}`;
    case "cheonju": return `${me}에서 나오는 먹고 나누는 기운(식신)이 가장 편하게 머무는 글자가 ${withJosa(char, "이에요/예요")}. ${found}`;
    case "cheondeok": return `태어난 달이 ${say(month)}일 때는 ${withJosa(char, "을/를")} 하늘의 덕으로 봐요. ${found}`;
    case "woldeok": {
      const element = (samhapGroup(month) as { key: ElementKey } | null)?.key;
      return `태어난 달 ${withJosa(month, "은/는")} ${element ? ELEMENT_KO[element] : ""}의 무리에 들어가요. 그 무리를 이끄는 ${withJosa(char, "을/를")} 달의 덕으로 봐요. ${found}`;
    }
    case "geonrok": return `${me}${josa(READ[stem], "이/가")} 제힘으로 서는 글자가 ${withJosa(char, "이에요/예요")}. 이걸 녹(祿)이라고 해요. ${found}`;
    case "amrok": return `${me}의 녹(祿)은 ${say(rok)}이고, ${withJosa(char, "은/는")} 그 글자와 짝(육합)을 이뤄요. 겉으로 드러나지 않는 녹이라 암록이라고 불러요.`;
    case "geumyeo": return `${me}의 녹(祿)은 ${say(rok)}이고, 거기서 두 칸 뒤가 ${withJosa(char, "이에요/예요")}. 이 글자를 금으로 꾸민 수레에 빗대 금여라고 불러요.`;
    case "hyeoprok": return `${me}의 녹(祿)은 ${withJosa(rok, "이에요/예요")}. 그 앞뒤 글자인 ${withJosa(a, "과/와")} ${withJosa(b, "이/가")} 둘 다 있어서 녹을 양옆에서 받쳐 줘요.`;
    case "cheonui": return `태어난 달 ${say(month)}의 바로 앞 글자가 ${withJosa(char, "이에요/예요")}. 이 글자를 돌봄의 별로 봐요. ${found}`;
    case "yangin": return `${me}의 힘이 꼭대기에 오르는 글자가 ${withJosa(char, "이에요/예요")}. 힘이 넘치는 자리라 칼날에 빗대요. ${found}`;
    case "biin": return `${me}의 양인은 ${say((YANGIN_BY_STEM as Record<string, string>)[stem])}이고, ${withJosa(char, "은/는")} 그 글자와 마주 봐요. 맞은편에 놓인 칼날이라 비인이라고 불러요.`;
    case "hongyeom": return `${me}에게 ${withJosa(char, "은/는")} 눈길이 머무는 글자로 정해져 있어요. ${found}`;
    case "baekho": return `${place} 두 글자가 ${withJosa(char, "이에요/예요")}. 하늘 글자 ${withJosa(char[0], "을/를")} 흙 ${withJosa(char[1], "이/가")} 품은 모양이라, 모아 둔 힘이 한 번에 나온다고 봐요.`;
    case "goegang": {
      const image: Record<string, string> = {
        庚: `단단한 쇠(庚)를 흙(${char[1]})이 아래에서 받쳐 주는 모양이라, 한번 정하면 잘 꺾이지 않아요.`,
        壬: `큰물(壬)을 흙(${char[1]})이 둑처럼 막아 주는 모양이라, 힘이 흩어지지 않고 모여요.`,
        戊: `큰 산(戊) 아래에 또 흙(${char[1]})이 놓인 모양이라, 정한 자리에서 쉽게 물러서지 않아요.`,
      };
      return `${word(place, "이/가")} ${withJosa(char, "이에요/예요")}. ${image[char[0]] || ""}`;
    }
    case "goran": return `태어난 날이 ${withJosa(char, "이에요/예요")}. 이 날을 포함한 다섯 날을 고란이라고 불러요. 혼자서도 제자리에 서는 날로 봐요.`;
    case "wonjin": return `${withJosa(a, "과/와")} ${withJosa(b, "은/는")} 서로 마음이 어긋나기 쉬운 짝으로 봐요. 두 글자가 함께 있어서 붙었어요.`;
    case "gwimun": return `${withJosa(a, "과/와")} ${withJosa(b, "은/는")} 만나면 감각이 예민해지는 짝으로 봐요. 두 글자가 함께 있어서 붙었어요.`;
    case "cheonrajimang": return `${withJosa(a, "과/와")} ${withJosa(b, "이/가")} 함께 있으면 ${hit.detail === "천라" ? "하늘의 그물(천라)" : "땅의 그물(지망)"}이라고 불러요. 일이 촘촘하게 얽히는 짝이에요.`;
    case "hyeonchim": {
      const chars = [...new Set(hits.map((item) => item.char))].map(say).join(", ");
      return `${chars}${josa(chars, "은/는")} 획이 바늘처럼 곧게 내려오는 글자예요. 글자 모양에서 온 이름이에요.`;
    }
    case "gongmang": return `태어난 날 ${withJosa(pillars.day, "이/가")} 속한 열흘에는 ${(gongmangBranches(stem, pillars.day[1]) as string[]).map(say).join(", ")} 두 글자가 빠져 있어요. 빠진 글자 ${withJosa(char, "이/가")} ${place}에 있어요.`;
    default: return "";
  }
}

const COMBINE = ["yukhap", "samhap", "banhap", "stemHap"];
const CLASH = ["chung", "stemChung"];
const sameCell = (node: Node, hit: Hit, other: { pillar: string }) => node.pillar === other.pillar && (hit.position === "stem") === (node.position === "stem");
/** 근거 글자가 원국의 다른 글자와 맺은 첫 관계. */
function relationOf(nodes: Node[], relations: Hit[], kinds: string[]): { mine: string; others: string[] } | null {
  for (const hit of relations) {
    if (!kinds.includes(hit.ruleId)) continue;
    const mine = nodes.find((node) => hit.pair?.some((other) => sameCell(node, hit, other)));
    if (mine) return { mine: mine.char, others: (hit.pair || []).filter((other) => other.pillar !== mine.pillar).map((other) => other.char) };
  }
  return null;
}

type Group = { id: string; hits: Hit[]; nodes: Node[] };
/**
 * 대표 신살 순서(이 함수 하나에서만 정한다).
 * 1. 자리: 일주 > 월지 > 나머지. 일주는 나 자신, 월지는 계절과 사회라 성격에 가장 크게 드러난다고 본다.
 * 2. 일주 안에서는 두 글자가 통째로 만든 이름 > 한 글자가 만든 이름 > 다른 기둥과 짝지어 만든 이름. 나만의 근거가 많은 쪽이 앞선다.
 * 3. 근거 글자가 합이나 충을 맺어 움직이는 이름을 앞에 둔다.
 * 4. 남은 동점은 정본 목록의 등급과 순서를 따른다.
 */
export function rankShinsal(groups: Group[], relations: Hit[]): Group[] {
  const catalog = SHINSAL_CATALOG_BY_ID as unknown as Record<string, { tier: number; catalogIndex: number }>;
  const score = ({ id, hits, nodes }: Group) => {
    const onDay = nodes.some((node) => node.pillar === "day");
    const place = onDay ? 0 : nodes.some((node) => node.pillar === "month" && node.position === "branch") ? 1 : 2;
    const whole = !onDay ? 0 : hits.some((hit) => hit.position === "pillar" && hit.pillar === "day") ? 0 : hits[0].pair ? 2 : 1;
    return [place, whole, relationOf(nodes, relations, [...COMBINE, ...CLASH]) ? 0 : 1, catalog[id].tier, catalog[id].catalogIndex];
  };
  return groups.map((group) => ({ group, key: score(group) }))
    .sort((a, b) => a.key.map((value, i) => value - b.key[i]).find((diff) => diff !== 0) || 0)
    .map(({ group }) => group);
}

const HIT_ORDER: Record<string, number> = { day: 0, month: 1, hour: 2, year: 3 };

export function readFreeSajuShinsal(pillars: NatalPillars): ShinsalReadings | null {
  try {
    const result = computeShinsal({ pillars: { ...pillars, hour: pillars.hour || null }, timeUnknown: !pillars.hour }) as unknown as { valid: boolean; hits: Hit[]; relations: Hit[] };
    if (!result?.valid) return null;
    const { hits, relations } = result;
    const elements = countElements(pillars);
    const day = stemElement(pillars.day[0] as HeavenlyStem);
    const month = branchElement(pillars.month[1] as EarthlyBranch);
    const groups = Object.keys(SHINSAL_READING_COPY).flatMap((id) => {
      const own = hits.filter((hit) => hit.ruleId === id && PILLARS.includes(hit.pillar as PillarId))
        .sort((a, b) => HIT_ORDER[a.pillar] - HIT_ORDER[b.pillar]);
      return own.length ? [{ id, hits: own, nodes: own.flatMap(nodesOf) }] : [];
    });

    // 같은 사주 안에서 같은 문장이 되풀이되지 않게, 순위가 앞선 이름부터 한 번씩만 쓴다.
    const used = new Set<string>();
    /** 십성 묶음마다 처음 말한 이름. 뒤의 이름은 같은 설명 대신 이 이름을 가리킨다. */
    const saidBy = new Map<string, string>();
    let seasonSaid = false;
    const once = (key: string) => (used.has(key) ? false : Boolean(used.add(key)));

    const items = rankShinsal(groups, relations).map(({ id, hits: own, nodes }, index): ShinsalReading => {
      const copy = SHINSAL_READING_COPY[id];
      const tone = copy.tone === "move" ? "gift" : copy.tone;
      const top = own[0];
      const topNodes = nodesOf(top);
      const placeKey = (top.pair ? PILLARS.filter((id) => topNodes.some((node) => node.pillar === id)).join("-") : top.pillar) as PlaceKey;
      const modifiers: Modifier[] = [];

      // 십성: 태어난 날에 걸린 이름은 계절(월지)이, 다른 자리의 이름은 그 글자 자신이 방향을 정한다.
      const outside = topNodes.find((node) => node.pillar === "month") || topNodes.find((node) => node.pillar !== "day");
      const seasonal = topNodes.some((node) => node.pillar === "day") && !top.pair;
      const target = seasonal ? month : outside!.position === "stem" ? stemElement(outside!.char as HeavenlyStem) : branchElement(outside!.char as EarthlyBranch);
      const god = groupOf(day, target);
      {
        const yearToo = branchElement(pillars.year[1] as EarthlyBranch) === month;
        const from = seasonal && seasonSaid ? `이 이름도 태어난 달의 ${ELEMENT_KO[target]} 기운을 따라가요.`
          : !seasonal ? `${withJosa(outside!.char, "은/는")} ${word(ELEMENT_KO[target], "이에요/예요")}.`
          : yearToo ? `태어난 달(${pillars.month[1]})과 해(${pillars.year[1]})가 모두 ${word(ELEMENT_KO[target], "이에요/예요")}.`
            : `태어난 달(${pillars.month[1]})이 ${word(ELEMENT_KO[target], "이에요/예요")}.`;
        const meaning = seasonal && seasonSaid ? "" : saidBy.has(god) ? `나에게는 ${word(TEN_GOD_MEANING[god], "을/를")} 뜻하는 ${god}이에요.`
          : `${ELEMENT_KO[day]}에게 ${word(ELEMENT_KO[target], "은/는")} ${word(TEN_GOD_MEANING[god], "을/를")} 뜻하는 ${god}이에요.`;
        const line = TEN_GOD_LINES[god][tone];
        const effect = once(`${god}:${tone}`) ? line.text : `그래서 앞의 ${word(saidBy.get(god) || "", "과/와")} 같은 쪽으로 움직여요.`;
        if (!saidBy.has(god)) saidBy.set(god, top.name);
        if (seasonal) seasonSaid = true;
        modifiers.push({ when: "tenGod", value: god, effect: line.effect, text: [from, meaning, effect].filter(Boolean).join(" ") });
      }

      // 합·충·형·공망 가운데 이 근거 글자에 걸린 것 하나.
      const relationKinds = [["chung", CLASH, "clash"], ["combine", COMBINE, "combine"], ["hyeong", ["hyeong"], "clash"]] as const;
      const related = relationKinds.map(([key, kinds, when]) => ({ key, when, found: relationOf(topNodes, relations, [...kinds]) }))
        .find(({ key, found }) => found && once(`${key}:${tone}`));
      if (related?.found) {
        const { mine, others } = related.found;
        const other = others.map(say).join(", ");
        const intro = related.key === "chung" ? `${withJosa(mine, "과/와")} ${josaAfter(other, "이/가")} 서로 부딪쳐요(충).`
          : related.key === "combine" ? `${withJosa(mine, "이/가")} ${josaAfter(other, "과/와")} 짝을 이뤄요(합).`
            : `${withJosa(mine, "과/와")} ${josaAfter(other, "은/는")} 서로 조이는 사이예요(형).`;
        const line = RELATION_LINES[related.key][tone];
        modifiers.push({ when: related.when, value: `${mine}${others.join("")}`, effect: line.effect, text: `${intro} ${line.text}` });
      } else if (id !== "gongmang") {
        const empty = topNodes.find((node) => node.position === "branch" && hits.some((hit) => hit.ruleId === "gongmang" && hit.pillar === node.pillar));
        if (empty && once(`void:${tone}`)) {
          const line = RELATION_LINES.void[tone];
          modifiers.push({ when: "void", value: empty.char, effect: line.effect, text: `${withJosa(empty.char, "은/는")} 비어 있는 자리(공망)에 놓였어요. ${line.text}` });
        }
      }

      // 많고 적은 오행은 사주 전체 이야기라 대표 이름에서 한 번만 말한다. 없는 기운이 여럿이면 계절을 눌러 주는 기운을 먼저 본다.
      if (index === 0) {
        const missing = ELEMENTS.filter((key) => !elements[key]);
        const control = ELEMENTS[(ELEMENTS.indexOf(month) + 3) % 5];
        const lack = missing.includes(control) ? control : missing[0];
        const excess = ELEMENTS.find((key) => elements[key] >= (pillars.hour ? 4 : 3));
        if (lack) modifiers.push({ when: "lack", value: lack, effect: "stronger", text: `대신 ${pillars.hour ? "" : "지금 보이는 여섯 글자에는 "}${ELEMENT_LACK[lack]}` });
        else if (excess) modifiers.push({ when: "excess", value: excess, effect: "stronger", text: `게다가 ${ELEMENT_EXCESS[excess]}` });
      }

      const matchedWith = (node: Node) => top.basisChar || nodes.find((other) => other !== node && (top.pair || other.pillar === node.pillar))?.char || node.char;
      const basisPillar = ({ dayStem: "day:stem", monthBranch: "month:branch" } as Record<string, string>)[top.basisKey];
      const cells = [...new Set([...nodes.map((node) => `${node.pillar}:${node.position}`), ...(basisPillar ? [basisPillar] : []), ...(top.basisKey === "dayPillar" ? ["day:stem", "day:branch"] : [])])];
      const where = PILLARS.flatMap((pillar) => {
        const chars = [...new Map(nodes.filter((node) => node.pillar === pillar).map((node) => [node.position, node.char])).values()].join("");
        return chars ? [`${PILLAR_KO[pillar]} ${say(chars)}`] : [];
      }).join(" · ");
      return {
        id, name: top.name, tone: copy.tone, oneLiner: copy.oneLiner,
        basis: nodes.map((node) => ({ ...node, matchedWith: matchedWith(node) })), cells, where,
        why: whyOf(own, pillars), pillarMeaning: copy.place[placeKey] || "", modifiers, useIt: copy.useIt, watchOut: copy.watchOut,
      };
    });

    const twelve = (basisKey: string) => PILLARS.flatMap((pillar) => {
      const hit = hits.find((item) => TWELVE_COPY[item.ruleId] && item.basisKey === basisKey && item.pillar === pillar);
      return hit ? [{ pillar, place: `${PILLAR_KO[pillar]} ${say(hit.char)}`, name: hit.name, meaning: TWELVE_COPY[hit.ruleId] }] : [];
    });
    return { items, twelve: { year: twelve("yearBranch"), day: twelve("dayBranch") } };
  } catch {
    return null;
  }
}

const josaAfter = (text: string, pair: string) => `${text}${josa(text, pair)}`;
