'use client';

import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import Image from 'next/image';
import {refreshAuth,useAuthStore} from '@/app/_lib/auth-store';
import {fetchPaymentEligibility,readSubscriptionSnapshotForUser,runPaidAccessGate,isMobileAppRuntime,isIosAppRuntime,rememberedPaymentStage,type PaymentEligibility} from '@/app/_lib/billing-client';
import {usePaidResume} from '@/app/hooks/usePaidResume';
import {resolveServerFeaturePricing} from '@/lib/payment/server-feature-pricing';
import {consultationPriceFacts} from '@/lib/payment/consultation-price-facts';
import {trackEvent} from '@/lib/analytics';
import {consultationShopPath,readConsultationContext} from '@/app/components/service-packs/consultation-context';
import {passUpgradeNameForAmount} from '@/lib/payment/pass-fish-coverage.js';
import {defaultCheckoutMethod,passMethodNote,passRemainingCoin,readSavedCheckoutMethod,type CheckoutMethod} from './checkout-method-order';
import {consumeServicePack,quoteServicePack,readPackWallet,ServicePackError,type OwnedServicePack} from '@/app/components/service-packs/service-pack-client';
import {loginForCurrentPage,resultPath,checkoutPath,type FortuneRecord} from '../yeongnyangi/_lib/api';
import {openYeongnyangiResultFromResume,YEONGNYANGI_RESULT_RESUME_KIND} from '../yeongnyangi/_lib/result-resume';
import {useEventMoonstones} from './useEventMoonstones';
import {CONSULTATION_DRAFT_KEY} from '@/lib/fortune/question-entry';
import MoonstoneDiscountBalance from './MoonstoneDiscountBalance';
import {checkoutFailureStage,checkoutPaymentStageText,resolveCheckoutPolicyHrefs} from './checkout-copy';
import type {Product} from '@/worker/yeongnyangi/payments/catalog';
import {ONE_QUESTION_PLANS} from '@/worker/yeongnyangi/fortune/ask/one-question';
import styles from './yeongnyangi-checkout.module.css';
import {FLOW_V2} from '@/lib/flow-v2/flags.mjs';
import PaymentSheet,{type PaymentSheetGateArgs,type PaymentSheetPacks} from '@/app/consultations/[slug]/_flow-v2/PaymentSheet';
import {paymentFailureStageCopy,type PaymentFailureStage} from '@/app/_lib/payment-failure-stage';

const CHECKOUT_CANCELLED_MESSAGE='결제를 취소했어요. 상담 내용은 그대로 남아 있어요.';
// 2026-12-19: 결제가 끝나지 않은 단계별 안내. 취소는 상담 내용이 남는다는 말을, 5·6단계는 영냥이 보관함을 가리킨다.
function checkoutStageMessage(stage:PaymentFailureStage,reason=''):string{
 return stage==='cancelled'?`${CHECKOUT_CANCELLED_MESSAGE}\n${paymentFailureStageCopy('cancelled','ko').message}`:checkoutPaymentStageText(stage,'ko',reason);
}

export type ConsultationCheckoutDraft={product:Product;question:string;chapters:number;children:ReactNode;ready:boolean;hint?:string;onLogin?:()=>void;onPrepare:()=>Promise<FortuneRecord|undefined>};
const won=(value:number)=>value.toLocaleString('ko-KR')+'원';
async function readCheckoutPacks(){
 const packs:OwnedServicePack[]=[],seen=new Set<string>();let cursor:string|undefined;
 do{const page=await readPackWallet(cursor);packs.push(...page.packs);cursor=page.nextCursor||undefined;
  if(cursor&&seen.has(cursor))throw new Error('이용권 목록을 확인하지 못했어요.');if(cursor)seen.add(cursor);
 }while(cursor);
 return packs;
}

/** Display queries never grant access. A chosen method funds the prepared request through the existing gates. */
// 결제가 끝난 상담의 시도 id 가 초안에 남으면, 같은 질문을 다시 살 때 서버가 같은 요청으로 보고 지난 결과를 돌려준다.
// 입력 내용은 두고 시도 id 만 지워 다음 결제가 새 상담이 되게 한다.
function openPaidResult(url:string){
 try{const saved=JSON.parse(sessionStorage.getItem(CONSULTATION_DRAFT_KEY)||'null');if(saved){delete saved.consultationAttemptId;delete saved.preparationKey;sessionStorage.setItem(CONSULTATION_DRAFT_KEY,JSON.stringify(saved));}}catch{/* 저장소를 못 쓰면 그대로 이동한다. */}
 window.location.replace(url);
}
export default function YeongnyangiCheckout({draft}:{draft:ConsultationCheckoutDraft}){
 const auth=useAuthStore(),owner=String(auth.user?.id||auth.user?._id||''),signedIn=auth.isAuthenticated||Boolean(auth.user);
 useEffect(()=>{void refreshAuth();},[]);
 const opened=useRef('');
 useEffect(()=>{const key=draft.product.cdFeatureKey;if(opened.current===key)return;opened.current=key;trackEvent('checkout_opened',{item_id:key,service:'yeongnyangi'});},[draft.product.cdFeatureKey]);
 const [revision,setRevision]=useState(0),[method,setMethod]=useState<CheckoutMethod>('direct');
 const [benefits,setBenefits]=useState<{owner:string;key:string;loading:boolean;eligibility:PaymentEligibility|null;packs:OwnedServicePack[];error:boolean}>({owner:'',key:'',loading:true,eligibility:null,packs:[],error:false});
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [discount,setDiscount]=useState('0');
 const [usingEvent,setUsingEvent]=useState(false);
 const lock=useRef(false),account=useRef(owner);account.current=owner;
 const feedback=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{if(message&&!busy){feedback.current?.focus({preventScroll:true});feedback.current?.scrollIntoView({block:'center'});}},[message,busy]);
 const pricing=useMemo(()=>resolveServerFeaturePricing({featureKey:draft.product.cdFeatureKey}),[draft.product.cdFeatureKey]);
 // 표시 전용(D5): 이 상담을 열 수 있는 가장 낮은 꿀단지 이름. 실제 이용 가능 여부는 아래 이용 방법과 서버가 판정한다.
 const passTier=consultationPriceFacts(draft.product.cdFeatureKey)?.passTier;
 const policyHrefs=resolveCheckoutPolicyHrefs('ko');
 // iOS 앱은 Google Play 문구를 쓰지 않고(R2), 결제창이 이용권 카드를 숨기므로 차감 안내도 두지 않는다.
 const native=isMobileAppRuntime(),ios=native&&isIosAppRuntime(),quantity=Number(discount);
 const eventMoonstones=useEventMoonstones(pricing,owner,signedIn&&!native);
 const maxQuantity=usingEvent?eventMoonstones?.discount?.quantity||0:pricing?Math.floor((pricing.amountKRW-1000)/(pricing.amountKRW/pricing.membershipCreditCost)):0;
 const amount=pricing?pricing.amountKRW-quantity*(pricing.amountKRW/pricing.membershipCreditCost):0;
 const validDiscount=Number.isSafeInteger(quantity)&&quantity>=0&&quantity<=maxQuantity&&Number.isSafeInteger(amount)&&amount>=1000&&(!usingEvent||quantity>0);
 const buildResume=usePaidResume(YEONGNYANGI_RESULT_RESUME_KIND,args=>openYeongnyangiResultFromResume(args));
 useEffect(()=>{
  let active=true;setMethod('direct');setDiscount('0');setUsingEvent(false);setMessage('');
  setBenefits({owner,key:draft.product.cdFeatureKey,loading:signedIn,eligibility:null,packs:[],error:false});
  if(!signedIn)return;
  void Promise.allSettled([fetchPaymentEligibility({featureKey:draft.product.cdFeatureKey},{revalidate:true}),readCheckoutPacks()]).then(([eligibility,wallet])=>{
   if(!active)return;
   const data=eligibility.status==='fulfilled'&&eligibility.value.ok?eligibility.value.data:null;
   const packs=wallet.status==='fulfilled'?wallet.value:[];
   const firstPack=packs.find(pack=>pack.available&&pack.remainingUses>0&&pack.eligibleFeatureKeys.includes(draft.product.cdFeatureKey));
   setMethod(defaultCheckoutMethod({firstPackId:firstPack?.entitlementId,passUsable:Boolean(data?.pass.canUse)}));
   setBenefits({owner,key:draft.product.cdFeatureKey,loading:false,eligibility:data,packs,error:!data||wallet.status==='rejected'});
   try{const saved=JSON.parse(sessionStorage.getItem('yeongnyangi:checkout-method')||'null');
    if(saved?.owner===owner&&saved?.key===draft.product.cdFeatureKey&&Date.now()-saved.at<3600000){
     const savedMethod=readSavedCheckoutMethod(saved.method);
     const available=savedMethod==='direct'||savedMethod==='pass'&&data?.pass.canUse||savedMethod==='stones'&&data?.monthly.canUse&&!pricing?.monthlyExcluded||packs.some(pack=>savedMethod===`pack:${pack.entitlementId}`&&pack.available&&pack.remainingUses>0&&pack.eligibleFeatureKeys.includes(draft.product.cdFeatureKey));
     if(available&&savedMethod)setMethod(savedMethod);else setMessage('이전에 선택한 혜택을 적용할 수 없어요. 이용 방법을 다시 골라주세요.');
    }
   }catch{/* Optional preference only; server proof is always required. */}
  });
  return()=>{active=false;};
 },[owner,signedIn,draft.product.cdFeatureKey,pricing?.monthlyExcluded,revision]);
 const current=benefits.owner===owner&&benefits.key===draft.product.cdFeatureKey?benefits:null;
 const eligible=current?.eligibility;
 const packs=current?.packs.filter(pack=>pack.eligibleFeatureKeys.includes(draft.product.cdFeatureKey))||[];
 const passUsable=Boolean(eligible?.pass.canUse);
 const passSnapshot=eligible?.pass.hasActivePass?readSubscriptionSnapshotForUser():null;
 const remainingCoin=passRemainingCoin(passSnapshot);
 const shopContext=readConsultationContext(new URLSearchParams({context:'yeongnyangi',featureKey:draft.product.cdFeatureKey,lang:'ko'}));
 const stones=Boolean(eligible?.monthly.canUse&&!pricing?.monthlyExcluded);
 // FLOW_V2(STEP 5a 파일럿): 이용 방법 목록 대신 한 장 결제 시트. 상담 준비·요청 id·재개는 아래 pay() 와 같은 계약이다.
 const [sheetOpen,setSheetOpen]=useState(false),sheetReturn=useRef('');
 async function prepareSheet(paymentMode:string):Promise<PaymentSheetGateArgs|null>{
  if(!pricing||!draft.ready)return null;
  const startedOwner=owner;
  const row=await draft.onPrepare();if(!row)return null;
  if(account.current!==startedOwner)throw new Error('로그인 계정이 변경됐어요. 상담 내용을 다시 확인해 주세요.');
  const returnTo=resultPath(row.id,'ko');
  if(row.paid||row.state==='AWAITING_DRAW'){openPaidResult(returnTo);return null;}
  if(native&&paymentMode==='DIRECT_KRW'){window.location.assign(checkoutPath(row,'ko'));return null;}
  if(row.product.cdFeatureKey!==pricing.featureKey)throw new Error('상담 상품이 변경됐어요. 내용을 다시 확인해 주세요.');
  sheetReturn.current=returnTo;
  return {featureKey:pricing.featureKey,reason:draft.product.name,requestId:`yn-${row.id}`,cost:pricing.cost,amountKRW:pricing.amountKRW,membershipCreditCost:pricing.membershipCreditCost,resume:buildResume({returnTo})};
 }
 // FLOW_V2 팩(STEP 5b): 아래 pay() 의 팩 분기와 같은 기존 경로(quoteServicePack → consumeServicePack → 결과 이동). 게이트는 부르지 않는다.
 async function redeemSheetPack(gate:PaymentSheetGateArgs,entitlementId:string):Promise<'done'|string>{
  try{
   const quote=await quoteServicePack(gate.requestId,gate.featureKey);
   if(['paid','used'].includes(quote.status)){openPaidResult(sheetReturn.current);return 'done';}
   if(quote.status!=='available'||!quote.candidates.some(pack=>pack.entitlementId===entitlementId&&pack.available))throw new Error('이용권 상태가 변경됐어요. 보유 혜택을 다시 확인해 주세요.');
   await consumeServicePack(gate.requestId,entitlementId);openPaidResult(sheetReturn.current);return 'done';
  }catch(error){
   if(error instanceof ServicePackError&&error.status===401){loginForCurrentPage();return 'done';}
   if(error instanceof ServicePackError)return '이용권 적용 상태를 확인하지 못했어요. 같은 상담에서 다시 확인해 주세요.';
   throw error;
  }
 }
 const sheetPacks:PaymentSheetPacks={items:packs.map(pack=>({id:pack.entitlementId,label:pack.label,remainingUses:pack.remainingUses,available:pack.available})),redeem:redeemSheetPack};
 function sheetResult(result:Awaited<ReturnType<typeof runPaidAccessGate>>):'done'|string{
  const code=String(result.error?.code||'');
  if(result.ok||code==='FORTUNE_ALREADY_PAID'){openPaidResult(sheetReturn.current);return 'done';}
  if(['AUTH_REQUIRED','UNAUTHORIZED'].includes(code)){loginForCurrentPage();return 'done';}
  return ['PAYMENT_CANCELLED','PG_PAYMENT_CANCELLED'].includes(code)?CHECKOUT_CANCELLED_MESSAGE:String(result.error?.message||result.message||'');
 }
 const selectedPack=method.startsWith('pack:')?packs.find(pack=>pack.entitlementId===method.slice(5)):undefined;
 function choose(next:CheckoutMethod){setMethod(next);setDiscount('0');setUsingEvent(false);setMessage('');try{sessionStorage.setItem('yeongnyangi:checkout-method',JSON.stringify({owner,key:draft.product.cdFeatureKey,method:next,at:Date.now()}));}catch{/* Optional display preference. */}}
 const selectedValid=method==='direct'&&validDiscount||method==='pass'&&passUsable||method==='stones'&&stones||Boolean(selectedPack?.available&&selectedPack.remainingUses>0);
 const checking=!auth.authReady||auth.isLoading||signedIn&&(!current||current.loading);
 const deduction=method==='pass'?`${eligible?.pass.label||'꿀단지'} 한도에서 ${won(pricing?.amountKRW||0)} 사용`:method==='stones'?`월정석 ${pricing?.membershipCreditCost.toLocaleString('ko-KR')}개 사용`:selectedPack?`${selectedPack.label} 1회 사용 · 사용 후 ${selectedPack.remainingUses-1}회`:'단건 결제';
 async function pay(){
  if(lock.current||checking)return;
  if(!signedIn){(draft.onLogin||loginForCurrentPage)();return;}
  if(!pricing||!selectedValid||checking)return;
  if(usingEvent&&!(Date.parse(eventMoonstones?.expiresAt||'')>Date.now())){setMessage('출석 월정석 잔액을 다시 확인해 주세요.');return;}
  if(!draft.ready)return;
  lock.current=true;setBusy(true);setMessage('상담 내용을 준비하고 있어요.');
  const startedOwner=owner;
  try{
   const row=await draft.onPrepare();if(!row)return;
   if(account.current!==startedOwner)throw new Error('로그인 계정이 변경됐어요. 상담 내용을 다시 확인해 주세요.');
   const returnTo=resultPath(row.id,'ko');
   if(row.paid||row.state==='AWAITING_DRAW'){openPaidResult(returnTo);return;}
   if(native&&method==='direct'){window.location.assign(checkoutPath(row,'ko'));return;}
   if(row.product.cdFeatureKey!==pricing.featureKey)throw new Error('상담 상품이 변경됐어요. 내용을 다시 확인해 주세요.');
   const requestId=`yn-${row.id}`;
   if(selectedPack){
    setMessage('이용권을 확인하고 있어요.');
    const quote=await quoteServicePack(requestId,pricing.featureKey);
    if(['paid','used'].includes(quote.status)){openPaidResult(returnTo);return;}
    if(quote.status!=='available'||!quote.candidates.some(pack=>pack.entitlementId===selectedPack.entitlementId&&pack.available))throw new Error('이용권 상태가 변경됐어요. 보유 혜택을 다시 확인해 주세요.');
    await consumeServicePack(requestId,selectedPack.entitlementId);openPaidResult(returnTo);return;
   }
   setMessage(method==='direct'?'결제 창을 준비하고 있어요.':'선택한 혜택을 적용하고 있어요.');
   const result=await runPaidAccessGate({featureKey:pricing.featureKey,reason:draft.product.name,requestId,cost:pricing.cost,amountKRW:pricing.amountKRW,
    paymentMode:method==='pass'?'MEMBERSHIP_PASS':method==='stones'?'MOONLIGHT_STONE':undefined,
    allowedPaymentModes:method==='pass'?['pass']:method==='stones'?['monthly']:['direct'],
    membershipCreditCost:pricing.membershipCreditCost,moonstoneQuantity:method==='direct'?quantity:0,
    ...(method==='direct'&&usingEvent?{moonstoneSource:'event',expectedPayableKRW:amount}:{}),disablePassFirst:method!=='pass',resume:buildResume({returnTo})});
   const code=String(result.error?.code||'');
   if(result.ok||code==='FORTUNE_ALREADY_PAID'){openPaidResult(returnTo);return;}
   if(['AUTH_REQUIRED','UNAUTHORIZED'].includes(code)){loginForCurrentPage();return;}
   const stage=checkoutFailureStage(rememberedPaymentStage(requestId),result.error);
   setMessage(stage?checkoutStageMessage(stage,String(result.error?.message||'')):result.error?.message||result.message||'결제 상태를 확인하지 못했어요. 같은 상담에서 다시 확인해 주세요.');
  }catch(error){if(error instanceof ServicePackError&&error.status===401){loginForCurrentPage();return;}setMessage(error instanceof ServicePackError?'이용권 적용 상태를 확인하지 못했어요. 같은 상담에서 다시 확인해 주세요.':error instanceof Error?error.message:'상담 준비 중 문제가 생겼어요. 다시 시도해 주세요.');}
  finally{lock.current=false;setBusy(false);}
 }
 const short=draft.product.questionPlan?ONE_QUESTION_PLANS[draft.product.questionPlan]:null;
 return <section className={styles.checkout} data-one-question={short?'true':undefined} data-yn-checkout data-yn-night aria-labelledby="yn-checkout-title">
  <header className={styles.header}>
   <div className={styles.intro}><h1 id="yn-checkout-title">{short?'한 질문 상담':'마음을 맡길 준비'}</h1>{short?<p>질문에 맞는 분량을 고르고<br/>가격을 확인해 주세요.</p>:<p>당신의 질문을 품고,<br/>영냥이가 푸른 달빛을 밝힐게요.</p>}</div>
   <div className={styles.art} aria-hidden="true"><Image src="/assets/yeongnyangi/checkout-moonblue.webp" width={640} height={640} sizes="(max-width:760px) 160px, 260px" alt="" priority/><span className={styles.fish}/><span className={styles.fish}/></div>
   <blockquote className={styles.question}>{draft.question}</blockquote>
   <div className={styles.trail} aria-hidden="true">{[0,1,2].map(step=><span className={styles.paw} key={step}><i/><i/><i/><i/></span>)}</div>
  </header>
  <div className={styles.layout}>
   <div className={styles.details}><fieldset disabled={busy} className={styles.inputs}>{draft.children}</fieldset></div>
   <aside className={styles.summary} aria-label="상담과 결제 요약">
    <div className={styles.product}>{!short&&<img src={`/assets/yeongnyangi/fish/${draft.product.fishId}.webp`} width={120} height={54} alt=""/>}<div><h2>{draft.product.fishName?`${draft.product.name} · ${draft.product.fishName}`:draft.product.name}</h2><p>{short?`${draft.chapters}장 · ${short.followups?'이어 묻기 '+short.followups+'회':'이어 묻기 없음'}`:`${draft.chapters}개 챕터로 살펴보는 나의 이야기`}</p></div></div>
    {/* D5(카피 덱 #20): 이용 방법을 고르기 전에 가격·이용권·결과 보관을 한 번 더 확인한다. */}
    <dl className={styles.facts} data-yn-checkout-facts="">
     <div><dt>가격</dt><dd className={styles.factAmount}>{native?(ios?'앱 결제 화면에서 금액 확인':'Google Play에서 금액 확인'):won(pricing?.amountKRW||draft.product.priceKRW)}</dd></div>
     {passTier&&!ios&&<div><dt>이용권</dt><dd>{passTier} 이상 이용권이 있으면 남은 한도 안에서 차감돼요</dd></div>}
     <div><dt>결과 보관</dt><dd>영냥이 보관함에 남아요. 다시 열어도 추가 결제가 없어요.<a href="/records/?source=yeongnyangi">보관함 보기</a></dd></div>
    </dl>
    {FLOW_V2?<>
     <div className={styles.action} data-flow-v2-checkout=""><p>{checking?'보유 이용권을 확인하고 있어요.':signedIn&&!draft.ready?draft.hint||'상담 정보를 먼저 확인해 주세요.':'결제 방법과 혜택은 다음 화면에서 확인해요.'}</p><button type="button" className={styles.pay} disabled={busy||checking||signedIn&&(!draft.ready||!pricing)} onClick={()=>{if(!signedIn){(draft.onLogin||loginForCurrentPage)();return;}setSheetOpen(true);}}>{checking?'이용권 확인 중':!signedIn?'로그인하고 이어가기':'결제 진행하기'}</button></div>
     {pricing&&<PaymentSheet open={sheetOpen} onClose={()=>setSheetOpen(false)} productName={draft.product.name} tierName={draft.product.fishName} pricing={pricing} eligibility={eligible||null} eventMoonstones={eventMoonstones} signedIn={signedIn} shopHref={!eligible?.pass.hasActivePass&&shopContext?consultationShopPath(shopContext):undefined} packs={sheetPacks} libraryHref="/records/?source=yeongnyangi" prepare={prepareSheet} onGateResult={sheetResult}/>}
    </>:<>
    <fieldset className={styles.methods} disabled={busy||checking}><legend>이용 방법</legend>
     {checking?<p role="status">보유 이용권과 월정석 확인 중</p>:!signedIn?<p>로그인하면 보유 이용권을 확인할 수 있어요.</p>:<>
      {current?.error&&<p role="alert">보유 혜택을 모두 확인하지 못했어요. <button type="button" onClick={()=>setRevision(value=>value+1)}>다시 확인하기</button></p>}
      {(passUsable||packs.some(pack=>pack.available&&pack.remainingUses>0))&&<p className={styles.passHint}>사용 가능한 이용권을 먼저 선택해 드려요. 원하면 아래에서 바꿀 수 있어요.</p>}
      {packs.map(pack=><label key={pack.entitlementId} className={styles.choice}><input type="radio" name="yn-method" checked={method===`pack:${pack.entitlementId}`} disabled={!pack.available||pack.remainingUses<=0} onChange={()=>choose(`pack:${pack.entitlementId}`)}/><span><strong>{pack.label}</strong><small>{pack.available?`${pack.remainingUses}회 남음 · 이번 상담에 1회 사용`:'만료·소진 또는 회수되어 사용할 수 없어요.'}</small></span></label>)}
      {eligible?.pass.hasActivePass&&!draft.product.questionPlan&&<label className={styles.choice} data-yn-method="pass"><input type="radio" name="yn-method" checked={method==='pass'} disabled={!passUsable} onChange={()=>choose('pass')}/><span><strong>{eligible.pass.label||'내 꿀단지'}</strong><small>{passMethodNote({pass:eligible.pass,coinCost:pricing?.cost||0,remainingWon:remainingCoin===null?'':won(Math.max(0,Math.floor(remainingCoin))*100),upgradeName:passUpgradeNameForAmount(pricing?.amountKRW||0)})}</small></span></label>}
      {!pricing?.monthlyExcluded&&!draft.product.questionPlan&&eligible&&<label className={styles.choice} data-yn-method="stones"><input type="radio" name="yn-method" checked={method==='stones'} disabled={!stones} onChange={()=>choose('stones')}/><span><strong>월정석</strong><small>{pricing?.membershipCreditCost.toLocaleString('ko-KR')}개 사용 · 보유 {eligible.monthly.balance.toLocaleString('ko-KR')}개{!stones?' · 사용 가능 잔액 부족':''}</small></span></label>}
     </>}
     <label className={styles.choice} data-yn-method="direct"><input type="radio" name="yn-method" checked={method==='direct'} onChange={()=>choose('direct')}/><span><strong>단건 결제</strong><small>이번 상담 한 번 · {native?'Google Play에서 금액 확인':won(pricing?.amountKRW||draft.product.priceKRW)}</small></span></label>
     {!checking&&eligible&&!eligible.pass.hasActivePass&&shopContext&&<a className={styles.passShop} href={consultationShopPath(shopContext)} data-yn-pass-shop>꿀단지 보기</a>}
     {method==='direct'&&!native&&pricing&&!pricing.monthlyExcluded&&pricing.monthlyCreditMultiplier===1&&<details><summary>월정석으로 일부 할인받기</summary><MoonstoneDiscountBalance signedIn={signedIn} userId={owner} maxDiscountStones={maxQuantity} selected={quantity} onUse={setDiscount} eventMoonstones={eventMoonstones} usingEvent={usingEvent} onSourceChange={setUsingEvent}/><label>사용할 월정석<input type="number" min={0} step={1} max={maxQuantity} value={discount} onChange={event=>setDiscount(event.target.value)}/></label>{usingEvent?!validDiscount&&<p>1개부터 {maxQuantity.toLocaleString('ko-KR')}개까지 입력해 주세요.</p>:<p>단건 결제 잔액은 1,000원 이상이어야 해요.</p>}</details>}
    </fieldset>
    <div className={styles.action}><p>{checking?'보유 이용권을 확인하고 있어요.':signedIn&&!draft.ready?draft.hint||'상담 정보를 먼저 확인해 주세요.':deduction}</p><div className={styles.total}><span>추가 결제 금액</span><strong>{checking?'확인 중':method==='direct'?(native?'Google Play':validDiscount?won(amount):'수량 확인 필요'):won(0)}</strong></div><button type="button" className={styles.pay} disabled={busy||checking||signedIn&&(!draft.ready||!selectedValid)} onClick={()=>void pay()}>{busy?'상담 준비 중':checking?'이용권 확인 중':!signedIn?'로그인하고 이어가기':method==='direct'?'결제하고 상담 시작하기':'상담 시작하기'}</button></div>
    </>}
    <p className={styles.legal}>결제 전 필요한 정보를 모두 확인해요.</p>
    <p className={styles.legal}><a href={policyHrefs.terms}>이용약관</a> · <a href={policyHrefs.refund}>환불 안내</a> · <a href={policyHrefs.support}>문의하기</a></p>
    <p ref={feedback} tabIndex={-1} className={styles.feedback} role="status">{message}</p>
    {/* 취소한 상담도 영냥이 보관함에 결제 대기로 남는다 — 다시 볼 곳을 한 줄로 둔다. 게이트 호출은 그대로. */}
    {message===CHECKOUT_CANCELLED_MESSAGE&&<a className={styles.libraryLink} href="/records/?source=yeongnyangi">영냥이 보관함에서 다시 보기</a>}
    {message&&!busy&&signedIn&&<button type="button" onClick={()=>setRevision(value=>value+1)}>보유 혜택 다시 확인하기</button>}
   </aside>
  </div>
 </section>;
}
