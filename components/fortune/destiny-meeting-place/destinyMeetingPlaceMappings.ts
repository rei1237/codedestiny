import type { DestinyElement, DestinyPlaceType } from "./destinyMeetingPlaceTypes";

const DESTINY_MEETING_PLACE_MAPPING_TEXT_TRANSLATIONS = {
  ko: {
    "tenStar.expression.title": "식상형 만남 루트",
    "tenStar.expression.description": "표현과 콘텐츠, 취미 활동 속에서 인연이 열립니다.",
    "tenStar.wealth.title": "재성형 만남 루트",
    "tenStar.wealth.description": "현실적인 라이프스타일 공간에서 신뢰가 쌓입니다.",
    "tenStar.officer.title": "관성형 만남 루트",
    "tenStar.officer.description": "공식적인 환경, 학습과 일의 접점에서 안정적인 인연이 형성됩니다.",
    "tenStar.resource.title": "인성형 만남 루트",
    "tenStar.resource.description": "치유와 사색, 배움의 공간에서 깊은 인연이 이어집니다.",
    "tenStar.peer.title": "비겁형 만남 루트",
    "tenStar.peer.description": "친구 네트워크와 팀 활동에서 인연 운이 강하게 열립니다.",
  },
  en: {
    "tenStar.expression.title": "Expression-Type Meeting Route",
    "tenStar.expression.description": "Connections open through expression, content, hobbies, and shared activity.",
    "tenStar.wealth.title": "Wealth-Type Meeting Route",
    "tenStar.wealth.description": "Trust gathers in realistic lifestyle spaces.",
    "tenStar.officer.title": "Officer-Type Meeting Route",
    "tenStar.officer.description": "Steady connections form in formal settings and where learning meets work.",
    "tenStar.resource.title": "Resource-Type Meeting Route",
    "tenStar.resource.description": "Deep bonds continue through healing, reflection, and places of learning.",
    "tenStar.peer.title": "Peer-Type Meeting Route",
    "tenStar.peer.description": "Relationship luck opens strongly through friend networks and team activities.",
  },
  ja: {
    "tenStar.expression.title": "食傷型の出会いルート",
    "tenStar.expression.description": "表現、コンテンツ、趣味の活動の中で縁が開きます。",
    "tenStar.wealth.title": "財星型の出会いルート",
    "tenStar.wealth.description": "現実的なライフスタイル空間で信頼が積み重なります。",
    "tenStar.officer.title": "官星型の出会いルート",
    "tenStar.officer.description": "公的な環境や学びと仕事の接点で、安定した縁が形になります。",
    "tenStar.resource.title": "印星型の出会いルート",
    "tenStar.resource.description": "癒やし、思索、学びの場で深い縁がつながります。",
    "tenStar.peer.title": "比劫型の出会いルート",
    "tenStar.peer.description": "友人ネットワークやチーム活動の中で、縁の運が強く開きます。",
  },
  "zh-CN": {
    "tenStar.expression.title": "食伤型相遇路线",
    "tenStar.expression.description": "缘分会在表达、内容、兴趣活动之中开启。",
    "tenStar.wealth.title": "财星型相遇路线",
    "tenStar.wealth.description": "信任会在现实的生活方式空间里慢慢累积。",
    "tenStar.officer.title": "官星型相遇路线",
    "tenStar.officer.description": "稳定缘分会在正式环境、学习与工作的交汇处形成。",
    "tenStar.resource.title": "印星型相遇路线",
    "tenStar.resource.description": "深层缘分会在疗愈、思考与学习空间中延续。",
    "tenStar.peer.title": "比劫型相遇路线",
    "tenStar.peer.description": "朋友网络与团队活动会强力打开缘分运。",
  },
  "zh-TW": {
    "tenStar.expression.title": "食傷型相遇路線",
    "tenStar.expression.description": "緣分會在表達、內容、興趣活動之中開啟。",
    "tenStar.wealth.title": "財星型相遇路線",
    "tenStar.wealth.description": "信任會在現實的生活方式空間裡慢慢累積。",
    "tenStar.officer.title": "官星型相遇路線",
    "tenStar.officer.description": "穩定緣分會在正式環境、學習與工作的交會處形成。",
    "tenStar.resource.title": "印星型相遇路線",
    "tenStar.resource.description": "深層緣分會在療癒、思考與學習空間中延續。",
    "tenStar.peer.title": "比劫型相遇路線",
    "tenStar.peer.description": "朋友網絡與團隊活動會強力打開緣分運。",
  },
} as const;

type DestinyMeetingPlaceMappingTextKey = keyof typeof DESTINY_MEETING_PLACE_MAPPING_TEXT_TRANSLATIONS.ko;

function destinyMeetingPlaceMappingText(key: DestinyMeetingPlaceMappingTextKey): string {
  return DESTINY_MEETING_PLACE_MAPPING_TEXT_TRANSLATIONS.ko[key] || DESTINY_MEETING_PLACE_MAPPING_TEXT_TRANSLATIONS.en[key] || "Translation pending";
}

export const ELEMENT_LABEL: Record<DestinyElement, string> = {
  wood: "목(木)",
  fire: "화(火)",
  earth: "토(土)",
  metal: "금(金)",
  water: "수(水)",
};

export type TenStarGroup = "expression" | "wealth" | "officer" | "resource" | "peer";
export type MeetingSignal = "dohwa" | "hongyeom" | "hwagae" | "yeokma";

// 일간(태어난 날 천간)이 편안해지는 만남. placeTypes 에 드는 장소는 점수에서 '일간과 맞는 자리'로 센다.
export const DAY_MASTER_STYLE: Record<string, { romanceKeyword: string; relationTone: string; meetingStyle: string; placeTypes: DestinyPlaceType[]; placeLine: string }> = {
  갑: { romanceKeyword: "성장형 인연", relationTone: "천천히 깊어지는 대화", meetingStyle: "자연 속에서 믿음을 쌓는 만남", placeTypes: ["nature", "mountain"], placeLine: "갑목(甲木)은 곧게 선 나무라, 하늘이 트인 곳에서 말이 시원해져요." },
  을: { romanceKeyword: "섬세한 공명", relationTone: "배려와 리듬이 맞는 연결", meetingStyle: "감성 공간에서 마음을 열어가는 만남", placeTypes: ["cafe"], placeLine: "을목(乙木)은 바람을 타는 덩굴이라, 작고 다정한 자리에서 마음이 열려요." },
  병: { romanceKeyword: "즉시 점화", relationTone: "강렬한 첫인상", meetingStyle: "활기찬 장소에서 빠르게 친해지는 만남", placeTypes: ["city", "culture"], placeLine: "병화(丙火)는 한낮의 해라, 사람이 오가는 곳에서 가장 밝아 보여요." },
  정: { romanceKeyword: "은은한 몰입", relationTone: "따뜻한 친밀감", meetingStyle: "밤빛 무드에서 진심을 확인하는 만남", placeTypes: ["night"], placeLine: "정화(丁火)는 밤에 켜는 등불이라, 어둑한 자리에서 더 따뜻해 보여요." },
  무: { romanceKeyword: "안정적 동행", relationTone: "신뢰 기반의 관계", meetingStyle: "오래 머무는 동네에서 천천히 이어지는 만남", placeTypes: ["daily", "mountain"], placeLine: "무토(戊土)는 넓은 산이라, 자주 다녀 익숙한 길에서 믿음을 얻어요." },
  기: { romanceKeyword: "생활형 인연", relationTone: "현실적 배려", meetingStyle: "일상 루틴에서 자연스럽게 이어지는 만남", placeTypes: ["daily", "city"], placeLine: "기토(己土)는 손길이 닿은 밭이라, 날마다 지나는 생활 속 자리에서 정이 들어요." },
  경: { romanceKeyword: "명확한 케미", relationTone: "격이 맞는 소통", meetingStyle: "정돈된 공간에서 기준이 통하는 만남", placeTypes: ["city"], placeLine: "경금(庚金)은 벼린 쇠라, 군더더기 없는 도시의 자리에서 또렷해 보여요." },
  신: { romanceKeyword: "세련된 끌림", relationTone: "디테일에서 오는 매력", meetingStyle: "취향 공간에서 품격 있게 이어지는 만남", placeTypes: ["culture"], placeLine: "신금(辛金)은 잘 닦인 보석이라, 안목을 나누는 자리에서 빛나요." },
  임: { romanceKeyword: "깊은 공감", relationTone: "감정의 파장 공유", meetingStyle: "물가와 여행지에서 우연을 인연으로 바꾸는 만남", placeTypes: ["water", "travel"], placeLine: "임수(壬水)는 큰 강이라, 물가와 먼 길에서 표정이 살아나요." },
  계: { romanceKeyword: "감성 교류", relationTone: "조용한 친밀감", meetingStyle: "은은한 공간에서 오래 기억되는 만남", placeTypes: ["cafe", "water"], placeLine: "계수(癸水)는 소리 없이 스미는 비라, 조용한 창가에서 마음을 잘 전해요." },
};

type PlacePoolItem = {
  name: string;
  type: DestinyPlaceType;
  secondaryElement: DestinyElement;
  categoryLabel: string;
  purposeTags: string[];
  groups: TenStarGroup[]; // 이 자리에서 힘을 내는 십성 무리
  signals: MeetingSignal[]; // 이 자리와 맞는 신살
  scene: string;
  reason: string;
  actionTip: string;
  fitStrategy: string;
  avoidWhen: string;
  bestTimeHint: string;
  ritual: string;
  opener: string;
};

export const PLACE_POOL_BY_ELEMENT: Record<DestinyElement, PlacePoolItem[]> = {
  wood: [
    { name: "숲길 산책 코스", type: "nature", secondaryElement: "water", categoryLabel: "회복지", purposeTags: ["회복", "새 시작", "느린 인연"], groups: ["peer"], signals: [], scene: "발밑의 흙이 부드럽고, 옆 사람의 걸음이 어느새 같아지는 길이에요.", reason: "나무 사이 길은 목(木)의 숨이 가장 깊은 자리예요. 땅에 밴 물기인 수(水)가 그 숨을 적셔서, 처음 보는 사이에도 경계가 천천히 풀려요.", actionTip: "주말 오전에 40분 코스를 하나 정해 두고, 같은 길을 세 번 걸어 보세요.", fitStrategy: "깊은 이야기보다 걷는 속도를 먼저 맞추고, 요즘 하루를 어떻게 보내는지부터 물어보세요.", avoidWhen: "바람이 세거나 사람이 몰리는 길에서는 마음이 흩어져요. 사람이 적은 오전 길을 고르면 도움이 돼요.", bestTimeHint: "길에 사람이 뜸하고 공기가 서늘한 때", ritual: "초록이 가장 짙은 곳에서 오늘 새로 시작할 일 하나를 작게 말해 보세요.", opener: "오늘 걸으면서 마음이 가장 편했던 곳이 어디였어요?" },
    { name: "서점 카페", type: "cafe", secondaryElement: "fire", categoryLabel: "영감지", purposeTags: ["대화", "창작", "취향 연결"], groups: ["resource", "expression"], signals: ["hwagae"], scene: "책장 넘기는 소리 사이로 낮은 목소리가 오가는 창가예요.", reason: "책은 목(木)의 결이고 등불은 화(火)의 빛이에요. 읽은 문장 하나가 말문을 열어 주는 자리예요.", actionTip: "읽은 문장 하나를 적어 두었다가 첫마디로 건네 보세요.", fitStrategy: "책 제목, 창가 자리, 커피 향처럼 눈앞의 작은 것부터 이야기하면 취향이 금세 드러나요.", avoidWhen: "자리가 빨리 비고 음악이 큰 곳에서는 말이 자꾸 끊겨요. 구석의 넓은 탁자를 잡으면 도움이 돼요.", bestTimeHint: "창가 자리가 비어 있는 조용한 때", ritual: "서로에게 어울리는 책 한 권을 고르고, 이유를 한 줄로 남겨 보세요.", opener: "최근에 읽은 문장 가운데 아직 남아 있는 게 있어요?" },
    { name: "플라워 카페", type: "cafe", secondaryElement: "earth", categoryLabel: "인연지", purposeTags: ["호감", "부드러운 만남", "사진"], groups: ["wealth"], signals: ["dohwa"], scene: "꽃잎에 닿은 빛이 마주 앉은 얼굴까지 번지는 자리예요.", reason: "꽃의 목(木)이 화분의 토(土)에 뿌리를 내린 곳이라, 첫인상의 긴장이 낮아지고 기억이 오래 남아요.", actionTip: "꽃 한 송이를 골라 사진으로 남기고, 왜 그 꽃인지 먼저 말해 보세요.", fitStrategy: "꽃말이나 계절처럼 가벼운 이야기로 시작하면 상대도 편하게 대답해요.", avoidWhen: "향이 진한 곳에 오래 있으면 금방 지쳐요. 문 가까운 자리에 앉아 한 시간만 머물면 도움이 돼요.", bestTimeHint: "새 꽃이 들어온 날", ritual: "오늘의 꽃을 하나 정하고, 그 꽃처럼 키우고 싶은 마음을 한 문장으로 적어 보세요.", opener: "여기 꽃 가운데 하나만 데려간다면 어떤 걸 고르실래요?" },
    { name: "캠퍼스 주변 산책로", type: "daily", secondaryElement: "metal", categoryLabel: "성장지", purposeTags: ["공부", "장기 인연", "일상 루틴"], groups: ["officer"], signals: [], scene: "가방을 멘 사람들 사이로 같은 시간에 늘 마주치는 얼굴이 있는 길이에요.", reason: "배움의 목(木)에 곧게 난 길의 금(金)이 더해져서, 만남의 방향과 속도가 또렷해져요.", actionTip: "평일마다 같은 길을 두 주 동안 걸어 보세요. 자주 보는 얼굴이 눈에 익어요.", fitStrategy: "짧게 걷고 조용한 찻집으로 옮기면, 이야기가 앞으로의 계획까지 이어져요.", avoidWhen: "시험철처럼 모두가 바쁜 때에는 만남이 짐처럼 느껴져 부담이 커요. 방학이나 주말로 옮기면 도움이 돼요.", bestTimeHint: "같은 사람들이 오가는 평일의 정해진 때", ritual: "같은 벤치에 잠시 앉아 이번 달 배우고 싶은 것을 하나씩 말해 보세요.", opener: "요즘 새로 배우고 싶은 게 있어요?" },
    { name: "보타닉 가든", type: "travel", secondaryElement: "water", categoryLabel: "생장지", purposeTags: ["여행", "회복", "관계 시작"], groups: ["resource"], signals: [], scene: "젖은 흙냄새를 따라 들어가면 잎사귀 사이로 하늘이 열리는 곳이에요.", reason: "정원은 자라는 목(木)과 흐르는 수(水)가 함께 사는 곳이라, 서두르지 않는 인연이 뿌리를 내려요.", actionTip: "식물 이름표를 같이 읽으면서 마음에 드는 이름을 하나씩 골라 보세요.", fitStrategy: "길을 길게 잡고 중간중간 앉아 쉬면, 말이 없는 시간도 편안해져요.", avoidWhen: "일정이 빠듯하면 막 열리던 마음이 중간에 흔들려요. 뒤 약속을 비우고 두 시간을 통째로 쓰면 도움이 돼요.", bestTimeHint: "문을 열고 첫 한 시간", ritual: "가장 오래 눈이 머문 식물 앞에서 다음에 갈 곳을 정해 보세요.", opener: "이 가운데 집에 두고 매일 보고 싶은 식물이 있어요?" },
    { name: "숲속 리트릿 숙소", type: "travel", secondaryElement: "earth", categoryLabel: "휴식지", purposeTags: ["숙면", "관계 정리", "전환기"], groups: ["resource"], signals: ["hwagae"], scene: "창을 열면 나무뿐이고, 아침에 차 끓는 소리가 먼저 들리는 집이에요.", reason: "나무의 목(木)과 땅의 토(土)가 함께 품어 주는 곳이라, 지친 마음이 먼저 쉬고 그다음에 사람이 들어와요.", actionTip: "하룻밤 묵는다면 아침 산책과 따뜻한 차 시간을 꼭 넣으세요.", fitStrategy: "깊은 고백보다 함께 쉬는 시간을 먼저 가지면 사이가 편안하게 자리 잡아요.", avoidWhen: "혼자 있고 싶은 날에 하루를 통째로 같이 쓰면 금방 지쳐요. 각자 쉬는 두 시간을 먼저 정해 두면 도움이 돼요.", bestTimeHint: "비가 그치고 맑게 갠 다음 날", ritual: "나무가 보이는 자리에서 숨을 세 번 고르고, 이제 놓아도 되는 마음 하나를 내려놓으세요.", opener: "아무 계획 없는 하루가 생기면 제일 먼저 뭘 하고 싶어요?" },
  ],
  fire: [
    { name: "루프탑 야경 명소", type: "night", secondaryElement: "metal", categoryLabel: "인기지", purposeTags: ["첫인상", "고백", "야경"], groups: ["peer"], signals: ["dohwa", "hongyeom"], scene: "하늘이 파랗게 식는 동안 발아래로 불빛이 하나씩 켜지는 자리예요.", reason: "불빛의 화(火)가 표정을 밝히고 도시의 금(金)이 윤곽을 또렷하게 해서, 당신의 얼굴이 오래 기억돼요.", actionTip: "해가 지기 조금 전에 올라가서, 불이 켜지는 순간에 말을 건네 보세요.", fitStrategy: "같은 야경을 잠시 바라본 뒤, 마음을 짧고 분명하게 말하세요.", avoidWhen: "늦은 밤 술자리로 이어지면 말이 마음을 앞질러 후회가 남아요. 한 잔에서 멈추고 걸어 내려오면 도움이 돼요.", bestTimeHint: "노을에서 야경으로 바뀌는 40분", ritual: "불빛이 켜지는 순간, 오늘 가장 밝게 보이고 싶은 모습을 하나 정하세요.", opener: "저 불빛 가운데 어디가 제일 궁금해요?" },
    { name: "전시 오프닝 파티", type: "culture", secondaryElement: "wood", categoryLabel: "사교지", purposeTags: ["사교", "취향", "새 인연"], groups: ["expression", "peer"], signals: ["dohwa"], scene: "잔을 든 사람들이 같은 그림 앞에 멈춰 서는 자리예요.", reason: "그림의 화(火)에 새로 시작하는 목(木)이 붙은 곳이라, 모르는 사람끼리도 말문이 빨리 열려요.", actionTip: "작품 하나를 골라, 설명보다 느낌을 먼저 말해 보세요.", fitStrategy: "맞고 틀림을 따지기보다 눈에 들어온 색과 장면을 말하면 대화가 부드럽게 이어져요.", avoidWhen: "사람이 너무 많으면 인사만 하다가 만날 사람을 놓쳐요. 한 사람과 10분만 따로 이야기하면 도움이 돼요.", bestTimeHint: "입장 직후보다 사람들이 자리를 잡은 중반", ritual: "가장 끌리는 색을 하나 고르고, 그 색을 닮은 감정을 말해 보세요.", opener: "들어오자마자 제일 먼저 눈이 간 작품이 뭐였어요?" },
    { name: "라이브 공연장", type: "night", secondaryElement: "water", categoryLabel: "점화지", purposeTags: ["감정 교류", "흥", "여운"], groups: ["expression"], signals: ["dohwa"], scene: "조명이 꺼지고 첫 음이 울리면 모르는 사람과도 같은 쪽을 보게 되는 곳이에요.", reason: "무대의 화(火)와 음악의 수(水)가 만나는 자리라, 가슴이 먼저 움직이고 말은 나중에 따라와요.", actionTip: "공연이 끝나면 10분만 같이 걸으면서 가장 좋았던 곡을 말해 보세요.", fitStrategy: "공연 중에는 함께 듣기만 하고, 끝난 뒤 한 곡 이야기로 시작하세요.", avoidWhen: "소리에 예민한 날에는 금방 지쳐요. 스피커에서 먼 자리를 잡으면 도움이 돼요.", bestTimeHint: "공연이 막 끝난 뒤", ritual: "오늘의 한 곡을 정해 다음에 만날 때까지 들어 보세요.", opener: "방금 곡 가운데 다시 듣고 싶은 건 어느 거예요?" },
    { name: "축제형 푸드 마켓", type: "city", secondaryElement: "earth", categoryLabel: "활력지", purposeTags: ["활력", "먹거리", "생활 감각"], groups: ["wealth"], signals: [], scene: "불판에서 김이 오르고, 낯선 사람과 한 탁자에 나란히 앉게 되는 자리예요.", reason: "불 앞의 화(火)와 먹거리의 토(土)가 한데 모인 곳이라, 함께 먹는 것만으로 사이가 가까워져요.", actionTip: "둘 다 처음 먹어 보는 메뉴를 하나 골라 나눠 드세요.", fitStrategy: "먹거리는 세 가지만 고르고 짧게 움직이면 즐거운 기억만 남아요.", avoidWhen: "줄이 길어지고 지출이 커지면 흥이 식고 서로 지쳐요. 예산과 메뉴 세 가지를 먼저 정하면 도움이 돼요.", bestTimeHint: "첫 불이 오르고 자리가 반쯤 찼을 때", ritual: "맨 처음 나눠 먹은 음식을 오늘의 기억으로 남겨 두세요.", opener: "여기서 하나만 먹고 가야 한다면 뭘 고르실래요?" },
    { name: "사진 명소 골목", type: "travel", secondaryElement: "wood", categoryLabel: "표현지", purposeTags: ["사진", "끌림", "가벼운 데이트"], groups: ["expression"], signals: ["dohwa", "yeokma"], scene: "담벼락에 긴 그림자가 눕고, 돌아보는 얼굴마다 빛이 걸리는 골목이에요.", reason: "빛의 화(火)가 골목의 목(木)을 비추는 자리라, 당신의 표정이 가장 자연스럽게 보여요.", actionTip: "서로 한 장씩 찍어 주고, 마음에 든 이유를 말해 보세요.", fitStrategy: "포즈를 시키기보다 편안해 보이는 순간을 골라 칭찬하세요.", avoidWhen: "사진에만 매달리면 정작 사람을 놓쳐요. 골목을 옮길 때마다 질문을 하나씩 건네면 도움이 돼요.", bestTimeHint: "빛이 골목 안까지 비스듬히 드는 때", ritual: "가장 자연스러운 사진 한 장을 남기고, 그 순간의 기분을 한 단어로 정하세요.", opener: "오늘 찍은 것 가운데 지우기 싫은 한 장이 뭐예요?" },
    { name: "소극장 코미디 공연", type: "culture", secondaryElement: "metal", categoryLabel: "해방지", purposeTags: ["웃음", "긴장 완화", "첫 만남"], groups: ["officer", "resource"], signals: [], scene: "무릎이 닿을 만큼 좁은 객석에서 같은 순간에 웃음이 터지는 곳이에요.", reason: "웃음의 화(火)와 잘 짜인 무대의 금(金)이 어색함을 먼저 풀어 줘요.", actionTip: "공연이 끝나면 가장 웃겼던 장면 하나만 가볍게 꺼내 보세요.", fitStrategy: "웃음이 남아 있을 때 짧게 걸으면 첫 만남의 무게가 한결 가벼워져요.", avoidWhen: "마음이 예민한 날에는 농담 하나가 서운하게 들려요. 그런 날은 잔잔한 연극으로 바꾸면 도움이 돼요.", bestTimeHint: "한 주의 일이 끝난 날의 공연", ritual: "오늘 웃은 장면 하나를 둘만 아는 신호로 남겨 보세요.", opener: "아까 제일 크게 웃은 장면이 어디였어요?" },
  ],
  earth: [
    { name: "한옥 카페 거리", type: "daily", secondaryElement: "wood", categoryLabel: "정착지", purposeTags: ["안정", "장기 인연", "고백 전"], groups: ["resource", "peer"], signals: ["hwagae"], scene: "처마 끝에서 빛이 낮게 들고, 찻잔을 내려놓는 소리까지 들리는 마루예요.", reason: "흙과 기와의 토(土)를 나무 기둥의 목(木)이 받쳐 주는 곳이라, 만남이 서두르지 않고 자리를 잡아요.", actionTip: "같은 요일, 같은 시간에 세 번 들러 단골이 되어 보세요.", fitStrategy: "차를 천천히 마시면서 하루의 습관과 소중히 여기는 것을 물어보세요.", avoidWhen: "좁은 방에 오래 앉아 있으면 생각이 무거워져서 답답해져요. 한 시간마다 마당으로 나가 걸으면 도움이 돼요.", bestTimeHint: "햇빛이 처마 아래로 낮게 드는 때", ritual: "첫 잔을 마시기 전, 오래 지키고 싶은 약속 하나를 마음속으로 정하세요.", opener: "하루 가운데 꼭 지키는 습관이 있어요?" },
    { name: "고궁 산책", type: "culture", secondaryElement: "metal", categoryLabel: "귀인지", purposeTags: ["신뢰", "품격", "오래 보는 사이"], groups: ["officer"], signals: ["hwagae"], scene: "돌계단을 하나씩 오르는 동안 말소리가 저절로 낮아지는 길이에요.", reason: "오래된 땅의 토(土)와 반듯한 담장의 금(金)이 만난 자리라, 예의를 아는 사람이 눈에 들어와요.", actionTip: "사람이 적은 뒷길을 골라 천천히 한 바퀴 도세요.", fitStrategy: "볼거리를 많이 넣기보다 질문 하나를 오래 나누세요.", avoidWhen: "일정이 빠듯하면 걸음이 급해지고 마음이 초조해져요. 맑은 날 반나절을 비우면 도움이 돼요.", bestTimeHint: "단체 관람객이 빠져나간 한산한 때", ritual: "문을 지날 때마다 지금 관계에 필요한 태도를 하나씩 떠올려 보세요.", opener: "이 안에서 하루만 살 수 있다면 어느 방을 고르시겠어요?" },
    { name: "로컬 공예 클래스", type: "culture", secondaryElement: "metal", categoryLabel: "완성지", purposeTags: ["집중", "손으로 하는 일", "선물"], groups: ["expression"], signals: [], scene: "흙 묻은 손을 마주 보고 웃으며, 물레 소리만 낮게 도는 작업실이에요.", reason: "흙을 만지는 토(土)와 모양을 잡는 금(金)이 함께라, 말보다 손이 먼저 그 사람을 보여 줘요.", actionTip: "완성한 것을 서로 바꿔 가지세요.", fitStrategy: "방법을 고쳐 주기보다, 다 만든 뒤에 잘된 곳을 짚어 주세요.", avoidWhen: "잘 만들려는 고집이 올라오면 옆 사람이 안 보여요. 삐뚤어진 것을 먼저 웃어넘기면 도움이 돼요.", bestTimeHint: "다음 약속이 없는 주말", ritual: "완성품에 오늘의 마음을 담은 이름을 붙여 보세요.", opener: "이거 다 만들면 누구한테 제일 먼저 보여 주고 싶어요?" },
    { name: "전통시장 미식 투어", type: "city", secondaryElement: "fire", categoryLabel: "생활지", purposeTags: ["먹거리", "생활력", "활기"], groups: ["wealth"], signals: [], scene: "솥뚜껑이 열릴 때마다 김이 피어오르고, 덤을 얹어 주는 손이 오가는 골목이에요.", reason: "땅에서 난 먹거리의 토(土)에 불맛의 화(火)가 더해져, 사는 모습 그대로 가까워지는 자리예요.", actionTip: "먹거리는 세 가지만 정해 천천히 도세요.", fitStrategy: "값보다 왜 그걸 골랐는지 물으면 생활 습관이 잘 맞는지 금세 보여요.", avoidWhen: "붐비는 시간에는 사람에 밀려 서로를 놓쳐요. 점심 손님이 빠진 뒤에 가면 도움이 돼요.", bestTimeHint: "점심 손님이 빠지고 한산해진 때", ritual: "처음 고른 음식의 맛을 한 단어로 적어 두세요.", opener: "어릴 때 시장에서 꼭 사 달라고 조르던 게 있었어요?" },
    { name: "온천형 숙소", type: "travel", secondaryElement: "water", categoryLabel: "치유지", purposeTags: ["치유", "마음 풀기", "동행"], groups: ["resource"], signals: ["yeokma"], scene: "김이 오르는 물가에 앉으면 어깨부터 힘이 빠지는 집이에요.", reason: "따뜻한 땅의 토(土)가 물의 수(水)를 데워 주는 자리라, 굳은 마음이 몸부터 풀려요.", actionTip: "하룻밤 묵는다면 저녁 산책을 꼭 넣으세요.", fitStrategy: "일정을 비우고 쉬는 시간과 식사 시간을 넉넉히 두세요.", avoidWhen: "아직 정리되지 않은 일이 있는 사이라면 한 공간에 오래 있는 것이 부담이에요. 당일 일정으로 시작하면 도움이 돼요.", bestTimeHint: "평일 저녁", ritual: "따뜻한 물에 손을 담그고, 이제 씻어 보낼 말을 하나 떠나보내세요.", opener: "요즘 몸에서 제일 피곤한 데가 어디예요?" },
    { name: "산 전망대와 돌담길", type: "mountain", secondaryElement: "metal", categoryLabel: "중심지", purposeTags: ["결심", "마음 정리", "관계의 기준"], groups: ["peer"], signals: [], scene: "숨이 차오를 무렵 시야가 트이고, 나란히 서서 숨을 고르는 자리예요.", reason: "산의 토(土)와 바위의 금(金)이 마음의 축을 세워 줘요.", actionTip: "정상을 서두르지 말고 중턱에서 쉬면서, 앞으로 하고 싶은 일을 이야기하세요.", fitStrategy: "전망을 본 뒤 함께 할 일을 한 가지만 정하면 마음이 약속으로 이어져요.", avoidWhen: "피곤한 날 무리하게 오르면 말수가 줄고 금방 지쳐요. 짧은 둘레길로 바꾸면 도움이 돼요.", bestTimeHint: "비가 그치고 멀리까지 보이는 날", ritual: "가장 멀리 보이는 곳을 보며 올해 지키고 싶은 기준을 하나 정하세요.", opener: "여기서 보이는 데 가운데 살아 보고 싶은 동네가 있어요?" },
  ],
  metal: [
    { name: "미술관 큐레이션 투어", type: "culture", secondaryElement: "water", categoryLabel: "취향지", purposeTags: ["취향", "품격", "깊은 대화"], groups: ["resource"], signals: ["hwagae"], scene: "발소리가 낮게 울리는 흰 벽 앞에서 두 사람의 걸음이 같은 곳에 멈춰요.", reason: "고르고 다듬는 금(金)의 눈에 감상이 흐르는 수(水)가 더해져, 서로의 취향이 조용히 드러나요.", actionTip: "가기 전에 보고 싶은 작품 하나를 정해 두세요.", fitStrategy: "정답을 말하려 하지 말고, 그 작품 앞에 오래 선 이유를 물어보세요.", avoidWhen: "평가하는 말이 많아지면 상대가 서운해해요. 고쳐 주고 싶은 말을 질문으로 바꾸면 도움이 돼요.", bestTimeHint: "관람객이 적은 평일", ritual: "가장 조용히 마음에 남은 작품 앞에서 지금 필요한 단어를 하나 고르세요.", opener: "방금 그림 앞에 오래 서 계시던데, 뭐가 보였어요?" },
    { name: "호텔 라운지", type: "city", secondaryElement: "earth", categoryLabel: "품격지", purposeTags: ["첫 만남", "신뢰", "차분한 대화"], groups: ["officer"], signals: ["hongyeom"], scene: "잔 부딪치는 소리가 낮게 깔리고, 의자 깊숙이 등을 기대게 되는 자리예요.", reason: "정돈된 금(金)을 토(土)가 든든하게 받쳐 주는 곳이라, 말과 태도의 품이 그대로 보여요.", actionTip: "첫 만남은 차 한 잔, 60분으로 짧게 잡으세요.", fitStrategy: "길게 끌기보다 다음 약속을 분명히 정하고 일어나세요.", avoidWhen: "격식이 어색한 날에는 자리가 부담스러워 어깨부터 굳어요. 편한 신발과 창가 자리를 고르면 도움이 돼요.", bestTimeHint: "음악이 낮고 옆 탁자가 비어 있는 때", ritual: "첫 잔을 들 때 오늘 지키고 싶은 말의 온도를 정하세요.", opener: "오늘 여기 오기 전까지 어떤 하루였어요?" },
    { name: "디자인 편집숍 거리", type: "daily", secondaryElement: "fire", categoryLabel: "선택지", purposeTags: ["취향 맞추기", "선물", "감각"], groups: ["wealth"], signals: ["dohwa"], scene: "유리창마다 다른 색이 걸려 있고, 손끝이 먼저 물건을 고르는 거리예요.", reason: "골라내는 금(金)과 눈길을 끄는 화(火)가 만나는 거리라, 무엇을 좋아하는지 서로 금세 알게 돼요.", actionTip: "서로에게 어울리는 물건을 하나씩 골라 보세요.", fitStrategy: "물건을 고르는 동안 상대가 무엇을 눈여겨보는지 살펴보세요. 배려하는 방식이 거기서 보여요.", avoidWhen: "비교하는 말이 이어지면 듣는 쪽이 서운해져요. ‘나는 이게 좋아요’로 말을 바꾸면 도움이 돼요.", bestTimeHint: "새 물건을 들여놓은 평일", ritual: "작은 물건 하나를 오늘의 기념으로 정해 보세요.", opener: "저한테 어울리는 색을 하나만 골라 주실래요?" },
    { name: "비즈니스 북카페", type: "cafe", secondaryElement: "water", categoryLabel: "집중지", purposeTags: ["공부", "일", "목표"], groups: ["peer", "officer"], signals: ["hwagae"], scene: "자판 소리가 고르게 이어지는 긴 탁자에서 옆자리와 눈인사를 나누는 곳이에요.", reason: "정리하는 금(金)과 생각이 흐르는 수(水)가 만난 자리라, 같은 목표를 둔 사람과 말이 통해요.", actionTip: "이야기를 시작하기 전에 오늘의 목표를 한 줄로 말해 보세요.", fitStrategy: "서로의 목표를 묻고 짧게 응원해 주세요. 그 한마디가 오래 남아요.", avoidWhen: "일이 밀린 날에는 만남도 평가처럼 느껴져 압박이 돼요. 노트북을 덮고 30분만 이야기하면 도움이 돼요.", bestTimeHint: "할 일을 하나 끝내고 숨을 돌리는 때", ritual: "노트 첫 줄에 지금 가장 정리하고 싶은 마음을 한 문장으로 적으세요.", opener: "요즘 제일 공들이는 일이 뭐예요?" },
    { name: "아트 호텔 시티트립", type: "travel", secondaryElement: "earth", categoryLabel: "기념지", purposeTags: ["여행", "기념일", "한 걸음 더"], groups: ["officer"], signals: ["yeokma"], scene: "낯선 방의 불을 켜는 순간, 늘 보던 얼굴도 새로 보이는 곳이에요.", reason: "도시의 금(金)과 묵을 곳의 토(土)가 함께라, 가벼운 사이가 또렷한 약속으로 자라는 여행이에요.", actionTip: "짐을 풀고 나서 로비의 그림부터 같이 보세요.", fitStrategy: "동선은 단순하게, 식사와 산책은 넉넉하게 잡으세요.", avoidWhen: "돈이 부담스러운 일정은 즐거움보다 걱정을 키워요. 예산을 먼저 맞추면 도움이 돼요.", bestTimeHint: "기념일 앞뒤의 평일", ritual: "방에 들어가기 전, 오늘 남기고 싶은 기억에 이름을 붙이세요.", opener: "여행 가면 꼭 챙기는 물건이 있어요?" },
    { name: "금속공예 원데이 클래스", type: "culture", secondaryElement: "earth", categoryLabel: "결실지", purposeTags: ["완성", "결심", "선물"], groups: ["expression"], signals: [], scene: "망치 소리가 또각또각 이어지고, 은빛이 손안에서 천천히 모양을 얻는 작업대예요.", reason: "쇠를 다듬는 금(金)과 손끝의 토(土)가 만나, 마음을 눈에 보이는 물건으로 남겨요.", actionTip: "작은 반지나 열쇠고리처럼 매일 보는 물건을 만드세요.", fitStrategy: "완성품의 흠보다 만드는 동안의 집중을 칭찬하세요.", avoidWhen: "손재주를 비교하기 시작하면 농담도 서운하게 들려요. 결과보다 고른 이유를 물으면 도움이 돼요.", bestTimeHint: "두 시간을 통째로 비운 날", ritual: "완성품에 마음속 약속 하나를 새기듯 담아 보세요.", opener: "안쪽에 한 글자만 새긴다면 뭘 새기고 싶어요?" },
  ],
  water: [
    { name: "강변 산책길", type: "water", secondaryElement: "wood", categoryLabel: "정화지", purposeTags: ["감정 정리", "대화", "회복"], groups: ["peer"], signals: [], scene: "물빛이 얼굴에 일렁이고, 말이 없어도 어색하지 않은 길이에요.", reason: "흐르는 수(水) 곁을 걷는 목(木)의 걸음이라, 굳은 마음이 풀리고 말끝이 부드러워져요.", actionTip: "해가 질 무렵 30분을 걷고 가까운 카페로 옮기세요.", fitStrategy: "나란히 같은 쪽을 보며 걸으세요. 마주 보지 않아서 속마음이 더 쉽게 나와요.", avoidWhen: "찬 바람이 센 밤에는 기분이 가라앉고 괜히 외로워져요. 해가 남아 있을 때 걸으면 도움이 돼요.", bestTimeHint: "바람이 잦아들고 물결이 잔잔한 날", ritual: "물결을 보며 이제 흘려보내도 되는 감정 하나를 정하세요.", opener: "물가에 오면 떠오르는 기억이 있어요?" },
    { name: "바다 근처 조용한 카페", type: "cafe", secondaryElement: "wood", categoryLabel: "공감지", purposeTags: ["공감", "여행", "깊은 대화"], groups: ["resource"], signals: ["hongyeom"], scene: "창 하나가 온통 바다이고, 잔을 쥔 손끝까지 파도 소리가 닿는 자리예요.", reason: "바다는 수(水)의 깊은 품이고 나무 탁자는 목(木)이에요. 큰 물을 보던 마음이 말이 되어 나와요.", actionTip: "창가 자리를 잡고 휴대폰은 가방에 넣어 두세요.", fitStrategy: "바다를 한참 같이 본 뒤, 오래 기억나는 여행 이야기를 꺼내 보세요.", avoidWhen: "비바람이 거친 날에는 마음도 함께 흔들려요. 맑은 날로 옮기면 도움이 돼요.", bestTimeHint: "바람이 자고 창가 자리가 빈 날", ritual: "파도 소리가 들리는 순간, 다음에 가고 싶은 곳을 하나 말해 보세요.", opener: "살면서 제일 오래 바라본 풍경이 뭐예요?" },
    { name: "재즈 바", type: "night", secondaryElement: "fire", categoryLabel: "몽환지", purposeTags: ["감성", "여운", "분위기"], groups: ["expression"], signals: ["hongyeom"], scene: "낮은 조명 아래 콘트라베이스가 울리고, 옆 사람의 숨소리가 가까워지는 자리예요.", reason: "흐르는 음악의 수(水)에 조명의 화(火)가 번지는 곳이라, 차분한 사람의 매력이 또렷해져요.", actionTip: "첫 곡이 끝나면 느낀 점을 한 줄만 나눠 보세요.", fitStrategy: "말을 많이 하기보다 곡과 곡 사이에 짧게 이야기하세요.", avoidWhen: "술이 지나치면 하지 않을 말을 하고 후회해요. 물을 함께 시키고 두 잔에서 멈추면 도움이 돼요.", bestTimeHint: "첫 연주가 시작되는 이른 밤", ritual: "오늘의 곡 하나를 정해 둘만의 표시로 남기세요.", opener: "이 곡에 장면을 하나 붙인다면 어떤 장면일까요?" },
    { name: "수족관", type: "water", secondaryElement: "metal", categoryLabel: "직관지", purposeTags: ["편안함", "관찰", "느린 호감"], groups: ["officer"], signals: [], scene: "푸른 빛이 천천히 흔들리고, 두 사람의 얼굴이 유리에 나란히 비치는 곳이에요.", reason: "물속 세상의 수(水)를 맑은 유리의 금(金)이 감싸고 있어서, 마음을 안전하게 열어 보여요.", actionTip: "가장 오래 본 수조가 어디였는지 서로 말해 보세요.", fitStrategy: "마주 앉기보다 나란히 서서 같은 곳을 보며 이야기하세요.", avoidWhen: "주말 오후처럼 사람이 몰리면 금방 지쳐요. 문 닫기 두 시간 전에 가면 도움이 돼요.", bestTimeHint: "아이들 단체가 돌아간 평일", ritual: "마음이 가장 편해진 수조 앞에서 지금의 감정에 이름을 붙여 보세요.", opener: "여기서 하루 동안 다른 생물이 된다면 뭐가 되고 싶어요?" },
    { name: "항구 도시 숙소", type: "travel", secondaryElement: "metal", categoryLabel: "이동지", purposeTags: ["이동", "우연", "먼 곳의 인연"], groups: ["wealth"], signals: ["yeokma"], scene: "뱃고동이 멀리서 울리고, 골목 끝마다 바다가 조금씩 보이는 동네예요.", reason: "배가 드나드는 수(水)와 부두의 금(金)이 만나는 곳이라, 늘 보던 사람이 아닌 새 얼굴을 만나요.", actionTip: "도착한 날 저녁에 짧은 밤 산책을 넣으세요.", fitStrategy: "일정을 꽉 채우지 말고 부두 산책과 조용한 저녁 식사만 남겨 두세요.", avoidWhen: "이동에 지친 날에는 사람을 잘못 보고 후회해요. 중요한 결정은 다음 날 아침으로 미루면 도움이 돼요.", bestTimeHint: "짐을 풀고 난 첫날", ritual: "항구의 불빛을 보며, 다가오는 사람에게 열어 둘 문 하나를 정하세요.", opener: "여기서 배를 하나 탈 수 있다면 어디로 가고 싶어요?" },
    { name: "호수 둘레길과 온실", type: "nature", secondaryElement: "wood", categoryLabel: "완충지", purposeTags: ["치유", "마음 풀기", "산책"], groups: ["resource"], signals: ["hwagae"], scene: "물안개가 걷히면 건너편 온실의 유리가 먼저 반짝이는 길이에요.", reason: "고요한 수(水)가 온실의 목(木)을 키우는 자리라, 서먹했던 사이도 천천히 풀려요.", actionTip: "호수를 한 바퀴 돈 뒤 온실에 앉아 오늘 좋았던 것을 하나씩 말하세요.", fitStrategy: "결론을 서두르지 말고, 지금 편해진 것부터 이야기하세요.", avoidWhen: "비가 많이 오는 날에는 걸음도 마음도 무거워져 금방 지쳐요. 온실을 먼저 들르면 도움이 돼요.", bestTimeHint: "물안개가 막 걷힌 때", ritual: "물가에서 세 걸음을 천천히 걷고, 관계에 필요한 단어 하나를 떠올려 보세요.", opener: "요즘 마음이 편해지는 시간이 언제예요?" },
  ],
};

// 방향은 한국에서 본 쪽이다. 동=목, 남=화, 서=금, 북=수, 가운데(국내)=토로 읽어 힘이 되는 쪽을 먼저 놓는다.
export type CountryDirection = "동쪽" | "남쪽" | "서쪽" | "국내";
export const DIRECTION_ELEMENT: Record<CountryDirection, DestinyElement> = { 동쪽: "wood", 남쪽: "fire", 서쪽: "metal", 국내: "earth" };

export const COUNTRY_POOL_BY_ELEMENT: Record<DestinyElement, Array<{ country: string; cities: string[]; direction: CountryDirection; mood: string; bestFor: string; travelMood: string }>> = {
  wood: [
    { country: "일본", cities: ["교토", "나라"], direction: "동쪽", mood: "정원과 오래된 절 사이로 초록이 흐르는 도시예요.", bestFor: "느린 대화형 인연", travelMood: "초록의 고요" },
    { country: "뉴질랜드", cities: ["퀸스타운", "오클랜드"], direction: "남쪽", mood: "숲과 초원이 길 끝까지 이어지는 도시예요.", bestFor: "관계 시작의 안정", travelMood: "청량한 확장" },
    { country: "캐나다", cities: ["밴쿠버", "빅토리아"], direction: "동쪽", mood: "큰 나무와 물가가 동네 안까지 들어온 도시예요.", bestFor: "장기 인연 탐색", travelMood: "편안한 도시 자연" },
    { country: "한국", cities: ["제주", "춘천"], direction: "국내", mood: "숲길과 호수를 하루에 함께 걷는 동네예요.", bestFor: "주말 관계 강화", travelMood: "가까운 리셋" },
    { country: "싱가포르", cities: ["마리나", "보타닉 가든"], direction: "남쪽", mood: "높은 건물 사이에 정원이 자라는 도시예요.", bestFor: "취향 기반 인연", travelMood: "정제된 초록" },
  ],
  fire: [
    { country: "스페인", cities: ["바르셀로나", "세비야"], direction: "서쪽", mood: "밤늦도록 거리에 불이 켜져 있는 도시예요.", bestFor: "강렬한 첫만남", travelMood: "열정의 밤" },
    { country: "태국", cities: ["방콕", "치앙마이"], direction: "남쪽", mood: "더운 바람과 등불이 축제처럼 번지는 도시예요.", bestFor: "빠른 친밀도 형성", travelMood: "따뜻한 에너지" },
    { country: "프랑스", cities: ["파리", "니스"], direction: "서쪽", mood: "해가 진 뒤 조명이 그림처럼 켜지는 도시예요.", bestFor: "감정 점화", travelMood: "빛의 무드" },
    { country: "한국", cities: ["서울 성수", "홍대"], direction: "국내", mood: "새로 문을 연 가게마다 사람과 빛이 모이는 동네예요.", bestFor: "즉시성 높은 만남", travelMood: "도시의 리듬" },
    { country: "대만", cities: ["타이베이", "가오슝"], direction: "남쪽", mood: "야시장 불빛 아래로 골목이 이어지는 도시예요.", bestFor: "활동형 데이트", travelMood: "따뜻한 네온" },
  ],
  earth: [
    { country: "이탈리아", cities: ["피렌체", "시에나"], direction: "서쪽", mood: "오래된 돌길이 발걸음을 늦춰 주는 도시예요.", bestFor: "정착형 인연", travelMood: "고전적 온기" },
    { country: "한국", cities: ["경주", "전주"], direction: "국내", mood: "낮은 지붕 사이로 하루가 천천히 가는 동네예요.", bestFor: "현실적 관계 발전", travelMood: "느린 여유" },
    { country: "중국", cities: ["시안", "쑤저우"], direction: "서쪽", mood: "성벽과 물길에 오랜 시간이 쌓인 도시예요.", bestFor: "신뢰 축적", travelMood: "묵직한 시간" },
    { country: "튀르키예", cities: ["이스탄불", "카파도키아"], direction: "서쪽", mood: "흙빛 언덕과 오래된 문명이 겹쳐 있는 도시예요.", bestFor: "동반자형 만남", travelMood: "이국적 안정" },
    { country: "스페인", cities: ["세비야", "그라나다"], direction: "서쪽", mood: "흙벽이 낮의 볕을 밤까지 품고 있는 도시예요.", bestFor: "관계의 진전", travelMood: "따뜻한 역사" },
  ],
  metal: [
    { country: "싱가포르", cities: ["마리나베이", "오차드"], direction: "남쪽", mood: "거리마다 선이 곧고 깨끗한 도시예요.", bestFor: "품격 있는 만남", travelMood: "세련된 질서" },
    { country: "스위스", cities: ["취리히", "제네바"], direction: "서쪽", mood: "시계처럼 정확하고 조용하게 움직이는 도시예요.", bestFor: "신뢰 기반 인연", travelMood: "차분한 고급감" },
    { country: "일본", cities: ["도쿄 긴자", "요코하마"], direction: "동쪽", mood: "작은 물건 하나까지 다듬어 놓은 도시예요.", bestFor: "취향 매칭", travelMood: "도시 미학" },
    { country: "프랑스", cities: ["파리", "리옹"], direction: "서쪽", mood: "안목을 가진 사람들이 골목마다 모이는 도시예요.", bestFor: "지적 로맨스", travelMood: "우아한 감도" },
    { country: "한국", cities: ["청담", "한남"], direction: "국내", mood: "작은 갤러리와 잘 정돈된 가게가 이어지는 동네예요.", bestFor: "관계의 수준 정렬", travelMood: "모던 럭셔리" },
  ],
  water: [
    { country: "일본", cities: ["홋카이도", "오타루"], direction: "동쪽", mood: "눈 내린 운하에 불빛이 비치는 도시예요.", bestFor: "감정 교류형 인연", travelMood: "눈과 물의 감성" },
    { country: "이탈리아", cities: ["베네치아", "코모"], direction: "서쪽", mood: "길이 곧 물길이라 걸음이 느려지는 도시예요.", bestFor: "로맨틱 대화", travelMood: "운하의 여운" },
    { country: "포르투갈", cities: ["포르투", "리스본"], direction: "서쪽", mood: "강이 바다를 만나는 언덕 위의 도시예요.", bestFor: "오래 기억될 만남", travelMood: "잔잔한 파도" },
    { country: "한국", cities: ["부산", "강릉"], direction: "국내", mood: "파도 소리를 들으며 저녁을 걷는 동네예요.", bestFor: "주말 인연 강화", travelMood: "파도와 저녁" },
    { country: "스위스", cities: ["루체른", "인터라켄"], direction: "서쪽", mood: "맑은 호수가 도시 한가운데 놓인 곳이에요.", bestFor: "깊은 감정 연결", travelMood: "맑은 호수" },
  ],
};

// 오행이 힘을 얻는 달과 시간. 달은 절기로 센 월지(인묘진=2~4월 …), 시간은 십이지시(인묘진시 …)에서 만나기 좋은 때만 남겼다.
export const ELEMENT_TIMING_MAP: Record<DestinyElement, { seasons: string[]; months: string[]; times: string[] }> = {
  wood: { seasons: ["봄"], months: ["2월", "3월", "4월"], times: ["05:00~07:00", "07:00~09:00"] },
  fire: { seasons: ["여름"], months: ["5월", "6월", "7월"], times: ["09:00~11:00", "11:00~13:00"] },
  earth: { seasons: ["환절기"], months: ["1월", "4월", "7월", "10월"], times: ["13:00~15:00", "19:00~21:00"] },
  metal: { seasons: ["가을"], months: ["8월", "9월", "10월"], times: ["15:00~17:00", "17:00~19:00"] },
  water: { seasons: ["겨울"], months: ["11월", "12월", "1월"], times: ["21:00~23:00", "23:00~01:00"] },
};

export const DESTINY_ITEM_BY_ELEMENT: Record<DestinyElement, Array<{ item: string; usage: string; reason: string }>> = {
  wood: [
    { item: "초록 포인트 스카프", usage: "산책/북카페 방문 시 착용", reason: "목 기운의 부드러운 확장성을 살립니다." },
    { item: "플라워 모티프 키링", usage: "가방 지퍼에 부착", reason: "자연스러운 호감 신호를 만듭니다." },
    { item: "우디 계열 향", usage: "손목/목 뒤에 소량", reason: "편안한 대화 리듬을 유도합니다." },
  ],
  fire: [
    { item: "레드/핑크 립 포인트", usage: "첫 만남 전 짧게 보정", reason: "화 기운의 존재감을 살립니다." },
    { item: "조명 반사 액세서리", usage: "야간 데이트에 매치", reason: "첫인상 에너지를 강화합니다." },
    { item: "시트러스 플로럴 향수", usage: "외출 20분 전 사용", reason: "화 기운의 온도를 균형 있게 올립니다." },
  ],
  earth: [
    { item: "베이지 레더 소품", usage: "지갑/다이어리로 휴대", reason: "토 기운의 안정감을 키웁니다." },
    { item: "편안한 로퍼", usage: "도보 데이트에 고정", reason: "관계 속 지속성을 강화합니다." },
    { item: "종이 다이어리", usage: "약속 후 메모", reason: "현실적인 관계 운영에 유리합니다." },
  ],
  metal: [
    { item: "실버 워치", usage: "미팅/전시 방문 시 착용", reason: "금 기운의 정돈된 이미지를 완성합니다." },
    { item: "화이트 셔츠", usage: "첫 인연 자리의 기본 룩", reason: "깔끔한 신뢰감을 만듭니다." },
    { item: "클린 머스크 향", usage: "작은 용량으로 레이어링", reason: "세련된 인상을 오래 유지합니다." },
  ],
  water: [
    { item: "네이비 포인트 아우터", usage: "저녁 산책 시 착용", reason: "수 기운의 안정적인 감정선을 지켜줍니다." },
    { item: "물결 모티프 액세서리", usage: "목걸이/팔찌로 매치", reason: "부드러운 공감 에너지를 강화합니다." },
    { item: "잔향형 우디 아쿠아 향", usage: "가볍게 1~2회 사용", reason: "깊은 대화 분위기를 돕습니다." },
  ],
};

export const STYLING_GUIDE_BY_ELEMENT: Record<DestinyElement, { colors: string[]; mood: string; outfit: string; fragrance: string; accessory: string }> = {
  wood: {
    colors: ["세이지 그린", "아이보리", "올리브"],
    mood: "자연스럽고 지적인 부드러움",
    outfit: "가벼운 니트 + 롱스커트 혹은 셔츠 + 데님",
    fragrance: "우디 허브",
    accessory: "플라워 또는 리프 모티프",
  },
  fire: {
    colors: ["로즈 핑크", "코랄", "와인"],
    mood: "생기 있고 시선을 끄는 로맨틱",
    outfit: "실루엣이 살아있는 상의 + 포인트 아이템",
    fragrance: "플로럴 시트러스",
    accessory: "빛 반사 이어링",
  },
  earth: {
    colors: ["베이지", "카멜", "웜 브라운"],
    mood: "안정적이고 신뢰감 있는 포근함",
    outfit: "셋업 혹은 가디건 + 편안한 팬츠",
    fragrance: "소프트 머스크",
    accessory: "레더 스트랩 시계",
  },
  metal: {
    colors: ["화이트", "실버", "차콜"],
    mood: "절제된 세련미와 품격",
    outfit: "테일러드 자켓 + 미니멀 실루엣",
    fragrance: "클린 머스크",
    accessory: "실버 주얼리",
  },
  water: {
    colors: ["네이비", "딥블루", "블랙"],
    mood: "깊고 감성적인 고요",
    outfit: "드레이프가 있는 상의 + 다크 톤 룩",
    fragrance: "아쿠아 우디",
    accessory: "물결 라인 액세서리",
  },
};

// 십성 무리(일간을 뺀 글자에서 가장 많은 쪽)마다 사람을 만나는 버릇.
export const TEN_STAR_MEETING_STYLE: Record<TenStarGroup, { label: string; title: string; description: string; examples: string[]; caution: string; placeReason: string; avoidPatterns: string[]; help: string; reminder: string }> = {
  expression: {
    label: "표현의 힘(식상)",
    title: destinyMeetingPlaceMappingText("tenStar.expression.title"),
    description: destinyMeetingPlaceMappingText("tenStar.expression.description"),
    examples: ["원데이 클래스", "공연/체험형 전시", "SNS 기반 소모임"],
    caution: "재미있게 말하다 보면 정작 듣는 시간을 놓쳐요. 질문 하나를 던지고 1분만 기다리면 도움이 돼요.",
    placeReason: "말과 표현의 기운(식상)이 가장 큰 사주라, 함께 보고 만드는 자리에서 매력이 먼저 나와요.",
    avoidPatterns: ["메시지로만 들뜨고 만날 날은 미루는 버릇", "하고 싶은 말을 다 쏟아 낸 뒤 후회하는 버릇"],
    help: "말이 길어진다 싶을 때 만날 날짜부터 정하면 도움이 돼요.",
    reminder: "재미있게 말하는 사람보다 끝까지 들어 주는 사람으로 기억되세요.",
  },
  wealth: {
    label: "현실 감각(재성)",
    title: destinyMeetingPlaceMappingText("tenStar.wealth.title"),
    description: destinyMeetingPlaceMappingText("tenStar.wealth.description"),
    examples: ["로컬 맛집", "쇼핑/디자인 거리", "생활형 동네 카페"],
    caution: "조건부터 맞춰 보다가 마음이 보내는 신호를 놓쳐요. 헤어진 뒤 좋았던 순간 하나를 먼저 적으면 도움이 돼요.",
    placeReason: "현실 감각(재성)이 가장 큰 사주라, 고르고 먹고 사는 생활 장면에서 마음이 빨리 통해요.",
    avoidPatterns: ["좋은 조건인지부터 따져 보는 버릇", "먼저 다 해 주고 나서 서운해하는 버릇"],
    help: "해 주기 전에 상대가 바라는 것부터 물으면 도움이 돼요.",
    reminder: "챙겨 주는 손을 잠시 내려놓고, 당신의 오늘이 어땠는지 먼저 들려주세요.",
  },
  officer: {
    label: "책임감(관성)",
    title: destinyMeetingPlaceMappingText("tenStar.officer.title"),
    description: destinyMeetingPlaceMappingText("tenStar.officer.description"),
    examples: ["스터디", "직무 세미나", "자격 과정"],
    caution: "실수하지 않으려다 때를 놓쳐요. 가벼운 제안을 한 번 먼저 건네면 도움이 돼요.",
    placeReason: "약속과 예의를 지키는 기운(관성)이 가장 큰 사주라, 시간이 정해진 단정한 자리에서 믿음이 쌓여요.",
    avoidPatterns: ["예의를 차리느라 마음을 숨기는 버릇", "실수할까 봐 첫 연락을 미루는 버릇"],
    help: "완벽한 말을 찾기 전에 짧은 안부부터 보내면 도움이 돼요.",
    reminder: "빈틈없는 모습보다 웃는 얼굴 한 번이 먼저예요.",
  },
  resource: {
    label: "배움의 힘(인성)",
    title: destinyMeetingPlaceMappingText("tenStar.resource.title"),
    description: destinyMeetingPlaceMappingText("tenStar.resource.description"),
    examples: ["도서관", "명상 클래스", "독립 전시"],
    caution: "속으로만 정리하다가 좋은 때를 놓쳐요. 고개를 끄덕이고 한마디로 답하면 도움이 돼요.",
    placeReason: "배우고 생각하는 기운(인성)이 가장 큰 사주라, 조용히 머무는 자리에서 속마음이 열려요.",
    avoidPatterns: ["생각만 하고 표현을 미루는 버릇", "상대가 먼저 알아주기를 기다리는 버릇"],
    help: "마음속 생각을 절반만이라도 그날 안에 말하면 도움이 돼요.",
    reminder: "‘아무거나 괜찮아요’ 대신 ‘나는 이게 좋아요’라고 고른 것을 말해 주세요.",
  },
  peer: {
    label: "내 힘(비겁)",
    title: destinyMeetingPlaceMappingText("tenStar.peer.title"),
    description: destinyMeetingPlaceMappingText("tenStar.peer.description"),
    examples: ["동호회", "팀 스포츠", "친구 소개 모임"],
    caution: "친구처럼만 지내다 때를 놓쳐요. 모임이 끝난 뒤 둘만의 20분을 만들면 도움이 돼요.",
    placeReason: "스스로 움직이는 기운(비겁)이 가장 큰 사주라, 나란히 걷고 함께 움직이는 자리에서 가까워져요.",
    avoidPatterns: ["친구처럼만 지내다 때를 놓치는 버릇", "지지 않으려고 말끝을 세우는 버릇"],
    help: "편한 사이일수록 ‘오늘 반가웠다’를 소리 내어 말하면 도움이 돼요.",
    reminder: "이기는 한마디보다 져 주는 웃음이 더 오래 기억돼요.",
  },
};

// 사주에 실제로 있는 신살만 쓴다(승인 신살 표).
export const SIGNAL_STYLE: Record<MeetingSignal, { label: string; title: string; description: string; placeReason: string; examples: string[]; caution: string }> = {
  dohwa: {
    label: "도화", title: "도화 강화 루트", description: "사람들의 눈길이 모이는 예술·사진 무대에서 도화의 매력이 또렷해져요.",
    placeReason: "사주에 도화(桃花)가 있어, 사람들의 눈길이 모이는 자리에서 매력이 잘 드러나요.",
    examples: ["사진 전시 오프닝", "라이브 공연장", "감성 팝업"], caution: "관심을 많이 받는 날일수록 마음이 흔들려요. 다음 약속을 한 사람과만 잡으면 도움이 돼요.",
  },
  hongyeom: {
    label: "홍염", title: "홍염 무드 루트", description: "야경과 향, 옷차림이 홍염의 분위기를 깊게 해요.",
    placeReason: "홍염(紅艶)을 타고나서, 불빛이 낮은 자리에서 분위기가 깊어져요.",
    examples: ["루프탑", "야간 산책", "분위기 카페"], caution: "분위기에 취하면 조급해져요. 한 번 만난 뒤 이틀을 두고 연락하면 도움이 돼요.",
  },
  hwagae: {
    label: "화개", title: "화개 감성 루트", description: "고요한 전시·사찰·서점에서 깊은 이야기가 열려요.",
    placeReason: "화개(華蓋)가 있어, 조용히 무언가에 빠져드는 자리에서 속 깊은 사람으로 보여요.",
    examples: ["독립서점", "사찰 산책", "소규모 전시"], caution: "침묵이 길어지면 오해를 받아요. 지금 본 것을 한마디로 말하면 도움이 돼요.",
  },
  yeokma: {
    label: "역마", title: "역마 이동 루트", description: "길을 떠난 곳, 짐을 푼 곳에서 새 인연이 보여요.",
    placeReason: "역마(驛馬)가 움직이는 사주라, 사는 동네를 벗어날 때 새 인연이 보여요.",
    examples: ["공항 라운지", "기차역 카페", "항구 도시 숙소"], caution: "계획 없이 떠나면 금방 지쳐요. 돌아오는 시간만 먼저 정해 두면 도움이 돼요.",
  },
};

// 한 줄 요약의 그림. 사주가 가장 먼저 찾는 오행에서 고른다.
export const ELEMENT_SCENE: Record<DestinyElement, string> = {
  wood: "새잎이 돋는 숲길",
  fire: "불빛이 따뜻하게 고인 자리",
  earth: "볕이 오래 머문 마당",
  metal: "맑게 닦아 놓은 창가",
  water: "물빛이 일렁이는 자리",
};

// 덜어낼 오행이 넘치는 장소와, 거기서 생기는 마음.
export const AVOID_PLACE_BY_ELEMENT: Record<DestinyElement, string[]> = {
  wood: ["약속이 줄줄이 이어지는 큰 모임", "인적이 드문 깊은 숲길"],
  fire: ["음악이 지나치게 큰 술집", "뙤약볕 아래 오래 서 있는 행사장"],
  earth: ["창이 없는 지하 공간", "움직일 틈 없이 붐비는 실내"],
  metal: ["서로를 재어 보는 소개 행사", "말소리까지 조심해야 하는 딱딱한 자리"],
  water: ["비 오는 날 늦은 밤의 물가", "옆 사람 얼굴도 안 보이는 어두운 술자리"],
};
export const AVOID_REASON_BY_ELEMENT: Record<DestinyElement, string> = {
  wood: "벌여 놓은 일이 많아져 눈앞의 한 사람을 놓쳐요.",
  fire: "마음이 조급해져서 결론부터 내리려고 해요.",
  earth: "몸이 무거워져서 먼저 다가가는 일을 미루게 돼요.",
  metal: "서로를 재게 되어 말이 서운하게 들려요.",
  water: "생각이 깊어져서 상대의 말까지 외롭게 들려요.",
};
