import '../fixtures/free-fortune-node-clock.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cards, exploreCard } from '../fixtures/explore-cards.mjs';
import { isFree } from '../../lib/marketing/explore-view.mjs';
import { isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';

const shell = readFileSync('index.html', 'utf8');
const component = readFileSync('app/components/explore/ExploreCard.jsx', 'utf8');

test('Explore cards for baseline free readings use the free overlay rather than historical checkout prices', () => {
  for (const [href, key] of [
    ['/tarot/reunion/', 'tarot-reunion-reading'],
    ['/tarot/year/', 'tarot-year-fortune'],
    ['/tarot-ijik.html', 'tarot-ijik'],
    ['/destiny-compass/', 'destiny-compass-life-voyage'],
    ['/saju/animal-destiny/', 'animal-destiny-unlock'],
    ['/nakshatra/muhurta/', 'nakshatra-muhurta'],
    ['/nakshatra/compat/', 'nakshatra-compat'],
  ]) {
    assert.equal(isFreeFortuneFeatureKey(key), true);
    const found = cards.filter(card => card.href === href);
    assert.equal(found.length, 1, href);
    const [card] = found;
    assert.equal(card.fk, key);
    assert.deepEqual(card.now, { k: 'free' }, href);
    assert.equal(isFree(card, true), true, href);
  }
});

test('paid Explore cards retain payment and platform price metadata', () => {
  const key = 'tarot-mindscan';
  const paid = exploreCard(key);
  assert.equal(isFreeFortuneFeatureKey(key), false);
  assert.equal(paid.fk, key);
  assert.deepEqual(paid.now, { k: 'won', w: FEATURE_KEY_PRICE_TABLE[key].amountKRW });
  assert.equal(isFree(paid, true), false);
  // 안드로이드 가격 덮어쓰기와 가격 저장소가 읽는 표식을 카드가 그대로 단다.
  for (const mark of ['data-cd-play-price', 'data-cd-play-feature', 'data-catalog-won']) assert.ok(component.includes(mark), mark);
});

test('legacy and generated details agree on access and distinguish animal totem from the free animal reading', () => {
  const marketing = JSON.parse(readFileSync('lib/marketing/feature-marketing-copy.generated.json', 'utf8'));
  for (const [id, key] of [['openDestinyBias', 'destiny-bias-analyze'], ['openAnimalTotemModal', 'animal-totem-basic']]) {
    const line = shell.split('\n').find(line => line.includes(id + ":{featureId:'" + key + "'"));
    assert.ok(line, id);
    const text = JSON.stringify(marketing.items[key] || marketing.items[id]);
    assert.ok(text, key);
    for (const source of [line, text]) {
      if (id === 'openDestinyBias') {
        assert.match(source, /로그인.{0,10}무료/);
        assert.doesNotMatch(source, /5,000원|결제 확인 후|단건 결제/);
      } else {
        assert.match(source, /한 장·세 장·다섯 장/);
        assert.doesNotMatch(source, /3,000원/);
      }
    }
  }
  for (const key of ['animal-totem-basic','animal-totem-deep']) {
    assert.equal(isFreeFortuneFeatureKey(key), false);
    assert.equal(FEATURE_KEY_PRICE_TABLE[key].amountKRW, 5000);
  }
});

test('translated detail overlays cannot restore the retired charges', () => {
  for (const locale of ['en','ja','zh-cn','zh-tw','de','es','fr','hi','ms','nl','vi']) {
    const {featureMarketing} = JSON.parse(readFileSync('public/i18n/' + locale + '.json', 'utf8'));
    const bias = featureMarketing.openDestinyBias;
    const totem = featureMarketing.openAnimalTotemModal;
    assert.doesNotMatch(bias.faq[0].a, /5[,，]000/, locale);
    assert.doesNotMatch(totem.outline[0].detail, /3[,，]000/, locale);
    assert.match(bias.faq[0].a, /Free after signing in|ログインすれば無料|登录后免费|登入後可免費/u, locale);
  }
});
