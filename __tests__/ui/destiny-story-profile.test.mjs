// 운명 서사 — 운명 프로필 컴파일러(lib/destiny-story/profile/compile.mjs). 매핑 표: docs/context/destiny-story.md 6장.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compileDestinyProfile, DestinyProfileInputError, DESTINY_STAT_KEYS, DESTINY_STAT_SCALE, DESTINY_WIND_OF_VERDICT, DESTINY_BOND_KEYS,
} from '../../lib/destiny-story/profile/compile.mjs';
import { calculateNatalSaju } from '../../lib/korean-calendar/natal.js';
import { analyzeNatalCore } from '../../lib/saju/natal-core/index.mjs';
import { evaluateLuckDynamics } from '../../lib/saju/luck-dynamics.mjs';
import { buildTemperamentSummary } from '../../lib/saju/temperament-summary.mjs';

const place = { name: '서울', longitude: 126.978, latitude: 37.5665, timezone: 'Asia/Seoul' };
const birth = (extra) => ({ calendarType: 'solar', birthPlace: place, ...extra });
const SAMPLES = [
  birth({ birthDate: '1992-08-15', birthTime: '14:30', gender: 'F' }),
  birth({ birthDate: '1990-03-02', birthTime: '08:10', gender: 'M' }),
  birth({ birthDate: '1985-12-24', birthTime: '23:40', gender: 'M' }),
  birth({ birthDate: '2001-06-07', birthTime: '05:05', gender: 'F' }),
  birth({ birthDate: '1978-01-30', birthTime: '11:20', gender: 'F', calendarType: 'lunar' }),
  birth({ birthDate: '1969-04-11', birthTime: '17:50', gender: 'M' }),
  birth({ birthDate: '1996-10-19', birthTimeUnknown: true, gender: 'M' }),
];
const coreOf = (input) => {
  const { pillars } = calculateNatalSaju(input);
  const p = (s) => ({ g: s?.[0] || '', j: s?.[1] || '' });
  const natal = { y: p(pillars.year), m: p(pillars.month), d: p(pillars.day), h: p(pillars.hour) };
  return { pillars, natal, core: analyzeNatalCore(natal) };
};

test('같은 입력이면 같은 inputHash 와 프로필이 나오고, 명식마다 해시가 다르다', () => {
  const hashes = new Set();
  for (const input of SAMPLES) {
    const a = compileDestinyProfile(input, { asOf: 2027 });
    const b = compileDestinyProfile({ ...input }, { asOf: '2027-03-01' });
    assert.deepEqual(a, b);
    assert.ok(Object.isFrozen(a) && Object.isFrozen(a.stats[0]));
    hashes.add(a.inputHash);
  }
  assert.equal(hashes.size, SAMPLES.length);
  assert.notEqual(compileDestinyProfile(SAMPLES[0], { asOf: 2028 }).inputHash, compileDestinyProfile(SAMPLES[0], { asOf: 2027 }).inputHash);
});

test('능력치 여섯은 기존 십성 무리 개수와 신강약 점수의 순서를 그대로 보존한다', () => {
  for (const input of SAMPLES) {
    const { core } = coreOf(input);
    const { stats } = compileDestinyProfile(input, { asOf: 2027 });
    assert.deepEqual(stats.map((s) => s.key), DESTINY_STAT_KEYS);
    for (const s of stats) assert.ok(s.base >= DESTINY_STAT_SCALE.min && s.base <= DESTINY_STAT_SCALE.max, `${s.key} ${s.base}`);
    const groups = stats.filter((s) => s.key !== 'momentum');
    for (const a of groups) {
      assert.equal(a.evidence.value, core.counts.byRel[a.evidence.source.split('.').pop()]);
      for (const b of groups) assert.equal(Math.sign(a.base - b.base), Math.sign(a.evidence.value - b.evidence.value));
    }
    assert.equal(stats.at(-1).evidence.value, core.strength.score);
    // 성장 여지 표식은 용신이 속한 무리 하나에만 붙고 점수를 바꾸지 않는다.
    assert.ok(stats.filter((s) => s.growth).length <= 1);
  }
  const strong = compileDestinyProfile(SAMPLES[6], { asOf: 2027 }).stats.at(-1);
  const weaker = compileDestinyProfile(SAMPLES[3], { asOf: 2027 }).stats.at(-1);
  assert.ok(strong.evidence.value > weaker.evidence.value && strong.base > weaker.base);
});

test('운의 기류는 evaluateLuckDynamics 판정을 그대로 옮기고 올해가 속한 대운 하나만 current 다', () => {
  for (const input of SAMPLES.slice(0, 6)) {
    const { natal } = coreOf(input);
    const { timing } = compileDestinyProfile(input, { asOf: 2027 });
    assert.ok(timing.eras.length >= 8);
    assert.equal(timing.eras.filter((e) => e.current).length, 1);
    for (const era of timing.eras) {
      const direct = evaluateLuckDynamics({ natal, daeun: era.pillar });
      assert.equal(era.verdict, direct.verdict);
      assert.equal(era.wind, DESTINY_WIND_OF_VERDICT[direct.verdict]);
      assert.deepEqual(era.reasons, direct.reasons);
    }
    const era = timing.eras.find((e) => e.current);
    assert.ok(era.range.startYear <= 2027 && 2027 <= era.range.endYear && era.yearInEra === 2027 - era.range.startYear + 1);
    assert.equal(timing.year.verdict, evaluateLuckDynamics({ natal, daeun: era.pillar, seun: timing.year.pillar }).verdict);
  }
});

test('성향과 서사 요약은 기존 성향 요약·해석 코어의 문장과 근거를 그대로 쓴다', () => {
  for (const input of SAMPLES) {
    const { pillars, core } = coreOf(input);
    const summary = buildTemperamentSummary({ pillars, timeUnknown: !pillars.hour });
    const { personality, narrative } = compileDestinyProfile(input, { asOf: 2027 });
    assert.equal(personality.label, summary.label);
    assert.deepEqual(personality.paragraphs, summary.paragraphs);
    const by = Object.fromEntries(narrative.map((n) => [n.key, n]));
    assert.equal(by.gyeokguk.text, core.gyeokguk.name);
    assert.equal(by.yongsin.text, core.yongsinMethods.final.reason);
    for (const key of ['temperament', 'strength', 'weakness', 'topic:love', 'topic:work']) assert.ok(by[key]?.text && by[key].evidence, key);
  }
});

test('시간 미상은 시주 없이 계산하고 빠진 재료를 dataGaps 에 남긴다', () => {
  const p = compileDestinyProfile(SAMPLES[6], { asOf: 2027 });
  assert.equal(p.pillars.hour, null);
  assert.deepEqual(p.timing.eras, []);
  for (const gap of ['birth-time-unknown', 'ziwei:excluded', 'daeun:birth-time-required']) assert.ok(p.dataGaps.includes(gap), gap);
  assert.ok(p.personality && p.stats.length === 6 && p.timing.year.wind);
  assert.deepEqual(compileDestinyProfile(SAMPLES[0], { asOf: 2027 }).dataGaps, []);
});

test('상대가 있으면 관계 역학 네 축이 붙고, 없으면 null 이다', () => {
  const solo = compileDestinyProfile(SAMPLES[0], { asOf: 2027 });
  const pair = compileDestinyProfile(SAMPLES[0], { asOf: 2027, partner: SAMPLES[1] });
  assert.equal(solo.relationship, null);
  assert.deepEqual(pair.relationship.bonds.map((b) => b.key), DESTINY_BOND_KEYS);
  for (const bond of pair.relationship.bonds) assert.ok(Number.isFinite(bond.value) && bond.value >= 0 && bond.value <= 100);
  assert.notEqual(pair.inputHash, solo.inputHash);
  assert.deepEqual(pair.stats, solo.stats);
  assert.deepEqual(pair.timing, solo.timing);
});

test('좋았던 해·힘들었던 해는 회상 재료로만 붙고 능력치와 기류를 바꾸지 않으며 메모는 싣지 않는다', () => {
  const plain = compileDestinyProfile(SAMPLES[0], { asOf: 2027 });
  const withHistory = compileDestinyProfile(SAMPLES[0], {
    asOf: 2027,
    lifeHistory: [{ year: 2015, outcome: 'good', domain: 'career', intensity: 3, note: '비공개 메모' }, { year: 2009, outcome: 'bad', domain: 'health', intensity: 2 }],
  });
  assert.deepEqual(withHistory.stats, plain.stats);
  assert.deepEqual(withHistory.timing.eras.map((e) => [e.pillar, e.wind, e.current]), plain.timing.eras.map((e) => [e.pillar, e.wind, e.current]));
  assert.deepEqual(withHistory.timing.recalled.map((e) => e.year), [2009, 2015]);
  const era = withHistory.timing.eras.find((e) => e.range.startYear <= 2015 && 2015 <= e.range.endYear);
  assert.deepEqual(era.recalled, [{ year: 2015, outcome: 'good', domain: 'career', intensity: 3 }]);
  assert.ok(!JSON.stringify(withHistory).includes('비공개 메모'));
  assert.notEqual(withHistory.inputHash, plain.inputHash);
});

test('기준 연도가 없으면 현재 시각으로 대신하지 않고 거부한다', () => {
  assert.throws(() => compileDestinyProfile(SAMPLES[0], {}), DestinyProfileInputError);
  assert.throws(() => compileDestinyProfile(SAMPLES[0], { asOf: 'soon' }), DestinyProfileInputError);
});
