import '../../scripts/lib/mock-network-guard.cjs';
// 성향 프로필 2판: 베다·숙요·타로와 교차 일치. 공용 틀·사주는 trait-profile-v2.test.mjs, 자미·서양은 trait-profile-v2-systems.test.mjs 가 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { classifyHedgedPrediction } from '../../lib/consultation/hedged-prediction.mjs';
import { classifyUniversalTrait } from '../../lib/consultation/universal-traits.mjs';
import { classifyHedgeSentence } from '../../lib/consultation/hedge-scrub.mjs';
import { isActionSentence, isWeaknessSentence } from '../../lib/consultation/weakness-help.mjs';
import { TAROT_CARDS } from '../../lib/tarot/tarot-cards.mjs';
import { natalMansionFromBirth } from '../../worker/lib/natal-mansion.js';
import { calculateVedicAiChart } from '../../worker/lib/vedic-ai-chart.js';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';
import { AGREEMENT_AXES, AGREEMENT_OPENERS, TWO_FACES } from '../../worker/lib/trait-profile/kb/cross-axes.js';
import { TRAIT_LINEAGE, crossSignature } from '../../worker/lib/trait-profile/cross-agreement.js';
import { leadSignature, traitProfilePromptLines, traitResultParagraphs, traitSpeech } from '../../worker/lib/trait-profile/frame.js';
import { crossTraitProfileV2 as cross, sajuTraitProfileV2 as saju, sukuyoTraitProfileV2 as sukuyo, tarotTraitProfileV2 as tarot, vedicTraitProfileV2 as vedic, ziweiTraitProfileV2 as ziwei } from '../../worker/lib/trait-profile/index.js';
import { MANSION_CLASSES } from '../../worker/lib/trait-profile/sukuyo-profile.js';
import { TAROT_ATTITUDES, tarotGroupChance } from '../../worker/lib/trait-profile/tarot-profile.js';

const KB = 'worker/lib/trait-profile/kb/', NEW = ['vedic-stars', 'vedic-structure', 'sukuyo-mansions', 'tarot-major', 'tarot-minor-a', 'tarot-minor-b', 'tarot-lean', 'human-design', 'cross-axes'];
const load = (name) => import(`../../${KB}${name}`);
const leaves = (value) => (typeof value === 'string' ? [value] : Object.values(value || {}).flatMap(leaves));
const sentences = (module) => leaves({ ...module }).filter((text) => /[.?!]$/u.test(text));
const rowsOf = (value) => (Array.isArray(value) && typeof value[0] === 'string' ? [value] : typeof value === 'object' && value ? Object.values(value).flatMap(rowsOf) : []);
const CHAPTERS = ['', 'work', 'love', 'money', 'people', 'mind', 'decision'].map((topic, i) => ({ id: `c${i}`, topic }));
const opposed = (a, b) => Object.keys(a.axes).some((axis) => b.axes[axis] && b.axes[axis] !== a.axes[axis]);
const two = (n) => String(n).padStart(2, '0');
function random(seed) { return (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); }; }
function births(count, seed = 11) {
  const next = random(seed);
  return Array.from({ length: count }, () => ({ birthDate: `${1950 + next(60)}-${two(1 + next(12))}-${two(1 + next(28))}`, birthTime: `${two(next(24))}:${two(next(60))}`, gender: next(2) ? '여성' : '남성' }));
}
const SEOUL = { name: '서울', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul' };
const quiet = async (run) => { const { log, warn } = console; console.log = console.warn = () => {}; try { return await run(); } finally { Object.assign(console, { log, warn }); } };
const vedicChart = (birth) => calculateVedicAiChart({}, { birthInfo: { birthPlace: SEOUL, ...birth } });
const blind = (birth) => ({ ...birth, birthTime: '', birthTimeUnknown: true });
const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
// 교차 일치의 모순만 보므로 사주는 무작위 명식이면 된다.
const pillars = (next) => Object.fromEntries(['year', 'month', 'day', 'hour'].map((key) => { const i = next(60); return [key, STEMS[i % 10] + BRANCHES[i % 12]]; }));
function spread(next, count, rate = 50) {
  const deck = Object.keys(TAROT_ATTITUDES);
  return { cards: Array.from({ length: count }, () => ({ code: deck.splice(next(deck.length), 1)[0], orientation: next(100) < rate ? 'reversed' : 'upright' })), reversedRate: rate / 100 };
}
const measure = (names) => { const combos = new Map(); for (const name of names) combos.set(name, (combos.get(name) || 0) + 1); return { size: combos.size, top: Math.max(...combos.values()) / names.length }; };

test('the manuscripts cover every mansion, sign, graha and all 78 cards both ways up', async () => {
  const stars = await load('vedic-stars.js'), frame = await load('vedic-structure.js'), moon = await load('sukuyo-mansions.js'), lean = await load('tarot-lean.js');
  for (const cells of [stars.NAKSHATRA_CELLS, ...Object.values(stars.NAKSHATRA_TOPICS), moon.MANSION_CELLS, ...Object.values(moon.MANSION_TOPICS)]) assert.equal(cells.length, 27);
  for (const cells of [stars.PADA_LINES, frame.LAGNA_CELLS, frame.LAGNA_LORD_CELLS, frame.MOON_SIGN_CELLS, frame.SUN_SIGN_CELLS]) assert.equal(cells.length, 12);
  assert.deepEqual([Object.keys(frame.ATMAKARAKA_CELLS).length, Object.keys(moon.CLASS_CELLS).length, moon.LUMINARY_CELLS.length ?? Object.keys(moon.LUMINARY_CELLS).length, Object.keys(lean.LEAN_CELLS).length, Object.keys(lean.COURT_CELLS).length], [7, 7, 7, 7, 4]);
  assert.deepEqual(Object.keys(TAROT_ATTITUDES).sort(), TAROT_CARDS.map((card) => card.code).sort());
  for (const card of Object.values(TAROT_ATTITUDES)) for (const side of [card.upright, card.reversed]) assert.equal(side.length, 8);
  // 이름표는 나크샤트라 상품의 정본과 같아야 한다(그 파일은 순수 node 에서 불러올 수 없어 글로 맞춰 본다).
  const names = [...fs.readFileSync('constants/nakshatra-attributes.js', 'utf8').matchAll(/index: (\d+),.*?nameKo: "([^"]+)"/gu)].map((m) => m[2]);
  assert.deepEqual(stars.NAKSHATRA_KO, names.slice(0, 27));
});

test('no sentence repeats anywhere in the seven systems, hedges, disclaims, labels or frightens', async () => {
  const seen = new Set(), files = fs.readdirSync(KB).map((name) => name.replace(/\.js$/u, ''));
  for (const name of [...files.filter((file) => !NEW.includes(file)), ...NEW]) for (const line of sentences(await load(`${name}.js`))) {
    if (!NEW.includes(name)) { seen.add(line); continue; }
    assert.ok(!seen.has(line), `${name}: ${line}`);
    seen.add(line);
    assert.match(line, /요\.$/u, line);
    assert.equal(classifyHedgedPrediction(line), null, line);
    assert.equal(classifyHedgeSentence(line), null, line);
    assert.equal(classifyUniversalTrait(line), null, line);
    assert.doesNotMatch(line, /당신|남자|여자|남편|(?<!찾|알|뽑)아내|남성|여성|우울증|질병|수술|이혼|단명|파산|팔자/u, line);
    assert.doesNotMatch(line, /낙샤트라|라그나|파다|라시|아트마카라카|요가|본명숙|정방향|역방향|완드|펜타클|소드(?!라)|메이저|[一-鿿]/u, `terms stay in evidence: ${line}`);
    if (name.startsWith('tarot')) assert.doesNotMatch(line, /타고난|타고나|원래|천성|평생/u, `cards speak of now: ${line}`);
    assert.doesNotMatch(traitSpeech(line, 'hae'), /요\.$|시\.$|아니에\.$/u, line);
  }
  for (const name of NEW.filter((file) => file !== 'cross-axes')) for (const row of rowsOf({ ...(await load(`${name}.js`)) }).filter((cells) => cells.length >= 8 && /요\.$/u.test(cells.at(-1)) && /요\.$/u.test(cells.at(-2)) && !/요\.$/u.test(cells[0]))) {
    assert.ok(isWeaknessSentence(row.at(-2)), `${name} ${row[0]}: ${row.at(-2)}`);
    assert.ok(isActionSentence(row.at(-1)), `${name} ${row[0]}: ${row.at(-1)}`);
  }
});

test('1,500 random births and draws open differently in each system', async () => {
  const people = births(1500), next = random(21);
  const charts = await quiet(async () => { const out = []; for (const birth of people) out.push([await vedicChart(birth), await vedicChart(blind(birth))]); return out; });
  const v = measure(charts.map(([chart]) => leadSignature(vedic(chart)))), u = measure(charts.map(([, chart]) => leadSignature(vedic(chart))));
  const s = measure(people.map((birth) => leadSignature(sukuyo(natalMansionFromBirth(birth))))), t = measure(people.map(() => leadSignature(tarot(spread(next, 5)))));
  assert.ok(v.size >= 800 && v.top <= 0.02, JSON.stringify(v));
  assert.ok(u.size >= 60 && u.top <= 0.06, JSON.stringify(u));
  // 일곱 분류는 본명숙에서 정해지므로 27숙 × 칠요 7 = 189 가 끝이다.
  assert.ok(s.size >= 180 && s.top <= 0.02, JSON.stringify(s));
  assert.ok(t.size >= 350 && t.top <= 0.02, JSON.stringify(t));
});

test('one person is never told opposite things in the same setting, and an unknown birth time drops what it decides', async () => {
  let empty = 0;
  for (const birth of births(200, 99)) {
    const [known, unknown] = (await quiet(() => Promise.all([vedicChart(birth), vedicChart(blind(birth))]))).map((chart) => vedic(chart)), moon = sukuyo(natalMansionFromBirth(birth));
    // 달이 별자리를 옮기고 태양까지 별자리를 바꾸는 날은 시각 없이 정해지는 사실이 없다.
    if (!unknown) { empty++; continue; }
    for (const a of known.facts) for (const b of [...known.facts, ...unknown.facts]) assert.ok(a.key.split('/')[0] === b.key.split('/')[0] || a.place !== b.place || !opposed(a, b), `${JSON.stringify(birth)} ${a.key} vs ${b.key}`);
    for (const a of moon.facts) for (const b of moon.facts) assert.ok(a === b || a.place !== b.place || !opposed(a, b), `${a.key} vs ${b.key}`);
    assert.ok(unknown.timeUnknown && unknown.facts.every((fact) => !/^(?:lagna|lagna-lord)/u.test(fact.key) && !/라그나|하우스|파다/u.test(fact.evidence)), JSON.stringify(unknown.facts.map((f) => f.evidence)));
    // 정오 차트만으로 단정한 사실은 그날 어느 시각에 태어났어도 같다.
    for (const fact of unknown.facts.filter((row) => /^(?:nakshatra|moon-sign|sun-sign|atmakaraka)/u.test(row.key))) assert.ok(known.facts.some((row) => row.key.split('/')[0] === fact.key) || !known.facts.some((row) => row.layer === fact.layer), `${JSON.stringify(birth)} ${fact.key}`);
    for (const profile of [known, unknown, moon]) {
      assert.ok(profile.facts.length <= 8 && profile.tensions.length <= 2);
      const text = traitResultParagraphs(profile, CHAPTERS).flatMap((row) => row.paragraphs).join(' '), lines = text.split(/(?<=[.?!])\s+/u);
      for (const word of ['대신', '하지만', '그런데', '다만', '그러면서도', '사실은', '실은', '알고 보면', '다들', '사람들은']) assert.ok(lines.filter((line) => line.startsWith(`${word} `)).length <= 1, `${word}: ${JSON.stringify(birth)} ${profile.system}`);
      assert.equal(lines.filter((line) => /장점이에요\.$/u.test(line)).length, 1);
    }
  }
  assert.ok(empty <= 8, String(empty));
});

test('sukuyo takes the lunar-table mansion only and its seven classes mirror the nakshatra activity classes', () => {
  const ORDER = '角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫';
  const groups = [...fs.readFileSync('worker/lib/nakshatra-muhurta.js', 'utf8').matchAll(/indices: \[([\d, ]+)\]/gu)].map((m) => m[1].split(',').map((n) => ORDER[(Number(n) + 14) % 27]).sort().join(''));
  assert.deepEqual(groups.sort(), Object.values(MANSION_CLASSES).map((text) => [...text].sort().join('')).sort());
  assert.equal(sukuyo({ index: 3, mansionCh: '房', name: '방' }), null);
  const woman = sukuyo(natalMansionFromBirth({ birthDate: '1990-05-15', birthTime: '10:30' }));
  assert.equal(leadSignature(woman), 'mansion:危 + luminary:2');
  assert.match(woman.headline.evidence, /위숙\(危宿\)/u);
});

test('tarot reads the seat of the asker, calls a suit heavy only beyond chance, and never reads the other person as the asker', () => {
  assert.ok(Math.abs(tarotGroupChance(5, 14, 3) - 0.0379) < 0.002);
  const draw = (codes, positions = []) => tarot({ cards: codes.map((code, i) => ({ code: code.replace('-', ''), orientation: code.endsWith('-') ? 'reversed' : 'upright', position: positions[i] })) });
  assert.equal(draw(['S14', 'C02', 'W03'], ['상대의 마음', '내 마음', '흐름']).headline.key, 'card:C02:u');
  assert.ok(!draw(['S14', 'C02', 'W03'], ['상대의 마음', '내 마음', '흐름']).facts.some((fact) => fact.key.startsWith('court')));
  assert.ok(!draw(['W01', 'W02', 'C03', 'S04', 'P05']).facts.some((fact) => fact.key.startsWith('lean')), 'two of five is ordinary');
  assert.ok(draw(['W01', 'W02', 'W03', 'S04', 'P05']).facts.some((fact) => fact.key === 'lean:W'));
  const up = draw(['C08']), down = draw(['C08-']);
  assert.equal(up.facts.length, 1);
  assert.notDeepEqual(up.headline.scene, down.headline.scene);
  for (const bad of [undefined, {}, { cards: [] }, { cards: [{ code: 'X1' }] }, { cards: [{ code: 'C01' }, { code: 'C01' }] }]) assert.equal(tarot(bad), null);
  const next = random(5);
  for (let i = 0; i < 400; i++) {
    const text = traitResultParagraphs(tarot(spread(next, 1 + next(10))), CHAPTERS).flatMap((row) => row.paragraphs).join(' ');
    assert.doesNotMatch(text, /타고난|평소에는|지금의 (?!장점)/u);
    assert.equal(text.match(/장점이에요\./gu).length, 1);
  }
});

test('systems agree only when two separate roots point the same way, and opposites become two faces of one person', async () => {
  const next = random(31), combos = [];
  assert.equal(TRAIT_LINEAGE.vedic, TRAIT_LINEAGE.sukuyo);
  let agreed = 0, bridged = 0, people = births(400, 7);
  for (const birth of people) {
    const chart = await quiet(() => vedicChart(birth)), natal = { vedic: vedic(chart), sukuyo: sukuyo(natalMansionFromBirth(birth)) };
    assert.deepEqual(cross([natal.vedic, natal.sukuyo]).agreed, [], 'two readings of one moon are one witness');
    const profile = cross([saju({ pillars: pillars(next) }), ziwei(await quiet(() => calculateZiweiAiChart({ ...birth, birthPlace: '서울', calendarType: 'solar' }))), natal.vedic, natal.sukuyo, i5(next)]);
    combos.push(crossSignature(profile));
    if (profile.agreed.length) { agreed++; assert.ok(new Set(profile.agreed[0].lineages).size >= 2 && profile.agreed[0].support.includes(profile.headline.key)); assert.equal(profile.opening[1], AGREEMENT_AXES[profile.agreed[0].axis][2]); }
    assert.ok(profile.headline.system !== 'tarot' && profile.facts.length <= 8 && profile.tensions.length <= 2);
    for (const [i, a] of profile.facts.entries()) for (const b of profile.facts.slice(i + 1)) if (opposed(a, b)) assert.ok(profile.tensions.some((row) => [...Object.keys(a.axes)].some((axis) => axis === row.axis) || (row.axis === 'n' && row.a === a.key && row.b === b.key)), `${a.key} vs ${b.key}`);
    const rows = traitResultParagraphs(profile, CHAPTERS), text = rows.flatMap((row) => row.paragraphs).join(' ');
    for (const row of profile.tensions) if (rows.some((chapter) => chapter.facts.some((fact) => fact.key === row.b))) { bridged++; assert.ok(text.includes(row.synthesis), `${row.a} / ${row.b}: ${row.synthesis}`); }
    assert.doesNotMatch(text, /\{[AB]\}|undefined/u);
    assert.ok((text.match(/장점이에요\./gu) || []).length <= 1);
  }
  const m = measure(combos);
  assert.ok(m.size >= 300 && m.top <= 0.02 && agreed / people.length >= 0.6 && bridged > 100, JSON.stringify({ ...m, agreed, bridged }));
  assert.equal(cross([]), null);
  assert.equal(leaves(TWO_FACES).length, 12);
  assert.ok(leaves(AGREEMENT_OPENERS).every((line) => line.includes('{A}')));
});
const i5 = (next) => tarot(spread(next, 5));

test('the 1990-05-15 10:30 woman hears one story from every system', async () => {
  const birth = { birthDate: '1990-05-15', birthTime: '10:30', gender: '여성' };
  const star = ziwei(await quiet(() => calculateZiweiAiChart({ ...birth, birthPlace: '서울', calendarType: 'solar' }))), sky = vedic(await quiet(() => vedicChart(birth)));
  assert.equal(leadSignature(sky), 'nakshatra:20/1 + lagna:3');
  const profile = cross([saju({ pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } }), star, sky, sukuyo(natalMansionFromBirth(birth))]);
  assert.equal(profile.headline.key, 'ziwei:life:파군');
  assert.equal(profile.agreed[0].axis, 'drive');
  assert.match(traitProfilePromptLines(profile, { facts: profile.lead }).join('\n'), /대표 성향/u);
});
