// 문구 판이 있는 상품(lib/consultation/reading-edition.mjs)의 1판 글을 실제 렌더러로 만든다.
// 해시 고정 테스트(__tests__/ui/reading-edition.test.mjs)와 2판 표본(static-voice-families.mjs)이 함께 쓴다. 시각은 모두 고정한다.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';
import { buildAstroSectionHtml, ASTRO_SECTION_FEATURE_KEYS } from '../../worker/lib/astro-section/report.js';
import { buildAstroYearlyReading } from '../../worker/lib/astro-section/yearly.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-16T03:00:00Z');
export const PEOPLE = Object.freeze([
  { date: '1992-04-17', hour: 9, minute: 30, gender: 'F', moon: 100, asc: 100 },
  { date: '1985-11-03', hour: 23, minute: 10, gender: 'M', moon: 211, asc: 285 },
  { date: '2001-08-29', hour: 4, minute: 5, gender: 'F', moon: 333, asc: 12 },
  { date: '1978-01-22', hour: 15, minute: 45, gender: 'M', moon: 27, asc: 190 },
]);
const STEMS = [...'甲乙丙丁戊己庚辛壬癸']; const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];

const SAJU = ['section_summary', 'rpt_quantumCard', 'rpt_energyCoordCard', 'rpt_villainCard', 'rpt_healthReportCard', 'rpt_specialCharmCard', 'rpt_skillTreeCard', 'rpt_secretHouseEntryCard',
  'ziwei_decade_luck', 'ziwei_twelve_palaces', 'ziwei_love_deep', 'ziwei_symbolic_layer', 'sukuyo-extreme-t-relationship', 'sukuyo-relationship-encyclopedia', 'sukuyo-nature-deep-dive', 'animal-destiny-unlock', 'compat-sukuyo-compatibility'];

function saju(featureKey, person) {
  const turn = Math.round(person.moon);
  return buildSajuSectionHtml({
    featureKey, lang: 'ko', now: NOW, name: '지우', gender: person.gender, authorityEnabled: true,
    birth: { calendarDate: person.date, calType: 'solar', hour: person.hour, minute: person.minute, timeKnown: true },
    // 숙요 기본 궁합은 두 사람의 달 황경을 받는다(상대는 고정한 차이만큼 떨어진 자리).
    sukuyo: featureKey === 'compat-sukuyo-compatibility' ? { mine: { moonEclipticLongitude: person.moon }, partner: { moonEclipticLongitude: (person.moon + 137) % 360 } } : { moonEclipticLongitude: person.moon }, encyclopedia: { userName: '지우', userMansionIdx: turn % 27 },
    house: { stem: STEMS[turn % 10], branch: BRANCHES[turn % 12], history: [] }, animal: {},
  });
}

const axis = (longitude) => ({ longitude: ((longitude % 360) + 360) % 360 });
function chartOf(person) {
  const base = { Sun: 27, Moon: 148.9, Mercury: 15, Venus: 350, Mars: 340, Jupiter: 155, Saturn: 314, Uranus: 287, Neptune: 288, Pluto: 232 };
  return {
    planets: Object.fromEntries(Object.entries(base).map(([name, longitude], index) => [name, { ...axis(longitude + person.moon * (index + 1)), retrograde: index % 4 === 3 }])),
    ascendant: axis(person.asc), midheaven: axis(person.asc + 270), houseCusps: Array.from({ length: 12 }, (_, i) => axis(person.asc + i * 30).longitude), source: 'swiss-wasm-local', aspects: [],
  };
}
function transits() {
  const Astronomy = createRequire(import.meta.url)('astronomy-engine');
  return (ms) => Object.fromEntries(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
    .map((body) => [body, Astronomy.Ecliptic(Astronomy.GeoVector(body, Astronomy.MakeTime(new Date(ms)), true)).elon]));
}
function astroYearly(person) {
  const [year, month, day] = person.date.split('-').map(Number);
  return { html: buildAstroYearlyReading({ chart: chartOf(person), timeKnown: true, birth: { year, month, day, hour: person.hour, minute: person.minute }, today: '2026-12-16', tz: 9, lonsAt: transits() }).html };
}

// 확장자 없는 import 를 쓰는 워커 모듈은 번들해서 실제 코드를 그대로 부른다.
// 달 계산만 정해 둔 황경으로 바꾸고, 라우트 안의 전생 조립 함수를 밖에서 부를 수 있게 연다.
const FIXED_MOON = `async function calculateSukuyoForMoment(_env, moment) {
  return buildSukuyoFromMoonLongitude((moment.year * 7 + moment.month * 31 + moment.day * 13.18) % 360, { ...moment, solarDate: [moment.year, moment.month, moment.day].join('-') });
}`;
let workerModule;
const worker = () => (workerModule ||= (async () => {
  const { build } = await import('esbuild');
  const out = await build({
    stdin: { resolveDir: root, contents: ["export { buildNakshatraVvipCodex } from './worker/lib/nakshatra-vvip-codex.js';", "export { getSukuyoByIndex, buildCanonicalSukuyoCompatibility } from './worker/lib/sukuyo-premium.js';",
      "export { buildVimshottariDasha, nakshatraInfo } from './worker/lib/vedic-derived-calculations.js';", "export { buildSukuyoYearlyFortuneResultV2 } from './worker/lib/sukuyo-yearly.js';",
      "export { sukuyoPastLifeCore, buildSukuyoPastLifeResult, buildPersonSukuyo } from './worker/routes/sukuyo.js';"].join('\n') },
    bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent', external: ['mongoose', 'mongodb', 'cloudflare:*'], loader: { '.wasm': 'empty' },
    plugins: [{ name: 'fixed-moon', setup(api) {
      const load = (file, change) => api.onLoad({ filter: new RegExp(`worker[\\\\/]${file}$`) }, ({ path }) => ({ contents: change(readFileSync(path, 'utf8')), loader: 'js' }));
      load('lib[\\\\/]sukuyo-astronomy\\.js', (source) => source.replace('export async function calculateSukuyoForMoment(', `export ${FIXED_MOON}\nasync function originalMoment(`));
      load('routes[\\\\/]sukuyo\\.js', (source) => `${source}\nexport { buildSukuyoPastLifeResult, buildPersonSukuyo };`);
    } }],
  });
  const bundle = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(bundle, bundle.exports, createRequire(import.meta.url));
  return bundle.exports;
})());

async function vvip(person) {
  const engine = await worker();
  const birthUtc = new Date(`${person.date}T${String(person.hour).padStart(2, '0')}:${String(person.minute).padStart(2, '0')}:00+09:00`);
  const nak = engine.nakshatraInfo(person.moon); const startYear = birthUtc.getUTCFullYear() + 8;
  return engine.buildNakshatraVvipCodex({
    nak, sukuyo: engine.getSukuyoByIndex(Math.round(person.moon) % 27), pada: nak.pada, dasha: engine.buildVimshottariDasha(person.moon, birthUtc, NOW), birthUtc, now: NOW,
    majorLuck: { available: true, direction: '순행', startSolarDate: `${startYear}-03-01`, cycles: Array.from({ length: 10 }, (_, i) => ({ pillar: `${STEMS[i]}${BRANCHES[i]}`, startYear: startYear + i * 10, endYear: startYear + 9 + i * 10, startAge: 8 + i * 10, endAge: 17 + i * 10, stemTenGod: '정관', isCurrent: i === 2 })) },
  });
}

async function sukuyoYearly(person) {
  const [year, month, day] = person.date.split('-').map(Number);
  return (await worker()).buildSukuyoYearlyFortuneResultV2({ profile: { profileId: 'p', name: '지우', gender: person.gender, birth: { year, month, day, hour: person.hour, minute: person.minute, calType: 'solar' } }, targetYear: 2027 });
}

async function pastLife(person) {
  const engine = await worker(); const core = engine.sukuyoPastLifeCore;
  const other = PEOPLE[(PEOPLE.indexOf(person) + 1) % PEOPLE.length];
  const input = (one, name) => core.normalizePersonInput({ name, gender: one.gender, birthDate: one.date, calendarType: 'solar', birthTime: `${String(one.hour).padStart(2, '0')}:${String(one.minute).padStart(2, '0')}` }, name);
  const self = input(person, '지우'); const partner = input(other, '민지');
  const [selfSukuyo, partnerSukuyo] = await Promise.all([self, partner].map((one) => engine.buildPersonSukuyo(one, {}, '')));
  const canonical = engine.buildCanonicalSukuyoCompatibility({ reportType: 'compatibility', personAName: '지우', personBName: '민지', personAInput: {}, personBInput: {}, personASukuyo: selfSukuyo, personBSukuyo: partnerSukuyo });
  const purpose = core.normalizePastLifePurpose(['love', 'reunion', 'marriage', 'friendship'][PEOPLE.indexOf(person)]);
  return { ...engine.buildSukuyoPastLifeResult({ body: { purpose }, self, partner, selfSukuyo, partnerSukuyo, canonical }), generatedAt: NOW.toISOString() };
}

export async function renderLegacyReading(featureKey, person = PEOPLE[0]) {
  if (SAJU.includes(featureKey)) return saju(featureKey, person);
  if (ASTRO_SECTION_FEATURE_KEYS.includes(featureKey)) return buildAstroSectionHtml({ featureKey, chart: chartOf(person), lang: 'ko' });
  if (featureKey === 'astro_yearly_transit') return astroYearly(person);
  if (featureKey === 'nakshatra-vvip-codex') return vvip(person);
  if (featureKey === 'sukyo_yearly_fortune_unlock') return sukuyoYearly(person);
  if (featureKey === 'sukuyo-past-life-reading') return pastLife(person);
  throw new Error(`no server renderer for ${featureKey}`);
}
export const SERVER_RENDERED = Object.freeze([...SAJU, ...ASTRO_SECTION_FEATURE_KEYS, 'astro_yearly_transit', 'nakshatra-vvip-codex', 'sukyo_yearly_fortune_unlock', 'sukuyo-past-life-reading']);

// 화면이 직접 그리는 네 상품은 글을 만드는 선언의 한글 문구를 통째로 고정한다.
export const BROWSER_RENDERED = Object.freeze({
  tetogen_deep_report: ['js/entertain-engine.js', ['renderTetogenTenGodMatrix', 'renderTetogenModeCards', 'renderTetogenQuestList', 'buildTetoEgeDeepSection', 'resolveTetoEgenProfile', 'buildTetogenDeepReportBody']],
  ziwei_life_yearly_flow: ['js/saju-engine.js', ['buildZwGrandLifeDeepHtml', 'buildZwYearlyFlowDeepHtml', 'zwYearFlowTheory', 'zwFlowThreads', 'zwFlowDomainHtml', 'ZW_FLOW_TONE_NAME']],
  vedic_basic_reading: ['vedic-astrology.html', ['renderPersonality', 'renderWealth', 'renderCareer', 'renderChakra', 'renderRomance', 'renderYoga', 'renderRemedies', 'renderVimshottari']],
  'saju-guardian-unlock': ['app/saju-guardian/SajuGuardianClient.tsx', ['ELEMENT_GUARDIAN_READING_DEFAULT', 'MONTH_BRANCH_READING_DEFAULT', 'HOUR_BRANCH_READING_DEFAULT', 'GuardianReport']],
});
/** 이름으로 고른 선언(안쪽 선언 포함)에 든 한글 문구를 순서대로 모은다. */
export async function koreanLiterals(featureKey) {
  const ts = (await import('typescript')).default;
  const [path, names] = BROWSER_RENDERED[featureKey];
  const file = readFileSync(`${root}${path}`, 'utf8').replace(/\r\n/g, '\n');
  const source = path.endsWith('.html') ? [...file.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1]).join('\n') : file;
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JS);
  const found = new Map();
  const literals = (node, out) => {
    if ((ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isJsxText(node)) && /[가-힣]/.test(node.text)) out.push(node.text);
    ts.forEachChild(node, (child) => { literals(child, out); });
    return out;
  };
  (function walk(node) {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) && node.name && ts.isIdentifier(node.name) && names.includes(node.name.text) && !found.has(node.name.text)) found.set(node.name.text, literals(node, []));
    ts.forEachChild(node, walk);
  })(ast);
  const missing = names.filter((name) => !found.has(name));
  if (missing.length) throw new Error(`${path}: ${missing.join(', ')} 선언을 찾지 못했습니다.`);
  return names.flatMap((name) => [name, ...found.get(name)]);
}
