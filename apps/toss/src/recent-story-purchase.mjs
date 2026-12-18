import {requiresOwnedReceipt} from './review-scope.mjs';

/** Stop as soon as a page has a resumable receipt. Never infer an entitlement from a SKU. */
export async function findStoryReceipt(entry,feature,readPage){
  const seen=new Set();
  let cursor=null;
  do{
    const {purchases,nextCursor}=await readPage(cursor);
    if(!Array.isArray(purchases))throw Error('MISSING_PURCHASES');
    const item=recentStoryPurchase(purchases,entry,feature);
    if(item)return item;
    if(feature&&purchases.some(row=>row?.featureKey===feature&&['PURCHASED','PAYMENT_COMPLETED'].includes(row.status)
      &&['READ_FAILED','ACCESS_REVIEW'].includes(row.state)))throw Error('REVIEW_REQUIRED');
    if(!nextCursor)return null;
    if(typeof nextCursor!=='string'||seen.has(nextCursor))throw Error('INVALID_CURSOR');
    seen.add(nextCursor);
    cursor=nextCursor;
  }while(cursor);
  return null;
}

// Navigation only. Use the exact server link so ReviewReceipt can check it again.
export function recentStoryPurchase(purchases, entry, feature=undefined) {
  if(!entry || !Array.isArray(purchases))return null;
  const path=entry.split('?')[0].replace(/\/$/,'');
  let recent=null;
  for(const row of purchases){
    if(!row||feature&&row.featureKey&&row.featureKey!==feature)continue;
    if(!['PAYMENT_COMPLETED','PURCHASED'].includes(row.status))continue;
    if(!['PENDING','COMPLETED','UNASSIGNED','GENERATION_FAILED'].includes(row.state))continue;
    const href=row.href;
    if(typeof href!=='string'||!href.startsWith('/'))continue;
    const divider=href.indexOf('?');
    if(divider<1)continue;
    const route=href.slice(0,divider),query=href.slice(divider+1);
    if(![path,path+'/result'].includes(route.replace(/\/$/,''))||!query||href.includes('#')||!requiresOwnedReceipt(route,query))continue;
    const createdAt=Date.parse(row.createdAt)||0;
    if(recent){
      const final=row.state==='COMPLETED',wasFinal=recent.state==='COMPLETED';
      if(final!==wasFinal?final:createdAt<=recent.createdAt)continue;
    }
    recent={href,state:row.state,createdAt};
  }
  if(!recent)return null;
  const label=recent.state==='COMPLETED'?'지난 상담 다시 보기':recent.state==='GENERATION_FAILED'?'상담 작성 상태 확인하기':'구매한 상담 이어보기';
  return {...recent,label};
}
