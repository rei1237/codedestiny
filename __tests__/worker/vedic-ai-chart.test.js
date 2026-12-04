/**
 * @jest-environment node
 */

let utils;

beforeAll(async () => {
  utils = await import("../../worker/lib/vedic-derived-calculations.js");
});

describe("vedic AI chart derived calculations", () => {
  test("nakshatra boundaries and pada boundaries are exact", () => {
    const oneNakshatra = 13 + 20 / 60;
    const onePada = 3 + 20 / 60;

    expect(utils.nakshatraInfo(0)).toMatchObject({ name: "Ashwini", lord: "Ketu", pada: 1, index: 0 });
    expect(utils.nakshatraInfo(onePada)).toMatchObject({ name: "Ashwini", lord: "Ketu", pada: 2, index: 0 });
    expect(utils.nakshatraInfo(oneNakshatra)).toMatchObject({ name: "Bharani", lord: "Venus", pada: 1, index: 1 });
    expect(utils.nakshatraInfo(oneNakshatra * 26)).toMatchObject({ name: "Revati", lord: "Mercury", index: 26 });
  });

  test("rashi boundaries normalize longitude", () => {
    expect(utils.signName(0)).toBe("Aries");
    expect(utils.signName(30)).toBe("Taurus");
    expect(utils.signName(60)).toBe("Gemini");
    expect(utils.signName(360)).toBe("Aries");
    expect(utils.signIndex(360)).toBe(0);
  });

  test("ketu is exactly opposite rahu", () => {
    expect(utils.ketuLongitudeFromRahu(0)).toBe(180);
    expect(utils.ketuLongitudeFromRahu(181)).toBe(1);
    expect(utils.ketuLongitudeFromRahu(359.5)).toBe(179.5);
  });

  test("vimshottari dasha follows order and totals 120 years", () => {
    const birth = new Date("2000-01-01T00:00:00.000Z");
    const dasha = utils.buildVimshottariDasha(0, birth, new Date("2001-01-01T00:00:00.000Z"));
    const order = dasha.periods.slice(0, 9).map((period) => period.lord);
    const total = dasha.periods.reduce((sum, period) => sum + Number(period.durationYears), 0);

    expect(order).toEqual(["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]);
    expect(Math.round(total * 1000) / 1000).toBe(120);
    expect(dasha.firstDashaLord).toBe("Ketu");
    expect(dasha.birthNakshatra).toBe("Ashwini");
    expect(dasha.birthBalanceYears).toBe(7);
    expect(dasha.currentMahadasha).toBe("Ketu");
  });

  test("vimshottari birth balance reflects remaining nakshatra ratio", () => {
    const birth = new Date("2000-01-01T00:00:00.000Z");
    const halfwayAshwini = (13 + 20 / 60) / 2;
    const dasha = utils.buildVimshottariDasha(halfwayAshwini, birth, birth);

    expect(dasha.firstDashaLord).toBe("Ketu");
    expect(dasha.birthBalanceYears).toBeCloseTo(3.5, 3);
    expect(dasha.periods[0].durationYears).toBeCloseTo(3.5, 3);
    // Half of the full Ketu period is weight 60 of 120. Rahu spans 50..68.
    // Within Rahu that moment is 10/18 through its period, in Mercury (53..70).
    expect(dasha.currentAntardasha).toBe("Rahu");
    expect(dasha.currentPratyantarDasha).toBe("Mercury");
  });

  test("the birth and 120-year cutoffs bound current periods without restarting their subperiods", () => {
    const birth = new Date("2000-01-01T00:00:00.000Z");
    const yearMs = 365.2425 * 86400000;
    const at = (time) => utils.buildVimshottariDasha(360 / 27 / 2, birth, new Date(time));
    const end = birth.getTime() + 120 * yearMs;
    for (const outside of [birth.getTime() - 1, end, end + 1]) {
      expect(at(outside)).toMatchObject({
        current: null, currentMahadasha: "", currentAntardasha: "", currentPratyantarDasha: "",
      });
    }
    const venusStart = birth.getTime() + 3.5 * yearMs;
    expect(at(venusStart - 1)).toMatchObject({ currentMahadasha: "Ketu", currentAntardasha: "Mercury" });
    expect(at(venusStart)).toMatchObject({ currentMahadasha: "Venus", currentAntardasha: "Venus" });
    expect(at(venusStart + 1).currentPratyantarDasha).toBe("Venus");
    expect(at(end - 1)).toMatchObject({ currentMahadasha: "Ketu", currentAntardasha: "Rahu" });
    // A very small elapsed fraction still has a final interval, down to the last millisecond.
    expect(utils.buildVimshottariDasha(0.00001, birth, new Date(end - 1)).currentMahadasha).toBe("Ketu");
  });

  test("a report built from a stored timeline gives the same clipped dates as the chart", async () => {
    const { expandAntardashas } = await import("../../worker/lib/nakshatra-dasha-map.js");
    const birth = new Date("2000-01-01T00:00:00.000Z");
    const dasha = utils.buildVimshottariDasha(360 / 27 / 2, birth, birth);
    const saved = JSON.stringify(dasha.timeline);
    const timeline = JSON.parse(saved);
    const rows = expandAntardashas(utils.mahadashaForSubdivision(timeline[0], timeline), birth);
    expect(rows.map((row) => row.lord)).toEqual(["Rahu", "Jupiter", "Saturn", "Mercury"]);
    expect(rows[0]).toMatchObject({ lord: dasha.currentAntardasha, startDate: "2000-01-01", isCurrent: true });
    expect(rows.at(-1).endDate).toBe(timeline[0].endDate);
    expect(JSON.stringify(timeline)).toBe(saved);
    const legacyRows = timeline.map(({ durationYears, ...period }) => period);
    expect(expandAntardashas(utils.mahadashaForSubdivision(legacyRows[0], legacyRows), birth)).toEqual(rows);
  });

  test("each of the 27 mansions covers the entire horizon with contiguous half-open subperiods", () => {
    const assert = require("node:assert/strict");
    const birth = new Date("1904-02-29T23:59:00Z");
    const end = utils.addYears(birth, 120).toISOString();
    for (let mansion = 0; mansion < 27; mansion += 1) {
      for (const fraction of [0, 0.000001, 0.1, 0.5, 0.95, 0.999999]) {
        const longitude = (mansion + fraction) * 360 / 27;
        const at = (when) => utils.buildVimshottariDasha(longitude, birth, when);
        const { timeline } = at(birth);
        const periods = timeline.flatMap((p) => utils.subDashaPeriods(utils.mahadashaForSubdivision(p, timeline)));
        let cursor = birth.toISOString();
        for (const p of periods) {
          assert.equal(p.start, cursor);
          assert.ok(p.end > p.start);
          assert.equal(at(new Date(p.start)).currentAntardasha, p.lord);
          cursor = p.end;
        }
        assert.equal(cursor, end);
      }
    }
  });
});
