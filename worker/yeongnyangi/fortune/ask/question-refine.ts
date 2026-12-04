import {analyzeQuestionIntent} from '../../../lib/question-intent.js';
import type {AskCategory} from './contracts';

// 결정적 질문 다듬기(2026-12-03). 클라이언트에서 도는 순수 함수다. 질문을 서버·URL·분석 이벤트로 보내지 않고,
// LLM 으로 다시 쓰지 않는다. 답하기 어려운 질문(속마음 단정·대박 예언·날짜 확정·의료·법률·투자 결정·막연함·복합)을
// 찾아 결정형·시기형·행동형·이해형 질문으로 2~3개 다시 제안한다. 사용자가 탭해야만 질문이 바뀐다.
export const QUESTION_REFINE_VERSION='question-refine-20261203';
export type RefineKind='decision'|'timing'|'action'|'understanding';
export type RefineIssue='mind_reading'|'guarantee'|'exact_date'|'medical'|'legal'|'investment'|'vague'|'multi';
export type Refinement={version:typeof QUESTION_REFINE_VERSION;category:AskCategory;issues:RefineIssue[];notes:string[];suggestions:{kind:RefineKind;text:string}[];crisis:boolean};

const NOTE:Record<RefineIssue,string>={
 mind_reading:'상대의 속마음은 단정할 수 없어요. 내가 볼 수 있는 신호와 내 선택으로 물으면 답이 분명해져요.',
 guarantee:'합격이나 성공을 약속할 수는 없어요. 유리한 조건과 준비할 점으로 물으면 쓸 수 있는 답이 나와요.',
 exact_date:'정확한 날짜는 정할 수 없어요. 힘을 쓸 시기와 점검할 시기로 물어 주세요.',
 medical:'진단과 치료는 의료진과 상의해 주세요. 생활 리듬과 회복 습관으로 물으면 함께 살펴볼 수 있어요.',
 legal:'법적 판단은 전문가에게 확인해 주세요. 결정 전에 정리할 조건으로 물으면 함께 살펴볼 수 있어요.',
 investment:'사고팔 종목이나 시점은 정해 드릴 수 없어요. 내 돈 관리 성향과 지킬 원칙으로 물어 주세요.',
 vague:'결정하거나 이해하고 싶은 것 한 가지를 정하면 답이 구체적이 돼요.',
 multi:'고민이 여러 개예요. 먼저 답을 듣고 싶은 하나를 골라 주세요.',
};
// 범주마다 질문의 무대(조사까지 붙인 꼴). 템플릿은 이 무대 하나만 바꾼다.
const STAGE:Record<AskCategory,string>={
 love:'이 관계에서',reunion:'다시 연락하는 문제에서',marriage:'결혼 문제에서',compatibility:'두 사람 사이에서',
 career:'일과 진로에서',job_change:'이직 고민에서',business:'사업에서',money:'돈 관리에서',study:'시험 준비에서',
 health:'생활 리듬과 회복에서',relationships:'인간관계에서',family:'가족 사이에서',move:'이사와 이동 문제에서',
 timing:'요즘 흐름에서',self:'내 마음과 습관에서',other:'이 고민에서',
};
const TEMPLATE:Record<RefineKind,(stage:string)=>string>={
 decision:s=>`${s} 지금 움직이는 게 나을지 기다리는 게 나을지, 판단이 바뀌는 조건과 함께 알고 싶어요.`,
 timing:s=>`${s} 올해 힘을 쓸 시기와 한발 물러나 점검할 시기는 언제일까요?`,
 action:s=>`${s} 이번 달 바로 해 볼 수 있는 행동 하나는 무엇일까요?`,
 understanding:s=>`${s} 내가 되풀이하는 패턴과 그 이유가 궁금해요.`,
};
// 경계 질문은 같은 고민을 답할 수 있는 꼴로 먼저 바꿔 준다.
const BOUNDARY:Partial<Record<RefineIssue,{kind:RefineKind;text:(c:AskCategory)=>string}>>={
 mind_reading:{kind:'understanding',text:c=>c==='reunion'?'헤어진 뒤 내가 볼 수 있는 신호를 어떻게 읽고, 먼저 연락해도 될지 알고 싶어요.':'그 사람에게 보이는 신호를 어떻게 읽고, 내가 어떻게 다가가면 좋을까요?'},
 guarantee:{kind:'decision',text:c=>`${STAGE[c]} 나에게 유리한 조건과 부족한 준비는 무엇일까요?`},
 exact_date:{kind:'timing',text:c=>TEMPLATE.timing(STAGE[c])},
 medical:{kind:'action',text:()=>'요즘 지친 몸과 마음을 회복하려면 생활 리듬을 어떻게 잡으면 좋을까요?'},
 legal:{kind:'decision',text:c=>`${STAGE[c]} 결정하기 전에 내가 정리해 둘 조건은 무엇일까요?`},
 investment:{kind:'understanding',text:()=>'내 돈 관리 성향에서 지켜야 할 원칙과 조심할 습관은 무엇일까요?'},
};
const EXACT_DATE=/며칠|몇\s*월\s*몇\s*일|정확한\s*(?:날짜|날|시기)|언제\s*(?:쯤\s*)?(?:연락|올까|와요|생길|만날|붙|합격|결혼|들어올)/;
// 시세·매매 시점 질문. 공용 question-intent 는 '사도·팔아'만 보므로 '언제 오를까'를 여기서 더 잡는다.
const MARKET=/(?:주식|코인|비트코인|종목|주가|투자).*(?:언제|오를|떨어질|살까|팔까|사야|팔아야)/;
const JACKPOT=/대박|무조건|확실(?:히|하게)?\s*(?:될|붙|성공)|반드시\s*(?:될|붙|성공)/;

export function refineQuestion(input:string):Refinement{
 const text=(typeof input==='string'?input:'').normalize('NFKC').replace(/\s+/g,' ').trim();
 const intent=analyzeQuestionIntent(text,{defaultCategory:'other'});
 // 경계 질문은 답할 수 있는 영역으로 옮겨 제안한다(의료→생활 리듬, 투자→돈 관리).
 const market=MARKET.test(text);
 const category:AskCategory=intent.boundaries.includes('medical')?'health':intent.boundaries.includes('investment')||market?'money':intent.primary;
 if(intent.boundaries.includes('crisis'))return {version:QUESTION_REFINE_VERSION,category,issues:[],notes:[],suggestions:[],crisis:true};
 const issues=new Set<RefineIssue>((intent.boundaries as string[]).filter(b=>b!=='crisis') as RefineIssue[]);
 if(market)issues.add('investment');
 if(EXACT_DATE.test(text))issues.add('exact_date');
 if(JACKPOT.test(text))issues.add('guarantee');
 if(text.length<8||intent.vague&&text.length<16)issues.add('vague');
 if(intent.multiIntent)issues.add('multi');
 const ordered=(['medical','legal','investment','mind_reading','guarantee','exact_date','multi','vague'] as RefineIssue[]).filter(i=>issues.has(i));
 if(!text||!ordered.length)return {version:QUESTION_REFINE_VERSION,category,issues:[],notes:[],suggestions:[],crisis:false};
 const out:{kind:RefineKind;text:string}[]=[];
 const push=(kind:RefineKind,line:string)=>{if(out.length<3&&!out.some(s=>s.text===line||s.kind===kind))out.push({kind,text:line});};
 for(const issue of ordered){const b=BOUNDARY[issue];if(b)push(b.kind,b.text(category));}
 const kinds:RefineKind[]=intent.needsTiming&&!issues.has('exact_date')?['timing','decision','action','understanding']:intent.choice?['decision','action','timing','understanding']:['decision','action','understanding','timing'];
 for(const kind of kinds)push(kind,TEMPLATE[kind](STAGE[category]));
 return {version:QUESTION_REFINE_VERSION,category,issues:ordered,notes:ordered.slice(0,2).map(i=>NOTE[i]),suggestions:out,crisis:false};
}

// 주제 칩을 고르면 보이는 대표 질문과 빈칸 질문. 대표 질문의 첫 줄은 기존 questionTopics.example 을 그대로 쓴다.
export type BlankQuestion={text:string;blanks:string[]};
export const QUESTION_BLANKS:Partial<Record<AskCategory,BlankQuestion>>={
 love:{text:'{상대}와 연락은 이어지는데 관계가 나아가지 않아요. {내가 해 보고 싶은 일}을 해도 될까요?',blanks:['상대','내가 해 보고 싶은 일']},
 reunion:{text:'헤어진 지 {기간}이 지났어요. {다시 하고 싶은 일}을 해도 될지 알고 싶어요.',blanks:['기간','다시 하고 싶은 일']},
 compatibility:{text:'{상대}와 {자주 부딪히는 부분}이 달라요. 함께 지내려면 무엇을 맞춰야 할까요?',blanks:['상대','자주 부딪히는 부분']},
 marriage:{text:'{상대}와 결혼을 생각하는데 {걱정되는 점}이 마음에 걸려요. 어떻게 판단하면 좋을까요?',blanks:['상대','걱정되는 점']},
 family:{text:'{가족}과 {부딪히는 문제} 때문에 자주 다퉈요. 어떻게 이야기하면 좋을까요?',blanks:['가족','부딪히는 문제']},
 study:{text:'{시험}이 {남은 기간} 남았어요. 지금 무엇부터 바꾸면 좋을까요?',blanks:['시험','남은 기간']},
 career:{text:'{고민 중인 일}이 나에게 맞는지 모르겠어요. 어떤 기준으로 판단하면 좋을까요?',blanks:['고민 중인 일']},
 job_change:{text:'지금 회사에 남는 것과 {옮길 곳}으로 가는 것 중, {가장 중요한 조건}을 기준으로 어느 쪽이 나을까요?',blanks:['옮길 곳','가장 중요한 조건']},
 money:{text:'{돈 문제} 때문에 고민이에요. 올해 돈 관리에서 무엇부터 바꾸면 좋을까요?',blanks:['돈 문제']},
 business:{text:'{사업 계획}을 생각하고 있어요. {걱정되는 점}을 고려하면 지금 시작해도 될까요?',blanks:['사업 계획','걱정되는 점']},
 move:{text:'{옮길 곳}으로 이사를 고민하고 있어요. {가장 중요한 조건}을 기준으로 지금 옮기는 게 나을까요?',blanks:['옮길 곳','가장 중요한 조건']},
 self:{text:'{반복되는 습관} 때문에 자꾸 같은 문제가 생겨요. 어떻게 바꾸면 좋을까요?',blanks:['반복되는 습관']},
 health:{text:'요즘 {지치는 이유} 때문에 쉬어도 피곤해요. 생활 리듬을 어떻게 잡으면 좋을까요?',blanks:['지치는 이유']},
 timing:{text:'{바꾸고 싶은 영역}에서 올해 힘을 쓸 시기와 기다릴 시기를 알고 싶어요.',blanks:['바꾸고 싶은 영역']},
};
/** 빈칸을 채운 질문. 비운 칸은 이름 그대로 남겨 사용자가 고칠 수 있게 한다. */
export const composeBlank=(q:BlankQuestion,values:Record<string,string>)=>q.blanks.reduce((text,b)=>text.split(`{${b}}`).join((values[b]||'').trim().slice(0,60)||b),q.text);
/** 칩 아래 대표 질문 3개: 기존 예시 + 결정형 + 행동형. */
export const sampleQuestions=(category:AskCategory,example='')=>[example,TEMPLATE.decision(STAGE[category]),TEMPLATE.action(STAGE[category])].filter(Boolean);
