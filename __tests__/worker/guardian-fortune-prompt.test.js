/** @jest-environment node */

import { createRequire } from "node:module";
import { beforeAll, describe, expect, it } from "@jest/globals";

const require = createRequire(import.meta.url);
const fixtures = require("../fixtures/guardian-fortune-prompt-fixtures.js");
import {
  GUARDIAN_FORTUNE_FIELD_PARAGRAPHS,
  GUARDIAN_FORTUNE_PARAGRAPH_CHARS,
  GUARDIAN_FORTUNE_RESULT_LENGTH,
} from "../../worker/lib/guardian-fortune-runtime-contract.js";
import { weaknessFollowUp } from "../../lib/consultation/weakness-help.mjs";

let promptModule;
let resultModule;
let mockModule;

beforeAll(async () => {
  promptModule = await import("../../worker/lib/guardian-fortune-prompt.js");
  resultModule = await import("../../worker/lib/guardian-fortune-result.js");
  mockModule = await import("../../worker/lib/guardian-fortune-mock.js");
});

describe("Guardian Fortune prompt builder", () => {
  it("uses different system guidance for Yeoni and Neo", () => {
    const yeoni = promptModule.buildGuardianFortunePrompt({ input: fixtures.topicInputs.yeoni, context: fixtures.mockContext });
    const neo = promptModule.buildGuardianFortunePrompt({
      input: fixtures.topicInputs.neo,
      context: { ...fixtures.mockContext, inputSummary: { ...fixtures.mockContext.inputSummary, mode: "neo" } },
    });

    expect(yeoni.systemPrompt).toContain("따뜻하고 다정한 상담자");
    expect(neo.systemPrompt).toContain("현재 판세");
    expect(yeoni.systemPrompt).toContain("직접 계산하는 존재가 아니다");
    expect(yeoni.systemPrompt).toContain("GuardianFortuneContext");
    expect(yeoni.systemPrompt).not.toBe(neo.systemPrompt);
  });

  it("turns the free-form concern into a non-identifying question focus", () => {
    const concern = "이직 제안을 받아도 될까요";
    const prompt = promptModule.buildGuardianFortunePrompt({
      input: { ...fixtures.baseInput, topic: "daily", concern },
      context: fixtures.mockContext,
    });

    expect(prompt.userPrompt).toContain("질문 중심 답변");
    expect(prompt.userPrompt).toContain("옮기기 전에 어떤 조건을 확인해야 하는지");
    expect(prompt.userPrompt).not.toContain(concern);
  });

  it("includes every topic instruction", () => {
    for (const topic of Object.keys(fixtures.topicInputs).filter((key) => ["daily", "love", "money_work", "relationship", "mind", "decision"].includes(key))) {
      const context = { ...fixtures.mockContext, inputSummary: { ...fixtures.mockContext.inputSummary, topic } };
      const prompt = promptModule.buildGuardianFortunePrompt({ input: fixtures.topicInputs[topic], context });
      expect(prompt.userPrompt).toContain(topic);
      expect(prompt.userPrompt).toContain("선택 체계 전문가 지침");
      expect(prompt.userPrompt).toContain("주제별 우선 근거");
      expect(prompt.userPrompt).toContain("전문가 해석 지침");
      expect(prompt.userPrompt).toContain("JSON schema hint");
    }
  });

  it("uses the selected category for expert guidance and prompt-safe adapter order", () => {
    for (const category of ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"]) {
      const context = { ...fixtures.mockContext, inputSummary: { ...fixtures.mockContext.inputSummary, category }, availableSystems: [category] };
      const prompt = promptModule.buildGuardianFortunePrompt({ input: { ...fixtures.baseInput, category }, context });
      const formatted = promptModule.formatGuardianFortuneContextForPrompt(context);
      expect(prompt.category).toBe(category);
      expect(prompt.userPrompt).toContain(`상담 체계: ${category}`);
      expect(JSON.parse(formatted).inputSummary.category).toBe(category);
    }
    const tarotContext = { ...fixtures.mockContext, inputSummary: { ...fixtures.mockContext.inputSummary, category: "tarot" }, availableSystems: ["tarot"] };
    const tarotFormatted = promptModule.formatGuardianFortuneContextForPrompt(tarotContext);
    expect(JSON.parse(tarotFormatted).inputSummary.category).toBe("tarot");
    expect(tarotFormatted).not.toContain('"saju"');
  });

  it("formats only allowlisted context and never includes raw birth input or concern", () => {
    const prompt = promptModule.buildGuardianFortunePrompt({ input: fixtures.baseInput, context: fixtures.mockContext });
    expect(prompt.userPrompt).toContain("합성 일간");
    expect(prompt.userPrompt).not.toContain("today_symbol");
    expect(prompt.userPrompt).toContain("타로는 서버 projection");
    expect(prompt.userPrompt).toContain("hasBirthTime");
    expect(prompt.userPrompt).not.toContain("1988-08-08");
    expect(prompt.userPrompt).not.toContain("09:30");
    expect(prompt.userPrompt).not.toContain("Seoul");
    expect(prompt.userPrompt).not.toContain("달빛사용자");
    expect(prompt.userPrompt).not.toContain("요즘 선택의 순서를 천천히 정리하고 있어요.");
    expect(prompt.userPrompt).not.toContain("paymentId");
    expect(prompt.userPrompt).not.toContain("usage");
  });
});

describe("Guardian Fortune result parser and validator", () => {
  it("parses strict, fenced, prefixed, trailing-comma, and control-character JSON", () => {
    const cases = [
      ['{"title":"제목"}', "제목"],
      ["```json\n{\"title\":\"제목\"}\n```", "제목"],
      ["설명\n{\"title\":\"제목\"}\n끝", "제목"],
      ['{"title":"제목",}', "제목"],
      ['{"title":"줄1\n줄2"}', "줄1\n줄2"],
    ];
    for (const [raw, expectedTitle] of cases) {
      const parsed = resultModule.parseGuardianFortuneLLMResponse(raw);
      expect(parsed.ok).toBe(true);
      expect(parsed.value.title).toBe(expectedTitle);
    }
    expect(resultModule.parseGuardianFortuneLLMResponse("not json").ok).toBe(false);
  });

  it("fills missing fields, maps CTA through the topic allowlist, and keeps safe share text", async () => {
    const generated = await mockModule.mockGuardianFortuneLLM({ input: fixtures.baseInput, context: fixtures.mockContext, scenario: "normal" });
    const parsed = resultModule.parseGuardianFortuneLLMResponse(generated);
    const validated = resultModule.validateAndNormalizeGuardianFortuneResult({
      parsed: { ...parsed.value, topicAdvice: undefined, premiumCta: { ctaKey: "untrusted", targetPath: "https://evil.example" } },
      input: fixtures.baseInput,
      context: fixtures.mockContext,
    });

    expect(validated.ok).toBe(true);
    expect(validated.value.topicAdvice).toBeTruthy();
    expect(validated.value.premiumCta.targetPath).toBe("/destiny-compass");
    expect(validated.value.premiumCta.ctaKey).toBe("life_compass");
    expect(validated.value.shareText).not.toContain("1988-08-08");
    expect(resultModule.countGuardianFortuneVisibleTextLength(validated.value)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
  });

  it("drops sentences about positions that need a missing birth time instead of explaining them", () => {
    const noBirthTimeContext = {
      ...fixtures.mockContext,
      inputSummary: { ...fixtures.mockContext.inputSummary, hasBirthTime: false, hasBirthPlace: false },
    };
    const parsed = {
      title: "오늘의 귀인 운세",
      openingLine: "오늘은 관계를 서두르지 말고 확인해 보세요.",
      innerState: "시주가 분명히 결정의 답을 보여줍니다.",
      coreReading: "상대의 반응을 확인하는 순서가 오늘의 핵심입니다. 시주가 관계의 방향을 분명히 정합니다. 작은 확인부터 시작해 보세요.",
      topicAdvice: "오늘 확인 가능한 한 가지 조건부터 적어봅니다.",
      cautionPattern: "확인하지 않은 내용을 결론으로 키우지 않습니다.",
      luckyAction: "오늘 확인할 조건 하나만 적어보세요.",
      premiumCta: { ctaKey: "life_compass", label: "더 보기", reason: "장기 흐름은 다음 상담에서 살펴볼 수 있습니다." },
      shareText: "네오가 오늘의 핵심만 조용히 짚어줬어.",
    };
    const validated = resultModule.validateAndNormalizeGuardianFortuneResult({
      parsed,
      input: { ...fixtures.baseInput, birthTime: undefined },
      context: noBirthTimeContext,
    });

    expect(validated.ok).toBe(true);
    const text = JSON.stringify(validated.value);
    expect(text).not.toMatch(/시주|낮은 확신|더 정확하므로/);
    expect(validated.value.innerState.length).toBeGreaterThan(0);
    expect(validated.value.coreReading).toContain("상대의 반응을 확인하는 순서가 오늘의 핵심입니다. 작은 확인부터 시작해 보세요.");
  });

  it("scrubs hedge sentences from Korean results without emptying a field", () => {
    const parsed = {
      title: "오늘의 귀인 운세",
      openingLine: "먼저 다가가도 괜찮아요, 지금은 짧은 안부로 문을 여는 흐름이에요. 이 풀이는 참고 자료일 뿐이에요.",
      innerState: "갑목 일간이라 한번 마음을 정하면 곧게 밀고 나가는 편이에요. 운명을 단정하지 않습니다.",
      coreReading: "상대의 반응을 확인하는 순서가 오늘의 핵심입니다. 건강이 걱정되면 이 풀이는 의학적 진단이 아니니 병원 진료를 받아 주세요.",
      topicAdvice: "연락은 짧게, 답을 재촉하지 않는 쪽이 도움이 돼요. 몸이 버거우면 이 내용은 의학적 진단이 아니니 병원 상담도 함께 받아 주세요.",
      cautionPattern: "재미로 보는 운세예요.",
      luckyAction: "오늘 안부 한 줄을 먼저 보내 보세요.",
      evidenceLines: ["일간 갑목이라 한번 정한 마음을 곧게 밀고 나가는 성향이 보입니다.", "월령의 흐름이 관계의 속도를 한 박자 늦추라고 말합니다.", "이 근거는 참고용으로만 보세요."],
      followUpQuestions: ["언제 연락하면 좋을까요?", "상대의 속도는 어떤가요?", "제가 먼저 고칠 점은요?"],
      premiumCta: { ctaKey: "life_compass", label: "더 보기", reason: "장기 흐름은 다음 상담에서 살펴볼 수 있습니다." },
      shareText: "연이가 오늘의 마음을 짚어줬어.",
    };
    for (const preserveShort of [false, true]) {
      const validated = resultModule.validateAndNormalizeGuardianFortuneResult({
        parsed, input: fixtures.baseInput, context: fixtures.mockContext, preserveShort,
      });
      expect(validated.ok).toBe(true);
      expect(validated.issues).toContain("hedge_scrubbed");
      const value = validated.value;
      expect(value.openingLine).not.toContain("참고 자료");
      expect(value.innerState).not.toContain("단정하지");
      expect(value.innerState).toContain("갑목");
      // D3: 의료 안전 문장은 결과 전체에서 한 번만 남는다.
      expect(`${value.coreReading} ${value.topicAdvice}`.match(/의학적 진단이 아니니/g)).toHaveLength(1);
      // 면책뿐인 필드는 비우지 않는다.
      expect(value.cautionPattern.length).toBeGreaterThan(0);
      expect(value.evidenceLines.join(" ")).not.toContain("참고용");
    }
  });

  it("softens forbidden expressions instead of exposing them", async () => {
    const generated = await mockModule.mockGuardianFortuneLLM({ input: fixtures.baseInput, context: fixtures.mockContext, scenario: "forbidden_content" });
    const parsed = resultModule.parseGuardianFortuneLLMResponse(generated);
    const validated = resultModule.validateAndNormalizeGuardianFortuneResult({ parsed: parsed.value, input: fixtures.baseInput, context: fixtures.mockContext });

    expect(validated.ok).toBe(true);
    expect(JSON.stringify(validated.value)).not.toContain("무조건");
    expect(JSON.stringify(validated.value)).not.toContain("반드시");
  });

  it("rejects terminology from an unselected fortune system", async () => {
    const context = {
      ...fixtures.mockContext,
      inputSummary: { ...fixtures.mockContext.inputSummary, category: "saju" },
      availableSystems: ["saju"],
    };
    const generated = await mockModule.mockGuardianFortuneLLM({ input: { ...fixtures.baseInput, category: "saju" }, context, scenario: "normal" });
    const parsed = resultModule.parseGuardianFortuneLLMResponse(generated);
    const validated = resultModule.validateAndNormalizeGuardianFortuneResult({
      parsed: { ...parsed.value, coreReading: `${parsed.value.coreReading} 자미두수 명궁의 배치도 함께 확인했습니다.` },
      input: { ...fixtures.baseInput, category: "saju" },
      context,
    });

    expect(validated).toMatchObject({ ok: false, errorCode: "GUARDIAN_RESULT_CATEGORY_BOUNDARY_FAILED" });
    expect(validated.issues).toEqual(expect.arrayContaining([expect.stringMatching(/^foreign_system_ziwei:/)]));
  });

  it("enriches short results and trims long results within the visible budget", async () => {
    for (const scenario of ["too_short", "too_long"]) {
      const output = await mockModule.generateGuardianFortuneWithMockLLM({ input: fixtures.baseInput, context: fixtures.mockContext, scenario });
      const length = resultModule.countGuardianFortuneVisibleTextLength(output.result);
      expect(length).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
      expect(length).toBeLessThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.max);
    }
  });

  it("falls back safely for invalid JSON and mock provider failure", async () => {
    for (const scenario of ["invalid_json", "failure"]) {
      const output = await mockModule.generateGuardianFortuneWithMockLLM({ input: fixtures.baseInput, context: fixtures.mockContext, scenario });
      expect(output.usedFallback).toBe(true);
      expect(output.result.title).toBe("오늘의 귀인 운세");
      expect(resultModule.countGuardianFortuneVisibleTextLength(output.result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    }
  });

  it("does not allow raw sensitive values in a result", () => {
    expect(() => resultModule.assertGuardianFortuneNoSensitiveLeak({
      result: { title: "1988-08-08" },
      input: fixtures.baseInput,
    })).toThrow("민감한 입력");
  });
});

// 2026-12-15 consultation-voice 2.1g: 2.1f 실호출이 필드마다 한 문단, 1,894자에서 멈추고 약점 뒤 도움을 문구 인용으로 때웠다.
describe("Guardian Fortune paragraph plan and weakness → help", () => {
  const base = {
    title: "천천히 다시 잇는 연락",
    openingLine: "먼저 짧게 안부를 건네도 괜찮습니다.",
    innerState: "일간 병화의 기질은 마음속 기준을 현실의 행동으로 빠르게 옮깁니다.",
    coreReading: "올해는 마음을 표현할 힘이 한 번 더 들어옵니다.",
    topicAdvice: "먼저 안부를 짧게 보내 보세요.",
    cautionPattern: "답이 늦는 날 혼자 결론을 내리는 패턴을 조심하세요.",
    luckyAction: "오늘 저녁 안부 한 줄을 적어 보세요.",
    evidenceLines: ["일간 병화", "올해 병오 세운", "월지 묘목"],
    followUpQuestions: ["언제 연락하면 좋을까요?", "상대의 속도는 어떤가요?", "제가 먼저 고칠 점은요?"],
    premiumCta: { ctaKey: "life_compass", label: "더 보기", reason: "장기 흐름은 다음 상담에서 살펴볼 수 있습니다." },
    shareText: "연이가 오늘의 마음을 짚어줬어.",
  };
  const validate = (parsed, preserveShort = true) => resultModule.validateAndNormalizeGuardianFortuneResult({ parsed, input: fixtures.baseInput, context: fixtures.mockContext, preserveShort });

  it("plans paragraphs that land inside the length contract and asks for them as arrays", () => {
    const total = Object.values(GUARDIAN_FORTUNE_FIELD_PARAGRAPHS).reduce((sum, count) => sum + count, 0);
    expect(total * GUARDIAN_FORTUNE_PARAGRAPH_CHARS.min).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    expect(total * GUARDIAN_FORTUNE_PARAGRAPH_CHARS.max).toBeLessThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.max);
    const prompt = promptModule.buildGuardianFortunePrompt({ input: fixtures.baseInput, context: fixtures.mockContext });
    for (const [field, count] of Object.entries(GUARDIAN_FORTUNE_FIELD_PARAGRAPHS)) {
      expect(prompt.responseSchemaHint).toContain(count > 1 ? `"${field}": [${Array(count).fill('"string"').join(", ")}]` : `"${field}": "string"`);
    }
    expect(prompt.userPrompt).toContain("문단 계획: innerState 3문단, coreReading 4문단, topicAdvice 4문단, cautionPattern 2문단");
  });

  it("stores paragraph arrays as one string with blank lines and keeps them through every correction", () => {
    const rows = ["일간 병화의 기질은 마음을 빨리 꺼냅니다.", "그래서 답이 늦으면 먼저 움직이고 싶어집니다. 이 풀이는 참고 자료일 뿐이에요."];
    const parsed = resultModule.parseGuardianFortuneLLMResponse(JSON.stringify({ ...base, innerState: rows }));
    expect(parsed.value.innerState).toBe(rows.join("\n\n"));
    expect(resultModule.countGuardianFortuneVisibleTextLength({ innerState: rows })).toBe(rows.join(" ").length);
    const validated = validate({ ...base, innerState: rows });
    expect(validated.ok).toBe(true);
    expect(validated.value.innerState).toBe("일간 병화의 기질은 마음을 빨리 꺼냅니다.\n\n그래서 답이 늦으면 먼저 움직이고 싶어집니다.");
  });

  it("never cuts a long field in the middle of a sentence", () => {
    const row = (count) => Array.from({ length: count }, (_, at) => `${at}번째 장면에서는 마음이 움직이는 순서를 천천히 정리하는 편이 좋습니다.`).join(" ");
    // 문단을 나누지 않은 문자열도 1,200자에서 잘리지 않는다.
    expect(resultModule.sanitizeGuardianFortuneResult({ coreReading: row(40) }).coreReading).toBe(row(40));
    const capped = resultModule.sanitizeGuardianFortuneResult({ coreReading: [row(40), row(40)] }).coreReading;
    expect(capped.length).toBeLessThanOrEqual(2000);
    expect(capped).toMatch(/정리하는 편이 좋습니다\.$/);
    expect(capped.split("\n\n")[0]).toBe(row(40));
  });

  it("says the help in the counselor's words and gives the caution its own action", () => {
    // 2.1f 실호출(가상 프로필)의 topicAdvice·cautionPattern 문장 그대로다.
    const validated = validate({
      ...base,
      topicAdvice: "이러한 성향 속에서 자칫 빠지기 쉬운 약점은 내 열정과 기준을 상대에게 그대로 대입하여 빠른 피드백을 바라는 것입니다. 이럴 때는 표현하기 전에 한 번 더 생각하는 인성의 힘을 빌려, '이렇게 하면 도움이 돼요'라는 원칙을 실천해보세요. 먼저 연락을 보낼 때 가벼운 안부 형태로 범위를 좁히고, 답이 조금 늦어지더라도 상대만의 속도로 받아들이는 연습이 필요합니다.",
      cautionPattern: "성급하게 추궁하거나 서운함을 먼저 드러내면 관계의 균형이 쉽게 흔들립니다. 답이 돌아오지 않는 시간에는 나만의 일상에 집중하는 신호를 스스로에게 보내는 것이 안전합니다.",
    });
    expect(validated.issues).toContain("help_joined");
    expect(validated.value.topicAdvice).toContain("인성의 힘을 빌려, 이렇게 하면 도움이 됩니다. 먼저 연락을 보낼 때");
    expect(validated.value.topicAdvice).not.toContain("원칙");
    expect(validated.value.cautionPattern).toMatch(/보내는 것이 안전합니다\. [^.]+면 도움이 됩니다\.$/);
    for (const unit of [["innerState", "coreReading", "topicAdvice"], ["cautionPattern"]]) {
      expect(weaknessFollowUp(unit.map((field) => validated.value[field])).followed).toBe(true);
    }
    const again = validate(validated.value);
    expect(again.value).toEqual(validated.value);
    expect(again.issues).not.toContain("help_joined");
  });

  it("replaces a lead-in that no action follows with the topic's own help", () => {
    const { value } = validate({ ...base, topicAdvice: "약점은 답을 서두르는 조급함입니다. 이렇게 하면 도움이 됩니다.", luckyAction: "오늘 저녁 안부 한 줄을 적습니다." });
    expect(value.topicAdvice).toBe("약점은 답을 서두르는 조급함입니다. 하루를 시작하기 전에 오늘 하지 않을 일 두 가지를 먼저 적어 두면 도움이 됩니다.");
  });

  it("puts the lead before an action the model already wrote, not before the warning", () => {
    const { value } = validate({ ...base, cautionPattern: "답이 늦는 날 혼자 결론을 내리는 패턴을 조심하세요. 그런 날에는 산책을 다녀와 보세요." });
    expect(value.cautionPattern).toBe("답이 늦는 날 혼자 결론을 내리는 패턴을 조심하세요. 그 순간에는 이렇게 하면 도움이 돼요. 산책을 다녀와 보세요.");
  });

  it("keeps the help after a long answer is trimmed to the ceiling", () => {
    const filler = Array.from({ length: 4 }, (_, p) => Array.from({ length: 12 }, (_, s) => `${p}${s}번째 장면은 순서를 정리할수록 또렷해집니다.`).join(" "));
    const help = "서운함이 올라오면 사정을 한 문장으로 먼저 말하면 도움이 됩니다.";
    const validated = validate({ ...base, coreReading: filler, innerState: filler.slice(0, 3), topicAdvice: ["약점은 답을 서두르는 조급함입니다.", ...filler.slice(0, 3), help], cautionPattern: [...filler.slice(0, 2), help] });
    expect(validated.ok).toBe(true);
    expect(validated.issues).toContain("trimmed_long_result");
    expect(validated.length).toBeLessThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.max);
    expect(weaknessFollowUp([validated.value.topicAdvice]).followed).toBe(true);
    expect(validated.value.coreReading).toContain("\n\n");
  });
});

describe("Guardian Fortune mock pipeline", () => {
  it("supports the six topic and mode fixtures without provider calls", async () => {
    for (const topic of ["daily", "love", "money_work", "relationship", "mind", "decision"]) {
      const context = { ...fixtures.mockContext, inputSummary: { ...fixtures.mockContext.inputSummary, topic } };
      const output = await mockModule.generateGuardianFortuneWithMockLLM({ input: { ...fixtures.baseInput, topic }, context, scenario: "normal" });
      expect(output.result).toHaveProperty("premiumCta.targetPath");
      expect(output.prompt.userPrompt).toContain(topic);
    }
  });

  it("contains no real provider or network call in the mock module", async () => {
    const fs = await import("node:fs/promises");
    const source = await fs.readFile("worker/lib/guardian-fortune-mock.js", "utf8");
    expect(source).not.toContain("gemini.js");
    expect(source).not.toContain("llm-client");
    expect(source).not.toMatch(/fetch\s*\(/);
    expect(source).not.toContain("process.env");
  });
});
