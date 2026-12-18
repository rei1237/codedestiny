/** @jest-environment node */
// 3-3b(2026-12-19): 나크샤트라 궁합·VVIP 통합서 4판의 "타고난 결". 옛 판은 글자까지 그대로인지, 4판은 성향이 먼저인지 본다.
import { jest } from "@jest/globals";
import { withSettle } from "../fixtures/per-use-settle-mock.mjs";

// 1990-05-17 09:30 서울(스위스 항성 황경, 라히리). 생시를 아는 차트.
const PLANETS = { Sun: 32.13623910045936, Moon: 292.53476430260866, Mercury: 14.191114217946904, Venus: 350.8290065154439, Mars: 325.73704004729916, Jupiter: 76.10501618976411, Saturn: 271.495987880372, Rahu: 286.5228249497063, Ketu: 106.52282494970632 };
const CHART = { planets: PLANETS, ascendantSidereal: 100.2 };
const NOW = new Date("2026-12-20T03:00:00Z");
const swiss = jest.fn();
const edition = { value: 1 };
let premium, nakshatra, temperament, codex, copy, derived;

beforeAll(async () => {
  const db = await import("../../worker/lib/db.js");
  jest.unstable_mockModule("../../worker/lib/auth.js", () => ({ getOptionalUserFromRequest: jest.fn(), requireAuth: async () => ({ userId: "507f1f77bcf86cd799439011" }), isAuthDbInfraError: () => false }));
  jest.unstable_mockModule("../../worker/lib/db.js", () => ({ ...db, connectDb: jest.fn(), withMongoRetry: async (_env, callback) => callback() }));
  jest.unstable_mockModule("../../worker/lib/swiss-ephemeris.js", () => ({ getSwissVedicPlanets: swiss, getSwissMoonLongitudes: jest.fn(async (_env, moments) => moments.map(() => 100)) }));
  jest.unstable_mockModule("../../worker/lib/nakshatra-paid-access.js", () => withSettle({ verifyPerUsePayment: async () => ({ proven: true, source: "test" }), logPerUsePaymentProof: () => {} }));
  const real = await import("../../worker/lib/reading-edition.js");
  jest.unstable_mockModule("../../worker/lib/reading-edition.js", () => ({ ...real, resolveReadingEdition: async () => edition.value }));
  premium = await import("../../worker/routes/nakshatra-premium.js");
  nakshatra = await import("../../worker/routes/nakshatra.js");
  temperament = await import("../../worker/lib/nakshatra-temperament.js");
  codex = await import("../../worker/lib/nakshatra-vvip-codex.js");
  copy = await import("../../worker/lib/reading-edition-copy.js");
  derived = await import("../../worker/lib/vedic-derived-calculations.js");
});
beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask"] });
  swiss.mockReset().mockResolvedValue(CHART);
  jest.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

const BIRTH = { year: 1990, month: 5, day: 17, hour: 9, minute: 30, timezone: 9, lat: 37.5665, lon: 126.978, gender: "female" };
const vvip = async (body = {}) => {
  const response = await premium.handleNakshatraPremiumRoutes(new Request("https://example.test/api/nakshatra-premium/vvip-codex", {
    method: "POST", body: JSON.stringify({ ...BIRTH, requestId: "nakshatra-vvip-codex:1-abc", ...body }), headers: { "content-type": "application/json" },
  }), {});
  expect(response.status).toBe(200);
  return (await response.json()).report;
};

test("trait profile puts the moon nakshatra first and drops it when an unknown birth time lets the moon cross", () => {
  const known = temperament.nakshatraTraitProfile(CHART);
  const { index, pada } = derived.nakshatraInfo(PLANETS.Moon);
  expect(known.headline.key).toBe(`nakshatra:${index}/${pada}`);
  expect(known.headline.evidence).toContain("낙샤트라");
  // 그날 달이 낙샤트라 경계를 넘는다(0시와 23시 59분이 다른 칸).
  const unknown = temperament.nakshatraTraitProfile(CHART, { timeUnknown: true, moonRange: [index * 360 / 27 + 13.2, index * 360 / 27 + 14] });
  expect(unknown.headline.key.startsWith("nakshatra:")).toBe(false);
  expect(unknown.timeUnknown).toBe(true);
  // 그날 내내 같은 낙샤트라면 파다 없이 낙샤트라가 앞에 선다.
  const settled = temperament.nakshatraTraitProfile(CHART, { timeUnknown: true, moonRange: [index * 360 / 27 + 1, index * 360 / 27 + 12] });
  expect(settled.headline.key).toBe(`nakshatra:${index}`);
  expect(temperament.nakshatraTraitProfile({ planets: { Moon: 120 } })).toBeNull();
  expect(temperament.nakshatraTraitProfile(null)).toBeNull();
});

test("pair temperaments: one paragraph each, one box when both share the headline, null when either is missing", () => {
  const a = temperament.nakshatraTraitProfile(CHART);
  const b = temperament.nakshatraTraitProfile({ ...CHART, planets: { ...PLANETS, Moon: 40.5, Sun: 200.3 } });
  const pair = temperament.nakshatraPairTemperaments(a, b);
  expect(pair.people.map((row) => row.who)).toEqual(["a", "b"]);
  expect(pair.people.every((row) => row.paragraphs.length === 1 && row.paragraphs[0].length > 80)).toBe(true);
  expect(pair.people[0].label).not.toBe(pair.people[1].label);
  const same = temperament.nakshatraPairTemperaments(a, temperament.nakshatraTraitProfile(CHART));
  expect(same.same).toBe(true);
  expect(same.people.map((row) => row.who)).toEqual(["both"]);
  expect(temperament.nakshatraPairTemperaments(a, null)).toBeNull();
  const text = JSON.stringify(pair);
  expect(text).not.toMatch(/undefined|NaN|\d+자/);
});

test("VVIP editions 1-3 are the edition copy of the unchanged five chapters; edition 4 opens chapter 1 with the temperament", async () => {
  const moonLon = PLANETS.Moon;
  const nak = derived.nakshatraInfo(moonLon);
  const birthUtc = new Date(Date.UTC(1990, 4, 17, 0, 30));
  const base = (rule) => codex.buildNakshatraVvipCodex({
    nak, sukuyo: premium.__nakshatraPremiumTestUtils.sukuyoFromSolarDate(1990, 5, 17, moonLon, rule, BIRTH), pada: nak.pada,
    dasha: derived.buildVimshottariDasha(moonLon, birthUtc, new Date()), majorLuck: null, birthUtc, now: new Date(), timeUnknown: false,
  });
  for (const value of [1, 2, 3]) {
    edition.value = value;
    const got = await vvip({ gender: "" });
    const want = copy.readingInEdition("nakshatra-vvip-codex", base(null), value);
    expect(JSON.stringify(got) === JSON.stringify(JSON.parse(JSON.stringify(want)))).toBe(true);
    expect(got.chapters[0].paragraphs.length).toBeGreaterThan(2);
  }
  edition.value = 4;
  const four = await vvip({ gender: "" });
  const three = copy.readingInEdition("nakshatra-vvip-codex", base(null), 4);
  expect(four.chapters).toHaveLength(5);
  expect(four.meta.chapterCount).toBe(5);
  expect(four.chapters[0].title).toBe("제1장 · 타고난 결과 명식 총람");
  expect(four.toc[0].title).toBe("제1장 · 타고난 결과 명식 총람");
  expect(four.chapters[0].paragraphs).toBeUndefined();
  const [lead, natal] = four.chapters[0].sections;
  expect(lead.id).toBe("temperament");
  expect(lead.paragraphs[0].length).toBeGreaterThan(80);
  expect(lead.paragraphs.join(" ")).toContain("근거: 달 ");
  // 옛 명식 총람은 두 번째 절로 글자까지 그대로, 뒤의 네 장도 그대로다.
  expect(natal.paragraphs).toEqual(three.chapters[0].paragraphs);
  expect(JSON.stringify(four.chapters.slice(1)) === JSON.stringify(three.chapters.slice(1))).toBe(true);
  expect(four.charCount).toBeGreaterThan(three.charCount);
  expect(JSON.stringify(four)).not.toMatch(/undefined|NaN/);
});

test("VVIP edition 4 without a usable chart keeps the old five chapters", async () => {
  edition.value = 4;
  swiss.mockResolvedValue({ planets: { Moon: PLANETS.Moon } });
  const report = await vvip({ gender: "" });
  expect(report.chapters[0].title).toBe("제1장 · 명식 총람");
  expect(report.chapters[0].sections).toBeUndefined();
});

test("VVIP edition 4 with an unknown birth time reads the day's moon range and skips hour-bound facts", async () => {
  edition.value = 4;
  swiss.mockImplementation(async (_env, input) => ({ ...CHART, planets: { ...PLANETS, Moon: PLANETS.Moon + (input.hour - 12) * 0.55 } }));
  const report = await vvip({ timeUnknown: true, gender: "" });
  expect(swiss).toHaveBeenCalledTimes(3);
  const lead = report.chapters[0].sections[0];
  expect(lead.paragraphs.join(" ")).toContain("태어난 시각을 몰라");
  expect(lead.paragraphs.join(" ")).not.toMatch(/파다\(|라그나 /);
});

test("nakshatra compat: edition 4 puts both temperaments first, edition 3 is the same result without them", async () => {
  const body = { a: BIRTH, b: { ...BIRTH, year: 1992, month: 2, day: 3 } };
  swiss.mockImplementation(async (_env, input) => ({ ...CHART, planets: { ...PLANETS, Moon: input.year === 1992 ? 40.5 : PLANETS.Moon, Sun: input.year === 1992 ? 290.1 : PLANETS.Sun } }));
  const four = await (await nakshatra.resolveCompat({}, body, { edition: 4 })).json();
  const three = await (await nakshatra.resolveCompat({}, body, { edition: 3 })).json();
  expect(three.temperaments).toBeUndefined();
  const { temperaments, ...rest } = four;
  expect(JSON.stringify(rest) === JSON.stringify(three)).toBe(true);
  expect(temperaments.people.map((row) => row.who)).toEqual(["a", "b"]);
  expect(temperaments.people[0].evidence).toMatch(/^달 .+ 낙샤트라/);
  // 결제와 묶이지 않은 새 계산은 가장 새 판이다.
  const free = await (await nakshatra.resolveCompat({}, body, {})).json();
  expect(free.temperaments).toEqual(temperaments);
});
