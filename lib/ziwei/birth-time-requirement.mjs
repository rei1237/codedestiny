// 자미두수 생시 필수 (2026-12-17 사용자 결정 "자미 단독 상품은 생시 필수").
// 자미 상담·심화·궁합·질문 AI는 결제 전 입력 단계에서 태어난 시간을 받아야 진행한다.
// 결제 뒤 생성 단계에는 이 규칙으로 막지 않는다. 이미 결제했거나 시작한 기록은 시작한 판대로 끝낸다.
// 셸(js/saju-engine.js)은 모듈을 읽지 못해 같은 문장을 그대로 들고 있다. 두 곳은 시험이 맞춰 본다.

/** 사용자 지시 문구. 자미 입력 화면(시간 칸 근처)과 새 자미 결과 첫머리에 싣는다. */
export const ZIWEI_BIRTH_TIME_STATEMENT = "자미두수는 태어난 시간이 정확해야 하며, 시간이 다르면 명반 자체가 모두 달라집니다.";

/** "모름"을 골랐을 때 진행할 수 없는 이유. */
export const ZIWEI_BIRTH_TIME_BLOCK_DETAIL = "태어난 시간을 모르면 명궁과 12궁, 10년마다 바뀌는 대한을 정할 수 없어 이 상담은 진행할 수 없어요. 시간을 확인한 뒤 다시 찾아 주세요.";

/** 무료 명반(셸 기본 명반·/ziwei/chart/·토스)이 생시 미상일 때 정오 명반 대신 싣는 이유 (2026-12-19). 셸은 같은 문장을 복사해 둔다. */
export const ZIWEI_CHART_TIME_UNKNOWN_DETAIL = "명궁은 태어난 시간으로 자리가 정해지고, 열두 궁의 별 배치와 10년마다 바뀌는 대한도 모두 명궁을 따라 움직여요. 그래서 시간을 모를 때는 정오로 짐작한 명반을 보여 드리지 않아요.";

/** 서버가 결제 전 요청을 돌려보낼 때 쓰는 이유 코드와 문장. */
export const ZIWEI_BIRTH_TIME_REQUIRED_REASON = "BIRTH_TIME_REQUIRED";
export const ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE = `${ZIWEI_BIRTH_TIME_STATEMENT} 태어난 시간을 입력해 주세요.`;

/** 시간 없이도 볼 수 있는 실제 진입점. 웹과 토스가 같은 경로를 쓴다. */
export const ZIWEI_TIME_FREE_ALTERNATIVES = Object.freeze([
  Object.freeze({ id: "life-book", label: "인생의 책 (사주)", href: "/life-book-ai/", note: "태어난 시간 없이도 연월일 세 기둥으로 풀어요" }),
  Object.freeze({ id: "astrology", label: "점성술 전문가 상담", href: "/astrology-ai/", note: "시간 없이도 태양과 행성의 별자리로 풀어요" }),
]);

/** 새 기록에 저장하는 결과 첫머리 안내 판. 표식이 없는 옛 기록은 첫머리를 바꾸지 않는다. */
export const ZIWEI_BIRTH_TIME_NOTICE = "ziwei-birth-time-v1";

export function hasZiweiBirthTimeNotice(value) {
  return value === ZIWEI_BIRTH_TIME_NOTICE;
}
