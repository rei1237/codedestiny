/**
 * `?action=` 딥링크 진입의 정합성 가드.
 *
 * 왜 필요한가 (2026-08-23 실사고):
 *   랜딩(app/components/FeatureLandingPage.tsx)과 홈 허브(HomeServiceSections.tsx)의 기능 링크는
 *   `/index.html?action=<name>` 형태다. 이 URL 을 해석하는 디스패처가 셸에 두 개 있다.
 *     ① js/core/index-inline-runtime.js 의 __cdRunRouteActionOnce  (DOMContentLoaded+0, 타일 경유)
 *     ② js/inline/legacy-action-launcher.js                        (load+0, 전역 함수 직접 호출)
 *   ②에 "action -> 라우트" 하드 이동 표(flowerRouteMap)가 있으면 랜딩이 내보낸 action 이 다시
 *   랜딩으로 되던져져 **무한 왕복**이 된다 — 운명의 꽃 4종이 그렇게 실행 불가였다. 그 표는
 *   76fcc0ca5 에서 한 번 지워졌다가 ee4cb8fd2 에서 되살아났다(같은 실수 2회).
 *   같은 커밋이 ②의 정규식에서 `^start...` 도 떨궈 startCrystalSoulTarot·startIjikTarot 은
 *   ①②  어느 쪽도 잡지 않는 **미디스패치** 상태가 됐다(눌러도 홈에 머문다).
 *
 * fail-closed: 검사 대상을 손으로 열거하지 않고 소스에서 전수 추출한다. 추출이 0건이면 실패한다.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const LAUNCHER_REL = "js/inline/legacy-action-launcher.js";
const RUNTIME_REL = "js/core/index-inline-runtime.js";
const UI_BINDINGS_REL = "js/core/uiBindings.js";
const HUB_REL = "app/components/HomeServiceSections.tsx";
const LANDING_REL = "app/components/FeatureLandingPage.tsx";

const SHELL_REL = "index.html";

const launcher = read(LAUNCHER_REL);
const runtime = read(RUNTIME_REL);
const uiBindings = read(UI_BINDINGS_REL);
const shell = read(SHELL_REL);
const hub = read(HUB_REL);
const landing = read(LANDING_REL);

/** `const <name> ... {` 부터 첫 `\n};` 까지의 본문. 못 찾으면 던진다(가드가 조용히 통과하지 않게). */
function objectBody(source, declaration, label) {
  const start = source.indexOf(declaration);
  assert.ok(start >= 0, `${label}: "${declaration}" 를 찾지 못했다 — 선언이 바뀌었으면 이 가드도 고칠 것`);
  const end = source.indexOf("\n};", start);
  assert.ok(end > start, `${label}: "${declaration}" 의 끝(\\n};)을 찾지 못했다`);
  return source.slice(start, end);
}

function stringPairs(body) {
  return [...body.matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]);
}

/** 홈 허브: 카드 href -> 이동 대상. 대상이 `?action=` 이면 그 카드가 액션을 내보낸다. */
const hubPairs = stringPairs(objectBody(hub, "const MAIN_ACTION_ROUTE_MAP", HUB_REL));
/** 랜딩: 라우트 -> 그 라우트의 실행 CTA 가 내보내는 액션. */
const landingPairs = stringPairs(objectBody(landing, "const ACTION_MAP", LANDING_REL));

/** 액션 -> 그 액션을 내보내는 라우트 집합. */
const emitters = new Map();
function addEmitter(action, route) {
  if (!emitters.has(action)) emitters.set(action, new Set());
  emitters.get(action).add(route);
}
for (const [route, target] of hubPairs) {
  const match = /[?&]action=([A-Za-z0-9_]+)/.exec(target);
  if (match) addEmitter(match[1], route);
}
for (const [route, action] of landingPairs) addEmitter(action, route);

/** 셸 런타임 허용목록(① 이 잡는 액션). */
const allowBody = objectBody(runtime, "var __cdRouteActionAllowList", RUNTIME_REL);
const allowList = new Set(
  [...allowBody.matchAll(/^\s*([A-Za-z0-9_]+)\s*:\s*true/gm)].map((m) => m[1]),
);

const uiAllowBody = objectBody(uiBindings, "const __cdRouteActionAllowList", UI_BINDINGS_REL);
const uiAllowList = new Set(
  [...uiAllowBody.matchAll(/^\s*([A-Za-z0-9_]+)\s*:\s*true/gm)].map((m) => m[1]),
);

/** 런처가 실제로 쓰는 정규식(② 가 잡는 액션). 하드코딩하지 않고 소스에서 읽는다. */
const launcherOpenRe = (() => {
  const m = /var isOpenAction = \/(.+?)\/\.test\(action\)/.exec(launcher);
  assert.ok(m, `${LAUNCHER_REL}: isOpenAction 정규식을 찾지 못했다`);
  return new RegExp(m[1]);
})();

test("진입 액션 표가 실제로 추출된다 (fail-closed)", () => {
  assert.ok(hubPairs.length > 30, `홈 허브 라우트 표 추출 ${hubPairs.length}건 — 파서가 빗나갔다`);
  assert.ok(landingPairs.length > 20, `랜딩 ACTION_MAP 추출 ${landingPairs.length}건 — 파서가 빗나갔다`);
  assert.ok(allowList.size > 20, `허용목록 추출 ${allowList.size}건 — 파서가 빗나갔다`);
  assert.ok(emitters.size > 20, `진입 액션 추출 ${emitters.size}건 — 파서가 빗나갔다`);
});

test("fallback 런타임과 uiBindings 의 인페이지 액션 허용목록이 같다", () => {
  assert.deepEqual(
    [...uiAllowList].sort(),
    [...allowList].sort(),
    `${UI_BINDINGS_REL} 와 ${RUNTIME_REL} 의 허용목록이 다르면 같은 링크가 로드 순서에 따라 이동하거나 시트를 연다`,
  );
  assert.ok(uiAllowList.has("dpOpenList"), "마이 → 프로필은 문서 이동 없이 현재 시트에서 열려야 한다");
});

test("허브·랜딩이 내보내는 모든 action 은 디스패처가 잡는다", () => {
  const undispatched = [...emitters.keys()]
    .filter((action) => !allowList.has(action) && !launcherOpenRe.test(action))
    .sort();
  assert.deepEqual(
    undispatched,
    [],
    `어느 디스패처도 잡지 않는 진입 액션이 있다(홈 셸에 도착해도 아무 것도 열리지 않는다). ` +
      `${RUNTIME_REL} 의 __cdRouteActionAllowList 에 추가할 것 — ` +
      `런처 정규식을 넓히는 방식은 __cdRequireTileLockGate 를 건너뛰므로 유료 기능에 쓰지 말 것: ${undispatched.join(", ")}`,
  );
});

test("첫 터치 전에도 관상·전생 관상과 MBTI 동물 궁합 딥링크가 필요한 스크립트를 순서대로 불러온다", async () => {
  const requests = [];
  const loaders = vm.runInNewContext(
    objectBody(runtime, "var __cdLazyActionLoaders = {", RUNTIME_REL) + "\n}; __cdLazyActionLoaders",
    { __cdLoadScriptOnce: async (src) => { requests.push(src.split("?")[0]); } },
  );
  await loaders.openPhysiognomyApp();
  assert.deepEqual(requests.splice(0), ["/AnalysisEngine.js", "/PhysiognomyUI.js"]);
  await loaders.openPastLifeFaceApp();
  assert.deepEqual(requests.splice(0), ["/AnalysisEngine.js", "/PastLifeFaceUI.js"]);
  await loaders.openMbtiModal();
  assert.deepEqual(requests, ["/js/astral-soul.js"]);
});

test("모바일 첫 진입 때 MBTI 선택 버튼이 쓰는 지연 스타일을 원래 URL로 활성화한다", async () => {
  const { JSDOM } = require("jsdom");
  const start = shell.indexOf('<div id="astralModal"');
  const end = shell.indexOf('<div id="goldenGrainChargeModalRoot"', start);
  const deferred = shell.match(/<link\b[^>]*data-cd-noncritical-style-src="\/styles\/fortune-ui\.css[^"]*"[^>]*>/);
  assert.ok(start >= 0 && end > start && deferred);
  const dom = new JSDOM(deferred[0] + shell.slice(start, end), { runScripts: "outside-only", pretendToBeVisual: true });
  try {
    const { window } = dom;
    const sheet = window.document.querySelector("link");
    assert.equal(sheet.hasAttribute("href"), false);
    window._cdOpenPaidServiceGate = async () => ({ status: "granted" });
    window.eval(read("js/astral-soul.js"));
    await window.openMbtiModal();
    assert.equal(sheet.getAttribute("href"), sheet.getAttribute("data-cd-noncritical-style-src"));
    assert.equal(sheet.media, "all");
    assert.equal(sheet.rel, "stylesheet");
    assert.equal(window.document.querySelectorAll("#astralGrid [data-code]").length, 16);
  } finally {
    dom.window.close();
  }
});

test("런처는 action 을 그 action 의 출처 라우트로 되돌리지 않는다 (왕복 금지)", () => {
  const offenders = [];
  for (const [action, routes] of emitters) {
    for (const route of routes) {
      const normalized = route.replace(/\/$/, "");
      const literals = [`"${route}"`, `'${route}'`, `"${normalized}"`, `'${normalized}'`];
      if (literals.some((literal) => launcher.includes(literal))) {
        offenders.push(`${action} -> ${route}`);
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `${LAUNCHER_REL} 이 진입 액션의 출처 라우트를 문자열로 들고 있다. ` +
      `그 라우트로 되던지면 랜딩 <-> 셸 무한 왕복이 된다(과거 flowerRouteMap): ${offenders.join(", ")}`,
  );
});

test("런처는 셸 런타임이 이미 잡은 action 을 다시 실행하지 않는다 (단일비행)", () => {
  assert.match(
    launcher,
    /if \(window\.__cdRouteActionHandled\) return;/,
    `${LAUNCHER_REL}: 단일비행 가드가 없다 — 런타임과 런처가 같은 action 을 두 번 실행해 결제 게이트가 두 번 뜬다`,
  );
  assert.match(
    runtime,
    /window\.__cdRouteActionHandled = action;/,
    `${RUNTIME_REL}: __cdRouteActionHandled 를 세우지 않으면 런처의 단일비행 가드가 죽는다`,
  );
});

test("런타임은 타일을 찾은 뒤에만 action 을 선점한다", () => {
  const fn = runtime.slice(runtime.indexOf("function __cdRunRouteActionOnce"));
  const body = fn.slice(0, fn.indexOf("\n}\n") + 2);
  const claimAt = body.indexOf("window.__cdRouteActionHandled = action;");
  const lookupAt = body.indexOf("__cdFindRouteActionElement(action)");
  assert.ok(claimAt > 0 && lookupAt > 0, `${RUNTIME_REL}: __cdRunRouteActionOnce 본문을 읽지 못했다`);
  assert.ok(
    claimAt > lookupAt,
    `${RUNTIME_REL}: 타일을 찾기 전에 __cdRouteActionHandled 를 세우고 있다. ` +
      `셸에 data-action 타일이 없는 허용목록 액션(navigateToVedic·openSajuAnimalPage 등)은 ` +
      `런타임이 선점만 하고 실행은 못 하는데, 그 플래그가 런처 폴백까지 막아 액션이 통째로 죽는다.`,
  );
});

test("무료 홈 진입 딥링크는 홈에 카드가 없어도 열린다 (2026-12-28 홈 정리)", () => {
  // 홈의 기본 운세 6칸을 걷어내면서 cdHomeZiweiEntry·cdOpenAllFortunes 의 타일이 사라졌다. 런처 폴백은 이 이름들을 모른다.
  const start = runtime.indexOf("function __cdRunRouteActionOnce");
  const body = runtime.slice(start, runtime.indexOf("\n}\n", start) + 2);
  const run = (action) => {
    const calls = [];
    const win = {};
    const scope = {
      __cdRouteActionAllowList: { [action]: true },
      __cdGetRouteActionParam: () => action,
      __cdFindRouteActionElement: () => null,
      __cdInvokeAction: (invoked, el) => calls.push([invoked, el.attrs["data-action"]]),
      __cdApplySeoLandingEntryHandoff: () => {},
      __cdReleaseDeepLinkBootCover: () => {},
      __cdReleaseDeepLinkCoverWhenModalVisible: () => {},
    };
    const doc = { createElement: () => ({ attrs: {}, setAttribute(key, value) { this.attrs[key] = value; } }) };
    new Function("window", "document", ...Object.keys(scope), `${body}; __cdRunRouteActionOnce();`)(win, doc, ...Object.values(scope));
    return { calls, handled: win.__cdRouteActionHandled };
  };
  for (const action of ["cdHomeZiweiEntry", "cdHomeSukuyoEntry", "cdHomeVedicEntry", "cdHomeAstroEntry", "cdHomeTarotEntry", "cdOneStepFreeSajuEntry", "cdOpenAllFortunes"]) {
    assert.deepEqual(run(action), { calls: [[action, action]], handled: action }, action);
  }
  // 잠금 속성이 필요한 액션은 타일 없이 열지 않는다.
  assert.deepEqual(run("startCompatibilityReading"), { calls: [], handled: undefined });
});

test("런타임 타일 탐색은 모바일 컬렉션 가상화로 떼어 둔 카드도 본다 (2026-11-21 자존감 타로)", () => {
  // 모바일은 닫힌 컬렉션 카드를 문서에서 떼어 collection.__cdLazyCards 에만 둔다. 러너가 그 뒤에 돌면
  // 타일을 못 찾고, 런처 폴백은 지연 로더를 부르지 않아 자존감·재회 타로 딥링크가 열리지 않았다.
  const fn = runtime.slice(runtime.indexOf("function __cdFindRouteActionElement"));
  const body = fn.slice(0, fn.indexOf("\n}\n") + 2);
  assert.ok(body.length > 40, `${RUNTIME_REL}: __cdFindRouteActionElement 본문을 읽지 못했다`);
  assert.match(body, /__cdLazyCards/, `${RUNTIME_REL}: __cdFindRouteActionElement 가 __cdLazyCards 를 보지 않는다`);
  assert.match(shell, /collection\.__cdLazyCards = collectionCards\(grid\)/, `${SHELL_REL}: 모바일 가상화가 __cdLazyCards 를 더 이상 채우지 않는다 — 런타임 탐색도 함께 고칠 것`);
});

// <template> 안의 마크업은 문서에 붙지 않는다(꽃정원 펼침 목록은 처음 열 때 넣는다). 런타임처럼 빼고 읽는다.
const liveShell = shell.replace(/<template\b[^>]*>[\s\S]*?<\/template>/g, "");

/** 셸 타일의 `data-action` -> 그 타일이 물고 있는 유료 키. 없으면 null. */
function shellTileFeatureKey(action) {
  const at = liveShell.indexOf(`data-action="${action}"`);
  if (at < 0) return null;
  const window_ = liveShell.slice(at, at + 700);
  const lockKey = /data-tile-lock-key="([^"]+)"/.exec(window_);
  const featureKey = /data-feature-key="([^"]+)"/.exec(window_);
  return (lockKey && lockKey[1]) || (featureKey && featureKey[1]) || null;
}

test("랜딩이 표시하는 가격 키가 셸 타일이 실제로 물리는 키와 같다", () => {
  const paidBody = objectBody(landing, "const PAID_SLUG_META", LANDING_REL);
  const paidPairs = [...paidBody.matchAll(/"([^"]+)":\s*\{\s*featureKey:\s*"([^"]+)"/g)]
    .map((m) => [m[1], m[2]]);
  assert.ok(paidPairs.length > 5, `PAID_SLUG_META 추출 ${paidPairs.length}건 — 파서가 빗나갔다`);

  const routeToAction = new Map(landingPairs);
  const mismatches = [];
  let compared = 0;
  for (const [route, landingKey] of paidPairs) {
    const action = routeToAction.get(route);
    if (!action) continue;
    const tileKey = shellTileFeatureKey(action);
    if (!tileKey) continue;
    compared += 1;
    if (tileKey !== landingKey) mismatches.push(`${route}: 랜딩=${landingKey} vs 셸 타일=${tileKey}`);
  }
  assert.ok(compared > 5, `대조된 유료 랜딩 ${compared}건 — 셸 타일 파서가 빗나갔다`);
  assert.deepEqual(
    mismatches,
    [],
    `랜딩이 광고하는 가격과 셸이 실제로 받는 가격이 다르다. ` +
      `랜딩 PAID_SLUG_META 의 featureKey 는 셸 타일의 data-tile-lock-key 와 같아야 한다: ${mismatches.join(", ")}`,
  );
});

test("타로 랜딩 CTA 는 /ggulggul/?action= 으로 직행하고 다른 기능은 /index.html?action= 을 유지한다 (R4-1, 2026-11-21)", () => {
  const src = read(LANDING_REL);
  assert.match(src, /action && basePath\.startsWith\("\/tarot\/"\)\s*\?\s*`\/ggulggul\/\?action=\$\{encodeURIComponent\(action\)\}`/);
  assert.match(src, /:\s*action\s*\?\s*`\/index\.html\?action=\$\{encodeURIComponent\(action\)\}`/);
});
