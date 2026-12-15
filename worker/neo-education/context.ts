import { calculateScreenSaju } from '../yeongnyangi/fortune/saju/runtime';
import type { BirthProfile } from '../yeongnyangi/fortune/shared/contracts';
import { projectApprovedGyeokguk } from '../../lib/saju/gyeokguk-authority.mjs';
import { SAJU_ENGINE_VERSION, SAJU_POLICY_VERSION, TABLE_FINGERPRINT, DAEUN_POLICY_VERSION } from '../../lib/korean-calendar/index.js';
import { createEngineFactSnapshot, readEngineFactSnapshot } from '../lib/engine-fact-snapshot.js';
import { calculateZiweiConsumerChart } from '../lib/ziwei-consumer-chart.js';

// v2 adds Zi Wei Dou Shu career palaces and decade limits when the birth time is known.
export const NEO_EDUCATION_CONTEXT_VERSION = 'neo-education-context-v2';
const READABLE_CONTEXT_VERSIONS = new Set(['neo-education-context-v1', NEO_EDUCATION_CONTEXT_VERSION]);
// 명궁(기질)·관록궁(학업과 일의 방식)·천이궁(바깥 활동)·복덕궁(몰입과 즐거움)만 진로 상담에 사용한다.
const ZIWEI_CAREER_PALACES = Object.freeze(['명궁', '관록궁', '천이궁', '복덕궁']);
const ZIWEI_DECADE_LIMIT = 7;
type ZiweiPalace = { name: string; mainStars?: string[]; assistantStars?: string[]; maleficStars?: string[];
  transformations?: string[]; brightness?: Record<string, string> };
type ZiweiDecade = { palaceName: string; range: string; startAge: number; endAge: number; transformations?: string[] };

/** Ziwei needs a known birth hour; without it the facts are omitted instead of guessed. */
function ziweiCareerFacts(birth: Record<string, unknown>, now: Date) {
  try {
    const kstYear = new Date(now.getTime() + 9 * 3600000).getUTCFullYear();
    const chart = calculateZiweiConsumerChart(birth, { year: kstYear }) as {
      palaces: ZiweiPalace[]; majorLuck: ZiweiDecade[]; bodyPalace?: string;
      sanFangSiZheng?: { byPalace?: Record<string, { palaceNames: string[]; mainStars: string[]; transformations: string[] }> };
      uncertainty?: { birthTimeUnknown?: boolean };
    };
    if (chart?.uncertainty?.birthTimeUnknown === true || !Array.isArray(chart?.palaces) || !Array.isArray(chart?.majorLuck)) return null;
    const palace = (name: string) => chart.palaces.find(item => item.name === name);
    const careerPalaces = ZIWEI_CAREER_PALACES.map(name => palace(name)).filter((item): item is ZiweiPalace => Boolean(item))
      .map(item => ({ palace: item.name, mainStars: item.mainStars ?? [], assistantStars: item.assistantStars ?? [],
        maleficStars: item.maleficStars ?? [], transformations: item.transformations ?? [], brightness: item.brightness ?? {} }));
    if (careerPalaces.length !== ZIWEI_CAREER_PALACES.length) return null;
    const trine = chart.sanFangSiZheng?.byPalace?.['관록궁'];
    const decades = chart.majorLuck.slice(0, ZIWEI_DECADE_LIMIT).map(item => ({ palace: item.palaceName, range: item.range,
      mainStars: palace(item.palaceName)?.mainStars ?? [], transformations: item.transformations ?? [] }));
    return {
      career: { bodyPalace: chart.bodyPalace ?? null, palaces: careerPalaces,
        careerTrine: trine ? { palaces: trine.palaceNames, mainStars: trine.mainStars, transformations: trine.transformations } : null },
      decades,
    };
  } catch { return null; }
}
type Certainty = 'known' | 'approximate' | 'unknown';
// Prompt rules only (sent as domainRules.rules and used as copy sources); never part of a saved report. 2026-12-15:
// worded as how to read the chart, without the status vocabulary that came back as hedges in the result.
export const NEO_EDUCATION_INTERPRETATION_RULES = Object.freeze([
  '서버가 계산하고 저장한 명식과 근거만 사용합니다. 생년월일로 사주를 다시 계산하지 않습니다.',
  '일간·월령·통근·십성·격국을 함께 엮어 기질과 적성을 읽습니다. 오행 개수나 십성 하나만 떼어 학업 능력이나 직업을 정하지 않습니다.',
  '격국·용신은 저장된 판정을 그대로 따릅니다. 엔진이 정하지 않은 단일 용신이나 특수격을 정해진 것처럼 쓰지 않습니다.',
  '불확실한 시주를 만들어 내지 않습니다. 시각 미상·추정이면 정밀한 대운·세운·월운 해석을 하지 않습니다.',
  '자미두수는 출생 시각을 아는 경우에만 저장된 명궁·관록궁·천이궁·복덕궁과 대한(10년 주기)으로 읽고, 별의 성정을 일하고 배우는 방식으로 풀어 줍니다. 별 이름 하나로 직업을 정하지 않습니다.',
  '사주 대운과 자미두수 대한은 서로 다른 체계입니다. 나이를 섞지 않고, 두 흐름이 겹치거나 엇갈리는 지점을 준비 과제로 풀어 줍니다.',
  '전통 해석과 실제 학습·진로 정보(학과·직업 안내)는 서로 다른 근거로 씁니다.',
  'IQ·지능·질환·학습장애·ADHD를 추정하거나 진단하지 않습니다. 능력·가치·성공 점수, 성적·합격 확률, 선발·채용 평가를 만들지 않습니다.',
  '특정 진로의 포기를 권하지 않습니다. 복수의 탐색 활동과 아이의 관찰 가능한 반응, 부모의 대화와 실천 계획을 제시합니다.',
]);

/** Pure server adapter. profile MUST be resolved by owner + profileId after verified consent.
 * No client chart, free text, account ID, name, raw birth data or location enters the LLM payload.
 * asOf is the server order instant, pinned once; retries read the stored snapshot instead.
 */
export function buildNeoEducationContext(profile: BirthProfile & { birthTimeUnknown?: boolean },
  { asOf, birthTimeCertainty }: { asOf: string; birthTimeCertainty: Certainty }) {
  const now = new Date(asOf);
  if (!Number.isFinite(now.getTime()) || !['known', 'approximate', 'unknown'].includes(birthTimeCertainty)) {
    throw new Error('NEO_EDUCATION_CONTEXT_INPUT_INVALID');
  }
  const timed = birthTimeCertainty === 'known' && profile.birthTimeUnknown !== true && Boolean(profile.birthTime);
  const certainty = timed ? 'known' : birthTimeCertainty === 'approximate' ? 'approximate' : 'unknown';
  // Whitelist the engine input too: never forward unexpected profile properties.
  const birth = { birthDate: profile.birthDate, calendarType: profile.calendarType,
    originalCalendar: profile.originalCalendar, gender: profile.gender, birthPlace: profile.birthPlace,
    birthTime: timed ? profile.birthTime : undefined, birthTimeUnknown: !timed };
  const r = calculateScreenSaju(birth, now);
  const pillars = { year: r.yearPillar, month: r.monthPillar, day: r.dayPillar, hour: timed ? r.hourPillar : null };
  const rows = Object.fromEntries(Object.entries(pillars).filter(([, value]) => value).map(([key, value]) =>
    [key, { stem: value![0], branch: value![1] }]));
  const { authority, core, gyeokgukAnalysis: g, yongshinAnalysis: y } = projectApprovedGyeokguk(rows);
  const limitations = [...core.limitations,
    '명리 해석은 학업 능력이나 진로 적합성의 객관적 측정이 아닙니다.',
    '희신·기신의 독립 확정과 단일 최종 용신은 이 승인 판정에서 제공하지 않습니다.',
    '양신성상·가화·종세 등 미평가 특수격을 성립한 격으로 해석하지 않습니다.',
  ];
  if (!timed) limitations.push('시주를 제외한 잠정 원국입니다. 절입·날짜 경계 근처에서는 다른 기둥도 출생 시각에 따라 달라질 수 있습니다. 시주 및 정밀한 운 시점 해석은 보류합니다.');
  if (!profile.birthPlace) limitations.push('출생지 미입력으로 엔진의 서울 기본 위치가 적용되었습니다.');
  const ziwei = timed ? ziweiCareerFacts(birth, now) : null;
  if (!ziwei) limitations.push(timed ? '자미두수 명반을 계산하지 못해 자미두수 적성과 대한 해석을 제외했습니다.'
    : '출생 시각을 모르면 자미두수 명반이 정해지지 않아 자미두수 적성과 대한 해석을 제외했습니다.');
  // Keep dated cycles, but omit birthCivilYear, genderCode and raw birth-relative offsets.
  const major = r.majorLuck as Record<string, any>;
  const majorLuck = major && { available: major.available, reason: major.reason,
    direction: major.direction, policyVersion: major.policyVersion, ageRule: major.ageRule,
    currentCycle: major.currentCycle, cycles: major.cycles, transition: major.transition };
  const values = {
    pillars, dayMaster: r.dayMaster, monthCommand: core.monthStructure,
    fiveElements: r.fiveElements, hiddenStems: core.hidden,
    tenGods: r.tenGods, tenGodsByPillar: r.tenGodsByPillar,
    natalInteractions: r.natalInteractions, rooting: core.roots,
    strength: { status: core.strength.complete ? 'evaluated' : 'pending', isStrong: core.strength.complete ? core.strength.isStrong : null },
    climate: core.climate,
    gyeokguk: { status: g.status, finalGyeokguk: g.finalGyeokguk, reason: g.judgmentReason,
      specialDecision: g.specialDecision, specialCandidates: g.specialCandidates, unassessedSpecials: g.unassessedSpecials },
    yongshin: { status: y.status, primaryAxis: y.primaryAxis, axes: y.axisCandidates,
      usefulCandidates: y.usefulCandidates, explanation: y.requiredExplanation,
      singleFinal: null, heesin: { status: 'not-evaluated' }, gisin: { status: 'not-evaluated' } },
    majorLuck: timed ? majorLuck : null,
    // Reuse the existing 입춘 boundary, dated 대운 and ten-year annual evidence.
    yearlyLuck: timed ? r.yearlyLuck : null,
    monthlyLuck: timed ? r.monthlyLuck : null,
    'ziwei.career': ziwei?.career ?? null,
    'ziwei.decades': ziwei?.decades ?? null,
  };
  const facts = Object.entries(values).filter(([, value]) => value !== null && value !== undefined)
    .map(([label, value]) => ({ id: `neo-education.${label}`, label, value }));
  const payload = { contextVersion: NEO_EDUCATION_CONTEXT_VERSION, asOf: now.toISOString(),
    birthTimeCertainty: certainty, timeScope: timed ? 'dated-luck' : 'provisional-natal-only',
    engine: { natal: SAJU_ENGINE_VERSION, policy: SAJU_POLICY_VERSION, calendar: TABLE_FINGERPRINT,
      daeun: DAEUN_POLICY_VERSION, ...authority }, facts, limitations };
  return createEngineFactSnapshot('saju', payload, { pillars, certainty }, { support: timed ? 'candidate' : 'pending' });
}

export function neoEducationPromptContext(snapshot: unknown) {
  const stored = readEngineFactSnapshot(snapshot, { system: 'saju' });
  if (!READABLE_CONTEXT_VERSIONS.has(stored.facts.contextVersion)) throw new Error('NEO_EDUCATION_CONTEXT_VERSION_INVALID');
  return { ...stored.facts, interpretationRules: NEO_EDUCATION_INTERPRETATION_RULES };
}
