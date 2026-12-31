import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { catalogEntries, conceptEntries, displayService, exploreOnlyEntries, searchCatalog, inGroup } from '../../lib/marketing/explore-catalog.mjs';
import { fortuneReturnOffer } from '../../lib/marketing/fortune-return-offer.mjs';
import { FREE_FORTUNE_FEATURE_KEYS, FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import { listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { conceptCatalogItems } from '../../lib/concept-consult/catalog.mjs';
import { PUBLIC_CONCEPT_IDS } from '../../lib/concept-consult/flags.mjs';
import { getConceptProduct } from '../../lib/concept-consult/registry.mjs';
import { readOpenConcepts } from '../../js/core/question-shelf.mjs';
import { ONE_QUESTION_HREF } from '../../lib/marketing/one-question-entry.mjs';
import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';
import { liveFields } from '../../lib/cms/live-registry.mjs';
import { CONCERNS, DIRECT_SERVICES, EXPLORE_CONCEPTS, EXPLORE_FOLDS, EXPLORE_MASTERS, EXPLORE_NEEDS, EXPLORE_TOPICS, FREE_TOOLS } from '../../lib/catalog/service-discovery.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';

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
  const productKeys = new Set(products.map(product=>product.legacy.productId));
  const represented = new Set(registry.filter(row=>productKeys.has(row.featureKey)).map(row=>row.id));
  // 2026-12-28 둘러보기 통합: 같은 상품이거나 깊이만 다른 카드는 대표 하나로 접는다.
  const folded = Object.keys(EXPLORE_FOLDS);
  const all = [...registry, ...products, ...FREE_TOOLS, ...DIRECT_SERVICES].map(row=>row.id);
  assert.equal(new Set(catalog.map(row=>row.id)).size, catalog.length);
  assert.deepEqual(catalog.map(row=>row.id).sort(), all.filter(id=>!represented.has(id) && !folded.includes(id)).sort());
  for (const [from,to] of Object.entries(EXPLORE_FOLDS)) assert.ok(catalog.find(row=>row.id===to)?.represents.includes(from), from);
  for (const row of registry) {
    const shown = catalog.some(x=>x.id===row.id);
    assert.equal(shown, !represented.has(row.id) && !folded.includes(row.id), row.id);
    if (represented.has(row.id)) assert.ok(catalog.some(x=>x.represents?.includes(row.id) && x.featureKey===row.featureKey), row.id);
  }
  // 한 상품은 카드 하나다.
  const keys = catalog.map(row=>row.featureKey).filter(Boolean);
  assert.deepEqual(keys.filter((key,i)=>keys.indexOf(key)!==i), []);
  const hrefs = catalog.map(row=>row.href);
  assert.deepEqual(hrefs.filter((href,i)=>hrefs.indexOf(href)!==i), []);
  for (const item of catalog) assert.match(item.href, /^\/(?!\/)/);
  for (const row of registry.filter(row=>!row.href && catalog.some(x=>x.id===row.id))) {
    assert.equal(catalog.find(x=>x.id===row.id).href,'/ggulggul/?action='+row.action);
  }
  for (const product of products.filter(product=>!folded.includes(product.id))) {
    const entry = catalog.find(x=>x.id===product.id);
    assert.equal(entry.won,product.price);
    assert.equal(entry.consultHref,'/consultations/'+product.id+'/');
    assert.equal(entry.price,product.price.toLocaleString('ko-KR')+'원'+(product.deep ? '부터' : ''));
  }
});

test('무료 필터는 무료 시작과 행사 종료를 구분한다', () => {
  assert.equal(catalog.find(item=>item.id==='tarot').free,false);
  assert.ok(catalog.filter(item=>inGroup(item,'free')).every(item=>item.price==='무료' || item.id==='mini-games'));
  for (const id of ['manse','famous-saju','luck-sync-diary','novel']) assert.ok(catalog.find(item=>item.id===id).free, id);
  const promo = registry.find(row=>row.id==='tarot-reunion');
  assert.equal(displayService(promo,FREE_FORTUNE_PROMO_EXPIRES_AT).free,false);
  assert.ok(searchCatalog(catalog,'무료').every(item=>item.free));
});

test('영냥이 상담은 유료 추천을 유지하고 무료 시작은 부분 이용을 알린다', () => {
  if (FLOW_V2) {
    const matches = searchCatalog(catalog, '영냥이');
    for (const id of ['saju-reading']) {
      assert.ok(matches.some(item => item.id === id && item.purchasable && !item.free));
      assert.equal(liveFields['home.explore.pick.'+id].serviceId, id);
    }
  }
  for (const { id } of [...registry, ...DIRECT_SERVICES].filter(row => row.price === '무료 시작')) {
    const entry = catalog.find(item => item.id === id);
    assert.match(entry.price, /무료 시작.*심화 별도/);
    assert.ok(!entry.purchasable && !entry.free && entry.freeStart);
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

test('둘러보기 카드는 주제·담당·필요한 것이 정해진 값이고 고민마다 고를 것이 있다', () => {
  const ids = new Set(catalog.map(row=>row.id));
  const topics = new Set([...EXPLORE_TOPICS.map(topic=>topic.id), 'read']);
  for (const row of catalog) {
    // 이용권 안내는 운세가 아니라 검색에서만 나온다.
    if (row.kind === 'pass') { assert.deepEqual(row.topicIds, [], row.id); continue; }
    assert.ok(row.topicIds.length && row.topicIds.every(id=>topics.has(id)), row.id);
    assert.ok(row.by.every(id=>EXPLORE_MASTERS[id]), row.id);
    assert.ok(row.need === 'birth' || row.need in EXPLORE_NEEDS, row.id);
    assert.ok(row.question && row.displayName && row.method && row.color, row.id);
  }
  const questions = catalog.map(row=>row.question);
  assert.deepEqual(questions.filter((question,i)=>questions.indexOf(question)!==i), []);
  for (const topic of EXPLORE_TOPICS) assert.ok(catalog.filter(row=>row.topicIds.includes(topic.id)).length >= 4, topic.id);
  for (const concern of CONCERNS) for (const id of concern.items) assert.ok(ids.has(id), concern.id+' '+id);
});

test('새로 넣은 서비스의 유료 금액은 가격 정본과 같다', () => {
  for (const item of DIRECT_SERVICES.filter(item=>item.price.includes('원'))) {
    const row = FEATURE_KEY_PRICE_TABLE[item.featureKey];
    assert.ok(row, item.id);
    assert.equal(Number(item.price.replace(/[^0-9]/g,'')), Number(row.amountKRW ?? row.priceKRW ?? row.price ?? row), item.id);
  }
});

test('질문형 상담은 허용한 것만 따로 나오고 이름·질문·가격은 원본을 읽는다', () => {
  const conceptCopy = JSON.parse(read('public/i18n/ko/concept.json'));
  // 스테이징은 모든 질문형 상담 화면을 만든다. 그때도 판매 승인이 없는 상품은 카드가 되지 않는다.
  const entries = conceptEntries(conceptCopy, conceptCatalogItems(true));
  assert.deepEqual(entries.map(row=>row.id).sort(), Object.keys(EXPLORE_CONCEPTS).sort());
  assert.ok(!entries.some(row=>row.id==='egypt-oracle'));
  // 운영에 공개된 상품은 빠짐없이 카드가 있다. 판매를 확인하기 전 목록에는 하나도 섞이지 않는다.
  // 판매를 마친 상품은 화면만 남고 카드는 없다.
  assert.deepEqual(PUBLIC_CONCEPT_IDS.filter(id=>!getConceptProduct(id)?.retired && !entries.some(row=>row.id===id)), []);
  assert.ok(catalog.every(row=>!row.concept && !row.featureKey?.startsWith('concept-')));
  for (const row of entries) {
    const priced = FEATURE_KEY_PRICE_TABLE[row.featureKey];
    assert.equal(row.won, Number(priced.amountKRW ?? priced.priceKRW ?? priced.price ?? priced), row.id);
    assert.ok(row.name && row.question && row.desc && row.imagePosition && row.color, row.id);
    assert.ok(row.topicIds.every(id=>EXPLORE_TOPICS.some(topic=>topic.id===id)) && row.by.every(id=>EXPLORE_MASTERS[id]), row.id);
    assert.ok(readFileSync(new URL('../../public'+row.image, import.meta.url)).length <= 40000, row.id);
    assert.ok(!catalog.some(item=>item.id===row.id || item.question===row.question), row.id);
  }
  for (const term of ['풍수','인테리어','가구 배치']) assert.equal(searchCatalog([...entries,...catalog],term)[0].id,'feng-shui',term);
});

test('한 질문 상담은 둘러보기에만 더하고 가격은 등록소의 가장 낮은 금액을 읽는다', () => {
  const [item, ...rest] = exploreOnlyEntries();
  assert.equal(rest.length, 0);
  assert.equal(item.href, ONE_QUESTION_HREF);
  const lowest = Math.min(...Object.entries(FEATURE_KEY_PRICE_TABLE).filter(([key,row])=>key.startsWith('fortune-chat-one-question-') && row.saleEnabled).map(([,row])=>row.amountKRW));
  assert.equal(FEATURE_KEY_PRICE_TABLE[item.featureKey].amountKRW, lowest);
  assert.equal(item.price, lowest.toLocaleString('ko-KR')+'원부터');
  assert.ok(item.purchasable && !item.free);
  assert.ok(item.topicIds.every(id=>EXPLORE_TOPICS.some(topic=>topic.id===id)) && item.by.every(id=>EXPLORE_MASTERS[id]));
  // 홈 검색(HomeGateSearch)은 이 상품을 스스로 보여 준다. 목록에 섞이면 두 번 나온다.
  assert.ok(!catalog.some(row=>row.id===item.id || row.href===item.href || row.question===item.question));
  assert.equal(item.webOnly, true);
});

test('질문형 상담은 웹에서 판매가 열린 것만 보인다', async () => {
  const view = (body, { app = false, page = true } = {}) => {
    const calls = [];
    return { calls, AbortController, setTimeout, clearTimeout, __cdAppContext:{ isApp:() => app },
      fetch:async url => { calls.push(url); if (body === null) throw new Error('offline');
        return url.endsWith('/status') ? { ok:true, json:async () => body } : { ok:page }; } };
  };
  const known = ['feng-shui'];
  assert.deepEqual(await readOpenConcepts(known, view({ open:['feng-shui','success-path'] })), ['feng-shui']);
  for (const closed of [view({ open:[] }), view(null), view({}), view({ open:['feng-shui'] }, { page:false })])
    assert.deepEqual(await readOpenConcepts(known, closed), []);
  const app = view({ open:['feng-shui'] }, { app:true });
  assert.deepEqual(await readOpenConcepts(known, app), []);
  assert.deepEqual(app.calls, []);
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
  for (const item of [...catalog, ...exploreOnlyEntries()]) {
    assert.ok(item.image, item.id);
    const file = path => readFileSync(new URL('../../public'+path, import.meta.url));
    const original = file(item.image);
    const thumb = variants[item.image] ? file(variants[item.image]) : original;
    // 둘러보기 카드의 새 축소본과 기존 대체 경로를 함께 검증한다.
    if (FLOW_V2) {
      // 카드 그림(scripts/images/build-explore-art.mjs)은 그 자체가 축소본이라 변형 없이 그대로 보인다. 사물 포스터는 가리키지 않는다.
      assert.ok(item.kind === 'pass' ? variants[item.image] : item.image === `/images/explore/cards/${item.id}-320.webp`, item.id);
      assert.ok(thumb.length <= 40000, item.id + ' thumbnail exceeds 40 kB');
      assert.equal(thumb.toString('ascii', 8, 12), 'WEBP', item.id);
    }
    for (const bytes of [original,thumb]) {
      const hash = createHash('sha256').update(bytes).digest('hex');
      assert.equal(scenes.get(hash) || item.id, item.id, item.id);
      scenes.set(hash,item.id);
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
