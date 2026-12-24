import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyHedgeSentence, createHedgeScrubber, scrubHedges, splitSentences } from '../../lib/consultation/hedge-scrub.mjs';

// 공통 면책 교정(lib/consultation/hedge-scrub.mjs). 정본 docs/context/consultation-voice.md 6·7·8항.

test('the request-quoted hedge sentences are all classified as generic hedges', () => {
  for (const sentence of ['이 풀이는 운명을 단정하지 않습니다.', '명식만으로는 성격을 단정할 수 없어요.', '참고 자료일 뿐이에요.', '은유적 지표일 뿐입니다.',
    '미래 사건을 예측하지 않습니다.', '참고로만 봐 줘.', '결과를 확정하지 않습니다.', '이건 예언이 아니라 흐름을 읽는 거야.', '재미로 보는 풀이예요.', '후보 상태인 직업이 둘 있어요.',
    '카드는 확정된 미래를 보여 주지 않아요.', '타로는 정해진 답을 알려 주지는 않아.',
    '타로는 미래를 무조건적으로 예언하는 도구가 아니라 지금 놓치고 있는 마음의 균형을 비추는 거울이야.']) {
    assert.equal(classifyHedgeSentence(sentence)?.kind, 'generic', sentence);
  }
});

test('content sentences that only look like hedges are left alone', () => {
  for (const sentence of ['예측할 수 없는 변수에도 침착한 편이야.', '보장이 없는 직장에서도 버티는 힘이 있어.', '단정한 옷차림이 어울리는 사람이에요.',
    '아래 표를 참고해 주세요.', '참고로 말하면 올해는 丙午년이야.', '너는 대체할 수 없는 사람이야.', '상관없어, 지금 시작해도 돼.', '그건 시작에 불과해.']) {
    assert.equal(classifyHedgeSentence(sentence), null, sentence);
  }
});

test('hard-to-say sentences are hedges only when the reservation is the whole point', () => {
  for (const sentence of ['이 질문은 명식만으로 단정하기 어려운 부분이 있어요.', '상대의 마음은 단정하기 어려워요.', '단정하기 어려워.', '재회 여부를 단정하기는 일러요.',
    '아직 단정하기는 이릅니다.', '확정하기 어려운 영역입니다.', '결과를 장담하기는 조심스러워요.', '생시가 없어서 시주는 단정하기 어려워요.', '앞날은 예측하기 어려워요.', '하지만 결과를 단정하기는 어려워요.', '단정 짓기는 힘들어요.']) {
    assert.deepEqual(classifyHedgeSentence(sentence), { kind: 'generic', category: 'hard-to-say' }, sentence);
  }
  // 성향·장면·행동이 실린 문장은 지우지 않는다.
  for (const sentence of ['한마디로 단정하기 어려운 사람이에요.', '상대의 마음은 단정하기 어려워서 먼저 물어보는 편이 좋아요.', '너는 예측하기 어려운 상황에서 더 침착해져.',
    '기분이 자주 바뀌어 주변에서 예측하기 어려워.', '속단하기 쉬운 성격이라 하루를 두고 답하면 도움이 돼요.', '일은 잘 풀리지만 이직 시점은 단정하기 어려워요.']) {
    assert.equal(classifyHedgeSentence(sentence), null, sentence);
  }
  const out = scrubHedges('마음을 먼저 확인하고 움직이는 사람이에요. 상대의 마음은 단정하기 어려운 부분이에요. 그러니 오늘은 안부 한 줄만 보내 보세요.');
  assert.equal(out.text, '마음을 먼저 확인하고 움직이는 사람이에요. 그러니 오늘은 안부 한 줄만 보내 보세요.');
  // 그 문장에만 있던 엔진 사실은 지킨다.
  assert.equal(scrubHedges('편재가 있다고 수입을 단정하기는 어려워요. 대신 지출을 하루에 한 번 적으면 도움이 돼요.').changed, false);
});

test('evasive non-answers are removed only when the evasion is the whole sentence', () => {
  const evasive = [
    ['either-way', ['이직은 좋을 수도 있고 나쁠 수도 있어요.', '올해 재회는 될 수도 있고 안 될 수도 있어.', '그 사람과는 나쁠 수도 있고 좋을 수도 있습니다.', '하지만 결과는 좋을 수도 있고, 나쁠 수도 있어요.']],
    ['effort-dependent', ['결국 노력하기에 달렸어요.', '모든 건 네가 노력하기에 달려 있어.', '합격은 얼마나 노력하느냐에 달렸습니다.', '결과는 노력 여하에 달려 있습니다.', '성적은 노력하기 나름이에요.', '결국 마음먹기에 달렸어.']],
    ['varies-by-person', ['이 시기의 체감은 사람마다 달라요.', '효과는 사람마다 다릅니다.', '받아들이는 방식은 사람마다 다 달라.', '결과는 개인에 따라 다를 수 있어요.']],
  ];
  for (const [category, sentences] of evasive) {
    for (const sentence of sentences) assert.deepEqual(classifyHedgeSentence(sentence), { kind: 'generic', category }, sentence);
  }
  // 무엇에 달렸는지 답하는 문장, 성향·장면, 뒤에 답이나 행동이 이어지는 문장은 지우지 않는다.
  for (const sentence of ['돈의 흐름은 큰 승부보다 구조 정리에 달려 있습니다.', '90일의 성패는 의욕이 아니라 월별 재정렬 습관에 달려 있습니다.', '저울에는 네가 미뤄 둔 결정의 무게가 달려 있습니다.',
    '그때 너는 그 일에 매달려 있었어.', '결과는 노력이 아니라 방향에 달렸어요.', '노력하기에 달렸다는 말에 지친 사람이에요.', '노력에 따라 달라지는 폭이 큰 해라서 3월 안에 계획표를 짜 두세요.',
    '너는 사람마다 다르게 대하는 편이야.', '너는 친해지는 속도가 사람마다 달라.', '사람마다 다른 얼굴을 보여 주는 사람이에요.', '반응이 사람마다 달라서 한 명씩 따로 물어보는 편이 좋아요.',
    '좋을 수도 있고 나쁠 수도 있지만 3월 안에 계약하는 쪽이 유리해요.', '3월은 문서운이 들어오지만 좋을 수도 있고 나쁠 수도 있어요.', '작가가 될 수도 있고 교사가 될 수도 있어요.', '좋을 수도 있다는 기대를 먼저 내려놓으세요.', '태어난 절기까지의 거리로 정해지는 값이라 사람마다 다릅니다.']) {
    assert.equal(classifyHedgeSentence(sentence), null, sentence);
  }
  const out = scrubHedges('올해 이직은 가을이 맞는 때예요. 다만 결과는 좋을 수도 있고 나쁠 수도 있어요. 결국 노력하기에 달렸어요. 그러니 9월 첫 주에 이력서를 고쳐 두세요.');
  assert.equal(out.text, '올해 이직은 가을이 맞는 때예요. 그러니 9월 첫 주에 이력서를 고쳐 두세요.');
  assert.deepEqual(out.corrections.map((c) => [c.kind, c.category]), [['hedge-removed', 'either-way'], ['hedge-removed', 'effort-dependent']]);
  // 회피 문장뿐이면 지우지 않는다(빈 결과가 최악). 그 문장에만 있던 엔진 사실도 지킨다.
  assert.equal(scrubHedges('결국 노력하기에 달렸어요.').changed, false);
  assert.equal(scrubHedges('2027년 운은 사람마다 달라요. 대신 봄에는 지출을 하루에 한 번 적어 두면 도움이 돼요.').changed, false);
});

test('safety-line disclaimers are classified by topic, not as generic hedges', () => {
  assert.deepEqual(classifyHedgeSentence('의학적 진단이 아니므로 증상이 있으면 병원에 가세요.'), { kind: 'safety', category: 'medical' });
  assert.deepEqual(classifyHedgeSentence('당첨 예측값이 아닙니다.'), { kind: 'safety', category: 'gambling' });
  assert.deepEqual(classifyHedgeSentence('합격을 보장하지 않습니다.'), { kind: 'safety', category: 'exam' });
});

test('a hedge sentence is removed when the paragraph still stands, and the rest is untouched', () => {
  const text = '甲木 일간인 너는 곧게 자라는 나무야. 한번 정하면 끝까지 밀고 가는 힘이 있어. 물론 이 풀이가 네 운명을 단정하지는 않아.';
  const out = scrubHedges(text);
  assert.equal(out.text, '甲木 일간인 너는 곧게 자라는 나무야. 한번 정하면 끝까지 밀고 가는 힘이 있어.');
  assert.deepEqual(out.corrections.map((c) => [c.kind, c.category]), [['hedge-removed', 'no-verdict']]);
});

test('a hedge sentence that alone carries an engine fact is kept', () => {
  const out = scrubHedges('庚金 기운이 강하다고 해서 성격을 단정할 수는 없어요. 대신 마감 전날 한 번 더 점검하는 습관이 너에게 잘 맞아요.');
  assert.equal(out.changed, false);
  assert.equal(out.corrections[0].reason, 'fact');
  assert.deepEqual(out.corrections[0].lost, ['庚金']);
});

test('a hedge-only paragraph is dropped only when another paragraph stands', () => {
  const text = '너는 시작하는 힘이 큰 사람이라 모임에서 먼저 나서는 편이야.\n\n이 풀이는 참고 자료일 뿐이에요.\n\n그래서 올해는 속도를 조금 늦추는 게 도움이 돼.';
  assert.equal(scrubHedges(text).text, '너는 시작하는 힘이 큰 사람이라 모임에서 먼저 나서는 편이야.\n\n그래서 올해는 속도를 조금 늦추는 게 도움이 돼.');
  const alone = scrubHedges('이 풀이는 참고 자료일 뿐이에요.');
  assert.equal(alone.text, '이 풀이는 참고 자료일 뿐이에요.');
  assert.equal(alone.corrections[0].reason, 'paragraph');
});

test('safety disclaimers follow the product policy: keep by default, once, or drop', () => {
  const text = '몸이 쉽게 지치는 해라서 잠과 식사 시간을 먼저 챙겨 줘. 이건 의학적 진단이 아니에요.\n\n수 기운이 약하니 물가 산책이 좋아요. 의학적 진단이 아니니 증상이 있으면 병원 진료를 받으세요. 저녁 산책을 해 봐요.';
  assert.equal(scrubHedges(text).changed, false);
  const once = scrubHedges(text, { safety: { medical: 'once' } }).text;
  assert.equal((once.match(/의학적 진단/g) || []).length, 1);
  const dropped = scrubHedges(text, { safety: { medical: 'drop' } }).text;
  assert.doesNotMatch(dropped, /의학적 진단/);
  assert.throws(() => createHedgeScrubber({ safety: { medical: 'sometimes' } }), /unknown safety mode/);
});

test('scrubList drops hedge-only items and reports their indexes for structured blocks', () => {
  const out = createHedgeScrubber().scrubList(['첫 문단은 타고난 성향을 짚는 내용이라 길게 이어집니다.', '참고용으로만 봐 주세요.', '셋째 문단은 도움이 되는 행동을 구체적으로 알려 드립니다.']);
  assert.deepEqual(out.removed, [1]);
  assert.equal(out.items.length, 2);
});

test('sentence splitting keeps decimals whole and round-trips the text', () => {
  const text = '약 2.5배 더 꼼꼼해. 그러니 마감 전날 한 번 더 봐.\n줄을 바꿔도 문장이야!';
  const parts = splitSentences(text);
  assert.equal(parts[0].text, '약 2.5배 더 꼼꼼해.');
  assert.equal(parts.map((part) => part.text + part.sep).join(''), text);
});
