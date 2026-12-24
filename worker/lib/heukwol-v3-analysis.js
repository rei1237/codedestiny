// 흑월 v3 분석 엔진. v1·v2 분석(heukwol-analysis.js)의 결과를 그대로 받아 대한·대운·10년 위험 스캔·
// 월별 경보를 덧붙인다. 🔴 새 역법·천문 계산을 하지 않는다 — 명반은 calculateZiweiConsumerChart(엔진은
// calculateZiweiAiChart), 사화 착지는 lib/ziwei-derived-facts.js, 소한은 lib/ziwei-minor-limit.js, 대운·합충형파해는
// life-book-ai-saju.js, 판정은 saju-luck-judgement.js 정본을 읽는다.
// 위험 공식(점수·등급·교차 경보·상위 3개 연도 정렬)은 docs/context/heukwol-v3-risk-formula.md 에 적는다.
// 🔴 사주 점수와 자미두수 점수는 어디서도 더하지 않는다. 두 체계가 같은 영역에서 함께 경계 이상일 때만 crossAlert.
import { buildHeukwolAnalysis } from './heukwol-analysis.js';
import { calculateLifeBookAiSaju, buildLuckNatalInteractions, tenGodFor } from './life-book-ai-saju.js';
import { sibylEvidencePriority, SIBYL_DOMAIN_RULES } from './sibyl-annual.js';
import { luckDynamicsFor, buildLuckJudgement } from './saju-luck-judgement.js';
import { buildNeoBasisPayload } from './neo-operation-room-basis.js';
import { sihuaLandings, yearStemIndex, yearBranchIndex } from '../../lib/ziwei-derived-facts.js';
import { buildMinorLimitEntries, resolveSexagenaryBaseYear } from '../../lib/ziwei-minor-limit.js';
import { sexagenaryYearIndexes, STEM_HANJA, BRANCH_HANJA } from '../../lib/korean-calendar/index.js';
import { analyzeNatalCore, gyeokgukView } from '../../lib/saju/natal-core/index.mjs';
import { buildSajuTemperamentProfile } from './saju-temperament.js';

export const HEUKWOL_V3_VERSION = 'heukwol-v3';
export const HEUKWOL_V3_RISK_FORMULA_VERSION = 'heukwol-v3-risk-3';
export const HEUKWOL_V3_SCAN_YEARS = 10;
export const HEUKWOL_V3_BLOCKS = Object.freeze(['ziweiDecade', 'sajuDaeun', 'riskScan10', 'monthsV3']);
export const HEUKWOL_V3_GRADES = Object.freeze(['평이', '주의', '경계', '위험']);
/** crossAlert 와 상위 연도 자격의 문턱: 경계(2) 이상. */
export const HEUKWOL_V3_ALERT_LEVEL = 2;
/** 사용자에게 보이는 문구에 남으면 안 되는 내부 용어·옛 표기. */
export const HEUKWOL_V3_FORBIDDEN_USER_TERMS = Object.freeze(['시빌라', 'annual-v1', '점검 우선순위', '자미해']);

export const HEUKWOL_V3_LIMITATION = '사주와 자미두수는 서로 다른 체계라 각자 따로 등급을 매기고, 두 체계가 같은 시기·같은 영역을 함께 가리킬 때만 교차 경보로 표시합니다. 등급은 미리 살펴볼 순서를 정하는 전통 해석 지표이며 사고나 손실이 일어날 확률이 아닙니다.';
export const HEUKWOL_V3_METHOD = '사주: 타고난 네 기둥과 대운·세운·월운 사이의 합·충·형·파·해와 십성을 봅니다. 자미두수: 명반의 별 위치와 대한·소한·유년·유월 사화가 내려앉는 궁을 봅니다. 두 체계의 수치는 합치지 않습니다.';

const STEM_CN = '甲乙丙丁戊己庚辛壬癸', STEM_KO = '갑을병정무기경신임계';
const BRANCH_CN = '子丑寅卯辰巳午未申酉戌亥', BRANCH_KO = '자축인묘진사오미신유술해';
const PILLAR_KEYS = ['year', 'month', 'day', 'hour'];
const PILLAR_LABEL = { year: '년주', month: '월주', day: '일주', hour: '시주', luck: '운' };
const LABEL_KEY = { 년주: 'year', 연주: 'year', 월주: 'month', 일주: 'day', 시주: 'hour' };

const HEALTH_RULE = Object.freeze({ id: 'health', title: '건강·안전', gods: ['편관', '상관'], pillars: ['day', 'month'] });
export const HEUKWOL_V3_DOMAINS = Object.freeze([...SIBYL_DOMAIN_RULES, HEALTH_RULE]);
export const HEUKWOL_V3_DOMAIN_PALACES = Object.freeze({
  money: ['재백궁', '전택궁'], love: ['부부궁'], relationships: ['형제궁', '노복궁'], work: ['관록궁', '천이궁'], health: ['질액궁', '천이궁'],
});

// 관계 종류. 형·충·파·해·합을 한 이름으로 뭉치지 않는다.
const RELATION_KINDS = Object.freeze({
  stemCombinations: { code: 'combine', kind: '합', hanja: '合', scope: '천간', tone: 'support' },
  stemClashes: { code: 'clash', kind: '충', hanja: '沖', scope: '천간', tone: 'tension' },
  branchCombinations: { code: 'combine', kind: '합', hanja: '合', scope: '지지', tone: 'support' },
  branchClashes: { code: 'clash', kind: '충', hanja: '沖', scope: '지지', tone: 'tension' },
  branchHarms: { code: 'harm', kind: '해', hanja: '害', scope: '지지', tone: 'tension' },
  branchBreaks: { code: 'break', kind: '파', hanja: '破', scope: '지지', tone: 'tension' },
  branchPunishments: { code: 'punish', kind: '형', hanja: '刑', scope: '지지', tone: 'tension' },
  threeHarmony: { code: 'triad', kind: '삼합', hanja: '三合', scope: '지지', tone: 'support' },
  directionalGroups: { code: 'direction', kind: '방합', hanja: '方合', scope: '지지', tone: 'support' },
});
const INTERACTION_TYPE_KEY = { 천간합: 'stemCombinations', 천간충: 'stemClashes', 지지육합: 'branchCombinations', 지지충: 'branchClashes',
  지지해: 'branchHarms', 지지파: 'branchBreaks', 지지형: 'branchPunishments', 삼합: 'threeHarmony', 방합: 'directionalGroups' };
const GROUP_KEYS = new Set(['branchPunishments', 'threeHarmony', 'directionalGroups']);

const DEFAULT_CALCULATORS = Object.freeze({
  lifeBookSaju: calculateLifeBookAiSaju,
  luckInteractions: buildLuckNatalInteractions,
  sihuaLandings,
  minorLimit: buildMinorLimitEntries,
  luckDynamics: luckDynamicsFor,
});

const koOf = (ch) => {
  const s = STEM_CN.indexOf(ch);
  if (s >= 0) return STEM_KO[s];
  const b = BRANCH_CN.indexOf(ch);
  return b >= 0 ? BRANCH_KO[b] : ch;
};
export const heukwolV3Grade = (level) => HEUKWOL_V3_GRADES[Math.max(0, Math.min(3, level))];
const pad = (n) => String(n).padStart(2, '0');
const toMs = (label) => {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(String(label || ''));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN;
};
const levelOf = (score, [a, b, c]) => (score >= c ? 3 : score >= b ? 2 : score >= a ? 1 : 0);

/** 관계 하나의 사용자용 이름. 해는 "자·미 해(子未害)" 처럼 글자마다 가운뎃점을 두고 한자를 붙인다. */
export function formatSajuRelationLabel(key, chars) {
  const k = RELATION_KINDS[key];
  if (!k || !chars?.length) return '';
  return `${chars.map(koOf).join('·')} ${k.kind}(${chars.join('')}${k.hanja})`;
}

function relationChars(key, item) {
  if (!GROUP_KEYS.has(key)) return Array.isArray(item.values) ? [...item.values] : [];
  const branches = Array.isArray(item.branches) ? item.branches : [];
  // 같은 글자 둘의 자형(辰辰 등)은 두 글자로 적는다.
  return branches.length === 1 ? [branches[0], branches[0]] : [...branches];
}

/**
 * 계산기가 낸 관계 목록을 사용자용 이름·종류로 옮기고, 그 글자가 실제로 기둥에 있는지 확인한다.
 * 방합·삼합·형 묶음은 원국(+해당 운) 지지에 묶음 글자가 전부 있을 때만 남긴다(B0#5).
 * @returns {{relations: object[], dropped: object[]}}
 */
function formatRelations(interactions, pool, { prefix, luckPillar = '' } = {}) {
  const relations = [], dropped = [];
  for (const key of Object.keys(RELATION_KINDS)) {
    for (const item of interactions?.[key] || []) {
      const chars = relationChars(key, item);
      const scope = RELATION_KINDS[key].scope;
      const available = new Set(pool.filter((p) => p.scope === scope).map((p) => p.char));
      const natalKeys = (item.pillars || []).filter((p) => p !== 'luck');
      const ok = chars.length >= 2 && chars.every((c) => available.has(c))
        && (!luckPillar || (item.pillars || []).includes('luck'));
      const label = formatSajuRelationLabel(key, chars);
      if (!ok) { dropped.push({ prefix, key, label }); continue; }
      const sources = [...new Set(chars)].map((c) => ({ char: c,
        from: pool.filter((p) => p.scope === scope && p.char === c).map((p) => p.label) }));
      relations.push({
        id: `${prefix}-${RELATION_KINDS[key].code}-${chars.join('')}-${natalKeys.join('')}`,
        kind: RELATION_KINDS[key].kind, scope, tone: RELATION_KINDS[key].tone, label, chars,
        withPillars: natalKeys.map((k) => PILLAR_LABEL[k] || k), sources,
        ...(item.element ? { element: item.element } : {}),
      });
    }
  }
  const seen = new Set();
  return { relations: relations.filter((r) => (seen.has(r.id) ? false : seen.add(r.id))), dropped };
}

function pillarPool(natalPillars, luckPillar = '', luckLabel = '') {
  const pool = [];
  for (const key of PILLAR_KEYS) {
    const p = natalPillars[key];
    if (!p) continue;
    pool.push({ scope: '천간', char: p[0], label: PILLAR_LABEL[key] }, { scope: '지지', char: p[1], label: PILLAR_LABEL[key] });
  }
  if (luckPillar) pool.push({ scope: '천간', char: luckPillar[0], label: luckLabel }, { scope: '지지', char: luckPillar[1], label: luckLabel });
  return pool;
}

const TENSION_KEYS = ['stemClashes', 'branchClashes', 'branchHarms', 'branchBreaks', 'branchPunishments'];

// v1·v2 분석의 원자료 라벨(예: '자미해')을 v3 표기로 바꾼다. 원본 객체는 건드리지 않는다.
function relabelInteractionItem(item) {
  const key = INTERACTION_TYPE_KEY[item?.type];
  if (!key) return item;
  const label = formatSajuRelationLabel(key, relationChars(key, item));
  return label ? { ...item, label } : item;
}
function relabelDeep(value) {
  if (Array.isArray(value)) return value.map(relabelDeep);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = relabelDeep(v);
  return INTERACTION_TYPE_KEY[out.type] && typeof out.label === 'string' ? relabelInteractionItem(out) : out;
}

function normalizeBirth(birth) {
  const gender = String(birth?.gender || '').toLowerCase();
  return { ...birth, gender: ['m', 'male', '남', '남성'].includes(gender) ? 'male' : ['f', 'female', '여', '여성'].includes(gender) ? 'female' : '' };
}

/* ---------------- 자미두수 문맥 ---------------- */

function createZiweiContext(base, birth, calc) {
  const chart = base.chart;
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const yStem = STEM_KO.indexOf(chart?.lunar?.yearStem), yBranch = BRANCH_KO.indexOf(chart?.lunar?.yearBranch);
  if (palaces.length !== 12 || yStem < 0 || yBranch < 0 || !Array.isArray(chart.majorLuck)) throw new Error('HEUKWOL_V3_ZIWEI_CHART_INCOMPLETE');
  const byName = new Map(palaces.map((p) => [p.name, p]));
  const byBranch = new Map(palaces.map((p) => [p.branchIndex, p]));
  const starRows = palaces.map((p) => ({ name: p.name, stars: [...(p.mainStars || []), ...(p.assistantStars || []), ...(p.maleficStars || [])] }));
  const solarBirthYear = Number(String(birth.date).slice(0, 4));
  const baseYear = resolveSexagenaryBaseYear(solarBirthYear, yStem, yBranch);
  const minor = calc.minorLimit({ yearStemIndex: yStem, yearBranchIndex: yBranch, solarBirthYear, isMale: birth.gender === 'male' });
  const palaceName = (name) => { if (!byName.has(name)) throw new Error('HEUKWOL_V3_UNKNOWN_PALACE'); return name; };
  const opposite = (name) => byBranch.get((byName.get(palaceName(name)).branchIndex + 6) % 12).name;
  // 별-궁 쌍은 언제나 명반에서 조회한다(사화표만으로 궁을 짐작하지 않는다).
  const land = (stemIdx) => calc.sihuaLandings(stemIdx, starRows).map((l) => ({ slot: l.slot, star: l.star, palaceName: palaceName(l.palaceName) }));
  const decades = chart.majorLuck.filter((d) => Number.isFinite(d.startAge)).sort((a, b) => a.startAge - b.startAge).map((d) => ({
    palaceName: palaceName(d.palaceName), branch: d.earthlyBranch, stem: d.stem, startAge: d.startAge, endAge: d.endAge,
    startYear: baseYear + d.startAge - 1, endYear: baseYear + d.endAge - 1, direction: d.direction,
    mainStars: [...(byName.get(d.palaceName)?.mainStars || [])], sihua: land(STEM_KO.indexOf(d.stem)),
  }));
  const natalSihua = land(yStem);
  const huaJiOf = (landings) => landings.find((l) => l.slot === '화기') || null;

  function yearFacts(year) {
    const age = year - baseYear + 1;
    const idx = decades.findIndex((d) => age >= d.startAge && age <= d.endAge);
    const decade = idx >= 0 ? decades[idx] : null;
    const next = idx >= 0 ? decades[idx + 1] || null : decades.find((d) => d.startAge > age) || null;
    const yearlyPalace = palaces.find((p) => p.earthlyBranch === BRANCH_KO[yearBranchIndex(year)]);
    const yearlySihua = land(yearStemIndex(year));
    const minorEntry = minor.find((e) => e.year === year) || null;
    const minorPalace = minorEntry ? byBranch.get(minorEntry.palaceBranchIndex)?.name || null : null;
    const huaJi = [
      { layer: 'natal', label: '생년 화기', ...huaJiOf(natalSihua) },
      ...(decade ? [{ layer: 'decade', label: '대한 화기', ...huaJiOf(decade.sihua) }] : []),
      { layer: 'yearly', label: `${year}년 한 해 화기`, ...huaJiOf(yearlySihua) },
    ].filter((h) => h.palaceName);
    return { year, age, decade, next, yearlyPalace: yearlyPalace ? palaceName(yearlyPalace.name) : null, yearlySihua,
      minor: minorEntry ? { age: minorEntry.age, palaceName: minorPalace } : null, huaJi, overlaps: huaJiOverlaps(huaJi) };
  }

  function huaJiOverlaps(list, others = null) {
    const out = [];
    const pairs = [];
    if (others) for (const a of list) for (const b of others) pairs.push([b, a]);
    else for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pairs.push([list[i], list[j]]);
    for (const [a, b] of pairs) {
      const relation = a.palaceName === b.palaceName ? 'same' : opposite(a.palaceName) === b.palaceName ? 'opposite' : '';
      if (!relation) continue;
      out.push({ relation, relationLabel: relation === 'same' ? '같은 궁' : '대궁(마주 보는 궁)',
        layers: [a.layer, b.layer], items: [a, b].map(({ layer, label, star, palaceName: p, period }) => ({ layer, label, star, palaceName: p, ...(period ? { period } : {}) })),
        palaceNames: [...new Set([a.palaceName, b.palaceName])] });
    }
    return out;
  }

  // 유월(음력 달) 화기: v1·v2 분석이 이미 계산한 구간별 사화를 다시 쓴다. 양력 달 경계로 잘린 조각을 음력 달 하나로 다시 잇는다.
  const lunarMonths = [];
  for (const m of base.months || []) for (const seg of m.ziwei || []) {
    const hit = lunarMonths.find((x) => x.key === seg.key);
    if (hit) { if (seg.start < hit.start) hit.start = seg.start; if (seg.end > hit.end) hit.end = seg.end; continue; }
    const mark = (seg.marks || []).find((k) => k.type === 'huaJi');
    lunarMonths.push({ key: seg.key, lunarYear: seg.lunarYear, lunarMonth: seg.lunarMonth, leap: seg.leap, start: seg.start, end: seg.end,
      huaJi: mark?.palaces?.[0] ? { star: mark.star, palaceName: palaceName(mark.palaces[0]) } : null });
  }

  return { chart, palaces, byName, opposite, palaceName, decades, natalSihua, baseYear, minor, yearFacts, huaJiOverlaps, lunarMonths, year: base.year };
}

// 한 해 분석에 음력 11·12월이 두 번(전년·당년) 나오므로 다른 음력 해는 해를 붙인다.
function lunarLabel(seg, year) {
  const prefix = Number.isFinite(seg.lunarYear) && seg.lunarYear !== year ? `${seg.lunarYear}년 ` : '';
  return `${prefix}음력 ${seg.lunarMonth}월${seg.leap ? '(윤달)' : ''}`;
}

function buildZiweiDecadeBlock(zc, year) {
  const f = zc.yearFacts(year);
  const target = zc.chart.minorLuck?.current;
  // 명반이 이미 낸 대상 연도 소한과 다르면 근거가 두 벌이 된다 — 블록을 내지 않는다.
  if (target && f.minor && (target.palaceName !== f.minor.palaceName || target.age !== f.minor.age)) throw new Error('HEUKWOL_V3_MINOR_LIMIT_MISMATCH');
  const yearLayers = f.huaJi;
  const monthly = zc.lunarMonths.filter((s) => s.huaJi).map((s) => ({ layer: `month-${s.key}`, label: `${lunarLabel(s, year)} 화기`,
    star: s.huaJi.star, palaceName: s.huaJi.palaceName, period: { start: s.start, end: s.end } }));
  const decade = f.decade && { palaceName: f.decade.palaceName, branch: f.decade.branch, stem: f.decade.stem,
    ageRange: [f.decade.startAge, f.decade.endAge], years: [f.decade.startYear, f.decade.endYear], direction: f.decade.direction,
    mainStars: f.decade.mainStars, sihua: f.decade.sihua };
  return {
    year, age: f.age, ageBasis: '세는 나이',
    current: decade || null,
    next: f.next ? { palaceName: f.next.palaceName, startAge: f.next.startAge, startYear: f.next.startYear, mainStars: f.next.mainStars, sihua: f.next.sihua } : null,
    yearly: { year, palaceName: f.yearlyPalace, sihua: f.yearlySihua },
    minor: f.minor ? { year, ...f.minor } : null,
    natalSihua: zc.natalSihua,
    huaJi: [...yearLayers, ...monthly],
    huaJiOverlaps: [...f.overlaps, ...zc.huaJiOverlaps(monthly, yearLayers)],
  };
}

/* ---------------- 사주 문맥 ---------------- */

function createSajuContext(base, birth, year, calc) {
  const saju = calc.lifeBookSaju({ birthDate: birth.date, birthTime: birth.time, birthTimeUnknown: false, calendarType: 'solar',
    gender: birth.gender, birthPlace: birth.birthPlace }, { year });
  const major = saju?.majorLuck;
  if (!major?.available || !Array.isArray(major.cycles) || !major.cycles.length) throw new Error('HEUKWOL_V3_DAEUN_UNAVAILABLE');
  const natalPillars = { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar, hour: saju.hourPillar || '' };
  // v1·v2 분석의 원국과 같아야 한다(같은 코어). 다르면 근거가 두 벌이다.
  for (const p of base.pillars || []) {
    const key = LABEL_KEY[p.label];
    if (key && natalPillars[key] && p.pillar !== natalPillars[key]) throw new Error('HEUKWOL_V3_NATAL_MISMATCH');
  }
  const cycleFor = (y) => major.cycles.find((c) => y >= c.startYear && y <= c.endYear) || null;
  const evidence = (pillar, label) => {
    const interactions = calc.luckInteractions(pillar, saju.pillarDetails, { includeGroups: true });
    return { pillar, label, tenGod: tenGodFor(saju.dayMaster, pillar[0]), interactions,
      tensions: TENSION_KEYS.flatMap((k) => interactions?.[k] || []) };
  };
  const yearPillar = (y) => { const i = sexagenaryYearIndexes(y); return `${STEM_HANJA[i.stemIndex]}${BRANCH_HANJA[i.branchIndex]}`; };
  return { saju, major, natalPillars, cycleFor, evidence, yearPillar };
}

function buildSajuDaeunBlock(sc, base, year) {
  const current = sc.cycleFor(year);
  if (!current?.pillar) throw new Error('HEUKWOL_V3_DAEUN_UNAVAILABLE');
  // 흑월 v1·v2(연간 근거)의 대운과 같은 기둥이어야 한다.
  const baseMajor = (base.months || []).flatMap((m) => m.saju || []).find((s) => String(s.id).startsWith(`saju-${year}-`))?.major?.pillar;
  if (baseMajor && baseMajor !== current.pillar) throw new Error('HEUKWOL_V3_DAEUN_MISMATCH');
  const ev = sc.evidence(current.pillar, '대운');
  const { relations, dropped } = formatRelations(ev.interactions, pillarPool(sc.natalPillars, current.pillar, '대운'), { prefix: `saju-daeun-${current.pillar}`, luckPillar: current.pillar });
  const natal = formatRelations(sc.saju.natalInteractions, pillarPool(sc.natalPillars), { prefix: 'saju-natal' });
  const next = sc.major.cycles.find((c) => c.startYear > current.endYear) || null;
  return {
    block: {
      direction: sc.major.direction, ageBasis: '세는 나이',
      current: { pillar: current.pillar, startYear: current.startYear, endYear: current.endYear, startAge: current.startAge, endAge: current.endAge,
        stemTenGod: current.stemTenGod, branchTenGod: current.hiddenStems?.[0]?.tenGod || '', relations,
        judgement: base.luckJudgement?.daeun || buildLuckJudgement(sc.natalPillars, { daeun: current.pillar, label: '대운' }) },
      next: next ? { pillar: next.pillar, startYear: next.startYear, startAge: next.startAge, stemTenGod: next.stemTenGod } : null,
      natalRelations: natal.relations,
    },
    dropped: [...dropped, ...natal.dropped],
  };
}

/* ---------------- 10년 위험 스캔 ---------------- */

// 점수 → 등급 문턱. 바꾸면 docs/context/heukwol-v3-risk-formula.md 와 HEUKWOL_V3_RISK_FORMULA_VERSION 을 함께 바꾼다.
export const HEUKWOL_V3_THRESHOLDS = Object.freeze({
  yearSaju: [3, 6, 9], yearZiwei: [1, 3, 5], monthSaju: [5, 6, 7], monthZiwei: [2, 3, 4],
});

function ziweiDomainScore(zc, palacesInDomain, layers, overlaps, extraPalaces = []) {
  const P = new Set(palacesInDomain), O = new Set(palacesInDomain.map(zc.opposite));
  let score = 0; const reasons = [], causes = [];
  // causes: 점수를 올린 사실 그대로 + 본문에서 그 사실을 말했는지 볼 단서. 월 경보의 '왜'가 된다(2026-12-24). reasons 문구는 예전과 같다.
  const why = (text, cue) => { reasons.push(text); causes.push({ text, cueGroups: [cue.filter(Boolean)].filter((g) => g.length) }); };
  for (const h of layers) {
    if (h.layer === 'natal') continue; // 생년 화기는 겹침으로 활성될 때만 센다.
    if (P.has(h.palaceName)) { score += 2; why(`${h.label} ${h.star}·${h.palaceName}`, [h.star, h.palaceName]); } else if (O.has(h.palaceName)) { score += 1; why(`${h.label} ${h.star}·${h.palaceName}(대궁)`, [h.star, h.palaceName]); }
  }
  const hitOverlaps = overlaps.filter((o) => o.palaceNames.some((p) => P.has(p) || O.has(p))).slice(0, 2);
  score += hitOverlaps.length;
  for (const o of hitOverlaps) why(`${o.items.map((i) => i.label).join('·')} ${o.relationLabel}`, [o.palaceNames[0], '화기']);
  for (const p of extraPalaces) {
    if (p && P.has(p) && layers.some((h) => h.palaceName === p)) { score += 1; why(`${p}에 화기가 든 해의 자리`, [p, '화기']); break; }
  }
  return { score, reasons, causes };
}

// 운 판정 보정(risk-3): '조심' +1, '좋은 흐름' −1(0 아래로 내리지 않음). 좋은 해·달에도 충·형 근거는 남지만 한 단계 덜 무겁게 본다.
function verdictAdjust(verdict) { return verdict === 'caution' ? 1 : verdict === 'good' ? -1 : 0; }
function sajuDomainScore(evidences, domain, verdict) {
  return Math.max(0, evidences.reduce((s, e) => s + sibylEvidencePriority(e, domain), 0) + verdictAdjust(verdict));
}
// 월 경보의 까닭(2026-12-24): 점수 식(sibylEvidencePriority + verdictAdjust)이 센 사실을 같은 순서로 되살린다. 식은 바꾸지 않는다.
// 관계 이름: "월운 寅·원국 월주 巳의 인·사 해(寅巳害)". 단서는 관계 이름·한자 이름·두 글자+관계 글자 중 하나.
const natalKeysOf = (t) => (t.pillars || []).filter((p) => p !== 'luck');
function sajuRelationCause(rawItem, luckName) {
  const t = relabelInteractionItem(rawItem);
  const sides = (t.pillarLabels || []).map((p, i) => `${p === '운' ? luckName : `원국 ${p}`}${t.values?.[i] ? ` ${t.values[i]}` : ''}`);
  const label = String(t.label || t.type || '').trim();
  const hanja = label.match(/\(([^)]+)\)/u)?.[1];
  const plain = label.replace(/\([^)]*\)/gu, '').trim();
  const kind = String(t.type || '').slice(-1);
  return { text: `${sides.join('·')}의 ${label}`, cueGroups: [[plain], [hanja], [t.values?.length && kind ? `${t.values.join('')}${kind}` : '']].filter((g) => g[0]) };
}
function sajuAlertCauses(raw, domain, verdictCode) {
  const tensions = raw?.tensions || [];
  const own = tensions.filter((t) => t.pillars?.some((p) => domain.pillars.includes(p)));
  return [...own, ...tensions.filter((t) => !own.includes(t))].map((t) => sajuRelationCause(t, '월운'))
    .concat(domain.gods.includes(raw?.tenGod) ? [{ text: `${domain.title}에 닿는 월운 십성 ${raw.tenGod}`, cueGroups: [] }] : [])
    .concat(verdictCode === 'caution' ? [{ text: `월 판정 '${raw?.luckJudgement?.verdict || '조심할 흐름'}'`, cueGroups: [] }] : []);
}
// 절입 구간별 월운이 원국·세운·대운과 맺는 관계와 판정 이유. 월 장의 '왜' 근거(month-N-why)가 된다.
function monthFlowFacts(s) {
  const raw = s.raw || {}, mine = raw.tensions || [];
  const touched = new Set(mine.flatMap(natalKeysOf));
  const shared = (p, name) => (p?.tensions || []).filter((t) => natalKeysOf(t).some((k) => touched.has(k))).map((t) => sajuRelationCause(t, name).text);
  const withTenGod = (p) => `${p.pillar}${p.tenGod ? `(${p.tenGod})` : ''}`;
  const sa = shared(raw.annual, '세운'), sm = shared(raw.major, '대운'), reasons = (raw.luckJudgement?.reasons || []).filter((r) => typeof r === 'string');
  return { start: s.start, end: s.end, 월운: withTenGod(s),
    원국과부딪힘: mine.length ? mine.map((t) => sajuRelationCause(t, '월운').text) : '원국과 부딪히는 충·형·파·해 없음',
    ...((raw.supports || []).length ? { 원국과받쳐줌: raw.supports.map((t) => sajuRelationCause(t, '월운').text) } : {}),
    ...(raw.annual?.pillar ? { 세운: withTenGod(raw.annual) } : {}), ...(sa.length ? { 세운도건드리는같은기둥: sa } : {}),
    ...(raw.major?.pillar ? { 대운: withTenGod(raw.major) } : {}), ...(sm.length ? { 대운도건드리는같은기둥: sm } : {}),
    ...(raw.luckJudgement?.verdict ? { 판정: raw.luckJudgement.verdict } : {}), ...(reasons.length ? { 판정이유: reasons.slice(0, 3) } : {}) };
}

function buildRiskScanBlock(zc, sc, year) {
  const years = [];
  for (let y = year; y < year + HEUKWOL_V3_SCAN_YEARS; y++) {
    const zf = zc.yearFacts(y);
    const cycle = sc.cycleFor(y);
    const annual = sc.evidence(sc.yearPillar(y), `${y}년 세운`);
    const daeun = cycle?.pillar ? sc.evidence(cycle.pillar, '대운') : null;
    const verdict = sc.luckDynamics(sc.natalPillars, { daeun: cycle?.pillar || null, seun: annual.pillar });
    const verdictCode = verdict?.status === 'ok' ? verdict.verdict : null;
    const sajuIds = [`saju-year-${y}`, ...(daeun ? [`saju-daeun-cycle-${cycle.pillar}`] : [])];
    const domains = HEUKWOL_V3_DOMAINS.map((d) => {
      const sScore = sajuDomainScore([annual, ...(daeun ? [daeun] : [])], d, verdictCode);
      const z = ziweiDomainScore(zc, HEUKWOL_V3_DOMAIN_PALACES[d.id], zf.huaJi, zf.overlaps, [zf.minor?.palaceName, zf.yearlyPalace]);
      const sl = levelOf(sScore, HEUKWOL_V3_THRESHOLDS.yearSaju), zl = levelOf(z.score, HEUKWOL_V3_THRESHOLDS.yearZiwei);
      return { id: d.id, title: d.title,
        saju: { score: sScore, level: sl, grade: heukwolV3Grade(sl), evidenceIds: sajuIds },
        ziwei: { score: z.score, level: zl, grade: heukwolV3Grade(zl), reasons: z.reasons, evidenceIds: [`ziwei-year-${y}`] },
        crossAlert: sl >= HEUKWOL_V3_ALERT_LEVEL && zl >= HEUKWOL_V3_ALERT_LEVEL };
    });
    years.push({ year: y, age: zf.age, annualPillar: annual.pillar, annualTenGod: annual.tenGod, daeunPillar: cycle?.pillar || null,
      sajuVerdict: verdict?.status === 'ok' ? verdict.verdict : null,
      decadePalace: zf.decade?.palaceName || null, yearlyPalace: zf.yearlyPalace, minorPalace: zf.minor?.palaceName || null,
      huaJi: zf.huaJi.map(({ layer, label, star, palaceName }) => ({ layer, label, star, palaceName })),
      domains, crossAlertCount: domains.filter((d) => d.crossAlert).length });
  }
  return { formulaVersion: HEUKWOL_V3_RISK_FORMULA_VERSION, fromYear: year, toYear: years.at(-1)?.year ?? year, years, top3: rankTopYears(years) };
}

/** 상위 3개 위험 연도. 교차 경보 수 → 경계 이상 칸 수 → 가장 높은 단일 등급 → 이른 연도. 점수를 더하지 않는다. */
export function rankTopYears(years) {
  const keyed = years.map((y) => {
    const cells = y.domains.flatMap((d) => [d.saju.level, d.ziwei.level]);
    return { y, cross: y.crossAlertCount, alertCells: cells.filter((l) => l >= HEUKWOL_V3_ALERT_LEVEL).length, peak: Math.max(0, ...cells) };
  }).filter((k) => k.alertCells > 0);
  keyed.sort((a, b) => b.cross - a.cross || b.alertCells - a.alertCells || b.peak - a.peak || a.y.year - b.y.year);
  return keyed.slice(0, 3).map((k, i) => ({ rank: i + 1, year: k.y.year, crossAlertCount: k.cross, alertCells: k.alertCells, peakGrade: heukwolV3Grade(k.peak),
    crossAlertDomains: k.y.domains.filter((d) => d.crossAlert).map((d) => d.id),
    alertDomains: k.y.domains.filter((d) => d.saju.level >= HEUKWOL_V3_ALERT_LEVEL || d.ziwei.level >= HEUKWOL_V3_ALERT_LEVEL).map((d) => d.id),
    evidenceIds: [`risk-${k.y.year}`] }));
}

/* ---------------- 월별 ---------------- */

// 한 달 안의 조각 중 가장 긴 것(같으면 이른 것). 달 경계에 걸친 짧은 조각은 이웃 달의 같은 월운·유월이라
// 그 달 등급·주경보에 다시 세지 않는다(이중 계산 방지). 숨 돌릴 구간 판정에는 모든 조각의 등급을 쓴다.
function dominantSegmentId(segs) {
  let best = null;
  for (const s of segs) {
    const ms = toMs(s.end) - toMs(s.start);
    if (!best || ms > best.ms || (ms === best.ms && s.start < best.start)) best = { id: s.id, ms, start: s.start };
  }
  return best?.id ?? null;
}

const MONTH_VERDICT_CODE = Object.freeze({ '조심할 흐름': 'caution', '좋은 흐름': 'good' });
function buildMonthsBlock(zc, base, year) {
  const yearFacts = zc.yearFacts(year);
  const yearLayers = yearFacts.huaJi.filter((h) => h.layer !== 'natal');
  return (base.months || []).map((m) => {
    const n = m.month;
    const sajuSegs = (m.saju || []).map((s, k) => ({ id: `month-${n}-saju-${k + 1}`, label: `월운 ${s.pillar}`, start: s.start, end: s.end,
      pillar: s.pillar, tenGod: s.tenGod, verdictCode: MONTH_VERDICT_CODE[s.luckJudgement?.verdict] || null, raw: s }));
    const ziweiSegs = (m.ziwei || []).map((s, k) => {
      const mark = (s.marks || []).find((x) => x.type === 'huaJi');
      const whole = zc.lunarMonths.find((x) => x.key === s.key);
      return { id: `month-${n}-ziwei-${k + 1}`, label: lunarLabel(s, year), lunarYear: s.lunarYear, lunarMonth: s.lunarMonth, leap: s.leap, start: s.start, end: s.end,
        lunarPeriod: whole ? { start: whole.start, end: whole.end } : { start: s.start, end: s.end },
        huaJi: mark?.palaces?.[0] ? { star: mark.star, palaceName: zc.palaceName(mark.palaces[0]) } : null,
        supports: (s.marks || []).filter((x) => x.type !== 'huaJi' && x.palaces?.length).map((x) => ({ type: x.type, star: x.star, palaceName: zc.palaceName(x.palaces[0]) })) };
    });
    const domSaju = dominantSegmentId(sajuSegs), domZiwei = dominantSegmentId(ziweiSegs);
    const cells = [], allCells = [];
    const domains = HEUKWOL_V3_DOMAINS.map((d) => {
      const palacesInDomain = HEUKWOL_V3_DOMAIN_PALACES[d.id];
      const sBySeg = sajuSegs.map((s) => {
        const score = sajuDomainScore([s.raw], d, s.verdictCode);
        return { seg: s, score, level: levelOf(score, HEUKWOL_V3_THRESHOLDS.monthSaju) };
      });
      const zBySeg = ziweiSegs.map((s) => {
        const layer = s.huaJi ? [{ layer: 'monthly', label: `${s.label} 화기`, ...s.huaJi }] : [];
        const ov = layer.length ? zc.huaJiOverlaps(layer, yearLayers) : [];
        const z = ziweiDomainScore(zc, palacesInDomain, layer, ov);
        return { seg: s, score: z.score, reasons: z.reasons, causes: z.causes, level: levelOf(z.score, HEUKWOL_V3_THRESHOLDS.monthZiwei) };
      });
      const sTop = sBySeg.find((x) => x.seg.id === domSaju) || null;
      const zTop = zBySeg.find((x) => x.seg.id === domZiwei) || null;
      const sl = sTop?.level ?? 0, zl = zTop?.level ?? 0;
      for (const x of sBySeg) allCells.push({ domain: d, system: 'saju', ...x });
      for (const x of zBySeg) allCells.push({ domain: d, system: 'ziwei', ...x });
      if (sTop) cells.push({ domain: d, system: 'saju', ...sTop });
      if (zTop) cells.push({ domain: d, system: 'ziwei', ...zTop });
      return { id: d.id, title: d.title,
        saju: { level: sl, grade: heukwolV3Grade(sl), segmentId: sTop?.seg.id || null },
        ziwei: { level: zl, grade: heukwolV3Grade(zl), segmentId: zTop?.seg.id || null, reasons: zTop?.reasons || [] },
        crossAlert: sl >= HEUKWOL_V3_ALERT_LEVEL && zl >= HEUKWOL_V3_ALERT_LEVEL };
    });
    const crossIds = new Set(domains.filter((d) => d.crossAlert).map((d) => d.id));
    const order = (id) => HEUKWOL_V3_DOMAINS.findIndex((d) => d.id === id);
    cells.sort((a, b) => b.level - a.level || Number(crossIds.has(b.domain.id)) - Number(crossIds.has(a.domain.id)) || b.score - a.score
      || (toMs(b.seg.end) - toMs(b.seg.start)) - (toMs(a.seg.end) - toMs(a.seg.start)) || order(a.domain.id) - order(b.domain.id) || (a.system === b.system ? 0 : a.system === 'saju' ? -1 : 1) || a.seg.start.localeCompare(b.seg.start));
    const picked = [];
    for (const c of cells) {
      if (picked.length === 2) break;
      // 평이(0) 칸은 경보가 아니다: 모든 칸이 평이인 달은 경보 없이 "큰 경보 없음"으로 둔다(2차 실호출 결함 3).
      if (c.level < 1 || picked.some((p) => p.domain.id === c.domain.id)) continue;
      picked.push(c);
    }
    const alerts = picked.map((c, i) => ({ id: `month-${n}-alert-${i + 1}`, domain: c.domain.id, domainTitle: c.domain.title,
      system: c.system, systemLabel: c.system === 'saju' ? '사주' : '자미두수', level: c.level, grade: heukwolV3Grade(c.level),
      crossAlert: crossIds.has(c.domain.id), evidenceIds: [c.seg.id], period: { start: c.seg.start, end: c.seg.end },
      boundaryDates: [c.seg.start, c.seg.end].filter((t) => t > m.start && t < m.end),
      causes: c.system === 'saju' ? sajuAlertCauses(c.seg.raw, c.domain, c.seg.verdictCode) : (c.causes || []) }));
    return { month: n, start: m.start, end: m.end, sajuSegments: sajuSegs.map(({ raw, ...s }) => s), ziweiSegments: ziweiSegs,
      ...(ziweiSegs.length > 1 ? { lunarSplit: ziweiSegs.map((s) => ({ id: s.id, label: s.label, start: s.start, end: s.end })) } : {}),
      domains, mainAlerts: alerts, breather: pickBreather(n, m, sajuSegs, ziweiSegs, allCells, alerts),
      // 2026-12-24 새 분석에만 있다. 진행 중인 세션의 저장 분석에는 없어서 근거·검증이 예전대로 간다.
      why: { flow: sajuSegs.map(monthFlowFacts) } };
  });
}

// 숨 돌릴 구간: 주경보 기간과 겹치지 않는 조각 중 두 체계가 모두 평이인 조각(없으면 경보 영역이 두 체계 모두 평이이고
// 나머지도 주의 이하인 조각). 그런 조각이 없으면 숨 돌릴 구간이 없다(null) — 위험·경계 조각을 쉬는 때로 부르지 않는다(2차 결함 3).
function pickBreather(n, m, sajuSegs, ziweiSegs, cells, alerts) {
  const segMax = new Map(), segDomain = new Map();
  for (const c of cells) {
    segMax.set(c.seg.id, Math.max(segMax.get(c.seg.id) ?? 0, c.level));
    segDomain.set(`${c.seg.id}:${c.domain.id}`, Math.max(segDomain.get(`${c.seg.id}:${c.domain.id}`) ?? 0, c.level));
  }
  const alertDomains = [...new Set(alerts.map((a) => a.domain))];
  const cuts = [...new Set([m.start, m.end, ...sajuSegs.flatMap((s) => [s.start, s.end]), ...ziweiSegs.flatMap((s) => [s.start, s.end])])]
    .filter((t) => t >= m.start && t <= m.end).sort();
  const spans = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]];
    const s = sajuSegs.find((x) => x.start <= a && x.end >= b), z = ziweiSegs.find((x) => x.start <= a && x.end >= b);
    const sl = s ? segMax.get(s.id) ?? 0 : 0, zl = z ? segMax.get(z.id) ?? 0 : 0;
    const alertLevel = Math.max(0, ...alertDomains.flatMap((d) => [s, z].filter(Boolean).map((x) => segDomain.get(`${x.id}:${d}`) ?? 0)));
    spans.push({ start: a, end: b, sajuLevel: sl, ziweiLevel: zl, peak: Math.max(sl, zl), alertLevel, ms: toMs(b) - toMs(a),
      evidenceIds: [s?.id, z?.id].filter(Boolean) });
  }
  const clear = spans.filter((sp) => !alerts.some((a) => sp.start < a.period.end && sp.end > a.period.start));
  const calm = clear.filter((sp) => sp.peak === 0);
  const pool = calm.length ? calm : clear.filter((sp) => alertDomains.length && sp.alertLevel === 0 && sp.peak <= 1);
  pool.sort((x, y) => x.peak - y.peak || y.ms - x.ms || x.start.localeCompare(y.start));
  const best = pool[0];
  return best ? { id: `month-${n}-breather`, start: best.start, end: best.end, sajuGrade: heukwolV3Grade(best.sajuLevel),
    ziweiGrade: heukwolV3Grade(best.ziweiLevel), overlapsAlert: false, evidenceIds: best.evidenceIds } : null;
}

/* ---------------- 진입점 ---------------- */

/**
 * 흑월 v3 분석. 출생시각·성별 게이트(HEUKWOL_BIRTH_TIME_REQUIRED)는 v1·v2 분석이 그대로 던진다.
 * 블록은 서로 격리된다 — 계산 하나가 실패하면 그 블록만 빠지고 unavailable 에 남는다.
 * @param {object} birth heukwolProfileBirth() 결과
 * @param {{env?: object, calculators?: Partial<typeof DEFAULT_CALCULATORS>}} [options] calculators 는 테스트 주입용
 */
export function buildHeukwolV3Analysis(birth, requestedYear, now = new Date(), { env = {}, calculators = {}, temperament = false } = {}) {
  const base = buildHeukwolAnalysis(birth, requestedYear, now, { env });
  const calc = { ...DEFAULT_CALCULATORS, ...calculators };
  const b = normalizeBirth(birth);
  const year = base.year;
  const unavailable = [], dropped = [];
  const lazy = (fn) => { let done = false, value, error; return () => { if (!done) { done = true; try { value = fn(); } catch (e) { error = e; } } if (error) throw error; return value; }; };
  const zc = lazy(() => createZiweiContext(base, b, calc));
  const sc = lazy(() => ({ ...createSajuContext(base, b, year, calc), luckDynamics: calc.luckDynamics }));
  const run = (block, fn) => {
    try { return fn(); } catch (e) { unavailable.push({ block, reason: String(e?.message || e).slice(0, 120) }); return null; }
  };
  const ziweiDecade = run('ziweiDecade', () => buildZiweiDecadeBlock(zc(), year));
  const sajuDaeun = run('sajuDaeun', () => { const r = buildSajuDaeunBlock(sc(), base, year); dropped.push(...r.dropped); return r.block; });
  const riskScan10 = run('riskScan10', () => buildRiskScanBlock(zc(), sc(), year));
  const monthsV3 = run('monthsV3', () => buildMonthsBlock(zc(), base, year));
  const natal = relabelDeep(base.natal);
  const day = base.pillars.find((p) => p.label === '일주')?.pillar;
  const neoBasis = { ...base.neoBasis, saju: buildNeoBasisPayload({ method: 'saju', pillars: { day, dayMaster: day?.[0] }, fiveElements: natal.elements,
    tenGods: natal.tenGods, natalInteractions: natal.interactions }) };
  return {
    version: HEUKWOL_V3_VERSION, basedOn: base.version, riskFormulaVersion: HEUKWOL_V3_RISK_FORMULA_VERSION,
    year, timezone: base.timezone, pillars: base.pillars, natal, chart: base.chart, neoBasis,
    ...(base.luckJudgement ? { luckJudgement: base.luckJudgement } : {}),
    months: relabelDeep(base.months),
    ziweiDecade, sajuDaeun, riskScan10, monthsV3,
    evidenceChecks: { droppedRelations: dropped },
    unavailable,
    uncertainty: base.uncertainty, limitation: HEUKWOL_V3_LIMITATION, method: HEUKWOL_V3_METHOD,
    // 4판 새 세션만: 타고난 성향 블록. 3판 분석은 이 키가 없어 근거·묶음·프롬프트가 예전과 같다.
    ...(temperament ? { temperament: run('temperament', () => buildHeukwolTemperament({ pillars: base.pillars, natal, chart: base.chart, ziweiDecade })) } : {}),
  };
}

/* ---------------- 4판: 타고난 성향 (2026-12-15 consultation-voice 2.3) ---------------- */
// 엔진 사실만 담는다: 일간·월령·격국·강약·한난, 여덟 글자 오행, 십성 무리의 발달 상태와 대표 십성의 강점·그림자·조절법,
// 용신 방향, 자미두수 명궁 주성과 밝기·신궁·생년 사화. 점수·내부 수치는 넣지 않는다.
const EL_KO = Object.freeze({ wood: '목', fire: '화', earth: '토', metal: '금', water: '수' });
const EL_HANJA = Object.freeze({ wood: '木', fire: '火', earth: '土', metal: '金', water: '水' });
const REL_FAMILY = Object.freeze({ self: '비겁', parent: '인성', output: '식상', wealth: '재성', officer: '관성' });
const SEASON_OF_BRANCH = Object.freeze({ 寅: '봄', 卯: '봄', 辰: '봄', 巳: '여름', 午: '여름', 未: '여름', 申: '가을', 酉: '가을', 戌: '가을', 亥: '겨울', 子: '겨울', 丑: '겨울' });
const STATE_KO = Object.freeze({ 발달: '발달', 보통: '보통', 잠재: '지장간에만 있음', '겉·지장간에서 미관측': '없음' });
const elList = list => (list || []).map(e => EL_KO[e]).filter(Boolean);
export function buildHeukwolTemperament({ pillars = [], natal = {}, chart = null, ziweiDecade = null } = {}) {
  const by = Object.fromEntries((pillars || []).map(p => [p.label, String(p.pillar || '')]));
  const gj = label => (by[label]?.length === 2 ? { g: by[label][0], j: by[label][1] } : null);
  const core = analyzeNatalCore({ y: gj('년주'), m: gj('월주'), d: gj('일주'), h: gj('시주') });
  if (core.status !== 'ok') throw new Error(`natal core ${core.status}`);
  const view = gyeokgukView(core);
  const profile = buildSajuTemperamentProfile({ pillars: { year: by['년주'], month: by['월주'], day: by['일주'], hour: by['시주'] }, strength: { isStrong: core.strength?.isStrong } });
  const dm = core.dayMaster;
  const monthBranch = by['월주']?.[1] || '';
  const families = (profile?.families || []).map(f => ({ family: f.family, state: STATE_KO[f.state] || f.state, monthMain: f.monthMain }));
  // 대표 십성: 월지 본기 십성을 먼저, 그다음 겉으로 드러난 무리 순으로 무리마다 하나씩(최대 셋).
  const gods = profile?.tenGods || [];
  const order = [...(profile?.families || [])].sort((a, b) => (b.monthMain - a.monthMain) || (b.visible - a.visible));
  const traits = [];
  for (const f of order) {
    if (traits.length >= 3 || !f.visible && !f.monthMain) continue;
    const pick = gods.filter(g => g.family === f.family).sort((a, b) => (b.facts.monthMain - a.facts.monthMain) || (b.facts.visible - a.facts.visible))[0];
    if (pick) traits.push({ god: pick.god, family: f.family, strength: pick.interpretation.strength, shadow: pick.interpretation.shadow, help: pick.interpretation.action });
  }
  const eokbu = core.yongsinMethods?.eokbu, johu = core.yongsinMethods?.johu;
  const heat = core.climate?.hanNan?.type;
  const life = chart?.palaces?.find(p => p.name === chart.lifePalace) || chart?.palaces?.find(p => p.name === '명궁');
  const body = chart?.palaces?.find(p => p.name === chart?.bodyPalace);
  const starsOf = p => (p?.mainStars || []).map(s => (p.brightness?.[s] ? `${s}(${p.brightness[s]})` : s));
  return {
    saju: {
      dayMaster: `${dm.stem}${EL_HANJA[dm.el] || ''}`, dayMasterKo: `${koOf(dm.stem)}${EL_KO[dm.el] || ''}`, dayElement: EL_KO[dm.el], yinYang: dm.yang ? '양' : '음',
      monthBranch, season: core.climate?.season || SEASON_OF_BRANCH[monthBranch] || '', monthGod: core.monthStructure?.tenGod || '',
      gyeokguk: view?.name || core.gyeokguk?.name || '', gyeokgukBasis: core.gyeokguk?.reason || '',
      strength: core.strength?.isStrong ? '신강' : '신약',
      monthCommand: REL_FAMILY[core.strength?.evidence?.deukryeong] ? `월령이 ${REL_FAMILY[core.strength.evidence.deukryeong]}` : '',
      climate: heatKo(heat), elements: { ...(natal?.elements || {}) },
      families, leading: profile?.leading || [], traits,
      useful: eokbu?.status === 'ok' ? elList(eokbu.useful) : [],
      cooling: johu?.status === 'ok' && johu.severity && johu.severity !== 'none' ? elList(johu.useful) : [],
    },
    ziwei: life ? {
      lifePalace: { branch: life.earthlyBranch, mainStars: starsOf(life), assistantStars: life.assistantStars || [], maleficStars: life.maleficStars || [] },
      bodyPalace: chart.bodyPalace || '', bodyStars: starsOf(body),
      natalSihua: (ziweiDecade?.natalSihua || []).map(s => `${s.slot} ${s.star}(${s.palaceName})`),
    } : null,
  };
}
function heatKo(type) { return type === 'hot' ? '뜨거운 편' : type === 'cold' ? '차가운 편' : '한난이 고른 편'; }

/* ---------------- 사람이 읽는 날짜 ---------------- */

// 'YYYY-MM-DD HH:mm' 구간 → "7월 1일~3일". 끝 시각은 배타적이라 자정(00:00)이면 전날까지다(UI rangeLabel 과 같은 규칙).
// 보고서 해(year)와 다른 해만 연도를 붙인다. ISO 원문은 근거 이름·본문 어디에도 내보내지 않는다(결함 f).
const TS_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/;
function parseTs(ts) {
  const m = String(ts || '').match(TS_RE);
  return m ? { y: +m[1], mo: +m[2], d: +m[3], midnight: !m[4] || (m[4] === '00' && m[5] === '00') } : null;
}
const sameDay = (a, b) => a.y === b.y && a.mo === b.mo && a.d === b.d;
export function heukwolV3HumanDay(ts, year) {
  const p = parseTs(ts);
  return p ? `${p.y !== year ? `${p.y}년 ` : ''}${p.mo}월 ${p.d}일` : '';
}
export function heukwolV3HumanRange(start, end, year) {
  const s = parseTs(start);
  let e = parseTs(end);
  if (!s) return '';
  if (!e) return heukwolV3HumanDay(start, year);
  if (e.midnight && !sameDay(s, e)) { const d = new Date(Date.UTC(e.y, e.mo - 1, e.d - 1)); e = { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  const from = heukwolV3HumanDay(start, year);
  if (sameDay(s, e)) return from;
  if (e.y === s.y && e.mo === s.mo) return `${from}~${e.d}일`;
  return `${from}~${e.y !== s.y && e.y !== year ? `${e.y}년 ` : ''}${e.mo}월 ${e.d}일`;
}
const huaJiName = (o) => {
  const [a, b] = o.items;
  if (o.relation === 'same') return `${a.label}와 ${b.label}가 ${a.palaceName}에 겹침`;
  return `${a.label} ${a.palaceName}과 ${b.label} ${b.palaceName}이 마주 봄`;
};

/* ---------------- 근거 묶음 ---------------- */

/**
 * 근거 항목 전부. 각 항목 {id, label(사용자용 이름), kind, facts}. id 는 입력이 같으면 언제나 같다.
 * 빠진 블록의 항목은 만들지 않는다.
 */
export function buildHeukwolV3EvidenceItems(analysis) {
  const items = [];
  const add = (id, label, kind, facts) => { if (!items.some((i) => i.id === id)) items.push({ id, label, kind, facts }); };
  const pillars = Object.fromEntries((analysis.pillars || []).map((p) => [p.label, p.pillar]));
  add('saju-natal-pillars', '사주 원국 네 기둥', 'saju-natal', { pillars, dayMaster: pillars['일주']?.[0] || '' });
  const chart = analysis.chart;
  const life = chart?.palaces?.find((p) => p.name === chart.lifePalace) || chart?.palaces?.find((p) => p.name === '명궁');
  if (life) add('ziwei-natal-life', `명궁 ${life.mainStars?.length ? life.mainStars.join('·') : '주성 없음'}`, 'ziwei-natal',
    { palaceName: life.name, branch: life.earthlyBranch, mainStars: life.mainStars, assistantStars: life.assistantStars, bodyPalace: chart.bodyPalace });
  for (const p of chart?.palaces || []) add(`ziwei-palace-${p.name}`, `${p.name} ${p.mainStars?.length ? p.mainStars.join('·') : '주성 없음'}`, 'ziwei-palace',
    { palaceName: p.name, branch: p.earthlyBranch, mainStars: p.mainStars, assistantStars: p.assistantStars, maleficStars: p.maleficStars });
  const zd = analysis.ziweiDecade;
  if (zd) {
    add('ziwei-natal-sihua', '생년 사화', 'ziwei-sihua', { landings: zd.natalSihua });
    if (zd.current) add('ziwei-decade-current', `현재 대한 ${zd.current.palaceName}(${zd.current.ageRange[0]}~${zd.current.ageRange[1]}세)`, 'ziwei-decade', zd.current);
    if (zd.next) add('ziwei-decade-next', `다음 대한 ${zd.next.palaceName}(${zd.next.startYear}년, ${zd.next.startAge}세부터)`, 'ziwei-decade', zd.next);
    // 2차 결함 10: '한 해를 맡은 질액궁'이 그해 화기 자리(전택궁)와 섞여 읽혔다. 운의 중심 자리라고 부른다.
    add(`ziwei-year-${zd.year}`, `${zd.year}년 운의 중심 자리 ${zd.yearly.palaceName}`, 'ziwei-yearly', { yearly: zd.yearly, minor: zd.minor });
    zd.huaJiOverlaps.forEach((o) => add(`ziwei-huaji-${o.layers.join('-')}-${o.relation}-${o.palaceNames.join('-')}`,
      huaJiName(o), 'ziwei-huaji-overlap', o));
  }
  const sd = analysis.sajuDaeun;
  for (const r of sd?.natalRelations || []) add(r.id, `원국 ${r.label}`, 'saju-natal-relation', r);
  if (sd) {
    const c = sd.current;
    add('saju-daeun-current', `현재 대운 ${c.pillar}(${c.startYear}~${c.endYear}년)`, 'saju-daeun',
      { pillar: c.pillar, startYear: c.startYear, endYear: c.endYear, ageRange: [c.startAge, c.endAge], stemTenGod: c.stemTenGod, branchTenGod: c.branchTenGod, judgement: c.judgement });
    if (sd.next) add('saju-daeun-next', `다음 대운 ${sd.next.pillar}(${sd.next.startYear}년부터)`, 'saju-daeun', sd.next);
    for (const r of c.relations) add(r.id, `대운 ${c.pillar}과 ${r.withPillars.join('·')}의 ${r.label}`, 'saju-daeun-relation', r);
  }
  const rs = analysis.riskScan10;
  if (rs) {
    for (const y of rs.years) {
      add(`risk-${y.year}`, `${y.year}년 영역별 흐름`, 'risk-year', y);
      if (zd && y.year !== zd.year) add(`ziwei-year-${y.year}`, `${y.year}년 운의 중심 자리 ${y.yearlyPalace}`, 'ziwei-yearly', { yearlyPalace: y.yearlyPalace, minorPalace: y.minorPalace, huaJi: y.huaJi });
      add(`saju-year-${y.year}`, `${y.year}년 세운 ${y.annualPillar}`, 'saju-annual', { pillar: y.annualPillar, tenGod: y.annualTenGod, verdict: y.sajuVerdict });
      if (y.daeunPillar) add(`saju-daeun-cycle-${y.daeunPillar}`, `대운 ${y.daeunPillar}`, 'saju-daeun', { pillar: y.daeunPillar });
    }
    // 근거 이름은 짧은 자연어 별칭(2차 결함 2: '…목록에서', '(평이)', '사주 월운 壬寅(3월 1일~6일)'을 그대로 읽었다).
    add('risk-top', `가장 조심할 해(${rs.top3.map((t) => t.year).join('·')}년)`, 'risk-top', { top3: rs.top3 });
  }
  for (const m of analysis.monthsV3 || []) {
    const when = (s) => heukwolV3HumanRange(s.start, s.end, analysis.year);
    if (m.why?.flow?.length) add(`month-${m.month}-why`, `${m.month}월 운이 움직이는 까닭`, 'month-why', { 절입구간별월운: m.why.flow });
    for (const s of m.sajuSegments) add(s.id, `${s.pillar}월(${when(s)})`, 'month-saju', s);
    for (const s of m.ziweiSegments) add(s.id, `자미두수 ${s.label}(${when(s)})`, 'month-ziwei', s);
    for (const a of m.mainAlerts) add(a.id, `${m.month}월 ${a.domainTitle} ${a.grade} 신호`, 'month-alert', a);
    if (m.breather) add(m.breather.id, `${m.month}월 숨 돌릴 때(${when(m.breather)})`, 'month-breather', m.breather);
  }
  // 4판 성향 근거: analysis.temperament 가 있을 때만 맨 뒤에 붙는다(3판 근거 순서·내용은 그대로).
  const ts = analysis.temperament?.saju, tz = analysis.temperament?.ziwei;
  if (ts) {
    const el = Object.entries(ts.elements || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ');
    add('saju-temperament-daymaster', `일간 ${ts.dayMasterKo}(${ts.dayMaster})`, 'saju-temperament',
      { 일간: `${ts.dayMasterKo}(${ts.dayMaster})`, 음양: ts.yinYang, 오행: ts.dayElement, 태어난계절: ts.season, 월지: ts.monthBranch, 한난: ts.climate });
    add('saju-temperament-structure', `${ts.gyeokguk} ${ts.strength}`, 'saju-temperament',
      { 격국: ts.gyeokguk, 격국근거: ts.gyeokgukBasis, 강약: ts.strength, 월령: ts.monthCommand, 월지십성: ts.monthGod });
    if (el) add('saju-temperament-elements', '오행 분포', 'saju-temperament', { 여덟글자오행: el });
    add('saju-temperament-tengods', `십성 ${(ts.leading.length ? ts.leading : [ts.families.find(f => f.monthMain)?.family || '']).filter(Boolean).join('·')}`, 'saju-temperament',
      { 무리: ts.families.map(f => `${f.family} ${f.state}${f.monthMain ? '(월지 본기)' : ''}`).join(', '),
        대표십성: ts.traits.map(t => ({ 십성: t.god, 강점: t.strength, 과할때: t.shadow, 도움행동: t.help })) });
    if (ts.useful.length) add('saju-temperament-useful', `용신 ${ts.useful.join('·')}`, 'saju-temperament',
      { 힘을보태는기운: ts.useful.join('·'), ...(ts.cooling.length ? { 열기를고르는기운: ts.cooling.join('·') } : {}) });
  }
  if (tz?.bodyPalace) add('ziwei-temperament-body', `신궁 ${tz.bodyPalace}`, 'ziwei-temperament', { 신궁: tz.bodyPalace, 주성: tz.bodyStars, 명궁주성: tz.lifePalace.mainStars });
  return items;
}

/**
 * 장 묶음별 근거. 섹션: verdict·natal·domain:<id>·daeun·decade·riskMap·overview·month:<1~12>·question·plan.
 * B2 프롬프트가 장 → 섹션을 골라 이 목록에서 근거를 이름으로 인용한다.
 */
export function buildHeukwolV3EvidencePacks(analysis) {
  const items = buildHeukwolV3EvidenceItems(analysis);
  const byId = new Map(items.map((i) => [i.id, i]));
  const pick = (ids) => [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
  const kinds = (...k) => items.filter((i) => k.includes(i.kind)).map((i) => i.id);
  const year = analysis.year;
  const overlaps = kinds('ziwei-huaji-overlap');
  const core = ['risk-top', `risk-${year}`, 'saju-daeun-current', 'ziwei-decade-current', `ziwei-year-${year}`];
  const packs = {
    verdict: pick([...core, ...overlaps.slice(0, 3)]),
    natal: pick(['saju-natal-pillars', ...kinds('saju-natal-relation'), 'ziwei-natal-life', 'ziwei-natal-sihua']),
    daeun: pick(['saju-daeun-current', 'saju-daeun-next', ...kinds('saju-daeun-relation'), `saju-year-${year}`]),
    decade: pick(['ziwei-decade-current', 'ziwei-decade-next', 'ziwei-natal-sihua', `ziwei-year-${year}`, ...overlaps]),
    riskMap: pick(['risk-top', ...kinds('risk-year')]),
    overview: pick([...core, 'saju-natal-pillars', 'ziwei-natal-life']),
    question: pick([...core, 'saju-natal-pillars', 'ziwei-natal-life']),
    plan: pick(['risk-top', `risk-${year}`, ...kinds('month-alert')]),
  };
  if (analysis.temperament) {
    const natalRel = kinds('saju-natal-relation');
    packs['temperament-saju'] = pick(['saju-natal-pillars', 'saju-temperament-daymaster', 'saju-temperament-structure', 'saju-temperament-elements', 'saju-temperament-tengods', 'saju-temperament-useful', ...natalRel]);
    packs['temperament-ziwei'] = pick(['ziwei-natal-life', 'ziwei-temperament-body', 'ziwei-natal-sihua', ...kinds('ziwei-palace')]);
    packs.weakness = pick(['saju-temperament-tengods', 'saju-temperament-structure', 'saju-temperament-useful', 'saju-temperament-elements', ...natalRel, 'ziwei-natal-life', 'ziwei-natal-sihua', ...overlaps.slice(0, 3)]);
  }
  for (const d of HEUKWOL_V3_DOMAINS) {
    const natalRel = (analysis.sajuDaeun?.natalRelations || []).filter((r) => r.withPillars.some((l) => d.pillars.includes(LABEL_KEY[l]))).map((r) => r.id);
    const alerts = (analysis.monthsV3 || []).flatMap((m) => m.mainAlerts.filter((a) => a.domain === d.id).map((a) => a.id));
    packs[`domain:${d.id}`] = pick([`risk-${year}`, ...HEUKWOL_V3_DOMAIN_PALACES[d.id].map((p) => `ziwei-palace-${p}`), ...natalRel, ...alerts]);
  }
  for (const m of analysis.monthsV3 || []) {
    // 새 분석(why 있음): 그달의 까닭을 맨 앞에, 10년 배경(대운·대한)을 연 단위 항목 앞에 둔다. 입력 한도에 걸리면 뒤부터 덜어 낸다.
    const why = m.why ? [`month-${m.month}-why`] : [];
    packs[`month:${m.month}`] = pick([...why, ...m.sajuSegments.map((s) => s.id), ...m.ziweiSegments.map((s) => s.id), ...m.mainAlerts.map((a) => a.id),
      ...(m.breather ? [m.breather.id] : []), ...(why.length ? ['saju-daeun-current', 'ziwei-decade-current'] : []), `ziwei-year-${year}`, `saju-year-${year}`]);
  }
  return { version: HEUKWOL_V3_VERSION, unavailable: analysis.unavailable || [], packs };
}
