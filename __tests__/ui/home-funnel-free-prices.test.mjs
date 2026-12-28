import '../fixtures/free-fortune-node-clock.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { renderServiceCard } from '../../lib/marketing/yehwa-home.mjs';
import { FREE_PROMO_COPY_KO } from '../../lib/marketing/free-promo.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE, UNLOCK_PRODUCT_BY_FEATURE_KEY } from '../../worker/lib/paid-feature-registry.js';

// 2026-12-28: 홈의 가벼운 체험 목록이 빠졌다. 무료 판정·과거 가격 보존·유료 표기는 홈과 '모든 운세' 가 함께 쓰는 카드 렌더러에서 확인한다.
const productFor = key => FEATURE_KEY_PRICE_TABLE[key] || UNLOCK_PRODUCT_BY_FEATURE_KEY[key];
const fixture = (key, price) => ({ id: key, name: key, featureKey: key, href: '/fixture/', image: '/fixture.webp', price });
const PAID_ATTRS = ['data-cd-play-price', 'data-cd-play-feature', 'data-cd-play-kind', 'data-cd-price-key', 'data-price-krw', 'data-pvw-paid'];
function assertFree(card) {
  assert.equal(card.dataset.cdPriceFree, 'true');
  assert.ok(card.querySelector('.gk-card__badge--free'));
  assert.doesNotMatch(card.querySelector('.gk-card__meta').textContent, /\d원/);
  for (const attr of PAID_ATTRS) assert.equal(card.matches('[' + attr + ']') || card.querySelector('[' + attr + ']') !== null, false, `${attr} must not restore a paid label`);
}

test('free products render free without changing their historical price records', () => {
  for (const [key, amount] of [['flower-fc', 5000], ['destiny-bias-analyze', 5000], ['royal-tea-oracle', 3000]]) {
    assert.equal(isFreeFortuneFeatureKey(key), true, key);
    assert.equal(productFor(key).amountKRW, amount, `${key}: historical price remains intact`);
    // 레지스트리에 옛 금액이 남아 있어도 무료 정본이 이긴다.
    for (const price of ['무료', amount.toLocaleString('ko-KR') + '원']) assertFree(cardFor(fixture(key, price)));
  }
  assertFree(cardFor(fixture('unlock.flower_fc', '무료')));
});

test('light saju, daewun, guardian and actual AI products retain paid display', () => {
  for (const key of ['saju_lifetime_bundle', 'section_daewun', 'saju-guardian-unlock', 'fortune-chat-consultation']) {
    assert.equal(isFreeFortuneFeatureKey(key), false, key);
    const product = productFor(key);
    assert.ok(product?.amountKRW > 0, `${key}: existing paid product`);
    const label = product.amountKRW.toLocaleString('ko-KR') + '원';
    const card = cardFor(fixture(key, label));
    assert.equal(card.querySelector('.gk-card__meta').textContent, label, key);
    assert.equal(card.querySelector('[data-cd-play-price]').getAttribute('data-cd-play-feature'), key);
    assert.equal(card.dataset.cdPriceKey, key);
    assert.equal(card.dataset.cdPriceFree, undefined, key);
    assert.equal(card.querySelector('.gk-card__badge--free'), null, key);
    assert.throws(() => cardFor(fixture(key, '무료')), /Unrecognized free feature/, key);
  }
});

test('unknown keys never become free from a matching prefix', () => {
  const key = 'flower-fc-new-ai';
  assert.equal(isFreeFortuneFeatureKey(key), false);
  assert.throws(() => cardFor(fixture(key, '무료')), /Unrecognized free feature: flower-fc-new-ai/);
  assert.equal(cardFor(fixture(key, '5,000원')).dataset.cdPriceFree, undefined);
});

const registry = JSON.parse(readFileSync(new URL('../../lib/marketing/yehwa-home.generated.json', import.meta.url), 'utf8'));
const cardFor = item => JSDOM.fragment(renderServiceCard(item)).querySelector('a');

test('기본 무료 진입은 심화 별도를 표시하고 가격 재조회로 덮어쓰지 않는다', () => {
  for (const item of registry.filter(entry => entry.price === '무료 시작')) {
    const card = cardFor(item);
    assert.equal(card.querySelector('.gk-card__meta').textContent, '무료 시작 · 심화는 별도', item.id);
    assert.equal(card.dataset.cdPriceFree, 'true');
    assert.equal(card.dataset.cdPromoKey, undefined);
    assert.equal(card.querySelector('[data-cd-play-price]'), null);
    assert.equal(card.dataset.pvwPaid, undefined);
  }
});

test('기간 한정 무료만 종료 후 가격 복원 표식을 가지며 상시 무료와 구분된다', () => {
  for (const item of registry.filter(entry => entry.price === '무료')) {
    const limited = item.featureKey && !isFreeFortuneFeatureKey(item.featureKey, FREE_FORTUNE_PROMO_EXPIRES_AT);
    const card = cardFor(item);
    assert.equal(card.querySelector('.gk-card__badge--free').textContent, limited ? FREE_PROMO_COPY_KO.tileBadge : '무료', item.id);
    assert.equal(card.dataset.cdPromoKey, limited ? item.featureKey : undefined);
  }
  assert.throws(() => cardFor(fixture('unknown', '무료')), /Unrecognized free feature/);
});

test('기능 키가 없는 상점·읽을거리 등의 안내는 무료로 치환하지 않는다', () => {
  for (const item of registry.filter(entry => !entry.featureKey && !entry.price.startsWith('무료'))) {
    const card = cardFor(item);
    assert.equal(card.querySelector('.gk-card__meta').textContent, item.price, item.id);
    assert.equal(card.dataset.cdPriceFree, undefined);
    assert.equal(card.dataset.pvwPaid, undefined);
  }
});
