import { withLLMCache } from "./llm-cache.ts";
import { CONSULTATION_COUNSEL_GUIDE, settleRecognitionRequest } from "./fortune/consultation-counsel.mjs";
import { selectGeminiModel } from "./gemini-model-policy.js";
import type { LLMCacheConfig } from "./llm-cache.ts";
import { buildOutputLanguageDirective, toAiLocale } from "./i18n/ai-locale.js";
import { isStagingLlmMockEnabled } from "../worker/lib/staging-llm-mock.js";
import {
  assertGeminiInputTokenLimit,
} from "./gemini-input-token-limit.mjs";
import {
  assertWorkersAiInputTokenLimit,
} from "./workers-ai-input-token-limit.mjs";
import { classifyGeminiHttpError, geminiOutageCode, safeGeminiFailure } from "./gemini-provider-errors.mjs";
import { reportProviderOutage } from "../worker/lib/provider-outage-alert.js";
import { recordGeminiUsage } from "../worker/lib/llm-usage-meter.js";

export interface LLMRequest {
  /** Total generation attempts across Gemini, cache recovery and Workers AI. */
  maxProviderAttempts?: number;
  /** Server-only opt-in for a removable part of the prompt. Recheck before each Gemini HTTP request. */
  optionalPrompt?: { baseline: string; allow: () => Promise<boolean>; onOmitted: () => void };
  /**
   * Gemini 우선 정책(2026-11-18 사용자 요청: "보조 모델보다도 제미나이로 생성되도록해줘 정 안되면
   * 보조 모델을 쓰도록하고"). 호출부가 아는 "이 작업 단위(장·소절·파트)의 마지막 시도" 여부다.
   * - false: 뒤에 Gemini 시도(재시도·웨이브·재개·큐 재전달)가 남아 있다. Workers AI 로 내려가지
   *   않고 실패를 던져 다음 시도가 Gemini 를 다시 부르게 한다(토큰 계수 장애 포함).
   * - true: 마지막 시도다. Gemini 일시 오류(429·5xx·과부하)에 한 번 더 Gemini 를 쓰고, 그래도
   *   실패하면 별도 1회 몫으로 Workers AI 를 쓴다. 시간 초과·안전 차단·입력 상한 초과는 폴백하지 않는다.
   * - 미지정: 종전 동작.
   * `fallbackToWorkersAI: false` 는 언제나 우선한다(비전 입력 등).
   */
  finalProviderAttempt?: boolean;
  /**
   * "cloudflare" 이면 Workers AI 를 먼저 1회 시도하고(시간 예산의 절반), 안전 차단이 아닌 실패에만
   * Gemini 로 넘어간다(Workers AI 재폴백 없음). 미지정은 종전 Gemini 우선 동작이다.
   * 2026-11-28 S9 고객센터: 저비용 무료 안내 답변용. 유료 상담 생성에는 쓰지 않는다.
   */
  primaryProvider?: "cloudflare";
  prompt: string;
  systemPrompt?: string;
  /**
   * 출력 언어. 비어 있으면 ko 로 간주해 프롬프트를 한 글자도 건드리지 않는다.
   * 워커 경로는 worker/lib/gemini.js 가 앰비언트 로케일을 채워 넣는다.
   */
  locale?: string;
  /**
   * "persona" 이면 출력 언어 지시가 ko 말투(존댓말)를 강제하지 않고 상담자 페르소나에 맡긴다.
   * 언어 고정은 그대로다. 고정 enum 이라 호출부가 언어 지시 자체를 없앨 수는 없다.
   */
  outputRegister?: "persona";
  maxTokens?: number;
  temperature?: number;
  taskType?: "pdf" | "fortune" | "healing" | "general";
  model?: string;
  reasoningTask?: "fusion-integration" | "fusion-verdict" | "tuna-synthesis";
  endpoint?: string;
  apiEndpoint?: string;
  timeoutMs?: number;
  fallbackToWorkersAI?: boolean;
  responseMimeType?: string;
  /**
   * Gemini 구조화 출력(generationConfig.responseSchema). OpenAPI 부분집합이며,
   * responseMimeType: "application/json" 과 함께 줘야 한다.
   * 🔴 Workers AI 폴백은 이 필드를 읽지 않는다(buildWorkersAiInput) — 조용히 버려진다.
   */
  responseSchema?: Record<string, unknown>;
  thinkingBudget?: number;
  geminiParts?: Array<{
    text?: string;
    inline_data?: {
      mime_type: string;
      data: string;
    };
  }>;
  logContext?: {
    requestId?: string;
    sectionGroup?: string;
    generationSource?: string;
    attempt?: number;
    serviceId?: string;
    serviceType?: string;
    featureKey?: string;
    route?: string;
    access?: string;
    userIdHash?: string;
    profileIdPresent?: boolean;
    idempotencyKeyHash?: string;
    providerCallCount?: number;
    cacheHit?: boolean;
    duplicateBlocked?: boolean;
  };
  cache?: LLMCacheConfig;
  /**
   * Gemini 명시적 컨텍스트 캐시 핸들(createGeminiContextCache 의 반환값).
   *
   * 🔴 이것은 `cache`(응답 캐시, lib/llm-cache.ts)와 전혀 다른 것이다. 여기 있는 것은
   *    Gemini 경로에서만 쓰이는 **전송 최적화**로, prompt 앞부분을 재전송하지 않고
   *    프로바이더가 들고 있는 사본을 가리킨다.
   *
   * 🔴 그래서 `prompt` 는 언제나 접두사를 포함한 **전체 프롬프트**로 둔다. 접두사를 prompt
   *    밖으로 빼면 buildCacheKey(lib/llm-cache.ts)가 사용자를 구분하지 못해 다른 사용자의
   *    유료 결과가 캐시 히트로 새어 나가고, Workers AI 폴백도 접두사를 통째로 잃는다.
   *    접두사 제거는 callGeminiPrimary 가 전송 직전에만 한다.
   */
  geminiCachedContent?: GeminiContextCache;
}

/** createGeminiContextCache 가 돌려주는 핸들. 이 세 값이 모두 맞아야 캐시를 참조한다. */
export interface GeminiContextCache {
  /** "cachedContents/<id>". generateContent 바디의 cachedContent 에 그대로 넣는다. */
  name: string;
  /** 캐시에 담은 프롬프트 접두사. 요청 프롬프트가 이것으로 시작할 때만 캐시를 쓴다. */
  prefix: string;
  /** 캐시에 구워 넣은 systemInstruction. 요청의 systemPrompt 와 다르면 캐시를 쓰지 않는다. */
  systemPrompt: string;
}

export interface GeminiContextCacheInput {
  /** 캐시에 담을 불변 접두사. 호출자가 만드는 프롬프트의 선두와 문자까지 같아야 한다. */
  prefix: string;
  systemPrompt?: string;
  locale?: string;
  model?: string;
  reasoningTask?: LLMRequest["reasoningTask"];
  ttlSeconds?: number;
  timeoutMs?: number;
}

/**
 * 한 번의 프로바이더 호출이 실제로 쓴 토큰. 비용은 출력이 입력의 8배 단가라
 * input/output 을 따로 봐야 어디를 줄일지 판단할 수 있다.
 * Workers AI 는 사용량을 안 주는 경우가 있어 그때는 문자수 기반 추정치에 estimated 를 세운다.
 */
export interface LLMUsage {
  inputTokens: number;
  outputTokens: number;
  /** 프로바이더가 접두사 캐시로 할인해 준 입력 토큰(있을 때만). */
  cachedInputTokens?: number;
  /** thinking 토큰. 기본값 0(OFF)이라 평시 0이어야 한다 — 0이 아니면 어딘가 옵트인한 것이다. */
  thinkingTokens?: number;
  estimated?: boolean;
}

export interface LLMResponse {
  text: string;
  provider: "gemini" | "cloudflare" | "staging-mock";
  model: string;
  isMock?: boolean;
  /** finishReason이 MAX_TOKENS면 true — 응답이 중간에 잘렸음을 의미. 호출부에서 재시도 판단. */
  truncated?: boolean;
  finishReason?: string;
  usage?: LLMUsage;
}

export interface CloudflareEnv {
  GEMINIF_API_KEY?: string;
  APP_ENV?: string;
  STAGING_LLM_MOCK_ENABLED?: string;
  WORKERS_AI_ENABLED?: string;
  AI?: {
    run: (model: string, options: object) => Promise<unknown>;
  };
}

const GEMINI_MODEL = "gemini-2.5-flash";
// cachedContents CRUD 가 같은 베이스를 쓰므로 상수를 나눠 두 곳이 어긋나지 않게 한다.
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_TIMEOUT_MS = 30_000;

// 스테이징의 유료 결과 파이프라인을 실제 공급자 호출 없이 검증하는 잠금. 판정 정본은
// worker/lib/staging-llm-mock.js 하나이며 여기서는 되내보내기만 한다 — 아래 callLLM 이
// 직접 쓰므로 `export { X } from` 이 아니라 import 후 export 로 나눠 적는다.
export { isStagingLlmMockEnabled };

type GeminiPayload = {
  promptFeedback?: { blockReason?: string; safetyRatings?: Array<{blocked?: boolean}> };
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
    finishReason?: string;
    safetyRatings?: Array<{blocked?: boolean}>;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    cachedContentTokenCount?: number;
    thoughtsTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: {
    message?: string;
  };
};

const blockedFinishReasons = new Set([
  "SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "MODEL_ARMOR",
  "IMAGE_SAFETY", "IMAGE_PROHIBITED_CONTENT", "IMAGE_RECITATION", "CONTENT_FILTER",
]);

class ProviderContentBlocked extends Error {
  readonly code = "LLM_CONTENT_BLOCKED";
  readonly status = 422;
  constructor() { super("The provider blocked this content."); }
}

function assertAllowedFinish(reason?: string) {
  if (blockedFinishReasons.has(String(reason || "").trim().toUpperCase())) throw new ProviderContentBlocked();
}

// 1순위는 캐노니컬 GEMINIF_API_KEY(문서 정책). 배포 시크릿이 표준 이름으로
// 남아 있어도 동작하도록 표준 키 이름을 폴백으로 함께 인식한다.
const GEMINI_KEY_ORDER = [
  "GEMINIF_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
] as const;

function readProcessGeminiKey(): string {
  if (typeof process === "undefined") return "";
  for (const key of GEMINI_KEY_ORDER) {
    const value = String(process.env?.[key] || "").trim();
    if (value) return value;
  }
  return "";
}

function getGeminiApiKey(env?: CloudflareEnv): string {
  const envRecord = env as Record<string, unknown> | undefined;
  for (const key of GEMINI_KEY_ORDER) {
    const value = String(envRecord?.[key] || "").trim();
    if (value) return value;
  }
  return readProcessGeminiKey();
}

function normalizeRequest(request: LLMRequest): Required<Pick<LLMRequest, "prompt" | "taskType">> &
  Omit<LLMRequest, "prompt" | "taskType"> {
  return {
    ...request,
    prompt: String(request.prompt || "").trim(),
    taskType: request.taskType || "general",
  };
}

type MockJsonCandidate = { value: Record<string, unknown>; start: number; end: number; score: number };

function parsePromptJsonCandidates(prompt: string): MockJsonCandidate[] {
  const source = String(prompt || "");
  const candidates: MockJsonCandidate[] = [];
  for (let start = 0; start < source.length; start += 1) {
    if (source[start] !== "{") continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < source.length; index += 1) {
      const ch = source[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') {
        inString = true;
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth !== 0) continue;
        try {
          const parsed = JSON.parse(source.slice(start, index + 1));
          if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") break;
          const before = source.slice(Math.max(0, start - 320), start).toLowerCase();
          const keys = Object.keys(parsed);
          const score = keys.length * 8
            + (/(출력\s*형식|리딩\s*작성\s*형식|output|schema|반환)/i.test(before) ? 1000 : 0)
            + Math.min(keys.length, 20);
          candidates.push({ value: parsed as Record<string, unknown>, start, end: index + 1, score });
        } catch (_) {
          // The prompt also contains calculation/input objects. Ignore non-JSON braces.
        }
        break;
      }
    }
  }
  return candidates;
}

function isMockPreservedValue(key: string, value: unknown): boolean {
  const normalized = String(key || "").toLowerCase();
  if (typeof value !== "string" || !value.trim()) return false;
  return /(^|_)(id|key|code|type|category|status|order|index|count|number|year|month|day|slot|positionorder|orientation|role|level|score|temperature|risklevel)(_|$)/i.test(normalized)
    || /^(id|key|code|type|status|order|index|year|month|day|slot|orientation)$/i.test(normalized);
}

function mockTextForKey(key: string, original = ""): string {
  if (isMockPreservedValue(key, original)) return original;
  const label = String(key || "상담 내용").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
  return `스테이징 검증용 ${label || "상담 내용"}입니다. 현재 계산된 흐름을 바탕으로 핵심 신호와 현실적인 선택지를 함께 확인합니다. 감정을 서두르기보다 지금 가능한 작은 행동을 정리하면 다음 흐름을 더 안정적으로 살필 수 있습니다.`;
}

function fillMockJson(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) {
    if (value.length > 0) return value.map((item) => fillMockJson(item, key));
    if (/checklist|actions|bullets|keywords|tips|items|messages/i.test(key)) {
      return [1, 2, 3].map((index) => `스테이징 검증 항목 ${index}: 결과와 저장 상태를 확인합니다.`);
    }
    return [];
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => [
      childKey,
      fillMockJson(childValue, childKey),
    ]));
  }
  if (typeof value === "string") return mockTextForKey(key, value);
  return value;
}

function buildStagingMockJson(prompt: string): string {
  const candidates = parsePromptJsonCandidates(prompt);
  const selected = candidates
    .slice()
    .sort((left, right) => right.score - left.score || right.end - left.end)[0]?.value;
  const payload = selected || {
    title: "스테이징 검증 결과",
    summary: "결제 이후 결과 생성과 저장 흐름을 확인하는 mock 상담입니다.",
    content: "계산된 결과를 바탕으로 상담 본문을 표시합니다.",
    advice: "결과 화면과 재조회 흐름을 확인해 주세요.",
  };
  return JSON.stringify(fillMockJson(payload));
}

function buildStagingMockText(request: LLMRequest): string {
  const prompt = String(request.prompt || "");
  if (/(압축|줄여|condense|compress|shorten)/i.test(prompt)) {
    return "스테이징 검증용 요약입니다. 현재 흐름의 핵심은 계산 결과를 확인하고, 무리한 결론보다 다음 행동을 차분히 정리하는 데 있습니다. 결과 저장과 재조회가 정상인지 확인할 수 있습니다.";
  }
  const tokenHint = Number(request.maxTokens) || 1800;
  const target = Math.min(9000, Math.max(1800, Math.round(tokenHint * 2.1)));
  const paragraph = "스테이징 검증용 상담입니다. 입력된 계산 결과를 바탕으로 현재의 흐름과 반복되는 패턴을 설명하고, 강점과 주의할 점을 함께 정리합니다. 단정적인 결론보다 실제 생활에서 확인할 수 있는 신호와 선택지를 중심으로 안내합니다. 결제 이후 결과가 표시되고 저장되며 다시 조회되는지 확인하기 위한 결정론적 fixture입니다.\n\n";
  let output = "";
  while (output.length < target) output += paragraph;
  return output.slice(0, target);
}

function buildStagingMockResponse(request: LLMRequest): LLMResponse {
  // The locale directive itself mentions JSON keys, so do not treat that
  // appended instruction as a request for JSON output.
  const wantsJson = String(request.responseMimeType || "").toLowerCase() === "application/json"
    || /출력 형식은 JSON 하나입니다/.test(request.prompt || "");
  return {
    text: wantsJson ? buildStagingMockJson(request.prompt) : buildStagingMockText(request),
    provider: "staging-mock",
    model: "staging-llm-mock",
    isMock: true,
    truncated: false,
    finishReason: "STOP",
  };
}

// 미지정=0(thinking OFF, 기본), -1=dynamic(Gemini가 결정), 그 외 음수=0, 양수=고정 예산.
function resolveThinkingBudget(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const floored = Math.floor(n);
  if (floored < 0) return -1;
  return floored;
}

function resolveGeminiModel(request: LLMRequest, env?: CloudflareEnv): string {
  const requested = String(request.model || "").trim();

  const envModel = String(
    (env as Record<string, unknown> | undefined)?.["GEMINI_MODEL"] || "",
  ).trim();
  return selectGeminiModel(requested || envModel || GEMINI_MODEL, request.reasoningTask);
}

function resolveGeminiEndpoint(request: LLMRequest, model: string): string {
  const providedEndpoint = String(request.apiEndpoint || request.endpoint || "").trim();
  const safeModel = encodeURIComponent(String(model || GEMINI_MODEL).trim() || GEMINI_MODEL);
  if (!providedEndpoint) return `${GEMINI_API_BASE}/models/${safeModel}:generateContent`;

  const endpointWithModel = providedEndpoint.includes("/models/")
    ? providedEndpoint.replace(/\/models\/[^/?#\:]+(?=:generateContent|$)/, `/models/${safeModel}`)
    : `${providedEndpoint.replace(/\/$/, "")}/models/${safeModel}:generateContent`;

  if (endpointWithModel.includes(":generateContent")) return endpointWithModel;
  return `${endpointWithModel}:generateContent`;
}

function resolveTimeoutMs(timeoutMs: number | undefined): number {
  return Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0
    ? Number(timeoutMs)
    : DEFAULT_TIMEOUT_MS;
}

/**
 * 🔴 `env.AI.run` 은 AbortSignal 을 받는다는 보장이 없어 fetch 처럼 signal 로 끊을 수 없다.
 *    그래서 race 로 묶는다. 진 프라미스의 거부는 값으로 접어 unhandled rejection 을 막는다
 *    (Workers 런타임에서 처리되지 않은 거부는 요청을 통째로 죽일 수 있다).
 */
async function raceWithDeadline<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  const settled = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ ok: "timeout" }>((resolve) => {
    timer = setTimeout(() => resolve({ ok: "timeout" }), timeoutMs);
  });
  try {
    const outcome = await Promise.race([settled, timeout]);
    if (outcome.ok === "timeout") {
      const timeoutError = new Error(timeoutMessage) as Error & { fallbackBudgetExhausted?: boolean };
      timeoutError.fallbackBudgetExhausted = true;
      throw timeoutError;
    }
    if (outcome.ok === false) throw outcome.error;
    return outcome.value;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function createTimeoutSignal(timeoutMs = DEFAULT_TIMEOUT_MS): {
  signal: AbortSignal;
  clear: () => void;
  timeoutMs: number;
} {
  const safeTimeoutMs = resolveTimeoutMs(timeoutMs);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), safeTimeoutMs);
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeoutId),
    timeoutMs: safeTimeoutMs,
  };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error || "Unknown error");
}

function cleanLogValue(value: unknown, maxLength = 120): string {
  return String(value || "").trim().slice(0, maxLength);
}

/**
 * 공급자 오류 본문을 로그용으로 자르고 가린다. 2026-11-08: 초융합 400의 원인이 로그에 남지 않아
 * 오프라인 재구성으로만 갈랐다. 키·URL·이메일·긴 따옴표 인용(프롬프트 메아리)은 남기지 않는다.
 */
export function sanitizeProviderErrorMessage(value: unknown, maxLength = 300): string {
  return String(value || "")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[redacted]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted-key]")
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/(["'“”])[^"'“”]{60,}?\1/g, "$1…$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function shouldLogProviderCall(env?: CloudflareEnv): boolean {
  const raw = String((env as Record<string, unknown> | undefined)?.["LLM_PROVIDER_CALL_LOG"] ?? "").trim().toLowerCase();
  return raw !== "0" && raw !== "false" && raw !== "off";
}

function emitProviderCallLog(provider: LLMResponse["provider"], model: string, request: LLMRequest, env?: CloudflareEnv): void {
  if (!shouldLogProviderCall(env)) return;
  const context = request.logContext || {};
  console.info("[llm provider_call]", {
    action: "provider_call",
    locale: toAiLocale(request.locale),
    provider,
    model: cleanLogValue(model, 120),
    taskType: cleanLogValue(request.taskType || "general", 40),
    requestId: cleanLogValue(context.requestId, 180),
    serviceId: cleanLogValue(context.serviceId || context.serviceType || context.featureKey || context.route, 140),
    billingAccess: cleanLogValue(context.access, 40),
    userIdHash: cleanLogValue(context.userIdHash, 64),
    profileIdPresent: Boolean(context.profileIdPresent),
    idempotencyKeyHash: cleanLogValue(context.idempotencyKeyHash, 64),
    providerCallCount: Number(context.providerCallCount || 0) || undefined,
    cacheHit: Boolean(context.cacheHit),
    duplicateBlocked: Boolean(context.duplicateBlocked),
  });
}

function toTokenCount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/**
 * 사용량을 안 주는 프로바이더(Workers AI 일부 모델)를 위한 보수적 추정.
 * 한국어는 대략 문자당 1토큰 안팎이라 4로 나누는 영어 기준 휴리스틱은 크게 과소평가한다.
 * 정확도가 목적이 아니라 "어느 라우트가 큰가"를 가르는 용도이므로 문자수/2 로 잡고 estimated 를 세운다.
 */
function estimateTokens(text: string): number {
  return Math.ceil(String(text || "").length / 2);
}

function extractGeminiUsage(payload: GeminiPayload): LLMUsage | undefined {
  const meta = payload.usageMetadata;
  if (!meta) return undefined;
  const inputTokens = toTokenCount(meta.promptTokenCount);
  const outputTokens = toTokenCount(meta.candidatesTokenCount);
  if (!inputTokens && !outputTokens) return undefined;
  const cachedInputTokens = toTokenCount(meta.cachedContentTokenCount);
  const thinkingTokens = toTokenCount(meta.thoughtsTokenCount);
  return {
    inputTokens,
    outputTokens,
    ...(cachedInputTokens ? { cachedInputTokens } : {}),
    ...(thinkingTokens ? { thinkingTokens } : {}),
  };
}

function extractWorkersAiUsage(result: unknown): LLMUsage | undefined {
  if (!result || typeof result !== "object") return undefined;
  const payload = result as {
    usage?: Record<string, unknown>;
    result?: { usage?: Record<string, unknown> };
  };
  const usage = payload.usage || payload.result?.usage;
  if (!usage) return undefined;

  const inputTokens = toTokenCount(
    usage.prompt_tokens ?? usage.promptTokens ?? usage.input_tokens ?? usage.inputTokens,
  );
  const outputTokens = toTokenCount(
    usage.completion_tokens ?? usage.completionTokens ?? usage.output_tokens ?? usage.outputTokens,
  );
  if (!inputTokens && !outputTokens) return undefined;

  const cachedInputTokens = toTokenCount(
    usage.cached_tokens
      ?? usage.cachedTokens
      ?? (usage.prompt_tokens_details as Record<string, unknown> | undefined)?.cached_tokens,
  );
  return {
    inputTokens,
    outputTokens,
    ...(cachedInputTokens ? { cachedInputTokens: Math.min(inputTokens, cachedInputTokens) } : {}),
  };
}

/**
 * 라우트별 토큰 사용량을 한 줄 구조화 로그로 남긴다.
 * scripts/report-llm-token-usage.mjs 가 이 줄을 파싱해 기능별 집계표를 만든다.
 * 로그 형식을 바꾸면 그 스크립트도 함께 고쳐야 한다.
 */
function emitTokenUsageLog(
  provider: LLMResponse["provider"],
  model: string,
  request: LLMRequest,
  usage: LLMUsage,
  env?: CloudflareEnv,
): void {
  if (!shouldLogProviderCall(env)) return;
  const context = request.logContext || {};
  console.info("[llm token_usage]", {
    action: "token_usage",
    recordedAt: new Date().toISOString(),
    locale: toAiLocale(request.locale),
    provider,
    model: cleanLogValue(model, 120),
    taskType: cleanLogValue(request.taskType || "general", 40),
    serviceId: cleanLogValue(context.serviceId || context.serviceType || context.featureKey || context.route, 140),
    requestId: cleanLogValue(context.requestId, 180),
    billingAccess: cleanLogValue(context.access, 40),
    sectionGroup: cleanLogValue(context.sectionGroup, 100),
    generationSource: cleanLogValue(context.generationSource, 40),
    attempt: Number(context.attempt) || null,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    cachedInputTokens: usage.cachedInputTokens || 0,
    thinkingTokens: usage.thinkingTokens || 0,
    maxTokens: Number(request.maxTokens) || 0,
    estimated: Boolean(usage.estimated),
  });
}

function extractGeminiText(payload: GeminiPayload): string {
  const parts = payload.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((part) => part.thought !== true)
    .map((part) => String(part.text || "").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

type WorkersAiContent = string | Array<string | { text?: string }> | undefined;

function joinWorkersAiParts(content: WorkersAiContent): string {
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (typeof part === "string" ? part : String(part?.text || "")))
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

/**
 * Workers AI 응답 본문 추출.
 *
 * 🔴 모델 세대에 따라 응답 모양이 다르다. `@cf/meta/*` 는 `{ response: "..." }` 를 주지만
 *    `@cf/zai-org/*` 등 신세대 모델은 OpenAI 호환 `{ choices: [{ message: { content } }] }`
 *    를 준다. `choices` 경로가 없으면 그 모델의 응답은 전부 "빈 응답" 으로 실패한다.
 */
/**
 * Workers AI 응답의 종료 사유. OpenAI 형(`choices[].finish_reason`)과 레거시 형(`finish_reason`)을 모두 본다.
 *
 * 🔴 이 값을 `truncated` 로 접지 않는다. 폴백 1차 `@cf/zai-org/glm-4.7-flash` 는 상한에 걸리면
 *    정상적으로 `"length"` 를 돌려주는데, 그걸 `truncated` 로 올리면 잘림에 재생성하는 호출부들이
 *    Gemini 부터 체인을 다시 탄다 — Gemini 장애로 이미 폴백 중인 요청만 골라 3배 느려진다.
 *    사유는 진단·로그용으로만 싣고, 재시도 여부는 호출부가 provider 를 보고 정한다.
 */
function extractWorkersAiFinishReason(result: unknown): string {
  if (!result || typeof result !== "object") return "";
  const payload = result as {
    finish_reason?: string;
    choices?: Array<{ finish_reason?: string }>;
  };
  return String(payload.choices?.[0]?.finish_reason || payload.finish_reason || "").trim();
}

function extractWorkersAiText(result: unknown): string {
  if (!result) return "";
  if (typeof result === "string") return result.trim();
  const payload = result as {
    response?: string;
    text?: string;
    content?: WorkersAiContent;
    result?: { response?: string; text?: string; content?: string };
    output_text?: string;
    choices?: Array<{ message?: { content?: WorkersAiContent }; text?: string }>;
  };
  const choice = payload.choices?.[0];
  const choiceContent = choice?.message?.content;
  const candidates = [
    payload.response,
    typeof choiceContent === "string" ? choiceContent : "",
    choice?.text,
    payload.text,
    typeof payload.content === "string" ? payload.content : "",
    payload.result?.response,
    payload.result?.text,
    payload.result?.content,
    payload.output_text,
  ];
  for (const candidate of candidates) {
    const text = String(candidate || "").trim();
    if (text) return text;
  }
  return joinWorkersAiParts(choiceContent) || joinWorkersAiParts(payload.content);
}

/**
 * Workers AI 폴백 모델 체인. 앞에서부터 시도해 첫 성공을 쓴다.
 *
 * 🔴 모델은 예고 없이 폐기된다. `@cf/meta/llama-3.1-8b-instruct` 와
 *    `@cf/moonshotai/kimi-k2.5` 는 **같은 날(2026-05-30) 폐기**됐고, 호출하면
 *    `5028: This model was deprecated` 로 즉시 실패한다. Gemini 가 살아 있는 동안은
 *    폴백이 안 쓰여서 아무도 모르다가, Gemini 가 죽는 순간 안전망이 통째로 없다는 게
 *    드러난다. 그래서 단일 모델이 아니라 **체인**으로 둔다 — 하나가 폐기돼도 다음이 받는다.
 *
 * 1차 `@cf/zai-org/glm-4.7-flash`: 컨텍스트 131k, `response_format` 지원,
 *    출력 단가 $0.40/M (2차 70B 의 $2.25/M 대비 5.6배 저렴).
 * 2차 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`: 종전 기본값. 검증된 최후 안전망이지만
 *    컨텍스트가 24k 라 장문 프롬프트는 못 받고, 장문 지시에도 840 토큰에서 스스로 멈춘다.
 *
 * env 로 덮을 수 있게 둔다 — 다음에 또 폐기되면 배포 없이 vars 로 넘길 수 있어야 한다.
 * 쉼표로 여러 개를 주면 그 순서가 체인이 된다.
 */
const DEFAULT_WORKERS_AI_MODELS = [
  "@cf/zai-org/glm-4.7-flash",
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
];

function pickWorkersAiModels(taskType: LLMRequest["taskType"], env?: CloudflareEnv): string[] {
  const envRecord = env as Record<string, unknown> | undefined;
  const key = taskType === "pdf" ? "WORKERS_AI_PDF_MODEL" : "WORKERS_AI_MODEL";
  const override = String(envRecord?.[key] || envRecord?.["WORKERS_AI_MODEL"] || "").trim();
  const overrideModels = override
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  return overrideModels.length ? overrideModels : DEFAULT_WORKERS_AI_MODELS;
}

/**
 * Workers AI 는 모델마다 입력 스키마가 다르다.
 *
 * `@cf/meta/*` 의 JSON Mode 는 `response_format: { type: "json_schema", json_schema }` 로
 * **스키마를 요구**하는데 우리 라우트에는 스키마가 없다. 그래서 meta 계열에는 붙이지 않고
 * 종전대로 프롬프트에만 의존한다(코드펜스 정화는 structured-consultation.js 가 담당).
 * OpenAI 호환 스키마를 쓰는 모델에는 `json_object` 를 붙여 애초에 순수 JSON 을 받는다.
 */
function buildWorkersAiInput(
  model: string,
  normalized: ReturnType<typeof normalizeRequest>,
  messages: Array<{ role: string; content: string }>,
): Record<string, unknown> {
  const input: Record<string, unknown> = {
    messages,
    max_tokens: normalized.maxTokens,
    temperature: normalized.temperature,
  };
  if (normalized.responseMimeType === "application/json" && !model.startsWith("@cf/meta/")) {
    input.response_format = { type: "json_object" };
  }
  return input;
}

/**
 * 명시적 컨텍스트 캐시를 만들 최소 접두사 길이(문자).
 *
 * gemini-2.5-flash 의 캐시 최소 토큰은 1,024 이고, 한국어 실측 비율은 2.39자/토큰
 * (2026-08-15 측정: 접두사 61,463자 → 25,733토큰)이라 4,000자 ≈ 1,674토큰으로 여유가 있다.
 * 미달이면 만들지 않는다 — 만들어 봐야 API 가 거절하고 왕복만 낭비한다.
 */
const GEMINI_CONTEXT_CACHE_MIN_PREFIX_CHARS = 4000;

/**
 * 캐시 TTL. 사주 웨이브의 LLM 예산 상한이 80초(FEATURE_AI_LLM_BUDGET_MS)라 300초면
 * 웨이브2(보강)까지 덮고도 남는다. 저장은 시간당 과금이므로 길게 잡지 말고, 다 쓰면 지운다.
 */
const GEMINI_CONTEXT_CACHE_TTL_SECONDS = 300;

/** 캐시 생성/삭제가 상담 예산을 잠식하지 않도록 하는 자체 상한. 넘기면 캐시 없이 간다. */
const GEMINI_CONTEXT_CACHE_TIMEOUT_MS = 10_000;

/** 프로덕션 킬 스위치. 값 하나로 되돌릴 수 있어야 장애 중에 PR·CI·배포를 기다리지 않는다. */
function isGeminiContextCacheEnabled(env?: CloudflareEnv): boolean {
  const raw = String(
    (env as Record<string, unknown> | undefined)?.["GEMINI_CONTEXT_CACHE"] ?? "",
  ).trim().toLowerCase();
  return raw !== "0" && raw !== "false" && raw !== "off";
}

/**
 * 실제로 호출될 모델 이름. 캐시를 만든 모델과 호출 모델이 다르면 참조가 성립하지 않으므로
 * 캐시 생성 시점에도 실제 호출과 같은 해석 규칙(resolveGeminiModel)을 그대로 쓴다.
 */
function resolveGeminiEndpointModel(request: LLMRequest, env?: CloudflareEnv): string {
  return resolveGeminiModel(request, env);
}

/**
 * 병렬 팬아웃이 공유하는 불변 접두사를 Gemini 쪽에 한 벌만 올려 두고 핸들을 받는다.
 *
 * 왜 필요한가(2026-08-15 실측): 암묵 캐싱은 90초가 지나야 27%만 걸려서, 5그룹이 ~40초에
 * 끝나는 사주 웨이브에서는 할인이 0/5 였다. 명시적 캐싱은 같은 병렬 구성에서 99.0% 걸린다.
 *
 * 🔴 실패는 전부 null 로 접는다 — 절대 던지지 않는다. 이 함수 뒤에는 이미 결제가 끝난
 *    상담 생성이 있고, 캐시는 순수 부가기능이라 없으면 지금까지처럼 전체 프롬프트를 보내면 된다.
 */
export async function createGeminiContextCache(
  input: GeminiContextCacheInput,
  env?: CloudflareEnv,
): Promise<GeminiContextCache | null> {
  if (!isGeminiContextCacheEnabled(env)) return null;

  // answer-voice-v6 requests are settled before sending, so the cached prefix must be settled the same way.
  const prefix = settleRecognitionRequest({ systemPrompt: input?.systemPrompt, prompt: String(input?.prefix || "") }).prompt;
  if (prefix.length < GEMINI_CONTEXT_CACHE_MIN_PREFIX_CHARS) return null;

  const apiKey = getGeminiApiKey(env);
  if (!apiKey) return null;

  // 🔴 callLLM 이 applyOutputLocale 로 systemPrompt 를 바꾸므로, 캐시에 굽는 값도 같은 변환을
  //    거쳐야 한다. 한 글자라도 다르면 callGeminiPrimary 가 캐시를 쓰지 않고 조용히 정가로 나간다.
  //    (worker/lib/gemini.js 가 systemPrompt 를 trim 해서 넘기므로 여기서도 먼저 trim 한다.)
  const localized = applyOutputLocale({
    prompt: "",
    systemPrompt: String(input?.systemPrompt || "").trim(),
    locale: input?.locale,
  });
  const systemPrompt = String(localized.systemPrompt || "");

  const model = resolveGeminiEndpointModel({ prompt: "", model: input?.model, reasoningTask: input?.reasoningTask }, env);
  const ttlSeconds = Number(input?.ttlSeconds) > 0
    ? Number(input.ttlSeconds)
    : GEMINI_CONTEXT_CACHE_TTL_SECONDS;

  const timeout = createTimeoutSignal(
    Number(input?.timeoutMs) > 0 ? Number(input.timeoutMs) : GEMINI_CONTEXT_CACHE_TIMEOUT_MS,
  );
  try {
    // 캐시 생성도 공급자에 입력을 보내 저장 비용을 만들 수 있다. 생성 호출과 같은 상한을 먼저
    // 확인하고, 계산 실패/초과 시 캐시만 포기한다. 뒤의 callLLM은 전체 프롬프트를 다시 검사한다.
    await assertGeminiInputTokenLimit({
      apiKey,
      model,
      generateContentRequest: {
        contents: [{ role: "user", parts: [{ text: prefix }] }],
        ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
      },
      timeoutMs: Number(input?.timeoutMs) > 0 ? Number(input.timeoutMs) : GEMINI_CONTEXT_CACHE_TIMEOUT_MS,
    });
    const url = new URL(`${GEMINI_API_BASE}/cachedContents`);
    url.searchParams.set("key", apiKey);
    const response = await fetch(url.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // 🔴 "models/" 접두사가 붙어야 한다.
        model: `models/${model}`,
        contents: [{ role: "user", parts: [{ text: prefix }] }],
        // 🔴 systemInstruction 은 캐시가 소유한다. Gemini 는 cachedContent 와
        //    systemInstruction 을 같은 generateContent 요청에 함께 받지 않으므로,
        //    여기에 굽고 호출 쪽에서는 빼는 것이 유일하게 성립하는 조합이다.
        ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
        ttl: `${ttlSeconds}s`,
      }),
      signal: timeout.signal,
    });

    const payload = (await response.json().catch(() => ({}))) as {
      name?: string;
      error?: { message?: string };
    };
    const name = String(payload?.name || "").trim();
    if (!response.ok || !name) {
      console.warn("[llm context_cache] create failed; sending the full prompt instead.", {
        status: response.status,
        message: cleanLogValue(payload?.error?.message, 200),
      });
      return null;
    }

    console.info("[llm context_cache]", {
      action: "create",
      model,
      prefixChars: prefix.length,
      ttlSeconds,
    });
    return { name, prefix, systemPrompt };
  } catch (error) {
    console.warn("[llm context_cache] create failed; sending the full prompt instead.", {
      error: getErrorMessage(error),
    });
    return null;
  } finally {
    timeout.clear();
  }
}

/**
 * 다 쓴 캐시를 지운다. 저장이 시간당 과금이라 방치하면 절감분을 갉아먹는다.
 * 🔴 실패는 삼킨다 — TTL 이 안전망이고, 여기서 던지면 이미 만들어진 상담 결과를 잃는다.
 */
export async function deleteGeminiContextCache(
  cache: GeminiContextCache | null | undefined,
  env?: CloudflareEnv,
): Promise<void> {
  const name = String(cache?.name || "").trim();
  if (!name) return;
  const apiKey = getGeminiApiKey(env);
  if (!apiKey) return;

  const timeout = createTimeoutSignal(GEMINI_CONTEXT_CACHE_TIMEOUT_MS);
  try {
    const url = new URL(`${GEMINI_API_BASE}/${name}`);
    url.searchParams.set("key", apiKey);
    await fetch(url.toString(), { method: "DELETE", signal: timeout.signal });
  } catch (error) {
    console.warn("[llm context_cache] delete failed; relying on TTL.", {
      error: getErrorMessage(error),
    });
  } finally {
    timeout.clear();
  }
}

/**
 * 이 요청에 컨텍스트 캐시를 실제로 쓸 수 있는가.
 * 하나라도 어긋나면 캐시를 무시하고 지금까지와 완전히 같은 바디를 보낸다(fail-safe).
 */
function canUseGeminiContextCache(
  normalized: ReturnType<typeof normalizeRequest>,
): normalized is ReturnType<typeof normalizeRequest> & { geminiCachedContent: GeminiContextCache } {
  const cache = normalized.geminiCachedContent;
  if (!cache?.name || !cache.prefix) return false;
  // 멀티모달 입력은 parts 를 통째로 대체하므로 접두사 슬라이스가 성립하지 않는다.
  if (Array.isArray(normalized.geminiParts) && normalized.geminiParts.length) return false;
  if (!normalized.prompt.startsWith(cache.prefix)) return false;
  // 캐시에 구운 systemInstruction 과 지금 보내려는 systemPrompt 가 다르면 지시가 뒤바뀐다.
  return String(normalized.systemPrompt || "") === String(cache.systemPrompt || "");
}

function buildGeminiGenerateContentRequest(normalized: ReturnType<typeof normalizeRequest>) {
  const parts = Array.isArray(normalized.geminiParts) && normalized.geminiParts.length
    ? normalized.geminiParts
    : [{ text: normalized.prompt }];
  return {
    contents: [{ role: "user", parts }],
    generationConfig: {
      maxOutputTokens: normalized.maxTokens,
      temperature: normalized.temperature,
      ...(normalized.responseMimeType ? { responseMimeType: normalized.responseMimeType } : {}),
      ...(normalized.responseSchema ? { responseSchema: normalized.responseSchema } : {}),
      thinkingConfig: { thinkingBudget: resolveThinkingBudget(normalized.thinkingBudget) },
    },
    ...(normalized.systemPrompt ? {
      systemInstruction: { parts: [{ text: normalized.systemPrompt }] },
    } : {}),
  };
}

async function callGeminiPrimary(
  request: LLMRequest,
  env?: CloudflareEnv,
  attemptTimeoutMs?: number,
): Promise<LLMResponse> {
  const normalized = normalizeRequest(request);
  if (!normalized.prompt) throw new Error("LLM prompt is empty.");

  const apiKey = getGeminiApiKey(env);
  if (!apiKey) throw new Error("Gemini API key is not configured.");
  const model = resolveGeminiModel(normalized, env);
  const endpoint = resolveGeminiEndpoint(normalized, model);

  // 컨텍스트 캐시를 쓸 때만 접두사를 떼고 보낸다. normalized.prompt 자체는 건드리지 않는다 —
  // 응답 캐시 키(buildCacheKey)와 Workers AI 폴백이 전체 프롬프트를 그대로 봐야 하기 때문이다.
  const useContextCache = canUseGeminiContextCache(normalized);
  const promptForGemini = useContextCache
    ? normalized.prompt.slice(normalized.geminiCachedContent.prefix.length).trimStart()
    : normalized.prompt;

  const parts = Array.isArray(normalized.geminiParts) && normalized.geminiParts.length
    ? normalized.geminiParts
    : [{ text: promptForGemini }];

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      maxOutputTokens: normalized.maxTokens,
      temperature: normalized.temperature,
      ...(normalized.responseMimeType ? { responseMimeType: normalized.responseMimeType } : {}),
      ...(normalized.responseSchema ? { responseSchema: normalized.responseSchema } : {}),
      // gemini-2.5는 thinking이 기본 ON이라 thinking 토큰이 maxOutputTokens를 잠식해
      // 긴 JSON/프로즈가 잘리거나 빈 응답이 된다. 공통 경로 기본값을 OFF(0)로 둔다.
      // 호출부에서 thinkingBudget:-1(dynamic) 또는 양수로 옵트인 가능.
      thinkingConfig: { thinkingBudget: resolveThinkingBudget(normalized.thinkingBudget) },
    },
  };

  if (useContextCache) {
    // 🔴 systemInstruction 은 여기서 보내지 않는다 — 캐시가 갖고 있다(createGeminiContextCache).
    //    함께 보내면 Gemini 가 요청 자체를 거절한다.
    body.cachedContent = normalized.geminiCachedContent.name;
  } else if (normalized.systemPrompt) {
    body.systemInstruction = {
      parts: [{ text: normalized.systemPrompt }],
    };
  }

  const timeout = createTimeoutSignal(
    Number.isFinite(attemptTimeoutMs) ? attemptTimeoutMs : normalized.timeoutMs,
  );
  try {
    const endpointUrl = endpoint.startsWith("https://") || endpoint.startsWith("http://")
      ? new URL(endpoint)
      : new URL(endpoint, "https://generativelanguage.googleapis.com");
    endpointUrl.searchParams.set("key", apiKey);

    emitProviderCallLog("gemini", model, normalized, env);
    const response = await fetch(endpointUrl.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: timeout.signal,
    });

    const payload = (await response.json().catch(() => ({}))) as GeminiPayload;
    if (!response.ok) {
      const requestError = new Error(payload.error?.message || `Gemini request failed (${response.status}).`);
      (requestError as { status?: number }).status = response.status;
      const code = classifyGeminiHttpError(response.status, payload.error?.message);
      if (code) (requestError as { code?: string }).code = code;
      const logContext = (normalized.logContext || {}) as Record<string, unknown>;
      console.warn("[llm provider_error]", {
        provider: "gemini",
        model: cleanLogValue(model, 120),
        status: response.status,
        providerStatus: cleanLogValue((payload.error as { status?: unknown } | undefined)?.status, 60),
        code: code || undefined,
        requestId: cleanLogValue(logContext.requestId, 180),
        serviceId: cleanLogValue(logContext.serviceId || logContext.serviceType || logContext.featureKey || logContext.route, 140),
        sectionGroup: cleanLogValue(logContext.sectionGroup, 60) || undefined,
        hasResponseSchema: Boolean(normalized.responseSchema),
        message: sanitizeProviderErrorMessage(payload.error?.message),
      });
      throw requestError;
    }

    const promptBlock = payload.promptFeedback?.blockReason;
    if ((promptBlock && !["BLOCK_REASON_UNSPECIFIED", "BLOCKED_REASON_UNSPECIFIED"].includes(promptBlock))
      || payload.promptFeedback?.safetyRatings?.some(rating => rating.blocked === true)
      || payload.candidates?.[0]?.safetyRatings?.some(rating => rating.blocked === true)) {
      throw new ProviderContentBlocked();
    }
    assertAllowedFinish(payload.candidates?.[0]?.finishReason);
    const text = extractGeminiText(payload);
    if (!text) throw new Error("Gemini returned an empty response.");

    const finishReason = String(payload.candidates?.[0]?.finishReason || "").trim();
    const truncated = finishReason === "MAX_TOKENS";
    if (truncated) {
      console.warn("[llm truncated]", {
        model,
        taskType: normalized.taskType,
        maxTokens: normalized.maxTokens,
        serviceId: normalized.logContext?.serviceId,
        requestId: normalized.logContext?.requestId,
      });
    }

    const usage = extractGeminiUsage(payload)
      || { inputTokens: estimateTokens(normalized.prompt), outputTokens: estimateTokens(text), estimated: true };
    emitTokenUsageLog("gemini", model, normalized, usage, env);
    // 월 지출 한도 사전 경보용 추정 집계. 1.5초 상한, 실패는 삼킨다(llm-usage-meter.js).
    const usageContext = normalized.logContext || {};
    await recordGeminiUsage(env, {
      model,
      service: usageContext.serviceId || usageContext.serviceType || usageContext.featureKey || usageContext.route
        || normalized.taskType,
      usage,
    });

    return {
      text,
      provider: "gemini",
      model,
      truncated,
      ...(finishReason ? { finishReason } : {}),
      usage,
    };
  } catch (error) {
    if (timeout.signal.aborted) throw new Error(`Gemini request timed out after ${timeout.timeoutMs}ms.`);
    throw error;
  } finally {
    timeout.clear();
  }
}

/**
 * Workers AI 실호출 차단 스위치.
 *
 * 🔴 이 게이트가 없던 동안 `WORKERS_AI_ENABLED` 는 두 wrangler toml 에만 있고 읽는 코드가
 *    0건이었다(2026-08-23 실측, 검색 범위 `worker/ lib/ app/ js/ components/ src/`).
 *    그런데 스테이징의 Gemini 잠금 수단은 `GEMINIF_API_KEY` 미투입이라 **모든 요청이
 *    Gemini 에서 실패해 반드시 이 폴백으로 내려온다** — 잠금이 과금 호출을 막는 게 아니라
 *    보장하고 있었다. `[ai] binding = "AI"` 는 스테이징에도 있다.
 *
 * 미설정은 종전대로 허용한다. 끄는 것은 `[vars]` 에 명시한 환경뿐이고, 그래야 env 를 넘기지
 * 않는 `scripts/verify-workers-ai-fallback.mjs` 가 폴백 경로를 계속 검증할 수 있다.
 */
function isWorkersAiEnabled(env?: CloudflareEnv): boolean {
  const raw = String(
    (env as Record<string, unknown> | undefined)?.["WORKERS_AI_ENABLED"] ?? "",
  ).trim().toLowerCase();
  return raw !== "0" && raw !== "false" && raw !== "off";
}

type GenerationBudget = { remaining: number };
function spendGenerationAttempt(budget: GenerationBudget) {
  if (budget.remaining <= 0) throw Object.assign(new Error("LLM generation attempt budget exhausted."), { code: "LLM_ATTEMPT_LIMIT" });
  budget.remaining -= 1;
}

async function callCloudflareWorkersAI(
  request: LLMRequest,
  env?: CloudflareEnv,
  deadlineAt?: number,
  budget: GenerationBudget = { remaining: 2 },
): Promise<LLMResponse> {
  const normalized = normalizeRequest(request);
  if (!normalized.prompt) throw new Error("LLM prompt is empty.");

  if (!isWorkersAiEnabled(env)) {
    throw new Error("Cloudflare Workers AI is disabled by WORKERS_AI_ENABLED.");
  }

  if (!env?.AI?.run) {
    throw new Error("Cloudflare Workers AI binding is not configured. Pass env.AI in Workers or Pages runtime.");
  }

  const models = pickWorkersAiModels(normalized.taskType, env);
  const messages = [
    ...(normalized.systemPrompt
      ? [{ role: "system", content: normalized.systemPrompt }]
      : []),
    { role: "user", content: normalized.prompt },
  ];

  const failures: string[] = [];
  // 🔴 폴백 체인에도 시간 상한을 준다. 이게 없던 동안 한 호출의 실제 상한은 "timeoutMs"가 아니라
  //    "timeoutMs(Gemini) + 무제한(폴백 모델 2개 순차)"이었고, Gemini 가 죽는 순간에만 드러나
  //    평소 계측으로는 잡히지 않았다. 엣지(100초)가 요청을 끊으면 라우트의 실패 처리·정리 코드가
  //    아예 돌지 못한다. 예산은 호출자가 준 timeoutMs 를 **체인 전체**에 배분한다 — 폐기 모델은
  //    빠르게 실패하므로(5028) 체인의 목적인 폐기 대응은 그대로 유지된다.
  // deadlineAt 은 callLLMUncached 가 Gemini 단계와 공유해서 넘긴다 — 여기서 새로 시계를
  // 만들면 Gemini 재시도가 이미 쓴 시간을 무시하고 timeoutMs 를 통째로 다시 배정하게 된다.
  const chainDeadlineAt = Number.isFinite(deadlineAt)
    ? (deadlineAt as number)
    : Date.now() + resolveTimeoutMs(normalized.timeoutMs);
  let fallbackBudgetExhausted = false;
  for (const model of models) {
    const remainingMs = chainDeadlineAt - Date.now();
    if (budget.remaining <= 0 || fallbackBudgetExhausted || remainingMs <= 0) {
      failures.push(`${model}: skipped (fallback budget exhausted)`);
      continue;
    }
    try {
      // Cloudflare는 생성 전 countTokens API를 제공하지 않는다. UTF-8 바이트 기반 상계와
      // 모델별 컨텍스트 창으로 입력 원가·크기를 env.AI.run 전에 fail-closed 한다.
      assertWorkersAiInputTokenLimit({
        model,
        messages,
        maxOutputTokens: normalized.maxTokens,
      });
      spendGenerationAttempt(budget);
      emitProviderCallLog("cloudflare", model, normalized, env);
      const result = await raceWithDeadline(
        Promise.resolve(env.AI.run(model, buildWorkersAiInput(model, normalized, messages))),
        remainingMs,
        `Cloudflare Workers AI (${model}) timed out after ${remainingMs}ms.`,
      );

      const finishReason = extractWorkersAiFinishReason(result);
      assertAllowedFinish(finishReason);
      const text = extractWorkersAiText(result);
      if (!text) throw new Error("Cloudflare Workers AI returned an empty response.");

      // Workers AI 가 공식 usage 를 주면 실측값을 보존한다. 모델/응답 형식에 따라 usage 가
      // 없을 때만 문자수 휴리스틱으로 내려가며, 원가 집계는 estimated=true 를 확정 원가로 쓰지 않는다.
      const usage = extractWorkersAiUsage(result) || {
        inputTokens: estimateTokens(normalized.systemPrompt || "") + estimateTokens(normalized.prompt),
        outputTokens: estimateTokens(text),
        estimated: true,
      } satisfies LLMUsage;
      emitTokenUsageLog("cloudflare", model, normalized, usage, env);

      return {
        text,
        provider: "cloudflare",
        model,
        usage,
        ...(finishReason ? { finishReason } : {}),
      };
    } catch (error) {
      if (error instanceof ProviderContentBlocked) throw error;
      if (isGenerationTimeout(error)) throw generationTimeoutFailure(error);
      // 폐기(5028)·스키마 거부·빈 응답은 남은 예산 안에서 다음 모델로 넘긴다.
      // 마지막 모델까지 실패하면 사유를 전부 합쳐 올린다.
      failures.push(`${model}: ${getErrorMessage(error)}`);
      if ((error as Error & { fallbackBudgetExhausted?: boolean }).fallbackBudgetExhausted) {
        fallbackBudgetExhausted = true;
      }
    }
  }

  throw new Error(`Cloudflare Workers AI failed. ${failures.join(" | ")}`);
}

// An early gateway timeout/abort can leave generation running at the provider.
// A remaining local deadline is not permission to purchase the same output again.
function isGenerationTimeout(error: unknown): boolean {
  const candidate = error as { status?: number; name?: string; code?: string };
  return [408, 504].includes(Number(candidate?.status || 0))
    || /^(?:AbortError|TimeoutError)$/.test(String(candidate?.name || ""))
    || /^(?:ETIMEDOUT|LLM_GENERATION_TIMEOUT)$/.test(String(candidate?.code || ""))
    || /timeout|timed\s*out|deadline|aborted/i.test(getErrorMessage(error));
}

function generationTimeoutFailure(error: unknown): Error {
  return Object.assign(new Error(`LLM generation timed out: ${getErrorMessage(error)}`), {
    code: "LLM_GENERATION_TIMEOUT",
    status: Number((error as { status?: number })?.status || 0) || 504,
  });
}

// 일시적 장애(429/5xx/overloaded/빈 응답)만 재시도 대상. 타임아웃은 이미 시간
// 예산을 소진했고 장문 생성은 재시도 시 런타임 한도를 넘길 수 있어 제외한다.
// 키 미설정/400·403·404는 재시도해도 성공하지 않으므로 제외한다.
// 월 지출 한도·결제 비활성은 429/403 이어도 계정 조치 전까지 계속 거절되므로 제외한다.
function isTransientGeminiError(error: unknown): boolean {
  if (isGenerationTimeout(error)) return false;
  if (geminiOutageCode(error)) return false;
  const status = Number((error as { status?: number })?.status || 0);
  if (status === 429 || (status >= 500 && status <= 599)) return true;
  const message = getErrorMessage(error).toLowerCase();
  if (message.includes("timed out")) return false;
  return message.includes("overloaded") || message.includes("empty response") || message.includes("try again later");
}

const GEMINI_RETRY_BACKOFF_MS = [400, 900] as const;

// countTokens 는 과금 생성이 아니다. 일시 오류(429·5xx)로 계수가 막혔다고 곧장 Gemini 를 건너뛰고
// 보조 모델로 내려가지 않도록, 같은 시계 안에서 백오프 재시도한다. 시간 초과·한도 장애·설정 오류는
// 재시도하지 않는다(isTransientGeminiError 와 같은 기준).
async function assertGeminiInputTokenLimitWithRetry(count: () => Promise<unknown>, deadlineAt: number): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await count();
      return;
    } catch (error) {
      if (String((error as { code?: string })?.code || "") !== "LLM_INPUT_TOKEN_COUNT_UNAVAILABLE") throw error;
      if (attempt >= GEMINI_RETRY_BACKOFF_MS.length || !isTransientGeminiError(error)) throw error;
      const backoffMs = GEMINI_RETRY_BACKOFF_MS[attempt];
      if (deadlineAt - Date.now() - backoffMs <= 0) throw error;
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
}

// deadlineAt 이 없으면(직접 호출 등) request.timeoutMs 기준으로 새로 계산한다 — callLLMUncached
// 를 거치는 정상 경로에서는 항상 공유 deadlineAt 이 전달되므로 이 분기는 방어적 기본값이다.
async function callGeminiWithRetry(
  request: LLMRequest,
  env?: CloudflareEnv,
  deadlineAt?: number,
  budget: GenerationBudget = { remaining: 2 },
  beforeAttempt?: () => Promise<void>,
): Promise<LLMResponse> {
  const effectiveDeadlineAt = Number.isFinite(deadlineAt)
    ? (deadlineAt as number)
    : Date.now() + resolveTimeoutMs(request.timeoutMs);
  const maxAttempts = Math.min(GEMINI_RETRY_BACKOFF_MS.length + 1, Math.max(1, Math.floor(request.maxProviderAttempts || GEMINI_RETRY_BACKOFF_MS.length + 1)));
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const remainingMs = effectiveDeadlineAt - Date.now();
    if (remainingMs <= 0) {
      throw lastError || new Error("Gemini call skipped: timeout budget exhausted before attempt.");
    }
    try {
      if (beforeAttempt) await beforeAttempt();
      const timeoutMs = effectiveDeadlineAt - Date.now();
      if (timeoutMs <= 0) throw new Error("Gemini generation timeout");
      spendGenerationAttempt(budget);
      return await callGeminiPrimary(request, env, beforeAttempt ? timeoutMs : remainingMs);
    } catch (error) {
      lastError = error;
      if (budget.remaining <= 0 || attempt >= maxAttempts || !isTransientGeminiError(error)) throw error;
      const backoffMs = GEMINI_RETRY_BACKOFF_MS[attempt - 1];
      if (effectiveDeadlineAt - Date.now() - backoffMs <= 0) throw error;
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw lastError;
}

// Called only on the request-local copy. Once omitted, every later transport gets the baseline.
function omitOptionalPrompt(request: LLMRequest): void {
  const gate = request.optionalPrompt;
  if (!gate) return;
  request.prompt = gate.baseline;
  delete request.optionalPrompt;
  try { gate.onOmitted(); } catch { /* Baseline delivery also survives a bookkeeping error. */ }
}

async function callLLMUncached(
  request: LLMRequest,
  env?: CloudflareEnv,
): Promise<LLMResponse> {
  if (request.primaryProvider === "cloudflare") {
    omitOptionalPrompt(request);
    const totalMs = resolveTimeoutMs(request.timeoutMs);
    const startedAt = Date.now();
    const geminiNext: LLMRequest = { ...request, fallbackToWorkersAI: false };
    delete geminiNext.primaryProvider;
    if (isWorkersAiEnabled(env) && env?.AI?.run) {
      try {
        return await callCloudflareWorkersAI(request, env, startedAt + Math.max(1, Math.floor(totalMs / 2)), { remaining: 1 });
      } catch (error) {
        if (error instanceof ProviderContentBlocked) throw error;
        console.warn("[llm-client] Workers AI primary failed. Trying Gemini once.", {
          error: getErrorMessage(error),
          taskType: request.taskType || "general",
        });
      }
    }
    geminiNext.timeoutMs = Math.max(1, totalMs - (Date.now() - startedAt));
    return callLLMUncached(geminiNext, env);
  }
  const requestModel = resolveGeminiModel(request, env);
  const finalAttempt = request.finalProviderAttempt;
  // 마지막 시도는 Gemini 일시 오류 재시도 1회를 보장한다(유료 컨텍스트가 1로 묶어도). 이 몫은
  // isTransientGeminiError 일 때만 쓰이므로 정상 응답·시간 초과에서 생성을 더 사지 않는다.
  const geminiRequest: LLMRequest = finalAttempt === true
    ? { ...request, maxProviderAttempts: Math.max(2, Math.floor(request.maxProviderAttempts || 2)) }
    : request.optionalPrompt ? { ...request } : request;
  // One ledger for every generation transport; tokenizer/cache CRUD are not generation.
  const budget: GenerationBudget = { remaining: Math.min(2, Math.max(1, Math.floor(geminiRequest.maxProviderAttempts || 2))) };
  // Gemini 시도(재시도 포함) + Workers AI 폴백 전체가 이 하나의 시계를 공유한다 — 각 단계가
  // timeoutMs 를 독자적으로 다시 배정하면 총 소요시간이 호출자가 준 예산을 넘어 엣지 실행
  // 한도에 걸리고, 그 경우 앱 자체 에러 응답도 환불 처리도 돌지 못한 채 연결이 끊긴다.
  const deadlineAt = Date.now() + resolveTimeoutMs(request.timeoutMs);

  // 생성·재시도보다 먼저 공급자 tokenizer로 Gemini 입력 상한을 확정한다.
  // 계산 실패 시 Gemini 생성은 막고, 기존 Workers AI 폴백의 가용성 계약만 유지한다.
  const apiKey = getGeminiApiKey(env);

  // Once withdrawn, the shorter baseline stays selected for this request and its retries.
  const refresh = async () => {
    const gate = geminiRequest.optionalPrompt;
    if (!gate) return false;
    let allowed = false;
    try { allowed = await gate.allow(); } catch { /* a failed read uses the baseline */ }
    if (allowed) return false;
    omitOptionalPrompt(geminiRequest);
    return true;
  };
  const count = () => assertGeminiInputTokenLimitWithRetry(async () => {
    if (geminiRequest.optionalPrompt) await refresh();
    return assertGeminiInputTokenLimit({
      apiKey, model: requestModel,
      generateContentRequest: buildGeminiGenerateContentRequest(normalizeRequest(geminiRequest)),
      timeoutMs: Math.max(1, deadlineAt - Date.now()),
    });
  }, deadlineAt);
  // A withdrawal between token count and generation changes the bytes. Count those exact bytes
  // before spending the same generation attempt. No personal data is resent during that count.
  const beforeAttempt = geminiRequest.optionalPrompt ? async () => { if (await refresh()) await count(); } : undefined;
  let geminiError: unknown;
  let geminiInputVerified = false;
  if (!apiKey) {
    geminiError = new Error("Gemini API key is not configured.");
  } else {
    try {
      await count();
      geminiInputVerified = true;
    } catch (error) {
      // 실제로 상한을 넘은 입력은 다른 공급자로 우회하지 않는다. tokenizer 자체가 일시적으로
      // 실패한 경우에는 Gemini 생성을 막되 기존 Workers AI 폴백 계약은 유지한다.
      if (String((error as { code?: string })?.code || "") === "LLM_INPUT_TOKEN_LIMIT_EXCEEDED") throw error;
      geminiError = error;
    }
  }

  if (geminiInputVerified) {
    try {
      return await callGeminiWithRetry(geminiRequest, env, deadlineAt, budget, beforeAttempt);
    } catch (error) {
      if (error instanceof ProviderContentBlocked) throw error;
      if (isGenerationTimeout(error)) throw generationTimeoutFailure(error);
      geminiError = error;
    }
  }

  // 강등 사다리의 중간 단계: Gemini(캐시) → Gemini(무캐시) → Workers AI.
  // 🔴 이 단계가 없으면 캐시 핸들 하나가 잘못됐을 때 그 웨이브의 전 그룹이 **동시에**
  //    Workers AI 로 떨어진다. 폴백은 목표 분량의 60~77%만 쓰고 멈추므로 유료 라우트의
  //    fallbackMinChars 게이트에 걸려 상담 전체가 실패한다. 같은 deadlineAt 을 쓰므로
  //    예산이 남아 있지 않으면 이 시도는 즉시 실패하고 벽시계를 늘리지 않는다.
  if (budget.remaining > 0 && request.geminiCachedContent && geminiInputVerified) {
    const withoutContextCache: LLMRequest = { ...geminiRequest };
    delete withoutContextCache.geminiCachedContent;
    console.warn("[llm context_cache] reference failed; retrying without the cache.", {
      error: getErrorMessage(geminiError),
      taskType: request.taskType || "general",
    });
    try {
      return await callGeminiWithRetry(withoutContextCache, env, deadlineAt, budget, beforeAttempt);
    } catch (error) {
      if (error instanceof ProviderContentBlocked) throw error;
      if (isGenerationTimeout(error)) throw generationTimeoutFailure(error);
      geminiError = error;
    }
  }

  // 한도 장애는 폴백 성공 여부와 무관하게 운영자에게 알린다. 내부에서 시간 상한을 두고
  // 예외를 삼키므로 생성 흐름(재시도·폴백·환불)은 바뀌지 않는다.
  const outageCode = geminiOutageCode(geminiError);
  if (outageCode) await reportProviderOutage(env, outageCode);

  // Gemini 우선: 뒤에 Gemini 시도가 남은 호출은 보조 모델로 내려가지 않는다.
  if (request.fallbackToWorkersAI === false || finalAttempt === false) {
    throw geminiError;
  }
  // 마지막 시도의 Workers AI 는 Gemini 몫과 별도의 원장이다. 미지정 호출은 종전 원장을 그대로 쓴다.
  // 2회인 것은 첫 모델이 폐기·빈 응답일 때 체인의 다음 모델을 쓰게 하려는 것이다(시간 초과는 즉시 끝).
  const fallbackBudget: GenerationBudget = finalAttempt === true ? { remaining: 2 } : budget;
  if (fallbackBudget.remaining <= 0) {
    throw geminiError;
  }

  console.warn("[llm-client] Gemini primary failed. Falling back to Cloudflare Workers AI.", {
    error: getErrorMessage(geminiError),
    model: requestModel,
    apiEndpoint: String(request?.apiEndpoint || request?.endpoint || ""),
    taskType: request.taskType || "general",
  });

  try {
    omitOptionalPrompt(geminiRequest);
    return await callCloudflareWorkersAI(geminiRequest, env, deadlineAt, fallbackBudget);
  } catch (cloudflareError) {
    if (cloudflareError instanceof ProviderContentBlocked) throw cloudflareError;
    if (isGenerationTimeout(cloudflareError)) throw cloudflareError;
    const failureCode = String((geminiError as { code?: string })?.code || "");
    const fallbackCode = String((cloudflareError as { code?: string })?.code || "");
    throw Object.assign(new Error("LLM providers could not complete this request."),
      safeGeminiFailure(geminiError && typeof geminiError === "object" ? geminiError : {}), {
        code: /^[A-Z][A-Z0-9_]{0,79}$/.test(failureCode) ? failureCode : "LLM_PROVIDER_UNAVAILABLE",
        fallbackCode: /^[A-Z][A-Z0-9_]{0,79}$/.test(fallbackCode) ? fallbackCode : "WORKERS_AI_UNAVAILABLE",
      });
  }
}

/**
 * 출력 언어 지시를 프롬프트에 심는다.
 *
 * 🔴 systemPrompt 에 넣는 것이 핵심이다. llm-cache 의 buildCacheKey 가 systemPrompt 를
 *    해시에 포함하므로 캐시가 언어별로 자동 분리된다(스토어 스키마 변경 0). 프롬프트 밖
 *    옵션으로만 두면 ko 응답이 en 사용자에게 캐시 히트한다.
 *    또 callCloudflareWorkersAI 가 systemPrompt 를 role:"system" 으로 넘기므로 폴백도 함께 커버된다.
 *
 * 🔴 prompt 꼬리에도 붙인다. 기존 "한국어로 작성하세요" 지시문 다수가 user 프롬프트 본문
 *    안에 있고, 모델은 user 턴의 마지막 지시를 강하게 가중한다.
 */
function applyOutputLocale(request: LLMRequest): LLMRequest {
  const directive = buildOutputLanguageDirective(toAiLocale(request.locale), {
    register: request.outputRegister === "persona" ? "persona" : undefined,
  });
  if (!directive) return settleRecognitionRequest(request);
  // Only answer-voice-v6 prompts change here; every other request keeps its text.
  return settleRecognitionRequest({
    ...request,
    // Cache creation and every provider use this same normalization. The guide
    // explicitly excludes extraction/classification and preserves wire schemas.
    systemPrompt: [request.systemPrompt || "",
      String(request.systemPrompt || "").includes(CONSULTATION_COUNSEL_GUIDE) ? "" : CONSULTATION_COUNSEL_GUIDE,
      directive].filter(Boolean).join("\n\n"),
    prompt: `${request.prompt}\n\n${directive}`,
    ...(request.optionalPrompt ? {optionalPrompt:{...request.optionalPrompt, baseline:`${request.optionalPrompt.baseline}\n\n${directive}`}} : {}),
  });
}

export async function callLLM(
  request: LLMRequest,
  env?: CloudflareEnv,
): Promise<LLMResponse> {
  // Text with revocable context cannot share response caches, prefix handles or alternate wire parts.
  const localized = applyOutputLocale(request.optionalPrompt
    ? { ...request, cache: undefined, geminiCachedContent: undefined, geminiParts: undefined }
    : request);
  if (isStagingLlmMockEnabled(env)) {
    return buildStagingMockResponse(localized);
  }
  if (localized.cache?.store) {
    const result = await withLLMCache(localized, (req) => callLLMUncached(req, env), localized.cache);
    // Earlier releases could store partial text alongside a blocked finish reason.
    assertAllowedFinish(result.finishReason);
    return result;
  }
  return callLLMUncached(localized, env);
}
