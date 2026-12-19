import {isFreeFortuneFeatureKey} from '../../lib/payment/free-fortune-policy.mjs';
import {ProfileCard} from '../lib/models.js';
import {buildSukuyoYearlyFortuneResultV2} from '../lib/sukuyo-yearly.js';
import {editionWithMansionRule} from '../lib/reading-edition.js';
import {readingInEdition} from '../lib/reading-edition-copy.js';
import {TossError} from './policy.js';

export const SUKUYO_YEARLY_FEATURE='sukyo_yearly_fortune_unlock';
export async function tossSukuyoYearly(env,auth,input,{findProfile=(query)=>ProfileCard.findOne(query).lean(),build=buildSukuyoYearlyFortuneResultV2,free=isFreeFortuneFeatureKey,edition=(env,auth)=>editionWithMansionRule(null,env,SUKUYO_YEARLY_FEATURE,{auth})}={}){
 if(!auth?.ownerId)throw new TossError('LOGIN_REQUIRED',401);
 if(!free(SUKUYO_YEARLY_FEATURE))throw new TossError('TOSS_PRODUCT_NOT_APPROVED',503);
 const profileId=typeof input?.profileId==='string'?input.profileId.trim():'';
 const year=Number(input?.year);
 if(!profileId||profileId.length>80||profileId.startsWith('birth:'))throw new TossError('MISSING_PROFILE_ID',400);
 if(!Number.isInteger(year)||year<1900||year>2100)throw new TossError('INVALID_TARGET_YEAR',400);
 const profile=await findProfile({userId:auth.ownerId,profileId});
 if(!profile)throw new TossError('INVALID_PROFILE',403);
 const owner={userId:String(auth.ownerId)};
 // Same edition pin as the web route (worker/routes/sukuyo.js handleSukuyoYearlyFortune): the account's purchase records decide the edition
 // and the natal-mansion rule together. Never bought → newest edition 4 (canonical 三九 relation, judgeDayFortune scores, no hash values);
 // bought before edition 4 → that edition's original calculation; lookup failure → edition 1.
 const {edition:readingEdition,mansionRule}=await edition(env,owner);
 const result=await build({auth:owner,profile,targetYear:year,env,mansionRule,edition:readingEdition,requestUrl:'https://code-destiny.com/api/toss/sukuyo/yearly'});
 // The web also lays that edition's Korean copy over the result (withReadingEdition); Toss is Korean-only.
 return {ok:true,stored:false,accessSource:'public',profileId,year,result:readingInEdition(SUKUYO_YEARLY_FEATURE,result,readingEdition)};
}
