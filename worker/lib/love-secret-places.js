// 연애 비책 5판의 "사주로 찾는 나의 매력"·"인연을 만나기 좋은 장소와 시간" 장이 쓰는 근거 표.
//
// 출처: components/fortune/destiny-meeting-place/destinyMeetingPlaceMappings.ts
//   (PLACE_POOL_BY_ELEMENT · ELEMENT_TIMING_MAP · STYLING_GUIDE_BY_ELEMENT · DAY_MASTER_STYLE · SIGNAL_STYLE ·
//    AVOID_PLACE_BY_ELEMENT · AVOID_REASON_BY_ELEMENT · 방위 주석 "동=목, 남=화, 서=금, 북=수, 가운데=토").
// 그 파일은 화면용 TS 이고 번역 헬퍼에 묶여 있어 워커가 import 하지 못한다. 필요한 값만 한국어 그대로 옮겼다.
// 장소는 상호가 아니라 유형 이름이다. 값을 바꿀 때는 출처 파일과 함께 바꾼다.
// 출처에 없이 이 파일에서 붙인 값: STYLING 의 '소재' 칸, DAY_MASTER 의 첫인상 한마디, SPACE(공간 종류),
// DIRECTION.earth 의 풀어 쓴 표현. 옷차림은 출처 문구를 성별과 무관하게 줄였다.
// 이 모듈은 계산값을 고르기만 한다. LLM 을 부르지 않는다.

const ELEMENT_BY_KO = Object.freeze({ 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' });
const ELEMENT_KO = Object.freeze({ wood: '목', fire: '화', earth: '토', metal: '금', water: '수' });
const STEM_KO = Object.freeze({ 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무', 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계' });

const DIRECTION = Object.freeze({ wood: '동쪽', fire: '남쪽', earth: '사는 곳에서 가까운 가운데 동네', metal: '서쪽', water: '북쪽' });
const SPACE = Object.freeze({
  wood: '나무와 풀, 책이 있는 곳',
  fire: '불빛과 무대, 사람의 열기가 있는 곳',
  earth: '흙과 기와, 오래된 골목과 먹거리가 있는 곳',
  metal: '정돈된 도시 공간과 전시, 손으로 다듬는 작업실',
  water: '강과 바다, 음악이 흐르는 곳',
});
const PLACES = Object.freeze({
  wood: [
    ['숲길 산책 코스', '나무 사이 길에서 처음 보는 사이에도 경계가 천천히 풀려요.', ''],
    ['서점 카페', '읽은 문장 하나가 말문을 열어 줘요.', 'hwagae'],
    ['플라워 카페', '첫인상의 긴장이 낮아지고 기억이 오래 남아요.', 'dohwa'],
    ['캠퍼스 주변 산책로', '같은 시간에 자주 마주치며 만남의 방향과 속도가 또렷해져요.', ''],
    ['보타닉 가든', '서두르지 않는 인연이 뿌리를 내려요.', ''],
    ['숲속 리트릿 숙소', '지친 마음이 먼저 쉬고 그다음에 사람이 들어와요.', 'hwagae'],
  ],
  fire: [
    ['루프탑 야경 명소', '불빛이 표정을 밝혀 얼굴이 오래 기억돼요.', 'dohwa hongyeom'],
    ['전시 오프닝 파티', '모르는 사람끼리도 말문이 빨리 열려요.', 'dohwa'],
    ['라이브 공연장', '가슴이 먼저 움직이고 말은 나중에 따라와요.', 'dohwa'],
    ['축제형 푸드 마켓', '함께 먹는 것만으로 사이가 가까워져요.', ''],
    ['사진 명소 골목', '표정이 가장 자연스럽게 보여요.', 'dohwa yeokma'],
    ['소극장 코미디 공연', '같은 순간에 웃으며 어색함이 먼저 풀려요.', ''],
  ],
  earth: [
    ['한옥 카페 거리', '만남이 서두르지 않고 자리를 잡아요.', 'hwagae'],
    ['고궁 산책', '예의를 아는 사람이 눈에 들어와요.', 'hwagae'],
    ['로컬 공예 클래스', '말보다 손이 먼저 그 사람을 보여 줘요.', ''],
    ['전통시장 미식 투어', '사는 모습 그대로 가까워져요.', ''],
    ['온천형 숙소', '굳은 마음이 몸부터 풀려요.', 'yeokma'],
    ['산 전망대와 돌담길', '나란히 서서 숨을 고르며 마음의 축이 서요.', ''],
  ],
  metal: [
    ['미술관 큐레이션 투어', '서로의 취향이 조용히 드러나요.', 'hwagae'],
    ['호텔 라운지', '말과 태도의 품이 그대로 보여요.', 'hongyeom'],
    ['디자인 편집숍 거리', '무엇을 좋아하는지 서로 금세 알게 돼요.', 'dohwa'],
    ['비즈니스 북카페', '같은 목표를 둔 사람과 말이 통해요.', 'hwagae'],
    ['아트 호텔 시티트립', '가벼운 사이가 또렷한 약속으로 자라요.', 'yeokma'],
    ['금속공예 원데이 클래스', '마음을 눈에 보이는 물건으로 남겨요.', ''],
  ],
  water: [
    ['강변 산책길', '굳은 마음이 풀리고 말끝이 부드러워져요.', ''],
    ['바다 근처 조용한 카페', '큰 물을 보던 마음이 말이 되어 나와요.', 'hongyeom'],
    ['재즈 바', '차분한 사람의 매력이 또렷해져요.', 'hongyeom'],
    ['수족관', '마음을 안전하게 열어 보여요.', ''],
    ['항구 도시 숙소', '늘 보던 사람이 아닌 새 얼굴을 만나요.', 'yeokma'],
    ['호수 둘레길과 온실', '서먹했던 사이도 천천히 풀려요.', 'hwagae'],
  ],
});
const TIMING = Object.freeze({
  wood: { 계절: '봄', 달: '2월·3월·4월', 시간대: '이른 아침 5시~9시' },
  fire: { 계절: '여름', 달: '5월·6월·7월', 시간대: '오전 9시~오후 1시' },
  earth: { 계절: '환절기', 달: '1월·4월·7월·10월', 시간대: '오후 1시~3시, 저녁 7시~9시' },
  metal: { 계절: '가을', 달: '8월·9월·10월', 시간대: '오후 3시~저녁 7시' },
  water: { 계절: '겨울', 달: '11월·12월·1월', 시간대: '밤 9시~새벽 1시' },
});
const STYLING = Object.freeze({
  wood: { 색: '세이지 그린·아이보리·올리브', 분위기: '자연스럽고 지적인 부드러움', 옷차림: '가벼운 니트나 셔츠에 편안한 하의', 소재: '면·리넨처럼 결이 보이는 천', 향: '우디 허브', 액세서리: '꽃이나 잎 모양 포인트' },
  fire: { 색: '로즈 핑크·코랄·와인', 분위기: '생기 있고 시선을 끄는 로맨틱', 옷차림: '선이 살아 있는 상의에 포인트 하나', 소재: '실크·새틴처럼 빛을 받는 천', 향: '플로럴 시트러스', 액세서리: '빛을 받는 귀걸이' },
  earth: { 색: '베이지·카멜·웜 브라운', 분위기: '안정적이고 신뢰감 있는 포근함', 옷차림: '셋업이나 가디건에 편안한 바지', 소재: '울·스웨이드·가죽처럼 도톰한 천', 향: '소프트 머스크', 액세서리: '가죽 줄 시계' },
  metal: { 색: '화이트·실버·차콜', 분위기: '절제된 세련미와 품격', 옷차림: '테일러드 자켓에 군더더기 없는 선', 소재: '빳빳한 셔츠 천과 금속 포인트', 향: '클린 머스크', 액세서리: '실버 주얼리' },
  water: { 색: '네이비·딥블루·블랙', 분위기: '깊고 감성적인 고요', 옷차림: '흐르는 선의 상의에 어두운 톤', 소재: '벨벳·저지처럼 흐르는 천', 향: '아쿠아 우디', 액세서리: '물결 선 액세서리' },
});
const DAY_MASTER = Object.freeze({
  갑: ['자연 속에서 믿음을 쌓는 만남', '갑목(甲木)은 곧게 선 나무라, 하늘이 트인 곳에서 말이 시원해져요.', '곧고 든든한 사람'],
  을: ['감성 공간에서 마음을 열어가는 만남', '을목(乙木)은 바람을 타는 덩굴이라, 작고 다정한 자리에서 마음이 열려요.', '부드럽고 섬세한 사람'],
  병: ['활기찬 장소에서 빠르게 친해지는 만남', '병화(丙火)는 한낮의 해라, 사람이 오가는 곳에서 가장 밝아 보여요.', '밝고 시원한 사람'],
  정: ['밤빛 무드에서 진심을 확인하는 만남', '정화(丁火)는 밤에 켜는 등불이라, 어둑한 자리에서 더 따뜻해 보여요.', '은은하고 따뜻한 사람'],
  무: ['오래 머무는 동네에서 천천히 이어지는 만남', '무토(戊土)는 넓은 산이라, 자주 다녀 익숙한 길에서 믿음을 얻어요.', '묵직하고 믿음직한 사람'],
  기: ['일상 루틴에서 자연스럽게 이어지는 만남', '기토(己土)는 손길이 닿은 밭이라, 날마다 지나는 생활 속 자리에서 정이 들어요.', '살뜰하고 편안한 사람'],
  경: ['정돈된 공간에서 기준이 통하는 만남', '경금(庚金)은 벼린 쇠라, 군더더기 없는 도시의 자리에서 또렷해 보여요.', '시원하고 분명한 사람'],
  신: ['취향 공간에서 품격 있게 이어지는 만남', '신금(辛金)은 잘 닦인 보석이라, 안목을 나누는 자리에서 빛나요.', '세련되고 반듯한 사람'],
  임: ['물가와 여행지에서 우연을 인연으로 바꾸는 만남', '임수(壬水)는 큰 강이라, 물가와 먼 길에서 표정이 살아나요.', '품이 넓고 깊은 사람'],
  계: ['은은한 공간에서 오래 기억되는 만남', '계수(癸水)는 소리 없이 스미는 비라, 조용한 창가에서 마음을 잘 전해요.', '조용하고 촉촉한 사람'],
});
const SIGNALS = Object.freeze({
  dohwa: ['도화', '사람들의 눈길이 모이는 자리에서 매력이 잘 드러나요.', '사진 전시 오프닝·라이브 공연장·감성 팝업'],
  hongyeom: ['홍염', '불빛이 낮은 자리에서 분위기가 깊어져요.', '루프탑·야간 산책·분위기 카페'],
  hwagae: ['화개', '조용히 무언가에 빠져드는 자리에서 속 깊은 사람으로 보여요.', '독립서점·사찰 산책·소규모 전시'],
  yeokma: ['역마', '사는 동네를 벗어날 때 새 인연이 보여요.', '공항 라운지·기차역 카페·항구 도시 숙소'],
});
const AVOID = Object.freeze({
  wood: ['약속이 줄줄이 이어지는 큰 모임', '벌여 놓은 일이 많아져 눈앞의 한 사람을 놓쳐요.'],
  fire: ['음악이 지나치게 큰 술집', '마음이 조급해져서 결론부터 내리려고 해요.'],
  earth: ['창이 없는 지하 공간', '몸이 무거워져서 먼저 다가가는 일을 미루게 돼요.'],
  metal: ['서로를 재어 보는 소개 행사', '서로를 재게 되어 말이 서운하게 들려요.'],
  water: ['옆 사람 얼굴도 안 보이는 어두운 술자리', '생각이 깊어져서 상대의 말까지 외롭게 들려요.'],
});

/** "토·화", "목(木)", "wood" 같은 표기에서 오행 키를 순서대로 뽑는다. */
export function loveElementKeys(...values) {
  const keys = [];
  for (const value of values) {
    const text = String(value ?? '').trim();
    if (!text) continue;
    if (ELEMENT_KO[text]) { keys.push(text); continue; }
    for (const char of text) if (ELEMENT_BY_KO[char]) keys.push(ELEMENT_BY_KO[char]);
  }
  return [...new Set(keys)].slice(0, 2);
}
const dayMasterKo = (stem) => STEM_KO[String(stem || '').trim()[0]] || String(stem || '').trim()[0] || '';

/**
 * 매력 장의 근거. 색·소재·향은 힘이 되는 기운(용신) 기준, 첫인상은 일간 기준으로 나눠 싣는다.
 * @param {{dayMaster?: string, helpElements?: string[], signals?: string[]}} options
 */
export function loveCharmFacts({ dayMaster = '', helpElements = [], signals = [] } = {}) {
  const day = DAY_MASTER[dayMasterKo(dayMaster)];
  const rows = helpElements.filter((key) => STYLING[key]).map((key) => ({ 기운: ELEMENT_KO[key], ...STYLING[key] }));
  return {
    ...(day ? { 일간의첫인상: day[2] } : {}),
    ...(rows.length ? { 힘이되는기운의스타일: rows } : {}),
    ...(signals.filter((key) => SIGNALS[key] && (key === 'dohwa' || key === 'hongyeom')).length
      ? { 매력이드러나는자리: signals.filter((key) => key === 'dohwa' || key === 'hongyeom').map((key) => `${SIGNALS[key][0]} — ${SIGNALS[key][1]}`) } : {}),
  };
}

/**
 * 장소 장의 근거. 힘이 되는 기운마다 방위·공간·장소 유형·때를 싣고, 피할 공간은 넘치는 기운에서 고른다.
 * @param {{dayMaster?: string, helpElements?: string[], excessElement?: string, signals?: string[], withPartner?: boolean}} options
 */
export function lovePlaceFacts({ dayMaster = '', helpElements = [], excessElement = '', signals = [], withPartner = false } = {}) {
  const day = DAY_MASTER[dayMasterKo(dayMaster)];
  const wanted = new Set(signals);
  const rows = helpElements.filter((key) => PLACES[key]).map((key) => {
    // 손님의 신살과 맞는 자리를 앞에 놓고 네 곳만 싣는다.
    const pool = [...PLACES[key]].sort((a, b) => Number(b[2].split(' ').some((tag) => wanted.has(tag))) - Number(a[2].split(' ').some((tag) => wanted.has(tag))));
    return { 기운: ELEMENT_KO[key], 방위: DIRECTION[key], 공간: SPACE[key], 장소유형: pool.slice(0, 4).map(([name, why]) => `${name} — ${why}`), ...TIMING[key] };
  });
  const avoidKey = AVOID[excessElement] && !helpElements.includes(excessElement) ? excessElement : '';
  return {
    ...(rows.length ? { 힘이되는기운의장소: rows } : {}),
    ...(day ? { 일간이편한만남: `${day[0]} — ${day[1]}` } : {}),
    ...(signals.filter((key) => SIGNALS[key]).length ? { 신살이여는자리: signals.filter((key) => SIGNALS[key]).map((key) => `${SIGNALS[key][0]} — ${SIGNALS[key][1]} (${SIGNALS[key][2]})`) } : {}),
    ...(avoidKey ? { 피할공간: `${AVOID[avoidKey][0]} — ${ELEMENT_KO[avoidKey]} 기운이 넘치는 자리라 ${AVOID[avoidKey][1]}` } : {}),
    쓰임: withPartner ? '두 사람이 함께 가면 편한 데이트 장소로 풉니다.' : '새 인연을 만나기 쉬운 장소로 풉니다.',
  };
}
