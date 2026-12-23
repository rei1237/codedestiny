// 컨셉 상담 공통 라우트. 상품 정의(lib/concept-consult/registry.mjs) 하나로 근거 추출 → 장별 생성 → 후속 질문을 돌린다.
// 설계: docs/plans/concept-consult/02-framework.md 6·8절. 플래그 CONCEPT_CONSULT_V1 이 꺼졌거나 등록되지 않은 상품은 404 다.
// 생성·멱등·재시도·환불 판정은 서술 엔진(runPaidNarrativeDelivery)에 맡기고, 결제 확인은 기존 requirePremiumReportAccess 를 쓴다.
import { HttpError, getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson, cookieValue } from "../lib/http.js";
import { callGeminiText } from "../lib/gemini.js";
import { requireAuth } from "../lib/auth.js";
import { requirePremiumReportAccess } from "../lib/access-control.js";
import { withPdfFastDbEnv } from "../lib/pdf-runtime.js";
import { runPaidNarrativeDelivery } from "../lib/paid-narrative-delivery.js";
import { NARRATIVE_RESPONSE_SCHEMA, narrativePriorDigest, narrativeRepairTask, parseNarrativeResponse, stripNarrativeHeadings } from "../lib/paid-narrative-candidate.js";
import { clampSyncLlmTimeoutMs } from "../lib/sync-llm-timeout.js";
import { buildSajuAdapter } from "../lib/guardian-fortune/adapters/saju.js";
import { buildSajuConceptEvidence } from "../lib/concept-consult/evidence/saju.js";
import { CHARM_TAIL_RULE, charmTailRule } from "../lib/concept-consult/rules/charm-tail.js";
import { buildConceptChapterTask, buildConceptSystemPrompt } from "../lib/concept-consult/prompt.js";
import { checkConceptChapter, repairBudget } from "../lib/concept-consult/quality.js";
import { conceptFollowupRoute } from "../lib/concept-consult/followup.js";
import { conceptFeatureKey, getConceptProduct, isConceptConsultEnabled } from "../../lib/concept-consult/registry.mjs";
import { chapterBudgets, followUpLimit } from "../../lib/concept-consult/tiers.mjs";
import { toAiLocale } from "../../lib/i18n/ai-locale.js";

const ROUTE_PREFIX = "/api/concept-consult";
export const CONCEPT_REPORT_TYPE = "conceptConsult";
// 요청당 LLM 천장과 엣지 응답 한도 안에서 한 장을 만든다(기본 사주 궁합과 같은 값).
const PROVIDER_TIMEOUT_MS = clampSyncLlmTimeoutMs(75000);
const MASTER_NAMES = Object.freeze({ yeoni: "연이", neo: "네오", hanbi: "서한비", yun: "윤달", musung: "무성", yeongnyangi: "영냥이" });
// 결정적 판정 규칙(이름 → 순수 함수). 결과 id 는 규칙 이름과 같다.
export const CONCEPT_RULES = Object.freeze({ [CHARM_TAIL_RULE]: charmTailRule });
const clean = (value) => String(value || "").trim();
const providerIsLive = (ai) => Boolean(ai?.ok) && !ai.isMock && !/mock/i.test(`${ai.provider || ""} ${ai.model || ""}`);
const kstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);

// 사주 어댑터 입력. 태어난 시간은 몰라도 진행한다.
function normalizeProfile(profile) {
  const source = profile && typeof profile === "object" ? profile : {};
  const birthDate = clean(source.birthDate);
  const birthTime = clean(source.birthTime);
  const bad = (message) => { throw new HttpError(400, message, { code: "PROFILE_INVALID" }); };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(Date.parse(`${birthDate}T00:00:00Z`))) bad("생년월일을 확인해 주세요.");
  if (birthTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) bad("태어난 시간을 확인해 주세요.");
  const calendarType = clean(source.calendarType || source.calendar) || "solar";
  if (!["solar", "lunar"].includes(calendarType)) bad("양력·음력을 확인해 주세요.");
  const gender = clean(source.gender);
  if (!["male", "female"].includes(gender)) bad("성별을 확인해 주세요.");
  const hasBirthTime = Boolean(birthTime) && source.birthTimeUnknown !== true && source.hasBirthTime !== false;
  return { birthDate, birthTime: hasBirthTime ? birthTime : "", hasBirthTime, calendarType, gender,
    birthPlace: clean(source.birthPlace).slice(0, 80), isLeapMonth: source.isLeapMonth === true };
}

// 결제 전에 부른다. 근거 묶음과 장별 과제를 만들어 실행 기록에 고정하므로 재개·재열람은 다시 계산하지 않는다.
export async function seedConceptConsult(product, original, { today = kstToday(), rules = CONCEPT_RULES } = {}) {
  const input = { ...normalizeProfile(original?.profile), targetDate: today };
  const adapterResult = await buildSajuAdapter({ ...input, topic: "daily" });
  const evidence = buildSajuConceptEvidence({ product, input, adapterResult, rules });
  const budgets = chapterBudgets(product);
  const tasks = product.chapters.map((chapter, index) => {
    // 장 제목 번역 키는 화면이 푼다. 지시문에는 정의의 purpose 를 쓴다.
    const title = clean(chapter.title) || chapter.purpose;
    return { id: chapter.id, title, titleKey: chapter.titleKey, evidence: [...chapter.evidence],
      minChars: budgets[index].minChars, targetChars: budgets[index].targetChars,
      prompt: buildConceptChapterTask({ product, chapter, chapterTitle: title, budget: budgets[index], evidence }) };
  });
  return {
    input, tasks, conceptEvidence: evidence,
    product: { id: product.id, brand: product.brand, master: product.master, tier: product.tier },
    systemPrompt: buildConceptSystemPrompt({ product, masterName: MASTER_NAMES[product.master] || product.master }),
    repairLimit: repairBudget(product), followUpLimit: followUpLimit(product),
    minBodyChars: tasks.reduce((sum, task) => sum + task.minChars, 0),
  };
}

async function generateChapter(env, task, state, draft) {
  const scoped = narrativeRepairTask(task, draft);
  const issues = draft && state.conceptIssues?.[task.id]?.length
    ? `\n[보완할 점] ${state.conceptIssues[task.id].map((issue) => issue.kind).join(", ")} — 이 장의 근거 값을 본문에서 직접 짚어 주세요.` : "";
  const prompt = `${scoped.prompt}${issues}${narrativePriorDigest(state, task)}\nJSON {"body":"본문"} 하나만 출력하세요. 본문 목표는 공백 제외 약 ${task.targetChars}자이며 제목·목차·마크다운 없이 짧은 문단으로 나눕니다.`;
  const ai = await callGeminiText(env, prompt, {
    systemPrompt: state.systemPrompt, taskType: "concept-consult", locale: toAiLocale(state.locale), temperature: 0.55,
    // 출력 토큰은 목표 상한의 두 배에 머리말 여유를 더한다(분량을 올리면 여유도 같이 는다).
    maxOutputTokens: Math.min(16384, Math.max(4096, Math.ceil(task.targetChars * 3) + 1024)),
    thinkingBudget: 0, timeoutMs: PROVIDER_TIMEOUT_MS, fallbackToWorkersAI: false,
    responseMimeType: "application/json", responseSchema: NARRATIVE_RESPONSE_SCHEMA,
  });
  if (!providerIsLive(ai)) return null;
  const parsed = parseNarrativeResponse(ai.text, state.evidenceHash);
  const body = parsed?.body || (/^\s*[\[{]/.test(ai.text || "") ? "" : clean(ai.text));
  return body ? stripNarrativeHeadings(body) : null;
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
      const check = (body) => (body ? checkConceptChapter({ body, chapter: { id: task.id, evidence: task.evidence }, budget: task, evidence: state.conceptEvidence }) : null);
      let fresh = null;
      try { fresh = check(await generateChapter(env, task, state, draft)); } catch { fresh = null; }
      const accept = (checked) => ({ evidenceHash: state.evidenceHash, body: checked.body });
      if (fresh?.ok) return accept(fresh);
      const used = Number(state.conceptRepairs) || 0;
      if (fresh && !finalAttempt && !draft && used < (Number(state.repairLimit) || 0)) {
        state.conceptDrafts = { ...state.conceptDrafts, [task.id]: fresh.body };
        state.conceptIssues = { ...state.conceptIssues, [task.id]: fresh.issues };
        state.conceptRepairs = used + 1;
        return null;
      }
      const prior = check(draft);
      const best = [fresh, prior].filter(Boolean).sort((a, b) => a.issues.length - b.issues.length || b.body.length - a.body.length)[0];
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
  // 새 요청은 결제를 확인하기 전에 입력과 근거를 먼저 만든다. 여기서 실패하면 결제·차감에 닿지 않는다.
  const prepared = request.method === "POST" && !body.resumeResultId ? await seedConceptConsult(product, body) : null;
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
    seed: async (original) => prepared || seedConceptConsult(product, original),
  });
}

async function handleFollowup(request, env, product) {
  const auth = await requireAuth(request, env);
  const body = request.method === "POST" ? await readJson(request) : null;
  const resultId = request.method === "POST" ? body?.resultId : new URL(request.url).searchParams.get("resultId");
  return conceptFollowupRoute(env, auth.userId, {
    product, featureKey: conceptFeatureKey(product.id), masterName: MASTER_NAMES[product.master] || product.master,
    limit: followUpLimit(product), resultId, body,
  });
}

// 맛보기: 로그인한 사람에게 정의의 preview.facts 만 계산해 준다. 결제·LLM·저장이 없다.
async function handlePreview(request, env, product) {
  if (request.method !== "POST") return methodNotAllowed();
  await requireAuth(request, env);
  const { conceptEvidence } = await seedConceptConsult(product, await readJson(request));
  const ids = new Set(product.preview?.facts || []);
  return json({ ok: true, facts: conceptEvidence.facts.filter((fact) => ids.has(fact.id)).map(({ id, label, value }) => ({ id, label, value })) });
}

export async function handleConceptConsultRoutes(request, env = {}) {
  try {
    if (!isConceptConsultEnabled(env)) return notFound();
    const match = getRoutePath(request, ROUTE_PREFIX).match(/^\/([a-z][a-z0-9-]{0,63})(\/followup|\/preview)?\/?$/);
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
