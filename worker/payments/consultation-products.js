import { YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { isChatFeatureKey } from '../../lib/fortune/chat-products.js';

export const PREPARED_PRODUCTS = Object.freeze({
  'sukuyo-compatibility-ai': 'sukuyo-compatibility-ai', 'nakshatra-ai-consultation': 'nakshatra-ai',
  'human-design-report': 'human-design-report', 'destiny-compass-deep-report': 'destiny-compass-ai',
  'relationship-boundary-test': 'relationship-boundary-test', 'premium-naming-prompt': 'naming-prompt',
  'heukwol-warning-consultation': 'heukwol', 'tarot-celestial-harmony': 'celestial-harmony',
  'saju_ai_question_prompt': 'fortune', 'karma-destiny-ai-consultation': 'karma-destiny-ai',
  'fortune-tea-house-tarot-consultation': 'fortune-tea-house', 'fortune-tea-house-tarot-five-consultation': 'fortune-tea-house',
  'fortune-tea-house-saju-consultation': 'fortune-tea-house', 'fortune-tea-house-saju-joint-consultation': 'fortune-tea-house',
  'fortune-tea-house-saju-compatibility-consultation': 'fortune-tea-house', 'fortune-tea-house-sukuyo-compatibility-consultation': 'fortune-tea-house',
  'master-love-codex': 'master-love-codex', 'master-love-codex-compat': 'master-love-codex',
  'fusion-fortune-consultation': 'fusion-fortune', 'ziwei-deep-pdf': 'ziwei-deep-report',
  'new-year-ai-consultation': 'new-year-ai',
  'life-book-ai-consultation': 'life-book-ai', 'life-fortune-ai-consultation': 'life-book-ai',
  'saju-compat-premium': 'saju-compat-premium', 'astrology-ai-consultation': 'astrology-ai',
  'vedic-ai-consultation': 'vedic-ai', 'ziwei-ai-consultation': 'ziwei-ai',
  'love-secret-ai-consultation': 'love-secret-ai', 'neo-operation-room-consultation': 'neo-operation-room',
});
export const INTENT_PRODUCTS = Object.freeze({
  "tarot-love-relationship": "loveTarot",
  "tarot-mindscan": "mindscan",
  "tarot-prompt-maker": "tarotOracleConsultation",
  "tarot-prompt-maker-standard": "tarotOracleConsultation",
  "tarot-prompt-maker-deep": "tarotOracleConsultation",
  "tarot-prompt-maker-master": "tarotOracleConsultation",
  "pet-saju-ai-consultation": "petSajuReport",
  "pet-compatibility-ai": "petCompatReport",
  "concept-nine-charm": "conceptConsult",
  "concept-money-bowl": "conceptConsult",
  "concept-marriage-secret": "conceptConsult",
  "concept-reunion-reading": "conceptConsult",
  "concept-success-path": "conceptConsult",
  "concept-saju-tier": "conceptConsult",
  "concept-crush-reading": "conceptConsult",
  "concept-slump-reading": "conceptConsult",
  "concept-noble-and-foe": "conceptConsult",
  "concept-egypt-oracle": "conceptConsult",
  "concept-feng-shui": "conceptConsult",
  "animal-totem-basic": "animal-totem",
  "animal-totem-deep": "animal-totem",
  "dream-psycho-analysis": "dreamPsychoAnalysis",
  astrology_ai_prompt_generator: "featureQuestionConsultation",
  ziwei_ai_prompt_generator: "featureQuestionConsultation",
  sukuyo_ai_prompt_generator: "featureQuestionConsultation",
  vedic_ai_prompt_generator: "featureQuestionConsultation",
  geomancy: "geomancyOracle",
  "yoga-guru-per-use": "yogaGuruCourse",
  "fortune-chat-consultation": "guardianPaidTurn",
});
export const canonicalPaidIntentFeatureKey = featureKey => featureKey === "openGeomancyOracle" ? "geomancy" : featureKey;

export function consultationChannel(order) {
  if (!order || order.purchaseType === 'GIFT' || order.pricingSnapshot?.fulfillmentType === 'service_pack') return '';
  const key = order.featureKey;
  if (key === YEONI_BEAUTY_PRODUCT.key) return 'beauty';
  if (key === 'neo-education-career') return 'education';
  if (isChatFeatureKey(key) && /^fc-[a-f0-9]{64}$/.test(order.requestId || '')) return 'fortune';
  if (String(key || '').startsWith('yeongnyangi-') && /^yn-[a-f0-9]{64}$/.test(order.requestId || '')) return 'fortune';
  if (Object.hasOwn(INTENT_PRODUCTS, canonicalPaidIntentFeatureKey(key))) return 'narrative';
  if (Object.hasOwn(PREPARED_PRODUCTS, key)) return 'prepared';
  return '';
}
