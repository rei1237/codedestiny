import {useEffect,useRef,useState} from 'react';
import {getAuthState,useAuthStore} from '@/app/_lib/auth-store';
import {selectedBirthProfileSeed} from '@/app/_lib/ai-prefill-seed';
import {profileKey,useProfiles} from '@/app/yeongnyangi/_lib/use-profiles';
import ProfileForm from '@/app/yeongnyangi/_components/ProfileForm';
import HeukwolResult from '@/app/heukwol/HeukwolResult';
import {HeukwolV3Partial} from '@/app/heukwol/v3/HeukwolV3Result';
import type {HeukwolState} from '@/app/heukwol/types';
import styles from '@/app/heukwol/heukwol.module.css';
import summary from '@/app/components/purchase-flow/purchase-flow.module.css';
import {api,nativeSaleProducts,purchase,paymentRequiresReview} from '../src/platform';
import {useRecentStoryPurchase} from '../src/useRecentStoryPurchase';
import TossTeaPrice from './TossTeaPrice';
import {heukwolFeature as feature} from './story-product-keys.mjs';
import type {TossTeaPriceSelection} from '@/src/features/fortune-tea-house/lib/tossPriceSelection';
import LoadingArt from '../src/ui/LoadingArt';

const account=()=>{const user=getAuthState().user;return String(user?.id||user?.userId||user?._id||user?.uid||'');};
type Input={profileId:string;year:number;question:string;requestId:string};
type Intent={id:string;orderId:string|null;sku:string;amountKRW:number;paid:boolean};
type NativeHeukwolState=HeukwolState&{retryGeneration?:string};
function readDraft(key:string):Partial<Input>{
  try{return JSON.parse(localStorage.getItem(key)||sessionStorage.getItem(key)||'{}')||{};}catch{return {};}
}
const storyHref='/consultations/stories?story=heukwol';
export default function TossHeukwol(){
  const auth=useAuthStore(),owner=account();
  if(!auth.isAuthenticated||!owner)return <main className={styles.page}><section className={styles.form}>
    <h1>흑월의 경고</h1>
    <p>일과 돈, 관계에서 놓치기 쉬운 신호를 살펴봐요. 태어난 시각과 성별을 알아야 사주와 자미두수로 달마다 주의할 때를 짚을 수 있어요.</p>
    <a className={styles.primary} href={'/login/?next='+encodeURIComponent(location.pathname+location.search)}>토스로 로그인하기</a>
    <a className={styles.secondary} href={storyHref}>도입 웹툰 읽기</a>
  </section></main>;
  return <Reading key={owner} owner={owner}/>;
}
function Reading({owner}:{owner:string}){
  const profiles=useProfiles({requireVerified:true});
  const firstYear=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date()));
  const key='toss:heukwol:'+owner,params=new URLSearchParams(location.search),orderId=params.get('orderId');
  const [draft,setDraft]=useState(()=>readDraft(key));
  const [editor,setEditor]=useState<'choose'|'create'|'edit'>('choose');
  const [confirming,setConfirming]=useState('');
  const [price,setPrice]=useState<TossTeaPriceSelection|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const resultId=params.get('result')||'';
  const recent=useRecentStoryPurchase(!resultId&&!orderId&&!confirming?'/heukwol/?consult=1':undefined,feature);
  const [newReading,setNewReading]=useState(false);
  const showRecent=recent.item&&!newReading;
  const [state,setState]=useState<NativeHeukwolState|null>(null);
  const [retry,setRetry]=useState(0),alive=useRef(true),flight=useRef(false),cancel=useRef<()=>void>();
  const question=draft.question||'',year=draft.year&&draft.year>=firstYear&&draft.year<firstYear+10?draft.year:firstYear;
  const profile=profiles.profiles.find(p=>profileKey(p)===profiles.profileId);
  const birth=profile&&selectedBirthProfileSeed(profile);
  const editing=editor==='edit'&&!!profile;
  const adding=editing||editor==='create'||!profiles.profiles.length;
  const ready=!!(profile&&birth?.birthDate&&birth.birthTime&&!birth.birthTimeUnknown&&birth.gender&&!adding&&!profiles.loading&&!profiles.error);
  const calendar=birth?.calendarType==='lunar'?(birth.isLeapMonth?'음력 윤달':'음력'):'양력';
  const profileLabel=[birth?.name,birth?.gender==='male'?'남성':'여성',calendar,birth?.birthDate,birth?.birthTime].join(' · ');
  const editProfile=editing&&birth?{...profile,birthTime:birth.birthTime,gender:birth.gender==='male'?'M':birth.gender==='female'?'F':'',calendarType:birth.isLeapMonth?'lunar_leap':birth.calendarType}:undefined;
  const current=()=>alive.current&&account()===owner;
  const save=(value:Partial<Input>)=>{setDraft(value);try{localStorage.setItem(key,JSON.stringify(value));sessionStorage.removeItem(key);}catch{/* Optional draft storage. */}};
  // Only a profile returned for the signed-in owner may be restored after relaunch.
  const initialProfile=useRef(draft.profileId);
  useEffect(()=>{
    if(profiles.loading||profiles.error||!initialProfile.current)return;
    const id=initialProfile.current;
    initialProfile.current=undefined;
    if(profiles.profiles.some(profile=>profileKey(profile)===id))profiles.select(id);
  },[profiles.loading,profiles.error,profiles.profiles,profiles.select]);
  useEffect(()=>{alive.current=true;const leave=()=>{alive.current=false;cancel.current?.();};const resume=()=>{if(account()===owner){if(!alive.current){alive.current=true;flight.current=false;setBusy(false);}setRetry(n=>n+1);}};window.addEventListener('pagehide',leave);window.addEventListener('pageshow',resume);window.addEventListener('online',resume);return()=>{leave();window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',resume);window.removeEventListener('online',resume);};},[]);
  useEffect(()=>{
    if(!resultId)return;
    let active=true;
    const valid=()=>active&&current();
    async function read(){
      setBusy(true);setMessage('');
      try{
        const path='/native/heukwol/results/'+encodeURIComponent(resultId);
        let next=await api<NativeHeukwolState>(path);
        while(valid()){
          setState(next);
          if(next.status!=='generating'||document.hidden||!navigator.onLine)break;
          await new Promise(resolve=>setTimeout(resolve,1200));
          if(!valid()||document.hidden||!navigator.onLine)break;
          next=await api<NativeHeukwolState>(path,{});
        }
      }catch{if(valid()){setState(null);setMessage('저장된 상담을 확인하지 못했어요. 구매한 계정과 연결 상태를 확인해 주세요.');}}
      finally{if(valid())setBusy(false);}
    }
    const resume=()=>{if(!document.hidden)setRetry(n=>n+1);};
    document.addEventListener('visibilitychange',resume);
    void read();return()=>{active=false;document.removeEventListener('visibilitychange',resume);};
  },[resultId,retry,owner]);
  async function retryGeneration(){
    if(!resultId||flight.current||!state?.retryGeneration)return;
    flight.current=true;setBusy(true);setMessage('');
    try{
      const updated=await api<NativeHeukwolState>('/native/heukwol/results/'+encodeURIComponent(resultId)+'/retry',{failure:state.retryGeneration});
      if(current()){setState(updated);setRetry(n=>n+1);}
    }catch{if(current())setMessage('다시 시도를 확인하지 못했어요. 연결 상태를 확인한 뒤 구매 기록에서 상담을 열어 주세요.');}
    finally{if(current()){flight.current=false;setBusy(false);}}
  }
  async function verifyPaid(id:string){
    // Once the store has returned, a connection retry can only read this intent.
    setConfirming(id);setMessage('');
    try{
      const owned=await api<Intent>('/native/heukwol/intents/'+encodeURIComponent(id));
      if(!current())return;
      if(!owned.paid||owned.id!==id)throw Error('ORDER_MISMATCH');
      try{localStorage.removeItem(key);sessionStorage.removeItem(key);}catch{/* Optional storage. */}
      location.replace('/heukwol/?result='+encodeURIComponent(id));
    }catch{
      if(current())setMessage('결제 확인이 끝나지 않았어요. 연결 상태를 확인한 뒤 같은 주문을 다시 확인해 주세요.');
    }
  }
  async function checkAgain(){
    if(!confirming||flight.current)return;
    flight.current=true;setBusy(true);
    try{await verifyPaid(confirming);}
    finally{if(current()){flight.current=false;setBusy(false);}}
  }
  async function start(){
    if(flight.current||!ready||!profiles.profileId||question.trim().length<12||confirming||showRecent||recent.checking||recent.error||(!orderId&&(!price||price.owner!==owner||paymentRequiresReview())))return;
    flight.current=true;setBusy(true);setMessage('');
    try{
      const profileId=profiles.profileId;
      const input={profileId,year,question:question.trim(),requestId:draft.profileId===profileId&&draft.year===year&&draft.requestId?draft.requestId:'heukwol-'+crypto.randomUUID()};
      save(input);
      const intent=await api<Intent>('/native/heukwol/prepare',{input,...(orderId?{orderId}:{})});
      if(!current())return;
      if(orderId&&(!intent.paid||intent.orderId!==orderId))throw Error('ORDER_MISMATCH');
      if(!intent.paid){
        const sale=(await nativeSaleProducts()).find(p=>p.featureKey===feature&&p.sku===intent.sku&&p.approvedPriceKRW===intent.amountKRW);
        if(!current())return;
        if(!sale||!price||price.sku!==sale.sku||price.displayAmount!==sale.displayAmount)throw Error('PRICE_CHANGED');
        await new Promise<void>((resolve,reject)=>{cancel.current=purchase(sale,intent.id,resolve,reject);});
      }
      if(!current())return;
      await verifyPaid(intent.id);
    }catch(e){
      if(!current())return;
      const reason=(e as Error)?.message;
      if(!orderId&&paymentRequiresReview())setMessage('');
      else if(reason==='BIRTH_TIME_REQUIRED')setMessage('출생 시각과 성별이 기록된 프로필을 선택해 주세요.');
      else if(reason==='PRICE_CHANGED')setMessage('이용 금액을 다시 확인해 주세요. 상담 내용에서 금액을 새로 불러올 수 있어요.');
      else if(reason==='ORDER_MISMATCH')setMessage('결제한 주문을 확인하지 못했어요. 구매 기록에서 해당 상담을 다시 열어 주세요.');
      else setMessage('상담을 준비하지 못했어요. 구매 기록을 먼저 확인한 뒤 다시 시도해 주세요.');
    }
    finally{if(current()){flight.current=false;setBusy(false);}}
  }
  if(state?.report)return <main className={styles.page}>
    <HeukwolResult report={state.report} isCurrent={current}/>
    <section className={styles.form}><a className={styles.secondary} href="/records/">꿀꿀운세 구매 기록</a></section>
  </main>;
  const reviewRequired=!orderId&&paymentRequiresReview();
  const questionLength=question.trim().length;
  return <main className={styles.page}><section className={styles.form}>
    <h1>흑월의 경고</h1>
    {resultId?<section aria-label="상담 진행 상황">
      <p role="status">{state?.status==='failed'?'상담 작성이 멈췄어요.':state
        ?'상담 작성 중 · '+state.completedChapters+' / '+state.totalChapters+'장 저장'
        :busy?'구매한 상담을 확인하고 있어요.':'저장된 상담을 다시 확인할 수 있어요.'}</p>
      {state?.status==='failed'?<>
        {state.retryGeneration&&<button className={styles.primary} disabled={busy} onClick={()=>void retryGeneration()}>추가 결제 없이 이어 쓰기</button>}
        <a className={styles.secondary} href="/support">고객지원에서 문의하기</a>
      </>:<>
        {state&&<progress aria-label="저장한 상담 분량" max={state.totalChapters} value={state.completedChapters}/>}
        {state?.partialChapters?.length?<HeukwolV3Partial chapters={state.partialChapters} total={state.totalChapters||27}/>:null}
        {!busy&&<button className={styles.secondary} onClick={()=>setRetry(n=>n+1)}>저장한 상담 이어서 확인하기</button>}
      </>}
    </section>:confirming?<>
      {busy?<LoadingArt text="결제한 주문을 확인하고 있어요."/>
        :<button className={styles.primary} onClick={checkAgain}>같은 주문 다시 확인하기</button>}
    </>:recent.checking?<LoadingArt text="최근 구매 기록을 확인하고 있어요."/>
    :recent.error?<><p role="alert">이전 구매를 확인하지 못했어요. 다시 확인하거나 구매 기록에서 상담을 열어 주세요.</p>
      <button className={styles.primary} onClick={recent.retry}>구매 기록 다시 확인하기</button></>
    :showRecent&&recent.item?<div className={styles.formHeading}>
      <h2>{recent.item.state==='COMPLETED'?'보관한 상담이 있어요.':'먼저 신청한 상담이 있어요.'}</h2>
      <a className={styles.primary} href={recent.item.href}>{recent.item.label}</a>
      <button className={styles.secondary} onClick={()=>setNewReading(true)}>새 상담 준비하기</button>
    </div>:<>
      <div className={styles.formHeading}>
        <h2>{orderId?'결제한 상담을 이어갈게요':'한 해의 어느 길목에서 멈춰야 할까요?'}</h2>
        <p>사주와 자미두수로 한 해의 흐름을 비교하려면 태어난 시각과 성별이 필요해요.</p>
        <a href={storyHref}>도입 웹툰 읽기</a>
      </div>
      {profiles.loading?<p role="status">저장한 프로필을 찾고 있어요.</p>
      :profiles.error||profiles.guest?<p role="alert">{profiles.error||'프로필을 확인하지 못했어요.'}
        <button type="button" className={styles.secondary} onClick={()=>void profiles.refresh(true)}>프로필 다시 확인하기</button></p>
      :<div className={styles.profileEntry}>
        {profiles.profiles.length>0&&<>
          <label>상담할 프로필
            <select value={profiles.profileId} disabled={busy||adding} onChange={e=>{
              profiles.select(e.target.value);save({...draft,profileId:e.target.value,requestId:''});
            }}>
              <option value="">프로필 선택</option>
              {profiles.profiles.map(p=><option key={profileKey(p)} value={profileKey(p)}>{p.name}</option>)}
            </select>
          </label>
          {profile&&!ready&&!adding&&<p role="alert">이 프로필에는 성별 또는 태어난 시각이 빠져 있어요. 정보를 수정하거나 다른 프로필을 골라 주세요.</p>}
          <div className={styles.profileActions}>
            {profile&&!adding&&<button type="button" className={styles.secondary} disabled={busy} onClick={()=>setEditor('edit')}>출생 정보 수정하기</button>}
            <button type="button" className={styles.secondary} disabled={busy} aria-expanded={adding}
              onClick={()=>setEditor(adding?'choose':'create')}>{adding?'입력 닫기':'새 프로필 만들기'}</button>
          </div>
        </>}
        {adding&&<div className={styles.newProfile}>
          <ProfileForm key={editing?profiles.profileId:'new'} requireBirthTime locale="ko" surface="paper" voice="honorific"
            editProfile={editProfile} accountLabel={editing?'다른 상담에서 사용하는 이 프로필의 정보도 바뀌어요.':undefined}
            onSaved={p=>{
              profiles.saved(p);save({...draft,profileId:profileKey(p),requestId:''});setEditor('choose');
              document.getElementById('toss-heukwol-year')?.focus();
            }}/>
        </div>}
      </div>}
      <label className={styles.yearField}>살펴볼 연도
        <select id="toss-heukwol-year" value={year} disabled={busy} onChange={e=>save({...draft,year:Number(e.target.value),requestId:''})}>
          {Array.from({length:10},(_,i)=><option key={i} value={firstYear+i}>{firstYear+i}년</option>)}
        </select>
      </label>
      <label className={styles.questionField}>어떤 일을 겪었고, 무엇이 걱정되나요?
        <textarea value={question} disabled={busy} minLength={12} maxLength={3000} aria-describedby="toss-heukwol-question-help"
          placeholder="일이 몰리면 약속을 자주 어겨요. 올해는 언제부터 일정을 조정하면 좋을까요?"
          onChange={e=>save({...draft,question:e.target.value,requestId:''})}/>
      </label>
      <p className={styles.inputHint} id="toss-heukwol-question-help">12~3,000자 · 현재 {questionLength}자</p>
      {ready&&<section className={summary.summary+' '+styles.orderSummary} data-purchase-summary="" aria-label="상담 내용 확인">
        <h3>상담 내용 확인</h3>
        <dl>
          <div><dt>상담 대상</dt><dd>{profileLabel}</dd></div>
          <div><dt>담당</dt><dd>흑월 · 연이 · 네오</dd></div>
          <div><dt>받는 것</dt><dd>{year}년 월별 주의 신호와 대비 방법</dd></div>
          <div><dt>이용 금액</dt><dd>{orderId?'기존 주문으로 이어가기':<>토스 단건 결제 · <TossTeaPrice featureKey={feature} onPrice={setPrice}/></>}</dd></div>
        </dl>
      </section>}
      {reviewRequired?<><p role="alert">결제 상태가 아직 확인되지 않았어요. 구매 복구에서 처리 중인 주문을 확인해 주세요.</p><a className={styles.secondary} href="/recovery">구매 복구</a></>
      :ready?<button className={styles.primary} disabled={busy||(!orderId&&(!price||price.owner!==owner))||questionLength<12} onClick={start}>
        {busy?'상담 준비 중':orderId?'결제한 상담 이어가기':'단건 결제로 상담 시작하기'}
      </button>:!profiles.loading&&!profiles.error&&<p className={styles.nextHint}>출생 정보를 저장하거나 프로필을 선택하면 상담 내용을 확인할 수 있어요.</p>}
    </>}
    {message&&<p role="alert">{message}</p>}
    <a href="/records/">꿀꿀운세 구매 기록</a>
  </section></main>;
}
