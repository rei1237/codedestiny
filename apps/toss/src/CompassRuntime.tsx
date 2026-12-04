import {api,canonicalResponse,hasTossSession} from './platform';
import {useFreeFortuneStatus} from '../../../app/hooks/useFortunePromo';
import {isFreeFortuneFeatureKey} from '../../../lib/payment/free-fortune-policy.mjs';

export async function compassFetch(path:string,init:RequestInit,timeout?:number){
  const routes:Record<string,string>={'/api/kasi/calendar':'/canonical/compass/calendar','/api/destiny-compass/narrate':'/canonical/compass/narrate'};
  if(!Object.hasOwn(routes,path))throw Error('UNKNOWN_COMPASS_ROUTE');
  const request=new Request(new URL(path,location.origin),{...init,signal:init.signal||(timeout?AbortSignal.timeout(timeout):undefined),credentials:'omit'});
  return canonicalResponse(routes[path],request);
}
export async function calculateSukuyoForMoment(_env:unknown,moment:unknown){return api('/canonical/compass/moon',moment);}
export async function hasFreeReadingSession(){
  if(!hasTossSession())return false;
  const data=await api<{authenticated:boolean;user?:{id:string}}>('/canonical/auth/me');
  return data.authenticated===true&&Boolean(data.user?.id);
}
export function useAiProfileSeed(){return {seed:null};}

// These three web readings have no approved native SKU. Existing native orders use CompassDeep.
export function useServerPrice({featureKey}:{featureKey:string}){
  const free=useFreeFortuneStatus(featureKey);
  return {free,label:free===null?'이용 조건 확인 중':free?'무료':'신규 이용 종료'};
}
export function useReadingAccess(featureKey:string){
  const {free,label}=useServerPrice({featureKey});
  async function start(){
    if(!isFreeFortuneFeatureKey(featureKey))return {ok:false,code:'SALE_CLOSED',message:'무료 이용 기간이 끝났어요. 현재 토스에서는 이 상담을 새로 시작할 수 없어요.'};
    if(!await hasFreeReadingSession())return {ok:false,code:'AUTH_REQUIRED'};
    if(!isFreeFortuneFeatureKey(featureKey))return {ok:false,code:'PRICE_CHANGED',message:'상담의 무료 이용 기간이 끝났어요.'};
    return {ok:true,receipt:null,chargedCoins:0};
  }
  return {free:free===true,label,start};
}
// The original web RPG ledger and historical prepaid archives belong to web accounts.
export function readRpgSnapshot(){return null;}
export async function readCollectibles(){return [];}
export function checkInToday(){}
export function collectItem(){}
export function awardRpg(){}
export function saveCompassArchive(){}
