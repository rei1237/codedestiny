import { FENG_SHUI_PRICE_KRW } from "../tiers.mjs";

// 문자열은 근거 전체, 배열은 [근거 id, 이 장에 필요한 값 이름들]이다. 저장된 명식은 그대로 둔다.
const chapter = (no, id, master, sources, purpose, withoutTime) => Object.freeze({
  id, master, titleKey: `concept.fengShui.c${no}.title`, purpose, withoutTime,
  evidence: Object.freeze(sources.map((source) => Array.isArray(source) ? source[0] : source)),
  promptFields: Object.freeze(Object.fromEntries(sources.filter(Array.isArray)
    .map(([key, ...fields]) => [key, Object.freeze(fields)]))),
});

const regionVisit = " 보완 오행에 맞춰 제안한 두 동네의 같은 평일을 그린다. 출퇴근길, 저녁 소음, 낮의 채광과 예산 중 선택을 뒤집을 조건을 짚고, 이사하지 않아도 가까운 산책길에서 그 조건을 찾는 방법을 준다. 특정 주소나 부동산 거래를 권하지 않는다.";

export const FENG_SHUI_PRODUCT = Object.freeze({
  id: "feng-shui",
  brand: "ggulggul",
  master: "yun",
  nameKey: "concept.fengShui.name",
  questionKey: "concept.fengShui.question",
  engines: Object.freeze(["saju", "ziwei"]),
  optionalBirthTime: true,
  tier: "fine",
  amountKRW: FENG_SHUI_PRICE_KRW,
  chapters: Object.freeze([
    chapter(1, "temperament", "yun", ["dayMaster", "monthPillar", "season", "elementBalance", "tenGods"],
      "첫 문장에 타고난 기질과 그 힘이 살아나는 환경을 함께 담는다. 일간은 자신을 나타내는 글자, 월지는 태어난 계절의 바탕이라고 실제 글자를 짚고 오행 분포와 연결한다. 십성에서 두드러진 성향을 골라 힘을 쓰고 관계 맺는 방식으로 풀어 준다. 새 일을 맡으면 무엇부터 확인하는지, 사람들 사이에서 의견이 엇갈리면 어떤 역할을 맡기 쉬운지 그린다. 그 강점을 지나치게 써서 오히려 발휘하기 어려워지는 순간을 짚는다. 같은 과제라도 자율성, 대화 빈도, 결정 속도 중 무엇이 달라지면 더 잘하는지 두 환경을 대조한다. 일터나 배움의 자리에서 요청할 작은 합의와 효과를 알 신호를 준다. 집 이야기는 마지막 문단에서만, 그 조건을 집에서도 찾아보자는 제안으로 잇는다."),
    chapter(2, "balance", "yun", [
      "elementBalance", ["homeBalance", "day", "monthBranch", "season", "support", "focus", "condition", "cue"], ["homePalette", "texture"],
    ], "가장 오래 머무는 자리에서 빛이나 촉감 하나를 어떻게 조절하면 좋을지 먼저 답한다. 오행 분포에서 가장 적은 기운과 보완 오행이 다를 수도 있는 이유를 이 사람의 일간을 돕는 힘과 계절로 설명한다. 오행의 이미지를 실제 감각으로 번역해 제시된 소재가 필요한 이유를 보여 준다. 같은 자리에서 가진 물건의 표면을 바꿔 대 보고, 편안함이 불편함으로 바뀌는 경계와 그때 줄일 것을 알려 준다. 색상은 배색 장에 남긴다."),
    chapter(3, "home-stars", "yun", [
      "dayPillar", "monthPillar", "ziweiHomePalace", "ziweiHomeStars", "ziweiRestPalace", "ziweiRestStars",
    ], "사람과 어느 정도 거리를 둘 수 있는 자리에서 마음이 쉬는지 답한다. 자미두수 전택궁은 생활의 기반, 복덕궁은 마음의 휴식을 살핀다. 각 궁의 별을 근거로 함께 모이기 편한 조건과 혼자 회복하는 조건을 따로 읽는다. 둘이 일치하면 무엇을 지키고, 다르면 같은 공간에서 어떻게 공존시킬지 이 명반에 맞는 쪽을 택한다. 대화에 끼거나 빠지기 쉬운 정도를 짚고, 혼자 산다면 외부의 연락과 거리를 조절할 방법으로 연결한다.",
      "마음이 쉬는 자리와 사람 사이의 거리를 먼저 제안한다. 출생 시각이 없어 사주로 살핀다고 짧게 밝힌다. 일주와 월주가 보여 주는 성향과 계절을 바탕으로 대화에 합류하기 쉬운 자리와 혼자 몰입하기 좋은 자리의 장단점을 짚는다. 같은 책을 펼쳐 놓고 어느 쪽에서 흐름이 덜 끊기는지 비교한다. 혼자 산다면 연락을 받는 시간과 혼자 쉬는 시간을 어떻게 나눌지 안내한다."),
    chapter(4, "entry-air", "neo", ["dayPillar", "tenGods", ["homeRoutine", "entrance", "air"]],
      "짐을 들고 문을 열 때 발이 멈추는 지점부터 살핍니다. 풍수에서 현관을 기운이 드나드는 곳으로 보는 이유를 귀가 동선으로 풉니다. 현관문 손잡이와 문턱을 닦고 자주 신는 신발만 남겨 문이 끝까지 열리게 합니다. 실외 공기와 날씨가 허락할 때 맞은편 창까지 열어 환기하는 순서와 창이 한쪽에만 있을 때의 대안을 줍니다. 일주와 십성 분포에 비춰 돌아오자마자 끝내기와 외출 전 점검 중 이어 가기 쉬운 쪽을 골라 기존 동작 하나에 붙입니다."),
    chapter(5, "living-sleep", "neo", ["dayPillar", ["homeBalance", "day", "season", "habit"]],
      "일주와 태어난 계절에 비춰 공간을 쓰는 습관을 짚고, 일하는 자세에서 쉬는 자세로 쉽게 전환할 수 있는 가구 배치를 고릅니다. 익숙한 방식이 도움이 될 때와 휴식을 방해할 때가 어떻게 다른지 짚습니다. 책상에 앉을 때 등 뒤로 지나가는 길과 침대에서 몸을 일으킬 때 마주하는 공간을 비교합니다. 가구를 옮길 수 있는 집과 한 방에서 지내는 경우를 나눠 의자 각도나 앉는 자리를 달리해 봅니다. 물건 정리와 방위는 다른 장에 맡기고, 일을 마친 뒤에도 몸이 책상 쪽으로 돌아가는지 살핍니다."),
    chapter(6, "items", "neo", [
      "dayPillar", ["homeBalance", "day", "monthBranch", "focus"], ["homeItems", "item", "spot", "reuse"],
    ], "가장 쓸모 있는 풍수 소품 하나와 놓을 자리를 먼저 말합니다. 보완 오행의 어떤 성질을 이 물건의 모양이나 쓰임에 담았는지 풉니다. 일주에서 읽은 습관에 따라 손에 바로 닿는 편과 눈에 덜 띄는 편 중 어느 쪽을 우선할지 정합니다. 꺼내고 쓰고 돌려놓는 손의 움직임을 따라 자리가 맞을 때와 불편할 때를 비교합니다. 이미 가진 대체품으로 같은 쓰임을 시험합니다. 손이 더 가거나 용도가 겹치면 새로 사지 않아도 되는 기준까지 줍니다."),
    chapter(7, "color", "yun", [
      "elementBalance", ["homeBalance", "day", "season", "focus"], ["homePalette", "traditional", "base", "accent", "softer"],
    ], "첫 문장에 바탕색과 포인트 색을 함께 밝히고 넓게 둘 색과 작은 면에 쓸 색을 구분한다. 태어난 계절과 보완 오행을 연결해 전통 색을 이 배색으로 풀어낸 이유를 설명한다. 오행 분포에 비춰 강조색을 어디까지 넓히거나 줄여 볼지 짚되 수치로 비율을 정하지 않는다. 기존 벽이나 바닥의 색을 바꿀 수 없다면 어떤 작은 면부터 맞출지 정한다. 같은 천을 아침 햇빛과 저녁 조명 아래 대 보고, 강조색이 부담스럽거나 취향에 맞지 않으면 근거에 있는 부드러운 대체색으로 조절한다."),
    chapter(8, "direction", "neo", [
      "dayPillar", ["homeBalance", "day", "season", "support", "focus"], ["homeDirection", "place", "example"],
    ], "추천 방위와 보완 오행의 전통적 연결을 짚고, 일주와 계절을 바탕으로 집중과 휴식 중 어느 쪽에 그 자리를 먼저 쓸지 결정합니다. 집의 중심에서 위치를 찾고 책상이 놓인 곳과 앉아 바라보는 쪽을 구분합니다. 중앙이면 자주 지나는 길의 여유를 살핍니다. 책상은 반사광과 등 뒤 통행, 잠자리는 문을 오가는 움직임과 빛을 기준으로 비교합니다. 머리 방향을 강제하지 않습니다. 추천 위치가 불편할 때는 가구를 그대로 둘 수 있는 구체적인 대안을 정합니다."),
    chapter(9, "region", "yun", [
      "dayPillar", ["homeBalance", "day", "season", "focus"], "homeRegion", "ziweiTravelPalace", "ziweiTravelStars",
    ], "자미두수 천이궁은 집 밖에서 활동하고 사람을 만나는 방식을 보는 자리다. 근거에 있는 별로 외출이 활력을 주거나 소모를 부르는 조건을 따로 풀이하고, 두 동네 중 어디를 먼저 걸어 볼지 정하는 데 쓴다." + regionVisit,
      "일주와 계절을 바탕으로 바깥에서 어떤 자극에 힘을 얻고 언제 지치기 쉬운지 짚어 두 동네 중 어디를 먼저 걸어 볼지 고른다." + regionVisit),
    chapter(10, "pet", "yun", ["tenGods", ["homeBalance", "day", "focus"], "homePet"],
      "어떤 성향의 동물과 어떤 일과가 잘 맞을지 구체적인 예로 답한다. 십성 분포와 일간에 비춰 돌봄에서 발휘할 강점과 사람이 원하는 교감이 동물에게 과할 수 있는 순간을 구분한다. 돌봄 여건은 귀가가 늦어지는 날의 산책이나 놀이, 대체 돌봄, 비용, 가족 동의와 주거 규칙으로 살핀다. 이미 함께 산다면 동물이 스스로 물러나 쉴 신호와 공간을 존중하는 법을, 돌보기 어려우면 입양 없이 교감할 방법을 준다."),
    chapter(11, "protection", "neo", ["dayPillar", "tenGods", ["homeRoutine", "protection"]],
      "액운을 막고 싶은 마음을 매번 신경 쓰이는 미완의 일 하나를 끝내는 방법으로 풀어 줍니다. 일주와 십성 분포에서 보이는 결정 습관에 따라 수리를 미룬 물건이나 답을 미룬 우편 중 한 사례만 고릅니다. 왜 멈췄는지 짚고 바로 처리할 부분과 상대의 답을 기다릴 부분을 구별합니다. 당장 마치지 못할 때 다음에 확인할 계기와 그때까지 마음을 놓아도 될 기준을 줍니다. 청소나 수납을 다시 권하지 않습니다. 부적, 금기, 재앙으로 겁주거나 사람과 집에 책임을 돌리지 않습니다."),
    chapter(12, "practice", "neo", [
      "dayPillar", ["homeBalance", "day", "season", "focus"], ["homeRoutine", "today", "check"],
    ], "근거로 주어진 오늘의 실천 하나를 첫 문장에서 제안합니다. 일주와 보완 오행에 비춰 집을 돌보는 습관 중 이 변화부터 시험할 이유를 짚습니다. 시작 전 평소의 불편을 기억하고 같은 시간, 같은 자리에서 근거의 확인 기준으로만 비교합니다. 중간에 번거로우면 범위를 줄이고 일주일 뒤 편해졌으면 유지하고, 차이가 없거나 더 불편하면 되돌리는 과정을 그립니다. 한 주 동안 다른 변화는 더하지 않습니다. 첫 장에서 읽은 강점이 이 선택에 어떻게 쓰였는지 짧게 맺습니다."),
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: 0,
  // 상담과 구매 결과가 같은 경로를 사용해 /consultations 의 색인 제외 정책을 따른다.
  seo: Object.freeze({ titleKey: "concept.fengShui.seo.title", descriptionKey: "concept.fengShui.seo.description" }),
});
