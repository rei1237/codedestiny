import {normalizeActionPlan,hasActionPlanContent,type ActionPlanData} from '../../../lib/consultation/action-plan.mjs';
import {classifyHedgeSentence,splitSentences} from '../../../lib/consultation/hedge-scrub.mjs';
import type {ChapterBody,ChapterSpec} from './book-contracts';
import {alignHalfYears,type TimingFact} from './timing-voice';
import {say,type Register} from './speech-register';

/**
 * 2026-12-15 consultation-voice 2.1b (docs/context/consultation-voice.md 5항): the closing chapter of a new Korean
 * 영냥이 order also writes its practice plan as data — 타고난 강점·보완하면 좋은 점 bars and a 시기별 실천표 —
 * which the result screen (ActionPlanBlock), the PDF (drawActionPlan) and the image report draw.
 *
 * Only a manifest prepared after this version carries the marker, on exactly one chapter. Stored manifests have no
 * marker, so a purchased or in-progress book keeps its request and renders exactly as saved.
 * The provider copy stays small: three short object arrays, a few minItems, no maxItems or string bounds
 * (Gemini answers 400 "too many states" for heavy schemas; CodeDestinyProvider retries once without `practice`).
 * The model output is corrected, never rejected (principle 17): normalizeActionPlan caps and cleans it, a disclaimer
 * sentence inside a cell is removed, and nothing here can fail a chapter.
 */
export const PRACTICE_PLAN_VERSION='practice-plan-20261215';

/** The chapter that closes the book: the synthesis chapter, else the v6 action chapter, else the last chapter. */
export function practiceChapterIndex(manifest:ChapterSpec[]):number{
 const last=(test:(chapter:ChapterSpec)=>boolean)=>manifest.map((chapter,index)=>test(chapter)?index:-1).filter(index=>index>=0).pop();
 return last(chapter=>chapter.layoutRole==='synthesis')??last(chapter=>chapter.key==='action')??manifest.length-1;
}
/** Called only while preparing a new Korean 영냥이 purchase. Returns a new manifest; the input is not mutated. */
export function withPracticePlan(manifest:ChapterSpec[]):ChapterSpec[]{
 if(!manifest.length||manifest.some(chapter=>chapter.practiceVersion))return manifest;
 const at=practiceChapterIndex(manifest);
 return manifest.map((chapter,index)=>index===at?{...chapter,practiceVersion:PRACTICE_PLAN_VERSION}:chapter);
}
/** Cards only: there is no inborn temperament to score, so the plan is the timeline alone. */
const cardsOnly=(domains:string[])=>domains.length>0&&domains.every(domain=>domain==='tarot');

const row=(keys:string[])=>({type:'object',required:keys,properties:Object.fromEntries(keys.map(key=>[key,key==='score'?{type:'integer'}:{type:'string'}]))});
/** The `practice` property of the chapter schema. */
export function practicePlanSchema(domains:string[]){
 const plan={actionPlan:{type:'array',minItems:2,items:row(['period','action','why'])}};
 if(cardsOnly(domains))return {type:'object',required:['actionPlan'],properties:plan};
 return {type:'object',required:['strengths','improvements','actionPlan'],properties:{
  strengths:{type:'array',minItems:1,items:row(['label','score','note'])},
  improvements:{type:'array',minItems:1,items:row(['label','score','help'])},
  ...plan}};
}
const monthsAfter=(asOf:string,count:number)=>{const month=Number(asOf.slice(5,7))-1+count,year=Number(asOf.slice(0,4))+Math.floor(month/12);return `${year}년 ${month%12+1}월`;};
/** 2.1g: the period words that are true on the consultation date ('올해 하반기' in December is not one of them). */
function periodExamples(asOf?:string):string{
 if(!/^\d{4}-\d{2}/.test(asOf||''))return '\'이번 주\'·\'이번 달\'·\'석 달 안\'·\'올해 하반기\'';
 const month=Number(asOf!.slice(5,7)),half=month>=11?`${Number(asOf!.slice(0,4))+1}년 상반기`:month>=5?'올해 하반기':'올해 상반기';
 return ['이번 주','이번 달',`${monthsAfter(asOf!,3)}까지`,half].map(text=>`'${text}'`).join('·');
}
/** The prompt half of the contract (domainRules.practicePlan). A chapter with depthVersion also passes its date, and whether timingVoice names a period. */
export function practicePlanContract(domains:string[],{asOf,timed:named=false}:{asOf?:string;timed?:boolean}={}):string{
 const timed=named?' 한 행 이상은 timingVoice.names의 시기와 맞물리게 잡고, 그 행의 why에서 시기 이름을 불러 왜 그때인지 말한다.':'';
 const plan='actionPlan은 시기별 실천 3~4행이다. period는 '+periodExamples(asOf)+'처럼 짧게 쓰고,'+(asOf?' 이미 지났거나 거의 끝난 시기는 쓰지 않으며,':'')+' 연도는 consultation과 CALCULATED_DATA에 있는 해만 쓰며 날짜를 만들지 않는다. action은 바로 따라 할 수 있는 행동 한 문장, why는 그 행동이 도움이 되는 이유를 이 상담의 근거와 이어 한 문장으로 쓴다.'+timed;
 const common=' 모든 칸은 본문과 같은 말투로 짧게 쓰고, 본문 문장을 그대로 옮기지 않으며, 면책·유보 문장을 쓰지 않는다.';
 if(cardsOnly(domains))return `practice는 이 상담을 마무리하는 실천표 데이터다. 화면에 표로 그린다. practice에는 actionPlan만 쓴다. ${plan} why에는 그 행동과 이어지는 카드 이름을 넣는다.${common}`;
 return `practice는 이 상담 전체를 마무리하는 실천 계획 데이터다. 화면에 막대그래프와 표로 그린다. strengths는 타고난 강점 2~3개다. label은 열 자 안팎의 짧은 이름, score는 그 강점이 얼마나 두드러지는지 0~100 정수, note는 그 강점의 실제 근거(계산 근거의 이름과 쉬운 뜻)를 한 문장으로 쓴다. improvements는 보완하면 좋은 점 2~3개다. 본문에서 짚은 단점·과한 지점과 같은 것을 고르고, score는 지금 그 힘을 얼마나 쓰고 있는지 0~100 정수(낮을수록 보완할 여지가 크다), help는 '이렇게 하면 도움이 된다'에 해당하는 구체적인 행동 한 문장이다. ${plan}${common}`;
}

/** A cell without its disclaimer sentences; empty when the cell was nothing but a disclaimer. */
function cleanCell(value:string):{text:string;removed:number}{
 const parts=splitSentences(value);
 const kept=parts.filter((part:{text:string})=>!classifyHedgeSentence(part.text));
 return {text:kept.map((part:{text:string})=>part.text.trim()).filter(Boolean).join(' ').trim(),removed:parts.length-kept.length};
}
export type PracticeCorrection={removed:number;dropped:number;dated?:number;timed?:boolean};
const WITHIN_QUARTER=/(?:석|세|3)\s*(?:달|개월)\s*(?:안|이내|동안|내)(?![가-힣])/u;
/**
 * 2.1g: a period cell on the consultation date. '올해 하반기' written in December becomes '내년 상반기', '석 달 안' names the
 * month it ends on, and two rows never share one period. Only the consultation's own date is used.
 */
function datedPeriods<T extends {period:string}>(rows:T[],asOf:string):{rows:T[];moved:number}{
 const used=new Set<string>();let moved=0;
 return {rows:rows.map(row=>{
  let period=alignHalfYears(row.period,asOf).text;
  if(WITHIN_QUARTER.test(period)&&!/\d{4}년/u.test(period))period=period.replace(WITHIN_QUARTER,text=>`${text}(${monthsAfter(asOf,3)}까지)`);
  else if(/^다음\s*달$/u.test(period)&&asOf.slice(5,7)==='12')period=`${period}(${monthsAfter(asOf,1)})`;
  if(used.has(period)&&/상반기$/u.test(period))period=period.replace(/상반기$/u,'하반기');
  used.add(period);
  if(period===row.period)return row;
  moved++;return {...row,period};
 }),moved};
}
/** When no row reads the engine's timing, the row that reaches furthest ahead says which calculated period it meets. */
function timedRows<T extends {period:string;why:string}>(rows:T[],facts:TimingFact[],register:Register):{rows:T[];timed:boolean}{
 if(!rows.length||!facts.length||rows.some(row=>facts.some(fact=>fact.mentioned(`${row.period} ${row.why}`))))return {rows,timed:false};
 const next=facts.find(fact=>fact.scope==='nextYear'),year=facts.find(fact=>fact.scope==='year'),major=facts.find(fact=>fact.scope==='major');
 const ahead=rows.findLastIndex(row=>/내년|다음\s*해/u.test(row.period)||Boolean(next&&row.period.includes(next.period)));
 const fact=ahead>=0&&next?next:major||year||next;
 if(!fact)return {rows,timed:false};
 const at=ahead>=0?ahead:rows.length-1,name=fact.system==='saju'&&fact.scope!=='major'?`${fact.period} ${fact.name}`:fact.name;
 const line=`${name}의 흐름과 맞물리는 ${say(register,'때야','때예요','때입니다')}.`;
 return {rows:rows.map((row,index)=>index===at?{...row,why:row.why?`${row.why.replace(/([^.!?])$/u,'$1.')} ${line}`:line}:row),timed:true};
}
export type PracticeTiming={asOf?:string;facts?:TimingFact[];register?:Register};
/** Normalizes and scrubs the stored practice data. Returns the data to store, or null when nothing drawable is left. */
export function correctPracticePlan(value:unknown,{asOf,facts=[],register='banmal'}:PracticeTiming={}):{data:ActionPlanData|null}&PracticeCorrection{
 const plan=normalizeActionPlan(value);
 let removed=0,dropped=0;
 const cell=(text:string)=>{const out=cleanCell(text);removed+=out.removed;return out.text;};
 const strengths=plan.strengths.flatMap(bar=>{const label=cell(bar.label),note=bar.note?cell(bar.note):'';if(!label){dropped++;return [];}return [note?{label,score:bar.score,note}:{label,score:bar.score}];});
 const improvements=plan.improvements.flatMap(bar=>{const label=cell(bar.label),help=bar.help?cell(bar.help):'';if(!label){dropped++;return [];}return [help?{label,score:bar.score,help}:{label,score:bar.score}];});
 const actionPlan=plan.actionPlan.flatMap(item=>{const period=cell(item.period),action=cell(item.action),why=item.why?cell(item.why):'';if(!period||!action){dropped++;return [];}return [{period,action,why}];});
 const dated=/^\d{4}-\d{2}/.test(asOf||'')?datedPeriods(actionPlan,asOf!):{rows:actionPlan,moved:0};
 const timed=timedRows(dated.rows,facts,register);
 const data={actionPlan:timed.rows,strengths,improvements};
 return {data:hasActionPlanContent(data)?data:null,removed,dropped,...(dated.moved?{dated:dated.moved}:{}),...(timed.timed?{timed:true}:{})};
}
/** Generation-time step of correctChapterProse: only the marked chapter keeps a `practice`, always normalized. */
export function correctChapterPractice(body:ChapterBody,chapter:ChapterSpec,timing:PracticeTiming={}):{body:ChapterBody}&PracticeCorrection{
 if(!('practice' in body))return {body,removed:0,dropped:0};
 const {practice,...rest}=body as ChapterBody&{practice?:unknown};
 if(!chapter.practiceVersion)return {body:rest as ChapterBody,removed:0,dropped:1};
 const {data,...counts}=correctPracticePlan(practice,timing);
 return {body:data?{...rest,practice:data} as ChapterBody:rest as ChapterBody,...counts};
}
