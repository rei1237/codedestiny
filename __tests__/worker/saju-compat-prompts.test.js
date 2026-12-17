/** @jest-environment node */
import { createHash } from 'node:crypto';
import { requestBody, samplePairs } from '../fixtures/saju-compat-llm-fixture.mjs';
import { buildSajuCompatFactsBlock, buildSajuCompatPrompt } from '../../worker/lib/saju-compat-prompts.js';

// The engine's ELEMENT_* reasons compare each chart's dominant (most frequent) element,
// not the day stem. A "일간" label made the model write "두 분 일간 모두 금" for a 乙 day stem (B2).
const reasonsOf = (body) => JSON.parse(buildSajuCompatFactsBlock(body))['점수 근거(확정)'];
const ELEMENT_GLOSS = /가장 많은 오행/u;

test('ELEMENT_SAME 근거는 일간이 아니라 두 사람의 가장 많은 오행이 같다고 말한다', () => {
  // Fixed profile: both charts are metal-dominant, but the day stems are 辛(metal) and 乙(wood).
  const body = requestBody('辛未 庚寅 辛酉 壬辰', '辛未 丙申 乙亥 壬午');
  expect(body.facts.reasons.map((reason) => reason.code)).toContain('ELEMENT_SAME');
  const same = reasonsOf(body).find((row) => row['세부'] === '두 사람의 가장 많은 오행 금(金)');
  expect(same).toBeTruthy();
  expect(same['뜻']).toMatch(ELEMENT_GLOSS);
  expect(same['뜻']).not.toMatch(/일간/u);
});

test('ELEMENT_KE·생(生) 근거와 상극 보강 지침도 가장 많은 오행 기준으로만 설명한다', () => {
  const pairs = samplePairs(20261011, 400).map(([a, b]) => requestBody(a, b));
  const codes = ['ELEMENT_KE', 'ELEMENT_SHENG_SELF_TO_PARTNER', 'ELEMENT_SHENG_PARTNER_TO_SELF'];
  for (const code of codes) {
    const body = pairs.find((item) => item.facts.reasons.some((reason) => reason.code === code));
    expect(body).toBeTruthy();
    const index = body.facts.reasons.findIndex((reason) => reason.code === code);
    const row = reasonsOf(body)[index];
    expect(row['뜻']).toMatch(ELEMENT_GLOSS);
    expect(row['뜻']).not.toMatch(/일간/u);
    expect(row['세부']).toMatch(ELEMENT_GLOSS);
  }
  const ke = pairs.find((item) => item.facts.factFlags.some((flag) => flag.startsWith('KE_')));
  const prompt = buildSajuCompatPrompt('practice', ke);
  expect(prompt).toMatch(/"ke": "약 200자: [^"]*가장 많은 오행/u);
  expect(prompt).not.toMatch(/일간 오행 상극/u);
});

// 2026-12-17 2-3b: 새 한국어 납품은 두 사람의 타고난 성향을 저장하고 총평을 그 성향으로 연다.
test('성향 묶음이 없는 납품은 지시문이 예전과 글자까지 같고, 있는 납품은 두 사람을 먼저 알아본다', async () => {
  const { seedSajuCompat } = await import('../../worker/routes/saju-compat-basic.js');
  const { buildSajuCompatSystemPrompt } = await import('../../worker/lib/saju-compat-prompts.js');
  const { appendAnswerVoice } = await import('../../worker/lib/consultation-answer-contract.js');
  const env = { SAJU_GYEOKGUK_AUTHORITY_V2: 'true', CONSULTATION_ANSWER_VOICE_V1: 'true' };
  const body = requestBody('庚午 辛巳 庚辰 辛巳', '戊辰 壬戌 壬戌 庚戌');
  const old = seedSajuCompat(env, body);
  expect(old).not.toHaveProperty('traitReading');
  const texts = (seed, input) => [appendAnswerVoice(buildSajuCompatSystemPrompt(input), seed.answerVoice, { master: 'yeoni', locale: 'ko' }), ...seed.tasks.map((task) => buildSajuCompatPrompt(task.id, input, {}))];
  // 2-3b 이전 소스(577aea8201)로 잰 값.
  expect(createHash('sha256').update(texts(old, old.input).join('\u0000')).digest('hex')).toBe('ee4756542ec2367d81a1e58cebc2c69f8b8d75fb9b8aae064739f9798e66ca83');

  const fresh = seedSajuCompat({ ...env, TRAIT_PROFILE_V2: 'saju-compat' }, body);
  expect(fresh.input).toEqual(old.input);
  expect(fresh.answerVoice).toBe('answer-voice-v6');
  const [system, core, reasons, practice] = texts(fresh, { ...fresh.input, traitReading: fresh.traitReading, approvedSaju: fresh.traitReading.approvedSaju });
  expect(core).toMatch(/\[타고난 성향 근거: 당신\]\n- 대표 성향: 초여름 불 앞에 놓인 쇠[\s\S]*\[타고난 성향 근거: 상대\]\n- 대표 성향: 메마른 언덕에 막힌 늦가을 물/u);
  expect(practice).toMatch(/\[타고난 성향 근거: 당신\][\s\S]*\[타고난 성향 근거: 상대\]/u);
  expect(reasons).toMatch(/이미 말한 성향: 초여름 불 앞에 놓인 쇠/u);
  expect(core).not.toMatch(/성향 해석 근거|용신 후보|추가 판정|판정 보류|상담자/u);
  expect(system).not.toMatch(/근거를 먼저 말하고 위로는 그다음에|보류·미평가/u);
});
