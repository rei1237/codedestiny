import { FENG_SHUI_PRICE_KRW } from "../tiers.mjs";

// 집이나 주소를 입력받지 않는다. 사주로 읽는 성향과 실제로 관찰할 조건을 장마다 구분한다.
const chapter = (no, id, master, evidence, purpose) => Object.freeze({
  id, master, titleKey: `concept.fengShui.c${no}.title`, evidence: Object.freeze(evidence), purpose,
});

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
      "첫 문장에 타고난 기질과 그 힘이 살아나는 환경을 함께 담는다. 일간은 자신을 나타내는 글자, 월지는 태어난 계절의 바탕이라고 실제 글자를 짚어 풀고 오행의 분포를 연결한다. 십성은 힘을 쓰고 사람과 관계 맺는 방식을 읽는 단서다. 두드러진 성향을 골라 새 일을 맡을 때의 판단과 사람들 사이에서 맡기 쉬운 역할을 각각 그린다. 그 강점을 지나치게 쓰면 오히려 부족할 때처럼 보이는 순간도 짚는다. 후반에는 일터나 배움의 자리에서 자율성, 대화의 빈도, 결정 속도 등 이 사람에게 중요한 조건을 골라 잘 맞는 환경과 소모가 큰 환경을 비교한다. 자리를 옮기기 어려울 때 바꿔 볼 작은 합의와 그 효과를 확인할 기준을 준다. 집 이야기는 마지막 문단에서만, 바깥에서 편했던 조건을 집에서도 찾아보자는 제안으로 잇는다."),
    chapter(2, "balance", "yun", ["homeBalance", "elementBalance", "homePalette"],
      "근거의 보완 오행을 고른 이유를 일간의 힘과 계절에 연결한다. 오행의 개수만으로 정하지 않는다. 가장 오래 머무는 곳에서 빛·소리·촉감 중 특히 신경 쓰일 자극을 짚고, 손에 익은 물건의 소재를 바꿔 보기 전후를 그린다. 어느 정도에서 편안해지고 언제부터 불편해지는지 알려 준다. 배색은 색을 다루는 장에 남겨 둔다."),
    chapter(3, "home-stars", "yun", ["ziweiHomePalace", "ziweiHomeStars", "ziweiRestPalace", "ziweiRestStars", "homeBalance", "dayMaster"],
      "마음이 편해지는 자리와 사람 사이의 거리를 먼저 짚는다. 자미두수에서 집과 생활 기반을 보는 전택궁과 마음이 쉬는 방식을 보는 복덕궁을 실제 별에 맞춰 따로 읽는다. 여럿이 한자리에 모일 때와 혼자 남았을 때, 각자에게 필요한 거리가 어떻게 달라지는지 그린다. 시각 미상으로 궁 정보가 없으면 첫 문장 뒤에 그 이유를 짧게 밝히고, 사주를 토대로 열린 자리와 아늑한 자리에서 같은 일을 해 보며 편안함을 비교하는 법으로 대신한다."),
    chapter(4, "entry-air", "neo", ["homeBalance", "homeRoutine", "dayMaster"],
      "풍수에서 드나드는 기운을 보는 현관을 짐을 들고 귀가할 때 발이 멈추는 지점부터 살핀다. 현관문 손잡이와 문턱을 닦고 자주 신는 한 켤레만 남겨 통로와 문 열리는 자리를 비운다. 실외 공기와 날씨가 괜찮을 때 맞은편 창까지 열어 환기하는 순서, 창이 한쪽뿐인 집의 대안과 본인에게 맞는 반복 계기를 제시한다."),
    chapter(5, "living-sleep", "neo", ["homeBalance", "homeDirection", "homePalette"],
      "하던 일을 마치고 잠자리로 옮겨도 시선이 돌아가는 곳을 단서로 삼는다. 침대에 누워 처음 보이는 것, 거실에서 등 뒤로 지나는 길, 책상 위의 반사광을 살핀다. 잠자리와 일자리를 눈으로 구분할 배치와 가구를 옮기기 힘든 원룸에서 조명이나 천으로 대신하는 법을 제안한다."),
    chapter(6, "items", "neo", ["homeItems", "homeBalance", "homeRoutine"],
      "보완 오행에 맞는 소품을 고르고, 꺼내 쓰고 제자리에 돌려놓기까지의 손동작으로 소재와 위치를 정한 이유를 설명한다. 놓는 자리와 피할 자리, 이미 가진 물건으로 대체하는 법, 용도가 겹쳐 치워도 좋은 물건을 구체화한다."),
    chapter(7, "color", "yun", ["homePalette", "homeBalance", "elementBalance"],
      "근거의 바탕색과 포인트 색을 첫 문장에 함께 담고, 어느 색을 넓게 쓰고 어느 색을 작게 남길지 오행과 질감에 연결한다. 같은 방의 아침 햇빛과 저녁 조명에서 침구·쿠션·커튼 중 작은 면적 하나로 시험할 방법을 든다. 추천색이 취향과 맞지 않을 때는 같은 계열의 다른 농도나 소재를 제시한다."),
    chapter(8, "direction", "neo", ["homeDirection", "homeBalance", "homeItems"],
      "보완 오행에 대응하는 전통 방위와 그 자리를 쓰는 법을 짚는다. 중앙이라면 방의 중심을 비우는 법으로 풀어 준다. 집의 중심에서 방향을 확인하고 책상이나 의자를 놓아 보는 예를 든다. 가구가 놓인 위치와 앉은 사람이 바라보는 쪽을 구분하고, 눈부심이나 통로와 충돌하면 편한 배치를 먼저 택하도록 안내한다."),
    chapter(9, "region", "yun", ["homeRegion", "homeBalance", "ziweiTravelPalace", "ziweiTravelStars"],
      "근거의 두 동네에서 같은 평일을 보낸다면 어느 순간에 차이가 드러날지 그린다. 천이궁 자료가 있을 때만 바깥 활동 방식을 별도 단락으로 읽는다. 출퇴근길, 저녁 소음, 낮의 채광과 예산을 직접 대조할 방법, 이사하지 않을 때 가까운 산책길로 대신할 방법을 준다. 특정 주소나 부동산 거래를 권하지 않는다."),
    chapter(10, "pet", "yun", ["homePet", "homeBalance", "homeRoutine"],
      "생활 리듬에 어울릴 수 있는 반려동물의 성향과 이유를 구체적인 예로 든다. 귀가가 늦어지는 날에도 돌봄이 이어질지 생각하며 동물에 맞는 산책이나 놀이, 혼자 있는 시간, 비용, 가족 동의와 주거 규칙을 살핀다. 이미 함께 산다면 동물이 스스로 물러날 쉼터를, 여건이 안 되면 입양 없이 교감할 선택을 제안한다."),
    chapter(11, "protection", "neo", ["homeRoutine", "homeBalance", "homeItems"],
      "액운을 막는다는 전통의 의미를 생활의 불편과 걱정이 쌓이지 않게 돌보는 습관으로 설명한다. 고장 난 물건, 쌓인 우편물, 잠들기 전 눈에 걸리는 짐 중 기질과 맞는 사례를 골라 왜 처리가 자꾸 미뤄지는지 풀고, 오늘 할 일과 미뤄도 되는 일을 나눈다. 불운의 원인을 집이나 사람 탓으로 돌리거나 부적 구매, 금기, 효험이나 재앙을 말하지 않는다."),
    chapter(12, "practice", "neo", ["homeRoutine", "homeBalance", "homePalette", "homeDirection"],
      "근거의 오늘 할 일을 첫 문장에 담는다. 앞 장을 차례로 요약하는 대신 그 변화 하나를 오늘 저녁에 시작하고 이번 주말에 조정해 일주일 뒤 평가하는 과정을 그린다. 귀가 직후와 잠들기 전 무엇이 편해졌는지 확인하고, 맞지 않으면 되돌릴 기준을 준다. 첫 장에서 읽은 강점을 떠올리게 하는 짧은 격려로 마친다."),
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: 0,
  // 상담과 구매 결과가 같은 경로를 사용해 /consultations 의 색인 제외 정책을 따른다.
  seo: Object.freeze({ titleKey: "concept.fengShui.seo.title", descriptionKey: "concept.fengShui.seo.description" }),
});
