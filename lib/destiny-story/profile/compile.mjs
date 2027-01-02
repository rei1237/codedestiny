// 운명 서사 — 운명 프로필 컴파일러. 설계·매핑 표: docs/context/destiny-story.md 6장(2027-01-01 네오 승인).
// 🔴 새 명리 규칙을 만들지 않는다. 기존 함수의 출력을 이야기용 형태로 옮기기만 한다. 엔진 파일은 읽기 전용이다.
// 🔴 순수 함수다(DB·LLM·난수·현재 시각 없음). 기준 연도(asOf)는 반드시 호출자가 넘긴다. 같은 입력이면 같은 inputHash 와 프로필이 나온다.
// 🔴 화면 글자는 여기서 정하지 않는다. 능력치·기류는 키만 내고 이름은 화면의 i18n 이 붙인다.
//    personality·narrative 의 문장은 기존 원고(trait-profile KB, natal-core 사유)를 그대로 옮긴 것이다.
import { calculateNatalSaju } from '../../korean-calendar/natal.js';
import { daeun } from '../../korean-calendar/daeun.js';
import { sexagenaryYearIndexes } from '../../korean-calendar/ganji.js';
import { analyzeNatalCore, stableHash } from '../../saju/natal-core/index.mjs';
import { STEM_ORDER, BRANCH_ORDER, relationOf } from '../../saju/natal-core/tables.mjs';
import { evaluateLuckDynamics } from '../../saju/luck-dynamics.mjs';
import { buildTemperamentSummary } from '../../saju/temperament-summary.mjs';
import { buildSajuTraitProfileV2 } from '../../../worker/lib/trait-profile/saju-profile.js';
import { leadFacts } from '../../../worker/lib/trait-profile/frame.js';
import { calculateLifeBookAiSaju } from '../../../worker/lib/life-book-ai-saju.js';
import { buildSajuLoveCompatibility } from '../../../worker/lib/master-love-codex-compat.js';

export const DESTINY_PROFILE_VERSION = 'destiny-profile-v1';

/** 능력치 키 ↔ 십성 무리(analyzeNatalCore counts.byRel). 기세만 신강약 점수에서 온다. */
export const DESTINY_STAT_SOURCES = Object.freeze({
  will: 'self', // 의지 — 비겁
  expression: 'output', // 표현 — 식상
  acumen: 'wealth', // 수완 — 재성
  duty: 'officer', // 책임 — 관성
  insight: 'parent', // 통찰 — 인성
  momentum: 'strength', // 기세 — 신강약 점수
});
export const DESTINY_STAT_KEYS = Object.freeze(Object.keys(DESTINY_STAT_SOURCES));

/** 표시용 환산(승인 ①). 순위와 상대 크기만 보존한다. 판정에 쓰지 않는다. */
export const DESTINY_STAT_SCALE = Object.freeze({ min: 20, max: 90, strengthMin: -71, strengthMax: 88 });

/** 운의 기류(승인 ④): evaluateLuckDynamics verdict → 이야기 표현 키. 순풍·갈림·역풍. */
export const DESTINY_WIND_OF_VERDICT = Object.freeze({ good: 'tailwind', mixed: 'crosswind', caution: 'headwind' });

export const DESTINY_TOPIC_KEYS = Object.freeze(['love', 'work', 'money', 'people', 'mind', 'decision']);
export const DESTINY_BOND_KEYS = Object.freeze(['attraction', 'stability', 'communication', 'endurance']);

export class DestinyProfileInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DestinyProfileInputError';
    this.code = 'DESTINY_PROFILE_INPUT';
  }
}

const isInt = Number.isInteger;
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const scale = (ratio) => Math.round(DESTINY_STAT_SCALE.min + (DESTINY_STAT_SCALE.max - DESTINY_STAT_SCALE.min) * clamp(ratio, 0, 1));
const corePillar = (text) => ({ g: String(text || '')[0] || '', j: String(text || '')[1] || '' });
const toCore = (pillars) => ({ y: corePillar(pillars.year), m: corePillar(pillars.month), d: corePillar(pillars.day), h: corePillar(pillars.hour) });
const genderCode = (value) => {
  const g = String(value || '').trim().toLowerCase();
  return ['m', 'male', '남', '남성'].includes(g) ? 'M' : ['f', 'female', '여', '여성'].includes(g) ? 'F' : null;
};
const yearPillarOf = (year) => {
  const { stemIndex, branchIndex } = sexagenaryYearIndexes(year);
  return STEM_ORDER[stemIndex] + BRANCH_ORDER[branchIndex];
};

/** 해시에 들어가는 출생 입력. 이름·메모 같은 표시 정보는 넣지 않는다. */
function birthKey(birth) {
  const place = birth?.birthPlace || {};
  return {
    birthDate: String(birth?.birthDate || ''),
    birthTime: birth?.birthTimeUnknown === true || !birth?.birthTime ? null : String(birth.birthTime),
    calendarType: String(birth?.calendarType || 'solar'),
    leap: birth?.isLeapMonth === true || birth?.leapMonth === true,
    place: [place.timezone ?? null, place.longitude ?? null, place.latitude ?? null],
    gender: genderCode(birth?.gender),
  };
}

function resolveAsOfYear(asOf) {
  const year = isInt(asOf) ? asOf : isInt(asOf?.year) ? asOf.year : /^\d{4}(-\d{2}-\d{2})?$/.test(String(asOf || '')) ? Number(String(asOf).slice(0, 4)) : null;
  if (!isInt(year) || year < 1900 || year > 2200) throw new DestinyProfileInputError('asOf year is required (integer, {year} or YYYY-MM-DD)');
  return year;
}

/** 좋았던 해·힘들었던 해. 회상 장면과 분기점 재료로만 쓴다 — 원국·점수·기류를 바꾸지 않는다. 메모는 받지 않는다. */
function normalizeHistory(lifeHistory) {
  if (!Array.isArray(lifeHistory)) return [];
  return lifeHistory
    .filter((e) => e && isInt(e.year) && ['good', 'bad', 'mixed'].includes(e.outcome))
    .map((e) => ({ year: e.year, outcome: e.outcome, domain: typeof e.domain === 'string' ? e.domain : null, intensity: isInt(e.intensity) ? e.intensity : null }))
    .sort((a, b) => a.year - b.year || String(a.domain).localeCompare(String(b.domain)) || a.outcome.localeCompare(b.outcome));
}

function buildStats(core) {
  const byRel = core.counts?.byRel || {};
  const total = Number(core.counts?.total) || 0;
  const dayEl = core.dayMaster?.el || null;
  const yongsinEl = core.yongsinMethods?.final?.yongsin || null;
  // 승인 ③: 용신 오행이 속한 무리에 "성장 여지" 표식. 점수는 그대로 둔다.
  const growthRel = dayEl && yongsinEl ? relationOf(dayEl, yongsinEl) : null;
  return DESTINY_STAT_KEYS.map((key) => {
    const source = DESTINY_STAT_SOURCES[key];
    if (source === 'strength') {
      const score = Number(core.strength?.score) || 0;
      const { strengthMin, strengthMax } = DESTINY_STAT_SCALE;
      return { key, base: scale((clamp(score, strengthMin, strengthMax) - strengthMin) / (strengthMax - strengthMin)), growth: false, evidence: { source: 'strength.score', value: score, isStrong: core.strength?.isStrong === true } };
    }
    const count = Number(byRel[source]) || 0;
    return { key, base: scale(total ? count / total : 0), growth: growthRel === source, evidence: { source: `counts.byRel.${source}`, value: count, total } };
  });
}

function buildNarrative(core, temperament, traitFacts) {
  const out = [];
  const push = (key, text, evidence) => { if (text) out.push({ key, text: String(text), evidence: String(evidence || '') }); };
  push('temperament', temperament?.label, temperament?.evidence);
  push('gyeokguk', core.gyeokguk?.name, core.gyeokguk?.reason);
  push('yongsin', core.yongsinMethods?.final?.reason, `${core.yongsinMethods?.final?.method || ''}:${core.yongsinMethods?.final?.yongsin || ''}`);
  const lead = traitFacts[0];
  if (lead) {
    push('strength', (lead.strength || [])[0], lead.evidence);
    push('weakness', (lead.weakness || [])[0], lead.evidence);
    push('help', (lead.help || [])[0], lead.evidence);
    for (const topic of DESTINY_TOPIC_KEYS) push(`topic:${topic}`, lead.topics?.[topic]?.line, lead.evidence);
  }
  return out;
}

function windOf(result) {
  return { wind: DESTINY_WIND_OF_VERDICT[result.verdict] || 'crosswind', verdict: result.verdict, sufficient: result.status === 'ok', headline: result.headline, reasons: [...(result.reasons || [])] };
}

function buildTiming({ chart, natal, hourKnown, gender, asOfYear, history, dataGaps }) {
  const birthYear = chart.calculationMeta.civil.year;
  const recalledIn = (from, to) => history.filter((e) => e.year >= from && e.year <= to);
  let cycles = [];
  if (hourKnown && gender) {
    const result = daeun({ ...chart.calculationMeta.termClock }, { gender, birthCivilYear: birthYear });
    cycles = (result?.cycles || []).filter((c) => c.index >= 1 && isInt(c.stemIndex) && isInt(c.branchIndex));
  }
  if (!cycles.length) dataGaps.push(hourKnown ? 'daeun:gender-required' : 'daeun:birth-time-required');
  const eras = cycles.map((c) => {
    const pillar = STEM_ORDER[c.stemIndex] + BRANCH_ORDER[c.branchIndex];
    const current = asOfYear >= c.startYear && asOfYear <= c.endYear;
    return {
      range: { startYear: c.startYear, endYear: c.endYear, startAge: c.startAge, endAge: c.endAge },
      pillar, current, yearInEra: current ? asOfYear - c.startYear + 1 : null,
      ...windOf(evaluateLuckDynamics({ natal, daeun: pillar })),
      recalled: recalledIn(c.startYear, c.endYear),
    };
  });
  const era = eras.find((e) => e.current) || null;
  const yearPillar = yearPillarOf(asOfYear);
  const year = { year: asOfYear, pillar: yearPillar, ...windOf(evaluateLuckDynamics({ natal, daeun: era?.pillar || null, seun: yearPillar })) };
  if (!year.sufficient) dataGaps.push('luck:insufficient');
  return { eras, year, recalled: history };
}

function buildRelationship(birthInfo, partner, asOfYear) {
  const selfSaju = calculateLifeBookAiSaju(birthInfo, { year: asOfYear });
  const partnerSaju = calculateLifeBookAiSaju(partner, { year: asOfYear });
  const compat = buildSajuLoveCompatibility({ selfSaju, partnerSaju });
  const { axisScores, ...evidence } = compat;
  return {
    bonds: DESTINY_BOND_KEYS.map((key) => ({ key, value: Number(axisScores?.[key]) })),
    partnerTimeUnknown: partnerSaju.calculationMeta?.timeUnknown === true,
    evidence,
  };
}

/** 상대와의 타고난 합 4축만 구한다(프로필 전체를 다시 만들지 않는다). compileDestinyProfile 의 relationship.bonds 와 같은 값이다. */
export function compileDestinyBonds(birthInfo, partner, { asOf } = {}) {
  const { bonds, partnerTimeUnknown } = buildRelationship(birthInfo, partner, resolveAsOfYear(asOf));
  return { bonds, partnerTimeUnknown };
}

/**
 * @param {{birthDate:string,birthTime?:string|null,birthTimeUnknown?:boolean,calendarType?:string,birthPlace?:object,gender?:string}} birthInfo calculateNatalSaju 입력과 같다
 * @param {{partner?:object|null, asOf:number|string|{year:number}, lifeHistory?:Array<{year:number,outcome:string,domain?:string,intensity?:number}>|null}} options
 *   partner 는 상대의 birthInfo. lifeHistory 는 동의를 받은 인생 경험(normalizeLifeEvents 결과)을 호출자가 넣는다.
 * @returns 동결된 프로필 { version, inputHash, pillars, personality, narrative, stats, timing, relationship, dataGaps }
 */
export function compileDestinyProfile(birthInfo, { partner = null, asOf, lifeHistory = null } = {}) {
  const asOfYear = resolveAsOfYear(asOf);
  const history = normalizeHistory(lifeHistory);
  const chart = calculateNatalSaju(birthInfo || {});
  const hourKnown = chart.calculationMeta.timeUnknown !== true && Boolean(chart.pillars.hour);
  const natal = toCore(chart.pillars);
  const core = analyzeNatalCore(natal);
  if (core.status !== 'ok') throw new DestinyProfileInputError(`natal analysis unavailable: ${core.status}`);
  const dataGaps = [];
  // 시간 미상: 시주 없이 계산하고, 시주가 필요한 자미두수는 이 상품의 재료에서 뺀다(기존 방식).
  if (!hourKnown) dataGaps.push('birth-time-unknown', 'ziwei:excluded');

  const temperament = buildTemperamentSummary({ pillars: chart.pillars, timeUnknown: !hourKnown });
  let traitFacts = [];
  try { traitFacts = leadFacts(buildSajuTraitProfileV2({ pillars: chart.pillars, timeUnknown: !hourKnown })) || []; } catch { traitFacts = []; }
  if (!temperament) dataGaps.push('temperament:unavailable');

  const profile = {
    version: DESTINY_PROFILE_VERSION,
    inputHash: stableHash(JSON.stringify({ v: DESTINY_PROFILE_VERSION, self: birthKey(birthInfo), partner: partner ? birthKey(partner) : null, asOfYear, history })),
    asOfYear,
    natalAnalysisId: core.analysisId,
    pillars: { ...chart.pillars },
    personality: temperament
      ? { label: temperament.label, evidence: temperament.evidence, paragraphs: [...temperament.paragraphs], facts: traitFacts.map(({ key, layer, label, evidence }) => ({ key, layer, label, evidence })) }
      : null,
    narrative: buildNarrative(core, temperament, traitFacts),
    stats: buildStats(core),
    timing: buildTiming({ chart, natal, hourKnown, gender: genderCode(birthInfo?.gender), asOfYear, history, dataGaps }),
    relationship: partner ? buildRelationship(birthInfo, partner, asOfYear) : null,
    dataGaps,
  };
  return deepFreeze(profile);
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}
