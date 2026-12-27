// 직접 적은 고민과 이어 묻기가 같이 쓰는 안전 검사. 걸리면 안내 문장을, 아니면 빈 문자열을 돌려준다.
import { consultationSafetyCode, consultationSafetyMessages } from "../../../lib/fortune/toss-consultation-safety.mjs";
import { isQuestionCrisis } from "../question-intent.js";

// 관계 속 폭력·통제. 공유 감지기는 자해와 위험한 방법만 보므로 여기서 좁게 더한다. 띄어쓰기를 지운 문장에 건다.
// "멍때리다"·"때려치우다"·"나에게 맞는 사람"은 걸리지 않아야 한다.
const RELATIONSHIP_DANGER = [
  /(?<!멍|통수|통수를)때(?:리|렸|려(?!치))|손찌검|주먹질|멱살|폭행|(?:목을?)(?:조르|졸라|졸랐)/u,
  /(?:남편|아내|남자친구|여자친구|남친|여친|애인|연인|배우자|그사람)(?:한테|에게)(?:자주|계속|자꾸|또)?맞(?:았|고(?:있|살|도|계속)|아(?:요|서)|는데)/u,
  /감금|(?:집에|방에)가(?:두|둬|뒀)|(?:밖에|집에서)?못나가게|나가지못하게|(?:친구|가족)(?:를|을|도)?(?:아무도)?못만나게/u,
  /협박(?:해|했|하|당|받)|스토킹|죽(?:이겠다고|인다고|여버리)/u,
];
const RELATIONSHIP_DANGER_MESSAGE = "때리거나 가두거나 협박하는 일은 참고 맞춰 갈 문제가 아니에요. 관계를 어떻게 할지보다 지금 안전한 것이 먼저예요. 당장 위험하면 112에 전화해 주세요. 여성긴급전화 1366에서는 하루 내내 상담과 머물 곳을 도와줘요. 믿을 수 있는 가까운 사람에게도 지금 상황을 알려 주세요.";

export function conceptQuestionSafety(question) {
  const code = consultationSafetyCode(question) || (isQuestionCrisis(question) ? "TOSS_CRISIS_SUPPORT" : null);
  if (code) return consultationSafetyMessages[code];
  const text = String(question ?? "").normalize("NFKC").replace(/[\s\u200B-\u200D\u2060\uFEFF]/gu, "");
  return RELATIONSHIP_DANGER.some((pattern) => pattern.test(text)) ? RELATIONSHIP_DANGER_MESSAGE : "";
}
