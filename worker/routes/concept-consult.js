// 컨셉 상담 공통 라우트. 상품 정의(lib/concept-consult/registry.mjs) 하나로 근거 추출 → 장별 생성 → 후속 질문을 돌린다.
// 설계: docs/plans/concept-consult/02-framework.md 6·8절. 등록되지 않은 상품은 404 다.
// 판매 플래그 CONCEPT_CONSULT_V1 이 닫히면 맛보기와 새 상담만 404 다. 이미 산 상담의 생성 재개·재열람·이어 묻기는 계속 연다.
// 생성·멱등·재시도·환불 판정은 서술 엔진(runPaidNarrativeDelivery)에 맡기고, 결제 확인은 기존 requirePremiumReportAccess 를 쓴다.
import { HttpError, getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson, cookieValue } from "../lib/http.js";
import { callGeminiText } from "../lib/gemini.js";
import { requireAuth } from "../lib/auth.js";
import { requirePremiumReportAccess } from "../lib/access-control.js";
import { withPdfFastDbEnv } from "../lib/pdf-runtime.js";
import { runPaidNarrativeDelivery } from "../lib/paid-narrative-delivery.js";
import { hasPaidNarrativeIntent } from "../lib/paid-narrative-intent.js";
import { narrativePriorDigest, parseNarrativeResponse, stripNarrativeHeadings } from "../lib/paid-narrative-candidate.js";
import { clampSyncLlmTimeoutMs } from "../lib/sync-llm-timeout.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { buildConceptEvidence, buildConceptPreviewFacts } from "../lib/concept-consult/evidence/index.js";
import { normalizeEgyptDraw } from "../lib/concept-consult/evidence/egypt.js";
import { CHARM_TAIL_RULE, charmTailRule } from "../lib/concept-consult/rules/charm-tail.js";
import { ORACLE_VERDICT_RULE, oracleVerdictRule } from "../lib/concept-consult/rules/oracle-verdict.js";
import { REUNION_VERDICT_RULE, reunionVerdictRule } from "../lib/concept-consult/rules/reunion-verdict.js";
import { CONTACT_WINDOWS_RULE, contactWindowsRule } from "../lib/concept-consult/rules/contact-windows.js";
import { BOWL_TYPE_RULE, bowlTypeRule } from "../lib/concept-consult/rules/bowl-type.js";
import { WEALTH_WINDOWS_RULE, wealthWindowsRule } from "../lib/concept-consult/rules/wealth-windows.js";
import { WEALTH_CAUTION_YEARS_RULE, wealthCautionYearsRule } from "../lib/concept-consult/rules/wealth-caution-years.js";
import { SPOUSE_TYPE_RULE, spouseTypeRule } from "../lib/concept-consult/rules/spouse-type.js";
import { MARRIAGE_WINDOWS_RULE, marriageWindowsRule } from "../lib/concept-consult/rules/marriage-windows.js";
import { MARRIAGE_CAUTION_YEARS_RULE, marriageCautionYearsRule } from "../lib/concept-consult/rules/marriage-caution-years.js";
import { SAJU_TIER_RULE, sajuTierRule } from "../lib/concept-consult/rules/saju-tier.js";
import { SUCCESS_PATH_RULE, successPathRule } from "../lib/concept-consult/rules/success-path.js";
import { SUCCESS_WINDOWS_RULE, TIER_WINDOWS_RULE, successWindowsRule, tierWindowsRule } from "../lib/concept-consult/rules/tier-windows.js";
import { CRUSH_STAGE_RULE, crushStageRule } from "../lib/concept-consult/rules/crush-stage.js";
import { SLUMP_VERDICT_RULE, slumpVerdictRule } from "../lib/concept-consult/rules/slump-verdict.js";
import { NOBLE_TYPE_RULE, nobleTypeRule } from "../lib/concept-consult/rules/noble-type.js";
import { NOBLE_WINDOWS_RULE, nobleWindowsRule } from "../lib/concept-consult/rules/noble-windows.js";
import { appendQuestionFit } from "../lib/question-fit.js";
import { conceptQuestionSafety } from "../lib/concept-consult/question-safety.js";
import {
  buildConceptChapterTask, buildConceptSystemPrompt, conceptChapterOutput, conceptExtendPrompt, conceptExtraCount, conceptParagraphCount,
  conceptPracticeText, conceptRepairNote, conceptResponseSchema, isConceptActionChapter, extendConceptDraft, isCutConceptResponse, joinConceptParagraphs,
} from "../lib/concept-consult/prompt.js";
import { countPaidReportBodyChars } from "../lib/paid-report-quality.js";
import { checkConceptChapter, repairBudget } from "../lib/concept-consult/quality.js";
import { conceptFollowupRoute } from "../lib/concept-consult/followup.js";
import { conceptFeatureKey, conceptInputs, getConceptProduct, isConceptSaleOpen, listConceptProducts } from "../../lib/concept-consult/registry.mjs";
import { chapterBudgets, followUpLimit } from "../../lib/concept-consult/tiers.mjs";
import { toAiLocale } from "../../lib/i18n/ai-locale.js";
import koConcept from "../../public/i18n/ko/concept.json" with { type: "json" };

const ROUTE_PREFIX = "/api/concept-consult";
export const CONCEPT_REPORT_TYPE = "conceptConsult";
// 요청당 LLM 천장과 엣지 응답 한도 안에서 한 장을 만든다(기본 사주 궁합과 같은 값).
const PROVIDER_TIMEOUT_MS = clampSyncLlmTimeoutMs(75000);
const MASTER_NAMES = Object.freeze({ yeoni: "연이", neo: "네오", hanbi: "서한비", yun: "윤달", musung: "무성", yeongnyangi: "영냥이" });
// 네오 원문은 영냥이 상담과 함께 쓰는 .ts 하나가 정본이라 필요할 때만 읽는다. 다른 마스터는 undefined 로 두면 프롬프트 조립기가 원문을 붙인다.
const masterPersona = async (master) => (master === "neo" ? (await import("../yeongnyangi/prompts/persona/neo.ts")).persona : undefined);
// 결정적 판정 규칙(이름 → 순수 함수). 결과 id 는 규칙 이름과 같다.
export const CONCEPT_RULES = Object.freeze({
  [CHARM_TAIL_RULE]: charmTailRule,
  [ORACLE_VERDICT_RULE]: oracleVerdictRule,
  [REUNION_VERDICT_RULE]: reunionVerdictRule,
  [CONTACT_WINDOWS_RULE]: contactWindowsRule,
  [BOWL_TYPE_RULE]: bowlTypeRule,
  [WEALTH_WINDOWS_RULE]: wealthWindowsRule,
  [WEALTH_CAUTION_YEARS_RULE]: wealthCautionYearsRule,
  [SPOUSE_TYPE_RULE]: spouseTypeRule,
  [MARRIAGE_WINDOWS_RULE]: marriageWindowsRule,
  [MARRIAGE_CAUTION_YEARS_RULE]: marriageCautionYearsRule,
  [SAJU_TIER_RULE]: sajuTierRule,
  [TIER_WINDOWS_RULE]: tierWindowsRule,
  [SUCCESS_PATH_RULE]: successPathRule,
  [SUCCESS_WINDOWS_RULE]: successWindowsRule,
  [CRUSH_STAGE_RULE]: crushStageRule,
  [SLUMP_VERDICT_RULE]: slumpVerdictRule,
  [NOBLE_TYPE_RULE]: nobleTypeRule,
  [NOBLE_WINDOWS_RULE]: nobleWindowsRule,
});
// 직접 적는 고민은 넉넉히 받아 두고, 근거 추출기가 상품 한도로 다시 자른다.
const QUESTION_INPUT_MAX = 1000;
const clean = (value) => String(value || "").trim();
const isMockAi = (ai) => Boolean(ai?.isMock) || /mock/i.test(`${ai?.provider || ""} ${ai?.model || ""}`);
const kstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);

// 명식 입력. 태어난 시간은 기본으로 몰라도 진행한다. who 는 오류 문구 앞에 붙는 사람 이름이다(상대 입력일 때 "상대").
function normalizeProfile(profile, { gender: needsGender = true, time: needsTime = false, who = "" } = {}) {
  const source = profile && typeof profile === "object" ? profile : {};
  const birthDate = clean(source.birthDate);
  const birthTime = clean(source.birthTime);
  const bad = (message) => { throw new HttpError(400, who ? `${who}의 ${message}` : message, { code: "PROFILE_INVALID" }); };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(Date.parse(`${birthDate}T00:00:00Z`))) bad("생년월일을 확인해 주세요.");
  if (birthTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) bad("태어난 시간을 확인해 주세요.");
  const calendarType = clean(source.calendarType || source.calendar) || "solar";
  if (!["solar", "lunar"].includes(calendarType)) bad("양력·음력을 확인해 주세요.");
  const rawGender = clean(source.gender);
  const gender = ["male", "female"].includes(rawGender) ? rawGender : "";
  if (needsGender && !gender) bad("성별을 확인해 주세요.");
  const hasBirthTime = Boolean(birthTime) && source.birthTimeUnknown !== true && source.hasBirthTime !== false;
  if (needsTime && !hasBirthTime) bad("태어난 시간이 있어야 볼 수 있는 상담이에요. 태어난 시간을 넣어 주세요.");
  return { birthDate, birthTime: hasBirthTime ? birthTime : "", hasBirthTime, calendarType, gender,
    birthPlace: clean(source.birthPlace).slice(0, 80), isLeapMonth: source.isLeapMonth === true };
}

// 상품 정의의 engines·inputs 에 맞춰 입력을 만든다. 명식 하나만 받는 상품의 입력 모양은 처음 그대로다(입력 digest 가 바뀌지 않는다).
// 맛보기는 결제 전이라 상대·고민·카드를 받지 않는다.
function conceptInput(product, original, today, { preview = false } = {}) {
  const engines = product.engines || [];
  const input = {
    ...normalizeProfile(original?.profile, {
      // 출생 시각이 없을 때 사주 세 기둥만으로 읽도록 설계된 상품에서만 명반을 생략한다.
      gender: engines.includes("saju") || engines.includes("ziwei"),
      time: engines.includes("ziwei") && product.optionalBirthTime !== true,
    }),
    targetDate: today,
  };
  if (preview) return input;
  const inputs = conceptInputs(product);
  if (inputs.includes("partner")) input.partner = normalizeProfile(original?.partner, { gender: false, who: "상대" });
  if (inputs.includes("question")) {
    const question = (typeof original?.question === "string" ? original.question : "").slice(0, QUESTION_INPUT_MAX);
    // 결제 전에 막는다: 위기 신호와 위험한 방법 요청은 상담으로 받지 않고 안내만 돌려준다.
    const safety = conceptQuestionSafety(question);
    if (safety) throw new HttpError(400, safety, { code: "CONCEPT_QUESTION_SAFETY" });
    input.question = question;
  }
  if (inputs.includes("cards")) input.cards = normalizeEgyptDraw(original?.cards);
  return input;
}

// 추출기가 던진 입력 오류(고민이 비었다·카드가 모자라다)는 400 으로 돌려준다.
const asInputError = (error) => (error?.code === "CONCEPT_INPUT_INVALID" ? new HttpError(400, error.message, { code: error.code }) : error);

// 손님이 화면에서 보는 장 제목(질문)을 지시문에도 그대로 준다. 번역 키의 한국어 원문은 concept.json 하나다.
const chapterTitle = (chapter) => clean(chapter.title)
  || clean(String(chapter.titleKey || "").split(".").reduce((node, key) => node?.[key], koConcept)) || chapter.purpose;

// 결제 전에 부른다. 근거 묶음과 장별 과제를 만들어 실행 기록에 고정하므로 재개·재열람은 다시 계산하지 않는다.
// env 는 엔진 산출법 스위치(숙요 본명숙)를 고르는 데만 쓴다. 의도 등록과 생성이 같은 env 를 넘겨 같은 근거가 나오게 한다.
export async function seedConceptConsult(product, original, { today = kstToday(), rules = CONCEPT_RULES, env = {}, loaders = {} } = {}) {
  let input, evidence;
  try {
    input = conceptInput(product, original, today);
    evidence = await buildConceptEvidence({ product, input, rules, env, loaders });
  } catch (error) { throw asInputError(error); }
  const budgets = chapterBudgets(product);
  // 직접 적은 고민이 있으면 정합 계약을 장마다 붙인다. 직답은 정의가 지목한 한 장(questionOwner)이 맡는다.
  const question = clean(input.question);
  const owner = question ? product.chapters.find((chapter) => chapter.id === product.questionOwner) : null;
  const tasks = product.chapters.map((chapter, index) => {
    const title = chapterTitle(chapter);
    const prompt = buildConceptChapterTask({ product, chapter, chapterTitle: title, budget: budgets[index], evidence, today });
    return { id: chapter.id, title, titleKey: chapter.titleKey, evidence: [...chapter.evidence],
      minChars: budgets[index].minChars, targetChars: budgets[index].targetChars, actions: isConceptActionChapter(chapter), closing: chapter.closing || "",
      prompt: owner ? appendQuestionFit(prompt, {
        service: "concept-consult", question, locale: "ko", includeQuestion: true,
        owner: chapter === owner ? "이번 장" : `다른 장(${chapterTitle(owner)}) — 이번 장은 제 역할만 한다`,
      }) : prompt };
  });
  return {
    input, tasks, conceptEvidence: evidence,
    product: { id: product.id, brand: product.brand, master: product.master, tier: product.tier },
    systemPrompt: buildConceptSystemPrompt({ product, masterName: MASTER_NAMES[product.master] || product.master, persona: await masterPersona(product.master) }),
    repairLimit: repairBudget(product), followUpLimit: followUpLimit(product),
    minBodyChars: tasks.reduce((sum, task) => sum + task.minChars, 0),
  };
}

// 첫 시도와 잘린 초안은 장 전체를 새로 받고, 분량만 모자란 초안은 새 문단만 받아 잇고, 나머지는 초안을 고쳐 쓰게 한다.
async function generateChapter(env, task, state, draft) {
  const issues = (draft && state.conceptIssues?.[task.id]) || [];
  const cut = issues.some((issue) => issue.kind === "cut");
  const extend = !cut && issues.length > 0 && issues.every((issue) => issue.kind === "length");
  const count = extend ? conceptExtraCount(task.targetChars - countPaidReportBodyChars(draft)) : conceptParagraphCount(task.targetChars, task);
  const repair = draft && !cut && !extend ? `\n${conceptRepairNote(draft, issues)}` : "";
  const output = extend ? conceptExtendPrompt(draft, count, task) : conceptChapterOutput(task.targetChars, task);
  const prompt = `${task.prompt}${repair}${narrativePriorDigest(state, task)}\n${output}`;
  const ai = await callGeminiText(env, prompt, {
    systemPrompt: state.systemPrompt, taskType: "concept-consult", locale: toAiLocale(state.locale), temperature: 0.55,
    // 출력 토큰은 목표 상한의 두 배에 머리말 여유를 더한다(분량을 올리면 여유도 같이 는다).
    maxOutputTokens: Math.min(16384, Math.max(4096, Math.ceil(task.targetChars * 3) + 1024)),
    thinkingBudget: 0, timeoutMs: PROVIDER_TIMEOUT_MS, fallbackToWorkersAI: false,
    responseMimeType: "application/json", responseSchema: conceptResponseSchema(count),
  });
  // 연습용 응답은 스테이징에서만 연습용 글로 바꿔 받는다. 그래야 스테이징 결제가 결과 화면까지 이어진다.
  if (ai?.ok && isMockAi(ai) && isStagingLlmMockEnabled(env)) return { body: conceptPracticeText(task.title), cut: false };
  if (!ai?.ok || isMockAi(ai)) return null;
  const parsed = parseNarrativeResponse(joinConceptParagraphs(ai.text), state.evidenceHash);
  const body = parsed?.body || (/^\s*[\[{]/.test(ai.text || "") ? "" : clean(ai.text));
  if (!body) return null;
  const text = stripNarrativeHeadings(body);
  return extend ? { body: extendConceptDraft(draft, text), cut: false } : { body: text, cut: isCutConceptResponse(ai.text) };
}

// 서버 재개(cron)와 라우트가 같은 produce·render 를 쓴다. 장·분량·근거는 실행 기록에 고정된 값을 읽는다.
export function conceptNarrativeAdapter(env) {
  return {
    reportType: CONCEPT_REPORT_TYPE,
    // 한 요청에 한 장. 1차 시도가 품질 검사에 걸리면 교정한 초안을 state.conceptDrafts 에 맡기고 null 을 돌려
    // 엔진의 2차(마지막) 시도로 한 번 보강한다. 보강은 상담 전체로 repairLimit 까지만 하고, 그 뒤와 마지막 시도는
    // 검사 결과와 무관하게 가진 것 중 나은 본문을 낸다(분량 미달만으로 결과를 거부하지 않는다).
    produce: async (task, state, { finalAttempt = false } = {}) => {
      const draft = state.conceptDrafts?.[task.id] || null;
      const prior = Object.entries(state.parts || {}).filter(([id, text]) => id !== task.id && typeof text === "string").map(([, text]) => text);
      const check = ({ body, cut } = {}) => {
        if (!body) return null;
        const checked = checkConceptChapter({ body, chapter: { id: task.id, evidence: task.evidence }, budget: task, evidence: state.conceptEvidence, prior });
        return cut ? { ...checked, ok: false, issues: [...checked.issues, { kind: "cut", detail: "" }] } : checked;
      };
      let fresh = null;
      try { fresh = check(await generateChapter(env, task, state, draft) || {}); } catch { fresh = null; }
      const accept = (checked) => ({ evidenceHash: state.evidenceHash, body: checked.body });
      if (fresh?.ok) return accept(fresh);
      const used = Number(state.conceptRepairs) || 0;
      if (fresh && !finalAttempt && !draft && used < (Number(state.repairLimit) || 0)) {
        state.conceptDrafts = { ...state.conceptDrafts, [task.id]: fresh.body };
        state.conceptIssues = { ...state.conceptIssues, [task.id]: fresh.issues };
        state.conceptRepairs = used + 1;
        return null;
      }
      const saved = check({ body: draft, cut: state.conceptIssues?.[task.id]?.some((issue) => issue.kind === "cut") });
      const best = [fresh, saved].filter(Boolean).sort((a, b) => a.issues.length - b.issues.length || b.body.length - a.body.length)[0];
      return best ? accept(best) : null;
    },
    render: (state) => ({
      schema: "concept-result-v1",
      product: state.product,
      chapters: state.tasks.map((task) => ({ id: task.id, titleKey: task.titleKey, body: state.parts?.[task.id] || "" })),
      evidence: { facts: state.conceptEvidence.facts, derived: state.conceptEvidence.derived, timing: state.conceptEvidence.timing, unknown: state.conceptEvidence.unknown },
      followUps: { limit: Number(state.followUpLimit) || 0 },
    }),
  };
}

async function handleGenerate(request, env, product) {
  const featureKey = conceptFeatureKey(product.id);
  const body = request.method === "POST" ? await readJson(request) : {};
  const auth = await requireAuth(request, env);
  // 판매가 닫힌 동안에는 이미 시작한 상담(결제 대기·생성 기록)만 이어 간다. 결제 여부는 아래 verify 가 따로 확인한다.
  if (request.method === "POST" && !body.resumeResultId && !isConceptSaleOpen(env, product.id)
    && !await hasPaidNarrativeIntent(env, { userId: auth.userId, featureKey, requestId: body.requestId })) return notFound();
  // 새 요청은 결제를 확인하기 전에 입력과 근거를 먼저 만든다. 여기서 실패하면 결제·차감에 닿지 않는다.
  const prepared = request.method === "POST" && !body.resumeResultId ? await seedConceptConsult(product, body, { env }) : null;
  return runPaidNarrativeDelivery(request, env, auth, body, {
    ...conceptNarrativeAdapter(env),
    featureKey,
    timeoutMs: PROVIDER_TIMEOUT_MS,
    verify: async (original) => {
      const access = await requirePremiumReportAccess(withPdfFastDbEnv(env), auth.userId, CONCEPT_REPORT_TYPE, {
        ...original,
        featureKey,
        reportType: CONCEPT_REPORT_TYPE,
        premiumAccessToken: clean(request.headers.get("x-premium-access-token") || original.premiumAccessToken || cookieValue(request, "cd_premium_access")) || undefined,
        _accessRoute: `${ROUTE_PREFIX}/${product.id}`,
      });
      if (!access?.ok) throw new HttpError(Number(access?.status || 402), "결제 확인이 필요합니다.", { code: access?.code || "PAYMENT_REQUIRED" });
      return { transactionId: access.matchedTransactionId };
    },
    seed: async (original) => prepared || seedConceptConsult(product, original, { env }),
  });
}

async function handleFollowup(request, env, product) {
  const auth = await requireAuth(request, env);
  const body = request.method === "POST" ? await readJson(request) : null;
  const resultId = request.method === "POST" ? body?.resultId : new URL(request.url).searchParams.get("resultId");
  return conceptFollowupRoute(env, auth.userId, {
    product, featureKey: conceptFeatureKey(product.id), masterName: MASTER_NAMES[product.master] || product.master,
    persona: await masterPersona(product.master), limit: followUpLimit(product), resultId, body,
  });
}

// 맛보기: 로그인한 사람에게 정의의 preview.facts 만 계산해 준다. 결제·LLM·저장이 없다.
async function handlePreview(request, env, product) {
  if (!isConceptSaleOpen(env, product.id)) return notFound();
  if (request.method !== "POST") return methodNotAllowed();
  await requireAuth(request, env);
  const body = await readJson(request);
  try {
    const input = conceptInput(product, body, kstToday(), { preview: true });
    return json({ ok: true, facts: await buildConceptPreviewFacts({ product, input, env }) });
  } catch (error) { throw asInputError(error); }
}

// 진열대가 살 수 있는 상담만 보이도록 지금 파는 상품 id 를 알려 준다. 로그인·DB 를 쓰지 않는다.
function handleStatus(request, env) {
  if (request.method !== "GET") return methodNotAllowed();
  const open = listConceptProducts().map((product) => product.id).filter((id) => isConceptSaleOpen(env, id));
  return json({ ok: true, open }, { headers: { "cache-control": "public, max-age=60" } });
}

export async function handleConceptConsultRoutes(request, env = {}) {
  try {
    const path = getRoutePath(request, ROUTE_PREFIX);
    if (/^\/status\/?$/.test(path)) return await handleStatus(request, env);
    const match = path.match(/^\/([a-z][a-z0-9-]{0,63})(\/followup|\/preview)?\/?$/);
    const product = match ? getConceptProduct(match[1]) : null;
    if (!product) return notFound();
    if (!["POST", "GET"].includes(request.method)) return methodNotAllowed();
    if (match[2] === "/preview") return await handlePreview(request, env, product);
    return match[2] ? await handleFollowup(request, env, product) : await handleGenerate(request, env, product);
  } catch (error) {
    if (error.code === "RESULT_STORAGE_UNAVAILABLE") return json({ ok: false, retryable: true, reason: error.code, resultId: error.resultId }, { status: 503 });
    return handleRouteError(error, { request, env });
  }
}
