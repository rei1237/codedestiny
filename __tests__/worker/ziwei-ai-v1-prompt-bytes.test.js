/** @jest-environment node */
// 2026-11-08 판 2 도입 뒤에도 판 1(값 없는 진행 중 상담)이 받는 프롬프트 바이트는 그대로여야 한다. 모킹 없이 실제 빌더를 해시한다.
// 2026-12-16 consultation-voice 2.4-0 의도 변경: 공통 레이어(추론 계약·페르소나·소단락·자미 맥락)의 면책·유보 지시를 걷어 내 모든 판의 해시를 다시 쟀다.
import { __ziweiAiTestUtils as utils } from "../../worker/routes/ziwei-ai.js";
const QUESTION = "올해 이직을 해도 될까요?";
const fixtureChart = { palaces: [{ name: "명궁", mainStars: ["자미"], earthlyBranch: "자", brightness: { 자미: "묘" } }, { name: "부부궁", mainStars: ["태양"], earthlyBranch: "오" }], bodyPalace: "부부궁", fourTransformations: {}, yearlyLuck: { year: 2026 } };
const input = { birthInfo: { name: "검사", gender: "female", birthDate: "1993-07-21", birthTime: "09:00", calendarType: "solar" }, topic: "전체 명반 해석", focusArea: "overall", userQuestion: QUESTION };

it("V1 prompt bytes stay identical for in-flight sessions", async () => {
  const { createHash } = await import("node:crypto");
  const sha = text => createHash("sha256").update(String(text)).digest("hex");
  const hashes = Object.fromEntries(utils.SECTION_GROUP_SPECS.map(group => [group.id, sha(utils.buildSectionGroupPrompt(input, fixtureChart, group))]));
  expect({ ...hashes, meta: sha(utils.buildMetaPrompt(input, fixtureChart)), first: sha(utils.buildFirstPrompt(input, fixtureChart)), system: sha(utils.buildSystemPrompt()) }).toEqual({
    foundation: "28f51ca8f2e30d969b3a676f21bc2afd6f0060e7e4766718e97707c1c33ff516", essence: "498e922066152249c16eceba37cef5a5ceddb8c9c8098b4e55899ef62dddfbc1",
    flow: "8e60476b00dbcd78a5894b0bfc00feaf510aeca7de8eec02b81870cb301a98d7", achievement: "53a7b86ffeb85ee61d94f915b7cb29001d81af3ddd634a2211021b504f0fb933",
    relation: "86f42c4490332bc2bf78f02e1b10a0957d29e4ea865e9e44b9c324e74ed3a2d1", closing: "214a8542939494b527beaaff5cba8dfc06c139083d82d3470d30df95b9d6b442",
    meta: "a8643fd38ce695de84be6be2b2520228c355c1053c948140dfae9dad63025e80", first: "9d43611f8955202a539bc3028cc35bd901d15da28a4a45077be260e0ae62dd67",
    system: "c70722fd3ef7ef3cba887a48880eef255b989c12c408cc234cbd7a39f6bc0427",
  });
});

// 액땜(R8): 블록은 처방(prescription) 묶음에만 한 번 붙고, 비우면 판 1·판 2 모두 바이트가 그대로다.
it("remedy block lands once in the prescription group only, empty keeps bytes", () => {
  const block = "[액땜 방법 — 서버 계산. 이 목록 밖의 액땜 방법은 쓰지 않는다]\n- 검사 줄";
  let placed = 0;
  for (const [specs, plan] of [[utils.SECTION_GROUP_SPECS, null], [utils.ZIWEI_V2_GROUP_SPECS, utils.ZIWEI_V2_PLAN]]) {
    for (const group of specs) {
      const off = utils.buildSectionGroupPrompt(input, fixtureChart, group, plan);
      expect(utils.buildSectionGroupPrompt(input, fixtureChart, group, plan, { remedyFacts: "" })).toBe(off);
      const on = utils.buildSectionGroupPrompt(input, fixtureChart, group, plan, { remedyFacts: block });
      if (!group.sections.includes("prescription")) { expect(on).toBe(off); continue; }
      placed += 1;
      expect(on.split(block).length - 1).toBe(1);
      expect(on.length - off.length).toBe(block.length + 1);
    }
  }
  expect(placed).toBe(2);
});

it("remedy cases and block fail closed, stay Korean-only and within 500 chars", async () => {
  const { calculateZiweiAiChart } = await import("../../worker/lib/ziwei-ai-chart.js");
  const birthInfo = { name: "검사", gender: "female", birthDate: "1990-01-01", birthTime: "12:00", birthTimeUnknown: false, calendarType: "solar", isLeapMonth: false };
  const chart = calculateZiweiAiChart({ birthInfo, topic: "전체 명반 해석", focusArea: "overall", userQuestion: QUESTION }, { year: 2026 });
  const cases = utils.ziweiRemedyCases(chart, "ko");
  expect(cases).toMatchObject({ version: "remedy-v1", valid: true, locale: "ko" });
  expect(cases.cases.length).toBeGreaterThan(0);
  const block = utils.ziweiRemedyBlock(cases);
  expect(block.startsWith("[액땜 방법")).toBe(true);
  expect(block).toContain("액땜 방법은 블록 목록에서 고르고, 풍속은 소개로만 쓴다.");
  expect(block.length).toBeLessThanOrEqual(utils.ZIWEI_REMEDY_MAX_CHARS);
  expect(utils.ziweiRemedyCases(chart, "ja")).toBeNull();
  expect(utils.ziweiRemedyCases(null, "ko")).toBeNull();
  for (const bad of [null, undefined, "x", { ...cases, valid: false }, { ...cases, locale: "ja" }]) expect(utils.ziweiRemedyBlock(bad)).toBe("");
  const build = (remedy) => ["본문", remedy].filter(Boolean).join("\n");
  expect(utils.ziweiPromptWithinRemedyBudget("s", build, block)).toBe(build(block));
  expect(utils.ziweiPromptWithinRemedyBudget("s".repeat(utils.ZIWEI_REMEDY_PROMPT_BUDGET), build, block)).toBe(build(""));
  expect(utils.ziweiPromptWithinRemedyBudget("s".repeat(utils.ZIWEI_REMEDY_PROMPT_BUDGET), build, "")).toBe(build(""));
});
