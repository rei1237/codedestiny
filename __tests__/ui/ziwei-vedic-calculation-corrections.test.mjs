// 1-3a(2026-12-17) 계산 정정. 기준값은 고친 함수 밖에서 가져온다 —
// iztro 기준표(scripts/fixtures/ziwei-iztro-reference.json), 같은 순간의 양력 입력, 손으로 옮긴 시계.
import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { build } from 'esbuild';
import { calculateZiweiAiChart, __ziweiAiChartTestUtils } from '../../worker/lib/ziwei-ai-chart.js';
import { buildZiweiAdapter, TOPIC_PALACES } from '../../worker/lib/guardian-fortune/adapters/ziwei.js';
import { buildVedicAdapter } from '../../worker/lib/guardian-fortune/adapters/vedic.js';
import { buildZiweiPersonalityContextLines } from '../../worker/lib/ziwei-personality-context.js';
import { calculateVedicAiChart } from '../../worker/lib/vedic-ai-chart.js';
import { solarBirthDate } from '../../worker/lib/birth-solar-date.js';
import { buildKarmaDestinyIntegratedResult } from '../../worker/lib/karma-destiny-ai-calculations.js';

// 라우트와 앱 엔진은 확장자 없는 import·TS 가 있어 esbuild 로 묶어 올린다(saju-authority-consumers-a 와 같은 방식).
const require = createRequire(import.meta.url);
const Module = require('node:module');
const built = await build({ stdin: { contents: [
  "export {__ziweiAiTestUtils as ziwei} from './worker/routes/ziwei-ai.js';",
  "export {normalizeZiweiDeepInput as deepInput} from './worker/routes/ziwei-deep-report.js';",
  "export {__vedicAiTestUtils as vedic} from './worker/routes/vedic-ai.js';",
  "export {handleZiweiIslandRoutes as island} from './worker/routes/ziwei-island.js';",
  "export {calculateZiweiChart as appChart} from './app/_lib/ziwei-engine.ts';",
].join(' '), resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', alias: { '@': process.cwd() }, loader: { '.wasm': 'binary' } });
const filename = path.resolve('ziwei-vedic-calculation-corrections.cjs');
const loaded = new Module(filename);
loaded.filename = filename;
loaded.paths = Module._nodeModulePaths(process.cwd());
loaded._compile(built.outputFiles[0].text, filename);
const { ziwei, deepInput, vedic, island, appChart } = loaded.exports;

const reference = require('../../scripts/fixtures/ziwei-iztro-reference.json');
const MAIN = new Set(__ziweiAiChartTestUtils.MAIN_STARS);
const rows = reference.rows.filter((row) => !row.excluded);
// 기준표에서 지지 하나에 앉은 14주성.
const starsAt = (row, branch) => reference.starOrder.filter((star, i) => MAIN.has(star) && row.stars[i] !== '-' && parseInt(row.stars[i], 16) === (branch + 12) % 12).sort();
const chartOf = ([birthDate, birthTime, gender]) => calculateZiweiAiChart({ birthInfo: { birthDate, birthTime, gender: gender === 'M' ? 'male' : 'female', calendarType: 'solar' } }, { year: 2026, birthClock: 'corrected' });
const SEOUL = { city: '서울', country: '대한민국', timezone: 'Asia/Seoul', latitude: 37.5665, longitude: 126.978 };
const BUSAN = { timezone: 'Asia/Seoul', longitude: 129.0756 };
const now = new Date('2026-12-17T00:00:00Z');
const silent = async (run) => { const { log, warn, info } = console; Object.assign(console, { log() {}, warn() {}, info() {} }); try { return await run(); } finally { Object.assign(console, { log, warn, info }); } };
const vedicChart = (birthInfo) => silent(() => calculateVedicAiChart({}, { birthInfo: { birthTime: '10:00', gender: 'male', birthPlace: SEOUL, ...birthInfo } }, { now }));

test('연이 주제 궁은 엔진의 12궁 이름이고, 사랑은 부부궁·마음은 복덕궁의 별을 읽는다', async () => {
  for (const name of Object.values(TOPIC_PALACES)) assert.ok(__ziweiAiChartTestUtils.PALACE_NAMES.includes(name), name);
  // 전통 배치: 명궁에서 부부궁은 두 칸 뒤, 복덕궁은 두 칸 앞이다. 별은 기준표에서 읽는다.
  for (const row of rows.slice(0, 120)) for (const [topic, name, step] of [['love', '부부궁', -2], ['mind', '복덕궁', 2]]) {
    const summary = (await buildZiweiAdapter({ hasBirthTime: true, birthDate: row.in[0], birthTime: row.in[1], calendarType: 'solar', topic, targetDate: '2026-12-17' }, { calculator: () => chartOf(row.in) })).topicPalaceSummary;
    assert.ok(summary.startsWith(name), `${row.id} ${summary}`);
    for (const star of starsAt(row, row.ming + step)) assert.ok(summary.includes(star), `${row.id} ${topic} ${star}`);
  }
});

test('핵심 주성은 명궁 주성이고, 빈 명궁은 맞은편 궁에서 빌린다(iztro 기준표 전수)', () => {
  let empty = 0;
  for (const row of rows) {
    const chart = chartOf(row.in);
    const own = starsAt(row, row.ming);
    const expected = own.length ? own : starsAt(row, row.ming + 6);
    empty += own.length ? 0 : 1;
    assert.deepEqual(chart.keyFeatures.keyStars.slice(0, expected.length).sort(), expected, row.id);
    const triad = [4, 8, 6].flatMap((step) => starsAt(row, row.ming + step));
    for (const star of chart.keyFeatures.keyStars) assert.ok([...expected, ...triad].includes(star), `${row.id} ${star}`);
    assert.equal(/맞은편 천이궁에서 빌려 온/.test(chart.chartSummary), !own.length, row.id);
  }
  assert.ok(empty > 50);
});

test('명궁과 신궁이 같은 궁이면 성향 신호를 한 번만 세고, 옛 명반의 상담은 예전 집계를 지킨다', () => {
  const chart = calculateZiweiAiChart({ birthInfo: { birthDate: '1990-03-03', birthTime: '12:40', gender: 'female', calendarType: 'solar' } }, { year: 2026 });
  assert.equal(chart.bodyPalace, '명궁');
  // 경양은 한 별이라 한 궁에만 있다. 강한 기질(경양·화성)이 다른 궁에도 있을 때만 반복이다.
  const palacesWith = chart.palaces.filter((p) => ['명궁', ...chart.sanFangSiZheng.byPalace['명궁'].palaceNames].includes(p.name) || p.transformations.length).filter((p) => p.maleficStars.some((s) => s === '경양' || s === '화성'));
  assert.equal(palacesWith.length, 1);
  assert.doesNotMatch(buildZiweiPersonalityContextLines(chart).join('\n'), /강한 기질: /);
  assert.match(buildZiweiPersonalityContextLines(chart, { countAliases: true }).join('\n'), /강한 기질: 명궁, 신궁에서/);
  const input = { birthInfo: { gender: 'female', birthDate: '1990-03-03', birthTime: '12:40', calendarType: 'solar' }, focusArea: 'love', topic: '연애', userQuestion: '' };
  const stored = { ...chart, keyFeatures: { ...chart.keyFeatures, edition: undefined } };
  assert.doesNotMatch(ziwei.buildFirstPrompt(input, chart), /강한 기질: /);
  assert.match(ziwei.buildFirstPrompt(input, stored), /강한 기질: 명궁, 신궁에서/);
});

test('유료 자미 상담과 심화 PDF 는 받은 출생지로 시각을 보정하고, 없으면 입력과 해시가 그대로다', async () => {
  const birth = { birthDate: '1990-03-03', birthTime: '11:28', gender: 'female', calendarType: 'solar' };
  const life = (birthInfo) => calculateZiweiAiChart({ birthInfo }, { year: 2026 }).palaces[0];
  // 부산은 서울보다 8분 빠르다: 부산 11:28 = 서울 11:36.
  const busanBySeoulClock = life({ ...birth, birthTime: '11:36' });
  assert.notEqual(life(birth).earthlyBranch, busanBySeoulClock.earthlyBranch);
  const consult = (birthInfo) => ziwei.normalizeConsultationInput({ birthInfo, focusArea: 'love', userQuestion: '결혼 시기가 궁금해요' });
  const deep = (birthInfo) => deepInput({ birthInfo, focusArea: 'love', topic: '연애', question: 'q' });
  for (const normalize of [consult, deep]) {
    const plain = normalize(birth), busan = normalize({ ...birth, birthPlace: BUSAN });
    assert.deepEqual(life(busan.input.birthInfo).mainStars, busanBySeoulClock.mainStars);
    assert.notEqual(busan.inputHash, plain.inputHash);
    // 서울·빈 값·읽을 수 없는 값은 거절하지 않고 예전 입력과 같은 해시다.
    for (const birthPlace of [undefined, null, {}, '부산', SEOUL, { timezone: 'Nowhere/None', longitude: 10 }]) assert.deepEqual(normalize({ ...birth, birthPlace }), plain);
    assert.equal('birthPlace' in plain.input.birthInfo, false);
  }
  // 정정 전 코드(2bf4d8f2f8)가 낸 해시. 바뀌면 지난 결제와 진행 중인 건을 못 찾는다.
  const named = { name: '시험', ...birth };
  assert.equal(consult(named).inputHash, '00b0ef54da4836dc522cad817faa6ccfeb648b943e42341be3da77d27ec18f9d');
  assert.equal(deep(named).inputHash, '9f74c85d582b2489d60e52a33ddfb4bfb2dc8d6fbbbf404fd88dea8f990c8418');
  // 무료 화면 엔진도 같은 출생지면 같은 명궁이다.
  const screen = appChart({ name: '', birthYear: 1990, birthMonth: 3, birthDay: 3, birthHour: 11, birthMinute: 28, unknownHour: false, gender: 'F', calendarType: 'solar', isLeapMonth: false, ...BUSAN });
  assert.equal(screen.mingGong, busanBySeoulClock.earthlyBranch);
  const explore = async (birthPlace, birthTime = birth.birthTime) => (await (await island(new Request('https://localhost/api/ziwei-island/blueprint', { method: 'POST', body: JSON.stringify({ ...birth, birthTime, birthPlace, date: '2026-12-17' }) }), {})).json()).blueprint.reading;
  assert.deepEqual(await explore(BUSAN), await explore(undefined, '11:36'));
  assert.notDeepEqual(await explore(BUSAN), await explore(undefined));
});

test('음력·윤달 생일은 같은 날의 양력 생일과 같은 베다 차트를 낸다', async () => {
  const facts = (c) => ({ lagna: c.lagna?.sign, moon: c.moon?.longitude, nakshatra: c.moonNakshatra?.name, dasha: c.vimshottariDasha });
  const lunar = await vedicChart({ birthDate: '1985-05-05', calendarType: 'lunar' });
  assert.deepEqual([lunar.lagna.signKo, lunar.moonNakshatra.name], ['사자자리', 'Ashlesha']);
  assert.deepEqual(facts(lunar), facts(await vedicChart({ birthDate: '1985-06-22', calendarType: 'solar' })));
  // 2020년 윤4월 1일 = 양력 5월 23일, 평4월 1일 = 양력 4월 23일(한국천문연구원 음양력).
  const leapSolar = facts(await vedicChart({ birthDate: '2020-05-23', calendarType: 'solar' }));
  assert.deepEqual(facts(await vedicChart({ birthDate: '2020-04-01', calendarType: 'lunar', isLeapMonth: true })), leapSolar);
  assert.equal(solarBirthDate({ birthDate: '2020-04-01', calendarType: 'lunar' }), '2020-04-23');
  let seen;
  await buildVedicAdapter({ hasBirthPlace: true, hasBirthTime: true, birthDate: '2020-04-01', birthTime: '10:00', calendarType: 'lunar', isLeapMonth: true, birthPlace: SEOUL }, { calculator: async (_env, value) => { seen = value.birthInfo; return vedicChart(value.birthInfo); } });
  assert.equal(solarBirthDate(seen), '2020-05-23');
  const lens = async (birthInfo) => (await silent(() => buildKarmaDestinyIntegratedResult({}, { birthTime: '10:00', gender: 'male', birthPlace: SEOUL, ...birthInfo }, { log: false }))).lenses;
  const [a, b] = [await lens({ birthDate: '1985-05-05', calendarType: 'lunar' }), await lens({ birthDate: '1985-06-22', calendarType: 'solar' })];
  assert.equal(a.vedic.data.nakshatra, '아슐레샤');
  for (const id of ['vedic', 'western']) assert.deepEqual(a[id].data, b[id].data, id);
});

test('음력을 바꾸지 못해도 상담은 나간다: 없는 윤달은 평달, 작은달 30일은 29일, 그 밖은 적힌 날짜', async () => {
  assert.equal(solarBirthDate({ birthDate: '1985-05-05', calendarType: 'lunar', isLeapMonth: true }), '1985-06-22');
  // 음력 1985년 5월 1일이 양력 6월 18일이므로 4월은 29일(양력 6월 17일)에서 끝난다.
  assert.equal(solarBirthDate({ birthDate: '1985-04-30', calendarType: 'lunar' }), '1985-06-17');
  assert.equal(await silent(async () => solarBirthDate({ birthDate: '1700-05-05', calendarType: 'lunar' })), '1700-05-05');
  assert.equal(solarBirthDate({ birthDate: '1985-06-22', calendarType: 'solar', isLeapMonth: true }), '1985-06-22');
});

test('윤달 표시는 윤달일 때만 베다 상담 입력에 실려 다른 상담의 해시가 그대로다', () => {
  const body = { birthInfo: { name: '시험', gender: 'female', birthDate: '1990-03-03', birthTime: '11:28', birthPlace: SEOUL }, focusArea: 'love', question: '질문입니다' };
  const hash = (calendarType, isLeapMonth) => vedic.normalizeConsultationInput({ ...body, birthInfo: { ...body.birthInfo, calendarType, isLeapMonth } });
  assert.equal(hash('solar', true).inputHash, 'de7199ccf8df98b9d562635af3eed1b8d1c6cf4d201a29e35cf1907e53fe1589');
  assert.equal(hash('lunar', false).inputHash, '98c3ce378da7d52e25c0aa7588c3a78a176f49f2c1c466a828ce6b0e1861d226');
  assert.equal(hash('lunar', true).input.birthInfo.isLeapMonth, true);
  assert.equal(hash('lunar_leap').inputHash, hash('lunar', true).inputHash);
});

test('다샤 종료일이 근거와 프롬프트에 나오고, 옛 차트의 상담은 예전 근거 그대로다', async () => {
  const chart = await vedicChart({ birthDate: '1985-06-22', calendarType: 'solar' });
  const rowsOf = (c) => vedic.buildVedicAnalysisBasis(c).groups.find((g) => g.key === 'dasha').items.filter((i) => /다샤/.test(i.label)).map((i) => i.value);
  // 손으로 센 비율: 첫 마하다샤(아슐레샤 로드 수성 17년) 뒤로 케투 7년·금성 20년·태양 6년.
  const ends = chart.vimshottariDasha.periods.map((p) => [p.lord, p.endDate]);
  const years = ends.slice(1, 4).map(([, end], i) => Math.round((Date.parse(end) - Date.parse(ends[i][1])) / 31557600000));
  assert.deepEqual([ends.slice(0, 4).map(([lord]) => lord), years], [['Mercury', 'Ketu', 'Venus', 'Sun'], [7, 20, 6]]);
  assert.deepEqual(rowsOf(chart), [`태양 · ${ends[3][1]}까지`, '달 · 2026-12-23까지']);
  const group = vedic.VEDIC_SECTION_GROUPS.find((g) => g.sectionKeys?.includes('dasha_upaya'));
  const input = { birthInfo: { gender: 'male', birthDate: '1985-06-22', birthTime: '10:00', calendarType: 'solar', birthPlace: SEOUL }, topic: '전체', userQuestion: '' };
  assert.match(vedic.buildGroupPrompt(input, chart, group), new RegExp(`마하다샤 태양 \\(${ends[3][1]}까지\\)`));
  const stored = { ...chart, calculationMeta: { ...chart.calculationMeta, edition: undefined } };
  assert.deepEqual(rowsOf(stored), ['태양', '달']);
});
