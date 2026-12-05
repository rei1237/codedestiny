import type {ChapterSpec} from './book-contracts';
import type {DomainContext, DomainId} from './shared/contracts';
import {LIFE_ACCURACY_VERSION} from './life-consultation-contract';
import {LIFE_COVERAGE_FOCUS} from '../../../lib/fusion-council/life-coverage-focus.generated.mjs';
import {buildTimingRows, NO_CALCULATION} from '../../../lib/fusion-council/timing-concordance.mjs';

// 영냥이 모둠·오마카세 정확도 계층(LIFE_ACCURACY_VERSION). 영냥이 혼자 상담하며 화자·호출 수·장 수·분량은 그대로다.
// - 체계 장(life-<체계>-structure / -conditions): 단독 상품 핵심 항목 + 그 체계만의 정확도 규칙을 focus 끝에 붙인다.
// - 교차 장(비교·상충·통합·현재·전환·12개월): 체계별 시기표와 큰 주기 전환이 겹치는 해를 crossFactSelectors 로 선언한다.
//   생성 때 providers/chapter.ts 가 domainRules.lifeAccuracy 로 풀어 넣는다. FortuneFact 가 아니므로 sources·근거 인용
//   검사(CHAPTER_EVIDENCE_INCOMPLETE)와 입력 사다리에 새 실패 경로를 만들지 않는다.
// 체계 의견(LLM)으로 만드는 합의 매트릭스는 영냥이 경로에 의견 호출이 없어 쓰지 않는다. 엔진이 이미 낸 기간만 쓴다.

const NAMES:Record<DomainId,string>={saju:'사주',ziwei:'자미두수',sukuyo:'숙요점',vedic:'베다점',astrology:'서양 점성술',tarot:'타로'};
const SYSTEM_ACCURACY:Record<DomainId,string>={
 saju:'사주 근거는 제공된 일간·월령·십성·오행·강약·격국·용신·대운·세운 값만 쓴다. 제공되지 않은 신살·용신·합충을 새로 찾거나 강약을 다시 판정하지 않는다.',
 ziwei:'자미두수 근거는 제공된 궁·주성·사화·대한·유년 값만 쓴다. 근거에 없는 별의 위치나 사화를 붙이지 않고 나이 구간만 있는 대한을 연월로 바꾸지 않는다.',
 vedic:'베다점 근거는 제공된 라그나·달·나크샤트라·행성·하우스·다샤 값만 쓴다. 근거에 없는 요가·트랜짓·다샤 기간을 계산하지 않고 사주 대운 이름을 쓰지 않는다.',
 astrology:'서양 점성술 근거는 제공된 행성·별자리·하우스·어스펙트 값만 쓴다. 근거에 없는 트랜짓 날짜·프로그레션·리턴을 계산하지 않는다.',
 sukuyo:'숙요점 근거는 제공된 본명숙과 관계 값만 쓴다. 숙요로 시기·건강·재물 사건을 예측하지 않고 상대 자료가 없으면 관계 거리를 만들지 않는다.',
 tarot:'타로 근거는 실제로 뽑힌 카드·자리·정역만 쓴다. 카드로 타고난 기질·건강·사건 날짜를 판단하지 않는다.',
};
const SYSTEM_RULE='이 장은 이 체계의 제공된 근거만 인용한다. 다른 체계의 용어·결론을 끌어오지 않는다(비교는 비교 장이 맡는다). 엔진이 계산하지 않은 점수·확률·기간을 만들지 않는다. 단독 상품의 정의를 그대로 옮기지 말고 이 근거가 이 사람에게 구체적으로 무엇을 말하는지 쓴다.';
const STRUCTURE_TIMING='이 장은 시기를 판단하지 않는다. 시기는 조건 장과 시기 장이 맡는다.';
const CONDITIONS_TIMING='시기를 말할 때는 lifeAccuracy.timingRows에 있는 이 체계의 행만 기간과 정밀도 그대로 인용한다. 행이 없거나 status가 해당 계산 없음이면 시기를 말하지 않는다.';
const CROSS_RULE='영냥이 혼자 여러 점술의 근거를 나란히 놓고 설명한다. 다른 화자나 회의 형식을 쓰지 않는다. 판단마다 어느 체계의 어떤 근거인지 밝히고, 두 체계 이상의 제공된 근거가 같은 방향이면 여러 점술이 같은 곳을 가리킨다고, 방향이 다르면 여기는 갈린다고 나누어 말한다. 근거가 한 체계뿐이면 그 체계만의 관찰이라고 밝힌다. 같은 관측을 공유하는 근거는 독립 증거 여러 개로 세지 않는다. 일치와 엇갈림을 점수·다수결·확률로 바꾸지 않는다. 시기는 lifeAccuracy 표의 행만 인용한다.';
const CROSS_KEYS=new Set(['life-comparison','life-disagreement','life-integration','life-current','life-decade','life-roadmap']);
export const LIFE_CROSS_SELECTORS=Object.freeze(['timingRows','transitionConcordance']);
export const LIFE_CONDITIONS_SELECTORS=Object.freeze(['timingRows']);

/** New fusion manifests only. Every chapter is stamped; only system and cross chapters gain instructions. */
export function withLifeAccuracy(rows:ChapterSpec[]):ChapterSpec[]{
 return rows.map(row=>{
  const own=row.layoutRole==='expert'&&row.systems?.length===1?row.systems[0]:undefined;
  const token=own&&row.key===`life-${own}-structure`?'structure':own&&row.key===`life-${own}-conditions`?'conditions':undefined;
  if(own&&token){
   const coverage=(LIFE_COVERAGE_FOCUS as Record<string,string>)[row.key!]||'';
   return {...row,accuracyVersion:LIFE_ACCURACY_VERSION,
    focus:[row.focus,coverage,SYSTEM_ACCURACY[own],SYSTEM_RULE,token==='structure'?STRUCTURE_TIMING:CONDITIONS_TIMING].filter(Boolean).join(' '),
    ...(token==='conditions'?{crossFactSelectors:[...LIFE_CONDITIONS_SELECTORS]}:{})};
  }
  if(row.key&&CROSS_KEYS.has(row.key))return {...row,accuracyVersion:LIFE_ACCURACY_VERSION,focus:[row.focus,CROSS_RULE].join(' '),crossFactSelectors:[...LIFE_CROSS_SELECTORS]};
  return {...row,accuracyVersion:LIFE_ACCURACY_VERSION};
 });
}

type Row={id:string;system:DomainId;kind:string;label:string;start:string|null;end:string|null;precision:string;approximate?:boolean;startAge?:number;endAge?:number;age?:number|null};
const LONG=new Set(['대운','대한','마하다샤']);
const YEARLY=new Set(['세운','유년','소한']);
const SPAN_YEARS=10, MAX_ROWS=24;
const year=(value:string|null)=>value&&/^\d{4}/.test(value)?Number(value.slice(0,4)):undefined;
const day=(value:string|null,end=false)=>!value?undefined:value.length===4?`${value}-${end?'12-31':'01-01'}`:value.length===7?`${value}-${end?'31':'01'}`:value;

/** Current and next long period per system (age-only 자미 대한 resolve through this year's 소한 age), and this/next year rows. */
function windowRows(rows:Row[],asOf:string){
 const now=Number(asOf.slice(0,4)),out:(Row&{relation:string})[]=[];
 for(const system of [...new Set(rows.map(r=>r.system))]){
  const own=rows.filter(r=>r.system===system);
  const long=own.filter(r=>LONG.has(r.kind));
  const ageNow=own.find(r=>r.kind==='소한'&&year(r.start)===now&&Number.isFinite(Number(r.age)))?.age;
  const covers=(r:Row)=>r.precision==='age'?ageNow!=null&&r.startAge!<=ageNow&&ageNow<=r.endAge!:(day(r.start)||'')<=asOf&&asOf<=(day(r.end,true)||'');
  const current=long.find(covers);
  const next=current?.precision==='age'
   ?long.find(r=>r.precision==='age'&&r.startAge===current.endAge!+1)
   :long.filter(r=>r.precision!=='age'&&(day(r.start)||'')>asOf).sort((a,b)=>(day(a.start)||'').localeCompare(day(b.start)||''))[0];
  if(current)out.push({...current,relation:'current'});
  if(next&&next!==current)out.push({...next,relation:'next'});
  for(const r of own){
   if(LONG.has(r.kind))continue;
   if(YEARLY.has(r.kind)&&(year(r.start)===now||year(r.start)===now+1))out.push({...r,relation:year(r.start)===now?'current':'next'});
   else if(r.kind==='안타르다샤'&&covers(r))out.push({...r,relation:'current'});
  }
 }
 return out.slice(0,MAX_ROWS).map(({system,kind,label,start,end,precision,approximate,startAge,endAge,relation})=>({
  system:NAMES[system],kind,label,...(precision==='age'?{startAge,endAge}:{start,end}),precision,...(approximate?{approximate:'무렵'}:{}),relation}));
}

/** Years (this year to +10) where two or more systems start a long period. Exact-year matches only. */
function transitions(rows:Row[],asOf:string){
 const now=Number(asOf.slice(0,4)),byYear=new Map<number,{system:string;label:string;approximate?:string}[]>();
 for(const r of rows){
  const y=year(r.start);
  if(!LONG.has(r.kind)||y===undefined||y<now||y>now+SPAN_YEARS)continue;
  const list=byYear.get(y)||[];
  if(!list.some(x=>x.system===NAMES[r.system]))list.push({system:NAMES[r.system],label:r.label,...(r.approximate?{approximate:'무렵'}:{})});
  byYear.set(y,list);
 }
 return [...byYear].filter(([,list])=>list.length>=2).sort(([a],[b])=>a-b).map(([y,list])=>({year:y,systems:list}));
}

/**
 * Resolves a chapter's crossFactSelectors from the engine's stored contexts (chapter systems only — 모둠 sees its two).
 * Returns undefined for chapters without the accuracy layer, so flag-off prompts never gain the key.
 */
export function lifeAccuracyEvidence(chapter:ChapterSpec,contexts:Partial<Record<DomainId,DomainContext>>,asOf?:string){
 if(!chapter.accuracyVersion||!chapter.crossFactSelectors?.length)return undefined;
 const systems=(chapter.systems||[]) as DomainId[];
 const charts=Object.fromEntries(systems.filter(s=>contexts[s]).map(s=>[s,contexts[s]]));
 const built=buildTimingRows(charts) as {rows:Row[];status:Record<string,{status:string;reason?:string}>};
 const rows=built.rows.filter(r=>systems.includes(r.system));
 const status=Object.fromEntries(systems.map(s=>{const v=built.status[s];return [NAMES[s],!v||v.status===NO_CALCULATION?`${NO_CALCULATION}${v?.reason?` (${v.reason})`:''}`:'계산 있음'];}));
 const timed=systems.filter(s=>rows.some(r=>r.system===s));
 const out:Record<string,unknown>={version:LIFE_ACCURACY_VERSION,
  rule:'엔진이 이미 계산한 기간을 체계별로 옮긴 표다. 표에 없는 기간·연도를 만들지 않고 precision보다 정밀하게 말하지 않는다. approximate 행은 무렵으로 말한다. 해당 계산 없음인 체계는 시기 비교에서 빼고 그 이유를 짧게 밝힌다.',status};
 if(!asOf){out.timingRows=[];out.note='기준일이 없어 시기표를 만들지 않았다. 시기를 말하지 않는다.';return out;}
 if(chapter.crossFactSelectors.includes('timingRows'))out.timingRows=windowRows(rows,asOf);
 if(chapter.crossFactSelectors.includes('transitionConcordance'))out.transitionConcordance=timed.length>=2
  ?{rule:`${asOf.slice(0,4)}년부터 ${SPAN_YEARS}년 안에 두 체계 이상의 큰 주기(대운·대한·마하다샤)가 같은 해에 바뀌는 해다. 이 해만 여러 점술이 같은 때를 가리킨다고 말할 수 있다. 비어 있으면 큰 주기 전환은 체계마다 다르다고 말한다.`,years:transitions(rows,asOf)}
  :{rule:'시기 계산이 있는 체계가 둘 미만이라 시기의 일치·엇갈림을 판단하지 않는다.',years:[]};
 return out;
}

/**
 * Reading-screen view: the same evidence per accuracy chapter, recomputed from the purchase snapshot at read time
 * (like readingCharts). Nothing is stored, so earlier books and the 20261130 path never gain the key.
 */
export function lifeAccuracyByChapter(manifest:ChapterSpec[]|undefined,contexts:Partial<Record<DomainId,DomainContext>>|undefined,asOf?:string){
 const out:Record<string,Record<string,unknown>>={};
 for(const chapter of manifest||[]){const evidence=lifeAccuracyEvidence(chapter,contexts||{},asOf);if(evidence)out[chapter.id]=evidence;}
 return Object.keys(out).length?out:undefined;
}
