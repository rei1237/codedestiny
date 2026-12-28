// 직답·안전 줄 계약 answer-voice-v7(v5 뒤)·v8(v6 뒤). LLM·DB·CMS 를 부르지 않는다.
import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DIRECT_ANSWER_FLAG, answerVoiceBlock, pinAnswerVoice, selectAnswerVoice, selectRecognitionVoice } from '../../worker/lib/consultation-answer-contract.js';
import { DIRECT_MASTER_VOICE as V7, DIRECT_RECOGNITION_VOICE as V8, isChartReadingVoice, isMasterVoice, isRecognitionVoice } from '../../worker/lib/consultation-chart-reading.js';
import { CONSULTATION_LIFE_SCOPES, CONSULTATION_SERVICE_SCOPES } from '../../worker/lib/consultation-life-editorial.js';
import { RECOGNITION_VOICE_MARKS } from '../../lib/fortune/consultation-counsel.mjs';

const BASE = { CONSULTATION_ANSWER_VOICE_V1: 'true' };
const ON = { ...BASE, [DIRECT_ANSWER_FLAG]: 'true' };

// v6 은 4aa3d567ed(v7·v8 이전) 코드로 잰 값이다. 세는 범위는 answer-voice-v6.test.mjs 의 v1~v5 핀과 같다(판마다 4,230가지).
const PINNED = {
  'answer-voice-v6': '4f4e102dd7102336095175d8a6c19653fa245e1a7c0c20457dcf838c9ffbd300',
  'answer-voice-v7': '0ef96be2cd44300893f97024d9291f4e0db94697a0151972eb7c298ee5f917d8',
  'answer-voice-v8': 'da3b0b4920d7722f1f0091eaaa5951ef286ff6974ce2f25d77517bf9bbac86d3',
};

test('v6 stays byte for byte, and v7 and v8 are pinned for every master, locale, service, scope and system', () => {
  const addedAfterPin = new Set(['concept-consult', 'fortune-chat-one-question']);
  const places = [{}, ...Object.keys(CONSULTATION_SERVICE_SCOPES).filter((service) => !addedAfterPin.has(service)).map((service) => ({ service })), ...Object.keys(CONSULTATION_LIFE_SCOPES).map((scope) => ({ scope }))];
  for (const [version, expected] of Object.entries(PINNED)) {
    const hash = createHash('sha256');
    for (const master of ['yeoni', 'neo', 'yun', 'musung', 'hanbi', 'yeongnyangi', 'master', 'neutral', 'hanbiLove', 'unknown']) {
      for (const locale of ['ko', 'en', 'ja']) for (const place of places) for (const domains of [[], ['saju'], ['sukuyo', 'vedic', 'ziwei']]) {
        hash.update(`${answerVoiceBlock(version, { master, locale, domains, ...place })}\u0000`);
      }
    }
    assert.equal(hash.digest('hex'), expected, version);
  }
});

test('new consultations keep v5 and v6 until the switch is on, and a started consultation keeps its stored version', () => {
  assert.equal(selectAnswerVoice(BASE), 'answer-voice-v5');
  assert.equal(selectRecognitionVoice(BASE), 'answer-voice-v6');
  assert.equal(selectRecognitionVoice(undefined), 'answer-voice-v6');
  assert.equal(selectAnswerVoice(ON), V7);
  assert.equal(selectRecognitionVoice(ON), V8);
  assert.equal(selectAnswerVoice({ [DIRECT_ANSWER_FLAG]: 'true' }), null);
  for (const stored of ['answer-voice-v5', 'answer-voice-v6']) assert.equal(pinAnswerVoice({ answerVoice: stored }, ON), stored);
  for (const stored of [V7, V8]) assert.equal(pinAnswerVoice({ answerVoice: stored }, BASE), stored);
  for (const version of [V7, V8]) assert.ok(isMasterVoice(version) && isChartReadingVoice(version), version);
  assert.deepEqual([V7, V8, 'answer-voice-v6', 'answer-voice-v5'].map(isRecognitionVoice), [false, true, true, false]);
});

test('v7 is v5 and v8 is v6 with the same six lines added, and v8 keeps the mark the provider call looks for', () => {
  for (const locale of ['ko', 'en']) {
    for (const options of [{ master: 'yeoni', locale, domains: ['saju'] }, { master: 'neo', locale, service: 'love-tarot' }]) {
      const [v5, v6, v7, v8] = ['answer-voice-v5', 'answer-voice-v6', V7, V8].map((version) => answerVoiceBlock(version, options).split('\n'));
      const added = v7.filter((line) => !v5.includes(line) && !line.includes(V7));
      assert.equal(added.length, 6, locale);
      assert.deepEqual(v7.filter((line) => !added.includes(line)).map((line) => line.replace(V7, 'answer-voice-v5')), v5);
      assert.deepEqual(v8.filter((line) => !added.includes(line)), v6);
      assert.equal(v8[0], RECOGNITION_VOICE_MARKS[locale]);
      for (const line of v5.concat(v6)) assert.ok(!added.includes(line));
    }
  }
});

test('the added lines name the evasions and the advice never to give, without asking for a notice in the result', () => {
  const ko = answerVoiceBlock(V8, { master: 'yeoni', domains: ['saju'] });
  for (const phrase of ['좋을 수도 있고 나쁠 수도 있다', '노력하기에 달렸다', '사람마다 다르다']) assert.ok(ko.includes(phrase), phrase);
  assert.match(ko, /질문자의 안전을 지키는 행동을 먼저 말한다/);
  assert.match(ko, /차단했거나 거절한 상대에게 연락하거나 찾아가라고 권하지 않는다/);
  assert.match(ko, /계정·휴대폰·메신저를 몰래 열어 보거나/);
  assert.match(ko, /시세나 계약 결과를 단정하지 않는다.*공인중개사·법무사/);
  assert.match(ko, /자녀·수험생을 깎아내리거나 다른 아이와 비교하지 않는다/);
  assert.match(ko, /나오지 않으면 그 주제를 먼저 꺼내지 않는다/);
  const en = answerVoiceBlock(V7, { master: 'neo', locale: 'en' });
  assert.match(en, /Answer the question one way/);
  assert.match(en, /keeps the client safe/);
  assert.match(en, /secretly opening another person's accounts/);
  assert.match(en, /Never belittle a child or an exam candidate/);
  for (const block of [ko, en]) {
    const added = block.split('\n').filter((line) => !answerVoiceBlock(block === ko ? 'answer-voice-v6' : 'answer-voice-v5', block === ko ? { master: 'yeoni', domains: ['saju'] } : { master: 'neo', locale: 'en' }).includes(line));
    assert.doesNotMatch(added.join('\n'), /면책|참고용|책임지지|disclaimer|for reference only/i);
  }
});
