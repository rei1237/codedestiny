const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

/**
 * next.config.mjs 가 `trailingSlash: true` 라 슬래시 없는 내부 링크는 전부 308 을 한 번 탄다.
 * 크롤 예산이 두 배로 나가므로 셸·푸터의 내부 링크에는 슬래시를 붙여 둔다.
 *
 * 이 판정은 scripts 의 변환 규칙과 같아야 한다: 확장자 경로(`/ifa-oracle.html`)와
 * 이미 슬래시로 끝나는 경로, 루트, 외부/프로토콜 상대 URL 은 대상이 아니다.
 */
function needsTrailingSlash(value) {
  const raw = String(value || "");
  if (!raw.startsWith("/") || raw.startsWith("//")) return false;
  const cut = raw.search(/[?#]/);
  const pathname = cut < 0 ? raw : raw.slice(0, cut);
  if (pathname === "/" || pathname === "") return false;
  if (pathname.endsWith("/")) return false;
  return !/\.[a-z0-9]+$/i.test(pathname);
}

function offenders(source, pattern) {
  const out = [];
  const re = new RegExp(pattern, "g");
  let match;
  while ((match = re.exec(source)) !== null) {
    if (needsTrailingSlash(match[1])) out.push(match[1]);
  }
  return [...new Set(out)];
}

test("홈 셸의 내부 링크에는 후행 슬래시가 붙어 있다", () => {
  const shell = read("index.html");

  for (const [label, pattern] of [
    ["href", '\\shref="([^"]*)"'],
    ["data-fallback-href", '\\sdata-fallback-href="([^"]*)"'],
    ["data-service-detail-href", '\\sdata-service-detail-href="([^"]*)"'],
  ]) {
    const found = offenders(shell, pattern);
    assert.deepEqual(
      found,
      [],
      `index.html 의 ${label} 에 슬래시 없는 내부 링크가 있다(각각 308 을 한 번 탄다): ${found.join(" ")}`,
    );
  }
});

test("푸터 링크에는 후행 슬래시가 붙어 있다", () => {
  // 한국어 푸터는 /ggulggul/services/ 로 보내고, 그 화면의 디렉터리가 예전 푸터 링크를 잇는다.
  for (const [rel, pattern] of [
    ["app/components/SiteFooterHub.jsx", '\\shref="([^"]*)"'],
    ["lib/brand/site-footer.ts", "\\bhref:\\s*'([^']*)'"],
    ["lib/catalog/services-directory.mjs", "\\bhref:\\s*'([^']*)'"],
  ]) {
    const source = read(rel);
    assert.match(source, new RegExp(pattern), `${rel} 에서 링크를 읽지 못했다`);
    const found = offenders(source, pattern);
    assert.deepEqual(found, [], `${rel} 에 슬래시 없는 링크가 있다: ${found.join(" ")}`);
  }

  const copy = offenders(read("lib/i18n/siteFooterHubCopy.ts"), '"(/[^"]*)"');
  assert.deepEqual(copy, [], `siteFooterHubCopy 에 슬래시 없는 링크가 있다: ${copy.join(" ")}`);
});

/**
 * 평문 `<a href>` 만 본다.
 *
 * `<Link href="/x">` 는 next/link 가 trailingSlash 설정을 적용해 **렌더할 때** 슬래시를 붙이므로
 * 소스에 없어도 산출물에는 있다(2026-08-16 확인: `app/about/page.js` 의 `href="/contact"` →
 * `out/about/index.html` 의 `href="/contact/"`). 그래서 `<Link>` 까지 훑으면 고칠 것이 없는데도
 * 수백 건이 잡힌다. 반대로 평문 `<a>` 는 그냥 HTML 이라 아무도 안 고쳐 주므로 여기서 막는다.
 */
const ANCHOR_SOURCE_DIRS = ["app", "components", "src", "pages"];

function collectSourceFiles(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(path.join(root, dir));
  } catch {
    return out;
  }
  for (const name of entries) {
    if (name === "node_modules" || name === ".next") continue;
    const rel = `${dir}/${name}`;
    if (fs.statSync(path.join(root, rel)).isDirectory()) collectSourceFiles(rel, out);
    else if (/\.(tsx|jsx|ts|js)$/.test(name)) out.push(rel);
  }
  return out;
}

/**
 * `<path>.html` 이 실재하면 슬래시를 붙이면 안 된다 — Cloudflare Pages 가 확장자를 떼고 서빙하는
 * 경로라, `/destiny-island/` 로 바꾸면 `destiny-island/index.html` 을 찾다가 404 가 된다.
 * 예외를 손으로 적지 않고 파일 존재로 판정한다.
 */
function isHtmlBackedCleanUrl(pathname) {
  const candidate = `${pathname.replace(/^\//, "")}.html`;
  return fs.existsSync(path.join(root, candidate)) || fs.existsSync(path.join(root, "public", candidate));
}

test("평문 <a> 의 내부 링크에는 후행 슬래시가 붙어 있다", () => {
  const found = [];

  for (const dir of ANCHOR_SOURCE_DIRS) {
    for (const rel of collectSourceFiles(dir)) {
      const source = read(rel);
      for (const tag of source.matchAll(/<a\s[^>]*?>/g)) {
        const href = /href=\{?["'`](\/[^"'`]*)["'`]\}?/.exec(tag[0]);
        if (!href) continue;
        const value = href[1];
        // /api/** 는 링크가 아니라 엔드포인트다. OAuth 콜백에 슬래시를 붙이면 로그인이 깨진다.
        if (value.startsWith("/api/")) continue;
        if (!needsTrailingSlash(value)) continue;
        if (isHtmlBackedCleanUrl(value.split(/[?#]/)[0])) continue;
        found.push(`${rel} → ${value}`);
      }
    }
  }

  assert.deepEqual(found, [], `평문 <a> 에 슬래시 없는 내부 링크가 있다(각각 308 을 한 번 탄다):\n  ${found.join("\n  ")}`);
});

/**
 * 🔴 이 테스트가 지키는 회귀에는 **에러도 로그도 없다.**
 *
 * cdResolveLocalizedFeatureHref 는 경로를 `=== '/insights'` 처럼 슬래시 없는 값과 비교한다.
 * 내부 링크에 슬래시를 붙이면서 이 비교를 함께 고치지 않으면 전부 조용히 false 가 되고,
 * ja/zh/en 사용자가 자기 언어 페이지 대신 한국어 페이지로 간다. 사용자 제보로만 발견된다.
 *
 * 반대로 비교하려고 슬래시를 떼어 그 값을 그대로 이동 경로로 쓰면 이번엔 308 을 한 번 더 탄다.
 * 그래서 비교용(comparePath)과 이동용(basePath)을 분리했고, 여기서 그 동작을 직접 실행해 본다.
 */
function loadLocaleHrefResolver() {
  const source = read("js/core/index-inline-runtime.js");
  const start = source.indexOf("function cdNormalizeLang");
  const end = source.indexOf("function cdRetargetLocaleSensitiveLinks");
  assert.ok(start >= 0 && end > start, "로케일 링크 해석 구간을 찾지 못했다");

  const context = {
    window: { location: { origin: "https://code-destiny.com", search: "" } },
    URL,
    URLSearchParams,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(`${source.slice(start, end)}\nglobalThis.__resolve = cdResolveLocalizedFeatureHref;`, context);
  return context.__resolve;
}

test("로케일 링크 재작성이 후행 슬래시를 보존하면서 언어 프리픽스를 붙인다", () => {
  const resolve = loadLocaleHrefResolver();

  // 슬래시가 붙은 링크도 로케일 페이지로 가야 한다(안 고치면 한국어 페이지로 샌다).
  const ja = resolve("/insights/", "ja");
  assert.notEqual(ja, "/insights/", "슬래시가 붙으면 로케일 재작성이 통째로 죽는다");
  assert.ok(ja.endsWith("/insights/"), `이동 경로의 후행 슬래시가 사라졌다(308 을 한 번 더 탄다): ${ja}`);

  const zh = resolve("/insights/", "zh");
  assert.notEqual(zh, "/insights/");
  assert.ok(zh.endsWith("/insights/"), `후행 슬래시가 사라졌다: ${zh}`);

  // 이미 로케일 프리픽스가 붙은 링크도 슬래시를 잃지 않는다.
  assert.equal(resolve("/ja/insights/", "ja"), "/ja/insights/");

  // 한국어는 프리픽스가 없으므로 그대로 둔다.
  assert.equal(resolve("/insights/", "ko"), "/insights/");

  // 대상이 아닌 경로는 건드리지 않는다.
  assert.equal(resolve("/saju/", "ja"), "/saju/");

  // standalone HTML 경로는 쿼리로 언어를 넘긴다 — 슬래시가 붙어도 판정이 살아 있어야 한다.
  assert.match(resolve("/vedic-ai/", "ja"), /^\/vedic-ai\/\?lang=ja$/);
});
