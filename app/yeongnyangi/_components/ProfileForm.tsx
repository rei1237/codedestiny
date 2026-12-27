"use client";
import BirthTimeInput from "@/app/components/BirthTimeInput";

import CurrentLocationButton,{type CurrentLocation} from '@/app/components/CurrentLocationButton';
import {readingLocationCopy} from '../_lib/current-location-copy';
import {useEffect,useId,useRef,useState,type FormEvent} from 'react';
import {readFeatureSessionDraft,writeFeatureSessionDraft,clearFeatureSessionDraft} from '@/app/_lib/feature-session-draft';
import {birthDateTextInputProps} from '@/lib/birthDateInputProps';
import {normalizeBirthDateInput} from '@/lib/birthDateInput';
import {authFetch} from '@/app/_lib/auth-client';
import {readDestinyProfileAccountId,type DestinyProfileCard} from '@/app/_lib/profile-card-storage';
import {invalidateProfileCache} from '@/app/_lib/user-session-cache';
import {loginForCurrentPage} from '../_lib/api';
import {consultationInputCopy,birthCalculationCopy} from '../_lib/consultation-input-copy';
import type {ReadingLocale} from '@/worker/yeongnyangi/fortune/reading-locale';
import styles from './profiles.module.css';
import ProfileChatFields,{type ProfileChatField} from './ProfileChatFields';
import chatStyles from './intake-chat.module.css';
import type {VoiceStyle} from '../_lib/voice-style-copy';
// 로그인 왕복에 쓰는 필드는 입력한 글자만 허용한다. 위치 좌표와 서버 프로필 식별자는 전달하지 않는다.
export type ProfileInputDraft={name:string;date:string;time:string;gender:string;calendar:string;place:string;unknown?:boolean};
function readLoginDraft(form:FormData):ProfileInputDraft {
 const text=(key:string)=>String(form.get(key)||'');
 return {name:text('name'),gender:text('gender'),date:text('date'),calendar:text('calendar'),time:text('time'),place:text('place')};
}
type EntryDraft=Partial<ProfileInputDraft>&{unknown?:boolean;step?:number;currentLocation?:CurrentLocation|null};
export function profileEntryDraftScope(){return {featureKey:'toss-profile-entry',profileId:'account:'+readDestinyProfileAccountId(),route:typeof window==='undefined'?'':window.location.pathname+window.location.search};}
type ProfileFormProps={
 onSaved:(profile:DestinyProfileCard)=>void;editProfile?:DestinyProfileCard;locale?:ReadingLocale;
 conversational?:boolean;guided?:boolean;voice?:VoiceStyle;surface?:'night'|'paper';accountLabel?:string;onLogin?:()=>void;
 requireBirthTime?:boolean;initialDraft?:ProfileInputDraft;onLoginDraft?:(draft:ProfileInputDraft)=>void;
};
export default function ProfileForm({onSaved,editProfile,locale,conversational=false,guided=false,voice='banmal',surface='night',accountLabel,onLogin=loginForCurrentPage,requireBirthTime=false,initialDraft,onLoginDraft}:ProfileFormProps) {
 const copy=consultationInputCopy(locale);
 const calculationCopy=birthCalculationCopy(locale);
 // 종이 화면의 존댓말 입력(흑월·연이). 시간이 필수인 화면은 requireBirthTime 으로 따로 막는다.
 const polite=requireBirthTime||(surface==='paper'&&voice==='honorific');
 const [draftScope]=useState(profileEntryDraftScope);
 const [editVersion]=useState(editProfile?.updatedAt??null);
 const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
 const [draft]=useState<EntryDraft|undefined>(()=>editProfile?{
  name:editProfile.name,date:editProfile.birthDate,time:editProfile.birthTime,
  gender:editProfile.gender,calendar:editProfile.calendarType,place:editProfile.location?.label,unknown:editProfile.timeUnknown
 }:guided?readFeatureSessionDraft<EntryDraft>(draftScope)?.value:initialDraft);
 const draftText=(key:keyof EntryDraft,max=120)=>typeof draft?.[key]==='string'?String(draft[key]).slice(0,max):'';
 const [currentLocation,setCurrentLocation]=useState<CurrentLocation|null>(()=>{
  const value=draft?.currentLocation;
  return value&&value.source==='geolocation'&&Number.isFinite(value.latitude)&&Math.abs(value.latitude)<=90&&Number.isFinite(value.longitude)&&Math.abs(value.longitude)<=180&&typeof value.name==='string'&&typeof value.timezone==='string'?value:null;
 });
 const [birthDate,setBirthDate]=useState(()=>draftText('date',10)),[place,setPlace]=useState(()=>draftText('place'));
 const [unknown,setUnknown]=useState(!requireBirthTime&&draft?.unknown===true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const loginDraft=(form:FormData):ProfileInputDraft=>polite&&unknown?{...readLoginDraft(form),unknown:true}:readLoginDraft(form);
 const [step,setStep]=useState(()=>Number.isInteger(draft?.step)?Math.max(0,Math.min(3,Number(draft?.step))):0);
 const guidedForm=useRef<HTMLFormElement>(null),stepHeading=useRef<HTMLHeadingElement>(null);
 const stepNames=['이름과 성별','태어난 날짜','태어난 시간','태어난 곳'];
 function keepDraft(){
  if(editProfile||!guided||!guidedForm.current||draftScope.profileId!=='account:'+readDestinyProfileAccountId())return;
  const form=new FormData(guidedForm.current),text=(key:string)=>String(form.get(key)||'');
  writeFeatureSessionDraft(draftScope,{name:text('name'),date:text('date'),time:text('time'),gender:text('gender'),calendar:text('calendar'),place:text('place'),unknown,step,currentLocation});
 }
 useEffect(()=>{keepDraft();},[step,birthDate,place,unknown,currentLocation]);
 useEffect(()=>{if(guided){stepHeading.current?.focus({preventScroll:true});stepHeading.current?.scrollIntoView?.({block:'start'});}},[guided,step]);
 useEffect(()=>{if(!guided||step===0)return;const back=(event:Event)=>{if(event.defaultPrevented)return;event.preventDefault();if(!busy)setStep(value=>Math.max(0,value-1));};window.addEventListener('code-destiny:toss-overlay-back',back);return()=>window.removeEventListener('code-destiny:toss-overlay-back',back);},[guided,step,busy]);
 function nextStep(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const date=event.currentTarget.querySelector<HTMLInputElement>('[name="date"]');
  if(date&&(step===1||step===3))date.setCustomValidity(normalizeBirthDateInput(date.value)?'':'태어난 날짜를 끝까지 확인해 주세요.');
  const selector=step===3?'input,select':`[data-profile-step="${step}"] input,[data-profile-step="${step}"] select`;
  const invalid=Array.from(event.currentTarget.querySelectorAll<HTMLInputElement|HTMLSelectElement>(selector)).find(input=>!input.checkValidity());
  if(invalid){const target=invalid.closest<HTMLElement>('[data-profile-step]');if(target)setStep(Number(target.dataset.profileStep));requestAnimationFrame(()=>invalid.reportValidity());return;}
  keepDraft();if(step<3)setStep(step+1);else void save(event);
 }
 const [gender,setGender]=useState('F'),[calendar,setCalendar]=useState('solar'),formId=useId();
 const initialGender=draftText('gender');
 const selectedGender=requireBirthTime
  ? (initialGender==='F'||initialGender==='M'?initialGender:'')
  : editProfile?.gender==='OTHER'?'OTHER':initialGender==='M'?'M':'F';
 const profileId=useRef(editProfile?.profileId||editProfile?.id||''),lock=useRef(false);
 async function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(lock.current)return;lock.current=true;
  if(!profileId.current)profileId.current=`yn_${crypto.randomUUID()}`;
  const account=readDestinyProfileAccountId();
  const form=new FormData(event.currentTarget);setBusy(true);setError('');
  try{
   const place=String(form.get('place')||'').trim();
   const login=()=>{
    if(!mounted.current||account!==readDestinyProfileAccountId())return;
    if(!onLoginDraft||editProfile){onLogin();return;}
    onLoginDraft(loginDraft(form));
   };
   if(requireBirthTime&&(!normalizeBirthDateInput(form.get('date'))||!form.get('time')||!['M','F'].includes(String(form.get('gender'))))){
    setError('성별과 생년월일, 태어난 시간을 확인해 주세요.');return;
   }
   if(!account&&onLoginDraft&&!editProfile){login();return;}
   let location=currentLocation?{label:currentLocation.name,tz:currentLocation.timezone,lat:currentLocation.latitude,lng:currentLocation.longitude}:undefined;
   const original=editProfile?.location;
   if(!currentLocation&&original&&place===(original.label||'')&&typeof original.lat==='number'&&typeof original.lng==='number'){
    location={label:place,tz:original.tz||'Asia/Seoul',lat:original.lat,lng:original.lng};
   }else if(place&&!currentLocation){
    const response=await authFetch(`/api/geocode?place=${encodeURIComponent(place)}`);
    const found=await response.json();
    if(!response.ok||found.fallback||!Number.isFinite(found.lat)||!Number.isFinite(found.lng))throw new Error(copy.geocodeError);
    location={label:found.name,tz:found.timezone,lat:found.lat,lng:found.lng};
   }
   const [year,month,day]=String(form.get('date')).split('-').map(Number);
   const [hour,minute]=String(form.get('time')||'').split(':').map(Number);
   if(!mounted.current||account!==readDestinyProfileAccountId()||(editProfile&&draftScope.profileId!=='account:'+account))return;
   const endpoint=editProfile?'/api/yeongnyangi/profiles/update':'/api/yeongnyangi/profiles';
   const response=await authFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...(editProfile?{expectedUpdatedAt:editVersion}:{}),profile:{profileId:profileId.current,name:form.get('name'),gender:form.get('gender'),birth:{year,month,day,hour:unknown?null:hour,minute:unknown?null:minute,timeUnknown:unknown,calType:form.get('calendar')},...(location?{location}:{})}})});
   if(response.status===401){login();return;}
   if(editProfile&&response.status===409)throw new Error('프로필 정보가 달라졌어요. 수정을 닫고 프로필을 다시 확인해 주세요.');
   const data=await response.json();if(!response.ok)throw new Error(locale==='ko'&&data.message?data.message:copy.saveError);
   if(!mounted.current||account!==readDestinyProfileAccountId())return;
   invalidateProfileCache('yeongnyangi-profile-created');
   if(guided&&!editProfile)clearFeatureSessionDraft(draftScope);
   onSaved(data.profile);
  }catch(e){setError(e instanceof Error?e.message:copy.saveError);}finally{lock.current=false;setBusy(false);}
 }
 const fields=[
  {id:'name',prompt:voice==='honorific'?'어떻게 불러드릴까요?':'어떻게 불러줄까?',content:<label>{copy.name}<input name="name" required maxLength={40} autoComplete="nickname" defaultValue={draftText('name',40)} /></label>},
  {id:'gender',prompt:voice==='honorific'?'계산에 사용할 성별을 알려주세요.':'계산에 사용할 성별을 알려줘.',content:<label>{copy.gender}<select name="gender" required={requireBirthTime} defaultValue={selectedGender}>{requireBirthTime?<option value="">선택해 주세요</option>:editProfile?.gender==='OTHER'&&<option value="OTHER">미지정</option>}<option value="F">{copy.female}</option><option value="M">{copy.male}</option></select></label>},
  {id:'date',prompt:voice==='honorific'?'태어난 날짜와 달력을 알려주세요.':'태어난 날짜와 달력을 알려줘.',content:<><label>{copy.birthDate}<input name="date" required {...birthDateTextInputProps(birthDate,setBirthDate)} /></label><label>{copy.calendar}<select name="calendar" defaultValue={['solar','lunar','lunar_leap'].includes(draftText('calendar'))?draftText('calendar'):'solar'}><option value="solar">{copy.solar}</option><option value="lunar">{copy.lunar}</option><option value="lunar_leap">{copy.leap}</option></select></label><p>{calculationCopy.calendarHint}</p></>},
  {id:'time',prompt:voice==='honorific'?'태어난 시간을 알고 계세요?':'태어난 시간을 알고 있어?',content:<><label>{copy.birthTime}<BirthTimeInput name="time" defaultValue={draftText('time',5)} required={!unknown} disabled={unknown} /></label>
   {requireBirthTime?<p>태어난 시각이 필요해요. 오후 2시 30분은 1430으로 입력해 주세요.</p>:<><label><input type="checkbox" checked={unknown} onChange={e=>setUnknown(e.target.checked)} /> {copy.unknown}</label><p>{polite?'시간을 모르면 태어난 시간에 따른 풀이는 빼고 읽어요. 사주와 타로는 시간 없이도 볼 수 있어요.':copy.unknownHint}</p></>}</>},
  {id:'place',prompt:voice==='honorific'?'태어난 곳도 알려주실래요?':'태어난 곳도 알려줄래?',content:<><label>{copy.birthPlace}{requireBirthTime&&' (선택)'}<input name="place" value={place} onChange={e=>{setPlace(e.target.value);setCurrentLocation(null);}} placeholder={copy.placeExample} maxLength={120} /></label><CurrentLocationButton locale={locale} translation={readingLocationCopy(locale||'ko')} disabled={busy} onLocation={value=>{setCurrentLocation(value);setPlace(value.name);}}/>{currentLocation&&<p role="status">{copy.locationUsed} {currentLocation.timezone}</p>}{!requireBirthTime&&<p>{copy.placeHint}</p>}<p>{calculationCopy.placeHint}</p></>},
 ];
 const chip=(selected:boolean,label:string,select:()=>void)=><button type="button" key={label} aria-pressed={selected} onClick={select}>{label}</button>;
 const calendars:[string,string][]=[['solar',copy.solar],['lunar',copy.lunar],['lunar_leap',copy.leap]];
 // 대화형 입력은 form 속성으로 대화 안의 <form> 제출에 묶는다.
 const chatFields:ProfileChatField[]=[
  {id:'name',prompt:fields[0].prompt,input:<input name="name" form={formId} required maxLength={40} autoComplete="nickname" placeholder={copy.name}/>},
  {id:'gender',prompt:fields[1].prompt,chips:<>{([['F',copy.female],['M',copy.male]] as const).map(([value,label])=>chip(gender===value,label,()=>setGender(value)))}<input type="hidden" name="gender" form={formId} value={gender}/></>,answer:gender==='M'?copy.male:copy.female},
  {id:'date',prompt:fields[2].prompt,note:calculationCopy.calendarHint,chips:<>{calendars.map(([value,label])=>chip(calendar===value,label,()=>setCalendar(value)))}<input type="hidden" name="calendar" form={formId} value={calendar}/></>,input:<input name="date" form={formId} required aria-label={copy.birthDate} {...birthDateTextInputProps(birthDate,setBirthDate)}/>,answer:birthDate?`${birthDate} · ${calendars.find(([value])=>value===calendar)?.[1]}`:undefined},
  {id:'time',prompt:fields[3].prompt,chips:!requireBirthTime&&chip(unknown,copy.unknown,()=>setUnknown(!unknown)),note:requireBirthTime?'태어난 시각을 24시간제로 입력해 주세요.':copy.unknownHint,input:<BirthTimeInput name="time"  form={formId} aria-label={copy.birthTime} required={!unknown} disabled={unknown}/>,answer:unknown?copy.unknown:undefined},
  {id:'place',prompt:fields[4].prompt,note:<><div className={chatStyles.locate}><CurrentLocationButton locale={locale} translation={readingLocationCopy(locale||'ko')} disabled={busy} onLocation={value=>{setCurrentLocation(value);setPlace(value.name);}}/></div>{currentLocation&&<p role="status">{copy.locationUsed} {currentLocation.timezone}</p>}<p>{copy.placeHint}</p><p>{calculationCopy.placeHint}</p></>,input:<input name="place" form={formId} aria-label={copy.birthPlace} value={place} onChange={e=>{setPlace(e.target.value);setCurrentLocation(null);}} placeholder={copy.placeExample} maxLength={120}/>},
 ];
 if(guided)return <form ref={guidedForm} onChange={keepDraft} onSubmit={nextStep} noValidate className={`${styles.profileForm} ${styles.guided}`} lang={locale||'ko'}>
  <p className={styles.stepCount} role="status">{editProfile?'출생정보 수정':'출생정보'} · {step+1} / {stepNames.length}</p><h3 ref={stepHeading} tabIndex={-1}>{stepNames[step]}</h3>
  {[[0,1],[2],[3],[4]].map((indices,index)=><div key={index} data-profile-step={index} hidden={index!==step}>{indices.map(i=><div key={fields[i].id}>{fields[i].content}</div>)}</div>)}
  <div className={styles.stepActions}>{step>0&&<button type="button" disabled={busy} onClick={()=>setStep(step-1)}>이전</button>}<button disabled={busy} type="submit">{busy?copy.saving:step===3?'저장하고 계속':'다음'}</button></div>
  {error&&<p role="alert">{error}</p>}
 </form>;
 const heading=polite?(editProfile?'출생 정보 수정':'출생 정보 입력'):copy.profileHeading;
 const intro=accountLabel||(polite?'저장한 프로필은 다음 상담에서도 선택할 수 있어요.':copy.profileIntro);
 const guestLogin=polite&&!editProfile&&onLoginDraft&&draftScope.profileId==='account:';
 const saveLabel=busy?copy.saving:guestLogin?'로그인하고 계속하기':copy.save;
 return conversational?<ProfileChatFields fields={chatFields} formId={formId} onSubmit={save} busy={busy} error={error} saveLabel={saveLabel}/>:<form onSubmit={save} className={`${styles.profileForm}${surface==='paper'?` ${styles.paper}`:''}`} lang={locale||'ko'}>
  <h3>{heading}</h3>
  {guestLogin&&<button type="button" disabled={busy} onClick={event=>{
   const form=event.currentTarget.form;
   if(!form)return;
   const entry=loginDraft(new FormData(form));
   if(entry.name||entry.gender||entry.date||entry.time||entry.place||entry.calendar!=='solar')onLoginDraft(entry);
   else onLogin();
  }}>로그인하고 저장된 프로필 불러오기</button>}
  <p>{intro}</p>
  {fields.map(field=><div key={field.id}>{field.content}</div>)}
  <button disabled={busy} type="submit">{saveLabel}</button>
  {error&&<p role="alert">{error}</p>}
 </form>;
}
