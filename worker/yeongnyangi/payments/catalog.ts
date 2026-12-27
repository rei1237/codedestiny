import { chatFishForDomain,CHAT_QUESTION_FISH, chatOneQuestionFeatureKey, chatQuestionFeatureKey } from '../../../lib/fortune/chat-products.js';
import { getBillingFeaturePricing, assertFeatureEnabled } from '../../lib/billing-feature-registry.js';
import {ONE_QUESTION_PLANS,ONE_QUESTION_PLAN_IDS,isOneQuestionPlan,oneQuestionFeatureKey,type OneQuestionPlan} from '../fortune/ask/one-question';
import {FUSION_READING_VERSION,READING_V6_VERSION,readingChapterCount} from '../fortune/reading-policy';
import {DomainId,FishId,PackageId,FortuneError} from '../fortune/shared/contracts';
import {CHAT_FEATURE_KEY} from '../access-methods.js';
export const MANIFEST_VERSION=READING_V6_VERSION;
export const packages={
 mackerel:{name:'고등어'},salmon:{name:'연어'},flounder:{name:'광어'},tuna:{name:'참치'},
 assorted:{name:'생선 모둠 세트'},omakase:{name:'생선 오마카세'},
} as const;
export const systemNames:Record<DomainId,string>={saju:'사주',ziwei:'자미두수',sukuyo:'숙요',vedic:'베다점',astrology:'서양 점성술',tarot:'타로'};
export interface Product {id:string;domain:DomainId;fishId:PackageId;packageId:PackageId;fishName:string;priceKRW:number;currency:'KRW';image:string;reactionAsset:string;resultType:string;enabled:boolean;cdFeatureKey:string;readingKind:'single'|'pair'|'all';systems:DomainId[];manifestVersion:string;chapterCount:number;name:string;questionPlan?:OneQuestionPlan;}
function priceFor(id:string):number { const resolved=getBillingFeaturePricing({featureKey:'yeongnyangi-'+id.replace(/_/g,'-')}); if(!resolved.ok || !resolved.pricing || !(resolved.pricing.amountKRW>0)) throw new FortuneError('PRODUCT_PRICE_UNAVAILABLE',503); return resolved.pricing.amountKRW; }
function product(id:string,systems:DomainId[],fishId:PackageId):Product{return {id,domain:systems[0],fishId,packageId:fishId,fishName:packages[fishId].name,priceKRW:priceFor(id),currency:'KRW',image:`/assets/yeongnyangi/fish/${fishId}.webp`,reactionAsset:`/assets/yeongnyangi/fish/reaction-${fishId}.webp`,resultType:'consultation-v3',enabled:true,cdFeatureKey:`yeongnyangi-${id.replace(/_/g,'-')}`,readingKind:systems.length===1?'single':systems.length===2?'pair':'all',systems,manifestVersion:systems.length===1?MANIFEST_VERSION:FUSION_READING_VERSION,chapterCount:readingChapterCount(systems[0],fishId,systems.length===1?MANIFEST_VERSION:FUSION_READING_VERSION),name:systems.map(d=>systemNames[d]).join(' + ')};}
export const products:Product[]=(Object.keys(systemNames) as DomainId[]).flatMap(d=>(['mackerel','salmon','flounder','tuna'] as FishId[]).map(f=>product(`${d}_${f}`,[d],f))).concat([
 product('fusion_saju_ziwei',['saju','ziwei'],'assorted'),product('fusion_sukuyo_vedic',['sukuyo','vedic'],'assorted'),product('fusion_astrology_tarot',['astrology','tarot'],'assorted'),product('fusion_all',['saju','ziwei','sukuyo','vedic','astrology','tarot'],'omakase'),
]);
export function getProduct(id:unknown):Product{const p=products.find(p=>p.id===id);if(!p)throw new FortuneError('PRODUCT_NOT_FOUND',404);return {...p,systems:[...p.systems]};}
// Fortune-chat (Yeoni/Neo) consultations reuse the mackerel reading depth at their own per-use price.
// They are kept out of `products`, so the Yeongnyangi shop, packs, moonlight stones and Family never offer them.
export {CHAT_FEATURE_KEY};
export const chatDomains:DomainId[]=['saju','ziwei','sukuyo','vedic','astrology','tarot'];
// Tarot chat reads a question only. Compatibility needs both names and the relationship contract, so it stays in Yeongnyangi.
export const chatTarotKinds=['choice','love','feelings','contact','reunion','career','money','healing'] as const;
export function getChatProduct(domain:unknown,fish?:unknown):Product{
 if(!chatDomains.includes(domain as DomainId))throw new FortuneError('PRODUCT_NOT_FOUND',404);
 if(fish!==undefined&&(typeof fish!=='string'||!CHAT_QUESTION_FISH.includes(fish)))throw new FortuneError('PRODUCT_NOT_FOUND',404);
 const featureKey=fish===undefined?CHAT_FEATURE_KEY:chatQuestionFeatureKey(fish);
 const resolved=getBillingFeaturePricing({featureKey});
 if(!resolved.ok || !resolved.pricing || !(resolved.pricing.amountKRW>0)) throw new FortuneError('PRODUCT_PRICE_UNAVAILABLE',503);
 return {...getProduct(`${domain}_${fish||'mackerel'}`),id:fish?`chat_${domain}_${fish}`:`chat_${domain}`,priceKRW:resolved.pricing.amountKRW,cdFeatureKey:featureKey,fishName:fish?packages[fish as FishId].name:'',image:'',reactionAsset:''};
}
// 한 질문 상담(2026-12-23 개발 등록): 고등어 질문 상담의 근거·계산을 그대로 쓰고 장 수와 이어 묻기만 등급별로 고정한다.
// `products` 밖에 두어 영냥이 가게·꾸러미·월정석·Family 가 이 상품을 내놓지 않는다. 가격·판매 상태는 결제 등록소가 정한다.
export const ONE_QUESTION_PREFIX='oneq_';
function questionPlanProduct(prefix:string,keyFor:(plan:OneQuestionPlan)=>string,domain:unknown,plan:unknown):Product{
 if(!chatDomains.includes(domain as DomainId)||!isOneQuestionPlan(plan))throw new FortuneError('PRODUCT_NOT_FOUND',404);
 const featureKey=keyFor(plan);
 const resolved=getBillingFeaturePricing({featureKey});
 if(!resolved.ok || !resolved.pricing || resolved.pricing.amountKRW!==ONE_QUESTION_PLANS[plan].priceKRW) throw new FortuneError('PRODUCT_PRICE_UNAVAILABLE',503);
 return {...getProduct(`${domain}_mackerel`),id:`${prefix}${domain}_${plan}`,priceKRW:resolved.pricing.amountKRW,cdFeatureKey:featureKey,fishName:'',image:'',reactionAsset:'',
  name:`한 질문 상담 · ${ONE_QUESTION_PLANS[plan].name}`,chapterCount:ONE_QUESTION_PLANS[plan].chapters,questionPlan:plan};
}
export const getOneQuestionProduct=(domain:unknown,plan:unknown)=>questionPlanProduct(ONE_QUESTION_PREFIX,oneQuestionFeatureKey,domain,plan);
// 연이의 한 질문 상담(2026-12-27): 같은 등급을 연이 상담 키로 판다. 영냥이 공개 주문(getOrderProduct)은 이 번호를 받지 않는다.
export const YEONI_QUESTION_PREFIX='yeoniq_';
export const getYeoniQuestionProduct=(domain:unknown,plan:unknown)=>questionPlanProduct(YEONI_QUESTION_PREFIX,chatOneQuestionFeatureKey,domain,plan);
const questionPlanById=(id:string,prefix:string,resolve:(domain:unknown,plan:unknown)=>Product):Product=>{const [domain,plan,...extra]=id.slice(prefix.length).split('_');if(extra.length)throw new FortuneError('PRODUCT_NOT_FOUND',404);return resolve(domain,plan);};
const oneQuestionById=(id:string)=>questionPlanById(id,ONE_QUESTION_PREFIX,getOneQuestionProduct);
/** New orders: the shop catalog or a one-question plan. Chat products are resolved by the persona route only. */
export function getOrderProduct(id:unknown):Product{return typeof id==='string'&&id.startsWith(ONE_QUESTION_PREFIX)?oneQuestionById(id):getProduct(id);}
/** The registry decides whether a one-question plan can start a new order. Stored orders stay readable either way. */
export const oneQuestionSaleOpen=(product:Pick<Product,'cdFeatureKey'>)=>assertFeatureEnabled({featureKey:product.cdFeatureKey}).ok===true;
const openQuestionProducts=(resolve:(domain:unknown,plan:unknown)=>Product)=>chatDomains.flatMap(domain=>ONE_QUESTION_PLAN_IDS.map(plan=>resolve(domain,plan)).filter(oneQuestionSaleOpen));
export const oneQuestionProducts=()=>openQuestionProducts(getOneQuestionProduct);
export const yeoniQuestionProducts=()=>openQuestionProducts(getYeoniQuestionProduct);
/** The current product of a stored request, either catalog. */
export function resolveStoredProduct(id:unknown):Product{
 if(typeof id==='string'&&id.startsWith('chat_')){const [domain,fish,...extra]=id.slice(5).split('_');if(extra.length)throw new FortuneError('PRODUCT_NOT_FOUND',404);return getChatProduct(domain,fish);}
 if(typeof id==='string'&&id.startsWith(ONE_QUESTION_PREFIX))return oneQuestionById(id);
 if(typeof id==='string'&&id.startsWith(YEONI_QUESTION_PREFIX))return questionPlanById(id,YEONI_QUESTION_PREFIX,getYeoniQuestionProduct);
 return getProduct(id);
}

export const chatQuestionProducts=()=>chatDomains.flatMap(domain=>chatFishForDomain(domain).map(fish=>getChatProduct(domain,fish)));
