/** @jest-environment node */
import { jest } from "@jest/globals";

// 태어난 시각을 모르는 점성 상담 2종(별자리 상담·질문 상담)의 계산 근거.
// 기준: 1990-10-14 서울. 태양 200.51도(천칭), 달은 정오 147.63도(사자)에서 16:20 무렵 150도(처녀)로 넘어간다(JPL Horizons).
const swiss = jest.fn();
const node = (longitude, house) => ({ longitude, sign: Math.floor(longitude / 30), degree: longitude % 30, house, retrograde: false });
const chartAt = ({ hour, minute }) => {
  const hours = hour + minute / 60 - 12;
  return {
    planets: {
      Sun: node(200.51 + hours / 24, 10), Moon: node(147.63 + hours * 0.5475, 8), Mercury: node(194.72, 9), Venus: node(195.75, 10), Mars: node(74.24, 6),
      Jupiter: node(130.23, 8), Saturn: node(289.06, 1), Uranus: node(275.97, 1), Neptune: node(281.91, 1), Pluto: node(226.64, 11),
    },
    northNode: node(304.32, 2), southNode: node(124.32, 8), ascendant: node(265.39, 1), midheaven: node(195.62, 10),
    houseCusps: Array.from({ length: 12 }, (_, index) => (265.39 + index * 30) % 360), houseSystem: "placidus",
    aspects: [{ p1: "Sun", p2: "Moon", type: "sextile", orb: 7.12 }, { p1: "Sun", p2: "Saturn", type: "square", orb: 1.45 }],
    source: "swiss-wasm-local", engineQuality: "swiss",
  };
};
const TIME_WORDS = /하우스|상승|ASC|MC|\d+H\b|null|undefined|NaN/;

let astrology, enrich, buildPrompt;
beforeAll(async () => {
  const actual = await import("../../worker/lib/swiss-ephemeris.js");
  jest.unstable_mockModule("../../worker/lib/swiss-ephemeris.js", () => ({ ...actual, getSwissWesternChart: swiss }));
  const route = await import("../../worker/routes/astrology-ai.js");
  astrology = Object.values(route).find((value) => value?.calculateAstrologyChart);
  ({ enrichAstrologyPromptResultWithSwiss: enrich } = await import("../../worker/routes/fortune.js"));
  ({ buildAstrologyAIPromptWithDomain: buildPrompt } = await import("../../worker/lib/astrology-ai-prompt.js"));
});
beforeEach(() => swiss.mockReset().mockImplementation(async (_env, input) => chartAt(input)));

const consultation = (known) => astrology.normalizeInput({
  gender: "female", birthDate: "1990-10-14", birthTime: known ? "12:00" : "", birthTimeUnknown: !known, topic: "타고난 성향",
  birthPlace: { city: "서울", country: "대한민국", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" },
});

test("the star consultation keeps only what that whole day settles", async () => {
  const chart = await astrology.calculateAstrologyChart({}, consultation(false), "https://x.test");
  expect(chart.sun).toMatchObject({ signKo: "천칭자리" });
  expect(chart.moon.signKo).toBe("사자자리에서 처녀자리로 건너가는 날");
  expect(JSON.stringify(chart)).not.toMatch(/"house":|"degree":27\.63/);
  expect(chart.majorAspects).toEqual([{ planetA: "Sun", aspect: "square", planetB: "Saturn", orb: 1.45 }]);
  expect(chart.stelliums).toEqual([{ sign: "Libra", planets: ["Sun", "Mercury", "Venus"] }, { sign: "Capricorn", planets: ["Saturn", "Uranus", "Neptune"] }]);
  const basis = astrology.buildAstrologyAnalysisBasis(chart);
  expect(JSON.stringify(basis.groups.filter((group) => ["personal", "social"].includes(group.key)).flatMap((group) => group.items))).not.toMatch(TIME_WORDS);
});

test("a known birth time still reads the moon's degree and every house", async () => {
  const chart = await astrology.calculateAstrologyChart({}, consultation(true), "https://x.test", { skipTransits: true });
  expect(chart.moon).toMatchObject({ signKo: "사자자리", house: 8 });
  expect(chart.houses).toHaveLength(12);
  expect(swiss).toHaveBeenCalledTimes(1);
});

const asked = (timeKnown) => ({
  birth: { year: 1990, month: 10, day: 14, hour: 12, minute: 0, ...(timeKnown === undefined ? {} : { timeKnown }), timezone: "UTC+9", latitude: 37.5665, longitude: 126.978 },
  coreSigns: { sun: "천칭자리", moon: "사자자리", asc: "사수자리", mc: "천칭자리", desc: "쌍둥이자리" },
  elements: { dominant: "air", weakest: "water", counts: { fire: 3, earth: 1, air: 5, water: 0 } },
  focus: { topHouse: "8H", topHouseTopic: "공유 자원", focusCount: 3 },
  timelord: { firdaria: { main: "태양", sub: "금성", yearsLeft: 3 }, profection: { house: "1H", sign: "사수자리", ruler: "목성", theme: "시작" } },
  placements: [{ planet: "", sign: "", house: "-", degree: "147.63°" }], majorAspects: [{ pair: "태양 - 달 : 육합", aspect: "-", orb: "7.12°" }],
});

test("the question consultation drops the hour-bound facts before they reach the prompt", async () => {
  const result = await enrich(asked(false), {}, "https://x.test");
  expect(result.coreSigns).toEqual({ sun: "천칭자리", moon: "사자자리에서 처녀자리로 건너가는 날" });
  expect(JSON.stringify(result)).not.toMatch(/"(asc|mc|desc|house|topHouse|firdaria|profection|hour)":/);
  expect(JSON.stringify(result.majorAspects)).not.toContain("달");
  // 태양·수성·금성 천칭(공기), 화성 쌍둥이(공기), 목성 사자(불), 토성 염소(흙). 달은 정해지지 않아 세지 않는다.
  expect(result.elements.counts).toEqual({ fire: 1, earth: 1, air: 4, water: 0 });
  const { prompt } = buildPrompt({ question: "이직을 할지 지금 자리에 남을지 고민이에요", astrologyResult: result, domain: "career" });
  expect(prompt).toContain("출생시각을 모르는 상담");
  const data = prompt.slice(prompt.indexOf("[분석 데이터(JSON)]"), prompt.indexOf("[답변 형식]"));
  expect(data).not.toMatch(TIME_WORDS);
});

test("a request from before the mark keeps the chart it was paid with", async () => {
  const result = await enrich(asked(undefined), {}, "https://x.test");
  expect(result).toMatchObject({ coreSigns: asked().coreSigns, focus: asked().focus, timelord: asked().timelord, elements: asked().elements });
});

test("an unreachable ephemeris never blocks the consultation", async () => {
  swiss.mockRejectedValue(new Error("wasm unavailable"));
  const result = await enrich(asked(false), {}, "https://x.test");
  expect(result.coreSigns).toEqual({ sun: "천칭자리", moon: "" });
  expect(buildPrompt({ question: "이직을 할지 지금 자리에 남을지 고민이에요", astrologyResult: result }).prompt.length).toBeGreaterThan(1700);
});
