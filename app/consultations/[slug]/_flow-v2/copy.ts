// FLOW_V2 상품 화면 UI 문구(ko 전용, STEP 3). 상품 제목·후킹·세계관 이름은 catalog 네임스페이스에서 읽는다.
// 다른 로케일 번역은 이 객체를 i18n 사전으로 옮길 때 함께 한다.
export const FLOW_V2_COPY = {
  narratorPrefix: '진행',
  narrators: {
    yeoni: '연이', yeongnyangi: '영냥이', neo: '네오',
  } as Record<string, string>,
  hosts: {
    'yeoni+seohanbi': '연이·서한비', master: '마스터', yun: '윤달', heukwol: '흑월', 'fusion-council': '마스터 다섯 명',
  } as Record<string, string>,
  storyTitle: '소개 웹툰',
  storyNote: '상담을 소개하는 창작 이야기예요.',
  sampleTitle: '결과는 이렇게 받아요',
  sampleBadge: '예시',
  sampleNote: '상담 방식을 보여 주는 예문이에요. 질문과 입력한 정보에 따라 결과가 달라져요.',
  receiveTitle: '이 상담에서 받는 것',
  deliveryTitle: '이렇게 진행돼요',
  inputsLine: {
    me: '내 생년월일로 풀어요',
    'me+partner': '두 사람의 생년월일로 풀어요',
    'me+question': '고민 한 줄과 내 정보로 풀어요',
  } as Record<string, string>,
  /** 상품별로 입력 주인이 본인이 아닐 때(작명: 이름을 지을 사람). */
  inputsLineFor: {
    'baby-naming': '이름을 지을 사람의 생년월일로 풀어요',
  } as Record<string, string>,
  meTitleFor: {
    'baby-naming': '이름을 지을 사람의 정보',
  } as Record<string, string>,
  meHintFor: {
    'baby-naming': '이름을 받을 사람(아기·본인·가족)의 프로필을 입력하거나 저장한 프로필에서 골라 주세요',
    'year-caution': '흑월 상담은 태어난 시각과 성별이 있어야 열두 달을 볼 수 있어요',
  } as Record<string, string>,
  // 만든 사람 블록. 권위 문구 본문은 정본(lib/marketing/trust-record.mjs)을 TrustRecordLine 이 그린다. 여기엔 이름표와 소개 링크만 둔다.
  makerTitle: '만든 사람',
  makerAbout: '제작자 소개',
  makerAboutHref: '/about/#author',
  // 가격 옆 받는 것({count} 는 product-guide.ts FLOW_V2_FACTS 의 숫자).
  factLines: {
    chapters: '목차 {count}장', followUps: '추가 질문 {count}회 포함', checkIns: '현실 점검 질문 {count}회 포함',
  },
  baseLabel: '기본 풀이',
  recordsLine: '완료된 결과는 내 기록에 남고, 다시 열어도 추가 결제가 없어요',
  recordsLineYeongnyangi: '완료된 결과는 영냥이 보관함에 남고, 다시 열어도 추가 결제가 없어요',
  depthLegend: '풀이 깊이',
  meTitle: '내 정보',
  partnerTitle: '상대 정보',
  questionTitle: '지금 고민',
  teaCupTitle: '고민 주제(찻잔) 고르기',
  teaCupHint: '고른 찻잔으로 연이가 찻집에서 바로 이어서 봐 드려요',
  questionPlaceholder: '궁금한 것을 한두 문장으로 적어 주세요',
  questionExamples: '예시로 채우기',
  name: '이름(선택)',
  birthDate: '생년월일',
  calendar: '양력·음력',
  solar: '양력',
  lunar: '음력',
  lunarLeap: '음력 윤달',
  birthTime: '태어난 시각',
  timeUnknown: '모름',
  gender: '성별',
  female: '여성',
  male: '남성',
  savedProfile: '저장한 프로필에서 고르기',
  savedProfileOnly: '저장한 프로필을 선택하거나 다음 화면에서 내 정보를 확인해 주세요.',
  neoIntake: '다음 화면에서 네오에게 물어볼 고민과 내 정보를 함께 입력해 주세요.',
  compatIntake: '두 사람의 정보를 입력해 무료 점수와 한 줄 요약을 본 뒤 라이트 풀이를 선택할 수 있어요.',
  teaIntake: '찻잔을 고르고 질문을 적으면 출생 정보도 함께 이어져요.',
  ctaSuffix: '다음 단계로',
  ctaPass: '이용권으로 0원',
  ctaNote: '결제는 다음 화면에서 입력을 확인한 뒤 진행돼요',
  ctaBusy: '이동하는 중…',
  ctaNeedTeaCup: '고민 주제(찻잔)를 먼저 골라 주세요',
  // STEP 4 결제 직전 로그인
  authRetry: '로그인 상태를 확인하지 못했어요. 연결을 확인하고 한 번 더 눌러 주세요. 입력한 내용은 그대로 있어요.',
  resumeTitle: '입력한 내용을 확인하고 계속해요',
  resumeBody: '로그인 전에 적은 내용을 그대로 불러왔어요. 확인한 뒤 아래 버튼을 눌러 주세요.',
  resumeExpired: '로그인 전 입력을 불러오지 못했어요(30분이 지났거나 다른 창이에요). 입력을 확인하고 다시 이어 가려면 한 번 더 눌러 주세요.',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '이 화면에서 바로 결제되나요?', a: '아니요. 다음 화면(상담 페이지)에서 입력을 확인한 뒤 결제해요. 이 화면에서는 결제가 일어나지 않아요.' },
    { q: '꿀단지 이용권이 있으면요?', a: '이용권 한도 안의 상담이면 결제 없이 열 수 있어요. 최종 확인은 결제 화면에서 해요.' },
    { q: '결과를 다시 볼 수 있나요?', a: '완료된 결과는 보관함에서 다시 열 수 있고, 다시 열어도 추가 결제나 차감이 없어요.' },
  ],
  refund: '환불 정책 보기',
  refundHref: '/refund-policy/',
  terms: '이용약관',
  termsHref: '/terms/',
} as const;

/** 질문형 상품의 예시 3개. 확정 예언이 아니라 물음 형태로만 둔다. */
export const FLOW_V2_QUESTION_EXAMPLES: Record<string, readonly string[]> = {
  'saju-question': ['올해 이직을 준비해도 괜찮을까요?', '지금 만나는 사람과 계속 가도 될까요?', '돈이 모이는 흐름은 언제쯤일까요?'],
  'tarot-three': ['그 사람의 지금 마음이 궁금해요', '이번 선택, 해도 될까요?', '요즘 마음이 왜 이렇게 무거울까요?'],
  'neo-direct-strategy': ['사업을 지금 키워도 될까요?', '연봉 협상은 어떻게 접근할까요?', '부업을 시작할 때일까요?'],
};

// FLOW_V2 한 장 결제 시트 문구는 catalog 사전(catalog.sheet.*, 저작 i18n/authored/catalog-01.json)으로 옮겼다(STEP 5b).
// 환불 동의 본문은 기존 사전 키(payment.directModal.legal.refundConsent)를 쓴다.
