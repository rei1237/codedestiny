// 숙요 고정 문구 결과 4판: 27숙 원고 한 벌(성향 프로필 2판)로 타고난 결을 먼저 둔다(3-3).
// 본성 심화는 한 벌 원고로 새로 쓴 본문, 인연 도감은 내 결, 기본 궁합은 두 사람의 결을 관계보다 먼저 둔다. 그 전 판은 글자까지 그대로다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CURRENT_READING_EDITION, EDITIONED_READINGS, STATIC_JUDGEMENT_EDITION } from '../../lib/consultation/reading-edition.mjs';
import { compatRequestEdition } from '../../worker/lib/compat-request-edition.js';
import { NATAL_MANSION_META, natalMansionFromBirth } from '../../worker/lib/natal-mansion.js';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';
import { sukuyoCompatPartnerText, sukuyoMansionByIndex, sukuyoPairTemperamentHtml, sukuyoTemperament } from '../../worker/lib/saju-section/sukuyo-temperament.js';
import { applyMansionRule, buildSukuyoFromMoonLongitude } from '../../worker/lib/sukuyo-coordinate.js';
import { MANSION_CELLS } from '../../worker/lib/trait-profile/kb/sukuyo-mansions.js';

const NOW = new Date('2026-12-19T03:00:00Z');
const V4 = STATIC_JUDGEMENT_EDITION;
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');

// 날짜만으로 정해지는 월숙표 결과(달 황경은 숙에 쓰이지 않는다).
function sukuyoOn(date, hour = 10) {
  const [year, month, day] = date.split('-').map(Number);
  return applyMansionRule(buildSukuyoFromMoonLongitude((year * 7 + month * 31 + day * 13.18) % 360, { solarYear: year, solarMonth: month, solarDay: day, hour, minute: 0 }), NATAL_MANSION_META, { year, month, day, hour, minute: 0 });
}
function dates(count, seed = 7) {
  let x = seed;
  const next = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  return Array.from({ length: count }, () => {
    const time = Date.UTC(1950, 0, 1) + Math.floor(next() * (Date.UTC(2010, 11, 31) - Date.UTC(1950, 0, 1)));
    return new Date(time).toISOString().slice(0, 10);
  });
}
const nature = (date, readingEdition, lang = 'ko') => buildSajuSectionHtml({
  featureKey: 'sukuyo-nature-deep-dive', lang, now: NOW, gender: 'F', readingEdition,
  birth: { calendarDate: date, calType: 'solar', hour: 10, minute: 0, timeKnown: true }, sukuyo: sukuyoOn(date),
});

test('nature deep dive v4: one manuscript, the birth-date mansion, no hashed daily scores', () => {
  const seen = new Set();
  for (const date of dates(300)) {
    const out = nature(date, V4);
    const expected = natalMansionFromBirth({ birthDate: date, birthTime: '10:00' });
    assert.equal(out.mansionIdx, expected.index, date);
    assert.match(out.html, /data-sukuyo-nature="v4"/);
    const body = text(out.html);
    assert.ok(body.includes(`${expected.name}숙(${expected.mansionCh}宿)`), date);
    assert.ok(body.includes(`타고난 결 · ${MANSION_CELLS[expected.index][0]}`), date);
    assert.ok(body.includes(`음력 ${expected.isLeapMonth ? '윤' : ''}${expected.lunarMonth}월 ${expected.lunarDay}일`), date);
    assert.doesNotMatch(body, /undefined|NaN|null|지수 \d|\d+자|일반적으로|사람마다 다를/);
    seen.add(expected.index);
  }
  assert.equal(seen.size, 27);
});

test('nature deep dive v4 drops the misread mansion lines the old screen tables carried', () => {
  // 조사 보고(05-vedic-nakshatra-sukuyo.md) 해석 오류: 昴 "돌봄·치유", 軫 "정리·종결", 危 "위기·전환", 胃 "축적·분석".
  const wrong = { 昴: /돌봄|치유/, 軫: /종결/, 危: /(?<!분)위기|전환점/, 胃: /축적|분석/ };
  const found = {};
  for (const date of dates(600, 11)) {
    const han = natalMansionFromBirth({ birthDate: date }).mansionCh;
    if (!wrong[han] || found[han]) continue;
    found[han] = true;
    assert.doesNotMatch(text(nature(date, V4).html), wrong[han], `${han} ${date}`);
    assert.match(text(nature(date, 1).html), /./); // 옛 판은 그대로 그려진다
  }
  assert.deepEqual(Object.keys(found).sort(), Object.keys(wrong).sort());
});

test('earlier editions and other languages keep the old body', () => {
  for (const date of dates(20, 3)) {
    assert.doesNotMatch(nature(date, 3).html, /data-sukuyo-nature/);
    assert.doesNotMatch(nature(date, undefined).html, /data-sukuyo-nature/);
    assert.doesNotMatch(nature(date, V4, 'en').html, /data-sukuyo-nature/);
  }
  // 달 황경으로 정한 옛 숙(월숙표 표식 없음)은 4판이어도 옛 본문이다 — 숙이 상품마다 갈리지 않게.
  const legacy = buildSajuSectionHtml({ featureKey: 'sukuyo-nature-deep-dive', lang: 'ko', now: NOW, readingEdition: V4, birth: { calendarDate: '1990-05-15', calType: 'solar', hour: 10, minute: 0, timeKnown: true }, sukuyo: { moonEclipticLongitude: 100 } });
  assert.doesNotMatch(legacy.html, /data-sukuyo-nature/);
});

test('basic compatibility v4 speaks of both people before the relation', () => {
  const all = dates(80, 5);
  for (let i = 0; i < all.length - 1; i += 1) {
    const input = { featureKey: 'compat-sukuyo-compatibility', lang: 'ko', now: NOW, gender: 'F', partnerGender: 'M', birth: { calendarDate: all[i], calType: 'solar', hour: 10, minute: 0, timeKnown: true }, sukuyo: { mine: sukuyoOn(all[i]), partner: sukuyoOn(all[i + 1]) } };
    const fresh = buildSajuSectionHtml({ ...input, readingEdition: V4 });
    const old = buildSajuSectionHtml(input);
    assert.equal(fresh.precisionHtml, old.precisionHtml);
    assert.ok(fresh.html.endsWith(old.html));
    const lead = text(fresh.html.slice(0, fresh.html.length - old.html.length));
    const same = input.sukuyo.mine.mansionIdx === input.sukuyo.partner.mansionIdx;
    assert.match(lead, same ? /두 사람의 타고난 결 · / : /나의 타고난 결 · .*상대의 타고난 결 · /);
    assert.ok(lead.includes(MANSION_CELLS[input.sukuyo.mine.mansionIdx][0]));
    assert.ok(lead.includes(MANSION_CELLS[input.sukuyo.partner.mansionIdx][0]));
  }
  assert.equal(sukuyoPairTemperamentHtml(null, sukuyoMansionByIndex(3)), '');
});

test('relationship encyclopedia v4 opens with my own temperament', () => {
  for (let index = 0; index < 27; index += 1) {
    const input = { featureKey: 'sukuyo-relationship-encyclopedia', lang: 'ko', now: NOW, encyclopedia: { userName: '지우', userMansionIdx: index, userMansion: '' } };
    const fresh = buildSajuSectionHtml({ ...input, readingEdition: V4 }).html;
    const old = buildSajuSectionHtml(input).html;
    // 내 결이 맨 앞에 오고, 그 뒤 도감은 상대 숙 칸만 새 원고로 바뀐다(3-3c2). 옛 판 세 개는 판 없이 부른 글과 같다.
    assert.ok(fresh.startsWith('<div data-sukuyo-temperament="v4"'));
    assert.match(text(fresh.slice(0, fresh.indexOf('</div></div>') + 12)), new RegExp(`나의 타고난 결 · ${MANSION_CELLS[index][0]}`));
    for (const edition of [1, 2, 3]) assert.equal(buildSajuSectionHtml({ ...input, readingEdition: edition }).html, old);
    assert.equal(buildSajuSectionHtml({ ...input, lang: 'ja', readingEdition: V4 }).html, buildSajuSectionHtml({ ...input, lang: 'ja' }).html);
  }
  const one = sukuyoTemperament(sukuyoMansionByIndex(0), { compact: true });
  assert.equal(one.paragraphs.length, 1);
  assert.doesNotMatch(one.evidence[0], /음력|undefined/);
});

test('the route decides the edition first for the sukuyo products', () => {
  const route = readFileSync(new URL('../../worker/routes/saju-section.js', import.meta.url), 'utf8');
  const list = /const SUKUYO_EDITION_FIRST = \[([^\]]+)\]/.exec(route)?.[1] || '';
  const keys = [...list.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(keys, ['sukuyo-nature-deep-dive', 'sukuyo-relationship-encyclopedia']);
  for (const key of keys) assert.ok(Object.hasOwn(EDITIONED_READINGS, key), key);
  // 기본 궁합(회당)은 결제 한 건의 requestId 로 판을 정한다(자미 궁합·시나스트리와 같은 방식).
  assert.match(route, /featureKey === "compat-sukuyo-compatibility" \? compatRequestEdition\(editionRequestId === null \? requestId : editionRequestId\)/);
});

test('a sukuyo compat payment keeps the edition of the moment it started', () => {
  const now = Date.parse('2027-01-10T00:00:00+09:00');
  const id = (iso) => `sukuyo-paid:compat-sukuyo-compatibility|card1|${Date.parse(iso).toString(36)}k3j9x2ab`;
  assert.equal(compatRequestEdition(id('2027-01-01T00:00:00+09:00'), { now }), CURRENT_READING_EDITION);
  assert.equal(compatRequestEdition(id('2026-12-10T00:00:00+09:00'), { now }), 1);
  assert.equal(compatRequestEdition(id('2026-12-18T16:00:00+09:00'), { now }), 3);
  assert.equal(compatRequestEdition('sukuyo-paid:compat-sukuyo-compatibility|card1', { now }), 1, 'the old fixed id has no time');
  assert.equal(compatRequestEdition('sukuyo-paid:compat-sukuyo-compatibility|card1|zz', { now }), 1);
  assert.equal(compatRequestEdition('', { now }), CURRENT_READING_EDITION, 'a public calculation without a payment');
});

test('relationship encyclopedia v4 reads each partner mansion from the one manuscript, not the misread table (3-3c2)', () => {
  // 옛 표(SY_MANSION_COMPAT_OVERRIDES)의 오독: 危 "위기 앞에서 판을 바꾸는 용기", 胃 "자원을 관리하고 준비", 昴 "세심히 관찰하고 돌보는 눈", 軫 "매듭을 짓고".
  const misread = [/위기 앞에서 판을 바꾸는/, /자원을 관리하고 준비/, /관찰하고 돌보는 눈/, /매듭을 짓고 다음으로/, /위기를 함께 넘기는/, /함께 매듭을 지어야/];
  for (const index of [0, 10, 16, 26]) {
    const input = { featureKey: 'sukuyo-relationship-encyclopedia', lang: 'ko', now: NOW, encyclopedia: { userName: '지우', userMansionIdx: index, userMansion: '' } };
    const fresh = text(buildSajuSectionHtml({ ...input, readingEdition: V4 }).html);
    const old = text(buildSajuSectionHtml(input).html);
    for (const pattern of misread) assert.doesNotMatch(fresh, pattern, `v4 ${index} ${pattern}`);
    assert.ok(misread.every((pattern) => pattern.test(old)), `old edition keeps its text ${index}`);
    for (let target = 0; target < 27; target += 1) {
      assert.ok(fresh.includes(sukuyoCompatPartnerText(target).relationalNature), `target ${target}`);
    }
    assert.doesNotMatch(fresh, /undefined|NaN|null/);
    assert.equal(buildSajuSectionHtml({ ...input, lang: 'en', readingEdition: V4 }).html, buildSajuSectionHtml({ ...input, lang: 'en' }).html);
  }
});

test('partner text names the manuscript label, speaks of the other person and never comes back empty', () => {
  for (let target = 0; target < 27; target += 1) {
    const row = sukuyoCompatPartnerText(target);
    assert.ok(row.relationalNature.startsWith(`'${MANSION_CELLS[target][0]}'`), `${target}`);
    for (const value of Object.values(row)) assert.ok(value && !/undefined|NaN/.test(value), `${target}`);
    assert.doesNotMatch(row.relationalNature + row.loveAsPartner + row.conflictStyle, /(^|\s)내 /);
    assert.match(row.bondAdvice, /^속으로는 “.+” 하는 마음이 커요\.$/);
  }
  assert.equal(sukuyoCompatPartnerText(27), null);
  assert.equal(sukuyoCompatPartnerText(-1), null);
});
