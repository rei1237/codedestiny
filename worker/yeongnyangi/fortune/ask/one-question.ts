// 한 질문 상담(2026-12-23): 질문 하나에 3·4·5장으로 답하는 세 등급.
// 2026-12-28 사용자 결정: 장 수와 분량은 언제나 영냥이가 더 많다. 영냥이 최저 등급인 고등어가 7장(타로 6장)이라 여기서는 5장이 상한이다.
// 고등어 질문 상담의 장을 그대로 골라 쓰므로 근거 선택·분량·검증 계약은 기존 것을 따른다.
// 순서는 타고난 성향 → 이번 질문에서 걸리는 지점 → 답과 지금 할 행동 → (4장부터) 상황이 달라질 때 → (5장) 다음 순서.
// 저장된 주문은 snapshot 의 manifest·questionContract 를 읽으므로 이 표를 바꿔도 이미 산 상담은 달라지지 않는다.
import type {DomainId} from '../shared/contracts';
import {timingSelectors} from '../consultation-layout';
import {questionManifest} from './question-policy';

export const ONE_QUESTION_VERSION='one-question-20261228';
export const ONE_QUESTION_PLANS={
 core:{name:'핵심 상담',chapters:3,followups:0,priceKRW:3000},
 flow:{name:'흐름 상담',chapters:4,followups:1,priceKRW:5000},
 deep:{name:'심층 상담',chapters:5,followups:2,priceKRW:10000},
} as const;
/** 연이 이어 묻기 답 하나의 목표 분량. 안내일 뿐이며 이보다 짧거나 길어도 답을 막지 않는다. */
export const ONE_QUESTION_FOLLOWUP_TARGET=[700,1000] as const;
export type OneQuestionPlan=keyof typeof ONE_QUESTION_PLANS;
export const ONE_QUESTION_PLAN_IDS=Object.keys(ONE_QUESTION_PLANS) as OneQuestionPlan[];
export const isOneQuestionPlan=(value:unknown):value is OneQuestionPlan=>typeof value==='string'&&Object.hasOwn(ONE_QUESTION_PLANS,value);
export const oneQuestionFeatureKey=(plan:OneQuestionPlan)=>`yeongnyangi-one-question-${plan}`;
/** 총 질문 횟수 = 첫 질문 1회 + 이어 묻기. */
export const oneQuestionTurns=(plan:OneQuestionPlan)=>1+ONE_QUESTION_PLANS[plan].followups;

type Manifest=ReturnType<typeof questionManifest>;
type Chapter=Manifest[number];
const FIRST_STEP=' 끝에는 오늘 바로 할 수 있는 행동 하나와 멈출 조건을 적는다. 보낼 말을 묻는 질문이면 그대로 쓸 수 있는 한 문장을 예시로 든다.';

const YEONI_ANSWER=' 첫 문장에서 질문에 바로 답하고, 그렇게 보는 저장된 근거 두세 가지를 쉬운 말로 풀어 이유를 밝힌 뒤, 결론이 달라지는 조건을 적고, 오늘 할 행동 하나로 맺는다. 할지 말지를 물으면 어느 쪽인지, 왜를 물으면 가장 큰 원인이 무엇인지, 어떻게를 물으면 무엇부터 할지를 첫 문장에 담는다. 근거가 엇갈리면 양쪽 모두 맞다고 쓰지 않고 더 강한 근거가 가리키는 쪽을 고른 까닭을 밝힌다. 상대의 속마음, 연락이 올 날짜, 합격, 수익, 건강 상태는 정해진 사실처럼 쓰지 않는다. 의료·법률·투자 결정은 대신 내리지 않고 확인할 곳과 기준을 알려 준다.';
const YEONI_TIMED=' 언제를 물으면 계산된 시기 근거에 있는 구간으로 답하고, 근거에 없는 날짜는 만들지 않는다. 앞 장에서 푼 흐름은 되풀이하지 않고 이번 질문에 닿는 부분만 쓴다.';
const YEONI_UNTIMED=' 언제를 물으면 날짜나 달을 지어내지 않고, 움직여도 좋은 조건과 기다려야 할 신호로 답한다.';

/** 새 연이 한 질문 주문의 모든 장에 붙는 표시. 저장된 옛 주문과 영냥이 상담에는 없다. */
export const YEONI_ANSWER_VERSION='yeoni-answer-20261230';
const YEONI_BASIS:Record<DomainId,string>={
 saju:'일간, 이번 질문에 닿는 합이나 충, 지금 지나는 대운',
 ziwei:'명궁의 주성, 이번 질문에 닿는 궁이나 사화, 지금 지나는 대한',
 vedic:'라그나, 달의 나크샤트라, 지금 지나는 다샤',
 astrology:'태양·달·상승 별자리, 이번 질문에 닿는 행성의 각도',
 sukuyo:'본명숙의 이름과 그 숙이 가진 성질',
 tarot:'뽑힌 카드의 이름과 그 카드가 놓인 자리',
};
/** 답 장의 요청 맨 끝에 놓는 규칙. 앞의 공통 문단 순서와 "용어는 최소로"가 답과 근거를 밀어내지 않게 한다. */
export function yeoniAnswerContract(domain:DomainId){return {
 priority:'이 장에서는 이 규칙이 readingDepth의 문단 순서, 공감을 먼저 전하라는 지시, 전문 용어를 줄이라는 지시보다 먼저다. 문단 수와 분량은 그대로 지킨다.',
 firstSentence:'meaning 소절 첫 문단의 첫 문장은 손님 질문에 대한 결론이다. 할지 말지를 물으면 "네, …해 보세요"나 "지금은 …하지 않는 편이 좋아요"처럼 어느 쪽인지, 언제를 물으면 근거에 있는 시기나 움직일 조건을, 왜를 물으면 가장 큰 원인을, 어떻게를 물으면 가장 먼저 할 일을 말한다. 짧고 분명한 한 문장으로 쓰고 예시는 그대로 베끼지 않는다. 손님의 상황을 되풀이하는 말, 위로, 성향 설명, 풀이 예고로 시작하지 않는다. 공감은 그다음 문장부터 전한다. 조건은 결론을 말한 뒤에 붙인다.',
 summary:'summary와 questionAnswers도 같은 결론을 말하고 서로 어긋나지 않는다.',
 evidence:`결론의 이유로 calculatedData에 실제로 있는 근거 두세 가지를 이름 그대로 부르고, 바로 이어 쉬운 말로 무슨 뜻인지와 이번 질문에 어떻게 닿는지 푼다. 이 운세에서 먼저 볼 근거는 ${YEONI_BASIS[domain]}이다. 없는 근거는 만들지 말고 있는 것만 쓴다. 근거가 한 가지뿐이면 그 한 가지를 깊게 푼다. 이름만 늘어놓지 않으며, 본문에서 부른 근거의 id는 sources에도 넣는다.`,
 split:'meaning에서는 결론과 가장 강한 근거 하나, 달라지는 조건, 오늘 할 행동을 쓴다. evidence 소절에서는 나머지 근거를 하나씩 풀고 meaning에서 한 말을 되풀이하지 않는다.',
};}

export function oneQuestionManifest(domain:DomainId,plan:OneQuestionPlan,...rest:Parameters<typeof questionManifest> extends [any,any,...infer R]?R:never):Manifest{
 const base=questionManifest(domain,'mackerel',...rest);
 const role=(name:string)=>base.filter(chapter=>chapter.layoutRole===name);
 const [nature]=role('foundation'),[why,shift]=role('question'),[answer]=role('answer'),[sequence]=role('synthesis');
 if(!nature||!why||!shift||!answer||!sequence)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const answerSections=answer.sections;
 if(!answerSections)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const direct:Chapter={...answer,sections:answerSections.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+FIRST_STEP}:section)};
 return [nature,why,direct,shift,sequence].slice(0,ONE_QUESTION_PLANS[plan].chapters).map((chapter,ordinal)=>({...chapter,ordinal}));
}

/** 연이의 한 질문(2026-12-28): 장 구성은 같고, 답 장만 현재 대운·대한·다샤까지 읽어 답 → 이유 → 달라지는 조건 → 오늘 할 행동 순서로 쓴다. */
export function yeoniQuestionManifest(...args:Parameters<typeof oneQuestionManifest>):Manifest{
 const [domain,,decision]=args,timing=timingSelectors[domain];
 // 옮겨 가는 시기를 묻는 질문은 questionTiming 이 같은 주기를 이미 담는다.
 const added=decision.horizon==='transition'?[]:(timing||[]).map(selector=>domain==='saju'&&selector==='majorLuck'?'majorLuck.currentCycle':selector);
 return oneQuestionManifest(...args).map(chapter=>({...chapter,answerVersion:YEONI_ANSWER_VERSION})).map(chapter=>chapter.layoutRole!=='answer'?chapter:{...chapter,
  factSelectors:{...chapter.factSelectors,[domain]:[...new Set([...(chapter.factSelectors?.[domain]||[]),...added])]},
  sections:chapter.sections?.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+YEONI_ANSWER+(timing?YEONI_TIMED:YEONI_UNTIMED)}:section)});
}
