// 썸 판독 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/crush-reading.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(pairElementFit·pairClash·partnerPace). 현재 시각·난수·네트워크를 쓰지 않는다.
// 판정은 "지금 내가 움직일 방향"이다. 상대가 나를 좋아한다·아니다를 말하지 않는다.
import { reunionFit } from "./reunion-verdict.js";

export const CRUSH_STAGE_RULE = "crushStage";
export const CRUSH_STAGE_VERSION = 1;

export const CRUSH_STAGES = Object.freeze({ approach: "다가간다", slow: "천천히 간다", wait: "기다린다", save: "마음을 아낀다" });
export const CRUSH_PACES = Object.freeze({ quick: "먼저 꺼내는 편", even: "반반인 편", slow: "오래 품는 편" });

const SHOW = new Set(["식상", "재성"]);
const KEEP = new Set(["관성", "인성"]);
const fail = (message) => { throw Object.assign(new Error(`crush-stage: ${message}`), { code: "CONCEPT_RULE_INPUT" }); };

// 행: 두 사람의 맞음(reunionFit 과 같은 점수표), 열: 상대가 마음을 꺼내는 속도.
export const CRUSH_STAGE_TABLE = Object.freeze({
  good: Object.freeze({ quick: "approach", even: "approach", slow: "slow" }),
  mid: Object.freeze({ quick: "approach", even: "slow", slow: "wait" }),
  clash: Object.freeze({ quick: "wait", even: "save", slow: "save" }),
});
export const CRUSH_STAGE_LINES = Object.freeze({
  approach: "두 사람의 기운이 잘 이어지니 내가 먼저 한 걸음 다가가도 좋은 사이",
  slow: "끌림은 있고 속도가 다르니 자주보다 꾸준히 만나며 가까워지는 사이",
  wait: "지금은 한쪽이 서두르면 어긋나니 상대가 꺼낼 때까지 자리를 비워 두는 사이",
  save: "맞추는 데 힘이 많이 드는 짜임이니 마음을 다 쏟기 전에 나부터 챙길 사이",
});

/** 꺼내는 글자 수에서 담는 글자 수를 뺀다. 태어난 달의 기운은 한 번 더 센다. */
export function crushPace({ facts = [] } = {}) {
  const detail = facts.find((row) => row?.id === "partnerPace")?.detail;
  if (!Number.isInteger(detail?.show) || !Number.isInteger(detail?.keep)) fail("상대의 십성 근거가 모자라다");
  const score = detail.show - detail.keep + (SHOW.has(detail.monthGroup) ? 1 : KEEP.has(detail.monthGroup) ? -1 : 0);
  const level = score >= 2 ? "quick" : score <= -2 ? "slow" : "even";
  return { level, label: CRUSH_PACES[level], score };
}

export function crushStageRule({ facts = [] } = {}) {
  const fit = reunionFit({ facts });
  const pace = crushPace({ facts });
  const stage = CRUSH_STAGE_TABLE[fit.level][pace.level];
  return {
    id: CRUSH_STAGE_RULE,
    version: CRUSH_STAGE_VERSION,
    value: {
      stage, label: CRUSH_STAGES[stage], line: CRUSH_STAGE_LINES[stage], fit, pace,
      note: "판정은 지금 내가 움직일 방향이다. 상대의 마음을 사실처럼 말하지 않고, 두 사람의 짜임에서 보이는 끌림과 속도로 답한다.",
    },
    from: ["pairElementFit", "pairClash", "partnerPace"],
  };
}
