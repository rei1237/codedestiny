// 베다 기본 풀이(vedic-astrology.html)의 판 고정(2026-12-19, 3-3c1).
// 1~3판은 고치기 전 렌더러와 글자까지 같아야 하고(산 결과 불변), 4판만 나디·친적·요가·카라캄샤를 정본으로 센다.
// 1판 기준값은 고치기 전 파일로 만든 해시다(__tests__/fixtures/vedic-basic-edition-1.json).
// 다시 만들 일은 없어야 한다. 만들 때: VEDIC_EDITION_FIXTURE_SOURCE=<고치기 전 vedic-astrology.html 경로> node --test 이 파일
process.env.TZ = 'Asia/Seoul'; // 다샤 연도(getFullYear)를 어느 시간대에서 돌려도 같은 해시로 만든다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const FIXTURE = new URL('__tests__/fixtures/vedic-basic-edition-1.json', root);
const NOW = Date.parse('2026-12-30T03:00:00Z');
const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 32);

function engine(html) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://code-destiny.com/vedic-astrology.html',
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      const noop = () => {};
      const ctx = new Proxy({}, { get: (_, key) => (key === 'measureText' ? () => ({ width: 0 }) : key === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : /^create/.test(String(key)) ? () => ({ addColorStop: noop }) : noop) });
      window.HTMLCanvasElement.prototype.getContext = () => ctx;
      window.scrollTo = noop;
      window.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop });
      window.requestAnimationFrame = () => 0;
      window.cancelAnimationFrame = noop;
      const RealDate = window.Date;
      class FixedDate extends RealDate {
        constructor(...args) { if (args.length) super(...args); else super(NOW); }
        static now() { return NOW; }
      }
      window.Date = FixedDate;
    },
  });
  return dom.window;
}

// 낙샤트라 27개와 라그나 12개가 고루 나오도록 고른 명식.
const SAMPLES = Array.from({ length: 36 }, (_, index) => ({
  name: `S${index}`, gender: index % 2 ? 'F' : 'M', year: 1979 + (index % 23), month: 1 + (index % 12), day: 1 + ((index * 7) % 28),
  hour: (index * 5) % 24, minute: (index * 13) % 60, lat: 37.5665, lon: 126.978, timezone: 9,
}));

/** 한 명식의 화면 전부: 계산·해석·섹션·심화·상세 8종·결과 화면 HTML. */
function surfaces(win, f, edition) {
  const G = win.eval('G');
  const chart = win.buildChart(f);
  if (typeof win.vedicBuildReading === 'function') win.vedicBuildReading(chart, edition);
  else {
    const report = win.analyze(chart); const insights = win.generateInsights(chart, report);
    Object.assign(G, { chart, report, insights, sections: win.buildVedicSections(chart, report, insights), deep: win.buildVedicDeepDetails(chart, report) });
  }
  const { report: r, insights: ins } = G;
  const details = [
    win.renderPersonality(r.personality, chart, ins), win.renderWealth(r.wealth, ins), win.renderCareer(r.career, ins), win.renderChakra(r.chakra, ins),
    win.renderRomance(r.romance, chart, ins), win.renderYoga(r.yoga), win.renderRemedies(r.remedies, chart, ins), win.renderVimshottari(chart, ins),
  ];
  win.eval('_vedicBasicUnlocked=true');
  G.activeTab = 'overview';
  win.renderResult();
  const page = win.document.getElementById('result-content').innerHTML;
  return { chart, report: r, sections: G.sections, value: { report: r, insights: ins, sections: G.sections, deep: G.deep, marriage: win.buildMarriageWindows(chart, r), details, page } };
}

const fixtureSource = process.env.VEDIC_EDITION_FIXTURE_SOURCE;
if (fixtureSource) {
  test('writes the first-edition fixture from the renderer before the fix', () => {
    const win = engine(readFileSync(fixtureSource, 'utf8'));
    writeFileSync(FIXTURE, `${JSON.stringify({ now: new Date(NOW).toISOString(), samples: SAMPLES.length, hashes: SAMPLES.map((f) => sha(surfaces(win, f, 1).value)) }, null, 2)}\n`);
    win.close();
  });
} else {
  const win = engine(read('vedic-astrology.html'));
  const frozen = existsSync(FIXTURE) ? JSON.parse(readFileSync(FIXTURE, 'utf8')) : { hashes: [] };

  test('the page and its public mirror are the same file', () => {
    assert.ok(read('vedic-astrology.html') === read('public/vedic-astrology.html'), 'npm run sync:public');
  });

  for (const edition of [1, 2, 3]) {
    test(`edition ${edition} renders exactly what the page rendered before the fix`, () => {
      assert.equal(frozen.hashes.length, SAMPLES.length);
      SAMPLES.forEach((f, index) => assert.equal(sha(surfaces(win, f, edition).value), frozen.hashes[index], `${f.name} ${edition}판`));
    });
  }

  test('edition 4 renders differently for some people, and the samples cover every nakshatra', () => {
    const changed = SAMPLES.filter((f, index) => sha(surfaces(win, f, 4).value) !== frozen.hashes[index]);
    assert.ok(changed.length >= 8, `${changed.length}명만 달라졌다`);
    assert.equal(new Set(SAMPLES.map((f) => win.buildChart(f).nak.name)).size >= 20, true);
  });

  test('edition 4 nadi follows constants/nakshatra-attributes.js for all 27, and the old table stays for 1-3', async () => {
    const bundle = await build({ entryPoints: [fileURLToPath(new URL('constants/nakshatra-attributes.js', root))], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
    const { NAKSHATRA_ATTRIBUTES } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
    const oldTable = win.eval('NKNADI');
    let differ = 0;
    for (const row of NAKSHATRA_ATTRIBUTES) {
      const name = row.nameEnAlt && !(row.nameEn in oldTable) ? row.nameEnAlt : row.nameEn;
      assert.ok(name in oldTable, name);
      assert.equal(win.vedicNadi(name, 4), row.nadi, name);
      for (const edition of [1, 2, 3]) assert.equal(win.vedicNadi(name, edition), oldTable[name], `${name} ${edition}판`);
      if (oldTable[name] !== row.nadi) differ += 1;
    }
    assert.equal(differ, 8);
  });

  test('edition 4 natural friendship follows the Parashara table used by the koota engine', () => {
    const source = read('worker/lib/nakshatra-ashtakuta-v2.js');
    const literal = /const PLANET_FRIENDS = (\{[\s\S]*?\n\});/.exec(source)[1];
    const canon = Function(`return ${literal}`)();
    const old = win.eval('PFRIEND');
    let differ = 0;
    for (const planet of Object.keys(canon)) for (const other of Object.keys(canon)) {
      if (planet === other) continue;
      const want = canon[planet].friend.includes(other) ? 'Friend' : canon[planet].enemy.includes(other) ? 'Enemy' : 'Neutral';
      assert.equal(win.vedicFriendship(planet, other, 4), want, `${planet}→${other}`);
      for (const edition of [1, 3]) assert.equal(win.vedicFriendship(planet, other, edition), old[planet][other], `${planet}→${other} ${edition}판`);
      if (old[planet][other] !== want) differ += 1;
    }
    assert.equal(differ, 6);
    // 라후·케투는 정본에 없어 옛 칸을 그대로 쓴다.
    assert.equal(win.vedicFriendship('Rahu', 'Saturn', 4), old.Rahu.Saturn);
  });

  test('edition 4 yogas and karakamsha follow the classical conditions', () => {
    let gajaFromMoonOnly = 0;
    for (const f of SAMPLES) {
      const { chart, report, sections } = surfaces(win, f, 4);
      const { rasi } = chart;
      const house = (planet) => win.planetHouse(rasi, planet);
      const yogas = [...report.wealth.yogas, ...report.career.yogas].join('\n');
      const gaja = (house('Jupiter') - house('Moon') + 12) % 3 === 0;
      assert.equal(/Gaja Kesari/.test(yogas), gaja, `${f.name} 가자케사리`);
      if (gaja && ![1, 4, 7, 10].includes(house('Moon'))) gajaFromMoonOnly += 1;
      const saturn = rasi.planets.Saturn.dignity;
      assert.equal(/Shasha/.test(yogas), [1, 4, 7, 10].includes(house('Saturn')) && ['Own', 'Exalted'].includes(saturn), `${f.name} 샤샤`);
      if (rasi.houses[1].lord === rasi.houses[10].lord) assert.doesNotMatch(yogas, /Dhana Yoga/, `${f.name} 다나`);
      const ak = report.ext.atmakaraka;
      assert.equal(report.romance.karakamsha.sign, chart.d9[ak].signName, `${f.name} 카라캄샤`);
      assert.equal(report.ext.moonDosha, win.vedicNadi(chart.nak.name, 4));
      assert.ok(sections.energy.chips.includes(win.eval('DOSHA_FOOD')[report.ext.moonDosha].type), `${f.name} 에너지 체질 칩`);
      if (/Gaja Kesari/.test(report.wealth.yogas[0] || '')) assert.match(sections.wealth.basis.join(' ') + sections.wealth.meaning + sections.wealth.summary, /찬드라\(달\)로부터/);
    }
    assert.ok(gajaFromMoonOnly > 0, '달에서 센 가자케사리가 1~3판과 갈리는 사람이 표본에 없다');
  });

  test('a page that cannot ask for the edition draws the first edition', async () => {
    win.eval('_vedicBasicUnlocked=false');
    assert.equal(await win.vedicResolveEdition(), 1);
    win.eval('_vedicBasicUnlocked=true;_vedicEditionAsk=null');
    assert.equal(await win.vedicResolveEdition(), 1); // jsdom 은 모듈을 불러오지 못한다 → 1판
    assert.equal(win.eval('_vedicEditionAsk'), null);
  });
}

test('fetchReadingEdition returns the server edition, and 1 on any failure', async () => {
  const { fetchReadingEdition } = await import('../../js/core/reading-edition.mjs');
  const previous = globalThis.fetch;
  try {
    const sent = [];
    globalThis.fetch = async (url, init) => { sent.push([url, JSON.parse(init.body)]); return new Response(JSON.stringify({ ok: true, featureKey: 'vedic_basic_reading', edition: 4, texts: ['-'] }), { status: 200 }); };
    assert.equal(await fetchReadingEdition('vedic_basic_reading'), 4);
    assert.deepEqual(sent, [['/api/reading-edition', { featureKey: 'vedic_basic_reading', texts: ['-'] }]]);
    globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, edition: 1 }), { status: 200 });
    assert.equal(await fetchReadingEdition('vedic_basic_reading'), 1);
    globalThis.fetch = async () => new Response('{"ok":false}', { status: 503 });
    assert.equal(await fetchReadingEdition('vedic_basic_reading'), 1);
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.equal(await fetchReadingEdition('vedic_basic_reading'), 1);
    globalThis.fetch = () => new Promise(() => {});
    assert.equal(await fetchReadingEdition('vedic_basic_reading', { timeoutMs: 20 }), 1);
  } finally {
    globalThis.fetch = previous;
  }
});
