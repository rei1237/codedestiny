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
    chapter(1, "temperament", "yun", ["dayMaster", "monthPillar", "elementBalance", "homeBalance"],
      "집에 들어선 순간 어떤 장면에서 긴장이 풀릴지 한 문장으로 시작한다. 일간은 나를 나타내는 글자, 월지는 태어난 계절의 바탕이라고 풀고 실제 글자와 오행 분포를 읽어 준다. 장점이 집에서 지나치면 부족할 때처럼 보이는 구체적인 습관도 함께 짚는다."),
    chapter(2, "balance", "yun", ["homeBalance", "elementBalance", "homePalette"],
      "근거에 담긴 보완 오행을 고른 이유를 계절과 기운의 균형으로 설명한다. 가장 적은 오행을 곧바로 채우지 않는다. 빛·소리·촉감 중 어떤 자극을 덜고 더할지, 이사 없이 지금 있는 물건으로 바꾸는 예와 과해졌다는 신호를 짚는다."),
    chapter(3, "home-stars", "yun", ["ziweiHomePalace", "ziweiHomeStars", "ziweiRestPalace", "ziweiRestStars", "homeBalance", "dayMaster"],
      "자미두수에서 집과 생활 기반을 보는 전택궁과 마음이 쉬는 방식을 보는 복덕궁을 실제 별에 맞춰 따로 읽는다. 두 해석을 집에서 혼자 쉬거나 함께 지낼 때의 거리감에 연결한다. 시각 미상으로 궁 정보가 없으면 그 이유를 먼저 밝히고, 사주를 토대로 집 안 열린 자리와 아늑한 자리 중 어디서 편해지는지 비교하는 방법으로 대신한다."),
    chapter(4, "entry-air", "neo", ["homeBalance", "homeRoutine", "dayMaster"],
      "풍수에서 드나드는 기운을 보는 현관을 실제 귀가 동선으로 풀어라. 현관문 손잡이와 문턱을 닦고 자주 신는 한 켤레만 남겨 통로와 문 열리는 자리를 비운다. 실외 공기와 날씨가 괜찮을 때 맞은편 창까지 열어 환기하는 순서, 창이 한쪽뿐인 집의 대안과 본인에게 맞는 반복 계기를 제시한다."),
    chapter(5, "living-sleep", "neo", ["homeBalance", "homeDirection", "homePalette"],
      "침대에 누워 처음 보이는 것, 거실에서 등 뒤로 지나는 길, 책상 위의 반사광을 차례로 살핀다. 잠자리·일자리의 시선을 분리할 배치와 가구를 옮기기 힘든 원룸에서 조명이나 천으로 대신하는 법을 제안한다. 실제 구조를 안다고 말하지 않는다."),
    chapter(6, "items", "neo", ["homeItems", "homeBalance", "homeRoutine"],
      "이 오행에 어울리는 풍수 소품과 소재가 어떤 생활 불편을 덜어 주는지 사용 장면으로 설명한다. 놓는 자리와 피할 자리, 이미 가진 물건으로 대체하는 법, 오히려 치우면 좋은 물건을 구체화한다. 물건이 복을 부르거나 재앙을 막는다고 약속하지 않는다."),
    chapter(7, "color", "yun", ["homePalette", "homeBalance", "elementBalance"],
      "근거의 바탕색과 포인트 색을 각각 알려 주고 오행과 질감에 연결한다. 같은 방의 아침 햇빛과 저녁 조명에서 침구·쿠션·커튼 중 작은 면적 하나로 시험할 방법을 든다. 추천색이 취향과 맞지 않을 때는 같은 계열의 다른 농도나 소재를 제시한다."),
    chapter(8, "direction", "neo", ["homeDirection", "homeBalance", "homeItems"],
      "보완 오행에 대응하는 전통 방위를 설명하고, 중앙이라면 방의 중심을 비우는 법으로 풀어라. 집의 중심에서 방향을 확인하는 방법과 책상이나 의자를 놓아 보는 예를 든다. 실제 창과 문의 위치는 추측하지 말고 눈부심이나 통로와 충돌하면 편한 배치를 먼저 택하도록 안내한다."),
    chapter(9, "region", "yun", ["homeRegion", "homeBalance", "ziweiTravelPalace", "ziweiTravelStars"],
      "편안하게 지낼 만한 지역의 풍경과 그 이유를 구체적인 동네 유형 두 곳으로 비교한다. 천이궁 자료가 있을 때만 바깥 활동 방식을 별도 단락으로 읽는다. 출퇴근길, 저녁 소음, 낮의 채광과 예산을 직접 대조할 방법, 이사하지 않을 때 가까운 산책길로 대신할 방법을 준다. 특정 주소나 부동산 거래를 권하지 않는다."),
    chapter(10, "pet", "yun", ["homePet", "homeBalance", "homeRoutine"],
      "생활 리듬에 어울릴 수 있는 반려동물 예와 이유를 제시한다. 동물마다 성향이 다르므로 산책·혼자 있는 시간·비용·가족 동의·주거 규칙을 먼저 따져 보도록 한다. 이미 함께 산다면 동물의 조용한 쉼터를, 여건이 안 되면 입양 없이 교감할 선택을 제안한다. 동물을 개운 도구로 보지 않는다."),
    chapter(11, "protection", "neo", ["homeRoutine", "homeBalance", "homeItems"],
      "액운을 막는다는 전통의 의미를 생활의 불편과 걱정이 쌓이지 않게 돌보는 습관으로 설명한다. 고장 난 물건, 쌓인 우편물, 잠들기 전 눈에 걸리는 짐 중 기질과 맞는 사례를 골라 오늘 할 일과 미뤄도 되는 일을 나눈다. 불운의 원인을 집이나 사람 탓으로 돌리거나 부적 구매, 금기, 효험이나 재앙을 말하지 않는다."),
    chapter(12, "practice", "neo", ["homeRoutine", "homeBalance", "homePalette", "homeDirection"],
      "근거의 오늘 할 일을 맨 먼저 짚고 오늘 저녁, 이번 주말, 일주일 뒤로 나눈 실천 계획을 준다. 각 단계는 무엇을 바꾸고 무엇으로 확인할지 한 쌍으로 쓴다. 잠들기 전과 귀가 직후를 비교해 불편하면 되돌리도록 한다. 첫 장의 기질과 이어지는 짧은 격려로 마친다."),
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: 0,
  // 상담과 구매 결과가 같은 경로를 사용해 /consultations 의 색인 제외 정책을 따른다.
  seo: Object.freeze({ titleKey: "concept.fengShui.seo.title", descriptionKey: "concept.fengShui.seo.description" }),
});
