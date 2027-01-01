import {lifeHistoryConsumer,pinConsultationHistory,readConsultationHistory} from '../lib/consultation-life-history.js';
import { isChartReadingVoice } from '../lib/consultation-chart-reading.js';
import { selectAnswerVoice, selectRecognitionVoice } from '../lib/consultation-answer-contract.js';
import {buildTraitReading,pendingTraitReading,traitProductId,traitReadingApplies,withTarotStance,withTraitInstructions} from './fortune/trait-reading';
import {attachNatalProfile} from './fortune/shared/natal-profile';
import { SUKUYO_IMD_VERSION } from '../lib/imd-sidereal-profile.js';
import { engineFactDigest } from '../lib/engine-fact-snapshot.js';
import {pinDomainFacts,sealDomainFacts,validateDomainFacts} from './fortune/shared/consumer-facts';
import {CONSULTATION_EXPANSION_VERSION,FUSION_EXPANSION_VERSION} from './fortune/consultation-expansion';
import {FUSION_BOOK_VERSION,DIRECT_FUSION_ANSWER} from './fortune/fusion-book';
import {questionEvidence,questionPeriodTiming} from './fortune/ask/question-evidence';
import {conversationView} from './fortune/ask/conversation';
import {questionSkyReading} from './fortune/question-sky-preparation';
import {CONSULTATION_BUDGET_VERSION,consultationBudget,fusionPremiumManifest,allocateConsultationBudget,withRequestedPeriodScope} from './fortune/consultation-budget';
import {QUESTION_POLICY_VERSION,questionDecision,questionTopic,assertQuestionOrder,questionManifest,LONG_QUESTION_BACKGROUND,type QuestionFish} from './fortune/ask/question-policy';
import {ONE_QUESTION_FOLLOWUP_TARGET,ONE_QUESTION_PLANS,ONE_QUESTION_VERSION,oneQuestionManifest,yeoniQuestionManifest} from './fortune/ask/one-question';
import {lifeConsultationManifest,withLifeEditorial,withReportQuestion} from './fortune/life-consultation';
import {QUESTION_BRANCHES_FLAG,questionBranchesOn} from './fortune/life-consultation-contract';
import {LIFE_CONSULTATION_VERSION,lifeAccuracyEnabled} from './fortune/life-consultation-contract';
import {lifeAccuracyByChapter} from './fortune/life-accuracy';
import {withQuestionTier,hasQuestionTier,QUESTION_TIER_VERSION} from './fortune/question-tier';
import {editorialOverlap} from './fortune/editorial-review';
import {COUNSEL_VERSION,counselManifest} from './fortune/counsel-purpose';
import {withSajuCycleEvidence} from './fortune/saju/cycle-evidence';
import {experienceCheckApplies} from './fortune/saju/experience-policy';
import {experienceCheck,parseExperience} from './fortune/saju/experience';
import {calculateScreenSaju} from './fortune/saju/runtime';
import {CALIBRATION_VERSION,experienceKey} from '../../lib/saju/experience-calibration.mjs';
import {nativeContactBoundary} from './fortune/symbolic-locale';
import {CHAPTER_DELIVERY_VERSION,CHAPTER_TIMEOUT_POLICY,chapterLeaseMs,chapterQualityFailure,chapterTimeoutMs,deliveredCharacterCount,hasChapterDeliveryContract} from './chapter-delivery-contract.js';
import {deliveryRefundPending} from './terminal-refund-policy.js';
import { correctedFortune } from "./reading-correction.js";
import { storedChapterDraft, canResumeStoredChapter } from './stored-chapter.js';
import {conciseReadingManifest} from './fortune/concise-reading';
import {withRepeatPolicy} from './fortune/reading-restatement';
import { assertSajuPillarClaims } from "../lib/saju-correction.js";
import { SAJU_ENGINE_VERSION, SAJU_POLICY_VERSION } from "../../lib/korean-calendar/index.js";
import {normalizeGrowthAttribution} from '../../lib/marketing/growth-attribution.mjs';
import {resolveConsultationKind,consultationManifest,consultationDomain} from './fortune/consultation-kinds';
import {isRelationshipReading,RELATIONSHIP_VERSION,relationshipAliases,validateRelationshipQuestion} from './fortune/relationship-contract';
import {extendRelationshipContext} from './fortune/relationship-calculation';
import {readingLocale,readingOutputContext} from './fortune/reading-locale';
import {TAROT_CONSULTATION_VERSION,chatTarotRules,tarotConsultation,type TarotConsultationId} from './fortune/tarot/consultation-contract';
import {calculateTarotConsultation} from './fortune/tarot/consultation-calculation';
import {withChatTarotVoice} from './fortune/tarot/consultation-evidence';
import {TAROT_SPREAD_VERSION,TAROT_SPREAD_KIND,TAROT_DECK_VERSION,tarotSpreadOrder,commitTarotDeck,tarotPicks,tarotSpreadContext,spreadSnapshot,publicTarotSpread} from './fortune/tarot/spread-v3';
import {context as domainContext} from './fortune/shared/domain';
import {readingCharts} from './fortune/reading-presentation';
import { FUSION_LAYOUT_VERSION, FUSION_READING_VERSION, READING_VERSION, READING_V5_VERSION, READING_V6_VERSION, READING_V7_VERSION, QUESTION_SKY_TWO_STAGE_VERSION, readingChapterCount } from './fortune/reading-policy';
import { v7Applies, type ChapterSpecV7 } from './fortune/reading-v7';
import { resolveV7Ledger } from './fortune/reading-v7-ledger';
import { buildV7TimingMatrix, v7TimingSummaries, withV7Timing } from './fortune/reading-v7-timing';
import {validateSpiritInput,spiritPublic,spiritManifest,spiritEvidence} from './fortune/spirit';
import {validateSkyInput} from './fortune/question-sky';
import {skyModes} from './fortune/question-sky-contract';
import {SPIRIT_MODE,SPIRIT_TITLE,SPIRIT_IMAGE,spiritTopics} from './fortune/spirit-contract';
import { ProfileCard } from '../lib/models.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { getEnv } from '../lib/env.js';
import { resolveChargeAmountKRW } from '../lib/portone.js';
import { domains } from './fortune';
import { getProduct, getChatProduct, getOrderProduct, getYeoniQuestionProduct, oneQuestionSaleOpen, resolveStoredProduct, chatTarotKinds } from './payments/catalog';
import { analyze } from './fortune/analysis';
import { readingManifest, questionFactSelectors } from './fortune/reading-manifest';
import { withPracticePlan } from './fortune/practice-plan';
import { withReadingSupplement } from './fortune/reading-supplement';
import { withReadingDepth } from './fortune/reading-depth';
import {withPreventionReading,withPreventionTiming,preventionEligible,PREVENTION_VERSION} from './fortune/prevention';
import { computeCrossDaily } from './fortune/daily-cross';
import { buildEvidencePacket } from './fortune/ask/packet';
import { requestsMonthlyEvidence } from './fortune/ask/monthly';
import { extendAskLocalTiming } from './fortune/ask/wrappers';
import { calculateAskTarot } from './fortune/ask/tarot';
import { analyzeAsk, validateSavedAskAnalysis, ASK_ANALYSIS_VERSION } from './fortune/ask/analysis';
import type { AskAnalysis } from './fortune/ask/analysis';
import { ASK_GUIDE_V4, ASK_GUIDE_V4_FLAG, type EvidencePacket } from './fortune/ask/contracts';
import { consultationClock, consultationPeriod, createConsultation } from './fortune/consultation';
import { enqueueConsultation } from './queue.js';
import { FortuneError, type DomainContext, type DomainId } from './fortune/shared/contracts';
import { CodeDestinyProvider } from './providers/code-destiny';
import {TUNA_PRO_MIN_CALL_MS,TUNA_QUALITY_POLICY,TUNA_REVIEW_MAX_REWRITES,auditTunaChapter,dedupeTunaSentences,tunaProUnavailable,tunaChapterModel,tunaReasoningTask,tunaRoadmapEnd,tunaQualityApplies,tunaRewritesUsed} from './fortune/tuna-quality';
import { StructuredChapterProvider, appendLifeContinuation, lifeContinuationNeed, lifeContinuationOrdinals, LIFE_CONTINUATION_MAX_PER_ORDER, type ChatPersona } from './providers/chapter';
import { INPUT_BUDGET_VERSION } from './providers/input-budget';
import { deliverChapter } from './providers/delivery';
import { salvageTruncatedJsonObject } from '../../lib/llm-text.js';
import { createRequest, commitTarotDraw, readRequest, attachPayment, claimChapter, finishChapter, failChapter, ownerId, saveAskAnalysis, saveChapterDraft, allowedChapterAttempts, holdAutoResumes, userCanRetry, reserveQuestionSkyFollowup } from './repository.js';
import { hasRequestAccess } from './access-methods.js';
import { FOLLOWUP_SUGGEST_FLAG, FOLLOWUP_SUGGEST_VERSION, attachFollowUpSuggestions, rawFollowUpSuggestions } from '../../lib/fortune/follow-up-suggestions.mjs';

/**
 * A v7 snapshot stores its timing matrix once at prepare; every later read re-applies it to the stored
 * context so the rebuilt fact ledger resolves the same IDs prepare assigned. Snapshots without one are
 * returned untouched, so v6 and older requests keep their exact stored analysis.
 */
export function snapshotAnalysis(snapshot:any) {
  const matrix=snapshot?.v7Timing;
  const sukuyo=snapshot?.analysis?.contexts?.sukuyo;
  if(sukuyo?.engineFacts?.options?.providerVersion || sukuyo?.engineVersion===SUKUYO_IMD_VERSION){
    validateDomainFacts(sukuyo);
    const payload = {facts:sukuyo.facts, limitations:sukuyo.limitations, engineVersion:sukuyo.engineVersion};
    if(!sukuyo.engineFacts || sukuyo.engineVersion!==sukuyo.engineFacts.options.providerVersion ||
       engineFactDigest(payload)!==engineFactDigest(sukuyo.engineFacts.facts)) throw new FortuneError('ENGINE_FACT_CONTEXT_MISMATCH',500);
  }
  if(!matrix)return snapshot.analysis;
  const contexts=snapshot.analysis.contexts;
  return {...snapshot.analysis,contexts:{...contexts,[matrix.domain]:withV7Timing(contexts[matrix.domain],matrix)}};
}

/**
 * Seals the finished facts as the last step before a purchase exists, then checks them the way generation will
 * read them. A failure here stops the order before payment instead of failing it afterwards.
 */
function sealPreparedAnalysis(analysis:any,v7Timing:any) {
  if(v7Timing)analysis.contexts[v7Timing.domain]=withV7Timing(analysis.contexts[v7Timing.domain],v7Timing);
  for(const system of Object.keys(analysis.contexts))analysis.contexts[system]=sealDomainFacts(analysis.contexts[system]);
  const stored=snapshotAnalysis(JSON.parse(JSON.stringify({analysis,...(v7Timing?{v7Timing}:{})})));
  for(const context of Object.values(stored.contexts))validateDomainFacts(context as DomainContext);
}

export function providerReady(env: Record<string, unknown>) {
  return Boolean(getEnv(env,'GEMINIF_API_KEY')) && getEnv(env,'LLM_DRY_RUN') !== 'true';
}
async function digest(value: unknown) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function consultationAttempt(body: any) {
  if(body.consultationAttemptId===undefined)return {};
  if(typeof body.consultationAttemptId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.consultationAttemptId))throw new FortuneError('INVALID_CONSULTATION_ATTEMPT');
  return {consultationAttemptId:body.consultationAttemptId};
}
function birthFromProfile(profile: any, timeUnknown: boolean, supplement: any = {}) {
  const b=profile.birth || {}, place=profile.location || {};
  timeUnknown = timeUnknown || (b.timeUnknown === true && !supplement.birthTime);
  const pad=(n: number)=>String(n).padStart(2,'0');
  return {birthDate:`${b.year}-${pad(b.month)}-${pad(b.day)}`,
    ...(!timeUnknown?{birthTime:b.timeUnknown===true && supplement.birthTime ? supplement.birthTime : `${pad(b.hour)}:${pad(b.minute)}`} : {}),
    calendarType:b.calType==='solar'?'solar':'lunar',leapMonth:b.calType==='lunar_leap',
    gender:profile.gender==='M'?'male':profile.gender==='F'?'female':undefined,
    ...(place.tz && Number.isFinite(place.lng) && Number.isFinite(place.lat) ? {birthPlace:{name:place.label,latitude:place.lat,longitude:place.lng,timezone:place.tz}} : supplement.birthPlace ? {birthPlace:supplement.birthPlace} : {}),
  };
}

/** `persona` is a server option of the fortune-chat route; a request body never selects it. */
export type LifeHistoryLoader = (env:Record<string,unknown>, input:{uid:string;profileId:string;cacheOnly?:boolean}) => Promise<any>;

export async function prepareFortune(env: Record<string, unknown>, userId: string, body: any, {persona,checkoutAmountKRW,loadLifeHistory,requireReportQuestion=false}:{persona?:ChatPersona;checkoutAmountKRW?:number;loadLifeHistory?:LifeHistoryLoader;requireReportQuestion?:boolean}={}) {
  if(persona&&body.mode)throw new FortuneError('INVALID_READING_MODE');
  if(persona&&body.fishId!==undefined&&body.questionDecision===undefined)throw new FortuneError('QUESTION_SCOPE_REQUIRED');
  const locale=readingLocale(body.locale);
  // Symbolic modes validate native headings against stable section and evidence IDs.
  const attempt=consultationAttempt(body);
  // 한 질문 등급은 연이만 받는다. 생선 등급이나 다른 상품 번호와 함께 온 주문은 어느 가격인지 알 수 없으므로 거절한다.
  const yeoniQuestion=persona&&body.questionPlan!==undefined?getYeoniQuestionProduct(body.domain,body.questionPlan):undefined;
  if(yeoniQuestion&&(persona!=='yeoni'||body.fishId!==undefined||body.productId!==undefined&&body.productId!==yeoniQuestion.id))throw new FortuneError('QUESTION_PRODUCT_MISMATCH');
  if(persona&&!yeoniQuestion&&body.questionDecision!==undefined&&!['mackerel','salmon','flounder','tuna'].includes(body.fishId))throw new FortuneError('QUESTION_PRODUCT_MISMATCH');
  const product=yeoniQuestion?yeoniQuestion:persona?getChatProduct(body.domain,body.questionDecision!==undefined?body.fishId:undefined):getOrderProduct(body.productId);
  if(product.questionPlan){
    // 한 질문 상담: 질문 판정이 있는 새 주문만, 결제 등록소가 판매를 연 등급만 받는다.
    if(body.mode||body.questionDecision===undefined)throw new FortuneError('QUESTION_PRODUCT_MISMATCH');
    if(typeof body.question!=='string'||!body.question.trim())throw new FortuneError('QUESTION_REQUIRED');
    if(body.question.length>1000)throw new FortuneError('INVALID_QUESTION');
  }
  const amountKRW=checkoutAmountKRW===undefined?product.priceKRW:checkoutAmountKRW;
  if(!Number.isSafeInteger(amountKRW)||amountKRW<=0)throw new FortuneError('PRODUCT_PRICE_UNAVAILABLE',503);
  const decision=body.questionDecision!==undefined&&!body.mode?questionDecision(body.questionDecision):undefined;
  const questionReport=!persona&&!body.mode&&!decision&&body.questionReportVersion===1;
  if(questionReport&&!(typeof body.question==='string'&&body.question.trim()))throw new FortuneError('QUESTION_REQUIRED');
  if(questionReport&&body.question.length>1000)throw new FortuneError('INVALID_QUESTION');
  const reportPin=questionReport?{questionReportVersion:1}:{};
  if(decision){
    // The question form and the purchased result can use different languages.
    // Keep the same scope/price contract; the existing reading locale controls prose.
    assertQuestionOrder(product,decision,body.question||'');
    body={...body,consultationKind:product.domain==='tarot'?'spread':decision.target==='pair'?'compatibility':'ask',topicId:questionTopic(decision.category)};
  }
  if(Object.hasOwn(skyModes,body.mode))return prepareQuestionSky(env,userId,body);
  if(body.mode && body.mode!==SPIRIT_MODE)throw new FortuneError('INVALID_READING_MODE');
  const spiritInput=body.mode===SPIRIT_MODE?validateSpiritInput(body):undefined;
  if(spiritInput&&locale!=='ko'&&nativeContactBoundary(`${body.question} ${spiritInput.situation}`))spiritInput.boundary=true;
  if(spiritInput){product.manifestVersion=READING_VERSION;product.chapterCount=readingChapterCount(product.domain,product.fishId,READING_VERSION);}
  const originalKind=resolveConsultationKind(product,body.consultationKind);
  const kind=decision&&originalKind?{...originalKind,question:true}:originalKind;
  // A chat tarot always uses a v2 question spread; any other kind would leave the chat on an older tarot contract.
  if(persona&&!decision&&product.domain==='tarot'&&!(chatTarotKinds as readonly string[]).includes(kind?.id||''))throw new FortuneError('INVALID_CONSULTATION_KIND');
  const relationship=isRelationshipReading(product.domain,kind?.id)&&product.readingKind==='single';
  const tarotSpec=product.domain==='tarot'&&product.readingKind==='single'?tarotConsultation(kind?.id):undefined;
  const tarotV2=Boolean(tarotSpec);
  // Korean question-first tarot: a catalog spread, a committed deck and a real pick before payment.
  const tarotOrder=(!persona||Boolean(decision))&&product.domain==='tarot'&&product.readingKind==='single'&&kind?.id===TAROT_SPREAD_KIND?tarotSpreadOrder(body,product.fishId,Boolean(decision)):undefined;
  const tarotV3=Boolean(tarotOrder);
  const tarotQuestion=tarotV2||tarotV3;
  if(kind?.koOnly&&locale!=='ko')throw new FortuneError('READING_LOCALE_UNAVAILABLE');
  const relationshipQuestionId=validateRelationshipQuestion(body.relationshipQuestionId);
  const participants=product.domain==='tarot'&&(relationship||tarotV2&&body.participants)?relationshipAliases(body.participants):undefined;
  // Fail-closed: false unless READING_V7_ENABLED, a single-system v6 tier product and a v7 consultation kind.
  const v7=!decision&&!tarotQuestion&&v7Applies(product,kind);
  // 존댓말 is an order-form choice for Yeongnyangi's Korean readings. Chat personas and spirit readings keep their own
  // voice; anything else is 반말. Only 'honorific' enters the identity, so existing orders keep their fingerprints.
  const voiceStyle=!persona&&!body.mode&&locale==='ko'&&body.voiceStyle==='honorific'?'honorific' as const:undefined;
  const askEvidenceEnabled=Boolean(kind?.question&&!spiritInput&&!relationship&&!tarotQuestion&&!decision);
  // body.jongCheck(옛 종격 확인 답)는 받기만 하고 쓰지 않는다. 종격·강약은 원국으로만 판정한다.
  // body.experience(과거 경험 설문)는 설문을 보여 주는 등급에서만 받는다. 대운·세운 해석 보정에만 쓰고 원국 판정에는 쓰지 않는다.
  if(kind){
    if(kind.partner&&!body.partnerProfileId)throw new FortuneError('PARTNER_REQUIRED');
    if(!kind.partner&&body.partnerProfileId)throw new FortuneError('PARTNER_NOT_SUPPORTED');
    body={...body,topicId:kind.id==='ask'?body.topicId:kind.topic,question:questionReport||kind.question||kind.partner&&relationshipQuestionId?body.question:''};
    if(kind.question&&!(typeof body.question==='string'&&body.question.trim()))throw new FortuneError('QUESTION_REQUIRED');
  }
  // The public order route can reopen an old questionless purchase. A cache miss must never create one.
  const legacyReadOnly=requireReportQuestion&&!persona&&!body.mode&&!decision&&!questionReport;
  // New relationship intents survive profile edits and midnight. Read before
  // provider readiness, chart calculation or drawing; uncertain reads stop here.
  let questionIntentId:string|undefined;
  if(decision&&!relationship&&!tarotQuestion&&attempt.consultationAttemptId){
    questionIntentId=await digest({userId,...(persona?{persona}:{}),version:QUESTION_POLICY_VERSION,...attempt,decision,locale,productId:product.id,priceKRW:amountKRW,profileId:body.profileId,question:body.question,birthDetails:body.birthDetails,timeUnknown:body.timeUnknown,...(voiceStyle?{voiceStyle}:{})});
    await connectDb(env);
    try{return await readRequest(env,userId,questionIntentId);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  }
  let relationshipId:string|undefined;
  if(relationship&&attempt.consultationAttemptId){
    relationshipId=await digest({userId,...(persona?{persona}:{}),version:RELATIONSHIP_VERSION,...attempt,...reportPin,...(decision?{questionDecision:decision}:{}),productId:product.id,priceKRW:amountKRW,kind:kind?.id,profileId:body.profileId,partnerProfileId:body.partnerProfileId,question:body.question,relationshipQuestionId,participants,birthDetails:body.birthDetails,timeUnknown:body.timeUnknown,partnerTimeUnknown:body.partnerTimeUnknown});
    await connectDb(env);
    try{return await readRequest(env,userId,relationshipId);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  }
  let tarotIntentId:string|undefined;
  if(tarotV2&&attempt.consultationAttemptId){
    tarotIntentId=await digest({userId,version:TAROT_CONSULTATION_VERSION,...attempt,...reportPin,locale,productId:product.id,priceKRW:amountKRW,kind:kind!.id,question:body.question,participants,...(persona?{persona}:{}),...(voiceStyle?{voiceStyle}:{})});
    await connectDb(env);
    try{return await readRequest(env,userId,tarotIntentId);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  }
  if(tarotV3&&attempt.consultationAttemptId){
    tarotIntentId=await digest({userId,...(persona?{persona}:{}),version:TAROT_SPREAD_VERSION,...attempt,...reportPin,...(decision?{questionDecision:decision}:{}),locale,productId:product.id,priceKRW:amountKRW,kind:kind!.id,question:body.question,spreadId:tarotOrder!.spread.id,spreadVersion:tarotOrder!.spread.version,inputs:tarotOrder!.inputs,...(voiceStyle?{voiceStyle}:{})});
    await connectDb(env);
    try{return await readRequest(env,userId,tarotIntentId);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  }
  // The browser retries with the same attempt. Freeze this report before a profile edit, midnight or provider outage.
  const reportMoment=questionReport?new Date():undefined;
  const reportClock=reportMoment?consultationClock(body.timezone,reportMoment):undefined;
  const orderExperience=(asOf:string)=>experienceCheckApplies(product)&&!spiritInput&&!persona&&!body.mode?parseExperience(body.experience,Number(asOf.slice(0,4))):undefined;
  const reportExperience=reportClock?orderExperience(reportClock.asOf):undefined;
  let reportIntentId:string|undefined;
  if(reportClock&&!relationship&&!tarotQuestion&&attempt.consultationAttemptId){
    reportIntentId=await digest({userId,...reportPin,...attempt,locale,productId:product.id,priceKRW:amountKRW,
      profileId:body.profileId,partnerProfileId:body.partnerProfileId,partnerTimeUnknown:body.partnerTimeUnknown,
      kind:kind?.id,topicId:body.topicId,question:body.question,timezone:reportClock.timezone,
      birthDetails:body.birthDetails,timeUnknown:body.timeUnknown,voiceStyle,
      ...(reportExperience?{experience:experienceKey(reportExperience),experienceVersion:CALIBRATION_VERSION}:{})});
    await connectDb(env);
    try{return await readRequest(env,userId,reportIntentId);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  }
  // 판매 중지 중에도 같은 시도의 저장된 상담은 위에서 그대로 돌려준다.
  if(product.questionPlan&&!oneQuestionSaleOpen(product))throw new FortuneError('PRODUCT_SALE_DISABLED',409);
  if (!legacyReadOnly && !providerReady(env)) throw new FortuneError('LLM_NOT_CONFIGURED',503);
  if (product.domain==='tarot' && product.readingKind==='single') body={...body,profileId:'tarot-question'};
  if (typeof body.profileId !== 'string' || !body.profileId || body.profileId.length>80) throw new FortuneError('PROFILE_REQUIRED');
  await connectDb(env);
  const profile=body.profileId==='tarot-question' && product.domain==='tarot' ? {updatedAt:null} : await withMongoRetry(env,()=>ProfileCard.findOne({userId:ownerId(userId),profileId:body.profileId}).lean());
  if (!profile) throw new FortuneError('PROFILE_NOT_FOUND',404);
  if(body.partnerProfileId && (!['sukuyo',...(kind?.partner?['saju','ziwei','vedic','astrology']:[])].includes(product.domain)||product.readingKind!=='single')) throw new FortuneError('PARTNER_NOT_SUPPORTED');
  let partner;
  if (body.partnerProfileId) {
    if(body.partnerProfileId===body.profileId)throw new FortuneError('DISTINCT_PARTNER_REQUIRED');
    if(typeof body.partnerProfileId!=='string'||body.partnerProfileId.length>80) throw new FortuneError('INVALID_PROFILE');
    partner=await withMongoRetry(env,()=>ProfileCard.findOne({userId:ownerId(userId),profileId:body.partnerProfileId}).lean());
    if(!partner) throw new FortuneError('PROFILE_NOT_FOUND',404);
  }
  const raw={personA:birthFromProfile(profile,body.timeUnknown===true,body.birthDetails || {}),
    ...(partner?{personB:birthFromProfile(partner,body.partnerTimeUnknown===true)}:{}),
    question:body.question,topicId:body.topicId,readingMode:partner||participants?'compatibility':'personal',consultationKind:kind?.id,participants};
  const normalized=Object.fromEntries(product.systems.map(id=>[id,domains[id].validateInput(raw)]));
  for(const input of Object.values(normalized)) {
    for(const person of [input.personA,input.personB])if(!decision&&person && ['flounder','tuna'].includes(product.fishId) &&
      (!person.birthTime || !person.birthPlace || !person.gender)) throw new FortuneError('PREMIUM_BIRTH_REQUIRED');
  }
  const now=reportMoment||new Date();
  const clock=reportClock||consultationClock(body.timezone,now);
  const date=clock.asOf;
  const experience=reportClock?reportExperience:orderExperience(date);
  const fingerprint=await digest({...reportPin,...(experience?{experience:experienceKey(experience),experienceVersion:CALIBRATION_VERSION}:{}),...(locale==='ko'&&!persona&&!body.mode&&(decision||product.readingKind!=='single')?{readingExpansionVersion:product.readingKind!=='single'?FUSION_EXPANSION_VERSION:CONSULTATION_EXPANSION_VERSION}:{}),...(decision?{questionDecision:decision}:{}),...(product.systems.includes("saju")?{sajuEngine:SAJU_ENGINE_VERSION,sajuPolicy:SAJU_POLICY_VERSION}:{}),productId:product.id,priceKRW:amountKRW,profileId:body.profileId,normalized,date,timezone:clock.timezone,consultationVersion:1,...(!spiritInput?{counselVersion:COUNSEL_VERSION}:{}),...(!spiritInput&&preventionEligible(product.fishId)?{preventionVersion:PREVENTION_VERSION}:{}),...(locale!=='ko'?{locale}:{}),...(v7?{manifestVersion:READING_V7_VERSION}:[READING_V6_VERSION,FUSION_READING_VERSION].includes(product.manifestVersion)?{manifestVersion:product.manifestVersion}:{}),...(kind?{consultationKind:kind.id,kindVersion:1}:{}),...(spiritInput?{mode:SPIRIT_MODE,spiritInput}:{}),...(persona?{persona}:{}),...(voiceStyle?{voiceStyle}:{}),...(tarotV3?{tarotSpread:{id:tarotOrder!.spread.id,version:tarotOrder!.spread.version},tarotInputs:tarotOrder!.inputs}:{})});
  const id=reportIntentId||questionIntentId||tarotIntentId||relationshipId||await digest({userId,fingerprint,...attempt,...(relationship?{relationshipVersion:RELATIONSHIP_VERSION}:{}),...(tarotV2?{tarotConsultationVersion:TAROT_CONSULTATION_VERSION}:{}),...(tarotV3?{tarotConsultationVersion:TAROT_SPREAD_VERSION}:{})});
  if(!reportIntentId&&(legacyReadOnly||questionReport||askEvidenceEnabled||relationship||tarotQuestion)) {
    // A retry reads the immutable purchase intent before any calculation or card draw.
    // Storage uncertainty is not permission to recalculate an existing purchase.
    try { return await readRequest(env,userId,id); }
    catch(error:any) {
      if(error?.code!=='FORTUNE_NOT_FOUND')throw error;
      if(legacyReadOnly)throw new FortuneError('QUESTION_REQUIRED');
    }
  }
  // A new form starts a separate purchase; retries in that form keep the same intent.
  // Clients without an attempt retain their original deterministic recovery identity.
  const contexts: Partial<Record<DomainId,DomainContext>>={};
  // New single-system requests use their calculated native facts only; the hub has a separate birth-time contract.
  // Fusion keeps cross-system daily evidence, and stored snapshots return before this new preparation path.
  const crossDaily=product.readingKind!=='single'&&(!kind||kind.question)&&!spiritInput&&!relationship&&!tarotQuestion?computeCrossDaily(env,raw,date,product.systems):Promise.resolve([]);
  for(const system of product.systems) contexts[system]=domains[system].buildContext(
    // No card exists before the buyer picks; the draw route replaces this placeholder with the drawn context.
    tarotV3&&system==='tarot'?domainContext('tarot',{spreadId:tarotOrder!.spread.id,drawPending:true}):
    tarotV2&&system==='tarot'?calculateTarotConsultation(kind!.id as TarotConsultationId):
    (askEvidenceEnabled||relationship)&&system==='tarot' ? calculateAskTarot(normalized[system],product.readingKind!=='single')
      : await domains[system].calculate(normalized[system],{verifiedSukuyo:Boolean(questionIntentId && product.readingKind==='single' && system==='sukuyo' && !partner && !spiritInput),runtimeEnv:env,asOf:date,asOfInstant:now.toISOString(),relationshipReading:relationship,tarotFusion:product.readingKind!=='single',...(system==='saju'&&experience?{experience}:{})}));
  if(contexts.saju&&!spiritInput)contexts.saju=withSajuCycleEvidence(contexts.saju,date);
  if(relationship&&product.domain!=='tarot'){
    const system=product.domain,input=normalized[system];
    const other=input.personB?await domains[system].calculate({...input,personA:input.personB,personB:undefined,readingMode:'personal'},{runtimeEnv:env,asOf:date,asOfInstant:now.toISOString(),relationshipReading:true}):undefined;
    contexts[system]=extendRelationshipContext(contexts[system]!,other,date);
  }
  if(!spiritInput&&preventionEligible(product.fishId)&&contexts.saju)contexts.saju=withPreventionTiming(contexts.saju);
  if(decision)contexts[product.domain]=questionEvidence(contexts[product.domain]!,decision,body.question,date);
  const questionPeriod=decision?consultationPeriod(body.question+' '+decision.period,clock,true):undefined;
  if(decision){
    const input=normalized[product.domain];
    contexts[product.domain]=await questionPeriodTiming(contexts[product.domain]!,decision,questionPeriod,date,async year=>
      (await domains[product.domain].calculate({...input,personB:undefined,readingMode:'personal'},{runtimeEnv:env,asOf:`${year}-07-01`})).facts.find(f=>f.label==='monthlyLuck')?.value,
      product.fishId==='tuna'?tunaRoadmapEnd(date):undefined);
  }
  if(persona&&tarotV2)contexts.tarot=withChatTarotVoice(contexts.tarot!);
  const analysis={...analyze(contexts),question:normalized[product.domain].question,topicId:normalized[product.domain].topicId,readingMode:raw.readingMode,asOf:date};
  let manifest=readingManifest(product,analysis.topicId,raw.readingMode,spiritInput?READING_VERSION:product.manifestVersion);
  if(kind)manifest=consultationManifest(product,kind,analysis.topicId);
  if(tarotV3)manifest=consultationManifest(product,kind,analysis.topicId,tarotOrder!.spread);
  if(tarotQuestion){product.manifestVersion=READING_V6_VERSION;product.chapterCount=manifest.length;}
  if(persona&&tarotV2)manifest=manifest.map(c=>c.focus?{...c,focus:chatTarotRules(c.focus)}:c);
  if(spiritInput)manifest=spiritManifest(manifest);
  // A catalog report keeps its assigned chapters even if the reader mentions another topic or a major cycle.
  const outlineQuestion=questionReport&&kind&&!kind.question&&!(kind.partner&&relationshipQuestionId)?'':body.question||'';
  if(!spiritInput)manifest=counselManifest(manifest,contexts.saju,product.fishId,kind?.id||'personal',outlineQuestion,date);
  let v7Timing;
  if(v7){
    // The whole v7 chain runs once here: the timing matrix is cut from today's pillar, the ledger assigns every
    // fact to exactly one chapter, and the summary line is frozen into the manifest. Generation only re-applies
    // the stored matrix, so it never recomputes a period or resolves a different owner.
    const context=contexts[product.domain]!;
    v7Timing=await buildV7TimingMatrix(context,normalized[product.domain],date,now);
    if(preventionEligible(product.fishId)){
      const enriched=withPreventionTiming(withV7Timing(context,v7Timing));
      v7Timing.facts=v7Timing.facts.map(f=>enriched.facts.find(x=>x.label===f.label)||f);
    }
    manifest=v7TimingSummaries(resolveV7Ledger(manifest as ChapterSpecV7[],withV7Timing(context,v7Timing)),date);
    product.manifestVersion=READING_V7_VERSION;
    product.chapterCount=manifest.length;
  }
  if(locale==='ko'&&!persona&&!body.mode&&product.readingKind!=='single'){manifest=fusionPremiumManifest(product,analysis.topicId);product.chapterCount=manifest.length;product.manifestVersion=READING_V5_VERSION;}
  if(!decision&&!spiritInput&&preventionEligible(product.fishId)){
    if(v7Timing)analysis.contexts[product.domain]=withV7Timing(contexts[product.domain]!,v7Timing);
    manifest=withPreventionReading(manifest,analysis,product.fishId);product.chapterCount=manifest.length;
  }

  if(locale==='ko'&&!persona&&!body.mode&&product.readingKind!=='single')manifest=allocateConsultationBudget(manifest,product.fishId);
  if(decision){
    manifest=product.questionPlan?(yeoniQuestion?yeoniQuestionManifest:oneQuestionManifest)(product.domain,product.questionPlan,decision,tarotOrder?.spread,body.question||'')
      :questionManifest(product.domain,product.fishId as QuestionFish,decision,tarotOrder?.spread,body.question||'',!persona&&!body.mode);
    product.manifestVersion=READING_V6_VERSION;product.chapterCount=manifest.length;
  }
  // New preparation only. The generator and recovery always use the saved
  // manifest, so earlier paid books keep their chapter identities and budgets.
  const lifePlan=!product.questionPlan&&!spiritInput&&!body.mode&&(Boolean(decision)||product.readingKind!=='single');
  if(lifePlan){
    manifest=lifeConsultationManifest(product,manifest,{branches:locale==='ko'&&questionBranchesOn(getEnv(env,QUESTION_BRANCHES_FLAG),product.fishId),accuracy:lifeAccuracyEnabled(env),chartReading:isChartReadingVoice(selectAnswerVoice(env)),decision,question:body.question||'',compact:Boolean(persona),spread:tarotOrder?.spread});
    product.chapterCount=manifest.length;product.manifestVersion=READING_V6_VERSION;
  }
  analysis.consultation=createConsultation(body.question || '',analysis.topicId || 'general',clock,manifest,kind?.id==='ask');
  if(decision){
    analysis.consultation.questionDecision=decision;
    analysis.consultation.period=questionPeriod!;
    // Clarifications and closely related sentences belong to one intent, not one paid unit per punctuation.
    analysis.consultation.questions=[{id:'Q1',text:body.question,chapterId:manifest[0].id}];
  }
  if(!spiritInput)analysis.consultation.counselVersion=COUNSEL_VERSION;
  if(relationship||participants||kind?.partner&&relationshipQuestionId)analysis.consultation.relationship={version:RELATIONSHIP_VERSION,questionId:relationshipQuestionId,participants:participants||(partner?{self:String(profile.name||'나').slice(0,40),partner:String(partner.name||'상대').slice(0,40)}:undefined)};
  if(tarotV2)analysis.consultation.tarotConsultation={version:TAROT_CONSULTATION_VERSION,kind:kind!.id};
  if(tarotV3)analysis.consultation.tarotConsultation={version:TAROT_SPREAD_VERSION,kind:kind!.id,spreadId:tarotOrder!.spread.id};
  if(kind){analysis.consultation.consultationKind=kind.id;analysis.consultation.kindVersion=1;analysis.consultation.kindLabel=tarotV3?tarotOrder!.spread.title:kind.label;if(!kind.question&&(!questionReport||analysis.consultation.period.kind==='default'))analysis.consultation.period={kind:'default',label:kind.professional?(product.domain==='saju'?'계산된 과거·현재·미래 대운의 흐름':'저장된 계산 기준의 현재 시기와 다음 전환'):'출생 성향과 선택한 상담의 조건'};}
  if(!decision&&(!kind||kind.question)&&!relationship&&!tarotQuestion){
  // Questions are answered before the fixed outline, without reducing paid depth.
  if(!lifePlan)manifest[0].focus=(manifest[0].consultationLayout===FUSION_BOOK_VERSION?DIRECT_FUSION_ANSWER+' ':'')+'사용자가 입력한 모든 질문에 먼저 직접 답하고 선택 주제와 연결해 해석한다. 질문이 없으면 선택 주제의 핵심 흐름부터 설명한다.';
  // Each split question keeps its own answer slot, so a long input only drops the backstory, never a question.
  if(String(body.question||'').trim().length>120)manifest[0].focus+=' '+LONG_QUESTION_BACKGROUND;
  if(!lifePlan)manifest[0].excludes=[];
  manifest[0].systems=product.systems;
  const cross=await crossDaily;
  contexts[product.domain]!.facts.push(...cross);
  manifest[0].factSelectors=questionFactSelectors(product.systems,analysis.question || '',analysis.topicId || 'general',cross.map(f=>f.label));
  manifest[0].periodScope='저장된 상담의 기준일과 요청 기간을 다룬다. 해당 기간의 계산 근거가 없으면 실천·점검 기간으로 명시한다. 오늘의 일진·일운·판창가·수비학은 기준일 하루의 근거이고, 세운·월운은 해당 연·월의 근거다. 하루 근거를 다른 날짜나 장기 예측으로 늘리지 않는다.';
  if(!manifest[0].sections)manifest[0].requiredSections=[...(manifest[0].requiredSections || []),'관련 시기'];
  // The question chapter may cross every area, so it keeps only the system-forbidden subjects and drops the
  // sibling-chapter titles the catalog excluded. Ownership is untouched: the other chapters still own their facts.
  if(v7&&!lifePlan){const titles=new Set(manifest.map(c=>c.title));const first=manifest[0] as ChapterSpecV7;first.mustNotCover=first.mustNotCover.filter(t=>!titles.has(t));}
  // 12: the fusion opening now answers the question across every system, so the catalog title (첫 체계의 성향) misnames
  // it. It stays distinct from the later '질문에 대한 답' chapter, which goes deeper on the same question.
  if(!lifePlan&&manifest[0].consultationLayout===FUSION_LAYOUT_VERSION&&kind?.question){
   const prefix=manifest.find(c=>c.layoutRole==='answer')?.title.split(' · ')[0]||'지금의 고민';
   manifest[0].title=`${prefix} · 먼저 짚어 보는 답과 그 바탕`;
  }
  }
  if(!lifePlan&&!spiritInput&&!body.mode)manifest=withLifeEditorial(manifest);
  if(questionReport)manifest=withReportQuestion(manifest);
  // 2026-12-03 질문 계층 계약: 플래그(QUESTION_TIER_V2_ENABLED)가 꺼져 있으면 manifest 는 그대로다. 켜진 새 주문만 snapshot 에 핀을 남긴다.
  if(locale==='ko'&&!persona&&!spiritInput&&!body.mode&&(lifePlan||questionReport))manifest=withQuestionTier(manifest,product.fishId,{domain:consultationDomain(product),kindId:kind?.id,asOf:date,monthRows:getEnv(env,'YEONGNYANGI_BILLED_INPUT_BUDGET_V1')==='true'});
  manifest=withRequestedPeriodScope(manifest,analysis.consultation.period);
  if(spiritInput){
    spiritEvidence(contexts.saju!);
    analysis.consultation.spirit=spiritPublic(spiritInput,now.toISOString(),contexts.saju);
    analysis.consultation.topicLabel=spiritTopics[spiritInput.topic];
    analysis.consultation.period={kind:'default',label:'질문자의 출생 성향과 선택 조건 · 사건 시기 예측 없음'};
    manifest=spiritManifest(manifest);
    product.name=SPIRIT_TITLE;product.image=SPIRIT_IMAGE;
  }
  // 2026-12-24 ask-first-chapter-v4 (opt-in, YEONGNYANGI_ASK_GUIDE_V4): only a new ask order pins it on its own evidence packet.
  const askGuideV4=kind?.id==='ask'&&getEnv(env,ASK_GUIDE_V4_FLAG)==='true';
  const askEvidence=askEvidenceEnabled ? buildEvidencePacket({
    includeSajuCycles:true,...(askGuideV4?{guide:ASK_GUIDE_V4,includeSajuJudgement:true}:{}),
    contexts:await extendAskLocalTiming(contexts,normalized,date),today:date,locale,tier:product.fishId,
    birthProfileAvailable:product.systems.some(system=>Boolean(normalized[system].personA)),
    birthTimeKnown:product.systems.every(system=>system==='tarot'||Boolean(normalized[system].personA?.birthTime)),
    ...(partner?{partnerTimeKnown:product.systems.every(system=>Boolean(normalized[system].personB?.birthTime))}:{}),
  }) : undefined;
  manifest=withRepeatPolicy(conciseReadingManifest(manifest));
  // 2026-12-15 consultation-voice 2.1b: a new Korean 영냥이 book closes with a practice plan (practice-plan.ts). Stored manifests are never rewritten.
  if(locale==='ko'&&!persona&&!spiritInput&&!body.mode)manifest=withPracticePlan(manifest);
  // 2.1e: the same new Korean books, 연이·네오 included, may supplement a short card position or a missing temperament fact.
  if(locale==='ko'&&!spiritInput&&!body.mode)manifest=withReadingSupplement(manifest);
  // 2.1g: the same books plan paragraphs per section, join a weakness to its help and name the calculated timing (reading-depth.ts).
  if(locale==='ko'&&!spiritInput&&!body.mode)manifest=withReadingDepth(manifest);
  // 한 질문 상담은 결제한 장 수를 그대로 지킨다. 뒤의 변환이 장을 늘리거나 줄이면 주문을 만들지 않는다.
  if(product.questionPlan&&manifest.length!==ONE_QUESTION_PLANS[product.questionPlan].chapters)throw new FortuneError('ONE_QUESTION_MANIFEST_MISMATCH',500);
  sealPreparedAnalysis(analysis,v7Timing);
  // 2026-12-17 타고난 성향 먼저: the products switched on in TRAIT_PROFILE_V2 pin their trait lines with the order (fortune/trait-reading.ts).
  // Without a profile the order simply keeps the earlier reading. A spread has no cards yet, so drawTarotSpread fills it in.
  const traitInput={analysis:analysis as any,manifest,systems:product.systems as DomainId[],speech:voiceStyle==='honorific'?'haeyo' as const:'hae' as const};
  // 2-6d: a new tarot-only order also pins the stance rule (cards are the present stance, never a temperament).
  // 한 질문은 해당 운세의 기본 상담과 같은 성향 근거를 쓴다. 판매 ID와 주문 조건은 그대로 둔다.
  const traitSourceId=product.questionPlan?`${product.domain}_${product.fishId}`:product.id;
  const builtTraits=selectAnswerVoice(env)&&traitReadingApplies(env,{productId:traitSourceId,locale,persona,mode:body.mode||spiritInput})
    ? tarotV3?pendingTraitReading(traitInput):buildTraitReading(traitInput):null;
  const traitReading=builtTraits?withTarotStance(builtTraits):null;
  if(traitReading){(analysis as any).traitReading=traitReading;manifest=withTraitInstructions(manifest,product.systems as DomainId[]);}
  const answerVoice=traitReading?selectRecognitionVoice(env):selectAnswerVoice(env);
  // 2-6b: new orders pin the billed input budget (providers/input-budget.ts); orders without it keep the 0.38 budget.
  const inputBudget=getEnv(env,'YEONGNYANGI_BILLED_INPUT_BUDGET_V1')==='true'?INPUT_BUDGET_VERSION:undefined;
  // 2-7: new Korean question orders pin the follow-up suggestion contract (lib/fortune/follow-up-suggestions.mjs); without it the order keeps today's screen.
  const followUpSuggest=getEnv(env,FOLLOWUP_SUGGEST_FLAG)==='true'&&locale==='ko'&&!body.mode&&!spiritInput?FOLLOWUP_SUGGEST_VERSION:undefined;
  // 연이·네오 한 질문 상담도 같은 조건으로 고정한다. 소비처 id 만 따로 둬서 영냥이와 따로 끌 수 있다.
  const lifePin = !experience && !partner && !participants && !kind?.partner && !body.mode && profile.isSelf === true
    ? await pinConsultationHistory(env, lifeHistoryConsumer(persona), userId, body.profileId, loadLifeHistory) : undefined;
  return createRequest(env,userId,id,{profileId:body.profileId,productId:product.id,featureKey:product.cdFeatureKey,
    amountKRW,fingerprint,...(persona?{persona}:{}),
    ...(askEvidence?{generationCheckpoint:{version:'ask-generation-v1',analysisVersion:ASK_ANALYSIS_VERSION,evidence:askEvidence}}:{}),
    growthAttribution:normalizeGrowthAttribution(body.growthAttribution),snapshot:{...reportPin,...(lifePin || {}),...((questionReport||decision||locale==='ko'&&!persona&&!body.mode&&product.readingKind!=='single')?{questionContract:{version:QUESTION_POLICY_VERSION,followups:product.questionPlan?ONE_QUESTION_PLANS[product.questionPlan].followups:consultationBudget(product.fishId).followups,...(product.questionPlan?{oneQuestion:{version:ONE_QUESTION_VERSION,plan:product.questionPlan,chapters:ONE_QUESTION_PLANS[product.questionPlan].chapters}}:{}),...(hasQuestionTier(manifest)?{questionTier:QUESTION_TIER_VERSION}:{}),...(!persona&&!body.mode?{readingBudget:consultationBudget(product.fishId,manifest[0]?.consultationLayout===FUSION_BOOK_VERSION?undefined:CONSULTATION_BUDGET_VERSION)}:persona&&product.questionPlan&&ONE_QUESTION_PLANS[product.questionPlan].followups?{readingBudget:{followup:[...ONE_QUESTION_FOLLOWUP_TARGET]}}:{})}}:{}),deliveryContract:CHAPTER_DELIVERY_VERSION,chapterTimeoutPolicy:CHAPTER_TIMEOUT_POLICY,...(product.fishId==='tuna'?{tunaQualityPolicy:TUNA_QUALITY_POLICY}:{}),...(product.systems.includes("saju")?{natalInput:normalized.saju}:{}),locale,...(persona?{persona}:{}),...(voiceStyle?{voiceStyle}:{}),...(answerVoice?{answerVoice}:{}),...(inputBudget?{inputBudget}:{}),...(followUpSuggest?{followUpSuggest}:{}),...(!body.mode?{outputContext:readingOutputContext(locale,body)}:{}),product:{...product,priceKRW:amountKRW},analysis,manifest,profileUpdatedAt:profile.updatedAt,...(tarotV2?{tarotConsultation:{version:TAROT_CONSULTATION_VERSION,kind:kind!.id}}:{}),...(tarotV3?{tarotConsultation:{version:TAROT_SPREAD_VERSION,kind:kind!.id},tarotSpread:spreadSnapshot(tarotOrder!.spread),tarotInputs:tarotOrder!.inputs,tarotDeck:commitTarotDeck()}:{}),...(spiritInput?{normalized}: {}),...(v7Timing?{v7Timing}:{})}},tarotV3?{initialState:'AWAITING_DRAW'}:{});
}

/** Tuna self-review without a call (2026-12-25): when the audit finds only repeated sentences, dropping them keeps
 * every other sentence as written. The same acceptance bar as a rewrite applies (clean audit, at least 90% of the draft);
 * otherwise the LLM review below runs as before. It spends no review budget. */
function dedupedTunaDraft(requestId:string,ordinal:number,input:any,draft:any){
  const issues=auditTunaChapter(draft,input);
  if(issues.length!==1||issues[0]!=='TUNA_DUPLICATE_SENTENCE')return undefined;
  const body=dedupeTunaSentences(draft,input);
  if(!body||auditTunaChapter(body,input).length||deliveredCharacterCount(body)<deliveredCharacterCount(draft)*0.9)return undefined;
  console.info('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,code:'TUNA_SELF_REVIEW',outcome:'deduped',issues,
    chars:[deliveredCharacterCount(draft),deliveredCharacterCount(body)]}));
  return {...body,selfReview:'deduped'};
}

/** Tuna self-review: one rewrite of a chapter whose local audit finds a problem, inside the remaining lease.
 * It never blocks delivery; any failure, timeout or worse rewrite keeps the first draft. */
async function reviewTunaChapter(env:Record<string,unknown>,row:any,requestId:string,source:string,input:any,draft:any,natalFacts:unknown,startedAt:number){
  const issues=auditTunaChapter(draft,input);
  const ordinal=row.chapters.length;
  const log=(outcome:string,extra:Record<string,unknown>={})=>console.info('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,code:'TUNA_SELF_REVIEW',outcome,issues,...extra}));
  if(!issues.length){log('clean');return undefined;}
  // Keep 60 seconds of the lease for validation and the persisted commit. A Pro rewrite needs its own floor;
  // without it the call times out and only adds cost, while the draft is delivered either way.
  const remaining=chapterLeaseMs(row)-(Date.now()-startedAt)-60000;
  const proUnavailable=tunaProUnavailable(row),task=tunaReasoningTask(row.snapshot,row.snapshot.manifest[ordinal],proUnavailable);
  if(remaining<(task?TUNA_PRO_MIN_CALL_MS:60000)){log('skipped-time');return undefined;}
  try {
    const reviewer=new CodeDestinyProvider(env,{serviceId:row.featureKey,requestId,access:row.accessMethod || (row.paymentId?'DIRECT_KRW':''),
      sectionGroup:`${ordinal+1}-review`,attempt:Number(row.chapterAttempts?.[ordinal] || 1),generationSource:source},
      {owner:String(row.userId),skipRead:true},Math.min(chapterTimeoutMs(row),remaining),tunaChapterModel(env,row.snapshot,row.snapshot.manifest[ordinal],proUnavailable),task);
    const raw=await new StructuredChapterProvider(reviewer).generateChapter({...input,repair:{code:'TUNA_SELF_REVIEW',issues}});
    const body:any=deliverChapter(raw,input);
    if(natalFacts)assertSajuPillarClaims(body,natalFacts);
    const after=auditTunaChapter(body,input);
    if(after.length>=issues.length||deliveredCharacterCount(body)<deliveredCharacterCount(draft)*0.9){log('kept-draft',{after});return {kept:true as const};}
    log('rewritten',{after});
    return {raw,body:{...body,selfReview:'rewritten'},receipt:reviewer.receipt};
  } catch(error:any) {
    if(error instanceof FortuneError&&error.code==='LLM_CONTENT_BLOCKED')throw error;
    log('failed',{error:String(error?.code||error?.message||'unknown').slice(0,80)});
    // The call was made, so it counts against the review budget like a kept draft.
    return {kept:true as const};
  }
}

/** Life-accuracy continuation: one call for a chapter under its 80% floor, appended to the written body.
 * The per-order marker is stored before the call, so a re-entry or queue retry never calls again; any failure keeps the chapter. */
async function continueLifeChapter(env:Record<string,unknown>,row:any,userId:string,requestId:string,token:string,source:string,input:any,generated:unknown,draft:any,natalFacts:unknown,startedAt:number){
  const ordinal=row.chapters.length;
  const chars=deliveredCharacterCount(draft);
  const needChars=lifeContinuationNeed(input.chapter,chars);
  const used=row.generationCheckpoint?.lifeContinuations||{};
  const log=(outcome:string,extra:Record<string,unknown>={})=>console.info('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,code:'LIFE_CONTINUATION',outcome,chars,needChars,...extra}));
  if(!needChars||used[ordinal]||Object.keys(used).length>=LIFE_CONTINUATION_MAX_PER_ORDER||!lifeContinuationOrdinals(row.snapshot.manifest).includes(ordinal))return undefined;
  // Keep 60 seconds of the lease for validation and the persisted commit, as the tuna review does.
  const remaining=chapterLeaseMs(row)-(Date.now()-startedAt)-60000;
  if(remaining<60000){log('skipped-time');return undefined;}
  try{await saveChapterDraft(env,userId,requestId,token,ordinal,{reservedAt:new Date().toISOString(),needChars},'lifeContinuations');}
  catch{log('skipped-reservation');return undefined;}
  const provider=new CodeDestinyProvider(env,{serviceId:row.featureKey,requestId,access:row.accessMethod || (row.paymentId?'DIRECT_KRW':''),
    sectionGroup:`${ordinal+1}-cont`,attempt:Number(row.chapterAttempts?.[ordinal] || 1),generationSource:source},
    {owner:String(row.userId),skipRead:true},Math.min(chapterTimeoutMs(row),remaining));
  try{
    const text=(draft.blocks||[]).filter((b:any)=>b?.id!=='evidence').flatMap((b:any)=>b?.paragraphs||[]).join('\n\n');
    const raw=await new StructuredChapterProvider(provider).generateChapter({...input,continuation:{text,needChars}});
    const content=(typeof raw==='string'?JSON.parse(raw):raw as any)?.content;
    const merged=appendLifeContinuation(generated,content);
    if(!merged){log('kept-draft',{reason:'no-new-paragraph'});return undefined;}
    // The same correction and validation as the first draft; a failure keeps it.
    const body:any=deliverChapter(JSON.stringify(merged),input);
    if(natalFacts)assertSajuPillarClaims(body,natalFacts);
    const after=deliveredCharacterCount(body);
    if(after<=chars){log('kept-draft',{after});return undefined;}
    log('continued',{after});
    return {raw:JSON.stringify(merged),body,receipt:provider.receipt};
  }catch(error:any){
    if(error instanceof FortuneError&&error.code==='LLM_CONTENT_BLOCKED')throw error;
    log('failed',{error:String(error?.code||error?.message||'unknown').slice(0,80)});
    return undefined;
  }
}

/** The buyer's pick over the committed deck. A repeat call returns the stored draw unchanged (refresh, retry, return). */
export async function drawTarotSpread(env: Record<string, unknown>, userId: string, requestId: string, body: any) {
  await connectDb(env);
  const row=await readRequest(env,userId,requestId);
  if(row.snapshot?.tarotConsultation?.version!==TAROT_SPREAD_VERSION)throw new FortuneError('TAROT_DRAW_NOT_AVAILABLE',409);
  if(row.snapshot.tarotDraw)return row;
  if(row.state!=='AWAITING_DRAW')throw new FortuneError('TAROT_DRAW_NOT_AVAILABLE',409);
  const spread=row.snapshot.tarotSpread;
  const {method,picks}=tarotPicks(body,spread.cardCount);
  // Yeoni and Neo speak in their own voice here too. The wording changes before the facts are pinned, or the pin rejects them.
  const drawnContext=tarotSpreadContext(spread,row.snapshot.tarotDeck,picks,row.snapshot.tarotInputs||{});
  const tarot=domains.tarot.buildContext(pinDomainFacts(attachNatalProfile(row.persona?withChatTarotVoice(drawnContext):drawnContext, row.snapshot.tarotInputs || {}, {runtimeEnv:env}), row.snapshot.tarotInputs || {}, {runtimeEnv:env}));
  // The cards decide the stance, so a pinned order writes its trait lines in the same single update as the draw.
  const analysis=row.snapshot.analysis,pinned=analysis.traitReading;
  const drawn=pinned?.pending?buildTraitReading({analysis:{...analysis,contexts:{...analysis.contexts,tarot}},manifest:row.snapshot.manifest,systems:['tarot'],speech:pinned.speech}):null;
  // The stance rule is whatever the order pinned when it was prepared (2-6d); an order prepared before keeps none.
  const traitReading=pinned?.pending?drawn?{...drawn,...(pinned.stance?{stance:pinned.stance}:{})}:{...pinned,pending:false}:undefined;
  return commitTarotDraw(env,userId,requestId,{context:tarot,...(traitReading?{traitReading}:{}),draw:{version:TAROT_DECK_VERSION,method,picks,drawnAt:new Date().toISOString()}});
}

/** Legacy pre-payment 종격 question. Past experience no longer decides the natal chart, so old clients get no question. */
export async function jongCheckFortune(_env: Record<string, unknown>, _userId: string, _body: any) {
  return {check:null};
}

/** Pre-payment past-experience survey years: the same profile, supplement and consultation day prepareFortune will use. Read-only, no LLM. */
export async function experienceCheckFortune(env: Record<string, unknown>, userId: string, body: any) {
  const product=getProduct(body.productId);
  if(!experienceCheckApplies(product))return {check:null};
  if (typeof body.profileId !== 'string' || !body.profileId || body.profileId.length>80) throw new FortuneError('PROFILE_REQUIRED');
  await connectDb(env);
  const profile=await withMongoRetry(env,()=>ProfileCard.findOne({userId:ownerId(userId),profileId:body.profileId}).lean());
  if (!profile) throw new FortuneError('PROFILE_NOT_FOUND',404);
  const input=domains.saju.validateInput({personA:birthFromProfile(profile,body.timeUnknown===true,body.birthDetails || {})});
  return {check:experienceCheck(calculateScreenSaju(input.personA!,new Date(consultationClock(body.timezone).asOf)),!!input.personA!.birthTime)};
}

async function prepareQuestionSky(env:Record<string,unknown>,userId:string,body:any){
  if(body.mode==='horary-v1')throw new FortuneError('HORARY_FREE_PROMPT_REQUIRED');
  const locale=readingLocale(body.locale);
  const input=validateSkyInput(body);
  if(locale!=='ko'&&nativeContactBoundary(`${input.question} ${input.situation}`))input.boundary=true;
  const product=getProduct('saju_flounder');
  const fingerprint=await digest({input,...(locale!=='ko'?{locale}:{}),priceKRW:product.priceKRW,version:QUESTION_SKY_TWO_STAGE_VERSION});
  const id=await digest({userId,fingerprint,...consultationAttempt(body)});
  await connectDb(env);
  // Existing paid or partial snapshots always win, even when a provider is down
  // or a later version changes the interpretation. Never recalculate a purchase.
  try{return await readRequest(env,userId,id);}catch(error:any){if(error?.code!=='FORTUNE_NOT_FOUND')throw error;}
  if(!providerReady(env))throw new FortuneError('LLM_NOT_CONFIGURED',503);
  const {moment,calculated,manifest,analysis}=await questionSkyReading(env,input,locale,product);
  // New purchases use the registry flounder contract; old snapshots are never rewritten.
  return createRequest(env,userId,id,{profileId:'question-sky',productId:product.id,featureKey:product.cdFeatureKey,amountKRW:product.priceKRW,fingerprint,
    growthAttribution:normalizeGrowthAttribution(body.growthAttribution),snapshot:{deliveryContract:CHAPTER_DELIVERY_VERSION,chapterTimeoutPolicy:CHAPTER_TIMEOUT_POLICY,...(locale!=='ko'?{locale}:{}),...(selectAnswerVoice(env)?{answerVoice:selectAnswerVoice(env)}:{}),product,analysis,manifest,input,questionSkyStage:{version:QUESTION_SKY_TWO_STAGE_VERSION,firstChars:manifest[0].targetChars?.[0],followupChars:manifest[1].targetChars?.[0]},questionMoment:{...moment,date:moment.date.toISOString()},calculation:{raw:calculated.raw,audit:calculated.audit,moonMotion:calculated.moonMotion}}});
}

export async function submitQuestionSkyFollowup(env:Record<string,unknown>,userId:string,requestId:string,question:unknown){
  if(!providerReady(env))throw new FortuneError('LLM_NOT_CONFIGURED',503);
  const row=await reserveQuestionSkyFollowup(env,userId,requestId,question);
  await enqueueConsultation(env,row);
  return row;
}

/** `access` is the buyer's choice for a fortune-chat consultation (per-use-access.js); Yeongnyangi requests ignore it. */
export async function activateFortune(env: Record<string, unknown>, userId: string, requestId: string, {access}:{access?:string}={}) {
  const request=await readRequest(env,userId,requestId);
  const currentProduct=resolveStoredProduct(request.productId);
  const row=await attachPayment(env,userId,requestId,resolveChargeAmountKRW(env,request.amountKRW),{currentAmountKRW:currentProduct.priceKRW,access});
  await enqueueConsultation(env,row);
  return row;
}

export async function generateNextChapter(env: Record<string, unknown>, userId: string, requestId: string, source: 'queue'|'scheduled' = 'queue', loadLifeHistory?:LifeHistoryLoader) {
  const storedOnly=!providerReady(env);
  if(storedOnly&&!canResumeStoredChapter(await readRequest(env,userId,requestId)))
    throw new FortuneError('LLM_NOT_CONFIGURED',503);
  const {row,token}=await claimChapter(env,userId,requestId,source,{storedOnly});
  if(!token) return row;
  const ordinal=row.chapters.length;
  const startedAt=Date.now();let stage='provider';let result:any;let sharedProvider:CodeDestinyProvider|undefined;
  try {
    const draft=storedChapterDraft(row);
    if(draft) result=draft.body;
    else {
      // A stored-only claim cannot turn into a paid provider call after a race.
      if(storedOnly||!providerReady(env))throw new FortuneError('LLM_NOT_CONFIGURED',503);
      // Before the draw the tarot context is only {spreadId, drawPending}; a call then invents the cards.
      if(row.snapshot?.tarotConsultation?.version===TAROT_SPREAD_VERSION&&!row.snapshot.tarotDraw)throw new FortuneError('TAROT_DRAW_REQUIRED',409);
      // The context itself decides: a placeholder with no cards fails whatever the snapshot markers say.
      const tarotFacts=row.snapshot?.analysis?.contexts?.tarot?.facts;
      if(Array.isArray(tarotFacts)&&tarotFacts.some((f:any)=>f?.label==='drawPending'&&f.value===true)&&!tarotFacts.some((f:any)=>f?.label==='cards'&&Array.isArray(f.value)&&f.value.length))
        throw new FortuneError('TAROT_DRAW_REQUIRED',409);
      const historyReader = row.snapshot.lifeHistoryRevision && ordinal === row.snapshot.manifest.length - 1
        ? () => readConsultationHistory(env, lifeHistoryConsumer(row.snapshot.persona), row.snapshot, row.userId, row.profileId, loadLifeHistory, row.snapshot.analysis?.consultation?.questionDecision?.category, row.snapshot.product?.systems?.every((system:string)=>system==="tarot")) : undefined;
      sharedProvider=new CodeDestinyProvider(env,{serviceId:row.featureKey,requestId,
        access:row.accessMethod || (row.paymentId?'DIRECT_KRW':''),sectionGroup:String(ordinal+1),
        attempt:Number(row.chapterAttempts?.[ordinal] || 1),generationSource:source},
        // Storage retries can reuse the response; other retries bypass any
        // rejected cached output, including failures with legacy quality codes.
        {historyReader,owner:String(row.userId),skipRead:Number(row.chapterAttempts?.[ordinal] || 1)>1 && row.lastFailure?.stage!=='storage'},
        chapterTimeoutMs(row),tunaChapterModel(env,row.snapshot,row.snapshot.manifest[ordinal],tunaProUnavailable(row)),tunaReasoningTask(row.snapshot,row.snapshot.manifest[ordinal],tunaProUnavailable(row)));
      let ask: {analysis:AskAnalysis;evidence:EvidencePacket}|undefined;
      if(row.generationCheckpoint?.version==='ask-generation-v1') {
        const consultation=row.snapshot.analysis.consultation;
        const saved=row.generationCheckpoint.analysis;
        if(saved) {
          validateSavedAskAnalysis(saved,consultation);
        } else {
          stage='analysis';
          const providerForAnalysis=sharedProvider;
          const analysis=await analyzeAsk(consultation,(system,data)=>providerForAnalysis.analyzeQuestion(system,data),row.generationCheckpoint.analysisVersion===ASK_ANALYSIS_VERSION?ASK_ANALYSIS_VERSION:'ask-analysis-v1');
          stage='storage';
          await saveAskAnalysis(env,userId,requestId,token,analysis);
        }
        // Recheck access after analysis/storage before paying for the chapter call.
        const current=await readRequest(env,userId,requestId);
        if(current.state!=='GENERATING'||current.leaseToken!==token)throw new FortuneError('GENERATION_LEASE_LOST',409);
        // Later chapters also need the saved monthly evidence when the question
        // requests it. This reuses the checkpoint; it never re-runs analysis.
        if(ordinal===0 || saved?.version===ASK_ANALYSIS_VERSION || requestsMonthlyEvidence(consultation)) {
          const checkpoint=current.generationCheckpoint;
          if(checkpoint?.version!=='ask-generation-v1'||!checkpoint.evidence||!checkpoint.analysis)
            throw new FortuneError('INVALID_ASK_CHECKPOINT',500);
          validateSavedAskAnalysis(checkpoint.analysis,consultation);
          ask={analysis:checkpoint.analysis,evidence:checkpoint.evidence};
        }
      }
      stage='provider';
      const repair=Number(row.chapterAttempts?.[ordinal] || 0)>1 && (row.lastFailure?.stage==='quality'||chapterQualityFailure(row.lastFailure?.code))
        ? {code:row.lastFailure.code}:undefined;
      const followupQuestion=ordinal===1&&row.snapshot?.questionSkyStage?.version===QUESTION_SKY_TWO_STAGE_VERSION
        ? row.generationCheckpoint?.followup?.question : undefined;
      if(ordinal===1&&row.snapshot?.questionSkyStage?.version===QUESTION_SKY_TWO_STAGE_VERSION&&!followupQuestion)
        throw new FortuneError('FOLLOWUP_NOT_SUBMITTED',409);
      const input={deliveryContract:CHAPTER_DELIVERY_VERSION,locale:readingLocale(row.snapshot.locale),outputContext:row.snapshot.outputContext,chapter:row.snapshot.manifest[ordinal],analysis:snapshotAnalysis(row.snapshot),previous:row.chapters,repair,ask,followupQuestion,persona:row.snapshot.persona,voiceStyle:row.snapshot.voiceStyle,answerVoice:row.snapshot.answerVoice??null,tunaQuality:tunaQualityApplies(row.snapshot),...(row.snapshot.inputBudget?{inputBudget:row.snapshot.inputBudget}:{}),...(row.snapshot.followUpSuggest&&getEnv(env,FOLLOWUP_SUGGEST_FLAG)==='true'?{followUpSuggest:row.snapshot.followUpSuggest}:{})};
      if(!input.chapter) throw new FortuneError('INVALID_MANIFEST',500);
      const provider=new StructuredChapterProvider(sharedProvider);
      const natalFacts=input.analysis.contexts?.saju?.facts.find(f=>f.label==='pillars')?.value;
      // A length-only shortfall that passed every other check. The repair after it, or the last attempt,
      // delivers the longest such draft instead of holding the paid order for length (D8, principle 17).
      const kept=row.generationCheckpoint?.shortDrafts?.[ordinal];
      let generated:unknown,short:any,truncated:FortuneError|undefined,firstSuggestions:unknown[]=[];
      try {
        try { generated=await provider.generateChapter(input); }
        catch(error:any) {
          // S9-Y: a reply cut at the token cap keeps what it finished. It passes the same delivery checks
          // (every section present, no cutoff marker) or the attempt still ends CHAPTER_TRUNCATED, whose retry doubles the cap.
          const salvaged=error?.code==='CHAPTER_TRUNCATED'&&typeof error.truncatedText==='string'?salvageTruncatedJsonObject(error.truncatedText):null;
          if(!salvaged)throw error;
          generated=salvaged;truncated=error;
        }
        stage='quality';
        if(input.followUpSuggest)firstSuggestions=rawFollowUpSuggestions(generated);
        try { result=deliverChapter(generated,input); }
        catch(error:any) { if(!error?.shortCandidate)throw truncated||error; short=error.shortCandidate; }
        if(truncated&&result)console.info('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,code:'CHAPTER_TRUNCATION_SALVAGED'}));
        // chapter.ts corrects the reader's pillars first; a claim left here keeps a quality code so the one repair can name it.
        if(natalFacts)try{assertSajuPillarClaims(result||short,natalFacts);}catch{throw new FortuneError('SAJU_PILLAR_CONTRADICTION');}
      } catch(error) {
        // Safety and engine-fact failures stay fatal; any other failure delivers the kept draft.
        if(!kept?.body || (error instanceof FortuneError && (error.code==='LLM_CONTENT_BLOCKED'||error.code.startsWith('ENGINE_FACT_'))))throw error;
        result=undefined;short=undefined;
      }
      let draftReceipt=sharedProvider.receipt;
      if(!result){
        const best=short&&(!kept?.body||deliveredCharacterCount(short)>deliveredCharacterCount(kept.body))?{raw:generated,body:short}:kept;
        if(!kept?.body&&Number(row.chapterAttempts?.[ordinal] || 1)<allowedChapterAttempts(row,ordinal)){
          stage='storage';
          await saveChapterDraft(env,userId,requestId,token,ordinal,{raw:generated,body:short,receipt:sharedProvider.receipt},'shortDrafts');
          stage='quality';
          throw truncated||new FortuneError('CHAPTER_TOO_SHORT');
        }
        if(best===kept) draftReceipt=kept.receipt;
        generated=best.raw;result={...best.body,shortDelivery:true};
        console.info('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,code:'CHAPTER_SHORT_DELIVERED',
          chars:deliveredCharacterCount(result),target:input.chapter.minimumChars,kept:best===kept}));
      }
      if(input.chapter.accuracyVersion&&!result.shortDelivery){
        const continued=await continueLifeChapter(env,row,userId,requestId,token,source,input,generated,result,natalFacts,startedAt);
        if(continued){generated=continued.raw;result=continued.body;}
      }
      const deduped=input.tunaQuality&&input.locale==='ko'&&!repair&&!result.shortDelivery?dedupedTunaDraft(requestId,ordinal,input,result):undefined;
      if(deduped)result=deduped;
      else if(input.tunaQuality&&input.locale==='ko'&&!repair&&!result.shortDelivery&&tunaRewritesUsed(row.chapters)<TUNA_REVIEW_MAX_REWRITES){
        const reviewed=await reviewTunaChapter(env,row,requestId,source,input,result,natalFacts,startedAt);
        if(reviewed&&'kept' in reviewed)result={...result,selfReview:'kept'};
        else if(reviewed){generated=reviewed.raw;result=reviewed.body;draftReceipt=reviewed.receipt;}
      }
      // 2-7: the question chapter keeps 3 follow-up suggestions (the model's valid ones, then prepared lines). Never fails the chapter.
      if(input.followUpSuggest){
        const raw=rawFollowUpSuggestions(generated);
        try{result=attachFollowUpSuggestions(result,{followUpSuggestions:raw.length?raw:firstSuggestions},{consultation:input.analysis.consultation,persona:input.persona,voiceStyle:input.voiceStyle});}
        catch(error){console.warn('[yeongnyangi-followup-suggest]',JSON.stringify({chapter:ordinal,error:String((error as Error)?.message||error).slice(0,120)}));}
      }
      stage='storage';
      if(input.chapter.editorialVersion===LIFE_CONSULTATION_VERSION){
        const warnings=editorialOverlap(result,row.chapters);
        if(Object.values(warnings).some(Boolean))console.info('[yeongnyangi-editorial]',JSON.stringify({chapter:ordinal,...warnings}));
      }
      await saveChapterDraft(env,userId,requestId,token,ordinal,{raw:generated,body:result,receipt:draftReceipt});
    }
    stage='storage';
    const completed=await finishChapter(env,userId,requestId,token,ordinal,result,row.snapshot.manifest.length);
    if(!completed) throw new FortuneError('GENERATION_LEASE_LOST',409);
    console.info('[yeongnyangi-generation]',JSON.stringify({requestId,productId:row.productId,chapter:ordinal,
      stage:'checkpoint',source,durationMs:Date.now()-startedAt,state:completed.state,recordedAt:new Date().toISOString()}));
    return completed;
  } catch(error) {
    if(stage==='storage'&&result) {
      try {
        const stored=await readRequest(env,userId,requestId);
        if(stored.state!=='REFUNDED'&&JSON.stringify(stored.chapters?.[ordinal])===JSON.stringify(result))return stored;
      } catch { /* Keep the existing storage failure checkpoint if reread is unavailable. */ }
    }
    const code=error instanceof FortuneError?error.code:stage==='storage'?'RESULT_STORAGE_UNAVAILABLE':'GENERATION_FAILED';
    if(stage==='provider'&&chapterQualityFailure(code))stage='quality';
    const detail=error instanceof FortuneError?error.detail:undefined;
    console.warn('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,stage,durationMs:Date.now()-startedAt,code,detail}));
    const allowedAttempts=allowedChapterAttempts(row,ordinal);
    const askQuality=stage==='quality'&&ordinal===0&&row.generationCheckpoint?.version==='ask-generation-v1';
    // One existing-budget quality regeneration at most. A second rejection
    // preserves the paid request and saved chapters for support review.
    const review=askQuality&&!hasChapterDeliveryContract(row)&&(row.lastFailure?.stage==='quality'||Number(row.chapterAttempts?.[ordinal] || 0)>=allowedAttempts);
    try { await failChapter(env,userId,requestId,token,review?'ASK_LIMITED_REVIEW_REQUIRED':code,
      row.chapterAttempts?.[ordinal] || 1,stage,stage==='storage'?Number.MAX_SAFE_INTEGER:allowedAttempts,review?code:detail,ordinal,sharedProvider?.receipt); }
    catch { console.warn('[yeongnyangi-generation]',JSON.stringify({requestId,chapter:ordinal,stage:'failure_checkpoint',code})); }
    throw error;
  }
}

export function presentFortune(row: any) {
  const originalRow = row;
  row = correctedFortune(row);
  const correctionApplied = row !== originalRow;
  const symbolic=Boolean(row.snapshot.analysis.consultation?.spirit||row.snapshot.analysis.consultation?.questionSky);
  const errorCode=row.errorCode==='ASK_LIMITED_REVIEW_REQUIRED'?'GENERATION_REVIEW_REQUIRED':row.errorCode;
  const refundPending=deliveryRefundPending(row)&&row.state!=='REFUNDED';
  const complete=row.state==='COMPLETED',awaitingFollowup=row.state==='AWAITING_FOLLOWUP',awaitingDraw=row.state==='AWAITING_DRAW',blocked=row.state==='REFUNDED'||refundPending||errorCode==='PAYMENT_NOT_ACTIVE';
  // A held order is still being recovered server-side: saved chapters stay readable and nothing asks the buyer to pay or chase.
  const held=!complete&&!blocked&&errorCode==='GENERATION_REVIEW_REQUIRED';
  // The buyer may retry a stopped chapter, or a held one whose budget ran out, a capped number of times.
  const canRetryNow=userCanRetry(row);
  const recovery={requestId:String(row._id),savedChapters:row.chapters.length,totalChapters:row.snapshot.manifest.length,
    refundPending,providerNeeded:!complete&&!blocked&&!awaitingFollowup&&!awaitingDraw&&row.chapters.length<row.snapshot.manifest.length,retryable:!complete&&!awaitingFollowup&&!awaitingDraw&&!blocked&&!held,
    canRetryNow,nextAttemptAt:row.nextAttemptAt || null,reviewRequired:held,
    nextAction:complete?'reread':awaitingDraw?'draw':blocked?'support':canRetryNow?'retry':held?'held':'wait',autoResume:held&&holdAutoResumes(row)};
  const chartAccess=!symbolic && hasRequestAccess(row) && row.state!=='REFUNDED',analysis=chartAccess?snapshotAnalysis(row.snapshot):undefined;
  // Read-time recompute (not stored): only manifests stamped with accuracyVersion produce it.
  const lifeAccuracy=analysis?lifeAccuracyByChapter(row.snapshot.manifest,analysis.contexts,analysis.consultation?.asOf||analysis.asOf):undefined;
  return {id:row._id,locale:readingLocale(row.snapshot.locale),profileId:row.profileId,productId:row.productId,state:row.state,
    charts:analysis?readingCharts(analysis,row.snapshot.manifest,row.snapshot.answerVoice, row.snapshot.locale || 'ko').map(chart=>correctionApplied?{...chart,source:"검수된 정정 계산 근거"}:chart):undefined,
    ...(lifeAccuracy?{lifeAccuracy}:{}),
    ...(correctionApplied?{correction:{reason:row.correction.reason,appliedAt:row.correction.appliedAt}}:{}),
    paid:hasRequestAccess(row),accessMethod:row.accessMethod || (row.paymentId?'DIRECT_KRW':undefined),product:row.snapshot.product,manifest:symbolic ? row.snapshot.manifest.map(({id,title,ordinal,part}:any)=>({id,title,ordinal,part})) : row.snapshot.manifest.map(({counsel:_counsel,...chapter}:any)=>chapter),
    consultation:(row.snapshot.analysis.consultation?Object.fromEntries(Object.entries(row.snapshot.analysis.consultation).filter(([key])=>key!=='counselVersion')):undefined) || {topicId:row.snapshot.analysis.topicId || 'general',question:row.snapshot.analysis.question || '',asOf:row.snapshot.analysis.asOf},
    chapters:row.state==='REFUNDED'?[]:symbolic ? row.chapters.map(({title,summary,analysis,example,advice,persona,highlights,topics,blocks,questionAnswers,followUpSuggestions,visualSlots}:any)=>({...((title)?{title}:{}),summary,analysis,example,advice,persona,highlights,topics,blocks,questionAnswers,followUpSuggestions,visualSlots,sources:[]})) : row.chapters.map(({internalBasis:_serverOnly,shortDelivery:_operatorOnly,selfReview:_operatorReview,...chapter}:any)=>chapter),
    ...(row.snapshot.tarotSpread?{tarotSpread:publicTarotSpread(row.snapshot)}:{}),
    followup:row.snapshot?.questionSkyStage?.version===QUESTION_SKY_TWO_STAGE_VERSION?{status:row.generationCheckpoint?.followup?.status || (awaitingFollowup?'available':'unavailable'),used:Boolean(row.generationCheckpoint?.followup?.used),suggestions:row.generationCheckpoint?.followup?.suggestions || row.chapters?.[0]?.followUpSuggestions || []}:undefined,
    conversation:conversationView(row),recovery,errorCode,createdAt:row.createdAt,completedAt:row.completedAt};
}
