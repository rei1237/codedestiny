/** @jest-environment node */

import { describe, expect, it } from "@jest/globals";
import { buildContextDrivenGuardianFallback } from "../../worker/lib/guardian-fortune-fallback.js";
import {
  assertGuardianFortuneNoSensitiveLeak,
  buildFallbackGuardianFortuneResult,
  countGuardianFortuneVisibleTextLength,
} from "../../worker/lib/guardian-fortune-result.js";
import { makeGuardianFortuneContext, guardianFortuneLlmInput } from "../fixtures/guardian-fortune-llm-fixtures.mjs";
import { GUARDIAN_FORTUNE_RESULT_LENGTH } from "../../worker/lib/guardian-fortune-runtime-contract.js";
import { buildGuardianFortuneContext } from "../../worker/lib/guardian-fortune-context.js";
import { classifyHedgeSentence, splitSentences } from "../../lib/consultation/hedge-scrub.mjs";
import { weaknessFollowUp } from "../../lib/consultation/weakness-help.mjs";

const RESULT_TEXT_FIELDS = ["title", "openingLine", "innerState", "coreReading", "topicAdvice", "cautionPattern", "luckyAction", "shareText"];
function hedgeSentences(result) {
  const texts = [...RESULT_TEXT_FIELDS.map((field) => result[field]), ...(result.evidenceLines || []), result.premiumCta?.reason];
  return texts.flatMap((text) => splitSentences(String(text || "")).map((part) => part.text.trim()))
    .filter((sentence) => classifyHedgeSentence(sentence));
}

describe("Guardian Fortune high-quality fallback", () => {
  // 2026-12-16 consultation-voice 2.4-0: 끝난 문장을 명사 자리에 끼워 "…해집니다.이(가) 함께 놓여 있어", "사주은"이 나갔다.
  it("never glues a particle onto a finished sentence or a wrong batchim", async () => {
    const broken = /[.!?。](?=[가-힣])|[이을은]\((?:가|를|는)\)|(?:사주|타로|자미두수|인간관계|심리)은(?=\s)|(?:균형|기준|조건|일|행동)를(?=\s)|흐름의 흐름/u;
    let checked = 0;
    for (const category of ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"]) {
      for (const topic of ["daily", "love", "money_work", "relationship", "mind", "decision"]) {
        for (const mode of ["yeoni", "neo"]) {
          const input = { ...guardianFortuneLlmInput, category, topic, mode };
          const built = await buildGuardianFortuneContext(input, {});
          const real = built.ok ? built.context : makeGuardianFortuneContext({ topic, mode, category, systems: [category] });
          for (const context of [real, { ...real, integratedInsight: {} }]) {
            const result = buildFallbackGuardianFortuneResult({ input, context });
            const texts = [...RESULT_TEXT_FIELDS.map((field) => result[field]), ...result.evidenceLines, result.premiumCta.reason];
            for (const value of texts) expect(value).not.toMatch(broken);
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBe(144);
    const two = buildContextDrivenGuardianFallback({ input: guardianFortuneLlmInput, context: makeGuardianFortuneContext({ systems: ["saju", "tarot", "ziwei"] }) });
    for (const value of [two.coreReading, two.innerState, ...two.evidenceLines]) expect(value).not.toMatch(broken);
  }, 60_000);

  it("uses only the selected category evidence in a complete share-safe result", () => {
    const result = buildFallbackGuardianFortuneResult({ input: guardianFortuneLlmInput, context: makeGuardianFortuneContext(), reason: "provider_timeout" });
    expect(countGuardianFortuneVisibleTextLength(result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    expect(countGuardianFortuneVisibleTextLength(result)).toBeLessThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.max);
    expect(result.openingLine).toContain("상대의 말보다");
    expect(result.coreReading).toContain("사주의 성향과 행동 패턴");
    expect(result.coreReading).not.toContain("숙요점");
    expect(result.coreReading).not.toContain("서로 다른 체계");
    expect(result.premiumCta.targetPath).toMatch(/^\//);
    expect(result.shareText).not.toContain(guardianFortuneLlmInput.concern);
    expect(() => assertGuardianFortuneNoSensitiveLeak({ result, input: guardianFortuneLlmInput })).not.toThrow();
  });

  it.each([
    ["daily", "yeoni"],
    ["money_work", "neo"],
    ["mind", "yeoni"],
    ["decision", "neo"],
  ])("keeps topic and mode advice distinct for %s/%s", (topic, mode) => {
    const result = buildFallbackGuardianFortuneResult({
      input: { ...guardianFortuneLlmInput, topic, mode },
      context: makeGuardianFortuneContext({ topic, mode, systems: ["saju"] }),
      reason: "malformed_json",
    });
    expect(result.topicAdvice).toContain(topic === "daily" ? "오늘" : topic === "money_work" ? "금전/일" : topic === "mind" ? "마음/심리" : "결정/선택");
    expect(countGuardianFortuneVisibleTextLength(result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
  });

  // 2026-12-15 consultation-voice 2.1d: 결정적 문구에도 면책·유보 문장과 계산하지 않은 자리 이름이 없어야 한다.
  it("keeps hedge sentences and uncomputed positions out of deterministic copy", async () => {
    for (const topic of ["daily", "love", "money_work", "relationship", "mind", "decision"]) {
      for (const mode of ["yeoni", "neo"]) {
        for (const category of ["saju", "sukuyo", "tarot"]) {
          const result = buildFallbackGuardianFortuneResult({
            input: { ...guardianFortuneLlmInput, topic, mode, category },
            context: makeGuardianFortuneContext({ topic, mode, systems: [category], category }),
          });
          expect(hedgeSentences(result)).toEqual([]);
          // 2.1g: 폴백도 짚은 약점을 도움 행동으로 잇고, 하한보다 넉넉하게 채운다.
          expect(weaknessFollowUp([result.innerState, result.coreReading, result.topicAdvice]).followed).toBe(true);
          expect(weaknessFollowUp([result.cautionPattern])).toMatchObject({ weakness: expect.any(String), followed: true });
          expect(countGuardianFortuneVisibleTextLength(result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min + 100);
        }
      }
    }
    const place = { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" };
    for (const [category, missing, uncomputed] of [
      ["ziwei", { birthTime: undefined }, /시주|신궁|라그나|상승궁|하우스/],
      ["vedic", { birthPlace: undefined }, /상승궁|하우스/],
      ["astrology", { birthPlace: undefined }, /상승궁|하우스/],
    ]) {
      const input = { ...guardianFortuneLlmInput, category, birthPlace: place, targetDate: "2026-12-15", ...missing };
      const built = await buildGuardianFortuneContext(input, {});
      expect(built.ok).toBe(true);
      const result = buildFallbackGuardianFortuneResult({ input, context: built.context });
      expect(hedgeSentences(result)).toEqual([]);
      expect(JSON.stringify(result)).not.toMatch(uncomputed);
      expect(countGuardianFortuneVisibleTextLength(result)).toBeGreaterThanOrEqual(GUARDIAN_FORTUNE_RESULT_LENGTH.min);
    }
  });

  it("does not fabricate a fallback when context has no meaningful systems", () => {
    const result = buildContextDrivenGuardianFallback({
      input: { ...guardianFortuneLlmInput, topic: "decision" },
      context: { inputSummary: { topic: "decision", mode: "neo" }, availableSystems: [], unavailableClaims: ["all_calculations"] },
    });
    expect(result.coreReading).toContain("계산된 흐름은");
    expect(result.coreReading).not.toContain("saju에서는");
    expect(result.coreReading).not.toContain("사주의 성향과 행동 패턴");
  });
});
