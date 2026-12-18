import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNatalSaju } from '../../lib/korean-calendar/index.js';
import { dohwaBranch, hwagaeBranch, yeokmaBranch } from '../../lib/saju/sinsal-rules.mjs';
import { CURRENT_READING_EDITION, FIXED_JUDGEMENT_READINGS as FIXED_JUDGEMENT_FEATURE_KEYS, READING_EDITIONS, STATIC_JUDGEMENT_EDITION } from '../../lib/consultation/reading-edition.mjs';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';
import { renderInEdition, resolveReadingEdition } from '../../worker/lib/reading-edition.js';

// 3차 배포 판정 정정(docs/handoff/innate-temperament-first-2026-12-17.md 3-1). 산 사람의 글은 산 때 판 그대로여야 한다.
const NOW = new Date('2026-12-18T03:00:00Z');
function births(count, seed = 31) {
  const next = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); };
  return Array.from({ length: count }, () => {
    const y = 1950 + next(60), m = 1 + next(12), d = 1 + next(28);
    return { calendarDate: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, calType: 'solar', hour: next(24), minute: 0, timeKnown: true };
  });
}
const render = (featureKey, birth, readingEdition) => buildSajuSectionHtml({ featureKey, birth, gender: 'F', lang: 'ko', now: NOW, authorityEnabled: true, readingEdition });

test('the fixed judgement starts at its own edition, after the third', () => {
  assert.equal(STATIC_JUDGEMENT_EDITION, 4);
  assert.equal(CURRENT_READING_EDITION, STATIC_JUDGEMENT_EDITION);
  const fourth = READING_EDITIONS.find((row) => row.edition === 4);
  assert.ok(Date.parse(fourth.startsAt) > Date.parse(READING_EDITIONS.find((row) => row.edition === 3).startsAt));
});

test('editions before the fourth draw exactly the old card', () => {
  for (const birth of births(6)) for (const key of FIXED_JUDGEMENT_FEATURE_KEYS) {
    const old = JSON.stringify(render(key, birth, undefined));
    for (const edition of [1, 2, 3]) assert.equal(JSON.stringify(render(key, birth, edition)), old, `${key} ${edition}`);
  }
});

test('health: five elements are read against a 20% average, so nobody gets five weak elements', () => {
  let changed = 0;
  for (const birth of births(60)) {
    const labels = (edition) => [...render('rpt_healthReportCard', birth, edition).html.matchAll(/cd-health-balance-foot"><span>([^·<]+) ·/g)].map((m) => m[1].trim());
    const fixed = labels(4);
    assert.equal(fixed.length, 5);
    assert.ok(!fixed.every((label) => label === '매우 약함' || label === '보완 필요'), birth.calendarDate);
    if (labels(1).join() !== fixed.join()) changed += 1;
  }
  assert.ok(changed > 40);
});

test('charm: peach blossom, travel and canopy stars count only the pillars the canonical twelve-star rule marks', () => {
  const RULES = { 도화살: dohwaBranch, 역마살: yeokmaBranch, 화개살: hwagaeBranch };
  for (const birth of births(60)) {
    const html = render('rpt_specialCharmCard', birth, 4).html;
    const shown = [...html.matchAll(/cs-stat-name">[^<]*?(도화살|역마살|화개살)[^<]*<\/span><span class="cs-stat-pct">(\d+)%/g)];
    assert.equal(shown.length, 3);
    const pillars = calculateNatalSaju({ birthDate: birth.calendarDate, calendarType: 'solar', birthTime: `${String(birth.hour).padStart(2, '0')}:00`, birthPlace: { name: '대한민국 (서울)', longitude: 127, latitude: 37.6, timezone: 'Asia/Seoul' } }).pillars;
    const branches = ['year', 'month', 'day', 'hour'].map((key) => pillars[key]?.[1]).filter(Boolean);
    for (const [, name, pct] of shown) {
      const marks = [RULES[name](branches[0]), RULES[name](branches[2])];
      assert.equal(Number(pct), Math.min(100, branches.filter((b) => marks.includes(b)).length * 50), `${birth.calendarDate} ${name}`);
    }
  }
});

test('energy: shows the real share of the element to support instead of a 100-minus deficiency', () => {
  for (const birth of births(20)) {
    const fixed = render('rpt_energyCoordCard', birth, 4).html;
    assert.doesNotMatch(fixed, /결핍도|회복 우선도/);
    assert.match(fixed, /원국 비율 \d+%/);
    assert.match(render('rpt_energyCoordCard', birth, 1).html, /결핍도 \d+%/);
  }
});

test('quantum: the day master is not counted as a companion star', () => {
  let compared = 0;
  for (const birth of births(80)) {
    const top = (edition) => /주도 십성은 (비견) (\d+)회/.exec(render('rpt_quantumCard', birth, edition).html);
    const [old, fixed] = [top(1), top(4)];
    if (old && fixed) { assert.equal(Number(fixed[2]), Number(old[2]) - 1); compared += 1; }
  }
  assert.ok(compared > 0);
});

test('the route hands the resolved edition to the renderer', async () => {
  const request = new Request('https://example.test/api/saju-section', { method: 'POST' });
  const expected = await resolveReadingEdition(request, {}, 'rpt_healthReportCard');
  const seen = [];
  const value = await renderInEdition(request, {}, 'rpt_healthReportCard', (edition) => { seen.push(edition); return { html: '<p>x</p>' }; }, { lang: 'en' });
  assert.deepEqual(seen, [expected]);
  assert.deepEqual(value, { html: '<p>x</p>' });
});

test('animal destiny: from edition 4 the born temperament comes with the animal, Korean only', async () => {
  const { buildTemperamentSummary } = await import('../../lib/saju/temperament-summary.mjs');
  const { readingInEdition } = await import('../../worker/lib/reading-edition-copy.js');
  const birth = { calendarDate: '1990-05-15', calType: 'solar', hour: 10, minute: 30, timeKnown: true };
  const build = (readingEdition, lang = 'ko') => buildSajuSectionHtml({ featureKey: 'animal-destiny-unlock', birth, lang, readingEdition });
  for (const edition of [undefined, 1, 2, 3]) assert.deepEqual(Object.keys(build(edition)), ['animal']);
  assert.deepEqual(Object.keys(build(4, 'en')), ['animal']);
  const fixed = build(4);
  assert.deepEqual(fixed.temperament, buildTemperamentSummary({ pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } }));
  assert.equal(fixed.temperament.label, '초여름 불 앞에 놓인 쇠');
  // 2판 문구 규칙은 동물 글에만 입히고 성향 원고는 그대로 둔다.
  assert.deepEqual(readingInEdition('animal-destiny-unlock', fixed, 4).temperament, fixed.temperament);
});
