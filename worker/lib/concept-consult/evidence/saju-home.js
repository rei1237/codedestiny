// 사주 산출과 생활 제안을 구분한다. 색과 방위는 기존 개운법 표를 따르고, 방·동네·돌봄 예시는 상담용이다.
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import { STEM_KO, BRANCH_KO } from "../../../../lib/saju/natal-core/tables.mjs";
import { ELEMENT_GUIDE } from "../../../../lib/saju/remedy/methods.mjs";
import { buildSajuNatalAnalysis } from "../../saju-natal-analysis.js";

export const CONCEPT_SAJU_HOME_FIELDS = Object.freeze([
  "homeBalance", "homePalette", "homeItems", "homeDirection", "homeRegion", "homePet", "homeRoutine",
]);

// 일간은 평소 습관을, 보완 후보는 그 습관과 함께 시험할 공간의 변화를 정한다.
const HABIT = {
  갑: "새 일을 시작하는 데 힘이 붙지만, 펼쳐 둔 준비물이 다음 일을 시작할 자리까지 차지하기 쉽습니다.",
  을: "틈새를 살리는 감각이 좋습니다. 작은 빈칸마다 물건을 맞춰 넣다 보면 정작 자주 쓰는 것에 손이 닿지 않습니다.",
  병: "함께 앉을 자리를 만드는 데 능합니다. 손님을 맞을 준비에 마음을 쓰다 보면 혼자 쉴 자리가 사라지기도 합니다.",
  정: "작은 빛과 색의 차이를 잘 느낍니다. 곳곳에 분위기를 더하다 보면 저녁에도 눈이 쉴 곳을 찾기 어렵습니다.",
  무: "한 자리를 오래 지켜 편안함을 만듭니다. 동선이 달라진 뒤에도 익숙한 가구를 빙 돌아 다닐 수 있습니다.",
  기: "같이 사는 이에게 필요한 물건을 잘 챙깁니다. 여분을 많이 두면 막상 필요한 순간에는 꺼내기가 힘들어집니다.",
  경: "쓸 것과 비울 것을 빠르게 가릅니다. 모두 안에 넣어 버리면 아침마다 같은 서랍을 여러 번 열게 됩니다.",
  신: "물건의 결이나 선을 세심하게 맞춥니다. 각이 흐트러질까 신경을 쓰다 보면 편히 기대기 어려운 방이 되기도 합니다.",
  임: "방 하나를 여러 용도로 쓰는 데 유연합니다. 경계가 옅어지면 일을 마치고 누워서도 책상 쪽에 마음이 머뭅니다.",
  계: "조용한 곳에서 생각의 실마리를 잘 찾습니다. 메모와 읽을거리를 곁에 쌓아 두면 쉬면서도 생각이 길어지기 쉽습니다.",
};

const ROOMS = {
  wood: {
    title: "창가에 시선이 머무는 집",
    cue: "목의 뻗는 성질을 창밖으로 길게 이어지는 시선에 빗댑니다. 창을 장식으로 채우면 오히려 시야가 짧아집니다.",
    palette: { base: "오트밀색", accent: "차분한 청록색", softer: "옅은 세이지색", texture: "나뭇결이 보이는 표면과 성긴 리넨" },
    items: { item: "낮은 나무 쟁반", spot: "창을 가리지 않는 옆 탁자", reuse: "책 두 권을 포개고 면 손수건을 덮어 작은 받침으로 쓰기", remove: "밖을 가리는 키 큰 장식" },
    position: "동쪽에 앉을 만한 자리가 있다면 창을 옆에 두고 시선 끝에 먼 풍경을 남깁니다.",
    region: { first: "가로수가 이어진 주택가", second: "작은 숲길에 닿는 아파트 단지", compare: "평일에 길을 걸으며 보는 초록과 집에서 앉아서 보는 초록 중 어느 쪽이 더 편안한지 비교합니다." },
    pet: { example: "바깥 냄새를 천천히 탐색하는 개", fit: "날씨와 일정이 달라져도 매일 산책을 돌볼 여유가 있는 경우", alternative: "보호소에서 안내하는 산책 봉사에 참여하기" },
    today: "창을 가장 많이 가리는 물건 하나를 옆으로 옮겨 보세요.",
    check: "평소 앉는 자리에서 고개를 들면 먼 곳이 보이는지 확인합니다.",
  },
  fire: {
    title: "저녁에 온기가 모이는 집",
    cue: "화의 밝고 온화한 면을 함께 앉는 자리의 빛으로 표현합니다. 방 전체를 환하게 밝히면 쉬는 시간이 일할 때와 구별되지 않습니다.",
    palette: { base: "따뜻한 아이보리", accent: "벽돌빛 적갈색", softer: "살구색", texture: "빛을 부드럽게 흩는 무광 면직물" },
    items: { item: "밝기를 조절할 수 있는 스탠드", spot: "빛이 눈에 직접 닿지 않는 소파 옆", reuse: "이미 있는 보조등으로 벽을 부드럽게 비추기", remove: "침대에서 바로 보이는 반사 장식" },
    position: "남쪽에서 빛이 강하게 들면 창 정면을 피하고 의자를 비스듬히 둡니다.",
    region: { first: "햇빛이 깊게 드는 낮은 건물 사이 골목", second: "저녁에도 산책하는 이들이 있는 작은 광장 주변", compare: "낮에 머무는 시간과 저녁 귀가 시간을 나눠 빛이 반갑게 느껴지는지 눈부시게 느껴지는지 봅니다." },
    pet: { example: "사람과 짧은 놀이를 자주 즐기는 고양이", fit: "놀이 시간을 꾸준히 내고 먼저 자리를 뜨면 혼자 쉬게 둘 수 있는 경우", alternative: "지인의 동물과 보호자가 동의한 방식으로 천천히 친해지기" },
    today: "저녁에 자주 앉는 자리에서 눈에 비치는 빛 하나를 줄여 보세요.",
    check: "책을 읽다가 고개를 들어도 눈이 부시지 않은지 살핍니다.",
  },
  earth: {
    title: "가운데가 시원하게 트인 집",
    cue: "토의 중심을 잡는 성질을 방 사이를 편히 오가는 길로 풉니다. 중심에 큰 가구를 두면 발걸음이 오히려 흔들립니다.",
    palette: { base: "모래색", accent: "부드러운 황토색", softer: "연한 밀짚색", texture: "고운 흙의 결이 남은 무광 도자기" },
    items: { item: "낮고 넓은 도자기 접시", spot: "현관 안쪽 수납장 위의 손이 닿는 자리", reuse: "찬장에 남는 작은 그릇을 열쇠 자리로 정하기", remove: "통로까지 밀려 나온 임시 수납 상자" },
    position: "중앙은 나침반으로 찾는 방위가 아닙니다. 방 가운데에서 자주 오가는 두 곳 사이를 걸어 보고 길을 비웁니다.",
    region: { first: "시장과 도서관을 걸어서 오가는 평지", second: "안뜰을 따라 산책하는 주거 단지", compare: "장바구니를 든 채 돌아오는 길과 쉬러 나서는 길 중 어디가 더 간결해야 하는지 따져 봅니다." },
    pet: { example: "익숙한 산책길에서 느긋하게 걷는 성견", fit: "외출과 식사 시간을 일정하게 지키고 일정이 바뀔 때 돌봄을 나눌 수 있는 경우", alternative: "동물 보호 단체의 정기 돌봄 봉사를 알아보기" },
    today: "방 한가운데서 발길을 돌리게 하는 짐 하나를 제자리로 보내세요.",
    check: "양손에 물건을 들고도 평소 다니던 길을 돌아가지 않는지 봅니다.",
  },
  metal: {
    title: "자주 쓰는 물건이 제자리에 있는 집",
    cue: "금의 구분하는 성질을 짧고 분명한 정리 동선으로 풉니다. 분류가 너무 촘촘하면 꺼낼 때보다 돌려놓을 때 손이 더 갑니다.",
    palette: { base: "옅은 회색", accent: "우윳빛 흰색", softer: "미색", texture: "반짝임을 줄인 금속과 부드러운 펠트" },
    items: { item: "얕은 금속 정리함", spot: "책상에서 손이 편히 닿는 모서리 안쪽", reuse: "빈 과자 통 뚜껑에 자투리 천을 깔아 펜 받침으로 쓰기", remove: "용도가 겹치는 작은 수납통" },
    position: "서쪽 책상에는 오후 빛이 화면에 반사되는지 먼저 봅니다. 눈부시다면 책상은 두고 서쪽 선반 한 칸만 정돈합니다.",
    region: { first: "보행로가 분명한 계획 주거지", second: "생활 시설이 한길에 모인 작은 동네", compare: "출퇴근 환승과 장보는 길을 각각 그려 보고 되짚어 걷는 구간이 덜한 쪽을 살핍니다." },
    pet: { example: "혼자 지켜보다가 스스로 다가오는 고양이", fit: "사람이 정한 배치보다 동물이 고른 은신처를 존중하고 놀이와 청소를 꾸준히 할 수 있는 경우", alternative: "보호소의 세탁이나 물품 정리 봉사부터 시작하기" },
    today: "아침마다 찾는 물건 하나가 돌아갈 자리를 정하세요.",
    check: "다음 날 그 물건을 한 번에 찾고, 돌아와 한 손으로 놓을 수 있는지 확인합니다.",
  },
  water: {
    title: "잠들기 전 시선이 고요해지는 집",
    cue: "수의 깊고 잔잔한 이미지를 시선이 쉬는 여백으로 옮깁니다. 방 전체를 어둡게 만들면 사소한 물건을 찾는 일도 번거로워집니다.",
    palette: { base: "옅은 진주색", accent: "깊은 남색", softer: "안개 낀 듯한 회청색", texture: "빛을 은은하게 흡수하는 촘촘한 면" },
    items: { item: "남색 천을 씌운 보관함", spot: "침대에서 작업 도구가 바로 보이지 않는 선반", reuse: "쓰지 않는 천 가방에 노트와 펜을 담아 일과가 끝나면 걸어 두기", remove: "침대에서 글자가 읽히는 업무 서류" },
    position: "북쪽 벽이 차분하다면 의자를 두고 잠깐 쉬어 봅니다. 어두워 불편하면 밝은 곳에 앉아 북쪽 벽을 시선 끝에 둡니다.",
    region: { first: "하천 산책로와 이어지는 주택가", second: "큰길에서 한 블록 물러난 조용한 골목", compare: "물가가 보이는 풍경과 소음이 잦아드는 거리 중 퇴근 후 더 마음이 놓이는 쪽을 직접 걸어 봅니다." },
    pet: { example: "곁에 조용히 머무는 성묘", fit: "혼자 숨을 공간을 내주면서 매일 놀아 주고 상태를 가까이 살필 시간을 마련할 수 있는 경우", alternative: "동물 보호 단체에서 정한 시간에 돌봄 봉사를 해 보기" },
    today: "잠자리에서 보이는 일거리 하나를 시야 밖으로 옮겨 보세요.",
    check: "불을 끄기 전 마지막으로 눈에 들어오는 물건이 달라졌는지 살핍니다.",
  },
};

export function buildSajuHomeEvidence({ pillars, timeKnown = true } = {}) {
  const chart = normalizeShinsalChart({ pillars, timeUnknown: !timeKnown });
  if (!chart.valid || (timeKnown && chart.timeUnknown)) {
    throw Object.assign(new Error("명식의 생년월일과 출생 시각을 확인해 주세요."), { code: "CONCEPT_INPUT_INVALID" });
  }
  const core = Object.fromEntries(Object.entries(chart.natal).map(([slot, pillar]) => [slot, pillar?.ganji || ""]));
  const { power, johu, jong } = buildSajuNatalAnalysis(core, { timeUnknown: chart.timeUnknown });
  // 희용신 후보의 순서는 공통 엔진이 정한다. 오행 개수나 임의의 대체 색으로 정하지 않는다.
  const primary = power?.yongshin?.[0];
  const guide = ELEMENT_GUIDE[primary];
  const room = ROOMS[primary];
  if (!guide || !room) throw Object.assign(new Error("보완 오행을 확인하지 못했습니다."), { code: "CONCEPT_EVIDENCE_INVALID" });
  const stem = STEM_KO[chart.natal.day.stem];
  const branch = BRANCH_KO[chart.natal.month.branch];
  const facts = [
    {
      id: "homeBalance", label: "보완 오행", source: "saju.natalAnalysis.power.yongshin",
      value: {
        title: room.title, day: stem + ELEMENT_GUIDE[power.dayEl].el, monthBranch: branch + "(" + chart.natal.month.branch + ")", season: johu.season,
        support: power.isStrong ? "일간을 돕는 기운이 강한 편" : "일간을 돕는 기운이 약한 편",
        candidates: power.yongshin.map((key) => ELEMENT_GUIDE[key].el), focus: guide.el,
        basis: chart.timeUnknown ? "시주를 제외한 세 기둥의 잠정 해석" : "일간의 힘과 태어난 계절의 한난·습조를 함께 살핀 해석",
        ...(jong.confirmationRequired ? { condition: "한 기운을 따르는 종격은 가능성으로만 살핍니다." } : {}),
        habit: HABIT[stem], cue: room.cue,
      },
    },
    { id: "homePalette", label: "바탕색과 포인트 색", source: "remedy.elementGuide.color", value: { traditional: guide.color, ...room.palette } },
    { id: "homeItems", label: "풍수 소품", source: "home.items", value: room.items },
    {
      id: "homeDirection", label: "추천 방위", source: "remedy.elementGuide.direction",
      value: { place: guide.direction, example: room.position },
      exclusive: Object.values(ELEMENT_GUIDE).map((row) => row.direction).filter((direction) => direction !== guide.direction),
    },
    { id: "homeRegion", label: "동네 풍경", source: "home.region", value: room.region },
    { id: "homePet", label: "돌봄 여건", source: "home.pet", value: room.pet },
    {
      id: "homeRoutine", label: "집을 돌보는 습관", source: "home.routine",
      value: {
        today: room.today, check: room.check,
        entrance: "현관문과 문턱을 닦고 문이 끝까지 열리도록 통로를 비웁니다.",
        air: "바깥 공기와 날씨를 살핀 뒤 공기가 드나들 길을 열어 환기합니다.",
        protection: "액운을 막는다는 옛 바람을 일상에서 반복되는 불편 하나를 덜어 내는 일로 풉니다.",
      },
    },
  ];
  return { facts, timing: [], unknown: chart.timeUnknown ? ["birthTime"] : [] };
}
