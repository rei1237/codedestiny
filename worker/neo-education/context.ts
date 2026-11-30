import { calculateScreenSaju } from '../yeongnyangi/fortune/saju/runtime';
import type { BirthProfile } from '../yeongnyangi/fortune/shared/contracts';
import { projectApprovedGyeokguk } from '../../lib/saju/gyeokguk-authority.mjs';
import { SAJU_ENGINE_VERSION, SAJU_POLICY_VERSION, TABLE_FINGERPRINT, DAEUN_POLICY_VERSION } from '../../lib/korean-calendar/index.js';
import { createEngineFactSnapshot, readEngineFactSnapshot } from '../lib/engine-fact-snapshot.js';

export const NEO_EDUCATION_CONTEXT_VERSION = 'neo-education-context-v1';
type Certainty = 'known' | 'approximate' | 'unknown';
export const NEO_EDUCATION_INTERPRETATION_RULES = Object.freeze([
  '서버가 계산하고 저장한 명식과 근거만 사용합니다. 생년월일로 사주를 다시 계산하지 않습니다.',
  '오행 수량·일간·하나의 십성만으로 학업 능력이나 직업을 결정하지 않습니다. 월령·통근·전체 구조를 함께 설명합니다.',
  '격국·용신은 저장된 상태와 근거를 따릅니다. 후보·보류·미평가를 확정으로 바꾸지 않습니다.',
  '불확실한 시주를 만들어 내지 않습니다. 시각 미상·추정이면 정밀한 대운·세운·월운 해석을 하지 않습니다.',
  '전통 해석과 실제 학습·진로 정보를 별도 근거로 구분합니다. 명리 근거로 교육 정보의 정확성을 증명하지 않습니다.',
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
  if (stored.facts.contextVersion !== NEO_EDUCATION_CONTEXT_VERSION) throw new Error('NEO_EDUCATION_CONTEXT_VERSION_INVALID');
  return { ...stored.facts, interpretationRules: NEO_EDUCATION_INTERPRETATION_RULES };
}
