// 한 질문 상담(2026-12-23): 질문 하나에 3·5·7장으로 답하는 세 등급.
// 고등어 질문 상담의 장을 그대로 골라 쓰므로 근거 선택·분량·검증 계약은 기존 것을 따른다.
// 순서는 타고난 성향 → 이번 질문에서 걸리는 지점 → 답과 지금 할 행동 → (5장부터) 반복 습관 → 상황이 달라질 때 → (7장) 두 선택 비교 → 다음 순서.
// 저장된 주문은 snapshot 의 manifest·questionContract 를 읽으므로 이 표를 바꿔도 이미 산 상담은 달라지지 않는다.
import type {DomainId} from '../shared/contracts';
import {timingSelectors} from '../consultation-layout';
import {questionManifest} from './question-policy';

export const ONE_QUESTION_VERSION='one-question-20261223';
export const ONE_QUESTION_PLANS={
 core:{name:'핵심 상담',chapters:3,followups:0,priceKRW:3000},
 flow:{name:'흐름 상담',chapters:5,followups:1,priceKRW:5000},
 deep:{name:'심층 상담',chapters:7,followups:2,priceKRW:10000},
} as const;
export type OneQuestionPlan=keyof typeof ONE_QUESTION_PLANS;
export const ONE_QUESTION_PLAN_IDS=Object.keys(ONE_QUESTION_PLANS) as OneQuestionPlan[];
export const isOneQuestionPlan=(value:unknown):value is OneQuestionPlan=>typeof value==='string'&&Object.hasOwn(ONE_QUESTION_PLANS,value);
export const oneQuestionFeatureKey=(plan:OneQuestionPlan)=>`yeongnyangi-one-question-${plan}`;
/** 총 질문 횟수 = 첫 질문 1회 + 이어 묻기. */
export const oneQuestionTurns=(plan:OneQuestionPlan)=>1+ONE_QUESTION_PLANS[plan].followups;

type Manifest=ReturnType<typeof questionManifest>;
type Chapter=Manifest[number];
const FIRST_STEP=' 끝에는 오늘 바로 할 수 있는 행동 하나와 멈출 조건을 적는다. 보낼 말을 묻는 질문이면 그대로 쓸 수 있는 한 문장을 예시로 든다.';
const COMPARE_TITLE='두 선택을 나란히 놓고 보기';
const COMPARE='질문에 담긴 두 선택을 실제 근거로 나란히 비교한다. 선택지가 적혀 있지 않으면 지금 움직이는 쪽과 조금 더 기다리는 쪽을 비교한다. 선택마다 잘 맞는 조건, 치르게 될 부담, 되돌릴 수 있는지를 설명하고 앞 장의 답을 되풀이하지 않는다.';
const split=(range:[number,number],share:number)=>range.map(n=>Math.ceil(n*share)) as [number,number];

const YEONI_ANSWER=' 첫 문장에서 질문에 바로 답하고, 그렇게 보는 저장된 근거 두세 가지를 쉬운 말로 풀어 이유를 밝힌 뒤, 결론이 달라지는 조건을 적고, 오늘 할 행동 하나로 맺는다. 할지 말지를 물으면 어느 쪽인지, 왜를 물으면 가장 큰 원인이 무엇인지, 어떻게를 물으면 무엇부터 할지를 첫 문장에 담는다. 근거가 엇갈리면 양쪽 모두 맞다고 쓰지 않고 더 강한 근거가 가리키는 쪽을 고른 까닭을 밝힌다. 상대의 속마음, 연락이 올 날짜, 합격, 수익, 건강 상태는 정해진 사실처럼 쓰지 않는다. 의료·법률·투자 결정은 대신 내리지 않고 확인할 곳과 기준을 알려 준다.';
const YEONI_TIMED=' 언제를 물으면 계산된 시기 근거에 있는 구간으로 답하고, 근거에 없는 날짜는 만들지 않는다. 앞 장에서 푼 흐름은 되풀이하지 않고 이번 질문에 닿는 부분만 쓴다.';
const YEONI_UNTIMED=' 언제를 물으면 날짜나 달을 지어내지 않고, 움직여도 좋은 조건과 기다려야 할 신호로 답한다.';

export function oneQuestionManifest(domain:DomainId,plan:OneQuestionPlan,...rest:Parameters<typeof questionManifest> extends [any,any,...infer R]?R:never):Manifest{
 const base=questionManifest(domain,'mackerel',...rest);
 const role=(name:string)=>base.filter(chapter=>chapter.layoutRole===name);
 const [nature,habit]=role('foundation'),[why,shift]=role('question'),[answer]=role('answer'),[sequence]=role('synthesis');
 if(!nature||!habit||!why||!shift||!answer||!sequence)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const answerSections=answer.sections,whySections=why.sections,whyFocus=why.focus,whyChars=why.targetChars;
 if(!answerSections||!whySections||!whyFocus||!whyChars)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const direct:Chapter={...answer,sections:answerSections.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+FIRST_STEP}:section)};
 const evidence=whySections.find(section=>section.id==='evidence');
 if(!evidence)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const compare:Chapter={...why,id:'question-detail-6',key:'question-6',title:COMPARE_TITLE,focus:COMPARE_TITLE+whyFocus.slice(why.title.length),
  sections:[{...evidence,id:'compare',title:'두 선택의 차이',instruction:COMPARE,targetChars:split(whyChars,.65)},{...evidence,targetChars:split(whyChars,.35)}]};
 return [nature,why,direct,habit,shift,compare,sequence].slice(0,ONE_QUESTION_PLANS[plan].chapters).map((chapter,ordinal)=>({...chapter,ordinal}));
}

/** 연이의 한 질문(2026-12-28): 장 구성은 같고, 답 장만 현재 대운·대한·다샤까지 읽어 답 → 이유 → 달라지는 조건 → 오늘 할 행동 순서로 쓴다. */
export function yeoniQuestionManifest(...args:Parameters<typeof oneQuestionManifest>):Manifest{
 const [domain,,decision]=args,timing=timingSelectors[domain];
 // 옮겨 가는 시기를 묻는 질문은 questionTiming 이 같은 주기를 이미 담는다.
 const added=decision.horizon==='transition'?[]:(timing||[]).map(selector=>domain==='saju'&&selector==='majorLuck'?'majorLuck.currentCycle':selector);
 return oneQuestionManifest(...args).map(chapter=>chapter.layoutRole!=='answer'?chapter:{...chapter,
  factSelectors:{...chapter.factSelectors,[domain]:[...new Set([...(chapter.factSelectors?.[domain]||[]),...added])]},
  sections:chapter.sections?.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+YEONI_ANSWER+(timing?YEONI_TIMED:YEONI_UNTIMED)}:section)});
}
