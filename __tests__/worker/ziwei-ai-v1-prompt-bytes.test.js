/** @jest-environment node */
// 2026-11-08 판 2 도입 뒤에도 판 1(값 없는 진행 중 상담)이 받는 프롬프트 바이트는 그대로여야 한다. 모킹 없이 실제 빌더를 해시한다.
// 2026-12-16 consultation-voice 2.4-0 의도 변경: 공통 레이어(추론 계약·페르소나·소단락·자미 맥락)의 면책·유보 지시를 걷어 내 모든 판의 해시를 다시 쟀다.
// 2026-12-16 consultation-voice 10·11항: 모든 마스터 페르소나와 공통 계약에 확신·신비로움·중복 금지 줄을 더해 해시를 다시 쟀다.
import { __ziweiAiTestUtils as utils } from "../../worker/routes/ziwei-ai.js";
const QUESTION = "올해 이직을 해도 될까요?";
const fixtureChart = { palaces: [{ name: "명궁", mainStars: ["자미"], earthlyBranch: "자", brightness: { 자미: "묘" } }, { name: "부부궁", mainStars: ["태양"], earthlyBranch: "오" }], bodyPalace: "부부궁", fourTransformations: {}, yearlyLuck: { year: 2026 } };
const input = { birthInfo: { name: "검사", gender: "female", birthDate: "1993-07-21", birthTime: "09:00", calendarType: "solar" }, topic: "전체 명반 해석", focusArea: "overall", userQuestion: QUESTION };

it("V1 prompt bytes stay identical for in-flight sessions", async () => {
  const { createHash } = await import("node:crypto");
  const sha = text => createHash("sha256").update(String(text)).digest("hex");
  const hashes = Object.fromEntries(utils.SECTION_GROUP_SPECS.map(group => [group.id, sha(utils.buildSectionGroupPrompt(input, fixtureChart, group))]));
  expect({ ...hashes, meta: sha(utils.buildMetaPrompt(input, fixtureChart)), first: sha(utils.buildFirstPrompt(input, fixtureChart)), system: sha(utils.buildSystemPrompt()) }).toEqual({
    foundation: "c570911b1382cff765b6b1c7268a9385aa22c3f6f80fa0088c87ce5de3609b10", essence: "7d23602628145421de2fb8b75379b79acf2cb0de747679571e26ccbc5db2d774",
    flow: "fcd3f00477f0252e9710c5bf6ff0126f7608ce7d60facbf47c353d00f97b31d2", achievement: "3ebf8908c69fe49ebe9c520392a87938f216831e16f25053d2bd18e6380387f2",
    relation: "46d416541cd0c58aa2234549b87460c9a79fb9a610e348e2e9f292b1ff9b71a5", closing: "ef9abc202c6fd49d60b388a9f2534f28231942b19e731c8c5fc681e8742ff49b",
    meta: "a8643fd38ce695de84be6be2b2520228c355c1053c948140dfae9dad63025e80", first: "b4ba7dca9d21d2d8bc625332b6043540eb03d99db1589c2346d6565b594149fc",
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

// 2026-12-17 2-4b: 성향 묶음이 없는 판 2 상담(이미 시작한 상담)의 지시문. 값은 묶음을 넣기 직전 소스(6f5835ca93)에서 쟀다.
it("V2 prompts without a trait pack stay byte for byte", async () => {
  const { createHash } = await import("node:crypto");
  const prompts = utils.ZIWEI_V2_GROUP_SPECS.map((group) => utils.buildSectionGroupPrompt(input, fixtureChart, group, utils.ZIWEI_V2_PLAN));
  expect(createHash("sha256").update(prompts.join("\n")).digest("hex")).toBe("c39ba117711fa8ff3b3721d889c34e49c26f7be5a17d82e96eb753d87bb5336c");
});
