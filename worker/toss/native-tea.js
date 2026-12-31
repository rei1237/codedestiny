import {MAYI_SALE,isMayiSku} from '../../lib/toss-mayi-sale.mjs';
import {NEW_PURCHASES_AVAILABLE} from '../../lib/toss-release.mjs';
import {fixedNativeSale} from '../../lib/toss-fixed-native-sales.mjs';
import {withMongoRetry} from "../lib/db.js";
import {TossNativeConsultation,TossPurchase,TossIdentity} from './models.js';
import {APPROVED_TOSS_NATIVE_PRODUCTS,assertUniqueApprovedSaleSkus} from './catalog.js';
import {hash,unseal} from './crypto.js';
import {checkOrder,TossError} from './policy.js';
import {lookupOrder} from './partner.js';
import {recordTossRefund,purchaseStore} from './purchases.js';
import {assertNativeIntent,nativeProduct,retainedNativeProduct,grantNativeOrder} from './native-consultation.js';
import {bindNativeTossRequest} from './native-context.js';
import {nativeTeaContract,nativeTeaStoredState,handleFortuneTeaHouseRoutes} from '../routes/fortune-tea-house.js';
import {getBillingFeaturePricing} from '../lib/billing-feature-registry.js';

export const nativeIntentId=(auth,contract,service='tea')=>hash(JSON.stringify([auth._id,auth.environment,service,contract.requestId]));
const intentId=nativeIntentId;
export const nativeOwnerFilter=(auth,service='tea')=>({identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment,nativeService:service});
const ownerFilter=nativeOwnerFilter;
const view=row=>({id:row._id,sku:row.sku,amountKRW:row.approvedPriceKRW,paid:row.status==='paid',resultId:row.resultId,orderId:row.orderId});

export function approvedNativeTeaProduct(sku){
  const item=APPROVED_TOSS_NATIVE_PRODUCTS.find(product=>product.sku===sku);
  const pricing=getBillingFeaturePricing({featureKey:item?.featureKey});
  return nativeProduct(item,{featureKey:item?.featureKey,pricing:item?.nativeService==='mayi'?{amountKRW:MAYI_SALE?.approvedPriceKRW}:(item?.nativeService==='music'||fixedNativeSale(item?.nativeService)?.sku===item?.sku)?{amountKRW:item.approvedPriceKRW}:pricing.pricing||{}});
}
export function nativeTeaCatalog(){
  assertUniqueApprovedSaleSkus();
  return APPROVED_TOSS_NATIVE_PRODUCTS.filter(item=>item.nativeService!=='saju-compat').map(item=>{
    const product=approvedNativeTeaProduct(item.sku);
    return {id:product.productId,name:product.nativeService==='music'?'음악 MP3 다운로드':product.nativeService==='ziwei-deep'?'자미두수 심층 리포트':product.nativeService==='compass'?'운명의 나침반 심층 리포트':product.nativeService==='yoga'?'디비야 요가':product.nativeService==='guardian'?'사주 가디언':product.nativeService==='sibyl'?'시빌라 연간 대비 리포트':product.nativeService==='saju-compat-premium'?'사주 고급 궁합':product.nativeService==='saju-compat'?'사주 궁합':product.nativeService==='mayi'?'연이의 마의상법 심층 관상':product.nativeService==='palm'?'내 손금 리포트':product.nativeService==='human-design'?'휴먼 디자인 프리미엄 리포트':product.nativeService==='codex'?(product.featureKey==='master-love-codex-compat'?'마스터 인연의 서 · 궁합':'마스터 인연의 서 · 개인'):product.nativeService==='geomancy'?'지오맨시 흙점':product.nativeService==='nakshatra'?'나크샤트라 개인 심화 상담':product.nativeService==='naming'?'사주 작명첩':product.nativeService==='dream'?'정신분석 해몽':product.nativeService==='heukwol'?'흑월의 경고':product.nativeService==='pet'?(product.featureKey==='pet-saju-ai-consultation'?'반려동물 사주 심층 리포트':'반려동물 궁합'):product.nativeService==='relationship'?'관계 경계 리포트':product.nativeService==='sukuyo'?'숙요점 궁합 전문가 상담':product.nativeService==='maya'?'마야점 프롬프트':product.nativeService==='karma'?'운명의 업 전문가 상담':product.nativeService==='new-year'?'신년운세 전문가 상담':product.nativeService==='ziwei'?'자미두수 전문가 상담':product.nativeService==='vedic'?'베다 전문가 상담':product.nativeService==='astrology'?'점성술 전문가 상담':product.nativeService==='love-secret'?'연애 비책':product.nativeService==='life-book'?(product.featureKey==='life-fortune-ai-consultation'?'인생 총운':'인생의 책'):product.nativeService==='fusion'?'초융합 운세':product.nativeService==='neo'?'네오의 팩폭 전략실':'운명의 찻집',sku:product.sku,featureKey:product.featureKey,
      approvedPriceKRW:product.approvedPriceKRW,available:NEW_PURCHASES_AVAILABLE||isMayiSku(product.sku)};
  });
}

export async function prepareNativeTea(env,auth,input,orderId){
  return prepareNativeConsultation(env,auth,input,orderId,nativeTeaContract(input),'tea');
}

export async function prepareNativeConsultation(env,auth,input,orderId,contract,service,{deferAssignment=false}={}){
  const id=await nativeIntentId(auth,contract,service);
  const ownerFilter=auth=>nativeOwnerFilter(auth,service);
  const previous=await TossNativeConsultation.findOne({_id:id,...ownerFilter(auth)}).lean();
  const recovered=orderId?await TossPurchase.findOne({_id:orderId,identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment,nativeService:service}).lean():null;
  if(orderId&&!recovered)throw new TossError('RESULT_NOT_FOUND',404);
  if(recovered?.requestId&&recovered.requestId!==id)throw new TossError('ORDER_ALREADY_ASSIGNED',409);
  if(previous){
    assertNativeIntent(previous,auth,contract);
    if(previous.status==='paid'){
      if(orderId&&previous.orderId!==orderId)throw new TossError('ORDER_ALREADY_ASSIGNED',409);
      await verifiedIntent(env,auth,previous);
      return view(previous);
    }
  }
  if(!recovered&&!NEW_PURCHASES_AVAILABLE&&!(service==='mayi'&&MAYI_SALE))throw new TossError('TOSS_PURCHASES_DISABLED',503);
  if(!recovered)assertUniqueApprovedSaleSkus();
  const product=recovered?retainedNativeProduct(recovered,auth):nativeProduct(APPROVED_TOSS_NATIVE_PRODUCTS.find(item=>item.nativeService===service&&item.featureKey===contract.featureKey),contract);
  if(product.nativeService!==service||product.featureKey!==contract.featureKey)throw new TossError('ORDER_PRODUCT_MISMATCH',409);
  // Validate recovery before creating an intent, including deferred palm assignment.
  const order=recovered?await lookupOrder(env,auth.userKey,orderId):null;
  if(order){
    if(order.orderId!==orderId||order.sku!==product.sku)throw new TossError('ORDER_MISMATCH',403);
    if(order.status==='REFUNDED'){await withMongoRetry(env,()=>recordTossRefund(auth,order),{retries:0});throw new TossError('ORDER_REFUNDED',409);}
    checkOrder(order,{orderId,sku:product.sku});
  }
  if(previous&&!recovered)return view(previous);
  const saved=await TossNativeConsultation.findOneAndUpdate({_id:id},{$setOnInsert:{
    ...ownerFilter(auth),...contract,input,pricing:{...contract.pricing,amountKRW:product.approvedPriceKRW},sku:product.sku,
    approvedPriceKRW:product.approvedPriceKRW,priceEvidence:product.priceEvidence,status:'prepared',orderId:null,
  }},{upsert:true,new:true,runValidators:true}).lean();
  if(recovered&&!deferAssignment){
    assertNativeIntent(saved,auth,contract);
    await grantNativeOrder({store:purchaseStore,auth,order,product,requestId:id});
    return readNativeTeaIntent(env,auth,id,service);
  }
  return view(assertNativeIntent(saved,auth,contract));
}

export async function verifiedIntent(env,auth,intent){
  assertNativeIntent(intent,auth);
  if(!intent.orderId||intent.status!=='paid')throw new TossError('PAYMENT_REQUIRED',402);
  const purchase=await TossPurchase.findOne({_id:intent.orderId,identityId:auth._id,ownerId:auth.ownerId,
    environment:auth.environment,nativeService:intent.nativeService,requestId:intent._id,featureKey:intent.featureKey,sku:intent.sku}).lean();
  if(!purchase)throw new TossError('RESULT_NOT_FOUND',404);
  if(purchase.status==='REFUNDED')throw new TossError('ORDER_REFUNDED',409);
  if(!await TossIdentity.findOne({_id:auth._id,ownerId:auth.ownerId,active:true,revision:auth.revision}).lean())throw new TossError('SESSION_EXPIRED',401);
  const order=await lookupOrder(env,auth.userKey,purchase._id);
  if(order.orderId!==purchase._id||order.sku!==purchase.sku)throw new TossError('ORDER_MISMATCH',403);
  if(order.status==='REFUNDED'){await withMongoRetry(env,()=>recordTossRefund(auth,order),{retries:0});throw new TossError('ORDER_REFUNDED',409);}
  if(!['PURCHASED','PAYMENT_COMPLETED'].includes(order.status))throw new TossError('ORDER_NOT_PAID',409);
  return intent;
}

function teaContext(env,auth){
  const nativeAuth={userId:auth.userId,tossNative:true};
  return {
    auth:nativeAuth,
    async access(body){
      const contract=nativeTeaContract(body),id=await intentId(auth,contract);
      const saved=await TossNativeConsultation.findOne({_id:id,...ownerFilter(auth)}).lean();
      if(!saved||saved.status==='prepared')return {ok:false,response:Response.json({ok:false,paymentRequired:true,
        featureKey:contract.featureKey,pricing:contract.pricing,message:'단건 결제로 상담을 시작할 수 있어요.'},{status:402})};
      assertNativeIntent(saved,auth,contract);
      const intent=await verifiedIntent(env,auth,saved);
      return {ok:true,auth:nativeAuth,featureKey:intent.featureKey,pricing:intent.pricing,deferredUsage:false,
        accessDecision:{allowed:true,reason:'TOSS_IAP',paymentId:intent.orderId,featureKey:intent.featureKey,
          userId:auth.userId,accessSource:'toss',licenseType:'single_purchase',pricing:intent.pricing}};
    },
    async assertStored(doc){
      if(String(doc?.userId)!==auth.userId||doc.revokedAt||doc.refundedAt)throw new TossError('RESULT_NOT_FOUND',404);
      const intent=await TossNativeConsultation.findOne({...ownerFilter(auth),resultId:doc.resultId,featureKey:doc.featureKey}).lean();
      if(!intent||intent.orderId!==doc.deliveryAccessKey||intent.inputHash!==doc.generationRequestHash)throw new TossError('RESULT_NOT_FOUND',404);
      return verifiedIntent(env,auth,intent);
    },
  };
}

export async function readNativeTeaIntent(env,auth,id,service='tea'){
  const row=await TossNativeConsultation.findOne({_id:id,...nativeOwnerFilter(auth,service)}).lean();
  assertNativeIntent(row,auth);
  if(row.status==='paid')await verifiedIntent(env,auth,row);
  return view(row);
}

export async function handleNativeTea(request,env,auth,path){
  const url=new URL(request.url);url.pathname='/api/fortune-tea-house'+path;
  // Do not forward cookies or tokens to the original web authentication path.
  const forwarded=new Request(url,{method:request.method,headers:{'Content-Type':'application/json'},
    ...(request.method==='POST'?{body:await request.text()}:{}),signal:request.signal});
  bindNativeTossRequest(forwarded,teaContext(env,auth));
  const response=await handleFortuneTeaHouseRoutes(forwarded,env);
  // A purchase may be acknowledged before the first generator checkpoint exists.
  // Recover its immutable input through the original screen's pending contract.
  if(path==='/pending'&&request.method==='GET'&&response.status===404){
    const resultId=url.searchParams.get('resultId');
    const rows=await TossNativeConsultation.find({...ownerFilter(auth),status:'paid',...(resultId?{resultId}:{})}).sort({createdAt:-1}).limit(50).lean();
    for(const row of rows){
      const doc=await nativeTeaStoredState(env,auth.userId,row.resultId);
      if(doc){
        if(doc.featureKey!==row.featureKey||doc.generationRequestHash!==row.inputHash||doc.deliveryAccessKey!==row.orderId)throw new TossError('RESULT_NOT_FOUND',404);
        await teaContext(env,auth).assertStored(doc);
      }
      else await verifiedIntent(env,auth,row);
      if(doc?.status==='completed')continue;
      return Response.json({ok:true,status:'partial',retryable:true,resultId:row.resultId,completedSections:[],requestPayload:row.input},{status:202});
    }
  }
  // A completed reread is always the original stored response. No generator or
  // synthetic response format is substituted by this adapter.
  return response;
}

export async function nativeTeaLibraryItem(env,auth,purchase){
  const href='/fortune-tea-house/';
  if(!purchase.requestId)return {state:'UNASSIGNED',href:href+'?orderId='+encodeURIComponent(purchase._id)};
  const row=await TossNativeConsultation.findOne({_id:purchase.requestId,...ownerFilter(auth),orderId:purchase._id}).lean();
  assertNativeIntent(row,auth);
  const doc=await nativeTeaStoredState(env,auth.userId,row.resultId);
  if(doc)await teaContext(env,auth).assertStored(doc);
  else await verifiedIntent(env,auth,row);
  if(doc&&(doc.featureKey!==row.featureKey||doc.generationRequestHash!==row.inputHash||doc.deliveryAccessKey!==purchase._id))throw new TossError('RESULT_NOT_FOUND',404);
  const completed=doc?.status==='completed';
  return {state:completed?'COMPLETED':doc?.status==='generation_failed'?'GENERATION_FAILED':'PENDING',
    resultId:row.resultId,href:href+(completed?'?resultId=':'?recoverResultId=')+encodeURIComponent(row.resultId),
    question:String(row.input.question||'').slice(0,200)};
}

export async function nativeTeaRecords(env,auth,params){
  const group=params.get('group')||'all';
  if(!['all','report'].includes(group))return {ok:true,items:[],failures:[],nextCursor:null};
  const source=params.get('source');
  if(source&&!['tea','neo','fusion','life-book','love-secret'].includes(source))return {ok:true,items:[],failures:[],nextCursor:null};
  const filter={...ownerFilter(auth),nativeService:source||{$in:['tea','neo','fusion','life-book','love-secret']},status:'paid'};
  const q=(params.get('q')||'').trim().slice(0,160);
  if(q)filter['input.question']={$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};
  const cursor=params.get('cursor');
  if(cursor){
    if(!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z,[a-f0-9]{64}$/.test(cursor))throw new TossError('LIBRARY_CURSOR_INVALID');
    const [stamp,id]=cursor.split(','),createdAt=new Date(stamp);
    if(!Number.isFinite(createdAt.getTime())||createdAt.toISOString()!==stamp)throw new TossError('LIBRARY_CURSOR_INVALID');
    filter.$or=[{createdAt:{$lt:createdAt}},{createdAt,_id:{$lt:id}}];
  }
  const rows=await TossNativeConsultation.find(filter).sort({createdAt:-1,_id:-1}).limit(51).lean();
  const items=[];
  for(const row of rows.slice(0,50)){
    const purchase=await TossPurchase.findOne({_id:row.orderId,identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment,requestId:row._id,nativeService:row.nativeService}).lean();
    if(!purchase||purchase.status==='REFUNDED')continue;
    const neo=row.nativeService==='neo';
    const fusion=row.nativeService==='fusion';
    const lifeBook=row.nativeService==='life-book';
    const lifeBookTitle=row.featureKey==='life-fortune-ai-consultation'?'인생 총운':'인생의 책';
    const loveSecret=row.nativeService==='love-secret';
    const saved=loveSecret?await (await import('./native-love-secret.js')).nativeLoveSecretLibraryItem(env,auth,purchase):lifeBook?await (await import('./native-life-book.js')).nativeLifeBookLibraryItem(env,auth,purchase):fusion?await (await import('./native-fusion.js')).nativeFusionLibraryItem(env,auth,purchase):neo?await (await import('./native-neo.js')).nativeNeoLibraryItem(env,auth,purchase):await nativeTeaLibraryItem(env,auth,purchase);
    items.push({id:saved.resultId||row.resultId,key:row.nativeService+':'+row.resultId,source:row.nativeService,serviceId:row.nativeService,serviceName:loveSecret?'연애 비책':lifeBook?lifeBookTitle:fusion?'초융합 운세':neo?'네오의 팩폭 전략실':'연이의 운명 찻집',
      title:saved.question||(loveSecret?'연애 비책':lifeBook?lifeBookTitle:fusion?'초융합 운세':neo?'네오의 팩폭 전략실':'운명의 찻집'),question:saved.question,createdAt:row.createdAt,status:saved.state==='COMPLETED'?'completed':'generating',
      character:neo?'neo':(fusion||lifeBook||loveSecret)?'':'yeoni',group:'report',href:saved.href,nativeHref:saved.href,startHref:loveSecret?'/love-secret-ai/':lifeBook?'/life-book-ai/':fusion?'/fusion-fortune/':neo?'/neo-operation-room/':'/fortune-tea-house/'});
  }
  const last=rows[49];
  return {ok:true,items,failures:[],nextCursor:rows.length>50?`${new Date(last.createdAt).toISOString()},${last._id}`:null};
}

export async function bindNativeTeaRecovery(request,env,doc){
  const intent=await TossNativeConsultation.findOne({nativeService:'tea',ownerId:doc.userId,resultId:doc.resultId}).lean();
  if(!intent)return false;
  if(env.TOSS_RELEASE_READY!=='true')throw new TossError('TOSS_RELEASE_PENDING',503);
  const identity=await TossIdentity.findOne({_id:intent.identityId,ownerId:intent.ownerId,active:true}).lean();
  if(!identity)throw new TossError('SESSION_EXPIRED',401);
  const auth={...identity,userId:String(identity.ownerId),environment:intent.environment,
    userKey:await unseal(env,identity.encryptedKey,identity._id)};
  await verifiedIntent(env,auth,intent);
  bindNativeTossRequest(request,teaContext(env,auth));
  return true;
}
