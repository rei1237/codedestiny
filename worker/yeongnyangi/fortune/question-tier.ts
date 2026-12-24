import type {ChapterSpec} from './book-contracts';
import type {DomainId, PackageId} from './shared/contracts';
import {assignBaseChapters} from './base-chapters';

// 등급별 질문 계층 계약(2026-12-03). 장 수·추가 질문 수·가격·예산은 그대로이고, 질문 답의 깊이와 등급별 추가 장의
// 역할만 질문 계층 축으로 다시 정한다. 플래그가 꺼져 있으면 manifest·snapshot 은 이전과 바이트 단위로 같다.
// 2026-12-03 사용자 지시로 켬(새 주문부터). 운영 반영은 별도 배포 승인. 저장된 주문은 자기 manifest 의 questionTier 유무를 그대로 읽는다.
export const QUESTION_TIER_VERSION='question-tier-20261203';
export const QUESTION_TIER_V2_ENABLED=true;

type Depth={layer:string;answer:string;roles:Record<string,string>};
const MACKEREL:Depth={layer:'결론·근거 1·올해·첫 행동',
 answer:'질문에 대한 결론을 먼저 한 문장으로 말하고, 가장 강한 근거 하나를 판단 패킷에서 골라 설명한다. 시기는 올해 안만 다루고, 바로 해 볼 첫 행동 하나로 맺는다. 선택지 비교·월별 계획·장기 흐름은 다루지 않는다.',roles:{}};
const SALMON:Depth={layer:'근거 3·반례·월별·선택지 비교',
 answer:'결론을 먼저 말하고 서로 다른 근거 세 가지로 뒷받침한다. 결론이 달라지는 반례 조건 하나를 밝힌다. 올해 안의 흐름은 월 근거가 있는 달만 월별로 짚는다. 실행 방안은 2~3개 선택지를 같은 기준으로 비교한다.',
 roles:{'life-choices':'질문 계층: 질문 속 선택지 2~3개를 시간·돈·관계·회복이라는 같은 기준으로 비교하고 어떤 조건에서 무엇이 나은지 밝힌다.'}};
const FLOUNDER:Depth={layer:'연어 + 이해관계자 비교·판단 변경 신호',
 answer:SALMON.answer+' 질문에 얽힌 사람(상대·가족·동료)의 입장을 같은 기준으로 비교하고, 지금의 결론을 바꿔야 할 현실 신호를 밝힌다.',
 roles:{...SALMON.roles,
  'life-conversation':'질문 계층: 질문에 얽힌 사람과 나눌 대화를 다룬다. 상대 입장을 단정하지 않고 확인할 질문으로 쓴다.',
  'life-signals':'질문 계층: 질문의 결론을 바꿔야 할 관찰 가능한 신호와 그때 바꿀 선택을 짝지어 제시한다.'}};
const TUNA:Depth={layer:'광어 + 대운 10년·다음 대운·월별 작전·재점검',
 answer:FLOUNDER.answer+' 계산된 현재 대운(또는 체계의 현재 주기) 10년과 다음 주기가 이 질문에 주는 조건 차이를 짚는다. 월별 작전과 재점검 항목은 뒤 장에 맡긴다고 짧게 안내한다.',
 roles:{...FLOUNDER.roles,
  'life-decade':'질문 계층: 현재 대운(주기) 10년과 다음 대운이 이 질문의 선택에 주는 조건 차이를 비교한다. 계산된 주기만 쓴다.',
  'life-roadmap':'질문 계층: 질문을 위한 12개월 월별 작전을 짠다. 월 근거가 있는 달만 길흉을 붙이고, 나머지 달은 실행·점검 계획으로 표시한다.',
  'life-review':'질문 계층: 질문의 결론을 다시 점검할 체크리스트(시점·확인할 사실·유지/수정/중단 기준)를 만든다.'}};
const CROSS:Depth={layer:'참치 + 체계 교차 확인',
 answer:TUNA.answer+' 체계마다 이 질문의 판단이 일치하는 곳과 엇갈리는 곳을 나눈다. 공유된 관측은 독립 증거로 두 번 세지 않는다.',
 roles:{...TUNA.roles,
  'life-comparison':'질문 계층: 이 질문에 대해 체계별 판단이 일치하는 곳과 엇갈리는 곳을 표처럼 나누어 설명한다.',
  'life-disagreement':'질문 계층: 이 질문에서 체계 판단이 엇갈리는 이유와 현실에서 어느 쪽인지 가려낼 조건을 제시한다.'}};
export const QUESTION_TIER_DEPTH:Record<PackageId,Depth>={mackerel:MACKEREL,salmon:SALMON,flounder:FLOUNDER,tuna:TUNA,assorted:CROSS,omakase:CROSS};

const REFER='질문의 결론은 질문 답 장이 맡는다. 이 장은 결론을 반복하지 않고, 필요하면 앞 장을 짧게 가리킨 뒤 이 장의 고유 내용으로 넘어간다.';
// 실호출(2026-12-03) 참치 답 장이 목표 약 2,500~3,200자에 1,031자로 끝났다. life 장은 하한이 0이라 프롬프트에 하한 0이 실리고
// 간결 판독 지시(분량보다 판단)와 겹쳐 모델이 짧게 멈췄다. 질문 계층 장만 장·소절 하한을 목표 하한의 80%로 둔다(원칙 17).
// 하한은 manifest 를 바꾸지 않고 프롬프트의 lengthContract·sectionContract 에만 싣는다(questionTierLengthContract).
// 메뉴 장의 편집 하한·융합 장의 하한 0·전달 바닥(chapterDeliveryFloor)·엄격 검증은 그대로다.
// 하한은 프롬프트 계약이다. 분량만으로 재생성하거나 전달을 막지 않는다(delivery.ts fallback, chapter-delivery-contract.js).
export const QUESTION_TIER_MINIMUM_RATIO=.8;
const LENGTH='질문 계층 항목을 빠짐없이 다루면 목표 분량이 된다. 소절마다 sectionContract의 minimumChars 이상을 새 판단·근거·조건·행동으로 채우고, 짧게 끝내거나 같은 말을 되풀이해 늘리지 않는다.';
export const questionTierFloor=(target:readonly number[]|undefined)=>Math.floor((target?.[0]||0)*QUESTION_TIER_MINIMUM_RATIO);
const JUDGEMENT='사주 근거는 sajuJudgement 의 판단(원국·궁위·패턴·합충·운)을 따르고, 근거를 말한 뒤 장면·판단·행동 순서로 풀며 전문 용어는 처음 한 번만 쉬운 말로 푼다. 신살만으로 결론을 내리지 않고, ‘~하는 것이 중요해요’ 같은 양식 문장을 되풀이하지 않는다.';

// monthRows (2026-12-25): new tuna orders under the billed input budget pin carry the month clash rows only where a chapter chose monthly luck (chapter-facts.ts).
type Options={domain:DomainId|'fusion';kindId?:string;asOf:string;enabled?:boolean;monthRows?:boolean};
/** 새 준비 전용. 플래그가 꺼져 있으면 rows 를 그대로 돌려준다. */
export function withQuestionTier(rows:ChapterSpec[],tier:PackageId,{domain,kindId,asOf,enabled=QUESTION_TIER_V2_ENABLED,monthRows=false}:Options):ChapterSpec[]{
 if(!enabled||!rows.length)return rows;
 const depth=QUESTION_TIER_DEPTH[tier];
 if(!depth)return rows;
 const answerIndex=Math.max(0,rows.findIndex(r=>r.layoutRole==='answer'));
 return assignBaseChapters(rows,domain,kindId).map((row,i)=>{
  const role=i===answerIndex?depth.answer:(row.key&&depth.roles[row.key])||(rows.length>1?REFER:'');
  const saju=row.systems?.includes('saju')||domain==='saju';
  return {...row,questionTier:{version:QUESTION_TIER_VERSION,asOf,tier,layer:depth.layer,...(monthRows&&tier==='tuna'?{monthRows:'chosen' as const}:{})},
   focus:[row.focus,role,saju?JUDGEMENT:'',LENGTH].filter(Boolean).join(' ')};
 });
}
export const hasQuestionTier=(rows:ChapterSpec[])=>rows.some(r=>r.questionTier?.version===QUESTION_TIER_VERSION);

// 주문 화면 등급 비교(해요체). 같은 질문에 등급마다 답이 어떻게 달라지는지만 보여 주고 결제를 재촉하지 않는다.
export const QUESTION_TIER_INTRO='같은 질문이라도 등급마다 답의 깊이와 기간이 달라요.';
export const QUESTION_TIER_COPY:Record<PackageId,string>={
 mackerel:'결론과 가장 강한 근거 하나, 올해 안의 흐름, 바로 해 볼 첫 행동 하나',
 salmon:'근거 세 가지와 결론이 달라지는 조건, 올해의 월별 흐름, 선택지 2~3개 비교',
 flounder:'연어에 더해 얽힌 사람들의 입장 비교와 판단을 바꿀 신호',
 tuna:'광어에 더해 지금 대운 10년과 다음 대운, 월별 작전, 다시 점검할 목록',
 assorted:'참치에 더해 두 체계가 같은 답을 내는 곳과 엇갈리는 곳',
 omakase:'참치에 더해 여섯 체계가 같은 답을 내는 곳과 엇갈리는 곳',
};

type LengthRow={questionTier?:unknown;minimumChars?:number;targetChars?:readonly number[];sections?:readonly {minimumChars?:number;targetChars?:readonly number[]}[]};
// 질문 계층 장의 프롬프트 분량 계약. 계약이 없는 장은 그대로 돌려준다.
export function questionTierLengthContract<T extends LengthRow>(chapter:T):{minimum:number;sections:T['sections']}{
 if(!chapter.questionTier)return {minimum:chapter.minimumChars||0,sections:chapter.sections};
 return {minimum:Math.max(chapter.minimumChars||0,questionTierFloor(chapter.targetChars)),
  sections:(chapter.sections?.map(section=>({...section,minimumChars:Math.max(section.minimumChars||0,questionTierFloor(section.targetChars))})) as T['sections'])};
}
