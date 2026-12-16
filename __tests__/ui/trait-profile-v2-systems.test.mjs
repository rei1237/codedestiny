import '../../scripts/lib/mock-network-guard.cjs';
// 성향 프로필 2판: 자미두수와 서양 점성. 공용 틀과 사주는 trait-profile-v2.test.mjs 가 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import { classifyHedgedPrediction } from '../../lib/consultation/hedged-prediction.mjs';
import { classifyUniversalTrait } from '../../lib/consultation/universal-traits.mjs';
import { classifyHedgeSentence } from '../../lib/consultation/hedge-scrub.mjs';
import { isActionSentence, isWeaknessSentence } from '../../lib/consultation/weakness-help.mjs';
import natalReading from '../../js/core/astro/natal-reading.js';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';
import { leadSignature, traitCustomerParagraphs, traitProfilePromptLines, traitResultParagraphs, traitSpeech } from '../../worker/lib/trait-profile/frame.js';
import { westernTraitProfileV2 as western, ziweiTraitProfileV2 as ziwei } from '../../worker/lib/trait-profile/index.js';
import * as SAJU_A from '../../worker/lib/trait-profile/kb/saju-month-a.js';
import * as SAJU_B from '../../worker/lib/trait-profile/kb/saju-month-b.js';
import * as SAJU_DAY from '../../worker/lib/trait-profile/kb/saju-day.js';
import * as SAJU_STRUCTURE from '../../worker/lib/trait-profile/kb/saju-structure.js';
import * as SAJU_TOPICS from '../../worker/lib/trait-profile/kb/saju-topics.js';
import * as LIFE from '../../worker/lib/trait-profile/kb/ziwei-life.js';
import * as PALACES from '../../worker/lib/trait-profile/kb/ziwei-palaces.js';
import * as SIGNS from '../../worker/lib/trait-profile/kb/western-signs.js';
import * as STRUCTURE from '../../worker/lib/trait-profile/kb/western-structure.js';

const leaves = (value) => (typeof value === 'string' ? [value] : Object.values(value || {}).flatMap(leaves));
const sentences = (...modules) => modules.flatMap(leaves).filter((text) => /[.?!]$/u.test(text));
const rowsOf = (value) => (Array.isArray(value) && typeof value[0] === 'string' ? [value] : Object.values(value).flatMap(rowsOf));
const CHAPTERS = ['', 'work', 'love', 'money', 'people', 'mind', 'decision'].map((topic, i) => ({ id: `c${i}`, topic }));
const opposed = (a, b) => a.key !== b.key && a.place === b.place && Object.keys(a.axes).some((axis) => b.axes[axis] && b.axes[axis] !== a.axes[axis]);

function random(seed) { return (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); }; }
const two = (n) => String(n).padStart(2, '0');
function births(count, seed = 11) {
  const next = random(seed);
  return Array.from({ length: count }, () => ({ y: 1950 + next(60), m: 1 + next(12), d: 1 + next(28), h: next(24), min: next(60), gender: next(2) ? '여성' : '남성' }));
}
const ziweiChart = ({ y, m, d, h, min, gender }, extra = {}) => calculateZiweiAiChart({ birthDate: `${y}-${two(m)}-${two(d)}`, birthTime: `${two(h)}:${two(min)}`, gender, birthPlace: '서울', calendarType: 'solar', ...extra });

// 무작위 출생의 별자리. 시험에서는 Swiss 대신 astronomy-engine 황경과 항성시로 구한 상승을 쓴다(서울, 온별자리 하우스).
const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const norm = (x) => ((x % 360) + 360) % 360, RAD = Math.PI / 180;
const signAt = (lon) => ({ idx: Math.floor(norm(lon) / 30), deg: norm(lon) % 30 });
function westernChart({ y, m, d, h, min }, known = true) {
  const time = Astronomy.MakeTime(new Date(Date.UTC(y, m - 1, d, (known ? h : 12) - 9, known ? min : 0)));
  const planets = Object.fromEntries(BODIES.map((body) => [body, { sign: signAt(body === 'Sun' ? Astronomy.SunPosition(time).elon : Astronomy.Ecliptic(Astronomy.GeoVector(body, time, true)).elon) }]));
  const chart = { sun: planets.Sun.sign, moon: planets.Moon.sign, planets };
  if (!known) return chart;
  const ramc = (Astronomy.SiderealTime(time) * 15 + 126.98) * RAD, tilt = 23.44 * RAD, lat = 37.57 * RAD;
  return { ...chart, asc: signAt(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(tilt) + Math.tan(lat) * Math.sin(tilt))) / RAD), mc: signAt(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(tilt)) / RAD) };
}

test('the manuscripts cover every case the two charts can produce', () => {
  assert.deepEqual([LIFE.LIFE_STAR_CELLS, LIFE.LIFE_PAIR_CELLS, LIFE.LIFE_EMPTY_CELLS].map((cells) => Object.keys(cells).length), [14, 24, 12]);
  for (const cells of [PALACES.SIHUA_JI_CELLS, PALACES.SIHUA_LU_CELLS]) assert.equal(Object.keys(cells).length, 12);
  for (const cells of [PALACES.INNER_CELLS, PALACES.OUTER_CELLS, ...Object.values(PALACES.PALACE_TOPICS)]) assert.equal(Object.keys(cells).length, 15);
  for (const cells of [SIGNS.SUN_CELLS, SIGNS.ASC_CELLS, SIGNS.MOON_CELLS, SIGNS.MERCURY_CELLS, SIGNS.VENUS_CELLS, SIGNS.MARS_CELLS, STRUCTURE.RULER_HOUSE_CELLS, ...Object.values(SIGNS.SUN_TOPICS)]) assert.equal(cells.length, 12);
  assert.equal(Object.keys(STRUCTURE.ASPECT_CELLS).length, 26);
  assert.equal(Object.keys(STRUCTURE.ELEMENT_CELLS).length, 8);
});

test('no sentence is shared between systems or cells, hedged, disclaiming, honorific, gendered or medical', () => {
  const seen = new Set(sentences(SAJU_A, SAJU_B, SAJU_DAY, SAJU_STRUCTURE, SAJU_TOPICS));
  for (const line of sentences(LIFE, PALACES, SIGNS, STRUCTURE)) {
    assert.ok(!seen.has(line), line);
    seen.add(line);
    assert.match(line, /요\.$/u, line);
    assert.equal(classifyHedgedPrediction(line), null, line);
    assert.equal(classifyHedgeSentence(line), null, line);
    assert.equal(classifyUniversalTrait(line), null, line);
    assert.doesNotMatch(line, /당신|남자|여자|남편|(?<!찾|알|깎)아내|남성|여성|우울증|질병|수술|이혼|단명|파산|팔자/u, line);
    assert.doesNotMatch(traitSpeech(line, 'hae'), /요\.$|시\.$|아니에\.$/u, line);
  }
  const { PALACE_TOPICS, ...cells } = PALACES, { SUN_TOPICS, ...signs } = SIGNS;
  for (const row of [LIFE, cells, signs, STRUCTURE].flatMap(rowsOf)) {
    assert.ok(isWeaknessSentence(row.at(-2)), `${row[0]}: ${row.at(-2)}`);
    assert.ok(isActionSentence(row.at(-1)), `${row[0]}: ${row.at(-1)}`);
  }
  for (const row of [PALACE_TOPICS, SUN_TOPICS].flatMap(rowsOf)) assert.ok(isActionSentence(row[1]), row[1]);
});

test('1,500 random births open differently in each system', () => {
  const measure = (profiles) => { const combos = new Map(); for (const p of profiles) combos.set(leadSignature(p), (combos.get(leadSignature(p)) || 0) + 1); return { size: combos.size, top: Math.max(...combos.values()) / profiles.length }; };
  const people = births(1500);
  const z = measure(people.map((birth) => ziwei(ziweiChart(birth)))), w = measure(people.map((birth) => western({ chart: westernChart(birth) })));
  const u = measure(people.map((birth) => western({ chart: westernChart(birth, false), timeUnknown: true })));
  assert.ok(z.size >= 350 && z.top <= 0.03, JSON.stringify(z));
  assert.ok(w.size >= 800 && w.top <= 0.02, JSON.stringify(w));
  assert.ok(u.size >= 350 && u.top <= 0.03, JSON.stringify(u));
});

test('one person is never told opposite things in the same setting, nor the same linking phrase twice', () => {
  for (const birth of births(300, 99)) {
    const known = western({ chart: westernChart(birth) }), unknown = western({ chart: westernChart(birth, false), timeUnknown: true }), star = ziwei(ziweiChart(birth));
    for (const a of known.facts) for (const b of [...known.facts, ...unknown.facts]) assert.ok(!opposed(a, b), `${JSON.stringify(birth)} ${a.key} vs ${b.key}`);
    for (const a of star.facts) for (const b of star.facts) assert.ok(!opposed(a, b), `${JSON.stringify(birth)} ${a.key} vs ${b.key}`);
    for (const profile of [known, unknown, star]) {
      assert.ok(profile.facts.length <= 8 && profile.tensions.length <= 2);
      const rows = traitResultParagraphs(profile, CHAPTERS), lines = rows.flatMap((row) => row.paragraphs).join(' ').split(/(?<=[.?!])\s+/u);
      for (const word of ['대신', '하지만', '그런데', '다만', '그러면서도', '사실은', '실은', '알고 보면', '다들', '주변에서는', '사람들은']) assert.ok(lines.filter((line) => line.startsWith(`${word} `)).length <= 1, `${word}: ${JSON.stringify(birth)} ${profile.system}`);
      assert.equal(lines.filter((line) => /장점이에요\.$/u.test(line)).length, 1);
      assert.match(rows[0].paragraphs[1], /장점이에요\. .+세요\.$/u);
      assert.doesNotMatch(rows.flatMap((row) => row.paragraphs).join(' '), /명궁|화록|(?<!전)화기|화권|화과|신궁|복덕궁|천이궁|상승|하우스|대립각|태양|수성|금성|화성|토성|해왕성|명왕성|천왕성/u, 'terms stay in evidence');
    }
  }
});

test('an unknown birth time drops the ascendant, houses and a moon that changes sign that day', () => {
  let moved = 0;
  for (const birth of births(200, 5)) {
    const chart = westernChart(birth, false), profile = western({ chart, timeUnknown: true });
    assert.equal(profile.timeUnknown, true);
    assert.ok(profile.facts.every((f) => !/상승|하우스|달과|과 달|와 달/u.test(f.evidence) && !/^(?:asc|ruler):/u.test(f.key)), JSON.stringify(profile.facts.map((f) => f.evidence)));
    const dayMoons = [0, 23].map((h) => natalReading._shared.SIGN[westernChart({ ...birth, h, min: h ? 59 : 0 }).moon.idx]), moon = profile.facts.find((f) => f.layer === '달');
    if (dayMoons[0] !== dayMoons[1]) { moved++; assert.ok(!moon, JSON.stringify(birth)); assert.ok(profile.dataQuality.moving.includes('Moon')); }
    else if (moon) assert.equal(moon.key, `moon:${dayMoons[0]}`);
    // 하루의 별자리를 받으면 정오 자리로 짐작하지 않는다.
    assert.ok(!western({ chart, timeUnknown: true, daySigns: { Moon: [1, 2] } }).facts.some((f) => f.layer === '달'));
  }
  assert.ok(moved > 40, String(moved));
  // 출생지를 몰라 상승이 없으면 시각을 알아도 하우스 없이 쓴다.
  const noPlace = western({ chart: { ...westernChart(births(1)[0]), asc: undefined, mc: undefined } });
  assert.ok(noPlace.facts.every((f) => !/상승|하우스/u.test(f.evidence)) && !noPlace.timeUnknown);
});

test('a Ziwei chart without a birth time says only what the year decides', () => {
  const birth = births(1, 3)[0], unknown = ziwei(ziweiChart(birth, { birthTime: '', birthTimeUnknown: true }));
  assert.deepEqual([unknown.facts.length, unknown.timeUnknown, unknown.dataQuality.partial], [1, true, true]);
  assert.match(unknown.headline.key, /^year:/u);
  assert.match(traitProfilePromptLines(unknown).join('\n'), /태어난 시각을 몰라/u);
});

test('the 1990-05-15 10:30 sample and bad input', () => {
  const birth = { y: 1990, m: 5, d: 15, h: 10, min: 30, gender: '여성' };
  const star = ziwei(ziweiChart(birth)), sky = western({ chart: westernChart(birth) });
  assert.equal(leadSignature(star), 'life:파군 + ji:자녀궁');
  assert.equal(star.headline.evidence, '명궁 파군(묘)');
  assert.equal(leadSignature(sky), 'sun:황소자리/asc:사자자리 + moon:염소자리');
  for (const profile of [star, sky]) assert.equal(traitCustomerParagraphs(profile).length, 3);
  for (const bad of [null, {}, { palaces: [] }]) assert.equal(ziwei(bad), null);
  for (const bad of [undefined, {}, { chart: {} }]) assert.equal(western(bad), null);
});
