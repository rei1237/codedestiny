const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const vm = require("node:vm");
const { buildSync } = require("esbuild");
const { JSDOM } = require("jsdom");
const React = require("react");
const { renderToString } = require("react-dom/server");

const lib = path.join(__dirname, "../../app/_lib");
const bundle = buildSync({
  stdin: {
    contents: 'export * from "./auth-store"; export { persistSanitizedAuthUser, markAuthUserCacheVerified } from "./auth-storage";',
    resolveDir: lib,
  },
  bundle: true, platform: "node", format: "cjs", packages: "external", write: false,
}).outputFiles[0].text;

function loadStore(window, fetch) {
  const compiledModule = { exports: {} };
  vm.runInNewContext(bundle, {
    module: compiledModule, exports: compiledModule.exports, require, process, fetch, Response, Request, Headers, URL,
    setTimeout, clearTimeout, AbortController, AbortSignal, console,
    window, document: window?.document, navigator: window?.navigator,
    localStorage: window?.localStorage, sessionStorage: window?.sessionStorage, CustomEvent: window?.CustomEvent,
  });
  return compiledModule.exports;
}

function view(store, seen) {
  return function Account() {
    const state = store.useAuthStore();
    const value = state.isAuthenticated ? state.user.id : "guest";
    seen.push(value);
    return React.createElement(state.isAuthenticated ? "button" : "a", null, value);
  };
}

test("정적 HTML과 일치한 뒤 검증한 계정을 복원하며 늦게 도착한 이전 세션이 다른 계정을 덮지 않는다", async () => {
  const owner = { id: "archived-owner", name: "보관 계정" };
  const other = { id: "second-owner", name: "다른 계정" };
  const server = loadStore(undefined, () => { throw new Error("서버 렌더에서 요청 발생"); });
  const serverHtml = renderToString(React.createElement(view(server, [])));
  assert.equal(serverHtml, "<a>guest</a>");

  const dom = new JSDOM('<div id="root">' + serverHtml + "</div>", { url: "http://127.0.0.1/records/" });
  const previous = { window: global.window, document: global.document, act: global.IS_REACT_ACT_ENVIRONMENT };
  global.window = dom.window;
  global.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  let root, finishRefresh;
  const requests = [];
  const pending = new Promise(resolve => { finishRefresh = resolve; });
  const fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url, dom.window.location.origin);
    requests.push([init?.method || "GET", url.pathname]);
    if (url.pathname === "/api/auth/me") return pending;
    if (["/api/auth/logout", "/api/me/access-state"].includes(url.pathname))
      return Response.json({ ok: true, userId: other.id });
    throw new Error("예상 밖의 요청 " + url.pathname);
  };
  dom.window.fetch = fetch;
  try {
    const cache = loadStore(dom.window, fetch);
    cache.persistSanitizedAuthUser(owner);
    cache.markAuthUserCacheVerified(owner);
    const client = loadStore(dom.window, fetch);
    assert.equal(client.getAuthState().user.id, owner.id);
    const seen = [], errors = [];
    const Account = view(client, seen);
    const { hydrateRoot } = require("react-dom/client");
    await React.act(async () => {
      root = hydrateRoot(dom.window.document.getElementById("root"), React.createElement(Account),
        { onRecoverableError: error => errors.push(error.message) });
    });
    assert.deepEqual(errors, []);
    assert.equal(seen[0], "guest");
    assert.equal(dom.window.document.querySelector("button").textContent, owner.id);

    const refresh = client.refreshAuth({ force: true, silent: true });
    assert.equal(dom.window.document.querySelector("button").textContent, owner.id);
    await React.act(async () => { await client.logout(); });
    assert.equal(dom.window.document.querySelector("#root").textContent, "guest");
    await React.act(async () => {
      client.hydrateAuthSuccessUser(other);
      finishRefresh(Response.json({ ok: true, authenticated: true, user: owner }));
      await refresh;
    });
    assert.equal(dom.window.document.querySelector("#root").textContent, other.id);
    assert.equal(client.getAuthState().user.id, other.id);
    assert.equal(renderToString(React.createElement(Account)), serverHtml);
    assert.ok(requests.some(([method, pathname]) => method === "POST" && pathname === "/api/auth/logout"));
    assert.ok(requests.some(([, pathname]) => pathname === "/api/auth/me"));
  } finally {
    if (root) await React.act(async () => root.unmount());
    global.window = previous.window;
    global.document = previous.document;
    global.IS_REACT_ACT_ENVIRONMENT = previous.act;
    dom.window.close();
  }
});

