// 이 페이지의 문장만 등록한다. 상품명·가격·지급 범위·가상 결과 원문은 편집 대상에서 분리한다.
const field = (label, base, max = 180) => ({
  type: "text",
  base,
  label: "사주 궁합 / " + label,
  page: "/saju/compatibility/",
  serviceId: "saju-compatibility",
  max,
});

export const pairDetailFields = Object.freeze({
  "detail.pair.title": field("제목", "왜 같은 말에도\n우린 다르게 느낄까요?", 80),
  "detail.pair.intro": field("소개", "한 사람은 걱정해서 묻고, 다른 사람은 재촉처럼 들어요. 두 사람의 사주에서 말이 엇갈리는 이유를 찾아봐요."),
  "detail.pair.cta": field("시작 버튼", "궁합 점수 보기", 36),
  "detail.pair.pitch": field("공감 제목", "다툰 뒤, 바로 풀어야 할까요?\n조금 기다려야 할까요?", 90),
  "detail.pair.why": field("공감 설명", "마주 앉아야 안심하는 사람에게 침묵은 거절처럼 느껴져요. 생각을 정리할 시간이 필요한 사람에게는 다정한 질문도 부담이 될 수 있어요. 이럴 때 두 사람 모두 편한 대화의 첫마디는 무엇일까요?", 260),
  "detail.pair.example": field("예시 제목", "그 사람의 침묵이 서운했던 날", 70),
  "detail.pair.light.cta": field("라이트 안내 버튼", "점수부터 확인하기", 36),
  "detail.pair.premium.cta": field("고급 안내 버튼", "두 사람 정보 입력하기", 36),
  "detail.pair.topics": field("고급 궁합 목차 제목", "끌리는 이유부터\n다시 말을 거는 법까지", 90),
  "detail.pair.chapter.1.title": field("1장 제목", "관계 총론", 50),
  "detail.pair.chapter.1.body": field("1장 소개", "처음 마음을 끈 매력과 오래 함께할 때 힘이 되는 점이 어떻게 다른지 살펴요."),
  "detail.pair.chapter.2.title": field("2장 제목", "성향·소통", 50),
  "detail.pair.chapter.2.body": field("2장 소개", "답을 기다리는 쪽과 생각할 시간이 필요한 쪽이 서로를 오해하는 순간을 짚어요."),
  "detail.pair.chapter.3.title": field("3장 제목", "신뢰·이성 기질", 50),
  "detail.pair.chapter.3.body": field("3장 소개", "둘이 있을 때 어떤 말과 행동에서 안심하는지, 신뢰를 쌓으려면 무엇을 약속하면 좋을지 읽어요."),
  "detail.pair.chapter.4.title": field("4장 제목", "시기·실천", 50),
  "detail.pair.chapter.4.body": field("4장 소개", "중요한 이야기를 꺼내기 좋은 때를 살피고, 오늘 먼저 건넬 수 있는 말로 옮겨 봐요."),
  "detail.pair.faq.question": field("자주 묻는 질문 1", "점수가 낮으면 잘 맞지 않는 사이인가요?", 90),
  "detail.pair.faq.answer": field("자주 묻는 질문 1 답변", "점수는 두 사람이 어디에서 쉽게 맞고 어디에서 조율이 필요한지 살피는 단서예요. 평소 다투고 나서 누가 먼저 말을 거는지, 어떤 말에 마음이 놓이는지 떠올리며 읽어 보세요.", 320),
  "detail.pair.faq.second.question": field("자주 묻는 질문 2", "상대의 태어난 시간을 몰라도 될까요?", 90),
  "detail.pair.faq.second.answer": field("자주 묻는 질문 2 답변", "시간을 모른다면 억지로 짐작할 필요는 없어요. 태어난 시각에 따라 달라지는 부분은 가볍게 참고하고, 두 사람이 태어난 날에 나타나는 성향부터 읽어 보세요.", 320),
});
