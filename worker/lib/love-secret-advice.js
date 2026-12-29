// 결과 화면과 보관함 PDF도 이 제목을 기준으로 본문을 나눈다. 저장된 키의 제목은 유지한다.
export const LOVE_ADVICE_TITLES = Object.freeze({
  reunion: { timing: "다시 연락하기 전에 살필 신호", action: "답이 없을 때 지킬 나의 선" },
  longTerm: { timing: "함께할 미래를 이야기해도 좋을 때", action: "오래 만나려면 맞춰 볼 생활 습관" },
  intimacy: { timing: "서로 편안한 거리와 속도를 알아보는 법", action: "가까워지기 전에 서로에게 물어볼 말" },
  pattern: { timing: "익숙한 연애 패턴이 시작되는 순간", action: "같은 상황에서 다르게 해 볼 한 가지" },
  distance: { timing: "마음의 거리를 가늠할 말과 행동", action: "상대의 마음을 짐작하기 전에 물어볼 말" },
  timing: { timing: "마음을 전해도 좋을 때와 기다릴 때", action: "마음을 전한 뒤 답을 기다리는 법" },
  conflict: { timing: "다툰 뒤 대화를 다시 시작해도 좋을 때", action: "같은 다툼을 줄이는 작은 약속" },
  relationshipFlow: { timing: "관계가 깊어지고 있다는 신호", action: "서로의 기대를 맞춰 보는 대화" },
  meeting: { timing: "새로운 인연을 알아볼 작은 단서", action: "첫 만남에서 눈여겨볼 한 가지" },
  overall: { timing: "다가갈 때와 한 걸음 쉬어 갈 때", action: "내 마음을 지키며 할 수 있는 선택" },
});

// 주제 선택을 우선한다. 전체 흐름과 직접 입력에는 질문의 단서를 쓴다.
// 자유 입력을 제목이나 저장 키로 그대로 옮기지 않는다.
export function loveAdviceKey({ focusArea, topic, userQuestion, relationshipStatus } = {}) {
  if (focusArea !== "overall" && Object.hasOwn(LOVE_ADVICE_TITLES, focusArea)) return focusArea;
  const classify = (text = "") => {
    if (/재회|다시\s*만나|헤어진|이별/.test(text)) return "reunion";
    if (/결혼|장기\s*관계|미래/.test(text)) return "longTerm";
    if (/속궁합|친밀감|스킨십/.test(text)) return "intimacy";
    if (/패턴|반복|습관/.test(text)) return "pattern";
    if (/갈등|다툼|화해|싸우|싸웠/.test(text)) return "conflict";
    if (/거리감|상대방?의?\s*마음|속마음/.test(text)) return "distance";
    if (/고백|연락|타이밍|짝사랑/.test(text)) return "timing";
    if (/궁합|현재 관계|연애 중|썸/.test(text)) return "relationshipFlow";
    if (/솔로|새(?:로운)?\s*인연|첫\s*만남/.test(text)) return "meeting";
  };
  return classify(topic) || classify(userQuestion) || (!userQuestion && classify(relationshipStatus)) || "overall";
}
