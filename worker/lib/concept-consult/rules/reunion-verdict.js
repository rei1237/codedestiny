// 재회 판독 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/reunion-reading.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// (나)안이라 정의서의 카드 3단 대신 숙요 상성 3단을 쓴다. 임계값·숙요 3단·9칸 가운데 정의서에 없는 6칸은 이 파일의 초안이다.
// 입력은 근거 묶음의 facts 뿐이다(pairElementFit·pairClash·sukuyoRelation). 시주를 읽지 않으므로 태어난 시간을 몰라도 결과가 같다.
// 판독은 "지금 내가 움직일 방향"이다. 재회가 된다·안 된다를 말하지 않는다. 현재 시각·난수·네트워크를 쓰지 않는다.

export const REUNION_VERDICT_RULE = "reunionVerdict";
export const REUNION_VERDICT_VERSION = 1;

// 맞음 점수(3절): 일간 오행 → 일지 관계 → 월지 충. 자형은 점수를 주지 않는다.
const ELEMENT_SCORE = Object.freeze({ 생: 2, 비화: 1, 극: -1 });
const DAY_SCORE = Object.freeze({ 육합: 2, 삼합: 1, 충: -2, 형: -1 });
const MONTH_SCORE = Object.freeze({ 충: -1 });
// 합계 +2 이상 잘 맞음, 0~+1 보통, −1 이하 부딪힘.
export const REUNION_FIT_LEVELS = Object.freeze({ good: "잘 맞음", mid: "보통", clash: "부딪힘" });
const fitLevel = (score) => (score >= 2 ? "good" : score >= 0 ? "mid" : "clash");

// 숙요 3단: 영친은 서로 살리는 자리, 안괴·업태는 부수거나 묵은 것이 되풀이되는 자리, 나머지(명·우쇠·성위)는 머무는 자리.
export const REUNION_FLOW_LEVELS = Object.freeze({ approach: "다가옴", stay: "머묾", away: "멀어짐" });
const FLOW_OF = Object.freeze({ 영친: "approach", 명: "stay", 우쇠: "stay", 성위: "stay", 안괴: "away", 업태: "away" });

// 판독 4종과 9칸 표(행: 맞음 단계, 열: 숙요 3단).
export const REUNION_VERDICTS = Object.freeze({ wait: "기다린다", reach: "먼저 다가간다", distance: "거리를 둔다", release: "놓아준다" });
export const REUNION_VERDICT_TABLE = Object.freeze({
  good: Object.freeze({ approach: "wait", stay: "reach", away: "distance" }),
  mid: Object.freeze({ approach: "reach", stay: "wait", away: "distance" }),
  clash: Object.freeze({ approach: "distance", stay: "release", away: "release" }),
});

const fail = (message) => { throw Object.assign(new Error(`reunion-verdict: ${message}`), { code: "CONCEPT_RULE_INPUT" }); };
const listOf = (value) => (Array.isArray(value) ? value : []);

/** 맞음 단계만 따로 낸다(맛보기 한 줄용). 사주 두 근거만 읽는다. */
export function reunionFit({ facts = [] } = {}) {
  const fact = (id) => facts.find((row) => row?.id === id);
  const relation = fact("pairElementFit")?.detail?.relation;
  const spots = fact("pairClash")?.detail;
  if (!Object.hasOwn(ELEMENT_SCORE, relation || "") || !spots?.day || !spots?.month) fail("두 사람의 일간 오행과 일지·월지 근거가 모자라다");
  const parts = [{ part: "일간 오행", relation, score: ELEMENT_SCORE[relation] }];
  for (const name of listOf(spots.day.relations)) if (Object.hasOwn(DAY_SCORE, name)) parts.push({ part: "일지", relation: name, score: DAY_SCORE[name] });
  for (const name of listOf(spots.month.relations)) if (Object.hasOwn(MONTH_SCORE, name)) parts.push({ part: "월지", relation: name, score: MONTH_SCORE[name] });
  const score = parts.reduce((sum, row) => sum + row.score, 0);
  const level = fitLevel(score);
  return { level, label: REUNION_FIT_LEVELS[level], score, parts };
}

export function reunionVerdictRule({ facts = [] } = {}) {
  const fit = reunionFit({ facts });
  const relationType = facts.find((row) => row?.id === "sukuyoRelation")?.detail?.relationType;
  const flow = Object.hasOwn(FLOW_OF, relationType || "") ? FLOW_OF[relationType] : null;
  if (!flow) fail("숙요 상성 근거가 모자라다");
  const verdict = REUNION_VERDICT_TABLE[fit.level][flow];
  return {
    id: REUNION_VERDICT_RULE,
    version: REUNION_VERDICT_VERSION,
    value: {
      verdict,
      label: REUNION_VERDICTS[verdict],
      fit,
      flow: { level: flow, label: REUNION_FLOW_LEVELS[flow], relationType },
      note: "판독은 지금 내가 움직일 방향이다. 재회가 된다·안 된다를 단정하지 않으며, 상대의 뜻을 대신 정하지 않는다.",
    },
    from: ["pairElementFit", "pairClash", "sukuyoRelation"],
  };
}
