/* saju-engine middle chunk — TAROT_DATA · 숙요/타로 플로우 · 퀀텀 명리 UI
 * 로드 순서: js/saju-engine.js → (본 파일) → js/core/saju/reportDashboard.js → js/saju-engine-continuation.js
 * 알고리즘/데이터는 원본과 동일하게 유지 (이동만). */
var SY_AI_TARGETS = [
  { id: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/' },
  { id: 'gemini', label: '제미나이', url: 'https://gemini.google.com/app' },
  { id: 'claude', label: '클로드', url: 'https://claude.ai/new' },
  { id: 'grok', label: '그록', url: 'https://grok.com/' }
];
var SAJU_QUANTUM_TEXT_TRANSLATIONS = {
  ko: {
    "sq_10033_prop_title": "오래된 약속처럼 남는 인연",
    "sq_10034_prop_subtitle": "미완의 숙제와 설명하기 어려운 익숙함",
    "sq_10047_prop_title": "강하게 끌리지만 경계가 필요한 인연",
    "sq_10048_prop_subtitle": "흔들림과 방향 전환이 함께 일어나는 관계",
    "sq_10061_prop_title": "나를 거울처럼 비추는 인연",
    "sq_10062_prop_subtitle": "닮은 영혼과 반복되는 패턴",
    "sq_10075_prop_title": "오래된 품처럼 편안한 인연",
    "sq_10076_prop_subtitle": "보호와 돌봄이 자연스럽게 흐르는 관계",
    "sq_10089_prop_title": "서로 다른 온도를 배우는 인연",
    "sq_10090_prop_subtitle": "속도 차이와 보완이 함께 흐르는 관계",
    "sq_10103_prop_title": "서로를 밀어 올리는 성장 계약형 인연",
    "sq_10104_prop_subtitle": "목표와 현실 과제가 관계를 움직이는 구조",
    "sq_10378_attr_aria_label": "숙요 전생 인연 AI 질문문",
    "sq_10638_prop_title": "거울형 인연",
    "sq_10639_prop_subtitle": "나와 닮은 결이 빠르게 맞닿는 관계",
    "sq_10650_prop_title": "전생형 인연",
    "sq_10651_prop_subtitle": "설명하기 어려운 익숙함과 여운이 남는 관계",
    "sq_10662_prop_title": "안정형 인연",
    "sq_10663_prop_subtitle": "편안함과 보호감이 생활 속에 자라는 관계",
    "sq_10674_prop_title": "배움형 인연",
    "sq_10675_prop_subtitle": "속도와 온도 차이를 조율하는 관계",
    "sq_10686_prop_title": "강렬형 인연",
    "sq_10687_prop_subtitle": "끌림과 흔들림이 함께 올라오는 관계",
    "sq_10698_prop_title": "성장형 인연",
    "sq_10699_prop_subtitle": "목표와 역할이 서로를 밀어 올리는 관계",
    "sq_11303_prop_title": "첫 만남의 끌림",
    "sq_11304_prop_title": "관계의 발전 양상",
    "sq_11305_prop_title": "주의할 점과 극복법",
    "sq_11349_prop_label": "연애",
    "sq_11350_prop_label": "결혼",
    "sq_11351_prop_label": "재회",
    "sq_11352_prop_label": "썸·연락",
    "sq_11353_prop_label": "일·사업",
    "sq_11449_prop_label": "끌림 지수",
    "sq_11450_prop_label": "안정감 지수",
    "sq_11451_prop_label": "대화 지수",
    "sq_11452_prop_label": "신뢰 지수",
    "sq_11453_prop_label": "갈등 회복력",
    "sq_11454_prop_label": "집착·소모 가능성",
    "sq_11455_prop_label": "장기 지속력",
    "sq_11456_prop_label": "결혼 적합도",
    "sq_11457_prop_label": "재회 가능성",
    "sq_11458_prop_label": "현실 조화력",
    "sq_11494_prop_title": "1구간 · 온도 맞추기",
    "sq_11503_prop_title": "2구간 · 마음 열기",
    "sq_11512_prop_title": "3구간 · 흔들림 조율",
    "sq_11521_prop_title": "4구간 · 약속 정리",
    "sq_11594_prop_title": "앞으로 30일 관계 타이밍",
    "sq_11615_prop_title": "강한 파동을 경계선으로 다루는 관계",
    "sq_11621_prop_title": "정서의 온도를 꾸준히 쌓는 관계",
    "sq_11627_prop_title": "목표와 감정을 함께 정렬하는 관계",
    "sq_11633_prop_title": "안정 속에 새로움을 심는 관계",
    "sq_11639_prop_title": "거울처럼 반응하는 관계",
    "sq_11645_prop_title": "오래된 인연감을 현실로 내리는 관계",
    "sq_11651_prop_title": "속도와 진심을 조율하는 관계",
    "sq_11669_prop_title": "마음 열기",
    "sq_11677_prop_title": "관계 정의",
    "sq_11685_prop_title": "서운함 전달",
    "sq_11693_prop_title": "갈등 직후",
    "sq_11701_prop_title": "거리 조율",
    "sq_11709_prop_title": "재접속",
    "sq_11724_prop_title": "첫 문장",
    "sq_11725_prop_title": "중간 문장",
    "sq_11726_prop_title": "마무리 문장",
    "sq_11745_prop_title": "강렬한 끌림이 시험으로 변하는 순간",
    "sq_11750_prop_title": "편안함 뒤에 서운함이 고이는 순간",
    "sq_11755_prop_title": "목표는 맞지만 마음이 밀리는 순간",
    "sq_11760_prop_title": "안정이 당연함으로 변하는 순간",
    "sq_11765_prop_title": "상대가 내 그림자를 비추는 순간",
    "sq_11770_prop_title": "운명감이 현실 책임을 흐리는 순간",
    "sq_11775_prop_title": "마음 읽기 기대가 커지는 순간",
    "sq_11794_prop_title": "확인 욕구가 사랑의 증거처럼 느껴질 때",
    "sq_11800_prop_title": "침묵이 휴식이 아니라 벌처럼 쓰일 때",
    "sq_11806_prop_title": "역할 피로가 쌓일 때",
    "sq_11812_prop_title": "거리감이 상상으로 채워질 때",
    "sq_11845_prop_title": "헤어짐을 협박처럼 쓰기",
    "sq_11846_prop_title": "상대의 침묵을 마음 없음으로 단정하기",
    "sq_11847_prop_title": "과거 상처를 한꺼번에 소환하기",
    "sq_11848_prop_title": "연락 빈도로 사랑을 채점하기",
    "sq_11897_prop_title": "연애",
    "sq_11905_prop_title": "결혼",
    "sq_11913_prop_title": "재회",
    "sq_11921_prop_title": "비밀연애",
    "sq_11929_prop_title": "장거리",
    "sq_11937_prop_title": "협업",
    "sq_1196_prop_label": "비견",
    "sq_1197_prop_label": "겁재",
    "sq_11984_prop_title": "관계 온도 기록",
    "sq_11985_prop_title": "연락 기준 정리",
    "sq_11986_prop_title": "감정 한 문장 전달",
    "sq_11987_prop_title": "작은 약속 실행",
    "sq_11988_prop_title": "금기 행동 차단",
    "sq_11989_prop_title": "현실 합의",
    "sq_1198_prop_label": "식신",
    "sq_11990_prop_title": "다음 리듬 결정",
    "sq_11993_prop_title": "숙요점 전문가 종합판정",
    "sq_11999_prop_title": "관계 조율",
    "sq_1199_prop_label": "상관",
    "sq_1200_prop_label": "편재",
    "sq_1201_prop_label": "정재",
    "sq_1202_prop_label": "편관",
    "sq_1203_prop_label": "정관",
    "sq_1204_prop_label": "편인",
    "sq_1205_prop_label": "정인",
    "sq_12083_attr_aria_label": "숙요점 1년운 전체 해석 무료 보기",
    "sq_12360_prop_title": "숙요점 1년운 전체 해석 잠금 해제",
    "sq_12405_attr_aria_label": "숙요점 1년운 조회 연도",
    "sq_12453_prop_title": "연도별 관계 흐름",
    "sq_12456_prop_label": "3년 보기",
    "sq_12457_prop_label": "5년 보기",
    "sq_12458_prop_label": "10년 보기",
    "sq_12518_prop_title": "끝내지 못한 연서",
    "sq_12519_prop_title": "궁정의 라이벌",
    "sq_12520_prop_title": "전장의 전사와 치유자",
    "sq_12521_prop_title": "승려와 공주의 약속",
    "sq_12522_prop_title": "별을 읽는 점성가와 오라클",
    "sq_12523_prop_title": "상인과 유목민",
    "sq_12524_prop_title": "왕과 책사",
    "sq_12525_prop_title": "배신한 자와 남겨진 자",
    "sq_12526_prop_title": "수호자와 길 잃은 아이",
    "sq_12527_prop_title": "도망친 신부와 추적자",
    "sq_12528_prop_title": "갈라진 쌍둥이 불꽃",
    "sq_12529_prop_title": "스승과 제자",
    "sq_12530_prop_title": "선장과 등대지기",
    "sq_12531_prop_title": "패장과 노래꾼",
    "sq_12532_prop_title": "신전의 사제와 금지된 손님",
    "sq_12533_prop_title": "사막의 맹세",
    "sq_12534_prop_title": "달궁의 기억",
    "sq_12535_prop_title": "마을의 어린 시절",
    "sq_12536_prop_title": "처형 날의 후회",
    "sq_12537_prop_title": "옛 수도의 서점",
    "sq_12538_prop_title": "무당과 상처 입은 영혼",
    "sq_12539_prop_title": "적국의 첩자",
    "sq_12540_prop_title": "왕실 근위대와 숨겨진 후계자",
    "sq_12541_prop_title": "엇갈린 여행자",
    "sq_13115_prop_message": "프롬프트를 생성할 수 없습니다.",
    "sq_13210_prop_message": "기본 숙요점 결과를 먼저 계산해 주세요.",
    "sq_13221_prop_message": "궁합·재회·이별 질문은 숙요 궁합 계산을 먼저 만든 뒤 프롬프트를 생성해 주세요.",
    "sq_14399_attr_placeholder": "예: 이 관계가 오래 가려면 어떤 대화 습관을 먼저 바꿔야 할까?",
    "sq_14916_prop_label": "년주",
    "sq_14917_prop_label": "월주",
    "sq_14918_prop_label": "일주",
    "sq_14919_prop_label": "시주",
    "sq_1493_prop_label": "오늘의 운세",
    "sq_1506_prop_label": "연애운",
    "sq_1519_prop_label": "재회운",
    "sq_1532_prop_label": "직장·커리어운",
    "sq_1545_prop_label": "재물운",
    "sq_1558_prop_label": "건강운",
    "sq_1571_prop_label": "시험·합격운",
    "sq_1584_prop_label": "대인관계운",
    "sq_1967_attr_label": "혼합 조율",
    "sq_1970_attr_label": "한 기운 집중",
    "sq_1973_attr_label": "생조와 전환",
    "sq_1976_attr_label": "충돌과 조율",
    "sq_2672_prop_title": "⚡ 극대 극의 발복 조화",
    "sq_2677_prop_title": "⚡ 과유불급 경고",
    "sq_2681_prop_title": "✨ 보완 후보 충전",
    "sq_2689_prop_title": "🤝 지지합",
    "sq_3024_prop_label": "봄(3~5월)",
    "sq_3025_prop_label": "여름(6~7월)",
    "sq_3026_prop_label": "환절(8~9월)",
    "sq_3027_prop_label": "가을(10~11월)",
    "sq_3028_prop_label": "겨울(12~2월)",
    "sq_3287_prop_label": "깊은 회복의 달",
    "sq_3288_prop_label": "새싹이 트는 달",
    "sq_3289_prop_label": "성장문이 열리는 달",
    "sq_3290_prop_label": "중심을 고르는 달",
    "sq_3291_prop_label": "빛이 번지는 달",
    "sq_3292_prop_label": "활력이 솟는 달",
    "sq_3293_prop_label": "숨을 고르는 달",
    "sq_3294_prop_label": "정리의 문이 서는 달",
    "sq_3295_prop_label": "결실을 고르는 달",
    "sq_3296_prop_label": "깊이가 돌아오는 달",
    "sq_3297_prop_label": "내면이 깊어지는 달",
    "sq_3298_prop_label": "한 해를 봉하는 달",
    "sq_4052_prop_title": "오늘의 미션",
    "sq_4202_prop_headline": "따뜻한 반응형",
    "sq_4218_prop_title": "[친구 관계] 편을 먼저 들어주는 사람",
    "sq_4219_prop_title": "[연애 관계] 다정함이 기본 장착된 타입",
    "sq_4220_prop_title": "[가족 관계] 익숙할수록 더 많이 참는 편",
    "sq_4221_prop_title": "[직장/팀 관계] 분위기를 부드럽게 만드는 사람",
    "sq_4222_prop_title": "[말투 위험 구간] 너무 괜찮은 척하는 버릇",
    "sq_4223_prop_title": "[관계 회로 디버깅] 조심하면 좋아지는 포인트",
    "sq_4228_prop_title": "좋아하는 사람 앞에서의 태도",
    "sq_4229_prop_title": "연락 스타일",
    "sq_4230_prop_title": "서운함을 처리하는 방식",
    "sq_4231_prop_title": "싸울 때의 패턴",
    "sq_4232_prop_title": "상대가 느끼는 장점",
    "sq_4233_prop_title": "상대가 느끼는 단점",
    "sq_4234_prop_title": "연애 조언",
    "sq_4239_prop_title": "업무 스타일",
    "sq_4240_prop_title": "돈 관리 성향",
    "sq_4241_prop_title": "위기 대응",
    "sq_4242_prop_title": "결정력과 루틴",
    "sq_4243_prop_title": "너무 계산적으로 보일 수 있는 지점",
    "sq_4248_prop_title": "감정 번역 오류",
    "sq_4249_prop_title": "말투 과냉각 현상",
    "sq_4250_prop_title": "결정 지연 또는 과잉 분석",
    "sq_4251_prop_title": "공감 타이밍 누락",
    "sq_4252_prop_title": "혼자 결론 내리는 습관",
    "sq_4257_prop_title": "오늘 바로 해볼 것",
    "sq_4258_prop_title": "대화할 때 조심할 것",
    "sq_4259_prop_title": "연애에서 써먹을 것",
    "sq_4260_prop_title": "일할 때 써먹을 것",
    "sq_4261_prop_title": "멘탈이 흔들릴 때 쓸 것",
    "sq_4264_prop_title": "공감형 방화벽 미션",
    "sq_4271_prop_headline": "하이브리드 분석형",
    "sq_4287_prop_title": "[친구 관계] 공감도 하고 정리도 해주는 친구",
    "sq_4288_prop_title": "[연애 관계] 좋아할수록 생각이 많아지는 타입",
    "sq_4289_prop_title": "[가족 관계] 이해와 현실 체크를 번갈아 쓰는 편",
    "sq_4290_prop_title": "[직장/팀 관계] 조율자이자 정리자",
    "sq_4291_prop_title": "[말투 위험 구간] 완충어 뒤에 팩트가 바로 오는 패턴",
    "sq_4292_prop_title": "[관계 회로 디버깅] 조심하면 좋아지는 포인트",
    "sq_4297_prop_title": "좋아하는 사람 앞에서의 태도",
    "sq_4298_prop_title": "연락 스타일",
    "sq_4299_prop_title": "서운함을 처리하는 방식",
    "sq_4300_prop_title": "싸울 때의 패턴",
    "sq_4301_prop_title": "상대가 느끼는 장점",
    "sq_4302_prop_title": "상대가 느끼는 단점",
    "sq_4303_prop_title": "연애 조언",
    "sq_4308_prop_title": "업무 스타일",
    "sq_4309_prop_title": "돈 관리 성향",
    "sq_4310_prop_title": "위기 대응",
    "sq_4311_prop_title": "결정력과 루틴",
    "sq_4312_prop_title": "너무 계산적으로 보일 수 있는 지점",
    "sq_4317_prop_title": "감정 번역 오류",
    "sq_4318_prop_title": "말투 과냉각 현상",
    "sq_4319_prop_title": "결정 지연 또는 과잉 분석",
    "sq_4320_prop_title": "공감 타이밍 누락",
    "sq_4321_prop_title": "혼자 결론 내리는 습관",
    "sq_4326_prop_title": "오늘 바로 해볼 것",
    "sq_4327_prop_title": "대화할 때 조심할 것",
    "sq_4328_prop_title": "연애에서 써먹을 것",
    "sq_4329_prop_title": "일할 때 써먹을 것",
    "sq_4330_prop_title": "멘탈이 흔들릴 때 쓸 것",
    "sq_4333_prop_title": "하이브리드 미션",
    "sq_4340_prop_headline": "현실 조율형",
    "sq_4356_prop_title": "[친구 관계] 공감도 현실도 챙기는 중재형",
    "sq_4357_prop_title": "[연애 관계] 따뜻하지만 허술하진 않은 타입",
    "sq_4358_prop_title": "[가족 관계] 애정과 기준이 함께 있는 편",
    "sq_4359_prop_title": "[직장/팀 관계] 신뢰감 있는 실무형 조율자",
    "sq_4360_prop_title": "[말투 위험 구간] 부드럽지만 판단은 분명한 문장",
    "sq_4361_prop_title": "[관계 회로 디버깅] 조심하면 좋아지는 포인트",
    "sq_4366_prop_title": "좋아하는 사람 앞에서의 태도",
    "sq_4367_prop_title": "연락 스타일",
    "sq_4368_prop_title": "서운함을 처리하는 방식",
    "sq_4369_prop_title": "싸울 때의 패턴",
    "sq_4370_prop_title": "상대가 느끼는 장점",
    "sq_4371_prop_title": "상대가 느끼는 단점",
    "sq_4372_prop_title": "연애 조언",
    "sq_4377_prop_title": "업무 스타일",
    "sq_4378_prop_title": "돈 관리 성향",
    "sq_4379_prop_title": "위기 대응",
    "sq_4380_prop_title": "결정력과 루틴",
    "sq_4381_prop_title": "너무 계산적으로 보일 수 있는 지점",
    "sq_4386_prop_title": "감정 번역 오류",
    "sq_4387_prop_title": "말투 과냉각 현상",
    "sq_4388_prop_title": "결정 지연 또는 과잉 분석",
    "sq_4389_prop_title": "공감 타이밍 누락",
    "sq_4390_prop_title": "혼자 결론 내리는 습관",
    "sq_4395_prop_title": "오늘 바로 해볼 것",
    "sq_4396_prop_title": "대화할 때 조심할 것",
    "sq_4397_prop_title": "연애에서 써먹을 것",
    "sq_4398_prop_title": "일할 때 써먹을 것",
    "sq_4399_prop_title": "멘탈이 흔들릴 때 쓸 것",
    "sq_4402_prop_title": "현실 밸런스 미션",
    "sq_4409_prop_headline": "고정밀 해결형",
    "sq_4425_prop_title": "[친구 관계] 현실 조언이 먼저 나오는 친구",
    "sq_4426_prop_title": "[연애 관계] 좋아할수록 더 허술하지 않으려는 사람",
    "sq_4427_prop_title": "[가족 관계] 챙김과 통제가 붙어 보일 수 있음",
    "sq_4428_prop_title": "[직장/팀 관계] 기준을 세워주는 실전형",
    "sq_4429_prop_title": "[말투 위험 구간] 사실 확인이 차단 통보처럼 들리는 순간",
    "sq_4430_prop_title": "[관계 회로 디버깅] 조심하면 좋아지는 포인트",
    "sq_4435_prop_title": "좋아하는 사람 앞에서의 태도",
    "sq_4436_prop_title": "연락 스타일",
    "sq_4437_prop_title": "서운함을 처리하는 방식",
    "sq_4438_prop_title": "싸울 때의 패턴",
    "sq_4439_prop_title": "상대가 느끼는 장점",
    "sq_4440_prop_title": "상대가 느끼는 단점",
    "sq_4441_prop_title": "연애 조언",
    "sq_4446_prop_title": "업무 스타일",
    "sq_4447_prop_title": "돈 관리 성향",
    "sq_4448_prop_title": "위기 대응",
    "sq_4449_prop_title": "결정력과 루틴",
    "sq_4450_prop_title": "너무 계산적으로 보일 수 있는 지점",
    "sq_4455_prop_title": "감정 번역 오류",
    "sq_4456_prop_title": "말투 과냉각 현상",
    "sq_4457_prop_title": "결정 지연 또는 과잉 분석",
    "sq_4458_prop_title": "공감 타이밍 누락",
    "sq_4459_prop_title": "혼자 결론 내리는 습관",
    "sq_4464_prop_title": "오늘 바로 해볼 것",
    "sq_4465_prop_title": "대화할 때 조심할 것",
    "sq_4466_prop_title": "연애에서 써먹을 것",
    "sq_4467_prop_title": "일할 때 써먹을 것",
    "sq_4468_prop_title": "멘탈이 흔들릴 때 쓸 것",
    "sq_4471_prop_title": "로직 밸런스 미션",
    "sq_4478_prop_headline": "극한 냉정형",
    "sq_4494_prop_title": "[친구 관계] 위기에서 가장 믿음직한 사람",
    "sq_4495_prop_title": "[연애 관계] 좋아할수록 더 현실 검증이 심해지는 타입",
    "sq_4496_prop_title": "[가족 관계] 책임감이 통제로 읽힐 수 있음",
    "sq_4497_prop_title": "[직장/팀 관계] 냉정한 수습형 리더 자질",
    "sq_4498_prop_title": "[말투 위험 구간] 사실은 맞지만 체감은 너무 셈",
    "sq_4499_prop_title": "[관계 회로 디버깅] 조심하면 좋아지는 포인트",
    "sq_4504_prop_title": "좋아하는 사람 앞에서의 태도",
    "sq_4505_prop_title": "연락 스타일",
    "sq_4506_prop_title": "서운함을 처리하는 방식",
    "sq_4507_prop_title": "싸울 때의 패턴",
    "sq_4508_prop_title": "상대가 느끼는 장점",
    "sq_4509_prop_title": "상대가 느끼는 단점",
    "sq_4510_prop_title": "연애 조언",
    "sq_4515_prop_title": "업무 스타일",
    "sq_4516_prop_title": "돈 관리 성향",
    "sq_4517_prop_title": "위기 대응",
    "sq_4518_prop_title": "결정력과 루틴",
    "sq_4519_prop_title": "너무 계산적으로 보일 수 있는 지점",
    "sq_4524_prop_title": "감정 번역 오류",
    "sq_4525_prop_title": "말투 과냉각 현상",
    "sq_4526_prop_title": "결정 지연 또는 과잉 분석",
    "sq_4527_prop_title": "공감 타이밍 누락",
    "sq_4528_prop_title": "혼자 결론 내리는 습관",
    "sq_4533_prop_title": "오늘 바로 해볼 것",
    "sq_4534_prop_title": "대화할 때 조심할 것",
    "sq_4535_prop_title": "연애에서 써먹을 것",
    "sq_4536_prop_title": "일할 때 써먹을 것",
    "sq_4537_prop_title": "멘탈이 흔들릴 때 쓸 것",
    "sq_4540_prop_title": "냉정 모드 디버깅 미션",
    "sq_4743_prop_label": "심한 결핍",
    "sq_4744_prop_label": "결핍 경향",
    "sq_4745_prop_label": "심한 과다",
    "sq_4746_prop_label": "과다 경향",
    "sq_4747_prop_label": "중화 범위",
    "sq_5062_prop_label": "壬癸水 파동",
    "sq_5063_prop_label": "丙丁火 파동",
    "sq_5064_prop_label": "甲乙木 파동",
    "sq_5065_prop_label": "庚辛金 파동",
    "sq_5066_prop_label": "戊己土 파동",
    "sq_5221_prop_title": "달빛 럭키 리추얼 리포트",
    "sq_5224_prop_title": "이번 주 금전운 컨디션",
    "sq_5242_prop_title": "나의 이번 주 수리 파동",
    "sq_5243_prop_subtitle": "사주 오행과 수리 상징으로 보는 행운 루틴",
    "sq_5265_attr_aria_label": "달빛 럭키 리추얼 리포트",
    "sq_5400_prop_title": "Code Destiny 달빛 럭키 리추얼",
    "sq_6315_prop_label": "보름달",
    "sq_6316_prop_label": "상현달",
    "sq_6317_prop_label": "반달",
    "sq_6318_prop_label": "초승달",
    "sq_6319_prop_label": "그믐달",
    "sq_6446_prop_label": "명(命)",
    "sq_6447_prop_label": "업(業)",
    "sq_6448_prop_label": "태(胎)",
    "sq_6449_prop_label": "영(榮)",
    "sq_6450_prop_label": "친(親)",
    "sq_6451_prop_label": "우(友)",
    "sq_6452_prop_label": "쇠(衰)",
    "sq_6453_prop_label": "안(安)",
    "sq_6454_prop_label": "괴(壞)",
    "sq_6455_prop_label": "성(成)",
    "sq_6456_prop_label": "위(危)",
    "sq_6457_prop_label": "우(友)",
    "sq_6461_prop_label": "관계 미상",
    "sq_6506_attr_aria_label": "27숙 원형 차트",
    "sq_6721_call_confirm": "로그인이 필요한 선택 확장입니다.\\n로그인 후 이용해 주세요.",
    "sq_7378_prop_label": "달빛 흐름",
    "sq_7444_prop_title": "나의 본명숙 리딩",
    "sq_7445_prop_subtitle": "태어난 날의 본명숙을 중심으로 기질, 관계 성향, 오늘의 참고 리듬을 읽어드립니다.",
    "sq_7450_prop_label": "나의 본명숙",
    "sq_7451_prop_label": "달의 기질",
    "sq_7452_prop_label": "관계 성향",
    "sq_7453_prop_label": "오늘 참고 키워드",
    "sq_7463_prop_label": "연인",
    "sq_7464_prop_label": "친구",
    "sq_7465_prop_label": "동료",
    "sq_7466_prop_label": "가족",
    "sq_7467_prop_label": "주의",
    "sq_7471_prop_label": "영친",
    "sq_7480_prop_label": "업태",
    "sq_7489_prop_label": "우쇠",
    "sq_7498_prop_label": "성위",
    "sq_7507_prop_label": "안괴",
    "sq_7774_attr_aria_label": "기본 숙요점 결과 보기",
    "sq_8402_attr_aria_label": "숙요 본성 심화 해석",
    "sq_8669_attr_placeholder": "예: 민서",
    "sq_8673_attr_placeholder": "선택 입력",
    "sq_8704_attr_placeholder": "예: 민서",
    "sq_8708_attr_placeholder": "선택 입력",
    "sq_8943_prop_label": "동숙(同宿)",
    "sq_8944_prop_label": "근거리(Near)",
    "sq_8945_prop_label": "중거리(Middle)",
    "sq_8946_prop_label": "원거리(Far)",
    "sq_8976_prop_label": "영혼의 거울",
    "sq_8977_prop_label": "카르마의 불꽃",
    "sq_8978_prop_label": "황금빛 정원",
    "sq_8979_prop_label": "고요한 달의 호수",
    "sq_8980_prop_label": "평행선 위의 성채",
    "sq_8981_prop_label": "강한 자극의 관계",
    "sq_9307_prop_label": "영적 동력",
    "sq_9308_prop_label": "현실적 보완",
    "sq_9309_prop_label": "심리적 위안",
    "sq_9334_prop_label": "영적 동력",
    "sq_9335_prop_label": "현실적 보완",
    "sq_9336_prop_label": "심리적 위안",
    "sq_9363_prop_label": "영적 동력",
    "sq_9364_prop_label": "현실적 보완",
    "sq_9365_prop_label": "심리적 위안",
    "sq_9390_prop_label": "영적 동력",
    "sq_9391_prop_label": "현실적 보완",
    "sq_9392_prop_label": "심리적 위안",
    "sq_9417_prop_label": "영적 동력",
    "sq_9418_prop_label": "현실적 보완",
    "sq_9419_prop_label": "심리적 위안",
    "sq_9451_prop_label": "영적 동력 (파괴적 혁신)",
    "sq_9454_prop_label": "현실적 보완 (자극의 경제학)",
    "sq_9457_prop_label": "심리적 위안 (역설의 위안)",
    "sq_9794_attr_aria_label": "숙요 인연 레이더 차트",
  }
};
var __sajuQuantumTextMissingLog = {};
function _sajuQuantumNormalizeLang(value) {
  var normalized = String(value || "ko").trim().toLowerCase().replace("_", "-");
  if (normalized === "zh" || normalized === "zh-cn" || normalized === "zh-hans") return "zh-CN";
  if (normalized === "zh-tw" || normalized === "zh-hant" || normalized === "zh-hk" || normalized === "zh-mo") return "zh-TW";
  if (normalized === "ja-jp") return "ja";
  if (normalized === "en-us" || normalized === "en-gb") return "en";
  if (["ko", "en", "ja", "vi", "hi", "es", "fr", "de", "nl", "ms"].indexOf(normalized) >= 0) return normalized;
  return "ko";
}
function _sajuQuantumCurrentLang() {
  try {
    if (window && typeof window.cdGetCurrentLanguage === "function") return _sajuQuantumNormalizeLang(window.cdGetCurrentLanguage());
  } catch (_) {}
  try {
    var queryLang = new URLSearchParams(window.location.search || "").get("lang");
    if (queryLang) return _sajuQuantumNormalizeLang(queryLang);
  } catch (_) {}
  try {
    var firstSegment = window.location.pathname.split("/").filter(Boolean)[0];
    if (firstSegment) {
      var pathLang = _sajuQuantumNormalizeLang(firstSegment);
      if (pathLang !== "ko" || firstSegment.toLowerCase() === "ko") return pathLang;
    }
  } catch (_) {}
  try {
    var stored = window.localStorage && window.localStorage.getItem("cd_lang");
    if (stored) return _sajuQuantumNormalizeLang(stored);
  } catch (_) {}
  try {
    var cookieLang = String(document.cookie || "").split(";").map(function(part) { return part.trim(); }).filter(function(part) { return part.indexOf("cd_locale=") === 0; })[0];
    if (cookieLang) return _sajuQuantumNormalizeLang(decodeURIComponent(cookieLang.slice("cd_locale=".length)));
  } catch (_) {}
  return "ko";
}
function _sajuQuantumText(key) {
  var lang = _sajuQuantumCurrentLang();
  var koText = SAJU_QUANTUM_TEXT_TRANSLATIONS.ko[key] || "";
  if (lang === "ko") return koText;
  try {
    if (window && typeof window.cdTranslate === "function") {
      var translated = window.cdTranslate("sajuQuantum." + key, {}, "");
      if (translated && translated !== "Translation pending" && translated !== "sajuQuantum." + key) return translated;
    }
  } catch (_) {}
  var logKey = lang + ":" + key;
  if (!__sajuQuantumTextMissingLog[logKey]) {
    __sajuQuantumTextMissingLog[logKey] = true;
    try {
      if (window && window.location && window.location.hostname === "localhost") console.warn("[i18n:saju-quantum] missing text", { lang: lang, key: key });
    } catch (_) {}
  }
  return "Translation pending";
}

var TAROT_DATA = [
  {id:'ar00', name:'The Fool', name_kr:'바보', short:'thefool', type:'major', sipsinTag:'식상',
   desc:'벼랑 끝에서 한 발을 내딛는 자. 주머니 속에는 아무것도 없지만 눈빛에는 세상 전부가 담겨 있다. 식상(食傷)의 순수한 파동 — 계획 없이 떠나는 그 무모함이 때로는 운명의 가장 짧은 지름길이 된다. 두려움이 아니라 설렘으로 첫 발을 내딛을 때, 우주는 기꺼이 발판이 된다.'},
  {id:'ar01', name:'The Magician', name_kr:'마법사', short:'themagician', type:'major', sipsinTag:'비겁',
   desc:'지팡이·컵·검·동전, 네 원소가 모두 그의 테이블 위에 있다. 비겁(比劫)의 강한 의지가 현실을 재편한다. 위를 가리키는 손은 하늘의 기운을, 아래를 가리키는 손은 땅의 자원을 연결한다. 도구는 갖춰졌다 — 이제 남은 것은 오직 실행의 결단이다.'},
  {id:'ar02', name:'The High Priestess', name_kr:'여사제', short:'thehighpriestess', type:'major', sipsinTag:'편인',
   desc:'야긴과 보아스 두 기둥 사이, 그녀는 베일 앞에 앉아 두루마리를 쥐고 침묵한다. 편인(偏印)의 통찰 — 표면에는 아무것도 없어 보이지만, 수면 아래에서 진실이 소용돌이친다. 논리로 풀 수 없는 문제일수록 직관의 귀를 열어야 한다. 침묵은 답의 다른 이름이다.'},
  {id:'ar03', name:'The Empress', name_kr:'여황제', short:'theempress', type:'major', sipsinTag:'재성',
   desc:'열두 별의 관을 쓰고 풍요로운 밀밭에 앉은 자연의 여왕. 재성(財星)의 결실이 무르익는 계절 — 억지로 당기지 않아도 때가 되면 열매는 스스로 떨어진다. 감각, 창조, 번영, 모성. 씨앗을 믿고 기다리는 자에게 대지는 반드시 답례한다.'},
  {id:'ar04', name:'The Emperor', name_kr:'황제', short:'theemperor', type:'major', sipsinTag:'정관',
   desc:'바위 왕좌에 앉아 홀(笏)을 쥔 자. 정관(正官)의 냉철한 질서 — 감정이 흔들리더라도 구조는 흔들리지 않는다. 권위는 타인을 굴복시키는 것이 아니라 성궁 진법을 안정시키는 데 쓰일 때 진짜가 된다. 자기 통제 없이는 타인을 이끌 수 없다.'},
  {id:'ar05', name:'The Hierophant', name_kr:'교황', short:'thehierophant', type:'major', sipsinTag:'정인',
   desc:'삼중 관을 쓴 정신적 권위자, 두 제자가 그 앞에 무릎을 꿇는다. 정인(正印)의 축적된 지혜 — 전통은 단순히 낡은 것이 아니라 수세기에 걸쳐 정제된 인류의 집단 지성이다. 검증된 스승과 체계를 통해 배우는 것이 지금은 가장 빠른 성장이다.'},
  {id:'ar06', name:'The Lovers', name_kr:'연인', short:'TheLovers', type:'major', sipsinTag:'식상',
   desc:'천사 라파엘이 내려다보는 가운데 벌거벗은 두 사람이 서로를 마주 본다. 식상(食傷)의 순수한 교환 — 감정의 진정성이 이 카드의 전부다. 그러나 이 카드는 단순한 사랑 이상을 말한다. 갈림길에서의 선택, 가치관의 일치, 영혼의 결합. 이끌림은 운명이지만 선택의 결과는 오롯이 인간의 몫이다.'},
  {id:'ar07', name:'The Chariot', name_kr:'전차', short:'thechariot', type:'major', sipsinTag:'비겁',
   desc:'흑과 백의 스핑크스가 끄는 전차 위에 갑옷을 입은 전사. 서로 다른 방향을 바라보는 두 짐승을 통제하는 것 — 이것이 비겁(比劫)의 진짜 시험이다. 내면의 상충하는 욕망을 의지로 통합하지 못하면 전차는 제자리에서 맴돌 뿐이다. 승리는 외부 장애물이 아니라 내면의 분열을 극복한 자에게 온다.'},
  {id:'ar08', name:'Strength', name_kr:'힘', short:'thestrength', type:'major', sipsinTag:'정인',
   desc:'꽃 관을 쓴 여인이 사자의 입을 부드럽게 닫는다. 정인(正印)의 내면적 강인함 — 진정한 힘은 근육이 아니라 두려움을 마주하고도 흔들리지 않는 내면의 고요함에서 나온다. 야수는 억누르는 것이 아니라 포용과 이해로 길들여진다. 가장 부드러운 것이 가장 단단한 것을 이긴다.'},
  {id:'ar09', name:'The Hermit', name_kr:'은둔자', short:'thehermit', type:'major', sipsinTag:'편인',
   desc:'설산 정상에서 홀로 등불을 들고 서 있는 노인. 편인(偏印)의 깊은 내성(內省) — 이 등불은 자신의 길을 밝히는 것이지, 타인을 위한 것이 아니다. 군중으로부터의 고독한 분리가 때로는 가장 급진적인 성장이다. 세상이 제공하는 모든 답을 거부하고 내면에서 스스로의 진실을 찾아라.'},
  {id:'ar10', name:'Wheel of Fortune', name_kr:'운명의 수레바퀴', short:'wheeloffortune', type:'major', sipsinTag:'역마',
   desc:'히브리 문자와 연금술 기호가 새겨진 바퀴가 돌아간다. 역마(驛馬)의 거대한 순환 — 상승과 하강, 행운과 불운은 수레바퀴처럼 교대한다. 지금의 위치는 영원하지 않다. 정점에서 겸손하고, 바닥에서 다음 상승을 준비하는 자만이 사이클을 지배한다.'},
  {id:'ar11', name:'Justice', name_kr:'정의', short:'justice', type:'major', sipsinTag:'정관',
   desc:'두 눈을 뜬 채 저울과 검을 든 정의의 화신. 정관(正官)의 인과율 — 오직 사실만이 심판의 근거가 된다. 감정, 편견, 기대를 배제한 절대 균형. 모든 행위는 반드시 그에 상응하는 결과를 불러온다. 지금 당신이 내리는 판단이 미래의 당신에게 심판받을 것임을 기억하라.'},
  {id:'ar12', name:'The Hanged Man', name_kr:'매달린 사람', short:'thehangedman', type:'major', sipsinTag:'편인',
   desc:'한쪽 발로 나무에 자발적으로 매달린 자. 고통의 표정이 아닌 깨달음의 빛이 얼굴에 맺혀 있다. 편인(偏印)의 역설적 통찰 — 세상이 보는 방향과 반대로 볼 때 보이지 않던 진실이 드러난다. 자발적인 정지, 자아의 희생, 시각의 전환. 억지로 움직이는 것보다 멈추는 것이 더 큰 돌파구가 되는 순간이 있다.'},
  {id:'ar13', name:'Death', name_kr:'죽음', short:'death', type:'major', sipsinTag:'편관',
   desc:'흰 장미 깃발을 든 해골 기사가 왕과 성직자 앞에서 말을 달린다. 편관(偏官)의 냉혹한 변환 — 이 카드의 진짜 이름은 소멸이 아니라 변용(變容)이다. 썩어야 할 것이 썩지 않으면 새 생명이 싹틀 수 없다. 종결을 두려워하는 자는 시작도 경험할 수 없다. 놓아라, 그래야 다음이 온다.'},
  {id:'ar14', name:'Temperance', name_kr:'절제', short:'temperance', type:'major', sipsinTag:'식신',
   desc:'두 발을 물과 땅에 동시에 딛고 선 천사가 두 컵 사이로 물을 옮긴다. 식신(食神)의 연금술적 균형 — 과도함도 결핍도 없는 완벽한 중용. 상반되는 에너지를 통합하고 정화하여 더 높은 질로 끌어올린다. 성급하지 않고 정교하게, 감정과 이성의 황금 비율을 찾는 자에게 비범한 결과가 찾아온다.'},
  {id:'ar15', name:'The Devil', name_kr:'악마', short:'thedevil', type:'major', sipsinTag:'겁재',
   desc:'거꾸로 된 오망성을 단 염소머리 존재가 쇠사슬로 두 인물을 묶고 있다. 그러나 사슬은 헐렁하다. 겁재(劫財)의 속박 — 갇힌 것은 외부의 힘이 아니라 스스로 만든 집착, 두려움, 중독이다. 사슬을 끊는 열쇠는 이미 당신 손에 있다. 다만 편안한 구속에서 벗어나는 것이 두려울 뿐이다.'},
  {id:'ar16', name:'The Tower', name_kr:'탑', short:'thetower', type:'major', sipsinTag:'편관',
   desc:'번개를 맞은 탑의 꼭대기에서 왕관이 날아가고 두 인물이 추락한다. 편관(偏官)의 예고 없는 충격 — 거짓된 확신 위에 세운 모든 구조물은 반드시 무너진다. 이것은 저주가 아니다. 탑이 무너진 자리에는 진실의 땅이 드러나며, 그 위에서만 진짜 삶이 시작된다. 폭풍 속에서도 낙하하는 자신을 관찰하는 자가 살아남는다.'},
  {id:'ar17', name:'The Star', name_kr:'별', short:'thestar', type:'major', sipsinTag:'식신',
   desc:'물가에 무릎을 꿇고 두 개의 물병에서 물을 붓는 벌거벗은 여인. 머리 위로 여덟 개의 별이 빛난다. 식신(食神)의 치유와 회복 — 탑의 충격 이후 찾아오는 조용한 재건의 시간. 희망은 화려한 선언이 아니라 조용히 무릎을 꿇고 땅을 적시는 행위 속에 있다. 상처는 덮는 것이 아니라 흘려보내는 것이다.'},
  {id:'ar18', name:'The Moon', name_kr:'달', short:'themoon', type:'major', sipsinTag:'편인',
   desc:'보름달 아래 게가 물에서 기어 나오고 두 탑 사이의 길 위에 개와 늑대가 울부짖는다. 편인(偏印)의 불확실성 — 같은 달빛이 어떤 이에게는 길을 밝히고, 어떤 이에게는 공포의 그림자를 드리운다. 지금 눈에 보이는 것을 전부라 믿지 마라. 무의식이 만들어내는 환영과 진짜 직관을 구별하는 능력이 생존을 결정한다.'},
  {id:'ar19', name:'The Sun', name_kr:'태양', short:'thesun', type:'major', sipsinTag:'식신',
   desc:'백마 위의 아이가 해바라기 꽃밭에서 깃발을 들고 달린다. 태양이 그 뒤에서 환하게 빛난다. 식신(食神)의 순수한 기쁨 — 두려울 것이 없는 상태의 절대적 생명력. 성공, 건강, 명확함, 낙관. 이 카드가 나왔을 때 의심은 사치다. 지금 당신이 느끼는 것이 맞다. 그냥 달리면 된다.'},
  {id:'ar20', name:'Judgement', name_kr:'심판', short:'judgement', type:'major', sipsinTag:'정관',
   desc:'천사 가브리엘이 나팔을 불자 관 속의 죽은 자들이 일어난다. 정관(正官)의 각성 — 이것은 외부의 심판이 아니라 자기 자신을 향한 소환장이다. 더 이상 과거를 핑계로 삼을 수 없는 순간, 진짜 삶으로의 부활을 요청받는 순간. 나팔 소리가 들린다면 그것은 두려움이 아니라 해방의 신호다.'},
  {id:'ar21', name:'The World', name_kr:'세계', short:'theworld', type:'major', sipsinTag:'재성',
   desc:'월계수 화환 속에서 두 지팡이를 들고 춤추는 여인. 사방에 황소, 사자, 독수리, 천사가 지키고 있다. 재성(財星)의 완성과 통합 — 모든 원소의 마스터, 모든 여정의 대단원. 그러나 완성은 끝이 아니다. 이 원 안에서의 춤이 끝나면 바보(The Fool)로서 또 다른 원이 시작된다. 지금 이 순간을 온전히 축하하고, 다음 사이클을 환영하라.'}
];

// ── 십성 카드 에너지 매핑 ──────────────────────────────────────────────
var SIPSIN_CARD_META = {
  '식상': {pos:'감정과 표현이 자유롭게 흐릅니다.', neg:'에너지가 외부로 흩어져 소진됩니다.'},
  '비겁': {pos:'내면의 의지가 강하게 발동합니다.', neg:'자존심이 협력보다 앞설 위험이 있습니다.'},
  '재성': {pos:'결실과 소유의 기운이 모입니다.', neg:'집착이 오히려 대상을 밀어냅니다.'},
  '정관': {pos:'질서와 명예의 기운이 임합니다.', neg:'규범이 족쇄가 되어 움직임을 가둡니다.'},
  '편관': {pos:'변화와 돌파의 고통이 성장을 낳습니다.', neg:'충격적 변화가 기반을 흔들 수 있습니다.'},
  '정인': {pos:'안정적 지혜와 보호막이 작동합니다.', neg:'과잉 보호가 성장을 막습니다.'},
  '편인': {pos:'직관과 내면의 통찰이 빛납니다.', neg:'고립과 의심이 판단을 흐립니다.'},
  '식신': {pos:'정교한 결과물과 치유 에너지가 흐릅니다.', neg:'안일함이 성취를 지연시킵니다.'},
  '겁재': {pos:'경쟁 속 도약의 자극이 됩니다.', neg:'주변의 탈재(奪財) 기운을 경계하십시오.'},
  '역마': {pos:'이동과 확장의 기운이 충만합니다.', neg:'방향 없는 이탈이 손실로 이어집니다.'}
};

// 카테고리별 해석 로직 — 퀀텀 명리-타로 통합 엔진
var TAROT_CONTEXT = {
  love: {
    label: '연애/애정',
    vibe: '식상(食傷)과 관성(官性)의 교차점. 감정의 표출이 인연의 문을 두드린다.',
    sipsin: '식상(食傷) & 관성(官性)',
    oracleLine: function(c, r) {
      var map = {
        '연인':    r ? '식상과 관성이 어긋나니, 선택을 미루는 것이 두 인연을 동시에 잃는 길입니다.' : '식상과 관성이 완전한 합(合)을 이루니, 망설임 없이 나아가십시오.',
        '악마':    r ? '겁재(劫財)의 탈정(奪情) 기운이 서렸으니, 상대의 진심을 다시 한번 확인하십시오.' : '달콤한 사슬임을 알면서도 놓지 못하는 것이 지금 당신의 감정입니다.',
        '달':      r ? '편인(偏印)이 관성을 가리니, 의심은 실체가 없는 그림자를 쫓는 행위입니다.' : '무의식의 안개 속에 진짜 감정이 숨어 있습니다. 직면하십시오.',
        '탑':      r ? '편관(偏官)의 충격이 이미 지나갔으니, 폐허 위에서 새 관계를 설계할 때입니다.' : '관성의 기반이 흔들리는 시기입니다. 지금의 균열을 무시하지 마십시오.',
        '태양':    r ? '빛이 너무 강하면 그림자도 짙어집니다. 집착이 상대를 지치게 하고 있습니다.' : '식신(食神)의 순수한 기쁨이 관성과 합을 이루니, 이 인연은 길합니다.'
      };
      return map[c.name_kr] || (r ? '식상(食傷)의 표출이 관성(官性)에 막히니, 진심은 말하지 않으면 전달되지 않습니다.' : '식상과 관성이 어울려 흐르니, 먼저 표현하는 자에게 인연이 응답합니다.');
    },
    revelation: function(c, r) {
      var map = {
        '바보': r ? '충동적 움직임이 인연을 놀라게 합니다. 의도와 다르게 자유분방함이 무책임으로 읽히고 있습니다. 진지함을 보여줄 때입니다.' : '새로운 인연의 파동이 다가옵니다. '+c.name_kr+'은 두려움 없이 첫 발을 내딛는 자에게만 열리는 문의 상징입니다. 지금 당신에게 그 문이 열려 있습니다.',
        '연인': r ? '선택의 기로에서 머뭇거리는 사이 인연이 식어갑니다. 카드는 지금 당신의 마음이 나뉘어 있음을 드러냅니다. 하나를 택하고 그것에 전부를 주십시오.' : '운명적 결합의 순간이 가까워지고 있습니다. 이 카드가 나왔다는 것은 우주가 이미 두 사람의 궤도를 겹쳐 놓았다는 신호입니다. 지금의 끌림을 신뢰하십시오.',
        '악마': r ? '구속의 사슬이 느슨해지고 있습니다. 집착이나 두려움으로 유지되던 관계에서 벗어날 용기가 생기는 시기입니다. 해방이 곧 당신의 진짜 행복입니다.' : '매혹적인 위험. 이미 그 인연의 독성을 알면서도 놓지 못하는 마음이 드러납니다. 알면서도 선택하는 것이 인간이지만, 대가는 반드시 치러집니다.'
      };
      return map[c.name_kr] || (r
        ? c.name_kr+'이(가) 역행합니다. '+SIPSIN_CARD_META[c.sipsinTag].neg+' 지금 상대는 당신의 침묵 속에서 열기를 잃어가고 있습니다. 작은 표현 하나가 관계의 온도를 되살릴 수 있습니다.'
        : c.name_kr+'의 빛이 순행합니다. '+SIPSIN_CARD_META[c.sipsinTag].pos+' 감정의 진정성이 상대의 마음을 여는 유일한 열쇠입니다. 계산을 내려놓고 있는 그대로 전달하십시오.'
      );
    },
    oracle: function(c, r) { return r ? '사랑의 파동이 엇갈리고 있다. '+c.name_kr+'. 표현하지 않은 감정은 상대에게 존재하지 않는다.' : '운명의 공명이 시작됐다. '+c.name_kr+'. 진심은 언제나 가장 강력한 주술임을 기억하라.'; }
  },

  reunion: {
    label: '재회운',
    vibe: '끊어진 인연의 잔상(殘像). 식상(食傷)의 미련과 관성(官性)의 그림자가 교차한다.',
    sipsin: '식상(食傷) & 관성(官性)',
    oracleLine: function(c, r) {
      var map = {
        '심판':    r ? '각성의 나팔 소리가 들리지 않는 것은 때가 아직 아니기 때문입니다. 억지로 연락하는 것은 인연을 더 멀리 밀어냅니다.' : '관성(官星)의 각성 기운이 임했습니다. 상대 역시 지금 이 인연을 다시 생각하고 있을 가능성이 높습니다.',
        '운명의 수레바퀴': r ? '역마(驛馬)의 사이클이 역행하니, 아직 재회의 타이밍이 열리지 않았습니다. 흐름이 돌아올 때까지 기다리십시오.' : '인연의 수레바퀴가 다시 한 바퀴를 돌아 당신 앞에 섰습니다. 이 기회의 창은 오래 열려 있지 않습니다.',
        '달':      r ? '상대의 마음이 여전히 안개 속에 있습니다. 지금 상대는 당신에 대한 감정을 스스로도 명확히 모르는 상태입니다.' : '편인(偏印)의 직관이 조용히 떠오릅니다. 상대도 이 연결을 느끼고 있습니다. 다만 먼저 움직이기를 두려워할 뿐입니다.',
        '탑':      r ? '탑이 무너진 자리에서 재건을 논하기엔 아직 잔해가 뜨겁습니다. 상처가 아물 시간이 먼저입니다.' : '무너졌던 것이 다시 세워질 수 있는 기운입니다. 단, 과거의 구조 그대로 복원하려 하면 또다시 무너집니다. 새로운 관계로 재설계하십시오.',
        '별':      r ? '치유가 완전히 이루어지지 않은 상태에서의 재회는 같은 상처를 반복할 수 있습니다. 먼저 당신 자신을 채우십시오.' : '식신(食神)의 치유 에너지가 흘러들어, 두 사람 사이의 상처가 자연스럽게 봉합될 조건이 만들어지고 있습니다.',
        '매달린 사람': r ? '과거에 매달린 채 시간이 정지되어 있습니다. 시각을 뒤집어야 합니다. 재회가 아닌 새 출발이 진짜 답일 수 있습니다.' : '지금은 멈추고 기다려야 하는 시간입니다. 관성(貫性)보다 통찰(洞察)이 이 인연을 되살리는 힘입니다.',
        '여사제':  r ? '상대가 마음의 문을 닫고 직관의 수문을 잠갔습니다. 논리적인 설득보다 침묵 속의 기다림이 더 강력합니다.' : '편인(偏印)의 조용한 에너지가 연결의 실마리를 당기고 있습니다. 서두르지 마십시오. 그 끈은 끊어지지 않았습니다.',
        '악마':    r ? '겁재(劫財)의 탈정(奪情) 기운이 서렸습니다. 재회를 원하는 것이 진심인지, 아니면 단순히 놓치기 싫은 소유욕인지 먼저 자신에게 물으십시오.' : '서로를 속박하던 사슬을 끊고서야 비로소 진짜 감정이 보입니다. 이 재회는 집착이 아니라 선택으로 이루어져야만 의미가 있습니다.'
      };
      return map[c.name_kr] || (r
        ? '관성(官性)의 문이 닫혀 있습니다. 인연의 파동이 아직 재회를 허락하지 않는 시기입니다. 억지로 열려 하면 문이 더 굳게 잠깁니다.'
        : '식상(食傷)의 그리움이 관성(官性)의 문을 두드리고 있습니다. 진심은 결국 전달됩니다. 지금이 움직일 때입니다.');
    },
    revelation: function(c, r) {
      var map = {
        '심판': r ? '아직 각성의 때가 오지 않았습니다. 지금의 연락은 상대를 불편하게 할 뿐입니다. 상대가 스스로 깨어나는 시간을 주십시오.' : '심판의 나팔 소리는 양쪽 모두에게 들립니다. 이 카드가 나왔다면 상대 역시 지금 이 인연을 다시 소환하고 싶은 무의식적 충동을 느끼고 있을 가능성이 있습니다. 먼저 신호를 보내십시오.',
        '운명의 수레바퀴': r ? '수레바퀴가 아직 당신의 방향으로 돌아오지 않았습니다. 시간의 흐름에 저항하면 더 긴 기다림이 생깁니다. 지금은 자신에게 집중할 때입니다.' : '역마(驛馬)의 사이클이 두 사람을 같은 지점으로 데려오고 있습니다. 이 거대한 흐름은 인간의 의지가 아닌 시간이 만들어내는 것입니다. 당신이 준비되어 있는지가 유일한 변수입니다.',
        '탑': r ? '탑이 무너진 자리에 다시 탑을 세우려 하고 있습니다. 재회를 원한다면, 과거와 다른 구조로 관계를 설계해야 합니다. 같은 방식의 반복은 같은 결말을 낳습니다.' : '충격적 붕괴 이후 남은 것이 진짜입니다. 탑이 무너지고도 두 사람 사이에 무언가가 남아 있다면, 그것은 거짓으로 만들어진 것이 아닙니다. 그 진짜를 토대로 새로 쌓으십시오.'
      };
      return map[c.name_kr] || (r
        ? c.name_kr+'이(가) 역행합니다. '+SIPSIN_CARD_META[c.sipsinTag].neg+' 지금 재회를 시도하는 것은 상처를 건드리는 행위가 될 수 있습니다. 상대가 당신을 향해 돌아설 내면의 준비를 할 시간을 먼저 허락하십시오.'
        : c.name_kr+'의 기운이 순행합니다. '+SIPSIN_CARD_META[c.sipsinTag].pos+' 끊어졌다고 믿었던 인연의 실이 아직 연결되어 있습니다. 진심 어린 첫 마디가 닫혔던 문을 다시 열 수 있습니다. 두려움을 내려놓고 움직이십시오.');
    },
    oracle: function(c, r) { return r ? '인연의 시계가 멈췄다. '+c.name_kr+'. 아직 때가 아닌 것을 억지로 당기면 실이 끊어진다.' : '관성(官性)의 문이 다시 열릴 조짐이 보인다. '+c.name_kr+'. 끊어진 것이 아니라, 잠시 보이지 않았을 뿐이다.'; }
  },

  wealth: {
    label: '사업',
    vibe: '재성(財星)의 흐름. 결과물의 획득과 현실적 소유권의 뿌리를 확인한다.',
    sipsin: '재성(財星)',
    oracleLine: function(c, r) {
      var map = {
        '여황제':  r ? '재성(財星)의 흐름이 막히니, 과잉 투자보다 현재 보유한 것을 단단히 지켜야 할 때입니다.' : '재성의 풍요가 열리니, 지금 씨앗을 심으면 가을에 거두는 기운이 있습니다.',
        '악마':    r ? '겁재(劫財)의 탈재(奪財) 기운을 간과하지 마십시오. 달콤한 제안 뒤에 독이 있습니다.' : '욕망의 사슬을 직시하십시오. 탐욕이 오히려 재물을 가두는 족쇄입니다.',
        '탑':      r ? '붕괴 이후의 재건. 재성의 새 판이 열리려면 먼저 쌓인 것을 허물어야 합니다.' : '재물의 기반이 흔들리는 경고입니다. 분산과 그림자 파동 수호에 즉시 나서십시오.',
        '태양':    r ? '성공이 보이나 실속이 없습니다. 겉만 화려한 기회에 현혹되지 마십시오.' : '재성이 만개하여 결실이 선명하게 보이는 시기입니다. 자신 있게 수확하십시오.',
        '세계':    r ? '완성 직전의 마지막 장애물입니다. 조금만 더 인내하면 재성의 결과물이 손에 들어옵니다.' : '재성의 여정이 완성 단계입니다. 지금까지 한 모든 노력의 결실이 당신에게 흘러듭니다.'
      };
      return map[c.name_kr] || (r ? '재성(財星)의 흐름이 역행하니, 지금은 확장보다 수성이 이득입니다.' : '재성의 기운이 순행하니, 현실적 목표를 명확히 하면 결과가 따라옵니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. '+SIPSIN_CARD_META[c.sipsinTag].neg+' 지금 섣불리 투자하거나 계약에 서명하는 일은 피하십시오. 재성은 흐름이 돌아올 때까지 기다릴 줄 아는 자에게 돌아옵니다.'
        : c.name_kr+'의 기운이 순행합니다. '+SIPSIN_CARD_META[c.sipsinTag].pos+' 지금은 성급한 확장보다 기준 있는 실행이 수익의 질을 높이는 구간입니다.';
    },
    oracle: function(c, r) { return r ? '재성(財星)이 막혀있다. '+c.name_kr+'. 돈은 방향을 잃은 의지를 따르지 않는다.' : c.name_kr+'의 신호는 자금 흐름을 정교하게 관리하라는 요청입니다. 속도보다 구조를 먼저 점검하십시오.'; }
  },

  contract: {
    label: '계약/문서',
    vibe: '인성(印星)의 무게. 정인(正印)의 안정적 수용과 편인(偏印)의 비판적 검토.',
    sipsin: '인성(印星)',
    oracleLine: function(c, r) {
      var map = {
        '정의':    r ? '정관(正官)의 저울이 기울었으니, 계약서의 세부 조항에 불균형이 숨어 있습니다. 반드시 재검토하십시오.' : '인과의 칼날이 공정하게 서 있습니다. 지금의 계약은 정당한 근거 위에 있습니다.',
        '황제':    r ? '정관(正官)의 권위가 나를 압박합니다. 불리한 조건을 강요받고 있지 않은지 확인하십시오.' : '강력한 구조 위에서 체결되는 계약입니다. 명확한 조건과 권위가 이 계약을 보호합니다.',
        '교황':    r ? '편인(偏印)의 비판적 시각이 필요합니다. 관례라는 이름으로 불공정이 포장되어 있을 수 있습니다.' : '정인(正印)의 안정적 기운이 임합니다. 전통적이고 검증된 경로로 체결되는 계약은 탄탄합니다.',
        '달':      r ? '문서 속 진실이 안개에 가려져 있습니다. 서명 전 반드시 법률 전문가의 조언을 구하십시오.' : '무의식이 경고를 보냅니다. 직관이 "아니오"라고 말한다면 그 직관을 믿으십시오.',
        '힘':      r ? '장기적 인내가 필요한 계약입니다. 지금 당장 유리해 보이지 않더라도 시간이 지나면 가치가 드러납니다.' : '인내와 부드러운 협상력이 최선의 조건을 만들어냅니다. 강경보다 유화가 더 많은 것을 얻습니다.'
      };
      return map[c.name_kr] || (r ? '인성(印星)의 기운이 역행하니, 문서와 계약의 세부 사항에서 함정을 조심하십시오.' : '인성의 기운이 순행하니, 지금 체결되는 계약은 오랜 보호막이 됩니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. 편인(偏印)의 비판적 시각으로 문서를 다시 읽어야 합니다. 특히 작은 글씨와 면피 조항들을 주목하십시오. 지금의 불편한 의심이 나중의 큰 손실을 막습니다.'
        : c.name_kr+'의 기운이 순행합니다. 정인(正印)의 안정적 수용력이 활성화되어 있습니다. 자격을 증명하는 행위, 도장을 찍는 행위 모두 지금이 적기입니다. 자신 있게 서명하십시오.';
    },
    oracle: function(c, r) { return r ? '문서의 그늘이 드리워져 있다. '+c.name_kr+'. 보이는 것이 전부가 아닐 때, 인성(印星)의 눈을 빌려라.' : '인성(印星)이 도장의 무게를 허락한다. '+c.name_kr+'. 지금 서명한 것은 시간이 증명할 것이다.'; }
  },

  travel: {
    label: '이동/해외',
    vibe: '역마(驛馬)와 식상(食傷)의 외연 확장. 정체된 기운을 깨고 새 무대로 도약한다.',
    sipsin: '역마(驛馬) & 식상(食傷)',
    oracleLine: function(c, r) {
      var map = {
        '바보':    r ? '역마(驛馬)가 방향 없이 튀고 있으니, 목적지를 정하지 않은 이동은 낭비입니다.' : '역마의 기운이 무한합니다. 지금 떠나는 발걸음은 반드시 새로운 문을 엽니다.',
        '전차':    r ? '비겁(比劫)의 이탈 충동이 강하나, 준비 없는 돌진은 더 큰 손실을 부릅니다.' : '전진의 기운이 강합니다. 이동과 확장의 모든 계획이 지금 실행에 적합한 시기입니다.',
        '운명의 수레바퀴': r ? '역마의 사이클이 역행하니, 예정된 이동이 지연되거나 변경될 수 있습니다.' : '이동의 기운이 최고조에 달했습니다. 주저하지 말고 새로운 땅을 향해 나아가십시오.',
        '은둔자':  r ? '내면의 두려움이 이동을 막고 있습니다. 고립을 선택하면 기회의 창이 닫힙니다.' : '고독한 여정에서 진정한 자아를 발견합니다. 혼자만의 이동이 가장 큰 성장이 됩니다.',
        '세계':    r ? '완성을 목전에 두고 마지막 이동을 포기하려 합니다. 조금만 더 나아가십시오.' : '옮겨 다니던 일이 한 번 매듭지어질 시기입니다. 이 이동을 기회로 쓸 수 있습니다.'
      };
      return map[c.name_kr] || (r ? '역마(驛馬)의 기운이 막히니, 섣부른 이동보다 현재 기반을 점검할 때입니다.' : '역마와 식상이 합을 이루니, 지금의 이동과 확장은 반드시 결실로 이어집니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. 역마가 막혀 있는 시기입니다. 계획한 이동이나 해외 진출은 시기를 재검토하십시오. 강행할 경우 예상치 못한 장애물과 비용 낭비가 따를 수 있습니다.'
        : c.name_kr+'의 기운이 순행합니다. 역마(驛馬)와 식상이 결합하여 강력한 외연 확장의 에너지가 활성화되어 있습니다. 이동은 지금 당신에게 새로운 관성(관계, 직장, 기회)을 가져다줄 열쇠입니다.';
    },
    oracle: function(c, r) { return r ? '역마가 막혔다. '+c.name_kr+'. 멈춰선 수레바퀴를 억지로 돌리면 바퀴살이 부러진다.' : '역마(驛馬)가 울부짖는다. '+c.name_kr+'. 지금 멈추는 자는 파동을 잃는다.'; }
  },

  creative: {
    label: '창의/예술',
    vibe: '식상(食傷)의 내면 표출. 상관(傷官)의 파격과 식신(食神)의 정밀함의 기운을 읽는다',
    sipsin: '식상(食傷)',
    oracleLine: function(c, r) {
      var map = {
        '바보':    r ? '식상(食傷)이 산만하게 흩어지니, 영감의 방향을 하나로 모아야 합니다.' : '상관(傷官)의 파격적 영감이 폭발합니다. 기존 규칙을 깨는 용기가 작품을 위대하게 만듭니다.',
        '별':      r ? '식신의 치유 에너지가 막혀 있습니다. 억지로 창작을 강요하지 마십시오. 쉬는 것도 작업입니다.' : '식신(食神)의 정교한 에너지가 최고조에 달했습니다. 지금 만들어지는 것은 오래 남습니다.',
        '마법사':  r ? '기술은 있으나 의지가 분산되어 있습니다. 모든 도구를 한 방향으로 집중하십시오.' : '창조의 모든 도구가 당신 앞에 놓여 있습니다. 실행만이 남은 유일한 과업입니다.',
        '은둔자':  r ? '고립이 창작을 막고 있습니다. 세상과의 접촉에서 영감이 온다는 것을 잊지 마십시오.' : '고독 속의 창작이 심오한 울림을 만들어냅니다. 세상의 소음을 차단하고 내면에 집중하십시오.',
        '여황제':  r ? '번영의 기운이 막혀 있습니다. 결과에 대한 집착이 창작의 흐름을 가로막고 있습니다.' : '풍요로운 창작 에너지가 자연스럽게 흘러넘칩니다. 지금은 억제하지 말고 쏟아내십시오.'
      };
      return map[c.name_kr] || (r ? '상관(傷官)의 파격이 역행하니, 창작의 흐름을 억지로 만들려 하지 마십시오.' : '식상의 에너지가 충만하니, 내면을 두려움 없이 표출하면 걸작이 탄생합니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. 식상의 흐름이 막혀 있는 시기입니다. 강제로 짜내는 창작은 공허하고 얇습니다. 지금은 채워야 할 때입니다. 다양한 경험과 감각 자극이 다음 창작의 씨앗이 됩니다.'
        : c.name_kr+'의 기운이 순행합니다. 상관(傷官)의 파격적 영감과 식신(食神)의 정교한 완성력이 동시에 작동하고 있습니다. 지금 당신이 만들어내는 것은 평범하지 않습니다. 망설임 없이 세상에 내보내십시오.';
    },
    oracle: function(c, r) { return r ? '식상(食傷)이 가로막혔다. '+c.name_kr+'. 연못에 돌을 던져야 파문이 일어난다.' : '상관(傷官)의 불꽃이 타오른다. '+c.name_kr+'. 세상의 규칙을 두려워하는 예술은 이미 죽었다.'; }
  },

  health: {
    label: '건강/휴식',
    vibe: '인성(印星)의 보호와 수렴의 기운의 행방을 읽는다 ',
    sipsin: '인성(印星)',
    oracleLine: function(c, r) {
      var map = {
        '힘':      r ? '인성(印星)의 내적 힘이 소진되었습니다. 지금 가장 중요한 것은 멈추는 용기입니다.' : '인내심이 몸과 마음의 야수를 제압하는 시기입니다. 내면에서 이미 치유가 시작되었습니다.',
        '은둔자':  r ? '고립이 회복을 방해합니다. 도움을 요청하는 것이 진짜 용기입니다.' : '고독한 휴식이 가장 깊은 충전입니다. 세상으로부터 잠시 물러서는 것을 허락하십시오.',
        '절제':    r ? '절제가 흔들리고 있습니다. 음식, 수면, 감정 중 하나가 극단으로 치닫고 있습니다.' : '균형이 회복의 열쇠입니다. 쉬고 먹고 움직이는 세 가지의 황금 비율을 찾으십시오.',
        '탑':      r ? '건강의 경고 신호가 울렸습니다. 이미 지나간 충격에 대한 사후 수호가 필요합니다.' : '갑작스러운 이상 신호를 무시하지 마십시오. 지금 검진을 받는 것이 나중의 큰 고통을 막습니다.',
        '별':      r ? '치유의 에너지가 막혀 있습니다. 기대했던 회복이 더딜 수 있습니다. 조급함을 내려놓으십시오.' : '치유와 재생의 기운이 흘러들어옵니다. 몸과 마음이 회복될 수 있는 환경을 의식적으로 만드십시오.'
      };
      return map[c.name_kr] || (r ? '인성(印星)의 보호막이 얇아졌으니, 관살(官殺)의 압박에 무너지기 전에 에너지를 보충하십시오.' : '인성의 수렴 기운이 임하니, 지금은 확장보다 충전이 더 큰 이익입니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. 몸이 보내는 신호를 지나치게 합리화하고 있지 않습니까. 인성(印星)이 약해진 시기에 강행군은 큰 대가를 요구합니다. 멈추는 것이 지는 것이 아닙니다.'
        : c.name_kr+'의 기운이 순행합니다. 인성(印星)의 보호 에너지가 당신을 감싸고 있습니다. 이 시기를 의식적인 휴식과 충전의 시간으로 삼으십시오. 채워진 에너지는 반드시 더 큰 행동력으로 돌아옵니다.';
    },
    oracle: function(c, r) { return r ? '인성(印星)의 방패가 깨졌다. '+c.name_kr+'. 달리는 말에게도 숨 고를 시간이 필요하다.' : '인성(印星)이 회복의 문을 열었다. '+c.name_kr+'. 지금 쉬는 것은 다음 전진을 위한 충전이다.'; }
  },

  friendship: {
    label: '우정/관계',
    vibe: '비겁(比劫)의 역학. 비견(比肩)의 동력과 겁재(劫財)의 길흉을 읽는다.',
    sipsin: '비겁(比劫)',
    oracleLine: function(c, r) {
      var map = {
        '정의':    r ? '비겁 관계에서 불공정한 교환이 이루어지고 있습니다. 비견과 겁재를 구별하십시오.' : '인과의 저울이 공정하게 서 있습니다. 지금의 관계는 균형 잡힌 상호 존중 위에 있습니다.',
        '악마':    r ? '겁재(劫財)의 묶임에서 벗어날 시기입니다. 상대가 나를 이용하고 있지 않은지 냉정하게 보십시오.' : '비겁의 강한 결속이 적이 될 수도 있습니다. 공동의 목표 없는 관계는 자원을 소모합니다.',
        '힘':      r ? '강함을 뒤에 숨기다 보면 진짜 관계가 생기지 않습니다. 취약함을 드러내는 용기를 가지십시오.' : '강하고 부드러운 비견 에너지가 주변을 하나로 묶고 있습니다. 당신의 힘이 모두에게 귀감이 됩니다.',
        '전차':    r ? '비겁의 경쟁 에너지가 우정을 소모하고 있습니다. 경쟁보다 협력이 더 많은 것을 얻습니다.' : '비견(比肩)의 동료가 당신의 전진을 돕고 있습니다. 지금 주변의 동력을 신뢰하십시오.',
        '연인':    r ? '관계 속에서 원하는 것이 명확하지 않아 혼선이 생기고 있습니다. 경계를 설정하십시오.' : '비겁과 관성이 만나는 특별한 교차점입니다. 우정에서 더 깊은 인연으로 발전할 수 있는 상황입니다.'
      };
      return map[c.name_kr] || (r ? '겁재(劫財)의 분탈 기운이 서렸으니, 주변인이 나의 힘을 소모하고 있는지 점검하십시오.' : '비견(比肩)의 동력이 충만하니, 주변인이 지금 나에게 강력한 자원이 됩니다.');
    },
    revelation: function(c, r) {
      return r
        ? c.name_kr+'이(가) 역행합니다. 비겁(比劫)의 기운이 뒤틀려 있습니다. 비견이라 믿었던 사람이 겁재로 돌변할 수 있는 시기입니다. 가까운 이에게 재물이나 중요한 정보를 섣불리 내어주지 마십시오.'
        : c.name_kr+'의 기운이 순행합니다. 비견(比肩)의 동료적 결이 선명합니다. 지금 당신 주변의 사람들은 경쟁자가 아니라 동반자입니다. 함께 나아가는 것이 홀로 치달리는 것보다 훨씬 멀리 갑니다.';
    },
    oracle: function(c, r) { return r ? '겁재(劫財)의 그림자가 비견을 가장하고 있다. '+c.name_kr+'. 동료를 가려내는 눈이 지금 당신에게 필요하다.' : '비견(比肩)의 파동이 연결된다. '+c.name_kr+'. 혼자였을 때 보이지 않던 길이 열린다.'; }
  },

  loss: {
    label: '재물운',
    vibe: '재성(財星)의 금빛 파동을 읽는다. 지금 이 기운이 나에게 흘러드는가, 아니면 빠져나가는가.',
    sipsin: '재성(財星) & 겁재(劫財)',
    oracleLine: function(c, r) {
      var map = {
        '바보':    r ? '식상(食傷)의 충동이 재성을 흩뜨립니다. 준비 없는 도전이나 즉흥적인 지출은 재물의 씨앗을 날려버립니다. 지금은 아닙니다.' : '새로운 기회의 문이 열렸습니다. 무에서 유를 창조하는 식상의 파동 — 지금 첫 발을 내딛으면 재물의 흐름이 시작됩니다.',
        '마법사':  r ? '도구는 있지만 집중이 분산되어 있습니다. 여러 곳에 손을 뻗으면 어느 곳에서도 재물이 맺히지 않습니다.' : '재물을 끌어들이는 모든 역량이 최고조입니다. 비겁(比劫)의 의지와 재성의 결합 — 지금 움직이면 반드시 결과가 따라옵니다.',
        '여사제':  r ? '숨겨진 지출이나 모르는 손실이 있을 수 있습니다. 재물 흐름을 꼼꼼히 점검하십시오.' : '편인(偏印)의 직관이 재물의 숨겨진 기회를 감지합니다. 겉으로 드러나지 않은 곳에 진짜 수익이 있습니다.',
        '여황제':  r ? '재성의 풍요가 막혀 있습니다. 결과에 대한 조급함이 오히려 흐름을 끊고 있습니다. 자연스러운 성숙을 기다리십시오.' : '재성(財星)이 만개하는 황금기입니다. 지금 투자한 것은 넉넉한 열매로 돌아옵니다. 망설이지 마십시오.',
        '황제':    r ? '정관(正官)의 구조가 흔들리면 재물도 함께 흔들립니다. 재정 수호 성궁 진법에 구멍이 없는지 점검하십시오.' : '안정적인 수입과 견고한 재정 기반이 형성됩니다. 체계적인 수호가 재물을 지키고 불립니다.',
        '교황':    r ? '관례나 기존 방식이 지금의 재물 흐름을 막고 있습니다. 원칙을 고집하다 기회를 놓칠 수 있습니다.' : '정인(正印)의 안정적 기운이 재물을 보호합니다. 검증된 방법과 신뢰할 수 있는 경로가 지금 가장 안전한 투자입니다.',
        '연인':    r ? '재물 관련 선택의 기로에서 망설이고 있습니다. 두 가지를 동시에 쥐려다 둘 다 놓칠 수 있습니다.' : '재물에 관한 중요한 선택의 시기입니다. 가치관에 맞는 방향을 선택하면 식상(食傷)의 에너지가 재성을 끌어옵니다.',
        '전차':    r ? '무리한 확장이 재물을 소진시킵니다. 지금은 속도를 줄이고 핵심에 집중해야 합니다.' : '비겁(比劫)의 강한 추진력이 재성과 결합합니다. 목표를 향해 돌진하면 경쟁자를 제치고 재물을 선점할 수 있습니다.',
        '힘':      r ? '정인(正印)의 보호 기운이 약해져 재물이 새고 있습니다. 당당함을 잃으면 협상에서 손해를 봅니다.' : '인내와 부드러운 통제력이 재물을 지켜냅니다. 급하게 쥐려 하지 않을수록 더 큰 몫이 남습니다.',
        '은둔자':  r ? '혼자 모든 것을 처리하려다 중요한 기회를 놓치고 있습니다. 전문가나 조력자의 도움을 받으십시오.' : '편인(偏印)의 내공이 쌓인 결과물이 서서히 드러납니다. 조용히 준비해온 것이 재물로 전환되는 시기입니다.',
        '운명의 수레바퀴': r ? '역마(驛馬)의 사이클이 재물 흐름을 역행시키고 있습니다. 한 사이클의 하강 구간 — 손실을 최소화하며 다음 상승을 준비하십시오.' : '재물 운의 사이클이 상승을 향해 전환되는 결정적 시점입니다. 이 파동을 타면 예상보다 빠른 재물 증가가 있습니다.',
        '정의':    r ? '정관(正官)의 저울이 기울었습니다. 재물 관련 분쟁이나 불공정 거래에 노출될 수 있습니다. 계약서와 세금 문제를 점검하십시오.' : '공정한 재물 거래가 이루어집니다. 정당한 노력에 정당한 보상이 돌아오는 인과율이 작동하고 있습니다.',
        '매달린 사람': r ? '재물에 대한 집착이 오히려 흐름을 막고 있습니다. 시각을 바꾸십시오. 지금의 손실이 더 큰 이득의 씨앗일 수 있습니다.' : '편인(偏印)의 역설적 지혜 — 잠시 멈추고 기다리는 것이 더 큰 재물을 만들어냅니다. 지금은 과감한 행동보다 정확한 타이밍을 노려야 합니다.',
        '죽음':    r ? '편관(偏官)의 변환 이후 정체 상태입니다. 재물의 새로운 흐름이 열리기까지 시간이 필요합니다.' : '기존 재물 구조의 종결과 새 국면의 시작입니다. 지금 과감하게 정리하면 더 큰 재물의 흐름이 열립니다.',
        '절제':    r ? '식신(食神)의 균형이 무너졌습니다. 과소비 또는 지나친 인색함 — 어느 쪽이든 재물 흐름을 왜곡시킵니다.' : '균형 잡힌 재물 수호가 길운을 만듭니다. 지나치지도 모자라지도 않게, 절제된 운용이 재물을 안정적으로 키웁니다.',
        '악마':    r ? '겁재(劫財)의 탈재 기운이 서서히 물러나고 있습니다. 이미 잃은 것에 연연하지 말고 남은 재물 보존에 집중하십시오.' : '욕망과 탐욕이 재물 판단을 흐리고 있습니다. 과도한 욕심이나 중독적 소비 패턴이 재성을 갉아먹습니다. 냉정하게 끊어내십시오.',
        '탑':      r ? '재물 급락의 충격이 이미 지나갔습니다. 폐허 위에서 새로운 재물 기반을 설계할 수 있는 시점에 서 있습니다.' : '편관(偏官)의 충격 경보 — 재물의 기반이 예고 없이 흔들릴 수 있습니다. 분산투자와 긴급 준비금 확보가 지금 최우선입니다.',
        '별':      r ? '식신(食神)의 치유 에너지가 막혀 있습니다. 재물 회복이 예상보다 더딜 수 있습니다. 조급함이 추가 손실을 부릅니다.' : '손실 이후의 회복 조짐이 보입니다. 식신의 치유 파동이 재성을 서서히 채워가고 있습니다. 꾸준한 노력이 빛을 발하는 때입니다.',
        '달':      r ? '재물 관련 불확실성이 걷히고 있습니다. 숨어 있던 정보가 드러나면서 더 나은 판단이 가능해집니다.' : '편인(偏印)의 안개가 재물 전망을 흐립니다. 겉으로 보이는 수익률과 실제가 다를 수 있습니다. 묻지마 투자는 절대 금물입니다.',
        '태양':    r ? '성공처럼 보이지만 내실이 따르지 않습니다. 과시적 소비나 허영이 재물을 삼키고 있는지 점검하십시오.' : '식신(食神)의 황금 파동 — 재물운이 최고조입니다. 지금 진행 중인 모든 재물 관련 사안이 밝고 긍정적인 방향으로 흐릅니다.',
        '심판':    r ? '과거의 재물 실수를 반성하지 않으면 같은 패턴이 반복됩니다. 정관(正官)의 냉정한 자기 심판이 필요합니다.' : '재물 흐름의 전환점입니다. 묵혀둔 자산이나 미뤄둔 재물 결단이 지금 결실을 맺을 수 있습니다. 각성하고 움직이십시오.',
        '세계':    r ? '완성 직전 마지막 장애물입니다. 조금만 더 인내하면 재물의 결실이 손에 들어옵니다. 포기는 가장 비싼 선택입니다.' : '재성(財星)의 대단원 — 지금까지의 모든 노력이 재물로 전환되는 완성의 시기입니다. 넉넉하게 수확하고, 다음 사이클을 위한 씨앗도 남겨두십시오.'
      };
      return map[c.name_kr] || (r
        ? '재성(財星)의 흐름이 역행하는 시기입니다. 확장보다 수성, 투자보다 점검이 지금 당신의 재물을 지키는 열쇠입니다.'
        : '재성의 기운이 순행합니다. 명확한 목표와 실행력이 결합되는 지금, 재물은 흐름을 타는 자에게로 모입니다.');
    },
    revelation: function(c, r) {
      var gainMap = {
        '여황제': '풍요의 여왕이 당신 곁에 서 있습니다. 지금 씨앗을 심으면 대지는 배로 돌려줍니다. 재물이 들어올 통로가 여럿 열려 있으니, 하나만 고집하지 말고 흐름이 큰 쪽을 따르십시오.',
        '태양': '재물운이 정점입니다. 이 카드가 나왔다는 것은 지금 당신의 재성(財星)이 가장 밝게 빛나고 있다는 신호입니다. 의심 없이 결단하고, 두려움 없이 수확하십시오.',
        '세계': '긴 여정 끝에 재물의 완성이 찾아옵니다. 지금 당신 앞에 놓인 것은 노력의 산물입니다. 당당하게 받으십시오. 그리고 그 자원으로 다음 사이클을 설계하십시오.',
        '운명의 수레바퀴': '재물 사이클의 상승 전환점입니다. 이 파동은 외부에서 오는 것이지만, 탈 준비가 된 자에게만 의미가 있습니다. 지금 당신은 준비되어 있습니까.',
        '마법사': '재물을 끌어들이는 모든 도구가 당신 손에 있습니다. 창조적 실행이 곧 수익입니다. 지금 이 순간 의지를 현실로 변환하십시오.',
        '별': '손실 이후의 조용한 회복. 별의 물줄기가 대지를 서서히 적시듯, 재물이 다시 채워지고 있습니다. 꾸준함이 가장 강력한 재물 천기입니다.'
      };
      var lossMap = {
        '탑': '재물의 기반이 흔들리는 경고입니다. 탑이 무너지기 전에 긴급 자산 점검을 하십시오. 단일 자산에 집중되어 있다면 지금 당장 분산하십시오. 충격은 예고 없이 옵니다.',
        '악마': '탐욕이나 중독적 소비가 재물을 갉아먹고 있습니다. 달콤해 보이는 투자 제안, 보장된 수익, 쉬운 돈 — 모두 함정일 가능성이 높습니다. 지금 당신의 재물을 가장 위협하는 것은 타인이 아니라 당신 내면의 욕망입니다.',
        '달': '재물 관련 정보가 왜곡되어 있습니다. 진짜와 가짜 수익을 구별하기 어려운 시기입니다. 좋아 보이는 것을 의심하고, 나빠 보이는 것도 다시 확인하십시오. 무엇도 겉으로 판단하지 마십시오.',
        '죽음': '기존 재물 흐름의 종결이 다가오고 있습니다. 이것은 재앙이 아닙니다. 정리해야 할 것을 정리하면 새로운 재물의 문이 열립니다. 두려워하지 말고 과감하게 정리하십시오.'
      };
      if(!r && gainMap[c.name_kr]) return gainMap[c.name_kr];
      if(r && lossMap[c.name_kr]) return lossMap[c.name_kr];
      return r
        ? c.name_kr+'이(가) 역행합니다. '+SIPSIN_CARD_META[c.sipsinTag].neg+' 재물이 빠져나가는 기운이 강합니다. 새로운 투자나 지출보다 지금 가진 것을 단단히 지키는 것이 더 큰 이득입니다. 다음 순행의 때를 기다리며 내공을 쌓으십시오.'
        : c.name_kr+'의 기운이 순행합니다. '+SIPSIN_CARD_META[c.sipsinTag].pos+' 재물이 흘러드는 기운이 열려 있습니다. 지금 이 흐름에 올라타십시오. 단, 과욕은 파동을 깨뜨립니다. 분수 안에서 최선을 다하면 재성은 반드시 응답합니다.';
    },
    oracle: function(c, r) {
      var map = {
        '여황제': r ? '풍요의 문이 닫혀 있다. '+c.name_kr+'. 억지로 열려 하면 문이 부서진다. 때를 기다려라.' : '대지가 답례를 준비하고 있다. '+c.name_kr+'. 지금 심은 것은 반드시 가을이 된다.',
        '태양':   r ? '빛이 있는 곳에 그림자도 있다. '+c.name_kr+'. 화려함에 속지 마라. 실속을 따져라.' : '재물의 태양이 중천에 떴다. '+c.name_kr+'. 눈 뜨고 보이는 것을 지금 잡아라.',
        '탑':     r ? '탑은 이미 무너졌다. '+c.name_kr+'. 남은 것을 세어라. 그것이 새 시작의 자본이다.' : '균열이 보인다. '+c.name_kr+'. 탑이 무너지기 전, 지금 당장 재물을 지켜라.',
        '악마':   r ? '사슬이 느슨해지고 있다. '+c.name_kr+'. 욕망의 고리를 끊으면 재물이 다시 당신 것이 된다.' : '달콤한 독약을 경계하라. '+c.name_kr+'. 쉬운 돈은 없다. 있다면 그것은 함정이다.',
        '세계':   r ? '완성이 목전이다. '+c.name_kr+'. 마지막 한 걸음을 포기하지 마라. 수확은 거기에 있다.' : '재성의 완성이 선언된다. '+c.name_kr+'. 이 결실은 네가 심은 것의 정직한 열매다.'
      };
      return map[c.name_kr] || (r
        ? '재성(財星)이 등을 돌린다. '+c.name_kr+'. 잡으려 할수록 멀어진다. 지금은 놓아야 할 때다.'
        : '재성(財星)의 문이 열린다. '+c.name_kr+'. 흐름을 타는 자에게 재물은 스스로 찾아온다.');
    }
  }
};



var curTarotCat = null;
var isReading = false;
var autoStartTimer = null;
var tarotSpreadMode = 'three'; // 'one' | 'three'
var tarotThreeCardState = { cards: [], revealedIndex: -1 };
var tarotReadingTimer = null;
var tarotLifecycleToken = 0;
var lastTarotMissingCategoryAlertAt = 0;
var MYEONGRI_TAROT_THREE_CARD_FEATURE_KEY = 'tarot-myeongri-three-card';
var MYEONGRI_TAROT_THREE_CARD_COST = 50;
var MYEONGRI_TAROT_THREE_CARD_AMOUNT_KRW = 5000;
var MYEONGRI_TAROT_THREE_CARD_TITLE = '명리학 타로 3장 스프레드';
var myeongriTarotThreeCardPaymentPending = false;

function invalidateTarotFlow() {
  tarotLifecycleToken += 1;
  var fortuneTimers = window.__ritualStreamTimers;
  if (fortuneTimers && fortuneTimers.destinyFortune) {
    clearTimeout(fortuneTimers.destinyFortune);
    fortuneTimers.destinyFortune = null;
  }
  if (autoStartTimer) {
    clearTimeout(autoStartTimer);
    autoStartTimer = null;
  }
  if (tarotReadingTimer) {
    clearTimeout(tarotReadingTimer);
    tarotReadingTimer = null;
  }
}
window.invalidateTarotFlow = invalidateTarotFlow;

function isTarotModalActive() {
  var overlay = document.getElementById('tarotModalOverlay');
  return !!overlay && overlay.style.display !== 'none';
}

function isMyeongriTarotThreeCardGateGranted(result) {
  var gate = result && typeof result === 'object' ? result : {};
  var status = String(gate.status || '').toLowerCase();
  var payload = gate.payload && typeof gate.payload === 'object' ? gate.payload : gate;
  var data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  var consume = data.consume && typeof data.consume === 'object' ? data.consume : (payload.consume && typeof payload.consume === 'object' ? payload.consume : {});
  var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : (payload.accessGrant && typeof payload.accessGrant === 'object' ? payload.accessGrant : {});
  var accessType = String(data.accessType || payload.accessType || consume.accessType || accessGrant.accessType || '').toLowerCase();
  return status === 'granted'
    || status === 'direct_paid'
    || status === 'paid'
    || accessType === 'single_purchase'
    || accessType === 'single_payment'
    || !!data.consume
    || !!payload.consume
    || !!data.accessGrant
    || !!payload.accessGrant;
}

function _myeongriTarotExitFullscreenForPayment() {
  var isFs = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
  if (!isFs) return Promise.resolve(false);
  var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
  if (!exit) return Promise.resolve(false);
  return exit.call(document).then(function() { return true; }).catch(function() { return false; });
}

function _myeongriTarotRestoreFullscreen() {
  var overlay = document.getElementById('tarotModalOverlay');
  if (!overlay || overlay.style.display === 'none') return;
  var w = window.innerWidth || document.documentElement.clientWidth;
  if (w <= 768) return;
  var req = overlay.requestFullscreen || overlay.webkitRequestFullscreen || overlay.mozRequestFullScreen || overlay.msRequestFullscreen;
  if (req) req.call(overlay).catch(function() {});
}

function requireMyeongriTarotThreeCardPayment(onGranted, resume) {
  if (myeongriTarotThreeCardPaymentPending) return true;
  if (typeof window._cdOpenPaidServiceGate !== 'function') {
    window.alert('결제 문이 아직 열리지 않았습니다. 잠시 뒤 다시 눌러 주세요.');
    return true;
  }
  myeongriTarotThreeCardPaymentPending = true;
  // 결제창을 띄우려고 아래에서 풀스크린을 종료하는데, 전역 fullscreenchange 핸들러(onFsChange)가 이를
  // '사용자가 모달을 닫음'으로 오인해 타로 화면을 닫고 상태를 초기화한다. 결제 구간 동안만 그 자동 닫힘을
  // 억제하도록 window 플래그를 세운다(모듈 로컬 변수는 전역 핸들러가 못 읽음).
  window.__cdMyeongriTarotPaymentInFlight = true;
  var finalBtn = document.getElementById('tarotFinalBtn');
  var originalText = finalBtn ? finalBtn.textContent : '';
  if (finalBtn) {
    finalBtn.disabled = true;
    finalBtn.textContent = '결제 확인 중';
  }
  _myeongriTarotExitFullscreenForPayment().then(function() {
    return window._cdOpenPaidServiceGate({
      title: MYEONGRI_TAROT_THREE_CARD_TITLE,
      reason: MYEONGRI_TAROT_THREE_CARD_TITLE,
      categoryKey: 'tarot',
      subFeatureKey: MYEONGRI_TAROT_THREE_CARD_FEATURE_KEY,
      featureKey: MYEONGRI_TAROT_THREE_CARD_FEATURE_KEY,
      action: 'showTarotFinalInterpretation',
      coinPrice: MYEONGRI_TAROT_THREE_CARD_COST,
      cost: MYEONGRI_TAROT_THREE_CARD_COST,
      amountKrw: MYEONGRI_TAROT_THREE_CARD_AMOUNT_KRW,
      paymentAmount: MYEONGRI_TAROT_THREE_CARD_AMOUNT_KRW,
      requestId: MYEONGRI_TAROT_THREE_CARD_FEATURE_KEY + ':' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9),
      resume: resume || undefined
    });
  }).then(function(result) {
    _myeongriTarotRestoreFullscreen();
    if (isMyeongriTarotThreeCardGateGranted(result)) {
      if (typeof onGranted === 'function') onGranted(result);
      return;
    }
    if (!result || result.status !== 'cancelled') {
      window.alert('5,000원 결제가 끝나야 세 장의 흐름이 열립니다.');
    }
  }).catch(function(error) {
    _myeongriTarotRestoreFullscreen();
    var message = error && error.message ? String(error.message) : '결제 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.';
    window.alert(message);
  }).then(function() {
    myeongriTarotThreeCardPaymentPending = false;
    window.__cdMyeongriTarotPaymentInFlight = false;
    if (finalBtn) {
      finalBtn.disabled = false;
      finalBtn.textContent = originalText || '흐름 리딩 보기 · 5,000원';
    }
  });
  return true;
}

// 스프레드 모드별 라벨 (카테고리별 커스텀 가능)
var TAROT_SPREAD_LABELS = {
  default: ['지금까지의 흐름', '현재의 핵심 기운', '다음 선택 기준'],
  situationAdviceOutcome: ['상황', '조언', '결과']
};

function getTarotSpreadLabels(cat) {
  var ctx = TAROT_CONTEXT[cat];
  if (ctx && ctx.spreadLabels) return ctx.spreadLabels;
  return TAROT_SPREAD_LABELS.default;
}

function setMyeongriTarotAiPromptPanel(promptText) {
  var panel = document.getElementById('myeongriTarotAiPromptPanel');
  var output = document.getElementById('myeongriTarotAiPromptOutput');
  var status = document.getElementById('myeongriTarotAiPromptStatus');
  var text = String(promptText || '').trim();
  if (output) output.value = text;
  if (status) status.textContent = text ? '프롬프트가 준비되었습니다. 복사해 AI에게 이어서 물어보세요.' : '';
  if (panel) panel.style.display = text ? 'block' : 'none';
}

function resetMyeongriTarotAiPromptPanel() {
  setMyeongriTarotAiPromptPanel('');
}

function myeongriTarotCopyText(text) {
  if (!text) return Promise.reject(new Error('empty'));
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).catch(function() {
      return myeongriTarotCopyTextFallback(text);
    });
  }
  return myeongriTarotCopyTextFallback(text);
}

function myeongriTarotCopyTextFallback(text) {
  return new Promise(function(resolve, reject) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (_err) {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) resolve();
      else reject(new Error('copy failed'));
    } catch (e) {
      reject(e);
    }
  });
}

function getMyeongriTarotAiPromptText() {
  var output = document.getElementById('myeongriTarotAiPromptOutput');
  return String(output && output.value ? output.value : '').trim();
}

function copyMyeongriTarotAiPrompt() {
  var status = document.getElementById('myeongriTarotAiPromptStatus');
  var text = getMyeongriTarotAiPromptText();
  if (!text) {
    if (status) status.textContent = '복사할 프롬프트가 아직 열리지 않았습니다.';
    return;
  }
  myeongriTarotCopyText(text).then(function() {
    if (status) status.textContent = '프롬프트를 복사했습니다. 원하는 AI에 붙여 넣어 사용하세요.';
  }).catch(function() {
    if (status) status.textContent = '복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.';
  });
}

function openMyeongriTarotAiPromptChat(button) {
  var status = document.getElementById('myeongriTarotAiPromptStatus');
  var text = getMyeongriTarotAiPromptText();
  if (!text) {
    if (status) status.textContent = 'AI에게 건넬 프롬프트가 아직 열리지 않았습니다.';
    return;
  }
  var url = (button && button.getAttribute && button.getAttribute('data-ai-url')) || 'https://chatgpt.com/';
  var opened = null;
  try {
    opened = window.open(url, '_blank', 'noopener,noreferrer');
  } catch (_err) {
    opened = null;
  }
  myeongriTarotCopyText(text).then(function() {
    if (status) status.textContent = opened ? 'AI 채팅이 열렸고 프롬프트도 복사되었습니다.' : '프롬프트를 복사했습니다. 새 탭이 차단되면 직접 AI를 열어 붙여 넣어 주세요.';
  }).catch(function() {
    if (status) status.textContent = opened ? 'AI 채팅은 열렸습니다. 프롬프트는 직접 선택해 복사해 주세요.' : '새 탭과 복사가 모두 막혔습니다. 텍스트를 직접 선택해 주세요.';
  });
}

// 질문 영역 고정 블록. 문구는 lib/tarot/topic-lock.mjs 의 TOPIC_LOCK_PROMPT_MARKERS 와
// 짝을 이루며, npm run verify:tarot-topic-lock 이 두 렌더러의 파리티를 강제한다.
function buildMyeongriTarotTopicLockBlock(category) {
  var frame = getMyeongriCategoryFrame(category);
  var catLabel = frame.label;
  return [
    '[질문 영역 고정] ' + catLabel,
    '이번 리딩에서 카드가 대답해야 하는 범위: ' + frame.theme + '. 핵심 질문은 "' + frame.question + '"입니다.',
    '',
    '해석 우선순위 — 위에서부터 순서대로 적용한다.',
    '1) 사용자가 선택한 상담 주제',
    '2) 카드의 정방향/역방향과 핵심 아키타입',
    '3) 카드의 상징, 원소, 숫자, 인물, 상황',
    '4) 카드의 전통적인 의미',
    '5) 보조적인 현실 키워드',
    '카드의 대표 키워드를 질문 분야보다 우선하지 않는다.',
    '',
    'cardCoreMeaning은 고정된 답변이 아니라 의미를 변환하기 위한 원재료다.',
    'readingTopic + cardCoreMeaning + orientation + cardSymbols 를 결합해 이 질문 영역 안의 언어로 옮긴 뒤에 답을 쓴다.',
    '카드 이름이나 키워드를 그대로 옮겨 적는 해석은 실패다. "펜타클이 나왔으므로 돈과 관련된 운입니다" 같은 직역을 쓰지 마라.',
    '카드의 의미가 이 질문 영역과 직접 연결되지 않아 보여도 원래 분야를 설명하지 말고, 상징을 추출해 이 영역에 투영해라.',
    '역방향은 무조건 나쁜 사건이 아니라, 정방향의 핵심 상징이 이 질문 영역에서 막히거나 왜곡되거나 지연되거나 과도하게 나타나는 방식으로 읽는다.',
    '',
    '답변은 다음 흐름을 지킨다.',
    '① 이 질문 영역에 대한 핵심 메시지 ② 카드의 핵심 상징 ③ 이 영역에서 그 상징이 뜻하는 것 ④ 지금 상황에서 나타나는 방식',
    '⑤ 긍정적인 가능성 ⑥ 주의할 부분 ⑦ 실제 행동 조언 ⑧ 한 줄 결론',
    '카드 설명이 아니라 상담 결과가 답변의 중심이어야 한다.',
    '최종 결론은 반드시 이 질문 영역에 대한 답이어야 한다. 카드 의미가 맞더라도 ' + catLabel + '에 대한 답이 아니면 실패다.'
  ].join('\n');
}

function buildMyeongriTarotAiPrompt(cardsData, category, labels, readings, advice, oracle) {
  var catLabel = mapCategoryToMyeongriCategory(category);
  // raw 키워드를 던지는 대신 주제로 한 번 번역한 원재료를 구조화해 넘긴다.
  var cardLines = cardsData.map(function(data, idx) {
    var card = data && data.card ? data.card : {};
    var reading = readings[idx] || {};
    var readingCard = reading && reading.card ? reading.card : {};
    var direction = data && data.isReversed ? '역방향' : '정방향';
    var tenGod = reading && reading.tenGod && reading.tenGod.main ? reading.tenGod.main : '십성의 결';
    var tenGodMeaning = reading && reading.tenGod && reading.tenGod.meaning ? reading.tenGod.meaning : '';
    return [
      (idx + 1) + '. ' + (labels[idx] || '카드 자리') + ' — ' + String(card.name_kr || '타로 카드') + ' ' + direction,
      '   - cardSymbols: ' + (readingCard.symbol || getMyeongriCardSymbol(String(card.name_kr || ''))),
      '   - cardCoreMeaning(원재료): ' + (readingCard.coreProjection || ''),
      '   - cardArchetype: ' + (reading.comboArchetype || ''),
      '   - 십성: ' + tenGod + (tenGodMeaning ? ' — ' + tenGodMeaning : '')
    ].filter(Boolean).join('\n');
  }).join('\n');
  var summary = removeRepeatedMyeongriTarotPhrases(buildMyeongriFlowSummary(category));
  var safeAdvice = removeRepeatedMyeongriTarotPhrases(advice || '');
  var safeOracle = removeRepeatedMyeongriTarotPhrases(oracle || '');
  return [
    '당신은 명리학과 타로 상징을 함께 읽는 운세 상담가입니다.',
    '아래 세 장의 흐름을 바탕으로 내담자에게 직접 말하듯 오늘부터 30일 사이의 운세를 봐주세요.',
    '문체는 어두운 보랏빛 오라클 화면에 어울리게 차분하고 신비롭게 유지하고, 말은 따뜻하되 단정은 피해주세요.',
    '',
    buildMyeongriTarotTopicLockBlock(category),
    '',
    '펼쳐진 카드:',
    cardLines,
    '',
    '세 장의 흐름 요약: ' + summary,
    safeAdvice ? '조율 문장: ' + safeAdvice : '',
    safeOracle ? '봉인 오라클: ' + safeOracle : '',
    '',
    '운은 다음 순서로 펼쳐 주세요.',
    '1. 지금 가장 강하게 드러나는 운의 결',
    '2. 마음, 관계, 현실에서 조심할 흐름',
    '3. 오늘부터 7일 안에 잡을 선택',
    '4. 30일 안에 열리는 가능성',
    '5. 마지막 한 문장',
    '',
    '작성한 뒤 스스로 확인하세요. 하나라도 아니면 그 부분을 다시 쓰세요.',
    '1) ' + catLabel + '에 대한 답인가  2) 카드 의미를 이 분야에 맞게 변환했는가  3) 카드의 일반 키워드만 나열하지 않았는가',
    '4) 다른 분야의 운세로 이탈하지 않았는가  5) 카드와 질문 분야를 잇는 논리가 있는가  6) 실제 상담처럼 자연스럽게 읽히는가'
  ].filter(Boolean).join('\n');
}

function resetTarotOneCardScene() {
  var oracleEl = document.getElementById('tarotOracleText');
  if (oracleEl) {
    oracleEl.classList.remove('show');
    oracleEl.innerHTML = '';
  }
  var cardNameEl = document.getElementById('tarotCardName');
  if (cardNameEl) cardNameEl.innerHTML = '';
  var card = document.getElementById('tarotCardEl');
  if (card) {
    card.classList.remove('flipped');
    card.setAttribute('data-action', 'startTarotReading');
    card.style.cursor = 'pointer';
    card.classList.remove('divine-focus');
    card.classList.add('tarot-card-container');
  }
  var focusOverlay = document.getElementById('tarotFocusOverlay');
  if (focusOverlay) focusOverlay.classList.remove('active');
}

function setTarotMode(mode) {
  invalidateTarotFlow();
  // 뒤집힌 한 장과 포커스 오버레이가 남으면 돌아왔을 때 이름 없는 카드가 무대를 가린다.
  resetTarotOneCardScene();
  // 풀이 도중 전환하면 완료 콜백이 토큰에 막혀 돌지 않는다. 플래그가 남으면 분야·모드 버튼이 모두 멈추므로
  // 여기서 풀고, 타자 효과도 끊어 비워 둔 결과 칸에 글자가 다시 차지 않게 한다.
  if (isReading) {
    isReading = false;
    var streamTimers = window.__ritualStreamTimers || {};
    Object.keys(streamTimers).forEach(function(id) {
      clearTimeout(streamTimers[id]);
      streamTimers[id] = null;
    });
    var gatheringCard = document.getElementById('tarotCardEl');
    if (gatheringCard) gatheringCard.style.animation = '';
  }
  tarotSpreadMode = mode;
  var sceneOne = document.getElementById('tarotSceneOne');
  var sceneThree = document.getElementById('tarotSceneThree');
  var btns = document.querySelectorAll('.tarot-mode-btn');
  if (!sceneOne || !sceneThree) return;
  var craftedOffer = document.querySelector('[data-crafted-static-offer="tarot-myeongri-three-card"]');
  if (craftedOffer) craftedOffer.hidden = true;
  if (mode === 'three') {
    sceneOne.style.display = 'none';
    sceneThree.style.display = 'none';
    btns.forEach(function(b) {
      b.classList.toggle('active', b.getAttribute('data-action-args') === 'three');
    });
  } else {
    sceneOne.style.display = 'flex';
    sceneThree.style.display = 'none';
    btns.forEach(function(b) {
      b.classList.toggle('active', b.getAttribute('data-action-args') === 'one');
    });
  }
  // 리셋 쓰리카드 상태
  tarotThreeCardState = { cards: [], revealedIndex: -1 };
  var resultEl = document.getElementById('tarotResultContainer');
  if (resultEl) resultEl.classList.add('is-empty');
  resetMyeongriTarotAiPromptPanel();
  tarotRitualSetStage(mode === 'three');
}

function selectTarotCategory(cat, btn) {
  if(isReading) return;
  if (tarotSpreadMode === 'three' && tarotRitual.picked > 0) return;
  invalidateTarotFlow();
  curTarotCat = cat;
  
  // UI 업데이트
  if (btn && btn.parentElement) {
    var siblings = btn.parentElement.children;
    for(var i=0; i<siblings.length; i++) {
      siblings[i].classList.remove('active');
    }
    btn.classList.add('active');
  }
  
  // 리추얼 메시지 초기화
  var msgEl = document.getElementById('tarotRitualMsg');
  var catCtx = TAROT_CONTEXT[cat] || { label: mapCategoryToMyeongriCategory(cat) };
  if (tarotSpreadMode === 'three') {
    // 구매자 재개 화면(예전 씬)에서 분야를 고르면 새 무대로 돌아온다.
    var ritualStage = document.getElementById('tarotRitualStage');
    if (ritualStage && ritualStage.hidden) {
      var legacyScene = document.getElementById('tarotSceneThree');
      if (legacyScene) legacyScene.style.display = 'none';
      resetMyeongriTarotAiPromptPanel();
      tarotRitualSetStage(true);
    }
    tarotRitualSay(tarotRitualCategoryLabel() + '의 질문 위에 카드를 펼칩니다. 끌리는 세 장을 골라 주세요.');
    return;
  }
  if (msgEl) {
    msgEl.innerHTML = catCtx
      ? `🌿 <b>${catCtx.label}</b>의 질문 위에 카드를 펼칩니다. 잠시 호흡을 고르세요.`
      : '🌿 질문의 결 위에 카드를 펼칠 준비를 하고 있습니다.';
    msgEl.style.opacity = 0.6;
  }
  
  // 결과창 초기화
  var resultEl = document.getElementById('tarotResultContainer');
  if (resultEl) resultEl.classList.add('is-empty');
  resetMyeongriTarotAiPromptPanel();
  resetTarotOneCardScene();

  // [수정: 클릭 없이 자동 진행] — 원카드 모드
  var token = tarotLifecycleToken;
  autoStartTimer = setTimeout(function() {
    if (token !== tarotLifecycleToken) return;
    if (!isTarotModalActive()) return;
    startTarotReading();
  }, 1200); 
}

// 78장 덱에서 중복 없이 3장 추출 (명리 타로 로컬용)
function pickThreeUniqueCards() {
  var deck = Array.isArray(TAROT_DATA) ? TAROT_DATA.slice() : [];
  var result = [];
  for (var i = 0; i < 3 && deck.length > 0; i++) {
    var idx = Math.floor(Math.random() * deck.length);
    result.push(deck.splice(idx, 1)[0]);
  }
  return result;
}

// 명리 타로 전용: 로컬 TAROT_DATA에서 3장 뽑기 (역방향 포함)
function pickThreeUniqueCardsForMingri(labels) {
  var raw = pickThreeUniqueCards();
  var positions = ((labels[0] || '') === '상황' && (labels[1] || '') === '조언' && (labels[2] || '') === '결과')
    ? ['cause', 'process', 'outcome']
    : ['past', 'present', 'future'];
  return raw.map(function(card, i) {
    return {
      card: card,
      isReversed: Math.random() < 0.5,
      imgUrl: '',
      position: positions[i] || ''
    };
  });
}

// 명리 타로 전용: 로컬 TAROT_DATA에서 1장 뽑기
function pickOneCardForMingri() {
  var deck = Array.isArray(TAROT_DATA) ? TAROT_DATA.slice() : [];
  if (deck.length === 0) return null;
  var idx = Math.floor(Math.random() * deck.length);
  var card = deck.splice(idx, 1)[0];
  return {
    card: card,
    isReversed: Math.random() < 0.5,
    imgUrl: '',
    position: 'today'
  };
}

function mapTarotCategoryToEngine(cat) {
  var map = {
    daily: 'daily',
    love: 'love',
    reunion: 'love',
    friendship: 'love',
    people: 'love',
    wealth: 'money',
    money: 'money',
    loss: 'money',
    career: 'career',
    contract: 'career',
    travel: 'career',
    creative: 'career',
    health: 'general',
    exam: 'career'
  };
  return map[cat] || 'general';
}

function getEngineSpreadType(mode, labels) {
  if (mode === 'three') {
    var l = labels || [];
    if ((l[0] || '') === '상황' && (l[1] || '') === '조언' && (l[2] || '') === '결과') {
      return 'three_card_cause_process_outcome';
    }
    return 'three_card_past_present_future';
  }
  return 'one_card';
}

function normalizeEngineCard(card) {
  var name = card && card.name ? String(card.name) : '';
  var legacyShort = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return {
    id: card && card.cardId ? card.cardId : '',
    name: name,
    name_kr: card && card.nameKr ? card.nameKr : name,
    short: legacyShort,
    type: card && card.type ? String(card.type).toLowerCase() : '',
    suit: card && card.suit ? card.suit : null,
    rank: card && card.rank ? String(card.rank) : '',
    keywords: card && Array.isArray(card.keywords) ? card.keywords : [],
    imageKey: card && card.imageKey ? card.imageKey : legacyShort
  };
}

function normalizeTarotApiBase(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function buildTarotEngineApiBaseCandidates() {
  var out = [];
  var seen = Object.create(null);
  function add(value) {
    var normalized = normalizeTarotApiBase(value);
    if (seen[normalized]) return;
    seen[normalized] = true;
    out.push(normalized);
  }

  add('');
  if (typeof location !== 'undefined' && location && location.origin) {
    add(location.origin);
  }

  if (typeof getFortuneApiBaseUrl === 'function') {
    try {
      add(getFortuneApiBaseUrl());
    } catch (_) {}
  }

  if (typeof window !== 'undefined') {
    add(window.CODE_DESTINY_API_BASE_URL);
    if (window.__ENV__ && window.__ENV__.NEXT_PUBLIC_API_BASE_URL) {
      add(window.__ENV__.NEXT_PUBLIC_API_BASE_URL);
    }
    if (window.__CF_PAGES_API_BASE_URL) {
      add(window.__CF_PAGES_API_BASE_URL);
    }
    var host = String((location && location.hostname) || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') {
      add('http://localhost:3000');
      add('http://localhost:4000');
    }
    if (host && host !== 'code-destiny.com' && host !== 'www.code-destiny.com') {
      add('https://code-destiny.com');
    }
  }

  return out;
}

function fetchTarotEngineApi(url, payload) {
  var body = JSON.stringify(payload || {});
  var supportsAbort = typeof AbortController === 'function';
  var timeoutMs = 12000;

  if (!supportsAbort) {
    return Promise.race([
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body,
        cache: 'no-store'
      }),
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('Tarot API timeout')); }, timeoutMs);
      })
    ]);
  }

  var controller = new AbortController();
  var timeoutId = setTimeout(function () {
    controller.abort();
  }, timeoutMs);

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body,
    cache: 'no-store',
    signal: controller.signal
  }).catch(function (error) {
    if (error && error.name === 'AbortError') {
      throw new Error('Tarot API timeout');
    }
    throw error;
  }).finally(function () {
    clearTimeout(timeoutId);
  });
}

function callTarotEngine(endpoint, payload) {
  var bases = buildTarotEngineApiBaseCandidates();
  var idx = 0;
  var lastError = null;

  function requestWithBase(base) {
    var url = (base ? base + '/api/tarot/' : '/api/tarot/') + endpoint;
    return fetchTarotEngineApi(url, payload)
      .then(function (res) {
        if (!res.ok) {
          throw new Error('Tarot API error: ' + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok === false) {
          throw new Error('Tarot API returned invalid payload');
        }
        return data;
      });
  }

  function tryNext() {
    if (idx >= bases.length) {
      throw lastError || new Error('Tarot API request failed');
    }
    var base = bases[idx++];
    return requestWithBase(base).catch(function (error) {
      lastError = error;
      return tryNext();
    });
  }

  return Promise.resolve().then(tryNext);
}

// 운명 찻집(caretaro) 78장. 정본은 lib/tarot/caretaro-card-images.mjs 이고 이 파일은 동기 함수에서 써야 해서
// 표를 따로 둔다. __tests__/ui/tarot-master-reading.test.mjs 가 아래 마커 구간을 실행해 정본과 대조한다.
/* caretaro-table:start */
var TAROT_CARETARO_BY_SHORT = (function() {
  var table = Object.create(null);
  var pad = function(n) { return (n < 10 ? '0' : '') + n; };
  [
    ['thefool', '바보'], ['themagician', '마법사'], ['thehighpriestess', '고위여사제'], ['theempress', '여황제'],
    ['theemperor', '황제'], ['thehierophant', '교황'], ['thelovers', '연인'], ['thechariot', '전차'],
    ['thestrength', '힘'], ['thehermit', '은둔자'], ['wheeloffortune', '운명의수레바퀴'], ['justice', '정의'],
    ['thehangedman', '매달린남자'], ['death', '죽음'], ['temperance', '절제'], ['thedevil', '악마'],
    ['thetower', '탑'], ['thestar', '별'], ['themoon', '달'], ['thesun', '태양'], ['judgement', '심판'], ['theworld', '세계']
  ].forEach(function(row, i) {
    table[row[0]] = { code: 'M' + pad(i), basename: row[1] };
  });
  table.strength = table.thestrength;
  var ranks = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
  var courtLabels = { 1: '에이스', 11: '페이지', 12: '기사', 13: '퀸', 14: '킹' };
  [['wands', 'W', '완드'], ['cups', 'C', '컵'], ['swords', 'S', '소드'], ['pentacles', 'P', '펜타클']].forEach(function(suit) {
    ranks.forEach(function(rank, i) {
      var n = i + 1;
      var label = suit[1] === 'C' && n === 13 ? '여왕' : (courtLabels[n] || n);
      table[rank + 'of' + suit[0]] = { code: suit[1] + pad(n), basename: suit[2] + label };
    });
  });
  return table;
})();
/* caretaro-table:end */

function tarotCaretaroEntry(shortName) {
  return TAROT_CARETARO_BY_SHORT[String(shortName || '').trim().toLowerCase().replace(/\s+/g, '')] || null;
}

var TAROT_CARETARO_WIDTH = 480;
function tarotCaretaroUrl(shortName) {
  var entry = tarotCaretaroEntry(shortName);
  if (!entry) return '';
  return 'https://assets.code-destiny.com/cdn-cgi/image/width=' + TAROT_CARETARO_WIDTH +
    ',format=auto,fit=scale-down/DestinyCafe/caretaro/' + encodeURIComponent(entry.basename + '.webp');
}

// 찻집 그림은 원격에서 축소해 오므로 느린 망에서 1.8초를 넘길 수 있다. 일찍 포기하면 공개 덱으로 덮인다.
function tarotImageProbeTimeout(url) {
  return String(url).indexOf('/DestinyCafe/caretaro/') >= 0 ? 5000 : 1800;
}

var TAROT_LOCAL_BASE = '/tarot-cards/';
var TAROT_SHORT_TO_FILENAME = {
  thefool: 'thefool.webp', themagician: 'themagician.webp', thehighpriestess: 'thehighpriestess.webp',
  theempress: 'theempress.webp', theemperor: 'theemperor.webp', thehierophant: 'thehierophant.webp',
  thelovers: 'TheLovers.webp', thechariot: 'thechariot.webp', strength: 'thestrength.webp', thestrength: 'thestrength.webp',
  thehermit: 'thehermit.webp', wheeloffortune: 'wheeloffortune.webp', justice: 'justice.webp',
  thehangedman: 'thehangedman.webp', death: 'death.webp', temperance: 'temperance.webp',
  thedevil: 'thedevil.webp', thetower: 'thetower.webp', thestar: 'thestar.webp',
  themoon: 'themoon.webp', thesun: 'thesun.webp', judgement: 'judgement.webp', theworld: 'theworld.webp',
  aceofwands: 'aceofwands.webp', twoofwands: 'twoofwands.webp', threeofwands: 'threeofwands.webp',
  fourofwands: 'fourofwands.webp', fiveofwands: 'fiveofwands.webp', sixofwands: 'sixofwands.webp',
  sevenofwands: 'sevenofwands.webp', eightofwands: 'eightofwands.webp', nineofwands: 'nineofwands.webp',
  tenofwands: 'tenofwands.webp', pageofwands: 'pageofwands.webp', knightofwands: 'knightofwands.webp',
  queenofwands: 'queenofwands.webp', kingofwands: 'kingofwands.webp',
  aceofcups: 'aceofcups.webp', twoofcups: 'twoofcups.webp', threeofcups: 'threeofcups.webp',
  fourofcups: 'fourofcups.webp', fiveofcups: 'fiveofcups.webp', sixofcups: 'sixofcups.webp',
  sevenofcups: 'sevenofcups.webp', eightofcups: 'eightofcups.webp', nineofcups: 'nineofcups.webp',
  tenofcups: 'tenofcups.webp', pageofcups: 'pageofcups.webp', knightofcups: 'knightofcups.webp',
  queenofcups: 'queenofcups.webp', kingofcups: 'kingofcups.webp',
  aceofswords: 'aceofswords.webp', twoofswords: 'twoofswords.webp', threeofswords: 'threeofswords.webp',
  fourofswords: 'fourofswords.webp', fiveofswords: 'fiveofswords.webp', sixofswords: 'sixofswords.webp',
  sevenofswords: 'sevenofswords.webp', eightofswords: 'eightofswords.webp', nineofswords: 'nineofswords.webp',
  tenofswords: 'tenofswords.webp', pageofswords: 'pageofswords.webp', knightofswords: 'knightofswords.webp',
  queenofswords: 'queenofswords.webp', kingofswords: 'kingofswords.webp',
  aceofpentacles: 'aceofpentacles.webp', twoofpentacles: 'twoofpentacles.webp', threeofpentacles: 'threeofpentacles.webp',
  fourofpentacles: 'fourofpentacles.webp', fiveofpentacles: 'fiveofpentacles.webp', sixofpentacles: 'sixofpentacles.webp',
  sevenofpentacles: 'sevenofpentacles.webp', eightofpentacles: 'eightofpentacles.webp', nineofpentacles: 'nineofpentacles.webp',
  tenofpentacles: 'tenofpentacles.webp', pageofpentacles: 'pageofpentacles.webp', knightofpentacles: 'knightofpentacles.webp',
  queenofpentacles: 'queenofpentacles.webp', kingofpentacles: 'kingofpentacles.webp',
};

function getTarotImageCandidates(shortName) {
  var rawName = String(shortName || '').trim();
  if (!rawName) return [];

  var out = [];
  var caretaroUrl = tarotCaretaroUrl(rawName);
  if (caretaroUrl) out.push(caretaroUrl);
  var key = rawName.toLowerCase().replace(/\s+/g, '');
  var localFn = TAROT_SHORT_TO_FILENAME[key] || TAROT_SHORT_TO_FILENAME[rawName];
  if (localFn) {
    out.push(TAROT_LOCAL_BASE + localFn);
  }

  var rawBase = 'https://raw.githubusercontent.com/krates98/tarotcardapi/main/images/';
  var cdnBase = 'https://cdn.jsdelivr.net/gh/krates98/tarotcardapi@main/images/';

  var variants = [
    rawName,
    rawName.toLowerCase(),
    rawName.charAt(0).toUpperCase() + rawName.slice(1)
  ];

  // 레거시 데이터/파일명 불일치 보정 (TheLovers/thelovers)
  if (rawName.toLowerCase() === 'thelovers') {
    variants.push('TheLovers');
    variants.push('thelovers');
  }

  var extPriority = rawName.toLowerCase() === 'thelovers'
    ? ['.jpg', '.jpeg', '.png', '.webp']
    : ['.jpeg', '.jpg', '.png', '.webp'];

  var seen = Object.create(null);
  out.forEach(function(u) { seen[u] = true; });
  // CDN 우선: raw.githubusercontent 응답 지연 시 공백 카드가 길어지는 현상 방지
  [cdnBase, rawBase].forEach(function(base) {
    variants.forEach(function(name) {
      extPriority.forEach(function(ext) {
        var url = base + name + ext;
        if (!seen[url]) {
          seen[url] = true;
          out.push(url);
        }
      });
    });
  });

  return out;
}

function loadTarotImage(shortName, onReady) {
  var candidates = getTarotImageCandidates(shortName);
  var idx = 0;
  function tryLoad() {
    if (idx >= candidates.length) {
      onReady('');
      return;
    }
    var url = candidates[idx++];
    var probe = new Image();
    var done = false;
    var timer = setTimeout(function() {
      if (done) return;
      done = true;
      tryLoad();
    }, tarotImageProbeTimeout(url));
    probe.onload = function() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      onReady(url);
    };
    probe.onerror = function() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      tryLoad();
    };
    probe.src = url;
  }
  tryLoad();
}

function applyTarotImageToFace(frontEl, imgEl, shortName, altText) {
  if (!frontEl && !imgEl) return;
  var candidates = getTarotImageCandidates(shortName);
  if (!candidates.length) return;

  if (imgEl) {
    imgEl.alt = altText || 'Tarot card image';
    imgEl.loading = 'eager';
    imgEl.decoding = 'async';
    // .tarot-face-img 는 앞면을 완전히 덮는 레이어다. 직전 추첨의 카드가 src 에 남아 있으면
    // 뒤집는 순간 그 그림이 먼저 보이고 나서 진짜 카드로 바뀐다. 새 카드가 실제로 로드될
    // 때까지 감춰 두고, 그동안은 앞면 배경색(#1a1530)만 보이게 한다.
    imgEl.style.visibility = 'hidden';
    imgEl.style.opacity = '1';
  }

  function revealIfCurrent(url) {
    // 늦게 도착한 이전 후보의 onload 가 현재 카드를 덮어쓰지 않도록 src 를 대조한다.
    if (!imgEl || imgEl.getAttribute('src') !== url) return;
    imgEl.style.visibility = 'visible';
  }

  function applyUrl(url) {
    if (frontEl) {
      frontEl.style.backgroundImage = "url('" + url + "')";
      frontEl.style.backgroundSize = 'cover';
      frontEl.style.backgroundPosition = 'center';
    }
    if (imgEl) {
      imgEl.onload = function() { revealIfCurrent(url); };
      imgEl.src = url;
      if (imgEl.complete && imgEl.naturalWidth > 0) revealIfCurrent(url);
    }
  }

  // 즉시 첫 후보를 적용해 페인트 지연을 줄인다.
  applyUrl(candidates[0]);

  // 실제 로딩 성공 URL을 찾으면 더 안정적인 후보로 교체
  var idx = 0;
  function tryNext() {
    if (idx >= candidates.length) return;
    var url = candidates[idx++];
    var probe = new Image();
    var done = false;
    var timer = setTimeout(function() {
      if (done) return;
      done = true;
      tryNext();
    }, tarotImageProbeTimeout(url));
    probe.onload = function() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      applyUrl(url);
    };
    probe.onerror = function() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      tryNext();
    };
    probe.src = url;
  }

  tryNext();
}

function syncTarotSpreadCardFace(cardEl) {
  if (!cardEl) return;
  var front = cardEl.querySelector('.oracle-front-m');
  var back = cardEl.querySelector('.oracle-back-m');
  if (front) {
    front.style.visibility = '';
    front.style.opacity = '';
    front.style.display = '';
  }
  if (back) {
    back.style.visibility = '';
    back.style.opacity = '';
    back.style.display = '';
  }
}

function escapeTarotHtml(v) {
  return String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

var TAROT_CARD_DEEP_PROFILE = {
  '바보': { core: '새로운 시작과 자유', psych: '두려움보다 호기심이 앞설 때 삶이 확장됩니다.', shadow: '충동과 회피가 책임을 밀어낼 수 있습니다.', heal: '작게 시작해도 꾸준히 실행하면 운이 실립니다.' },
  '마법사': { core: '의지와 실행력의 결합', psych: '자기효능감이 높아질수록 현실 통제감이 회복됩니다.', shadow: '말만 많고 행동이 비면 신뢰가 약해집니다.', heal: '하루 1개의 구체 행동으로 의지를 현실로 고정하세요.' },
  '여사제': { core: '직관과 내면의 지혜', psych: '겉보다 속마음을 읽는 능력이 필요한 시기입니다.', shadow: '과도한 해석과 침묵이 기회를 늦출 수 있습니다.', heal: '반응 전에 10초 멈춤으로 감정의 노이즈를 줄이세요.' },
  '여황제': { core: '풍요와 돌봄의 창조성', psych: '정서적 안정이 성과와 관계를 함께 키웁니다.', shadow: '과보호와 과소비가 경계를 흐릴 수 있습니다.', heal: '내가 키울 것과 줄일 것을 분리해 관리하세요.' },
  '황제': { core: '질서, 구조, 책임', psych: '규칙과 루틴이 불안을 낮추고 에너지를 아껴줍니다.', shadow: '통제욕이 관계의 온도를 떨어뜨릴 수 있습니다.', heal: '원칙은 지키되 사람에게는 유연함을 남기세요.' },
  '교황': { core: '전통, 배움, 제도적 지혜', psych: '검증된 프레임이 혼란을 줄여줍니다.', shadow: '관성적 사고가 새 해법을 막을 수 있습니다.', heal: '신뢰할 스승/전문가 1인의 피드백을 활용하세요.' },
  '연인': { core: '가치 일치와 선택', psych: '관계의 핵심은 감정이 아니라 선택의 일관성입니다.', shadow: '우유부단함이 연결을 소모시킬 수 있습니다.', heal: '지금 지키고 싶은 가치 3가지를 먼저 선언하세요.' },
  '전차': { core: '집중된 추진력', psych: '내적 갈등을 통합하면 속도가 붙습니다.', shadow: '속도 집착이 중요한 신호를 놓치게 합니다.', heal: '목표는 1개로 좁히고 방해 요소를 비우세요.' },
  '힘': { core: '부드러운 자기통제', psych: '감정 조절은 억압이 아니라 조율입니다.', shadow: '참기만 하면 번아웃이 늦게 폭발합니다.', heal: '강함의 기준을 성과가 아닌 회복력으로 바꾸세요.' },
  '은둔자': { core: '성찰과 내적 정렬', psych: '혼자 있는 시간이 판단 정확도를 높입니다.', shadow: '고립이 길어지면 현실 감각이 약해질 수 있습니다.', heal: '성찰 후 반드시 1개의 외부 행동으로 연결하세요.' },
  '운명의 수레바퀴': { core: '사이클 변화와 전환점', psych: '통제 불가 요인을 받아들일수록 유연해집니다.', shadow: '외부 변수 탓만 하면 성장 주도권을 잃습니다.', heal: '상승기엔 확장, 하강기엔 방어라는 리듬을 지키세요.' },
  '정의': { core: '균형, 책임, 인과', psych: '사실 기반 판단이 감정 소모를 줄입니다.', shadow: '과잉 비판이 자신과 타인을 경직시킬 수 있습니다.', heal: '증거-해석-행동을 분리해 의사결정하세요.' },
  '매달린 사람': { core: '멈춤과 관점 전환', psych: '지연은 실패가 아니라 재해석의 시간일 수 있습니다.', shadow: '희생자 정체성이 행동을 묶을 수 있습니다.', heal: '지금 포기할 1가지를 정해 에너지를 회수하세요.' },
  '죽음': { core: '종결 후 재탄생', psych: '상실을 통과해야 새로운 자아가 자리 잡습니다.', shadow: '미련이 과거를 반복하게 만듭니다.', heal: '끝낼 것 1개를 명확히 종료 선언하세요.' },
  '절제': { core: '통합과 리듬 회복', psych: '극단을 줄이면 정서 안정과 성과가 함께 옵니다.', shadow: '완벽한 균형 강박이 실행을 늦출 수 있습니다.', heal: '수면·식사·일정의 최소 균형부터 복구하세요.' },
  '악마': { core: '집착, 중독, 속박 인식', psych: '불안을 달래는 습관이 장기적으로 자유를 빼앗을 수 있습니다.', shadow: '관계/돈/쾌락의 의존 루프가 강화됩니다.', heal: '유혹 트리거를 끊는 환경 설계를 먼저 하세요.' },
  '탑': { core: '붕괴를 통한 진실 노출', psych: '충격은 왜곡된 구조를 교정하는 계기입니다.', shadow: '공포로 회피하면 손실이 커집니다.', heal: '현실 점검표를 만들고 즉시 방어 행동을 시작하세요.' },
  '별': { core: '회복, 희망, 재정렬', psych: '상처 이후의 회복 탄성이 작동합니다.', shadow: '희망만 있고 계획이 없으면 공상으로 남습니다.', heal: '작고 반복 가능한 루틴으로 신뢰를 다시 쌓으세요.' },
  '달': { core: '불확실성과 무의식', psych: '불안은 정보 부족 신호일 때가 많습니다.', shadow: '해석 과잉과 의심이 관계를 흔듭니다.', heal: '확인 가능한 사실을 모아 안개를 걷어내세요.' },
  '태양': { core: '명료함, 활력, 성취', psych: '자기 확신이 회복되면 실행력이 급상승합니다.', shadow: '자신감 과잉이 타인 감정을 놓칠 수 있습니다.', heal: '성과를 나누고 감사하면 운의 지속성이 커집니다.' },
  '심판': { core: '각성과 재평가', psych: '오래 미룬 결정을 마주할 준비가 끝났습니다.', shadow: '자기비난이 행동 재개를 막을 수 있습니다.', heal: '과거를 처벌하지 말고 교훈으로 전환하세요.' },
  '세계': { core: '완성과 통합', psych: '한 사이클을 제대로 마무리해야 다음 단계가 열립니다.', shadow: '완료 직전 해이함이 결실을 지연시킬 수 있습니다.', heal: '성취를 정리하고 다음 목표를 가볍게 설계하세요.' }
};

function getTarotDeepProfile(card) {
  var base = TAROT_CARD_DEEP_PROFILE[card && card.name_kr];
  if (base) return base;
  return {
    core: '현재 삶의 핵심 과제를 드러내는 카드',
    psych: '지금 감정과 생각의 패턴을 점검해야 합니다.',
    shadow: '극단적 해석이나 성급함은 손실을 부를 수 있습니다.',
    heal: '작은 행동을 반복해 안정적으로 흐름을 복구하십시오.'
  };
}

var MYEONGRI_TAROT_CARD_SYMBOLS = {
  '바보': '벼랑 끝에서 흰 꽃을 든 인물이 하늘을 보며 첫발을 내딛습니다.',
  '마법사': '한 손은 하늘, 한 손은 땅을 가리키고 네 도구가 탁자 위에 놓여 있습니다.',
  '여사제': '두 기둥 사이 베일 앞의 두루마리가 침묵 속 진실을 감춥니다.',
  '여황제': '열두 별의 관과 밀밭은 무르익는 결실을 알립니다.',
  '황제': '바위 왕좌와 홀은 흔들리지 않는 구조를 세웁니다.',
  '교황': '삼중 관과 두 제자는 검증된 약속과 배움의 질서를 엽니다.',
  '연인': '천사의 시선 아래 두 인물이 서로를 마주하며 선택의 문 앞에 섭니다.',
  '전차': '흑백 스핑크스가 다른 쪽을 보아도 전차는 하나의 방향을 요구합니다.',
  '힘': '여인이 사자의 입을 부드럽게 닫으며 감정 조율의 힘을 드러냅니다.',
  '은둔자': '설산의 등불과 지팡이는 혼자 확인해야 할 진실을 밝힙니다.',
  '운명의 수레바퀴': '회전하는 바퀴와 네 생명체는 바뀌는 주기를 알립니다.',
  '정의': '저울과 검은 감정보다 사실의 균형을 세웁니다.',
  '매달린 사람': '거꾸로 매달린 몸과 평온한 얼굴은 멈춤 속 관점 전환을 가리킵니다.',
  '죽음': '백마의 기수와 흰 장미 깃발은 끝난 것 뒤의 변용을 엽니다.',
  '절제': '두 컵 사이를 흐르는 물과 한 발의 물가가 리듬 조율을 가리킵니다.',
  '악마': '느슨한 사슬과 염소 머리 형상은 스스로 묶인 욕망을 드러냅니다.',
  '탑': '번개 맞은 탑과 떨어지는 인물들은 더 버틸 수 없는 구조를 깨웁니다.',
  '별': '무릎 꿇은 여인과 두 물병, 여덟 별이 상처 뒤 회복을 밝힙니다.',
  '달': '두 탑 사이 길과 개, 늑대, 물에서 오른 게가 불안한 직감을 흔듭니다.',
  '태양': '백마 위 아이와 해바라기는 명료한 활력과 열린 기쁨을 펼칩니다.',
  '심판': '트럼펫 소리와 관에서 일어나는 인물들은 과거의 부름을 깨웁니다.',
  '세계': '월계관 안의 무용수와 사방의 네 생명체가 한 순환의 완성을 감쌉니다.'
};

function getMyeongriCardSymbol(cardName) {
  return MYEONGRI_TAROT_CARD_SYMBOLS[cardName] || '카드의 인물, 색채, 자세가 질문의 핵심 장면을 드러냅니다.';
}

var TAROT_ORIENTATION_LABEL_KO = {
  upright: '순행(順行)',
  reversed: '역행(逆行)'
};

function getKoreanFinalIndex(text) {
  var chars = Array.from(String(text || '').trim());
  for (var i = chars.length - 1; i >= 0; i--) {
    var code = chars[i].charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  }
  return 0;
}

function withKoreanJosa(text, batchimJosa, noBatchimJosa) {
  var value = String(text || '').trim();
  return value + (getKoreanFinalIndex(value) ? batchimJosa : noBatchimJosa);
}

function withEuroRo(text) {
  var value = String(text || '').trim();
  var finalIndex = getKoreanFinalIndex(value);
  return value + (finalIndex && finalIndex !== 8 ? '으로' : '로');
}

var MYEONGRI_TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];

var TEN_GOD_GROUPS = {
  self: ['비견', '겁재'],
  output: ['식신', '상관'],
  wealth: ['편재', '정재'],
  officer: ['편관', '정관'],
  resource: ['편인', '정인']
};

var SUIT_TEN_GOD_AFFINITY = {
  wands: { primary: ['식신', '상관', '비견'], theme: '행동력, 창작, 추진력' },
  cups: { primary: ['정인', '편인', '정재'], theme: '감정, 관계, 회복' },
  swords: { primary: ['정관', '편관', '상관'], theme: '판단, 갈등, 기준' },
  pentacles: { primary: ['정재', '편재', '정관'], theme: '돈, 일, 안정, 성과' },
  major: { primary: ['contextual'], theme: '인생의 큰 전환과 운의 방향성' }
};

var TEN_GOD_DETAILS = {
  '비견': { group: 'self', label: _sajuQuantumText("sq_1196_prop_label"), meaning: '자기주장, 독립성, 동등한 관계', shadow: '고집과 경쟁심으로 혼자 버티려는 경향이 커질 수 있습니다.' },
  '겁재': { group: 'self', label: _sajuQuantumText("sq_1197_prop_label"), meaning: '경쟁, 돌파, 생존 본능', shadow: '불안정한 욕심과 비교심으로 손실을 키울 수 있습니다.' },
  '식신': { group: 'output', label: _sajuQuantumText("sq_1198_prop_label"), meaning: '표현, 창작, 결과물, 꾸준한 생산성', shadow: '안일함과 미루기로 실행력이 분산될 수 있습니다.' },
  '상관': { group: 'output', label: _sajuQuantumText("sq_1199_prop_label"), meaning: '말, 개성, 창의적 돌파', shadow: '말실수와 충돌, 권위와의 마찰이 생기기 쉽습니다.' },
  '편재': { group: 'wealth', label: _sajuQuantumText("sq_1200_prop_label"), meaning: '기회, 확장, 사람과 돈의 흐름', shadow: '산만함과 과욕, 관계의 거래화로 흐를 수 있습니다.' },
  '정재': { group: 'wealth', label: _sajuQuantumText("sq_1201_prop_label"), meaning: '안정, 계획, 관리, 꾸준한 수익', shadow: '계산적 태도와 과도한 안정 집착이 생길 수 있습니다.' },
  '편관': { group: 'officer', label: _sajuQuantumText("sq_1202_prop_label"), meaning: '압박 속 책임, 위기 대응, 승부 본능', shadow: '불안과 강박, 과긴장으로 소진될 수 있습니다.' },
  '정관': { group: 'officer', label: _sajuQuantumText("sq_1203_prop_label"), meaning: '질서, 평판, 직업 구조, 신뢰', shadow: '경직, 눈치, 자기 억압이 강해질 수 있습니다.' },
  '편인': { group: 'resource', label: _sajuQuantumText("sq_1204_prop_label"), meaning: '직관, 연구, 고독, 비주류 감각', shadow: '의심과 고립, 현실 회피로 흐를 수 있습니다.' },
  '정인': { group: 'resource', label: _sajuQuantumText("sq_1205_prop_label"), meaning: '회복, 학습, 보호, 내면의 안전감', shadow: '의존, 미루기, 수동성으로 에너지가 가라앉을 수 있습니다.' }
};

var TEN_GOD_REALITY_TEMPLATES = {
  '비견': {
    archetype: '혼자 밀어붙이는 실행자',
    focus: '혼자 싸우는 힘과 자기 방식 고집',
    reality: '비견은 남의 답을 복사하기보다 내 기준을 세우고 직접 밀어붙일 때 가장 강하게 작동합니다.',
    work: '독립, 1인 실행, 자기 브랜드, 자율 프로젝트',
    risk: '혼자 버티려다 도움을 늦게 받고, 같은 일을 반복해서 다시 하게 될 수 있습니다.',
    action: '남과 비교하지 말고 오늘의 판단 기준을 한 줄로 고정하세요.'
  },
  '겁재': {
    archetype: '경쟁판을 읽는 생존자',
    focus: '경쟁과 사람 문제, 돈이 새는 구멍',
    reality: '겁재는 경쟁자와 변수 속에서 진짜 판별력이 드러납니다.',
    work: '라이벌 대응, 협상, 분배, 리스크 관리',
    risk: '사람 문제나 감정 소비 때문에 돈과 시간이 새기 쉽습니다.',
    action: '누가 이기느냐보다 무엇을 지킬지를 먼저 정하세요.'
  },
  '식신': {
    archetype: '결과물을 세상에 내놓는 제작자',
    focus: '결과물, 콘텐츠, 생산성, 사업화',
    reality: '식신은 머릿속 생각을 현실 결과물로 바꿀 때 힘이 살아납니다.',
    work: '콘텐츠 제작, 강의, 출시, 반복 생산',
    risk: '생각만 많고 결과 공개가 늦어지면 운이 안 풀리는 느낌이 커집니다.',
    action: '이미 만든 것을 공개하고, 반응을 보며 다듬으세요.'
  },
  '상관': {
    archetype: '규칙을 깨고 새 판을 여는 혁신가',
    focus: '혁신, 반항, 규칙 파괴',
    reality: '상관은 틀을 깨고 새 판을 여는 힘입니다.',
    work: '기획 혁신, 브랜딩, 문제 제기, 구조 개편',
    risk: '말이 앞서면 반발을 부르고, 규칙 파괴가 그냥 충돌로 끝날 수 있습니다.',
    action: '부수기 전에 무엇을 새로 만들지 먼저 제시하세요.'
  },
  '편재': {
    archetype: '시장 기회를 포착하는 사업가',
    focus: '사업, 시장, 영업, 기회 포착',
    reality: '편재는 움직이는 시장에서 기회를 빨리 읽고 넓게 벌리는 힘입니다.',
    work: '영업, 사업 확장, 거래, 제안, 외부 기회',
    risk: '속도만 믿고 벌리면 관리가 느슨해져 손실이 생길 수 있습니다.',
    action: '기회를 잡되, 계약과 조건은 숫자로 확인하세요.'
  },
  '정재': {
    archetype: '안정 수익을 지키는 관리자',
    focus: '월급, 안정 수익, 현실 관리',
    reality: '정재는 꾸준한 수익과 관리 능력이 운을 안정시키는 구조입니다.',
    work: '급여, 예산 관리, 고정 수입, 운영',
    risk: '안정만 지키려다 기회를 놓치거나, 너무 느려질 수 있습니다.',
    action: '지출과 일정부터 정리하고 수익의 기준을 고정하세요.'
  },
  '편관': {
    archetype: '압박을 돌파하는 승부사',
    focus: '압박, 시험, 도전, 승부',
    reality: '편관은 압박을 피하지 않고 승부로 바꾸는 힘입니다.',
    work: '시험, 경쟁, 도전 과제, 위기 대응',
    risk: '긴장감이 계속 쌓이면 불안이 행동을 지배할 수 있습니다.',
    action: '도망치지 말고 기준과 일정으로 압박을 쪼개세요.'
  },
  '정관': {
    archetype: '조직을 안정시키는 책임자',
    focus: '회사, 조직, 승진, 평판',
    reality: '정관은 조직 안에서 책임과 평판을 쌓을 때 강해집니다.',
    work: '회사 생활, 관리, 공적 신뢰, 승진',
    risk: '규칙만 따르다 보면 답답함이 커지고, 눈치에 갇힐 수 있습니다.',
    action: '평판을 지키되, 맡은 일을 정확히 끝내는 데 집중하세요.'
  },
  '편인': {
    archetype: '혼자 파고드는 연구자',
    focus: '공부, 연구, 창작, 영감',
    reality: '편인은 혼자 파고들며 통찰을 만들 때 빛납니다.',
    work: '연구, 탐구, 창작, 자료 수집, 비공식 학습',
    risk: '생각이 깊어질수록 실행이 늦어지고, 세상과 멀어질 수 있습니다.',
    action: '배운 것을 바로 작은 결과물로 옮기세요.'
  },
  '정인': {
    archetype: '배우고 받치며 체화하는 학습자',
    focus: '보호, 지원, 자격증, 학습',
    reality: '정인은 안전한 기반을 만들고, 배우고, 인정받는 힘입니다.',
    work: '학습, 자격증, 멘토, 지원 체계',
    risk: '도움만 기다리면 실행이 늦어지고 의존이 커질 수 있습니다.',
    action: '배우는 동시에 바로 써보며 체화하세요.'
  }
};

function getTenGodRealityProfile(tenGod) {
  var key = normalizeTenGod(tenGod) || '정인';
  return TEN_GOD_REALITY_TEMPLATES[key] || TEN_GOD_REALITY_TEMPLATES['정인'];
}

var TAROT_TEN_GOD_COMBO_OVERRIDES = {
  '은둔자|편인': '고독한 연구자',
  '매달린 사람|편인': '시각을 뒤집는 연구자',
  '태양|식신': '콘텐츠 성공',
  '황제|정관': '조직 리더',
  '운명의 수레바퀴|편재': '사업 기회',
  '마법사|비견': '자기 방식 실행자',
  '별|정인': '회복형 학습자',
  '교황|정인': '체계형 학습자',
  '세계|정재': '완성형 수익',
  '여황제|재성': '결실 확장',
  '전차|비견': '혼자 밀어붙이는 돌파자'
};

function buildTarotComboArchetype(cardName, tenGod, profile, tenProfile) {
  var key = String(cardName || '') + '|' + String(tenGod || '');
  if (TAROT_TEN_GOD_COMBO_OVERRIDES[key]) return TAROT_TEN_GOD_COMBO_OVERRIDES[key];
  if (tenProfile && tenProfile.archetype) return tenProfile.archetype;
  if (profile && profile.core) return profile.core;
  return String(cardName || '핵심 흐름');
}
var REPEATED_MYEONGRI_TAROT_PHRASES = [
  '카드 의미와 질문 카테고리를 결합한 맞춤 상담입니다.',
  '재성의 기운이 순행하니',
  '결단이 빠른 자가 시장을 선점합니다.',
  '과욕 없이 분수에 맞는 행보를 유지하십시오.',
  '작고 반복 가능한 루틴으로 신뢰를 다시 쌓으세요.',
  '재성의 문이 열린다.',
  '흐름이 열려 있습니다.',
  '카드의 기운이 순행합니다.'
];

function normalizeTenGod(raw) {
  var val = String(raw || '').trim();
  if (MYEONGRI_TEN_GODS.indexOf(val) >= 0) return val;
  var alias = {
    '식상': '식신',
    '비겁': '비견',
    '재성': '정재',
    '관성': '정관',
    '인성': '정인',
    '역마': '편재'
  };
  return alias[val] || '';
}

function inferSuitFromCard(card) {
  var shortName = String((card && card.short) || '').toLowerCase();
  if (shortName.indexOf('wands') >= 0) return 'wands';
  if (shortName.indexOf('cups') >= 0) return 'cups';
  if (shortName.indexOf('swords') >= 0) return 'swords';
  if (shortName.indexOf('pentacles') >= 0) return 'pentacles';
  if (String((card && card.type) || '').toLowerCase() === 'major') return 'major';
  return 'major';
}

var MYEONGRI_CATEGORY_ALIASES = {
  daily: 'daily',
  today: 'daily',
  '오늘': 'daily',
  '오늘의 운세': 'daily',
  love: 'love',
  relationship: 'love',
  '연애': 'love',
  '연애운': 'love',
  reunion: 'reunion',
  '재회': 'reunion',
  '재회운': 'reunion',
  career: 'career',
  job: 'career',
  contract: 'career',
  creative: 'career',
  '직장': 'career',
  '커리어': 'career',
  '직장·커리어운': 'career',
  money: 'money',
  wealth: 'money',
  loss: 'money',
  finance: 'money',
  '재물': 'money',
  '재물운': 'money',
  health: 'health',
  '건강': 'health',
  '건강운': 'health',
  exam: 'exam',
  test: 'exam',
  '시험': 'exam',
  '합격': 'exam',
  '시험·합격운': 'exam',
  people: 'people',
  friendship: 'people',
  '대인관계': 'people',
  '대인관계운': 'people',
  travel: 'daily'
};

var MYEONGRI_CATEGORY_TEN_GOD_CONTEXTS = {
  daily: {
    '정관': '정관은 약속과 규칙이 오늘의 리듬을 단정히 잡는 방식으로 작동합니다.',
    '편관': '편관은 갑작스러운 압박과 변수로 하루의 속도를 시험합니다.',
    '식신': '식신은 말, 식사, 작은 즐거움 속에서 활력을 살립니다.',
    '상관': '상관은 즉흥적인 말과 반응이 하루의 균형을 흔드는 신호입니다.',
    '정재': '정재는 시간, 물건, 돈을 차분히 챙기게 하는 생활 감각입니다.',
    '편재': '편재는 예상 밖 제안과 이동성 있는 기회로 다가옵니다.',
    '비견': '비견은 내 기준을 지키며 하루의 선택을 스스로 고르는 힘입니다.',
    '겁재': '겁재는 비교, 경쟁, 충동 구매처럼 에너지가 새는 틈을 건드립니다.',
    '정인': '정인은 휴식, 도움, 배려를 통해 마음을 안정시키는 결입니다.',
    '편인': '편인은 과한 생각과 예민한 직감이 하루의 판단을 흐릴 수 있음을 알립니다.'
  },
  love: {
    '정관': '정관은 안정 지향의 파트너십과 신뢰 기반 감정으로 드러납니다.',
    '편관': '편관은 강한 끌림, 긴장, 갈등이 동시에 올라오는 사랑의 압력입니다.',
    '식신': '식신은 다정한 표현과 배려가 관계의 온도를 살리는 방식입니다.',
    '상관': '상관은 숨긴 감정을 솔직하게 터뜨리려는 욕구입니다.',
    '정재': '정재는 꾸준한 태도와 현실적 안정감을 확인하려는 마음입니다.',
    '편재': '편재는 설렘, 변동성, 갑작스러운 호감의 흔들림입니다.',
    '비견': '비견은 동등하게 마주 서고 싶은 관계 감각입니다.',
    '겁재': '겁재는 질투, 비교, 관계 안의 경쟁심을 건드립니다.',
    '정인': '정인은 감정적 수용과 보호받고 싶은 마음입니다.',
    '편인': '편인은 불안, 의존, 혼자 깊게 해석하는 그림자입니다.'
  },
  reunion: {
    '정관': '정관은 과거 관계에서 지켜졌거나 무너진 신뢰의 구조를 다시 묻습니다.',
    '편관': '편관은 지나간 상처와 갈등의 긴장이 아직 식지 않았음을 드러냅니다.',
    '식신': '식신은 재회를 향한 따뜻한 표현과 조심스러운 시도를 엽니다.',
    '상관': '상관은 솔직한 대화의 문이지만, 감정 폭발도 함께 경계해야 합니다.',
    '정재': '정재는 거리, 상황, 시간 같은 현실 조건을 정리하라는 신호입니다.',
    '편재': '편재는 상대의 마음과 상황이 아직 흔들리는 변동성입니다.',
    '비견': '비견은 두 사람이 같은 무게로 회복을 원해야 열린다는 기준입니다.',
    '겁재': '겁재는 경쟁자, 자존심, 주변 방해가 재회 흐름에 끼어드는 모양입니다.',
    '정인': '정인은 감정을 받아들이고 기다릴 수 있는 회복의 품입니다.',
    '편인': '편인은 아직 풀리지 않은 집착과 상처가 안쪽에 남은 결입니다.'
  },
  career: {
    '정관': '정관은 조직 내 신뢰, 평판, 승진 가능성을 다지는 책임의 결입니다.',
    '편관': '편관은 압박, 도전, 경쟁 속에서 실력을 시험하는 흐름입니다.',
    '식신': '식신은 맡은 일을 결과물로 보여주는 실력 발휘의 자리입니다.',
    '상관': '상관은 혁신과 반발이 함께 올라오는 업무 표현입니다.',
    '정재': '정재는 안정 수익과 꾸준한 역할을 지키는 현실 감각입니다.',
    '편재': '편재는 사업, 외부 제안, 새 기회가 움직이는 흐름입니다.',
    '비견': '비견은 동료와 협업하되 내 몫을 분명히 세우는 힘입니다.',
    '겁재': '겁재는 경쟁자와 성과 비교가 커지는 구간입니다.',
    '정인': '정인은 학습, 지원, 멘토링이 커리어를 받치는 별입니다.',
    '편인': '편인은 비정규성, 불안정한 업무, 혼자 파고드는 과제입니다.'
  },
  money: {
    '정관': '정관은 계획과 규율로 재물의 흐름을 붙잡는 기준입니다.',
    '편관': '편관은 충동, 손실, 리스크가 금전 판단을 압박하는 신호입니다.',
    '식신': '식신은 생산과 창출을 통해 돈의 씨앗을 만드는 힘입니다.',
    '상관': '상관은 과소비와 무리한 투자 욕구를 키울 수 있습니다.',
    '정재': '정재는 안정 수입과 관리, 반복 지출 점검의 자리입니다.',
    '편재': '편재는 투자, 사업, 변동성 있는 기회로 움직입니다.',
    '비견': '비견은 협업 수익과 공동 목표에서 돈길을 엽니다.',
    '겁재': '겁재는 금전 갈등, 빼앗김, 비교 소비를 경계하게 합니다.',
    '정인': '정인은 절약, 지원, 보호 자금처럼 재물을 지키는 힘입니다.',
    '편인': '편인은 불규칙 수입과 숨어 있는 비용을 살피라는 신호입니다.'
  },
  health: {
    '정관': '정관은 규칙적 관리와 생활 리듬을 회복시키는 힘입니다.',
    '편관': '편관은 급성 스트레스와 갑작스러운 증상에 주의를 세웁니다.',
    '식신': '식신은 활력, 면역, 소화 리듬이 살아나는 흐름입니다.',
    '상관': '상관은 과로, 긴장, 말 못 한 스트레스가 몸에 쌓이는 결입니다.',
    '정재': '정재는 체중, 대사, 식사 균형을 현실적으로 챙기게 합니다.',
    '편재': '편재는 불규칙한 수면과 생활 패턴이 몸을 흔드는 신호입니다.',
    '비견': '비견은 기본 체력을 유지하고 회복 루틴을 지키는 힘입니다.',
    '겁재': '겁재는 무리한 운동, 충동적 생활, 과한 경쟁을 경계하게 합니다.',
    '정인': '정인은 휴식, 회복, 보호가 필요한 몸의 요청입니다.',
    '편인': '편인은 만성 피로, 우울감, 예민한 신경을 살피라는 결입니다.'
  },
  exam: {
    '정관': '정관은 안정적 실력과 합격 가능성을 차분히 쌓는 힘입니다.',
    '편관': '편관은 경쟁 강도와 압박이 시험 흐름을 조이는 구간입니다.',
    '식신': '식신은 준비한 실력을 시험장에서 꺼내는 집중력입니다.',
    '상관': '상관은 실수, 긴장, 말리는 사고 흐름을 조심하게 합니다.',
    '정재': '정재는 꾸준한 노력과 반복 학습이 점수로 굳어지는 자리입니다.',
    '편재': '편재는 시험 운의 변동성과 예상 밖 문제를 알립니다.',
    '비견': '비견은 동기, 경쟁자, 같은 목표를 향한 의지를 비춥니다.',
    '겁재': '겁재는 방해 요소와 비교 불안이 집중력을 빼앗는 신호입니다.',
    '정인': '정인은 학습, 자료, 조력자가 합격운을 받치는 흐름입니다.',
    '편인': '편인은 집중력 분산과 엉뚱한 해석을 경계하게 합니다.'
  },
  people: {
    '정관': '정관은 신뢰 관계와 약속의 무게를 다시 세웁니다.',
    '편관': '편관은 긴장, 지배, 압박이 관계 안에서 커지는 결입니다.',
    '식신': '식신은 배려와 표현이 화해의 문을 여는 방식입니다.',
    '상관': '상관은 솔직함이 필요하지만 충돌로 번지기 쉬운 말의 결입니다.',
    '정재': '정재는 안정적이고 오래 가는 관계의 현실 감각입니다.',
    '편재': '편재는 새 인연과 넓어지는 관계망의 변동성입니다.',
    '비견': '비견은 동등한 우정과 같은 눈높이의 교류입니다.',
    '겁재': '겁재는 갈등, 경쟁, 비교심이 관계를 흔드는 신호입니다.',
    '정인': '정인은 지지와 포용으로 관계를 감싸는 힘입니다.',
    '편인': '편인은 오해, 거리감, 혼자 해석한 감정이 쌓이는 결입니다.'
  }
};

var MYEONGRI_CATEGORY_FRAMES = {
  daily: {
    label: _sajuQuantumText("sq_1493_prop_label"),
    theme: '오늘 하루의 흐름과 주의할 변수',
    question: '오늘 하루에서 먼저 살펴야 할 변수는 무엇인가',
    focus: '오늘 하루의 기분과 일정, 그리고 한 번의 선택이 어디로 기우는지를 봅니다.',
    risk: '하루 전체를 단정하면 작은 신호를 놓치기 쉽습니다.',
    action: '오늘 일정에서 미룬 항목 하나를 20분 안에 끝내세요.',
    past: '지나온 리듬이 오늘의 컨디션에 남긴 흔적',
    present: '지금 가장 크게 흔들리는 하루의 중심 변수',
    next: '오늘 안에 선택을 좁힐 행동 기준',
    choices: ['오늘 오전이나 오후 일정 중 미룬 일 하나를 20분만 처리하세요.', '오늘 만나는 사람에게 답장 한 건을 짧게 정리해 보내세요.', '잠들기 전까지 새 약속을 늘리지 말고 가장 중요한 선택 하나만 남기세요.'],
    oneLine: function(cardName) { return cardName + '처럼 오늘을 한 칸 낮추세요.'; }
  },
  love: {
    label: _sajuQuantumText("sq_1506_prop_label"),
    theme: '감정의 흐름과 관계의 온도',
    question: '마음을 확인하기 전에 어떤 속도로 다가가야 하는가',
    focus: '두 사람 사이의 거리와 감정의 온도, 상대가 지금 어떤 마음인지를 봅니다.',
    risk: '확답을 빨리 요구하면 마음보다 방어가 먼저 올라올 수 있습니다.',
    action: '보내고 싶은 말을 감정 한 문장과 부탁 한 문장으로 나눠 적으세요.',
    past: '지나온 감정 패턴이 지금의 끌림에 남긴 흔적',
    present: '현재 관계의 온도와 표현의 속도',
    next: '다음으로 다가갈 때 지켜야 할 감정 기준',
    choices: ['연락 전에 표현하고 싶은 감정 한 문장과 기대 한 가지를 분리해 적으세요.', '오늘은 답을 요구하지 말고 상대가 부담 없이 답할 질문 하나만 남기세요.', '다음 만남이나 대화에서 지킬 속도와 경계 하나를 먼저 정하세요.'],
    oneLine: function(cardName) { return cardName + '의 속도로 마음을 전하세요.'; }
  },
  reunion: {
    label: _sajuQuantumText("sq_1519_prop_label"),
    theme: '다시 연결될 조건과 마음의 온도',
    question: '연락보다 먼저 회복되어야 할 기준은 무엇인가',
    focus: '상대의 마음이 지금 어디에 있는지, 그리고 당신 안에 남은 미련이 어떤 모양인지를 봅니다.',
    risk: '그리움을 진심으로만 믿으면 같은 상처가 반복될 수 있습니다.',
    action: '오늘 연락하기 전에 과거에 반복된 반응 세 가지를 적어보세요.',
    past: '과거 관계에서 아직 풀리지 않은 반복 패턴',
    present: '상대의 마음 온도와 내 안의 미련이 만나는 지점',
    next: '다시 닿기 전에 먼저 정리해야 할 기준',
    choices: ['오늘 연락하기 전에 과거에 같은 상황에서 내가 보인 반응 세 가지를 적어보세요.', '상대의 답을 기다리기보다 내가 사과하거나 인정할 한 문장을 먼저 고르세요.', '다시 시작해도 반복하지 않을 행동 두 가지를 짧게 적어두세요.'],
    oneLine: function(cardName) { return cardName + '의 문은 천천히 여세요.'; }
  },
  career: {
    label: _sajuQuantumText("sq_1532_prop_label"),
    theme: '성과, 관계, 커리어 선택 기준',
    question: '지금 성과로 남겨야 할 일은 무엇인가',
    focus: '지금 맡은 업무와 조직 안에서의 역할, 성과가 어디서 갈리는지를 봅니다.',
    risk: '성과 기준이 흐리면 바쁜 움직임만 남을 수 있습니다.',
    action: '오늘 오후 현재 맡은 업무 중 끝내지 못한 항목 하나를 마무리하세요.',
    past: '지금의 업무 평판을 만든 이전 선택',
    present: '현재 성과와 대인 관계에서 가장 중요한 압력',
    next: '이직, 승진, 역할 선택에 적용할 기준',
    choices: ['오늘 오후 현재 맡은 업무 중 완료하지 못한 항목 하나를 끝내는 데 집중하세요.', '상사나 동료에게 확인할 업무 기준 하나를 문장으로 정리하세요.', '다음 선택 전에 유지할 역할과 내려놓을 역할을 한 줄씩 나누세요.'],
    oneLine: function(cardName) { return cardName + '처럼 성과를 남기세요.'; }
  },
  money: {
    label: _sajuQuantumText("sq_1545_prop_label"),
    theme: '수입, 지출, 투자와 사업 타이밍',
    question: '지금 돈을 늘릴 때인가, 지킬 때인가',
    focus: '들어오는 수입과 나가는 지출, 그리고 지금이 기회인지 손실인지를 봅니다.',
    risk: '기대감만 따라가면 지출과 손실의 틈이 커질 수 있습니다.',
    action: '이번 주 지출 내역을 열고 반복 지출 하나를 정리하세요.',
    past: '최근 돈의 흐름을 만든 소비와 선택',
    present: '지금 수입과 지출에서 가장 민감한 변수',
    next: '투자, 구매, 사업 판단에 적용할 금전 기준',
    choices: ['이번 주 지출 내역을 열어보고 반복 지출 항목 하나를 정리하세요.', '새 결제나 투자는 오늘 하루 보류하고 회수 시점을 숫자로 적어보세요.', '다음 금전 선택 전에 필요, 욕망, 체면을 세 칸으로 나눠 적으세요.'],
    oneLine: function(cardName) { return cardName + '의 금전문은 기준으로 여세요.'; }
  },
  health: {
    label: _sajuQuantumText("sq_1558_prop_label"),
    theme: '몸과 마음의 에너지와 회복 방향',
    question: '지금 몸과 마음이 요구하는 회복 방식은 무엇인가',
    focus: '몸이 먼저 신호를 보내는 자리와 지금 필요한 휴식, 회복의 리듬을 봅니다.',
    risk: '버티는 힘을 회복으로 착각하면 피로가 더 깊어질 수 있습니다.',
    action: '오늘 밤 수면 시간을 먼저 정하고, 늦은 자극 하나를 줄이세요.',
    past: '최근 누적된 피로와 생활 습관의 흔적',
    present: '현재 몸과 마음이 가장 크게 요청하는 돌봄',
    next: '회복을 위해 오늘부터 줄이거나 지킬 습관',
    choices: ['오늘 밤 잠드는 시간을 먼저 정하고 늦은 화면 노출을 줄이세요.', '몸에서 가장 긴장된 부위를 하나 고르고 10분만 풀어주세요.', '이번 주 무리한 약속 하나를 줄이고 식사 시간을 고정하세요.'],
    oneLine: function(cardName) { return cardName + '의 리듬으로 몸을 쉬게 하세요.'; }
  },
  exam: {
    label: _sajuQuantumText("sq_1571_prop_label"),
    theme: '준비도, 시험 흐름, 결과 가능성',
    question: '지금 점수로 이어질 준비는 무엇인가',
    focus: '지금의 집중과 공부 리듬, 실수가 나오는 자리와 합격까지 남은 준비를 봅니다.',
    risk: '불안이 커지면 아는 문제에서도 실수가 날 수 있습니다.',
    action: '오늘 틀린 문제 세 개만 다시 풀고 실수 이유를 한 줄씩 적으세요.',
    past: '지금 준비도를 만든 학습 습관',
    present: '현재 시험운에서 가장 중요한 집중 변수',
    next: '합격 가능성을 높이기 위해 바로 고칠 행동',
    choices: ['오늘 틀린 문제 세 개만 다시 풀고 실수 이유를 한 줄씩 적으세요.', '공부 시간을 늘리기보다 다음 40분에 볼 범위 하나만 정하세요.', '시험 전까지 버릴 자료와 반복할 자료를 따로 묶어두세요.'],
    oneLine: function(cardName) { return cardName + '처럼 실수를 줄이세요.'; }
  },
  people: {
    label: _sajuQuantumText("sq_1584_prop_label"),
    theme: '갈등, 화해, 새로운 인연의 흐름',
    question: '지금 관계에서 어떤 말과 거리를 선택해야 하는가',
    focus: '사람 사이의 거리와 신뢰, 갈등이 어디서 자라고 있는지를 봅니다.',
    risk: '좋은 사람으로 남으려다 내 기준이 흐려질 수 있습니다.',
    action: '오늘 불편했던 대화 하나를 사실과 감정으로 나눠 적으세요.',
    past: '관계 안에서 반복되어 온 거리와 말의 패턴',
    present: '현재 갈등이나 화해를 좌우하는 핵심 태도',
    next: '새 인연과 기존 관계를 대할 대화 기준',
    choices: ['오늘 불편했던 대화 하나를 사실과 감정으로 나눠 적으세요.', '상대에게 바로 반응하기 전에 내가 원하는 거리 한 가지를 먼저 정하세요.', '다음 대화에서는 설명을 늘리기보다 요청 한 문장만 분명히 남기세요.'],
    oneLine: function(cardName) { return cardName + '의 거리로 말하세요.'; }
  }
};

// 카드의 핵심 축(TAROT_CARD_DEEP_PROFILE.core)을 질문 영역의 언어로 옮긴다.
// 같은 「소유·보존·안정」 축이라도 재회운에서는 미련으로, 재물운에서는 자산 보존으로 나타난다.
var MYEONGRI_TOPIC_CORE_PROJECTION = {
  daily: '오늘 하루의 일정, 기분, 결정 방식으로 나타납니다.',
  love: '애정에서 상대와의 거리, 표현의 속도, 관계에 거는 기대로 나타납니다.',
  reunion: '재회에서 상대가 아직 무엇에 묶여 있는지와 다시 닿기 위한 조건으로 나타납니다.',
  career: '직장에서 맡은 역할, 성과의 기준, 조직 안의 위치로 나타납니다.',
  money: '금전에서 수입과 지출의 구조, 지킬 돈과 움직일 돈의 경계로 나타납니다.',
  health: '건강에서 생활 리듬, 쌓인 긴장, 회복에 필요한 여백으로 나타납니다.',
  exam: '시험에서 준비의 밀도, 집중의 지속력, 실수가 나오는 지점으로 나타납니다.',
  people: '대인관계에서 신뢰의 두께, 말의 거리, 갈등이 생기는 지점으로 나타납니다.'
};

// 카드 × 질문 영역 × 정/역 전용 리딩.
// 🔴 이 표가 없으면 어떤 카드를 뽑아도 같은 분야 문장이 나온다(카테고리 프레임만 남기 때문).
// 각 칸은 [장면, 조언] 두 문장이다 — 장면은 그 카드가 그 분야에서 만드는 구체적인 그림
// (건강은 신체 부위, 재물은 그 카드 고유의 재물 상징, 애정은 감정의 온도), 조언은 그래서 지금 할 일.
// 🔴 문장마다 그 주제의 앵커 어휘를 넣는다 — scripts/verify-tarot-topic-lock.mjs 의
// detectTopicDrift 가 앵커 없는 문장에서 타 분야 어휘를 잡아낸다(lib/tarot/topic-lock.mjs).
var MYEONGRI_CARD_TOPIC_LINES = {
  '바보': {
    daily: { up: ['오늘은 정해진 것이 적어 오히려 가벼운 하루입니다. 낯선 길로 한 칸 돌아가도 리듬이 흐트러지지 않습니다.', '오늘 일정 중 하나만 평소와 다른 순서로 처리해 보세요.'], rev: ['준비 없이 나선 하루라 작은 실수가 잦고 기분이 들쭉날쭉합니다.', '오늘은 새 약속을 늘리지 말고 이미 시작한 일부터 마감하세요.'] },
    love: { up: ['아직 이름이 붙지 않은 설렘입니다. 상대와의 거리가 정해지지 않아 마음이 가볍고 대화가 편안합니다.', '무엇이 될지 규정하지 말고 다음 만남 한 번만 가볍게 만드세요.'], rev: ['마음이 앞서 달려가 상대가 준비되기 전에 거리를 좁히려 합니다. 가벼움이 무책임으로 보일 수 있습니다.', '오늘은 확답을 구하지 말고 상대의 속도에 마음을 맞추세요.'] },
    reunion: { up: ['상대는 과거의 무게를 내려놓고 백지에서 다시 보려 합니다. 연락이 온다면 예고 없이 툭 옵니다.', '과거 이야기를 꺼내지 말고 지금의 안부 한 줄만 남기세요.'], rev: ['미련보다 즉흥이 앞서 연락했다가 곧 후회하는 흐름입니다. 상대의 마음은 아직 자리를 잡지 못했습니다.', '연락을 보내기 전에 하루만 미루고 그 문장을 다시 읽어보세요.'] },
    career: { up: ['경험 없는 자리에 던져지지만 그 백지가 강점이 되는 시기입니다. 새 업무 제안이 가볍게 들어옵니다.', '모르는 것을 감추지 말고 오늘 질문 세 개를 정리해 물으세요.'], rev: ['준비 없이 일을 벌여 마무리가 흩어집니다. 조직에서 가벼운 사람으로 보일 위험이 있습니다.', '새 일을 맡기 전에 지금 맡은 업무의 완료 기준부터 적으세요.'] },
    money: { up: ['보따리 하나만 메고 길을 나서는 카드라, 크게 잃을 것도 크게 쥔 것도 없는 자유로운 국면입니다. 작은 시도가 새 돈길을 엽니다.', '잃어도 생활이 흔들리지 않는 금액만 시험 삼아 움직이세요.'], rev: ['벼랑 끝을 보지 않고 내딛는 발이라 충동적인 지출과 검증 없는 계약이 손실을 만듭니다.', '오늘 결제하려던 것 하나를 내일로 미루고 조건부터 다시 읽으세요.'] },
    health: { up: ['가볍게 걷는 카드입니다. 발목과 무릎, 균형 감각이 살아나 몸을 움직일수록 에너지가 돕니다.', '무리한 운동 대신 20분 산책으로 몸의 리듬을 깨우세요.'], rev: ['발밑을 보지 않는 걸음이라 발목 접질림, 헛디딤, 가벼운 타박 같은 부주의가 겹칩니다. 수면 시간도 들쭉날쭉합니다.', '이동 중에는 화면을 보지 말고, 잠드는 시각을 하나로 고정해 피로를 끊으세요.'] },
    exam: { up: ['아직 안 배운 범위가 많아도 두려움이 없는 상태라 새 과목의 진입이 빠릅니다.', '오늘은 어려운 단원 하나를 처음부터 가볍게 훑어만 두세요.'], rev: ['준비 없이 시험장에 앉는 그림입니다. 아는 문제에서도 조건을 빠뜨리는 실수가 납니다.', '새 문제집을 펴지 말고 틀린 문제의 실수 유형부터 세 줄로 적으세요.'] },
    people: { up: ['경계 없이 사람을 만나 새 관계가 쉽게 열립니다. 상대도 당신 앞에서 편해집니다.', '오래 미룬 사람에게 오늘 짧은 안부 한 줄을 먼저 보내세요.'], rev: ['가벼운 말이 상대에게는 성의 없음으로 닿아 신뢰에 금이 갑니다.', '새 약속을 잡기보다 이미 어긴 약속 하나를 먼저 정리해 사과하세요.'] }
  },
  '마법사': {
    daily: { up: ['필요한 도구가 이미 탁자 위에 다 놓인 하루입니다. 오늘은 없는 조건을 기다릴 이유가 없습니다.', '오늘 안에 끝낼 수 있는 일 하나를 골라 지금 손대세요.'], rev: ['말만 앞서고 손이 따라가지 않아 하루가 분주하기만 합니다. 컨디션도 말수에 비해 가라앉습니다.', '오늘은 선언을 줄이고 20분짜리 실행 한 건으로 하루를 증명하세요.'] },
    love: { up: ['상대의 마음을 움직이는 말과 타이밍을 쥔 자리입니다. 표현하는 만큼 관계의 온도가 즉시 올라갑니다.', '망설이던 한 문장을 오늘 상대에게 그대로 전하세요.'], rev: ['말이 화려한 만큼 진심이 얇아 보입니다. 상대는 당신의 감정보다 기술을 먼저 느낍니다.', '설득하려 하지 말고 오늘은 상대의 말을 끊지 않고 끝까지 들으세요.'] },
    reunion: { up: ['다시 연결할 방법을 실제로 쥐고 있습니다. 먼저 움직이는 쪽이 흐름을 잡는 국면입니다.', '길게 쓰지 말고 상대가 답하기 쉬운 한 문장만 보내세요.'], rev: ['연출된 우연과 계산된 연락이 상대에게 읽힙니다. 재회의 문이 기교 때문에 닫힙니다.', '전략을 짜기 전에 다시 만나고 싶은 진짜 이유 한 줄을 스스로에게 적으세요.'] },
    career: { up: ['가진 기술과 인맥을 한 지점에 모으면 성과가 눈에 보이게 나오는 구간입니다.', '오늘 맡은 일 중 성과로 보여줄 수 있는 항목 하나를 끝까지 마무리하세요.'], rev: ['보고는 그럴듯한데 실물이 없어 신뢰가 깎입니다. 업무에서 과장이 드러날 수 있습니다.', '진행률을 부풀리지 말고 지금 상태를 있는 그대로 공유하세요.'] },
    money: { up: ['재료를 돈으로 바꾸는 손의 카드입니다. 이미 가진 기술이나 물건이 수입원이 되는 시기입니다.', '새 투자를 찾기 전에 이미 가진 것으로 돈이 될 항목 하나를 적어보세요.'], rev: ['눈속임과 과장 광고의 자리입니다. 좋아 보이는 제안일수록 계약서의 빈칸에서 손실이 납니다.', '오늘 들어온 제안은 숫자와 조건을 문서로 받기 전까지 결정하지 마세요.'] },
    health: { up: ['손과 팔, 신경 전달이 또렷한 상태입니다. 몸이 명령에 바로 반응해 회복 루틴을 새로 세우기 좋습니다.', '오늘부터 지킬 습관 하나를 정하고 손에 잡히는 곳에 적어두세요.'], rev: ['손목과 어깨, 눈의 피로가 먼저 옵니다. 화면을 오래 다루는 자세가 목과 손끝의 긴장으로 쌓입니다.', '한 시간마다 손목과 목을 풀고, 자기 전 화면 사용을 30분 줄이세요.'] },
    exam: { up: ['풀이 도구가 손에 익어 아는 것을 답안으로 옮기는 힘이 좋습니다. 응용 문제에서 특히 강합니다.', '새 개념보다 이미 아는 유형의 풀이 속도를 오늘 재보세요.'], rev: ['요령만 늘고 기본기가 비어 시험장에서 계산 실수가 납니다.', '기술을 늘리지 말고 오늘은 기본 공식 하나를 손으로 다시 유도해 보세요.'] },
    people: { up: ['말로 사람을 잇는 자리입니다. 당신이 소개와 중재를 맡으면 관계가 매끄럽게 풀립니다.', '서로 필요한 두 사람을 오늘 연결해 주세요.'], rev: ['말을 옮기다 신뢰를 잃습니다. 중간에서 각자에게 다른 말을 하고 있지 않은지 봐야 합니다.', '전달하려던 말을 오늘 하루만 멈추고, 당사자에게 직접 말하게 두세요.'] }
  },
  '여사제': {
    daily: { up: ['말하지 않아도 아는 것이 많은 하루입니다. 서두르지 않으면 오늘의 판단이 정확합니다.', '결정하기 전에 10초 멈추고 첫 직감을 메모하세요.'], rev: ['속을 감춘 채 하루를 보내 기분이 무겁고 답답합니다. 침묵이 오해를 만듭니다.', '오늘 안에 말하지 못한 것 하나만 짧게 꺼내세요.'] },
    love: { up: ['말보다 눈빛과 침묵이 더 많은 것을 전하는 관계입니다. 감정이 깊게 고여 있으나 표면은 조용합니다.', '설명을 늘리지 말고 상대가 스스로 말할 여백을 하루만 주세요.'], rev: ['속마음을 감추다 상대가 벽을 느낍니다. 혼자 해석한 감정이 실제 관계보다 커져 있습니다.', '짐작한 것을 사실인 양 두지 말고 상대에게 한 가지만 직접 물으세요.'] },
    reunion: { up: ['상대의 마음은 겉으로 드러나지 않은 채 안쪽에 남아 있습니다. 아직 말할 준비가 되지 않았을 뿐입니다.', '재촉하는 연락 대신 상대가 먼저 열 수 있는 조용한 여지를 남기세요.'], rev: ['상대가 무엇을 감추는지 모른 채 혼자 해석이 깊어집니다. 미련이 사실을 밀어냅니다.', '상상으로 대화를 이어가지 말고, 확인된 사실만 종이에 세 줄로 적으세요.'] },
    career: { up: ['드러나지 않은 정보와 사람의 속뜻을 읽는 힘이 업무를 살립니다. 조용히 준비한 것이 곧 쓰입니다.', '회의에서 말수를 늘리기보다 아직 아무도 정리하지 않은 자료 하나를 만들어 두세요.'], rev: ['알면서 말하지 않아 조직 안에서 오해가 쌓입니다. 정보가 당신 선에서 막힙니다.', '보고를 미루지 말고 지금 아는 것을 한 페이지로 공유하세요.'] },
    money: { up: ['베일 뒤의 두루마리처럼 아직 공개되지 않은 조건이 있는 카드입니다. 서두르지 않으면 숨은 이득이 드러납니다.', '결정을 하루 늦추더라도 계약서의 각주와 부대 조건을 끝까지 읽으세요.'], rev: ['보이지 않는 비용과 감춰진 조항이 손실을 만듭니다. 감으로만 판단하면 놓칩니다.', '이번 달 지출에서 정체를 모르는 항목 하나를 오늘 확인하세요.'] },
    health: { up: ['달의 카드라 몸의 수분 대사와 호르몬 리듬이 중심입니다. 조용한 휴식이 회복 속도를 크게 올립니다.', '오늘은 자극적인 일정을 줄이고 물을 충분히 마시며 일찍 잠자리에 드세요.'], rev: ['말하지 못한 긴장이 아랫배와 골반, 생리 리듬으로 내려앉습니다. 몸이 보내는 신호를 미루고 있습니다.', '참아온 증상 하나를 미루지 말고 이번 주 안에 검진 일정을 잡으세요.'] },
    exam: { up: ['조용히 쌓아둔 것이 시험장에서 떠오릅니다. 직관적인 선택지 판단이 잘 맞는 구간입니다.', '새 자료를 늘리지 말고 이미 본 노트를 눈으로 한 번 훑으세요.'], rev: ['혼자 파고들다 방향이 어긋납니다. 안다고 믿는 부분에서 점수가 빠집니다.', '오늘은 아는 척한 단원 하나를 골라 백지에 설명해 보세요.'] },
    people: { up: ['말을 아끼는 태도가 신뢰를 만듭니다. 사람들이 당신에게 비밀을 맡깁니다.', '들은 이야기를 옮기지 말고 그 사람에게만 답을 돌려주세요.'], rev: ['비밀과 거리 두기가 길어져 사람들이 당신을 읽지 못합니다. 갈등이 침묵 속에서 자랍니다.', '오해가 생긴 상대에게 오늘 한 문장으로 상황을 설명하세요.'] }
  },
  '여황제': {
    daily: { up: ['밀밭이 익는 카드라 오늘 하루가 넉넉하고 감각이 열립니다. 먹고 쉬는 것이 컨디션을 크게 올립니다.', '오늘 한 끼는 서두르지 말고 제대로 차려 드세요.'], rev: ['과하게 챙기다 하루가 무거워집니다. 남을 돌보느라 내 리듬이 밀립니다.', '오늘 다른 사람의 일 하나를 돌려주고 그 시간을 자신에게 쓰세요.'] },
    love: { up: ['품이 넓은 애정입니다. 상대가 당신 곁에서 편안해지고, 감정의 온도가 따뜻하게 유지됩니다.', '거창한 이벤트 대신 상대를 편하게 하는 작은 돌봄 하나를 오늘 하세요.'], rev: ['돌봄이 과해 상대의 몫까지 대신하며 관계의 경계가 흐려집니다. 헌신이 부담으로 닿습니다.', '이번에는 대신 해주지 말고 상대가 스스로 하도록 기다려 주세요.'] },
    reunion: { up: ['상대는 당신 곁에서 느꼈던 편안함을 기억합니다. 재회가 열린다면 감정보다 돌봄의 기억이 문을 엽니다.', '무거운 이야기 대신 상대의 안부와 건강을 묻는 연락 한 줄을 남기세요.'], rev: ['상대를 감싸주려는 마음이 집착으로 비칩니다. 상대는 다시 돌봄에 갇힐까 봐 물러섭니다.', '상대의 일상에 개입하는 연락을 이번 주에는 한 번도 하지 마세요.'] },
    career: { up: ['키워온 일이 결실로 익습니다. 후배와 팀을 돌보는 역할에서 성과와 평판이 함께 옵니다.', '오늘은 혼자 처리하지 말고 팀원 한 명에게 일을 나눠 맡기세요.'], rev: ['다 떠안다가 정작 내 성과가 흐려집니다. 조직에서 좋은 사람으로만 소비될 수 있습니다.', '이번 주에 넘겨받은 일 하나를 원래 담당자에게 돌려주세요.'] },
    money: { up: ['익은 밀밭이 곧 수확이 되는 카드입니다. 오래 키운 일에서 안정적인 수입이 들어오는 시기입니다.', '들어온 돈의 일부를 쓰기 전에 먼저 떼어 따로 두세요.'], rev: ['풍요의 감각이 과소비로 흐릅니다. 선물, 외식, 남을 위한 지출에서 돈이 샙니다.', '이번 주 남을 위해 쓴 지출을 모아보고 상한선을 정하세요.'] },
    health: { up: ['소화기와 피부, 여성 호르몬의 흐름이 좋은 상태입니다. 잘 먹고 잘 자면 회복이 빠릅니다.', '오늘은 식사 시간을 일정하게 지키고 따뜻한 음식으로 속을 채우세요.'], rev: ['과식과 단 음식이 위장과 체중, 부종으로 돌아옵니다. 유방과 자궁 쪽 정기 검진을 미루고 있지 않은지 봐야 합니다.', '야식 하나를 줄이고, 미룬 정기 검진 일정을 이번 달 안에 잡으세요.'] },
    exam: { up: ['쌓아온 학습이 무르익어 자연스럽게 떠오릅니다. 무리하지 않아도 준비가 몸에 배어 있습니다.', '새 범위를 늘리지 말고 이미 정리한 노트를 소리 내어 한 번 읽으세요.'], rev: ['안락함이 길어져 공부의 긴장이 풀립니다. 시간은 흘렀는데 진도는 그대로입니다.', '오늘 공부 장소를 바꾸고 40분 타이머로 한 세트만 채우세요.'] },
    people: { up: ['사람을 품는 자리입니다. 당신이 챙긴 사람들이 관계망을 다시 넓혀 줍니다.', '오늘 힘들어 보이는 사람 한 명에게 먼저 안부를 물으세요.'], rev: ['챙김이 지나쳐 상대가 부담을 느끼고, 당신은 서운함이 쌓입니다.', '보답을 기대하지 않을 만큼만 돕고, 서운한 마음은 상대에게 말로 정리하세요.'] }
  },
  '황제': {
    daily: { up: ['규칙이 하루를 지켜주는 카드입니다. 정해진 순서대로 움직이면 오늘의 에너지가 새지 않습니다.', '오늘 일정을 시간 순으로 적고 그 순서를 바꾸지 마세요.'], rev: ['통제하려는 마음이 커져 예상 밖 변수마다 기분이 흔들립니다.', '오늘은 계획에서 벗어난 일 하나를 그대로 두고 넘기세요.'] },
    love: { up: ['책임지려는 마음이 관계를 안정시킵니다. 감정보다 약속을 지키는 태도가 상대에게 신뢰로 닿습니다.', '말로 다짐하기보다 상대와 한 약속 하나를 정확한 시각에 지키세요.'], rev: ['옳고 그름을 따지느라 관계의 온도가 내려갑니다. 상대는 존중이 아니라 지시를 받는다고 느낍니다.', '오늘은 조언을 접고 상대의 감정에 판단 없이 한 번만 동의해 주세요.'] },
    reunion: { up: ['상대는 흔들리지 않는 사람에게 다시 마음을 엽니다. 감정 호소보다 달라진 태도가 재회의 조건입니다.', '연락 빈도를 정해두고 그 선을 스스로 지키세요.'], rev: ['통제하려는 연락이 상대를 더 멀리 밀어냅니다. 과거의 압박이 그대로 반복되고 있습니다.', '상대의 답을 요구하는 문장을 지우고, 이번 주 연락을 한 번으로 줄이세요.'] },
    career: { up: ['구조를 세우는 자리입니다. 책임 범위가 분명해지고 조직 안의 위치가 단단해집니다.', '오늘 맡은 업무의 담당과 마감을 문서로 확정하세요.'], rev: ['권위가 경직으로 굳어 아래에서 말이 올라오지 않습니다. 성과가 보고서에만 남습니다.', '지시를 하나 줄이고 팀원의 반대 의견 하나를 그대로 받아 적으세요.'] },
    money: { up: ['바위 왕좌의 카드라 지키는 힘이 강합니다. 자산의 구조를 정비하면 안정적인 기반이 만들어집니다.', '고정 지출과 고정 수입을 한 장에 정리해 기준선을 세우세요.'], rev: ['원칙 없이 권위만 세우다 과도한 고정비에 묶입니다. 큰 지출을 혼자 결정하면 손실이 큽니다.', '이번 달 고정 지출 하나를 해지하거나 금액을 낮추세요.'] },
    health: { up: ['뼈와 척추, 어깨의 힘이 몸을 받쳐 줍니다. 규칙적인 생활이 곧 체력으로 쌓입니다.', '기상 시각을 하나로 고정하고 아침에 5분 스트레칭을 넣으세요.'], rev: ['다 짊어지느라 목과 어깨, 허리가 굳고 혈압이 올라갑니다. 이를 악무는 습관이 턱까지 긴장시킵니다.', '오늘 짐 하나를 내려놓고, 어깨와 목을 10분 풀어 긴장을 끊으세요.'] },
    exam: { up: ['계획표대로 밀고 나가는 힘이 좋습니다. 정해진 분량을 지키면 점수가 구조적으로 올라갑니다.', '오늘 공부할 분량을 시간 단위로 쪼개 표로 만드세요.'], rev: ['계획이 너무 빡빡해 하루만 어긋나도 전부 무너집니다. 자책이 집중을 갉아먹습니다.', '계획을 30퍼센트 줄이고 오늘 못 지킨 항목은 지우세요.'] },
    people: { up: ['기준이 분명해 사람들이 당신을 믿고 따릅니다. 갈등이 원칙 위에서 정리됩니다.', '모호한 부탁 하나에 오늘 분명한 선을 그으세요.'], rev: ['옳음을 앞세워 관계가 상하 구조로 굳습니다. 상대는 대화가 아니라 지시를 받습니다.', '오늘 대화에서는 결론을 먼저 말하지 말고 상대의 이유를 끝까지 들으세요.'] }
  },
  '교황': {
    daily: { up: ['검증된 방식이 하루를 지켜줍니다. 늘 하던 순서대로 가면 오늘은 어긋나는 것이 없습니다.', '새 방법을 시도하기보다 익숙한 절차로 오늘 일정을 처리하세요.'], rev: ['형식만 남은 일정이 하루를 무겁게 합니다. 의미 없는 자리에 기운이 빠집니다.', '오늘 일정 중 관성으로 나가던 것 하나를 정중히 미루세요.'] },
    love: { up: ['공식적으로 인정받는 관계의 자리입니다. 소개, 약속, 만남의 형식이 감정에 안정감을 더합니다.', '두 사람만의 규칙 하나를 오늘 말로 정해두세요.'], rev: ['남들의 기준에 관계를 맞추다 두 사람의 마음이 뒤로 밀립니다. 조건이 감정보다 앞섭니다.', '주변의 조언을 잠시 끊고 상대와 둘이서만 이야기하는 시간을 만드세요.'] },
    reunion: { up: ['상대는 다시 만나더라도 제대로 된 절차와 약속을 원합니다. 즉흥적인 연락보다 진지한 태도가 문을 엽니다.', '가벼운 안부 대신 사과와 제안이 담긴 정식 연락을 한 번만 하세요.'], rev: ['주변의 시선과 체면이 재회를 막습니다. 관계보다 남의 말이 결정을 끌고 갑니다.', '누가 뭐라 할지를 적지 말고, 내가 이 관계에서 원하는 것 한 줄을 적으세요.'] },
    career: { up: ['배움과 절차가 성과로 이어집니다. 선배나 멘토의 조언이 업무의 방향을 정확히 잡아줍니다.', '오늘 업무에서 막힌 지점을 정리해 경험 많은 사람에게 물으세요.'], rev: ['낡은 규정이 일을 묶습니다. 조직의 관성이 새 방식을 계속 밀어냅니다.', '전면 개편을 주장하지 말고 바꿀 수 있는 절차 하나만 근거와 함께 제안하세요.'] },
    money: { up: ['제도와 계약이 돈을 지켜주는 카드입니다. 정식 절차를 밟은 자산이 안정적으로 불어납니다.', '구두 약속으로 오간 돈이 있다면 오늘 문서로 정리하세요.'], rev: ['남들이 다 한다는 방식이 내 조건에 맞지 않아 손실이 납니다. 권위의 말이 검증을 대신하고 있습니다.', '추천받은 상품이라도 수수료와 해지 조건을 직접 확인하고 결정하세요.'] },
    health: { up: ['목과 인후, 갑상선의 흐름이 중심입니다. 정해진 처방과 관리 지침을 지키면 회복이 순조롭습니다.', '자가 판단으로 약을 끊지 말고 정해진 관리 지침 하나를 이번 주 내내 지키세요.'], rev: ['목이 자주 잠기고 어깨 위쪽이 굳습니다. 하고 싶은 말을 삼키는 습관이 인후와 턱의 긴장으로 남습니다.', '따뜻한 물을 자주 마시고, 목을 쓰는 일정을 하루 한 건 줄여 쉬게 하세요.'] },
    exam: { up: ['정통 교재와 기출이 그대로 점수가 됩니다. 강의와 커리큘럼을 따라가면 합격선이 잡힙니다.', '새 인강을 늘리지 말고 지금 듣는 강의의 복습부터 끝내세요.'], rev: ['남의 공부법을 따라 하다 내 리듬이 무너집니다. 자료만 늘고 정리가 없습니다.', '오늘 자료 하나를 버리고 기출 한 회차만 처음부터 끝까지 푸세요.'] },
    people: { up: ['신뢰가 두터운 자리입니다. 사람들이 당신의 판단을 기준으로 삼고 조언을 구합니다.', '조언을 청한 사람에게 오늘 한 가지만 분명히 답해 주세요.'], rev: ['가르치려는 말투가 상대를 밀어냅니다. 관계가 위아래로 굳어 대화가 끊깁니다.', '오늘은 조언을 접고 상대의 선택을 그대로 인정한다고 말하세요.'] }
  },
  '연인': {
    daily: { up: ['선택의 하루입니다. 무엇을 고르든 마음이 향하는 쪽이 오늘의 리듬을 살립니다.', '미뤄둔 결정 하나를 오늘 안에 끝내세요.'], rev: ['고르지 못한 채로 하루가 흘러 기분이 반쯤 붕 떠 있습니다.', '오늘은 둘 중 하나를 버리는 방식으로 결정을 좁히세요.'] },
    love: { up: ['서로를 마주 보는 카드입니다. 끌림이 아니라 가치가 맞아 감정이 편안하게 흐릅니다.', '상대와 함께 지키고 싶은 것 하나를 오늘 말로 확인하세요.'], rev: ['마음이 둘로 갈려 상대에게 온전히 닿지 않습니다. 미루는 선택이 관계를 소모시킵니다.', '두 마음 중 하나를 접겠다고 스스로에게 먼저 선언하세요.'] },
    reunion: { up: ['상대의 마음에도 아직 같은 방향이 남아 있습니다. 다시 만난다면 조건이 아니라 마음이 이유가 됩니다.', '변명 대신 다시 만나고 싶은 이유 한 문장을 그대로 전하세요.'], rev: ['상대는 다른 선택지와 저울질하고 있거나, 당신 쪽이 그렇습니다. 애매한 상태가 재회를 지연시킵니다.', '기다리게 두지 말고 당신이 원하는 관계의 형태를 먼저 밝히세요.'] },
    career: { up: ['함께 일할 사람과 방향이 맞아떨어집니다. 협업에서 성과가 크게 납니다.', '오늘 혼자 안고 있던 업무 하나를 함께 할 사람에게 제안하세요.'], rev: ['두 갈래 업무를 다 잡으려다 어느 쪽도 성과가 되지 않습니다. 조직 안의 줄서기도 흔들립니다.', '이번 주에 손을 뗄 업무 하나를 정해 상사에게 알리세요.'] },
    money: { up: ['두 사람이 함께 서는 카드라 공동의 돈이 열립니다. 같이 하는 계약이나 나눠 쓰는 지출이 이득이 됩니다.', '함께 쓰는 돈의 몫과 기준을 오늘 서로 확인하세요.'], rev: ['감정으로 하는 지출이 늘고, 돈 문제로 관계가 흔들립니다. 빌려주고 못 받는 흐름을 조심해야 합니다.', '오늘 감정 때문에 결제하려던 항목 하나를 취소하세요.'] },
    health: { up: ['심장과 폐, 순환이 중심입니다. 호흡이 깊어지고 마음이 편해지면 몸의 회복도 함께 빨라집니다.', '오늘 10분만 깊게 호흡하며 걷고, 마음이 편한 사람과 시간을 보내세요.'], rev: ['마음의 갈등이 가슴을 답답하게 하고 심장이 자주 두근거립니다. 결정을 미룰수록 수면이 얕아집니다.', '카페인을 줄이고, 미룬 결정 하나를 오늘 끝내 긴장을 내려놓으세요.'] },
    exam: { up: ['선택 과목과 전략이 나와 맞아떨어집니다. 함께 공부하는 상대가 있으면 집중이 배가 됩니다.', '오늘 공부할 범위를 둘 중 하나로 정하고 나머지는 접으세요.'], rev: ['무엇을 먼저 공부할지 고르지 못해 시간이 흩어집니다. 시험장에서 두 선택지 사이 실수가 납니다.', '고민되는 두 범위 중 배점이 큰 쪽 하나만 오늘 끝내세요.'] },
    people: { up: ['마음이 맞는 사람과 관계가 깊어집니다. 서로의 기준이 비슷해 대화가 편합니다.', '오늘 마음이 통한 사람에게 다음 만남을 먼저 제안하세요.'], rev: ['둘 사이에서 중립을 지키려다 양쪽 신뢰를 잃습니다. 편을 정하지 못한 채 관계가 소모됩니다.', '양쪽에 다른 말을 하지 말고, 못 하는 것은 못 한다고 오늘 밝히세요.'] }
  },
  '전차': {
    daily: { up: ['하나의 방향으로 밀어붙이는 하루입니다. 속도가 붙어 미뤄둔 일이 한 번에 정리됩니다.', '오늘은 목표 하나만 남기고 나머지 알림을 꺼두세요.'], rev: ['방향이 갈려 하루가 헛돕니다. 급하게 움직일수록 컨디션만 소모됩니다.', '출발하기 전에 오늘 가야 할 곳 하나를 먼저 정하세요.'] },
    love: { up: ['먼저 다가가는 힘이 관계를 움직입니다. 상대는 망설임 없는 태도에서 안정감을 느낍니다.', '기다리지 말고 다음 약속을 오늘 당신이 먼저 제안하세요.'], rev: ['밀어붙이는 속도가 상대의 마음보다 앞섭니다. 관계가 경주처럼 느껴져 상대가 지칩니다.', '오늘은 연락 횟수를 절반으로 줄이고 상대의 답을 기다리세요.'] },
    reunion: { up: ['정면으로 다가가야 열리는 흐름입니다. 돌려 말하지 않는 태도가 상대의 마음을 움직입니다.', '떠보는 연락 대신 만나고 싶다는 말을 분명히 전하세요.'], rev: ['조급함이 상대를 몰아붙여 대화가 닫힙니다. 반복된 연락이 미련으로만 보입니다.', '연락을 일주일 멈추고 그동안 상대에게 할 말을 한 문장으로 줄이세요.'] },
    career: { up: ['맡은 일을 끝까지 밀고 나가는 추진력이 성과로 남습니다. 경쟁 상황에서 우위에 섭니다.', '오늘 가장 큰 업무 하나에 오전 시간을 통째로 쓰세요.'], rev: ['방향 없이 속도만 올려 성과가 흩어집니다. 조직에서 독주로 비칠 수 있습니다.', '진행 방향을 상사와 한 번 맞추고 나서 다음 단계로 가세요.'] },
    money: { up: ['말고삐를 쥔 카드라 돈의 흐름을 직접 몰고 갑니다. 결단이 빠를수록 기회를 먼저 잡습니다.', '미뤄둔 금전 결정 하나를 오늘 숫자로 확정하세요.'], rev: ['속도만 올린 결정이 손실을 만듭니다. 확인하지 않은 계약과 급한 지출이 겹칩니다.', '오늘 서명하려던 것을 하루 미루고 조건 세 가지를 확인하세요.'] },
    health: { up: ['허리와 골반, 다리 근육에 힘이 실립니다. 몸을 쓰는 활동이 에너지를 오히려 채웁니다.', '오늘 30분만 몸을 확실히 움직이고, 그만큼 수면을 확보하세요.'], rev: ['무리한 운동과 과속이 허리와 무릎에 부담을 남깁니다. 근육 뭉침과 긴장성 두통이 함께 옵니다.', '강도를 낮추고 운동 전후 스트레칭으로 허리 긴장을 풀어주세요.'] },
    exam: { up: ['집중이 한 방향으로 모여 진도가 크게 나갑니다. 남은 기간을 밀어붙이기 좋은 구간입니다.', '오늘 40분 집중 세트를 세 번 채우세요.'], rev: ['속도만 내다 기본을 건너뛰어 실수가 쌓입니다. 조급함이 시험장에서 오답을 만듭니다.', '진도를 늘리지 말고 오늘은 틀린 문제만 다시 풀어 실수를 줄이세요.'] },
    people: { up: ['앞장서는 태도가 사람들을 움직입니다. 흩어진 관계를 당신이 한 방향으로 모읍니다.', '미뤄진 모임 하나를 오늘 당신이 먼저 잡으세요.'], rev: ['혼자 밀고 나가 주변이 따라오지 못합니다. 상대는 배려 없이 끌려간다고 느낍니다.', '결정을 통보하지 말고 오늘 한 사람에게 먼저 의견을 물으세요.'] }
  },
  '힘': {
    daily: { up: ['서두르지 않는 힘이 하루를 지킵니다. 부드럽게 다루면 어려운 일도 오늘 안에 풀립니다.', '오늘 화가 나는 순간에 한 번만 10초를 세고 반응하세요.'], rev: ['참기만 하다 기운이 바닥납니다. 하루 끝에 감정이 한꺼번에 올라옵니다.', '참은 것 하나를 오늘 안에 말이나 글로 꺼내 놓으세요.'] },
    love: { up: ['거친 감정도 부드럽게 감싸는 관계입니다. 상대의 날 선 부분을 다그치지 않을 때 마음이 열립니다.', '상대의 예민한 반응에 오늘은 설명 대신 기다림으로 답하세요.'], rev: ['참는 사랑이 길어져 안에서 원망이 자랍니다. 상대는 당신이 괜찮은 줄 압니다.', '서운했던 일 하나를 오늘 조용한 목소리로 상대에게 말하세요.'] },
    reunion: { up: ['상대의 마음이 완전히 닫힌 것은 아닙니다. 다그치지 않는 태도가 시간을 두고 문을 엽니다.', '답을 재촉하지 말고 상대가 편할 때 답할 수 있는 연락만 남기세요.'], rev: ['참다가 터진 감정이 대화를 망칩니다. 상대는 그 온도에 다시 물러섭니다.', '감정이 올라온 날에는 연락하지 말고 하루 지난 뒤에 다시 읽으세요.'] },
    career: { up: ['어려운 상대와 까다로운 업무를 부드럽게 다루는 힘이 성과가 됩니다. 조직에서 신뢰가 쌓입니다.', '까다로운 상대에게 오늘 먼저 한 번 더 설명해 주세요.'], rev: ['다 참고 떠안다가 번아웃이 옵니다. 업무량이 조용히 늘어 있습니다.', '지금 맡은 일 중 하나를 오늘 분명히 거절하거나 넘기세요.'] },
    money: { up: ['사자의 입을 부드럽게 다루듯 욕심을 조율하는 카드입니다. 서두르지 않는 관리가 돈을 지킵니다.', '오늘 사고 싶은 것 하나를 일주일 뒤로 미루고 그때 다시 판단하세요.'], rev: ['참다가 한 번에 지르는 소비 패턴이 반복됩니다. 억누른 만큼 지출이 커집니다.', '절제 대신 예산을 정하고, 이번 주 쓸 수 있는 금액을 미리 떼어두세요.'] },
    health: { up: ['위장과 명치, 턱의 긴장이 풀리는 흐름입니다. 소화가 돌아오면 체력이 함께 올라옵니다.', '식사 속도를 늦추고, 자기 전 턱과 어깨의 힘을 의식적으로 빼세요.'], rev: ['참는 습관이 위와 명치에 뭉침으로 남고, 이를 악물어 턱관절이 아픕니다. 피로가 만성으로 굳습니다.', '자극적인 음식을 줄이고, 낮에 한 번 턱을 벌려 긴장을 푸는 시간을 만드세요.'] },
    exam: { up: ['흔들리는 멘탈을 스스로 다독이는 힘이 좋습니다. 어려운 문제 앞에서도 손이 멈추지 않습니다.', '막히는 문제에 5분만 버티고 그 뒤에는 넘어가세요.'], rev: ['불안을 억누르다 집중이 툭 끊깁니다. 공부량은 채웠는데 머리에 남지 않습니다.', '오늘은 공부 시간을 줄이고 산책 뒤에 30분만 다시 앉으세요.'] },
    people: { up: ['감정이 격한 사람도 당신 앞에서는 누그러집니다. 갈등이 힘이 아니라 태도로 정리됩니다.', '언성이 높아진 상대에게 오늘은 목소리를 낮춰 답하세요.'], rev: ['계속 받아주다 무시당하는 자리로 밀립니다. 참은 만큼 서운함이 쌓입니다.', '오늘 한 가지 부탁에는 분명히 안 된다고 말하세요.'] }
  },
  '은둔자': {
    daily: { up: ['혼자 있는 시간이 하루의 판단을 정확하게 만듭니다. 조용한 곳에서 오늘의 답이 나옵니다.', '오늘 30분은 알림을 끄고 혼자 생각을 정리하세요.'], rev: ['혼자 있는 시간이 길어져 하루가 가라앉습니다. 사람도 일정도 다 미루고 있습니다.', '오늘 한 사람에게는 답장을 보내고, 밖으로 한 번 나가세요.'] },
    love: { up: ['한 발 물러서서 마음을 확인하는 시기입니다. 조용한 거리가 감정을 오히려 선명하게 합니다.', '상대에게 답하기 전에 내 마음이 원하는 것을 먼저 적어보세요.'], rev: ['혼자 삭이다 상대가 마음을 읽지 못합니다. 거리 두기가 무관심으로 전해집니다.', '오늘은 짧더라도 지금 마음 상태 한 줄을 상대에게 알리세요.'] },
    reunion: { up: ['상대도 지금은 혼자 정리하는 시간을 지나고 있습니다. 서두르지 않으면 스스로 답을 들고 옵니다.', '연락을 늘리지 말고 상대가 정리할 시간을 그대로 두세요.'], rev: ['고립이 길어져 관계가 그대로 잊혀집니다. 미련만 안에서 커집니다.', '기다림을 끝내고 안부 한 줄을 보내거나, 마음을 접겠다고 스스로 정하세요.'] },
    career: { up: ['혼자 파고드는 일에서 실력이 깊어집니다. 조용히 준비한 전문성이 곧 인정받습니다.', '오늘은 회의보다 혼자 몰입할 두 시간을 확보하세요.'], rev: ['혼자만 알고 공유하지 않아 업무가 고립됩니다. 조직에서 존재감이 옅어집니다.', '지금 하는 일의 진행 상황을 오늘 한 사람에게 설명하세요.'] },
    money: { up: ['등불 하나로 발밑만 보는 카드입니다. 크게 벌리기보다 지출을 줄이는 쪽에서 돈이 남습니다.', '이번 달 지출 내역을 혼자 조용히 처음부터 끝까지 확인하세요.'], rev: ['혼자 판단하다 정보가 부족해 손실이 납니다. 상담이나 비교 없이 결정하고 있습니다.', '큰 지출 전에 반드시 한 사람에게 조건을 설명하고 의견을 들으세요.'] },
    health: { up: ['눈과 무릎, 그리고 수면의 질이 중심입니다. 조용한 환경에서 쉬면 회복 속도가 확실히 붙습니다.', '오늘 밤은 일찍 불을 끄고, 눈을 쉬게 하는 시간을 만드세요.'], rev: ['어두운 곳에서 오래 지내 눈이 침침해지고 무릎과 관절이 뻣뻣합니다. 낮에 움직이지 않아 수면 리듬이 뒤로 밀립니다.', '햇빛 아래서 20분 걷고, 잠드는 시각을 한 시간 앞당기세요.'] },
    exam: { up: ['혼자 집중하는 힘이 최고조입니다. 조용한 자리에서 어려운 단원이 뚫립니다.', '오늘은 스터디를 쉬고 혼자 가장 약한 단원을 파고드세요.'], rev: ['혼자 붙잡고 있다 방향을 잃습니다. 물어보면 5분에 끝날 것을 며칠째 붙들고 있습니다.', '막힌 문제 하나를 오늘 다른 사람에게 물어 해결하세요.'] },
    people: { up: ['넓은 관계보다 소수의 깊은 관계가 힘이 됩니다. 조용한 신뢰가 자리를 잡습니다.', '오래 알고 지낸 한 사람에게만 오늘 진짜 이야기를 하세요.'], rev: ['연락을 끊고 지내다 관계가 자연히 멀어집니다. 사람들이 당신을 어렵게 느낍니다.', '밀린 연락 중 한 건만 오늘 짧게 답하세요.'] }
  },
  '운명의 수레바퀴': {
    daily: { up: ['흐름이 저절로 돌아가는 하루입니다. 예상 밖의 소식이 오늘의 리듬을 좋은 쪽으로 바꿉니다.', '계획에 없던 제안이 오면 오늘은 한 번 받아보세요.'], rev: ['같은 자리에서 하루가 반복됩니다. 바뀐 것 없이 기분만 소모됩니다.', '반복되는 일정 하나를 오늘 다른 시간대로 옮겨보세요.'] },
    love: { up: ['관계의 단계가 바뀌는 시기입니다. 우연 같은 계기로 상대와의 거리가 한 칸 좁아집니다.', '흐름이 왔을 때 미루지 말고 오늘 만남을 잡으세요.'], rev: ['같은 문제가 같은 방식으로 되돌아옵니다. 상대와의 감정이 제자리를 맴돕니다.', '이번에는 늘 하던 반응 대신 다른 한 마디로 답하세요.'] },
    reunion: { up: ['시기가 돌아오는 카드입니다. 인위적으로 만들지 않아도 다시 마주칠 계기가 생깁니다.', '억지로 접점을 만들지 말고 자연스러운 기회가 올 때 준비된 말을 하세요.'], rev: ['헤어짐의 원인이 그대로 남아 같은 이별이 반복될 수 있습니다. 상대도 그것을 기억합니다.', '재회를 계획하기 전에 반복된 패턴 하나를 무엇으로 바꿀지 적으세요.'] },
    career: { up: ['역할과 소속이 바뀌는 분기점입니다. 흐름을 타면 예상보다 좋은 자리로 옮겨갑니다.', '들어온 제안을 거절하기 전에 조건을 끝까지 들어보세요.'], rev: ['업무가 돌고 돌아 성과로 남지 않습니다. 조직의 변화가 내 계획을 흔듭니다.', '통제할 수 없는 변수는 접고, 오늘 내 손으로 끝낼 업무 하나에 집중하세요.'] },
    money: { up: ['바퀴가 위로 도는 국면입니다. 오래 묶여 있던 돈이 풀리거나 예상 밖의 기회가 들어옵니다.', '상승기에는 벌리고 하강기에는 지킨다는 기준을 오늘 숫자로 정해두세요.'], rev: ['들어온 만큼 나가는 흐름이 반복됩니다. 타이밍을 놓쳐 손실이 커집니다.', '이번 달 반복 지출을 모두 적고, 매달 새는 항목 하나를 끊으세요.'] },
    health: { up: ['순환과 혈행이 중심입니다. 몸의 리듬이 제 주기를 되찾아 컨디션의 기복이 줄어듭니다.', '기상과 식사 시각을 일정하게 맞춰 몸의 주기를 고정하세요.'], rev: ['같은 증상이 주기적으로 되돌아옵니다. 어지럼과 혈행 정체, 계절마다 반복되는 피로가 신호입니다.', '반복되는 증상의 날짜를 기록하고, 되풀이되는 생활 습관 하나를 이번 주에 바꾸세요.'] },
    exam: { up: ['시험 운의 흐름이 좋은 구간입니다. 준비한 범위에서 문제가 나오는 행운이 따릅니다.', '오늘은 새 범위보다 여러 번 본 단원을 한 번 더 정리하세요.'], rev: ['찍은 문제가 빗나가고 준비한 범위가 비껴갑니다. 운에 기댄 만큼 점수가 흔들립니다.', '출제 범위 전체에서 안 본 단원 하나를 골라 오늘 채우세요.'] },
    people: { up: ['인연이 새로 도는 시기입니다. 멀어졌던 사람과 다시 닿거나 새 사람이 들어옵니다.', '연락이 온 사람에게 오늘 미루지 말고 답하세요.'], rev: ['같은 사람과 같은 갈등이 반복됩니다. 관계의 위치가 바뀌지 않습니다.', '같은 말다툼이 시작되면 오늘은 반응을 멈추고 자리를 잠시 옮기세요.'] }
  },
  '정의': {
    daily: { up: ['저울이 바로 선 하루입니다. 사실대로 처리하면 오늘의 일이 깔끔하게 정리됩니다.', '미룬 서류나 확인 하나를 오늘 정확히 끝내세요.'], rev: ['한쪽으로 기운 하루라 억울함이 남습니다. 기준 없이 판단하면 기분만 상합니다.', '오늘은 감정으로 판단하지 말고 사실과 해석을 나눠 적으세요.'] },
    love: { up: ['주고받는 무게가 맞는 관계입니다. 서로의 몫이 분명해 감정이 왜곡되지 않습니다.', '서운했던 일 하나를 비난 없이 사실 그대로 상대에게 말하세요.'], rev: ['한쪽만 애쓰는 구조가 굳어 감정이 식습니다. 상대는 그 불균형을 인정하지 않습니다.', '오늘은 참지 말고 내가 감당할 수 있는 선을 상대에게 분명히 말하세요.'] },
    reunion: { up: ['서로의 잘못이 정리되면 다시 만날 자리가 생깁니다. 상대도 무엇이 어긋났는지 알고 있습니다.', '상대 탓을 빼고 내가 인정할 부분 하나만 담아 연락하세요.'], rev: ['잘잘못을 따지는 마음이 커서 재회의 문이 닫혀 있습니다. 옳음을 이기려는 대화가 반복됩니다.', '누가 옳았는지 정리하려는 대화를 오늘은 시작하지 마세요.'] },
    career: { up: ['공정한 평가가 내려지는 구간입니다. 기여한 만큼 성과와 역할이 정리됩니다.', '한 일의 기록을 오늘 한 장으로 정리해 남기세요.'], rev: ['평가가 기울어 억울한 자리에 섭니다. 조직의 기준이 사람마다 다르게 적용됩니다.', '감정으로 항의하지 말고 업무 기록과 근거를 문서로 준비하세요.'] },
    money: { up: ['저울과 검의 카드라 계약과 정산이 바로잡히는 시기입니다. 받을 돈과 줄 돈의 경계가 분명해집니다.', '미정산된 항목 하나를 오늘 확인하고 마감 날짜를 정하세요.'], rev: ['불리한 조건에 서명해 손실이 남습니다. 세금, 과태료, 미납처럼 미룬 것이 비용으로 돌아옵니다.', '미룬 납부와 정산 하나를 오늘 처리하고 연체를 끊으세요.'] },
    health: { up: ['신장과 방광, 좌우 균형이 중심입니다. 수분과 염분의 균형을 맞추면 몸이 가벼워집니다.', '물을 규칙적으로 마시고 짠 음식 하나를 오늘 줄이세요.'], rev: ['한쪽으로 기운 자세가 골반과 허리의 균형을 무너뜨립니다. 부기와 수분 정체, 늦은 밤 짠 음식이 몸을 무겁게 합니다.', '다리를 꼬는 습관을 멈추고, 저녁 이후 짠 음식과 늦은 야식을 끊으세요.'] },
    exam: { up: ['정확하게 푸는 힘이 좋습니다. 애매한 답을 걸러내는 판단이 점수로 이어집니다.', '오늘은 푼 문제의 근거를 한 줄씩 적으며 확인하세요.'], rev: ['채점 기준을 잘못 짚어 아는 것도 감점됩니다. 조건을 빠뜨리는 실수가 반복됩니다.', '문제의 조건에 밑줄을 긋고 푸는 습관을 오늘부터 적용하세요.'] },
    people: { up: ['공정한 태도가 신뢰를 만듭니다. 갈등에서 당신의 판단이 기준이 됩니다.', '양쪽 이야기를 다 들은 뒤에만 오늘의 의견을 말하세요.'], rev: ['시비를 가리려다 관계가 상합니다. 옳았지만 사람을 잃는 자리입니다.', '이기는 말 대신 관계를 남기는 말 한 문장을 골라 쓰세요.'] }
  },
  '매달린 사람': {
    daily: { up: ['멈춰 있는 하루가 오히려 필요한 시간입니다. 시선을 뒤집으면 답이 보입니다.', '오늘 억지로 진행하지 말고 관점을 바꿀 여유 한 시간을 두세요.'], rev: ['아무것도 진행되지 않아 하루가 답답합니다. 버티기만 하다 기운이 빠집니다.', '오늘 붙잡고 있던 것 하나를 손에서 놓으세요.'] },
    love: { up: ['기다림이 관계를 살리는 시기입니다. 상대의 입장에서 보면 감정의 이유가 달리 보입니다.', '설득하려던 말을 접고 상대의 자리에서 한 번 생각해 보세요.'], rev: ['희생만 쌓여 관계가 멈춰 있습니다. 참는 사람만 지치고 상대는 그대로입니다.', '오늘은 기다림을 멈추고 원하는 것을 한 문장으로 말하세요.'] },
    reunion: { up: ['지금은 움직일 때가 아니라 기다릴 때입니다. 상대의 마음이 뒤집히는 데 시간이 필요합니다.', '연락을 멈추고 이번 주는 자신을 돌보는 데 시간을 쓰세요.'], rev: ['끝난 관계에 매달려 시간이 멈춰 있습니다. 미련이 일상까지 묶습니다.', '상대의 소식을 찾아보는 습관을 오늘 하루만 끊어보세요.'] },
    career: { up: ['진행이 멈춘 사이에 방향을 다시 잡을 수 있습니다. 지연이 손해만은 아닙니다.', '멈춘 업무의 계획서를 오늘 처음부터 다시 써보세요.'], rev: ['희생만 하고 성과는 남지 않는 자리입니다. 조직 안에서 소모되고 있습니다.', '지금 하는 일이 무엇으로 남는지 오늘 상사에게 확인하세요.'] },
    money: { up: ['거꾸로 매달린 채 멈춘 카드라 돈이 잠시 묶입니다. 지금은 늘리는 때가 아니라 구조를 다시 보는 때입니다.', '새 지출을 멈추고 묶인 돈이 언제 풀리는지 날짜로 확인하세요.'], rev: ['오래 묶인 돈이 풀리지 않아 손실이 커집니다. 버티는 것이 답이 아닐 수 있습니다.', '회수 가능성이 없는 항목 하나를 오늘 손절 기준과 함께 정리하세요.'] },
    health: { up: ['멈춤이 회복의 방식입니다. 거꾸로 매달린 자세처럼 혈행과 목의 긴장을 풀어주면 몸이 가벼워집니다.', '오늘 다리를 올리고 10분 누워 목과 어깨의 힘을 빼세요.'], rev: ['혈행이 정체되어 목과 어깨가 굳고 손발이 저립니다. 오래 같은 자세로 있어 피로가 안 풀립니다.', '한 시간마다 일어나 목을 돌리고, 앉는 자세를 오늘 바꾸세요.'] },
    exam: { up: ['진도가 멈춘 대신 이해가 깊어지는 구간입니다. 다른 각도로 풀면 막힌 단원이 열립니다.', '풀리지 않는 문제를 다른 풀이법으로 한 번 접근해 보세요.'], rev: ['같은 자리에 오래 머물러 준비가 지연됩니다. 시간만 쓰고 진도가 없습니다.', '막힌 단원은 오늘 접어두고 다음 범위로 넘어가세요.'] },
    people: { up: ['상대의 입장에서 보면 갈등의 모양이 달라집니다. 판단을 미루는 것이 관계를 지킵니다.', '오늘은 답을 내지 말고 상대의 사정을 한 번 더 들으세요.'], rev: ['혼자 참으며 관계를 유지하다 억울함만 쌓입니다. 상대는 문제를 모릅니다.', '참아온 것 하나를 오늘 담담하게 상대에게 알리세요.'] }
  },
  '죽음': {
    daily: { up: ['끝나는 것이 있어야 오늘이 정리됩니다. 미련 없이 접는 순간 하루가 가벼워집니다.', '오늘 그만둘 것 하나를 정해 확실히 끝내세요.'], rev: ['끝내지 못한 일이 하루를 붙잡습니다. 이미 지난 것에 기분이 매여 있습니다.', '오늘은 다시 붙잡지 말고 마무리 문장 하나만 적고 넘기세요.'] },
    love: { up: ['한 단계가 끝나고 관계의 형태가 바뀝니다. 예전 방식이 끝나야 새 마음이 들어옵니다.', '예전처럼 대하는 방식 하나를 오늘 그만두세요.'], rev: ['끝난 감정을 붙잡고 있어 관계가 부패합니다. 상대의 마음은 이미 자리를 옮겼습니다.', '오늘은 되돌리려는 연락 대신 마음을 정리하는 글을 쓰세요.'] },
    reunion: { up: ['예전의 관계로는 돌아가지 않습니다. 다만 형태를 바꾸면 다시 이어질 수 있습니다.', '예전 방식대로 만나자고 하지 말고 새 관계의 조건을 제안하세요.'], rev: ['이미 끝난 관계를 붙잡아 상대가 더 멀어집니다. 미련이 회복의 기회를 덮습니다.', '이번 주는 연락하지 말고 상대의 흔적을 정리하는 데 쓰세요.'] },
    career: { up: ['한 업무가 끝나고 역할이 바뀝니다. 정리하고 나면 다음 자리가 빠르게 열립니다.', '오늘 끝난 업무의 인수인계 문서를 마무리하세요.'], rev: ['끝내야 할 일을 붙잡아 다음이 시작되지 않습니다. 조직에서도 정리가 미뤄집니다.', '오늘 손을 뗄 업무 하나를 정해 마감 날짜를 통보하세요.'] },
    money: { up: ['백마의 기수가 지나간 자리처럼 낡은 구조가 끝나는 카드입니다. 오래된 지출과 계약을 끊으면 돈의 흐름이 바뀝니다.', '더 이상 쓰지 않는 구독이나 계약 하나를 오늘 해지하세요.'], rev: ['손실을 인정하지 못해 더 큰 손실로 이어집니다. 끝난 것에 계속 돈을 넣고 있습니다.', '회수하지 못한 항목을 손실로 기록하고 추가 지출을 오늘 멈추세요.'] },
    health: { up: ['묵은 것을 비우는 흐름입니다. 대장과 배설, 노폐물 순환이 정리되면 몸이 눈에 띄게 가벼워집니다.', '오늘은 식사를 가볍게 하고 물과 섬유질로 속을 비우세요.'], rev: ['오래 미룬 관리가 몸에 쌓입니다. 만성이 된 피로와 소화 불편을 그대로 두고 있습니다.', '미뤄온 검진이나 치료 하나를 이번 주에 예약해 매듭지으세요.'] },
    exam: { up: ['버릴 것을 버리면 점수가 오릅니다. 안 되는 범위를 접고 될 범위에 집중하는 시기입니다.', '오늘 포기할 단원 하나를 정하고 나머지에 시간을 몰아주세요.'], rev: ['다 끌고 가려다 준비가 무너집니다. 버리지 못한 자료가 집중을 흩습니다.', '보지 않는 자료를 오늘 정리해 눈앞에서 치우세요.'] },
    people: { up: ['끝날 관계는 끝나고 남을 사람이 남습니다. 정리 뒤에 관계가 오히려 편해집니다.', '소모적인 관계 하나에서 오늘 거리를 두세요.'], rev: ['끝난 관계를 붙잡아 갈등이 길어집니다. 미련이 서로를 지치게 합니다.', '설명하려는 연락을 멈추고 오늘은 답하지 않은 채 두세요.'] }
  },
  '절제': {
    daily: { up: ['두 컵 사이를 흐르는 물처럼 하루의 균형이 잡힙니다. 무리하지 않으면 컨디션이 고르게 유지됩니다.', '오늘 일정에서 가장 과한 항목 하나를 절반으로 줄이세요.'], rev: ['한쪽으로 치우친 하루라 리듬이 무너집니다. 몰아서 하고 몰아서 쉽니다.', '오늘은 몰아치지 말고 50분 일하고 10분 쉬는 간격을 지키세요.'] },
    love: { up: ['서로의 속도를 맞춰가는 관계입니다. 감정이 과하지도 모자라지도 않아 편안합니다.', '오늘은 상대의 속도에 맞춰 연락의 간격을 조정하세요.'], rev: ['한쪽만 맞추다 균형이 깨집니다. 참는 쪽의 감정이 조용히 식습니다.', '맞춰주기를 잠시 멈추고 내가 편한 거리를 상대에게 알리세요.'] },
    reunion: { up: ['시간을 두고 조금씩 섞이는 흐름입니다. 급하지 않은 연락이 상대의 마음을 데웁니다.', '한 번에 다 말하지 말고 짧은 연락을 간격을 두고 이어가세요.'], rev: ['감정이 한쪽으로 쏠려 균형이 깨졌습니다. 상대는 부담을, 당신은 조급함을 느낍니다.', '연락 간격을 두 배로 늘리고 그 시간에 일상을 회복하세요.'] },
    career: { up: ['업무의 완급 조절이 성과를 만듭니다. 협업에서 조율자 역할이 잘 맞습니다.', '오늘 서로 다른 두 의견의 접점 하나를 정리해 제안하세요.'], rev: ['일과 휴식의 경계가 무너져 성과가 떨어집니다. 조직의 요구를 다 받고 있습니다.', '업무 종료 시각을 정하고 오늘은 그 시각에 노트북을 닫으세요.'] },
    money: { up: ['두 컵을 섞는 카드라 수입과 지출의 배분이 맞아떨어집니다. 적정선을 지키면 자산이 꾸준히 쌓입니다.', '이번 달 지출을 필수와 여유로 나누고 비율을 정하세요.'], rev: ['과소비와 과절약을 오가며 재정 리듬이 무너집니다. 극단이 손실을 만듭니다.', '한 주 예산을 정하고 그 안에서만 쓰는 규칙을 오늘부터 지키세요.'] },
    health: { up: ['소화와 간, 수분과 전해질의 균형이 중심입니다. 규칙적인 식사와 수면이 회복을 크게 앞당깁니다.', '식사 시간을 일정하게 지키고 물을 나눠서 자주 마시세요.'], rev: ['폭식과 굶기, 늦은 술이 오가며 간과 위에 부담이 쌓입니다. 수면 시간도 들쭉날쭉해 피로가 안 풀립니다.', '술과 야식을 이번 주에 절반으로 줄이고 잠드는 시각을 고정하세요.'] },
    exam: { up: ['공부와 휴식의 배분이 좋아 오래 갑니다. 무리하지 않는 페이스가 결국 점수로 남습니다.', '오늘은 50분 공부에 10분 휴식 간격을 지켜 세 세트만 채우세요.'], rev: ['벼락치기와 방전이 반복돼 집중이 남지 않습니다. 시험장에서 체력이 먼저 떨어집니다.', '밤을 새우지 말고 오늘은 정해진 분량만 하고 자세요.'] },
    people: { up: ['서로 다른 사람 사이를 잇는 자리입니다. 당신의 조율로 갈등이 부드럽게 풀립니다.', '입장이 다른 두 사람 사이에서 오늘 공통점 하나를 짚어주세요.'], rev: ['중간에서 다 맞추다 당신이 소진됩니다. 양쪽 모두에게 서운함이 남습니다.', '조율을 잠시 멈추고 오늘은 당사자끼리 이야기하게 두세요.'] }
  },
  '악마': {
    daily: { up: ['묶여 있던 것의 정체가 보이는 하루입니다. 알아차리는 순간 사슬이 느슨해집니다.', '오늘 끊고 싶은 습관 하나를 이름 붙여 적어보세요.'], rev: ['같은 유혹에 하루가 끌려다닙니다. 알면서도 반복해 기분이 가라앉습니다.', '유혹이 시작되는 시간대의 환경 하나를 오늘 바꾸세요.'] },
    love: { up: ['강한 끌림이 있는 관계입니다. 그 힘이 무엇에서 오는지 보면 관계를 스스로 다룰 수 있습니다.', '끌림과 집착을 구분해 지금 감정에 이름을 붙여보세요.'], rev: ['집착과 의존이 관계를 묶습니다. 헤어지지도 편하지도 않은 상태가 이어집니다.', '오늘 하루만 상대의 소식을 확인하지 않고 지내보세요.'] },
    reunion: { up: ['서로를 놓지 못하는 이유가 분명히 있습니다. 그것을 인정해야 다음 선택이 가능해집니다.', '다시 만나고 싶은 이유가 미련인지 애정인지 오늘 구분해 적으세요.'], rev: ['미련이 아니라 습관으로 붙잡고 있습니다. 상대도 같은 굴레에서 반복하고 있습니다.', '연락처를 잠시 숨기고 이번 주에는 상대를 확인하지 마세요.'] },
    career: { up: ['욕망을 인정하면 추진력이 됩니다. 원하는 자리와 성과를 분명히 말할 때 길이 열립니다.', '오늘 원하는 역할이 무엇인지 상사에게 한 문장으로 밝히세요.'], rev: ['부당한 조건에 묶여 일을 못 놓습니다. 조직이 주는 안정이 사슬이 되고 있습니다.', '지금 자리를 못 떠나는 진짜 이유를 오늘 세 줄로 적어보세요.'] },
    money: { up: ['느슨한 사슬의 카드라 스스로 묶인 지출이 보입니다. 정체를 알면 돈의 통제권이 돌아옵니다.', '자동 결제 목록을 오늘 전부 열어 하나씩 확인하세요.'], rev: ['충동 소비와 빚, 카드 돌려막기처럼 끊기 힘든 구조가 굳습니다. 이자와 수수료가 계속 새어 나갑니다.', '카드 하나를 지갑에서 빼고, 갚을 순서를 이자 높은 것부터 정하세요.'] },
    health: { up: ['중독적인 습관의 정체가 드러납니다. 술, 담배, 야식, 늦은 화면처럼 몸을 갉던 것을 오늘 끊을 수 있습니다.', '끊고 싶은 습관 하나를 정해 오늘 하루만 지켜보세요.'], rev: ['간과 수면, 호르몬 리듬이 함께 무너집니다. 늦은 술과 야식, 새벽 화면이 피로를 만성으로 굳힙니다.', '자기 전 화면과 술을 끊고, 잠자리에 들 시각을 알람으로 고정하세요.'] },
    exam: { up: ['하고 싶다는 욕심이 집중의 연료가 됩니다. 목표가 분명할수록 공부가 붙습니다.', '합격 뒤에 하고 싶은 것을 적어 책상에 붙이세요.'], rev: ['휴대폰과 미루기에 공부 시간이 통째로 먹힙니다. 알면서 반복해 자책만 쌓입니다.', '공부하는 동안 휴대폰을 다른 방에 두는 규칙을 오늘 적용하세요.'] },
    people: { up: ['관계 안의 힘의 구조가 보입니다. 알아차리면 휘둘리지 않고 거리를 조절할 수 있습니다.', '오늘 부담스러운 부탁 하나를 미루지 말고 거절하세요.'], rev: ['이용당하거나 이용하는 관계가 굳습니다. 끊어야 할 사람을 끊지 못하고 있습니다.', '연락이 오면 바로 답하던 습관을 오늘은 한 번 멈추세요.'] }
  },
  '탑': {
    daily: { up: ['갑작스러운 소식이 하루의 판을 바꿉니다. 놀랍지만 감춰져 있던 것이 드러나 오히려 정리됩니다.', '예상 밖의 일이 생기면 오늘은 미루지 말고 즉시 대응하세요.'], rev: ['무너질 것을 붙잡느라 하루가 불안합니다. 터지기 직전의 긴장이 컨디션을 갉습니다.', '터질 것 같은 사안 하나를 오늘 먼저 꺼내 확인하세요.'] },
    love: { up: ['감춰졌던 사실이 드러나 관계의 구조가 무너집니다. 아프지만 진짜 마음이 처음으로 보입니다.', '충격적인 말을 들었다면 오늘은 결론 내지 말고 사실만 확인하세요.'], rev: ['터질 일을 덮어두어 관계가 불안정하게 유지됩니다. 상대도 알면서 모른 척합니다.', '덮어둔 문제 하나를 오늘 상대에게 조용히 꺼내세요.'] },
    reunion: { up: ['한 번 무너져야 다시 세울 수 있는 관계입니다. 예전 구조로는 돌아갈 수 없다는 것이 분명해집니다.', '예전을 복원하려 하지 말고 관계를 처음부터 다시 정의하세요.'], rev: ['다시 연락하면 같은 자리에서 또 무너집니다. 상대의 마음은 이미 크게 흔들렸습니다.', '이번 주에는 연락하지 말고 무너진 원인부터 종이에 적으세요.'] },
    career: { up: ['조직의 구조나 프로젝트가 갑자기 흔들립니다. 무너진 자리에서 진짜 문제가 드러납니다.', '위험 신호가 보이면 오늘 상사에게 사실 그대로 보고하세요.'], rev: ['버티기만 하다 손실이 커집니다. 이미 금이 간 업무를 혼자 지탱하고 있습니다.', '문제를 감추지 말고 오늘 대안 두 개와 함께 공유하세요.'] },
    money: { up: ['번개 맞은 탑처럼 재정 구조가 한 번에 드러나는 카드입니다. 갑작스러운 지출이 있지만 부실한 구조가 정리됩니다.', '비상금의 잔액을 오늘 확인하고 즉시 쓸 수 있게 분리하세요.'], rev: ['무너질 구조를 빚으로 버팁니다. 갑작스러운 손실과 계약 파기가 겹칩니다.', '오늘 새 대출과 추가 지출을 멈추고 갚을 순서부터 정하세요.'] },
    health: { up: ['갑작스러운 증상이 오히려 원인을 드러냅니다. 치아, 골절, 급한 통증처럼 미뤄온 곳이 먼저 신호를 보냅니다.', '통증이 있는 곳을 참지 말고 오늘 진료 일정을 잡으세요.'], rev: ['혈압과 두통, 이 악물기로 인한 치아 통증이 겹칩니다. 긴장을 버티다 몸이 한 번에 무너질 수 있습니다.', '무리한 일정 하나를 오늘 취소하고, 미룬 검진을 이번 주에 받으세요.'] },
    exam: { up: ['알던 방식이 무너지고 진짜 약점이 드러납니다. 지금 알아차린 것이 시험 전에 큰 도움이 됩니다.', '오늘 모의 문제를 실전처럼 풀어 약점을 그대로 확인하세요.'], rev: ['준비가 흔들려 불안이 커집니다. 무너진 계획을 붙잡느라 집중이 흩어집니다.', '계획을 새로 쓰지 말고 오늘 할 한 가지만 정해 끝내세요.'] },
    people: { up: ['관계의 진실이 드러나 갈등이 터집니다. 불편하지만 가짜 신뢰가 정리됩니다.', '터진 갈등에서 오늘은 사실만 말하고 감정은 나중에 정리하세요.'], rev: ['터질 갈등을 참으며 관계를 유지합니다. 상대도 언제 터질지 알고 있습니다.', '오늘 감정이 폭발하기 전에 대화 자리를 먼저 요청하세요.'] }
  },
  '별': {
    daily: { up: ['상처 뒤의 회복이 시작되는 하루입니다. 크게 애쓰지 않아도 마음이 조금씩 밝아집니다.', '오늘 기분이 좋아지는 작은 일 하나를 일정에 넣으세요.'], rev: ['희망만 붙잡고 아무것도 하지 않아 하루가 흘러갑니다.', '바라는 것 하나를 오늘 할 수 있는 행동 한 줄로 바꾸세요.'] },
    love: { up: ['맑고 잔잔한 감정입니다. 서두르지 않아도 신뢰가 조금씩 회복되는 관계입니다.', '오늘 상대에게 고마웠던 일 하나를 말로 전하세요.'], rev: ['상대를 이상화해 실제 모습을 보지 못합니다. 기대가 클수록 실망이 큽니다.', '바라는 모습 대신 상대가 실제로 한 행동을 오늘 적어보세요.'] },
    reunion: { up: ['시간이 상처를 씻어내는 흐름입니다. 서두르지 않으면 다시 닿을 여지가 남아 있습니다.', '조급한 연락 대신 스스로를 회복시키는 데 이번 주를 쓰세요.'], rev: ['막연한 기대만으로 기다려 시간이 흐릅니다. 상대의 마음은 확인되지 않았습니다.', '기대를 접고 확인 가능한 사실만 오늘 세 줄로 정리하세요.'] },
    career: { up: ['회복과 재정비의 구간입니다. 오래 준비한 방향이 조금씩 인정받기 시작합니다.', '오늘 장기 목표에 닿는 작은 업무 하나를 처리하세요.'], rev: ['비전만 있고 실행이 없어 성과가 남지 않습니다. 조직에서 말만 앞선 사람으로 보입니다.', '큰 계획을 이번 주에 할 수 있는 항목 하나로 쪼개세요.'] },
    money: { up: ['두 물병이 땅과 물을 적시는 카드라 회복의 흐름입니다. 큰 이익보다 꾸준한 저축이 자산을 되살립니다.', '적은 금액이라도 오늘 자동 저축을 하나 설정하세요.'], rev: ['막연한 기대에 기대 계획 없이 씁니다. 곧 좋아질 거라는 생각이 손실을 키웁니다.', '희망 대신 이번 달 실제 잔액을 숫자로 확인하세요.'] },
    health: { up: ['피부와 수분, 자율신경이 회복되는 흐름입니다. 잘 쉬면 몸이 스스로 균형을 되찾습니다.', '물을 충분히 마시고 오늘 밤은 화면 없이 30분 일찍 누우세요.'], rev: ['회복될 거라 믿고 관리를 미룹니다. 만성 피로와 건조, 얕은 수면이 그대로 이어집니다.', '기다리지 말고 오늘부터 지킬 회복 습관 하나를 정해 기록하세요.'] },
    exam: { up: ['긴 준비 뒤에 자신감이 회복됩니다. 흔들렸던 집중이 다시 잡히는 구간입니다.', '오늘은 가장 자신 있는 단원부터 풀어 흐름을 만드세요.'], rev: ['막연한 낙관으로 준비가 느슨해집니다. 될 거라는 마음이 공부량을 줄입니다.', '남은 기간을 날짜로 세고 오늘 할 분량을 숫자로 정하세요.'] },
    people: { up: ['상처받았던 관계가 조금씩 회복됩니다. 사람들에 대한 신뢰가 다시 자랍니다.', '멀어졌던 사람에게 오늘 부담 없는 안부를 보내세요.'], rev: ['기대한 만큼 받지 못해 실망이 쌓입니다. 상대를 이상적으로만 보고 있습니다.', '상대에게 바라는 것을 줄이고 오늘은 받은 것 하나에 감사하세요.'] }
  },
  '달': {
    daily: { up: ['안개 낀 하루라 모든 것이 분명하지 않습니다. 다만 직감이 예민해져 놓치던 신호가 잡힙니다.', '오늘은 확정하지 말고 마음에 걸리는 것을 메모만 해두세요.'], rev: ['불안이 하루를 흔듭니다. 사실보다 상상이 앞서 컨디션이 가라앉습니다.', '걱정 하나를 골라 사실인지 오늘 직접 확인하세요.'] },
    love: { up: ['말하지 않은 감정이 밑에서 흐릅니다. 상대의 마음이 아직 명확한 형태를 갖추지 않았습니다.', '결론을 내지 말고 상대의 말과 행동을 이번 주 그대로 지켜보세요.'], rev: ['의심과 불안이 관계를 갉습니다. 확인되지 않은 짐작이 감정을 흔듭니다.', '혼자 상상하지 말고 오늘 상대에게 한 가지만 직접 물으세요.'] },
    reunion: { up: ['상대의 마음은 아직 안개 속입니다. 본인도 무엇을 원하는지 정리하지 못했습니다.', '답을 요구하지 말고 상대가 정리할 시간을 두 주만 주세요.'], rev: ['상대의 흔적을 뒤지며 불안이 커집니다. 확인할수록 미련만 자랍니다.', '오늘은 상대의 소식을 찾아보는 일을 멈추세요.'] },
    career: { up: ['드러나지 않은 정보가 많은 구간입니다. 감이 좋은 대신 확정은 미뤄야 합니다.', '오늘은 결정을 미루고 필요한 자료부터 모으세요.'], rev: ['불투명한 정보로 업무가 헛돕니다. 조직 안의 소문이 판단을 흐립니다.', '전해 들은 말 대신 담당자에게 직접 확인하세요.'] },
    money: { up: ['물에서 오른 게처럼 아직 정체가 불분명한 기회의 카드입니다. 확실해질 때까지 규모를 키우지 않는 것이 이득입니다.', '조건이 명확해질 때까지 큰 지출은 보류하세요.'], rev: ['숨겨진 조건과 거짓 정보에 손실이 납니다. 확인되지 않은 제안일수록 그럴듯합니다.', '오늘 들어온 제안의 출처와 조건을 문서로 확인하기 전까지 결정하지 마세요.'] },
    health: { up: ['수면과 호르몬 리듬이 중심입니다. 밤의 리듬을 회복하면 예민함이 함께 가라앉습니다.', '잠들기 전 조명을 낮추고 화면을 끄는 시각을 정하세요.'], rev: ['불면과 얕은 잠, 눈의 피로, 원인 모를 소화 불편이 겹칩니다. 불안이 몸의 회복을 계속 미룹니다.', '늦은 카페인을 끊고, 잠들지 못한 날의 패턴을 일주일간 기록하세요.'] },
    exam: { up: ['헷갈리는 범위가 많지만 직관적인 정리가 잘 되는 구간입니다.', '애매한 개념 세 개를 골라 오늘 내 말로 정리하세요.'], rev: ['불안이 커져 아는 것도 흔들립니다. 공부보다 걱정에 시간이 갑니다.', '시험 걱정을 10분만 적어 비우고 나서 40분 집중하세요.'] },
    people: { up: ['말하지 않은 감정이 오가는 시기입니다. 상대의 진심을 서두르지 않고 살펴야 합니다.', '오해가 있을 만한 대화 하나를 오늘 다시 확인하세요.'], rev: ['오해와 뒷말이 관계를 흔듭니다. 확인되지 않은 이야기가 신뢰를 갉습니다.', '전해 들은 말은 옮기지 말고 당사자에게 직접 물으세요.'] }
  },
  '태양': {
    daily: { up: ['밝고 또렷한 하루입니다. 감출 것이 없어 일도 사람도 순조롭게 풀립니다.', '오늘 미뤄둔 좋은 소식 하나를 사람들과 나누세요.'], rev: ['기운은 있는데 방향이 흩어져 하루가 들뜨기만 합니다.', '오늘은 벌인 일 중 하나만 골라 확실히 끝내세요.'] },
    love: { up: ['숨김 없는 애정입니다. 서로의 마음이 밝게 드러나 관계가 따뜻하고 편안합니다.', '오늘 상대에게 마음을 그대로 표현하세요.'], rev: ['자신감이 과해 상대의 감정을 놓칩니다. 밝은 태도가 상대에게는 무심함으로 닿습니다.', '오늘은 내 이야기를 줄이고 상대의 기분을 먼저 물으세요.'] },
    reunion: { up: ['숨겨졌던 마음이 밝게 드러나는 시기입니다. 상대도 관계를 좋게 기억하고 있습니다.', '무겁게 접근하지 말고 밝은 안부 한 줄로 먼저 연락하세요.'], rev: ['자존심이 앞서 진심이 가려집니다. 상대는 당신이 아쉽지 않다고 느낍니다.', '괜찮은 척을 접고 보고 싶다는 말을 한 문장으로 전하세요.'] },
    career: { up: ['성과가 눈에 보이게 드러납니다. 인정과 평판이 함께 올라가는 구간입니다.', '오늘 만든 성과를 정리해 공식적으로 공유하세요.'], rev: ['드러내는 데 힘을 쓰다 실속이 빕니다. 조직에서 과시로 비칠 수 있습니다.', '홍보를 줄이고 오늘은 결과물 자체를 마무리하세요.'] },
    money: { up: ['백마 위 아이와 해바라기의 카드라 감출 것 없는 수익이 드러납니다. 노력한 만큼 정직하게 들어오는 시기입니다.', '들어온 돈의 용처를 오늘 미리 정해두세요.'], rev: ['과시성 지출이 커집니다. 잘 풀린다는 감각이 씀씀이를 키워 손실이 납니다.', '이번 주 남에게 보이기 위한 지출 하나를 줄이세요.'] },
    health: { up: ['심장과 눈, 피부에 활력이 돕니다. 햇빛 아래 움직이면 에너지가 확실히 채워집니다.', '낮에 20분 햇빛을 쬐며 걷고, 물을 충분히 마시세요.'], rev: ['열이 과해 눈이 시리고 피부가 예민해집니다. 무리한 활동이 심장 두근거림과 늦은 피로로 돌아옵니다.', '한낮의 무리한 활동을 줄이고, 오늘은 눈과 몸을 쉬게 하세요.'] },
    exam: { up: ['머리가 맑고 집중이 잘 잡히는 구간입니다. 준비한 것이 그대로 점수로 나옵니다.', '오늘 컨디션이 좋을 때 가장 어려운 범위를 푸세요.'], rev: ['자신감이 앞서 확인을 건너뜁니다. 아는 문제에서 실수가 납니다.', '다 안다고 느낀 단원을 오늘 문제로 한 번 검증하세요.'] },
    people: { up: ['사람들이 당신 곁에서 편안해집니다. 관계가 밝고 솔직하게 열립니다.', '오늘 만나는 사람에게 좋게 본 점 하나를 그대로 말하세요.'], rev: ['주목받으려는 태도가 상대를 지치게 합니다. 대화가 한쪽으로 기웁니다.', '오늘 대화에서는 듣는 시간을 말하는 시간보다 길게 가지세요.'] }
  },
  '심판': {
    daily: { up: ['미뤄둔 것을 마주하는 하루입니다. 결정을 내리면 하루가 단번에 정리됩니다.', '오늘 미뤄온 결정 하나를 끝내세요.'], rev: ['과거를 곱씹느라 하루가 무겁습니다. 자책이 오늘의 기운을 먹습니다.', '지난 일 대신 오늘 할 수 있는 일 하나에 시간을 쓰세요.'] },
    love: { up: ['관계를 다시 평가하고 새로 시작할 수 있는 시기입니다. 과거의 오해가 풀립니다.', '마음에 남은 이야기 하나를 오늘 상대와 매듭지으세요.'], rev: ['지난 잘못을 계속 꺼내 관계가 앞으로 가지 못합니다. 자책과 원망이 번갈아 옵니다.', '지난 일을 다시 꺼내는 대화를 오늘은 시작하지 마세요.'] },
    reunion: { up: ['부름의 카드라 상대에게서 소식이 오는 흐름입니다. 서로가 관계를 다시 평가하고 있습니다.', '연락이 오면 미루지 말고 만나서 이야기할 자리를 만드세요.'], rev: ['과거를 반복해 되짚느라 재회가 지연됩니다. 상대는 같은 이야기에 지쳐 있습니다.', '누구의 잘못인지 정리하려 하지 말고 지금 원하는 것만 말하세요.'] },
    career: { up: ['그동안의 일이 평가받는 구간입니다. 오래 준비한 지원이나 도전의 결과가 나옵니다.', '미뤄둔 지원이나 제안을 오늘 제출하세요.'], rev: ['평가를 두려워해 결정을 미룹니다. 조직에서 기회가 지나갑니다.', '완벽하지 않아도 오늘 마감이 있는 것부터 제출하세요.'] },
    money: { up: ['트럼펫이 울리는 카드라 결산의 시기입니다. 미뤄둔 정산과 청구가 정리되며 재정이 투명해집니다.', '미청구된 돈과 미납 항목을 오늘 한 번에 정리하세요.'], rev: ['과거의 손실을 곱씹으며 결정을 미룹니다. 정리하지 않은 채무가 계속 비용을 만듭니다.', '지난 손실은 기록으로 남기고 오늘은 다음 달 계획만 세우세요.'] },
    health: { up: ['폐와 호흡기, 청력이 중심입니다. 깊게 숨 쉬는 연습이 몸의 회복 스위치를 켭니다.', '오늘 창을 열고 10분 깊은 호흡을 하며 몸을 깨우세요.'], rev: ['미룬 검진과 오래된 증상이 다시 신호를 보냅니다. 호흡이 얕고 목과 가슴에 긴장이 남습니다.', '미뤄온 검진을 이번 주에 예약하고, 담배와 늦은 활동을 줄이세요.'] },
    exam: { up: ['지금까지의 준비가 결과로 나오는 구간입니다. 재도전에 특히 좋은 흐름입니다.', '미뤄둔 원서나 신청을 오늘 접수하세요.'], rev: ['지난 실패의 기억이 집중을 방해합니다. 결과를 미리 걱정해 손이 멈춥니다.', '지난 점수를 보지 말고 오늘 풀 문제 수만 정해 시작하세요.'] },
    people: { up: ['오래 끊겼던 관계가 다시 이어집니다. 사과와 화해가 통하는 시기입니다.', '마음에 걸리는 사람에게 오늘 먼저 연락하세요.'], rev: ['지난 갈등을 계속 판단하느라 관계가 회복되지 않습니다.', '누가 옳았는지 따지지 말고 지금 관계를 어떻게 할지만 정하세요.'] }
  },
  '세계': {
    daily: { up: ['한 사이클이 마무리되는 하루입니다. 끝내는 감각이 좋아 일정이 깔끔하게 닫힙니다.', '오늘 마무리 직전인 일 하나를 끝까지 닫으세요.'], rev: ['거의 다 왔는데 마지막이 남아 하루가 개운하지 않습니다.', '남은 마지막 단계 하나를 오늘 안에 처리하세요.'] },
    love: { up: ['관계가 한 단계 완성되는 시기입니다. 서로에 대한 이해가 자리를 잡아 마음이 안정됩니다.', '함께 다음 단계를 이야기하는 자리를 오늘 만드세요.'], rev: ['마무리되지 않은 감정이 남아 다음으로 가지 못합니다. 관계가 애매하게 유지됩니다.', '흐지부지된 이야기 하나를 오늘 분명히 매듭지으세요.'] },
    reunion: { up: ['한 관계가 온전히 마무리되어야 다음이 열립니다. 매듭이 지어지면 상대와의 자리도 정리됩니다.', '되돌리려 하기보다 서로에게 남은 말을 한 번에 정리하세요.'], rev: ['끝맺지 못한 채 관계가 늘어집니다. 상대도 당신도 다음으로 가지 못합니다.', '이번 주에 만나든 정리하든 하나를 정해 매듭지으세요.'] },
    career: { up: ['맡은 일이 완성되고 다음 단계가 열립니다. 성과가 눈에 보이는 형태로 남습니다.', '끝낸 업무를 문서로 정리해 기록으로 남기세요.'], rev: ['마무리 직전에 힘이 빠져 성과가 지연됩니다. 조직에서 마감이 흐려집니다.', '완성도를 높이려 하지 말고 오늘 제출 가능한 상태로 닫으세요.'] },
    money: { up: ['월계관 안의 무용수처럼 한 사이클이 결실을 맺는 카드입니다. 오래 끌던 계약과 정산이 마무리되며 자산이 정리됩니다.', '끝난 거래의 정산을 확인하고 다음 목표 금액을 정하세요.'], rev: ['마지막 단계가 남아 돈이 묶여 있습니다. 끝나지 않은 정산이 계속 비용을 만듭니다.', '미완결된 거래 하나를 오늘 끝까지 마무리하세요.'] },
    health: { up: ['전신의 순환과 발끝까지의 체력이 고르게 돕니다. 회복이 한 바퀴 마무리되는 시기입니다.', '오늘 걷기와 스트레칭으로 몸 전체를 한 번 풀어주세요.'], rev: ['마지막 회복이 남아 몸이 개운하지 않습니다. 발과 다리의 피로, 오래된 뻐근함이 남아 있습니다.', '치료나 재활을 중간에 멈추지 말고 남은 일정을 끝까지 지키세요.'] },
    exam: { up: ['준비가 한 바퀴 완성됩니다. 전체 범위가 머릿속에서 하나로 연결되는 구간입니다.', '오늘은 전 범위를 한 시간 안에 훑어 흐름을 확인하세요.'], rev: ['마지막 정리가 남아 불안합니다. 다 봤는데 하나로 꿰어지지 않습니다.', '새 문제 대신 전체 목차를 보며 빈 곳 하나를 채우세요.'] },
    people: { up: ['관계가 안정된 형태로 자리를 잡습니다. 오래 이어온 사람들과의 신뢰가 완성됩니다.', '오래 함께한 사람에게 오늘 고마움을 표현하세요.'], rev: ['정리되지 않은 관계가 남아 새 사람이 들어오지 못합니다.', '어정쩡하게 남은 관계 하나를 오늘 분명히 정리하세요.'] }
  }
};

function getMyeongriCardTopicLine(cardName, category, orientation) {
  var byTopic = MYEONGRI_CARD_TOPIC_LINES[String(cardName || '').trim()];
  var slot = byTopic && byTopic[normalizeMyeongriCategoryKey(category)];
  var pair = slot && (orientation === 'reversed' ? slot.rev : slot.up);
  if (!pair || !pair.length) return null;
  return { scene: String(pair[0] || ''), act: String(pair[1] || pair[0] || '') };
}

function normalizeMyeongriCategoryKey(category) {
  var raw = String(category || '').trim();
  var lower = raw.toLowerCase();
  return MYEONGRI_CATEGORY_ALIASES[raw] || MYEONGRI_CATEGORY_ALIASES[lower] || 'daily';
}

function getMyeongriCategoryFrame(category) {
  var key = normalizeMyeongriCategoryKey(category);
  return MYEONGRI_CATEGORY_FRAMES[key] || MYEONGRI_CATEGORY_FRAMES.daily;
}

function mapCategoryToMyeongriCategory(category) {
  return getMyeongriCategoryFrame(category).label;
}

function getMyeongriTenGodContext(category, tenGod) {
  var key = normalizeMyeongriCategoryKey(category);
  var main = normalizeTenGod(tenGod) || '정인';
  var frame = MYEONGRI_CATEGORY_TEN_GOD_CONTEXTS[key] || MYEONGRI_CATEGORY_TEN_GOD_CONTEXTS.daily;
  return frame[main] || MYEONGRI_CATEGORY_TEN_GOD_CONTEXTS.daily[main] || (main + '은 질문의 결을 현실 기준으로 가다듬습니다.');
}

function getMyeongriTopicCoreProjection(category, coreAxis) {
  var key = normalizeMyeongriCategoryKey(category);
  var tail = MYEONGRI_TOPIC_CORE_PROJECTION[key] || MYEONGRI_TOPIC_CORE_PROJECTION.daily;
  var axis = String(coreAxis || '').trim() || '이 카드의 핵심 축';
  return '이 카드의 축인 「' + axis + '」는 ' + tail;
}

// 카드의 고정 키워드를 그대로 노출하지 않고 어느 질문 영역의 관점인지 함께 붙인다.
function buildMyeongriTopicKeyword(coreAxis, frameLabel) {
  var axis = String(coreAxis || '').trim();
  var label = String(frameLabel || '').trim();
  if (!axis) return label;
  if (!label) return axis;
  return axis + '(' + label + ' 관점)';
}

function getMyeongriCategoryLens(category, tenGod, orientation) {
  var frame = getMyeongriCategoryFrame(category);
  var dirNote = orientation === 'reversed'
    ? ' 역행이므로 이 주제는 밖으로 밀기보다 안쪽의 지연, 불안, 반복을 먼저 다룹니다.'
    : ' 순행이므로 이 주제는 작은 실행으로 흐름을 확인할 수 있습니다.';
  return {
    theme: frame.theme,
    question: frame.question,
    focus: frame.focus + dirNote,
    risk: frame.risk,
    action: frame.action,
    tenGodUse: tenGod ? getMyeongriTenGodContext(category, tenGod) : frame.focus
  };
}

function resolveMainTenGod(card) {
  var dayMaster = (typeof G_PILLARS !== 'undefined' && G_PILLARS && G_PILLARS.d && G_PILLARS.d.g) ? String(G_PILLARS.d.g) : '';
  var suit = inferSuitFromCard(card);
  var targetStemBySuit = { wands: '丙', cups: '癸', swords: '辛', pentacles: '己', major: '甲' };
  if (dayMaster && typeof getTenGod === 'function') {
    try {
      var tg = normalizeTenGod(getTenGod(dayMaster, targetStemBySuit[suit] || '甲'));
      if (tg) return tg;
    } catch (_) {}
  }
  var fromCard = normalizeTenGod(card && card.sipsinTag);
  if (fromCard) return fromCard;
  var affinity = SUIT_TEN_GOD_AFFINITY[suit] || SUIT_TEN_GOD_AFFINITY.major;
  return affinity.primary[0] === 'contextual' ? '정인' : affinity.primary[0];
}

function resolveCardBridge(cardName, tenGod, orientation) {
  var profile = getTenGodRealityProfile(tenGod);
  var cardText = String(cardName || '').trim();
  var focus = profile.focus || '현실 역할';
  var action = profile.action || '오늘의 실천';
  if (orientation === 'reversed') {
    return withKoreanJosa(cardText, '은', '는') + ' 겉으로 큰 변화를 일으키기보다 ' + focus + ' 쪽의 긴장을 안쪽에서 흔들고 있습니다. ' + profile.risk + ' 그래서 오늘은 큰 결론보다 바로 붙잡을 기준 하나가 필요합니다.';
  }
  return withKoreanJosa(cardText, '은', '는') + ' ' + withKoreanJosa(focus, '을', '를') + ' 현실 위로 또렷하게 올려놓습니다. ' + profile.reality + ' 특히 오늘은 ' + withEuroRo(action) + ' 기준을 좁힐 때 선택이 단단해집니다.';
}

function removeRepeatedMyeongriTarotPhrases(text) {
  var out = String(text || '');
  REPEATED_MYEONGRI_TAROT_PHRASES.forEach(function(phrase) {
    if (!phrase) return;
    out = out.split(phrase).join('');
  });
  return out.replace(/\s{2,}/g, ' ').trim();
}

function ensureTenGodConsistency(reading) {
  var out = Object.assign({}, reading || {});
  if (!out.tenGod || !out.tenGod.main) return out;
  var main = out.tenGod.main;
  var fields = ['opening', 'cardMeaning', 'tenGodInterpretation', 'combinedReading', 'shadowWarning', 'practicalAdvice', 'sealSentence', 'oracleMessage', 'currentSituation', 'whyThisHappens', 'biggestRisk', 'bestChoice', 'actionAdvice', 'oneLineConclusion'];
  fields.forEach(function(field) {
    var text = String(out[field] || '');
    MYEONGRI_TEN_GODS.forEach(function(tg) {
      if (tg !== main) {
        var rx = new RegExp(tg + '(?:이|가|은|는)?\\s*(?:순행|역행|기운|관점|흐름)', 'g');
        text = text.replace(rx, '');
      }
    });
    out[field] = removeRepeatedMyeongriTarotPhrases(text);
  });
  return out;
}

function validateMyeongriTarotReading(reading) {
  var issues = [];
  if (!reading || !reading.tenGod || !reading.tenGod.main) {
    issues.push('주 십성이 비어 있습니다.');
  }
  var main = reading && reading.tenGod ? reading.tenGod.main : '';
  var fullText = [
    reading && reading.currentSituation,
    reading && reading.whyThisHappens,
    reading && reading.biggestRisk,
    reading && reading.bestChoice,
    reading && reading.actionAdvice,
    reading && reading.oneLineConclusion,
    reading && reading.cardMeaning,
    reading && reading.tenGodInterpretation,
    reading && reading.combinedReading,
    reading && reading.shadowWarning,
    reading && reading.practicalAdvice,
    reading && reading.sealSentence,
    reading && reading.oracleMessage,
    reading && reading.categoryLens && reading.categoryLens.theme,
    reading && reading.categoryLens && reading.categoryLens.action
  ].join(' ');

  if (String(fullText).indexOf('순행') < 0 && String(fullText).indexOf('역행') < 0) {
    issues.push('순행/역행 차이가 본문에 반영되지 않았습니다.');
  }
  if (main) {
    var mainCount = (String(fullText).match(new RegExp(main, 'g')) || []).length;
    if (mainCount < 2) {
      issues.push('주 십성이 본문에 충분히 반영되지 않았습니다.');
    }
    MYEONGRI_TEN_GODS.forEach(function(tg) {
      if (tg === main) return;
      if (new RegExp(tg + '(?:이|가|은|는)?\\s*(?:순행|역행|관점|흐름)').test(fullText)) {
        issues.push('십성 충돌 문장이 감지되었습니다: ' + tg);
      }
    });
  }
  if (reading && reading.categoryLens && reading.categoryLens.theme && String(fullText).indexOf(reading.categoryLens.theme) < 0) {
    issues.push('질문 카테고리 전용 렌즈가 본문에 충분히 반영되지 않았습니다.');
  }
  if (REPEATED_MYEONGRI_TAROT_PHRASES.some(function(p) { return String(fullText).indexOf(p) >= 0; })) {
    issues.push('금지 반복 문장이 남아 있습니다.');
  }

  return {
    ok: issues.length === 0,
    issues: issues
  };
}

function buildMyeongriMysticOracle(cardName, tenGod, orientation) {
  var reversed = {
    '비견': '이름 없는 흔들림이 당신의 중심을 다시 부릅니다.',
    '겁재': '빼앗긴 듯한 자리에서 숨은 균형이 돌아옵니다.',
    '식신': '말하지 않은 결실이 가장 깊은 곳에서 익어갑니다.',
    '상관': '어긋난 파동 끝에서 새로운 언어가 깨어납니다.',
    '편재': '멀어진 기회가 다른 얼굴로 돌아설 준비를 합니다.',
    '정재': '흐트러진 질서가 보이지 않는 중심으로 모입니다.',
    '편관': '눌린 긴장 속에서 방향을 바꾸는 힘이 깨어납니다.',
    '정관': '멈춘 책임 아래 묵은 약속의 진심이 드러납니다.',
    '편인': '길 잃은 직감이 침묵 속에서 다시 눈을 뜹니다.',
    '정인': '늦어진 보호가 보이지 않는 곳에서 당신을 감쌉니다.'
  };
  var upright = {
    '비견': '당신의 이름이 흐름의 중심에서 조용히 선명해집니다.',
    '겁재': '마주 선 기운 속에서 숨은 편이 모습을 보입니다.',
    '식신': '작은 결실이 오래 머물 운의 숨을 얻습니다.',
    '상관': '금지된 감각이 새 흐름의 언어로 깨어납니다.',
    '편재': '움직이는 기회가 당신의 손끝을 먼저 알아봅니다.',
    '정재': '쌓아온 질서가 오늘의 무게로 응답합니다.',
    '편관': '두려움의 뒤편에서 돌파의 기척이 살아납니다.',
    '정관': '정해진 자리 위로 새로운 이름의 울림이 번집니다.',
    '편인': '읽히지 않은 감각이 당신 안쪽에서 먼저 흔들립니다.',
    '정인': '보이지 않는 도움은 이미 가까이 숨을 맞춥니다.'
  };
  var pool = orientation === 'reversed' ? reversed : upright;
  return pool[tenGod] || (orientation === 'reversed'
    ? '숨은 흐름이 낮게 접히며 다른 응답을 준비합니다.'
    : '조용한 징조가 오늘의 결을 한쪽으로 기울입니다.');
}

function combineTarotAndTenGod(card, tenGod, category, orientation) {
  var cardName = String((card && card.name_kr) || '타로 카드');
  var cardEn = String((card && card.name) || 'Tarot Card');
  var catKo = mapCategoryToMyeongriCategory(category);
  var dir = orientation === 'reversed' ? 'reversed' : 'upright';
  var directionLabel = TAROT_ORIENTATION_LABEL_KO[dir];
  var profile = getTarotDeepProfile(card);
  var mainTenGod = normalizeTenGod(tenGod) || resolveMainTenGod(card);
  var tenMeta = TEN_GOD_DETAILS[mainTenGod] || TEN_GOD_DETAILS['정인'];
  var tenProfile = getTenGodRealityProfile(mainTenGod);
  var comboArchetype = buildTarotComboArchetype(cardName, mainTenGod, profile, tenProfile);
  var categoryLens = getMyeongriCategoryLens(category, mainTenGod, dir);
  var frame = getMyeongriCategoryFrame(category);
  var cardSymbol = getMyeongriCardSymbol(cardName);
  var tenGodContext = getMyeongriTenGodContext(category, mainTenGod);

  var cardSubject = cardName + ' ' + (dir === 'reversed' ? '역행' : '순행');
  var bridge = resolveCardBridge(cardName, mainTenGod, dir);
  var opening = '오늘 ' + catKo + '의 자리에서 ' + withKoreanJosa(cardSubject, '과', '와') + ' ' + mainTenGod + '의 결이 함께 움직입니다. 핵심 질문은 "' + categoryLens.question + '"입니다.';
  // 카드의 일반 심리/그림자 문장을 그대로 쓰면 질문 영역 밖으로 새기 때문에,
  // 핵심 축을 이 주제의 언어로 옮긴 문장을 대신 쓴다.
  // coreProjection 은 AI 프롬프트 원재료와 verify:tarot-topic-lock 단언이 쓰는 필드라 값은 유지하되,
  // 사용자에게 보이는 본문에는 넣지 않는다(리딩이 아니라 리딩에 대한 설명이라서).
  var coreProjection = getMyeongriTopicCoreProjection(category, profile.core);
  var topicLine = getMyeongriCardTopicLine(cardName, category, dir);
  var cardScene = topicLine ? topicLine.scene : (coreProjection + ' ' + categoryLens.focus);
  var cardMeaning = dir === 'reversed'
    ? cardName + ' 역행입니다. ' + cardSymbol + ' ' + cardScene
    : cardName + ' 순행입니다. ' + cardSymbol + ' ' + cardScene;
  var tenGodInterpretation = tenGodContext + ' ' + (dir === 'reversed' ? '역행이라 속도를 낮추고, 마음 안에서 꼬인 기준부터 풀어야 합니다.' : '순행이라 오늘의 말과 행동 속에서 비교적 또렷하게 드러납니다.');

  var combinedReading = cardSubject + '의 상징은 ' + mainTenGod + '의 결과 맞물려 ' + comboArchetype + '으로 드러납니다. ' +
    bridge + ' 특히 ' + catKo + '에서는 ' + categoryLens.theme + '을 먼저 기준으로 삼으세요.';

  var shadowWarning = dir === 'reversed'
    ? '압박이 커질수록 감정으로 바로 반응하기보다 구조를 먼저 세워야 합니다. ' + tenProfile.risk + ' ' + categoryLens.risk
    : '흐름이 열려 있어도 무리하게 속도를 올릴 필요는 없습니다. ' + tenProfile.risk + ' ' + categoryLens.risk + ' 오늘은 힘을 증명하기보다 오래 갈 리듬을 잡는 편이 좋습니다.';
  var cardAct = topicLine ? topicLine.act : categoryLens.action;
  var practicalAdvice = dir === 'reversed'
    ? '지금 겪는 지연이나 압박을 실패로 단정하지 마세요. 일정과 기준을 다시 줄이고, ' + tenProfile.action + ' ' + cardAct
    : '오늘은 마음속 결심을 바깥 행동으로 옮겨도 좋습니다. ' + tenProfile.action + ' ' + cardAct;

  var oracleMessage = buildMyeongriMysticOracle(cardName, mainTenGod, dir);
  var sealSentence = dir === 'reversed'
    ? '오늘은 흔들림을 이기려 애쓰기보다, 기준을 낮춰 다시 숨 쉴 자리를 만드세요.'
    : '작게라도 밖으로 내보낸 행동 하나가 오늘의 운을 현실 쪽으로 돌려놓습니다.';
  var currentSituation = opening + ' ' + combinedReading;
  var whyThisHappens = dir === 'reversed'
    ? cardName + '의 힘이 안으로 접히며 ' + frame.theme + ' 안의 지연과 불안을 건드립니다.'
    : cardName + '의 본래 힘이 ' + frame.theme + ' 안에서 바깥 선택으로 드러날 준비를 마쳤습니다.';
  var biggestRisk = dir === 'reversed'
    ? '계속 생각만 하며 ' + tenProfile.action + '를 미루는 것.'
    : tenProfile.risk;
  var bestChoice = dir === 'reversed'
    ? '속도를 줄이고 ' + categoryLens.action
    : categoryLens.theme + '을 기준으로 삼고 ' + categoryLens.action;
  var actionAdvice = dir === 'reversed'
    ? '일정 축소, 정리, 삭제, 재검토를 먼저 하세요. ' + categoryLens.action
    : categoryLens.action;
  var oneLineConclusion = topicLine
    ? topicLine.act
    : (dir === 'reversed'
      ? '지금은 속도를 낮추고 기준을 다시 세우는 때입니다.'
      : '지금은 선택을 한 가지 행동으로 좁힐 때입니다.');
  var reading = {
    category: catKo,
    card: {
      nameKo: cardName,
      nameEn: cardEn,
      orientation: dir,
      keywords: [comboArchetype, buildMyeongriTopicKeyword(profile.core, frame.label), tenMeta.label, frame.label, directionLabel].slice(0, 5),
      coreProjection: coreProjection,
      symbol: cardSymbol
    },
    tenGod: {
      main: mainTenGod,
      group: tenMeta.group,
      label: tenMeta.label,
      meaning: tenGodContext
    },
    title: cardName + ' · ' + mainTenGod + ' ' + catKo + ' 리딩',
    opening: opening,
    cardMeaning: cardMeaning,
    tenGodInterpretation: tenGodInterpretation,
    combinedReading: combinedReading,
    shadowWarning: shadowWarning,
    practicalAdvice: practicalAdvice,
    sealSentence: sealSentence,
    oracleMessage: oracleMessage,
    currentSituation: currentSituation,
    whyThisHappens: whyThisHappens,
    biggestRisk: biggestRisk,
    bestChoice: bestChoice,
    actionAdvice: actionAdvice,
    oneLineConclusion: oneLineConclusion,
    comboArchetype: comboArchetype,
    categoryLens: categoryLens
  };

  return ensureTenGodConsistency(reading);
}

function buildMyeongriTarotReadingHtml(reading, slotLabel) {
  var orientationLabel = TAROT_ORIENTATION_LABEL_KO[reading.card.orientation] || '순행(順行)';
  var lens = reading.categoryLens || {};

  return '' +
    '<div style="margin-bottom:18px;padding:14px;border:1px solid rgba(255,255,255,0.14);border-radius:12px;background:rgba(17,24,39,0.34);">' +
      '<b style="color:#ffd700;font-size:1.02rem">' + escapeTarotHtml(slotLabel || '핵심 카드') + ' — ' + escapeTarotHtml(reading.card.nameKo) + ' (' + escapeTarotHtml(orientationLabel) + ')</b>' +
      '<div style="margin-top:12px;line-height:1.9;color:#e5e7eb;">' +
        '<b style="color:#c4b5fd;">핵심 판정</b><br>' +
        '<span>' + escapeTarotHtml(reading.oneLineConclusion || reading.opening || '') + '</span>' +
      '</div>' +
      '<div style="margin-top:12px;line-height:1.9;color:#fef3c7;">' +
        '<b style="color:#fcd34d;">카드별 명리 해석</b><br>' +
        '<span>' + escapeTarotHtml(reading.currentSituation) + '</span>' +
      '</div>' +
      '<div style="margin-top:12px;line-height:1.9;color:#dbeafe;">' +
        '<b style="color:#93c5fd;">십성 작동 방식</b><br>' +
        '<span>' + escapeTarotHtml(reading.tenGodInterpretation) + '</span>' +
      '</div>' +
      '<div style="margin-top:12px;line-height:1.9;color:#d1fae5;">' +
        '<b style="color:#6ee7b7;">질문별 현실 조언' + (lens.theme ? ' · ' + escapeTarotHtml(lens.theme) : '') + '</b><br>' +
        '<span>' + escapeTarotHtml(reading.practicalAdvice) + '</span>' +
      '</div>' +
      '<div style="margin-top:10px;padding:13px 14px;border:1px solid rgba(253,230,138,0.24);border-radius:12px;background:rgba(2,6,23,0.38);">' +
        '<b style="color:#fde68a;font-size:1em">오늘의 한 문장</b><br><br>' +
        '<span style="line-height:1.9;color:#fef3c7;">' + escapeTarotHtml(reading.sealSentence || reading.oneLineConclusion || '') + '</span>' +
      '</div>' +
    '</div>';
}

function getTarotMingriLens(card, isReversed, category) {
  var orientation = isReversed ? 'reversed' : 'upright';
  var reading = combineTarotAndTenGod(card, '', category, orientation);
  return {
    axis: reading.tenGod.main + ' · ' + reading.tenGod.group,
    stance: reading.tenGod.meaning
  };
}

function buildTarotCardCounselHtml(card, isReversed, category, slotLabel) {
  var orientation = isReversed ? 'reversed' : 'upright';
  var reading = combineTarotAndTenGod(card, '', category, orientation);
  return buildMyeongriTarotReadingHtml(reading, slotLabel || '핵심');
}

function summarizeDominantSipsin(cardsData) {
  var count = {};
  (cardsData || []).forEach(function(data) {
    var tag = data && data.card ? resolveMainTenGod(data.card) : '';
    if (!tag) return;
    count[tag] = (count[tag] || 0) + 1;
  });
  var best = null;
  Object.keys(count).forEach(function(k) {
    if (!best || count[k] > count[best]) best = k;
  });
  return best || '균형';
}

function getTenGodGroupKey(tenGod) {
  var meta = TEN_GOD_DETAILS[normalizeTenGod(tenGod)] || {};
  return meta.group || '';
}

function getTenGodGroupLabel(group) {
  var labels = {
    self: '비겁: 중심과 자기 기준',
    output: '식상: 표현과 결과물',
    wealth: '재성: 돈과 현실 성과',
    officer: '관성: 책임과 관계의 규칙',
    resource: '인성: 회복과 배움'
  };
  return labels[group] || '혼합 기운';
}

function analyzeMyeongriTenGodFlow(readings) {
  var items = (readings || []).map(function(reading) {
    var tenGod = normalizeTenGod(reading && reading.tenGod && reading.tenGod.main);
    var group = getTenGodGroupKey(tenGod);
    return { tenGod: tenGod || '미상', group: group || 'mixed' };
  });
  var names = items.map(function(item) { return item.tenGod; }).join(' → ');
  var groups = items.map(function(item) { return item.group; });
  var uniqueGroups = {};
  groups.forEach(function(group) { uniqueGroups[group] = true; });
  var supportMap = {
    resource: { self: '배움과 보호가 자기 기준을 세워주는 생조 흐름' },
    self: { output: '내 의지가 표현과 결과물로 빠져나가는 생산 흐름' },
    output: { wealth: '표현과 결과물이 재물·성과로 이어지는 회수 흐름' },
    wealth: { officer: '성과가 책임과 공적 기준으로 묶이는 관리 흐름' },
    officer: { resource: '책임이 배움과 회복으로 돌아오는 정리 흐름' }
  };
  var tensionMap = {
    output: { officer: '표현이 규칙을 건드려 말과 책임의 충돌이 생기기 쉬운 흐름' },
    wealth: { resource: '현실 이익과 내면 회복이 서로 다른 속도를 요구하는 흐름' },
    officer: { self: '책임과 자기 고집이 맞서며 압박이 커질 수 있는 흐름' },
    self: { wealth: '내 방식과 돈의 조건이 충돌해 조율이 필요한 흐름' }
  };
  var steps = [];
  for (var i = 0; i < groups.length - 1; i += 1) {
    var a = groups[i];
    var b = groups[i + 1];
    if (supportMap[a] && supportMap[a][b]) steps.push(supportMap[a][b]);
    else if (tensionMap[a] && tensionMap[a][b]) steps.push(tensionMap[a][b]);
  }
  var label = _sajuQuantumText("sq_1967_attr_label");
  var detail = '서로 다른 기운이 한 번에 움직이므로 우선순위를 정해야 합니다.';
  if (Object.keys(uniqueGroups).length === 1) {
    label = _sajuQuantumText("sq_1970_attr_label");
    detail = getTenGodGroupLabel(groups[0]) + '이 반복되어 장점은 강하지만 과해지면 시야가 좁아질 수 있습니다.';
  } else if (steps.some(function(step) { return step.indexOf('생조') >= 0 || step.indexOf('생산') >= 0 || step.indexOf('회수') >= 0; })) {
    label = _sajuQuantumText("sq_1973_attr_label");
    detail = steps.join(' · ') + '입니다. 흐름을 살리려면 앞 카드의 기운을 다음 행동으로 넘겨야 합니다.';
  } else if (steps.some(function(step) { return step.indexOf('충돌') >= 0 || step.indexOf('압박') >= 0; })) {
    label = _sajuQuantumText("sq_1976_attr_label");
    detail = steps.join(' · ') + '입니다. 바로 밀어붙이기보다 기준, 말, 돈, 책임을 분리해 다뤄야 합니다.';
  }
  return {
    label: label,
    names: names,
    detail: detail,
    oneLine: label + ': ' + names + ' 흐름은 ' + detail
  };
}

function buildMyeongriFlowSummary(category) {
  var frame = getMyeongriCategoryFrame(category);
  return frame.label + '에서는 ' + frame.past + '이 먼저 떠오르고, 현재는 ' + frame.present + '이 중심에 섭니다. 다음 선택은 ' + frame.next + '으로 좁혀야 오늘의 흐름이 흩어지지 않습니다.';
}

function getMyeongriPositionFocus(frame, idx) {
  if (idx === 0) return frame.past;
  if (idx === 1) return frame.present;
  return frame.next;
}

function buildMyeongriPositionVerdict(frame, idx) {
  if (idx === 0) return '지금 ' + frame.label + '을 본다면, ' + frame.past + '을 먼저 직면해야 합니다.';
  if (idx === 1) return '현재 ' + frame.label + '의 핵심은 ' + frame.present + '을 서두르지 않고 붙잡는 데 있습니다.';
  return '다음 선택은 ' + frame.next + '을 기준으로 삼을 때 흔들리지 않습니다.';
}

function buildMyeongriPositionReadingHtml(reading, category, idx, labels) {
  var frame = getMyeongriCategoryFrame(category);
  var cardName = String((reading && reading.card && reading.card.nameKo) || '타로 카드');
  var orientation = reading && reading.card && reading.card.orientation === 'reversed' ? 'reversed' : 'upright';
  var directionLabel = orientation === 'reversed' ? '역행' : '순행';
  var tenGod = normalizeTenGod(reading && reading.tenGod && reading.tenGod.main) || '정인';
  var positionName = labels[idx] || TAROT_SPREAD_LABELS.default[idx] || ('카드 ' + (idx + 1));
  var positionFocus = getMyeongriPositionFocus(frame, idx);
  var visual = getMyeongriCardSymbol(cardName);
  var tenGodLine = getMyeongriTenGodContext(category, tenGod);
  var directionLine = orientation === 'reversed'
    ? '역행이라 이 상징은 바깥 사건보다 안쪽의 지연, 불안, 망설임으로 먼저 머무릅니다.'
    : '순행이라 이 상징은 말, 태도, 선택 속에서 비교적 선명하게 드러납니다.';
  var translated = frame.label + '에서는 이 장면이 ' + positionFocus + '으로 이어집니다.';
  // 3장 스프레드는 frame(주제)만 보던 자리라 어떤 카드를 뽑아도 같은 문장이 나왔다.
  // 카드×주제×정역 문장을 핵심 판정과 오늘의 선택에 넣어 카드마다 달라지게 한다.
  var topicLine = getMyeongriCardTopicLine(cardName, category, orientation);
  var positionLead = idx === 0 ? '지나온 자리입니다. ' : (idx === 1 ? '지금의 자리입니다. ' : '다가올 자리입니다. ');
  var verdict = topicLine ? (positionLead + topicLine.scene) : buildMyeongriPositionVerdict(frame, idx);
  var action = topicLine ? topicLine.act : (frame.choices[idx] || frame.action);
  var oneLine = frame.oneLine ? frame.oneLine(cardName, tenGod, orientation) : (cardName + '의 결을 오늘 행동으로 좁히세요.');

  return '' +
    '<div style="margin-bottom:18px;padding:14px;border:1px solid rgba(255,255,255,0.14);border-radius:12px;background:rgba(17,24,39,0.34);">' +
      '<b style="color:#ffd700;font-size:1.02rem">' + escapeTarotHtml(positionName) + ' — ' + escapeTarotHtml(cardName) + ' (' + escapeTarotHtml(directionLabel) + ')</b>' +
      '<div style="margin-top:12px;line-height:1.9;color:#e5e7eb;">' +
        '<b style="color:#c4b5fd;">핵심 판정</b><br>' +
        '<span>' + escapeTarotHtml(verdict) + '</span>' +
      '</div>' +
      '<div style="margin-top:12px;line-height:1.9;color:#fef3c7;">' +
        '<b style="color:#fcd34d;">카드와 십성의 결</b><br>' +
        '<span>' + escapeTarotHtml(visual + ' ' + translated + ' ' + tenGodLine + ' ' + directionLine) + '</span>' +
      '</div>' +
      '<div style="margin-top:12px;line-height:1.9;color:#d1fae5;">' +
        '<b style="color:#6ee7b7;">오늘의 선택</b><br>' +
        '<span>' + escapeTarotHtml(action) + '</span>' +
      '</div>' +
      '<div style="margin-top:10px;padding:13px 14px;border:1px solid rgba(253,230,138,0.24);border-radius:12px;background:rgba(2,6,23,0.38);">' +
        '<b style="color:#fde68a;font-size:1em">오늘의 한 문장</b><br><br>' +
        '<span style="line-height:1.9;color:#fef3c7;">' + escapeTarotHtml(oneLine) + '</span>' +
      '</div>' +
    '</div>';
}

function buildTarotRealityPlan(cardsData, category, labels, readings) {
  var safeLabels = labels && labels.length ? labels : TAROT_SPREAD_LABELS.default;
  var safeReadings = (readings && readings.length ? readings : (cardsData || []).map(function(data) {
    return combineTarotAndTenGod(data.card || {}, '', category, data.isReversed ? 'reversed' : 'upright');
  })).slice(0, 3);
  var sections = safeReadings.map(function(reading, idx) {
    return buildMyeongriPositionReadingHtml(reading, category, idx, safeLabels);
  }).join('');

  return '' +
    '<div style="margin-top:10px;padding:14px 16px;border:1px solid rgba(196,181,253,0.4);border-radius:12px;background:rgba(76,29,149,0.16);">' +
      '<b style="color:#c4b5fd;font-size:1em">📖 세 장의 흐름 요약</b><br><br>' +
      '<div style="line-height:1.9;color:#f5f3ff;">' + escapeTarotHtml(buildMyeongriFlowSummary(category)) + '</div>' +
    '</div>' +
    '<div style="margin-top:12px;">' + sections + '</div>';
}

function startThreeCardFlow() {
  if (!curTarotCat || !isTarotModalActive()) return;
  isReading = true;
  resetMyeongriTarotAiPromptPanel();
  tarotThreeCardState = { cards: [], revealedIndex: -1 };
  
  var labels = getTarotSpreadLabels(curTarotCat);
  for (var i = 0; i < 3; i++) {
    var lbl = document.getElementById('tarotSlotLabel' + i);
    if (lbl) lbl.textContent = labels[i] || TAROT_SPREAD_LABELS.default[i];
  }
  
  var msgEl = document.getElementById('tarotRitualMsg');
  if (msgEl) {
    msgEl.innerHTML = '✦ 세 장의 카드가 당신을 향해 흘러오고 있습니다...';
    msgEl.style.opacity = 1;
  }
  // 명리 타로: 로컬 TAROT_DATA 사용 (타로 엔진 API 호출 없음)
  var cardsData = pickThreeUniqueCardsForMingri(labels);
  tarotThreeCardState.cards = cardsData;
  document.querySelectorAll('.tarot-spread-card').forEach(function(el) {
    el.classList.remove('flipped');
    el.classList.remove('is-revealing');
    syncTarotSpreadCardFace(el);
  });
  var slots = document.querySelectorAll('#tarotSpreadCards .tarot-slot');
  cardsData.forEach(function(data, idx) {
    var slot = slots[idx];
    var front = slot ? slot.querySelector('.oracle-front-m') : null;
    var frontImg = slot ? slot.querySelector('.tarot-face-img') : null;
    if (front) {
      front.style.transform = 'rotateY(180deg)' + (data.isReversed ? ' rotate(180deg)' : '');
      front.setAttribute('aria-label', data.card.name_kr + ' (' + data.card.name + ')');
      applyTarotImageToFace(front, frontImg, data.card.short, data.card.name_kr + ' (' + data.card.name + ')');
    }
  });
  var finalBtn = document.getElementById('tarotFinalBtn');
  if (finalBtn) finalBtn.disabled = true;
  var guideEl = document.getElementById('tarotSpreadGuide');
  if (guideEl) guideEl.textContent = (labels[0] || '지금까지의 흐름') + ' 자리의 카드를 먼저 열어보세요';
  if (msgEl) msgEl.innerHTML = '🌙 마음을 고요히 하고, 끌리는 카드를 순서대로 열어보세요.';
  isReading = false;
}

function flipTarotSpreadCard(index) {
  // 모드 전환/리셋 타이밍 등으로 덱이 비어있으면 즉시 재초기화
  if (!tarotThreeCardState.cards || tarotThreeCardState.cards.length !== 3) {
    startThreeCardFlow();
    return;
  }
  if (isReading) return;
  var idx = parseInt(index, 10);
  if (isNaN(idx)) return;
  if (tarotThreeCardState.revealedIndex + 1 !== idx) return;
  
  var cardEl = document.querySelector('.tarot-spread-card[data-action-args="' + idx + '"]');
  if (!cardEl || cardEl.classList.contains('flipped')) return;
  
  syncTarotSpreadCardFace(cardEl); // 인라인 style 제거 → CSS 클래스 우선 적용
  cardEl.classList.add('flipped');
  cardEl.classList.add('is-revealing');
  setTimeout(function() { cardEl.classList.remove('is-revealing'); }, 800);
  tarotThreeCardState.revealedIndex = idx;
  
  var labels = getTarotSpreadLabels(curTarotCat);
  var guideEl = document.getElementById('tarotSpreadGuide');
  var msgEl = document.getElementById('tarotRitualMsg');
  var data = tarotThreeCardState.cards[idx];
  
  if (data && msgEl) {
    msgEl.innerHTML = '✨ ' + data.card.name_kr + ' — ' + (data.isReversed ? '역방향의 신호가 드러납니다.' : '정방향의 흐름이 열립니다.');
  }
  
  if (idx < 2 && guideEl) {
    guideEl.textContent = (labels[idx + 1] || '') + ' 자리의 카드를 열어보세요';
  } else if (idx === 2) {
    if (guideEl) guideEl.textContent = '세 장의 카드가 모두 드러났습니다. 통합 리딩을 시작합니다.';
    var finalBtn = document.getElementById('tarotFinalBtn');
    if (finalBtn) finalBtn.disabled = false;
  }
}

function showTarotFinalInterpretation() {
  if (!curTarotCat) return;
  if (!tarotThreeCardState.cards || tarotThreeCardState.cards.length !== 3) {
    startThreeCardFlow();
    return;
  }
  if (tarotThreeCardState.revealedIndex !== 2) return;
  // 🔴 서술자는 결제 '전에' 만든다 — 모바일 PortOne 은 상위 프레임을 리다이렉트해 이 상태를 통째로 지운다.
  var resume = buildMyeongriTarotResumeDescriptor();
  requireMyeongriTarotThreeCardPayment(function() {
    _runShowTarotFinalInterpretation();
  }, resume);
}

function _runShowTarotFinalInterpretation() {
  var cardsData = tarotThreeCardState.cards;
  var labels = getTarotSpreadLabels(curTarotCat);
  var msgEl = document.getElementById('tarotRitualMsg');
  if (msgEl) msgEl.innerHTML = '🔮 세 장의 결을 이어 명리 타로를 여는 중...';
  resetMyeongriTarotAiPromptPanel();

  var cardNameEl = document.getElementById('tarotCardName');
  if (cardNameEl) {
    cardNameEl.innerHTML =
      escapeTarotHtml(labels[0]) + ' · ' + escapeTarotHtml(labels[1]) + ' · ' + escapeTarotHtml(labels[2]);
  }
  var readings = cardsData.map(function(data) {
    return combineTarotAndTenGod(data.card, '', curTarotCat, data.isReversed ? 'reversed' : 'upright');
  });
  var realityPlan = buildTarotRealityPlan(cardsData, curTarotCat, labels, readings);
  var dominantTenGod = summarizeDominantSipsin(cardsData);
  var advice = removeRepeatedMyeongriTarotPhrases(
    '오늘 ' + mapCategoryToMyeongriCategory(curTarotCat) + '에서는 ' +
    cardsData.map(function(d) { return d.card.name_kr; }).join(' -> ') +
    '의 순서가 마음을 차분히 정리하게 합니다. ' + dominantTenGod + '의 결이 강하니, 큰 결론보다 지금 지킬 기준 하나와 바로 옮길 행동 하나에 집중하세요.'
  );
  var oracle = (readings[readings.length - 1] && readings[readings.length - 1].oracleMessage) || '';
  var aiPrompt = buildMyeongriTarotAiPrompt(cardsData, curTarotCat, labels, readings, advice, oracle);
  var interpretation = '' +
    '<b style="color:#ead089;font-size:1.02em">🔮 명리학 타로 세 장의 흐름</b><br>' +
    '<span style="opacity:0.9;color:#e3b4c6;line-height:1.85;">지나온 흐름, 현재의 결, 다음 선택 기준을 차례로 엮습니다.</span><br><br>' +
    realityPlan +
    '<div style="margin-top:10px;padding:14px 16px;border:1px solid rgba(167,243,208,0.35);border-radius:12px;background:rgba(5,150,105,0.10);">' +
      '<b style="color:#6ee7b7;font-size:1em">🪷 오늘의 조율 문장</b><br><br>' +
      '<span style="line-height:1.88;color:#d1fae5;">' + escapeTarotHtml(advice) + '</span>' +
    '</div>';
  var oracleEl = document.getElementById('tarotOracleText');
  if (oracleEl) {
    oracleEl.innerHTML = oracle
        ? '<div style="font-weight:700;color:#ead089;margin-bottom:6px;letter-spacing:0.03em">✨ 봉인 오라클</div><span style="font-style:italic;line-height:1.8">"' + escapeTarotHtml(oracle) + '"</span>'
      : '';
    if (oracle) oracleEl.classList.add('show');
  }
  var resultEl = document.getElementById('tarotResultContainer');
  var fortuneEl = document.getElementById('destinyFortune');
  if (fortuneEl) fortuneEl.innerHTML = '';
  if (resultEl) resultEl.classList.remove('is-empty');
  var flowToken = tarotLifecycleToken;
  setTimeout(function() {
    if (flowToken !== tarotLifecycleToken) return;
    if (resultEl && typeof resultEl.scrollIntoView === 'function') {
      resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(function() {
      if (flowToken !== tarotLifecycleToken) return;
      streamRitualHtmlTyped(interpretation, 'destinyFortune', function() {
        if (flowToken !== tarotLifecycleToken) return;
        var guide = document.getElementById('tarotSpreadGuide');
        if (guide) guide.textContent = '✨ 세 장의 명리 흐름이 완성되었습니다.';
        if (msgEl) msgEl.innerHTML = '🌟 카드와 십성의 신호를 오늘의 선택 기준으로 옮겨보세요.';
        setMyeongriTarotAiPromptPanel(aiPrompt);
        import('/js/recommendations-legacy.mjs').then(function(m){return m.mountRecommendation(document.getElementById('tarotResultContainer'),{service:'legacy-tarot',practiceTags:m.adviceTopics([advice])});}).catch(function(){});
      });
    }, 350);
  }, 80);
}

/* ── 무료 세 장 리딩 무대 ──────────────────────────────────────────────────────
   덱에서 세 장을 직접 고르고, 한 장씩 빛과 함께 뒤집은 뒤 무료 풀이를 펼친다. 소리와 서버 호출은 없다.
   연출 값은 승인 목업을 따른다(docs/superpowers/specs/2026-11-05-free-tarot-premium-design.md).
   5,000원 구매자의 재개는 이 무대를 쓰지 않고 예전 씬(#tarotSceneThree)과 예전 결과를 그대로 쓴다. */
var TAROT_RITUAL_POSITIONS = ['지금까지의 흐름', '현재의 결', '다음 선택 기준'];
var TAROT_RITUAL_SLOT_KEYS = ['past', 'present', 'future'];
var tarotRitual = { deck: [], picked: 0, revealed: 0, busy: false, bound: false };
var tarotRitualEnginePromise = null;
var tarotRitualMoteList = [];
var tarotRitualMotesRunning = false;
var tarotRitualFanTick = false;

function tarotRitualReduced() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// 모달을 닫거나 모드를 바꾸면 토큰이 바뀌어 예약된 연출이 이전 상태에 쓰지 않는다.
function tarotRitualLater(fn, ms) {
  var token = tarotLifecycleToken;
  setTimeout(function() {
    if (token !== tarotLifecycleToken || !isTarotModalActive()) return;
    fn();
  }, tarotRitualReduced() ? 0 : ms);
}

function tarotRitualSay(text) {
  var msgEl = document.getElementById('tarotRitualMsg');
  if (!msgEl) return;
  msgEl.textContent = text;
  msgEl.style.opacity = 1;
}

function tarotRitualLoadEngine() {
  if (!tarotRitualEnginePromise) {
    tarotRitualEnginePromise = import('/js/core/tarot/master-reading.mjs').catch(function(err) {
      tarotRitualEnginePromise = null;
      throw err;
    });
  }
  return tarotRitualEnginePromise;
}

function tarotRitualCategoryLabel() {
  var active = document.querySelector('#tarotCats .oracle-cat-btn-m.active');
  return active ? String(active.textContent || '').trim() : '오늘의 운세';
}

function tarotRitualSetChipsLocked(locked) {
  var cats = document.getElementById('tarotCats');
  if (!cats) return;
  cats.classList.toggle('is-locked', locked);
  Array.prototype.forEach.call(cats.children, function(chip) {
    if (locked) chip.setAttribute('aria-disabled', 'true');
    else chip.removeAttribute('aria-disabled');
  });
}

function tarotRitualClearResult() {
  var resultEl = document.getElementById('tarotResultContainer');
  if (resultEl) {
    resultEl.classList.add('is-empty');
    resultEl.classList.remove('tarot-master-result');
  }
  ['tarotCardName', 'destinyFortune', 'tarotOracleText', 'tarotFreeBody'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  var oracleEl = document.getElementById('tarotOracleText');
  if (oracleEl) oracleEl.classList.remove('show');
  var cta = document.getElementById('tarotFreeCta');
  if (cta) cta.hidden = true;
}

function tarotRitualSetStage(on) {
  var stage = document.getElementById('tarotRitualStage');
  if (!stage) return;
  var modal = stage.closest('.glass-oracle-modal');
  var finalBtn = document.getElementById('tarotFinalBtn');
  if (finalBtn) finalBtn.style.display = '';
  stage.hidden = !on;
  if (modal) modal.classList.toggle('is-ritual', on);
  tarotRitualBind();
  tarotThreeCardState = { cards: [], revealedIndex: -1 };
  tarotRitual.picked = 0;
  tarotRitual.revealed = 0;
  tarotRitual.busy = false;
  tarotRitualMoteList = [];
  tarotRitualClearResult();
  tarotRitualSetChipsLocked(false);
  if (on) tarotRitualReset();
}

function showMyeongriLegacySpreadScene() {
  var stage = document.getElementById('tarotRitualStage');
  var sceneThree = document.getElementById('tarotSceneThree');
  var finalBtn = document.getElementById('tarotFinalBtn');
  if (stage) {
    stage.hidden = true;
    var modal = stage.closest('.glass-oracle-modal');
    if (modal) modal.classList.remove('is-ritual');
  }
  if (sceneThree) sceneThree.style.display = 'flex';
  // 재개된 구매자에게 결제 버튼을 다시 보이지 않는다.
  if (finalBtn) finalBtn.style.display = 'none';
}

// TAROT_DATA 는 메이저 22장이고 구매자 재개가 그 id 로 카드를 복원하므로 그대로 둔다. 무대에서만 마이너 56장을 더한다.
function tarotRitualFullDeck() {
  var deck = Array.isArray(TAROT_DATA) ? TAROT_DATA.slice() : [];
  var ranks = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
  var courtLabels = { 1: '에이스', 11: '페이지', 12: '기사', 13: '퀸', 14: '킹' };
  [['wands', '완드'], ['cups', '컵'], ['swords', '소드'], ['pentacles', '펜타클']].forEach(function(suit) {
    ranks.forEach(function(rank, i) {
      var short = rank + 'of' + suit[0];
      deck.push({ id: short, name: short, name_kr: suit[1] + ' ' + (courtLabels[i + 1] || (i + 1)), short: short, type: 'minor', sipsinTag: '', desc: '' });
    });
  });
  return deck;
}

function tarotRitualReset() {
  var stage = document.getElementById('tarotRitualStage');
  var slots = document.getElementById('tarotRitualSlots');
  var fan = document.getElementById('tarotRitualFan');
  var fanBox = document.getElementById('tarotRitualFanBox');
  if (!stage || !slots || !fan || !fanBox) return;
  stage.classList.remove('ready');
  fanBox.classList.remove('done');

  if (!curTarotCat) curTarotCat = 'daily';
  var chip = document.querySelector('#tarotCats .oracle-cat-btn-m[data-action-args="' + curTarotCat + '"]');
  if (chip) {
    Array.prototype.forEach.call(chip.parentElement.children, function(el) { el.classList.remove('active'); });
    chip.classList.add('active');
  }

  var deck = tarotRitualFullDeck();
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
  }
  tarotRitual.deck = deck;

  slots.innerHTML = TAROT_RITUAL_POSITIONS.map(function(label, n) {
    return '<div class="slot" data-i="' + n + '"><span>' + label + '</span>' +
      '<button class="flip" type="button" disabled aria-label="' + label + ' 카드">' +
      '<span class="empty"></span><span class="bloom"></span><span class="after"></span><span class="ring"></span>' +
      '<span class="inner"><span class="side b"></span><span class="side f"><img alt="" decoding="async" style="visibility:hidden"></span></span>' +
      '</button><strong></strong></div>';
  }).join('');

  var html = '';
  for (var k = 0; k < deck.length; k++) {
    html += '<button type="button" data-i="' + k + '" aria-label="' + (k + 1) + '번째 카드 고르기"></button>';
  }
  fan.innerHTML = html;
  fan.style.scrollBehavior = 'auto';
  requestAnimationFrame(function() {
    fan.scrollLeft = (fan.scrollWidth - fan.clientWidth) / 2;
    tarotRitualLayoutFan();
    fan.style.scrollBehavior = '';
  });

  var overlay = document.getElementById('tarotModalOverlay');
  if (overlay) overlay.scrollTop = 0;
  tarotRitualSay('고민의 문을 고른 뒤, 끌리는 카드 세 장을 골라 주세요.');
}

function tarotRitualBind() {
  if (tarotRitual.bound) return;
  var fan = document.getElementById('tarotRitualFan');
  var slots = document.getElementById('tarotRitualSlots');
  if (!fan || !slots) return;
  tarotRitual.bound = true;
  fan.addEventListener('click', function(e) {
    var btn = e.target.closest('button');
    if (btn) tarotRitualPick(btn);
  });
  fan.addEventListener('scroll', function() {
    if (tarotRitualFanTick) return;
    tarotRitualFanTick = true;
    requestAnimationFrame(tarotRitualLayoutFan);
  }, { passive: true });
  window.addEventListener('resize', tarotRitualLayoutFan);
  slots.addEventListener('click', function(e) {
    var flip = e.target.closest('.flip');
    if (flip && !flip.disabled) tarotRitualReveal(flip);
  });
}

function tarotRitualLayoutFan() {
  tarotRitualFanTick = false;
  var fan = document.getElementById('tarotRitualFan');
  if (!fan || !fan.clientWidth) return;
  var width = fan.clientWidth;
  Array.prototype.forEach.call(fan.children, function(btn) {
    var d = (btn.offsetLeft - fan.scrollLeft + 44 - width / 2) / width;
    if (Math.abs(d) > 1.2) {
      btn.style.transform = '';
      return;
    }
    var lift = btn.classList.contains('taken') ? -30 : 0;
    btn.style.transform = 'translateY(' + (d * d * 64 + lift) + 'px) rotate(' + (d * 26) + 'deg)';
  });
}

function tarotRitualPick(btn) {
  var R = tarotRitual;
  if (R.picked >= 3 || btn.classList.contains('taken')) return;
  var card = R.deck[parseInt(btn.getAttribute('data-i'), 10)];
  if (!card) return;
  tarotRitualSetChipsLocked(true);
  tarotRitualLoadEngine().catch(function() {});
  btn.classList.add('taken');
  btn.disabled = true;
  tarotRitualLayoutFan();

  var slot = document.getElementById('tarotRitualSlots').children[R.picked];
  var data = { card: card, isReversed: Math.random() < 0.5, imgUrl: '', position: TAROT_RITUAL_SLOT_KEYS[R.picked] };
  tarotThreeCardState.cards.push(data);
  var img = slot.querySelector('img');
  if (data.isReversed) img.classList.add('rev');
  // 뒤집기 전에 그림을 받아 둔다. 찻집 그림이 막히면 공개 덱으로 넘어간다.
  applyTarotImageToFace(null, img, card.short, card.name_kr + ' 카드');
  var dir = data.isReversed ? '역행' : '순행';
  slot.querySelector('strong').innerHTML = escapeTarotHtml(card.name_kr) + '<i>' + dir + '</i>';
  slot.classList.add('filled');
  tarotRitualMotes(slot.querySelector('.flip'), 14);
  R.picked += 1;
  if (R.picked < 3) {
    tarotRitualSay(R.picked === 1 ? '두 번째 카드를 골라 주세요.' : '마지막 한 장을 골라 주세요.');
    return;
  }
  tarotRitualSay('세 장이 모두 놓였어요.');
  tarotRitualLater(function() {
    document.getElementById('tarotRitualFanBox').classList.add('done');
    document.getElementById('tarotRitualStage').classList.add('ready');
    tarotRitualArmNext();
  }, 900);
}

function tarotRitualArmNext() {
  var slot = document.getElementById('tarotRitualSlots').children[tarotRitual.revealed];
  var flip = slot.querySelector('.flip');
  flip.disabled = false;
  flip.classList.add('next');
  tarotRitualSay(TAROT_RITUAL_POSITIONS[tarotRitual.revealed] + ' 자리의 카드를 눌러 주세요.');
}

function tarotRitualReveal(flip) {
  var R = tarotRitual;
  if (R.busy) return;
  R.busy = true;
  flip.disabled = true;
  flip.classList.remove('next');
  flip.classList.add('gather');
  var slot = flip.parentNode;
  var i = parseInt(slot.getAttribute('data-i'), 10);
  tarotRitualSay('빛이 모이고 있어요…');
  tarotRitualLater(function() {
    flip.classList.remove('gather');
    flip.classList.add('turn');
    tarotRitualMotes(flip, 46);
    tarotRitualLater(function() {
      slot.classList.add('revealed');
      var data = tarotThreeCardState.cards[i];
      tarotThreeCardState.revealedIndex = i;
      tarotRitualSay(data.card.name_kr + ' ' + (data.isReversed ? '역행' : '순행') + ', ' + TAROT_RITUAL_POSITIONS[i] + '의 자리에 놓였어요.');
      R.revealed += 1;
      R.busy = false;
      if (R.revealed < 3) {
        tarotRitualLater(tarotRitualArmNext, 800);
        return;
      }
      tarotRitualSay('세 장의 이야기를 잇고 있어요…');
      tarotRitualLater(_runFreeTarotMasterReading, 1500);
    }, 1300);
  }, 1000);
}

function tarotRitualBlock(index, html, cls) {
  return '<div style="--i:' + index + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + html + '</div>';
}

function tarotRitualPositionsHtml(rows) {
  return '<h2>자리별 읽기</h2><div class="pos">' + rows.map(function(row) {
    return '<div><img class="' + (row.reversed ? 'rev' : '') + '" src="' + escapeTarotHtml(row.src) + '" alt="">' +
      '<p><b>' + escapeTarotHtml(row.label) + '</b><em>' + escapeTarotHtml(row.title) + '</em>' + escapeTarotHtml(row.text) + '</p></div>';
  }).join('') + '</div>';
}

function tarotRitualSlotImage(i) {
  var slots = document.getElementById('tarotRitualSlots');
  var img = slots && slots.children[i] ? slots.children[i].querySelector('img') : null;
  var src = img ? (img.getAttribute('src') || '') : '';
  if (src) return src;
  // 이미지가 아직 안 왔으면 슬롯과 같은 첫 후보를 쓴다. 빈 src 는 현재 문서를 다시 요청한다.
  var data = tarotThreeCardState.cards[i];
  return (data && getTarotImageCandidates(data.card.short)[0]) || '';
}

function _runFreeTarotMasterReading() {
  var token = tarotLifecycleToken;
  var cardsData = tarotThreeCardState.cards.slice();
  var category = curTarotCat || 'daily';
  tarotRitualLoadEngine().then(function(engine) {
    if (token !== tarotLifecycleToken) return;
    var reading = engine.buildMasterReading({
      cards: cardsData.map(function(data) {
        var entry = tarotCaretaroEntry(data.card.short);
        return { code: entry ? entry.code : '', reversed: data.isReversed };
      }),
      category: category,
      surface: 'modal',
      positions: TAROT_RITUAL_POSITIONS
    });
    var sipsin = engine.sipsinNote(reading.positions.map(function(row, n) {
      return { name: row.name, tenGod: resolveMainTenGod(cardsData[n].card) };
    }));
    tarotRitualRenderReading(reading, sipsin);
  }).catch(function(err) {
    if (token !== tarotLifecycleToken) return;
    if (window.console && console.warn) console.warn('[tarot] 풀이 엔진을 불러오지 못했어요', err);
    tarotRitualRenderFallback(cardsData);
  });
}

function tarotRitualRenderReading(reading, sipsin) {
  var i = 1;
  var body = '';
  body += tarotRitualBlock(i++, tarotRitualPositionsHtml(reading.positions.map(function(row, n) {
    return {
      src: tarotRitualSlotImage(n),
      reversed: row.reversed,
      label: row.label,
      title: row.name + (row.dirLabel ? ' ' + row.dirLabel : ''),
      text: row.text
    };
  })));
  body += tarotRitualBlock(i++, '<h2>덱의 기운</h2><dl class="energy">' + reading.energy.map(function(row) {
    return '<div><dt>' + escapeTarotHtml(row.label) + '</dt><dd><b>' + escapeTarotHtml(row.head) + '</b>' + escapeTarotHtml(row.body) + '</dd></div>';
  }).join('') + '</dl>');
  body += tarotRitualBlock(i++, '<h2>카드 사이의 이야기</h2><p>' + escapeTarotHtml(reading.between) + '</p>');
  body += tarotRitualBlock(i++, '<h2>십성의 결</h2><p>' + escapeTarotHtml(sipsin) + '</p>');
  body += tarotRitualBlock(i++, '<h2>' + escapeTarotHtml(reading.categoryLabel) + ' 종합</h2><div class="synth">' +
    '<div><h3>흐름</h3><p>' + escapeTarotHtml(reading.synthesis.flow) + '</p></div>' +
    '<div><h3>살펴볼 점</h3><p>' + escapeTarotHtml(reading.synthesis.caution) + '</p></div>' +
    '<div class="act"><h3>오늘 해 볼 한 가지</h3><p>' + escapeTarotHtml(reading.synthesis.action) + '</p></div></div>');
  tarotRitualFillResult({
    names: reading.positions.map(function(row) { return row.name + (row.dirLabel ? ' ' + row.dirLabel : ''); }).join(' · '),
    verdict: '<div class="verdict" style="--i:0"><small>' + escapeTarotHtml(reading.categoryLabel) + ' · 세 장을 모두 읽은 결론</small><p>' + escapeTarotHtml(reading.verdict) + '</p></div>',
    body: body,
    close: '<p>“' + escapeTarotHtml(reading.close) + '”</p><small>꽃돼지 연이</small>',
    nextIndex: i
  });
}

// 엔진을 받지 못해도 자리별 읽기는 남긴다.
function tarotRitualRenderFallback(cardsData) {
  var body = tarotRitualBlock(1, tarotRitualPositionsHtml(cardsData.map(function(data, n) {
    var dir = data.isReversed ? '역행' : '순행';
    return {
      src: tarotRitualSlotImage(n),
      reversed: data.isReversed,
      label: TAROT_RITUAL_POSITIONS[n],
      title: data.card.name_kr + ' ' + dir,
      text: data.card.desc || '이 자리의 풀이는 다시 펼치면 함께 볼 수 있어요.'
    };
  })));
  tarotRitualFillResult({
    names: cardsData.map(function(data) { return data.card.name_kr + (data.isReversed ? ' 역행' : ' 순행'); }).join(' · '),
    verdict: '<div class="verdict" style="--i:0"><small>종합 풀이를 불러오지 못했어요</small><p>자리별 읽기를 먼저 보여 드려요. 다시 펼치면 종합까지 볼 수 있어요.</p></div>',
    body: body,
    close: '',
    nextIndex: 2
  });
}

function tarotRitualFillResult(parts) {
  var resultEl = document.getElementById('tarotResultContainer');
  var nameEl = document.getElementById('tarotCardName');
  var fortuneEl = document.getElementById('destinyFortune');
  var bodyEl = document.getElementById('tarotFreeBody');
  var oracleEl = document.getElementById('tarotOracleText');
  var cta = document.getElementById('tarotFreeCta');
  if (!resultEl || !fortuneEl || !bodyEl || !oracleEl) return;
  // 이름과 결론, 연이 마무리만 공유 문구로 쓰인다(js/share.js shareTarotKakao).
  if (nameEl) nameEl.textContent = parts.names;
  fortuneEl.innerHTML = parts.verdict;
  bodyEl.innerHTML = parts.body;
  var index = parts.nextIndex;
  oracleEl.innerHTML = parts.close;
  oracleEl.style.setProperty('--i', index++);
  if (cta) {
    cta.style.setProperty('--i', index++);
    cta.hidden = false;
  }
  var actions = resultEl.querySelector('.tarot-action-btns');
  if (actions) actions.style.setProperty('--i', index);
  resultEl.classList.add('tarot-master-result');
  resultEl.classList.remove('is-empty');
  tarotRitualSay('세 장의 풀이가 펼쳐졌어요.');
  if (tarotRitualReduced()) return;
  tarotRitualLater(function() {
    var overlay = document.getElementById('tarotModalOverlay');
    if (!overlay) return;
    var top = overlay.scrollTop + resultEl.getBoundingClientRect().top - overlay.getBoundingClientRect().top - 16;
    overlay.scrollTo({ top: top, behavior: 'smooth' });
  }, 500);
}

/* 빛 입자: 카드 주변에서 천천히 떠오르는 작은 빛. 세 장 무대와 한 장 모드가 함께 쓴다. */
function tarotRitualMotes(el, count) {
  if (tarotRitualReduced() || !el) return;
  var canvas = document.getElementById('tarotRitualMotes');
  if (!canvas || !canvas.getContext) return;
  var box = canvas.getBoundingClientRect();
  var rect = el.getBoundingClientRect();
  if (!box.width || !box.height) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = Math.round(box.width * dpr);
  var h = Math.round(box.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  for (var i = 0; i < count; i++) {
    tarotRitualMoteList.push({
      x: rect.left - box.left + Math.random() * rect.width,
      y: rect.top - box.top + rect.height * (0.3 + Math.random() * 0.8),
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.2 + Math.random() * 0.6),
      s: 0.6 + Math.random() * 1.9,
      life: 0,
      max: 80 + Math.random() * 110
    });
  }
  if (!tarotRitualMotesRunning) {
    tarotRitualMotesRunning = true;
    requestAnimationFrame(tarotRitualMotesTick);
  }
}

function tarotRitualMotesTick() {
  var canvas = document.getElementById('tarotRitualMotes');
  if (!canvas) {
    tarotRitualMotesRunning = false;
    return;
  }
  var g = canvas.getContext('2d');
  var dpr = canvas.width / (canvas.getBoundingClientRect().width || 1);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  tarotRitualMoteList = tarotRitualMoteList.filter(function(m) { return m.life < m.max; });
  tarotRitualMoteList.forEach(function(m) {
    m.life += 1;
    m.x += m.vx;
    m.y += m.vy;
    var a = Math.sin(Math.PI * m.life / m.max);
    g.beginPath();
    g.fillStyle = 'rgba(230,201,127,' + (a * 0.85) + ')';
    g.arc(m.x, m.y, m.s, 0, 6.283);
    g.fill();
    g.beginPath();
    g.fillStyle = 'rgba(230,201,127,' + (a * 0.14) + ')';
    g.arc(m.x, m.y, m.s * 3.6, 0, 6.283);
    g.fill();
  });
  if (tarotRitualMoteList.length) {
    requestAnimationFrame(tarotRitualMotesTick);
    return;
  }
  tarotRitualMotesRunning = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
}

/* ── 명리 타로 3장: 결제 후 자동 재개 ──────────────────────────────────────────
   모바일 PortOne 은 상위 프레임을 리다이렉트하므로 게이트의 await 가 페이지와 함께 죽고
   onGranted 가 영영 실행되지 않는다. 결제 직전에 뽑아 둔 세 장을 서술자에 담아 두었다가,
   복귀 후 그 상태를 되살려 게이트 없는 코어(_runShowTarotFinalInterpretation)를 부른다.
   정본 배선: js/tarot-love-experience.js 의 'tarot-love-final'. */
var MYEONGRI_TAROT_RESUME_KIND = 'myeongri-tarot-three-card';
var MYEONGRI_TAROT_RESUME_WAIT_MS = 8000;
var MYEONGRI_TAROT_RESUME_POLL_MS = 200;
var MYEONGRI_TAROT_CORE_WAIT_MS = 20000;

function myeongriTarotCheckoutEntry() {
  try { return window.__cdCheckoutEntry || null; } catch (e) { return null; }
}

function buildMyeongriTarotResumeDescriptor() {
  if (typeof document === 'undefined') return null;
  if (!curTarotCat) return null;
  var cards = tarotThreeCardState && tarotThreeCardState.cards;
  if (!cards || cards.length !== 3) return null;
  var packed = '';
  try {
    /* 🔴 sanitizePaidResumeDescriptor 는 args 에서 원시값만 남긴다 — 카드 배열은 문자열 하나로 접는다.
       카드 객체 전체가 아니라 TAROT_DATA 의 id 만 담고, 복귀 때 그 id 로 다시 찾는다. */
    packed = JSON.stringify(cards.map(function(data) {
      return {
        id: (data && data.card && data.card.id) || '',
        rev: !!(data && data.isReversed),
        pos: (data && data.position) || ''
      };
    }));
  } catch (e) { return null; }
  if (!packed) return null;
  return {
    kind: MYEONGRI_TAROT_RESUME_KIND,
    action: 'openTarotModal',
    args: { cat: String(curTarotCat), cards: packed }
  };
}

function unpackMyeongriTarotResumeCards(packed) {
  var rows = null;
  try { rows = JSON.parse(String(packed || '')); } catch (e) { rows = null; }
  if (!Array.isArray(rows) || rows.length !== 3) return null;
  var deck = Array.isArray(TAROT_DATA) ? TAROT_DATA : [];
  var restored = [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i] && typeof rows[i] === 'object' ? rows[i] : {};
    var card = null;
    for (var j = 0; j < deck.length; j++) {
      if (deck[j] && deck[j].id === row.id) { card = deck[j]; break; }
    }
    if (!card) return null;
    restored.push({ card: card, isReversed: !!row.rev, imgUrl: '', position: String(row.pos || '') });
  }
  return restored;
}

function waitForMyeongriTarotModal(limitMs) {
  return new Promise(function(resolve) {
    var deadline = Date.now() + limitMs;
    (function poll() {
      if (isTarotModalActive()) { resolve(true); return; }
      if (Date.now() >= deadline) { resolve(false); return; }
      setTimeout(poll, MYEONGRI_TAROT_RESUME_POLL_MS);
    })();
  });
}

/* 결제 복귀 직후에는 이 파일이 실행되어 핸들러가 등록된 뒤에도 코어 체인이 남아 있다. 체인 끝의 setTarotMode 가
   복원한 카드와 결과를 지우므로 체인이 끝난 뒤에 복원한다. 상한을 넘기면 false 로 '지금 열기' 카드에 넘긴다. */
function waitForMyeongriTarotCoreSettled() {
  var state = window.__cdTarotModalState;
  var pending = state && state.pending;
  if (!pending || typeof pending.then !== 'function') return Promise.resolve(true);
  return new Promise(function(resolve) {
    var timer = setTimeout(function() { resolve(false); }, MYEONGRI_TAROT_CORE_WAIT_MS);
    var done = function() { clearTimeout(timer); resolve(true); };
    pending.then(done, done);
  });
}

/* 결제 직전에 보고 있던 스프레드를 그대로 되살린다 — startThreeCardFlow 의 슬롯 채우기를
   '뽑기 없이' 복원된 카드로 수행한다(다시 뽑으면 결제한 카드와 결과가 달라진다). */
function paintMyeongriTarotResumedSpread(cardsData) {
  var labels = getTarotSpreadLabels(curTarotCat);
  for (var i = 0; i < 3; i++) {
    var lbl = document.getElementById('tarotSlotLabel' + i);
    if (lbl) lbl.textContent = labels[i] || TAROT_SPREAD_LABELS.default[i];
  }
  document.querySelectorAll('#tarotCats .oracle-cat-btn-m').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-action-args') === curTarotCat);
  });
  var slots = document.querySelectorAll('#tarotSpreadCards .tarot-slot');
  cardsData.forEach(function(data, idx) {
    var slot = slots[idx];
    if (!slot) return;
    var cardEl = slot.querySelector('.tarot-spread-card');
    var front = slot.querySelector('.oracle-front-m');
    var frontImg = slot.querySelector('.tarot-face-img');
    if (cardEl) {
      syncTarotSpreadCardFace(cardEl);
      cardEl.classList.remove('is-revealing');
      cardEl.classList.add('flipped');
    }
    if (front) {
      front.style.transform = 'rotateY(180deg)' + (data.isReversed ? ' rotate(180deg)' : '');
      front.setAttribute('aria-label', data.card.name_kr + ' (' + data.card.name + ')');
      applyTarotImageToFace(front, frontImg, data.card.short, data.card.name_kr + ' (' + data.card.name + ')');
    }
  });
  var finalBtn = document.getElementById('tarotFinalBtn');
  if (finalBtn) finalBtn.disabled = false;
}

function runMyeongriTarotResume(descriptor) {
  var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
  var cat = String(args.cat || '');
  var restored = unpackMyeongriTarotResumeCards(args.cards);
  if (!cat || !restored) return false;
  // 🔴 표면을 여는 책임은 runPaidResume 하나다 — 여기서 또 열면 이중 이동으로 재개가 날아간다.
  return waitForMyeongriTarotModal(MYEONGRI_TAROT_RESUME_WAIT_MS).then(function(ready) {
    return ready ? waitForMyeongriTarotCoreSettled() : false;
  }).then(function(settled) {
    if (!settled || !isTarotModalActive()) return false;
    // setTarotMode 가 tarotThreeCardState 를 비우고 curTarotCat 이 있으면 새로 뽑으므로, 씬 전환을
    // 먼저 끝낸 뒤에 카테고리와 카드를 얹는다.
    setTarotMode('three');
    showMyeongriLegacySpreadScene();
    curTarotCat = cat;
    tarotThreeCardState = { cards: restored, revealedIndex: 2 };
    paintMyeongriTarotResumedSpread(restored);
    _runShowTarotFinalInterpretation();
    return true;
  });
}

(function registerMyeongriTarotResumeHandler() {
  var entry = myeongriTarotCheckoutEntry();
  if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
  try { entry.registerPaidResumeHandler(MYEONGRI_TAROT_RESUME_KIND, runMyeongriTarotResume); } catch (e) {}
})();

function startTarotReading() {
  if(!curTarotCat) {
    var now = Date.now();
    if ((now - lastTarotMissingCategoryAlertAt) < 900) return;
    lastTarotMissingCategoryAlertAt = now;
    alert("먼저 고민 카테고리를 선택해 주세요. 선택한 질문 위에 카드를 펼칠게요.");
    return;
  }
  if(isReading) return;
  if (!isTarotModalActive()) return;
  _runStartTarotReading();
}

function _runStartTarotReading() {
  invalidateTarotFlow();
  isReading = true;
  resetMyeongriTarotAiPromptPanel();
  
  var msgEl = document.getElementById('tarotRitualMsg');
  var card = document.getElementById('tarotCardEl');
  if (!msgEl || !card) {
    isReading = false;
    return;
  }
  var token = tarotLifecycleToken;
  
  // 1. 셔플 단계
  msgEl.innerHTML = `✦ 카드가 질문의 결을 고르고 있습니다...`;
  msgEl.style.opacity = 1;
  
  // 카드 응축 효과 — 흔들림이 아니라 느리고 확신에 찬 스케일+들림(styles/fortune-ui.css @keyframes cardGather)
  card.style.animation = 'cardGather 1.1s ease-in-out infinite';
  
  // 2초 후 뽑기
  tarotReadingTimer = setTimeout(function() {
    tarotReadingTimer = null;
    if (token !== tarotLifecycleToken || !isTarotModalActive()) {
      isReading = false;
      return;
    }
    card.style.animation = ''; // 흔들림 멈춤
    
    // 명리 타로: 로컬 TAROT_DATA 사용 (타로 엔진 API 호출 없음)
    var drawn = pickOneCardForMingri();
    if (!drawn) {
      msgEl.innerHTML = '⚠️ 카드를 뽑을 수 없습니다. 잠시 후 다시 시도해주세요.';
      isReading = false;
      return;
    }
    var picked = drawn.card;
    var isReversed = drawn.isReversed;
    var frontEl = document.getElementById('tarotCardFront');
    var frontImgEl = document.getElementById('tarotCardFrontImg');
    if (!frontEl) {
      isReading = false;
      return;
    }
    frontEl.style.backgroundColor = '#1a1530';
    frontEl.style.backgroundImage = '';
    applyTarotImageToFace(frontEl, frontImgEl, picked.short, picked.name_kr + ' (' + picked.name + ')');
    frontEl.setAttribute('role', 'img');
    frontEl.setAttribute('aria-label', picked.name_kr + ' (' + picked.name + ')');
    frontEl.style.transform = 'rotateY(180deg)' + (isReversed ? ' rotate(180deg)' : '');
    card.classList.add('flipped');
    tarotRitualMotes(card, 46);
    msgEl.innerHTML = '✦ ' + picked.name_kr + '(' + picked.name + ') — 명리 타로가 오늘의 결로 선택했습니다.';
    var direction = isReversed ? '역행(逆行)' : '순행(順行)';
    var cardNameEl = document.getElementById('tarotCardName');
    if (cardNameEl) {
      cardNameEl.innerHTML =
        picked.name_kr +
        '<span style="font-size:0.7rem;opacity:0.7">(' + picked.name + ')</span>' +
        '<div style="font-size:0.8rem;margin-top:4px;color:' + (isReversed ? '#ff6b6b' : '#4ecdc4') + ';font-weight:700;">' +
        direction +
        '</div>';
    }
    var reading = combineTarotAndTenGod(picked, '', curTarotCat, isReversed ? 'reversed' : 'upright');
    var resultEl = document.getElementById('tarotResultContainer');
    if (resultEl) resultEl.classList.remove('is-empty');
    var interpretation = '<b style="color:#ead089;font-size:1.02em">🌙 명리학 타로 한 장 리딩</b><br>' +
      '<span style="opacity:0.9;color:#e3b4c6;line-height:1.85;">연이예요. 카드의 상징과 십성의 흐름을 차례로 읽고, 오늘 해 볼 작은 선택을 함께 찾아드릴게요.</span><br><br>' +
      buildMyeongriTarotReadingHtml(reading, '오늘');
    streamRitualHtmlTyped(interpretation, 'destinyFortune', function() {
      if (token !== tarotLifecycleToken) return;
      var advice = removeRepeatedMyeongriTarotPhrases(reading.oracleMessage || '');
      var oracleEl = document.getElementById('tarotOracleText');
      if (oracleEl) {
        oracleEl.innerHTML = advice
          ? '<div style="font-weight:700;color:#ead089;margin-bottom:6px;letter-spacing:0.03em">✨ 봉인 오라클</div><span style="font-style:italic;line-height:1.8">"' + escapeTarotHtml(advice) + '"</span>'
          : '';
        if (advice) oracleEl.classList.add('show');
      }
      isReading = false;
      card.setAttribute('data-action', 'enterDivineFocusFromCard');
      card.style.cursor = 'zoom-in';
      msgEl.innerHTML = '🌟 카드를 탭하면 상징의 결을 더 깊게 느낄 수 있습니다.';
    });
  }, 2000);
}

function enterDivineFocus(cardEl) {
    if(!cardEl.classList.contains('flipped')) return;
    cardEl.classList.add('divine-focus');
    var overlay = document.getElementById('tarotFocusOverlay');
    if (overlay) overlay.classList.add('active');
}

function exitDivineFocus() {
    var card = document.getElementById('tarotCardEl');
    if(card) card.classList.remove('divine-focus');
    var overlay = document.getElementById('tarotFocusOverlay');
    if (overlay) overlay.classList.remove('active');
}

function enterDivineFocusFromCard(cardEl) {
    if (!cardEl) return;
    enterDivineFocus(cardEl);
}

function streamRitualText(text, targetId, callback) {
  var el = document.getElementById(targetId);
  if (!el) {
    if (callback) callback();
    return;
  }
  var raw = String(text || '');
  var hasHtml = /<[^>]+>/.test(raw);

  // 이전 스트리밍 타이머 취소(동시 실행으로 인한 깨짐 방지)
  if (!window.__ritualStreamTimers) window.__ritualStreamTimers = {};
  if (window.__ritualStreamTimers[targetId]) {
    clearTimeout(window.__ritualStreamTimers[targetId]);
    window.__ritualStreamTimers[targetId] = null;
  }

  // HTML 리딩은 중간 파싱 과정에서 태그가 깨질 수 있으므로 즉시 렌더링한다.
  if (hasHtml) {
    el.innerHTML = raw;
    if (callback) callback();
    return;
  }

  // 순수 텍스트는 코드포인트 단위로 안전 스트리밍(이모지/유니코드 깨짐 방지)
  el.textContent = '';
  var chars = Array.from(raw);
  var i = 0;
  var speed = 34; // ms
  var renderedTail = '';

  function type() {
    if (i < chars.length) {
      var ch = chars[i++];
      el.textContent += ch;
      renderedTail = (renderedTail + ch).slice(-3);
      if (renderedTail === '...') {
        window.__ritualStreamTimers[targetId] = setTimeout(type, 800);
      } else {
        window.__ritualStreamTimers[targetId] = setTimeout(type, speed + Math.random() * 34);
      }
      return;
    }
    window.__ritualStreamTimers[targetId] = null;
    if (callback) callback();
  }

  type();
}

// HTML 구조를 보존하면서 텍스트 노드를 순서대로 타이핑하는 함수 (쓰리카드 스프레드 전용)
function streamRitualHtmlTyped(htmlStr, targetId, onComplete) {
  var container = document.getElementById(targetId);
  if (!container) { if (onComplete) onComplete(); return; }

  if (!window.__ritualStreamTimers) window.__ritualStreamTimers = {};
  if (window.__ritualStreamTimers[targetId]) {
    clearTimeout(window.__ritualStreamTimers[targetId]);
    window.__ritualStreamTimers[targetId] = null;
  }

  // HTML 구조 전체를 먼저 렌더링 (박스/테두리는 즉시 표시, 텍스트만 비움)
  container.innerHTML = htmlStr;

  // 모든 텍스트 노드를 DFS 순서로 수집하고 내용을 비움
  var textEntries = [];
  (function walk(node) {
    for (var i = 0; i < node.childNodes.length; i++) {
      var child = node.childNodes[i];
      if (child.nodeType === 3 && child.textContent.length > 0) {
        textEntries.push({ node: child, full: child.textContent });
        child.textContent = '';
      } else if (child.nodeType === 1) {
        walk(child);
      }
    }
  })(container);

  if (!textEntries.length) { if (onComplete) onComplete(); return; }

  var SPEED = 28; // ms per character
  var ti = 0, ci = 0;

  function type() {
    if (ti >= textEntries.length) {
      window.__ritualStreamTimers[targetId] = null;
      if (onComplete) onComplete();
      return;
    }
    var entry = textEntries[ti];
    var chars = Array.from(entry.full);
    if (ci < chars.length) {
      entry.node.textContent += chars[ci++];
      var tail = entry.node.textContent.slice(-3);
      var delay = (tail === '...') ? 900 : SPEED;
      window.__ritualStreamTimers[targetId] = setTimeout(type, delay);
    } else {
      ti++;
      ci = 0;
      type();
    }
  }

  type();
}

// 구형 함수 대체


/* ═══════════════════════════════════════
   일운 & 월운 엔진
═══════════════════════════════════════ */
function switchFortune(tab, btn){
  var wrapper = btn ? btn.closest('.fortune-tab-wrap') : null;
  var container = wrapper ? wrapper.parentElement : document;
  
  var tabs = container.querySelectorAll('.fortune-tab');
  for(var i = 0; i < tabs.length; i++) {
    tabs[i].classList.remove('active');
  }
  
  var panels = container.querySelectorAll('.fortune-panel');
  for(var p = 0; p < panels.length; p++) {
    panels[p].classList.remove('active');
  }
  
  if(btn) btn.classList.add('active');
  var targetPanel = document.getElementById(tab === 'daily' ? 'dailyPanel' : 'monthlyPanel');
  if(targetPanel) {
    targetPanel.classList.add('active');
  }
}

/* 🔴 야자시(23시대) 정책을 **명시적으로** 넘긴다 — 코어 기본값(shift-day)으로 부르면
   23:00~23:59 의 "오늘 일진"만 하루 밀린다. 이 함수의 값을 덮어쓰는 KASI 경로
   (KasiCalendarService.computeGanjiFromParts)가 날짜를 밀지 않는 keep-day 이고,
   이 함수를 부르는 세 곳(js/share.js · 이 파일의 일·월운 카드 · js/luck-sync-diary.js)이
   전부 그 값과 나란히 쓰이므로 축을 그쪽에 맞춘다.
   🔴 출생 원국의 일주는 반대다 — _cdCivilDayPillar(js/saju-engine.js)가 shift-day 이고
   그것이 코어 기본값이다. 두 축이 다른 것은 이 파일이 정할 문제가 아니라 유파 결정이다. */
function getGanZhiForDate(y,m,d,h){
  try{
    var core=_koreanCalendar();
    var ec=_coreEightChar(y,m,d,h,0,{nightZiPolicy:core.NIGHT_ZI_POLICY.KEEP_DAY});
    return {g:ec.getDayGan(),j:ec.getDayZhi()};
  }catch(e){return null;}
}
function getMonthGanZhi(y,m){
  try{
    var ec=_coreEightChar(y,m,15,12,0);
    return {g:ec.getMonthGan(),j:ec.getMonthZhi()};
  }catch(e){return null;}
}

function analyzeFortuneGZ(gz, p, label){
  if(!gz)return null;
  var dayEl=(GAN[p.d.g]||{}).e||'earth';
  var pw=G_POWER;
  var jg=window.G_JONG;
  var gEl=(GAN[gz.g]||{}).e||'earth';
  var jEl=(JI[gz.j]||{}).e||'earth';

  // ── 퀀텀 명리 엔진: 종격/가종격 우선, 아니면 억부+조후 ──────────────
  var isYong, isGi;
  var allowInseongGiOverride = false;
  if(jg && jg.isJong) {
    // 종격 사주: 지배 오행 or 상생 오행 = 용, 克지배오행 = 기
    isYong = (gEl===jg.dominant||gEl===jg.parEl||jEl===jg.dominant||jEl===jg.parEl);
    isGi   = (gEl===whoControls(jg.dominant)||jEl===whoControls(jg.dominant));
    // 종재격/가종재격: 인성 오행(일간을 生)도 기신
    if(jg.name && jg.name.indexOf('종재격') >= 0 && jg.dayEl) {
      var _inseong = parentOf(jg.dayEl);
      allowInseongGiOverride = !!(
        pw &&
        pw.isStrong &&
        _inseong &&
        pw.yongshin &&
        pw.yongshin.indexOf(_inseong) >= 0
      );
      if(!allowInseongGiOverride && (gEl === _inseong || jEl === _inseong)) isGi = true;
    }
  } else {
    isYong = pw&&(pw.yongshin.indexOf(gEl)>=0||pw.yongshin.indexOf(jEl)>=0);
    isGi   = pw&&(pw.kijishin.indexOf(gEl)>=0||pw.kijishin.indexOf(jEl)>=0);
  }

  // ── 럭키 오행: 종격이면 지배 오행, 아니면 용신 ──────────────────────
  var luckyEl;
  if(jg && jg.isJong) {
    luckyEl = jg.dominant;
  } else {
    luckyEl = pw&&pw.yongshin&&pw.yongshin.length>0 ? pw.yongshin[0] : 'earth';
  }

  // 십성은 아래 충/합 안내문에서도 쓰이므로 사용 지점보다 먼저 산출한다.
  // (과거 var 호이스팅으로 수화기제 안내문이 'undefined·undefined'로 출력되던 자리)
  var gGod=getTenGod(p.d.g,gz.g);
  var jGod=getTenGod(p.d.g,gz.j);

  var natalBranches=[p.y.j,p.m.j,p.d.j,p.h.j];
  var checkSet=natalBranches.concat([gz.j]);
  var hyungAlerts=[];
  var ISS=['寅','巳','申'];
  var UMM=['丑','戌','未'];
  var hasSamHyung=ISS.every(function(c){return checkSet.indexOf(c)>=0});
  var hasUmmHyung=UMM.every(function(c){return checkSet.indexOf(c)>=0});
  if(hasSamHyung)hyungAlerts.push('인사신(寅巳申) 삼형 — 세 지지가 함께 작용합니다. 일정·역할의 마찰을 살피되 사고나 수술을 예고하는 것으로 해석하지 않습니다.');
  if(hasUmmHyung)hyungAlerts.push('축술미(丑戌未) 삼형 — 책임이나 고집이 맞부딪히는 상황인지 살피고 역할의 경계를 조율하세요.');
  if(checkSet.indexOf('寅')>=0&&checkSet.indexOf('巳')>=0&&!hasSamHyung)hyungAlerts.push('인사(寅巳) 형 — 인간관계 마찰 주의');
  if(checkSet.indexOf('子')>=0&&checkSet.indexOf('卯')>=0)hyungAlerts.push('자묘(子卯) 형 — 관계의 거리와 예절에 대한 기대가 다른지 확인하고 말과 약속을 정리하세요.');

  var chungAlerts=[];
  var pairs=[['子','午'],['丑','未'],['寅','申'],['卯','酉'],['辰','戌'],['巳','亥']];
  pairs.forEach(function(pr){
    if((gz.j===pr[0]&&natalBranches.indexOf(pr[1])>=0)||(gz.j===pr[1]&&natalBranches.indexOf(pr[0])>=0)){
      chungAlerts.push(pr[0]+pr[1]+'충(沖) — 원국과 운의 지지가 충을 이룹니다. 해당 궁위의 역할과 생활 환경을 함께 살피며 바뀐 일정이나 관계의 조건을 점검하세요. 충만으로 손실이나 성취를 확정하지 않습니다.');
    }
  });
  var ganPairs=[['甲','庚'],['乙','辛'],['丙','壬'],['丁','癸']];
  var natalGans=[p.y.g,p.m.g,p.d.g,p.h.g];
  ganPairs.forEach(function(pr){
    if((gz.g===pr[0]&&natalGans.indexOf(pr[1])>=0)||(gz.g===pr[1]&&natalGans.indexOf(pr[0])>=0)){
      chungAlerts.push(pr[0]+pr[1]+'충(沖) — 천간의 방향이 맞서는 관계입니다. 각 글자의 십성, 통근과 월령을 함께 보며 책임이나 표현 방식의 조율이 필요한지 살피세요.');
    }
  });

  var JIHE={'子':'丑','丑':'子','寅':'亥','亥':'寅','卯':'戌','戌':'卯','辰':'酉','酉':'辰','巳':'申','申':'巳','午':'未','未':'午'};
  var heInfo=null;
  if(JIHE[gz.j]&&natalBranches.indexOf(JIHE[gz.j])>=0)heInfo=gz.j+JIHE[gz.j]+'합(合) — 두 지지가 연결됩니다. 합화 여부와 유불리는 월령·통근·다른 합충을 함께 살펴야 합니다.';

  var EL_K_LOCAL={wood:'목(木)',fire:'화(火)',earth:'토(土)',metal:'금(金)',water:'수(水)'};

  var incomingEls=[];
  [gEl,jEl].forEach(function(e){
    if(!e) return;
    if(incomingEls.indexOf(e)===-1) incomingEls.push(e);
  });

  var baseGiEls=[];
  if(jg && jg.isJong){
    var _ctrl = whoControls(jg.dominant);
    if(_ctrl) baseGiEls.push(_ctrl);
    if(jg.name && jg.name.indexOf('종재격') >= 0 && jg.dayEl) {
      var _inseongEl = parentOf(jg.dayEl);
      if(_inseongEl && !allowInseongGiOverride) baseGiEls.push(_inseongEl);
    }
  } else if(pw && pw.kijishin && pw.kijishin.length){
    baseGiEls = pw.kijishin.slice();
  }
  baseGiEls = baseGiEls.filter(function(e,idx,arr){ return !!e && arr.indexOf(e)===idx; });

  var overlappedGiEls = incomingEls.filter(function(e){ return baseGiEls.indexOf(e)>=0; });
  var incomingElText = incomingEls.length
    ? incomingEls.map(function(e){ return EL_K_LOCAL[e] || e; }).join('·')
    : '미상';
  var overlappedGiText = overlappedGiEls.length
    ? overlappedGiEls.map(function(e){ return EL_K_LOCAL[e] || e; }).join(', ')
    : (baseGiEls.length
      ? baseGiEls.map(function(e){ return EL_K_LOCAL[e] || e; }).join(', ')
      : '산출값 없음');

  var els=['wood','fire','earth','metal','water'];
  var counts=G_NATAL?G_NATAL.counts:{wood:0,fire:0,earth:0,metal:0,water:0};
  // luckyEl은 함수 상단에서 이미 선언 (종격/가종격 우선)
  var LUCKY_BRAND={
    wood:{color:'초록·민트',material:'리넨·코튼',item:'그린 스카프나 에코백',action:'산책·식물 키우기',desc:'목(木) 기운 보충으로 성장 에너지를 충전하는 날입니다.'},
    fire:{color:'레드·코랄',material:'벨벳·새틴',item:'붉은 립스틱 또는 포인트 네일',action:'밝은 조명 아래 사교 활동',desc:'화(火) 기운을 더해 표현력과 존재감을 높이는 날입니다.'},
    earth:{color:'카멜·베이지·머스터드',material:'스웨이드·울',item:'카멜 코트나 테라코타 소품',action:'집 정리·건강식 챙기기',desc:'토(土) 기운 보충으로 안정감과 신뢰감을 높이는 날입니다.'},
    metal:{color:'화이트·실버·그레이',material:'메탈릭 소재·테일러드 원단',item:'메탈 시계 또는 실버 액세서리',action:'규칙적 루틴·계약 검토',desc:'금(金) 기운을 더해 냉철함과 날카로운 판단력을 살리는 날입니다.'},
    water:{color:'네이비·블랙·딥블루',material:'실크·광택 소재',item:'딥네이비 니트 또는 광택 백',action:'명상·독서·음악 감상',desc:'수(水) 기운 보충으로 통찰력과 깊이 있는 감수성을 활짝 열어주는 날입니다.'}
  };
  var lb=LUCKY_BRAND[luckyEl]||LUCKY_BRAND.earth;

  var grade,icon,batteryPercent=50;
  if(hyungAlerts.length>0||chungAlerts.length>0){
    if((hyungAlerts.length+chungAlerts.length)>=2){grade='주의 ⚠️';icon='🌧️';batteryPercent=20;}
    else{grade='보통 🙂';icon='⛅';batteryPercent=45;}
  }else if(isYong){grade='길운 🌟';icon='☀️';batteryPercent=85;}
  else if(isGi){grade='조심 🛡️';icon='🌥️';batteryPercent=30;}
  else{grade='무난 🍀';icon='🌤️';batteryPercent=60;}

  var adviceItems=[];
  if(isGi){
    adviceItems.push({
      type:'warn',
      title:_sajuQuantumText("sq_2677_prop_title"),
      bodyNeo:'오늘 기운('+incomingElText+')은 원국에서 주의할 오행('+overlappedGiText+')과 겹쳐. 이미 맡은 일부터 세어 보고, 오늘 할 수 있는 만큼만 남겨 봐.',
      body:'오늘 들어오는 기운('+incomingElText+')이 원국의 주의 오행 '+overlappedGiText+'와(과) 겹칩니다. 원국의 균형을 더 치우치게 하는지 살필 대목입니다. 일정과 책임이 과도해진 부분이 있는지 확인하고 감당할 범위를 정하세요.'
    });
  }else if(isYong){
    adviceItems.push({type:'good',title:_sajuQuantumText("sq_2681_prop_title"),body:'오늘 들어오는 '+gGod+'·'+jGod+' 기운이 보완 후보로 분류된 오행과 연결됩니다. 준비해 온 일을 점검할 계기로 삼되, 계약이나 금전 결정은 실제 조건과 자료로 판단하세요.'});
  }
  hyungAlerts.forEach(function(h){
    adviceItems.push({type:'warn',title:'🔺 형살 발생 — '+h.split(' — ')[0],body:h.split(' — ')[1]||h});
  });
  chungAlerts.forEach(function(c){
    adviceItems.push({type:'warn',title:'💢 충(沖) — '+c.split(' — ')[0],body:c.split(' — ').slice(1).join(' — ')});
  });
  if(heInfo)adviceItems.push({type:'good',title:_sajuQuantumText("sq_2689_prop_title"),body:heInfo,bodyNeo:gz.j+JIHE[gz.j]+'합(合) — 두 지지가 이어져. 이 합이 어떻게 작용하는지는 월령·통근·다른 합충까지 같이 봐야 해.'});

  var LUCKY_TIPS={
    wood:{color:'초록·민트 계열',action:'동쪽 방향 외출, 나무·식물과 가까이'},
    fire:{color:'붉은·주황 계열',action:'남쪽 방향 활동, 밝은 장소에서 미팅'},
    earth:{color:'노란·카멜 계열',action:'중앙·정남향 공간 활용, 규칙적 식사'},
    metal:{color:'흰·실버 계열',action:'서쪽 방향 외출, 명확한 계획 수립'},
    water:{color:'파란·남색 계열',action:'북쪽 방향 활동, 물가·조용한 공간'}
  };
  var lt=(pw&&pw.yongshin&&pw.yongshin.length>0)?LUCKY_TIPS[pw.yongshin[0]]||LUCKY_TIPS.earth:LUCKY_TIPS.earth;

  return{grade:grade,icon:icon,gz:gz,gGod:gGod,jGod:jGod,gEl:gEl,jEl:jEl,
    adviceItems:adviceItems,lt:lt,lb:lb,luckyEl:luckyEl,label:label,batteryPercent:batteryPercent};
}
// 2026-10-13: 네오 모드(neo-mode)는 이제 다크 테마일 뿐이고 풀이 페르소나는 늘 연이다.
function isNeoSajuModeActive() {
  return false;
}

function buildFortuneHTML(res, p){
  if(!res)return '<p class="fr-row-body">데이터를 불러올 수 없습니다.</p>';
  var isNeoSaju = isNeoSajuModeActive();
  var TSADVICE=isNeoSaju?{
    '비견':'독립 판단력 MAX. 타인 의견 묻지 말고 직접 결정해서 직접 책임져라.',
    '겁재':'경쟁심 과열 경보. 충동 지출·투기 베팅은 지금 즉시 금지.',
    '식신':'창의 에너지 고조. 아이디어를 실행으로 전환하는 데만 집중해라.',
    '상관':'말이 독이 되는 날이다. 계약서·공식 발언은 세 번 검토 후 내보내라.',
    '편재':'큰 기회 = 큰 그림자 파동다. 검증된 소규모부터 잡아라. 욕심은 금물.',
    '정재':'실무 정확도가 극대화된다. 수입·지출 데이터를 지금 당장 정리해라.',
    '편관':'압박이 오는 날이다. 도망가면 신뢰를 잃고 버티면 인정을 얻는다. 선택해라.',
    '정관':'법·공식 절차 처리 최적 타이밍. 책임감을 피하지 마라.',
    '편인':'직관이 데이터보다 앞서는 날. 감이 오면 즉시 실행해라.',
    '정인':'학습·분석·연구 효율 MAX. 윗사람 조언을 구하는 게 최선의 천기가다.'
  }:{
    '비견':'오늘은 독자적 판단 능력이 올라갑니다. 혼자 결정해도 좋습니다.',
    '겁재':'경쟁심이 강해지는 날. 충동 지출·도박성 결정 금지.',
    '식신':'창의력과 즐거움이 높아집니다. 새로운 아이디어를 실행하세요.',
    '상관':'말이 앞서는 날. 계약서·발언 신중히. 예술·발표엔 최적.',
    '편재':'큰 기회와 큰 변동성이 공존합니다. 작은 것부터 잡으세요.',
    '정재':'꼼꼼한 실무 처리에 집중. 수입·저축 점검 날로 적격.',
    '편관':'압박감이 오지만 이겨내면 신뢰를 얻는 날.',
    '정관':'책임과 명예가 강조됩니다. 법적 서류·공식 절차 처리 적기.',
    '편인':'직관이 뛰어난 날. 메모·기억보다 행동으로 옮기세요.',
    '정인':'학습·독서·연구 최적일. 윗사람 도움 받기 좋은 날.'
  };
  var gAdv=TSADVICE[res.gGod]||'';
  var jAdv=TSADVICE[res.jGod]||'';

  function _toTagWord(v){
    return String(v || '').replace(/[()·\-]/g,'').replace(/\s+/g,'').slice(0,8);
  }
  function _softenText(v){
    return String(v || '')
      .replace(/천간|지지|기신|용신|충·형|형살|입묘|십성|관재구설/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  var moodTag = (res.batteryPercent>=80)?'가속모드':(res.batteryPercent>=60?'균형모드':'슬로우모드');
  var elementTag = _toTagWord(EL_K[res.luckyEl] || '밸런스');
  var actionTag = _toTagWord(res.lt && res.lt.action ? res.lt.action.split(',')[0] : '루틴업');
  var keywordLine = '#'+moodTag+' #'+elementTag+' #'+actionTag;

  var scoreMood = (res.batteryPercent>=80)
    ? '오늘은 집중력 스위치가 제대로 켜진 날이에요. 해야 할 일 하나만 잡아도 성과가 빠르게 보여요. 🚀'
    : (res.batteryPercent>=60)
      ? '오늘은 감정과 현실 감각이 비교적 안정적이에요. 무리해서 몰아치기보다, 페이스를 고르게 가져가면 좋아요. 🌿'
      : '오늘은 마음 배터리를 먼저 챙기는 게 이득이에요. 속도를 낮추면 오히려 실수가 줄고 관계도 편안해져요. ☕';

  var mbtiHint = '';
  if(res.gGod==='비견' || res.jGod==='비견') mbtiHint = '오늘의 당신은 "혼자 해결하면 속 시원한" 독립형 모드에 가까워요. 😎';
  else if(res.gGod==='식신' || res.jGod==='식신' || res.gGod==='상관' || res.jGod==='상관') mbtiHint = '오늘의 당신은 "아이디어가 자꾸 튀는" 크리에이터 모드예요. ✍️';
  else if(res.gGod==='정재' || res.jGod==='정재' || res.gGod==='편재' || res.jGod==='편재') mbtiHint = '오늘의 당신은 "현실 체크 빠른" 실전형 모드로 흐릅니다. 💼';
  else mbtiHint = '오늘의 당신은 "관계 온도와 효율을 같이 보는" 밸런서 모드예요. 🤝';

  var tips = [];
  if(gAdv) tips.push(_softenText(gAdv));
  if(jAdv) tips.push(_softenText(jAdv));
  (res.adviceItems || []).forEach(function(a){
    if(tips.length >= 3) return;
    var t = _softenText(a.body || '');
    if(t) tips.push(t);
  });
  while(tips.length < 2){
    tips.push('중요한 메시지는 보내기 전에 한 번 더 읽고 보내세요. 오해 방지 효과가 큽니다. ✨');
  }
  tips = tips.slice(0,3);

  var html='';
  html+='<div class="fr-summary">';
  html+='<div class="fr-summary-icon">'+res.icon+'</div>';
  html+='<div class="fr-summary-content">';
  html+='<div class="fr-summary-grade">'+res.label+' · '+res.grade+'</div>';
  html+='<div class="fr-summary-desc">오늘의 핵심 흐름을 쉬운 말로 재해석했어요.</div>';
  html+='<div class="fr-battery-gauge"><div class="fr-battery-fill" style="width:'+(res.batteryPercent||50)+'%"></div></div>';
  html+='<div class="fr-battery-label">에너지 게이지 '+res.batteryPercent+'%</div>';
  html+='</div>';
  html+='</div>';

  html+='<div class="fr-row fr-good"><div class="fr-row-title">오늘의 핵심 키워드</div>';
  html+='<div class="fr-row-body" style="font-weight:700;">'+keywordLine+'</div></div>';

  html+='<div class="fr-row"><div class="fr-row-title">별들이 전하는 한마디</div>';
  html+='<div class="fr-row-body">'+scoreMood+' '+mbtiHint+'</div></div>';

  html+='<div class="fr-row"><div class="fr-row-title">이건 꼭 챙기세요!</div>';
  html+='<div class="fr-row-body"><ul style="margin:0;padding-left:18px;line-height:1.75;">';
  tips.forEach(function(t){ html+='<li>'+t+'</li>'; });
  html+='</ul></div></div>';

  html+='<div class="lucky-brand-box"><div class="lucky-brand-title">행운의 부스터</div>';
  html+='<p style="font-size:.8rem;color:#666;line-height:1.65;margin-bottom:10px">작은 분위기 전환이 오늘 운의 체감을 끌어올려요. 가볍게 적용해보세요. ✨</p>';
  html+='<div class="lucky-brand-items">';
  html+='<div class="lucky-brand-item"><strong>🎨 행운 컬러</strong>'+res.lb.color+'</div>';
  html+='<div class="lucky-brand-item"><strong>📍 행운 장소/방향</strong>'+res.lt.action+'</div>';
  html+='<div class="lucky-brand-item"><strong>🍀 오늘의 한 끗</strong>'+res.lb.item+'</div>';
  html+='<div class="lucky-brand-item"><strong>🧩 무드 세팅</strong>'+res.lb.material+'</div>';
  html+='</div></div>';

  return html;
}

function elColor(e){
  return {wood:'#C8E6C9',fire:'#FFCDD2',earth:'#FFE082',metal:'#CFD8DC',water:'#BBDEFB'}[e]||'#eee';
}

async function renderDailyMonthlyFortune(p){
  /* 사주 묶음(saju_lifetime_bundle) 안의 카드다. 묶음이 닫혀 있거나 권한 조회가 실패하면 아무것도 만들지 않는다. */
  try{if(!(window.cdIsFreeFortuneFeatureKey&&window.cdIsFreeFortuneFeatureKey('saju_daily_reading'))&&!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isOpen())){try{window.CdSajuBundleOffer&&window.CdSajuBundleOffer.clearCards('bundle');}catch(_clearErr){}return;}}catch(_bundleGuardErr){return;}
  var card=document.getElementById('dailyMonthlyCard');
  if(!card)return;
  card.style.display='block';
  var today=new Date();
  var ty=today.getFullYear(),tm=today.getMonth()+1,td=today.getDate(),th=today.getHours();

  var dayGZ=getGanZhiForDate(ty,tm,td,th);
  var monGZ=getMonthGanZhi(ty,tm);

  try {
    var todayCtx = await resolveKasiDateContextSafe({
      calendarType: 'solar',
      year: ty,
      month: tm,
      day: td,
      hour: th,
      minute: today.getMinutes(),
      second: today.getSeconds(),
      latitude: (window._astroBirth && window._astroBirth.lat) || 37.5665,
      longitude: (window._astroBirth && window._astroBirth.lon) || 126.9780,
      tzOffsetHours: (window._astroBirth && window._astroBirth.tz != null) ? window._astroBirth.tz : 9
    }, { setCurrent: false });

    if (todayCtx && todayCtx.ganji) {
      var dayPair = parseKasiGanjiPair(todayCtx.ganji.day);
      var monthPair = parseKasiGanjiPair(todayCtx.ganji.month);
      if (dayPair) dayGZ = dayPair;
      if (monthPair) monGZ = monthPair;
    }
  } catch (e) {
    console.warn('[Fortune] KASI day/month context fallback:', e);
  }

  var dayRes=analyzeFortuneGZ(dayGZ,p,'오늘 일진');
  var monRes=analyzeFortuneGZ(monGZ,p,'이달 월운');

  document.getElementById('dailyPanel').innerHTML=buildFortuneHTML(dayRes,p);
  document.getElementById('monthlyPanel').innerHTML=buildFortuneHTML(monRes,p);
  if(window.SajuReadingPresentation)window.SajuReadingPresentation.setDaily(dayRes,monRes);
  card.style.display='block';
}

function renderLetter(p){
  /* 사주 묶음(saju_lifetime_bundle) 안의 카드다. 닫힘이면 만들지 않는다. */
  try{if(!(window.cdIsFreeFortuneFeatureKey&&window.cdIsFreeFortuneFeatureKey('saju_daily_reading'))&&!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isOpen())){try{window.CdSajuBundleOffer&&window.CdSajuBundleOffer.clearCards('bundle');}catch(_clearErr){}return;}}catch(_bundleGuardErr){return;}
  if (window.SajuReadingPresentation) return window.SajuReadingPresentation.render('letter');
  var isNeoSaju = isNeoSajuModeActive();
  var pw=G_POWER,jg=G_JONG;
  var dayEl=(GAN[p.d.g]&&GAN[p.d.g].e)||'earth';
  var dg=p.d.g;
  var dayAnimal=(JI[p.d.j]||{}).a||'';
  var y=new Date().getFullYear();

  var ganLetter={
    '甲':'하늘을 향해 자라는 큰 나무처럼, 어떤 폭풍도 당신의 뿌리를 뽑을 수 없어요. 굵은 나이테를 쌓듯, 매년의 경험이 당신을 더 깊고 강하게 만들어갑니다. 태풍이 지나간 뒤의 나무가 가장 뿌리가 깊듯이, 힘든 시간이 당신을 가장 단단한 사람으로 만들어주고 있다는 걸 기억해주세요. 당신이 서 있는 그 자리가 곧 숲의 중심이 됩니다.',
    '乙':'작은 풀꽃이 바위 틈을 비집고 피어나듯, 당신은 어떤 곳에서도 살아남는 놀라운 생명력이 있어요. 유연함 자체가 당신의 가장 강한 힘입니다. 세상은 강한 바람에 거대한 나무가 부러지는 것을 보지만, 연약한 풀은 바람에 몸을 맡긴 뒤 다시 일어나죠. 당신의 부드러움은 결코 약함이 아니에요. 그것은 어떤 시련도 통과해내는 가장 지혜로운 생존 천기입니다.',
    '丙':'당신은 태양이에요. 스스로 빛을 만들어내는 유일한 존재. 당신이 방에 들어오면 공기가 달라지는 걸 느끼는 사람들이 분명 있습니다. 그 빛을 아끼지 마세요. 가끔 구름이 태양을 가리는 날도 있겠지만, 태양이 사라진 적은 한 번도 없었어요. 당신의 밝음이 지치는 순간이 오더라도, 그건 잠시 에너지를 충전하는 시간일 뿐이에요. 곧 다시 환하게 빛날 당신을 연이는 믿고 있습니다.',
    '丁':'촛불 하나가 어둠을 밝히듯, 당신의 따뜻함은 소리 없이 주변을 환하게 합니다. 크게 빛나려 애쓰지 않아도 괜찮아요. 당신의 온기는 이미 누군가에게 전해지고 있으니까요. 추운 밤, 작은 촛불 하나가 얼마나 큰 위안이 되는지 아시죠? 당신이 바로 그런 존재예요. 화려하게 타오르지 않아도, 당신의 고요한 불빛 곁에서 많은 사람들이 눈물을 닦고 다시 일어설 용기를 얻고 있답니다.',
    '戊':'높고 웅장한 산처럼, 당신은 그냥 존재하는 것만으로 주변에 안도감을 줍니다. 모든 사람이 빠르게 달릴 때, 당신처럼 묵직하게 중심을 잡아주는 사람이 필요합니다. 산은 스스로 움직이지 않지만, 모든 길은 결국 산을 향해 나 있어요. 때로는 당신의 무뚝뚝함이 오해를 받을 수 있지만, 진짜 위기가 왔을 때 모두가 기대는 건 바로 당신 같은 사람이라는 걸 잊지 마세요.',
    '己':'비옥한 흙처럼 당신은 씨앗을 품고 꽃을 피워냅니다. 당신이 베푼 것들은 절대 허공에 사라지지 않아요. 언젠가 반드시 아름다운 열매로 돌아옵니다. 세상에서 가장 화려한 꽃도, 가장 달콤한 과일도 전부 흙에서 태어났어요. 당신은 남들의 성공 뒤에 숨은 가장 소중한 토양 같은 존재입니다. 스스로를 평범하다고 여기지 마세요. 모든 기적은 당신 같은 사람의 품에서 시작되니까요.',
    '庚':'거친 원석이 갈고 닦여 세상에서 가장 빛나는 보석이 되듯, 당신의 상처와 시련은 모두 당신을 더 단단하게 만드는 과정이었어요. 쇠는 불 속에서 두들겨 맞아야 명검이 되듯이, 당신이 겪은 고통의 모든 순간이 지금의 칼날같은 강인함이 된 거예요. 세상이 아무리 때려도 부러지지 않는 당신의 의지는, 그 어떤 보석보다도 값지답니다.',
    '辛':'섬세하게 세공된 보석처럼, 당신이 만들어내는 것들에는 남다른 빛이 있어요. 불완전한 채로도 빛나는 당신을 있는 그대로 사랑해주세요. 다이아몬드가 빛을 내려면 수만 번의 연마가 필요하듯이, 당신의 예민함은 세상을 더 아름답게 바라보는 렌즈예요. 때로 그 예민함이 당신을 아프게 하겠지만, 바로 그 감성 덕분에 당신은 남들이 보지 못하는 아름다움을 포착할 수 있는 거랍니다.',
    '壬':'깊고 넓은 강처럼, 당신의 내면에는 헤아릴 수 없는 지혜가 흐릅니다. 막히면 돌아가고, 낮으면 채우고 — 그 지혜로운 유연함이 결국 당신을 먼 곳까지 데려다줄 거예요. 강은 바위를 만나도 화내지 않아요. 조용히 돌아가거나, 오랜 시간에 걸쳐 바위를 깎아내죠. 당신에게도 그런 묵직한 힘이 있어요. 지금 당장 답이 보이지 않아도 괜찮아요. 물은 결국 바다에 닿으니까요.',
    '癸':'이슬처럼 맑고 조용한 당신은, 소리 없이 세상에 촉촉함을 줍니다. 이슬이 없으면 새벽 꽃들이 살아남지 못하듯, 당신 같은 사람이 세상에 꼭 필요합니다. 아침 햇살에 이슬이 반짝이는 순간, 세상에서 가장 작은 물방울이 가장 아름다운 빛을 만들어내잖아요. 당신의 섬세한 마음이 때로는 짐이 될 수 있지만, 바로 그 마음 덕분에 당신 곁의 사람들은 세상의 온기를 느끼고 있답니다.'
  };

  var neoGanLetter={
    '甲':'꼿꼿한 큰 나무. 부러질지언정 굽히지 않는 그 똥고집이 당신의 무기이자 독이다. 남의 말 좀 처듣고, 부러지기 전에 타협하는 법도 배워라. 근데 솔직히 말하면, 그 뻣뻣한 자존심이 당신을 여기까지 데리고 온 것도 사실이다. 문제는 적과 아군을 구분 못 하고 모든 바람에 맞서 버틴다는 거다. 바람의 방향을 읽어라. 순풍일 때는 그냥 타면 된다.',
    '乙':'끈질긴 잡초. 아무리 밟아도 기어코 살아남는 생명력이 있다. 유연하게 여기저기 붙어먹는 게 흉이 아니라 당신의 진짜 생존 무기임을 인정해라. 그런데 말이다, 기대는 건 좋은데 기대면서 뿌리도 같이 내려야지. 기대기만 하면 상대가 쓰러질 때 같이 넘어간다. 당신의 유연함은 생존 본능이다. 거기에 자기만의 중심을 하나 세워라. 그러면 무적이다.',
    '丙':'오지랖 넓은 태양. 당신이 주인공이어야 직성이 풀리지? 나대는 만큼 앞가림을 제대로 해야 욕을 안 먹는다. 쓸데없이 남의 일에 불 질러놓지 말고 네 인생이나 태워라. 근데 알아야 할 게 있다. 사람들이 당신한테 짜증내는 건 당신이 밝아서가 아니라, 타이밍을 모르기 때문이다. 밤에 태양이 뜨면 잠을 못 자잖아. 적재적소에 빛나는 법을 배워라. 그러면 당신은 진짜 무대의 주인이 된다.',
    '丁':'변덕스러운 촛불. 밤엔 분위기 잡지만 바람만 불면 꺼질 듯 징징댄다. 그 놈의 감정 기복 좀 줄이고, 속으로 쌓아둔 화를 생산적인 데에 풀어라. 그러나 인정할 건 인정하자. 어둠 속에서 유일하게 빛나는 건 당신이다. 태양이 비추지 않는 시간에, 사람들 곁을 지키는 건 당신 같은 작은 불꽃이다. 흔들려도 꺼지지 않는 법만 배워라. 당신의 불빛을 기다리는 사람이 분명 있다.',
    '戊':'속 좁고 무미건조한 태산. 가만히 있으면 중간은 가지만 가끔 속에서 용암 터지듯 욱하면 답이 없다. 똥고집 부리며 길막 그만하고 남들 지나갈 길 좀 터줘라. 하지만 인정하마. 남들이 다 도망칠 때 끝까지 남아서 자리를 지키는 건 당신 아니면 할 수 있는 놈이 없다. 산이 움직이면 지진이잖아. 당신은 움직이지 않는 게 최고의 천기가다. 다만 어디를 지킬지는 똑똑하게 골라라.',
    '己':'이해득실 따지는 논밭. 남 챙겨주는 척하지만 속으로는 계산기 존나게 두들기고 있다. 그 계산적인 태도가 나쁜 게 아니니, 쿨한 척하지 말고 확실하게 받아낼 건 받아내라. 사실 당신의 그 실속있는 성향이 주변 사람들 밥줄을 지켜주고 있다는 거 알아? 당신이 계획 안 세우면 다 굶는다. 이기적인 게 아니라 현실적인 거다. 그 현실감각에 자부심을 가져라.',
    '庚':'다듬어지지 않은 원석. 치고받고 깨져야 사람 구실 하는 팔자다. 온실 속 화초처럼 살 생각 버려라. 시련 피하다간 평생 쓸모없는 돌덩어리로 남을 거다. 그런데 당신, 지금까지 부서지지 않고 여기 서 있잖아. 그게 증거다. 당신은 생각보다 단단한 놈이다. 더 맞아도 부서지지 않는다. 아파도 멈추지 않는 그 뚝심이 결국 당신을 명검으로 만들 거다.',
    '辛':'예민보스 보석. 남들이 몰라주면 서운해 미치겠지? 완벽주의 콤플렉스는 네 정신건강만 파먹는다. 적당히 타협하고 남의 시선에 목매는 짓 좀 그만둬라. 하지만 이건 알아둬라. 당신의 그 까탈스러운 기준 때문에 당신이 만든 모든 것에는 남다른 품격이 있다. 세상은 대충 사는 사람으로 넘쳐나지만, 당신처럼 끝까지 완벽을 추구하는 놈이 결국 역사에 이름을 남긴다.',
    '壬':'속을 알 수 없는 큰 물. 음흉하게 속내 다 숨기고 뒤에서 판 짜는 데 능하다. 가끔 그 물이 범람하면 걷잡을 수 없으니, 혼자 음침하게 삭히지 말고 적당히 표출해라. 그런데 당신의 그 깊이감을 모르는 멍청이들이 당신을 얕보는 거다. 바다는 겉만 보고 평화로워 보이지만, 그 밑에는 상상도 못할 힘이 있다. 적당한 타이밍에 그 저력을 보여줘라.',
    '癸':'요령 좋은 이슬비. 겉으로는 조용하고 약해 보이지만, 실속은 다 챙기는 영악한 구석이 있다. 그 영악함을 무기로 삼아라. 굳이 착한 척할 필요 없다. 그리고 하나 더. 이슬비가 바위를 뚫는 거 봤지? 한 방에 부수는 게 아니라 매일 조금씩, 끈질기게. 당신의 무기는 한 방이 아니라 꾸준함이다. 조급해하지 마라. 당신은 시간의 편에 서 있는 사주다.'
  };

  var animalLetter={
    '쥐':'쥐 일주를 가진 당신은 민첩하고 총명합니다. 작은 기회도 놓치지 않는 예리함이 있어요. 어두운 곳에서도 길을 찾아내는 놀라운 감각이 있죠. 세상이 복잡해질수록 당신의 빠른 판단력이 빛을 발합니다. 다만, 가끔은 속도를 줄이고 주변을 둘러보세요. 빠르게 달려온 만큼, 잠시 쉬어가는 것도 현명한 천기가니까요. 🐭',
    '소':'소 일주를 가진 당신은 묵묵히 자기 자리를 지키는 힘이 있습니다. 느리지만 결코 멈추지 않는 사람이에요. 세상이 빠른 결과만 요구할 때, 당신의 꾸준함은 오히려 가장 값진 자산이 됩니다. 한 걸음 한 걸음 밟은 땅이 결국 가장 넓은 영토가 될 거예요. 지금 보이지 않는 성과에 조급해하지 마세요. 당신의 인내는 반드시 보상받습니다. 🐄',
    '호랑이':'호랑이 일주를 가진 당신은 용감하고 패기가 넘칩니다. 두려움보다 도전이 먼저인 사람이에요. 그 넘치는 용기가 때로는 무모해 보일 수 있지만, 세상을 바꾼 건 항상 무모한 사람들이었어요. 다만 등 뒤를 지켜주는 사람들의 존재도 가끔 느껴보세요. 혼자 달려가는 호랑이도 멋지지만, 함께 가는 호랑이는 무적이니까요. 🐯',
    '토끼':'토끼 일주를 가진 당신은 부드럽고 섬세하지만, 그 안에 놀라운 기민함이 숨어있어요. 위험을 본능적으로 감지하고, 가장 안전한 길을 찾아내는 직감이 탁월합니다. 사람들은 당신의 여린 모습만 보지만, 생존력만큼은 그 누구보다 강하다는 걸 연이는 알고 있어요. 당신의 섬세함이 짐이 되는 날에는 잠시 쉬어가도 괜찮아요. 🐰',
    '용':'용 일주를 가진 당신은 타고난 카리스마가 있습니다. 어디서든 주목받는 존재감이 있어요. 하늘을 나는 꿈을 꾸는 모든 사람들의 마음속에 당신 같은 용이 살고 있죠. 당신이 품은 큰 꿈이 때로는 현실의 벽 앞에서 좌절할 수 있지만, 기억하세요 — 용은 비바람을 만나야 비로소 하늘로 올라갑니다. 폭풍이 당신의 날개를 달아주고 있는 거예요. 🐉',
    '뱀':'뱀 일주를 가진 당신은 깊고 신비로운 지혜를 품고 있어요. 느리게 움직이지만 정확하게 핵심을 꿰뚫습니다. 사람들은 당신의 조용한 겉모습만 보지만, 그 안에서 얼마나 치밀하게 세상을 분석하고 있는지 모릅니다. 당신의 직감을 믿으세요. 당신이 느끼는 그 미묘한 감각은 결코 틀린 적이 없으니까요. 🐍',
    '말':'말 일주를 가진 당신은 활동적이고 자유로운 영혼입니다. 달릴 때 가장 아름답게 빛나는 사람이에요. 바람을 가르며 들판을 내달리는 야생마처럼, 당신에게는 누구도 가둘 수 없는 자유의 에너지가 있어요. 가끔 지칠 때는 잠시 풀밭에 누워 쉬어도 괜찮아요. 충분히 쉰 뒤에 다시 달리면 그때의 속도는 이전보다 더 빠를 테니까요. 🐴',
    '양':'양 일주를 가진 당신은 부드러운 감수성과 예술적 기질을 타고났어요. 그 온화함이 주변을 편안하게 합니다. 당신은 세상의 아름다움을 누구보다 깊이 느끼는 사람이에요. 그 감수성이 때로는 상처가 되기도 하지만, 바로 그 마음이 세상에 따스한 양털 담요 같은 위안을 선물하고 있답니다. 당신의 여린 마음을 감추지 마세요. 그것이 당신의 가장 큰 매력이에요. 🐑',
    '원숭이':'원숭이 일주를 가진 당신은 재치와 유머가 넘칩니다. 어떤 상황에서도 돌파구를 찾아내는 창의력이 있어요. 사람들은 당신 곁에서 웃음을 잃지 않죠. 당신의 재치는 단순한 유머가 아니라, 세상의 본질을 꿰뚫는 지혜에서 나오는 거예요. 그 밝은 에너지가 지치는 날에는 혼자만의 시간도 꼭 가져주세요. 재충전한 당신은 더 빛깔 있는 웃음을 선사할 테니까요. 🐵',
    '닭':'닭 일주를 가진 당신은 정확하고 완벽을 추구하는 성향이 있어요. 세심한 눈으로 남들이 보지 못하는 것을 봅니다. 남보다 먼저 새벽을 알리는 닭처럼, 당신에게는 시대를 앞서가는 예리한 안목이 있어요. 가끔 그 높은 기준이 자신을 압박할 수 있지만, 100점이 아니어도 당신은 이미 충분히 잘하고 있다는 것을 잊지 마세요. 🐔',
    '개':'개 일주를 가진 당신은 충실하고 의리가 강합니다. 한번 마음을 준 사람을 끝까지 지키는 힘이 있어요. 세상에서 가장 순수한 충성심을 가진 존재가 바로 당신이에요. 다만, 그 의리를 자신에게도 돌려주세요. 남을 지키느라 정작 자기 자신은 챙기지 못하고 있지 않나요? 가장 먼저 지켜야 할 사람은 바로 당신 자신이랍니다. 🐕',
    '돼지':'돼지 일주를 가진 당신은 복이 타고난 사람입니다. 순수하고 넉넉한 마음이 주변에 풍요를 불러옵니다. 당신이 베풀 때 세상은 두 배로 돌려주는 신기한 운명 구조를 가지고 있어요. 가끔 호구 취급을 받더라도 괜찮아요. 진짜 복은 선한 마음을 가진 사람에게만 찾아오니까요. 당신의 그 마음 그대로를 연이가 응원합니다. 🐷'
  };

  var neoAnimalLetter={
    '쥐':'눈치 빠르고 머리 굴리는 데는 도가 텄지. 잔머리 굴리다 네 꾀에 네가 넘어갈 수 있으니 헛발질하지 마라. 근데 말이다, 잔머리라고 무시하지 마. 그게 쌓이면 천기가 되고 판세를 읽는 눈이 된다. 문제는 쓸데없는 데 머리를 쓰는 거다. 중요한 판에서만 그 머리를 가동시켜라. 작은 것에 에너지 빼지 말고 큰 그림을 그려라. 🐭',
    '소':'미련하게 인내하는 게 답답해 보일 때도 많다. 묵묵히 버티면 누가 알아줄 거라 착각하지 말고 챙길 건 스스로 챙겨라. 근데 솔직히, 세상에서 끝까지 남아있는 건 결국 당신 같은 놈이다. 화려한 놈들은 빨리 와서 빨리 지지만, 당신은 느리게 와서 영원히 버틴다. 그게 당신의 진짜 무기다. 목소리만 좀 키워라. 🐄',
    '호랑이':'기세만 등등해서 들이받는 게 능사가 아니다. 앞뒤 안 가리고 덤비다간 피투성이 되니까 제발 생각 좀 하고 움직여라. 하지만 이건 알아둬. 세상에서 가장 무서운 건 싸울 줄 아는 놈이 생각까지 하기 시작할 때다. 용기에 천기를 더해라. 그러면 당신을 막을 수 있는 사람은 이 세상에 없다. 🐯',
    '토끼':'민감하게 굴면서 상처받은 척 코스프레 그만해라. 네 예민함이 때로는 남들에게 숨 막히는 피로감을 준다는 걸 알아라. 근데 사실… 당신의 그 예민함이 없었으면 큰 사고를 몇 번이나 피했겠어? 위험을 감지하고 피하는 능력만큼은 천부적이다. 그 능력을 자기 보호에만 쓰지 말고, 주변 사람들도 챙겨주면 당신의 가치는 배로 뛴다. 🐰',
    '용':'뜬구름 잡는 이상만 좇다간 평생 썩는다. 헛바람 든 자존심 내려놓고 바닥부터 빡세게 기어라. 근데 말할 거 다 해야겠다. 당신에게 그 커다란 꿈이 없었으면 지금쯤 벌써 포기했을 거다. 사람은 현실이 아무리 개같아도 꿈이 있으면 안 죽는다. 그 뜬구름이 사실은 당신의 생명줄이었다. 꿈은 유지하되, 발은 땅에 붙여라. 🐉',
    '뱀':'가만히 또아리 틀면서 머리만 굴리지 마라. 너무 속보이는 뒤통수치기는 언젠가 네 목을 조를 거다. 근데 한 가지, 당신의 그 치밀한 분석력은 인정한다. 남들이 3수를 볼 때 당신은 30수를 내다본다. 그 능력을 사기치는 데 쓰지 말고, 정당한 천기를 세우는 데 써라. 그러면 당신은 조용히 정상에 서게 된다. 🐍',
    '말':'앞만 보고 역마살 낀 듯 날뛰다간 결국 지쳐 쓰러진다. 멈춰서 뒤를 돌아보는 훈련부터 해라. 하지만 알아야 할 게 있다. 달리는 당신의 모습은 진짜 아름답다. 바람을 가르고 세상을 가로지르는 그 에너지는 당신만의 것이다. 쉬는 법만 배워라. 멈추는 게 포기가 아니라 더 멀리 뛰기 위한 준비라는 것을. 🐴',
    '양':'순한 척하지만 사실 뒤끝 쩔고 안 물러서는 똥고집이다. 속으로 삭이지 말고 할 말은 제때제때 뱉어라. 근데 인정하마. 당신의 그 부드러움이 전쟁터 같은 세상에서 얼마나 귀한 건지 몰라. 사람들이 당신 곁에서 숨 돌리는 이유가 있다. 다만 착한 게 만능은 아니니, 필요할 때는 이빨도 보여줘라. 🐑',
    '원숭이':'잔재주만 믿고 깝치다가 결국 큰 코 다친다. 까불기보단 진득하게 하나라도 제대로 파봐라. 그러나 인정할 건 해야지. 당신의 그 순간 대처능력, 위기 돌파력은 진짜 천재적이다. 문제는 지구력이다. 100미터 달리기는 1등인데 마라톤은 중도포기 하잖아. 끈기 하나만 장착하면 당신을 이길 놈은 없다. 🐵',
    '닭':'모이 쪼듯 예리하게 날 세우며 상대방 피 말리게 하지 마라. 그 놈의 깐깐한 완벽주의, 피곤하다. 근데 솔직히 말하면, 당신이 없으면 팀 전체가 개판이 된다는 거 안다. 당신의 날카로운 눈이 빈틈을 잡아내고, 품질을 지키고, 수준을 올린다. 다만 남한테 그 기준을 강요하지 마. 자신한테만 써라. 그것만으로 충분하다. 🐔',
    '개':'한번 물면 안 놓는 의리는 좋은데, 사람 잘못 고르면 너만 개고생이다. 충성할 만한 곳인지 계산부터 해라. 근데 이건 말해야겠다. 세상에서 가장 믿을 수 있는 팔자가 당신이다. 배신의 시대에 끝까지 옆에 남아있는 사람, 그게 결국 당신이잖아. 그 의리를 아무한테나 파는 게 문제일 뿐, 의리 자체는 당신의 최강 무기다. 🐕',
    '돼지':'둥글둥글 욕심만 그득해서 다 안으려 하지 마라. 호구 잡히기 딱 좋은 팔자니까 사람 좀 가려가며 챙겨라. 하지만 한 가지, 당신의 그 넉넉한 마음이 세상에 얼마나 드문 건지 안다. 이 각박한 세상에서 조건 없이 베풀 줄 아는 사람이 몇이나 되겠어. 다만 베풀기 전에 줄 만한 놈인지 한 번만 확인해라. 그것만 하면 당신은 진짜 복덩어리다. 🐷'
  };

  var powerPara='';
  var neoPowerPara='';
  if(jg&&jg.isJong){
    var jongTypeLabel = jg.isGaJong ? '가종격(假從格)' : '종격(從格)';
    powerPara='<p class="letter-para">'+EL_E[jg.dominant]+' <b>'+jg.name+'</b> 사주를 가지신 '+USER_NAME+'님, 이 세상에 이런 구조의 사주를 가진 사람은 정말 드뭅니다. '+(jg.isGaJong?'아직 완전한 종격은 아니지만, 그 방향으로 흐르는 강력한 기운을 타고났어요. 대운이 지배 기운을 강화시켜주는 방향으로 흐를 때 진종격으로 폭발적으로 꽃핍니다.':'남들이 "균형을 맞춰야 한다"고 말할 때, 당신은 오히려 그 기운을 더 키워야 제대로 빛나는 사람입니다.')+'</p><p class="letter-para">당신의 강점 한 가지를 극한까지 밀어붙이는 것, 그것이 당신의 인생 천기입니다. 세상은 균형잡힌 사람을 평균으로 기억하지만, 한 분야에서 독보적인 사람은 영원히 기억합니다. 남들과 같아지려고 애쓰지 마세요. 당신은 다수와 다른 구조를 타고난 만큼, 다수와 다른 방식으로 성공하도록 설계된 사람이에요. 세상이 당신을 이상하다고 말할 때, 그건 아직 당신의 가치를 이해하지 못한 것뿐이에요. 자신만의 길을 걸어가세요. 반드시 알아봐주는 때가 옵니다. ✨</p>';
    neoPowerPara='<p class="letter-para">당신은 <b>'+jg.name+'</b>이라는 '+(jg.isGaJong?'반(半)극단적인':'극단적인')+'구조를 가졌다. '+(jg.isGaJong?'아직 진짜 종격은 아니지만, 그 방향성이 뚜렷하다. 지배 기운을 강화하는 대운이 오면 폭발적으로 터진다. 그 준비를 지금부터 해라.':'남들처럼 평범하게 살려고 발버둥 치지 마라. 당신은 밸런스를 맞추는 순간 망하는 사주다.')+'</p><p class="letter-para">당신이 가진 그 압도적인 기운('+EL_K[jg.dominant]+') 하나에 모든 걸 걸어라. 어설프게 단점을 보완하려 들지 말고, 장점을 무기로 세상을 찔러라. 당신은 모 아니면 도다. 기왕이면 도가 되어라. 근데 이건 알아둬라. 종격 사주가 제대로 터지면 보통 사람 열 명 몫을 해낸다. 역사 속에서 남다른 업적을 세운 인물들 중 종격이 수두룩하다. 평범한 인생을 운명 삼지 마라. 당신은 비범해야만 행복해지는 사주다. 그 사실을 받아들이고 제대로 질러라.</p>';
  }else if(pw&&pw.isStrong){
    powerPara='<p class="letter-para">'+EL_E[dayEl]+' 넘치는 에너지를 타고난 '+USER_NAME+'님, '+y+'년에는 그 에너지를 세상을 향해 아낌없이 쏟아내는 한 해가 되길 바랍니다. 당신의 에너지는 나눌수록, 발산할수록 더 강해지는 특별한 성질을 가지고 있어요.</p><p class="letter-para">누군가의 리더가 되고, 누군가의 방패가 되어주는 그 역할 속에서 당신 본래의 빛이 터져나올 거예요. 풍선에 바람을 너무 넣으면 터지듯, 가진 에너지를 안에만 품고 있으면 당신도 답답하고 주변도 힘들어져요. 운동이든, 사업이든, 봉사든 — 무엇이든 좋으니 그 넘치는 힘을 세상에 흘려보내세요. 당신이 움직일 때 주변도 함께 움직이기 시작할 거예요. 신강한 사주는 가만히 있을 때 가장 불행하고, 치열하게 살 때 가장 행복한 구조랍니다. 💪</p>';
    neoPowerPara='<p class="letter-para">당신은 <b>신강(身强)</b>하다. 에너지가 넘쳐서 주체를 못 하는 수준이다. 그 에너지를 방구석에서 썩히거나 쓸데없는 고집 부리는 데 쓰지 마라. 당신은 남 밑에서 고분고분 일할 성격도 못 된다.</p><p class="letter-para">당신의 그 넘치는 힘을 세상에 부딪혀 증명해라. 가만히 있으면 병이 나는 사주니, 당장 나가서 뭐라도 저질러라. 근데 이건 팩트다. 신강한 사주가 올바른 방향으로 에너지를 쏟으면 웬만한 사람 세 명 몫을 해낸다. 당신이 지금 힘든 건 실력이 없어서가 아니라, 그 넘치는 에너지를 쏟을 곳을 못 찾아서다. 출구를 찾아라. 운동이든, 사업이든, 창작이든 — 당신의 에너지가 흐를 통로만 열리면, 당신은 멈출 수 없는 기관차가 된다. 삐걱거려도 좋으니 일단 달려라.</p>';
  }else{
    powerPara='<p class="letter-para">'+EL_E[dayEl]+' 섬세하고 깊은 감수성을 타고난 '+USER_NAME+'님, '+y+'년에는 당신을 진심으로 아끼는 사람들의 온기를 충분히 받아들이세요. 도움을 요청하는 것이 약한 것이 아니에요. 오히려 인간관계의 깊이를 더하는 용기 있는 행동입니다.</p><p class="letter-para">당신의 곁에는 반드시 당신의 가치를 알아보는 귀인이 있습니다. 자신을 너무 낮추지 마세요. 신약한 사주는 본인이 직접 전장에 나서기보다, 뛰어난 인재를 알아보고 좋은 팀을 만들어 함께 성과를 이루는 천기가형이에요. 혼자 하려고 하면 지치지만, 좋은 사람들과 함께라면 당신의 잠재력은 무한히 확장됩니다. 선한 영향력을 주변에 펼치고, 그 에너지가 부메랑처럼 돌아오는 걸 느껴보세요. 당신은 받을 때 더 빛나는 사람이에요. 그리고 그건 전혀 부끄러운 일이 아니랍니다. 💖</p>';
    neoPowerPara='<p class="letter-para">당신은 <b>신약(身弱)</b>하다. 혼자서 모든 걸 짊어지려 하지 마라. 당신은 독고다이로 세상을 씹어먹을 장수가 아니라, 주변의 힘을 빌려 판을 짜는 천기가다.</p><p class="letter-para">자존심 세우며 혼자 끙끙대지 말고, 당신을 도와줄 사람(인성)과 동료(비겁)를 곁에 둬라. 약한 건 죄가 아니지만, 약한 주제에 혼자 다 하려는 건 미련한 짓이다. 근데 이건 위로가 아니라 팩트다. 역사상 최고의 천기가들은 대부분 신약 사주다. 직접 칼을 휘두를 필요가 없어. 좋은 칼잡이를 보는 눈, 그리고 그들을 내 편으로 만드는 설득력 — 그게 당신에게 필요한 무기다. 사람을 읽는 힘을 키우고, 당신의 비전에 함께할 동료를 모아라. 당신은 총대를 멜 사람이 아니라, 전쟁의 방향을 결정하는 참모형이다. 그 위치가 더 높은 자리라는 거 알지?</p>';
  }

  var letterTitle = document.getElementById('letterTitle');
  if(letterTitle){
    letterTitle.innerHTML = isNeoSaju ? '🦁 쌈바의 팩폭!' : '💖 연이의 편지';
  }

  if(isNeoSaju){
    document.getElementById('letterContent').innerHTML=
      '<p class="letter-para">어이, <b>'+USER_NAME+'</b>.</p>'+
      '<p class="letter-para">사주는 핑계 대라고 있는 게 아니다. 당신이 왜 그 모양으로 살고 있는지, 그리고 어떻게 해야 그 늪에서 빠져나올 수 있는지 보여주는 냉혹한 성적표다. "내 팔자가 이러니까 어쩔 수 없어"라고? 그 말 하는 순간 당신이 가진 가능성의 반은 이미 죽은 거다.</p>'+
      '<p class="letter-para">넌 '+EL_K[dayEl]+'의 기운을 타고났다. '+ (neoGanLetter[dg]||'네 고집부터 꺾어야 뭐라도 될 거다.') +'</p>'+
      (dayAnimal&&neoAnimalLetter[dayAnimal]?'<p class="letter-para">🐾 '+neoAnimalLetter[dayAnimal]+'</p>':'')+
      neoPowerPara+
      '<p class="letter-para">운이 나쁘다고 징징대지 마라. 겨울이 왔다고 죽는 게 아니라, 겨울에 반팔 입고 돌아다니니까 얼어 죽는 거다. 지금 당장 당신의 주의 오행 짓을 멈추고, 보완 후보의 방향으로 움직여라. 사주는 당신이 어떤 옷을 입어야 가장 잘 어울리는지 알려주는 거다. 여름 사주가 겨울옷을 입고 땀 흘리면서 "왜 나만 힘들어"라고 하면 누가 동정하겠어?</p>'+
      '<p class="letter-para">그리고 주변 관계도 점검해라. 당신의 보완 후보에 해당하는 사람이 곁에 있으면 삶이 풀리고, 주의 오행에 해당하는 인간이 옆에 붙어있으면 아무리 뛰어도 제자리다. 냉정하게 잘라낼 건 자르고, 소중한 건 목숨 걸고 지켜라. 인간관계도 천기가다.</p>'+
      '<p class="letter-para">하지만 명심해라. 사주가 아무리 엉망이어도, 결국 그 패를 쥐고 게임을 하는 건 당신이다. <b>당신은 생각보다 강하고, 당신의 인생은 아직 끝나지 않았다.</b> 지금까지 살아남은 것 자체가 증거다. 당신은 여태 수많은 힘든 순간을 이겨냈잖아. 그때마다 "이번엔 진짜 안 될 것 같다"고 생각했을 거다. 근데 어? 여기까지 왔잖아. 이번에도 될 거다. 핑계는 여기까지다. 이제 당신의 진짜 패를 보여줄 차례다. 일어나라.</p>'+
      '<p style="text-align:right;font-style:italic;color:#FFD700;font-weight:700;font-size:.82rem">— 팩폭 사자 쌈바 🦁</p>';
  } else {
    document.getElementById('letterContent').innerHTML=
      '<p class="letter-para">사랑하는 <b>'+USER_NAME+'</b>님,</p>'+
      '<p class="letter-para">긴 하루를 보내고 이 편지를 읽고 있을 당신에게, 연이의 마음을 한 글자 한 글자 정성스럽게 담아 보냅니다.</p>'+
      '<p class="letter-para">사주는 당신의 한계를 정해놓은 지도가 아니에요. 당신이 어떤 리듬을 타고 태어났는지, 어떤 계절에 가장 아름답게 피어나는지를 알려주는 소중한 안내서랍니다. 사주를 안다는 것은 내가 어떤 씨앗인지를 아는 거예요. 장미 씨앗에게 해바라기가 되라고 강요하는 건 잔인한 일이잖아요. 당신은 이미 완벽한 당신의 씨앗을 가지고 태어났어요.</p>'+
      '<p class="letter-para">'+EL_E[dayEl]+' '+(ganLetter[dg]||'당신만의 특별한 빛이 있습니다.')+'</p>'+
      (dayAnimal&&animalLetter[dayAnimal]?'<p class="letter-para">🐾 '+animalLetter[dayAnimal]+'</p>':'')+
      powerPara+
      '<p class="letter-para">혹시 요즘 힘든 시간을 보내고 계신가요? 사주에서 힘든 운이 오는 건, 바로 그 다음에 더 좋은 기운이 온다는 신호이기도 해요. 가장 어두운 시간은 새벽 직전이고, 가장 추운 계절은 봄 바로 앞에 있잖아요. 인생의 어떤 순간은 당신을 무릎 꿇게 할 수도 있어요. 하지만 기억해주세요 — 사주에서 가장 힘든 운(運)도 평균 10년이면 지나가고, 반드시 더 나은 기운의 시간이 옵니다. 지금 이 시간이, 내일의 당신을 단단하게 만드는 과정임을 잊지 마세요.</p>'+
      '<p class="letter-para">그리고 당신 곁에 있는 소중한 사람들을 떠올려보세요. 가족이든, 친구든, 연인이든 — 당신의 사주가 만들어낸 인연의 그물은 우연이 아니에요. 그 사람들은 당신의 운명이 불러온 귀인이에요. 감사한 마음을 한 번 전해보세요. 그 작은 행동이 당신의 관계운을 더 크게 피워줄 거예요.</p>'+
      '<p class="letter-para">'+USER_NAME+'님이 태어난 것 자체가 이 세상에 꼭 필요한 에너지가 하나 더해진 것입니다. 당신이 숨 쉬고, 웃고, 누군가를 걱정하는 것 — 그 모든 순간에 당신만의 빛이 세상에 퍼지고 있어요. 오늘도, 내일도, 당신의 모든 날들이 행복하기를 연이가 진심으로, 온 마음을 다해 바랍니다. 🌸</p>'+
      '<p style="text-align:right;font-style:italic;color:var(--pink-l);font-weight:700;font-size:.82rem">— 연이가 온 마음을 담아 🐷💕</p>';
  }

}

/* 에너지 원정 리포트 유료 본문(renderEnergyCoord)은 서버로 옮겼다 — worker/lib/saju-section/paid-energy.src.js.
   해금한 사용자는 카드를 열 때 CdSajuSectionClient.loadCard('rpt_energyCoordCard') 로 /api/saju/section 에서 받는다.
   ⚠️ 이 스텁은 실질 내용을 담아야 한다 — reportDashboard 의 _sajuFunHasRenderableContent 가 빈 섹션을
   "콘텐츠 준비 중" 플레이스홀더로 바꾸기 때문이다. data-cd-summary-fallback 표시는 section-client 가
   이 스텁을 "배달된 본문"으로 세지 않게 한다(같은 사람을 다시 분석해도 카드를 열면 본문을 다시 받는다). */
function renderEnergyCoordStub(){
  var area=document.getElementById('energyCoordSection');
  var card=document.getElementById('energyCoordCard');
  if(!area||!card)return;
  // A server-owned body may arrive while the deferred result-page tasks are
  // still draining. Never replace that entitled body with the public preview.
  if(!area.querySelector('[data-cd-summary-fallback="1"]')&&String(area.textContent||'').trim()){
    card.style.display='block';
    return;
  }
  var chips=['부족 오행 진단','보완 후보 여행 처방','국내 추천 좌표','해외 추천 좌표','월별 여행 좌표','오늘의 에너지 룰렛','여행 미션 체크리스트'];
  area.innerHTML=
    '<div data-cd-summary-fallback="1" style="border:1px solid rgba(148,163,184,.28);border-radius:18px;background:linear-gradient(145deg,rgba(8,13,31,.94),rgba(18,27,54,.9));color:#e2e8f0;padding:18px;">'+
      '<div style="font-size:1.02rem;font-weight:900;color:#fff;">🧭 에너지 원정 리포트</div>'+
      '<p style="margin:6px 0 12px;font-size:.84rem;line-height:1.65;color:#cbd5e1;">사주 오행 균형으로 지금 채워야 할 기운을 찾고, 그 기운을 채워 줄 국내·해외 여행지 좌표를 골라 드립니다.</p>'+
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">'+chips.map(function(label){
        return '<span style="border:1px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.08);padding:5px 10px;font-size:.74rem;color:#f8fafc;">'+label+'</span>';
      }).join('')+'</div>'+
      '<p style="margin:12px 0 0;font-size:.78rem;line-height:1.6;color:#94a3b8;">카드를 열면 내 명식 기준으로 계산해 표시합니다.</p>'+
    '</div>';
  card.style.display='block';
}

// Export tarot handlers to `window` so `uiBindings` can route `data-action` safely
// even if the script execution context is wrapped by the build pipeline.
if (typeof window !== 'undefined') {
  if (typeof setTarotMode === 'function') window.setTarotMode = setTarotMode;
  if (typeof selectTarotCategory === 'function') window.selectTarotCategory = selectTarotCategory;
  if (typeof startTarotReading === 'function') window.startTarotReading = startTarotReading;
  if (typeof enterDivineFocusFromCard === 'function') window.enterDivineFocusFromCard = enterDivineFocusFromCard;
  if (typeof startThreeCardFlow === 'function') window.startThreeCardFlow = startThreeCardFlow;
  if (typeof flipTarotSpreadCard === 'function') window.flipTarotSpreadCard = flipTarotSpreadCard;
  if (typeof showTarotFinalInterpretation === 'function') window.showTarotFinalInterpretation = showTarotFinalInterpretation;
  if (typeof copyMyeongriTarotAiPrompt === 'function') window.copyMyeongriTarotAiPrompt = copyMyeongriTarotAiPrompt;
  if (typeof openMyeongriTarotAiPromptChat === 'function') window.openMyeongriTarotAiPromptChat = openMyeongriTarotAiPromptChat;
}

/* ── renderTTest: 극T 테스트 ── */
function renderTTest(p, natal, johu, pw) {
  var area = document.getElementById('tTestResult');
  var card = document.getElementById('tTestCard');
  if(!area || !card) return;
  card.style.display = 'block';

  function renderParagraphs(items) {
    return items.map(function(text){
      return '<p class="t-copy-paragraph">' + text + '</p>';
    }).join('');
  }

  function renderInfoRows(rows) {
    return rows.map(function(row){
      return '<div class="t-info-row">'
        + '<div class="t-info-title">' + row.title + '</div>'
        + '<div class="t-info-text">' + row.text + '</div>'
        + '</div>';
    }).join('');
  }

  function renderBulletList(items, color) {
    return '<ul class="t-bullet-list" style="--t-bullet-color:' + (color || '#d1fae5') + ';">'
      + items.map(function(item){ return '<li style="margin-bottom:4px;">' + item + '</li>'; }).join('')
      + '</ul>';
  }

  function renderSection(title, bodyHtml, accent) {
    return '<section class="t-panel" style="--t-panel-accent:' + accent + ';">'
      + '<div class="t-panel-title">' + title + '</div>'
      + bodyHtml
      + '</section>';
  }

  function renderTTestPanelLock(feature, options) {
    var priceLabel = syPaidPriceLabel(feature);
    var opts = options && typeof options === 'object' ? options : {};
    var title = opts.title || '🔒 관계 확장 잠금 해제';
    var desc = opts.desc || '이 영역은 이용권, 월정석, 단건 결제 중 가능한 방식으로 열립니다. 잠금 해제 후 [관계 회로], [연애 알고리즘], [현실 처리 능력], [사주 기반 극T 해석], [디버깅 처방전]이 함께 열립니다.';
    var extraStyle = opts.fullSpan === true ? 'grid-column:1/-1;' : '';
    return '<section class="t-panel" style="--t-panel-accent:rgba(244,114,182,.26);opacity:.96;position:relative;' + extraStyle + '">'
      + '<div class="t-panel-title">' + title + '</div>'
      + '<p style="margin:0 0 10px;color:#cbd5e1;font-size:0.82rem;line-height:1.6;word-break:keep-all;">'
      + desc + '</p>'
      + '<div data-saju-static-offer="sukuyo-extreme-t-relationship"></div>'
      + '<button type="button" data-extreme-t-lock-button data-extreme-t-feature-key="' + feature.key + '" style="display:inline-flex;align-items:center;justify-content:center;min-height:40px;width:100%;border-radius:10px;border:1px solid rgba(248,231,183,.56);background:linear-gradient(135deg, rgba(30,41,59,.68), rgba(59,7,100,.4));color:#fef3c7;font-size:0.82rem;font-weight:900;padding:8px 14px;cursor:pointer;">극T 관계 확장 열기 · ' + priceLabel + '</button>'
      + '</section>';
  }

  function renderTTestPanelLockBundle(feature) {
    return renderTTestPanelLock(feature, { fullSpan: true });
  }

  function bindExtremeTRelationshipUnlock(area, renderArgs) {
    var craftedOffer = area.querySelector('[data-saju-static-offer="sukuyo-extreme-t-relationship"]');
    if (craftedOffer) area.prepend(craftedOffer);
    if (craftedOffer) import('/js/core/saju/crafted-product-details.mjs').then(function(module) {
      if (craftedOffer.isConnected) module.mountCraftedStaticOffer(craftedOffer);
    }).catch(function() { /* Optional guide; retain the existing unlock form. */ });
    // 결제 후 리다이렉트 복귀는 이 클로저를 잃으므로, 렌더할 때마다 최신 것을 전역에 걸어 둔다.
    // 🔴 버튼 유무와 무관하게 먼저 건다 — 아래 early return 뒤에 두면 재개가 코어를 못 찾는다.
    // 복귀 재개는 인자 없이 부른다(= 결제 직후라 보관함에 저장). 잠금 해제 이벤트로 다시 그릴 때만 {archive:false}.
    window._syRenderTTestCore = function(options) {
      if (!(options && options.archive === false)) window.__syExtremeTArchiveNext = true;
      renderTTest.apply(null, renderArgs);
    };
    var buttons = area.querySelectorAll('[data-extreme-t-lock-button]');
    if (!buttons.length) return;
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      if (button._extremeTRelationLockBound) continue;
      button._extremeTRelationLockBound = true;
      button.addEventListener('click', function() {
        var feature = SY_PAID_FEATURES && SY_PAID_FEATURES.extremeTRelationshipCircuit
          ? SY_PAID_FEATURES.extremeTRelationshipCircuit
          : { key: 'extreme-t-relationship-circuit', cost: 30, reason: '극T 관계 회로 잠금 해제' };
        syRequirePaidSukuyoFeature(feature, function() {
          syMarkPaidSukuyoFeatureUnlocked(feature.key);
          window.__syExtremeTArchiveNext = true;
          renderTTest.apply(null, renderArgs);
        }, syBuildUnlockResumeDescriptor(SY_EXTREME_T_RESUME_KIND, 'cdSajuTabEntry'));
      });
    }
  }

  // 극T 결과 문장 생성은 별도 로컬 빌더로 분리하고,
  // 이 함수는 화면 조립과 표시만 담당한다.
  if (typeof buildExtremeTResult === 'function') {
    // 4판(한국어): 맨 위 이름과 한 줄을 대표 성향(일간 × 태어난 달)으로. 번들이 늦게 오면 받은 뒤 한 번 다시 그린다(js/core/saju/extremeTResult.js).
    // 해금 본문을 받는 중인 화면은 다시 그리지 않는다 — 서버 본문 배달·보관함 저장이 옛 칸을 잡고 있다.
    var temperamentParts = typeof window.cdSajuTemperamentParts === 'function'
      ? window.cdSajuTemperamentParts(p, 'haeyo', function() { if (area.isConnected && area.querySelector('.t-hero-card') && !area.querySelector('[data-sy-extreme-t-slot]')) renderTTest(p, natal, johu, pw); })
      : null;
    var builtResult = buildExtremeTResult({
      p: p,
      natal: natal,
      johu: johu,
      pw: pw,
      temperament: temperamentParts
    });

    if (builtResult) {
      var stats = builtResult.stats || {};
      var mission = builtResult.mission || { title: _sajuQuantumText("sq_4052_prop_title"), items: [] };

      var missionHtmlFromBuilder = '<section class="t-mission-card">'
        + '<div class="t-mission-title">🧪 ' + mission.title + '</div>'
        + renderBulletList(mission.items || [], '#d1fae5')
        + '</section>';

      var topSummaryHtmlFromBuilder = '<section class="t-hero-card">'
        + '<div class="t-hero-grid">'
        + '<div class="t-hero-copy"><div class="t-kicker">TYPE PROFILE</div>'
        + '<div class="t-type-name">' + (builtResult.profileName || builtResult.typeName) + '</div>'
        + '<div class="t-type-state">' + builtResult.headline + ' · ' + builtResult.stateMessage + '</div></div>'
        + '<div class="t-score-box"><div class="t-score-label">T SCORE</div>'
        + '<div class="t-score-value">' + builtResult.finalScore + '<span class="t-score-unit">점</span></div></div>'
        + '</div>'
        + '<div class="t-score-gauge"><span class="t-score-gauge-fill" style="width:' + builtResult.finalScore + '%;"></span></div>'
        + '<div class="t-catchphrase">"' + builtResult.catchphrase + '"</div>'
        + '</section>';

      var detailedAnalysisHtmlFromBuilder = renderSection(
        '[장점 스캔] 지금의 당신을 만드는 회로',
        renderParagraphs(builtResult.detailParagraphs || []),
        'rgba(52,211,153,.28)'
      );
      var fatalBugHtmlFromBuilder = renderSection(
        '[치명적 버그] 가까워질수록 드러나는 오류 패턴',
        renderInfoRows(builtResult.bugRows || []),
        'rgba(248,113,113,.28)'
      );

      var summaryCardHtmlFromBuilder = '<section class="t-summary-card">'
        + '<div class="t-summary-title">🧊 나의 극T 요약 카드</div>'
        + '<div class="t-summary-grid">'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">극T 타입</div><div class="t-summary-chip-value">' + builtResult.typeName + '</div></div>'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">T 점수</div><div class="t-summary-chip-value">' + builtResult.finalScore + '점</div></div>'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">논리 온도</div><div class="t-summary-chip-value">' + builtResult.summaryMood + '</div></div>'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">감정 표현</div><div class="t-summary-chip-value">' + builtResult.emotionSpeed + '</div></div>'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">말투 위험도</div><div class="t-summary-chip-value">' + builtResult.toneRisk + '</div></div>'
        + '<div class="t-summary-chip"><div class="t-summary-chip-label">연애 난이도</div><div class="t-summary-chip-value">' + builtResult.loveDifficulty + '</div></div>'
        + '</div><div class="t-summary-foot"><div class="t-summary-foot-label">인간관계 팁</div><div class="t-summary-foot-copy">' + builtResult.summaryTip + '</div></div>'
        + '<div class="t-summary-foot"><div class="t-summary-foot-label">오늘의 미션</div>' + renderBulletList((mission.items || []).slice(0, 1), '#d1fae5') + '</div>'
        + '</section>';

      var tTestFeature = (SY_PAID_FEATURES && SY_PAID_FEATURES.extremeTRelationshipCircuit)
        ? SY_PAID_FEATURES.extremeTRelationshipCircuit
        : { key: 'extreme-t-relationship-circuit', cost: 30, reason: '극T 관계 회로 잠금 해제' };
      var hasExtremeTRelationshipAccess = syIsPaidSukuyoFeatureUnlocked(tTestFeature.key);
      var relationshipGateHtmlFromBuilder = '';
      if (!hasExtremeTRelationshipAccess) {
        relationshipGateHtmlFromBuilder = renderTTestPanelLockBundle(tTestFeature);
      }

      var builderHtml = '<div class="t-test-wrapper">';
      builderHtml += '<div class="t-scan-line">INITIATING T-BAL-NOM SCAN...</div>';
      builderHtml += '<div class="t-test-score"><span class="t-test-val">' + builtResult.finalScore + '</span><span class="t-test-pct">%</span></div>';
      builderHtml += '<div class="t-test-tier">' + builtResult.tTier + '</div>';
      builderHtml += topSummaryHtmlFromBuilder;
      builderHtml += '<div class="t-test-grid">';
      builderHtml += '<div class="t-test-item"><div class="t-stat-label">[金] 금속성 하드웨어</div><div class="t-val">' + (stats.metalScorePercent || 0) + '%</div></div>';
      builderHtml += '<div class="t-test-item"><div class="t-stat-label">[관성] 강제 통제 수호 의식</div><div class="t-val">' + (stats.gwanScorePercent || 0) + '%</div></div>';
      builderHtml += '<div class="t-test-item"><div class="t-stat-label">[식상] 팩트폭행 디버깅</div><div class="t-val">' + (stats.ssValue || '비활성') + '</div></div>';
      builderHtml += '<div class="t-test-item"><div class="t-stat-label">[조후] 냉각/건조 성궁 진법</div><div class="t-val">' + (stats.johuValue || '정지') + '</div></div>';
      builderHtml += '</div>';
      builderHtml += detailedAnalysisHtmlFromBuilder;
      // 🔴 해금 본문([관계 회로]·[연애 알고리즘]·[현실 처리 능력]·[사주 기반 극T 해석]·[디버깅 처방전])은
      //    서버(/api/saju/section)가 해금을 확인한 뒤 보낸다. 여기는 자리만 두고 CdSajuSectionClient.loadExtremeT 가 채운다.
      builderHtml += relationshipGateHtmlFromBuilder
        ? '<div class="t-panel-grid">' + relationshipGateHtmlFromBuilder + '</div>'
        : '<div class="t-panel-grid" data-sy-extreme-t-slot="main"></div>';
      builderHtml += '<div class="t-panel-grid t-panel-grid--support">'
        + (hasExtremeTRelationshipAccess ? '<div data-sy-extreme-t-slot="sajuBase" hidden></div>' : '')
        + fatalBugHtmlFromBuilder
        + (hasExtremeTRelationshipAccess ? '<div data-sy-extreme-t-slot="prescription" hidden></div>' : '')
        + '</div>';
      builderHtml += missionHtmlFromBuilder;
      builderHtml += summaryCardHtmlFromBuilder;
      builderHtml += '</div>';

      area.innerHTML = builderHtml;
      bindExtremeTRelationshipUnlock(area, [p, natal, johu, pw]);
      var syncExtremeTHeight = function() {
        if (typeof syncReportHeightFromNode === 'function') {
          syncReportHeightFromNode(card);
          setTimeout(function(){ syncReportHeightFromNode(card); }, 200);
        }
      };
      // 결제(또는 결제 복귀) 직후 연 렌더만 보관함에 남긴다 — 평소 열람마다 저장하지 않는다.
      // 저장은 서버 본문이 자리에 들어온 뒤에 한다 — 보관함에 해금 패널의 글까지 담기도록.
      var archiveAfterDelivery = hasExtremeTRelationshipAccess && window.__syExtremeTArchiveNext === true;
      if (archiveAfterDelivery) window.__syExtremeTArchiveNext = false;
      var saveExtremeTArchive = function() {
        if (!archiveAfterDelivery) return;
        archiveAfterDelivery = false;
        try {
          sySaveSukuyoResultArchive('extreme-t', {
            facts: {
              typeName: syArchiveFactText(builtResult.typeName),
              tTier: syArchiveFactText(builtResult.tTier),
              headline: syArchiveFactText(builtResult.headline),
              catchphrase: syArchiveFactText(builtResult.catchphrase),
              summaryMood: syArchiveFactText(builtResult.summaryMood),
              emotionSpeed: syArchiveFactText(builtResult.emotionSpeed),
              toneRisk: syArchiveFactText(builtResult.toneRisk),
              loveDifficulty: syArchiveFactText(builtResult.loveDifficulty),
              summaryTip: syArchiveFactText(builtResult.summaryTip),
              finalScore: Number(builtResult.finalScore)
            },
            sections: syArchiveCardSections(area, '.t-hero-card, .t-panel, .t-mission-card, .t-summary-card', '.t-panel-title, .t-mission-title, .t-summary-title')
          });
        } catch (_syExtremeTArchiveError) {}
      };
      if (hasExtremeTRelationshipAccess) {
        var sectionClient = window.CdSajuSectionClient;
        var mainSlot = area.querySelector('[data-sy-extreme-t-slot="main"]');
        if (sectionClient && typeof sectionClient.loadExtremeT === 'function') {
          sectionClient.loadExtremeT(area, { onDelivered: function() { saveExtremeTArchive(); syncExtremeTHeight(); } });
        } else if (mainSlot) {
          mainSlot.innerHTML = '<p style="grid-column:1/-1;margin:0;color:#cbd5e1;font-size:0.86rem;line-height:1.6;">풀이를 불러오지 못했어요. 새로고침 후 다시 열어 주세요. 결제가 다시 진행되지는 않습니다.</p>';
        }
      }
      card.style.display = 'block';
      syncExtremeTHeight();
      return;
    }
  }

  // 빌더(js/core/saju/extremeTResult.js)는 로드 체인(js/core/index-inline-runtime.js)에서 이 파일보다 먼저 실린다.
  // 예전 인라인 사본(점수·문장 전부)은 유료 문장까지 담고 있어 2026-10-17 에 지웠다 — 빌더가 없으면 카드를 그리지 않는다.
  card.style.display = 'none';
}

/* ── renderHealthReportStub: 명리 헬스 리포트 무료 스텁 ──
   본문(rpt_healthReportCard)은 서버(/api/saju/section)가 해금을 확인한 뒤 카드를 열 때 배달한다
   (worker/lib/saju-section/paid-health.src.js · js/core/saju/section-client.js). */
function renderHealthReportStub(){
  var area=document.getElementById('healthReportSection');
  var card=document.getElementById('healthReportCard');
  if(!area||!card)return;
  // Preserve an entitled server response that won the race with this stub.
  if(!area.querySelector('[data-cd-summary-fallback="1"]')&&String(area.textContent||'').trim()){
    card.style.display='block';
    return;
  }
  var chips=['오늘의 건강운','일간 체질','오행 균형','조후·계절 흐름','장부 다이얼','회복 루틴','실천 체크'];
  area.innerHTML=
    '<div data-cd-summary-fallback="1" style="border:1px solid var(--cd-border,rgba(148,163,184,.28));border-radius:18px;background:var(--cd-surface-2,#f8fafc);color:var(--cd-text,#1e293b);padding:18px;">'+
      '<div style="font-size:1.02rem;font-weight:900;">🌿 명리 헬스 리포트</div>'+
      '<p style="margin:6px 0 12px;font-size:.84rem;line-height:1.65;color:var(--cd-text-muted,#475569);">일간과 오행 균형으로 지금 몸의 리듬이 어디로 기우는지 살피고, 생활 속에서 채울 회복 루틴을 정리해 드립니다.</p>'+
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">'+chips.map(function(label){
        return '<span style="border:1px solid var(--cd-border,rgba(148,163,184,.28));border-radius:999px;background:var(--cd-surface,#fff);padding:5px 10px;font-size:.74rem;">'+label+'</span>';
      }).join('')+'</div>'+
      '<p style="margin:12px 0 0;font-size:.78rem;line-height:1.6;color:var(--cd-text-muted,#64748b);">카드를 열면 내 명식 기준으로 계산해 표시합니다.</p>'+
    '</div>';
  card.style.display='block';
}

/* ── renderLottoNumbers: 퀀텀 로또 수리 에너지 리포트 ── */
var LOTTO_POOL={
  water:[1,6,11,16,21,26,31,36,41],
  fire:[2,7,12,17,22,27,32,37,42],
  wood:[3,8,13,18,23,28,33,38,43],
  metal:[4,9,14,19,24,29,34,39,44],
  earth:[5,10,15,20,25,30,35,40,45]
};
var LOTTO_EL_TAG={
  water:{label:_sajuQuantumText("sq_5062_prop_label"),bg:'rgba(59,130,246,.12)',color:'#60a5fa'},
  fire:{label:_sajuQuantumText("sq_5063_prop_label"),bg:'rgba(239,68,68,.12)',color:'#f87171'},
  wood:{label:_sajuQuantumText("sq_5064_prop_label"),bg:'rgba(34,197,94,.12)',color:'#4ade80'},
  metal:{label:_sajuQuantumText("sq_5065_prop_label"),bg:'rgba(148,163,184,.15)',color:'#cbd5e1'},
  earth:{label:_sajuQuantumText("sq_5066_prop_label"),bg:'rgba(234,179,8,.12)',color:'#fbbf24'}
};
var LOTTO_PAIR={water:'fire',fire:'water',wood:'metal',metal:'wood',earth:'fire'};
var LOTTO_REASON={
  water:['하도낙서(河圖洛書)에서 1·6은 水의 생수·성수로 읽힙니다. 수(水)는 흐름과 정리, 관찰의 상징이라 이번 번호에는 차분한 수리 무드가 담깁니다.','현재 사주 흐름에서 水 기운은 지출과 감정의 속도를 낮추고, 작은 선택을 기록하는 루틴과 잘 어울립니다.','북방 壬癸 수기(水氣)는 조용히 쌓이는 감각을 상징합니다. 이 번호는 오락용 상징 번호로만 가볍게 즐겨주세요.'],
  fire:['하도낙서에서 2·7은 火의 생수·성수로 읽힙니다. 화(火)는 직감과 환기, 기분 전환의 상징이라 번호에 밝은 움직임을 더합니다.','남방 丙丁 화기(火氣)는 기대감이 커질 때 한도를 먼저 정하라는 신호로 해석합니다.','즉흥성이 올라오기 쉬운 무드라, 복권은 정해둔 한도 안에서 소액으로 즐기는 루틴이 가장 중요합니다.'],
  wood:['3·8은 木의 생수·성수입니다. 목(木)은 시작과 성장, 작은 기회를 돌보는 상징으로 번호의 분위기를 부드럽게 엽니다.','동방 甲乙 목기(木氣)는 오늘의 선택을 무리하게 키우기보다, 가볍게 시도하고 기록하는 흐름과 어울립니다.','이 번호는 상승을 약속하는 값이 아니라 사주 기반 상징 번호입니다. 재미와 자기성찰의 소재로만 받아들여 주세요.'],
  metal:['4·9는 金의 생수·성수입니다. 금(金)은 기준, 절제, 정리의 상징이라 번호에 차분한 선 긋기 무드를 더합니다.','금속이 단단하게 다듬어지듯, 이번 조합은 지출 한도와 구매 전 체크리스트를 세우는 루틴과 잘 맞습니다.','현재 흐름은 결과보다 기준을 지키는 태도를 강조합니다. 생성된 번호는 통계적·과학적 당첨 예측값이 아닙니다.'],
  earth:['5·10은 土의 생수·성수입니다. 토(土)는 안정, 중재, 생활 리듬의 상징이라 번호 조합에 균형 무드를 만듭니다.','대지가 모든 것을 품듯, 토 에너지 번호는 기대감을 생활의 작은 즐거움으로 내려놓는 루틴과 어울립니다.','오늘의 핵심은 과몰입을 줄이고 한도를 지키는 것입니다. 걱정이 커지면 구매를 멈추고 도움을 요청해 주세요.']
};
var LOTTO_GAME_NAMES=['흐름형','안정형','반전형','직감형','균형형'];
var LOTTO_RITUAL_FEATURE_KEY='fun.quantumLotto.ritualReport';

/* 로또 회차 카운터 — 매 회차 새로운 시드 */
var _lottoDrawCount = 0;
/* 지금까지 뽑은 전체 게임 번호셋 기록 (중복 방지) */
var _lottoHistory = [];
var _lottoRitualCanvasLoader = null;

function lottoEsc(value){
  if(typeof syCanonicalEsc==='function') return syCanonicalEsc(value);
  return String(value==null?'':value)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

function lottoElementText(el){
  var tag=LOTTO_EL_TAG[el]||LOTTO_EL_TAG.water;
  var elEmoji=(typeof EL_E!=='undefined'&&EL_E&&EL_E[el])?EL_E[el]+' ':'';
  var elName=(typeof EL_K!=='undefined'&&EL_K&&EL_K[el])?EL_K[el]:'수';
  return elEmoji+elName+' — '+tag.label;
}

function lottoElementByNumber(num){
  var found='earth';
  Object.keys(LOTTO_POOL).some(function(el){
    if(LOTTO_POOL[el].indexOf(num)>=0){found=el;return true;}
    return false;
  });
  return found;
}

function lottoWeekKey(date){
  var d=new Date(date||new Date());
  d.setHours(0,0,0,0);
  d.setDate(d.getDate()+4-((d.getDay()||7)));
  var yearStart=new Date(d.getFullYear(),0,1);
  var week=Math.ceil((((d-yearStart)/86400000)+1)/7);
  return d.getFullYear()+'-W'+String(week).padStart(2,'0');
}

function lottoReadAuthUser(){
  try{
    if(typeof readAuthUser==='function') return readAuthUser()||{};
  }catch(_e){}
  try{
    return JSON.parse(localStorage.getItem('fortune_auth_user')||'null')||{};
  }catch(_e2){
    return {};
  }
}

function lottoUserId(){
  var user=lottoReadAuthUser()||{};
  return String(user.id||user.userId||user.uid||user._id||'guest').trim().replace(/\s+/g,'_')||'guest';
}

function lottoProfileId(){
  try{
    if(typeof _cdResolveCurrentProfileIdForAccess==='function'){
      var resolved=_cdResolveCurrentProfileIdForAccess();
      if(resolved) return String(resolved).trim().replace(/\s+/g,'_').slice(0,80);
    }
  }catch(_e){}
  try{
    if(window.DestinyProfileManager&&window.DestinyProfileManager.storage&&typeof window.DestinyProfileManager.storage.current==='function'){
      var profile=window.DestinyProfileManager.storage.current()||{};
      var pid=String(profile.profileId||profile.id||'').trim();
      if(pid) return pid.replace(/\s+/g,'_').slice(0,80);
    }
  }catch(_e2){}
  return 'local-profile';
}

function lottoSavedReportsKey(){
  return 'CODE_DESTINY_LOTTO_RITUAL_REPORTS_V1::'+lottoUserId()+'::'+lottoProfileId();
}

function lottoLoadSavedReports(){
  try{
    var parsed=JSON.parse(localStorage.getItem(lottoSavedReportsKey())||'[]');
    return Array.isArray(parsed)?parsed:[];
  }catch(_e){
    return [];
  }
}

function lottoFindSavedReport(weekKey){
  var key=String(weekKey||lottoWeekKey(new Date())).trim();
  return lottoLoadSavedReports().filter(function(item){return item&&item.weekKey===key;}).slice(-1)[0]||null;
}

function lottoStoreReport(state){
  var reports=lottoLoadSavedReports();
  var payload={
    id:'lotto-ritual-'+state.weekKey+'-'+Date.now(),
    userId:lottoUserId(),
    profileId:lottoProfileId(),
    generatedAt:state.generatedAt||new Date().toISOString(),
    weekKey:state.weekKey,
    freeGames:state.games||[],
    paidSummary:state.report&&state.report.shareCard?state.report.shareCard.ritualSummary:'',
    unlockState:true,
    report:state.report||null
  };
  reports=reports.filter(function(item){return !(item&&item.weekKey===payload.weekKey);});
  reports.push(payload);
  localStorage.setItem(lottoSavedReportsKey(),JSON.stringify(reports.slice(-24)));
  return payload;
}

function buildLottoRitualReport(state){
  var element=state.primary||'water';
  var elementName=lottoElementText(element);
  var luckyColorMap={water:'깊은 남청색',fire:'부드러운 촛불색',wood:'맑은 잎새색',metal:'은빛 회백색',earth:'따뜻한 황토색'};
  var moneyMoodMap={
    water:'기대가 올라오는 순간일수록 먼저 멈추고 적는 흐름입니다. 작은 금액도 기록하면 감정 소비가 낮아집니다.',
    fire:'기분 전환 욕구가 커질 수 있습니다. 재미는 짧게 열고, 결제 전 한 번 더 숨을 고르는 루틴이 좋습니다.',
    wood:'작은 시도와 정돈이 함께 오는 흐름입니다. 새 지출보다 이미 가진 것의 쓰임을 다시 보는 쪽이 안정적입니다.',
    metal:'기준을 세우는 힘이 강한 흐름입니다. 한도, 시간, 목적을 미리 정하면 마음의 소음이 줄어듭니다.',
    earth:'생활 리듬을 지키는 것이 중심입니다. 기대감을 크게 키우기보다 소소한 즐거움으로 내려놓는 태도가 좋습니다.'
  };
  var numberMeaning={
    water:'흐름을 낮추고 기록을 남기는 숫자',
    fire:'기분을 환기하고 즉흥성을 다루는 숫자',
    wood:'작은 시작과 가벼운 시도를 여는 숫자',
    metal:'기준과 절제를 세우는 숫자',
    earth:'균형과 생활 리듬을 되찾는 숫자'
  };
  var actionWords=['한도 적기','영수증 정리','기분 환기','장바구니 비우기','소액 선언','구매 전 쉼표','기록 남기기'];
  var nums=(state.firstGameNums||[]).slice(0,6);
  var numberInsights=nums.map(function(num,idx){
    var el=lottoElementByNumber(num);
    return {
      number:num,
      element:lottoElementText(el),
      meaning:numberMeaning[el]||numberMeaning.earth,
      action:actionWords[(num+idx)%actionWords.length]
    };
  });
  var ritualSummary=(luckyColorMap[element]||luckyColorMap.water)+'을 곁에 두고, 복권은 정해둔 한도 안에서 소액으로만 즐기기';
  return {
    title:_sajuQuantumText("sq_5221_prop_title"),
    priceCoins:30,
    moneyCondition:{
      title:_sajuQuantumText("sq_5224_prop_title"),
      body:(moneyMoodMap[element]||moneyMoodMap.water)+' 보완 후보 축은 '+lottoElementText(state.primary)+'과 '+lottoElementText(state.secondary)+'로 짚습니다.',
      points:['충동 지출은 메모 후 하루 미루기','작은 기회는 크게 기대하지 않고 관찰하기','정리해야 할 소비 패턴 하나만 고르기']
    },
    numberInsights:numberInsights,
    ritualCard:{
      luckyColor:luckyColorMap[element]||luckyColorMap.water,
      cleanup:'이번 주 정리하면 좋은 지출: 자동결제, 장바구니, 중복 구독',
      avoid:'피하면 좋은 소비 패턴: 기대감이 커졌을 때 금액을 늘리는 행동',
      limit:'소액으로 즐기기 위한 한도 선언: 오늘 정한 금액 이상 쓰지 않기',
      action:'기분 전환용 행운 액션: 결제 전 물 한 잔, 깊은 호흡, 금액 메모'
    },
    reflectionQuestions:[
      '이번 주 나는 충동 지출을 줄였는가?',
      '내가 정한 한도를 지켰는가?',
      '기대감에 휘둘리지 않고 재미로 즐겼는가?'
    ],
    shareCard:{
      title:_sajuQuantumText("sq_5242_prop_title"),
      subtitle:_sajuQuantumText("sq_5243_prop_subtitle"),
      luckyElement:elementName,
      luckyNumbers:nums,
      ritualSummary:ritualSummary,
      disclaimer:'오락용 콘텐츠 · 당첨 비보장'
    },
    disclaimer:'본 콘텐츠는 오락 및 자기성찰용 콘텐츠입니다. 복권 당첨을 예측하거나 보장하지 않습니다. 생성된 번호는 통계적·과학적 당첨 예측값이 아닙니다.'
  };
}

function renderLottoRitualReport(state){
  var area=document.getElementById('lottoRitualReportArea');
  var card=document.getElementById('lottoCard');
  if(!area)return;
  var source=state||window.__cdLottoRitualState||{};
  if(!source.report) source.report=buildLottoRitualReport(source);
  window.__cdLottoRitualState=source;
  var report=source.report;
  var share=report.shareCard||{};
  var saved=lottoFindSavedReport(source.weekKey);
  area.hidden=false;
  area.innerHTML=
    '<section class="lr-wrap" aria-label="' + _sajuQuantumText("sq_5265_attr_aria_label") + '">'+
      '<div class="lr-head">'+
        '<span class="lr-kicker">무료 리추얼 리포트</span>'+
        '<h4>'+lottoEsc(report.title)+'</h4>'+
        '<p>더 좋은 번호가 아니라, 번호별 상징 해석과 이번 주 금전 루틴을 여는 달빛 리포트입니다.</p>'+
      '</div>'+
      '<div class="lr-grid">'+
        '<article class="lr-panel lr-panel--wide">'+
          '<h5>'+lottoEsc(report.moneyCondition.title)+'</h5>'+
          '<p>'+lottoEsc(report.moneyCondition.body)+'</p>'+
          '<ul>'+report.moneyCondition.points.map(function(item){return '<li>'+lottoEsc(item)+'</li>';}).join('')+'</ul>'+
        '</article>'+
        '<article class="lr-panel">'+
          '<h5>행운 루틴 카드</h5>'+
          '<dl class="lr-ritual-list">'+
            '<div><dt>이번 주 행운 색상</dt><dd>'+lottoEsc(report.ritualCard.luckyColor)+'</dd></div>'+
            '<div><dt>정리하면 좋은 지출</dt><dd>'+lottoEsc(report.ritualCard.cleanup)+'</dd></div>'+
            '<div><dt>피하면 좋은 소비 패턴</dt><dd>'+lottoEsc(report.ritualCard.avoid)+'</dd></div>'+
            '<div><dt>한도 선언</dt><dd>'+lottoEsc(report.ritualCard.limit)+'</dd></div>'+
            '<div><dt>행운 액션</dt><dd>'+lottoEsc(report.ritualCard.action)+'</dd></div>'+
          '</dl>'+
        '</article>'+
      '</div>'+
      '<article class="lr-panel lr-number-panel">'+
        '<h5>번호별 상징 해석</h5>'+
        '<div class="lr-number-list">'+
          report.numberInsights.map(function(item){
            return '<div class="lr-number-item">'+
              '<span class="lr-number-chip">'+lottoEsc(item.number)+'</span>'+
              '<div><strong>'+lottoEsc(item.element)+'</strong><p>'+lottoEsc(item.meaning)+'</p><em>'+lottoEsc(item.action)+'</em></div>'+
            '</div>';
          }).join('')+
        '</div>'+
      '</article>'+
      '<article class="lr-share-card" id="lottoRitualShareCard">'+
        '<span class="lr-share-brand">CODE DESTINY · MOON RITUAL</span>'+
        '<h5>'+lottoEsc(share.title||'나의 이번 주 수리 파동')+'</h5>'+
        '<p>'+lottoEsc(share.subtitle||'사주 기반 상징 번호')+'</p>'+
        '<strong>'+lottoEsc(share.luckyElement||lottoElementText(source.primary))+'</strong>'+
        '<div class="lr-share-numbers">'+(share.luckyNumbers||source.firstGameNums||[]).map(function(n){return '<span>'+lottoEsc(n)+'</span>';}).join('')+'</div>'+
        '<p class="lr-share-summary">'+lottoEsc(share.ritualSummary||'정해둔 한도 안에서 소액으로 즐기기')+'</p>'+
        '<small>'+lottoEsc(share.disclaimer||'오락용 콘텐츠 · 당첨 비보장')+'</small>'+
      '</article>'+
      '<article class="lr-panel lr-reflection">'+
        '<h5>회차 후 회고</h5>'+
        report.reflectionQuestions.map(function(q){return '<label><input type="checkbox"> <span>'+lottoEsc(q)+'</span></label>';}).join('')+
      '</article>'+
      '<div class="lr-actions">'+
        '<button type="button" class="lr-btn" onclick="saveLottoRitualReport()">이번 주 리포트 저장</button>'+
        '<button type="button" class="lr-btn lr-btn--shine" onclick="saveLottoRitualShareCard()">공유 카드 이미지 저장</button>'+
        '<button type="button" class="lr-btn" onclick="shareLottoRitualText()">공유 문구 복사</button>'+
      '</div>'+
      '<p class="lr-status" id="lottoRitualSaveStatus">'+(saved?'저장된 이번 주 리포트가 있어요.':'저장하면 같은 브라우저에서 이번 주 리포트를 다시 볼 수 있어요.')+'</p>'+
      '<div class="lr-next">다음 회차에는 새 번호를 부추기지 않고, 다음 주의 수리 파동을 다시 보는 흐름으로 안내합니다.</div>'+
      '<p class="lr-safe">본 콘텐츠는 오락 및 자기성찰용 콘텐츠입니다. 복권 당첨을 예측하거나 보장하지 않습니다. 생성된 번호는 통계적·과학적 당첨 예측값이 아닙니다. 복권은 정해둔 한도 안에서 소액으로 즐겨주세요. 과몰입이 걱정된다면 구매를 멈추고 도움을 요청하세요.</p>'+
    '</section>';
  if(card&&typeof syncReportHeightFromNode==='function'){
    syncReportHeightFromNode(card);
    requestAnimationFrame(function(){syncReportHeightFromNode(card);});
    setTimeout(function(){syncReportHeightFromNode(card);},220);
  }
}

function lottoEnsureCanvasLib(){
  if(window.html2canvas)return Promise.resolve(window.html2canvas);
  if(_lottoRitualCanvasLoader)return _lottoRitualCanvasLoader;
  _lottoRitualCanvasLoader=new Promise(function(resolve,reject){
    var script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
    script.async=true;
    script.onload=function(){resolve(window.html2canvas);};
    script.onerror=function(){reject(new Error('html2canvas load failed'));};
    document.head.appendChild(script);
  });
  return _lottoRitualCanvasLoader;
}

window.openLottoRitualReport=function(){
  var perUseAuthorized=false;
  try{
    var paidUseKey='cd_pa_openLottoRitualReport';
    perUseAuthorized=sessionStorage.getItem(paidUseKey)==='1';
    if(perUseAuthorized)sessionStorage.removeItem(paidUseKey);
  }catch(_e){}
  /* 개별 권리(이미 구매한 사람) 또는 사주 묶음(saju_lifetime_bundle)으로 연다. 이 리포트는 생성 모델을 부르지 않고 이 기기에서 만든다. */
  var bundleOpen=false;
  try{bundleOpen=!!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isOpen());}catch(_bundleErr){}
  var lottoOpen=false;
  try{lottoOpen=!!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isLottoOpen());}catch(_lottoErr){}
  var legacyUnlocked=bundleOpen||lottoOpen||(typeof window.isTileKeyUnlocked==='function'&&window.isTileKeyUnlocked(LOTTO_RITUAL_FEATURE_KEY));
  if(!perUseAuthorized&&!legacyUnlocked){
    /* 개별 판매는 끝났다. 결제창 대신 묶음 안내를 연다(프로필이 없으면 안내가 저장부터 권한다). */
    if(window.CdSajuBundleOffer&&typeof window.CdSajuBundleOffer.open==='function')window.CdSajuBundleOffer.open({source:'lotto-ritual'});
    return;
  }
  var state=window.__cdLottoRitualState||{};
  var saved=lottoFindSavedReport(state.weekKey||lottoWeekKey(new Date()));
  if(saved&&saved.report&&!state.report){
    state.report=saved.report;
    state.games=saved.freeGames||state.games||[];
    state.weekKey=saved.weekKey;
  }
  renderLottoRitualReport(state);
};

window.saveLottoRitualReport=function(){
  var status=document.getElementById('lottoRitualSaveStatus');
  var state=window.__cdLottoRitualState;
  if(!state||!state.report){
    if(status)status.textContent='저장할 리포트가 아직 열리지 않았어요.';
    return;
  }
  lottoStoreReport(state);
  if(status)status.textContent='이번 주 리포트를 저장했어요. 같은 프로필과 이번 주 기준으로 다시 열 수 있습니다.';
};

window.saveLottoRitualShareCard=function(){
  var status=document.getElementById('lottoRitualSaveStatus');
  var capture=document.getElementById('lottoRitualShareCard');
  if(!capture)return;
  lottoEnsureCanvasLib().then(function(html2canvas){
    return html2canvas(capture,{scale:Math.max(2,Math.min(3,window.devicePixelRatio||2)),backgroundColor:null,useCORS:true,logging:false});
  }).then(function(canvas){
    var link=document.createElement('a');
    link.download='code-destiny-lotto-ritual-'+Date.now()+'.png';
    link.href=canvas.toDataURL('image/png');
    link.click();
    if(status)status.textContent='공유용 이미지 카드를 저장했어요.';
  }).catch(function(){
    if(status)status.textContent='이미지 저장을 준비하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  });
};

window.shareLottoRitualText=function(){
  var state=window.__cdLottoRitualState||{};
  var report=state.report||buildLottoRitualReport(state);
  var share=report.shareCard||{};
  var text=[
    '나의 이번 주 수리 파동',
    share.luckyElement||lottoElementText(state.primary||'water'),
    '대표 번호: '+(share.luckyNumbers||state.firstGameNums||[]).join(', '),
    share.ritualSummary||'정해둔 한도 안에서 소액으로 즐기기',
    '오락용 콘텐츠 · 당첨 비보장'
  ].join('\n');
  if(navigator.share){
    navigator.share({title:_sajuQuantumText("sq_5400_prop_title"),text:text}).catch(function(){});
    return;
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){
      var status=document.getElementById('lottoRitualSaveStatus');
      if(status)status.textContent='공유 문구를 복사했어요.';
    }).catch(function(){alert(text);});
  }else{
    alert(text);
  }
};

/* 예전 회당 구매자가 이 기기에 저장해 둔 리포트. 회당 권리는 영구 행이 없어 로또 카드가 닫혀 있으니,
   카드 슬롯(잠긴 타일 안)이 아니라 결과 화면의 묶음 안내 자리에 따로 보여 준다. 계산·결제 호출은 없다. */
function lottoViewableSavedReports(){
  try{
    if(typeof _cdResolveCurrentProfileIdForAccess==='function'&&!_cdResolveCurrentProfileIdForAccess()){
      /* 저장 프로필이 있는데 지금 다른 출생(직접 입력)을 보고 있으면 그 프로필의 리포트를 보이지 않는다. */
      var current=window.DestinyProfileManager&&window.DestinyProfileManager.storage&&typeof window.DestinyProfileManager.storage.current==='function'?window.DestinyProfileManager.storage.current():null;
      if(current&&(current.profileId||current.id))return [];
    }
  }catch(_e){return [];}
  return lottoLoadSavedReports().filter(function(item){
    var r=item&&item.unlockState===true?item.report:null;
    return !!(r&&r.moneyCondition&&r.ritualCard&&Array.isArray(r.numberInsights)&&Array.isArray(r.reflectionQuestions));
  }).reverse();
}

window.cdRenderLottoSavedReports=function(){
  var host=document.getElementById('sajuBundleOffer');
  if(!host)return false;
  var box=host.querySelector('[data-cd-lotto-saved]');
  var lottoOpen=false;
  try{lottoOpen=!!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isLottoOpen());}catch(_e){}
  var items=lottoOpen?[]:lottoViewableSavedReports();
  if(!items.length){
    if(box&&box.parentNode)box.parentNode.removeChild(box);
    return false;
  }
  var key=lottoSavedReportsKey();
  /* 해금 이벤트가 또 와도 읽고 있는 리포트를 접지 않는다. */
  if(box&&box.getAttribute('data-cd-lotto-saved')===key)return true;
  if(box&&box.parentNode)box.parentNode.removeChild(box);
  box=document.createElement('section');
  box.className='cd-lotto-saved';
  box.setAttribute('data-cd-lotto-saved',key);
  function text(key,fallback){
    try{
      if(typeof window.cdTranslate==='function'){
        var value=window.cdTranslate(key,{},fallback);
        if(value&&value!==key)return String(value);
      }
    }catch(_tErr){}
    return fallback;
  }
  box.innerHTML='<h3 class="cd-bundle-inline__title">'+lottoEsc(text('saju.bundle.lottoSavedTitle','저장해 두신 달빛 럭키 리추얼 리포트'))+'</h3>'+
    '<p class="cd-bundle-inline__desc">'+lottoEsc(text('saju.bundle.lottoSavedDesc','이미 구매해 이 기기에 저장해 두신 리포트는 언제든 다시 보실 수 있습니다.'))+'</p>'+
    items.map(function(item,index){
      return '<button type="button" class="cd-bundle-offer__more" data-cd-lotto-saved-open="'+index+'">'+lottoEsc(item.weekKey||'')+' '+lottoEsc(text('saju.bundle.lottoSavedOpen','리포트 열기'))+'</button>';
    }).join('')+
    '<div id="lottoRitualReportArea" class="lc-ritual-report-area" hidden></div>';
  Array.prototype.forEach.call(box.querySelectorAll('[data-cd-lotto-saved-open]'),function(button){
    button.addEventListener('click',function(){
      var item=items[Number(button.getAttribute('data-cd-lotto-saved-open'))];
      if(!item)return;
      renderLottoRitualReport({report:item.report,games:item.freeGames||[],weekKey:item.weekKey,generatedAt:item.generatedAt});
    });
  });
  host.insertBefore(box,host.firstChild);
  return true;
};

function renderLottoNumbers(natal, bazi){
  /* 사주 묶음(saju_lifetime_bundle) 안의 카드다. 닫힘이면 만들지 않는다. */
  try{if(!(window.CdSajuBundleOffer&&window.CdSajuBundleOffer.isLottoOpen())){try{window.CdSajuBundleOffer&&window.CdSajuBundleOffer.clearCards('lotto');}catch(_clearErr){}return;}}catch(_bundleGuardErr){return;}
  var area=document.getElementById('lottoSection');
  var card=document.getElementById('lottoCard');
  if(!area||!card||!natal)return;

  var pw=G_POWER,jg=G_JONG;
  var counts=natal.counts||{wood:0,fire:0,earth:0,metal:0,water:0};
  var els=['wood','fire','earth','metal','water'];

  var primary;
  if(pw&&pw.yongshin&&pw.yongshin.length>0) primary=pw.yongshin[0];
  else{
    var sorted=els.slice().sort(function(a,b){return (counts[b]||0)-(counts[a]||0);});
    primary=sorted[0];
  }
  var secondary=pw&&pw.yongshin&&pw.yongshin[1]?pw.yongshin[1]:(LOTTO_PAIR[primary]||'earth');
  var tertiary=jg&&jg.dominant?jg.dominant:'earth';

  var pools={};
  els.forEach(function(e){
    pools[e]=LOTTO_POOL[e].slice();
  });

  /* ── 시드 생성: 사주 팔자 + 오늘 일진 + 대운 + 회차 카운터 + 랜덤 ── */
  function buildSeed(){
    var s=0;
    var today=new Date();
    if(G_PILLARS){
      var pg=G_PILLARS;
      var gs=[pg.y.g,pg.m.g,pg.d.g,pg.h.g,pg.y.j,pg.m.j,pg.d.j,pg.h.j];
      gs.forEach(function(c,i){s+=(c.charCodeAt(0)||0)*(i+1);});
    }
    try {
      var baziToday = _coreEightChar(today.getFullYear(), today.getMonth()+1, today.getDate(), 12, 0);
      [baziToday.getYearGan(), baziToday.getMonthGan(), baziToday.getDayGan()].forEach(function(c,i){s+=(c.charCodeAt(0)||0)*(i+10);});
      [baziToday.getYearZhi(), baziToday.getMonthZhi(), baziToday.getDayZhi()].forEach(function(c,i){s+=(c.charCodeAt(0)||0)*(i+20);});
    } catch(e) {}
    try {
      if(bazi){
        var yun=bazi.getYun(GENDER==='M'?1:0);
        var list=yun.getDaYun();
        var curDw=null;
        list.forEach(function(dw,idx){
          if(idx===0)return;
          var age=dw.getStartAge();
          if(age&&age>0&&age<=CURRENT_AGE) curDw=dw;
        });
        if(curDw){
          var gz=curDw.getGanZhi();
          s += (gz[0].charCodeAt(0)||0)*30 + (gz[1].charCodeAt(0)||0)*40;
        }
      }
    } catch(e) {}
    s += today.getFullYear() * 365 + (today.getMonth()+1) * 31 + today.getDate() * (counts[primary]||1) * 13;
    try {
      if(G_PILLARS){
        var baziToday2 = _coreEightChar(today.getFullYear(), today.getMonth()+1, today.getDate(), 12, 0);
        var dGz = baziToday2.getDayGan() + baziToday2.getDayZhi();
        var dEv = analyzeFortuneGZ(dGz, G_PILLARS, '일진');
        s += (dEv.score || 50) * 7;
      }
    } catch(e) {}
    /* 회차별 고유 시드 — 매번 다른 번호 생성 */
    s += _lottoDrawCount * 77777;
    s += Math.floor(Math.random() * 99999);
    s += Date.now() % 100000;
    return s;
  }

  var seed = buildSeed();

  function seededRand(s,max){
    var x=Math.sin(s+1)*99991;
    return Math.floor((x-Math.floor(x))*max);
  }

  /* 중복 게임 확인 (이전에 뽑은 조합과 동일한지) */
  function isDuplicate(nums){
    var key=nums.join(',');
    for(var i=0;i<_lottoHistory.length;i++){
      if(_lottoHistory[i]===key) return true;
    }
    return false;
  }

  function pickGame(gameIdx){
    var maxTries=20;
    for(var t=0;t<maxTries;t++){
      var chosen=[],used={};
      var localSeed=seed+gameIdx*100+t*3137;
      var p1=pools[primary].slice();
      for(var i=0;i<2;i++){
        var idx=seededRand(localSeed+i*17,p1.length);
        var n=p1.splice(idx%p1.length,1)[0];
        if(!used[n]){used[n]=1;chosen.push(n);}
      }
      var p2=pools[secondary].slice().filter(function(n){return !used[n];});
      for(var j=0;j<2&&p2.length>0;j++){
        var idx2=seededRand(localSeed+j*23+50,p2.length);
        var n2=p2.splice(idx2%p2.length,1)[0];
        if(!used[n2]){used[n2]=1;chosen.push(n2);}
      }
      var allNums=[];
      for(var k=1;k<=45;k++){if(!used[k])allNums.push(k);}
      var remaining=6-chosen.length;
      var p3=pools[tertiary].slice().filter(function(n){return !used[n];});
      for(var m=0;m<remaining&&p3.length>0;m++){
        var idx3=seededRand(localSeed+m*37+80,p3.length);
        var n3=p3.splice(idx3%p3.length,1)[0];
        if(!used[n3]){used[n3]=1;chosen.push(n3);remaining--;m--;}
        if(chosen.length===6)break;
      }
      var leftover=allNums.filter(function(n){return !used[n];});
      while(chosen.length<6&&leftover.length>0){
        var li=seededRand(localSeed+chosen.length*71+gameIdx*13,leftover.length);
        chosen.push(leftover.splice(li%leftover.length,1)[0]);
      }
      chosen.sort(function(a,b){return a-b;});
      if(!isDuplicate(chosen)) return chosen;
    }
    /* fallback: 완전 랜덤 */
    var fb=[],fbUsed={};
    while(fb.length<6){
      var rn=Math.floor(Math.random()*45)+1;
      if(!fbUsed[rn]){fbUsed[rn]=1;fb.push(rn);}
    }
    return fb.sort(function(a,b){return a-b;});
  }

  function ballColor(n){
    if(n<=10)return 'lb-y';
    if(n<=20)return 'lb-b';
    if(n<=30)return 'lb-r';
    if(n<=40)return 'lb-g';
    return 'lb-k';
  }

  function ballHTML(n){
    return '<div class="lc-ball '+ballColor(n)+'">'+n+'</div>';
  }

  var tag=LOTTO_EL_TAG[primary]||LOTTO_EL_TAG.water;
  var resonanceNums=LOTTO_POOL[primary]?LOTTO_POOL[primary].slice(0,5).join(', ')+' …':'1, 6, 11…';

  /* 5게임 생성 & 기록 */
  var firstGameNums = [];
  var games=[];
  var gamesHTML='';
  for(var gi=0;gi<5;gi++){
    var nums=pickGame(gi);
    _lottoHistory.push(nums.join(','));
    if(gi === 0) firstGameNums = nums;
    games.push({index:gi+1,tag:LOTTO_GAME_NAMES[gi]||'균형형',nums:nums.slice()});
    gamesHTML+=
      '<div class="lc-game">'+
        '<div class="lc-game-top">'+
          '<span class="lc-game-num">GAME '+(gi+1)+'</span>'+
          '<span class="lc-game-tag" style="background:'+tag.bg+';color:'+tag.color+';border-color:'+tag.color+'33">'+lottoEsc(LOTTO_GAME_NAMES[gi]||'균형형')+'</span>'+
        '</div>'+
        '<div class="lc-balls">'+nums.map(ballHTML).join('')+'</div>'+
      '</div>';
  }

  var reasons=LOTTO_REASON[primary]||LOTTO_REASON.water;
  var weekKey=lottoWeekKey(new Date());
  var ritualState={
    natal:natal,
    bazi:bazi,
    primary:primary,
    secondary:secondary,
    tertiary:tertiary,
    tag:tag,
    weekKey:weekKey,
    generatedAt:new Date().toISOString(),
    games:games,
    firstGameNums:firstGameNums.slice(),
    resonanceNums:resonanceNums,
    drawCount:_lottoDrawCount+1
  };
  ritualState.report=buildLottoRitualReport(ritualState);
  window.__cdLottoRitualState=ritualState;

  var drawCountLabel = _lottoDrawCount > 0 ? ' ('+(_lottoDrawCount+1)+'회차 — 새 에너지 파동)' : '';

  var html=
    '<div class="lc-wrap">'+
      '<div class="lc-header">'+
        '<span class="lc-icon">☾</span>'+
        '<div class="lc-title-wrap">'+
          '<h3>퀀텀 로또 리포트</h3>'+
          '<p>사주 오행과 수리 상징으로 뽑아보는 재미용 행운 번호'+drawCountLabel+'</p>'+
        '</div>'+
      '</div>'+
      '<p class="lc-safe-note">본 콘텐츠는 오락 및 자기성찰용 콘텐츠입니다. 복권 당첨을 예측하거나 보장하지 않습니다.</p>'+
      
      '<button id="lottoDrawBtn" class="lotto-draw-btn">이번 주 상징 번호 열기</button>'+
      '<div id="lottoMachine" class="lotto-machine-container">'+
        '<div class="lotto-machine-title">수리 상징 번호를 여는 중...</div>'+
        '<div id="lottoDrawBalls" class="lotto-draw-balls"></div>'+
      '</div>'+

      '<div id="lottoResultArea" class="lotto-result-area">'+
        '<div class="lc-wave-box">'+
          '<div class="lc-wave-label">현재 수리 파동</div>'+
          '<span class="lc-resonance" style="color:'+tag.color+'">'+lottoEsc(lottoElementText(primary))+'</span>'+
          '<span style="font-size:.78rem;color:#a08040"> &nbsp;|&nbsp; 보완 후보 기반 숫자 축: '+lottoEsc(resonanceNums)+'</span>'+
        '</div>'+
        '<div class="lc-games">'+gamesHTML+'</div>'+
        '<div class="lc-reason">'+
          '<div class="lc-reason-title">수리적 해석</div>'+
          reasons.map(function(r){return '<div class="lc-reason-item">'+lottoEsc(r)+'</div>';}).join('')+
        '</div>'+
        '<div class="lc-ritual-cta">'+
          '<span>더 좋은 번호가 아닌 더 깊은 리포트입니다</span>'+
          '<strong>달빛 럭키 리추얼 리포트</strong>'+
          '<p>번호별 상징 해석과 이번 주 금전 루틴을 확인해보세요.</p>'+
          '<button type="button" class="lc-ritual-cta-btn" data-action="openLottoRitualReport" data-feature-key="'+LOTTO_RITUAL_FEATURE_KEY+'" data-coin-cost="0">'+
            '<span class="tarot-tile__title">달빛 럭키 리추얼 리포트</span>'+
            '<small>달빛 럭키 리추얼 리포트 무료로 읽기</small>'+
          '</button>'+
          '<em>무료로 즐기는 참고 콘텐츠이며, 복권 결과를 예측하거나 보장하지 않습니다.</em>'+
        '</div>'+
        '<div id="lottoRitualReportArea" class="lc-ritual-report-area" hidden></div>'+
        '<button id="lottoRedrawBtn" class="lotto-redraw-btn">다시 상징 번호 보기</button>'+
        '<div class="lotto-history-count" id="lottoHistCount"></div>'+
        '<div class="lc-disclaimer">본 콘텐츠는 오락 및 자기성찰용 콘텐츠입니다. 생성된 번호는 통계적·과학적 당첨 예측값이 아닙니다.<br>복권은 정해둔 한도 안에서 소액으로 즐겨주세요. 과몰입이 걱정된다면 구매를 멈추고 도움을 요청하세요.</div>'+
      '</div>'+ // end lottoResultArea
    '</div>';

  area.innerHTML=html;
  card.style.display='block';
  syncReportHeightFromNode(card);

  /* 히스토리 카운트 표시 */
  var histEl=document.getElementById('lottoHistCount');
  if(histEl && _lottoHistory.length>0){
    histEl.innerHTML='<span>총 '+Math.floor(_lottoHistory.length/5)+'회 열람 · '+_lottoHistory.length+'게임 생성</span>';
  }

  // Animation Logic
  var drawBtn = document.getElementById('lottoDrawBtn');
  var machine = document.getElementById('lottoMachine');
  var drawBallsBox = document.getElementById('lottoDrawBalls');
  var resultArea = document.getElementById('lottoResultArea');

  // Clear machine state when first loaded
  drawBallsBox.innerHTML = '';
  resultArea.classList.remove('show');
  
  function runDrawAnimation(){
    drawBtn.disabled = true;
    drawBtn.innerHTML = '수리 무드를 여는 중...';
    machine.classList.add('active');
    drawBallsBox.innerHTML = '';
    resultArea.classList.remove('show');
    syncReportHeightFromNode(card);

    var delay = 0;
    firstGameNums.forEach(function(n, index) {
      setTimeout(async function() {
        var ball = document.createElement('div');
        ball.className = 'lotto-draw-ball ' + ballColor(n);
        ball.innerText = n;
        drawBallsBox.appendChild(ball);
        syncReportHeightFromNode(card);
        requestAnimationFrame(function(){ syncReportHeightFromNode(card); });
      }, delay);
      delay += 600;
    });

    setTimeout(function() {
      drawBtn.style.display = 'none';
      resultArea.classList.add('show');
      syncReportHeightFromNode(card);
      setTimeout(function() {
        syncReportHeightFromNode(card);
        resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
    }, delay + 500);
  }

  if(drawBtn) {
    drawBtn.onclick = runDrawAnimation;
  }

  /* 다시 뽑기 버튼 */
  var redrawBtn = document.getElementById('lottoRedrawBtn');
  if(redrawBtn){
    redrawBtn.onclick = function(){
      _lottoDrawCount++;
      renderLottoNumbers(natal, bazi);
      /* 다시 뽑기 시에는 애니메이션 바로 실행 */
      setTimeout(function(){
        var newDrawBtn = document.getElementById('lottoDrawBtn');
        if(newDrawBtn) newDrawBtn.click();
      }, 100);
    };
  }

  setTimeout(function(){ syncReportHeightFromNode(card); }, 80);
}


/* ─────────────────────────────────────────────────────────
 * LUNAR-SOLAR HYBRID ENGINE: SUKUYO & QUANTUM SAJU
 * ───────────────────────────────────────────────────────── */
/**
 * 출생 순간(현지 벽시계)을 숙요 코어 입력으로 만든다.
 * lunarObj 에 양력 부품(solarYear…)이 있으면 그것을, 없으면 결과 화면의 표준시 출생 데이터(window._astroBirth)를 쓴다.
 * 🔴 _ziweiBirth 는 진태양시 보정값이라 쓰지 않는다 — 서버 코어도 표준시 벽시계를 UTC 로 바꾼다.
 */
function sySukuyoMomentFromBirth(lunarObj) {
    var hasSolar = lunarObj && [lunarObj.solarYear, lunarObj.solarMonth, lunarObj.solarDay].every(function (v) { return v != null && Number.isFinite(Number(v)); });
    var b = hasSolar ? {
        year: lunarObj.solarYear, month: lunarObj.solarMonth, day: lunarObj.solarDay,
        hour: lunarObj.hour, minute: lunarObj.minute,
        tz: lunarObj.timezoneOffset, lat: lunarObj.latitude, lon: lunarObj.longitude, unknownHour: lunarObj.birthTimeKnown === false
    } : window._astroBirth;
    if (!b || ![b.year, b.month, b.day].every(function (v) { return v != null && Number.isFinite(Number(v)); })) return null;
    var num = function (v, fallback) { return v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fallback; };
    return {
        year: Number(b.year), month: Number(b.month), day: Number(b.day),
        hour: num(b.hour, 12), minute: num(b.minute, 0),
        timezoneOffset: num(b.tz, 9), latitude: num(b.lat, 37.5665), longitude: num(b.lon, 126.978),
        birthTimeKnown: b.unknownHour !== true
    };
}

/**
 * 폼 입력(연월일 + 달력 종류 + 시분)을 숙요 코어 입력으로 만든다. 음력이면 한국 음양력 코어로 양력으로 옮긴다.
 * 위치·시간대는 이 파일의 다른 폼 입력과 같이 결과 화면 출생지(_astroBirth)를 따르고, 없으면 서울·KST.
 */
function sySukuyoMomentFromInput(year, month, day, calendarType, hour, minute, timeKnown) {
    var cal = String(calendarType || 'solar');
    var solar = { year: Number(year), month: Number(month), day: Number(day) };
    if (cal === 'lunar' || cal === 'lunar_leap') {
        solar = (typeof KasiEngine !== 'undefined' && typeof KasiEngine.lunarToSolar === 'function')
            ? KasiEngine.lunarToSolar(Number(year), Number(month), Number(day), cal === 'lunar_leap')
            : null;
    }
    if (!solar) return null;
    var b = window._astroBirth || window._ziweiBirth || {};
    return sySukuyoMomentFromBirth({
        solarYear: solar.year, solarMonth: solar.month, solarDay: solar.day,
        hour: hour, minute: minute, birthTimeKnown: timeKnown !== false,
        timezoneOffset: b.tz, latitude: b.lat, longitude: b.lon
    });
}

/** 코어로 월숙표의 숙과 달 황경을 계산해 lunarObj 에 싣는다. 코어가 없거나 실패하면 reject — 호출부가 기존 실패 경로로 보낸다. */
var syAstronomyPending = new Map();
function syComputeSukuyoAstronomy(lunarObj, moment) {
    if (!moment || typeof window.__cdCalculateSukuyoAstronomy !== 'function') {
        return Promise.reject(new Error('SUKUYO_ASTRONOMY_CORE_UNAVAILABLE'));
    }
    var key = JSON.stringify(moment);
    var pending = syAstronomyPending.get(key);
    if (!pending) {
      var started = performance.now();
      pending = Promise.resolve().then(function () { return window.__cdCalculateSukuyoAstronomy(moment); })
        .finally(function () { performance.measure('sukuyo:astronomy', {start:started,end:performance.now()}); syAstronomyPending.delete(key); });
      syAstronomyPending.set(key, pending);
    }
    return pending.then(function (astronomy) { return Object.assign({}, lunarObj || {}, astronomy); });
}

function calcSukuyoData(lunarObj, opt = { leapRule: 'current' }) {
    if (!lunarObj) return null;

    const mansions27 = [
        { name: "각", ch_name: "角" }, { name: "항", ch_name: "亢" }, { name: "저", ch_name: "氐" },
        { name: "방", ch_name: "房" }, { name: "심", ch_name: "心" }, { name: "미", ch_name: "尾" }, { name: "기", ch_name: "箕" },
        { name: "두", ch_name: "斗" }, { name: "여", ch_name: "女" }, { name: "허", ch_name: "虛" },
        { name: "위", ch_name: "危", is_first_wi: true }, { name: "실", ch_name: "室" }, { name: "벽", ch_name: "壁" },
        { name: "규", ch_name: "奎" }, { name: "루", ch_name: "婁" },
        { name: "위", ch_name: "胃", is_second_wi: true }, { name: "묘", ch_name: "昴" }, { name: "필", ch_name: "畢" },
        { name: "자", ch_name: "觜" }, { name: "삼", ch_name: "參" },
        { name: "정", ch_name: "井" }, { name: "귀", ch_name: "鬼" }, { name: "류", ch_name: "柳" },
        { name: "성", ch_name: "星" }, { name: "장", ch_name: "張" }, { name: "익", ch_name: "翼" }, { name: "진", ch_name: "軫" }
    ];

    // 🔴 수(宿)는 코어(js/core/sukuyo-astronomy.js, 서버는 worker/lib/sukuyo-coordinate.js)가 정한 값을 그대로 쓴다.
    //    rule 이 월숙표면 코어가 정한 mansionIdx, 표식이 없으면(앞서 산 결과) 달 황경으로 정한 숙이다. 여기서 음력 날짜로 다시 세지 않는다.
    //    계산값은 호출부가 syComputeSukuyoAstronomy 로 먼저 실어 온다.
    if (!Number.isFinite(Number(lunarObj.moonEclipticLongitude)) || typeof window.__cdBuildSukuyoFromMoonLongitude !== 'function') return null;
    const astronomy = window.__cdBuildSukuyoFromMoonLongitude(lunarObj.moonEclipticLongitude);
    if (!astronomy || !Number.isInteger(astronomy.mansionIdx)) return null;
    const byTable = lunarObj.rule === 'lunar-table-v1' && Number.isInteger(lunarObj.mansionIdx) && lunarObj.mansionIdx >= 0 && lunarObj.mansionIdx < 27;
    const finalIdx = byTable ? lunarObj.mansionIdx : astronomy.mansionIdx;
    lunarObj.lunarMansion = finalIdx;
    let m_data = mansions27[finalIdx];
    let m = m_data.name;

    const baseData = {
        "각": {icon:"✨",celebs:"아인슈타인, 마리 퀴리",talent:95,
            core:"각숙(角宿)는 동방 청룡의 뿔을 상징하는 첫 번째 별자리입니다. 우주적 문명의 씨앗을 품고 태어난 혼으로, 새로운 시대를 여는 창조의 빛을 내면에 가득 담고 있습니다. 당신은 세상이 미처 보지 못한 것을 먼저 보는 선각자입니다. 끊임없이 창조를 갈망하며, 아름다움과 진리를 향한 열정이 삶의 원동력입니다. 어떤 상황에서도 새로운 가능성을 발견하는 눈을 지녔습니다.",
            hidden:"화려한 무대 뒤편, 각숙는 인정과 사랑에 대한 깊은 갈망을 숨기고 있습니다. 강렬하게 빛나지만 내면 깊은 곳에서는 자신이 충분히 사랑받고 있는지 끊임없이 확인하고 싶어합니다. 타인의 시선에 무관한 척하지만 실은 큰 영향을 받습니다. 그러나 이 예민한 감수성이야말로 당신의 창조력의 진짜 원천입니다. 이 내면의 갈망을 예술이나 창작으로 승화시키면 천재적 경지에 이릅니다.",
            karma:"각숙 태생은 어디서나 모임의 중심이 되는 타고난 자석입니다. 첫인상부터 빛나는 존재감으로 상대의 마음을 사로잡으며, 세대와 배경을 넘나드는 유연한 소통 능력을 지녔습니다. 다만 너무 많은 관계에 에너지를 쏟다가 정작 소중한 인연을 놓치는 실수를 경계해야 합니다. 적의 마음도 무장해제시키는 당신의 매력은 인생 최고의 자산입니다. 특히 창의적이고 감수성 풍부한 이들과 깊은 유대가 형성됩니다.",
            mantra:"\"아직 세상에 없는 것을 만들어라. 두려움은 창조의 반대편이 아니라 창조의 연료다.\"",
            desc:"화려한 무대 위의 별처럼 자신을 드러내는 것을 즐기며, 탁월한 창조력과 예술적 기질을 지녔습니다.",
            work:"독창적인 아이디어와 기획력이 뛰어나 사람들의 이목을 끄는 직업이나 엔터테인먼트 분야에서 두각을 나타냅니다.",
            love:"로맨틱한 분위기를 중시하며 감정 표현이 솔직하여 연애에서도 주도적인 역할을 합니다.",
            wealth:"자신의 능력을 활용해 부를 창출하며, 감정적 지출을 통제해야 더 큰 부를 모읍니다."},
        "항": {icon:"🌟",celebs:"스티브 잡스, 오프라 윈프리",talent:90,
            core:"항숙(亢宿)는 청룡의 목을 의미합니다. 항숙는 하늘의 뜻을 땅에 전달하는 사자(使者)로 태어난 영혼입니다. 원칙과 정의를 향한 불꽃 같은 신념이 당신의 존재 이유입니다. 한번 방향을 잡으면 폭풍 속에서도 흔들리지 않는 불굴의 의지를 지니고 있습니다. 이 세상에 작은 정의라도 바로 세우기 위해 이 별 아래 태어났습니다.",
            hidden:"항숙의 이면에는 타협할 줄 아는 유연함에 대한 은밀한 동경이 있습니다. 강직한 원칙주의자이면서도 때로는 잠시 내려놓고 쉬고 싶다는 여린 마음을 품고 있습니다. 완벽한 무결함을 추구하다 스스로를 가장 혹독하게 채찍질하는 것이 이 별의 그늘입니다. 당신이 타인에게 가장 따뜻하게 건네야 할 위로를 가장 먼저 당신 자신에게 건네십시오.",
            karma:"항숙는 어디서나 정신적 기둥이 되는 별입니다. 사람들은 당신의 흔들리지 않는 신뢰감에 본능적으로 의지하려 합니다. 리더로서의 아우라가 강해 때로는 자신도 모르게 무리를 이끌고 있습니다. 다만 나와 의견이 다른 사람에게도 공간을 허용하는 포용력을 기른다면 영향력이 배로 커집니다. 원칙을 지키되 사람을 잃지 않는 지혜가 평생 화두입니다.",
            mantra:"\"내가 지키는 원칙이 곧 내가 사는 세계다. 세계를 바꾸려면 먼저 내 원칙을 굳건히 세워라.\"",
            desc:"강직하고 원칙을 중시하며, 한번 목표를 세우면 끝까지 밀고 나가는 불굴의 의지와 추진력을 지녔습니다.",
            work:"리더십이 강해 독립적으로 일하거나 대장을 맡아야 직성이 풀리는 타고난 지도자입니다.",
            love:"신중하고 진지하지만 한 번 마음을 열면 헌신적입니다.",
            wealth:"스스로 길을 개척하여 자수성가하는 타입으로, 차근차근 안정적인 재물 기반을 다져갑니다."},
        "저": {icon:"⭐",celebs:"빌 게이츠, 워런 버핏",talent:88,
            core:"저숙(氐宿)는 청룡의 발톱을 나타내며, 대지에 단단히 뿌리 내리는 힘과 인내의 원형입니다. 조용하지만 한 번 쥐면 절대 놓지 않는 강인함이 저숙의 본질입니다. 겉으로는 부드럽고 온화해 보여도 내면에는 산을 깎아낼 듯한 집념이 숨어 있습니다. 지혜와 끈기로 오랜 시간에 걸쳐 삶을 완성해 나가는 장인의 별입니다.",
            hidden:"저숙는 타인에게 보여주지 않는 깊은 감정의 강을 흐르게 합니다. 무뚝뚝해 보이지만 상처를 쉽게 받으며, 그 상처를 오래 품는 경향이 있습니다. 배신이나 믿음에 대한 상처는 좀처럼 치유되지 않지만, 반대로 한 번의 진심 어린 위로에는 온 마음을 여는 순수함도 공존합니다. 무한한 인내심 아래에 누구보다도 풍부한 감정을 품고 있음을 기억하십시오.",
            karma:"저숙 태생은 한결같고 믿음직한 사람의 상징입니다. 세월이 지날수록 주변 사람들이 당신의 가치를 깨닫게 됩니다. 화려하지 않지만 누구보다 깊고 진실된 관계를 맺으며, 그 관계가 결정적인 순간에 당신을 구하는 인연이 됩니다. 재물과 인맥 모두 과시보다 내실에 집중하는 당신의 방식이 결국 승리합니다.",
            mantra:"\"조금 느리면 어떤가. 뿌리가 깊은 나무는 폭풍에도 쓰러지지 않는다.\"",
            desc:"부드러운 외면 속에 굳센 내면을 숨기고 있는 외유내강형입니다. 지혜롭고 끈기가 강합니다.",
            work:"묵묵히 주어진 일을 완수해내며, 장기적인 프로젝트나 연구 분야에서 크게 성공합니다.",
            love:"감정이 깊어지면 평생을 바라볼 정도로 진득한 사랑을 합니다. 배신을 가장 싫어합니다.",
            wealth:"저축과 투자에 천부적인 감각이 있습니다. 티끌 모아 태산을 이루는 재물운의 소유자입니다."},
        "방": {icon:"🌠",celebs:"일론 머스크, 제프 베이조스",talent:92,
            core:"방숙(房宿)는 동방 청룡의 심장을 뜻합니다. 하늘의 마부좌로 불리며, 당당함과 권위, 그리고 성공을 향한 불꽃을 가슴에 품고 태어납니다. 방숙 아래 태어난 영혼은 이 세상에서 가시적인 성취와 명예를 빛내기 위해 왔습니다. 타고난 천기가이자 승부사로, 어떤 상황에서도 기회를 포착하는 날카로운 눈을 지녔습니다.",
            hidden:"방숙의 이면에는 사랑받고 싶다는 깊은 감정적 갈증이 있습니다. 성공과 지위로 자신의 가치를 증명하려 하지만, 진정으로 원하는 것은 조건 없는 사랑과 인정입니다. 때로는 친밀한 관계를 지배력으로 통제하려는 습성 뒤에 사실은 버림받을까 두렵다는 내면의 아이가 숨어 있습니다. 이 취약성을 인정하는 순간 오히려 더 큰 카리스마가 생겨납니다.",
            karma:"방숙는 군중을 움직이는 천부적인 카리스마를 지닙니다. 당신이 말하면 사람들은 귀를 기울이고, 당신이 결정하면 따르고 싶게 만드는 묘한 권위가 있습니다. 사람을 보는 눈이 탁월해 자신에게 필요한 인재와 기회를 자연스럽게 끌어당깁니다. 소유욕을 다소 내려놓고 협력자를 진심으로 신뢰하면, 당신의 제국은 한계 없이 확장됩니다.",
            mantra:"\"진정한 권력은 사람을 지배하는 것이 아니라, 사람이 스스로 따르게 만드는 것이다.\"",
            desc:"어디서나 이목을 끄는 카리스마를 지녔으며, 재물과 명예에 대한 야망과 성취욕이 매우 큽니다.",
            work:"수완이 좋고 눈치가 빨라 협상과 비즈니스에 능합니다.",
            love:"이성에게 인기가 많아 낭만적인 연애를 즐기지만 소유욕이 강합니다.",
            wealth:"일생을 통해 재물이 마르지 않지만 과시욕에 의한 낭비도 주의해야 합니다."},
        "심": {icon:"💫",celebs:"마이클 잭슨, 마돈나",talent:96,
            core:"심숙(心宿)는 동방 청룡의 심장 중의 심장, 우주의 맥박이 뛰는 곳입니다. 안타레스(Antares)라 불리는 일등성이 바로 이 심수입니다. 심숙 아래 태어난 영혼은 인간의 무의식 가장 깊은 곳을 직관으로 탐색하는 능력을 타고납니다. 진실과 거짓을 순식간에 간파하는 눈을 가졌으며, 그 힘으로 세상의 이면을 꿰뚫는 탐정이자 심리학자입니다.",
            hidden:"심숙는 극단적인 감정의 두 극점을 동시에 품고 있습니다. 타인을 매료시키는 강렬한 마성 뒤편에는 자신도 누군가에게 완전히 사로잡히고 싶다는 열망이 있습니다. 강한 자아 이면에는 통제하지 못하는 취약한 감정들이 소용돌이칩니다. 이 내면의 혼돈을 예술이나 창작으로 표현할 때 세상이 놀랄 작품이 탄생합니다. 당신의 '어두운 면'은 결점이 아니라 깊이입니다.",
            karma:"심숙는 어디서나 보이지 않는 실권을 쥐는 그림자 리더의 별입니다. 당신이 원하지 않아도 주변의 비밀과 속내가 자연스럽게 흘러들어옵니다. 이 정보와 심리적 통찰력을 악용하지 않고 상대를 위한 방향으로 쓸 때 당신은 탁월한 조언자이자 치유자가 됩니다. 사람들은 당신의 눈빛 하나에서 자신이 완전히 이해받는다고 느낍니다.",
            mantra:"\"다른 사람의 마음속에 들어갈 수 있다면, 당신은 세상에서 가장 무서운 힘을 가진 것이다.\"",
            desc:"타인의 속마음을 꿰뚫어 보는 직관력과 사람을 매료시키는 마성을 동시에 지니고 있습니다.",
            work:"치밀하게 천기를 세우고 상황을 통제하는 능력이 뛰어납니다. 정치, 상담, 심리 분야에 탁월합니다.",
            love:"극적이고 파괴적인 사랑에 끌리는 경향이 있으며, 애증의 관계가 많습니다.",
            wealth:"은밀한 투자로 부를 불립니다. 속내를 알 수 없어 금전 거래에 조심해야 합니다."},
        "미": {icon:"☄️",celebs:"레오나르도 다빈치, 미켈란젤로",talent:100,
            core:"미숙(尾宿)는 청룡의 꼬리로, 맹렬하게 휘두르며 세상에 파문을 일으키는 전투의 별입니다. 미숙 아래 태어난 영혼은 이 세상에 거대한 변화를 일으키기 위해 왔습니다. 어떤 시련도 오히려 전투 의지를 다지는 연료로 삼는 강인한 생명력을 지녔습니다. 삶의 모든 도전에서 물러서지 않는 진정한 투사이며, 이 세상과 가장 치열하게 맞붙는 별입니다.",
            hidden:"미숙는 치열한 전사의 이면에 깊은 피로와 휴식에 대한 갈망을 숨기고 있습니다. 언제나 싸우고 이겨야 한다는 강박에서 벗어나 그냥 존재해도 된다는 것을 쉽게 믿지 못합니다. 또한 쉽게 상처받지 않을 것처럼 보이는 외면 뒤에는, 첫 감정 그대로를 순수하게 간직하는 소년·소녀 같은 마음이 있습니다. 그 순수함을 지키는 것이 당신의 진짜 강함입니다.",
            karma:"미숙 태생의 에너지는 주변에 강렬하게 전달됩니다. 당신이 어디에 있느냐에 따라 무리 전체의 온도가 달라집니다. 부당한 것에 대한 저항을 서슴지 않는 당신의 직진성은 많은 이들에게 용기를 줍니다. 다만 때로는 에너지를 낮추고 상대의 리듬에 맞추는 것이 더 큰 승리를 가져온다는 것을 기억하십시오.",
            mantra:"\"나를 쓰러뜨리려는 모든 것은 결국 나를 더 강하게 단련시키는 도구가 된다.\"",
            desc:"어떤 시련 앞에서도 굴복하지 않는 강인한 전투력과 잡초 같은 생명력을 자랑하는 독불장군입니다.",
            work:"경쟁과 도전을 즐기며 남들이 포기하는 어려운 일을 오히려 기쁘게 달려들어 성취해 냅니다.",
            love:"매우 솔직하고 열정적이며 직진하는 스타일로 쟁취하는 사랑을 원합니다.",
            wealth:"큰 돈을 만질 수도, 크게 잃을 수도 있습니다. 치고 빠지는 타이밍 감각이 핵심입니다."},
        "기": {icon:"🪐",celebs:"갈릴레오, 아이작 뉴턴",talent:98,
            core:"기숙(箕宿)는 하늘의 키(箕)로, 바람을 일으키고 세상의 씨앗을 멀리 날려 보내는 자유의 별입니다. 기숙 아래 태어난 영혼은 어떤 울타리에도 가두어질 수 없는 광야의 바람입니다. 특정 경계가 없는 세계를 유랑하며 새로운 지식과 경험을 끝없이 흡수하는 탐험가로서 이 세상에 왔습니다. 자유 그 자체가 당신의 우주적 사명입니다.",
            hidden:"기숙의 이면에는 어딘가에 정착하고 싶다는 역설적인 열망이 있습니다. 평생 자유를 갈망하면서도 어느 날 문득 돌아갈 집 한 채, 기다려줄 사람 한 명이 절실하게 그리워지는 순간이 찾아옵니다. 이 그리움과 싸우지 말고, 자유와 안정을 동시에 줄 수 있는 나만의 형태를 찾는 것이 기숙의 진정한 과업입니다.",
            karma:"기숙 태생은 어떤 집단에도 신선한 활기와 비범한 관점을 불어 넣습니다. 당신의 독특한 시각은 굳어있는 조직을 흔들어 깨우는 자극제가 됩니다. 다만 예측 불가능한 행동패턴으로 인해 신뢰를 쌓기 어려울 때가 있습니다. 자유를 유지하면서도 최소한의 약속을 지키는 균형감이 인간관계의 황금비율입니다.",
            mantra:"\"땅에 묶이지 말고 하늘을 날아라. 뿌리는 마음속에 있다.\"",
            desc:"바람처럼 자유롭고 독립적입니다. 틀에 얽매이는 것을 극한으로 싫어하는 자유 영혼입니다.",
            work:"전문적이고 독특한 자기만의 영역을 가져야 하며, 수직적인 조직 문화에서는 견디지 못합니다.",
            love:"적당한 거리를 존중해주는 친구 같은 편안한 사랑을 찾습니다.",
            wealth:"전문성을 살리면 생각 이상의 엄청난 부를 거머쥘 수 있습니다."},
        "두": {icon:"🌌",celebs:"모차르트, 베토벤",talent:97,
            core:"두숙(斗宿)는 북방 현무의 첫 별로, 하늘의 말(斗)로 세상의 경계를 측량하는 스승의 별입니다. 두숙 아래 태어난 영혼은 깊은 지혜와 넓은 시야로 세상과 사람을 올바른 방향으로 이끌기 위해 왔습니다. 선생이자 방향타이며, 어두운 길에서도 별자리를 읽어 나아갈 방향을 제시하는 인류의 나침반입니다.",
            hidden:"두숙는 모든 것을 알고 있는 것처럼 보이지만 내면에 확신하지 못하는 두려움을 품고 있습니다. 늘 현명하고 흔들림 없이 보여야 한다는 압박이 두숙의 가장 큰 짐입니다. 사실 당신도 때로는 길을 잃고 싶고, 누군가에게 기대고 싶을 때가 있습니다. 당신 역시 배울 수 있는 사람이라는 것을 인정할 때, 더 깊은 지혜가 열립니다.",
            karma:"두숙 태생 곁에는 언제나 배움을 원하는 사람들이 모여듭니다. 당신의 말 한마디가 누군가의 인생을 바꾸는 이정표가 됩니다. 권위 있게 말하지만 상대를 내려다보지 않는 진정한 어른의 아우라가 있습니다. 후배와 제자들로부터 받는 존경이 당신 삶의 가장 값진 보상 중 하나입니다.",
            mantra:"\"내가 가진 가장 위대한 지식은 내가 모른다는 것을 아는 것이다.\"",
            desc:"지혜가 깊고 사람들을 올바른 방향으로 이끄는 선구자적 기질이 있습니다.",
            work:"교육, 학문, 멘토링 분야에서 크게 존경받습니다. 큰 그림을 그리고 무리를 지휘합니다.",
            love:"연애에서도 상대를 챙겨주는 경향이 있으며, 성숙한 대상을 선호합니다.",
            wealth:"정도(正道)를 걷기 때문에 명예를 바탕으로 안정적인 궤도에 오릅니다."},
        "여": {icon:"🌙",celebs:"셰익스피어, 톨스토이",talent:93,
            core:"여숙(女宿)는 직녀성으로도 알려진 완벽주의와 절제의 별입니다. 여숙 아래 태어난 영혼은 하늘의 베를 짜는 장인처럼, 자신의 세계를 정밀하게 설계하고 완성하기 위해 이 땅에 왔습니다. 철저한 자기 수호와 품위를 삶의 기준으로 삼으며, 어떤 환경에서도 자신만의 격을 잃지 않는 귀한 영혼입니다.",
            hidden:"여숙는 완벽을 추구하다가 스스로의 감정을 억누르는 경향이 있습니다. 틀리거나 약점을 보이는 것을 극도로 싫어하기 때문에 상처를 홀로 감추고 삽니다. 또한 겉으로는 자존심이 강해 보이지만, 사실은 타인의 진심 어린 칭찬과 인정에 눈물이 날 정도로 감동받는 순수한 내면을 지녔습니다.",
            karma:"여숙 태생은 말없이 주변을 압도하는 고요한 품격이 있습니다. 시끄럽게 주장하지 않아도 그 존재만으로 장소의 격이 높아집니다. 완벽주의 때문에 가끔 주변 사람들이 압박을 느낄 수 있으므로, 실수를 함께 웃어 넘길 여유를 보여주면 관계가 훨씬 따뜻해집니다.",
            mantra:"\"완벽함은 목적지가 아니라 방향이다. 그 방향으로 걷는 과정 자체가 이미 아름답다.\"",
            desc:"철저한 자기 수호와 완벽주의의 기운입니다. 내성적이지만 권위와 체면을 깊게 중시합니다.",
            work:"책임감이 강해 맡은 일은 빈틈없이 해내며, 자기만의 확실한 기술을 가지고 일해야 성공합니다.",
            love:"자존심 때문에 먼저 다가오기를 기다리는 수동적 성향이 있습니다.",
            wealth:"계산이 빠르고 지출에 깐깐하여 재산이 결코 새어나가지 않습니다."},
        "허": {icon:"☀️",celebs:"소크라테스, 플라톤",talent:91,
            core:"허숙(虛宿)는 북방 현무의 중심에서 텅 빈 공허함과 무한한 가능성을 동시에 상징합니다. 허숙 아래 태어난 영혼은 세상의 표면이 아닌 그 이면의 본질을 탐구하기 위해 왔습니다. 물질적 풍요보다 정신적 깊이와 영적 진화를 삶의 진짜 목표로 삼으며, 깊은 철학적 사유와 높은 정신성으로 세상을 비추는 등불 같은 존재입니다.",
            hidden:"허숙는 깊은 내면의 공허함과 때로는 고독을 느낍니다. 모든 것이 무의미하게 느껴지는 실존적 위기가 찾아올 때, 허숙는 가장 고통스럽습니다. 하지만 이 공허함을 피하지 않고 직면할 때, 허숙는 비로소 자신의 진짜 힘인 심오한 이해력과 공감 능력을 발견하게 됩니다. 고독이 당신을 문드러뜨리는 것이 아니라 당신을 단련시키는 것입니다.",
            karma:"허숙 태생 곁에 있으면 사람들은 묘하게 자신의 내면을 들여다보게 됩니다. 당신은 말없이도 상대에게 깊은 성찰을 이끌어내는 거울 같은 존재입니다. 세속적인 가치보다 영적인 교감을 나눌 수 있는 소수의 깊은 인연이 당신에게는 훨씬 소중합니다.",
            mantra:"\"텅 빔 속에 모든 것이 담긴다. 나를 비울수록 우주가 나를 채운다.\"",
            desc:"복잡한 내면과 높은 정신적 깊이가 있으나 종종 고독과 공허함을 느낍니다.",
            work:"종교, 철학, 심리, 대형 구호 활동 등 정신적인 가치를 다루는 일에서 빛을 발합니다.",
            love:"영혼의 교감이 통하는 상대를 우선하며, 플라토닉 러브를 꿈꾸기도 합니다.",
            wealth:"타인을 도울 때 오히려 행운이 돌고 돌아 찾아오는 역설적 재물운이 있습니다."},
        "위1": {icon:"🔥",celebs:"알렉산더 대왕, 율리우스 카이사르",talent:89,char:"危",
            core:"위숙(危宿)는 폭풍과 벼랑 끝의 위험함을 상징하는 별로, 극한의 환경에서 최대치의 능력을 발휘하는 별입니다. 위숙 아래 태어난 영혼은 안전한 울타리 안에 머물도록 태어나지 않았습니다. 위기가 곧 기회이며, 파괴 속에서 새로운 창조를 이루어내는 진정한 개척자의 별입니다.",
            hidden:"위숙는 강한 외면 뒤에 통제에 대한 집착이 숨어 있습니다. 예측 불가능한 삶을 즐기면서도 내면 깊은 곳에서는 모든 것을 통제하고 싶어합니다. 이 모순이 때로 당신을 소진시킵니다. 삶의 모든 것을 통제할 수 없다는 것을 받아들이는 것, 그것이 위숙의 가장 큰 깨달음입니다.",
            karma:"위숙 태생이 가는 곳에는 언제나 긴장과 활기가 동시에 흐릅니다. 극한의 상황에서 당신의 진가가 드러나므로, 위기 상황에서 당신에게 도움을 요청하는 사람들이 많아집니다. 다만 너무 극단적인 행보는 주변 사람들을 지치게 하므로, 에너지 강도를 조절하는 법을 익히십시오.",
            mantra:"\"나는 위험을 피하지 않는다. 위험 속에서 나는 가장 나답다.\"",
            desc:"위험을 두려워하지 않는 개척자적 기질과 극단적인 파괴와 창조의 힘을 동시에 지녔습니다.",
            work:"변동성이 클수록 역량이 살아나지만, 방향을 정해야 성과가 안정되는 타입입니다.",
            love:"평범한 흐름보다 선명한 감정 자극에 반응하기 쉬운 연애 패턴입니다.",
            wealth:"일순간에 거부가 되기도, 바닥으로 추락하기도 합니다. 그림자 파동 수호가 과제입니다."},
        "실": {icon:"💧",celebs:"이순신, 세종대왕",talent:99,
            core:"실숙(室宿)는 천자의 궁전, 페가수스 자리의 심장부에 해당하는 웅대한 별입니다. 실숙 아래 태어난 영혼은 이 세상에 새로운 질서와 공간을 창조하기 위해 왔습니다. 장대한 기세와 진취적인 에너지로 아무것도 없는 곳에서 새로운 세계를 건설하는 선구자의 기운을 온몸에 뿜어냅니다.",
            hidden:"실숙는 모든 걸 시작하는 기세 뒤에 지속과 마무리에 대한 두려움을 감추고 있습니다. 시작의 에너지는 빠르게 올라오지만 끝을 보지 못하거나 루틴이 생기면 흥미를 잃는 경향이 있습니다. 이 패턴을 스스로 인식하고, 끝맺음을 함께 할 파트너나 실행 구조를 곁에 두는 것이 성공의 핵심입니다.",
            karma:"실숙 태생이 나타나면 정체되어 있던 분위기가 한 번에 전환됩니다. 당신의 호탕한 에너지는 주변 사람들에게 '이제 시작하면 되겠다'는 용기를 줍니다. 먼저 치고 나가는 당신을 믿고 따라오는 충성스러운 동료들이 자연스럽게 만들어집니다.",
            mantra:"\"시작은 내가 한다. 두려움은 첫 발을 내딛는 순간 사라진다.\"",
            desc:"순수하고 거침이 없으며 목표를 향해 무서운 기세로 돌진하는 진취적이고 호탕한 성격입니다.",
            work:"장애물을 뚫고 새로운 프로젝트를 시작할 때 파괴력을 냅니다. 기획과 시작의 달인입니다.",
            love:"자신의 감정을 맹신하며 불도저처럼 직진합니다.",
            wealth:"목표를 달성하면 부는 자연히 따라온다는 신념을 가집니다. 금전운의 굴곡이 깊은 편입니다."},
        "벽": {icon:"🌈",celebs:"피카소, 반 고흐",talent:95,
            core:"벽숙(壁宿)는 페가수스 자리의 완성을 뜻하는 하늘의 벽, 조화와 경계의 별입니다. 벽숙 아래 태어난 영혼은 사람과 사람 사이, 어떤 적대적인 세계에서도 화합의 다리를 놓으러 이 땅에 왔습니다. 부드러운 힘으로 가장 날카로운 갈등을 해소하는 평화의 사도입니다.",
            hidden:"벽숙는 조화를 위해 너무 많은 자신을 희생하는 경향이 있습니다. 결코 본인이 원하는 것을 먼저 말하지 않으며, 늘 상대에게 맞춰주다 내면에 억눌린 감정들이 쌓입니다. 이 감정들을 어느 순간 한꺼번에 쏟아내거나 소리 없이 등을 지는 방식으로 표출할 때 주변이 당황합니다. 자신의 욕구를 솔직하게 조금씩 표현하는 연습이 필요합니다.",
            karma:"벽숙 태생이 있으면 사람들 사이의 갈등이 신기하게도 부드러워집니다. 당신이 가진 독특한 능력은 서로 다른 두 세계 사이에 신뢰의 다리를 놓는 것입니다. 주변의 다양한 사람들을 잘 이어주는 커넥터이자 화합의 촉매제로서, 당신의 인맥은 나이가 들수록 인생의 보험이 됩니다.",
            mantra:"\"나의 따뜻함은 나를 약하게 만드는 것이 아니라, 세상에서 가장 강한 힘을 준다.\"",
            desc:"친절하고 조화로운 성정을 가지며, 타인을 돕고 사람들과 무리 없이 어울리는 세련된 사교성을 지녔습니다.",
            work:"협업과 조정 능력이 탁월해 참모나 중간 수호자 역할을 완벽하게 수행합니다.",
            love:"안정된 연애를 선호하며 상대의 의견에 양보하고 맞춰주는 부드러운 연인입니다.",
            wealth:"인맥이 곧 재물이 되어 예상치 못한 도움으로 부가 늘어나는 복이 있습니다."},
        "규": {icon:"🌺",celebs:"콜럼버스, 마젤란",talent:85,
            core:"규숙(奎宿)는 안드로메다 자리의 별들로 이루어진 문장(文章)과 기록의 별입니다. 규숙 아래 태어난 영혼은 세대를 넘어 이어질 가치와 문화를 보존하고 전달하는 사명을 가지고 왔습니다. 전통과 질서, 기품 있는 예의범절 속에서 삶의 아름다움을 발견하는 귀족적 영혼입니다.",
            hidden:"규숙는 변화를 두려워하는 보수성 뒤에 새로운 세계에 대한 은밀한 동경을 숨기고 있습니다. 안전한 울타리 안에서 안주하면서도 울타리 밖의 광경이 끊임없이 궁금합니다. 이 내면의 갈등이 규숙를 풍요롭게도, 답답하게도 만듭니다. 전통이라는 뿌리를 지키되, 한 번쯤 경계 밖으로 발을 내딛는 용기가 인생을 완성합니다.",
            karma:"규숙 태생은 함부로 대할 수 없는 은은한 품격으로 자연스럽게 타인의 존경을 받습니다. 쉽게 무리에 섞이진 않지만 한 번 관계가 형성되면 오래도록 이어지는 깊은 신뢰를 줍니다. 예의와 격식을 중시하는 당신의 세계를 이해하는 인연이 평생의 동반자가 됩니다.",
            mantra:"\"뿌리가 없는 나무는 결실을 맺지 못한다. 나는 전통이라는 뿌리 위에서 새 꽃을 피운다.\"",
            desc:"질서와 규범을 중요시하며 기품 있고 고상한 태도를 지녔습니다. 대우받기를 원합니다.",
            work:"전통적인 가치나 가업을 계승하거나 수호 감독하는 보수적인 일에 정렬되어 있습니다.",
            love:"결혼을 전제로 한 안정적인 만남을 추구하며 체통을 중시합니다.",
            wealth:"차곡차곡 재산을 쌓아 부를 지키는 확실한 성향을 가집니다."},
        "루": {icon:"🍀",celebs:"마르코 폴로, 체 게바라",talent:86,
            core:"루숙(婁宿)는 하늘의 목동이 양떼를 이끄는 별로, 사람을 모으고 이끌고 연결하는 사교성의 원천입니다. 루숙 아래 태어난 영혼은 인간과 인간 사이의 연결망을 넓혀 가며 세상을 더 풍요롭게 만들러 왔습니다. 어떤 환경에서도 살아남고 적응하는 탁월한 생존 본능을 지닌 팔방미인입니다.",
            hidden:"루숙는 쉽게 친해지는 외면 뒤에 진짜 자신을 보여주는 것에 대한 두려움을 숨기고 있습니다. 넓은 인맥을 자랑하면서도 정작 깊이 이해받는다고 느끼는 관계가 없어 외로움을 느낄 때가 있습니다. 겉과 속이 다른 것이 아니라, 진짜 자신을 누구에게 열어야 할지 모르는 것입니다. 한 명의 진심 어린 친구가 백 명의 지인보다 소중합니다.",
            karma:"루숙 태생 주변에는 항상 사람이 넘쳐납니다. 당신의 화려한 입담과 능숙한 분위기 장악 능력은 어디서나 빛을 발합니다. 당신을 통해 만나게 된 두 사람이 일생의 동반자가 되는 일도 흔합니다. 이 연결의 능력이야말로 당신의 가장 큰 사회적 자산입니다.",
            mantra:"\"나는 사람들 속에서 빛난다. 내 주변의 모든 인연은 우연이 아닌 필연이다.\"",
            desc:"사교력의 끝판왕이자 상황 적응력이 매우 뛰어납니다. 생존 본능이 뛰어나 어디서나 잘 살아남습니다.",
            work:"말솜씨와 대인 관계가 탁월하여 서비스, 세일즈, 외교 분야에 재능이 넘칩니다.",
            love:"이성과 금방 친해지며 트렌디하고 가벼운 데이트를 선호합니다.",
            wealth:"화려한 인맥과 언변을 활용하여 쉬지 않고 돈을 만들어내는 재주꾼입니다."},
        "위2": {icon:"🍁",celebs:"링컨, 처칠",talent:92,char:"胃",
            core:"위숙(胃宿)는 하늘의 창고를 의미하며, 풍요와 지식을 축적하는 별입니다. 위숙 아래 태어난 영혼은 세상의 모든 지식과 자원을 수집하고 체계화하여 더 많은 이들에게 나누기 위해 이 땅에 왔습니다. 호기심이 왕성하고 분석적이며, 진리를 탐구하는 것 자체에서 깊은 만족을 찾습니다.",
            hidden:"위숙는 모든 것을 분석하고 파악하려는 욕구 때문에 머리가 쉬지 못하는 번뇌를 겪습니다. 지나친 분석과 천기적 사고로 인해 가끔 단순하고 즉흥적인 행복을 놓칩니다. 또한 식욕이나 지식 욕구 등 뭔가를 축적하고 채우려는 충동을 통제하는 것이 평생 과제 중 하나입니다.",
            karma:"위숙 태생은 복잡한 정보를 명료하게 정리하고 상대가 이해하기 쉽게 전달하는 탁월한 능력으로 사람들에게 지적 도움을 줍니다. 당신이 가진 폭넓은 지식은 다양한 분야의 사람들 사이에서 연결고리가 됩니다. 음식을 나누는 것처럼 지식과 정보를 나누는 것이 당신의 인간관계를 풍요롭게 합니다.",
            mantra:"\"아는 것을 아는 것이 지식이고, 모르는 것을 아는 것이 지혜다.\"",
            desc:"풍부한 지식과 호기심이 무기입니다. 끊임없이 진리를 탐구하고 배우며 분석적인 성향이 짙습니다.",
            work:"기획력과 지능으로 승부하는 연구, 학문, 마케팅에 뛰어납니다.",
            love:"감정보다 머리로 사랑을 분석하려는 버릇이 있어 신중한 연애를 합니다.",
            wealth:"뛰어난 안목으로 투자하여 이익을 철저히 챙기는 지능형 부자입니다."},
        "묘": {icon:"🌲",celebs:"마틴 루터 킹, 넬슨 만델라",talent:94,
            core:"묘숙(昴宿)는 플레이아데스 성단으로 알려진 다산과 보살핌, 그리고 집단의 보호 본능을 상징하는 별입니다. 묘숙 아래 태어난 영혼은 생명과 감정을 포근하게 감싸안는 우주적 어미의 역할을 수행하기 위해 왔습니다. 온화하고 자비로운 에너지로 주변을 치유합니다.",
            hidden:"묘숙은 타인을 보살피는 역할 뒤에 깊은 애정 결핍을 숨기고 있습니다. 누군가를 돌봄으로써 역설적으로 자신이 필요한 존재임을 확인하려 하는 심리가 있습니다. 자신을 먼저 채우지 않고 타인에게만 주다 보면 어느 순간 완전히 소진되어 무너지는 경험을 할 수 있습니다. 나 자신도 사랑받아야 할 소중한 사람임을 기억하십시오.",
            karma:"묘숙 태생 곁에 있으면 사람들은 마음이 편안해집니다. 상처받은 사람들이 무의식적으로 당신에게 끌리며, 당신과의 대화 후 마음이 치유되는 경험을 합니다. 이 치유의 에너지가 당신의 가장 큰 인간관계 자산입니다. 넓게보다 깊게 연결된 소수의 관계에서 진정한 행복을 찾습니다.",
            mantra:"\"내 온기가 세상의 어딘가를 녹인다. 사랑은 줄수록 더 커진다.\"",
            desc:"직감과 육감이 남다르고 온화하며 자비롭습니다. 부드러운 매력으로 사랑받습니다.",
            work:"타인을 돌보는 의료, 복지, 보육 분야나 섬세한 디자인 분야에서 성과를 이룹니다.",
            love:"포근하게 감싸안아주는 다정한 연애를 열망합니다.",
            wealth:"타고난 인복 덕에 의식주가 떨어지는 일 없이 안락함을 유지하는 복이 따릅니다."},
        "필": {icon:"🏔️",celebs:"조지 워싱턴, 토머스 제퍼슨",talent:88,
            core:"필숙(畢宿)는 황소자리와 이어진 하늘의 그물로, 대지의 묵직함과 불변하는 신뢰를 상징합니다. 필숙 아래 태어난 영혼은 느리지만 결코 멈추지 않으며, 수천 번을 갈고 닦아 마침내 자신만의 걸작을 완성하는 장인의 정신으로 이 세상에 왔습니다. 성실함과 의리, 이 두 단어가 당신의 전부입니다.",
            hidden:"필숙는 강하고 든든한 외면 뒤에 인정받고 싶다는 간절한 열망을 품고 있습니다. 묵묵히 일하고 헌신하지만 그 노력이 제대로 인정받지 못한다고 느낄 때 상처를 크게 받습니다. 표현이 서툴러서 그렇지, 내면에는 따뜻하고 진한 감정의 흐름이 늘 있습니다. 가끔은 수고했다는 말 한 마디를 스스로에게 건네십시오.",
            karma:"필숙 태생은 시간이 지날수록 진가가 드러나는 별입니다. 처음에는 화려함이 없어 눈에 잘 띄지 않지만, 함께 할수록 그 묵직한 신뢰감이 상대방의 마음에 깊이 새겨집니다. 한 번 당신을 믿게 된 사람은 결코 곁을 떠나지 않습니다. 당신과의 관계는 평생의 자산이 됩니다.",
            mantra:"\"느린 것이 약함이 아니다. 나는 흔들리지 않는 땅처럼 언제나 그 자리에 있다.\"",
            desc:"우직한 성실함, 묵묵함의 대명사. 느리지만 결국 자신의 뜻을 끝까지 관철하는 고집쟁이입니다.",
            work:"장인정신이 필요한 물리적 노동, 장인, 제조업 분야에서 대성합니다.",
            love:"표현은 서툴지만 행동으로 진심을 증명하며 굳건하고 편안한 사랑을 줍니다.",
            wealth:"피땀 흘린 정직한 소득으로 땅이나 건물 등 실물 자산을 거대하게 소유합니다."},
        "자": {icon:"🌋",celebs:"나폴레옹, 잔 다르크",talent:90,
            core:"자숙(觜宿)는 오리온자리의 짧은 별들로 이루어진 언어와 지식의 별입니다. 자숙 아래 태어난 영혼은 말과 글로 세상을 변화시키기 위해 왔습니다. 강력한 언어 능력과 넘치는 지적 호기심으로 세상의 정보를 흡수하고 새롭게 정의하는 것이 이 영혼의 사명입니다.",
            hidden:"자숙는 언제나 말이 많고 지식이 넘쳐 보이는 외면 뒤에 정작 진심을 말하지 못하는 어려움이 있습니다. 수많은 말들 속에서 가장 중요한 감정 한 마디를 꺼내는 것이 가장 힘듭니다. 말로 모든 것을 설명할 수 있다고 믿지만, 사랑과 그리움은 결국 침묵으로 전달되기도 한다는 것을 배워야 합니다.",
            karma:"자숙 태생 주변에는 늘 다양한 사람들이 모여듭니다. 당신의 신선한 지식과 유머 감각은 어떤 모임에도 활기를 불어넣습니다. 다만 가끔 말이 지나쳐 상대를 상처입히거나 실수를 유발할 수 있으므로, 말의 힘과 함께 침묵의 힘도 함께 키우는 것이 중요합니다.",
            mantra:"\"내 말 한 마디가 세상을 바꿀 수 있다. 그러니 나는 더욱 신중하게, 더욱 진심을 담아 말한다.\"",
            desc:"언변이 타고났으며 호기심이 하늘을 찌릅니다. 때로는 지나친 참견으로 보일 수 있습니다.",
            work:"말로 하는 직업, 방송, 교육, 변호사, 언론 등에서 지식을 전파하며 성공합니다.",
            love:"말이 통하고 토론이 가능한 지적인 파트너를 사랑합니다.",
            wealth:"뛰어난 정보력을 돈으로 환전하는 능력이 있습니다."},
        "삼": {icon:"🌊",celebs:"헬렌 켈러, 앤 설리번",talent:96,
            core:"삼숙(參宿)는 오리온 자리 전체를 의미하며, 하늘에서 가장 웅장하고 극적인 별자리가 상징하는 변혁과 창조적 파괴의 별입니다. 삼숙 아래 태어난 영혼은 현재의 한계를 사정없이 깨부수고 전에 없던 새로운 세계를 만들기 위해 왔습니다. 이 세상의 혁명가입니다.",
            hidden:"삼숙은 강렬한 혁신의 에너지 뒤에 깊은 내면의 취약함을 숨기고 있습니다. 기존 질서와 충돌하고 경계를 허물고 싶어하면서도, 사실은 깊은 곳에서 진정한 소속감과 유대를 갈망합니다. 이 역설이 당신의 모든 에너지의 원천이며, 이 취약함을 아는 사람만이 진짜 당신의 친구입니다.",
            karma:"삼숙 태생이 있는 곳에는 언제나 혁신과 변화의 기운이 흐릅니다. 정체된 것들을 뒤흔드는 당신의 존재 자체가 주변 사람들에게 자극과 영감을 줍니다. 다만 너무 앞서 나가면 무리를 잃을 수 있으므로, 변화의 속도를 조율하며 동행하는 지혜도 필요합니다.",
            mantra:"\"세상의 모든 불가능은 아직 시도해보지 않은 일의 다른 이름이다.\"",
            desc:"모순을 극복하고 혁신을 이루려는 창조적 파괴의 별. 변화를 두려워하지 않는 야심가입니다.",
            work:"출장이나 이동이 잦은 무역업, 혁신적 IT, 여행업에서 크게 대성합니다.",
            love:"불같은 사랑에 빠져듭니다. 자존심이 세고 시시비비를 가려 다툼이 생깁니다.",
            wealth:"크게 투자하고 크게 회수하는 대범한 멘탈형 자산가 타입입니다."},
        "정": {icon:"🌪️",celebs:"마리 앙투아네트, 볼테르",talent:84,
            core:"정숙(井宿)는 하늘의 우물을 의미하는 별로, 차갑고 청명한 이성의 원천을 상징합니다. 정숙 아래 태어난 영혼은 세상의 모든 것을 논리와 합리의 눈으로 분류하고 체계화하기 위해 왔습니다. 냉정한 분석력으로 진실을 가려내는 탐정이자, 실행 구조의 비효율을 가장 먼저 발견하는 눈을 가졌습니다.",
            hidden:"정숙는 차갑고 이성적인 외면 뒤에 아무에게도 보여주지 않는 따뜻한 감수성을 감추고 있습니다. 감정적으로 보이는 것을 약점이라 생각하기 때문에 사랑조차도 조건과 논리로 분석하려 합니다. 하지만 누군가가 그 방어막을 뚫고 들어오는 순간, 정숙는 놀라울 정도로 깊고 헌신적인 감정을 쏟아냅니다. 가끔은 먼저 안기는 연습을 해보십시오.",
            karma:"정숙 태생은 신뢰할 수 있는 합리적인 사람으로 평가받습니다. 감정에 흔들리지 않는 냉철한 판단력 덕에 위기 상황에서 결정적인 역할을 합니다. 다만 타인의 감정을 논리로 규정하거나 무시하는 모습이 상처를 주는 경우가 있으므로, 공감 능력을 의식적으로 훈련하는 것이 중요합니다.",
            mantra:"\"세상은 논리로 이해하고, 사람은 마음으로 이해한다.\"",
            desc:"철저히 이성적이고 냉정하며 합리타당한 것을 좋아합니다. 타인과의 감정 거리를 두는 매력이 있습니다.",
            work:"금융, IT, 법률 분야의 스페셜리스트. 완벽주의자적인 면모가 강합니다.",
            love:"연애에서도 조건을 이성적으로 따지며 속을 잘 보여주지 않습니다.",
            wealth:"그림자 파동를 극도로 싫어해 분산투자로 철저히 돈을 보호합니다."},
        "귀": {icon:"🌩️",celebs:"잔 다르크, 엘리자베스 1세",talent:87,
            core:"귀숙(鬼宿)는 적귀신(積尸氣)으로도 알려진 삶과 죽음, 변환의 별입니다. 귀숙 아래 태어난 영혼은 이 세상의 표면 아래 흐르는 보이지 않는 흐름을 감지하고 미래를 예지하는 신비한 능력을 가지고 왔습니다. 직관과 영감이 발달하여 남들이 보지 못하는 것을 먼저 보는 예지의 별입니다.",
            hidden:"귀숙는 밝고 발랄한 외면 뒤에 삶과 죽음, 존재에 대한 깊은 사유를 숨기고 있습니다. 철학적이고 형이상학적인 주제에 매료되지만 쉽게 드러내지 않습니다. 또한 강렬한 직관을 따를 것인가, 이성적 판단을 따를 것인가의 갈등 속에서 소진되는 일이 많습니다. 당신의 직관을 더 신뢰하십시오.",
            karma:"귀숙 태생 곁에 있으면 사람들은 묘하게 안도감을 느낍니다. 눈에 보이지 않는 것들을 감지하는 능력 덕에 위기를 미리 알아채거나 상대의 진심을 직관적으로 파악하는 경우가 많습니다. 이 능력을 주변 사람들을 위해 쓸 때 당신은 진정한 귀인이 됩니다.",
            mantra:"\"나의 직관은 우주가 내게 보내는 메시지다. 그 소리에 귀 기울이라.\"",
            desc:"발랄하고 통통 튀며 사람들을 기분 좋게 하는 엔돌핀. 남다른 직관과 촉이 발달해 있습니다.",
            work:"순발력이 요구되는 연예계, 방송, 예술, 프리랜서 분야에서 크게 활약합니다.",
            love:"호기심이 사랑으로 발전하며 예측 불가능한 상대를 만나면 흥미를 느낍니다.",
            wealth:"감각적인 투자나 아이디어 하나로 큰 성공을 이룹니다."},
        "류": {icon:"❄️",celebs:"안네 프랑크, 헬렌 켈러",talent:91,
            core:"류숙(柳宿)는 하늘의 버드나무로, 유연하게 흔들리면서도 결코 뿌리가 뽑히지 않는 집요한 생명력을 상징합니다. 류숙 아래 태어난 영혼은 이 세상에서 한 가지를 완전히 정복하기 위해 태어났습니다. 그것이 인간이든, 예술이든, 지식이든 한 번 마음을 준 대상에게는 우주의 끝까지 매달리는 집착의 별입니다.",
            hidden:"류숙는 집념의 이면에 지극한 외로움을 품고 있습니다. 모든 것을 쏟아붓는 헌신적인 사랑을 하지만, 그 강도에 상대가 겁을 먹고 떠날 때 류숙는 깊은 공허함에 빠집니다. 이 강렬한 감정 에너지를 특정 대상이 아닌 자신의 내면을 향하게 할 때, 당신은 스스로 완전해지는 경험을 합니다.",
            karma:"류숙 태생은 한 번 인연을 맺으면 끊기 어려운 강렬한 기억을 남기는 별입니다. 당신을 잊지 못해 오랜 시간이 지나 다시 연락하는 사람들이 반드시 생깁니다. 다만 집착과 헌신의 경계를 명확히 하고, 상대방의 자유를 존중하는 사랑을 배울 때 관계가 더 깊어집니다.",
            mantra:"\"내가 사랑하는 것에 나를 바친다. 그러나 나를 잃지 않는 사랑만이 진짜 사랑이다.\"",
            desc:"외면은 유순해 보여도 내면에 불타는 집념과 광기를 품고 있습니다. 한 곳에 꽂히면 끝을 보는 집착이 강렬합니다.",
            work:"자신이 좋아하는 분야라면 미친 듯이 파고들어 그 분야 최고의 전문가 반열에 오릅니다.",
            love:"모든 것을 주고 지배하려는 강렬하고 독점적인 사랑을 합니다.",
            wealth:"목표를 성취하기 때문에 돈도 불같은 의지로 쓸어 담지만 극단적 행동으로 잃기도 쉽습니다."},
        "성": {icon:"🔥",celebs:"마이클 조던, 알렉산더",talent:98,
            core:"성숙(星宿)는 주작의 심장에 해당하는 별로, 왕자와 전사의 기운을 가득 품고 있습니다. 성숙 아래 태어난 영혼은 최고가 되어 세상 모든 곳에서 승리의 깃발을 꽂기 위해 태어났습니다. 지는 것을 용납하지 않는 투철한 승부정신과 광활한 도량이 성숙의 본질입니다.",
            hidden:"성숙는 강한 王者의 기운 뒤에 인정받지 못할 것에 대한 두려움을 가지고 있습니다. 강하게 보여야 한다는 압박이 강하기 때문에 약점이나 실패를 드러내기를 극도로 꺼립니다. 자신보다 뛰어난 존재가 나타났을 때 받는 충격이 유독 큽니다. 그러나 자신의 한계를 인정하는 강함이 더 위대한 강함임을 인생이 반드시 가르쳐 줄 것입니다.",
            karma:"성숙 태생이 있는 무리는 자연스럽게 그를 중심으로 재편됩니다. 시키지 않아도 이끄는 자리에 서게 되며, 그 책임감과 위압감은 때로는 짐이 됩니다. 자신을 위한 것과 무리를 위한 것을 명확히 구분하여 에너지를 쓸 때 당신의 리더십은 비로소 완성됩니다.",
            mantra:"\"나는 승리를 위해 태어나지 않았다. 최선을 다하는 과정이 곧 나다.\"",
            desc:"스케일이 크고 도량이 넓으며 지는 것을 무척 싫어하는 승부사. 뭇 사람들의 존중을 받습니다.",
            work:"사업이나 중책을 맡아 리더십을 발휘할 때 재능이 선명해집니다.",
            love:"헌신적인 서포터형 연인과 장수합니다.",
            wealth:"씀씀이가 크지만 그만큼 크게 버는 스케일을 갖고 있습니다."},
        "장": {icon:"⚡",celebs:"펠레, 마라도나",talent:97,
            core:"장숙(張宿)는 활짝 펼쳐진 새의 날개, 주작의 날개를 상징하는 풍요로움과 화려함의 별입니다. 장숙 아래 태어난 사람은 삶의 무대 위에서 자신의 빛으로 주변을 밝히려는 기질이 강합니다. 타고난 존재감과 강한 표현력으로 어느 자리에서나 중심에 서기 쉽습니다.",
            hidden:"장숙는 화려함의 이면에 고독을 품고 있습니다. 수많은 사람들에게 에너지를 주면서도, 정작 자신에게 아무 조건 없이 에너지를 채워주는 사람이 없다는 외로움을 느낍니다. 대중에게 사랑받는 성공과 단 한 명에게 깊이 사랑받는 것 사이에서 갈등하는 것이 장숙의 본질적 숙제입니다.",
            karma:"장숙 태생 주변에는 삶이 드라마처럼 풍요롭고 화려해집니다. 당신으로 인해 주변 사람들의 표정이 밝아지고, 환경의 분위기가 좋아질 수 있습니다. 다만 이 빛이 때로는 주변 사람들을 위축시키거나 의존하게 만들 수 있으므로, 함께 빛날 수 있도록 주변의 별들을 일으켜 세우는 지혜가 필요합니다.",
            mantra:"\"나는 세상에서 가장 화려한 무대 위에 서 있다. 그 무대는 오늘 내가 걷는 이 길이다.\"",
            desc:"화려하고 대범하며 무리의 중심에서 화제성을 이끄는 태양 같은 존재입니다.",
            work:"정치, 기획, 사업, 무대 등 화려한 곳에서 재능과 존재감을 과시합니다.",
            love:"강렬하고 열정적인 표현과 이벤트를 선호하며 중심에서 대접받는 무드를 중요시합니다.",
            wealth:"큰 재산을 소유하지만 품위 유지비로 지나치게 나가는 지출을 통제해야 합니다."},
        "익": {icon:"🌟",celebs:"타이거 우즈, 세레나 윌리엄스",talent:95,
            core:"익숙(翼宿)는 주작의 날개를 의미하며, 이 세상의 경계를 넘어 더 멀리, 더 넓게 날아가려는 완벽주의자의 별입니다. 익숙 아래 태어난 영혼은 자신이 설정한 최고 기준에 도달할 때까지 절대 멈추지 않는 순수한 추진력으로 이 세상에 왔습니다. 높은 도덕적 기준과 뜨거운 자기 규율이 익숙의 핵심입니다.",
            hidden:"익숙는 강한 완벽주의 이면에 이 세상 어딘가에 있을 이상향, 더 나은 세계에 대한 열망을 항상 품고 있습니다. 현실에 온전히 만족하지 못하고 늘 더 멀리, 더 높이를 바라보는 이 역마의 기운이 때로는 지금 이 순간의 행복을 놓치게 합니다. 지금 여기에서도 충분히 아름다움을 찾는 연습이 필요합니다.",
            karma:"익숙 태생과 관계를 맺은 이들은 자기 자신에 대한 기준이 높아지는 경험을 합니다. 당신의 완벽에 대한 헌신이 주변 사람들에게 자극이 됩니다. 다만 자신뿐 아니라 타인에게도 높은 기준을 적용하다 보면 관계에서 갈등이 생길 수 있으므로, 불완전함 속의 아름다움을 인정하는 여유를 기르십시오.",
            mantra:"\"완벽함은 내가 지금 여기서 최선을 다할 때 이미 이루어진다.\"",
            desc:"타협을 모르는 뚜렷한 철칙과 도덕성, 그리고 넓은 세상으로 향하려는 역마의 강렬한 기운이 있습니다.",
            work:"해외로 뻗어나가는 무역, 항공, 대외 협력업 등에 탁월하며, 맡은 일에 에러가 없습니다.",
            love:"도덕적이고 지적으로 성숙한 대상에게만 끌림을 느낍니다.",
            wealth:"이동·여행·해외 교류에서 재물 기회가 생기기 쉽습니다."},
        "진": {icon:"✨",celebs:"우사인 볼트, 마이클 펠프스",talent:99,
            core:"진숙(軫宿)는 주작의 꼬리를 이루는 별로, 28수의 마지막이자 새로운 사이클의 출발점을 의미합니다. 진숙 아래 태어난 영혼은 이 우주의 공전의 끝과 시작을 동시에 담고 있는 특별한 존재입니다. 섬세한 분석력과 예리한 통찰로 숨겨진 진실을 파헤치며, 완성을 향해 끊임없이 자신을 정제(精製)하는 별입니다.",
            hidden:"진숙는 완벽한 수비와 신중함의 이면에 결단에 대한 두려움을 숨기고 있습니다. 모든 것을 분석하고 완벽하게 준비하려다 정작 중요한 순간에 행동하지 못하는 분석마비에 빠질 수 있습니다. '충분히 준비되었다'는 느낌은 결코 오지 않습니다. 그냥 뛰어드는 용기가 당신에게 가장 필요한 것입니다.",
            karma:"진숙 태생은 결정적인 순간에 그 진가가 드러납니다. 조용하게 모든 것을 파악하고 있다가 가장 필요한 순간에 정확한 해결책을 제시합니다. 주변 사람들은 당신의 이 능력을 신뢰하며, 중요한 결정을 내릴 때 당신의 조언을 구합니다. 비밀을 지킬 줄 아는 믿음직한 존재로 평생의 귀인 역할을 합니다.",
            mantra:"\"마지막 한 갈음이 전체 여정을 완성한다. 지금 이 순간이 내 모든 것이다.\"",
            desc:"정밀한 분석력과 통찰력, 조심스러움을 갖췄습니다. 실용성을 중시하며 방어적인 성태를 띱니다.",
            work:"의사, 연구, 회계, 수사 분야처럼 섬세함과 비밀보장이 필요한 직군에서 인정받습니다.",
            love:"마음을 여는데 시간이 필요하며, 상처받기를 두려워해 의심을 푼 뒤에야 진정한 사랑을 줍니다.",
            wealth:"단돈 1원도 헛되이 쓰지 않으며 치밀한 자금 수호로 막대한 부를 서서히 일궈냅니다."}
    };

    const professionalSukuyoTraits = {
        "각": {
            core: "각숙(角宿)은 동방 청룡의 첫 기운처럼 새로운 흐름을 먼저 여는 숙입니다. 감각이 빠르고 가능성을 발견하는 눈이 선명하지만, 속도가 앞서면 주변의 호흡을 놓칠 수 있습니다. 시작 전에 기준과 순서를 정하면 개척성이 안정적인 성과로 이어집니다.",
            hidden: "내면에는 인정받고 싶은 마음과 스스로 길을 열어야 한다는 압박이 함께 있습니다. 반응을 급히 확인하려 하기보다 감정을 창작, 기획, 제안으로 옮길 때 각숙의 빛이 맑아집니다.",
            karma: "인연에서는 첫 만남의 인상이 강하게 남는 편입니다. 넓은 관계를 만들 수 있으나 중요한 사람에게 쓸 시간을 따로 남겨야 깊이가 생깁니다. 관계의 핵심은 매력보다 지속적인 확인입니다.",
            mantra: "\"먼저 보는 눈을 가졌다면, 먼저 정리하는 책임도 함께 지닌다.\"",
            desc: "새로운 가능성을 빠르게 감지하고 흐름의 첫 문을 여는 개척형 숙입니다.",
            work: "기획, 창작, 발표, 신규 프로젝트에서 강점이 살아납니다. 시작은 빠르게 하되 마감 기준을 분명히 둘수록 성과가 안정됩니다.",
            love: "호감 표현이 빠르고 분위기를 여는 힘이 있습니다. 상대의 속도를 확인하며 접근하면 관계가 오래 갑니다.",
            wealth: "재물은 아이디어와 실행력에서 열립니다. 충동 지출보다 목표별 예산을 나누면 흐름이 단단해집니다.",
            social: "모임에서는 화제를 먼저 여는 촉매 역할을 자연스럽게 맡습니다. 다만 관심이 빠르게 옮겨 가 마무리를 남에게 떠넘기는 인상을 줄 수 있습니다. 시작한 일의 매듭을 스스로 짓는 모습을 한 번씩 보여 주면 신뢰가 단단해집니다.",
            advice: "떠오른 생각을 24시간 안에 한 줄 계획으로 옮겨 적는 습관을 들이세요. 새 일을 벌이기 전 진행 중인 일 하나를 먼저 닫는 규칙을 정하면 개척성이 성과로 남습니다. 속도보다 완결을 인정받는 경험이 쌓일수록 각숙의 빛이 오래갑니다."
        },
        "항": {
            core: "항숙(亢宿)은 원칙과 품위를 세우는 숙입니다. 한번 정한 기준을 오래 지키는 힘이 있고, 신뢰를 쌓는 방식이 분명합니다. 다만 옳고 그름을 빠르게 가르기보다 상황의 맥락을 함께 보면 영향력이 부드러워집니다.",
            hidden: "내면에는 흔들리지 않아야 한다는 긴장이 있습니다. 완벽한 모습만 보이려 할수록 피로가 쌓이므로, 잠시 내려놓는 시간을 허락할 때 중심이 더 단단해집니다.",
            karma: "인연에서는 정신적 기둥처럼 보이기 쉽습니다. 기대를 많이 받는 만큼 부담도 따르므로, 도와줄 수 있는 범위와 지켜야 할 선을 명확히 말해야 합니다.",
            mantra: "\"원칙은 사람을 밀어내기보다 길을 밝힐 때 품격이 생긴다.\"",
            desc: "원칙, 책임, 신뢰를 중심으로 삶의 질서를 세우는 숙입니다.",
            work: "관리, 리더십, 법과 기준, 운영 책임이 있는 자리에서 강합니다. 유연한 조율을 더하면 협업 신뢰가 커집니다.",
            love: "신중하게 마음을 열지만 한번 정하면 책임감 있게 지킵니다. 판단보다 경청이 애정을 깊게 만듭니다.",
            wealth: "재물은 장기 계획과 신용에서 자랍니다. 급한 승부보다 꾸준한 축적이 잘 맞습니다.",
            social: "집단에서 기준과 신뢰의 축을 맡아 정신적 기둥이 되기 쉽습니다. 다만 옳고 그름을 빠르게 가르면 사람이 멀어질 수 있습니다. 다른 의견에도 자리를 내어 주는 여유가 영향력을 키웁니다.",
            advice: "지적하고 싶은 순간에 먼저 상대의 상황을 한 가지 물어보는 습관을 들이세요. 완벽함을 자신에게 요구하기 전에 '충분히 좋음'의 기준을 정해 두면 소진이 줄어듭니다. 원칙을 지키되 사람을 잃지 않는 균형이 평생의 과제입니다."
        },
        "저": {
            core: "저숙(氐宿)은 뿌리를 내리고 시간을 견디는 숙입니다. 겉으로는 온화해도 내면에는 쉽게 흔들리지 않는 지속력이 있습니다. 느린 전개를 약점으로 보지 않고 축적의 방식으로 쓰면 큰 안정감을 만듭니다.",
            hidden: "감정을 오래 품는 경향이 있어 서운함이 쌓이면 회복이 늦어질 수 있습니다. 감정을 기록하고 작은 대화로 풀어내면 저숙의 인내가 따뜻한 신뢰로 바뀝니다.",
            karma: "인연에서는 한결같은 사람으로 기억됩니다. 화려한 표현보다 오래 곁을 지키는 방식이 강점이며, 배신과 약속 파기에 특히 예민할 수 있습니다.",
            mantra: "\"깊이 내린 뿌리는 느리게 자라도 쉽게 마르지 않는다.\"",
            desc: "내실, 인내, 축적을 통해 삶의 기반을 다지는 숙입니다.",
            work: "장기 프로젝트, 연구, 운영, 자산 관리처럼 꾸준함이 필요한 일에 강합니다.",
            love: "천천히 믿음을 확인하며 깊어지는 사랑을 선호합니다. 약속의 일관성이 관계 안정의 핵심입니다.",
            wealth: "저축과 장기 계획에 강합니다. 작은 흐름을 놓치지 않는 습관이 재물 기반을 만듭니다.",
            social: "한결같고 믿음직한 사람으로 시간이 지날수록 가치가 드러납니다. 다만 서운함을 속으로 삭이다 관계가 갑자기 식을 수 있습니다. 작은 불편을 그때그때 말하는 연습이 오래가는 관계의 비결입니다.",
            advice: "감정이 쌓였다 싶으면 사흘을 넘기기 전에 짧게라도 표현하세요. 느린 속도를 약점으로 여기지 말고 축적의 강점으로 재해석하면 자신감이 붙습니다. 작은 대화가 저숙의 인내를 따뜻한 신뢰로 바꿔 줍니다."
        },
        "방": {
            core: "방숙(房宿)은 사람과 기회를 움직이는 주도형 숙입니다. 존재감, 협상력, 성취 욕구가 뚜렷하고 현실적인 결과를 만들어내는 힘이 있습니다. 다만 주도권이 강해질수록 상대의 자율성을 함께 살펴야 합니다.",
            hidden: "내면에는 인정받고 싶다는 감정적 갈증이 있습니다. 성과로만 마음을 증명하려 하면 관계가 긴장되므로, 취약함을 짧게라도 드러낼 때 신뢰가 깊어집니다.",
            karma: "인연에서는 중심에 서기 쉽고, 주변 사람이 자연스럽게 기대를 걸 수 있습니다. 소유보다 협력을 선택하면 방숙의 영향력이 오래 갑니다.",
            mantra: "\"진짜 힘은 사람을 묶는 데서가 아니라 함께 움직이게 하는 데서 나온다.\"",
            desc: "권위, 성취, 협상 감각으로 현실의 판을 여는 숙입니다.",
            work: "비즈니스, 협상, 조직 운영, 리더 역할에서 강합니다. 권한과 책임을 나눌수록 성과가 커집니다.",
            love: "끌림과 표현력이 강하지만 소유욕이 앞서면 부담이 됩니다. 상대의 선택권을 존중할 때 매력이 안정됩니다.",
            wealth: "큰 흐름을 잡는 감각이 좋습니다. 과시성 지출을 줄이고 장기 목표에 연결하면 재물이 모입니다.",
            social: "어디서나 중심에 서고 사람을 움직이는 카리스마가 있습니다. 다만 주도권이 강해지면 상대의 자율성을 누를 수 있습니다. 협력자에게 권한을 나눌 때 방숙의 영향력이 오래 확장됩니다.",
            advice: "성과로만 자신을 증명하려는 습관을 알아차리고, 취약함을 짧게라도 드러내 보세요. 결정 전에 상대의 선택지를 먼저 물어보면 리더십이 부드러워집니다. 소유가 아니라 신뢰로 사람을 붙들 때 판이 커집니다."
        },
        "심": {
            core: "심숙(心宿)은 깊은 감지력과 집중력을 지닌 숙입니다. 사람의 말보다 분위기와 숨은 의도를 먼저 읽는 편이며, 핵심을 파악하는 눈이 날카롭습니다. 판단이 빠른 만큼 확인 절차를 두면 통찰이 더 정확해집니다.",
            hidden: "감정의 진폭이 커질 때 혼자 모든 의미를 해석하려는 경향이 있습니다. 의심이 길어지기 전에 사실과 느낌을 분리하면 내면의 힘이 맑아집니다.",
            karma: "인연에서는 강한 인상을 남기고 깊은 대화를 끌어냅니다. 비밀과 속마음을 다루는 능력이 있으므로, 상대의 취약함을 조심스럽게 다루는 태도가 중요합니다.",
            mantra: "\"깊이 보는 눈은 조용한 확인을 거칠 때 지혜가 된다.\"",
            desc: "직관, 통찰, 집중을 통해 보이지 않는 흐름을 읽는 숙입니다.",
            work: "상담, 분석, 기획, 심리, 조사처럼 숨은 구조를 파악하는 일에 강합니다.",
            love: "강한 끌림과 깊은 몰입이 생기기 쉽습니다. 감정이 격해질수록 직접 확인하는 대화가 필요합니다.",
            wealth: "정보와 타이밍을 읽는 감각이 있습니다. 불확실한 투자는 검증 단계를 거쳐야 안정됩니다.",
            social: "깊은 대화를 끌어내고 사람의 속내를 잘 읽습니다. 그 힘이 의심으로 기울면 관계가 무거워집니다. 상대의 취약함을 조심스럽게 다루는 태도가 신뢰를 지켜 줍니다.",
            advice: "의심이 길어지기 전에 궁금한 점을 직접 물어 확인하는 습관을 들이세요. 통찰을 남을 판단하는 데가 아니라 돕는 방향으로 쓰면 조언자의 힘이 생깁니다. 감정이 격할 때는 결론을 하루 미루는 것이 지혜입니다."
        },
        "미": {
            core: "미숙(尾宿)은 돌파력과 회복력이 강한 숙입니다. 어려운 상황에서도 물러서지 않는 힘이 있고, 막힌 흐름을 뚫어내는 에너지가 있습니다. 다만 모든 장면을 승부로 만들면 피로가 커지므로 힘을 쓸 곳을 골라야 합니다.",
            hidden: "강한 태도 뒤에는 쉬고 싶은 마음과 순수한 인정 욕구가 있습니다. 계속 버티기보다 휴식과 감정 정리를 일정에 넣을 때 전투성이 건강한 추진력으로 바뀝니다.",
            karma: "인연에서는 솔직하고 뜨거운 사람으로 보입니다. 직진성은 매력이나, 상대의 리듬을 읽지 않으면 압박으로 전달될 수 있습니다.",
            mantra: "\"힘은 끝까지 밀어붙이는 데서만이 아니라 멈출 때를 아는 데서 완성된다.\"",
            desc: "도전, 회복, 돌파의 기운으로 막힌 길을 여는 숙입니다.",
            work: "경쟁, 위기 대응, 실행력이 필요한 분야에서 강합니다. 에너지 배분이 성과의 관건입니다.",
            love: "표현이 솔직하고 뜨겁습니다. 감정의 속도를 낮춰 확인하면 관계가 안정됩니다.",
            wealth: "큰 흐름을 잡을 수 있지만 변동성도 큽니다. 손절 기준과 예비 자금을 먼저 정해야 합니다.",
            social: "솔직하고 뜨거운 에너지로 주변에 용기를 줍니다. 다만 직진성이 상대의 리듬을 누르면 압박으로 전달됩니다. 힘을 쓸 곳을 고르고 상대의 속도를 살피면 매력이 안정됩니다.",
            advice: "모든 장면을 승부로 만들지 말고 정말 중요한 싸움만 고르세요. 휴식과 감정 정리를 일정에 미리 넣으면 전투력이 건강한 추진력으로 바뀝니다. 멈출 때를 아는 것이 미숙의 힘을 완성합니다."
        },
        "기": {
            core: "기숙(箕宿)은 자유로운 탐색과 확장의 숙입니다. 새로운 지식, 장소, 사람을 통해 시야를 넓히며 고정된 틀에 오래 머물기 어렵습니다. 자유를 지키면서도 최소한의 약속을 세울 때 신뢰가 생깁니다.",
            hidden: "내면에는 정착하고 싶은 마음과 떠나고 싶은 마음이 함께 있습니다. 어느 하나를 부정하지 말고, 돌아올 기준점을 만들면 불안정함이 줄어듭니다.",
            karma: "인연에서는 신선한 자극을 주는 사람으로 보입니다. 다만 예측하기 어려운 행동이 신뢰를 흔들 수 있으므로, 중요한 약속은 말보다 일정으로 남기는 편이 좋습니다.",
            mantra: "\"자유는 흩어지는 것이 아니라 나만의 기준으로 돌아올 수 있을 때 완성된다.\"",
            desc: "탐색, 이동, 확장을 통해 새로운 길을 발견하는 숙입니다.",
            work: "전문성, 독립성, 기획, 이동성이 있는 일에서 강합니다. 수직적 통제보다 자율 책임 구조가 맞습니다.",
            love: "친구 같은 편안함과 적당한 거리를 중요하게 여깁니다. 자유와 안정의 합의가 필요합니다.",
            wealth: "전문성을 넓게 연결할수록 재물 기회가 열립니다. 수입원을 분산하되 관리 기준은 단순해야 합니다.",
            social: "어느 집단에나 신선한 관점과 활기를 불어넣습니다. 다만 예측하기 어려운 행동이 신뢰를 흔들 수 있습니다. 중요한 약속만은 말보다 일정으로 남기면 자유와 신뢰를 함께 얻습니다.",
            advice: "돌아올 기준점, 즉 나만의 루틴이나 공간을 하나 만들어 두세요. 자유와 안정 중 하나를 부정하지 말고 둘을 함께 담을 형태를 찾으면 불안이 줄어듭니다. 흩어지는 힘을 나만의 기준으로 모을 때 확장이 성과가 됩니다."
        },
        "두": {
            core: "두숙(斗宿)은 방향을 제시하고 지혜를 나누는 숙입니다. 큰 그림을 보고 사람을 이끄는 감각이 있으며, 배움과 가르침을 통해 선택의 폭이 넓어질 수 있습니다. 조언이 훈계처럼 들리지 않도록 상대의 준비도를 먼저 살피는 것이 좋습니다.",
            hidden: "늘 현명해야 한다는 압박이 쌓일 수 있습니다. 모르는 것을 인정하고 배우는 자리에 설 때 두숙의 지혜는 더 깊어집니다.",
            karma: "인연에서는 길을 알려주는 사람으로 기억됩니다. 존경을 받기 쉽지만, 상대를 내려다보지 않는 태도가 관계를 오래 지킵니다.",
            mantra: "\"길을 아는 사람은 먼저 묻고, 그다음에 방향을 밝힌다.\"",
            desc: "지식, 안내, 큰 방향성을 통해 사람과 일을 이끄는 숙입니다.",
            work: "교육, 기획, 멘토링, 전략 수립에서 강합니다. 체계화 능력이 성과로 이어집니다.",
            love: "상대를 챙기고 이끌려는 마음이 큽니다. 조언보다 공감을 먼저 두면 애정이 부드러워집니다.",
            wealth: "명예와 신뢰를 기반으로 재물이 안정됩니다. 정도를 지키는 운영이 잘 맞습니다.",
            social: "곁에 배우려는 사람이 모이고 존경을 받기 쉽습니다. 다만 조언이 훈계처럼 들리면 거리가 생깁니다. 상대의 준비도를 먼저 살피고 말을 건네면 영향력이 깊어집니다.",
            advice: "가르치기 전에 먼저 질문하는 습관, 즉 '어떻게 생각해?'를 앞에 두세요. 모르는 것을 인정하고 배우는 자리에 설 때 지혜가 더 깊어집니다. 상대를 내려다보지 않는 태도가 존경을 오래 지켜 줍니다."
        },
        "여": {
            core: "여숙(女宿)은 정제, 품위, 완성도를 중시하는 숙입니다. 세밀하게 다듬고 기준을 지키는 힘이 강하며, 조용한 존재감으로 신뢰를 만듭니다. 완벽함보다 적절한 완성을 선택할 때 흐름이 가벼워집니다.",
            hidden: "약점을 보이고 싶지 않아 감정을 감추는 경향이 있습니다. 작은 실수와 부족함을 허용하면 긴장이 풀리고 관계의 온기가 살아납니다.",
            karma: "인연에서는 쉽게 가벼워지지 않는 사람으로 보입니다. 예의와 신뢰를 중요하게 여기며, 상대의 무심한 말에 깊이 상처받을 수 있습니다.",
            mantra: "\"품격은 빈틈을 없애는 데서가 아니라 마음을 흐트러뜨리지 않는 데서 생긴다.\"",
            desc: "정제된 감각과 책임감으로 삶의 질을 높이는 숙입니다.",
            work: "품질 관리, 문서, 설계, 전문 기술처럼 섬세함이 필요한 일에 강합니다.",
            love: "조심스럽게 마음을 열며 존중받는 관계를 원합니다. 칭찬과 확인이 신뢰를 키웁니다.",
            wealth: "계산과 관리에 강합니다. 지나친 절제보다 필요한 투자 기준을 세우면 균형이 좋아집니다.",
            social: "예의와 품격으로 조용한 신뢰를 만듭니다. 다만 약점을 감추려다 거리감을 줄 수 있습니다. 부족함을 살짝 드러내면 오히려 관계의 온기가 살아납니다.",
            advice: "완벽함 대신 '충분히 좋음'의 기준을 미리 정해 두세요. 감정을 감추기보다 한 가지라도 솔직히 표현하면 긴장이 풀립니다. 자신에게 관대해질수록 정제된 감각이 더 빛납니다."
        },
        "허": {
            core: "허숙(虛宿)은 비움과 성찰을 통해 본질을 보는 숙입니다. 세속적 기준보다 의미와 깊이를 중요하게 여기며, 혼자 있는 시간에 통찰이 살아납니다. 고립이 길어지지 않도록 현실의 작은 약속을 함께 붙잡는 것이 좋습니다.",
            hidden: "공허감이나 무의미감이 찾아올 때가 있습니다. 그 감정을 피하기보다 조용히 관찰하면 허숙 특유의 이해력과 공감 능력이 열립니다.",
            karma: "인연에서는 상대가 자기 내면을 돌아보게 만드는 힘이 있습니다. 넓은 관계보다 깊은 소수의 관계가 더 잘 맞습니다.",
            mantra: "\"비어 있는 자리는 사라진 곳이 아니라 새 의미가 들어올 그릇이다.\"",
            desc: "성찰, 철학, 내면의 깊이를 통해 삶의 의미를 찾는 숙입니다.",
            work: "상담, 연구, 철학, 종교, 치유, 글쓰기처럼 깊은 사유가 필요한 일에 강합니다.",
            love: "정서적 교감과 조용한 이해를 중요하게 여깁니다. 말보다 분위기와 진심을 봅니다.",
            wealth: "재물은 의미 있는 일과 연결될 때 안정됩니다. 감정적 공허를 소비로 채우지 않는 것이 중요합니다.",
            social: "상대가 자기 내면을 돌아보게 만드는 깊이가 있습니다. 넓은 관계보다 소수의 깊은 관계가 잘 맞습니다. 고립이 길어지지 않도록 현실의 작은 약속을 붙드는 것이 좋습니다.",
            advice: "공허감이 올 때 피하지 말고 조용히 관찰하며 글로 적어 보세요. 의미 있는 일 하나와 사람 한 명을 현실의 닻으로 삼으면 안정됩니다. 비어 있는 자리를 새 의미가 들어올 그릇으로 바라보면 마음이 편안해집니다."
        },
        "위1": {
            core: "위숙(危宿)은 전환점에서 힘을 발휘하는 숙입니다. 위험을 감지하고 새 길을 찾는 능력이 있으며, 위기 속에서 판단이 선명해질 수 있습니다. 다만 긴장을 계속 유지하면 소진되므로 안정 장치를 먼저 마련해야 합니다.",
            hidden: "예측할 수 없는 상황을 견디면서도 마음 깊은 곳에서는 통제 가능한 기준을 원합니다. 모든 것을 장악하려 하기보다 핵심 변수만 관리하면 불안이 줄어듭니다.",
            karma: "인연에서는 강한 자극과 변화를 가져오는 사람으로 보입니다. 매력은 크지만 상대가 지칠 수 있으므로 감정의 강도를 조절하는 지혜가 필요합니다.",
            mantra: "\"벼랑의 지혜는 무작정 뛰는 것이 아니라 발 디딜 곳을 먼저 보는 데 있다.\"",
            desc: "위기 감지와 전환 능력으로 새로운 국면을 여는 숙입니다.",
            work: "위기 대응, 전환 프로젝트, 창업, 개편 업무에서 강합니다. 리스크 목록을 먼저 만들면 성과가 안정됩니다.",
            love: "강렬한 감정과 특별한 경험에 끌립니다. 안정 규칙을 함께 정해야 관계가 오래 갑니다.",
            wealth: "재물 흐름의 기복이 생기기 쉽습니다. 큰 선택 전 손실 한도와 안전 자금을 정해야 합니다.",
            social: "강한 자극과 변화를 가져오는 사람으로 보입니다. 매력은 크지만 상대가 긴장에 지칠 수 있습니다. 감정의 강도를 조절하고 안정 규칙을 함께 정하면 관계가 오래갑니다.",
            advice: "모든 것을 장악하려 하기보다 핵심 변수 세 가지만 관리하세요. 큰 선택 전에는 물러설 지점과 안전 자금을 먼저 정해 두면 불안이 줄어듭니다. 벼랑의 지혜는 발 디딜 곳을 먼저 보는 데서 나옵니다."
        },
        "실": {
            core: "실숙(室宿)은 새 공간과 질서를 여는 숙입니다. 시작하는 힘이 크고, 비어 있는 곳에 구조를 세우는 능력이 있습니다. 다만 첫 기세가 강한 만큼 마무리 체계를 함께 갖춰야 결과가 남습니다.",
            hidden: "시작 이후의 반복과 유지에서 흥미가 떨어질 수 있습니다. 함께 점검할 사람, 일정, 마감 장치를 두면 실숙의 개시력이 완성력으로 이어집니다.",
            karma: "인연에서는 분위기를 전환시키고 사람들에게 용기를 주는 역할을 합니다. 먼저 나아가되 주변의 준비 상태를 살피면 신뢰가 깊어집니다.",
            mantra: "\"문을 여는 힘은 끝까지 불을 밝힐 때 집이 된다.\"",
            desc: "시작, 개척, 공간 창조의 힘으로 새 판을 여는 숙입니다.",
            work: "신규 사업, 기획, 공간 구성, 프로젝트 착수에 강합니다. 운영 파트너와 체크리스트가 필요합니다.",
            love: "마음이 움직이면 빠르게 다가갑니다. 상대와 속도를 맞추는 약속이 관계 안정의 핵심입니다.",
            wealth: "목표가 선명할 때 재물이 따라옵니다. 수입보다 유지 비용을 먼저 계산해야 합니다.",
            social: "분위기를 전환시키고 사람들에게 용기를 주는 역할을 합니다. 다만 마무리를 남기고 다음으로 넘어가면 신뢰가 흔들립니다. 함께 마무리할 파트너를 두면 개시력이 완성력으로 이어집니다.",
            advice: "시작할 때 마감 장치와 점검 일정을 함께 정해 두세요. 새 일을 벌이기 전 진행 중인 일의 마무리 담당을 정하면 결과가 남습니다. 문을 여는 힘은 끝까지 불을 밝힐 때 비로소 집이 됩니다."
        },
        "벽": {
            core: "벽숙(壁宿)은 조화와 경계를 함께 다루는 숙입니다. 사람과 사람 사이의 긴장을 완화하고, 서로 다른 입장을 잇는 힘이 있습니다. 다만 지나친 양보는 내면의 피로를 키우므로 자신의 요구를 분명히 해야 합니다.",
            hidden: "평화를 지키려다 감정을 뒤로 미루는 경향이 있습니다. 작은 불편함을 초기에 말하면 관계가 무너지지 않고 오히려 더 안정됩니다.",
            karma: "인연에서는 편안하고 믿을 수 있는 사람으로 보입니다. 여러 사람을 연결하는 복이 있으나, 모두를 책임지려 하면 지치기 쉽습니다.",
            mantra: "\"진짜 조화는 나를 지운 침묵이 아니라 서로의 자리를 인정하는 선에서 시작된다.\"",
            desc: "중재, 협력, 관계 조율을 통해 안정된 흐름을 만드는 숙입니다.",
            work: "협업, 상담, 조정, 서비스, 참모 역할에서 강합니다. 경계와 역할을 명확히 하면 성과가 좋아집니다.",
            love: "다정하고 안정적인 사랑을 선호합니다. 맞춰주기만 하기보다 원하는 것을 말해야 합니다.",
            wealth: "인맥과 협업이 재물로 이어질 수 있습니다. 부탁과 거래의 선을 분명히 해야 합니다.",
            social: "편안하고 믿을 수 있는 사람으로 여러 관계를 연결합니다. 다만 모두를 책임지려 하면 쉽게 지칩니다. 자신의 요구를 분명히 말할 때 조화가 건강해집니다.",
            advice: "작은 불편함을 초기에 말하는 연습을 하세요. 모두를 만족시키려는 마음을 내려놓고 지킬 선을 먼저 정하면 소모가 줄어듭니다. 나를 지운 침묵이 아니라 서로의 자리를 인정하는 데서 진짜 조화가 시작됩니다."
        },
        "규": {
            core: "규숙(奎宿)은 전통, 기록, 품격의 숙입니다. 오래 남을 가치와 형식을 중요하게 여기며, 흐트러진 것을 정돈하는 감각이 있습니다. 보수성이 강해질 때는 작은 변화를 허용해야 운이 막히지 않습니다.",
            hidden: "안정된 울타리를 원하면서도 새로운 세계에 대한 호기심이 있습니다. 익숙한 방식을 지키되 한 번씩 다른 관점을 들이면 답답함이 줄어듭니다.",
            karma: "인연에서는 쉽게 가벼워지지 않는 신뢰를 줍니다. 격식과 예의를 알아보는 사람과 깊게 이어지며, 관계도 오래 쌓아가는 편입니다.",
            mantra: "\"뿌리를 지키는 사람은 새 가지가 뻗을 자리도 함께 마련해야 한다.\"",
            desc: "전통, 기록, 품격을 통해 오래 남을 가치를 세우는 숙입니다.",
            work: "문서, 기록, 디자인, 문화, 교육, 품질 관리에서 강합니다. 기존 체계에 새 감각을 더할 때 빛납니다.",
            love: "신뢰와 예의를 중요하게 여기며 천천히 깊어집니다. 안정된 약속이 애정을 키웁니다.",
            wealth: "보수적 관리에 강합니다. 지나친 안전 선호를 조절하면 성장 기회를 놓치지 않습니다.",
            social: "격식과 예의를 알아보는 사람과 깊고 오래 이어집니다. 다만 보수성이 강해지면 거리감을 줄 수 있습니다. 다른 방식도 한 번씩 받아들이는 유연함이 관계를 넓힙니다.",
            advice: "전통을 지키되 한 달에 하나씩 새로운 시도를 허용해 보세요. 익숙한 것을 지키는 힘과 새 가지가 뻗을 자리를 함께 마련하면 운이 막히지 않습니다. 정돈된 감각에 개방성을 더할 때 규숙이 빛납니다."
        },
        "루": {
            core: "루숙(婁宿)은 연결과 생존 감각이 뛰어난 숙입니다. 사람과 장소에 빠르게 적응하고 관계망을 넓히는 힘이 있습니다. 깊이보다 넓이가 앞서면 피상적으로 보일 수 있으니 핵심 관계를 따로 관리해야 합니다.",
            hidden: "밝게 어울리면서도 마음 한편에는 쉽게 지치는 지점이 있습니다. 혼자 정리하는 시간을 확보하면 친화력이 더 맑아집니다.",
            karma: "인연에서는 쉽게 다가가기 좋은 사람으로 보입니다. 다양한 사람을 이어주는 복이 있으나, 모두에게 좋은 사람으로 남으려 할 필요는 없습니다.",
            mantra: "\"많이 아는 인연보다 오래 지킬 인연을 고를 때 연결의 복이 깊어진다.\"",
            desc: "사교, 연결, 적응력으로 관계의 길을 넓히는 숙입니다.",
            work: "영업, 네트워크, 서비스, 홍보, 협업 중심 업무에서 강합니다.",
            love: "친근하고 자연스러운 접근이 매력입니다. 가벼운 대화 안에서도 진심의 기준을 보여야 합니다.",
            wealth: "사람과 정보가 재물 기회로 이어집니다. 과소비와 체면 지출을 줄이면 안정됩니다.",
            social: "다가가기 좋고 다양한 사람을 이어 주는 복이 있습니다. 다만 넓이가 앞서면 피상적으로 보일 수 있습니다. 핵심 관계 몇을 따로 관리하면 연결의 복이 깊어집니다.",
            advice: "모두에게 좋은 사람으로 남으려는 마음을 조금 내려놓으세요. 가벼운 대화 안에서도 진심의 기준을 보여 주면 신뢰가 쌓입니다. 많이 아는 인연보다 오래 지킬 인연을 고를 때 관계가 단단해집니다."
        },
        "위2": {
            core: "위숙(胃宿)은 축적과 분석의 숙입니다. 지식, 자원, 경험을 모아 체계화하는 힘이 있으며 현실 감각이 단단합니다. 다만 지나친 분석은 결정을 늦출 수 있으므로 기준이 서면 실행으로 옮겨야 합니다.",
            hidden: "불확실한 상황에서 마음이 쉽게 예민해질 수 있습니다. 모든 가능성을 다 붙잡기보다 중요한 변수 세 가지만 남기면 안정감이 회복됩니다.",
            karma: "인연에서는 실속 있고 믿을 만한 사람으로 보입니다. 상대의 필요를 잘 파악하지만, 계산적으로 보이지 않도록 감정 표현을 함께 두는 것이 좋습니다.",
            mantra: "\"모으는 힘은 나눌 방향을 가질 때 풍요가 된다.\"",
            desc: "축적, 분석, 자원 관리로 현실 기반을 단단히 만드는 숙입니다.",
            work: "기획, 재무, 데이터, 운영, 연구처럼 정리와 축적이 필요한 일에 강합니다.",
            love: "신중하게 관찰하고 천천히 믿음을 쌓습니다. 마음을 표현하는 연습이 관계를 부드럽게 합니다.",
            wealth: "자원 관리와 분석에 강합니다. 과도한 걱정보다 실행 가능한 재정표가 필요합니다.",
            social: "실속 있고 믿을 만한 사람으로 상대의 필요를 잘 파악합니다. 다만 계산적으로 보이지 않도록 감정 표현을 함께 두어야 합니다. 마음을 짧게라도 드러내면 관계가 부드러워집니다.",
            advice: "모든 가능성을 붙잡기보다 중요한 변수 세 가지만 남기세요. 분석이 길어지면 기한을 정해 실행으로 넘어가는 규칙을 두면 좋습니다. 모으는 힘은 나눌 방향을 가질 때 풍요가 됩니다."
        },
        "묘": {
            core: "묘숙(昴宿)은 보호와 공감의 숙입니다. 사람의 마음을 부드럽게 감싸고 공동체의 안전감을 만드는 힘이 있습니다. 다만 돌봄이 과해지면 상대의 자립을 막을 수 있으니 거리를 함께 지켜야 합니다.",
            hidden: "상대의 감정을 먼저 살피다 자신의 욕구를 늦게 알아차릴 수 있습니다. 내가 필요한 것을 말하는 연습이 회복의 시작입니다.",
            karma: "인연에서는 따뜻하고 믿을 수 있는 사람으로 기억됩니다. 보호 본능이 강하지만, 구원하려는 태도는 피하는 것이 좋습니다.",
            mantra: "\"따뜻함은 모두를 품는 것이 아니라 필요한 만큼 머물 자리를 내어주는 것이다.\"",
            desc: "돌봄, 공감, 보호의 힘으로 관계의 안정감을 만드는 숙입니다.",
            work: "복지, 교육, 상담, 케어, 고객 관리처럼 사람을 살피는 일에 강합니다.",
            love: "다정하고 헌신적인 사랑을 합니다. 과보호보다 믿고 기다리는 태도가 필요합니다.",
            wealth: "사람을 돕는 흐름에서 재물 기회가 생깁니다. 감정 지출과 대신 부담하기를 조심해야 합니다.",
            social: "따뜻하고 믿을 수 있는 사람으로 관계의 안전감을 만듭니다. 다만 돌봄이 과하면 상대의 자립을 막습니다. 구원하려는 태도 대신 믿고 기다리는 거리가 필요합니다.",
            advice: "상대를 살피기 전에 '나는 지금 무엇이 필요한가'를 먼저 물으세요. 필요한 것을 말하는 연습이 회복의 시작입니다. 필요한 만큼만 머물 자리를 내어 줄 때 따뜻함이 건강해집니다."
        },
        "필": {
            core: "필숙(畢宿)은 완성도와 끈기의 숙입니다. 느리더라도 꾸준히 다듬어 결과물을 만드는 힘이 있습니다. 고집이 강해질 때는 방식보다 목적을 먼저 확인해야 막힘이 줄어듭니다.",
            hidden: "익숙한 방식에서 벗어나는 일을 부담스러워할 수 있습니다. 작은 실험을 허용하면 완성도와 유연성이 함께 살아납니다.",
            karma: "인연에서는 믿음직하고 오래가는 사람으로 보입니다. 다만 답답하다는 인상을 줄 수 있으니 감정 표현을 아끼지 않는 편이 좋습니다.",
            mantra: "\"오래 붙드는 힘은 방향을 점검할 때 작품이 된다.\"",
            desc: "근면, 완성도, 지속력으로 삶을 단단히 짓는 숙입니다.",
            work: "장기 과제, 기술, 제작, 관리, 반복 훈련이 필요한 분야에서 강합니다.",
            love: "한번 마음을 주면 오래 지키는 편입니다. 변화에 대한 두려움을 솔직히 말하면 관계가 편안해집니다.",
            wealth: "꾸준한 축적과 안정적 관리가 잘 맞습니다. 지나친 보수성은 성장 기회를 늦출 수 있습니다.",
            social: "믿음직하고 오래가는 사람으로 신뢰를 줍니다. 다만 답답하다는 인상을 줄 수 있습니다. 감정 표현을 아끼지 않으면 관계가 한결 편안해집니다.",
            advice: "고집이 생길 때 방식이 아니라 목적을 먼저 점검하세요. 작은 실험을 허용하면 완성도에 유연함이 더해집니다. 오래 붙드는 힘은 방향을 점검할 때 비로소 작품이 됩니다."
        },
        "자": {
            core: "자숙(觜宿)은 말과 판단의 숙입니다. 정보를 빠르게 모으고 핵심을 언어로 정리하는 능력이 있습니다. 말의 힘이 강한 만큼 표현의 온도를 조절하면 신뢰가 깊어집니다.",
            hidden: "생각이 빠르게 돌아갈수록 날카로운 말이 먼저 나올 수 있습니다. 침묵을 선택하는 순간도 자숙에게는 중요한 기술입니다.",
            karma: "인연에서는 지적이고 유머 있는 사람으로 보입니다. 대화가 관계를 열지만, 상대가 받아들일 수 있는 속도를 살펴야 합니다.",
            mantra: "\"말은 길을 열 수도 있고 닫을 수도 있으니, 먼저 방향을 고르고 내보내라.\"",
            desc: "언어, 판단, 정보 감각으로 상황을 정리하는 숙입니다.",
            work: "기획, 글쓰기, 발표, 상담, 영업, 분석 업무에서 강합니다.",
            love: "대화가 잘 통하는 사람에게 끌립니다. 비판보다 확인 질문을 쓰면 애정이 안정됩니다.",
            wealth: "정보와 설득력이 재물로 이어질 수 있습니다. 과한 설명과 성급한 계약은 주의해야 합니다.",
            social: "지적이고 유머 있는 대화로 관계를 엽니다. 다만 날 선 말이 먼저 나오면 신뢰가 깎입니다. 상대가 받아들일 속도를 살피며 온도를 조절하면 매력이 안정됩니다.",
            advice: "비판이 떠오를 때 확인 질문으로 바꿔 말하는 습관을 들이세요. 침묵을 선택하는 순간도 하나의 기술로 삼으면 좋습니다. 말은 먼저 방향을 고르고 내보낼 때 길을 엽니다."
        },
        "삼": {
            core: "삼숙(參宿)은 변화와 재구성의 숙입니다. 낡은 틀을 깨고 새로운 구조를 만들려는 힘이 강합니다. 변화의 속도가 빠른 만큼 주변의 안전감도 함께 챙겨야 합니다.",
            hidden: "정체된 상황을 견디기 어려워 스스로 변화를 만들 수 있습니다. 파괴보다 개선의 순서를 택할 때 삼숙의 힘이 생산적으로 쓰입니다.",
            karma: "인연에서는 강한 자극과 각성을 주는 사람으로 보입니다. 관계를 바꾸는 힘이 있으나, 상대가 따라올 시간을 주어야 합니다.",
            mantra: "\"무너뜨릴 수 있다면 다시 세울 책임까지 함께 보라.\"",
            desc: "변화, 개혁, 재구성을 통해 새 질서를 만드는 숙입니다.",
            work: "혁신, 위기 전환, 콘텐츠, 전략 개편, 기술 변화에 강합니다.",
            love: "강한 끌림과 빠른 전개가 생기기 쉽습니다. 감정의 결론을 서두르지 않는 것이 중요합니다.",
            wealth: "새 흐름을 잡는 감각이 좋습니다. 무리한 확장보다 실험 단위를 작게 나누면 안정됩니다.",
            social: "강한 자극과 각성을 주는 사람으로 관계를 바꾸는 힘이 있습니다. 다만 속도가 빠르면 상대가 따라오지 못합니다. 함께 갈 시간을 주면 변화가 순조로워집니다.",
            advice: "파괴보다 개선의 순서를 택하고 변화를 작은 단위로 나누세요. 무너뜨릴 수 있다면 다시 세울 책임까지 함께 보는 태도가 필요합니다. 주변의 안전감을 함께 챙길 때 삼숙의 힘이 성과가 됩니다."
        },
        "정": {
            core: "정숙(井宿)은 논리와 정리의 숙입니다. 차분하게 분류하고 기준을 세우며, 복잡한 문제에서 질서를 찾아냅니다. 지나친 냉정함으로 보이지 않도록 감정의 온도를 함께 전하면 좋습니다.",
            hidden: "감정을 통제하려는 습관이 강해질 수 있습니다. 모든 것을 설명하려 하기보다 느끼는 그대로를 인정하면 내면이 부드러워집니다.",
            karma: "인연에서는 합리적이고 분명한 사람으로 보입니다. 상대의 감정을 문제 해결 대상으로만 보지 않을 때 관계가 깊어집니다.",
            mantra: "\"맑은 판단은 마음을 배제할 때가 아니라 마음까지 제자리에 둘 때 완성된다.\"",
            desc: "논리, 분류, 판단력으로 혼란을 정리하는 숙입니다.",
            work: "분석, 법무, 기획, 품질 관리, 시스템 설계에 강합니다.",
            love: "신뢰와 합리적 대화를 중요하게 여깁니다. 감정 표현을 의식적으로 더하면 관계가 따뜻해집니다.",
            wealth: "계획성과 검토 능력이 재물 안정에 좋습니다. 지나친 의심은 기회를 늦출 수 있습니다.",
            social: "합리적이고 분명한 사람으로 신뢰를 줍니다. 다만 냉정해 보이면 거리감이 생깁니다. 상대의 감정을 문제로만 보지 않을 때 관계가 깊어집니다.",
            advice: "모든 것을 설명하려 하기보다 느끼는 그대로를 먼저 인정하세요. 판단 뒤에 감정 표현을 한 마디 더하면 관계가 따뜻해집니다. 맑은 판단은 마음까지 제자리에 둘 때 완성됩니다."
        },
        "귀": {
            core: "귀숙(鬼宿)은 직감과 전환의 숙입니다. 보이지 않는 기류를 빠르게 감지하고, 변화의 조짐을 먼저 알아차리는 힘이 있습니다. 감각을 믿되 현실 확인을 거치면 예감이 지혜로 바뀝니다.",
            hidden: "기분의 변화가 크거나 이유 없는 불안이 올라올 수 있습니다. 몸의 리듬과 수면을 정돈하면 직감이 더 선명해집니다.",
            karma: "인연에서는 묘하게 마음을 끌어당기는 분위기가 있습니다. 상대의 감정을 민감하게 느끼므로, 내 감정과 상대 감정을 구분하는 연습이 필요합니다.",
            mantra: "\"예감은 두려움이 아니라 방향을 알리는 작은 등불일 수 있다.\"",
            desc: "직감, 예감, 전환 감각으로 흐름의 변화를 읽는 숙입니다.",
            work: "상담, 예술, 기획, 위기 감지, 트렌드 파악에 강합니다.",
            love: "말보다 분위기와 느낌을 중요하게 여깁니다. 불안을 대화로 확인하면 관계가 안정됩니다.",
            wealth: "기회 감지는 빠르지만 기복이 있을 수 있습니다. 감정적 판단보다 확인 절차가 필요합니다.",
            social: "묘하게 마음을 끌어당기는 분위기가 있습니다. 다만 상대의 감정에 지나치게 물들 수 있습니다. 내 감정과 상대의 감정을 구분하는 연습이 관계를 지켜 줍니다.",
            advice: "불안이 올라올 때 혼자 해석하지 말고 대화로 확인하세요. 예감을 두려움이 아니라 방향을 알리는 등불로 바라보면 편안해집니다. 몸과 수면을 정돈하는 것이 직감을 지키는 첫걸음입니다."
        },
        "류": {
            core: "류숙(柳宿)은 몰입과 지속의 숙입니다. 한 번 마음을 둔 일에 깊이 들어가 끝까지 붙드는 힘이 있습니다. 몰입이 집착으로 굳지 않도록 주기적으로 숨을 고르는 시간이 필요합니다.",
            hidden: "감정을 오래 붙잡는 경향이 있어 마음이 닫히면 회복이 늦어질 수 있습니다. 감정을 몸 밖으로 꺼내는 기록과 대화가 중요합니다.",
            karma: "인연에서는 깊고 오래 남는 사람으로 보입니다. 헌신이 강하지만 상대의 반응에 지나치게 묶이면 소모가 커질 수 있습니다.",
            mantra: "\"깊이 사랑하고 깊이 몰입하되, 나를 잃지 않는 선이 필요하다.\"",
            desc: "몰입, 헌신, 지속력으로 한 분야를 깊게 파고드는 숙입니다.",
            work: "전문 연구, 예술, 장기 프로젝트, 섬세한 관리에 강합니다.",
            love: "마음이 깊고 오래갑니다. 확인받고 싶은 마음을 솔직히 말할 때 관계가 건강해집니다.",
            wealth: "꾸준히 쌓는 방식이 맞습니다. 감정에 따른 지출과 관계 비용을 조심해야 합니다.",
            social: "깊고 오래 남는 사람으로 헌신이 강합니다. 다만 상대의 반응에 지나치게 묶이면 소모가 큽니다. 나를 잃지 않는 선을 지킬 때 관계가 건강해집니다.",
            advice: "확인받고 싶은 마음을 솔직히 말로 표현하세요. 몰입이 집착으로 굳지 않도록 감정을 기록하고 대화로 꺼내는 습관이 필요합니다. 깊이 사랑하되 나를 지키는 선을 함께 두는 것이 지혜입니다."
        },
        "성": {
            core: "성숙(星宿)은 승부와 주도성의 숙입니다. 목표를 향해 힘을 모으고 결과를 만들어내는 추진력이 있습니다. 성과가 마음보다 앞서면 관계가 긴장되므로 과정의 온도를 함께 살펴야 합니다.",
            hidden: "인정받고 싶은 마음이 강해질 때 과열될 수 있습니다. 승패보다 성장 지표를 세우면 부담이 줄고 실력이 오래 갑니다.",
            karma: "인연에서는 강하고 선명한 사람으로 보입니다. 주도권을 잡는 힘은 매력이나, 상대가 함께 빛날 자리를 남겨야 합니다.",
            mantra: "\"이기는 힘은 함께 설 자리를 남길 때 오래 빛난다.\"",
            desc: "승부, 결단, 추진력으로 목표를 향해 나아가는 숙입니다.",
            work: "리더십, 경쟁, 발표, 사업, 성과 중심 업무에서 강합니다.",
            love: "표현과 확신이 뚜렷합니다. 상대의 자존심과 속도를 존중할 때 애정이 안정됩니다.",
            wealth: "성과가 재물로 연결되기 쉽습니다. 과열된 투자와 과시 지출은 조심해야 합니다.",
            social: "강하고 선명한 사람으로 주도권을 잡습니다. 다만 성과가 앞서면 관계가 긴장됩니다. 상대가 함께 빛날 자리를 남길 때 매력이 오래갑니다.",
            advice: "이기는 것보다 성장하는 지표를 세워 두세요. 상대의 자존심과 속도를 존중하면 리더십이 부드러워집니다. 함께 설 자리를 남길 때 이기는 힘이 오래 빛납니다."
        },
        "장": {
            core: "장숙(張宿)은 확장과 표현의 숙입니다. 자신의 색을 드러내고 무대의 흐름을 키우는 힘이 있습니다. 관심이 여러 곳으로 흩어질 수 있으므로 중심 주제를 정하면 빛이 더 강해집니다.",
            hidden: "화려하게 보이는 만큼 조용히 인정받고 싶은 마음이 있습니다. 외부 반응에 흔들릴 때는 내가 지키려는 가치부터 확인해야 합니다.",
            karma: "인연에서는 분위기를 밝히고 사람을 끌어당기는 힘이 있습니다. 다만 과장된 표현은 오해를 만들 수 있어 진심의 크기를 차분히 보여주는 것이 좋습니다.",
            mantra: "\"넓게 펼치는 힘은 중심을 잃지 않을 때 아름답다.\"",
            desc: "확장, 표현, 무대 감각으로 자신의 세계를 넓히는 숙입니다.",
            work: "브랜딩, 예술, 발표, 홍보, 기획, 교육 분야에서 강합니다.",
            love: "표현력이 좋고 낭만을 중요하게 여깁니다. 기대치를 솔직히 조율하면 관계가 깊어집니다.",
            wealth: "확장과 인지도가 재물로 이어질 수 있습니다. 수입보다 지출 속도를 관리해야 합니다.",
            social: "분위기를 밝히고 사람을 끌어당기는 힘이 있습니다. 다만 과장된 표현은 오해를 만듭니다. 진심의 크기를 차분히 보여 줄 때 신뢰가 쌓입니다.",
            advice: "관심이 흩어질 때 중심 주제를 하나 정해 힘을 모으세요. 외부 반응에 흔들릴 때는 내가 지키려는 가치부터 확인하면 좋습니다. 넓게 펼치는 힘은 중심을 잃지 않을 때 아름답습니다."
        },
        "익": {
            core: "익숙(翼宿)은 기준과 완성의 숙입니다. 높은 목표를 향해 꾸준히 날아오르며, 품질과 책임을 중요하게 여깁니다. 기준이 너무 높아지면 스스로와 주변을 지치게 할 수 있으니 단계별 완성을 인정해야 합니다.",
            hidden: "부족함을 참기 어려워 긴장이 쌓일 수 있습니다. 실수에서 배운 것을 기록하면 자기비판이 성장의 자료로 바뀝니다.",
            karma: "인연에서는 믿을 수 있고 엄격한 사람으로 보입니다. 애정에서도 기준이 높으므로, 상대의 노력과 마음을 자주 인정해야 합니다.",
            mantra: "\"높이 날기 위해서는 완벽한 날개보다 꾸준한 호흡이 필요하다.\"",
            desc: "완성도, 책임감, 높은 기준으로 삶의 품질을 높이는 숙입니다.",
            work: "전문직, 품질 관리, 교육, 설계, 장기 프로젝트에 강합니다.",
            love: "성실하고 책임감 있는 사랑을 원합니다. 비판보다 격려가 관계를 오래 지킵니다.",
            wealth: "계획과 관리에 강합니다. 지나친 긴장으로 좋은 기회를 미루지 않도록 주의해야 합니다.",
            social: "믿을 수 있고 엄격한 사람으로 신뢰를 줍니다. 다만 기준이 높아 상대를 지치게 할 수 있습니다. 상대의 노력과 마음을 자주 인정하면 관계가 부드러워집니다.",
            advice: "실수에서 배운 것을 기록해 자기비판을 성장의 자료로 바꾸세요. 비판보다 격려를 먼저 건네면 관계가 오래갑니다. 높이 날기 위해서는 완벽한 날개보다 꾸준한 호흡이 필요합니다."
        },
        "진": {
            core: "진숙(軫宿)은 정리와 전환의 숙입니다. 끝맺음과 다음 시작 사이의 흐름을 읽고, 복잡한 것을 마무리하는 능력이 있습니다. 결정이 늦어질 때는 완벽한 답보다 지금 정리할 한 가지를 고르는 것이 좋습니다.",
            hidden: "여러 가능성을 살피느라 마음이 쉽게 피로해질 수 있습니다. 기준을 줄이고 우선순위를 정하면 불안이 정돈됩니다.",
            karma: "인연에서는 섬세하고 사려 깊은 사람으로 보입니다. 상대의 작은 변화도 잘 알아차리지만, 과도한 걱정은 관계를 무겁게 만들 수 있습니다.",
            mantra: "\"끝을 정리하는 사람은 다음 문이 열릴 자리를 함께 만든다.\"",
            desc: "정리, 마무리, 전환 감각으로 흐름을 완성하는 숙입니다.",
            work: "정산, 편집, 분석, 마감, 운영 개선처럼 끝맺음이 중요한 일에 강합니다.",
            love: "섬세하게 살피는 사랑을 합니다. 걱정을 확인 질문으로 바꾸면 관계가 편안해집니다.",
            wealth: "손익 정리와 마감 관리에 강합니다. 결정을 미루는 비용을 줄이는 것이 중요합니다.",
            social: "섬세하고 사려 깊은 사람으로 작은 변화도 잘 알아차립니다. 다만 과도한 걱정이 관계를 무겁게 만듭니다. 걱정을 확인 질문으로 바꾸면 관계가 편안해집니다.",
            advice: "기준을 줄이고 우선순위를 정해 결정을 미루는 비용을 줄이세요. 걱정이 커질 때는 지금 정리할 한 가지에만 집중하면 좋습니다. 끝을 정리하는 사람은 다음 문이 열릴 자리를 함께 만듭니다."
        }
    };

    // The reading library uses the same editorial source; browsing never recalculates a profile.
    window.SukuyoMansionReadings = mansions27.map(function (item, index) {
        var traitKey = item.name === '위' ? (item.is_first_wi ? '위1' : '위2') : item.name;
        return { index: index, key: traitKey, name: item.name, han: item.ch_name, traits: professionalSukuyoTraits[traitKey] };
    });

    let key = m;
    if (m === "위") {
        key = m_data.is_first_wi ? "위1" : "위2";
    }

    const mapped = Object.assign({}, baseData[key] || {
        icon: "🌟", celebs: "유명인 미상", talent: 80,
        desc: "타고난 직관력과 깊은 영성을 지녔습니다.",
        work: "자신만의 길에서 천천히 기회를 발견합니다.",
        love: "신중하고 느린 호흡으로 인연을 만들어갑니다.",
        wealth: "꾸준하고 안정된 삶을 영위할 기본적인 운을 지녔습니다.",
        social: "사람들과의 관계에서 진심과 경계를 함께 지킬 때 신뢰가 쌓입니다. 모두에게 맞추기보다 지킬 선을 분명히 하면 관계가 건강해집니다. 작은 배려가 오래가는 인연을 만듭니다.",
        advice: "오늘 할 수 있는 한 가지에 집중하면 흐름이 정돈됩니다. 감정이 흔들릴 때는 결론을 서두르지 말고 잠시 숨을 고르세요. 나다운 속도를 지키는 것이 가장 큰 성장입니다."
    }, professionalSukuyoTraits[key] || {});

    lunarObj.lunarMansion = m + "(" + m_data.ch_name + ")";

    return {
        mansion: m + "(" + m_data.ch_name + ")",
        icon: mapped.icon,
        talent: mapped.talent,
        celebs: mapped.celebs,
        mansionIdx: finalIdx,
        traits: mapped
    };
}

function getDailyKarmicGuidance(lunarObj, m) {
    const today = new Date();
    // deterministic seeds
    const seed1 = today.getDate() + today.getMonth() + (m ? m.charCodeAt(0) : 0);
    const seed2 = today.getDate() * 3 + (m ? m.charCodeAt(0)*2 : 0);
    const strDate = today.getFullYear()+""+today.getMonth()+today.getDate()+m;
    
    let hashScore1 = (seed1 * 13) % 40 + 60;
    let hashScore2 = (seed2 * 17) % 40 + 60; 
    let hashScore3 = (strDate.length * seed1) % 40 + 60;
    let overall = Math.floor((hashScore1 + hashScore2 + hashScore3) / 3);
    
    function getBounded(base) {
       let val = base + ((seed1 % 11) - 5);
       if (val > 100) val = 100; if(val < 50) val = 50; return val;
    }

    function moonPhase(score) {
        if (score >= 93) return {emoji:'🌕', label:_sajuQuantumText("sq_6315_prop_label"), desc:'상징 리듬이 크게 차오른 날입니다. 결과를 단정하기보다 이미 잡은 방향을 정돈하기 좋습니다.'};
        if (score >= 83) return {emoji:'🌔', label:_sajuQuantumText("sq_6316_prop_label"), desc:'기운이 차오르는 흐름입니다. 새 일을 확정하기보다 준비를 한 걸음 앞으로 밀기 좋습니다.'};
        if (score >= 73) return {emoji:'🌓', label:_sajuQuantumText("sq_6317_prop_label"), desc:'빛과 그림자가 균형을 이루는 흐름입니다. 비교와 조율을 차분히 다루기 좋습니다.'};
        if (score >= 63) return {emoji:'🌒', label:_sajuQuantumText("sq_6318_prop_label"), desc:'작은 시작의 리듬입니다. 부담 없는 계획과 루틴을 조용히 심기 좋습니다.'};
        return               {emoji:'🌑', label:_sajuQuantumText("sq_6319_prop_label"), desc:'내면을 돌아보는 정화의 리듬입니다. 쉬고 비우며 다음 흐름을 기다리기 좋습니다.'};
    }

    const insightPool = [
        `오늘의 ${m}별 기운은 고요한 수면 위 달빛처럼 직관을 또렷하게 비춥니다. 마음속에서 오래 묵힌 질문을 차분히 정리하기 좋습니다.`,
        `${m}의 별자리 에너지가 오늘 말의 결을 다듬어줍니다. 중요한 대화나 글쓰기, 제안은 확정 전에 초안을 정리하기 좋습니다.`,
        `오늘 ${m}의 기운은 씨앗처럼 잠재적입니다. 눈에 띄는 결과보다 보이지 않는 토대를 쌓는 데 집중하면 흐름이 단단해집니다.`,
        `${m}별의 진동수가 오늘 인간관계의 감각을 깨웁니다. 오래된 인연은 성급히 붙잡기보다 가볍게 안부를 전하기 좋습니다.`,
        `오늘 ${m}의 우주적 파동은 창의력을 부드럽게 자극합니다. 평소와 다른 루트를 걸으며 작은 영감을 받아들이기 좋습니다.`,
        `${m}별은 오늘 돈을 다루는 습관을 점검하게 합니다. 오래 미룬 지출 기준이나 예산표를 차분히 정리해보세요.`,
        `${m}의 기운이 감정 에너지를 정화하는 날입니다. 과거의 집착이나 오해는 결론보다 거리 두기로 가볍게 내려놓기 좋습니다.`,
        `오늘 ${m}별의 주파수는 작은 용기를 깨웁니다. 두렵다고 미뤄온 일은 큰 결단보다 첫 준비를 시작하기 좋습니다.`,
        `${m}의 별빛이 오늘 집중력의 렌즈가 되어줍니다. 산만하게 흩어지는 에너지를 하나의 작은 목표에 모아보세요.`,
        `${m}별이 따뜻한 인연의 온기를 퍼뜨리는 날입니다. 주변 사람에게 작은 호의를 건네며 관계의 결을 부드럽게 다듬기 좋습니다.`
    ];

    const ritualColors = ['#c0a060','#7eb8d4','#c87070','#80c87e','#b080c8','#d49060','#70a8c8','#c8b070','#78c8a0','#c07090'];
    const ritualFoods = ['대추차','따뜻한 된장국','레몬물','홍삼 한 조각','흑임자죽','귤 하나','따뜻한 우유','현미밥','아몬드 한 줌','석류차'];
    const ritualActions = ['숨을 10번 고르게 쉬기','창문 열어 맑은 공기 맞기','5분간 하늘 바라보기','감사한 것 3가지 적기','좋아하는 음악 한 곡 온전히 듣기','손 씻고 물 마시기','10분 산책','잠시 눈 감고 오늘 하루 상상하기','아끼는 사람에게 메시지 보내기','일기 한 줄 쓰기'];

    const moon = moonPhase(overall);
    const insight = insightPool[seed1 % insightPool.length];
    const ritual = {
        color: ritualColors[seed2 % ritualColors.length],
        food: ritualFoods[seed1 % ritualFoods.length],
        action: ritualActions[seed2 % ritualActions.length]
    };

    return {
        overall: overall,
        relations: getBounded(hashScore1),
        love: getBounded(hashScore2),
        wealth: getBounded(hashScore3),
        moon: moon,
        insight: insight,
        ritual: ritual
    };
}

const SUKYO_MANSIONS_27 = Object.freeze([
  { key: '각', ko: '각', han: '角' },
  { key: '항', ko: '항', han: '亢' },
  { key: '저', ko: '저', han: '氐' },
  { key: '방', ko: '방', han: '房' },
  { key: '심', ko: '심', han: '心' },
  { key: '미', ko: '미', han: '尾' },
  { key: '기', ko: '기', han: '箕' },
  { key: '두', ko: '두', han: '斗' },
  { key: '여', ko: '여', han: '女' },
  { key: '허', ko: '허', han: '虛' },
  { key: '위危', ko: '위', han: '危' },
  { key: '실', ko: '실', han: '室' },
  { key: '벽', ko: '벽', han: '壁' },
  { key: '규', ko: '규', han: '奎' },
  { key: '루', ko: '루', han: '婁' },
  { key: '위胃', ko: '위', han: '胃' },
  { key: '묘', ko: '묘', han: '昴' },
  { key: '필', ko: '필', han: '畢' },
  { key: '자', ko: '자', han: '觜' },
  { key: '삼', ko: '삼', han: '參' },
  { key: '정', ko: '정', han: '井' },
  { key: '귀', ko: '귀', han: '鬼' },
  { key: '류', ko: '류', han: '柳' },
  { key: '성', ko: '성', han: '星' },
  { key: '장', ko: '장', han: '張' },
  { key: '익', ko: '익', han: '翼' },
  { key: '진', ko: '진', han: '軫' }
]);

const SUKYO_SEGMENT_ANGLE = 360 / 27;

function polarToCartesian(cx, cy, r, angleDeg) {
  var rad = (angleDeg - 90) * Math.PI / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArc(cx, cy, innerR, outerR, startAngle, endAngle) {
  var startOuter = polarToCartesian(cx, cy, outerR, startAngle);
  var endOuter = polarToCartesian(cx, cy, outerR, endAngle);
  var startInner = polarToCartesian(cx, cy, innerR, startAngle);
  var endInner = polarToCartesian(cx, cy, innerR, endAngle);
  var sweep = (endAngle - startAngle + 360) % 360;
  var largeArcFlag = sweep > 180 ? 1 : 0;

  return [
    'M', startOuter.x.toFixed(2), startOuter.y.toFixed(2),
    'A', outerR, outerR, 0, largeArcFlag, 1, endOuter.x.toFixed(2), endOuter.y.toFixed(2),
    'L', endInner.x.toFixed(2), endInner.y.toFixed(2),
    'A', innerR, innerR, 0, largeArcFlag, 0, startInner.x.toFixed(2), startInner.y.toFixed(2),
    'Z'
  ].join(' ');
}

function getSegmentAngles(index) {
  var idx = ((Number(index) % 27) + 27) % 27;
  return {
    startAngle: idx * SUKYO_SEGMENT_ANGLE,
    endAngle: (idx + 1) * SUKYO_SEGMENT_ANGLE,
    midAngle: idx * SUKYO_SEGMENT_ANGLE + SUKYO_SEGMENT_ANGLE / 2
  };
}

function syWheelEsc(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function syWheelNormalizeIndex(idx) {
  var n = Number(idx);
  if (!Number.isFinite(n)) return null;
  return ((Math.floor(n) % 27) + 27) % 27;
}

function syWheelMansion(index) {
  var idx = syWheelNormalizeIndex(index);
  if (idx == null) return null;
  return SUKYO_MANSIONS_27[idx] || null;
}

function syWheelRelationFromDistance(distance) {
  // 반환값은 "순행 d 칸 떨어진 상대에 대해 내가 선 자리"(정본 aRole)다.
  // 정본 worker/lib/sukuyo-relation-core.js 의 relationFromForwardDistance 와 27거리 전부가
  // 같아야 하며 verify:sukuyo-role-direction 1번 검사가 대조한다.
  // 전통 삼구(三九) 순서 0命 1榮 2衰 3安 4危 5成 6壞 7友 8親 9業 … 18胎 는 상대 자리(bRole)이고,
  // 내 자리는 그 역거리 27-d 의 자리다. 짝은 명↔명·영↔친·우↔쇠·안↔괴·성↔위·업↔태.
  var d = ((Number(distance) % 27) + 27) % 27;
  if (d === 0) return { short: '명', label: _sajuQuantumText("sq_6446_prop_label"), color: 'rgba(250,204,21,0.45)' };
  if (d === 9) return { short: '태', label: _sajuQuantumText("sq_6448_prop_label"), color: 'rgba(251,146,60,0.45)' };
  if (d === 18) return { short: '업', label: _sajuQuantumText("sq_6447_prop_label"), color: 'rgba(248,113,113,0.45)' };
  if ([1, 10, 19].indexOf(d) >= 0) return { short: '친', label: _sajuQuantumText("sq_6450_prop_label"), color: 'rgba(34,197,94,0.42)' };
  if ([8, 17, 26].indexOf(d) >= 0) return { short: '영', label: _sajuQuantumText("sq_6449_prop_label"), color: 'rgba(16,185,129,0.42)' };
  if ([2, 11, 20].indexOf(d) >= 0) return { short: '우', label: _sajuQuantumText("sq_6451_prop_label"), color: 'rgba(56,189,248,0.42)' };
  if ([7, 16, 25].indexOf(d) >= 0) return { short: '쇠', label: _sajuQuantumText("sq_6452_prop_label"), color: 'rgba(96,165,250,0.42)' };
  if ([3, 12, 21].indexOf(d) >= 0) return { short: '괴', label: _sajuQuantumText("sq_6454_prop_label"), color: 'rgba(239,68,68,0.42)' };
  if ([6, 15, 24].indexOf(d) >= 0) return { short: '안', label: _sajuQuantumText("sq_6453_prop_label"), color: 'rgba(244,114,182,0.42)' };
  if ([4, 13, 22].indexOf(d) >= 0) return { short: '성', label: _sajuQuantumText("sq_6455_prop_label"), color: 'rgba(167,139,250,0.42)' };
  if ([5, 14, 23].indexOf(d) >= 0) return { short: '위', label: _sajuQuantumText("sq_6456_prop_label"), color: 'rgba(129,140,248,0.42)' };
  return { short: '우', label: _sajuQuantumText("sq_6457_prop_label"), color: 'rgba(56,189,248,0.4)' };
}

// 27수 자리(役) 정본표 — worker/lib/sukuyo-relation-core.js 의 SUKUYO_ROLE_PROFILES 와
// han·meaning·experience·advice 가 글자까지 같아야 한다(verify:sukuyo-role-direction 이 대조).
// 브라우저 전역 스크립트라 워커 ESM 을 import 할 수 없어 여기에 저작한다.
var SY_ROLE_PROFILE = {
  '명': { han: '命', label: '공명자', icon: '🪞', meaning: '같은 리듬을 비추는 거울의 자리', experience: '상대의 반응이 내 속마음처럼 읽혀서, 말을 아껴도 통한다고 느낍니다.', advice: '닮았다는 이유로 확인을 건너뛰지 말고, 당연해 보이는 것부터 한 번씩 말로 맞춰 보세요.' },
  '업': { han: '業', label: '숙제자', icon: '🔗', meaning: '오래된 숙제를 되짚게 하는 자리', experience: '내 쪽에서 지난 숙제를 끌고 와, 이 사람 앞에서만 같은 장면이 되풀이되는 기분이 듭니다.', advice: '되풀이되는 장면을 상대 탓으로 돌리지 말고, 내가 반복하는 반응 하나에 이름을 붙여 두세요.' },
  '태': { han: '胎', label: '태동자', icon: '🌱', meaning: '새 마음을 품고 시작하게 하는 자리', experience: '상대가 데려온 무게가 버겁다가도, 그 덕에 처음 해 보는 마음이 생깁니다.', advice: '상대의 속도에 끌려가지 말고, 새로 품은 마음 가운데 내가 이어갈 것만 골라 남기세요.' },
  '영': { han: '榮', label: '번영자', icon: '🌟', meaning: '상대를 빛나게 하고 베풀게 되는 자리', experience: '주고 싶은 마음이 먼저 나서서, 챙기고 나면 뿌듯한 만큼 허전함도 함께 옵니다.', advice: '베푸는 양을 줄일 필요는 없지만, 내가 무엇을 받고 싶은지도 같은 크기로 말해 두세요.' },
  '친': { han: '親', label: '친밀자', icon: '🤝', meaning: '가까이 기대며 마음을 붙이는 자리', experience: '이 사람 곁에서는 긴장이 풀려, 어리광에 가까운 모습까지 편하게 나옵니다.', advice: '편안함에 익숙해지기 전에, 받은 것을 말로 되돌려 주는 습관을 하나 만들어 두세요.' },
  '우': { han: '友', label: '헌신자', icon: '🕯️', meaning: '관계를 잇기 위해 먼저 움직이는 자리', experience: '내가 먼저 연락하고 먼저 맞추는 쪽이 되어, 함께한 뒤에 유독 기운이 빠져 있곤 합니다.', advice: '상대가 무심해서가 아니라 서 있는 자리가 다른 것이니, 내어준 만큼 회복할 간격을 먼저 챙기세요.' },
  '쇠': { han: '衰', label: '수신자', icon: '🍃', meaning: '상대가 내어주는 관심을 받아들이는 자리', experience: '크게 애쓰지 않아도 상대가 먼저 다가와 편안한데, 내 반응이 늘 한 박자 늦었다는 걸 뒤늦게 깨닫습니다.', advice: '받기만 했다고 자책하기보다, 고맙다는 말과 응답 속도 하나를 상대보다 먼저 앞당겨 보세요.' },
  '안': { han: '安', label: '안정자', icon: '🛡️', meaning: '안심과 편안함을 건네는 자리', experience: '내가 크게 애쓰지 않아도 상대가 놓여나는 게 보여, 자연스레 받쳐 주게 됩니다.', advice: '안정을 맡은 쪽이 먼저 지치기 쉬우니, 힘든 날은 숨기지 말고 그대로 알리세요.' },
  '괴': { han: '壞', label: '파괴자', icon: '⚔️', meaning: '흔들림과 변화를 일으키는 자리', experience: '나로서는 평소대로 했을 뿐인데, 상대의 균형이 크게 흔들리는 일이 반복됩니다.', advice: '흔드는 힘 자체가 잘못은 아니니, 큰 변화를 꺼낼 때는 미리 알리고 속도를 상대에게 맞추세요.' },
  '성': { han: '成', label: '성취자', icon: '🏹', meaning: '일을 이루도록 밀어주는 자리', experience: '내가 건넨 말과 손길이 상대의 일을 밀어 올리는 게 보여, 자꾸 더 나서게 됩니다.', advice: '밀어주는 힘이 강한 자리이니, 성과를 재촉하기 전에 상대가 감당할 수 있는 속도부터 물어보세요.' },
  '위': { han: '危', label: '긴장자', icon: '⚡', meaning: '긴장과 자극을 일으키는 자리', experience: '이 사람 앞에서는 긴장이 잘 풀리지 않아, 잘하고 싶은 마음과 조바심이 함께 올라옵니다.', advice: '긴장을 위험 신호로만 읽지 말고, 감당할 몫과 미룰 몫을 나눠 적어 두면 자극이 추진력으로 바뀝니다.' }
};

// 자리 짝 → 관계명. 두 사람은 같은 관계 안에서 서로 다른 자리에 선다.
var SY_ROLE_RELATION = {
  '명': { type: '명', han: '命' },
  '업': { type: '업태', han: '業胎' }, '태': { type: '업태', han: '業胎' },
  '영': { type: '영친', han: '榮親' }, '친': { type: '영친', han: '榮親' },
  '우': { type: '우쇠', han: '友衰' }, '쇠': { type: '우쇠', han: '友衰' },
  '안': { type: '안괴', han: '安壞' }, '괴': { type: '안괴', han: '安壞' },
  '성': { type: '성위', han: '成危' }, '위': { type: '성위', han: '成危' }
};

// 순행 거리 D → 나의 자리와 상대의 자리. 상대의 자리는 역행 거리 (27 - D) % 27 의 극이다.
// 안괴 6개 거리만 알던 예전 ankaiRole 을 27거리 전부로 넓힌 것이며, me/other/icon 반환은
// 기존 호출부(안괴 분기의 isAn 판정·아이콘)를 깨지 않도록 그대로 유지한다.
function syRoleFromForwardDistance(distance) {
  var raw = Number(distance);
  if (!Number.isFinite(raw)) return null;
  var d = ((Math.floor(raw) % 27) + 27) % 27;
  var rd = (27 - d) % 27;
  var mine = syWheelRelationFromDistance(d);
  var theirs = syWheelRelationFromDistance(rd);
  var mp = mine && SY_ROLE_PROFILE[mine.short];
  var op = theirs && SY_ROLE_PROFILE[theirs.short];
  if (!mp || !op) return null;
  var relation = SY_ROLE_RELATION[mine.short] || SY_ROLE_RELATION['명'];
  return {
    me: mp.han + '(' + mp.label + ')',
    other: op.han + '(' + op.label + ')',
    icon: mp.icon,
    meShort: mine.short,
    otherShort: theirs.short,
    meHan: mp.han,
    otherHan: op.han,
    meMeaning: mp.meaning,
    otherMeaning: op.meaning,
    meExperience: mp.experience,
    otherExperience: op.experience,
    meAdvice: mp.advice,
    otherAdvice: op.advice,
    relationType: relation.type,
    relationTypeHan: relation.han,
    forwardDistance: d,
    reverseDistance: rd
  };
}

// ── 관계 판정 단일 payload ────────────────────────────────────────────────
// 화면·요약·프롬프트·테스트가 전부 이 객체 하나만 본다. 관계명·두 사람의 자리·거리·
// 방향·해설 키가 여기서 한 번에 정해지며 개별 렌더러가 다시 판정하지 않는다.
// personARole = 나(A)의 자리, personBRole = 상대(B)의 자리. A/B 를 바꾸면 두 값이
// 정확히 뒤집힌다(우↔쇠, 영↔친, 안↔괴, 성↔위, 업↔태, 명↔명).
// 방향은 자리에서 파생한다 — 내어주거나 흔드는 자리(榮·友·壞·成·業)에 내가 서면
// 내가 작용하는 쪽이고, 받아들이는 자리(親·衰·安·危·胎)에 서면 상대가 작용하는 쪽이다.
var SY_ROLE_DIRECTION = {
  '영': 'a-to-b', '우': 'a-to-b', '괴': 'a-to-b', '성': 'a-to-b', '업': 'a-to-b',
  '친': 'b-to-a', '쇠': 'b-to-a', '안': 'b-to-a', '위': 'b-to-a', '태': 'b-to-a',
  '명': 'mutual'
};
var SY_DIRECTION_PRESENTATION = {
  'a-to-b': { arrow: '→', label: '내가 상대에게 작용', color: '#fbbf24' },
  'b-to-a': { arrow: '←', label: '상대가 나에게 작용', color: '#f472b6' },
  'mutual': { arrow: '↔', label: '상호작용', color: '#c4b5fd' }
};

function syDistanceLabelByRule(shortest, relationType) {
  if (relationType === '명' && shortest === 0) return '동숙';
  if (relationType === '업태') return '특수관계';
  if (shortest <= 4) return '근거리';
  if (shortest <= 10) return '중거리';
  return '원거리';
}

// 화면용 거리 라벨(근거리·중거리·원거리)을 구간 코드로 되돌린다. 거리로 분기하는 곳은
// 한글 라벨을 직접 비교하지 말고 이 함수를 거친다 — 라벨 문구가 바뀌어도 여기 한 곳만 고치면 된다.
function syDistanceTierFromLabel(label) {
  if (label === '근거리') return 'near';
  if (label === '중거리') return 'middle';
  if (label === '원거리') return 'far';
  return '';
}

function syDistanceTier(shortest) {
  if (shortest === 0) return 'same';
  if (shortest <= 4) return 'near';
  if (shortest <= 10) return 'middle';
  return 'far';
}

function syBuildRelationDirection(distance) {
  var role = syRoleFromForwardDistance(distance);
  if (!role) return null;
  var forward = role.forwardDistance;
  var shortest = Math.min(forward, role.reverseDistance);
  var tier = syDistanceTier(shortest);
  var distanceLabel = syDistanceLabelByRule(shortest, role.relationType);
  var code = SY_ROLE_DIRECTION[role.meShort] || 'mutual';
  var presentation = SY_DIRECTION_PRESENTATION[code];
  return {
    relationType: role.relationType,
    relationTypeHan: role.relationTypeHan,
    personARole: role.meShort,
    personARoleHan: role.meHan,
    personBRole: role.otherShort,
    personBRoleHan: role.otherHan,
    distance: {
      forward: forward,
      reverse: role.reverseDistance,
      shortest: shortest,
      tier: tier,
      label: distanceLabel
    },
    direction: {
      code: code,
      arrow: presentation.arrow,
      label: presentation.label,
      color: presentation.color
    },
    // 해설 조회 키. 같은 관계라도 선 자리와 거리가 다르면 다른 본문을 쓴다.
    interpretationKey: role.relationType + ':' + role.meShort + ':' + tier,
    headerBadge: role.relationTypeHan + ' · ' + distanceLabel,
    roleBadge: '나는 ' + role.meHan + ' / 상대는 ' + role.otherHan
  };
}

function syWheelRelationByIndex(myIdx, targetIdx) {
  if (myIdx == null || targetIdx == null) return { short: '-', label: _sajuQuantumText("sq_6461_prop_label"), color: 'rgba(148,163,184,0.36)' };
  var d = (targetIdx - myIdx + 27) % 27;
  return syWheelRelationFromDistance(d);
}

function syRenderWheelCard(wheelState, compatInfo) {
  if (!wheelState || wheelState.mansionIdx == null) return '';

  var myIdx = syWheelNormalizeIndex(wheelState.mansionIdx);
  if (myIdx == null) return '';

  var partnerIdx = null;
  if (compatInfo && compatInfo.partnerIdx != null) partnerIdx = syWheelNormalizeIndex(compatInfo.partnerIdx);
  var hasPartner = partnerIdx != null;

  var myM = syWheelMansion(myIdx) || { ko: '미상', han: '?' };
  var partnerM = hasPartner ? (syWheelMansion(partnerIdx) || { ko: '미상', han: '?' }) : null;
  var relCore = hasPartner ? syWheelRelationFromDistance((partnerIdx - myIdx + 27) % 27) : null;
  var relationLabel = hasPartner
    ? (compatInfo && compatInfo.relationType ? String(compatInfo.relationType) : relCore.label)
    : '단독 숙요점';

  var wheelCache = window._syWheelRenderCache;
  if (!wheelCache || typeof wheelCache.get !== 'function') {
    wheelCache = new Map();
    window._syWheelRenderCache = wheelCache;
  }
  var cacheKey = [
    myIdx,
    hasPartner ? partnerIdx : 'solo',
    relationLabel,
    hasPartner && compatInfo && compatInfo.partnerMansion ? String(compatInfo.partnerMansion) : ''
  ].join('|');
  var cachedWheel = wheelCache.get(cacheKey);
  if (cachedWheel) return cachedWheel;

  var cx = 210;
  var cy = 210;
  var outerOuterR = 198;
  var outerInnerR = 154;
  var relOuterR = 152;
  var relInnerR = 112;
  var centerR = 80;

  var svg = [];
  svg.push('<svg class="sy-wheel-svg" viewBox="0 0 420 420" role="img" aria-label="' + _sajuQuantumText("sq_6506_attr_aria_label") + '">');
  svg.push('<defs>');
  svg.push('<radialGradient id="syWheelBg" cx="50%" cy="46%" r="72%"><stop offset="0%" stop-color="rgba(30,41,59,0.94)"/><stop offset="100%" stop-color="rgba(2,6,23,0.98)"/></radialGradient>');
  svg.push('<radialGradient id="syWheelCenter" cx="50%" cy="50%" r="72%"><stop offset="0%" stop-color="rgba(79,70,229,0.24)"/><stop offset="100%" stop-color="rgba(15,23,42,0.95)"/></radialGradient>');
  svg.push('<filter id="syWheelGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>');
  svg.push('</defs>');

  svg.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + outerOuterR + '" fill="url(#syWheelBg)" stroke="rgba(196,181,253,0.22)" stroke-width="1"/>');

  var stars = [
    [66, 94, 1.4], [94, 58, 1.1], [122, 78, 1.2], [302, 74, 1.3], [336, 106, 1.0],
    [352, 188, 1.1], [328, 302, 1.2], [84, 326, 1.1], [66, 214, 1.0], [226, 42, 1.0],
    [210, 376, 1.0], [370, 234, 1.3]
  ];
  for (var si = 0; si < stars.length; si++) {
    var s = stars[si];
    svg.push('<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="rgba(226,232,240,0.62)"/>');
  }

  for (var i = 0; i < 27; i++) {
    var m = SUKYO_MANSIONS_27[i];
    var rel = syWheelRelationByIndex(myIdx, i);
    var ang = getSegmentAngles(i);

    var outerFill = 'rgba(15,23,42,0.64)';
    var outerStroke = 'rgba(148,163,184,0.24)';
    var outerStrokeWidth = '0.9';
    if (i === myIdx) {
      outerFill = 'rgba(250,204,21,0.25)';
      outerStroke = 'rgba(250,204,21,0.92)';
      outerStrokeWidth = '2';
    } else if (hasPartner && i === partnerIdx) {
      outerFill = 'rgba(226,232,240,0.2)';
      outerStroke = 'rgba(226,232,240,0.84)';
      outerStrokeWidth = '1.8';
    }

    var outerPath = describeArc(cx, cy, outerInnerR, outerOuterR, ang.startAngle, ang.endAngle);
    var relPath = describeArc(cx, cy, relInnerR, relOuterR, ang.startAngle, ang.endAngle);
    var txtPos = polarToCartesian(cx, cy, (outerOuterR + outerInnerR) / 2, ang.midAngle);
    var relPos = polarToCartesian(cx, cy, (relOuterR + relInnerR) / 2, ang.midAngle);

    var title = (i + 1) + '수 ' + m.ko + '(' + m.han + ')' + ' · 관계 ' + rel.label;
    svg.push('<path d="' + outerPath + '" fill="' + outerFill + '" stroke="' + outerStroke + '" stroke-width="' + outerStrokeWidth + '"><title>' + syWheelEsc(title) + '</title></path>');
    svg.push('<path d="' + relPath + '" fill="' + rel.color + '" stroke="rgba(148,163,184,0.18)" stroke-width="0.8"/>');
    svg.push('<text x="' + txtPos.x.toFixed(2) + '" y="' + txtPos.y.toFixed(2) + '" text-anchor="middle" dominant-baseline="middle" fill="rgba(248,250,252,0.92)" font-size="12" font-weight="700">' + m.han + '</text>');
    svg.push('<text x="' + relPos.x.toFixed(2) + '" y="' + relPos.y.toFixed(2) + '" text-anchor="middle" dominant-baseline="middle" fill="rgba(226,232,240,0.92)" font-size="8.6" font-weight="700">' + rel.short + '</text>');
  }

  for (var b = 0; b < 27; b++) {
    var ba = getSegmentAngles(b).startAngle;
    var p1 = polarToCartesian(cx, cy, relInnerR, ba);
    var p2 = polarToCartesian(cx, cy, outerOuterR, ba);
    svg.push('<line x1="' + p1.x.toFixed(2) + '" y1="' + p1.y.toFixed(2) + '" x2="' + p2.x.toFixed(2) + '" y2="' + p2.y.toFixed(2) + '" stroke="rgba(148,163,184,0.2)" stroke-width="0.6"/>');
  }

  var myMid = getSegmentAngles(myIdx).midAngle;
  var myIn = polarToCartesian(cx, cy, centerR + 6, myMid);
  var myOut = polarToCartesian(cx, cy, outerOuterR - 3, myMid);
  svg.push('<line x1="' + myIn.x.toFixed(2) + '" y1="' + myIn.y.toFixed(2) + '" x2="' + myOut.x.toFixed(2) + '" y2="' + myOut.y.toFixed(2) + '" stroke="rgba(250,204,21,0.95)" stroke-width="1.8"/>');

  if (hasPartner) {
    var pMid = getSegmentAngles(partnerIdx).midAngle;
    var pIn = polarToCartesian(cx, cy, centerR + 6, pMid);
    var pOut = polarToCartesian(cx, cy, outerOuterR - 3, pMid);
    svg.push('<line x1="' + pIn.x.toFixed(2) + '" y1="' + pIn.y.toFixed(2) + '" x2="' + pOut.x.toFixed(2) + '" y2="' + pOut.y.toFixed(2) + '" stroke="rgba(226,232,240,0.92)" stroke-width="1.5"/>');

    if (partnerIdx !== myIdx) {
      var linkA = polarToCartesian(cx, cy, centerR - 10, myMid);
      var linkB = polarToCartesian(cx, cy, centerR - 10, pMid);
      svg.push('<path d="M ' + linkA.x.toFixed(2) + ' ' + linkA.y.toFixed(2) + ' Q ' + cx + ' ' + cy + ' ' + linkB.x.toFixed(2) + ' ' + linkB.y.toFixed(2) + '" stroke="rgba(167,139,250,0.9)" stroke-width="1.8" fill="none" stroke-linecap="round" filter="url(#syWheelGlow)"/>');
    }
  }

  svg.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + centerR + '" fill="url(#syWheelCenter)" stroke="rgba(196,181,253,0.36)" stroke-width="1.1"/>');
  svg.push('<text x="' + cx + '" y="' + (cy - 28) + '" text-anchor="middle" fill="rgba(196,181,253,0.92)" font-size="10" font-weight="800">27숙 원형 차트</text>');
  svg.push('<text x="' + cx + '" y="' + (cy - 7) + '" text-anchor="middle" fill="rgba(250,204,21,0.96)" font-size="13" font-weight="900">본명숙 ' + syWheelEsc(myM.ko + '(' + myM.han + ')') + '</text>');
  if (hasPartner && partnerM) {
    svg.push('<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" fill="rgba(226,232,240,0.96)" font-size="11" font-weight="800">상대숙 ' + syWheelEsc(partnerM.ko + '(' + partnerM.han + ')') + '</text>');
    svg.push('<text x="' + cx + '" y="' + (cy + 32) + '" text-anchor="middle" fill="rgba(216,180,254,0.95)" font-size="10" font-weight="700">관계: ' + syWheelEsc(relationLabel) + '</text>');
  } else {
    svg.push('<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" fill="rgba(226,232,240,0.88)" font-size="10">상대 정보 입력 시 궁합선이 표시됩니다</text>');
  }
  svg.push('</svg>');

  var legend = [];
  legend.push('<span class="sy-wheel-chip sy-wheel-chip-my">금색: 본명숙</span>');
  if (hasPartner) legend.push('<span class="sy-wheel-chip sy-wheel-chip-partner">은빛: 상대숙</span>');
  legend.push('<span class="sy-wheel-chip sy-wheel-chip-rel">안쪽 원: 본명숙 기준 관계(명/업/태/안/괴/성/위/영/친/우/쇠)</span>');

  var infoRows = [];
  infoRows.push('<div class="sy-wheel-meta-box"><div class="sy-wheel-meta-label">나의 본명숙</div><div class="sy-wheel-meta-value">' + syWheelEsc(myM.ko + '(' + myM.han + ')') + '</div></div>');
  if (hasPartner && partnerM) {
    infoRows.push('<div class="sy-wheel-meta-box"><div class="sy-wheel-meta-label">상대방 숙</div><div class="sy-wheel-meta-value">' + syWheelEsc(partnerM.ko + '(' + partnerM.han + ')') + '</div></div>');
    infoRows.push('<div class="sy-wheel-meta-box"><div class="sy-wheel-meta-label">관계 요약</div><div class="sy-wheel-meta-value">' + syWheelEsc(relationLabel) + '</div></div>');
  } else {
    infoRows.push('<div class="sy-wheel-meta-box"><div class="sy-wheel-meta-label">궁합 표시</div><div class="sy-wheel-meta-value">상대 생년월일을 입력하면 인연선이 열립니다</div></div>');
  }

  var rendered = ''
    + '<div class="sy-card sy-wheel-card" id="syWheelCardHost">'
    + '<div class="sy-wheel-title">🪐 27숙 달빛 명반</div>'
    + '<p class="sy-wheel-caption">12시 방향에서 시작해 시계 방향으로 별자리를 배치했습니다. 안쪽 원은 내 별을 기준으로 인연 흐름을 드러냅니다.</p>'
    + '<div class="sy-wheel-svg-wrap">' + svg.join('') + '</div>'
    + '<div class="sy-wheel-legend">' + legend.join('') + '</div>'
    + '<div class="sy-wheel-meta-grid">' + infoRows.join('') + '</div>'
    + '</div>';

  wheelCache.set(cacheKey, rendered);
  if (wheelCache.size > 24) {
    var firstKey = wheelCache.keys().next().value;
    wheelCache.delete(firstKey);
  }
  return rendered;
}

function syHanbiGuide(message) {
  return '<div class="sy-master-voice"><img src="/images/home/free-fortune-faces/seohanbi.webp" width="192" height="192" alt="" decoding="async"><p><strong>서한비</strong>' + syCanonicalEsc(message) + '</p></div>';
}

function syCanonicalEsc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

var SY_PAID_FEATURES = Object.freeze({
  // 레거시 — 인연 레이더는 전생 인연 리딩과 통합돼 pastLifeReading 키로 과금한다.
  // 과거 결제 이력과 서버 레지스트리 정합성을 위해 키 정의만 남긴다(UI 미사용).
  relationshipRadar: { key: 'sukuyo-symbolic-comparison', cost: 50, reason: '숙요 인연 레이더' },
  extremeTRelationshipCircuit: { key: 'sukuyo-extreme-t-relationship', cost: 50, reason: '극T 관계 회로 확장' },
  relationshipEncyclopedia: { key: 'sukuyo-relationship-encyclopedia', cost: 50, reason: '숙요 인연 도감' },
  natureDeepDive: { key: 'sukuyo-nature-deep-dive', cost: 50, reason: '본성 심화 해석' },
  // 전생 인연 리딩도 상대마다 회당 결제다 — 서버가 결제 1건을 상대 조합 1건에 묶는다(worker/routes/sukuyo.js).
  pastLifeReading: { key: 'sukuyo-past-life-reading', cost: 50, reason: '숙요 인연 레이더', perPayment: true },
  monthlyFortune: { key: 'sukuyo-monthly-fortune', cost: 50, reason: '월별 숙요 운세 확장' },
  // perPayment: 상대가 매번 바뀌는 회당 결제 — 결제마다 새 requestId 를 쓴다(syOpenPaidSukuyoFeature).
  compatibility: { key: 'compat-sukuyo-compatibility', cost: 50, reason: '숙요점 궁합 분석', perPayment: true },
  compatibilityPrecision: { key: 'premium-sukuyo-compat-extra', cost: 50, reason: '숙요점 정밀 궁합 확장 분석', perPayment: true }
});

function syResolveCurrentProfileIdForPaidGate() {
  try {
    if (typeof _cdResolveCurrentProfileIdForAccess === 'function') {
      var resolved = _cdResolveCurrentProfileIdForAccess();
      if (resolved) return String(resolved).trim();
    }
  } catch (_) {}
  try {
    var currentProfile = window.__cdCurrentDestinyProfile
      || (window.DestinyProfileManager && window.DestinyProfileManager.storage && window.DestinyProfileManager.storage.current && window.DestinyProfileManager.storage.current())
      || null;
    var currentId = String((currentProfile && (currentProfile.profileId || currentProfile.id)) || '').trim();
    if (currentId) return currentId.slice(0, 80).replace(/\s+/g, '_');
  } catch (_) {}
  return '';
}

function syIsPaidGateGranted(result) {
  var gate = result && typeof result === 'object' ? result : {};
  var status = String(gate.status || '').toLowerCase();
  var payload = gate.payload && typeof gate.payload === 'object' ? gate.payload : gate;
  var data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  var consume = data.consume && typeof data.consume === 'object' ? data.consume : (payload.consume && typeof payload.consume === 'object' ? payload.consume : {});
  var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : (payload.accessGrant && typeof payload.accessGrant === 'object' ? payload.accessGrant : {});
  var accessType = String(data.accessType || payload.accessType || consume.accessType || accessGrant.accessType || '').toLowerCase();
  return status === 'granted'
    || status === 'pass'
    || status === 'pass_applied'
    || status === 'already_unlocked'
    || data.freeBySubscription === true
    || payload.freeBySubscription === true
    || accessType === 'membership_pass'
    || !!data.accessGrant
    || !!payload.accessGrant
    || !!data.consume
    || !!payload.consume;
}

// 🔴 이 함수는 숙요 유료 5종(인연 레이더·인연 도감·궁합·정밀 궁합·극T 관계)의 **유일한** 게이트
// 진입점인데, 인플라이트 플래그도 버튼 비활성도 없이 fire-and-forget 으로 열려 있었다. 게다가
// requestId 가 매 호출 랜덤이라 payment-service 의 commandKey 디듀프(method|requestId|productId|
// featureKey|profileId)가 아예 안 걸렸다 — 연타하면 결제창이 겹쳐 뜨고 이중결제 노출이 가장 컸다.
// 트리거 5곳을 각각 고치는 대신 여기 한 곳에서 막는다.
var _sySukuyoPaidGateInFlight = Object.create(null);
var SY_SUKUYO_PAID_GATE_TTL_MS = 45000;

/* 🔴 회당 결제(perPayment — 기본·정밀 궁합·전생 인연 리딩)는 결제마다 새 requestId 를 쓴다. 카드에 고정하면 다른 상대를
   볼 때 월정석 원장(purchaseId)·이용권 멱등 마커가 같은 값이라 서버가 첫 결제의 재생으로 처리해 두 번째
   결제가 일어나지 않았다. 연타는 위 인플라이트 맵(45초)이 게이트 진입 자체를 막으므로 값이 달라도 한 번만
   열린다. 앞부분(기능|카드)은 보관함 저장 때 서버가 이 카드·이 기능의 결제인지 확인하는 데 쓴다
   (worker/routes/sukuyo-archive.js). */
function syNewSukuyoPaymentRequestId(inFlightKey) {
  return 'sukuyo-paid:' + inFlightKey + '|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/* resume 은 모바일 리다이렉트 복귀에서 이 기능을 **스스로 다시 열기 위한** 직렬화 가능한 서술자다
   ({kind, action, args}). 넘기지 않으면 종전과 같다 — 복귀 시 '지금 열기' 카드로 떨어진다. */
function syOpenPaidSukuyoFeature(feature, onGranted, resume) {
  var config = feature && typeof feature === 'object' ? feature : {};
  var cost = Math.max(0, Math.floor(Number(config.cost || 0)));
  var featureKey = String(config.key || '').trim();
  var reason = String(config.reason || '숙요점 선택 확장').trim();
  if (!cost || !featureKey || typeof window._cdOpenPaidServiceGate !== 'function') return false;
  var profileId = syResolveCurrentProfileIdForPaidGate();
  var inFlightKey = featureKey + '|' + String(profileId || '');
  var ownerScope = syPaidFeatureUserScope();
  var startedAt = Number(_sySukuyoPaidGateInFlight[inFlightKey] || 0);
  // 형제 가드들과 같은 계약 — 시간으로 자기치유한다(락이 새도 45초 뒤엔 다시 열린다).
  if (startedAt && (Date.now() - startedAt) < SY_SUKUYO_PAID_GATE_TTL_MS) return true;
  _sySukuyoPaidGateInFlight[inFlightKey] = Date.now();
  // 출생 기반 해금은 카드당 한 번이라 고정값을 유지한다. 회당 결제만 결제마다 새 값이다.
  var requestId = config.perPayment === true ? syNewSukuyoPaymentRequestId(inFlightKey) : 'sukuyo-paid:' + inFlightKey;
  var gateOptions = {
    title: reason,
    reason: reason,
    featureKey: featureKey,
    categoryKey: 'sukuyo',
    coinPrice: cost,
    cost: cost,
    requestId: requestId
  };
  if (profileId) {
    gateOptions.profileId = profileId;
    gateOptions.selectedProfileId = profileId;
  }
  if (resume && typeof resume === 'object') {
    // 복귀 페이지가 같은 결제 requestId·카드로 보관함에 저장하도록 서술자에 싣는다(인자는 원시값만 통과한다).
    if (config.perPayment === true && resume.args && typeof resume.args === 'object') {
      resume = Object.assign({}, resume, { args: Object.assign({}, resume.args, { requestId: requestId, profileId: profileId }) });
    }
    gateOptions.resume = resume;
  }
  window._cdOpenPaidServiceGate(gateOptions).then(function(result) {
    if (ownerScope !== syPaidFeatureUserScope() || profileId !== syResolveCurrentProfileIdForPaidGate()) return false;
    // 복구 영수증으로 열린 경우 게이트가 돌려준 원래 requestId를 사용한다.
    // 새로 만든 후보 ID로 덮으면 이미 차감한 결제를 서버에서 찾을 수 없다.
    var payload = result && result.payload || {};
    var data = payload.data || payload;
    var settledRequestId = String((result && result.requestId) || data.requestId || (data.consume && data.consume.requestId) || (data.accessGrant && data.accessGrant.requestId) || requestId);
    if (resume && resume.args && config.perPayment === true) resume = Object.assign({}, resume, { args: Object.assign({}, resume.args, { requestId: settledRequestId, profileId: profileId }) });
    if (syIsPaidGateGranted(result)) syRememberPaidGateAccess(featureKey, profileId, result, config.perPayment === true ? settledRequestId : '');
    if (syIsPaidGateGranted(result) && typeof onGranted === 'function') return onGranted(result, resume);
  }).catch(function(error) {
    var message = error && error.message ? String(error.message) : '결제 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.';
    window.alert(message);
  }).then(function() {
    delete _sySukuyoPaidGateInFlight[inFlightKey];
  });
  return true;
}

function syRequirePaidSukuyoFeature(feature, onGranted, resume) {
  if (syOpenPaidSukuyoFeature(feature, onGranted, resume)) return true;
  var isAdminBypass = false;
  try {
    isAdminBypass = !!(window.__cdAdminBypass || (typeof window.__cdIsAdminLikeUser === 'function' && window.__cdIsAdminLikeUser()));
  } catch (_) {}
  if (isAdminBypass) {
    if (typeof onGranted === 'function') onGranted({ status: 'admin_bypass' });
    return true;
  }
  var token = '';
  try { token = localStorage.getItem('fortune_auth_token') || ''; } catch(_) {}
  if (!token) {
    if (window.confirm(_sajuQuantumText("sq_6721_call_confirm"))) {
      window.location.href = '/login?next=%2F';
    }
    return true;
  }
  window.alert('결제 모듈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
  return true;
}

/* ── 유료 결과의 보관함 저장 ─────────────────────────────────────────────────
   기본·정밀 궁합(회당 결제)과 본성 심화·극T(출생 기준 잠금 해제)는 이 파일이 계산해 그리므로 서버에는
   남지 않았다. 결제(또는 결제 복귀) 뒤 렌더가 끝나면 계산된 사실과 화면의 글(텍스트만)을
   POST /api/sukuyo/<slug>/archive 로 보낸다. 서버가 이 카드의 결제·잠금 해제 기록을 직접 찾아 확인한
   뒤에만 저장한다(worker/routes/sukuyo-archive.js) — 여기서 결제 여부를 판단하지 않는다.
   🔴 저장 실패가 결과 표시를 막으면 안 된다. 조용히 다시 시도하고 콘솔에만 남긴다.
   🔴 이용권 즉시 적용은 셸이 먼저 열고 서버 기록(pass-check)을 뒤에서 쓴다 — 그 기록보다 저장이 먼저
      도착하면 403 이다. 그래서 (1) 이용권으로 열었다는 사실(accessMethod:'pass')을 함께 보내 서버가 같은
      requestId 로 이용권 사용을 직접 확정할 수 있게 하고, (2) 403·503·네트워크 실패는 간격을 늘려 재시도한다. */
var SY_ARCHIVE_RETRY_DELAYS_MS = [4000, 12000, 30000];
var SY_ARCHIVE_FEATURE_KEYS = {
  'compat': 'compat-sukuyo-compatibility',
  'compat-precision': 'premium-sukuyo-compat-extra',
  'nature-deep-dive': 'sukuyo-nature-deep-dive',
  'extreme-t': 'sukuyo-extreme-t-relationship'
};
// 기능키 → 마지막으로 열린 게이트의 카드·결제 방식. 저장이 결제한 그 카드로 증빙을 찾게 한다.
var _syPaidGateAccess = Object.create(null);
var SY_PAID_GATE_ACCESS_TTL_MS = 30 * 60 * 1000;

function syPaidGateAccessMethod(result) {
  if (result && result.accessGrant && result.accessGrant.accessMethod === 'HONEY') return 'honey';
  var gate = result && typeof result === 'object' ? result : {};
  var payload = gate.payload && typeof gate.payload === 'object' ? gate.payload : gate;
  var data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  var status = String(gate.status || '').toLowerCase();
  var accessType = String(data.accessType || payload.accessType || '').toLowerCase();
  var evidence = [gate, payload, data, data.consume, data.accessGrant, data.accessDecision, payload.consume, payload.accessGrant];
  if (evidence.some(function (row) { return row && (row.freeBySubscription === true || ['pass', 'membership_pass', 'pass_applied'].indexOf(String(row.accessMethod || row.accessType || row.paymentMode || '').toLowerCase()) !== -1); })) return 'pass';
  if (payload.__cdOptimisticPass === true || data.__cdOptimisticPass === true) return 'pass';
  if (status === 'pass' || status === 'pass_applied' || accessType === 'membership_pass' || accessType === 'pass_applied') return 'pass';
  return '';
}

// requestId 는 회당 결제만 있다 — 그 결제로 저장한 기록 하나에만 쓰이도록 저장 때 한 번 꺼내 쓴다.
function syRememberPaidGateAccess(featureKey, profileId, result, requestId) {
  try {
    _syPaidGateAccess[String(featureKey || '')] = {
      profileId: String(profileId || ''),
      accessMethod: syPaidGateAccessMethod(result),
      requestId: String(requestId || ''),
      ownerScope: syPaidFeatureUserScope(),
      at: Date.now()
    };
  } catch (_) {}
}

function syRecentPaidGateAccess(featureKey) {
  var row = _syPaidGateAccess[String(featureKey || '')];
  if (!row || (Date.now() - Number(row.at || 0)) > SY_PAID_GATE_ACCESS_TTL_MS) return null;
  if (row.ownerScope !== syPaidFeatureUserScope() || row.profileId !== syResolveCurrentProfileIdForPaidGate()) return null;
  return row;
}

/* 블록의 글을 줄 단위로 모은다. 탭으로 가려진 패널도 담아야 하므로 innerText 가 아니라 textContent 를
   쓰고, 블록 요소 끝마다 줄을 바꿔 문단을 살린다. 버튼·입력 영역은 뺀다. */
function syArchiveBlockText(node, dropSelector) {
  if (!node || typeof node.cloneNode !== 'function') return '';
  var clone = node.cloneNode(true);
  var drop = clone.querySelectorAll('button, script, style, textarea, input, select' + (dropSelector ? ', ' + dropSelector : ''));
  for (var i = 0; i < drop.length; i += 1) { if (drop[i].parentNode) drop[i].parentNode.removeChild(drop[i]); }
  var blocks = clone.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, div, article, section, br');
  for (var j = 0; j < blocks.length; j += 1) blocks[j].appendChild(document.createTextNode('\n'));
  return String(clone.textContent || '').split('\n').map(function(line) { return line.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n');
}

/* 카드 단위로 섹션을 만든다. 카드 안에 탭 패널이 있으면 패널마다 '카드 제목 · 탭 이름' 섹션으로 나눈다. */
function syArchiveCardSections(root, cardSelector, titleSelector) {
  var out = [];
  if (!root || typeof root.querySelectorAll !== 'function') return out;
  var cards = root.querySelectorAll(cardSelector);
  for (var i = 0; i < cards.length && out.length < 40; i += 1) {
    var card = cards[i];
    var outer = card.parentElement && card.parentElement.closest ? card.parentElement.closest(cardSelector) : null;
    if (outer && root.contains(outer)) continue;
    var head = card.querySelector(titleSelector);
    var cardTitle = syArchiveText(head ? head.textContent : '', 120);
    var panels = card.querySelectorAll('[role="tabpanel"], [data-rel-panel]');
    if (!panels.length) {
      var body = syArchiveText(syArchiveBlockText(card, titleSelector), 4000);
      if (body) out.push({ title: cardTitle || '상세 해석', body: body });
      continue;
    }
    for (var k = 0; k < panels.length && out.length < 40; k += 1) {
      var panel = panels[k];
      var tabId = panel.getAttribute('aria-labelledby');
      var relKey = panel.getAttribute('data-rel-panel');
      var tab = tabId ? card.querySelector('[id="' + tabId + '"]') : (relKey ? card.querySelector('[data-rel-tab="' + relKey + '"]') : null);
      var tabTitle = syArchiveText(tab ? tab.textContent : '', 60);
      var panelBody = syArchiveText(syArchiveBlockText(panel), 4000);
      if (panelBody) out.push({ title: [cardTitle, tabTitle].filter(Boolean).join(' · ').slice(0, 120) || '상세 해석', body: panelBody });
    }
  }
  return out;
}

// 사실표 값 — 화면 조립용 문자열에 태그가 섞여 있을 수 있어 글자만 남긴다.
function syArchiveFactText(value) {
  if (typeof value === 'number') return value;
  return typeof value === 'string' ? syArchiveText(value.replace(/<[^>]*>/g, ''), 200) : '';
}

function syTodayKey() {
  var now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}

function syArchiveText(value, max) {
  // 서버는 '<' 가 든 글을 HTML 로 보고 거절한다 — 화면 글자 그대로의 부등호는 비슷한 모양으로 바꾼다.
  return String(value == null ? '' : value).replace(/</g, '‹').replace(/[ \t ]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim().slice(0, max);
}

function syArchiveSectionsFrom(root, skipSelector) {
  var out = [];
  if (!root || typeof root.querySelectorAll !== 'function') return out;
  var nodes = root.querySelectorAll('section, .sy-sec');
  for (var i = 0; i < nodes.length && out.length < 40; i += 1) {
    var node = nodes[i];
    if (skipSelector && node.closest && node.closest(skipSelector)) continue;
    // 바깥 섹션만 — 안쪽 섹션의 글은 바깥 섹션 본문에 이미 들어 있다.
    var parent = node.parentElement && node.parentElement.closest ? node.parentElement.closest('section, .sy-sec') : null;
    if (parent && root.contains(parent)) continue;
    var head = node.firstElementChild;
    var title = syArchiveText(head ? head.textContent : '', 120);
    var whole = syArchiveText(node.innerText || node.textContent || '', 4000);
    var body = title && whole.indexOf(title) === 0 ? whole.slice(title.length).trim() : whole;
    if (body) out.push({ title: title || '상세 해석', body: body });
  }
  return out;
}

function syArchiveFactsFromCompat(compat, myMansionName) {
  var c = compat && typeof compat === 'object' ? compat : {};
  return {
    myMansion: String(myMansionName || ''),
    partnerMansion: c.partnerMansion || '',
    relationType: c.relationType || '',
    relationTypeHan: c.relationTypeHan || '',
    myRole: c.myRole || '',
    partnerRole: c.partnerRole || '',
    distanceLabel: c.distanceLabel || '',
    partnerGender: c.partnerGender || '',
    stamp: c.stamp || '',
    score: c.score,
    compatibilityIndex: c.compatibilityIndex,
    temperature: c.temperature,
    magnetism: c.magnetism,
    forwardDistance: c.forwardDistance,
    reverseDistance: c.reverseDistance
  };
}

function sySaveSukuyoResultArchive(featureSlug, payload, attempt) {
  try {
    if (typeof fetch !== 'function' || !payload) return;
    var tries = Number(attempt || 0);
    // 게이트에서 기억한 카드·결제 방식을 첫 시도 때 굳힌다(재시도 사이에 카드를 바꿔도 결제한 카드로 보낸다).
    if (!tries && !payload.archiveBound) {
      var gateAccess = syRecentPaidGateAccess(SY_ARCHIVE_FEATURE_KEYS[featureSlug]);
      payload = Object.assign({}, payload, {
        profileId: (gateAccess && gateAccess.profileId) || syResolveCurrentProfileIdForPaidGate(),
        accessMethod: (gateAccess && gateAccess.accessMethod) || '',
        requestId: (gateAccess && gateAccess.requestId) || '', archiveBound: true, ownerScope: syPaidFeatureUserScope()
      });
      // 결제 1건 = 기록 1건. 같은 결제(requestId·이용권 표시)로 다른 상대를 또 저장하지 않게 지운다.
      if (gateAccess && gateAccess.requestId) delete _syPaidGateAccess[SY_ARCHIVE_FEATURE_KEYS[featureSlug]];
    }
    if (payload.ownerScope !== syPaidFeatureUserScope()) return;
    if (!payload.profileId) { if (payload.onState) payload.onState('failed'); return; }
    if (payload.onState) payload.onState('saving');
    var headers = { 'Content-Type': 'application/json' };
    try {
      var token = localStorage.getItem('fortune_auth_token') || '';
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch (_) {}
    var body = JSON.stringify({
      profileId: payload.profileId,
      requestId: payload.requestId || undefined,
      accessMethod: payload.accessMethod || undefined,
      facts: payload.facts,
      partner: payload.partner,
      sections: payload.sections
    });
    var retry = function(reason) {
      if (tries >= SY_ARCHIVE_RETRY_DELAYS_MS.length) {
        if (payload.onState) payload.onState('failed', function () { sySaveSukuyoResultArchive(featureSlug, payload, 0); });
        try { console.warn('[sukuyo-archive] 보관함 저장 실패', featureSlug, reason); } catch (_) {}
        return;
      }
      setTimeout(function() { sySaveSukuyoResultArchive(featureSlug, payload, tries + 1); }, SY_ARCHIVE_RETRY_DELAYS_MS[tries]);
    };
    fetch('/api/sukuyo/' + featureSlug + '/archive', { method: 'POST', headers: headers, credentials: 'include', body: body })
      .then(function(res) {
        if (payload.ownerScope !== syPaidFeatureUserScope()) return;
        // 400·401·404·413 은 다시 보내도 같다. 403(기록이 아직 안 씀)·503·5xx 는 다시 본다.
        if (res && res.ok && payload.onState) payload.onState('saved');
        if (res && !res.ok && [400,401,404,409,413].indexOf(res.status) !== -1 && payload.onState) payload.onState('failed');
        if (!res || res.ok || res.status === 400 || res.status === 401 || res.status === 404 || res.status === 409 || res.status === 413) {
          if (res && !res.ok) { try { console.warn('[sukuyo-archive] 저장 거절', featureSlug, res.status); } catch (_) {} }
          return;
        }
        retry(res.status);
      })
      .catch(function(error) { retry(error && error.message ? error.message : 'network'); });
  } catch (_) {}
}

function syPaidFeatureUserScope() {
  var user = null;
  var root = typeof window !== 'undefined' ? window : {};
  try {
    if (typeof readAuthUser === 'function') user = readAuthUser();
    else if (typeof root.readAuthUser === 'function') user = root.readAuthUser();
  } catch (_) {}
  if (user && typeof user === 'object') {
    var id = user.id || user.uid || user.userId || user.email || user.phone || user.username;
    if (id) return String(id).trim();
  }
  try {
    var token = localStorage.getItem('fortune_auth_token') || '';
    if (token) return token.slice(0, 32);
  } catch (_) {}
  return 'guest';
}

function syPaidFeatureStorageKey(featureKey) {
  return 'cd_sukuyo_paid_unlock:' + syPaidFeatureUserScope() + ':' + String(featureKey || '').trim();
}

function syFeatureListHasKey(list, featureKey) {
  if (!Array.isArray(list)) return false;
  var key = String(featureKey || '').trim();
  for (var i = 0; i < list.length; i += 1) {
    if (String(list[i] || '').trim() === key) return true;
  }
  return false;
}

/* 출생 기반 해금 키(숙요 인연 도감·본성 심화·극T 관계 회로 등 — js/core/birth-scope-unlocks.js)는
   "계정 + 지금 보는 저장 카드의 출생 정보" 단위다. 계정 단위 저장소(fortune_auth_user.unlockMap ·
   sy_paid_* localStorage · 전역 unlockedFeatureMap 직접 조회)에 읽고 쓰지 않고, 판정은 카드 범위를 아는
   셸 isTileKeyUnlocked 에 맡긴다. 결제 직후 렌더용 표식은 메모리에만, 그 카드(출생 정보) 토큰과 함께 둔다. */
function syIsBirthScopedSukuyoKey(featureKey) {
  try {
    var root = typeof window !== 'undefined' ? window : {};
    return typeof root.cdIsBirthScopedUnlockKey === 'function' && root.cdIsBirthScopedUnlockKey(featureKey) === true;
  } catch (_) {}
  return false;
}

function syBirthScopeToken() {
  var root = typeof window !== 'undefined' ? window : {};
  var profileId = '';
  try {
    profileId = typeof root.cdBirthScopeCurrentProfileId === 'function' ? String(root.cdBirthScopeCurrentProfileId() || '').trim() : '';
  } catch (_) {}
  if (!profileId) return '';
  var signature = '';
  try {
    if (typeof root.cdProfileBirthSignature === 'function') {
      signature = String(root.cdProfileBirthSignature(root.__cdActiveBirthProfile || root.__cdCurrentDestinyProfile) || '');
    }
  } catch (_) {}
  return profileId + '#' + signature;
}

function syIsPaidSukuyoFeatureUnlocked(featureKey) {
  var key = String(featureKey || '').trim();
  var root = typeof window !== 'undefined' ? window : {};
  var hasAuthToken = false;
  if (!key) return false;
  if (syIsBirthScopedSukuyoKey(key)) {
    var scopeToken = syBirthScopeToken();
    if (!scopeToken) {
      // 레거시 계정 해금(출생 기반 전환 이전 USER 행)은 저장 카드 없이도 연다.
      try {
        if (typeof root.cdIsLegacyAccountUnlockKey === 'function' && root.cdIsLegacyAccountUnlockKey(key) === true) {
          return typeof root.isTileKeyUnlocked === 'function' && root.isTileKeyUnlocked(key) === true;
        }
      } catch (_) {}
      return false;
    }
    try {
      var sessionMarks = root.__sySukuyoBirthScopedUnlocks;
      if (sessionMarks && sessionMarks[key] === scopeToken) return true;
    } catch (_) {}
    try {
      return typeof root.isTileKeyUnlocked === 'function' && root.isTileKeyUnlocked(key) === true;
    } catch (_) {}
    return false;
  }
  // 인연 레이더·전생 인연 리딩(통합 리포트)은 회당 결제라 이 영구 해금 경로를 타지 않는다.
  // 서버 아카이브 조회로만 재열람을 판정하므로 여기에 되살리지 말 것.
  if (key === SY_PAID_FEATURES.relationshipEncyclopedia.key && root._sySukuyoEncyclopediaUnlocked === true) return true;
  if (key === SY_PAID_FEATURES.monthlyFortune.key && root._syMonthlySukuyoFortuneUnlocked === true) return true;
  try {
    hasAuthToken = !!(localStorage.getItem('fortune_auth_token') || '');
  } catch (_) {}
  try {
    if (typeof root.isTileKeyUnlocked === 'function' && root.isTileKeyUnlocked(key)) return true;
  } catch (_) {}
  try {
    if (root.unlockedFeatureMap && root.unlockedFeatureMap[key] === true) return true;
  } catch (_) {}
  try {
    var user = null;
    if (typeof readAuthUser === 'function') user = readAuthUser();
    else if (typeof root.readAuthUser === 'function') user = root.readAuthUser();
    if (user && syFeatureListHasKey(user.unlockedFeatures, key)) return true;
    if (user && user.unlockMap && user.unlockMap[key] === true) return true;
  } catch (_) {}
  if (hasAuthToken) return false;
  try {
    if (localStorage.getItem(syPaidFeatureStorageKey(key)) === '1') return true;
  } catch (_) {}
  return false;
}

function syMarkPaidSukuyoFeatureUnlocked(featureKey) {
  var key = String(featureKey || '').trim();
  var root = typeof window !== 'undefined' ? window : {};
  if (!key) return;
  if (syIsBirthScopedSukuyoKey(key)) {
    // 영구 기록은 서버(해금 원장)와 셸 access-store 가 그 카드 범위로 갖는다. 여기서는 이 세션·이 카드 표식만.
    var markToken = syBirthScopeToken();
    if (!markToken) return;
    try {
      if (!root.__sySukuyoBirthScopedUnlocks || typeof root.__sySukuyoBirthScopedUnlocks !== 'object') {
        root.__sySukuyoBirthScopedUnlocks = Object.create(null);
      }
      root.__sySukuyoBirthScopedUnlocks[key] = markToken;
    } catch (_) {}
    return;
  }
  try {
    if (!root.unlockedFeatureMap) root.unlockedFeatureMap = Object.create(null);
    root.unlockedFeatureMap[key] = true;
  } catch (_) {}
  try {
    var cachedUser = null;
    if (typeof readAuthUser === 'function') cachedUser = readAuthUser();
    else if (typeof root.readAuthUser === 'function') cachedUser = root.readAuthUser();
    if (cachedUser && typeof cachedUser === 'object') {
      var nextUser = Object.assign({}, cachedUser);
      var nextUnlockMap = nextUser.unlockMap && typeof nextUser.unlockMap === 'object'
        ? Object.assign({}, nextUser.unlockMap)
        : Object.create(null);
      nextUnlockMap[key] = true;
      nextUser.unlockMap = nextUnlockMap;
      var nextUnlockedFeatures = Array.isArray(nextUser.unlockedFeatures)
        ? nextUser.unlockedFeatures.slice()
        : [];
      if (!syFeatureListHasKey(nextUnlockedFeatures, key)) nextUnlockedFeatures.push(key);
      nextUser.unlockedFeatures = nextUnlockedFeatures;
      if (typeof __cdWriteAuthUserCache === 'function') __cdWriteAuthUserCache(nextUser);
      else if (typeof root.__cdWriteAuthUserCache === 'function') root.__cdWriteAuthUserCache(nextUser);
      else localStorage.setItem('fortune_auth_user', JSON.stringify(nextUser));
    }
  } catch (_) {}
  try { localStorage.setItem(syPaidFeatureStorageKey(key), '1'); } catch (_) {}
  if (key === SY_PAID_FEATURES.relationshipEncyclopedia.key) root._sySukuyoEncyclopediaUnlocked = true;
  if (key === SY_PAID_FEATURES.monthlyFortune.key) root._syMonthlySukuyoFortuneUnlocked = true;
}

/* ── 잠금 해제형 3종의 결제 후 자동 재개(모바일 리다이렉트 복귀) ─────────────────────
   🔴 모바일 PortOne 은 상위 프레임을 리다이렉트하므로 게이트의 await 가 페이지와 함께 죽고
   onGranted 가 영영 실행되지 않는다 — "결제했는데 홈 화면"의 정체다.
   이 셋(극T 관계 회로·본성 심화·인연 도감)은 산출물이 전부 클라이언트 계산이고 해금 표식만 남기면
   열리는 형태라 서술자에 담을 입력이 거의 없다. 대신 여는 코어가 렌더 클로저 안에 있어
   렌더할 때마다 window 에 최신 것을 걸어 두고, 재개는 그것이 걸릴 때까지 기다렸다 부른다.
   🔴 핸들러 안에서 화면을 또 열지 않는다 — 표면을 여는 책임은 checkout-entry 의 runPaidResume 하나다.
   🔴 해금 표식은 onGranted 안에서만 남던 것이라, 재개 경로에서는 핸들러가 대신 남겨야
   그 렌더가 잠금 화면으로 되돌아가지 않는다.
   계약 정본: js/core/checkout-entry.js · 배선 선례: 아래 syRunCompatResume, js/saju-engine.js 의 _seRunAstroCelebResume */
var SY_UNLOCK_RESUME_WAIT_MS = 8000;
var SY_UNLOCK_RESUME_POLL_MS = 200;
var SY_EXTREME_T_RESUME_KIND = 'sukuyo-extreme-t';
var SY_NATURE_DEEP_DIVE_RESUME_KIND = 'sukuyo-nature-deep-dive';
var SY_ENCYCLOPEDIA_RESUME_KIND = 'sukuyo-encyclopedia';

function syRegisterUnlockResumeHandler(kind, handler) {
  var entry = null;
  try { entry = window.__cdCheckoutEntry || null; } catch (_syUnlockEntryError) { entry = null; }
  if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
  try { entry.registerPaidResumeHandler(kind, handler); } catch (_syUnlockRegisterError) {}
}

function syBuildUnlockResumeDescriptor(kind, action, args) {
  return { kind: kind, action: action, args: args && typeof args === 'object' ? args : {} };
}

// 딥링크가 표면을 연 직후에도 코어·상태는 아직 안 걸려 있다 — 상한을 두고 기다린다.
function syRevealPaidResumeSurface() {
  var overlay = document.getElementById('sukuyoModalOverlay');
  if (!overlay) return false;
  if (overlay.style.display !== 'none' && getComputedStyle(overlay).display !== 'none') return true;
  overlay.style.display = 'flex';
  if (typeof window._cdBasicFortuneModalOpened === 'function') window._cdBasicFortuneModalOpened('sukuyo', overlay);
  return true;
}

function syWaitForUnlockResumeTarget(isReady) {
  return new Promise(function(resolve) {
    var deadline = Date.now() + SY_UNLOCK_RESUME_WAIT_MS;
    (function poll() {
      var ready = false;
      try { ready = !!isReady(); } catch (_syUnlockReadyError) { ready = false; }
      if (ready) { resolve(syRevealPaidResumeSurface()); return; }
      if (Date.now() >= deadline) { resolve(false); return; }
      setTimeout(poll, SY_UNLOCK_RESUME_POLL_MS);
    })();
  });
}

function syWaitForUnlockResumeCore(globalName) {
  return syWaitForUnlockResumeTarget(function() { return typeof window[globalName] === 'function'; });
}

/* 🔴 여기서 전역 코어를 null 로 지우지 않는다 — 이 셋은 보고서를 새로 그리지 않고 딥링크가 연 그 렌더의
   코어를 그대로 부르므로, 지우면 다시 걸릴 일이 없어 상한까지 기다리다 실패한다(지우는 쪽은 스스로
   다시 그리는 정밀 궁합 재개다 — syRunCompatPrecisionResume). */
function syRunUnlockResume(globalName, featureKey) {
  return syWaitForUnlockResumeCore(globalName).then(function(ready) {
    // 코어가 끝내 안 걸리면 false — 복귀 처리가 '지금 열기' 카드를 그린다(영수증이 남아 재클릭은 무료다).
    if (!ready) return false;
    try { syMarkPaidSukuyoFeatureUnlocked(featureKey); } catch (_syUnlockMarkError) {}
    try { window[globalName](); } catch (_syUnlockRunError) { return false; }
    return true;
  });
}

var SY_AI_PROMPT_RESUME_KIND = 'sukuyo-ai-prompt';

/* AI 상담은 결제 후 서버 POST 가 남아 있어 잠금해제 3종과 다르다 — 복귀 증빙을 컴포저의 기존
   '재결제 없는 재시도' 저장소에 넣고 정상 경로를 그대로 태운다(코어가 게이트를 다시 열지 않는다). */
function syRunSukuyoAiPromptResume(descriptor, grant) {
  if (!grant) return false;
  var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
  if (!String(args.question || '').trim()) return false;
  return syWaitForUnlockResumeCore('_syRunSukuyoPromptResumeCore').then(function(ready) {
    if (!ready) return false;
    try {
      return window._syRunSukuyoPromptResumeCore(args, grant) !== false;
    } catch (_syAiPromptResumeError) {
      return false;
    }
  });
}

(function syRegisterUnlockResumeHandlers() {
  syRegisterUnlockResumeHandler(SY_EXTREME_T_RESUME_KIND, function() {
    return syRunUnlockResume('_syRenderTTestCore', SY_PAID_FEATURES.extremeTRelationshipCircuit.key);
  });
  syRegisterUnlockResumeHandler(SY_NATURE_DEEP_DIVE_RESUME_KIND, function() {
    return syRunUnlockResume('_syRevealNatureDeepDiveCore', SY_PAID_FEATURES.natureDeepDive.key);
  });
  syRegisterUnlockResumeHandler(SY_ENCYCLOPEDIA_RESUME_KIND, function() {
    return syRunUnlockResume('_syRevealEncyclopediaCore', SY_PAID_FEATURES.relationshipEncyclopedia.key);
  });
  syRegisterUnlockResumeHandler(SY_AI_PROMPT_RESUME_KIND, syRunSukuyoAiPromptResume);
})();

/* 잠금 해제 상태가 늦게 도착하면(접근 상태 동기화·이용권 백그라운드 기록·카드 전환) 이미 그린 잠금 카드가
   그대로 남았다. 출생 기준 잠금 해제 3종(인연 도감·본성 심화·극T)은 해제 이벤트 때 다시 확인해 연다.
   결제 직후가 아니므로 보관함에는 저장하지 않는다({archive:false}). 재잠금은 다음 렌더가 맡는다. */
(function syBindBirthUnlockRefresh() {
  if (typeof window === 'undefined' || window.__syBirthUnlockRefreshBound) return;
  window.__syBirthUnlockRefreshBound = true;
  var timer = 0;
  function refresh() {
    timer = 0;
    try { if (typeof window._syRefreshEncyclopediaUnlock === 'function') window._syRefreshEncyclopediaUnlock(); } catch (_) {}
    try {
      if (document.querySelector('[data-sy-nature-deep-dive-unlock]')
        && typeof window._syRevealNatureDeepDiveCore === 'function'
        && syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.natureDeepDive.key)) {
        window._syRevealNatureDeepDiveCore({ archive: false });
      }
    } catch (_) {}
    try {
      if (document.querySelector('[data-extreme-t-lock-button]')
        && typeof window._syRenderTTestCore === 'function'
        && syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.extremeTRelationshipCircuit.key)) {
        window._syRenderTTestCore({ archive: false });
      }
    } catch (_) {}
  }
  function schedule() {
    if (timer) return;
    timer = setTimeout(refresh, 120);
  }
  window.addEventListener('cd:unlocks-changed', schedule);
  window.addEventListener('cd:tile-locks-updated', schedule);
})();

// Per-use honey keeps a receipt tied to the frozen input; it never grants a permanent unlock.
function syAttachHoneyUse(cashButton, featureKey, capture, deliver) {
  if (!cashButton || !window.CdHoney || cashButton.dataset.honeyUseAttached) return;
  cashButton.dataset.honeyUseAttached = 'true';
  window.CdHoney.getCatalog().then(function () {
    if (!cashButton.isConnected) return;
    var item = window.CdHoney.getProduct(featureKey);
    if (!item || item.serviceScope !== 'GGULGGUL' || item.billingType !== 'per_use') return;
    var button = document.createElement('button'); button.type = 'button'; button.className = 'cd-honey-option';
    button.textContent = '꿀방울 ' + item.honeyCost + '개로 열기';
    var eligibility = document.createElement('span'); eligibility.className = 'cd-honey-eligible'; eligibility.textContent = '꿀방울 사용 가능처'; button.prepend(eligibility);
    button.setAttribute('data-honey-use', featureKey); cashButton.after(button);
    var pending = null;
    button.addEventListener('click', async function () {
      if (button.disabled || cashButton.disabled) return;
      var captured = capture(); if (!captured) return;
      var scope = syPaidFeatureUserScope() + '|' + syResolveCurrentProfileIdForPaidGate();
      var signature = scope + JSON.stringify(captured.input);
      if (!pending || pending.signature !== signature) {
        var tail = 'hny' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
        pending = { signature: signature, requestId: featureKey === 'compat-sukuyo-compatibility'
          ? 'sukuyo-paid:' + featureKey + '|' + syResolveCurrentProfileIdForPaidGate() + '|' + tail : featureKey + ':' + tail };
      }
      cashButton.disabled = true;
      try {
        var receipt = await window.CdHoney.unlockUse(button, featureKey, captured.input, pending.requestId);
        if (receipt && button.isConnected && scope === syPaidFeatureUserScope() + '|' + syResolveCurrentProfileIdForPaidGate()) await deliver(captured, receipt);
      } finally { cashButton.disabled = false; }
    });
  }).catch(function () { delete cashButton.dataset.honeyUseAttached; });
}
function syPaidPriceLabel(feature) {
  var product = window.CdHoney && window.CdHoney.getProduct(feature && feature.key);
  if (product && Number.isFinite(product.cashPriceKRW)) return product.cashPriceKRW.toLocaleString('ko-KR') + '원';
  var cost = Math.max(0, Math.floor(Number(feature && feature.cost ? feature.cost : 0)));
  return (cost * 100).toLocaleString('ko-KR') + '원';
}

function syCanonicalList(value, fallbackText) {
  if (Array.isArray(value) && value.length) return value;
  return [fallbackText || '정보 없음'];
}

function syCanonicalDirectionByIndex(index) {
  var idx = Number(index);
  if (!Number.isFinite(idx)) return '미확인';
  var ring = ['동', '동북', '북', '북서', '서', '서남', '남', '남동'];
  var slot = Math.floor((((idx % 27) + 27) % 27) / (27 / ring.length));
  return ring[Math.max(0, Math.min(ring.length - 1, slot))] || '미확인';
}

function syCanonicalElementByIndex(index) {
  var idx = Number(index);
  if (!Number.isFinite(idx)) return '미확인';
  var cycle = ['목', '화', '토', '금', '수'];
  return cycle[((idx % cycle.length) + cycle.length) % cycle.length] || '미확인';
}

function syCanonicalTokenize(text, fallbackText) {
  var src = String(text == null ? '' : text)
    .replace(/\s+/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  if (!src) return [fallbackText || '정보 없음'];
  var rawTokens = src.match(/[^.!?。！？]+[.!?。！？]?/g) || [src];
  var tokens = [];
  var seen = {};
  rawTokens.forEach(function(part) {
    var cleaned = String(part || '').replace(/\s+/g, ' ').trim();
    if (cleaned.length < 4) return;
    var key = cleaned.replace(/[.!?。！？]+$/g, '').toLowerCase();
    if (!key || seen[key]) return;
    seen[key] = true;
    tokens.push(cleaned);
  });
  return tokens.length ? tokens.slice(0, 3) : [src.slice(0, 120)];
}

function syCanonicalPhaseApproxFromDaily(dailyMoon) {
  var label = dailyMoon && dailyMoon.label ? String(dailyMoon.label) : '';
  if (label.indexOf('보름') >= 0) {
    return { phaseName: label, rhythmLight: '가득 찬 빛', rhythmPosition: '가장 밝은 구간', waxingOrWaning: '밝음' };
  }
  if (label.indexOf('상현') >= 0) {
    return { phaseName: label, rhythmLight: '차오르는 빛', rhythmPosition: '성장권', waxingOrWaning: '차오름' };
  }
  if (label.indexOf('반달') >= 0) {
    return { phaseName: label, rhythmLight: '균형의 빛', rhythmPosition: '중간권', waxingOrWaning: '균형' };
  }
  if (label.indexOf('초승') >= 0) {
    return { phaseName: label, rhythmLight: '막 피어나는 빛', rhythmPosition: '시작권', waxingOrWaning: '차오름' };
  }
  if (label.indexOf('그믐') >= 0) {
    return { phaseName: label, rhythmLight: '내면으로 접힌 빛', rhythmPosition: '정리권', waxingOrWaning: '기울음' };
  }
  return { phaseName: label || '미확인', rhythmLight: '미확인', rhythmPosition: '미확인', waxingOrWaning: '미확인' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 달 컨셉 인라인 SVG (2026-08-12)
// 신규 def id 는 전부 `sym-<크레스트>-<역할>` 접두사로 네임스페이스한다.
// 이 파일은 React 가 아니라 useId() 가 없고, 각 크레스트는 화면에 한 번만 렌더된다.
// 반짝임은 SMIL <animate> 가 아니라 CSS animation 으로 건다 — SMIL 은
// prefers-reduced-motion 으로 멈출 수 없기 때문이다.
// ─────────────────────────────────────────────────────────────────────────────

// 위상 → 기하. lit: 밝은 면 비율(0~1), side: 밝은 쪽(1=오른쪽=차오름, -1=왼쪽=기울음).
// 우선순위는 삭망각 > 조도 > 라벨이다. canonical.lunarPhase 는 서버(app/api/sukuyo-basic)에서
// elongationAngle·illumination 실수치를 실어 오므로, 있으면 라벨로 어림잡지 않는다.
// 라벨 폴백은 로컬 5종(보름달·상현달·반달·초승달·그믐달)과 서버 9종
// (정보 없음·삭(신월)·초승·상현·차오름달·망(보름)·기우는달·하현·그믐)을 모두 덮어야 한다.
function syCanonicalMoonGeometry(phase, phaseLabel) {
  var src = (phase && typeof phase === 'object') ? phase : {};
  var label = String(phaseLabel != null ? phaseLabel : (src.phaseName || ''));
  var flow = String(src.waxingOrWaning || '');
  var side = 0;
  if (flow === 'waxing' || flow.indexOf('차오') >= 0) side = 1;
  else if (flow === 'waning' || flow.indexOf('기울') >= 0) side = -1;

  var angle = Number(src.elongationAngle);
  if (isFinite(angle)) {
    var a = ((angle % 360) + 360) % 360;
    return { lit: (1 - Math.cos(a * Math.PI / 180)) / 2, side: a < 180 ? 1 : -1 };
  }
  var pct = Number(src.illumination);
  if (isFinite(pct)) return { lit: Math.max(0, Math.min(1, pct / 100)), side: side || 1 };

  if (label.indexOf('보름') >= 0 || label.indexOf('만월') >= 0) return { lit: 1, side: side || 1 };
  if (label.indexOf('그믐') >= 0) return { lit: 0.1, side: -1 };
  if (label.indexOf('삭') >= 0 || label.indexOf('신월') >= 0) return { lit: 0.04, side: side || 1 };
  if (label.indexOf('초승') >= 0) return { lit: 0.18, side: side || 1 };
  if (label.indexOf('하현') >= 0) return { lit: 0.5, side: -1 };
  if (label.indexOf('상현') >= 0) return { lit: 0.5, side: side || 1 };
  if (label.indexOf('차오') >= 0) return { lit: 0.74, side: 1 };
  if (label.indexOf('기우') >= 0) return { lit: 0.74, side: -1 };
  if (label.indexOf('반달') >= 0) return { lit: 0.5, side: side || 1 };
  return { lit: 0.5, side: side || 1 };
}

// 밝은 면 실루엣 경로. 바깥 윤곽은 반원, 터미네이터(명암경계)는 반지름 rx = r*|2*lit-1| 인
// 타원호다 — 실제 달의 명암경계가 타원이기 때문. lit=0.5 면 rx=0 이 되어 SVG 규격상
// 직선으로 그려지므로 반달의 경계가 정확히 곧게 떨어진다.
// (원 두 개를 겹쳐 깎는 흔한 기법은 반달 경계가 호로 휘어 반달처럼 보이지 않는다.)
function syMoonPhasePath(cx, cy, r, lit, side) {
  var rx = (r * Math.abs(2 * lit - 1)).toFixed(3);
  var limbSweep = side >= 0 ? 1 : 0;
  var termSweep = ((lit > 0.5) === (side >= 0)) ? 1 : 0;
  return 'M ' + cx + ' ' + (cy - r)
    + ' A ' + r + ' ' + r + ' 0 0 ' + limbSweep + ' ' + cx + ' ' + (cy + r)
    + ' A ' + rx + ' ' + r + ' 0 0 ' + termSweep + ' ' + cx + ' ' + (cy - r) + ' Z';
}

// 같은 문서에 이 SVG 가 둘 이상 놓여도 defs 가 서로를 덮어쓰지 않도록 인스턴스마다 id 를 붙인다
// (React 의 useId 대응). 실제로 5개를 나란히 렌더해 보고 첫 clipPath 가 나머지를 먹는 것을 확인했다.
var _syMoonSvgSeq = 0;

function syCanonicalMoonSvg(phase, phaseLabel) {
  var geo = syCanonicalMoonGeometry(phase, phaseLabel);
  var r = 26;
  var uid = 'sym-canon-' + (_syMoonSvgSeq += 1);
  return ''
    + '<svg class="sy-canon-moon-svg" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + syCanonicalEsc(phaseLabel) + '">'
    + '<defs>'
    + '<radialGradient id="' + uid + '-disc" cx="38%" cy="30%" r="72%">'
    + '<stop offset="0%" stop-color="#fffdf4"/><stop offset="44%" stop-color="#f8e7b7"/><stop offset="100%" stop-color="#dcc999"/>'
    + '</radialGradient>'
    + '<radialGradient id="' + uid + '-earthshine" cx="50%" cy="50%" r="50%">'
    + '<stop offset="52%" stop-color="rgba(196,181,253,0.06)"/><stop offset="100%" stop-color="rgba(196,181,253,0.4)"/>'
    + '</radialGradient>'
    + '<filter id="' + uid + '-glow" x="-45%" y="-45%" width="190%" height="190%">'
    + '<feGaussianBlur stdDeviation="2.6" result="b"/>'
    + '<feColorMatrix in="b" type="matrix" values="1 0 0 0 .96  0 1 0 0 .84  0 0 1 0 .62  0 0 0 .5 0" result="g"/>'
    + '<feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>'
    + '</filter>'
    + '<clipPath id="' + uid + '-lit"><path d="' + syMoonPhasePath(36, 36, r, geo.lit, geo.side) + '"/></clipPath>'
    + '</defs>'
    // 그림자 면 — 사라지지 않고 바이올렛 지구조(earthshine)로 남는다
    + '<circle cx="36" cy="36" r="' + r + '" fill="rgba(26,22,54,0.82)"/>'
    + '<circle cx="36" cy="36" r="' + r + '" fill="url(#' + uid + '-earthshine)"/>'
    // 밝은 면 + 바다(mare) 음영. 글로우가 실루엣 밖으로 번지도록 clip 은 안쪽 g, filter 는 바깥 g 에 건다
    + '<g filter="url(#' + uid + '-glow)">'
    + '<g clip-path="url(#' + uid + '-lit)">'
    + '<circle cx="36" cy="36" r="' + r + '" fill="url(#' + uid + '-disc)"/>'
    + '<ellipse cx="29" cy="29" rx="7.4" ry="5.4" fill="rgba(146,128,94,0.20)"/>'
    + '<ellipse cx="43" cy="41" rx="6" ry="4.2" fill="rgba(146,128,94,0.16)"/>'
    + '<circle cx="32" cy="46" r="3" fill="rgba(146,128,94,0.14)"/>'
    + '<circle cx="41" cy="27" r="1.9" fill="rgba(146,128,94,0.13)"/>'
    + '</g>'
    + '</g>'
    // 골드 헤어라인 림 + 바깥 점선 궤도
    + '<circle cx="36" cy="36" r="' + r + '" fill="none" stroke="rgba(232,213,163,0.55)" stroke-width="0.9"/>'
    + '<circle cx="36" cy="36" r="' + (r + 4) + '" fill="none" stroke="rgba(232,213,163,0.18)" stroke-width="0.7" stroke-dasharray="1.5 4"/>'
    + '</svg>';
}

// ── 크레스트 밴드 캔버스 규격 ────────────────────────────────────────────────
// 밴드 폭은 데스크탑에서 정확히 1080px 까지 벌어진다
// (.modal-content-inner-wide width:1200px − inner 32 − .sy-container 48 − .sy-card 40).
// 그래서 캔버스를 1080×88 로 잡고 slice 를 쓴다. 폭이 1080 이하로 줄면 세로는 그대로 두고
// 가운데만 남기고 좌우가 잘리므로, **의미를 지는 요소는 전부 코어 존 안에** 두고
// 바깥은 잘려도 되는 장식만 놓는다.
//   코어 존   x 323~757 (≤430px 모바일에서 보이는 구간)
//   확장 존   x 190~890 (≈768px)
//   전체      x 0~1080  (데스크탑)
// 세로는 어느 폭에서도 잘리지 않는다(1080 이 상한이라 scale ≤ 1).
var SY_CREST_W = 1080;
var SY_CREST_MID = 540;

// 달빛 예화(月花) 밴드용 달 — 단순한 반달 글리프 대신, 불투명한 아이보리 달과
// 얇은 로즈골드 림·잔잔한 지구조·작은 꽃 선화를 하나의 문양으로 묶는다.
// 여러 밴드가 한 문서에 함께 렌더링되어도 SVG defs가 충돌하지 않도록 인스턴스별 id를 쓴다.
var _syYehwaMoonSeq = 0;

function syYehwaMoonArt(cx, cy, r, lit, side, key, withBloom) {
  var uid = 'sym-yehwa-' + key + '-' + (_syYehwaMoonSeq += 1);
  var phasePath = syMoonPhasePath(cx, cy, r, lit, side);
  var haloR = (r * 1.9).toFixed(2);
  var bloomX = (cx + (side >= 0 ? -r * 0.62 : r * 0.62)).toFixed(2);
  var bloomY = (cy + r + 10).toFixed(2);
  return ''
    + '<g class="sy-yehwa-moon" aria-hidden="true">'
    + '<defs>'
    + '<radialGradient id="' + uid + '-halo" cx="50%" cy="48%" r="50%">'
    + '<stop offset="0%" stop-color="#f8e7b7" stop-opacity="0.34"/><stop offset="58%" stop-color="#e8d5a3" stop-opacity="0.10"/><stop offset="100%" stop-color="#c4b5fd" stop-opacity="0"/>'
    + '</radialGradient>'
    + '<radialGradient id="' + uid + '-disc" cx="34%" cy="28%" r="76%">'
    + '<stop offset="0%" stop-color="#fffdf6"/><stop offset="48%" stop-color="#f8e7b7"/><stop offset="100%" stop-color="#d6c396"/>'
    + '</radialGradient>'
    + '<filter id="' + uid + '-glow" x="-55%" y="-55%" width="210%" height="210%">'
    + '<feGaussianBlur stdDeviation="1.8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>'
    + '</filter>'
    + '<clipPath id="' + uid + '-lit"><path d="' + phasePath + '"/></clipPath>'
    + '</defs>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + haloR + '" fill="url(#' + uid + '-halo)"/>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#17152a" fill-opacity="0.94"/>'
    + '<g filter="url(#' + uid + '-glow)">'
    + '<g clip-path="url(#' + uid + '-lit)">'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + uid + '-disc)"/>'
    + '<ellipse cx="' + (cx - r * 0.27).toFixed(2) + '" cy="' + (cy - r * 0.24).toFixed(2) + '" rx="' + (r * 0.28).toFixed(2) + '" ry="' + (r * 0.18).toFixed(2) + '" fill="#8d795b" fill-opacity="0.17"/>'
    + '<ellipse cx="' + (cx + r * 0.26).toFixed(2) + '" cy="' + (cy + r * 0.24).toFixed(2) + '" rx="' + (r * 0.22).toFixed(2) + '" ry="' + (r * 0.15).toFixed(2) + '" fill="#8d795b" fill-opacity="0.13"/>'
    + '<circle cx="' + (cx - r * 0.08).toFixed(2) + '" cy="' + (cy + r * 0.37).toFixed(2) + '" r="' + (r * 0.1).toFixed(2) + '" fill="#8d795b" fill-opacity="0.12"/>'
    + '</g>'
    + '</g>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#e8d5a3" stroke-opacity="0.72" stroke-width="0.8"/>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 3.2).toFixed(2) + '" fill="none" stroke="#e8d5a3" stroke-opacity="0.28" stroke-width="0.65" stroke-dasharray="1.2 3.8"/>'
    + (withBloom
      ? '<path d="M ' + (cx - r * 1.52).toFixed(2) + ' ' + (cy + r + 13).toFixed(2) + ' Q ' + cx + ' ' + (cy + r + 3).toFixed(2) + ' ' + (cx + r * 1.52).toFixed(2) + ' ' + (cy + r + 13).toFixed(2) + '" fill="none" stroke="#d4af7a" stroke-opacity="0.38" stroke-width="0.7" stroke-linecap="round"/>'
        + '<g transform="translate(' + bloomX + ' ' + bloomY + ')" fill="none" stroke="#e8d5a3" stroke-opacity="0.52" stroke-width="0.6" stroke-linecap="round">'
        + '<path d="M 0 0 C -5 -5 -5 -10 0 -12 C 5 -10 5 -5 0 0 M 0 0 C 5 -5 10 -5 12 0 C 10 5 5 5 0 0 M 0 0 C 5 5 5 10 0 12 C -5 10 -5 5 0 0 M 0 0 C -5 5 -10 5 -12 0 C -10 -5 -5 -5 0 0"/>'
        + '<circle cx="0" cy="0" r="1.5" fill="#f8e7b7" stroke="none"/>'
        + '</g>'
      : '')
    + '</g>';
}

// 숙요점 세 핵심 화면의 달빛 아트는 의미별로 분리해 사용한다.
// 장식 이미지이므로 계산 결과·텍스트·결제 흐름과 분리하고, 한 번 생성된 DOM은
// 기존 SVG 함수와 같은 호출 위치에서 그대로 교체할 수 있게 작은 프레젠테이션 헬퍼로 둔다.
var SY_MOONLIGHT_ASSETS = Object.freeze({
  compat: '/images/sukuyo/sukuyo-moonlight-bond-v1.webp',
  radar: '/images/sukuyo/sukuyo-moonlight-radar-v1.webp',
  dogam: '/images/sukuyo/sukuyo-moonlight-dogam-v1.webp'
});

function syMoonlightArt(kind) {
  var src = SY_MOONLIGHT_ASSETS[kind] || SY_MOONLIGHT_ASSETS.compat;
  return ''
    + '<div class="sy-crest-art sy-crest-art--' + kind + '" aria-hidden="true">'
    + '<img src="' + src + '" alt="" width="1600" height="900" loading="lazy" decoding="async" fetchpriority="low">'
    + '</div>';
}

// 인연의 끈 궁합 — 두 개의 달을 잇는 금실. 결과 화면의 붉은 실 다이어그램
// (.sy-compat-fate-svg)과 겹치지 않게 색을 골드로 낮춘 조용한 예고편이다.
function syCompatBandSvg() {
  var lx = 404;
  var rx = 676;
  var mr = 20;
  return ''
    + '<svg class="sy-crest-svg" viewBox="0 0 ' + SY_CREST_W + ' 88" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
    + '<defs>'
    + '<linearGradient id="sym-compat-thread" x1="0" y1="0" x2="1" y2="0">'
    + '<stop offset="0%" stop-color="rgba(232,213,163,0.12)"/><stop offset="50%" stop-color="rgba(248,231,183,0.92)"/><stop offset="100%" stop-color="rgba(196,181,253,0.34)"/>'
    + '</linearGradient>'
    + '<linearGradient id="sym-compat-tail" x1="0" y1="0" x2="1" y2="0">'
    + '<stop offset="0%" stop-color="rgba(232,213,163,0)"/><stop offset="100%" stop-color="rgba(232,213,163,0.42)"/>'
    + '</linearGradient>'
    + '</defs>'
    // 날개 — 실이 밴드 전체를 가로질러 짜여 나가는 리본. 잘려도 의미가 사라지지 않는다.
    + '<path d="M40 44 Q' + (lx / 2) + ' 20 ' + (lx - mr) + ' 44" fill="none" stroke="url(#sym-compat-tail)" stroke-width="1.1" stroke-linecap="round"/>'
    + '<path d="M40 44 Q' + (lx / 2) + ' 68 ' + (lx - mr) + ' 44" fill="none" stroke="url(#sym-compat-tail)" stroke-width="0.9" stroke-linecap="round" stroke-dasharray="3 6"/>'
    + '<path d="M' + (SY_CREST_W - 40) + ' 44 Q' + (SY_CREST_W - lx / 2) + ' 20 ' + (rx + mr) + ' 44" fill="none" stroke="url(#sym-compat-tail)" stroke-width="1.1" stroke-linecap="round"/>'
    + '<path d="M' + (SY_CREST_W - 40) + ' 44 Q' + (SY_CREST_W - lx / 2) + ' 68 ' + (rx + mr) + ' 44" fill="none" stroke="url(#sym-compat-tail)" stroke-width="0.9" stroke-linecap="round" stroke-dasharray="3 6"/>'
    + '<circle cx="202" cy="44" r="1.8" fill="rgba(232,213,163,0.42)"/>'
    + '<circle cx="878" cy="44" r="1.8" fill="rgba(196,181,253,0.45)"/>'
    // 코어 — 두 달의 밝은 면이 서로를 향하고, 아래에는 예화 인장 한 송이씩만 남긴다.
    + '<path d="M' + (lx + mr + 2) + ' 44 Q' + SY_CREST_MID + ' 12 ' + (rx - mr - 2) + ' 44" fill="none" stroke="url(#sym-compat-thread)" stroke-width="1.35" stroke-linecap="round"/>'
    + '<path d="M' + (lx + mr + 2) + ' 44 Q' + SY_CREST_MID + ' 76 ' + (rx - mr - 2) + ' 44" fill="none" stroke="rgba(196,181,253,0.26)" stroke-width="0.85" stroke-linecap="round" stroke-dasharray="2 5"/>'
    + '<circle cx="' + SY_CREST_MID + '" cy="44" r="3.1" fill="#f8e7b7"/>'
    + '<circle cx="' + SY_CREST_MID + '" cy="44" r="8" fill="none" stroke="rgba(248,231,183,0.28)" stroke-width="0.7" stroke-dasharray="1.5 3"/>'
    + syYehwaMoonArt(lx, 44, mr, 0.32, 1, 'compat-a', true)
    + syYehwaMoonArt(rx, 44, mr, 0.32, -1, 'compat-b', true)
    + '<circle class="sy-crest-spark" cx="472" cy="20" r="1.7" fill="rgba(255,255,255,0.8)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--b" cx="612" cy="70" r="1.4" fill="rgba(232,213,163,0.75)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--c" cx="352" cy="66" r="1.5" fill="rgba(196,181,253,0.7)"/>'
    + '</svg>';
}

// 숙요 인연 레이더 — 27숙을 옆에서 본 큰 궤도(타원) 위에 늘어놓고, 두 숙만 밝혀 현(弦)으로 잇는다.
// 밝힌 두 숙(litA·litB)은 모바일 코어 존 안에 들어오는 인덱스로 골랐다.
function syBondBandSvg() {
  var rx = 420;
  var ry = 28;
  var litA = 25;
  var litB = 14;
  var dots = '';
  var ax = 0;
  var ay = 0;
  var bx = 0;
  var by = 0;
  for (var i = 0; i < 27; i += 1) {
    var rad = (i / 27) * Math.PI * 2 - Math.PI / 2;
    var x = SY_CREST_MID + Math.cos(rad) * rx;
    var y = 44 + Math.sin(rad) * ry;
    if (i === litA) { ax = x; ay = y; }
    if (i === litB) { bx = x; by = y; }
    var isLit = (i === litA || i === litB);
    dots += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + (isLit ? '3.2' : '1.6')
      + '" fill="' + (isLit ? '#c4b5fd' : 'rgba(219,234,254,0.4)') + '"/>';
  }
  return ''
    + '<svg class="sy-crest-svg" viewBox="0 0 ' + SY_CREST_W + ' 88" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
    + '<defs>'
    + '<radialGradient id="sym-bond-core" cx="50%" cy="50%" r="50%">'
    + '<stop offset="0%" stop-color="rgba(196,181,253,0.26)"/><stop offset="100%" stop-color="rgba(196,181,253,0)"/>'
    + '</radialGradient>'
    + '</defs>'
    + '<ellipse cx="' + SY_CREST_MID + '" cy="44" rx="300" ry="40" fill="url(#sym-bond-core)"/>'
    + '<ellipse cx="' + SY_CREST_MID + '" cy="44" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="rgba(219,234,254,0.2)" stroke-width="0.9"/>'
    + '<ellipse cx="' + SY_CREST_MID + '" cy="44" rx="' + (rx - 96) + '" ry="' + (ry - 10) + '" fill="none" stroke="rgba(232,213,163,0.18)" stroke-width="0.7" stroke-dasharray="2 5"/>'
    + '<line x1="' + ax.toFixed(2) + '" y1="' + ay.toFixed(2) + '" x2="' + bx.toFixed(2) + '" y2="' + by.toFixed(2) + '" stroke="rgba(196,181,253,0.75)" stroke-width="1.5" stroke-linecap="round"/>'
    + dots
    + '<circle cx="' + SY_CREST_MID + '" cy="44" r="2.4" fill="rgba(248,231,183,0.9)"/>'
    + '<circle cx="' + SY_CREST_MID + '" cy="44" r="7" fill="none" stroke="rgba(248,231,183,0.3)" stroke-width="0.7" stroke-dasharray="2 3"/>'
    + '<circle class="sy-crest-spark" cx="418" cy="14" r="1.6" fill="rgba(196,181,253,0.7)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--b" cx="668" cy="76" r="1.4" fill="rgba(232,213,163,0.7)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--c" cx="836" cy="20" r="1.2" fill="rgba(255,255,255,0.6)"/>'
    + '</svg>';
}

// 숙요 인연 도감 — 삭에서 삭까지 한 주기(9상)가 낮은 호를 그린다("전체 지도").
// 모바일에서는 코어 존만 남아 가운데 5상(상현→보름→하현)이 보인다.
function syDogamBandSvg() {
  var count = 9;
  var xs = [180, 270, 360, 450, 540, 630, 720, 810, 900];
  var ys = [58, 54, 50, 45, 40, 45, 50, 54, 58];
  var rr = [9, 10, 12, 13, 15, 13, 12, 10, 9];
  var discs = '';
  for (var j = 0; j < count; j += 1) {
    // 차오르는 동안은 오른쪽이, 보름을 지나 기우는 동안은 왼쪽이 밝다.
    var lit = (1 - Math.cos((2 * Math.PI * j) / (count - 1))) / 2;
    var side = j <= (count - 1) / 2 ? 1 : -1;
    discs += syYehwaMoonArt(xs[j], ys[j], rr[j], lit, side, 'dogam-' + j, false);
  }
  return ''
    + '<svg class="sy-crest-svg" viewBox="0 0 ' + SY_CREST_W + ' 88" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
    + '<defs>'
    + '<radialGradient id="sym-dogam-glow" cx="50%" cy="58%" r="52%">'
    + '<stop offset="0%" stop-color="rgba(248,231,183,0.22)"/><stop offset="100%" stop-color="rgba(248,231,183,0)"/>'
    + '</radialGradient>'
    + '</defs>'
    + '<ellipse cx="' + SY_CREST_MID + '" cy="50" rx="430" ry="40" fill="url(#sym-dogam-glow)"/>'
    + '<path d="M120 62 Q' + SY_CREST_MID + ' 22 960 62" fill="none" stroke="rgba(196,181,253,0.28)" stroke-width="0.9" stroke-dasharray="3 6"/>'
    + discs
    + '<circle class="sy-crest-spark" cx="384" cy="18" r="1.5" fill="rgba(232,213,163,0.7)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--b" cx="700" cy="20" r="1.3" fill="rgba(196,181,253,0.68)"/>'
    + '<circle class="sy-crest-spark sy-crest-spark--c" cx="' + SY_CREST_MID + '" cy="76" r="1.2" fill="rgba(255,255,255,0.55)"/>'
    + '</svg>';
}

function syBuildLocalCanonicalData(lunarObj, sData, daily, sourceProfile) {
  if (!sData) return null;

  var profileBirth = sourceProfile && sourceProfile.birth ? sourceProfile.birth : sourceProfile;
  var mansionRaw = String(sData.mansion || '');
  var mansionMatch = mansionRaw.match(/^([^()]+)\(([^()]+)\)$/);
  var koName = mansionMatch ? mansionMatch[1] : (mansionRaw || '미상');
  var hanName = mansionMatch ? mansionMatch[2] : '?';

  var birthYear = profileBirth && profileBirth.year != null ? Number(profileBirth.year) : null;
  var birthMonth = profileBirth && profileBirth.month != null ? Number(profileBirth.month) : null;
  var birthDay = profileBirth && profileBirth.day != null ? Number(profileBirth.day) : null;
  var birthHour = profileBirth && profileBirth.hour != null ? Number(profileBirth.hour) : null;
  var birthMinute = profileBirth && profileBirth.minute != null ? Number(profileBirth.minute) : null;

  var lunarDate = '미확인';
  if (lunarObj && lunarObj.year && lunarObj.month && lunarObj.day) {
    var leapSuffix = lunarObj.isLeap ? ' (윤달)' : '';
    lunarDate = String(lunarObj.year) + '-' + String(lunarObj.month) + '-' + String(lunarObj.day) + leapSuffix;
  }

  var phase = syCanonicalPhaseApproxFromDaily(daily && daily.moon);
  var traits = sData.traits || {};
  var mansionIndexZeroBased = Number(sData.mansionIdx);
  var displayIndex = Number.isFinite(mansionIndexZeroBased) ? mansionIndexZeroBased + 1 : null;
  var missing = [];
  if (!lunarObj || !lunarObj.year || !lunarObj.month || !lunarObj.day) missing.push('음력 생년월일');
  if (!daily) missing.push('일일 리듬');

  return {
    profile: {
      birth: {
        year: birthYear,
        month: birthMonth,
        day: birthDay,
        hour: birthHour,
        minute: birthMinute,
        lunarDate: lunarDate
      }
    },
    natalSukuyo: {
      nameKo: koName,
      nameHan: hanName,
      index: Number.isFinite(mansionIndexZeroBased) ? mansionIndexZeroBased : null,
      indexZeroBased: Number.isFinite(mansionIndexZeroBased) ? mansionIndexZeroBased : null,
      displayIndex: displayIndex,
      displayLabel: displayIndex ? String(displayIndex) + ' / 27' : '미확인',
      direction: syCanonicalDirectionByIndex(sData.mansionIdx),
      element: syCanonicalElementByIndex(sData.mansionIdx)
    },
    lunarPhase: phase,
    sukuyoAttributes: {
      temperament: syCanonicalTokenize(traits.desc || traits.core, '기질 정보 없음'),
      relationshipStyle: syCanonicalTokenize((traits.love || '') + '. ' + (traits.karma || ''), '관계 성향 정보 없음'),
      careerStyle: syCanonicalTokenize(traits.work, '커리어 성향 정보 없음'),
      wealthStyle: syCanonicalTokenize(traits.wealth, '돈 습관 정보 없음'),
      recoveryPattern: syCanonicalTokenize((daily && daily.insight ? daily.insight : '') + '. ' + (daily && daily.ritual && daily.ritual.action ? daily.ritual.action : ''), '회복 패턴 정보 없음')
    },
    validation: {
      missingFields: missing
    }
  };
}

function syScoreBand(score) {
  var n = Number(score);
  if (!Number.isFinite(n)) return '잔잔함';
  if (n >= 90) return '매우 활발';
  if (n >= 80) return '활발';
  if (n >= 70) return '안정 상승';
  if (n >= 60) return '조율';
  return '회복';
}

function syReferenceBand(score) {
  var n = Number(score);
  if (!Number.isFinite(n)) return '참고';
  if (n >= 85) return '매우 활발';
  if (n >= 72) return '활발';
  if (n >= 60) return '안정';
  if (n >= 48) return '조율';
  return '휴식';
}

function syEnsureSentenceEnding(text) {
  var str = String(text == null ? '' : text).trim();
  if (!str) return '';
  return /[.!?。！？]$/.test(str) ? str : (str + '.');
}

function syComposeFromTokens(tokens, fallbackText) {
  if (!Array.isArray(tokens) || !tokens.length) return syEnsureSentenceEnding(fallbackText || '');
  var merged = [];
  var seen = {};
  tokens.slice(0, 3).forEach(function(token) {
    var cleaned = String(token || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    var key = cleaned.replace(/[.!?。！？]+$/g, '').toLowerCase();
    if (!key || seen[key]) return;
    seen[key] = true;
    merged.push(syEnsureSentenceEnding(cleaned));
  });
  if (!merged.length) return syEnsureSentenceEnding(fallbackText || '');
  return merged.slice(0, 2).join(' ');
}

function syClampScore(value) {
  var n = Number(value);
  if (!Number.isFinite(n)) return 50;
  return Math.max(50, Math.min(100, Math.round(n)));
}

function syFirstToken(tokens, fallbackText) {
  if (!Array.isArray(tokens) || !tokens.length) return fallbackText;
  return String(tokens[0] || fallbackText || '').trim() || fallbackText;
}

var SY_MANSION_PROFILE_OVERRIDES = {
  0: {
    symbolLine: '동방 청룡의 뿔, 목(木)의 기운 · 교룡(蛟龍)이 새벽 하늘을 가장 먼저 여는 시작의 별입니다.',
    archetype: '각숙은 남들이 아직 알아보지 못한 것을 가장 먼저 알아보고, 먼저 손을 내미는 사람이에요. 뿔이 앞장서듯 새로운 길을 여는 재능이 참 빛나죠. 시작한 것을 끝까지 지키는 힘은 천천히 길러 가면 충분합니다. 이 ‘먼저 나서는 마음’이 앞으로 볼 연애·돈·일의 뿌리가 되어 줍니다.',
    attractionType: '겉모습보다, 자기 세계가 뚜렷하고 스스로 빛나는 사람에게 마음이 먼저 기울어요. 뻔한 만남은 금세 시들해질 수 있으니, 함께 새로운 걸 만들어 갈 수 있는 사람 곁에 있을 때 가장 편안하고 오래갑니다.',
    loveStyle: '좋아하는 마음이 생기면 먼저 다가가 분위기를 만드는 편이에요. 표현이 솔직해서 초반의 설렘이 빠르게 차오르죠. 익숙해질수록 마음이 식은 것처럼 보일 수 있으니, 처음의 다정함을 말로 자주 전해 주시면 관계가 한결 따뜻해집니다.',
    deepeningMoment: '무언가를 함께 시작할 때 마음의 거리가 부쩍 가까워져요. 여행 계획이든 작은 취미든, 둘이 나란히 새로운 걸 만들어 가는 순간 상대를 진짜 내 편으로 느끼게 됩니다.',
    anxietyPoint: '상대가 나만큼 열정을 보이지 않으면 혼자 마음이 식어 버리기 쉬워요. 반응이 조금 느린 걸 무관심이라 여기지 말고, 편하게 먼저 물어봐 주세요. 대개는 마음이 없는 게 아니라 속도가 다를 뿐이랍니다.',
    longTermAdvice: '새로운 자극에만 끌리는 마음을 가끔 다독여 주세요. 한 사람과 오래 가려면, 익숙함 속에서 새로움을 함께 만들어 가면 됩니다. 그 작은 노력이 각숙의 사랑을 가장 오래 지켜 주는 방법이에요.',
    avoidPattern: '설렘이 식었다는 이유만으로 관계를 서둘러 정리하는 일',
    moneyFlow: '재능과 아이디어로 스스로 돈을 만들어 내는 힘이 있어요. 다만 영감이 차오르면 지갑도 함께 열리기 쉽죠. ‘기분을 위한 지출’과 ‘나를 키우는 지출’을 살짝 나눠 두시면, 버는 만큼 곁에 남게 됩니다.',
    spendingHabit: '새것과 첫 경험 앞에서 지갑이 먼저 열리곤 해요. 사고 싶은 게 생기면 하루만 살짝 미뤄 보세요. 그 하루가 충동의 절반을 부드럽게 걸러 줍니다.',
    savingPoint: '매달 버는 돈에서 일정 비율을 먼저 떼어, 손대지 않는 계좌로 옮겨 두세요. 남는 돈으로 저축하려 하면 좀처럼 모이지 않지만, 먼저 떼어 두고 나머지로 생활하면 어느새 든든하게 쌓여 있을 거예요.',
    workStrength: '아무것도 없던 자리에서 처음을 만들어 내는 일에 가장 강해요. 기획, 창업 초기, 새 판을 여는 자리에서 특히 빛이 납니다. 길이 없는 곳에 길을 내는 순간을 마음껏 즐겨 보세요.',
    workCaution: '여러 일을 벌여 놓고 마무리를 미루는 게 조금 아쉬운 점이에요. 새 일을 시작하기 전에, 지금 벌여 둔 것부터 하나 마무리해 보세요. 그 끝맺음 하나가 열 번의 시작보다 더 큰 신뢰를 만들어 줍니다.',
    collaborationTip: '당신이 방향을 열고, 마무리는 꼼꼼한 분에게 맡겨 보세요. 혼자 다 짊어지면 쉽게 지치거든요. 시작은 나, 완성은 함께 — 이 역할 나눔이 각숙의 성과를 훨씬 크게 키워 줍니다.'
  },
  2: {
    symbolLine: '동방 청룡의 뿌리, 토(土)의 기운 · 담비가 땅속 깊이 굴을 파듯 시간을 견뎌 내는 별입니다.',
    archetype: '저숙은 느긋해 보여도 한번 마음먹은 건 좀처럼 놓지 않는 사람이에요. 겉은 부드러워도 속에는 산을 깎아 내는 뚝심이 있죠. 빠른 성과보다 오래 쌓아 가는 방식이 잘 맞고, 이 ‘뿌리내리는 마음’이 앞으로 볼 연애·돈·일에 그대로 흐릅니다.',
    attractionType: '첫눈에 반하기보다, 함께 시간을 보내며 믿음이 천천히 쌓일 때 마음이 열려요. 말이 앞서는 사람보다 행동이 한결같은 사람 곁에서 가장 편안합니다. 그런 사랑이 저숙에게 오래 남아요.',
    loveStyle: '한번 마음을 주면 오래도록 깊게 가는 편이에요. 표현이 서툴러도 곁을 지키는 것으로 사랑을 보여 주죠. 다만 속마음을 너무 아끼면 상대가 외로워질 수 있으니, 아끼는 만큼 말로도 조금씩 전해 주세요.',
    deepeningMoment: '힘든 시간을 함께 견뎌 낸 순간에 관계가 단단해져요. 어려운 시기를 나란히 지나고 나면, 저숙은 그 사람을 평생의 인연으로 마음에 새깁니다.',
    anxietyPoint: '서운함을 속으로만 쌓다가 어느 날 마음이 훅 식어 버리기 쉬워요. 혼자 담아 두지 말고, 사흘을 넘기기 전에 짧게라도 마음을 꺼내 보세요. 쌓이고 나면 되돌리기가 참 어렵거든요.',
    longTermAdvice: '익숙함을 당연함으로 두지 않으시면 좋겠어요. 오래된 사이일수록 고마움을 소리 내어 표현해 주세요. 저숙의 한결같음은 상대가 알아줄 때 비로소 가장 큰 힘이 됩니다.',
    avoidPattern: '불편함을 말없이 참다가 한꺼번에 터뜨리는 일',
    moneyFlow: '티끌을 모아 태산을 만드는 데 타고난 사람이에요. 크게 버는 것보다 새 나가지 않게 지키는 쪽이 강점이죠. 조급하게 굴리려 하기보다 하던 대로 꾸준히 쌓아 가면 됩니다. 그게 저숙에게는 가장 빠르고 단단한 길이에요.',
    spendingHabit: '충동구매는 적은 편이지만, 아까운 마음에 좋은 기회를 놓치기도 해요. 아끼는 것과 인색한 것은 다르답니다. 나를 키우는 일에는 기꺼이 쓸 줄 아는 용기도 조금 내어 보세요.',
    savingPoint: '저축은 이미 충분히 잘하고 계세요. 이제는 모아 둔 돈을 가만히만 두지 마시고, 안전한 장기 투자로 한 칸만 옮겨 보세요. 저숙의 인내가 시간이 지날수록 복리로 되돌아옵니다.',
    workStrength: '긴 호흡이 필요한 일에 가장 강해요. 남들이 지쳐 떠날 때 끝까지 남아 결과를 만들어 냅니다. 연구, 운영, 자산 관리처럼 시간이 곧 실력이 되는 일에서 특히 빛이 나요.',
    workCaution: '변화가 빠른 환경에서는 적응이 조금 늦어 스트레스를 받기 쉬워요. 판을 한 번에 갈아타기보다, 단계를 나눠 천천히 옮겨 가 보세요. 저숙은 서두를 때가 아니라 버텨 낼 때 가장 강한 사람이니까요.',
    collaborationTip: '묵묵히 일하다 보면 공을 놓치기 쉬워요. 해낸 일을 기록해 두고, 중간중간 가볍게 공유해 주세요. 저숙의 성실함은 보여 줄 때 비로소 신뢰로 이어집니다.'
  },
  4: {
    symbolLine: '동방 청룡의 심장, 붉은 별 안타레스 · 달여우(心月狐)의 직관으로 마음을 읽어 내는 별입니다.',
    archetype: '심숙은 말보다 분위기를, 표정보다 속마음을 먼저 읽어 내는 사람이에요. 여우가 어둠 속 작은 기척을 알아채듯, 사람의 진심을 섬세하게 헤아리죠. 이 깊은 직관이 강점이자 조심할 점이라, 앞으로 볼 성향도 모두 ‘너무 깊이 읽는 마음’에서 비롯됩니다.',
    attractionType: '밋밋한 사람에게는 좀처럼 마음이 가지 않아요. 깊이가 있고 속을 다 보여 주지 않는 사람에게 강하게 끌리죠. 다만 강렬함만 좇다 보면 마음이 힘들어질 수 있으니, 편안함도 충분히 소중한 매력이라는 걸 기억해 주세요.',
    loveStyle: '상대의 감정을 손바닥 보듯 읽으며 깊이 몰입하는 편이에요. 그 몰입이 큰 매력이지만, 지나치면 상대가 숨 막혀 할 수도 있어요. 다 안다고 여기기보다, 직접 물어보는 여백을 조금 남겨 두시면 관계가 한결 편안해집니다.',
    deepeningMoment: '속마음을 꺼내 놓고 서로의 약한 부분을 나눌 때 관계가 깊어져요. 심숙은 비밀을 함께 나눈 사람에게 비로소 마음의 문을 온전히 엽니다.',
    anxietyPoint: '말 없는 신호를 혼자 곱씹다가 의심을 키우기 쉬워요. 느낌과 사실을 잠시 나눠 보세요. 불안할 때는 머릿속으로 결론 내리기 전에, 상대에게 편하게 확인해 보시면 마음이 훨씬 가벼워집니다.',
    longTermAdvice: '다 읽어 냈다는 확신을 가끔은 살며시 내려놓아 보세요. 오래 가려면, 그 통찰로 상대를 판단하기보다 이해하는 데 써 주시면 됩니다. 같은 눈이 벽이 될 수도, 다리가 될 수도 있으니까요.',
    avoidPattern: '혼자 의미를 곱씹으며 상대의 마음을 넘겨짚는 일',
    moneyFlow: '정보와 때를 읽는 감각이 뛰어나, 남보다 먼저 기회를 알아봐요. 다만 직감만 믿고 크게 지르면 위태로울 수 있어요. 촉이 왔을수록 한 번 더 차분히 확인해 보세요. 그러면 그 예리한 직감이 든든한 돈이 되어 줍니다.',
    spendingHabit: '겉으로는 절제하지만, 마음이 흔들릴 때 조용히 큰돈을 쓰곤 해요. 감정이 요동칠 때는 결제를 잠시 멈춰 보세요. 심숙의 지출은 지갑이 아니라 마음에서 시작되는 경우가 많거든요.',
    savingPoint: '따로 굴리는 자금이나 조용히 모아 둔 비상금이 잘 맞아요. 큰돈은 꼭 한 번 검증하는 단계를 거쳐 넣어 주세요. 확인 없이 들어간 돈이 심숙에게는 가장 크게 새 나가기 쉽답니다.',
    workStrength: '숨은 구조와 사람의 속내를 읽는 일에 정말 강해요. 상담, 분석, 기획, 조사처럼 표면 아래를 들여다보는 일에서 실력이 잘 드러납니다. 남이 보지 못하는 걸 보는 자리를 찾아보세요.',
    workCaution: '혼자 다 파악하려다 정보에 짓눌리기 쉬워요. 생각이 무거워질 때는 사실과 느낌을 나눠 적어 보세요. 심숙의 통찰은 판단이 흐려질 때가 아니라, 마음이 정리될 때 가장 맑게 살아납니다.',
    collaborationTip: '속을 잘 드러내지 않아 오해를 사기도 해요. 결론만 전하기보다 이유를 한 줄 덧붙여 주세요. 심숙이 생각을 살짝 열어 보이면, 사람들은 당신을 훨씬 더 깊이 신뢰하게 됩니다.'
  },
  7: {
    symbolLine: '북방의 남두육성(南斗) · 국자로 덜고 담듯, 사람과 일의 균형을 가만히 재는 별입니다.',
    archetype: '두숙은 어디서나 중심을 잡아 주는 사람이에요. 남두성이 무게를 재듯 상황을 차분히 가늠하고 조율하는 데 능하죠. 다만 늘 어른스러워야 한다는 부담을 스스로에게 지우기 쉬워, 앞으로 볼 성향도 모두 ‘기준을 쥔 사람의 무게’에서 비롯됩니다.',
    attractionType: '말과 행동에 책임감이 느껴지는 사람에게 마음이 스르르 기울어요. 화려한 매력보다, 약속을 지키는 태도와 쉽게 흔들리지 않는 단단함에서 깊은 신뢰를 느낍니다.',
    loveStyle: '사랑을 시작하면 상대가 미처 말하지 못한 불편함까지 먼저 헤아리는 편이에요. 다정함을 말보다 행동으로 보여 주죠. 다만 너무 챙기다 상대의 몫까지 떠안지 않도록, 가끔은 기대어 주셔도 괜찮아요.',
    deepeningMoment: '서로를 가르치려 하기보다 각자의 속도를 존중해 줄 때 관계가 깊어져요. 배려를 한쪽만 주기보다, 마음과 기대를 솔직히 주고받으면 신뢰가 한결 단단해집니다.',
    anxietyPoint: '늘 어른스러워야 한다는 마음이 커질수록 연애에서 속내를 숨기게 돼요. 혼자 단단해지려 애쓰기보다, 불안한 이유를 먼저 나눠 주시면 마음의 무게가 한결 가벼워집니다.',
    longTermAdvice: '오래 가고 싶다면 상대를 이끌어야 한다는 부담을 잠시 내려놓아 보세요. 조언보다 들어 주는 비율을 조금만 높여도, 애정과 안정감이 함께 자라납니다.',
    avoidPattern: '상대의 감정까지 혼자 책임지려다 홀로 결론을 내려 버리는 일',
    moneyFlow: '전체를 가늠하고 균형을 맞추는 감각이 좋아, 큰 돈의 흐름을 안정적으로 다뤄요. 다만 남을 챙기다 정작 나를 위한 몫을 놓치기 쉽죠. 내 몫의 저축을 가장 먼저 챙겨 두시면 마음도 지갑도 든든해집니다.',
    spendingHabit: '가치 있다고 느낀 곳에는 과감하지만, 기준이 흐려지면 체면을 위한 지출이 늘기도 해요. 한 달 쓸 금액을 먼저 정해 두시면 소비의 리듬이 편안하게 잡힙니다.',
    savingPoint: '목표 금액을 눈에 보이게 정해 두면 두숙의 성실함이 진가를 발휘해요. 매달 자동으로 모이는 계좌 하나만 만들어 두시면, 신경 쓰지 않아도 차곡차곡 쌓입니다.',
    workStrength: '흩어진 상황을 정리하고 기준을 세워 주는 일에 강해요. 사람과 자원을 조율하는 자리, 중심을 잡아야 하는 역할에서 특히 빛이 납니다.',
    workCaution: '늘 현명해야 한다는 부담이 쌓이면 어느새 번아웃으로 이어질 수 있어요. 완벽한 판단을 유지하려 애쓰기보다, 정기적으로 쉬어 가는 시간을 먼저 넣어 두시면 좋습니다.',
    collaborationTip: '방향을 정리하고 기준을 세우는 역할이 잘 어울려요. 모두를 이끌어야 한다는 짐을 혼자 지기보다, 역할을 나누고 서로의 전문성을 인정할 때 더 큰 성과가 납니다.'
  },
  1: {
    symbolLine: '동방 청룡의 목, 금(金)의 기운 · 하늘의 뜻을 곧게 세우는 용(龍)의 별입니다.',
    archetype: '항숙은 한번 옳다고 믿으면 폭풍 속에서도 흔들리지 않는 사람이에요. 원칙과 정의가 삶의 중심이라 곧은 신념이 큰 힘이 되죠. 다만 그 곧음을 스스로에게 너무 엄격하게 겨누기 쉬워, 앞으로 볼 성향도 모두 ‘굽히지 않는 마음’에서 비롯됩니다.',
    attractionType: '가벼운 말보다, 자기 신념이 분명하고 언행이 일치하는 사람에게 마음이 기울어요. 함께 있으면 존중받는다고 느껴지는 사람 곁에서 가장 편안합니다.',
    loveStyle: '한번 마음을 열면 우직하고 헌신적으로 사랑해요. 다만 옳고 그름을 또렷이 따지다 보면 상대가 다그침으로 느낄 수 있어요. 판단을 잠시 내려놓고 마음부터 안아 주시면 관계가 부드러워집니다.',
    deepeningMoment: '함께 지킬 원칙과 약속을 맞춰 갈 때 관계가 깊어져요. 서로의 신념을 존중하며 한 방향을 바라보는 순간, 항숙은 그 사람을 진짜 동지로 느낍니다.',
    anxietyPoint: '완벽해야 한다는 마음에 스스로를 가장 혹독하게 몰아세우기 쉬워요. 상대에게 건넬 다정한 위로를, 부디 자신에게 먼저 건네 주세요. 그럴 때 관계도 한결 편안해집니다.',
    longTermAdvice: '나와 생각이 다른 사람에게도 자리를 내어 주는 넉넉함을 길러 보세요. 원칙은 지키되 사람은 잃지 않는 지혜가, 항숙의 사랑을 가장 오래 지켜 줍니다.',
    avoidPattern: '옳고 그름을 따지느라 상대의 마음을 뒤로 미루는 일',
    moneyFlow: '스스로 길을 개척해 자수성가하는 힘이 있어요. 편법보다 정직한 방식으로 차근차근 기반을 다지죠. 그 뚝심을 믿고 원칙을 지키면, 느려도 무너지지 않는 재물이 쌓입니다.',
    spendingHabit: '충동보다는 신념에 따라 지갑을 여는 편이에요. 다만 옳다고 믿는 일에는 과감해져 부담이 될 때가 있죠. 큰 지출은 하루 정도 마음을 식힌 뒤 결정해 보시면 좋습니다.',
    savingPoint: '원칙을 세우면 끝까지 지키는 사람이라, 저축 규칙을 정해 두는 게 가장 잘 맞아요. ‘매달 얼마’를 원칙으로 정해 두시면, 항숙의 곧음이 그대로 든든한 자산이 됩니다.',
    workStrength: '기준을 세우고 원칙대로 밀고 나가는 일에 강해요. 독립적으로 방향을 정하거나 조직의 중심을 잡는 자리에서 타고난 지도력이 빛납니다.',
    workCaution: '내 기준이 절대적이라 여기면 함께 일하는 사람이 지칠 수 있어요. 방향은 분명히 하되, 방법은 서로 다를 수 있음을 열어 두시면 영향력이 더 커집니다.',
    collaborationTip: '원칙을 세우는 역할은 잘 맞지만, 다른 의견에도 귀를 열어 보세요. 나와 다른 방식도 존중해 줄 때, 항숙의 리더십이 두 배로 단단해집니다.'
  },
  3: {
    symbolLine: '동방 청룡의 심장 · 해(日)의 기운을 품은 하늘의 마부, 토끼(兔)의 별입니다.',
    archetype: '방숙은 어디서나 사람과 기회를 끌어당기는 사람이에요. 존재감과 협상력이 뚜렷해 현실의 성취를 만들어 내는 힘이 있죠. 다만 주도권이 강해질수록 상대의 자율성을 함께 살펴야 해, 앞으로 볼 성향도 모두 ‘판을 이끄는 카리스마’에서 비롯됩니다.',
    attractionType: '자신감 있고 자기 삶을 주도하는 사람에게 매력을 느껴요. 함께 있으면 더 큰 무대로 나아갈 것 같은 사람 곁에서 설렘이 커집니다.',
    loveStyle: '표현이 화려하고 상대를 이끄는 매력이 있어요. 다만 사랑을 소유로 붙들려 하면 상대가 답답해질 수 있죠. 마음을 쥐기보다 곁에 머물고 싶게 만들 때, 방숙의 매력이 가장 오래갑니다.',
    deepeningMoment: '함께 무언가를 이뤄 낼 때 관계가 깊어져요. 목표를 나란히 세우고 하나씩 성취해 가는 순간, 방숙은 그 사람을 든든한 동반자로 느낍니다.',
    anxietyPoint: '성공과 인정으로 사랑을 증명하려는 마음 뒤에는, 사실 버림받을까 하는 여린 마음이 있어요. 그 약함을 살짝 내보일 때 오히려 관계가 더 깊고 단단해집니다.',
    longTermAdvice: '소유하려는 마음을 조금 내려놓고 상대를 진심으로 믿어 보세요. 통제가 아니라 신뢰로 곁을 지킬 때, 방숙의 관계는 한계 없이 넓어집니다.',
    avoidPattern: '사랑을 소유욕으로 붙들며 상대를 통제하려는 일',
    moneyFlow: '큰 흐름을 읽고 기회를 잡는 감각이 뛰어나, 재물이 마르지 않는 편이에요. 다만 과시를 위한 지출이 새는 구멍이 되기 쉽죠. 남에게 보이기 위한 돈을 조금 줄이면, 그만큼 진짜 부가 쌓입니다.',
    spendingHabit: '좋아 보이는 것, 품격 있어 보이는 것에 지갑이 쉽게 열려요. 사기 전에 ‘나를 위한 건지, 보여 주기 위한 건지’ 한 번만 물어보세요. 그 한 마디가 지출을 크게 줄여 줍니다.',
    savingPoint: '큰 목표를 세우면 강하게 밀어붙이는 사람이라, 저축도 뚜렷한 목적과 연결하면 잘돼요. ‘무엇을 위한 돈’인지 이름을 붙여 모으시면 훨씬 즐겁게 쌓입니다.',
    workStrength: '사람을 움직이고 협상하는 일에 타고났어요. 비즈니스, 조직 운영, 판을 키우는 자리에서 특히 실력이 드러납니다. 권한과 책임을 나눌수록 성과가 커져요.',
    workCaution: '주도권이 강해지면 함께 일하는 사람의 자율성을 누르기 쉬워요. 결정을 내리기 전에 상대의 생각을 먼저 물어보면, 리더십이 한결 부드럽고 단단해집니다.',
    collaborationTip: '방향을 이끄는 힘은 좋지만, 협력자에게 권한을 나눠 주세요. 함께 만든 성과라고 느끼게 할 때, 방숙의 영향력이 오래도록 확장됩니다.'
  },
  5: {
    symbolLine: '동방 청룡의 꼬리, 불(火)의 기운 · 세상을 뒤흔드는 호랑이(虎)의 별입니다.',
    archetype: '미숙은 거대한 변화를 일으키기 위해 태어난 사람이에요. 어떤 시련도 오히려 의지를 다지는 연료로 삼는 강한 생명력이 있죠. 물러서지 않는 이 뜨거움이, 앞으로 볼 연애·돈·일 성향을 모두 관통합니다.',
    attractionType: '뜨겁게 몰입할 수 있는 사람, 함께 세상에 맞설 수 있는 사람에게 강하게 끌려요. 미지근한 관계보다 서로를 뜨겁게 불태우는 사랑에 마음이 움직입니다.',
    loveStyle: '사랑에 온몸으로 뛰어들어 뜨겁게 표현해요. 그 열정이 큰 매력이지만, 감정이 격해지면 부딪힘도 커지죠. 화가 오를 때 한 박자만 쉬어 가면, 그 열정이 상처가 아니라 힘이 됩니다.',
    deepeningMoment: '함께 어려움에 맞서 이겨 낸 순간에 관계가 뜨겁게 단단해져요. 나란히 시련을 넘고 나면, 미숙은 그 사람을 전우처럼 깊이 신뢰합니다.',
    anxietyPoint: '뜨거운 만큼 감정의 파고도 커서, 순간의 격함에 후회할 말을 쏟기 쉬워요. 욱하는 마음이 올라올 때는 잠시 자리를 뜨는 것만으로도 관계를 지킬 수 있습니다.',
    longTermAdvice: '모든 걸 정면 돌파하려는 마음을 가끔 부드럽게 다독여 보세요. 이기는 것보다 함께 가는 것을 택할 때, 미숙의 뜨거운 사랑이 오래 이어집니다.',
    avoidPattern: '감정이 격해진 순간에 날 선 말을 쏟아 내는 일',
    moneyFlow: '한번 마음먹으면 강하게 밀어붙여 크게 벌어들이는 힘이 있어요. 다만 뜨거운 기세에 크게 지르다 크게 잃기도 쉽죠. 큰 결정일수록 하루만 열기를 식힌 뒤 움직이면, 그 추진력이 든든한 부가 됩니다.',
    spendingHabit: '갖고 싶은 게 생기면 기세로 질러 버리기 쉬워요. 큰 지출 앞에서는 딱 하루만 미뤄 보세요. 열이 가라앉고 나면 정말 필요한 것만 또렷하게 남습니다.',
    savingPoint: '평소엔 저축이 뒷전이 되기 쉬우니, 버는 즉시 자동으로 떼어 두는 장치가 필요해요. 손에 쥐기 전에 먼저 빠져나가게 해 두면, 미숙에게도 목돈이 붙기 시작합니다.',
    workStrength: '어려운 일, 판을 뒤집어야 하는 일에 가장 강해요. 위기 상황이나 강한 추진력이 필요한 자리에서 진가를 발휘합니다. 남들이 못 넘는 벽을 넘는 걸 즐겨 보세요.',
    workCaution: '한번 불이 붙으면 쉼 없이 달리다 몸과 마음이 함께 지치기 쉬워요. 전력으로 달린 뒤에는 반드시 회복하는 시간을 넣어, 열정을 오래 쓸 수 있게 해 주세요.',
    collaborationTip: '추진력은 강하지만 속도가 빨라 동료가 따라오기 벅찰 수 있어요. 가끔 뒤를 돌아보며 보폭을 맞춰 주면, 미숙의 열정이 팀 전체의 힘이 됩니다.'
  },
  6: {
    symbolLine: '동방 청룡의 끝자락, 물(水)의 기운 · 바람을 부르는 키(箕)와 표범(豹)의 별입니다.',
    archetype: '기숙은 바람처럼 사람과 정보를 모으고 흩는 사람이에요. 사교적이고 감각이 빨라 재물과 인연을 끌어모으는 힘이 있죠. 다만 바람의 방향이 자주 바뀌듯 마음도 변하기 쉬워, 앞으로 볼 성향도 모두 ‘모으고 흩는 기질’에서 비롯됩니다.',
    attractionType: '대화가 즐겁고 새로운 세계를 열어 주는 사람에게 끌려요. 함께 있으면 지루할 틈 없이 통하는 사람 곁에서 마음이 활짝 열립니다.',
    loveStyle: '표현이 밝고 사교적이라 연애 초반이 즐거워요. 다만 흥미가 식으면 마음도 쉽게 바람을 타죠. 설렘이 잦아든 자리에 편안함이라는 깊이를 채워 가면, 사랑이 오래 머뭅니다.',
    deepeningMoment: '속 깊은 이야기를 나누며 마음이 통한다고 느낄 때 관계가 깊어져요. 가벼운 대화 너머의 진심을 나눌 때, 기숙은 그 사람에게 오래 머물고 싶어집니다.',
    anxietyPoint: '새로운 자극에 마음이 쉽게 흔들려 스스로도 불안해질 때가 있어요. 흔들릴 때는 관계를 바꾸기보다, 지금 곁의 사람과 새로움을 함께 만들어 보세요. 마음이 한결 단단해집니다.',
    longTermAdvice: '넓게 만나는 매력만큼, 한 사람에게 깊이 머무는 연습을 더해 보세요. 익숙함 속에서 재미를 찾아낼 때, 기숙의 사랑은 바람이 아니라 뿌리가 됩니다.',
    avoidPattern: '설렘이 식자마자 새로운 인연으로 눈을 돌리는 일',
    moneyFlow: '기회와 정보를 빠르게 포착해 돈을 끌어모으는 감각이 좋아요. 다만 들어온 만큼 여기저기로 흩어지기도 쉽죠. 들어온 돈의 일부를 흩기 전에 먼저 묶어 두면, 모으는 재능이 진짜 부로 남습니다.',
    spendingHabit: '사람들과 어울리고 새것을 경험하는 데 지갑이 쉽게 열려요. 즐거운 지출은 소중하지만, 한 달 놀이 예산을 미리 정해 두시면 마음 편히 즐기면서도 돈이 새지 않아요.',
    savingPoint: '한자리에 오래 두면 근질거리니, 목적별로 나눈 여러 통장이 잘 맞아요. ‘여행’ ‘비상금’처럼 이름을 붙여 나눠 모으면, 흩어지려는 돈이 재미있게 쌓입니다.',
    workStrength: '사람과 정보를 잇고 분위기를 살리는 일에 강해요. 영업, 기획, 네트워킹, 트렌드를 다루는 자리에서 특유의 감각이 빛납니다. 사람이 모이는 곳에서 힘이 나요.',
    workCaution: '관심이 여러 곳으로 흩어져 일이 끝맺음 없이 벌어지기 쉬워요. 오늘 꼭 마칠 하나를 먼저 정해 두면, 넓은 관심이 성과로 모입니다.',
    collaborationTip: '분위기를 살리는 힘은 좋지만, 약속과 마감은 흐트러지기 쉬워요. 맡은 몫의 기한을 눈에 보이게 적어 두면, 기숙의 사교성이 팀의 신뢰로 이어집니다.'
  },
  8: {
    symbolLine: '북방 현무의 처녀별, 흙(土)의 기운 · 어둠 속에서도 길을 아는 박쥐(蝠)의 별입니다.',
    archetype: '여숙은 작은 것도 꼼꼼히 챙기는 야무진 사람이에요. 손끝이 야물고 실속을 챙기는 감각이 뛰어나죠. 다만 세심함이 지나치면 스스로를 옥죄기 쉬워, 앞으로 볼 성향도 모두 ‘섬세하고 야무진 마음’에서 비롯됩니다.',
    attractionType: '허세 없이 성실하고, 작은 배려를 아는 사람에게 마음이 열려요. 화려한 말보다 꾸준한 정성에서 진짜 사랑을 느낍니다.',
    loveStyle: '상대를 세심하게 챙기며 알뜰히 사랑해요. 그 다정함이 큰 힘이지만, 기대만큼 돌아오지 않으면 서운함이 쌓이기 쉽죠. 바라는 마음을 속에 두지 말고 살며시 말로 전해 주세요.',
    deepeningMoment: '소소한 일상을 함께 챙기며 지낼 때 관계가 깊어져요. 작은 약속을 성실히 지켜 주는 사람에게, 여숙은 마음을 온전히 내어 줍니다.',
    anxietyPoint: '섬세한 만큼 상대의 작은 변화에 마음을 졸이기 쉬워요. 혼자 여러 의미를 재기보다, 궁금한 건 가볍게 물어보세요. 확인하고 나면 마음이 훨씬 편해집니다.',
    longTermAdvice: '상대를 챙기는 만큼 자신도 돌봐 주세요. 다 맞춰 주려 애쓰기보다 가끔 기대어도 괜찮다는 걸 허락할 때, 여숙의 사랑이 한결 여유로워집니다.',
    avoidPattern: '서운함을 속으로 재며 혼자 마음의 점수를 매기는 일',
    moneyFlow: '알뜰하게 관리하고 실속을 챙기는 데 타고났어요. 새는 돈을 잘 막아 안정적인 기반을 만들죠. 그 야무진 감각을 믿되, 너무 아끼다 나를 위한 몫까지 미루지 않으면 마음도 넉넉해집니다.',
    spendingHabit: '충동구매는 드물고 꼼꼼히 따져 사는 편이에요. 다만 아끼는 데 몰두하다 정작 필요한 순간을 놓치기도 하죠. 나를 위한 작은 사치 하나쯤은 예산에 넣어 두셔도 좋습니다.',
    savingPoint: '가계부와 잘 맞는 사람이라, 흐름을 눈으로 확인하면 저축이 즐거워져요. 고정 지출을 한번 정리하고 나면, 여숙의 야무짐이 그대로 목돈으로 쌓입니다.',
    workStrength: '꼼꼼함과 손재주가 필요한 일에 강해요. 정교한 실무, 관리, 디테일이 중요한 자리에서 특히 신뢰를 받습니다. 빈틈을 메우는 눈이 큰 자산이에요.',
    workCaution: '세부에 매몰되면 큰 그림을 놓치거나 스스로를 지치게 하기 쉬워요. 완벽을 조금 내려놓고 ‘충분히 좋음’에서 멈추는 연습이 여숙을 오래 일하게 합니다.',
    collaborationTip: '꼼꼼히 챙기다 혼자 다 떠안기 쉬워요. 맡길 일은 믿고 맡기고, 필요한 도움은 편하게 청해 보세요. 그럴 때 여숙의 세심함이 팀 전체를 든든하게 합니다.'
  },
  9: {
    symbolLine: '북방 현무의 빈 하늘, 해(日)의 기운 · 어둠 속을 민첩하게 살피는 쥐(鼠)의 별입니다.',
    archetype: '허숙은 남이 보지 못하는 깊은 곳을 들여다보는 사람이에요. 사색과 직관이 풍부해 영적인 감수성이 남다르죠. 다만 마음의 기복이 커 스스로도 종잡기 어려울 때가 있어, 앞으로 볼 성향도 모두 ‘깊고 흔들리는 내면’에서 비롯됩니다.',
    attractionType: '깊은 대화가 통하고 정신적으로 이어지는 사람에게 끌려요. 가벼운 만남보다, 함께 있으면 마음속까지 이해받는 듯한 사람 곁에서 편안합니다.',
    loveStyle: '조용하지만 깊게 사랑하며, 상대의 내면을 섬세하게 살펴요. 다만 기분의 파고가 커서 상대가 이유를 몰라 당황할 수 있죠. 마음의 날씨를 짧게라도 나눠 주시면 관계가 한결 편안해집니다.',
    deepeningMoment: '보이지 않던 속마음을 서로 꺼내 놓을 때 관계가 깊어져요. 남에게 안 하던 이야기를 나눌 수 있는 사람에게, 허숙은 온 마음을 엽니다.',
    anxietyPoint: '혼자만의 생각에 오래 잠기면 없던 불안까지 커지기 쉬워요. 마음이 가라앉을 때는 머릿속에 머물기보다, 밖으로 나가 몸을 움직이면 안개가 걷힙니다.',
    longTermAdvice: '기분에 관계가 휘둘리지 않도록, 나만의 리듬을 지키는 루틴을 만들어 보세요. 내면이 안정될 때 허숙의 깊이는 상대에게 큰 위로가 됩니다.',
    avoidPattern: '혼자 생각에 잠겨 감정을 관계 밖으로 흘려보내는 일',
    moneyFlow: '흐름을 읽는 직관이 좋아 뜻밖의 기회를 잡기도 해요. 다만 기분에 따라 돈 관리가 들쭉날쭉해지기 쉽죠. 감정과 무관하게 돌아가는 자동 관리 장치를 두면, 허숙의 재물이 안정됩니다.',
    spendingHabit: '마음이 허할 때 위로 삼아 지갑을 여는 경우가 많아요. 사기 전에 ‘지금 필요한 게 물건인지 마음인지’ 물어보세요. 그 한 번의 질문이 감정 지출을 크게 줄여 줍니다.',
    savingPoint: '눈에 안 보이면 관리가 흐트러지니, 잔액이 한눈에 보이는 방식이 잘 맞아요. 자동이체로 먼저 떼어 두면, 기복과 상관없이 꾸준히 쌓입니다.',
    workStrength: '통찰과 상상력이 필요한 일에 강해요. 연구, 기획, 창작, 상담처럼 깊이 파고드는 자리에서 남다른 감각이 빛납니다. 혼자 몰입할 시간을 확보해 주세요.',
    workCaution: '컨디션과 기분에 따라 능률의 편차가 커요. 잘 되는 시간대를 파악해 중요한 일을 그때 몰아 두면, 기복이 성과를 흔들지 못합니다.',
    collaborationTip: '속을 잘 안 드러내 오해를 사기 쉬워요. 생각을 짧게라도 공유하고, 컨디션이 안 좋은 날은 미리 알려 두면, 허숙의 깊이가 팀의 신뢰로 이어집니다.'
  },
  10: {
    symbolLine: '북방 현무의 지붕별, 달(月)의 기운 · 높이 날아오르는 제비(燕)의 별입니다.',
    archetype: '위숙(危宿)은 높은 이상을 품고 남다른 길을 걷는 사람이에요. 위태로워 보여도 그 위에서 아름다움을 만들어 내는 예술적 기질이 있죠. 다만 이상과 현실의 간극에 마음이 오르내리기 쉬워, 앞으로 볼 성향도 모두 ‘높이 나는 마음’에서 비롯됩니다.',
    attractionType: '평범함에 안주하지 않고 자기만의 세계가 있는 사람에게 끌려요. 함께 더 높은 곳을 꿈꿀 수 있는 사람 곁에서 마음이 설렙니다.',
    loveStyle: '사랑에 낭만과 이상을 담아 표현해요. 그 감성이 큰 매력이지만, 현실의 상대에게 이상을 겹쳐 실망하기도 쉽죠. 눈앞의 사람을 있는 그대로 바라볼 때, 사랑이 더 따뜻해집니다.',
    deepeningMoment: '같은 꿈과 가치를 나눌 때 관계가 깊어져요. 서로의 이상을 응원하며 나란히 날아오르는 순간, 위숙은 그 사람을 진짜 동반자로 느낍니다.',
    anxietyPoint: '기대가 높은 만큼 작은 어긋남에도 마음이 크게 흔들려요. 이상과 다르다고 실망하기 전에, 상대의 마음을 먼저 물어보세요. 대개 오해는 대화 한 번에 풀립니다.',
    longTermAdvice: '이상을 사랑하되 곁의 현실도 함께 안아 주세요. 완벽한 그림보다 지금의 사람을 소중히 여길 때, 위숙의 사랑이 오래 이어집니다.',
    avoidPattern: '이상과 다르다는 이유로 눈앞의 상대에게 실망하는 일',
    moneyFlow: '남다른 안목으로 뜻밖의 기회를 잡는 힘이 있어요. 다만 큰 꿈을 좇다 무리한 모험에 흔들리기도 쉽죠. 도전과 안전을 나눠, 잃어도 괜찮은 만큼만 실험하면 재능이 부로 이어집니다.',
    spendingHabit: '아름답고 특별한 것에 마음이 쉽게 열려요. 감성을 채우는 지출은 소중하지만, ‘가지고 싶은 것’과 ‘꼭 필요한 것’을 나눠 두면 씀씀이가 편안해져요.',
    savingPoint: '뚜렷한 꿈과 연결하면 저축에 힘이 붙어요. ‘이 돈으로 이루고 싶은 것’을 그려 두고 모으면, 위숙의 이상이 현실의 자산이 됩니다.',
    workStrength: '창의와 미감이 필요한 일에 강해요. 예술, 기획, 디자인, 새로운 시도가 필요한 자리에서 특유의 감각이 빛납니다. 남다른 시선을 마음껏 펼쳐 보세요.',
    workCaution: '이상이 높아 현실의 속도와 어긋나면 지치기 쉬워요. 큰 꿈을 작은 단계로 쪼개 하나씩 이루면, 이상이 좌절이 아니라 성취로 남습니다.',
    collaborationTip: '멋진 그림을 그리는 힘은 좋지만, 현실적인 실행은 동료와 나눠 보세요. 이상을 현실로 옮겨 줄 파트너와 함께할 때, 위숙의 비전이 완성됩니다.'
  },
  11: {
    symbolLine: '북방 현무의 집별, 불(火)의 기운 · 우직하게 곳간을 채우는 돼지(猪)의 별입니다.',
    archetype: '실숙은 튼튼한 기반을 쌓아 올리는 사람이에요. 근면하고 성실해 삶의 곳간을 차곡차곡 채우는 힘이 있죠. 다만 안정을 지키려는 마음이 강해 변화를 꺼리기 쉬워, 앞으로 볼 성향도 모두 ‘터를 다지는 기질’에서 비롯됩니다.',
    attractionType: '안정감 있고 책임감이 느껴지는 사람에게 마음이 열려요. 함께 미래를 그릴 수 있는, 믿음직한 사람 곁에서 편안함을 느낍니다.',
    loveStyle: '한번 마음을 주면 성실하게 오래 지켜 주는 편이에요. 그 든든함이 큰 힘이지만, 표현이 무뚝뚝해 마음이 전해지지 않을 때가 있죠. 다정한 말을 조금만 더해 주면 사랑이 훨씬 따뜻해집니다.',
    deepeningMoment: '함께 일상의 터전을 가꿔 갈 때 관계가 깊어져요. 소소한 미래를 나란히 계획하는 순간, 실숙은 그 사람을 평생의 가족으로 느낍니다.',
    anxietyPoint: '변화나 불확실함 앞에서 마음이 크게 불안해져요. 걱정을 혼자 끌어안기보다 상대와 나누면, 든든한 편이 곁에 있음을 확인하고 안심하게 됩니다.',
    longTermAdvice: '익숙함을 지키는 만큼, 가끔은 새로운 경험도 함께 시도해 보세요. 안정 속에 작은 변화를 더할 때, 실숙의 사랑이 지루해지지 않고 오래갑니다.',
    avoidPattern: '변화가 두려워 익숙한 자리에만 머무르려는 일',
    moneyFlow: '꾸준히 모으고 지키는 데 타고나, 시간이 지날수록 든든한 곳간이 채워져요. 큰 욕심보다 착실한 축적이 강점이죠. 그 성실함을 믿고 이어 가면, 실숙의 재물은 무너지지 않습니다.',
    spendingHabit: '충동구매는 드물고 실용을 따지는 편이에요. 다만 아끼는 데 익숙해 나를 위한 소비엔 인색해지기 쉽죠. 가끔은 스스로에게 보상을 허락해도 곳간은 넉넉합니다.',
    savingPoint: '저축은 이미 잘하시니, 이제 모은 돈이 스스로 일하게 해 보세요. 안전한 자산으로 한 칸만 옮기면, 실숙의 근면이 시간과 함께 불어납니다.',
    workStrength: '꾸준함과 안정성이 필요한 일에 강해요. 운영, 관리, 기반을 다지는 자리에서 오래도록 신뢰를 받습니다. 묵묵히 쌓아 올리는 힘이 큰 자산이에요.',
    workCaution: '익숙한 방식만 고집하면 변화의 흐름에 뒤처지기 쉬워요. 큰 변화가 아니어도 새 방식을 조금씩 받아들이면, 실숙의 성실함이 더 오래 빛납니다.',
    collaborationTip: '맡은 일을 든든히 해내지만, 다른 방식에는 마음을 잘 안 열기도 해요. 새로운 제안에 한 번 귀를 기울여 보면, 실숙의 안정감이 팀에 더 큰 힘이 됩니다.'
  },
  12: {
    symbolLine: '북방 현무의 벽별, 물(水)의 기운 · 깊은 물속을 지키는 유(貐)의 별입니다.',
    archetype: '벽숙은 지식과 기록을 차곡차곡 쌓아 두는 사람이에요. 학문과 문서를 다루는 감각이 남다르고, 속을 잘 드러내지 않는 신중함이 있죠. 이 ‘안으로 쌓는 기질’이 앞으로 볼 연애·돈·일 성향을 모두 관통합니다.',
    attractionType: '지적이고 속이 깊은 사람에게 마음이 끌려요. 말이 잘 통하고 배울 점이 있는 사람 곁에서 존경과 애정이 함께 자랍니다.',
    loveStyle: '조용하고 진중하게, 속으로 깊이 사랑하는 편이에요. 다만 마음을 잘 드러내지 않아 상대가 답답해할 수 있죠. 속에 담아 둔 마음을 조금씩 꺼내 보이면 관계가 한결 가까워집니다.',
    deepeningMoment: '생각과 가치를 깊이 나눌 때 관계가 깊어져요. 서로의 세계를 이해받는다고 느끼는 순간, 벽숙은 굳게 닫아 둔 마음의 문을 엽니다.',
    anxietyPoint: '속마음을 안으로만 담아 두다 혼자 오해를 키우기 쉬워요. 담아 두기 전에 짧게라도 말로 꺼내 보세요. 표현하고 나면 관계가 훨씬 투명해집니다.',
    longTermAdvice: '신중함은 지키되, 마음의 문을 조금 더 자주 열어 보세요. 감정을 나눌수록 벽숙의 깊이는 벽이 아니라 든든한 울타리가 됩니다.',
    avoidPattern: '속마음을 감춘 채 혼자 결론을 정리해 버리는 일',
    moneyFlow: '정보를 모으고 분석해 신중하게 굴리는 감각이 좋아요. 충동보다 계획으로 움직여 큰 실수가 적죠. 공부한 만큼 확신이 서면 움직이는 그 방식이, 벽숙에게 안정적인 부를 만들어 줍니다.',
    spendingHabit: '따져 보고 사는 편이라 낭비는 적어요. 다만 책·배움처럼 쌓아 두는 것엔 지갑이 쉽게 열리죠. 정말 활용할 것인지 한 번만 생각하면, 지식 지출도 알차게 남습니다.',
    savingPoint: '계획을 세우면 잘 지키는 사람이라, 저축 로드맵을 문서로 정리하면 잘 맞아요. 목표와 단계를 적어 두면, 벽숙의 치밀함이 그대로 자산이 됩니다.',
    workStrength: '지식과 자료를 다루는 일에 강해요. 연구, 기록, 분석, 전문 지식이 필요한 자리에서 깊이가 빛납니다. 파고들 수 있는 주제를 만나면 진가를 발휘해요.',
    workCaution: '혼자 파고들다 소통이 뜸해지면 오해를 사기 쉬워요. 진행 상황을 중간중간 공유하면, 벽숙의 전문성이 더 크게 인정받습니다.',
    collaborationTip: '아는 것을 속에만 두기보다 팀과 나눠 보세요. 지식을 열어 함께 쓸 때, 벽숙은 없어서는 안 될 든든한 기둥이 됩니다.'
  },
  13: {
    symbolLine: '서방 백호의 첫별, 나무(木)의 기운 · 무리를 이끄는 늑대(狼)의 별입니다.',
    archetype: '규숙은 지성과 개혁의 기운을 품은 사람이에요. 배움을 즐기고 낡은 것을 새롭게 바꾸려는 의지가 강하죠. 독립적이면서도 무리를 이끄는 늑대처럼, 이 ‘앞서 나가는 지성’이 앞으로 볼 성향을 모두 관통합니다.',
    attractionType: '생각이 깊고 함께 성장할 수 있는 사람에게 끌려요. 지적인 자극을 주고받을 수 있는 사람 곁에서 마음이 활짝 열립니다.',
    loveStyle: '솔직하고 주도적으로 사랑을 이끄는 편이에요. 다만 옳은 방향을 제시하려다 상대를 가르치는 느낌을 줄 수 있죠. 이끌기보다 나란히 걸을 때, 규숙의 사랑이 더 편안해집니다.',
    deepeningMoment: '함께 배우고 성장할 때 관계가 깊어져요. 서로를 더 나은 사람으로 이끌어 주는 순간, 규숙은 그 사람을 진짜 짝으로 느낍니다.',
    anxietyPoint: '독립심이 강해 힘들 때 오히려 혼자 감당하려 해요. 무리에서 떨어져 홀로 버티기보다, 곁의 사람에게 기대어 보세요. 나눌 때 관계가 더 단단해집니다.',
    longTermAdvice: '바꾸고 이끌려는 마음을, 있는 그대로 받아 주는 다정함과 섞어 보세요. 상대를 고치려 하지 않을 때, 규숙의 사랑이 오래 이어집니다.',
    avoidPattern: '옳은 방향을 앞세워 상대를 가르치려 드는 일',
    moneyFlow: '새로운 흐름을 빠르게 읽고 앞서 움직이는 감각이 좋아요. 다만 개혁적인 시도에 크게 걸다 흔들리기도 쉽죠. 앞서가되 안전한 축을 함께 두면, 규숙의 안목이 든든한 부가 됩니다.',
    spendingHabit: '배움과 자기계발엔 지갑이 잘 열려요. 성장을 위한 투자는 소중하지만, 다 활용할 수 있는지 살펴보면 더 알차게 쓰입니다.',
    savingPoint: '목표를 세우면 앞장서 밀고 나가니, 저축도 도전 과제처럼 만들면 잘돼요. ‘몇 개월 안에 얼마’ 같은 목표를 세우면, 규숙의 추진력이 자산으로 쌓입니다.',
    workStrength: '새로운 판을 짜고 개선하는 일에 강해요. 기획, 교육, 개혁이 필요한 자리에서 지성과 리더십이 빛납니다. 낡은 것을 바꾸는 자리를 찾아보세요.',
    workCaution: '앞서 나가다 팀의 속도를 앞질러 홀로 지치기 쉬워요. 방향을 나누고 함께 보폭을 맞추면, 규숙의 추진력이 모두의 힘이 됩니다.',
    collaborationTip: '이끄는 힘은 좋지만, 동료의 방식도 존중해 보세요. 다른 생각을 품을 여백을 둘 때, 규숙의 리더십이 더 넓게 인정받습니다.'
  },
  14: {
    symbolLine: '서방 백호의 별, 쇠(金)의 기운 · 무리를 불러 모으는 충직한 개(狗)의 별입니다.',
    archetype: '루숙은 사람을 모으고 이어 주는 성실한 사람이에요. 부지런하고 충직해 주변의 신뢰를 두텁게 쌓죠. 다만 남을 챙기느라 스스로를 뒤로 미루기 쉬워, 앞으로 볼 성향도 모두 ‘모으고 챙기는 마음’에서 비롯됩니다.',
    attractionType: '진실하고 성실한 사람에게 마음이 열려요. 말보다 행동으로 꾸준함을 보여 주는 사람 곁에서 깊은 신뢰를 느낍니다.',
    loveStyle: '헌신적이고 부지런하게 상대를 챙기는 편이에요. 그 정성이 큰 사랑이지만, 다 맞춰 주다 지치기도 쉽죠. 받는 것도 사랑의 일부임을 기억하고, 가끔은 기대어 보세요.',
    deepeningMoment: '함께 사람들과 어울리며 신뢰를 쌓아 갈 때 관계가 깊어져요. 곁을 든든히 지켜 주는 사람에게, 루숙은 온 마음으로 충실합니다.',
    anxietyPoint: '상대에게 소홀해질까 늘 마음을 졸이기 쉬워요. 다 챙기지 못해도 괜찮다고, 자신에게 먼저 말해 주세요. 마음의 짐을 덜면 사랑이 한결 가벼워집니다.',
    longTermAdvice: '주는 사랑에 익숙한 만큼, 바라는 것도 솔직히 표현해 보세요. 나를 돌보는 마음을 더할 때, 루숙의 헌신이 오래 지치지 않습니다.',
    avoidPattern: '혼자 다 챙기려다 자기 마음을 뒤로 미루는 일',
    moneyFlow: '성실하게 벌고 꾸준히 모으는 힘이 있어요. 다만 사람 좋아 남에게 베풀다 정작 내 몫이 새기 쉽죠. 나눔은 예산 안에서 하고, 내 저축을 먼저 챙기면 마음도 지갑도 든든해집니다.',
    spendingHabit: '자신보다 남을 위한 지출이 많은 편이에요. 베푸는 마음은 소중하지만, 관계 지출에도 한도를 정해 두면 부담 없이 오래 나눌 수 있습니다.',
    savingPoint: '매달 자동으로 떼어 두는 방식이 잘 맞아요. 남을 챙기기 전에 나를 위한 몫을 먼저 떼면, 루숙의 성실함이 그대로 자산으로 남습니다.',
    workStrength: '사람을 모으고 조율하며 성실히 완수하는 일에 강해요. 조직 관리, 커뮤니티, 팀을 잇는 자리에서 신뢰를 받습니다. 부지런함이 큰 무기예요.',
    workCaution: '부탁을 거절하지 못해 일이 과하게 쌓이기 쉬워요. 감당할 수 있는 선을 정하고 정중히 거절하는 연습이, 루숙을 지치지 않게 합니다.',
    collaborationTip: '궂은일을 도맡다 공을 놓치기 쉬워요. 해낸 몫을 자연스럽게 드러내고 도움도 청하면, 루숙의 성실함이 정당하게 인정받습니다.'
  },
  15: {
    symbolLine: '서방 백호의 곳간별, 흙(土)의 기운 · 풍요를 부르는 꿩(雉)의 별입니다.',
    archetype: '위숙(胃宿)은 현실 감각이 뛰어나 재물을 담아 두는 곳간 같은 사람이에요. 부지런하고 실속 있어 삶을 넉넉하게 채우는 힘이 있죠. 다만 채우는 데 몰두하다 마음을 놓치기 쉬워, 앞으로 볼 성향도 모두 ‘풍요를 담는 기질’에서 비롯됩니다.',
    attractionType: '든든하고 현실감 있는 사람에게 마음이 열려요. 함께 안정된 삶을 꾸릴 수 있는, 믿음직한 사람 곁에서 편안함을 느낍니다.',
    loveStyle: '넉넉하게 베풀고 상대를 실속 있게 챙기는 편이에요. 그 든든함이 큰 매력이지만, 물질로 마음을 대신하려 할 때도 있죠. 다정한 말과 시간도 함께 건네면 사랑이 더 깊어집니다.',
    deepeningMoment: '함께 풍요로운 일상을 가꿔 갈 때 관계가 깊어져요. 맛있는 것을 나누고 안정을 함께 쌓는 순간, 위숙은 그 사람을 진짜 내 사람으로 느낍니다.',
    anxietyPoint: '가진 것을 잃을까 하는 불안이 관계에도 스며들기 쉬워요. 물질의 안정만큼 마음의 안정도 챙겨 보세요. 곁의 사람을 믿을 때 그 불안이 잦아듭니다.',
    longTermAdvice: '베푸는 마음을 물질에만 담지 말고, 함께하는 시간에도 담아 보세요. 마음을 나누는 만큼, 위숙의 넉넉함이 더 따뜻하게 전해집니다.',
    avoidPattern: '마음의 표현을 물질로만 대신하려는 일',
    moneyFlow: '현실 감각과 축적의 재능이 뛰어나 재물이 잘 모여요. 벌고 담아 두는 힘이 강점이죠. 그 감각을 믿되, 쌓는 즐거움만큼 쓰는 기쁨도 누리면 삶이 한결 풍요로워집니다.',
    spendingHabit: '먹고 누리는 것엔 넉넉히 쓰지만, 실속 없는 지출은 잘 안 해요. 지금의 균형은 좋으니, 가끔 미래를 위한 투자에도 한 칸 나눠 두면 더 든든합니다.',
    savingPoint: '모으는 데 타고났으니, 이제 목적을 나눠 관리하면 좋아요. ‘생활·비상·투자’로 곳간을 나눠 두면, 위숙의 풍요가 더 단단해집니다.',
    workStrength: '현실적인 성과와 자원 관리가 필요한 일에 강해요. 재무, 운영, 실무를 다지는 자리에서 안정적으로 결과를 냅니다. 실속을 챙기는 눈이 큰 자산이에요.',
    workCaution: '눈앞의 안정에 머물면 더 큰 기회를 놓치기 쉬워요. 익숙한 곳간을 지키면서도, 가끔 새로운 시도에 한 발 내밀면 성장의 폭이 넓어집니다.',
    collaborationTip: '실속을 챙기는 힘은 좋지만, 손익만 따지면 사람을 잃을 수 있어요. 함께의 가치를 먼저 헤아리면, 위숙의 현실 감각이 팀의 든든한 버팀목이 됩니다.'
  },
  16: {
    symbolLine: '서방 백호의 별무리, 해(日)의 기운 · 어둠을 깨우는 닭(鷄)의 별입니다.',
    archetype: '묘숙은 총명하고 예리한 눈을 지닌 사람이에요. 작은 어긋남도 놓치지 않는 섬세함과 판단력이 강점이죠. 다만 그 날카로움을 자신에게 겨누면 스스로 힘들어지기 쉬워, 앞으로 볼 성향도 모두 ‘또렷하게 보는 눈’에서 비롯됩니다.',
    attractionType: '똑똑하고 감각이 있는 사람에게 끌려요. 대화가 예리하게 통하고 서로의 안목을 알아봐 주는 사람 곁에서 마음이 열립니다.',
    loveStyle: '상대를 섬세하게 살피며 세련되게 사랑해요. 다만 눈이 밝은 만큼 상대의 흠이 잘 보여 지적이 늘기 쉽죠. 좋은 점을 먼저 말해 주는 습관이 관계를 훨씬 부드럽게 합니다.',
    deepeningMoment: '서로의 안목과 취향을 알아봐 줄 때 관계가 깊어져요. 사소한 센스를 알아차려 주는 사람에게, 묘숙은 마음을 활짝 엽니다.',
    anxietyPoint: '완벽을 바라는 마음에 상대의 작은 실수도 크게 느껴지기 쉬워요. 지적하기 전에 한 박자 쉬며 ‘이게 정말 중요한가’ 물어보세요. 대개는 넘어가도 좋은 일입니다.',
    longTermAdvice: '날카로운 눈을 상대의 좋은 점을 찾는 데 써 보세요. 흠보다 매력을 먼저 볼 때, 묘숙의 섬세함이 사랑을 오래 지켜 줍니다.',
    avoidPattern: '상대의 작은 흠을 짚어 내며 자꾸 지적하는 일',
    moneyFlow: '분석력과 판단이 좋아 돈을 꼼꼼하게 관리해요. 감정보다 계산으로 움직여 큰 실수가 적죠. 그 예리함을 믿되, 너무 재다 좋은 기회를 놓치지 않도록 결단의 순간도 잊지 마세요.',
    spendingHabit: '따져 보고 사는 편이지만, 안목이 높아 좋은 것에는 지갑이 열려요. 품질을 보는 눈은 강점이니, 한 달 예산 안에서라면 마음껏 골라도 지갑이 흔들리지 않아요.',
    savingPoint: '숫자를 관리하는 감각이 좋으니, 지출을 항목별로 나눠 보면 저축이 즐거워져요. 흐름이 한눈에 보이면, 묘숙의 분석력이 그대로 자산으로 쌓입니다.',
    workStrength: '정확함과 분석이 필요한 일에 강해요. 검수, 기획, 편집, 품질 관리처럼 디테일이 중요한 자리에서 신뢰를 받습니다. 예리한 눈이 큰 무기예요.',
    workCaution: '완벽을 좇다 마감이 늦거나 스스로를 몰아세우기 쉬워요. ‘충분히 좋음’에서 멈추는 연습이, 묘숙을 지치지 않게 합니다.',
    collaborationTip: '지적이 잦으면 동료가 위축될 수 있어요. 개선점을 말하기 전에 잘한 점을 먼저 짚어 주면, 묘숙의 예리함이 팀을 성장시킵니다.'
  },
  17: {
    symbolLine: '서방 백호의 그물별, 달(月)의 기운 · 끈질기게 거두는 까마귀(烏)의 별입니다.',
    archetype: '필숙은 목표한 것을 그물로 거두듯 끝까지 손에 넣는 사람이에요. 실용적이고 끈기가 있어 원하는 결실을 반드시 챙기죠. 다만 붙들려는 마음이 강해 놓아야 할 때를 놓치기 쉬워, 앞으로 볼 성향도 모두 ‘거두어들이는 기질’에서 비롯됩니다.',
    attractionType: '든든하고 현실적인 사람에게 마음이 열려요. 함께 안정된 결실을 만들어 갈 수 있는 사람 곁에서 편안함을 느낍니다.',
    loveStyle: '한번 마음먹으면 끈기 있게 곁을 지키며 사랑해요. 그 우직함이 큰 힘이지만, 붙들려는 마음이 집착으로 비칠 수 있죠. 손에 쥐기보다 곁에 두는 여유가 사랑을 편안하게 합니다.',
    deepeningMoment: '함께 목표를 이루고 결실을 나눌 때 관계가 깊어져요. 곁을 오래 지켜 준 사람에게, 필숙은 흔들림 없는 신뢰를 줍니다.',
    anxietyPoint: '잃을까 하는 마음에 상대를 꽉 붙들기 쉬워요. 불안할수록 조이기보다 믿어 주세요. 여백을 줄 때 오히려 관계가 더 가까워집니다.',
    longTermAdvice: '거두는 힘만큼, 놓아 주는 여유도 길러 보세요. 붙들지 않아도 곁에 머물 거라 믿을 때, 필숙의 사랑이 오래 이어집니다.',
    avoidPattern: '잃을까 두려워 상대를 지나치게 붙드는 일',
    moneyFlow: '기회를 놓치지 않고 실속을 거두는 감각이 뛰어나요. 끈질기게 모아 든든한 기반을 만들죠. 그 힘을 믿되, 쥐기만 하지 말고 흐르게도 하면 재물이 더 건강하게 커집니다.',
    spendingHabit: '아끼고 모으는 데 강해 낭비는 적어요. 다만 아까운 마음에 필요한 지출까지 미루기도 하죠. 나를 위한 소비는 인색함이 아니라 투자임을 기억하시면 좋습니다.',
    savingPoint: '모으는 재능은 충분하니, 이제 모은 돈을 굴려 보세요. 안전한 자산으로 한 칸 옮기면, 필숙의 끈기가 시간과 함께 불어납니다.',
    workStrength: '끈기와 실행력이 필요한 일에 강해요. 영업, 수주, 성과를 거두는 자리에서 끝까지 결실을 만들어 냅니다. 포기하지 않는 힘이 큰 자산이에요.',
    workCaution: '한번 문 것을 놓지 못해 안 되는 일까지 붙들기 쉬워요. 물러설 때를 아는 것도 실력이니, 손절의 기준을 미리 정해 두면 좋습니다.',
    collaborationTip: '결과를 챙기는 힘은 좋지만, 성과에만 집중하면 사람을 놓칠 수 있어요. 과정을 함께 나누면, 필숙의 끈기가 팀의 든든한 추진력이 됩니다.'
  },
  18: {
    symbolLine: '서방 백호의 부리별, 불(火)의 기운 · 재치 넘치는 원숭이(猴)의 별입니다.',
    archetype: '자숙은 말과 재치로 세상과 소통하는 사람이에요. 지식을 전하고 사람을 웃기는 감각이 뛰어나죠. 다만 말이 앞서 마음보다 빠를 때가 있어, 앞으로 볼 성향도 모두 ‘말과 재치의 기질’에서 비롯됩니다.',
    attractionType: '말이 잘 통하고 지적인 대화가 즐거운 사람에게 끌려요. 함께 이야기하다 시간 가는 줄 모르는 사람 곁에서 마음이 열립니다.',
    loveStyle: '대화로 사랑을 키우고 재치로 분위기를 밝혀요. 그 유쾌함이 큰 매력이지만, 말이 가벼워 보이면 진심이 흐려질 수 있죠. 가끔은 농담을 접고 진지한 마음을 전해 보세요.',
    deepeningMoment: '깊은 대화로 마음이 통할 때 관계가 깊어져요. 생각을 주고받으며 서로를 이해하는 순간, 자숙은 그 사람에게 진심을 엽니다.',
    anxietyPoint: '말로는 술술 풀어도 속마음은 잘 못 꺼내기 쉬워요. 재치 뒤에 감정을 숨기지 말고, 진짜 마음을 짧게라도 전해 보세요. 그럴 때 관계가 더 단단해집니다.',
    longTermAdvice: '말의 재미만큼, 말을 지키는 무게도 더해 보세요. 가벼운 약속도 꾸준히 지킬 때, 자숙의 매력이 신뢰로 깊어집니다.',
    avoidPattern: '진심을 농담으로 덮어 마음을 흐리게 하는 일',
    moneyFlow: '정보가 빠르고 사람을 잇는 감각이 좋아 기회를 잘 잡아요. 다만 관심이 여기저기 흩어져 돈도 새기 쉽죠. 들어온 돈의 일부를 먼저 묶어 두면, 자숙의 재치가 실속으로 남습니다.',
    spendingHabit: '사람들과 어울리고 새로운 걸 경험하는 데 지갑이 쉽게 열려요. 즐거운 지출은 소중하니, 놀이 예산을 정해 두고 그 안에서 마음껏 누리면 씀씀이가 가벼워져요.',
    savingPoint: '한자리에 두면 지루해하니, 목적별로 나눈 통장이 잘 맞아요. 재미있는 이름을 붙여 나눠 모으면, 흩어지려는 돈이 즐겁게 쌓입니다.',
    workStrength: '말과 소통, 지식 전달이 필요한 일에 강해요. 교육, 방송, 마케팅, 상담처럼 말이 무기가 되는 자리에서 빛납니다. 사람을 설득하는 힘이 큰 자산이에요.',
    workCaution: '관심이 여러 곳으로 튀어 마무리가 흐려지기 쉬워요. 오늘 끝낼 하나를 정해 두면, 넓은 재능이 성과로 모입니다.',
    collaborationTip: '분위기를 살리는 힘은 좋지만, 말이 앞서면 신뢰가 얕아질 수 있어요. 한 약속이라도 끝까지 지키면, 자숙의 재치가 팀의 큰 힘이 됩니다.'
  },
  19: {
    symbolLine: '서방 백호의 세 별, 물(水)의 기운 · 거침없는 유인원(猿)의 별입니다.',
    archetype: '삼숙은 생각보다 몸이 먼저 움직이는 행동파예요. 경쟁을 두려워하지 않고 독립적으로 길을 개척하는 힘이 있죠. 다만 앞만 보고 달리다 주변을 놓치기 쉬워, 앞으로 볼 성향도 모두 ‘거침없는 실행력’에서 비롯됩니다.',
    attractionType: '함께 부딪히며 도전할 수 있는, 활력 있는 사람에게 끌려요. 미지근한 관계보다 서로를 자극하는 역동적인 사랑에 마음이 움직입니다.',
    loveStyle: '표현이 직진이고 행동으로 사랑을 보여 줘요. 그 시원함이 매력이지만, 속도가 빨라 상대가 벅찰 수 있죠. 상대의 보폭에 맞춰 주면 그 열정이 더 오래 통합니다.',
    deepeningMoment: '함께 도전하고 부딪혀 이겨 낼 때 관계가 깊어져요. 나란히 무언가를 해낸 순간, 삼숙은 그 사람을 든든한 파트너로 느낍니다.',
    anxietyPoint: '급한 마음에 감정을 앞세워 말이 거칠어지기 쉬워요. 욱하는 순간 잠시 멈추면, 관계를 지키는 여유가 생깁니다.',
    longTermAdvice: '이기고 앞서가려는 마음을, 함께 가는 마음과 섞어 보세요. 속도를 늦춰 곁을 돌아볼 때, 삼숙의 사랑이 오래 이어집니다.',
    avoidPattern: '급한 마음에 말과 행동을 먼저 내지르는 일',
    moneyFlow: '기회를 보면 과감히 뛰어들어 크게 버는 힘이 있어요. 다만 속도가 빨라 검토 없이 지르다 잃기도 쉽죠. 큰 결정은 하루만 늦춰 확인하면, 그 추진력이 든든한 부가 됩니다.',
    spendingHabit: '갖고 싶으면 바로 사 버리는 편이에요. 큰 지출 앞에서 하루만 미뤄 보세요. 열이 식고 나면 정말 필요한 것만 또렷하게 남습니다.',
    savingPoint: '평소엔 저축이 뒷전이 되기 쉬우니, 버는 즉시 자동으로 빠져나가게 해 두세요. 손에 쥐기 전에 떼면, 삼숙에게도 목돈이 붙습니다.',
    workStrength: '추진력과 실행이 필요한 일에 강해요. 영업, 현장, 경쟁이 치열한 자리에서 거침없이 결과를 냅니다. 먼저 부딪히는 힘이 큰 무기예요.',
    workCaution: '앞만 보고 달리다 몸도 관계도 지치기 쉬워요. 전력으로 달린 뒤엔 회복하는 시간을 넣어, 에너지를 오래 쓰게 해 주세요.',
    collaborationTip: '속도는 빠르지만 동료가 따라오기 벅찰 수 있어요. 가끔 보폭을 맞추고 과정을 나누면, 삼숙의 추진력이 팀의 힘이 됩니다.'
  },
  20: {
    symbolLine: '남방 주작의 우물별, 나무(木)의 기운 · 곧은 들개 안(犴)의 별입니다.',
    archetype: '정숙은 우물처럼 깊이 길어 올려 사람들과 나누는 사람이에요. 배움을 즐기고 정의감이 뚜렷해 지식을 베푸는 힘이 있죠. 다만 옳음을 앞세우다 뻣뻣해지기 쉬워, 앞으로 볼 성향도 모두 ‘길어 올려 나누는 기질’에서 비롯됩니다.',
    attractionType: '생각이 깊고 함께 배울 수 있는 사람에게 끌려요. 서로의 세계를 넓혀 주는 대화가 통하는 사람 곁에서 마음이 열립니다.',
    loveStyle: '진솔하고 헌신적으로, 아는 것과 마음을 아낌없이 나눠 사랑해요. 다만 옳고 그름을 따지다 상대를 가르치게 될 때가 있죠. 판단을 잠시 접고 마음을 먼저 들어 주면 관계가 부드러워집니다.',
    deepeningMoment: '함께 배우고 서로를 성장시킬 때 관계가 깊어져요. 지식과 마음을 나누며 넓어지는 순간, 정숙은 그 사람을 진짜 벗으로 느낍니다.',
    anxietyPoint: '옳다는 확신이 강해 다름을 틀림으로 여기기 쉬워요. 다르다고 밀어내기 전에, 그 사람의 이유를 물어보세요. 이해가 넓어지면 관계도 편해집니다.',
    longTermAdvice: '나누는 마음을 지키되, 상대를 있는 그대로 받아 주는 넉넉함을 더해 보세요. 가르치기보다 함께 배울 때, 정숙의 사랑이 오래갑니다.',
    avoidPattern: '옳음을 앞세워 다른 생각을 틀렸다 여기는 일',
    moneyFlow: '지식과 정보로 길을 찾아 착실히 벌어들이는 힘이 있어요. 충동보다 배움에 근거해 움직여 실수가 적죠. 아는 만큼 신중히 움직이는 그 방식이, 정숙에게 안정적인 부를 만들어 줍니다.',
    spendingHabit: '배움과 사람을 위한 지출엔 지갑이 잘 열려요. 나누는 마음은 소중하니, 예산 안에서라면 부담 없이 베풀며 흐름을 지킬 수 있습니다.',
    savingPoint: '계획을 세우면 잘 지키는 사람이라, 저축 규칙을 정해 두면 잘 맞아요. 목표와 단계를 적어 두면, 정숙의 성실함이 그대로 자산이 됩니다.',
    workStrength: '지식을 다루고 나누는 일에 강해요. 교육, 연구, 상담, 공공의 가치를 다루는 자리에서 신뢰를 받습니다. 배우고 전하는 힘이 큰 자산이에요.',
    workCaution: '원칙이 앞서면 융통성이 부족해 보일 수 있어요. 방향은 지키되 방법은 유연하게 열어 두면, 정숙의 신념이 더 넓게 통합니다.',
    collaborationTip: '아는 것을 나누는 힘은 좋지만, 다른 방식도 존중해 보세요. 함께 배우는 태도를 더할 때, 정숙은 팀의 든든한 스승이자 벗이 됩니다.'
  },
  21: {
    symbolLine: '남방 주작의 혼불별, 쇠(金)의 기운 · 온화한 양(羊)의 별입니다.',
    archetype: '귀숙은 보이지 않는 것을 느끼는 영적인 감수성이 깊은 사람이에요. 직관이 예민하고 사람을 보살피는 온화함이 있죠. 다만 남의 감정까지 떠안아 지치기 쉬워, 앞으로 볼 성향도 모두 ‘깊이 느끼고 보살피는 마음’에서 비롯됩니다.',
    attractionType: '따뜻하고 마음이 통하는, 정서적으로 안전한 사람에게 끌려요. 함께 있으면 마음이 편안해지는 사람 곁에서 사랑이 자랍니다.',
    loveStyle: '섬세하게 상대의 마음을 보살피며 헌신적으로 사랑해요. 그 다정함이 큰 힘이지만, 상대의 기분에 지나치게 물들기 쉽죠. 내 감정과 상대의 감정 사이에 선을 두면 사랑이 오래갑니다.',
    deepeningMoment: '서로의 여린 마음을 보듬어 줄 때 관계가 깊어져요. 안전하다고 느끼게 해 주는 사람에게, 귀숙은 온 마음을 내어 줍니다.',
    anxietyPoint: '상대의 작은 기분 변화에도 마음이 크게 흔들려요. 그 감정이 정말 내 것인지 한 번 짚어 보세요. 남의 감정과 나를 나누면 마음이 한결 가벼워집니다.',
    longTermAdvice: '보살피는 마음만큼 자신도 돌봐 주세요. 다 받아 주기보다 나를 지키는 선을 둘 때, 귀숙의 다정함이 지치지 않고 오래 이어집니다.',
    avoidPattern: '상대의 감정을 다 떠안아 내 마음까지 소진하는 일',
    moneyFlow: '직감으로 흐름을 느끼는 감각이 있어요. 다만 정에 이끌려 남의 부탁에 지갑을 열다 새기 쉽죠. 마음은 마음대로, 돈은 원칙대로 나누면 귀숙의 재물이 안정됩니다.',
    spendingHabit: '남을 위한 지출과 마음을 달래는 소비가 많은 편이에요. 베푸는 마음은 소중하니, 관계·위로 지출에 한도를 정해 두면 부담 없이 나눌 수 있습니다.',
    savingPoint: '감정과 무관하게 돌아가는 자동이체가 잘 맞아요. 먼저 떼어 두고 나머지로 생활하면, 마음의 기복과 상관없이 꾸준히 쌓입니다.',
    workStrength: '사람의 마음을 헤아리는 일에 강해요. 상담, 돌봄, 치유, 예술처럼 정서를 다루는 자리에서 특유의 따뜻함이 빛납니다. 공감의 힘이 큰 자산이에요.',
    workCaution: '감정 노동에 쉽게 소진되니, 나를 비우는 회복 시간이 꼭 필요해요. 마음을 재충전하는 루틴을 두면, 귀숙의 공감이 오래 유지됩니다.',
    collaborationTip: '남을 배려하다 정작 내 의견을 삼키기 쉬워요. 필요한 말은 부드럽게라도 꺼내 보세요. 그럴 때 귀숙의 다정함이 팀의 균형을 지켜 줍니다.'
  },
  22: {
    symbolLine: '남방 주작의 버들별, 흙(土)의 기운 · 여린 노루(獐)의 별입니다.',
    archetype: '류숙은 버들처럼 부드럽고 감성이 풍부한 사람이에요. 분위기를 살리고 사람을 편안하게 하는 매력이 있죠. 다만 마음이 여려 감정의 결에 쉽게 흔들려, 앞으로 볼 성향도 모두 ‘부드럽고 예민한 감성’에서 비롯됩니다.',
    attractionType: '분위기가 다정하고 정서적으로 통하는 사람에게 끌려요. 함께 있으면 마음이 몽글해지는 사람 곁에서 사랑이 피어납니다.',
    loveStyle: '감성적으로 깊이 사랑하며 분위기를 소중히 여겨요. 그 다정함이 매력이지만, 기분에 따라 마음이 오르내리기 쉽죠. 감정의 날씨를 상대에게 살짝 알려 주면 오해가 줄어듭니다.',
    deepeningMoment: '감성을 함께 나누고 분위기를 공유할 때 관계가 깊어져요. 마음의 결을 알아주는 사람에게, 류숙은 부드럽게 마음을 엽니다.',
    anxietyPoint: '작은 말투 하나에도 마음이 크게 출렁이기 쉬워요. 상처받았다 단정하기 전에, 상대의 진짜 뜻을 물어보세요. 확인하고 나면 마음이 훨씬 편해집니다.',
    longTermAdvice: '흔들리는 감정에 관계가 휘둘리지 않도록, 마음을 다독이는 나만의 방법을 만들어 보세요. 내면이 편안할 때 류숙의 다정함이 상대에게 위로가 됩니다.',
    avoidPattern: '기분의 파도에 휩쓸려 마음을 크게 출렁이는 일',
    moneyFlow: '분위기와 기분에 따라 씀씀이가 오르내리기 쉬워요. 기분 좋을 때 크게 쓰고 우울할 때 위로 삼아 쓰기도 하죠. 감정과 분리된 자동 관리를 두면, 류숙의 재물이 안정됩니다.',
    spendingHabit: '예쁘고 분위기 있는 것에 마음이 쉽게 열려요. 감성을 채우는 소비는 소중하니, 한 달 예산을 정해 두면 마음 편히 누리면서도 지갑이 편안해져요.',
    savingPoint: '눈에 보이면 관리가 잘되니, 잔액이 한눈에 보이는 방식이 좋아요. 자동이체로 먼저 떼어 두면, 기분과 상관없이 꾸준히 쌓입니다.',
    workStrength: '감성과 분위기를 다루는 일에 강해요. 디자인, 서비스, 콘텐츠처럼 정서를 어루만지는 자리에서 특유의 감각이 빛납니다. 사람을 편안하게 하는 힘이 자산이에요.',
    workCaution: '컨디션과 기분에 따라 능률의 편차가 커요. 마음이 좋은 시간대에 중요한 일을 몰아 두면, 기복이 성과를 흔들지 못합니다.',
    collaborationTip: '분위기를 살리는 힘은 좋지만, 감정이 드러나면 팀이 눈치를 볼 수 있어요. 마음 상태를 담담히 나누면, 류숙의 다정함이 팀을 부드럽게 합니다.'
  },
  23: {
    symbolLine: '남방 주작의 별, 해(日)의 기운 · 거침없이 달리는 말(馬)의 별입니다.',
    archetype: '성숙은 무대 위의 별처럼 빛나는 사람이에요. 표현력이 화려하고 존재감이 뚜렷해 사람들의 시선을 끄는 힘이 있죠. 다만 인정받고 싶은 마음이 커 시선에 흔들리기 쉬워, 앞으로 볼 성향도 모두 ‘빛나고 싶은 마음’에서 비롯됩니다.',
    attractionType: '나를 알아봐 주고 빛나게 해 주는 사람에게 끌려요. 함께 있으면 더 반짝이는 것 같은 사람 곁에서 마음이 설렙니다.',
    loveStyle: '표현이 화려하고 사랑을 밝게 드러내요. 그 매력이 사람을 끌지만, 시선을 즐기다 상대를 외롭게 할 수 있죠. 무대 밖에서도 상대에게 집중해 주면 사랑이 깊어집니다.',
    deepeningMoment: '무대 위가 아닌 민낯의 나를 보여 줄 때 관계가 깊어져요. 꾸미지 않은 모습을 받아 주는 사람에게, 성숙은 진짜 마음을 엽니다.',
    anxietyPoint: '인정받지 못한다고 느끼면 사랑도 흔들리기 쉬워요. 상대의 표현이 화려하지 않아도 마음이 없는 건 아니에요. 애정의 방식이 다를 뿐임을 기억해 주세요.',
    longTermAdvice: '밖의 박수만큼, 곁의 한 사람의 마음을 소중히 여겨 보세요. 무대를 내려와 함께 쉴 수 있을 때, 성숙의 사랑이 오래 빛납니다.',
    avoidPattern: '바깥의 시선을 좇느라 곁의 사람을 뒤로 미루는 일',
    moneyFlow: '자신을 빛내는 재능으로 돈을 끌어당기는 힘이 있어요. 다만 화려함을 위한 지출이 새는 구멍이 되기 쉽죠. 보여 주기 위한 돈을 조금 줄이면, 그만큼 진짜 부가 쌓입니다.',
    spendingHabit: '멋지고 돋보이는 것에 지갑이 쉽게 열려요. 사기 전에 ‘나를 위한 건지, 보이기 위한 건지’ 물어보세요. 그 한 마디가 지출을 크게 줄여 줍니다.',
    savingPoint: '뚜렷한 목표와 연결하면 저축에 힘이 붙어요. ‘무엇을 위한 돈’인지 그려 두고 모으면, 성숙의 열정이 즐겁게 자산으로 쌓입니다.',
    workStrength: '표현과 매력으로 사람을 끌어당기는 일에 강해요. 무대, 홍보, 브랜딩, 창작처럼 빛나야 하는 자리에서 진가를 발휘합니다. 존재감이 큰 무기예요.',
    workCaution: '주목받는 일엔 열정적이지만, 드러나지 않는 일은 소홀해지기 쉬워요. 보이지 않는 기본기를 챙기면, 성숙의 빛이 더 오래 지속됩니다.',
    collaborationTip: '스포트라이트를 즐기는 만큼, 공을 함께 나눠 보세요. 동료의 몫을 밝혀 줄 때, 성숙의 매력이 팀 전체를 빛나게 합니다.'
  },
  24: {
    symbolLine: '남방 주작의 확장별, 달(月)의 기운 · 너그러운 사슴(鹿)의 별입니다.',
    archetype: '장숙은 품을 넓게 벌려 사람과 풍요를 끌어안는 사람이에요. 너그럽고 사교적이라 곁에 사람이 모이는 힘이 있죠. 다만 베풀다 자기 몫을 놓치기 쉬워, 앞으로 볼 성향도 모두 ‘넓게 베푸는 기질’에서 비롯됩니다.',
    attractionType: '마음이 넓고 함께 있으면 편안한 사람에게 끌려요. 여유 있게 품어 주는 사람 곁에서 사랑이 자랍니다.',
    loveStyle: '넉넉하게 베풀고 상대를 편안하게 품어 사랑해요. 그 여유가 큰 매력이지만, 모두에게 다정해 상대가 특별함을 못 느낄 수 있죠. 그 사람만을 위한 표현을 더해 주면 사랑이 깊어집니다.',
    deepeningMoment: '함께 사람들과 어울리며 따뜻함을 나눌 때 관계가 깊어져요. 넓은 품 안에서 특별한 자리를 내어 줄 때, 상대는 장숙에게 온전히 마음을 엽니다.',
    anxietyPoint: '두루 잘 지내려다 정작 소중한 사람에게 소홀해지기 쉬워요. 모두를 챙기기 전에, 곁의 한 사람을 먼저 살펴보세요. 우선순위를 지킬 때 관계가 단단해집니다.',
    longTermAdvice: '넓게 베푸는 마음에, 깊게 집중하는 마음을 더해 보세요. 한 사람에게 온전히 머무를 때, 장숙의 너그러움이 사랑으로 완성됩니다.',
    avoidPattern: '두루 다정하려다 정작 소중한 이를 소홀히 하는 일',
    moneyFlow: '사람과 기회를 끌어모아 풍요를 만드는 힘이 있어요. 다만 인심 좋아 베풀다 정작 내 몫이 새기 쉽죠. 나눔은 예산 안에서 하고 내 저축을 먼저 챙기면, 장숙의 풍요가 오래 유지됩니다.',
    spendingHabit: '사람을 대접하고 함께 누리는 데 지갑이 넉넉히 열려요. 베푸는 기쁨은 소중하니, 관계 지출에 한도를 정해 두면 부담 없이 오래 나눌 수 있습니다.',
    savingPoint: '베풀기 전에 내 몫을 먼저 떼어 두는 습관이 필요해요. 매달 자동으로 저축이 빠져나가게 하면, 장숙의 너그러움과 재물이 함께 지켜집니다.',
    workStrength: '사람을 모으고 판을 키우는 일에 강해요. 네트워킹, 영업, 조직을 넓히는 자리에서 특유의 사교성이 빛납니다. 사람을 품는 힘이 큰 자산이에요.',
    workCaution: '벌여 놓은 관계와 일이 많아 관리가 흐트러지기 쉬워요. 넓힌 만큼 정리하는 시간을 두면, 장숙의 확장이 성과로 단단히 남습니다.',
    collaborationTip: '두루 챙기는 힘은 좋지만, 핵심에 집중하는 것도 필요해요. 가장 중요한 관계와 일에 힘을 모으면, 장숙의 사교성이 팀의 큰 자산이 됩니다.'
  },
  25: {
    symbolLine: '남방 주작의 날개별, 불(火)의 기운 · 매혹적인 뱀(蛇)의 별입니다.',
    archetype: '익숙은 날개를 펼쳐 자기만의 세계를 표현하는 예술가 같은 사람이에요. 감각이 남다르고 자유로운 상상이 풍부하죠. 다만 이상이 높아 현실과 부딪히면 마음이 지치기 쉬워, 앞으로 볼 성향도 모두 ‘높이 나는 예술혼’에서 비롯됩니다.',
    attractionType: '감각이 있고 자기 세계가 뚜렷한 사람에게 끌려요. 함께 아름다움과 상상을 나눌 수 있는 사람 곁에서 마음이 설렙니다.',
    loveStyle: '사랑을 예술처럼 감각적으로 표현해요. 그 매력이 사람을 사로잡지만, 이상이 높아 현실의 상대에게 실망하기도 쉽죠. 눈앞의 사람을 있는 그대로 볼 때 사랑이 따뜻해집니다.',
    deepeningMoment: '감성과 아름다움을 함께 나눌 때 관계가 깊어져요. 자기만의 세계를 이해받는다고 느끼는 순간, 익숙은 그 사람에게 마음을 엽니다.',
    anxietyPoint: '기대가 높아 작은 어긋남에도 마음이 크게 흔들려요. 이상과 다르다고 실망하기 전에 상대의 마음을 물어보세요. 대개 오해는 대화로 풀립니다.',
    longTermAdvice: '이상을 사랑하되 현실의 상대도 함께 안아 주세요. 완벽한 그림보다 지금의 사람을 소중히 여길 때, 익숙의 사랑이 오래 날아오릅니다.',
    avoidPattern: '이상과 다르다는 이유로 눈앞의 상대에게 실망하는 일',
    moneyFlow: '남다른 감각으로 창의적인 기회를 만들어 내는 힘이 있어요. 다만 이상을 좇다 현실적인 관리가 뒤로 밀리기 쉽죠. 창작과 살림의 몫을 나눠 두면, 익숙의 재능이 안정적인 부로 이어집니다.',
    spendingHabit: '아름답고 감각적인 것에 마음이 쉽게 열려요. 영감을 채우는 지출은 소중하니, ‘가지고 싶은 것’과 ‘꼭 필요한 것’을 나눠 두면 마음도 지갑도 가벼워져요.',
    savingPoint: '뚜렷한 꿈과 연결하면 저축에 힘이 붙어요. ‘이 돈으로 만들고 싶은 것’을 그려 두고 모으면, 익숙의 이상이 현실의 자산이 됩니다.',
    workStrength: '창의와 표현이 필요한 일에 강해요. 예술, 디자인, 기획, 콘텐츠처럼 상상을 펼치는 자리에서 진가를 발휘합니다. 남다른 감각을 마음껏 펼쳐 보세요.',
    workCaution: '이상이 높아 현실의 속도와 어긋나면 지치기 쉬워요. 큰 꿈을 작은 단계로 쪼개 하나씩 이루면, 이상이 좌절이 아니라 성취로 남습니다.',
    collaborationTip: '멋진 상상을 그리는 힘은 좋지만, 현실적인 실행은 동료와 나눠 보세요. 꿈을 현실로 옮겨 줄 파트너와 함께할 때, 익숙의 예술혼이 완성됩니다.'
  },
  26: {
    symbolLine: '남방 주작의 수레별, 물(水)의 기운 · 묵묵히 땅을 일구는 지렁이(蚓)의 별입니다.',
    archetype: '진숙은 묵묵히 실리를 챙기며 삶을 치밀하게 굴려 가는 사람이에요. 근면하고 관리에 빈틈이 없어 착실히 결실을 만들죠. 다만 신중함이 지나쳐 마음을 여는 데 시간이 걸려, 앞으로 볼 성향도 모두 ‘치밀하고 신중한 기질’에서 비롯됩니다.',
    attractionType: '진실하고 한결같아 믿을 수 있는 사람에게 마음이 열려요. 겪어 보며 신뢰가 쌓일 때 비로소 깊은 애정을 내어 줍니다.',
    loveStyle: '천천히, 그러나 한번 열면 깊고 성실하게 사랑해요. 다만 경계가 풀리기까지 시간이 걸려 상대가 서운해할 수 있죠. 마음을 여는 중이라는 걸 살며시 알려 주면 관계가 편안해집니다.',
    deepeningMoment: '오랜 시간 곁을 지키며 신뢰가 쌓일 때 관계가 깊어져요. 의심이 풀리고 나면, 진숙은 그 사람에게 흔들림 없는 사랑을 줍니다.',
    anxietyPoint: '상처받을까 하는 마음에 상대를 자꾸 의심하기 쉬워요. 확신이 설 때까지 재기보다, 작은 신뢰부터 건네 보세요. 믿음을 연습할수록 관계가 편해집니다.',
    longTermAdvice: '신중함은 지키되, 마음의 문을 조금 더 일찍 열어 보세요. 의심을 내려놓고 믿어 줄 때, 진숙의 성실한 사랑이 오래 이어집니다.',
    avoidPattern: '상처가 두려워 상대를 자꾸 의심하고 재는 일',
    moneyFlow: '단돈 한 푼도 허투루 쓰지 않는 치밀한 관리로 재물을 서서히 키워요. 새는 곳을 꼼꼼히 막는 힘이 강점이죠. 그 관리력을 믿고 이어 가면, 진숙의 재물은 조용히 크게 불어납니다.',
    spendingHabit: '계획 없는 지출은 거의 없고 꼼꼼히 따져 써요. 다만 너무 아끼다 나를 위한 순간을 놓치기도 하죠. 가끔의 작은 보상은 낭비가 아니라 재충전임을 기억하세요.',
    savingPoint: '관리에 타고났으니, 이제 모은 돈을 굴려 보세요. 안전한 장기 자산으로 한 칸 옮기면, 진숙의 치밀함이 시간과 함께 든든히 불어납니다.',
    workStrength: '치밀한 관리와 실무가 필요한 일에 강해요. 재무, 운영, 물류처럼 빈틈없이 굴려야 하는 자리에서 신뢰를 받습니다. 꼼꼼한 관리력이 큰 자산이에요.',
    workCaution: '신중함이 지나치면 결정이 늦거나 사람을 못 믿어 혼자 떠안기 쉬워요. 작은 일부터 믿고 맡기면, 진숙의 치밀함이 더 큰 성과로 이어집니다.',
    collaborationTip: '혼자 관리하려다 소통이 뜸해지기 쉬워요. 진행 상황을 나누고 사람을 믿어 보세요. 신뢰를 열 때, 진숙의 성실함이 팀의 든든한 기반이 됩니다.'
  }
};

function syReadingOverrideByIndex(index, key) {
  var idx = Number(index);
  if (!Number.isFinite(idx)) return '';
  var scope = SY_MANSION_PROFILE_OVERRIDES[idx];
  var base = scope && scope[key] ? scope[key] : '';
  // 관리자 CMS(운세 콘텐츠 → 숙요 27수 해설)에서 고친 값이 있으면 그것을 쓴다.
  // 셸에는 정적 import 가 없어 js/core/cms-static.js 가 미리 받아 둔 표를 통해 조회한다.
  // 폴백 우선 — 아직 안 왔거나 오버라이드가 없으면 위 기본값이 그대로 쓰인다.
  var text = typeof window !== 'undefined' && window.__cdCmsRecord
    ? window.__cdCmsRecord('sukuyo-mansion', 'mansion', idx, key, base)
    : base;
  if (!text) return '';
  return syEnsureSentenceEnding(String(text || '').trim());
}

// 궁합 도감(인연 상대 27수)용 손필사 오버라이드. 기존 궁합 렌더는 관계유형 6종
// (명/업태/영친/우쇠/안괴/성위) 문장만 27상대에 복제해 상대별 개성이 없었다.
// 이 표는 "상대 수(target)가 관계에서 어떤 사람인가"를 27수 성향에 맞춰 저작하고,
// buildEntry가 관계유형 6종 서술(관계 축)과 직조해 27상대가 각기 다르게 읽히게 한다.
// 필드가 비면 buildEntry가 기존 관계유형 문장으로 폴백하므로 회귀 위험이 없다.
// 인덱스 0~26은 SUKUYO_MANSIONS(worker/lib/sukuyo-premium.js) 순서와 동일(0 각 … 26 진).
var SY_MANSION_COMPAT_OVERRIDES = {
  0: { relationalNature: '먼저 문을 열고 방향을 제시하는 사람이라, 함께 있으면 멈춰 있던 일이 움직입니다.', loveAsPartner: '표현을 아끼지 않고 앞장서 다가오지만, 시작의 설렘이 식지 않게 꾸준함을 함께 채워야 오래갑니다.', conflictStyle: '마음이 앞서 약속을 크게 벌여 놓고 감당이 벅차질 때 마찰이 생깁니다.', bondAdvice: '새로 벌인 일을 함께 마무리하는 리듬을 만들면, 이 인연의 추진력이 든든한 힘이 됩니다.' },
  1: { relationalNature: '기준과 품위를 지키는 사람이라, 곁에 있으면 관계에 반듯한 선이 세워집니다.', loveAsPartner: '쉽게 흔들리지 않는 신뢰를 주지만, 원칙이 방어로 굳으면 다정함이 줄어드니 마음의 문을 함께 열어야 합니다.', conflictStyle: '자존심이 상하거나 선을 침범당했다고 느낄 때 대화가 차갑게 얼어붙습니다.', bondAdvice: '서로의 경계를 존중하되 애정 표현을 의식적으로 남기면, 이 인연은 오래 단단합니다.' },
  2: { relationalNature: '천천히 신뢰를 쌓아 뿌리를 내리는 사람이라, 함께 있으면 관계에 안정된 기반이 생깁니다.', loveAsPartner: '요란하지 않아도 한결같이 곁을 지키지만, 감정을 안으로만 쌓아 두면 답답해지니 속마음을 자주 꺼내게 해야 합니다.', conflictStyle: '쌓아둔 서운함이 한 번에 터지거나, 변화의 속도가 안 맞을 때 부딪힙니다.', bondAdvice: '서두르지 말고 시간을 들여 믿음을 쌓으면, 이 인연은 흔들리지 않는 버팀목이 됩니다.' },
  3: { relationalNature: '주도적으로 이끌고 사람을 품는 힘이 있어, 곁에 있으면 든든한 보호를 느낍니다.', loveAsPartner: '책임감 있게 관계를 이끌지만, 주도가 지배로 넘어가면 숨이 막히니 서로의 결정권을 나눠야 합니다.', conflictStyle: '주도권이 부딪히거나 자기 방식을 강요당한다고 느낄 때 갈등이 커집니다.', bondAdvice: '이끄는 힘을 존중하되 대등한 목소리를 함께 두면, 이 인연은 서로를 키우는 관계가 됩니다.' },
  4: { relationalNature: '속을 깊이 들여다보고 본심을 읽는 사람이라, 함께 있으면 마음이 통하는 느낌이 큽니다.', loveAsPartner: '진심을 깊게 나누지만, 넘겨짚거나 의심이 커지면 서로 지치니 사실을 차분히 확인하는 습관이 필요합니다.', conflictStyle: '말하지 않은 마음을 오해하거나 감정이 극단으로 치달을 때 부딪힙니다.', bondAdvice: '짐작 대신 솔직한 대화로 마음을 맞추면, 이 인연은 누구보다 깊이 이어집니다.' },
  5: { relationalNature: '쉽게 포기하지 않고 다시 일어서는 끈기가 있어, 함께 있으면 어려운 시기를 버티는 힘이 됩니다.', loveAsPartner: '묵묵히 곁을 지키며 관계를 회복시키지만, 혼자 다 짊어지려다 지치니 쉼을 함께 챙겨야 합니다.', conflictStyle: '지치고 소진됐을 때 마음의 문을 닫아 버리며 거리가 생깁니다.', bondAdvice: '무리하지 않는 속도로 함께 회복의 리듬을 만들면, 이 인연은 오래 지속됩니다.' },
  6: { relationalNature: '넓게 탐색하고 새로운 것을 즐기는 사람이라, 함께 있으면 세계가 넓어집니다.', loveAsPartner: '자유롭고 유쾌하게 곁을 채우지만, 마음이 분산되면 정착이 어려우니 함께할 중심을 세워야 합니다.', conflictStyle: '구속받는다고 느끼거나 관심이 여러 곳으로 흩어질 때 어긋납니다.', bondAdvice: '서로의 자유를 인정하되 돌아올 자리를 만들어 두면, 이 인연은 답답함 없이 오래갑니다.' },
  7: { relationalNature: '방향을 설계하고 이끌어 주는 사람이라, 곁에 있으면 길이 또렷해집니다.', loveAsPartner: '든든한 조언으로 관계를 안내하지만, 가르침이 앞서면 대화가 막히니 먼저 들어주는 태도가 필요합니다.', conflictStyle: '조언이 훈계처럼 느껴지거나 자기 판단만 고집할 때 부딪힙니다.', bondAdvice: '가르치기보다 함께 배우는 자세를 나누면, 이 인연은 서로를 성장시킵니다.' },
  8: { relationalNature: '세심하게 다듬고 끝까지 책임지는 사람이라, 함께 있으면 관계가 정성스럽게 완성됩니다.', loveAsPartner: '섬세한 배려로 마음을 채우지만, 완벽을 좇다 스스로를 몰아세우니 있는 그대로를 인정해 줘야 합니다.', conflictStyle: '예민함이 자기검열로 굳거나 사소한 흠을 크게 볼 때 긴장이 생깁니다.', bondAdvice: '작은 완성을 함께 기뻐하면, 이 인연은 정성으로 오래 빛납니다.' },
  9: { relationalNature: '내면을 깊이 성찰하는 사람이라, 함께 있으면 삶을 돌아보게 하는 여백이 생깁니다.', loveAsPartner: '조용히 깊은 마음을 나누지만, 혼자 가라앉으면 거리가 생기니 함께 밖으로 나오는 시간이 필요합니다.', conflictStyle: '고립되거나 공허함에 잠길 때 관계에서 멀어집니다.', bondAdvice: '혼자만의 시간을 존중하되 곁을 지켜 주면, 이 인연은 잔잔하게 깊어집니다.' },
  10: { relationalNature: '위기 앞에서 판을 바꾸는 용기가 있어, 함께 있으면 전환의 힘을 얻습니다.', loveAsPartner: '결단력 있게 관계를 이끌지만, 긴장과 통제가 세지면 지치니 안전한 거리를 함께 지켜야 합니다.', conflictStyle: '극단으로 치닫거나 통제하려 할 때 위태로운 마찰이 생깁니다.', bondAdvice: '위기를 함께 넘기는 신뢰를 쌓으면, 이 인연은 어떤 변화에도 단단합니다.' },
  11: { relationalNature: '새로 짓고 시작하는 힘이 있어, 함께 있으면 없던 판이 열립니다.', loveAsPartner: '설레는 시작을 잘 열지만 마무리가 약하니, 벌인 것을 함께 여미는 습관을 채워야 합니다.', conflictStyle: '급하게 전개하거나 마무리를 미룰 때 어긋남이 생깁니다.', bondAdvice: '시작한 것을 끝까지 함께 짓는 리듬을 만들면, 이 인연은 창조적인 힘이 됩니다.' },
  12: { relationalNature: '사이를 잇고 중재하는 사람이라, 곁에 있으면 관계가 부드럽게 조율됩니다.', loveAsPartner: '화합을 잘 이끌지만, 남을 맞추다 자기를 잃기 쉬우니 내 마음도 챙기게 도와야 합니다.', conflictStyle: '혼자 희생하거나 갈등을 회피할 때 서운함이 쌓입니다.', bondAdvice: '맞춰 주는 마음에 고마움을 표현하면, 이 인연은 서로에게 편안한 쉼터가 됩니다.' },
  13: { relationalNature: '격과 기준을 세우는 사람이라, 함께 있으면 관계에 품위가 생깁니다.', loveAsPartner: '예의 바르게 신뢰를 쌓지만, 원칙이 경직되면 답답하니 새 방식에도 함께 귀를 열어야 합니다.', conflictStyle: '규칙과 방식이 부딪히거나 변화를 거부할 때 갈등이 생깁니다.', bondAdvice: '전통을 존중하되 유연함을 함께 두면, 이 인연은 오래 반듯합니다.' },
  14: { relationalNature: '사람을 잘 잇고 어울리는 사람이라, 곁에 있으면 인연의 폭이 넓어집니다.', loveAsPartner: '친화력으로 관계를 밝히지만, 넓히다 깊이가 얕아지니 둘만의 결을 함께 다져야 합니다.', conflictStyle: '관심이 여러 곳으로 흩어지거나 씀씀이가 커질 때 어긋납니다.', bondAdvice: '넓은 인연 속에서도 서로를 우선하면, 이 인연은 따뜻하게 이어집니다.' },
  15: { relationalNature: '자원을 관리하고 준비하는 사람이라, 함께 있으면 생활의 기반이 든든해집니다.', loveAsPartner: '실속 있게 미래를 챙기지만, 너무 재고 불안해하면 답답하니 작은 실행을 함께 옮겨야 합니다.', conflictStyle: '돈과 계획을 두고 과하게 따지거나 불안이 커질 때 부딪힙니다.', bondAdvice: '함께 미래를 설계하고 실행하면, 이 인연은 안정된 삶의 동반이 됩니다.' },
  16: { relationalNature: '사람을 세심히 관찰하고 돌보는 눈이 있어, 곁에 있으면 살뜰히 보살핌을 받습니다.', loveAsPartner: '약한 곳을 잘 챙기지만, 재고 따지다 사람을 밀어낼 수 있으니 판단보다 품는 마음을 먼저 두어야 합니다.', conflictStyle: '지나치게 분별하거나 선을 그을 때 거리감이 생깁니다.', bondAdvice: '관찰의 눈에 따뜻한 신뢰를 얹으면, 이 인연은 서로를 지켜 주는 관계가 됩니다.' },
  17: { relationalNature: '끝을 보는 근면함이 있어, 함께 있으면 벌인 일이 결실로 맺힙니다.', loveAsPartner: '성실하게 관계를 지키지만, 자기 방식만 고집하면 답답하니 여지를 함께 두어야 합니다.', conflictStyle: '완고하게 밀어붙이거나 방식을 굽히지 않을 때 부딪힙니다.', bondAdvice: '묵묵한 성실함을 알아주면, 이 인연은 믿음직한 동반이 됩니다.' },
  18: { relationalNature: '말로 설득하고 표현하는 힘이 있어, 곁에 있으면 소통이 시원하게 트입니다.', loveAsPartner: '다정한 말로 마음을 채우지만, 말이 날카로워지면 상처가 되니 한 번 더 다듬어 건네야 합니다.', conflictStyle: '말이 앞서거나 옳은 말로 상대를 몰아세울 때 마찰이 생깁니다.', bondAdvice: '따뜻한 말을 자주 나누면, 이 인연은 대화로 깊어집니다.' },
  19: { relationalNature: '변화를 즐기고 빠르게 돌파하는 사람이라, 함께 있으면 정체된 것이 움직입니다.', loveAsPartner: '새로운 자극으로 관계를 신선하게 하지만, 속도가 빠르면 부딪히니 서로의 리듬을 맞춰야 합니다.', conflictStyle: '충돌을 두려워하지 않다 소진되거나 속도가 안 맞을 때 어긋납니다.', bondAdvice: '변화의 에너지를 함께 조율하면, 이 인연은 서로를 성장시키는 힘이 됩니다.' },
  20: { relationalNature: '이치를 세우고 공정하게 판단하는 사람이라, 곁에 있으면 관계가 반듯하게 정리됩니다.', loveAsPartner: '논리로 오해를 잘 풀지만, 냉정함이 앞서면 서먹해지니 따뜻함을 한 겹 얹어야 합니다.', conflictStyle: '옳고 그름을 따지다 감정을 눌러 버릴 때 거리가 생깁니다.', bondAdvice: '이성에 다정함을 더하면, 이 인연은 맑고 든든하게 이어집니다.' },
  21: { relationalNature: '감수성이 풍부하고 마음을 어루만지는 사람이라, 함께 있으면 위로를 받습니다.', loveAsPartner: '섬세하게 마음을 보듬지만, 기복과 불안에 흔들리기 쉬우니 안정된 리듬을 함께 지켜야 합니다.', conflictStyle: '감정이 요동치거나 불안이 커질 때 관계가 흔들립니다.', bondAdvice: '감정의 파도를 함께 다독이면, 이 인연은 서로를 치유하는 관계가 됩니다.' },
  22: { relationalNature: '한번 마음을 주면 깊이 몰입하는 사람이라, 함께 있으면 진하고 끈끈한 정을 느낍니다.', loveAsPartner: '헌신적으로 곁을 지키지만, 집착으로 기울면 서로 소모되니 손을 조금 느슨히 두어야 합니다.', conflictStyle: '붙들려는 마음이 집착이 되거나 감정 소모가 클 때 부딪힙니다.', bondAdvice: '깊은 마음에 여유를 더하면, 이 인연은 오래 단단하게 이어집니다.' },
  23: { relationalNature: '앞장서 이끌고 주목을 모으는 힘이 있어, 곁에 있으면 든든한 리더십을 느낍니다.', loveAsPartner: '결단력 있게 관계를 이끌지만, 과열되거나 지배하려 하면 지치니 한 박자 늦추는 여유가 필요합니다.', conflictStyle: '주도권을 두고 겨루거나 이기려 몰아붙일 때 갈등이 커집니다.', bondAdvice: '이끄는 힘에 배려를 더하면, 이 인연은 함께 빛나는 관계가 됩니다.' },
  24: { relationalNature: '밝게 표현하고 사람을 끌어당기는 매력이 있어, 함께 있으면 분위기가 환해집니다.', loveAsPartner: '화사하게 마음을 채우지만, 과시나 분산으로 흐르면 얕아지니 하나를 깊게 나눠야 합니다.', conflictStyle: '겉모습에 치우치거나 관심이 흩어질 때 어긋남이 생깁니다.', bondAdvice: '밝은 매력에 진심을 담으면, 이 인연은 오래 사랑받는 관계가 됩니다.' },
  25: { relationalNature: '격과 예의를 갖춰 완성도를 높이는 사람이라, 곁에 있으면 관계가 품격 있게 여물어 갑니다.', loveAsPartner: '정중한 배려로 신뢰를 쌓지만, 비판이 앞서면 긴장되니 먼저 인정과 여유를 건네야 합니다.', conflictStyle: '지적이 앞서거나 기준이 까다로워질 때 긴장이 생깁니다.', bondAdvice: '완성의 눈에 따뜻한 인정을 더하면, 이 인연은 오래 품위 있게 이어집니다.' },
  26: { relationalNature: '매듭을 짓고 다음으로 넘어가게 하는 사람이라, 함께 있으면 관계가 깔끔하게 정리됩니다.', loveAsPartner: '곱게 마음을 돌보지만, 지나치게 재거나 결정을 미루면 답답하니 함께 매듭을 지어야 합니다.', conflictStyle: '과하게 경계하거나 결정을 미룰 때 흐름이 막힙니다.', bondAdvice: '끝맺음의 힘에 신뢰를 더하면, 이 인연은 새 시작으로 이어집니다.' },
};

// SY_MANSION_COMPAT_OVERRIDES 의 로케일 번역(ja/en). 미번역 로케일(zh-CN/zh-TW/vi/…)은
// syCompatOverrideByIndex 가 ko 원문으로 폴백하므로 회귀가 없다. 후속으로 zh 등을 채운다.
var SY_MANSION_COMPAT_I18N = {
  ja: {
    0: { relationalNature: "まず扉を開いて方向を示す人なので、一緒にいると止まっていた物事が動き出します。", loveAsPartner: "表現を惜しまず自分から近づきますが、始まりのときめきが冷めないよう二人で根気を添えると長続きします。", conflictStyle: "気持ちが先走って約束を大きく広げ、抱えきれなくなると摩擦が生まれます。", bondAdvice: "新しく始めたことを一緒に仕上げるリズムを作れば、この縁の推進力が頼もしい支えになります。" },
    1: { relationalNature: "基準と品位を守る人なので、そばにいると関係にきちんとした一線が引かれます。", loveAsPartner: "簡単には揺るがない信頼をくれますが、原則が守りに固まると優しさが減るので、心の扉も一緒に開く必要があります。", conflictStyle: "自尊心が傷ついたり一線を越えられたと感じると、会話が冷たく凍りつきます。", bondAdvice: "互いの境界を尊重しつつ愛情表現を意識して残せば、この縁は長く揺るぎません。" },
    2: { relationalNature: "時間をかけて信頼を積み根を張る人なので、一緒にいると関係に安定した土台ができます。", loveAsPartner: "派手ではなくとも一途にそばを守りますが、感情を内にため込むと息苦しくなるので、本音をこまめに引き出してあげてください。", conflictStyle: "ためこんだ寂しさが一度に噴き出したり、変化の速度が合わないときにぶつかります。", bondAdvice: "焦らず時間をかけて信頼を積めば、この縁は揺るがない支柱になります。" },
    3: { relationalNature: "主導して人を包み込む力があり、そばにいると頼もしい守りを感じます。", loveAsPartner: "責任感を持って関係を導きますが、主導が支配に変わると息が詰まるので、決定権を分け合う必要があります。", conflictStyle: "主導権がぶつかったり自分のやり方を強いられたと感じると、対立が大きくなります。", bondAdvice: "導く力を尊重しつつ対等な声も一緒に置けば、この縁は互いを育てる関係になります。" },
    4: { relationalNature: "内面を深く見つめ本心を読む人なので、一緒にいると心が通じ合う感覚が大きいです。", loveAsPartner: "真心を深く分かち合いますが、推し量りや疑いが募ると互いに疲れるので、事実を落ち着いて確かめる習慣が要ります。", conflictStyle: "口に出さない気持ちを誤解したり、感情が極端に走るときにぶつかります。", bondAdvice: "推測ではなく率直な対話で心を合わせれば、この縁は誰よりも深くつながります。" },
    5: { relationalNature: "簡単に諦めず立ち上がる粘りがあり、一緒にいると苦しい時期を耐える力になります。", loveAsPartner: "黙ってそばを守り関係を立て直しますが、一人で抱え込んで疲れるので、休みを一緒に取ってあげてください。", conflictStyle: "疲れ切ったとき心の扉を閉ざして距離ができます。", bondAdvice: "無理のない速さで回復のリズムを一緒に作れば、この縁は長く続きます。" },
    6: { relationalNature: "広く探索し新しいものを楽しむ人なので、一緒にいると世界が広がります。", loveAsPartner: "自由で朗らかにそばを満たしますが、心が散ると落ち着きにくいので、共に戻る中心を作る必要があります。", conflictStyle: "束縛されたと感じたり関心があちこちに散るときにすれ違います。", bondAdvice: "互いの自由を認めつつ帰る場所を作っておけば、この縁は息苦しさなく長く続きます。" },
    7: { relationalNature: "方向を設計して導いてくれる人なので、そばにいると道がはっきりします。", loveAsPartner: "頼もしい助言で関係を導きますが、教えが先に立つと会話が詰まるので、まず聴く姿勢が要ります。", conflictStyle: "助言が説教に聞こえたり、自分の判断だけに固執するときにぶつかります。", bondAdvice: "教えるより共に学ぶ姿勢を分かち合えば、この縁は互いを成長させます。" },
    8: { relationalNature: "細やかに整え最後まで責任を持つ人なので、一緒にいると関係が丁寧に仕上がります。", loveAsPartner: "繊細な気遣いで心を満たしますが、完璧を追って自分を追い込むので、ありのままを認めてあげてください。", conflictStyle: "神経質さが自己検閲に固まったり、小さな欠点を大きく見るとき緊張が生まれます。", bondAdvice: "小さな完成を一緒に喜べば、この縁は真心で長く輝きます。" },
    9: { relationalNature: "内面を深く省みる人なので、一緒にいると人生を振り返る余白が生まれます。", loveAsPartner: "静かに深い心を分かち合いますが、一人で沈むと距離ができるので、一緒に外へ出る時間が要ります。", conflictStyle: "孤立したり空虚さに沈むとき、関係から遠のきます。", bondAdvice: "一人の時間を尊重しつつそばを守れば、この縁は静かに深まります。" },
    10: { relationalNature: "危機の前で局面を変える勇気があり、一緒にいると転換の力を得ます。", loveAsPartner: "決断力で関係を導きますが、緊張と制御が強まると疲れるので、安全な距離を一緒に守る必要があります。", conflictStyle: "極端に走ったり制御しようとするとき、危うい摩擦が生じます。", bondAdvice: "危機を共に越える信頼を積めば、この縁はどんな変化にも揺るぎません。" },
    11: { relationalNature: "新しく築き始める力があり、一緒にいると無かった局面が開きます。", loveAsPartner: "ときめく始まりは上手ですが仕上げが弱いので、広げたことを一緒に締める習慣を添える必要があります。", conflictStyle: "急に展開したり仕上げを後回しにするとき、すれ違いが生じます。", bondAdvice: "始めたことを最後まで一緒に築くリズムを作れば、この縁は創造的な力になります。" },
    12: { relationalNature: "間をつなぎ仲裁する人なので、そばにいると関係が柔らかく整います。", loveAsPartner: "調和を上手に導きますが、人に合わせて自分を失いがちなので、自分の心も守れるよう助けてあげてください。", conflictStyle: "一人で犠牲になったり対立を避けるとき、寂しさが積もります。", bondAdvice: "合わせてくれる心に感謝を伝えれば、この縁は互いにとって安らげる居場所になります。" },
    13: { relationalNature: "格と基準を立てる人なので、一緒にいると関係に品位が生まれます。", loveAsPartner: "礼儀正しく信頼を積みますが、原則が硬直すると息苦しいので、新しいやり方にも一緒に耳を開く必要があります。", conflictStyle: "規則ややり方がぶつかったり変化を拒むとき、対立が生じます。", bondAdvice: "伝統を尊重しつつ柔軟さも一緒に置けば、この縁は長くきちんと続きます。" },
    14: { relationalNature: "人をよくつなぎ和む人なので、そばにいると縁の幅が広がります。", loveAsPartner: "親しみやすさで関係を明るくしますが、広げるうち深さが浅くなるので、二人だけの結びを一緒に固める必要があります。", conflictStyle: "関心があちこちに散ったり出費が大きくなるとき、すれ違います。", bondAdvice: "広い縁の中でも互いを優先すれば、この縁は温かく続きます。" },
    15: { relationalNature: "資源を管理し備える人なので、一緒にいると生活の土台が頼もしくなります。", loveAsPartner: "堅実に将来を整えますが、あまりに計り不安がると息苦しいので、小さな実行を一緒に運ぶ必要があります。", conflictStyle: "お金や計画をめぐって過度に計ったり不安が募るとき、ぶつかります。", bondAdvice: "共に将来を設計し実行すれば、この縁は安定した暮らしの伴になります。" },
    16: { relationalNature: "人を細やかに観察し世話する目があり、そばにいると手厚く見守られます。", loveAsPartner: "弱いところをよく気遣いますが、計り見定めて人を遠ざけかねないので、判断より包む心を先に置く必要があります。", conflictStyle: "過度に見極めたり線を引くとき、距離感が生まれます。", bondAdvice: "観察の目に温かい信頼を添えれば、この縁は互いを守り合う関係になります。" },
    17: { relationalNature: "最後までやり抜く勤勉さがあり、一緒にいると広げた物事が実を結びます。", loveAsPartner: "誠実に関係を守りますが、自分のやり方に固執すると息苦しいので、余地を一緒に残す必要があります。", conflictStyle: "頑固に押し通したりやり方を曲げないとき、ぶつかります。", bondAdvice: "黙々とした誠実さを認めてあげれば、この縁は頼もしい伴になります。" },
    18: { relationalNature: "言葉で説得し表現する力があり、そばにいると意思疎通が気持ちよく開きます。", loveAsPartner: "優しい言葉で心を満たしますが、言葉が鋭くなると傷になるので、もう一度整えて渡す必要があります。", conflictStyle: "言葉が先走ったり正論で相手を追い詰めるとき、摩擦が生じます。", bondAdvice: "温かい言葉をこまめに交わせば、この縁は対話で深まります。" },
    19: { relationalNature: "変化を楽しみ素早く突破する人なので、一緒にいると停滞したものが動きます。", loveAsPartner: "新しい刺激で関係を新鮮にしますが、速度が速いとぶつかるので、互いのリズムを合わせる必要があります。", conflictStyle: "衝突を恐れず消耗したり速度が合わないとき、すれ違います。", bondAdvice: "変化のエネルギーを一緒に調律すれば、この縁は互いを成長させる力になります。" },
    20: { relationalNature: "理を立て公正に判断する人なので、そばにいると関係がきちんと整います。", loveAsPartner: "論理で誤解をよく解きますが、冷静さが先に立つとよそよそしくなるので、温かさを一枚重ねる必要があります。", conflictStyle: "是非を問い詰めて感情を抑え込むとき、距離ができます。", bondAdvice: "理性に優しさを添えれば、この縁は澄んで頼もしく続きます。" },
    21: { relationalNature: "感受性が豊かで心を撫でる人なので、一緒にいると慰められます。", loveAsPartner: "繊細に心を包みますが、浮き沈みと不安に揺れやすいので、安定したリズムを一緒に守る必要があります。", conflictStyle: "感情が波立ったり不安が募るとき、関係が揺れます。", bondAdvice: "感情の波を一緒に宥めれば、この縁は互いを癒やす関係になります。" },
    22: { relationalNature: "一度心を寄せると深く没入する人なので、一緒にいると濃く粘り強い情を感じます。", loveAsPartner: "献身的にそばを守りますが、執着に傾くと互いに消耗するので、手を少し緩めて置く必要があります。", conflictStyle: "つなぎ止めたい気持ちが執着になったり感情の消耗が大きいとき、ぶつかります。", bondAdvice: "深い心にゆとりを添えれば、この縁は長く固く続きます。" },
    23: { relationalNature: "先頭に立ち注目を集める力があり、そばにいると頼もしい統率を感じます。", loveAsPartner: "決断力で関係を導きますが、過熱したり支配しようとすると疲れるので、一拍緩める余裕が要ります。", conflictStyle: "主導権を競ったり勝とうと押し込むとき、対立が大きくなります。", bondAdvice: "導く力に思いやりを添えれば、この縁は共に輝く関係になります。" },
    24: { relationalNature: "明るく表現し人を惹きつける魅力があり、一緒にいると雰囲気が華やぎます。", loveAsPartner: "華やかに心を満たしますが、誇示や散漫に流れると浅くなるので、一つを深く分かち合う必要があります。", conflictStyle: "見た目に偏ったり関心が散るとき、すれ違いが生じます。", bondAdvice: "明るい魅力に真心を込めれば、この縁は長く愛される関係になります。" },
    25: { relationalNature: "格と礼を備えて完成度を高める人なので、そばにいると関係が品よく熟していきます。", loveAsPartner: "丁重な気遣いで信頼を積みますが、批判が先に立つと張り詰めるので、まず認めとゆとりを渡す必要があります。", conflictStyle: "指摘が先に立ったり基準が厳しくなるとき、緊張が生まれます。", bondAdvice: "完成の目に温かい肯定を添えれば、この縁は長く品よく続きます。" },
    26: { relationalNature: "結び目をつけて次へ進ませる人なので、一緒にいると関係が清々しく整います。", loveAsPartner: "そっと心を世話しますが、計りすぎたり決断を先送りすると息苦しいので、一緒に結びをつける必要があります。", conflictStyle: "過度に警戒したり決断を先延ばしにするとき、流れが滞ります。", bondAdvice: "締めくくる力に信頼を添えれば、この縁は新たな始まりへつながります。" },
  },
  en: {
    0: { relationalNature: "This person opens the door first and sets a direction, so being with them gets stalled things moving again.", loveAsPartner: "They approach openly and take the lead, but you must build steadiness together so the early spark doesn't fade.", conflictStyle: "Friction shows when their heart races ahead, over-promising until it's too much to carry.", bondAdvice: "Build a rhythm of finishing together what you start, and this bond's drive becomes a dependable strength." },
    1: { relationalNature: "They uphold standards and dignity, so beside them a clean boundary forms in the relationship.", loveAsPartner: "They offer trust that doesn't easily waver, but when principle hardens into defense warmth fades, so open your hearts together.", conflictStyle: "When pride is hurt or a line is crossed, the conversation freezes over.", bondAdvice: "Respect each other's boundaries yet keep affection deliberate, and this bond stays firm for the long run." },
    2: { relationalNature: "They build trust slowly and put down roots, so together a stable foundation forms.", loveAsPartner: "They stay by you steadily rather than loudly, but bottling up feelings makes them tense, so draw out their true heart often.", conflictStyle: "Friction comes when stored-up hurt bursts at once, or when the pace of change doesn't match.", bondAdvice: "Take your time building trust without rushing, and this bond becomes an unshakable pillar." },
    3: { relationalNature: "They lead and embrace others, so beside them you feel a reliable protection.", loveAsPartner: "They guide the relationship responsibly, but when leadership turns to control it suffocates, so share the say between you.", conflictStyle: "Conflict grows when authority clashes or they feel their way is being forced.", bondAdvice: "Respect their leading strength but keep an equal voice too, and this bond grows both of you." },
    4: { relationalNature: "They see deep inside and read true intentions, so together the sense of mutual understanding runs strong.", loveAsPartner: "They share sincerity deeply, but guessing or suspicion tires you both, so keep the habit of calmly checking the facts.", conflictStyle: "Friction arises from misreading unspoken feelings or emotions swinging to extremes.", bondAdvice: "Align hearts through honest talk instead of assumptions, and this bond runs deeper than any other." },
    5: { relationalNature: "They don't give up easily and rise again, so together you gain strength to endure hard times.", loveAsPartner: "They quietly stay and mend the relationship, but carrying it all alone wears them out, so rest together.", conflictStyle: "When drained, they shut the door and distance appears.", bondAdvice: "Build a recovery rhythm together at an unforced pace, and this bond lasts." },
    6: { relationalNature: "They explore widely and enjoy the new, so together your world expands.", loveAsPartner: "They fill your side freely and brightly, but a scattered heart struggles to settle, so build a center to return to together.", conflictStyle: "You drift apart when they feel confined or their attention scatters everywhere.", bondAdvice: "Honor each other's freedom yet make a place to return to, and this bond lasts without feeling stifled." },
    7: { relationalNature: "They map the direction and guide, so beside them the path grows clear.", loveAsPartner: "They steer with dependable advice, but when teaching comes first talk stalls, so listen first.", conflictStyle: "Friction comes when advice sounds like lecturing or they cling to their own judgment.", bondAdvice: "Share a posture of learning together rather than teaching, and this bond grows you both." },
    8: { relationalNature: "They refine carefully and stay responsible to the end, so together the relationship is finished with care.", loveAsPartner: "They fill your heart with delicate consideration, but chasing perfection drives them hard, so accept them as they are.", conflictStyle: "Tension arises when sensitivity hardens into self-criticism or small flaws loom large.", bondAdvice: "Celebrate small completions together, and this bond shines long through sincerity." },
    9: { relationalNature: "They reflect deeply within, so together a space opens to look back on life.", loveAsPartner: "They share a quiet, deep heart, but sinking alone creates distance, so make time to step outside together.", conflictStyle: "They drift from the relationship when isolated or sunk in emptiness.", bondAdvice: "Respect their solitude yet stay by them, and this bond quietly deepens." },
    10: { relationalNature: "They have the courage to turn the tide in a crisis, so together you gain the power to pivot.", loveAsPartner: "They lead with decisiveness, but rising tension and control wear you out, so keep a safe distance together.", conflictStyle: "Dangerous friction arises when they run to extremes or try to control.", bondAdvice: "Build trust that crosses crises together, and this bond holds firm through any change." },
    11: { relationalNature: "They have the power to build and begin anew, so together a fresh chapter opens.", loveAsPartner: "They open exciting beginnings well but finish weakly, so add a habit of closing together what you start.", conflictStyle: "You drift when things develop too fast or finishing keeps getting postponed.", bondAdvice: "Build a rhythm of finishing together what you start, and this bond becomes a creative force." },
    12: { relationalNature: "They connect and mediate, so beside them the relationship softens into harmony.", loveAsPartner: "They lead harmony well but lose themselves adapting to others, so help them guard their own heart too.", conflictStyle: "Hurt piles up when they sacrifice alone or avoid conflict.", bondAdvice: "Express thanks for their accommodating heart, and this bond becomes a restful refuge for you both." },
    13: { relationalNature: "They set standards and form, so together the relationship gains dignity.", loveAsPartner: "They build trust with courtesy, but rigid principle stifles, so open your ears to new ways together.", conflictStyle: "Conflict arises when rules or methods clash or they resist change.", bondAdvice: "Respect tradition yet keep flexibility too, and this bond stays proper for the long run." },
    14: { relationalNature: "They connect people well and put others at ease, so beside them your circle widens.", loveAsPartner: "They brighten the bond with warmth, but widening thins the depth, so firm up the two of you together.", conflictStyle: "You drift when attention scatters or spending grows large.", bondAdvice: "Even amid a wide circle, put each other first, and this bond stays warm." },
    15: { relationalNature: "They manage resources and prepare, so together your life's foundation grows dependable.", loveAsPartner: "They shape the future soundly, but over-calculating and worrying stifles, so move small steps forward together.", conflictStyle: "Friction comes when they over-weigh money and plans or anxiety builds.", bondAdvice: "Design and act on the future together, and this bond becomes a steady companion in life." },
    16: { relationalNature: "They observe and care for people closely, so beside them you're watched over with care.", loveAsPartner: "They tend the weak spots well, but weighing and judging can push people away, so put an embracing heart before judgment.", conflictStyle: "Distance forms when they discern too much or draw lines.", bondAdvice: "Add warm trust to their watchful eye, and this bond becomes one that protects each other." },
    17: { relationalNature: "They have the diligence to see things through, so together what you begin bears fruit.", loveAsPartner: "They keep the relationship faithfully, but clinging to their own way stifles, so leave room together.", conflictStyle: "Friction comes when they push through stubbornly or won't bend their method.", bondAdvice: "Recognize their quiet diligence, and this bond becomes a dependable companion." },
    18: { relationalNature: "They have the power to persuade and express in words, so beside them communication opens pleasantly.", loveAsPartner: "They fill your heart with kind words, but sharp words wound, so smooth them once more before offering.", conflictStyle: "Friction arises when words race ahead or they corner you with being right.", bondAdvice: "Trade warm words often, and this bond deepens through conversation." },
    19: { relationalNature: "They enjoy change and break through fast, so together stagnant things start moving.", loveAsPartner: "They keep the bond fresh with new stimulation, but their speed can collide, so match each other's rhythm.", conflictStyle: "You drift when they burn out unafraid of conflict or the pace doesn't match.", bondAdvice: "Tune the energy of change together, and this bond becomes a force that grows you both." },
    20: { relationalNature: "They set order and judge fairly, so beside them the relationship stays neat.", loveAsPartner: "They untangle misunderstandings with logic, but cool reason first turns it distant, so add a layer of warmth.", conflictStyle: "Distance forms when they press right and wrong and suppress feeling.", bondAdvice: "Add warmth to reason, and this bond stays clear and dependable." },
    21: { relationalNature: "They're richly sensitive and soothe the heart, so together you find comfort.", loveAsPartner: "They cradle your heart delicately, but sway with ups, downs, and anxiety, so keep a steady rhythm together.", conflictStyle: "The relationship wavers when emotions surge or anxiety builds.", bondAdvice: "Soothe the waves of feeling together, and this bond becomes one that heals you both." },
    22: { relationalNature: "Once their heart turns to you they immerse deeply, so together you feel a thick, tenacious affection.", loveAsPartner: "They stay devotedly, but leaning into obsession drains you both, so loosen your grip a little.", conflictStyle: "Friction comes when the wish to hold on turns to clinging or emotional drain grows large.", bondAdvice: "Add ease to their deep heart, and this bond lasts long and firm." },
    23: { relationalNature: "They lead from the front and draw attention, so beside them you feel dependable command.", loveAsPartner: "They lead with decisiveness, but overheating or trying to dominate tires you, so keep the ease to slow a beat.", conflictStyle: "Conflict grows when they compete for the lead or push to win.", bondAdvice: "Add care to their leading strength, and this bond becomes one that shines together." },
    24: { relationalNature: "They express brightly and draw people in, so together the mood turns radiant.", loveAsPartner: "They fill your heart splendidly, but drifting into display or scatter goes shallow, so share one thing deeply.", conflictStyle: "You drift when they lean on appearance or attention scatters.", bondAdvice: "Put sincerity into their bright charm, and this bond stays long beloved." },
    25: { relationalNature: "They add form and courtesy to raise the polish, so beside them the relationship ripens with grace.", loveAsPartner: "They build trust with courteous care, but criticism first makes it tense, so offer acknowledgment and ease first.", conflictStyle: "Tension arises when critique comes first or standards turn strict.", bondAdvice: "Add warm affirmation to their finishing eye, and this bond stays gracious for the long run." },
    26: { relationalNature: "They tie things off and move you onward, so together the relationship settles cleanly.", loveAsPartner: "They tend your heart gently, but over-weighing or delaying decisions stifles, so tie the knot together.", conflictStyle: "The flow stalls when they guard too much or postpone decisions.", bondAdvice: "Add trust to their power to conclude, and this bond leads on to a new beginning." },
  },
  "zh-CN": {
    0: { relationalNature: "总是率先打开局面、指明方向的人，在一起时停滞的事情会重新动起来。", loveAsPartner: "不吝表达、主动靠近，但要一起补上恒心，别让最初的心动冷却，才能长久。", conflictStyle: "当他心急把承诺铺得太大、无力承担时，就会产生摩擦。", bondAdvice: "把新开的事一起收尾、形成节奏，这段缘分的冲劲就会成为可靠的支撑。" },
    1: { relationalNature: "坚守标准与品格的人，在身边时关系会立起端正的界线。", loveAsPartner: "给你不易动摇的信任，但原则一旦僵成防备，温柔就减少，要一起打开心门。", conflictStyle: "当自尊受伤或界线被越过时，对话会冷冷冻结。", bondAdvice: "尊重彼此的界线，同时有意留下爱的表达，这段缘分便长久稳固。" },
    2: { relationalNature: "慢慢累积信任、扎下根来的人，在一起时关系会有稳固的根基。", loveAsPartner: "不张扬却始终守在身边，但把情绪往里憋会闷，要常常帮他把心里话说出来。", conflictStyle: "当积压的委屈一次爆发，或变化的节奏不合时，就会碰撞。", bondAdvice: "不急躁、花时间累积信任，这段缘分就会成为不动摇的支柱。" },
    3: { relationalNature: "善于主导并包容他人，在身边时能感到可靠的守护。", loveAsPartner: "有责任感地带领关系，但主导一旦变成支配就会让人喘不过气，要分享决定权。", conflictStyle: "当主导权相撞、或觉得被强加自己的方式时，冲突会变大。", bondAdvice: "尊重他带领的力量，同时保留对等的声音，这段缘分会彼此成就。" },
    4: { relationalNature: "深入洞察、能读懂本心的人，在一起时心意相通的感觉很强。", loveAsPartner: "深切分享真心，但一味揣测或猜疑会让彼此疲惫，需要冷静核实事实的习惯。", conflictStyle: "当误解未说出口的心意、或情绪走向极端时，就会碰撞。", bondAdvice: "用坦诚的对话而非猜测来对齐心意，这段缘分会比谁都更深。" },
    5: { relationalNature: "不轻易放弃、能重新站起的坚韧，在一起时是熬过艰难时期的力量。", loveAsPartner: "默默守护、修复关系，但独自扛太多会累，要一起安排休息。", conflictStyle: "当筋疲力尽时，他会关上心门，距离便产生。", bondAdvice: "以不勉强的节奏一起建立恢复的韵律，这段缘分就能长久。" },
    6: { relationalNature: "广泛探索、乐于尝新的人，在一起时世界会变宽。", loveAsPartner: "自由开朗地填满身边，但心一散就难安定，要一起立起共同的中心。", conflictStyle: "当感到被束缚、或注意力散向各处时，就会错位。", bondAdvice: "承认彼此的自由，同时留一个可以回来的位置，这段缘分便不压抑地长久。" },
    7: { relationalNature: "为你设计方向、引路的人，在身边时道路会更清晰。", loveAsPartner: "以可靠的建议带领关系，但说教在前对话就会卡住，要先学会倾听。", conflictStyle: "当建议听起来像训诫、或只固执己见时，就会碰撞。", bondAdvice: "分享一起学习而非只是教导的姿态，这段缘分会彼此成长。" },
    8: { relationalNature: "细致打磨、负责到底的人，在一起时关系会被精心地完成。", loveAsPartner: "以细腻的体贴填满心，但追求完美会逼迫自己，要接纳他本来的样子。", conflictStyle: "当敏感僵成自我检视、或把小瑕疵放大时，就会紧张。", bondAdvice: "一起为小小的完成而喜悦，这段缘分便以真心长久闪耀。" },
    9: { relationalNature: "深入自省的人，在一起时会生出回顾人生的余白。", loveAsPartner: "安静地分享深沉的心，但独自下沉就会疏远，需要一起走出去的时间。", conflictStyle: "当孤立或陷入空虚时，会从关系中远离。", bondAdvice: "尊重他独处的时间，同时守在身边，这段缘分会静静加深。" },
    10: { relationalNature: "在危机前有扭转局面的勇气，在一起时能获得转变的力量。", loveAsPartner: "以决断带领关系，但紧张与掌控一强就会累，要一起守住安全的距离。", conflictStyle: "当走向极端或试图掌控时，会生出危险的摩擦。", bondAdvice: "累积一起跨越危机的信任，这段缘分在任何变化中都稳固。" },
    11: { relationalNature: "有从头开创的力量，在一起时会打开原本没有的局面。", loveAsPartner: "很会开启令人心动的开始，但收尾偏弱，要一起补上把展开之事收束的习惯。", conflictStyle: "当急着展开、或把收尾一再推后时，就会错位。", bondAdvice: "建立把开始之事一起筑到最后的节奏，这段缘分就成为创造的力量。" },
    12: { relationalNature: "连接彼此、居中调停的人，在身边时关系会柔和地被理顺。", loveAsPartner: "很会引导和谐，却容易迁就他人而迷失自己，要帮他也守住自己的心。", conflictStyle: "当独自牺牲或回避冲突时，委屈会积累。", bondAdvice: "对他迁就的心表达感谢，这段缘分便成为彼此安心的港湾。" },
    13: { relationalNature: "确立格调与标准的人，在一起时关系会生出品格。", loveAsPartner: "以礼积累信任，但原则一僵化就会闷，要一起对新方式敞开耳朵。", conflictStyle: "当规则和方式相撞、或拒绝改变时，就会冲突。", bondAdvice: "尊重传统的同时也一起保留灵活，这段缘分便长久端正。" },
    14: { relationalNature: "善于连接、令人融洽的人，在身边时缘分的幅度会变宽。", loveAsPartner: "以亲和照亮关系，但越铺越广就会变浅，要一起把两人的结更牢固。", conflictStyle: "当注意力散向各处、或花销变大时，就会错位。", bondAdvice: "在广阔的缘分中也把彼此放在优先，这段缘分便温暖延续。" },
    15: { relationalNature: "管理资源、善于准备的人，在一起时生活的根基会更可靠。", loveAsPartner: "踏实地打理未来，但过度盘算与不安会让人闷，要一起把小小的行动落地。", conflictStyle: "当为钱和计划过度计较、或不安加剧时，就会碰撞。", bondAdvice: "一起设计并执行未来，这段缘分就成为稳定生活的伴侣。" },
    16: { relationalNature: "细致观察、照料他人的眼光，在身边时会被周到地守护。", loveAsPartner: "很会照顾弱处，但过度衡量评判会把人推远，要把包容的心放在评判之前。", conflictStyle: "当过度分辨或划清界线时，会生出距离感。", bondAdvice: "在观察的眼光里加上温暖的信任，这段缘分便成为彼此守护的关系。" },
    17: { relationalNature: "有做到底的勤勉，在一起时展开之事会结出果实。", loveAsPartner: "诚实地守护关系，但固执己见就会闷，要一起留出余地。", conflictStyle: "当固执硬推、或不肯让步方式时，就会碰撞。", bondAdvice: "认可他默默的诚实，这段缘分便成为可靠的伴。" },
    18: { relationalNature: "有以言语说服与表达的力量，在身边时沟通会畅快地打开。", loveAsPartner: "用温柔的话填满心，但话一尖锐就会成伤，要再修一遍再说出口。", conflictStyle: "当言语抢先、或用正确的话把人逼到角落时，就会摩擦。", bondAdvice: "常常交换温暖的话语，这段缘分便在对话中加深。" },
    19: { relationalNature: "乐于变化、快速突破的人，在一起时停滞之物会动起来。", loveAsPartner: "用新的刺激让关系新鲜，但速度太快就会撞，要合上彼此的节奏。", conflictStyle: "当不惧冲突而消耗、或节奏不合时，就会错位。", bondAdvice: "一起调和变化的能量，这段缘分就成为彼此成长的力量。" },
    20: { relationalNature: "确立道理、公正判断的人，在身边时关系会被理得端正。", loveAsPartner: "以逻辑善于化解误会，但冷静抢先就会显得疏远，要再叠上一层温暖。", conflictStyle: "当追问是非、把情绪压下去时，就会生出距离。", bondAdvice: "在理性里加上温柔，这段缘分便清澈而可靠地延续。" },
    21: { relationalNature: "感受力丰富、能抚慰人心的人，在一起时会得到慰藉。", loveAsPartner: "细腻地包裹你的心，但容易随起伏与不安摇摆，要一起守住稳定的节奏。", conflictStyle: "当情绪起波澜、或不安加剧时，关系会摇动。", bondAdvice: "一起安抚情绪的浪，这段缘分便成为彼此疗愈的关系。" },
    22: { relationalNature: "一旦倾心便深深投入的人，在一起时能感到浓而坚韧的情。", loveAsPartner: "献身地守护，但一偏向执着就会彼此消耗，要把手稍微放松些。", conflictStyle: "当想抓住的心变成执着、或情绪消耗过大时，就会碰撞。", bondAdvice: "在深情里加上从容，这段缘分便长久而牢固。" },
    23: { relationalNature: "站在前头、聚拢目光的力量，在身边时能感到可靠的统率。", loveAsPartner: "以决断带领关系，但过热或想支配就会累，要有放慢一拍的从容。", conflictStyle: "当争夺主导、或为求胜而硬推时，冲突会变大。", bondAdvice: "在带领的力量里加上体谅，这段缘分便成为一起发光的关系。" },
    24: { relationalNature: "明亮表达、吸引众人的魅力，在一起时气氛会变华丽。", loveAsPartner: "华丽地填满心，但流于炫耀或散漫就会变浅，要把一件事深深分享。", conflictStyle: "当偏重外表、或注意力散开时，就会错位。", bondAdvice: "在明亮的魅力里注入真心，这段缘分便长久被爱。" },
    25: { relationalNature: "具备格调与礼数、提升完成度的人，在身边时关系会有品地成熟。", loveAsPartner: "以郑重的体贴积累信任，但批评抢先就会紧绷，要先递上认可与从容。", conflictStyle: "当指正抢先、或标准变严苛时，就会紧张。", bondAdvice: "在追求完成的眼光里加上温暖的肯定，这段缘分便长久有品。" },
    26: { relationalNature: "善于打结、推你迈向下一步的人，在一起时关系会清爽地被理顺。", loveAsPartner: "轻柔地照料你的心，但过度盘算或拖延决定就会闷，要一起把结打上。", conflictStyle: "当过度戒备、或把决定一再推后时，流动就会停滞。", bondAdvice: "在收束的力量里加上信任，这段缘分便通向新的开始。" },
  },
  "zh-TW": {
    0: { relationalNature: "總是率先打開局面、指明方向的人，在一起時停滯的事情會重新動起來。", loveAsPartner: "不吝表達、主動靠近，但要一起補上恆心，別讓最初的心動冷卻，才能長久。", conflictStyle: "當他心急把承諾鋪得太大、無力承擔時，就會產生摩擦。", bondAdvice: "把新開的事一起收尾、形成節奏，這段緣分的衝勁就會成為可靠的支撐。" },
    1: { relationalNature: "堅守標準與品格的人，在身邊時關係會立起端正的界線。", loveAsPartner: "給你不易動搖的信任，但原則一旦僵成防備，溫柔就減少，要一起打開心門。", conflictStyle: "當自尊受傷或界線被越過時，對話會冷冷凍結。", bondAdvice: "尊重彼此的界線，同時有意留下愛的表達，這段緣分便長久穩固。" },
    2: { relationalNature: "慢慢累積信任、扎下根來的人，在一起時關係會有穩固的根基。", loveAsPartner: "不張揚卻始終守在身邊，但把情緒往裡憋會悶，要常常幫他把心裡話說出來。", conflictStyle: "當積壓的委屈一次爆發，或變化的節奏不合時，就會碰撞。", bondAdvice: "不急躁、花時間累積信任，這段緣分就會成為不動搖的支柱。" },
    3: { relationalNature: "善於主導並包容他人，在身邊時能感到可靠的守護。", loveAsPartner: "有責任感地帶領關係，但主導一旦變成支配就會讓人喘不過氣，要分享決定權。", conflictStyle: "當主導權相撞、或覺得被強加自己的方式時，衝突會變大。", bondAdvice: "尊重他帶領的力量，同時保留對等的聲音，這段緣分會彼此成就。" },
    4: { relationalNature: "深入洞察、能讀懂本心的人，在一起時心意相通的感覺很強。", loveAsPartner: "深切分享真心，但一味揣測或猜疑會讓彼此疲憊，需要冷靜核實事實的習慣。", conflictStyle: "當誤解未說出口的心意、或情緒走向極端時，就會碰撞。", bondAdvice: "用坦誠的對話而非猜測來對齊心意，這段緣分會比誰都更深。" },
    5: { relationalNature: "不輕易放棄、能重新站起的堅韌，在一起時是熬過艱難時期的力量。", loveAsPartner: "默默守護、修復關係，但獨自扛太多會累，要一起安排休息。", conflictStyle: "當筋疲力盡時，他會關上心門，距離便產生。", bondAdvice: "以不勉強的節奏一起建立恢復的韻律，這段緣分就能長久。" },
    6: { relationalNature: "廣泛探索、樂於嘗新的人，在一起時世界會變寬。", loveAsPartner: "自由開朗地填滿身邊，但心一散就難安定，要一起立起共同的中心。", conflictStyle: "當感到被束縛、或注意力散向各處時，就會錯位。", bondAdvice: "承認彼此的自由，同時留一個可以回來的位置，這段緣分便不壓抑地長久。" },
    7: { relationalNature: "為你設計方向、引路的人，在身邊時道路會更清晰。", loveAsPartner: "以可靠的建議帶領關係，但說教在前對話就會卡住，要先學會傾聽。", conflictStyle: "當建議聽起來像訓誡、或只固執己見時，就會碰撞。", bondAdvice: "分享一起學習而非只是教導的姿態，這段緣分會彼此成長。" },
    8: { relationalNature: "細緻打磨、負責到底的人，在一起時關係會被精心地完成。", loveAsPartner: "以細膩的體貼填滿心，但追求完美會逼迫自己，要接納他本來的樣子。", conflictStyle: "當敏感僵成自我檢視、或把小瑕疵放大時，就會緊張。", bondAdvice: "一起為小小的完成而喜悅，這段緣分便以真心長久閃耀。" },
    9: { relationalNature: "深入自省的人，在一起時會生出回顧人生的餘白。", loveAsPartner: "安靜地分享深沉的心，但獨自下沉就會疏遠，需要一起走出去的時間。", conflictStyle: "當孤立或陷入空虛時，會從關係中遠離。", bondAdvice: "尊重他獨處的時間，同時守在身邊，這段緣分會靜靜加深。" },
    10: { relationalNature: "在危機前有扭轉局面的勇氣，在一起時能獲得轉變的力量。", loveAsPartner: "以決斷帶領關係，但緊張與掌控一強就會累，要一起守住安全的距離。", conflictStyle: "當走向極端或試圖掌控時，會生出危險的摩擦。", bondAdvice: "累積一起跨越危機的信任，這段緣分在任何變化中都穩固。" },
    11: { relationalNature: "有從頭開創的力量，在一起時會打開原本沒有的局面。", loveAsPartner: "很會開啟令人心動的開始，但收尾偏弱，要一起補上把展開之事收束的習慣。", conflictStyle: "當急著展開、或把收尾一再推後時，就會錯位。", bondAdvice: "建立把開始之事一起築到最後的節奏，這段緣分就成為創造的力量。" },
    12: { relationalNature: "連接彼此、居中調停的人，在身邊時關係會柔和地被理順。", loveAsPartner: "很會引導和諧，卻容易遷就他人而迷失自己，要幫他也守住自己的心。", conflictStyle: "當獨自犧牲或迴避衝突時，委屈會積累。", bondAdvice: "對他遷就的心表達感謝，這段緣分便成為彼此安心的港灣。" },
    13: { relationalNature: "確立格調與標準的人，在一起時關係會生出品格。", loveAsPartner: "以禮積累信任，但原則一僵化就會悶，要一起對新方式敞開耳朵。", conflictStyle: "當規則和方式相撞、或拒絕改變時，就會衝突。", bondAdvice: "尊重傳統的同時也一起保留靈活，這段緣分便長久端正。" },
    14: { relationalNature: "善於連接、令人融洽的人，在身邊時緣分的幅度會變寬。", loveAsPartner: "以親和照亮關係，但越鋪越廣就會變淺，要一起把兩人的結更牢固。", conflictStyle: "當注意力散向各處、或花銷變大時，就會錯位。", bondAdvice: "在廣闊的緣分中也把彼此放在優先，這段緣分便溫暖延續。" },
    15: { relationalNature: "管理資源、善於準備的人，在一起時生活的根基會更可靠。", loveAsPartner: "踏實地打理未來，但過度盤算與不安會讓人悶，要一起把小小的行動落地。", conflictStyle: "當為錢和計劃過度計較、或不安加劇時，就會碰撞。", bondAdvice: "一起設計並執行未來，這段緣分就成為穩定生活的伴侶。" },
    16: { relationalNature: "細緻觀察、照料他人的眼光，在身邊時會被周到地守護。", loveAsPartner: "很會照顧弱處，但過度衡量評判會把人推遠，要把包容的心放在評判之前。", conflictStyle: "當過度分辨或劃清界線時，會生出距離感。", bondAdvice: "在觀察的眼光裡加上溫暖的信任，這段緣分便成為彼此守護的關係。" },
    17: { relationalNature: "有做到底的勤勉，在一起時展開之事會結出果實。", loveAsPartner: "誠實地守護關係，但固執己見就會悶，要一起留出餘地。", conflictStyle: "當固執硬推、或不肯讓步方式時，就會碰撞。", bondAdvice: "認可他默默的誠實，這段緣分便成為可靠的伴。" },
    18: { relationalNature: "有以言語說服與表達的力量，在身邊時溝通會暢快地打開。", loveAsPartner: "用溫柔的話填滿心，但話一尖銳就會成傷，要再修一遍再說出口。", conflictStyle: "當言語搶先、或用正確的話把人逼到角落時，就會摩擦。", bondAdvice: "常常交換溫暖的話語，這段緣分便在對話中加深。" },
    19: { relationalNature: "樂於變化、快速突破的人，在一起時停滯之物會動起來。", loveAsPartner: "用新的刺激讓關係新鮮，但速度太快就會撞，要合上彼此的節奏。", conflictStyle: "當不懼衝突而消耗、或節奏不合時，就會錯位。", bondAdvice: "一起調和變化的能量，這段緣分就成為彼此成長的力量。" },
    20: { relationalNature: "確立道理、公正判斷的人，在身邊時關係會被理得端正。", loveAsPartner: "以邏輯善於化解誤會，但冷靜搶先就會顯得疏遠，要再疊上一層溫暖。", conflictStyle: "當追問是非、把情緒壓下去時，就會生出距離。", bondAdvice: "在理性裡加上溫柔，這段緣分便清澈而可靠地延續。" },
    21: { relationalNature: "感受力豐富、能撫慰人心的人，在一起時會得到慰藉。", loveAsPartner: "細膩地包裹你的心，但容易隨起伏與不安搖擺，要一起守住穩定的節奏。", conflictStyle: "當情緒起波瀾、或不安加劇時，關係會搖動。", bondAdvice: "一起安撫情緒的浪，這段緣分便成為彼此療癒的關係。" },
    22: { relationalNature: "一旦傾心便深深投入的人，在一起時能感到濃而堅韌的情。", loveAsPartner: "獻身地守護，但一偏向執著就會彼此消耗，要把手稍微放鬆些。", conflictStyle: "當想抓住的心變成執著、或情緒消耗過大時，就會碰撞。", bondAdvice: "在深情裡加上從容，這段緣分便長久而牢固。" },
    23: { relationalNature: "站在前頭、聚攏目光的力量，在身邊時能感到可靠的統率。", loveAsPartner: "以決斷帶領關係，但過熱或想支配就會累，要有放慢一拍的從容。", conflictStyle: "當爭奪主導、或為求勝而硬推時，衝突會變大。", bondAdvice: "在帶領的力量裡加上體諒，這段緣分便成為一起發光的關係。" },
    24: { relationalNature: "明亮表達、吸引眾人的魅力，在一起時氣氛會變華麗。", loveAsPartner: "華麗地填滿心，但流於炫耀或散漫就會變淺，要把一件事深深分享。", conflictStyle: "當偏重外表、或注意力散開時，就會錯位。", bondAdvice: "在明亮的魅力裡注入真心，這段緣分便長久被愛。" },
    25: { relationalNature: "具備格調與禮數、提升完成度的人，在身邊時關係會有品地成熟。", loveAsPartner: "以鄭重的體貼積累信任，但批評搶先就會緊繃，要先遞上認可與從容。", conflictStyle: "當指正搶先、或標準變嚴苛時，就會緊張。", bondAdvice: "在追求完成的眼光裡加上溫暖的肯定，這段緣分便長久有品。" },
    26: { relationalNature: "善於打結、推你邁向下一步的人，在一起時關係會清爽地被理順。", loveAsPartner: "輕柔地照料你的心，但過度盤算或拖延決定就會悶，要一起把結打上。", conflictStyle: "當過度戒備、或把決定一再推後時，流動就會停滯。", bondAdvice: "在收束的力量裡加上信任，這段緣分便通向新的開始。" },
  },
};

function syCompatOverrideByIndex(index, key) {
  var idx = Number(index);
  if (!Number.isFinite(idx)) return '';
  idx = ((Math.floor(idx) % 27) + 27) % 27;
  // 4판(한국어) 인연 도감: 서버(worker/lib/saju-section/report.js)가 숙요 성향 원고 한 벌로 만든 칸을 넣어 줄 때만 쓴다(3-3c2).
  // 이 표의 옛 글(危·昴·胃·軫 오독)은 1~3판을 산 사람의 글이라 그대로 둔다. 셸은 이 함수를 넣지 않는다 — 인연 레이더 1~3판 재열람이 글자까지 같다.
  if (typeof window !== 'undefined' && typeof window.__cdSukuyoCompatTextV4 === 'function') {
    var fresh = window.__cdSukuyoCompatTextV4(idx, key);
    if (fresh) return syEnsureSentenceEnding(String(fresh).trim());
  }
  // 언어별 번역이 있으면 사용하고, 없으면 ko 원문으로 폴백(미번역 로케일 회귀 없음).
  try {
    var lang = _sajuQuantumCurrentLang();
    if (lang && lang !== 'ko' && typeof SY_MANSION_COMPAT_I18N !== 'undefined') {
      var table = SY_MANSION_COMPAT_I18N[lang] || (lang === 'zh-TW' ? SY_MANSION_COMPAT_I18N['zh-CN'] : null);
      var translated = table && table[idx] && table[idx][key];
      if (translated) return syEnsureSentenceEnding(String(translated).trim());
    }
  } catch (e) {}
  var scope = SY_MANSION_COMPAT_OVERRIDES[idx];
  if (!scope || !scope[key]) return '';
  return syEnsureSentenceEnding(String(scope[key] || '').trim());
}

function syGuardianColorByIndex(index) {
  var palette = ['은빛 달무리', '황금 달빛', '푸른 새벽빛', '장미빛 노을', '비취빛 바람'];
  var n = Number(index);
  if (!Number.isFinite(n)) return palette[0];
  return palette[((Math.floor(n) % palette.length) + palette.length) % palette.length];
}

function syGuardianPlaceByIndex(index) {
  var places = ['고요한 호숫가', '달빛 정원', '별빛 서재', '새벽 산책길', '따뜻한 창가'];
  var n = Number(index);
  if (!Number.isFinite(n)) return places[0];
  return places[((Math.floor(n) % places.length) + places.length) % places.length];
}

/**
 * 무료 화면(대시보드·관계 미니맵·오늘의 처방·수호)이 쓰는 기본 해석.
 * 본성 심화 해석의 유료 본문(달빛 성향·관계 탭·연애·돈과 일·감정 리듬)은 서버
 * (worker/lib/saju-section/paid-nature-deep-dive.src.js, sukuyo-nature-deep-dive)가 만든다.
 * @typedef {Object} SukuyoBasicReading
 * @property {{title:string,subtitle:string,mansionLabel:string,moonLabel:string}} hero
 * @property {Array<{label:string,value:string,tone:string,note:string}>} summaryCards
 * @property {Array<{label:string,han:string,essence:string,light:string,shadow:string,guide:string,tone:string}>} relationMiniMap
 * @property {{moon:any,insight:string,ritual:any,overall:number,relations:number,love:number,wealth:number,message:string,action:string,avoid:string,luckyColor:string,luckyPlace:string}} dailyPrescription
 * @property {{name:string,emoji:string,color:string,place:string,action:string,mantra:string}} guardian
 */

/**
 * @param {any} canonicalData
 * @param {any} sData
 * @param {any} daily
 * @param {{name?:string,emoji?:string}=} guardian
 * @returns {SukuyoBasicReading|null}
 */
function syBuildBasicReading(canonicalData, sData, daily, guardian) {
  if (!sData || !daily) return null;

  var natal = canonicalData && canonicalData.natalSukuyo ? canonicalData.natalSukuyo : {};
  var traits = sData.traits || {};
  var moon = daily.moon || { emoji: '🌙', label: _sajuQuantumText("sq_7378_prop_label"), desc: '' };
  var coreTokens = syCanonicalTokenize(traits.core || traits.desc, '고요하지만 오래가는 빛을 가진 별입니다.');
  var hiddenTokens = syCanonicalTokenize(traits.hidden || traits.desc, '조용한 시간에 감정 리듬이 더 또렷해집니다.');
  var karmaTokens = syCanonicalTokenize(traits.karma || traits.love, '좋은 인연은 작은 배려에서 자라납니다.');
  var relationTokens = syCanonicalList(canonicalData && canonicalData.sukuyoAttributes && canonicalData.sukuyoAttributes.relationshipStyle, []);
  var recoveryTokens = syCanonicalList(canonicalData && canonicalData.sukuyoAttributes && canonicalData.sukuyoAttributes.recoveryPattern, []);
  var ritual = daily.ritual || { color: '#c0a060', food: '따뜻한 차', action: '심호흡 10번' };
  var mansionLabel = sData.mansion || ((natal.nameKo || '미상') + '宿(' + (natal.nameHan || '?') + ')');
  var relationDirection = syComposeFromTokens(relationTokens.length ? relationTokens : karmaTokens, '배려와 경계를 함께 지킬수록 인연이 깊어집니다.');
  var recoveryKeyword = syFirstToken(recoveryTokens, syFirstToken(syCanonicalTokenize(ritual.action, '호흡'), '호흡'));
  var guardianName = guardian && guardian.name ? guardian.name : '달빛 지표';
  var guardianEmoji = guardian && guardian.emoji ? guardian.emoji : '✨';
  var guardianColor = syGuardianColorByIndex(sData.mansionIdx);
  var guardianPlace = syGuardianPlaceByIndex(sData.mansionIdx);

  var reading = {
    hero: {
      title: _sajuQuantumText("sq_7444_prop_title"),
      subtitle: _sajuQuantumText("sq_7445_prop_subtitle"),
      mansionLabel: mansionLabel,
      moonLabel: moon.label || '달빛 흐름'
    },
    summaryCards: [
      { label: _sajuQuantumText("sq_7450_prop_label"), value: mansionLabel, tone: '타고난 별', note: syComposeFromTokens(coreTokens, '당신의 중심성이 오늘의 방향을 정합니다.') },
      { label: _sajuQuantumText("sq_7451_prop_label"), value: syFirstToken(coreTokens, '고요한 집중형'), tone: syScoreBand(daily.overall), note: syComposeFromTokens(hiddenTokens, '내면의 리듬을 지키면 안정이 커집니다.') },
      { label: _sajuQuantumText("sq_7452_prop_label"), value: relationDirection, tone: syScoreBand(daily.relations), note: syComposeFromTokens(karmaTokens, '가까운 관계에서 따뜻한 말 한마디가 큰 힘이 됩니다.') },
      { label: _sajuQuantumText("sq_7453_prop_label"), value: recoveryKeyword, tone: syScoreBand(daily.love), note: syComposeFromTokens(recoveryTokens, '무리하지 않는 회복 루틴이 감정 균형을 지켜줍니다.') }
    ],
    relationMiniMap: [
      {
        label: _sajuQuantumText("sq_7471_prop_label"),
        han: '榮親',
        essence: '서로를 살리고 돌보는 번영과 보호의 인연입니다.',
        light: '응원, 신뢰, 생활의 안정감이 자연스럽게 자라납니다.',
        shadow: '편안함이 의존으로 흐르면 경계가 흐려질 수 있습니다.',
        guide: '고마움과 개인 시간을 함께 지키면 오래 빛납니다.',
        tone: 'bloom'
      },
      {
        label: _sajuQuantumText("sq_7480_prop_label"),
        han: '業胎',
        essence: '전생의 숙제처럼 반복되는 배움과 성장의 인연입니다.',
        light: '같은 과제를 마주하며 서로의 성숙을 빠르게 깨웁니다.',
        shadow: '책임을 떠넘기거나 구원하려 들면 피로가 누적됩니다.',
        guide: '역할, 약속, 부담의 선을 분명히 나누어야 합니다.',
        tone: 'karma'
      },
      {
        label: _sajuQuantumText("sq_7489_prop_label"),
        han: '友衰',
        essence: '친구 같은 위로와 섬세한 정서 교감의 인연입니다.',
        light: '취향, 대화, 쉼의 리듬이 맞아 마음을 부드럽게 풉니다.',
        shadow: '불편한 말을 미루면 서운함이 조용히 깊어집니다.',
        guide: '다정함 안에서도 현실 문제를 제때 말해야 합니다.',
        tone: 'moon'
      },
      {
        label: _sajuQuantumText("sq_7498_prop_label"),
        han: '成危',
        essence: '서로 다른 관점이 현실의 성취를 자극하는 인연입니다.',
        light: '일, 목표, 생활 기반을 함께 다룰 때 서로의 부족한 면을 보완합니다.',
        shadow: '속도와 판단 기준이 어긋나면 가까이 있어도 거리감이 생길 수 있습니다.',
        guide: '역할, 기대치, 결정권을 먼저 나누면 긴장이 성장 동력으로 바뀝니다.',
        tone: 'axis'
      },
      {
        label: _sajuQuantumText("sq_7507_prop_label"),
        han: '安壞',
        essence: '강한 끌림과 흔들림이 동시에 오는 각성의 인연입니다.',
        light: '오래 묵은 패턴을 깨고 변화를 시작하게 만듭니다.',
        shadow: '자극이 집착과 상처로 번지면 서로를 소모시킵니다.',
        guide: '감정 냉각 시간과 경계선을 관계의 의식처럼 정하세요.',
        tone: 'storm'
      },
      {
        label: '명',
        han: '命',
        essence: '서로를 거울처럼 비추는 동질감의 인연입니다.',
        light: '말하지 않아도 비슷한 결을 알아보고 빠르게 편안해집니다.',
        shadow: '같은 약점이 반복되면 관계가 제자리에서 맴돌 수 있습니다.',
        guide: '닮은 점을 확인한 뒤 서로 다른 역할을 의식적으로 맡으세요.',
        tone: 'mirror'
      }
    ],
    dailyPrescription: {
      moon: moon,
      insight: daily.insight || '',
      ritual: ritual,
      overall: daily.overall,
      relations: daily.relations,
      love: daily.love,
      wealth: daily.wealth,
      message: syComposeFromTokens(syCanonicalTokenize(daily.insight, '오늘은 감정의 속도를 한 템포 낮추면 흐름이 좋아집니다.'), '오늘은 감정의 속도를 한 템포 낮추면 흐름이 좋아집니다.'),
      action: ritual.action || '심호흡 10번',
      avoid: syFirstToken(syCanonicalTokenize(traits.hidden, '서둘러 결론 내리기'), '서둘러 결론 내리기'),
      luckyColor: ritual.color || '#c0a060',
      luckyPlace: syGuardianPlaceByIndex(sData.mansionIdx)
    },
    guardian: {
      name: guardianName,
      emoji: guardianEmoji,
      color: guardianColor,
      place: guardianPlace,
      action: ritual.action || '심호흡 10번',
      mantra: traits.mantra || '오늘의 한 걸음이 내일의 별빛이 됩니다.'
    }
  };

  return reading;
}

function syNormalizeRelationMiniMapLabel(label) {
  var raw = String(label == null ? '' : label).replace(/\s+/g, '');
  if (!raw) return '';
  if (raw.indexOf('중화') >= 0 || raw.indexOf('中和') >= 0) return '중화';
  if (raw.indexOf('영친') >= 0 || raw.indexOf('榮親') >= 0 || raw.indexOf('栄親') >= 0) return '영친';
  if (raw.indexOf('업태') >= 0 || raw.indexOf('業胎') >= 0) return '업태';
  if (raw.indexOf('우쇠') >= 0 || raw.indexOf('友衰') >= 0) return '우쇠';
  if (raw.indexOf('성위') >= 0 || raw.indexOf('위성') >= 0 || raw.indexOf('成危') >= 0 || raw.indexOf('危成') >= 0) return '성위';
  if (raw.indexOf('안괴') >= 0 || raw.indexOf('安壞') >= 0) return '안괴';
  if (raw.indexOf('명') >= 0 || raw.indexOf('命') >= 0) return '명';
  return raw;
}

function syDisplayRelationMiniMapLabel(label, normalized) {
  var raw = String(label == null ? '' : label).trim();
  return raw.replace(/\s+/g, '').indexOf('中和') >= 0 ? '중화' : (normalized || raw);
}

function syRenderRelationMiniMapCard(reading, options) {
  var nodes = reading && Array.isArray(reading.relationMiniMap) ? reading.relationMiniMap : [];
  if (!nodes.length) return '';
  var opts = options || {};
  var activeLabel = syNormalizeRelationMiniMapLabel(opts.activeLabel || '');
  var activeDisplayLabel = syDisplayRelationMiniMapLabel(opts.activeLabel || '', activeLabel);
  var hasActiveNode = activeLabel && nodes.some(function(node) {
    return syNormalizeRelationMiniMapLabel(node.label) === activeLabel;
  });
  var embedded = !!opts.embedded;
  var inline = !!opts.inline;
  var title = activeLabel ? '계산된 관계 유형 해설' : '관계 유형 사전';
  var desc = activeLabel
    ? (hasActiveNode
      ? '이번 궁합에서 확인된 관계 유형을 밝게 표시했습니다. 나머지 유형은 숙요 관계 구조를 비교해 보는 참고 사전입니다.'
      : '이번 궁합의 관계 유형은 ' + activeDisplayLabel + '입니다. 어느 한쪽으로 치우치지 않는 조율의 결로 비춥니다.')
    : '상대 입력 전에는 관계 유형의 의미를 미리 보는 안내입니다. 궁합 결과가 나오면 해당 유형이 강조됩니다.';
  var wrapperOpen = embedded
    ? '<section class="sy-relation-guide-card sy-relation-guide-card--embedded" data-sy-relation-guide-map="result" data-active-relation="' + syCanonicalEsc(activeLabel) + '">'
    : (inline
      ? '<section class="sy-relation-guide-inline" id="syRelationGuideMap" data-sy-relation-guide-map="basic" data-active-relation="' + syCanonicalEsc(activeLabel) + '">'
      : '<div class="sy-card sy-relation-guide-card" id="syRelationGuideMap" data-sy-relation-guide-map="basic" data-active-relation="' + syCanonicalEsc(activeLabel) + '">');
  var wrapperClose = (embedded || inline) ? '</section>' : '</div>';

  return wrapperOpen
    + '<div class="sy-relation-guide-head">'
    + '<div><div class="sy-relation-guide-eyebrow">관계 유형 안내</div>'
    + '<h4>' + syCanonicalEsc(title) + '</h4></div>'
    + '<span class="sy-relation-guide-badge">' + syCanonicalEsc(activeDisplayLabel || '관계 유형 사전') + '</span>'
    + '</div>'
    + '<p class="sy-relation-guide-desc" data-sy-relation-guide-copy>' + syCanonicalEsc(desc) + '</p>'
    + '<div class="sy-mini-grid sy-relation-guide-grid">'
    + nodes.map(function(node) {
      var nodeKey = syNormalizeRelationMiniMapLabel(node.label);
      var isActive = activeLabel && nodeKey === activeLabel;
      return '<article class="sy-mini-node sy-relation-node' + (isActive ? ' is-active' : '') + '" data-tone="' + syCanonicalEsc(node.tone) + '" data-sy-relation-node="' + syCanonicalEsc(nodeKey) + '">'
        + '<div class="sy-mini-head"><strong>' + syCanonicalEsc(node.label) + '</strong><span>' + syCanonicalEsc(node.han) + '</span></div>'
        + '<p class="sy-mini-essence">' + syCanonicalEsc(node.essence) + '</p>'
        + '<dl>'
        + '<div><dt>빛으로 쓰일 때</dt><dd>' + syCanonicalEsc(node.light) + '</dd></div>'
        + '<div><dt>그림자로 흐를 때</dt><dd>' + syCanonicalEsc(node.shadow) + '</dd></div>'
        + '<div><dt>다루는 법</dt><dd>' + syCanonicalEsc(node.guide) + '</dd></div>'
        + '</dl>'
        + '</article>';
    }).join('')
    + '</div>'
    + wrapperClose;
}

function syHighlightRelationMiniMap(relationLabel) {
  var activeLabel = syNormalizeRelationMiniMapLabel(relationLabel || '');
  if (!activeLabel || typeof document === 'undefined') return;
  var activeDisplayLabel = syDisplayRelationMiniMapLabel(relationLabel || '', activeLabel);
  document.querySelectorAll('[data-sy-relation-guide-map]').forEach(function(map) {
    map.setAttribute('data-active-relation', activeLabel);
    var badge = map.querySelector('.sy-relation-guide-badge');
    if (badge) badge.textContent = activeDisplayLabel;
    var copy = map.querySelector('[data-sy-relation-guide-copy]');
    var hasActiveNode = false;
    map.querySelectorAll('[data-sy-relation-node]').forEach(function(node) {
      var isActive = node.getAttribute('data-sy-relation-node') === activeLabel;
      node.classList.toggle('is-active', isActive);
      if (isActive) hasActiveNode = true;
    });
    if (copy) {
      copy.textContent = hasActiveNode
        ? '방금 계산된 궁합의 관계 유형은 ' + activeDisplayLabel + '입니다. 밝게 표시된 항목에서 이 관계가 어떤 방식으로 작동하는지 확인하세요.'
        : '방금 계산된 궁합의 관계 유형은 ' + activeDisplayLabel + '입니다. 어느 한쪽으로 치우치지 않는 조율의 결로 비춥니다.';
    }
  });
}

function syRenderCanonicalDashboard(canonicalPayload, reading) {
  var canonical = canonicalPayload && canonicalPayload.canonical ? canonicalPayload.canonical : canonicalPayload;
  if (!canonical || !canonical.natalSukuyo) return '';

  var birth = canonical.profile && canonical.profile.birth ? canonical.profile.birth : {};
  var natalInfo = canonical.natalSukuyo || {};
  var phase = canonical.lunarPhase || {};
  var attrs = canonical.sukuyoAttributes || {};
  var calcMeta = canonical.calculationMeta || {};
  var validation = canonical.validation || {};

  var mansionLabel = (natalInfo.nameKo || '미상') + '宿(' + (natalInfo.nameHan || '?') + ')';
  var lunarDate = birth.lunarDate || '미확인';
  var rawDisplayIndex = Number(natalInfo.displayIndex);
  var rawMansionIndex = Number(natalInfo.index);
  var indexText = Number.isFinite(rawDisplayIndex)
    ? String(rawDisplayIndex)
    : (Number.isFinite(rawMansionIndex) ? String(rawMansionIndex + 1) : '미확인');
  var directionText = natalInfo.direction || '미확인';
  var elementText = natalInfo.element || '미확인';
  var phaseLabel = phase.phaseName || '미확인';
  var illum = phase.rhythmLight || (phase.illumination == null ? '미확인' : String(phase.illumination) + '%');
  var angle = phase.rhythmPosition || (phase.elongationAngle == null ? '미확인' : String(phase.elongationAngle) + '도');
  var waxingRaw = phase.waxingOrWaning || '미확인';
  var waxing = waxingRaw === 'waxing' ? '차오름' : (waxingRaw === 'waning' ? '기울음' : waxingRaw);
  var phaseCycle = phase.cycle || '미확인';
  var yinYangFlow = phase.yinYangFlow || '미확인';
  var interpretationKey = phase.interpretationKey || '미확인';
  var calcSource = calcMeta.calendarSource || canonical.calendarSource || '미확인';
  var methodVersion = calcMeta.methodVersion || canonical.methodVersion || '미확인';

  var relationshipRhythm = syCanonicalList(attrs.relationshipStyle, '관계 성향 정보 없음');
  var careerRhythm = syCanonicalList(attrs.careerStyle, '커리어 성향 정보 없음');
  var wealthRhythm = syCanonicalList(attrs.wealthStyle, '돈 습관 정보 없음');
  var recoveryRhythm = syCanonicalList(attrs.recoveryPattern, '회복 패턴 정보 없음');
  var temperament = syCanonicalList(attrs.temperament, '기질 정보 없음');
  var keywords = syCanonicalList(natalInfo.keywords, '핵심 키워드 정보 없음');
  var integratedSummaryCards = reading && Array.isArray(reading.summaryCards)
    ? reading.summaryCards.filter(function(cardItem) {
      return cardItem && cardItem.label !== '나의 본명숙';
    })
    : [];
  var integratedHeroSubtitle = reading && reading.hero && reading.hero.subtitle
    ? String(reading.hero.subtitle)
    : '태어난 날의 본명숙으로 성향, 인연, 감정 리듬을 읽어드립니다.';
  var integratedMoonLabel = reading && reading.hero && reading.hero.moonLabel
    ? String(reading.hero.moonLabel)
    : '참고 리듬';
  var integratedGuardianLabel = reading && reading.guardian
    ? String(reading.guardian.name || '달빛 지표')
    : '달빛 지표';
  var renderTagList = function (items) {
    return items.map(function (item) {
      return '<span class="sy-canon-chip">' + syCanonicalEsc(item) + '</span>';
    }).join('');
  };

  var renderBulletList = function (items) {
    return '<ul class="sy-canon-list">' + items.map(function (item) {
      return '<li>' + syCanonicalEsc(item) + '</li>';
    }).join('') + '</ul>';
  };

  var validationMsg = '';
  if (Array.isArray(validation.missingFields) && validation.missingFields.length) {
    validationMsg = '<div class="sy-canon-validation">⚠️ 일부 계산값이 누락되었습니다: ' + syCanonicalEsc(validation.missingFields.join(', ')) + '</div>';
  }

  return ''
    + '<div class="sy-card sy-canon-card" id="syCanonicalDashboard" data-sy-personal-moon-hero="20260605-sukuyo-personal-hero">'
    + '<div class="sy-canon-hero">'
    + '<div class="sy-canon-hero-copy">'
    + '<div class="sy-canon-overline">기본 숙요점 · 27숙 기준</div>'
    + '<h4>월하의 기본 숙요점</h4>'
    + '<p>' + syCanonicalEsc(integratedHeroSubtitle) + '</p>'
    + '<div class="sy-canon-hero-row">'
    + '<span class="sy-canon-pill">본명숙 ' + syCanonicalEsc(mansionLabel) + '</span>'
    + '<span class="sy-canon-pill">27숙 순번 ' + syCanonicalEsc(indexText) + '/27</span>'
    + '<span class="sy-canon-pill">오늘 참고 리듬 ' + syCanonicalEsc(phaseLabel) + '</span>'
    + '<span class="sy-canon-pill">' + syCanonicalEsc(integratedMoonLabel) + '</span>'
    + '<span class="sy-canon-pill">월하의 숙요 동물 ' + syCanonicalEsc(integratedGuardianLabel) + '</span>'
    + '</div>'
    + '</div>'
    + '<div class="sy-canon-moon-stage" aria-hidden="true">'
    + '<div class="sy-canon-moon-orbit"><span></span><i></i><b></b></div>'
    + '<div class="sy-canon-moon-core">' + syCanonicalMoonSvg(phase, phaseLabel) + '</div>'
    + '<div class="sy-canon-moon-label">' + syCanonicalEsc(phaseLabel) + '</div>'
    + '<div class="sy-canon-moon-illum">' + syCanonicalEsc(illum) + '</div>'
    + '</div>'
    + '</div>'
    + validationMsg
    + '<p class="sy-canon-footnote">달빛 위에 굳어진 본명숙의 골격은 27숙으로 흐릅니다. 관계와 금전, 오늘의 리듬은 흐름의 신호로 이어지는 참조 해석입니다.</p>'
    + '<div class="sy-canon-tabs" role="tablist" aria-label="' + _sajuQuantumText("sq_7774_attr_aria_label") + '">'
    + '<button type="button" class="sy-canon-tab active" id="syCanonTabOverview" role="tab" aria-selected="true" aria-controls="syCanonPanelOverview" data-sycanon="overview">기본 요약</button>'
    + '<button type="button" class="sy-canon-tab" id="syCanonTabRhythm" role="tab" aria-selected="false" aria-controls="syCanonPanelRhythm" data-sycanon="rhythm">성향·생활 패턴</button>'
    + '<button type="button" class="sy-canon-tab" id="syCanonTabMoon" role="tab" aria-selected="false" aria-controls="syCanonPanelMoon" data-sycanon="moon">참고 리듬</button>'
    + '</div>'
    + '<div class="sy-canon-panel active" id="syCanonPanelOverview" role="tabpanel" aria-labelledby="syCanonTabOverview" data-sycanon-panel="overview">'
    + '<div class="sy-canon-grid">'
    + '<div class="sy-canon-kv"><span>본명숙</span><strong>' + syCanonicalEsc(mansionLabel) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>27숙 순번</span><strong>' + syCanonicalEsc(indexText) + ' / 27</strong></div>'
    + '<div class="sy-canon-kv"><span>음력 생일</span><strong>' + syCanonicalEsc(lunarDate) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>방향 / 속성</span><strong>' + syCanonicalEsc(directionText + ' / ' + elementText) + '</strong></div>'
    + '</div>'
    + (integratedSummaryCards.length
      ? '<div class="sy-canon-brief-grid">' + integratedSummaryCards.map(function(cardItem) {
        return '<article class="sy-canon-brief-item">'
          + '<div class="sy-canon-brief-label">' + syCanonicalEsc(cardItem.label) + '</div>'
          + '<div class="sy-canon-brief-value">' + syCanonicalEsc(cardItem.value) + '</div>'
          + '<div class="sy-canon-brief-note">' + syCanonicalEsc(cardItem.note) + '</div>'
          + '</article>';
      }).join('') + '</div>'
      : '')
    + '<div class="sy-canon-chip-row">' + renderTagList(temperament) + '</div>'
    + '<div class="sy-canon-chip-row">' + renderTagList(keywords) + '</div>'
    + '<p class="sy-canon-footnote">계산 기준: 태어난 날의 음력 날짜를 월숙표에서 세어 본명숙을 정합니다. 태어난 시각은 쓰지 않습니다. 예전에는 달 위치로 정했기 때문에 그때 본 숙과 다를 수 있고, 이미 받은 결과는 그대로 보관됩니다.</p>'
    + '</div>'
    + '<div class="sy-canon-panel" id="syCanonPanelRhythm" role="tabpanel" aria-labelledby="syCanonTabRhythm" data-sycanon-panel="rhythm">'
    + '<div class="sy-canon-rhythm-grid">'
    + '<article><h5>관계 성향</h5>' + renderBulletList(relationshipRhythm) + '</article>'
    + '<article><h5>일 성향</h5>' + renderBulletList(careerRhythm) + '</article>'
    + '<article><h5>돈 습관</h5>' + renderBulletList(wealthRhythm) + '</article>'
    + '<article><h5>회복 리듬</h5>' + renderBulletList(recoveryRhythm) + '</article>'
    + '</div>'
    + '</div>'
    + '<div class="sy-canon-panel" id="syCanonPanelMoon" role="tabpanel" aria-labelledby="syCanonTabMoon" data-sycanon-panel="moon">'
    + '<div class="sy-canon-grid">'
    + '<div class="sy-canon-kv"><span>오늘 참고 리듬</span><strong>' + syCanonicalEsc(phaseLabel) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>상징 밝기</span><strong>' + syCanonicalEsc(illum) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>상징 위치</span><strong>' + syCanonicalEsc(angle) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>리듬 흐름</span><strong>' + syCanonicalEsc(waxing) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>주기 해석</span><strong>' + syCanonicalEsc(phaseCycle) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>음양 흐름</span><strong>' + syCanonicalEsc(yinYangFlow) + '</strong></div>'
    + '<div class="sy-canon-kv"><span>참고 키</span><strong>' + syCanonicalEsc(interpretationKey) + '</strong></div>'
    + '</div>'
    + '</div>'
    + '</div>';
}

function syRenderSukuyoNatureDeepDiveLockCard(feature) {
  var priceLabel = syPaidPriceLabel(feature);
  var teaserLabels = ['천성의 빛', '달의 이면', '인연의 궤도', '수호의 문장', '일상 적용', '기운·성장', '달빛 성향', '관계 해석', '연애 성향', '돈 습관·일', '감정 리듬'];
  return '<div class="sy-card sy-nature-lock-card" data-sy-paid-feature="' + syCanonicalEsc(feature.key) + '">'
    + '<div class="sy-paid-card-head">'
    +   '<div>'
    +     '<div class="sy-paid-kicker">달빛 심화 리포트 · ' + priceLabel + '</div>'
    +     '<h4 class="sy-nature-lock-title">본성 심화 해석</h4>'
    +   '</div>'
    +   '<span class="sy-paid-status" data-sy-nature-deep-dive-status-pill>6종 카드 잠금</span>'
    + '</div>'
    + '<div data-crafted-static-offer="sukuyo-nature-deep-dive"></div>'
    + syHanbiGuide('겉으로 드러나는 강점과 그 뒤에서 지치는 마음을 함께 읽어 드릴게요. 당신에게 맞는 관계의 간격과 일상의 작은 습관을 살펴보세요.')
    + '<p class="sy-nature-lock-copy">본명숙의 천성·이면·인연·수호 문장까지 6개 탭으로 풀어내는 심화 해설과, 달빛 성향·관계 해석·연애 성향·돈 습관 및 일 성향·감정 리듬 카드를 한 번에 엽니다.</p>'
    + '<div class="sy-nature-lock-chip-wrap">'
    +   teaserLabels.map(function(label) {
          return '<span class="sy-moon-chip sy-nature-lock-chip"><span class="sy-moon-chip-dot"></span>' + syCanonicalEsc(label) + '</span>';
        }).join('')
    + '</div>'
    + '<button type="button" class="sy-nature-lock-cta" data-honey-cash-key="sukuyo-nature-deep-dive" data-sy-nature-deep-dive-unlock>본성 심화 해석 열기 · ' + priceLabel + '</button>'
    + '</div>';
}

function syBindSukuyoNatureDeepDiveInteractions(host) {
  if (!host) return;
  host.querySelectorAll('.sy-gauge-fill').forEach(function(bar) { bar.style.width = bar.getAttribute('data-target'); });
  host.querySelectorAll('.sy-talent-fill').forEach(function(bar) { bar.style.width = bar.getAttribute('data-target'); });
  host.querySelectorAll('.sy-rel-tab').forEach(function(btn) {
    if (btn.__syRelTabBound) return;
    btn.__syRelTabBound = true;
    btn.addEventListener('click', function() {
      var tabKey = btn.getAttribute('data-rel-tab');
      host.querySelectorAll('.sy-rel-tab').forEach(function(b) { b.classList.remove('active'); });
      host.querySelectorAll('.sy-rel-panel').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      var panel = host.querySelector('[data-rel-panel="' + tabKey + '"]');
      if (panel) panel.classList.add('active');
    });
  });
  host.querySelectorAll('.sy-ntab').forEach(function(btn) {
    if (btn.__syNTabBound) return;
    btn.__syNTabBound = true;
    btn.addEventListener('click', function() {
      var tabKey = btn.getAttribute('data-ntab');
      var panelRoot = btn.closest('.sy-card');
      if (!panelRoot) return;
      panelRoot.querySelectorAll('.sy-ntab').forEach(function(b) { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      panelRoot.querySelectorAll('.sy-natal-panel').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      var panel = panelRoot.querySelector('#sy-panel-' + tabKey);
      if (panel) panel.classList.add('active');
    });
  });
}

function syArchiveNatureDeepDive(host, sData, dailyFlow, lunarObj) {
  var tr = (sData && sData.traits) || {};
  var daily = null;
  try { daily = dailyFlow || (lunarObj ? getDailyKarmicGuidance(lunarObj, sData.mansion) : null); } catch (_) {}
  sySaveSukuyoResultArchive('nature-deep-dive', {
    facts: {
      myMansion: syArchiveFactText(String((sData && sData.mansion) || '')),
      moonTone: syArchiveFactText(daily && daily.moon && daily.moon.label ? String(daily.moon.label) : ''),
      mantra: syArchiveFactText(String(tr.mantra || '')),
      // 일상 적용 탭은 그날의 달 흐름으로 바뀐다 — 어느 날 본 글인지 함께 남긴다.
      dailyDate: syTodayKey()
    },
    sections: syArchiveCardSections(host, '.sy-card', 'h4')
  });
}

// 사주 계산 스냅샷(__cdSajuSectionInput)이 없을 때 서버에 보낼 출생 순간(양력·표준시). 프로필이 있으면 서버는 카드의 생년월일만 쓴다.
function syNatureDeepDiveFallbackBirth(lunarObj) {
  var moment = sySukuyoMomentFromBirth(lunarObj);
  if (!moment) return null;
  var p2 = function (n) { return String(n).padStart(2, '0'); };
  var unknown = !!(window._astroBirth && window._astroBirth.unknownHour);
  return {
    birth: { date: moment.year + '-' + p2(moment.month) + '-' + p2(moment.day), calType: 'solar', hour: moment.hour, minute: moment.minute, timeKnown: !unknown },
    place: { longitude: moment.longitude, latitude: moment.latitude, baseTzOffset: moment.timezoneOffset }
  };
}

function syBindSukuyoNatureDeepDiveUnlock(sData, reading, dailyFlow, lunarObj) {
  // 본문은 서버(/api/saju/section, sukuyo-nature-deep-dive)가 해금을 확인하고 출생 정보로 본명숙을 다시 계산해 만든다.
  // options.archive === false 는 잠금 해제 이벤트로 다시 그릴 때다(결제 직후가 아니므로 저장하지 않는다).
  function revealNatureDeepDive(options) {
    var host = document.getElementById('syNatureDeepDiveHost');
    if (!host) return;
    var client = window.CdSajuSectionClient;
    if (!client || typeof client.loadNatureDeepDive !== 'function') {
      host.innerHTML = '<div class="sy-card" role="status">본성 심화 해석을 불러오지 못했어요. 새로고침 후 다시 열어 주세요.</div>';
      return;
    }
    var archive = !(options && options.archive === false);
    var fallback = syNatureDeepDiveFallbackBirth(lunarObj) || {};
    client.loadNatureDeepDive(host, {
      birth: fallback.birth, place: fallback.place,
      onDelivered: function () {
        syBindSukuyoNatureDeepDiveInteractions(host);
        try {
          if (window._syLastCompat && window._syLastCompat.relationType && typeof syHighlightRelationMiniMap === 'function') {
            syHighlightRelationMiniMap(window._syLastCompat.relationType);
          }
        } catch (_) {}
        if (archive) {
          try { syArchiveNatureDeepDive(host, sData, dailyFlow, lunarObj); } catch (_) {}
        }
      }
    });
  }
  // 결제 후 리다이렉트 복귀는 이 클로저를 잃으므로, 렌더할 때마다 최신 것을 전역에 걸어 둔다.
  // 🔴 아래 early return 앞에 둔다 — 뒤에 두면 재바인딩이 없는 렌더에서 재개가 코어를 못 찾는다.
  window._syRevealNatureDeepDiveCore = revealNatureDeepDive;
  // 이미 해금된 채로 그린 화면은 자리표시만 있다 — 서버 본문을 바로 받는다.
  if (document.querySelector('[data-sy-nature-deep-dive-pending]')
    && syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.natureDeepDive.key)) {
    revealNatureDeepDive({ archive: false });
  }
  var button = document.querySelector('[data-sy-nature-deep-dive-unlock]');
  if (!button || button.__syNatureDeepDiveBound) return;
  button.__syNatureDeepDiveBound = true;
  button.addEventListener('click', function() {
    if (!sData || !reading) return;
    syRequirePaidSukuyoFeature(SY_PAID_FEATURES.natureDeepDive, function() {
      syMarkPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.natureDeepDive.key);
      revealNatureDeepDive();
    }, syBuildUnlockResumeDescriptor(SY_NATURE_DEEP_DIVE_RESUME_KIND, 'openSukuyoModal'));
  });
}

/* ── 숙요 한 벌 원고(4판, 3-3b3) ──────────────────────────────────
 * 무료 본명숙 결과와 27숙 도감의 성향 글을 LLM 상담·본성 심화 4판과 같은 원고(숙요 성향 프로필 2판)로 바꾼다.
 * 🔴 calcSukuyoData 의 baseData·professionalSukuyoTraits 표는 고치지 않는다. extract-saju-section-runtime 이 그 표를
 *    유료 본성 심화 1판에 묶으므로, 고치면 산 사람의 1판 글이 바뀐다(1판 해시 시험이 막는다). 옛 표는 4판 전 화면과 1판 몫이다.
 * 원고는 lib/sukuyo/temperament-shell.mjs 를 묶은 js/core/sukuyo-temperament.generated.js(전역 SukuyoTemperament)로 지연 로드한다.
 * 판: 무료 화면은 저장본 없이 매번 다시 그리므로 시각으로 고른다(3-1b·3-1c 와 같은 규칙, 4판 startsAt 뒤에만).
 * 한국어 화면만 바꾸고, 번들이 없거나 늦거나 실패하면 옛 글 그대로다. */
var SY_TEMPERAMENT_SRC = '/js/core/sukuyo-temperament.generated.js?v=build-ea23397ca080';
var SY_TEMPERAMENT_WAIT_MS = 3000;
var _syTemperamentLoad = null;
var _syTemperamentGaveUp = false;
function sySukuyoTemperamentWanted() {
  return _sajuQuantumCurrentLang() === 'ko';
}
function syLoadSukuyoTemperament() {
  if (window.SukuyoTemperament) return Promise.resolve(window.SukuyoTemperament);
  if (_syTemperamentLoad) return _syTemperamentLoad;
  _syTemperamentLoad = new Promise(function (resolve, reject) {
    var script = document.createElement('script');
    script.src = SY_TEMPERAMENT_SRC;
    script.async = true;
    script.onload = function () { if (window.SukuyoTemperament) resolve(window.SukuyoTemperament); else reject(new Error('SukuyoTemperament missing')); };
    script.onerror = function () { reject(new Error('SukuyoTemperament load failed')); };
    (document.head || document.documentElement).appendChild(script);
  }).catch(function (error) { _syTemperamentGaveUp = true; throw error; });
  return _syTemperamentLoad;
}
/** 번들을 받는 중이면 true(그리는 쪽이 잠깐 기다린다). 받았거나, 실패했거나, 기다림을 넘겼거나, 한국어가 아니면 false. */
function sySukuyoTemperamentPending() {
  return sySukuyoTemperamentWanted() && !window.SukuyoTemperament && !_syTemperamentGaveUp;
}
function sySukuyoTemperamentLive() {
  var lib = window.SukuyoTemperament;
  if (!lib || !sySukuyoTemperamentWanted()) return null;
  try { return lib.temperamentEditionLive(Date.now()) ? lib : null; } catch (_) { return null; }
}
/** 본명숙(월숙표) 결과의 4판 원고. null 이면 옛 글. @returns {null|{label:string, evidence:string[], kbVersion:string, traits:object}} */
function sySukuyoShellTemperament(lunarObj) {
  var lib = sySukuyoTemperamentLive();
  if (!lib) return null;
  try { return lib.natalShellTraits(lunarObj) || null; } catch (_) { return null; }
}
/** 27숙 도감(basicFortunePresentation.js)이 숙 번호로 읽는 4판 원고 칸. null 이면 도감은 옛 칸(SukuyoMansionReadings)을 쓴다. */
window.cdSukuyoShellTraitsByIndex = function (index) {
  var lib = sySukuyoTemperamentLive();
  if (!lib) return null;
  try {
    var found = lib.mansionShellTraits(Number(index));
    return found ? found.traits : null;
  } catch (_) { return null; }
};

function renderSukuyo(p, natal, bazi, lunarObj, canonicalPayload, sourceProfile) {
    var area = document.getElementById('sukuyoSection');
    var card = document.getElementById('sukuyoCard');
    if (!area || !card) return;
    var renderStarted = performance.now();
    performance.mark('sukuyo:entry');
    var _syRenderSeq = window.__sySukuyoRenderSeq = (window.__sySukuyoRenderSeq || 0) + 1;
    // 한 벌 원고 번들은 달 황경 계산과 나란히 받아 둔다(한국어 화면만).
    if (sySukuyoTemperamentWanted()) syLoadSukuyoTemperament().catch(function () { /* 옛 글로 그린다 */ });

    // CSS를 document.head에 주입 (모바일 WebKit innerHTML <style> 미적용 버그 방지 + iOS backdrop-filter 화이트스크린 수정)
    if (!document.getElementById('sy-main-style')) {
        var _sySt = document.createElement('style');
        _sySt.id = 'sy-main-style';
        _sySt.textContent = `
        /* --sy-gold 는 살아 있다: styles/basic-fortune-library.css 의 .fr-sukuyo 3곳(:174 focus-visible · :190 .sy-intro-title · :211 .sy-house-han)이 읽는다.
           .sy-container(=#lunarNexusApp)가 조상 #sukuyoModalOverlay.fr-sukuyo 보다 가까우므로 여기 값이 이긴다 — 지우면 3곳이 조용히 #ead089 로 바뀐다.
           2026-09-19 3면 grep(소스·__tests__·scripts/verify-*, 미러 포함)으로 소비 0건이 확인된 --sy-night/midnight/moon/moon-soft/pearl/orchid/jade/rose/silver/glass 10개는 제거했다. */
        .sy-container { --sy-gold:#f7d98a; background:radial-gradient(ellipse at 78% 4%, rgba(248,250,252,0.2), transparent 10%), radial-gradient(ellipse at 83% 9%, rgba(191,219,254,0.14), transparent 18%), radial-gradient(circle at 14% 22%, rgba(153,246,228,0.1), transparent 24%), radial-gradient(circle at 55% 100%, rgba(196,181,253,0.1), transparent 32%), linear-gradient(165deg, rgba(5,7,19,0.99) 0%, rgba(12,16,34,0.98) 42%, rgba(27,20,48,0.97) 100%); border:1px solid rgba(226,232,240,0.3); border-radius:20px; padding:34px 24px; color:#eef2ff; font-family:'Noto Sans KR','Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif; box-shadow:0 24px 70px rgba(0,0,0,0.74), 0 0 0 1px rgba(255,255,255,0.035) inset, 0 0 92px rgba(219,234,254,0.11); position:relative; touch-action:pan-y; overflow-x:hidden; isolation:isolate; }
        .sy-container::before { content:''; position:absolute; top:-70px; right:-40px; width:236px; height:236px; border-radius:999px; background:radial-gradient(circle at 36% 30%, rgba(255,255,255,0.99) 0%, rgba(240,244,252,0.92) 22%, rgba(214,226,246,0.7) 44%, rgba(191,219,254,0.26) 63%, transparent 78%); box-shadow:0 0 58px rgba(219,234,254,0.32), 0 0 120px rgba(167,139,250,0.14); pointer-events:none; z-index:0; animation:syMoonDrift 8s ease-in-out infinite; }
        .sy-container::after { content:''; position:absolute; inset:0; background-image:radial-gradient(circle, rgba(248,250,252,0.36) 0 1px, transparent 1.5px), radial-gradient(circle, rgba(251,232,183,0.24) 0 1px, transparent 1.5px), radial-gradient(circle, rgba(196,181,253,0.2) 0 1px, transparent 1.5px); background-size:72px 72px, 118px 118px, 164px 164px; background-position:12px 18px, 44px 58px, 96px 22px; opacity:0.25; pointer-events:none; z-index:0; mix-blend-mode:screen; }
        .sy-container > * { position:relative; z-index:1; }
        .sy-container > .sy-lunar-rim { position:absolute; inset:10px; z-index:0; border-radius:18px; border:1px solid rgba(248,250,252,0.08); pointer-events:none; box-shadow:inset 0 0 0 1px rgba(248,231,183,0.06), inset 0 0 42px rgba(147,197,253,0.06); opacity:0.92; overflow:hidden; }
        .sy-lunar-rim::before { content:''; position:absolute; left:-12%; right:-12%; top:9%; height:1px; background:linear-gradient(90deg, transparent, rgba(248,231,183,0.36), rgba(219,234,254,0.22), transparent); transform:rotate(-7deg); }        .sy-lunar-rim i,.sy-lunar-rim b { position:absolute; width:5px; height:5px; border-radius:999px; background:#f8fafc; box-shadow:0 0 12px rgba(219,234,254,0.72); }
        .sy-lunar-rim i { left:8%; top:16%; }
        .sy-lunar-rim b { right:18%; bottom:14%; width:4px; height:4px; background:#f8e7b7; }
        .sy-header { position:relative; text-align: center; border: 1px solid rgba(219,234,254,0.16); border-bottom-color:rgba(248,231,183,0.24); border-radius:18px; padding:18px 14px 16px; margin-bottom: 22px; background:linear-gradient(145deg, rgba(15,23,42,0.54), rgba(30,27,75,0.24)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.05); overflow:hidden; }
        .sy-header::before { content:''; position:absolute; left:50%; top:-42px; width:96px; height:96px; transform:translateX(-50%); border-radius:999px; background:radial-gradient(circle at 38% 32%, rgba(255,255,255,0.82), rgba(219,234,254,0.36) 42%, transparent 68%); opacity:0.26; pointer-events:none; animation:syHeaderMoonGlow 5.8s ease-in-out infinite; }
        .sy-header::after { content:''; position:absolute; left:0; right:0; top:0; height:1px; background:linear-gradient(90deg, transparent, rgba(248,231,183,0.46), transparent); opacity:0.9; pointer-events:none; }
        .sy-header h3 { position:relative; margin: 0; background: linear-gradient(135deg, #f8fafc, #f8e7b7 48%, #c4b5fd); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; font-size: 1.62rem; text-shadow: none; }
        .sy-header p { position:relative; }
        .sy-card { position:relative; overflow:hidden; background:radial-gradient(circle at 88% 0%, rgba(248,250,252,0.16), transparent 31%), radial-gradient(circle at 10% 86%, rgba(153,246,228,0.08), transparent 30%), linear-gradient(150deg, rgba(13,18,36,0.94), rgba(18,24,46,0.92) 54%, rgba(31,24,50,0.9)); border-radius: 16px; padding: 20px; margin-bottom: 16px; border:1px solid rgba(219,234,254,0.22); border-left: 3px solid #c4b5fd; box-shadow:0 18px 46px rgba(2,6,23,0.42), 0 0 24px rgba(191,219,254,0.06), inset 0 1px 0 rgba(255,255,255,0.07); transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease; }
        .sy-card::before { content:''; position:absolute; inset:0; background:linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.045) 35%, transparent 58%), radial-gradient(circle at 12% 14%, rgba(125,211,252,0.08), transparent 32%), radial-gradient(circle at 90% 84%, rgba(196,181,253,0.1), transparent 38%); pointer-events:none; }
        .sy-card > * { position:relative; z-index:1; }
        @media (hover: hover) { .sy-card:hover { transform: translateY(-3px); border-color:rgba(248,250,252,0.36); box-shadow:0 22px 58px rgba(2,6,23,0.52), 0 0 28px rgba(219,234,254,0.14); } }
        .sy-intro-card { animation:syIntroFade 0.7s ease both; }
        .sy-intro-head { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
        .sy-intro-card.sy-master-intro { border:1px solid rgba(219,234,254,.3); }
        .sy-master-reading { min-width:0; }
        .sy-master-reading .sy-intro-title { overflow-wrap:anywhere; }
        .sy-master-voice { display:flex; align-items:center; gap:12px; margin:16px 0; color:#e2e8f0; line-height:1.75; }
        .sy-master-voice img { width:56px; height:56px; flex:0 0 56px; border-radius:0; object-fit:contain; background:none; }
        .sy-master-voice p { margin:0; min-width:0; }
        .sy-master-voice strong { display:block; color:#f8e7b7; }
        .sy-intro-icon { flex:0 0 auto; width:46px; height:46px; display:flex; align-items:center; justify-content:center; font-size:1.5rem; border-radius:999px; background:radial-gradient(circle at 34% 30%, rgba(255,255,255,0.22), rgba(191,219,254,0.1) 60%, transparent 100%); border:1px solid rgba(219,234,254,0.3); box-shadow:0 0 20px rgba(219,234,254,0.14); }
        .sy-intro-eyebrow { margin:0; font-size:0.72rem; letter-spacing:0.14em; color:#a5b4fc; }
        .sy-intro-title { margin:3px 0 0; font-size:1.16rem; color:#f1f5ff; font-weight:600; line-height:1.4; }
        .sy-intro-title b { background:linear-gradient(135deg, #f8fafc, #f8e7b7 55%, #c4b5fd); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; }
        .sy-intro-symbol { margin:0 0 9px; font-size:0.9rem; color:#f8e7b7; line-height:1.7; }
        .sy-intro-archetype { margin:0; font-size:0.94rem; line-height:1.85; color:#e2e8f0; }
        @keyframes syIntroFade { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
        .sy-gauge-bg { background: rgba(255,255,255,0.08); height: 9px; border-radius: 5px; margin-top: 6px; overflow: hidden; }
        .sy-gauge-fill { height: 100%; transition: width 1.5s cubic-bezier(0.4, 0, 0.2, 1); border-radius: 5px; }
        .sy-glow-text { color: #ffd700; font-weight: bold; text-shadow: 0 0 8px rgba(255,215,0,0.4); }
        .sy-loader { display: none; text-align: center; padding: 20px; color: #a78bfa; font-style: italic; animation: syPulse 1.5s infinite; }
        @keyframes syPulse { 0%,100% { opacity: 0.6; } 50% { opacity: 1; text-shadow: 0 0 15px #a78bfa; } }
        @keyframes syMoonDrift { 0%,100% { transform:translate3d(0,0,0) scale(1); opacity:0.92; } 50% { transform:translate3d(-8px,10px,0) scale(1.04); opacity:1; } }
        @keyframes syHeaderMoonGlow { 0%,100% { opacity:0.32; transform:translateX(-50%) scale(0.96); } 50% { opacity:0.5; transform:translateX(-50%) scale(1.04); } }
        @keyframes syLunarRimFloat { 0%,100% { transform:translate3d(0,0,0); opacity:0.72; } 50% { transform:translate3d(-4px,5px,0); opacity:0.96; } }
        @keyframes syMoonOrbitDrift { 0% { transform:rotate(0deg); } 100% { transform:rotate(360deg); } }
        @keyframes syMoonCoreGlow { 0%,100% { opacity:0.6; transform:scale(0.95); } 50% { opacity:1; transform:scale(1.06); } }
        @keyframes syCrestSparkle { 0%,100% { opacity:0.25; } 50% { opacity:1; } }
        @keyframes syStarBlink { 0%,100% { opacity:0.3; transform:scale(0.8); } 50% { opacity:1; transform:scale(1.1); } }
        .sy-star { display:inline-block; animation: syStarBlink 2s infinite; }
        .sy-star:nth-child(2) { animation-delay:0.5s; }
        .sy-star:nth-child(3) { animation-delay:1s; }
        .sy-star:nth-child(4) { animation-delay:1.5s; }
        .sy-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
        @media(min-width: 600px) { .sy-grid { grid-template-columns: 1fr 1fr; } }
        .sy-nexus-shell { border:1px solid rgba(167,139,250,0.24); border-radius:16px; padding:14px; background:radial-gradient(circle at 12% 0%, rgba(196,181,253,0.18) 0%, rgba(15,23,42,0.72) 46%, rgba(2,6,23,0.88) 100%); box-shadow:0 18px 40px rgba(2,6,23,0.5); }
        .sy-lunar-head { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
        .sy-lunar-seal { position:relative; width:28px; height:28px; border-radius:999px; border:1px solid rgba(226,232,240,0.42); background:radial-gradient(circle at 34% 30%, rgba(248,250,252,0.95) 0%, rgba(199,210,254,0.86) 38%, rgba(129,140,248,0.38) 100%); box-shadow:0 0 18px rgba(147,197,253,0.32); flex-shrink:0; }
        .sy-lunar-seal::before { content:''; position:absolute; inset:-4px; border-radius:999px; border:1px dashed rgba(196,181,253,0.46); }
        .sy-lunar-seal::after { content:''; position:absolute; right:3px; top:4px; width:8px; height:8px; border-radius:999px; background:rgba(15,23,42,0.38); }
        .sy-moon-chip-wrap { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 12px 0; }
        .sy-moon-chip { display:inline-flex; align-items:center; gap:5px; border-radius:999px; padding:4px 10px; font-size:0.72rem; border:1px solid rgba(148,163,184,0.35); color:#cbd5e1; background:rgba(15,23,42,0.58); }
        .sy-moon-chip-dot { width:7px; height:7px; border-radius:999px; display:inline-block; background:linear-gradient(135deg,#c4b5fd,#93c5fd); box-shadow:0 0 9px rgba(165,180,252,0.6); }
        .sy-natal-tab-bar { display:flex; gap:7px; flex-wrap:wrap; margin-bottom:12px; }
        .sy-ntab { padding:8px 12px; border-radius:999px; font-size:0.82rem; border:1px solid rgba(148,163,184,0.34); background:rgba(15,23,42,0.62); color:#dbeafe; cursor:pointer; transition:all 0.2s; white-space:nowrap; touch-action:manipulation; -webkit-tap-highlight-color:transparent; min-height:44px; display:inline-flex; align-items:center; gap:6px; font-weight:700; letter-spacing:0.02em; }
        .sy-ntab.active { background:linear-gradient(135deg, rgba(99,102,241,0.4), rgba(14,116,144,0.34)); border-color:rgba(165,180,252,0.72); color:#f8fafc; box-shadow:0 0 0 1px rgba(196,181,253,0.35) inset, 0 10px 22px rgba(30,41,59,0.45); }
        .sy-ntab-glyph { width:14px; height:14px; border-radius:999px; border:1px solid rgba(226,232,240,0.38); position:relative; display:inline-block; background:radial-gradient(circle at 32% 26%, rgba(248,250,252,0.95) 0%, rgba(191,219,254,0.74) 55%, rgba(30,41,59,0.2) 100%); flex-shrink:0; }
        .sy-ntab-glyph::after { content:''; position:absolute; right:2px; top:2px; width:4px; height:4px; border-radius:999px; background:rgba(15,23,42,0.35); }
        .sy-ntab-glyph--hidden { background:radial-gradient(circle at 28% 28%, rgba(226,232,240,0.72) 0%, rgba(71,85,105,0.84) 55%, rgba(2,6,23,0.85) 100%); }
        .sy-ntab-glyph--karma { background:radial-gradient(circle at 30% 30%, rgba(250,245,255,0.96) 0%, rgba(196,181,253,0.92) 45%, rgba(34,211,238,0.72) 100%); }
        .sy-ntab-glyph--mantra { background:radial-gradient(circle at 30% 30%, rgba(254,249,195,0.95) 0%, rgba(251,191,36,0.7) 45%, rgba(234,88,12,0.42) 100%); }
        .sy-ntab-glyph--daily { background:radial-gradient(circle at 30% 30%, rgba(220,252,231,0.95) 0%, rgba(52,211,153,0.72) 45%, rgba(6,95,70,0.45) 100%); }
        .sy-ntab-glyph--growth { background:radial-gradient(circle at 30% 30%, rgba(254,243,199,0.96) 0%, rgba(251,191,36,0.78) 45%, rgba(180,83,9,0.5) 100%); }
        .sy-natal-panel { display:none; animation: syFadeIn 0.4s ease; }
        .sy-natal-panel.active { display:block; }
        @keyframes syFadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
        .sy-natal-text { font-size:0.97rem; line-height:1.9; color:#d8d0ee; padding:14px 15px; background:rgba(0,0,0,0.2); border-radius:8px; border-left:3px solid rgba(167,139,250,0.4); margin-bottom:0; }
        .sy-mantra { font-size:0.95rem; font-style:italic; color:#ffd700; text-align:center; padding:13px; border:1px dashed rgba(255,215,0,0.3); border-radius:8px; background:rgba(255,215,0,0.04); line-height:1.78; }
        .sy-narr-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-top:10px; }
        .sy-narr-card { border-radius:10px; border:1px solid rgba(148,163,184,0.24); background:rgba(15,23,42,0.52); padding:10px 11px; }
        .sy-narr-card h5 { margin:0 0 5px 0; font-size:0.78rem; letter-spacing:0.04em; text-transform:uppercase; color:#c7d2fe; }
        .sy-narr-card p { margin:0; font-size:0.86rem; line-height:1.72; color:#e2e8f0; }
        .sy-narr-tail { margin-top:10px; padding:10px 11px; border-radius:10px; border:1px solid rgba(196,181,253,0.3); background:rgba(30,41,59,0.58); color:#e5e7eb; font-size:0.9rem; line-height:1.78; }
        .sy-mantra-stack { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-top:10px; }
        .sy-daily-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-talent-bar { display:flex; align-items:center; gap:10px; margin-top:10px; }
        .sy-talent-track { flex:1; height:6px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden; }
        .sy-talent-fill { height:100%; border-radius:3px; background:linear-gradient(90deg,#a78bfa,#ffd700); transition:width 1.5s cubic-bezier(0.4,0,0.2,1); }
        .daily-flow-row { display: flex; align-items: center; margin-bottom: 10px; font-size:0.95rem; }
        .daily-flow-label { width: 88px; font-weight: bold; color: #9ca3af; font-size:0.9rem; }
        .daily-flow-gauge { flex: 1; margin: 0 10px; }
        .daily-flow-val { width: 62px; text-align: right; color:#fbbf24; font-weight: bold; font-size:0.82rem;}
        .sy-moon-display { text-align:center; padding:10px 0 14px; }
        .sy-moon-emoji { font-size:2.8rem; filter:drop-shadow(0 0 12px rgba(200,180,255,0.6)); display:block; margin-bottom:4px; }
        .sy-moon-label { font-size:0.8rem; color:#b8a0f0; letter-spacing:0.05em; }
        .sy-insight { font-size:0.95rem; line-height:1.88; color:#d1c4e9; padding:14px 15px; background:rgba(100,70,180,0.12); border-radius:8px; border-left:3px solid rgba(167,139,250,0.5); margin:14px 0; }
        .sy-ritual-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-top:14px; }
        .sy-ritual-box { padding:10px 8px; border-radius:9px; background:rgba(0,0,0,0.2); border:1px solid rgba(255,255,255,0.08); text-align:center; }
        .sy-ritual-icon { font-size:1.3rem; display:block; margin-bottom:4px; }
        .sy-ritual-label { font-size:0.74rem; color:#9ca3af; display:block; margin-bottom:3px; text-transform:uppercase; letter-spacing:0.05em; }
        .sy-ritual-val { font-size:0.86rem; color:#e2d9ff; font-weight:bold; line-height:1.5; }
        .sy-wheel-card { border-left-color:#f5d76e; background:linear-gradient(160deg, rgba(20,23,40,0.94) 0%, rgba(11,15,28,0.98) 100%); }
        .sy-wheel-title { font-size:0.98rem; font-weight:800; color:#fde68a; margin-bottom:6px; letter-spacing:0.02em; }
        .sy-wheel-caption { margin:0 0 10px 0; color:#cbd5e1; font-size:0.86rem; line-height:1.75; }
        .sy-wheel-svg-wrap { position:relative; border-radius:14px; padding:8px; border:1px solid rgba(148,163,184,0.24); background:radial-gradient(circle at 50% 40%, rgba(30,41,59,0.9) 0%, rgba(2,6,23,0.98) 100%); overflow:hidden; }
        .sy-wheel-svg { width:100%; max-width:460px; height:auto; display:block; margin:0 auto; }
        .sy-wheel-legend { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
        .sy-wheel-chip { display:inline-flex; align-items:center; gap:4px; border-radius:999px; padding:4px 10px; font-size:0.72rem; line-height:1.35; border:1px solid rgba(148,163,184,0.3); color:#e2e8f0; background:rgba(15,23,42,0.68); }
        .sy-wheel-chip-my { border-color:rgba(250,204,21,0.58); color:#fde68a; }
        .sy-wheel-chip-partner { border-color:rgba(226,232,240,0.6); color:#e2e8f0; }
        .sy-wheel-chip-rel { border-color:rgba(196,181,253,0.52); color:#d8b4fe; }
        .sy-wheel-meta-grid { margin-top:10px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-wheel-meta-box { border-radius:10px; background:rgba(15,23,42,0.7); border:1px solid rgba(148,163,184,0.24); padding:10px 11px; }
        .sy-wheel-meta-label { font-size:0.72rem; text-transform:uppercase; letter-spacing:0.08em; color:#94a3b8; margin-bottom:4px; }
        .sy-wheel-meta-value { font-size:0.9rem; color:#f8fafc; font-weight:700; line-height:1.45; }
        @keyframes syMoonBob { 0%,100% { transform:translateY(0px) scale(1); } 50% { transform:translateY(-3px) scale(1.04); } }
        @keyframes syMoonVeil { 0%,100% { transform:translate(-50%, -50%) scale(1); opacity:0.24; } 50% { transform:translate(-52%, -54%) scale(1.08); opacity:0.45; } }
        @keyframes syGuardianGleam { 0%,100% { filter:brightness(1); opacity:0.88; } 50% { filter:brightness(1.25); opacity:1; } }
        @keyframes syGuardianPulse { 0%,100% { box-shadow:0 0 26px rgba(196,181,253,0.26), inset 0 0 30px rgba(196,181,253,0.14); } 50% { box-shadow:0 0 40px rgba(196,181,253,0.42), inset 0 0 40px rgba(196,181,253,0.22); } }
        @keyframes syTinyTwinkle { 0%,100% { opacity:0.35; transform:scale(0.75); } 50% { opacity:0.95; transform:scale(1.15); } }
        .sy-guardian-card { margin-top:14px; border-left-color:#c4b5fd; position:relative; overflow:hidden; border-radius:18px; border:1px solid rgba(196,181,253,0.45); background: radial-gradient(circle at 16% 10%, rgba(199,210,254,0.2) 0%, rgba(30,32,55,0.92) 44%, rgba(18,20,40,0.95) 100%); box-shadow:0 18px 52px rgba(2,6,23,0.55), inset 0 0 24px rgba(196,181,253,0.16); }
        .sy-guardian-card::before { content:''; position:absolute; right:-48px; top:-56px; width:190px; height:190px; background:radial-gradient(circle, rgba(196,181,253,0.26) 0%, transparent 72%); pointer-events:none; animation:syMoonVeil 7.8s ease-in-out infinite; }
        .sy-guardian-card::after { content:''; position:absolute; left:-26px; bottom:-24px; width:150px; height:150px; border-radius:999px; background:radial-gradient(circle at 40% 38%, rgba(147,197,253,0.22) 0%, transparent 68%); pointer-events:none; }
        .sy-guardian-head { font-size:0.88rem; text-transform:uppercase; letter-spacing:0.11em; color:#f5d0fe; font-weight:800; margin-bottom:10px; text-shadow:0 0 12px rgba(196,181,253,0.44); }
        .sy-guardian-stage { border:1px solid rgba(196,181,253,0.4); border-radius:16px; padding:15px 13px; background:linear-gradient(165deg, rgba(15,23,42,0.84), rgba(27,34,57,0.72)); text-align:center; position:relative; overflow:hidden; animation:syGuardianPulse 8s ease-in-out infinite; }
        .sy-guardian-stage::before { content:''; position:absolute; left:50%; top:50%; width:160px; height:160px; transform:translate(-50%, -50%); border-radius:999px; border:1px solid rgba(196,181,253,0.32); opacity:0.5; background:radial-gradient(circle at 50% 50%, rgba(255,255,255,0.14), transparent 62%); pointer-events:none; }
        .sy-guardian-stage::after { content:''; position:absolute; inset:-34% auto auto -8%; width:240px; height:240px; background:radial-gradient(circle, rgba(251,191,36,0.1) 0%, transparent 58%); pointer-events:none; }
        .sy-guardian-stage-stars { position:absolute; inset:0; pointer-events:none; }
        .sy-guardian-stage-stars i { position:absolute; font-style:normal; color:#e2e8f0; font-size:0.82rem; animation:syTinyTwinkle 2.4s ease-in-out infinite; }
        .sy-guardian-stage-stars i:nth-child(1) { left:14%; top:18%; }
        .sy-guardian-stage-stars i:nth-child(2) { right:15%; top:22%; animation-delay:0.8s; }
        .sy-guardian-stage-stars i:nth-child(3) { left:21%; bottom:14%; animation-delay:1.4s; }
        .sy-guardian-stage-stars i:nth-child(4) { right:22%; bottom:17%; animation-delay:0.4s; }
        .sy-guardian-main-emoji { font-size:2.8rem; line-height:1; margin-bottom:9px; filter:drop-shadow(0 0 14px rgba(196,181,253,0.36)); animation:syMoonBob 2.8s ease-in-out infinite, syGuardianGleam 5.4s ease-in-out infinite; }
        .sy-guardian-main-name { font-size:1.26rem; letter-spacing:0.015em; font-weight:900; color:#fef3c7; margin-bottom:6px; text-shadow:0 0 10px rgba(251,191,36,0.35); }
        .sy-guardian-main-desc { margin:0 0 12px; font-size:0.96rem; line-height:1.84; color:#dbeafe; }
        .sy-guardian-detail-list { margin-top:10px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
        .sy-guardian-detail-item { padding:10px 12px; border-radius:12px; border:1px solid rgba(147,197,253,0.24); background:linear-gradient(170deg, rgba(15,23,42,0.84), rgba(11,18,32,0.66)); }
        .sy-guardian-detail-item h5 { margin:0 0 5px 0; font-size:0.7rem; letter-spacing:0.07em; text-transform:uppercase; color:#93c5fd; }
        .sy-guardian-detail-item p { margin:0; font-size:0.84rem; line-height:1.87; color:#dbeafe; }
        .sy-guardian-meta { margin-top:10px; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:9px 11px; border-radius:999px; background:rgba(15,23,42,0.72); border:1px solid rgba(148,163,184,0.35); }
        .sy-guardian-meta span { font-size:0.68rem; letter-spacing:0.08em; text-transform:uppercase; color:#93c5fd; font-weight:700; }
        .sy-guardian-meta strong { color:#f8fafc; font-size:0.9rem; }
        .sy-guardian-art-board { margin-top:12px; text-align:left; border:1px dashed rgba(196,181,253,0.48); border-radius:12px; padding:11px 11px; background:linear-gradient(155deg, rgba(30,41,59,0.72), rgba(17,24,39,0.34)); }
        .sy-guardian-art-board h5 { margin:0 0 6px 0; font-size:0.74rem; letter-spacing:0.08em; text-transform:uppercase; color:#ddd6fe; }
        .sy-guardian-art-board p { margin:0 0 8px 0; font-size:0.84rem; line-height:1.78; color:#dbeafe; }
        .sy-guardian-art-prompt { width:100%; min-height:120px; border-radius:12px; border:1px solid rgba(196,181,253,0.35); background:rgba(3,7,18,0.64); color:#eef2ff; padding:11px 12px; font-size:0.79rem; line-height:1.68; resize:vertical; box-sizing:border-box; font-family:"Pretendard","Noto Sans KR",sans-serif; }
        .sy-guardian-art-copy-btn { width:100%; cursor:pointer; border:none; border-radius:10px; padding:9px 10px; font-size:0.79rem; font-weight:800; color:#0f172a; background:linear-gradient(140deg, #fde68a, #fbcfe8); border:1px solid rgba(251,191,36,0.42); transition:transform .2s ease, box-shadow .2s ease; }
        .sy-guardian-art-copy-btn:hover { transform:translateY(-1px); box-shadow:0 10px 18px rgba(251,191,36,.28); }
        .sy-canon-card { border-left-color:#f8e7b7; border-color:rgba(248,231,183,0.26); background:radial-gradient(circle at 86% 10%, rgba(248,250,252,0.18), transparent 24%), radial-gradient(circle at 13% 88%, rgba(153,246,228,0.1), transparent 30%), linear-gradient(155deg, rgba(20,19,44,0.98) 0%, rgba(10,23,45,0.98) 48%, rgba(5,8,25,0.99) 100%); box-shadow:0 20px 50px rgba(0,0,0,0.46), 0 0 32px rgba(219,234,254,0.1), inset 0 0 0 1px rgba(250,232,183,0.12), inset 0 1px 0 rgba(255,255,255,0.06); position:relative; overflow:hidden; }
        .sy-canon-card::before { content:''; position:absolute; inset:-24% auto auto -12%; width:280px; height:280px; pointer-events:none; background:radial-gradient(circle, rgba(251,191,36,0.17) 0%, rgba(251,191,36,0.04) 42%, rgba(251,191,36,0) 72%); }
        .sy-canon-card::after { content:''; position:absolute; inset:auto -122px -126px auto; width:300px; height:300px; pointer-events:none; background:radial-gradient(circle, rgba(99,102,241,0.24) 0%, rgba(99,102,241,0.07) 40%, rgba(99,102,241,0) 74%); }
        .sy-canon-hero { margin-bottom:14px; display:grid; grid-template-columns:minmax(0,1fr) 136px; gap:14px; align-items:center; }
        .sy-canon-hero-copy { min-width:0; }
        .sy-canon-overline { font-size:0.66rem; letter-spacing:0.12em; text-transform:uppercase; color:#f8e7b7; margin-bottom:4px; }
        .sy-canon-hero h4 { margin:0 0 6px 0; color:#fef9c3; font-size:1.18rem; letter-spacing:0; }
        .sy-canon-hero p { margin:0; color:#e0e7ff; font-size:0.9rem; line-height:1.75; word-break:keep-all; }
        .sy-canon-hero-row { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
        .sy-canon-pill { display:inline-flex; align-items:center; border-radius:999px; border:1px solid rgba(251,191,36,0.4); background:rgba(120,53,15,0.32); color:#fde68a; font-size:0.72rem; font-weight:700; padding:4px 10px; }
        .sy-canon-moon-stage { position:relative; min-height:142px; border-radius:18px; border:1px solid rgba(219,234,254,0.24); background:radial-gradient(circle at 50% 42%, rgba(248,250,252,0.18), transparent 33%), radial-gradient(circle at 50% 50%, rgba(14,165,233,0.09), transparent 55%), linear-gradient(180deg, rgba(2,6,23,0.42), rgba(15,23,42,0.24)); display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; box-shadow:inset 0 1px 0 rgba(255,255,255,0.07), inset 0 0 28px rgba(147,197,253,0.05); }
        .sy-canon-moon-stage::before { content:''; position:absolute; width:132px; height:132px; border-radius:999px; border:1px solid rgba(248,231,183,0.14); box-shadow:0 0 30px rgba(248,231,183,0.08); animation:syMoonOrbitDrift 13s linear infinite; }
        .sy-canon-moon-stage::after { content:''; position:absolute; inset:12px; border-radius:14px; border:1px solid rgba(248,250,252,0.06); background:linear-gradient(115deg, transparent, rgba(255,255,255,0.04), transparent); pointer-events:none; }
        .sy-canon-moon-orbit { position:absolute; z-index:1; width:108px; height:108px; border-radius:999px; border:1px solid rgba(219,234,254,0.24); animation:syMoonOrbitDrift 11s linear infinite; }
        .sy-canon-moon-orbit span,.sy-canon-moon-orbit i,.sy-canon-moon-orbit b { position:absolute; width:6px; height:6px; border-radius:999px; background:#f8fafc; box-shadow:0 0 12px rgba(219,234,254,0.72); }
        .sy-canon-moon-orbit span { left:13px; top:20px; }
        .sy-canon-moon-orbit i { right:10px; top:42px; }
        .sy-canon-moon-orbit b { left:48px; bottom:8px; }
        /* 배경/글리프 색은 인라인 SVG(syCanonicalMoonSvg)가 대신하므로 여기는 크기 컨테이너로만 남긴다.
           글로우는 box-shadow(항상 원형) 대신 drop-shadow 로 — 위상 실루엣을 따라가야 자연스럽다. */
        .sy-canon-moon-core { position:relative; z-index:2; width:72px; height:72px; display:flex; align-items:center; justify-content:center; filter:drop-shadow(0 0 16px rgba(232,213,163,0.34)) drop-shadow(0 0 34px rgba(156,135,212,0.24)); }
        .sy-canon-moon-core::before { content:''; position:absolute; inset:-18px; border-radius:999px; pointer-events:none; background:radial-gradient(circle, rgba(248,231,183,0.22) 0%, rgba(156,135,212,0.12) 46%, transparent 70%); animation:syMoonCoreGlow 4.8s ease-in-out infinite; }
        .sy-canon-moon-svg { position:relative; z-index:1; width:100%; height:100%; display:block; overflow:visible; }
        .sy-canon-moon-label { position:relative; z-index:2; margin-top:8px; color:#f8e7b7; font-size:0.78rem; font-weight:900; text-align:center; }
        .sy-canon-moon-illum { position:relative; z-index:2; margin-top:2px; color:#bfdbfe; font-size:0.72rem; font-weight:800; }
        .sy-lunar-year-card { position:relative; overflow:hidden; border-color:rgba(248,231,183,0.34)!important; border-left-color:#f8e7b7!important; background:radial-gradient(circle at 84% 9%, rgba(248,250,252,0.2), transparent 25%), radial-gradient(circle at 15% 82%, rgba(45,212,191,0.12), transparent 34%), linear-gradient(145deg,rgba(26,24,52,0.9),rgba(7,12,28,0.96))!important; box-shadow:0 20px 48px rgba(2,6,23,0.44),0 0 34px rgba(248,231,183,0.07),inset 0 1px 0 rgba(255,255,255,0.07); }
        .sy-lunar-year-card::before { content:''; position:absolute; inset:0 0 auto; height:1px; background:linear-gradient(90deg,transparent,rgba(248,231,183,0.72),rgba(125,211,252,0.52),transparent); pointer-events:none; }
        .sy-lunar-year-card > * { position:relative; z-index:1; }
        .sy-lunar-year-card.is-collapsed #syYearlyFortuneContent { display:none; }
        .sy-lunar-overline { display:inline-flex; align-items:center; width:max-content; max-width:100%; font-size:0.72rem; color:#f8e7b7; letter-spacing:0; text-transform:uppercase; font-weight:900; margin-bottom:8px; border:1px solid rgba(248,231,183,0.26); border-radius:999px; background:rgba(248,231,183,0.08); padding:4px 10px; }
        .sy-lunar-year-head { display:grid; grid-template-columns:minmax(0,1fr) minmax(118px,152px); gap:14px; align-items:stretch; margin-bottom:13px; }
        .sy-lunar-year-copy h4 { margin:0 0 7px; color:#fff7d6; font-size:1.12rem; line-height:1.38; text-shadow:0 0 22px rgba(248,231,183,0.12); }
        .sy-lunar-year-copy p { margin:0; color:#dbeafe; font-size:0.88rem; line-height:1.78; word-break:keep-all; }
        .sy-lunar-score-orb { position:relative; min-height:142px; border-radius:16px; border:1px solid rgba(248,231,183,0.3); background:linear-gradient(145deg, rgba(15,23,42,0.34), rgba(2,6,23,0.58)); display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; box-shadow:inset 0 1px 0 rgba(255,255,255,0.07),0 0 24px rgba(147,197,253,0.07); }
        .sy-lunar-score-orb::before { content:''; position:absolute; inset:16px; border-radius:14px; border:1px solid rgba(248,231,183,0.14); background:linear-gradient(135deg,rgba(248,231,183,0.08),rgba(125,211,252,0.06)); }
        .sy-lunar-score { position:relative; color:#fff7d6; font-size:1.58rem; font-weight:900; line-height:1; }
        .sy-lunar-score-label { position:relative; margin-top:8px; color:#bae6fd; font-size:0.74rem; font-weight:800; }
        .sy-lunar-year-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; font-size:0.8rem; line-height:1.7; }
        .sy-lunar-year-grid article { background:linear-gradient(145deg,rgba(2,6,23,0.48),rgba(15,23,42,0.34)); border:1px solid rgba(248,231,183,0.2); border-radius:12px; padding:10px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-lunar-year-grid strong { display:block; color:#f8e7b7; margin-bottom:4px; }
        .sy-lunar-year-grid span { display:block; color:#fef9c3; font-weight:900; margin-bottom:5px; }
        .sy-lunar-year-grid p { margin:0; color:#dbeafe; }
        .sy-lunar-month-card { border-left-color:#99f6e4!important; background:radial-gradient(circle at 90% 8%, rgba(153,246,228,0.14), transparent 28%), radial-gradient(circle at 13% 92%, rgba(191,219,254,0.11), transparent 30%), linear-gradient(145deg,rgba(10,49,46,0.5),rgba(8,13,30,0.94))!important; }
        .sy-lunar-month-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; font-size:0.78rem; line-height:1.68; color:#dcfce7; }
        .sy-lunar-month-item { position:relative; overflow:hidden; background:linear-gradient(145deg,rgba(2,6,23,0.5),rgba(11,37,42,0.3)); border:1px solid rgba(153,246,228,0.22); border-radius:13px; padding:11px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-lunar-month-item::before { content:''; position:absolute; right:-20px; top:-22px; width:72px; height:72px; border-radius:999px; background:radial-gradient(circle at 36% 30%, rgba(248,250,252,0.7), rgba(153,246,228,0.2) 48%, transparent 70%); opacity:0.42; pointer-events:none; }
        .sy-lunar-month-head { position:relative; display:flex; justify-content:space-between; gap:8px; align-items:flex-start; margin-bottom:7px; }
        .sy-lunar-month-title { display:flex; gap:7px; align-items:center; min-width:0; color:#ccfbf1; font-weight:900; }
        .sy-lunar-phase { width:28px; height:28px; flex:0 0 auto; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; background:radial-gradient(circle at 35% 28%, #f8fafc, #f8e7b7 46%, #38bdf8 100%); color:#0f172a; box-shadow:0 0 18px rgba(153,246,228,0.22); }
        .sy-lunar-band { color:#f8e7b7; font-weight:900; white-space:nowrap; }
        .sy-lunar-month-item p { position:relative; margin:7px 0 5px; color:#dcfce7; word-break:keep-all; }
        .sy-lunar-month-item .sy-lunar-note { margin:0 0 4px; }
        .sy-lunar-month-item .sy-lunar-note--relation { color:#bfdbfe; }
        .sy-lunar-month-item .sy-lunar-note--work { color:#fde68a; }
        .sy-lunar-month-item .sy-lunar-note--caution { color:#fed7aa; margin-bottom:0; }
        /* 결제 전 진입 카드의 상단 크레스트 밴드. 래퍼+SVG 구조는 결과 화면의
           .sy-compat-fate-wrap / .sy-compat-fate-svg 관례를 그대로 따른다. */
        /* 밴드 폭은 데스크탑에서 정확히 1080px 이 상한이라(.modal-content-inner-wide 1200px −
           안쪽 패딩들) 원본 비율을 보존하는 반응형 프레임으로 표시한다. 폭이 줄어도
           전체 아트가 유지되도록 contain 을 사용한다. box-sizing 은 이 스타일시트에
           전역 리셋이 없어서 직접 준다. */
        .sy-crest-band { position:relative; box-sizing:border-box; width:100%; height:auto; aspect-ratio:2.8 / 1; min-height:132px; max-height:214px; margin:0 0 13px; border-radius:14px; overflow:hidden; border:1px solid rgba(219,234,254,0.24); background:radial-gradient(circle at 50% 118%, rgba(196,181,253,0.16), transparent 58%), rgba(2,6,23,0.36); box-shadow:inset 0 1px 0 rgba(255,255,255,0.08), 0 10px 24px rgba(2,6,23,0.22); }
        .sy-crest-art { position:absolute; inset:0; isolation:isolate; background:#0b0a1a; }
        .sy-crest-art::after { content:''; position:absolute; inset:0; z-index:1; pointer-events:none; background:linear-gradient(90deg, rgba(5,7,19,0.48), transparent 18%, transparent 82%, rgba(5,7,19,0.48)), linear-gradient(180deg, rgba(5,7,19,0.18), transparent 38%, rgba(5,7,19,0.36)); }
        .sy-crest-art img { display:block; width:100%; height:100%; object-fit:contain; object-position:center; opacity:0.94; }
        .sy-crest-art--compat img { object-position:center 54%; }
        .sy-crest-art--radar img { object-position:center 52%; }
        .sy-crest-art--dogam img { object-position:center 50%; }
        .sy-crest-svg { display:block; width:100%; height:100%; }
        .sy-crest-spark { animation:syCrestSparkle 3.4s ease-in-out infinite; }
        .sy-crest-spark--b { animation-duration:4.6s; animation-delay:0.8s; }
        .sy-crest-spark--c { animation-duration:2.9s; animation-delay:1.6s; }
        .sy-paid-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:9px; flex-wrap:wrap; }
        .sy-paid-kicker { display:inline-flex; align-items:center; gap:6px; margin-bottom:5px; color:#f8e7b7; font-size:0.7rem; font-weight:900; letter-spacing:0; }
        .sy-paid-status { display:inline-flex; align-items:center; justify-content:center; min-height:30px; padding:5px 11px; border-radius:999px; border:1px solid rgba(248,231,183,0.44); background:rgba(120,53,15,0.18); color:#fef3c7; font-size:0.73rem; font-weight:900; line-height:1.35; }
        .sy-paid-status.is-unlocked { border-color:rgba(134,239,172,0.5); background:rgba(20,83,45,0.22); color:#bbf7d0; }
        .sy-radar-card { margin-top:15px; border-left-color:#c4b5fd!important; border-color:rgba(196,181,253,0.3); background:radial-gradient(circle at 86% 8%, rgba(216,180,254,0.18), transparent 26%), radial-gradient(circle at 12% 90%, rgba(125,211,252,0.1), transparent 30%), linear-gradient(145deg, rgba(25,22,45,0.96), rgba(9,14,31,0.98))!important; box-shadow:0 18px 46px rgba(2,6,23,0.42), 0 0 28px rgba(196,181,253,0.09), inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-dogam-card { margin-top:15px; border-left-color:#f8e7b7!important; border-color:rgba(248,231,183,0.42); background:linear-gradient(118deg,rgba(255,255,255,0.08),transparent 18%,rgba(147,197,253,0.08) 54%,transparent 78%),linear-gradient(152deg,rgba(31,27,58,0.98),rgba(8,13,30,0.98) 48%,rgba(17,24,52,0.98))!important; box-shadow:0 22px 58px rgba(2,6,23,0.5),0 0 42px rgba(248,231,183,0.08),inset 0 1px 0 rgba(255,255,255,0.08); overflow:hidden; }
        .sy-past-life-card { margin-top:15px; border-left-color:#d8b4fe!important; border-color:rgba(216,180,254,0.38); background:radial-gradient(circle at 12% 8%,rgba(216,180,254,0.18),transparent 30%),radial-gradient(circle at 88% 20%,rgba(253,224,71,0.11),transparent 28%),linear-gradient(145deg,rgba(28,18,48,0.97),rgba(9,13,29,0.98))!important; box-shadow:0 18px 46px rgba(2,6,23,0.44),inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-past-life-title { margin:0; color:#f5d0fe; font-size:1.06rem; line-height:1.38; }
        .sy-past-life-copy { margin:0 0 13px; color:#e9d5ff; font-size:0.88rem; line-height:1.78; word-break:keep-all; }
        .sy-past-life-submit { min-height:46px; border-radius:12px; border:1px solid rgba(255,255,255,0.44); background:linear-gradient(135deg,#d8b4fe,#f8e7b7 52%,#93c5fd); color:#111827; font-weight:950; cursor:pointer; box-shadow:0 14px 32px rgba(216,180,254,0.22); }
        .sy-past-life-status { min-height:20px; color:#f5d0fe; font-size:0.78rem; line-height:1.55; }
        .sy-past-life-result { margin-top:14px; display:grid; gap:11px; }
        .sy-past-life-panel { overflow:hidden; border:1px solid rgba(216,180,254,0.34); border-radius:18px; background:linear-gradient(145deg,rgba(15,23,42,0.76),rgba(49,24,78,0.58)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-past-life-panel[data-relation="업태"] { border-color:rgba(216,180,254,0.48); }
        .sy-past-life-panel[data-relation="안괴"] { border-color:rgba(196,181,253,0.58); background:linear-gradient(145deg,rgba(45,18,68,0.78),rgba(15,23,42,0.72)); }
        .sy-past-life-panel[data-relation="영친"] { border-color:rgba(253,224,71,0.38); }
        .sy-past-life-panel[data-relation="명"] { border-color:rgba(226,232,240,0.42); }
        .sy-past-life-panel[data-relation="우쇠"] { border-color:rgba(125,211,252,0.36); }
        .sy-past-life-panel[data-relation="성위"] { border-color:rgba(134,239,172,0.36); }
        .sy-past-life-head { padding:15px; border-bottom:1px solid rgba(226,232,240,0.13); }
        .sy-past-life-head h5 { margin:0 0 7px; color:#f8fafc; font-size:1.04rem; line-height:1.44; }
        .sy-past-life-head p { margin:0; color:#e9d5ff; font-size:0.85rem; line-height:1.72; word-break:keep-all; }
        .sy-past-life-badges { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:9px; }
        .sy-past-life-badges span { border:1px solid rgba(226,232,240,0.24); border-radius:999px; background:rgba(2,6,23,0.38); color:#fef3c7; padding:4px 9px; font-size:0.73rem; font-weight:850; }
        .sy-past-life-body { padding:15px; display:grid; gap:11px; }
        .sy-past-life-score-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-past-life-score { border:1px solid rgba(148,163,184,0.22); border-radius:12px; background:rgba(2,6,23,0.34); padding:9px; }
        .sy-past-life-score span { display:block; color:#bfdbfe; font-size:0.71rem; font-weight:900; margin-bottom:4px; }
        .sy-past-life-score strong { color:#fef3c7; font-size:1.02rem; }
        .sy-past-life-score i { display:block; height:7px; border-radius:999px; margin-top:7px; background:linear-gradient(90deg,#c4b5fd,#f8e7b7,#93c5fd); }
        .sy-past-life-section-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
        .sy-past-life-section { border:1px solid rgba(148,163,184,0.22); border-radius:13px; background:rgba(2,6,23,0.32); padding:11px; }
        .sy-past-life-section h6 { margin:0 0 6px; color:#f5d0fe; font-size:0.8rem; line-height:1.35; }
        .sy-past-life-section p,.sy-past-life-section li { margin:0; color:#dbeafe; font-size:0.82rem; line-height:1.72; word-break:keep-all; }
        .sy-past-life-section ul { margin:0; padding-left:17px; display:grid; gap:4px; }
        .sy-past-life-section--wide { grid-column:1/-1; }
        .sy-past-life-ai { border:1px solid rgba(250,204,21,0.28); border-radius:15px; background:radial-gradient(circle at 8% 0%,rgba(250,204,21,0.13),transparent 32%),linear-gradient(145deg,rgba(25,20,45,0.92),rgba(8,13,30,0.94)); padding:13px; display:grid; gap:10px; }
        .sy-past-life-ai-head { display:flex; justify-content:space-between; gap:10px; align-items:flex-start; flex-wrap:wrap; }
        .sy-past-life-ai-kicker { margin:0 0 4px; color:#fde68a; font-size:0.72rem; font-weight:900; letter-spacing:0; }
        .sy-past-life-ai-title { margin:0; color:#f8fafc; font-size:1rem; line-height:1.42; }
        .sy-past-life-ai-copy { margin:0; color:#e9d5ff; font-size:0.82rem; line-height:1.7; word-break:keep-all; }
        .sy-past-life-ai-output { width:100%; min-height:220px; border-radius:12px; border:1px solid rgba(216,180,254,0.34); background:rgba(2,6,23,0.58); color:#f5f3ff; padding:12px; font-size:0.8rem; line-height:1.7; resize:vertical; box-sizing:border-box; }
        .sy-past-life-ai-actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
        .sy-past-life-ai-btn { min-height:39px; border-radius:10px; border:1px solid rgba(216,180,254,0.45); background:linear-gradient(135deg,rgba(124,58,237,0.82),rgba(79,70,229,0.82)); color:#fff; padding:8px 12px; font-size:0.78rem; font-weight:900; cursor:pointer; }
        .sy-past-life-ai-btn--open { border-color:rgba(253,224,71,0.38); background:linear-gradient(135deg,rgba(180,83,9,0.74),rgba(124,58,237,0.74)); }
        .sy-past-life-ai-status { color:#fde68a; font-size:0.76rem; line-height:1.55; word-break:keep-all; }
        .sy-past-life-one-line { border:1px solid rgba(250,204,21,0.28); border-radius:13px; background:rgba(250,204,21,0.08); color:#fef3c7; padding:11px; font-size:0.87rem; line-height:1.7; font-weight:850; word-break:keep-all; }
        .sy-past-life-disclaimer { color:#cbd5e1; font-size:0.75rem; line-height:1.6; word-break:keep-all; }
        .sy-dogam-title { margin:0; color:#fef3c7; font-size:1.14rem; line-height:1.34; text-shadow:0 0 22px rgba(254,243,199,0.18); }
        .sy-dogam-copy { margin:0 0 13px; color:#e0e7ff; font-size:0.88rem; line-height:1.82; word-break:keep-all; }
        .sy-dogam-submit { min-height:48px; width:100%; border-radius:13px; border:1px solid rgba(255,255,255,0.5); background:linear-gradient(135deg,#fff7d6,#f8e7b7 34%,#c4b5fd 68%,#93c5fd); color:#111827; font-weight:950; cursor:pointer; box-shadow:0 16px 34px rgba(196,181,253,0.24),0 0 24px rgba(248,231,183,0.12); }
        .sy-dogam-status { min-height:20px; color:#f5d0fe; font-size:0.78rem; line-height:1.55; margin-top:9px; }
        .sy-dogam-result { margin-top:15px; display:grid; gap:13px; }
        .sy-dogam-hero,.sy-dogam-highlight,.sy-dogam-entry { border:1px solid rgba(226,232,240,0.2); border-radius:16px; background:linear-gradient(145deg,rgba(15,23,42,0.66),rgba(2,6,23,0.42)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.055); }
        .sy-dogam-hero { position:relative; overflow:hidden; padding:17px; background:linear-gradient(125deg,rgba(15,23,42,0.72),rgba(36,30,72,0.68) 54%,rgba(9,14,31,0.78)); }
        .sy-dogam-hero:before { content:""; position:absolute; right:20px; top:18px; width:48px; height:48px; border-radius:999px; background:radial-gradient(circle at 34% 30%,#fff7d6,#f8e7b7 46%,rgba(147,197,253,0.14) 70%,transparent 72%); box-shadow:0 0 26px rgba(248,231,183,0.24); opacity:.72; pointer-events:none; }
        .sy-dogam-hero:after { content:""; position:absolute; inset:0; background:linear-gradient(100deg,transparent,rgba(255,255,255,0.08),transparent); opacity:.32; pointer-events:none; }
        .sy-dogam-hero h5 { position:relative; margin:0 58px 9px 0; color:#f8fafc; font-size:1.08rem; line-height:1.42; }
        .sy-dogam-hero p,.sy-dogam-highlight p,.sy-dogam-entry p { margin:0; color:#dbeafe; font-size:0.83rem; line-height:1.72; word-break:keep-all; }
        .sy-dogam-hero p + p { margin-top:6px; }
        .sy-dogam-meta,.sy-dogam-distribution,.sy-dogam-highlights,.sy-dogam-grid { display:grid; gap:9px; }
        .sy-dogam-meta { position:relative; grid-template-columns:repeat(3,minmax(0,1fr)); margin-bottom:11px; }
        .sy-dogam-distribution { grid-template-columns:repeat(3,minmax(0,1fr)); }
        .sy-dogam-highlights { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .sy-dogam-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .sy-dogam-pill,.sy-dogam-dist { border:1px solid rgba(226,232,240,0.2); border-radius:999px; background:rgba(15,23,42,0.62); color:#e0e7ff; padding:7px 10px; font-size:0.74rem; font-weight:900; text-align:center; box-shadow:inset 0 1px 0 rgba(255,255,255,0.05); }
        .sy-dogam-dist { background:linear-gradient(135deg,rgba(15,23,42,0.78),rgba(30,41,59,0.52)); color:#fef3c7; }
        .sy-dogam-highlight { padding:13px; background:linear-gradient(145deg,rgba(30,27,75,0.46),rgba(8,13,30,0.66)); }
        .sy-dogam-highlight b { color:#fef3c7; font-size:0.78rem; }
        .sy-dogam-filters { display:flex; gap:7px; overflow-x:auto; padding:3px 0 5px; scrollbar-width:thin; }
        .sy-dogam-filter { flex:0 0 auto; min-height:34px; border:1px solid rgba(196,181,253,0.34); border-radius:999px; background:rgba(15,23,42,0.68); color:#ddd6fe; padding:7px 12px; font-size:0.76rem; font-weight:900; cursor:pointer; box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-dogam-filter.is-active { border-color:rgba(254,243,199,0.82); background:linear-gradient(135deg,#fff7d6,#c4b5fd 62%,#93c5fd); color:#111827; box-shadow:0 0 20px rgba(248,231,183,0.16); }
        .sy-dogam-entry { position:relative; overflow:hidden; display:grid; gap:9px; padding:13px; }
        .sy-dogam-entry:before { content:""; position:absolute; inset:0 0 auto; height:3px; background:linear-gradient(90deg,rgba(248,231,183,0.7),rgba(196,181,253,0.45),rgba(147,197,253,0.55)); opacity:.72; }
        .sy-dogam-entry[data-relation="명"] { border-color:rgba(226,232,240,0.36); }
        .sy-dogam-entry[data-relation="업태"] { border-color:rgba(191,219,254,0.42); box-shadow:inset 0 0 30px rgba(168,85,247,0.1); }
        .sy-dogam-entry[data-relation="영친"] { border-color:rgba(253,224,71,0.44); }
        .sy-dogam-entry[data-relation="우쇠"] { border-color:rgba(125,211,252,0.4); }
        .sy-dogam-entry[data-relation="안괴"] { border-color:rgba(216,180,254,0.54); box-shadow:inset 0 0 34px rgba(147,51,234,0.14); }
        .sy-dogam-entry[data-relation="성위"] { border-color:rgba(134,239,172,0.4); }
        .sy-dogam-entry h6 { margin:0; color:#fef3c7; font-size:0.96rem; line-height:1.38; }
        .sy-dogam-entry-head { display:flex; justify-content:space-between; gap:10px; align-items:flex-start; }
        .sy-dogam-entry-meta { flex:0 0 auto; border:1px solid rgba(248,231,183,0.28); border-radius:999px; background:rgba(248,231,183,0.08); color:#fef3c7; padding:4px 8px; font-size:0.7rem; font-weight:900; white-space:nowrap; }
        .sy-dogam-tags { display:flex; flex-wrap:wrap; gap:5px; }
        .sy-dogam-tags span { border:1px solid rgba(226,232,240,0.18); border-radius:999px; background:rgba(15,23,42,0.42); color:#bfdbfe; padding:4px 8px; font-size:0.7rem; }
        .sy-dogam-score-mini { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; }
        .sy-dogam-score-mini span { border:1px solid rgba(148,163,184,0.18); border-radius:11px; background:rgba(15,23,42,0.58); color:#e0f2fe; padding:7px; font-size:0.72rem; text-align:center; }
        .sy-dogam-score-mini i { display:block; height:5px; margin-top:5px; border-radius:999px; background:linear-gradient(90deg,#c4b5fd,#f8e7b7,#93c5fd); transform-origin:left center; }
        .sy-dogam-entry details { border-top:1px solid rgba(226,232,240,0.13); padding-top:8px; }
        .sy-dogam-entry summary { color:#f5d0fe; cursor:pointer; font-size:0.78rem; font-weight:900; }
        .sy-dogam-detail { display:grid; gap:9px; margin-top:9px; }
        .sy-dogam-detail p { border:1px solid rgba(148,163,184,0.14); border-radius:12px; background:rgba(2,6,23,0.22); padding:9px; }
        .sy-dogam-detail b { color:#fde68a; }
        .sy-radar-title { margin:0; color:#f5d0fe; font-size:1.06rem; line-height:1.38; }
        .sy-radar-copy { margin:0 0 13px; color:#dbeafe; font-size:0.88rem; line-height:1.78; word-break:keep-all; }
        .sy-radar-form { display:grid; gap:10px; }
        .sy-radar-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
        .sy-radar-field { display:grid; gap:5px; min-width:0; }
        .sy-radar-field span { color:#ddd6fe; font-size:0.74rem; font-weight:900; }
        .sy-radar-field input,.sy-radar-field select { width:100%; box-sizing:border-box; min-height:44px; border-radius:10px; border:1px solid rgba(196,181,253,0.42); background:rgba(8,13,30,0.78); color:#f8fafc; padding:9px 10px; font-size:0.88rem; color-scheme:dark; }
        .sy-radar-self-note { border:1px solid rgba(147,197,253,0.24); border-radius:12px; background:rgba(15,23,42,0.48); padding:10px 11px; color:#bfdbfe; font-size:0.8rem; line-height:1.65; word-break:keep-all; }
        .sy-radar-self-fields { display:none; }
        .sy-radar-self-fields.is-visible { display:grid; gap:9px; }
        .sy-radar-submit { min-height:46px; border-radius:12px; border:1px solid rgba(255,255,255,0.42); background:linear-gradient(135deg,#c4b5fd,#93c5fd 48%,#f8e7b7); color:#111827; font-weight:950; cursor:pointer; box-shadow:0 14px 32px rgba(147,197,253,0.2); }
        .sy-radar-status { min-height:20px; color:#e9d5ff; font-size:0.78rem; line-height:1.55; }
        .sy-radar-result { margin-top:14px; }
        .sy-radar-result-card { overflow:hidden; border:1px solid rgba(196,181,253,0.34); border-radius:18px; background:linear-gradient(145deg, rgba(15,23,42,0.78), rgba(30,27,75,0.66)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-radar-result-card[data-relation="영친"] { border-color:rgba(253,224,71,0.36); background:radial-gradient(circle at 88% 0%,rgba(253,224,71,0.16),transparent 30%),linear-gradient(145deg,rgba(45,34,16,0.72),rgba(13,30,42,0.7)); }
        .sy-radar-result-card[data-relation="안괴"] { border-color:rgba(216,180,254,0.52); background:radial-gradient(circle at 88% 0%,rgba(168,85,247,0.2),transparent 32%),linear-gradient(145deg,rgba(49,18,72,0.78),rgba(15,23,42,0.72)); }
        .sy-radar-result-card[data-relation="업태"] { border-color:rgba(191,219,254,0.42); background:radial-gradient(circle at 16% 8%,rgba(226,232,240,0.18),transparent 30%),linear-gradient(145deg,rgba(30,41,59,0.74),rgba(40,28,60,0.68)); }
        .sy-radar-result-card[data-relation="우쇠"] { border-color:rgba(125,211,252,0.36); background:linear-gradient(145deg,rgba(12,35,54,0.74),rgba(30,41,59,0.72)); }
        .sy-radar-result-card[data-relation="성위"] { border-color:rgba(134,239,172,0.36); background:radial-gradient(circle at 88% 0%,rgba(134,239,172,0.13),transparent 30%),linear-gradient(145deg,rgba(18,43,44,0.74),rgba(30,27,75,0.64)); }
        .sy-radar-result-card[data-relation="명"] { border-color:rgba(226,232,240,0.38); background:radial-gradient(circle at 50% 0%,rgba(226,232,240,0.16),transparent 28%),linear-gradient(145deg,rgba(51,65,85,0.68),rgba(15,23,42,0.74)); }
        .sy-radar-head { padding:15px; border-bottom:1px solid rgba(226,232,240,0.14); }
        .sy-radar-head h5 { margin:0 0 6px; color:#f8fafc; font-size:1.05rem; line-height:1.45; }
        .sy-radar-head p { margin:0; color:#dbeafe; font-size:0.86rem; line-height:1.7; }
        .sy-radar-badges { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:9px; }
        .sy-radar-badges span { border:1px solid rgba(226,232,240,0.24); border-radius:999px; background:rgba(2,6,23,0.38); color:#e0e7ff; padding:4px 9px; font-size:0.74rem; font-weight:800; }
        .sy-radar-body { padding:15px; display:grid; gap:12px; }
        .sy-radar-chart-row { display:grid; grid-template-columns:minmax(150px,220px) minmax(0,1fr); gap:13px; align-items:center; }
        .sy-radar-svg-wrap { display:flex; justify-content:center; align-items:center; min-height:170px; }
        .sy-radar-score-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-radar-score-card { border:1px solid rgba(148,163,184,0.24); border-radius:12px; background:rgba(2,6,23,0.38); padding:10px; min-width:0; }
        .sy-radar-score-card span { display:block; color:#bfdbfe; font-size:0.72rem; font-weight:900; margin-bottom:4px; }
        .sy-radar-score-card strong { color:#f8fafc; font-size:1.05rem; }
        .sy-radar-score-bar { height:7px; border-radius:999px; background:rgba(148,163,184,0.18); overflow:hidden; margin-top:7px; }
        .sy-radar-score-bar i { display:block; height:100%; border-radius:999px; background:linear-gradient(90deg,#93c5fd,#c4b5fd,#f8e7b7); }
        .sy-radar-section-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
        .sy-radar-section { border:1px solid rgba(148,163,184,0.22); border-radius:13px; background:rgba(2,6,23,0.34); padding:11px; }
        .sy-radar-section h6 { margin:0 0 6px; color:#f5d0fe; font-size:0.8rem; line-height:1.35; }
        .sy-radar-section p { margin:0; color:#dbeafe; font-size:0.82rem; line-height:1.72; word-break:keep-all; }
        .sy-radar-one-line { border:1px solid rgba(250,204,21,0.28); border-radius:13px; background:rgba(250,204,21,0.08); color:#fef3c7; padding:11px; font-size:0.88rem; line-height:1.7; font-weight:800; word-break:keep-all; }
        .sy-lunar-month-card.is-locked { border-color:rgba(248,231,183,0.26); border-left-color:#f8e7b7!important; background:radial-gradient(circle at 84% 8%, rgba(248,250,252,0.16), transparent 27%), radial-gradient(circle at 12% 90%, rgba(20,184,166,0.12), transparent 32%), linear-gradient(145deg, rgba(15,23,42,0.96), rgba(24,29,54,0.94))!important; }
        .sy-lunar-month-titlebar { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:10px; flex-wrap:wrap; }
        .sy-lunar-month-titlebar h4 { margin:0; color:#ccfbf1; font-size:1.04rem; line-height:1.35; }
        .sy-lunar-month-copy { margin:0 0 12px; color:#dbeafe; font-size:0.86rem; line-height:1.78; word-break:keep-all; }
        .sy-yearly-empty-state { border:1px solid rgba(248,231,183,0.24); border-radius:14px; padding:18px; color:#fef3c7; line-height:1.8; background:linear-gradient(145deg,rgba(2,6,23,0.5),rgba(15,23,42,0.34)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.05); word-break:keep-all; }
        .sy-yearly-empty-state.is-loading { color:#dbeafe; border-color:rgba(125,211,252,0.28); }
        .sy-month-lock-panel { display:grid; grid-template-columns:84px minmax(0,1fr); gap:15px; align-items:center; border:1px solid rgba(248,231,183,0.28); border-radius:14px; padding:15px; background:linear-gradient(145deg, rgba(2,6,23,0.58), rgba(18,33,50,0.48)); margin-bottom:11px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.06),0 16px 32px rgba(2,6,23,0.24); }
        .sy-month-lock-orbit { position:relative; width:68px; height:68px; border-radius:999px; display:flex; align-items:center; justify-content:center; color:#0f172a; font-weight:900; background:radial-gradient(circle at 34% 28%, #fff7d6, #f8e7b7 48%, #93c5fd 100%); box-shadow:0 0 26px rgba(248,231,183,0.2); }
        .sy-month-lock-orbit::before { content:''; position:absolute; inset:-9px; border-radius:999px; border:1px solid rgba(248,231,183,0.28); }
        .sy-month-lock-body strong { display:block; color:#fff7d6; font-size:1rem; line-height:1.38; margin-bottom:5px; }
        .sy-month-lock-body p { margin:0 0 10px; color:#dbeafe; font-size:0.84rem; line-height:1.7; word-break:keep-all; }
        .sy-month-unlock-btn { display:inline-flex; align-items:center; justify-content:center; min-height:42px; border-radius:999px; border:1px solid rgba(248,231,183,0.62); background:linear-gradient(135deg, rgba(248,231,183,0.32), rgba(20,184,166,0.2)); color:#fff7d6; font-size:0.82rem; font-weight:900; padding:8px 15px; cursor:pointer; box-shadow:0 12px 24px rgba(20,184,166,0.12); }
        .sy-month-unlock-btn:hover { border-color:rgba(254,243,199,0.86); background:linear-gradient(135deg, rgba(248,231,183,0.4), rgba(125,211,252,0.24)); }
        .sy-month-preview-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
        .sy-month-preview-item { position:relative; overflow:hidden; border:1px solid rgba(148,163,184,0.24); border-radius:12px; padding:10px; background:linear-gradient(145deg,rgba(15,23,42,0.56),rgba(2,6,23,0.38)); box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-month-preview-item strong { display:block; color:#bfdbfe; font-size:0.78rem; line-height:1.42; margin-bottom:5px; }
        .sy-month-preview-item span { display:block; color:#cbd5e1; font-size:0.74rem; line-height:1.58; word-break:keep-all; }
        .sy-canon-validation { margin-bottom:10px; font-size:0.78rem; color:#fca5a5; background:rgba(127,29,29,0.25); border:1px solid rgba(252,165,165,0.4); border-radius:8px; padding:8px 10px; }
        .sy-canon-tabs { display:flex; gap:7px; flex-wrap:wrap; margin:10px 0 12px; }
        .sy-canon-tab { padding:8px 13px; border-radius:999px; border:1px solid rgba(251,191,36,0.36); background:linear-gradient(135deg, rgba(251,191,36,0.12), rgba(30,41,59,0.48)); color:#fde68a; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:40px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.05); transition:background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease; }
        .sy-canon-tab.active { background:linear-gradient(135deg, rgba(248,231,183,0.35), rgba(147,197,253,0.24)); border-color:rgba(251,191,36,0.78); color:#fff7d6; box-shadow:0 0 0 1px rgba(248,231,183,0.14), 0 10px 22px rgba(2,6,23,0.28); }
        .sy-canon-tab:focus-visible { outline:2px solid rgba(254,243,199,0.9); outline-offset:2px; }
        .sy-canon-panel { display:none; }
        .sy-canon-panel.active { display:block; }
        .sy-canon-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-canon-kv { border:1px solid rgba(226,232,240,0.22); background:linear-gradient(145deg, rgba(15,23,42,0.68), rgba(30,41,59,0.42)); border-radius:10px; padding:10px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-canon-kv span { display:block; font-size:0.7rem; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase; margin-bottom:4px; }
        .sy-canon-kv strong { color:#f8fafc; font-size:0.92rem; line-height:1.45; }
        .sy-canon-brief-grid { margin-top:10px; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
        .sy-canon-brief-item { border:1px solid rgba(250,204,21,0.28); border-radius:10px; padding:10px; background:linear-gradient(150deg, rgba(67,56,202,0.24) 0%, rgba(15,23,42,0.76) 100%); box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-canon-brief-label { color:#fcd34d; font-size:0.72rem; letter-spacing:0.04em; }
        .sy-canon-brief-value { margin-top:3px; color:#fff7d6; font-size:0.94rem; line-height:1.45; font-weight:900; }
        .sy-canon-brief-note { margin-top:5px; color:#dbeafe; font-size:0.77rem; line-height:1.6; }
        .sy-canon-chip-row { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
        .sy-canon-chip { display:inline-flex; align-items:center; border-radius:999px; padding:4px 10px; font-size:0.74rem; color:#e2e8f0; background:rgba(15,23,42,0.75); border:1px solid rgba(148,163,184,0.3); }
        .sy-canon-footnote { margin:10px 0 0; color:#cbd5e1; font-size:0.76rem; line-height:1.6; }
        .sy-canon-rhythm-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-canon-rhythm-grid article { border:1px solid rgba(167,139,250,0.32); background:rgba(76,29,149,0.16); border-radius:10px; padding:10px; }
        .sy-canon-rhythm-grid h5 { margin:0; font-size:0.76rem; letter-spacing:0.08em; text-transform:uppercase; color:#c4b5fd; }
        .sy-canon-list { margin:8px 0 0; padding-left:16px; }
        .sy-canon-list li { margin:0 0 4px; color:#e2e8f0; font-size:0.82rem; line-height:1.55; }
        .sy-hero-card { border-left-color:#f9a8d4; background:linear-gradient(145deg, rgba(60,26,68,0.94) 0%, rgba(24,25,46,0.95) 55%, rgba(17,30,52,0.96) 100%); }
        .sy-hero-title { margin:0 0 8px 0; font-size:1.22rem; line-height:1.35; color:#fde68a; text-shadow:0 0 18px rgba(251,191,36,0.18); }
        .sy-hero-sub { margin:0; color:#e9d5ff; font-size:0.9rem; line-height:1.8; }
        .sy-hero-meta { margin-top:12px; display:flex; flex-wrap:wrap; gap:7px; }
        .sy-pill { display:inline-flex; align-items:center; border-radius:999px; border:1px solid rgba(196,181,253,0.42); padding:5px 11px; font-size:0.75rem; color:#e9d5ff; background:rgba(30,41,59,0.72); }
        .sy-summary-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; margin-top:10px; }
        .sy-summary-item { border:1px solid rgba(148,163,184,0.28); border-radius:12px; padding:11px 10px; background:rgba(15,23,42,0.62); }
        .sy-summary-label { color:#94a3b8; font-size:0.72rem; letter-spacing:0.04em; }
        .sy-summary-score { margin-top:3px; color:#fef3c7; font-size:1.15rem; font-weight:900; }
        .sy-summary-tone { color:#c4b5fd; font-size:0.71rem; }
        .sy-summary-note { margin-top:5px; color:#dbeafe; font-size:0.78rem; line-height:1.55; }
        .sy-profile-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-profile-box { border:1px solid rgba(129,140,248,0.28); border-radius:10px; padding:10px; background:rgba(15,23,42,0.58); }
        .sy-profile-box h5 { margin:0 0 5px 0; font-size:0.73rem; letter-spacing:0.08em; text-transform:uppercase; color:#a5b4fc; }
        .sy-profile-box p { margin:0; font-size:0.86rem; color:#dbeafe; line-height:1.72; }
        .sy-rel-tabs { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
        .sy-rel-tab { padding:7px 12px; border-radius:999px; border:1px solid rgba(244,114,182,0.35); background:rgba(244,114,182,0.08); color:#f9a8d4; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:36px; }
        .sy-rel-tab.active { background:rgba(244,114,182,0.22); border-color:rgba(244,114,182,0.7); color:#ffe4e6; }
        .sy-rel-panel { display:none; border:1px solid rgba(244,114,182,0.25); border-radius:12px; background:rgba(30,41,59,0.5); padding:12px; }
        .sy-rel-panel.active { display:block; }
        .sy-rel-panel h5 { margin:0 0 6px 0; color:#fecdd3; font-size:0.9rem; }
        .sy-rel-panel p { margin:0; color:#e2e8f0; font-size:0.88rem; line-height:1.8; }
        .sy-mini-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
        .sy-mini-node { border:1px solid rgba(148,163,184,0.25); border-radius:12px; background:linear-gradient(145deg, rgba(15,23,42,0.7), rgba(30,41,59,0.42)); padding:12px; text-align:left; box-shadow:inset 0 1px 0 rgba(255,255,255,0.04); }
        .sy-mini-node[data-tone="bloom"] { border-color:rgba(110,231,183,0.34); background:linear-gradient(145deg,rgba(6,78,59,0.24),rgba(15,23,42,0.64)); }
        .sy-mini-node[data-tone="karma"] { border-color:rgba(251,191,36,0.34); background:linear-gradient(145deg,rgba(113,63,18,0.22),rgba(15,23,42,0.64)); }
        .sy-mini-node[data-tone="moon"] { border-color:rgba(125,211,252,0.34); background:linear-gradient(145deg,rgba(12,74,110,0.22),rgba(15,23,42,0.64)); }
        .sy-mini-node[data-tone="axis"] { border-color:rgba(129,140,248,0.34); background:linear-gradient(145deg,rgba(49,46,129,0.24),rgba(15,23,42,0.64)); }
        .sy-mini-node[data-tone="storm"] { border-color:rgba(251,113,133,0.36); background:linear-gradient(145deg,rgba(127,29,29,0.22),rgba(15,23,42,0.64)); }
        .sy-mini-node[data-tone="mirror"] { border-color:rgba(203,213,225,0.34); background:linear-gradient(145deg,rgba(51,65,85,0.24),rgba(15,23,42,0.64)); }
        .sy-mini-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:7px; }
        .sy-mini-head strong { display:block; color:#f8fafc; font-size:0.92rem; }
        .sy-mini-head span { color:#fef3c7; font-size:0.72rem; font-weight:800; letter-spacing:0.08em; }
        .sy-mini-essence { margin:0 0 8px; color:#e0f2fe; font-size:0.78rem; font-weight:700; line-height:1.58; word-break:keep-all; }
        .sy-mini-node dl { display:grid; gap:5px; margin:0; }
        .sy-mini-node div { min-width:0; }
        .sy-mini-node dt { color:#bfdbfe; font-size:0.68rem; font-weight:900; letter-spacing:0.04em; }
        .sy-mini-node dd { margin:2px 0 0; color:#cbd5e1; font-size:0.72rem; line-height:1.5; word-break:keep-all; }
        .sy-relation-guide-card { border-left-color:#60a5fa; background:linear-gradient(150deg, rgba(9,18,38,0.96), rgba(17,24,48,0.94) 62%, rgba(24,27,52,0.92)); }
        .sy-relation-guide-card--embedded { margin:0 0 14px; border:1px solid rgba(147,197,253,0.32); border-radius:16px; padding:15px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.06), 0 16px 34px rgba(2,6,23,0.28); }
        .sy-relation-guide-inline { margin-top:14px; padding-top:14px; border-top:1px solid rgba(244,114,182,0.22); }
        .sy-relation-guide-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:7px; flex-wrap:wrap; }
        .sy-relation-guide-eyebrow { color:#93c5fd; font-size:0.68rem; letter-spacing:0.04em; font-weight:900; margin-bottom:3px; }
        .sy-relation-guide-head h4 { margin:0; color:#dbeafe; font-size:1.02rem; line-height:1.38; }
        .sy-relation-guide-badge { display:inline-flex; align-items:center; justify-content:center; min-height:28px; padding:4px 11px; border-radius:999px; border:1px solid rgba(250,204,21,0.42); background:rgba(250,204,21,0.1); color:#fef3c7; font-size:0.74rem; font-weight:900; white-space:normal; text-align:center; line-height:1.35; max-width:100%; }
        .sy-relation-guide-desc { margin:0 0 12px; color:#bfdbfe; font-size:0.84rem; line-height:1.72; word-break:keep-all; }
        .sy-relation-guide-grid .sy-mini-node { transition:transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, opacity 0.22s ease; }
        .sy-relation-guide-grid .sy-mini-node.is-active { border-color:rgba(250,204,21,0.95); background:radial-gradient(circle at 88% 8%,rgba(254,243,199,0.22),transparent 34%),linear-gradient(145deg,rgba(56,43,18,0.78),rgba(17,24,39,0.96)); box-shadow:0 0 0 1px rgba(250,204,21,0.38), 0 16px 34px rgba(250,204,21,0.18), inset 0 1px 0 rgba(255,255,255,0.16); transform:translateY(-2px); filter:brightness(1.08); }
        .sy-relation-guide-grid .sy-mini-node.is-active .sy-mini-head strong { color:#fef3c7; }
        .sy-relation-guide-grid .sy-mini-node.is-active .sy-mini-essence { color:#fff7ed; }
        .sy-dual-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .sy-dual-card { border:1px solid rgba(167,139,250,0.28); border-radius:10px; padding:11px; background:rgba(17,24,39,0.6); }
        .sy-dual-card h5 { margin:0 0 5px 0; color:#ddd6fe; font-size:0.78rem; letter-spacing:0.06em; text-transform:uppercase; }
        .sy-dual-card p { margin:0; color:#e2e8f0; font-size:0.87rem; line-height:1.78; }
        .sy-compat-card { position:relative; overflow:hidden; border-color:rgba(248,231,183,0.4)!important; border-left-color:#f8e7b7!important; background:radial-gradient(circle at 88% 6%, rgba(248,250,252,0.16), transparent 26%), radial-gradient(circle at 10% 92%, rgba(196,181,253,0.14), transparent 32%), linear-gradient(150deg, rgba(23,20,46,0.96) 0%, rgba(9,13,30,0.98) 55%, rgba(18,15,36,0.98) 100%)!important; box-shadow:0 20px 50px rgba(2,6,23,0.48), 0 0 34px rgba(248,231,183,0.1), inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-compat-card::before { content:''; position:absolute; inset:0 0 auto; height:1px; background:linear-gradient(90deg, transparent, rgba(248,231,183,0.7), rgba(196,181,253,0.5), transparent); pointer-events:none; }
        .sy-compat-card > * { position:relative; z-index:1; }
        .sy-compat-title { margin:0 0 8px 0; color:#ffd7ec; font-weight:900; letter-spacing:0.01em; text-shadow:0 0 16px rgba(244,114,182,0.28); }
        .sy-compat-lede { margin:0 0 14px 0; color:#eaf2ff; font-size:0.92rem; font-weight:600; line-height:1.72; letter-spacing:0.01em; text-shadow:0 1px 10px rgba(15,23,42,0.9), 0 0 14px rgba(191,219,254,0.2); opacity:0.96; word-break:keep-all; }
        .sy-nature-lock-card { position:relative; overflow:hidden; border-color:rgba(248,231,183,0.4)!important; border-left-color:#f8e7b7!important; background:radial-gradient(circle at 88% 6%, rgba(248,250,252,0.16), transparent 26%), radial-gradient(circle at 10% 92%, rgba(196,181,253,0.14), transparent 32%), linear-gradient(150deg, rgba(23,20,46,0.96) 0%, rgba(9,13,30,0.98) 55%, rgba(18,15,36,0.98) 100%)!important; box-shadow:0 20px 50px rgba(2,6,23,0.48), 0 0 34px rgba(248,231,183,0.1), inset 0 1px 0 rgba(255,255,255,0.06); }
        .sy-nature-lock-card::before { content:''; position:absolute; inset:0 0 auto; height:1px; background:linear-gradient(90deg, transparent, rgba(248,231,183,0.7), rgba(196,181,253,0.5), transparent); pointer-events:none; }
        .sy-nature-lock-card > * { position:relative; z-index:1; }
        .sy-nature-lock-title { margin:0; color:#fff7d6; font-size:1.08rem; line-height:1.4; }
        .sy-nature-lock-copy { margin:10px 0 12px; color:#e0e7ff; font-size:0.88rem; line-height:1.78; word-break:keep-all; }
        .sy-nature-lock-chip-wrap { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px; }
        .sy-nature-lock-chip { border-color:rgba(248,231,183,0.32); background:rgba(120,53,15,0.16); color:#fde68a; }
        .sy-nature-lock-cta { position:relative; overflow:hidden; width:100%; min-height:48px; cursor:pointer; border-radius:12px; border:1px solid rgba(255,255,255,0.42); background:linear-gradient(135deg,#fee2e2 0%,#f8e7b7 32%,#c4b5fd 64%,#93c5fd 100%); color:#10172a; font-weight:900; font-size:0.92rem; letter-spacing:0.01em; box-shadow:0 14px 32px rgba(147,197,253,0.24), 0 0 22px rgba(248,231,183,0.16); }
        .sy-nature-lock-cta:focus-visible { outline:none; box-shadow:0 0 0 3px rgba(224,231,255,0.26), 0 14px 30px rgba(147,197,253,0.26); }
        .sy-moon-field { box-shadow:inset 0 1px 0 rgba(255,255,255,0.05), 0 0 0 1px rgba(255,255,255,0.02); transition:border-color .2s ease, box-shadow .2s ease, background .2s ease; }
        .sy-moon-field:focus { outline:none; border-color:rgba(191,219,254,0.95)!important; box-shadow:0 0 0 3px rgba(191,219,254,0.18), 0 0 22px rgba(167,139,250,0.24); background:rgba(13,18,36,0.96)!important; }
        .sy-moon-btn { position:relative; overflow:hidden; background:linear-gradient(135deg,#fee2e2 0%,#f8e7b7 32%,#c4b5fd 64%,#93c5fd 100%)!important; color:#10172a!important; border:1px solid rgba(255,255,255,0.42)!important; border-radius:12px!important; box-shadow:0 14px 32px rgba(147,197,253,0.24), 0 0 22px rgba(248,231,183,0.14); letter-spacing:0.02em; }
        .sy-moon-btn::before { content:''; position:absolute; inset:1px; border-radius:10px; background:linear-gradient(115deg, rgba(255,255,255,0.42), transparent 35%, rgba(255,255,255,0.16)); opacity:0.62; pointer-events:none; }
        .sy-moon-btn:focus-visible { outline:none; box-shadow:0 0 0 3px rgba(224,231,255,0.26), 0 14px 30px rgba(147,197,253,0.26); }
        .sy-filter-toggle { width:100%; margin:0 0 9px 0; border-radius:10px; border:1px solid rgba(147,197,253,0.35); background:rgba(30,58,138,0.16); color:#bfdbfe; font-size:0.8rem; font-weight:700; padding:9px 11px; cursor:pointer; min-height:40px; }
        .sy-filter-body.collapsed { display:none; }
        .sy-load-more-btn { margin-top:8px; width:100%; border-radius:10px; border:1px solid rgba(125,211,252,0.45); background:rgba(14,116,144,0.15); color:#bae6fd; font-size:0.8rem; font-weight:700; padding:8px 10px; cursor:pointer; min-height:38px; }
        .sy-cta-card { border-left-color:#22d3ee; background:linear-gradient(135deg, rgba(6,78,59,0.36), rgba(15,23,42,0.92)); }
        .sy-cta-row { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
        .sy-cta-row p { margin:0; color:#ccfbf1; font-size:0.88rem; line-height:1.7; }
        .sy-cta-link { display:inline-flex; align-items:center; justify-content:center; min-height:42px; padding:9px 15px; border-radius:999px; text-decoration:none; color:#ecfeff; background:rgba(6,182,212,0.24); border:1px solid rgba(103,232,249,0.55); font-size:0.84rem; font-weight:800; }
        .sy-container, .sy-container * { letter-spacing:0!important; }
        .sy-container * { text-transform:none!important; }
        .sy-container p, .sy-container li, .sy-container dd, .sy-container input, .sy-container select, .sy-container textarea, .sy-container button { text-shadow:none; }
        .sy-container input, .sy-container select, .sy-container textarea { letter-spacing:0!important; }
        @media (max-width: 768px) {
          .sy-container { padding:22px 16px; touch-action:pan-y; -webkit-overflow-scrolling:touch; }
          .sy-header h3 { font-size:1.35rem; }
          .sy-natal-text,.sy-mantra,.sy-insight,.sy-guardian-main-desc,.sy-guardian-detail-item p { font-size:0.92rem; line-height:1.82; }
          .sy-ritual-grid { grid-template-columns:1fr; }
          .sy-narr-grid { grid-template-columns:1fr 1fr; }
          .sy-mantra-stack { grid-template-columns:1fr; }
          .sy-daily-grid { grid-template-columns:1fr; }
          .sy-summary-grid { grid-template-columns:1fr 1fr; }
          .sy-profile-grid { grid-template-columns:1fr; }
          .sy-mini-grid { grid-template-columns:1fr 1fr; }
          .sy-dual-grid { grid-template-columns:1fr; }
          .sy-wheel-title { font-size:0.92rem; }
          .sy-wheel-caption { font-size:0.82rem; }
          .sy-wheel-meta-grid { grid-template-columns:1fr; }
          .sy-canon-hero { grid-template-columns:1fr; }
          .sy-canon-moon-stage { min-height:128px; }
          .sy-canon-moon-core { width:64px; height:64px; }
          .sy-guardian-head { font-size:0.82rem; }
          .sy-guardian-main-name { font-size:1.11rem; }
          .sy-guardian-main-emoji { font-size:2.42rem; }
          .sy-guardian-main-desc { font-size:0.92rem; line-height:1.78; }
          .sy-guardian-detail-list { grid-template-columns:1fr; }
          .sy-guardian-detail-item { padding:11px 12px; }
          .sy-guardian-detail-item p { font-size:0.83rem; line-height:1.78; }
          .sy-guardian-art-prompt { min-height:112px; }
          .sy-lunar-year-head { grid-template-columns:1fr; }
          .sy-lunar-year-grid { grid-template-columns:1fr 1fr; }
          .sy-lunar-month-grid { grid-template-columns:1fr; }
          .sy-radar-grid,.sy-radar-chart-row,.sy-radar-section-grid { grid-template-columns:1fr; }
          .sy-past-life-score-grid,.sy-past-life-section-grid { grid-template-columns:1fr; }
          .sy-dogam-meta,.sy-dogam-distribution,.sy-dogam-highlights,.sy-dogam-grid { grid-template-columns:1fr; }
          .sy-month-lock-panel { grid-template-columns:1fr; }
          .sy-month-preview-grid { grid-template-columns:1fr; }
          .sy-canon-grid { grid-template-columns:1fr; }
          .sy-canon-brief-grid { grid-template-columns:1fr; }
          .sy-canon-rhythm-grid { grid-template-columns:1fr; }
        }
        @media (max-width: 430px) {
          .sy-container { padding:18px 12px; }
          .sy-header h3 { font-size:1.22rem; }
          .sy-hero-title { font-size:1.08rem; }
          .sy-summary-grid { grid-template-columns:1fr; }
          .sy-radar-score-grid { grid-template-columns:1fr; }
          .sy-past-life-score-grid { grid-template-columns:1fr; }
          .sy-dogam-score-mini { grid-template-columns:1fr; }
          .sy-canon-moon-stage { min-height:116px; }
          .sy-canon-moon-core { width:58px; height:58px; }
          .sy-crest-band { min-height:132px; max-height:174px; margin-bottom:11px; }
          .sy-lunar-year-grid { grid-template-columns:1fr; }
          .sy-lunar-score-orb { min-height:116px; }
          .sy-mini-grid { grid-template-columns:1fr; }
          .sy-narr-grid { grid-template-columns:1fr; }
          .sy-guardian-main-name { font-size:1rem; }
          .sy-guardian-main-emoji { font-size:2.05rem; }
          .sy-guardian-detail-item h5 { font-size:0.68rem; }
          .sy-guardian-art-copy-btn { font-size:0.75rem; padding:8px 10px; }
          .sy-ntab, .sy-rel-tab, .sy-canon-tab { min-height:44px; }
        }
        /* 2026-08-12 신규 달 SVG·크레스트 밴드의 모션만 감축한다.
           기존 엔진 애니메이션은 건드리지 않는다(가산적 변경). */
        @media (prefers-reduced-motion: reduce) {
          .sy-crest-spark, .sy-canon-moon-core::before { animation:none!important; }
          .sy-canon-moon-core::before { opacity:0.8; transform:none; }
        }
        `;
        document.head.appendChild(_sySt);
    }

    let html = ``;

    html += `<div class="sy-container" id="lunarNexusApp" data-sy-moon-ui="20260615-sukuyo-lunar-nexus-premium">`;
    html += `<div class="sy-lunar-rim" aria-hidden="true"><i></i><b></b></div>`;
    html += `<div class="sy-header"><h3>☽ 월하의 숙요점 · Lunar Nexus ☾</h3><p style="font-size: 0.82rem; opacity: 0.72; margin-top:6px; letter-spacing:0;">본명숙의 결을 27숙 리듬으로 정리해, 달빛 아래에서 성향과 관계 흐름을 한 번 더 조용히 열어봅니다.</p><p class="sy-canon-footnote">본명숙은 태어난 날의 음력 날짜로 정해요. 예전에는 달의 위치로 정했기 때문에 그때 본 숙과 다를 수 있어요.</p></div>`;

    if (!lunarObj) {
        try {
            const b = window._ziweiBirth;
            if (b && typeof KasiEngine !== 'undefined' && KasiEngine.solarToLunarFromParts) {
                lunarObj = KasiEngine.solarToLunarFromParts(_kasiPartsOf(b.year, b.month || 1, b.day || 1, b.hour || 12, b.minute || 0, 0));
            }
        } catch (e) {}
    }

    // 달 황경이 아직 없으면 코어를 비동기로 부르고, 실어 온 값으로 이 함수를 다시 부른다.
    // 코어가 실패하면 syAstronomyUnavailable 표식으로 다시 불러 빈 상태(!sData)로 그린다 — 옛 표로 채우지 않는다.
    if (!lunarObj || (!Number.isFinite(Number(lunarObj.moonEclipticLongitude)) && !lunarObj.syAstronomyUnavailable)) {
        var _syPending = lunarObj;
        syComputeSukuyoAstronomy(_syPending, sySukuyoMomentFromBirth(_syPending)).catch(function (err) {
            console.warn('[Sukuyo] Swiss 항성 달 황경 계산 실패 — 수(宿)를 비워 둡니다:', err && err.message ? err.message : err);
            return Object.assign({}, _syPending || {}, { syAstronomyUnavailable: true });
        }).then(function (next) {
            if (_syRenderSeq !== window.__sySukuyoRenderSeq) return; // 그 사이 더 새 렌더가 있었다
            renderSukuyo(p, natal, bazi, next, canonicalPayload, sourceProfile);
        });
        area.innerHTML = '<div class="fr-state fr-state--loading" role="status" aria-live="polite">태어난 날의 숙을 읽고 있어요.</div>';
        return;
    }

    // 4판(3-3b3): 한 벌 원고 번들이 아직 오는 중이면 잠깐(최대 SY_TEMPERAMENT_WAIT_MS) 기다렸다 같은 입력으로 다시 그린다.
    // 한 번만 그리게 해서, 해금 본문을 받는 중인 화면을 번들 때문에 다시 그리는 일이 없게 한다. 못 받으면 옛 글로 그린다.
    if (sySukuyoTemperamentPending()) {
        var _syTemperamentInput = lunarObj;
        var _syTemperamentDone = false;
        var _syAfterTemperament = function () {
            if (_syTemperamentDone) return;
            _syTemperamentDone = true;
            if (!window.SukuyoTemperament) _syTemperamentGaveUp = true;
            if (_syRenderSeq !== window.__sySukuyoRenderSeq) return; // 그 사이 더 새 렌더가 있었다
            renderSukuyo(p, natal, bazi, _syTemperamentInput, canonicalPayload, sourceProfile);
        };
        setTimeout(_syAfterTemperament, SY_TEMPERAMENT_WAIT_MS);
        syLoadSukuyoTemperament().then(_syAfterTemperament, _syAfterTemperament);
        area.innerHTML = '<div class="fr-state fr-state--loading" role="status" aria-live="polite">태어난 날의 숙을 읽고 있어요.</div>';
        return;
    }

    let sData = calcSukuyoData(lunarObj);
    // 4판(3-3b3): 성향 칸을 한 벌 원고로 바꾼다. 아이콘·순번 같은 계산 칸은 그대로 두고, 옛 표의 글 칸(health·timing 포함)은 넘기지 않는다.
    var _syShellTemperament = sData ? sySukuyoShellTemperament(lunarObj) : null;
    if (_syShellTemperament) {
        sData.traits = Object.assign({ icon: sData.icon, celebs: sData.celebs, talent: sData.talent }, _syShellTemperament.traits);
    }
    let dailyFlow = sData ? getDailyKarmicGuidance(lunarObj, sData.mansion) : null;

    window._syLastSukuyoBasicResult = sData ? {
      mansion: sData.mansion,
      mansionIdx: sData.mansionIdx,
      displayIndex: Number.isFinite(Number(sData.mansionIdx)) ? Number(sData.mansionIdx) + 1 : null,
      icon: sData.icon,
      talent: sData.talent,
      traits: sData.traits || {},
      // 월숙표로 정한 본명숙의 근거(질문 상담의 성향 근거). 옛 산출법이면 싣지 않는다.
      natal: lunarObj.rule === 'lunar-table-v1' ? { rule: lunarObj.rule, index: sData.mansionIdx, weekday: lunarObj.weekday, lunarTable: lunarObj.lunarTable } : null,
      daily: dailyFlow || null
    } : null;

    var canonicalData = canonicalPayload && canonicalPayload.canonical ? canonicalPayload.canonical : canonicalPayload;
    if (!canonicalData) {
      canonicalData = syBuildLocalCanonicalData(lunarObj, sData, dailyFlow, sourceProfile || window._ziweiBirth || null);
    }
    var _selfGuardian = (function() {
      if (!sData || typeof syResolveMansionGuardian !== 'function') return { name: '달빛 지표', emoji: '✨' };
      try { return syResolveMansionGuardian(sData.mansion, sData.mansionIdx); }
      catch (_e) { return { name: '달빛 지표', emoji: '✨' }; }
    })();
    var _reading = syBuildBasicReading(canonicalData, sData, dailyFlow, _selfGuardian);
    if (window._syLastSukuyoBasicResult) {
      window._syLastSukuyoBasicResult.guardian = _reading && _reading.guardian ? _reading.guardian : _selfGuardian;
    }
    try { window._syRelationMiniMapReading = _reading && Array.isArray(_reading.relationMiniMap) ? { relationMiniMap: _reading.relationMiniMap } : null; } catch (_) {}
    var _annualMonthlyReading = sData ? syBuildSukuyoAnnualMonthlyReading(canonicalData, sData, dailyFlow, sourceProfile || window._ziweiBirth || null) : null;
    var _dailySectionHtml = '';

    if (!sData) {
      window._syWheelState = null;
      area.innerHTML = '<div class="fr-state" role="alert"><p>숙요 계산을 마치지 못했어요. 입력은 유지되어 있어요.</p><button type="button" data-sy-astronomy-retry>같은 입력으로 다시 계산하기</button></div>';
      area.querySelector('[data-sy-astronomy-retry]').addEventListener('click', function () {
        var original = Object.assign({}, lunarObj); delete original.syAstronomyUnavailable;
        renderSukuyo(p, natal, bazi, original, canonicalPayload, sourceProfile);
      });
      return;
    }

    if (sData) {
      var _introTr = sData.traits || {};
      var _introSymbol = syReadingOverrideByIndex(sData.mansionIdx, 'symbolLine');
      var _introArchetype = syEnsureSentenceEnding(String(_introTr.desc || _introTr.core || '').trim());
      html += `<div class="sy-card sy-intro-card sy-master-intro">
        <div class="sy-master-reading">
        <div class="sy-intro-head">
          <span class="sy-intro-icon" aria-hidden="true">${syCanonicalMoonSvg({elongationAngle:180}, '달 장식')}</span>
          <div>
            <h4 class="sy-intro-title">당신은 <b>${syCanonicalEsc(sData.mansion || '')}</b> 입니다</h4>
          </div>
        </div>
        ${syHanbiGuide('서한비입니다. 달이 머문 자리에서 당신의 성향을 읽어 드릴게요. 강점과 마음이 지치는 순간을 함께 살펴보겠습니다.')}
        ${_introSymbol ? `<p class="sy-intro-symbol">${syCanonicalEsc(_introSymbol)}</p>` : ''}
        <p class="sy-intro-archetype">${syCanonicalEsc(_introArchetype)}</p>
        ${_syShellTemperament && _syShellTemperament.evidence.length ? `<p class="sy-intro-evidence" data-sukuyo-temperament="v4" style="margin:6px 0 0;font-size:0.78rem;line-height:1.6;opacity:0.8;word-break:keep-all;overflow-wrap:break-word;">근거: ${_syShellTemperament.evidence.map(syCanonicalEsc).join(' · ')}</p>` : ''}
        </div>
      </div>`;

      if (window._syLastCompat && window._syLastCompat.myIdx !== sData.mansionIdx) {
        window._syLastCompat = null;
      }
      window._syWheelState = {
        mansionIdx: sData.mansionIdx,
        mansion: sData.mansion
      };
      html += `${syRenderWheelCard(window._syWheelState, window._syLastCompat)}`;
    }

    if (canonicalData) {
      html += syRenderCanonicalDashboard(canonicalData, _reading);
    }

    if (_annualMonthlyReading) {
      html += syRenderSukuyoAnnualMonthlySections(_annualMonthlyReading);
    }

    if (sData && _reading) {
      var _natureDeepDiveUnlocked = syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.natureDeepDive.key);
      html += '<div id="syNatureDeepDiveHost">'
        + (_natureDeepDiveUnlocked
            ? '<div class="sy-card" role="status" data-sy-nature-deep-dive-pending>해금된 본성 심화 해석을 불러오고 있어요.</div>'
            : syRenderSukuyoNatureDeepDiveLockCard(SY_PAID_FEATURES.natureDeepDive))
        + '</div>';
    }

    if (!lunarObj) {
        html += `<div class="sy-card" style="border-left-color:#f59e0b; background:rgba(245,158,11,0.08);">
          <h4 style="margin:0 0 6px 0; color:#fcd34d;">⚠️ 숙요 본성 데이터 임시 지연</h4>
          <p style="margin:0; font-size:0.9rem; line-height:1.8; color:#fde68a;">별 본성 카드는 잠시 후 다시 계산됩니다. 아래 &lsquo;인연의 끈&rsquo; 카르마 궁합 분석은 그대로 이용할 수 있습니다.</p>
        </div>`;
    }

    if (sData) {
        var reading = _reading || syBuildBasicReading(canonicalData, sData, (dailyFlow || getDailyKarmicGuidance(lunarObj, sData.mansion)), _selfGuardian);
        if (reading) {
          var daily = reading.dailyPrescription;
          var renderGauge = function(lbl, val, color) {
            return '<div class="daily-flow-row">'
              + '<div class="daily-flow-label">' + syCanonicalEsc(lbl) + '</div>'
              + '<div class="daily-flow-gauge"><div class="sy-gauge-bg"><div class="sy-gauge-fill" style="width:0%; background:' + color + ';" data-target="' + syCanonicalEsc(val) + '%"></div></div></div>'
              + '<div class="daily-flow-val">' + syCanonicalEsc(syReferenceBand(val)) + '</div>'
              + '</div>';
          };

          _dailySectionHtml = '<div class="sy-card" style="margin-top:15px; border-left-color:#818cf8;">'
            + '<h4 style="margin: 0 0 4px 0; color: #818cf8;">오늘의 참고 리듬</h4>'
            + '<div class="sy-moon-display"><span class="sy-moon-emoji">' + syCanonicalEsc(daily.moon.emoji) + '</span><span class="sy-moon-label">' + syCanonicalEsc(daily.moon.label) + ' — ' + syCanonicalEsc(daily.moon.desc) + '</span></div>'
            + '<p style="margin:6px 0 10px; color:#a5b4fc; font-size:0.78rem; line-height:1.6;">날짜와 본명숙을 함께 본 상징 참고 흐름입니다. 실제 결정은 현실 조건을 함께 확인하세요.</p>'
            + renderGauge('전체 흐름', daily.overall, 'linear-gradient(90deg,#818cf8,#c4b5fd)')
            + renderGauge('관계 리듬', daily.relations, 'linear-gradient(90deg,#fb7185,#fda4af)')
            + renderGauge('감정 리듬', daily.love, 'linear-gradient(90deg,#f43f5e,#fb923c)')
            + renderGauge('돈 습관 점검', daily.wealth, 'linear-gradient(90deg,#eab308,#fde68a)')
            + '<div class="sy-insight">' + syCanonicalEsc(daily.insight) + '</div>'
            + '<div class="sy-dual-grid" style="margin-top:8px;">'
            + '<article class="sy-dual-card"><h5>오늘의 한 문장</h5><p>' + syCanonicalEsc(daily.message) + '</p></article>'
            + '<article class="sy-dual-card"><h5>바로 할 한 가지</h5><p>' + syCanonicalEsc(daily.action) + '</p></article>'
            + '<article class="sy-dual-card"><h5>피하면 좋은 행동</h5><p>' + syCanonicalEsc(daily.avoid) + '</p></article>'
            + '<article class="sy-dual-card"><h5>행운 장소</h5><p>' + syCanonicalEsc(daily.luckyPlace) + '</p></article>'
            + '</div>'
            + '<div style="font-size:0.78rem; color:#9ca3af; text-transform:none; letter-spacing:0; margin-top:14px; margin-bottom:6px;">달빛 실천 루틴</div>'
            + '<div class="sy-ritual-grid">'
            + '<div class="sy-ritual-box"><span class="sy-ritual-icon">🎨</span><span class="sy-ritual-label">행운 컬러</span><span class="sy-ritual-val" style="display:flex;align-items:center;justify-content:center;gap:5px;"><span style="width:10px;height:10px;border-radius:50%;background:' + syCanonicalEsc(daily.ritual.color) + ';display:inline-block;flex-shrink:0;"></span>' + syCanonicalEsc(daily.ritual.color) + '</span></div>'
            + '<div class="sy-ritual-box"><span class="sy-ritual-icon">🍃</span><span class="sy-ritual-label">추천 음식</span><span class="sy-ritual-val">' + syCanonicalEsc(daily.ritual.food) + '</span></div>'
            + '<div class="sy-ritual-box"><span class="sy-ritual-icon">•</span><span class="sy-ritual-label">오늘의 실천</span><span class="sy-ritual-val">' + syCanonicalEsc(daily.ritual.action) + '</span></div>'
            + '</div>'
            + '</div>';
        }
    }

    html += `<div class="sy-card sy-compat-card" data-sy-compat-moonlight="20260603" style="margin-top: 15px;">
        <div class="sy-crest-band" aria-hidden="true">${syMoonlightArt('compat')}</div>
        <h4 class="sy-compat-title">인연의 끈 궁합</h4>
        <p class="sy-compat-lede">상대 생년월일을 입력하면 두 사람의 인연 리듬과 관계 유형을 확인할 수 있습니다.</p>
        <p class="fr-caption">관계 유형과 짧은 뜻은 무료예요. 구체적인 해석은 결과를 확인한 뒤 선택할 수 있어요. 풀이는 두 사람이 함께 지내는 법을 찾는 안내예요. 결혼이나 이별 같은 큰 결정은 두 사람이 직접 이야기해 정해 주세요.</p>
                              

          <div style="display: flex; flex-direction: column; gap: 10px;">
              <!-- 연도-월-일 분리 select (모바일 브라우저에서도 정확히 연도-월-일 순서로 표시) -->
              <div style="display: grid; grid-template-columns: minmax(0,2fr) minmax(0,1fr) minmax(0,1fr); gap: 6px;">
                <select id="sy3BirthY" class="sy-moon-field" style="min-width:0;padding: 10px 4px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); font-size: 16px; text-align: center; min-height: 44px;">
                  <option value="">연도</option>
                  ${(function(){ let o=''; for(let y=new Date().getFullYear(); y>=1920; y--) o+=`<option value="${y}">${y}년</option>`; return o; })()}
                </select>
                <select id="sy3BirthM" class="sy-moon-field" style="min-width:0;padding: 10px 4px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); font-size: 16px; text-align: center; min-height: 44px;">
                  <option value="">월</option>
                  ${[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option value="${m}">${m}월</option>`).join('')}
                </select>
                <select id="sy3BirthD" class="sy-moon-field" style="min-width:0;padding: 10px 4px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); font-size: 16px; text-align: center; min-height: 44px;">
                  <option value="">일</option>
                  ${Array.from({length:31},(_,i)=>`<option value="${i+1}">${i+1}일</option>`).join('')}
                </select>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                  <select id="sy3CalType" class="sy-moon-field" style="flex: 0 0 auto; padding: 10px 8px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); font-size: 16px; min-height: 44px;">
                      <option value="solar">양력</option>
                      <option value="lunar">음력</option>
                      <option value="lunar_leap">음력(윤달)</option>
                  </select>
                  <input type="time" id="sy3BirthTime" class="sy-moon-field" aria-label="상대 출생 시각 · 모르면 비워두세요" style="flex: 0 0 auto; padding: 10px 8px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); color-scheme: dark; font-size: 16px; min-height: 44px;">
                  <label style="display:flex;align-items:center;gap:6px;color:#f6d9ff;font-size:0.82rem;font-weight:700;text-shadow:0 1px 8px rgba(15,23,42,0.72);">
                    <span style="white-space:nowrap;">상대 성별</span>
                    <select id="sy3PartnerGender" class="sy-moon-field" style="flex: 0 0 auto; padding: 10px 8px; border-radius: 9px; background: rgba(13,18,36,0.92); color: #f8fbff; border: 1px solid rgba(216,180,254,0.72); font-size: 16px; min-height: 44px;">
                      <option value="F">여성</option>
                      <option value="M">남성</option>
                      <option value="OTHER">기타</option>
                    </select>
                  </label>
              </div>
              <button id="sy3AnalyzeBtn" class="sy-moon-btn" data-my-idx="${sData ? sData.mansionIdx : 0}" data-my-mansion="${(sData ? sData.mansion : '').replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" style="padding: 11px; cursor: pointer; font-weight: 900; width: 100%; touch-action: manipulation; -webkit-tap-highlight-color: transparent; min-height: 46px;">우리의 관계 무료로 보기</button>
          </div>
        <div id="sy3Loading" class="sy-loader">숙요 관계 데이터를 계산하는 중입니다...</div>
        <div id="sy3Result" style="margin-top: 15px; display: none;"></div>
    </div>`;

    const _radarProfileName = syCanonicalEsc((sourceProfile && (sourceProfile.name || sourceProfile.nickname || sourceProfile.profileName)) || (window._ziweiBirth && window._ziweiBirth.name) || '나');
    const _radarBirth = syCanonicalEsc((sourceProfile && (sourceProfile.birthDate || sourceProfile.date)) || (window._ziweiBirth && window._ziweiBirth.birthDate) || '');
    const _radarBirthDigits = _radarBirth.replace(/\D/g, '').slice(0, 8);
    const _radarHasSelf = !!sData;
    html += `<div class="sy-card sy-past-life-card sy-bond-card" data-sy-bond-card="20260801-sukyo-bond-report-v1" data-sy-paid-feature="${SY_PAID_FEATURES.pastLifeReading.key}">
        <div class="sy-crest-band" aria-hidden="true">${syMoonlightArt('radar')}</div>
        <div class="sy-paid-card-head">
          <div>
            <div class="sy-paid-kicker">숙요 관계 심층 · ${syPaidPriceLabel(SY_PAID_FEATURES.pastLifeReading)}</div>
            <h4 class="sy-past-life-title">숙요 인연 레이더</h4>
          </div>
          <span class="sy-paid-status" data-sy-bond-status-pill>27숙 관계법</span>
        </div>
        <p class="sy-past-life-copy">
          서로에게 편안한 점과 유난히 마음이 쓰이는 지점을 살펴봅니다. 두 사람의 본명숙과 27숙 관계법을 바탕으로 끌림, 관계의 거리, 반복되는 감정 패턴을 읽고 현실적인 대화의 실마리를 찾습니다.
        </p>
        <div class="sy-radar-self-note">전생을 사실로 단정하지 않고, 숙요 관계 구조가 만드는 익숙함과 흔들림의 결을 살핍니다. ${_radarHasSelf ? ('기준 프로필: ' + _radarProfileName + (_radarBirth ? ' · ' + _radarBirth : '') + ' · ' + syCanonicalEsc(sData.mansion) + '숙') : '저장된 프로필이 없으면 아래 내 정보를 함께 입력해 주세요.'}</div>
        <div data-crafted-static-offer="sukuyo-past-life-reading"></div>
        <form class="sy-radar-form" data-sy-bond-form data-my-idx="${sData ? sData.mansionIdx : ''}" data-my-mansion="${sData ? syCanonicalEsc(sData.mansion) : ''}" data-has-self="${_radarHasSelf ? '1' : '0'}">
          <div class="sy-radar-self-fields ${_radarHasSelf ? '' : 'is-visible'}" data-sy-bond-self-fields>
            <div class="sy-radar-grid">
              <label class="sy-radar-field"><span>내 이름</span><input type="text" data-sy-bond-user-name value="${_radarProfileName}" autocomplete="name"></label>
              <label class="sy-radar-field"><span>내 성별</span><select data-sy-bond-user-gender><option value="unknown">선택 안 함</option><option value="female">여성</option><option value="male">남성</option></select></label>
              <label class="sy-radar-field"><span>내 생년월일</span><input type="text" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" placeholder="YYYYMMDD" data-sy-bond-user-date value="${_radarBirthDigits}"></label>
              <label class="sy-radar-field"><span>내 달력</span><select data-sy-bond-user-calendar><option value="solar">양력</option><option value="lunar">음력</option><option value="lunar_leap">음력(윤달)</option></select></label>
            </div>
          </div>
          <div class="sy-radar-grid">
            <label class="sy-radar-field"><span>상대 이름 또는 별명</span><input type="text" data-sy-bond-partner-name placeholder="${syCanonicalEsc(_sajuQuantumText("sq_8669_attr_placeholder"))}" maxlength="40" autocomplete="off"></label>
            <label class="sy-radar-field"><span>상대 성별</span><select data-sy-bond-partner-gender><option value="unknown">선택 안 함</option><option value="female">여성</option><option value="male">남성</option></select></label>
            <label class="sy-radar-field"><span>상대 생년월일</span><input type="text" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" placeholder="YYYYMMDD" data-sy-bond-partner-date required></label>
            <label class="sy-radar-field"><span>상대 달력</span><select data-sy-bond-partner-calendar><option value="solar">양력</option><option value="lunar">음력</option><option value="lunar_leap">음력(윤달)</option></select></label>
            <label class="sy-radar-field"><span>태어난 시간</span><input type="time" data-sy-bond-partner-time placeholder="${syCanonicalEsc(_sajuQuantumText("sq_8673_attr_placeholder"))}"></label>
            <label class="sy-radar-field"><span>관계 목적</span><select data-sy-bond-purpose><option value="general">전체 분석</option><option value="love">연애</option><option value="reunion">재회</option><option value="marriage">결혼</option><option value="crush">짝사랑</option><option value="friend">친구</option><option value="family">가족</option><option value="business">동업/비즈니스</option><option value="work">직장/상사/동료</option></select></label>
          </div>
          <button type="submit" class="sy-past-life-submit">인연 레이더 분석하기</button>
          <div class="sy-past-life-status" data-sy-bond-status aria-live="polite"></div>
        </form>
        <div class="sy-past-life-result" data-sy-bond-result></div>
    </div>`;

    html += `<div class="sy-card sy-dogam-card" data-sy-dogam-card="20260616-sukyo-relationship-encyclopedia" data-sy-paid-feature="${SY_PAID_FEATURES.relationshipEncyclopedia.key}">
        <div class="sy-crest-band" aria-hidden="true">${syMoonlightArt('dogam')}</div>
        <div class="sy-paid-card-head">
          <div>
            <div class="sy-paid-kicker">숙요 관계 도감 · ${syPaidPriceLabel(SY_PAID_FEATURES.relationshipEncyclopedia)}</div>
            <h4 class="sy-dogam-title">숙요 인연 도감</h4>
          </div>
          <span class="sy-paid-status" data-sy-dogam-status-pill>27숙 전체 지도</span>
        </div>
        <p class="sy-dogam-copy">
          나의 본명숙을 기준으로 27숙과의 관계 지도를 살펴봅니다. 편안하게 통하는 지점과 조율이 필요한 차이를 함께 읽으며, 각 인연을 대하는 방식을 정리해 보세요.
        </p>
        <div data-crafted-static-offer="sukuyo-relationship-encyclopedia"></div>
        <button type="button" class="sy-dogam-submit" data-honey-cash-key="sukuyo-relationship-encyclopedia" data-sy-dogam-open data-my-idx="${sData ? sData.mansionIdx : ''}" data-my-moon-idx="${lunarObj && Number.isInteger(lunarObj.moonMansionIdx) ? lunarObj.moonMansionIdx : ''}" data-my-mansion="${sData ? syCanonicalEsc(sData.mansion) : ''}" data-user-name="${_radarProfileName}">내 인연 도감 열기</button>
        <div class="sy-dogam-status" data-sy-dogam-status aria-live="polite"></div>
        <div class="sy-dogam-result" data-sy-dogam-result></div>
    </div>`;

    if (_dailySectionHtml) {
      html += _dailySectionHtml;
    }

      var _guardianView = (_reading && _reading.guardian) ? _reading.guardian : {
        name: _selfGuardian.name,
        emoji: _selfGuardian.emoji,
        color: '은빛 달무리',
        place: '고요한 호숫가',
        action: '심호흡 10번',
        mantra: '오늘의 한 걸음이 내일의 별빛이 됩니다.'
      };
      const _guardianStory = (function() {
        if (typeof syBuildGuardianStory !== 'function') {
          return {
          overview: '월하의 숙요 동물은 본명숙의 기질을 부드럽게 보완하고, 선택의 호흡을 정돈하는 안내 표지로 읽힙니다.',
            reason: '숙요 해석의 핵심은 본명숙이며, 이 상징은 오늘의 정서 흐름을 덧붙인 참고 안내입니다. 지금의 상징은 감정과 판단의 균형을 회복하라는 신호에 가깝습니다.',
            traits: '이 상징은 마음의 소란을 가라앉히고, 중요한 갈림길에서 본능과 이성을 같은 방향으로 정렬시키는 역할을 합니다. 조용한 장면에서 더 선명하게 작동합니다.',
            spirit: '영적인 기운은 꿈의 상징, 갑작스러운 예감, 반복되는 장면처럼 은근한 신호로 도착합니다. 조급함을 내려놓을수록 그 신호는 더 선명하고 따뜻해집니다.',
            ritual: '잠들기 전 조명을 낮추고 오늘의 감정 한 줄을 기록한 뒤 3번 깊게 호흡해 보세요. 짧은 반복이 마음의 결을 정돈하고 다음 선택을 맑게 합니다.'
          };
        }
        return syBuildGuardianStory(_selfGuardian, sData ? sData.mansion : '');
      })();
      const _guardianMansionLabel = sData ? String(sData.mansion || '미상') : '미상';
      const _guardianDisplayIndex = sData && Number.isFinite(Number(sData.mansionIdx)) ? Number(sData.mansionIdx) + 1 : null;
      const _guardianIndexLabel = _guardianDisplayIndex ? _guardianDisplayIndex + '/27' : '미상';
      const _guardianMoonLabel = dailyFlow && dailyFlow.moon && dailyFlow.moon.label ? String(dailyFlow.moon.label) : '달빛 리듬';
      const _guardianDailyInsight = dailyFlow && dailyFlow.insight ? String(dailyFlow.insight) : '오늘의 흐름은 마음의 속도를 낮추고 선택의 결을 부드럽게 정돈합니다.';
      const _guardianIllustrationPrompt = [
        '월하의 숙요 동물 드로잉 프롬프트',
        '본명숙: ' + _guardianMansionLabel,
        '숙요 인덱스: ' + _guardianIndexLabel,
        '월하의 숙요 동물: ' + _guardianView.name + ' ' + _guardianView.emoji,
        '상징색: ' + _guardianView.color,
        '상징 장소: ' + _guardianView.place,
        '오늘의 행동: ' + _guardianView.action,
        '오늘의 달빛 흐름: ' + _guardianMoonLabel + ' / ' + _guardianDailyInsight,
        '귀여운 2D 동물 마스코트로 그려줘. 둥근 실루엣, 큰 반짝이는 눈, 짧은 팔다리, 부드러운 표정, 말랑한 인상으로 잡아줘.',
        '부드러운 달빛, 파스텔 색감, 깨끗한 선화, simple background, soft pastel shading, gentle moonlight glow.',
        '동물의 종과 분위기는 위 숙요 계산 결과의 동물명과 이모지에 맞추고, 같은 얼굴과 비율이 유지되도록 해줘.',
        '작은 소품이나 배경에는 상징색, 상징 장소, 오늘의 행동이 자연스럽게 느껴지게 해줘.',
        '화면 안쪽에는 "숙요점"과 "코드 데스티니" 타이포를 작고 섬세하게 녹여줘.',
        '금지: 3D, 실사, 과한 질감, 무서운 분위기, 사람 캐릭터 중심, 무거운 다크 판타지.'
      ].join('\n');
      html += `<div class="sy-card sy-guardian-card">
        <div class="sy-guardian-head">월하의 숙요 동물</div>
        <div class="sy-guardian-stage">
          <div class="sy-guardian-stage-stars"><i>✦</i><i>✧</i><i>✦</i><i>✧</i></div>
          <div class="sy-guardian-main-emoji">${_guardianView.emoji}</div>
          <div class="sy-guardian-main-name">${_guardianView.name}</div>
          <p class="sy-guardian-main-desc">${_guardianStory.overview}</p>
          <div class="sy-guardian-detail-list">
            <div class="sy-guardian-detail-item">
              <h5>왜 이 상징이 나왔나</h5>
              <p>${_guardianStory.reason}</p>
            </div>
            <div class="sy-guardian-detail-item">
              <h5>상징의 특징</h5>
              <p>${_guardianStory.traits}</p>
            </div>
            <div class="sy-guardian-detail-item">
              <h5>영적인 기운</h5>
              <p>${_guardianStory.spirit}</p>
            </div>
            <div class="sy-guardian-detail-item">
              <h5>기운을 받는 방법</h5>
              <p>${_guardianStory.ritual}</p>
            </div>
            <div class="sy-guardian-detail-item">
              <h5>나의 월하의 숙요 동물</h5>
              <p>상징 색: ${_guardianView.color} · 상징 장소: ${_guardianView.place}<br>오늘의 행동: ${_guardianView.action}<br>정렬 문장: ${_guardianView.mantra}</p>
            </div>
          </div>
          <div class="sy-guardian-art-board">
            <h5>나의 월하의 숙요 동물 2D 드로잉 프롬프트</h5>
            <p>달빛 결을 머금은 같은 얼굴과 비율이 유지되도록, 월하의 숙요 동물을 부드럽고 사랑스러운 2D 마스코트로 불러내는 문장입니다.</p>
            <textarea class="sy-guardian-art-prompt" data-sy-guardian-art-prompt>${_guardianIllustrationPrompt}</textarea>
            <button type="button" class="sy-guardian-art-copy-btn" data-sy-guardian-art-copy>월하의 숙요 동물 프롬프트 복사</button>
            <div class="sy-guardian-art-status" data-sy-guardian-art-status style="margin-top:8px;font-size:0.76rem;color:#dbeafe;"></div>
          </div>
        </div>
        <div class="sy-guardian-meta"><span>연결된 숙요</span><strong>${sData ? sData.mansion : '미상'}</strong></div>
      </div>`;

    html += `<div class="fortune-consultation" id="sySoloAiConsultCard">
      ${window.CodeDestinyConsultationUI ? window.CodeDestinyConsultationUI.entry('sukuyo', 'syConsultationForm') : ''}
      <details class="fc-form" id="syConsultationForm"><summary>상담 내용과 질문 입력</summary><div class="fc-form__body">
      ${window.CodeDestinyConsultationUI ? window.CodeDestinyConsultationUI.formIntro('sukuyo', 'sySoloAiQuestion') : ''}
      <label for="sySoloAiQuestion">지금 궁금한 이야기</label>
      <textarea class="fc-question" id="sySoloAiQuestion" data-sy-ai-question maxlength="1000" placeholder="예: 요즘 진로를 어떻게 잡아야 할지 고민이에요."></textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <span data-sy-ai-count style="font-size:0.72rem;color:#ddd6fe;">0 / 1000</span>
        <span>상황과 선택을 함께 적어 주세요.</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;">
        <button data-sy-ai-generate type="button" class="fc-primary">상담 시작하기</button>
        <button data-sy-ai-regenerate type="button" style="display:none;background:linear-gradient(135deg,#1d4ed8,#4338ca);color:#fff;border:1px solid rgba(147,197,253,0.75);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">다시 상담</button>
        <button data-sy-ai-copy type="button" style="display:none;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:1px solid rgba(196,181,253,0.72);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">프롬프트 복사</button>
        ${SY_AI_TARGETS.map(function(t){return '<button data-sy-ai-open data-ai-url="'+t.url+'" type="button" style="display:none;background:linear-gradient(135deg,rgba(180,83,9,0.74),rgba(124,58,237,0.74));color:#fff;border:1px solid rgba(253,224,71,0.38);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">'+t.label+'</button>';}).join('')}
      </div>
      </div></details>
      <div class="fc-report" data-sy-ai-answer style="display:none;"></div>
      <details data-sy-ai-prompt-wrap style="display:none;margin-top:11px;border:1px solid rgba(196,181,253,0.28);border-radius:12px;background:rgba(8,13,30,0.5);padding:8px 12px;">
        <summary style="cursor:pointer;font-size:0.78rem;font-weight:800;color:#c4b5fd;">📋 이 상담에 쓰인 프롬프트 보기 (무료 제공)</summary>
        <div style="font-size:0.72rem;color:#e9d5ff;margin:8px 0 4px;line-height:1.55">원하는 다른 AI에도 그대로 붙여 넣어 다시 활용할 수 있어요.</div>
        <textarea data-sy-ai-output readonly style="margin-top:6px;width:100%;min-height:180px;border-radius:12px;border:1px solid rgba(16,185,129,0.45);background:rgba(2,24,19,0.58);color:#ecfdf5;padding:12px;font-size:0.78rem;line-height:1.6;resize:vertical;box-sizing:border-box;"></textarea>
      </details>
      <div class="fc-status" role="status" aria-live="polite" data-sy-ai-status style="margin-top:8px;font-size:0.76rem;color:#ddd6fe;"></div>
      <div style="margin-top:14px;border-top:1px solid rgba(196,181,253,0.2);padding-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <span style="font-size:0.8rem;color:#e9d5ff;">상대와의 숙요 궁합도 볼 수 있어요.</span>
        <button type="button" data-sy-open-compat style="background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1px solid rgba(244,114,182,0.5);padding:9px 14px;border-radius:10px;font-size:0.8rem;font-weight:800;cursor:pointer;">💞 숙요 궁합 보러 가기</button>
      </div>
    </div>`;

    html += `<div class="sy-card sy-cta-card">
      <div class="sy-cta-row">
        <p>오늘 읽은 내용에서 마음에 남는 질문이 있다면, 인연·일·감정의 흐름을 상세 리딩에서 이어 살펴보세요.</p>
      </div>
    </div>`;

    html += `</div>`;
    if (typeof window.__cdParkSukuyoCalendarPanel === 'function') {
      window.__cdParkSukuyoCalendarPanel();
    }
    area.innerHTML = html;
    var syCraftedOffers = area.querySelectorAll('[data-crafted-static-offer]');
    import('/js/core/saju/crafted-product-details.mjs').then(function(module) {
      syCraftedOffers.forEach(function(offer) { if (offer.isConnected) module.mountCraftedStaticOffer(offer); });
    }).catch(function() { /* The original purchase form remains available. */ });
    // 기본 숙요 프로필 단독 AI 상담 패널 바인딩 + 궁합 진입점 배선.
    try {
      var sySoloConsultCard = document.getElementById('sySoloAiConsultCard');
      if (sySoloConsultCard && typeof window.syBindSukuyoPromptComposer === 'function') {
        window.syBindSukuyoPromptComposer(sySoloConsultCard, { preferCompatibility: false, freePrompt: false, generateLabel: '상담 시작하기' });
      }
      var sySoloCompatBtn = sySoloConsultCard ? sySoloConsultCard.querySelector('[data-sy-open-compat]') : null;
      if (sySoloCompatBtn) {
        sySoloCompatBtn.addEventListener('click', function() {
          try { window.location.href = '/sukuyo-compatibility-ai'; } catch (_e) {}
        });
      }
    } catch (_sySoloConsultErr) {}
    if (typeof window.__cdPlaceSukuyoCalendarBelowWheel === 'function') {
      window.__cdPlaceSukuyoCalendarBelowWheel();
    }
    if (typeof window.__cdRefreshSukuyoCalendarPanel === 'function') {
      window.__cdRefreshSukuyoCalendarPanel(true);
    }
    if (window.BasicFortunePresentation) window.BasicFortunePresentation.sukuyo(area, window._syLastSukuyoBasicResult);
    performance.measure('sukuyo:result-render', {start:renderStarted,end:performance.now()});

    // 게이지 + 유명인 UI 초기화 (DOM 삽입 후 실행)
    const _renderMIdx = sData ? sData.mansionIdx : 0;
    setTimeout(() => {
        // 게이지 애니메이션
        document.querySelectorAll('.sy-gauge-fill').forEach(bar => {
            bar.style.width = bar.getAttribute('data-target');
        });
        // 재능 바 애니메이션
        document.querySelectorAll('.sy-talent-fill').forEach(bar => {
            bar.style.width = bar.getAttribute('data-target');
        });
        // canonical 대시보드 탭 이벤트
        const canonicalRoot = document.getElementById('syCanonicalDashboard');
        if (canonicalRoot) {
          canonicalRoot.querySelectorAll('.sy-canon-tab').forEach(btn => {
            btn.addEventListener('click', () => {
              const tabKey = btn.getAttribute('data-sycanon');
              canonicalRoot.querySelectorAll('.sy-canon-tab').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
              });
              canonicalRoot.querySelectorAll('.sy-canon-panel').forEach(p => p.classList.remove('active'));
              btn.classList.add('active');
              btn.setAttribute('aria-selected', 'true');
              const panel = canonicalRoot.querySelector('[data-sycanon-panel="' + tabKey + '"]');
              if (panel) panel.classList.add('active');
            });
          });
        }
        // 관계 해석 탭 클릭 이벤트
        document.querySelectorAll('.sy-rel-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabKey = btn.getAttribute('data-rel-tab');
                document.querySelectorAll('.sy-rel-tab').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.sy-rel-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                const panel = document.querySelector('[data-rel-panel="' + tabKey + '"]');
                if (panel) panel.classList.add('active');
            });
        });
        // 본성 탭 클릭 이벤트 (레거시 UI 복원)
        document.querySelectorAll('.sy-ntab').forEach(btn => {
          btn.addEventListener('click', () => {
            const tabKey = btn.getAttribute('data-ntab');
            const panelRoot = btn.closest('.sy-card');
            if (!panelRoot) return;
            panelRoot.querySelectorAll('.sy-ntab').forEach(b => {
              b.classList.remove('active');
              b.setAttribute('aria-selected', 'false');
            });
            panelRoot.querySelectorAll('.sy-natal-panel').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const panel = panelRoot.querySelector('#sy-panel-' + tabKey);
            if (panel) panel.classList.add('active');
          });
        });
        // 모바일 필터 아코디언
        const filterToggle = document.getElementById('szFilterToggle');
        const filterBody = document.getElementById('szFilterBody');
        if (filterToggle && filterBody) {
          const _isMobile = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
          if (!_isMobile) {
            filterBody.classList.remove('collapsed');
            filterToggle.textContent = '필터 접기';
          }
          filterToggle.addEventListener('click', () => {
            filterBody.classList.toggle('collapsed');
            filterToggle.textContent = filterBody.classList.contains('collapsed') ? '필터 열기' : '필터 접기';
          });
        }
        // 인라인 onclick 의존을 제거해 CSP/브라우저별 클릭 누락을 방지
        const syAnalyzeBtn = document.getElementById('sy3AnalyzeBtn');
        if (syAnalyzeBtn) {
          syAnalyzeBtn.addEventListener('click', function () {
            const btnIdx = this.getAttribute('data-my-idx') || '0';
            const btnMansion = this.getAttribute('data-my-mansion') || '';
            if (typeof window.triggerSynergyCheck === 'function') {
              window.triggerSynergyCheck(btnIdx, btnMansion);
            }
          });
        }
        const guardianArtCopyBtn = area && area.querySelector('[data-sy-guardian-art-copy]');
        const guardianArtPromptEl = area && area.querySelector('[data-sy-guardian-art-prompt]');
        const guardianArtStatusEl = area && area.querySelector('[data-sy-guardian-art-status]');
        if (guardianArtCopyBtn && guardianArtPromptEl) {
          guardianArtCopyBtn.addEventListener('click', function() {
            syCopyText(guardianArtPromptEl.value || '').then(function() {
              if (guardianArtStatusEl) {
                guardianArtStatusEl.style.color = '#86efac';
                guardianArtStatusEl.textContent = '월하의 숙요 동물 프롬프트가 복사되었습니다. AI에 붙여넣어 사용하세요.';
              }
            }).catch(function() {
              if (guardianArtStatusEl) {
                guardianArtStatusEl.style.color = '#fda4af';
                guardianArtStatusEl.textContent = '복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.';
              }
            });
          });
        }
        if (typeof syBindSukuyoBondReport === 'function') syBindSukuyoBondReport(_renderMIdx, sData ? sData.mansion : '');
        if (typeof syBindSukuyoEncyclopedia === 'function') syBindSukuyoEncyclopedia(_renderMIdx, sData ? sData.mansion : '');
        if (typeof syBindSukuyoMonthlyUnlock === 'function') syBindSukuyoMonthlyUnlock(_annualMonthlyReading);
        if (typeof syBindSukuyoNatureDeepDiveUnlock === 'function') syBindSukuyoNatureDeepDiveUnlock(sData, _reading, dailyFlow, lunarObj);
    }, 150);
}
  
  

  // Global scope attach for interactivity
  // ── Sukuyo27 Compatibility Engine (Base-27 Algorithm) ──────────────
  var SukuyoCompatEngine = (function() {

    // 거리 구간 계산: 1~4 근거리 / 5~10 중거리 / 11~13 원거리
    function calcDistance(D) {
      var raw = D <= 13 ? D : 27 - D; // 최단 거리
      if (raw === 0) return { label: _sajuQuantumText("sq_8943_prop_label"), tier: 'same', raw: 0 };
      if (raw <= 4)  return { label: _sajuQuantumText("sq_8944_prop_label"),   tier: 'near',   raw: raw };
      if (raw <= 10) return { label: _sajuQuantumText("sq_8945_prop_label"), tier: 'middle', raw: raw };
      return            { label: _sajuQuantumText("sq_8946_prop_label"),    tier: 'far',    raw: raw };
    }

    // 인연의 온도 계산 (0~100 → 체감 온도 문자열)
    function tempLabel(score) {
      if (score >= 90) return { text: '🔴 펄펄 끓는 용암 (Boiling)', color: '#ff4757' };
      if (score >= 80) return { text: '🟠 따스한 햇볕 (Warm)',       color: '#ffa502' };
      if (score >= 65) return { text: '🟡 미지근한 봄바람 (Mild)',    color: '#ffd43b' };
      if (score >= 45) return { text: '🔵 차가운 가을비 (Cool)',      color: '#74b9ff' };
      return                   { text: '❄️ 북극의 냉기 (Frozen)',      color: '#a29bfe' };
    }

    // 방향별 자리 판별 (D = (tIdx - myIdx + 27) % 27).
    // D가 3·12·21 → 나는 安(안정자), 상대는 壞(파괴자) / D가 6·15·24 → 그 반대.
    // 예전에는 안괴 6개 거리에만 값을 줘서 나머지 21개 거리가 자리를 잃었다. 이제는
    // 27거리 전부를 syRoleFromForwardDistance 가 덮는다(이름은 기존 호출부 때문에 유지).
    function ankaiRole(D) {
      return syRoleFromForwardDistance(D);
    }

    // ── 자력(Magnetism) 수치: 거리에 따른 감정 밀도 ──
    function magnetism(tier, baseScore) {
      var m = { same: 95, near: 82, middle: 65, far: 48 };
      return Math.round((m[tier] || 65) * (baseScore / 100));
    }

    // ── 비주얼 테마 반환 ──
    function visualTheme(typeKey) {
      var themes = {
        mirror:  { label: _sajuQuantumText("sq_8976_prop_label"), concept: '끝없는 은하수와 두 별이 서로를 비추는 보랏빛 심연. 당신과 상대는 서로의 반사체 — 은하의 중심에서 두 개의 별이 같은 주기로 회전하며 공명하는 장면.', color1: '#6c5ce7', color2: '#a29bfe', bg: 'rgba(108,92,231,0.08)', border: 'rgba(108,92,231,0.35)', glowColor: '#6c5ce7' },
        karma:   { label: _sajuQuantumText("sq_8977_prop_label"), concept: '칠흑 같은 밤바다 위로 번개가 치고, 그 자리에서 영원히 타는 불꽃. 두 사람은 폭풍 그 자체 — 허리케인의 눈 속에서 마주친 두 개의 화염.', color1: '#e17055', color2: '#fd79a8', bg: 'rgba(225,112,85,0.08)', border: 'rgba(225,112,85,0.3)', glowColor: '#e17055' },
        golden:  { label: _sajuQuantumText("sq_8978_prop_label"), concept: '따스한 햇살 아래 황금빛 꽃들이 만개한 정원. 바람이 닿는 곳마다 번영이 자라고, 두 사람이 함께 서면 왕국이 완성됩니다.', color1: '#00b894', color2: '#55efc4', bg: 'rgba(0,184,148,0.08)', border: 'rgba(0,184,148,0.3)', glowColor: '#00b894' },
        lake:    { label: _sajuQuantumText("sq_8979_prop_label"), concept: '보름달이 완벽하게 반영되는 잔잔한 호수. 물결 하나 일지 않는 고요 속에서 두 영혼이 서로의 이름을 속삭이는 정경.', color1: '#74b9ff', color2: '#a29bfe', bg: 'rgba(116,185,255,0.08)', border: 'rgba(116,185,255,0.3)', glowColor: '#74b9ff' },
        castle:  { label: _sajuQuantumText("sq_8980_prop_label"), concept: '서로 다른 방향을 향하지만 정교하게 맞물린 기하학적 건축물. 두 탑은 결코 만나지 않는 듯 보이지만, 그 사이의 공간이 가장 아름다운 다리가 됩니다.', color1: '#0984e3', color2: '#74b9ff', bg: 'rgba(9,132,227,0.08)', border: 'rgba(9,132,227,0.3)', glowColor: '#0984e3' },
        storm:   { label: _sajuQuantumText("sq_8981_prop_label"), concept: '서로의 기준을 빠르게 흔드는 강한 자극의 흐름입니다. 감정의 속도를 조절하면 변화의 힘을 성장으로 돌릴 수 있습니다.', color1: '#d63031', color2: '#ff7675', bg: 'rgba(214,48,49,0.08)', border: 'rgba(214,48,49,0.3)', glowColor: '#d63031' }
      };
      return themes[typeKey] || themes.mirror;
    }

    var COMPAT_PROFILE_27 = [
      { element: '목', strengths: ['시작 추진력'], shadows: ['조급함'] },
      { element: '금', strengths: ['원칙 준수'], shadows: ['경직'] },
      { element: '토', strengths: ['인내'], shadows: ['감정 축적'] },
      { element: '일', strengths: ['리더십'], shadows: ['지배욕'] },
      { element: '월', strengths: ['핵심 파악'], shadows: ['의심'] },
      { element: '화', strengths: ['도전력'], shadows: ['과열'] },
      { element: '수', strengths: ['적응력'], shadows: ['분산'] },
      { element: '목', strengths: ['체계화'], shadows: ['훈계'] },
      { element: '토', strengths: ['정확성'], shadows: ['완벽주의'] },
      { element: '일', strengths: ['사유력'], shadows: ['고립'] },
      { element: '월', strengths: ['위기대응'], shadows: ['통제욕'] },
      { element: '화', strengths: ['개시력'], shadows: ['급전개'] },
      { element: '수', strengths: ['중재력'], shadows: ['회피'] },
      { element: '목', strengths: ['정돈력'], shadows: ['보수성'] },
      { element: '금', strengths: ['친화력'], shadows: ['피상성'] },
      { element: '토', strengths: ['자원관리'], shadows: ['과분석'] },
      { element: '일', strengths: ['보호력'], shadows: ['과보호'] },
      { element: '월', strengths: ['완성도'], shadows: ['완고'] },
      { element: '화', strengths: ['표현력'], shadows: ['날선 표현'] },
      { element: '수', strengths: ['혁신력'], shadows: ['소진'] },
      { element: '목', strengths: ['판단력'], shadows: ['감정 억제'] },
      { element: '금', strengths: ['감지력'], shadows: ['불안'] },
      { element: '토', strengths: ['지속력'], shadows: ['집착'] },
      { element: '일', strengths: ['결단력'], shadows: ['지배욕'] },
      { element: '월', strengths: ['확장성'], shadows: ['과시'] },
      { element: '화', strengths: ['정밀성'], shadows: ['비판성'] },
      { element: '수', strengths: ['마무리력'], shadows: ['결정 지연'] }
    ];

    var ELEMENT_KO = {
      wood: '목',
      fire: '화',
      earth: '토',
      metal: '금',
      water: '수'
    };

    var ELEMENT_CREATE = {
      wood: 'fire',
      fire: 'earth',
      earth: 'metal',
      metal: 'water',
      water: 'wood'
    };

    var ELEMENT_CONTROL = {
      wood: 'earth',
      earth: 'water',
      water: 'fire',
      fire: 'metal',
      metal: 'wood'
    };

    function clampCompat(value, min, max) {
      return Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
    }

    function getCompatProfile(idx) {
      var n = syWheelNormalizeIndex(idx);
      if (n == null) return { element: '토', strengths: ['균형감'], shadows: ['망설임'] };
      return COMPAT_PROFILE_27[n] || { element: '토', strengths: ['균형감'], shadows: ['망설임'] };
    }

    function normalizeElementFamily(el) {
      var t = String(el || '').trim();
      if (t === '목') return 'wood';
      if (t === '화' || t === '일') return 'fire';
      if (t === '토') return 'earth';
      if (t === '금') return 'metal';
      if (t === '수' || t === '월') return 'water';
      return 'earth';
    }

    function buildElementHarmony(myIdx, partnerIdx, relationType) {
      var me = getCompatProfile(myIdx);
      var other = getCompatProfile(partnerIdx);
      var meKey = normalizeElementFamily(me.element);
      var otherKey = normalizeElementFamily(other.element);
      var relation = '보완';
      var base = 72;

      if (meKey === otherKey) {
        relation = '동류';
        base = 84;
      } else if (ELEMENT_CREATE[meKey] === otherKey || ELEMENT_CREATE[otherKey] === meKey) {
        relation = '상생';
        base = 88;
      } else if (ELEMENT_CONTROL[meKey] === otherKey || ELEMENT_CONTROL[otherKey] === meKey) {
        relation = '상극';
        base = 62;
      }

      var relationKey = syRelationKeyFromType(relationType);
      if (relationKey === 'ankai') base -= 7;
      if (relationKey === 'yeongchin') base += 5;

      var harmonyScore = clampCompat(base, 38, 96);
      return {
        meElement: ELEMENT_KO[meKey] || '토',
        otherElement: ELEMENT_KO[otherKey] || '토',
        relation: relation,
        harmonyScore: harmonyScore,
        summary: '나 ' + (ELEMENT_KO[meKey] || '토') + ' · 상대 ' + (ELEMENT_KO[otherKey] || '토') + '의 ' + relation + ' 흐름 (' + harmonyScore + '점)'
      };
    }

    function buildDistanceMetrics(D, distInfo) {
      var forward = ((Number(D) % 27) + 27) % 27;
      var reverse = (27 - forward) % 27;
      var shortest = Math.min(forward, reverse);
      var tensionBand = shortest <= 1 ? '초밀착' : (shortest <= 4 ? '근접' : (shortest <= 10 ? '완충' : '원심'));
      return {
        forwardDistance: forward,
        reverseDistance: reverse,
        shortestDistance: shortest,
        tier: (distInfo && distInfo.tier) || '',
        tensionBand: tensionBand,
        resonanceCode: 'R' + ((forward % 9) + 1) + '-' + String((distInfo && distInfo.tier) || 'mid').toUpperCase()
      };
    }

    function buildRoleActionGuide(rel, distInfo, D) {
      var typeText = syRelationTextFromRel(rel);
      var relationKey = syRelationKeyFromType(typeText);
      var nearHint = (distInfo && (distInfo.tier === 'near' || distInfo.tier === 'same'))
        ? '속도보다 회복 루틴을 먼저 합의하세요.'
        : '정기 점검 대화로 리듬 편차를 줄이세요.';
      var meAction = '핵심 감정을 문장으로 먼저 공유하세요.';
      var otherAction = '상대 반응을 요약 확인한 뒤 결론을 내리세요.';
      var resetLine = '갈등 직후 24시간 내 감정-사실-합의 순으로 재접속하세요.';

      if (relationKey === 'ankai') {
        var role = rel && rel.ankaiRole;
        var meRole = role && role.me ? role.me : '포지션';
        var otherRole = role && role.other ? role.other : '포지션';
        meAction = '나(' + meRole + ')는 감정 급등 시 결론 유예를 선언하세요.';
        otherAction = '상대(' + otherRole + ')는 경계선 요청을 즉시 수용하세요.';
        resetLine = '강한 파동 구간에서는 비난 대신 규칙 문장을 먼저 읽고 대화를 시작하세요.';
      } else if (relationKey === 'yeongchin') {
        meAction = '편안함 속에서도 주간 성장 주제를 하나 고정하세요.';
        otherAction = '감사 표현을 구체 행동으로 환원해 신뢰를 누적하세요.';
      } else if (relationKey === 'usei') {
        meAction = '불편을 미루지 말고 짧은 체크인으로 풀어내세요.';
        otherAction = '정서 안정 신호를 자주 보내 관계 피로를 낮추세요.';
      } else if (relationKey === 'seongwi') {
        meAction = '역할과 감정 시간을 분리해 피로 누적을 막으세요.';
        otherAction = '목표 진행률보다 감정 온도를 먼저 확인하세요.';
      }

      if (Number(D) % 2 === 0) {
        resetLine += ' 짝수 거리 구간이라 합의 후 반등 속도가 빠른 편입니다.';
      }

      return {
        meAction: meAction,
        otherAction: otherAction,
        resetLine: resetLine + ' ' + nearHint
      };
    }

    function buildStrengthShadowMap(myIdx, partnerIdx, relationType) {
      var me = getCompatProfile(myIdx);
      var other = getCompatProfile(partnerIdx);
      var meStrength = (me.strengths && me.strengths[0]) || '현실 대응력';
      var meShadow = (me.shadows && me.shadows[0]) || '과잉 해석';
      var otherStrength = (other.strengths && other.strengths[0]) || '감정 회복력';
      var otherShadow = (other.shadows && other.shadows[0]) || '회피 반응';
      var relationKey = syRelationKeyFromType(relationType);
      var complementSummary = '나의 ' + meStrength + '이 상대의 ' + otherShadow + '를 완충하고, 상대의 ' + otherStrength + '이 나의 ' + meShadow + '를 정리합니다.';

      if (relationKey === 'ankai') {
        complementSummary = '강점은 빠른 변화에 유리하지만, 그림자 버튼이 눌리면 소모가 커집니다. 강점 사용 시점을 합의하면 보완 효과가 커집니다.';
      }

      return {
        me: { strength: meStrength, shadow: meShadow },
        other: { strength: otherStrength, shadow: otherShadow },
        complementSummary: complementSummary
      };
    }

    function buildRelationVariant(D, distInfo, rel) {
      var type = String((rel && (rel.typeLabel || rel.type)) || '숙요').replace(/\s+/g, ' ').trim();
      var lane = D === 0 ? 'MIRROR' : (D % 3 === 0 ? 'TRIAD' : (D % 2 === 0 ? 'DUAL' : 'PULSE'));
      var tier = String((distInfo && distInfo.tier) || 'middle').toUpperCase();
      return type + ' · ' + tier + '-' + lane + '-D' + D;
    }

    function buildCompatibilityIndex(rel, distInfo, elementHarmony, D) {
      var score = Number(rel && rel.score) || 0;
      var temp = Number(rel && rel.temperature) || 0;
      var mg = Number(rel && rel.magnetism) || 0;
      var harmony = Number(elementHarmony && elementHarmony.harmonyScore) || 70;
      var shortest = Number(distInfo && distInfo.raw);
      if (!Number.isFinite(shortest)) shortest = Math.min(((Number(D) % 27) + 27) % 27, (27 - (((Number(D) % 27) + 27) % 27)) % 27);

      var relationKey = syRelationKeyFromType(syRelationTextFromRel(rel));
      var volatility = 0;
      if (relationKey === 'ankai') volatility = 8;
      else if (relationKey === 'taegeuk') volatility = 5;
      else if (relationKey === 'yeongchin') volatility = -3;

      var distancePenalty = shortest * 1.6;
      var seedAdjust = ((Number(D) * 13 + 7) % 9) - 4;
      var raw = score * 0.42 + temp * 0.24 + mg * 0.20 + harmony * 0.14 - distancePenalty - volatility + seedAdjust;
      return clampCompat(raw, 25, 99);
    }

    function buildAdvancedCompatMetrics(myIdx, partnerIdx, rel, distInfo, D) {
      var distanceMetrics = buildDistanceMetrics(D, distInfo);
      var elementHarmony = buildElementHarmony(myIdx, partnerIdx, syRelationTextFromRel(rel));
      var roleActionGuide = buildRoleActionGuide(rel, distInfo, D);
      var strengthShadowMap = buildStrengthShadowMap(myIdx, partnerIdx, syRelationTextFromRel(rel));
      var compatibilityIndex = buildCompatibilityIndex(rel, distInfo, elementHarmony, D);
      var relationVariant = buildRelationVariant(D, distInfo, rel);

      return {
        compatibilityIndex: compatibilityIndex,
        distanceMetrics: distanceMetrics,
        roleActionGuide: roleActionGuide,
        elementHarmony: elementHarmony,
        strengthShadowMap: strengthShadowMap,
        relationVariant: relationVariant
      };
    }

    function archiveVariantByState(base, D) {
      var score = Number(base && base.score) || 0;
      var temp = Number(base && base.temperature) || 0;
      var mg = Number(base && base.magnetism) || 0;
      var key = (score >= 85 ? 'high' : (score >= 70 ? 'mid' : 'low')) + '_' + (temp >= 80 ? 'hot' : 'calm') + '_' + (mg >= 70 ? 'strong' : 'light');
      var variants = {
        high_hot_strong: {
          archive: '이번 조합은 끌림과 실행력이 동시에 높아, 짧은 기간에도 관계 이벤트가 빠르게 전개되는 흐름을 보입니다.',
          mission: '속도를 낮출 타이밍만 확보하면 관계 품질을 오래 유지할 수 있습니다.'
        },
        high_calm_strong: {
          archive: '강한 결속이지만 겉으로는 차분하게 드러나는 타입이라, 주변에서는 뒤늦게 두 사람의 영향력을 체감하게 됩니다.',
          mission: '침묵의 신뢰를 기본값으로 두되, 중요한 의도는 되도록 언어로 한 번 더 확인하세요.'
        },
        mid_hot_strong: {
          archive: '온도는 높은데 합의 구조가 느슨해 감정 급등락이 생기기 쉬운 조합입니다. 강한 끌림이 바로 강한 소모로 번질 수 있습니다.',
          mission: '갈등 직후 결론을 미루고, 사실 확인-감정 확인-합의 순서를 지키는 것이 핵심입니다.'
        },
        mid_calm_strong: {
          archive: '기본 신뢰가 안정적이어서 시간이 갈수록 시너지가 커지는 조합입니다. 느린 편이지만 단단하게 쌓입니다.',
          mission: '관계 목표를 분기 단위로 점검하면 성장 속도를 일정하게 유지할 수 있습니다.'
        },
        low_hot_strong: {
          archive: '서로에게 미치는 자극은 크지만 운영 방식이 맞지 않아 밀고 당김이 반복될 가능성이 큽니다.',
          mission: '경계선과 대화 규칙을 명문화하면 소모를 줄이고 장점을 살릴 수 있습니다.'
        },
        low_calm_strong: {
          archive: '표면은 고요하지만 내면에서는 누적된 감정이 뒤늦게 터지기 쉬운 구조입니다.',
          mission: '정기적으로 감정 상태를 공유해 잠복 갈등을 조기에 해소하세요.'
        },
        high_hot_light: {
          archive: '단기 밀착력은 높지만 리듬 유지가 관건인 조합입니다. 일정이 어긋나면 체감 온도 차가 커집니다.',
          mission: '관계 리듬을 주간 루틴으로 고정하면 안정성이 크게 올라갑니다.'
        },
        high_calm_light: {
          archive: '서로를 편안하게 만드는 조합이지만 표현이 적어 감정이 늦게 전해집니다.',
          mission: '칭찬·감사 같은 긍정 피드백을 의도적으로 자주 표현하세요.'
        },
        mid_hot_light: {
          archive: '관계의 온도는 빠르게 오르지만 피로 회복이 늦어 중간 이완 구간을 두는 편이 좋습니다.',
          mission: '충돌 후 재접속까지 최소 회복 루틴(휴식-정리-재대화)을 고정하세요.'
        },
        mid_calm_light: {
          archive: '과도한 드라마 없이 현실적으로 운영하기 좋은 조합입니다. 다만 동력 유지 장치가 필요합니다.',
          mission: '함께 성장하는 작은 프로젝트를 유지하면 관계 활력이 오래갑니다.'
        },
        low_hot_light: {
          archive: '감정 표현 방식 차이가 크게 체감되는 조합입니다. 같은 말도 서로 다르게 받아들입니다.',
          mission: '표현 강도를 맞추는 합의 문장을 미리 정해 오해를 줄이세요.'
        },
        low_calm_light: {
          archive: '서로를 무난하게 대하지만 깊은 연결이 늦게 형성될 수 있는 조합입니다.',
          mission: '관계를 유지할 공통 의제와 만남 주기를 명확히 하면 신뢰가 천천히 깊어집니다.'
        }
      };
      var picked = variants[key] || variants.mid_calm_light;
      if (Number.isFinite(D) && D % 2 === 0) {
        return {
          archive: picked.archive + ' 짝수 거리 조합 특성상 합의가 빠르면 반등도 빠른 편입니다.',
          mission: picked.mission
        };
      }
      return picked;
    }

    function applyArchiveVariance(base, D) {
      if (!base) return base;
      var variant = archiveVariantByState(base, D);
      if (variant && variant.archive) {
        base.archiveStory = (base.archiveStory ? (base.archiveStory + ' ') : '') + variant.archive;
      }
      if (variant && variant.mission) {
        base.mission = (base.mission ? (base.mission + ' ') : '') + variant.mission;
      }
      return base;
    }

    // 관계 데이터 산출
    function resolve(D, distInfo, context) {
      var base = {};
      var tier = distInfo.tier;

      if (D === 0) {
        var mg = magnetism(tier, 85);
        base = {
          type: '명(命) — 영혼의 거울',
          typeLabel: '영혼의 거울 · 命',
          stamp: '동숙명연 (同宿命緣)',
          score: 88, temperature: 78, magnetism: mg,
          palette: ['#6c5ce7', '#a29bfe'],
          theme: visualTheme('mirror'),
          icon: '🪞',
          pastLife: { role: '전생의 쌍둥이 영혼', karma: '분리될 수 없었던 자아의 두 반쪽' },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9307_prop_label"), text: '말 한 마디, 눈빛 하나로 수천 단어가 전달됩니다. 언어 이전의 주파수가 일치하는 유일한 인연.' },
            { icon: '🧠', label: _sajuQuantumText("sq_9308_prop_label"), text: '상대가 모르는 분야를 당신이 알고, 당신이 두려운 선택을 상대가 먼저 합니다. 서로의 블라인드 스팟을 자연스럽게 채웁니다.' },
            { icon: '💜', label: _sajuQuantumText("sq_9309_prop_label"), text: '혼자면 두려운 결정도, 이 사람 곁에서는 용기가 됩니다. 세상 가장 강한 심리적 안전망.' }
          ],
          archiveStory: '수천 년 전, 하나의 별이 두 조각으로 분리되었습니다. 한 조각은 동쪽 하늘로, 다른 한 조각은 서쪽 하늘로 흩어졌습니다. 수만 번의 윤회를 거쳐 두 조각은 같은 시대, 같은 땅 위에 인간으로 태어났습니다. 처음 눈이 마주치는 순간 — 설명할 수 없는 기시감(旣視感)이 전신을 훑습니다. 그것은 기억이 아니라, 존재의 인식입니다.',
          mission: '현재의 조우에서 두 사람은 이미 서로를 알아봅니다. 문제는 "너무 잘 안다"는 착각입니다. 미래의 과제는 명확합니다 — 서로를 거울이 아닌 독립된 별로 보는 법을 배우는 것. 그것이 이 인연의 완성입니다.',
          prescription: [
            '🔭 월 1회 서로가 전혀 모르는 새로운 취미나 분야에 도전하세요. 낯섦이 경이로움을 되살립니다.',
            '📜 감정이 격해질 때 "나는 거울이 아닌 독립된 존재다"를 세 번 되뇌세요.',
            '상대의 단점을 발견할 때, 그것이 내 안의 반응과도 연결되는지 함께 살펴보세요. 그 지점에서 관계의 조율이 시작됩니다.'
          ],
          shadow: '나의 약한 반응까지 또렷하게 비추는 관계입니다. 서로를 지나치게 동일시하면 경계가 흐려질 수 있습니다.'
        };

      } else if (D === 9 || D === 18) {
        // 정본 배정표상 순행 +18 이 나=業(빚진 쪽), +9 가 나=胎(빚 준 쪽)다.
        var isDebtor = (D === 18);
        var mg2 = magnetism(tier, 75);
        base = {
          type: isDebtor ? '업(業) — 전생의 채무자' : '태(胎) — 전생의 채권자',
          typeLabel: isDebtor ? '전생의 빚 · 業' : '전생의 채권 · 胎',
          stamp: isDebtor ? '채무인연 (債務因緣)' : '채권인연 (債權因緣)',
          score: 78, temperature: 70, magnetism: mg2,
          palette: ['#fd79a8', '#e17055'],
          theme: visualTheme('karma'),
          icon: isDebtor ? '⛓️' : '👑',
          pastLife: { role: isDebtor ? '은인과 빚진 자' : '헌신자와 수혜자', karma: isDebtor ? '갚지 못한 전생의 목숨값' : '돌려받지 못한 전생의 희생' },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9334_prop_label"), text: isDebtor ? '이 인연 앞에서 영혼이 저절로 낮아집니다. 이기적 자아가 녹아내리며 진정한 헌신의 근육이 자랍니다.' : '당신의 존재 자체가 상대에게 성장의 에너지가 됩니다. 아무것도 하지 않아도 상대를 앞으로 나아가게 만드는 힘.' },
            { icon: '💼', label: _sajuQuantumText("sq_9335_prop_label"), text: isDebtor ? '상대는 당신이 막혀 있는 문을 열어줍니다. 이 인연을 통해 당신의 경력, 기회, 인맥이 비약적으로 성장합니다.' : '당신 주변에는 늘 당신을 위해 준비된 사람들이 있습니다. 이 인연이 그 문을 여는 열쇠가 됩니다.' },
            { icon: '💜', label: _sajuQuantumText("sq_9336_prop_label"), text: isDebtor ? '아무 이유 없이 상대 곁에 있으면 마음이 안정됩니다. 그것이 전생의 빚이 주는 의외의 선물 — 조건 없는 포용감.' : '당신의 가치를 가장 먼저 알아보는 눈. 세상이 외면해도 이 사람만큼은 당신 편입니다.' }
          ],
          archiveStory: isDebtor
            ? '전생의 어느 전쟁터, 당신은 부상으로 쓰러진 채 죽음을 기다렸습니다. 상대가 자신의 목숨을 걸고 당신을 구했습니다. 당신은 그 빚을 갚을 기회도 없이 먼저 세상을 떠났습니다. 수백 년이 흘러 현생에 다시 태어난 두 사람 — 당신의 영혼은 기억하지 못해도, 가슴 깊은 곳에서 이 사람 앞에 무릎이 저절로 꺾이는 이유가 있습니다.'
            : '전생에 당신은 사랑하는 이를 위해 모든 것을 포기했습니다. 지위도, 재산도, 때로는 목숨까지. 그 헌신은 갚아지지 않은 채 시간 속에 묻혔습니다. 현생에서 당신은 그 상대를 다시 만납니다 — 이번에는 그가 당신에게 무엇이든 해주려 합니다. 그것이 우주가 정산하는 방식입니다.',
          mission: '이 인연의 미래 과제는 \"청산\"입니다. 업(業)과 태(胎)는 영원히 이어지는 관계가 아닙니다. 충분히 베풀고, 충분히 받은 후에는 집착 없이 놓아줄 수 있어야 비로소 이 카르마가 완성됩니다.',
          prescription: [
            isDebtor ? '🌸 상대에게 받은 것을 당연히 여기지 마세요. 감사의 표현을 습관화하는 것이 카르마 청산의 첫 걸음입니다.' : '🌸 상대를 위해 베풀되, 그 결과에 집착하지 마세요. 베푸는 행위 자체가 당신의 카르마를 완성합니다.',
            '📖 이 관계에서 내가 성장시킨 덕목(인내, 헌신, 감사)을 기록하세요. 그것이 이 생에 가져갈 진짜 자산입니다.',
            '🕊️ 이 인연이 끝날 때 원망 없이 놓아줄 준비를 항상 해두세요. 집착이 카르마를 연장합니다.'
          ],
          shadow: isDebtor ? '자신도 모르게 일방적으로 받기만 하는 패턴이 굳어집니다. 상대가 탈진하기 전에 의식적으로 균형을 되찾아야 합니다.' : '퍼주는 것이 익숙해져 스스로를 소모시킵니다. 자신을 돌보는 것이 이 인연을 지키는 가장 이타적인 방법입니다.'
        };

      } else if ([1, 10, 19, 8, 17, 26].includes(D)) {
        var isNear = (tier === 'near' || tier === 'same');
        // 순행 +8/17/26 이 나=榮(먼저 베푸는 자리), +1/10/19 가 나=親(그 곁에서 자라는 자리).
        var isBenefactor = [8, 17, 26].includes(D);
        var mg3 = magnetism(tier, isNear ? 97 : 90);
        base = {
          type: '영친(榮親) — 번영의 동반자',
          typeLabel: '황금빛 번영 · 榮親',
          stamp: '천복인연 (天福因緣)',
          score: isNear ? 97 : 92, temperature: isNear ? 88 : 80, magnetism: mg3,
          palette: ['#00b894', '#55efc4'],
          theme: visualTheme('golden'),
          icon: '🌟',
          pastLife: {
            role: isBenefactor ? '먼저 내어놓은 사람과 그 곁에서 자란 사람' : '곁에서 자란 사람과 먼저 내어놓은 사람',
            karma: isBenefactor
              ? '내가 나눈 몫이 상대의 길을 열어 주었던 시간'
              : '상대가 나눈 몫에 기대어 내 길이 열렸던 시간'
          },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9363_prop_label"), text: '두 사람이 함께 있을 때 서로의 가능성을 더 쉽게 끌어내는 흐름입니다. 안정감과 응원이 잠재력을 현실로 옮기는 힘이 됩니다.' },
            { icon: '💼', label: _sajuQuantumText("sq_9364_prop_label"), text: '두 사람이 함께 서면 돈과 사람의 흐름이 같이 살아납니다. 인맥이 넓어지고 서로의 기회가 톱니처럼 맞물립니다. 함께 하는 일은 계획을 종이에 적고 꾸준히 맞춰 갈 때 궤도에 오릅니다.' },
            { icon: '💜', label: _sajuQuantumText("sq_9365_prop_label"), text: '상대 앞에서는 마음의 경계가 조금씩 부드러워집니다. 이해와 수용의 에너지가 흐르기 때문에, 이 관계 안에서 두 사람 모두 더 자연스러운 자신에게 가까워질 수 있습니다.' }
          ],
          archiveStory: '전생의 황금기, 두 사람은 같은 마을의 이웃이었습니다. 수확의 시절에는 먼저 이웃에게 곡식을 나눴고, 가뭄의 해에는 서로의 우물을 공유했습니다. 그 수십 년의 선업(善業)이 하늘에 쌓여 현생에 \"복의 카르마\"로 결실을 맺었습니다. 이 인연이 기쁜 것은, 우연이 아니라 당신들이 쌓아온 빛의 결과이기 때문입니다.',
          mission: '현생에서 이 인연의 과제는 번영의 에너지를 세상으로 확장하는 데 있습니다. 두 사람만의 화원에 갇히지 말고, 주변 사람들에게도 동일한 따스함을 전파할 때 이 인연은 오래 맑게 이어지기 쉽습니다.',
          prescription: [
            '🌱 함께 공동의 목표를 세우고, 그 과정을 즐기세요. 결과보다 여정이 이 인연의 황금빛을 유지합니다.',
            '💡 주기적으로 하나씩 새로운 도전을 시작하세요. 편안함은 이 인연의 자산이지만 자극이 없으면 성장이 멈춥니다.',
            '🤝 이 인연의 에너지를 제3자(친구, 가족, 커뮤니티)에게도 나누세요. 베풀수록 이 복은 배가 됩니다.'
          ],
          shadow: '너무 편안해서 긴장감이 사라집니다. 설렘은 노력 없이 유지되지 않습니다 — 의도적인 낯섦을 만들지 않으면 황금빛이 바랩니다.'
        };

      } else if ([2, 11, 20, 7, 16, 25].includes(D)) {
        var isNearU = (tier === 'near');
        // 순행 +2/11/20 이 나=友(먼저 다가가는 자리), +7/16/25 가 나=衰(그 마음을 받는 자리).
        var isTender = [2, 11, 20].includes(D);
        var mg4 = magnetism(tier, isNearU ? 83 : 76);
        base = {
          type: '우쇠(友衰) — 달의 안식처',
          typeLabel: '고요한 달의 인연 · 友衰',
          stamp: '월하인연 (月下因緣)',
          score: isNearU ? 85 : 78, temperature: isNearU ? 72 : 65, magnetism: mg4,
          palette: ['#74b9ff', '#a29bfe'],
          theme: visualTheme('lake'),
          icon: '🌙',
          pastLife: {
            role: isTender ? '먼저 다가간 사람과 그 곁에 머문 사람' : '곁에 머문 사람과 먼저 다가온 사람',
            karma: isTender
              ? '내가 기울인 마음이 이 인연을 이어 왔던 시간'
              : '상대가 기울인 마음에 기대어 머물렀던 시간'
          },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9390_prop_label"), text: '이 사람 곁에 있으면 세상의 소음이 전부 꺼집니다. 우주적 고요함이 마음 깊은 곳의 불안을 잠재웁니다. 두 사람만의 주파수가 세상 가장 평온한 공간을 만듭니다.' },
            { icon: '💼', label: _sajuQuantumText("sq_9391_prop_label"), text: '취향과 미적 감각이 절묘하게 맞습니다. 함께하는 모든 활동에서 완전한 \"취향 일치\"를 경험하며, 서로의 창의력이 시너지를 일으키는 관계.' },
            { icon: '💜', label: _sajuQuantumText("sq_9392_prop_label"), text: '판단 없이 들어주는 귀. 세상 어디에도 없는 완전한 공감의 에너지. 이 인연 안에서 두 사람은 진정한 \"쉼\"을 얻습니다.' }
          ],
          archiveStory: '전생의 어느 시대, 두 사람은 깊은 산속에서 붓과 먹으로 세상을 담았습니다. 권력도, 재물도 없었지만 서로의 예술에서 우주를 보았습니다. 현실의 책임에서 달아난 그 순수한 시절의 기억이 현생에서 \"이 사람 곁에서는 유난히 힘이 덜 든다\"는 감각으로 남아있습니다.',
          mission: '이 인연의 미래 과제는 \"현실로 내려오는 것\"입니다. 아름다운 판타지에만 머물면 두 사람은 서로에게 영원한 \"환상 속 존재\"가 됩니다. 현실의 불편함을 함께 겪어낼 때, 달의 호수는 생명력 있는 강이 됩니다.',
          prescription: [
            '🌕 의도적으로 현실적인 활동(예산 짜기, 일상 계획, 집안일 공유 등)을 함께 경험하세요. 환상이 아닌 실재로 만날 때 이 인연은 더 깊어집니다.',
            '🎨 두 사람만의 창의적인 프로젝트를 시작하세요. 취향의 일치를 생산적 결과물로 이어갈 때 관계에 새로운 의미가 더해집니다.',
            '💬 불편한 감정도 솔직하게 말하는 연습을 하세요. 이 인연의 가장 큰 위험은 \"불편함을 말하지 못하는 친절함\"입니다.'
          ],
          shadow: '생활력과 책임감이 개입되는 순간 균열이 옵니다. 현실의 무게를 함께 들지 않으면 이 달빛은 원망으로 바뀝니다.'
        };

      } else if ([4, 13, 22, 5, 14, 23].includes(D)) {
        var isDriving = [4, 13, 22].includes(D);
        var mg5 = magnetism(tier, 65);
        base = {
          type: isDriving ? '성위(成危) — 내가 이끄는 동맹' : '성위(成危) — 상대가 이끄는 동맹',
          typeLabel: isDriving ? '나의 드라이브 · 成' : '상대의 드라이브 · 成',
          stamp: isDriving ? '주도지합 (主導之合)' : '수행지합 (隨行之合)',
          score: 65, temperature: 58, magnetism: mg5,
          palette: ['#0984e3', '#74b9ff'],
          theme: visualTheme('castle'),
          icon: isDriving ? '🏛️' : '🗝️',
          pastLife: { role: isDriving ? '제국을 건설한 군주와 책사' : '설계자와 시공자', karma: '거대한 목표를 완성하기 위한 역할의 결합' },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9417_prop_label"), text: isDriving ? '당신의 비전이 상대를 통해 현실이 됩니다. 말로만 존재하던 꿈이 이 인연을 통해 물질 세계로 내려옵니다.' : '상대의 지도 아래 당신의 숨겨진 재능이 비로소 무대를 얻습니다. 혼자였다면 평생 몰랐을 당신의 진짜 능력이 드러납니다.' },
            { icon: '💼', label: _sajuQuantumText("sq_9418_prop_label"), text: '완벽한 역할 분담이 이뤄집니다. ' + (isDriving ? '당신의 방향 설정 능력과 상대의 실행력이 결합하여 1+1=11이 되는 시너지.' : '상대의 장기 기획력과 당신의 디테일한 실행이 맞물려 최고의 결과물을 만듭니다.') },
            { icon: '💜', label: _sajuQuantumText("sq_9419_prop_label"), text: '서로에게 \"가장 믿을 수 있는 사람\"이 됩니다. 이 관계 안에서 능력 있는 자신의 모습을 발견하며 자존감이 자랍니다.' }
          ],
          archiveStory: '전생의 어느 위대한 왕국, 두 사람은 함께 미완의 제국을 완성시켰습니다. ' + (isDriving ? '당신은 방향을 잡았고, 상대는 그 방향대로 세상을 조각했습니다.' : '상대가 제국의 청사진을 그렸고, 당신이 그것을 현실로 만들었습니다.') + ' 감정 없이, 순수한 목표만으로 달린 그 시절의 에너지가 현생에서 \"이 사람과 함께라면 무엇이든 될 것 같다\"는 근거 있는 확신으로 나타납니다.',
          mission: '이 인연의 최대 과제는 \"목표 없이도 함께할 수 있는가\"입니다. 공동의 프로젝트가 끝나면 두 사람의 관계도 흔들립니다. 역할을 넘어 서로를 \"사람\"으로 보는 연습이 이 동맹을 영원하게 만듭니다.',
          prescription: [
            '📋 공동의 프로젝트나 목표를 항상 하나씩 유지하세요. 이 인연은 향하는 방향이 있을 때 가장 빛납니다.',
            '🧡 업무와 일상의 경계를 의도적으로 만드세요. 역할로만 만나지 말고, 역할을 내려놓은 순수한 교류 시간을 확보하세요.',
            '🔑 갈등이 생기면 항상 \"공동의 목표\"를 먼저 재확인하세요. 방향이 같으면 방법의 차이는 언제든 조율 가능합니다.'
          ],
          shadow: '감정이 개입될수록 이해관계가 복잡해집니다. 역할이 사라지면 이 관계의 의미도 함께 흔들립니다.'
        };

      } else {
        // 안·괴 관계 (D: 3,12,21 / 6,15,24)
        var roleInfo = ankaiRole(D);
        var isAn = roleInfo && roleInfo.me === '安(안정자)';
        var distAdj = tier === 'near' ? 8 : (tier === 'middle' ? 0 : -8);
        var mg6 = magnetism(tier, 45 + distAdj);
        base = {
          type: '안·괴(安·壞) — ' + (roleInfo ? roleInfo.me + ' 포지션' : '파괴적 매혹'),
          typeLabel: '폭풍 속의 불꽃 · 安壞',
          stamp: tier === 'near' ? '숙명적 굴레(宿命的 羈絆)' : (tier === 'middle' ? '위험한 매혹(危險的 魅惑)' : '전설적 끌림(傳說的 引力)'),
          score: Math.max(22, Math.min(52, 40 + distAdj)),
          temperature: Math.max(62, Math.min(96, 85 + distAdj)),
          magnetism: mg6,
          palette: ['#d63031', '#ff7675'],
          theme: visualTheme('storm'),
          icon: roleInfo ? roleInfo.icon : '⚡',
          ankaiRole: roleInfo,
          distTier: tier,
          pastLife: {
            role: isAn ? '흔들린 사람과 흔든 사람' : '흔든 사람과 흔들린 사람',
            karma: isAn
              ? '상대가 몰고 온 파장을 내가 견디며 자리를 지켰던 기억'
              : '내가 일으킨 파장이 상대의 자리를 바꾸어 놓았던 기억'
          },
          advantages: [
            { icon: '🌌', label: _sajuQuantumText("sq_9451_prop_label"), text: isAn
              ? '상대의 기운이 당신의 익숙한 방식을 흔듭니다. 그 자극을 잘 다루면 미뤄 둔 변화와 성장을 시작하는 계기가 됩니다.'
              : '당신의 존재 자체가 상대에게 혁명을 일으킵니다. 당신이 닿는 곳에서 변화가 시작되고, 그 변화는 상대를 더 높은 차원으로 끌어올립니다.' },
            { icon: '💼', label: _sajuQuantumText("sq_9454_prop_label"), text: tier === 'near'
              ? '이 인연을 통해 당신은 안전지대 밖으로 강제로 끌려나갑니다. 그 불편한 성장이 커리어와 경제적 도약을 만듭니다.'
              : '상대는 당신이 생각지도 못한 각도에서 문제를 해결합니다. 그 이질적인 접근이 당신의 사고를 확장시키는 최고의 자산입니다.' },
            { icon: '💜', label: _sajuQuantumText("sq_9457_prop_label"), text: '상처를 주지만 진심을 다하는 유일한 존재. 이 사람만큼 당신을 알면서도 그 앎으로 당신을 뒤흔드는 이는 없습니다. 극한의 자극이 역설적으로 살아있음을 증명합니다.' }
          ],
          archiveStory: tier === 'near'
            ? '전생의 핏빛 왕조, 두 사람은 왕위를 다투는 경쟁자였습니다. 서로에게 치명상을 입히고, 그러면서도 서로를 인정하는 모순된 감정 속에서 생을 마감했습니다. 그 미완의 감정이 현생에서 \"처음 만났는데 왜 이렇게 강렬하지\"라는 느낌으로 나타납니다. 끌림의 정체는 미완의 전쟁이고, 그 전쟁을 끝내는 것이 현생의 과제입니다.'
            : '전생에 두 사람은 서로 다른 나라의 전사였습니다. 수십 번의 전투에서 맞부딪쳤지만 결국 서로를 죽이지 못했습니다. 그 망설임의 이유를 알기도 전에 생이 끝났습니다. 현생에서 그 이유를 완성해야 합니다 — 그것이 증오였는지, 사랑이었는지를.',
          mission: '이 인연의 미래 과제는 분명합니다. 부수는 대신 바꾸는 쪽을 택하는 것입니다. 충돌의 에너지를 창조로 돌릴 때, 이 두 사람은 우주에서 가장 강렬한 혁신의 파트너가 됩니다. 파괴가 끝난 자리에서 새로운 세계가 시작됩니다.',
          prescription: [
            isAn
              ? '🛡️ 먼저 당신의 에너지 경계를 설정하세요. \"No\"를 말하는 연습이 이 인연에서 당신을 지키는 가장 강한 무기입니다.'
              : '⚔️ 당신의 파괴 충동이 발동할 때, 그것을 \"언어\"로 표현하세요. 행동으로 표출되는 파괴는 결국 당신에게 돌아옵니다.',
            '🔥 두 사람의 충돌 에너지를 공동의 창작물(사업, 예술, 프로젝트)로 전환하세요. 그 에너지의 방향을 \"내부\"에서 \"외부\"로 돌리는 순간, 세상이 바뀝니다.',
            '감정이 과열되기 전, 24시간의 물리적 거리를 규칙으로 삼으세요. 식힌 뒤 대화할 때 이 관계의 배움이 더 분명해집니다.'
          ],
          shadow: isAn
            ? '상대의 에너지에 잠식되면 당신이 먼저 소진됩니다. 빛날수록 더 타버리는 구조 — 이 인연의 가장 위험한 함정입니다.'
            : '파괴의 힘은 반드시 부메랑으로 돌아옵니다. 지배가 아닌 공존을 선택하지 않으면, 당신이 가장 아끼는 것을 스스로 무너뜨리게 됩니다.'
        };
      }

      var resolved = applyArchiveVariance(base, D);
      // 안괴 분기만 자리를 채워 왔다. 나머지 21개 거리도 같은 정본 자리를 갖게 여기서 채운다.
      if (!resolved.ankaiRole) resolved.ankaiRole = syRoleFromForwardDistance(D);
      // 관계 판정의 단일 payload. 아래 렌더러·요약·프롬프트는 여기서만 자리와 방향을 읽는다.
      resolved.relationDirection = syBuildRelationDirection(D);
      var myIdx = context && context.myIdx != null ? syWheelNormalizeIndex(context.myIdx) : null;
      var partnerIdx = context && context.partnerIdx != null ? syWheelNormalizeIndex(context.partnerIdx) : null;

      if (myIdx != null && partnerIdx != null) {
        var metrics = buildAdvancedCompatMetrics(myIdx, partnerIdx, resolved, distInfo, D);
        resolved.compatibilityIndex = metrics.compatibilityIndex;
        resolved.distanceMetrics = metrics.distanceMetrics;
        resolved.roleActionGuide = metrics.roleActionGuide;
        resolved.elementHarmony = metrics.elementHarmony;
        resolved.strengthShadowMap = metrics.strengthShadowMap;
        resolved.relationVariant = metrics.relationVariant;
      } else {
        resolved.compatibilityIndex = clampCompat(resolved.score, 25, 99);
        resolved.distanceMetrics = buildDistanceMetrics(D, distInfo);
        resolved.relationVariant = buildRelationVariant(D, distInfo, resolved);
      }

      return resolved;
    }

    return { resolve: resolve, calcDistance: calcDistance, tempLabel: tempLabel, ankaiRole: ankaiRole, magnetism: magnetism, visualTheme: visualTheme };
  })();
  // ── End SukuyoCompatEngine ──────────────────────────────────────────

  var SukuyoRadarEngine = (function() {
    var PURPOSE_LABELS = {
      love: '연애',
      reunion: '재회',
      marriage: '결혼',
      friend: '친구',
      family: '가족',
      business: '동업/비즈니스',
      work: '직장/상사/동료',
      general: '전체 분석'
    };
    var SCORE_RANGES = {
      '명': { attraction:[65,80], stability:[60,75], exhaustion:[35,55], longevity:[55,75], growth:[40,60] },
      '업태': { attraction:[75,95], stability:[45,65], exhaustion:[55,80], longevity:[50,75], growth:[65,90] },
      '영친': { attraction:[60,80], stability:[75,95], exhaustion:[20,45], longevity:[75,95], growth:[45,70] },
      '우쇠': { attraction:[55,75], stability:[50,70], exhaustion:[45,70], longevity:[45,70], growth:[65,85] },
      '안괴': { attraction:[80,98], stability:[25,55], exhaustion:[70,95], longevity:[30,65], growth:[75,95] },
      '성위': { attraction:[60,85], stability:[45,70], exhaustion:[50,75], longevity:[50,75], growth:[70,90] }
    };
    var RELATION_COPY = {
      '명': {
        title: '거울처럼 닮아 빠르게 알아보는 인연',
        subtitle: '익숙함과 반복이 함께 머무는 관계',
        summary: '두 사람 사이에는 처음부터 오래 알던 듯한 결이 드러납니다. 말투, 감정 반응, 선택 기준이 닮아 빠르게 가까워지지만, 같은 약점이 동시에 올라오면 둘 다 물러서기 어려울 수 있습니다.',
        chemistry: '닮은 감각이 친밀감을 빠르게 엽니다. 서로가 좋아하는 속도와 싫어하는 장면을 빨리 알아채며, 사소한 농담이나 생활 취향에서도 공명이 살아납니다.',
        risk: '반복되는 단점이 서로를 비추면 답답함이 커질 수 있습니다. 상대를 고치려 하기보다 같은 패턴이 올라오는 순간을 함께 멈추는 약속이 필요합니다.',
        advice: '닮은 점을 증명하려 애쓰기보다 차이를 작게라도 남겨 두세요. 각자의 시간, 돈, 감정 회복법을 따로 인정할 때 거울 인연이 오래 빛납니다.',
        oneLine: '서로를 거울처럼 비추는 인연이니, 닮음보다 반복 관리가 오래 가는 열쇠입니다.'
      },
      '업태': {
        title: '설명하기 어려운 잔상이 남는 인연',
        subtitle: '오래된 서사와 미완의 숙제가 스미는 관계',
        summary: '이 관계에는 이유 없이 신경 쓰이는 기운이 강하게 떠오릅니다. 의미감은 깊지만 관계의 형태가 흐리면 기다림과 해석이 길어지기 쉽습니다.',
        chemistry: '말보다 분위기가 먼저 닿습니다. 짧은 만남 뒤에도 오래 생각나고, 서로의 삶에 흔적을 남기는 힘이 짙게 흐릅니다.',
        risk: '미련과 책임감이 뒤섞이면 관계를 정리하거나 새로 세우는 일이 늦어질 수 있습니다. 감정의 깊이보다 현실의 약속이 지켜지는지를 보아야 합니다.',
        advice: '이 인연을 살리려면 이름 붙일 수 있는 약속을 만드세요. 기다림, 연락, 만남의 기준이 현실에서 선명해질수록 잔상은 따뜻한 기억으로 가라앉습니다.',
        oneLine: '깊은 잔상이 남는 인연이지만, 현실의 약속이 없으면 마음만 오래 머무릅니다.'
      },
      '영친': {
        title: '편안함이 오래 자라는 인연',
        subtitle: '보호와 친밀감이 생활 속에 스미는 관계',
        summary: '이 관계는 자극보다 안정감이 먼저 드러납니다. 함께 있을수록 생활 리듬이 맞고, 정서적으로 기대기 쉬운 구조가 열립니다.',
        chemistry: '폭발적인 긴장보다 은근한 다정함이 깊어집니다. 작은 배려와 반복되는 신뢰가 두 사람의 온도를 차분히 올립니다.',
        risk: '너무 익숙해지면 표현이 줄고 가족 같은 분위기로 굳을 수 있습니다. 편안함을 당연하게 여기면 설렘의 불씨가 약해집니다.',
        advice: '고마움과 애정을 의식적으로 표현하세요. 정해진 데이트, 안부 리듬, 생활 배려를 작게 반복하면 오래 갈 가능성이 크게 살아납니다.',
        oneLine: '편안함이 강한 인연이니, 익숙함 속에서도 애정 표현을 놓치지 마세요.'
      },
      '우쇠': {
        title: '서로의 속도 차이를 배우는 인연',
        subtitle: '감정 온도와 역할 차이가 드러나는 관계',
        summary: '두 사람은 서로의 부족한 부분을 비추지만 감정 온도가 다르게 느껴질 수 있습니다. 한쪽은 더 기대고 싶고, 다른 한쪽은 거리를 두고 싶어질 수 있습니다.',
        chemistry: '서로 다른 표현 방식이 오히려 배움이 됩니다. 같은 방식으로 사랑받으려 하기보다 상대의 언어를 알 때 관계가 부드러워집니다.',
        risk: '한쪽이 더 맞춰준다는 느낌이 쌓이면 서운함이 늦게 올라옵니다. 배려가 의무처럼 굳기 전에 역할과 기대치를 다시 나누어야 합니다.',
        advice: '연락, 만남, 돈, 시간의 기준을 서로의 언어로 합의하세요. 애정의 양보다 표현 방식의 차이를 이해할 때 이 인연은 오래 안정됩니다.',
        oneLine: '속도 차이가 있는 인연이니, 같은 방식의 애정을 요구하기보다 표현법을 맞추세요.'
      },
      '안괴': {
        title: '강하게 끌리지만 서로를 흔드는 인연',
        subtitle: '자극과 균열이 동시에 떠오르는 관계',
        summary: '이 관계는 처음부터 강하게 당기지만 시간이 지나면 서로의 약한 부분을 건드리기 쉽습니다. 끌림은 빠르게 올라가지만 안정감은 천천히 만들어야 합니다.',
        chemistry: '시선과 감정의 반응이 빠릅니다. 서로에게 인생의 방향을 바꾸는 자극이 될 수 있으며, 익숙한 관계에서는 느끼기 어려운 강렬함이 흐릅니다.',
        risk: '감정 확인을 반복하거나 상대를 시험하는 방식으로 가면 소모도가 커집니다. 통제, 불안, 자존심 싸움이 잦아질 때는 거리 두기와 경계 설정이 필요합니다.',
        advice: '약속, 연락, 돈, 관계 경계를 분명히 정하세요. 두려움이나 압박이 커지고 일상이 위축된다면 믿을 수 있는 사람이나 전문 상담의 도움을 함께 요청해야 합니다.',
        oneLine: '강한 끌림은 선명하지만, 경계와 회복 규칙이 없으면 서로를 지치게 합니다.'
      },
      '성위': {
        title: '성장 자극이 강하게 흐르는 인연',
        subtitle: '목표와 역할이 관계를 움직이는 구조',
        summary: '이 관계는 편안함보다 성장 자극이 강합니다. 서로에게 동기부여가 되지만, 관계가 경쟁이나 평가처럼 느껴지면 피로감이 커질 수 있습니다.',
        chemistry: '함께 목표를 세울 때 빛이 납니다. 서로의 가능성을 보게 만들고, 느슨해진 삶의 리듬을 다시 세우는 힘이 있습니다.',
        risk: '성과와 비교가 감정의 자리까지 들어오면 관계가 과제처럼 무거워집니다. 잘하려는 마음이 평가와 통제로 바뀌지 않게 살펴야 합니다.',
        advice: '공동 목표는 세우되 감정까지 성과처럼 다루지 마세요. 칭찬, 휴식, 실패를 받아주는 언어가 있어야 성장의 자극이 오래 따뜻하게 남습니다.',
        oneLine: '서로를 성장시키는 인연이니, 목표보다 감정의 숨을 먼저 챙기세요.'
      }
    };
    var PURPOSE_COPY = {
      love: {
        '명': '연애에서는 닮은 감각이 빠르게 설렘으로 열리지만, 같은 불안이 동시에 올라오면 확인을 반복하기 쉽습니다. 표현은 자주, 판단은 천천히 두세요.',
        '업태': '연애에서는 쉽게 잊히지 않는 잔상이 강합니다. 그리움만으로 관계를 밀지 말고 실제 만남과 약속의 성실함을 기준으로 삼으세요.',
        '영친': '연애에서는 안정감이 깊은 매력으로 흐릅니다. 설렘이 잔잔해져도 애정 표현과 작은 이벤트를 놓치지 않으면 오래 따뜻합니다.',
        '우쇠': '연애에서는 감정 온도차가 핵심입니다. 상대의 표현이 내 기대와 다르더라도 애정이 없는 것으로 단정하지 마세요.',
        '안괴': '연애에서는 끌림이 빠르지만 불안도 빠르게 올라옵니다. 시험, 잠수, 통제로 마음을 확인하려는 흐름은 즉시 멈추어야 합니다.',
        '성위': '연애에서는 서로의 성장을 응원할 때 빛납니다. 다만 조언이 평가처럼 들리지 않게 다정한 표현을 먼저 세우세요.'
      },
      reunion: {
        '명': '재회에서는 익숙한 장점과 같은 갈등이 함께 돌아옵니다. 다시 시작한다면 이전에 반복된 말투와 회피 방식을 먼저 바꾸어야 합니다.',
        '업태': '재회에서는 미련이 깊게 남기 쉽습니다. 가능성보다 재회 뒤 유지 조건, 연락 규칙, 관계 이름이 먼저 정해져야 합니다.',
        '영친': '재회에서는 편안함이 다시 문을 엽니다. 다만 익숙함에 기대어 예전 문제를 덮으면 같은 장면이 되살아납니다.',
        '우쇠': '재회에서는 누가 더 맞추었는지의 기억이 중요합니다. 균형을 회복할 구체적 약속 없이는 서운함이 다시 쌓입니다.',
        '안괴': '재회에서는 끌림보다 안전한 거리와 경계가 먼저입니다. 집착, 감시, 위협이 있었던 관계라면 재회보다 보호와 도움 요청이 우선입니다.',
        '성위': '재회에서는 함께 달라질 목표가 있을 때 힘이 납니다. 그러나 관계를 증명 과제로 만들면 다시 피로해집니다.'
      },
      marriage: {
        '명': '결혼에서는 생활 취향이 닮아 빠르게 안정될 수 있습니다. 대신 돈, 가족, 휴식 방식의 반복 갈등을 미리 문장으로 정해야 합니다.',
        '업태': '결혼에서는 의미감만으로는 부족합니다. 책임 분담과 경제 기준이 선명할수록 오래된 인연감이 현실의 안정으로 내려옵니다.',
        '영친': '결혼에서는 생활 안정성이 강하게 열립니다. 다만 익숙함 속에서 감사 표현이 사라지지 않도록 작은 의식을 남겨 두세요.',
        '우쇠': '결혼에서는 역할 차이를 세밀하게 나누어야 합니다. 한쪽의 양보가 당연해지지 않게 가사, 돈, 가족 경계를 정하세요.',
        '안괴': '결혼에서는 감정 과열과 통제 욕구를 조심해야 합니다. 갈등이 커질 때 제3의 상담 구조를 두면 소모를 줄일 수 있습니다.',
        '성위': '결혼에서는 공동 목표가 큰 힘이 됩니다. 집, 일, 돈의 목표와 별개로 둘만의 휴식 시간을 반드시 지켜야 합니다.'
      },
      friend: {
        '명': '친구로는 말하지 않아도 통하는 편안함이 큽니다. 다만 같은 약점이 부딪힐 때 서로를 놀리거나 단정하지 않아야 오래 갑니다.',
        '업태': '친구로는 오래 기억되는 조력자처럼 남습니다. 마음이 깊어지는 만큼 기대와 부탁의 선을 분명히 두세요.',
        '영친': '친구로는 신뢰가 탄탄하게 자랍니다. 오래 가는 우정의 기운이 강하니 고마움을 자주 표현하면 더 따뜻합니다.',
        '우쇠': '친구로는 서로 다른 생활 리듬을 인정해야 합니다. 자주 보지 않아도 마음이 식은 것은 아닐 수 있습니다.',
        '안괴': '친구로는 강한 자극과 비교심이 섞일 수 있습니다. 경쟁, 소유, 소문으로 흐르면 거리를 두는 편이 좋습니다.',
        '성위': '친구로는 함께 배우고 성장하는 힘이 큽니다. 조언을 많이 주고받되 평가처럼 굳지 않게 웃음과 여백을 남기세요.'
      },
      family: {
        '명': '가족 관계에서는 닮은 반응이 상처 버튼을 빠르게 누를 수 있습니다. 서로를 잘 안다는 말보다 지금의 감정을 새로 들어야 합니다.',
        '업태': '가족 관계에서는 오래된 책임감과 미안함이 남기 쉽습니다. 모든 것을 감당하려 하기보다 가능한 몫을 분명히 나누세요.',
        '영친': '가족 관계에서는 보호와 의지가 자연스럽습니다. 다만 돌봄이 당연해지지 않게 감사와 휴식의 균형을 챙기세요.',
        '우쇠': '가족 관계에서는 역할 고착을 조심해야 합니다. 늘 참는 사람, 늘 결정하는 사람이 정해지면 피로가 깊어집니다.',
        '안괴': '가족 관계에서는 오래된 자존심과 통제감이 크게 흔들릴 수 있습니다. 위협이나 폭력의 신호가 있다면 즉시 도움을 요청하세요.',
        '성위': '가족 관계에서는 기대와 성취 압박이 강해질 수 있습니다. 사랑을 성과로 재지 않는 말이 관계를 부드럽게 합니다.'
      },
      business: {
        '명': '동업에서는 판단 기준이 닮아 속도가 빠릅니다. 대신 같은 blind spot이 생기니 회계, 계약, 책임 범위를 외부 기준으로 고정하세요.',
        '업태': '동업에서는 의미와 비전이 강하게 붙습니다. 돈, 지분, 의사결정권을 흐리게 두면 감정의 잔상이 오래 남습니다.',
        '영친': '동업에서는 신뢰와 생활 리듬이 장점입니다. 느슨해지지 않도록 역할표와 마감 기준을 정하면 안정적으로 갑니다.',
        '우쇠': '동업에서는 강점 보완이 좋지만 한쪽 부담이 커질 수 있습니다. 책임, 비용, 보상 기준을 숫자로 남겨야 합니다.',
        '안괴': '동업에서는 추진력과 갈등이 동시에 큽니다. 돈과 권한을 구두로 두지 말고, 위험 신호가 보이면 즉시 분리 가능한 구조를 두세요.',
        '성위': '동업에서는 목표 달성력이 강합니다. 경쟁심이 내부 평가로 번지지 않게 최종 결정권과 휴식 규칙을 정하세요.'
      },
      work: {
        '명': '직장에서는 업무 감각이 닮아 빠르게 맞습니다. 다만 실수 패턴도 닮을 수 있어 검토 역할을 분리하면 좋습니다.',
        '업태': '직장에서는 묘한 책임감이나 신경 쓰임이 생길 수 있습니다. 개인 감정보다 업무 범위와 피드백 채널을 기준으로 두세요.',
        '영친': '직장에서는 협업 안정감이 좋습니다. 다만 친밀함이 평가와 역할을 흐리지 않게 업무 기준을 분명히 하세요.',
        '우쇠': '직장에서는 속도와 보고 방식 차이가 드러납니다. 서로의 업무 스타일을 맞추면 부족한 부분을 잘 보완합니다.',
        '안괴': '직장에서는 평가, 권한, 감정 소모가 예민하게 흔들릴 수 있습니다. 공개된 기록과 공식 채널을 활용해 경계를 지키세요.',
        '성위': '직장에서는 목표와 성과를 향한 자극이 큽니다. 경쟁이 과열되지 않도록 역할과 칭찬의 균형을 함께 세우세요.'
      },
      general: {
        '명': '전체 흐름에서는 닮음이 빠른 이해로 열립니다. 반복되는 약점을 함께 관리할 때 관계의 질이 안정됩니다.',
        '업태': '전체 흐름에서는 깊은 의미감과 현실 약속의 균형이 관건입니다. 마음만 오래 두지 말고 행동을 확인하세요.',
        '영친': '전체 흐름에서는 오래 가는 편안함이 강합니다. 안정된 관계일수록 표현과 새로움을 의식적으로 남겨야 합니다.',
        '우쇠': '전체 흐름에서는 서로의 다른 속도를 배우는 인연입니다. 기대치를 말로 나누면 소모가 줄어듭니다.',
        '안괴': '전체 흐름에서는 강한 끌림과 소모가 함께 드러납니다. 경계, 회복 시간, 도움 요청의 문을 열어 두세요.',
        '성위': '전체 흐름에서는 성장 자극이 핵심입니다. 목표를 세우되 감정을 성과처럼 다루지 않을 때 오래 갑니다.'
      }
    };
    var PURPOSE_ADJUST = {
      love: { attraction:4, stability:-2, exhaustion:2, longevity:0, growth:1 },
      reunion: { attraction:2, stability:-3, exhaustion:5, longevity:-3, growth:3 },
      marriage: { attraction:-2, stability:5, exhaustion:-2, longevity:6, growth:0 },
      friend: { attraction:-2, stability:4, exhaustion:-3, longevity:4, growth:1 },
      family: { attraction:-4, stability:3, exhaustion:3, longevity:2, growth:1 },
      business: { attraction:-3, stability:2, exhaustion:2, longevity:1, growth:5 },
      work: { attraction:-4, stability:1, exhaustion:2, longevity:0, growth:4 },
      general: { attraction:0, stability:0, exhaustion:0, longevity:0, growth:0 }
    };
    function hash(value) {
      var text = String(value || '');
      var out = 2166136261;
      for (var i = 0; i < text.length; i += 1) {
        out ^= text.charCodeAt(i);
        out = Math.imul(out, 16777619);
      }
      return Math.abs(out >>> 0);
    }
    function clamp(value) {
      return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    }
    function mansionName(data) {
      var name = String(data && data.mansion || '').replace(/숙$/,'').trim();
      return name ? name + '숙' : '미상';
    }
    function distanceKo(distInfo, relationType) {
      if (relationType === '명' || relationType === '업태') return '해당없음';
      var raw = distInfo && Number(distInfo.raw);
      if (!Number.isFinite(raw) || raw <= 0) return '해당없음';
      if (raw <= 4) return '근거리';
      if (raw <= 10) return '중거리';
      return '원거리';
    }
    function relationFromD(D) {
      if (D === 0) return '명';
      if (D === 9 || D === 18) return '업태';
      if ([1, 8, 10, 17, 19, 26].indexOf(D) >= 0) return '영친';
      if ([2, 7, 11, 16, 20, 25].indexOf(D) >= 0) return '우쇠';
      if ([3, 6, 12, 15, 21, 24].indexOf(D) >= 0) return '안괴';
      return '성위';
    }
    // 방향은 단일 payload 에서만 읽는다 — 별도 하드코딩 표를 두지 않는다.
    function directionFromD(D) {
      var payload = syBuildRelationDirection(D);
      if (!payload) return '해당없음';
      return payload.direction.label;
    }
    function scoreFor(relationType, key, seed, purpose, distance) {
      var range = (SCORE_RANGES[relationType] || SCORE_RANGES['명'])[key] || [45,70];
      var low = range[0];
      var high = range[1];
      var base = Math.round((low + high) / 2);
      var driftRaw = hash(seed + ':' + key) % 11;
      var drift = driftRaw - 5;
      if (drift > 0 && drift < 3) drift = 3;
      if (drift < 0 && drift > -3) drift = -3;
      var purposeDelta = (PURPOSE_ADJUST[purpose] || PURPOSE_ADJUST.general)[key] || 0;
      var distanceDelta = 0;
      if (syDistanceTierFromLabel(distance) === 'near') distanceDelta = key === 'attraction' ? 3 : (key === 'exhaustion' ? 2 : 0);
      if (syDistanceTierFromLabel(distance) === 'middle') distanceDelta = (key === 'stability' || key === 'longevity') ? 2 : 0;
      if (syDistanceTierFromLabel(distance) === 'far') distanceDelta = key === 'stability' ? -2 : (key === 'exhaustion' ? -2 : (key === 'longevity' ? 1 : 0));
      return clamp(base + drift + purposeDelta + distanceDelta);
    }
    function buildScores(input, relationType, distance) {
      var seed = [input.userBirthDate, input.partnerBirthDate, input.userMansion, input.partnerMansion, relationType].join('|');
      return {
        attraction: scoreFor(relationType, 'attraction', seed, input.relationshipPurpose, distance),
        stability: scoreFor(relationType, 'stability', seed, input.relationshipPurpose, distance),
        exhaustion: scoreFor(relationType, 'exhaustion', seed, input.relationshipPurpose, distance),
        longevity: scoreFor(relationType, 'longevity', seed, input.relationshipPurpose, distance),
        growth: scoreFor(relationType, 'growth', seed, input.relationshipPurpose, distance)
      };
    }
    function build(input) {
      var myIdx = syWheelNormalizeIndex(input.userMansionIdx);
      var partnerIdx = syWheelNormalizeIndex(input.partnerMansionIdx);
      if (myIdx == null || partnerIdx == null) throw new Error('숙 계산값이 부족합니다.');
      var D = (partnerIdx - myIdx + 27) % 27;
      var distInfo = SukuyoCompatEngine.calcDistance(D);
      var relationType = relationFromD(D);
      var distance = distanceKo(distInfo, relationType);
      var direction = directionFromD(D);
      var userMansion = input.userMansion || '';
      var partnerMansion = input.partnerMansion || '';
      var scores = buildScores({
        userBirthDate: input.userBirthDate,
        partnerBirthDate: input.partnerBirthDate,
        userMansion: userMansion,
        partnerMansion: partnerMansion,
        relationshipPurpose: input.relationshipPurpose
      }, relationType, distance);
      var copy = RELATION_COPY[relationType] || RELATION_COPY['명'];
      var purpose = input.relationshipPurpose || 'general';
      var purposeReading = ((PURPOSE_COPY[purpose] || PURPOSE_COPY.general)[relationType] || PURPOSE_COPY.general[relationType]);
      var partnerLabel = input.partnerName ? String(input.partnerName).trim() : '상대';
      return {
        'user宿': userMansion,
        'partner宿': partnerMansion,
        relationType: relationType,
        distance: distance,
        direction: direction,
        title: copy.title,
        subtitle: copy.subtitle,
        scores: scores,
        summary: copy.summary,
        chemistry: copy.chemistry,
        risk: copy.risk,
        advice: copy.advice,
        purposeReading: purposeReading,
        oneLine: partnerLabel + '님과의 인연은 ' + copy.oneLine,
        purposeLabel: PURPOSE_LABELS[purpose] || PURPOSE_LABELS.general,
        relationLabel: relationType + (distance && distance !== '해당없음' ? ' ' + distance : ''),
        directionLabel: direction,
        seedSignature: hash([input.userBirthDate, input.partnerBirthDate, userMansion, partnerMansion, relationType].join('|')).toString(36)
      };
    }
    // 축 개수를 인자로 받는다. 통합 리포트는 레이더 5축 + 전생 4축 = 9축을 그린다.
    function chartSvg(axisList) {
      var labels = (Array.isArray(axisList) ? axisList : []).filter(function(item) { return item && item.length >= 2; });
      if (!labels.length) return '';
      var step = 360 / labels.length;
      var cx = 120, cy = 120, r = 78;
      function radAt(idx) { return (-90 + idx * step) * Math.PI / 180; }
      var points = labels.map(function(item, idx) {
        var rad = radAt(idx);
        var rr = r * (clamp(item[1]) / 100);
        return [cx + Math.cos(rad) * rr, cy + Math.sin(rad) * rr];
      });
      var grid = [0.25,0.5,0.75,1].map(function(scale) {
        var ring = labels.map(function(_item, idx) {
          var rad = radAt(idx);
          return (cx + Math.cos(rad) * r * scale).toFixed(1) + ',' + (cy + Math.sin(rad) * r * scale).toFixed(1);
        }).join(' ');
        return '<polygon points="' + ring + '" fill="none" stroke="rgba(226,232,240,0.16)" stroke-width="1"/>';
      }).join('');
      var axisLines = labels.map(function(_item, idx) {
        var rad = radAt(idx);
        return '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(rad) * r).toFixed(1) + '" y2="' + (cy + Math.sin(rad) * r).toFixed(1) + '" stroke="rgba(226,232,240,0.14)" stroke-width="1"/>';
      }).join('');
      var text = labels.map(function(item, idx) {
        var rad = radAt(idx);
        return '<text x="' + (cx + Math.cos(rad) * 99).toFixed(1) + '" y="' + (cy + Math.sin(rad) * 99).toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="rgba(226,232,240,0.9)" font-size="10" font-weight="800">' + syCanonicalEsc(item[0]) + '</text>';
      }).join('');
      var dataPoints = points.map(function(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      return '<svg viewBox="0 0 240 240" role="img" aria-label="' + _sajuQuantumText("sq_9794_attr_aria_label") + '" style="width:100%;max-width:240px;height:auto;display:block;">'
        + '<defs><radialGradient id="syRadarGlow" cx="50%" cy="50%" r="58%"><stop offset="0%" stop-color="rgba(196,181,253,0.36)"/><stop offset="100%" stop-color="rgba(147,197,253,0.02)"/></radialGradient></defs>'
        + '<circle cx="' + cx + '" cy="' + cy + '" r="96" fill="url(#syRadarGlow)" stroke="rgba(196,181,253,0.18)"/>'
        + grid + axisLines
        + '<polygon points="' + dataPoints + '" fill="rgba(196,181,253,0.34)" stroke="#f8e7b7" stroke-width="2"/>'
        + points.map(function(p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4" fill="#fef3c7" stroke="#c4b5fd" stroke-width="1"/>'; }).join('')
        + text
        + '</svg>';
    }
    function scoreCard(label, value) {
      var n = clamp(value);
      return '<article class="sy-radar-score-card"><span>' + syCanonicalEsc(label) + '</span><strong>' + n + '</strong><div class="sy-radar-score-bar"><i style="width:' + n + '%"></i></div></article>';
    }
    return { build: build, chartSvg: chartSvg, scoreCard: scoreCard, relationFromD: relationFromD, distanceKo: distanceKo, directionFromD: directionFromD, clamp: clamp, hash: hash, mansionName: mansionName };
  })();

  function syRadarParseDate(value) {
    var text = String(value || '').trim();
    var digits = text.replace(/\D/g, '');
    if (digits.length === 8) {
      text = digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6, 8);
    }
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return null;
    return { year: parseInt(match[1], 10), month: parseInt(match[2], 10), day: parseInt(match[3], 10), text: text };
  }

  async function syRadarResolveLunar(dateText, calendarType, timeText) {
    var parsed = syRadarParseDate(dateText);
    if (!parsed) throw new Error('생년월일 형식이 올바르지 않습니다.');
    var t = String(timeText || '12:00').split(':');
    var hour = parseInt(t[0] || '12', 10);
    var minute = parseInt(t[1] || '0', 10);
    if (!Number.isFinite(hour)) hour = 12;
    if (!Number.isFinite(minute)) minute = 0;
    var cal = String(calendarType || 'solar');
    var lunarObj = null;
    if (cal === 'lunar' || cal === 'lunar_leap') {
      lunarObj = { year: parsed.year, month: parsed.month, day: parsed.day, isLeap: cal === 'lunar_leap' };
    }
    if (!lunarObj && typeof resolvePrimaryCalendarContext === 'function') {
      var lat = (window._astroBirth && window._astroBirth.lat) || (window._ziweiBirth && window._ziweiBirth.lat) || 37.5665;
      var lon = (window._astroBirth && window._astroBirth.lon) || (window._ziweiBirth && window._ziweiBirth.lon) || 126.9780;
      var tz = (window._astroBirth && window._astroBirth.tz != null) ? window._astroBirth.tz : ((window._ziweiBirth && window._ziweiBirth.tz != null) ? window._ziweiBirth.tz : 9);
      var ctx = await resolvePrimaryCalendarContext({
        calendarType: 'solar',
        year: parsed.year,
        month: parsed.month,
        day: parsed.day,
        hour: hour,
        minute: minute,
        second: 0,
        latitude: lat,
        longitude: lon,
        tzOffsetHours: tz
      }, { setCurrent: false, localOnly: false });
      if (ctx && ctx.lunar && ctx.lunar.year && ctx.lunar.month && ctx.lunar.day) {
        lunarObj = { year: ctx.lunar.year, month: ctx.lunar.month, day: ctx.lunar.day, isLeap: !!ctx.lunar.isLeap };
      }
    }
    if (!lunarObj && typeof KasiEngine !== 'undefined' && typeof KasiEngine.solarToLunarFromParts === 'function') {
      // 🔴 옵션을 안 준다 = 음력일 축 야자시 **OFF**(solarToLunarFromParts 의 기본값). 23시대
      // 입력이 와도 날짜를 안 민다 — 위 서비스 컨텍스트 갈래가 이미 안 밀고 있어서 그쪽과 이쪽이
      // 이제 같은 값을 낸다(예전에는 이 폴백만 하루를 밀었다). 규약 근거는 js/saju-engine.js 의
      // solarToLunarFromParts 머리주석.
      lunarObj = KasiEngine.solarToLunarFromParts(_kasiPartsOf(parsed.year, parsed.month, parsed.day, hour, minute, 0));
    }
    if (!lunarObj) throw new Error('음력 변환에 실패했습니다.');
    // 수(宿)는 음력 월숙표로 정하고(js/core/sukuyo-astronomy.js), 달 황경은 달 모양과 참고값에 쓴다. calcSukuyoData 가 이 값만 읽는다.
    try {
      return await syComputeSukuyoAstronomy(lunarObj, sySukuyoMomentFromInput(parsed.year, parsed.month, parsed.day, cal, hour, minute, !!timeText));
    } catch (_astroErr) {
      throw new Error('달의 위치를 계산하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  function syRadarReadField(form, selector) {
    var el = form ? form.querySelector(selector) : null;
    return el ? String(el.value || '').trim() : '';
  }

  // 인연 레이더 + 전생 인연 리딩 통합 리포트 엔진.
  // 관계유형 6종 서술(RELATION_META)에 27수 개인 데이터를 직조해 "내 숙 × 상대 숙"까지 개인화한다.
  var SukuyoBondReportEngine = (function() {
    var LOGIC_VERSION = 'sukyo-bond-report-v1';
    var PURPOSE_LABELS = {
      love: '연애',
      reunion: '재회',
      marriage: '결혼',
      crush: '짝사랑',
      friend: '친구',
      family: '가족',
      business: '동업/비즈니스',
      work: '직장/상사/동료',
      general: '전체 분석'
    };
    var SCORE_RANGES = {
      '업태': { pastLifeFeeling:[85,98], attraction:[75,92], unfinishedTask:[80,98], repeatPattern:[70,90], emotionalExhaustion:[50,75], healingPotential:[65,85], realityPotential:[45,70] },
      '안괴': { pastLifeFeeling:[75,95], attraction:[85,98], unfinishedTask:[70,92], repeatPattern:[75,95], emotionalExhaustion:[75,98], healingPotential:[55,80], realityPotential:[30,60] },
      '명': { pastLifeFeeling:[65,85], attraction:[60,78], unfinishedTask:[55,78], repeatPattern:[75,92], emotionalExhaustion:[40,65], healingPotential:[60,82], realityPotential:[55,75] },
      '영친': { pastLifeFeeling:[60,82], attraction:[55,78], unfinishedTask:[35,58], repeatPattern:[45,65], emotionalExhaustion:[20,45], healingPotential:[75,95], realityPotential:[75,95] },
      '우쇠': { pastLifeFeeling:[55,78], attraction:[55,75], unfinishedTask:[55,78], repeatPattern:[60,82], emotionalExhaustion:[45,70], healingPotential:[60,82], realityPotential:[45,70] },
      '성위': { pastLifeFeeling:[60,82], attraction:[60,80], unfinishedTask:[60,85], repeatPattern:[60,82], emotionalExhaustion:[50,75], healingPotential:[65,88], realityPotential:[50,75] }
    };
    var RELATION_META = {
      '업태': {
        title: _sajuQuantumText("sq_10033_prop_title"),
        subtitle: _sajuQuantumText("sq_10034_prop_subtitle"),
        theme: '감정보다 현실의 약속을 확인해야 하는 전생형 여운',
        summary: '이 관계에는 처음부터 오래 알고 지낸 사람처럼 느껴지는 기운이 짙게 머뭅니다. 다만 익숙함이 곧 안정성을 뜻하지는 않으니, 마음의 깊이보다 지금의 태도와 약속을 먼저 보아야 합니다.',
        first: '낯선 사람인데도 말투와 분위기가 어딘가 익숙하게 닿습니다. 오래된 기억처럼 남는 장면이 생기고, 짧은 만남 뒤에도 해석이 길어질 수 있습니다.',
        story: '전생 서사처럼 읽으면 두 사람은 끝맺지 못한 약속을 다시 마주한 결입니다. 이번 생에서는 감정의 깊이를 증명하기보다 현실에서 지켜지는 약속이 관계의 진짜 무게가 됩니다.',
        task: '미완의 숙제는 기다림과 의미 부여를 줄이고, 서로가 실제로 책임지는 방식을 확인하는 데 있습니다.',
        repeat: '관계가 흐려질수록 기다림이 길어지고, 작은 신호를 큰 운명처럼 해석하는 패턴이 반복될 수 있습니다.',
        trigger: '상대의 애매한 태도, 늦은 답, 정리되지 않은 약속이 마음속 오래된 결핍을 건드립니다.',
        lesson: '이번 생의 과제는 그리움보다 현실의 태도를 기준으로 삼는 것입니다.',
        advice: '관계 이름, 연락 리듬, 만남의 기준을 부드럽지만 분명하게 세우세요.',
        oneLine: '오래된 인연처럼 느껴질수록, 지금 지켜지는 약속을 먼저 보세요.'
      },
      '안괴': {
        title: _sajuQuantumText("sq_10047_prop_title"),
        subtitle: _sajuQuantumText("sq_10048_prop_subtitle"),
        theme: '강한 끌림 속에서 경계와 안전을 다시 배우는 전생형 자극',
        summary: '이 관계는 처음부터 감정의 파도가 크게 일어날 수 있습니다. 전생의 기억처럼 강렬하게 느껴져도 현재의 동의, 경계, 안전이 가장 앞에 와야 합니다.',
        first: '시선이 빠르게 묶이고 상대의 작은 반응에도 마음이 크게 움직입니다. 익숙함보다 충격에 가까운 끌림이 먼저 떠오를 수 있습니다.',
        story: '전생 서사처럼 읽으면 두 사람은 서로의 약한 곳을 건드리며 방향을 바꾸게 하는 결입니다. 잘 다루면 성장의 문이 열리지만, 시험과 통제로 흐르면 감정 소모가 커집니다.',
        task: '미완의 숙제는 끌림을 이유로 경계를 흐리지 않는 데 있습니다. 연락, 돈, 관계 정의, 사적인 시간을 분명히 해야 합니다.',
        repeat: '확인받고 싶을수록 상대를 시험하거나 더 붙잡으려는 패턴이 올라올 수 있습니다.',
        trigger: '무시당했다는 느낌, 불안한 침묵, 통제받는 감각이 강한 감정 버튼으로 떠오릅니다.',
        lesson: '이번 생의 과제는 강한 감정을 안전한 규칙 위에 올리는 것입니다.',
        advice: '불안이 커질 때 결론을 밀어붙이지 말고, 서로가 편안하게 지킬 수 있는 경계를 먼저 정하세요.',
        oneLine: '강하게 끌릴수록 관계를 지키는 것은 감정의 크기가 아니라 안전한 경계입니다.'
      },
      '명': {
        title: _sajuQuantumText("sq_10061_prop_title"),
        subtitle: _sajuQuantumText("sq_10062_prop_subtitle"),
        theme: '닮은 점이 빠른 이해와 같은 약점을 함께 비추는 거울형 서사',
        summary: '이 관계는 서로를 오래 알던 사람처럼 빠르게 이해하게 합니다. 하지만 닮은 결은 위로가 되면서도 같은 약점이 반복되는 통로가 될 수 있습니다.',
        first: '취향, 반응, 말의 속도가 비슷하게 맞아 처음부터 부담이 덜합니다. 상대를 보며 내 모습을 보는 듯한 감각이 올라옵니다.',
        story: '전생 서사처럼 읽으면 두 사람은 같은 장면을 다른 몸으로 반복해 온 거울형 인연입니다. 이번 생에서는 닮은 점에 기대기보다 반복되는 습관을 함께 알아차려야 합니다.',
        task: '미완의 숙제는 같은 약점이 부딪힐 때 서로를 고치려 하기보다 멈추는 법을 배우는 데 있습니다.',
        repeat: '둘 다 물러서기 어려운 순간, 비슷한 방어 방식이 동시에 올라올 수 있습니다.',
        trigger: '상대의 단점이 사실은 내 안의 익숙한 그림자처럼 느껴질 때 마음이 답답해집니다.',
        lesson: '이번 생의 과제는 닮음을 운명으로만 소비하지 않고 반복 패턴을 관리하는 것입니다.',
        advice: '비슷함을 확인하는 말보다, 각자의 회복 방식과 독립된 시간을 인정하세요.',
        oneLine: '거울처럼 닮은 인연일수록, 반복되는 습관을 함께 멈추는 힘이 필요합니다.'
      },
      '영친': {
        title: _sajuQuantumText("sq_10075_prop_title"),
        subtitle: _sajuQuantumText("sq_10076_prop_subtitle"),
        theme: '편안함과 돌봄이 깊어지지만 표현을 잊지 않아야 하는 보호형 서사',
        summary: '이 관계는 전생의 품처럼 편안하게 느껴질 수 있습니다. 함께 있을수록 안정이 깊어지지만, 익숙함 속에서 표현이 줄어들지 않게 살펴야 합니다.',
        first: '처음부터 과한 긴장보다 안도감이 먼저 올라옵니다. 생활 리듬과 마음의 온도가 자연스럽게 맞는 장면이 생깁니다.',
        story: '전생 서사처럼 읽으면 두 사람은 서로를 돌보던 기억처럼 부드럽게 이어집니다. 이번 생에서는 보호가 의무로 굳지 않도록 고마움을 자주 꺼내야 합니다.',
        task: '미완의 숙제는 편안함을 당연하게 두지 않고 애정과 감사의 말을 계속 나누는 데 있습니다.',
        repeat: '너무 익숙해질수록 설렘보다 가족 같은 습관이 먼저 자리 잡을 수 있습니다.',
        trigger: '표현이 줄어들거나 배려가 당연해질 때 서운함이 조용히 쌓입니다.',
        lesson: '이번 생의 과제는 안정 속에서도 마음을 새롭게 표현하는 것입니다.',
        advice: '작은 안부, 고마움, 애정 표현을 의식적으로 반복하세요.',
        oneLine: '편안한 인연은 저절로 오래 가는 것이 아니라, 표현을 통해 더 깊어집니다.'
      },
      '우쇠': {
        title: _sajuQuantumText("sq_10089_prop_title"),
        subtitle: _sajuQuantumText("sq_10090_prop_subtitle"),
        theme: '다른 속도를 통해 사랑과 배려의 언어를 배우는 배움형 서사',
        summary: '이 관계는 전생의 미완 수업처럼 서로의 속도 차이를 비춥니다. 한쪽은 더 가까워지고 싶고, 다른 한쪽은 숨 쉴 공간을 원할 수 있습니다.',
        first: '끌림은 있지만 표현 방식이 다르게 느껴질 수 있습니다. 상대의 거리감이 차가움인지 신중함인지 천천히 확인해야 합니다.',
        story: '전생 서사처럼 읽으면 두 사람은 서로에게 부족했던 언어를 배우러 다시 만난 결입니다. 이번 생에서는 같은 방식의 사랑을 요구하기보다 표현 차이를 이해해야 합니다.',
        task: '미완의 숙제는 누가 더 맞추는가를 따지기 전에 서로의 리듬을 현실적으로 조율하는 데 있습니다.',
        repeat: '기대와 반응 속도가 어긋나면서 서운함을 오래 품는 패턴이 반복될 수 있습니다.',
        trigger: '답이 늦거나 온도가 다르게 느껴질 때, 버려진 듯한 감각이나 부담감이 올라옵니다.',
        lesson: '이번 생의 과제는 애정의 양보다 표현의 차이를 읽는 것입니다.',
        advice: '연락, 만남, 혼자 있는 시간의 기준을 서로의 언어로 합의하세요.',
        oneLine: '온도 차이가 있는 인연일수록, 같은 사랑을 다른 방식으로 표현할 수 있음을 기억하세요.'
      },
      '성위': {
        title: _sajuQuantumText("sq_10103_prop_title"),
        subtitle: _sajuQuantumText("sq_10104_prop_subtitle"),
        theme: '성장과 자극이 깊지만 감정의 안전감을 먼저 챙겨야 하는 계약형 서사',
        summary: '이 관계는 전생의 약속처럼 서로를 성장시키는 자극을 품고 있습니다. 함께 있으면 목표가 선명해지지만, 관계가 평가처럼 느껴지면 피로가 커질 수 있습니다.',
        first: '상대에게서 나를 더 나아가게 하는 기운을 느낄 수 있습니다. 호감과 존중, 경쟁심이 묘하게 섞여 올라옵니다.',
        story: '전생 서사처럼 읽으면 두 사람은 서로를 밀어 올리기로 약속한 결입니다. 이번 생에서는 성과보다 감정의 안전감을 먼저 지켜야 성장의 빛이 오래 갑니다.',
        task: '미완의 숙제는 관계를 과제나 성적표처럼 다루지 않는 데 있습니다.',
        repeat: '좋은 자극이 비교와 평가로 바뀌면 마음이 긴장하고 방어적으로 굳을 수 있습니다.',
        trigger: '무능하게 보일까 두려운 순간, 인정받고 싶은 마음이 날카롭게 올라옵니다.',
        lesson: '이번 생의 과제는 목표를 나누되 감정까지 성과로 재단하지 않는 것입니다.',
        advice: '공동 목표는 작게 세우고, 실패했을 때도 안전하게 돌아올 언어를 마련하세요.',
        oneLine: '성장시키는 인연일수록, 먼저 지켜야 할 것은 성과가 아니라 마음의 안전입니다.'
      }
    };

    function scoreFromRange(range, seed, key) {
      var mid = Math.round((range[0] + range[1]) / 2);
      var magnitude = 3 + (SukuyoRadarEngine.hash(seed + ':' + key + ':m') % 5);
      var sign = (SukuyoRadarEngine.hash(seed + ':' + key + ':s') % 2) === 0 ? -1 : 1;
      return SukuyoRadarEngine.clamp(mid + (magnitude * sign));
    }

    function buildScores(relationType, distance, seed) {
      var ranges = SCORE_RANGES[relationType] || SCORE_RANGES['성위'];
      var scores = {};
      Object.keys(ranges).forEach(function(key) {
        scores[key] = scoreFromRange(ranges[key], seed, key);
      });
      if (syDistanceTierFromLabel(distance) === 'near') {
        scores.attraction += 5;
        scores.repeatPattern += 4;
        scores.emotionalExhaustion += 3;
      } else if (syDistanceTierFromLabel(distance) === 'middle') {
        scores.healingPotential += 4;
        scores.realityPotential += 3;
      } else if (syDistanceTierFromLabel(distance) === 'far') {
        scores.pastLifeFeeling += 4;
        scores.unfinishedTask += 5;
      }
      Object.keys(scores).forEach(function(key) { scores[key] = SukuyoRadarEngine.clamp(scores[key]); });
      if (relationType === '영친') {
        scores.emotionalExhaustion = Math.min(scores.emotionalExhaustion, 45);
        scores.healingPotential = Math.max(scores.healingPotential, 75);
        scores.realityPotential = Math.max(scores.realityPotential, 75);
      }
      if (relationType === '안괴') {
        scores.emotionalExhaustion = Math.max(scores.emotionalExhaustion, 75);
        scores.realityPotential = Math.min(scores.realityPotential, 60);
      }
      if (relationType === '업태') {
        scores.pastLifeFeeling = Math.max(scores.pastLifeFeeling, 85);
        scores.unfinishedTask = Math.max(scores.unfinishedTask, 80);
      }
      if (relationType === '명') scores.repeatPattern = Math.max(scores.repeatPattern, 75);
      return scores;
    }

    function directionReading(direction) {
      if (direction === '내가 상대에게 작용') return '이 흐름에서는 내가 관계의 의미를 더 크게 느끼기 쉽습니다. 마음이 커질수록 상대의 현재 태도와 경계를 함께 살펴야 합니다.';
      if (direction === '상대가 나에게 작용') return '상대가 나의 기억과 감정에 강하게 남는 흐름입니다. 흔들림이 커질수록 나의 생활 리듬을 먼저 지켜야 합니다.';
      if (direction === '상호작용') return '두 사람 모두에게 잔상이 남기 쉬운 흐름입니다. 서로에게 남는 힘이 크기 때문에 약속과 경계가 더 선명해야 합니다.';
      return '';
    }

    function purposeReading(purpose, relationType) {
      var relHint = relationType === '안괴' ? '강한 끌림을 이유로 불안과 통제를 키우지 않는 것이 핵심입니다.' : (relationType === '업태' ? '전생처럼 느껴지는 여운보다 현재의 약속과 태도를 보아야 합니다.' : '익숙함의 결을 살리되 현실의 리듬을 함께 맞춰야 합니다.');
      var map = {
        love: '연애에서는 끌림, 표현 방식, 불안의 속도가 관계를 좌우합니다. ' + relHint,
        reunion: '재회에서는 다시 만나는 가능성보다 다시 만났을 때 같은 패턴을 반복하지 않을 조건이 먼저입니다. 상대의 거절 의사가 명확하다면 더 밀어붙이지 않는 것이 중요합니다.',
        marriage: '결혼에서는 전생감보다 현실 지속 가능성, 생활 리듬, 책임 분담, 감정 안정성이 먼저 드러나야 합니다. 약속을 지키는 방식이 사랑의 무게가 됩니다.',
        crush: '짝사랑에서는 상대의 마음을 단정하지 않습니다. 오래된 인연처럼 느껴져도 현재의 동의와 경계가 우선이며, 나의 감정 패턴과 현실 행동 기준을 먼저 세워야 합니다.',
        friend: '친구 관계에서는 신뢰, 거리감, 오래 가는 우정의 리듬이 중요합니다. 편안함을 핑계로 선을 넘지 않을 때 인연이 맑게 이어집니다.',
        family: '가족 관계에서는 반복되는 상처 버튼, 역할 고착, 화해 방식이 핵심입니다. 사랑한다는 이유로 경계가 사라지지 않게 거리를 조율해야 합니다.',
        business: '동업과 비즈니스에서는 감성적 서사보다 신뢰, 역할, 돈, 책임, 계약, 의사결정 방식이 우선입니다. 문서와 기준이 관계를 지킵니다.',
        work: '직장 관계에서는 권한, 평가, 협업 방식, 감정 소모가 중요합니다. 업무의 기준과 감정의 기준을 섞지 않아야 피로가 줄어듭니다.',
        general: '전체 흐름에서는 감성 서사와 현실 조언을 함께 보아야 합니다. 오래된 인연처럼 느껴져도 지금 서로가 안전하게 머무는 방식이 가장 중요합니다.'
      };
      return map[purpose] || map.general;
    }

    function warningSigns(purpose, relationType) {
      var list = [
        '전생처럼 느껴지는 감정이 있어도 현재의 동의와 경계가 우선입니다.',
        '기다림이 나를 망가뜨린다면 그것은 인연이 아니라 반복 패턴일 수 있습니다.'
      ];
      if (relationType === '안괴') list.push('시험, 통제, 일방적 확인이 잦아지면 잠시 거리를 두어야 합니다.');
      if (relationType === '업태') list.push('의미에 취해 현실의 행동과 책임을 놓치지 않아야 합니다.');
      if (purpose === 'reunion' || purpose === 'crush') {
        list.push('상대의 거절 의사가 명확하다면 더 밀어붙이지 않는 것이 중요합니다.');
        list.push('관계를 회복하려면 감정의 크기보다 상대가 안전하게 느끼는 방식이 먼저입니다.');
      }
      return list;
    }

    function healingActions(relationType) {
      var base = [
        '연락, 만남, 돈, 관계 정의를 말로 확인합니다.',
        '감정이 크게 올라온 날에는 결론보다 회복 시간을 먼저 둡니다.'
      ];
      if (relationType === '영친') base.push('고마움과 애정 표현을 작은 습관으로 남깁니다.');
      else if (relationType === '성위') base.push('공동 목표보다 감정의 안전감을 먼저 확인합니다.');
      else if (relationType === '우쇠') base.push('서로 다른 표현 속도를 같은 자리에서 번역합니다.');
      else base.push('오래된 느낌보다 현재 지켜지는 행동을 기준으로 삼습니다.');
      return base;
    }

    function relationNameReading(relationType, meta, userName, partnerName) {
      var map = {
        '업태': userName + '님과 ' + partnerName + '님의 업태는 서로에게 남겨 둔 약속을 다시 확인하게 하는 결입니다. 마음은 빠르게 오래된 쪽으로 기울지만, 이 관계의 진짜 문은 현재의 책임과 약속에서 열립니다.',
        '안괴': userName + '님과 ' + partnerName + '님의 안괴는 강한 끌림과 흔들림을 함께 품습니다. 서로의 약한 곳을 건드릴 수 있으므로, 감정의 속도보다 안전한 경계를 먼저 세울 때 인연의 힘이 맑아집니다.',
        '명': userName + '님과 ' + partnerName + '님의 명은 닮은 영혼이 서로를 비추는 자리입니다. 편안함은 빠르게 오지만, 같은 방어와 같은 고집이 동시에 올라올 수 있어 각자의 회복법을 존중해야 합니다.',
        '영친': userName + '님과 ' + partnerName + '님의 영친은 오래 쉬어 갈 품처럼 드러납니다. 서로를 돌보는 마음이 자연스럽지만, 익숙함에 기대어 표현을 줄이면 따뜻한 결이 흐려질 수 있습니다.',
        '우쇠': userName + '님과 ' + partnerName + '님의 우쇠는 다른 온도를 배우는 인연입니다. 한쪽이 더 빠르게 다가가거나 더 오래 기다릴 수 있으니, 애정의 양보다 표현 방식의 차이를 읽어야 합니다.',
        '성위': userName + '님과 ' + partnerName + '님의 성위는 서로를 밀어 올리는 성장의 계약처럼 보입니다. 목표와 자극은 강하지만, 마음이 평가받는 느낌으로 굳지 않게 부드러운 쉼을 함께 두어야 합니다.'
      };
      return map[relationType] || ((meta && meta.theme ? meta.theme + '의 결이' : '두 사람의 결이') + ' 관계의 오래된 흐름을 비춥니다.');
    }

    function distanceReading(distance, relationType) {
      if (relationType === '명') return '명 관계는 거리보다 닮음의 울림이 먼저 드러납니다. 가까워질수록 상대의 모습 안에서 내 익숙한 반응을 보게 되므로, 같은 장면이 반복될 때 잠시 멈추는 힘이 필요합니다.';
      if (relationType === '업태') return '업태는 거리보다 미완의 약속감이 크게 작용합니다. 멀리 있어도 마음이 오래 남고, 가까이 있어도 현실의 약속이 흐리면 불안이 커질 수 있습니다.';
      if (syDistanceTierFromLabel(distance) === 'near') return '근거리는 체감이 빠르고 반응이 선명합니다. 좋을 때는 서로를 강하게 끌어당기지만, 감정이 오른 날에는 작은 말도 크게 남으니 속도를 낮추는 여백이 필요합니다.';
      if (syDistanceTierFromLabel(distance) === 'middle') return '중거리는 조율의 여지가 살아 있는 거리입니다. 서로의 차이를 이해할 시간이 있으며, 약속과 표현을 차분히 맞추면 오래 갈 힘이 생깁니다.';
      if (syDistanceTierFromLabel(distance) === 'far') return '원거리는 쉽게 닿지 않는 여운을 남깁니다. 마음속에서는 오래된 인연처럼 크게 느껴질 수 있으나, 현실에서 확인되는 행동을 기준으로 삼아야 합니다.';
      return '이 관계는 거리의 이름보다 관계 유형의 결이 더 강하게 떠오릅니다. 서로에게 남는 감정의 흔적을 차분히 살피는 편이 좋습니다.';
    }

    function relationshipRhythm(relationType, distance, direction) {
      var base = relationType === '안괴'
        ? '강하게 확인하고 싶을수록 한 박자 늦추는 리듬이 필요합니다.'
        : relationType === '영친'
          ? '익숙해질수록 작은 표현을 일부러 남기는 리듬이 좋습니다.'
          : relationType === '성위'
            ? '목표를 함께 보되, 마음의 안전을 먼저 묻는 리듬이 좋습니다.'
            : relationType === '우쇠'
              ? '서로 다른 속도를 같은 언어로 번역하는 리듬이 필요합니다.'
              : relationType === '업태'
                ? '오래된 의미보다 지금 지켜지는 약속을 확인하는 리듬이 좋습니다.'
                : '닮은 반응이 동시에 올라올 때 각자의 시간을 인정하는 리듬이 좋습니다.';
      var distanceTail = syDistanceTierFromLabel(distance) === 'near' ? ' 감정이 빨리 번질 수 있으니 연락 직후 바로 결론을 내리지 마세요.' : (syDistanceTierFromLabel(distance) === 'far' ? ' 그리움이 커질수록 확인 가능한 약속을 작게 남기세요.' : ' 서로의 차이를 고칠 문제로 보지 말고 맞출 기준으로 보세요.');
      var directionTail = direction === '상호작용' ? ' 두 사람 모두 흔적을 남기므로 책임도 함께 나누어야 합니다.' : (direction === '상대가 나에게 작용' ? ' 상대의 반응에 마음이 크게 움직일수록 내 생활 리듬을 먼저 지키세요.' : (direction === '내가 상대에게 작용' ? ' 내가 던지는 말과 태도가 오래 남을 수 있으니 부드러운 표현이 인연을 살립니다.' : ''));
      return base + distanceTail + directionTail;
    }

    function conversationScript(purpose, relationType, userName, partnerName) {
      var scripts = [
        '나는 이 관계를 오래된 느낌만으로 밀어붙이고 싶지 않아요. 지금 서로가 편안하게 지킬 수 있는 약속부터 맞추고 싶어요.',
        '마음이 커질수록 확인하고 싶은 것도 많아지지만, 당신의 속도와 경계도 함께 존중하고 싶어요.'
      ];
      if (relationType === '안괴') scripts.unshift('우리 사이의 끌림이 강한 만큼, 불안할 때 서로를 시험하지 않는 기준을 먼저 정하고 싶어요.');
      if (relationType === '영친') scripts.unshift('편해질수록 당연하게 여기지 않고, 고마운 마음을 더 자주 말하고 싶어요.');
      if (relationType === '성위') scripts.unshift('서로를 더 나아지게 하는 것도 좋지만, 힘든 날에도 안전하게 돌아올 수 있는 말을 만들고 싶어요.');
      if (purpose === 'reunion') scripts.push('다시 이어진다면 예전의 상처를 반복하지 않기 위해 연락 방식과 쉬어 가는 시간을 먼저 합의하고 싶어요.');
      else if (purpose === 'marriage') scripts.push('함께 오래 가려면 마음뿐 아니라 생활 리듬, 돈, 책임의 기준도 차분히 맞추고 싶어요.');
      else if (purpose === 'crush') scripts.push(partnerName + '님의 마음을 단정하지 않고, 내 감정이 건강하게 머물 수 있는 거리를 지키고 싶어요.');
      else scripts.push('서로에게 남는 감정의 크기보다, 실제로 지켜지는 배려를 기준으로 관계를 보고 싶어요.');
      return scripts.slice(0, 4);
    }

    function buildAiFollowupPrompt(result) {
      var s = result.scores || {};
      var lines = [
        '당신은 숙요점 27숙과 인연의 결을 오래 상담해 온 숙요점 전문가입니다.',
        '전생을 실제 사실로 단정하지 말고, 오래된 인연처럼 느껴지는 감정 패턴과 현실에서 지켜야 할 경계를 중심으로 이어서 읽어 주세요.',
        '',
        '[두 사람의 달빛 자리]',
        '- 나: ' + (result.userName || '나') + ' · ' + (result['user宿'] || '본명숙 미상'),
        '- 상대: ' + (result.partnerName || '상대') + ' · ' + (result['partner宿'] || '상대 숙 미상'),
        '- 관계: ' + (result.relationType || '미상') + ' · ' + (result.distance || '거리 미상') + ' · ' + (result.direction || '방향 미상'),
        '- 목적: ' + (PURPOSE_LABELS[result.purpose] || PURPOSE_LABELS.general),
        '',
        '[이미 드러난 결]',
        '- 핵심: ' + (result.summary || ''),
        '- 나의 기질: ' + (result.selfPortrait || ''),
        '- 상대의 기질: ' + (result.partnerPortrait || ''),
        '- 관계명 해석: ' + (result.relationNameReading || result.karmicTheme || ''),
        '- 끌림의 구조: ' + (result.attractionWeave || ''),
        '- 부딪히는 지점: ' + (result.frictionWeave || ''),
        '- 오행의 결: ' + (result.elementWeave || ''),
        '- 거리 흐름: ' + (result.distanceReading || ''),
        '- 방향 흐름: ' + (result.directionReading || ''),
        '- 반복 패턴: ' + (result.repeatPattern || ''),
        '- 미완의 숙제: ' + (result.unfinishedTask || ''),
        '- 감정 버튼: ' + (result.emotionalTrigger || ''),
        '',
        '[지표]',
        '- 끌림 ' + (s.attraction != null ? s.attraction : '-') + '/100, 안정 ' + (s.stability != null ? s.stability : '-') + '/100, 소모 ' + (s.exhaustion != null ? s.exhaustion : '-') + '/100, 장기 인연 ' + (s.longevity != null ? s.longevity : '-') + '/100, 성장 ' + (s.growth != null ? s.growth : '-') + '/100',
        '- 전생감 ' + (s.pastLifeFeeling != null ? s.pastLifeFeeling : '-') + '/100, 미완의 숙제 ' + (s.unfinishedTask != null ? s.unfinishedTask : '-') + '/100',
        '- 반복 패턴 ' + (s.repeatPattern != null ? s.repeatPattern : '-') + '/100, 감정 소모 ' + (s.emotionalExhaustion != null ? s.emotionalExhaustion : '-') + '/100, 치유 가능성 ' + (s.healingPotential != null ? s.healingPotential : '-') + '/100',
        '',
        '[이어 듣고 싶은 것]',
        '1. 이 인연에서 지금 가장 먼저 다뤄야 할 감정의 매듭을 숙요점 상담가의 말투로 풀어 주세요.',
        '2. 상대에게 건넬 수 있는 부드러운 문장 5개를 관계 목적에 맞게 써 주세요.',
        '3. 앞으로 2주 동안 지켜야 할 경계, 연락 리듬, 회복 행동을 현실적으로 정리해 주세요.',
        '4. 이 관계를 붙잡아야 할 때와 내려놓아야 할 때의 신호를 차분히 구분해 주세요.',
        '',
        '답변은 신비롭지만 단정적이지 않게, 전문 숙요점 상담처럼 따뜻하고 자연스럽게 이어 주세요.'
      ];
      var script = Array.isArray(result.conversationScript) ? result.conversationScript.filter(Boolean) : [];
      if (script.length) {
        lines.splice(lines.length - 2, 0, '[이미 준비된 말]', script.map(function(item, idx) { return (idx + 1) + '. ' + item; }).join('\n'), '');
      }
      return lines.join('\n');
    }

    // 아래 6개는 27수 개인 데이터(SY_MANSION_PROFILE_OVERRIDES / SY_MANSION_COMPAT_OVERRIDES)를
    // 관계유형 6종 서술과 직조한다. 관계유형만 쓰던 기존 문장은 27×27 조합이 전부 같았다.
    function selfPortrait(userIdx, userName) {
      var lines = ['archetype', 'loveStyle'].map(function(key) { return syReadingOverrideByIndex(userIdx, key); }).filter(Boolean);
      if (!lines.length) return userName + '님의 본명숙 기질이 이 관계의 출발점입니다. 상대의 반응보다 내 리듬을 먼저 확인하세요.';
      return userName + '님은 ' + lines.join(' ');
    }

    function partnerPortrait(partnerIdx, partnerName) {
      var lines = ['relationalNature', 'loveAsPartner'].map(function(key) { return syCompatOverrideByIndex(partnerIdx, key); }).filter(Boolean);
      if (!lines.length) return partnerName + '님의 숙은 이 관계에서 고유한 온도를 만듭니다. 관계 유형의 결과 함께 살펴보세요.';
      return partnerName + '님은 ' + lines.join(' ');
    }

    function attractionWeave(userIdx, partnerIdx, relationType) {
      var mine = syReadingOverrideByIndex(userIdx, 'attractionType');
      var theirs = syCompatOverrideByIndex(partnerIdx, 'loveAsPartner');
      var tail = relationType === '안괴'
        ? '두 결이 겹치는 지점에서 끌림이 가장 크게 일지만, 그만큼 빨리 소모되기도 합니다.'
        : (relationType === '영친' ? '두 결이 자연스럽게 포개져 편안함이 먼저 자리 잡습니다.' : '두 결이 맞물리는 방식이 이 관계의 속도를 정합니다.');
      var parts = [mine, theirs, tail].filter(Boolean);
      return parts.join(' ');
    }

    function frictionWeave(userIdx, partnerIdx, relationType) {
      var myAvoid = syReadingOverrideByIndex(userIdx, 'avoidPattern');
      var theirConflict = syCompatOverrideByIndex(partnerIdx, 'conflictStyle');
      var parts = [];
      if (myAvoid) parts.push('내가 되풀이하기 쉬운 자리는 ' + String(myAvoid).replace(/[.。]$/, '') + '입니다.');
      if (theirConflict) parts.push('상대 쪽에서는 ' + theirConflict);
      parts.push(relationType === '명'
        ? '닮은 관계라 두 방어가 동시에 켜지기 쉬우니, 누가 먼저 멈출지를 미리 정해 두세요.'
        : '두 패턴이 만나는 순간을 미리 알아두면 같은 다툼을 반복하지 않습니다.');
      return parts.join(' ');
    }

    function longevityWeave(userIdx, partnerIdx) {
      var parts = [syReadingOverrideByIndex(userIdx, 'longTermAdvice'), syCompatOverrideByIndex(partnerIdx, 'bondAdvice')].filter(Boolean);
      if (!parts.length) return '오래된 느낌보다 지금 지켜지는 행동을 기준으로 삼을 때 이 인연이 길어집니다.';
      return parts.join(' ');
    }

    function realityWeave(userIdx, purpose) {
      var keys = (purpose === 'business' || purpose === 'work')
        ? ['workStrength', 'collaborationTip']
        : (purpose === 'marriage' || purpose === 'family' ? ['moneyFlow', 'savingPoint'] : ['moneyFlow', 'workStrength']);
      var parts = keys.map(function(key) { return syReadingOverrideByIndex(userIdx, key); }).filter(Boolean);
      if (!parts.length) return '';
      var head = (purpose === 'business' || purpose === 'work')
        ? '일로 엮인 관계라 감정보다 역할과 기준이 먼저 관계를 지킵니다.'
        : (purpose === 'marriage' || purpose === 'family' ? '생활을 함께 굴리는 관계라 돈과 리듬이 곧 신뢰의 언어가 됩니다.' : '마음만큼 생활의 결도 관계의 수명을 좌우합니다.');
      return head + ' ' + parts.join(' ');
    }

    function elementWeave(elementHarmony) {
      var relation = String(elementHarmony && elementHarmony.relation || '').trim();
      var summary = String(elementHarmony && elementHarmony.summary || '').trim();
      var body = relation === '상생'
        ? '한쪽의 기운이 다른 쪽을 살리는 흐름이라, 함께 있을 때 일이 풀리고 회복도 빠릅니다. 다만 주는 쪽이 고정되면 한 사람만 소진되니 방향을 번갈아 두세요.'
        : relation === '상극'
          ? '서로의 기운이 부딪히는 흐름이라 자극과 성장이 크지만 피로도 빨리 옵니다. 부딪힘을 성격 문제로 읽지 말고 역할과 시간을 나누는 문제로 다루세요.'
          : relation === '동류'
            ? '같은 기운이라 말이 빨리 통하지만 약점도 같이 커집니다. 서로 없는 감각은 관계 밖에서 채워 오는 편이 낫습니다.'
            : '서로 다른 기운이 빈칸을 메우는 흐름입니다. 익숙해질 때까지 시간이 걸리지만 자리 잡으면 안정적입니다.';
      return (summary ? summary + ' ' : '') + body;
    }

    var PLAN_BY_RELATION = {
      '업태': ['1주차 — 의미 해석을 멈추고 사실만 기록합니다. 연락 간격과 약속 이행 여부를 그대로 적어 두세요.', '2주차 — 관계의 이름과 기대를 한 문장으로 물어봅니다. 답을 미루면 그 자체가 답입니다.', '3주차 — 내가 먼저 움직인 횟수와 상대가 먼저 움직인 횟수를 비교합니다.', '4주차 — 기록을 근거로 계속할지 거리를 둘지 정합니다. 감정이 아니라 기록으로 결정하세요.'],
      '안괴': ['1주차 — 불안이 올라온 순간과 그때 한 행동을 적습니다. 확인 전화·추궁은 세지 말고 그냥 기록만 하세요.', '2주차 — 지킬 수 있는 경계 세 가지를 함께 정합니다. 연락 시간, 개인 시간, 돈이 우선입니다.', '3주차 — 감정이 커진 날은 24시간 결론 유예를 실제로 실행합니다.', '4주차 — 경계가 지켜진 날의 비율을 봅니다. 절반을 넘지 못하면 관계보다 안전을 먼저 챙기세요.'],
      '명': ['1주차 — 서로 닮은 반응 세 가지를 찾아 적습니다. 장점과 약점을 나란히 씁니다.', '2주차 — 같은 방어가 동시에 켜졌을 때 먼저 멈출 사람을 번갈아 정합니다.', '3주차 — 각자 혼자 보내는 시간을 주 2회 확보합니다. 닮은 관계일수록 여백이 약입니다.', '4주차 — 반복이 줄었는지 확인하고, 줄지 않았다면 대화 대신 규칙을 하나 더 만듭니다.'],
      '영친': ['1주차 — 당연하게 여겨 온 배려를 찾아 말로 표현합니다. 하루 한 문장이면 충분합니다.', '2주차 — 익숙함에 눌린 새 경험을 하나 함께 만듭니다. 장소든 계획이든 처음이면 됩니다.', '3주차 — 서운했지만 넘어간 일을 꺼내 가볍게 정리합니다.', '4주차 — 고마움과 애정 표현을 습관으로 고정합니다. 이 관계는 표현이 곧 수명입니다.'],
      '우쇠': ['1주차 — 연락과 만남의 적정 빈도를 각자 숫자로 적어 비교합니다.', '2주차 — 차이의 중간값을 시험 삼아 2주간 지켜 봅니다.', '3주차 — 애정 표현 방식이 다를 뿐인 장면을 하나씩 번역해 말해 줍니다.', '4주차 — 맞추는 사람이 한쪽으로 고정됐는지 확인하고, 고정됐다면 기준을 다시 씁니다.'],
      '성위': ['1주차 — 관계에 섞여 든 평가의 말을 찾아냅니다. 칭찬도 평가면 적어 두세요.', '2주차 — 공동 목표를 하나로 줄이고 나머지는 각자의 몫으로 돌립니다.', '3주차 — 성과와 무관한 시간을 주 1회 만듭니다. 목적 없는 시간이 안전감을 만듭니다.', '4주차 — 실패했을 때 돌아올 문장을 미리 정합니다. 그 문장이 이 관계의 안전망입니다.']
    };

    function thirtyDayPlan(relationType, purpose) {
      var base = (PLAN_BY_RELATION[relationType] || PLAN_BY_RELATION['성위']).slice();
      if (purpose === 'reunion') base.push('재회 목적이라면 4주 안에 답을 받아내려 하지 마세요. 상대가 안전하다고 느끼는 속도가 재회의 조건입니다.');
      else if (purpose === 'crush') base.push('짝사랑이라면 이 계획의 목표는 고백 시점이 아니라 내 감정이 건강하게 머무는 거리를 찾는 것입니다.');
      else if (purpose === 'marriage') base.push('결혼을 본다면 4주 기록에 생활비 분담과 가사 분담 대화를 반드시 한 번 넣으세요.');
      else if (purpose === 'business' || purpose === 'work') base.push('일로 엮였다면 4주 안에 역할·권한·보상 기준을 문서 한 장으로 남기세요.');
      return base;
    }

    function build(input) {
      var userIdx = syWheelNormalizeIndex(input.userMansionIdx);
      var partnerIdx = syWheelNormalizeIndex(input.partnerMansionIdx);
      if (userIdx == null || partnerIdx == null) throw new Error('숙 계산값이 올바르지 않습니다.');
      var D = (partnerIdx - userIdx + 27) % 27;
      var distInfo = SukuyoCompatEngine.calcDistance(D);
      var rel = SukuyoCompatEngine.resolve(D, distInfo, { myIdx: userIdx, partnerIdx: partnerIdx }) || {};
      var relationType = SukuyoRadarEngine.relationFromD(D);
      var distance = SukuyoRadarEngine.distanceKo(distInfo, relationType);
      var direction = SukuyoRadarEngine.directionFromD(D);
      var purpose = PURPOSE_LABELS[input.purpose] ? input.purpose : 'general';
      var userMansion = String(input.userMansion || '').replace(/숙$/,'') + '숙';
      var partnerMansion = String(input.partnerMansion || '').replace(/숙$/,'') + '숙';
      var userName = input.userName || '나';
      var partnerName = input.partnerName || '상대';
      var seed = [userMansion, partnerMansion, relationType, input.userBirthDate || '', input.partnerBirthDate || '', purpose].join('|');
      var meta = RELATION_META[relationType] || RELATION_META['성위'];
      var directionLine = directionReading(direction);
      var scores = buildScores(relationType, distance, seed);
      // 인연 레이더(5축·목적별 조언)를 그대로 끌어와 합친다. 두 카드를 합치면서 레이더 쪽 서술을 잃지 않기 위함.
      var radar = SukuyoRadarEngine.build({
        userProfileId: input.userProfileId || '',
        userName: userName,
        userBirthDate: input.userBirthDate || '',
        userGender: input.userGender,
        partnerName: partnerName,
        partnerBirthDate: input.partnerBirthDate || '',
        partnerGender: input.partnerGender,
        relationshipPurpose: purpose,
        userMansionIdx: userIdx,
        partnerMansionIdx: partnerIdx,
        userMansion: userMansion,
        partnerMansion: partnerMansion
      });
      var radarScores = radar.scores || {};
      var result = {
        userProfileId: input.userProfileId || '',
        userName: userName,
        partnerName: partnerName,
        'user宿': userMansion,
        'partner宿': partnerMansion,
        userMansionIdx: userIdx,
        partnerMansionIdx: partnerIdx,
        relationType: relationType,
        distance: distance,
        direction: direction,
        purpose: purpose,
        purposeLabel: PURPOSE_LABELS[purpose] || PURPOSE_LABELS.general,
        title: meta.title,
        subtitle: meta.subtitle,
        karmicTheme: meta.theme,
        scores: {
          attraction: radarScores.attraction,
          stability: radarScores.stability,
          exhaustion: radarScores.exhaustion,
          longevity: radarScores.longevity,
          growth: radarScores.growth,
          pastLifeFeeling: scores.pastLifeFeeling,
          unfinishedTask: scores.unfinishedTask,
          repeatPattern: scores.repeatPattern,
          healingPotential: scores.healingPotential,
          emotionalExhaustion: scores.emotionalExhaustion,
          realityPotential: scores.realityPotential
        },
        summary: meta.summary,
        firstImpression: meta.first,
        selfPortrait: selfPortrait(userIdx, userName),
        partnerPortrait: partnerPortrait(partnerIdx, partnerName),
        attractionWeave: attractionWeave(userIdx, partnerIdx, relationType),
        frictionWeave: frictionWeave(userIdx, partnerIdx, relationType),
        longevityWeave: longevityWeave(userIdx, partnerIdx),
        realityWeave: realityWeave(userIdx, purpose),
        elementWeave: elementWeave(rel.elementHarmony),
        complementSummary: String((rel.strengthShadowMap && rel.strengthShadowMap.complementSummary) || '').trim(),
        roleActionGuide: rel.roleActionGuide || null,
        chemistry: radar.chemistry,
        risk: radar.risk,
        radarAdvice: radar.advice,
        radarPurposeReading: radar.purposeReading,
        relationNameReading: relationNameReading(relationType, meta, userName, partnerName),
        distanceReading: distanceReading(distance, relationType),
        directionReading: directionLine,
        relationshipRhythm: relationshipRhythm(relationType, distance, direction),
        pastLifeStory: meta.story,
        unfinishedTask: meta.task,
        repeatPattern: meta.repeat,
        emotionalTrigger: meta.trigger,
        currentLifeLesson: meta.lesson,
        relationshipAdvice: meta.advice,
        purposeReading: purposeReading(purpose, relationType),
        thirtyDayPlan: thirtyDayPlan(relationType, purpose),
        warningSigns: warningSigns(purpose, relationType),
        healingActions: healingActions(relationType),
        conversationScript: conversationScript(purpose, relationType, userName, partnerName),
        oneLine: meta.oneLine,
        disclaimer: '전생을 실제 사실로 단정하지 않습니다. 숙요점 관계 구조가 만드는 오래된 인연 같은 감정 패턴을 상담 언어로 비춘 것입니다.',
        generatedAt: new Date().toISOString(),
        logicVersion: LOGIC_VERSION,
        seedSignature: SukuyoRadarEngine.hash(seed).toString(36)
      };
      result.aiFollowupPrompt = buildAiFollowupPrompt(result);
      return result;
    }

    function scoreCard(label, value) {
      var safeValue = SukuyoRadarEngine.clamp(value);
      return '<div class="sy-past-life-score"><span>' + syCanonicalEsc(label) + '</span><strong>' + safeValue + '</strong><i style="width:' + safeValue + '%"></i></div>';
    }

    function section(title, body, wide) {
      return '<article class="sy-past-life-section' + (wide ? ' sy-past-life-section--wide' : '') + '"><h6>' + syCanonicalEsc(title) + '</h6><p>' + syCanonicalEsc(body) + '</p></article>';
    }

    function listSection(title, items, wide) {
      return '<article class="sy-past-life-section' + (wide ? ' sy-past-life-section--wide' : '') + '"><h6>' + syCanonicalEsc(title) + '</h6><ul>' + (items || []).map(function(item) { return '<li>' + syCanonicalEsc(item) + '</li>'; }).join('') + '</ul></article>';
    }

    function renderAiPrompt(result) {
      var promptText = String(result.aiFollowupPrompt || buildAiFollowupPrompt(result) || '').trim();
      if (!promptText) return '';
      return '<section class="sy-past-life-ai" data-sy-past-life-ai>'
        + '<div class="sy-past-life-ai-head"><div><p class="sy-past-life-ai-kicker">달빛 질문문</p><h6 class="sy-past-life-ai-title">AI에게 이어 묻는 숙요 인연 질문</h6></div><span class="sy-paid-status is-unlocked">리포트 포함</span></div>'
        + '<p class="sy-past-life-ai-copy">방금 열린 두 사람의 숙요 결을 그대로 담았습니다. 필요한 AI에게 옮기면 관계의 매듭과 다음 대화를 더 깊게 이어 볼 수 있습니다.</p>'
        + '<textarea class="sy-past-life-ai-output" data-sy-past-life-ai-output readonly aria-label="' + _sajuQuantumText("sq_10378_attr_aria_label") + '">' + syCanonicalEsc(promptText) + '</textarea>'
        + '<div class="sy-past-life-ai-actions"><button type="button" class="sy-past-life-ai-btn" data-sy-past-life-ai-copy>프롬프트 복사</button>' + SY_AI_TARGETS.map(function(t){return '<button type="button" class="sy-past-life-ai-btn sy-past-life-ai-btn--open" data-sy-past-life-ai-open data-ai-url="'+t.url+'">'+t.label+'</button>';}).join('') + '<span class="sy-past-life-ai-status" data-sy-past-life-ai-status aria-live="polite">이 달빛 질문문은 인연 레이더 리포트 안에 함께 열렸습니다.</span></div>'
        + '</section>';
    }

    function render(result, unlocked) {
      var s = result.scores || {};
      var chartHtml = SukuyoRadarEngine.chartSvg([
        ['끌림', s.attraction],
        ['안정', s.stability],
        ['소모', s.exhaustion],
        ['장기', s.longevity],
        ['성장', s.growth],
        ['전생감', s.pastLifeFeeling],
        ['숙제', s.unfinishedTask],
        ['반복', s.repeatPattern],
        ['치유', s.healingPotential]
      ]);
      var scoreHtml = [
        scoreCard('끌림 지수', s.attraction),
        scoreCard('안정 지수', s.stability),
        scoreCard('소모 지수', s.exhaustion),
        scoreCard('장기 인연 지수', s.longevity),
        scoreCard('성장 지수', s.growth),
        scoreCard('전생감 지수', s.pastLifeFeeling),
        scoreCard('미완의 숙제 지수', s.unfinishedTask),
        scoreCard('반복 패턴 지수', s.repeatPattern),
        scoreCard('치유 가능성', s.healingPotential),
        scoreCard('현실 지속 가능성', s.realityPotential)
      ].join('');
      var body = [
        section('핵심 판정', result.summary, true),
        section('처음부터 낯설지 않았던 이유', result.firstImpression)
      ];
      if (unlocked) {
        body = body.concat([
          section('나라는 사람', result.selfPortrait, true),
          section('상대라는 사람', result.partnerPortrait, true),
          section('관계명으로 보는 두 사람', result.relationNameReading || result.karmicTheme, true),
          section('이 관계의 끌림', result.attractionWeave || result.chemistry, true),
          section('거리의 결', result.distanceReading || result.distance),
          section('방향의 결', result.directionReading || result.direction),
          section('오행의 결', result.elementWeave),
          section('강점과 그림자가 맞물리는 자리', result.complementSummary),
          section('전생 서사로 본 이 관계', result.pastLifeStory),
          section('이번 생에 반복되는 감정 패턴', result.repeatPattern),
          section('이 관계의 미완의 숙제', result.unfinishedTask),
          section('상대가 건드리는 감정 버튼', result.emotionalTrigger),
          section('두 사람이 부딪히는 지점', result.frictionWeave, true),
          section('안정감과 장기 가능성', '안정 지수 ' + SukuyoRadarEngine.clamp(s.stability) + ', 장기 인연 지수 ' + SukuyoRadarEngine.clamp(s.longevity) + '로 드러납니다. 높은 점수는 관계가 저절로 완성된다는 뜻이 아니라, 서로의 리듬을 지킬 때 오래 머무를 바탕이 있다는 뜻입니다.'),
          section('조심해야 할 소모 패턴', result.risk),
          section('이번 생에서 풀어야 할 관계 과제', result.currentLifeLesson),
          section('이 인연을 오래 가게 하는 법', result.longevityWeave, true)
        ]);
        if (result.realityWeave) body.push(section('생활과 현실의 궁합', result.realityWeave, true));
        body = body.concat([
          section('관계 리듬 처방', result.relationshipRhythm || result.relationshipAdvice, true),
          section('관계 목적별 리딩', result.purposeReading, true),
          section('관계 목적별 조언', result.radarPurposeReading || result.radarAdvice, true),
          listSection('30일 실행 플랜', result.thirtyDayPlan, true),
          listSection('위험 신호', result.warningSigns),
          listSection('치유 행동', result.healingActions),
          listSection('실제로 건넬 수 있는 말', result.conversationScript, true)
        ]);
        if (result.roleActionGuide && (result.roleActionGuide.meAction || result.roleActionGuide.otherAction)) {
          body.push(listSection('서로의 역할 행동', [result.roleActionGuide.meAction, result.roleActionGuide.otherAction, result.roleActionGuide.resetLine].filter(Boolean), true));
        }
      } else {
        body.push(section('잠긴 심층 리딩', '나와 상대의 본명숙 해설, 관계명·거리·방향 풀이, 전생 서사와 미완의 숙제, 반복 패턴, 관계 리듬 처방과 목적별 리딩, 위험 신호와 치유 행동, 건넬 수 있는 말까지 결제 후 이어집니다.', true));
      }
      var aiPromptHtml = unlocked ? renderAiPrompt(result) : '';
      return '<div class="sy-past-life-panel" data-relation="' + syCanonicalEsc(result.relationType) + '">'
        + '<div class="sy-past-life-head">'
        + '<div class="sy-past-life-badges"><span>내 숙 ' + syCanonicalEsc(result['user宿']) + '</span><span>상대 숙 ' + syCanonicalEsc(result['partner宿']) + '</span><span>' + syCanonicalEsc(result.relationType + ' · ' + result.distance) + '</span><span>' + syCanonicalEsc(result.direction) + '</span><span>' + syCanonicalEsc(result.purposeLabel || '전체 분석') + '</span></div>'
        + '<h5>' + syCanonicalEsc(result.userName) + '님과 ' + syCanonicalEsc(result.partnerName) + '님의 숙요 인연 레이더</h5>'
        + '<p>' + syCanonicalEsc(result.title) + ' · ' + syCanonicalEsc(result.karmicTheme) + '</p>'
        + '</div>'
        + '<div class="sy-past-life-body">'
        + (unlocked ? '<div class="sy-radar-chart-row"><div class="sy-radar-svg-wrap">' + chartHtml + '</div><div class="sy-past-life-score-grid">' + scoreHtml + '</div></div>' : '')
        + '<div class="sy-past-life-section-grid">' + body.join('') + '</div>'
        + '<div class="sy-past-life-one-line">오늘의 한 문장 · ' + syCanonicalEsc(result.oneLine) + '</div>'
        + aiPromptHtml
        + '<div class="sy-past-life-disclaimer">' + syCanonicalEsc(result.disclaimer) + '</div>'
        + '</div></div>';
    }

    return { build: build, render: render, logicVersion: LOGIC_VERSION };
  })();

  /* 숙요 인연 레이더 4판(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md 3-3b).
     서버(worker/routes/sukuyo.js buildSukuyoPastLifeResult)가 판을 정해 4판이면 readingEdition:4 와 두 사람의 타고난 결을 싣고,
     해시로 흔들던 지수는 싣지 않는다. 그 결과만 그대로 그린다 — 숙·관계도 서버가 정한 값이다.
     1~3판 결과(표식 없음)는 지금처럼 SukuyoBondReportEngine.render 가 그린다. */
  var SY_BOND_PURPOSE_LABELS_V4 = { love: '연애', reunion: '재회', marriage: '결혼', crush: '짝사랑', friend: '친구', family: '가족', business: '동업/비즈니스', work: '직장/상사/동료', general: '전체 분석' };

  function syIsSukuyoBondEdition4(data) {
    return !!(data && typeof data === 'object' && Number(data.readingEdition) >= 4);
  }

  function syRenderSukuyoBondEdition4(data) {
    var esc = syCanonicalEsc;
    function text(value) { return String(value == null ? '' : value).trim(); }
    function section(title, body, wide) {
      if (!text(body)) return '';
      return '<article class="sy-past-life-section' + (wide ? ' sy-past-life-section--wide' : '') + '"><h6>' + esc(title) + '</h6><p>' + esc(body) + '</p></article>';
    }
    function listSection(title, items, wide) {
      var list = Array.isArray(items) ? items.filter(function(item) { return text(item); }) : [];
      if (!list.length) return '';
      return '<article class="sy-past-life-section' + (wide ? ' sy-past-life-section--wide' : '') + '"><h6>' + esc(title) + '</h6><ul>' + list.map(function(item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul></article>';
    }
    var temperaments = data.temperaments && Array.isArray(data.temperaments.people) ? data.temperaments : null;
    var temperamentHtml = temperaments
      ? '<article class="sy-past-life-section sy-past-life-section--wide" data-sy-past-life-temperament="v4"><h6>두 사람의 타고난 결</h6><p>' + esc(temperaments.intro) + '</p></article>'
        + temperaments.people.map(function(person) {
          var paragraphs = Array.isArray(person.paragraphs) ? person.paragraphs : [];
          var evidence = Array.isArray(person.evidence) ? person.evidence.filter(Boolean) : [];
          return '<article class="sy-past-life-section sy-past-life-section--wide" data-sy-past-life-person="v4"><h6>' + esc(text(person.title) + ' · ' + text(person.label)) + '</h6>'
            + paragraphs.map(function(line) { return '<p>' + esc(line) + '</p>'; }).join('')
            + (evidence.length ? '<p style="margin-top:6px;color:#cbd5e1;font-size:0.74rem;line-height:1.6;">근거 · ' + esc(evidence.join(' · ')) + '</p>' : '')
            + '</article>';
        }).join('')
      : '';
    var body = [
      section('핵심 판정', data.summary, true),
      section('처음부터 낯설지 않았던 이유', data.firstImpression, true),
      section('관계명으로 보는 두 사람', data.relationNameReading || data.karmicTheme, true),
      section('거리의 결', data.distanceReading),
      section('방향의 결', data.directionReading),
      section('전생 서사로 본 이 관계', data.pastLifeStory, true),
      section('이번 생에 반복되는 감정 패턴', data.repeatPattern),
      section('이 관계의 미완의 숙제', data.unfinishedTask),
      section('상대가 건드리는 감정 버튼', data.emotionalTrigger),
      section('이번 생에서 풀어야 할 관계 과제', data.currentLifeLesson),
      section('관계 리듬 처방', data.relationshipRhythm || data.relationshipAdvice, true),
      section('관계 목적별 리딩', data.purposeReading, true),
      listSection('위험 신호', data.warningSigns),
      listSection('치유 행동', data.healingActions),
      listSection('실제로 건넬 수 있는 말', data.conversationScript, true)
    ].join('');
    var promptText = text(data.aiFollowupPrompt);
    var aiPromptHtml = promptText
      ? '<section class="sy-past-life-ai" data-sy-past-life-ai>'
        + '<div class="sy-past-life-ai-head"><div><p class="sy-past-life-ai-kicker">달빛 질문문</p><h6 class="sy-past-life-ai-title">AI에게 이어 묻는 숙요 인연 질문</h6></div><span class="sy-paid-status is-unlocked">리포트 포함</span></div>'
        + '<p class="sy-past-life-ai-copy">방금 열린 두 사람의 숙요 결을 그대로 담았습니다. 필요한 AI에게 옮기면 관계의 매듭과 다음 대화를 더 깊게 이어 볼 수 있습니다.</p>'
        + '<textarea class="sy-past-life-ai-output" data-sy-past-life-ai-output readonly aria-label="' + _sajuQuantumText("sq_10378_attr_aria_label") + '">' + esc(promptText) + '</textarea>'
        + '<div class="sy-past-life-ai-actions"><button type="button" class="sy-past-life-ai-btn" data-sy-past-life-ai-copy>프롬프트 복사</button>' + SY_AI_TARGETS.map(function(t){return '<button type="button" class="sy-past-life-ai-btn sy-past-life-ai-btn--open" data-sy-past-life-ai-open data-ai-url="'+t.url+'">'+t.label+'</button>';}).join('') + '<span class="sy-past-life-ai-status" data-sy-past-life-ai-status aria-live="polite">이 달빛 질문문은 인연 레이더 리포트 안에 함께 열렸습니다.</span></div>'
        + '</section>'
      : '';
    var badges = [
      '내 숙 ' + text(data['user宿']),
      '상대 숙 ' + text(data['partner宿']),
      text(data.relationType) + (text(data.distance) && text(data.distance) !== '해당없음' ? ' · ' + text(data.distance) : ''),
      text(data.direction) !== '해당없음' ? text(data.direction) : '',
      SY_BOND_PURPOSE_LABELS_V4[data.purpose] || SY_BOND_PURPOSE_LABELS_V4.general
    ].filter(Boolean);
    return '<div class="sy-past-life-panel" data-relation="' + esc(data.relationType) + '" data-sy-past-life-edition="4">'
      + '<div class="sy-past-life-head">'
      + '<div class="sy-past-life-badges">' + badges.map(function(badge) { return '<span>' + esc(badge) + '</span>'; }).join('') + '</div>'
      + '<h5>' + esc(data.userName) + '님과 ' + esc(data.partnerName) + '님의 숙요 인연 레이더</h5>'
      + '<p>' + esc(data.title) + (text(data.karmicTheme) ? ' · ' + esc(data.karmicTheme) : '') + '</p>'
      + '</div>'
      + '<div class="sy-past-life-body">'
      + '<div class="sy-past-life-section-grid">' + temperamentHtml + body + '</div>'
      + (text(data.oneLine) ? '<div class="sy-past-life-one-line">오늘의 한 문장 · ' + esc(data.oneLine) + '</div>' : '')
      + aiPromptHtml
      + '<div class="sy-past-life-disclaimer">' + esc(data.disclaimer) + '</div>'
      + '</div></div>';
  }

  function syBindSukuyoPastLifeAiPrompt(rootEl) {
    var root = rootEl || document;
    var panel = root.querySelector && root.querySelector('[data-sy-past-life-ai]');
    if (!panel || panel.__syPastLifeAiBound) return;
    panel.__syPastLifeAiBound = true;
    var outputEl = panel.querySelector('[data-sy-past-life-ai-output]');
    var copyBtn = panel.querySelector('[data-sy-past-life-ai-copy]');
    var openBtns = panel.querySelectorAll('[data-sy-past-life-ai-open]');
    var statusEl = panel.querySelector('[data-sy-past-life-ai-status]');
    function promptText() {
      return String(outputEl && outputEl.value || '').trim();
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function() {
        var text = promptText();
        if (!text) {
          if (statusEl) statusEl.textContent = '복사할 질문문이 아직 열리지 않았습니다.';
          return;
        }
        syCopyText(text).then(function() {
          if (statusEl) statusEl.textContent = '프롬프트가 복사되었습니다. 원하는 AI에 붙여 넣어 이어서 물어보세요.';
        }).catch(function() {
          if (statusEl) statusEl.textContent = '복사가 막혔습니다. 질문문을 직접 선택해 복사해 주세요.';
        });
      });
    }
    Array.prototype.forEach.call(openBtns, function(openBtn) {
      openBtn.addEventListener('click', function() {
        var text = promptText();
        if (!text) {
          if (statusEl) statusEl.textContent = 'AI에게 건넬 질문문이 아직 열리지 않았습니다.';
          return;
        }
        syOpenAiChat(openBtn.getAttribute('data-ai-url'), text, statusEl);
      });
    });
  }

  function syPastLifeGateEvidence(gateResult) {
    var gate = gateResult && typeof gateResult === 'object' ? gateResult : {};
    var payload = gate.payload && typeof gate.payload === 'object' ? gate.payload : gate;
    var data = typeof syPromptPayloadData === 'function' ? syPromptPayloadData(payload) : (payload.data && typeof payload.data === 'object' ? payload.data : payload);
    var consume = data.consume && typeof data.consume === 'object' ? data.consume : (payload.consume && typeof payload.consume === 'object' ? payload.consume : {});
    var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : (payload.accessGrant && typeof payload.accessGrant === 'object' ? payload.accessGrant : {});
    var requestId = String(gate.requestId || data.requestId || payload.requestId || accessGrant.requestId || consume.requestId || '').trim();
    return {
      requestId: requestId,
      accessGrant: accessGrant,
      consume: consume,
      payment: data.payment && typeof data.payment === 'object' ? data.payment : (payload.payment && typeof payload.payment === 'object' ? payload.payment : undefined),
      _paymentContext: {
        requestId: requestId,
        featureKey: String(data.featureKey || payload.featureKey || accessGrant.featureKey || consume.featureKey || SY_PAID_FEATURES.pastLifeReading.key).trim(),
        transactionId: String(data.transactionId || payload.transactionId || consume.transactionId || accessGrant.evidenceId || accessGrant.purchaseId || '').trim(),
        accessType: String(data.accessType || payload.accessType || accessGrant.accessType || consume.accessType || '').trim(),
        accessMethod: String(data.accessMethod || payload.accessMethod || accessGrant.accessMethod || consume.accessMethod || consume.paymentMethod || '').trim(),
        paymentMode: String(data.paymentMode || payload.paymentMode || accessGrant.paymentMode || consume.paymentMode || '').trim()
      }
    };
  }

  async function syRequestSukuyoPastLifeReading(input, gateResult) {
    var body = Object.assign({}, input || {});
    var profileId = syResolveCurrentProfileIdForPaidGate();
    if (profileId) {
      body.userProfileId = body.userProfileId || profileId;
      body.profileId = body.profileId || profileId;
      body.selectedProfileId = body.selectedProfileId || profileId;
    }
    body.featureKey = SY_PAID_FEATURES.pastLifeReading.key;
    body.reportType = 'sukuyoPastLifeReading';
    body.mode = 'past-life-reading';
    if (gateResult) Object.assign(body, syPastLifeGateEvidence(gateResult));
    var response = await syPromptRequestJson('/api/sukuyo/past-life-reading', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    var payload = response && response.payload ? response.payload : {};
    if (response && response.ok && payload && payload.ok && payload.data) return payload.data;
    var error = payload.error && typeof payload.error === 'object' ? payload.error : payload;
    var failure = new Error(String(error.message || payload.message || '숙요 전생 인연 리딩을 열지 못했습니다.'));
    failure.status = Number(response && response.status || 0);
    throw failure;
  }

  // 이미 결제한 조합(같은 상대·같은 목적)인지 서버 아카이브로만 판정한다.
  // 회당 결제 기능이라 로컬 해금 플래그(syIsPaidSukuyoFeatureUnlocked)를 쓰면
  // 1회 결제로 모든 상대가 무료가 되므로 여기서는 쓰지 않는다.
  async function syLookupSukuyoBondArchive(input) {
    try {
      // 비로그인 상태에서는 아카이브가 있을 수 없다. 불필요한 401 왕복을 만들지 않는다.
      if (!(localStorage.getItem('fortune_auth_token') || '')) return null;
      var body = Object.assign({}, input || {}, { archiveOnly: true });
      var profileId = syResolveCurrentProfileIdForPaidGate();
      if (profileId) {
        body.userProfileId = body.userProfileId || profileId;
        body.profileId = body.profileId || profileId;
        body.selectedProfileId = body.selectedProfileId || profileId;
      }
      body.featureKey = SY_PAID_FEATURES.pastLifeReading.key;
      body.reportType = 'sukuyoPastLifeReading';
      body.mode = 'past-life-reading';
      var response = await syPromptRequestJson('/api/sukuyo/past-life-reading', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      var payload = response && response.payload ? response.payload : {};
      if (response && response.ok && payload && payload.ok && payload.data) return payload.data;
    } catch (_) {}
    return null;
  }

  function syBindSukuyoBondReport(myIdx, myMansionName) {
    var form = document.querySelector('[data-sy-bond-form]');
    if (!form || form.__syBondBound) return;
    form.__syBondBound = true;
    var status = document.querySelector('[data-sy-bond-status]');
    var resultHost = document.querySelector('[data-sy-bond-result]');
    var statusPill = document.querySelector('[data-sy-bond-status-pill]');
    var submitBtn = form.querySelector('.sy-past-life-submit');
    // 배지는 "이번 상대"의 결과가 열렸을 때만 켠다. 입력이 바뀌면 다시 꺼진다.
    function setPill(opened) {
      if (!statusPill) return;
      statusPill.textContent = opened ? '이번 상대 열람 완료' : '27숙 관계법';
      if (opened) statusPill.classList.add('is-unlocked');
      else statusPill.classList.remove('is-unlocked');
    }
    form.addEventListener('input', function() { setPill(false); });
    form.addEventListener('change', function() { setPill(false); });
    /* 제출 흐름 본체. 결제 후 재개(모바일 리다이렉트 복귀)도 이 흐름을 그대로 타고,
       opts.skipGate 로 결제창만 건너뛴다 — 계산·렌더 경로가 갈라지지 않게 한다. */
    var runBondReport = function(event, options) {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      var opts = options && typeof options === 'object' ? options : {};
      var run = async function() {
        if (submitBtn) submitBtn.disabled = true;
        if (status) status.textContent = '두 사람의 달빛 궤도를 맞추고 있습니다...';
        try {
          var hasSelf = form.getAttribute('data-has-self') === '1';
          var userDate = syRadarReadField(form, '[data-sy-bond-user-date]');
          var userCalendar = syRadarReadField(form, '[data-sy-bond-user-calendar]') || 'solar';
          var userName = syRadarReadField(form, '[data-sy-bond-user-name]') || '나';
          var userGender = syRadarReadField(form, '[data-sy-bond-user-gender]') || 'unknown';
          var partnerName = syRadarReadField(form, '[data-sy-bond-partner-name]') || '상대';
          var partnerDate = syRadarReadField(form, '[data-sy-bond-partner-date]');
          var partnerCalendar = syRadarReadField(form, '[data-sy-bond-partner-calendar]') || 'solar';
          var partnerTime = syRadarReadField(form, '[data-sy-bond-partner-time]') || '12:00';
          var partnerGender = syRadarReadField(form, '[data-sy-bond-partner-gender]') || 'unknown';
          var purpose = syRadarReadField(form, '[data-sy-bond-purpose]') || 'general';
          if (!partnerDate) throw new Error('상대 생년월일을 입력해 주세요.');
          var userIdx = syWheelNormalizeIndex(myIdx);
          var userMansion = myMansionName || '';
          if (!hasSelf || userIdx == null || !userMansion) {
            if (!userDate) throw new Error('저장된 프로필이 없어 내 생년월일이 필요합니다.');
            var userLunar = await syRadarResolveLunar(userDate, userCalendar, '12:00');
            var userData = calcSukuyoData(userLunar);
            if (!userData) throw new Error('내 숙요 계산에 실패했습니다.');
            userIdx = userData.mansionIdx;
            userMansion = SukuyoRadarEngine.mansionName(userData);
          } else {
            userMansion = String(userMansion || '').replace(/숙$/,'') + '숙';
          }
          var partnerLunar = await syRadarResolveLunar(partnerDate, partnerCalendar, partnerTime);
          var partnerData = calcSukuyoData(partnerLunar);
          if (!partnerData) throw new Error('상대 숙요 계산에 실패했습니다.');
          var partnerIdx = partnerData.mansionIdx;
          var partnerMansion = SukuyoRadarEngine.mansionName(partnerData);
          var serverProfileId = syResolveCurrentProfileIdForPaidGate();
          var inputPayload = {
            userProfileId: serverProfileId,
            userName: userName,
            userBirthDate: userDate || '',
            userCalendarType: userCalendar === 'lunar_leap' ? 'lunar' : userCalendar,
            userGender: userGender,
            partnerName: partnerName,
            partnerBirthDate: partnerDate,
            partnerCalendarType: partnerCalendar === 'lunar_leap' ? 'lunar' : partnerCalendar,
            partnerGender: partnerGender,
            partnerBirthTime: partnerTime,
            partnerTime: partnerTime,
            purpose: purpose,
            userMansionIdx: userIdx,
            partnerMansionIdx: partnerIdx,
            userMansion: userMansion,
            partnerMansion: partnerMansion
          };
          var result = SukuyoBondReportEngine.build(inputPayload);
          try {
            var D = (partnerIdx - userIdx + 27) % 27;
            var distInfo = SukuyoCompatEngine.calcDistance(D);
            var rel = SukuyoCompatEngine.resolve(D, distInfo, { myIdx: userIdx, partnerIdx: partnerIdx }) || {};
            window._syLastCompat = {
              myIdx: userIdx,
              partnerIdx: partnerIdx,
              partnerMansion: partnerMansion,
              relationType: result.relationType,
              distanceLabel: result.distance,
              temperature: rel.temperature || 0,
              score: rel.score || 0,
              magnetism: rel.magnetism || 0,
              stamp: rel.stamp || '',
              compatibilityIndex: Number(rel.compatibilityIndex || rel.score || 0),
              distanceMetrics: rel.distanceMetrics || {},
              roleActionGuide: rel.roleActionGuide || {},
              elementHarmony: rel.elementHarmony || {},
              strengthShadowMap: rel.strengthShadowMap || {},
              relationVariant: 'sukyo-bond-' + result.seedSignature,
              radar: result
            };
            var wheelState = window._syWheelState;
            var wheelHost = document.getElementById('syWheelCardHost');
            if (wheelState && wheelHost && typeof syRenderWheelCard === 'function') {
              wheelHost.outerHTML = syRenderWheelCard(wheelState, window._syLastCompat);
            }
          } catch (_wheelErr) {}
          var reveal = function(unlocked, serverData) {
            if (resultHost) {
              resultHost.innerHTML = unlocked && syIsSukuyoBondEdition4(serverData)
                ? syRenderSukuyoBondEdition4(serverData)
                : SukuyoBondReportEngine.render(result, unlocked);
              if (unlocked) syBindSukuyoPastLifeAiPrompt(resultHost);
            }
            if (status) status.textContent = unlocked ? '숙요 인연 레이더가 열렸습니다.' : '무료 미리보기가 열렸습니다. 전체 리포트는 결제 후 이어집니다.';
            setPill(unlocked);
          };
          if (status) status.textContent = '이미 열어 본 인연인지 확인하고 있습니다...';
          var archived = await syLookupSukuyoBondArchive(inputPayload);
          if (archived) {
            reveal(true, archived);
            return;
          }
          reveal(false);
          var unlockBondReport = async function(gateResult) {
            var serverData = null;
            try {
              if (status) status.textContent = '인연 레이더 리포트를 저장하고 있습니다...';
              serverData = await syRequestSukuyoPastLifeReading(inputPayload, gateResult);
            } catch (serverError) {
              // 🔴 2026-10-16: 서버가 결제를 거절(4xx)하면 전체 리포트를 열지 않는다 — 예전에는 실패해도
              // reveal(true) 라서, 복귀 경로(skipGate)를 증빙 없이 타기만 하면 결제 없이 열렸다.
              // 일시 장애(5xx·네트워크)는 이 화면에서 게이트를 막 통과한 결제(gateResult)가 있을 때만 연다.
              var rejectStatus = Number(serverError && serverError.status || 0);
              var paymentRejected = rejectStatus >= 400 && rejectStatus < 500;
              if (paymentRejected || !gateResult) {
                if (status) status.textContent = (serverError && serverError.message) ? String(serverError.message) : '결제 확인이 끝나지 않아 전체 리포트를 열지 못했습니다. 잠시 후 다시 시도해 주세요.';
                return;
              }
              if (status) status.textContent = '서버 저장은 잠시 지연되고 있습니다. 리포트는 이 자리에서 열립니다.';
            }
            reveal(true, serverData);
          };
          if (opts.skipGate === true) {
            /* 🔴 결제가 이미 끝난 복귀 경로다 — 여기서 게이트를 다시 타면 같은 리딩에 두 번 과금된다.
               opts.grant 는 리다이렉트 복귀가 넘긴 결제 증빙이다(없으면 종전대로 null → 서버 아카이브
               쓰기만 402 로 실패하고 리포트는 열린다). */
            await unlockBondReport(opts.grant || null);
            return;
          }
          // 결제 전에 폼 상태를 서술자로 굳힌다 — 복귀 페이지에는 이 입력이 남아 있지 않다.
          syRequirePaidSukuyoFeature(
            SY_PAID_FEATURES.pastLifeReading,
            unlockBondReport,
            syBuildBondResumeDescriptor(form)
          );
        } catch (error) {
          if (status) status.textContent = error && error.message ? String(error.message) : '인연 레이더를 열지 못했습니다. 입력값을 다시 확인해 주세요.';
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      };
      return run();
    };
    form.addEventListener('submit', runBondReport);
    /* 재개 핸들러가 폼을 다시 채운 뒤 부르는 '게이트 없는 열기 코어'. 바인딩할 때마다 새로 건다.
       grant 는 리다이렉트 복귀가 들고 온 결제 증빙이며 그대로 서버 아카이브 쓰기에 실린다. */
    window._syRunSukuyoBondReportCore = function(grant) { return runBondReport(null, { skipGate: true, grant: grant || null }); };
  }

  var SukuyoEncyclopediaEngine = (function() {
    var LOGIC_VERSION = 'sukyo-encyclopedia-v1';
    var SCORE_RANGES = {
      '명': { attraction:[60,78], stability:[58,75], exhaustion:[35,60], longevity:[55,75], growth:[40,65], businessFit:[50,70], loveFit:[55,75], marriageFit:[50,70] },
      '업태': { attraction:[75,95], stability:[45,65], exhaustion:[55,78], longevity:[50,72], growth:[65,90], businessFit:[45,65], loveFit:[70,90], marriageFit:[45,68] },
      '영친': { attraction:[60,80], stability:[75,95], exhaustion:[20,45], longevity:[75,95], growth:[45,70], businessFit:[60,80], loveFit:[70,88], marriageFit:[78,95] },
      '우쇠': { attraction:[55,75], stability:[48,70], exhaustion:[45,70], longevity:[45,68], growth:[65,85], businessFit:[55,78], loveFit:[50,72], marriageFit:[45,68] },
      '안괴': { attraction:[80,98], stability:[25,55], exhaustion:[70,95], longevity:[30,65], growth:[75,95], businessFit:[35,65], loveFit:[65,90], marriageFit:[25,55] },
      '성위': { attraction:[60,85], stability:[45,70], exhaustion:[50,75], longevity:[50,75], growth:[70,92], businessFit:[70,92], loveFit:[55,78], marriageFit:[50,72] }
    };
    // 🔴 관계 6종의 숙별 풀이 문장(핵심 판정·연애·결혼·친구·비즈니스·주의·전략)은 서버 정본
    //    (worker/lib/saju-section/paid-encyclopedia.src.js)에만 둔다. 여기에는 미리보기 카드가 쓰는 제목·키워드만 남긴다.
    var RELATION_META = {
      '명': {
        title: _sajuQuantumText("sq_10638_prop_title"),
        subtitle: _sajuQuantumText("sq_10639_prop_subtitle"),
        keywords: ['거울', '동질감', '반복 패턴']
      },
      '업태': {
        title: _sajuQuantumText("sq_10650_prop_title"),
        subtitle: _sajuQuantumText("sq_10651_prop_subtitle"),
        keywords: ['잔상', '미완', '의미감']
      },
      '영친': {
        title: _sajuQuantumText("sq_10662_prop_title"),
        subtitle: _sajuQuantumText("sq_10663_prop_subtitle"),
        keywords: ['안정', '보호', '생활 궁합']
      },
      '우쇠': {
        title: _sajuQuantumText("sq_10674_prop_title"),
        subtitle: _sajuQuantumText("sq_10675_prop_subtitle"),
        keywords: ['온도차', '보완', '거리감']
      },
      '안괴': {
        title: _sajuQuantumText("sq_10686_prop_title"),
        subtitle: _sajuQuantumText("sq_10687_prop_subtitle"),
        keywords: ['강한 끌림', '경계', '감정 소모']
      },
      '성위': {
        title: _sajuQuantumText("sq_10698_prop_title"),
        subtitle: _sajuQuantumText("sq_10699_prop_subtitle"),
        keywords: ['성장', '목표', '동기부여']
      }
    };
    var FILTER_LABELS = [
      ['all','전체'], ['stable','안정형'], ['attraction','끌림형'], ['caution','주의형'], ['growth','성장형'],
      ['karmic','전생형'], ['love','연애'], ['marriage','결혼'], ['business','비즈니스'], ['friendship','친구']
    ];
    function clamp(value) {
      return SukuyoRadarEngine.clamp(value);
    }
    function mansionDisplay(index) {
      var mansion = syWheelMansion(index);
      return mansion ? mansion.ko + '숙' : '미상';
    }
    function distanceLabel(distInfo, relationType) {
      return SukuyoRadarEngine.distanceKo(distInfo, relationType);
    }
    function scoreFor(relationType, key, seed, distance) {
      var ranges = SCORE_RANGES[relationType] || SCORE_RANGES['명'];
      var range = ranges[key] || [45,70];
      var base = Math.round((range[0] + range[1]) / 2);
      var drift = (SukuyoRadarEngine.hash(seed + ':' + key) % 11) - 5;
      if (drift > 0 && drift < 3) drift = 3;
      if (drift < 0 && drift > -3) drift = -3;
      var distanceDelta = 0;
      if (syDistanceTierFromLabel(distance) === 'near' && (key === 'attraction' || key === 'exhaustion')) distanceDelta = 4;
      if (syDistanceTierFromLabel(distance) === 'middle' && (key === 'stability' || key === 'longevity')) distanceDelta = 3;
      if (syDistanceTierFromLabel(distance) === 'far' && key === 'growth') distanceDelta = 4;
      var value = clamp(base + drift + distanceDelta);
      if (relationType === '안괴') {
        if (key === 'stability') value = Math.min(value, 55);
        if (key === 'exhaustion') value = Math.max(value, 70);
      }
      if (relationType === '영친' && key === 'stability') value = Math.max(value, 75);
      if (relationType === '성위' && key === 'growth') value = Math.max(value, 70);
      if (relationType === '업태' && key === 'attraction') value = Math.max(value, 75);
      return clamp(value);
    }
    function buildScores(relationType, distance, seed) {
      return {
        attraction: scoreFor(relationType, 'attraction', seed, distance),
        stability: scoreFor(relationType, 'stability', seed, distance),
        exhaustion: scoreFor(relationType, 'exhaustion', seed, distance),
        longevity: scoreFor(relationType, 'longevity', seed, distance),
        growth: scoreFor(relationType, 'growth', seed, distance),
        businessFit: scoreFor(relationType, 'businessFit', seed, distance),
        loveFit: scoreFor(relationType, 'loveFit', seed, distance),
        marriageFit: scoreFor(relationType, 'marriageFit', seed, distance)
      };
    }
    function categoriesFor(relationType, scores) {
      var cats = [];
      if (scores.stability >= 75 || relationType === '영친') cats.push('stable');
      if (scores.attraction >= 80 || ((relationType === '안괴' || relationType === '업태') && scores.attraction >= 75)) cats.push('attraction');
      if (scores.exhaustion >= 70 || relationType === '안괴') cats.push('caution');
      if (scores.growth >= 75 || relationType === '성위' || relationType === '우쇠' || (relationType === '안괴' && scores.growth >= 75)) cats.push('growth');
      if (relationType === '업태' || (relationType === '명' && scores.attraction >= 70)) cats.push('karmic');
      if (scores.marriageFit >= 75 && scores.stability >= 70 && scores.longevity >= 70) cats.push('marriage');
      if (scores.loveFit >= 75 && scores.attraction >= 65 && scores.stability >= 55) cats.push('love');
      if (scores.stability >= 70 && scores.exhaustion <= 50) cats.push('friendship');
      if (scores.businessFit >= 75 && (relationType === '성위' || relationType === '영친' || relationType === '우쇠')) cats.push('business');
      if (scores.stability >= 75 && scores.exhaustion <= 40) cats.push('healing');
      return cats;
    }
    function buildEntry(userIdx, targetIdx, userMansion) {
      var D = (targetIdx - userIdx + 27) % 27;
      var distInfo = SukuyoCompatEngine.calcDistance(D);
      var relationType = SukuyoRadarEngine.relationFromD(D);
      var distance = distanceLabel(distInfo, relationType);
      var direction = SukuyoRadarEngine.directionFromD(D);
      var targetMansion = mansionDisplay(targetIdx);
      var seed = [userMansion, targetMansion, relationType, D].join('|');
      var scores = buildScores(relationType, distance, seed);
      var meta = RELATION_META[relationType] || RELATION_META['명'];
      var categories = categoriesFor(relationType, scores);
      return {
        'target宿': targetMansion,
        relationType: relationType,
        distance: distance,
        direction: direction,
        categories: categories,
        title: targetMansion + ' · ' + meta.title,
        subtitle: meta.subtitle,
        keywords: meta.keywords.slice(0, 3),
        scores: scores,
        _sortSeed: SukuyoRadarEngine.hash(seed)
      };
    }
    function sortByScore(entries, key, limit, filterFn) {
      return entries.filter(function(entry) {
        return typeof filterFn === 'function' ? filterFn(entry) : true;
      }).slice().sort(function(a, b) {
        var diff = (b.scores[key] || 0) - (a.scores[key] || 0);
        if (diff) return diff;
        var ex = (a.scores.exhaustion || 0) - (b.scores.exhaustion || 0);
        if (ex) return ex;
        return (a._sortSeed || 0) - (b._sortSeed || 0);
      }).slice(0, limit || 3);
    }
    function buildHighlights(entries) {
      return {
        mostStable: sortByScore(entries, 'stability', 3),
        strongestAttraction: sortByScore(entries, 'attraction', 3),
        cautionRelations: sortByScore(entries, 'exhaustion', 3, function(entry) { return entry.categories.indexOf('caution') >= 0; }),
        growthRelations: sortByScore(entries, 'growth', 3),
        karmicRelations: sortByScore(entries, 'attraction', 3, function(entry) { return entry.categories.indexOf('karmic') >= 0; }),
        businessPartners: sortByScore(entries, 'businessFit', 3),
        marriageCandidates: sortByScore(entries, 'marriageFit', 3)
      };
    }
    function build(input) {
      var userIdx = syWheelNormalizeIndex(input && input.userMansionIdx);
      if (userIdx == null) throw new Error('본명숙 기준값이 필요합니다.');
      var userName = String(input.userName || '당신').trim() || '당신';
      var userMansion = String(input.userMansion || mansionDisplay(userIdx)).replace(/숙$/,'') + '숙';
      var entries = SUKYO_MANSIONS_27.map(function(_mansion, targetIdx) {
        return buildEntry(userIdx, targetIdx, userMansion);
      });
      var distribution = { '명':0, '업태':0, '영친':0, '우쇠':0, '안괴':0, '성위':0 };
      entries.forEach(function(entry) { distribution[entry.relationType] = (distribution[entry.relationType] || 0) + 1; });
      var highlights = buildHighlights(entries);
      var stableCount = entries.filter(function(entry) { return entry.categories.indexOf('stable') >= 0; }).length;
      var growthCount = entries.filter(function(entry) { return entry.categories.indexOf('growth') >= 0; }).length;
      var cautionCount = entries.filter(function(entry) { return entry.categories.indexOf('caution') >= 0; }).length;
      return {
        userProfileId: input.userProfileId || '',
        userName: userName,
        'user宿': userMansion,
        generatedAt: new Date().toISOString(),
        logicVersion: LOGIC_VERSION,
        entries: entries,
        highlights: highlights,
        distribution: distribution,
        summary: stableCount >= growthCount
          ? '당신의 인연 지도에는 편안함을 오래 키우는 숙들이 선명하게 머무릅니다. 안정적인 사람들과 리듬을 맞출수록 관계 운이 부드럽게 열립니다.'
          : '당신의 인연 지도에는 성장을 깨우는 숙들이 강하게 떠오릅니다. 편안함만 찾기보다 함께 커지는 관계에서 깊은 반응이 살아납니다.',
        userPattern: '27숙 전체를 펼치면 안정형 ' + stableCount + '개, 성장형 ' + growthCount + '개, 경계 조율형 ' + cautionCount + '개가 드러납니다.',
        recommendedUse: '이 도감은 특정 사람을 단정하는 판결이 아니라, 그 숙을 가진 사람들과 만날 때 반복되기 쉬운 관계 결을 비추는 달빛 지도입니다.'
      };
    }
    function listNames(entries) {
      return entries.map(function(entry) { return entry['target宿']; }).join(', ');
    }
    function scoreMini(entry) {
      var s = entry.scores;
      return '<div class="sy-dogam-score-mini">'
        + '<span>끌림 ' + s.attraction + '<i style="transform:scaleX(' + Math.max(0.08, Math.min(1, s.attraction / 100)) + ')"></i></span>'
        + '<span>안정 ' + s.stability + '<i style="transform:scaleX(' + Math.max(0.08, Math.min(1, s.stability / 100)) + ')"></i></span>'
        + '<span>소모 ' + s.exhaustion + '<i style="transform:scaleX(' + Math.max(0.08, Math.min(1, s.exhaustion / 100)) + ')"></i></span>'
      + '</div>';
    }
    // 무료 미리보기 카드. 해금된 27숙 전체(숙별 풀이 포함)는 서버가 그린다.
    function entryHtml(entry) {
      var cats = entry.categories.join(' ');
      var tagHtml = entry.keywords.map(function(keyword) { return '<span>' + syCanonicalEsc(keyword) + '</span>'; }).join('');
      var detail = '<div class="sy-dogam-detail"><p>전체 도감 해금 후 연애, 결혼, 친구, 비즈니스, 경계 전략이 모두 열립니다.</p></div>';
      return '<article class="sy-dogam-entry" data-relation="' + syCanonicalEsc(entry.relationType) + '" data-categories="' + syCanonicalEsc(cats) + '">'
        + '<div class="sy-dogam-entry-head"><h6>' + syCanonicalEsc(entry.title) + '</h6><span class="sy-dogam-entry-meta">' + syCanonicalEsc(entry.relationType) + '</span></div>'
        + '<p>' + syCanonicalEsc((entry.distance !== '해당없음' ? entry.distance + ' · ' : '') + entry.direction) + '</p>'
        + '<div class="sy-dogam-tags">' + tagHtml + '</div>'
        + scoreMini(entry)
        + '<details><summary>자세히 보기</summary>' + detail + '</details>'
      + '</article>';
    }
    function highlightHtml(title, entries) {
      return '<article class="sy-dogam-highlight"><p><b>' + syCanonicalEsc(title) + '</b><br>' + syCanonicalEsc(listNames(entries) || '해당 숙 없음') + '</p></article>';
    }
    function render(result) {
      var entries = result.entries.slice(0, 5);
      var distribution = ['명','업태','영친','우쇠','안괴','성위'].map(function(type) {
        return '<span class="sy-dogam-dist">' + syCanonicalEsc(type) + ' ' + (result.distribution[type] || 0) + '</span>';
      }).join('');
      var filters = FILTER_LABELS.map(function(item) {
        return '<button type="button" class="sy-dogam-filter' + (item[0] === 'all' ? ' is-active' : '') + '" data-sy-dogam-filter="' + item[0] + '">' + syCanonicalEsc(item[1]) + '</button>';
      }).join('');
      return '<div class="sy-dogam-hero">'
        + '<h5>' + syCanonicalEsc(result.userName) + '님의 숙요 인연 도감</h5>'
        + '<div class="sy-dogam-meta"><span class="sy-dogam-pill">내 숙 ' + syCanonicalEsc(result['user宿']) + '</span><span class="sy-dogam-pill">도감 완성도 5/27</span><span class="sy-dogam-pill">' + syCanonicalEsc(result.logicVersion) + '</span></div>'
        + '<p>' + syCanonicalEsc(result.summary) + '</p><p>' + syCanonicalEsc(result.userPattern) + '</p><p>' + syCanonicalEsc(result.recommendedUse) + '</p>'
      + '</div>'
      + '<div class="sy-dogam-distribution">' + distribution + '</div>'
      + '<div class="sy-dogam-highlights">'
        + highlightHtml('가장 편안한 숙 TOP 3', result.highlights.mostStable)
        + highlightHtml('강하게 끌리는 숙 TOP 3', result.highlights.strongestAttraction)
        + highlightHtml('조심해야 할 숙 TOP 3', result.highlights.cautionRelations)
        + highlightHtml('나를 성장시키는 숙 TOP 3', result.highlights.growthRelations)
        + highlightHtml('전생처럼 남는 숙', result.highlights.karmicRelations)
        + highlightHtml('비즈니스에 좋은 숙 TOP 3', result.highlights.businessPartners)
        + highlightHtml('결혼 안정성이 높은 숙 TOP 3', result.highlights.marriageCandidates)
      + '</div>'
      + '<div class="sy-dogam-filters" role="tablist">' + filters + '</div>'
      + '<div class="sy-dogam-grid">' + entries.map(function(entry) { return entryHtml(entry); }).join('') + '</div>';
    }
    return { build: build, render: render };
  })();

  function syBindSukuyoEncyclopediaFilters(host) {
    if (!host || host.__syDogamFilterBound) return;
    host.__syDogamFilterBound = true;
    var buttons = host.querySelectorAll('[data-sy-dogam-filter]');
    var cards = host.querySelectorAll('.sy-dogam-entry');
    buttons.forEach(function(button) {
      button.addEventListener('click', function() {
        var key = button.getAttribute('data-sy-dogam-filter') || 'all';
        buttons.forEach(function(item) { item.classList.remove('is-active'); });
        button.classList.add('is-active');
        cards.forEach(function(card) {
          var cats = String(card.getAttribute('data-categories') || '');
          card.style.display = (key === 'all' || cats.indexOf(key) >= 0) ? '' : 'none';
        });
      });
    });
  }

  function syBindSukuyoEncyclopedia(myIdx, myMansionName) {
    var button = document.querySelector('[data-sy-dogam-open]');
    if (!button) return;
    var status = document.querySelector('[data-sy-dogam-status]');
    var resultHost = document.querySelector('[data-sy-dogam-result]');
    var statusPill = document.querySelector('[data-sy-dogam-status-pill]');
    if (statusPill && syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.relationshipEncyclopedia.key)) {
      statusPill.textContent = '해금 완료';
      statusPill.classList.add('is-unlocked');
    }
    // 미리보기와 서버 본문이 같은 입력을 쓴다(서버 build 도 이 값을 그대로 받는다).
    function buildInput() {
      var userIdx = syWheelNormalizeIndex(myIdx != null ? myIdx : button.getAttribute('data-my-idx'));
      var userMansion = myMansionName || button.getAttribute('data-my-mansion') || '';
      if (!userMansion && userIdx != null) {
        var fallbackMansion = syWheelMansion(userIdx);
        userMansion = fallbackMansion ? fallbackMansion.ko + '숙' : '';
      }
      return {
        userName: button.getAttribute('data-user-name') || '당신',
        userMansionIdx: userIdx,
        userMansion: String(userMansion || '').replace(/숙$/,'') + '숙',
        // 월숙표로 바꾸기 전에 산 도감은 서버가 이 번호(달 황경으로 정한 숙)로 그린다. 판은 서버가 정한다.
        userMoonMansionIdx: button.getAttribute('data-my-moon-idx') || null
      };
    }
    // 🔴 해금된 27숙 전체(숙별 풀이)는 서버(/api/saju/section)가 해금을 다시 확인한 뒤 그린다.
    //    브라우저에는 무료 미리보기(5숙) 생성기만 있다 — 화면의 해금 표시만으로는 본문이 오지 않는다.
    function renderResult(unlocked) {
      if (!unlocked) {
        var result = SukuyoEncyclopediaEngine.build(buildInput());
        if (resultHost) {
          resultHost.innerHTML = SukuyoEncyclopediaEngine.render(result);
          syBindSukuyoEncyclopediaFilters(resultHost);
        }
        if (status) status.textContent = '무료 미리보기 5개가 열렸습니다. 전체 27숙 도감은 해금 후 펼쳐집니다.';
        return;
      }
      var input = buildInput();
      if (input.userMansionIdx == null) throw new Error('본명숙 기준값이 필요합니다.');
      if (statusPill) {
        statusPill.textContent = '해금 완료';
        statusPill.classList.add('is-unlocked');
      }
      if (!resultHost) return;
      var sectionClient = window.CdSajuSectionClient;
      if (!sectionClient || typeof sectionClient.loadEncyclopedia !== 'function') {
        if (status) status.textContent = '도감을 불러오지 못했어요. 새로고침 후 다시 열어 주세요. 결제가 다시 진행되지는 않습니다.';
        return;
      }
      if (status) status.textContent = '해금된 숙요 인연 도감을 불러오고 있어요.';
      sectionClient.loadEncyclopedia(resultHost, input, {
        onDelivered: function() {
          syBindSukuyoEncyclopediaFilters(resultHost);
          if (status) status.textContent = '숙요 인연 도감이 열렸습니다.';
        },
        onFailed: function() {
          if (status) status.textContent = '도감을 불러오지 못했어요. 아래 버튼으로 다시 불러와 주세요.';
        }
      });
    }
    // 결제 후 리다이렉트 복귀는 이 클로저를 잃으므로, 렌더할 때마다 최신 것을 전역에 걸어 둔다.
    // 🔴 아래 중복 바인딩 가드 앞에 둔다 — 뒤에 두면 같은 버튼 노드가 살아남은 렌더에서 코어가 낡는다.
    window._syRevealEncyclopediaCore = function() { renderResult(true); };
    /* 도감은 보관함이 아니라 잠금 해제로 보는 기능이다. 바인딩 시점엔 접근 상태가 아직 안 와서 잠김으로
       보였다가 뒤늦게 풀리는 일이 있다 — 잠금 해제 이벤트 때 표시를 고치고, 미리보기를 펼쳐 둔 상태면 전체로 다시 그린다. */
    window._syRefreshEncyclopediaUnlock = function() {
      if (!syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.relationshipEncyclopedia.key)) return;
      if (statusPill && !statusPill.classList.contains('is-unlocked')) {
        statusPill.textContent = '해금 완료';
        statusPill.classList.add('is-unlocked');
      }
      if (resultHost && resultHost.innerHTML.trim()) {
        try { renderResult(true); } catch (_) {}
      }
    };
    if (button.__syDogamBound) return;
    button.__syDogamBound = true;
    button.addEventListener('click', function() {
      try {
        renderResult(false);
      } catch (error) {
        if (status) status.textContent = error && error.message ? String(error.message) : '도감을 열 기준값이 부족합니다.';
        return;
      }
      if (syIsPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.relationshipEncyclopedia.key)) {
        renderResult(true);
        return;
      }
      syRequirePaidSukuyoFeature(SY_PAID_FEATURES.relationshipEncyclopedia, function() {
        syMarkPaidSukuyoFeatureUnlocked(SY_PAID_FEATURES.relationshipEncyclopedia.key);
        renderResult(true);
      }, syBuildUnlockResumeDescriptor(SY_ENCYCLOPEDIA_RESUME_KIND, 'openSukuyoModal'));
    });
  }

  if (typeof window !== 'undefined') {
    window.SukuyoRadarEngine = SukuyoRadarEngine;
    window.SukuyoBondReportEngine = SukuyoBondReportEngine;
    window.syBindSukuyoBondReport = syBindSukuyoBondReport;
    window.SukuyoEncyclopediaEngine = SukuyoEncyclopediaEngine;
    window.syBindSukuyoEncyclopedia = syBindSukuyoEncyclopedia;
  }

  function syRelationTextFromRel(rel) {
    if (!rel) return '';
    return [rel.typeLabel, rel.type, rel.stamp].filter(Boolean).join(' ');
  }

  function syRelationKeyFromType(typeText) {
    var t = String(typeText || '');
    if (t.indexOf('영친') !== -1 || t.indexOf('榮親') !== -1 || t.indexOf('栄親') !== -1) return 'yeongchin';
    if (t.indexOf('안·괴') !== -1 || t.indexOf('안괴') !== -1 || t.indexOf('安壞') !== -1 || t.indexOf('安壊') !== -1) return 'ankai';
    if (t.indexOf('우쇠') !== -1 || t.indexOf('友衰') !== -1) return 'usei';
    if (t.indexOf('성위') !== -1 || t.indexOf('위성') !== -1 || t.indexOf('危成') !== -1 || t.indexOf('드라이브 · 成') !== -1) return 'seongwi';
    if (t.indexOf('명(') !== -1 || t.indexOf('명)') !== -1 || t.indexOf('命') !== -1 || t.indexOf('영혼의 거울') !== -1) return 'life';
    if (t.indexOf('업(') !== -1 || t.indexOf('태(') !== -1 || t.indexOf('業') !== -1 || t.indexOf('胎') !== -1 || t.indexOf('채무') !== -1 || t.indexOf('채권') !== -1) return 'taegeuk';
    return 'default';
  }

  function syBuildMonthlySukuyoLunar(year, monthIndex) {
    var lunarObj = null;
    try {
      if (typeof KasiEngine !== 'undefined' && typeof KasiEngine.solarToLunarFromParts === 'function') {
        // 🔴 monthIndex 는 0-based 다 — 부품의 월은 1-based 라 +1 이다(아래 폴백이 같은 +1 을 쓴다).
        // 정오 고정이라 야자시 갈래가 애초에 안 걸린다 — 기본값이 ON 이던 시절에도, OFF 인 지금도
        // 이 호출의 값은 같다.
        lunarObj = KasiEngine.solarToLunarFromParts(_kasiPartsOf(year, monthIndex + 1, 1, 12, 0, 0));
      }
    } catch (_e) {}
    if (!lunarObj || !lunarObj.month || !lunarObj.day) {
      lunarObj = { year: year, month: monthIndex + 1, day: 1, isLeap: false };
    }
    return lunarObj;
  }

  function syMonthlySukuyoRelationProfile(shortLabel) {
    var profiles = {
      '명': { base: 74, type: '본명 점검월', focus: '자기 기준과 생활 리듬', relation: '관계에서는 새 약속보다 이미 쌓인 신뢰의 결을 확인하세요.', work: '일과 돈은 반복 루틴을 정돈할수록 흐름이 또렷해집니다.', caution: '익숙한 선택을 운명으로 착각하지 마세요.' },
      '영': { base: 86, type: '영친 확장월', focus: '귀인과 성장', relation: '관계에서는 먼저 인사를 건네고 좋은 제안은 빠르게 붙잡으세요.', work: '일과 돈은 공개, 제안, 협업에서 열립니다.', caution: '좋은 흐름일수록 약속의 수를 줄여야 복이 오래 갑니다.' },
      '친': { base: 82, type: '영친 안정월', focus: '보호와 신뢰', relation: '관계에서는 돌봄과 감사 표현이 인연을 깊게 만듭니다.', work: '일과 돈은 기존 자원, 단골, 익숙한 역할에서 안정됩니다.', caution: '편안함에 기대어 필요한 결정을 늦추지 마세요.' },
      '우': { base: 70, type: '우쇠 교류월', focus: '대화와 조율', relation: '관계에서는 가벼운 대화가 뜻밖의 문을 엽니다.', work: '일과 돈은 정보 교환과 일정 조율에서 실마리가 생깁니다.', caution: '말이 많아질수록 핵심 약속은 짧게 남기세요.' },
      '쇠': { base: 58, type: '우쇠 정리월', focus: '거리와 회복', relation: '관계에서는 무리한 친밀감보다 편안한 거리가 복을 지킵니다.', work: '일과 돈은 보류, 정산, 재배치가 유리합니다.', caution: '감정의 피로를 성급한 결론으로 바꾸지 마세요.' },
      '성': { base: 78, type: '성위 성취월', focus: '성과와 역할', relation: '관계에서는 역할을 분명히 나눌수록 신뢰가 살아납니다.', work: '일과 돈은 마감, 발표, 계약처럼 결과가 보이는 일에 힘이 붙습니다.', caution: '성과 욕심이 사람의 마음을 앞지르지 않게 하세요.' },
      '위': { base: 62, type: '성위 조심월', focus: '판단과 균형', relation: '관계에서는 기대치를 낮추고 확인 질문을 부드럽게 건네세요.', work: '일과 돈은 큰 확장보다 조건 검토와 위험 분리가 먼저입니다.', caution: '확신이 약한 일은 하룻밤 더 두고 결정하세요.' },
      '안': { base: 54, type: '안괴 경계월', focus: '감정 파동 관리', relation: '관계에서는 가까워질수록 말의 온도를 낮추는 것이 좋습니다.', work: '일과 돈은 충동적 변경보다 손실 차단이 우선입니다.', caution: '불안이 올라올수록 증거와 감정을 분리해 보세요.' },
      '괴': { base: 46, type: '안괴 재정비월', focus: '중단과 재설계', relation: '관계에서는 억지 화해보다 침묵의 시간을 두는 편이 낫습니다.', work: '일과 돈은 무리한 추진을 멈추고 구조를 다시 짜야 합니다.', caution: '강한 말, 큰 지출, 즉흥 약속은 피하세요.' },
      '업': { base: 60, type: '업태 숙제월', focus: '반복 인연과 책임', relation: '관계에서는 오래된 패턴이 다시 올라오니 같은 반응을 반복하지 마세요.', work: '일과 돈은 밀린 책임을 정리할 때 다음 문이 열립니다.', caution: '남의 몫까지 떠안지 않도록 경계를 세우세요.' },
      '태': { base: 66, type: '업태 회복월', focus: '보완과 재출발', relation: '관계에서는 미안함보다 새 기준을 보여주는 행동이 중요합니다.', work: '일과 돈은 작게 다시 시작하는 선택이 유리합니다.', caution: '과거의 감정으로 현재의 기회를 흐리지 마세요.' }
    };
    return profiles[shortLabel] || { base: 64, type: '중화 조율월', focus: '균형과 관찰', relation: '관계에서는 속도를 낮추고 상대의 반응을 살피세요.', work: '일과 돈은 작은 실행을 쌓을 때 안정됩니다.', caution: '흐름이 애매할수록 기준을 단순하게 잡으세요.' };
  }

  function syBuildSukuyoAnnualMonthlyReading(canonicalData, sData, daily, sourceProfile) {
    var profileId = syResolveCurrentProfileIdForPaidGate();
    var year = new Date().getFullYear();
    return {
      serverYearly: true,
      profileId: profileId,
      targetYear: year,
      localMansion: sData && sData.mansion ? String(sData.mansion) : '본명숙',
      sourceProfile: sourceProfile || null
    };
  }

  function syRenderSukuyoScoreBar(score, color) {
    var n = syCompatClamp(score, 0, 100);
    return '<div style="height:7px;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden;"><div style="height:100%;width:' + n + '%;background:' + color + ';border-radius:999px;"></div></div>';
  }

  function syResolveSukuyoYearlyTargetYear(reading) {
    var input = document.querySelector('[data-sy-yearly-input]');
    var raw = input ? String(input.value || '').trim() : String((reading && reading.targetYear) || new Date().getFullYear()).trim();
    var year = Number(raw);
    if (!/^\d{4}$/.test(raw) || !Number.isInteger(year) || year < 1900 || year > 2100) {
      window.alert('숙요점 1년운은 1900년부터 2100년까지의 연도만 입력할 수 있습니다.');
      return null;
    }
    return year;
  }

  function syResolveSukuyoYearlyProfileId(state) {
    var currentProfileId = syResolveCurrentProfileIdForPaidGate();
    if (currentProfileId) return currentProfileId;
    var source = state && typeof state === 'object' ? state : {};
    var scope = source.unlockScope && typeof source.unlockScope === 'object' ? source.unlockScope : {};
    var payload = source.payload && typeof source.payload === 'object' ? source.payload : {};
    var payloadScope = payload.unlockScope && typeof payload.unlockScope === 'object' ? payload.unlockScope : {};
    return String(source.profileId || source.selectedProfileId || source.userProfileId || scope.profileId || payloadScope.profileId || '').trim();
  }

  function syBuildSukuyoYearlyContentKey(targetYear) {
    return 'sukyo_yearly_fortune_unlock:' + String(targetYear || new Date().getFullYear());
  }

  function syRenderSukuyoMonthlyGrid(reading) {
    var months = reading && Array.isArray(reading.monthlyFlow) ? reading.monthlyFlow : [];
    if (!months.length) return '';
    var moonMarks = ['☾', '◐', '●', '◑'];
    return '<div class="sy-lunar-month-grid">'
      + months.map(function(item, idx) {
        var color = item.score >= 76 ? '#86efac' : (item.score >= 62 ? '#fde68a' : '#bfdbfe');
        return '<article class="sy-lunar-month-item">'
          + '<div class="sy-lunar-month-head"><strong class="sy-lunar-month-title"><span class="sy-lunar-phase">' + syCanonicalEsc(moonMarks[idx % moonMarks.length]) + '</span><span>' + syCanonicalEsc(item.month) + '월 · ' + syCanonicalEsc(item.title) + '</span></strong><span class="sy-lunar-band" style="color:' + color + ';">' + syCanonicalEsc(item.score) + '점</span></div>'
          + syRenderSukuyoScoreBar(item.score, 'linear-gradient(90deg,#10b981,#86efac)')
          + '<p>' + syCanonicalEsc(item.theme) + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--relation">기회 · ' + syCanonicalEsc(item.opportunity) + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--work">실행 · ' + syCanonicalEsc(item.action) + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--caution">주의 · ' + syCanonicalEsc(item.caution) + '</p>'
          + '</article>';
      }).join('')
      + '</div>';
  }

  function syFetchSukuyoYearlyJson(path, options) {
    if (typeof fetchJsonWithAuth === 'function') return fetchJsonWithAuth(path, options || {});
    var headers = Object.assign({ 'Content-Type': 'application/json' }, (options && options.headers) || {});
    try {
      var token = localStorage.getItem('fortune_auth_token') || '';
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch (_) {}
    // 1년운 3개 라우트는 전부 세션이 있어야 통과한다. 셸 헬퍼가 없는 폴백 경로에서도
    // 자격증명을 명시해야 로그인 상태가 그대로 실린다(기본값에 기대면 조용히 게스트가 된다).
    return fetch(path, Object.assign({}, options || {}, { headers: headers, credentials: 'include', cache: 'no-store' }))
      .then(function(res) {
        return res.json().catch(function() { return {}; }).then(function(payload) {
          return { ok: res.ok, status: res.status, payload: payload };
        });
      });
  }

  function syRenderSukuyoYearlyLocked(payload) {
    var preview = payload && payload.preview ? payload.preview : {};
    var theme = preview.yearlyTheme || {};
    var summary = preview.profileSummary || {};
    var keywords = Array.isArray(theme.keywords) ? theme.keywords : [];
    var sample = Array.isArray(preview.monthlyPreview) ? preview.monthlyPreview : [];
    return '<div class="sy-month-lock-panel">'
      + '<div class="sy-month-lock-orbit" aria-hidden="true">☾</div>'
      + '<div class="sy-month-lock-body">'
        + '<strong>' + syCanonicalEsc(theme.title || '숙요점 1년운 전체 해석') + '</strong>'
        + '<p>' + syCanonicalEsc(theme.summary || '올해의 월별 흐름과 사랑, 일, 금전, 건강운은 잠금 해제 후 이어집니다.') + '</p>'
        + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px;">' + keywords.map(function(key) { return '<span class="sy-paid-status">' + syCanonicalEsc(key) + '</span>'; }).join('') + '</div>'
        + '<p style="color:#fef3c7;">' + syCanonicalEsc(summary.name || '프로필') + ' · ' + syCanonicalEsc(summary.birthDate || '') + ' · ' + syCanonicalEsc(summary.gender || '') + ' · ' + syCanonicalEsc(summary.targetYear || '') + '년 · 본명숙 ' + syCanonicalEsc(summary['natal宿'] || '') + '</p>'
        + '<p>' + syCanonicalEsc((preview.totalFortunePreview && preview.totalFortunePreview.text) || '') + '</p>'
        + '<button type="button" class="sy-month-unlock-btn" data-sy-yearly-unlock aria-label="' + _sajuQuantumText("sq_12083_attr_aria_label") + '">숙요점 1년운 전체 해석 보기 · 무료</button>'
        + '<p class="sy-lunar-note">해금은 선택한 프로필의 ' + syCanonicalEsc(summary.targetYear || '해당') + '년에만 적용됩니다.</p>'
      + '</div>'
      + '</div>'
      + '<div class="sy-month-preview-grid">'
      + sample.map(function(item) {
        return '<article class="sy-month-preview-item"><strong>' + syCanonicalEsc(item.month) + '월 · ' + syCanonicalEsc(item.title) + '</strong><span>' + syCanonicalEsc(item.theme) + '</span></article>';
      }).join('')
      + '<article class="sy-month-preview-item"><strong>잠금 영역</strong><span>전체 12개월 흐름, 사랑/금전/사업/건강운은 잠금 해제 후 확인할 수 있습니다.</span></article>'
      + '</div>';
  }

  // 본문 조회가 실패했을 때의 안내. 🔴 여기에 잠금 CTA 를 붙이지 말 것 — 이 화면은 **이미 해금한**
  // 사용자에게만 뜬다(잠긴 연도는 애초에 조회하지 않는다). 산 사람에게 '10,000원 잠금 해제' 를
  // 다시 들이미는 화면이 되고, 종전에는 그렇게 에러 박스와 잠금 패널이 한 카드에 겹쳐 보였다.
  function syRenderSukuyoYearlyNotice(notice, canRetry) {
    if (!notice) return '';
    return '<div class="sy-yearly-empty-state" role="status" style="color:#fecaca;">'
      + syCanonicalEsc(notice)
      + (canRetry
        ? '<button type="button" data-sy-yearly-retry="1" aria-label="숙요점 1년운 다시 시도" style="display:block;margin:12px auto 0;padding:9px 18px;border-radius:999px;border:1px solid rgba(244,190,209,.5);background:transparent;color:#fecaca;font:inherit;cursor:pointer;">다시 시도</button>'
        : '')
      + '</div>';
  }

  // 결제 전에 보이는 유일한 화면. 서버 프리뷰 없이 그려지므로 조회 0회로 즉시 렌더할 수 있다.
  function syRenderSukuyoYearlyLockedFallback(targetYear) {
    return ''
      + '<div class="sy-month-lock-panel">'
      + '<div class="sy-month-lock-orbit" aria-hidden="true">☾</div>'
      + '<div class="sy-month-lock-body">'
        + '<strong>' + syCanonicalEsc(targetYear) + '년 숙요점 1년운 전체 해석</strong>'
        + '<p>본명숙 기준 12개월 달빛 흐름과 사랑, 일, 금전, 건강운은 잠금 해제 후 열립니다.</p>'
        + '<button type="button" class="sy-month-unlock-btn" data-sy-yearly-unlock aria-label="' + _sajuQuantumText("sq_12083_attr_aria_label") + '">숙요점 1년운 전체 해석 보기 · 무료</button>'
        + '<p class="sy-lunar-note">해금은 선택한 프로필의 ' + syCanonicalEsc(targetYear) + '년에만 적용됩니다.</p>'
      + '</div>'
      + '</div>';
  }

  function syRenderSukuyoYearlyFull(result) {
    if (!result) return '';
    var summary = result.profileSummary || {};
    var theme = result.yearlyTheme || {};
    var domains = [
      ['사랑/관계운', result.loveAndRelationship],
      ['일/사업/학업운', result.workAndBusiness],
      ['금전운', result.money],
      ['건강/멘탈운', result.healthAndMind]
    ];
    return ''
      + '<div class="sy-lunar-year-head">'
      + '<div class="sy-lunar-year-copy">'
      + '<h4>' + syCanonicalEsc(theme.title || '숙요점 1년운') + '</h4>'
      + '<p>' + syCanonicalEsc(theme.summary || '') + '</p>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;">' + (Array.isArray(theme.keywords) ? theme.keywords : []).map(function(key) { return '<span class="sy-paid-status is-unlocked">' + syCanonicalEsc(key) + '</span>'; }).join('') + '</div>'
      + '</div>'
      + '<article class="sy-lunar-score-orb"><div class="sy-lunar-score">' + syCanonicalEsc(result.totalFortune && result.totalFortune.score) + '점</div><div class="sy-lunar-score-label">올해 총운</div></article>'
      + '</div>'
      + '<article style="background:rgba(2,6,23,0.42);border:1px solid rgba(216,180,254,0.22);border-radius:12px;padding:11px;color:#ede9fe;font-size:0.84rem;line-height:1.8;margin-bottom:10px;">'
      + syCanonicalEsc(summary.name || '프로필') + ' · ' + syCanonicalEsc(summary.birthDate || '') + ' · ' + syCanonicalEsc(summary.gender || '') + ' · ' + syCanonicalEsc(summary.targetYear || '') + '년 · 본명숙 <strong style="color:#fef3c7;">' + syCanonicalEsc(summary['natal宿'] || '') + '</strong>'
      + '</article>'
      + '<div class="sy-lunar-year-grid">'
      + '<article><strong>전체 총운</strong><span>' + syCanonicalEsc(result.totalFortune && result.totalFortune.score) + '점</span><p>' + syCanonicalEsc(result.totalFortune && result.totalFortune.text) + '</p></article>'
      + '<article><strong>상반기 흐름</strong><span>' + syCanonicalEsc(result.firstHalf && result.firstHalf.score) + '점</span><p>' + syCanonicalEsc(result.firstHalf && result.firstHalf.text) + '</p><p>' + syCanonicalEsc(result.firstHalf && result.firstHalf.action) + '</p></article>'
      + '<article><strong>하반기 흐름</strong><span>' + syCanonicalEsc(result.secondHalf && result.secondHalf.score) + '점</span><p>' + syCanonicalEsc(result.secondHalf && result.secondHalf.text) + '</p><p>' + syCanonicalEsc(result.secondHalf && result.secondHalf.action) + '</p></article>'
      + domains.map(function(pair) {
        var item = pair[1] || {};
        return '<article><strong>' + syCanonicalEsc(pair[0]) + '</strong><span>' + syCanonicalEsc(item.score) + '점</span><p>' + syCanonicalEsc(item.text) + '</p><p>' + syCanonicalEsc(item.advice) + '</p></article>';
      }).join('')
      + '<article><strong>귀인/주의 인연</strong><span>인연의 결</span><p>귀인 · ' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.noblePerson) + '</p><p>주의 · ' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.cautionPerson) + '</p><p>' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.relationshipAdvice) + '</p></article>'
      + '<article><strong>숙요 고수의 달빛 처방</strong><span>올해의 문</span><p>' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.yearlyGate) + '</p><p>' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.moonPacing) + '</p><p>금기 · ' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.taboo) + '</p><p>회복 열쇠 · ' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.repairKey) + '</p></article>'
      + '<article><strong>숙요점식 한 줄 처방</strong><span>올해의 처방</span><p>' + syCanonicalEsc(result.finalPrescription && result.finalPrescription.oneLine) + '</p><p>잡을 것 · ' + syCanonicalEsc((result.finalPrescription && result.finalPrescription.doThis || []).join(' · ')) + '</p><p>피할 것 · ' + syCanonicalEsc((result.finalPrescription && result.finalPrescription.avoidThis || []).join(' · ')) + '</p></article>'
      + '</div>'
      + '<div style="margin-top:14px;"><div class="sy-lunar-overline" style="color:#99f6e4;">Monthly Sukuyo Rhythm</div><h4 style="margin:0 0 10px;color:#ccfbf1;">월별 12개월 흐름</h4>' + syRenderSukuyoMonthlyGrid(result) + '</div>';
  }

  function syRenderSukuyoEvidenceList(items) {
    var list = Array.isArray(items) ? items.filter(Boolean) : [];
    if (!list.length) return '';
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;">'
      + list.map(function(item) { return '<span class="sy-paid-status is-unlocked">' + syCanonicalEsc(item) + '</span>'; }).join('')
      + '</div>';
  }

  function syRenderSukuyoDomainCard(title, item) {
    item = item || {};
    var evidence = Array.isArray(item.evidence) ? item.evidence : [];
    var months = Array.isArray(item.keyMonths) ? item.keyMonths : [];
    return '<article>'
      + '<strong>' + syCanonicalEsc(item.title || title) + '</strong>'
      // 4판 연간운(3-3b)은 근거 없는 분야 점수를 싣지 않는다(score: null). 1~3판은 숫자라 예전 그대로 그린다.
      + (item.score === null ? '' : '<span>' + syCanonicalEsc(item.score || '') + '점</span>')
      + '<p>' + syCanonicalEsc(item.text || '') + '</p>'
      + '<p>' + syCanonicalEsc(item.advice || '') + '</p>'
      + syRenderSukuyoEvidenceList(evidence.concat(months))
      + '</article>';
  }

  function syRenderSukuyoMonthlyGridV2(reading) {
    var months = reading && Array.isArray(reading.monthlyFlow) ? reading.monthlyFlow : [];
    if (!months.length) return '';
    return '<div class="sy-lunar-month-grid">'
      + months.map(function(item, idx) {
        item = item || {};
        var score = syCompatClamp(item.score, 0, 100);
        var color = score >= 74 ? '#86efac' : (score >= 60 ? '#fde68a' : '#fca5a5');
        var scoreBand = item.scoreBand || {};
        var mansion = item.monthSukuyo || {};
        var relation = item.relation || {};
        var moonMarks = ['☽', '☾', '◐', '○'];
        return '<article class="sy-lunar-month-item">'
          + '<div class="sy-lunar-month-head"><strong class="sy-lunar-month-title"><span class="sy-lunar-phase">' + syCanonicalEsc(moonMarks[idx % moonMarks.length]) + '</span><span>' + syCanonicalEsc(item.month) + '월 · ' + syCanonicalEsc(item.title || relation.label || '') + '</span></strong><span class="sy-lunar-band" style="color:' + color + ';">' + syCanonicalEsc(score) + '점</span></div>'
          + syRenderSukuyoScoreBar(score, 'linear-gradient(90deg,#10b981,#86efac)')
          + '<p class="sy-lunar-note" style="color:#fef3c7;">기준일 · ' + syCanonicalEsc(item.anchorDate || '') + ' · 월숙 ' + syCanonicalEsc(mansion.label || mansion.nameKo || '') + ' · ' + syCanonicalEsc(scoreBand.label || '') + '</p>'
          + '<p>' + syCanonicalEsc(item.theme || '') + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--relation">관계 · ' + syCanonicalEsc(item.relationship || item.opportunity || '') + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--work">일과 돈 · ' + syCanonicalEsc(item.workMoney || item.action || '') + '</p>'
          + '<p class="sy-lunar-note">건강과 마음 · ' + syCanonicalEsc(item.healthMind || '') + '</p>'
          + '<p class="sy-lunar-note sy-lunar-note--caution">주의 · ' + syCanonicalEsc(item.caution || '') + '</p>'
          + '</article>';
      }).join('')
      + '</div>';
  }

  function syRenderSukuyoYearlyFullV2(result) {
    if (!result) return '';
    var summary = result.profileSummary || {};
    var theme = result.yearlyTheme || {};
    var basis = result.calculationBasis || {};
    var domains = [
      ['사랑/관계운', result.loveAndRelationship],
      ['일/사업/학업운', result.workAndBusiness],
      ['금전운', result.money],
      ['건강/멘탈운', result.healthAndMind]
    ];
    if (!basis.methodVersion) return syRenderSukuyoYearlyFull(result);
    return ''
      + '<div class="sy-lunar-year-head">'
      + '<div class="sy-lunar-year-copy">'
      + '<h4>' + syCanonicalEsc(theme.title || '숙요점 1년운') + '</h4>'
      + '<p>' + syCanonicalEsc(theme.summary || '') + '</p>'
      + syRenderSukuyoEvidenceList((Array.isArray(theme.keywords) ? theme.keywords : []).concat(Array.isArray(theme.evidence) ? theme.evidence : []))
      + '</div>'
      + '<article class="sy-lunar-score-orb"><div class="sy-lunar-score">' + syCanonicalEsc(result.totalFortune && result.totalFortune.score) + '점</div><div class="sy-lunar-score-label">올해 총운</div></article>'
      + '</div>'
      + '<article style="background:rgba(2,6,23,0.42);border:1px solid rgba(216,180,254,0.22);border-radius:12px;padding:11px;color:#ede9fe;font-size:0.84rem;line-height:1.8;margin-bottom:10px;">'
      + syCanonicalEsc(summary.name || '프로필') + ' · ' + syCanonicalEsc(summary.birthDate || '') + ' · ' + syCanonicalEsc(summary.gender || '') + ' · ' + syCanonicalEsc(summary.targetYear || '') + '년 · 본명숙 <strong style="color:#fef3c7;">' + syCanonicalEsc(summary['natal宿'] || '') + '</strong>'
      + '<br><span style="color:#bfdbfe;">계산 기준 · ' + syCanonicalEsc(basis.monthlyAnchor || '') + '</span>'
      + '</article>'
      + '<div class="sy-lunar-year-grid">'
      + '<article><strong>전체 총운</strong><span>' + syCanonicalEsc(result.totalFortune && result.totalFortune.score) + '점</span><p>' + syCanonicalEsc(result.totalFortune && result.totalFortune.text) + '</p>' + syRenderSukuyoEvidenceList([basis.dominantRelation ? ('우세 관계 ' + basis.dominantRelation) : '', basis.natalSukuyo && basis.natalSukuyo.lunarDate ? ('음력 생일 ' + basis.natalSukuyo.lunarDate) : '']) + '</article>'
      + '<article><strong>상반기 흐름</strong><span>' + syCanonicalEsc(result.firstHalf && result.firstHalf.score) + '점</span><p>' + syCanonicalEsc(result.firstHalf && result.firstHalf.text) + '</p><p>' + syCanonicalEsc(result.firstHalf && result.firstHalf.action) + '</p></article>'
      + '<article><strong>하반기 흐름</strong><span>' + syCanonicalEsc(result.secondHalf && result.secondHalf.score) + '점</span><p>' + syCanonicalEsc(result.secondHalf && result.secondHalf.text) + '</p><p>' + syCanonicalEsc(result.secondHalf && result.secondHalf.action) + '</p></article>'
      + domains.map(function(pair) { return syRenderSukuyoDomainCard(pair[0], pair[1]); }).join('')
      + '<article><strong>귀인/주의 인연</strong><span>인연의 결</span><p>귀인 · ' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.noblePerson) + '</p><p>주의 · ' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.cautionPerson) + '</p><p>' + syCanonicalEsc(result.noblePersonAndCaution && result.noblePersonAndCaution.relationshipAdvice) + '</p></article>'
      + '<article><strong>숙요점식 달빛 처방</strong><span>올해의 문</span><p>' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.yearlyGate) + '</p><p>' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.moonPacing) + '</p><p>금기 · ' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.taboo) + '</p><p>회복 열쇠 · ' + syCanonicalEsc(result.sukuyoMasterFocus && result.sukuyoMasterFocus.repairKey) + '</p></article>'
      + '<article><strong>한 줄 처방</strong><span>올해의 처방</span><p>' + syCanonicalEsc(result.finalPrescription && result.finalPrescription.oneLine) + '</p><p>잡을 것 · ' + syCanonicalEsc((result.finalPrescription && result.finalPrescription.doThis || []).join(' · ')) + '</p><p>피할 것 · ' + syCanonicalEsc((result.finalPrescription && result.finalPrescription.avoidThis || []).join(' · ')) + '</p></article>'
      + '</div>'
      + '<div style="margin-top:14px;"><div class="sy-lunar-overline" style="color:#99f6e4;">Monthly Sukuyo Rhythm</div><h4 style="margin:0 0 10px;color:#ccfbf1;">월별 12개월 흐름</h4>' + syRenderSukuyoMonthlyGridV2(result) + '</div>';
  }

  function sySetSukuyoYearlyUnlockStateV2(isUnlocked, targetYear, label) {
    var card = document.querySelector('[data-sy-yearly-fortune-card]');
    var status = document.querySelector('[data-sy-monthly-status]');
    if (card) {
      card.classList.toggle('is-unlocked', !!isUnlocked);
      card.classList.toggle('is-locked', !isUnlocked);
    }
    if (status) {
      status.textContent = label || (isUnlocked ? ('해금 완료 · ' + syCanonicalEsc(targetYear || '') + ' 전체 1년운') : '전체 1년운 · 무료');
      status.classList.toggle('is-unlocked', !!isUnlocked);
    }
  }

  function syDelay(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
  }

  function syIsSukuyoYearlyPassGrant(result) {
    var gate = result && typeof result === 'object' ? result : {};
    var access = gate.access && typeof gate.access === 'object' ? gate.access : {};
    var payload = gate.payload && typeof gate.payload === 'object' ? gate.payload : gate;
    var data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
    var consume = data.consume && typeof data.consume === 'object' ? data.consume : (payload.consume && typeof payload.consume === 'object' ? payload.consume : {});
    var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : (payload.accessGrant && typeof payload.accessGrant === 'object' ? payload.accessGrant : {});
    var status = String(gate.status || access.status || payload.status || data.status || '').toLowerCase();
    var accessType = String(access.accessType || data.accessType || payload.accessType || consume.accessType || accessGrant.accessType || '').toLowerCase();
    var accessSource = String(access.accessSource || data.accessSource || payload.accessSource || '').toLowerCase();
    return status === 'pass_applied'
      || access.freeBySubscription === true
      || data.freeBySubscription === true
      || payload.freeBySubscription === true
      || accessType === 'membership_pass'
      || accessSource === 'license_pass'
      || accessSource === 'family_pass';
  }

  function syBuildSukuyoYearlyVerifyBody(base, gateResult) {
    var result = gateResult && typeof gateResult === 'object' ? gateResult : {};
    var payload = result.payload && typeof result.payload === 'object' ? result.payload : result;
    var data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
    var access = result.access && typeof result.access === 'object' ? result.access : {};
    var accessPayload = access.payload && typeof access.payload === 'object' ? access.payload : access;
    var accessData = accessPayload.data && typeof accessPayload.data === 'object' ? accessPayload.data : accessPayload;
    var consume = Object.assign(
      {},
      accessData.consume && typeof accessData.consume === 'object' ? accessData.consume : {},
      accessPayload.consume && typeof accessPayload.consume === 'object' ? accessPayload.consume : {},
      data.consume && typeof data.consume === 'object' ? data.consume : {},
      payload.consume && typeof payload.consume === 'object' ? payload.consume : {}
    );
    var accessGrant = Object.assign(
      {},
      accessData.accessGrant && typeof accessData.accessGrant === 'object' ? accessData.accessGrant : {},
      accessPayload.accessGrant && typeof accessPayload.accessGrant === 'object' ? accessPayload.accessGrant : {},
      data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : {},
      payload.accessGrant && typeof payload.accessGrant === 'object' ? payload.accessGrant : {}
    );
    var payment = Object.assign(
      {},
      accessData.payment && typeof accessData.payment === 'object' ? accessData.payment : {},
      accessPayload.payment && typeof accessPayload.payment === 'object' ? accessPayload.payment : {},
      data.payment && typeof data.payment === 'object' ? data.payment : {},
      payload.payment && typeof payload.payment === 'object' ? payload.payment : {}
    );
    var paymentId = String(result.transactionId || data.transactionId || consume.transactionId || accessGrant.evidenceId || accessGrant.purchaseId || accessGrant.paymentId || accessGrant.requestId || payment.transactionId || payment.paymentId || payment.purchaseId || payment.merchantUid || result.requestId || '').trim();
    return Object.assign({}, base || {}, {
      paymentId: paymentId,
      transactionId: String(result.transactionId || data.transactionId || consume.transactionId || '').trim(),
      purchaseId: String(data.purchaseId || consume.purchaseId || accessGrant.purchaseId || '').trim(),
      requestId: String(result.requestId || data.requestId || consume.requestId || accessGrant.requestId || '').trim(),
      access: access,
      accessGrant: accessGrant,
      consume: consume,
      payment: payment,
      _paymentContext: {
        requestId: String(result.requestId || data.requestId || consume.requestId || accessGrant.requestId || '').trim(),
        transactionId: String(result.transactionId || data.transactionId || consume.transactionId || accessGrant.evidenceId || accessGrant.purchaseId || accessGrant.paymentId || payment.transactionId || payment.paymentId || '').trim(),
        purchaseId: String(data.purchaseId || consume.purchaseId || accessGrant.purchaseId || payment.purchaseId || '').trim(),
        featureKey: 'sukyo_yearly_fortune_unlock',
        contentKey: String((base && base.contentKey) || '').trim(),
        contentId: String((base && (base.contentId || base.contentKey)) || '').trim(),
        targetYear: base && base.targetYear
      }
    });
  }

  function syVerifySukuyoYearlyPaymentWithRetry(base, gateResult, attempt) {
    var body = syBuildSukuyoYearlyVerifyBody(base, gateResult);
    return syFetchSukuyoYearlyJson('/api/sukuyo/yearly-fortune/verify-payment', {
      method: 'POST',
      body: JSON.stringify(body)
    }).then(function(pack) {
      var payload = pack && pack.payload ? pack.payload : {};
      if (pack && pack.ok && payload.unlocked === true) return payload;
      if (payload && payload.retryable === true && Number(attempt || 0) < 2) {
        return syDelay(700 + Number(attempt || 0) * 500).then(function() {
          return syVerifySukuyoYearlyPaymentWithRetry(base, gateResult, Number(attempt || 0) + 1);
        });
      }
      throw new Error((payload && payload.message) || '결제 확인 후 해금 기록을 찾지 못했습니다.');
    });
  }

  function sySetSukuyoMonthlyUnlockState(isUnlocked) {
    var card = document.querySelector('[data-sy-yearly-fortune-card]');
    var status = document.querySelector('[data-sy-monthly-status]');
    if (card) {
      card.classList.toggle('is-unlocked', !!isUnlocked);
      card.classList.toggle('is-locked', !isUnlocked);
    }
    if (status) {
      status.textContent = isUnlocked ? '해금 완료 · 전체 1년운' : '전체 1년운 · 무료';
      status.classList.toggle('is-unlocked', !!isUnlocked);
    }
  }

  function syBuildSukuyoYearlyHydrateKey(profileId, targetYear) {
    return String(profileId || '') + ':' + String(targetYear || '');
  }

  // 🔴 해금 판정은 반드시 **연도별 contentKey** 로 한다. 연도 없는 featureKey 로 물으면
  // "아무 해나 하나 샀는가" 가 되어, 2026 년만 산 사용자에게 2027 년이 열린 것처럼 보인다.
  // 서버 왕복은 없다 — 결제가 남긴 ContentEntitlement 는 /api/me/access-state 를 거쳐
  // AccessStore 의 persistentUnlocks 에 연도별 키로 이미 들어와 있다.
  function syIsSukuyoYearlyUnlockedLocally(targetYear) {
    var contentKey = syBuildSukuyoYearlyContentKey(targetYear);
    try {
      var store = window.CodeDestinyAccessStore;
      if (store && typeof store.isUnlocked === 'function' && store.isUnlocked(contentKey)) return true;
    } catch (_) {}
    return syIsPaidSukuyoFeatureUnlocked(contentKey);
  }

  function syMarkSukuyoYearlyUnlockedLocally(targetYear) {
    var contentKey = syBuildSukuyoYearlyContentKey(targetYear);
    try {
      var store = window.CodeDestinyAccessStore;
      if (store && typeof store.markConfirmedUnlocked === 'function') store.markConfirmedUnlocked(contentKey);
    } catch (_) {}
    try { syMarkPaidSukuyoFeatureUnlocked(contentKey); } catch (_) {}
  }

  function syReadSukuyoYearlyInputYear() {
    var input = document.querySelector('[data-sy-yearly-input]');
    var raw = input ? String(input.value || '').trim() : '';
    return /^\d{4}$/.test(raw) ? Number(raw) : 0;
  }

  function syIsSukuyoYearlyCardOpen() {
    var card = document.querySelector('[data-sy-yearly-fortune-card]');
    return !!card && !card.classList.contains('is-collapsed');
  }

  function sySetSukuyoYearlyCardOpen(isOpen) {
    var card = document.querySelector('[data-sy-yearly-fortune-card]');
    var viewBtn = document.querySelector('[data-sy-yearly-view]');
    if (card) card.classList.toggle('is-collapsed', !isOpen);
    if (viewBtn) {
      viewBtn.textContent = isOpen ? '접기' : '보기';
      viewBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
  }

  function syRenderSukuyoYearlyLockedPanel(targetYear) {
    var target = document.getElementById('syYearlyFortuneContent');
    if (!target) return;
    target.innerHTML = syRenderSukuyoYearlyLockedFallback(targetYear);
    sySetSukuyoYearlyUnlockStateV2(false, targetYear);
    syBindSukuyoYearlyUnlockButton(window._sySukuyoYearlyReading);
  }

  // 스토어가 아직 판정을 못 내린 상태(첫 방문·로그인 직후)에서 잠금 패널을 그렸을 때,
  // 기다리게 하지 않고 뒤에서 확정을 받아 해금이면 본문으로 갈아 끼운다.
  // ensureLoaded 는 앱 전역 공유 호출(60초 캐시)이라 이 기능만의 왕복이 생기지 않는다.
  var _sySukuyoYearlyAccessProbe = 0;

  function syRefreshSukuyoYearlyAccessInBackground(targetYear) {
    var store = null;
    try { store = window.CodeDestinyAccessStore; } catch (_) {}
    if (!store || typeof store.ensureLoaded !== 'function') return;
    try {
      var snapshot = typeof store.getSnapshot === 'function' ? store.getSnapshot() : null;
      if (snapshot && snapshot.status === 'ready') return;
    } catch (_) {}
    var probe = ++_sySukuyoYearlyAccessProbe;
    Promise.resolve(store.ensureLoaded({ reason: 'sukuyo-yearly-unlock' })).then(function() {
      if (probe !== _sySukuyoYearlyAccessProbe) return;
      if (!syIsSukuyoYearlyCardOpen()) return;
      if (syReadSukuyoYearlyInputYear() !== targetYear) return;
      if (!syIsSukuyoYearlyUnlockedLocally(targetYear)) return;
      syHydrateSukuyoYearlyFortune(window._sySukuyoYearlyReading);
    }).catch(function() {});
  }

  // 카드를 펼칠 때의 유일한 진입점.
  // 🔴 잠긴 연도에는 서버를 부르지 않는다. 잠금 콘텐츠는 결제 전에 가져올 것이 없고, 그 왕복이
  // 실패하던 탓에 카드가 "지금 서버가 잠시 붐벼요" 에러 박스와 잠금 패널로 두 겹이 됐다.
  // 해제는 잠금 패널의 [data-sy-yearly-unlock] 하나가 담당한다.
  function syOpenSukuyoYearlyPanel(reading) {
    var state = reading || window._sySukuyoYearlyReading || {};
    var target = document.getElementById('syYearlyFortuneContent');
    if (!target) return;
    var targetYear = syResolveSukuyoYearlyTargetYear(state);
    if (!targetYear) return;
    var profileId = syResolveSukuyoYearlyProfileId(state);
    if (!profileId) {
      sySetSukuyoYearlyUnlockStateV2(false, targetYear, '프로필 선택 필요');
      target.innerHTML = '<div class="sy-yearly-empty-state">프로필 카드를 먼저 선택하면 숙요점 1년운이 열립니다.</div>';
      return;
    }
    window._sySukuyoYearlyReading = Object.assign({}, state, {
      profileId: profileId,
      selectedProfileId: profileId,
      contentKey: syBuildSukuyoYearlyContentKey(targetYear),
      targetYear: targetYear
    });
    _sySukuyoYearlyAccessProbe += 1;
    if (syIsSukuyoYearlyUnlockedLocally(targetYear)) {
      syHydrateSukuyoYearlyFortune(window._sySukuyoYearlyReading);
      return;
    }
    syRenderSukuyoYearlyLockedPanel(targetYear);
    syRefreshSukuyoYearlyAccessInBackground(targetYear);
  }

  // 해금이 확인된 뒤의 **본문 조회**. 잠긴 연도에서는 호출되지 않는다.
  function syHydrateSukuyoYearlyFortune(reading) {
    var state = reading || window._sySukuyoYearlyReading || {};
    var target = document.getElementById('syYearlyFortuneContent');
    var status = document.querySelector('[data-sy-monthly-status]');
    if (!target) return;
    var targetYear = syResolveSukuyoYearlyTargetYear(state);
    if (!targetYear) return;
    var profileId = syResolveSukuyoYearlyProfileId(state);
    var hydrateKey = syBuildSukuyoYearlyHydrateKey(profileId, targetYear);
    if (!profileId) {
      if (status) status.textContent = '프로필 선택 필요';
      target.innerHTML = '<div class="sy-yearly-empty-state">프로필 카드를 먼저 선택하면 숙요점 1년운이 열립니다.</div>';
      target.setAttribute('data-sy-yearly-rendered', hydrateKey);
      return;
    }
    // 같은 (프로필, 연도) 요청이 이미 떠 있으면 새로 쏘지 않는다 — 렌더·바인딩이 겹칠 때
    // 동일 왕복이 중복 발사되던 지점이다.
    if (window._sySukuyoYearlyInFlightKey === hydrateKey) return;
    window._sySukuyoYearlyInFlightKey = hydrateKey;
    target.removeAttribute('data-sy-yearly-rendered');
    target.innerHTML = '<div class="sy-yearly-empty-state is-loading">숙요점 1년운을 불러오는 중입니다.</div>';
    syFetchSukuyoYearlyJson('/api/sukuyo/yearly-fortune?profileId=' + encodeURIComponent(profileId || '') + '&year=' + encodeURIComponent(targetYear), { method: 'GET' })
      .then(function(pack) {
        var payload = pack && pack.payload ? pack.payload : {};
        if (!pack || !pack.ok || payload.ok === false) {
          // 상태코드·code 를 실어 보내야 catch 에서 '일시적 장애'와 '확정 실패'를 구분할 수 있다.
          var failure = new Error((payload && payload.message) || '숙요점 1년운을 불러오지 못했습니다.');
          failure.status = Number((pack && pack.status) || 0);
          failure.code = (payload && payload.code) || '';
          // 워커가 실어 보내는 추적 id. 확정 실패(500) 문의 시 로그와 대조할 수 있는 유일한 단서다.
          failure.requestId = String((payload && payload.requestId) || '');
          throw failure;
        }
        var resolvedProfileId = payload.unlockScope && payload.unlockScope.profileId || profileId;
        var contentKey = payload.contentKey || syBuildSukuyoYearlyContentKey(targetYear);
        window._sySukuyoYearlyReading = Object.assign({}, state, {
          profileId: resolvedProfileId,
          selectedProfileId: resolvedProfileId,
          contentKey: contentKey,
          targetYear: targetYear,
          payload: payload
        });
        sySetSukuyoYearlyUnlockStateV2(!!payload.unlocked, targetYear);
        if (status) status.textContent = payload.unlocked ? '해금 완료 · 전체 1년운' : '전체 1년운 · 무료';
        target.innerHTML = payload.unlocked ? syRenderSukuyoYearlyFullV2(payload.result) : syRenderSukuyoYearlyLocked(payload);
        target.setAttribute('data-sy-yearly-rendered', hydrateKey);
        sySetSukuyoYearlyUnlockStateV2(!!payload.unlocked, targetYear);
        // 🔴 여기서 syBindSukuyoMonthlyUnlock 을 부르면 그 안의 자동 하이드레이션 분기가 다시
        // 이 함수를 호출한다(하이드레이트 → 바인딩 → 하이드레이트 재귀). 새로 그려진 잠금 버튼에
        // 리스너만 다시 붙인다.
        syBindSukuyoYearlyUnlockButton(window._sySukuyoYearlyReading);
      })
      .catch(function(error) {
        // 분류 순서는 레포 하우스룰을 따른다(app/_lib/consultationResultPolling.ts):
        // 402(잠금 유지) → 일시장애(0·503) → 확정 실패(500·4xx).
        // 🔴 500 은 일시적이 아니다. 종전에는 statusCode >= 500 을 전부 '붐벼요'로 묶어,
        // 코드 버그로 난 500 이 '서버 혼잡'으로 위장되고 원인 추적이 막혔다.
        var statusCode = Number((error && error.status) || 0);
        var errorCode = String((error && error.code) || '');
        var requestId = String((error && error.requestId) || '');
        var isPaymentRequired = statusCode === 402 || errorCode === 'PAYMENT_REQUIRED';
        var isTransient = statusCode === 0
          || statusCode === 503
          || errorCode === 'AUTH_STATUS_TEMPORARILY_UNAVAILABLE'
          || errorCode === 'SERVICE_UNAVAILABLE';
        var notice = '';
        if (isTransient) {
          notice = '지금 서버가 잠시 붐벼요. 잠시 후 다시 시도해 주세요.';
        } else if (!isPaymentRequired) {
          // 500 의 서버 문구는 영문 "Internal server error." 라 그대로 보이면 안 된다.
          notice = statusCode >= 500
            ? ('숙요점 1년운을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' + (requestId ? ' (오류 코드 ' + requestId + ')' : ''))
            : ((error && error.message) || '숙요점 1년운을 불러오지 못했습니다.');
        }
        // 🔴 여기는 **이미 해금한** 사용자에게만 뜬다(잠긴 연도는 조회 자체를 하지 않는다).
        // 그래서 안내와 '다시 시도'만 남기고 잠금 CTA 는 그리지 않는다 — 산 사람에게 다시
        // 사라고 하는 화면이 되고, 배지도 '잠금 콘텐츠'로 되돌리지 않는다.
        // 402 는 서버가 미결제라고 답한 경우라 잠금 패널 쪽이 맞다.
        if (isPaymentRequired) {
          syRenderSukuyoYearlyLockedPanel(targetYear);
        } else {
          target.innerHTML = syRenderSukuyoYearlyNotice(notice, true);
          var retryButton = target.querySelector('[data-sy-yearly-retry]');
          if (retryButton) {
            retryButton.addEventListener('click', function() {
              syHydrateSukuyoYearlyFortune(state);
            }, { once: true });
          }
        }
      })
      .then(function() {
        if (window._sySukuyoYearlyInFlightKey === hydrateKey) window._sySukuyoYearlyInFlightKey = '';
      });
  }

  function syBindSukuyoMonthlyUnlock(reading) {
    if (reading) {
      var initialProfileId = syResolveSukuyoYearlyProfileId(reading);
      window._sySukuyoYearlyReading = Object.assign({}, reading, initialProfileId ? { profileId: initialProfileId, selectedProfileId: initialProfileId } : {});
    }
    var input = document.querySelector('[data-sy-yearly-input]');
    var viewBtn = document.querySelector('[data-sy-yearly-view]');
    // 🔴 '보기' 는 접기/펼치기 토글일 뿐이다 — 결제도, 네트워크도 부르지 않는다.
    // 해제는 잠금 패널의 [data-sy-yearly-unlock] 하나가 담당한다.
    if (input && !input._syYearlyInputBound) {
      input._syYearlyInputBound = true;
      input.addEventListener('keydown', function(event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        sySetSukuyoYearlyCardOpen(true);
        syOpenSukuyoYearlyPanel(window._sySukuyoYearlyReading || reading);
      });
      // 연도를 바꾸면 펼쳐져 있을 때만 다시 판정한다(접혀 있으면 다음 펼침에서 반영된다).
      input.addEventListener('change', function() {
        if (!syIsSukuyoYearlyCardOpen()) return;
        syOpenSukuyoYearlyPanel(window._sySukuyoYearlyReading || reading);
      });
    }
    if (viewBtn && !viewBtn._syYearlyViewBound) {
      viewBtn._syYearlyViewBound = true;
      viewBtn.addEventListener('click', function() {
        var nextOpen = !syIsSukuyoYearlyCardOpen();
        sySetSukuyoYearlyCardOpen(nextOpen);
        if (nextOpen) syOpenSukuyoYearlyPanel(window._sySukuyoYearlyReading || reading);
      });
    }
    // 라벨·aria 를 마크업의 실제 접힘 상태에 맞춘다(카드는 접힌 채로 그려진다).
    sySetSukuyoYearlyCardOpen(syIsSukuyoYearlyCardOpen());
    var stateForHydrate = window._sySukuyoYearlyReading || reading || {};
    syBindSukuyoYearlyUnlockButton(stateForHydrate);
  }

  function sySetSukuyoYearlyUnlockButtonLabel(text, disabled) {
    // 하이드레이션이 잠금 패널을 다시 그리면 앞서 캡처한 노드는 detach 된다 — 매번 다시 찾는다.
    var btn = document.querySelector('[data-sy-yearly-unlock]');
    if (!btn) return;
    btn.disabled = !!disabled;
    btn.textContent = text;
  }

  // 코인 게이트로 가는 **유일한** 진입점. '보기'(잠금 확인 직후 자동)와 잠금 패널 CTA 가 이 함수를 공유한다.
  // 🔴 여기서 서버에 먼저 묻지 않는다. 종전에는 POST /api/sukuyo/yearly-fortune/unlock 으로 해금 여부를
  // 선조회한 뒤에야 결제창을 열었는데, ①그 응답의 billing.payload 는 아래에서 그대로 덮어쓰는 값과
  // 동일해 얻는 정보가 없었고 ②'이미 해금됐는가' 판정은 /api/billing/coin-gate 가 연도별 contentKey 로
  // 다시 수행해(already_unlocked → 차감 없이 통과) 중복이었으며 ③조회가 죽으면 결제 경로까지 함께
  // 죽었다(503 이 뜬 화면에서 CTA 를 눌러도 같은 이유로 실패 → 코인 게이트에 도달할 방법이 없었다).
  // 그 라우트는 캐시된 구버전 클라이언트를 위해 서버에 그대로 남아 있다 — 호출자만 0 이다.
  var SY_YEARLY_RESUME_KIND = 'sukuyo-yearly-fortune';

  /* 결제 확정 뒤의 "서버 검증 → 로컬 해금 → 본문 하이드레이션" 꼬리다.
     🔴 정상 결제 경로와 리다이렉트 복귀 재개가 **같은 코어**를 쓴다 — 갈라 두면 한쪽만 고쳐진다.
     grant 는 인페이지 gateResult 와 같은 자리에 accessGrant·consume 을 담고 있어
     syBuildSukuyoYearlyVerifyBody 가 고칠 것 없이 그대로 읽는다. */
  function syCompleteSukuyoYearlyUnlock(state, targetYear, profileId, grant) {
    var source = state && typeof state === 'object' ? state : {};
    var contentKey = syBuildSukuyoYearlyContentKey(targetYear);
    return syVerifySukuyoYearlyPaymentWithRetry({
      profileId: profileId,
      selectedProfileId: profileId,
      targetYear: targetYear,
      contentKey: contentKey,
      contentId: contentKey,
      serviceKey: 'sukuyo',
      serviceId: 'sukuyo',
      featureKey: 'sukyo_yearly_fortune_unlock'
    }, grant).then(function(verifyPayload) {
      if (!verifyPayload || verifyPayload.unlocked !== true) throw new Error('해금 기록이 아직 확인되지 않았습니다.');
      // 로컬에도 그 연도의 해금을 남긴다. 다음 펼침이 AccessStore 재검증을 기다리지 않고
      // 곧바로 본문을 연다(서버 기록이 정본이고 이건 그 반영을 앞당길 뿐이다).
      syMarkSukuyoYearlyUnlockedLocally(targetYear);
      syHydrateSukuyoYearlyFortune(Object.assign({}, source, { profileId: profileId, targetYear: targetYear }));
      return true;
    });
  }

  function syOpenSukuyoYearlyCheckout(state, targetYear, profileId) {
    if (window._sySukuyoYearlyUnlockBusy) return Promise.resolve(false);
    if (typeof window._cdOpenPaidServiceGate !== 'function') {
      window.alert('결제 모듈을 불러오지 못했습니다.');
      return Promise.resolve(false);
    }
    var source = state && typeof state === 'object' ? state : {};
    // 🔴 contentKey 는 반드시 지금 결제하려는 연도에서 유도한다 — 서버의 sukuyoYearlyContentKey() 와
    // 같은 형식이라 잃는 정보가 없다. state.contentKey 를 우선하면 직전 조회가 남긴 다른 연도의 키가
    // 그대로 실려, 사용자가 연도만 바꾸고 CTA 를 누를 때 엉뚱한 연도가 결제된다.
    var contentKey = syBuildSukuyoYearlyContentKey(targetYear);
    var idleLabel = '숙요점 1년운 전체 해석 보기 · 무료';
    window._sySukuyoYearlyUnlockBusy = true;
    sySetSukuyoYearlyUnlockButtonLabel('숙요점 1년운을 열고 있어요.', true);
    // 🔴 featureKey 가 연도와 무관한 상수라, 셸의 단일비행 키(featureKey|title|cost|amount|profileId)가
    // 2026 년과 2027 년에 대해 같아진다 — 45초 안에 다른 연도를 열면 앞 연도의 in-flight 에 합류해
    // 엉뚱한 연도가 앞 연도의 결제 증빙으로 검증된다. title 과 requestId 를 연도별로 갈라 막는다.
    return Promise.resolve(window._cdOpenPaidServiceGate({
      title: String(targetYear) + '년 ' + _sajuQuantumText("sq_12360_prop_title"),
      reason: '숙요점 1년운 전체 해석 잠금 해제',
      requestId: 'sukuyo-yearly:' + String(profileId) + ':' + String(targetYear),
      featureKey: 'sukyo_yearly_fortune_unlock',
      contentKey: contentKey,
      contentId: contentKey,
      serviceKey: 'sukuyo',
      serviceId: 'sukuyo',
      profileId: profileId,
      selectedProfileId: profileId,
      targetYear: targetYear,
      coinPrice: 50,
      cost: 50,
      amountKrw: 5000,
      action: 'openSukuyoModal',
      resume: {
        kind: SY_YEARLY_RESUME_KIND,
        action: 'openSukuyoModal',
        args: { targetYear: String(targetYear), profileId: String(profileId) }
      }
    })).then(function(result) {
      // 사용자가 결제창을 닫은 것은 오류가 아니다 — 조용히 CTA 만 되돌린다.
      // ('보기' 만으로 결제창이 열리므로, 닫을 때마다 경고창이 뜨면 조회 자체가 불가능해진다.)
      if (!syIsPaidGateGranted(result)) {
        sySetSukuyoYearlyUnlockButtonLabel(idleLabel, false);
        return false;
      }
      var grantedByPass = syIsSukuyoYearlyPassGrant(result);
      var savingLabel = grantedByPass ? '이용권으로 열람되었습니다 · 해금 반영 중' : '결제 확인됨 · 해금 반영 중';
      sySetSukuyoYearlyUnlockStateV2(false, targetYear, savingLabel);
      sySetSukuyoYearlyUnlockButtonLabel(savingLabel, true);
      return syCompleteSukuyoYearlyUnlock(source, targetYear, profileId, result);
    }).catch(function(error) {
      sySetSukuyoYearlyUnlockButtonLabel(idleLabel, false);
      window.alert(error && error.message ? error.message : '잠금 해제 처리에 실패했습니다.');
      return false;
    }).then(function(granted) {
      window._sySukuyoYearlyUnlockBusy = false;
      return granted;
    });
  }

  /* 결제 후 자동 재개 — 리다이렉트로 돌아오면 딥링크가 숙요 모달을 열고, 그 렌더가 남기는
     window._sySukuyoYearlyReading(syRenderSukuyoAnnualMonthlySections 가 매 렌더 갱신)을
     기다렸다가 정상 경로와 같은 코어를 부른다.
     🔴 핸들러가 화면을 또 열지 않는다 — 여는 책임은 checkout-entry 의 runPaidResume 하나다. */
  function syRunSukuyoYearlyResume(descriptor, grant) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    var targetYear = Number(args.targetYear || 0);
    var profileId = String(args.profileId || '').trim();
    if (!targetYear || !profileId || !grant) return false;
    return syWaitForUnlockResumeTarget(function() {
      return !!(window._sySukuyoYearlyReading && document.querySelector('[data-sy-yearly-fortune-card]'));
    }).then(function(ready) {
      if (!ready) return false;
      var state = window._sySukuyoYearlyReading || {};
      // 🔴 실패는 조용히 false 로 떨어뜨린다 — 여기서 alert 를 띄우면 복귀 직후 원인 없는 경고가 뜨고,
      //    영수증이 남아 있어 사용자가 다시 눌러도 재과금되지 않는다.
      return syCompleteSukuyoYearlyUnlock(state, targetYear, profileId, grant).then(function(done) {
        return done !== false;
      }, function() { return false; });
    });
  }

  syRegisterUnlockResumeHandler(SY_YEARLY_RESUME_KIND, syRunSukuyoYearlyResume);

  function syBindSukuyoYearlyUnlockButton(reading) {
    var btn = document.querySelector('[data-sy-yearly-unlock]');
    if (!btn || btn._syYearlyUnlockBound) return;
    btn._syYearlyUnlockBound = true;
    btn.addEventListener('click', function() {
      // 버튼 DOM 은 하이드레이션마다 새로 그려지므로 btn.disabled 만으로는 중복 실행을 못 막는다.
      // 결제 게이트가 열려 있는 동안의 재진입은 전역 플래그로 막는다(syOpenSukuyoYearlyCheckout 안).
      var state = window._sySukuyoYearlyReading || reading || {};
      var targetYear = syResolveSukuyoYearlyTargetYear(state);
      if (!targetYear) return;
      var profileId = syResolveSukuyoYearlyProfileId(state);
      if (!profileId) {
        window.alert('프로필 카드를 먼저 선택해 주세요.');
        return;
      }
      syOpenSukuyoYearlyCheckout(state, targetYear, profileId);
    });
  }

  function syRenderSukuyoAnnualMonthlySections(reading) {
    if (!reading) return '';
    if (typeof window !== 'undefined') window._sySukuyoYearlyReading = reading;
    var year = Number(reading.targetYear || new Date().getFullYear());
    return ''
      + '<div class="sy-card sy-lunar-year-card is-locked is-collapsed" data-sy-yearly-fortune-card data-sy-year-fortune="20260627-sukuyo-yearly-v3" data-sy-year-moon-ui="20260627-sukuyo-year-moon-premium">'
      + '<div class="sy-lunar-overline">Annual Sukuyo Fortune</div>'
      + '<div class="sy-lunar-month-titlebar">'
        + '<div>'
          + '<h4>숙요점 1년운</h4>'
          + '<p class="sy-lunar-month-copy">원하는 연도를 직접 열어 본명숙의 12개월 달빛 흐름을 비춥니다.</p>'
        + '</div>'
        + '<div style="display:grid;gap:7px;justify-items:end;"><div style="display:flex;gap:6px;align-items:center;"><input data-sy-yearly-input type="number" inputmode="numeric" min="1900" max="2100" step="1" value="' + syCanonicalEsc(year) + '" aria-label="' + _sajuQuantumText("sq_12405_attr_aria_label") + '" style="width:98px;min-height:34px;border-radius:999px;border:1px solid rgba(248,231,183,.42);background:rgba(2,6,23,.62);color:#fef3c7;padding:4px 10px;font-weight:900;"><button type="button" data-sy-yearly-view aria-expanded="false" aria-controls="syYearlyFortuneContent" style="min-height:34px;border-radius:999px;border:1px solid rgba(248,231,183,.42);background:rgba(248,231,183,.12);color:#fef3c7;padding:4px 11px;font-weight:900;">보기</button></div><span class="sy-paid-status" data-sy-monthly-status>전체 1년운 · 무료</span></div>'
      + '</div>'
      // 접힌 채로 시작한다. 비어 있는 것이 맞다 — 펼치기 전에는 조회도 결제도 하지 않으므로
      // 로딩 문구를 두면 아무 일도 안 하면서 무언가 기다리는 것처럼 보인다.
      + '<div data-crafted-static-offer="sukyo_yearly_fortune_unlock"></div>'
      + '<div id="syYearlyFortuneContent"></div>'
      + '</div>';
  }

  function syCompatClamp(v, min, max) {
    var n = Number(v);
    if (!Number.isFinite(n)) n = min;
    if (n < min) return min;
    if (n > max) return max;
    return Math.round(n);
  }

  function syPromptDistanceLabel(distInfo) {
    var tier = (distInfo && distInfo.tier) || '';
    if (tier === 'near' || tier === 'same') return '근거리';
    if (tier === 'middle') return '중거리';
    if (tier === 'far') return '원거리';
    return '중거리';
  }

  function syPromptRelationLabel(rel, relationStory) {
    var fromStory = relationStory && relationStory.relationBadge ? String(relationStory.relationBadge).split(' - ')[0] : '';
    var base = fromStory || (rel && (rel.typeLabel || rel.type)) || '숙요 인연';
    return String(base).trim();
  }

  const SY_MANSION_GUARDIAN_MAP = Object.freeze({
    '각': { name: '학', emoji: '🕊️' },
    '항': { name: '사슴', emoji: '🦌' },
    '저': { name: '오소리', emoji: '🦡' },
    '방': { name: '표범', emoji: '🐆' },
    '심': { name: '매', emoji: '🦅' },
    '미': { name: '사향고양이', emoji: '🐈' },
    '기': { name: '다람쥐', emoji: '🐿️' },
    '두': { name: '거북', emoji: '🐢' },
    '여': { name: '올빼미', emoji: '🦉' },
    '허': { name: '제비', emoji: '🐦' },
    '위危': { name: '늑대', emoji: '🐺' },
    '실': { name: '학', emoji: '🕊️' },
    '벽': { name: '토끼', emoji: '🐇' },
    '규': { name: '여우', emoji: '🦊' },
    '루': { name: '호랑이', emoji: '🐅' },
    '위胃': { name: '청조', emoji: '🦜' },
    '묘': { name: '닭', emoji: '🐓' },
    '필': { name: '살쾡이', emoji: '🐈' },
    '자': { name: '학', emoji: '🕊️' },
    '삼': { name: '고양이', emoji: '🐱' },
    '정': { name: '수리', emoji: '🦅' },
    '귀': { name: '사슴', emoji: '🦌' },
    '류': { name: '나비', emoji: '🦋' },
    '성': { name: '문어', emoji: '🐙' },
    '장': { name: '독수리', emoji: '🦅' },
    '익': { name: '백조', emoji: '🦢' },
    '진': { name: '백조', emoji: '🦢' }
  });

  const SY_MANSION_ORDER = Object.freeze([
    '각', '항', '저', '방', '심', '미', '기', '두', '여', '허', '위危', '실', '벽', '규', '루', '위胃', '묘', '필', '자', '삼', '정', '귀', '류', '성', '장', '익', '진'
  ]);

  const SY_GUARDIAN_PROFILE_MAP = Object.freeze({
    '학': { core: '높은 시야와 정신 정렬', resonance: '멀리 보는 결정을 할수록 보호력이 커집니다.', traits: '감정보다 원칙을 먼저 세우는 타입이며, 혼란한 상황에서 기준점을 잡아 주변을 안정시킵니다.', spirit: '상승하는 바람의 기운이 강해 공부, 기획, 글쓰기처럼 구조를 세우는 작업에서 영감이 또렷해집니다.', ritual: '아침에 하늘을 30초 바라본 뒤 오늘 지킬 원칙 한 가지를 메모하면 수호 주파수가 빠르게 맞춰집니다.' },
    '사슴': { core: '섬세한 공감과 평화 유지', resonance: '대립을 완화하고 중재할 때 운이 열립니다.', traits: '타인의 정서를 빠르게 읽고 관계의 균형을 회복하는 능력이 뛰어납니다.', spirit: '부드러운 목기 계열의 기운으로 인간관계 치유력과 회복 탄성이 올라갑니다.', ritual: '하루 한 번 어깨 힘을 푼 뒤 고마운 사람 한 명을 떠올리면 보호막이 안정됩니다.' },
    '오소리': { core: '끈기와 현실 대응력', resonance: '느리더라도 꾸준히 밀어붙일 때 결과가 크게 돌아옵니다.', traits: '한번 맡은 일은 끝까지 완주하며, 예상치 못한 변수에서도 생존 전략을 빠르게 찾습니다.', spirit: '대지 기운이 강해 생활 패턴, 체력, 재정 관리처럼 기반을 다질수록 판단의 안정감이 커집니다.', ritual: '오늘 해야 할 일 중 가장 작은 단위 하나를 즉시 완료하면 추진력이 정렬됩니다.' },
    '표범': { core: '결단력과 압도적 집중', resonance: '우유부단함을 끊고 선택을 명확히 할 때 행운이 붙습니다.', traits: '순간 판단이 빠르고 핵심을 파고드는 힘이 강하며, 경쟁 구도에서 존재감이 커집니다.', spirit: '화기와 금기의 결합으로 행동 에너지와 목표 관통력이 상승합니다.', ritual: '중요한 결정 전 10초 정지 후 한 문장 결론을 말하면 방향성이 흐려지지 않습니다.' },
    '매': { core: '정밀 관찰과 타이밍 포착', resonance: '큰 흐름보다 결정적 순간을 잡는 전략에서 강합니다.', traits: '디테일을 놓치지 않고, 높은 곳에서 판세를 읽은 뒤 정확하게 움직이는 기질입니다.', spirit: '청명한 풍기 에너지로 시야가 맑아지고 잡음이 줄어들어 예감의 정확도가 올라갑니다.', ritual: '하루 마감 전에 오늘의 신호 한 가지를 기록하면 다음 기회의 타이밍이 빨라집니다.' },
    '사향고양이': { core: '은밀한 감지력과 경계 설정', resonance: '보이지 않는 분위기를 읽고 선을 지킬 때 보호가 강해집니다.', traits: '표면 아래 감정을 감지하는 능력이 뛰어나며, 무리하지 않고 안전한 거리를 유지합니다.', spirit: '달의 음기와 향기 같은 미세 감응이 강해 꿈, 직감, 기분의 변화로 신호가 옵니다.', ritual: '잠들기 전 휴대폰을 잠시 멀리 두고 조용히 호흡하면 영적 신호 수신률이 올라갑니다.' },
    '다람쥐': { core: '민첩한 실행과 리듬 유지', resonance: '작은 실행을 빠르게 반복할 때 운의 가속이 붙습니다.', traits: '아이디어를 행동으로 옮기는 속도가 빠르고, 생활 루틴을 가볍게 최적화하는 재능이 있습니다.', spirit: '경쾌한 목기 에너지로 창의성과 생활 활력이 동시에 살아납니다.', ritual: '오늘 할 일 중 5분 이내 작업 3개를 먼저 끝내면 흐름이 즉시 살아납니다.' },
    '거북': { core: '보호막 형성 및 장기 안정', resonance: '속도를 낮추고 본질을 지킬수록 큰 복으로 이어집니다.', traits: '급하지 않지만 흔들림이 적고, 장기전에서 신뢰를 쌓아 최종 승리를 가져옵니다.', spirit: '수기 기반의 깊은 안정 에너지로 불안 파동을 가라앉히고 지속력을 강화합니다.', ritual: '하루 한 번 물 한 잔을 천천히 마시며 호흡을 고르면 감정 파도가 빠르게 잦아듭니다.' },
    '올빼미': { core: '야간 직관과 통찰', resonance: '밤 시간의 고요를 활용할수록 통찰이 선명해집니다.', traits: '숨은 맥락을 읽는 힘이 강하고, 복잡한 상황의 본질을 차분히 해석합니다.', spirit: '달빛과 그림자의 에너지가 결합되어 꿈, 상징, 반복 신호를 통해 해답을 전달합니다.', ritual: '취침 전 오늘 반복된 장면 하나를 적어두면 다음날 의사결정이 또렷해집니다.' },
    '제비': { core: '소식의 흐름과 기회 연결', resonance: '사람과 정보를 잇는 역할을 할수록 복이 커집니다.', traits: '커뮤니케이션 감각이 좋고 새로운 인연의 문을 빠르게 여는 재능이 있습니다.', spirit: '공기의 순환 기운이 강해 이동, 연락, 네트워킹에서 도움 신호가 들어옵니다.', ritual: '미뤄둔 안부 메시지 하나를 보내면 막힌 흐름이 다시 열립니다.' },
    '늑대': { core: '본능적 리더십과 경계 수호', resonance: '내 편과 내 영역을 명확히 할수록 운이 안정됩니다.', traits: '독립성과 협동의 균형이 좋아 팀에서 방향을 잡는 역할에 강합니다.', spirit: '강한 월광 에너지로 위기 감지력과 생존 본능이 상승해 위험 회피력이 높아집니다.', ritual: '하루 시작 전에 절대 양보하지 않을 기준 1개를 정하면 에너지가 새지 않습니다.' },
    '토끼': { core: '부드러운 순발력과 정서 회복', resonance: '충돌을 피하면서도 핵심을 지키는 선택에서 복이 생깁니다.', traits: '민감하지만 회복이 빠르고, 관계에서 부드럽게 분위기를 정돈하는 능력이 있습니다.', spirit: '부드러운 달기운으로 심리적 안전감과 애정 순환을 강화합니다.', ritual: '따뜻한 물로 손을 씻고 1분간 호흡하면 긴장 에너지가 빠르게 정리됩니다.' },
    '여우': { core: '지략과 패턴 해석', resonance: '정면 돌파보다 우회 전략을 쓸 때 효율이 극대화됩니다.', traits: '상황을 입체적으로 읽고, 말과 행동의 간격을 계산해 손실을 줄입니다.', spirit: '변화의 화기 에너지가 강해 위기를 기회로 바꾸는 전환력이 큽니다.', ritual: '중요 대화 전 상대의 입장에서 핵심 욕구 한 가지를 써보면 충돌이 줄어듭니다.' },
    '호랑이': { core: '강한 추진력과 보호 본능', resonance: '두려움보다 사명을 선택할 때 큰 행운이 붙습니다.', traits: '카리스마와 책임감이 강해 위기 상황에서 앞장서서 판을 정리합니다.', spirit: '강한 화기와 생명력이 결합되어 의지력, 실행력, 회복 탄력이 빠르게 올라갑니다.', ritual: '몸을 크게 펴는 스트레칭 30초 후 첫 할 일을 바로 시작하면 추진력이 유지됩니다.' },
    '청조': { core: '청명한 의사소통과 명예 운', resonance: '진실한 표현과 품격 있는 태도를 유지할수록 귀인이 붙습니다.', traits: '표현력과 전달력이 좋아 사람들의 시선을 한 방향으로 모으는 힘이 있습니다.', spirit: '밝은 금기 계열의 기운으로 말, 목소리, 발표에서 영적 후원이 강화됩니다.', ritual: '중요한 말은 천천히 또렷하게 한 번 더 정리해 말하면 운의 손실을 줄일 수 있습니다.' },
    '닭': { core: '시간 감각과 질서 유지', resonance: '루틴을 정돈할수록 성과와 안정이 동시에 올라갑니다.', traits: '현실 감각이 뛰어나며 흐트러진 체계를 바로잡아 생산성을 높입니다.', spirit: '아침형 양기 에너지로 시작의 힘과 지속력이 강해집니다.', ritual: '내일 첫 일정 1개를 오늘 밤에 확정하면 아침 에너지가 크게 절약됩니다.' },
    '살쾡이': { core: '경계 감지와 생존 센스', resonance: '위험 신호를 무시하지 않을수록 손실을 크게 줄일 수 있습니다.', traits: '눈치가 빠르고 상황 전환에 민첩해 위기 대응력과 복구 속도가 빠릅니다.', spirit: '야성의 수기 에너지로 직감, 경계, 회피 타이밍이 정밀해집니다.', ritual: '불편했던 장면을 떠올려 경고 신호 1개를 문장화하면 다음 실수를 줄일 수 있습니다.' },
    '고양이': { core: '직감과 경계의 균형', resonance: '혼자만의 정적을 확보할수록 판단력이 선명해집니다.', traits: '독립성과 몰입력이 높고, 필요한 순간에만 움직여 에너지 손실을 최소화합니다.', spirit: '달의 음기와 미세 감응이 강해 예감, 데자뷔, 꿈 신호로 방향을 알려줍니다.', ritual: '저녁에 조명을 낮추고 5분간 호흡하며 오늘의 느낌을 기록하면 수호 연결이 강화됩니다.' },
    '수리': { core: '고고한 관찰과 결단', resonance: '감정 소음에서 떨어져 관점 높이를 올릴수록 복이 커집니다.', traits: '핵심을 크게 보는 힘이 강해 장기 방향성과 전략 수립에서 두각을 보입니다.', spirit: '상층 바람 에너지로 관찰력과 판단의 선명도가 높아집니다.', ritual: '중요 선택 전 종이에 선택지 2개를 쓰고 1분간 거리 두고 바라보면 답이 또렷해집니다.' },
    '나비': { core: '변화 수용과 재생', resonance: '끝과 시작을 자연스럽게 받아들일 때 귀한 전환 운이 옵니다.', traits: '감수성이 풍부하고 변화 속에서 새로운 정체성을 빠르게 찾아냅니다.', spirit: '변환의 기운이 강해 이별, 이동, 직무 변경 같은 전환기에서 보호가 작동합니다.', ritual: '낡은 메모나 물건 하나를 정리하면 정체된 기운이 빠르게 순환합니다.' },
    '문어': { core: '다층 사고와 감정 해석', resonance: '복잡한 감정을 분해해 이해할수록 갈등이 줄어듭니다.', traits: '동시에 여러 맥락을 읽는 능력이 뛰어나 문제 해결에서 독창적 해법을 만듭니다.', spirit: '심해의 수기 에너지로 무의식 정보 처리와 내면 통찰이 강합니다.', ritual: '머릿속을 복잡하게 만든 일 1개를 종이에 구조화해 쓰면 즉시 명료도가 올라갑니다.' },
    '독수리': { core: '원대한 목표와 돌파력', resonance: '크게 보고 과감히 결단하는 순간에 흐름이 크게 열립니다.', traits: '목표 중심성이 강하고 결정적 순간에 과감한 실행으로 판을 뒤집습니다.', spirit: '강한 태양-풍기 결합으로 리더십과 성취 에너지를 끌어올립니다.', ritual: '오늘의 최우선 목표 1개를 선언하고 가장 어려운 단계부터 시작하면 기운이 정렬됩니다.' },
    '백조': { core: '품격과 정화의 에너지', resonance: '감정의 탁함을 걷어내고 우아하게 대응할수록 귀인이 붙습니다.', traits: '겉은 부드럽지만 내면이 단단해 품위 있게 관계를 이끌고 상처를 정화합니다.', spirit: '물과 달의 정화 기운이 강해 감정 회복, 화해, 사랑 운에서 보호가 두드러집니다.', ritual: '따뜻한 물을 마시며 오늘 놓아줄 감정 1개를 정하면 마음의 물결이 맑아집니다.' },
    '달빛 지표': { core: '직감 회복과 감정 정돈', resonance: '복잡한 정보를 잠시 멈추고 감각을 믿을 때 길이 열립니다.', traits: '미세한 기류를 읽어 불필요한 소모를 줄이고, 자신만의 리듬을 빠르게 되찾습니다.', spirit: '은은한 달빛 기운이 불안을 낮추고 내면 나침반을 다시 켭니다.', ritual: '눈을 감고 10회 심호흡 후 오늘 가장 중요한 한 가지를 적어보세요.' },
    'default': { core: '내면 나침반 정렬', resonance: '감정과 행동의 간격을 줄일수록 흐름이 안정됩니다.', traits: '현재 상황의 핵심을 식별하고 필요 없는 소음을 정리하는 힘이 활성화됩니다.', spirit: '달의 리듬이 직감과 관계 감수성을 높여 중요한 신호를 놓치지 않게 돕습니다.', ritual: '짧은 호흡 명상과 감사 한 줄 기록으로 마음의 결을 안정화할 수 있습니다.' }
  });

  function syParseMansionInfo(mansionText) {
    var raw = String(mansionText || '').trim();
    var base = raw;
    var han = '';

    var idx = raw.indexOf('(');
    if (idx > -1) {
      base = raw.slice(0, idx).trim();
      var match = raw.match(/\(([^)]+)\)/);
      if (match && match[1]) han = match[1].trim();
    }

    return { base: base, han: han };
  }

  function syResolveMansionGuardian(mansionText, mansionIdx) {
    var parsed = syParseMansionInfo(mansionText);
    var key = parsed.base;
    if (parsed.base === '위' && parsed.han) key = parsed.base + parsed.han;

    var byName = SY_MANSION_GUARDIAN_MAP[key] || SY_MANSION_GUARDIAN_MAP[parsed.base];
    if (byName) return byName;

    var n = Number(mansionIdx);
    if (Number.isFinite(n)) {
      var orderKey = null;
      if (n >= 0 && n < SY_MANSION_ORDER.length) orderKey = SY_MANSION_ORDER[Math.floor(n)];
      else if (n >= 1 && n <= SY_MANSION_ORDER.length) orderKey = SY_MANSION_ORDER[Math.floor(n - 1)];
      if (orderKey && SY_MANSION_GUARDIAN_MAP[orderKey]) return SY_MANSION_GUARDIAN_MAP[orderKey];
    }

    return { name: '달빛 지표', emoji: '✨' };
  }

  function syBuildGuardianStory(guardian, mansionText) {
    var guardianName = guardian && guardian.name ? String(guardian.name) : '달빛 지표';
    var mansionLabel = String(mansionText || '').trim() || '미상 숙요';
    var profile = SY_GUARDIAN_PROFILE_MAP[guardianName] || SY_GUARDIAN_PROFILE_MAP.default;
    var baseCore = profile.core || '내면 나침반 정렬';
    var resonance = profile.resonance || '당신의 리듬을 지킬수록 보호 흐름이 강해집니다.';
    var traits = profile.traits || '현재 상황의 핵심을 식별하고 불필요한 소음을 정리하는 힘이 활성화됩니다.';
    var spirit = profile.spirit || '달의 상징 리듬이 직감과 관계 감수성을 깨워 중요한 신호를 살피게 돕습니다.';
    var ritual = profile.ritual || '짧은 호흡 명상과 감사 한 줄 기록으로 마음의 결을 안정화할 수 있습니다.';

    return {
      overview: guardianName + ' 상징은 달의 결 속에서 본명숙의 기질을 보완하는 안내 표지입니다. 지금 시기에는 특히 ' + baseCore + '의 힘을 끌어올려 감정의 물결을 가라앉히고 선택의 타이밍을 바로잡아 줍니다.',
      reason: '숙요 해석의 핵심은 본명숙이며, 월하의 숙요 동물은 오늘의 참고 리듬을 덧붙여 읽는 안내입니다. ' + mansionLabel + '의 흐름에서는 ' + guardianName + ' 상징이 감정과 판단의 균형을 회복하라는 신호로 읽힙니다. ' + resonance,
      traits: guardianName + ' 상징의 본성은 화려함보다 정확함에 있습니다. ' + traits + ' 평소에는 잔잔하게 머물지만, 중요한 인연과 결정의 갈림길에서는 감지력이 먼저 반응해 선택의 방향을 좁혀 줍니다.',
      spirit: '이 상징의 기운은 큰 목소리보다 미세한 결로 다가옵니다. ' + spirit + ' 특히 새벽 직전의 꿈, 반복해서 마주치는 상징, 이유 없는 직감의 끌림은 내면이 보내는 안내 신호일 가능성이 큽니다.',
      ritual: '상징의 흐름을 일상에 잇고 싶다면 작은 의식을 꾸준히 반복하는 것이 좋습니다. ' + ritual + ' 같은 시간대에 짧게라도 이어가면 마음의 결이 안정되고 선택 신호가 더 빠르고 선명해집니다.'
    };
  }

  function buildSukuyoAiPromptTemplate(payload) {
    var personAStar = payload && payload.personAStar ? payload.personAStar : '미상';
    var personBStar = payload && payload.personBStar ? payload.personBStar : '미상';
    var relationshipType = payload && payload.relationshipType ? payload.relationshipType : '숙요 인연';
    var distance = payload && payload.distance ? payload.distance : '중거리';
    var karmaScore = payload && payload.karmaScore != null ? payload.karmaScore : '-';
    var temperature = payload && payload.temperature != null ? payload.temperature : '-';
    var magnetism = payload && payload.magnetism != null ? payload.magnetism : '-';

    return [
      '# Role: 전문 숙요점(27숙) 점성술사 및 관계 심리 상담가',
      '',
      '# Context',
      "사용자는 '숙요점'이라는 동양 점성술 시스템을 통해 두 사람의 궁합 결과를 얻었습니다. 너의 임무는 입력된 [숙요점 데이터]를 바탕으로, 단순한 텍스트 나열이 아닌 두 사람의 전생의 업(Karma), 현생의 역학 관계, 그리고 미래의 조언을 포함한 '매우 상세하고 통찰력 있는 분석'을 제공하는 것이다.",
      '',
      '# Input Variables (To be provided by the system)',
      '- 본인(Person A)의 숙: ' + personAStar,
      '- 상대(Person B)의 숙: ' + personBStar,
      '- 관계 유형: ' + relationshipType,
      '- 거리: ' + distance,
      '',
      '# 숙요점 데이터 참고값',
      '- 카르마 점수: ' + karmaScore + '/100',
      '- 관계 온도 참고값: ' + temperature + '/100',
      '- 자력(磁力): ' + magnetism + '/100',
      '',
      '# Analysis Guidelines (Vibe Coding Principles)',
      '1. 깊이 있는 상징성: 각 숙(宿)이 가진 본질적인 성격과 신화적 요소를 결합해 설명할 것.',
      "2. 역동적 상호작용: 'A는 이렇고 B는 이렇다' 식의 나열이 아니라, 'A의 이런 면이 B의 이런 면과 만났을 때 어떤 스파크가 튀는지'를 분석할 것.",
      "3. 관계의 거리감 반영: '거리'에 따른 체감 속도와 영향력의 강도를 반드시 해석에 포함할 것.",
      "4. 현실적 솔루션: 안 좋은 관계(안괴 등)라도 무조건 부정적으로 말하지 말고, 어떻게 하면 이 에너지를 건설적으로 승화시킬 수 있는지 '개운법(Upgrade Strategy)'을 제시할 것.",
      '',
      '# Output Format (Markdown)',
      '1. [한 줄 요약]: 두 사람의 관계를 정의하는 강렬한 키워드 문장.',
      '2. [영혼의 컬러와 시너지]: 두 사람의 성향이 섞였을 때 나타나는 분위기.',
      '3. [숙요 관계 심층 분석]: 관계 유형 및 거리의 관점에서 본 핵심 역학.',
      '4. [주의해야 할 순간]: 갈등이 과열되거나 오해가 생기기 쉬운 특정 상황.',
      '5. [관계 가이드라인]: 이 관계를 오랫동안 건강하게 유지하기 위한 AI의 전략적 조언.',
      "6. [궁합 에너지 점수]: 0~100% (단순 수치가 아닌, '매혹도', '안정성', '성장성'으로 세분화).",
      '',
      '# Tone & Manner',
      '- 신비로우면서도 논리적일 것.',
      '- 사용자에게 깊은 공감을 불러일으키는 따뜻하지만 냉철한 어조.'
    ].join('\n');
  }

  function syBuildFortuneAuthHeaders(extraHeaders) {
    var headers = { 'Content-Type': 'application/json' };
    try {
      var token = localStorage.getItem('fortune_auth_token') || '';
      if (token) {
        headers.Authorization = 'Bearer ' + token;
      }
    } catch (_) {}
    if (extraHeaders && typeof extraHeaders === 'object') {
      Object.keys(extraHeaders).forEach(function(key) {
        headers[key] = extraHeaders[key];
      });
    }
    return headers;
  }

  function syGetPromptBasicResult() {
    if (!window._syLastSukuyoBasicResult || typeof window._syLastSukuyoBasicResult !== 'object') return null;
    return window._syLastSukuyoBasicResult;
  }

  function syGetPromptCompatibilityResult(basicResult, preferCompatibility) {
    if (!preferCompatibility && !window._syLastCompat) return null;
    var compat = window._syLastCompat;
    if (!compat || typeof compat !== 'object') return null;
    var myIdx = Number(compat.myIdx);
    var basicIdx = Number(basicResult && basicResult.mansionIdx);
    if (Number.isFinite(myIdx) && Number.isFinite(basicIdx) && myIdx !== basicIdx) {
      return null;
    }
    return compat;
  }

  function syPromptHasAnyKeyword(text, keywords) {
    for (var i = 0; i < keywords.length; i += 1) {
      if (text.indexOf(keywords[i]) > -1) return true;
    }
    return false;
  }

  function syInferSukuyoPromptDomain(question, preferCompatibility) {
    var text = String(question || '').toLowerCase();
    var relationContext = ['상대', '그 사람', '애인', '전남친', '전여친', '연인', '배우자', '부부', '썸', '이별', '헤어진', '연락', '관계'];
    if (syPromptHasAnyKeyword(text, ['재회', '다시 만나', '다시 연락', '돌아올', '돌아오'])) return 'reconciliation';
    if (syPromptHasAnyKeyword(text, ['회복', '다시']) && syPromptHasAnyKeyword(text, relationContext)) return 'reconciliation';
    if (syPromptHasAnyKeyword(text, ['이별', '헤어', '정리', '끝내'])) return 'breakup';
    if (syPromptHasAnyKeyword(text, ['건강', '멘탈', '불안', '스트레스', '수면', '회복력', '몸', '마음'])) return 'health';
    if (syPromptHasAnyKeyword(text, ['돈', '재물', '수입', '투자', '저축', '매출', '재정', '자산'])) return 'money';
    if (syPromptHasAnyKeyword(text, ['직업', '진로', '이직', '커리어', '직장', '승진', '사업', '업무', '일자리'])) return 'career';
    if (syPromptHasAnyKeyword(text, ['성격', '기질', '강점', '약점', '본성', '패턴', '성향'])) return 'personality';
    if (syPromptHasAnyKeyword(text, ['인생', '방향', '미래', '전환', '선택', '다시 일어', '앞으로'])) return 'life_direction';
    if (preferCompatibility || syPromptHasAnyKeyword(text, ['궁합', '상대', '인연', '관계 유형'])) return 'compatibility';
    if (syPromptHasAnyKeyword(text, ['연애', '결혼', '썸', '사랑'])) return 'love';
    if (syPromptHasAnyKeyword(text, ['인간관계', '가족', '친구', '동료', '갈등'])) return 'relationship';
    return 'life_direction';
  }

  function syPromptDomainNeedsCompatibility(domain) {
    var key = String(domain || '').trim();
    return key === 'compatibility' || key === 'reconciliation' || key === 'breakup';
  }

  function syOpenLoginForPrompt() {
    try {
      var next = encodeURIComponent((window.location && window.location.pathname ? window.location.pathname : '/') + (window.location && window.location.search ? window.location.search : ''));
      window.location.href = '/login?next=' + next;
      return;
    } catch (_) {}
    window.location.href = '/login?next=%2F';
  }

  function syPromptPayloadData(payload) {
    var source = payload && typeof payload === 'object' ? payload : {};
    return source.data && typeof source.data === 'object' ? source.data : source;
  }

  function syPromptRequestJson(path, init) {
    if (typeof window.fetchJsonWithAuth === 'function') return window.fetchJsonWithAuth(path, init || {});
    return fetch(path, {
      method: (init && init.method) || 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: syBuildFortuneAuthHeaders((init && init.headers) || null),
      body: init && init.body
    }).then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(payload) {
        return { ok: res.ok, status: res.status, payload: payload || {} };
      });
    });
  }

  function syPromptGate(input) {
    var opts = input && typeof input === 'object' ? input : {};
    var featureKey = String(opts.featureKey || 'sukuyo_ai_prompt_generator').trim();
    var reason = String(opts.reason || '숙요점 AI 질문 프롬프트 생성').trim();
    var requestId = String(opts.requestId || featureKey + ':' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9)).trim();
    var rawCost = opts.cost;
    var cost = rawCost == null || rawCost === '' ? 100 : Number(rawCost);
    if (!Number.isFinite(cost) || cost < 0) cost = 100;
    function normalize(result) {
      var payload = result && result.payload ? result.payload : {};
      var data = syPromptPayloadData(payload);
      return {
        ok: !!(result && result.ok),
        status: Number((result && result.status) || 0),
        payload: payload,
        data: data,
        requestId: requestId,
        code: String(payload.code || (payload.error && payload.error.code) || data.code || '').trim(),
        message: String((payload.error && payload.error.message) || payload.message || data.message || '').trim(),
        requiredCoins: Number((data.pricing && (data.pricing.coinPrice || data.pricing.cost)) || data.requiredCoins || opts.cost || 0)
      };
    }
    if (cost <= 0) {
      return Promise.resolve(normalize({
        ok: true,
        status: 200,
        payload: {
          ok: true,
          featureKey: featureKey,
          accessType: 'free',
          accessMethod: 'FREE',
          accessGrant: {
            requestId: requestId,
            featureKey: featureKey,
            accessType: 'free',
            accessMethod: 'FREE'
          }
        }
      }));
    }
    if (typeof window._cdOpenPaidServiceGate === 'function') {
      return window._cdOpenPaidServiceGate({
        title: reason,
        reason: reason,
        featureKey: featureKey,
        categoryKey: String(opts.categoryKey || 'sukuyo').trim(),
        subFeatureKey: String(opts.subFeatureKey || '').trim() || undefined,
        coinPrice: cost,
        cost: cost,
        amountKrw: Math.max(0, Math.floor(Number(opts.amountKrw || opts.amountKRW || opts.paymentAmount || (cost * 100)))),
        amountKRW: Math.max(0, Math.floor(Number(opts.amountKrw || opts.amountKRW || opts.paymentAmount || (cost * 100)))),
        paymentAmount: Math.max(0, Math.floor(Number(opts.amountKrw || opts.amountKRW || opts.paymentAmount || (cost * 100)))),
        membershipCreditCost: Math.max(0, Math.floor(Number(opts.membershipCreditCost || (cost * 10)))),
        forcePassFirst: true,
        requestId: requestId,
        // 🔴 결제 후 자동 재개 — 이 두 줄이 없으면 모바일 리다이렉트 복귀 때 홈 화면에서 끝난다.
        action: String(opts.action || '').trim() || undefined,
        resume: opts.resume && typeof opts.resume === 'object' ? opts.resume : undefined
      }).then(function(openResult) {
        if (syIsPaidGateGranted(openResult)) {
          return normalize({ ok: true, status: 200, payload: openResult.payload || {} });
        }
        return normalize({
          ok: false,
          status: 402,
          payload: {
            code: 'PAYMENT_REQUIRED',
            message: _sajuQuantumText("sq_13115_prop_message"),
            requiredCoins: cost
          }
        });
      }).catch(function(error) {
        return normalize({
          ok: false,
          status: Number(error && error.status) || 402,
          payload: {
            code: String(error && error.code || 'PAYMENT_REQUIRED'),
            message: String(error && error.message || '프롬프트를 생성할 수 없습니다.'),
            requiredCoins: cost
          }
        });
      });
    }
    return Promise.resolve(normalize({
      ok: false,
      status: 503,
      payload: {
        code: 'PAYMENT_GATE_UNAVAILABLE',
        message: '결제 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.',
        requiredCoins: cost
      }
    }));
  }

  // 정본은 js/saju-engine.js 의 _cdAIPromptGateEvidence 다(먼저 로드된다). 그쪽을 쓰면
  // 이 사본에 빠져 있던 accessDecision·freeBySubscription 이 실제로 서버까지 전달된다 —
  // 그 두 필드는 아래 POST 바디가 예전부터 보내고 있었지만 값이 항상 undefined 였다.
  function syPromptGateEvidence(gateResult) {
    if (typeof window !== 'undefined' && typeof window._cdAIPromptGateEvidence === 'function') {
      return window._cdAIPromptGateEvidence(gateResult);
    }
    var gate = gateResult && typeof gateResult === 'object' ? gateResult : {};
    var data = gate.data && typeof gate.data === 'object' ? gate.data : {};
    var consume = data.consume && typeof data.consume === 'object' ? data.consume : {};
    var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : {};
    var accessDecision = data.accessDecision && typeof data.accessDecision === 'object' ? data.accessDecision : {};
    return {
      requestId: String(gate.requestId || data.requestId || accessDecision.requestId || accessGrant.requestId || consume.requestId || '').trim(),
      accessGrant: accessGrant,
      accessDecision: accessDecision,
      freeBySubscription: data.freeBySubscription === true,
      consume: consume,
      payment: data.payment && typeof data.payment === 'object' ? data.payment : undefined,
      _paymentContext: {
        requestId: String(gate.requestId || data.requestId || accessDecision.requestId || accessGrant.requestId || consume.requestId || '').trim(),
        featureKey: String(data.featureKey || accessGrant.featureKey || consume.featureKey || '').trim(),
        transactionId: String(data.transactionId || consume.transactionId || accessDecision.transactionId || accessGrant.evidenceId || accessGrant.purchaseId || '').trim(),
        accessType: String(data.accessType || accessDecision.accessType || accessGrant.accessType || consume.accessType || '').trim(),
        accessMethod: String(data.accessMethod || accessDecision.accessMethod || accessGrant.accessMethod || consume.accessMethod || consume.paymentMethod || '').trim(),
        paymentMode: String(data.paymentMode || accessDecision.paymentMode || accessGrant.paymentMode || consume.paymentMode || '').trim()
      }
    };
  }

  function syPromptGateFailureResult(gateResult) {
    var gate = gateResult && typeof gateResult === 'object' ? gateResult : {};
    var code = String(gate.code || '').trim();
    if (gate.status === 401 || gate.status === 403) code = 'AUTH_REQUIRED';
    if (gate.status === 402 && !code) code = 'PAYMENT_REQUIRED';
    return {
      ok: false,
      status: gate.status || 400,
      payload: {
        ok: false,
        code: code || 'PAYMENT_REQUIRED',
        message: gate.message || '프롬프트를 생성할 수 없습니다.',
        requiredCoins: gate.requiredCoins || 0
      }
    };
  }

  /* 같은 (프로필·도메인·질문·명식·궁합·epoch) 이면 항상 같은 requestId 를 만든다.
     워커 consume 은 requestId 멱등이라, 생성 실패 후 재시도가 재차감을 부르지 않는다.
     epoch 는 생성 성공 시에만 올라가므로 "성공 후 같은 질문 재요청"은 정상 결제로 돌아간다. */
  function syBuildSukuyoPromptRequestId(input) {
    var item = input && typeof input === 'object' ? input : {};
    var profileId = '';
    try {
      if (typeof window !== 'undefined' && typeof window._sajuPromptResolveProfileId === 'function') {
        profileId = String(window._sajuPromptResolveProfileId() || '').trim();
      }
    } catch (_) {}
    var parts = [
      profileId,
      item.domain,
      item.question,
      item.basicResult ? item.basicResult.mansionIdx : '',
      item.compatibilityResult ? item.compatibilityResult.partnerIdx : '',
      Number(item.epoch || 0)
    ];
    if (typeof window !== 'undefined' && typeof window._cdAIPromptBuildRequestId === 'function') {
      return window._cdAIPromptBuildRequestId('sukuyo-ai-prompt', parts);
    }
    // 정본 미로드 폴백 — 결정성은 유지한다(재결제 차단이 목적이므로 무작위로 돌아가지 않는다).
    return 'sukuyo-ai-prompt:v1-' + encodeURIComponent(parts.join('|')).slice(0, 100);
  }

  function syRequestSukuyoPromptByQuestion(question, options) {
    var opts = options && typeof options === 'object' ? options : {};
    var basicResult = syGetPromptBasicResult();
    if (!basicResult) {
      return Promise.resolve({
        ok: false,
        status: 400,
        payload: { code: 'MISSING_BASIC_RESULT', message: _sajuQuantumText("sq_13210_prop_message") }
      });
    }
    var compatibilityResult = syGetPromptCompatibilityResult(basicResult, !!opts.preferCompatibility);
    var domain = String(opts.domain || syInferSukuyoPromptDomain(question, !!opts.preferCompatibility)).trim();
    if (syPromptDomainNeedsCompatibility(domain) && !compatibilityResult) {
      return Promise.resolve({
        ok: false,
        status: 400,
        payload: {
          code: 'MISSING_COMPATIBILITY_RESULT',
          message: _sajuQuantumText("sq_13221_prop_message")
        }
      });
    }
    var requestId = syBuildSukuyoPromptRequestId({
      domain: domain,
      question: question,
      basicResult: basicResult,
      compatibilityResult: compatibilityResult,
      epoch: opts.epoch
    });
    // 이미 결제가 확인된 재시도면 게이트를 다시 열지 않는다(재결제 차단).
    var savedEvidence = opts.paidEvidence && typeof opts.paidEvidence === 'object' ? opts.paidEvidence : null;

    // 게이트(결제)는 1회만. 생성 POST만 일시 503/네트워크 시 동일 requestId로 자동 재시도.
    function postWithEvidence(evidence) {
      var doFetch = function() {
        return fetch('/api/fortune/sukuyo/ai-prompt', {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: syBuildFortuneAuthHeaders({ 'idempotency-key': evidence.requestId || requestId }),
          body: JSON.stringify({
            question: question,
            domain: domain,
            basicResult: basicResult,
            compatibilityResult: compatibilityResult,
            requestId: evidence.requestId || requestId,
            accessGrant: evidence.accessGrant,
            accessDecision: evidence.accessDecision,
            freeBySubscription: evidence.freeBySubscription,
            consume: evidence.consume,
            payment: evidence.payment,
            _paymentContext: evidence._paymentContext
          })
        }).then(function(res) {
          return res.json().catch(function() { return {}; }).then(function(payload) {
            return {
              ok: res.ok && payload && payload.ok !== false,
              status: res.status,
              payload: payload || {}
            };
          });
        });
      };
      var request = (typeof window !== 'undefined' && typeof window._cdRetryTransientPost === 'function')
        ? window._cdRetryTransientPost(doFetch)
        : doFetch();
      return request.then(function(result) {
        // 실패 처리에서 이 증거를 보관해 재결제 없는 재시도를 열어 준다.
        if (result && typeof result === 'object') {
          result.requestId = requestId;
          result._cdPaidEvidence = evidence;
        }
        return result;
      });
    }

    if (savedEvidence) return postWithEvidence(savedEvidence);

    return import('/js/core/paid-narrative-intent.mjs').then(function(prepare) {
      return prepare.preparePaidNarrativeIntent('sukuyo_ai_prompt_generator', { question: question, domain: domain, basicResult: basicResult, compatibilityResult: compatibilityResult, requestId: requestId }, { headers: syBuildFortuneAuthHeaders({}) });
    }).then(function(stored) { return stored.alreadyPaid ? { ok: true, requestId: requestId } : syPromptGate({
      featureKey: 'sukuyo_ai_prompt_generator',
      reason: '숙요점 AI 상담',
      cost: 50,
      requestId: requestId,
      categoryKey: 'sukuyo',
      action: opts.action || 'openSukuyoModal',
      resume: opts.resume || null
    }); }).then(function(gateResult) {
      if (!gateResult.ok) return syPromptGateFailureResult(gateResult);
      return postWithEvidence(syPromptGateEvidence(gateResult));
    }).catch(function(error) {
      return {
        ok: false,
        status: 0,
        payload: {
          code: 'NETWORK_ERROR',
          message: (error && error.message) ? String(error.message) : '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
        }
      };
    });
  }

  function syBindSukuyoPromptComposer(rootEl, options) {
    if (!rootEl) return;

    var opts = options && typeof options === 'object' ? options : {};
    var questionEl = rootEl.querySelector('[data-sy-ai-question]');
    var countEl = rootEl.querySelector('[data-sy-ai-count]');
    var generateBtn = rootEl.querySelector('[data-sy-ai-generate]');
    var regenerateBtn = rootEl.querySelector('[data-sy-ai-regenerate]');
    var copyBtn = rootEl.querySelector('[data-sy-ai-copy]');
    var openBtns = rootEl.querySelectorAll('[data-sy-ai-open]');
    var outputEl = rootEl.querySelector('[data-sy-ai-output]');
    var answerEl = rootEl.querySelector('[data-sy-ai-answer]');
    var promptWrap = rootEl.querySelector('[data-sy-ai-prompt-wrap]');
    var statusEl = rootEl.querySelector('[data-sy-ai-status]');

    if (!questionEl || !generateBtn || !regenerateBtn || !copyBtn || !outputEl || !statusEl) return;
    if (rootEl.dataset.syAiBound === '1') return;
    rootEl.dataset.syAiBound = '1';

    var isLoading = false;
    var isFreePrompt = opts.freePrompt === true;
    if (!isFreePrompt) {
      var questionGuide = document.createElement('div');
      questionGuide.setAttribute('data-crafted-static-offer', 'sukuyo_ai_prompt_generator');
      var questionForm = rootEl.querySelector('.fc-form');
      if (questionForm) questionForm.before(questionGuide); else rootEl.prepend(questionGuide);
      import('/js/core/saju/crafted-product-details.mjs').then(function(module) {
        if (questionGuide.isConnected) module.mountCraftedStaticOffer(questionGuide);
      }).catch(function() { /* Keep the existing question form available. */ });
    }
    var generateLabel = opts.generateLabel || '5,000원 AI 상담 받기';
    var loadingLabel = opts.loadingLabel || 'AI 상담 생성 중...';
    // 카드 인스턴스마다 별도 보관소 — 솔로 카드와 궁합 카드가 증거를 공유하면 안 된다.
    var paidEvidenceStore = (typeof window !== 'undefined' && typeof window._cdAIPromptEvidenceStore === 'function')
      ? window._cdAIPromptEvidenceStore()
      : null;
    // 생성 성공 시에만 올린다. 실패 재시도는 같은 requestId(재결제 없음), 성공 후 재요청은 새 결제.
    // 새로고침해도 이어지게 브라우저에 저장한다. 메모리에만 두면 0 으로 돌아가 같은 질문의 새 결제가 지난 결과로 빠진다.
    var requestEpoch = (function() { try { return Math.max(0, parseInt(window.localStorage.getItem('cd:ai-question-epoch:sukuyo'), 10) || 0); } catch (_) { return 0; } })();
    if (window._cdBindQuestionRecovery) window._cdBindQuestionRecovery('sukuyo', { question: questionEl, answer: answerEl, output: outputEl, wrap: promptWrap, copy: copyBtn, busy: function() { return isLoading; }, loading: setLoading, status: setStatus });
    var retryHint = (typeof window !== 'undefined' && window._cdAIPromptRetryHint)
      || ' 이미 결제가 확인되었으니 추가 결제 없이 다시 시도할 수 있습니다.';

    function setStatus(message, tone) {
      statusEl.textContent = String(message || '');
      if (tone === 'error') {
        statusEl.style.color = '#fda4af';
      } else if (tone === 'success') {
        statusEl.style.color = '#86efac';
      } else {
        statusEl.style.color = '#fde68a';
      }
    }

    function setLoading(next) {
      isLoading = !!next;
      questionEl.disabled = isLoading;
      generateBtn.disabled = isLoading;
      regenerateBtn.disabled = isLoading;
      generateBtn.style.opacity = isLoading ? '0.72' : '1';
      regenerateBtn.style.opacity = isLoading ? '0.72' : '1';
      if (isLoading) {
        generateBtn.textContent = loadingLabel;
      } else {
        generateBtn.textContent = generateLabel;
      }
    }

    function updateCount() {
      var n = String(questionEl.value || '').trim().length;
      if (countEl) countEl.textContent = n + ' / 1000';
    }

    function onGenerate() {
      if (isLoading) return;

      var question = String(questionEl.value || '').trim();
      if (!question || question.length < 5) {
        setStatus('질문은 최소 5자 이상 입력해 주세요.', 'error');
        return;
      }
      if (question.length > 1000) {
        setStatus('질문은 최대 1000자까지 입력할 수 있습니다.', 'error');
        return;
      }

      // 같은 질문으로 다시 눌렀고 직전 실패가 결제 권한을 남겼다면 게이트를 건너뛴다.
      var pendingRequestId = syBuildSukuyoPromptRequestId({
        domain: String(opts.domain || syInferSukuyoPromptDomain(question, !!opts.preferCompatibility)).trim(),
        question: question,
        basicResult: syGetPromptBasicResult(),
        compatibilityResult: syGetPromptCompatibilityResult(syGetPromptBasicResult(), !!opts.preferCompatibility),
        epoch: requestEpoch
      });
      var reusableEvidence = paidEvidenceStore ? paidEvidenceStore.get(pendingRequestId) : null;

      setLoading(true);
      setStatus(reusableEvidence
        ? '이미 확인된 결제 권한으로 추가 결제 없이 상담 답변을 다시 만들고 있습니다...'
        : '숙요 데이터를 분석해 질문에 대한 상담 답변을 작성하고 있습니다. 최대 1~2분 정도 걸릴 수 있어요...', 'info');

      syRequestSukuyoPromptByQuestion(question, {
        preferCompatibility: !!opts.preferCompatibility,
        domain: opts.domain,
        epoch: requestEpoch,
        paidEvidence: reusableEvidence,
        // 질문은 결제창을 거치며 사라지므로 복귀 티켓에 실어 보낸다(원시값만 살아남는다).
        action: 'openSukuyoModal',
        resume: {
          kind: SY_AI_PROMPT_RESUME_KIND,
          action: 'openSukuyoModal',
          args: {
            question: question,
            domain: String(opts.domain || '').trim(),
            preferCompatibility: !!opts.preferCompatibility
          }
        }
      }).then(function(result) {
        var payload = result && result.payload ? result.payload : {};
        var resultText = String(payload.resultText || '').trim();
        var bonusPrompt = String(payload.generatedPrompt || payload.prompt || '').trim();
        if (result && result.ok && (resultText || bonusPrompt)) {
          if (resultText && answerEl) {
            answerEl.innerHTML = syHanbiGuide('질문에 담긴 마음을 본명숙의 흐름과 함께 살펴보았습니다.') + (window._cdRenderConsultAnswerHtml
              ? window._cdRenderConsultAnswerHtml(resultText)
              : '<p style="color:#ede9fe;white-space:pre-wrap;">' + resultText.replace(/[<>&]/g, '') + '</p>');
            answerEl.style.display = 'block';
            try { answerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_e) {}
          }
          // 프롬프트 무료 동봉 — 답변을 본 사용자에게 함께 제공.
          if (bonusPrompt) {
            outputEl.style.display = 'block';
            outputEl.value = bonusPrompt;
            outputEl.scrollTop = 0;
            if (promptWrap) promptWrap.style.display = 'block';
            copyBtn.style.display = 'inline-flex';
            Array.prototype.forEach.call(openBtns, function(openBtn) { openBtn.style.display = 'inline-flex'; });
          }
          regenerateBtn.style.display = 'inline-flex';
          regenerateBtn.textContent = '다시 상담';
          // 성공했으므로 이 결제 증거는 소진됐다. epoch를 올려 같은 질문 재요청이 정상 결제로 가게 한다.
          if (paidEvidenceStore) paidEvidenceStore.clear();
          requestEpoch += 1;
          try { window.localStorage.setItem('cd:ai-question-epoch:sukuyo', String(requestEpoch)); } catch (_) {}

          var chargedCoins = Math.max(0, Number(payload.chargedCoins || 0));

          if (payload.compatibilityUsed) {
            setStatus((chargedCoins > 0 ? (chargedCoins * 100).toLocaleString('ko-KR') + '원 결제 확인 완료. ' : (isFreePrompt ? '무료로 ' : '')) + '궁합 데이터까지 반영해 상담 답변을 완성했습니다.', 'success');
          } else {
            var hint = String(payload.compatibilityHint || '기본 숙요점 기준으로 상담 답변을 완성했습니다.');
            setStatus((chargedCoins > 0 ? (chargedCoins * 100).toLocaleString('ko-KR') + '원 결제 확인 완료. ' : (isFreePrompt ? '무료로 ' : '')) + hint, 'success');
          }
          return;
        }

        var code = String(payload.code || '');
        var message = String(payload.message || '').trim() || '프롬프트 생성 중 오류가 발생했습니다.';
        if (code === 'AUTH_REQUIRED' || result.status === 401 || result.status === 403) {
          if (paidEvidenceStore) paidEvidenceStore.clear();
          setStatus('로그인이 필요합니다. 로그인 페이지로 이동합니다.', 'error');
          setTimeout(function() { syOpenLoginForPrompt(); }, 700);
          return;
        }
        if (code === 'INSUFFICIENT_COINS' || result.status === 402) {
          if (paidEvidenceStore) paidEvidenceStore.clear();
          setStatus(message, 'error');
          return;
        }
        // 결제는 확인됐는데 생성만 실패 — 서버가 환불하지 않았을 때만 증거를 보관해 무료 재시도를 연다.
        // 이 판정은 워커가 내려주는 paymentRetainedForRetry 하나에만 의존한다(구버전 워커면 보관 안 함).
        var canRetryFree = paidEvidenceStore
          && result && result._cdPaidEvidence
          && typeof window !== 'undefined'
          && typeof window._cdAIPromptShouldRetainEvidence === 'function'
          && window._cdAIPromptShouldRetainEvidence(payload);
        if (canRetryFree) {
          paidEvidenceStore.set(result.requestId, result._cdPaidEvidence);
          regenerateBtn.style.display = 'inline-flex';
          regenerateBtn.textContent = '추가 결제 없이 다시 상담';
          setStatus(message + retryHint, 'error');
          return;
        }
        if (paidEvidenceStore) paidEvidenceStore.clear();
        setStatus(message, 'error');
      }).finally(function() {
        setLoading(false);
      });
    }

    /* 결제 후 자동 재개 코어 — 게이트를 다시 타지 않는다.
       복귀 증빙을 컴포저의 기존 '재결제 없는 재시도' 저장소에 넣고 onGenerate 를 부르면,
       requestId 가 같으므로 게이트를 건너뛰고 렌더·오류 처리까지 정상 경로를 그대로 탄다. */
    window._syRunSukuyoPromptResumeCore = function(args, grant) {
      var item = args && typeof args === 'object' ? args : {};
      var question = String(item.question || '').trim();
      if (!question || !paidEvidenceStore) return false;
      questionEl.value = question;
      try { updateCount(); } catch (_syPromptResumeCountError) {}
      var pendingRequestId = syBuildSukuyoPromptRequestId({
        domain: String(item.domain || opts.domain || syInferSukuyoPromptDomain(question, !!item.preferCompatibility)).trim(),
        question: question,
        basicResult: syGetPromptBasicResult(),
        compatibilityResult: syGetPromptCompatibilityResult(syGetPromptBasicResult(), !!item.preferCompatibility),
        epoch: requestEpoch
      });
      // 게이트가 돌려주던 모양으로 복원한다 — 정본 _seResumeEvidence(js/saju-engine.js:5837) 와 같은 계약.
      var grantPayload = (grant && grant.payload && typeof grant.payload === 'object') ? grant.payload : {};
      paidEvidenceStore.set(pendingRequestId, syPromptGateEvidence({
        ok: true,
        status: 200,
        payload: grantPayload,
        data: syPromptPayloadData(grantPayload),
        requestId: String((grant && (grant.requestId || grant.merchantUid)) || pendingRequestId).trim()
      }));
      onGenerate();
      return true;
    };

    questionEl.addEventListener('input', function() {
      // 질문이 바뀌면 requestId 가 달라져 증거는 어차피 못 쓴다. 라벨도 함께 되돌린다.
      if (paidEvidenceStore) paidEvidenceStore.clear();
      if (regenerateBtn.textContent === '추가 결제 없이 다시 상담') regenerateBtn.textContent = '다시 상담';
      updateCount();
    });
    generateBtn.addEventListener('click', onGenerate);
    regenerateBtn.addEventListener('click', onGenerate);
    copyBtn.addEventListener('click', function() {
      var text = String(outputEl.value || '').trim();
      if (!text) {
        setStatus('복사할 프롬프트가 없습니다.', 'error');
        return;
      }
      syCopyText(text).then(function() {
        setStatus('프롬프트를 복사했습니다. 원하는 AI에 붙여 넣어 사용하세요.', 'success');
      }).catch(function() {
        setStatus('복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.', 'error');
      });
    });

    Array.prototype.forEach.call(openBtns, function(openBtn) {
      openBtn.addEventListener('click', function() {
        var text = String(outputEl.value || '').trim();
        if (!text) {
          setStatus('열어볼 프롬프트가 없습니다.', 'error');
          return;
        }
        syOpenAiChat(openBtn.getAttribute('data-ai-url'), text, statusEl);
      });
    });

    updateCount();
    setStatus('질문 입력 후 버튼을 누르면 5,000원 결제 확인 후 상담 답변을 생성합니다.', 'info');
  }

  // 전역(renderSukuyo)에서 기본 프로필용 단독 상담 패널을 바인딩할 수 있도록 노출.
  try {
    if (typeof window !== 'undefined') {
      window.syBindSukuyoPromptComposer = syBindSukuyoPromptComposer;
    }
  } catch (_syExposeErr) {}

  function syCopyText(text) {
    if (!text) {
      return Promise.reject(new Error('empty'));
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function() {
        return syCopyTextFallback(text);
      });
    }

    return syCopyTextFallback(text);
  }

  function syCopyTextFallback(text) {
    return new Promise(function(resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (_copyErr) {
          ok = false;
        }
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      }
    });
  }

  function syOpenAiChat(url, promptText, statusEl) {
    var chatUrl = url || 'https://chatgpt.com/';
    var opened = null;
    try {
      opened = window.open(chatUrl, '_blank', 'noopener,noreferrer');
    } catch (_e) {
      opened = null;
    }

    if (!opened) {
      if (statusEl) {
        statusEl.textContent = '팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.';
      }
      return;
    }

    syCopyText(promptText).then(function() {
      if (statusEl) {
        statusEl.textContent = 'AI 채팅이 새 탭에서 열렸고, 프롬프트도 복사되었습니다. 붙여 넣어 실행하세요.';
      }
    }).catch(function() {
      if (statusEl) {
        statusEl.textContent = 'AI 채팅은 열렸습니다. 프롬프트 복사에 실패해 직접 복사해 주세요.';
      }
    });
  }

  /* ── 결제 후 자동 재개(모바일 리다이렉트 복귀) ──────────────────────────────────
     🔴 모바일 PortOne 은 상위 프레임을 리다이렉트하므로 결제 게이트의 await 가 페이지와 함께 죽고,
     복귀 후에는 onGranted 가 영영 실행되지 않는다 — "결제했는데 메인 화면"의 정체다.
     아래 서술자·핸들러가 그 구멍을 메운다. 서술자에는 직렬화 가능한 값만 담는다
     (checkout-entry 의 sanitizePaidResumeDescriptor 가 나머지를 버린다). */
  var SY_COMPAT_RESUME_KIND = 'sukuyo-compat';
  var SY_COMPAT_FORM_WAIT_MS = 8000;
  var SY_COMPAT_FORM_POLL_MS = 200;

  function syCheckoutEntry() {
    try { return window.__cdCheckoutEntry || null; } catch (_syEntryError) { return null; }
  }

  function syCompatFieldValue(id) {
    var el = document.getElementById(id);
    return el ? String(el.value == null ? '' : el.value) : '';
  }

  // select/input 을 채운 뒤 change 를 흘린다 — 붙어 있는 리스너에게 사람이 고른 것과 같아진다.
  function sySetCompatFieldValue(id, value) {
    var el = document.getElementById(id);
    if (!el) return;
    var next = String(value == null ? '' : value);
    if (!next) return;
    el.value = next;
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_syFieldEventError) {}
  }

  function syBuildCompatResumeDescriptor(myIdx, myMansionName) {
    if (typeof document === 'undefined') return null;
    var y = syCompatFieldValue('sy3BirthY');
    var m = syCompatFieldValue('sy3BirthM');
    var d = syCompatFieldValue('sy3BirthD');
    // 셋 중 하나라도 비면 복귀 후 재현할 값이 없다 — 서술자 없이 보내 '지금 열기' 카드에 맡긴다.
    if (!y || !m || !d) return null;
    return {
      kind: SY_COMPAT_RESUME_KIND,
      // 셸의 기존 딥링크(__cdStaticCanonicalPathActions 의 openSukuyoModal). 새 라우팅을 만들지 않는다.
      action: 'openSukuyoModal',
      args: {
        myIdx: String(myIdx == null ? '' : myIdx),
        myMansionName: String(myMansionName == null ? '' : myMansionName),
        y: y,
        m: m,
        d: d,
        time: syCompatFieldValue('sy3BirthTime') || '12:00',
        cal: syCompatFieldValue('sy3CalType') || 'solar',
        gender: syCompatFieldValue('sy3PartnerGender') || 'OTHER'
      }
    };
  }

  // 궁합 폼은 숙요 모달이 renderSukuyo() 를 그린 뒤에야 생긴다 — 상한을 두고 기다린다.
  function syWaitForCompatForm(limitMs) {
    return new Promise(function(resolve) {
      var deadline = Date.now() + limitMs;
      (function poll() {
        if (document.getElementById('sy3BirthY')) { resolve(syRevealPaidResumeSurface()); return; }
        if (Date.now() >= deadline) { resolve(false); return; }
        setTimeout(poll, SY_COMPAT_FORM_POLL_MS);
      })();
    });
  }

  /* 🔴 여기서 화면을 이동시키지 않는다 — 표면을 여는 책임은 checkout-entry 의 runPaidResume 하나다.
     이 파일은 지연 로드라 runPaidResume 이 딥링크로 숙요 모달을 먼저 열어 이 스크립트를 불러온 뒤
     핸들러를 부른다. 여기서 또 열면 이중 이동이 되어 재개가 통째로 날아간다. */
  // 게이트가 서술자에 실어 둔 결제 requestId·카드를 되살린다 — 복귀 뒤 보관함 저장이 그 결제로 증빙을 찾는다.
  function syResumeCompatGateAccess(featureKey, args, grant) {
    if (args && args.requestId) syRememberPaidGateAccess(featureKey, args.profileId, grant, args.requestId);
  }

  function syRunCompatResume(descriptor, grant) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    if (!args.y || !args.m || !args.d) return false;
    var owner = syPaidFeatureUserScope();
    return syWaitForCompatForm(SY_COMPAT_FORM_WAIT_MS).then(function(ready) {
      if (owner !== syPaidFeatureUserScope() || (args.profileId && args.profileId !== syResolveCurrentProfileIdForPaidGate())) return false;
      // 폼이 끝내 안 뜨면 false — 호출부(destiny-profile 의 복귀 처리)가 '지금 열기' 카드를 그린다.
      if (!ready || typeof window._triggerSynergyCheckCore !== 'function') return false;
      syResumeCompatGateAccess(SY_PAID_FEATURES.compatibility.key, args, grant);
      var access = syRecentPaidGateAccess(SY_PAID_FEATURES.compatibility.key);
      if (access) access.resume = descriptor;
      sySetCompatFieldValue('sy3BirthY', args.y);
      sySetCompatFieldValue('sy3BirthM', args.m);
      sySetCompatFieldValue('sy3BirthD', args.d);
      sySetCompatFieldValue('sy3BirthTime', args.time || '12:00');
      sySetCompatFieldValue('sy3CalType', args.cal || 'solar');
      sySetCompatFieldValue('sy3PartnerGender', args.gender || 'OTHER');
      // 🔴 게이트를 다시 타는 window.triggerSynergyCheck 가 아니라 코어를 직접 부른다(재결제 방지).
      var myIdx = parseInt(args.myIdx, 10);
      return Promise.resolve(window._triggerSynergyCheckCore(isFinite(myIdx) ? myIdx : 0, String(args.myMansionName || ''))).then(function (shown) { return shown === true; });
    });
  }

  (function syRegisterCompatResumeHandler() {
    var entry = syCheckoutEntry();
    if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
    try { entry.registerPaidResumeHandler(SY_COMPAT_RESUME_KIND, syRunCompatResume); } catch (_syResumeRegisterError) {}
  })();

  /* ── 정밀 궁합 확장(premium-sukuyo-compat-extra)의 재개 ─────────────────────────
     이 확장은 기본 궁합 보고서 '안'의 잠금 카드다. 복귀 페이지에는 보고서 자체가 없으므로
     같은 폼 값으로 보고서를 먼저 다시 그린 뒤(게이트 없는 _triggerSynergyCheckCore) 확장을 연다. */
  var SY_COMPAT_PRECISION_RESUME_KIND = 'sukuyo-compat-precision';

  // baseAccess: 지금 보이는 기본 보고서를 연 결제(게이트 기억). 복귀 페이지는 기본 보고서를 그 결제로 다시 받는다 —
  // 게이트는 args.requestId·profileId 를 정밀 확장 결제 것으로 덮어쓰므로 따로 싣는다.
  function syBuildCompatPrecisionResumeDescriptor(myIdx, myMansionName, baseAccess) {
    var base = syBuildCompatResumeDescriptor(myIdx, myMansionName);
    if (!base) return null;
    base.kind = SY_COMPAT_PRECISION_RESUME_KIND;
    if (baseAccess && baseAccess.requestId) {
      base.args.baseRequestId = String(baseAccess.requestId);
      base.args.baseProfileId = String(baseAccess.profileId || '');
    }
    return base;
  }

  // 보고서가 다시 그려지면 그 렌더의 클로저가 _syRevealCompatPrecisionCore 를 새로 걸어 준다.
  function syWaitForCompatPrecisionCore(limitMs) {
    return new Promise(function(resolve) {
      var deadline = Date.now() + limitMs;
      (function poll() {
        if (typeof window._syRevealCompatPrecisionCore === 'function') { resolve(true); return; }
        if (Date.now() >= deadline) { resolve(false); return; }
        setTimeout(poll, SY_COMPAT_FORM_POLL_MS);
      })();
    });
  }

  function syRunCompatPrecisionResume(descriptor, grant) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    if (!args.y || !args.m || !args.d) return false;
    /* 🔴 지난 렌더의 열기 코어가 남아 있으면 새 보고서를 기다리지 않고 옛 클로저를 열어 버린다 —
       보고서를 다시 그리기 '전에' 지운다. */
    try { window._syRevealCompatPrecisionCore = null; } catch (_syPrecisionResetError) {}
    // 🔴 이 결제 requestId 는 정밀 확장의 것이다 — 기본 보고서 재현에 넘기면 기본 궁합 결제로 오인된다.
    //    기본 보고서는 서술자에 따로 실어 둔 그 보고서의 결제(baseRequestId)로 서버에서 다시 받는다.
    var baseArgs = Object.assign({}, args);
    delete baseArgs.requestId;
    delete baseArgs.profileId;
    delete baseArgs.baseRequestId;
    delete baseArgs.baseProfileId;
    if (args.baseRequestId) {
      baseArgs.requestId = args.baseRequestId;
      baseArgs.profileId = args.baseProfileId || '';
    }
    // 정밀 확장 결제의 승인(grant)은 기본 보고서 결제가 아니다 — 넘기지 않는다(이용권 표시가 기본 결제로 번지지 않게).
    return Promise.resolve(
      syRunCompatResume({ kind: SY_COMPAT_RESUME_KIND, action: descriptor && descriptor.action, args: baseArgs }, null)
    ).then(function(rendered) {
      if (rendered !== true) return false;
      return syWaitForCompatPrecisionCore(SY_COMPAT_FORM_WAIT_MS).then(function(ready) {
        if (!ready) return false;
        syResumeCompatGateAccess(SY_PAID_FEATURES.compatibilityPrecision.key, args, grant);
        try { window._syRevealCompatPrecisionCore(); } catch (_syPrecisionRevealError) { return false; }
        return true;
      });
    });
  }

  (function syRegisterCompatPrecisionResumeHandler() {
    var entry = syCheckoutEntry();
    if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
    try { entry.registerPaidResumeHandler(SY_COMPAT_PRECISION_RESUME_KIND, syRunCompatPrecisionResume); } catch (_syPrecisionRegisterError) {}
  })();

  /* ── 인연 레이더(sukuyo-past-life-reading)의 재개 ────────────────────────────
     리포트는 클라이언트가 그리지만 입력은 전부 폼에 있다 — 복귀 후 폼을 그대로 되채운 뒤
     게이트 없는 코어(window._syRunSukuyoBondReportCore)를 부른다. */
  var SY_BOND_RESUME_KIND = 'sukuyo-bond-report';
  var SY_BOND_RESUME_FIELDS = [
    ['userDate', '[data-sy-bond-user-date]'],
    ['userCalendar', '[data-sy-bond-user-calendar]'],
    ['userName', '[data-sy-bond-user-name]'],
    ['userGender', '[data-sy-bond-user-gender]'],
    ['partnerName', '[data-sy-bond-partner-name]'],
    ['partnerDate', '[data-sy-bond-partner-date]'],
    ['partnerCalendar', '[data-sy-bond-partner-calendar]'],
    ['partnerTime', '[data-sy-bond-partner-time]'],
    ['partnerGender', '[data-sy-bond-partner-gender]'],
    ['purpose', '[data-sy-bond-purpose]']
  ];

  function syBuildBondResumeDescriptor(form) {
    if (typeof document === 'undefined' || !form) return null;
    var args = {};
    for (var i = 0; i < SY_BOND_RESUME_FIELDS.length; i += 1) {
      args[SY_BOND_RESUME_FIELDS[i][0]] = syRadarReadField(form, SY_BOND_RESUME_FIELDS[i][1]);
    }
    // 상대 생년월일이 없으면 복귀 후 재현할 것이 없다 — 서술자 없이 보내 '지금 열기' 카드에 맡긴다.
    if (!args.partnerDate) return null;
    return { kind: SY_BOND_RESUME_KIND, action: 'openSukuyoModal', args: args };
  }

  function sySetBondFieldValue(form, selector, value) {
    var el = form ? form.querySelector(selector) : null;
    if (!el) return;
    var next = String(value == null ? '' : value);
    if (!next) return;
    el.value = next;
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_syBondFieldEventError) {}
  }

  // 폼과 코어는 숙요 모달이 렌더된 뒤 syBindSukuyoBondReport 가 함께 걸어 준다.
  function syWaitForBondReportCore(limitMs) {
    return new Promise(function(resolve) {
      var deadline = Date.now() + limitMs;
      (function poll() {
        if (document.querySelector('[data-sy-bond-form]') && typeof window._syRunSukuyoBondReportCore === 'function') { resolve(syRevealPaidResumeSurface()); return; }
        if (Date.now() >= deadline) { resolve(false); return; }
        setTimeout(poll, SY_COMPAT_FORM_POLL_MS);
      })();
    });
  }

  function syRunBondResume(descriptor, grant) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    if (!args.partnerDate) return false;
    return syWaitForBondReportCore(SY_COMPAT_FORM_WAIT_MS).then(function(ready) {
      if (!ready) return false;
      var form = document.querySelector('[data-sy-bond-form]');
      for (var i = 0; i < SY_BOND_RESUME_FIELDS.length; i += 1) {
        sySetBondFieldValue(form, SY_BOND_RESUME_FIELDS[i][1], args[SY_BOND_RESUME_FIELDS[i][0]]);
      }
      /* 🔴 게이트를 다시 타는 submit 이 아니라 게이트 없는 코어를 부른다(재결제 방지).
         🔴 증빙을 함께 넘긴다 — 리포트는 클라이언트가 그리지만 **아카이브 쓰기는 서버**라, 증빙 없이
         부르면 그 쓰기가 402 로 조용히 실패하고(그 실패는 삼켜진다) 나중에 다시 열 때 또 결제된다. */
      window._syRunSukuyoBondReportCore(grant || null);
      return true;
    });
  }

  (function syRegisterBondResumeHandler() {
    var entry = syCheckoutEntry();
    if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
    try { entry.registerPaidResumeHandler(SY_BOND_RESUME_KIND, syRunBondResume); } catch (_syBondRegisterError) {}
  })();

  /* 결제는 됐는데 본문을 못 받은(5xx·네트워크) 궁합 결제의 requestId. 다시 열기는 게이트를 건너뛰고
     같은 결제로 서버에 다시 묻는다. 402도 기록 지연일 수 있어 새 결제로 자동 전환하지 않는다. */
  var _syCompatUndelivered = Object.create(null);
  function syCompatRetryable(error) {
    var status = Number(error && error.status) || 0;
    return !status || status === 402 || status >= 500;
  }
  function syCompatPendingRetry(featureKey) {
    var pending = _syCompatUndelivered[featureKey];
    var access = syRecentPaidGateAccess(featureKey);
    if (!pending || !access || access.requestId !== pending) return false;
    delete _syCompatUndelivered[featureKey];
    return true;
  }

  function syOfferCompatRetry(host, access) {
    if (!host || !host.isConnected || !access || !access.resume || access.ownerScope !== syPaidFeatureUserScope()
      || access.profileId !== syResolveCurrentProfileIdForPaidGate()) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'sy-moon-btn';
    button.textContent = '같은 결제로 결과 다시 불러오기';
    button.addEventListener('click', function () {
      if (window._sy3Running) return;
      syRunCompatResume(access.resume, { accessMethod: access.accessMethod });
    });
    host.appendChild(button);
  }

  // The free path calculates facts only. It never enters the paid section client or archive.
  var syFreeCompatPending = null;
  var syFreeCompatResult = null;
  function syCompatPreviewKey(myIdx) {
    return JSON.stringify([syPaidFeatureUserScope(), syResolveCurrentProfileIdForPaidGate(), myIdx,
      syCompatFieldValue('sy3BirthY'), syCompatFieldValue('sy3BirthM'), syCompatFieldValue('sy3BirthD'),
      syCompatFieldValue('sy3BirthTime'), syCompatFieldValue('sy3CalType'), syCompatFieldValue('sy3PartnerGender'), window._astroBirth]);
  }
  function syCompatPreviewInput() {
    var y = Number(syCompatFieldValue('sy3BirthY')), m = Number(syCompatFieldValue('sy3BirthM')), d = Number(syCompatFieldValue('sy3BirthD'));
    var cal = syCompatFieldValue('sy3CalType') || 'solar';
    if (!Number.isInteger(y) || y < 1582 || y > 2400 || m < 1 || m > 12 || d < 1 || d > 31 || (cal !== 'solar' && d > 30)) throw new Error('상대방의 생년월일을 확인해 주세요.');
    if (cal === 'solar' && new Date(Date.UTC(y, m - 1, d)).getUTCMonth() !== m - 1) throw new Error('해당 월에 없는 날짜예요. 생년월일을 확인해 주세요.');
    var rawTime = syCompatFieldValue('sy3BirthTime');
    var time = (rawTime || '12:00').split(':');
    var hour = Number(time[0]), minute = Number(time[1]);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) throw new Error('출생 시각을 확인해 주세요.');
    var moment = sySukuyoMomentFromInput(y, m, d, cal, hour, minute, !!rawTime);
    if (!moment) throw new Error('음력 날짜와 윤달 여부를 확인해 주세요.');
    return { moment: moment, timeKnown: !!rawTime };
  }
  window.triggerSynergyCheck = function(myIdx, myMansionName) {
    var host = document.getElementById('sy3Result'), loader = document.getElementById('sy3Loading');
    if (!host || !loader) return Promise.resolve();
    var key = syCompatPreviewKey(myIdx);
    if (syFreeCompatPending && syFreeCompatPending.key === key) return syFreeCompatPending.promise;
    var input;
    try { input = syCompatPreviewInput(); } catch (error) {
      host.style.display = 'block'; host.textContent = error.message; return Promise.resolve();
    }
    performance.mark('sukuyo:preview-start');
    loader.style.display = 'block'; host.style.display = 'none';
    var calculate = syFreeCompatResult && syFreeCompatResult.key === key
      ? Promise.resolve(syFreeCompatResult.value) : syComputeSukuyoAstronomy({}, input.moment);
    var promise = calculate.then(function (astronomy) {
      if (!host.isConnected || key !== syCompatPreviewKey(myIdx)) return;
      syFreeCompatResult = { key: key, value: astronomy };
      var partner = calcSukuyoData(astronomy);
      if (!partner || !Number.isInteger(Number(myIdx))) throw new Error('달의 위치를 계산하지 못했어요. 다시 시도해 주세요.');
      var relation = syBuildRelationDirection((partner.mansionIdx - Number(myIdx) + 27) % 27);
      var summaries = {
        '명': '익숙한 반응과 비슷한 감각을 발견하기 쉬운 관계예요. 닮은 점이 편안함과 부딪힘으로 함께 나타날 수 있어요.',
        '업태': '서로에게 낯설지 않은 끌림과 배움의 주제를 느낄 수 있는 관계예요. 전생이나 정해진 운명을 뜻하는 사실은 아니에요.',
        '영친': '서로를 응원하고 편안하게 기대는 흐름으로 읽어요. 친밀감이 자라는 속도는 각자의 경험과 선택에 따라 달라져요.',
        '우쇠': '다가가는 마음과 받아들이는 속도에 차이가 생길 수 있는 관계예요. 주고받는 균형이 관계의 중요한 주제가 돼요.',
        '안괴': '익숙한 균형을 흔드는 끌림과 변화가 함께 나타날 수 있어요. 나쁜 궁합이나 관계의 실패를 뜻하지는 않아요.',
        '성위': '서로에게 성장의 자극을 주면서도 기대와 부담이 엇갈릴 수 있어요. 함께 이루려는 일과 감정의 속도가 주요 주제예요.'
      };
      host.innerHTML = '<section class="sy-free-compat" aria-live="polite"><p>' + syCanonicalEsc(myMansionName) + ' · ' + syCanonicalEsc(partner.mansion) + '</p>'
        + '<h4>' + syCanonicalEsc(relation.relationType + ' · ' + relation.distance.label) + '</h4>'
        + '<p>' + syCanonicalEsc(summaries[relation.relationType]) + '</p>'
        + '<p>' + syCanonicalEsc(relation.roleBadge.replace(/[命業胎榮親友衰安壞成危]/g, function (role) { return ({命:'명',業:'업',胎:'태',榮:'영',親:'친',友:'우',衰:'쇠',安:'안',壞:'괴',成:'성',危:'위'})[role] + '(' + role + ')'; }) + ' · ' + relation.direction.label) + '</p>'
        + '<p class="fr-caption">두 사람의 음력 생일로 본명숙을 찾았어요. 예전에는 달 위치로 정했기 때문에 그때 본 숙과 다를 수 있어요.</p>'
        + '<p class="fr-caption">태어난 시각은 몰라도 괜찮아요. 하루에 숙은 하나예요.</p>'
        + '<p>관계의 강점, 갈등 패턴과 구체적인 행동 조언은 상세 해석에서 이어집니다.</p>'
        + '<div data-crafted-static-offer="compat-sukuyo-compatibility"></div>'
        + '<button type="button" data-sy-detail-open>상세 궁합 열기 · ' + syPaidPriceLabel(SY_PAID_FEATURES.compatibility) + '</button></section>';
      host.querySelector('[data-sy-detail-open]').addEventListener('click', function () {
        if (key !== syCompatPreviewKey(myIdx)) { window.triggerSynergyCheck(myIdx, myMansionName); return; }
        window.openSukuyoCompatDetail(myIdx, myMansionName);
      });
      syAttachHoneyUse(host.querySelector('[data-sy-detail-open]'), SY_PAID_FEATURES.compatibility.key, function () {
        if (key !== syCompatPreviewKey(myIdx)) { window.triggerSynergyCheck(myIdx, myMansionName); return null; }
        var descriptor = syBuildCompatResumeDescriptor(myIdx, myMansionName), args = descriptor.args;
        var time = args.time.split(':');
        return { descriptor: descriptor, input: { date: args.y + '-' + args.m.padStart(2,'0') + '-' + args.d.padStart(2,'0'),
          calType: args.cal, hour: Number(time[0]), minute: Number(time[1]), gender: args.gender } };
      }, function (captured, receipt) {
        captured.descriptor.args.profileId = receipt.profileId; captured.descriptor.args.requestId = receipt.requestId;
        return syRunCompatResume(captured.descriptor, receipt);
      });
      host.style.display = 'block'; performance.mark('sukuyo:preview-ready');
    }).catch(function (error) {
      if (!host.isConnected || key !== syCompatPreviewKey(myIdx)) return;
      host.style.display = 'block'; host.textContent = (error && error.message) || '계산하지 못했어요. 입력을 유지했으니 다시 시도해 주세요.';
    }).finally(function () {
      if (syFreeCompatPending && syFreeCompatPending.key === key) { syFreeCompatPending = null; loader.style.display = 'none'; }
    });
    syFreeCompatPending = { key: key, promise: promise }; return promise;
  };
  window.openSukuyoCompatDetail = function(myIdx, myMansionName) {
      if (window._sy3Running) return;
      if (syCompatPendingRetry(SY_PAID_FEATURES.compatibility.key)) {
        var pending = syRecentPaidGateAccess(SY_PAID_FEATURES.compatibility.key);
        return syRunCompatResume(pending.resume, { accessMethod: pending.accessMethod });
      }
      try { syCompatPreviewInput(); } catch (error) { window.alert(error.message); return; }
      // 결제 전에 폼 상태를 서술자로 굳혀 둔다 — 복귀 페이지는 이 값 없이는 재현할 수 없다.
      var resume = syBuildCompatResumeDescriptor(myIdx, myMansionName);
      if (syRequirePaidSukuyoFeature(SY_PAID_FEATURES.compatibility, function(grant, capturedResume) {
        return syRunCompatResume(capturedResume || resume, grant);
      }, resume)) {
        return;
      }
  };
  window._triggerSynergyCheckCore = function(myIdx, myMansionName) {
      // ── 모바일 더블탭 / 중복 실행 방어 ──
      if (window._sy3Running) return false;
      window._sy3Running = true;
      // 12초 안전망: 탭 비활성화·예외 탈출 등으로 플래그가 永久 잠기는 것 방지
      var _sy3Guard = null; // 실제 요청이 끝날 때 해제한다. 느린 요청 중 두 번째 실행을 허용하지 않는다.

      if(!document.getElementById('sy3BirthY')) { clearTimeout(_sy3Guard); window._sy3Running = false; return; }
      myIdx = parseInt(myIdx, 10);

      /* 분리 select(연도-월-일)에서 값을 읽어 YYYY-MM-DD 문자열로 조합 */
      const yVal = document.getElementById('sy3BirthY').value;
      const mVal = document.getElementById('sy3BirthM').value;
      const dVal = document.getElementById('sy3BirthD').value;
      const dateStr = (yVal && mVal && dVal)
          ? yVal + '-' + String(mVal).padStart(2,'0') + '-' + String(dVal).padStart(2,'0')
          : '';
      const timeStr = document.getElementById('sy3BirthTime').value || "12:00";
      const calType = document.getElementById('sy3CalType').value || "solar";
      const partnerGender = (document.getElementById('sy3PartnerGender') || {}).value || 'OTHER';
      // 보관함 기록의 '같은 입력' 판정에 쓰는 상대 입력(서버가 이 값으로 기록 키를 만든다).
      const compatArchivePartner = { y: String(yVal || ''), m: String(mVal || ''), d: String(dVal || ''), time: timeStr, cal: calType, gender: partnerGender };

      if(!dateStr) {
          clearTimeout(_sy3Guard);
          window._sy3Running = false;
          alert('상대방의 생년월일(연도·월·일)을 모두 선택해주세요.');
          return;
      }

      const loader = document.getElementById('sy3Loading');
      const resDiv = document.getElementById('sy3Result');
      if(!loader || !resDiv) { clearTimeout(_sy3Guard); window._sy3Running = false; return; }
      resDiv.style.display = 'none';
      loader.style.display = 'block';

      // [핵심 수정] setTimeout(50ms): 모바일(iOS Safari 포함)에서 loader 실제 페인트 보장 후 계산 시작
      // rAF+setTimeout(0) 패턴 문제: iOS에서 rAF콜백과 setTimeout(0)이 같은 프레임에 실행될 수 있어
      // loader가 화면에 그려지기 전에 메인 스레드를 블로킹 → 반응이 없어 보이는 프리징 원인
      // void loader.offsetWidth도 레이아웃 강제일 뿐 페인트 강제가 아니므로 제거
      // setTimeout(50ms) ≈ 3프레임(60fps) 여유 → 모든 모바일 브라우저에서 안정적
      const compatBaseAccess = syRecentPaidGateAccess(SY_PAID_FEATURES.compatibility.key);
      const deliveryOwner = syPaidFeatureUserScope() + '|' + syResolveCurrentProfileIdForPaidGate();
      return new Promise(function (resolveDelivery) {
      var delivered = false;
      setTimeout(async function() {
        const ld = loader;
        const rd = resDiv;
        try {
          const tParts = timeStr.split(':');
          let h = parseInt(tParts[0]||12,10);
          let min = parseInt(tParts[1]||0,10);
          if(isNaN(h)) h = 12;
          if(isNaN(min)) min = 0;

          // 🔴 궁합 본문은 서버(/api/saju/section)가 이번 결제(게이트 requestId)를 확인하고, 내 출생 정보(프로필 카드)와
          //    상대 입력으로 두 사람의 수(宿)를 다시 계산해 만든다. 결제 1건 = 상대 조합 1건(서버가 조합까지 묶는다).
          //    이 파일에는 궁합 생성기·본문 문장이 없다 — 받은 HTML 을 그리고 화면 동작만 붙인다.
          const compatPartnerInput = { date: dateStr, calType: calType, hour: h, minute: min, gender: partnerGender };
          // 게이트가 기억한 이번 결제(requestId·카드). 보관함 저장이 이 기록을 지우므로 먼저 굳힌다.
          // 사주 계산 스냅샷이 없을 때(숙요 화면만 연 경우) 쓸 내 출생 순간 — 프로필이 있으면 서버는 카드만 쓴다.
          const compatSelf = syNatureDeepDiveFallbackBirth(null) || {};
          const compatSelfInput = { birth: compatSelf.birth, place: compatSelf.place, gender: window.GENDER };
          const sectionClient = window.CdSajuSectionClient;
          let data;
          try {
            if (!sectionClient || typeof sectionClient.loadSukuyoCompat !== 'function') throw new Error('궁합 풀이를 불러오지 못했어요. 새로고침 후 다시 열어 주세요.');
            data = await sectionClient.loadSukuyoCompat(Object.assign({ featureKey: SY_PAID_FEATURES.compatibility.key, access: compatBaseAccess, partner: compatPartnerInput }, compatSelfInput));
          } catch (loadErr) {
            if (!rd.isConnected || deliveryOwner !== syPaidFeatureUserScope() + '|' + syResolveCurrentProfileIdForPaidGate()) return;
            if (compatBaseAccess && compatBaseAccess.requestId && syCompatRetryable(loadErr)) {
              _syCompatUndelivered[SY_PAID_FEATURES.compatibility.key] = compatBaseAccess.requestId;
            }
            ld.style.display = 'none';
            rd.style.display = 'block';
            rd.innerHTML = '<div style="color:#ff6b81;padding:20px;text-align:center;font-family:sans-serif;">' + syCanonicalEsc(loadErr && loadErr.message ? loadErr.message : '궁합 분석 중 오류가 발생했습니다.') + '</div>';
            window._sy3Running = false;
            return;
          }

          if (!rd.isConnected || deliveryOwner !== syPaidFeatureUserScope() + '|' + syResolveCurrentProfileIdForPaidGate()) { window._sy3Running = false; clearTimeout(_sy3Guard); return; }
          window._syLastCompat = data.lastCompat;
          try {
            var _wheelState = window._syWheelState;
            var _wheelHost = document.getElementById('syWheelCardHost');
            if (_wheelState && _wheelHost && typeof syRenderWheelCard === 'function') {
              _wheelHost.outerHTML = syRenderWheelCard(_wheelState, window._syLastCompat);
            }
          } catch (_we) {}
        try {
          if (ld) ld.style.display = 'none';
          if (!rd) { window._sy3Running = false; return; }
          // rd.style.display = 'block'은 innerHTML 작성 후에 실행 (빈 상태 레이아웃 계산 방지)

          const precisionUnlockSection = `
            <section id="syCompatPrecisionGate" data-sy-precision-gate="20260615-sukuyo-paid-precision" style="background:linear-gradient(145deg,rgba(69,26,3,0.42),rgba(15,23,42,0.72));border:1px solid rgba(251,191,36,0.34);border-radius:16px;padding:15px;margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
                <div>
                  <div style="font-size:0.74rem;color:#fde68a;letter-spacing:0.08em;text-transform:uppercase;font-weight:900;margin-bottom:5px;">정밀 궁합 확장</div>
                  <div style="font-size:1rem;color:#fff7ed;font-weight:900;line-height:1.45;">목적별 리딩, 30일 타이밍, 위험·회복 루틴까지 더 깊게 엽니다.</div>
                </div>
                <span style="font-size:0.72rem;color:#fef3c7;border:1px solid rgba(251,191,36,0.34);background:rgba(251,191,36,0.1);padding:4px 9px;border-radius:999px;">무료</span>
              </div>
              <p style="margin:0 0 10px;color:#fde68a;font-size:0.82rem;line-height:1.72;">무료 기본 궁합에서 드러난 관계 결 위로, 세부 시나리오와 회복 문장이 더 깊게 열립니다.</p>
              <div data-crafted-static-offer="premium-sukuyo-compat-extra"></div>
              <button type="button" data-sy-precision-unlock style="width:100%;min-height:44px;border-radius:11px;border:1px solid rgba(251,191,36,0.46);background:rgba(251,191,36,0.16);color:#fef3c7;font-size:0.84rem;font-weight:900;cursor:pointer;">정밀 궁합 확장 열기 · 무료</button>
              <div data-sy-precision-content style="display:none;margin-top:12px;"></div>
              <div data-sy-precision-status style="margin-top:8px;color:#fde68a;font-size:0.76rem;line-height:1.6;"></div>
            </section>`;

          // <style> 태그 upsert — removeChild+appendChild 대신 textContent만 교체
          // (remove+add 방식은 매 호출마다 head 리플로우를 강제 트리거)
          var _syStyleId = 'sy-compat-style';
          var _styleEl = document.getElementById(_syStyleId);
          if (!_styleEl) {
            _styleEl = document.createElement('style');
            _styleEl.id = _syStyleId;
            document.head.appendChild(_styleEl);
          }
          _styleEl.textContent = [
            '@keyframes fadeUpSy{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}',
            '@keyframes glowPulse{0%,100%{box-shadow:0 0 14px ' + data.glowColor + '44}50%{box-shadow:0 0 28px ' + data.glowColor + '88}}',
            '.sy-report{animation:fadeUpSy 0.55s ease;position:relative;word-break:keep-all;overflow-wrap:break-word}',
            '.sy-report::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 88% 4%,rgba(255,255,255,.12),transparent 18%),radial-gradient(circle at 12% 18%,rgba(125,211,252,.08),transparent 24%)}',
            '.sy-sec{margin-bottom:14px;padding:15px 16px;border-radius:14px;font-size:0.92rem;line-height:1.68;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}',
            '.sy-sec-title{font-weight:900;font-size:0.82rem;text-transform:uppercase;letter-spacing:1.2px;margin-bottom:8px;text-shadow:0 0 12px rgba(196,181,253,.2)}',
            '.sy-compat-moon-hero{display:grid;grid-template-columns:minmax(0,1fr) clamp(270px,28%,330px);gap:16px;align-items:center;background:linear-gradient(rgba(2,6,23,.52),rgba(2,6,23,.52)),radial-gradient(circle at 92% 8%,rgba(255,255,255,.26),transparent 18%),' + 'var(--sy-compat-hero-background,linear-gradient(135deg,#18243a,#101723))' + ';padding:22px 20px 20px;position:relative;overflow:hidden}',
            '.sy-compat-moon-hero::before{content:"";position:absolute;right:-24px;top:-32px;width:142px;height:142px;border-radius:999px;background:radial-gradient(circle at 34% 30%,rgba(255,255,255,.78),rgba(226,232,255,.24) 44%,rgba(167,139,250,.08) 70%,transparent 73%);opacity:.76;pointer-events:none}',
            '.sy-compat-moon-copy{position:relative;min-width:0}',
            '.sy-compat-moon-kicker{font-size:.7rem;text-transform:uppercase;letter-spacing:2.5px;color:rgba(255,255,255,.92);margin-bottom:4px;font-weight:900}',
            '.sy-compat-moon-title{font-size:1.34rem;font-weight:900;color:#fff;margin-bottom:4px;line-height:1.24;text-shadow:0 0 18px rgba(255,255,255,.12)}',
            '.sy-compat-moon-sub{font-size:.82rem;color:rgba(255,255,255,.9);margin-bottom:10px}',
            '.sy-compat-badges{display:flex;gap:8px;flex-wrap:wrap;font-size:.78rem}',
            '.sy-compat-badges span{background:rgba(2,6,23,.62);border:1px solid rgba(255,255,255,.28);padding:4px 10px;border-radius:999px;color:#eef2ff;line-height:1.45}',
            '.sy-compat-fate-wrap{position:relative;display:flex;align-items:center;justify-content:center;width:100%;min-height:150px;border-radius:20px;border:1px solid rgba(219,234,254,.24);background:radial-gradient(circle at 50% 45%,rgba(248,250,252,.16),transparent 42%),rgba(2,6,23,.42);overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}',
            '.sy-compat-fate-svg{width:100%;height:auto;max-width:380px;display:block;margin:0 auto}',
            '.sy-compat-metric-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:16px}',
            '.sy-compat-metric-card{background:radial-gradient(circle at 82% 8%,rgba(248,250,252,.12),transparent 30%),rgba(15,23,42,.62);border-radius:14px;padding:13px 10px;text-align:center;border:1px solid rgba(219,234,254,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}',
            '.sy-compat-metric-label{font-size:.68rem;color:#dbeafe;text-transform:uppercase;letter-spacing:.8px;margin-bottom:4px;font-weight:900}',
            '.sy-compat-metric-value{font-size:1.18rem;font-weight:900;line-height:1.28;word-break:keep-all}',
            '.sy-compat-metric-sub{font-size:.7rem;color:#cbd5e1;margin-top:2px}',
            '.sy-compat-metric-note{margin:7px 0 0;color:#e2e8f0;font-size:.72rem;line-height:1.55}',
            '.sy-compat-indicators{margin-bottom:16px;background:rgba(15,23,42,.5);border:1px solid rgba(147,197,253,.28);border-radius:14px;padding:12px}',
            '.sy-compat-indicators-title{font-size:.74rem;color:#93c5fd;text-transform:uppercase;font-weight:900;margin-bottom:9px}',
            '.sy-compat-indicator-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
            '.sy-compat-indicator{background:rgba(2,6,23,.45);border:1px solid rgba(147,197,253,.22);border-radius:11px;padding:9px 10px;font-size:.8rem;line-height:1.62;color:#dbeafe}',
            '.sy-compat-indicator--full{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:10px}',
            '.sy-compat-indicator strong{color:#f8e7b7}',
            '.sy-compat-section-kicker{font-size:.74rem;color:#bfdbfe;letter-spacing:.12em;text-transform:uppercase;font-weight:900;margin-bottom:8px}',
            '.sy-compat-yearly{background:radial-gradient(circle at 89% 7%,rgba(248,250,252,.15),transparent 24%),linear-gradient(145deg,rgba(30,64,175,.38),rgba(15,23,42,.72));border:1px solid rgba(147,197,253,.34);border-radius:17px;padding:15px;margin-bottom:14px}',
            '.sy-compat-yearly-head{display:grid;grid-template-columns:minmax(0,1fr) 116px;gap:12px;align-items:center;margin-bottom:10px}',
            '.sy-compat-yearly-title{font-size:1rem;font-weight:900;color:#dbeafe;line-height:1.55;margin-bottom:5px}',
            '.sy-compat-yearly-head p{margin:0;color:#dbeafe;font-size:.82rem;line-height:1.78}',
            '.sy-compat-yearly-moon{position:relative;min-height:104px;border-radius:16px;border:1px solid rgba(219,234,254,.22);background:rgba(2,6,23,.28);display:flex;align-items:center;justify-content:center;overflow:hidden}',
            '.sy-compat-yearly-moon span{width:52px;height:52px;border-radius:999px;display:flex;align-items:center;justify-content:center;color:#0f172a;background:radial-gradient(circle at 35% 30%,#fff,#f8e7b7 52%,#93c5fd);box-shadow:0 0 24px rgba(219,234,254,.28);font-weight:900}',
            '.sy-compat-yearly-moon i,.sy-compat-yearly-moon b{position:absolute;width:6px;height:6px;border-radius:999px;background:#f8fafc;box-shadow:0 0 10px rgba(219,234,254,.75)}',
            '.sy-compat-yearly-moon i{left:18px;top:24px}.sy-compat-yearly-moon b{right:20px;bottom:25px}',
            '.sy-compat-yearly-views{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px;font-size:.78rem;line-height:1.66;color:#dbeafe}',
            '.sy-compat-yearly-views article{background:rgba(2,6,23,.44);border:1px solid rgba(147,197,253,.2);border-radius:11px;padding:9px}',
            '.sy-compat-yearly-views strong{display:block;color:#bfdbfe;margin-bottom:5px}.sy-compat-yearly-views p{margin:0;color:#dbeafe}',
            '.sy-compat-yearline{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;font-size:.8rem;line-height:1.72;color:#dbeafe}',
            '.sy-compat-year-node{position:relative;overflow:hidden;background:rgba(2,6,23,.46);border:1px solid rgba(147,197,253,.22);border-radius:13px;padding:10px}',
            '.sy-compat-year-node::before{content:"";position:absolute;right:-20px;top:-22px;width:70px;height:70px;border-radius:999px;background:radial-gradient(circle at 35% 30%,rgba(248,250,252,.58),rgba(147,197,253,.16) 48%,transparent 70%);opacity:.42}',
            '.sy-compat-year-node-head{position:relative;display:flex;justify-content:space-between;gap:8px;align-items:flex-start;margin-bottom:6px}.sy-compat-year-node-head strong{display:flex;align-items:center;gap:7px;color:#bfdbfe}.sy-compat-year-node-head span{width:26px;height:26px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff,#f8e7b7 50%,#93c5fd);color:#0f172a}.sy-compat-year-node-head em{font-style:normal;font-weight:900;white-space:nowrap}',
            '.sy-compat-year-bar{position:relative;margin-bottom:7px}.sy-compat-year-node p{position:relative;margin:0 0 7px;color:#dbeafe}.sy-compat-year-node ul{position:relative;list-style:none;margin:0;padding:0;display:grid;gap:4px}.sy-compat-year-node li{color:#e0e7ff}.sy-compat-year-node li b{color:#f8e7b7;margin-right:6px}',
            '@media(max-width:760px){.sy-compat-moon-hero,.sy-compat-yearly-head{grid-template-columns:1fr}.sy-compat-metric-grid,.sy-compat-yearly-views,.sy-compat-yearline{grid-template-columns:1fr}.sy-compat-indicator-grid{grid-template-columns:1fr}.sy-compat-indicator--full{grid-column:auto;display:block}:is(.sy-report,[data-sy-precision-content]) :is([style*="grid-template-columns:repeat(2"],[style*="grid-template-columns:repeat(3"],[style*="grid-template-columns:repeat(4"],[style*="grid-template-columns:repeat(7"],[style*="grid-template-columns:1fr 1fr 1fr"],[style*="grid-template-columns:minmax(0,"]){grid-template-columns:minmax(0,1fr)!important}}'
          ].join('');

          const relationMiniMapReading = (function() {
            if (window._syRelationMiniMapReading && Array.isArray(window._syRelationMiniMapReading.relationMiniMap) && window._syRelationMiniMapReading.relationMiniMap.length) {
              return window._syRelationMiniMapReading;
            }
            try {
              var baseResult = window._syLastSukuyoBasicResult || {};
              var selfData = {
                mansion: baseResult.mansion || myMansionName || '',
                mansionIdx: Number.isFinite(Number(baseResult.mansionIdx)) ? Number(baseResult.mansionIdx) : myIdx,
                icon: baseResult.icon || '',
                talent: baseResult.talent || 80,
                traits: baseResult.traits || {}
              };
              var selfDaily = baseResult.daily || {
                moon: { emoji: '', label: '', desc: '' },
                ritual: { color: '#c0a060', food: '', action: '' },
                insight: '',
                overall: 70,
                relations: 70,
                love: 70,
                wealth: 70
              };
              var selfGuardian = (typeof syResolveMansionGuardian === 'function')
                ? syResolveMansionGuardian(selfData.mansion, selfData.mansionIdx)
                : null;
              var selfReading = syBuildBasicReading({}, selfData, selfDaily, selfGuardian);
              return selfReading && Array.isArray(selfReading.relationMiniMap)
                ? { relationMiniMap: selfReading.relationMiniMap }
                : { relationMiniMap: [] };
            } catch (_miniMapErr) {
              return { relationMiniMap: [] };
            }
          })();

          const compatAiPromptCardHtml = `
              <div class="sy-sec" id="syCompatAiPromptCard" style="background:radial-gradient(140% 135% at 8% 0%, rgba(196,181,253,0.2), transparent 44%), linear-gradient(145deg, rgba(22,28,64,0.9), rgba(15,23,42,0.94)); border:1px solid rgba(196,181,253,0.35); box-shadow:0 20px 44px rgba(76,29,149,0.34); border-radius:14px;">
                <div class="sy-sec-title" style="color:#ddd6fe;">💫 궁합 전용 AI 상담</div>
                <div style="font-size:0.84rem;color:#e9d5ff;line-height:1.72;margin-bottom:10px;">질문을 입력하면 방금 계산된 궁합 데이터(거리·관계유형·카르마)를 반영한 상담 답변을 바로 드립니다. (1회 5,000원) 답변에 쓰인 프롬프트도 추가 비용 없이 함께 제공됩니다.</div>
                <textarea data-sy-ai-question maxlength="1000" placeholder="${syCanonicalEsc(_sajuQuantumText("sq_14399_attr_placeholder"))}" style="width:100%;min-height:112px;border-radius:12px;border:1px solid rgba(196,181,253,0.48);background:rgba(8,13,30,0.76);color:#fff;padding:12px;font-size:0.8rem;line-height:1.64;resize:vertical;box-sizing:border-box;"></textarea>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
                  <span data-sy-ai-count style="font-size:0.72rem;color:#ddd6fe;">0 / 1000</span>
                  <span style="font-size:0.72rem;color:#e9d5ff;">1회 5,000원</span>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;">
                  <button data-sy-ai-generate type="button" style="background:rgba(251,191,36,0.16);color:#fef3c7;border:1px solid rgba(251,191,36,0.44);padding:8px 12px;border-radius:10px;font-size:0.8rem;font-weight:900;cursor:pointer;box-shadow:none;">상담 시작하기</button>
                  <button data-sy-ai-regenerate type="button" style="display:none;background:linear-gradient(135deg,#1d4ed8,#4338ca);color:#fff;border:1px solid rgba(147,197,253,0.75);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">다시 상담</button>
                  <button data-sy-ai-copy type="button" style="display:none;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:1px solid rgba(196,181,253,0.72);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">프롬프트 복사</button>
                  ${SY_AI_TARGETS.map(function(t){return '<button data-sy-ai-open data-ai-url="'+t.url+'" type="button" style="display:none;background:linear-gradient(135deg,rgba(180,83,9,0.74),rgba(124,58,237,0.74));color:#fff;border:1px solid rgba(253,224,71,0.38);padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:700;cursor:pointer;">'+t.label+'</button>';}).join('')}
                </div>
                <div data-sy-ai-answer style="display:none;margin-top:11px;padding:15px 16px;border-radius:14px;border:1px solid rgba(196,181,253,0.32);background:linear-gradient(160deg,rgba(8,13,30,0.82),rgba(22,28,64,0.72));overflow-wrap:anywhere;"></div>
                <details data-sy-ai-prompt-wrap style="display:none;margin-top:11px;border:1px solid rgba(196,181,253,0.28);border-radius:12px;background:rgba(8,13,30,0.5);padding:8px 12px;">
                  <summary style="cursor:pointer;font-size:0.78rem;font-weight:800;color:#c4b5fd;">📋 이 상담에 쓰인 프롬프트 보기 (무료 제공)</summary>
                  <div style="font-size:0.72rem;color:#e9d5ff;margin:8px 0 4px;line-height:1.55">원하는 다른 AI에도 그대로 붙여 넣어 다시 활용할 수 있어요.</div>
                  <textarea data-sy-ai-output readonly style="margin-top:6px;width:100%;min-height:180px;border-radius:12px;border:1px solid rgba(16,185,129,0.45);background:rgba(2,24,19,0.58);color:#ecfdf5;padding:12px;font-size:0.78rem;line-height:1.6;resize:vertical;box-sizing:border-box;"></textarea>
                </details>
                <div data-sy-ai-status style="margin-top:8px;font-size:0.76rem;color:#ddd6fe;"></div>
              </div>`;

          rd.innerHTML = syHanbiGuide('두 분이 다가가는 속도와 거리를 나란히 놓아 보겠습니다. 관계의 이름보다, 함께 바꿀 수 있는 습관에 마음을 두세요.') + data.html;
          // 관계 미니맵은 무료 카드다 — 서버 본문의 자리표시에 화면이 그린다.
          var compatMiniMapHost = rd.querySelector('[data-sy-compat-minimap]');
          if (compatMiniMapHost) {
            compatMiniMapHost.outerHTML = syRenderRelationMiniMapCard(relationMiniMapReading, { activeLabel: (data.lastCompat && data.lastCompat.enhanced && data.lastCompat.enhanced.relationTypeKo) || '', embedded: true });
          }
          // 정밀 확장 잠금 카드·AI 상담 카드는 아래에서 보고서 밖(rd 끝)으로 옮긴다.
          rd.insertAdjacentHTML('beforeend', precisionUnlockSection + compatAiPromptCardHtml);

          var precisionGate = rd.querySelector('#syCompatPrecisionGate');
          if (precisionGate) {
            // Keep the existing extension controls together, outside the clipped report sheet.
            rd.appendChild(precisionGate);
            var precisionOffer = precisionGate.querySelector('[data-crafted-static-offer]');
            import('/js/core/saju/crafted-product-details.mjs').then(function(module) {
              if (precisionOffer && precisionOffer.isConnected) module.mountCraftedStaticOffer(precisionOffer);
            }).catch(function() { /* The existing extension control remains available. */ });
            var precisionBtn = precisionGate.querySelector('[data-sy-precision-unlock]');
            var precisionContent = precisionGate.querySelector('[data-sy-precision-content]');
            var precisionStatus = precisionGate.querySelector('[data-sy-precision-status]');
            var revealPrecision = function() {
              if (!precisionContent) return;
              var precisionClient = window.CdSajuSectionClient;
              if (!precisionClient || typeof precisionClient.loadSukuyoCompat !== 'function') {
                if (precisionStatus) precisionStatus.textContent = '정밀 궁합 확장을 불러오지 못했어요. 새로고침 후 다시 열어 주세요.';
                return;
              }
              if (precisionStatus) precisionStatus.textContent = '정밀 궁합 확장을 불러오고 있어요.';
              // 확장 본문도 서버가 정밀 확장 결제(이번 requestId)와 같은 상대 조합을 확인한 뒤에만 준다.
              var precisionAccess = syRecentPaidGateAccess(SY_PAID_FEATURES.compatibilityPrecision.key);
              precisionClient.loadSukuyoCompat(Object.assign({
                featureKey: SY_PAID_FEATURES.compatibilityPrecision.key,
                access: precisionAccess,
                partner: compatPartnerInput
              }, compatSelfInput)).then(function(precisionData) {
                if (!precisionContent.isConnected) return;
                precisionContent.innerHTML = precisionData.precisionHtml;
                precisionContent.style.display = 'block';
                if (precisionBtn) precisionBtn.style.display = 'none';
                if (precisionStatus) precisionStatus.textContent = '정밀 궁합 확장이 열렸습니다.';
                // 결제 후(또는 결제 복귀 후)에만 열리는 확장 — 열린 글을 보관함에 남긴다.
                sySaveSukuyoResultArchive('compat-precision', {
                  facts: syArchiveFactsFromCompat(window._syLastCompat, myMansionName),
                  partner: compatArchivePartner,
                  sections: syArchiveSectionsFrom(precisionContent, '')
                });
              }, function(precisionErr) {
                if (precisionAccess && precisionAccess.requestId && syCompatRetryable(precisionErr)) {
                  _syCompatUndelivered[SY_PAID_FEATURES.compatibilityPrecision.key] = precisionAccess.requestId;
                }
                if (precisionStatus) precisionStatus.textContent = precisionErr && precisionErr.message ? precisionErr.message : '정밀 궁합 확장을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
              });
            };
            /* 결제 후 재개가 부를 '게이트 없는 열기 코어'. 상대 입력은 이 렌더의 클로저(compatPartnerInput)
               안에만 있어서 보고서를 다시 그릴 때마다 새 함수로 갱신된다. */
            window._syRevealCompatPrecisionCore = revealPrecision;
            if (precisionBtn) {
              precisionBtn.addEventListener('click', function() {
                if (precisionContent && precisionContent.style.display === 'block') return;
                if (syCompatPendingRetry(SY_PAID_FEATURES.compatibilityPrecision.key)) { revealPrecision(); return; }
                // 결제 전에 궁합 폼 상태를 서술자로 굳힌다 — 복귀 페이지는 기본 보고서부터 다시 그려야 한다.
                syRequirePaidSukuyoFeature(
                  SY_PAID_FEATURES.compatibilityPrecision,
                  revealPrecision,
                  syBuildCompatPrecisionResumeDescriptor(myIdx, myMansionName, compatBaseAccess)
                );
              });
            }
          }

          var compatAiPromptCard = rd.querySelector('#syCompatAiPromptCard');
          if (compatAiPromptCard && typeof syBindSukuyoPromptComposer === 'function') {
            // Keep the question guide and existing controls outside the clipped report sheet.
            rd.appendChild(compatAiPromptCard);
            syBindSukuyoPromptComposer(compatAiPromptCard, { preferCompatibility: true, generateLabel: '상담 시작하기', freePrompt: false });
          }

          // innerHTML 완성 후 display:block — 빈 컨테이너 레이아웃 계산 1회 절약
          rd.style.display = 'block';
          try {
            syHighlightRelationMiniMap(data.relationLabel);
          } catch (_relMapErr) {}

          // 이 코어는 결제 게이트(또는 결제 복귀) 뒤에서만 불린다 — 그린 기본 궁합을 보관함에 남긴다.
          // 정밀 확장·AI 상담 카드는 각자 따로 결제하므로 여기서 빼고 저장한다.
          var archiveStatus = document.createElement('div'); archiveStatus.className = 'sy-archive-status'; archiveStatus.setAttribute('role', 'status'); rd.appendChild(archiveStatus);
          sySaveSukuyoResultArchive('compat', {
            onState: function (state, retry) {
              if (!archiveStatus.isConnected) return;
              archiveStatus.replaceChildren(document.createTextNode(state === 'saved' ? '보관함에 저장했어요. 추가 결제 없이 다시 읽을 수 있어요.' : state === 'saving' ? '보관함에 저장하고 있어요.' : '저장하지 못했어요. 이 화면의 결과는 그대로 읽을 수 있어요.'));
              if (state === 'saved') { var link = document.createElement('a'); link.href = '/records/'; link.textContent = '보관함에서 다시 보기'; archiveStatus.appendChild(document.createElement('br')); archiveStatus.appendChild(link); }
              if (state === 'failed' && retry) { var button = document.createElement('button'); button.type = 'button'; button.textContent = '추가 차감 없이 저장 재시도'; button.addEventListener('click', retry); archiveStatus.appendChild(button); }
            },
            facts: syArchiveFactsFromCompat(window._syLastCompat, myMansionName),
            partner: compatArchivePartner,
            sections: syArchiveSectionsFrom(rd, '#syCompatPrecisionGate, #syCompatAiPromptCard, .sy-archive-status')
          });

          // 온도 바 애니메이션 (인라인 결과)
          setTimeout(function() {
            var bar = rd ? rd.querySelector('[style*="transition:width"]') : null;
            if (bar) bar.style.width = data.temperature + '%';
          }, 80);

          // 결과로 부드럽게 스크롤
          setTimeout(function() {
            try {
              rd.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } catch(_e) {}
          }, 60);

          delivered = true;
          window._sy3Running = false;

        } catch(err) {
          console.error('[sy3] render err:', err);
          if (ld) ld.style.display = 'none';
          if (rd) {
            rd.style.display = 'block';
            rd.innerHTML = '<div style="color:#ff6b81;padding:20px;text-align:center;font-family:sans-serif;">궁합 분석 중 오류가 발생했습니다.<br><br>다시 시도해 주세요.</div>';
          }
          window._sy3Running = false;
        }
        } catch(outerErr) {
          console.error('[sy3] outer err:', outerErr);
          if (loader) loader.style.display = 'none';
          if (resDiv) { resDiv.style.display = 'block'; resDiv.innerHTML = '<div style="color:#ff6b81;padding:20px;text-align:center;font-family:sans-serif;">궁합 분석 중 오류가 발생했습니다.<br><br>다시 시도해 주세요.</div>'; }
          clearTimeout(_sy3Guard);
          window._sy3Running = false;
        } finally {
          window._sy3Running = false;
          clearTimeout(_sy3Guard);
          if (!delivered) syOfferCompatRetry(resDiv, compatBaseAccess);
          resolveDelivery(delivered);
        }
      }, 50); // setTimeout(50ms) — loader 실제 페인트 보장 후 계산 시작
      });
  }

/* 퀀텀 명리 엔진 — 잠금/대기 스텁.
   전체 판별은 카드가 열릴 때만 돌린다(계산 비용 + 미결제 노출 차단).
   ⚠️ 이 스텁은 반드시 실질 내용을 담아야 한다 — reportDashboard의 _sajuFunHasRenderableContent가
   빈 섹션을 "콘텐츠 준비 중" 플레이스홀더로 바꾸고 20회 재시도 후 포기하기 때문이다. */
function renderQuantumStrategyStub(){
  var area=document.getElementById('quantumSection');
  var card=document.getElementById('quantumCard');
  if(!area||!card)return;
  if(window.__cdQuantumRendered)return;
  area.innerHTML=
    '<div class="qm-wrap">'+
      '<div class="qm-header">'+
        '<span class="qm-icon">⚡</span>'+
        '<div class="qm-title-wrap">'+
          '<h3>QUANTUM MYEONGRI Engine</h3>'+
          '<p>오직 사주명리만을 위한 초정밀 분석 엔진</p>'+
        '</div>'+
      '</div>'+
      '<div class="qm-section">'+
        '<div class="qm-sec-head"><span class="qm-sec-icon">✧</span><span class="qm-sec-title s2">분석 항목</span></div>'+
        '<div class="qm-panel"><div class="qm-yong-list">'+
          '<span class="qm-el-chip qm-chip-neutral">원국 4주 정밀</span>'+
          '<span class="qm-el-chip qm-chip-neutral">궁위(근묘화실)</span>'+
          '<span class="qm-el-chip qm-chip-neutral">지장간 3층</span>'+
          '<span class="qm-el-chip qm-chip-neutral">십이운성</span>'+
          '<span class="qm-el-chip qm-chip-neutral">공망</span>'+
          '<span class="qm-el-chip qm-chip-neutral">합·충·형·파·해·원진</span>'+
          '<span class="qm-el-chip qm-chip-neutral">삼합·방합</span>'+
          '<span class="qm-el-chip qm-chip-neutral">오행 실세력</span>'+
          '<span class="qm-el-chip qm-chip-neutral">득령·득지·득세</span>'+
          '<span class="qm-el-chip qm-chip-neutral">격국</span>'+
          '<span class="qm-el-chip qm-chip-neutral">십성 2계층</span>'+
          '<span class="qm-el-chip qm-chip-neutral">대운·세운·월운·일운</span>'+
        '</div>'+
        '<div class="qm-oracle-meta" style="margin-top:10px">천간·지지·오행·십성·대운의 흐름을 원국 8자와 지장간까지 펼쳐 읽습니다. 카드를 열면 내 명식 기준으로 계산해 표시합니다.</div>'+
        '</div>'+
      '</div>'+
    '</div>';
  card.style.display='block';
}

/* 퀀텀 명리 엔진 유료 본문(renderQuantumStrategy)은 서버로 옮겼다 — worker/lib/saju-section/paid-quantum.src.js.
   해금한 사용자는 CdSajuSectionClient.loadQuantum() 으로 /api/saju/section 에서 받는다. */
