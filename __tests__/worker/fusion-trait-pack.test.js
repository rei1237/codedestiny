/** @jest-environment node */
// 초융합 성향 묶음(2026-12-17 2-3a): 새 한국어 상담만 성향 프로필 2판과 answer-voice-v6 을 쓰고, 시작한 상담은 저장본 그대로 끝난다.
import { describe, expect, it, jest } from "@jest/globals";
import { FUSION_PREMIUM_VERSION, FUSION_PREMIUM_V2, FUSION_PREMIUM_TARGETS_V2 as targets } from "../../lib/fusion-premium-report.js";
import { settleRecognitionRequest } from "../../lib/fortune/consultation-counsel.mjs";
import { findTraitInText } from "../../worker/lib/trait-profile/frame.js";
import { FUSION_EXPERT_VERSION, fusionEvidenceReferences } from "../../worker/lib/fusion-expert-contract.js";
import { buildFusionSectionGroupPrompt, fusionGroupsForStage } from "../../worker/lib/fusion-fortune-prompt.js";
import { __fusionShinsalTestUtils, createMemoryFusionFortuneStore, generateFusionFortuneRequest, generateFusionFortuneWithRealLLM } from "../../worker/lib/fusion-fortune.js";
import { selectSajuAuthority } from "../../worker/lib/saju-authority-consumer.js";
import { calculateZiweiAiChart } from "../../worker/lib/ziwei-ai-chart.js";

const { buildFusionGroupCallPrompt, estimateFusionPromptTokens } = __fusionShinsalTestUtils;
const names = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];
const pillars = Object.fromEntries(Object.entries({ year: "庚午", month: "辛巳", day: "庚辰", hour: "辛巳" }).map(([pos, ganji]) => [pos, { stem: ganji[0], branch: ganji[1] }]));
const sajuAuthority = selectSajuAuthority(pillars, { enabled: true });
const systems = { ...Object.fromEntries(names.map((name) => [name, { evidence: ["근거"], expertEvidence: { core: { value: "계산 근거" } } }])),
  saju: { evidence: ["근거"], expertEvidence: { core: { value: "계산 근거" } }, sajuAuthority },
  tarot: { cards: ["current", "inner", "obstacle", "external", "choice", "action"].map((positionKey, n) => ({ cardId: `c${n}`, name: `카드${n}`, orientation: "upright", positionKey, meaningSummary: "뜻" })) } };
const base = { version: FUSION_EXPERT_VERSION, reportVersion: FUSION_PREMIUM_V2, locale: "ko", birthTimeKnown: true, birthPlaceKnown: true, topic: "이직", customerQuestion: "이직해도 될까요?", systems };
const llm = { ENABLE_FUSION_FORTUNE_REAL_LLM: "true", ALLOW_FUSION_FORTUNE_REAL_LLM: "true", GEMINIF_API_KEY: "mock-only", GEMINI_CONTEXT_CACHE: "false", CONSULTATION_ANSWER_VOICE_V1: "true", FUSION_GROUP_PLAN_V2_ENABLED: "true" };
const on = { ...llm, TRAIT_PROFILE_V2: "fusion", NATAL_TRAIT_FACTS_V1: "fusion", SAJU_GYEOKGUK_AUTHORITY_V2: "true" }, off = { ...on, TRAIT_PROFILE_V2: "" };
const now = new Date("2026-12-17T00:00:00Z");
const plan = { version: FUSION_PREMIUM_VERSION, question: "이직 전에 볼 것", questions: [1, 2, 3].map((n) => ({ id: `q${n}`, title: `질문 ${n}` })) };
const input = { birthDate: "1990-05-15", birthTime: "10:30", calendarType: "solar", gender: "female", topic: "이직", concern: "이직해도 될까요?", reportVersion: FUSION_PREMIUM_V2,
  contextVersion: 2, birthPlace: { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" } };
// 계산기가 원본 차트를 건네는 자리까지 흉내 낸다.
const contextBuilder = async (_input, options) => {
  options.onTraitSource?.("saju", { pillars, sajuAuthority });
  options.onTraitSource?.("ziwei", calculateZiweiAiChart({ birthInfo: { birthDate: input.birthDate, birthTime: input.birthTime, calendarType: "solar", gender: "female" } }, { year: 2026 }));
  return { ok: true, context: structuredClone(base) };
};
async function start(env, extra = {}) {
  let snapshot;
  const generator = jest.fn(async () => ({ result: {}, deliverable: false, generationSource: "gemini_partial" }));
  await generateFusionFortuneRequest({ input, userId: "u", requestId: `p-${Math.random()}`, store: createMemoryFusionFortuneStore(), resolvePaidAccess: async () => ({ ok: true }), contextBuilder, generator, env, now, onSnapshot: async (value) => { snapshot = value; }, ...extra });
  return { context: generator.mock.calls[0][0].context, snapshot };
}
const groupsOf = (context) => [...fusionGroupsForStage(1, context), ...fusionGroupsForStage(2, context)];
const call = (context, group, env = on) => buildFusionGroupCallPrompt({ context, group, priorSections: { consultationPlan: plan }, referenceDate: now, env });

describe("fusion trait pack", () => {
  it("is stored once on a new Korean session and replaces the first-edition lines", async () => {
    const { context, snapshot } = await start(on);
    expect(context.answerVoice).toBe("answer-voice-v6");
    expect(context.traitLines).toBeUndefined();
    expect(context.traitPack.systems).toEqual(["saju", "ziwei"]);
    expect(snapshot.context.traitPack).toEqual(context.traitPack);
    // 재개는 스위치가 꺼져도 저장본 그대로다.
    expect((await start(off, { priorSnapshot: snapshot })).context).toEqual(snapshot.context);
  });

  it("leaves every earlier session, other languages and a switched-off service on the old prompt", async () => {
    const old = (await start(off)).context;
    expect(old.traitPack).toBeUndefined();
    expect(old.answerVoice).toBe("answer-voice-v5");
    expect(old.traitLines[0]).toBe("[타고난 성향 근거]");
    for (const extra of [{ priorSnapshot: { context: old } }, { input: { ...input, locale: "en" } }]) expect((await start(on, extra)).context.traitPack).toBeUndefined();
    for (const group of groupsOf(old)) {
      const before = buildFusionSectionGroupPrompt({ context: old, group, priorSections: { consultationPlan: plan }, schemaInPrompt: false, referenceDate: now });
      const after = call(old, group);
      expect([after.systemPrompt, after.userPrompt]).toEqual([before.systemPrompt, before.userPrompt]);
      expect(settleRecognitionRequest({ systemPrompt: after.systemPrompt, prompt: after.userPrompt }).prompt).toBe(after.userPrompt);
    }
  });

  it("puts each chapter's own trait in the group tail, keeps one shared prefix and stays within the former length", async () => {
    const { context } = await start(on), old = (await start(off)).context;
    const size = (prompt) => estimateFusionPromptTokens(prompt.systemPrompt) + estimateFusionPromptTokens(prompt.userPrompt) + estimateFusionPromptTokens(JSON.stringify(prompt.geminiSchema));
    for (const stage of [1, 2]) {
      const prompts = fusionGroupsForStage(stage, context).map((group) => [group, call(context, group)]);
      expect(new Set(prompts.map(([, prompt]) => prompt.promptPrefix)).size).toBe(1);
      for (const [group, prompt] of prompts) {
        expect(prompt.promptPrefix).not.toContain("[타고난 성향");
        for (const key of Object.keys(context.traitPack.rows)) expect(prompt.userPrompt.includes(context.traitPack.rows[key].lines[1])).toBe(group.keys.includes(key));
        expect(size(prompt)).toBeLessThanOrEqual(Math.max(47_500, size(call(old, group, off))));
      }
    }
    const saju = call(context, groupsOf(context)[0]);
    const settled = settleRecognitionRequest({ systemPrompt: saju.systemPrompt, prompt: saju.userPrompt });
    expect(settled.prompt).toContain("타고난 성향 근거에서 나오는 버릇과 마음은 현재형으로 분명히 말한다.");
    expect(settled.prompt).not.toContain("생활 장면은 가정임을 밝혀");
  });

  it("fills only the missing traits after every check, inside the first paragraph", async () => {
    const { context } = await start(on);
    const prose = (seed, n) => { const lines = []; for (let i = 0; lines.join("\n\n").length < n; i++) lines.push(`${seed}의 ${i}번째 장면에서는 준비와 책임의 근거를 살펴 역할을 나누고 비용과 일정을 ${i}단계로 확인한 뒤 ${seed}에 맞는 행동을 정합니다.`); return lines.join("\n\n"); };
    const payload = (group) => Object.fromEntries(group.keys.filter((key) => key !== "visualization").map((key) => {
      if (key === "consultationPlan") return [key, plan];
      if (key === "title" || key === "shareText") return [key, "내 선택의 기준"];
      const content = prose(key, targets[key] || 100);
      if (key === "finalVerdict") return [key, { headline: "조건부터 확인해요", confidence: 0, rationale: content, systemVerdicts: names.map((id) => ({ key: id, stance: "conditional", note: "준비 조건을 함께 봅니다." })), doNow: ["기록하기", "비교하기", "확인하기"], avoid: ["재촉하기", "과장하기"] }];
      if (!key.endsWith("Section") && !["integratedReading", "timingAndAction"].includes(key)) return [key, content];
      const system = group.systems[0] || "saju", refs = fusionEvidenceReferences(system, context.systems[system]), count = content.split("\n\n").length;
      return [key, { title: `질문에 맞춘 ${key}`, content, keyPoints: ["준비의 범위", "책임의 조건", "행동의 기준"], ...(key === "timingAndAction" ? { luckyActions: ["기록하기", "비교하기", "확인하기"], cautionPatterns: ["재촉하기", "과장하기", "미루기"] } : {}), subchapters: [{ title: `${key} 흐름`, start: 0, end: count, questionIds: ["q1"], evidenceKeys: refs.slice(0, 1), artKey: system }],
        ...(group.stage === 1 ? { signals: [{ domain: "work", period: "current", stance: "adapt", summary: "준비부터 한다", evidenceKeys: refs.slice(0, 1) }] } : {}) }];
    }));
    let result = {};
    for (const stage of [1, 2]) {
      const attempts = {};
      for (let wave = 0; wave < 12; wave++) {
        const generated = await generateFusionFortuneWithRealLLM({ context, stage, requestId: "trait", env: on, now, priorResult: result, priorSnapshot: { attempts: { ...attempts } },
          onCheckpoint: async (value) => { result = { ...result, ...value }; }, onAttempt: async (id) => (attempts[id] = (attempts[id] || 0) + 1),
          providerCall: async (_env, _prompt, options) => ({ ok: true, text: JSON.stringify(payload(groupsOf(context).find((item) => item.id === options.logContext.sectionGroup))), provider: "gemini", model: options.model }) });
        result = generated.result;
        if (generated.deliverable) break;
      }
    }
    const row = context.traitPack.rows.openingMessage;
    expect(result.openingMessage.startsWith("먼저 어떤 분인지부터 말할게요.")).toBe(true);
    expect(findTraitInText(row.facts[0], result.openingMessage).present).toBe(true);
    for (const key of ["sajuSection", "ziweiSection", "careerSection"].filter((name) => context.traitPack.rows[name])) {
      expect(findTraitInText(context.traitPack.rows[key].facts[0], result[key].content).steps.length).toBeGreaterThan(1);
      // 문단 수가 그대로라 소챕터 범위가 맞는다.
      expect(result[key].content.split("\n\n")).toHaveLength(result[key].subchapters.at(-1).end);
    }
    expect(result.sukuyoSection.content.startsWith("sukuyoSection의 0번째 장면")).toBe(true);
  });
});
