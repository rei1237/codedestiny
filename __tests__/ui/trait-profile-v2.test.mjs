import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { approvedSajuLabels, selectSajuAuthority } from '../../worker/lib/saju-authority-consumer.js';
import { possibleHourPillars } from '../../lib/saju/natal-core/relations.mjs';
import { STEM_ORDER, BRANCH_ORDER } from '../../lib/saju/natal-core/tables.mjs';
import { classifyHedgedPrediction } from '../../lib/consultation/hedged-prediction.mjs';
import { classifyUniversalTrait } from '../../lib/consultation/universal-traits.mjs';
import { classifyHedgeSentence } from '../../lib/consultation/hedge-scrub.mjs';
import { isActionSentence, isWeaknessSentence } from '../../lib/consultation/weakness-help.mjs';
import { assembleTraitProfile, assignTraitFacts, findTraitInText, leadSignature, missingTraitParagraphs, traitCustomerParagraphs, traitFact, traitProfilePromptLines, traitResultParagraphs, traitSpeech } from '../../worker/lib/trait-profile/frame.js';
import { buildSajuTraitProfileV2 as build, MONTH_CELLS, MONTH_ORDER } from '../../worker/lib/trait-profile/saju-profile.js';
import { DAY_PILLAR_CELLS } from '../../worker/lib/trait-profile/kb/saju-day.js';
import { DAY_STEM_TOPICS } from '../../worker/lib/trait-profile/kb/saju-topics.js';
import * as STRUCTURE from '../../worker/lib/trait-profile/kb/saju-structure.js';
import { pinTraitFirst, sajuTraitFirstLines, selectTraitFirst, traitFirstShadowCheck } from '../../worker/lib/trait-profile/index.js';
import { engineRolloutEnv, traitProfileV2On } from '../../worker/lib/engine-rollout.js';

const WOMAN_1990 = { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' };
// 재현 가능한 무작위 명식. 오호둔·오자시두로 월주와 시주를 맞춘다.
function charts(count, seed = 11) {
  const next = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); };
  return Array.from({ length: count }, () => {
    const y = next(60), d = next(60), m = next(12), hour = possibleHourPillars(STEM_ORDER[d % 10])[next(12)];
    return { year: STEM_ORDER[y % 10] + BRANCH_ORDER[y % 12], month: STEM_ORDER[((y % 5) * 2 + 2 + m) % 10] + BRANCH_ORDER[(2 + m) % 12], day: STEM_ORDER[d % 10] + BRANCH_ORDER[d % 12], hour: hour.g + hour.j };
  });
}
// 원고 한 칸 → { 문장들, 약점, 도움 }
const CELLS = [
  ...Object.entries(MONTH_CELLS).flatMap(([stem, rows]) => rows.map((c, i) => ({ id: stem + MONTH_ORDER[i], lines: c.slice(2), weakness: c[7], help: c[8] }))),
  ...Object.entries(DAY_PILLAR_CELLS).map(([id, c]) => ({ id, lines: c.slice(2), weakness: c[5], help: c[6] })),
  ...Object.entries(STRUCTURE).flatMap(([group, rows]) => Object.entries(rows).map(([id, c]) => ({ id: `${group}.${id}`, lines: c.slice(5).filter(Boolean), weakness: c[9], help: c[10] }))),
];
const TOPIC_ROWS = Object.entries(DAY_STEM_TOPICS).flatMap(([stem, rows]) => Object.entries(rows).map(([topic, [line, help]]) => ({ id: `${stem}.${topic}`, lines: [line, help], help })));

test('the manuscript covers every day master by month, every day pillar and six topics per day master', () => {
  assert.equal(Object.keys(MONTH_CELLS).length, 10);
  for (const rows of Object.values(MONTH_CELLS)) { assert.equal(rows.length, 12); for (const c of rows) assert.ok(c.length === 9 && c.every(Boolean)); }
  assert.equal(Object.keys(DAY_PILLAR_CELLS).length, 60);
  for (let i = 0; i < 60; i++) assert.ok(DAY_PILLAR_CELLS[STEM_ORDER[i % 10] + BRANCH_ORDER[i % 12]]);
  assert.equal(TOPIC_ROWS.length, 60);
});

test('no sentence is reused, hedged, disclaiming, honorific, gendered or medical, and each weakness is followed by something to do', () => {
  const seen = new Map();
  for (const { id, lines, weakness, help } of [...CELLS, ...TOPIC_ROWS]) {
    for (const line of lines) {
      assert.ok(!seen.has(line), `${id} repeats ${seen.get(line)}: ${line}`);
      seen.set(line, id);
      assert.match(line, /요\.$/u, `${id}: ${line}`);
      assert.equal(classifyHedgedPrediction(line), null, `${id}: ${line}`);
      assert.equal(classifyHedgeSentence(line), null, `${id}: ${line}`);
      assert.equal(classifyUniversalTrait(line), null, `${id}: ${line}`);
      assert.doesNotMatch(line, /당신|남자|여자|남편|(?<!찾|알|깎)아내|남성|여성|우울증|질병|수술|이혼|단명|파산|팔자/u, `${id}: ${line}`);
    }
    assert.ok(isActionSentence(help), `${id}: ${help}`);
    if (weakness) assert.ok(isWeaknessSentence(weakness), `${id}: ${weakness}`);
  }
});

test('month cells are written apart from each other, not one template with swapped words', () => {
  const grams = (text) => { const t = text.replace(/것이 (?:가장 큰 )?(?:장점|약점)이에요/gu, '').replace(/[^가-힣]/gu, ''); return new Set(Array.from({ length: t.length - 2 }, (_, i) => t.slice(i, i + 3))); };
  const rows = CELLS.slice(0, 120).map((cell) => [cell.id, grams(cell.lines.join(' '))]);
  for (let i = 0; i < rows.length; i++) for (let k = i + 1; k < rows.length; k++) {
    const both = [...rows[i][1]].filter((g) => rows[k][1].has(g)).length;
    assert.ok(both / (rows[i][1].size + rows[k][1].size - both) < 0.12, `${rows[i][0]} and ${rows[k][0]}`);
  }
});

test('1,500 random charts open with more than 300 trait combinations and none takes more than 3 percent', () => {
  const combos = new Map(), openings = new Set();
  for (const pillars of charts(1500)) {
    const profile = build({ pillars });
    const key = leadSignature(profile);
    combos.set(key, (combos.get(key) || 0) + 1);
    openings.add(traitCustomerParagraphs(profile).join(' '));
  }
  assert.ok(combos.size >= 300, String(combos.size));
  assert.ok(Math.max(...combos.values()) / 1500 <= 0.03);
  assert.ok(openings.size >= 300, String(openings.size));
});

test('facts inside one profile, and between the same person with and without a birth time, never oppose each other in the same setting', () => {
  const opposed = (a, b) => a.key !== b.key && a.place === b.place && Object.keys(a.axes).some((axis) => b.axes[axis] && b.axes[axis] !== a.axes[axis]);
  for (const pillars of charts(400, 99)) {
    const known = build({ pillars }), unknown = build({ pillars: { ...pillars, hour: null } });
    assert.ok(known.facts.length <= 8 && known.tensions.length <= 2);
    assert.equal(unknown.headline.key, known.headline.key);
    for (const a of known.facts) for (const b of [...known.facts, ...unknown.facts]) assert.ok(!opposed(a, b), `${JSON.stringify(pillars)} ${a.key} vs ${b.key}`);
    for (const { a, b, synthesis } of known.tensions) {
      assert.ok(known.facts.some((f) => f.key === a) && known.facts.some((f) => f.key === b));
      assert.match(synthesis, /는데, .+요\. /u);
    }
  }
});

test('an unknown birth time keeps only facts true for all twelve hours and never names a structure or strength verdict', () => {
  for (const pillars of charts(40, 5)) {
    const unknown = build({ pillars: { ...pillars, hour: null } });
    assert.equal(unknown.timeUnknown, true);
    assert.ok(!unknown.facts.some((f) => ['격국', '강약의 원인'].includes(f.layer)));
    assert.ok(unknown.facts.every((f) => !/시주/u.test(f.evidence)), JSON.stringify(unknown.facts.map((f) => f.evidence)));
    assert.deepEqual(build({ pillars, timeUnknown: true }), unknown);
  }
});

test('structure and strength facts follow the approved labels, and a stored authority wins', () => {
  for (const pillars of charts(200, 3)) {
    const labels = approvedSajuLabels(pillars), profile = build({ pillars });
    const structure = profile.facts.find((f) => f.layer === '격국'), power = profile.facts.find((f) => f.layer === '강약의 원인');
    if (structure) { assert.equal(labels.gyeokgukStatus, 'evaluated'); assert.ok(structure.evidence.includes(labels.gyeokguk)); }
    if (power) { assert.equal(labels.jong.isJong, false); assert.ok(power.evidence.includes(labels.strength)); }
    if (labels.jong.isJong) assert.ok(!power && !profile.facts.some((f) => f.layer === '십성 조합'));
  }
  const split = Object.fromEntries(Object.entries(WOMAN_1990).map(([pos, p]) => [pos, { stem: p[0], branch: p[1] }]));
  const authority = selectSajuAuthority(split, { enabled: true });
  assert.ok(authority);
  assert.deepEqual(build({ pillars: split, authority }).facts.map((f) => f.key), build({ pillars: WOMAN_1990 }).facts.map((f) => f.key));
});

test('the approved 1990-05-15 sample opens with the approved recognition in the approved order', () => {
  const profile = build({ pillars: WOMAN_1990 });
  assert.equal(profile.version, 'trait-profile-v2');
  const [opening, balance] = traitCustomerParagraphs(profile);
  assert.ok(opening.startsWith('맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가요. 그래서 다들 강한 사람으로 봐요. 속에서는 "내가 놓으면 무너진다"는 마음이 먼저 움직여요.'), opening);
  assert.ok(balance.startsWith('약속을 끝까지 지키는 것이 가장 큰 장점이에요. 지친 뒤에야 도움을 청하는 것이 약점이에요. 일을 맡는 날에 '), balance);
  assert.equal(traitCustomerParagraphs(profile, { compact: true }).length, 1);
  assert.doesNotMatch(traitCustomerParagraphs(profile).join(' '), /일간|격국|십성|신약|신강|편관|조후|지장간/u, 'terms stay in evidence');
});

test('chapters share the facts without repeating one, the first chapter carries the headline and later ones fit their topic', () => {
  const chapters = ['', 'work', 'money', 'love', 'people', 'mind', 'decision', 'love', 'work', 'money', 'mind'].map((topic, i) => ({ id: `c${i}`, topic }));
  for (const pillars of charts(150, 21)) {
    const profile = build({ pillars }), rows = assignTraitFacts(profile, chapters);
    assert.equal(rows[0].role, 'lead');
    assert.equal(rows[0].facts[0], profile.headline);
    const used = rows.flatMap((row) => row.facts.map((f) => f.key));
    assert.equal(new Set(used).size, used.length);
    const paragraphs = traitResultParagraphs(profile, chapters).flatMap((row) => row.paragraphs);
    assert.equal(new Set(paragraphs).size, paragraphs.length);
    assert.ok(rows.slice(1, 5).every((row) => row.role !== 'none'));
  }
  assert.deepEqual(assignTraitFacts(null, [{ id: 'a' }])[0].role, 'none');
});

test('one person never reads the same linking phrase twice, while strengths and weaknesses stay easy to spot', () => {
  const chapters = ['', 'work', 'love', 'money', 'people', 'mind', 'decision'].map((topic, i) => ({ id: `c${i}`, topic }));
  for (const pillars of charts(400, 77)) {
    const rows = traitResultParagraphs(build({ pillars }), chapters), sentences = rows.flatMap((row) => row.paragraphs).join(' ').split(/(?<=[.?!])\s+/u);
    const count = (pattern) => sentences.filter((line) => pattern.test(line)).length;
    for (const word of ['대신', '하지만', '그런데', '다만', '그러면서도', '사실은', '실은', '알고 보면', '다들', '주변에서는', '사람들은']) assert.ok(count(new RegExp(`^${word} `, 'u')) <= 1, `${word}: ${JSON.stringify(pillars)}`);
    for (const phrase of [/도움이 돼요\.$/u, /장점이에요\.$/u, /이런 마음이 들어요/u, /또 다른 얼굴/u, /이런 모습[^.]*나와요\.$/u]) assert.ok(count(phrase) <= 1, `${phrase}: ${JSON.stringify(pillars)}`);
    const [, balance] = rows[0].paragraphs, steps = balance.split(/(?<=\.)\s+/u);
    assert.ok(/(?:장점|약점)이에요\./u.test(balance) && isWeaknessSentence(steps[1]) && isActionSentence(steps.at(-1)), balance);
  }
});

test('prompt lines carry the six steps with evidence, and only the assigned facts when a chapter asks', () => {
  const profile = build({ pillars: WOMAN_1990 }), all = traitProfilePromptLines(profile).join('\n');
  for (const label of ['장면', '남들이 오해하는 점', '지키려던 속마음', '장점', '약점', '도움이 되는 행동', '승인 판정 편관격', '쓰는 법']) assert.ok(all.includes(label), label);
  const one = traitProfilePromptLines(profile, { facts: [profile.facts[1]] }).join('\n');
  assert.ok(one.includes('편관격') && !one.includes('대표 성향'));
  assert.deepEqual(traitProfilePromptLines(null), []);
  assert.match(traitProfilePromptLines(build({ pillars: { ...WOMAN_1990, hour: null } })).join('\n'), /태어난 시각을 몰라/u);
});

test('a missing trait is offered as a paragraph, a present one is left alone, and casual speech is derived from the manuscript', () => {
  const profile = build({ pillars: WOMAN_1990 });
  assert.equal(missingTraitParagraphs(profile, '올해 이직운은 가을에 열려요. 서류를 먼저 준비하세요.').length, 1);
  assert.deepEqual(missingTraitParagraphs(profile, traitCustomerParagraphs(profile).join('\n')), []);
  assert.equal(findTraitInText(profile.headline, '').present, false);
  for (const { lines } of [...CELLS, ...TOPIC_ROWS]) for (const line of lines) assert.doesNotMatch(traitSpeech(line, 'hae'), /요\.$|시\.$|아니에\.$/u);
  assert.equal(traitSpeech('둘 중 하나를 골라 두세요.', 'hae'), '둘 중 하나를 골라 둬.');
  assert.equal(traitSpeech('"제가 해 볼게요"부터 말해요.', 'hae'), '"제가 해 볼게요"부터 말해.');
});

test('the shared frame accepts another system, drops a same-setting opposite and rejects an incomplete fact', () => {
  const cell = (key, weight, extra = {}) => traitFact({ key, layer: 'x', label: key, evidence: 'e', weight, scene: `${key} 장면이에요.`, need: 'n', strength: 's', weakness: 'w', help: 'h', ...extra });
  const profile = assembleTraitProfile({ system: 'ziwei', kbVersion: 'k', candidates: [cell('low', 1, { axes: 'v-', place: 'duty' }), cell('top', 9, { axes: 'v+', place: 'duty' }), cell('other', 5, { axes: 'v-', place: 'close' })] });
  assert.deepEqual(profile.facts.map((f) => f.key), ['top', 'other']);
  assert.equal(profile.tensions.length, 1);
  assert.equal(assembleTraitProfile({ system: 'ziwei', kbVersion: 'k' }), null);
  assert.throws(() => traitFact({ key: 'a', layer: 'x', label: 'a', evidence: 'e', weight: 1, scene: 's' }), /INCOMPLETE_TRAIT_FACT/u);
  assert.equal(build({ pillars: { year: '??' } }), null);
});

test('only the listed products are switched on, both pins are honoured, and the first edition stays byte for byte', () => {
  const env = engineRolloutEnv({});
  for (const id of ['fusion', 'guardian', 'love-codex', 'neo', 'karma', 'tea-house', 'ziwei-ai', 'ziwei-deep', 'astrology-ai', 'vedic-ai', 'nakshatra-ai', 'ziwei_ai_prompt_generator', 'sukuyo_ai_prompt_generator', 'astrology_ai_prompt_generator', 'vedic_ai_prompt_generator', 'human-design-report']) assert.equal(selectTraitFirst(env, id), 'v2');
  for (const id of ['heukwol', 'life-book', 'love-secret', 'new-year', 'saju-ai']) { assert.equal(traitProfileV2On(env, id), false); assert.equal(selectTraitFirst(env, id), 'v1'); }
  const on = engineRolloutEnv({ TRAIT_PROFILE_V2: 'karma, new-year' });
  assert.equal(selectTraitFirst(on, 'karma'), 'v2');
  assert.equal(selectTraitFirst(on, 'heukwol'), 'v1');
  assert.equal(selectTraitFirst(on), 'v1', 'callers that pass no id are unchanged');
  assert.equal(traitProfileV2On({ TRAIT_PROFILE_V2: 'true' }, 'any'), true);
  assert.equal(pinTraitFirst({ traitFirst: 'v1' }, on, 'karma'), 'v1');
  assert.equal(pinTraitFirst({ traitFirst: 'v2' }, env, 'karma'), 'v2');
  for (const old of [{}, { traitFirst: null }, { traitFirst: 'v3' }]) assert.equal(pinTraitFirst(old, on, 'karma'), null);
  const chart = { pillars: WOMAN_1990, power: { isStrong: false } };
  const v1 = sajuTraitFirstLines(chart, { traitFirst: 'v1', seed: 's' }).join('\n');
  assert.equal(createHash('sha256').update(v1).digest('hex'), 'de2f0b943f74020de81d4f67013fdcce70c506e99bada87c1c674903b0f555f7');
  assert.match(sajuTraitFirstLines(chart, { traitFirst: 'v2' })[0], /타고난 성향 근거/u);
  assert.deepEqual(sajuTraitFirstLines(chart, { traitFirst: 'v3' }), []);
  assert.equal(traitFirstShadowCheck(chart, '', { traitFirst: 'v2' }).ok, false);
});
