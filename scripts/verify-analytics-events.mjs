/**
 * GA4 계측 회귀 가드 (jsdom 실행 검증).
 *
 * 계측은 조용히 죽는다 — 이벤트가 안 나가도 화면은 멀쩡하고 에러도 없다. 그래서 문자열 단언이
 * 아니라 js/core/analytics.js 를 실제로 실행해 window.dataLayer 에 무엇이 쌓이는지 본다.
 *
 * 🔴 네트워크는 한 번도 타지 않는다. jsdom 은 기본적으로 외부 리소스를 받지 않으므로
 * gtag.js 는 <script> 태그만 붙고 실행되지 않으며, 표준 스니펫의 gtag() 는 dataLayer.push 셤이라
 * 모든 이벤트가 그대로 관측된다. 실제 GA 속성으로 나가는 요청은 0건이다.
 *
 * 고정하는 성질:
 *   ① 동의 기본값이 config 보다 먼저 들어간다(순서가 뒤집히면 거부 상태에서도 쿠키가 써진다).
 *   ② 선택이 없으면 EEA·영국·스위스만 denied, 그 밖은 granted(지역별 기본값). 'essential' 은 denied, 'accepted' 는 granted.
 *   ③ cdSyncConsent() 가 consent update 를 쏜다(배너 클릭이 새로고침 없이 반영되어야 한다).
 *   ④ share_receive 는 ref 파라미터가 있을 때만, retention_visit 은 첫 방문에 쏘지 않는다.
 *   ⑤ cross_sell_click 은 data-cd-cross-sell 목록 안의 앵커에서만 발화한다.
 *   ⑥ 측정 ID 가 깨지면 태그를 아예 붙이지 않고 cdTrack 은 no-op 이 된다.
 *   ⑦ 🔴 analytics.js 는 page_view 이벤트를 직접 쏘지 않는다 — 첫 발화는 gtag("config") 담당이고,
 *      React 라우트 전환분만 NavigationProvider 가 보탠다. 양쪽이 다 쏘면 진입 화면이 두 번 잡힌다.
 *   ⑧ useAnalytics 훅은 태그를 다시 붙이지 않고 발화를 전부 trackEvent 로 보낸다.
 *   ⑨ 훅이 쏘는 이름이 레포에서 이미 발화하는 이름·GA4 예약어와 겹치지 않는다.
 *   ⑩ home_section_click 은 data-cd-funnel-section 안의 앵커에서만 발화하고(버튼은 세지 않는다),
 *      한 리스너로 합친 뒤에도 cross_sell_click 과 함께 산다.
 *   ⑪ 홈 셸(index.html)의 표식이 실제로 붙어 있고, 결과 페이지 구간에는 하나도 없다.
 *   ⑫ 앱 라우터의 크로스셀 면이 전부 표식을 달았거나, 안 다는 이유가 적혀 있다(미분류는 실패).
 *   ⑬ 앱 런타임에서는 동의 배너를 띄우지 않고, 그 판정은 정본 __cdAppContext.isApp() 뿐이다.
 *   ⑭ 공통 스텝 플로우 guided_* 4종은 한 모듈에서만 리터럴로 쏘고, 분해 파라미터를 싣고, KPI 문서에 등록돼 있다.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import { HOME_CATEGORIES, HOME_CONCERNS } from "../lib/seo/home-discovery.mjs";
import { fortuneLandings } from "../lib/fortune-landings.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ANALYTICS_SOURCE = fs.readFileSync(path.join(ROOT, "js/core/analytics.js"), "utf8");
const SHELL_SOURCE = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

/**
 * 이 레포가 실제로 쏘는 이벤트 이름을 소스에서 전수 발견한다.
 *
 * 🔴 손으로 쓴 목록은 가드가 아니다(CLAUDE.md 원칙 10). 실제로 이 목록이 배열로 박혀 있던
 * 동안 free_saju_started·free_saju_completed 와 checkout_* 6종이 빠져 있었고, 훅이 그 이름을
 * 골라도 아무도 막지 못하는 상태였다.
 *
 * 두 갈래로 모은다.
 *  (a) cdTrack("x") · trackEvent("x") 의 문자열 리터럴 — 발화 지점 대부분이 이 형태다.
 *  (b) js/core/checkout-entry.js 의 FUNNEL_EVENTS 키 — 결제 퍼널은 이벤트 이름을 변수로
 *      넘기므로 리터럴 스캔에 안 잡힌다.
 * 훅 자신(app/hooks/useAnalytics.ts)은 검사 대상이므로 뺀다.
 */
function collectEmittedEventNames() {
  const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "out", "__tests__"]);
  const SUBJECT = path.join(ROOT, "app/hooks/useAnalytics.ts");
  const files = [path.join(ROOT, "index.html")];

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(full);
      } else if (/\.(?:js|jsx|mjs|ts|tsx)$/.test(entry.name) && full !== SUBJECT) {
        files.push(full);
      }
    }
  };
  for (const root of ["js", "app", "lib"]) walk(path.join(ROOT, root));

  const names = new Set();
  const literal = /(?:cdTrack|trackEvent)\(\s*["']([a-z0-9_]+)["']/g;
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(literal)) names.add(match[1]);
  }

  const checkoutEntry = fs.readFileSync(path.join(ROOT, "js/core/checkout-entry.js"), "utf8");
  const funnelBlock = checkoutEntry.match(/FUNNEL_EVENTS\s*=\s*\{([\s\S]*?)\n\s*\};/);
  assert.ok(funnelBlock, "checkout-entry.js 에서 FUNNEL_EVENTS 블록을 못 찾았다 — 이 파서가 낡았다");
  const funnelNames = [...funnelBlock[1].matchAll(/^\s*([a-z0-9_]+)\s*:\s*true/gm)].map((m) => m[1]);
  assert.ok(funnelNames.length >= 5, `FUNNEL_EVENTS 키가 ${funnelNames.length}개다 — 파서가 낡았다`);
  for (const name of funnelNames) names.add(name);

  // 🔴 대상이 0개일 때 통과하는 검사는 가드가 아니다.
  assert.ok(names.size >= 12, `발화 이름을 ${names.size}개밖에 못 찾았다 — 스캔 범위나 정규식이 낡았다`);
  return names;
}

function boot({ url = "https://code-destiny.com/", consent = "", measurementId = "", lastVisit = null, body = "", beforeEval = null } = {}) {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", () => { /* 미구현 내비게이션 경고는 이 가드의 관심사가 아니다 */ });

  const dom = new JSDOM(`<!doctype html><html><head></head><body>${body}</body></html>`, {
    url,
    runScripts: "outside-only",
    virtualConsole,
  });
  const { window } = dom;

  if (consent) window.document.cookie = `cd_cookie_consent=${encodeURIComponent(consent)}; path=/`;
  if (lastVisit !== null) window.localStorage.setItem("cd_ga_last_visit_v1", String(lastVisit));
  if (measurementId) window.__CD_GA_ID = measurementId;
  if (beforeEval) beforeEval(window);

  window.eval(ANALYTICS_SOURCE);

  const calls = (window.dataLayer || []).map((entry) => Array.from(entry));
  return { window, calls };
}

const events = (calls) => calls.filter((c) => c[0] === "event");
const eventNames = (calls) => events(calls).map((c) => c[1]);

/* CRO: only public campaign vocabulary and search intent codes leave the browser. */
{
  const { window, calls } = boot({url:'https://code-destiny.com/saju/?utm_source=naver&utm_medium=cpc&utm_campaign=person%40example.com&utm_content=01012345678&utm_term=19900101&question=private#secret'});
  const location = calls.find(c => c[0] === 'config')[2].page_location;
  assert.equal(location,'https://code-destiny.com/saju/?utm_source=naver&utm_medium=cpc');
  window.cdTrackDiscovery('view_search_results',{intentId:'money',itemListId:'search',resultCount:3,query:'person@example.com',question:'private',birthDate:'19900101'});
  window.cdTrackDiscovery('search_result_select',{intentId:'money',itemListId:'search',itemId:'wealth-ai',value:30000,email:'person@example.com'});
  window.cdTrackDiscovery('select_item',{itemId:'free-saju',itemListId:'home',value:0});
  const recorded = window.dataLayer.map(c=>Array.from(c)).filter(c=>c[0]==='event');
  const search = recorded.find(c=>c[1]==='view_search_results')[2];
  assert.equal(search.search_term,'money');
  assert.equal(search.result_count,3);
  assert.equal('query' in search,false);
  const selected = recorded.find(c=>c[1]==='search_result_select')[2];
  assert.equal(selected.items[0].item_id,'wealth-ai');
  assert.equal(selected.value,30000);
  assert.equal(selected.currency,'KRW');
  assert.equal(recorded.find(c=>c[1]==='select_item')[2].value,0);
  assert.doesNotMatch(JSON.stringify(recorded),/person@example|private|19900101/);
  assert.equal(window.cdTrackDiscovery('purchase',{itemId:'wealth-ai'}),false);
  assert.equal(window.cdTrackDiscovery('view_item',{itemId:'person@example.com'}),false);
  assert.equal(window.cdTrackDiscovery('view_search_results',{resultCount:-1}),false);
  window.cdTrackDiscovery('view_search_results',{intentId:'private question',resultCount:0});
  assert.equal(Array.from(window.dataLayer.at(-1))[2].search_term,'unknown');
}
{
  for (const query of [
    'utm_source=threads&utm_medium=social&utm_campaign=threads_20261103_saju',
    'utm_source=email&utm_medium=newsletter&utm_campaign=email-weekly-2026-11-03&utm_content=yeoni-weekly',
    'utm_source=naver_blog&utm_medium=social&utm_campaign=growth_20261012&utm_content=B01_ko',
    'utm_source=copy&utm_medium=share&utm_campaign=public_share',
    'utm_source=threads&utm_medium=social&utm_campaign=s1_launch',
    'utm_source=image&utm_medium=share&utm_campaign=yeongnyangi_result',
    'utm_source=native&utm_medium=share&utm_campaign=yeongnyangi_daily',
    'utm_source=naver&utm_medium=cpc&utm_campaign=ggulggul_2027_test&utm_content=yearly_a&utm_term=K01',
  ]) {
    const {calls}=boot({url:'https://code-destiny.com/?'+query});
    assert.equal(calls.find(c=>c[0]==='config')[2].page_location,'https://code-destiny.com/?'+query);
  }
}
/* Existing server-confirmed revenue contract: failures/tests never count; repeats count once. */
{
  const {window}=boot();
  const payment={status:'paid',analyticsChannel:'LIVE',merchantUid:'cro-order-1',paymentAmount:30000,featureKey:'wealth-ai'};
  for (const invalid of [{...payment,status:'failed'},{...payment,analyticsChannel:'TEST'},{...payment,paymentAmount:0}]) {
    assert.equal(window.cdTrackConfirmedPurchase({payment:invalid}),false);
  }
  assert.equal(window.cdTrackConfirmedPurchase({payment}),true);
  assert.equal(window.cdTrackConfirmedPurchase({payment}),true);
  const purchase=window.dataLayer.map(c=>Array.from(c)).filter(c=>c[0]==='event'&&c[1]==='purchase');
  assert.equal(purchase.length,1);
  assert.equal(purchase[0][2].transaction_id,'cro-order-1');
  assert.equal(purchase[0][2].value,30000);
}

/* Verified registration is normalized, never inferred from login/page visits. */
{
  const {window}=boot();
  window.cdTrack('signup',{method:'password',email:'private@example.com',birthYear:'1990'});
  window.cdTrack('signup',{method:'social'});
  assert.equal(window.cdTrack('sign_up',{method:'private@example.com'}),false);
  const calls=window.dataLayer.map(c=>Array.from(c));
  assert.equal(events(calls).filter(c=>c[1]==='signup').length,0);
  assert.equal(events(calls).filter(c=>c[1]==='sign_up').length,2);
  assert.equal(JSON.stringify(events(calls).filter(c=>c[1]==='sign_up').map(c=>Object.keys(c[2]))),JSON.stringify([['method'],['method']]));
  assert.doesNotMatch(JSON.stringify(events(calls)),/private@example|1990/);
}
{
  const url='https://code-destiny.com/new-year-ai-consultation/?utm_source=naver&utm_medium=cpc&utm_campaign=ggulggul_2027_test&utm_content=yearly_a';
  const {window,calls}=boot({url,consent:'accepted'});
  assert.equal(eventNames(calls).filter(n=>n==='ad_landing_view').length,1);
  window.eval(ANALYTICS_SOURCE);
  assert.equal(eventNames(window.dataLayer.map(c=>Array.from(c))).filter(n=>n==='ad_landing_view').length,1);
  assert.equal(eventNames(boot({url,consent:'essential'}).calls).includes('ad_landing_view'),false);
  const internal=boot({consent:'accepted',beforeEval(win){win.localStorage.setItem('cd:growth:campaign:paid-return',JSON.stringify({campaignId:'ggulggul_2027_test',until:Date.now()+60000}));}});
  assert.equal(eventNames(internal.calls).includes('ad_landing_view'),false);
}

/* ① 동의 기본값이 config 보다 먼저 들어가는가 */
{
  const { calls } = boot();
  const consentDefaultAt = calls.findIndex((c) => c[0] === "consent" && c[1] === "default");
  const configAt = calls.findIndex((c) => c[0] === "config");
  assert.notEqual(consentDefaultAt, -1, "consent default 가 dataLayer 에 없다");
  assert.notEqual(configAt, -1, "config 가 dataLayer 에 없다");
  assert.ok(
    consentDefaultAt < configAt,
    `consent default 는 config 보다 먼저여야 한다 (default=${consentDefaultAt}, config=${configAt})`,
  );
  /* ⑦ analytics.js 자신은 page_view 를 쏘지 않는다 */
  assert.ok(!eventNames(calls).includes("page_view"), "analytics.js 가 page_view 를 직접 쐈다 — 진입 화면이 두 번 집계된다");
  assert.equal(calls.filter((c) => c[0] === "config").length, 1, "config 는 정확히 1회여야 한다");
}

/* ② 동의 상태에 따른 analytics_storage */
{
  const defaults = boot().calls.filter((c) => c[0] === "consent" && c[1] === "default");
  assert.equal(defaults.length, 2, "선택이 없으면 지역 default 와 전역 default 두 개여야 한다");
  const [regional, rest] = defaults;
  assert.equal(regional[2].analytics_storage, "denied", "EEA·영국·스위스 기본값은 denied 여야 한다");
  const regions = Array.from(regional[2].region || []);
  for (const code of ["DE", "FR", "IE", "NO", "IS", "LI", "GB", "CH"]) assert.ok(regions.includes(code), `동의 필요 지역에 ${code} 가 없다`);
  assert.equal(regions.length, 32, "EEA 30 + 영국 + 스위스");
  assert.ok(!regions.includes("KR"), "한국은 기본 집계 지역이다");
  assert.equal(rest[2].analytics_storage, "granted", "그 밖의 지역 기본값은 granted 여야 한다");
  assert.ok(!("region" in rest[2]), "전역 default 에는 region 이 없어야 한다");
  for (const entry of defaults) assert.ok(!Object.keys(entry[2]).some((k) => k.startsWith("ad_")), "ad_* 는 선언하지 않는다 — AdSense 현재 동작을 바꾸지 않기 위해서다");

  const essentials = boot({ consent: "essential" }).calls.filter((c) => c[0] === "consent" && c[1] === "default");
  assert.equal(essentials.length, 1, "'필수만'은 지역 기본값 없이 하나의 denied 여야 한다");
  const essential = essentials[0];
  assert.equal(essential[2].analytics_storage, "denied", "essential 은 granted 가 아니다");
  assert.ok(!("region" in essential[2]), "'필수만'은 지역과 무관하게 denied 다");

  const accepted = boot({ consent: "accepted" }).calls.find((c) => c[0] === "consent" && c[1] === "default");
  assert.equal(accepted[2].analytics_storage, "granted", "accepted 는 granted 여야 한다");
}

/* ③ 배너 선택 변경이 새로고침 없이 반영되는가 */
{
  const { window } = boot();
  assert.equal(typeof window.cdSyncConsent, "function", "cdSyncConsent 가 없다");
  window.document.cookie = "cd_cookie_consent=accepted; path=/";
  window.cdSyncConsent();
  // jsdom 객체는 다른 realm 이라 deepStrictEqual 이 프로토타입에서 걸린다. 필드로 단언한다.
  const update = Array.from(window.dataLayer[window.dataLayer.length - 1]);
  assert.equal(update[0], "consent", "consent update 가 쏘이지 않았다");
  assert.equal(update[1], "update", "consent update 가 쏘이지 않았다");
  assert.equal(update[2].analytics_storage, "granted", "동의 후에도 granted 로 갱신되지 않았다");
  window.document.cookie = "cd_cookie_consent=essential; path=/";
  window.cdSyncConsent();
  const revoked = Array.from(window.dataLayer[window.dataLayer.length - 1]);
  assert.equal(revoked[1], "update", "'필수만' 선택이 consent update 로 반영되지 않았다");
  assert.equal(revoked[2].analytics_storage, "denied", "'필수만' 선택 뒤에도 granted 다");
}
{
  // 선택이 없는 상태의 동기화는 지역별 기본값을 덮어쓰지 않는다(EEA 방문을 granted 로 올리면 안 된다).
  const { window } = boot();
  const before = window.dataLayer.length;
  window.cdSyncConsent();
  assert.ok(!window.dataLayer.slice(before).some((c) => c[0] === "consent" && c[1] === "update"), "선택이 없는데 consent update 를 쐈다");
}

/* ④ share_receive / retention_visit */
{
  assert.ok(!eventNames(boot().calls).includes("share_receive"), "ref 없는 방문에서 share_receive 가 나갔다");

  const received = boot({ url: "https://code-destiny.com/?ref=abc123&via=kakao_reward" });
  const shareEvent = events(received.calls).find((c) => c[1] === "share_receive");
  assert.ok(shareEvent, "ref 파라미터가 있는데 share_receive 가 없다");
  for (const [path, id] of [["/features/ziwei/", "ziwei"], ["/", "site"]]) {
    const shared = boot({ url: `https://code-destiny.com${path}?utm_source=copy&utm_medium=share&utm_campaign=public_share` });
    const arrivals = events(shared.calls).filter(c => c[1] === "share_receive");
    assert.equal(arrivals.length, 1, "공개 소개 공유 유입은 한 번만 기록");
    assert.equal(arrivals[0][2].content_id, id);
    assert.equal(arrivals[0][2].referral_channel, "copy");
  }
  assert.ok(!eventNames(boot({ url: "https://code-destiny.com/?utm_medium=share" }).calls).includes("share_receive"), "공유 캠페인이 아닌 방문을 공유로 집계하지 않음");
  assert.equal(shareEvent[2].referral_channel, "kakao_reward");

  assert.ok(!eventNames(boot().calls).includes("retention_visit"), "첫 방문에 retention_visit 이 나갔다 — 리텐션이 신규 유입만큼 부풀어 오른다");
  assert.ok(
    !eventNames(boot({ lastVisit: Date.now() - 3600_000 }).calls).includes("retention_visit"),
    "같은 날 재방문에 retention_visit 이 나갔다",
  );
  const returning = boot({ lastVisit: Date.now() - 3 * 86400_000 });
  const retention = events(returning.calls).find((c) => c[1] === "retention_visit");
  assert.ok(retention, "3일 만의 재방문에 retention_visit 이 없다");
  assert.equal(retention[2].days_since_last_visit, 3);
  assert.ok(
    Number(returning.window.localStorage.getItem("cd_ga_last_visit_v1")) > Date.now() - 60_000,
    "마지막 방문 시각이 갱신되지 않았다",
  );
}

/* ⑤ cross_sell_click 은 표식이 붙은 목록 안에서만 */
{
  const markup = `
    <ul data-cd-cross-sell="/saju"><li><a id="inside" href="/ziwei">자미두수</a></li></ul>
    <nav><a id="outside" href="/faq">자주 묻는 질문</a></nav>
  `;
  const { window, calls } = boot({ body: markup });
  const before = events(calls).length;

  window.document.getElementById("outside").click();
  assert.equal(
    events((window.dataLayer || []).map((e) => Array.from(e))).length,
    before,
    "표식 밖의 일반 링크에서 cross_sell_click 이 나갔다",
  );

  window.document.getElementById("inside").click();
  const fired = events((window.dataLayer || []).map((e) => Array.from(e))).find((c) => c[1] === "cross_sell_click");
  assert.ok(fired, "표식 안의 링크에서 cross_sell_click 이 나가지 않았다");
  assert.equal(fired[2].from_service, "/saju");
  assert.equal(fired[2].to_service, "/ziwei");
}

/* 검색 랜딩 CTA: 기존 이벤트 한 번, 공개 enum만, 쿼리와 개인 입력은 제외. */
{
  for (const consent of ["", "essential", "accepted"]) {
    const { window, calls } = boot({ consent, url: "https://code-destiny.com/saju/?question=private&birth=19900101", body: `
      <section data-cd-cross-sell="/saju"><a id="primary" data-cd-cta-placement="primary" data-cd-target-service="saju" href="/ggulggul/?action=cdOneStepFreeSajuEntry&question=private&token=secret#result">내 이름</a></section>` });
    // Installing the shared script twice must not register a second click listener.
    window.eval(ANALYTICS_SOURCE);
    window.document.getElementById("primary").click();
    const recorded = events(window.dataLayer.map(entry => Array.from(entry))).filter(entry => entry[1] === "cross_sell_click");
    assert.equal(recorded.length, 1, "검색 CTA 클릭은 기존 이벤트로 한 번만 기록");
    assert.deepEqual(JSON.parse(JSON.stringify(recorded[0][2])), { from_service: "/saju/", to_service: "/ggulggul/", placement: "primary", target_service: "saju" });
    assert.equal(calls.filter(entry => entry[0] === "consent").at(-1)[2].analytics_storage, consent === "essential" ? "denied" : "granted");
    assert.equal(calls.find(entry => entry[0] === "config")[2].page_location, "https://code-destiny.com/saju/");
    window.close();
  }
  for (const placement of ["related", "directory", "next_step", "free_result"]) {
    const { window } = boot({ body: `<a id="cta" data-cd-cross-sell="/" data-cd-cta-placement="${placement}" data-cd-target-service="zodiac" href="/fortune/tomorrow/">별자리</a>` });
    window.document.getElementById("cta").click();
    const recorded = events(window.dataLayer.map(entry => Array.from(entry))).filter(entry => entry[1] === "cross_sell_click");
    assert.equal(recorded.length, 1);
    assert.equal(recorded[0][2].placement, placement);
    window.close();
  }
  for (const [source, destination, service] of [["/records/view/", "/saju/free/", "saju"], ["/yeongnyangi/result/", "/ggulggul/?action=cdHomeTarotEntry", "tarot"]]) {
    const { window } = boot({ body: `<span data-cd-cross-sell="${source}"><a id="cta" data-cd-cta-placement="free_result" data-cd-target-service="${service}" href="${destination}">무료</a></span>` });
    window.document.getElementById("cta").click();
    const recorded = events(window.dataLayer.map(entry => Array.from(entry))).filter(entry => entry[1] === "cross_sell_click");
    assert.equal(recorded.length, 1, "결과 화면 → 무료 기능 링크는 free_result 로 기록");
    assert.equal(recorded[0][2].from_service, source);
    window.close();
  }
  for (const [source, destination, placement, service] of [
    ["/records/view/", "/yeongnyangi/result/", "free_result", "saju"],
    ["/saju/?question=private", "/ggulggul/", "primary", "saju"],
    ["/saju/", "/yeongnyangi/result/", "primary", "saju"],
    ["/saju/", "https://other.example/ggulggul/", "primary", "saju"],
    ["/saju/", "/ggulggul/", "private-question", "saju"],
    ["/saju/", "/ggulggul/", "primary", "my-name"],
    ["/saju/", "/ggulggul/", "primary", ""],
  ]) {
    const { window } = boot({ body: `<a id="cta" data-cd-cross-sell="${source}" data-cd-cta-placement="${placement}" data-cd-target-service="${service}" href="${destination}">개인 질문</a>` });
    window.document.getElementById("cta").click();
    assert.equal(events(window.dataLayer.map(entry => Array.from(entry))).filter(entry => entry[1] === "cross_sell_click").length, 0, "분류가 잘못된 CTA는 원문을 보내지 않고 제외");
    window.close();
  }
}

/* 실제 홈/서비스 카탈로그가 바뀌어도 allowlist에서 조용히 누락되지 않는가. */
{
  const cases = [
    ...[...HOME_CATEGORIES, ...HOME_CONCERNS].map(item => ["/", item.href, item.key, "directory"]),
    ...Object.entries(fortuneLandings).map(([path, story]) => [path, story.href || `/ggulggul/?action=${story.action}`, path.slice(1), "primary"]),
    ["/", "/ggulggul/", "ggulggul", "primary"],
    ["/", "/yeongnyangi/", "yeongnyangi", "primary"],
    ["/", "/fortune/tomorrow/rat/", "zodiac", "next_step"],
    ["/ziwei/chart/", "/ziwei/chart/#reading", "ziwei", "primary"],
    ["/ziwei/animal-destiny/", "/ziwei/animal-destiny/#reading", "ziwei", "primary"],
  ];
  const signSource = fs.readFileSync(path.join(ROOT, 'lib/fortune/sign-profiles.ts'), 'utf8');
  const landingTemplate = fs.readFileSync(path.join(ROOT, 'app/components/SeoLandingTemplate.jsx'), 'utf8');
  const relatedTargetsBlock = landingTemplate.match(/const RELATED_SERVICE_TARGETS = \{([\s\S]*?)\n\};/);
  assert.ok(relatedTargetsBlock, '공개 related CTA enum을 찾지 못함');
  for (const match of relatedTargetsBlock[1].matchAll(/"([^"]+)": "([^"]+)"/g)) cases.push(['/saju/', match[1], match[2], 'related']);
  const signIds = [...signSource.matchAll(/^\s+id: "([a-z]+)",/gm)].map(match => match[1]);
  assert.equal(signIds.length, 24, '별자리/띠 카탈로그 파서가 낡았음');
  for (const period of ['today', 'tomorrow', 'weekly', 'monthly']) for (const sign of signIds) {
    cases.push([`/fortune/${period}/${sign}/`, '/saju/', 'saju', 'next_step']);
    cases.push([`/fortune/${period}/`, `/fortune/${period}/${sign}/`, 'zodiac', 'primary']);
  }
  for (const [source, href, service, placement] of cases) {
    const { window } = boot({ body: `<a id="catalogue" data-cd-cross-sell="${source}" data-cd-cta-placement="${placement}" data-cd-target-service="${service}" href="${href}">서비스</a>` });
    window.document.getElementById("catalogue").click();
    const recorded = events(window.dataLayer.map(entry => Array.from(entry))).filter(entry => entry[1] === "cross_sell_click");
    assert.equal(recorded.length, 1, `실제 공개 카탈로그 CTA가 계측에서 누락: ${source} -> ${href}`);
    window.close();
  }
  const hero = fs.readFileSync(path.join(ROOT, 'app/components/FortuneLandingHero.tsx'), 'utf8');
  for (const marker of ['data-cd-cross-sell', 'data-cd-cta-placement="primary"', 'data-cd-cta-placement="directory"', 'data-cd-target-service']) assert.ok(hero.includes(marker), `실제 랜딩 hero 표식 누락: ${marker}`);
}

/* ⑥ 깨진 측정 ID 는 태그를 붙이지 않는다 */
{
  const { window } = boot({ measurementId: "__CD_GA_MEASUREMENT_ID__" });
  assert.equal(typeof window.cdTrack, "function", "cdTrack 은 항상 정의되어야 한다(호출부가 검사하지 않는다)");
  assert.equal(window.dataLayer, undefined, "형식이 깨진 ID 로 dataLayer 가 만들어졌다");
  assert.equal(
    window.document.querySelectorAll('script[src*="googletagmanager"]').length,
    0,
    "형식이 깨진 ID 로 gtag.js 를 받았다",
  );
  window.cdTrack("purchase_complete", {});
  window.cdSyncConsent();
}

/* ⑥-b gtag.js 는 첫 페인트 전에 주입하지 않는다 — 선행 요청이 되면 시뮬 LCP 가 약 2초 늘어난다.
   load+idle 이 아니면 대체 타이머나 탭 숨김에서 한 번만 주입한다. */
{
  const { window, calls } = boot();
  const tags = () => window.document.querySelectorAll('script[src*="googletagmanager"]').length;
  assert.equal(window.document.readyState, "loading", "대조 조건이 깨졌다 — load 전 시점에서 재야 한다");
  assert.equal(tags(), 0, "gtag.js 를 load 전에 주입했다 — LCP 선행 요청이 된다");
  assert.ok(calls.some((c) => c[0] === "config"), "주입을 미뤄도 config 는 즉시 dataLayer 에 쌓여야 한다");
  await new Promise((resolve) => window.addEventListener("load", () => setTimeout(resolve, 20), { once: true }));
  assert.equal(tags(), 1, "load 뒤에 gtag.js 가 정확히 1회 주입되지 않았다");
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(tags(), 1, "탭 숨김 대체 경로가 두 번째 태그를 붙였다");
}
{
  // load 가 늦는 느린 모바일: 대체 타이머가 load 를 기다리지 않고 한 번만 주입한다.
  const { window } = boot({ beforeEval(win) { win.addEventListener = ((orig) => function (type, fn, opts) { if (type === "load") return; return orig.call(this, type, fn, opts); })(win.addEventListener); } });
  const tags = () => window.document.querySelectorAll('script[src*="googletagmanager"]').length;
  assert.equal(tags(), 0, "대체 타이머 전에 주입했다");
  const source = ANALYTICS_SOURCE.match(/TAG_FALLBACK_MS = (\d+)/);
  assert.ok(source && Number(source[1]) >= 1000, "대체 타이머는 첫 페인트 뒤여야 한다(1초 이상)");
  await new Promise((resolve) => setTimeout(resolve, Number(source[1]) + 100));
  assert.equal(tags(), 1, "load 가 늦을 때 대체 타이머가 gtag.js 를 주입하지 않았다");
  Object.defineProperty(window.document, "visibilityState", { configurable: true, get: () => "hidden" });
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(tags(), 1, "대체 타이머와 탭 숨김이 태그를 두 번 붙였다");
}
{
  // 탭 숨김: load·타이머 전에 떠나는 방문도 page_view 를 잃지 않게 그 자리에서 주입한다.
  const { window } = boot();
  Object.defineProperty(window.document, "visibilityState", { configurable: true, get: () => "hidden" });
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(window.document.querySelectorAll('script[src*="googletagmanager"]').length, 1, "탭 숨김에서 gtag.js 를 주입하지 않았다");
}

/* ⑦ React 라우트 전환분: page_view 가 "경로가 바뀐 경우"로 좁혀져 있는가 */
{
  const provider = fs.readFileSync(path.join(ROOT, "app/providers/NavigationProvider.tsx"), "utf8");
  const guarded = /if\s*\(\s*pathRef\.current\s*!==\s*pathname\s*\)\s*\{\s*\n\s*trackEvent\("page_view"/.test(provider);
  assert.ok(
    guarded,
    'NavigationProvider 의 page_view 가 pathRef.current !== pathname 가드 안에 있어야 한다 — '
      + '가드가 빠지면 마운트 시에도 쏴서 gtag("config") 의 첫 발화와 겹친다',
  );
  assert.equal(
    (provider.match(/trackEvent\("page_view"/g) || []).length,
    1,
    "NavigationProvider 의 page_view 발화 지점은 한 곳이어야 한다",
  );
}

/* ⑧ useAnalytics 훅은 태그를 다시 붙이지 않고, 발화를 전부 trackEvent 로 보낸다 */
{
  const hook = fs.readFileSync(path.join(ROOT, "app/hooks/useAnalytics.ts"), "utf8");
  // 주석에도 gtag·page_view 가 설명으로 등장한다. 정규식 대신 줄 단위로 주석을 걷어낸다.
  const source = hook
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      return trimmed && !trimmed.startsWith("*") && !trimmed.startsWith("/*") && !trimmed.startsWith("//");
    })
    .join("\n");

  for (const forbidden of ["googletagmanager", "dataLayer", "gtag(", "createElement"]) {
    assert.ok(
      !source.includes(forbidden),
      "useAnalytics.ts 가 " + forbidden + " 을 직접 만진다 — gtag 설치 정본은 js/core/analytics.js 하나이고, "
        + "훅이 태그를 다시 붙이면 같은 방문이 두 번 집계된다",
    );
  }
  assert.ok(
    !source.includes("window."),
    "useAnalytics.ts 가 window 를 직접 만진다 — 모든 발화가 trackEvent 를 거쳐야 스크립트 부재 시 no-op 이 보장된다",
  );
  assert.ok(
    hook.includes('from "../../lib/analytics"'),
    "useAnalytics.ts 가 lib/analytics 의 trackEvent 를 쓰지 않는다",
  );

  /* ⑨ 훅이 쏘는 이벤트 이름이 이미 쓰는 이름과 겹치지 않는가 */
  const TAKEN_EVENT_NAMES = new Set([
    ...collectEmittedEventNames(),
    // GA4 가 자동 수집하거나 예약해 둔 이름. 이것만 손으로 쓴다 — 레포 소스에 나타나지 않는
    // 외부 사실이라 전수 발견의 대상이 아니다.
    "purchase", "first_visit", "session_start", "user_engagement", "click", "scroll",
  ]);
  const emitted = source.split('trackEvent("').slice(1).map((chunk) => chunk.split('"')[0]);
  // 🔴 대상이 0개일 때 통과하는 검사는 가드가 아니다(CLAUDE.md 원칙 10).
  assert.ok(
    emitted.length >= 4,
    "useAnalytics.ts 에서 찾은 이벤트가 " + emitted.length + "개다 — 훅이 비었거나 이 파서가 낡았다",
  );
  for (const name of emitted) {
    assert.ok(
      !TAKEN_EVENT_NAMES.has(name),
      "useAnalytics.ts 의 " + name + " 이 이미 쓰는 이벤트 이름과 겹친다 — 두 지점이 한 이름에 쏘면 분해가 불가능해진다",
    );
  }
}

/* ⑩ home_section_click — 홈 섹션 귀속 */
{
  const markup = `
    <section data-cd-funnel-section="signature_consult">
      <a id="inside" href="/fusion-fortune/">초융합 리딩</a>
      <button id="toggle" type="button">펼치기</button>
    </section>
    <section><a id="outside" href="/tarot/">타로</a></section>
  `;
  const { window } = boot({ body: markup });
  const fired = () =>
    (window.dataLayer || [])
      .map((entry) => Array.from(entry))
      .filter((c) => c[0] === "event" && c[1] === "home_section_click");

  window.document.getElementById("outside").click();
  assert.equal(fired().length, 0, "표식 밖의 링크에서 home_section_click 이 나갔다 — 홈 밖 클릭이 홈으로 집계된다");

  window.document.getElementById("toggle").click();
  assert.equal(
    fired().length,
    0,
    "버튼 클릭에서 home_section_click 이 나갔다 — 앵커만 세야 목적지별 분해가 유지된다(탭·펼치기는 화면을 떠나지 않는다)",
  );

  window.document.getElementById("inside").click();
  const hits = fired();
  assert.equal(hits.length, 1, "표식 안의 앵커에서 home_section_click 이 한 번 나가지 않았다");
  assert.equal(hits[0][2].section, "signature_consult");
  assert.equal(hits[0][2].destination, "/fusion-fortune/");
  assert.equal("question_id" in hits[0][2], false, "질문 표식이 없는 앵커에 question_id 가 붙었다");
}

/* ⑩-1 질문 카드 앵커는 question_id(카탈로그 키)를 함께 싣는다 */
{
  const { window } = boot({ body: `<section data-cd-funnel-section="concern_pick"><a id="q" href="/tarot/mindscan/" data-cd-question="loveMind">질문</a></section>` });
  window.document.getElementById("q").click();
  const hits = (window.dataLayer || [])
    .map((entry) => Array.from(entry))
    .filter((c) => c[0] === "event" && c[1] === "home_section_click");
  assert.equal(hits.length, 1, "질문 카드 앵커에서 home_section_click 이 한 번 나가지 않았다");
  assert.equal(hits[0][2].question_id, "loveMind", "질문 카드 클릭에 question_id 가 빠졌다 — 같은 목적지의 질문을 구분할 수 없다");
}

/* ⑩-2 두 축을 한 리스너로 합친 뒤에도 서로를 죽이지 않는가 */
{
  const markup = `
    <section data-cd-funnel-section="why_us">
      <ul data-cd-cross-sell="/"><li><a id="both" href="/ziwei/">자미두수</a></li></ul>
    </section>
  `;
  const { window } = boot({ body: markup });
  window.document.getElementById("both").click();
  const names = (window.dataLayer || [])
    .map((entry) => Array.from(entry))
    .filter((c) => c[0] === "event")
    .map((c) => c[1]);
  assert.ok(names.includes("cross_sell_click"), "합친 리스너에서 cross_sell_click 이 사라졌다");
  assert.ok(names.includes("home_section_click"), "합친 리스너에서 home_section_click 이 사라졌다");
}

/* ⑩-3 영냥이 포털은 노출·클릭·도착만 세고, 상담 개인정보를 싣지 않는다 */
{
  const observed = [];
  const impression = boot({
    body: `<a id="portalImpression" href="/yeongnyangi/fortune/?product=saju_mackerel" data-cd-portal-link data-cd-portal-placement="home_hero">영냥이</a>`,
    beforeEval(window) {
      window.IntersectionObserver = class {
        constructor(callback) { this.callback = callback; observed.push(this); }
        observe(target) { this.target = target; }
        unobserve() {}
      };
    },
  });
  impression.window.document.dispatchEvent(new impression.window.Event("DOMContentLoaded"));
  assert.equal(observed.length, 1, "영냥이 포털 노출 관측기가 설치되지 않았다");
  observed[0].callback([{ target: impression.window.document.getElementById("portalImpression"), isIntersecting: true, intersectionRatio: 0.52 }]);
  const impressionEvent = (impression.window.dataLayer || [])
    .map((entry) => Array.from(entry))
    .find((c) => c[0] === "event" && c[1] === "yeongnyangi_portal_impression");
  assert.ok(impressionEvent, "영냥이 포털이 보였는데 yeongnyangi_portal_impression 이 나가지 않았다");
  assert.equal(impressionEvent[2].placement, "home_hero");

  const markup = `
    <a id="portal" href="/yeongnyangi/fortune/?product=saju_mackerel" data-cd-portal-link data-cd-portal-placement="home_hero">영냥이</a>
  `;
  const { window } = boot({ body: markup });
  window.document.getElementById("portal").click();
  const click = (window.dataLayer || [])
    .map((entry) => Array.from(entry))
    .find((c) => c[0] === "event" && c[1] === "yeongnyangi_portal_click");
  assert.ok(click, "영냥이 포털 클릭에서 yeongnyangi_portal_click 이 나가지 않았다");
  assert.equal(click[2].from_service, "ggulggul");
  assert.equal(click[2].to_service, "yeongnyangi");
  assert.equal(click[2].placement, "home_hero");
  assert.equal(click[2].destination, "/yeongnyangi/fortune/");
  for (const forbidden of ["question", "birth", "birthdate", "partner", "result_id"]) {
    assert.ok(!(forbidden in click[2]), `포털 클릭 이벤트에 상담 개인정보 필드 ${forbidden} 가 실렸다`);
  }

  const arrived = boot({ url: "https://code-destiny.com/yeongnyangi/fortune/" });
  arrived.window.sessionStorage.setItem("cd:yeongnyangi:portal-entry", JSON.stringify({
    at: Date.now(),
    from: "ggulggul",
    placement: "home_hero",
  }));
  arrived.window.document.dispatchEvent(new arrived.window.Event("DOMContentLoaded"));
  const arrival = (arrived.window.dataLayer || [])
    .map((entry) => Array.from(entry))
    .find((c) => c[0] === "event" && c[1] === "yeongnyangi_portal_arrival");
  assert.ok(arrival, "영냥이 포털 도착에서 yeongnyangi_portal_arrival 이 나가지 않았다");
  assert.equal(arrival[2].destination, "/yeongnyangi/fortune/");
  assert.equal(arrived.window.sessionStorage.getItem("cd:yeongnyangi:portal-entry"), null, "도착 후 포털 세션 표식이 지워지지 않았다");
}

/* 사주 원석 추천 진입: 셸 결과 카드(#sajuCrystalEntry)의 앵커가 위치 코드만 실어 crystal_entry_click 을 쏜다 */
{
  const { window } = boot({ body: '<a id="crystal" href="/saju/crystals/start/?from=saju_result" data-cd-crystal-entry="saju_result"><img alt=""></a><a id="bad" href="/x/" data-cd-crystal-entry="1990 water">x</a>' });
  window.document.querySelector("#crystal img").click();
  window.document.getElementById("bad").click();
  const clicks = (window.dataLayer || []).map((entry) => Array.from(entry)).filter((c) => c[0] === "event" && c[1] === "crystal_entry_click");
  assert.equal(clicks.length, 1, "원석 진입 클릭은 허용된 위치 코드일 때 한 번만 나가야 한다");
  assert.deepEqual(Object.keys(clicks[0][2]).filter((k) => k !== "send_to"), ["from"]);
  assert.equal(clicks[0][2].from, "saju_result");
  assert.match(SHELL_SOURCE, /id="sajuCrystalEntry"[\s\S]{0,400}data-cd-crystal-entry="saju_result"/, "셸 결과 화면의 원석 진입 카드에 계측 표식이 없다");
}

/* ⑪ 홈 셸에 표식이 실제로 붙어 있고, 결과 페이지에는 없는가 */
{
  const homeStart = SHELL_SOURCE.indexOf('<main id="inputPage"');
  const resultStart = SHELL_SOURCE.indexOf('<article id="resultPage"');
  assert.ok(homeStart > -1, 'index.html 에서 <main id="inputPage"> 를 못 찾았다 — 이 검사가 통째로 안 돌게 된다');
  assert.ok(resultStart > homeStart, 'index.html 에서 <article id="resultPage"> 를 홈 뒤에서 못 찾았다 — 이 검사가 통째로 안 돌게 된다');

  // 🔴 표식을 세기 전에 HTML 주석을 걷어낸다. 주석 안에 리터럴로 적힌
  //    data-cd-funnel-section="..." 을 살아 있는 표식으로 세면, 실제로는 한 개뿐인 면이
  //    "값 중복" 으로 잡혀 가드가 없는 회귀를 만든다 — 2026-09-02 에 실제로 났다(래퍼 div 를
  //    지우지 말라는 주석에 그 속성명을 그대로 적었더니 secondary_panel 이 2개로 세어졌다).
  //    주석은 마크업이 아니므로 이 제거는 검사를 느슨하게 만들지 않는다.
  const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, "");
  const home = stripComments(SHELL_SOURCE.slice(homeStart, resultStart));
  const outsideHome = stripComments(SHELL_SOURCE.slice(0, homeStart) + SHELL_SOURCE.slice(resultStart));
  const marks = [...home.matchAll(/data-cd-funnel-section="([^"]*)"/g)].map((m) => m[1]);

  // 2026-10-17 "직관성" 단순화로 홈 면을 hero·대표 상담·무료 3종·서비스 목록 위주로 줄였다(8 → 5).
  assert.ok(
    marks.length >= 5,
    `홈의 data-cd-funnel-section 표식이 ${marks.length}개다 — 면이 통째로 빠지면 그 면의 클릭이 어디에도 안 잡힌다`,
  );
  assert.equal(
    new Set(marks).size,
    marks.length,
    "표식 값이 중복이다 — 두 면이 한 이름으로 합쳐지면 어느 쪽이 클릭을 만들었는지 분해할 수 없다",
  );
  for (const name of marks) {
    assert.ok(
      /^[a-z][a-z0-9_]*$/.test(name),
      `표식 값 "${name}" 이 snake_case 가 아니다 — GA4 파라미터 값으로 그대로 나가므로 표기가 갈리면 집계가 쪼개진다`,
    );
  }
  assert.equal(
    (outsideHome.match(/data-cd-funnel-section=/g) || []).length,
    0,
    '홈 <main id="inputPage"> 밖에 표식이 있다 — 결과 페이지 클릭이 홈 섹션 클릭으로 집계된다',
  );
}


/* ⑫ 앱 라우터의 크로스셀 면은 전부 분류돼 있어야 한다 */
{
  /**
   * 🔴 손으로 쓴 대상 목록은 가드가 아니다(CLAUDE.md 원칙 10). 그래서 대상은 소스에서 전수 발견한다.
   *
   * 발견 규칙: app/components/ 아래에서 초융합(/fusion-fortune)으로 나가는 면. 크로스셀의 정의상
   * 목적지가 다른 서비스인 링크 묶음이고, 이 레포에서 그 묶음은 예외 없이 초융합을 하나 끼워 넣는다.
   *
   * 실측(2026-08-30): 이 규칙이 5개를 찾았고 그중 ImmersiveRelatedLinks 하나가 표식이 없어,
   * 19개 몰입형 라우트의 "이어서 볼 만한 운세" 클릭이 GA4 어디에도 안 잡히고 있었다.
   */
  const COMPONENT_DIR = path.join(ROOT, "app/components");
  const CROSS_SELL_SURFACES = {
    "FusionCrossSell.tsx": { marked: true },
    "ImmersiveRelatedLinks.tsx": { marked: true },
    "SeoLandingTemplate.jsx": { marked: true },
    // 공용 홈 `/` 랜딩(2026-12-10): 상품으로 나가는 구역 컨테이너에 표식을 단다.
    "HomeLandingSections.tsx": { marked: true },
    // GuideCta.jsx 가 이 표에서 표식(from)을 읽어 단다. 표식 자체는 verify:guide-feature-cta 가 지킨다.
    "guide-cta-targets.js": { marked: false, why: "데이터 표일 뿐 링크를 렌더하지 않는다" },
    // 라우트 이름 목록(몰입형 판정)이라 <a> 가 없다. 전역 크롬은 크로스셀 축이 아니다.
    "AppChrome.tsx": { marked: false, why: "라우트 목록일 뿐 링크를 렌더하지 않는다" },
    "PaymentLoading.tsx": { marked: false, why: "현재 경로에 맞는 결제 완료 안내 문구를 선택할 뿐 링크를 렌더하지 않는다" },
  };

  const walkComponents = (dir) => {
    const found = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) found.push(...walkComponents(full));
      else if (/\.(?:js|jsx|ts|tsx)$/.test(entry.name)) found.push(full);
    }
    return found;
  };

  const discovered = walkComponents(COMPONENT_DIR).filter((full) =>
    fs.readFileSync(full, "utf8").includes("/fusion-fortune"),
  );
  assert.ok(
    discovered.length >= 5,
    `app/components 에서 크로스셀 면을 ${discovered.length}개만 찾았다 — 발견 규칙이 헛돌면 이 검사가 통째로 초록불이 된다`,
  );

  for (const full of discovered) {
    const name = path.basename(full);
    const entry = CROSS_SELL_SURFACES[name];
    assert.ok(
      entry,
      `app/components/${name} 이 초융합으로 나가는데 분류가 없다 — data-cd-cross-sell 을 달거나, 안 다는 이유를 이 표에 적을 것(cross_sell_click 이 조용히 빠진다)`,
    );
    const hasMark = fs.readFileSync(full, "utf8").includes("data-cd-cross-sell");
    if (entry.marked) {
      assert.ok(hasMark, `app/components/${name} 의 data-cd-cross-sell 표식이 사라졌다 — 이 면의 클릭이 어디에도 안 잡힌다`);
    } else {
      assert.ok(entry.why, `app/components/${name} 을 표식 없이 두려면 이유를 적을 것`);
    }
  }

  const names = new Set(discovered.map((full) => path.basename(full)));
  for (const name of Object.keys(CROSS_SELL_SURFACES)) {
    assert.ok(names.has(name), `분류표의 ${name} 이 더는 크로스셀 면이 아니다 — 낡은 선언은 지울 것`);
  }
}

/* ⑬ 앱 런타임에서는 동의 배너를 띄우지 않는다 (2026-09-02) */
{
  /**
   * 앱은 런처가 곧 첫 화면이라 이 오버레이가 첫 인상을 통째로 가린다. 억제는 CSS 가 아니라
   * "띄울지 말지" 를 정하는 지점에 있어야 하고(원칙 6), 그 지점은 배너 IIFE 안의 조기 반환이다.
   *
   * 세 가지를 함께 고정한다 — 셋 중 하나만 어긋나도 억제가 조용히 죽는다:
   *   (a) 억제가 IIFE 블록 **안**에 있을 것 (블록을 못 찾으면 통과가 아니라 실패)
   *   (b) 판정이 정본 window.__cdAppContext.isApp() 일 것
   *       🔴 `!!window.Capacitor` 로 재구현하면 웹뷰 아닌 브라우저까지 앱으로 읽어 웹에서 배너가 사라진다.
   *   (c) 억제가 setTimeout(show, 900) **앞**에 올 것 — 뒤로 가면 타이머가 이미 걸려 배너가 뜬다.
   */
  const MARKER = 'cookie-request-policy-v20260704';
  const scriptStart = SHELL_SOURCE.indexOf(`<script data-marker="${MARKER}">`);
  assert.ok(
    scriptStart > -1,
    `index.html 에서 <script data-marker="${MARKER}"> 를 못 찾았다 — 이 검사가 통째로 안 돌게 된다`,
  );
  const scriptEnd = SHELL_SOURCE.indexOf("</script>", scriptStart);
  assert.ok(scriptEnd > scriptStart, "쿠키 동의 스크립트 블록의 끝을 못 찾았다 — 이 검사가 통째로 안 돌게 된다");
  // 🔴 주석을 걷어낸 뒤에 센다. 억제 코드 옆 주석이 "window.Capacitor 로 재구현하지 말 것" 이라고
  //    경고하는데, 그 문장을 살아 있는 호출로 세면 가드가 자기 경고문에 걸려 실패한다(⑪ 과 같은 계열).
  const consentScript = SHELL_SOURCE.slice(scriptStart, scriptEnd)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");

  const guardAt = consentScript.search(/__cdAppContext[\s\S]{0,240}?isApp\s*\(\s*\)/);
  assert.ok(
    guardAt > -1,
    "쿠키 동의 배너에 앱 억제(window.__cdAppContext.isApp())가 없다 — 앱 첫 화면이 배너에 통째로 가려진다",
  );
  const timerAt = consentScript.indexOf("setTimeout(show,");
  assert.ok(timerAt > -1, "쿠키 배너의 setTimeout(show, …) 를 못 찾았다 — 이 검사가 통째로 안 돌게 된다");
  assert.ok(
    guardAt < timerAt,
    "앱 억제가 setTimeout(show, 900) 뒤에 있다 — 타이머가 이미 걸려 배너가 그대로 뜬다",
  );
  assert.equal(
    (consentScript.match(/window\.Capacitor/g) || []).length,
    0,
    "쿠키 배너가 window.Capacitor 를 직접 본다 — 정본 __cdAppContext.isApp() 만 쓸 것(브라우저 과탐지로 웹에서 배너가 사라진다)",
  );
}

/* ⑩-4 홈 질문 타일 선택은 question_select 로 따로 센다(탭은 home_section_click 대상이 아니다) */
{
  const start = SHELL_SOURCE.indexOf(`<script data-marker="cd-concern-pick-v20260824">`);
  assert.ok(start >= 0, "질문 섹션 토글 스크립트를 찾지 못했다");
  const body = SHELL_SOURCE.slice(start, SHELL_SOURCE.indexOf("</script>", start));
  assert.match(body, /cdTrack\('question_select', \{[^}]*question_id: picked/, "질문 타일 선택에서 question_select(question_id) 발화가 사라졌다");
}

/* ⑭ 공통 스텝 플로우 이벤트(2026-11-20, docs/context/guided-step-flow-spec.md §7)
 *   - 네 이름 모두 리터럴로 발견되고(⑨ 의 점유 목록에 들어간다) GA4 이름 규칙(소문자 snake, 40자)을 지킨다.
 *   - 발화 지점은 guided-flow-analytics.ts 하나 — 기능마다 따로 쏘면 같은 단계가 두 번 집계된다.
 *   - 분해 파라미터 5종을 싣고, docs/analytics-kpi.md 인벤토리에 등록돼 있다. */
{
  const GUIDED = ["guided_step_view", "guided_step_complete", "guided_flow_complete", "guided_flow_abandon"];
  const MODULE = "app/components/guided-flow/guided-flow-analytics.ts";
  const discovered = collectEmittedEventNames();
  const kpiDoc = fs.readFileSync(path.join(ROOT, "docs/analytics-kpi.md"), "utf8");
  const moduleSource = fs.readFileSync(path.join(ROOT, MODULE), "utf8");
  const owners = new Map(GUIDED.map((name) => [name, []]));
  const scan = (dir) => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) { if (!["node_modules", ".next", "dist", "out"].includes(entry.name)) scan(rel); continue; }
      if (!/\.(?:js|jsx|mjs|ts|tsx)$/.test(entry.name)) continue;
      const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
      for (const name of GUIDED) if (new RegExp(`(?:cdTrack|trackEvent)\\(\\s*["']${name}["']`).test(text)) owners.get(name).push(rel);
    }
  };
  for (const dir of ["js", "app", "lib"]) scan(dir);
  for (const name of GUIDED) {
    assert.ok(discovered.has(name), `${name} 을 발화 리터럴로 찾지 못했다 — ${MODULE} 가 이름을 변수로 넘기면 ⑨ 가 못 막는다`);
    assert.match(name, /^[a-z][a-z0-9_]{0,39}$/, `${name} 이 GA4 이벤트 이름 규칙을 어긴다`);
    assert.deepEqual(owners.get(name), [MODULE], `${name} 발화 지점이 ${MODULE} 하나가 아니다: ${owners.get(name).join(", ")}`);
    assert.ok(kpiDoc.includes("`" + name + "`"), `${name} 이 docs/analytics-kpi.md 이벤트 인벤토리에 없다`);
  }
  for (const param of ["feature_id", "surface", "flow_id", "step_id", "step_index"]) {
    assert.ok(moduleSource.includes(`${param}:`), `${MODULE} 가 분해 파라미터 ${param} 을 싣지 않는다`);
  }
}

console.log("[verify-analytics-events] 통과 — consent 순서·상태 3종 · share_receive · retention_visit · cross_sell_click · 검색 CTA primary/related/directory/next_step 공개값·단일 발화 · 실제 카탈로그 계측 · 깨진 ID no-op · page_view 단일 발화 · useAnalytics 훅 계약 · home_section_click 위임 · 영냥이 포털 클릭/도착 · 홈 셸 표식 · 앱 라우터 크로스셀 면 분류 · 배너 앱 억제 · 스텝 플로우 이벤트");
