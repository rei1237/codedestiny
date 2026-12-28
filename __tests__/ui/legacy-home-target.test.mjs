import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, transformSync } from "esbuild";
import { consultListTarget, exploreTarget, legacyHomeTarget } from "../../lib/navigation/legacy-home-target.mjs";
import {RUNTIME_LOCALES} from '../../lib/i18n/locale-normalize.js';
import { BRAND_FACTS } from "../../lib/brand/brand-facts.mjs";

test('language selection stays on Yeongnyangi, while paid legacy returns keep their target',()=>{
 for(const locale of RUNTIME_LOCALES){
  assert.equal(legacyHomeTarget(`?lang=${locale}`),null);
  assert.equal(legacyHomeTarget(`?lang=${locale}&paymentId=original`,'#result'),`/ggulggul/?lang=${locale}&paymentId=original#result`);
 }
});

test("new home and its anchors retain campaign attribution", () => {
  for (const hash of ["", "#home", "#readings", "#recommendations", "#room"]) {
    assert.equal(legacyHomeTarget("?utm_source=kakao", hash), null);
    assert.equal(legacyHomeTarget("?gclid=a&gbraid=b&wbraid=c", hash), null);
  }
});
test("legacy payment returns, service inputs and shared fragments survive verbatim", () => {
  assert.equal(legacyHomeTarget("?paymentId=original&code=success", "#result"), "/ggulggul/?paymentId=original&code=success#result");
  assert.equal(legacyHomeTarget("?feature=ziwei&year=1990", ""), "/ggulggul/?feature=ziwei&year=1990");
  assert.equal(legacyHomeTarget("", "#saju-result"), "/ggulggul/#saju-result");
});

test("question guides stay on the new home while payment parameters still leave", () => {
 assert.equal(legacyHomeTarget("?question=money", "#questions"), null);
 assert.equal(legacyHomeTarget("?question=money&paymentId=original", "#questions"), "/ggulggul/?question=money&paymentId=original#questions");
});

// Execute the real component with the props wired by the actual home page.
// Helper-only tests cannot catch a defaultTarget that redirects every visit.
const homeSource = readFileSync(new URL("../../app/page.js", import.meta.url), "utf8");
const homeEntries = homeSource.match(/<LegacyHomeEntry\b[^>]*\/>/g) || [];
assert.equal(homeEntries.length, 1, "the home must retain one legacy return handler");
const homeEntryCode = transformSync(homeEntries[0], {
  loader: "jsx", jsxFactory: "mount", jsx: "transform",
}).code;
const componentBundle = await build({
  entryPoints: [fileURLToPath(new URL("../../app/components/LegacyHomeEntry.tsx", import.meta.url))],
  bundle: true, platform: "node", format: "cjs", write: false, external: ["react"],
});

function homeRedirects(search = "", hash = "", { anchors = [], standalone = false, appBuild = false } = {}) {
  const redirects = [];
  const effects = [];
  const componentModule = { exports: {} };
  runInNewContext(componentBundle.outputFiles[0].text, {
    module: componentModule, URL, URLSearchParams,
    process: { env: { NEXT_PUBLIC_RUNTIME_TARGET: appBuild ? "mobile-app" : "web" } },
    window: {
      location: { search, hash, origin: "https://code-destiny.com", replace: target => redirects.push(target) },
      matchMedia: query => ({ matches: standalone && query === "(display-mode: standalone)" }),
    },
    document: { getElementById: id => (anchors.includes(id) ? {} : null) },
    require(name) {
      assert.equal(name, "react");
      return { useEffect: effect => effects.push(effect) };
    },
  });
  runInNewContext(homeEntryCode, {
    LegacyHomeEntry: componentModule.exports.default,
    mount: (Component, props) => Component(props || {}),
  });
  assert.equal(effects.length, 1, "the home entry effect must execute");
  effects.forEach(effect => effect());
  return redirects;
}

// 2026-10-15: `/` is the brand home. Plain visits, campaign links and its own anchors stay.
test("brand home stays put for plain visits, campaign links and its own anchors", () => {
  assert.deepEqual(homeRedirects(), []);
  assert.deepEqual(homeRedirects("?utm_source=google&utm_campaign=free-fortune"), []);
  assert.deepEqual(homeRedirects("", "#homeCardTitle", { anchors: ["homeCardTitle"] }), []);
});

test("app anchors preserve their destination while installed apps keep the chooser", () => {
  assert.deepEqual(homeRedirects("?utm_source=google&utm_campaign=free-fortune", "#readings"), ["/ggulggul/?utm_source=google&utm_campaign=free-fortune#readings"]);
  assert.deepEqual(homeRedirects("", "", { standalone: true }), []);
});

test("the mobile app bundle starts on the service chooser", () => {
  assert.deepEqual(homeRedirects("", "", { appBuild: true }), []);
  assert.deepEqual(homeRedirects("?utm_source=app", "", { appBuild: true }), []);
});

test("home component preserves question guides and their campaign attribution", () => {
  assert.deepEqual(homeRedirects("?question=money&utm_source=google", "#questions"), [
    "/yeongnyangi/?question=money&utm_source=google#questions",
  ]);
});

test("home component prioritizes legacy payment returns over question guides", () => {
  assert.deepEqual(homeRedirects("?paymentId=original&code=success", "#result"), [
    "/ggulggul/?paymentId=original&code=success#result",
  ]);
  assert.deepEqual(homeRedirects("?question=money&paymentId=original", "#questions"), [
    "/ggulggul/?question=money&paymentId=original#questions",
  ]);
});

test("the old home tabs open the matching Explore state and nothing else moves", () => {
  assert.deepEqual(homeRedirects("", "#search"), ["/ggulggul/services/?focus=search"]);
  assert.deepEqual(homeRedirects("", "#play"), ["/ggulggul/services/?topic=fun"]);
  for (const [search, hash] of [["", ""], ["", "#home"], ["?paymentId=original", "#search"], ["?question=money", "#play"]]) {
    assert.equal(exploreTarget(search, hash), null, search + hash);
  }
});

// 앱에는 워커가 없어서 화면이 옮긴다. 웹에서 화면까지 온 요청도 워커 301 과 같은 곳으로 가야 한다.
test("the old consultation list forwards like the worker and keeps every return value", async () => {
  const workerSource = readFileSync(new URL("../../public/_worker.js", import.meta.url), "utf8");
  const worker = (await import("data:text/javascript;base64," + Buffer.from(workerSource).toString("base64"))).default;
  const page = await build({
    entryPoints: [fileURLToPath(new URL("../../app/consultations/ConsultationsRedirect.tsx", import.meta.url))],
    bundle: true, platform: "node", format: "cjs", jsx: "automatic", write: false, external: ["react", "react/jsx-runtime"],
    plugins: [{ name: "i18n", setup: b => {
      b.onResolve({ filter: /^@\/lib\/i18n\/useT$/ }, () => ({ path: "useT", namespace: "stub" }));
      b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const useTPick = () => (key, current) => current;" }));
    } }],
  });
  const open = (search, hash, appBuild) => {
    const moved = [], effects = [], hrefs = [], pageModule = { exports: {} };
    const jsx = (type, props) => { if (type === "a") hrefs.push(props.href); return null; };
    runInNewContext(page.outputFiles[0].text, {
      module: pageModule, URLSearchParams, process: { env: { NEXT_PUBLIC_RUNTIME_TARGET: appBuild ? "mobile-app" : "web" } },
      window: { location: { search, hash, replace: to => moved.push(to) } },
      require: name => (name === "react" ? { useEffect: effect => effects.push(effect) } : { jsx, jsxs: jsx }),
    });
    pageModule.exports.default();
    effects.forEach(effect => effect());
    return { moved, hrefs };
  };
  for (const search of ["", "?utm_source=a&utm_campaign=x%20y", "?paymentId=original&code=success&txId=t%2B1", "?view=old&lang=ja"]) {
    const response = await worker.fetch(new Request("https://code-destiny.com/consultations/" + search), {}, {});
    const web = response.headers.get("location").replace("https://code-destiny.com", "");
    assert.deepEqual(open(search, "#result", false), { moved: [web + "#result"], hrefs: ["/ggulggul/services/?view=consult"] });
    // 설치 앱은 셸과 같이 파일 주소로 연다.
    assert.deepEqual(open(search, "", true), { moved: [web.replace("/services/", "/services/index.html")], hrefs: ["/ggulggul/services/index.html?view=consult"] });
  }
  assert.equal(new URLSearchParams(consultListTarget("?paymentId=original").split("?")[1]).get("paymentId"), "original");
});

// 셸 첫머리 스크립트를 그대로 돌린다. 모르는 값이 하나라도 붙으면 결제·로그인 복귀일 수 있어 옮기지 않는다.
test("old shell list links open Explore before the shell paints", () => {
  const shell = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  const code = shell.match(/<script data-marker="cd-explore-redirect-v20261228">([\s\S]*?)<\/script>/)[1];
  const open = (path, search, hash, app = false) => {
    const moved = [];
    const window = { location: { pathname: path, search, hash, replace: to => moved.push(to) }, __cdAppContext: { isApp: () => app } };
    if (app) window.Capacitor = { isNativePlatform: () => true };
    runInNewContext(code, { window, location: window.location, URLSearchParams, decodeURIComponent, encodeURIComponent, setTimeout() {}, document: { documentElement: { classList: { add() {}, remove() {} } } } });
    return moved[0] || null;
  };
  for (const [path, search, hash, expected] of [
    ["/ggulggul/", "", "#services", "/ggulggul/services/"],
    ["/ggulggul/", "", "#cdServiceIndex", "/ggulggul/services/"],
    ["/ggulggul/", "", "#homeFinder", "/ggulggul/services/?focus=search"],
    ["/ggulggul/", "", "#cdFinder", "/ggulggul/services/"],
    ["/ggulggul/", "", "#homeConcerns", "/ggulggul/services/"],
    ["/ggulggul/", "", "#cdConcernPick", "/ggulggul/services/"],
    ["/en/", "", "#homeConcerns", "/en/ggulggul/services/"],
    ["/ggulggul/", "", "#services/nope", "/ggulggul/services/"],
    ["/ggulggul/", "", "#services/love", "/ggulggul/services/?topic=love"],
    ["/ggulggul/", "", "#services/tarot", "/ggulggul/services/?method=tarot"],
    ["/en/", "", "#services/work", "/en/ggulggul/services/?topic=work"],
    ["/ggulggul/", "?action=cdOpenAllFortunes&utm_source=k", "", "/ggulggul/services/?utm_source=k"],
    ["/ggulggul/", "?paymentId=x", "#services", null],
    ["/ggulggul/", "?code=a&state=b", "", null],
    ["/ggulggul/", "?action=openTarotModal", "", null],
    ["/ggulggul/", "", "#today", null],
    ["/ggulggul/", "", "#questionShelf", null],
    ["/ggulggul/", "", "", null],
  ]) assert.equal(open(path, search, hash), expected, path + search + hash);
  assert.equal(new URLSearchParams(open("/ggulggul/", "?q=재회", "#homeFinder").split("?")[1]).get("q"), "재회");
  // 설치 앱은 dist 를 그대로 열어서 폴더 주소가 통하지 않는다.
  assert.equal(open("/index.html", "", "#services/love", true), "/ggulggul/services/index.html?topic=love");
});

test("static shell entries use document navigation instead of Next RSC prefetch", () => {
  // 2026-10-16: the only /ggulggul/ entry is card I, which renders <a> through its `external` flag.
  assert.equal(BRAND_FACTS.service.appEntryPath, "/ggulggul/");
  assert.match(homeSource, /href: service\.appEntryPath, external: true\b/);
  assert.match(homeSource, /<NativeHomeCardLink \{\.\.\.linkProps\}[^>]*external=\{card\.external\}/);
  const cardSource = readFileSync(new URL('../../app/components/NativeHomeCopy.tsx', import.meta.url), 'utf8');
  assert.match(cardSource, /return external\s*\? <a \{\.\.\.props\}/);
  assert.doesNotMatch(homeSource, /<Link\b[^>]*\bhref="\/ggulggul\//, "/ggulggul/ has no Next RSC payload; it needs a full document navigation");
});

test("installed launch settings point to the two-service home", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.start_url, "/");
  const nativeConfig = readFileSync(new URL("../../apps/mobile/capacitor.config.ts", import.meta.url), "utf8");
  assert.ok(nativeConfig.includes('appStartPath: "/index.html"'));
});

test("홈에는 옛 검색·놀이터 화면이 없고, 결제 복귀 앵커와 진행 중인 결과 안내는 남아 있다", () => {
  const home = readFileSync(new URL("../../app/components/ExploreHome.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(home, /type="search"|searchCatalog|playIds|tab\s*===/);
  assert.match(home, /<span id="search" hidden\/><span id="play" hidden\/>/);
  assert.match(home, /<DeliveryProgress /);
  assert.match(home, /exploreTarget\(location\.search, location\.hash\)/);
});
