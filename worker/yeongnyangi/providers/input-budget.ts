import type {DomainContext} from '../fortune/shared/contracts';

// 13A: a local pre-send estimate, no provider call. llm-client still runs Gemini countTokens and fails closed at
// 50,000; this keeps a chapter request at or under 40,000 by dropping the facts a chapter can lose first.
// Calibrated on the 2026-10-09 MA/MO recorded calls (0.371~0.375 tokens per request char); 0.38 keeps a margin.
export const CHAPTER_INPUT_TOKEN_TARGET=40000;
export const TOKENS_PER_CHAR=.38;
// 기준일 하루 근거 → 연도별 자미 표 → 하우스 표 → 각 → 월운 순서로 뺀다. 한 체계의 마지막 fact 는 남긴다.
// 2026-12-03: 명리 판단 패킷(sajuJudgement)은 저장 fact 에서 다시 만들 수 있는 가장 새 요약이라 가장 먼저 내려놓는다.
export const FACT_LADDER=[/^sajuJudgement$/,/^today/,/^yearlyTimeline$/,/^houseCusps$/,/^houses$/,/^aspects$/,/^monthlyLuck$/];
// 2026-11-18: 사주 대운 해석(saju/cycle-evidence.ts)은 주기마다 수천 자다. 사다리 뒤에도 넘으면 fact 를 빼지 않고
// 해석만 줄인다: 현재가 아닌 주기의 interpretation → 남은 interpretation 의 세운(annual) 행. 이름·기간은 남는다.
const CYCLE_FACTS=/^(majorLuck|questionTiming)$/;
type Cycle={isCurrent?:boolean;interpretation?:{annual?:unknown}&Record<string,unknown>}&Record<string,unknown>;
const CYCLE_RUNGS:{name:string;cycle:(c:Cycle,current:boolean)=>Cycle}[]=[
 {name:'pastAndFutureCycleInterpretation',cycle:(c,current)=>{if(current||!c.interpretation)return c;const {interpretation:_omit,...rest}=c;return rest;}},
 {name:'cycleAnnual',cycle:c=>{if(!c.interpretation?.annual)return c;const {annual:_omit,...interpretation}=c.interpretation;return {...c,interpretation};}},
];

// S15-6: the shared luck judgement (saju/luck-judgement.ts) is newer than every stored fact, so it gives way first —
// reasons, then headlines, then the period rows, then the fact itself — before the ladder drops any calculated row
// (a monthlyLuck row is worth more than its verdict). Dropping the fact also drops the delivery rule with it.
type Judged=Record<string,unknown>&{daeun?:Record<string,unknown>[];years?:Record<string,unknown>[];months?:Record<string,unknown>[]};
const JUDGEMENT_PERIODS=['daeun','years','months'] as const;
const rows=(rung:(r:Record<string,unknown>)=>Record<string,unknown>)=>(v:Judged)=>{const out:Judged={...v};for(const key of JUDGEMENT_PERIODS)if(Array.isArray(v[key]))out[key]=v[key]!.map(r=>r&&typeof r==='object'?rung(r):r);return out;};
const JUDGEMENT_RUNGS:{name:string;apply:(v:Judged)=>Judged|null}[]=[
 {name:'judgementReasons',apply:rows(({reasons:_omit,...r})=>r)},
 {name:'judgementVerdicts',apply:rows(({label,verdict})=>({label,verdict}))},
 {name:'judgementPeriods',apply:({daeun:_d,years:_y,months:_m,...natal})=>natal},
 {name:'judgement',apply:()=>null},
];
function compactJudgement(value:unknown,rung:typeof JUDGEMENT_RUNGS[number]):unknown{
 if(!value||typeof value!=='object'||Array.isArray(value))return value;
 const out=rung.apply(value as Judged);
 return out&&JSON.stringify(out)===JSON.stringify(value)?value:out;
}
type Sized={system:string;domainRules:string;calculatedData:unknown;outputSchema:unknown;userQuestion?:string};
export const estimateRequestTokens=(request:Sized)=>Math.ceil((request.system.length+request.domainRules.length
 +JSON.stringify(request.calculatedData).length+JSON.stringify(request.outputSchema).length+(request.userQuestion||'').length)*TOKENS_PER_CHAR);

// 2026-12-18 (2-6b): 0.38/char undercounts Korean. Billed promptTokenCount of the 53 approved live calls of 2026-12-15
// (system+user text) fits tokens ≈ 0.4945×Hangul syllable + 0.3801×ASCII + 1.3398×other char, max error 3.2%
// (docs/handoff/innate-temperament-2026-12-17/results/2-6a.md), so the 40,000 target above was really 45,000~48,000.
// Orders whose snapshot carries INPUT_BUDGET_VERSION (YEONGNYANGI_BILLED_INPUT_BUDGET_V1 at preparation) also keep this
// estimate at or under BILLED_INPUT_TOKEN_TARGET; older orders keep the 0.38 path byte for byte.
export const INPUT_BUDGET_VERSION='billed-input-20261218';
export const BILLED_TOKEN_RATES={hangul:.4945,ascii:.3801,other:1.3398} as const;
// llm-client refuses above 50,000 (lib/gemini-input-token-limit.mjs). 45,000 × 1.032 = 46,440 leaves about 3,500 tokens
// for the lines llm-client adds to the system prompt and for calls the fit has not seen.
export const BILLED_INPUT_TOKEN_TARGET=45000;
export function estimateTextTokens(text:string):number{
 let tokens=0;
 for(const ch of text){const c=ch.codePointAt(0)!;tokens+=c>=0xac00&&c<=0xd7a3?BILLED_TOKEN_RATES.hangul:c<128?BILLED_TOKEN_RATES.ascii:BILLED_TOKEN_RATES.other;}
 return tokens;
}
export const estimateBilledRequestTokens=(request:Sized)=>Math.ceil(estimateTextTokens(request.system)+estimateTextTokens(request.domainRules)
 +estimateTextTokens(JSON.stringify(request.calculatedData))+estimateTextTokens(JSON.stringify(request.outputSchema))+estimateTextTokens(request.userQuestion||''));
/** Over the 0.38 target, or — for a pinned order — over the billed target. Without billedLimit this is the old test exactly. */
export const overInputBudget=(request:Sized,limit=CHAPTER_INPUT_TOKEN_TARGET,billedLimit?:number)=>
 estimateRequestTokens(request)>limit||(billedLimit!==undefined&&estimateBilledRequestTokens(request)>billedLimit);

function compactCycles(value:unknown,rung:typeof CYCLE_RUNGS[number]):unknown{
 if(!value||typeof value!=='object'||Array.isArray(value))return value;
 const data=value as Record<string,unknown>,out:Record<string,unknown>={...data};
 for(const key of ['cycles','periods'])if(Array.isArray(data[key]))out[key]=(data[key] as Cycle[]).map(c=>c&&typeof c==='object'?rung.cycle(c,c.isCurrent===true):c);
 if(data.currentCycle&&typeof data.currentCycle==='object')out.currentCycle=rung.cycle(data.currentCycle as Cycle,true);
 return JSON.stringify(out)===JSON.stringify(data)?value:out;
}

type Fitted<T>={request:T;dropped:string[];estimatedTokens:number;facts:DomainContext};
export function fitChapterFacts<T extends Sized>(facts:DomainContext,build:(facts:DomainContext)=>T,limit=CHAPTER_INPUT_TOKEN_TARGET,billedLimit?:number):Fitted<T>{
 let current=facts,request=build(current);
 const dropped:string[]=[];
 const fits=()=>!overInputBudget(request,limit,billedLimit);
 for(const rung of JUDGEMENT_RUNGS){
  if(fits())break;
  let changed=false;
  const next=current.facts.flatMap(f=>{
   if(f.label!=='luckJudgement')return [f];
   const value=compactJudgement(f.value,rung);
   if(value===f.value)return [f];
   changed=true;dropped.push(value===null?f.id:`${f.id}#${rung.name}`);
   return value===null?[]:[{...f,value} as typeof f];
  });
  if(changed){current={...current,facts:next};request=build(current);}
 }
 const systemOf=(id:string)=>id.split('.')[0];
 for(const rung of FACT_LADDER){
  if(fits())break;
  const before=current.facts.length;
  for(const fact of current.facts.filter(f=>rung.test(f.label))){
   if(current.facts.filter(f=>systemOf(f.id)===systemOf(fact.id)).length<=1)continue;
   current={...current,facts:current.facts.filter(f=>f!==fact)};
   dropped.push(fact.id);
  }
  if(current.facts.length!==before)request=build(current);
 }
 for(const rung of CYCLE_RUNGS){
  if(fits())break;
  let changed=false;
  const next=current.facts.map(f=>{
   if(!CYCLE_FACTS.test(f.label))return f;
   const value=compactCycles(f.value,rung);
   if(value===f.value)return f;
   changed=true;dropped.push(`${f.id}#${rung.name}`);
   return {...f,value} as typeof f;
  });
  if(changed){current={...current,facts:next};request=build(current);}
 }
 const estimatedTokens=estimateRequestTokens(request);
 // The provider's countTokens still decides at 50,000; this only records a request the ladder could not fit.
 if(estimatedTokens>limit)console.warn('yeongnyangi_chapter_input_over_target',JSON.stringify({estimatedTokens,limit,dropped}));
 return {request,dropped,estimatedTokens,facts:current};
}

// 2-6b, pinned orders only, after the ladder above and the trait lines: every fact stays, but its rows shrink.
// 1) the saju/partner prevention candidates keep the better half by rank, down to the top three, with the guides they point at;
// 2) last resort, the longest array left in any fact keeps its first half (at least one row), until the request fits.
// The question, the system prompt, the domain rules and every fact ID are never touched.
const PREVENTION_MIN_CANDIDATES=3;
type Packet={candidates?:{rank?:number;guide?:string}[];guides?:Record<string,unknown>}&Record<string,unknown>;
function halveCandidates(packet:unknown):unknown{
 const p=packet as Packet;
 if(!p||typeof p!=='object'||!Array.isArray(p.candidates)||p.candidates.length<=PREVENTION_MIN_CANDIDATES||!p.candidates.every(c=>Number.isFinite(c?.rank)))return packet;
 const keep=Math.max(PREVENTION_MIN_CANDIDATES,Math.ceil(p.candidates.length/2));
 const cut=p.candidates.map(c=>c.rank!).sort((a,b)=>a-b)[keep-1],candidates=p.candidates.filter(c=>c.rank!<=cut);
 if(!candidates.length||candidates.length===p.candidates.length)return packet;
 const used=new Set(candidates.map(c=>c.guide));
 return {...p,candidates,...(p.guides&&typeof p.guides==='object'?{guides:Object.fromEntries(Object.entries(p.guides).filter(([id])=>used.has(id)))}:{})};
}
function halvePrevention(value:unknown):unknown{
 if(!value||typeof value!=='object'||Array.isArray(value))return value;
 const v=value as Record<string,unknown>,out={...v};
 for(const key of ['saju','partner'])if(v[key])out[key]=halveCandidates(v[key]);
 return ['saju','partner'].some(key=>out[key]!==v[key])?out:value;
}
/** The path of the longest array (2+ rows) inside a value, by serialized length. */
function longestArray(value:unknown,path:(string|number)[]=[]):{path:(string|number)[];size:number}|null{
 if(!value||typeof value!=='object')return null;
 let best:{path:(string|number)[];size:number}|null=Array.isArray(value)&&value.length>1?{path,size:JSON.stringify(value).length}:null;
 for(const [key,item] of Array.isArray(value)?value.entries():Object.entries(value)){
  const found=longestArray(item,[...path,key]);
  if(found&&(!best||found.size>best.size))best=found;
 }
 return best;
}
function halveAt(value:unknown,path:(string|number)[]):unknown{
 if(!path.length)return Array.isArray(value)?value.slice(0,Math.ceil(value.length/2)):value;
 const [head,...rest]=path;
 if(Array.isArray(value))return value.map((item,i)=>i===head?halveAt(item,rest):item);
 const v=value as Record<string,unknown>;
 return {...v,[head]:halveAt(v[head as string],rest)};
}
export function compactChapterEvidence<T extends Sized>(fitted:Fitted<T>,build:(facts:DomainContext)=>T,billedLimit=BILLED_INPUT_TOKEN_TARGET):Fitted<T>{
 let current=fitted.facts,request=fitted.request;
 const dropped=[...fitted.dropped];
 const over=()=>estimateBilledRequestTokens(request)>billedLimit;
 const note=(id:string)=>{if(!dropped.includes(id))dropped.push(id);};
 while(over()){
  let changed=false;
  const next=current.facts.map(f=>{
   if(f.label!=='preventionEvidence')return f;
   const value=halvePrevention(f.value);
   if(value===f.value)return f;
   changed=true;note(`${f.id}#preventionRank`);
   return {...f,value} as typeof f;
  });
  if(!changed)break;
  current={...current,facts:next};request=build(current);
 }
 while(over()){
  let best:{index:number;path:(string|number)[];size:number}|null=null;
  current.facts.forEach((f,index)=>{const found=longestArray(f.value);if(found&&(!best||found.size>best.size))best={index,...found};});
  if(!best)break;
  const {index,path}=best as {index:number;path:(string|number)[]};
  note(`${current.facts[index].id}#rows`);
  current={...current,facts:current.facts.map((f,i)=>i===index?{...f,value:halveAt(f.value,path)} as typeof f:f)};
  request=build(current);
 }
 const billedTokens=estimateBilledRequestTokens(request);
 if(dropped.length>fitted.dropped.length||billedTokens>billedLimit)
  console.warn('yeongnyangi_chapter_input_billed',JSON.stringify({billedTokens,billedLimit,dropped}));
 return {request,dropped,estimatedTokens:estimateRequestTokens(request),facts:current};
}
