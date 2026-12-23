import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { catalogEntries, displayService, searchCatalog, inGroup } from '../../lib/marketing/explore-catalog.mjs';
import { fortuneReturnOffer } from '../../lib/marketing/fortune-return-offer.mjs';
import { FREE_FORTUNE_FEATURE_KEYS, FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import { listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';
import { liveFields } from '../../lib/cms/live-registry.mjs';
import { FOLDED_SERVICES, FREE_TOOLS } from '../../lib/catalog/service-discovery.mjs';

const read = path => readFileSync(new URL('../../'+path, import.meta.url), 'utf8');
const registry = JSON.parse(read('lib/marketing/yehwa-home.generated.json'));
const copy = JSON.parse(read('public/i18n/ko/catalog.json'));
const catalog = catalogEntries(registry, copy, Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT)-1);

test('같은 상품은 대표 카드 하나로 보이고, 옛 진입과 별도 액션은 보존한다', () => {
  const window = {};
  runInNewContext(read('js/core/service-registry.js'), { window });
  assert.deepEqual(JSON.parse(JSON.stringify(window.__cdServiceRegistry)), registry);
  const products = FLOW_V2 ? listHomeCatalog() : [];
  // 2026-12-22 지시: 같은 featureKey 의 옛 카드는 목록·검색에서 대표 카드 하나로 보인다(옛 주소·결제·기록은 유지).
  const represented = new Set(catalog.flatMap(row=>row.represents || []));
  const folded = Object.keys(FOLDED_SERVICES);
  assert.equal(new Set(catalog.map(row=>row.id)).size, catalog.length);
  assert.equal(catalog.length, registry.length-represented.size-folded.length+products.length+FREE_TOOLS.length);
  for (const row of registry) {
    const shown = catalog.some(x=>x.id===row.id);
    assert.equal(shown, !represented.has(row.id) && !folded.includes(row.id), row.id);
    if (!shown && represented.has(row.id)) assert.ok(catalog.some(x=>x.represents?.includes(row.id) && x.featureKey===row.featureKey), row.id);
  }
  // 대표 카드와 같은 featureKey 의 옛 카드가 나란히 보이지 않는다(FLOW 상품끼리는 보고서·질문처럼 다른 상품일 수 있다).
  const productKeys = new Set(catalog.filter(row=>row.represents).map(row=>row.featureKey));
  for (const row of registry.filter(row=>catalog.some(x=>x.id===row.id))) assert.ok(!productKeys.has(row.featureKey), row.id);
  for (const item of catalog) assert.match(item.href, /^\/(?!\/)/);
  for (const row of registry.filter(row=>!row.href && catalog.some(x=>x.id===row.id))) {
    assert.equal(catalog.find(x=>x.id===row.id).href,'/ggulggul/?action='+row.action);
  }
  for (const product of products) {
    const entry = catalog.find(x=>x.id===product.id);
    assert.equal(entry.won,product.price);
    assert.equal(entry.href,'/consultations/'+product.id+'/');
  }
});

test('무료 필터는 무료 시작과 행사 종료를 구분한다', () => {
  assert.equal(catalog.find(item=>item.id==='tarot').free,false);
  assert.ok(catalog.filter(item=>inGroup(item,'free')).every(item=>item.price==='무료'));
  const promo = registry.find(row=>row.id==='tarot-reunion');
  assert.equal(displayService(promo,FREE_FORTUNE_PROMO_EXPIRES_AT).free,false);
  assert.ok(searchCatalog(catalog,'무료').every(item=>item.free));
});

test('영냥이 상담은 유료 추천을 유지하고 무료 시작은 부분 이용을 알린다', () => {
  if (FLOW_V2) {
    const matches = searchCatalog(catalog, '영냥이');
    for (const id of ['saju-question','saju-reading']) {
      assert.ok(matches.some(item => item.id === id && item.purchasable && !item.free));
      assert.equal(liveFields['home.explore.pick.'+id].serviceId, id);
    }
  }
  for (const { id } of registry.filter(row => row.price === '무료 시작')) {
    const entry = catalog.find(item => item.id === id);
    assert.match(entry.price, /무료 시작.*심화 별도/);
    assert.ok(!entry.purchasable && !entry.free);
  }
});

test('행사 전용 가격은 한국 시간 경계에서 사라지고 판매·묶음·기존 구매 안내가 분리된다', () => {
  const end = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
  const promo = registry.find(row => row.id === 'tarot-reunion');
  assert.match(displayService(promo, end-1).priceLabel, /까지 무료$/);
  assert.equal(displayService(promo, null).price, '이용 조건 확인 중');
  assert.equal(displayService(promo, end).price, fortuneReturnOffer(promo.featureKey).amountKRW.toLocaleString('ko-KR')+'원');
  assert.equal(displayService(registry.find(row => row.id === 'dream'), end).free, true);
  for (const featureKey of FREE_FORTUNE_FEATURE_KEYS) {
    const offer = fortuneReturnOffer(featureKey);
    const entry = displayService({...promo,featureKey}, end);
    if (!offer) assert.ok(entry.free && !entry.priceLabel);
    else {
      assert.ok(!entry.free && !entry.price.includes('무료'));
      assert.equal(Boolean(entry.purchasable), offer.kind === 'sale');
      if (offer.kind === 'bundle') assert.match(entry.price, /포함/);
      if (offer.kind === 'owned') assert.match(entry.price, /기존 구매/);
    }
  }
});

test('주제·초성·띄어쓰기 검색과 검색 결과 없음', () => {
  for (const term of ['헤어진 사람','돈','시험','조심할 때','ㅅㅈ','연예운']) assert.ok(searchCatalog(catalog,term).length,term);
  assert.equal(searchCatalog(catalog,'흑 월 의 경 고')[0].id, FLOW_V2 ? 'year-caution' : 'heukwol');
  for (const term of ['constructor','__proto__']) assert.deepEqual(searchCatalog(catalog,term),[]);
  assert.equal(searchCatalog(catalog,'없는주제'.repeat(30)).length,0);
});

test('홈 CMS는 실제 추천 카드 ID를 사용하고 가격은 편집하지 않는다', () => {
  const rows = Object.entries(liveFields).filter(([key])=>key.startsWith('home.explore.'));
  assert.ok(rows.some(([,field])=>field.type==='image'));
  for (const [key,field] of rows) {
    assert.doesNotMatch(key,/price|amount|authority/i);
    if (field.type==='card') assert.ok(listHomeCatalog().some(item=>item.id===field.serviceId));
  }
});

test('운세마다 원본과 실제 표시 그림이 있으며 서로 다른 장면을 쓴다', () => {
  const variants = JSON.parse(read('app/components/explore-images.json'));
  const scenes = new Map();
  for (const item of catalog) {
    assert.ok(item.image, item.id);
    const file = path => readFileSync(new URL('../../public'+path, import.meta.url));
    const original = file(item.image);
    const thumb = variants[item.image] ? file(variants[item.image]) : original;
    // 현재 웹 홈에서 보여 주는 69개 서비스의 새 축소본과 기존 대체 경로를 함께 검증한다.
    if (FLOW_V2) {
      // 3:4 탐색 포스터(957d9bb2ec)는 그 자체가 축소본이라 변형 없이 그대로 보인다.
      assert.ok(variants[item.image] || item.image.startsWith('/images/posters/'), item.id);
      assert.ok(thumb.length <= 40000, item.id + ' thumbnail exceeds 40 kB');
      assert.equal(thumb.toString('ascii', 8, 12), 'WEBP', item.id);
    }
    for (const bytes of [original,thumb]) {
      const hash = createHash('sha256').update(bytes).digest('hex');
      assert.equal(scenes.get(hash) || item.id, item.id, item.id);
      scenes.set(hash,item.id);
    }
    if (['music','novel'].includes(item.id)) {
      assert.equal(item.image, '/feature-details/assets/'+item.id+'-320.webp');
    }
  }
});

test('넓은 인물 카드의 고밀도 그림은 같은 화면의 두 배 해상도이고 120kB 이하다', async () => {
  const { default: sharp } = await import('sharp');
  const variants = JSON.parse(read('app/components/explore-images.json'));
  const large = JSON.parse(read('app/components/explore-images-large.json'));
  assert.ok(Object.keys(large).length > 0);
  for (const [src, url] of Object.entries(large)) {
    const small = variants[src];
    assert.equal(url, small.replace('-320.webp', '-640.webp'));
    const thumbnail = await sharp(readFileSync(new URL('../../public' + small, import.meta.url))).metadata();
    const bytes = readFileSync(new URL('../../public' + url, import.meta.url));
    const card = await sharp(bytes).metadata();
    assert.deepEqual([thumbnail.width, thumbnail.height], [320, 213], src);
    assert.deepEqual([card.width, card.height], [640, 426], src);
    assert.ok(bytes.length <= 120000, src);
  }
});
