// 점성 심화 4종·별의 방 4종 4판(3-2): Placidus 하우스와 "타고난 결" 첫머리. 1판(홀사인·첫머리 없음)은 글자까지 그대로다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ASTRO_SECTION_FEATURE_KEYS, buildAstroSectionHtml, toCounselChart } from '../../worker/lib/astro-section/report.js';
import { ASTRO_SECTION_TOPICS, astroSectionTemperament, withAstroTemperament } from '../../worker/lib/astro-section/temperament.js';
import { toNatalReadingChart } from '../../worker/lib/astro-basic-deep-report.js';
import { buildWesternTraitProfileV2 } from '../../worker/lib/trait-profile/western-profile.js';

const FIXTURES = JSON.parse(readFileSync('__tests__/fixtures/astro-natal-charts.json', 'utf8'));
const lon = (p) => p.idx * 30 + p.deg;
const swissOf = (chart) => ({
  planets: Object.fromEntries(Object.entries({ ...chart.planets, Sun: { sign: chart.sun }, Moon: { sign: chart.moon } }).map(([body, row]) => [body, {
    longitude: lon(body === 'Sun' ? chart.sun : body === 'Moon' ? chart.moon : row.sign), retrograde: row.retro,
  }])),
  ascendant: { longitude: lon(chart.asc) }, midheaven: { longitude: lon(chart.mc) }, houseCusps: chart.houseCuspsLon,
});
const charts = Object.values(FIXTURES).map(({ chart }) => swissOf(chart));

test('the default stays whole-sign and leaves the sold copy untouched', () => {
  for (const chart of charts) for (const featureKey of ASTRO_SECTION_FEATURE_KEYS) {
    assert.equal(buildAstroSectionHtml({ featureKey, chart }).html, buildAstroSectionHtml({ featureKey, chart, houses: 'whole-sign' }).html);
  }
});

test('placidus houses follow the Swiss cusps, including the Sun and Moon', () => {
  const natal = (chart) => toNatalReadingChart(chart, true);
  let moved = 0;
  for (const chart of charts) {
    const placidus = toCounselChart(chart, { houses: 'placidus' });
    const whole = toCounselChart(chart);
    const cusps = natal(chart).houseCuspsLon;
    for (const [name, row] of Object.entries(placidus.planets)) {
      assert.ok(Number.isInteger(row.house) && row.house >= 1 && row.house <= 12, name);
      const at = ((chart.planets[name].longitude % 360) + 360) % 360;
      const start = ((cusps[row.house - 1] % 360) + 360) % 360;
      const end = ((cusps[row.house % 12] % 360) + 360) % 360;
      const span = (end - start + 360) % 360, from = (at - start + 360) % 360;
      assert.ok(from < span, `${name} sits inside house ${row.house}`);
    }
    assert.equal(placidus.wholeSign.h10.idx, Math.floor((((cusps[9] % 360) + 360) % 360) / 30), 'the 10th house sign is the MC cusp sign');
    if (ASTRO_SECTION_FEATURE_KEYS.some((featureKey) => buildAstroSectionHtml({ featureKey, chart, houses: 'placidus' }).html !== buildAstroSectionHtml({ featureKey, chart }).html)) moved += 1;
    assert.equal(whole.planets.Sun, undefined, 'the sold whole-sign chart keeps the Sun out of the planet list');
  }
  assert.ok(moved > 0, 'placidus changes at least one fixture body');
});

test('every room opens with the western trait headline and a topic fact', () => {
  for (const chart of charts) {
    const profile = buildWesternTraitProfileV2({ chart: toNatalReadingChart(chart, true) });
    for (const featureKey of ASTRO_SECTION_FEATURE_KEYS) {
      const temperament = astroSectionTemperament({ featureKey, chart });
      assert.ok(temperament, featureKey);
      assert.equal(temperament.label, profile.headline.label);
      assert.ok(temperament.paragraphs.length >= 1);
      const html = withAstroTemperament(buildAstroSectionHtml({ featureKey, chart, houses: 'placidus' }).html, temperament);
      assert.match(html, new RegExp(`타고난 결 · ${profile.headline.label}`));
      assert.equal((html.match(/data-astro-temperament="v4"/g) || []).length, 1);
      // 일의 방이 아닌 방은 대표 성향의 장점·약점을 되풀이하지 않는다.
      if (!/career/.test(featureKey)) assert.ok(!temperament.paragraphs[0].includes(profile.headline.weakness[0]), featureKey);
      for (const line of temperament.paragraphs) assert.doesNotMatch(line, /\d+\s*자|글자/);
    }
  }
  assert.deepEqual(Object.keys(ASTRO_SECTION_TOPICS).sort(), [...ASTRO_SECTION_FEATURE_KEYS].sort());
});

test('time-unknown rooms speak only of what the hour cannot change', () => {
  const chart = charts[0];
  const temperament = astroSectionTemperament({ featureKey: 'astro_relationship_deep', chart, timeKnown: false, daySigns: { Moon: [4, 4] } });
  assert.ok(temperament);
  assert.doesNotMatch(temperament.paragraphs.join(' '), /처음 만난 사람들은|상승/);
  assert.equal(withAstroTemperament('<p>x</p>', null), '<p>x</p>');
});
