/** @jest-environment node */

const moment = { year: 2000, month: 1, day: 1, hour: 12, minute: 0, timezone: 0, lat: 0, lon: 0 };
const external = {
  VEDIC_API_BASE_URL: "https://ephemeris.invalid", VEDIC_API_KEY: "fixture",
  SWISS_API_BASE_URL: "https://ephemeris.invalid", SWISS_API_KEY: "fixture",
};
const westernPlanets = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const western = () => ({
  planets: Object.fromEntries(westernPlanets.map((name, index) => [name, index * 24])),
  houseCusps: Array.from({ length: 12 }, (_, i) => i * 30),
  ascendant: 0, midheaven: 270,
});
const vedic = () => ({
  planets: { Sun: "0", Moon: 39.99999, Mercury: 3, Venus: 4, Mars: 5, Jupiter: 6, Saturn: 7, Rahu: 90, Ketu: 270 },
  ayanamsa: 24, ascendantSidereal: null,
});
const respond = (data) => jest.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, status: 200, json: async () => data });
let swiss, calculateVedicAiChart;
beforeAll(async () => {
  swiss = await import("../../worker/lib/swiss-ephemeris.js");
  ({ calculateVedicAiChart } = await import("../../worker/lib/vedic-ai-chart.js"));
});
afterEach(() => jest.restoreAllMocks());

test.each([null, "", "  ", false, []])("rejects missing longitude %p instead of creating a planet at zero", async (missing) => {
  const data = vedic();
  data.planets.Moon = missing;
  respond(data);
  await expect(swiss.getSwissVedicPlanets(external, moment)).rejects.toMatchObject({ status: 503 });
});

test("Western chart preserves a real zero, infers missing house from cusps and requires every body and cusp", async () => {
  const data = western();
  data.planets.Venus = { longitude: "75", house: null };
  respond(data);
  const chart = await swiss.getSwissWesternChart(external, moment);
  expect(chart.planets.Sun).toMatchObject({ longitude: 0, house: 1 });
  expect(chart.planets.Venus).toMatchObject({ longitude: 75, house: 3 });
  data.houseCusps[3] = "";
  await expect(swiss.getSwissWesternChart(external, moment)).rejects.toMatchObject({ status: 503 });
  data.houseCusps[3] = 90;
  delete data.planets.Sun;
  await expect(swiss.getSwissWesternChart(external, moment)).rejects.toMatchObject({ status: 503 });
});

test("Vedic chart derives timing from the original Moon and does not invent an ascendant", async () => {
  const data = vedic();
  respond(data);
  const birthInfo = { birthDate: "2000-01-01", birthTime: "12:00", birthPlace: { latitude: 0, longitude: 0, timezone: "UTC" } };
  const options = { now: new Date("2001-01-01T12:00:00Z") };
  const chart = await calculateVedicAiChart(external, { birthInfo }, options);
  expect(chart.lagna).toBeNull();
  expect(chart.houses).toEqual([]);
  expect(chart.calculationMeta.unavailableReason).toBe("ascendant-unavailable");
  expect(chart.moon).toMatchObject({ longitude: 40, nakshatra: "Krittika", house: null });
  expect(chart.dasha.birthNakshatra).toBe(chart.moon.nakshatra);
  data.ascendantSidereal = "0";
  expect((await calculateVedicAiChart(external, { birthInfo }, options)).lagna.rashi).toBe("Aries");
});
