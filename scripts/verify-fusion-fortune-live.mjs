#!/usr/bin/env node
/**
 * 초융합 운세 **실호출 실검증**(2단계 생성 Phase 4) — 🔴 이 레포에서 초융합 경로로 실제
 * Gemini 를 부르는 유일한 스크립트다.
 *
 * 왜 있는가: 나머지 `verify:fusion-fortune-*` 는 전부 `providerCall` 주입 mock 이라
 * "계약이 지켜지는가"만 본다. mock 은 목표 분량을 항상 채워 주므로 **실제 모델이 그룹당
 * 목표(4,200자 안팎)를 정말 채우는지는 mock 으로 알 수 없다.** 2단계 생성으로 바꾼 뒤
 * 30,000자 배달이 실제로 서는지는 실호출 한 번으로만 확인된다.
 *
 * 🔴 절대 규칙 1: 실호출은 `--live` 뒤에 두고 **사용자의 1회 한정 허락**을 받는다.
 *    플래그 없이 돌리면 호출 0으로 계획만 출력한다(예상 호출 수·모델·키 이름·판정 기준).
 *
 * 판정 기준(2026-09-06 인수인계 문서가 정한 것):
 *   ① 돌린 샘플 전부 최종 분량 ≥ FUSION_FORTUNE_LENGTH.total.min(30,000자)
 *   ② 강등(`qualityTier:"degraded"`) 0건 — 즉 전부 `full`
 *   ③ 단계당 벽시계 ≤ FUSION_GENERATION_DEADLINE_MS(120초)
 *   ④ 물타기 0 — `generationSource` 가 `gemini`(결정론 폴백이 섞이면 `gemini_partial`)
 *
 * 🔴 기본은 **대표 1건**이다(최소 9회 호출). 실호출 비용은 샘플 수에 그대로 비례하므로
 *    조합 전수는 mock 쪽(scripts/verify-fusion-fortune-delivery-floor.mjs 가 `[생시]×[장소]`
 *    4조합을 전개해 판정한다)에 맡기고, 여기서는 "모델이 목표 분량을 실제로 채우는가"만
 *    본다. 조합까지 실호출로 확인해야 할 이유가 생기면 `--samples=5` 로 늘린다(45회).
 *
 * 샘플 목록은 손으로 고른 배열이 아니라 `[생시 유무] × [장소 유무]` 4조합 전개 + 다른 입력축
 * 1건(음력·비KR 출생지·다른 주제)이고, 앞에서부터 `--samples` 개만 쓴다 — 미상 조합이 결제 후
 * 영구 실패했던 2026-09-03 사고가 이 축에서 나왔다.
 *
 * 컨텍스트는 stub 어댑터가 아니라 **실제 6개 계산기**로 세운다. 스위스 천체력 파일은
 * 프로덕션의 정적 자산(`/ephe/`)에서 읽는다(공개 GET, 과금 없음) — `--origin=` 으로 바꾼다.
 *
 * 사용:
 *   node scripts/verify-fusion-fortune-live.mjs                       계획만 출력(호출 0)
 *   node --env-file=.env.local scripts/verify-fusion-fortune-live.mjs --live   🔴 실호출(승인 필수)
 *
 * 초융합 v3(마스터 회의) 1주문 검수:
 *   node scripts/verify-fusion-fortune-live.mjs --council-v3 --out          mock 드라이런(호출 0, 파일만 생성)
 *   node --env-file=.env.local scripts/verify-fusion-fortune-live.mjs --live --council-v3 --out   🔴 실호출(승인 필수)
 *   --council-v3  이 프로세스 env 에만 FUSION_COUNCIL_V3_ENABLED=true 를 두고, 라우트와 같은 핀
 *                 (questionReportVersion·groupPlanVersion·councilVersion)을 새 컨텍스트에 박는다. 운영 vars 는 건드리지 않는다.
 *   --budget=queue 운영 큐 주문과 같은 예산 프로필(240초, v3 는 컨텍스트 캐시 사용). 기본 interactive, 단 --council-v3 는 queue.
 *                 (운영 웹 주문은 deferFusionDelivery 로 늘 큐 워커에서 돈다 — 2026-12-05 실호출의 82초 초과는 interactive 기본값 탓이었다.)
 *   --out[=<경로>] 원문 JSON(<경로>.json)과 읽기용 .md(<경로>.md)를 남긴다. 기본 .tmp/live/fusion-<시각>.
 *                 --live 없이 --out(또는 --mock)을 주면 공급자 자리에 결정적 mock 을 꽂아 같은 경로를 끝까지 돈다.
 *   단계마다 generateFusionFortuneWithRealLLM 을 한 번씩만 부른다(라우트의 재진입 물결·재시도 루프를 스크립트가 더하지 않는다).
 *
 * 🔴 키는 `--env-file` 로 넘긴다. 셸에서 `KEY=$(grep ...)` 로 뽑으면 .env 의 따옴표가 값에
 *    딸려 들어가 인증이 통째로 실패하는데, 그때도 결정론 폴백이 결과를 채워 주므로 화면에는
 *    "36,725자 full" 이 찍힌다 — 실호출이 한 번도 성사되지 않은 채로다(2026-09-06 실사고).
 *    그래서 아래에서 폴백이 섞이면 즉시 중단한다.
 */
import {
  buildFusionFortuneContext,
  callFusionGroupProvider,
  countFusionReportBodyChars,
  fusionPlan2SoftIssues,
  generateFusionFortuneWithRealLLM,
  FUSION_GENERATION_DEADLINE_MS,
  fusionBudgetProfile,
} from "../worker/lib/fusion-fortune.js";
import { FUSION_FORTUNE_LENGTH, FUSION_SECTION_GROUP_SPECS, fusionGroupsForStage } from "../worker/lib/fusion-fortune-prompt.js";
import { isPremiumFusion, premiumLengthFor } from "../lib/fusion-premium-report.js";
// 🔴 2026-12-05: 예전 지표(countFusionFortuneVisibleText)는 심화·영역 장을 빼서 프리미엄 본문을 과소로 셌다. 배달 판정과 같은 본문 계수·하한을 쓴다.
const totalFloorFor = (result) => (isPremiumFusion(result) ? premiumLengthFor(result).min : FUSION_FORTUNE_LENGTH.total.min);
import { pickGeminiKeys, pickGeminiModels } from "../worker/lib/gemini.js";
import { createFusionLiveDump } from "./lib/fusion-live-dump.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { FUSION_PREMIUM_V2, FUSION_PREMIUM_V3, fusionGroupModel, isDomainFusion, premiumTargetsFor } from "../lib/fusion-premium-report.js";
import { COUNCIL_SPEAKER_NAMES, COUNCIL_SPEAKER_SYSTEMS, COUNCIL_V3_FLAG, fusionCouncilEvidenceFor, shouldPinFusionCouncilV3 } from "../lib/fusion-council/council-v3.mjs";
import { shouldPinFusionGroupPlanV2, FUSION_GROUP_PLAN_VERSION } from "../worker/lib/fusion-group-plan.js";

const args = process.argv.slice(2);
const live = args.includes("--live");
const councilV3 = args.includes("--council-v3");
// 이 프로세스에만 둔다. 운영 vars(wrangler·대시보드)는 바뀌지 않는다.
if (councilV3) process.env[COUNCIL_V3_FLAG] = "true";
const outArg = args.find((arg) => arg === "--out" || arg.startsWith("--out="));
const outBase = outArg ? (outArg.startsWith("--out=") ? outArg.slice(6).replace(/\.(json|md)$/i, "") : "")
  || path.join(".tmp", "live", `fusion${councilV3 ? "-council-v3" : ""}-${new Date().toISOString().replace(/[:.]/g, "-")}`) : "";
/** --live 가 없으면 실호출은 없다. --out/--mock 이면 mock 공급자로 같은 경로를 끝까지 돌려 파일 생성을 확인한다. */
const mockRun = !live && (Boolean(outArg) || args.includes("--mock"));
const origin = (args.find((arg) => arg.startsWith("--origin=")) || "--origin=https://code-destiny.com/").slice(9);
// 운영 큐 주문은 queue 프로필(240초·컨텍스트 캐시는 v3만)로 돈다. 기본은 라우트 즉답 경로(interactive).
const budgetArg = (args.find((arg) => arg.startsWith("--budget=")) || "").slice(9) || (councilV3 ? "queue" : "");
if (budgetArg && !["interactive", "queue", "background"].includes(budgetArg)) throw new Error(`--budget=${budgetArg} 는 interactive|queue|background 중 하나여야 합니다`);
// 판정 ③ 의 예산도 같은 프로필을 따른다(interactive 는 FUSION_GENERATION_DEADLINE_MS 그대로).
const STAGE_DEADLINE_MS = budgetArg ? fusionBudgetProfile(budgetArg).deadlineMs : FUSION_GENERATION_DEADLINE_MS;
const sampleCount = Math.min(5, Math.max(1, Number((args.find((arg) => arg.startsWith("--samples=")) || "--samples=1").slice(10)) || 1));
/**
 * 🔴 탈락 묶음의 **원문**을 남긴다. 실호출은 1회 한정 승인이라, 태운 호출의 응답을 안 남기면
 *    "왜 걸렸는지"(모델이 안 지킨 것인지 임계가 과한 것인지)를 재승인 없이는 다시 못 본다.
 *    덤프는 판정을 바꾸지 않는다 — provider 응답을 그대로 통과시키고 곁에 기록만 한다.
 */
const dumpArg = args.find((arg) => arg === "--dump" || arg.startsWith("--dump="));
const dump = dumpArg ? createFusionLiveDump({ dir: dumpArg.startsWith("--dump=") ? dumpArg.slice(7) : "" }) : null;

const SEOUL = { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" };
const TOKYO = { city: "도쿄", country: "JP", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" };

const BASE_INPUT = {
  birthDate: "1995-04-18",
  birthTime: "08:30",
  calendarType: "solar",
  gender: "female",
  topic: "삶의 전반적인 흐름",
  concern: "올해 안에 방향을 정하고 싶은데 기준이 흔들립니다.",
  birthPlace: SEOUL,
};

/** 🔴 조합은 손으로 쓰지 않고 전개한다 — 그래야 한 조합도 빠지지 않는다. */
const ALL_SAMPLES = [true, false].flatMap((birthTimeKnown) => [true, false].map((birthPlaceKnown) => {
  const input = { ...BASE_INPUT };
  if (!birthTimeKnown) { input.birthTime = ""; input.birthTimeUnknown = true; }
  if (!birthPlaceKnown) delete input.birthPlace;
  return { label: `생시${birthTimeKnown ? "O" : "X"} 장소${birthPlaceKnown ? "O" : "X"}`, input };
}));
ALL_SAMPLES.push({
  // 다른 입력축 1건 — 음력·비KR 출생지·다른 주제·다른 성별. 프롬프트가 KR/양력 전제에
  // 기대고 있으면 여기서만 분량이 무너진다.
  label: "음력·도쿄·일과 돈",
  input: {
    birthDate: "1988-11-03",
    birthTime: "23:40",
    calendarType: "lunar",
    gender: "male",
    topic: "일과 돈의 흐름",
    concern: "이직과 정산 시점을 함께 보고 싶습니다.",
    birthPlace: TOKYO,
  },
});

// v3 는 프리미엄(영역별 v2) 상품 입력이어야 회의 핀이 선다 — 라우트가 받는 reportVersion·contextVersion 을 붙인다.
const SAMPLES = ALL_SAMPLES.slice(0, sampleCount)
  .map((sample) => (councilV3 ? { ...sample, input: { ...sample.input, reportVersion: FUSION_PREMIUM_V2, contextVersion: 2 } } : sample));

const PLAN_CONTEXT = councilV3 ? { reportVersion: FUSION_PREMIUM_V2, groupPlanVersion: FUSION_GROUP_PLAN_VERSION, councilVersion: FUSION_PREMIUM_V3 } : null;
const STAGE_ONE_GROUPS = PLAN_CONTEXT ? fusionGroupsForStage(1, PLAN_CONTEXT) : FUSION_SECTION_GROUP_SPECS.filter((group) => group.stage === 1);
const STAGE_TWO_GROUPS = PLAN_CONTEXT ? fusionGroupsForStage(2, PLAN_CONTEXT) : FUSION_SECTION_GROUP_SPECS.filter((group) => group.stage === 2);
const ALL_GROUPS = [...STAGE_ONE_GROUPS, ...STAGE_TWO_GROUPS];
const KEY_NAME = pickGeminiKeys().find((name) => String(process.env[name] || "").trim());
/** 🔴 .env 를 셸에서 뽑아 넘기면 따옴표가 값에 남는다 — 그대로 보내면 401 이고, 폴백이 그걸 가린다. */
const KEY_VALUE = String(process.env[KEY_NAME] || "").trim().replace(/^["']|["']$/g, "");

const won = (value) => Number(value).toLocaleString("ko-KR");
/**
 * 그룹이 실제로 쓴 본문 분량. worker/lib/fusion-fortune.js 의 countFusionGroupChars 와 같은 셈이다.
 * 🔴 finalVerdict 의 본문은 `content` 가 아니라 `rationale` 이다 — 여기서 빠뜨리면 실호출 보고서가
 *    verdict 묶음을 실제보다 1,000자 넘게 짧게 적어, 워커가 왜 보완 물결을 돌렸는지 오독하게 된다.
 */
function groupChars(result, group) {
  return group.keys.reduce((sum, key) => {
    if (key === "finalVerdict") return sum + (typeof result?.finalVerdict?.rationale === "string" ? result.finalVerdict.rationale.length : 0);
    const value = result?.[key];
    if (typeof value === "string") return sum + value.length;
    if (value && typeof value === "object" && typeof value.content === "string") return sum + value.content.length;
    return sum;
  }, 0);
}

function printPlan() {
  const calls = SAMPLES.length * ALL_GROUPS.length;
  console.log(`[fusion-live] 계획 (${mockRun ? "mock 드라이런 — 실호출 없음" : live ? "🔴 실호출" : "실호출 없음"})`);
  console.log(`  샘플 ${SAMPLES.length}건: ${SAMPLES.map((sample) => sample.label).join(" · ")}`);
  console.log(`  단계 1: ${STAGE_ONE_GROUPS.length}묶음 · 단계 2: ${STAGE_TWO_GROUPS.length}묶음 → 샘플당 최소 ${ALL_GROUPS.length}회 호출`);
  console.log(`  최소 실호출 ${calls}회 (미달·중복 그룹의 보완 물결이 붙으면 최대 ${calls * 2}회) — 전체 조합은 --samples=5`);
  if (councilV3) {
    const models = [...new Set(ALL_GROUPS.map((group) => fusionGroupModel(group)))];
    console.log(`  초융합 v3(마스터 회의): ${COUNCIL_V3_FLAG}=true (이 프로세스만) · 모델 ${models.join(",")} (Pro 은퇴 2026-12-04 — 404 왕복 없음)`);
  }
  console.log(`  산출물: ${outBase ? `${outBase}.json · ${outBase}.md` : "없음 (--out 으로 켠다)"}`);
  console.log(`  모델: ${councilV3 ? "묶음별(위)" : process.env.FUSION_FORTUNE_LLM_MODEL || pickGeminiModels()[0]} · 키: ${mockRun ? "mock-only" : KEY_NAME || "🔴 없음 (GEMINIF_API_KEY 등)"}`);
  console.log(`  천체력 원본: ${origin}`);
  console.log(`  탈락 묶음 원문 덤프: ${dump ? dump.dir : "꺼짐 (--dump 로 켠다)"}`);
  console.log(`  판정: ${SAMPLES.length}건 모두 ≥${won(FUSION_FORTUNE_LENGTH.total.min)}자 · degraded 0 · 단계당 ≤${STAGE_DEADLINE_MS / 1000}초 · generationSource=gemini`);
  console.log("  실행하려면 --live 를 붙인다 — 🔴 사용자 승인이 먼저다(절대 규칙 1).");
}

if (!live && !mockRun) {
  printPlan();
  process.exit(0);
}

if (live && !KEY_NAME) {
  console.error(`[fusion-live] Gemini 키가 없습니다. ${pickGeminiKeys().join(" 또는 ")} 중 하나를 환경변수로 넘기세요.`);
  process.exit(2);
}

if (mockRun) {
  // 🔴 mock 드라이런은 네트워크를 로컬 천문력 파일로만 막는다 — 공급자·캐시 생성이 새어 나가면 예외로 멈춘다.
  globalThis.fetch = async (url) => {
    const target = String(url?.url || url);
    const match = target.match(/([A-Za-z0-9_.]+[.](se1|txt))(?:[?#].*)?$/);
    if (!match) throw new Error(`MOCK_NETWORK_BLOCKED: ${target}`);
    return new Response(await readFile(path.join(process.cwd(), "public/ephe", match[1])), { status: 200 });
  };
}

const ENV = {
  NODE_ENV: "staging",
  ENABLE_FUSION_FORTUNE_REAL_LLM: "true",
  ALLOW_FUSION_FORTUNE_REAL_LLM: "true",
  ...(mockRun ? { GEMINIF_API_KEY: "mock-only", GEMINI_CONTEXT_CACHE: "false" } : { [KEY_NAME]: KEY_VALUE }),
  ...(councilV3 ? { [COUNCIL_V3_FLAG]: "true" } : {}),
  ...(process.env.FUSION_FORTUNE_LLM_MODEL ? { FUSION_FORTUNE_LLM_MODEL: process.env.FUSION_FORTUNE_LLM_MODEL } : {}),
};

/** 라우트(handleFusionFortune…)가 새 계산 컨텍스트에 박는 핀 중 이 검수에 필요한 것만 같은 조건으로 박는다. */
function pinLikeRoute(context) {
  let next = context;
  if (isDomainFusion(next)) next = { ...next, questionReportVersion: 1 };
  if (shouldPinFusionGroupPlanV2(next, ENV)) next = { ...next, groupPlanVersion: FUSION_GROUP_PLAN_VERSION };
  if (shouldPinFusionCouncilV3(next, ENV)) next = { ...next, councilVersion: FUSION_PREMIUM_V3 };
  return next;
}

/**
 * mock 공급자: scripts/eval-fusion-council-mock.mjs 의 깨끗한 응답과 같은 모양(프리미엄 장·소견·회의)을 돌려준다.
 * 경로(검증·조립·교정·파일 출력)가 끝까지 도는지만 본다 — 분량·품질은 재지 않는다.
 */
async function mockProvider(context) {
  const { FUSION_PREMIUM_VERSION, FUSION_PREMIUM_TARGETS_V2: targets } = await import("../lib/fusion-premium-report.js");
  const { fusionEvidenceReferences } = await import("../worker/lib/fusion-expert-contract.js");
  const SYSTEMS = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];
  const refsOf = (system) => { try { return fusionEvidenceReferences(system, context.systems?.[system]) || []; } catch { return []; } };
  const BREAK = "\n\n";
  const prose = (seed, n) => { const lines = []; for (let i = 0; lines.join(BREAK).length < n; i++) lines.push(`${seed}의 ${i}번째 장면에서는 준비와 책임의 근거를 살펴 역할을 나누고, 비교한 조건을 기록하여 스스로 확인할 다음 행동을 정합니다.`); return lines.join(BREAK); };
  return async (_env, _prompt, options) => {
    const group = ALL_GROUPS.find((item) => item.id === options?.logContext?.sectionGroup);
    const body = {};
    const sysIdx = Math.max(0, SYSTEMS.indexOf(group?.systems?.[0]));
    for (const key of group?.keys || []) {
      if (key === "visualization") continue;
      if (key === "consultationPlan") { body[key] = { version: FUSION_PREMIUM_VERSION, question: "무엇을 확인할까요?", questions: [{ id: "q1", title: "성향" }, { id: "q2", title: "조건" }, { id: "q3", title: "준비" }] }; continue; }
      if (key === "title" || key === "shareText") { body[key] = "내 선택의 기준"; continue; }
      const content = prose(key, targets[key] || 3500);
      if (key === "finalVerdict") { body[key] = { headline: "조건부터 확인해요", confidence: 0, rationale: content, systemVerdicts: SYSTEMS.map((id) => ({ key: id, stance: "conditional", note: "준비할 조건을 확인해요" })), doNow: ["기록하기", "비교하기", "확인하기"], avoid: ["서두르기", "단정하기", "미루기"] }; continue; }
      if (!key.endsWith("Section") && !["integratedReading", "timingAndAction"].includes(key)) { body[key] = content; continue; }
      const system = group.systems?.[0] || "saju";
      const refs = refsOf(system);
      const count = content.split(BREAK).length;
      body[key] = { title: `질문에 맞춘 ${key}`, content, keyPoints: ["준비의 범위", "책임의 조건", "행동의 기준"],
        subchapters: Array.from({ length: 4 }, (_, i) => ({ title: `${key} ${i + 1}번째 확인`, start: Math.floor(i * count / 4), end: Math.floor((i + 1) * count / 4), questionIds: [`q${i % 3 + 1}`], evidenceKeys: refs, artKey: system })),
        signals: [{ domain: "work", period: "current", stance: "adapt", summary: "준비할 조건을 확인해요", evidenceKeys: refs }], luckyActions: ["기록", "비교", "확인"], cautionPatterns: ["재촉", "과장", "단정"] };
      if (key === "tarotSection") body[key].keyPoints.push(...[...(context.tarotSpread?.cards || []), ...(context.systems?.tarot?.cards || [])].map((c) => c?.name).filter(Boolean));
      if (group.stage === 1 && context.councilVersion) {
        body[key].opinions = ["work", "relationship", "money", "health", "psychology", "timing"].map((domain, i) => ({ domain, claim: `${system} 기준으로 ${domain} 쪽은 준비를 먼저 끝내는 편이 맞습니다`,
          stance: ["work", "money"].includes(domain) ? ["advance", "pause", "adapt"][(sysIdx + i) % 3] : ["advance", "pause", "adapt"][i % 3], strength: "중", window: "", evidenceIds: refs.slice(0, 2) }));
      }
    }
    if (context.councilVersion && group?.id === "integration") {
      const LINES = ["올해 하반기에는 맡은 일의 범위를 먼저 좁혀 두는 쪽이 안전합니다", "관계에서는 서두르기보다 약속을 지키는 모습으로 신뢰를 쌓아 가요", "돈은 들어오는 길보다 새는 구멍을 막는 순서가 먼저라고 봅니다",
        "마음이 흔들릴 때 기준표를 꺼내 비교하면 판단이 선명해집니다", "카드는 새 출발을 말하지만 준비물 목록이 비어 있으면 미루라고 해요", "다른 해석과 엇갈리는 부분은 현실 조건을 기준으로 다시 가르면 됩니다"];
      body.council = {
        turns: [{ speaker: "chair", line: "오늘 안건은 고객 질문에 대한 각 체계의 답을 맞춰 보는 것입니다.", evidenceIds: [] },
          ...Object.keys(COUNCIL_SPEAKER_SYSTEMS).flatMap((speaker, i) => [0, 1].map((k) => ({ speaker, domain: speaker === "musung" ? "work" : ["work", "money", "psychology"][(i + k) % 3],
            line: `${LINES[(i * 2 + k) % LINES.length]}(${i * 2 + k + 1}).`, evidenceIds: refsOf(COUNCIL_SPEAKER_SYSTEMS[speaker][0]).slice(0, 1) })))],
        consensus: "겹치는 결론은 준비를 먼저 끝내는 것이며, 갈린 영역은 현실 조건으로 다시 가릅니다.",
        split: [{ domain: "work", summary: "일 영역은 체계마다 서두를지 멈출지가 갈렸습니다.", criterion: "지금 준비가 끝났는지" }, { domain: "money", summary: "돈 영역은 체계마다 서두를지 멈출지가 갈렸습니다.", criterion: "지금 준비가 끝났는지" }],
      };
    }
    return { ok: true, text: JSON.stringify(body), provider: "gemini", model: options?.model || "mock", isMock: true, usage: { inputTokens: 0, outputTokens: 0 } };
  };
}

// 교정 보고는 워커가 console.warn 으로만 남긴다 — 판정은 바꾸지 않고 곁에서 모은다.
const qualityReports = [];
const originalWarn = console.warn;
console.warn = (...items) => {
  if (items[0] === "[fusion-council-quality]") qualityReports.push(items[1]);
  originalWarn(...items);
};

printPlan();
console.log(`\n[fusion-live] 시작 ${new Date().toISOString()}`);

const failures = [];
const rows = [];
const books = [];
let aborted = "";

for (const [index, sample] of SAMPLES.entries()) {
  const built = await buildFusionFortuneContext(sample.input, { requestUrl: origin });
  if (!built.ok) {
    failures.push(`[${sample.label}] 컨텍스트 실패 — ${built.errorCode}(${built.failedSystem})`);
    continue;
  }
  const context = pinLikeRoute(built.context);
  if (councilV3 && !context.councilVersion) failures.push(`[${sample.label}] 회의 핀이 서지 않았습니다 — version=${context.version} reportVersion=${context.reportVersion}`);
  const events = [];
  const calls = [];
  let firstIntegrationIssues = null;
  let priorForCalls = null;
  const baseCall = mockRun ? await mockProvider(context) : dump ? dump.wrap(callFusionGroupProvider) : callFusionGroupProvider;
  // 호출 기록(묶음·모델·토큰)과 1차 회의 초안의 THIN 판정만 곁에서 잰다. 응답은 그대로 통과시킨다.
  const recordingCall = async (env, prompt, options = {}) => {
    const startedAt = Date.now();
    const response = await baseCall(env, prompt, options);
    const groupId = options?.logContext?.sectionGroup || "";
    calls.push({ seq: calls.length + 1, group: groupId, model: response?.model || options.model || "", requestedModel: options.model || "", ok: response?.ok !== false,
      finishReason: response?.finishReason || "", usage: response?.usage || null, maxOutputTokens: options.maxOutputTokens || 0, promptChars: String(prompt || "").length, ms: Date.now() - startedAt });
    if (groupId === "integration" && firstIntegrationIssues === null && response?.ok !== false) {
      try {
        const group = ALL_GROUPS.find((item) => item.id === groupId);
        firstIntegrationIssues = fusionPlan2SoftIssues({ ...(priorForCalls || {}), ...JSON.parse(response.text) }, group, context).map((issue) => issue.code);
      } catch (error) { firstIntegrationIssues = [`parse:${error?.message || error}`]; }
    }
    return response;
  };
  const common = {
    input: sample.input,
    context,
    env: ENV,
    ...(budgetArg ? { budget: budgetArg } : {}),
    requestId: `fusion-live-${index + 1}`,
    onStage: (event) => { events.push({ ...event, at: Date.now() }); },
    providerCall: recordingCall,
  };
  dump?.beginSample({ index: index + 1, label: sample.label, context, input: sample.input });

  console.log(`\n[${index + 1}/${SAMPLES.length}] ${sample.label}`);
  const stageResults = [];
  const attempts = {};
  let prior = null;
  let priorSource = "";
  for (const stage of [1, 2]) {
    const startedAt = Date.now();
    const callsBefore = calls.length;
    const groups = stage === 1 ? STAGE_ONE_GROUPS : STAGE_TWO_GROUPS;
    let outcome;
    let reentries = 0;
    try {
      // 🔴 운영 라우트와 같은 재진입만 한다 — 새 재시도 루프가 아니다. 체크포인트 경로는 요청당 묶음 수가
      //    제한되고(계획을 기다리는 묶음은 다음 요청에서 돈다), 라우트는 같은 주문을 pendingGroups 가 빌 때까지
      //    다시 부른다. 묶음별 시도 한도는 파이프라인의 attemptLimit(onAttempt 누계)가 그대로 지키고,
      //    파이프라인이 automaticRetryAllowed=false 를 내면 즉시 멈춘다. 안전 상한은 eval 과 같은 14회.
      let checkpointed = prior || {};
      for (let wave = 0; wave < 14; wave++) {
        outcome = await generateFusionFortuneWithRealLLM({ ...common, stage, priorResult: checkpointed, priorGenerationSource: priorSource,
          priorSnapshot: { attempts: { ...attempts } },
          onCheckpoint: async (result) => { checkpointed = { ...checkpointed, ...result }; },
          onAttempt: async (id) => { attempts[id] = (attempts[id] || 0) + 1; return attempts[id]; } });
        if (outcome.deliverable !== false || !outcome.automaticRetryAllowed) break;
        checkpointed = { ...checkpointed, ...outcome.result };
        reentries += 1;
      }
    } catch (error) {
      failures.push(`[${sample.label}] ${stage}단계 예외 — ${error?.code || error?.message || error}`);
      break;
    }
    const elapsedMs = Date.now() - startedAt;
    priorForCalls = outcome.result;
    // 🔴 보완 진행 이벤트는 stage="compose" 에 generationStage 로 단계를 싣는다 — stage 로 거르면 0 으로 읽힌다.
    //    체크포인트(유료) 경로의 보완은 다음 재진입의 물결로 돌므로, 한 단계에서 두 번 이상 불린 묶음도 보완으로 센다.
    const stageGroupCalls = calls.slice(callsBefore).reduce((map, call) => map.set(call.group, (map.get(call.group) || 0) + 1), new Map());
    const repaired = [...new Set([
      ...events.filter((event) => event.phase === "repair" && (event.generationStage ?? event.stage) === stage).map((event) => event.group),
      ...[...stageGroupCalls].filter(([, count]) => count > 1).map(([group]) => group),
    ])].filter(Boolean);
    const chars = countFusionReportBodyChars(outcome.result);
    stageResults.push({ stage, outcome, elapsedMs, repaired, chars, reentries, stageCalls: calls.length - callsBefore });
    prior = outcome.result;
    priorSource = outcome.generationSource;

    const detail = groups.map((group) => `${group.id} ${won(groupChars(outcome.result, group))}/${won(group.targetChars)}`).join(" · ");
    console.log(`  ${stage}단계 ${groups.length}묶음 · ${(elapsedMs / 1000).toFixed(1)}초 · 호출 ${calls.length - callsBefore}회 · 재진입 ${reentries}회 · 보완 ${repaired.length}회 · ${outcome.generationSource} · 누적 ${won(chars)}자`);
    console.log(`    ${detail}`);
    if (elapsedMs > STAGE_DEADLINE_MS) failures.push(`[${sample.label}] ${stage}단계 ${(elapsedMs / 1000).toFixed(1)}초 — 예산 ${STAGE_DEADLINE_MS / 1000}초 초과`);
    if (outcome.generationSource !== "gemini") {
      failures.push(`[${sample.label}] ${stage}단계 물타기 — generationSource=${outcome.generationSource}`);
      // 🔴 두 원인을 섞지 말 것 — context_fallback 은 "호출 자체가 안 됐다"(키·모델 설정),
      //    gemini_partial 은 "호출은 됐는데 묶음이 검증에 걸렸다"(프롬프트 준수)로 다음 행동이 다르다.
      if (outcome.generationSource === "context_fallback") {
        // 키·모델 설정은 샘플이 달라도 같으므로, 남은 샘플은 실패할 호출만 더 태운다.
        aborted = "실호출이 한 묶음도 성사되지 않았습니다 — 키·모델 설정을 먼저 확인하세요(폴백이 결과를 채워 화면상 분량은 정상으로 보입니다).";
        break;
      }
      // 🔴 대표 1건만 돌 때는 여기서 멈춘다 — 답하려던 질문("모델이 목표 분량을 채우는가")이
      //    이미 답할 수 없어졌으므로 나머지 호출은 낭비다.
      // 🔴 조합 커버리지 모드(--samples>1)에서는 멈추지 않는다. 묶음 폴백은 조합마다 갈리는
      //    결과 그 자체라, 첫 조합에서 끊으면 확인하려던 나머지 조합이 통째로 안 돌아간다.
      if (SAMPLES.length === 1) {
        aborted = "실호출은 됐지만 일부 묶음이 검증에 걸려 결정론 폴백으로 대체됐습니다 — 위 [fusion-fortune-llm-metric] 의 fallbackGroups 와 [fusion-fortune-group-failed] 의 issue 를 보세요.";
        break;
      }
    }
  }
  const last = stageResults[stageResults.length - 1];
  const chapters = chapterRows(last?.outcome?.result, context);
  if (chapters.length) {
    console.log("    장별 목표/실제: " + chapters.map((row) => `${row.key} ${won(row.chars)}/${won(row.target)}(${row.pct}%)`).join(" · "));
  }
  if (outBase) {
    books.push({ label: sample.label, input: sample.input, mock: mockRun, budget: budgetArg || "interactive", councilVersion: context.councilVersion || "", calls, firstIntegrationIssues, chapters,
      stages: stageResults.map(({ stage, outcome, elapsedMs, repaired, chars, reentries, stageCalls }) => ({ stage, elapsedMs, repaired, chars, reentries, stageCalls, generationSource: outcome.generationSource,
        deliverable: outcome.deliverable, providerCalls: outcome.providerCalls, qualityTier: outcome.qualityTier || "", qualityIssues: outcome.qualityIssues || [] })),
      result: last?.outcome?.result || null });
  }
  if (aborted) break;

  if (!last || last.stage !== 2) continue;
  const tier = last.outcome.qualityTier;
  const issues = last.outcome.qualityIssues || [];
  console.log(`  최종 ${won(last.chars)}자 · 등급 ${tier}${issues.length ? ` · 사유 ${issues.join(",")}` : ""}`);
  const totalFloor = totalFloorFor(last.outcome.result);
  if (last.chars < totalFloor) failures.push(`[${sample.label}] 최종 ${won(last.chars)}자 — 하한 ${won(totalFloor)}자 미달`);
  if (tier !== "full") failures.push(`[${sample.label}] 등급 ${tier} — 강등 사유 ${issues.join(",") || "(없음)"}`);
  rows.push({ label: sample.label, chars: last.chars, tier, seconds: stageResults.map((row) => (row.elapsedMs / 1000).toFixed(1)).join("+") });
}

console.log("\n[fusion-live] 요약");
for (const row of rows) console.log(`  ${row.label} — ${won(row.chars)}자 · ${row.tier} · ${row.seconds}초`);
console.log(`  측정일 ${new Date().toISOString().slice(0, 10)} · 재현: node scripts/verify-fusion-fortune-live.mjs --live`);

if (dump) {
  const dumped = await dump.finish({ command: `node --env-file=.env.local scripts/verify-fusion-fortune-live.mjs --live --dump` });
  console.log(`\n[fusion-live] 덤프 ${dumped.records.length}회 → ${dumped.dir}`);
  for (const record of dumped.failed || []) {
    const worst = record.keys.filter((key) => key.minChars !== null).sort((a, b) => (a.shortfall ?? 0) - (b.shortfall ?? 0))[0];
    console.log(`  탈락 ${record.group} ${record.waveLabel} — ${record.verdict?.detail ? `${record.verdict.issue}(${record.verdict.detail})` : record.verdict?.issue}${worst ? ` · ${worst.key} ${worst.chars}/${worst.minChars}자 kp${worst.keyPoints ?? "-"}` : ""} → ${record.name}.txt`);
  }
}

if (outBase) {
  await mkdir(path.dirname(path.resolve(outBase)), { recursive: true });
  const payload = { generatedAt: new Date().toISOString(), mode: mockRun ? "mock" : "live", councilV3, command: process.argv.slice(1).join(" "), books, qualityReports, failures, aborted };
  await writeFile(`${outBase}.json`, JSON.stringify(payload, null, 1));
  await writeFile(`${outBase}.md`, renderFusionMarkdown(payload));
  console.log(`\n[fusion-live] 산출물 → ${path.resolve(`${outBase}.json`)} · ${path.resolve(`${outBase}.md`)}`);
}

/** 장별 목표(premiumTargetsFor) 대비 실제 본문 글자 수. finalVerdict 는 rationale 이 본문이다. */
function chapterRows(result, context) {
  if (!result) return [];
  const targets = premiumTargetsFor(context);
  return Object.entries(targets).map(([key, target]) => {
    const value = result[key];
    const chars = key === "finalVerdict" ? String(value?.rationale || "").length : typeof value === "string" ? value.length : String(value?.content || "").length;
    return { key, target, chars, pct: target ? Math.round((chars / target) * 100) : 0 };
  }).filter((row) => row.chars > 0 || result[row.key] !== undefined);
}

function sectionText(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return [value.title ? `**${value.title}**` : "", value.content || value.rationale || "", Array.isArray(value.keyPoints) && value.keyPoints.length ? `- 핵심: ${value.keyPoints.join(" / ")}` : ""].filter(Boolean).join("\n\n");
  return "";
}

/** 사용자 검수용 — 장 전문·회의·근거층 요약·교정 보고·THIN·호출/토큰을 한 파일에 생략 없이 적는다. */
function renderFusionMarkdown(payload) {
  const out = [`# 초융합${payload.councilV3 ? " v3(마스터 회의)" : ""} ${payload.mode === "mock" ? "mock 드라이런" : "실호출"} 결과`, "",
    `- 생성: ${payload.generatedAt} · 명령: \`node ${payload.command}\``, `- 실패: ${payload.failures.length ? payload.failures.join(" / ") : "없음"}${payload.aborted ? ` · 중단: ${payload.aborted}` : ""}`, ""];
  for (const book of payload.books) {
    const total = book.calls.reduce((a, c) => ({ input: a.input + (Number(c.usage?.inputTokens) || 0), output: a.output + (Number(c.usage?.outputTokens) || 0), thinking: a.thinking + (Number(c.usage?.thinkingTokens) || 0), cached: a.cached + (Number(c.usage?.cachedInputTokens) || 0) }), { input: 0, output: 0, thinking: 0, cached: 0 });
    out.push(`## ${book.label}`, "", `- councilVersion: ${book.councilVersion || "(없음)"}`,
      `- 단계: ${book.stages.map((s) => `${s.stage}단계 ${s.generationSource}/${s.deliverable ? "배달" : "미배달"} ${s.chars}자 ${(s.elapsedMs / 1000).toFixed(1)}초 호출 ${s.stageCalls}회(재진입 ${s.reentries})${s.qualityTier ? ` 등급 ${s.qualityTier}` : ""}${s.qualityIssues.length ? ` 사유 ${s.qualityIssues.join(",")}` : ""}`).join(" · ")}`,
      `- 1차 회의 초안 판정(THIN): ${book.firstIntegrationIssues === null ? "integration 호출 없음" : book.firstIntegrationIssues.includes("COUNCIL_DEBATE_THIN") ? "COUNCIL_DEBATE_THIN" : `통과 (${book.firstIntegrationIssues.join(",") || "이슈 없음"})`}`,
      `- 호출 ${book.calls.length}회 (Pro ${book.calls.filter((c) => /pro/.test(c.model)).length} · Flash ${book.calls.filter((c) => !/pro/.test(c.model)).length}) · 토큰 입력 ${total.input} (캐시 ${total.cached}) · 출력 ${total.output} · thinking ${total.thinking}`, "",
      "| # | 묶음 | 모델 | ok | finish | 입력 | 출력 | thinking | maxOut | ms |", "|---|---|---|---|---|---|---|---|---|---|",
      ...book.calls.map((c) => `| ${c.seq} | ${c.group} | ${c.model} | ${c.ok ? "Y" : "N"} | ${c.finishReason} | ${c.usage?.inputTokens ?? ""} | ${c.usage?.outputTokens ?? ""} | ${c.usage?.thinkingTokens ?? ""} | ${c.maxOutputTokens} | ${c.ms} |`), "",
      `- 예산 프로필: ${book.budget || "interactive"}`, "", "| 장 | 목표 | 실제 | 비율 |", "|---|---|---|---|",
      ...(book.chapters || []).map((row) => `| ${row.key} | ${row.target} | ${row.chars} | ${row.pct}% |`),
      `| 합계 | ${(book.chapters || []).reduce((a, r) => a + r.target, 0)} | ${(book.chapters || []).reduce((a, r) => a + r.chars, 0)} | |`, "");
    const result = book.result || {};
    const council = result.council;
    if (council) {
      out.push("### 마스터 회의", "", ...(council.turns || []).map((t) => `- **${COUNCIL_SPEAKER_NAMES[t.speaker] || t.speaker}**${t.domain ? ` [${t.domain}]` : ""}: ${t.line}${(t.evidenceIds || []).length ? ` _(근거 ${t.evidenceIds.join(", ")})_` : ""}`), "",
        `**합의**: ${council.consensus || "(없음)"}`, "", "**갈림**:", ...((council.split || []).length ? council.split.map((s) => `- ${s.domain}: ${s.summary}${s.criterion ? ` — 가르는 기준: ${s.criterion}` : ""}`) : ["- 없음"]), "");
    }
    const evidence = result.councilEvidence;
    if (evidence) {
      const domains = Object.entries(evidence.matrix?.domains || {}).map(([d, e]) => `${d}:${e?.status || "?"}`).join(", ");
      out.push("### 회의 근거층 요약 (councilEvidence)", "", `- 소견 ${(evidence.opinions || []).length}개 · 시기 행 ${(evidence.timingRows || []).length}개 · 동조/엇갈림 구간 ${(evidence.zones || []).length}개`,
        `- 영역 판정: ${domains || "(없음)"}`, `- 시기 계산 상태: ${Object.entries(evidence.timingStatus || {}).map(([s, v]) => `${s}=${v}`).join(", ")}`,
        ...(evidence.zones || []).map((z) => `- 구간 ${z.kind || ""} ${z.domain || ""} ${z.start}~${z.end} (${(z.systems || []).join("+")})`), "");
    }
    out.push("### 장 전문", "");
    for (const [key, value] of Object.entries(result)) {
      if (["council", "councilEvidence", "visualization", "evidenceCrossCheck", "expertMeta"].includes(key)) continue;
      const text = sectionText(value);
      if (text) out.push(`#### ${key}`, "", text, "");
      else if (value && typeof value === "object") out.push(`#### ${key}`, "", "```json", JSON.stringify(value, null, 1), "```", "");
    }
  }
  out.push("## 교정 보고 (fusion-council-quality)", "", ...(payload.qualityReports.length ? payload.qualityReports.map((r) => `\`\`\`json\n${JSON.stringify(r, null, 1)}\n\`\`\``) : ["교정 없음(또는 v3 아님)"]), "");
  return out.join("\n");
}

if (failures.length) {
  console.error("\n[fusion-live] FAIL");
  if (aborted) console.error(`  🔴 중단 — ${aborted}`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`\nPASS verify:fusion-fortune-live — ${rows.length}건 모두 ≥${won(FUSION_FORTUNE_LENGTH.total.min)}자 · 강등 0 · 단계당 ${STAGE_DEADLINE_MS / 1000}초 안 · 물타기 0`);
