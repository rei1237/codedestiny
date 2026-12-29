import {counselSentences,HELP_BACKWARD,HELP_CONNECTIVE,helpKind,isActionSentence,isConcreteAction,isWeaknessSentence,unquoteHelp} from '../../../lib/consultation/weakness-help.mjs';
import type {ChapterBody,ChapterSpec} from './book-contracts';
import {chapterProse,registerOf,say,type Register} from './speech-register';

/**
 * 2026-12-15 consultation-voice 2.1g (1): "단점이나 개선점을 언급한 이후 이런것을 하면 도움이 된다" (user, verbatim).
 * All eight live bundles named a weakness and gave an action, but never joined them. The prompt now asks for the join
 * (readingDepthPrompt); this is the deterministic half. A chapter whose first weakness is not followed by a help
 * sentence gets one short lead-in before the action the model already wrote. A chapter with no action after the
 * weakness gets one help sentence from a stored fact (사주: the strongest ten-god's own adjustment) or from the
 * chapter's theme. Nothing is rejected, regenerated or invented about the chart (principle 17).
 * The weakness/help/action reading is lib/consultation/weakness-help.mjs, the same one the voice scorer uses.
 */
export interface CounselHelpInput{locale?:string;chapter:ChapterSpec;analysis:any;previous?:Partial<ChapterBody>[];persona?:string;voiceStyle?:string}
type Cell={block:number;paragraph:number;index:number;text:string};

// Under 16 letters without spaces, so the repeated-sentence checks treat them as connective tissue, not as content.
const NEAR_LEADS=['이럴 때는 이렇게 하면','그럴수록 이렇게 하면','이 부분은 이렇게 하면','여기서는 이렇게 하면','이런 날에는 이렇게 하면'];
const FAR_LEADS=['약점은 이렇게 다루면','그 고민은 이렇게 풀면','그 부담은 이렇게 덜면','이 지점은 이렇게 풀면','힘들 때는 이렇게 하면'];
const ending=(register:Register)=>say(register,'돼','돼요','됩니다');
const lead=(rows:string[],at:number,register:Register)=>`${rows[at%rows.length]} 도움이 ${ending(register)}.`;

const THEME_HELP:Record<string,string[]>={
 self:['하루를 마칠 때 가장 크게 흔들린 순간과 그때 한 선택을 한 줄로 적어 두면','큰 결정은 하룻밤 묵힌 뒤 아침에 한 번 더 읽어 보면','쉴 시간을 먼저 달력에 적고 남은 칸에 할 일을 넣으면'],
 wealth:['이번 주에 쓴 돈을 꼭 필요한 것, 즐거운 것, 홧김에 쓴 것 세 칸으로 나눠 적으면','금액이 큰 결제는 하루 미루고 사려는 이유를 한 줄로 적으면','들어온 돈에서 남길 몫을 쓰기 전에 먼저 떼어 두면'],
 love:['서운한 일이 생기면 사흘 안에 그 마음을 한 문장으로 먼저 전하면','만나기 전에 꼭 말하고 싶은 것 하나만 정해 두면','답을 기다리는 동안 내 할 일 하나를 정해 먼저 끝내면'],
 career:['일을 맡기 전에 마감과 내 몫을 한 줄로 확인해 두면','하루의 첫 한 시간을 가장 무거운 일 하나에만 쓰면','한 주가 끝날 때 마친 일과 넘길 일을 나눠 적으면'],
 relations:['부탁을 받으면 바로 답하지 않고 내일까지 알려 주겠다고 말하면','한 주에 약속은 두 번까지만 잡고 나머지 저녁을 비워 두면','내 생각을 말하기 전에 상대의 사정을 한 가지 먼저 물어보면'],
 timing:['달마다 하루를 정해 계획과 실제를 나란히 적어 보면','새 일을 시작하는 날 멈출 기준도 함께 적어 두면','한 계절에 목표 하나만 골라 끝까지 가 보면'],
};
const ANY_HELP=[...THEME_HELP.self,...THEME_HELP.timing,...THEME_HELP.relations,...THEME_HELP.career];
/** 사주: the strongest ten-god's stored adjustment ('… 한 가지를 확인한다') as '… 확인하면'. */
function tenGodHelp(analysis:any):string[]{
 const profile=(analysis?.contexts?.saju?.facts||[]).find((fact:any)=>fact?.label==='tenGodProfile')?.value;
 const rows=Array.isArray(profile?.temperament?.tenGods)?profile.temperament.tenGods:[];
 return [...rows].sort((a:any,b:any)=>(b?.facts?.visible||0)-(a?.facts?.visible||0)||Number(Boolean(b?.facts?.monthMain))-Number(Boolean(a?.facts?.monthMain)))
  .map((row:any)=>String(row?.interpretation?.action||'')).filter(text=>/(?:한다|낸다|긴다)$/u.test(text))
  .map(text=>text.replace(/한다$/u,'하면').replace(/낸다$/u,'내면').replace(/긴다$/u,'기면'));
}
const key=(text:string)=>text.replace(/[^\p{L}\p{N}]/gu,'');

const eligible=(input:CounselHelpInput)=>Boolean(input.chapter.depthVersion)&&(input.locale||'ko')==='ko'
 &&!input.analysis?.consultation?.spirit&&!input.analysis?.consultation?.questionSky;
/** The prompt's own phrase quoted as a name ("'이렇게 하면 도움이 된다'는 원칙을 지켜 봐") reads as a line of dialogue, so it is said plainly first. */
function withoutQuotedHelp(source:NonNullable<ChapterBody['blocks']>,end:string){
 return source.map(block=>{
  if(!Array.isArray(block?.paragraphs))return block;
  const paragraphs=block.paragraphs.map(text=>typeof text==='string'?unquoteHelp(text,end):text);
  return paragraphs.every((text,index)=>text===block.paragraphs[index])?block:{...block,paragraphs};
 });
}
/** Joins a named weakness to its help action. `added` says what was inserted, for the log. */
export function supplementCounselHelp(source:ChapterBody,input:CounselHelpInput):{body:ChapterBody;added:{lead:number;sentence:number}}{
 if(!eligible(input)||!Array.isArray(source.blocks))return {body:source,added:{lead:0,sentence:0}};
 const body={...source,blocks:withoutQuotedHelp(source.blocks,ending(registerOf(input,source)))};
 const none={body,added:{lead:0,sentence:0}};
 // 연이 한 질문은 행동을 바로 말한다. 내용 없는 이음말이 답의 흐름을 끊지 않게 넣지 않는다.
 if(input.chapter.answerVersion)return none;
 const cells:Cell[]=body.blocks.flatMap((block,b)=>(Array.isArray(block?.paragraphs)?block.paragraphs:[]).flatMap((paragraph,p)=>typeof paragraph!=='string'?[]
  :counselSentences(paragraph).map((part:{text:string},index:number)=>({block:b,paragraph:p,index,text:part.text.trim()})).filter((cell:Cell)=>cell.text)));
 const register=registerOf(input,body),ordinal=input.chapter.ordinal||0;
 const follows=(from:number,to=cells.length)=>cells.slice(from,to).some((cell,i)=>{const kind=helpKind(cell.text);
  return kind==='help'||kind==='lead'&&cells.slice(from+i+1,Math.min(from+i+3,to)).some(next=>isActionSentence(next.text)||helpKind(next.text)==='help');});
 const pick=(from:number,to=cells.length)=>{const rows=cells.map((cell,i)=>({cell,i})).slice(from,to).filter(({cell})=>isActionSentence(cell.text)&&!HELP_BACKWARD.test(cell.text));
  return (rows.find(({cell})=>isConcreteAction(cell.text))||rows[0])?.i??-1;};
 const inserts=new Map<string,string>(),append=new Map<string,string>();
 const at=(cell:Cell)=>`${cell.block}/${cell.paragraph}/${cell.index}`;
 const place=(weak:number,action:number)=>{
  const near=cells[weak].block===cells[action].block;
  inserts.set(at(cells[action]),lead(near?NEAR_LEADS:FAR_LEADS,ordinal+inserts.size,register));
 };
 const first=cells.findIndex(cell=>isWeaknessSentence(cell.text));
 if(first<0)return none;
 // One chapter holding eight life areas (persona books) joins each area it can, at most three times.
 if(input.chapter.editorialShape==='sections'){
  for(let b=0;b<body.blocks.length&&inserts.size<3;b++){
   const from=cells.findIndex(cell=>cell.block===b&&isWeaknessSentence(cell.text));
   if(from<0)continue;
   const to=cells.findLastIndex(cell=>cell.block===b)+1;
   if(follows(from,to))continue;
   const action=pick(from+1,to);
   if(action>=0)place(from,action);
  }
 }
 if(!inserts.size&&!follows(first)){
  const action=pick(first+1);
  if(action>=0)place(first,action);
  else{
   const spoken=key([...(input.previous||[]).flatMap(row=>chapterProse(row)),...chapterProse(body)].join(' '));
   const own=input.chapter.systems&&!input.chapter.systems.includes('saju')?[]:tenGodHelp(input.analysis);
   const row=[...(input.chapter.ordinal===0||input.chapter.theme==='self'?own:[]),...(THEME_HELP[input.chapter.theme]||[]),...own,...ANY_HELP].find(text=>!spoken.includes(key(text)));
   if(!row)return none;
   const last=cells.at(-1)!;
   append.set(`${last.block}/${last.paragraph}`,`${row} 도움이 ${ending(register)}.`);
  }
 }
 if(!inserts.size&&!append.size)return none;
 const blocks=body.blocks.map((block,b)=>!Array.isArray(block?.paragraphs)?block:{...block,paragraphs:block.paragraphs.map((paragraph,p)=>{
  if(typeof paragraph!=='string')return paragraph;
  const text=counselSentences(paragraph).map((part:{text:string;sep:string},index:number)=>{
   const join=inserts.get(`${b}/${p}/${index}`);
   if(!join)return part.text+part.sep;
   const indent=/^\s*/u.exec(part.text)![0];
   return `${indent}${join} ${part.text.trim().replace(HELP_CONNECTIVE,'')}${part.sep}`;
  }).join('');
  const extra=append.get(`${b}/${p}`);
  return extra?`${text.trim()} ${extra}`:text;
 })});
 return {body:{...body,blocks},added:{lead:inserts.size,sentence:append.size}};
}
