// 자미 정적 4장 4판(3-2): 생시를 알면 "타고난 결"(명궁 주성) 먼저, 생시를 모르면 정오 명반 대신 안내. 판을 넘기지 않으면(1판) 글자까지 그대로다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { ZIWEI_BIRTH_TIME_STATEMENT } from '../../lib/ziwei/birth-time-requirement.mjs';
import { buildSajuSectionHtml, ZIWEI_SECTION_FEATURE_KEYS } from '../../worker/lib/saju-section/report.js';
import { ZIWEI_SECTION_TOPICS } from '../../worker/lib/saju-section/ziwei-temperament.js';

const place = { name: '서울', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul' };
const BIRTHS = [
  ['1990-05-15', 10, 30, 'F'], ['1984-07-14', 10, 20, 'M'], ['1970-09-01', 8, 44, 'F'], ['1955-01-16', 8, 27, 'M'], ['2001-12-31', 23, 40, 'F'],
].map(([calendarDate, hour, minute, gender]) => ({ birth: { calendarDate, calType: 'solar', hour, minute, timeKnown: true }, gender }));
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const build = (featureKey, { birth, gender }, extra = {}) => buildSajuSectionHtml({ featureKey, birth, gender, place, lang: 'ko', ...extra });

test('the four ziwei chapters pick their edition before rendering', () => {
  const route = readFileSync('worker/routes/saju-section.js', 'utf8');
  assert.match(route, /EDITION_FIRST_READINGS = new Set\(\[\.\.\.FIXED_JUDGEMENT_READINGS, \.\.\.ZIWEI_EDITION_FIRST(?:, \.\.\.SUKUYO_EDITION_FIRST)?\]\)/);
  const listed = JSON.parse(/const ZIWEI_EDITION_FIRST = (\[.*?\]);/.exec(route)[1]);
  assert.deepEqual([...listed].sort(), [...ZIWEI_SECTION_FEATURE_KEYS].sort());
  assert.equal((route.match(/EDITION_FIRST_READINGS\.has\(/g) || []).length, 2, 'public and account paths both resolve the edition first');
  assert.deepEqual(Object.keys(ZIWEI_SECTION_TOPICS).sort(), [...ZIWEI_SECTION_FEATURE_KEYS].sort());
});

test('edition 4 puts the life-palace temperament first and keeps the sold body after it', () => {
  for (const person of BIRTHS) for (const featureKey of ZIWEI_SECTION_FEATURE_KEYS) {
    const sold = build(featureKey, person);
    const fresh = build(featureKey, person, { readingEdition: 4 });
    assert.ok(fresh.html.startsWith('<div data-ziwei-temperament="v4"'), featureKey);
    assert.ok(fresh.html.endsWith(sold.html), `${featureKey} keeps the chapter body`);
    assert.equal(build(featureKey, person, { readingEdition: 3 }).html, sold.html, 'edition 3 is the sold copy');
    assert.equal(build(featureKey, person, { readingEdition: 4, lang: 'en' }).html, build(featureKey, person, { lang: 'en' }).html, 'other languages keep the current text');
    const lead = text(fresh.html.slice(0, fresh.html.length - sold.html.length));
    assert.match(lead, /타고난 결 · .+ 근거: (명궁 |명궁에 주성이 없어)/);
    assert.doesNotMatch(lead, /\d+\s*자|글자/);
  }
});

test('the temperament reads the same life palace the chapter draws', () => {
  for (const person of BIRTHS) {
    const html = text(build('ziwei_twelve_palaces', person, { readingEdition: 4 }).html);
    const evidence = /근거: (.*?) 📊/.exec(html)[1];
    const shell = /운명의 뿌리 (.*?)중심축/.exec(html)[1];
    const drawn = /차성/.test(shell) ? 'EMPTY' : (shell.match(/[가-힣]{2}(?= [廟旺得利平不陷])/g) || []).sort().join('+');
    const told = evidence.startsWith('명궁 ') ? evidence.slice(3).split(', ').map((star) => star.replace(/\(.*\)/, '')).sort().join('+') : 'EMPTY';
    assert.equal(told, drawn, person.birth.calendarDate);
  }
});

test('edition 4 never draws a noon chart for an unknown birth hour', () => {
  for (const person of BIRTHS) for (const featureKey of ZIWEI_SECTION_FEATURE_KEYS) {
    const unknown = { ...person, birth: { ...person.birth, timeKnown: false } };
    const fresh = build(featureKey, unknown, { readingEdition: 4 });
    assert.ok(fresh.html.includes(ZIWEI_BIRTH_TIME_STATEMENT), featureKey);
    assert.ok(fresh.html.includes('data-ziwei-birth-time="required"'));
    assert.doesNotMatch(text(fresh.html), /명궁 |대한 요약|부부궁 관계 흐름|12궁 핵심 지도/);
    assert.match(text(fresh.html), /근거: 태어난 해의 사화/);
    if (featureKey === 'ziwei_decade_luck') assert.ok(fresh.decadeHtml.includes(ZIWEI_BIRTH_TIME_STATEMENT));
    // 그 전 판에 산 사람은 산 때의 (정오 참고) 명반 그대로다.
    assert.ok(!build(featureKey, unknown, { readingEdition: 3 }).html.includes('data-ziwei-birth-time'));
  }
});
