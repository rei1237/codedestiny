import {useEffect,useRef,useState} from 'react';
import {gunzipSync,strFromU8} from 'fflate';
import runtime from 'virtual:toss-face-reading';
import {getAuthState,useAuthStore} from '@/app/_lib/auth-store';
import {api,nativeSaleProducts,paymentRequiresReview} from '../src/platform';
import {checkoutReport} from './native-report-checkout';
import {MAYI_FEATURE,MAYI_SALE} from '../../../lib/toss-mayi-sale.mjs';
import LoadingArt from '../src/ui/LoadingArt';

function ownerId(){
 const {user,isAuthenticated}=getAuthState();
 return isAuthenticated?String(user?.id||user?.userId||user?._id||user?.uid||''):'';
}

export default function TossFace(){
 useAuthStore();
 const owner=ownerId(),params=new URLSearchParams(location.search);
 const past=location.pathname.startsWith('/past-life-face');
 const intentId=!past&&params.get('intentId'),orderId=!past&&params.get('orderId');
 if(intentId)return <SavedMayi key={owner+intentId} owner={owner} id={intentId}/>;
 return <FaceFrame key={owner} owner={owner} past={past} orderId={orderId}/>;
}

function SavedMayi({id,owner}){
 const [sections,setSections]=useState(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  let current=true;
  if(!owner||!/^[a-f0-9]{64}$/.test(id)){setFailed(true);return;}
  api('/native/mayi/results/'+id).then(report=>{
   if(!current||owner!==ownerId())return;
   if(!Array.isArray(report?.sections)||report.sections.length!==6)throw Error('REPORT_MISSING');
   setSections(report.sections);
  }).catch(()=>{if(current)setFailed(true);});
  return()=>{current=false;};
 },[owner,id]);
 return <main style={{maxWidth:620,margin:'auto',padding:'24px 20px',background:'#fff7eb',color:'#452d26',lineHeight:1.8,wordBreak:'keep-all'}}>
  <a href="/library">기록 보관함으로 돌아가기</a>
  <h1>연이의 마의상법 심층 관상</h1>
  {failed?<p role="alert">구매한 계정과 주문 내역을 확인해 주세요.</p>:!sections?<LoadingArt text="상담 글을 불러오고 있어요."/>:
   sections.map(({title,body},i)=><section key={i}><h2 style={{fontSize:'1.15rem'}}>{title}</h2><p style={{whiteSpace:'pre-line'}}>{body}</p></section>)}
 </main>;
}

function FaceFrame({owner,past,orderId}){
 const frame=useRef(null),[source,setSource]=useState(''),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  let live=true,busy=false,price=null,dispose;
  const current=()=>live&&owner===ownerId();
  async function load(){
   setSource('');setError('');
   try{
    const response=await fetch(runtime);if(!response.ok)throw Error('FACE_RUNTIME');
    const source=strFromU8(gunzipSync(new Uint8Array(await response.arrayBuffer())));
    if(!past&&owner&&MAYI_SALE&&!orderId&&!paymentRequiresReview()){
     const rows=await nativeSaleProducts().catch(()=>[]);
     const item=rows.find(row=>row.featureKey===MAYI_FEATURE&&row.sku===MAYI_SALE.sku&&row.approvedPriceKRW===MAYI_SALE.approvedPriceKRW);
     if(item)price={owner,featureKey:MAYI_FEATURE,sku:item.sku,displayAmount:item.displayAmount};
    }
    if(!current())return;
    const available=Boolean(!past&&owner&&(orderId||price));
    const label=orderId?'추가 결제 없음':price?.displayAmount||'';
    setSource('window.__phyTossMayiAvailable='+available+';window.__phyTossMayiRecovery='+Boolean(orderId)+';window.__phyTossMayiPrice='+JSON.stringify(label)+';'+source);
   }catch{if(live)setError('관상 화면을 불러올 수 없어요. 다시 열어 주세요.');}
  }
  void load();
  const receive=async e=>{
   if(!e.source||e.source!==frame.current?.contentWindow||!current())return;
   if(e.data==='toss-face-close'){location.replace('/?world=ggulggul');return;}
   if(past||busy||!owner||(!orderId&&!price)||e.data?.type!=='toss-face-mayi-buy')return;
   const {requestId,sections}=e.data;
   if(typeof requestId!=='string'||!requestId.startsWith(MAYI_FEATURE+':')||!Array.isArray(sections)||sections.length!==6)return;
   busy=true;
   let paid=false;
   try{
    const input={sections:sections.map(({title,body})=>{
     if(typeof title!=='string'||typeof body!=='string'||title.length>120||body.length>3000||/data:|base64,|[a-zA-Z0-9+/]{100,}/i.test(title+body))throw Error('INVALID_REPORT');
     return {title,body};
    })};
    const intent=await checkoutReport({service:'mayi',feature:MAYI_FEATURE,owner,input,orderId,price,current,onPurchase:cancel=>{dispose=cancel;}});
    paid=Boolean(intent);
   }catch{/* The frame points back to recovery, never to another checkout. */}
   finally{
    busy=false;
    if(current()&&frame.current?.contentWindow===e.source)e.source.postMessage({type:'toss-face-mayi-result',requestId,paid},'*');
   }
  };
  const back=e=>{if(frame.current){e.preventDefault();frame.current.contentWindow?.postMessage('toss-face-back','*');}};
  window.addEventListener('message',receive);window.addEventListener('code-destiny:toss-back',back);
  return()=>{live=false;dispose?.();window.removeEventListener('message',receive);window.removeEventListener('code-destiny:toss-back',back);};
 },[attempt,owner,past,orderId]);
 if(!source)return <main><h1>{past?'전생 관상':'전문가 동물 관상'}</h1>{error?<><p role="alert">{error}</p><button onClick={()=>setAttempt(n=>n+1)}>다시 열기</button></>:<LoadingArt text="사진 분석 화면을 열고 있어요."/>}</main>;
 const doc='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#171428}</style></head><body><script>window.__tossFaceMode="'+(past?'past':'animal')+'";'+source.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
 const login=!past&&!owner&&Boolean(MAYI_SALE);
 return <>{login&&<a style={{display:'block',textAlign:'center',lineHeight:'48px'}} href="/login/?next=%2Fanimal%2Fphysio%2F">심층 관상 상담은 토스로 로그인하기</a>}
 <iframe ref={frame} title={past?'전생 관상':'전문가 동물 관상'} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer" srcDoc={doc} style={{width:'100%',height:login?'calc(100dvh - 48px)':'100dvh',border:0,display:'block'}}/></>;
}
