// 토스 목록 항목 하나를 카드 화면 값으로 바꾼다. 웹 카드가 있으면 웹의 질문·이름·그림, 없으면 토스 목록의 것.
import {isFreeFortuneFeatureKey} from '../../../lib/payment/free-fortune-policy.mjs';
import {exploreCardData} from './explore-cards.generated.mjs';
import {exploreKey,exploreMap} from './explore-map.mjs';

const ledger=new Map(exploreMap.map(([key,,price,meta])=>[key,{price,meta}]));

// 원장에 없는 항목은 테스트가 막는다. 화면에서는 멈추지 않고 가격을 "가격 확인하기"로 둔다.
export function exploreCard(item){
  const key=exploreKey(item),row=ledger.get(key)??{price:'paid',meta:{}};
  const web=exploreCardData[key];
  if(web)return {key,item,...web,price:row.price};
  return {key,item,q:item.question,n:item.title,img:item.picture,...(item.cutout&&{cutout:true}),...(item.focus&&{focus:item.focus}),
    by:[],t:[],m:'etc',...row.meta,tags:[],price:row.price};
}

// products: platform.saleProducts() 결과(토스에서 승인 가격이 읽힌 상품만 들어 있다).
/** @param {any} price @param {{now?:number,products?:Array<{id:string,displayAmount?:string}>}} [options] */
export function priceLabel(price,{now=Date.now(),products=[]}={}){
  if(price==='free')return {kind:'free',label:'무료'};
  if(price==='start')return {kind:'start',label:'무료로 시작'};
  if(price==='mostly')return {kind:'mostly',label:'대부분 무료'};
  if(price?.promo)return isFreeFortuneFeatureKey(price.promo,now)?{kind:'free',label:'무료'}:{kind:'ended',label:'무료 기간 종료'};
  if(price?.sale){
    const product=products.find(row=>row.id===price.sale&&row.displayAmount);
    if(product)return {kind:'won',label:product.displayAmount};
  }
  return {kind:'check',label:'가격 확인하기'};
}
