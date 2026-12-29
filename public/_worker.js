/**
 * Cloudflare Pages Function — API proxy to the backend Worker.
 *
 * All /api/* requests are proxied to the API Worker.
 * Everything else is served from Cloudflare Pages' own assets (dist/).
 */

// Retired presentation pages: exact paths only; paid/result routes are never matched.
// The table stays pure JSON (tests parse it). Entries from /fpti on were retired in the
// 2026-11-08 legacy cleanup (docs/seo/2026-11-08-legacy-cleanup-redirects.md).
const CONSOLIDATED_PAGE_REDIRECTS = {
  "/recommendations": "/",
  "/recommendations/books": "/",
  "/recommendations/daily-life": "/",
  "/recommendations/pets": "/",
  "/recommendations/fandom": "/",
  "/consultations": "/ggulggul/services/?view=consult",
  "/premium": "/ggulggul/services/?view=consult",
  "/premium-reports": "/ggulggul/services/?view=consult",
  "/premium/saju-lifebook": "/life-book-ai/",
  "/premium/saju-love-bible": "/love-secret-ai/",
  "/saju/lifebook": "/life-book-ai/",
  "/saju/love-bible": "/love-secret-ai/",
  "/pdf/life-book": "/life-book-ai/",
  "/landing": "/ggulggul/",
  "/fortune-planner": "/diary/",
  "/luck-sync-diary": "/diary/",
  "/face-reading": "/physiognomy/",
  "/sukyo": "/sukuyo/",
  "/kkul-kkul-unse": "/",
  "/saju/basic": "/saju/",
  "/oracle/sukuyo": "/sukuyo/",
  "/vedic/jyotish": "/vedic/",
  "/astrology/cosmic": "/astrology/",
  "/contact-us": "/contact/",
  "/privacy-policy": "/privacy/",
  "/terms-of-service": "/terms/",
  "/fpti": "/saju-fpti/",
  "/saju-picture": "/saju-guardian/",
  "/famous": "/insights/famous-saju/",
  "/fortune/sikojen-povailu": "/oracle/sikojen-povailu/",
  "/dev-status": "/",
  "/neo-war-room/asset-demo": "/neo-operation-room/",
  "/fortune-tea-house/tarot-debug": "/fortune-tea-house/",
  "/fortune-tea-house/tea-cup-debug": "/fortune-tea-house/",
  "/fortune-tea-house/ten-god-debug": "/fortune-tea-house/",
  "/tarot/mingri/play": "/tarot/mingri/"
};

const DEFAULT_API_WORKER_ORIGIN = "https://code-destiny-web.bulegyung.workers.dev";
// 🔴 `/sitemap.xml` 을 이 집합에 다시 넣지 말 것.
//
// 사이트맵 정본은 scripts/generate-sitemap.mjs 가 만드는 정적 종합 사이트맵이고 Pages 정적
// 자산으로 그대로 서빙된다. worker/index.js 의 같은 분기도 `/sitemap-insights.xml` 만 동적으로
// 만들고 `/sitemap.xml` 은 명시적으로 제외하며 그 이유를 주석으로 남기고 있다.
//
// 이 파일에는 2026-07-04 `a59451b69`("serve comprehensive static sitemap at /sitemap.xml")
// 이후로도 `/sitemap.xml` 이 남아 있었지만, `_routes.json` 의 include 에 그 경로가 없어
// 라우팅되지 않았다 — 죽은 선언이 살아 있는 결정과 정반대로 적혀 있던 셈이다.
//
// 되살리면 안 되는 이유는 취향이 아니다. 엣지에서 병합된 URL 은 빌드 게이트를 하나도 거치지
// 않는다 — verify-sitemap-integrity(리다이렉트·noindex 충돌) · verify-seo-heading-integrity(H1
// 단일) · verify-adsense-readiness(라우트별 렌더 텍스트 분량)는 전부 정적 산출물을 검사한다.
// 그 상태로 켜면 검증되지 않은 URL 이 색인 요청만 나가게 된다.
const DYNAMIC_FEED_PATHS = new Set(["/rss.xml", "/insights/rss.xml"]);

// @routes-include: /*
// HTML deep links also need the IP-country cookie (payment-region UI). Country never picks a
// language or a URL: the URL, ?lang= and an explicit cd_locale choice do. Asset directories bypass this Worker.
const VISITOR_LANGUAGES = new Set(["en", "ko", "ja", "zh-CN", "zh-TW", "vi", "hi", "ms", "de", "nl", "fr", "es"]);
const LANGUAGE_PATHS = { ko: "", en: "en", ja: "ja", "zh-CN": "zh", "zh-TW": "zh-tw" };
// Only routes with published translations. These topics are reached only through ?lang= and an
// explicit cd_locale cookie (country and browser language never pick one); the "every public
// destination is a real sitemap URL" test in __tests__/ui/visitor-country-routing.test.mjs checks each
// destination against sitemap.xml, so a locale prefix cannot create a silent 404.
// 화면은 있지만 번역 검수 전이라 noindex 이고 사이트맵에 없는 언어판
const NOINDEX_LANGUAGE_ENTRY_TOPICS = new Set(["ggulggul/services"]);
const LOCALIZED_ENTRY_TOPICS = new Set(["astrology", "compatibility", "fortune", "insights", "saju", "sukuyo", "tarot", "today", "vedic", "yeongnyangi", "ziwei", "privacy-policy", "terms-of-service", "refund-policy"]);
const CORE_LANGUAGE_ENTRY_TOPICS = new Set(["about", "contact", "faq", "disclaimer", "destiny-compass", "fortune-tea-house", "psychotest", "sukuyo-compatibility-ai"]);

function visitorLanguage(value) {
  const parts = String(value || "").trim().toLowerCase().replace(/_/g, "-").split("-");
  if (parts[0] === "zh") return parts.some(part => ["hant", "tw", "hk", "mo"].includes(part)) ? "zh-TW" : "zh-CN";
  return VISITOR_LANGUAGES.has(parts[0]) ? parts[0] : "";
}

function visitorCookie(request, name) {
  const value = String(request.headers.get("Cookie") || "").split(";").map(part => part.trim())
    .find(part => part.startsWith(`${name}=`));
  try { return value ? decodeURIComponent(value.slice(name.length + 1)) : ""; } catch { return ""; }
}

function visitorLocaleContext(request, url) {
  if (!["GET", "HEAD"].includes(request.method) || /^\/(?:api|app)(?:\/|$)/.test(url.pathname)) return null;
  if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html$/i.test(url.pathname)) return null;
  if (!request.headers.get("Accept")?.includes("text/html") && request.headers.get("Sec-Fetch-Dest") !== "document") return null;
  const country = String(request.cf?.country || "").toUpperCase();
  const queryLocale = visitorLanguage(url.searchParams.get("lang"));
  const pathLocale = visitorLanguage(url.pathname.split("/")[1]);
  const explicitLocale = visitorCookie(request, "cd_locale_explicit") === "1" ? visitorLanguage(visitorCookie(request, "cd_locale")) : "";
  return { country: /^[A-Z]{2}$/.test(country) ? country : "XX", locale: queryLocale || pathLocale || explicitLocale };
}

function visitorLocaleHeaders(headers, context, cacheControl = "private, no-store") {
  if (!context) return headers;
  headers.append("Set-Cookie", `cd_geo_country=${context.country}; Path=/; SameSite=Lax; Secure`);
  headers.set("Cache-Control", cacheControl);
  return headers;
}

// The cookie varies per country, so a shared cache must not store the HTML. Keep the asset's own
// freshness directives (max-age, no-cache, no-store...) and only swap the visibility to private.
// Payment and signed-in pages stay no-store: `_headers` gives them the same no-cache as any other page.
function privateCacheControl(value, pathname) {
  if (/^\/(?:checkout|account|admin|login|diary)(?:\/|$)/.test(pathname)) return "private, no-store";
  const kept = String(value || "").split(",").map(part => part.trim())
    .filter(part => part && !/^(?:public|private|s-maxage(?:=.*)?)$/i.test(part));
  return `private, ${kept.length ? kept.join(", ") : "no-cache"}`;
}

function localizedEntryPath(pathname, locale) {
  // No URL, query or cookie language means no redirect. An empty locale must not reach the
  // `locale !== "ko" && !prefix` branch below, which would send core topics to /en/.
  if (!locale) return null;
  const path = pathname.replace(/\/+$/, "") || "/";
  const prefix = LANGUAGE_PATHS[locale];
  // These static information pages have en/ja/zh editions only. Do not send a
  // visitor to Korean or invent a missing locale URL when an edition is absent.
  if (locale !== "ko" && (!prefix || locale === "zh-TW") && CORE_LANGUAGE_ENTRY_TOPICS.has(path.slice(1))) return `/en/${path.slice(1)}/`;
  if (!prefix) return null;
  if (["/ggulggul", "/static"].includes(path)) return `/${prefix}/`;
  const topic = ({ "/privacy": "privacy-policy", "/terms": "terms-of-service", "/refund": "refund-policy", "/saju/compatibility": "saju-compatibility", "/sukuyo/compatibility": "sukuyo-compatibility" })[path] || path.slice(1);
  if (LOCALIZED_ENTRY_TOPICS.has(topic) || NOINDEX_LANGUAGE_ENTRY_TOPICS.has(topic) || ["saju-compatibility", "sukuyo-compatibility"].includes(topic)
      || (locale !== "zh-TW" && CORE_LANGUAGE_ENTRY_TOPICS.has(topic))) return `/${prefix}/${topic}/`;
  return null;
}

// Campaign attribution only. These never change what the home shows.
const HOME_CAMPAIGN_KEY = /^(utm_.+|gclid|gbraid|wbraid|fbclid|msclkid)$/;
// Historical document cache-busters are not content identifiers. Only public
// reading routes are eligible; assets, APIs, payment/auth and saved results keep
// their full URLs. Preserve every other query byte (including signed values).
function removePublicContentVersion(request, url) {
  if (!["GET", "HEAD"].includes(request.method) || !url.searchParams.has("v")) return false;
  if ([...url.searchParams.keys()].some(key => /^(?:code|state|token|access_token|id_token|signature|sig|paymentId|payment_id|orderId|order_id|transactionId)$/i.test(key))) return false;
  const path = url.pathname.replace(/^\/(?:en|ja|zh|zh-tw)(?=\/|$)/, "").replace(/\/$/, "") || "/";
  const publicEntry = /^\/(?:saju|manse|ziwei|sukuyo|vedic|astrology|tarot|today|fortune|compatibility|love|dream|naming-ai|nakshatra|fusion-fortune|yeongnyangi|about|faq|contact|methodology|insights|guides)$/.test(path);
  const publicReading = /^\/(?:insights|guides)\/[^.]+$/.test(path)
    || /^\/(?:saju|ziwei|sukuyo|vedic|astrology)\/(?:guide|compatibility|five-elements|ten-gods)$/.test(path)
    || /^\/fortune\/(?:today|tomorrow|weekly|monthly)(?:\/[a-z-]+)?$/.test(path)
    || /^\/fortune\/date\/\d{4}-\d{2}-\d{2}\/[a-z-]+$/.test(path);
  // Root functional inputs belong to the app/consultation compatibility router.
  const publicHome = ["/", "/ggulggul", "/index.html"].includes(path) && [...url.searchParams.keys()].every(key => key === "v" || HOME_CAMPAIGN_KEY.test(key));
  if (!publicHome && !publicEntry && !publicReading) return false;
  if (publicHome && url.pathname === "/index.html") url.pathname = "/";
  url.search = url.search.slice(1).split("&").filter(part => {
    try { return decodeURIComponent(part.split("=")[0].replace(/\+/g, " ")) !== "v"; } catch { return true; }
  }).join("&");
  return true;
}

// Resolve an asset Location against base into one absolute URL; the request search survives
// when the target names none, as Pages' own redirects do.
function absoluteRedirectTarget(location, base, search) {
  const target = new URL(location, base);
  if (!target.search && search) target.search = search;
  return target.toString();
}

// Version removal and double-slash collapse become one absolute 301. ASSETS is asked once (HEAD)
// so a slashless directory URL lands on its slash form instead of chaining another 308.
async function canonicalRedirect(request, env, url, pathCollapsed) {
  if (!removePublicContentVersion(request, url) && !pathCollapsed) return null;
  let target = url.toString();
  try {
    const probe = await env.ASSETS.fetch(new Request(target, { method: "HEAD", redirect: "manual" }));
    const location = probe.headers.get("Location");
    if ((probe.status === 301 || probe.status === 308) && location) target = absoluteRedirectTarget(location, target, url.search);
  } catch {
    // Keep the cleaned URL when the probe fails.
  }
  return new Response(null, { status: 301, headers: { Location: target, "Cache-Control": "no-store" } });
}

// `?action=` opens an app screen on top of a page; it is never a page of its own. Search engines
// may follow its links but must not index the URL (2026-11-14). A stricter tag already set wins.
const ACTION_ROBOTS_TAG = "noindex, follow";

// Inputs that still keep a question guide on Yeongnyangi instead of the Ggulggul app.
const HOME_GUIDE_KEY = /^(utm_.+|gclid|gbraid|wbraid|fbclid|msclkid|ref|question|lang)$/;

// `/` is the brand home (2026-10-15): plain and campaign-only GET/HEAD visits get it with 200,
// crawlers and overseas visitors included. App inputs (payment and OAuth returns, ref, lang,
// question guides) still move on; only an explicit ?lang= or cd_locale choice picks a locale home.
// Returns null to serve `/`.
function screenOperatorHint(request) {
  return /(?:^|;\s*)flower_admin_token=[^;]+/.test(request.headers.get('cookie')||'');
}

function brandHomeRedirect(request, url, visitorLocale) {
  const keys = [...url.searchParams.keys()];
  // This hint only selects a public HTML asset. Editor permissions still come from the API.
  if (url.pathname==='/' && ['GET','HEAD'].includes(request.method) &&
      (['1','history'].includes(url.searchParams.get('edit')) || url.searchParams.get('cd-preview')==='1') &&
      keys.every(k=>HOME_CAMPAIGN_KEY.test(k) || ['edit','cd-key','cd-preview'].includes(k)) &&
      screenOperatorHint(request)) return null;
  const target = new URL(url);
  target.pathname = keys.every(key => HOME_GUIDE_KEY.test(key)) && url.searchParams.get("question")
    ? "/yeongnyangi/"
    : "/ggulggul/";
  const localizedHome = visitorLocale && localizedEntryPath(target.pathname, visitorLocale.locale);
  if (localizedHome) {
    target.pathname = localizedHome;
  } else if (keys.every(key => HOME_CAMPAIGN_KEY.test(key)) && ["GET", "HEAD"].includes(request.method)) {
    if (url.pathname === "/") return null;
    target.pathname = "/";
    return new Response(null, { status: 301, headers: { Location: target.toString(), "Cache-Control": "no-store" } });
  }
  // Keep the query verbatim. Browsers inherit the original fragment when Location has none,
  // preserving existing service/result deep links. 302: the target depends on the request.
  const headers = new Headers({ Location: target.toString(), "Cache-Control": "no-store" });
  if (url.searchParams.has("action")) headers.set("X-Robots-Tag", ACTION_ROBOTS_TAG);
  return new Response(null, { status: 302, headers: visitorLocaleHeaders(headers, visitorLocale) });
}

// 🔴 /fortune/** 레거시 리다이렉트가 _redirects 가 아니라 여기 있는 이유.
//
// Cloudflare Pages 는 `public/_redirects` 의 **첫 102개 규칙만** 적용하고 나머지는 에러도
// 경고도 없이 무시한다(2026-08-16 라이브 실측). 규칙 303개였을 때 #103 부터가 죽어
// `/fortune/{weekly,monthly}/*.html` 38개가 404 였고, 그게 네이버 서치어드바이저의
// "접근 불가 38건" 이었다. 여기에 필요한 규칙은 fortune 계열만 108개라 _redirects 예산
// (구조적 별칭·insights 통합과 나눠 써야 한다)에 들어갈 수 없다.
//
// 이 파일에는 개수 제한이 없다. 대신 `public/_routes.json` 의 include 에 그 경로가 있어야
// 이 코드가 실행된다. 아래 마커가 그 계약이고, scripts/verify-redirects-budget.mjs 가
// 마커와 _routes.json 의 드리프트를 fail-closed 로 막는다. 워커에서 리다이렉트를 하나 더
// 다루려면 마커를 한 줄 추가해야 하고, 안 하면 가드가 실패한다.
// @routes-include: /yeongnyangi/free-fortune*
// @routes-include: /fortune/*
// @routes-include: /insights/famous-saju/*
// @routes-include: /de-de
// @routes-include: /de-de/*
// @routes-include: /es-es
// @routes-include: /es-es/*
// @routes-include: /fr-fr
// @routes-include: /fr-fr/*
// @routes-include: /hi-in
// @routes-include: /hi-in/*
// @routes-include: /ms-my
// @routes-include: /ms-my/*
// @routes-include: /nl-nl
// @routes-include: /nl-nl/*
//
// 🔴 살아 있는 라우트를 삼키면 안 된다. `/fortune/`, `/fortune/{period}/`,
//    `/fortune/{period}/{sign}/` 96개는 사이트맵에 있는 200 페이지다. 아래 두 분기는
//    (a) `.html` 확장자 (b) 사인이 아닌 체계 세그먼트 만 매칭하므로 겹치지 않는다.
const FORTUNE_PERIODS = new Set(["today", "tomorrow", "weekly", "monthly"]);
// 2026-05-10 a38052ea6 이 삭제한 운세 시스템 페이지 204개(4기간 × 3체계). 체계별 정본 허브로
// 보내 주제 관련성을 유지한다(전부 /today 로 몰면 소프트404 위험).
const FORTUNE_LEGACY_SYSTEMS = new Map([
  ["sukuyo", "/sukuyo/"],
  ["vedic", "/vedic/"],
  ["ziwei", "/ziwei/"],
]);

// GSC 에 남은 비색인 로케일의 마지막 고가치 404 회수 경로.
// `high-value` 는 2026-08-30 에 `/guides/` 로 이름을 바꿨지만, 이미 색인된
// `/de-de/high-value`·`/es-es/high-value` 는 일반 locale fallback 으로 보내면
// `/high-value` → `/guides/` 2홉 체인이 된다. 확인된 두 URL만 직접 정본으로 보낸다.
const LEGACY_LOCALE_TARGETS = new Map([
  ["/de-de/high-value", "/guides/"],
  ["/es-es/high-value", "/guides/"],
]);

// 폐지된 6개 로케일 프리픽스. 2026-10-03 실측: 과거 사이트맵에 있던 이 프리픽스 URL 684개가
// 운영에서 404 였고(GSC 「찾을 수 없음」의 최대 묶음), 프리픽스를 떼면 654개가 실재 페이지에
// 닿았다. _redirects 의 en-us/ja-jp/zh-cn 규칙과 같은 정책 — 하위 경로는 한국어 원본으로,
// 루트는 영어 홈으로. _redirects 는 동적 규칙 상한(95/95 근접)이라 워커가 맡는다.
const RETIRED_LOCALE_PREFIX = /^\/(?:de-de|es-es|fr-fr|hi-in|ms-my|nl-nl)(\/.*)?$/;

function legacyLocaleTarget(pathname) {
  const normalized = String(pathname || "").replace(/\/+$/, "") || "/";
  const exact = LEGACY_LOCALE_TARGETS.get(normalized);
  if (exact) return exact;

  const match = RETIRED_LOCALE_PREFIX.exec(normalized);
  if (!match) return null;
  const rest = match[1] || "";
  if (!rest) return "/en/";
  // 확장자가 있는 파일(.html 등)은 그대로, 디렉터리형은 정본 슬래시를 붙여 308 한 번을 아낀다.
  return /\.[a-z0-9]+$/i.test(rest) ? rest : `${rest}/`;
}

// 날짜별 운세(/fortune/date/<날짜>/<사인>/)는 최근 30일만 생성된다. 창 밖으로 밀려난 날짜는
// 매일 12개씩 404 가 되어 2026-10-03 실측 252개가 쌓여 있었다. 같은 사인의 오늘 운세로 보낸다.
// 날짜 창은 사이트맵 생성기가 정하므로 여기서 복제하지 않고, 자산이 404 일 때만 쓴다.
function expiredFortuneDateTarget(pathname) {
  const match = /^\/fortune\/date\/[^/]+\/([a-z]+)\/?$/.exec(String(pathname || ""));
  return match ? `/fortune/today/${match[1]}/` : null;
}

// 유명인 사주 별칭 → 정본 리다이렉트.
//
// 2026-06-04 `9396dc8ce` 이전에는 인물 1명이 slug·이름·영문명·수동별칭만큼 URL 을 만들었다
// (134명 → 303 URL, 두 트리라 파일 606개). 정본만 프리렌더하도록 고치면서 구 URL 을 회수하지
// 않아 별칭 169개가 지금도 404 다. `/famous-saju/<별칭>` 은 _redirects 의 :slug 규칙을 타고
// 그 404 로 들어간다 — 리다이렉트 체인이 죽은 곳으로 가는 최악의 조합이다.
//
// 맵은 scripts/generate-famous-saju-aliases.mjs 가 celebrity-data.ts 에서 전수 파생해
// public/famous-saju-aliases.json 으로 굽는다. 이 파일은 lib/ 에서 import 할 수 없으므로
// 자산으로 읽는다. isolate 당 한 번만 읽고 재사용한다.
const FAMOUS_SAJU_PREFIX = "/insights/famous-saju/";
let famousSajuAliasesPromise = null;

function loadFamousSajuAliases(env, url) {
  if (!famousSajuAliasesPromise) {
    famousSajuAliasesPromise = env.ASSETS.fetch(new URL("/famous-saju-aliases.json", url).toString())
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => ({}));
  }
  return famousSajuAliasesPromise;
}

async function famousSajuAliasTarget(pathname, env, url) {
  if (!pathname.startsWith(FAMOUS_SAJU_PREFIX)) return null;
  const rest = pathname.slice(FAMOUS_SAJU_PREFIX.length).replace(/\/+$/, "");
  if (!rest || rest.includes("/")) return null;

  let slug = rest;
  try {
    slug = decodeURIComponent(rest);
  } catch {
    // 잘못 인코딩된 경로는 그대로 자산 서빙에 넘긴다.
  }

  const aliases = await loadFamousSajuAliases(env, url);
  const canonical = aliases[slug];
  return canonical ? `${FAMOUS_SAJU_PREFIX}${canonical}/` : null;
}

function fortuneLegacyTarget(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "fortune" || segments.length < 3) return null;
  if (!FORTUNE_PERIODS.has(segments[1])) return null;

  const systemTarget = FORTUNE_LEGACY_SYSTEMS.get(segments[2]);
  if (systemTarget) return systemTarget;

  // 2026-08 이전의 정적 셸 96개. 본문을 브라우저에서 그려 크롤러가 받는 텍스트가 0자였고,
  // App Router 라우트로 이전하며 파일이 사라졌다. 구 URL 이 색인에 남아 있어 301 이 필요하다.
  if (segments.length === 3 && segments[2].endsWith(".html")) {
    const sign = segments[2].slice(0, -".html".length);
    if (/^[a-z]+$/.test(sign)) return `/fortune/${segments[1]}/${sign}/`;
  }

  return null;
}

function ensureUtf8Charset(contentType, fallbackType) {
  const value = String(contentType || "").trim();
  if (!value) return `${fallbackType}; charset=utf-8`;
  if (/charset=/i.test(value)) return value;
  return `${value}; charset=utf-8`;
}

function hardenResponse(requestUrl, response, options = {}) {
  const headers = new Headers(response.headers);
  const contentType = headers.get("Content-Type") || "";
  const pathname = (() => {
    try {
      return new URL(requestUrl).pathname;
    } catch (e) {
      return "";
    }
  })();

  if (!headers.has("X-Content-Type-Options")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  if (!headers.has("Referrer-Policy")) {
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  if (options.api) {
    if (/^application\/json\b/i.test(contentType) || pathname === "/api" || pathname.startsWith("/api/")) {
      headers.set("Content-Type", ensureUtf8Charset(contentType, "application/json"));
    }
  } else {
    const isHtmlLikePath = pathname === "/"
      || pathname.endsWith(".html")
      || pathname === "/static"
      || pathname === "/static/";
    if (!contentType && isHtmlLikePath) {
      headers.set("Content-Type", "text/html; charset=utf-8");
    } else if (/^text\/html\b/i.test(contentType)) {
      headers.set("Content-Type", ensureUtf8Charset(contentType, "text/html"));
    } else if (/^application\/json\b/i.test(contentType)) {
      headers.set("Content-Type", ensureUtf8Charset(contentType, "application/json"));
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function resolveApiWorkerOrigin(env) {
  const raw = String((env && env.API_WORKER_ORIGIN) || DEFAULT_API_WORKER_ORIGIN)
    .trim()
    .replace(/\/+$/, "");
  try {
    return new URL(raw).origin;
  } catch (e) {
    return "";
  }
}

function copyRequestHeaders(request) {
  const headers = new Headers();
  const passThrough = [
    "Accept",
    "Authorization",
    "Content-Type",
    "Cookie",
    "User-Agent",
  ];
  for (const name of passThrough) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (new URL(request.url).pathname.startsWith("/api/admin/") && request.headers.has("Origin")) headers.set("Origin",request.headers.get("Origin"));
  headers.set("X-Code-Destiny-Proxy", "pages");
  return headers;
}

async function proxyApiRequest(request, env, pathOverride) {
  const origin = resolveApiWorkerOrigin(env);
  if (!origin) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "api_origin_missing",
        message: "API_WORKER_ORIGIN is not configured for Pages proxy.",
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const incomingUrl = new URL(request.url);
  const country = String(request.cf?.country || "").toUpperCase();
  const paymentRegion = { country: country || null, paypalOnly: Boolean(country) && country !== "KR" };
  // Enforce at the visitor-facing edge too: cross-zone subrequests can lose geo
  // metadata. Confirmation/webhooks remain available when a traveller changes IP.
  if (paymentRegion.paypalOnly && request.method === "POST"
      && /^\/api\/(?:payments\/(?:orders|prepare|subscription\/prepare|service-packs\/prepare)|billing\/checkout)\/?$/.test(incomingUrl.pathname)) {
    let body;
    try { body = await request.clone().json(); } catch { body = null; }
    if (String(body?.paymentMethod || body?.payMethod || "card_general").trim().toLowerCase() !== "paypal") {
      return new Response(JSON.stringify({ ok: false, code: "PAYPAL_REQUIRED_FOR_REGION", message: "Please use PayPal for payments from outside Korea." }),
        { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
    }
  }
  const targetUrl = new URL(origin);
  targetUrl.pathname = pathOverride || incomingUrl.pathname;
  targetUrl.search = incomingUrl.search;

  const method = request.method.toUpperCase();
  const init = {
    method,
    headers: copyRequestHeaders(request),
    redirect: "manual",
  };

  if (method !== "GET" && method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const response = await fetch(targetUrl.toString(), init);
  const headers = new Headers(response.headers);
  headers.set("X-Code-Destiny-Api-Origin", origin);
  if (incomingUrl.pathname === "/api/payments/config" && response.ok) {
    const config = await response.json();
    headers.set("Cache-Control", "private, no-store");
    headers.delete("Content-Length");
    headers.delete("ETag");
    return new Response(JSON.stringify({ ...config, paymentRegion }), { status: response.status, headers });
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function extractXmlBlocks(xml, blockName) {
  const re = new RegExp(`<${blockName}\\b[\\s\\S]*?<\\/${blockName}>`, "gi");
  return String(xml || "").match(re) || [];
}

function extractFirstTagText(xml, tagName) {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = re.exec(String(xml || ""));
  return match ? String(match[1] || "").trim() : "";
}

const RSS_ITEM_LIMIT = 60;

function rssItemKey(block) {
  return extractFirstTagText(block, "guid") || extractFirstTagText(block, "link");
}

function mergeRssXml(staticXml, dynamicXml) {
  const base = String(staticXml || "");
  const channelEnd = base.search(/<\/channel>/i);
  if (channelEnd < 0) return dynamicXml;

  // Channel metadata before the first item and everything from </channel> on stay verbatim.
  const firstItem = base.search(/<item\b/i);
  const headEnd = firstItem >= 0 && firstItem < channelEnd ? firstItem : channelEnd;
  const head = base.slice(0, headEnd).replace(/\s+$/, "");
  const tail = base.slice(channelEnd - base.slice(0, channelEnd).match(/\s*$/)[0].length);

  // Static first, so a static item wins over a dynamic one with the same guid/link.
  const seen = new Set();
  const items = [
    ...extractXmlBlocks(base.slice(headEnd, channelEnd), "item"),
    ...extractXmlBlocks(dynamicXml, "item"),
  ]
    .filter((block) => {
      const key = rssItemKey(block);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((block) => ({ block, time: Date.parse(extractFirstTagText(block, "pubDate")) }));

  // Newest first; a missing or invalid pubDate sorts last. Array#sort is stable, so ties keep their order.
  items.sort((a, b) => {
    const aValid = !Number.isNaN(a.time);
    const bValid = !Number.isNaN(b.time);
    if (aValid && bValid) return b.time - a.time;
    return Number(bValid) - Number(aValid);
  });

  const kept = items.slice(0, RSS_ITEM_LIMIT).map((item) => "\n    " + item.block);
  return head + kept.join("") + tail;
}

async function serveDynamicFeed(request, env) {
  const url = new URL(request.url);
  const assetResponse = await env.ASSETS.fetch(request);
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: assetResponse.ok ? assetResponse.status : 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Code-Destiny-Feed": "merged",
      },
    });
  }

  const apiPath = `/api/content-feed${url.pathname}`;
  const apiResponse = await proxyApiRequest(request, env, apiPath);

  if (!apiResponse.ok) {
    return hardenResponse(request.url, assetResponse);
  }

  const [staticXml, dynamicXml] = await Promise.all([
    assetResponse.text().catch(() => ""),
    apiResponse.text().catch(() => ""),
  ]);
  const mergedXml = mergeRssXml(staticXml, dynamicXml);

  return new Response(mergedXml, {
    status: assetResponse.ok ? assetResponse.status : 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Code-Destiny-Feed": "merged",
    },
  });
}

// 🔴 /fortune/share/ 카카오 미리보기 카드.
//
// 이 사이트는 `output: "export"` 라 `/fortune/share/?shareId=x` 는 shareId 가 무엇이든
// **같은 HTML** 을 준다. 카카오는 **페이지 URL 을 캐시 키로** 스크랩하므로 공유마다 URL 은
// 다른데 카드 내용은 전부 같은 기본 문구가 된다 — 단톡방에서 클릭할 이유가 0이다.
// 여기서 스냅샷을 읽어 og 태그를 **교체**한다(추가가 아니다. og:image 가 둘이면 카카오가
// 정적 이미지를 고른다).
//
// 이 파일은 import 를 쓰지 않는다. `wrangler pages deploy dist` 가 이 파일을 정적 자산으로
// 올리므로 상대 import 는 런타임에서 깨진다. 순수 함수를 여기 두고
// __tests__/ui/guardian-share-og.static.test.js 가 소스를 잘라 vm 으로 검사한다
// (fortune-legacy-redirect.static.test.js 와 같은 방식).
//
// 🔴 오작동 반경이 크다. 이 파일은 사이트맵에 있는 /fortune/** 약 96개를 서빙한다. 그래서
// 경로와 shareId 정규식이 **동시에** 맞을 때만 들어오고, 무엇 하나라도 어긋나거나 예외가
// 나면 null 을 돌려 원래 자산 서빙으로 떨어뜨린다.
const INSIGHT_CARD_ID = /^ic_[a-f0-9]{40}$/;
// This public renderer must stay in the incoming site's environment. The legacy
// proxy's default is production and is unsafe for staging or unconfigured previews.
const INSIGHT_API_ORIGINS = {
  'code-destiny.com': 'https://code-destiny-web.bulegyung.workers.dev',
  'www.code-destiny.com': 'https://code-destiny-web.bulegyung.workers.dev',
  'staging.code-destiny.com': 'https://code-destiny-web-staging.bulegyung.workers.dev',
};
async function serveInsightCard(request, env, url) {
  const id = url.searchParams.get('card');
  if (!['/share', '/share/'].includes(url.pathname) || !INSIGHT_CARD_ID.test(id || '')) return null;
  const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
  try {
    const apiOrigin = INSIGHT_API_ORIGINS[url.hostname];
    if (!apiOrigin) throw new Error('UNAVAILABLE');
    const response = await fetch(`${apiOrigin}/api/fortune/cards/${id}`, {headers:{Accept:'application/json'}, signal:AbortSignal.timeout(8000)});
    if (response.status === 404) return new Response('<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1"><title>공개가 종료된 카드</title><main><h1>이 카드는 더 이상 공개되지 않아요.</h1><p>링크가 폐기되었거나 만료되었습니다.</p><a href="/today/#daily-tarot">무료 타로 세 장 펼치기</a></main></html>',{status:404,headers});
    if (!response.ok) throw new Error('UNAVAILABLE');
    const card = await response.json();
    const brands = {yeongnyangi:'영냥이',tea:'연이',neo:'네오',daily:'연이의 오늘 타로',codex:'마스터 인연의 서',karma:'운명의 업',astrology:'서양 점성술',vedic:'베다점',naming:'작명 상담',compass:'운명 나침반',humanDesign:'휴먼디자인'};
    if (card.id !== id || !Object.hasOwn(brands,card.brand) || typeof card.text !== 'string' || Array.from(card.text).length>120) throw new Error('INVALID_CARD');
    const title = brands[card.brand]+' · '+card.day;
      const params = new URLSearchParams({title,desc:card.text,badge:'insight',character:card.brand==='yeongnyangi'?'yeongnyangi':card.brand==='neo'?'neo':'yeoni',theme:card.brand==='neo'?'dark':'light'});
    const meta = {title,description:card.text,url:`${url.origin}/share/?card=${id}`,image:`${url.origin}/api/og?${params}`};
    const asset = await env.ASSETS.fetch(request);
    if (!asset.ok) throw new Error('ASSET_UNAVAILABLE');
    const transformed = transformGuardianShareHtml(asset,meta,card);
    const nextHeaders = new Headers(transformed.headers);
    for (const [key,value] of Object.entries(headers)) nextHeaders.set(key,value);
    nextHeaders.set('X-Code-Destiny-Share-Card','insight');
    return hardenResponse(request.url,new Response(transformed.body,{status:200,headers:nextHeaders}));
  } catch {
    return new Response('<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1"><title>카드 확인 중</title><main><h1>카드를 불러오지 못했어요.</h1><p>잠시 후 이 링크를 다시 열어 주세요.</p></main></html>',{status:503,headers});
  }
}
const GUARDIAN_SHARE_PATHS = new Set(["/fortune/share", "/fortune/share/"]);
const GUARDIAN_SHARE_ID_PATTERN = /^gf_[A-Za-z0-9_-]{24,80}$/;
const GUARDIAN_SHARE_CACHE_TTL_SECONDS = 600;
const GUARDIAN_SHARE_TITLE_LIMIT = 60;
const GUARDIAN_SHARE_DESC_LIMIT = 110;

function guardianShareIdFromUrl(url) {
  if (!GUARDIAN_SHARE_PATHS.has(String(url.pathname || ""))) return "";
  const shareId = url.searchParams.get("shareId") || "";
  return GUARDIAN_SHARE_ID_PATTERN.test(shareId) ? shareId : "";
}

function clampShareText(value, limit) {
  const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  return `${text.slice(0, limit - 1).replace(/\s+$/, "")}…`;
}

function buildGuardianShareOgMeta(snapshot, options) {
  const origin = String((options && options.origin) || "").replace(/\/+$/, "");
  const shareId = String((options && options.shareId) || "");
  if (!snapshot || !origin || !GUARDIAN_SHARE_ID_PATTERN.test(shareId)) return null;

  const title = clampShareText(snapshot.title, GUARDIAN_SHARE_TITLE_LIMIT);
  const description = clampShareText(snapshot.shareText || snapshot.openingLine, GUARDIAN_SHARE_DESC_LIMIT);
  if (!title || !description) return null;

  // 🔴 og:url 에는 shareId 만 남긴다. ref·utm 같은 추천 파라미터를 붙이면 수신자마다 URL 이
  // 달라져 카카오 캐시가 통째로 무력화된다. 그런 파라미터는 카카오 feed 의 link 에만 싣는다.
  const pageUrl = `${origin}/fortune/share/?shareId=${encodeURIComponent(shareId)}`;
  const imageParams = new URLSearchParams();
  imageParams.set("title", title);
  imageParams.set("desc", description);
  imageParams.set("badge", "fortune");
  return { title, description, url: pageUrl, image: `${origin}/api/og?${imageParams.toString()}` };
}

// 주입한 JSON 을 뷰어가 그대로 읽어 첫 화면에서 API 왕복을 없앤다.
// `<` 를 이스케이프해 본문에 `</script>` 가 섞여도 태그가 끊기지 않게 한다.
function guardianShareSnapshotScript(snapshot) {
  const json = JSON.stringify(snapshot).replace(/</g, "\\u003c");
  return `<script type="application/json" id="cd-share-snapshot">${json}</script>`;
}

// 유료 결과 공유(kind "paid_result")는 소유자가 해제할 수 있다. 엣지에 10분 굳히면 해제 뒤에도 카드와
// 주입 본문이 남으므로 캐시하지 않는다. 해제된 링크는 API 가 410 을 주고 위에서 null → 기본 자산으로 떨어진다.
function isCacheableShareSnapshot(snapshot) {
  return Boolean(snapshot) && snapshot.kind !== "paid_result";
}

function transformGuardianShareHtml(assetResponse, meta, snapshot) {
  const replaceContent = (value) => ({
    element(element) {
      element.setAttribute("content", value);
    },
  });
  return new HTMLRewriter()
    .on('meta[property="og:title"]', replaceContent(meta.title))
    .on('meta[property="og:description"]', replaceContent(meta.description))
    .on('meta[property="og:url"]', replaceContent(meta.url))
    .on('meta[property="og:image"]', replaceContent(meta.image))
    .on('meta[name="twitter:title"]', replaceContent(meta.title))
    .on('meta[name="twitter:description"]', replaceContent(meta.description))
    .on('meta[name="twitter:image"]', replaceContent(meta.image))
    .on("title", {
      element(element) {
        element.setInnerContent(meta.title);
      },
    })
    .on("head", {
      element(element) {
        element.append(guardianShareSnapshotScript(snapshot), { html: true });
      },
    })
    .transform(assetResponse);
}

async function serveGuardianShareCard(request, env, ctx, url, shareId) {
  const cache = globalThis.caches && globalThis.caches.default;
  // 캐시 키는 shareId 하나다. 실제 요청 URL 을 쓰면 utm 하나에 캐시가 갈라진다.
  const cacheKey = new Request(`https://cd-share-card.local/fortune/share/${shareId}`);

  try {
    if (cache) {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    }

    const apiOrigin = resolveApiWorkerOrigin(env);
    if (!apiOrigin) return null;
    // 공개 스냅샷이라 쿠키·인증 헤더를 넘기지 않는다.
    const snapshotResponse = await fetch(
      `${apiOrigin}/api/fortune/guardian/share/${encodeURIComponent(shareId)}`,
      { headers: { Accept: "application/json", "X-Code-Destiny-Proxy": "pages" } },
    );
    // 🔴 404·오류는 캐시하지 않는다. 만료 전 스냅샷이 잠깐 못 읽힌 것을 10분 굳히면
    // 그동안 공유된 링크가 전부 기본 카드로 나간다.
    if (!snapshotResponse.ok) return null;
    const snapshot = await snapshotResponse.json();
    const meta = buildGuardianShareOgMeta(snapshot, { origin: url.origin, shareId });
    if (!meta) return null;

    const assetResponse = await env.ASSETS.fetch(request);
    if (!assetResponse.ok) return null;

    const transformed = transformGuardianShareHtml(assetResponse, meta, snapshot);
    const cacheable = isCacheableShareSnapshot(snapshot);
    const headers = new Headers(transformed.headers);
    headers.set("Cache-Control", cacheable ? `public, max-age=60, s-maxage=${GUARDIAN_SHARE_CACHE_TTL_SECONDS}` : "no-store");
    headers.set("X-Code-Destiny-Share-Card", "rendered");
    const response = hardenResponse(
      request.url,
      new Response(transformed.body, { status: assetResponse.status, headers }),
    );
    if (cacheable && cache && ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (error) {
    console.error("[share-card] 카드 생성 실패 — 원본 자산으로 폴백:", (error && error.message) || error);
    return null;
  }
}


// Page content contains public display values only. The API request never inherits visitor credentials.
async function screenContent(request,env,response,url) {
  const page=url.pathname;
  const qa=page==='/admin/screen-qa/';
  if (qa) {
    const headers={'X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'private, no-store'};
    if (request.method!=='GET' || typeof HTMLRewriter==='undefined') return new Response(null,{status:404,headers});
    // Render the exported home with its own CSS, without account, analytics or checkout scripts.
    const asset=await env.ASSETS.fetch(new Request(new URL('/',url)));
    if (asset.status!==200 || !/^text\/html\b/i.test(asset.headers.get('content-type')||'')) return new Response(null,{status:503,headers});
    response=hardenResponse(request.url,asset);
    for (const [name,value] of Object.entries(headers)) response.headers.set(name,value);
    response.headers.set('Referrer-Policy','no-referrer');
    response.headers.append('Content-Security-Policy',"script-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'self'; base-uri 'none'");
  }
  if (request.method!=='GET' || !response.ok || !/^text\/html\b/i.test(response.headers.get('content-type')||'')) return response;
  if (!qa && /^\/(?:[a-z-]+\/)?admin(?:\/|$)/i.test(page)) {
    response.headers.set('X-Robots-Tag','noindex, nofollow');
    response.headers.set('Cache-Control','private, no-store');
    return response;
  }
  if (/^\/(?:[a-z-]+\/)?(?:privacy(?:-policy)?|terms|payment|checkout|auth)(?:\/|$)/i.test(page) || typeof HTMLRewriter==='undefined') return response;
  const locale=/^\/zh(?:\/|$)/i.test(page)?'zh-cn':(page.match(/^\/(ko|en|zh-cn|zh-tw|ja|hi|nl|vi|de|fr|ms|es)(?:\/|$)/i)?.[1] || 'ko').toLowerCase();
  const owner=screenOperatorHint(request);
  let data=null;
  try {
    const origin=resolveApiWorkerOrigin(env);
    if (origin) {
      const endpoint=new URL('/api/cms/live',origin);
      endpoint.searchParams.set('locale',locale);
      endpoint.searchParams.set('page',page);
      if (qa) endpoint.searchParams.set('scope','qa');
      const api=await fetch(endpoint,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(850)});
      if (api.ok) {
        const result=await api.json();
        if ((result?.scope==='qa')===qa) data=result;
      }
    }
  } catch { /* Retain the exported HTML. The browser can recover independently. */ }
  const packed=JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const script='<script id="cd-screen-data" type="application/json">'+packed+'</script><script src="/cd-screen.js?v=3" '+(qa?'data-screen-qa="1" ':'')+'data-locale="'+locale+'" data-operator="'+(owner?'1':'0')+'"></script>';
  response.headers.set('Cache-Control',owner||qa?'private, no-store':'no-cache');
  response.headers.delete('etag');
  response.headers.delete('last-modified');
  response.headers.delete('content-length');
  const rewrite=new HTMLRewriter();
  if (qa) {
    const remove={element(el){el.remove();}};
    for (const selector of ['script','noscript','iframe','link[as="script"]','link[rel="canonical"]','meta[name="robots"]']) rewrite.on(selector,remove);
    rewrite.on('a',{element(el){el.removeAttribute('href');}})
      .on('title',{element(el){el.setInnerContent('화면 발행 연습 | 꿀꿀운세');}})
      .on('body',{element(el){el.prepend('<div role="note" style="position:fixed;bottom:10px;left:10px;z-index:2147483638;padding:9px 14px;border-radius:16px;background:#202b46;color:#f3dfb2;font:600 14px system-ui;pointer-events:none">발행 연습 전용 · 고객 화면과 분리됨</div>',{html:true});}});
  }
  return rewrite
    .on('head',{element(el){el.append(script,{html:true});}})
    .on('[data-cd-copy]',{element(el){
      const key=el.getAttribute('data-cd-copy');
      const content=data?.entries?.[key];
      if (locale==='ko' && typeof content?.text==='string') el.setInnerContent(content.text);
    }}).transform(response);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathCollapsed = ["GET", "HEAD"].includes(request.method)
      && !/^\/(?:api|app)(?:\/|$)/.test(url.pathname) && /\/{2,}/.test(url.pathname);
    if (pathCollapsed) url.pathname = url.pathname.replace(/\/{2,}/g, "/");
    // Temporarily remove play-only entry points from the fortune service. The
    // verified SNULIFE reading flow may enter Secret House; its paid episode API
    // still performs the normal account/profile entitlement check.
    const isSnulifeSecretHouse = /^\/secret-house_real(?:\.html|\/index\.html)?\/?$/.test(url.pathname)
      && url.searchParams.get('entry') === 'snulife';
    if (!isSnulifeSecretHouse && /^\/(?:mini-games|destiny-poker|secret-house_real|saju\/love-simulation)(?:\.html|\/index\.html)?\/?$/.test(url.pathname)) {
      return new Response(null, { status: 302, headers: { Location: new URL('/ggulggul/', url).toString(), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    if (/^\/tadagochi(?:\.html)?\/?$/.test(url.pathname)) {
      return Response.redirect(new URL('/ggulggul/#dpMasterCard', url), 301);
    }
    // /static/ 아래 두 번째 사본은 지웠다 — 원본 셸 하나로 모은다(질의는 그대로 넘긴다).
    if (/^\/static\/geomancy-oracle-v4(?:\.html)?\/?$/.test(url.pathname)) {
      url.pathname = '/geomancy-oracle-v4';
      return new Response(null, { status: 301, headers: { Location: url.toString(), 'Cache-Control': 'no-store' } });
    }
    const consolidatedPath = url.pathname.replace(/\/$/, '');
    const consolidatedTarget = Object.hasOwn(CONSOLIDATED_PAGE_REDIRECTS, consolidatedPath) ? CONSOLIDATED_PAGE_REDIRECTS[consolidatedPath] : null;
    if (consolidatedTarget) {
      const target = new URL(consolidatedTarget, url);
      url.pathname = target.pathname;
      target.searchParams.forEach((value, key) => url.searchParams.set(key, value));
      removePublicContentVersion(request, url);
      return new Response(null, { status: 301, headers: { Location: url.toString(), 'Cache-Control': 'no-store' } });
    }
    // 옛 "모든 운세" 팝업 링크만 둘러보기로 보낸다. 결제·로그인 복귀 키가 하나라도 붙으면 손대지 않는다.
    if (["GET", "HEAD"].includes(request.method) && /^\/ggulggul\/?$/.test(url.pathname)
        && url.searchParams.get("action") === "cdOpenAllFortunes"
        && [...url.searchParams.keys()].every(key => key === "action" || key === "q" || HOME_GUIDE_KEY.test(key))) {
      url.pathname = "/ggulggul/services/";
      url.searchParams.delete("action");
      removePublicContentVersion(request, url);
      return new Response(null, { status: 301, headers: { Location: url.toString(), "Cache-Control": "no-store" } });
    }
    const canonical = await canonicalRedirect(request, env, url, pathCollapsed);
    if (canonical) return canonical;
    const visitorLocale = visitorLocaleContext(request, url);
    // Resolve app inputs before serving HTML: waiting for React's useEffect
    // briefly paints the brand home before the app screen they belong to.
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const homeRedirect = brandHomeRedirect(request, url, visitorLocale);
      if (homeRedirect) return homeRedirect;
    }
    const localizedEntry = visitorLocale && localizedEntryPath(url.pathname, visitorLocale.locale);
    if (localizedEntry) {
      url.pathname = localizedEntry;
      return new Response(null, { status: 302, headers: visitorLocaleHeaders(new Headers({ Location: url.toString() }), visitorLocale) });
    }
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const apiResponse = await proxyApiRequest(request, env);
      return hardenResponse(request.url, apiResponse, { api: true });
    }

    if (DYNAMIC_FEED_PATHS.has(url.pathname)) {
      return serveDynamicFeed(request, env);
    }

    // Retired SoulCat test entry points now use native Code Destiny pages.
    if (/^\/yeongnyangi\/free-fortune(?:\/|$)/.test(url.pathname)) {
      // Campaign keys on the old link stay on the visit that lands on /today/.
      const today = new URL('/today/', url); today.search = url.search;
      return Response.redirect(today, 302);
    }
    // /yeongnyangi/1000-won-fortune/ is now the static 천원사주 hub page, so it is not redirected.

    const legacyLocaleRedirect = legacyLocaleTarget(url.pathname);
    if (legacyLocaleRedirect) {
      const target = new URL(legacyLocaleRedirect, url);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    const legacyFortuneTarget = fortuneLegacyTarget(url.pathname);
    if (legacyFortuneTarget) {
      // 쿼리스트링은 유지한다 — Cloudflare 의 _redirects 기본 동작과 같게 두어야
      // 이 경로만 utm 파라미터를 잃는 일이 없다.
      const target = new URL(legacyFortuneTarget, url);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    const famousAliasTarget = await famousSajuAliasTarget(url.pathname, env, url);
    if (famousAliasTarget) {
      const target = new URL(famousAliasTarget, url);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    if (request.method.toUpperCase() === 'GET') {
      const insightCard = await serveInsightCard(request, env, url);
      if (insightCard) return insightCard;
    }
    const guardianShareId = request.method.toUpperCase() === "GET" ? guardianShareIdFromUrl(url) : "";
    if (guardianShareId) {
      const shareCard = await serveGuardianShareCard(request, env, ctx, url, guardianShareId);
      if (shareCard) return shareCard;
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const assetLocation = assetResponse.headers.get("Location");
    if (["GET", "HEAD"].includes(request.method) && (assetResponse.status === 301 || assetResponse.status === 308) && assetLocation) {
      return new Response(null, { status: 301, headers: { Location: absoluteRedirectTarget(assetLocation, url, url.search), "Cache-Control": "no-store" } });
    }
    if (assetResponse.status === 404) {
      const expiredDateTarget = expiredFortuneDateTarget(url.pathname);
      if (expiredDateTarget) {
        const target = new URL(expiredDateTarget, url);
        target.search = url.search;
        return Response.redirect(target.toString(), 301);
      }
    }
    const response = hardenResponse(request.url, assetResponse);
    if (url.searchParams.has("action") && !response.headers.has("X-Robots-Tag") && /^text\/html\b/i.test(response.headers.get("Content-Type") || "")) {
      response.headers.set("X-Robots-Tag", ACTION_ROBOTS_TAG);
    }
    if (visitorLocale && response.ok && /^text\/html\b/i.test(response.headers.get("Content-Type") || "")) {
      visitorLocaleHeaders(response.headers, visitorLocale, privateCacheControl(response.headers.get("Cache-Control"), url.pathname));
    }
    return screenContent(request,env,response,url);
  },
};
