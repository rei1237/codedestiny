// 다시 열 때마다 현재 코드로 그리는 영구 해제형 상품의 문구 판(2026-12-16, docs/handoff/consultation-voice-overhaul-2026-12-15.md 2.4-6c).
// 1판 = 렌더러가 그리는 옛 글 그대로. 2판 = 렌더러 출력에 worker/lib/reading-edition-copy.js 의 새 문구를 입힌 글.
// 렌더러(계산·배치·옛 문구)는 고치지 않는다. 그래서 1판은 언제나 옛 글과 글자까지 같다.
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../payment/free-fortune-policy.mjs';

export const LEGACY_READING_EDITION = 1;
export const CURRENT_READING_EDITION = 2;

// 구매 기록이 이 시각 앞이면 1판이다. 무료 기간 동안 이 상품들의 새 낱개 구매는 FEATURE_NOW_FREE 로 막혀 있어
// (예외: saju-guardian-unlock 과 사주 묶음은 계속 팔린다 — 기준 전에 산 사람은 옛 판을 받는다)
// 지금 있는 구매는 전부 이 시각 앞이고, 2판 배포가 이 시각 전에만 나가면 옛 글을 산 사람이 새 글을 받지 않는다.
// 무료 기간을 늘려도 이 값을 앞당기지 않는다. 배포가 이 시각을 넘기면 배포 뒤 시각으로 미룬다.
export const READING_EDITION_CUTOFF = '2027-02-13T00:00:00+09:00';
export const PROMO_ENDS_BEFORE_CUTOFF = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) <= Date.parse(READING_EDITION_CUTOFF);

// 상품 → 같은 본문을 여는 옛 키·묶음 키(worker/routes/saju-section.js BIRTH_ALIAS_KEYS·BUNDLE_ALIAS_KEYS, worker/lib/saju-bundle-policy.js).
const BUNDLE = ['saju_lifetime_bundle'];
export const EDITIONED_READINGS = Object.freeze({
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
 * 구매 기록의 시각들로 판을 정한다. 기록이 없으면 산 적이 없는 사람이므로 새 판이다.
 * 기록이 있는데 시각을 모르거나 기준 앞이면 옛 판이다.
 * @param {Array<Date|string|number|null|undefined>} times 기록 하나마다 가장 이른 시각
 */
export function decideReadingEdition(times) {
  const cutoff = Date.parse(READING_EDITION_CUTOFF);
  const old = (times || []).some((value) => {
    const at = value === null || value === undefined || value === '' ? NaN : new Date(value).getTime();
    return !(at >= cutoff);
  });
  return old ? LEGACY_READING_EDITION : CURRENT_READING_EDITION;
}
