// 컨셉 상담 자미두수 근거 — 부부궁·재백궁(기본), 교우궁·천이궁(사람), 전택궁·복덕궁(집), 명궁·관록궁(일)과 그 궁의 별.
// 정의서: docs/plans/concept-consult/03-products/money-bowl.md 2절, marriage-secret.md 2절, noble-and-foe.md 2절.
// 명반은 태어난 시간이 있어야 선다. 시간을 모르면 근거를 내지 않고 unknown 에 birthTime 만 적는다(짐작으로 채우지 않는다).
// 🔴 주성이 없는 궁은 "빈 궁"이라고만 적고 맞은편 궁의 주성을 사실로 붙인다. 어떻게 풀지는 여기서 정하지 않는다.
import { buildZiweiAdapter } from "../../guardian-fortune/adapters/ziwei.js";

export const CONCEPT_ZIWEI_FIELDS = Object.freeze(["ziweiSpousePalace", "ziweiSpouseStars", "ziweiWealthPalace", "ziweiWealthStars"]);
export const CONCEPT_ZIWEI_PEOPLE_FIELDS = Object.freeze(["ziweiFriendsPalace", "ziweiFriendsStars", "ziweiTravelPalace", "ziweiTravelStars"]);

// 궁 이름은 엔진(ziwei-ai-chart.js)이 쓰는 12궁 이름과 글자까지 같아야 한다.
const TARGETS = Object.freeze([
  { palace: "부부궁", key: "spouse", palaceId: "ziweiSpousePalace", starsId: "ziweiSpouseStars", about: "배우자와 결혼 생활을 보는 자리" },
  { palace: "재백궁", key: "wealth", palaceId: "ziweiWealthPalace", starsId: "ziweiWealthStars", about: "돈을 벌고 쓰는 방식을 보는 자리" },
]);
// 엔진은 옛 이름 노복궁을 쓴다. 고객에게는 요즘 이름인 교우궁으로 보인다.
export const ZIWEI_PEOPLE_TARGETS = Object.freeze([
  { palace: "노복궁", title: "교우궁", key: "friends", palaceId: "ziweiFriendsPalace", starsId: "ziweiFriendsStars", about: "친구와 동료를 보는 자리" },
  { palace: "천이궁", key: "travel", palaceId: "ziweiTravelPalace", starsId: "ziweiTravelStars", about: "집 밖에서의 활동과 만나는 사람을 보는 자리" },
]);

export const ZIWEI_HOME_TARGETS = Object.freeze([
  { palace: "전택궁", key: "home", palaceId: "ziweiHomePalace", starsId: "ziweiHomeStars", about: "집과 생활의 기반을 살피는 자리" },
  { palace: "복덕궁", key: "rest", palaceId: "ziweiRestPalace", starsId: "ziweiRestStars", about: "어떻게 쉬어야 마음이 편안해지는지 살피는 자리" },
]);
export const CONCEPT_ZIWEI_HOME_FIELDS = Object.freeze(ZIWEI_HOME_TARGETS.flatMap(({ palaceId, starsId }) => [palaceId, starsId]));

// 성공으로 가는 길(success-path)이 쓰는 두 궁. 재백궁은 기본 추출기가 이미 낸다.
export const ZIWEI_CAREER_TARGETS = Object.freeze([
  { palace: "명궁", key: "self", palaceId: "ziweiSelfPalace", starsId: "ziweiSelfStars", about: "타고난 기질과 삶의 중심을 보는 자리" },
  { palace: "관록궁", key: "career", palaceId: "ziweiCareerPalace", starsId: "ziweiCareerStars", about: "일하는 방식과 맡는 역할을 보는 자리" },
]);
export const CONCEPT_ZIWEI_CAREER_FIELDS = Object.freeze(ZIWEI_CAREER_TARGETS.flatMap(({ palaceId, starsId }) => [palaceId, starsId]));

// 네 궁을 함께 보는 근거(삼방사정). 궁 하나의 별만으로 단정하지 않도록 맞은편 궁과 도와주는 두 궁의 주성을 따로 낸다.
export const ZIWEI_TRIAD_TARGETS = Object.freeze([
  { palace: "부부궁", id: "ziweiSpouseTriad", key: "spouse" },
  { palace: "재백궁", id: "ziweiWealthTriad", key: "wealth" },
  { palace: "노복궁", id: "ziweiFriendsTriad", key: "friends" },
  { palace: "관록궁", id: "ziweiCareerTriad", key: "career" },
]);
export const CONCEPT_ZIWEI_TRIAD_FIELDS = Object.freeze(ZIWEI_TRIAD_TARGETS.map(({ id }) => id));
const PALACE_TITLES = Object.freeze({ 노복궁: "교우궁" });
const titleOf = (name) => PALACE_TITLES[name] || name;

const list = (value) => (Array.isArray(value) ? value.map((item) => String(item || "").trim()).filter(Boolean) : []);

/**
 * 명반 원자료를 부른다(기존 자미두수 어댑터 그대로). 태어난 시간이 없으면 부르지 않고 null 을 돌려준다.
 * 기준일이 없으면 실패한다 — 어댑터가 기준 연도를 targetDate 에서만 읽게 하려는 것이다(현재 시각을 쓰지 않는다).
 * @param {{ birthDate: string, birthTime?: string, hasBirthTime?: boolean, calendarType?: string, isLeapMonth?: boolean, gender?: string, birthPlace?: unknown, targetDate: string }} input
 * @param {object} [options] 어댑터 옵션(calculator·calendarAuthorityV2·authorityFlags)을 그대로 넘긴다.
 * @returns {Promise<object|null>}
 */
export async function loadZiweiChart(input, options = {}) {
  if (!input?.hasBirthTime) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.targetDate || ""))) {
    throw Object.assign(new Error("concept-evidence: 자미두수 명반에 쓸 기준일이 없다"), { code: "CONCEPT_EVIDENCE_INVALID" });
  }
  const result = await buildZiweiAdapter(input, { ...options, captureEngineFacts: true });
  return result?.sourceFacts || null;
}

/**
 * 명반에서 고른 궁(기본은 부부궁·재백궁)의 근거를 낸다. 순수 함수다.
 * @param {{ chart?: object|null, timeKnown?: boolean, targets?: ReadonlyArray<object> }} args chart 는 loadZiweiChart 의 결과.
 * @returns {{ facts: object[], timing: object[], unknown: string[] }}
 */
export function buildZiweiEvidence({ chart, timeKnown = true, targets = TARGETS } = {}) {
  if (!timeKnown || chart?.uncertainty?.birthTimeUnknown === true) return { facts: [], timing: [], unknown: ["birthTime"] };
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const showBrightness = chart?.uncertainty?.brightnessUnavailable !== true;
  const byName = (name) => palaces.find((palace) => palace?.name === name) || null;
  const stars = (palace, key) => list(palace?.[key]).map((name) => {
    const brightness = showBrightness ? String(palace?.brightness?.[name] || "").trim() : "";
    return { name, ...(brightness ? { brightness } : {}) };
  });
  const starText = (rows) => rows.map((row) => (row.brightness ? `${row.name}(${row.brightness})` : row.name)).join(", ");
  // "화기:천동" → { kind: "화기", star: "천동" }
  const transforms = (value) => list(value).map((item) => item.split(":")).filter((pair) => pair.length === 2 && pair[0] && pair[1])
    .map(([kind, star]) => ({ kind, star }));
  const transformText = (rows) => rows.map((row) => `${row.star} ${row.kind}`).join(", ");

  const facts = [];
  for (const target of targets) {
    const title = target.title || target.palace;
    const palace = byName(target.palace);
    if (!palace) continue;
    const frame = chart?.sanFangSiZheng?.byPalace?.[target.palace];
    // 맞은편 궁: 엔진이 준 삼방사정을 먼저 쓰고, 없으면 지지 자리로 찾는다(여섯 칸 건너).
    const opposite = byName(frame?.opposite)
      || (Number.isInteger(palace.branchIndex) ? palaces.find((row) => row?.branchIndex === (palace.branchIndex + 6) % 12) : null) || null;
    const triad = list(frame?.palaceNames).filter((name) => name !== target.palace);
    const main = stars(palace, "mainStars");
    const assistant = stars(palace, "assistantStars");
    const malefic = stars(palace, "maleficStars");
    const natal = transforms(palace.transformations);
    const self = transforms(palace.selfTransformations);
    const oppositeMain = opposite ? stars(opposite, "mainStars") : [];
    const seat = `${String(palace.stem || "").trim()}${String(palace.earthlyBranch || "").trim()}`;
    const empty = main.length === 0;
    const borrowed = empty && opposite && oppositeMain.length ? `맞은편 ${opposite.name}의 주성은 ${starText(oppositeMain)}입니다.` : "";

    facts.push({
      id: target.palaceId, label: `자미두수 ${title}`,
      value: `${seat ? `${seat} 자리 · ` : ""}${empty ? "주성 없음(빈 궁)" : `주성 ${starText(main)}`}`,
      plain: `${title}은 ${target.about}입니다. ${empty ? `이 궁에는 주성이 없습니다. ${borrowed}` : `이 궁의 주성은 ${starText(main)}입니다.`}`.trim(),
      source: `ziwei.palaces.${target.key}`,
      detail: {
        palace: title, stem: String(palace.stem || ""), branch: String(palace.earthlyBranch || ""), empty,
        ...(opposite ? { opposite: opposite.name } : {}), ...(triad.length ? { triad } : {}),
      },
    });
    facts.push({
      id: target.starsId, label: `${title}의 별`,
      value: [
        empty ? "주성 없음" : `주성 ${starText(main)}`,
        assistant.length ? `보좌성 ${starText(assistant)}` : "",
        malefic.length ? `살성 ${starText(malefic)}` : "",
        natal.length ? `사화 ${transformText(natal)}` : "",
      ].filter(Boolean).join(" · "),
      plain: `${title}에 든 별입니다. 괄호 안은 별의 밝기(묘·왕·득·리·평·불·함 순으로 힘이 약해집니다)입니다.${borrowed ? ` ${borrowed}` : ""}`,
      source: `ziwei.palaces.${target.key}.stars`,
      detail: {
        main, assistant, malefic, transformations: natal, selfTransformations: self,
        ...(opposite ? { opposite: { palace: opposite.name, main: oppositeMain } } : {}),
      },
    });
  }
  return { facts, timing: [], unknown: [] };
}

/**
 * 고른 궁의 맞은편 궁과 삼합 두 궁에 든 주성을 한 근거로 낸다. 순수 함수다.
 * 엔진이 준 삼방사정(sanFangSiZheng)만 읽는다. 세 궁을 모두 찾지 못하면 그 근거를 내지 않는다.
 * @param {{ chart?: object|null, timeKnown?: boolean, targets?: ReadonlyArray<object> }} args
 * @returns {{ facts: object[], timing: object[], unknown: string[] }}
 */
export function buildZiweiTriadEvidence({ chart, timeKnown = true, targets = ZIWEI_TRIAD_TARGETS } = {}) {
  if (!timeKnown || chart?.uncertainty?.birthTimeUnknown === true) return { facts: [], timing: [], unknown: ["birthTime"] };
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const showBrightness = chart?.uncertainty?.brightnessUnavailable !== true;
  const facts = [];
  for (const target of targets) {
    const frame = chart?.sanFangSiZheng?.byPalace?.[target.palace];
    const names = list(frame?.palaceNames).filter((name) => name !== target.palace);
    const rows = names.map((name) => palaces.find((palace) => palace?.name === name)).filter(Boolean).map((palace) => ({
      palace: titleOf(palace.name), role: palace.name === frame.opposite ? "맞은편" : "돕는 자리",
      main: list(palace.mainStars).map((name) => {
        const brightness = showBrightness ? String(palace.brightness?.[name] || "").trim() : "";
        return { name, ...(brightness ? { brightness } : {}) };
      }),
    }));
    if (rows.length !== 3 || !rows.some((row) => row.role === "맞은편")) continue;
    const title = titleOf(target.palace);
    const text = (row) => row.main.map((star) => (star.brightness ? `${star.name}(${star.brightness})` : star.name)).join(", ") || "주성 없음";
    facts.push({
      id: target.id, label: `${title}을 둘러싼 세 궁`,
      value: rows.map((row) => `${row.role} ${row.palace} ${text(row)}`).join(" · "),
      plain: `${title}만 따로 떼어 보지 않고 맞은편 궁과 돕는 두 궁을 함께 봅니다. 맞은편은 겉으로 드러나는 모습, 돕는 자리는 그 일을 밀어 주거나 흔드는 사정입니다.`,
      source: `ziwei.palaces.${target.key}.triad`,
      detail: { palace: title, rows },
    });
  }
  return { facts, timing: [], unknown: [] };
}
