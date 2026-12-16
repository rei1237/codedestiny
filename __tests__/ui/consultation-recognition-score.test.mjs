import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPaidDeliveryInventory } from '../../scripts/lib/paid-delivery-inventory.mjs';
import { MANIFEST_PATH, scoreSample, verifyManifest } from '../../scripts/verify-consultation-voice.mjs';
import { classifyUniversalTrait } from '../../lib/consultation/universal-traits.mjs';
import { buildSajuTraitProfileV2 } from '../../worker/lib/trait-profile/saju-profile.js';

// 채점기 규칙 8 "알아봐 주기". v6 표본에만 걸고 옛 표본은 지금 기준 그대로 둔다.
const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const canon = JSON.parse(readFileSync('lib/consultation/samples/canon-recognition.json', 'utf8'));
const entry = manifest.references.find((row) => row.id === 'canon-recognition');
const score = (change) => { const sample = structuredClone(canon); change(sample); return scoreSample(sample, entry, manifest.defaults).join('\n'); };
const opening = (sample) => sample.chapters[0].paragraphs;

test('the canon sample passes and its facts are what the saju profile calculates', () => {
  assert.equal(score(() => {}), '');
  const profile = buildSajuTraitProfileV2({ pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } });
  for (const fact of canon.recognition.facts) {
    const calculated = profile.facts.find((row) => row.key === fact.key);
    assert.deepEqual(fact, Object.fromEntries(Object.keys(fact).map((key) => [key, calculated[key]])));
  }
});

test('mutations: each missing step of recognition is named', () => {
  assert.match(score((s) => { opening(s)[0] = '성실하고 책임감이 큰 분이에요.'; }), /no everyday scene/);
  assert.match(score((s) => { opening(s)[0] = opening(s)[0].replace(/그래서 다들.*움직여요\. /, ''); }), /without the inner motive/);
  assert.match(score((s) => { opening(s)[1] = opening(s)[1].replace('약속을 끝까지 지키는 것이 가장 큰 장점이고, ', ''); }), /without the strength/);
  assert.match(score((s) => { opening(s)[1] = '약속을 끝까지 지키는 것이 가장 큰 장점이에요.'; }), /without the weakness/);
  assert.match(score((s) => { opening(s)[1] = opening(s)[1].replace(/ 일을 맡는 날에.*$/, ''); }), /without the helpful action|never says what helps/);
  assert.match(score((s) => { opening(s).pop(); }), /never answers the question/);
  assert.match(score((s) => { opening(s).unshift(opening(s).pop()); }), /answers before it recognises|answer comes before/);
  assert.match(score((s) => { opening(s)[0] += ' 겉은 강하지만 속은 여린 분이에요.'; }), /fits anyone \(strong-outside-soft-inside\)/);
  assert.match(score((s) => { s.chapters[2].paragraphs.push('맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가는 버릇이 또 나와요.'); }), /repeats the opening trait/);
});

test('fail-closed: a v6 sample without calculated facts, an unknown voice and an undeclared sample fail', () => {
  assert.match(score((s) => { delete s.recognition; }), /needs a recognition block/);
  assert.match(score((s) => { s.recognition.facts = []; }), /facts from the calculation are missing/);
  assert.match(score((s) => { s.answerVoice = 'answer-voice-v7'; }), /unknown answerVoice/);
  assert.match(score((s) => { delete s.answerVoice; }), /must declare answerVoice/);
  const productIds = buildPaidDeliveryInventory().products.map((row) => row.featureKey);
  const products = { ...manifest.products, 'fortune-chat-consultation': { ...manifest.products['fortune-chat-consultation'], recognition: 'yes' } };
  assert.match(verifyManifest({ ...manifest, products }, { productIds }).failures.join('\n'), /recognition must be true/);
});

test('samples written before v6 are scored exactly as before', () => {
  for (const name of ['canon-saju', 'canon-tarot']) {
    const row = manifest.references.find((reference) => reference.id === name);
    const sample = JSON.parse(readFileSync(`lib/consultation/samples/${name}.json`, 'utf8'));
    sample.chapters[0].paragraphs[0] += ' 겉은 강하지만 속은 여린 모습이 있어.';
    assert.deepEqual(scoreSample(sample, row, manifest.defaults), [], name);
  }
});

test('sentences that fit anyone are caught, specific ones are not', () => {
  for (const line of ['겉은 강하지만 속은 여려요.', '겉으로는 차가워 보여도 속은 따뜻해요.', '때로는 외향적이지만 때로는 혼자 있고 싶어요.', '정이 많은 사람이에요.', '상처를 잘 받지만 티 내지 않아요.', '균형이 중요해요.']) assert.ok(classifyUniversalTrait(line), line);
  for (const line of ['맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가요.', '그래서 다들 강한 사람으로 봐요.', '겉으로는 돈 이야기에 관심 없는 척해도, 얼마가 들었는지는 정확히 알고 있어요.']) assert.equal(classifyUniversalTrait(line), null, line);
});
