/** @jest-environment node */
import { buildHeukwolAnalysis, heukwolProfileBirth } from '../../worker/lib/heukwol-analysis.js';
import { buildSibylAnnual } from '../../worker/lib/sibyl-annual.js';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';
import {
  buildHeukwolV3Analysis, buildHeukwolV3EvidenceItems, buildHeukwolV3EvidencePacks, formatSajuRelationLabel, rankTopYears,
  HEUKWOL_V3_VERSION, HEUKWOL_V3_BLOCKS, HEUKWOL_V3_FORBIDDEN_USER_TERMS, HEUKWOL_V3_THRESHOLDS, HEUKWOL_V3_ALERT_LEVEL,
} from '../../worker/lib/heukwol-v3-analysis.js';
import { buildLuckNatalInteractions } from '../../worker/lib/life-book-ai-saju.js';

const now = new Date('2026-11-06T00:00:00Z');
const solar = (year, month, day, hour, minute) => ({ year, month, day, hour, minute, timeUnknown: false, calType: 'solar' });
// 고객 사례 근사: 같은 辛巳 일주·명궁 무곡천부만 맞춘 가상 출생(실제 고객 정보 아님).
const PROFILES = {
  customerLike: heukwolProfileBirth({ gender: 'F', birth: solar(1985, 6, 11, 11, 30) }),
  newYork: heukwolProfileBirth({ gender: 'F', birth: solar(1990, 7, 15, 23, 45), location: { label: 'New York', tz: 'America/New_York', lng: -74.006, lat: 40.7128 } }),
  male1984: heukwolProfileBirth({ gender: 'M', birth: solar(1984, 2, 3, 4, 10) }),
};
const results = Object.fromEntries(Object.entries(PROFILES).map(([k, b]) => [k, buildHeukwolV3Analysis(b, 2027, now)]));
const levelOf = (score, [a, b, c]) => (score >= c ? 3 : score >= b ? 2 : score >= a ? 1 : 0);

test('every profile carries all four blocks under the v3 version', () => {
  for (const a of Object.values(results)) {
    expect(a.version).toBe(HEUKWOL_V3_VERSION);
    expect(a.unavailable).toEqual([]);
    for (const block of HEUKWOL_V3_BLOCKS) expect(a[block]).toBeTruthy();
    expect(a.riskScan10.years.map((y) => y.year)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036]);
    expect(a.monthsV3).toHaveLength(12);
  }
});

test('customer-like profile reproduces the 辛巳 day pillar and the 무곡·천부 life palace from one engine', () => {
  const a = results.customerLike;
  expect(a.pillars.find((p) => p.label === '일주').pillar).toBe('辛巳');
  expect(a.chart.palaces.find((p) => p.name === a.chart.lifePalace).mainStars).toEqual(['무곡', '천부']);
  const b = PROFILES.customerLike;
  const engine = calculateZiweiAiChart({ birthDate: b.date, birthTime: b.time, calendarType: 'solar', gender: 'female', birthPlace: b.birthPlace }, { year: 2027 });
  expect(engine.lifePalace).toBe(a.chart.lifePalace);
  expect(engine.palaces.map((p) => [p.name, p.earthlyBranch])).toEqual(a.chart.palaces.map((p) => [p.name, p.earthlyBranch]));
});

test('ziweiDecade reports the current decade, the next transition, yearly/minor limits and named 화기 overlaps', () => {
  const zd = results.customerLike.ziweiDecade;
  const names = new Set(results.customerLike.chart.palaces.map((p) => p.name));
  expect(zd.current.ageRange[0]).toBeLessThanOrEqual(zd.age);
  expect(zd.current.ageRange[1]).toBeGreaterThanOrEqual(zd.age);
  expect(zd.next.startAge).toBe(zd.current.ageRange[1] + 1);
  expect(zd.next.startYear).toBe(zd.current.years[1] + 1);
  expect(zd.minor.palaceName).toBe(results.customerLike.chart.minorLuck.current.palaceName);
  expect(zd.current.sihua.map((s) => s.slot)).toEqual(['화록', '화권', '화과', '화기']);
  for (const l of [...zd.current.sihua, ...zd.yearly.sihua, ...zd.natalSihua]) {
    expect(names.has(l.palaceName)).toBe(true);
    const palace = results.customerLike.chart.palaces.find((p) => p.name === l.palaceName);
    expect([...palace.mainStars, ...palace.assistantStars, ...palace.maleficStars]).toContain(l.star);
  }
  expect(zd.huaJiOverlaps.length).toBeGreaterThan(0);
  for (const o of zd.huaJiOverlaps) {
    expect(['same', 'opposite']).toContain(o.relation);
    expect(o.palaceNames.every((p) => names.has(p))).toBe(true);
    expect(o.items.every((i) => i.label && i.star && i.palaceName)).toBe(true);
  }
});

test('sajuDaeun matches the 대운 the existing yearly evidence already uses', () => {
  for (const [key, a] of Object.entries(results)) {
    const sibyl = buildSibylAnnual({ ...PROFILES[key], gender: PROFILES[key].gender === 'M' ? 'male' : 'female' }, 2027);
    expect(a.sajuDaeun.current.pillar).toBe(sibyl.major.pillar);
    expect(a.sajuDaeun.next.startYear).toBe(a.sajuDaeun.current.endYear + 1);
  }
});

test('saju and ziwei grades are never summed and crossAlert needs both systems at 경계 or above', () => {
  let crossSeen = 0;
  for (const a of Object.values(results)) {
    for (const y of a.riskScan10.years) for (const d of y.domains) {
      expect(Object.keys(d).sort()).toEqual(['crossAlert', 'id', 'saju', 'title', 'ziwei']);
      expect(d.saju.level).toBe(levelOf(d.saju.score, HEUKWOL_V3_THRESHOLDS.yearSaju));
      expect(d.ziwei.level).toBe(levelOf(d.ziwei.score, HEUKWOL_V3_THRESHOLDS.yearZiwei));
      expect(d.crossAlert).toBe(d.saju.level >= HEUKWOL_V3_ALERT_LEVEL && d.ziwei.level >= HEUKWOL_V3_ALERT_LEVEL);
      crossSeen += d.crossAlert;
    }
    for (const m of a.monthsV3) for (const d of m.domains) {
      expect(d.crossAlert).toBe(d.saju.level >= HEUKWOL_V3_ALERT_LEVEL && d.ziwei.level >= HEUKWOL_V3_ALERT_LEVEL);
    }
  }
  expect(crossSeen).toBeGreaterThan(0);
  expect(JSON.stringify(results.customerLike.riskScan10)).not.toMatch(/"(total|combined|sum)Score"/);
});

test('top-3 risk years are deterministic regardless of input order', () => {
  for (const a of Object.values(results)) {
    const years = a.riskScan10.years;
    expect(rankTopYears([...years].reverse())).toEqual(a.riskScan10.top3);
    expect(rankTopYears([...years.slice(5), ...years.slice(0, 5)])).toEqual(a.riskScan10.top3);
    expect(a.riskScan10.top3.length).toBeLessThanOrEqual(3);
    const top = a.riskScan10.top3;
    for (let i = 1; i < top.length; i++) {
      const [p, q] = [top[i - 1], top[i]];
      expect(p.crossAlertCount > q.crossAlertCount || (p.crossAlertCount === q.crossAlertCount && p.alertCells >= q.alertCells)).toBe(true);
    }
  }
});

test('a 방합 with only two branches present is dropped, a fully present one is kept with its sources', () => {
  const fake = (pillar, details, opts) => {
    const real = buildLuckNatalInteractions(pillar, details, opts);
    return { ...real, directionalGroups: [...(real.directionalGroups || []), { type: '방합', label: '사오미 방합', element: 'fire', branches: ['巳', '午', '未'], pillars: ['month', 'day', 'luck'] }] };
  };
  // 고객 근사 원국 丑午巳巳 + 대운 丙戌: 未 가 없으므로 사·오·미 방합은 성립하지 않는다.
  const a = buildHeukwolV3Analysis(PROFILES.customerLike, 2027, now, { calculators: { luckInteractions: fake } });
  expect(a.sajuDaeun.current.relations.some((r) => r.kind === '방합')).toBe(false);
  expect(a.evidenceChecks.droppedRelations.map((d) => d.label)).toContain('사·오·미 방합(巳午未方合)');
  // 뉴욕 원국 午·未·巳 는 세 글자가 모두 있다.
  const kept = results.newYork.sajuDaeun.natalRelations.find((r) => r.kind === '방합');
  expect(kept.label).toBe('사·오·미 방합(巳午未方合)');
  expect(kept.sources.map((s) => s.char).sort()).toEqual(['午', '巳', '未'].sort());
  expect(kept.sources.every((s) => s.from.length > 0)).toBe(true);
});

test('형 and 해 are named apart and written with a middle dot and hanja', () => {
  expect(formatSajuRelationLabel('branchHarms', ['子', '未'])).toBe('자·미 해(子未害)');
  expect(formatSajuRelationLabel('branchPunishments', ['子', '卯'])).toBe('자·묘 형(子卯刑)');
  expect(formatSajuRelationLabel('branchBreaks', ['卯', '午'])).toBe('묘·오 파(卯午破)');
  expect(formatSajuRelationLabel('branchClashes', ['巳', '亥'])).toBe('사·해 충(巳亥沖)');
  expect(formatSajuRelationLabel('stemCombinations', ['丙', '辛'])).toBe('병·신 합(丙辛合)');
});

test('user-facing output carries no internal terms, and the old 자미해 label is rewritten', () => {
  const rawBase = JSON.stringify(buildHeukwolAnalysis(PROFILES.newYork, 2027, now));
  expect(rawBase).toContain('자미해');
  for (const a of Object.values(results)) {
    const text = JSON.stringify(a);
    for (const term of HEUKWOL_V3_FORBIDDEN_USER_TERMS) expect(text).not.toContain(term);
    const packs = JSON.stringify(buildHeukwolV3EvidencePacks(a));
    for (const term of HEUKWOL_V3_FORBIDDEN_USER_TERMS) expect(packs).not.toContain(term);
  }
  expect(JSON.stringify(results.newYork)).toContain('자·미 해(子未害)');
});

test('two lunar months inside one civil month are split into separate periods with their own grades', () => {
  for (const a of Object.values(results)) {
    const split = a.monthsV3.filter((m) => m.lunarSplit);
    expect(split.length).toBeGreaterThan(0);
    for (const m of split) {
      expect(m.lunarSplit.length).toBe(m.ziweiSegments.length);
      expect(new Set(m.lunarSplit.map((s) => s.label)).size).toBe(m.lunarSplit.length);
      for (let i = 1; i < m.lunarSplit.length; i++) expect(m.lunarSplit[i].start).toBe(m.lunarSplit[i - 1].end);
      for (const s of m.ziweiSegments) {
        expect(s.lunarPeriod.start <= s.start && s.lunarPeriod.end >= s.end).toBe(true);
      }
    }
  }
});

// 2차 실호출 결함 3(2026-12-05): 평이 칸은 경보가 아니고, 숨 돌릴 구간은 경보와 겹치지 않으면서 두 체계가 낮은 조각뿐이다.
test('each month has 0-2 main alerts (주의 이상) on distinct domains and a breather only where both systems are calm', () => {
  for (const a of Object.values(results)) for (const m of a.monthsV3) {
    expect(m.mainAlerts.length).toBeLessThanOrEqual(2);
    expect(m.mainAlerts.length === 0).toBe(m.domains.every((d) => d.saju.level === 0 && d.ziwei.level === 0));
    for (const x of m.mainAlerts) expect(x.level).toBeGreaterThanOrEqual(1);
    expect(new Set(m.mainAlerts.map((x) => x.domain)).size).toBe(m.mainAlerts.length);
    for (const x of m.mainAlerts) {
      expect(x.evidenceIds.length).toBeGreaterThan(0);
      expect(x.period.start >= m.start && x.period.end <= m.end).toBe(true);
    }
    if (!m.breather) continue;
    expect(m.breather.overlapsAlert).toBe(false);
    for (const x of m.mainAlerts) expect(m.breather.end <= x.period.start || m.breather.start >= x.period.end).toBe(true);
    const peak = Math.max(...[m.breather.sajuGrade, m.breather.ziweiGrade].map((g) => ['평이', '주의', '경계', '위험'].indexOf(g)));
    expect(peak).toBeLessThanOrEqual(m.mainAlerts.length ? 1 : 0);
  }
});

// risk-2 보정(2026-12-04): risk-1 은 골든 5인 60개월 중 위험 40·평이 0 으로 포화했다. 달 등급은 체계마다 가장 긴 조각 하나로만 매긴다.
test('month grades stay spread (risk-2): customer has a calm month, at most 3 위험 months, and alerts sit on the dominant segment', () => {
  const months = results.customerLike.monthsV3;
  const grades = months.map((m) => m.mainAlerts[0]?.grade || '평이');
  expect(grades.filter((g) => g === '평이').length).toBeGreaterThanOrEqual(1);
  expect(grades.filter((g) => g === '위험').length).toBeLessThanOrEqual(3);
  const span = (s) => Date.parse(s.end) - Date.parse(s.start);
  for (const m of months) for (const x of m.mainAlerts) {
    const segs = x.system === 'saju' ? m.sajuSegments : m.ziweiSegments;
    expect(span(segs.find((s) => s.id === x.evidenceIds[0]))).toBe(Math.max(...segs.map(span)));
  }
});

test('customer-like 2027: calm months carry no alert, and no breather sits on a 위험·경계 segment (live2 7·8·12월)', () => {
  const months = results.customerLike.monthsV3;
  expect(months.filter((m) => !m.mainAlerts.length).map((m) => m.month)).toEqual([2, 3, 4, 5, 12]);
  for (const n of [7, 8]) expect(months[n - 1].breather).toBeNull();
  expect([months[11].breather.sajuGrade, months[11].breather.ziweiGrade]).toEqual(['평이', '평이']);
});

test('a failing calculator removes only the blocks that depend on it', () => {
  const boom = () => { throw new Error('INJECTED'); };
  const sajuDown = buildHeukwolV3Analysis(PROFILES.customerLike, 2027, now, { calculators: { luckInteractions: boom } });
  expect(sajuDown.unavailable.map((u) => u.block).sort()).toEqual(['riskScan10', 'sajuDaeun']);
  expect(sajuDown.unavailable.every((u) => u.reason === 'INJECTED')).toBe(true);
  expect(sajuDown.ziweiDecade).toEqual(results.customerLike.ziweiDecade);
  expect(sajuDown.monthsV3).toEqual(results.customerLike.monthsV3);
  const ziweiDown = buildHeukwolV3Analysis(PROFILES.customerLike, 2027, now, { calculators: { sihuaLandings: boom } });
  expect(ziweiDown.unavailable.map((u) => u.block).sort()).toEqual(['monthsV3', 'riskScan10', 'ziweiDecade']);
  expect(ziweiDown.sajuDaeun).toEqual(results.customerLike.sajuDaeun);
  const items = buildHeukwolV3EvidenceItems(ziweiDown);
  expect(items.some((i) => i.id.startsWith('ziwei-decade'))).toBe(false);
  expect(items.some((i) => i.id === 'saju-daeun-current')).toBe(true);
});

test('same input gives the same analysis and the same deterministic evidence ids', () => {
  const again = buildHeukwolV3Analysis(PROFILES.customerLike, 2027, now);
  expect(again).toEqual(results.customerLike);
  const ids = buildHeukwolV3EvidenceItems(results.customerLike).map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(buildHeukwolV3EvidenceItems(again).map((i) => i.id)).toEqual(ids);
  for (const item of buildHeukwolV3EvidenceItems(again)) expect(Object.keys(item).sort()).toEqual(['facts', 'id', 'kind', 'label']);
  const packs = buildHeukwolV3EvidencePacks(again).packs;
  for (const key of ['verdict', 'natal', 'daeun', 'decade', 'riskMap', 'overview', 'question', 'plan', 'domain:money', 'domain:health', 'month:1', 'month:12']) {
    expect(packs[key].length).toBeGreaterThan(0);
  }
});

test('the birth-time and gender gate still applies', () => {
  const noTime = heukwolProfileBirth({ gender: 'F', birth: { ...solar(1985, 6, 11, 0, 0), timeUnknown: true } });
  expect(() => buildHeukwolV3Analysis(noTime, 2027, now)).toThrow('HEUKWOL_BIRTH_TIME_REQUIRED');
  expect(() => buildHeukwolV3Analysis({ ...PROFILES.customerLike, gender: '' }, 2027, now)).toThrow('HEUKWOL_BIRTH_TIME_REQUIRED');
});

// 2026-12-24: 월 경보는 등급을 올린 계산 사실(까닭)을 함께 들고, 월 근거 묶음은 그 달의 까닭 항목을 맨 앞에 둔다.
test('month alerts carry the computed causes that raised them, with cues the text can be checked against', () => {
  for (const a of Object.values(results)) {
    const alerts = a.monthsV3.flatMap((m) => m.mainAlerts || []);
    expect(alerts.length).toBeGreaterThan(0);
    for (const alert of alerts) {
      expect(alert.causes.length).toBeGreaterThan(0);
      for (const c of alert.causes) {
        expect(typeof c.text).toBe('string');
        for (const g of c.cueGroups || []) expect(g.every((x) => typeof x === 'string' && x.length > 0)).toBe(true);
      }
    }
    // 두 체계 모두 까닭을 낸다: 사주 관계(충·형·해) 또는 자미두수 화기 낙궁.
    expect(alerts.some((x) => x.causes.some((c) => /충|형|해/u.test(c.text)))).toBe(true);
    expect(alerts.some((x) => x.causes.some((c) => /화기/u.test(c.text)))).toBe(true);
  }
});

test('each month gets a why item listing its month pillar against natal, year and decade, ahead of the month segments', () => {
  const a = results.customerLike;
  const items = buildHeukwolV3EvidenceItems(a);
  const { packs } = buildHeukwolV3EvidencePacks(a);
  for (const m of a.monthsV3) {
    const why = items.find((i) => i.id === `month-${m.month}-why`);
    expect(why).toMatchObject({ kind: 'month-why', label: `${m.month}월 운이 움직이는 까닭` });
    for (const f of why.facts.절입구간별월운) expect(f).toEqual(expect.objectContaining({ 월운: expect.any(String), 세운: expect.any(String), 판정: expect.any(String) }));
    const pack = packs[`month:${m.month}`].map((i) => i.id);
    expect(pack[0]).toBe(why.id);
    expect(pack.indexOf('saju-daeun-current')).toBeGreaterThan(pack.findIndex((id) => id.startsWith(`month-${m.month}-`) && id !== why.id));
  }
});

test('analyses saved before the why item keep their old month packs', () => {
  const a = structuredClone(results.customerLike);
  for (const m of a.monthsV3) { delete m.why; for (const x of m.mainAlerts || []) delete x.causes; }
  const items = buildHeukwolV3EvidenceItems(a);
  expect(items.some((i) => i.kind === 'month-why')).toBe(false);
  expect(buildHeukwolV3EvidencePacks(a).packs['month:1'].map((i) => i.id)).not.toContain('saju-daeun-current');
});
