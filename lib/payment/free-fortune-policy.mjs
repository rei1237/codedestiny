// The last free day is inclusive in Korea. This instant is the first paid millisecond.
export const FREE_FORTUNE_PROMO_EXPIRES_AT = '2027-02-13T00:00:00+09:00';
const promoExpiresAtMs = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);

// Five public readings have no purchasable product. Flower matching has been
// free since October. The four prompt tools produce no paid consultation.
const alwaysFreeKeys = new Set([
  'saju_brain_reading', 'human_design_reading', 'saju_natal_reading', 'saju_fun_shared', 'saju_daily_reading',
  'flower-fc', 'maya-prompt-generator', 'fortune-prompt-hub-generate', 'dream-prompt-generator', 'vedic_prashna_prompt',
]);

// The reviewed catalogue (including always-free keys), independent of the date.
export const FREE_FORTUNE_FEATURE_KEYS = Object.freeze([
  'saju-career-style', 'love-code', 'destiny_meeting_place', 'saju_brain_reading', 'human_design_reading',
  "destiny-compass-life-voyage",
  "destiny-bias-analyze",
  "destiny-compass-crossroads",
  "destiny-compass-future-sim",
  "premium-fpti-report",
  "daily-fortune-reading",
  "flower-fc",
  "olympus-fc",
  "saju_natal_reading",
  "saju_fun_shared",
  "saju_daily_reading",
  "section_compat",
  "rpt_quantumCard",
  "rpt_energyCoordCard",
  "rpt_villainCard",
  "rpt_healthReportCard",
  "rpt_specialCharmCard",
  "rpt_skillTreeCard",
  "rpt_secretHouseEntryCard",
  "animal-destiny-unlock",
  "tetogen_deep_report",
  "fun.quantumLotto.ritualReport",
  "ziwei_decade_luck",
  "ziwei_twelve_palaces",
  "ziwei_love_deep",
  "ziwei_symbolic_layer",
  "ziwei_life_yearly_flow",
  "ziwei-island-deep-report",
  "compat-ziwei-compatibility",
  "vedic_basic_reading",
  "astro_career_talent_deep",
  "astro_talent_attraction_deep",
  "astro_relationship_deep",
  "astro_growth_shadow_deep",
  "astro_basic_deep_pack",
  "astro_stellar_career_room",
  "astro_stellar_talent_room",
  "astro_stellar_relationship_room",
  "astro_stellar_growth_room",
  "astro_yearly_transit",
  "compat-astro-synastry",
  "compat-astro-direct-synastry",
  "sukuyo-extreme-t-relationship",
  "sukuyo-relationship-encyclopedia",
  "sukuyo-nature-deep-dive",
  "sukuyo-past-life-reading",
  "sukyo_yearly_fortune_unlock",
  "compat-sukuyo-compatibility",
  "premium-sukuyo-compat-extra",
  "nakshatra-basic-reading",
  "nakshatra-muhurta",
  "nakshatra-vvip-codex",
  "nakshatra-compat",
  "vedic-compatibility-per-use",
  "vedic_prashna_prompt",
  "nakshatra-lord-report",
  "nakshatra-dasha-map",
  // 2026-11-12 user decision: remaining non-LLM catalogue (no model call after payment).
  "physiognomy-compatibility",
  "physiognomy-pastlife-compatibility",
  "physiognomy-ogwan-mole-deep",
  "tarot-year-fortune",
  "tarot-reunion-reading",
  "tarot-crystal-soul-reading",
  "tarot-numerology-reading",
  "maya-prompt-generator",
  "tarot-ijik",
  "royal-tea-oracle",
  "ifa-oracle",
  "neville-meditation",
  "cosmic-soul-meditation",
  "openJuyukModal",
  "openKemetModal",
  "stonehenge-runes-single",
  "stonehenge-runes-triad",
  "stonehenge-runes-deep",
  "stonehenge-runes-yearly",
  "fortune-prompt-hub-generate",
  "dream-prompt-generator",
  "mbti-animal-compat"
]);
const canonical = new Map(FREE_FORTUNE_FEATURE_KEYS.map(key => [key.toLowerCase().replace(/_/g, '-'), key]));
const aliases = Object.freeze({
  traveldestiny: 'rpt_energyCoordCard', healthreport: 'rpt_healthReportCard',
  rpgcharacter: 'rpt_skillTreeCard', secrethouseepisodes: 'rpt_secretHouseEntryCard',
  stonehengerunes: 'stonehenge-runes-triad', openruneoracle: 'stonehenge-runes-triad',
});
export function normalizeFreeFortuneFeatureKey(raw) {
  const key = String(raw || '').trim().replace(/^unlock\./i, '').toLowerCase().replace(/_/g, '-');
  return canonical.get(key) || (Object.hasOwn(aliases, key) ? aliases[key] : '');
}

export function isFreeFortunePromoActive(now = Date.now()) {
  const time = typeof now === 'string' ? Date.parse(now) : now?.valueOf?.();
  return Number.isFinite(time) && time < promoExpiresAtMs;
}

export function resolveFreeFortuneAccessKey(raw, now = Date.now()) {
  const key = normalizeFreeFortuneFeatureKey(raw);
  return alwaysFreeKeys.has(key) || isFreeFortunePromoActive(now) ? key : '';
}

export function isFreeFortuneFeatureKey(raw, now = Date.now()) {
  return Boolean(resolveFreeFortuneAccessKey(raw, now));
}
