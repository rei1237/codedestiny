// 회당 결제 궁합 3종(점성 시나스트리 유명인·직접 입력, 자미 궁합)의 4판(3-2b1, 2026-12-19).
// - 판은 그 결제의 requestId 가 만들어진 때로 정한다. 같은 requestId 는 언제 다시 그려도 같은 글이고, 그 전 판은 산 때의 글 그대로다.
// - 4판(한국어)은 두 사람의 성향을 먼저 두고, 태어난 시각을 모르는 사람의 방(하우스)·명궁을 정오로 단정하지 않는다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION, READING_EDITIONS } from '../../lib/consultation/reading-edition.mjs';
import { ZIWEI_BIRTH_TIME_STATEMENT } from '../../lib/ziwei/birth-time-requirement.mjs';
import { compatRequestEdition, compatRequestMintedAt } from '../../worker/lib/compat-request-edition.js';
import * as syn from '../../worker/lib/astro-section/synastry.js';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';

const FIXTURES = JSON.parse(readFileSync('__tests__/fixtures/astro-natal-charts.json', 'utf8'));
const PARITY = JSON.parse(readFileSync('__tests__/fixtures/astro-synastry-client-parity.json', 'utf8'));
const sha = (text) => createHash('sha256').update(text).digest('hex');
const stamp = (iso) => `compat-archive:compat-astro-direct-synastry:${Date.parse(iso).toString(36)}k2abcd`;
const FOURTH = READING_EDITIONS.find((row) => row.edition === 4).startsAt;
const swissChart = (chart) => {
  const lon = (p) => p.idx * 30 + p.deg;
  return {
    planets: Object.fromEntries(Object.entries({ ...chart.planets, Sun: { sign: chart.sun }, Moon: { sign: chart.moon } }).map(([body, row]) => [body, {
      longitude: lon(body === 'Sun' ? chart.sun : body === 'Moon' ? chart.moon : row.sign), retrograde: row.retro,
    }])),
    ascendant: { longitude: lon(chart.asc) },
  };
};
const chartOf = (id) => { const [name, variant] = id.split('.'); return swissChart(FIXTURES[name][variant]); };
const PAIRS = [['b1.chart', 'b2.chart'], ['b1.noon', 'x2.noon'], ['b2.chart', 'x6.chart'], ['x3.chart', 'x9.noon'], ['x4.noon', 'b3.chart']];
const partnerOf = (time) => ({ name: '민지', date: '1992-03-16', time, gender: 'F', tzOffsetHours: 9, latitude: 35.18, longitude: 129.08, cityLabel: '부산' });
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const BLOCK = /<div class="astro-syn-data astro-syn-temperament" data-astro-synastry-temperament="v4">[\s\S]*?<\/div><\/div>(?=<div class="astro-syn-quick">)/;

test('the edition comes from the moment the payment request was minted', () => {
  const now = Date.parse('2027-01-10T00:00:00+09:00');
  assert.equal(compatRequestEdition(''), CURRENT_READING_EDITION, 'a calculation without a payment request is new');
  assert.equal(compatRequestEdition('another-paid-request', { now }), LEGACY_READING_EDITION);
  assert.equal(compatRequestEdition('compat-archive:x:lz9k2abcd', { now }), LEGACY_READING_EDITION, '2024 purchase keeps edition 1');
  assert.equal(compatRequestEdition(stamp('2026-12-18T16:00:00+09:00'), { now }), 3);
  assert.equal(compatRequestEdition(stamp(new Date(Date.parse(FOURTH) - 1).toISOString()), { now }), 3, 'a request minted just before the switch keeps the older text');
  assert.equal(compatRequestEdition(stamp(FOURTH), { now }), 4);
  assert.equal(compatRequestEdition(stamp('2027-03-01T00:00:00+09:00'), { now }), LEGACY_READING_EDITION, 'a stamp beyond tomorrow is not a payment time');
  assert.equal(compatRequestMintedAt(stamp('2026-12-18T16:00:00+09:00')), Date.parse('2026-12-18T16:00:00+09:00'));
  // 화면이 만드는 꼴(js/saju-engine.js _seNewCompatArchiveRequestId)과 같은 값이어야 한다.
  const shell = readFileSync('js/saju-engine.js', 'utf8');
  assert.match(shell, /return 'compat-archive:' \+ String\(featureKey \|\| ''\) \+ ':' \+ Date\.now\(\)\.toString\(36\) \+ Math\.random\(\)\.toString\(36\)\.slice\(2, 10\);/);
});

test('without the edition-4 option and in other languages the synastry bodies are the sold copy', () => {
  for (const [id, hash] of Object.entries(PARITY.hashes).filter(([key]) => key.includes('|direct|')).slice(0, 40)) {
    const [lang, , mine, other, index] = id.split('|');
    const i = Number(index);
    const names = ['상대방', 'Alex', '김민지', 'Jean-Luc'];
    const partner = {
      name: i % 5 === 4 ? '상대방' : names[i % names.length], gender: ['M', 'F', 'OTHER'][i % 3],
      date: `19${80 + (i % 20)}-0${1 + (i % 9)}-1${i % 10}`, time: `${String(i % 24).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
      tzOffsetHours: 9, latitude: 37.6, longitude: 127.0, cityLabel: '',
    };
    for (const options of [{}, { temperamentFirst: false, myTimeKnown: false, partnerTimeKnown: false }, ...(lang === 'ko' ? [] : [{ temperamentFirst: true, myTimeKnown: false }])]) {
      const out = syn.buildAstroDirectSynastry({ chart: chartOf(mine), partnerChart: chartOf(other), partner, lang }, options);
      assert.equal(sha(`${out.html}\n${JSON.stringify(out.result)}\n${JSON.stringify(out.llmPayload)}`), hash, `${id} ${JSON.stringify(options)}`);
    }
  }
  for (const [id, hash] of Object.entries(PARITY.hashes).filter(([key]) => key.includes('|celeb|')).slice(0, 40)) {
    const [lang, , name, birth, mine, other] = id.split('|');
    const celeb = syn.findAstroSynastryCeleb({ name, birth, lang });
    const out = syn.buildAstroCelebSynastry({ chart: chartOf(mine), celebChart: chartOf(other), celeb, lang }, { temperamentFirst: false, myTimeKnown: false });
    assert.equal(sha(`${out.html}\n${JSON.stringify(out.result)}`), hash, id);
  }
});

test('edition 4 puts both temperaments first and, when both hours are known, keeps the sold body after it', () => {
  for (const [mine, other] of PAIRS) {
    const input = { chart: chartOf(mine), partnerChart: chartOf(other), partner: partnerOf('09:10'), lang: 'ko' };
    const sold = syn.buildAstroDirectSynastry(input);
    const fresh = syn.buildAstroDirectSynastry(input, { temperamentFirst: true, myTimeKnown: true, partnerTimeKnown: true });
    const block = BLOCK.exec(fresh.html)?.[0];
    assert.ok(block, `${mine} ${other} has the temperament block before 한눈에 보기`);
    assert.equal(fresh.html.replace(block, ''), sold.html);
    assert.deepEqual(fresh.result, sold.result);
    const told = text(block);
    assert.match(told, /두 사람의 타고난 결 .* 나 .* 민지 /);
    for (const [who, chart] of [['me', input.chart], ['partner', input.partnerChart]]) {
      const shown = syn.toSynastryChart(chart);
      for (const [ko, key] of [['금성', 'Venus'], ['화성', 'Mars']]) {
        const sign = shown.planets[key].sign._baseSign.replace(/\(.*\)/, '');
        assert.ok(told.includes(`(${ko} ${sign})`), `${who} ${ko} ${sign}`);
      }
      assert.ok(told.includes(`(달 ${shown.moon._baseSign.replace(/\(.*\)/, '')})`), `${who} moon`);
    }
    assert.equal((told.match(/보세요|두세요|주세요|마세요/g) || []).length <= 1, true, 'only my own Venus gives one piece of advice');
    assert.doesNotMatch(told, /하우스|번째 방|\d+\s*자|글자/);
  }
});

test('edition 4 never sets anyone\'s houses from a noon chart', () => {
  const [mine, other] = PAIRS[0];
  const input = { chart: chartOf(mine), partnerChart: chartOf(other), partner: partnerOf('12:00'), lang: 'ko' };
  const sold = syn.buildAstroDirectSynastry(input);
  assert.ok(sold.result.accuracyNotes.includes('하우스는 두 사람의 태어난 시각으로 계산했습니다.'), 'the sold copy keeps its old sentence');

  const partnerUnknown = syn.buildAstroDirectSynastry(input, { temperamentFirst: true, myTimeKnown: true, partnerTimeKnown: false });
  assert.ok(!partnerUnknown.result.accuracyNotes.includes('하우스는 두 사람의 태어난 시각으로 계산했습니다.'));
  assert.match(partnerUnknown.result.accuracyNotes.join(' '), /상대의 태어난 시각이 입력되지 않아\(기본값 12:00\) 상대의 하우스는 쓰지 않았습니다/);
  for (const key of ['mySunInPartnerHouse', 'myMoonInPartnerHouse', 'myVenusInPartnerHouse', 'myMarsInPartnerHouse']) {
    assert.equal(partnerUnknown.result.houseOverlay[key], '-', key);
    assert.equal(partnerUnknown.llmPayload.houseOverlay[key], null, key);
  }
  assert.equal(partnerUnknown.result.houseOverlay.partnerSunInMyHouse, sold.result.houseOverlay.partnerSunInMyHouse, 'my own houses still read');
  assert.equal(partnerUnknown.llmPayload.partnerInput.birthTimeKnown, false);
  assert.doesNotMatch(text(partnerUnknown.html), /→ 상대의 \d+번째 방/);
  assert.match(text(partnerUnknown.html), /태어난 시각이 입력되지 않아\(기본값 12:00\) 상대의 방은 읽지 않았어요/);

  const meUnknown = syn.buildAstroDirectSynastry({ ...input, partner: partnerOf('09:10') }, { temperamentFirst: true, myTimeKnown: false, partnerTimeKnown: true });
  for (const key of ['partnerSunInMyHouse', 'partnerMoonInMyHouse', 'partnerVenusInMyHouse', 'partnerMarsInMyHouse']) assert.equal(meUnknown.result.houseOverlay[key], '-', key);
  assert.doesNotMatch(text(meUnknown.html), /→ 내 \d+번째 방/);
  assert.match(meUnknown.result.accuracyNotes.join(' '), /내 태어난 시각을 몰라 내 하우스는 쓰지 않았습니다/);

  const both = syn.buildAstroDirectSynastry(input, { temperamentFirst: true, myTimeKnown: false, partnerTimeKnown: false });
  assert.ok(Object.values(both.result.houseOverlay).every((value) => value === '-'));
  assert.match(text(both.html), /두 사람 모두 태어난 시각을 몰라 방\(하우스\)은 정할 수 없어요/);
  assert.match(text(both.html), /방은 더하지 않고 이 각도로만 점수를 냈어요/);
  // 방을 빼면 점수도 각도로만 낸다(정오 상승궁의 방 보너스가 들어가지 않는다).
  assert.equal(typeof both.result.score, 'number');

  const celeb = syn.findAstroSynastryCeleb({ name: '뉴진스 하니', birth: '2004-10-06' });
  const celebSold = syn.buildAstroCelebSynastry({ chart: chartOf(mine), celebChart: chartOf(other), celeb });
  const celebFresh = syn.buildAstroCelebSynastry({ chart: chartOf(mine), celebChart: chartOf(other), celeb }, { temperamentFirst: true, myTimeKnown: false });
  assert.ok(!celebSold.result.accuracyNotes.some((note) => note.includes('내 출생시간')));
  assert.ok(celebFresh.result.accuracyNotes.includes('내 출생시간을 몰라 내 하우스는 쓰지 않았습니다.'));
  assert.doesNotMatch(text(celebFresh.html), /→ 내 \d+번째 방/);
});

test('an unsure moon is left out rather than read from noon', () => {
  // 0시와 24시 사이에 달은 13도쯤 옮겨 간다. 별자리 끝 2도에 있는 정오 달은 그날 다른 별자리였을 수 있다.
  const chart = chartOf('b1.chart');
  const edge = { ...chart, planets: { ...chart.planets, Moon: { longitude: 58, retrograde: false } } };
  const fresh = syn.buildAstroDirectSynastry({ chart: edge, partnerChart: edge, partner: partnerOf('12:00'), lang: 'ko' }, { temperamentFirst: true, myTimeKnown: false, partnerTimeKnown: false });
  const told = text(BLOCK.exec(fresh.html)[0]);
  assert.doesNotMatch(told, /\(달 /);
  assert.match(told, /그날 하루 사이에 별자리를 옮길 수 있는 달의 성향은 말하지 않았어요/);
});

test('routes pick the edition from the payment request before drawing', () => {
  const astro = readFileSync('worker/routes/astro-synastry.js', 'utf8');
  assert.equal((astro.match(/synastryOptions\(/g) || []).length, 3, 'declared once, used by the public and the paid path');
  assert.match(astro, /temperamentFirst: compatRequestEdition\(requestId\) >= STATIC_JUDGEMENT_EDITION/);
  // 결제 조합(pair)과 계산 순간은 판과 무관하다 — 같은 결제를 다시 열어도 claim 이 같다.
  assert.match(astro, /me: \{ y: m\.year, mo: m\.month, d: m\.day, h: m\.hour, mi: m\.minute, tz: m\.timezone, lat: m\.lat, lon: m\.lon \}/);
  const saju = readFileSync('worker/routes/saju-section.js', 'utf8');
  assert.match(saju, /const readingEdition = compatRequestEdition\(editionRequestId === null \? requestId : editionRequestId\);/);
  assert.match(saju, /handleZiweiCompat\(env, \{ userId: '' \}, input, publicKey, \{ editionRequestId: typeof publicBody\.requestId === 'string' \? publicBody\.requestId : '' \}\)/);
  const shell = readFileSync('js/saju-engine.js', 'utf8');
  assert.match(shell, /timeKnown: true,\n\s*\/\/[^\n]*\n\s*birthTimeKnown: storyTimeKnown,/);
  assert.match(shell, /querySelector\('\[data-astro-synastry-temperament\]'\)/);
});

const SEOUL = { name: '대한민국 · 서울', timezone: 'Asia/Seoul', longitude: 126.978, latitude: 37.5665, baseTzOffset: 9 };
const BUSAN = { name: '대한민국 · 부산', timezone: 'Asia/Seoul', longitude: 129.0756, latitude: 35.1796, baseTzOffset: 9 };
const ZW_CASES = [
  [{ calendarDate: '1990-05-15', calType: 'solar', hour: 10, minute: 30, timeKnown: true }, 'F', { date: '1992-05-18', time: '09:30', gender: 'M', city: SEOUL }],
  [{ calendarDate: '1984-07-14', calType: 'solar', hour: 10, minute: 20, timeKnown: true }, 'M', { date: '1986-11-02', time: '23:40', gender: 'F', city: BUSAN }],
  [{ calendarDate: '1970-09-01', calType: 'lunar', hour: 8, minute: 44, timeKnown: true }, 'F', { date: '1968-02-29', time: '00:15', gender: 'M', city: SEOUL }],
  [{ calendarDate: '2001-12-31', calType: 'solar', hour: 23, minute: 40, timeKnown: true }, 'M', { date: '2003-06-07', time: '15:05', gender: 'F', city: BUSAN }],
];
const zw = ([birth, gender, partner], extra = {}) => buildSajuSectionHtml({ featureKey: 'compat-ziwei-compatibility', birth, gender, name: '지우', lang: 'ko', partner, now: new Date('2026-12-19T03:00:00Z'), ...extra });
const SECTION = /<section class="fr-compat-chapter" id="zwCompatChapter-temperament" data-ziwei-compat-temperament="v4">[\s\S]*?<\/section>/;
const LINK = '<a href="#zwCompatChapter-temperament">두 사람의 타고난 결</a>';
// 명궁이 비면 성향은 맞은편 천이궁의 별을 빌려 읽고, 리포트 표도 그 별을 (차성 포함으로) 적는다.
const starsOf = (evidence) => (/^명궁 /.test(evidence) && !evidence.startsWith('명궁에') ? evidence.slice(3) : (/천이궁의 (.*)을 빌려 봄/.exec(evidence) || [, ''])[1]).split(', ').map((star) => star.replace(/\(.*\)/, '')).sort().join(' · ');

test('ziwei compatibility: edition 4 adds the two-temperament chapter and leaves the sold report intact', () => {
  for (const c of ZW_CASES) {
    const sold = zw(c);
    assert.deepEqual(zw(c, { readingEdition: 3 }), sold, 'edition 3 is the sold report');
    assert.deepEqual(zw(c, { readingEdition: 4, lang: 'en' }), zw(c, { lang: 'en' }), 'other languages keep the current text');
    const fresh = zw(c, { readingEdition: 4 });
    const section = SECTION.exec(fresh.html)?.[0];
    assert.ok(section, c[0].calendarDate);
    assert.ok(fresh.html.includes(LINK));
    assert.equal(fresh.html.replace(section, '').replace(LINK, ''), sold.html);
    const { html: _a, ...freshRest } = fresh; const { html: _b, ...soldRest } = sold;
    assert.deepEqual(freshRest, soldRest, 'scores, archive facts, AI input and the payment pair do not move');
    // 성향이 읽은 명궁은 리포트 표가 그린 명궁과 같다.
    const evidence = [...section.matchAll(/해석 근거 · ([^<]+)</g)].map((m) => m[1]);
    assert.equal(evidence.length, 2);
    const drawn = (value) => value.split(' · ').sort().join(' · ');
    assert.equal(starsOf(evidence[0]), drawn(sold.archive.myMingPalace), 'my life palace');
    assert.equal(starsOf(evidence[1]), drawn(sold.archive.partnerMingPalace), 'partner life palace');
    assert.doesNotMatch(text(section), /\d+\s*자|글자/);
  }
});

test('ziwei compatibility: no temperament is read from a noon chart', () => {
  const [birth, gender, partner] = ZW_CASES[0];
  const noonPartner = zw([birth, gender, { ...partner, time: '12:00' }], { readingEdition: 4 });
  const told = text(SECTION.exec(noonPartner.html)[0]);
  assert.match(told, /상대 · .* 해석 근거 · 태어난 해의 사화/);
  assert.match(told, /기본값인 12:00으로 들어왔어요/);
  const meUnknown = zw([{ ...birth, timeKnown: false }, gender, partner], { readingEdition: 4 });
  const mine = text(SECTION.exec(meUnknown.html)[0]);
  assert.match(mine, /나 · .* 해석 근거 · 태어난 해의 사화/);
  assert.ok(mine.includes(ZIWEI_BIRTH_TIME_STATEMENT));
  // 결제 뒤에는 막지 않는다 — 리포트 본문은 그대로 나간다.
  assert.ok(meUnknown.html.includes('id="zwCompatChapter-summary"'));
});
