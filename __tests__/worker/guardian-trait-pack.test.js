/** @jest-environment node */
// 연이·네오 운명 상담 성향 묶음(2026-12-17 2-3a): 새 한국어 유료 상담만 성향 프로필 2판과 answer-voice-v6 을 쓴다.
import { describe, expect, it } from "@jest/globals";
import { createHash } from "node:crypto";
import { settleRecognitionRequest } from "../../lib/fortune/consultation-counsel.mjs";
import { GEMINI_INPUT_TOKEN_HARD_LIMIT } from "../../lib/gemini-input-token-limit.mjs";
import { __guardianShinsalTestUtils as utils, generateGuardianFortuneWithRealLLM } from "../../worker/lib/guardian-fortune-llm.js";
import { calculateLifeBookAiSaju } from "../../worker/lib/life-book-ai-saju.js";
import { seedGuardianPaidNarrative } from "../../worker/lib/guardian-paid-delivery.js";

const { buildGuardianFortuneCallPrompt: build, estimateGuardianPromptTokens: tokens, supplementGuardianTraits: supplement } = utils;
const env = { NODE_ENV: "test", SAJU_GYEOKGUK_AUTHORITY_V2: "true", NATAL_TRAIT_FACTS_V1: "guardian", TRAIT_PROFILE_V2: "guardian", CONSULTATION_ANSWER_VOICE_V1: "true" };
const off = { ...env, TRAIT_PROFILE_V2: "" };
const person = { birthDate: "1990-05-15", birthTime: "10:30", hasBirthTime: true, calendarType: "solar", gender: "female", topic: "money_work", mode: "yeoni", locale: "ko", targetDate: "2026-12-17", concern: "이직해도 될까요?",
  birthPlace: { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" } };
// Match the saved consultation year when generating the annual rows for the prompt fixtures.
const calculators = { saju: birth => calculateLifeBookAiSaju(birth, { year: Number(person.targetDate.slice(0, 4)) }) };
const seed = (category, flags = env, extra = {}) => seedGuardianPaidNarrative(flags, { ...person, category, ...extra }, "u", undefined, { tarotSeed: "fixed", env: flags, calculators });
const call = (state, flags = env, extra = {}) => build({ input: state.input, context: state.context, env: flags, singleAttempt: true, acceptShortDraft: true, ...extra });
// 기준 커밋 b4a46ba2e1 에서 잰 지시문. 시작한 상담과 예전 방식의 지시문은 한 글자도 바뀌지 않는다.
const EXPECTED = { saju: "8e25f8a16b7ad2b7", ziwei: "55ba6e33f34cd8cc", tarot: "f8d016fe7445026b" };
const body = { title: "상담", openingLine: "지금은 움직일 때예요.", innerState: "질문에 대한 마음을 살펴요.", coreReading: "일의 흐름을 살펴보면 지금은 자리를 옮길 준비를 시작하기에 알맞은 때예요.", topicAdvice: "이번 주에 조건표를 한 장 만들어 새 자리와 지금 자리를 나란히 적어 보세요.", cautionPattern: "서두르지 마세요.", luckyAction: "아침에 메모하세요.",
  evidenceLines: ["근거 하나", "근거 둘", "근거 셋"], followUpQuestions: ["질문 하나", "질문 둘", "질문 셋"], premiumCta: { reason: "" }, shareText: "상담" };

describe("guardian trait pack", () => {
  it.each(["saju", "ziwei", "vedic", "astrology", "tarot"])("%s: a new Korean turn opens on the person and answers right after", async (category) => {
    const state = await seed(category), pack = state.context.traitPack;
    expect(pack.opening).toBe("innerState");
    expect(state.context.traitLines).toBeUndefined();
    const prompt = call(state), sent = settleRecognitionRequest({ systemPrompt: prompt.systemPrompt, prompt: prompt.userPrompt });
    expect(sent.systemPrompt).toContain("answer-voice-v6");
    for (const id of ["innerState", "coreReading"]) if (pack.rows[id]) expect(sent.prompt).toContain(pack.rows[id].lines[1]);
    expect(sent.prompt).toContain("openingLine은 이 사람을 알아보는 한 문장으로 열고 바로 질문에 대한 답을 분명히 말한다.");
    for (const gone of ["첫 두 문장 안에 분명히 말한다", "openingHook이 짚은", "이렇게 하면 도움이 돼요'로"]) expect(`${sent.systemPrompt}${sent.prompt}`).not.toContain(gone);
    // 카드는 지금의 태도다.
    if (category === "tarot") { expect(sent.prompt).not.toContain("이 사람의 타고난 성향을"); expect(sent.prompt).toContain("[카드가 비추는 지금의 태도]"); }
    // 시작한 상담은 스위치가 꺼져도 같은 지시문으로 끝난다.
    expect(call(state, off)).toEqual(prompt);
  });

  it("keeps the old prompt byte for byte for earlier records, other languages and a switched-off service", async () => {
    const hash = (prompt) => createHash("sha256").update(`${prompt.systemPrompt}\n${prompt.userPrompt}`).digest("hex").slice(0, 16);
    const before = {};
    for (const category of Object.keys(EXPECTED)) before[category] = hash(call(await seed(category, off), off));
    expect(before).toEqual(EXPECTED);
    const old = await seed("saju", off);
    expect(old.context.traitPack).toBeUndefined();
    expect(old.context.traitLines[0]).toBe("[타고난 성향 근거]");
    expect(call(old)).toEqual(call(old, off));
    expect((await seed("saju", env, { locale: "en" })).context.traitPack).toBeUndefined();
  });

  // 2-6c·2-6d(2026-12-18): 새 묶음에만 지시문 판을 저장한다. 장면 한 번(7), '해도 될까'에 판단 먼저(9), 사주 시기의 충·합(8).
  // 판이 없는 저장본의 지시문은 2-6c 직전 origin/main(1b73d0ec38)에서 잰 해시와 같다.
  const COUNSEL_BEFORE = { saju: "4b0a6c468c572838", ziwei: "71c4463f0f8c5a37", astrology: "533456a495aacb51", tarot: "dd166b57ab4d9df2" };
  it.each(Object.keys(COUNSEL_BEFORE))("%s: new records pin the counsel lines, and records started before keep their prompt byte for byte (2-6c, 2-6d)", async (category) => {
    const state = await seed(category), prompt = call(state).userPrompt;
    const once = "장면 문장은 innerState 첫 문단에서 한 번만 쓴다", old = "openingLine은 이 대표 성향의 장면 한 문장으로 열고 바로 답한다";
    const verdict = "openingLine 첫 문장의 앞머리에서 '해도 된다'·'아직은 이르다'·'이 조건이면 된다' 가운데 하나로 판단부터 말한다";
    const invent = "상담자가 말하지 않은 상대·사건·관계 상태(예: 연락이 느린 상대, 이미 시작한 만남, 다툰 동료)를 지어내 조언하지 않는다";
    const clash = "natalInteractions에 있는 충·합·형·파·해 가운데 일주·월주 지지와 맺는 것을 시기 판단의 첫 근거로 쓴다";
    expect(state.context.traitPack.counsel).toBe("guardian-counsel-20261218");
    for (const line of [once, verdict, invent]) expect(prompt).toContain(line);
    expect(prompt.includes(clash)).toBe(category === "saju");
    expect(prompt).not.toContain(old);
    const { counsel, terms, ...started } = state.context.traitPack;
    expect(terms).toBe(category === "saju" ? "saju-terms-20270101" : undefined);
    const before = call({ ...state, context: { ...state.context, traitPack: started } });
    expect(counsel).toBeTruthy();
    for (const line of [once, verdict, invent, clash]) expect(before.userPrompt).not.toContain(line);
    expect(before.userPrompt).toContain(old);
    expect(createHash("sha256").update(`${before.systemPrompt}\n${before.userPrompt}`).digest("hex").slice(0, 16)).toBe(COUNSEL_BEFORE[category]);
    // 다른 판 이름도 예전 지시문으로 본다.
    expect(call({ ...state, context: { ...state.context, traitPack: { ...started, counsel: "guardian-counsel-other" } } })).toEqual(before);
  });

  it("drops trait lines step by step instead of failing the input limit", async () => {
    const state = await seed("saju"), size = (prompt) => tokens(prompt.systemPrompt) + tokens(prompt.userPrompt);
    const free = GEMINI_INPUT_TOKEN_HARD_LIMIT - size(call(state));
    const repaired = call(state, env, { repairDraft: "가".repeat(free - 100) });
    expect(size(repaired)).toBeLessThanOrEqual(GEMINI_INPUT_TOKEN_HARD_LIMIT);
    expect(repaired.systemPrompt).toContain("answer-voice-v6");
  });

  it("fills a missing trait from the stored sentences and never rejects the answer", async () => {
    for (const [mode, sound] of [["yeoni", "먼저 어떤 분인지부터 말할게요."], ["neo", "먼저 어떤 분인지부터 말씀드리겠습니다."]]) {
      const { context } = await seed("saju", env, { mode });
      const filled = supplement(body, context);
      expect(filled.innerState.startsWith(sound)).toBe(true);
      expect(filled.innerState.endsWith(body.innerState)).toBe(true);
      expect(filled.coreReading.endsWith(body.coreReading)).toBe(true);
      expect(supplement(filled, context)).toEqual(filled);
      expect(supplement(body, { ...context, traitPack: undefined })).toBe(body);
    }
    const state = await seed("saju");
    const live = { ...env, NODE_ENV: "production", APP_ENV: "production", ENABLE_GUARDIAN_FORTUNE_API: "true", ENABLE_GUARDIAN_FORTUNE_REAL_LLM: "true", ALLOW_REAL_GUARDIAN_FORTUNE_LLM: "true", GUARDIAN_FORTUNE_LLM_PROVIDER: "gemini" };
    const done = await generateGuardianFortuneWithRealLLM({ input: state.input, context: state.context, env: live, userId: "u", singleAttempt: true, acceptShortDraft: true, metricSink: () => {},
      providerCall: async () => ({ ok: true, provider: "gemini", model: "mock", text: JSON.stringify(body) }) });
    expect(done.deliverable).toBe(true);
    expect(done.result.innerState).toContain(state.context.traitPack.rows.innerState.say.slice(20, 60));
  });
});
