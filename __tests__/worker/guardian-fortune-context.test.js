/** @jest-environment node */

import { createRequire } from "node:module";
import { beforeAll, describe, expect, it } from "@jest/globals";

const require = createRequire(import.meta.url);
const fixtures = require("../fixtures/guardian-fortune-context-fixtures.js");

let contextModule;
let tarotModule;
let adapterModules;

beforeAll(async () => {
  contextModule = await import("../../worker/lib/guardian-fortune-context.js");
  tarotModule = await import("../../worker/lib/guardian-fortune/adapters/tarot.js");
  adapterModules = {
    saju: await import("../../worker/lib/guardian-fortune/adapters/saju.js"),
    ziwei: await import("../../worker/lib/guardian-fortune/adapters/ziwei.js"),
    vedic: await import("../../worker/lib/guardian-fortune/adapters/vedic.js"),
    sukuyo: await import("../../worker/lib/guardian-fortune/adapters/sukuyo.js"),
    astrology: await import("../../worker/lib/guardian-fortune/adapters/astrology.js"),
  };
});

function fakeAdapters(overrides = {}) {
  return {
    saju: async () => ({
      dayMaster: "synthetic-day-master",
      tenGodsSummary: "synthetic ten gods",
      fiveElementsSummary: "synthetic five elements",
      currentFlow: "synthetic current flow",
      personalityHook: "synthetic personality hook",
      cautions: ["synthetic caution"],
      evidence: ["saju.dayMaster"],
    }),
    ziwei: async () => ({
      lifePalaceSummary: "synthetic life palace",
      topicPalaceSummary: "synthetic topic palace",
      keyStarsSummary: "synthetic key stars",
      strengths: ["synthetic strength"],
      evidence: ["ziwei.lifePalace"],
    }),
    vedic: async () => ({
      moonSignSummary: "synthetic moon",
      nakshatraSummary: "synthetic nakshatra",
      innerRhythm: "synthetic rhythm",
      evidence: ["vedic.nakshatra"],
    }),
    sukuyo: async () => ({
      birthMansion: "synthetic mansion",
      relationshipPattern: "synthetic relationship pattern",
      distancePattern: "synthetic distance pattern",
      evidence: ["sukuyo.birthMansion"],
    }),
    astrology: async () => ({
      sunSummary: "synthetic sun",
      moonSummary: "synthetic moon astrology",
      currentMoodSummary: "synthetic mood",
      evidence: ["astrology.moon"],
    }),
    tarot: async () => ({
      spreadType: "one_card",
      cards: [{ name: "synthetic card", orientation: "upright", meaningSummary: "synthetic meaning" }],
      symbolicMessage: "synthetic tarot message",
      evidence: ["tarot.cards"],
    }),
    ...overrides,
  };
}

describe("buildGuardianFortuneContext", () => {
  it("normalizes defaults without retaining raw concern in the normalized output logs", () => {
    const normalized = contextModule.normalizeGuardianFortuneInput({
      ...fixtures.baseInput,
      birthTime: undefined,
      calendarType: undefined,
      gender: undefined,
      targetDate: undefined,
      concern: "차분히 확인할 작은 선택이 있어요.",
    }, { now: new Date("2026-08-02T00:00:00+09:00") });

    expect(normalized.calendarType).toBe("solar");
    expect(normalized.gender).toBe("unknown");
    expect(normalized.hasBirthTime).toBe(false);
    expect(normalized.targetDate).toBe("2026-08-02");
    expect(normalized.hasConcern).toBe(true);
    expect(contextModule.maskGuardianFortuneInputForLog(fixtures.concernInput)).not.toHaveProperty("concern");
  });

  it("builds a context with only the explicitly selected adapter", async () => {
    const result = await contextModule.buildGuardianFortuneContext(fixtures.baseInput, {
      adapters: fakeAdapters(),
    });

    expect(result.ok).toBe(true);
    expect(result.context.availableSystems).toEqual(["saju"]);
    expect(result.context.inputSummary.hasBirthPlace).toBe(false);
    expect(result.context.integratedInsight.openingHook).toBeTruthy();
    expect(result.context.safetyConstraints).toEqual(expect.arrayContaining([
      "location_dependent_claims_require_birth_place",
    ]));
  });

  it("fails safely when the selected adapter fails", async () => {
    const result = await contextModule.buildGuardianFortuneContext({ ...fixtures.baseInput, category: "ziwei" }, {
      adapters: fakeAdapters({
        ziwei: async () => {
          const error = new Error("synthetic failure");
          error.code = "SYNTHETIC_ZIWEI_FAILURE";
          throw error;
        },
      }),
    });

    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe("GUARDIAN_CONTEXT_ALL_ADAPTERS_FAILED");
    expect(JSON.stringify(result.warnings)).not.toContain(fixtures.baseInput.birthDate);
  });

  it("skips time and location dependent claims when inputs are missing", async () => {
    const result = await contextModule.buildGuardianFortuneContext({ ...fixtures.birthTimeUnknownInput, category: "ziwei" }, {
      adapters: fakeAdapters(),
    });

    expect(result.ok).toBe(true);
    expect(result.context.inputSummary.hasBirthTime).toBe(false);
    expect(result.context.availableSystems).toEqual(["ziwei"]);
    expect(result.context.unavailableClaims).toEqual(expect.arrayContaining([
      "ziwei.birth_time_required",
    ]));
  });

  it("returns a hard failure when every adapter is unavailable", async () => {
    const failedAdapters = Object.fromEntries(Object.keys(fakeAdapters()).map((name) => [name, async () => {
      const error = new Error("synthetic failure");
      error.code = `FAILED_${name.toUpperCase()}`;
      throw error;
    }]));
    const result = await contextModule.buildGuardianFortuneContext(fixtures.baseInput, { adapters: failedAdapters });

    expect(result).toMatchObject({ ok: false, errorCode: "GUARDIAN_CONTEXT_ALL_ADAPTERS_FAILED" });
    expect(result).not.toHaveProperty("context");
  });

  it("never places raw birth or concern fields in the context", async () => {
    const result = await contextModule.buildGuardianFortuneContext({
      ...fixtures.concernInput,
      birthPlace: fixtures.birthPlace,
    }, { adapters: fakeAdapters() });
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain(fixtures.baseInput.birthDate);
    expect(serialized).not.toContain(fixtures.baseInput.birthTime);
    expect(serialized).not.toContain(fixtures.concernInput.concern);
    expect(serialized).not.toContain(fixtures.birthPlace.city);
    expect(serialized).not.toContain(fixtures.birthPlace.latitude.toString());
  });

  it("uses only selected-system evidence keys", async () => {
    const result = await contextModule.buildGuardianFortuneContext({ ...fixtures.baseInput, topic: "love" }, {
      adapters: fakeAdapters(),
    });

    expect(result.ok).toBe(true);
    expect(result.context.integratedInsight.evidenceKeys).toEqual(expect.arrayContaining(["saju.dayMaster"]));
    expect(result.context.integratedInsight.evidenceKeys.join(" ")).not.toMatch(/ziwei|vedic|sukuyo|astrology|tarot/);
  });

  it.each(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"])(
    "runs exactly the selected %s adapter once",
    async (category) => {
      const calls = Object.fromEntries(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"].map((name) => [name, 0]));
      const adapters = Object.fromEntries(Object.entries(fakeAdapters()).map(([name, adapter]) => [name, async (...args) => {
        calls[name] += 1;
        return adapter(...args);
      }]));
      const result = await contextModule.buildGuardianFortuneContext({
        ...fixtures.baseInput,
        category,
        birthPlace: fixtures.birthPlace,
      }, { adapters });

      expect(result.ok).toBe(true);
      expect(result.context.availableSystems).toEqual([category]);
      expect(calls[category]).toBe(1);
      expect(Object.entries(calls).filter(([name]) => name !== category).every(([, count]) => count === 0)).toBe(true);
    },
  );

  it.each([undefined, "", "fusion", "unknown"])("rejects missing or invalid category %s", (category) => {
    expect(() => contextModule.normalizeGuardianFortuneInput({ ...fixtures.baseInput, category })).toThrow(
      expect.objectContaining({ code: "GUARDIAN_CONTEXT_INVALID_INPUT" }),
    );
  });
});

describe("guardian tarot adapter", () => {
  it("selects the same cards for the same deterministic seed", () => {
    const cards = ["M00", "M01", "M02", "M03"].map((id, index) => ({
      id,
      code: id,
      nameKo: `synthetic-${index}`,
      upright: { coreMeaning: "synthetic upright" },
      reversed: { coreMeaning: "synthetic reversed" },
    }));
    const input = { ...fixtures.baseInput, topic: "love" };
    const first = tarotModule.buildTarotAdapter(input, { cards, tarotSeed: "stable-seed", interpret: () => null });
    const second = tarotModule.buildTarotAdapter(input, { cards, tarotSeed: "stable-seed", interpret: () => null });

    expect(first).toEqual(second);
    expect(first.cards).toHaveLength(3);
    expect(first.cards.every((card) => card.name.startsWith("synthetic-"))).toBe(true);
  });
});

describe("individual guardian adapters", () => {
  it("projects saju data without copying raw birth input", async () => {
    const result = await adapterModules.saju.buildSajuAdapter(fixtures.baseInput, {
      calculator: async () => ({
        dayMaster: "갑목",
        fiveElements: { wood: 3, fire: 1 },
        tenGods: { output: 2 },
        relationSummary: "synthetic relation",
      }),
    });
    expect(result.dayMaster).toBe("갑목");
    expect(result.fiveElementsSummary).toContain("오행");
    expect(JSON.stringify(result)).not.toContain(fixtures.baseInput.birthDate);
  });

  it("renders the real saju engine shape as readable Korean evidence", async () => {
    // 엔진(life-book-ai-saju.js)의 실제 모양: relationSummary·yearlyLuck·majorLuck 은 객체/배열이다.
    const tenGods = { 비견: 2.35, 편인: 0.35, 편관: 0.35, 편재: 0.7, 겁재: 1, 정재: 0.35, 정관: 0.35, 정인: 0.7, 상관: 1, 식신: 0.35 };
    const result = await adapterModules.saju.buildSajuAdapter({ ...fixtures.baseInput, targetDate: "2026-10-09" }, {
      calculator: async () => ({
        dayMaster: "辛",
        fiveElements: { 목: 1, 화: 0, 토: 2, 금: 4, 수: 1 },
        tenGods,
        unfavorableGod: "금·토 기운은 기신 후보입니다.",
        seasonalBalance: { monthBranch: "寅", season: "봄", seasonElement: "목", climate: "생기가 열리는 초봄", adjustment: "목 기운을 희용신 후보로 봅니다.", dayElement: "금", dayMasterSeasonalState: "일간이 월령을 다루려 하여 현실 장악의 욕구가 생깁니다." },
        relationSummary: { supportCount: 1, tensionCount: 1, supportLabels: ["진유합"], tensionLabels: ["인신충"], mainPattern: "진유합" },
        majorLuck: { available: true, currentCycle: { pillar: "乙巳", startAge: 31, endAge: 40, stemTenGod: "편재", isCurrent: true } },
        yearlyLuck: [
          { year: 2026, pillar: "丙午", stemTenGod: "정관" },
          { year: 2027, pillar: "丁未", stemTenGod: "편관" },
        ],
      }),
    });
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain("[object Object]");
    expect(result.tenGodsSummary).toEqual(expect.stringContaining("식신 0.35"));
    Object.keys(tenGods).forEach((name) => expect(result.tenGodsSummary).toContain(name));
    expect(result.seasonSummary).toEqual(expect.stringContaining("생기가 열리는 초봄"));
    expect(result.seasonSummary).toContain("현실 장악의 욕구");
    expect(result.seasonSummary).toContain("희용신 후보");
    expect(result.relationSummary).toContain("진유합");
    expect(result.relationSummary).toContain("인신충");
    expect(result.currentFlow).toContain("丙午");
    expect(result.currentFlow).toContain("정관");
    expect(result.currentFlow).toContain("乙巳");
    expect(result.cautions.every((caution) => typeof caution === "string" && caution.length > 0)).toBe(true);
    expect(result.evidence).toEqual(expect.arrayContaining(["saju.season", "saju.relation"]));
  });

  it("keeps a full-sentence adapter hook as its own sentence in the opening", async () => {
    const insight = await import("../../worker/lib/guardian-fortune-insight.js");
    const { openingHook } = insight.buildIntegratedInsight({
      topic: "money_work",
      results: { saju: { personalityHook: "辛의 기질이 일에서 드러나며, 기준을 행동으로 옮기려는 힘이 있습니다." } },
    });
    expect(openingHook).toContain("기준을 행동으로 옮기려는 힘이 있습니다.");
    expect(openingHook).not.toMatch(/[.!?]라는/);
  });

  it("projects ziwei palaces only when birth time is available", async () => {
    const result = await adapterModules.ziwei.buildZiweiAdapter({ ...fixtures.baseInput, hasBirthTime: true }, {
      calculator: async () => ({
        palaces: [
          { name: "명궁", mainStars: ["synthetic-star"], assistantStars: [] },
          { name: "부처궁", mainStars: ["synthetic-relationship-star"], assistantStars: [] },
        ],
        keyFeatures: { keyStars: ["synthetic-star"] },
      }),
    });
    expect(result.lifePalaceSummary).toContain("명궁");
    await expect(adapterModules.ziwei.buildZiweiAdapter(fixtures.birthTimeUnknownInput, {
      calculator: async () => ({}),
    })).rejects.toMatchObject({ code: "BIRTH_TIME_UNKNOWN" });
  });

  it("keeps the leap month for lunar births and hands it and the birth place to the ziwei chart", async () => {
    const now = { now: new Date("2026-08-02T00:00:00+09:00") };
    const leap = contextModule.normalizeGuardianFortuneInput({ ...fixtures.baseInput, calendarType: "lunar", isLeapMonth: true, birthPlace: fixtures.birthPlace }, now);
    expect(leap.isLeapMonth).toBe(true);
    expect(contextModule.normalizeGuardianFortuneInput({ ...fixtures.baseInput, isLeapMonth: true }, now).isLeapMonth).toBe(false);
    let seen;
    await adapterModules.ziwei.buildZiweiAdapter(leap, {
      calculator: async (request) => { seen = request.birthInfo; return { palaces: [{ name: "명궁", mainStars: ["synthetic-star"], assistantStars: [] }] }; },
    });
    expect(seen).toMatchObject({ calendarType: "lunar", isLeapMonth: true, birthPlace: { longitude: leap.birthPlace.longitude, timezone: leap.birthPlace.timezone } });
  });

  it("keeps vedic lagna optional and uses moon data when time is unknown", async () => {
    const result = await adapterModules.vedic.buildVedicAdapter({
      ...fixtures.birthTimeUnknownInput,
      birthPlace: fixtures.birthPlace,
      hasBirthPlace: true,
    }, {
      calculator: async () => ({ moon: { signKo: "달자리" }, moonNakshatra: { name: "synthetic nakshatra" }, lagna: { signKo: "사용하지 않음" } }),
    });
    expect(result.moonSignSummary).toContain("달자리");
    expect(result.lagnaSummary).toBeUndefined();
  });

  it("projects sukuyo relationship material from the common astronomy adapter", async () => {
    const result = await adapterModules.sukuyo.buildSukuyoAdapter(fixtures.baseInput, {
      calculator: () => ({ nameKo: "synthetic mansion", keywords: ["거리"] }),
    });
    expect(result.birthMansion).toBe("synthetic mansion");
    expect(result.relationshipPattern).toBeTruthy();
  });

  it("projects astrology signs without exposing chart payloads", async () => {
    const result = await adapterModules.astrology.buildAstrologyAdapter({
      ...fixtures.baseInput,
      hasBirthTime: true,
      birthPlace: fixtures.birthPlace,
      hasBirthPlace: true,
    }, {
      calculator: async () => ({
        planets: {
          Sun: { signKo: "태양자리" },
          Moon: { signKo: "달자리" },
        },
        ascendant: { signKo: "상승자리" },
      }),
    });
    expect(result.sunSummary).toContain("태양자리");
    expect(result.ascendantSummary).toContain("상승자리");
    expect(JSON.stringify(result)).not.toContain(fixtures.birthPlace.city);
  });
});

// 기준값은 이 저장소의 계산이 아니라 JPL Horizons 겉보기 지심 황경에서 옮겼다(1990-10-14 03:00 UT).
describe("guardian astrology calendar", () => {
  const place = { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" };
  const read = (input) => contextModule.buildGuardianFortuneContext({
    gender: "female", topic: "daily", mode: "yeoni", category: "astrology", birthPlace: place, ...input,
  }, { env: { NODE_ENV: "test" } });

  it("reads a lunar birthday from its solar date and converts it once", async () => {
    const lunar = (await read({ birthDate: "1990-08-26", birthTime: "12:00", calendarType: "lunar" })).context.astrology;
    expect(lunar.sunSummary).toContain("천칭자리");
    expect(lunar.moonSummary).toContain("사자자리");
    const solar = (await read({ birthDate: "1990-10-14", birthTime: "12:00", calendarType: "solar" })).context.astrology;
    expect(solar).toEqual(lunar);
  });

  it("uses the leap month when the birthday was in one", async () => {
    // 음력 윤5월 10일 = 양력 1990-07-02, 평5월 10일 = 1990-06-02
    const leap = (await read({ birthDate: "1990-05-10", birthTime: "12:00", calendarType: "lunar", isLeapMonth: true })).context.astrology;
    expect(leap.sunSummary).toContain("게자리");
  });

  it("keeps the sun and planets without a birth place and never assumes Seoul", async () => {
    const seen = [];
    const { getSwissWesternChart } = await import("../../worker/lib/swiss-ephemeris.js");
    const result = await contextModule.buildGuardianFortuneContext({
      gender: "female", topic: "daily", mode: "yeoni", category: "astrology", birthDate: "1990-10-14", birthTime: "12:00", calendarType: "solar",
    }, { env: { NODE_ENV: "test" }, calculators: { astrology: (env, payload, options) => { seen.push(payload); return getSwissWesternChart(env, payload, options); } } });
    expect(result.context.astrology.sunSummary).toContain("천칭자리");
    expect(result.context.astrology.marsSummary).toContain("쌍둥이자리");
    expect(result.context.astrology).not.toHaveProperty("ascendantSummary", expect.any(String));
    expect(result.context.astrology).not.toHaveProperty("moonSummary", expect.any(String));
    expect(result.context.unavailableClaims).toEqual(["astrology.birth_place_required"]);
    expect(seen.map(({ timezone, lat, lon }) => [timezone, lat, lon])).toEqual([[14, 0, 0], [-12, 0, 0]]);
  });

  it("names both moon signs when the moon changed sign on an untimed birthday", async () => {
    // Horizons: 달 황경이 1990-10-14 07:20 UT(16:20 KST)쯤 150도를 넘는다.
    const { astrology } = (await read({ birthDate: "1990-10-14", calendarType: "solar" })).context;
    expect(astrology.moonSummary).toContain("사자자리와 처녀자리");
    expect(astrology.ascendantSummary).toBeUndefined();
    expect(JSON.stringify(astrology)).not.toMatch(/감정와|undefined/);
  });

  it("still answers when the chart cannot be calculated", async () => {
    const result = await contextModule.buildGuardianFortuneContext({ birthDate: "1990-10-14", category: "astrology", birthPlace: place }, {
      env: { NODE_ENV: "test" }, calculators: { astrology: async () => { throw new Error("offline"); } },
    });
    expect(result.ok).toBe(true);
    expect(result.context.availableSystems).toEqual(["astrology"]);
  });
});
