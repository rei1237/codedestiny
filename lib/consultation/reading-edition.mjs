// 다시 열 때마다 현재 코드로 그리는 영구 해제형 상품의 문구 판(2026-12-16, docs/handoff/consultation-voice-overhaul-2026-12-15.md 2.4-6c).
// 1판 = 렌더러가 그리는 옛 글 그대로. 2판부터 = 렌더러 출력에 그 판의 문구(worker/lib/reading-edition-rules.js)를 입힌 글.
// 렌더러(계산·배치·옛 문구)는 고치지 않는다. 그래서 1판은 언제나 옛 글과 글자까지 같다.
export const LEGACY_READING_EDITION = 1;

// 판과 그 판을 팔기 시작하는 시각. 구매 기록이 있으면 가장 이른 구매 때 팔던 판을, 없으면 가장 새 판을 준다.
// 🔴 startsAt 은 그 판을 실은 배포가 끝난 시각보다 앞서면 안 된다. 앞서면 그 사이에 옛 글을 산 사람의 글이 배포 뒤에 바뀐다.
//    늦으면 그 사이에 산 사람이 한 판 전 글을 볼 뿐이다. 배포가 끝난 줄의 시각은 더 고치지 않는다.
// 새 판은 아래에 한 줄을 더한다(예: { edition: 4, startsAt: '2027-01-10T00:00:00+09:00' }).
export const READING_EDITIONS = Object.freeze([
  Object.freeze({ edition: 2, startsAt: '2026-12-17T15:00:00+09:00' }),
  // 3판 = 본명숙을 음력 월숙표로 정하는 판(2026-12-17 사용자 승인). 2차 배포(2026-12-18) 완료 예상 시각 뒤로 맞춘 시각이다. 배포가 끝나면 이 줄도 고치지 않는다.
  Object.freeze({ edition: 3, startsAt: '2026-12-18T15:00:00+09:00' }),
  // 4판 = 3차 배포(고정 문구 결과)의 판정 정정(2026-12-18, docs/handoff/innate-temperament-first-2026-12-17.md 3-1).
  // 🔴 임시 시각이다. 3차 배포 직전에 메인 세션이 배포가 끝나는 시각 뒤로 정한다(앞서면 그 사이에 산 사람의 글이 바뀐다).
  Object.freeze({ edition: 4, startsAt: '2026-12-24T15:00:00+09:00' }),
]);
export const CURRENT_READING_EDITION = READING_EDITIONS[READING_EDITIONS.length - 1].edition;

/** 이 판부터 숙요의 본명숙을 음력 월숙표로 정한다(worker/lib/reading-edition.js editionMansionRule). */
export const LUNAR_MANSION_EDITION = 3;

/** 이 판부터 사주 카드(헬스·퀀텀·매력·에너지 등)의 틀렸던 판정을 고친 계산으로 그린다(worker/lib/saju-section/report.js fixedJudgement). */
export const STATIC_JUDGEMENT_EDITION = 4;
/** 판으로 판정 계산까지 가르는 사주 카드. 라우트가 판을 먼저 정해 렌더러에 넘긴다(worker/lib/reading-edition.js renderInEdition). */
export const FIXED_JUDGEMENT_READINGS = Object.freeze(['rpt_healthReportCard', 'rpt_quantumCard', 'rpt_specialCharmCard', 'rpt_energyCoordCard', 'animal-destiny-unlock', 'section_summary']);

// 상품 → 같은 본문을 여는 옛 키·묶음 키(worker/routes/saju-section.js BIRTH_ALIAS_KEYS·BUNDLE_ALIAS_KEYS, worker/lib/saju-bundle-policy.js).
const BUNDLE = ['saju_lifetime_bundle'];
export const EDITIONED_READINGS = Object.freeze({
  // 종합 사주(라이트 사주 풀이). 묶음 행과 옛 계정 해금 키(saju.fullReading, worker/lib/content-unlocks.js)로도 연다(3-1b).
  section_summary: [...BUNDLE, 'saju.fullReading'],
  rpt_quantumCard: BUNDLE,
  rpt_energyCoordCard: [...BUNDLE, 'allPaidSaju', 'travelDestiny'],
  rpt_villainCard: BUNDLE,
  rpt_healthReportCard: [...BUNDLE, 'allPaidSaju', 'healthReport'],
  rpt_specialCharmCard: BUNDLE,
  rpt_skillTreeCard: [...BUNDLE, 'allPaidSaju', 'rpgCharacter'],
  rpt_secretHouseEntryCard: [...BUNDLE, 'allPaidSaju', 'secretHouseEpisodes'],
  'animal-destiny-unlock': BUNDLE,
  tetogen_deep_report: [...BUNDLE, 'tetogenDeepReport', 'openTetogenDeepReport'],
  'saju-guardian-unlock': ['openSajuGuardianPage', 'openSajuAnimalPage', 'saju_guardian'],
  astro_career_talent_deep: [],
  astro_talent_attraction_deep: [],
  astro_relationship_deep: [],
  astro_growth_shadow_deep: [],
  astro_stellar_career_room: [],
  astro_stellar_talent_room: [],
  astro_stellar_relationship_room: [],
  astro_stellar_growth_room: [],
  astro_yearly_transit: [],
  ziwei_decade_luck: ['ziwei.decadeLuck'],
  ziwei_twelve_palaces: ['ziwei.twelvePalaces'],
  ziwei_love_deep: ['ziwei.loveDeep'],
  ziwei_symbolic_layer: ['ziwei.symbolicLayer'],
  ziwei_life_yearly_flow: ['ziwei.lifeYearlyFlow'],
  'sukuyo-nature-deep-dive': [],
  'sukuyo-relationship-encyclopedia': [],
  'sukuyo-extreme-t-relationship': ['extreme-t-relationship-circuit'],
  sukyo_yearly_fortune_unlock: [],
  'sukuyo-past-life-reading': [],
  // 숙요 기본 궁합(회당). 4판부터 두 사람의 타고난 결을 먼저 둔다(3-3). 정밀 확장(premium-sukuyo-compat-extra)은 글이 바뀌지 않아 넣지 않는다.
  'compat-sukuyo-compatibility': [],
  'nakshatra-vvip-codex': [],
  vedic_basic_reading: [],
});

export const isEditionedReading = (featureKey) => Object.hasOwn(EDITIONED_READINGS, String(featureKey || ''));

/** 구매 기록을 찾을 키 전부. 하이픈·밑줄과 'unlock.' 접두 꼴까지 편다. */
export function readingEvidenceKeys(featureKey) {
  const base = [featureKey, ...(EDITIONED_READINGS[featureKey] || [])];
  return [...new Set(base.flatMap((key) => [key, key.replace(/_/g, '-'), key.replace(/-/g, '_')]).flatMap((key) => [key, `unlock.${key}`]))];
}

/**
 * 구매 기록의 시각들로 판을 정한다. 기록이 없으면 산 적이 없는 사람이므로 가장 새 판이다.
 * 기록이 있으면 가장 이른 구매 때 팔던 판이고, 시각을 모르는 기록이 하나라도 있으면 1판이다.
 * @param {Array<Date|string|number|null|undefined>} times 기록 하나마다 가장 이른 시각
 * @param {ReadonlyArray<{ edition: number, startsAt: string }>} [editions] 이른 판부터
 * @returns {number}
 */
export function decideReadingEdition(times, editions = READING_EDITIONS) {
  if (!times?.length) return editions[editions.length - 1].edition;
  const first = Math.min(...times.map((value) => (value === null || value === undefined || value === '' ? NaN : new Date(value).getTime())));
  return editions.reduce((sold, { edition, startsAt }) => (first >= Date.parse(startsAt) ? edition : sold), LEGACY_READING_EDITION);
}
