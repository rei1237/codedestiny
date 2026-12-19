import {consultationSafetyMessages} from '../../../lib/fortune/toss-consultation-safety.mjs';
import {questionScopes} from '../../../worker/yeongnyangi/fortune/ask/question-policy';
export const birthSystems=[{id:'saju',name:'사주'},{id:'astrology',name:'서양 점성술'},{id:'ziwei',name:'자미두수'},{id:'vedic',name:'베다점'},{id:'sukuyo',name:'숙요점'},{id:'tarot',name:'타로'}] as const;
const depths=[
  {fish:'mackerel',name:'한 가지 고민',tag:'지금의 상황과 나의 패턴',description:questionScopes.mackerel},
  {fish:'salmon',name:'선택과 준비',tag:'선택의 조건 살펴보기',description:questionScopes.salmon},
  {fish:'flounder',name:'두 사람의 관계',tag:'관계의 속도와 차이',description:questionScopes.flounder},
  {fish:'tuna',name:'장기 흐름과 전환',tag:'변화를 준비하는 기준',description:questionScopes.tuna},
] as const;
// Current question policy offers long-period transitions only for these three systems.
const systemReadings=birthSystems.flatMap(system=>depths.filter(depth=>depth.fish!=='tuna'||['saju','ziwei','vedic'].includes(system.id)).map(depth=>({...depth,id:`${system.id}_${depth.fish}`,domain:system.id,systemName:system.name,name:`${system.name} ${depth.name}`})));
export const consultationServices=[
 {id:'yeongnyangi',name:'영냥이',description:'계산 근거와 질문을 차근차근 살펴보는 상담'},
 {id:'yeoni',name:'연이 · 꽃빛 상담실',description:'마음과 관계를 다정한 편지처럼 풀어보는 상담'},
 {id:'neo',name:'네오 · 별빛 전략실',description:'고민의 판세를 읽고 현실적인 행동을 정리하는 상담'},
] as const;
export const readings=consultationServices.flatMap(service=>systemReadings.map(reading=>({
 ...reading,serviceId:service.id,serviceName:service.name,
 productId:service.id==='yeongnyangi'?reading.id:'chat_'+reading.id,
 id:service.id==='yeongnyangi'?reading.id:service.id+':chat_'+reading.id,
})));
export function selectionFor(serviceId:string,domain:string,fish:string){
 return readings.find(item=>item.serviceId===serviceId&&item.domain===domain&&item.fish===fish)?.id;
}
export const questions=[
  {title:'지금 이직해도 괜찮을까',topic:'job_change',hint:'일하는 방식과 변화의 흐름'},
  {title:'내 일과 돈의 흐름은 어떨까',topic:'money',hint:'재능, 자원과 선택의 기준'},
  {title:'나는 어떤 관계에서 편안할까',topic:'love',hint:'나의 관계 패턴과 소통 방식'},
  {title:'요즘 내 마음은 왜 이럴까',topic:'self',hint:'현재의 흐름과 작은 실천'},
];
export const cities=[
  {label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'},
  {label:'부산',lat:35.1796,lng:129.0756,tz:'Asia/Seoul'},
  {label:'대구',lat:35.8714,lng:128.6014,tz:'Asia/Seoul'},
  {label:'인천',lat:37.4563,lng:126.7052,tz:'Asia/Seoul'},
  {label:'광주',lat:35.1595,lng:126.8526,tz:'Asia/Seoul'},
  {label:'대전',lat:36.3504,lng:127.3845,tz:'Asia/Seoul'},
  {label:'제주',lat:33.4996,lng:126.5312,tz:'Asia/Seoul'},
];
export const errors:Record<string,string>={
 ...consultationSafetyMessages,
  GRANT_NOT_DURABLE:'구매한 권한의 저장 확인이 필요해요. 다시 결제하지 말고 구매 복구에서 확인해 주세요.',
  DAILY_PASS_REQUIRED:'오늘의 운세를 먼저 열어 주세요. 출석 화면에서 보유 멸치를 확인할 수 있어요.',
  ANCHOVY_REQUIRED:'오늘의 운세를 열 멸치가 부족해요. 출석으로 모은 뒤 다시 확인해 주세요.',
  FREE_READING_INPUT_FROZEN:'오늘 처음 저장한 출생정보로 결과가 보관되어 있어요. 저장된 이야기를 다시 확인해 주세요.',
  FREE_READING_PENDING:'이전 요청의 결과를 정리하고 있어요. 잠시 후 기록을 다시 확인해 주세요.',
  INVALID_CATEGORY:'살펴볼 운세 종류를 다시 선택해 주세요.',
  INVALID_INPUT:'입력 내용을 확인해 주세요. 긴 항목은 1,000자 안으로 정리해 주세요.',
  FREE_PROFILE_REQUIRED:'풀이에 사용할 출생정보를 먼저 입력해 주세요.',
  TOSS_UNLINK_PENDING:'이전 연결 해제를 마무리하고 있어요. 잠시 후 다시 로그인해 주세요. 계속되면 고객지원으로 문의해 주세요.',
  TOSS_PARTNER_UNAVAILABLE:'토스 연결을 완료하지 못했어요. 잠시 후 다시 시도해 주세요. 계속되면 아래 오류코드와 오류번호를 고객지원에 알려 주세요.',
  TOSS_PARTNER_REJECTED:'토스 인증을 확인하지 못했어요. 로그인을 다시 시도해 주세요. 계속되면 아래 오류번호로 고객지원에 문의해 주세요.',
  TOSS_TOKEN_INVALID:'로그인 응답을 확인하지 못했어요. 다시 로그인해 주세요. 계속되면 고객지원에 문의해 주세요.',
  TOSS_IDENTITY_INVALID:'토스 계정 정보를 확인하지 못했어요. 다시 로그인해 주세요. 계속되면 고객지원에 문의해 주세요.',
  INVALID_TAROT_SPREAD:'카드 펼침을 다시 선택해 주세요.',
  INVALID_TAROT_PICKS:'필요한 수만큼 서로 다른 카드를 선택해 주세요.',
  TAROT_DRAW_NOT_AVAILABLE:'이 상담의 카드 선택 상태를 다시 확인해 주세요. 확정한 카드는 바뀌지 않아요.',
  QUESTION_FOLLOWUP_BUSY:'이전 질문의 답변을 저장하고 있어요. 잠시 후 같은 요청으로 확인해 주세요.',
  QUESTION_FOLLOWUP_SUPPORT:'같은 질문의 자동 재시도 한도에 도달했어요. 기존 결과는 그대로 보관되며 고객지원에서 확인할 수 있어요.',
  QUESTION_CONVERSATION_CLOSED:'이 상담의 후속 질문을 모두 이용했어요. 저장된 결과는 계속 읽을 수 있어요.',
  QUESTION_SCOPE_REQUIRED:'질문의 주제와 상황, 필요한 기간과 조건을 확인해 주세요.',
  QUESTION_PRODUCT_MISMATCH:'질문에 해당하는 상담 범위와 선택한 상품이 달라요. 상담을 다시 확인해 주세요.',
  PARTNER_REQUIRED:'두 사람의 관계 상담에는 상대방의 출생정보가 필요해요.',
  TOSS_APP_REQUIRED:'토스 앱에서 열어 주세요. 브라우저에서는 화면과 결과 예시를 살펴볼 수 있어요.',
  TOSS_RELEASE_PENDING:'서비스 등록을 확인하고 있어요. 지금은 구매할 수 없어요.',
  TOSS_PURCHASES_DISABLED:'신규 상담 구매는 준비 중이에요. 구매한 상담은 기록 보관함에서 다시 볼 수 있어요.',
  SESSION_STORAGE_FAILED:'로그인 정보를 저장하지 못했어요. 토스 앱을 다시 열고 시도해 주세요.',
  LOGIN_REQUIRED:'기록과 구매를 확인하려면 토스 로그인이 필요해요.',SESSION_EXPIRED:'로그인 시간이 만료되었어요. 다시 로그인해 주세요.',
  USER_CANCELED:'결제를 취소했어요. 돈은 빠져나가지 않았어요. 다시 결제할 수 있어요.',PAYMENT_PENDING:'결제 상태를 확인하고 있어요. 다시 결제하지 말고 구매 복구를 이용해 주세요.',
  PAYMENT_IN_PROGRESS:'결제 진행 중이에요. 열린 결제창을 먼저 확인해 주세요.',
  PAYMENT_STATUS_UNCERTAIN:'결제 결과를 아직 몰라요. 결제창을 닫았더라도 다시 결제하지 말고 구매 내역을 먼저 확인해 주세요. 확인이 어려우면 고객지원에 문의해 주세요.',
  RECOVERY_IN_PROGRESS:'구매 내역을 확인하고 있어요. 잠시 후 다시 시도해 주세요.',
  RECOVERY_REQUIRED:'새 결제 전에 구매 내역 복구에서 이전 주문을 확인해 주세요.',
  RECOVERY_STATUS_UNAVAILABLE:'구매 내역을 확인하지 못했어요. 추가 결제 전에 구매 복구를 다시 시도해 주세요.',
  UNSUPPORTED_APP_VERSION:'현재 토스 앱에서 이 기능을 지원하지 않아요. 앱 업데이트 후 다시 확인해 주세요.',
  IAP_NOT_SUPPORTED:'현재 토스 앱에서 결제를 지원하지 않아요. 앱 업데이트 후 다시 확인해 주세요.',
  ORDER_REFUNDED:'환불된 주문이에요. 문의가 있다면 주문번호와 함께 고객지원으로 알려 주세요.',
  PAYMENT_REVIEW_REQUIRED:'결제 상태를 확인하고 있어요. 추가 결제하지 말고 구매 내역을 확인해 주세요.',
  REQUEST_FAILED:'요청을 완료하지 못했어요. 입력과 연결 상태를 확인해 주세요. 결제했다면 구매 복구를 이용해 주세요.',
};
