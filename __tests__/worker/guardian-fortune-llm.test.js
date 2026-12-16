/** @jest-environment node */

import { selectSajuAuthority } from '../../worker/lib/saju-authority-consumer.js';
import { describe, expect, it, jest } from "@jest/globals";
import { generateGuardianFortuneWithConfiguredLLM, generateGuardianFortuneWithRealLLM } from "../../worker/lib/guardian-fortune-llm.js";
import { getGuardianFortuneRealLlmBlockReason, shouldUseRealGuardianFortuneLLM } from "../../worker/lib/guardian-fortune-llm-policy.js";
import { makeGuardianFortuneContext, guardianFortuneLlmInput } from "../fixtures/guardian-fortune-llm-fixtures.mjs";
import { countGuardianFortuneVisibleTextLength } from "../../worker/lib/guardian-fortune-result.js";
import { GUARDIAN_FORTUNE_RESULT_LENGTH } from "../../worker/lib/guardian-fortune-runtime-contract.js";

const realEnv = {
  NODE_ENV: "production",
  APP_ENV: "production",
  ENABLE_GUARDIAN_FORTUNE_API: "true",
  ENABLE_GUARDIAN_FORTUNE_REAL_LLM: "true",
  ALLOW_REAL_GUARDIAN_FORTUNE_LLM: "true",
  GUARDIAN_FORTUNE_LLM_PROVIDER: "gemini",
};

describe("Guardian Fortune guarded LLM", () => {
  it("defaults to mock and fails closed unless production flags allow Gemini", async () => {
    expect(shouldUseRealGuardianFortuneLLM({ env: {}, userId: "staging-user-1" })).toBe(false);
    expect(getGuardianFortuneRealLlmBlockReason({ env: realEnv, userId: "other-user" })).toBe("");
    expect(getGuardianFortuneRealLlmBlockReason({ env: { ...realEnv, NODE_ENV: "test" }, userId: "staging-user-1" })).toBe("TEST_ENVIRONMENT");

    const result = await generateGuardianFortuneWithConfiguredLLM({
      input: guardianFortuneLlmInput,
      context: makeGuardianFortuneContext(),
      env: {},
      userId: "staging-user-1",
    });
    expect(result.result).toBeDefined();
    expect(result.usedFallback).toBe(false);
  });

  it("uses an injected provider only after all guards pass", async () => {
    const provider = jest.fn(async () => ({ ok: true, provider: "gemini", model: "gemini-2.5-flash", text: JSON.stringify({
      title: "오늘의 귀인 운세",
      openingLine: "연결된 provider 결과의 시작 문장입니다.",
      innerState: "마음의 속도와 현실의 속도를 나누어 살피면 지금의 고민이 조금 더 선명해집니다.",
      coreReading: "관계에서 반복되는 패턴과 현재 흐름의 단서를 함께 보면, 먼저 확인할 질문과 잠시 기다릴 지점을 나눌 수 있습니다. 작은 확인이 다음 선택을 안정적으로 만들어줍니다.",
      topicAdvice: "오늘은 확신을 서두르기보다 상대의 반응과 내가 조절할 수 있는 행동을 구분해보세요. 한 문장으로 표현을 정리하면 관계의 부담을 줄일 수 있습니다.",
      cautionPattern: "상대의 침묵을 전체 결론으로 해석하는 패턴은 잠시 멈춰보세요.",
      luckyAction: "연락하기 전 하고 싶은 말을 한 문장으로 줄여보세요.",
      premiumCta: { ctaKey: "love_strategy_ai", label: "연애 비책", targetPath: "/love-secret-ai", reason: "반복되는 관계 패턴을 더 깊게 살펴볼 수 있어요." },
      shareText: "오늘 관계의 속도를 차분히 정리해봤어요.",
    }) }));
    const metricSink = jest.fn();
    const result = await generateGuardianFortuneWithRealLLM({
      input: guardianFortuneLlmInput,
      context: makeGuardianFortuneContext(),
      env: realEnv,
      userId: "staging-user-1",
      requestId: "stage13-real-mock-1",
      providerCall: provider,
      metricSink,
    });
    expect(provider).toHaveBeenCalledTimes(1);
    expect(provider.mock.calls[0][2].maxOutputTokens).toBeGreaterThanOrEqual(7650);
    expect(provider.mock.calls[0][2].locale).toBe("ko");
    expect(result).toMatchObject({ deliverable: true, usedFallback: false });
    expect(countGuardianFortuneVisibleTextLength(result.result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    expect(metricSink).toHaveBeenCalledWith(expect.objectContaining({ provider: "gemini", success: true, fallbackUsed: false }));
    expect(JSON.stringify(metricSink.mock.calls)).not.toContain("1990-01-01");
  });

  it("returns a validated high-quality fallback on provider failure", async () => {
    const result = await generateGuardianFortuneWithRealLLM({
      input: guardianFortuneLlmInput,
      context: makeGuardianFortuneContext(),
      env: realEnv,
      userId: "staging-user-1",
      requestId: "stage13-timeout-1",
      providerCall: async () => ({ ok: false, error: "timeout", status: 504 }),
    });
    expect(result).toMatchObject({ deliverable: true, usedFallback: true, errorCode: "timeout" });
    expect(countGuardianFortuneVisibleTextLength(result.result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    expect(countGuardianFortuneVisibleTextLength(result.result)).toBeLessThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.max);
  });

  it("converts a thrown provider error into a delivered fallback without exposing the error", async () => {
    const result = await generateGuardianFortuneWithRealLLM({
      input: guardianFortuneLlmInput,
      context: makeGuardianFortuneContext(),
      env: realEnv,
      userId: "staging-user-1",
      requestId: "stage13-provider-throw-1",
      providerCall: async () => { throw Object.assign(new Error("secret provider detail"), { code: "PROVIDER_500", status: 500 }); },
    });
    expect(result).toMatchObject({ deliverable: true, usedFallback: true, errorCode: "PROVIDER_500" });
    expect(JSON.stringify(result)).not.toContain("secret provider detail");
  });

  it("does not call the provider when policy is not satisfied", async () => {
    const provider = jest.fn();
    const result = await generateGuardianFortuneWithConfiguredLLM({
      input: guardianFortuneLlmInput,
      context: makeGuardianFortuneContext(),
      env: { ...realEnv, ENABLE_GUARDIAN_FORTUNE_REAL_LLM: "false" },
      userId: "staging-user-1",
      providerCall: provider,
    });
    expect(provider).not.toHaveBeenCalled();
    expect(result.result).toBeDefined();
  });
});

it('paid single-attempt mode rejects short text before deterministic enrichment',async()=>{
 const provider=jest.fn(async()=>({ok:true,text:JSON.stringify({title:'상담',openingLine:'짧은 원문',coreReading:'이 원문을 템플릿으로 늘려 판매하면 안 됩니다.'})}));
 const result=await generateGuardianFortuneWithRealLLM({input:guardianFortuneLlmInput,context:makeGuardianFortuneContext(),env:{...realEnv,GUARDIAN_FORTUNE_LLM_MAX_RETRIES:'1'},userId:'fixture-user',singleAttempt:true,providerCall:provider,metricSink:()=>{}});
 expect(result).toMatchObject({deliverable:false,errorCode:'PAID_RESULT_INCOMPLETE'});expect(provider).toHaveBeenCalledTimes(1);
});
it('paid delivery bounds retries to one provider call per request',async()=>{
 const provider=jest.fn(async()=>({ok:false,status:503,error:'temporary'}));
 await generateGuardianFortuneWithRealLLM({input:guardianFortuneLlmInput,context:makeGuardianFortuneContext(),env:{...realEnv,GUARDIAN_FORTUNE_LLM_MAX_RETRIES:'1'},userId:'fixture-user',singleAttempt:true,providerCall:provider,metricSink:()=>{}});
 expect(provider).toHaveBeenCalledTimes(1);expect(provider.mock.calls[0][2].timeoutMs).toBeLessThanOrEqual(45000);
});
const shortAnswer=()=>({title:'상담',openingLine:'오늘의 흐름은 천천히 확인하는 쪽에 가깝습니다.',innerState:'마음은 결론을 서두르고 싶어 합니다.',coreReading:'계산 근거는 속도를 조절하라는 쪽을 가리킵니다.',topicAdvice:'작은 약속 하나부터 지켜보세요.',cautionPattern:'한 번의 반응을 전체 결론으로 키우지 마세요.',luckyAction:'답장을 보내기 전에 문장을 한 번 줄여보세요.',
 evidenceLines:['근거 하나','근거 둘','근거 셋'],followUpQuestions:['다음은 무엇을 볼까요?','언제 움직이면 좋을까요?','무엇을 조심할까요?']});
it('paid draft mode keeps a complete short answer without deterministic enrichment',async()=>{
 const provider=jest.fn(async()=>({ok:true,text:JSON.stringify(shortAnswer())}));
 const result=await generateGuardianFortuneWithRealLLM({input:guardianFortuneLlmInput,context:makeGuardianFortuneContext(),env:realEnv,userId:'fixture-user',singleAttempt:true,acceptShortDraft:true,providerCall:provider,metricSink:()=>{}});
 expect(result).toMatchObject({deliverable:true,usedFallback:false,lengthDraft:true});
 expect(countGuardianFortuneVisibleTextLength(result.result)).toBeLessThan(GUARDIAN_FORTUNE_RESULT_LENGTH.min);expect(result.result.coreReading).toBe(shortAnswer().coreReading);
});
it('paid draft mode preserves prose despite a missing auxiliary field or list',async()=>{
 for(const drop of ['cautionPattern','followUpQuestions']){const answer=shortAnswer();delete answer[drop];
  const provider=jest.fn(async()=>({ok:true,text:JSON.stringify(answer)}));
  expect(await generateGuardianFortuneWithRealLLM({input:guardianFortuneLlmInput,context:makeGuardianFortuneContext(),env:realEnv,userId:'fixture-user',singleAttempt:true,acceptShortDraft:true,providerCall:provider,metricSink:()=>{}})).toMatchObject({deliverable:true,usedFallback:false});}
});
it('the repair call carries the saved draft only in paid draft mode',async()=>{
 const provider=jest.fn(async()=>({ok:true,text:JSON.stringify(shortAnswer())})),args={input:guardianFortuneLlmInput,context:makeGuardianFortuneContext(),env:realEnv,userId:'fixture-user',singleAttempt:true,repairDraft:'{"coreReading":"저장된 초안 본문"}',providerCall:provider,metricSink:()=>{}};
 await generateGuardianFortuneWithRealLLM({...args,acceptShortDraft:true});await generateGuardianFortuneWithRealLLM(args);
 expect(provider.mock.calls[0][1]).toContain('[저장된 초안 보완]');expect(provider.mock.calls[0][1]).toContain('저장된 초안 본문');expect(provider.mock.calls[1][1]).not.toContain('저장된 초안 본문');
});
it('a repair call that would pass the input limit drops only the natal trait lines',async()=>{
 const provider=jest.fn(async()=>({ok:true,text:JSON.stringify(shortAnswer())})),trait='가장 먼저 짚을 성향: 경금 일간';
 const base=makeGuardianFortuneContext(),context={...base,availableSystems:['saju'],saju:{...base.saju,sajuAuthority:selectSajuAuthority({year:{stem:'경',branch:'오'},month:{stem:'신',branch:'사'},day:{stem:'경',branch:'진'},hour:{stem:'신',branch:'사'}},{enabled:true})},traitLines:[trait]};
 const run=repairDraft=>generateGuardianFortuneWithRealLLM({input:guardianFortuneLlmInput,context,env:realEnv,userId:'fixture-user',singleAttempt:true,acceptShortDraft:true,repairDraft,providerCall:provider,metricSink:()=>{}});
 await run('짧은 초안');await run('가'.repeat(50000));
 expect(provider.mock.calls[0][1]).toContain(trait);expect(provider.mock.calls[1][1]).not.toContain(trait);
 expect(provider.mock.calls[1][1]).toContain('[저장된 초안 보완]');
});
