// 한 질문 상담(2026-12-23): 질문 하나에 3·5·7장으로 답하는 세 등급.
// 고등어 질문 상담의 장을 그대로 골라 쓰므로 근거 선택·분량·검증 계약은 기존 것을 따른다.
// 순서는 타고난 성향 → 이번 질문에서 걸리는 지점 → 답과 지금 할 행동 → (5장부터) 반복 습관 → 상황이 달라질 때 → (7장) 두 선택 비교 → 다음 순서.
// 저장된 주문은 snapshot 의 manifest·questionContract 를 읽으므로 이 표를 바꿔도 이미 산 상담은 달라지지 않는다.
import type {DomainId} from '../shared/contracts';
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
