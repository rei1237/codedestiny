// 운명의 나침반 하우스 — Layer 2 결정론 + 계산 경로 무침해 검증.
// node에 TS 트랜스파일러가 없어, 이 레포의 다른 verify 스크립트(verify-love-compat-determinism)처럼
// 소스 텍스트 단언으로 결정론 관련 속성(난수·시각 미사용, 시드 기반, 읽기전용 소비)을 정적으로 증명한다.
//
//   node scripts/verify-destiny-compass-determinism.mjs

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const stripComments = (s) => s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

const failures = [];
const check = (cond, msg) => {
  if (!cond) failures.push(msg);
};

const BASE = "app/destiny-compass/_engine";
const orchestrator = read(`${BASE}/directionScore.ts`);
const sajuA = read(`${BASE}/adapters/sajuAdapter.ts`);
const ziweiA = read(`${BASE}/adapters/ziweiAdapter.ts`);
const sukuyoA = read(`${BASE}/adapters/sukuyoAdapter.ts`);
const tarotA = read(`${BASE}/adapters/tarotAdapter.ts`);
const vedicA = read(`${BASE}/adapters/vedicAdapter.ts`);
const constants = read(`${BASE}/constants.ts`);
// 심층 근거 모듈 — 스코어링 경로 밖이지만 결정론·읽기전용 요구는 동일하다.
// 사주 점수 내역과 갈림길 비교(2026-12-16) — 점수는 여기서 나온다.
const sajuReading = read(`${BASE}/sajuReading.ts`);
const crossroad = read(`${BASE}/crossroad.ts`);
const sajuNatalEvidence = read(`${BASE}/evidence/sajuNatalEvidence.ts`);
const collectDeep = read(`${BASE}/evidence/collectDeepEvidence.ts`);

// ── 1) 순수성(결정론): Math.random·Date 미사용 ──
for (const [name, src] of [
  ["directionScore", orchestrator],
  ["sajuAdapter", sajuA],
  ["ziweiAdapter", ziweiA],
  ["sukuyoAdapter", sukuyoA],
  ["tarotAdapter", tarotA],
  ["vedicAdapter", vedicA],
  ["constants", constants],
  ["sajuNatalEvidence", sajuNatalEvidence],
  ["collectDeepEvidence", collectDeep],
  ["sajuReading", sajuReading],
  ["crossroad", crossroad],
]) {
  const code = stripComments(src);
  check(!/Math\.random/.test(code), `${name}: Math.random 금지(결정론)`);
  check(!/\bDate\.now\b|new\s+Date\b/.test(code), `${name}: Date 사용 금지 — 시간 의존은 input.dateSeed만`);
}

// ── 2) 시드 결정론 + 순수 시그니처 ──
check(
  /export async function computeDirectionField\(\s*input: CompassInput\s*\)/.test(orchestrator),
  "computeDirectionField는 (input: CompassInput)만 받아야 한다(외부 상태 없음)",
);
check(
  /function buildSeed[\s\S]{0,700}input\.dateSeed/.test(orchestrator),
  "buildSeed는 input.dateSeed를 결정론 시드에 포함해야 한다",
);

// ── 3) 읽기 전용 소비(계산 경로 import만) ──
check(
  /import\s*\{\s*resolveAnimalTwelveResult\s*\}\s*from\s*"@\/app\/saju\/animal-destiny\/lib\/sajuAdapter"/.test(sajuA),
  "sajuAdapter는 resolveAnimalTwelveResult를 읽기 전용 import 해야 한다",
);
check(/import\s*\{\s*calculateZiweiChart\s*\}/.test(ziweiA), "ziweiAdapter는 calculateZiweiChart를 import 해야 한다");
check(/import\s*\{\s*calcSukuyoForServer\s*\}/.test(sukuyoA), "sukuyoAdapter는 calcSukuyoForServer를 읽기 전용 import 해야 한다");
check(/input\.tarotCard/.test(tarotA), "tarotAdapter는 실제로 뽑아 저장한 카드(input.tarotCard)만 읽어야 한다");
// 점수를 해시·시드로 흔들지 않는다(2026-12-16). 값이 달라지려면 계산된 사실이 달라져야 한다.
for (const [name, src] of [["directionScore", orchestrator], ["crossroad", crossroad], ["sajuReading", sajuReading], ["tarotAdapter", tarotA], ["sajuAdapter", sajuA], ["ziweiAdapter", ziweiA], ["sukuyoAdapter", sukuyoA]]) {
  const code = stripComments(src);
  check(!/hash|jitter|charCodeAt|codePointAt|Math\.imul|>>>/i.test(code), `${name}: 점수에 해시·흔들림 금지 — 계산된 사실로만 움직인다`);
}
check(!/labelKey[^\n]*(score|total|points)\s*[+*]/.test(stripComments(crossroad)) && /totalOf\(facts\)/.test(crossroad), "갈림길 점수는 사주 근거 합(totalOf)에서 나와야 한다");
check(/zellerWeekday\(/.test(vedicA), "vedicAdapter는 Zeller 합동식(순수 산술)으로 요일을 계산해야 한다(Date 미사용)");

// ── 4) 사주 계산 경로 무침해: 어댑터는 timezone을 사주에 주입하지 않고, 내부 계산 함수를 직접 건드리지 않는다 ──
check(!/timezone/.test(stripComments(sajuA)), "sajuAdapter는 timezone을 다루면 안 된다(하드 제약 2 · 사주 경로 무주입)");
check(/timezone:\s*"Asia\/Seoul"/.test(ziweiA), "ziweiAdapter의 timezone은 자미 입력 필드에만 설정돼야 한다");
check(
  !/normalizeSaju|calculateLocalResult|computeNatalFromInput/.test(sajuA) &&
    !/normalizeSaju|calculateLocalResult|computeNatalFromInput/.test(ziweiA),
  "어댑터는 사주 내부 계산 함수(normalizeSaju/calculateLocalResult/computeNatalFromInput)를 직접 호출하지 않는다",
);

// ── 5) 매핑 커버리지: 자미 12궁 전부 + 방향 8종 ──
const palaceIds = [
  "ming", "siblings", "spouse", "children", "wealth", "health",
  "travel", "friends", "career", "property", "fortune", "parents",
];
for (const id of palaceIds) {
  check(new RegExp(`\\b${id}:`).test(constants), `ZIWEI_PALACE_DIRECTION에 ${id} 궁 매핑이 필요하다`);
}
const dirs = ["career", "venture", "study", "relationship", "love", "wealth", "health", "rest"];
for (const d of dirs) {
  check(new RegExp(`"${d}"`).test(constants), `DIRECTION_KEYS에 ${d} 방향이 필요하다`);
}

// ── 6) 점수 내역은 합계와 함께 남는다(무엇이 몇 점을 움직였는지 추적) ──
check(/facts\.reduce\(\(sum, fact\) => sum \+ fact\.points, BASE_SCORE\)/.test(sajuReading), "사주 점수는 기준점 + 근거 점수의 합이어야 한다");

// ── 7) evidence[0] 고정: 대표 근거를 앞에 끼워 넣지 않는다 ──
// CompassReport가 인덱스 0을 직접 읽는다 — 운명 도감 수집(`tarot:${term.split("(")[0]}`)과
// 체계별 근거 라벨. 새 근거를 배열 앞에 넣으면 오류 없이 조용히 어긋난다.
for (const [name, src, headId, headTerm] of [
  ["sajuAdapter", sajuA, "saju.stage", "`십이운성 ${stage}`"],
  ["ziweiAdapter", ziweiA, "ziwei.ming", "명궁 ${mainStars.length"],
  ["sukuyoAdapter", sukuyoA, "sukuyo.mansion", "${res.mansion.split(\"(\")[0]}수(${res.mansionCh}宿)"],
  ["tarotAdapter", tarotA, "tarot.card", "`${card.ko}(정위)`"],
  ["vedicAdapter", vedicA, "vedic.vara", "`${vara.ko}`"],
]) {
  const code = stripComments(src);
  const firstId = code.match(/id:\s*"([a-z]+\.[A-Za-z]+)"/);
  check(
    firstId?.[1] === headId,
    `${name}: 첫 evidence의 id가 "${headId}"가 아니다(실제 "${firstId?.[1] || "없음"}") — 새 근거는 배열 뒤로만 append`,
  );
  check(code.includes(headTerm), `${name}: evidence[0]의 term 표현이 바뀌었다 — 도감 수집·근거 라벨이 깨진다`);
}

// ── 8) 심층 근거 모듈은 field를 수정하지 않는다(읽기 전용 소비) ──
check(
  !/field\.raw\s*\[[^\]]+\]\s*=/.test(stripComments(collectDeep)) && !/field\.\w+\s*=[^=]/.test(stripComments(collectDeep)),
  "collectDeepEvidence는 field를 수정하면 안 된다(읽기 전용)",
);
check(
  /computeNatalFromInput/.test(sajuNatalEvidence),
  "sajuNatalEvidence는 computeNatalFromInput을 읽기 전용으로 import 해야 한다(어댑터가 아니라 여기서만 허용)",
);
// 이 경로는 luckRows를 주지 않아 엔진이 대운을 'not_supplied'로 돌려준다 — 없는 것을 근거로 만들지 않는다.
check(
  !/daewoon/i.test(stripComments(sajuNatalEvidence)),
  "sajuNatalEvidence는 대운을 근거로 뽑으면 안 된다(이 경로에서는 산출되지 않는다)",
);

// ── 9) 무료 /narrate 근거는 체계당 1개만 ──
// 라우트가 근거를 8개로 자르므로(worker/routes/destiny-compass.js), 심층용 항목까지 밀어 넣으면
// 앞쪽 사주만 남고 나머지 체계 근거가 조용히 사라진다.
const narration = read("app/destiny-compass/_stage/narration.ts");
check(
  /evidence\?\.\[0\]/.test(narration),
  "collectEvidence는 체계당 evidence[0]만 담아야 한다 — 전체를 평탄화하면 /narrate 근거가 사주로 쏠린다",
);

// ── 10) 유료 전달: 계산 근거 fail-closed + 차감·되돌릴 자리 순서 ──
// 어댑터 예외는 directionScore 가 조용히 흡수한다(`catch { c = null }`). 그러면 그 체계가
// evidencePack 에서 빠지는데, 체계 섹션은 확정값 블록 없이도 프롬프트가 나가 모델이 명반을 창작한다.
// 품질 게이트는 방향·항로 라벨이 늘 허용 목록에 있어 이를 잡지 못한다(2026-09-19 실측: 200 completed).
const route = stripComments(read("worker/routes/destiny-compass-ai.js"));
const reportContract = stripComments(read("worker/lib/destiny-compass-report-contract.js"));

check(
  /export function missingSectionSystems\([\s\S]{0,400}COMPASS_SECTIONS\.filter\(\(s\) => s\.system/.test(reportContract),
  "missingSectionSystems 는 요청이 신고한 field.sources 가 아니라 COMPASS_SECTIONS 의 고정 목록과 대조해야 한다",
);
check(
  /missingSectionSystems\(current\.evidencePack\)/.test(route) && /if \(missingSystems\.length\)/.test(route),
  "라우트는 전달 진입에서 missingSectionSystems 로 체계 근거 누락을 막아야 한다(fail-closed)",
);
check(
  /missingSystems[\s\S]{0,600}reason: "CALCULATION_INCOMPLETE"[\s\S]{0,120}status: 422/.test(route),
  "체계 근거가 비면 생성 전에 422 CALCULATION_INCOMPLETE 로 끊어야 한다",
);

// 차감은 프론트 공용 게이트가 POST 전에 끝낸다. 되돌릴 기록이 저장보다 뒤에 열리면
// 저장 실패 창이 기록 0건으로 끝나고, 만료 스윕도 잠글 건이 없어 차감이 고아가 된다.
const startAt = route.indexOf("await startRefundableExecution(env, auth, access, input, reportId)");
const seedWriteAt = route.indexOf("$setOnInsert: seed");
check(startAt > 0 && seedWriteAt > 0 && startAt < seedWriteAt,
  "startRefundableExecution 은 결과 저장($setOnInsert)보다 먼저 호출돼야 한다 — 저장 실패 창의 차감을 스윕이 회수할 수 있어야 한다");
check(
  !/\$setOnInsert: seed[\s\S]{0,900}await startRefundableExecution/.test(route),
  "저장 뒤에 실행 기록을 여는 호출이 남아 있으면 안 된다(중복 기록·순서 역전)",
);

if (failures.length) {
  console.error("❌ verify:destiny-compass FAIL");
  failures.forEach((f) => console.error("   - " + f));
  process.exit(1);
}
console.log("✅ verify:destiny-compass OK — Layer2 결정론(난수·시각 미사용·시드기반)/읽기전용 소비/사주 경로 무침해/매핑 커버리지 통과");
