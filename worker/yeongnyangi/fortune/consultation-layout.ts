import type {Theme} from './book-contracts';
import type {DomainId} from './shared/contracts';

// D7 chapter roles shared by single-system question consultations (question-policy.ts) and fusion-book-v2
// (reading-manifest.ts). Data only: budgets live in consultation-budget.ts, gating in reading-policy.ts.
export type LayoutTopic='work'|'money'|'love'|'relationship'|'luck'|'healing'|'self';
export type LayoutSection={id:string;title:string;instruction:string};
export type LayoutStep={key:string;title:string;theme:Theme;timing?:boolean;sections:LayoutSection[]};
import {s,NO_TIMING,questionOutlines as sharedQuestionOutlines} from './question-outlines.js';
export {questionChecklist} from './question-outlines.js';
export const questionOutlines=sharedQuestionOutlines as Record<LayoutTopic,LayoutStep[]>;
questionOutlines.healing=questionOutlines.luck;

/** Areas outside the question. `topics` lists the question topics the area would merely repeat. */
export const bonusAreas:{id:string;title:string;theme:Theme;topics:LayoutTopic[];instruction:string}[]=[
 {id:'money',title:'재물',theme:'wealth',topics:['money'],instruction:'수입·지출·자원 관리의 근거를 설명한다.'},
 {id:'work',title:'일과 적성',theme:'career',topics:['work'],instruction:'일하는 방식과 역할의 근거를 설명한다.'},
 {id:'health',title:'건강 리듬과 회복',theme:'self',topics:['healing','luck'],instruction:'활동과 휴식의 리듬, 소진 신호를 설명한다. 질병을 판단하지 않는다.'},
 {id:'growth',title:'마음과 성장',theme:'self',topics:['self'],instruction:'배움·성장·마음의 여유의 근거를 설명한다.'},
 {id:'love',title:'연애와 인연',theme:'love',topics:['love','relationship'],instruction:'끌림과 관계 방식의 근거를 설명한다.'},
 {id:'people',title:'가족과 사람 사이',theme:'relations',topics:['relationship','love'],instruction:'가족·동료·친구와의 협력과 경계의 근거를 설명한다.'},
];
export const BONUS_TITLE='질문 밖에서 보이는 흐름';

/** Timing units per system; astrology only with computed transits, tarot only with extra spread positions. */
export const timingUnits:Record<DomainId,string>={
 saju:'대운·세운·월운',ziwei:'대한·유년',vedic:'마하다샤·안타르다샤',astrology:'계산된 트랜짓·프로그레션 근거(있을 때만)',sukuyo:'계산된 시기 근거(있을 때만)',tarot:'스프레드에 저장된 자리(사건 날짜가 아니다)',
};
/** Tuna: the twelve life-wide chapters. Fusion uses the same rows as cross-system comparisons. */
export const lifeRows:LayoutStep[]=[
 {key:'life-nature',title:'성향이 삶 전체에 미치는 영향',theme:'self',sections:[s('life-nature-arc','삶의 큰 줄기','기본 장의 기질 설명을 반복하지 않는다. 그 성향이 일·관계·돈·건강에 걸쳐 만드는 공통된 흐름을 설명한다.'),s('life-nature-turn','성향을 쓰는 방향','같은 성향을 강점으로 쓰는 장면과 부담이 되는 장면을 비교한다.')]},
 {key:'life-money',title:'재물',theme:'wealth',sections:[s('life-money-way','돈을 버는 방식과 모으는 방식','재물 근거로 수입과 축적의 방식을 설명한다.'),s('life-money-care','재물에서 조심할 점','손실이 반복되기 쉬운 패턴과 기준을 제시한다.')]},
 {key:'life-work',title:'직업과 적성',theme:'career',sections:[s('life-work-fit','잘 맞는 일과 역할','근거에서 읽히는 적성과 역할을 설명한다.'),s('life-work-grow','오래 성장하는 방법','일에서 오래 성장하기 위한 환경과 습관을 제시한다.')]},
 {key:'life-love',title:'연애와 결혼',theme:'love',sections:[s('life-love-way','사랑의 방식','근거에서 읽히는 끌림과 친밀감의 방식을 설명한다.'),s('life-love-long','오래 함께하기 위한 조건','장기적인 관계와 결혼 생활에서 합의할 기준을 제시한다.')]},
 {key:'life-people',title:'가족과 대인 관계',theme:'relations',sections:[s('life-people-bond','가족과의 관계','가족 안에서의 역할과 기대를 설명한다.'),s('life-people-circle','사람 사이의 협력과 경계','동료·친구와의 협력 방식과 지킬 경계를 설명한다.')]},
 {key:'life-health',title:'건강 리듬',theme:'self',sections:[s('life-health-rhythm','에너지의 리듬','활동과 휴식의 리듬을 설명한다. 질병을 판단하지 않는다.'),s('life-health-care','소진을 막는 습관','소진 신호와 회복 습관을 구체적으로 제시한다.')]},
 {key:'life-decade',title:'10년 주기의 흐름',theme:'timing',timing:true,sections:[s('life-decade-now','지금의 10년','저장된 장기 시기 근거로 현재 주기의 과제를 설명한다. '+NO_TIMING),s('life-decade-next','다음 10년의 준비','다음 장기 주기와 전환 준비를 설명한다. 지원되지 않는 시기는 만들지 않는다.')]},
 {key:'life-year',title:'올해의 월별 흐름',theme:'timing',timing:true,sections:[s('life-year-months','올해의 구간별 흐름','저장된 올해·월별 근거가 있는 구간만 순서대로 설명한다. 근거 없는 달은 만들지 않는다. '+NO_TIMING),s('life-year-focus','올해 힘을 실을 일','올해의 흐름에서 우선할 일과 줄일 일을 제시한다.')]},
 {key:'life-next-year',title:'내년 예고',theme:'timing',timing:true,sections:[s('life-next-year-flow','내년의 흐름','저장된 내년 근거가 있을 때만 올해와 달라지는 점을 설명한다. '+NO_TIMING),s('life-next-year-ready','올해 안에 준비할 것','내년을 위해 올해 남은 기간에 준비할 것을 제시한다.')]},
 {key:'life-strength',title:'강점을 활용하는 법',theme:'action',sections:[s('life-strength-use','삶에서 강점을 쓰는 자리','강점이 가장 잘 쓰이는 영역과 장면을 설명한다.'),s('life-strength-plan','강점을 키우는 계획','강점을 키우는 구체적인 연습을 제시한다.')]},
 {key:'life-caution',title:'주의할 시기',theme:'timing',timing:true,sections:[s('life-caution-when','조심할 구간','저장된 근거로 부담이 커지기 쉬운 구간과 영역을 설명한다. '+NO_TIMING),s('life-caution-how','그때의 대처','피할 행동과 대신 할 행동을 짝지어 제시한다.')]},
 {key:'life-remedy',title:'운을 여는 실행',theme:'action',sections:[s('life-remedy-habit','운을 돕는 생활 습관','근거에서 부족하거나 과한 부분을 보완하는 생활 습관을 제시한다. 치료 효능을 주장하지 않는다.'),s('life-remedy-start','오늘 시작할 한 가지','바로 시작할 행동 하나와 확인 질문을 제시한다.')]},
];
/** Tuna only: replaces '올해의 월별 흐름' in the question book with the next twelve months, one line a month. */
export const tunaRoadmapRow:LayoutStep={key:'tuna-roadmap',title:'앞으로 12개월 로드맵',theme:'timing',timing:true,sections:[
 s('tuna-roadmap-table','12개월 월별 흐름표','이번 달부터 12개월을 한 달에 한 줄씩 「YYYY년 M월 · 그달의 저장된 근거(월운 간지·유년·다샤 등 실제 값) · 흐름 한 줄 · 그달에 할 일」 형식으로 순서대로 쓴다. 저장된 월 근거가 없는 달은 근거가 있는 연·장기 주기 근거로 묶어 그렇다고 밝히고 월 단위 사건을 만들지 않는다. '+NO_TIMING),
 s('tuna-roadmap-actions','구간별 실행 처방','12개월을 2~4개 구간으로 나눠 구간마다 사용자의 질문과 연결된 우선할 행동·줄일 행동·점검 기준을 짝지어 제시한다.')]};
/** Current-flow guidance added to every foundation chapter (D7: basics always include the current period). */
export const currentFlowGuide:Record<DomainId,string>={
 saju:'저장된 현재 대운과 올해 세운이 원국과 만나는 방식을 쉬운 말로 설명한다. 대운이 바뀌는 해가 근거에 있으면 함께 밝힌다. 대운은 label(간지 대운 · YYYY년 M월 무렵부터 (만 N세, 대운수 N))로 부르고 세는 나이로 "N세 대운"이라 쓰지 않는다.',
 ziwei:'저장된 현재 대한과 올해 유년이 명궁·사화와 만나는 방식을 설명한다. 생년·대한·유년의 사화를 혼동하지 않는다.',
 vedic:'저장된 현재 마하다샤와 안타르다샤가 라그나·달과 어떻게 연결되는지 설명한다. 사주의 대운 용어를 쓰지 않는다.',
 astrology:'계산된 트랜짓·프로그레션 근거가 있을 때만 현재 흐름을 설명한다. 없으면 출생 배치로 시기를 예측하지 않고, 지금 고민에 성향이 드러나는 방식을 설명한다.',
 sukuyo:'계산된 시기 근거가 있을 때만 현재 흐름을 설명한다. 없으면 지금 관계에서 리듬이 드러나는 방식을 설명한다.',
 tarot:'카드에 비친 지금의 마음과 태도가 질문의 흐름에 어떻게 이어지는지 설명한다. 사건 날짜를 만들지 않는다.',
};
/** Calculated timing selectors that foundation, bonus and life chapters read. */
export const timingSelectors:Partial<Record<DomainId,string[]>>={
 saju:['majorLuck','yearlyLuck','monthlyLuck'],ziwei:['majorLuck','yearlyTimeline'],vedic:['vimshottariDasha'],
};
