import {isFreeFortuneFeatureKey} from '../../lib/payment/free-fortune-policy.mjs';
import {ProfileCard} from '../lib/models.js';
import {buildSukuyoYearlyFortuneResultV2} from '../lib/sukuyo-yearly.js';
import {selectNatalMansionRule} from '../lib/natal-mansion.js';
import {editionWithMansionRule} from '../lib/reading-edition.js';
import {readingInEdition} from '../lib/reading-edition-copy.js';
import {TossError} from './policy.js';

export const SUKUYO_YEARLY_FEATURE='sukyo_yearly_fortune_unlock';
// 토스 연간운 4판 스위치. 2026-12-29 켬: 점수 null 칸을 숨기는 화면이 실린 토스 앱 20261228-25 가 출시됐다.
// 사용자 결정(2026-12-19): "토스는 일단 빼고 진행해". 지금 출시된 토스 앱은 4판의 분야 점수 null 을 "흐름 지수 / 100" 빈 줄로 그린다.
// false 면 4판 이전(fc0daa10e4 전)의 토스 계산을 그대로 낸다: 판 조회 없이 스위치 값의 본명숙 산출법, 판별 문구 없음.
// 점수 null 칸을 숨기는 apps/toss/src/SukuyoYearly.tsx 가 실린 앱이 출시되면 true 로 바꾼다(docs/handoff/innate-temperament-2026-12-17/results/3-3c3.md).
export const TOSS_SUKUYO_YEARLY_EDITION4=true;
export async function tossSukuyoYearly(env,auth,input,{findProfile=(query)=>ProfileCard.findOne(query).lean(),build=buildSukuyoYearlyFortuneResultV2,free=isFreeFortuneFeatureKey,edition=(env,auth)=>editionWithMansionRule(null,env,SUKUYO_YEARLY_FEATURE,{auth}),edition4=TOSS_SUKUYO_YEARLY_EDITION4}={}){
 if(!auth?.ownerId)throw new TossError('LOGIN_REQUIRED',401);
 if(!free(SUKUYO_YEARLY_FEATURE))throw new TossError('TOSS_PRODUCT_NOT_APPROVED',503);
 const profileId=typeof input?.profileId==='string'?input.profileId.trim():'';
 const year=Number(input?.year);
 if(!profileId||profileId.length>80||profileId.startsWith('birth:'))throw new TossError('MISSING_PROFILE_ID',400);
 if(!Number.isInteger(year)||year<1900||year>2100)throw new TossError('INVALID_TARGET_YEAR',400);
 const profile=await findProfile({userId:auth.ownerId,profileId});
 if(!profile)throw new TossError('INVALID_PROFILE',403);
 const owner={userId:String(auth.ownerId)};
 if(!edition4){
  const result=await build({auth:owner,profile,targetYear:year,env,mansionRule:selectNatalMansionRule(env,SUKUYO_YEARLY_FEATURE),requestUrl:'https://code-destiny.com/api/toss/sukuyo/yearly'});
  return {ok:true,stored:false,accessSource:'public',profileId,year,result};
 }
 // Same edition pin as the web route (worker/routes/sukuyo.js handleSukuyoYearlyFortune): the account's purchase records decide the edition
 // and the natal-mansion rule together. Never bought → newest edition 4 (canonical 三九 relation, judgeDayFortune scores, no hash values);
 // bought before edition 4 → that edition's original calculation; lookup failure → edition 1.
 const {edition:readingEdition,mansionRule}=await edition(env,owner);
 const result=await build({auth:owner,profile,targetYear:year,env,mansionRule,edition:readingEdition,requestUrl:'https://code-destiny.com/api/toss/sukuyo/yearly'});
 // The web also lays that edition's Korean copy over the result (withReadingEdition); Toss is Korean-only.
 return {ok:true,stored:false,accessSource:'public',profileId,year,result:readingInEdition(SUKUYO_YEARLY_FEATURE,result,readingEdition)};
}
