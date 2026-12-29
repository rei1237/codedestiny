const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

/**
 * 로케일 푸터(C안) 회귀 가드.
 *
 * 배경: 로케일 페이지의 고유 본문은 400~560자인데 AppChrome 이 붙이던 공통 한국어 블록이
 * 2,291자였다(2026-08-15 실측). 그래서 /ja·/zh·/zh-tw·/en 이 서로 near-duplicate 였고
 * Google 이 언어를 판정하지 못했다. 이 파일은 그 수정이 조용히 되돌아가는 4가지 경로를 막는다.
 *
 * __tests__/ui/*.test.js 글롭에 자동 편입되므로 새 npm 스크립트가 필요 없다
 * (verify-guard-wiring 무영향 — 신규 CI 게이트를 만들지 않는다).
 */

const ROOT = path.resolve(__dirname, "../..");
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), "utf8");
const { BRAND_FACTS } = require("../../lib/brand/brand-facts.mjs");

/** `export const X = [...]` / `{...}` 를 괄호 균형으로 잘라 온다(이름 grep 으로 판단하지 않는다). */
function sliceBalanced(source, startMarker, open, close) {
  const startIndex = source.indexOf(startMarker);
  assert.ok(startIndex >= 0, `${startMarker} 를 찾지 못했다`);
  const openIndex = source.indexOf(open, startIndex);
  assert.ok(openIndex >= 0, `${startMarker} 뒤의 ${open} 를 찾지 못했다`);
  let depth = 0;
  for (let i = openIndex; i < source.length; i += 1) {
    if (source[i] === open) depth += 1;
    else if (source[i] === close) {
      depth -= 1;
      if (depth === 0) return source.slice(openIndex, i + 1);
    }
  }
  throw new Error(`${startMarker} 의 ${open}${close} 균형이 맞지 않는다`);
}

function hrefsIn(block) {
  return new Set([...block.matchAll(/["'](\/[^"']*)["']/g)].map((m) => m[1]));
}

test("로케일 프리픽스와 레이아웃 파일이 1:1 이다", () => {
  const locales = read("lib/i18n/locales.ts");

  // 프리픽스는 LOCALE_CONFIG 에서 파생돼야 한다 — 손으로 열거하면 여기와 AppChrome 이 갈라진다.
  assert.ok(
    locales.includes("export const LOCALE_ROUTE_PREFIXES"),
    "LOCALE_ROUTE_PREFIXES 가 없다",
  );
  assert.ok(
    /LOCALE_ROUTE_PREFIXES[^=]*=\s*LOCALES[\s\S]{0,200}LOCALE_CONFIG\[locale\]\.pathPrefix/.test(locales),
    "LOCALE_ROUTE_PREFIXES 가 LOCALE_CONFIG 에서 파생되지 않는다(하드코딩 금지)",
  );

  // 값의 원본은 lib/i18n/locale-data.mjs(locales.ts 는 거기서 LOCALE_CONFIG 를 만든다).
  const prefixes = [...read("lib/i18n/locale-data.mjs").matchAll(/pathPrefix:\s*"([^"]*)"/g)]
    .map((m) => m[1])
    .filter(Boolean);
  assert.deepEqual(prefixes.sort(), ["/en", "/ja", "/zh", "/zh-tw"]);

  // 동적 [locale] 레이아웃이 프리픽스 전체를 덮는다.
  assert.ok(fs.existsSync(path.join(ROOT, "app/[locale]/layout.js")), "app/[locale]/layout.js 가 없다");

  // 리터럴 세그먼트 라우트는 [locale] 레이아웃을 못 받으므로 자기 레이아웃이 있어야 한다.
  // (없으면 AppChrome 은 한국어 푸터를 건너뛰는데 로케일 푸터도 안 붙어 1,800자 게이트에서 죽는다.)
  for (const prefix of prefixes) {
    const literalDir = path.join(ROOT, "app", prefix.replace(/^\//, ""));
    if (!fs.existsSync(literalDir)) continue;
    assert.ok(
      fs.existsSync(path.join(literalDir, "layout.js")) || fs.existsSync(path.join(literalDir, "layout.tsx")),
      `app${prefix}/ 가 리터럴 라우트로 존재하는데 layout 이 없다 — 그 하위는 푸터가 통째로 사라진다`,
    );
  }
});

test("푸터 카피는 5개 로케일이 모두 채워져 있고 ko 외에는 한국어가 없다", () => {
  const copy = read("lib/i18n/siteFooterHubCopy.ts");

  // ko 폴백 문법 금지 — verify-locale-table-coverage 가 이 문법을 보고 12개 로케일을 요구한다.
  assert.ok(!/\|\|\s*(SITE_FOOTER_HUB_)?COPY\.ko/.test(copy), "|| COPY.ko 폴백이 있다");
  assert.ok(!/\?\?\s*(SITE_FOOTER_HUB_)?COPY\.ko/.test(copy), "?? COPY.ko 폴백이 있다");
  assert.ok(!copy.startsWith("﻿"), "UTF-8 BOM 이 있다 — 모지바케 게이트에 걸린다");

  const table = sliceBalanced(copy, "export const SITE_FOOTER_HUB_COPY", "{", "}");
  for (const locale of ["ko", "ja", "zh", '"zh-TW"', "en"]) {
    assert.ok(table.includes(`${locale}: {`), `${locale} 로케일 블록이 없다`);
  }

  // ko 블록만 잘라내고 남은 부분에 한글이 있으면 번역이 빠진 것이다.
  const koStart = table.indexOf("ko: {");
  const koBlock = sliceBalanced(table.slice(koStart), "ko: {", "{", "}");
  const withoutKo = table.replace(koBlock, "");
  const brandNames = [BRAND_FACTS.service.name, ...BRAND_FACTS.service.alternateNames];
  const leftoverHangul = brandNames.reduce((text, name) => text.replaceAll(name, ''), withoutKo).match(/[가-힣]+/g) || [];
  // 사업자 정보 '값'은 등록 원문이라 LocaleFooterHub 쪽에 있고 이 표에는 없어야 한다.
  assert.deepEqual(
    leftoverHangul,
    [],
    `ko 외 로케일에 한국어가 남아 있다: ${leftoverHangul.slice(0, 8).join(", ")}`,
  );
});

test("한국어 푸터는 전체 서비스 링크 하나로 줄고 로케일 푸터의 색인 주소는 그 화면에 남는다", async () => {
  const koFooter = read("app/components/SiteFooterHub.jsx");
  const koFooterSpec = read("lib/brand/site-footer.ts");
  const localeCopy = read("lib/i18n/siteFooterHubCopy.ts");

  // 2026-10-16: 한국어 정책 링크는 모든 푸터가 공유하는 lib/brand/site-footer.ts 에 있다.
  assert.match(koFooter, /FOOTER_LINKS\.map/, "SiteFooterHub 가 정책 링크를 렌더하지 않는다");
  assert.match(koFooter, /FOOTER_TRUST_LINKS\.map/, "SiteFooterHub 가 신뢰 링크를 렌더하지 않는다");

  // 2026-12-28: 접힌 링크 묶음 대신 웹에서만 보이는 링크 하나. 앱 빌드에는 나가지 않는다.
  assert.match(koFooter, /\{!IS_APP_BUILD && \(\s*<a [^>]*href="\/ggulggul\/services\/" data-cd-trans="footer\.allServices">/);
  assert.doesNotMatch(koFooter, /<details/);
  const koPolicy = new Set([
    ...hrefsIn(sliceBalanced(koFooterSpec, "export const FOOTER_LINKS", "[", "]")),
    ...hrefsIn(sliceBalanced(koFooterSpec, "export const FOOTER_TRUST_LINKS", "[", "]")),
  ]);
  const localeSeo = hrefsIn(sliceBalanced(localeCopy, "export const FOOTER_LINK_GROUPS", "[", "]"));
  const localePolicy = new Set([
    ...hrefsIn(sliceBalanced(localeCopy, "export const FOOTER_POLICY_HREFS", "[", "]")),
    ...hrefsIn(sliceBalanced(localeCopy, "export const FOOTER_TRUST_HREFS", "[", "]")),
  ]);

  assert.ok(localeSeo.size >= 40, `로케일 푸터 링크가 ${localeSeo.size}개뿐이다 — 파싱이 깨졌다`);

  // 예전에 모든 한국어 화면 푸터가 잇던 주소(= 로케일 푸터 묶음)는 둘러보기 카드·디렉터리·머리글·정책 줄 중 하나에 남아야 한다.
  // 사이트맵에 없는 주소(색인 제외·이전된 주소)만 빠질 수 있다.
  const { exploreCards } = await import("../../lib/marketing/explore-cards.mjs");
  const { SERVICES_DIRECTORY } = await import("../../lib/catalog/services-directory.mjs");
  const cards = exploreCards(JSON.parse(read("lib/marketing/yehwa-home.generated.json")), JSON.parse(read("public/i18n/ko/catalog.json")));
  const reachable = new Set(["/", ...koPolicy, ...cards.map((card) => card.href), ...SERVICES_DIRECTORY.flatMap((group) => group.links.map((link) => link.href))]);
  const sitemap = read("sitemap.xml");
  const lost = [...localeSeo].filter((href) => !reachable.has(href) && sitemap.includes(`<loc>https://code-destiny.com${href}</loc>`));
  assert.deepEqual(lost, [], `전체 서비스 화면에 없는 색인 주소: ${lost.join(", ")}`);

  const missingPolicy = [...koPolicy].filter((href) => !localePolicy.has(href));
  assert.deepEqual(missingPolicy, [], `로케일 푸터에 빠진 정책 링크: ${missingPolicy.join(", ")}`);

  // 라벨이 비면 빈 앵커가 나가므로 href 마다 5개 로케일 전부 라벨이 있어야 한다.
  const table = sliceBalanced(localeCopy, "export const SITE_FOOTER_HUB_COPY", "{", "}");
  const localeBlocks = ["ko", "ja", "zh", "zh-TW", "en"].map((locale) => {
    const marker = locale === "zh-TW" ? '"zh-TW": {' : `${locale}: {`;
    return { locale, block: sliceBalanced(table.slice(table.indexOf(marker)), marker, "{", "}") };
  });
  for (const { locale, block } of localeBlocks) {
    const labels = sliceBalanced(block, "linkLabels:", "{", "}");
    for (const href of localeSeo) {
      assert.ok(labels.includes(`"${href}":`), `${locale} 의 linkLabels 에 ${href} 라벨이 없다`);
    }
    const policyLabels = sliceBalanced(block, "policyLabels:", "{", "}");
    for (const href of localePolicy) {
      assert.ok(policyLabels.includes(`"${href}":`), `${locale} 의 policyLabels 에 ${href} 라벨이 없다`);
    }
  }
});

test("AppChrome 은 로케일 경로에서만 한국어 푸터를 건너뛴다", () => {
  const chrome = read("app/components/AppChrome.tsx");

  assert.ok(
    chrome.includes("{!hideChrome && !isLocaleRoute && <SiteFooterHub />"),
    "AppChrome 이 로케일 경로에서 한국어 푸터를 건너뛰지 않는다 — 푸터가 두 개가 된다",
  );
  assert.ok(
    chrome.includes("localeFromPathname(pathname)"),
    "isLocaleRoute 가 공유 헬퍼로 계산되지 않는다 — 프리픽스 목록이 두 곳에 생긴다",
  );
  // 한국어 페이지는 무변경이어야 한다.
  assert.ok(chrome.includes("{!hideChrome && <GlobalHeader />"));
  assert.ok(chrome.includes("{!hideChrome && <DisclaimerBanner />"));
});

test("LocaleFooterHub 는 서버 컴포넌트이고 한국어 푸터와 같은 최소 규격이다", () => {
  const footer = read("app/components/LocaleFooterHub.jsx");

  // 'use client' 가 붙는 순간 번역 테이블이 클라이언트 번들로 간다(A안이 기각된 이유).
  assert.ok(!/^\s*["']use client["']/m.test(footer), "LocaleFooterHub 에 'use client' 가 붙었다");

  // 2026-10-16 "직관성": 전문성 한 줄·정책 링크·안내 한 줄·사업자 정보만 펼쳐 둔다.
  // 환불·면책 전문은 각 정책 페이지에 있고, 푸터에 다시 싣지 않는다.
  for (const field of ["copy.byline", "copy.notice", "copy.businessLabels", "copy.allServicesLabel"]) {
    assert.ok(footer.includes(field), `LocaleFooterHub 가 ${field} 를 렌더하지 않는다`);
  }
  assert.ok(!footer.includes("getRefundSection"), "환불 전문이 다시 푸터에 들어왔다");
  assert.ok(!footer.includes("SocialFooter"), "SNS 블록이 다시 푸터에 들어왔다");
});

test("WebSite 엔티티 이름이 셸과 정본에서 같다", () => {
  // 같은 @id(https://code-destiny.com/#website)를 홈(정적 셸)과 400여 Next 라우트가 각각 선언한다.
  // 이름이 갈리면 Google 이 한 엔티티에 대해 서로 다른 이름을 본다.
  //
  // 예전에는 app/layout.js 가 이름을 손으로 적어 두어서 그 리터럴과 셸을 비교했다. 지금은
  // override 를 없애고 lib/seo/siteSeo.ts 의 brandName 하나만 정본으로 두므로, 셸을 **정본과**
  // 대조한다. 레이아웃이 다시 이름을 손으로 적으면 세 번째 값이 생기므로 그것도 함께 막는다.
  const shell = read("index.html");
  const siteSeoSource = read("lib/seo/siteSeo.ts");
  const layout = read("app/layout.js");

  const shellName = (shell.match(/"@type":\s*"WebSite"[\s\S]{0,200}?"name":\s*"([^"]+)"/) || [])[1];
  assert.ok(shellName, "정적 셸에서 WebSite name 을 찾지 못했다");

  const brandName = BRAND_FACTS.service.name;
  assert.match(siteSeoSource, /brandName:\s*BRAND_FACTS\.service\.name/, "siteSeo.brandName 은 brand-facts 에서 파생해야 한다");

  assert.equal(
    shellName,
    brandName,
    `WebSite name 이 갈렸다 — 셸 "${shellName}" vs brand-facts "${brandName}". 같은 @id 다.`,
  );

  const layoutOverride = layout.match(/BRAND_WEBSITE_JSON_LD\s*=\s*\{[\s\S]{0,300}?\bname:\s*"/);
  assert.ok(
    !layoutOverride,
    "app/layout.js 가 WebSite name 을 다시 손으로 적고 있다 — 정본은 siteSeo.brandName 하나여야 한다",
  );

  // 2026-10-15: 조직은 운영자 CODE DESTINY, WebSite 는 서비스 꿀꿀 운세다. 등록 상호는 legalName으로 따로 보존한다.
  assert.match(siteSeoSource, /organization:\s*\{[\s\S]{0,300}?name:\s*BRAND_FACTS\.operator\.name/, "siteSeo.organization.name 은 운영자명(brand-facts)이어야 한다");
  assert.notEqual(BRAND_FACTS.operator.name, brandName, "운영자와 서비스 이름을 다시 합치지 않는다");
  assert.match(read("lib/structured-data.ts"), /legalName: BUSINESS_IDENTITY.companyName/, "법적 운영자명은 사업자 정본을 사용해야 한다");
});

test("로케일 푸터는 같은 언어 목적지 링크를 제공한다", () => {
  const footer = read("app/components/LocaleFooterHub.jsx");

  // 로케일 페이지에서 한국어 허브로만 나가면 그 언어의 내부 링크 그래프가 생기지 않는다.
  assert.ok(footer.includes("I18N_ROUTE_MAP"), "로케일 네이티브 링크를 I18N_ROUTE_MAP 에서 만들지 않는다");

  // /ja/tokushoho 는 사이트맵에 있으면서 내부 링크가 0이던 고아다. ja 에만 붙어야 한다.
  assert.ok(footer.includes('"/ja/tokushoho/"'), "/ja/tokushoho/ 링크가 없다 — 고아가 그대로 남는다");
  assert.ok(
    /locale === "ja"/.test(footer),
    "tokushoho 가 ja 로 한정되지 않는다 — 다른 로케일에 일본 법정 고지가 나간다",
  );

  const copy = read("lib/i18n/siteFooterHubCopy.ts");
  const tokushohoLabels = copy.match(/tokushoho\??:/g) || [];
  // 타입 선언 1 + ja 값 1 = 2. 다른 로케일에 값이 생기면 늘어난다.
  assert.equal(
    tokushohoLabels.length,
    2,
    "tokushoho 라벨이 ja 외 로케일에도 있다 — 일본 특정상거래법 고지는 ja 전용이다",
  );
});

test("클라이언트 번들에 로케일 카피 테이블이 새지 않는다", () => {
  // 🔴 이 테스트가 막는 회귀: SiteFooterHub 는 AppChrome("use client") 경로에 있어
  // 클라이언트 번들에 포함된다. 거기서 5개 로케일 카피 테이블을 import 하면 layout 청크가
  // 41,007B -> 63,469B(+22KB)로 커진다(2026-08-16 실측). 로케일 페이지는 429개 중 41개인데
  // 비용은 전 사용자가 낸다 — 핸드오프에서 A안이 기각된 바로 그 이유다.
  for (const rel of ["app/components/SiteFooterHub.jsx", "lib/brand/site-footer.ts"]) {
    const source = read(rel);
    assert.ok(
      !/from\s+["'][^"']*siteFooterHubCopy["']/.test(source),
      `${rel} 이 siteFooterHubCopy 를 import 한다 — 클라이언트 번들로 5개 로케일 표가 통째로 들어간다`,
    );
  }

  // 카피 소비는 서버 전용 컴포넌트에서만 일어나야 한다.
  assert.ok(
    /from\s+["'][^"']*siteFooterHubCopy["']/.test(read("app/components/LocaleFooterHub.jsx")),
    "LocaleFooterHub 가 카피 테이블을 읽지 않는다",
  );
});
