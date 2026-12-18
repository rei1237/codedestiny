import {useEffect,useState,useSyncExternalStore} from 'react';
import {api,getTossSessionRevision,onTossSessionRevisionChanged} from './platform';
import {findStoryReceipt,type recentStoryPurchase} from './recent-story-purchase.mjs';

type Lookup = {revision:number; entry:string; feature?:string; item:ReturnType<typeof recentStoryPurchase>; error?:boolean};
export function useRecentStoryPurchase(entry:string|undefined,feature?:string) {
  const revision=useSyncExternalStore(onTossSessionRevisionChanged,getTossSessionRevision,getTossSessionRevision);
  const [answer,setAnswer]=useState<Lookup|null>(null);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!entry){setAnswer(null);return;}
    let live=true;
    const current=()=>live&&revision===getTossSessionRevision();
    const readPage=(cursor:string|null)=>{
      if(!current())throw new Error('SESSION_CHANGED');
      return api<{purchases:unknown[];nextCursor?:string}>(cursor?'/library?cursor='+encodeURIComponent(cursor):'/library');
    };
    void findStoryReceipt(entry,feature,readPage).then(item=>{
      if(current())setAnswer({revision,entry,feature,item});
    }).catch(()=>{if(current())setAnswer({revision,entry,feature,item:null,error:true});});
    return ()=>{live=false;};
  },[entry,feature,revision,attempt]);
  const current=answer?.revision===revision && answer.entry===entry && answer.feature===feature ? answer : null;
  return {checking:Boolean(entry && !current),item:current?.item,error:current?.error,
    retry:()=>{setAnswer(null);setAttempt(value=>value+1);}};
}
