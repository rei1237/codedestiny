import { getEnv } from "./lib/env.js";
// 결제수단 판정 정본. coin-gate 의 갈래를 billing.js 와 같은 규칙으로 정하기 위해 여기서 쓴다
// (라우터에 별칭 목록을 복제하지 않는다 — 그 복제가 신·구 구현이 갈리던 원인이었다).
import { PAYMENT_METHODS, resolvePaymentCommandFromBody } from "./lib/payment-service.js";
import { enforceAiRouteSecurity } from "./lib/security/index.js";
import { readBoundedText } from "./lib/request-body.js";
import { resolveAiLocaleForRequest, runWithAiLocale } from "./lib/ai-locale-context.js";
import { withDbScopes } from "./lib/db-scope.js";
import { withEngineRollout } from "./lib/engine-rollout.js";
import { withStagingLlmRouting } from "./lib/staging-real-llm.js";
// 지오코딩 좌표의 시간대 판정. 경도만 보면 서울이 "UTC+8" 로 나와 차트가 1시간 어긋난다.
import { geocodePlace } from "./lib/geocode.js";

const ROUTE_METRICS_STATE = {
  byRoute: Object.create(null),
  total: 0,
};

const ROUTE_METRIC_FLUSH_EVERY = 500;
const PEXELS_IMAGE_ROUTE_CACHE = new Map();
const PEXELS_SECTION_IMAGES = {
  saju: "/fuctionassets/saju.webp",
  tarot: "/fuctionassets/tarolove.webp",
  astrology: "/fuctionassets/jumsung.webp",
  ziwei: "/fuctionassets/jami.webp",
  sukuyo: "/fuctionassets/sukyo.webp",
  vedic: "/fuctionassets/veda.webp",
  dream: "/fuctionassets/heamong.webp",
  famous: "/fuctionassets/placeholder.webp",
  career: "/fuctionassets/placeholder.webp",
  love: "/fuctionassets/flower4.webp",
  wealth: "/fuctionassets/placeholder.webp",
  health: "/fuctionassets/meditation.webp",
  default: "/fuctionassets/premiumstar.webp",
};

const PEXELS_SECTION_QUERIES = {
  saju: { query: "mystical astrology stars cosmic sky five elements", fallbackAlt: "별의 기운이 맴도는 사주 에너지" },
  tarot: { query: "mystic tarot cards stars nebula night sky", fallbackAlt: "카드 속 별빛으로 열리는 이야기" },
  astrology: { query: "astrology zodiac stars cosmic night sky", fallbackAlt: "천체 리듬이 스미는 점성의 하늘" },
  ziwei: { query: "purple galaxy stars cosmic astrology chart", fallbackAlt: "북두칠성의 기운이 흘러드는 자리" },
  sukuyo: { query: "moon stars mystical night sky constellation", fallbackAlt: "달빛과 별빛이 가는 길" },
  vedic: { query: "vedic astrology stars cosmic temple night", fallbackAlt: "밤하늘과 신성한 별자리의 흔적" },
  dream: { query: "dreamy moon stars mystical fog night sky", fallbackAlt: "꿈결처럼 피어오르는 운명의 시야" },
  famous: { query: "mystical cosmic portrait silhouette stars", fallbackAlt: "별빛에 둘러싸인 명인의 초상" },
  career: { query: "cosmic stage spotlight stars destiny", fallbackAlt: "무대 위 빛으로 비추는 운명" },
  love: { query: "mystical stars soft light cosmic love", fallbackAlt: "연결되는 마음의 별빛" },
  wealth: { query: "gold stars cosmic abundance mystical", fallbackAlt: "깃발처럼 반짝이는 풍요의 별빛" },
  health: { query: "meditation stars cosmic calm night", fallbackAlt: "고요한 별빛 아래의 치유" },
  default: { query: "mystical cosmos stars nebula night sky", fallbackAlt: "별빛의 정기가 어우러지는 순간" },
};

const PEXELS_IMAGE_ROUTE_SECTIONS = new Set(Object.keys(PEXELS_SECTION_IMAGES));

// 🔴 클라이언트(js/inline/saju-core-bootstrap.js 의 `_famousPexelsQuery`)가 보낼 수 있는
//    문구 전량. 여기에 복제돼 있으므로 드리프트를 테스트가 막는다
//    (__tests__/ui/pexels-query-allowlist.static.test.js).
const PEXELS_FAMOUS_QUERIES = [
  "stadium spotlight night stars athlete",
  "cinema stage spotlight night portrait",
  "concert stage spotlight stars singer",
  "city skyline night lights success",
  "public speech podium spotlight night",
  "ancient manuscript candle stars",
  "mystical cosmic portrait silhouette stars",
];

/**
 * 🔴 캐시 키가 사용자 쿼리에서 파생되므로 허용목록으로 키 공간을 닫는다.
 *
 * 닫기 전에는 `/api/pexels-image?query=<아무거나>` 로 (a) 캐시 맵을 상한 없이 키우고
 * (b) 미스마다 Pexels 유료 쿼터를 한 번씩 태울 수 있었다. 이 라우트는 인증도 레이트리밋도
 * 없다(worker/index.js 의 라우팅 참고). 목록에 없는 쿼리는 **거부하지 않고 섹션 기본값으로
 * 접는다** — 기존 실패 경로를 늘리지 않으면서 상류 호출 종류를 상수 개수로 묶는 것이 목적이다.
 */
const PEXELS_ALLOWED_QUERIES = new Set([
  ...Object.values(PEXELS_SECTION_QUERIES).map((meta) => meta.query),
  ...PEXELS_FAMOUS_QUERIES,
]);

// 🔴 종전 7일은 아이솔레이트 수명보다 훨씬 길어 사실상 아무 일도 하지 않았고, 상한이 없어
//    만료 엔트리가 영원히 남았다. 이 캐시의 목적은 같은 아이솔레이트 안의 반복 요청 흡수다.
const PEXELS_IMAGE_ROUTE_CACHE_TTL_MS = 1000 * 60 * 60;
const PEXELS_IMAGE_ROUTE_CACHE_MAX_ENTRIES = 64;


function getPexelsSection(value) {
  const key = String(value || "default").trim().toLowerCase();
  return PEXELS_IMAGE_ROUTE_SECTIONS.has(key) ? key : "default";
}

function getPexelsApiKey(env) {
  return String(
    env?.PEXELS_API_KEY
    || env?.REACT_APP_PEXELS_API_KEY
    || env?.VITE_PEXELS_API_KEY
    || env?.PEXELS_APIKEY
    || env?.PEXES_APIKEY
    || "",
  ).trim();
}

function getPexelsFailureStatus(status) {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 429) return "rate-limited";
  if (status >= 500) return "server-error";
  return "empty";
}

function normalizePexelsQuery(rawQuery, section) {
  const query = String(rawQuery || "").trim();
  if (!PEXELS_ALLOWED_QUERIES.has(query)) return PEXELS_SECTION_QUERIES[section].query;
  return query;
}

/** \uce90\uc2dc\uac00 \ubb34\ud55c\ud788 \uc790\ub77c\uc9c0 \uc54a\uac8c \ub9cc\ub8cc\ubd84\uc744 \uac77\uace0 \uc624\ub798\ub41c \uac83\ubd80\ud130 \ubc84\ub9b0\ub2e4(cms-cache.js \uc758 memo \uc640 \uac19\uc740 \ubc29\uc2dd). */
function rememberPexelsImage(cacheKey, image) {
  if (PEXELS_IMAGE_ROUTE_CACHE.has(cacheKey)) PEXELS_IMAGE_ROUTE_CACHE.delete(cacheKey);
  const now = Date.now();
  PEXELS_IMAGE_ROUTE_CACHE.set(cacheKey, { expiresAt: now + PEXELS_IMAGE_ROUTE_CACHE_TTL_MS, image });
  for (const [key, entry] of PEXELS_IMAGE_ROUTE_CACHE) {
    if (entry.expiresAt <= now) PEXELS_IMAGE_ROUTE_CACHE.delete(key);
  }
  while (PEXELS_IMAGE_ROUTE_CACHE.size > PEXELS_IMAGE_ROUTE_CACHE_MAX_ENTRIES) {
    const oldestKey = PEXELS_IMAGE_ROUTE_CACHE.keys().next().value;
    if (oldestKey === undefined) break;
    PEXELS_IMAGE_ROUTE_CACHE.delete(oldestKey);
  }
}

async function handlePexelsImageRequest(request, env) {
  const url = new URL(request.url);
  const section = getPexelsSection(url.searchParams.get("section"));
  const normalizedQuery = normalizePexelsQuery(url.searchParams.get("query"), section);
  const fallbackMeta = PEXELS_SECTION_QUERIES[section] || PEXELS_SECTION_QUERIES.default;
  const fallback = {
    src: PEXELS_SECTION_IMAGES[section] || PEXELS_SECTION_IMAGES.default,
    alt: fallbackMeta.fallbackAlt || `${normalizedQuery}의 별빛 장면`,
    source: "fallback",
  };
  const cacheKey = `${section}:${normalizedQuery}`;
  const cached = PEXELS_IMAGE_ROUTE_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return jsonResponse(request, env, cached.image);
  }

  const apiKey = getPexelsApiKey(env);
  if (!apiKey) {
    return jsonResponse(request, env, { ...fallback, status: "missing-key" });
  }

  try {
    const pexelsUrl = new URL("https://api.pexels.com/v1/search");
    pexelsUrl.searchParams.set("query", normalizedQuery);
    pexelsUrl.searchParams.set("per_page", "8");
    pexelsUrl.searchParams.set("orientation", "landscape");
    pexelsUrl.searchParams.set("size", "large");
    pexelsUrl.searchParams.set("locale", "en-US");

    const response = await fetch(pexelsUrl, {
      headers: { Authorization: apiKey },
    });
    if (!response.ok) {
      return jsonResponse(request, env, { ...fallback, status: getPexelsFailureStatus(response.status) });
    }

    const payload = await response.json().catch(() => null);
    const photos = Array.isArray(payload?.photos) ? payload.photos : [];
    const photo = photos.find((item) => item?.src?.landscape || item?.src?.large2x || item?.src?.large || item?.src?.medium);
    const src = photo?.src?.landscape || photo?.src?.large2x || photo?.src?.large || photo?.src?.medium;
    if (!src) {
      return jsonResponse(request, env, { ...fallback, status: "empty" });
    }

    const image = {
      src,
      alt: photo?.alt || fallback.alt,
      credit: photo?.photographer || null,
      creditUrl: photo?.photographer_url || photo?.url || null,
      source: "pexels",
      status: "ok",
    };
    rememberPexelsImage(cacheKey, image);
    return jsonResponse(request, env, image);
  } catch {
    return jsonResponse(request, env, { ...fallback, status: "network-error" });
  }
}

async function handleGeocodeRequest(request, env) {
  const result = await geocodePlace(new URL(request.url).searchParams.get("place"));
  return jsonResponse(request, env, result.data, { status: result.status });
}

const RUNTIME_KEY_MATRIX_CACHE_TTL_MS = 30000;
const RUNTIME_KEY_MATRIX_CACHE = {
  expiresAt: 0,
  value: null,
};

const CLIENT_API_TRACE_ALLOWED_SOURCES = new Set([
  "static:index-session-cache",
  "app:user-session-cache",
  "app:auth-store",
  "app:billing-client",
  "app:points",
  "app:points-history",
  "app:me",
  "legacy:destiny-profile",
  "feature:coin-gate",
]);
const CLIENT_API_TRACE_STARTS = new WeakMap();
const CLIENT_API_TRACE_LOGGED = new WeakSet();

let runtimeKeyMatrixModulePromise = null;

function isTruthyLike(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "on" || normalized === "yes";
}

function nowMs() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }

  return Date.now();
}

function shouldCollectRouteMetrics(env) {
  if (!env) return false;
  return isTruthyLike(getEnv(env, "WORKER_ROUTE_METRICS")) || isTruthyLike(getEnv(env, "WORKER_ROUTE_TRACE"));
}

function shouldCollectClientApiTrace(env) {
  return isTruthyLike(getEnv(env, "WORKER_CLIENT_API_TRACE"));
}

function getClientApiTraceSource(request) {
  const source = String(request?.headers?.get("x-code-destiny-client") || "").trim().toLowerCase();
  return CLIENT_API_TRACE_ALLOWED_SOURCES.has(source) ? source : "";
}

function logClientApiTrace(request, response) {
  if (!request || !response || CLIENT_API_TRACE_LOGGED.has(request)) return;
  const startedAt = CLIENT_API_TRACE_STARTS.get(request);
  const source = getClientApiTraceSource(request);
  if (!Number.isFinite(startedAt) || !source) return;

  CLIENT_API_TRACE_LOGGED.add(request);
  let pathname = "";
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    pathname = "unknown";
  }

  const status = Number(response.status) || 0;
  const payload = {
    event: "client-api-trace",
    clientSource: source,
    method: String(request.method || "GET").toUpperCase(),
    path: pathname,
    status,
    requestId: String(request.headers.get("x-request-id") || request.headers.get("cf-ray") || "").slice(0, 120),
    durationMs: Math.max(0, Math.round(nowMs() - startedAt)),
    retryable: status === 0 || status === 429 || status === 503 || status === 504 || status >= 500,
  };

  try {
    const logger = status >= 500 ? console.warn : console.log;
    logger("[client-api-trace]", JSON.stringify(payload));
  } catch {
    // Observability must never change the response path.
  }
}

function recordRouteMetrics(routeName, durationMs, statusCode = 200, errored = false) {
  const target = String(routeName || "unknown").trim() || "unknown";
  const normalizedCode = Number.isFinite(Number(statusCode)) ? Number(statusCode) : 500;
  const stats = ROUTE_METRICS_STATE.byRoute[target] || {
    count: 0,
    totalMs: 0,
    minMs: Infinity,
    maxMs: 0,
    errors: 0,
    lastMs: 0,
  };
  const rawMs = Number(durationMs);
  const ms = Number.isFinite(rawMs) ? Math.max(0, rawMs) : 0;

  stats.count += 1;
  stats.totalMs += ms;
  stats.lastMs = ms;
  if (ms < stats.minMs) stats.minMs = ms;
  if (ms > stats.maxMs) stats.maxMs = ms;
  if (errored || normalizedCode >= 500) stats.errors += 1;

  ROUTE_METRICS_STATE.byRoute[target] = stats;
  ROUTE_METRICS_STATE.total += 1;

  if (!ROUTE_METRICS_STATE.lastFlushAt) ROUTE_METRICS_STATE.lastFlushAt = 0;
  if ((ROUTE_METRICS_STATE.total % ROUTE_METRIC_FLUSH_EVERY) === 0) {
    const now = Date.now();
    if (now - ROUTE_METRICS_STATE.lastFlushAt >= 30000) {
      ROUTE_METRICS_STATE.lastFlushAt = now;
      console.log("[worker-route-metrics]", JSON.stringify({
        totalRequests: ROUTE_METRICS_STATE.total,
        activeRoutes: Object.keys(ROUTE_METRICS_STATE.byRoute).length,
      }));
    }
  }
}

async function runWithRouteMetrics(routeName, env, task, metricsEnabled = shouldCollectRouteMetrics(env)) {
  if (!metricsEnabled) {
    return task();
  }

  const startedAt = nowMs();
  let statusCode = 200;
  let errored = false;

  try {
    const response = await task();
    statusCode = Number(response?.status) || 200;
    return response;
  } catch (error) {
    errored = true;
    statusCode = 500;
    throw error;
  } finally {
    recordRouteMetrics(routeName, nowMs() - startedAt, statusCode, errored);
  }
}

function normalizeRouteMetricBuckets() {
  const buckets = Object.entries(ROUTE_METRICS_STATE.byRoute).map(([route, metric]) => {
    const count = Number(metric?.count || 0);
    const totalMs = Number(metric?.totalMs || 0);
    return {
      route,
      count,
      errors: Number(metric?.errors || 0),
      avgMs: count > 0 ? Math.round(totalMs / count * 100) / 100 : 0,
      minMs: Number.isFinite(Number(metric?.minMs)) ? Number(metric?.minMs) : 0,
      maxMs: Number(metric?.maxMs || 0),
      lastMs: Number(metric?.lastMs || 0),
    };
  });

  buckets.sort((a, b) => b.count - a.count || b.avgMs - a.avgMs);
  return {
    total: ROUTE_METRICS_STATE.total,
    routes: buckets,
  };
}

function normalizeRouteMetricName(routeName) {
  const normalized = String(routeName || "")
    .trim()
    .toLowerCase()
    .replace(/^\/+/, "");
  if (!normalized) return "";
  return normalized.startsWith("api/") ? normalized : `api/${normalized}`;
}

function routeMetricNameFromModulePath(modulePath) {
  const fileName = String(modulePath || "")
    .split("/")
    .pop()
    .replace(/\.js$/i, "")
    .trim()
    .toLowerCase();
  if (!fileName) return "";
  return normalizeRouteMetricName(fileName);
}

function routeMetricNameFromExportName(exportName) {
  const raw = String(exportName || "").replace(/^handle/, "").replace(/Routes?$/, "");
  if (!raw) return "";
  return normalizeRouteMetricName(
    raw.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase(),
  );
}

function hasRouteMetricsToken(request, env) {
  const token = String(getEnv(env, "WORKER_ROUTE_METRICS_TOKEN") || "").trim();
  if (!token) return true;

  const headerToken = request.headers.get("x-cd-route-metrics-token") || "";
  const bearer = request.headers.get("authorization") || "";
  const bearerToken = bearer.startsWith("Bearer ") ? bearer.slice(7).trim() : "";
  return headerToken === token || bearerToken === token;
}

function createLazyRouteHandler(modulePath, loadModule, exportName, routeNameOverride) {
  let modulePromise = null;
  const metricRouteName = normalizeRouteMetricName(
    routeNameOverride || routeMetricNameFromModulePath(modulePath) || routeMetricNameFromExportName(exportName),
  );

  return async (...args) => {
    const env = args[1] || {};

    if (!modulePromise) {
      modulePromise = loadModule().catch((error) => {
        modulePromise = null;
        throw error;
      });
    }

    const executeHandler = async () => {
      const moduleExports = await modulePromise;
      const handler = moduleExports?.[exportName];
      if (typeof handler !== "function") {
        throw new Error(`[worker-route-loader] Missing handler ${exportName} in ${modulePath}`);
      }
      return handler(...args);
    };

    const metricsEnabled = shouldCollectRouteMetrics(env);
    const runRoute = () => (metricsEnabled
      ? runWithRouteMetrics(metricRouteName, env, executeHandler, metricsEnabled)
      : executeHandler());

    // 46개 라우트가 전부 이 팩토리를 통과하므로, AI 출력 로케일은 여기 한 곳에서만 잡으면 된다.
    // 컨텍스트가 없으면(cron 등) 하위에서 ko 로 떨어진다 — fail-safe.
    return runWithAiLocale(await resolveAiLocaleForRequest(args[0]), runRoute);
  };
}

const handleAuthRoutes = createLazyRouteHandler("./routes/auth.js", () => import("./routes/auth.js"), "handleAuthRoutes");
const handleAuthMeRoute = createLazyRouteHandler("./routes/auth-me.js", () => import("./routes/auth-me.js"), "handleAuthMeRoute", "api/auth/me");
const handleAppStoreRoutes = createLazyRouteHandler("./routes/app-store.js", () => import("./routes/app-store.js"), "handleAppStoreRoutes", "api/app-store");
const handleAdminRoutes = createLazyRouteHandler("./routes/admin.js", () => import("./routes/admin.js"), "handleAdminRoutes");
const handleFortuneRoutes = createLazyRouteHandler("./routes/fortune.js", () => import("./routes/fortune.js"), "handleFortuneRoutes");
const handleFortuneTodayRoutes = createLazyRouteHandler("./routes/fortune-today.js", () => import("./routes/fortune-today.js"), "handleFortuneTodayRoutes");
const handlePromptHubRoutes = createLazyRouteHandler("./routes/prompt-hub.js", () => import("./routes/prompt-hub.js"), "handlePromptHubRoutes", "api/prompt-hub");
const handleHoneyUnlockRoutes = createLazyRouteHandler("./routes/honey-unlocks.js", () => import("./routes/honey-unlocks.js"), "handleHoneyUnlockRoutes", "api/honey/unlocks");
const handleFusionFortuneRoutes = createLazyRouteHandler("./routes/fusion-fortune.js", () => import("./routes/fusion-fortune.js"), "handleFusionFortuneRoutes", "api/fusion-fortune");
const handleFortuneChatRoutes = createLazyRouteHandler("./routes/fortune-chat.js", () => import("./routes/fortune-chat.js"), "handleFortuneChatRoutes", "api/fortune-chat");
const handleTarotRoutes = createLazyRouteHandler("./routes/tarot.js", () => import("./routes/tarot.js"), "handleTarotRoutes");
const handleCelestialHarmonyRoutes = createLazyRouteHandler("./routes/celestial-harmony.js", () => import("./routes/celestial-harmony.js"), "handleCelestialHarmonyRoutes");
const handlePaymentRoutes = createLazyRouteHandler("./routes/payments.js", () => import("./routes/payments.js"), "handlePaymentRoutes", "payments");
const handleMusicRoutes = createLazyRouteHandler("./routes/music.js", () => import("./routes/music.js"), "handleMusicRoutes", "api/music");
const handleLifeBookAiRoutes = createLazyRouteHandler("./routes/life-book-ai.js", () => import("./routes/life-book-ai.js"), "handleLifeBookAiRoutes", "api/life-book-ai");
const handleSajuGuardianImageRoutes = createLazyRouteHandler("./routes/guardian-image.js", () => import("./routes/guardian-image.js"), "handleSajuGuardianImageRoutes", "api/guardian");
const handleLoveSecretAiRoutes = createLazyRouteHandler("./routes/love-secret-ai.js", () => import("./routes/love-secret-ai.js"), "handleLoveSecretAiRoutes", "api/love-secret-ai");
const handleRelationshipBoundaryTestRoutes = createLazyRouteHandler("./routes/relationship-boundary-test.js", () => import("./routes/relationship-boundary-test.js"), "handleRelationshipBoundaryTestRoutes", "api/relationship-boundary-test");
const handleSajuNewYearRoutes = createLazyRouteHandler("./routes/saju-new-year.js", () => import("./routes/saju-new-year.js"), "handleSajuNewYearRoutes");
const handleNewYearAiRoutes = createLazyRouteHandler("./routes/new-year-ai.js", () => import("./routes/new-year-ai.js"), "handleNewYearAiRoutes", "api/new-year-ai");
const handleSajuCompatPremiumRoutes = createLazyRouteHandler("./routes/saju-compat-premium.js", () => import("./routes/saju-compat-premium.js"), "handleSajuCompatPremiumRoutes", "api/saju-compat-premium");
const handleVedicAiRoutes = createLazyRouteHandler("./routes/vedic-ai.js", () => import("./routes/vedic-ai.js"), "handleVedicAiRoutes", "api/vedic-ai");
const handleKarmaDestinyAiRoutes = createLazyRouteHandler("./routes/karma-destiny-ai.js", () => import("./routes/karma-destiny-ai.js"), "handleKarmaDestinyAiRoutes", "api/karma-destiny-ai");
const handleZiweiAiRoutes = createLazyRouteHandler("./routes/ziwei-ai.js", () => import("./routes/ziwei-ai.js"), "handleZiweiAiRoutes", "api/ziwei-ai");
// 심화 자미두수 PDF (ZIWEI_DEEP_PDF) — 회당 결제 LLM 15챕터 심층 리포트
const handleZiweiDeepReportRoutes = createLazyRouteHandler("./routes/ziwei-deep-report.js", () => import("./routes/ziwei-deep-report.js"), "handleZiweiDeepReportRoutes", "api/ziwei-deep-report");
const handleMasterLoveCodexRoutes = createLazyRouteHandler("./routes/master-love-codex.js", () => import("./routes/master-love-codex.js"), "handleMasterLoveCodexRoutes", "api/master-love-codex");
const handleFortuneTeaHouseRoutes = createLazyRouteHandler("./routes/fortune-tea-house.js", () => import("./routes/fortune-tea-house.js"), "handleFortuneTeaHouseRoutes", "api/fortune-tea-house");
const handleZiweiDaehanRoutes = createLazyRouteHandler("./routes/ziwei-daehan.js", () => import("./routes/ziwei-daehan.js"), "handleZiweiDaehanRoutes");
// 운명의 섬 — 무인증·무DB 결정론 계산(명반→섬 청사진)
const handleZiweiIslandRoutes = createLazyRouteHandler("./routes/ziwei-island.js", () => import("./routes/ziwei-island.js"), "handleZiweiIslandRoutes", "api/ziwei-island");
// 운명의 지도 — 무인증·무DB AI 문장화(규칙 산출 데이터 문장화만, 실패 시 클라 템플릿 폴백)
const handleDestinyCompassRoutes = createLazyRouteHandler("./routes/destiny-compass.js", () => import("./routes/destiny-compass.js"), "handleDestinyCompassRoutes", "api/destiny-compass");
const handleDestinyAnatomyRoutes = createLazyRouteHandler("./routes/destiny-anatomy.js", () => import("./routes/destiny-anatomy.js"), "handleDestinyAnatomyRoutes", "api/destiny-anatomy");
// 운명의 지도 심층 리포트(₩10,000) — 회당 결제 9섹션 LLM 상담. 두 웨이브 동기 생성(waitUntil 금지)
const handleDestinyCompassAiRoutes = createLazyRouteHandler("./routes/destiny-compass-ai.js", () => import("./routes/destiny-compass-ai.js"), "handleDestinyCompassAiRoutes", "api/destiny-compass-ai");
// AI 반려동물 사주 — 무인증·무DB 결정론 계산(프로필→오행 청사진)
const handlePetSajuRoutes = createLazyRouteHandler("./routes/pet-saju.js", () => import("./routes/pet-saju.js"), "handlePetSajuRoutes", "api/pet-saju");
// AI 반려동물 사주 심층 리포트·궁합(각 ₩5,000) — 회당 결제 LLM 서술(결정론 수치는 위 엔진이 계산)
const handlePetSajuAiRoutes = createLazyRouteHandler("./routes/pet-saju-ai.js", () => import("./routes/pet-saju-ai.js"), "handlePetSajuAiRoutes", "api/pet-saju-ai");
// 운명의 섬 12궁 심층 유료 상담(₩20,000) — 별도 상품, ziwei-ai 결제 흐름 복제(runAiRouteWithSecurity)
const handleZiweiIslandAiRoutes = createLazyRouteHandler("./routes/ziwei-island-ai.js", () => import("./routes/ziwei-island-ai.js"), "handleZiweiIslandAiRoutes", "api/ziwei-island-ai");
// 운명의 섬 12궁 심층 리포트(₩5,000) — 정적 결정론 콘텐츠, 영구 해금 상태만 검사
const handleZiweiIslandReportRoutes = createLazyRouteHandler("./routes/ziwei-island-report.js", () => import("./routes/ziwei-island-report.js"), "handleZiweiIslandReportRoutes", "api/ziwei-island-report");
const handleDreamRoutes = createLazyRouteHandler("./routes/dream.js", () => import("./routes/dream.js"), "handleDreamRoutes");
const handleDebugRoutes = createLazyRouteHandler("./routes/debug.js", () => import("./routes/debug.js"), "handleDebugRoutes");
const handleYogaGuruRoutes = createLazyRouteHandler("./routes/yoga-guru.js", () => import("./routes/yoga-guru.js"), "handleYogaGuruRoutes");
const handleSajuCompatBasicRoutes = createLazyRouteHandler("./routes/saju-compat-basic.js", () => import("./routes/saju-compat-basic.js"), "handleSajuCompatBasicRoutes");
const handleConceptConsultRoutes = createLazyRouteHandler("./routes/concept-consult.js", () => import("./routes/concept-consult.js"), "handleConceptConsultRoutes");
const handlePaidNarrativeRetryRoutes = createLazyRouteHandler("./routes/paid-narrative-retry.js", () => import("./routes/paid-narrative-retry.js"), "handlePaidNarrativeRetryRoutes");
const handleDestinyFlowerRoutes = createLazyRouteHandler("./routes/destiny-flower.js", () => import("./routes/destiny-flower.js"), "handleDestinyFlowerRoutes");
const handleHeukwolRoutes = createLazyRouteHandler("./routes/heukwol.js", () => import("./routes/heukwol.js"), "handleHeukwolRoutes");
const handleSibylRoutes = createLazyRouteHandler("./routes/sibyl.js", () => import("./routes/sibyl.js"), "handleSibylRoutes");
const handleOracleRoutes = createLazyRouteHandler("./routes/oracle.js", () => import("./routes/oracle.js"), "handleOracleRoutes");
const handlePaidNarrativeIntentRoutes = createLazyRouteHandler("./routes/paid-narrative-intent.js", () => import("./routes/paid-narrative-intent.js"), "handlePaidNarrativeIntentRoutes");
const handleAnimalTotemRoutes = createLazyRouteHandler("./routes/animal-totem.js", () => import("./routes/animal-totem.js"), "handleAnimalTotemRoutes", "api/animal-totem");
const handleKasiRoutes = createLazyRouteHandler("./routes/kasi.js", () => import("./routes/kasi.js"), "handleKasiRoutes");
const handleUserRoutes = createLazyRouteHandler("./routes/user.js", () => import("./routes/user.js"), "handleUserRoutes");
const handleProfileRoutes = createLazyRouteHandler("./routes/profile.js", () => import("./routes/profile.js"), "handleProfileRoutes");
const handleRecordRoutes = createLazyRouteHandler("./routes/records.js", () => import("./routes/records.js"), "handleRecordRoutes");
const handleProfileListRoute = createLazyRouteHandler("./routes/profile-list.js", () => import("./routes/profile-list.js"), "handleProfileListRoute", "api/profile");
const handleAccessStateRoutes = createLazyRouteHandler("./routes/access-state.js", () => import("./routes/access-state.js"), "handleAccessStateRoutes", "api/me/access-state");
// 영냥이 상담·보관함 API (app/yeongnyangi/)
const handleYeongnyangiRoutes = createLazyRouteHandler("./routes/yeongnyangi.js", () => import("./routes/yeongnyangi.js"), "handleYeongnyangiRoutes", "api/yeongnyangi");
const handleSubscriptionRoutes = createLazyRouteHandler("./routes/subscriptions.js", () => import("./routes/subscriptions.js"), "handleSubscriptionRoutes");
const handleAstrologyAiRoutes = createLazyRouteHandler("./routes/astrology-ai.js", () => import("./routes/astrology-ai.js"), "handleAstrologyAiRoutes");
const handleNeoOperationRoomRoutes = createLazyRouteHandler("./routes/neo-operation-room.js", () => import("./routes/neo-operation-room.js"), "handleNeoOperationRoomRoutes", "api/neo-operation-room");
const handleAstroRoutes = createLazyRouteHandler("./routes/astro.js", () => import("./routes/astro.js"), "handleAstroRoutes");
const handleAstrologyRoutes = createLazyRouteHandler("./routes/astro.js", () => import("./routes/astro.js"), "handleAstrologyRoutes");
const handleSukuyoRoutes = createLazyRouteHandler("./routes/sukuyo.js", () => import("./routes/sukuyo.js"), "handleSukuyoRoutes");
const handleNakshatraRoutes = createLazyRouteHandler("./routes/nakshatra.js", () => import("./routes/nakshatra.js"), "handleNakshatraRoutes");
const handleNakshatraAiRoutes = createLazyRouteHandler("./routes/nakshatra-ai.js", () => import("./routes/nakshatra-ai.js"), "handleNakshatraAiRoutes", "api/nakshatra-ai");
const handleNakshatraPremiumRoutes = createLazyRouteHandler("./routes/nakshatra-premium.js", () => import("./routes/nakshatra-premium.js"), "handleNakshatraPremiumRoutes");
const handleSukuyoCompatibilityAiRoutes = createLazyRouteHandler("./routes/sukuyo-compatibility-ai.js", () => import("./routes/sukuyo-compatibility-ai.js"), "handleSukuyoCompatibilityAiRoutes");
const handleHumanDesignRoutes = createLazyRouteHandler("./routes/human-design.js", () => import("./routes/human-design.js"), "handleHumanDesignRoutes");
const handleHumanDesignReportRoutes = createLazyRouteHandler("./routes/human-design-report.js", () => import("./routes/human-design-report.js"), "handleHumanDesignReportRoutes");
const handleInsightsRoutes = createLazyRouteHandler("./routes/insights.js", () => import("./routes/insights.js"), "handleInsightsRoutes");
const handleCmsRoutes = createLazyRouteHandler("./routes/cms.js", () => import("./routes/cms.js"), "handleCmsRoutes", "api/cms");
const handleReviewRoutes = createLazyRouteHandler("./routes/reviews.js", () => import("./routes/reviews.js"), "handleReviewRoutes");
const handlePopularServicesRoutes = createLazyRouteHandler("./routes/popular-services.js", () => import("./routes/popular-services.js"), "handlePopularServicesRoutes");
const handleActivationRewardRoutes = createLazyRouteHandler("./routes/activation-rewards.js", () => import("./routes/activation-rewards.js"), "handleActivationRewardRoutes", "api/activation-rewards");
const handleFeedbackRoutes = createLazyRouteHandler("./routes/feedback.js", () => import("./routes/feedback.js"), "handleFeedbackRoutes");
const handleContentRoutes = createLazyRouteHandler("./routes/content.js", () => import("./routes/content.js"), "handleContentRoutes");
const handleContentFeedRoutes = createLazyRouteHandler("./routes/content.js", () => import("./routes/content.js"), "handleContentFeedRoutes", "api/content-feed");
const handlePalmRoutes = createLazyRouteHandler("./routes/palm.js", () => import("./routes/palm.js"), "handlePalmRoutes");
const handleDestinyBiasRoutes = createLazyRouteHandler("./routes/destiny-bias.js", () => import("./routes/destiny-bias.js"), "handleDestinyBiasRoutes");
const handleBillingRoutes = createLazyRouteHandler("./routes/billing.js", () => import("./routes/billing.js"), "handleBillingRoutes");
const handleNamingPromptRoutes = createLazyRouteHandler("./routes/naming-prompt.js", () => import("./routes/naming-prompt.js"), "handleNamingPromptRoutes");
const handleAccessRoutes = createLazyRouteHandler("./routes/access.js", () => import("./routes/access.js"), "handleAccessRoutes");
const handleRpgRoutes = createLazyRouteHandler("./routes/rpg.js", () => import("./routes/rpg.js"), "handleRpgRoutes");
// 인생 보정(docs/context/life-calibration.md). 기본 OFF — 라우트가 lifeCalibrationOn(env, "api") 로 404 를 낸다.
const handleLifeCalibrationRoutes = createLazyRouteHandler("./routes/life-calibration.js", () => import("./routes/life-calibration.js"), "handleLifeCalibrationRoutes");
const handleFptiRoutes = createLazyRouteHandler("./routes/fpti.js", () => import("./routes/fpti.js"), "handleFptiRoutes");

async function runAiRouteWithSecurity(request, env, serviceKey, handler, ctx) {
  const security = await enforceAiRouteSecurity({
    request,
    env,
    serviceKey,
    path: new URL(request.url).pathname,
  });
  if (!security.ok) return withCorsHeaders(request, env, security.response);
  // ctx는 즉시-202 + waitUntil 백그라운드 생성이 필요한 라우트(neo)만 사용한다.
  // (request, env) 시그니처의 다른 핸들러는 잉여 인자를 무시한다.
  return withCorsHeaders(request, env, await handler(request, env, ctx));
}

const getRuntimeKeyMatrix = async (env, forceRefresh = false) => {
  const now = Date.now();
  if (!forceRefresh && RUNTIME_KEY_MATRIX_CACHE.value && RUNTIME_KEY_MATRIX_CACHE.expiresAt > now) {
    return RUNTIME_KEY_MATRIX_CACHE.value;
  }

  if (!runtimeKeyMatrixModulePromise) {
    runtimeKeyMatrixModulePromise = import("./lib/key-health.js").catch((error) => {
      runtimeKeyMatrixModulePromise = null;
      throw error;
    });
  }

  const { buildRuntimeKeyMatrix } = await runtimeKeyMatrixModulePromise;
  const value = buildRuntimeKeyMatrix(env);
  RUNTIME_KEY_MATRIX_CACHE.value = value;
  RUNTIME_KEY_MATRIX_CACHE.expiresAt = now + RUNTIME_KEY_MATRIX_CACHE_TTL_MS;
  return value;
};

/**
 * Code Destiny API Worker.
 *
 * Backend-only runtime for /api/*.
 * Auth, payment, fortune, premium, lifebook, love-secret-ai, and ziwei-ai routes run natively.
 * API_UPSTREAM_ORIGIN remains optional as a fallback for unported API groups.
 */

const DEFAULT_ALLOWED_ORIGINS = [
  "capacitor://localhost",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:4000",
  "https://code-destiny.com",
  "https://www.code-destiny.com",
  "https://code-destiny.pages.dev",
  "https://codedestiny.pages.dev",
];

const NO_CACHE_CONTROL = "no-store, no-cache, must-revalidate";

function applyNoCacheHeaders(headers) {
  headers.set("Cache-Control", NO_CACHE_CONTROL);
  headers.set("Pragma", "no-cache");
}

function buildNoCacheRedirectResponse(location, status = 302) {
  const headers = new Headers({ Location: location });
  applyNoCacheHeaders(headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(null, { status, headers });
}

function buildOAuthCallbackShimHtmlResponse(provider) {
  const callbackPath = `/api/auth/oauth/${provider}/callback`;
  const callbackPathJson = JSON.stringify(callbackPath);
  const body = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Code Destiny</title></head><body><p>Connecting login.</p><script>location.replace(${callbackPathJson}+location.search+location.hash);</script><noscript><a href="${callbackPath}">${callbackPath}</a></noscript></body></html>`;
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "X-Robots-Tag": "noindex, nofollow",
  });
  applyNoCacheHeaders(headers);
  return new Response(body, { status: 200, headers });
}

function buildOAuthCallbackShimResponse(request, provider) {
  if (provider !== "kakao") return buildOAuthCallbackShimHtmlResponse(provider);

  const sourceUrl = new URL(request.url);
  if (sourceUrl.searchParams.has("social_grant")) {
    const loginUrl = new URL("/login", sourceUrl.origin);
    loginUrl.searchParams.set("authError", provider);
    loginUrl.searchParams.set("social_error", "expired_callback");
    if (provider === "kakao") {
      console.info("[Kakao Callback] loopGuardTriggered", JSON.stringify({
        routePath: sourceUrl.pathname,
        redirectTarget: "/login",
      }));
    }
    return buildNoCacheRedirectResponse(loginUrl.toString());
  }

  const callbackUrl = new URL(`/api/auth/oauth/${provider}/callback`, sourceUrl.origin);
  callbackUrl.search = sourceUrl.search;
  return buildNoCacheRedirectResponse(callbackUrl.toString());
}

function normalizeOrigin(rawValue) {
  const value = String(rawValue || "").trim().replace(/\/+$/, "");
  if (!value) return "";

  try {
    return new URL(value).origin;
  } catch (e) {
    return "";
  }
}

function splitCsv(rawValue) {
  return String(rawValue || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function getAllowedOrigins(env) {
  return new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...splitCsv(env.CORS_ORIGIN),
    normalizeOrigin(env.AUTH_FRONTEND_BASE_URL),
    normalizeOrigin(env.SITE_BASE_URL),
    normalizeOrigin(env.AUTH_URL),
  ].filter(Boolean));
}

function isProductionRuntime(env) {
  const nodeEnv = String(getEnv(env, "NODE_ENV") || "").trim().toLowerCase();
  if (nodeEnv === "production") return true;

  const appEnv = String(getEnv(env, "APP_ENV") || getEnv(env, "DEPLOY_ENV") || getEnv(env, "ENVIRONMENT") || "").trim().toLowerCase();
  return appEnv === "prod" || appEnv === "production";
}

function isAllowedOrigin(origin, env) {
  if (!origin) return true;
  if (origin === "null") return false;

  const allowedOrigins = getAllowedOrigins(env);
  if (allowedOrigins.has(origin)) return true;

  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol !== "http:" && protocol !== "https:") return false;
    // credentialed CORS는 실제 웹 표면만 명시 허용 (서브도메인 와일드카드 금지 —
    // assets/music 등 정적 CDN 서브도메인 탈취 시 credentialed 호출을 막는다)
    if (hostname === "code-destiny.com" || hostname === "www.code-destiny.com" || hostname === "api.code-destiny.com") return true;

    // 🔴 프로덕션에서 여는 localhost 는 Capacitor 앱 셸 오리진 하나뿐이다.
    // capacitor.config.ts 의 androidScheme:"https" 때문에 앱 문서 오리진은 정확히 "https://localhost"(포트 없음)다.
    // 예전에는 hostname 만 봐서 임의 포트·http 까지 전부 통과시켰는데, 그러면 피해자 기기의 로컬호스트에서
    // 페이지를 띄울 수 있는 공격자(악성 npm 패키지가 띄운 로컬 서버, 내장 HTTP 서버를 가진 다른 설치 앱)가
    // Access-Control-Allow-Credentials: true 를 받아 인증된 결제·프로필 응답을 그대로 읽을 수 있었다.
    if (origin === "https://localhost") return true;

    // 로컬 개발용 임의 포트는 프로덕션이 아닐 때만. 상시 쓰는 포트(3000/3001/4000)는 이미
    // DEFAULT_ALLOWED_ORIGINS 에 있고, 그 밖의 포트는 CORS_ORIGIN 으로 넣으면 프로덕션에서도 열린다.
    if (!isProductionRuntime(env) && (hostname === "localhost" || hostname === "127.0.0.1")) return true;
  } catch (e) {
    return false;
  }

  return false;
}

function isLocalWorkerRequest(request) {
  try {
    const { hostname } = new URL(request.url);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch (e) {
    return false;
  }
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const fallbackOrigin = normalizeOrigin(env.AUTH_FRONTEND_BASE_URL)
    || normalizeOrigin(env.SITE_BASE_URL)
    || normalizeOrigin(env.AUTH_URL)
    || "https://code-destiny.com";
  const allowOrigin = origin === "null" && isLocalWorkerRequest(request)
    ? "null"
    : (origin && isAllowedOrigin(origin, env) ? origin : fallbackOrigin);

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": request.headers.get("Access-Control-Request-Headers")
      || "Content-Type, Authorization, X-Admin-Token, X-Admin-Subscription-Tier, X-Code-Destiny-Client",
    "Access-Control-Expose-Headers": "X-Request-ID, X-CD-Error-Stage, Server-Timing, Retry-After, ETag, Last-Modified",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function jsonResponse(request, env, body, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("Content-Type", "application/json; charset=utf-8");
  applyNoCacheHeaders(headers);
  for (const [key, value] of Object.entries(getCorsHeaders(request, env))) {
    headers.set(key, value);
  }

  const response = new Response(JSON.stringify(body), {
    ...init,
    headers,
  });
  logClientApiTrace(request, response);
  return response;
}

function resolveHealthBool(env, keys = []) {
  return keys.some((key) => Boolean(getEnv(env, key)));
}

function buildVersionPayload(env) {
  const commit = String(
    getEnv(env, "COMMIT_SHA")
    || getEnv(env, "CF_PAGES_COMMIT_SHA")
    || getEnv(env, "GITHUB_SHA")
    || getEnv(env, "VERCEL_GIT_COMMIT_SHA")
    || "",
  ).trim();
  const commitShort = commit ? commit.slice(0, 12) : "";
  const branch = String(
    getEnv(env, "BRANCH")
    || getEnv(env, "CF_PAGES_BRANCH")
    || getEnv(env, "GITHUB_REF_NAME")
    || getEnv(env, "VERCEL_GIT_COMMIT_REF")
    || "main",
  ).trim();
  const builtAt = String(
    getEnv(env, "BUILT_AT")
    || getEnv(env, "BUILD_TIME")
    || getEnv(env, "DEPLOY_TIME")
    || "",
  ).trim() || null;
  const source = String(getEnv(env, "DEPLOY_SOURCE") || "worker-native").trim() || "worker-native";
  // NODE_ENV stays "production" on staging for security behavior. APP_ENV is the
  // deployment identity and must win only in the public version metadata.
  const environment = String(getEnv(env, "APP_ENV") || getEnv(env, "NODE_ENV") || "production").trim() || "production";
  const deploymentMode = String(getEnv(env, "DEPLOYMENT_MODE") || "manual-pages-only").trim() || "manual-pages-only";
  const appVersion = String(
    getEnv(env, "APP_VERSION")
    || getEnv(env, "BUILD_ID")
    || commitShort
    || "unknown",
  ).trim() || "unknown";

  return {
    ok: true,
    appVersion,
    gitSha: commit || null,
    buildTime: builtAt,
    environment,
    source,
    commit: commit || null,
    commitShort: commitShort || null,
    branch,
    builtAt,
    deploymentMode,
  };
}

function stackSnippet(error) {
  const stack = String(error?.stack || "");
  if (!stack) return "";
  return stack
    .split("\n")
    .slice(0, 4)
    .map((line) => line.trim())
    .join(" | ")
    .slice(0, 600);
}

function parseProviderFromPath(pathname = "") {
  const match = String(pathname).match(/\/api\/auth\/oauth\/([^/]+)\//i);
  return match ? String(match[1] || "").toLowerCase() : "";
}

function getWorkerEnvPresence(env) {
  return {
    hasAuthSecret: Boolean(getEnv(env, "AUTH_SECRET") || getEnv(env, "NEXTAUTH_SECRET")),
    hasJwtSecret: Boolean(getEnv(env, "JWT_SECRET") || getEnv(env, "NEXTAUTH_SECRET")),
    hasAuthUrl: Boolean(getEnv(env, "AUTH_URL") || getEnv(env, "NEXTAUTH_URL")),
    hasAuthApiBaseUrl: Boolean(getEnv(env, "AUTH_API_BASE_URL")),
    hasAuthTrustHost: Boolean(getEnv(env, "AUTH_TRUST_HOST") || getEnv(env, "NEXTAUTH_TRUST_HOST")),
    hasGoogleClientId: Boolean(getEnv(env, "GOOGLE_OAUTH_CLIENT_ID") || getEnv(env, "GOOGLE_CLIENT_ID")),
    hasGoogleClientSecret: Boolean(getEnv(env, "GOOGLE_OAUTH_CLIENT_SECRET") || getEnv(env, "GOOGLE_CLIENT_SECRET")),
    hasMongoUri: Boolean(getEnv(env, "MONGO_URI") || getEnv(env, "MONGODB_URI")),
  };
}

function logWorkerUnhandledError(request, env, error) {
  let pathname = "";
  let host = "";

  try {
    const parsed = new URL(request.url);
    pathname = parsed.pathname || "";
    host = parsed.host || "";
  } catch (e) {
    // ignore parse failure
  }

  const payload = {
    routePath: pathname || "unknown",
    provider: parseProviderFromPath(pathname),
    requestHost: host,
    errorName: String(error?.name || "Error"),
    errorMessage: String(error?.message || "Internal server error").slice(0, 300),
    stackSnippet: stackSnippet(error),
    env: getWorkerEnvPresence(env),
  };

  try {
    console.error("[worker-unhandled]", JSON.stringify(payload));
  } catch (e) {
    console.error("[worker-unhandled]", payload);
  }
}

function withCorsHeaders(request, env, response) {
  for (const [key, value] of Object.entries(getCorsHeaders(request, env))) {
    response.headers.set(key, value);
  }
  if (!response.headers.has("Cache-Control")) applyNoCacheHeaders(response.headers);
  if (!response.headers.has("Pragma")) response.headers.set("Pragma", "no-cache");
  if (response.status === 503 || response.status === 504) {
    const stage = String(response.headers.get("X-CD-Error-Stage") || (response.status === 504 ? "timeout" : "route"));
    if (!response.headers.has("X-Request-ID")) {
      response.headers.set("X-Request-ID", String(request.headers.get("x-request-id") || request.headers.get("cf-ray") || "unknown").slice(0, 120));
    }
    if (!response.headers.has("X-CD-Error-Stage")) response.headers.set("X-CD-Error-Stage", stage);
    if (!response.headers.has("Server-Timing")) response.headers.set("Server-Timing", `cd-error;desc=\"${stage}\"`);
    if (!response.headers.has("Retry-After")) response.headers.set("Retry-After", "2");
  }
  logClientApiTrace(request, response);
  return response;
}

function rewriteRequestPath(request, nextPathname) {
  const rewrittenUrl = new URL(request.url);
  rewrittenUrl.pathname = nextPathname;
  return new Request(rewrittenUrl.toString(), request);
}

function getUpstreamOrigin(env) {
  return normalizeOrigin(env.API_UPSTREAM_ORIGIN);
}

function detectCountry(request) {
  const fromCf = String(request?.cf?.country || "").trim().toUpperCase();
  if (fromCf && fromCf !== "XX") return fromCf;

  const fromHeader = String(request.headers.get("CF-IPCountry") || "").trim().toUpperCase();
  if (fromHeader && fromHeader !== "XX") return fromHeader;

  return "KR";
}

function detectLocale(country) {
  const localeMap = {
    KR: "ko-KR",
    US: "en-US",
    GB: "en-GB",
    AU: "en-AU",
    CA: "en-CA",
    SG: "en-SG",
    PH: "en-PH",
    ZA: "en-ZA",
    IN: "hi-IN",
    JP: "ja-JP",
    CN: "zh-CN",
    TW: "zh-TW",
    ES: "es-ES",
    MX: "es-MX",
    CO: "es-CO",
    AR: "es-AR",
    PE: "es-PE",
    FR: "fr-FR",
    DE: "de-DE",
    IT: "it-IT",
    HU: "hu-HU",
    NL: "nl-NL",
    TH: "th-TH",
    VN: "vi-VN",
    MY: "ms-MY",
  };

  if (localeMap[country]) return localeMap[country];
  // Match the Pages country defaults, including territories and shared languages.
  const regionalLanguages = {
    "zh-TW": "HK MO", "ms-MY": "BN", "de-DE": "AT LI CH", "nl-NL": "BE SR",
    "fr-FR": "MC LU SN CI BF ML NE TG BJ GN CD CG GA CM TD CF DJ MG KM SC RE GP MQ GF PF NC",
    "es-ES": "BO CL CR CU DO EC GT HN NI PA PR PY SV UY VE GQ",
  };
  for (const [locale, countries] of Object.entries(regionalLanguages)) {
    if (countries.split(" ").includes(country)) return locale;
  }
  return "en-US";
}

function isLoop(requestUrl, upstreamOrigin) {
  if (!upstreamOrigin) return false;

  try {
    const incoming = new URL(requestUrl);
    const upstream = new URL(upstreamOrigin);
    return incoming.protocol === upstream.protocol
      && incoming.hostname === upstream.hostname
      && incoming.port === upstream.port;
  } catch (e) {
    return false;
  }
}

function isFrontendOrigin(upstreamOrigin, env) {
  const frontendOrigins = new Set([
    normalizeOrigin(env.AUTH_FRONTEND_BASE_URL),
    normalizeOrigin(env.SITE_BASE_URL),
    normalizeOrigin(env.AUTH_URL),
    "https://code-destiny.com",
    "https://www.code-destiny.com",
    "https://code-destiny.pages.dev",
    "https://codedestiny.pages.dev",
  ].filter(Boolean));

  return frontendOrigins.has(upstreamOrigin);
}

function copyRequestHeaders(request) {
  const headers = new Headers(request.headers);
  headers.delete("Host");
  headers.delete("Content-Length");
  headers.delete("CF-Connecting-IP");
  headers.delete("CF-IPCountry");
  headers.delete("CF-Ray");
  headers.delete("CF-Visitor");
  return headers;
}

async function proxyApiRequest(request, env) {
  const upstreamOrigin = getUpstreamOrigin(env);
  if (!upstreamOrigin) {
    const pathname = new URL(request.url).pathname;
    const isAdminPath = pathname.startsWith("/api/admin/") || pathname === "/api/admin";
    // 🔴 404 다, 503 이 아니다. upstream 이 설정되지 않은 배포에서 네이티브로 없는 /api/* 경로는
    // **일시적으로 못 쓰는 게 아니라 그냥 존재하지 않는다.** 503 으로 답하면 두 가지가 망가진다:
    //   ① 클라이언트가 재시도할 이유가 없는 요청을 재시도한다(503 은 재시도 신호다).
    //   ② 오타·구버전 클라이언트의 죽은 경로 호출이 "서버 장애" 처럼 보여, 진짜 인프라 503 과
    //      구분이 안 된다 — 실제로 /api/subscription·/api/profile-cards 같은 미등록 경로가
    //      503 을 뱉고 있었고, 이 바디에는 code 필드가 없어 셸의 재시도 허용목록에도 안 걸려
    //      정체불명 503 으로 남았다.
    // 알려진 prefix 의 미매칭 하위경로는 이미 각 라우터가 404 not_found 를 낸다. 여기만 어긋나 있었다.
    // 진단 정보(requiredKeys/hint)는 그대로 둔다 — upstream 을 정말 붙일 때 필요한 단서다.
    return jsonResponse(request, env, {
      ok: false,
      error: "not_found",
      code: "NOT_FOUND",
      message: "Requested API route does not exist on this deployment.",
      requiredKeys: ["API_UPSTREAM_ORIGIN"],
      impact: isAdminPath ? "미포팅 /api/admin/* 레거시 API" : "미포팅 /api/* 레거시 API",
      hint: isAdminPath
        ? "관리자 비밀번호 게이트는 /api/admin/entry/password 네이티브 지원됨. 그 외 admin API는 API_UPSTREAM_ORIGIN 필요."
        : "현재 네이티브 미포팅 API는 외부 upstream 설정이 필요합니다.",
    }, { status: 404 });
  }

  if (isLoop(request.url, upstreamOrigin)) {
    return jsonResponse(request, env, {
      ok: false,
      error: "api_upstream_loop",
      message: "The API upstream points back to this Worker. Use an external API origin.",
    }, { status: 500 });
  }

  if (isFrontendOrigin(upstreamOrigin, env)) {
    return jsonResponse(request, env, {
      ok: false,
      error: "api_upstream_points_to_frontend",
      message: "The API upstream points to the frontend. Set API_UPSTREAM_ORIGIN to the real external API origin.",
    }, { status: 500 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(upstreamOrigin);
  upstreamUrl.pathname = incomingUrl.pathname;
  upstreamUrl.search = incomingUrl.search;

  const headers = copyRequestHeaders(request);
  headers.set("X-Forwarded-Host", incomingUrl.host);
  headers.set("X-Forwarded-Proto", incomingUrl.protocol.replace(":", ""));
  headers.set("X-Code-Destiny-Worker", "api-gateway");

  const method = request.method.toUpperCase();
  const init = {
    method,
    headers,
    redirect: "manual",
  };

  if (method !== "GET" && method !== "HEAD") {
    init.body = request.body;
  }

  const response = await fetch(upstreamUrl.toString(), init);
  const responseHeaders = new Headers(response.headers);
  applyNoCacheHeaders(responseHeaders);
  for (const [key, value] of Object.entries(getCorsHeaders(request, env))) {
    responseHeaders.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

// worker/wrangler.toml 의 crons 배열과 반드시 같은 문자열이어야 한다. 다르면 재조정이 영영 안 돌거나,
// 반대로 일일 태스크가 10분마다 도는 사고가 난다.
// 🔴 worker/wrangler.staging.toml 은 crons = [] 라 스테이징에서는 재조정이 돌지 않는다. 거기서 pending 주문은
// 사용자 확정·웹훅으로만 마무리되므로, 스테이징 결제 검증에서 "크론이 정리해 준다"를 기대하지 말 것.
const PAYMENT_RECONCILE_CRON = "*/10 * * * *";

// 진입 핸들러 본문. 워커에 내보내는 것은 맨 아래 withDbScopes(app) 다.
const app = {
  async fetch(request, env, ctx) {
    if (shouldCollectClientApiTrace(env) && getClientApiTraceSource(request)) {
      CLIENT_API_TRACE_STARTS.set(request, nowMs());
    }
    try {
      const url = new URL(request.url);

      if (url.pathname.startsWith('/api/toss/')) {
        const {handleTossRoutes} = await import('./toss/routes.js');
        return handleTossRoutes(request, env);
      }

      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: getCorsHeaders(request, env),
        });
      }

      if(url.pathname.startsWith('/api/business/')){
        if (!isAllowedOrigin(request.headers.get('Origin'),env)) return new Response(null,{status:403});
        const {handleBusinessApi}=await import('./business-api/routes.js');
        return withCorsHeaders(request,env,await handleBusinessApi(request,env));
      }
      const oauthCallbackPageMatch = url.pathname.match(/^\/auth\/(google|naver|kakao)\/callback$/);
      if (request.method === "GET" && oauthCallbackPageMatch) {
        return buildOAuthCallbackShimResponse(request, String(oauthCallbackPageMatch[1] || "").toLowerCase());
      }

      if (url.pathname === "/api/health") {
        return runWithRouteMetrics("api/health", env, async () => {
          const upstreamOrigin = getUpstreamOrigin(env);
          const keyMatrix = await getRuntimeKeyMatrix(env, url.searchParams.get("refresh") === "1");
          const brokenFeatures = keyMatrix
            .filter((item) => !item.ok)
            .map((item) => item.feature);
          return jsonResponse(request, env, {
            ok: true,
            service: "code-destiny-api-worker",
            mode: "worker-native",
            backendOnly: true,
            nativeRoutes: ["auth", "admin", "payments", "fortune", "tarot", "celestial-harmony", "premium", "ziwei-ai", "life-book-ai", "love-secret-ai", "karma-destiny-ai", "dream", "yoga-guru", "saju-compat-basic", "sibyl", "oracle", "kasi", "astro", "vedic", "soul-origin", "palm", "destiny-bias", "geo"],
            fallbackProxyMode: upstreamOrigin
              ? (isFrontendOrigin(upstreamOrigin, env) ? "misconfigured" : "enabled")
              : "disabled",
            upstreamConfigured: Boolean(upstreamOrigin),
            routeMetrics: {
              enabled: shouldCollectRouteMetrics(env),
              endpoint: "/api/health/route-metrics",
            },
            keyHealth: {
              ok: brokenFeatures.length === 0,
              brokenFeatures,
              checkEndpoint: "/api/admin/keys",
            },
            legacyMode:
              upstreamOrigin
                ? (isFrontendOrigin(upstreamOrigin, env) ? "misconfigured" : "proxy")
                : "not_configured",
          });
        });
      }

      if (url.pathname === "/api/health/auth-env") {
        return runWithRouteMetrics("api/health/auth-env", env, () => {
          const mongoUriConfigured = resolveHealthBool(env, ["MONGO_URI", "MONGODB_URI"]);
          const mongoDbNameConfigured = resolveHealthBool(env, ["MONGO_DB_NAME", "MONGO_NAME", "MONGODB_DB_NAME"]);
          const jwtSecretConfigured = resolveHealthBool(env, ["JWT_SECRET", "AUTH_SECRET", "NEXTAUTH_SECRET"]);

          return jsonResponse(request, env, {
            ok: true,
            service: "code-destiny-api-worker",
            authEnv: {
              mongoUriConfigured,
              mongoDbNameConfigured,
              jwtSecretConfigured,
            },
          });
        });
      }

      if (url.pathname === "/api/health/route-metrics") {
        return runWithRouteMetrics("api/health/route-metrics", env, () => {
          if (request.method !== "GET") {
            return jsonResponse(request, env, {
              ok: false,
              error: "method_not_allowed",
              message: "Only GET is allowed for route metrics.",
            }, { status: 405 });
          }

          const metricsEnabled = shouldCollectRouteMetrics(env);
          if (!hasRouteMetricsToken(request, env)) {
            return jsonResponse(request, env, {
              ok: false,
              error: "forbidden",
              message: "Route metrics token required.",
            }, { status: 401 });
          }

          const metricPayload = normalizeRouteMetricBuckets();
          const top = Math.min(Math.max(parseInt(url.searchParams.get("top") || "50", 10), 1), 200);
          const queryRoute = String(url.searchParams.get("route") || "").trim().toLowerCase();
          const sort = String(url.searchParams.get("sort") || "count").trim().toLowerCase();

          const filteredRoutes = queryRoute
            ? metricPayload.routes.filter((item) => item.route.includes(queryRoute))
            : metricPayload.routes;

          const sortableRoutes = [...filteredRoutes].sort((a, b) => {
            if (sort === "avg" || sort === "avgms" || sort === "avg_ms") return b.avgMs - a.avgMs;
            if (sort === "min") return a.minMs - b.minMs;
            if (sort === "max") return b.maxMs - a.maxMs;
            if (sort === "errors") return b.errors - a.errors;
            if (sort === "route") return String(a.route).localeCompare(String(b.route));
            return b.count - a.count;
          });

          return jsonResponse(request, env, {
            ok: true,
            enabled: metricsEnabled,
            endpoint: "/api/health/route-metrics",
            total: metricPayload.total,
            routes: sortableRoutes.slice(0, top),
            routeCount: sortableRoutes.length,
            updatedAt: new Date().toISOString(),
          });
        });
      }

      if (url.pathname === "/api/geo") {
        return runWithRouteMetrics("api/geo", env, () => {
          const country = detectCountry(request);
          return jsonResponse(request, env, {
            ok: true,
            country,
            locale: detectLocale(country),
          });
        });
      }

      if (url.pathname === "/api/geocode") {
        return runWithRouteMetrics("api/geocode", env, () => handleGeocodeRequest(request, env));
      }

      if (url.pathname === "/api/version") {
        return runWithRouteMetrics("api/version", env, () => jsonResponse(request, env, buildVersionPayload(env)));
      }

      if (url.pathname === "/api/pexels-image") {
        return runWithRouteMetrics("api/pexels-image", env, () => handlePexelsImageRequest(request, env));
      }

      // Legacy compatibility: 일부 런타임이 /api/status 상태 체크를 사용한다.
      if (url.pathname === "/api/status") {
        return runWithRouteMetrics("api/status", env, () => {
          const version = buildVersionPayload(env);
          const upstreamOrigin = getUpstreamOrigin(env);
          return jsonResponse(request, env, {
            ...version,
            service: "code-destiny-api-worker",
            mode: "worker-native",
            backendOnly: true,
            buildSource: version.source,
            upstreamConfigured: Boolean(upstreamOrigin),
            status: "ok",
          });
        });
      }

      if (url.pathname === "/api/auth/me" && request.method.toUpperCase() === "GET") {
        return withCorsHeaders(request, env, await handleAuthMeRoute(request, env, ctx));
      }

      // ctx: 로그아웃의 세션 폐기를 즉시-응답 + waitUntil 백그라운드로 돌리기 위해 전달.
      if (url.pathname === "/api/auth" || url.pathname.startsWith("/api/auth/")) {
        return withCorsHeaders(request, env, await handleAuthRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/app-store" || url.pathname.startsWith("/api/app-store/")) {
        return withCorsHeaders(request, env, await handleAppStoreRoutes(request, env));
      }

      if (url.pathname === "/api/me/payment-phone") {
        const rewrittenRequest = rewriteRequestPath(request, "/api/auth/me/payment-phone");
        return withCorsHeaders(request, env, await handleAuthRoutes(rewrittenRequest, env));
      }

      // /sitemap.xml 은 정적 종합 사이트맵(scripts/generate-sitemap.mjs 산출물)이 Pages 정적 자산으로 서빙됨.
      // Worker 는 MongoDB Insight 글 전용 사이트맵을 /sitemap-insights.xml 에서만 동적 생성한다.
      if (url.pathname === "/sitemap-insights.xml" || url.pathname === "/rss.xml" || url.pathname === "/insights/rss.xml") {
        const rewrittenRequest = rewriteRequestPath(request, `/api/content-feed${url.pathname}`);
        const routedResponse = await handleContentFeedRoutes(rewrittenRequest, env);
        const response = new Response(routedResponse.body, routedResponse);
        response.headers.set("X-Code-Destiny-Feed", "merged");
        return response;
      }

      // 동적 OG 카드. withCorsHeaders 를 거치지 않는다 — 이미지에 CORS 가 필요 없고,
      // 그 래퍼가 Cache-Control 이 없을 때 no-store 를 기본으로 붙이기 때문이다.
      if (url.pathname === "/api/og" || url.pathname.startsWith("/api/og/")) {
        const { handleOgRoutes } = await import("./routes/og.js");
        return await handleOgRoutes(request, env);
      }

      if (url.pathname === "/api/recommendations" || url.pathname.startsWith("/api/recommendations/")) {
        const { handleRecommendationRoutes } = await import("./routes/recommendations.js");
        return withCorsHeaders(request, env, await handleRecommendationRoutes(request, env));
      }

      if (url.pathname.startsWith("/api/email-marketing/")) {
        const { handleEmailMarketingRoutes } = await import("./routes/email-marketing.js");
        return withCorsHeaders(request, env, await handleEmailMarketingRoutes(request, env));
      }
      if (url.pathname.startsWith("/api/kakao-delivery/")) {
        const { handleKakaoDeliveryRoutes } = await import("./routes/kakao-delivery.js");
        return withCorsHeaders(request, env, await handleKakaoDeliveryRoutes(request, env));
      }
      if (url.pathname.startsWith("/api/kakao-crm/")) {
        const { handleKakaoCrmRoutes } = await import("./routes/kakao-crm.js");
        return withCorsHeaders(request, env, await handleKakaoCrmRoutes(request, env));
      }

      if (url.pathname.startsWith("/api/edition-workshop/test/")) {
        const { readTestProof } = await import("./routes/edition-test-records.js");
        return withCorsHeaders(request, env, await readTestProof(request, env));
      }
      if (url.pathname === "/api/edition-workshop/issue-queue") {
        const { readIssueQueue } = await import("./routes/edition-studio.js");
        return withCorsHeaders(request, env, await readIssueQueue(request, env));
      }

      if (url.pathname === "/api/admin" || url.pathname.startsWith("/api/admin/")) {
        return withCorsHeaders(request, env, await handleAdminRoutes(request, env));
      }

      if (url.pathname === "/api/insights" || url.pathname.startsWith("/api/insights/")) {
        return withCorsHeaders(request, env, await handleInsightsRoutes(request, env));
      }

      // 공개 CMS 번들(인증 없음, 발행본만). 관리자 경로는 /api/admin/cms/* 로 admin.js 가 처리한다.
      if (url.pathname === "/api/cms" || url.pathname.startsWith("/api/cms/")) {
        return withCorsHeaders(request, env, await handleCmsRoutes(request, env));
      }

      // 메인 인기 상담 TOP5(읽기 전용 집계, 순위만 공개).
      if (url.pathname === "/api/popular-services") {
        return withCorsHeaders(request, env, await handlePopularServicesRoutes(request, env));
      }

      // ctx: 승인 대기 후기 운영자 알림을 응답 뒤 백그라운드로 보낸다(routes/reviews.js).
      if (url.pathname === "/api/reviews" || url.pathname.startsWith("/api/reviews/")) {
        return withCorsHeaders(request, env, await handleReviewRoutes(request, env, ctx));
      }

      if (url.pathname.startsWith('/api/activation-rewards/')) {
        return withCorsHeaders(request, env, await handleActivationRewardRoutes(request, env));
      }

      // ctx 를 넘기는 이유: 관리자 알림 메일/웹훅을 응답 이후 백그라운드로 돌려
      // 제보 접수 응답을 지연시키지 않는다(routes/feedback.js handleCreate).
      if (url.pathname === "/api/feedback" || url.pathname.startsWith("/api/feedback/")) {
        return withCorsHeaders(request, env, await handleFeedbackRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/content" || url.pathname.startsWith("/api/content/")) {
        return withCorsHeaders(request, env, await handleContentRoutes(request, env));
      }

      if (url.pathname === "/api/content-feed" || url.pathname.startsWith("/api/content-feed/")) {
        return withCorsHeaders(request, env, await handleContentFeedRoutes(request, env));
      }

      if (url.pathname === "/api/palm" || url.pathname.startsWith("/api/palm/")) {
        return withCorsHeaders(request, env, await handlePalmRoutes(request, env));
      }

      if (url.pathname === "/api/destiny-bias" || url.pathname.startsWith("/api/destiny-bias/")) {
        return withCorsHeaders(request, env, await handleDestinyBiasRoutes(request, env));
      }

      if (url.pathname === "/api/webhooks/portone" || url.pathname === "/api/payments/portone/webhook") {
        // 🔴 이 얼라이어스 블록은 /api/payments 블록보다 **먼저** 평가된다 — PortOne 콘솔의 실제
        // Endpoint URL 이 /api/webhooks/portone 이라, 아래 /api/payments 블록에만 컷오버 훅을 두면
        // 웹훅 트래픽 전부가 훅을 우회해 구 핸들러로 간다. 두 진입을 여기서 같은 판정으로 묶는다.
        if (request.method === "POST") {
          const rewrittenV2Request = rewriteRequestPath(request, "/api/payments/webhook");
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(rewrittenV2Request, env, { prefix: "/api/payments" }));
        }
        // POST 는 위에서 전부 V2 가 받는다. 여기 오는 것은 비-POST 뿐이고, 구 라우터는 /webhook 을 등록하지
        // 않아(2026-10) 인증이 없으면 401, 있어도 404/405 로 끝난다. ctx 는 구 라우터의 공통 시그니처다.
        const rewrittenRequest = rewriteRequestPath(request, "/api/payments/webhook");
        return withCorsHeaders(request, env, await handlePaymentRoutes(rewrittenRequest, env, ctx));
      }

      if (url.pathname === "/api/payments" || url.pathname.startsWith("/api/payments/")) {
        /* 컷오버 완료(2026-08-13). 아래 경로들은 **신규 모듈(worker/payments/)이 정본**이며 env 게이트가
           없다. 예전에는 PAYMENTS_V2_ROUTES allowlist 로 하나씩 열었고 되돌리기는 이름 제거였는데,
           그 구조의 실제 기본값은 "구 코드"였다 — 대시보드 변수가 비거나 오타 하나만 나도 결제 전체가
           조용히 구 로직으로 떨어졌고, 구 로직의 결함(reprice 없는 하드 409·CAS 패배 503)이 바로 그
           장애의 원인이었다. 지금 되돌리기는 PR revert 다(월정석이 2026-08-12 에 먼저 밟은 선례).
           응답은 legacyShape 로 나간다: 서버만 바뀌고 클라이언트는 그대로인 구간에서 키가 어긋나면
           200 이 오고 파싱도 되는데 값만 undefined 라 **에러 없이 화면이 빈다**(worker/payments/compat.js). */
        if (request.method === "GET"
          && /^\/api\/payments\/orders\/[^/]+(?:\/resume)?$/.test(url.pathname)) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, {
            prefix: "/api/payments",
            legacyShape: true,
          }));
        }
        // 웹훅은 서버-서버 경로라 legacyShape 이 필요 없다(PortOne 은 HTTP 상태만 본다).
        // 콘솔 Endpoint 얼라이어스(/api/webhooks/portone)는 위쪽 얼라이어스 블록이 같은 판정으로 처리한다.
        // 🔴 완전일치가 아니라 끝 슬래시 허용 정규식이어야 한다. "===" 였을 때 POST
        // /api/payments/webhook/ 가 이 훅을 비껴가 이 블록 맨 아래의 구 handlePaymentRoutes 폴스루로
        // 떨어졌다 — 그 안의 getRoutePath(worker/lib/http.js)가 끝 슬래시를 지워 "/webhook"으로
        // 인식해, routes/payments.js 의 구 handleWebhook(별도 verifyPortOneWebhookSignature 보유,
        // 2026-09-06 컷오버 때 다른 4개 구 핸들러와 달리 안 지워짐)이 대신 실행됐다(실측).
        // 2026-10 부터 구 라우터는 /webhook 을 등록하지 않아 그런 폴스루는 401/404 로 끝나지만, 서명 검증과
        // 이벤트 원장은 V2 에만 있으므로 이 정규식과 훅 순서는 그대로 지킨다.
        if (request.method === "POST"
          && /^\/api\/payments\/webhook\/*$/.test(url.pathname)) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        if (request.method === "POST" && url.pathname === "/api/payments/analytics-withdrawal") {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        // 주문 발급 컷오버 — 구 prepare 봉투(평면 {message,idempotent,order})를 어댑터가 재현한다.
        if (request.method === "POST"
          && url.pathname === "/api/payments/prepare") {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, {
            prefix: "/api/payments",
            legacyEnvelope: "prepare",
          }));
        }
        // 결제 공개 설정 컷오버 — Mongo 0회 무인증 조회. 봉투는 구 handlePaymentConfig 와 동일.
        if (request.method === "GET"
          && (url.pathname === "/api/payments/config" || url.pathname === "/api/payments/pass-offers")) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        // 이용권(구독) — prepare·confirm 은 같은 주문 계약을 공유하므로 한 단위로 다룬다
        // (한쪽만 V2 면 주문 스킴이 갈린다).
        if (request.method === "POST"
          && (url.pathname === "/api/payments/subscription/prepare" || url.pathname === "/api/payments/subscription/confirm")) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        // 단건 확정 컷오버(2026-09-06) — 구 /api/payments/confirm 을 V2 confirmOrder 로 넘긴다. 경로가
        // 이미 V2 라우터의 "POST /confirm" 이라 재작성 없이 그대로 통과시킨다(구 /api/billing/confirm 도
        // 같은 어댑터로 재작성돼 들어오므로 두 URL 이 한 핸들러를 공유한다).
        // 🔴 구 handleConfirm 은 2026-09-06 에 지웠다 — 이 블록을 걷어내도 되받을 핸들러가 없고
        // POST /api/payments/confirm 은 404 가 된다. 되돌리려면 그 삭제 커밋을 함께 revert 한다.
        if (request.method === "POST"
          && url.pathname === "/api/payments/confirm") {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        if (url.pathname.startsWith("/api/payments/service-packs/")) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        if (url.pathname.startsWith("/api/payments/gifts/")) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        // 프로필 선택 지급(출생 기반 전환 전 주문의 지급 보류 해소) — worker/payments/birth-profile-claim.js
        if (url.pathname === "/api/payments/birth-profile-pending" || url.pathname.startsWith("/api/payments/birth-profile-pending/")) {
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(request, env, { prefix: "/api/payments" }));
        }
        return withCorsHeaders(request, env, await handlePaymentRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/billing" || url.pathname.startsWith("/api/billing/")) {
        // 주문 발급 — 구 /api/billing/checkout 은 prepare 를 위임 래핑({ok,data:{…,order}})해
        // 답하던 경로라, 같은 어댑터를 billing 봉투로 마운트한다.
        if (request.method === "POST"
          && url.pathname === "/api/billing/checkout") {
          const rewrittenCheckout = rewriteRequestPath(request, "/api/payments/prepare");
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(rewrittenCheckout, env, {
            prefix: "/api/payments",
            legacyEnvelope: "billing-checkout",
          }));
        }
        // 확정 — 구 /api/billing/confirm 을 V2 confirmOrder 로. 위 /api/payments 블록의 /confirm 도
        // 2026-09-06 에 같은 어댑터로 넘어갔다(두 URL 이 한 핸들러를 공유한다).
        if (request.method === "POST"
          && url.pathname === "/api/billing/confirm") {
          const rewrittenConfirm = rewriteRequestPath(request, "/api/payments/confirm");
          const { handlePaymentsContext } = await import("./payments/index.js");
          return withCorsHeaders(request, env, await handlePaymentsContext(rewrittenConfirm, env, {
            prefix: "/api/payments",
          }));
        }
        /* coin-gate 는 다중 결제수단 라우트라 본문의 paymentMode 로 갈래를 정한다. 월정석(MOONLIGHT_STONE)
           과 이용권 검사(MEMBERSHIP_PASS)는 V2 가 정본이고, 나머지 모드(DIRECT_KRW·deferred 등)는 아래
           구 billing 핸들러가 계속 답한다.

           🔴 본문은 **여기서 한 번만** 읽는다(2026-08-13). 예전에는 두 갈래가 각자 clone().text() +
           JSON.parse 를 해서 요청 하나에 clone 2회·parse 2회가 붙었고, 그 뒤 컨텍스트가 또 읽어 3회째였다.
           결제 임계경로에서 같은 본문을 세 번 사는 비용이라 읽은 문자열을 bodyText 로 넘겨 재사용한다
           (원 요청은 읽지 않은 채로 남아 구 핸들러 폴스루가 그대로 동작한다). */
        if (request.method === "POST"
          && url.pathname === "/api/billing/coin-gate") {
          let coinGateBodyText = "";
          let coinGateMethod = "";
          try {
            coinGateBodyText = await readBoundedText(request.clone(), 256 * 1024);
            /* 🔴 판정은 **billing.js 와 같은 함수**로 한다(2026-08-13). 예전에는 여기서 `paymentMode` 를
               대문자 정확 일치로만 봤는데, 핸들러는 resolvePaymentCommand 의 별칭 집합(monthly ·
               monthly_credit · membership_credit · membership …)과 `accessMode` 필드까지 받는다.
               그래서 같은 월정석·이용권 결제가 **필드 철자에 따라** 신·구 구현으로 갈렸고, 별칭으로 온
               요청은 우리가 방금 고친 결함(CAS 패배 503 · 고아 예약 409)이 남아 있는 구 코드로 갔다.
               단건 신호(forceDirectPayment·provider 조합 등)가 있으면 DIRECT_KRW 로 확정돼 여기서
               걸러진다 — 그 판정도 같은 함수 안에 있다. */
            coinGateMethod = resolvePaymentCommandFromBody(JSON.parse(coinGateBodyText || "{}")).method;
          } catch (error) {
            if (error?.code === "REQUEST_BODY_TOO_LARGE") {
              return jsonResponse(request, env, { ok: false, code: "PAYLOAD_TOO_LARGE" }, { status: 413 });
            }
            coinGateMethod = "";
          }
          const coinGateV2Path = coinGateMethod === PAYMENT_METHODS.MONTHLY
            ? "/api/payments/coin-gate/moonstone"
            : coinGateMethod === PAYMENT_METHODS.MEMBERSHIP_PASS
              ? "/api/payments/coin-gate/pass-check"
              : "";
          if (coinGateV2Path) {
            const rewrittenCoinGate = rewriteRequestPath(request, coinGateV2Path);
            const { handlePaymentsContext } = await import("./payments/index.js");
            return withCorsHeaders(request, env, await handlePaymentsContext(rewrittenCoinGate, env, {
              prefix: "/api/payments",
              bodyText: coinGateBodyText,
            }));
          }
        }
        return withCorsHeaders(request, env, await handleBillingRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/music" || url.pathname.startsWith("/api/music/")) {
        return withCorsHeaders(request, env, await handleMusicRoutes(request, env));
      }

      if (url.pathname === "/api/naming-prompt" || url.pathname.startsWith("/api/naming-prompt/")) {
        // ctx: 작명 생성(generate)을 즉시-202 + waitUntil 백그라운드로 돌리기 위해 전달(ziwei-ai와 동일 패턴).
        return runAiRouteWithSecurity(request, env, "naming-prompt", handleNamingPromptRoutes, ctx);
      }

      if (url.pathname === "/api/access" || url.pathname.startsWith("/api/access/")) {
        return withCorsHeaders(request, env, await handleAccessRoutes(request, env));
      }

      if (url.pathname === "/api/unlocks" || url.pathname.startsWith("/api/unlocks/")) {
        const rewrittenRequest = rewriteRequestPath(request, url.pathname.replace("/api/unlocks", "/api/access"));
        return withCorsHeaders(request, env, await handleAccessRoutes(rewrittenRequest, env));
      }

      if (url.pathname === "/api/rpg" || url.pathname.startsWith("/api/rpg/")) {
        return withCorsHeaders(request, env, await handleRpgRoutes(request, env));
      }

      if (url.pathname === "/api/life-calibration" || url.pathname.startsWith("/api/life-calibration/")) {
        return withCorsHeaders(request, env, await handleLifeCalibrationRoutes(request, env));
      }

      // 홈 "오늘의 운세" 허브 — 무료·무인증. Swiss WASM 을 쓰므로 별도 모듈로 떼어
      // /api/fortune/* 본 번들(결제·상담)이 그 무게를 지지 않게 한다. 그래서 catch-all 앞에 온다.
      if (url.pathname === '/api/fortune/cards' || url.pathname.startsWith('/api/fortune/cards/')) {
        const { handleInsightCardRoutes } = await import('./routes/insight-cards.js');
        return withCorsHeaders(request, env, await handleInsightCardRoutes(request, env, {allowOrigin: origin => isAllowedOrigin(origin, env)}));
      }
      // 프롬프트 허브 조립·꿀방울 출석 — 템플릿은 서버에만 있고 꿀방울(또는 회당 결제)로 연다.
      if (["/api/honey/catalog", "/api/honey/unlocks", "/api/honey/exchange"].includes(url.pathname)) {
        return withCorsHeaders(request, env, await handleHoneyUnlockRoutes(request, env));
      }
      if (url.pathname === "/api/fortune/prompt-hub/generate" || url.pathname === "/api/honey/attendance") {
        return withCorsHeaders(request, env, await handlePromptHubRoutes(request, env));
      }
      if (url.pathname === "/api/fortune/today-hub") {
        return withCorsHeaders(request, env, await handleFortuneTodayRoutes(request, env));
      }

      if (url.pathname === "/api/fortune" || url.pathname.startsWith("/api/fortune/")) {
        // ctx: 사주 전문가 상담 생성을 즉시-202 + waitUntil 백그라운드로 돌리기 위해 전달.
        return withCorsHeaders(request, env, await handleFortuneRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/fusion-fortune" || url.pathname.startsWith("/api/fusion-fortune/")) {
        return withCorsHeaders(request, env, await handleFusionFortuneRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/fortune-chat" || url.pathname.startsWith("/api/fortune-chat/")) {
        return withCorsHeaders(request, env, await handleFortuneChatRoutes(request, env, ctx));
      }

      if (url.pathname === "/api/records" || url.pathname.startsWith("/api/records/")) {
        return withCorsHeaders(request, env, await handleRecordRoutes(request, env));
      }

      if (url.pathname === "/api/fortune-tea-house" || url.pathname.startsWith("/api/fortune-tea-house/")) {
        // ctx: consult 생성을 즉시-202 + waitUntil 백그라운드로 돌리기 위해 전달.
        return runAiRouteWithSecurity(request, env, "fortune-tea-house", handleFortuneTeaHouseRoutes, ctx);
      }

      if (url.pathname === "/api/fpti" || url.pathname.startsWith("/api/fpti/")) {
        return withCorsHeaders(request, env, await handleFptiRoutes(request, env));
      }

      if (url.pathname === "/api/subscription/status") {
        const rewrittenRequest = rewriteRequestPath(request, "/api/fortune/pig-coin/profile-subscription/status");
        return withCorsHeaders(request, env, await handleFortuneRoutes(rewrittenRequest, env));
      }

      if (url.pathname === "/api/subscription/me") {
        const rewrittenRequest = rewriteRequestPath(request, "/api/fortune/pig-coin/profile-subscription/status");
        return withCorsHeaders(request, env, await handleFortuneRoutes(rewrittenRequest, env));
      }

      // Legacy compatibility: singular endpoint used by older destiny-profile bundles.
      if (url.pathname === "/api/user/destiny-profile") {
        const rewrittenRequest = rewriteRequestPath(request, "/api/user/destiny-profiles");
        return withCorsHeaders(request, env, await handleUserRoutes(rewrittenRequest, env));
      }

      if (url.pathname === "/api/tarot" || url.pathname.startsWith("/api/tarot/")) {
        return withCorsHeaders(request, env, await handleTarotRoutes(request, env));
      }

      // 애니멀 토템 '연이 종합 해설'. /api/tarot 과 같은 성격(회당결제 + 서버 증빙 + 동기 LLM)이라 옆에 둔다.
      if (url.pathname === "/api/animal-totem" || url.pathname.startsWith("/api/animal-totem/")) {
        return withCorsHeaders(request, env, await handleAnimalTotemRoutes(request, env));
      }

      if (url.pathname === "/api/premium/pdf-archive" || url.pathname.startsWith("/api/premium/pdf-archive/")) {
        const suffix = url.pathname.slice("/api/premium/pdf-archive".length);
        const routedRequest = rewriteRequestPath(request, "/api/billing/pdf-archive" + (suffix || ""));
        return withCorsHeaders(request, env, await handleBillingRoutes(routedRequest, env));
      }

      if (url.pathname === "/api/celestial-harmony" || url.pathname.startsWith("/api/celestial-harmony/")) {
        return withCorsHeaders(request, env, await handleCelestialHarmonyRoutes(request, env));
      }

      if (
        (url.pathname === "/api/premium" || url.pathname.startsWith("/api/premium/"))
        && !(
          url.pathname === "/api/premium/pdf-archive"
          || url.pathname.startsWith("/api/premium/pdf-archive/")
          || url.pathname === "/api/premium/saju/life-book"
          || url.pathname.startsWith("/api/premium/saju/life-book/")
          || url.pathname === "/api/premium/saju-lifebook"
          || url.pathname.startsWith("/api/premium/saju-lifebook/")
        )
      ) {
        return runWithRouteMetrics("api/premium", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "프리미엄 통합 PDF 엔드포인트는 제거되었습니다. 인생의 책은 /life-book-ai에서 시작해 주세요.",
          supported: ["/api/life-book-ai/ensure-access", "/api/life-book-ai/start", "/api/life-book-ai/message"],
        }, { status: 410 }));
      }

      if (url.pathname === "/api/premium-report" || url.pathname.startsWith("/api/premium-report/")) {
        return runWithRouteMetrics("api/premium-report", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "premium-report 엔드포인트는 제거되었습니다. 인생의 책은 /life-book-ai에서 시작해 주세요.",
          supported: ["/api/life-book-ai/ensure-access", "/api/life-book-ai/start", "/api/life-book-ai/message"],
        }, { status: 410 }));
      }

      if (url.pathname === "/api/ziwei-ai" || url.pathname.startsWith("/api/ziwei-ai/")) {
        // ctx: 생성(generate)을 즉시-202 + waitUntil 백그라운드로 돌리기 위해 전달(neo와 동일 패턴).
        return runAiRouteWithSecurity(request, env, "ziwei-ai", handleZiweiAiRoutes, ctx);
      }

      // 심화 자미두수 PDF (ZIWEI_DEEP_PDF)
      if (url.pathname === "/api/ziwei-deep-report" || url.pathname.startsWith("/api/ziwei-deep-report/")) {
        return runAiRouteWithSecurity(request, env, "ziwei-deep-report", handleZiweiDeepReportRoutes);
      }

      if (url.pathname === "/api/master-love-codex" || url.pathname.startsWith("/api/master-love-codex/")) {
        return runAiRouteWithSecurity(request, env, "master-love-codex", handleMasterLoveCodexRoutes);
      }

      if (url.pathname === "/api/ziwei/daehan" || url.pathname.startsWith("/api/ziwei/daehan/")) {
        return withCorsHeaders(request, env, await handleZiweiDaehanRoutes(request, env));
      }

      // 점성술·자미두수 궁합(브라우저 계산 회당 결제 결과)의 보관함 저장 — 결제 확인 뒤에만 남긴다.
      if (url.pathname.startsWith("/api/compat-archive/")) {
        const { handleCompatResultArchiveRoutes } = await import("./routes/compat-result-archive.js");
        return withCorsHeaders(request, env, await handleCompatResultArchiveRoutes(request, env));
      }
      // 그 밖의 브라우저 계산 회당 결과(운명의 나침반 심화 등) — 같은 검증·저장.
      if (url.pathname.startsWith("/api/result-archive/")) {
        const { handleResultArchiveRoutes } = await import("./routes/compat-result-archive.js");
        return withCorsHeaders(request, env, await handleResultArchiveRoutes(request, env));
      }

      // 운명의 섬 청사진 (무인증·무DB 순수 계산 — /api/ziwei 툼스톤보다 먼저 매칭될 필요는 없으나 ziwei 계열과 함께 둔다)
      if (url.pathname === "/api/ziwei-island-ai" || url.pathname.startsWith("/api/ziwei-island-ai/")) {
        return runAiRouteWithSecurity(request, env, "ziwei-island-ai", handleZiweiIslandAiRoutes, ctx);
      }

      // ⚠️ 반드시 /api/ziwei-island 블록보다 위 — 접두사가 겹치는 형제 라우트다.
      if (url.pathname === "/api/ziwei-island-report" || url.pathname.startsWith("/api/ziwei-island-report/")) {
        return withCorsHeaders(request, env, await handleZiweiIslandReportRoutes(request, env));
      }

      if (url.pathname === "/api/ziwei-island" || url.pathname.startsWith("/api/ziwei-island/")) {
        return withCorsHeaders(request, env, await handleZiweiIslandRoutes(request, env));
      }

      // ⚠️ 반드시 /api/pet-saju 블록보다 위 — 접두사가 겹치는 형제 라우트다.
      if (url.pathname === "/api/pet-saju-ai" || url.pathname.startsWith("/api/pet-saju-ai/")) {
        return runAiRouteWithSecurity(request, env, "pet-saju-ai", handlePetSajuAiRoutes, ctx);
      }

      // AI 반려동물 사주 청사진 (무인증·무DB 순수 계산)
      if (url.pathname === "/api/pet-saju" || url.pathname.startsWith("/api/pet-saju/")) {
        return withCorsHeaders(request, env, await handlePetSajuRoutes(request, env));
      }

      // ⚠️ 반드시 /api/destiny-compass 블록보다 위 — 접두사가 겹치는 형제 라우트다.
      //    아래에 두면 유료 리포트가 무인증 핸들러로 새어 들어간다.
      if (url.pathname === "/api/destiny-compass-ai" || url.pathname.startsWith("/api/destiny-compass-ai/")) {
        return runAiRouteWithSecurity(request, env, "destiny-compass-ai", handleDestinyCompassAiRoutes, ctx);
      }

      if (url.pathname === "/api/destiny-compass" || url.pathname.startsWith("/api/destiny-compass/")) {
        return withCorsHeaders(request, env, await handleDestinyCompassRoutes(request, env));
      }

      // 무료 운명 구조도 문장 다듬기 — ENABLE_DESTINY_ANATOMY_REAL_LLM(스테이징 전용)이 꺼져 있으면 결정론 응답만 낸다.
      if (url.pathname === "/api/destiny-anatomy" || url.pathname.startsWith("/api/destiny-anatomy/")) {
        return withCorsHeaders(request, env, await handleDestinyAnatomyRoutes(request, env));
      }

      if (url.pathname === "/api/ziwei" || url.pathname.startsWith("/api/ziwei/")) {
        return runWithRouteMetrics("api/ziwei", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "ziwei PDF 엔드포인트는 제거되었습니다.",
        }, { status: 410 }));
      }

      if (
        url.pathname === "/api/lifebook"
        || url.pathname.startsWith("/api/lifebook/")
        || url.pathname === "/api/premium/saju-lifebook"
        || url.pathname.startsWith("/api/premium/saju-lifebook/")
        || url.pathname === "/api/premium/saju/life-book"
        || url.pathname.startsWith("/api/premium/saju/life-book/")
      ) {
        return runWithRouteMetrics("api/lifebook-legacy", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "이전 인생의 책 생성 경로는 종료되었습니다. 인생의 책은 /life-book-ai에서 시작해 주세요.",
          supported: ["/api/life-book-ai/ensure-access", "/api/life-book-ai/start", "/api/life-book-ai/message"],
        }, { status: 410 }));
      }

      if (url.pathname === "/api/love-secret-ai" || url.pathname.startsWith("/api/love-secret-ai/")) {
        return runAiRouteWithSecurity(request, env, "love-secret-ai", handleLoveSecretAiRoutes, ctx);
      }

      if (url.pathname === "/api/relationship-boundary-test" || url.pathname.startsWith("/api/relationship-boundary-test/")) {
        return runAiRouteWithSecurity(request, env, "relationship-boundary-test", handleRelationshipBoundaryTestRoutes, ctx);
      }

      if (url.pathname === "/api/saju-new-year" || url.pathname.startsWith("/api/saju-new-year/")) {
        return withCorsHeaders(request, env, await handleSajuNewYearRoutes(request, env));
      }
      if (url.pathname === "/api/new-year-ai" || url.pathname.startsWith("/api/new-year-ai/")) {
        return runAiRouteWithSecurity(request, env, "new-year-ai", handleNewYearAiRoutes, ctx);
      }
      if (url.pathname === "/api/saju-compat-premium" || url.pathname.startsWith("/api/saju-compat-premium/")) {
        return runAiRouteWithSecurity(request, env, "saju-compat-premium", handleSajuCompatPremiumRoutes, ctx);
      }

      if (url.pathname === "/api/karma-destiny-ai" || url.pathname.startsWith("/api/karma-destiny-ai/")) {
        return runAiRouteWithSecurity(request, env, "karma-destiny-ai", handleKarmaDestinyAiRoutes);
      }

      if (url.pathname === "/api/vedic-ai" || url.pathname.startsWith("/api/vedic-ai/")) {
        return runAiRouteWithSecurity(request, env, "vedic-ai", handleVedicAiRoutes);
      }

      if (url.pathname === "/api/neo-consultations" || url.pathname.startsWith("/api/neo-consultations/")) {
        const { handleNeoRuntimeRequest } = await import("./routes/neo-consultations.js");
        return withCorsHeaders(request, env, await handleNeoRuntimeRequest(request, env));
      }
      if (url.pathname === "/api/neo-operation-room" || url.pathname.startsWith("/api/neo-operation-room/")) {
        return runAiRouteWithSecurity(request, env, "neo-operation-room", handleNeoOperationRoomRoutes, ctx);
      }

      if (url.pathname === "/api/life-book-ai" || url.pathname.startsWith("/api/life-book-ai/")) {
        return runAiRouteWithSecurity(request, env, "life-book-ai", handleLifeBookAiRoutes, ctx);
      }

      if (url.pathname === "/api/guardian" || url.pathname.startsWith("/api/guardian/")) {
        return runAiRouteWithSecurity(request, env, "guardian", handleSajuGuardianImageRoutes);
      }

      if (url.pathname === "/api/dream" || url.pathname.startsWith("/api/dream/")) {
        return withCorsHeaders(request, env, await handleDreamRoutes(request, env));
      }

      if (url.pathname === "/api/yoga-guru" || url.pathname.startsWith("/api/yoga-guru/")) {
        return withCorsHeaders(request, env, await handleYogaGuruRoutes(request, env));
      }

      if (url.pathname === "/api/destiny-story/sessions" || url.pathname.startsWith("/api/destiny-story/sessions/")) {
        const { handleDestinyStoryPlay } = await import("./routes/destiny-story.js");
        return withCorsHeaders(request, env, await handleDestinyStoryPlay(request, env));
      }

      if (url.pathname === "/api/destiny-story/preview") {
        const { handleDestinyStoryPreview } = await import("./routes/destiny-story.js");
        return withCorsHeaders(request, env, await handleDestinyStoryPreview(request, env));
      }

      if (url.pathname === "/api/saju/career-style") {
        const { handleCareerStyle } = await import("./routes/career-style.js");
        return withCorsHeaders(request, env, await handleCareerStyle(request, env));
      }

      if (url.pathname === "/api/saju/section") {
        const { handleSajuSection } = await import("./routes/saju-section.js");
        return withCorsHeaders(request, env, await handleSajuSection(request, env));
      }

      if (url.pathname === "/api/reading-edition") {
        const { handleReadingEdition } = await import("./routes/reading-edition.js");
        return withCorsHeaders(request, env, await handleReadingEdition(request, env));
      }

      if (url.pathname === "/api/saju-compat-basic" || url.pathname.startsWith("/api/saju-compat-basic/")) {
        return withCorsHeaders(request, env, await handleSajuCompatBasicRoutes(request, env));
      }

      if (url.pathname.startsWith("/api/concept-consult/")) {
        return withCorsHeaders(request, env, await handleConceptConsultRoutes(request, env));
      }

      // 2026-11-21 C2: shared retry-first endpoints (free retry of missing parts, refund request) for paid narrative results.
      if (url.pathname === "/api/paid-narrative/retry" || url.pathname === "/api/paid-narrative/refund-request") {
        return withCorsHeaders(request, env, await handlePaidNarrativeRetryRoutes(request, env));
      }

      if (url.pathname === "/api/destiny-flower" || url.pathname.startsWith("/api/destiny-flower/")) {
        return withCorsHeaders(request, env, await handleDestinyFlowerRoutes(request, env));
      }

      if (url.pathname.startsWith("/api/heukwol/")) return runAiRouteWithSecurity(request, env, "heukwol", handleHeukwolRoutes, ctx);
      if (url.pathname === "/api/sibyl" || url.pathname.startsWith("/api/sibyl/")) {
        return withCorsHeaders(request, env, await handleSibylRoutes(request, env));
      }

      if (url.pathname === "/api/oracle" || url.pathname.startsWith("/api/oracle/")) {
        return withCorsHeaders(request, env, await handleOracleRoutes(request, env));
      }

      if (url.pathname === "/api/paid-narrative" || url.pathname.startsWith("/api/paid-narrative/")) {
        return withCorsHeaders(request, env, await handlePaidNarrativeIntentRoutes(request, env));
      }

      if (url.pathname === "/api/kasi" || url.pathname.startsWith("/api/kasi/")) {
        return withCorsHeaders(request, env, await handleKasiRoutes(request, env));
      }

      if (
        url.pathname === "/api/astro/generate-chapter"
        || url.pathname === "/api/astro/session"
        || url.pathname === "/api/astro/generate"
      ) {
        return runWithRouteMetrics("api/astro", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "astro premium PDF 엔드포인트는 제거되었습니다.",
        }, { status: 410 }));
      }

      if (
        url.pathname === "/api/vedic/generate-chapter"
        || url.pathname === "/api/vedic/session"
        || url.pathname === "/api/vedic/generate"
        || url.pathname === "/api/vedic/prepare"
        || url.pathname === "/api/vedic/create-job"
        || url.pathname.startsWith("/api/vedic/pdf/")
        || url.pathname.startsWith("/api/vedic/premium/")
      ) {
        return runWithRouteMetrics("api/vedic", env, () => jsonResponse(request, env, {
          ok: false,
          error: "removed_feature",
          message: "베다점 상담은 /vedic-ai에서 시작해 주세요.",
          next: "/vedic-ai",
        }, { status: 410 }));
      }


      if (
        url.pathname === "/api/astrology-ai"
        || url.pathname.startsWith("/api/astrology-ai/")
      ) {
        return runAiRouteWithSecurity(request, env, "astrology-ai", handleAstrologyAiRoutes, ctx);
      }


      if (
        url.pathname === "/api/sukuyo-compatibility-ai"
        || url.pathname.startsWith("/api/sukuyo-compatibility-ai/")
      ) {
        return runAiRouteWithSecurity(request, env, "sukuyo-compatibility-ai", handleSukuyoCompatibilityAiRoutes);
      }

      if (
        url.pathname === "/api/sukuyo"
        || url.pathname.startsWith("/api/sukuyo/")
        || url.pathname === "/api/sukyo"
        || url.pathname.startsWith("/api/sukyo/")
      ) {
        const routedRequest = url.pathname.startsWith("/api/sukyo")
          ? rewriteRequestPath(request, url.pathname.replace("/api/sukyo", "/api/sukuyo"))
          : request;
        return withCorsHeaders(request, env, await handleSukuyoRoutes(routedRequest, env, ctx));
      }

      // 나크샤트라 결정판 전문가 심화 상담(유료·인증) — 동기 생성(숙요/베다 2덱). 무료 라우트보다 먼저 검사한다.
      if (url.pathname === "/api/nakshatra-ai" || url.pathname.startsWith("/api/nakshatra-ai/")) {
        return runAiRouteWithSecurity(request, env, "nakshatra-ai", handleNakshatraAiRoutes, ctx);
      }

      // 휴먼 디자인 프리미엄 리포트(회당 결제) — LLM 을 탄다. 🔴 유료 라우트를 무료보다 먼저
      // 검사한다(나크샤트라와 같은 관례). 경로가 슬래시로 갈려 실제 충돌은 없지만 순서를 지킨다.
      if (url.pathname === "/api/human-design-report" || url.pathname.startsWith("/api/human-design-report/")) {
        return runAiRouteWithSecurity(request, env, "human-design-report", handleHumanDesignReportRoutes, ctx);
      }

      // 휴먼 디자인 바디그래프 — **무료**(2026-09). 결정론 계산이라 LLM 을 타지 않는다.
      if (url.pathname === "/api/human-design" || url.pathname.startsWith("/api/human-design/")) {
        return withCorsHeaders(request, env, await handleHumanDesignRoutes(request, env));
      }

      // 나크샤트라 심화 리포트 2종(유료·영구해금) — 결정론 조립. 무료 라우트보다 먼저 검사한다.
      if (url.pathname === "/api/nakshatra-premium" || url.pathname.startsWith("/api/nakshatra-premium/")) {
        return withCorsHeaders(request, env, await handleNakshatraPremiumRoutes(request, env));
      }

      // 나크샤트라 결정판(무료·무인증) — 숙요×나크샤트라 통합 계산.
      if (
        url.pathname === "/api/nakshatra"
        || url.pathname.startsWith("/api/nakshatra/")
      ) {
        return withCorsHeaders(request, env, await handleNakshatraRoutes(request, env));
      }

      if (url.pathname === "/api/pdf/sukyo" || url.pathname.startsWith("/api/pdf/sukyo/")) {
        return withCorsHeaders(request, env, jsonResponse(request, env, {
          ok: false,
          code: "SUKUYO_COMPATIBILITY_PDF_REMOVED",
          message: "숙요점 궁합은 숙요점 궁합 상담으로 전환되었습니다.",
          next: "/sukuyo-compatibility-ai",
        }, { status: 410 }));
      }

      // 무료 프롬프트 허브용 결정론 출생 차트(무인증) — 아래 410 은 PDF 상담 경로를 닫은 것이고
      // 이 한 경로만 그보다 먼저 통과시킨다. 같은 Swiss 엔진을 쓰는 /api/nakshatra 와 노출 수준이 같다.
      if (request.method === "POST" && url.pathname === "/api/astrology/basic") {
        return withCorsHeaders(request, env, await handleAstrologyRoutes(request, env));
      }

      if (url.pathname === "/api/astrology" || url.pathname.startsWith("/api/astrology/")) {
        return withCorsHeaders(request, env, jsonResponse(request, env, {
          ok: false,
          code: "ASTROLOGY_PDF_REMOVED",
          message: "점성술 상담은 /astrology-ai 에서 새롭게 제공됩니다.",
          next: "/astrology-ai",
        }, { status: 410 }));
      }

      if (url.pathname === "/api/astro" || url.pathname.startsWith("/api/astro/")) {
        return withCorsHeaders(request, env, await handleAstroRoutes(request, env));
      }

      if (url.pathname === "/api/vedic" || url.pathname.startsWith("/api/vedic/")) {
        return withCorsHeaders(request, env, await handleAstroRoutes(request, env));
      }

      if (url.pathname === "/api/debug" || url.pathname.startsWith("/api/debug/")) {
        return withCorsHeaders(request, env, await handleDebugRoutes(request, env));
      }

      if (url.pathname === "/api/user" || url.pathname.startsWith("/api/user/")) {
        return withCorsHeaders(request, env, await handleUserRoutes(request, env));
      }

      if ((url.pathname === "/api/profiles" || url.pathname === "/api/profiles/") && request.method.toUpperCase() === "GET") {
        const rewrittenRequest = rewriteRequestPath(request, "/api/profile");
        return withCorsHeaders(request, env, await handleProfileListRoute(rewrittenRequest, env));
      }

      if ((url.pathname === "/api/profile" || url.pathname === "/api/profile/") && request.method.toUpperCase() === "GET") {
        return withCorsHeaders(request, env, await handleProfileListRoute(request, env));
      }

      if (url.pathname === "/api/profiles" || url.pathname.startsWith("/api/profiles/")) {
        const rewrittenRequest = rewriteRequestPath(request, url.pathname.replace("/api/profiles", "/api/profile"));
        return withCorsHeaders(request, env, await handleProfileRoutes(rewrittenRequest, env));
      }

      if (url.pathname === "/api/profile" || url.pathname.startsWith("/api/profile/")) {
        return withCorsHeaders(request, env, await handleProfileRoutes(request, env));
      }

      if (url.pathname === "/api/me/access-state") {
        return withCorsHeaders(request, env, await handleAccessStateRoutes(request, env));
      }

      if (url.pathname.startsWith('/api/neo-education/intake/')) {
        const { handleNeoEducationIntakeRoutes } = await import('./neo-education/intake-routes.js');
        return withCorsHeaders(request, env, await handleNeoEducationIntakeRoutes(request, env, {
          onRevoked: async ({ userId, receiptId }) => (await import('./neo-education/work.js')).stopNeoEducationSubjectOrders(env, userId, receiptId),
        }));
      }
      if (url.pathname.startsWith('/api/neo-education/')) {
        const { handleNeoEducationRoutes } = await import('./neo-education/routes.js');
        return withCorsHeaders(request, env, await handleNeoEducationRoutes(request, env));
      }
      if (url.pathname.startsWith('/api/yeoni-beauty/')) {
        const { handleYeoniBeautyRoutes } = await import('./routes/yeoni-beauty.js');
        return withCorsHeaders(request, env, await handleYeoniBeautyRoutes(request, env));
      }

      if (url.pathname === "/api/yeongnyangi" || url.pathname.startsWith("/api/yeongnyangi/")) {
        return withCorsHeaders(request, env, await handleYeongnyangiRoutes(request, env));
      }

      if (url.pathname === "/api/yeongnyangi-entitlement" || url.pathname === "/api/yeongnyangi-entitlement/") {
        return jsonResponse(request, env, { ok: false, code: "LEGACY_ENDPOINT_RETIRED", message: "영냥이 상담 기록에서 이어가 주세요." }, { status: 410 });
      }

      if (url.pathname === "/api/subscriptions" || url.pathname.startsWith("/api/subscriptions/")) {
        return withCorsHeaders(request, env, await handleSubscriptionRoutes(request, env));
      }

      if (url.pathname.startsWith("/api/")) {
        return runWithRouteMetrics("api/proxy", env, () => proxyApiRequest(request, env));
      }

      return jsonResponse(request, env, {
        ok: false,
        error: "backend_only",
        message: "This Worker only serves backend API routes under /api/*.",
      }, { status: 404, headers: { "X-CF-Worker-Error": "backend_only" } });
    } catch (error) {
      logWorkerUnhandledError(request, env, error);
      const errorName = String(error?.name || "Error");
      const probe = `${errorName} ${String(error?.message || "")}`;
      const transient = /MongoPoolCleared|PoolCleared|MongoNetwork|MongoTimeout|server selection timed out|connection timed out|connection is not ready|ECONNRESET|ETIMEDOUT|EPIPE|ENOTFOUND|ECONNREFUSED/i.test(probe);
      if (transient) {
        return jsonResponse(request, env, {
          ok: false,
          error: "service_unavailable",
          code: "SERVICE_UNAVAILABLE",
          message: "일시적으로 서비스 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.",
        }, {
          status: 503,
          headers: {
            "X-CF-Worker-Error": "worker_transient_db_error",
            "Retry-After": "2",
          },
        });
      }
      return jsonResponse(request, env, {
        ok: false,
        error: "worker_unhandled_exception",
        code: "INTERNAL_SERVER_ERROR",
        message: "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        errorName,
      }, {
        status: 500,
        headers: {
          "X-CF-Worker-Error": "worker_unhandled_exception",
        },
      });
    }
  },

  // 🔴 크론이 둘이므로 event.cron 으로 반드시 분기한다. 분기 없이 두면 일일 태스크(운세 발송·구독 정산 등)가
  // 10분마다 돌아 중복 지급이 난다. 알 수 없는 cron 값은 일일 세트로 폴백한다(스케줄을 추가했는데
  // 분기를 빠뜨렸을 때 태스크가 통째로 멈추는 것보다 낫다).
  async queue(batch, env, ctx) {
    if (String(batch.queue || '').startsWith('ggul-delivery-dlq-')) {
      const { consumeGgulDeliveryDeadLetters } = await import('./lib/ggul-delivery-queue.js');
      await consumeGgulDeliveryDeadLetters(batch, env);
      return;
    }
    if (String(batch.queue || '').startsWith('ggul-delivery-')) {
      const { consumeGgulDeliveryQueue } = await import('./lib/ggul-delivery-queue.js');
      await consumeGgulDeliveryQueue(batch, env, { ctx });
      return;
    }
    const { consumeConsultationQueue } = await import('./yeongnyangi/queue.js');
    await consumeConsultationQueue(batch, env, { ctx });
  },
  async scheduled(event, env, ctx) {
    const cron = String(event?.cron || "").trim();

    if (cron === PAYMENT_RECONCILE_CRON) {
      ctx.waitUntil(import("./lib/operator-mail.js").then(({ retryOperatorMail }) => retryOperatorMail(env))
        .catch(() => console.error("[operator-mail] retry unavailable")));
      ctx.waitUntil(import('./lib/fusion-followup.js').then(({ recoverFusionFollowups }) => recoverFusionFollowups(env))
        .catch(() => console.error('[fusion-followup] recovery pending')));
      ctx.waitUntil(import('./yeongnyangi/question-followup.ts').then(({ recoverPremiumFollowups }) => recoverPremiumFollowups(env))
        .catch(() => console.error('[yeongnyangi-followup] recovery pending')));
      ctx.waitUntil(import('./payments/consultation-dispatch.js').then(({ recoverConsultationOrders }) => recoverConsultationOrders(env))
        .catch(() => console.error('[order-delivery] recovery unavailable')));
      const { dispatchGgulDeliveryOutbox } = await import('./lib/ggul-delivery-queue.js');
      ctx.waitUntil(dispatchGgulDeliveryOutbox(env).catch(() => console.error('[ggul-delivery] outbox dispatch failed')));
      ctx.waitUntil((async () => {
        const { runGgulDeliveryNotifications } = await import('./lib/ggul-delivery-notifications.js');
        await runGgulDeliveryNotifications(env);
      })().catch(() => console.error('[ggul-delivery] notifications pending')));
      // 완성 알림(카카오톡 '나에게 보내기'): 스위치가 꺼져 있으면 모듈도 불러오지 않는다.
      ctx.waitUntil((async () => {
        const { kakaoDeliveryOn } = await import('./lib/kakao-delivery-flags.js');
        // 이 블록에 맨 return 을 두지 않는다 — verify-payment-reconcile 이 첫 return 으로 일일 분기를 찾는다.
        if (kakaoDeliveryOn(env, 'KAKAO_MEMO_SEND') && kakaoDeliveryOn(env, 'KAKAO_COMPLETION_NOTICE')) {
          const [{ connectDb }, { runCompletionNoticeSweep }, { sendCompletionMemo }, { getEnv }] = await Promise.all([
            import('./lib/db.js'), import('./lib/kakao-channel.js'), import('./lib/kakao-delivery.js'), import('./lib/env.js')]);
          const frontendBase = getEnv(env, 'SITE_BASE_URL') || 'https://code-destiny.com';
          await connectDb(env);
          // 재시도하지 않는 단발 fetch 로 보낸다(두 통 방지).
          await runCompletionNoticeSweep(env, { send: ({ accessToken }) => sendCompletionMemo({ accessToken, frontendBase }) });
        }
      })().catch(() => console.error('[kakao-notice] sweep pending')));
      ctx.waitUntil((async () => {
        const { dispatchPreparedGgulOutbox } = await import('./lib/ggul-prepared-delivery.js');
        await dispatchPreparedGgulOutbox(env);
      })().catch(() => console.error('[ggul-delivery] prepared dispatch failed')));
      const { runTossOrderReconciliation } = await import('./toss/order-reconciliation.js');
      ctx.waitUntil(runTossOrderReconciliation(env).catch(() => {
        console.error('[toss-order-reconciliation] task failed');
      }));
      const { runTossUnlinkRecovery } = await import('./toss/unlink-recovery.js');
      ctx.waitUntil(runTossUnlinkRecovery(env).catch(() => {
        console.error('[toss-unlink-recovery] task failed');
      }));
      const { runPaymentReconcileTask } = await import("./lib/payment-reconcile-task.js");
      ctx.waitUntil(runPaymentReconcileTask(env).catch((error) => {
        console.error("[payment-reconcile] task failed:", error?.message || error);
      }));
      // V2 자가치유 — 컷오버로 V2 confirm 이 GRANT_PENDING(지급 마무리는 크론 몫) 계약을 쓰기
      // 시작했으므로, 그 집행자를 같은 10분 주기에 함께 돌린다. 경계: V2 는 status:"paid" 주문만,
      // 구 태스크는 레거시 상태 주문만 본다 — 같은 주문의 이중 처리가 구조적으로 없다.
      // 한쪽 실패가 다른 쪽을 죽이지 않도록 각자 waitUntil·catch 로 격리한다.
      const { runPaymentsV2Reconcile } = await import("./payments/index.js");
      ctx.waitUntil(import("./neo-consultation/tasks.js").then(({runNeoConsultationTasks}) => runNeoConsultationTasks(env)).catch(() => {
        console.error("[neo-consultation] outbox unavailable");
      }));
      ctx.waitUntil(runPaymentsV2Reconcile(env).catch((error) => {
        console.error("[payments-v2-reconcile] task failed:", error?.message || error);
      }));
      // 전달 실패 자동 환불이 PG 에서 실패한(refund_failed) 단건 주문 재시도(2026-11-28). 예전에는 다시
      // 읽는 곳이 없어 결과도 환불도 없이 남았다. 상한·백오프·PG 사전 조회는 payment-refund.js 가 맡는다.
      ctx.waitUntil(import("./lib/payment-refund.js").then(({ runRefundRetryTask }) => runRefundRetryTask(env)).catch((error) => {
        console.error("[refund-retry] task failed:", error?.message || error);
      }));
      // 자동 환불이 닿지 않는 유료 전달 실패(보류된 서사·토스·수동 검토 상담) 운영자 알림(2026-11-28 S5). 알림·표식만 쓴다.
      ctx.waitUntil(import("./lib/paid-delivery-review-alert.js").then(({ runPaidDeliveryReviewAlertTask }) => runPaidDeliveryReviewAlertTask(env)).catch((error) => {
        console.error("[paid-delivery-review-alert] task failed:", error?.message || error);
      }));
      // 서비스 실행 원장(결제 후 생성 대기) 타임아웃 스윕을 10분마다 소량으로(2026-11-28). 일일 크론의 30건 실행은 유지.
      // 태스크가 실패를 다시 던지므로 여기서 잡는다.
      ctx.waitUntil(import("./lib/service-execution-task.js").then(({ runServiceExecutionTimeoutTask }) => runServiceExecutionTimeoutTask(env, { limit: 5 })).catch((error) => {
        console.error("[service-execution-timeout] 10m task failed:", error?.message || error);
      }));
      // 🔴 SNS 일일 발행의 **같은 날** 자기복구. 22:00Z 일일 크론이 잠금만 잡고 죽으면(2026-09-03 실사고)
      // 그 문서는 processing 으로 굳고, 이후 시도는 전부 unique 인덱스에 걸려 already_posted 로 조용히
      // 건너뛴다. 회수 조건(sns-daily-post-task.js 의 buildReclaimFilter 분기 ②)을 열어 놓아도 그날
      // 다시 두드릴 실행이 없으면 발동하지 않으므로, 이 10분 주기가 그 두드림을 맡는다.
      // 창(22:10~22:50) 밖 호출은 DB 도 네트워크도 타지 않고 즉시 반환한다 — 나머지 137회는 무비용이다.
      const { runSnsDailyPostRecovery } = await import("./lib/sns-daily-post-task.js");
      ctx.waitUntil(runSnsDailyPostRecovery(env).catch((error) => {
        console.error("[sns-daily-post-recovery] task failed:", error?.message || error);
      }));
      // Threads 유형별 일일 발행(사주 08:30·자미두수 12:00·베다 16:00 KST). SNS_THREADS_POST_ENABLED 가
      // "split" 이 아니거나 발행 창 밖이면 DB·네트워크 0회로 즉시 반환한다. 창 안의 틱이 곧 재시도다.
      const { runThreadsDailyJobs } = await import("./lib/threads-daily-jobs.js");
      ctx.waitUntil(runThreadsDailyJobs(env).catch((error) => {
        console.error("[threads-daily-jobs] task failed:", error?.message || error);
      }));
      // 별빛 운영본부 집계(퀘스트·운영 XP·매출 사실). 결제·발행과 무관한 ops_* 만 쓰고 Threads 는 읽기만 한다.
      // 모듈 로드 실패·동기 throw 까지 한 promise 안에 두어 이 tick 의 다른 태스크로 번지지 않게 격리한다.
      ctx.waitUntil(import("./ops-hq/sync.js")
        .then(({ runOpsHqSync }) => runOpsHqSync(env))
        .catch((error) => {
          console.error("[ops-hq] sync failed:", error?.message || error);
        }));
      // 광고 수신 동의자 대상 주간 광고 메일(화 10–12 KST)과 §50 고지 메일(09–20 KST). 창 밖이면 DB·네트워크 0회로
      // 즉시 반환한다. 광고는 EmailMarketingState 'control' 문서가 켜져 있을 때만 나간다(기본 꺼짐).
      ctx.waitUntil(import("./lib/email-marketing-task.js")
        .then(({ runEmailMarketingTasks }) => runEmailMarketingTasks(env))
        .catch((error) => {
          console.error("[email-marketing] task failed:", error?.message || error);
        }));
      // 🔴 마스터 인연의 서의 **버려진 세션 백스톱**. 20장 생성은 브라우저가 5~8왕복으로 미는데,
      // 결제 직후 PG 리다이렉트로 돌아온 탭이 잠들거나 닫히면 세션이 미완인 채 굳는다 — 돈은
      // 이미 나갔다. 결과 화면이 이어쓰기 주체가 된 뒤에도 "아무도 안 보는 세션"은 남으므로
      // 이 10분 주기가 그것들을 완주까지 밀어 올린다. 틱당 최대 3세션을 4분 안에서 순환한다.
      const { runMasterLoveCodexRecovery } = await import("./lib/master-love-codex-recovery-task.js");
      ctx.waitUntil(runMasterLoveCodexRecovery(env).catch((error) => {
        console.error("[master-love-codex-recovery] task failed:", error?.message || error);
      }));
      // 초융합의 다음 단계도 탭 종료 뒤 원래 구매·계산·공급자 예산으로 이어 간다.
      const { runFusionFortuneRecovery } = await import("./lib/fusion-fortune-recovery-task.js");
      ctx.waitUntil(runFusionFortuneRecovery(env).catch((error) => {
        console.error("[fusion-fortune-recovery] task failed:", error?.message || error);
      }));
      const { runZiweiDeepReportRecovery } = await import("./lib/ziwei-deep-report-recovery-task.js");
      ctx.waitUntil(runZiweiDeepReportRecovery(env).catch((error) => {
        console.error("[ziwei-deep-report-recovery] task failed:", error?.message || error);
      }));
      ctx.waitUntil(import('./yeoni-beauty/work.js').then(({ recoverBeautyOrders }) => recoverBeautyOrders(env))
        .catch(() => console.error('[yeoni-beauty-recovery] unavailable')));
      ctx.waitUntil(import('./neo-education/work.js').then(({ recoverNeoEducationOrders }) => recoverNeoEducationOrders(env))
        .catch(() => console.error('[neo-education-recovery] unavailable')));
      ctx.waitUntil(import('./neo-education/privacy-cleanup.js').then(({ recoverNeoEducationPrivacy }) => recoverNeoEducationPrivacy(env))
        .catch(() => console.error('[neo-education-privacy-cleanup] unavailable')));
      const { runYeongnyangiRecovery } = await import("./yeongnyangi/recovery.js");
      ctx.waitUntil(runYeongnyangiRecovery(env).catch((error) => {
        console.error("[yeongnyangi-recovery] task failed:", error?.code || 'RECOVERY_FAILED');
      }));
      // 생성 중 화면을 떠난 구매자에게 완료 메일(거래성 안내, 마케팅 한도와 별개). 큐 훅이 놓친 건을 24시간 안에서 다시 잡는다.
      ctx.waitUntil(import("./lib/review-reward-mail.js")
        .then(({ sendDueReviewRewardMails }) => sendDueReviewRewardMails(env))
        .catch(() => console.error("[review-reward-mail] sweep failed")));
      ctx.waitUntil(import("./yeongnyangi/completion-mail.js")
        .then(({ sendPendingCompletionMails }) => sendPendingCompletionMails(env))
        .catch(() => {
          console.error('[yeongnyangi-completion-mail] sweep failed');
        }));
      // 공통 유료 상담(paid-narrative)의 탭 종료 백스톱. 등록된 상품만, 원래 실행 기록의 항목당
      // 2회 예산 안에서 이어 생성한다. 환불·취소 건은 엔진의 revoked() 가 공급자 호출 전에 막는다.
      const { runPaidNarrativeRecovery } = await import("./lib/paid-narrative-recovery-task.js");
      ctx.waitUntil(runPaidNarrativeRecovery(env).catch((error) => {
        console.error("[paid-narrative-recovery] task failed:", error?.code || 'RECOVERY_FAILED');
      }));
      const { runConsultationRecovery } = await import("./lib/consultation-recovery-task.js");
      ctx.waitUntil(runConsultationRecovery(env).catch((error) => {
        console.error("[consultation-recovery] task failed:", error?.code || 'RECOVERY_FAILED');
      }));
      const { monitorPaidNarratives } = await import("./lib/paid-narrative-monitor.js");
      ctx.waitUntil(monitorPaidNarratives(env).catch(() => {
        console.error('[paid-narrative-monitor] failed');
      }));
      // Gemini 지출 한도 알림의 재발송 백스톱과 복구 추정 알림. 생성·환불 흐름은 건드리지 않는다.
      const { checkProviderRecovery } = await import("./lib/provider-outage-alert.js");
      ctx.waitUntil(checkProviderRecovery(env).catch(() => {
        console.error('[provider-outage] recovery check failed');
      }));
      // Gemini 추정 지출이 월 예산(GEMINI_MONTHLY_BUDGET_USD)의 50·80·95%를 넘으면 1회씩 알린다.
      const { checkLlmBudget } = await import("./lib/llm-usage-meter.js");
      ctx.waitUntil(checkLlmBudget(env).catch(() => {
        console.error('[llm-budget] check failed');
      }));
      return;
    }

    // 🔴 로드도 **실행과 같은 실패로** 센다. 예전에는 이 동적 import 6개가 아래 waitUntil 밖에
    // 있어서, 하나라도 던지면 scheduled 가 통째로 거절되고 failures 배열은 만들어지지도 않았다.
    // 알림을 붙인 뒤에도 그 경로만은 "크론 이벤트가 아예 안 왔다"와 구별할 수 없었다 — 지금
    // 쫓고 있는 증상과 정확히 같은 모습이라, 진단을 시작하기도 전에 눈을 가린다.
    // 실패·정체된 Transaction.Paid 웹훅의 재생은 여기(일일)가 아니라 위 10분 분기의
    // runPaymentsV2Reconcile → replayWebhookEvents 가 맡는다(2026-09-05, 구 webhook-reconcile 삭제).
    // SNS 일일 자동 발행은 크론을 새로 만들지 않으려고 이 일일 세트에 얹혀 간다
    // (worker/wrangler.toml 의 crons 는 수정 금지 대상). 기본값은 꺼짐이라
    // SNS_DAILY_POST_ENABLED 를 켜기 전에는 그 태스크가 바로 반환한다.
    // 🔴 allSettled — 예전 Promise.all 은 한 태스크가 throw 하면(runServiceExecutionTimeoutTask 는 실제로
    // re-throw 한다) 나머지 태스크가 함께 죽었다. 실패는 반드시 로그로 남긴다(조용히 삼키지 않는다).
    // 🔴 **로드 실패와 실행 실패를 알림에서 가른다.** 위 배치 덕에 로드 실패도 failures 에 담기지만,
    // 담기는 문구는 실행 중 예외와 구별되지 않는다. 2026-08-31 의 sns-daily-post 가 정확히 그 상태였다 —
    // idempotency_keys 에 그날 문서가 0건이라 "모듈을 못 읽었다"와 "읽고 나서 DB 에 못 붙었다"가
    // DB 로도 알림으로도 갈리지 않았고, 알림 한 통을 지우자 근거가 통째로 사라졌다.
    // stage 를 문구 맨 앞에 박는 이유는 알림이 사유를 200자에서 자르기 때문이다(cron-failure-alert.js).
    const loadFailed = (error) => {
      throw new Error(`stage=load ${String(error?.message || error)}`);
    };
    const tasks = [
      ["daily-fortune", async () => (await import("./lib/daily-fortune-task.js").catch(loadFailed)).runDailyFortuneTask(env)],
      ["subscription-billing", async () => (await import("./lib/subscription-billing-task.js").catch(loadFailed)).runCardSubscriptionBillingTask(env)],
      ["service-execution-timeout", async () => (await import("./lib/service-execution-task.js").catch(loadFailed)).runServiceExecutionTimeoutTask(env)],
      ["monthly-credit-expiry", async () => (await import("./lib/monthly-credit-expiry-task.js").catch(loadFailed)).runMonthlyCreditExpiryTask(env)],
      ["sns-daily-post", async () => (await import("./lib/sns-daily-post-task.js").catch(loadFailed)).runSnsDailyPostTask(env)],
    ];
    // 🔴 던진 태스크는 로그 한 줄로 끝나지 않는다 — 콘솔만 남기던 시절에 일일 운세 메일이
    //    2026-08-20 부터 조용히 0통이었다(구독 문서가 그날 이후 갱신조차 되지 않았다).
    //    실행 1회당 한 통만 보낸다. 알림 실패가 크론을 죽이지 않도록 여기서도 삼킨다.
    ctx.waitUntil((async () => {
      const failures = [];
      const summaries = new Map();
      await Promise.allSettled(tasks.map(([name, run]) => Promise.resolve()
        .then(() => run())
        .then((summary) => {
          if (summary && typeof summary === "object") summaries.set(name, summary);
        })
        .catch((error) => {
          failures.push({ name, message: String(error?.message || error) });
          console.error(`[cron:${name}] task failed:`, error?.message || error);
        })));
      // 🔴 "던지지 않았다"는 "일했다"가 아니다. 구독자를 하나도 못 찾으면 일일 운세 태스크는
      //    console.log 한 줄만 남기고 정상 반환한다 — 12일 침묵과 겉모습이 같다. 발송도
      //    건너뜀도 0인 실행은 그 자체가 신호이므로 실패와 **같은 한 통**에 실어 보낸다.
      const idle = [];
      const fortune = summaries.get("daily-fortune");
      if (fortune && fortune.sent === 0 && fortune.skipped === 0) {
        idle.push({
          name: "daily-fortune",
          detail: `구독자 ${fortune.subscribers}명 · 발송 0 · 건너뜀 0 · 실패 ${fortune.failed}`
            + (fortune.abortedReason ? ` · 중단 ${fortune.abortedReason}` : ""),
        });
      }
      if (failures.length === 0 && idle.length === 0) return;
      const { notifyCronTaskFailures } = await import("./lib/cron-failure-alert.js");
      await notifyCronTaskFailures(env, failures, { idle }).catch((error) => {
        console.error("[cron] 태스크 실패 알림 자체가 실패했다:", error?.message || error);
      });
    })());
  },
};

// 요청 범위 DB 스코프(설계안 C1·C4). fetch 1건·queue 배치 1건·scheduled 1회가 각각 스코프 하나이고,
// 그 id 가 db.js 계측([db-conn-open]·[db-cmd])에 찍힌다. 결제 레인 연결은 스코프마다 따로 열고, 핸들러와
// 그 요청의 ctx.waitUntil 작업이 끝나면 닫는다(C4) — worker/lib/db-scope.js.
// 스테이징 LLM 라우팅(2026-11-18): 스테이징에서만 허용 계정 요청은 운영과 같은 LLM 경로, 나머지는 키를 지운 mock view.
// /api/toss/·OPTIONS·queue·scheduled 까지 모든 진입을 덮으려고 fetch 본문이 아니라 여기서 감싼다 — worker/lib/staging-real-llm.js.
export default withEngineRollout(withStagingLlmRouting(withDbScopes(app)));
