const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const source = fs.readFileSync(path.join(root, "app/layout.js"), "utf8");

test("root layout does not globally preload route-specific Maya or display font assets", () => {
  assert.doesNotMatch(source, /rel="preload"[^>]+as="image"[^>]+%EB%A7%88%EC%95%BC%EC%A0%90/);
  assert.doesNotMatch(source, /rel="preload"[^>]+as="font"[^>]+Mulmaru\.woff2/);
});

// 🔴 정적 셸 홈("/")으로의 이동은 언제나 문서 로드다(handleTabClick + ShellHomeHardNavGuard).
// next/link 의 prefetch 만 살려 두면 "/" 의 RSC 페이로드(/index.txt)를 받아 그 Float 힌트로
// 홈 전용 CSS 청크를 preload 하는데, 그 CSS 는 끝내 쓰이지 않는다 — 하단 네비가 붙는 모든
// 페이지에서 "preloaded but not used" 경고와 함께 헛다운로드가 발생했다.
test("mobile bottom nav does not prefetch the static shell home", () => {
  const nav = fs.readFileSync(path.join(root, "app/components/MobileBottomNav.tsx"), "utf8");
  const items = fs.readFileSync(path.join(root, "app/components/ExploreNav.jsx"), "utf8");
  // 네 칸은 ExploreItems 하나가 그린다. 일반 <a> 라서 어느 칸도 RSC 를 미리 받지 않는다.
  assert.match(nav, /<ExploreItems\b/);
  assert.match(items, /<a key=\{tab\.key\} href=\{tabHref\(/);
  for (const file of [nav, items]) assert.doesNotMatch(file, /next\/link|router\.prefetch|prefetch=/);
});

test("today profile opens the static shell as a document without an RSC prefetch", () => {
  const hub = fs.readFileSync(path.join(root, "app/today/TodayHubClient.tsx"), "utf8");
  assert.match(hub, /<a\s[^>]*href="\/ggulggul\/#dpMasterCard"[^>]*>\s*\{copy\.profileCreateLink\}\s*<\/a>/);
});

test("CSS retry runs only from actual resource errors", () => {
  assert.match(source, /window\.addEventListener/);
  assert.match(source, /retryCss/);
  assert.doesNotMatch(source, /function sweep\(/);
  assert.doesNotMatch(source, /window\.addEventListener.*load/);
  assert.doesNotMatch(source, /document\.readyState/);
});

test("shell destinations keep queries and fragments out of the Next prefetch queue", () => {
  const { targetsStaticShellHome } = require("../../lib/navigation/shellHome.ts");
  for (const href of ["/", "/?action=cdOpenAllFortunes", "/ggulggul", "/ggulggul/", "/ggulggul/#homeStoryTitle",
    "/ggulggul/#cdAccountSheetTitle", "/ggulggul/?action=dpOpenList#profile"]) {
    assert.equal(targetsStaticShellHome(href), true, href);
  }
  for (const href of ["/records/", "/today/", "/ggulggul/other/", "/login/?next=/ggulggul/", "#top"]) {
    assert.equal(targetsStaticShellHome(href), false, href);
  }
});

test("static shell links use anchors or disable Next prefetch across page templates", () => {
  const unsafe = [];
  for (const file of fs.globSync("{app,components,src}/**/*.{ts,tsx,js,jsx}", { cwd: root })) {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    if (!text.includes("next/link") || !text.includes("/ggulggul")) continue;
    for (const [tag] of text.matchAll(/<Link\b[^>]*>/g)) {
      if (/\bhref\s*=\s*\{?\s*["'`]\/ggulggul(?=[/?#"'`])/.test(tag) && !/\bprefetch=\{false\}/.test(tag)) {
        unsafe.push(file);
      }
    }
  }
  assert.deepEqual(unsafe, []);
});

test("guide actions skip shell prefetch on both primary and secondary links", () => {
  const guide = fs.readFileSync(path.join(root, "app/components/GuideCta.jsx"), "utf8");
  assert.match(guide, /href=\{target\.primary\.href\}\s+prefetch=\{targetsStaticShellHome\(target\.primary\.href\) \? false : undefined\}/);
  assert.match(guide, /href=\{item\.href\}\s+prefetch=\{targetsStaticShellHome\(item\.href\) \? false : undefined\}/);
});
