import {isMayiSku} from '../../lib/toss-mayi-sale.mjs';
import {NEW_PURCHASES_AVAILABLE} from '../../lib/toss-release.mjs';
import {assertPurchaser,checkOrder,TossError} from './policy.js';

export function nativeProduct(item,contract){
  if(!item||item.approved!==true||!['music','tea','nakshatra','geomancy','totem-basic','totem-deep','ziwei-deep','compass','yoga','human-design','codex','guardian','sibyl','saju-compat','saju-compat-premium','neo','palm','mayi','naming','dream','heukwol','fusion','life-book','love-secret','astrology','vedic','ziwei','new-year','karma','maya','sukuyo','relationship','pet'].includes(item.nativeService)||typeof item.sku!=='string'||!item.sku
    ||!(item.nativeService==='music'?/^music-track-[a-z0-9]+$/.test(item.featureKey):item.nativeService==='guardian'?item.featureKey==='saju-guardian-unlock':item.nativeService==='sibyl'?item.featureKey==='premium-sibyl-dominator':item.nativeService==='saju-compat-premium'?item.featureKey==='saju-compat-premium':item.nativeService==='saju-compat'?item.featureKey==='compat-saju-compatibility':item.nativeService==='mayi'?item.featureKey==='physiognomy-mayi-deep':item.nativeService==='palm'?item.featureKey==='palm-reading-general':item.nativeService==='human-design'?item.featureKey==='human-design-report':item.nativeService==='codex'?['master-love-codex','master-love-codex-compat'].includes(item.featureKey):item.nativeService==='ziwei-deep'?item.featureKey==='ziwei-deep-pdf':item.nativeService==='compass'?item.featureKey==='destiny-compass-deep-report':item.nativeService==='yoga'?item.featureKey==='yoga-guru-per-use':item.nativeService==='totem-basic'||item.nativeService==='totem-deep'?item.featureKey==='animal-'+item.nativeService:item.nativeService==='geomancy'?item.featureKey==='geomancy':item.nativeService==='nakshatra'?item.featureKey==='nakshatra-ai-consultation':item.nativeService==='naming'?item.featureKey==='premium-naming-prompt':item.nativeService==='dream'?item.featureKey==='dream-psycho-analysis':item.nativeService==='heukwol'?item.featureKey==='heukwol-warning-consultation':item.nativeService==='tea'?/^fortune-tea-house-/.test(item.featureKey):item.nativeService==='neo'?item.featureKey==='neo-operation-room-consultation':item.nativeService==='love-secret'?item.featureKey==='love-secret-ai-consultation':item.nativeService==='life-book'?['life-book-ai-consultation','life-fortune-ai-consultation'].includes(item.featureKey):item.nativeService==='astrology'?item.featureKey==='astrology-ai-consultation':item.nativeService==='vedic'?item.featureKey==='vedic-ai-consultation':item.nativeService==='ziwei'?item.featureKey==='ziwei-ai-consultation':item.nativeService==='new-year'?item.featureKey==='new-year-ai-consultation':item.nativeService==='karma'?item.featureKey==='karma-destiny-ai-consultation':item.nativeService==='maya'?item.featureKey==='maya-prompt-generator':item.nativeService==='sukuyo'?item.featureKey==='sukuyo-compatibility-ai':item.nativeService==='relationship'?item.featureKey==='relationship-boundary-test':item.nativeService==='pet'?['pet-saju-ai-consultation','pet-compatibility-ai'].includes(item.featureKey):item.featureKey==='fusion-fortune-consultation')
    ||item.featureKey!==contract.featureKey||item.productId!==`native:${item.nativeService}:${contract.featureKey}`
    ||!Number.isSafeInteger(item.approvedPriceKRW)||item.approvedPriceKRW<=0
    ||item.approvedPriceKRW!==contract.pricing.amountKRW||!item.priceEvidence)
    throw new TossError('TOSS_PRODUCT_NOT_APPROVED',503);
  return item;
}

// Previously granted purchases retain their original SKU and price evidence.
// Catalogue removal affects new sales, never an existing owner's recovery.
export function retainedNativeProduct(purchase,auth){
  if(!purchase||purchase.identityId!==auth._id||String(purchase.ownerId)!==String(auth.ownerId)||purchase.environment!==auth.environment)
    throw new TossError('RESULT_NOT_FOUND',404);
  if(purchase.status==='REFUNDED')throw new TossError('ORDER_REFUNDED',409);
  return nativeProduct({...purchase,approved:true},{featureKey:purchase.featureKey,pricing:{amountKRW:purchase.approvedPriceKRW}});
}

export function assertNativeIntent(intent,auth,contract){
  if(!intent||intent.identityId!==auth._id||String(intent.ownerId)!==String(auth.ownerId)||intent.environment!==auth.environment)
    throw new TossError('RESULT_NOT_FOUND',404);
  if(contract&&(intent.requestId!==contract.requestId||intent.resultId!==contract.resultId||intent.featureKey!==contract.featureKey||intent.inputHash!==contract.inputHash))
    throw new TossError('REQUEST_INPUT_MISMATCH',409);
  if(intent.status==='refunded')throw new TossError('ORDER_REFUNDED',409);
  return intent;
}

// Grant acknowledgement contains no generated result. The order and immutable
// original input are committed together, before the SDK may acknowledge it.
export async function grantNativeOrder({store,auth,order,product,requestId=null,closedRestore=false}){
  checkOrder(order,{orderId:order.orderId,sku:product.sku});
  return store.transaction(async tx=>{
    await tx.assertIdentity(auth);
    let purchase=await tx.purchase(order.orderId);
    if(!purchase&&!NEW_PURCHASES_AVAILABLE&&!(product.nativeService==='mayi'&&isMayiSku(product.sku))&&!(closedRestore===true&&order.purchaserMatched===true))throw new TossError('TOSS_PURCHASES_DISABLED',503);
    if(purchase){
      if(purchase.identityId!==auth._id||String(purchase.ownerId)!==String(auth.ownerId)||purchase.environment!==auth.environment||purchase.sku!==product.sku
        ||purchase.nativeService!==product.nativeService||purchase.featureKey!==product.featureKey)
        throw new TossError('ORDER_OWNERSHIP_MISMATCH',403);
      if(purchase.status==='REFUNDED')throw new TossError('ORDER_REFUNDED',409);
      if(purchase.requestId&&requestId&&purchase.requestId!==requestId)throw new TossError('ORDER_ALREADY_ASSIGNED',409);
    }else{
      purchase={_id:order.orderId,buyerVerification:assertPurchaser(order),identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment,
        sku:product.sku,productId:product.productId,serviceId:product.nativeService==='neo'?'neo':'yeoni',nativeService:product.nativeService,featureKey:product.featureKey,
        approvedPriceKRW:product.approvedPriceKRW,priceEvidence:product.priceEvidence,
        status:order.status,requestId:null,verifiedAt:new Date(),grantedAt:new Date()};
      await tx.insertPurchase(purchase);
    }
    if(requestId&&!purchase.requestId){
      const intent=assertNativeIntent(await tx.nativeIntent(requestId,auth.ownerId),auth);
      if(intent.nativeService!==product.nativeService||intent.sku!==product.sku||intent.featureKey!==product.featureKey
        ||intent.approvedPriceKRW!==product.approvedPriceKRW)throw new TossError('ORDER_PRODUCT_MISMATCH',409);
      if(intent.nativeService==='palm'&&intent.input?.analysisSaved!==true)throw new TossError('PALM_ANALYSIS_INCOMPLETE',409);
      if(intent.orderId||intent.status!=='prepared')throw new TossError('REQUEST_ALREADY_FUNDED',409);
      await tx.fundNativeIntent(requestId,auth.ownerId,order.orderId);
      await tx.assignPurchase(order.orderId,requestId);
      purchase={...purchase,requestId};
    }
    if(purchase.requestId){
      const intent=assertNativeIntent(await tx.nativeIntent(purchase.requestId,auth.ownerId),auth);
      if(intent.status!=='paid'||intent.orderId!==purchase._id||intent.sku!==purchase.sku||intent.featureKey!==purchase.featureKey||intent.nativeService!==purchase.nativeService)
        throw new TossError('GRANT_NOT_DURABLE',409);
    }
    return {orderId:order.orderId,requestId:purchase.requestId,entitlement:'granted',durable:true};
  });
}
