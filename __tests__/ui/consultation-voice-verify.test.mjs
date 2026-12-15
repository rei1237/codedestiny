import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPaidDeliveryInventory } from '../../scripts/lib/paid-delivery-inventory.mjs';
import { MANIFEST_PATH, scoreSample, scoreSource, verifyManifest } from '../../scripts/verify-consultation-voice.mjs';
import { splitSentences } from '../../lib/consultation/hedge-scrub.mjs';
import { weaknessFollowUp } from '../../lib/consultation/weakness-help.mjs';

// 상담 목소리 채점기(scripts/verify-consultation-voice.mjs). test:node 로 check:fast 에서 돌고, CI 는 pr-ci.yml Static guards 가 같은 검사를 부른다.
const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const productIds = buildPaidDeliveryInventory().products.map((row) => row.featureKey);
const saju = JSON.parse(readFileSync('lib/consultation/samples/canon-saju.json', 'utf8'));
const tarot = JSON.parse(readFileSync('lib/consultation/samples/canon-tarot.json', 'utf8'));
const sajuEntry = manifest.references.find((entry) => entry.id === 'canon-saju');
const tarotEntry = manifest.references.find((entry) => entry.id === 'canon-tarot');
const clone = (value) => structuredClone(value);

test('the committed manifest classifies every catalog product and its enforced samples pass', () => {
  const result = verifyManifest(manifest, { productIds });
  assert.deepEqual(result.failures, []);
  assert.ok(result.scored.length >= 2);
});

test('mutation: a hedge injected into an enforced fixture fails the manifest', () => {
  const mutated = clone(saju);
  mutated.chapters[0].paragraphs[0] += ' 물론 이 풀이가 네 운명을 단정하지는 않아.';
  const result = verifyManifest(manifest, {
    productIds,
    read: (path) => (path.endsWith('canon-saju.json') ? JSON.stringify(mutated) : readFileSync(path, 'utf8')),
  });
  assert.equal(result.failures.length, 1);
  assert.match(result.failures[0], /canon-saju\.json: hedge\(no-verdict\)/);
});

test('fail-closed: unclassified, stale and unknown-status products fail; pending ones are listed only', () => {
  const products = { ...manifest.products };
  const [first] = productIds;
  delete products[first];
  products['ghost-product'] = { status: 'pending', round: '2.4' };
  products[productIds[1]] = { status: 'enforce', round: '2.4' };
  products['fortune-chat-consultation'] = { ...products['fortune-chat-consultation'], helpAfterWeakness: 'answers' };
  const failures = verifyManifest({ ...manifest, products }, { productIds }).failures.join('\n');
  assert.match(failures, new RegExp(`${first}: unclassified product`));
  assert.match(failures, /ghost-product: not in the product catalog/);
  assert.match(failures, /status must be enforced\|pending\|excluded/);
  assert.match(failures, /fortune-chat-consultation: helpAfterWeakness must be true, false or 'answer'/);
  const { pending } = verifyManifest(manifest, { productIds });
  // 2.1(2026-12-15): 영냥이 28개·fortune-chat-question 4개·가디언 상담(2.1d)이 모두 enforced 로 올라가 2.1 에 남은 pending 은 없다.
  assert.ok(Object.keys(pending).length > 0);
  assert.ok(Object.values(pending).every((ids) => !ids.includes('fortune-chat-consultation') && !ids.includes('yeongnyangi-saju-mackerel')));
});

test('fail-closed: a manifest that scores nothing fails', () => {
  // 상품 표본도 채점되므로, 정본 표본을 빼고 enforced 상품도 pending 으로 내려야 '0건 채점'이 된다.
  const products = Object.fromEntries(Object.entries(manifest.products).map(([id, entry]) => [id, entry.status === 'enforced' ? { status: 'pending', round: '2.1' } : entry]));
  const result = verifyManifest({ ...manifest, references: [], products }, { productIds });
  assert.match(result.failures.join('\n'), /no enforced sample was scored/);
});

test('the temperament reading must come first unless the product opts out', () => {
  const swapped = clone(saju);
  swapped.chapters.reverse();
  assert.match(scoreSample(swapped, sajuEntry).join('\n'), /temperament-first: first chapter role is timing/);
  assert.deepEqual(scoreSample(swapped, { ...sajuEntry, temperamentFirst: false }).filter((issue) => issue.startsWith('temperament')), []);
});

test('a repeated template sentence fails', () => {
  const repeated = clone(saju);
  repeated.chapters[2].paragraphs.push(repeated.chapters[0].paragraphs[1]);
  assert.match(scoreSample(repeated, sajuEntry).join('\n'), /repeated-sentence/);
});

test('the narrator must match and keep its own voice', () => {
  assert.match(scoreSample(saju, { ...sajuEntry, narrator: '연이' }).join('\n'), /narrator: sample says 영냥이, manifest says 연이/);
  const borrowed = clone(tarot);
  borrowed.chapters[1].paragraphs[0] += ' 그럼 오늘은 여기까지다냥.';
  assert.match(scoreSample(borrowed, tarotEntry).join('\n'), /uses 영냥이's '~냥' tic/);
  const impostor = clone(tarot);
  impostor.chapters[0].paragraphs[0] = `저는 네오예요. ${impostor.chapters[0].paragraphs[0]}`;
  assert.match(scoreSample(impostor, tarotEntry).join('\n'), /speaks as 네오/);
});

test('every tarot card needs its own reading that names the card and its position, plus the flow', () => {
  const thin = clone(tarot);
  thin.tarot.cards[1].reading = '현재 자리의 카드예요. 시작해 보세요.';
  delete thin.tarot.flow;
  const issues = scoreSample(thin, tarotEntry).join('\n');
  assert.match(issues, /tarot\.cards\[1\] reading is \d+ chars/);
  assert.match(issues, /never names 완드 에이스/);
  assert.match(issues, /flow between cards/);
});

test('mutation: a weakness without what helps fails, and a lead-in with no action behind it is not help', () => {
  assert.deepEqual(scoreSample(saju, sajuEntry), []);
  const mute = clone(saju);
  for (const chapter of mute.chapters) {
    chapter.paragraphs = chapter.paragraphs.map((text) => splitSentences(text).filter((part) => !/도움이\s*(?:돼|되|됩)/u.test(part.text)).map((part) => part.text).join(' ')).filter(Boolean);
  }
  assert.match(scoreSample(mute, sajuEntry).join('\n'), /help-after-weakness: chapters\[\d+\] names a weakness/);
  // 'answer' 는 절들이 한 답으로 이어지는 상담이다: 뒤 절의 처방은 앞 절의 약점을 풀고, 그 처방이 없으면 문다. 근거 목록은 채점하지 않는다.
  const answer = (advice) => ({ schema: saju.schema, chapters: [
    { role: 'temperament', paragraphs: ['일이 몰리면 혼자 떠안다가 지치기 쉬워요.'] }, { role: 'counsel', paragraphs: [advice] },
    { role: 'evidence', paragraphs: ['겁재가 강해 고집이 세집니다.'] },
  ] });
  const helpIssues = (sample, helpAfterWeakness) => scoreSample(sample, { helpAfterWeakness }).filter((issue) => issue.startsWith('help-after-weakness'));
  assert.deepEqual(helpIssues(answer('부탁받은 일을 하루 묵혀 답하면 도움이 돼요.'), 'answer'), []);
  assert.equal(helpIssues(answer('부탁받은 일을 하루 묵혀 답하면 도움이 돼요.'), true).length, 2);
  assert.match(helpIssues(answer('부탁받은 일은 하루 묵혀 답해요.'), 'answer').join('\n'), /^help-after-weakness: chapters\[0\]/);
  // 새 라운드는 목록 항목에 규칙을 켜기 전까지 채점하지 않는다.
  assert.deepEqual(scoreSample(mute, { ...sajuEntry, helpAfterWeakness: false }).filter((issue) => issue.startsWith('help-after-weakness')), []);
  const weak = '일이 몰리면 혼자 떠안다가 지치기 쉬워.';
  for (const [paragraphs, followed] of [
    [[weak, '이럴 때는 이렇게 하면 도움이 돼. 남은 일을 세 칸으로 나눠 적어 봐.'], true],
    [[weak, '하루를 마칠 때 한 줄씩 적어 두면 도움이 돼.'], true],
    [[weak, '이럴 때는 이렇게 하면 도움이 돼.'], false],
    [[weak, '남은 일을 세 칸으로 나눠 적어 봐.'], false],
    [['하루를 마칠 때 한 줄씩 적어 두면 도움이 돼.', weak], false],
    [['지금은 충동적으로 판을 엎고 싶어져.'], false],
    // "…을 조심하세요"는 위험을 짚는 말이지 따라 할 행동이 아니다.
    [['혼자 결론을 내리는 패턴을 조심하세요.'], false],
    // 이미 풀린 상태와 예로 든 대사는 약점이 아니다.
    [['부담 없이 시작하는 사람이야. 안정만 고집하지도 않아.', "친구가 '나 요즘 불안해' 하고 말하면 끝까지 들어 줘."], true],
  ]) assert.equal(weaknessFollowUp(paragraphs).followed, followed, paragraphs.join(' / '));
});

test('fixed-copy sources are scanned for hedges in string literals, not comments', () => {
  const source = "// 이 주석은 단정하지 않습니다.\nconst copy = '대운 풀이는 참고용입니다.';\nconst ok = `${name}님은 시작하는 힘이 커요.`;";
  const issues = scoreSource(source, { status: 'enforced' });
  assert.equal(issues.length, 1);
  assert.match(issues[0], /hedge\(reference-only\)/);
});
