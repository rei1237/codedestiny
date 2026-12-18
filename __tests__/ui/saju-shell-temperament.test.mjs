// 3-1c: 셸 극T·테토/에겐·네컷 카드가 4판부터 운명 구조도·공용 성향 요약과 같은 대표 성향(일간 × 태어난 달)을 먼저 말한다.
// 4판 전·다른 언어·번들 없음에서는 옛 글과 글자까지 같아야 한다(저장본 없이 다시 그리는 무료 카드라 시각으로 판을 고른다).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildTemperamentHeadline } from '../../lib/saju/temperament-headline.mjs';
import { READING_EDITIONS, STATIC_JUDGEMENT_EDITION } from '../../lib/consultation/reading-edition.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const engine = read('js/saju-engine.js');
const TABLES = engine.slice(engine.indexOf('var GAN={'), engine.indexOf('var ANIMAL_EMOJI='));
const TEN_GOD = engine.slice(engine.indexOf('function getTenGod('), engine.indexOf('function parseTimeZoneOffsetName'));
const dashboard = read('js/core/saju/reportDashboard.js');
const FOUR_CUT = dashboard.slice(dashboard.indexOf('function _s4cPercent('), dashboard.indexOf('function _s4cRenderVibeStatsLegend('));
const BUNDLE = read('js/core/saju/temperament.generated.js');
const EXTREME_T = read('js/core/saju/extremeTResult.js');
const ENTERTAIN = read('js/entertain-engine.js');
const LIVE = Date.parse(READING_EDITIONS.find(({ edition }) => edition === STATIC_JUDGEMENT_EDITION).startsAt);
const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];

function shell({ now, lang = 'ko', bundle = true } = {}) {
  const requested = [];
  const document = { cookie: '', head: { appendChild: (node) => requested.push(node.src) }, createElement: () => ({}), getElementById: () => null };
  const FixedDate = class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } };
  const context = { document, location: { search: lang === 'ko' ? '' : `?lang=${lang}`, pathname: '/', hostname: 'test' }, localStorage: { getItem: () => null }, URLSearchParams, Date: FixedDate, console };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(`${TABLES}${TEN_GOD}window.GAN=GAN;window.JI=JI;window.getTenGod=getTenGod;window.__sajuFourCutRare=false;`, context);
  if (bundle) vm.runInContext(BUNDLE, context);
  vm.runInContext(EXTREME_T, context);
  vm.runInContext(FOUR_CUT, context);
  return { context, requested };
}

// 같은 해의 월간은 연간에서 정해진다(갑기년 병인월 …). 일주는 60갑자, 연간·월지는 고르게.
function charts(count) {
  let seed = 20261218;
  const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  return Array.from({ length: count }, () => {
    const yearStem = next(10), monthIndex = next(12), day = next(60);
    const monthBranch = BRANCHES[(monthIndex + 2) % 12];
    const monthStem = STEMS[((yearStem % 5) * 2 + 2 + monthIndex) % 10];
    return { y: { g: STEMS[yearStem], j: BRANCHES[next(12)] }, m: { g: monthStem, j: monthBranch }, d: { g: STEMS[day % 10], j: BRANCHES[day % 12] }, h: { g: STEMS[next(10)], j: BRANCHES[next(12)] } };
  });
}
const SAMPLE = charts(300);
const extremeT = (context, p, temperament) => context.buildExtremeTResult({ p, natal: { counts: { metal: 1 } }, johu: {}, temperament });

test('from edition 4 every card names the same representative trait as the shared summary', () => {
  const { context } = shell({ now: LIVE });
  for (const p of SAMPLE) {
    const label = buildTemperamentHeadline({ dayStem: p.d.g, monthBranch: p.m.j }).label;
    const parts = context.cdSajuTemperamentParts(p, 'haeyo');
    assert.equal(parts.label, label);
    const built = extremeT(context, p, parts);
    assert.equal(built.profileName, label);
    assert.equal(built.catchphrase, parts.scene);
    assert.ok(built.detailParagraphs[0].includes(parts.strength) && built.bugRows[0].text.includes(parts.weakness));
    assert.notEqual(built.typeName, label, 'T 점수 구간 이름은 요약 칩에 그대로 남는다');
    assert.ok(context.cdSajuTemperamentBlockHtml(parts).includes(label));
    context.G_PILLARS = p;
    const frame = context._s4cBuildFrameData();
    assert.equal(frame.frame1, label);
    assert.equal(frame.frame1Detail, context.cdSajuTemperamentParts(p, 'hae').open);
    // 둘째 컷의 십성은 태어난 달(월지 본기)로 읽는다.
    assert.deepEqual(frame.firstNow, context._s4cBuildFirstVsNow(context.getTenGod(p.d.g, p.m.j)));
  }
});

test('before edition 4, in other languages and without the bundle the cards keep their words', () => {
  for (const variant of [{ now: LIVE - 1 }, { now: LIVE, lang: 'en' }]) {
    const { context } = shell(variant);
    const legacy = shell({ ...variant, bundle: false }).context;
    for (const p of SAMPLE.slice(0, 60)) {
      assert.equal(context.cdSajuTemperamentParts(p, 'haeyo'), null);
      context.G_PILLARS = p; legacy.G_PILLARS = p;
      const frame = (ctx) => JSON.parse(JSON.stringify(ctx._s4cBuildFrameData()));
      assert.deepEqual(frame(context), frame(legacy));
      const built = extremeT(context, p, null);
      assert.deepEqual(JSON.parse(JSON.stringify(built)), JSON.parse(JSON.stringify(extremeT(legacy, p, null))));
      assert.equal(built.profileName, built.typeName);
    }
  }
});

test('a missing bundle is fetched once with a cache key and the card is drawn with the old words meanwhile', () => {
  const { context, requested } = shell({ now: LIVE, bundle: false });
  assert.equal(context.cdSajuTemperamentParts(SAMPLE[0], 'haeyo', () => {}), null);
  context.cdSajuTemperamentParts(SAMPLE[1], 'haeyo', () => {});
  assert.equal(requested.length, 1);
  assert.match(requested[0], /^\/js\/core\/saju\/temperament\.generated\.js\?v=build-[0-9a-f]{12}$/);
  assert.equal(shell({ now: LIVE, lang: 'ja', bundle: false }).context.cdSajuTemperamentParts(SAMPLE[0], 'haeyo', () => {}), null);
});

test('the tetogen card only prepends the trait; the bought deep report and paid extreme T panels are not redrawn', () => {
  const wrapper = ENTERTAIN.slice(ENTERTAIN.indexOf('function insertTetogenTemperament('), ENTERTAIN.indexOf('w.renderHormoneVibe = function'));
  assert.match(wrapper, /insertAdjacentHTML\('afterbegin'/);
  assert.match(ENTERTAIN, /insertTetogenTemperament\(target, p\);\n\s*target\.insertAdjacentHTML\('beforeend', buildTetogenDeepReportGate/);
  assert.doesNotMatch(ENTERTAIN.slice(ENTERTAIN.indexOf('function buildTetogenDeepReportBody('), ENTERTAIN.indexOf('function buildTetogenDeepReportGate(')), /Temperament/);
  assert.match(read('js/saju-engine-tarot-sukuyo-quantum.js'), /!area\.querySelector\('\[data-sy-extreme-t-slot\]'\)\) renderTTest\(/);
});
