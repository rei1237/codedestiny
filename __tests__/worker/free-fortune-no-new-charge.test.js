/** @jest-environment node */
import { jest } from '@jest/globals';
import { FREE_FORTUNE_FEATURE_KEYS, isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
let sale, permanentHoney, perUseHoney;
beforeAll(async()=>{
 ({assertProductSaleOpen:sale}=await import('../../worker/payments/catalog.js'));
 ({unlockHoneyContent:permanentHoney}=await import('../../worker/lib/honey-unlocks.js'));
 ({unlockHoneyUse:perUseHoney}=await import('../../worker/lib/honey-per-use.js'));
});
const forbiddenStore=new Proxy({}, {get(){throw new Error('free content touched a debit store');}});
const firstPaidMillisecond = Date.parse('2027-01-01T00:00:00+09:00');
beforeEach(() => jest.spyOn(Date, 'now').mockReturnValue(firstPaidMillisecond - 1));
afterEach(() => jest.restoreAllMocks());

test('한국시간 12월 31일의 마지막 밀리초까지 무료이고 자정부터 원래 판매 정책을 적용한다', () => {
  for (const key of ['tarot-year-fortune', 'unlock.rpt_quantumCard', 'stonehengeRunes']) {
    expect(isFreeFortuneFeatureKey(key, firstPaidMillisecond - 1)).toBe(true);
    expect(isFreeFortuneFeatureKey(key, firstPaidMillisecond)).toBe(false);
    expect(isFreeFortuneFeatureKey(key, Number.NaN)).toBe(false);
  }
  jest.spyOn(Date, 'now').mockReturnValue(firstPaidMillisecond);
  expect(() => sale('tarot-year-fortune')).not.toThrow();
  expect(() => sale('rpt_quantumCard')).toThrow(expect.objectContaining({ code: 'PRODUCT_SALE_ENDED' }));
  expect(() => sale('tetogen_deep_report')).toThrow(expect.objectContaining({ code: 'PRODUCT_SALE_ENDED' }));
  for (const key of ['saju_brain_reading', 'human_design_reading', 'saju_natal_reading', 'saju_fun_shared', 'saju_daily_reading',
    'flower-fc', 'maya-prompt-generator', 'dream-prompt-generator', 'fortune-prompt-hub-generate', 'vedic_prashna_prompt']) {
    expect(isFreeFortuneFeatureKey(key, firstPaidMillisecond)).toBe(true);
    expect(() => sale(key)).toThrow(expect.objectContaining({ code: 'FEATURE_NOW_FREE' }));
  }
  for (const key of ['constructor', 'unknown', 'saju_lifetime_bundle', 'astrology-ai-consultation']) {
    expect(isFreeFortuneFeatureKey(key, firstPaidMillisecond - 1)).toBe(false);
    expect(isFreeFortuneFeatureKey(key, firstPaidMillisecond)).toBe(false);
  }
});
test.each([...FREE_FORTUNE_FEATURE_KEYS, 'stonehengeRunes', 'openRuneOracle'])('%s cannot initiate a new purchase or honey deduction',async featureKey=>{
 expect(()=>sale(featureKey)).toThrow();
 try{sale(featureKey);}catch(error){expect(error.code || error.payload?.code).toBe('FEATURE_NOW_FREE');}
 await expect(permanentHoney({userId:'user',productId:featureKey},forbiddenStore)).rejects.toMatchObject({status:409,payload:{code:'FEATURE_NOW_FREE'}});
 await expect(perUseHoney({userId:'user',product:{featureKey}},forbiddenStore)).rejects.toMatchObject({status:409,payload:{code:'FEATURE_NOW_FREE'}});
});
test.each(['section_summary','section_daewun','saju_lifetime_bundle','allPaidSaju','saju-guardian-unlock','premiumDivinationPack','yeongnyangi-prashna-v1','astrology-ai-consultation','human-design-report'])('%s never becomes free by category or bundle',key=>expect(isFreeFortuneFeatureKey(key)).toBe(false));

test('Static Human Design guide is distinct from paid AI report and paid saju sections',()=>{
 expect(isFreeFortuneFeatureKey('human_design_reading')).toBe(true);
 expect(isFreeFortuneFeatureKey('saju_brain_reading')).toBe(true);
 for(const key of ['human-design-report','section_summary','section_daewun','saju_lifetime_bundle']) expect(isFreeFortuneFeatureKey(key)).toBe(false);
});

test('Deterministic voyage and bias are exact free keys without making AI or light saju free',()=>{
 expect(FREE_FORTUNE_FEATURE_KEYS).toHaveLength(84);
 for(const key of ['destiny-compass-life-voyage','destiny-bias-analyze']) expect(isFreeFortuneFeatureKey(key)).toBe(true);
 for(const key of ['destiny-compass-deep-report','saju-guardian-unlock','section_summary','section_daewun','saju_lifetime_bundle']) expect(isFreeFortuneFeatureKey(key)).toBe(false);
});

// 2026-11-12 C1: 남은 비LLM 상품 22종은 무료, LLM 상담·라이트 사주·대운·묶음·수호신은 계속 유료.
test.each(["physiognomy-compatibility","physiognomy-pastlife-compatibility","physiognomy-ogwan-mole-deep","tarot-year-fortune","tarot-reunion-reading","tarot-crystal-soul-reading","tarot-numerology-reading","tarot-ijik","maya-prompt-generator","fortune-prompt-hub-generate","dream-prompt-generator","royal-tea-oracle","ifa-oracle","openJuyukModal","openKemetModal","neville-meditation","cosmic-soul-meditation","stonehenge-runes-single","stonehenge-runes-triad","stonehenge-runes-deep","stonehenge-runes-yearly","mbti-animal-compat"])("C1 non-LLM %s is free",key=>expect(isFreeFortuneFeatureKey(key)).toBe(true));
test.each(["section_summary","section_daewun","saju_lifetime_bundle","saju-guardian-unlock","tarot-mindscan","tarot-love-relationship","fortune-tea-house-tarot-consultation","dream-psycho-analysis"])("C1 keeps %s paid",key=>expect(isFreeFortuneFeatureKey(key)).toBe(false));

test('행사 종료 시 개별 판매 가격과 라이트 적용 범위가 84개 키의 안내와 일치한다', async () => {
  const { resolveProduct } = await import('../../worker/payments/catalog.js');
  const { fortuneReturnOffer } = await import('../../lib/marketing/fortune-return-offer.mjs');
  Date.now.mockReturnValue(firstPaidMillisecond);
  const counts = { free:0, sale:0, bundle:0, owned:0, light:0 };
  const prices = {};
  for (const featureKey of FREE_FORTUNE_FEATURE_KEYS) {
    const offer = fortuneReturnOffer(featureKey);
    counts[offer?.kind || 'free']++;
    if (!offer) {
      expect(() => sale(featureKey)).toThrow(expect.objectContaining({ code:'FEATURE_NOW_FREE' }));
    } else if (offer.kind === 'sale') {
      expect(() => sale(featureKey)).not.toThrow();
      const product = resolveProduct({ featureKey });
      expect(product.priceKRW).toBe(offer.amountKRW);
      if (product.lightFortune) counts.light++;
      prices[product.priceKRW] = (prices[product.priceKRW] || 0) + 1;
    } else if (featureKey !== 'ziwei-island-deep-report') {
      expect(() => sale(featureKey)).toThrow(expect.objectContaining({ code:'PRODUCT_SALE_ENDED' }));
    }
  }
  expect(counts).toEqual({ free:10, sale:61, bundle:10, owned:3, light:60 });
  expect(prices).toEqual({ 3000:11, 5000:50 });
});
