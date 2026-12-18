import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { calculateNatalSaju } from '../../lib/korean-calendar/index.js';
import { dohwaBranch, hwagaeBranch, yeokmaBranch } from '../../lib/saju/sinsal-rules.mjs';
import { EDITIONED_READINGS, FIXED_JUDGEMENT_READINGS, readingEvidenceKeys } from '../../lib/consultation/reading-edition.mjs';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';

// 종합 사주(section_summary) 4판 정정(docs/handoff/innate-temperament-first-2026-12-17.md 3-1b).
// 1~3판(4판 전에 산 사람)은 산 때 글 그대로이고, 4판부터 주 십성·신살·처방 오행·조사를 고친다.
const NOW = new Date('2026-12-18T03:00:00Z');
function births(count, seed = 47) {
  const next = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); };
  return Array.from({ length: count }, () => {
    const y = 1950 + next(60), m = 1 + next(12), d = 1 + next(28);
    return { calendarDate: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, calType: 'solar', hour: next(24), minute: 0, timeKnown: true };
  });
}
const render = (birth, readingEdition, mode = 'pig') => buildSajuSectionHtml({ featureKey: 'section_summary', birth, gender: 'F', lang: 'ko', mode, now: NOW, authorityEnabled: true, remedyEnabled: true, readingEdition }).html;
const text = (html) => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const pillarsOf = (birth) => calculateNatalSaju({ birthDate: birth.calendarDate, calendarType: 'solar', birthTime: `${String(birth.hour).padStart(2, '0')}:00`,
  birthPlace: { name: '대한민국 (서울)', longitude: 127, latitude: 37.6, timezone: 'Asia/Seoul' } }).pillars;

// 운명 구조도 엔진(브라우저 정본)을 셸 표와 함께 vm 에 올린다(__tests__/ui/destiny-anatomy-engine.test.mjs 와 같은 방식).
const engineSrc = readFileSync('js/saju-engine.js', 'utf8');
const ctx = vm.createContext({});
vm.runInContext(engineSrc.slice(engineSrc.indexOf('var GAN={'), engineSrc.indexOf('/* ─── 십성 DB ─── */'))
  + engineSrc.slice(engineSrc.indexOf('function getTenGod(dayGan,target){'), engineSrc.indexOf('function parseTimeZoneOffsetName'))
  + readFileSync('js/core/saju/destiny-anatomy/engine.js', 'utf8'), ctx);
const E = ctx.DestinyAnatomyEngine;
const AXIS = { 비견: 'selfDrive', 겁재: 'selfDrive', 식신: 'expression', 상관: 'expression', 편재: 'reality', 정재: 'reality', 편관: 'structure', 정관: 'structure', 편인: 'reflection', 정인: 'reflection' };

test('section_summary is pinned: buyers before the fourth edition keep the words they bought', () => {
  assert.ok(FIXED_JUDGEMENT_READINGS.includes('section_summary'));
  assert.ok(EDITIONED_READINGS.section_summary.includes('saju_lifetime_bundle'));
  assert.ok(readingEvidenceKeys('section_summary').includes('saju.fullReading'));
  for (const birth of births(4)) for (const mode of ['pig', 'neo']) {
    const old = render(birth, undefined, mode);
    for (const edition of [1, 2, 3]) assert.equal(render(birth, edition, mode), old, `${birth.calendarDate} ${mode} ${edition}`);
  }
});

test('the lead ten god belongs to the same engine the destiny anatomy ranks first', () => {
  let changed = 0;
  for (const birth of births(120)) {
    const lead = (edition) => /주 십성 (\S+) — 성향 상세/.exec(text(render(birth, edition)))?.[1];
    const fixed = lead(4);
    const p = pillarsOf(birth);
    const P = Object.fromEntries(['year', 'month', 'day', 'hour'].map((key) => [key[0], { g: p[key][0], j: p[key][1] }]));
    const brain = E.computeSajuBrain({ pillars: P, timeUnknown: false, power: null, jong: { isJong: false } }, E.tablesFrom(ctx));
    assert.equal(AXIS[fixed], brain.ranked[0], `${birth.calendarDate} ${birth.hour}시 ${fixed}`);
    if (lead(1) !== fixed) changed += 1;
  }
  assert.ok(changed > 20, `changed ${changed}`);
});

test('peach blossom, travel and canopy stars are listed only on the pillars the canonical twelve-star rule marks', () => {
  const RULES = { 도화살: dohwaBranch, 역마살: yeokmaBranch, 화개살: hwagaeBranch };
  const LABELS = ['년지', '월지', '일지', '시지'];
  for (const birth of births(60)) {
    const body = text(render(birth, 4));
    const branches = ['year', 'month', 'day', 'hour'].map((key) => pillarsOf(birth)[key][1]);
    for (const [name, rule] of Object.entries(RULES)) {
      const marks = [rule(branches[0]), rule(branches[2])];
      const want = branches.map((b, i) => (marks.includes(b) ? LABELS[i] : '')).filter(Boolean).join(', ');
      const shown = new RegExp(`${name}\\([^)]*\\) \\[([^\\]]+)\\]`).exec(body)?.[1] || '';
      assert.equal(shown, want, `${birth.calendarDate} ${name}`);
    }
  }
});

test('the fourth edition fixes particles after the words it fills in and never prints an English element', () => {
  const bad = /(겁재|정재|편재|쇠|나무)(이|은|을|과) |(단맛|짠맛|비견)(가|는|를|와) |(목|금)\((木|金)\)(가|는|를|와) |(wood|fire|earth|metal|water)[가-힣]|\)(으로|이|은|을|과)\((로|가|는|를|와)\)/;
  let oldBad = 0;
  for (const birth of births(30)) for (const mode of ['pig', 'neo']) {
    assert.doesNotMatch(text(render(birth, 4, mode)), bad, `${birth.calendarDate} ${mode}`);
    if (bad.test(text(render(birth, 1, mode)))) oldBad += 1;
  }
  assert.ok(oldBad > 0);
});

test('money and helper advice follow the element the report itself names as the one to supplement', () => {
  const MONEY = { wood: '동쪽 방향·초록', fire: '남쪽 방향, 붉은', earth: '노란·황금', metal: '서쪽 방향·흰색', water: '북쪽 방향·파란색' };
  const EL = { '목(木)': 'wood', '화(火)': 'fire', '토(土)': 'earth', '금(金)': 'metal', '수(水)': 'water' };
  let checked = 0;
  for (const birth of births(40)) {
    const body = text(render(birth, 4));
    const yong = /✓ 보완 후보: ([^,\s<]+)/.exec(body)?.[1];
    if (!EL[yong]) continue;
    assert.match(body, new RegExp(`오행 기반 재물 개운법 ${MONEY[EL[yong]]}`), `${birth.calendarDate} ${yong}`);
    checked += 1;
  }
  assert.ok(checked > 20, `checked ${checked}`);
});
