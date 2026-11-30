/**
 * GA4 계측 — 정적 셸과 Next 라우트가 함께 쓰는 단일 진입점.
 *
 * 측정 ID 정본은 아래 DEFAULT_MEASUREMENT_ID 상수 하나다. 셸과 Next 라우트가 이 파일을
 * 함께 로드하므로 여기만 고치면 두 표면이 같은 속성에 쏜다. 표면별로 값을 나눠 두면
 * 한쪽만 갱신됐을 때 조용히 갈라지므로 그렇게 하지 말 것.
 * GA4 측정 ID 는 공개 식별자라 페이지 소스에 노출되어도 무방하다(모든 GA4 사이트가 그렇다).
 *
 * 오버라이드가 필요하면(스테이징 속성 분리 등) window.__CD_GA_ID 를 이 스크립트보다 먼저
 * 설정한다 — 정적 셸은 <head> 인라인, Next 는 NEXT_PUBLIC_GA_MEASUREMENT_ID 경유.
 *
 * 🔴 ID 형식이 깨지면 스크립트를 아예 받지 않고 cdTrack 은 no-op 이 된다 —
 *    호출부가 존재 여부를 검사하지 않아도 되게 하기 위해서다.
 *
 * 🔴 CSP 선행 조건: _headers 의 script-src/script-src-elem 에 www.googletagmanager.com,
 *    connect-src 에 google-analytics 엔드포인트가 있어야 한다. 없으면 조용히 차단된다.
 */
(function () {
  "use strict";
  function privateEducationLocation() {
    return typeof location !== "undefined" && (/^\/neo-education(?:\/|$)/.test(location.pathname)
      || (/^\/records\/view\/?$/.test(location.pathname) && new URLSearchParams(location.search).get('source') === 'neo-education'));
  }
  if (privateEducationLocation() || (typeof location !== "undefined" && /^\/gift(?:\/|$)/.test(location.pathname))) return;

  var global = typeof window !== "undefined" ? window : null;
  if (!global) return;
  if (global.cdTrack) return; // 셸과 layout 양쪽에서 로드돼도 한 번만 설치한다

  function noop() {}

  // 🔴 측정 ID 정본은 이 상수 하나다. GA4 측정 ID 는 공개 식별자라 레포에 두는 것이 맞고
  // (naver-site-verification·AdSense pub ID 와 같은 취급), 표면별로 값이 갈리면 셸과 React
  // 라우트가 서로 다른 속성에 쏘게 되므로 여기서만 정의한다.
  var DEFAULT_MEASUREMENT_ID = "G-FMHV4ZHY3G";

  var measurementId = "";
  try {
    // window.__CD_GA_ID 는 오버라이드 훅이다(스테이징 속성 분리 등). 비어 있으면 정본을 쓴다.
    measurementId = String(global.__CD_GA_ID || "").trim() || DEFAULT_MEASUREMENT_ID;
  } catch (_idReadError) {
    measurementId = DEFAULT_MEASUREMENT_ID;
  }

  // 형식이 깨진 오버라이드가 배포되는 사고를 막는다 — 실제 ID 는 항상 "G-" 로 시작한다.
  // Preview/staging/localhost must never fall back to the production property.
  // A separately configured, distinct test property is still supported.
  var productionOrigin = global.location.origin === "https://code-destiny.com";
  var blockedProductionProperty = !productionOrigin && measurementId.toUpperCase() === DEFAULT_MEASUREMENT_ID;
  if (!/^G-[A-Z0-9]+$/i.test(measurementId) || blockedProductionProperty) {
    global.cdTrack = noop;
    global.cdSyncConsent = noop;
    global.cdTrackConfirmedPurchase = function () { return false; };
    if (global.cdAnalyticsReady) global.cdAnalyticsReady();
    return;
  }

  global.dataLayer = global.dataLayer || [];
  function gtag() {
    global.dataLayer.push(arguments);
  }
  global.gtag = global.gtag || gtag;

  /**
   * 동의 상태. 값은 "accepted" | "essential" 두 가지뿐이고 카테고리 분리가 없다.
   * 정적 셸에는 CodeDestinyCookiePolicy(index.html <head>)가 먼저 파싱돼 있으므로 그것을 쓰고,
   * React 라우트에는 그 객체가 없으니 같은 쿠키를 직접 읽는다.
   */
  function readConsent() {
    try {
      var policy = global.CodeDestinyCookiePolicy;
      if (policy && typeof policy.getConsent === "function") {
        return String(policy.getConsent() || "").trim();
      }
    } catch (_policyError) { /* noop */ }
    try {
      var match = String(document.cookie || "").match(/(?:^|;\s*)cd_cookie_consent=([^;]*)/);
      return match ? decodeURIComponent(match[1]).trim() : "";
    } catch (_cookieError) {
      return "";
    }
  }

  function analyticsStorageState() {
    return readConsent() === "accepted" ? "granted" : "denied";
  }

  // EEA 30개국 + 영국 + 스위스. 배너를 누르지 않은 방문의 GA 기본값이 denied 인 지역이다.
  var CONSENT_REQUIRED_REGIONS = [
    "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT",
    "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO",
    "GB", "CH"
  ];
  // GA 태그의 analytics_storage. 명시 선택이 있으면 그것, 없으면 "" (지역별 기본값에 맡긴다).
  function explicitGaConsent() {
    var consent = readConsent();
    if (consent === "accepted") return "granted";
    if (consent === "essential") return "denied";
    return "";
  }
  function gtagConsentDefault() {
    var explicit = explicitGaConsent();
    if (explicit) {
      gtag("consent", "default", { analytics_storage: explicit });
      return;
    }
    gtag("consent", "default", { analytics_storage: "denied", region: CONSENT_REQUIRED_REGIONS.slice() });
    gtag("consent", "default", { analytics_storage: "granted" });
  }

  /*
   * 🔴 gtag.js 는 첫 페인트 뒤로 미룬다. 바로 주입하면 첫 페인트 전에 171KB 가 끝나
   * Lighthouse 시뮬 LCP 의 선행 조건이 된다(/saju/ 차단 실측 −2.0초,
   * docs/handoff/global-css-render-blocking-2026-09-17.md 2-4). 아래 consent·config·이벤트는
   * dataLayer 에 먼저 쌓였다가 태그가 뜨면 그대로 전송된다.
   *
   * 2026-09-17 에는 window load 뒤 idle 만 기다렸다. 느린 모바일에서는 load 가 수십 초 뒤라
   * (운영 실측 load 55초) 그 전에 떠나는 방문의 page_view 가 통째로 빠졌다. 그래서 2026-11-13 부터
   * 셋 중 가장 이른 시점에 한 번만 주입한다: load+idle, 스크립트 실행 후 TAG_FALLBACK_MS,
   * 탭이 숨겨질 때. 수치 근거는 docs/handoff/organic-recovery-2026-11-13.md 결과 기록.
   */
  var TAG_FALLBACK_MS = 3000;
  var tagInjected = false;
  function injectTag() {
    if (privateEducationLocation()) return;
    if (tagInjected) return;
    tagInjected = true;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    (document.head || document.documentElement).appendChild(script);
  }
  function injectWhenIdle() {
    if (typeof global.requestIdleCallback === "function") {
      global.requestIdleCallback(injectTag, { timeout: 2000 });
    } else {
      global.setTimeout(injectTag, 1);
    }
  }
  if (document.readyState === "complete") {
    injectWhenIdle();
  } else {
    global.addEventListener("load", injectWhenIdle, { once: true });
    global.setTimeout(injectTag, TAG_FALLBACK_MS);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") injectTag();
    });
  }

  // 🔴 동의 기본값은 config 보다 먼저 dataLayer 에 들어가야 한다. 순서가 뒤집히면 거부 상태에서도
  // 첫 요청에 쿠키가 써진다.
  //
  // 지역별 기본값(사용자 결정 2026-11-13): 배너를 누르지 않은 방문은 EEA·영국·스위스만 denied,
  // 그 밖(한국 등)은 granted 다. region 이 붙은 default 가 해당 국가에서 우선한다. 예전처럼 모두
  // denied 면 쿠키 없는 핑만 남아 보고서에서 대부분 사라졌다(네이버 클릭 3,308 대비 GA 815 세션).
  // '필수만'을 고르면 지역과 무관하게 denied, '동의'는 granted 다.
  // 이 기본값은 GA 태그에만 적용한다. 자체 저장(캠페인 귀속·서버 동의·네이버 구매)은 여전히
  // 명시 동의(analyticsStorageState)에서만 켠다.
  //
  // ad_* 는 일부러 선언하지 않는다. 같은 Google 태그를 쓰는 AdSense 의 현재 동작까지 바뀌는데
  // 그건 이 변경의 범위가 아니다(선언하지 않으면 종전과 같다).
  /*
   * GA4 주소는 경로와 공개 캠페인 코드만 포함한다. 자유 입력 UTM·토큰·결과 쿼리는 제외한다.
   * 알려진 캠페인의 귀속은 유지하며 새 캠페인은 공개 코드 허용 목록에 등록한다.
   */
  function pageLocation() {
    // Paid campaign URLs carry public codes only, including the initial GA config.
    var paidQuery = new URLSearchParams(global.location.search || '');
    if (/^(paid_20261028_(naver|brand)|ggulggul_2027_test)$/.test(paidQuery.get('utm_campaign') || '')) {
      var publicQuery = new URLSearchParams();
      var publicFields = {
        utm_source:/^naver$/,utm_medium:/^cpc$/,utm_campaign:/^(paid_20261028_(naver|brand)|ggulggul_2027_test)$/,
        utm_content:/^([A-E]_ko|yearly_[abc])$/,utm_term:/^K(0[1-9]|10)$/
      };
      Object.keys(publicFields).forEach(function (key) {
        var value = paidQuery.get(key) || '';
        if (publicFields[key].test(value)) publicQuery.set(key,value);
      });
      return global.location.origin + global.location.pathname + '?' + publicQuery.toString();
    }
    // Public campaign vocabulary only; free-form UTM can contain personal data.
    var publicQuery = new URLSearchParams();
    var publicFields = {
      utm_source:/^(naver|google|naver_blog|youtube|tiktok|x|threads|kakao|email|copy|native|image|share|facebook|instagram|line|twitter)$/,
      utm_medium:/^(cpc|social|organic_social|channel|email|newsletter|share|organic|referral)$/,
      utm_campaign:/^(s1_launch|public_share|yeongnyangi_result|yeongnyangi_daily|insight_ggulggul|insight_yeongnyangi|yeoni-weekly|neo-depth|yeongnyangi-ask|autumn-pause|welcome|crm-[a-z0-9][a-z0-9-]{2,79}|email-weekly-[0-9]{4}-[0-9]{2}-[0-9]{2}|threads_[0-9]{8}_(saju|ziwei|vedic|numerology)|threads_queue_t[0-9]{2}_v1|growth_20261012|growth_20261021)$/,
      utm_content:/^((W[0-9]{2}-)?[A-Z][A-Z0-9-]{1,10}_(ko|en|ja)|(yeoni-weekly|neo-depth|yeongnyangi-ask|autumn-pause|welcome)(-wideimage-v1)?)$/
    };
    Object.keys(publicFields).forEach(function (key) {
      var value = paidQuery.get(key) || '';
      if (publicFields[key].test(value)) publicQuery.set(key,value);
    });
    var campaign = publicQuery.toString();
    return global.location.origin + global.location.pathname + (campaign ? '?' + campaign : '');
  }

  gtagConsentDefault();
  gtag("js", new Date());
  // Only observed identity/payment return hosts are excluded, never search or social hosts.
  // Set before config so the initial page view and later events share the same policy.
  try {
    var returnHost = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : "";
    if (/^(accounts\.google\.com|nid\.naver\.com|kauth\.kakao\.com|accounts\.kakao\.com|ksmobile\.inicis\.com|stgmobile\.inicis\.com|fcmobile\.inicis\.com|online-payment\.kakaopay\.com)$/.test(returnHost)) {
      gtag("set", "ignore_referrer", true);
    }
  } catch (_returnReferrerError) { /* Invalid referrers must not interrupt tracking. */ }
  var initialAiSource = aiSourceLabel();
  gtag("config", measurementId, Object.assign({page_location: pageLocation()}, initialAiSource ? {ai_source: initialAiSource} : {}, paidCampaignParams(growthAttribution())));

  /**
   * 이벤트 전송. 실패해도 절대 던지지 않는다 — 계측이 기능을 깨뜨려선 안 된다.
   * @param {string} eventName
   * @param {Object} [params]
   */
  // CRM attribution is allowlisted, same-session and analytics-consent gated.
  // A site visit is not a Kakao read/click receipt. Do not emit message_sent here.
  function crmCampaign() {
    try {
      if (analyticsStorageState() !== 'granted') { global.sessionStorage.removeItem('cd:crm:campaign'); return ''; }
      var query = new URLSearchParams(global.location.search);
      var id = query.get('utm_source') === 'kakao' && query.get('utm_medium') === 'channel' ? query.get('utm_campaign') : '';
      var allowed = /^(yeoni-weekly|neo-depth|yeongnyangi-ask|autumn-pause|welcome|crm-[a-z0-9][a-z0-9-]{2,79})$/;
      if (allowed.test(id || '')) global.sessionStorage.setItem('cd:crm:campaign', id);
      var saved = global.sessionStorage.getItem('cd:crm:campaign') || '';
      return allowed.test(saved) ? saved : '';
    } catch (_crmError) { return ''; }
  }
  // Attribution is a small campaign enum, never the card id, text or revoke key.
  function insightCampaign() {
    try {
      var query = new URLSearchParams(global.location.search);
      var current = query.get('utm_medium') === 'share' ? query.get('utm_campaign') : '';
      var allowed = /^(insight_ggulggul|insight_yeongnyangi)$/;
      if (analyticsStorageState() !== 'granted') {
        global.sessionStorage.removeItem('cd:insight:campaign');
        return allowed.test(current || '') ? current : '';
      }
      if (allowed.test(current || '')) global.sessionStorage.setItem('cd:insight:campaign', JSON.stringify({value:current,until:Date.now()+1800000}));
      var saved = JSON.parse(global.sessionStorage.getItem('cd:insight:campaign') || 'null');
      return saved && saved.until > Date.now() && allowed.test(saved.value) ? saved.value : '';
    } catch (_) { return ''; }
  }
  // AI attribution is a small label from exact hosts or ChatGPT's exact UTM, never the referrer text.
  // Direct, same-host, lookalike and search traffic stays unclassified.
  function aiSourceLabel() {
    try {
      var hosts = {'chatgpt.com':'chatgpt','chat.openai.com':'chatgpt','perplexity.ai':'perplexity','www.perplexity.ai':'perplexity','gemini.google.com':'gemini','copilot.microsoft.com':'copilot','copilot.com':'copilot','claude.ai':'claude'};
      var allowed = /^(chatgpt|perplexity|gemini|copilot|claude)$/;
      var referrerHost = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
      var current = Object.prototype.hasOwnProperty.call(hosts, referrerHost) ? hosts[referrerHost] : '';
      if (!referrerHost && new URLSearchParams(global.location.search).get('utm_source') === 'chatgpt.com') current = 'chatgpt';
      if (analyticsStorageState() !== 'granted') {
        global.sessionStorage.removeItem('cd:ai:source');
        return current;
      }
      if (current) global.sessionStorage.setItem('cd:ai:source', JSON.stringify({value:current,until:Date.now()+1800000}));
      else if (referrerHost && referrerHost !== global.location.hostname) global.sessionStorage.removeItem('cd:ai:source');
      var saved = JSON.parse(global.sessionStorage.getItem('cd:ai:source') || 'null');
      return saved && saved.until > Date.now() && allowed.test(saved.value) ? saved.value : '';
    } catch (_) { return ''; }
  }
  // Public campaign codes only; no post text, user identifiers or result IDs.
  function paidCampaignCookie(value, until) {
    try {
      var age = value ? Math.max(0, Math.min(1800, Math.floor((until - Date.now()) / 1000))) : 0;
      document.cookie = 'cd_paid_campaign=' + (value ? encodeURIComponent(JSON.stringify(value)) : '') + '; path=/; max-age=' + age + '; SameSite=Lax; Secure';
    } catch (_) { /* Campaign labels cannot block navigation or payments. */ }
  }
  // Entry source for orders: one of eight fixed codes, consent-gated, 30 minutes.
  // Never stores UTM text, the referrer or a click ID. Direct and unknown entries stay unlabelled,
  // and an unclassified page (login or PG return, internal navigation) keeps the earlier label.
  function entrySourceLabel() {
    try {
      var key = 'cd:entry:source';
      if (analyticsStorageState() !== 'granted') { global.sessionStorage.removeItem(key); return null; }
      var hosts = {'search.naver.com':'organic_naver','m.search.naver.com':'organic_naver',
        'www.google.com':'organic_google','google.com':'organic_google','www.google.co.kr':'organic_google',
        'search.daum.net':'organic_daum','m.search.daum.net':'organic_daum','www.bing.com':'organic_bing','cn.bing.com':'organic_bing',
        'chatgpt.com':'ai','chat.openai.com':'ai','perplexity.ai':'ai','www.perplexity.ai':'ai','gemini.google.com':'ai','copilot.microsoft.com':'ai','copilot.com':'ai','claude.ai':'ai'};
      var query = new URLSearchParams(global.location.search);
      var medium = query.get('utm_medium') || '';
      var host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
      var current = medium === 'cpc' || query.has('gclid') || query.has('gbraid') || query.has('wbraid') || query.has('NaPm') ? 'paid_search'
        : /^(email|newsletter)$/.test(medium) ? 'email'
        : /^(social|organic_social|share|channel)$/.test(medium) ? 'social'
        : Object.prototype.hasOwnProperty.call(hosts, host) ? hosts[host] : '';
      if (current) global.sessionStorage.setItem(key, JSON.stringify({value:current,until:Date.now()+1800000}));
      var saved = JSON.parse(global.sessionStorage.getItem(key) || 'null');
      return saved && saved.until > Date.now() && /^(organic_naver|organic_google|organic_daum|organic_bing|paid_search|social|email|ai)$/.test(saved.value) ? saved : null;
    } catch (_) { return null; }
  }
  function growthAttribution() {
    try {
      var key = 'cd:growth:campaign';
      var returnKey = key + ':paid-return';
      if (analyticsStorageState() !== 'granted') { global.sessionStorage.removeItem(key); global.sessionStorage.removeItem('cd:entry:source'); global.localStorage.removeItem(returnKey); paidCampaignCookie(null); return null; }
      var allowed = /^(threads_[0-9]{8}_(saju|ziwei|vedic|numerology)|threads_queue_t[0-9]{2}_v1)$/;
      // growth-20261012-v2: 4주 캠페인(블로그·YouTube·TikTok·X). 원고 ID(B01_ko)는 공개 코드라 함께 둔다.
      var allowedV2 = /^growth_(20261012_(naver_blog|youtube|tiktok|x)|20261021_(naver_blog|youtube))$/;
      var contentV2 = /^(W[0-9]{2}-)?[A-Z][A-Z0-9-]{1,10}_(ko|en|ja)$/;
      var paidCampaigns = /^(paid_20261028_naver|paid_20261028_brand|ggulggul_2027_test)$/;
      var paidContent = /^([A-E]_ko|yearly_[abc])$/;
      var paidKeyword = /^K(0[1-9]|10)$/;
      var query = new URLSearchParams(global.location.search);
      var campaign = query.get('utm_source') === 'threads' && /^(social|organic_social)$/.test(query.get('utm_medium') || '') ? query.get('utm_campaign') : '';
      var campaignV2 = /^(growth_20261012|growth_20261021)$/.test(query.get('utm_campaign') || '') && query.get('utm_medium') === 'social' ? query.get('utm_campaign') + '_' + (query.get('utm_source') || '') : '';
      // A later explicitly tagged source wins; never carry an old paid label into it.
      if (query.has('utm_source') && !(paidCampaigns.test(query.get('utm_campaign') || '') && query.get('utm_source') === 'naver' && query.get('utm_medium') === 'cpc')) {
        global.localStorage.removeItem(returnKey);
        paidCampaignCookie(null);
        var prior = JSON.parse(global.sessionStorage.getItem(key) || 'null');
        if (prior && paidCampaigns.test(prior.campaignId)) global.sessionStorage.removeItem(key);
      }
      if (paidCampaigns.test(query.get('utm_campaign') || '') && query.get('utm_source') === 'naver' && query.get('utm_medium') === 'cpc') {
        global.sessionStorage.setItem(key, JSON.stringify({campaignId:query.get('utm_campaign'),content:paidContent.test(query.get('utm_content') || '') ? query.get('utm_content') : '',keyword:paidKeyword.test(query.get('utm_term') || '') ? query.get('utm_term') : '',until:Date.now()+1800000}));
      }
      else if (allowed.test(campaign || '')) global.sessionStorage.setItem(key, JSON.stringify({campaignId:campaign,until:Date.now()+1800000}));
      else if (allowedV2.test(campaignV2)) {
        var content = query.get('utm_content') || '';
        global.sessionStorage.setItem(key, JSON.stringify({campaignId:campaignV2,content:contentV2.test(content) ? content : '',until:Date.now()+1800000}));
      }
      var saved = JSON.parse(global.sessionStorage.getItem(key) || 'null');
      // Consent-gated public campaign codes only. A new login/PG return tab may
      // have no session storage; never replace an existing tab's attribution.
      if (!saved) {
        var returned = JSON.parse(global.localStorage.getItem(returnKey) || 'null');
        if (returned && paidCampaigns.test(returned.campaignId) && Number.isFinite(returned.until) && returned.until > Date.now() && returned.until <= Date.now() + 1800000) saved = returned;
      }
      var v2 = saved && allowedV2.test(saved.campaignId);
      var paid = saved && paidCampaigns.test(saved.campaignId);
      if (paid && saved.until > Date.now()) {
        global.localStorage.setItem(returnKey, JSON.stringify({campaignId:saved.campaignId,until:saved.until,
          content:paidContent.test(saved.content || '') ? saved.content : '',keyword:paidKeyword.test(saved.keyword || '') ? saved.keyword : ''}));
      }
      if (!saved || saved.until <= Date.now() || !(paid || v2 || allowed.test(saved.campaignId))) {
        global.sessionStorage.removeItem(key);
        // No campaign: the order cookie carries the fixed entry code instead. The return value stays null,
        // so growth_campaign events and cdReadGrowthAttribution() are unchanged.
        var entry = entrySourceLabel();
        paidCampaignCookie(entry ? {campaignId:entry.value,consent:true,version:'entry-20261114-v1',device:global.innerWidth < 768 ? 'mobile' : 'desktop'} : null, entry ? entry.until : 0);
        return null;
      }
      var device = global.innerWidth < 768 ? 'mobile' : 'desktop';
      if (paid) {
        var label = Object.assign({campaignId:saved.campaignId,consent:true,version:'paid-20261028-v1',device:device},paidContent.test(saved.content || '') ? {content:saved.content} : {},paidKeyword.test(saved.keyword || '') ? {keyword:saved.keyword} : {});
        paidCampaignCookie(label, saved.until);
        return label;
      }
      paidCampaignCookie(null);
      if (v2) return contentV2.test(saved.content || '') ? {campaignId:saved.campaignId,consent:true,version:'growth-20261012-v2',device:device,content:saved.content} : {campaignId:saved.campaignId,consent:true,version:'growth-20261012-v2',device:device};
      return {campaignId:saved.campaignId,consent:true,version:'growth-20260929-v1',device:device};
    } catch (_) { return null; }
  }
  global.cdReadGrowthAttribution = growthAttribution;
  function paidCampaignParams(attribution) {
    if (!attribution || attribution.version !== 'paid-20261028-v1') return {};
    return Object.assign({campaign_source:'naver',campaign_medium:'cpc',campaign_name:attribution.campaignId},
      attribution.content ? {campaign_content:attribution.content} : {},
      attribution.keyword ? {campaign_term:attribution.keyword} : {});
  }
  global.cdTrack = function cdTrack(eventName, params) {
    if (privateEducationLocation()) return false;
    if (!eventName) return false;
    try {
      // Existing AuthShell emits signup only after successful registration.
      // Normalize once; do not also emit the historical name or copy auth data.
      if (eventName === 'signup') eventName = 'sign_up';
      var safeParams = Object.assign({}, params || {});
      if (eventName === 'sign_up') {
        if (['password','social'].indexOf(safeParams.method) < 0) return false;
        safeParams = {method:safeParams.method};
      }
      var crmId = crmCampaign();
      if (crmId) safeParams.crm_campaign = crmId;
      var insight = insightCampaign();
      if (insight) safeParams.share_campaign = insight;
      var aiSource = aiSourceLabel();
      if (aiSource) safeParams.ai_source = aiSource;
      var growth = growthAttribution();
      if (growth) { safeParams.growth_campaign = growth.campaignId; safeParams.growth_version = growth.version; }
      if (growth && growth.version === 'paid-20261028-v1') {
        Object.assign(safeParams, paidCampaignParams(growth));
        if (growth.content) safeParams.campaign_creative = growth.content;
        if (growth.keyword) safeParams.campaign_keyword = growth.keyword;
      }
      if (eventName === 'page_view') safeParams.page_location = pageLocation();
      global.gtag("event", String(eventName), safeParams);
      // Existing web checkout funnel fires once immediately before opening PG.
      // Do not derive KRW from legacy credit units or count a modal view as checkout.
      if (eventName === 'checkout_pg_opened') global.cdTrack('begin_checkout', {
        currency:'KRW',items:/^[a-zA-Z0-9_-]{1,100}$/.test(safeParams.feature_key || '') ? [{item_id:safeParams.feature_key,quantity:1}] : []
      });
      return true;
    } catch (_sendError) {
      /* Failed queue insertion must not consume the purchase dedupe key. */
      return false;
    }
  };

  // No query/text/name field: only catalogue IDs and resolved intent enums.
  global.cdTrackDiscovery = function (eventName, input) {
    if (['view_item','select_item','view_search_results','search_result_select'].indexOf(eventName) < 0) return false;
    input = input || {};
    var list = ['home','discovery','search','related','landing'].indexOf(input.itemListId) >= 0 ? input.itemListId : 'discovery';
    var intent = ['all','love','money','career','relationship','yearly','method','consultation','unknown'].indexOf(input.intentId) >= 0 ? input.intentId : 'unknown';
    var params = {item_list_id:list,intent_id:intent,metric_version:1};
    if (eventName === 'view_search_results') {
      if (!Number.isSafeInteger(input.resultCount) || input.resultCount < 0) return false;
      // GA search_term contains a public category code, never the entered text.
      params.search_term = intent;
      params.result_count = Math.min(input.resultCount,10000);
    } else {
      if (!/^[a-z][a-z0-9_-]{0,99}$/.test(input.itemId || '')) return false;
      params.items = [{item_id:input.itemId,item_list_id:list}];
      if (typeof input.value === 'number' && Number.isFinite(input.value) && input.value >= 0) {
        params.currency = 'KRW';
        params.value = input.value;
        params.items[0].price = input.value;
      }
    }
    return global.cdTrack(eventName,params);
  };

  function portalPayload(link) {
    var destination = "";
    try {
      destination = new URL(link.getAttribute("href") || "", global.location.href).pathname;
    } catch (_) {
      destination = "";
    }
    return {
      from_service: "ggulggul",
      to_service: "yeongnyangi",
      placement: String(link.getAttribute("data-cd-portal-placement") || "home"),
      destination: destination || "/yeongnyangi/",
      metric_version: 1
    };
  }
  function trackPortalImpressions() {
    try {
      var links = Array.prototype.slice.call(document.querySelectorAll("[data-cd-portal-link]"));
      if (!links.length) return;
      var seen = new WeakSet();
      var fire = function (link) {
        if (!link || seen.has(link)) return;
        seen.add(link);
        global.cdTrack("yeongnyangi_portal_impression", portalPayload(link));
      };
      if (typeof global.IntersectionObserver === "function") {
        var observer = new global.IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
              fire(entry.target);
              observer.unobserve(entry.target);
            }
          });
        }, { threshold: [0.45] });
        links.forEach(function (link) { observer.observe(link); });
        return;
      }
      links.forEach(function (link) {
        var rect = link.getBoundingClientRect ? link.getBoundingClientRect() : null;
        if (!rect || (rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= (global.innerHeight || 0))) fire(link);
      });
    } catch (_portalImpressionError) {
      /* 계측 실패는 무시한다 */
    }
  }
  function finishPortalArrival() {
    try {
      if (!/^\/yeongnyangi(?:\/|$)/.test(global.location.pathname)) return;
      var raw = global.sessionStorage.getItem("cd:yeongnyangi:portal-entry");
      if (!raw) return;
      global.sessionStorage.removeItem("cd:yeongnyangi:portal-entry");
      var data = JSON.parse(raw);
      if (!data || data.from !== "ggulggul" || Date.now() - Number(data.at || 0) > 120000) return;
      global.cdTrack("yeongnyangi_portal_arrival", {
        from_service: "ggulggul",
        to_service: "yeongnyangi",
        placement: /^[a-z0-9_]{1,60}$/.test(data.placement || "") ? data.placement : "home",
        destination: global.location.pathname,
        metric_version: 1
      });
      var overlay = document.createElement("div");
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.cssText = "position:fixed;inset:0;z-index:2147482600;pointer-events:none;background:radial-gradient(circle at 50% 48%,rgba(255,248,208,.92),rgba(159,129,255,.38) 30%,rgba(9,5,20,0) 72%);animation:cdYnPortalArrive .46s cubic-bezier(.16,1,.3,1) forwards";
      var style = document.createElement("style");
      style.textContent = "@keyframes cdYnPortalArrive{0%{opacity:1;filter:blur(0);transform:scale(1)}100%{opacity:0;filter:blur(10px);transform:scale(1.06)}}@media(prefers-reduced-motion:reduce){@keyframes cdYnPortalArrive{0%{opacity:.35}100%{opacity:0}}}";
      document.head.appendChild(style);
      document.body.appendChild(overlay);
      global.setTimeout(function () { overlay.remove(); style.remove(); }, 620);
    } catch (_portalArrivalError) {
      /* 계측 실패는 무시한다 */
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      trackPortalImpressions();
      finishPortalArrival();
    }, { once: true });
  } else {
    trackPortalImpressions();
    finishPortalArrival();
  }

  // Count an explicit paid URL arrival, not every later page that inherits it.
  var landingAttribution = growthAttribution();
  var landingQuery = new URLSearchParams(global.location.search || '');
  if (landingAttribution && landingAttribution.version === 'paid-20261028-v1'
      && landingQuery.get('utm_source') === 'naver' && landingQuery.get('utm_medium') === 'cpc'
      && landingQuery.get('utm_campaign') === landingAttribution.campaignId) {
    var landingPath = /^\/(?:new-year-ai-consultation|love-secret-ai|life-book-ai|yeongnyangi|ggulggul|saju)\/$/.test(global.location.pathname) ? global.location.pathname : '/';
    global.cdTrack('ad_landing_view',{landing_path:landingPath,metric_version:1});
  }
  if (crmCampaign()) global.cdTrack('crm_landing_visit', { landing_path: global.location.pathname });
  var purchaseEvents = Object.create(null);
  function persistObservedPurchases() {
    if (readConsent() !== 'accepted') return;
    // Consent may arrive after purchase. Remember only events already observed
    // in this document; never replay them or persist identifiers before consent.
    Object.keys(purchaseEvents).forEach(function (key) {
      if (key.indexOf('cd:purchase:') !== 0) return;
      try { global.localStorage.setItem(key, '1'); } catch (_) {}
    });
  }
  global.cdTrackConsultationCompleted = function (record) {
    if (!record || record.status !== 'completed' || !/^[a-zA-Z0-9_-]{1,160}$/.test(record.id || '') ||
        !/^[a-zA-Z0-9_-]{1,100}$/.test(record.featureKey || '')) return;
    try {
      var key = 'cd:consultation:' + record.featureKey + ':' + record.id;
      var persisted = readConsent() === 'accepted';
      if (purchaseEvents[key] || (persisted && global.localStorage.getItem(key))) return;
      global.cdTrack('consultation_completed', {item_id:record.featureKey,observation:'browser_server_response',metric_version:3});
      purchaseEvents[key] = true;
      if (persisted) global.localStorage.setItem(key,'1');
    } catch (_) {}
  };
  // Only a server-provided full-refund receipt, never a cancel button or credit restoration.
  global.cdTrackConfirmedRefund = function (order) {
    var receipt = order && order.analyticsRefund;
    if (!receipt || receipt.kind !== 'full_cash_refund' || !/^[a-zA-Z0-9_-]{1,160}$/.test(receipt.transactionId || '') ||
        !Number.isFinite(receipt.amountKRW) || receipt.amountKRW <= 0) return;
    try {
      var key = 'cd:refund:' + receipt.transactionId;
      var persisted = readConsent() === 'accepted';
      if (purchaseEvents[key] || (persisted && global.localStorage.getItem(key))) return;
      // A history read is not the time of refund. Keep this diagnostic separate
      // from GA4 refund until server delivery and cross-device dedupe are wired.
      global.cdTrack('refund_observed',{transaction_id:receipt.transactionId,value:receipt.amountKRW,currency:'KRW',observation:'browser_server_response'});
      purchaseEvents[key] = true;
      if (persisted) global.localStorage.setItem(key,'1');
    } catch (_) {}
  };
  // Browser-observed server state; no profile, question, result text or request ID is sent.
  global.cdTrackFortuneDelivery = function (record) {
    if (!record || record.paid !== true || record.state !== 'COMPLETED' || !/^[a-f0-9]{64}$/.test(record.id || '')) return;
    var item = String(record.product && record.product.cdFeatureKey || 'yeongnyangi-' + String(record.productId || 'fortune').replace(/_/g, '-'));
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(item)) return;
    ['fortune_completed', 'fortune_first_open', 'consultation_completed'].forEach(function (eventName) {
      var key = 'cd:delivery:' + eventName + ':' + record.id;
      var persisted = readConsent() === 'accepted';
      var seen = purchaseEvents[key];
      if (persisted) { try { seen = seen || global.localStorage.getItem(key); } catch (_) {} }
      if (seen) return;
      global.cdTrack(eventName, {item_id:item,observation:'browser_server_response',metric_version:2});
      purchaseEvents[key] = true;
      if (persisted) { try { global.localStorage.setItem(key, '1'); } catch (_) {} }
    });
  };
  // A browser render is not proof of server persistence or an account-wide first read.
  global.cdTrackFortuneView = function (record, source) {
    if (!record || record.paid !== true || record.state === 'REFUNDED' ||
        !/^[a-f0-9]{64}$/.test(record.id || '') || !Array.isArray(record.chapters) || !record.chapters.length) return;
    var item = String(record.product && record.product.cdFeatureKey || 'yeongnyangi-' + String(record.productId || '').replace(/_/g, '-'));
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(item)) return;
    var complete = record.state === 'COMPLETED';
    var key = 'view:' + record.id + ':' + complete;
    if (purchaseEvents[key]) return;
    purchaseEvents[key] = true;
    global.cdTrack('fortune_result_view', {
      item_id:item, result_state:complete ? 'complete' : 'partial',
      entry_source:source === 'library' ? 'library' : 'direct',
      observation:'browser_render',metric_version:2
    });
  };
  // Naver's SDK reads full location/referrer. Keep it in a same-origin, no-referrer
  // measurement frame whose URL excludes checkout tokens, hashes and private queries.
  var naverFrame = null, naverReady = false;
  var naverPending = Object.create(null), naverSent = Object.create(null), naverInFlight = Object.create(null);
  function naverLocation() {
    // Section paths only: never expose private dynamic routes or result IDs.
    var section = /^\/(new-year-ai-consultation|points|checkout|ggulggul|yeongnyangi|saju|ziwei|vedic|tarot|records)(?:\/|$)/.exec(global.location.pathname);
    var path = section ? '/' + section[1] + '/' : '/';
    var parts = String(global.location.search || '').replace(/^\?/, '').split('&').filter(function (pair) {
      return /^NaPm=[a-zA-Z0-9%|=._~-]{1,2048}$/.test(pair) ||
        /^utm_source=naver$|^utm_medium=cpc$|^utm_campaign=(paid_20261028_(naver|brand)|ggulggul_2027_test)$|^utm_content=([A-E]_ko|yearly_[abc])$|^utm_term=K(0[1-9]|10)$/.test(pair);
    });
    return global.location.origin + path + (parts.length ? '?' + parts.join('&') : '');
  }
  function flushNaverPurchases() {
    if (!naverReady || !naverFrame || readConsent() !== 'accepted') return;
    Object.keys(naverPending).forEach(function (id) {
      if (naverInFlight[id] || naverSent[id]) return;
      naverInFlight[id] = true;
      naverFrame.contentWindow.postMessage({kind:'cd:naver:purchase',receipt:naverPending[id]},global.location.origin);
    });
  }
  function clearNaverStorage() {
    try {
      ['NA_SA','NA_SAC','NA_SAS','NA_MI','NA_CO','NVADID','NA_DA','_fwb','NA_TRIDTP','NA_NACC','NAC','NACT'].forEach(function (name) {
        document.cookie = name + '=; max-age=0; path=/; SameSite=Lax; Secure';
        document.cookie = name + '=; max-age=0; path=/; domain=code-destiny.com; SameSite=Lax; Secure';
      });
      Object.keys(global.localStorage).filter(function (key) { return key.indexOf('cd:naver:purchase:') === 0 || key === 'NAC' || key === 'NACT'; }).forEach(function (key) { global.localStorage.removeItem(key); });
    } catch (_) { /* Storage policy cannot block checkout. */ }
  }
  function syncNaverConsent() {
    if (!productionOrigin) return;
    if (readConsent() !== 'accepted') {
      clearNaverStorage();
      if (naverFrame) naverFrame.remove();
      naverFrame = null; naverReady = false;
      naverPending = Object.create(null); naverInFlight = Object.create(null);
      return;
    }
    if (naverFrame) return;
    naverFrame = document.createElement('iframe');
    naverFrame.id = 'cd-naver-conversion'; naverFrame.hidden = true;
    naverFrame.title = '전환 측정'; naverFrame.setAttribute('aria-hidden','true');
    naverFrame.setAttribute('referrerpolicy','no-referrer');
    naverFrame.src = '/analytics/naver-conversion.html';
    naverFrame.onload = function () {
      if (naverFrame && readConsent() === 'accepted') naverFrame.contentWindow.postMessage({kind:'cd:naver:init',url:naverLocation()},global.location.origin);
    };
    (document.body || document.documentElement).appendChild(naverFrame);
  }
  function queueNaverPurchase(id, value, item) {
    if (readConsent() !== 'accepted' || !productionOrigin || naverSent[id]) return;
    try { if (global.localStorage.getItem('cd:naver:purchase:' + id)) return; } catch (_) {}
    if (Object.keys(naverPending).length >= 32 && !naverPending[id]) return;
    naverPending[id] = {id:id,value:value,item:item};
    syncNaverConsent(); flushNaverPurchases();
  }
  global.addEventListener('message',function (event) {
    if (!naverFrame || event.origin !== global.location.origin || event.source !== naverFrame.contentWindow || readConsent() !== 'accepted') return;
    var data = event.data || {};
    if (data.kind === 'cd:naver:ready') { naverReady = true; flushNaverPurchases(); }
    if (data.kind === 'cd:naver:ack' && naverPending[data.id] && naverInFlight[data.id]) {
      delete naverInFlight[data.id];
      if (data.sent === true) {
        naverSent[data.id] = true; delete naverPending[data.id];
        try { global.localStorage.setItem('cd:naver:purchase:' + data.id,'1'); } catch (_) {}
      }
    }
  });
  syncNaverConsent();

  // Call only with a successful server confirmation, never the PG popup callback.
  global.cdTrackConfirmedPurchase = function (payload) {
    try {
      var payment = payload && (payload.payment || payload.order);
      if (payload.ok === false || !payment || !/^(paid|success|fulfilled)$/i.test(String(payment.status || ''))) return false;
      // Unknown older receipts remain reconcilable in the PG audit, never guessed as live revenue.
      if (payment.analyticsChannel !== 'LIVE') return false;
      var id = String(payment.merchantUid || payment.orderId || '');
      var value = Number(payment.paymentAmount == null ? payment.amountKRW : payment.paymentAmount);
      // 지급 완료 봉투(worker/payments/compat.js legacyConfirmEnvelope)는 featureKey 를 accessGrant 안에만 싣는다.
      var item = String(payload.featureKey || (payload.accessGrant && payload.accessGrant.featureKey) || payment.featureKey || payment.productId || payment.paymentType || 'fortune');
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(item)) item = 'fortune';
      if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !Number.isSafeInteger(value) || value <= 0) return false;
      var key = 'cd:purchase:' + id;
      var persisted = readConsent() === 'accepted';
      var seen = purchaseEvents[key];
      if (persisted) { try { seen = seen || global.localStorage.getItem(key); } catch (_) {} }
      if (!seen) {
        // The confirmation can follow SPA navigation from the initial page.
        if (!global.cdTrack('purchase', {transaction_id:id,value:value,currency:'KRW',page_location:pageLocation(),items:[{item_id:item,price:value,quantity:1}]})) return false;
        purchaseEvents[key] = true;
        if (persisted) { try { global.localStorage.setItem(key, '1'); } catch (_) {} }
        queueNaverPurchase(id,value,item);
      }
      flushNaverPurchases();
      var granted = !/^(GRANT_PENDING|PENDING_CONFIRMATION)$/.test(String(payload.code || '').toUpperCase()) && payload.activationPending !== true && payload.recoveryRequired !== true && payment.entitlementGranted !== false;
      var grantSeen = purchaseEvents[key + ':grant'];
      if (persisted) { try { grantSeen = grantSeen || global.localStorage.getItem(key + ':grant'); } catch (_) {} }
      if (granted && !grantSeen) {
        if (!global.cdTrack('entitlement_granted', {transaction_id:id,item_id:item})) return false;
        purchaseEvents[key + ':grant'] = true;
        if (persisted) { try { global.localStorage.setItem(key + ':grant', '1'); } catch (_) {} }
      }
      return true;
    } catch (_) { return false; }
  };

  /**
   * 동의 배너에서 선택이 바뀐 뒤 호출된다(index.html 의 commit()).
   * 배너를 누른 그 순간부터 반영되어야 하므로 페이지를 새로 고칠 때까지 기다리지 않는다.
   */
  var pendingPurchases = global.__cdPendingConfirmedPurchases || [];
  global.__cdPendingConfirmedPurchases = [];
  pendingPurchases.forEach(function (receipt) { global.cdTrackConfirmedPurchase(receipt); });

  var withdrawalInFlight = false;
  function receiptCookie(name) {
    var values=String(document.cookie || '').split(';').map(function(v){return v.trim();}).filter(function(v){return v.indexOf(name+'=')===0;});
    return values.length===1 ? values[0].slice(name.length+1) : '';
  }
  function setReceiptCookie(name,value,age) {
    document.cookie=name+'='+value+'; path=/; max-age='+age+'; SameSite=Strict; Secure';
  }
  function syncServerConsent() {
    try {
      var token=receiptCookie('cd_analytics_receipt');
      var pending=receiptCookie('cd_analytics_revoke_pending')==='1';
      if (readConsent()==='accepted' && !pending) {
        if (!/^[a-f0-9]{64}$/.test(token)) {
          var bytes=new Uint8Array(32); global.crypto.getRandomValues(bytes);
          setReceiptCookie('cd_analytics_receipt',Array.from(bytes,function(v){return v.toString(16).padStart(2,'0');}).join(''),15552000);
        }
        return;
      }
      if (!/^[a-f0-9]{64}$/.test(token)) return;
      setReceiptCookie('cd_analytics_revoke_pending','1',15552000);
      if (withdrawalInFlight || typeof global.fetch!=='function') return;
      withdrawalInFlight=true;
      global.fetch('/api/payments/analytics-withdrawal',{
        method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
        body:'{}',keepalive:true,signal:global.AbortSignal.timeout(10000),
      }).then(function(response){
        if (response.status===204 && receiptCookie('cd_analytics_receipt')===token) {
          setReceiptCookie('cd_analytics_receipt','',0);
          setReceiptCookie('cd_analytics_revoke_pending','',0);
        }
      }).catch(function(){ /* Keep pending for the next online/page/consent event. */ })
        .finally(function(){withdrawalInFlight=false; if(readConsent()==='accepted' && receiptCookie('cd_analytics_revoke_pending')!=='1') syncServerConsent();});
    } catch (_) { /* Local consent remains denied even if the server cannot be reached. */ }
  }
  global.cdSyncConsent = function cdSyncConsent() {
    syncServerConsent();
    syncNaverConsent();
    persistObservedPurchases();
    growthAttribution();
    try {
      // 선택이 없으면(쿠키 삭제 등) 지역별 기본값을 덮어쓰지 않는다.
      var explicit = explicitGaConsent();
      if (explicit) global.gtag("consent", "update", { analytics_storage: explicit });
    } catch (_consentError) {
      /* 계측 실패는 무시한다 */
    }
  };
  syncServerConsent();
  global.addEventListener('online',syncServerConsent);
  global.addEventListener('pageshow',syncServerConsent);

  // Search-entry CTA values are public catalogue values, never link queries or input text.
  var SEARCH_CTA_ROUTES = ["/", "/ggulggul/", "/yeongnyangi/", "/yeongnyangi/1000-won-fortune/", "/saju/", "/manse/", "/tarot/", "/tarot/reunion/", "/tarot/mindscan/", "/tarot/love/", "/ziwei/", "/sukuyo/", "/sukuyo/compatibility/", "/vedic/", "/astrology/", "/naming-ai/", "/fortune/", "/fortune/today/", "/fortune/tomorrow/", "/fortune/tomorrow/rat/", "/fortune/weekly/", "/fortune/monthly/", "/today/", "/compatibility/", "/love/", "/fortune-tea-house/", "/neo-operation-room/"];
  var SEARCH_CTA_SERVICES = ["ggulggul", "yeongnyangi", "saju", "manse", "tarot", "ziwei", "sukuyo", "vedic", "astrology", "naming", "zodiac", "today", "compatibility", "tea", "neo", "love"];
  SEARCH_CTA_ROUTES.push("/saju/free/", "/ziwei/chart/", "/ziwei/animal-destiny/", "/saju/guide/", "/saju/compatibility/", "/saju/monthly/2026-09/", "/tarot/guide/", "/ziwei/guide/", "/sukuyo/guide/", "/vedic/guide/", "/vedic-ai/", "/astrology/guide/", "/astrology-ai/");
  // 결과 화면은 출발점으로만 쓴다(무료 기능으로 이어지는 free_result 링크). 목적지로는 받지 않는다.
  var CTA_SOURCE_ONLY_ROUTES = ["/records/view/", "/yeongnyangi/result/"];
  function isSearchCtaRoute(path) {
    return SEARCH_CTA_ROUTES.indexOf(path) >= 0
      || /^\/fortune\/(?:today|tomorrow|weekly|monthly)\/(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|rat|ox|tiger|rabbit|dragon|snake|horse|goat|monkey|rooster|dog|pig)\/$/.test(path);
  }
  function searchCtaPayload(anchor, container) {
    var placement = anchor.getAttribute("data-cd-cta-placement") || "";
    var service = anchor.getAttribute("data-cd-target-service") || "";
    var source = String(container.getAttribute("data-cd-cross-sell") || "");
    if (source !== "/") source = source.replace(/\/$/, "") + "/";
    var destination = new URL(anchor.getAttribute("href"), global.location.href);
    var target = destination.pathname.replace(/\/$/, "") + "/";
    if (destination.origin !== global.location.origin
      || !(isSearchCtaRoute(source) || CTA_SOURCE_ONLY_ROUTES.indexOf(source) >= 0) || !isSearchCtaRoute(target)
      || ["primary", "related", "directory", "next_step", "free_result"].indexOf(placement) < 0
      || SEARCH_CTA_SERVICES.indexOf(service) < 0) return null;
    return { from_service: source, to_service: target, placement: placement, target_service: service };
  }

  /**
   * 앵커 클릭 위임 — 크로스셀과 홈 섹션 귀속을 한 리스너에서 받는다.
   *
   * 🔴 축마다 리스너를 새로 달지 말 것. 같은 노드·같은 이벤트에 위임을 겹쳐 놓으면 실행 순서가
   * 암묵적으로 정해지고, 한쪽에서 stopImmediatePropagation 이 나면 나머지가 조용히 죽는다.
   * 축을 늘릴 때는 아래에 try 블록을 하나 더 붙인다 — 블록을 나눠 두는 이유는 한 축의 실패가
   * 다른 축의 발화를 막지 않게 하기 위해서다.
   *
   * capture 단계에서 듣는 이유는 라우터가 클릭을 가로채기 전에 기록하기 위해서다.
   * 두 축 모두 표식이 붙은 컨테이너 안의 앵커만 대상이라 일반 내비게이션 링크는 걸리지 않는다.
   */
  document.addEventListener("click", function (event) {
    var anchor = null;
    try {
      anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    } catch (_anchorError) {
      return;
    }
    if (!anchor) return;
    try {
      if (anchor.hasAttribute("data-cd-portal-link")) {
        global.cdTrack("yeongnyangi_portal_click", portalPayload(anchor));
      }
    } catch (_portalClickError) {
      /* 계측 실패는 무시한다 */
    }
    /* 사주 원석 추천 진입(정적 셸 #sajuCrystalEntry). 진입 위치 코드만 싣는다 — 연도·오행·원석 값은 싣지 않는다. */
    try {
      var crystalFrom = anchor.getAttribute("data-cd-crystal-entry");
      if (crystalFrom && /^[a-z_]{1,32}$/.test(crystalFrom)) global.cdTrack("crystal_entry_click", { from: crystalFrom });
    } catch (_crystalEntryError) {
      /* 계측 실패는 무시한다 */
    }
    var businessEntry = anchor.getAttribute('data-cd-business-entry');
    // question = 영냥이 첫 화면의 고민 질문 진입(NightHero). 버려지던 축을 퍼널의 concern 단계로 받는다(2026-10-02).
    if (businessEntry === 'paid' || businessEntry === 'daily' || businessEntry === 'question') {
      global.cdTrack('home_business_entry', { destination: businessEntry });
    }

    /*
     * 크로스셀 클릭. 정본 렌더러 app/components/SeoLandingTemplate.jsx 는 서버 컴포넌트라 onClick 을
     * 달 수 없어, 목록 컨테이너에 data-cd-cross-sell 표식만 남기고 여기서 위임으로 받는다.
     */
    try {
      var container = anchor.closest("[data-cd-cross-sell]");
      if (container) {
        var classifiedCta = anchor.hasAttribute("data-cd-cta-placement") || anchor.hasAttribute("data-cd-target-service");
        var crossSellPayload = classifiedCta ? searchCtaPayload(anchor, container) : {
          from_service: String(container.getAttribute("data-cd-cross-sell") || ""),
          to_service: new URL(anchor.getAttribute("href"), global.location.href).pathname
        };
        if (crossSellPayload) global.cdTrack("cross_sell_click", crossSellPayload);
      }
    } catch (_crossSellError) {
      /* 계측 실패는 무시한다 */
    }

    /*
     * 홈 섹션 귀속. 홈은 정적 셸이라 React 훅(app/hooks/useAnalytics.ts)을 쓸 수 없고, 어느 면이
     * 클릭을 만들었는지 남는 기록이 없어 홈 구조를 바꿔도 효과를 판정할 수 없었다.
     *
     * 🔴 앵커만 센다. 탭 전환·펼치기 버튼은 화면을 떠나지 않아 퍼널 이탈이 아니고, 같이 세면
     * 목적지별 분해가 흐려진다. 무료 사주 시작과 결제창 단계는 이미 다른 채널이 잡으므로
     * (js/saju-engine.js 의 free_saju_*, js/core/checkout-entry.js 의 checkout_*) 여기서 다시
     * 쏘지 않는다 — 두 지점이 한 행동을 쏘면 분해가 불가능해진다.
     */
    try {
      var section = anchor.closest("[data-cd-funnel-section]");
      if (section) {
        var sectionPayload = {
          section: String(section.getAttribute("data-cd-funnel-section") || ""),
          destination: String(anchor.getAttribute("href") || "")
        };
        /* 질문 카드(#cdConcernPick)는 같은 목적지를 여러 질문이 가리킬 수 있어 질문 키를 함께 싣는다.
           값은 마크업의 카탈로그 키뿐이다 — 질문 원문·사용자 입력은 싣지 않는다. */
        var questionId = anchor.getAttribute("data-cd-question");
        if (questionId) sectionPayload.question_id = String(questionId);
        global.cdTrack("home_section_click", sectionPayload);
      }
    } catch (_homeSectionError) {
      /* 계측 실패는 무시한다 */
    }
  }, true);

  /**
   * 공유 링크를 타고 들어온 유입. 파라미터는 js/share.js 의 cdAppendReferralQuery 가 붙이는
   * ref/via 를 그대로 읽는다 — 계측 전용 파라미터를 새로 만들면 기존 공유 링크가 전부 누락된다.
   */
  try {
    if (typeof global.URLSearchParams === "function") {
      var shareParams = new global.URLSearchParams(global.location.search || "");
      var publicShare = shareParams.get("utm_medium") === "share" && shareParams.get("utm_campaign") === "public_share";
      if (shareParams.get("ref") || publicShare) {
        var publicChannel = shareParams.get("utm_source");
        var knownChannel = /^(native|copy|kakao|x|facebook|linkedin|email|share)$/.test(publicChannel || "") ? publicChannel : "unknown";
        var introduction = global.location.pathname.match(/^\/features\/([a-z0-9-]+)\/?$/);
        global.cdTrack("share_receive", {
          referral_channel: shareParams.get("ref") ? String(shareParams.get("via") || "unknown") : knownChannel,
          ...(publicShare ? { content_id: introduction ? introduction[1] : global.location.pathname === "/" ? "site" : "public-content" } : {})
        });
      }
    }
  } catch (_shareReceiveError) {
    /* 계측 실패는 무시한다 */
  }

  /**
   * 재방문 간격. 🔴 첫 방문에는 발화하지 않는다 — 비교 대상이 없는 방문까지 세면 리텐션이
   * 신규 유입만큼 부풀어 올라 지표가 쓸모없어진다. 기록은 항상 갱신한다.
   */
  try {
    var lastVisitKey = "cd_ga_last_visit_v1";
    var previousVisit = Number(localStorage.getItem(lastVisitKey) || 0);
    var nowMs = Date.now();
    localStorage.setItem(lastVisitKey, String(nowMs));
    var elapsedMs = nowMs - previousVisit;
    if (previousVisit && elapsedMs >= 86400000) {
      global.cdTrack("retention_visit", { days_since_last_visit: Math.floor(elapsedMs / 86400000) });
    }
  } catch (_retentionError) {
    /* 저장소가 막혀 있으면(사파리 비공개 등) 조용히 포기한다 */
  }
  if (global.cdAnalyticsReady) global.cdAnalyticsReady();
})();
