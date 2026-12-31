import type {ChapterBody,ChapterSpec} from './book-contracts';
import {yearGanji} from './consultation';
import {hasOutOfTierTerm} from './reading-quality';
import {sexagenaryYearOfDate} from './saju/sexagenary-year';
import {copula,mapChapterProse,registerOf,say,subjectParticle,topicParticle,type Register} from './speech-register';

/**
 * 2026-12-15 consultation-voice 2.1g (3): "대운도 고려를 해줘 상담사 어투로" (user, verbatim).
 * The live books said '현재 대운과 내년의 세운에서 …' without a name, left out the 자미 유년 and the 베다 안타르다샤 period, and
 * wrote '올해 하반기' in December. The engine already stores every name and period, so this module
 * - hands them to the prompt as names the chapter must call (timingVoicePrompt),
 * - adds the missing ones to the chapter that owns timing, in the chapter's speech level (supplementTimingVoice),
 * - keeps half-year words on the consultation date (alignHalfYears, also used by practice-plan.ts).
 * Only stored calculation values are quoted, down to the month, never a day. A report below 참치 may name 세운 only
 * (hasOutOfTierTerm), and a system without a timing engine (점성 출생 차트·숙요·타로) gives nothing.
 */
export type TimingScope='major'|'next'|'year'|'nextYear';
export interface TimingFact{
 system:'saju'|'ziwei'|'vedic';scope:TimingScope;
 /** What the counselor calls it, and when it runs. */
 name:string;period:string;
 /** Fact labels the line quotes, for the block's sources. */
 label:string;
 /** True when the prose already names it with its period. */
 cited:(text:string)=>boolean;
 /** True when the prose names it at all (a table cell has no room for the period). */
 mentioned:(text:string)=>boolean;
 line:(register:Register)=>string;
}
type TimingInput={chapter:ChapterSpec;analysis:any;locale?:string;persona?:string;voiceStyle?:string;previous?:Partial<ChapterBody>[]};

const TEN_GOD_YEAR:Record<string,string>={비견:'내 기준대로 스스로 결정하려는 힘',겁재:'사람들과 어울려 겨루고 몫을 나누는 힘',식신:'손에 익은 것을 꾸준히 키워 내는 힘',상관:'생각과 재주를 밖으로 드러내는 힘',
 정재:'돈과 살림을 계획대로 챙기는 힘',편재:'기회를 잡아 돈과 일을 크게 움직이는 힘',정관:'맡은 자리와 약속을 지키는 힘',편관:'부담스러운 과제를 정면으로 넘는 힘',정인:'배우고 도움을 받아들이는 힘',편인:'남다른 눈으로 파고드는 힘'};
const PALACE_STAGE:Record<string,string>={명궁:'나 자신의 방향',형제궁:'가까운 동료와 나누는 일',부부궁:'배우자와 가까운 관계',자녀궁:'키우고 만들어 내는 일',재백궁:'돈을 벌고 쓰는 일',질액궁:'생활 리듬과 컨디션',천이궁:'바깥 활동과 이동',
 노복궁:'함께 일하는 사람들',교우궁:'함께 일하는 사람들',관록궁:'일과 맡은 자리',전택궁:'집과 자산을 다지는 일',복덕궁:'마음의 여유와 취향',부모궁:'윗사람과 문서의 일'};
const TRANSFORM_READING:Record<string,[string,string,string]>={화록:['그 자리로 기회가 먼저 모여','그 자리로 기회가 먼저 모여요','그 자리로 기회가 먼저 모입니다'],화권:['그 자리에서 주도권을 쥐게 돼','그 자리에서 주도권을 쥐게 돼요','그 자리에서 주도권을 쥐게 됩니다'],
 화과:['그 자리에서 이름과 평가가 살아나','그 자리에서 이름과 평가가 살아나요','그 자리에서 이름과 평가가 살아납니다'],화기:['서두르기보다 한 번 더 확인할수록 힘이 살아나','서두르기보다 한 번 더 확인할수록 힘이 살아나요','서두르기보다 한 번 더 확인할수록 힘이 살아납니다']};
const LORD_KO:Record<string,string>={Sun:'태양',Moon:'달',Mars:'화성',Mercury:'수성',Jupiter:'목성',Venus:'금성',Saturn:'토성',Rahu:'라후',Ketu:'케투'};
const fact=(analysis:any,system:string,label:string)=>(analysis?.contexts?.[system]?.facts||[]).find((row:any)=>row?.label===label)?.value;
/** '2024-11-20' → '2024년 11월'. */
const month=(date:unknown)=>{const hit=/^(\d{4})-(\d{2})/.exec(String(date||''));return hit?`${hit[1]}년 ${Number(hit[2])}월`:'';};
const yearOf=(asOf:string)=>Number(asOf.slice(0,4));
/** '丙午(병오)' → '병오(丙午)'. */
const koFirst=(ganji:string)=>{const hit=/^(\S{2})\((\S{2})\)$/u.exec(ganji);return hit?`${hit[2]}(${hit[1]})`:ganji;};
const STEMS='甲乙丙丁戊己庚辛壬癸',STEMS_KO='갑을병정무기경신임계',BRANCHES='子丑寅卯辰巳午未申酉戌亥',BRANCHES_KO='자축인묘진사오미신유술해';
function pillarName(pillar:unknown){
 const [stem,branch]=[...String(pillar||'')],s=STEMS.indexOf(stem||' '),b=BRANCHES.indexOf(branch||' ');
 return s<0||b<0?'':`${STEMS_KO[s]}${BRANCHES_KO[b]}(${stem}${branch})`;
}
const names=(name:string)=>{const hit=/^(\S{2})\((\S{2})\)/u.exec(name);return hit?[hit[1],hit[2]]:[name];};
const namedWith=(name:string,marks:string[])=>(text:string)=>names(name).some(token=>text.includes(token))&&marks.filter(Boolean).some(mark=>text.includes(mark));

function sajuFacts(analysis:any,asOf:string):TimingFact[]{
 const out:TimingFact[]=[],major=fact(analysis,'saju','majorLuck'),current=major?.available===false?undefined:major?.currentCycle;
 const cycleFact=(cycle:any,scope:'major'|'next'):TimingFact|undefined=>{
  const name=pillarName(cycle?.pillar),from=month(cycle?.startDate),to=month(cycle?.endDate);
  if(!name||!from||!to)return undefined;
  const ages=Number.isFinite(cycle.startAgeMan)&&Number.isFinite(cycle.endAgeMan)?`만 ${cycle.startAgeMan}~${cycle.endAgeMan}세`:'';
  const span=`${from}부터 ${to}까지${ages?` ${ages}`:''}`;
  return {system:'saju',scope,name:`${name} 대운`,period:`${from}~${to}${ages?`, ${ages}`:''}`,label:'majorLuck',cited:namedWith(name,[from,to,from.slice(0,5),to.slice(0,5),ages]),mentioned:text=>names(name).some(token=>text.includes(token))&&text.includes('대운'),
   line:r=>scope==='major'?`지금 지나는 대운은 ${name} 대운이고, ${span}${ages?'에 걸쳐':''} 이어${say(r,'져','져요','집니다')}.`
    :`그다음 대운은 ${name} 대운으로, ${from}${ages?` 만 ${cycle.startAgeMan}세`:''}부터 시작${say(r,'돼','돼요','됩니다')}.`};
 };
 const now=cycleFact(current,'major');if(now)out.push(now);
 const cycles=Array.isArray(major?.cycles)?major.cycles:[],at=cycles.findIndex((cycle:any)=>cycle?.index===current?.index&&cycle?.pillar===current?.pillar);
 const next=at>=0?cycleFact(cycles[at+1],'next'):undefined;if(next)out.push(next);
 const rows=fact(analysis,'saju','yearlyLuck'),base=yearOf(asOf);
 for(const [offset,scope] of [[0,'year'],[1,'nextYear']] as const){
  const year=base+offset,row=(Array.isArray(rows)?rows:[]).find((item:any)=>item?.year===year);
  if(!row)continue;
  const name=koFirst(yearGanji(year)),god=String(row.stemTenGod||''),reading=TEN_GOD_YEAR[god];
  // Between 1 January and 입춘 the year's 세운 has not started (the prompt's lichunNote says the same).
  const waiting=offset===0&&sexagenaryYearOfDate(asOf)<year;
  const head=`${offset?'내년':'올해'} ${year}년은 ${waiting?'입춘부터 ':''}${name} 세운`;
  out.push({system:'saju',scope,name:`${name} 세운`,period:`${year}년`,label:'yearlyLuck',cited:text=>names(name).some(token=>text.includes(token)),mentioned:text=>names(name).some(token=>text.includes(token)),
   line:r=>reading?`${head}이라 ${god}의 기운, 곧 ${reading}이 앞에 ${say(r,'나서','나서요','나섭니다')}.`:`${head}${copula('세운',r)}.`});
 }
 return out;
}
function ziweiFacts(analysis:any,asOf:string):TimingFact[]{
 const out:TimingFact[]=[],age=fact(analysis,'ziwei','minorLuck')?.current?.age,cycles=fact(analysis,'ziwei','majorLuck');
 const cycleFact=(row:any,scope:'major'|'next'):TimingFact|undefined=>{
  const palace=String(row?.palaceName||''),from=row?.startAge,to=row?.endAge;
  if(!palace||!Number.isFinite(from)||!Number.isFinite(to))return undefined;
  const stage=PALACE_STAGE[palace],period=`세는 나이 ${from}~${to}세`;
  return {system:'ziwei',scope,name:`${palace} 대한`,period,label:'majorLuck',cited:text=>text.includes('대한')&&text.includes(palace)&&text.includes(String(from))&&text.includes(`${to}세`),mentioned:text=>text.includes('대한')&&text.includes(palace),
   line:r=>scope==='major'?`자미두수에서는 세는 나이 ${from}세부터 ${to}세까지 ${palace} 대한을 지나는 때라, ${stage?`${stage}${subjectParticle(stage)}`:'그 자리의 일이'} 이 10년의 바탕이 ${say(r,'돼','돼요','됩니다')}.`
    :`세는 나이 ${from}세부터는 ${palace} 대한으로 넘어가 ${stage?`${stage}${subjectParticle(stage)}`:'그 자리의 일이'} 새 바탕이 ${say(r,'돼','돼요','됩니다')}.`};
 };
 if(Number.isFinite(age)&&Array.isArray(cycles)){
  const current=cycles.find((row:any)=>row?.startAge<=age&&age<=row?.endAge);
  const now=cycleFact(current,'major');if(now)out.push(now);
  const next=cycleFact(current?cycles.find((row:any)=>row?.startAge===current.endAge+1):undefined,'next');if(next)out.push(next);
 }
 const base=yearOf(asOf),single=fact(analysis,'ziwei','yearlyLuck'),timeline=fact(analysis,'ziwei','yearlyTimeline');
 const rows=[...(Array.isArray(timeline)?timeline:[]),...(Array.isArray(single)?single:single?[single]:[])];
 for(const [offset,scope] of [[0,'year'],[1,'nextYear']] as const){
  const year=base+offset,row=rows.find((item:any)=>item?.year===year),palace=String(row?.palaceName||''),stage=PALACE_STAGE[palace];
  if(!palace||!stage)continue;
  // '화기:천기' — the birth-year transformation sitting on that palace's star.
  const mark=(Array.isArray(row.transformations)?row.transformations:[]).map((text:unknown)=>/^(화록|화권|화과|화기)[:：]\s*([가-힣]+)/u.exec(String(text))).find(Boolean) as RegExpExecArray|undefined;
  out.push({system:'ziwei',scope,name:`${year}년 유년 ${palace}`,period:`${year}년`,label:scope==='year'?'yearlyLuck':'yearlyTimeline',cited:text=>text.includes('유년')&&text.includes(palace)&&text.includes(String(year))&&(!mark||text.includes(mark[2])&&text.includes(mark[1])),mentioned:text=>text.includes('유년')&&text.includes(palace),
   line:r=>{const head=`${year}년 유년은 ${palace}에 들어 ${stage}${subjectParticle(stage)} 그해의 무대가`;
    return mark?`${head} 되고, 그 자리 ${mark[2]}에 타고난 ${mark[1]}${subjectParticle(mark[1])} 걸려 있어 ${say(r,...TRANSFORM_READING[mark[1]])}.`:`${head} ${say(r,'돼','돼요','됩니다')}.`;}});
 }
 return out;
}
function vedicFacts(analysis:any):TimingFact[]{
 const dasha=fact(analysis,'vedic','vimshottariDasha'),maha=dasha?.currentMahadasha,antar=dasha?.currentAntardasha;
 const lord=LORD_KO[String(maha?.lord||'')],sub=LORD_KO[String(antar?.lord||'')],from=month(maha?.startDate),to=month(maha?.endDate),subFrom=month(antar?.startDate),subTo=month(antar?.endDate);
 const out:TimingFact[]=[];
 if(lord&&from&&to){
  const inner=sub&&subFrom&&subTo;
  out.push({system:'vedic',scope:'major',name:inner?`${lord} 마하다샤 안의 ${sub} 안타르다샤`:`${lord} 마하다샤`,period:inner?`마하다샤 ${from}~${to}, 안타르다샤 ${subFrom}~${subTo}`:`${from}~${to}`,label:'vimshottariDasha',
   mentioned:text=>text.includes(`${lord} 마하다샤`)||Boolean(sub)&&text.includes(`${sub} 안타르다샤`),cited:text=>text.includes(`${lord} 마하다샤`)&&(inner?text.includes(`${sub} 안타르다샤`)&&text.includes(subTo.slice(0,5)):text.includes(to.slice(0,5))),
   line:r=>inner?`지금은 ${from}에 시작해 ${to}까지 가는 ${lord} 마하다샤 안에서도 ${sub} 안타르다샤를 지나는 때고, 이 안타르다샤는 ${subFrom}부터 ${subTo}까지 이어${say(r,'져','져요','집니다')}.`
    :`지금은 ${from}에 시작해 ${to}까지 가는 ${lord} 마하다샤를 지나는 ${say(r,'때야','때예요','때입니다')}.`});
 }
 const rows=Array.isArray(dasha?.periods)?dasha.periods:[],next=rows[rows.findIndex((row:any)=>row?.lord===maha?.lord&&row?.startDate===maha?.startDate)+1];
 const nextLord=LORD_KO[String(next?.lord||'')],nextFrom=month(next?.startDate),nextTo=month(next?.endDate);
 if(lord&&nextLord&&nextFrom&&nextTo&&nextFrom===to)out.push({system:'vedic',scope:'next',name:`${nextLord} 마하다샤`,period:`${nextFrom}~${nextTo}`,label:'vimshottariDasha',cited:text=>text.includes(`${nextLord} 마하다샤`),mentioned:text=>text.includes(`${nextLord} 마하다샤`),
  line:r=>`${nextFrom}부터는 ${nextLord} 마하다샤로 넘어가 ${nextTo}까지 이어${say(r,'져','져요','집니다')}.`});
 return out;
}
/** Every named period the engine calculated for this chapter's systems and tier. Empty when a system has no timing engine. */
export function timingFacts(input:TimingInput):TimingFact[]{
 const analysis=input.analysis,asOf=String(analysis?.consultation?.asOf||analysis?.asOf||'');
 if((input.locale||'ko')!=='ko'||!/^\d{4}-\d{2}/.test(asOf)||analysis?.consultation?.spirit||analysis?.consultation?.questionSky)return [];
 const systems:string[]=input.chapter.systems||Object.keys(analysis?.contexts||{});
 return [...(systems.includes('saju')?sajuFacts(analysis,asOf):[]),...(systems.includes('ziwei')?ziweiFacts(analysis,asOf):[]),...(systems.includes('vedic')?vedicFacts(analysis):[])]
  .filter(row=>!hasOutOfTierTerm(`${row.name} ${row.line('banmal')}`,input.chapter,'ko'));
}

/** The chapter that owns timing, and what it must name. Other chapters keep their own subject. */
export function timingScopes(chapter:ChapterSpec):TimingScope[]{
 if(!chapter.depthVersion)return [];
 if(chapter.key==='life-decade')return ['major','next'];
 if(chapter.key==='life-next-year')return ['nextYear'];
 if(chapter.key==='life-current'||chapter.key==='life-year'||chapter.editorialShape==='sections'||chapter.theme==='timing')return ['major','year','nextYear'];
 return [];
}
const HALF_NOTE=(year:number,monthNumber:number)=>`지금은 ${year}년 ${monthNumber}월이다.`+(monthNumber>=11?` '올해 하반기' 대신 '이번 달'·'${year+1}년 1월'·'${year+1}년 상반기'처럼 실제로 남은 시기를 부른다.`:monthNumber>=7?` 이미 지난 '올해 상반기'를 앞으로의 시기로 부르지 않는다.`:'');
/** domainRules.timingVoice for a chapter that speaks about timing: its owner, the opening answer and the closing plan. */
export function timingVoicePrompt(input:TimingInput):Record<string,unknown>|undefined{
 const chapter=input.chapter;
 if(!chapter.depthVersion||(input.locale||'ko')!=='ko')return undefined;
 const scopes=timingScopes(chapter),asOf=String(input.analysis?.consultation?.asOf||'');
 if(!/^\d{4}-\d{2}/.test(asOf)||!(scopes.length||chapter.ordinal===0||chapter.practiceVersion))return undefined;
 const rows=timingFacts(input).filter(row=>scopes.length?scopes.includes(row.scope):row.scope!=='next');
 const today=HALF_NOTE(yearOf(asOf),Number(asOf.slice(5,7)));
 if(!rows.length)return {today};
 return {today,names:rows.map(row=>({name:row.name,period:row.period})),
  rule:`시기는 names의 이름과 기간으로 부르고 '현재 대운과 내년 세운'처럼 뭉뚱그리지 않는다. ${scopes.length?'이 장은 names를 모두 한 번씩 부르고, 그 시기가 타고난 기질의 어디를 밀어 주고 어디를 누르는지 확신 있게 풀어 준다.':'본문에서 길게 풀지 않고 questionAnswers의 timing과 실천표에서 부른다.'} names에 없는 간지·기간·날짜는 만들지 않는다.`};
}

/** Adds the named periods the timing chapter left out, as one paragraph per system at the head of its evidence section. */
export function supplementTimingVoice(body:ChapterBody,input:TimingInput):{body:ChapterBody;added:string[]}{
 const none={body,added:[] as string[]};
 const chapter=input.chapter,scopes=timingScopes(chapter);
 if(!chapter.depthVersion||!Array.isArray(body.blocks)||!body.blocks.length)return none;
 const facts=timingFacts(input);
 if(!facts.length)return none;
 const register=registerOf(input,body);
 if(scopes.length){
  const text=(body.blocks||[]).flatMap(block=>block.paragraphs||[]).join('\n');
  const missing=facts.filter(row=>scopes.includes(row.scope)&&!row.cited(text));
  if(!missing.length)return none;
  const at=[body.blocks.findIndex(block=>block.id==='current'),body.blocks.findIndex(block=>block.id==='evidence'),0].find(index=>index>=0)!;
  const paragraphs=(['saju','ziwei','vedic'] as const).flatMap(system=>{const lines=missing.filter(row=>row.system===system).map(row=>row.line(register));return lines.length?[lines.join(' ')]:[];});
  const known=new Set((input.analysis?.contexts?Object.values(input.analysis.contexts):[]).flatMap((context:any)=>(context?.facts||[]).map((row:any)=>String(row.id))));
  const cited=new Set(body.sources||[]),ids=[...new Set(missing.map(row=>`${row.system}.${row.label}`))].filter(id=>known.has(id)&&cited.has(id));
  return {body:{...body,blocks:body.blocks.map((block,index)=>index!==at?block:{...block,paragraphs:[...paragraphs,...block.paragraphs],...(ids.length&&Array.isArray(block.sources)?{sources:[...new Set([...block.sources,...ids])]}:{})})},added:missing.map(row=>row.name)};
 }
 // The opening chapter answers the question: its timing slot names the year the answer is about.
 // 연이 한 질문의 짧은 답은 결과 화면 맨 위에 그대로 놓인다. 시기는 요청에서 부르게 하고(yeoniShortAnswer), 뜻 없는 연도 문장을 뒤에 붙이지 않는다.
 if(chapter.answerVersion||chapter.ordinal!==0||!Array.isArray(body.questionAnswers)||!body.questionAnswers.length)return none;
 const years=(input.analysis?.consultation?.period?.years||[]).map((row:any)=>Number(row?.year)).filter(Boolean) as number[];
 const base=yearOf(String(input.analysis?.consultation?.asOf||''));
 const wanted:TimingScope=years.includes(base+1)&&!years.includes(base)?'nextYear':'year';
 const added:string[]=[];
 const questionAnswers=body.questionAnswers.map((answer,index)=>{
  if(index||typeof answer?.timing!=='string'||!answer.timing.trim())return answer;
  const spoken=`${answer.timing} ${answer.answer||''} ${answer.reason||''}`;
  const parts:string[]=[];
  for(const system of ['saju','ziwei','vedic'] as const){
   const own=facts.filter(row=>row.system===system),year=own.find(row=>row.scope===wanted),major=own.find(row=>row.scope==='major');
   const row=[year,major].find(item=>item&&!item.cited(spoken));
   if(!row||own.some(item=>item.scope!=='next'&&item.cited(spoken)))continue;
   added.push(row.name);
   parts.push(briefTiming(row,register));
  }
  return parts.length?{...answer,timing:`${answer.timing.trim()} ${parts.join(' ')}`}:answer;
 });
 return added.length?{body:{...body,questionAnswers},added}:none;
}
function briefTiming(row:TimingFact,register:Register):string{
 if(row.system==='saju'&&row.scope!=='major')return `${row.period}은 ${row.name}의 해${copula('해',register)}.`;
 if(row.system==='saju')return `그 바탕에는 ${row.name}${subjectParticle('대운')} 깔려 있${say(register,'어','어요','습니다')}.`;
 if(row.system==='ziwei'&&row.scope!=='major'){const palace=row.name.split(' ').at(-1)!;return `${row.period}은 자미두수로 유년이 ${palace}에 드는 해${copula('해',register)}.`;}
 return `${row.system==='vedic'?'베다점으로는':'자미두수로는'} ${row.name}${topicParticle(row.name)==='은'?'을':'를'} 지나는 ${say(register,'때야','때예요','때입니다')}.`;
}

const PAST=/(?:었|았|였|했|겼|졌|됐|렸|왔|갔|냈)(?:어|어요|다|습니다|던|지|고|는데)/u;
const halfYear=/(올해|금년|이번\s*해|(20\d{2})년)\s*(상반기|하반기)/gu;
/**
 * 'December says 올해 하반기': a half-year that has already passed, or ends within two months, moves to the next one.
 * Dates come from the consultation's asOf only. A sentence about the past keeps its words.
 */
export function alignHalfYears(text:string,asOf:string|undefined):{text:string;count:number}{
 if(!text||!/^\d{4}-\d{2}/.test(asOf||''))return {text,count:0};
 const base=yearOf(asOf!),now=Number(asOf!.slice(5,7));
 let count=0;
 const out=text.split(/(?<=[.!?。？！])(?=\s)/u).map(sentence=>PAST.test(sentence)?sentence:sentence.replace(halfYear,(whole,word:string,digits:string|undefined,half:string)=>{
  if(digits&&Number(digits)!==base)return whole;
  const late=half==='하반기'?now>=11:now>=7;
  if(!late)return whole;
  count++;
  if(half==='상반기'&&now<11)return digits?`${base}년 하반기`:'올해 하반기';
  return digits?`${base+1}년 상반기`:'내년 상반기';
 })).join('');
 return {text:count?out:text,count};
}
/** alignHalfYears over every prose field of a marked chapter. */
export function alignChapterHalfYears(body:ChapterBody,asOf:string|undefined):{body:ChapterBody;count:number}{
 let count=0;
 const out=mapChapterProse(body,text=>{const next=alignHalfYears(text,asOf);count+=next.count;return next.text;});
 return {body:count?out:body,count};
}
