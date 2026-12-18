import test from 'node:test';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Seasons } from 'astronomy-engine';
import { sunSignForDate } from '../../scripts/lib/moon-sky.mjs';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
const { loadWeekRange, loadMonthRange } = loadTsModule('lib/fortune/range-data.ts');
const { animalDayRelation, zodiacDayRelation, sunSignIdOf } = loadTsModule('lib/fortune/day-relation.ts');
const { SIGN_PROFILES } = loadTsModule('lib/fortune/sign-profiles.ts');
const { computeSignScore } = loadTsModule('lib/fortune/fortune-score.ts');
const { buildPeriodFaqs } = loadTsModule('lib/fortune/period-faqs.ts');
const { resolveKey, resolveVars } = loadTsModule('lib/i18n/dictionary.ts');
const { buildSignViewModel } = loadTsModule('lib/fortune/build-view.ts');

test('every period resolves each animal and zodiac protagonist name in non-Korean narratives', (t) => {
  // The narrative markers depend on the sign and period, not today's build artifact.
  const daily = createRequire(import.meta.url)('../../lib/fortune/daily-data.ts');
  const entries = kind => Object.fromEntries(SIGN_PROFILES.filter(p => p.kind === kind).map(p => [p.id, { id: p.id }]));
  const pkg = {
    animals: entries('animal'), zodiacs: entries('zodiac'),
    calendar: { ilchin: '甲子', wolgeon: '甲子', lunar_date: '1/1' },
    sky_today: { moon_sign: 'Aries', moon_phase: 'New Moon' },
  };
  t.mock.method(daily, 'loadDailyPackage', () => pkg);
  t.mock.method(daily, 'resolvePeriodDate', period => period === 'tomorrow' ? '2026-01-06' : '2026-01-05');
  for (const basename of ['en', 'ja', 'zh-cn', 'zh-tw']) {
    const dictionary = JSON.parse(readFileSync(new URL(`../../public/i18n/${basename}.json`, import.meta.url), 'utf8'));
    for (const profile of SIGN_PROFILES) for (const period of ['today', 'tomorrow', 'weekly', 'monthly']) {
      const vm = buildSignViewModel(profile, period);
      const name = resolveVars(dictionary, vm.narrativeI18n.vars).sign;
      assert.ok(name && !name.startsWith('@'), `${basename}/${period}/${profile.id}`);
      assert.doesNotMatch(name, /[가-힣]/, `${basename}/${period}/${profile.id}`);
    }
  }
});

test('shared day relations keep Korean SSR and runtime text aligned for either target date', () => {
  const dictionary = JSON.parse(readFileSync(new URL('../../public/i18n/ko.json', import.meta.url), 'utf8'));
  const relations = [];
  for (const profile of SIGN_PROFILES) {
    if (profile.kind === 'animal') {
      for (const branch of '子丑寅卯辰巳午未申酉戌亥') relations.push(animalDayRelation(profile.id, `甲${branch}`));
    } else {
      for (const month of ['01', '04', '07', '10']) {
        for (const moon of ['Aries', profile.nameEn]) relations.push(zodiacDayRelation(profile, `2026-${month}-15`, moon));
      }
      relations.push(zodiacDayRelation(profile, 'invalid', 'Aries'));
    }
  }
  for (const relation of relations) {
    assert.ok(relation);
    for (const field of ['detail', 'badge']) {
      const marker = relation[`${field}I18n`];
      assert.equal(resolveKey(dictionary, marker.key, 'ko', marker.vars), relation[field]);
      assert.doesNotMatch(relation[field], /오늘|내일/);
    }
  }
});

test('solar sign follows each year’s actual equinox/solstice at KST noon', () => {
  for (const year of [2023, 2024, 2025, 2026, 2027, 2028]) {
    const seasons = Seasons(year);
    for (const [key, before, after] of [
      ['mar_equinox', 'pisces', 'aries'], ['jun_solstice', 'gemini', 'cancer'],
      ['sep_equinox', 'virgo', 'libra'], ['dec_solstice', 'sagittarius', 'capricorn'],
    ]) {
      const boundary = seasons[key].date;
      const ymd = new Date(boundary.getTime() + 9 * 3600000).toISOString().slice(0, 10);
      const noon = new Date(`${ymd}T12:00:00+09:00`);
      assert.equal(sunSignIdOf(ymd), noon < boundary ? before : after, `${ymd} ${key}`);
    }
  }
});

test('invalid dates never silently become another solar sign or period', () => {
  for (const date of ['2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '2026-00-01', '2026-1-1', 'invalid']) {
    assert.equal(sunSignForDate(date), null, date);
    assert.throws(() => loadWeekRange(date), RangeError);
    assert.throws(() => loadMonthRange(date), RangeError);
  }
  assert.equal(sunSignForDate('2024-02-29'), 'pisces');
});

test('explicit build anchor holds the same week/month across year and leap boundaries', () => {
  const week = loadWeekRange('2027-01-01');
  assert.equal(week.start, '2026-12-28');
  assert.equal(week.end, '2027-01-03');
  assert.equal(new Set(week.days.map(d => d.ymd)).size, 7);
  const leap = loadMonthRange('2024-02-29');
  assert.equal(leap.days.length, 29);
  assert.equal(leap.anchorYmd, '2024-02-29');
  assert.equal(loadMonthRange('2026-02-28').days.length, 28);
});

test('all 144 animal/day pairs preserve score bounds and avoid claiming completed trines', () => {
  const branches = [...'子丑寅卯辰巳午未申酉戌亥'];
  let partialTrines = 0;
  for (const profile of SIGN_PROFILES.filter(p => p.kind === 'animal')) {
    for (const branch of branches) {
      const relation = animalDayRelation(profile.id, `甲${branch}`);
      assert.ok(relation);
      const score = computeSignScore(profile, { ganji: `甲${branch}`, moonPhase: 'New moon', moonSign: 'Aries', ymd: '2026-03-21' });
      for (const axis of ['overall', 'love', 'money', 'health', 'work']) assert.ok(score[axis] >= 1 && score[axis] <= 10);
      if (relation.kind === 'trine') {
        partialTrines++;
        assert.match(relation.detail, /완성이나 합화를 확정하지/);
        assert.match(score.basis[0].value, /완성 여부는 미판정/);
      }
    }
  }
  assert.equal(partialTrines, 24);
});

test('96 Korean FAQs distinguish astrology from animal pillars and match visible search topics', () => {
  for (const profile of SIGN_PROFILES) for (const period of ['today', 'tomorrow', 'weekly', 'monthly']) {
    const faqs = buildPeriodFaqs(profile, period);
    assert.ok(faqs.some(f => /재물운/.test(f.question)));
    if (profile.kind === 'zodiac') {
      assert.match(faqs[0].answer, /태양·달/);
      assert.doesNotMatch(faqs[0].answer, /삼합|일진의 지지/);
    }
  }
  const source = readFileSync(new URL('../../lib/fortune/build-view.ts', import.meta.url), 'utf8');
  assert.match(source, /loadWeekRange\(resolvePeriodDate\("today"\)\)/);
  assert.match(source, /loadMonthRange\(resolvePeriodDate\("today"\)\)/);
});

test('zodiac day relation reads the real Sun/Moon aspect to the sign (3-2b2)', async () => {
  const { signAspect, zodiacDailyReadingKo } = await import('../../lib/fortune/zodiac-sky-reading.mjs');
  const profile = id => SIGN_PROFILES.find(p => p.kind === 'zodiac' && p.id === id);
  // whole-sign aspects
  assert.equal(signAspect('aries', 'cancer').key, 'square');
  assert.equal(signAspect('aries', 'libra').key, 'opposition');
  assert.equal(signAspect('aries', 'leo').key, 'trine');
  assert.equal(signAspect('taurus', 'cancer').key, 'sextile');
  assert.equal(signAspect('sagittarius', 'cancer').key, 'quincunx');
  assert.equal(signAspect('pisces', 'aries').key, 'semisextile');
  assert.equal(signAspect('aries', 'nowhere'), null);
  // 2026-12-19 KST noon: Sun in Sagittarius, Moon in Aries (moon-sky.mjs)
  assert.equal(sunSignIdOf('2026-12-19'), 'sagittarius');
  const cancer = zodiacDayRelation(profile('cancer'), '2026-12-19', 'Aries');
  assert.equal(cancer.kind, 'clash');
  assert.match(cancer.detail, /달은 사각\(90°\), 태양은 퀸컹스\(150°\)/);
  assert.doesNotMatch(cancer.detail, /끌어당기지 않는/);
  assert.equal(zodiacDayRelation(profile('libra'), '2026-12-19', 'Aries').kind, 'clash');
  assert.equal(zodiacDayRelation(profile('leo'), '2026-12-19', 'Aries').kind, 'trine');
  // only weak aspects from both → neutral; Sun sextile leads when the Moon is weak
  assert.equal(zodiacDayRelation(profile('libra'), '2026-12-20', 'Taurus').kind, 'trine');
  assert.equal(zodiacDayRelation(profile('libra'), '2026-12-20', 'Taurus').badge, '태양 궁수자리 · 육각');
  // generated Korean copy names the real sky and changes between neighbouring days
  const day1 = zodiacDailyReadingKo({ dateStr: '2026-12-19', signId: 'cancer', sunSignId: 'sagittarius', moonSignId: 'Aries' });
  const day2 = zodiacDailyReadingKo({ dateStr: '2026-12-20', signId: 'cancer', sunSignId: 'sagittarius', moonSignId: 'Taurus' });
  assert.match(day1.overall, /사각/);
  assert.match(day2.overall, /육각/);
  assert.match(day1.planet, /150도|퀸컹스/);
  assert.notEqual(day1.planet, day2.planet);
  assert.equal(zodiacDailyReadingKo({ dateStr: '2026-12-19', signId: 'cancer', sunSignId: null, moonSignId: 'Aries' }), null);
});
