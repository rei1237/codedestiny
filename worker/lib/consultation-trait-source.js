// 상담을 시작할 때 막 계산한 원본 차트를 성향 프로필 2판으로 바꾼다(2026-12-17, docs/context/trait-first.md).
// 여러 상품의 저장본은 차트를 줄여 담으므로, 프로필은 계산한 그 자리에서 한 번만 만든다.
// 🔴 던지지 않는다. 만들 수 없는 체계는 null 이고, 성향이 빠져도 상담은 나간다.
import { toNatalReadingChart } from './astro-basic-deep-report.js';
import { natalMansionFromSukuyo } from './natal-mansion.js';
import { SIGN_LORDS } from './vedic-derived-calculations.js';
import { humanDesignTraitProfileV2, sajuTraitProfileV2, sukuyoTraitProfileV2, tarotTraitProfileV2, vedicTraitProfileV2, westernTraitProfileV2, ziweiTraitProfileV2 } from './trait-profile/index.js';

const signIndex = (longitude) => (Number.isFinite(longitude) ? Math.floor((((longitude % 360) + 360) % 360) / 30) : null);
const daySigns = (first, last) => Object.fromEntries(Object.keys(first?.planets || {}).map((body) => [body, [signIndex(first.planets[body]?.longitude), signIndex(last?.planets?.[body]?.longitude)]]));

/**
 * 원본 차트 하나 → 2판 프로필.
 * @param {'saju'|'ziwei'|'western'|'astrology'|'vedic'|'sukuyo'|'tarot'|'humanDesign'|string} system
 * @param {any} source saju: {pillars, sajuAuthority?, timeUnknown?} · ziwei/vedic: 계산 결과 그대로 · tarot: {cards:[{code, orientation, key}]}
 *   vedic: 생시를 모르면 moonRange(그날 처음과 끝의 달 항성 황경)를 함께 줄 수 있다.
 *   western: 스위스 차트. 시각을 하나로 정하지 못한 출생은 {chart, later, timeUnknown:true}(그 범위의 처음과 끝). chart 가 정오이면 earlier 로 그날의 처음을 따로 준다.
 */
export function systemTraitProfile(system, source) {
  if (!source || typeof source !== 'object') return null;
  try {
    if (system === 'saju') return sajuTraitProfileV2(source);
    if (system === 'ziwei') return ziweiTraitProfileV2(source);
    if (system === 'vedic') return vedicTraitProfileV2(source, source.moonRange ? { moonRange: source.moonRange } : undefined);
    // 음력 월숙표로 정한 본명숙만 받는다. 표 밖의 날짜나 옛 산출법의 숙은 null 이다. 교차 일치에서는 베다와 한 근거로 센다(TRAIT_LINEAGE).
    if (system === 'sukuyo') return sukuyoTraitProfileV2(natalMansionFromSukuyo(source));
    if (system === 'humanDesign') return humanDesignTraitProfileV2(source);
    if (system === 'tarot') return tarotTraitProfileV2(source);
    if (system === 'western' || system === 'astrology') {
      const chart = source.chart || source, timeUnknown = source.timeUnknown === true;
      return westernTraitProfileV2({ chart: toNatalReadingChart(chart, !timeUnknown), timeUnknown, ...(source.later ? { daySigns: daySigns(source.earlier || chart, source.later) } : {}) });
    }
  } catch { /* 이 체계의 성향만 뺀다 */ }
  return null;
}

/**
 * getSwissVedicPlanets 결과를 베다 프로필 입력으로 바꾼다. 다시 계산하지 않는다.
 * 행성에 별자리 이름을 싣지 않아 요가는 판정하지 않는다(연소 자료가 없다).
 * @param {any} swiss @param {{timeUnknown?:boolean, moonRange?:number[]|null}} [options]
 */
export function vedicTraitSource(swiss, { timeUnknown = false, moonRange = null } = {}) {
  const rising = timeUnknown ? null : signIndex(swiss.ascendantSidereal);
  return { planets: Object.entries(swiss.planets || {}).map(([name, longitude]) => ({ name, longitude })),
    houses: rising === null ? [] : [{ house: 1, lord: SIGN_LORDS[rising] }], lagna: { longitude: rising === null ? undefined : swiss.ascendantSidereal },
    calculationMeta: timeUnknown ? { unavailableReason: 'birth-time-missing' } : {}, moonRange };
}

/** 계산기에 건네는 귀. 계산이 끝난 원본을 받아 바로 프로필로 바꿔 둔다. 계산 결과는 건드리지 않는다. */
export function collectTraitProfiles() {
  const found = new Map();
  return {
    onTraitSource(system, source) {
      const profile = systemTraitProfile(system, source);
      if (profile) found.set(system === 'astrology' ? 'western' : system, profile);
    },
    /** 순서는 동점일 때의 우선순위다. */
    profiles: (order = ['saju', 'ziwei', 'western', 'vedic', 'sukuyo', 'tarot']) => order.map((system) => found.get(system)).filter(Boolean),
  };
}
