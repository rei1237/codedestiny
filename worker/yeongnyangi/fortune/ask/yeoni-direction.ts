// 연이 한 질문의 결론 방향(2026-12-31): "연락해도 될까요"처럼 할지 말지를 묻는 사주 질문은 결론을 모델이 고르지 않는다.
// 같은 사주와 같은 질문인데 부를 때마다 답이 뒤집혔다(2026-12-31 실호출 두 회차). 주제별 판단 정본(judgement-rules.ts)이 정한 자리와
// 이미 계산된 올해 운의 합·충만 읽는다. 단일 용신으로 시기의 길흉을 매기지 않으며, 새로 계산하지 않는다.
import type {AskCategory} from './contracts';
import type {ChapterBody,ChapterSpec} from '../book-contracts';
import {sexagenaryYearOfDate} from '../saju/sexagenary-year';
import {JUDGEMENT_RULES} from './judgement-rules';
import {yeoniBasisRows,yeoniGanji,yeoniHoldsBack,yeoniVerdictSide,type YeoniBasisRow} from './one-question';

type Fact={label:string;value:unknown};
type Side='go'|'stop';
type Signal='combine'|'clash'|'none';
export interface YeoniDirection {side:Side;name:string;verdict:string;reason:string;timing:string;action:string;row?:YeoniBasisRow}

/** 정본의 시기·답 형태를 옮긴 표. 연애는 태어난 날과 부딪히는 해에만 멈추고, 재회는 태어난 날을 다시 잇는 합이 있어야 움직인다.
 * 결혼·이직·이사처럼 되돌리기 어려운 결정은 올해 운 하나로 가르지 않으므로 넣지 않는다. */
const SIDES:Partial<Record<AskCategory,Record<Signal,Side>>>={
 love:{combine:'go',clash:'stop',none:'go'},
 reunion:{combine:'go',clash:'stop',none:'stop'},
};
// 안전이 먼저인 질문과, 움직이는 쪽이 '그만두기'인 질문은 여기서 방향을 정하지 않는다.
const UNSAFE=/폭력|폭행|때리|때렸|맞았|협박|스토킹|접근\s*금지|차단|고소|신고|유부|불륜|외도|바람|미성년|자해|죽|도박|대출|투자|수술|임신/u;
const INVERTED=/헤어|이별|이혼|파혼|그만|끝내|끝낼|정리|포기|잊|단념|기다|거리를|멀어|멀리|남을|남는|남아|버티|계속|유지|미루|미룰|말고|안\s*하|하지\s*않/u;
const OPEN=/언제|왜|무엇|무슨|뭐|뭘|어떻게|어떤|어느|누구|얼마|몇/u;
const PERMIT=/도\s*(?:될|되|괜찮|좋)/u;
const MOVE=/(?:연락|고백|표현|제안|사과|대화|전화|데이트|약속|재회|시작)(?:을|를)?\s*(?:할까|해\s*볼까|해야\s*(?:할|하|될|되))|(?:만날|만나\s*볼|보낼|보내\s*볼|말할|말해\s*볼|다가갈|다가가\s*볼|붙잡을)까/u;
const OTHER=/(?:사람|친구|남친|여친|상대|남자|여자|애인|그분|걔|그)(?:이|가|은|는|도)\s/u;
/** 손님 스스로 할지 말지를 묻는 질문인지. 분명하지 않으면 false로 두어 기존 방식대로 답한다. */
export function asksWhetherToMove(question:string){
 return !UNSAFE.test(question)&&!INVERTED.test(question)&&!OPEN.test(question)&&(PERMIT.test(question)||MOVE.test(question)&&!OTHER.test(question));
}
const lines=(contact:boolean,side:Side)=>side==='go'
 ?{verdict:contact?'네, 먼저 연락해 보셔도 괜찮아요.':'네, 먼저 다가가 보셔도 괜찮아요.',timing:'답이 편하게 돌아오면 천천히 이어 가고, 며칠 동안 답이 없으면 더 보내지 말고 잠시 멈추세요.',
  action:contact?'오늘은 답을 재촉하지 않는 짧은 안부 한 문장만 보내 보세요.':'오늘은 상대가 부담 없이 답할 수 있는 말 한마디를 먼저 건네 보세요.'}
 :{verdict:contact?'지금은 먼저 연락하지 않는 편이 좋아요.':'지금은 먼저 다가가지 않는 편이 좋아요.',timing:'상대가 먼저 편하게 말을 걸어 오면, 그때 짧게 이어 가면 돼요.',
  action:contact?'오늘은 하고 싶은 말을 보내지 않고 세 줄로 적어 두기만 하세요.':'오늘은 상대에게 바라는 점을 세 줄로 적어 두기만 하세요.'};

type Analysis={asOf?:string;contexts?:Record<string,{facts:readonly Fact[]}|undefined>;consultation?:{asOf?:string;questions?:{text?:string}[];questionDecision?:{category?:string}}};
/** told: 앞 장에서 손님에게 이미 나간 답. 이 규칙이 생기기 전에 반대로 답한 상담은 그 답을 끝까지 따른다. */
export function yeoniDirection(analysis:Analysis|undefined,told=''):YeoniDirection|undefined{
 const consultation=analysis?.consultation,facts=analysis?.contexts?.saju?.facts,asOf=String(consultation?.asOf||analysis?.asOf||'').slice(0,10);
 const category=consultation?.questionDecision?.category as AskCategory,question=String(consultation?.questions?.[0]?.text||''),sides=SIDES[category];
 if(!facts||Object.keys(analysis?.contexts||{}).length!==1||!sides||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!asksWhetherToMove(question))return;
 if(JUDGEMENT_RULES[category].palaces[0]!=='일주')return;
 const year=sexagenaryYearOfDate(asOf);
 const rows=facts.find(fact=>fact.label==='yearlyLuck')?.value as any,row=Array.isArray(rows)?rows.find(item=>item?.year===year):undefined;
 const ganji=yeoniGanji(row?.pillar);
 if(!ganji||!row.natalInteractions)return;
 const found=(key:string)=>(row.natalInteractions[key]||[]).find((item:any)=>item?.label&&item.pillars?.includes('day'));
 const clash=found('branchClashes'),combine=clash?undefined:found('branchCombinations'),signal:Signal=clash?'clash':combine?'combine':'none';
 const luck=`${year}년 ${ganji}년의 운`,side=sides[signal],name=String((clash||combine)?.label||'');
 const reason=signal==='combine'?`${luck}이 태어난 날과 ${name}으로 이어져, 가까운 사람과 서로 끌어당기는 힘이 생기는 해예요.`
  :signal==='clash'?`${luck}이 태어난 날과 ${name}으로 부딪혀, 가까운 사이에서 말과 감정이 맞서기 쉬운 해예요.`
  :`${luck}은 태어난 날과 부딪히거나 이어지는 관계가 없어, ${category==='love'?'먼저 다가가는 일을 막아서는 기운이 보이지 않아요.':'끊어진 사이를 다시 이어 주는 힘이 아직 약해요.'}`;
 if(told&&yeoniVerdictSide(told)&&yeoniVerdictSide(told)!==side)return;
 // 결과 화면의 근거 표에도 결론을 정한 관계를 싣는다.
 const basisRow=name?{row:{name,place:`${year}년 운과 태어난 날 사이`,meaning:signal==='combine'?'가까운 사람과 서로 끌어당기는 힘이 생기는 해예요.':'가까운 사이에서 말과 감정이 맞서기 쉬운 해예요.'}}:{};
 return {side,name,reason,...basisRow,...lines(/연락|톡|문자|전화|안부|메시지/u.test(question),side)};
}
/** 세 계약에 같이 싣는다. 결론을 모델에게 묻지 않고 알려 준다. */
export const yeoniDirectionRule=(direction:YeoniDirection|undefined)=>direction?{settledAnswer:direction.verdict,settledReason:direction.reason,
 settledRule:'settledAnswer는 이 손님의 사주에서 계산으로 이미 정해진 결론이고 settledReason은 그 까닭이다. 결론을 새로 고르거나 바꾸지 않는다. 결론을 말하는 자리에서는 settledAnswer와 같은 뜻을 첫 문장에 분명히 쓰고, 이유를 말하는 자리에서는 settledReason을 가장 중요한 이유로 삼아 거기 나온 이름을 그대로 부르며 쉽게 푼다. 정해진 결론, 계산, 규칙이라는 말은 손님에게 쓰지 않는다. '
  +(direction.side==='go'?'오늘 할 일은 실제로 움직이는 작은 행동 하나다. "며칠 더 정리한 뒤에"처럼 움직임을 미루는 말로 결론을 흐리지 않는다.':'오늘 할 일은 움직이기 전의 준비 하나다. 지금 연락하거나 다가가라고 권하지 않는다.')}:{};

const split=(text:unknown)=>typeof text==='string'?text.split(/(?<=[.!?])\s+/u).map(part=>part.trim()).filter(Boolean):[];
const PUSHES=/(?:보내|연락|전화|건네|고백|만나|다가가)(?:(?!지\s*(?:마|말|않)).)*(?:보세요|하세요|좋아요|좋습니다)/u;
const opposes=(text:string,side:Side)=>{const read=yeoniVerdictSide(text);return Boolean(read)&&read!==side;};
const INTRO=/연이(?:입니다|이에요|예요|랍니다)|상담(?:가|사|자)|안내자|동반자|길잡이|조언자/u;
const SPOKEN=/(?:요|다|죠|까)[.!?…~"”’']*$/u;
/** 손님에게 건네는 말이 아닌 자기소개나 명사형 별명이면 빈칸으로 둔다. 화면은 빈 한마디를 그리지 않는다. */
export const yeoniSaying=(text:string)=>INTRO.test(text)||!SPOKEN.test(text.trim())?'':text;
export const yeoniTidy=(text:string)=>text.replace(/때\s일수록/gu,'때일수록').replace(/(?<![가-힣])계산된\s+(?=흐름|운|기운)/gu,'').replace(/(?<![가-힣])판정(?=[을이은과의]|\s|$)/gu,'결론');

/** 모델이 정해진 결론을 어겼거나 근거 이름을 빠뜨렸을 때의 마지막 교정. 거부하거나 다시 부르지 않는다. */
export function settleYeoniChapter(body:ChapterBody,chapter:Pick<ChapterSpec,'layoutRole'|'sections'>,analysis:Analysis|undefined,told=''):{body:ChapterBody;fixed:string[]}{
 const direction=yeoniDirection(analysis,told),fixed:string[]=[],next:ChapterBody={...body};
 if(typeof body.persona==='string'&&body.persona){next.persona=yeoniSaying(body.persona);if(!next.persona)fixed.push('persona');}
 if(direction){
  const {side}=direction,keep=(text:string)=>split(text).filter(line=>!opposes(line,side)).join(' ');
  const turnedAway=(action:string)=>!action||opposes(split(action)[0]||'',side)||side==='stop'&&PUSHES.test(action);
  if(Array.isArray(body.questionAnswers))next.questionAnswers=body.questionAnswers.map((answer,index)=>{
   if(index)return answer;
   const [first='',...rest]=split(answer.answer),agrees=yeoniVerdictSide(first)===side;
   if(!agrees)fixed.push('answer');
   // 결론이 반대였다면 이유와 조건도 그 결론을 편든 글이므로 계산된 문장으로 바꾼다.
   if(!agrees)return {...answer,answer:direction.verdict,reason:direction.reason,timing:direction.timing,action:turnedAway(answer.action)?direction.action:answer.action};
   const own=(text:string)=>keep(text)||text;
   const reason=own(answer.reason||''),named=!direction.name||reason.includes(direction.name);
   if(!named)fixed.push('reason');
   const turned=turnedAway(answer.action);
   if(turned)fixed.push('action');
   return {...answer,answer:[first,...rest.filter(line=>!opposes(line,side)&&!(side==='stop'&&PUSHES.test(line)))].join(' '),
    reason:named?reason:`${direction.reason} ${reason}`.trim(),timing:own(answer.timing||''),action:turned?direction.action:answer.action};
  });
  if(typeof body.summary==='string')next.summary=keep(body.summary);
  if(Array.isArray(body.highlights))next.highlights=body.highlights.filter(line=>typeof line!=='string'||!opposes(line,side));
  if(next.persona&&opposes(next.persona,side))next.persona='';
  if(chapter.layoutRole==='answer'&&Array.isArray(body.blocks)){
   next.blocks=body.blocks.map(block=>{
    if(block?.id!=='meaning'||typeof block.paragraphs?.[0]!=='string')return block;
    const [first='',...rest]=split(block.paragraphs[0]);
    if(yeoniVerdictSide(first)===side)return block;
    fixed.push('opening');
    return {...block,paragraphs:[[direction.verdict,...(opposes(first,side)?[]:[first]),...rest].join(' '),...block.paragraphs.slice(1)]};
   });
  }
  // 결론과 반대라 지운 요약만 채운다. 겹쳐서 비운 요약은 답 장이 아니면 비운 채로 둔다.
  if(!next.summary&&chapter.layoutRole==='answer')next.summary=direction.verdict;
  else if(!next.summary&&body.summary&&chapter.layoutRole==='question')next.summary=direction.reason;
  // 움직여도 된다는 답 옆에 "연락하기보다 …"라고 말리는 문장을 남기지 않는다. 조건을 단 문장은 그대로 둔다.
  if(side==='go'&&Array.isArray(next.blocks))next.blocks=next.blocks.map(block=>({...block,paragraphs:(block.paragraphs||[]).map(text=>{
   const kept=split(text).filter(line=>/(?:면|때)(?=[\s,는])/u.test(line)||!yeoniHoldsBack(line));
   if(!kept.length||kept.length===split(text).length)return text;
   fixed.push('body');return kept.join(' ');
  })}));
 }
 // 이유를 맡은 장과 답 장은 사주의 이름을 두 가지 이상 부른다.
 const facts=analysis?.contexts?.saju?.facts;
 if(facts&&['question','answer'].includes(String(chapter.layoutRole))&&Array.isArray(next.blocks)){
  const at=next.blocks.findIndex(block=>block?.id==='evidence'&&block.paragraphs?.length),prose=next.blocks.flatMap(block=>block?.paragraphs||[]).join(' ');
  const rows=yeoniBasisRows('saju',facts),relations=rows.filter(row=>/[합충]$/u.test(row.name));
  const names=[...new Set([direction?.name||'',...rows.map(row=>row.name.replace(/^일간 | 대운$/gu,''))].filter(Boolean))],called=names.filter(name=>prose.includes(name));
  const extra=[...(direction?.name?[{name:direction.name,text:direction.reason}]:[]),...relations.map(row=>({name:row.name,text:`${row.place||'타고난 사주'}의 ${row.name}을 보면, ${row.meaning}`}))]
   .filter((item,index,all)=>!prose.includes(item.name)&&all.findIndex(other=>other.name===item.name)===index);
  const missing=chapter.layoutRole==='question'&&direction?.name&&!prose.includes(direction.name)?extra.slice(0,Math.max(1,2-called.length)):extra.slice(0,Math.max(0,2-called.length));
  if(at>=0&&missing.length){
   fixed.push('names');
   next.blocks=next.blocks.map((block,index)=>index===at?{...block,paragraphs:block.paragraphs.map((text,i)=>i?text:[text,...missing.map(item=>item.text)].join(' '))}:block);
  }
 }
 return {body:next,fixed};
}
