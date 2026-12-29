import { jest } from "@jest/globals";

let buildTodayFortunes;
beforeAll(async () => {
  const astronomy = await import("../../worker/lib/sukuyo-astronomy.js");
  const cms = await import("../../worker/lib/cms-records.js");
  jest.unstable_mockModule("../../worker/lib/sukuyo-astronomy.js", () => ({
    ...astronomy,
    calculateSukuyoForMoment: async () => { throw new Error("ASTRONOMY_UNAVAILABLE"); },
  }));
  jest.unstable_mockModule("../../worker/lib/cms-records.js", () => ({ ...cms, primeCmsRecords: async () => {} }));
  ({ buildTodayFortunes } = await import("../../worker/routes/fortune-today.js"));
});

test("missing natal lunar longitude does not erase the independent day pillar or numerology", async () => {
  const input = {
    year: 2000, month: 1, day: 1, hour: 23, minute: 25, timeUnknown: false, birthDate: "2000-01-01",
    birthTime: "23:25", calendarType: "solar", gender: "male",
  };
  const cards = await buildTodayFortunes({}, input, { year: 2026, month: 12, day: 29 }, {
    wantDetail: true, sajuBirthPlace: { longitude: 129.0756, timezone: "Asia/Seoul" },
  });
  expect(cards.saju.anchor).toContain("정축");
  expect(cards.saju.detail).toContain("기(己)");
  expect(cards.number.personalized).toBe(true);
  expect(cards.sukuyo).toBeNull();
  expect(cards.vedic).toBeNull();
});
