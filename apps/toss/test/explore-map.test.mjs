import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {buildExploreCards} from '../scripts/build-explore-cards.mjs';
import {exploreMap,exploreKey} from '../src/explore-map.mjs';
import {exploreCard,priceLabel} from '../src/explore-cards.mjs';
import {directory} from '../src/home-directory.ts';
import {exploreCards} from '../../../lib/marketing/explore-cards.mjs';
import {METHOD_GROUPS,TOPIC_IDS} from '../../../lib/marketing/explore-view.mjs';
import {FREE_FORTUNE_PROMO_EXPIRES_AT,isFreeFortuneFeatureKey} from '../../../lib/payment/free-fortune-policy.mjs';
import {APPROVED_TOSS_PRODUCTS} from '../../../worker/toss/catalog.js';

const root=new URL('../../../',import.meta.url);
const items=directory.flatMap(group=>group.entries);
// 비공개 빌드만 미니게임 한 칸(/mini-games/)을 싣는다. 정식 빌드(node)는 미니 운세 세 가지다.
const privateOnly=['/mini-games/'];
const deadline=Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const file=path=>{
  const real=path.startsWith('/__mini-game-covers/')?'/images/mini-games/'+path.slice(20).replace('.webp','-320.webp'):path;
  return ['public','apps/toss/public'].map(dir=>new URL(dir+real,root)).find(existsSync);
};

test('the generated card file matches the web explore cards (regenerate with build-explore-cards.mjs)',()=>{
  assert.equal(readFileSync(new URL('../src/explore-cards.generated.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n'),buildExploreCards(),
    'node apps/toss/scripts/build-explore-cards.mjs 로 다시 만든다');
});

test('every directory item has exactly one ledger row and the ledger has no unreachable row',()=>{
  const keys=exploreMap.map(([key])=>key);
  assert.equal(new Set(keys).size,keys.length,'원장 키 중복');
  const listed=items.map(exploreKey);
  assert.equal(new Set(listed).size,listed.length,'목록 항목 키 중복');
  assert.deepEqual(keys.toSorted(),[...listed,...privateOnly].toSorted());
});

test('each web card is used by one item at most and is one the app may show',()=>{
  const webIds=exploreMap.map(([,web])=>web).filter(Boolean);
  assert.equal(new Set(webIds).size,webIds.length,'웹 카드 하나를 두 항목이 나눠 쓴다');
  const app=new Set(exploreCards(JSON.parse(readFileSync(new URL('lib/marketing/yehwa-home.generated.json',root),'utf8')),
    JSON.parse(readFileSync(new URL('public/i18n/ko/catalog.json',root),'utf8')),{app:true}).map(card=>card.id));
  for(const web of webIds)assert.ok(app.has(web),web);
});

test('every card has a question, a name and its own existing picture',()=>{
  const cards=items.map(exploreCard),paths=new Map(),contents=new Map();
  for(const card of cards){
    assert.ok(card.q&&card.n,card.key);
    const found=file(card.img);
    assert.ok(found,card.key+' 그림 없음 '+card.img);
    assert.ok(!paths.has(card.img),card.key+' 와 '+paths.get(card.img)+' 가 같은 그림');paths.set(card.img,card.key);
    const hash=createHash('sha256').update(readFileSync(found)).digest('hex');
    assert.ok(!contents.has(hash),card.key+' 와 '+contents.get(hash)+' 의 그림 내용이 같다');contents.set(hash,card.key);
  }
});

test('rows without a web card carry masters, topics and a method the explore filters know',()=>{
  for(const [key,web,,meta] of exploreMap){
    if(web){assert.equal(meta,undefined,key);continue;}
    assert.ok(meta?.by?.length&&meta.t?.length,key);
    assert.ok(meta.m in METHOD_GROUPS,key+' 방식 '+meta.m);
    for(const topic of meta.t)assert.ok(TOPIC_IDS.includes(topic),key+' 주제 '+topic);
  }
});

test('prices come only from the free policy and approved Toss products',()=>{
  const sale=new Set(APPROVED_TOSS_PRODUCTS.map(item=>item.serviceId+':'+item.productId));
  for(const [key,,price] of exploreMap){
    if(typeof price==='string'){assert.ok(['free','start','mostly','paid'].includes(price),key);continue;}
    if(price.promo){
      assert.equal(isFreeFortuneFeatureKey(price.promo,deadline-1),true,key+' 행사 키 '+price.promo);
      assert.equal(isFreeFortuneFeatureKey(price.promo,deadline),false,key);
    }else assert.ok(sale.has(price.sale),key+' 판매 상품 '+price.sale);
  }
});

test('price labels: promo ends on the deadline, a sale shows the Toss amount only when it was read',()=>{
  assert.deepEqual(priceLabel({promo:'openJuyukModal'},{now:deadline-1}),{kind:'free',label:'무료'});
  assert.deepEqual(priceLabel({promo:'openJuyukModal'},{now:deadline}),{kind:'ended',label:'무료 기간 종료'});
  assert.deepEqual(priceLabel({sale:'yeoni:chat_saju'},{products:[{id:'yeoni:chat_saju',displayAmount:'4,950원'}]}),{kind:'won',label:'4,950원'});
  assert.deepEqual(priceLabel({sale:'yeoni:chat_saju'}),{kind:'check',label:'가격 확인하기'});
  assert.deepEqual(priceLabel('paid'),{kind:'check',label:'가격 확인하기'});
  assert.deepEqual(priceLabel('start'),{kind:'start',label:'무료로 시작'});
});
