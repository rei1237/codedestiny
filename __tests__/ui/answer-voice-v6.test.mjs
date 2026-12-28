// 알아봐 주기 계약 answer-voice-v6(docs/context/consultation-voice.md 규칙 13). LLM·DB·CMS 를 부르지 않는다.
import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { ANSWER_VOICE_VERSION, answerVoiceBlock, appendAnswerVoice, pinAnswerVoice, recognitionReading, selectAnswerVoice } from '../../worker/lib/consultation-answer-contract.js';
import { isChartReadingVoice, RECOGNITION_VOICE as V6 } from '../../worker/lib/consultation-chart-reading.js';
import { CONSULTATION_LIFE_SCOPES, CONSULTATION_SERVICE_SCOPES } from '../../worker/lib/consultation-life-editorial.js';
import { CONSULTATION_COUNSEL_GUIDE, RECOGNITION_SETTLEMENTS, RECOGNITION_VOICE_MARKS, settleRecognitionRequest } from '../../lib/fortune/consultation-counsel.mjs';
import { buildGuardianFortunePrompt } from '../../worker/lib/guardian-fortune-prompt.js';
import { SAJU_AUTHORITY_PROMPT_RULES } from '../../worker/lib/saju-authority-consumer.js';

const fixtures = createRequire(import.meta.url)('../fixtures/guardian-fortune-prompt-fixtures.js');
const ON = { CONSULTATION_ANSWER_VOICE_V1: 'true' };
const bundle = await build({ stdin: { contents: "export {callLLM} from './lib/llm-client.ts';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false });
const { callLLM } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

// 160c908c22(v6 이전) 코드로 계산한 값. 상담자 10 × 언어 3 × 상품·영역 47 × 체계 3 = 판마다 4,230가지.
const BEFORE = {
  'answer-voice-v1': '5130ba044b1e54ee84b8f6b8dc925c393e166d1ad7ea2ca783989c25eac36276',
  'answer-voice-v2': '10eda21899899fd751db8bd771fe870ee2d5238fff7f6ed41a447d7ba02d2ad6',
  'answer-voice-v3': 'd851029378ff9d462cdb99815c9f8df2166c959c96534332b2271c5c7fab6a15',
  'answer-voice-v4': '6d72a0759bfcb8c415cd90a72ac2ca27b2a8ffe767fa3b025e8f73084524a3b6',
  'answer-voice-v5': '30b73241148c13a1aa5af79e76282ae0b298d98bd98c253e120838920dd7b38c',
};

test('v1 to v5 stay byte for byte for every master, locale, service, scope and system', () => {
  // 고정 해시는 이 값을 잰 뒤에 등록된 서비스를 빼고 잰다. 새 서비스가 늘어도 기존 문구가 그대로인지를 본다.
  const addedAfterPin = new Set(['concept-consult', 'fortune-chat-one-question']);
  const places = [{}, ...Object.keys(CONSULTATION_SERVICE_SCOPES).filter((service) => !addedAfterPin.has(service)).map((service) => ({ service })), ...Object.keys(CONSULTATION_LIFE_SCOPES).map((scope) => ({ scope }))];
  for (const [version, expected] of Object.entries(BEFORE)) {
    const hash = createHash('sha256');
    for (const master of ['yeoni', 'neo', 'yun', 'musung', 'hanbi', 'yeongnyangi', 'master', 'neutral', 'hanbiLove', 'unknown']) {
      for (const locale of ['ko', 'en', 'ja']) for (const place of places) for (const domains of [[], ['saju'], ['sukuyo', 'vedic', 'ziwei']]) {
        hash.update(`${answerVoiceBlock(version, { master, locale, domains, ...place })}\u0000`);
      }
    }
    assert.equal(hash.digest('hex'), expected, version);
  }
});

test('v6 is supported for pinned records but no new consultation starts on it yet', () => {
  assert.equal(ANSWER_VOICE_VERSION, 'answer-voice-v5');
  assert.equal(selectAnswerVoice(ON), 'answer-voice-v5');
  assert.equal(pinAnswerVoice({ answerVoice: V6 }, {}), V6);
  assert.ok(isChartReadingVoice(V6));
  assert.match(answerVoiceBlock(V6, { domains: ['vedic'] }), /마하다샤와 안타르다샤/);
});

test('the opening recognises the person, then answers, in six steps; habits are present tense and past events are not invented', () => {
  const ko = answerVoiceBlock(V6, { master: 'yeoni', domains: ['saju'] });
  assert.ok(ko.startsWith(RECOGNITION_VOICE_MARKS.ko));
  assert.match(ko, /첫 문단은 이 사람을 알아보는 말로 시작하고 바로 이어 질문에 답한다/);
  assert.match(ko, /생활 장면 → 남들이 오해하는 점 → 그때 속으로 지키려던 마음 → 그 성향의 장점 → 같은 뿌리에서 나온 약점과 바로 할 수 있는 도움 행동 → 이번 질문의 답/);
  assert.match(ko, /지나간 사건을 만들지 않는다\. 타고난 성향에서 나오는 버릇과 마음은 현재형으로 분명히 말한다/);
  assert.doesNotMatch(ko, /고객의 질문에 대한 답으로 시작한다|답 다음에는/);
  for (const locale of ['en', 'ja']) {
    const block = answerVoiceBlock(V6, { master: 'yeoni', locale, domains: ['saju'] });
    assert.ok(block.startsWith(RECOGNITION_VOICE_MARKS.en), locale);
    assert.match(block, /recognising this person, then answer their question/);
    assert.match(block, /what others misread/);
    assert.doesNotMatch(block, /Open the first paragraph with the answer|After the answer/);
  }
});

test('tarot speaks of the stance being taken now, a cast speaks of the situation, and neither claims inborn character', () => {
  for (const [options, reading] of [[{ domains: ['saju', 'tarot'] }, 'natal'], [{ domains: ['tarot'] }, 'tarot'], [{ service: 'love-tarot' }, 'tarot'], [{ service: 'geomancy-oracle' }, 'oracle'], [{ domains: [], reading: 'oracle' }, 'oracle'], [{ service: 'life-book-ai' }, 'natal'], [{}, 'natal']]) {
    assert.equal(recognitionReading(options), reading, JSON.stringify(options));
  }
  for (const locale of ['ko', 'en']) {
    const [natal, tarot, oracle] = ['natal', 'tarot', 'oracle'].map((reading) => answerVoiceBlock(V6, { locale, reading }));
    assert.equal(new Set([natal, tarot, oracle]).size, 3);
    assert.match(tarot, locale === 'ko' ? /카드가 비추는 지금의 태도/ : /stance the cards show/);
    assert.match(oracle, locale === 'ko' ? /판이 말하는 국면을 짚고, 그 앞에 선 마음을 한두 문장으로/ : /situation the cast shows/);
    for (const block of [tarot, oracle]) assert.doesNotMatch(block, /타고난 성향은 근거를 들어|State innate temperament plainly|같은 성향이/);
  }
});

// 조립된 프롬프트에 남으면 v6 의 첫 문단 순서와 부딪히는 지시.
const ANSWER_FIRST = /결론을 (?:첫 문장에 )?먼저|우선 권고를 먼저|실천 조언을 먼저|질문에 먼저 답한 뒤|답으로 시작한다|조건형 생활 장면/u;
const sent = async (request) => {
  const original = globalThis.fetch;
  let body;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('countTokens')) return new Response(JSON.stringify({ totalTokens: 100 }), { status: 200 });
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'ok' }] } }] }), { status: 200 });
  };
  try { await callLLM({ maxProviderAttempts: 1, fallbackToWorkersAI: false, locale: 'ko', ...request }, { GEMINIF_API_KEY: 'mock-only', LLM_DRY_RUN: 'false' }); } finally { globalThis.fetch = original; }
  return { system: body.systemInstruction.parts[0].text, prompt: body.contents[0].parts[0].text };
};

test('what the provider receives asks for the same opening everywhere on v6, and is untouched on v5', async () => {
  for (const mode of ['yeoni', 'neo']) {
    const input = fixtures.topicInputs[mode];
    const at = (answerVoice) => buildGuardianFortunePrompt({ input, context: fixtures.mockContext, answerVoice });
    const text = (value) => ({ systemPrompt: value.systemPrompt, prompt: `${value.userPrompt}\n${SAJU_AUTHORITY_PROMPT_RULES.join('\n')}` });
    const v5 = await sent(text(at('answer-voice-v5')));
    assert.ok(v5.system.includes(CONSULTATION_COUNSEL_GUIDE));
    assert.ok(v5.prompt.includes(SAJU_AUTHORITY_PROMPT_RULES[3]));
    const v6 = await sent(text(at(V6)));
    assert.ok(v6.system.includes(RECOGNITION_VOICE_MARKS.ko));
    assert.equal(v6.system.split('[상담 실행 조언 원칙 v3]').length, 2);
    assert.doesNotMatch(v6.system, ANSWER_FIRST, mode);
    assert.doesNotMatch(v6.prompt, ANSWER_FIRST, mode);
  }
});

test('each settled sentence still exists in its source file, and requests without the v6 mark come back as the same object', () => {
  for (const [from, to, file] of RECOGNITION_SETTLEMENTS) {
    assert.ok(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').includes(from), `${file}: ${from}`);
    assert.notEqual(from, to);
    assert.ok(!RECOGNITION_SETTLEMENTS.some(([other]) => to.includes(other)), to);
  }
  const plain = { systemPrompt: appendAnswerVoice(CONSULTATION_COUNSEL_GUIDE, 'answer-voice-v5', { master: 'neo' }), prompt: SAJU_AUTHORITY_PROMPT_RULES.join('\n') };
  assert.equal(settleRecognitionRequest(plain), plain);
});
