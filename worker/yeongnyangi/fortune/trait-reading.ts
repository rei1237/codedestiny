import {
 crossTraitProfileV2,sajuTraitProfileV2,sukuyoTraitProfileV2,tarotTraitProfileV2,vedicTraitProfileV2,westernTraitProfileV2,ziweiTraitProfileV2,
} from '../../lib/trait-profile/index.js';
import {assignTraitFacts,findTraitInText,leadFacts,traitChapterParagraphs,traitProfilePromptLines,traitSpeech} from '../../lib/trait-profile/frame.js';
import {traitProfileV2On} from '../../lib/engine-rollout.js';
import {natalMansionFromSukuyo} from '../../lib/natal-mansion.js';
import {toNatalReadingChart} from '../../lib/astro-basic-deep-report.js';
import {RECOGNITION_VOICE} from '../../lib/consultation-chart-reading.js';
import {counselSentences,helpKind,isActionSentence,isWeaknessSentence} from '../../../lib/consultation/weakness-help.mjs';
import {SAJU_TERMS_RULE,SAJU_TERMS_VERSION} from '../../../lib/saju/plain-terms.mjs';
import type {ChapterBody,ChapterSpec,MasterAnalysis,Theme} from './book-contracts';
import type {DomainContext,DomainId} from './shared/contracts';
import {natureOverview} from './ask/question-editorial';
import {savedTarotConsultation} from './tarot/consultation-prompt';
import {chapterProse} from './speech-register';

/**
 * 2026-12-17 타고난 성향 먼저(docs/handoff/innate-temperament-first-2026-12-17.md 2-2).
 * A new Korean 영냥이 order pins the trait profile v2 of its own system — or, for a fusion, what its systems agree on —
 * once, while the order is prepared. Every line the prompt will carry and every sentence the server may add is stored
 * as text in snapshot.analysis.traitReading, so a later change of the trait copy never moves a started order.
 * An order without it keeps natalProfile, its voice and its prompt byte for byte.
 * Nothing here rejects a chapter: a trait the model left out is added from the stored text, and a failure adds nothing.
 */
export const TRAIT_READING_VERSION='trait-reading-20261217';
export const TRAIT_RECOGNITION_VERSION='trait-recognition-20261217';
/** 2-6d (2026-12-18): a tarot-only order pinned with this value is told not to call a card the buyer's temperament.
 * The live tarot run said "너의 성실한 성향" and "너는 … 안정감을 얻거든". Orders without it keep their recognition text byte for byte. */
export const TAROT_STANCE_VERSION='tarot-stance-20261218';
/** TRAIT_PROFILE_V2 (engine-rollout.js) ids of this service: one per product, and one for the free readings. */
export const traitProductId=(productId:string)=>`yeongnyangi-${productId.replaceAll('_','-')}`;
export const TRAIT_FREE_ID='yeongnyangi-free';

type Topic='love'|'work'|'money'|'people'|'mind'|'decision';
type Speech='hae'|'haeyo';
type Profile=any;
type Fact={key:string;system?:string;evidence:string;scene:string[];misread:string[];need:string[];strength:string[];weakness:string[];help:string[]};
export interface TraitRow {
 role:'lead'|'fact'|'topic'|'none';
 /** Prompt lines of this chapter, and the shorter copy used when the request is near its input limit. */
 lines:string[];compact:string[];
 /** Already in 영냥이's speech. Added only when the written chapter does not show the trait. */
 say:string;
 help:string;
 facts:Fact[];
}
export interface TraitReading {
 version:string;kbVersion?:string;systems:string[];speech:Speech;
 /** TAROT_STANCE_VERSION on tarot-only orders prepared from 2-6d on. */
 stance?:string;
 /** SAJU_TERMS_VERSION on orders with a saju chart prepared from 2027-01-01 on. */
 terms?:string;
 /** Tarot spreads are drawn after the order exists; the draw fills the rest in. */
 pending?:boolean;topic:Topic;
 /** The trait that decides the buyer's own question. */
 question?:{lines:string[];say:string;fact:Fact};
 rows:Record<string,TraitRow>;
 /** For follow-up questions: the leading trait, then one line per life area. */
 head:string[];topics:Partial<Record<Topic,string>>;
}
const SYSTEM_KO:Record<string,string>={saju:'사주',ziwei:'자미두수',western:'서양 점성술',vedic:'베다점',sukuyo:'숙요',tarot:'타로'};
const PROFILE_SYSTEM:Record<DomainId,string>={saju:'saju',ziwei:'ziwei',astrology:'western',vedic:'vedic',sukuyo:'sukuyo',tarot:'tarot'};

const values=(context:DomainContext|undefined)=>Object.fromEntries((context?.facts||[]).map(fact=>[fact.label,fact.value])) as Record<string,any>;
/** The same drawn cards the chapter prompt reads, in spread order. */
function drawnCards(context:DomainContext|undefined){
 if(!context)return [];
 const saved=savedTarotConsultation(context) as any,facts=values(context);
 const cards:any[]=Array.isArray(saved?.cards)?saved.cards:Array.isArray(facts.cards)?facts.cards:[];
 return cards.map(card=>({code:String(card.cardId||card.code||''),orientation:String(card.orientation||''),key:String(card.positionKey||card.position||''),position:String(card.positionLabel||card.positionKey||card.position||'')}));
}
const westernSource=(facts:Record<string,any>)=>toNatalReadingChart({planets:facts.planets,houseCusps:facts.houseCusps,ascendant:facts.ascendant,midheaven:facts.midheaven},true);
/** 숙요 원고는 월숙표로 센 숙에 맞춰 썼다. 저장된 본명숙이 월숙표로 정한 값일 때만 붙고, 아니면 저장된 본명숙의 핵심어만 쓴다. */
const sukuyoProfile=(facts:Record<string,any>)=>{const mansion=natalMansionFromSukuyo(facts.personA);return mansion?sukuyoTraitProfileV2(mansion):null;};
/** One system's profile from its stored calculation. Null when the chart cannot carry one. */
export function domainTraitProfile(domain:DomainId,context:DomainContext|undefined):Profile|null{
 if(!context)return null;
 try{
  const facts=values(context);
  if(domain==='saju')return sajuTraitProfileV2({pillars:facts.pillars,timeUnknown:!facts.pillars?.hour});
  if(domain==='ziwei')return ziweiTraitProfileV2({palaces:facts.palaces,bodyPalace:facts.bodyPalace,lifePalace:facts.lifePalace,fourTransformations:facts.fourTransformations,uncertainty:facts.uncertainty});
  if(domain==='astrology')return westernTraitProfileV2({chart:westernSource(facts)});
  if(domain==='vedic')return vedicTraitProfileV2({planets:facts.planets,lagna:facts.lagna,houses:facts.houses,yogas:facts.yogas,calculationMeta:facts.calculationMeta});
  if(domain==='tarot')return tarotTraitProfileV2({cards:drawnCards(context)});
  return sukuyoProfile(facts);
 }catch{return null;}
}
/** 숙요 without trait copy: the stored mansion's own words, as the order has always quoted them. */
function mansionLines(context:DomainContext|undefined):string[]{
 const person=values(context).personA,words=(value:unknown)=>Array.isArray(value)?value.map(String).filter(Boolean).join(', '):'';
 const name=String(person?.nameKo||person?.name||'');
 if(!name||!words(person?.keywords))return [];
 return [`- 본명숙 ${name}${person.nameHan?`(${person.nameHan})`:''}: ${[['중심 낱말',person.keywords],['힘이 되는 점',person.strengths],['지나칠 때',person.shadows]].map(([label,value])=>words(value)?`${label} ${words(value)}`:'').filter(Boolean).join(' / ')}`];
}

const CHAPTER_TOPIC:Record<string,Topic>={
 work:'work',learning:'work',strength:'work','career-growth':'work',money:'money',income:'money',spending:'money',
 relationships:'love',partnership:'love',family:'people',cooperation:'people',support:'people',conversation:'people',
 health:'mind',emotion:'mind',recovery:'mind',triggers:'mind',environment:'mind',
 current:'decision',decade:'decision',transition:'decision',roadmap:'decision',choices:'decision',tradeoffs:'decision',limits:'decision',scenarios:'decision',signals:'decision',review:'decision',
};
const THEME_TOPIC:Record<Theme,Topic>={self:'mind',career:'work',wealth:'money',love:'love',relations:'people',timing:'decision',action:'decision',cross:'decision'} as Record<Theme,Topic>;
const QUESTION_TOPIC:Record<string,Topic>={self:'mind',healing:'mind',health:'mind',love:'love',reunion:'love',marriage:'love',compatibility:'love',career:'work',job_change:'work',study:'work',work:'work',
 business:'money',money:'money',relationships:'people',family:'people',relationship:'people'};
const questionTopic=(analysis:any):Topic=>QUESTION_TOPIC[analysis?.consultation?.questionDecision?.category]||QUESTION_TOPIC[analysis?.topicId]||'decision';
const keyOf=(chapter:Pick<ChapterSpec,'id'|'key'>)=>String(chapter.key||chapter.id).replace(/^life-/u,'');
/** The closing chapter only orders what earlier chapters decided; it repeats no trait. */
const closing=(chapter:ChapterSpec)=>keyOf(chapter)==='priorities'||chapter.layoutRole==='synthesis';
const chapterTopic=(chapter:ChapterSpec,asked:Topic):Topic=>keyOf(chapter)==='answer'?asked:CHAPTER_TOPIC[keyOf(chapter)]||THEME_TOPIC[chapter.theme]||'decision';

/** 원고의 근거 표기에서 내부 판정 이름만 손님이 읽는 이름으로 바꾼다. */
export const plainEvidence=(text:string)=>text.replace('승인 판정 ','격국 ');
const tagged=(fact:any,system:string)=>({...fact,evidence:`${SYSTEM_KO[fact.system||system]||''} · ${plainEvidence(fact.evidence)}`});
const stored=(fact:any,system:string):Fact=>({key:fact.key,system:fact.system||system,evidence:fact.evidence,scene:fact.scene,misread:fact.misread,need:fact.need,strength:fact.strength,weakness:fact.weakness,help:fact.help});
/** The shared renderer speaks of an inborn character; the cards only show the stance taken now. */
const stance=(lines:string[])=>lines.map(line=>line.replace('[타고난 성향 근거]','[카드가 비추는 지금의 태도]').replace(/^- 대표 성향:/u,'- 지금 가장 앞선 태도:').replace(/나오는 성향:/u,'나오는 태도:'));
const render=(profile:Profile,facts:any[],topicLine:any=null)=>{
 const lines=traitProfilePromptLines({...profile,headline:profile.headline},{facts:facts.map(fact=>tagged(fact,profile.system)),topicLine,rule:false});
 return facts.length&&facts.every(fact=>(fact.system||profile.system)==='tarot')?stance(lines):lines;
};
const short=(profile:Profile,facts:any[],topicLine:any=null):string[]=>[
 ...facts.map(fact=>`- ${fact.label}(${tagged(fact,profile.system).evidence}): ${[fact.scene[0],fact.strength[0],fact.weakness[0],fact.help[0]].join(' ')}`),
 ...(topicLine?[`- 이 주제에서 중요하게 여기는 것: ${topicLine.line} ${topicLine.help||''}`.trim()]:[])];

// 원고는 "…해요"체 설명문이다. 본문에 그대로 들어갈 때는 영냥이가 손님을 보며 꺼내는 한마디로 연다. 한 상담에서 같은 말로 두 번 열지 않는다.
const OPEN:Record<'birth'|'draw',Record<'lead'|'later'|'question',[string,string][]>>={
 birth:{
  lead:[['네 얘기부터 할게.','손님 얘기부터 할게요.']],
  later:[['여기서 네 버릇 하나가 또 보여.','여기서 손님의 버릇 하나가 또 보여요.'],['이 대목에선 네 다른 얼굴이 나와.','이 대목에선 손님의 다른 얼굴이 나와요.'],['내 눈에는 이런 모습도 보여.','제 눈에는 이런 모습도 보여요.'],
   ['네가 무심코 하는 일을 하나 짚어 줄게.','손님이 무심코 하는 일을 하나 짚어 줄게요.'],['이건 네가 잘 말하지 않는 부분이야.','이건 손님이 잘 말하지 않는 부분이에요.'],['네 판을 다시 보면 이런 결도 있어.','손님의 판을 다시 보면 이런 결도 있어요.']],
  question:[['이 질문 앞에서도 네 방식이 그대로 나와.','이 질문 앞에서도 손님의 방식이 그대로 나와요.']],
 },
 draw:{
  lead:[['카드가 지금의 네 모습부터 보여 줘.','카드가 지금의 손님 모습부터 보여 줘요.']],
  later:[['카드에 네 지금 태도가 하나 더 보여.','카드에 손님의 지금 태도가 하나 더 보여요.'],['이 자리에선 이런 마음도 비쳐.','이 자리에선 이런 마음도 비쳐요.'],['카드를 다시 보면 이런 결도 있어.','카드를 다시 보면 이런 결도 있어요.']],
  question:[['지금의 그 태도가 이 질문에도 그대로 닿아 있어.','지금의 그 태도가 이 질문에도 그대로 닿아 있어요.']],
 },
};
export const traitOpener=(scope:'birth'|'draw',kind:'lead'|'later'|'question',at:number,speech:Speech)=>{const rows=OPEN[scope][kind];return rows[at%rows.length][speech==='hae'?0:1];};

type Input={analysis:MasterAnalysis;manifest:ChapterSpec[];systems:DomainId[];speech:Speech};
const empty=({analysis,systems,speech}:Pick<Input,'analysis'|'systems'|'speech'>):TraitReading=>({version:TRAIT_READING_VERSION,systems:[...systems],speech,topic:questionTopic(analysis),rows:{},head:[],topics:{}});
/** Placeholder of a spread whose cards are drawn later. */
export const pendingTraitReading=(input:Pick<Input,'analysis'|'systems'|'speech'>):TraitReading=>({...empty(input),pending:true});
/** Pins the stance rule on a new tarot-only order (prepare time). The card draw carries it over from the pending reading. */
export const withTarotStance=(reading:TraitReading):TraitReading=>reading.systems.length&&reading.systems.every(system=>system==='tarot')?{...reading,stance:TAROT_STANCE_VERSION}:reading;
const TAROT_STANCE_RULE='카드가 비추는 것을 "성향"·"기질"·"성격"이라고 부르지 않는다. "너는 원래 ~한 사람이야", "너의 성실한 성향", "~할 때 비로소 안정감을 얻거든"처럼 늘 그런 사람으로 정하는 문장 대신 "지금 너는 ~하려는 쪽으로 마음이 기울어 있어", "이 카드는 지금 ~하는 태도를 비춰"처럼 지금 이 시기의 태도로 말한다. 일·돈·관계 같은 생활 장에서도 같다.';

/**
 * Trait facts per chapter. The opening chapter takes the leading trait, each later chapter a different fact of its subject,
 * and a chapter that reads one system of a fusion takes only that system's facts. Null when no system carries a profile.
 */
export function buildTraitReading(input:Input):TraitReading|null{
 const {analysis,manifest,systems,speech}=input,contexts=analysis.contexts;
 const profiles=new Map<DomainId,Profile>();
 for(const system of systems){const profile=domainTraitProfile(system,contexts[system]);if(profile)profiles.set(system,profile);}
 const own=[...profiles.values()];
 const main=own.length>1?crossTraitProfileV2(own):own[0];
 const mansion=systems.includes('sukuyo')&&!profiles.has('sukuyo')?mansionLines(contexts.sukuyo):[];
 if(!main&&!mansion.length)return null;
 const reading:TraitReading={...empty(input),...(systems.includes('saju')?{terms:SAJU_TERMS_VERSION}:{})},asked=reading.topic,used=new Set<string>(),connectives=new Set<string>();
 const scope=main?.system==='tarot'?'draw':'birth';
 const plan=new Map<string,{profile:Profile;row:any}>();
 const single=(chapter:ChapterSpec)=>systems.length>1&&chapter.systems?.length===1?chapter.systems[0]:undefined;
 const open=manifest.filter(chapter=>!closing(chapter));
 const note=(facts:any[],system:string)=>facts.forEach(fact=>used.add(String(fact.key).includes(':')&&fact.system?fact.key:`${system}:${fact.key}`));
 if(main){
  const shared=open.filter(chapter=>!single(chapter));
  for(const row of assignTraitFacts(main,shared.map(chapter=>({id:chapter.id,topic:chapterTopic(chapter,asked)})))){plan.set(row.id,{profile:main,row});note(row.facts,main.system);}
 }
 for(const [system,profile] of systems.length>1?profiles:[]){
  const rows=open.filter(chapter=>single(chapter)===system);
  if(!rows.length)continue;
  const fresh=profile.facts.filter((fact:any)=>!used.has(`${profile.system}:${fact.key}`));
  if(!fresh.length)continue;
  const rest={...profile,headline:fresh[0],facts:fresh,tensions:profile.tensions.filter((row:any)=>fresh.some((fact:any)=>fact.key===row.a)&&fresh.some((fact:any)=>fact.key===row.b))};
  for(const row of assignTraitFacts(rest,rows.map(chapter=>({id:chapter.id,topic:chapterTopic(chapter,asked)}))))plan.set(row.id,{profile:rest,row});
 }
 let later=0;
 const opening=manifest[0]?.id;
 for(const chapter of open){
  const hit=plan.get(chapter.id),only=single(chapter);
  const extra=mansion.length&&(chapter.id===opening||only==='sukuyo'||!only&&systems.length===1&&['love','people'].includes(chapterTopic(chapter,asked)))?mansion:[];
  if(!hit||hit.row.role==='none'){
   if(extra.length)reading.rows[chapter.id]={role:'fact',lines:extra,compact:extra,say:'',help:'',facts:[]};
   continue;
  }
  const {profile,row}=hit,lead=chapter.id===opening&&row.role==='lead';
  const facts=row.facts as any[],draw=facts.length?facts.every(fact=>(fact.system||profile.system)==='tarot'):profile.system==='tarot';
  const text=traitChapterParagraphs(profile,lead?{...row,role:'fact',facts:facts.slice(0,1)}:row.role==='lead'?{...row,role:'fact',facts:facts.slice(0,1)}:row,{speech,used:connectives}).join(' ');
  const agreed=lead&&profile.system==='cross'&&profile.opening?.length?`- 여러 체계가 함께 가리키는 것: ${profile.opening.join(' ')}`:'';
  const second=facts[1]||facts[0];
  reading.rows[chapter.id]={role:row.role,
   lines:[...render(profile,facts,row.topicLine),...(agreed?[agreed]:[]),...extra],compact:[...short(profile,facts,row.topicLine),...extra],
   say:text?`${traitOpener(draw?'draw':'birth',lead?'lead':'later',lead?0:later++,speech)} ${text}`:'',
   help:traitSpeech(row.topicLine?.help||second?.help?.[0]||'',speech),facts:facts.map(fact=>stored(fact,profile.system))};
 }
 if(main){
  const lead=leadFacts(main) as any[],head=lead[0];
  reading.kbVersion=main.kbVersion;
  reading.head=short(main,lead);
  for(const topic of ['love','work','money','people','mind','decision'] as Topic[]){
   const line=head.topics[topic]||main.facts.find((fact:any)=>fact.topics[topic])?.topics[topic];
   if(line)reading.topics[topic]=[line.line,line.help].filter(Boolean).join(' ');
  }
  // The question is tied to the leading trait itself, or to the first trait whose subject it is.
  const line=head.topics[asked]?{...head.topics[asked],fact:head}:(()=>{const fact=main.facts.find((item:any)=>item.topics[asked]);return fact?{...fact.topics[asked],fact}:{line:head.scene[0],help:head.help[0],fact:head};})();
  const drawn=(line.fact.system||main.system)==='tarot';
  reading.question={lines:[`- ${line.fact.label}(${tagged(line.fact,main.system).evidence}): ${[line.line,line.help].filter(Boolean).join(' ')}`],
   say:`${traitOpener(drawn?'draw':scope,'question',0,speech)} ${[line.line,line.help].filter(Boolean).map((text:string)=>traitSpeech(text,speech)).join(' ')}`,
   fact:{...stored(line.fact,main.system),scene:[line.line,...line.fact.scene]}};
 }else reading.head=[...mansion];
 return reading;
}

/** Switch, language and speaker decide it. The chat personas, 도깨비·호라리 modes and other languages keep the earlier reading. */
export function traitReadingApplies(env:unknown,{productId,locale,persona,mode}:{productId:string;locale?:string;persona?:string;mode?:unknown}):boolean{
 return (locale||'ko')==='ko'&&!persona&&!mode&&traitProfileV2On(env,traitProductId(productId));
}
export const traitReadingOf=(analysis:any):TraitReading|undefined=>analysis?.traitReading?.version===TRAIT_READING_VERSION?analysis.traitReading:undefined;

/**
 * The stored profile replaces the general "how to find a temperament" instructions of the nature section, which asked for a
 * check question and conditions. New preparation only; every other word of the plan stays.
 */
export function withTraitInstructions(manifest:ChapterSpec[],systems:DomainId[]):ChapterSpec[]{
 const guide=(domain:DomainId)=>domain==='tarot'
  ?'이 소절은 카드가 비추는 지금의 태도를 말한다. innateTraits의 태도로 손님을 먼저 알아본 뒤 질문과 잇는다. 타고난 성격이라고 말하지 않는다.'
  :'이 소절은 타고난 성향 총론이다. innateTraits의 성향으로 손님을 먼저 알아보고, 제공된 실제 계산 근거로 그 성향을 넓힌다.';
 const rules=systems.flatMap(domain=>{const old=natureOverview(domain);return [old,...old.split('\n')].filter(text=>text.length>20).map(text=>[text,guide(domain)] as const);});
 const edit=(text:string|undefined)=>{
  if(!text)return text;
  let out=text;
  for(const [from,to] of rules)if(out.includes(from)){const first=!out.includes(to);out=out.split(from).join(first?to:'').replace(/ {2,}/gu,' ');}
  return out.replace('질문에 대한 조건부 답부터 제시한다.','질문에 대한 답부터 제시한다.').replace(/(^|\s)조건부 답부터 제시한다\./u,'$1질문에 대한 답부터 제시한다.').trim();
 };
 return manifest.map(chapter=>({...chapter,...(chapter.focus?{focus:edit(chapter.focus)}:{}),
  ...(chapter.sections?{sections:chapter.sections.map(section=>section.instruction?{...section,instruction:edit(section.instruction)}:section)}:{})} as ChapterSpec));
}

const STEPS='장면 → 남들이 잘못 보는 점 → 그때 지키려던 속마음 → 장점 → 약점과 도움이 되는 행동';
/** domainRules.recognition of a trait order. It names the job; answer-voice-v6 in the system text holds the order of the opening. */
export function traitRecognition(reading:TraitReading,placement:'opening'|'detail'|'followup'){
 const draw=reading.systems.every(system=>system==='tarot'),word=draw?'태도':'성향';
 return {version:TRAIT_RECOGNITION_VERSION,placement,contract:[
  `innateTraits는 ${draw?'뽑힌 카드에서 나온 손님의 지금 태도':'실제 계산에서 나온 손님의 타고난 성향이'}다. 뜻은 그대로 지키고, 문장은 영냥이가 손님을 마주 보고 하는 말로 새로 쓴다. 원문을 베끼지 않는다.`,
  `${word}은 현재형으로 분명히 말한다. "만약 ~했다면", "~했을 수 있어", "~일지도 몰라"로 흐리지 않는다. 지나간 사건·가족사·직업·연애 상태는 손님이 말한 것만 쓴다.`,
  '약점을 말하면 바로 뒤에 언제 무엇을 할지 행동으로 잇는다. "이렇게 하면 도움이 돼" 같은 이음말은 이 상담 전체에서 되풀이하지 않는다.',
  '근거는 괄호 속 체계 이름 그대로 부른다. 한 체계의 근거를 다른 체계의 이름으로 말하지 않는다. 전문 용어는 한 번만 쓰고 곧바로 쉬운 뜻을 붙인다.',
  `이름만 바꾸면 누구에게나 맞는 말, 상처나 고생을 미리 있다고 보는 말은 쓰지 않는다. 한 번 말한 ${word}은 다시 설명하지 않고 새 주제에서 달라지는 모습만 말한다.`,
  ...(placement==='opening'&&reading.terms===SAJU_TERMS_VERSION?[SAJU_TERMS_RULE]:[]),
  ...(reading.systems.length>1?['여러 체계가 함께 가리킨다는 말은 첫 장에서 한 번만 한다. 흔치 않은 일치라거나 특별한 운명이라고 부풀리지 않는다.']:[]),
  ...(!draw&&reading.systems.includes('tarot')?['타로 근거는 지금 취하고 있는 태도다. 타고난 성향이라고 말하지 않는다.']:[]),
  ...(draw?['카드로 타고난 성격을 말하지 않는다.',...(reading.stance===TAROT_STANCE_VERSION?[TAROT_STANCE_RULE]:[])]:[]),
  'innateTraits는 sources에 넣지 않는다. 그 바탕이 된 실제 근거의 ID를 넣는다.',
  ...(reading.head.length?[]:['이 상담에는 innateTraits가 없다. 제공된 실제 근거만으로 손님을 알아본다.']),
 ].join('\n'),delivery:placement==='opening'
  ? `summary 첫 문장과 본문 첫 문단에서 innateTraits의 첫 줄로 손님을 알아본다. 본문 첫 소절은 ${STEPS} → 이번 질문의 답을 소제목 없이 한 흐름으로 잇는다. questionAnswers는 알아보는 말 한 문장 뒤에 바로 답하고, reason에는 그 ${word} 때문에 이 질문에서 무엇이 걸리고 무엇이 힘이 되는지 쓴다.`
  : placement==='followup'
   ? `새 질문에 걸리는 ${word} 하나만 골라 한 문장으로 알아주고 바로 답한다. 앞 답에서 쓴 장면은 되풀이하지 않는다. clarification·correction·support에서는 확인과 해결을 먼저 한다.`
   : `innateTraits에 배정된 ${word}을 이 장의 주제에서 한두 문장으로 알아본 뒤 바로 장의 판단으로 넘어간다. 배정이 없으면 ${word} 소개 없이 바로 장의 판단을 말한다.`};
}
/** domainRules.innateTraits. level 0 carries every line, 1 the short copy, 2 only the name of the leading trait. */
export function traitPrompt(reading:TraitReading,chapter:Pick<ChapterSpec,'id'|'ordinal'>,{level=0,asked=false,pair=false}:{level?:0|1|2;asked?:boolean;pair?:boolean}={}){
 const row=reading.rows[chapter.id];
 if(level===2)return reading.head.length?{lines:reading.head.slice(0,1).map(line=>line.split(':')[0])}:undefined;
 const lines=row?(level?row.compact:row.lines):[];
 const known=!row||row.role!=='lead'||chapter.ordinal>0?reading.head.slice(0,1).map(line=>line.split(':')[0].replace(/^- /u,'')):[];
 if(!lines.length&&!known.length&&!(asked&&reading.question))return undefined;
 return {...(lines.length?{lines}:{}),
  ...(chapter.ordinal>0&&known.length?{alreadyToldInFirstChapter:known}:{}),
  ...(asked&&reading.question?{forThisQuestion:reading.question.lines}:{}),
  ...(pair?{whose:'질문한 손님 한 사람의 것이다. 상대의 성격으로 옮기지 않는다.'}:{})};
}

// ── After the model ─────────────────────────────────────────────────────
type FinishInput={chapter:ChapterSpec;analysis:any;previous?:Partial<ChapterBody>[]};
const letters=(text:string)=>text.replace(/[^\p{L}\p{N}]/gu,'');
const sentences=(text:string)=>counselSentences(text).map((part:{text:string})=>part.text.trim()).filter(Boolean) as string[];
/** The same sentence is never said twice in one consultation, whichever of the two wrote it first. */
const unsaid=(text:string,spoken:string)=>sentences(text).filter(sentence=>!spoken.includes(letters(sentence)));
const touches=(fact:Fact,text:string)=>findTraitInText(fact,text).steps.length>0;
const LEAD_ONLY=/^(?:[가-힣]{1,4}\s){0,4}이렇게 하면 (?:조금 )?도움이 (?:돼|돼요|됩니다|된다)[.!]$/u;
/** "이럴 때는 이렇게 하면 도움이 돼." says nothing by itself. A trait order keeps the action that follows it and drops the line. */
function withoutEmptyLeads(body:ChapterBody):{body:ChapterBody;removed:number}{
 if(!Array.isArray(body.blocks))return {body,removed:0};
 let removed=0;
 const blocks=body.blocks.map(block=>!Array.isArray(block?.paragraphs)?block:{...block,paragraphs:block.paragraphs.map(text=>{
  if(typeof text!=='string')return text;
  const rows=counselSentences(text) as {text:string;sep:string}[];
  const kept=rows.filter((row,index)=>index===rows.length-1||!LEAD_ONLY.test(row.text.trim()));
  if(kept.length===rows.length)return text;
  removed+=rows.length-kept.length;
  return kept.map(row=>row.text+row.sep).join('').trim();
 })});
 return {body:removed?{...body,blocks}:body,removed};
}
/**
 * Adds what the model left out: the chapter's own trait, the help after a weakness, and — in the chapter that answers —
 * the sentence that ties the trait to the question. Runs after every check and prune, and any failure returns the chapter
 * as it was: a paid result never waits for a trait.
 */
export function supplementTraitReading(source:ChapterBody,input:FinishInput):{body:ChapterBody;added:string[]}{
 const reading=traitReadingOf(input.analysis);
 if(!reading||reading.pending)return {body:source,added:[]};
 try{
  const added:string[]=[],leads=withoutEmptyLeads(source);
  let body=leads.body;
  if(leads.removed)added.push(`empty-leads:${leads.removed}`);
  const row=reading.rows[input.chapter.id];
  const earlier=(input.previous||[]).flatMap(chapter=>chapterProse(chapter)).join(' ');
  const spoken=()=>letters(`${earlier} ${chapterProse(body).join(' ')}`);
  const blocks=()=>Array.isArray(body.blocks)?body.blocks:[];
  const place=(text:string,first:boolean)=>{
   const list=blocks();
   if(!list.length){body={...body,analysis:first?[text,...(body.analysis||[])]:[...(body.analysis||[]),text]};return;}
   const at=first?0:Math.max(0,list.findIndex(block=>!['evidence','action'].includes(String(block.id||''))));
   body={...body,blocks:list.map((block,index)=>index!==at?block:{...block,paragraphs:first?[text,...(block.paragraphs||[])]:[...(block.paragraphs||[]),text]})};
  };
  const prose=chapterProse(body).join('\n');
  if(row?.say){
   const shown=row.role==='topic'||!row.facts.length?false:row.role==='lead'&&input.chapter.ordinal===0?findTraitInText(row.facts[0],prose).present:row.facts.some(fact=>findTraitInText(fact,prose).steps.length>1);
   const told=row.role==='topic'&&sentences(row.say).slice(1).some(sentence=>touches({...(reading.question?.fact as Fact),scene:[sentence],need:[],misread:[],strength:[],weakness:[],help:[]},prose));
   const text=shown||told?[]:unsaid(row.say,spoken());
   if(text.length>1){place(text.join(' '),input.chapter.ordinal===0);added.push(row.role);}
  }
  const answers=body.questionAnswers;
  if(reading.question&&Array.isArray(answers)&&answers.length&&!answers.some(answer=>answer&&touches(reading.question!.fact,[answer.answer,answer.reason,answer.action].filter(Boolean).join('\n')))){
   const text=unsaid(reading.question.say,letters(answers.flatMap(answer=>[answer?.answer,answer?.reason]).join(' ')));
   if(text.length>1){
    body={...body,questionAnswers:answers.map((answer,index)=>index?answer:{...answer,reason:[String(answer.reason||'').trim(),text.join(' ')].filter(Boolean).join(' ')})};
    added.push('question');
   }
  }
  if(row?.help){
   const cells=blocks().flatMap(block=>(block.paragraphs||[]).flatMap(text=>typeof text==='string'?sentences(text):[]));
   const weak=cells.findIndex(text=>isWeaknessSentence(text));
   if(weak>=0&&!cells.slice(weak).some(text=>isActionSentence(text)||helpKind(text)==='help')){
    const text=unsaid(row.help,spoken());
    if(text.length){place(text.join(' '),false);added.push('help');}
   }
  }
  return {body,added};
 }catch{return {body:source,added:[]};}
}
export {RECOGNITION_VOICE as TRAIT_ANSWER_VOICE};
