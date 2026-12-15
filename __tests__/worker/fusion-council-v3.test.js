/** @jest-environment node */
// 초융합 v3(마스터 회의, 플래그 FUSION_COUNCIL_V3_ENABLED) — 새 컨텍스트에만 박히고, v2 프롬프트 바이트는 그대로다.
import { createHash } from "node:crypto";
import { describe, expect, it, jest } from "@jest/globals";
import { FUSION_PREMIUM_VERSION, FUSION_PREMIUM_V2, FUSION_PREMIUM_V3, FUSION_PREMIUM_TARGETS_V2 as targets, premiumTargetsFor, fusionSubchapters } from "../../lib/fusion-premium-report.js";
import { buildFusionCouncilEvidence, fusionCouncilEvidenceFor, normalizeFusionCouncil, normalizeSectionOpinions, councilV3SubchapterCount, councilV3ParagraphCount, councilV3ItemCountChars, assembleCouncilV3Response, councilMinTurns, isCouncilSchemaKeyLeak, COUNCIL_V3_ADDRESS_RULE, COUNCIL_V3_INTEGRATION_CLOSING_RULE, appendCouncilContinuation } from "../../lib/fusion-council/council-v3.mjs";
import { FUSION_EXPERT_VERSION, fusionEvidenceReferences } from "../../worker/lib/fusion-expert-contract.js";
import { FUSION_VOICE_KO, fusionCouncilVoiceDrift, fusionCouncilVoiceText, fusionVoiceText } from "../../worker/lib/expert-character-persona-text.js";
import { buildFusionSectionGroupPrompt, fusionGroupsForStage, fusionGeminiSchemaIssues, FUSION_COUNCIL_V3_ENUM_CHAR_BUDGET } from "../../worker/lib/fusion-fortune-prompt.js";
import { createMemoryFusionFortuneStore, generateFusionFortuneRequest, generateFusionFortuneWithRealLLM, scrubFusionPlan2Assembly } from "../../worker/lib/fusion-fortune.js";
import { tokensRequiredForChars } from "../../worker/lib/llm-budget.js";
import { FUSION_PREMIUM_THINKING } from "../../lib/fusion-premium-report.js";

const systems = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];
const base = { version: FUSION_EXPERT_VERSION, locale: "ko", birthTimeKnown: true, birthPlaceKnown: true, topic: "이직", customerQuestion: "지금 옮길지 준비부터 할지", systems: Object.fromEntries(systems.map((system) => [system, system === "tarot" ? { cards: [{ name: "바보", orientation: "upright", positionKey: "current", meaningSummary: "시작" }] } : { expertEvidence: { theme: "준비", pattern: "책임" } }])), tarotSpread: { cards: [] } };
const v2 = { ...base, reportVersion: FUSION_PREMIUM_V2, questionReportVersion: 1 };
const plan2 = { ...v2, groupPlanVersion: 2 };
const v3 = { ...plan2, councilVersion: FUSION_PREMIUM_V3 };
const env = { ENABLE_FUSION_FORTUNE_REAL_LLM: "true", ALLOW_FUSION_FORTUNE_REAL_LLM: "true", GEMINIF_API_KEY: "mock-only", GEMINI_CONTEXT_CACHE: "false" };
const allGroups = (context) => [...fusionGroupsForStage(1, context), ...fusionGroupsForStage(2, context)];
const evidenceOf = (system) => (system === "tarot" ? "tarot.cards.0.name" : `${system}.expertEvidence.theme`);
const hashPlan = { version: FUSION_PREMIUM_VERSION, question: "이직 전 확인", questions: [1, 2, 3].map((n) => ({ id: `q${n}`, title: `질문 ${n}` })) };
const opinion = (system, extra = {}) => ({ domain: "work", claim: `${system} 기준으로는 준비를 먼저 끝내는 편이 맞습니다`, stance: system === "tarot" ? "advance" : "pause", strength: "중", window: "", evidenceIds: [evidenceOf(system)], ...extra });
const prior = { consultationPlan: hashPlan, ...Object.fromEntries(systems.map((s) => [`${s}Section`, { title: s, content: `${s} 본문`, keyPoints: ["a"], signals: [{ domain: "work", period: "current", stance: "adapt", summary: "준비", evidenceKeys: [evidenceOf(s)] }] }])) };

describe("flag OFF: v2 prompts stay byte-identical", () => {
  // v3 작업 시작 전(2026-12-03, base a9baff06c3) 실측 기준값.
  // 2026-12-16 consultation-voice 2.4-0 의도 변경: 공통 레이어(추론 계약·페르소나·소단락·자미 맥락)의 면책·유보 지시를 걷어 내 모든 판의 해시를 다시 쟀다.
  // 2026-12-16 consultation-voice 10·11항: 모든 마스터 페르소나와 공통 계약에 확신·신비로움·중복 금지 줄을 더해 해시를 다시 쟀다.
  const BASELINE = { v2: "58e527c3682bcd3681a292ce3da601dcdf9bb889be50d07852b06cf28985a142", plan2: "5339ceb40063f0bb25337589667fc3c03e5f2394c85c0298f53675c13380db81" };
  it.each([["v2", v2], ["plan2", plan2]])("%s", (name, context) => {
    const hash = createHash("sha256");
    for (const group of allGroups(context)) {
      const p = buildFusionSectionGroupPrompt({ context, group, priorSections: prior, referenceDate: new Date("2026-12-03T00:00:00Z") });
      hash.update(group.id + "\0" + p.systemPrompt + "\0" + p.userPrompt + "\0" + JSON.stringify(p.geminiSchema) + "\0");
    }
    expect(hash.digest("hex")).toBe(BASELINE[name]);
  });
});

describe("v3 prompt: same prefix, instructions appended at the end", () => {
  const v3Prior = { ...prior, ...Object.fromEntries(systems.map((s) => [`${s}Section`, { ...prior[`${s}Section`], opinions: [opinion(s)] }])) };
  it("keeps prefix and system prompt identical and only appends a tail", () => {
    for (const group of allGroups(v3)) {
      const a = buildFusionSectionGroupPrompt({ context: plan2, group, priorSections: v3Prior, referenceDate: new Date("2026-12-03") });
      const b = buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior, referenceDate: new Date("2026-12-03") });
      expect(b.promptPrefix).toBe(a.promptPrefix);
      expect(b.systemPrompt).toBe(a.systemPrompt);
      expect(b.userPrompt.length).toBeGreaterThan(a.userPrompt.length);
    }
  });
  it("adds opinions to stage-1 schemas and council to the integration schema only", () => {
    const saju = fusionGroupsForStage(1, v3).find((group) => group.id === "saju");
    const opinions = buildFusionSectionGroupPrompt({ context: v3, group: saju, priorSections: prior }).geminiSchema.properties.sajuSection.properties.opinions;
    expect(opinions.maxItems).toBe(8);
    expect(opinions.items.properties.stance.enum).toEqual(["advance", "pause", "adapt"]);
    const integration = allGroups(v3).find((group) => group.id === "integration");
    const council = buildFusionSectionGroupPrompt({ context: v3, group: integration, priorSections: v3Prior }).geminiSchema.properties.council;
    expect(council.properties.turns.items.properties.speaker.enum).toContain("chair");
    expect(council.properties.turns.items.properties.speaker.enum).not.toContain("saju");
    for (const group of allGroups(v3).filter((item) => item.id !== "integration")) {
      expect(buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior }).geminiSchema.properties.council).toBeUndefined();
    }
  });
  // 🔴 2026-12-06 실호출 2회차: 본문에 "질문자께서/질문자님" 8건. v3 묶음 전부에만 '당신' 호칭 규칙을 붙인다(v2 는 위 해시로 고정).
  it("asks for the '당신' address on every v3 group and never on plan2", () => {
    for (const group of allGroups(v3)) expect(buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior }).userPrompt).toContain(COUNCIL_V3_ADDRESS_RULE);
    for (const group of allGroups(plan2)) expect(buildFusionSectionGroupPrompt({ context: plan2, group, priorSections: prior }).userPrompt).not.toContain("'질문자(님)'");
    expect(COUNCIL_V3_ADDRESS_RULE).toContain("'당신'");
  });
  // 🔴 2026-12-04 실호출 15,131자: "짧아도 … 마무리한다" 설명자가 일찍 멈출 근거였다. v3 는 목표의 80% 하한을 밝힌다.
  it("states a per-field floor at 80% of target and drops the early-stop phrase on v3 only", () => {
    for (const group of allGroups(v3)) {
      const text = JSON.stringify(buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior }).userPrompt);
      expect(text).not.toContain("짧아도 핵심이 완결되면 마무리한다");
    }
    const saju = fusionGroupsForStage(1, v3).find((group) => group.id === "saju");
    // 2026-12-10: 서문도 조각(openingMessageParts)으로 받아 saju 묶음의 하한은 조각 설명자("약 N자, 최소 M자")가 밝힌다.
    expect(buildFusionSectionGroupPrompt({ context: v3, group: saju, priorSections: v3Prior }).userPrompt).toMatch(/서문의 한 문단\. 한국어 약 \d[\d,]*자, 최소 \d[\d,]*자/);
    expect(buildFusionSectionGroupPrompt({ context: plan2, group: fusionGroupsForStage(1, plan2).find((group) => group.id === "saju"), priorSections: prior }).userPrompt).toContain("짧아도 핵심이 완결되면 마무리한다");
  });
  // 🔴 2026-12-04 실호출 15,131자: 체계 장 하나가 4천 자를 못 채웠다. v3 는 체계마다 본 장+심화 장 두 묶음으로 나눈다.
  it("splits each system into a main and an optional depth chapter on v3 only, totalling 48–80k", () => {
    const depth = fusionGroupsForStage(1, v3).filter((group) => group.depth);
    expect(depth.map((group) => group.keys[0])).toEqual(systems.map((s) => `${s}DepthSection`));
    expect(depth.every((group) => group.optional && group.systems.length === 1)).toBe(true);
    expect(allGroups(plan2).some((group) => group.depth)).toBe(false);
    const total = Object.values(premiumTargetsFor(v3)).reduce((sum, n) => sum + n, 0);
    expect(total).toBeGreaterThanOrEqual(48000);
    expect(total).toBeLessThanOrEqual(80000);
    for (const group of depth) {
      const p = buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior });
      const section = p.geminiSchema.properties[group.keys[0]];
      expect([group.id, section.properties.signals, section.properties.opinions]).toEqual([group.id, undefined, undefined]);
      expect(p.userPrompt).toContain(`[체계 심화 장 — ${group.keys[0]}]`);
      expect(p.userPrompt).toContain(`${group.keys[0]} 커버리지 초점`);
    }
  });
  // 🔴 2026-12-05: Flash 는 문자열 필드 하나를 약 1.4k 토큰에서 끝낸다. v3 는 소챕터 body·근거 조각을 받고 영역 장을 한 호출에 하나씩 쓴다.
  // 🔴 2026-12-05 2차 실호출: 소챕터 body 도 문단 1개(약 480자)로 끝났다 → 분량을 항목 수(minItems)로 건다.
  it("asks v3 for per-subchapter paragraph arrays sized from chapter targets and one call per domain chapter, leaving v2 untouched", () => {
    const targets = premiumTargetsFor(v3);
    const stage2 = fusionGroupsForStage(2, v3);
    const domain = stage2.filter((group) => group.id.startsWith("domain"));
    expect(domain.map((group) => group.id)).toEqual(["domainNature", "domainLifeCycle", "domainLove", "domainMarriage", "domainWealth", "domainCareer", "domainHealth", "domainRelations"]);
    expect(domain.every((group) => group.keys.length === 1 && group.optional)).toBe(true);
    expect(fusionGroupsForStage(2, plan2).map((group) => group.id)).toContain("domainNeo");
    for (const group of [...fusionGroupsForStage(1, v3), ...stage2]) {
      const prompt = buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior, schemaInPrompt: false });
      for (const key of group.keys) {
        const section = prompt.geminiSchema.properties[key];
        if (section?.properties?.subchapters) {
          expect([key, section.properties.content, section.properties.subchapters.items.properties.start]).toEqual([key, undefined, undefined]);
          const items = section.properties.subchapters.items.properties;
          expect([key, items.body, items.paragraphs.items.description]).toEqual([key, undefined, expect.stringMatching(/약 450자, 최소 350자/)]);
          expect([key, section.properties.subchapters.minItems, items.paragraphs.minItems]).toEqual([key, councilV3SubchapterCount(targets[key], key), councilV3ParagraphCount(targets[key], key)]);
          // 🔴 2026-12-06 실호출: 문단 항목은 "약 450자" 지시에도 약 260자(회의 장은 약 190~250자)로 나왔다 — 개수는 실측 길이로 목표의 85% 이상을 채운다.
          expect(section.properties.subchapters.minItems * items.paragraphs.minItems * councilV3ItemCountChars(key)).toBeGreaterThanOrEqual(targets[key] * 0.85);
        }
        if (key === "finalVerdict") {
          expect(section.properties.rationale).toBeUndefined();
          expect([section.properties.rationaleParts.minItems, section.properties.rationaleParts.maxItems]).toEqual([16, undefined]);
        }
        if (["openingMessage", "executiveSummary", "closingMessage"].includes(key)) {
          expect(prompt.geminiSchema.properties[key]).toBeUndefined();
          expect(prompt.geminiSchema.properties[`${key}Parts`].minItems).toBe(key === "executiveSummary" ? 6 : 3);
        }
      }
    }
    const plan2Saju = buildFusionSectionGroupPrompt({ context: plan2, group: fusionGroupsForStage(1, plan2).find((group) => group.id === "saju"), priorSections: prior });
    expect(plan2Saju.geminiSchema.properties.openingMessage).toBeTruthy();
    expect(plan2Saju.geminiSchema.properties.openingMessageParts).toBeUndefined();
    expect(plan2Saju.geminiSchema.properties.sajuSection.properties.content).toBeTruthy();
    expect(plan2Saju.geminiSchema.properties.sajuSection.properties.subchapters.items.properties.paragraphs).toBeUndefined();
  });
  // 🔴 2026-12-10 진단(12-06 실호출 2회): 세 장이 두 번 다 짧았다 — 서문 42~50%·회의 장 65~77%·성향 장 60~72%.
  it("sizes the three weak chapters from their own measured lengths and steers the council debate by contested domains", () => {
    expect([councilV3SubchapterCount(4000, "natureSection"), councilV3ParagraphCount(4000, "natureSection")]).toEqual([6, 3]);
    // 🔴 12-10 실호출: 6×6 에서도 문단이 약 147자라 66% — 6×8 이면 147자로도 목표의 88%다.
    expect([councilV3SubchapterCount(8000, "integratedReading"), councilV3ParagraphCount(8000, "integratedReading")]).toEqual([6, 8]);
    expect(6 * 8 * 147).toBeGreaterThanOrEqual(8000 * 0.85);
    expect([councilV3SubchapterCount(4000, "loveSection"), councilV3ParagraphCount(4000, "loveSection")]).toEqual([4, 4]);
    // 성향 장은 소챕터마다 실제 문단 2개(평균 349자)에서 멈췄다 — 그래도 6×2×349 가 목표의 85% 를 넘는다.
    expect(6 * 2 * 349).toBeGreaterThanOrEqual(4000 * 0.85);
    // 12-06 2회차 매트릭스: timing split · work conflict → 의장 2 + 마스터 5 + 반론 2×2 = 11.
    const matrix = { domains: { timing: { status: "split", cells: {} }, work: { status: "resolved", cells: { saju: "agree", tarot: "conflict" } }, money: { status: "none", cells: {} } } };
    expect(councilMinTurns(matrix)).toBe(11);
    expect(councilMinTurns({ domains: {} })).toBe(7);
    const integration = fusionGroupsForStage(2, v3).find((group) => group.id === "integration");
    const text = buildFusionSectionGroupPrompt({ context: v3, group: integration, priorSections: v3Prior }).userPrompt;
    expect(text).toMatch(/council\.turns: \d+~14개 발언/);
    expect(text).toContain("120~200자");
  });
  // 🔴 2026-12-10 실호출: 회의 장 끝에 "~바랍니다/응원합니다" 맺음 문단이 5~6번 되풀이됐다. 통합 꼬리에만 맺음 한 번 규칙을 붙인다.
  it("asks the v3 integration group alone for a single closing paragraph", () => {
    for (const group of allGroups(v3)) {
      const text = buildFusionSectionGroupPrompt({ context: v3, group, priorSections: v3Prior }).userPrompt;
      expect([group.id, text.includes(COUNCIL_V3_INTEGRATION_CLOSING_RULE)]).toEqual([group.id, group.id === "integration"]);
    }
    for (const group of allGroups(plan2)) expect(buildFusionSectionGroupPrompt({ context: plan2, group, priorSections: prior }).userPrompt).not.toContain("맺음 문단을 여러 번");
  });
  // 🔴 2026-12-10 실호출: 이어쓰기가 약 1,100자를 한 문단으로 돌려줬다. 거부하지 않고 문장 경계에서 약 450자씩 나눈다.
  it("splits an oversized continuation paragraph at sentence boundaries and extends the last subchapter", () => {
    const sentence = (n) => `이어 쓴 ${n}번째 문장은 아직 다루지 않은 근거와 생활 장면을 함께 담아 판단 조건과 확인 신호까지 차분하게 이어 갑니다.`;
    const long = Array.from({ length: 16 }, (_, i) => sentence(i + 1)).join(" ");
    const section = { content: "첫 문단입니다.\n\n둘째 문단입니다.", subchapters: [{ title: "a", start: 0, end: 1 }, { title: "b", start: 1, end: 2 }] };
    const out = appendCouncilContinuation(section, long);
    const added = out.content.split("\n\n").slice(2);
    expect(long.length).toBeGreaterThan(1000);
    expect(added.length).toBeGreaterThanOrEqual(3);
    expect(added.every((paragraph) => paragraph.length <= 600)).toBe(true);
    expect(added.join(" ")).toBe(long);
    expect(out.subchapters[1]).toEqual({ title: "b", start: 1, end: 2 + added.length });
    const short = `${sentence(1)} ${sentence(2)}`;
    expect(appendCouncilContinuation(section, short).content.split("\n\n").slice(2)).toEqual([short]);
  });
  it("drops schema key names the model wrote into paragraph slots, keeping real prose", () => {
    const leaks = ["artKey", "questionIds", "evidenceKeys", "paragraphs[1] added note", "\"title\":"];
    expect(leaks.every(isCouncilSchemaKeyLeak)).toBe(true);
    expect(["Start small and keep going.", "The end of a cycle.", "사주 구조가 말하는 단단한 내면"].some(isCouncilSchemaKeyLeak)).toBe(false);
    const prose = (n) => `성향 장의 ${n}번째 문단은 근거와 생활 장면을 함께 씁니다.`;
    const out = assembleCouncilV3Response({
      natureSection: { title: "성향", keyPoints: ["a"], subchapters: [
        { title: "하나", paragraphs: [prose(1), prose(2), ...leaks.slice(0, 4)], questionIds: ["q1"], evidenceKeys: [], artKey: "nature" },
        { title: "둘", paragraphs: [prose(3), "artKey"], questionIds: ["q2"], evidenceKeys: [], artKey: "nature" },
      ] },
      openingMessageParts: [prose(5), "artKey", prose(6)],
    });
    expect(out.natureSection.content.split("\n\n")).toEqual([prose(1), prose(2), prose(3)]);
    expect(out.natureSection.subchapters.map(({ start, end }) => [start, end])).toEqual([[0, 2], [2, 3]]);
    expect(out.openingMessage).toBe(`${prose(5)}\n\n${prose(6)}`);
  });
  // 🔴 2026-12-06 실호출: 관계 장이 숙요 장 문단 7문장을 통째로 옮겼다(약 22%) — v2 의 85% 한도로는 남았다.
  it("drops a block copied from an earlier chapter in v3 while v2 keeps it", () => {
    const words = ["바람", "골목", "서랍", "편지", "계단", "창가", "우산", "시계", "노트", "찻잔", "화분", "열쇠", "지도", "등불", "모래", "구름", "다리", "선반", "거울", "의자", "담요", "액자", "연필"];
    const filler = (seed, step, length) => Array.from({ length }, (_, i) => `${seed}에서 ${[1, 2, 3, 4, 5].map((k) => words[(i * step + k * (step + 3) + seed.length) % words.length]).join(" ")}을 차례로 적어 둡니다.`).join(" ");
    const copied = ["관계에서는 상대의 속도를 먼저 살피고 내 결정을 서두르지 않는 편이 오래 가는 관계를 만드는 바탕이 됩니다.", "의견이 갈릴 때 내 논리를 바로 관철하려 하면 상대는 방어적인 태도를 취하거나 거리를 두기 쉽습니다."].join(" ");
    const build = () => ({ sukuyoSection: { content: `${filler("숙요", 7, 12)}

${copied}`, keyPoints: ["가", "나", "다"] }, relationsSection: { content: `${filler("관계", 11, 14)}

${copied}` } });
    const v2Composed = build();
    scrubFusionPlan2Assembly(v2Composed, plan2);
    expect(v2Composed.relationsSection.content).toContain(copied);
    const v3Composed = build();
    scrubFusionPlan2Assembly(v3Composed, v3);
    expect(v3Composed.sukuyoSection.content).toContain(copied);
    expect(v3Composed.relationsSection.content).not.toContain(copied);
  });
  // 🔴 2026-12-04 실호출: 통합 묶음이 Flash 400 "too many states". 실제 근거 키 이름·개수로 v3 전송 스키마를 잰다.
  it("keeps every v3 schema under the council enum budget with only the speaker enum on the council", () => {
    const keys = { saju: ["usefulGod", "unfavorableGod", "majorLuck", "yearlyLuck", "natalInteractions", "seasonalBalance", "gyeokguk", "hiddenStemExposures"], ziwei: ["palaces", "lifePalace", "bodyPalace", "fourTransformations", "majorLuck", "minorLuck", "yearlyLuck", "sanFangSiZheng", "bureau"], vedic: ["lagna", "moon", "moonNakshatra", "houses", "transits", "dasha"], sukuyo: ["birth", "target", "targetDate", "dayFortune"], astrology: ["planets", "houseCusps", "houseSystem", "aspects", "ascendant", "midheaven", "transits"] };
    const real = { ...v3, systems: { ...Object.fromEntries(Object.entries(keys).map(([system, list]) => [system, { expertEvidence: Object.fromEntries(list.map((key) => [key, "값"])) }])), tarot: { cards: [1, 2, 3, 4, 5, 6].map((n) => ({ name: `카드${n}`, orientation: "upright", positionKey: `p${n}`, meaningSummary: "시작" })) } } };
    for (const group of allGroups(real)) {
      const prompt = buildFusionSectionGroupPrompt({ context: real, group, priorSections: v3Prior, schemaInPrompt: false });
      expect([group.id, fusionGeminiSchemaIssues(prompt.geminiSchema, { enumCharBudget: FUSION_COUNCIL_V3_ENUM_CHAR_BUDGET })]).toEqual([group.id, []]);
      const council = prompt.geminiSchema.properties.council;
      if (!council) continue;
      expect(council.properties.turns.minItems).toBeUndefined();
      expect(council.properties.turns.items.properties.domain.enum).toBeUndefined();
      expect(council.properties.split.items.properties.domain.enum).toBeUndefined();
      expect(prompt.userPrompt).toContain("saju.expertEvidence.gyeokguk");
    }
  });
});

describe("v3 is pinned on new contexts only", () => {
  const capture = () => jest.fn(async () => ({ result: {}, deliverable: false, generationSource: "gemini_partial" }));
  const contextBuilder = async () => ({ ok: true, context: { version: FUSION_EXPERT_VERSION, birthTimeKnown: true, reportVersion: FUSION_PREMIUM_V2 } });
  const request = (generator, extra = {}) => generateFusionFortuneRequest({ input: { birthDate: "1995-04-18", birthTime: "08:30", calendarType: "solar", gender: "female", topic: "삶", concern: "", reportVersion: FUSION_PREMIUM_V2 }, userId: "u", requestId: `r-${Math.random()}`, store: createMemoryFusionFortuneStore(), resolvePaidAccess: async () => ({ ok: true }), contextBuilder, generator, ...extra });
  it("pins with the flag on, never by default, and never on a saved context", async () => {
    const off = capture(); await request(off);
    expect(off.mock.calls[0][0].context.councilVersion).toBeUndefined();
    const on = capture(); await request(on, { env: { FUSION_COUNCIL_V3_ENABLED: "true" } });
    expect(on.mock.calls[0][0].context.councilVersion).toBe(FUSION_PREMIUM_V3);
    const resumed = capture(); await request(resumed, { env: { FUSION_COUNCIL_V3_ENABLED: "true" }, priorSnapshot: { context: { version: FUSION_EXPERT_VERSION, birthTimeKnown: true, reportVersion: FUSION_PREMIUM_V2 } } });
    expect(resumed.mock.calls[0][0].context.councilVersion).toBeUndefined();
  });
});

describe("council evidence is stored and reused", () => {
  const withOpinions = (claimSuffix = "") => Object.fromEntries(systems.map((s) => [`${s}Section`, normalizeSectionOpinions({ title: s, opinions: [opinion(s, { claim: opinion(s).claim + claimSuffix })] }, s, v3)]));
  it("reuses a stored value from the same opinions and rebuilds when they change", () => {
    const result = withOpinions();
    const stored = buildFusionCouncilEvidence(v3, result);
    expect(stored.opinions.length).toBe(systems.length);
    expect(fusionCouncilEvidenceFor(v3, { ...result, councilEvidence: stored })).toBe(stored);
    const changed = withOpinions(" 지금");
    const rebuilt = fusionCouncilEvidenceFor(v3, { ...changed, councilEvidence: stored });
    expect(rebuilt).not.toBe(stored);
    expect(rebuilt.sourceKey).not.toBe(stored.sourceKey);
    expect(fusionCouncilEvidenceFor(v3, changed)).toEqual(rebuilt);
  });
  it("forces opinion ownership and drops unsafe claims without failing", () => {
    const section = normalizeSectionOpinions({ opinions: [opinion("saju", { system: "ziwei" }), opinion("saju", { claim: "위험한 주장" })] }, "saju", v3, undefined, { isUnsafe: (line) => line.includes("위험") });
    expect(section.opinions).toHaveLength(1);
    expect(section.opinions[0].system).toBe("saju");
  });
});

describe("council parse and fallback", () => {
  const turn = (speaker, line, domain = "work") => ({ speaker, domain, line, evidenceIds: [] });
  it("keeps master turns, ends with the chair and validates speakers", () => {
    const { council } = normalizeFusionCouncil({ turns: [turn("neo", "준비가 먼저입니다."), turn("yeoni", "나는 지금 움직여도 된다고 봐요."), turn("saju", "잘못된 화자")], consensus: "준비 범위를 정하고 작게 시험합니다.", split: [] }, { context: v3 });
    expect(council.turns.map((item) => item.speaker)).toEqual(["neo", "yeoni", "chair"]);
    expect(council.version).toBe(FUSION_PREMIUM_V3);
  });
  it("excludes Musung from love, marriage and health", () => {
    const { council, issues } = normalizeFusionCouncil({ turns: [turn("musung", "연인과의 혼인은 미루게.", "relationship"), turn("musung", "몸을 먼저 챙기게.", "health"), turn("musung", "자리를 지키게.", "work"), turn("neo", "준비가 먼저입니다.")], consensus: "준비부터 합니다." }, { context: v3 });
    expect(council.turns.filter((item) => item.speaker === "musung")).toHaveLength(1);
    expect(issues.filter((issue) => issue.endsWith("musung_excluded"))).toHaveLength(2);
  });
  it("returns null when it cannot be a council", () => {
    expect(normalizeFusionCouncil(undefined, { context: v3 }).council).toBeNull();
    expect(normalizeFusionCouncil({ turns: [turn("neo", "하나뿐")], consensus: "정리" }, { context: v3 }).council).toBeNull();
    expect(normalizeFusionCouncil({ turns: [turn("neo", "가"), turn("yun", "나")], consensus: "" }, { context: v3 }).council).toBeNull();
  });
});

describe("neo v3 voice", () => {
  it("speaks in 존댓말 with '당신' while v2 neo stays unchanged", () => {
    const text = fusionCouncilVoiceText("neo", ["domainNeo"], "ko");
    expect(text).toContain("존댓말");
    expect(text).toContain("'당신'");
    expect(fusionVoiceText("neo", ["domainNeo"], "ko")).toContain(FUSION_VOICE_KO.neo);
    expect(fusionCouncilVoiceText("yun", ["domainYun"], "ko")).toBe(fusionVoiceText("yun", ["domainYun"], "ko"));
    expect(fusionCouncilVoiceDrift("neo", "당신은 준비를 먼저 합니다.")).toEqual([]);
  });
});

describe("v3 mock generation delivers with and without a council", () => {
  const SEP = "\n\n";
  function payload(group, context, { council, unsafe = "", ratio = 0, bodies = false } = {}) {
    const out = {};
    const prose = (seed, n) => { const lines = []; for (let i = 0; lines.join("\n\n").length < n; i++) lines.push(`${seed}의 ${i}번째 장면에서는 준비와 책임의 근거를 살펴 역할을 나누고, 비교한 조건을 기록하여 스스로 확인할 다음 행동을 정합니다.`); return lines.join("\n\n"); };
    for (const key of group.keys) {
      if (key === "visualization") continue;
      if (key === "consultationPlan") { out[key] = { version: FUSION_PREMIUM_VERSION, question: "이직 전에 무엇을 확인할까요?", questions: [{ id: "q1", title: "성향" }, { id: "q2", title: "조건" }, { id: "q3", title: "준비" }] }; continue; }
      if (key === "title" || key === "shareText") { out[key] = "내 선택의 기준"; continue; }
      const r = typeof ratio === "object" ? ratio[key] ?? ratio.default : ratio;
      const content = prose(key, r ? Math.round((premiumTargetsFor(context)[key] || 100) * r) : targets[key] || 100);
      if (key === "finalVerdict") { out[key] = { headline: "조건부터 확인해요", confidence: 0, rationale: content, systemVerdicts: systems.map((id) => ({ key: id, stance: "conditional", note: "준비할 조건을 확인해요" })), doNow: ["기록하기", "비교하기", "확인하기"], avoid: ["재촉하기", "과장하기"] }; continue; }
      if (!key.endsWith("Section") && !["integratedReading", "timingAndAction"].includes(key)) { out[key] = content; continue; }
      const system = group.systems[0] || "saju";
      const refs = fusionEvidenceReferences(system, context.systems[system]);
      const count = content.split("\n\n").length;
      out[key] = { title: "질문에 맞춘 " + key, content, keyPoints: ["준비의 범위", "책임의 조건", "행동의 기준"], subchapters: Array.from({ length: 4 }, (_, i) => ({ title: `${key} ${i + 1}번째 확인`, start: Math.floor(i * count / 4), end: Math.floor((i + 1) * count / 4), questionIds: [`q${i % 3 + 1}`], evidenceKeys: refs, artKey: system })), signals: [{ domain: "work", period: "current", stance: "adapt", summary: "준비할 조건을 확인해요", evidenceKeys: refs }], luckyActions: ["기록", "비교", "확인"], cautionPatterns: ["재촉", "과장", "단정"] };
      if (group.stage === 1) out[key].opinions = [opinion(system, unsafe ? { claim: `상대는 ${unsafe}` } : {}), opinion(system)];
      if (bodies) {
        const paragraphs = content.split(SEP);
        out[key].subchapters = out[key].subchapters.map(({ start, end, ...meta }) => (bodies === "paragraphs" ? { ...meta, paragraphs: paragraphs.slice(start, end) } : { ...meta, body: paragraphs.slice(start, end).join(SEP) }));
        delete out[key].content;
      }
    }
    if (bodies && out.finalVerdict) {
      const paragraphs = out.finalVerdict.rationale.split(SEP);
      out.finalVerdict.rationaleParts = [0, 1, 2].map((i) => paragraphs.slice(Math.floor(i * paragraphs.length / 3), Math.floor((i + 1) * paragraphs.length / 3)).join(SEP));
      delete out.finalVerdict.rationale;
    }
    for (const key of bodies === "paragraphs" ? ["openingMessage", "executiveSummary", "closingMessage"] : []) {
      if (typeof out[key] !== "string") continue;
      out[`${key}Parts`] = out[key].split(SEP);
      delete out[key];
    }
    if (group.id === "integration" && council) out.council = council;
    return out;
  }
  async function runBook(options, continuation = () => ({ ok: false, error: "not_mocked" }), { seed = {}, deadlineStartAt } = {}) {
    let prior = {}; const attempts = { ...seed }; let generated; const requests = [];
    for (const stage of [1, 2]) for (let wave = 0; wave < 14; wave++) {
      requests.push([]);
      generated = await generateFusionFortuneWithRealLLM({ context: v3, stage, requestId: "v3", env, priorResult: prior, deadlineStartAt: deadlineStartAt?.(), priorSnapshot: { attempts: { ...attempts } },
        onCheckpoint: async (result) => { prior = { ...prior, ...result }; },
        onAttempt: async (id) => { attempts[id] = (attempts[id] || 0) + 1; return attempts[id]; },
        providerCall: async (_env, prompt, opts) => {
          if (opts.logContext.continuation) { requests.at(-1).push(opts.logContext.continuation); return continuation(opts.logContext.continuation, prompt, opts); }
          const group = allGroups(v3).find((item) => item.id === opts.logContext.sectionGroup);
          return { ok: true, text: JSON.stringify(payload(group, v3, options)), provider: "gemini", model: opts.model };
        } });
      prior = generated.result;
      if (generated.deliverable) break;
    }
    return Object.assign(generated, { attempts, requests });
  }
  const council = { turns: [{ speaker: "neo", domain: "work", line: "준비가 먼저입니다. 범위를 정하십시오.", evidenceIds: ["saju.expertEvidence.theme"] }, { speaker: "yeoni", domain: "work", line: "카드는 시작을 말해요. 상대는 반드시 돌아온다.", evidenceIds: [] }, { speaker: "yun", domain: "work", line: "별의 흐름도 준비 쪽이에요.", evidenceIds: ["vedic.expertEvidence.theme"] }, { speaker: "chair", line: "준비를 끝내고 작게 시험합니다.", evidenceIds: [] }], consensus: "준비 범위를 정하고 작게 시험합니다.", split: [] };
  it("stores council, evidence and opinions, dropping unsafe lines", async () => {
    const generated = await runBook({ council, unsafe: "반드시 돌아온다" });
    expect(generated.deliverable).toBe(true);
    expect(generated.result.council.turns.map((item) => item.speaker)).toEqual(["neo", "yun", "chair"]);
    expect(generated.result.councilEvidence.opinions.length).toBeGreaterThan(0);
    expect(generated.result.integratedReading.content).toBeTruthy();
    expect(JSON.stringify(generated.result)).not.toContain("반드시 돌아온다");
  });
  it.each([[true], ["paragraphs"]])("assembles subchapter bodies (%s) and verdict/summary parts into content and rationale", async (bodies) => {
    const generated = await runBook({ council, bodies });
    expect(generated.deliverable).toBe(true);
    for (const key of ["sajuSection", "integratedReading", "wealthSection"]) {
      const section = generated.result[key];
      expect([key, typeof section.content]).toEqual([key, "string"]);
      expect(section.content.length).toBeGreaterThan(500);
      expect(fusionSubchapters(section).length).toBe(4);
      expect(JSON.stringify(section.subchapters)).not.toContain('"body"');
    }
    expect(generated.result.finalVerdict.rationale.length).toBeGreaterThan(500);
    expect(generated.result.finalVerdict.rationaleParts).toBeUndefined();
    for (const key of ["openingMessage", "executiveSummary", "closingMessage"]) {
      expect([key, typeof generated.result[key], generated.result[`${key}Parts`]]).toEqual([key, "string", undefined]);
      expect(generated.result[key].length).toBeGreaterThan(200);
    }
  });
  it("falls back to the v2 body when the council is missing", async () => {
    const generated = await runBook({});
    expect(generated.deliverable).toBe(true);
    expect(generated.result.council).toBeUndefined();
    expect(generated.result.integratedReading.content).toBeTruthy();
  });
  const extra = (key) => ({ ok: true, provider: "gemini", model: "flash", text: JSON.stringify({ content: Array.from({ length: 12 }, (_, i) => `${key} 이어쓰기 ${i}번째 장면에서는 새 조건 ${i}개를 비교하고 기록해 확인 기준을 세웁니다.`).join("\n\n") }) });
  it("continues one short field once per order, never on re-entry", async () => {
    const generated = await runBook({ council, ratio: 0.4 }, (key, prompt, opts) => {
      expect(prompt).toContain(`[이어쓰기 — ${key}]`);
      expect(opts.responseSchema.properties.content).toBeTruthy();
      return extra(key);
    });
    const continued = generated.requests.flat();
    expect(generated.deliverable).toBe(true);
    expect(continued.length).toBe(1);
    expect(Math.max(...generated.requests.map((keys) => keys.length))).toBeLessThanOrEqual(1);
    for (const key of continued) {
      expect(generated.attempts[`cont-${key}`]).toBe(1);
      expect(generated.result[key].content).toContain(`${key} 이어쓰기 11번째`);
      expect(fusionSubchapters(generated.result[key]).length).toBe(4);
    }
    const again = await generateFusionFortuneWithRealLLM({ context: v3, stage: 2, requestId: "v3", env, priorResult: generated.result, priorSnapshot: { attempts: generated.attempts },
      onCheckpoint: async () => {}, onAttempt: async () => 1,
      providerCall: async (_env, _prompt, opts) => { throw new Error(`unexpected call ${opts.logContext.continuation || opts.logContext.sectionGroup}`); } });
    expect(again.deliverable).toBe(true);
  });
  it("picks the largest deficit below the floor first and sizes output tokens to the deficit", async () => {
    // 비율 순(health 0.3 → nature 0.45)과 부족분 순(integratedReading 2,000자 → health 1,500자)이 갈리게 만든다.
    const ratio = { default: 0.9, integratedReading: 0.55, natureSection: 0.45, healthSection: 0.3 };
    const budgets = [];
    const generated = await runBook({ council, ratio }, (key, prompt, opts) => {
      const need = Number(prompt.match(/약 ([\d,]+)자 더/)[1].replace(/,/g, ""));
      budgets.push(opts.maxOutputTokens);
      expect(opts.maxOutputTokens).toBe(Math.min(16384, tokensRequiredForChars(need) + FUSION_PREMIUM_THINKING));
      return extra(key);
    });
    expect(generated.requests.flat()).toEqual(["integratedReading"]);
    expect(budgets).toHaveLength(1);
    expect(budgets.every((value) => value <= 16384)).toBe(true);
  });
  it("counts stored continuation reservations across re-entry and stops at the order limit", async () => {
    const generated = await runBook({ council, ratio: 0.4 }, (key) => { throw new Error(`unexpected continuation ${key}`); }, { seed: { "cont-sajuSection": 1, "cont-ziweiSection": 1 } });
    expect(generated.deliverable).toBe(true);
    expect(generated.requests.flat()).toEqual([]);
  });
  it("logs a deadline skip instead of failing the order", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const generated = await runBook({ council, ratio: 0.4 }, (key) => { throw new Error(`unexpected continuation ${key}`); }, { deadlineStartAt: () => Date.now() - 25000 });
      expect(generated.deliverable).toBe(true);
      expect(generated.requests.flat()).toEqual([]);
      expect(warn.mock.calls.some(([tag]) => tag === "[fusion-council-continuation-skipped]")).toBe(true);
    } finally { warn.mockRestore(); }
  });
  it("keeps the original field when a continuation fails", async () => {
    const generated = await runBook({ council, ratio: 0.4 }, () => ({ ok: false, error: "LLM_GENERATION_TIMEOUT" }));
    expect(generated.deliverable).toBe(true);
    for (const key of generated.requests.flat()) expect(generated.result[key].content).not.toContain("이어쓰기");
  });
});
