import './generate-free-fortune-browser.mjs';
import { installHomeFontSubsets } from './install-home-font-subsets.mjs';
import { brandCopy } from '../lib/seo/brand-copy.mjs';
import { BRAND_FACTS } from '../lib/brand/brand-facts.mjs';
import { localizeHubLinks } from '../lib/i18n/localized-hub-links.mjs';
import { syncSajuReadingPrices } from './lib/sync-saju-reading-prices.mjs';
import './sync-flower-price-copy.mjs';
/**
 * Copies root static assets → public/ (Cloudflare / static hosting).
 * 사주 엔진은 js/saju-engine.js + tarot-sukuyo-quantum + core/saju/reportDashboard + continuation 순서로 index.html에 로드됨.
 */
import "./design/build-home-funnel.mjs";
import "./design/gen-yehwa-motifs.mjs";
import "./build-astro-reading-library.mjs";
import "./build-sukuyo-reading-library.mjs";
import "./build-ziwei-reading-library.mjs";
import "./build-saju-reading-depth.mjs";
import "./build-saju-natal-core.mjs";
import { writeNatalOneLiner } from "./generate-natal-one-liner.mjs";
await writeNatalOneLiner();
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve, join } from "node:path";
import { JSDOM } from "jsdom";
import {
  ROOT_ASSET_REF_FILES,
  computeRootAssetCacheKeys,
  rewriteRootAssetCacheRefs,
} from "./lib/root-asset-cache-keys.mjs";
import { createAssetCacheKeys, restampAssetCacheRefs } from "./lib/asset-cache-keys.mjs";

const rootDir = process.cwd();
const publicDir = resolve(rootDir, "public");

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function writeFileSyncWithRetry(filePath, data, options) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      writeFileSync(filePath, data, options);
      return;
    } catch (error) {
      if (!["UNKNOWN", "EBUSY", "EPERM"].includes(error?.code) || attempt === 19) {
        throw error;
      }
      sleepSync(50);
    }
  }
}

function syncSwissEphVendor() {
  const srcBase = resolve(rootDir, "node_modules", "sweph-wasm", "dist");
  if (!existsSync(srcBase)) return;

  const targetBase = resolve(rootDir, "js", "vendor", "sweph-wasm");
  const files = [
    ["index.js", "index.js"],
    ["wasm/swisseph.js", "wasm/swisseph.js"],
    ["wasm/swisseph.wasm", "wasm/swisseph.wasm"],
    ["ephe/seas_18.se1", "ephe/seas_18.se1"],
    ["ephe/sepl_18.se1", "ephe/sepl_18.se1"],
    ["ephe/semo_18.se1", "ephe/semo_18.se1"],
  ];

  for (const [srcRel, dstRel] of files) {
    const src = join(srcBase, srcRel);
    const dst = join(targetBase, dstRel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(dst), { recursive: true });
    cpSync(src, dst, { force: true });
  }
}

const staticTargets = [
  "_headers",
  "destiny-island.html",
  "pet-saju.html",
  "vedic-astrology.html",
  "tarot-ijik.html",
  "neville-meditation.html",
  "cosmic-soul-meditation.html",
  "celestial-harmony.html",
  "yoga-guru.html",
  "geomancy-oracle-v4.html",
  "destiny-poker.html",
  "fortune-teller-fish.html",
  "royal-tea-oracle.html",
  "emoi_omikuji_v2.html",
  "blood-type-app.html",
  "myungwun_final.html",
  "AnalysisEngine.js",
  "PhysiognomyUI.js",
  "PastLifeFaceUI.js",
  "HwatuFortune.js",
  "secret-house_real.html",
  "ads.txt",
  "manifest.json",
  "manifest-neo.json",
  "service-worker.js",
  "css",
  "js",
  "icons",
  // "styles" is handled separately via syncStylesDir() to prevent pointer files from overwriting real CSS
  "fortune",
  "fuctionassets",
  "sudda",
];

const staleTadagochiPwaTargets = [

];

const staleLifeBookPdfTargets = [
  "js/life-book.js",
  "js/ziwei-book.js",
  "js/soul-origin-book.js",
  "js/astro-book.js",
];

syncSwissEphVendor();

function removeStaleTadagochiPwaAssets() {
  const removed = [];
  for (const target of staleTadagochiPwaTargets) {
    const targetPath = resolve(publicDir, target);
    if (!existsSync(targetPath)) continue;
    rmSync(targetPath, { force: true });
    removed.push(target);
  }
  if (removed.length) {
    console.log(`[sync-legacy-static-to-public] Removed stale Fortune Tama PWA assets: ${removed.join(", ")}`);
  }
}

/**
 * Safe per-file sync for the styles/ directory.
 * Guards against four failure modes:
 *   1. A root/styles/*.css that is just an @import pointer back to public/styles/
 *      accidentally overwrites the real CSS in public/styles/ (circular reference + CSS loss).
 *   2. A tiny/empty placeholder in root/styles/ overwrites a large, real CSS in public/styles/.
 *   3. PowerShell Set-Content adds UTF-8 BOM or CRLF line endings to CSS files.
 *      This function always writes normalized (BOM-free, LF) CSS.
 *   4. styles/globals.css is the Next.js source file (requires @tailwind directives for
 *      PostCSS compilation). public/styles/globals.css is the statically-served pure CSS.
 *      These have DIFFERENT contents by design and must NEVER be synced to each other.
 *      Same applies to any other file listed in STATIC_ONLY_OVERRIDES.
 */

// Files whose root/styles/ version is a Next.js source (Tailwind/PostCSS processed)
// and whose public/styles/ version is independently maintained pure CSS.
// These are NEVER overwritten by the sync in either direction.
const STATIC_ONLY_OVERRIDES = new Set(["globals.css"]);
function normalizeCss(buf) {
  const cleanBuf = stripLeadingBom(buf);
  let str = cleanBuf.toString("utf8");
  // Remove UTF-8 BOM (EF BB BF) if present
  if (str.charCodeAt(0) === 0xFEFF) str = str.slice(1);
  // Normalize CRLF → LF
  str = str.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return Buffer.from(str, "utf8");
}

function syncStylesDir() {
  const srcDir = resolve(rootDir, "styles");
  const dstDir = resolve(publicDir, "styles");
  if (!existsSync(srcDir)) return;
  mkdirSync(dstDir, { recursive: true });

  const POINTER_RE = /@import\s+url\s*\(\s*["']?\.\.\/public\/styles\//;
  const TAILWIND_RE = /^@tailwind\s+(base|components|utilities)\s*;/m;
  const TINY_THRESHOLD = 512; // bytes — anything smaller is considered a placeholder

  for (const name of readdirSync(srcDir)) {
    const srcFile = join(srcDir, name);
    const dstFile = join(dstDir, name);

    // Only handle regular CSS files; sub-directories are copied as-is
    if (!name.endsWith(".css")) {
      cpSync(srcFile, dstFile, { recursive: true, force: true });
      continue;
    }

    const srcBuf = readFileSync(srcFile);
    const srcNorm = normalizeCss(srcBuf);
    const srcStr = srcNorm.toString("utf8");
    const srcSize = srcBuf.length;

    // Guard 0: files that serve fundamentally different roles in root vs public
    // (e.g. globals.css = Next.js @tailwind source vs. static pure CSS)
    if (STATIC_ONLY_OVERRIDES.has(name)) {
      console.log(`[sync-styles] SKIP dual-purpose file: styles/${name} (root=Next.js source, public=static pure CSS)`);
      continue;
    }

    // Guard 1: skip pointer files that reference ../public/styles/ (would create circular @import)
    if (POINTER_RE.test(srcStr)) {
      console.warn(`[sync-styles] SKIP pointer file: styles/${name} → would overwrite public/styles/${name} with self-reference`);
      continue;
    }

    // Guard 2: skip tiny source if destination already has a larger real file
    if (srcSize < TINY_THRESHOLD && existsSync(dstFile)) {
      const dstStat = statSync(dstFile);
      if (dstStat.size > srcSize * 10) {
        console.warn(`[sync-styles] SKIP tiny src (${srcSize}B) vs large dst (${dstStat.size}B): styles/${name}`);
        continue;
      }
    }

    // Guard 3: skip if source contains @tailwind directives (static serving can't compile them)
    // and destination already has a valid plain CSS file.
    // Note: globals.css is handled by STATIC_ONLY_OVERRIDES above; this catches any other
    // Tailwind source files that might be added to styles/ in the future.
    if (TAILWIND_RE.test(srcStr) && existsSync(dstFile)) {
      const dstContent = normalizeCss(readFileSync(dstFile)).toString("utf8");
      if (!TAILWIND_RE.test(dstContent)) {
        console.warn(`[sync-styles] SKIP @tailwind source: styles/${name} → would replace static CSS with uncompiled source`);
        continue;
      }
    }

    // Write normalized (BOM-free, LF) content
    writeFileSync(dstFile, srcNorm);
  }

  console.log(`[sync-styles] Completed safe styles sync: ${srcDir} → ${dstDir}`);
}

const rootIndexPath = resolve(rootDir, "index.html");
const publicIndexPath = resolve(publicDir, "index.html");

function stripLeadingBom(buffer) {
  let offset = 0;
  while (
    offset + 2 < buffer.length &&
    buffer[offset] === 0xef &&
    buffer[offset + 1] === 0xbb &&
    buffer[offset + 2] === 0xbf
  ) {
    offset += 3;
  }
  return offset > 0 ? buffer.subarray(offset) : buffer;
}

const CACHE_BUST_QUERY_RE = /\?v=[a-zA-Z0-9_-]+/g;
// 🔴 mobile-interaction-patch.js 만 쓰던 독립 키 계산기는 제거했다(2026-09-12). 이제 **모든**
//    자산이 자기 내용 해시를 쓰므로(scripts/lib/asset-cache-keys.mjs) 독립성이 특례가 아니라
//    기본값이다. 그 계산기가 남긴 두 교훈은 새 모듈이 그대로 지킨다:
//    ① 손으로 적은 상수는 또 낡는다(2026-07-02·2026-08-16 두 번 낡았다) → 파일에서 직접 계산.
//    ② **정규화한 내용**을 해싱한다 — 원문 해시는 그 파일 안의 `?v=` 참조가 다시 쓰일 때마다
//       바뀌어 무관한 변경에도 캐시가 날아간다.
const CACHE_KEY_SOURCE_FILES = [
  "index.html",
];
const CACHE_KEY_SOURCE_DIRS = [
  { dir: "js", exts: new Set([".js", ".mjs", ".cjs", ".json"]) },
  { dir: "styles", exts: new Set([".css"]) },
];

function normalizeForCacheKey(content) {
  return String(content || "")
    .replace(CACHE_BUST_QUERY_RE, "?v=__CACHE_KEY__")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
}

function normalizeCacheKeySeed(seed) {
  const sanitized = String(seed || "").trim().replace(/[^a-zA-Z0-9_-]/g, "-");
  return sanitized ? `build-${sanitized}` : "";
}

function resolveDeterministicCacheKey() {
  const explicitKey = normalizeCacheKeySeed(process.env.CACHE_BUST_KEY || process.env.BUILD_CACHE_KEY);
  if (explicitKey) return explicitKey;

  const gitSha = String(process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || "").trim();
  if (gitSha) {
    return `build-${gitSha.slice(0, 12)}`;
  }

  const hash = createHash("sha1");
  let hasSource = false;
  for (const rel of collectCacheKeySourceFiles()) {
    const abs = resolve(rootDir, rel);
    if (!existsSync(abs)) continue;
    hasSource = true;
    const raw = stripLeadingBom(readFileSync(abs)).toString("utf8");
    const normalized = normalizeForCacheKey(raw);
    hash.update(rel);
    hash.update("\n");
    hash.update(normalized);
    hash.update("\n---\n");
  }

  if (!hasSource) return "build-static";
  return `build-${hash.digest("hex").slice(0, 12)}`;
}

function collectCacheKeySourceFiles() {
  const files = new Set(CACHE_KEY_SOURCE_FILES);

  for (const item of CACHE_KEY_SOURCE_DIRS) {
    const baseDir = resolve(rootDir, item.dir);
    if (!existsSync(baseDir)) continue;
    collectCacheKeySourceFilesInDir(baseDir, item.dir, item.exts, files);
  }

  return Array.from(files).sort();
}

function collectCacheKeySourceFilesInDir(absDir, relDir, exts, files) {
  for (const entry of readdirSync(absDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const absPath = join(absDir, entry.name);
    const relPath = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      collectCacheKeySourceFilesInDir(absPath, relPath, exts, files);
      continue;
    }
    if (!entry.isFile()) continue;
    const dot = entry.name.lastIndexOf(".");
    const ext = dot >= 0 ? entry.name.slice(dot) : "";
    if (exts.has(ext)) files.add(relPath);
  }
}

function hasSevereMojibake(html) {
  const replacementCount = (html.match(/\uFFFD/g) || []).length;
  if (replacementCount > 200) return true;
  if (/\?\?\/[a-z]/i.test(html)) return true;
  if (/<\?[a-z][^>]*>/i.test(html)) return true;
  return false;
}

function dedupeUtf8CharsetMeta(html) {
  let seen = false;
  return html
    .replace(/<meta\s+charset=["']UTF-8["']\s*\/?>/gi, (tag) => {
      if (seen) return "";
      seen = true;
      return tag;
    })
    .replace(/\n{3,}/g, "\n\n");
}

function stripStartupSplash(html) {
  return html
    .replace(/\s*<script\s+src="\/js\/splash\.js"\s+defer><\/script>\s*/g, "\n")
    .replace(
      /<div id="codeSplash" class="code-splash">/g,
      '<div id="codeSplash" class="code-splash" style="display:none" aria-hidden="true">',
    );
}

function collectEntryIssues(html) {
  const issues = [];
  const replacementCount = (html.match(/\uFFFD/g) || []).length;
  if (replacementCount > 0) {
    issues.push(`replacement-char-count=${replacementCount}`);
  }
  if (/\?\?\/[a-z]/i.test(html)) issues.push("broken-closing-tag");
  if (/<\?[a-z][^>]*>/i.test(html)) issues.push("broken-open-tag");
  if (/臾대즺|轅轅|\?댁꽭/.test(html)) issues.push("legacy-mojibake-signature");

  const charsetMatches = html.match(/<meta\s+charset=["']UTF-8["']\s*\/?>/gi) || [];
  if (charsetMatches.length === 0) issues.push("missing-early-utf8-meta");
  if (charsetMatches.length > 1) issues.push(`duplicate-charset-meta=${charsetMatches.length}`);

  return issues;
}

function assertEntryHtmlHealthy(html, relPath) {
  const issues = collectEntryIssues(html);
  if (issues.length > 0) {
    throw new Error(`[sync-legacy-static-to-public] Refusing to write corrupted ${relPath}: ${issues.join(", ")}`);
  }
}

function makePublicShellFromRoot(rootHtml) {
  // Apply shell cleanup identically in Windows checkouts and Linux CI.
  rootHtml = rootHtml.replace(/\r\n?/g, "\n");
  const normalizeBlock = [
    "  <script>",
    "    (function normalizeRootIndexPath() {",
    "      try {",
    "        var path = String(window.location.pathname || '/');",
    "        if (path === '/index.html') {",
    "          window.location.replace('/' + (window.location.search || '') + (window.location.hash || ''));",
    "        }",
    "      } catch (e) {}",
    "    })();",
    "  </script>",
  ].join("\n");

  const staticRedirectBlockRe =
    /\s*<script>\s*\(function forceRootToStatic\(\) \{[\s\S]*?window\.location\.replace\('\/static\/'\);[\s\S]*?\}\)\(\);\s*<\/script>\s*<noscript><meta http-equiv="refresh" content="0; url=\/static\/"><\/noscript>\s*/m;

  if (staticRedirectBlockRe.test(rootHtml)) {
    return rootHtml.replace(staticRedirectBlockRe, `\n${normalizeBlock}\n`);
  }

  let rewritten = rootHtml
    .replace("(function forceRootToStatic()", "(function normalizeRootIndexPath()")
    .replace(
      "if (path === '/' || path === '/index.html') {\n          window.location.replace('/static/');\n        }",
      "if (path === '/index.html') {\n          window.location.replace('/' + (window.location.search || '') + (window.location.hash || ''));\n        }",
    )
    .replace(/\s*<noscript><meta http-equiv="refresh" content="0; url=\/static\/"><\/noscript>\s*/m, "\n");

  return rewritten;
}

function extractFirst(html, re) {
  const m = html.match(re);
  return m ? m[0] : "";
}

const LEGACY_OMIKUJI_HERO_IMG = "/fuctionassets/emoi-shrine-robot.svg";
const SHRINE_OMIKUJI_HERO_IMG = "/fuctionassets/오미쿠지.webp";

function normalizeOmikujiHeroImageRefs(html) {
  if (!html || !html.includes(LEGACY_OMIKUJI_HERO_IMG)) return html;
  return html.split(LEGACY_OMIKUJI_HERO_IMG).join(SHRINE_OMIKUJI_HERO_IMG);
}

function stripLegacyPublicBlocks(html) {
  if (!html) return html;
  return html
    .replace(/\s*<!-- psychotest-visual-entry -->[\s\S]*?<!-- \/psychotest-visual-entry -->\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

/**
 * 캐시 키 회전은 scripts/lib/asset-cache-keys.mjs 가 **자산별 내용 해시**로 한다
 * (restampAssetCacheRefs). 예전에는 셸·런타임·uiBindings·mobile-patch·모듈 지정자마다
 * 정규식이 따로 있었고 값은 전역 키 하나였다. 그 구조가 남긴 사고 둘을 여기 남겨 둔다 —
 * 둘 다 **정규식이 참조 형태를 못 덮어서** 났다:
 *
 * 🔴 2026-08-24 릴리스 자동 롤백. js/app.js 가 `./core/bootstrapDestinyFlower.js` 를
 *    `?v=20260625-df-i18n` 이라는 손으로 박은 날짜 키로 불렀다. 파일 내용이 바뀌어도
 *    URL 이 그대로라 `_headers` 의 `/js/*.js max-age=604800` 을 타고 엣지가 **삭제된 모듈을
 *    참조하는 옛 파일**을 계속 서빙했다. 승격 후 스모크가 404 를 잡아 릴리스가 통째로
 *    롤백됐다(run 32683154849). 당시 정규식들은 `/js/…`·`js/…` 로 **시작하는** 참조만 봤고
 *    모듈 지정자는 `./core/…` 라 구조적으로 안 걸렸다.
 *
 * 🔴 2026-08-08 전생 관상 장애. 루트 bare 자산(`AnalysisEngine.js`)이 같은 이유로 안 걸렸다
 *    (syncRootAssetCacheKeys 주석 참조).
 *
 * 그래서 지금 스캐너는 경로 접두사로 앵커를 잡지 않는다 — `?v=` 앞에서 따옴표·공백을 만날
 * 때까지 뒤로 훑어 **모든 형태**를 덮는다. bare 자산만 `keep` 으로 비켜 두고
 * syncRootAssetCacheKeys 가 소유한다.
 *
 * 🔴 수기 `?v=` 를 새로 박지 말 것. verify:js-module-graph 가 회전 형식(build-…/h…)이 아닌
 *    키를 실패로 잡는다.
 */

/** 모듈 지정자 캐시 키를 회전시킬 파일. 루트와 public 사본에 같은 목록을 쓴다. */
const MODULE_IMPORT_CACHE_KEY_FILES = [
  ["js", "core", "home-yeoni-worker.mjs"],
  ["js", "core", "home-yeoni.mjs"],
  ["js", "core", "paid-editorial-report.mjs"],
  ["js", "app.js"],
  ["js", "core", "init.js"],
  ["js", "core", "bootstrapDestinyFlower.js"],
  // 모듈 import 는 아니지만 /styles/*.css immutable 캐시를 타는 동적 스타일시트 URL 을 싣는다.
  ["js", "feature-detail-preview.mjs"],
  ["js", "recommendations-legacy.mjs"],
  ["js", "recommendations-browser.mjs"],
  ["js", "core", "saju", "basicFortunePresentation.js"],
  ["js", "core", "saju", "manse-view.js"],
  // 극T 빌더가 대표 성향 번들(temperament.generated.js)을 지연 로드한다(3-1c).
  ["js", "core", "saju", "extremeTResult.js"],
  // 숙요 무료 화면이 한 벌 원고 번들(sukuyo-temperament.generated.js)을 지연 로드한다(3-3b3).
  ["js", "saju-engine-tarot-sukuyo-quantum.js"],
];

/** 다른 자산을 `?v=` 로 싣는 루트 로더 파일. 셸은 이 파일들의 내용 해시를 키로 문다. */
const ROOT_LOADER_RESTAMP_FILES = [
  ...MODULE_IMPORT_CACHE_KEY_FILES.map((parts) => parts.join("/")),
  "styles/mobile-bottom-nav.css",
  "styles/recommendations.css",
  "js/mobile-interaction-patch.js",
  "js/core/uiBindings.js",
  "js/core/index-inline-runtime.js",
];

/**
 * 루트 로더 파일의 `?v=` 를 셸·미러보다 **먼저**, 더 바뀌지 않을 때까지 다시 쓴다.
 *
 * 🔴 키는 내용 해시라 사슬을 탄다 — mobile-backstack-navigation.js 가 바뀌면 patch 안의 참조가
 *    바뀌고, 그래서 patch 의 해시가 바뀌고, 그래서 셸의 patch 참조가 바뀐다(app.js → init.js →
 *    bootstrapDestinyFlower.js 도 같다). 예전에는 셸을 먼저 찍고 루트 로더를 맨 끝에 다시 써서
 *    셸이 patch 의 **옛** 해시를 물었고, sync:public 을 두 번 돌려야 수렴했다(2026-10-23 재현).
 *    루트 bare 자산 키도 이 파일들 안에 있으므로 먼저 맞춘다.
 */
function restampRootLoaderFiles(fallbackKey) {
  syncRootAssetCacheKeys();
  // Next 홈도 정적 셸과 같은 PWA 런타임을 사용한다. 고정 키는 이전 API를 캐시한다.
  const layoutPath = resolve(rootDir, "app/layout.js");
  const layoutSource = readFileSync(layoutPath, "utf8");
  const lifecycleKey = createAssetCacheKeys(rootDir).resolve("/js/pwa-lifecycle.js", "app/layout.js").key;
  const layoutStamped = layoutSource.replace(/\/js\/pwa-lifecycle\.js\?v=[a-zA-Z0-9_-]+/g, `/js/pwa-lifecycle.js?v=${lifecycleKey}`);
  if (layoutStamped !== layoutSource) writeFileSync(layoutPath, layoutStamped);
  for (let pass = 1; pass <= 8; pass += 1) {
    const keys = createAssetCacheKeys(rootDir);
    const changed = [];
    for (const rel of ROOT_LOADER_RESTAMP_FILES) {
      const abs = resolve(rootDir, rel);
      if (!existsSync(abs)) continue;
      const source = readFileSync(abs, "utf8");
      const stamped = restampAssetCacheRefs(source, rel, fallbackKey, keys);
      if (stamped === source) continue;
      writeFileSync(abs, stamped);
      changed.push(rel);
    }
    if (!changed.length) return;
    console.log(`[sync-legacy-static-to-public] Updated root loader cache keys (pass ${pass}): ${changed.join(", ")}`);
  }
  throw new Error("[sync-legacy-static-to-public] 루트 로더 캐시 키가 8회 안에 수렴하지 않았습니다. `?v=` 참조 순환을 확인하세요.");
}

// 로케일 랜딩 셸(/ja, /zh, /en)의 head 를 해당 언어로 현지화한다.
// 본문은 런타임에 cd-lang-native.js 가 /i18n/{lang}.json 사전으로 번역하고
// (경로 프리픽스 자동 감지), head 메타는 여기서 빌드 타임에 교체한다.
// SEO_INDEXABLE_LOCALES(lib/i18n/locales.ts)와 함께 다국어 색인이 열려 있으므로 noindex 를 걸지 않는다.
const LOCALE_SHELL_SEO = {
  "/ja": {
    lang: "ja",
    ogLocale: "ja_JP",
    language: "Japanese",
    title: `四柱推命・宿曜・タロット占い｜${BRAND_FACTS.service.name}`,
    description:
      "韓国式四柱推命の命式、宿曜の本命宿と相性、紫微斗数の十二宮を日本語で。占術ごとの見方と必要な入力を確認し、今の悩みに合う占いを選べます。",
    keywords:
      "四柱推命 無料, 占い 無料, タロット占い 無料, 今日の運勢, 相性占い, 紫微斗数, 宿曜占星術, 誕生日占い, 恋愛占い, 韓国 占い, 無料鑑定",
    appTitle: BRAND_FACTS.service.name,
    imageAlt:
      "꿀꿀운세 HONEY FORTUNE — 花豚ヨニのカメオとサービス紹介を収めた CODE DESTINY の名刺カード",
    dictionaryFile: "ja.json",
    // 공유 미리보기 카드(scripts/og/render-og-card.mjs ggulggul-*) — 한국어 문구 카드 대신 이 로케일 문구 카드.
    ogImage: "code-destiny-og-ja.png",
  },
  "/zh": {
    lang: "zh-CN",
    ogLocale: "zh_CN",
    language: "Chinese",
    title: `八字排盘·紫微斗数·塔罗占卜｜${BRAND_FACTS.service.name}`,
    description:
      "从四柱八字、紫微斗数十二宫到宿曜关系与塔罗问题解读。用简体中文了解不同体系的输入与看盘顺序，选择适合自己的命盘或咨询入口。",
    keywords:
      "免费算命, 八字算命, 生辰八字, 塔罗牌占卜, 今日运势, 合婚配对, 紫微斗数, 宿曜占星, 星座运势, 姻缘测算",
    appTitle: BRAND_FACTS.service.name,
    imageAlt:
      "꿀꿀운세 HONEY FORTUNE — 印有花猪 Yeoni 客串形象与服务介绍的 CODE DESTINY 名片卡",
    dictionaryFile: "zh-cn.json",
    // 공유 미리보기 카드(scripts/og/render-og-card.mjs ggulggul-*) — 한국어 문구 카드 대신 이 로케일 문구 카드.
    ogImage: "code-destiny-og-zh.png",
  },
  // zh-TW 는 zh(간체)와 분리된 별도 로케일이다(lib/i18n/locales.ts). 문구를 zh 에서
  // 물려주면 대만 사용자에게 간체가 그대로 나가므로 번체 문구를 따로 둔다.
  "/zh-tw": {
    lang: "zh-TW",
    ogLocale: "zh_TW",
    language: "Chinese",
    title: `八字排盤·紫微斗數·塔羅占卜｜${BRAND_FACTS.service.name}`,
    description:
      "從四柱八字、紫微斗數十二宮到宿曜關係與塔羅問題解讀。用繁體中文了解不同體系的輸入與看盤順序，選擇適合自己的命盤或諮詢入口。",
    keywords:
      "免費算命, 八字算命, 生辰八字, 塔羅牌占卜, 今日運勢, 合婚配對, 紫微斗數, 宿曜占星, 星座運勢, 姻緣測算",
    appTitle: BRAND_FACTS.service.name,
    imageAlt:
      "꿀꿀운세 HONEY FORTUNE — 印有花豬 Yeoni 客串形象與服務介紹的 CODE DESTINY 名片卡",
    dictionaryFile: "zh-tw.json",
    // 공유 미리보기 카드(scripts/og/render-og-card.mjs ggulggul-*) — 한국어 문구 카드 대신 이 로케일 문구 카드.
    ogImage: "code-destiny-og-zh-tw.png",
  },
  "/en": {
    lang: "en",
    ogLocale: "en_US",
    language: "English",
    title: `Korean Saju, Tarot & Birth Charts | ${BRAND_FACTS.service.name}`,
    description:
      "Explore Korean Saju, Zi Wei Dou Shu, Sukuyo and tarot in English. Compare traditions, check birth-chart inputs and choose a reading for your question.",
    keywords:
      "free fortune telling, saju reading, four pillars of destiny, free tarot reading, daily horoscope, zi wei dou shu, compatibility test, korean astrology, birth chart",
    appTitle: BRAND_FACTS.service.name,
    imageAlt:
      "꿀꿀운세 HONEY FORTUNE — a CODE DESTINY calling card with a cameo of Yeoni the flower pig and an overview of the service",
    dictionaryFile: "en.json",
    // 공유 미리보기 카드(scripts/og/render-og-card.mjs ggulggul-*) — 한국어 문구 카드 대신 이 로케일 문구 카드.
    ogImage: "code-destiny-og-en.png",
  },
};

/**
 * <title> 만은 seo.title 이 아니라 사전(shell.CODEDESTINY) 값을 쓴다.
 *
 * 셸의 title 태그에는 data-cd-trans 마커가 붙어 있어 런타임에 cd-lang-native.js 가
 * 사전 값으로 덮어쓴다. 여기서 seo.title 을 넣으면 JS 를 실행하지 않는 크롤러와
 * 렌더링하는 크롤러가 서로 다른 제목을 보게 된다. 마커를 떼는 방법은 못 쓴다 —
 * verify-i18n-runtime-readiness 가 미러의 마커 수를 루트와 정확히 일치시킨다.
 */
function resolveLocaleShellTitle(seo) {
  if (!seo?.dictionaryFile) return seo?.title || null;
  try {
    const dictPath = resolve(publicDir, "i18n", seo.dictionaryFile);
    if (!existsSync(dictPath)) return seo.title;
    const dict = JSON.parse(stripLeadingBom(readFileSync(dictPath)).toString("utf8"));
    const localized = dict?.shell?.CODEDESTINY;
    return typeof localized === "string" && localized.trim() ? localized.trim() : seo.title;
  } catch {
    return seo.title;
  }
}

/**
 * 로케일 셸의 PWA 매니페스트. 홈 화면에 추가하면 앱 이름·설명이 그대로 노출되므로
 * 한국어 매니페스트를 그대로 물려주면 안 된다. LOCALE_SHELL_SEO 와 같은 문구 계열을 쓴다.
 */
const LOCALE_MANIFEST = {
  "/ja": {
    name: BRAND_FACTS.service.name,
    short_name: BRAND_FACTS.service.name,
    description: "今日の運勢と四柱推命、相性とタロットの流れが静かに開きます。",
    lang: "ja",
    shortcut: {
      name: "今日の運勢",
      short_name: "運勢",
      description: "今日一日の流れをすぐに照らします。",
    },
  },
  "/zh": {
    name: BRAND_FACTS.service.name,
    short_name: BRAND_FACTS.service.name,
    description: "今日运势与八字命理、合婚配对和塔罗的流向静静展开。",
    lang: "zh-CN",
    shortcut: {
      name: "今日运势",
      short_name: "运势",
      description: "立即照见今天一整天的流向。",
    },
  },
  // 기존 public/manifest.zh-tw.json 의 문구를 그대로 유지한다(재생성해도 값이 바뀌지 않게).
  "/zh-tw": {
    name: BRAND_FACTS.service.name,
    short_name: BRAND_FACTS.service.name,
    description: "今日運勢與四柱八字、合婚配對和塔羅的流向靜靜展開。",
    lang: "zh-TW",
    shortcut: {
      name: "今日運勢",
      short_name: "運勢",
      description: "立即照見今天一整天的流向。",
    },
  },
  "/en": {
    name: BRAND_FACTS.service.name,
    short_name: BRAND_FACTS.service.name,
    description: "Today's fortune, Four Pillars, compatibility, and tarot — read with a calm, steady hand.",
    lang: "en",
    shortcut: {
      name: "Today's Fortune",
      short_name: "Fortune",
      description: "See today's flow at a glance.",
    },
  },
};

/** 로케일별 매니페스트 파일을 public/ 에 쓰고 파일명을 돌려준다. */
function writeLocaleManifest(localePath) {
  const override = LOCALE_MANIFEST[localePath];
  if (!override) return null;
  const basePath = resolve(publicDir, "manifest.json");
  if (!existsSync(basePath)) return null;
  const base = JSON.parse(stripLeadingBom(readFileSync(basePath)).toString("utf8"));
  const localeCode = localePath.replace("/", "");
  const fileName = `manifest.${localeCode}.json`;
  // 🔴 shortcuts 는 통째로 갈아끼우지 않는다 — 아이콘·url 구조는 한국어 기준 매니페스트에서
  // 물려받고 사용자에게 보이는 문구만 로케일 것으로 바꾼다. 예전에는 이 병합이 문구를
  // 건드리지 않아 ja/zh/en 홈화면 바로가기에 한국어가 그대로 나갔다.
  const { shortcut, ...manifestOverride } = override;
  const merged = { ...base, ...manifestOverride, start_url: `${localePath}/`, scope: "/" };
  if (shortcut && Array.isArray(base.shortcuts) && base.shortcuts.length) {
    merged.shortcuts = base.shortcuts.map((entry, index) => (index === 0 ? { ...entry, ...shortcut } : entry));
  }
  writeFileSyncWithRetry(resolve(publicDir, fileName), Buffer.from(`${JSON.stringify(merged, null, 2)}\n`, "utf8"));
  return fileName;
}

// 셸 JSON-LD 의 서비스·운영자 이름이 lib/brand/brand-facts.mjs 와 다르면 빌드를 멈춘다(fail-closed).
// WebSite 는 서비스(꿀꿀 운세), Organization 은 운영자(CODE DESTINY)다.
function assertShellBrandIdentity(node, canonicalUrl) {
  const fail = (field, actual) => {
    throw new Error(`[sync-legacy-static-to-public] ${node["@type"]}.${field} must come from brand-facts (${canonicalUrl}): ${JSON.stringify(actual)}`);
  };
  if (node["@type"] === "WebSite") {
    if (node.name !== BRAND_FACTS.service.name) fail("name", node.name);
    if (JSON.stringify(node.alternateName) !== JSON.stringify(BRAND_FACTS.service.alternateNames)) fail("alternateName", node.alternateName);
  }
  if (node["@type"] === "Organization") {
    if (node.name !== BRAND_FACTS.operator.name) fail("name", node.name);
    if (JSON.stringify(node.alternateName) !== JSON.stringify(BRAND_FACTS.operator.alternateNames)) fail("alternateName", node.alternateName);
  }
}

// Each shell owns its WebPage; the shared WebSite and publisher keep their global IDs.
function applyShellPageIdentity(indexHtml, canonicalUrl) {
  const headEnd = indexHtml.indexOf("</head>");
  if (headEnd < 0) throw new Error(`[sync-legacy-static-to-public] Missing shell head: ${canonicalUrl}`);
  const dom = new JSDOM(indexHtml.slice(0, headEnd + 7).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ""));
  const document = dom.window.document;
  const title = document.title;
  const description = document.querySelector('meta[name="description"]')?.content;
  const language = document.documentElement.lang;
  const hasUrlSignals = document.querySelector('link[rel="canonical"]') && document.querySelector('meta[property="og:url"]');
  dom.window.close();
  if (!title || !description || !language || !hasUrlSignals) {
    throw new Error(`[sync-legacy-static-to-public] Missing shell page metadata: ${canonicalUrl}`);
  }
  let pageCount = 0;
  let siteCount = 0;
  let organizationCount = 0;
  const html = indexHtml.replace(/(<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi, (full, open, source, close) => {
    const data = JSON.parse(source);
    const nodes = data["@graph"] || [data];
    for (const node of nodes) {
      assertShellBrandIdentity(node, canonicalUrl);
      if (node["@type"] === "WebSite") siteCount += 1;
      if (node["@type"] === "Organization") organizationCount += 1;
    }
    const pages = nodes.filter((node) => node["@type"] === "WebPage");
    if (!pages.length) return full;
    for (const page of pages) {
      Object.assign(page, { "@id": `${canonicalUrl}#webpage`, url: canonicalUrl, name: title, description, inLanguage: language });
      pageCount += 1;
    }
    return `${open}\n${JSON.stringify(data, null, 2).replace(/</g, "\\u003c")}\n${close}`;
  });
  if (pageCount !== 1) throw new Error(`[sync-legacy-static-to-public] Expected one WebPage for ${canonicalUrl}; found ${pageCount}`);
  if (siteCount !== 1 || organizationCount !== 1) {
    throw new Error(`[sync-legacy-static-to-public] Expected one WebSite and one Organization for ${canonicalUrl}; found ${siteCount}/${organizationCount}`);
  }
  return html
    .replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${canonicalUrl}">`)
    .replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${canonicalUrl}">`);
}

function applyLocaleSeoMeta(indexHtml, localePath) {
  const seo = LOCALE_SHELL_SEO[localePath];
  if (!seo) return indexHtml;
  indexHtml = localizeHubLinks(indexHtml, localePath.slice(1));
  const localizedYeongnyangiPath = `${localePath}/yeongnyangi/`;
  indexHtml = indexHtml.replace(
    /(<a\b(?=[^>]*\bdata-cd-localized-route=["']yeongnyangi["'])[^>]*\bhref=["'])[^"']*(["'])/gi,
    `$1${localizedYeongnyangiPath}$2`,
  );
  const dictionary = JSON.parse(stripLeadingBom(readFileSync(resolve(publicDir, "i18n", seo.dictionaryFile))).toString("utf8"));
  const profileHeading = dictionary.home?.svcFinder?.profileHeading;
  if (profileHeading) indexHtml = indexHtml.replace(/content:\s*"마이 데스티니"/g, `content:${JSON.stringify(profileHeading)}`);

  // Localized public trust destinations exist only for these reviewed locales.
  const trustSlugs = new Set(["about", "contact", "faq", "disclaimer"]);
  const legalSlugs = { terms: "terms-of-service", "terms-of-service": "terms-of-service", privacy: "privacy-policy", "privacy-policy": "privacy-policy", refund: "refund-policy", "refund-policy": "refund-policy" };
  indexHtml = indexHtml.replace(/(<a\b[^>]*\bhref=")\/(about|contact|faq|disclaimer|terms|terms-of-service|privacy|privacy-policy|refund|refund-policy)\/?("[^>]*>)/gi, (full, start, slug, end) => {
    if (trustSlugs.has(slug) && localePath === "/zh-tw") return full;
    return `${start}${localePath}/${legalSlugs[slug] || slug}/${end}`;
  });

  const canonicalUrl = `https://code-destiny.com${localePath}/`;
  const manifestFile = writeLocaleManifest(localePath);
  const localeShellTitle = resolveLocaleShellTitle(seo);
  const localizedHtml = indexHtml
    .replace(
      /<link rel="manifest" href="\/manifest\.json([^"]*)">/i,
      manifestFile ? `<link rel="manifest" href="/${manifestFile}$1">` : "$&",
    )
    .replace(/<html lang="ko"/i, `<html lang="${seo.lang}"`)
    // 셸의 title 은 <title data-cd-trans="shell.CODEDESTINY"> 처럼 속성을 갖는다.
    // 속성 없는 <title> 만 매칭하던 과거 정규식은 조용히 no-op 이라 로케일 셸이
    // 한국어 제목을 그대로 물려받았다. 여는 태그(=마커)는 보존하고 본문만 바꾼다.
    .replace(/(<title\b[^>]*>)[^<]*(<\/title>)/i, `$1${localeShellTitle}$2`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${seo.description}"/>`)
    .replace(/<meta name="keywords" content="[^"]*"/i, `<meta name="keywords" content="${seo.keywords}"`)
    .replace(/<meta property="og:locale" content="[^"]*">/i, `<meta property="og:locale" content="${seo.ogLocale}">`)
    .replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${localeShellTitle}">`)
    .replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${seo.description}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/i, `<meta name="twitter:title" content="${localeShellTitle}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/i, `<meta name="twitter:description" content="${seo.description}">`)
    .replace(/<meta name="language" content="[^"]*">/i, `<meta name="language" content="${seo.language}">`)
    .replace(/<meta http-equiv="content-language" content="[^"]*">/i, `<meta http-equiv="content-language" content="${seo.lang}">`)
    // 아래 3종은 오래도록 체인에 없어서 로케일 셸이 한국어 값을 그대로 물려받았다.
    // 홈 화면 추가 이름과 소셜 카드 대체 텍스트라 화면에는 안 보이지만 크롤러와
    // 스크린리더에는 그대로 노출된다.
    .replace(
      /<meta name="apple-mobile-web-app-title" content="[^"]*">/i,
      `<meta name="apple-mobile-web-app-title" content="${seo.appTitle}">`,
    )
    .replace(/<meta property="og:image:alt" content="[^"]*">/i, `<meta property="og:image:alt" content="${seo.imageAlt}">`)
    .replace(/<meta name="twitter:image:alt" content="[^"]*">/i, `<meta name="twitter:image:alt" content="${seo.imageAlt}">`)
    // og:image·twitter:image 는 파일명만 바꾸고 ?v= 캐시 키는 그대로 둔다.
    .replace(
      /(<meta (?:property="og:image"|name="twitter:image") content="https:\/\/code-destiny\.com\/og\/)code-destiny-og-vvip\.png/gi,
      `$1${seo.ogImage}`,
    );
  return applyShellPageIdentity(localizedHtml, canonicalUrl);
}

const GGULGGUL_SHELL_SEO = {
  title: brandCopy('ggulggulTitle'),
  description:
    brandCopy('ggulggulDescription'),
  canonicalUrl: "https://code-destiny.com/ggulggul/",
};

function applyGgulggulSeoMeta(indexHtml) {
  const { title, description, canonicalUrl } = GGULGGUL_SHELL_SEO;
  return indexHtml
    .replace(/(<title\b[^>]*>)[^<]*(<\/title>)/i, `$1${title}$2`)
    .replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${canonicalUrl}">`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${description}"/>`)
    .replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${canonicalUrl}">`)
    .replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${description}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/i, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/i, `<meta name="twitter:description" content="${description}">`);
}

function stripBomInPublicHtmlTree(targetDir) {
  if (!existsSync(targetDir)) return;

  let touched = 0;
  const stack = [targetDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const absPath = join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(absPath);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith(".html")) continue;

      const raw = readFileSync(absPath);
      const stripped = stripLeadingBom(raw);
      if (stripped.length !== raw.length) {
        writeFileSync(absPath, stripped);
        touched += 1;
      }
    }
  }

  if (touched > 0) {
    console.log(`[sync-legacy-static-to-public] Stripped UTF-8 BOM from ${touched} public HTML file(s).`);
  }
}

const STATIC_R2_FONT_HTML_BLOCK = `<link rel="preconnect" href="https://assets.code-destiny.com" crossorigin>
<style data-cd-r2-static-fonts>
@font-face{font-family:'CodeDestinyStaticDisplay';src:url('https://assets.code-destiny.com/Mulmaru.woff2') format('woff2');font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:'CodeDestinyStaticDecorative';src:url('https://assets.code-destiny.com/Galmuri11-Bold.woff2') format('woff2');font-weight:700;font-style:normal;font-display:optional}
:root{--font-body:'Apple SD Gothic Neo','Malgun Gothic',system-ui,-apple-system,'Segoe UI',sans-serif;--font-display:'CodeDestinyStaticDisplay',var(--font-body);--font-decorative:'CodeDestinyStaticDecorative',var(--font-display)}
body{font-family:var(--font-body)!important;line-height:1.68;letter-spacing:0;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
h1,h2,h3,.title,.cover-title,.hero-title,.card-title,.section-title{font-family:var(--font-display)!important;letter-spacing:0;word-break:keep-all}
button,input,select,textarea{font-family:var(--font-body)!important}
</style>`;

const STATIC_R2_FONT_CSS_BLOCK = `@font-face{font-family:'CodeDestinyStaticDisplay';src:url('https://assets.code-destiny.com/Mulmaru.woff2') format('woff2');font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:'CodeDestinyStaticDecorative';src:url('https://assets.code-destiny.com/Galmuri11-Bold.woff2') format('woff2');font-weight:700;font-style:normal;font-display:optional}
:root{--font-body:'Apple SD Gothic Neo','Malgun Gothic',system-ui,-apple-system,'Segoe UI',sans-serif;--font-display:'CodeDestinyStaticDisplay',var(--font-body);--font-decorative:'CodeDestinyStaticDecorative',var(--font-display)}
body{font-family:var(--font-body);line-height:1.68;letter-spacing:0;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
h1,h2,h3,.title,.post-title,.blog-title,.blog-card-title,.section-title{font-family:var(--font-display);letter-spacing:0;word-break:keep-all}
button,input,select,textarea{font-family:var(--font-body)}
`;

function removeGoogleFontReferences(content) {
  return String(content || "")
    .replace(/^\s*<link\b[^>]*href=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*\r?\n?/gim, "")
    .replace(/^\s*<link\b[^>]*https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*\r?\n?/gim, "")
    .replace(/^\s*@import\s+url\(["']?https:\/\/fonts\.googleapis\.com[^)]*\)\s*;\s*\r?\n?/gim, "");
}

function sanitizePublicGoogleFontReferences(targetDir) {
  if (!existsSync(targetDir)) return;

  let touched = 0;
  const stack = [targetDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      const absPath = join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(absPath);
        continue;
      }
      if (!entry.isFile() || (!entry.name.endsWith(".html") && !entry.name.endsWith(".css"))) continue;

      const original = stripLeadingBom(readFileSync(absPath)).toString("utf8");
      const withoutGoogleFonts = removeGoogleFontReferences(original);
      if (withoutGoogleFonts === original) continue;

      let nextContent = withoutGoogleFonts;
      if (entry.name.endsWith(".html") && !nextContent.includes("data-cd-r2-static-fonts")) {
        nextContent = nextContent.replace(/<\/head>/i, `${STATIC_R2_FONT_HTML_BLOCK}\n</head>`);
      }
      if (entry.name.endsWith(".css") && !nextContent.includes("CodeDestinyStaticDisplay")) {
        nextContent = `${STATIC_R2_FONT_CSS_BLOCK}\n${nextContent}`;
      }

      writeFileSync(absPath, Buffer.from(nextContent, "utf8"));
      touched += 1;
    }
  }

  if (touched > 0) {
    console.log(`[sync-legacy-static-to-public] Removed Google Fonts from ${touched} public artifact(s).`);
  }
}

if (!existsSync(publicDir)) {
  mkdirSync(publicDir, { recursive: true });
}

function cpSyncWithRetry(sourcePath, destinationPath, options) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      cpSync(sourcePath, destinationPath, options);
      return;
    } catch (error) {
      if (attempt === 19) throw error;
      sleepSync(100);
    }
  }
}

// 캐시 키는 자산별 내용 해시로 찍는다(scripts/lib/asset-cache-keys.mjs).
// buildTimestamp 는 레포에 파일이 없는 참조(이미지·외부 URL)에만 쓰는 대비값이다.
// Price-derived source copy must be current before mirror copying and cache hashing.
syncSajuReadingPrices(rootDir);
const buildTimestamp = resolveDeterministicCacheKey();
restampRootLoaderFiles(buildTimestamp);

for (const target of staticTargets) {
  const sourcePath = resolve(rootDir, target);
  const destinationPath = resolve(publicDir, target);

  if (!existsSync(sourcePath)) {
    continue;
  }

  cpSyncWithRetry(sourcePath, destinationPath, { recursive: true, force: true });
}

removeStaleTadagochiPwaAssets();

for (const target of staleLifeBookPdfTargets) {
  const targetPath = resolve(publicDir, target);
  if (!existsSync(targetPath)) continue;
  rmSync(targetPath, { force: true });
  console.log(`[sync-legacy-static-to-public] Removed stale retired asset: ${target}`);
}

// Some legacy source HTML files can carry BOM from manual edits.
// Strip BOM from public HTML artifacts before any downstream locale propagation.
stripBomInPublicHtmlTree(publicDir);

// Sync styles/ with pointer-file and tiny-file protection
syncStylesDir();

// Keep public/index.html as the source of truth for production shell.
// If public shell is severely mojibake-corrupted, auto-heal from root index with safe redirect normalization.
if (existsSync(rootIndexPath)) {
  const rootIndexBuf = stripLeadingBom(readFileSync(rootIndexPath));
  const rootIndexHtml = rootIndexBuf.toString("utf8");
  const rootIndexIssues = collectEntryIssues(rootIndexHtml);

  if (rootIndexIssues.length > 0) {
    console.warn(
      `[sync-legacy-static-to-public] Skip root index as healing source due to issues: ${rootIndexIssues.join(", ")}`,
    );
  } else {
    // Deployment reflection guard:
    // Always derive public/index.html from root/index.html when root is healthy.
    // This prevents stale legacy blocks in public shell (for example psychotest legacy cards)
    // and guarantees static/locale mirrors follow root source edits.
    const normalizedPublicHtml = makePublicShellFromRoot(rootIndexHtml);
    const currentPublicHtml = existsSync(publicIndexPath)
      ? stripLeadingBom(readFileSync(publicIndexPath)).toString("utf8")
      : "";

    if (currentPublicHtml !== normalizedPublicHtml) {
      writeFileSync(publicIndexPath, Buffer.from(normalizedPublicHtml, "utf8"));
      console.log("[sync-legacy-static-to-public] Synced public/index.html from root/index.html (normalized shell)");
    }
  }
}

// Fallback: some pipelines generate ads.txt under build/ only.
// Keep /public/ads.txt populated so final dist always exposes /ads.txt.
const rootAdsTxt = resolve(rootDir, "ads.txt");
const buildAdsTxt = resolve(rootDir, "build", "ads.txt");
const publicAdsTxt = resolve(publicDir, "ads.txt");
if (!existsSync(rootAdsTxt) && existsSync(buildAdsTxt)) {
  cpSync(buildAdsTxt, publicAdsTxt, { force: true });
  console.log("[sync-legacy-static-to-public] Fallback copied build/ads.txt -> public/ads.txt");
}

// Retained locale landing paths (ko is root '/', plus en/ja/zh/zh-tw locale slugs).
// Ensures Cloudflare Pages / asset-first hosts return 200 for retained locale roots.
//
// 🔴 lib/i18n/locales.ts 의 PUBLIC_LOCALES 와 같은 집합을 유지할 것.
// zh-tw 가 빠져 있던 동안 public/zh-tw/index.html 은 루트 셸에서 재생성되지 않아
// 조용히 낡아 갔다(셸 변경이 그 로케일에만 전파되지 않는다).
const localeLandingDirs = [
  "en",
  "ja",
  "zh",
  "zh-tw",
];
const legacyLocaleLandingDirs = ["en-us", "ja-jp", "zh-cn"];
const publicIndex = resolve(publicDir, "index.html");
if (existsSync(publicIndex) || existsSync(rootIndexPath)) {
  if (!existsSync(rootIndexPath)) {
    throw new Error("[sync-legacy-static-to-public] Missing root index.html; cannot build canonical public shell.");
  }

  const rootIndexBuf = stripLeadingBom(readFileSync(rootIndexPath));
  const rootIndexHtml = rootIndexBuf.toString("utf8");
  const rootIssues = collectEntryIssues(rootIndexHtml);
  if (rootIssues.length > 0) {
    throw new Error(
      `[sync-legacy-static-to-public] Refusing to sync from unhealthy root/index.html: ${rootIssues.join(", ")}`,
    );
  }

  let baseIndexHtml = stripLegacyPublicBlocks(makePublicShellFromRoot(rootIndexHtml));

  // Strip all leading UTF-8 BOMs (EF BB BF) to prevent double-BOM quirks-mode regression.
  // A BOM before <!DOCTYPE html> causes browsers to misidentify the DOCTYPE and enter quirks
  // mode, which breaks Google Translate's DOM rewriting (garbled strings on language switch).
  const currentPublicBuf = existsSync(publicIndex) ? readFileSync(publicIndex) : Buffer.alloc(0);
  const stripped = stripLeadingBom(currentPublicBuf);
  const bomStart = currentPublicBuf.length - stripped.length;
  if (bomStart > 0) {
    console.log(`[sync-legacy-static-to-public] Detected ${bomStart} BOM byte(s) in existing public/index.html`);
  }

  const legacyReplacementMarker = `'${String.fromCharCode(0xfffd)}'(replacement char)`;
  const dedupedIndexHtml = dedupeUtf8CharsetMeta(baseIndexHtml);
  if (dedupedIndexHtml !== baseIndexHtml) {
    baseIndexHtml = dedupedIndexHtml;
    console.log("[sync-legacy-static-to-public] Removed duplicate UTF-8 charset meta in canonical shell");
  }

  const normalizedIndexHtml = baseIndexHtml.replaceAll(legacyReplacementMarker, "U+FFFD(replacement char)");
  if (normalizedIndexHtml !== baseIndexHtml) {
    baseIndexHtml = normalizedIndexHtml;
    console.log("[sync-legacy-static-to-public] Normalized legacy replacement-char marker in canonical shell");
  }

  const normalizedOmikujiHeroIndexHtml = normalizeOmikujiHeroImageRefs(baseIndexHtml);
  if (normalizedOmikujiHeroIndexHtml !== baseIndexHtml) {
    baseIndexHtml = normalizedOmikujiHeroIndexHtml;
    console.log("[sync-legacy-static-to-public] Canonicalized omikuji hero image to 오미쿠지.webp in canonical shell");
  }

  const finalizedOmikujiHeroIndexHtml = stripLegacyPublicBlocks(normalizeOmikujiHeroImageRefs(baseIndexHtml));
  if (finalizedOmikujiHeroIndexHtml !== baseIndexHtml) {
    baseIndexHtml = finalizedOmikujiHeroIndexHtml;
    console.log("[sync-legacy-static-to-public] Stripped legacy public-only blocks from canonical shell");
  }

  // 루트 로더는 restampRootLoaderFiles 가 이미 수렴시켰으니 여기서 새로 계산한 키가 최종값이다.
  const assetKeys = createAssetCacheKeys(rootDir);
  const cacheBustedIndexHtml = restampAssetCacheRefs(baseIndexHtml, "index.html", buildTimestamp, assetKeys);
  if (cacheBustedIndexHtml !== baseIndexHtml) {
    baseIndexHtml = cacheBustedIndexHtml;
    console.log("[sync-legacy-static-to-public] Restamped static asset cache keys (per-asset content hash)");
  }

  // The home stylesheet is small and page-specific. Inline it only in deployable shells so
  // first paint avoids a request and shares the shell's gzip dictionary; the root link and
  // styles/home-funnel.css remain the readable development source of truth.
  const homeStyleLink = '<link rel="stylesheet" href="/styles/home-funnel.css">';
  if (baseIndexHtml.includes(homeStyleLink)) {
    const homeCss = readFileSync(resolve(rootDir, "styles", "home-funnel.css"), "utf8");
    baseIndexHtml = baseIndexHtml.replace(
      homeStyleLink,
      `<style data-cd-home-funnel-critical="1">${homeCss}</style>`,
    );
    console.log("[sync-legacy-static-to-public] Inlined home CSS into deployable shells");
  }

  const inlineRuntimePath = resolve(publicDir, "js", "core", "index-inline-runtime.js");
  if (existsSync(inlineRuntimePath)) {
    let runtimeJs = readFileSync(inlineRuntimePath, "utf8");
    const bustedRuntimeJs = restampAssetCacheRefs(
      runtimeJs,
      "js/core/index-inline-runtime.js",
      buildTimestamp,
      assetKeys,
    );
    if (bustedRuntimeJs !== runtimeJs) {
      writeFileSync(inlineRuntimePath, bustedRuntimeJs);
      console.log("[sync-legacy-static-to-public] Restamped index-inline-runtime.js cache keys");
    }
  }

  const uiBindingsPath = resolve(publicDir, "js", "core", "uiBindings.js");
  if (existsSync(uiBindingsPath)) {
    const uiBindingsJs = readFileSync(uiBindingsPath, "utf8");
    const bustedUiBindingsJs = restampAssetCacheRefs(
      uiBindingsJs,
      "js/core/uiBindings.js",
      buildTimestamp,
      assetKeys,
    );
    if (bustedUiBindingsJs !== uiBindingsJs) {
      writeFileSync(uiBindingsPath, bustedUiBindingsJs);
      console.log("[sync-legacy-static-to-public] Restamped uiBindings.js PDF/runtime loader cache keys");
    }
  }

  const mobilePatchPath = resolve(publicDir, "js", "mobile-interaction-patch.js");
  if (existsSync(mobilePatchPath)) {
    const mobilePatchJs = readFileSync(mobilePatchPath, "utf8");
    const bustedMobilePatchJs = restampAssetCacheRefs(
      mobilePatchJs,
      "js/mobile-interaction-patch.js",
      buildTimestamp,
      assetKeys,
    );
    if (bustedMobilePatchJs !== mobilePatchJs) {
      writeFileSync(mobilePatchPath, bustedMobilePatchJs);
      console.log("[sync-legacy-static-to-public] Restamped mobile-interaction-patch.js loader cache keys");
    }
  }

  for (const parts of MODULE_IMPORT_CACHE_KEY_FILES) {
    const modulePath = resolve(publicDir, ...parts);
    if (!existsSync(modulePath)) continue;
    const moduleJs = readFileSync(modulePath, "utf8");
    const bustedModuleJs = restampAssetCacheRefs(moduleJs, parts.join("/"), buildTimestamp, assetKeys);
    if (bustedModuleJs !== moduleJs) {
      writeFileSync(modulePath, bustedModuleJs);
      console.log(`[sync-legacy-static-to-public] Restamped ${parts.join("/")} module import cache keys`);
    }
  }

  assertEntryHtmlHealthy(baseIndexHtml, "public/index.html");
  const indexBuf = Buffer.from(baseIndexHtml, "utf8");
  const currentPublicHtml = existsSync(publicIndex)
    ? stripLeadingBom(readFileSync(publicIndex)).toString("utf8")
    : "";
  if (currentPublicHtml !== baseIndexHtml) {
    writeFileSyncWithRetry(publicIndex, indexBuf);
    console.log("[sync-legacy-static-to-public] Rebuilt public/index.html from canonical root shell");
  }

  const flowerDir = resolve(publicDir, "ggulggul");
  mkdirSync(flowerDir, { recursive: true });
  const flowerHtml = applyShellPageIdentity(dedupeUtf8CharsetMeta(applyGgulggulSeoMeta(baseIndexHtml)), GGULGGUL_SHELL_SEO.canonicalUrl);
  assertEntryHtmlHealthy(flowerHtml, "public/ggulggul/index.html");
  writeFileSyncWithRetry(resolve(flowerDir, "index.html"), Buffer.from(flowerHtml, "utf8"));
  // Match postbuild on the web mirror so local loads use the two home fonts
  // before falling back to individual Unicode ranges. The installer is idempotent.
  if (process.env.NEXT_PUBLIC_RUNTIME_TARGET !== 'mobile-app') installHomeFontSubsets(publicDir);
  const staticDir = resolve(publicDir, "static");
  mkdirSync(staticDir, { recursive: true });
  writeFileSyncWithRetry(resolve(staticDir, "index.html"), indexBuf);
  console.log("[sync-legacy-static-to-public] Copied index.html -> public/static/index.html (SPA shell; avoids [adminHash] collision).");

  for (const loc of localeLandingDirs) {
    const locDir = resolve(publicDir, loc);
    mkdirSync(locDir, { recursive: true });
    const localeIndexHtml = dedupeUtf8CharsetMeta(applyLocaleSeoMeta(baseIndexHtml, `/${loc}`));
    assertEntryHtmlHealthy(localeIndexHtml, `public/${loc}/index.html`);
    writeFileSyncWithRetry(resolve(locDir, "index.html"), Buffer.from(localeIndexHtml, "utf8"));
  }

  for (const legacyLoc of legacyLocaleLandingDirs) {
    const legacyDir = resolve(publicDir, legacyLoc);
    if (existsSync(legacyDir)) {
      rmSync(legacyDir, { recursive: true, force: true });
    }
  }

  console.log(
    `[sync-legacy-static-to-public] Locale landing pages: /${localeLandingDirs.join(", /")}/index.html`,
  );

  // 루트 로더(런타임·uiBindings·patch·모듈)는 restampRootLoaderFiles 가 맨 앞에서 맞췄다.
  if (existsSync(rootIndexPath)) {
    let rootHtml = readFileSync(rootIndexPath, "utf8");
    const bustedRootHtml = restampAssetCacheRefs(rootHtml, "index.html", buildTimestamp, assetKeys);
    if (bustedRootHtml !== rootHtml) {
      // Windows can hold this 3 MB shell briefly after the public mirror reads it.
      // Use the same bounded retry as the generated public shells instead of failing
      // a deterministic sync on a transient UNKNOWN/EBUSY write error.
      writeFileSyncWithRetry(rootIndexPath, Buffer.from(bustedRootHtml, "utf8"));
      console.log("[sync-legacy-static-to-public] Updated root index.html cache keys");
    }
  }
  // The standalone Vedic result uses the same master UI assets as the shell.
  // A fixed placeholder key kept the old guide cached after a release.
  for (const page of ['vedic-astrology.html']) {
    const sourcePath = resolve(rootDir, page);
    if (!existsSync(sourcePath)) continue;
    const source = readFileSync(sourcePath, 'utf8');
    const stamped = restampAssetCacheRefs(source, page, buildTimestamp, assetKeys);
    if (stamped !== source) writeFileSyncWithRetry(sourcePath, Buffer.from(stamped, 'utf8'));
    writeFileSyncWithRetry(resolve(publicDir, page), Buffer.from(stamped, 'utf8'));
  }
  // These pages hand-manage their script keys, so only their immutable /styles/ refs are recomputed here.
  for (const page of [resolve(rootDir, 'pet-saju.html'), resolve(publicDir, 'pet-saju.html'), resolve(publicDir, 'codedestiny-novel.html')]) {
    if (!existsSync(page)) continue;
    const source = readFileSync(page, 'utf8');
    const stamped = source.replace(/\/styles\/[^"?]+\.css\?v=[a-zA-Z0-9_-]+/g, (ref) => restampAssetCacheRefs(ref, 'index.html', buildTimestamp, assetKeys));
    if (stamped !== source) writeFileSyncWithRetry(page, Buffer.from(stamped, 'utf8'));
  }
}

/**
 * 루트 bare 자산(AnalysisEngine.js 등)의 ?v= 를 파일 내용 해시로 맞춘다.
 *
 * 🔴 반드시 다른 모든 캐시버스트 **뒤에** 돌아야 한다. 예전엔 위쪽이 무차별 치환
 * (`replace(/\?v=[a-zA-Z0-9_-]+/g, buildTimestamp)`)이라 index-inline-runtime.js 의
 * `/HwatuFortune.js?v=` 까지 덮어써서, 먼저 돌면 그 값이 되돌아갔다. 지금은
 * restampAssetCacheRefs 가 bare 참조(앞 `/` 가 붙은 것 포함)를 `keep` 으로 분류해 건드리지
 * 않지만(소유권이 여기 있다는 뜻), 순서 의존을 되살리지 않도록 뒤에 두는 계약은 그대로 지킨다.
 * restampRootLoaderFiles 가 맨 앞에서 한 번 더 부른다 — 이 키가 로더 파일 내용에 들어가므로
 * 셸이 로더 해시를 묻기 전에 맞아 있어야 한다. 여기 끝의 호출은 그 뒤로 바뀐 것이 없으면 그대로 통과한다.
 *
 * 이 자산들이 디렉터리 없는 bare 파일명이라는 점이 2026-08-08 전생 관상 장애의 원인이었다.
 */
function syncRootAssetCacheKeys() {
  const keys = computeRootAssetCacheKeys(rootDir);
  const assetNames = Object.keys(keys);
  if (!assetNames.length) return;

  const touched = [];
  for (const relPath of ROOT_ASSET_REF_FILES) {
    const abs = resolve(rootDir, relPath);
    if (!existsSync(abs)) continue;
    const current = stripLeadingBom(readFileSync(abs)).toString("utf8");
    const next = rewriteRootAssetCacheRefs(current, keys);
    if (next === current) continue;
    writeFileSyncWithRetry(abs, Buffer.from(next, "utf8"));
    touched.push(relPath);
  }

  console.log(
    `[sync-legacy-static-to-public] Root asset cache keys: ${assetNames.map((n) => `${n}=${keys[n]}`).join(", ")}`,
  );
  if (touched.length) {
    console.log(`[sync-legacy-static-to-public] Rewrote root asset refs in ${touched.length} file(s): ${touched.join(", ")}`);
  }
}

/**
 * 이 스크립트가 만든 public/ 사본을 리포 루트 `.ignore` 에 적어 **검색에서만** 뺀다.
 * ripgrep 은 .gitignore·.ignore·.rgignore 를 모두 읽으므로, git 은 이 파일을 안 보는 채로
 * Grep/Glob 결과에서 사본이 사라진다(추적·빌드·배포·CI 는 그대로다).
 *
 * 왜 필요한가 (2026-08-16 실측): public/ 은 추적 코드파일의 10%(266/2536)인데, 실제 심볼
 * 검색 히트의 19~58%를 차지한다 — 미러된 것이 정확히 자주 찾는 파일(js/core/*, 루트 엔진,
 * 정적 셸)이기 때문이다. 게다가 셸 사본 한 장이 2.68MB라 한 번 열면 컨텍스트가 통째로 날아간다.
 *
 * 🔴 판정은 **선언이 아니라 실제 내용**으로 한다. staticTargets 를 그대로 믿으면 안 된다:
 *   · staticTargets 는 icons·sudda 를 복사 대상이라 선언하지만 루트에 원본 디렉터리가 없어
 *     복사 루프에서 skip 된다 → public/icons/(20) · public/sudda/(53) 은 **원본**이다.
 *   · cpSync 는 삭제를 하지 않는다 → 루트에서 지워진 파일이 public/ 에 고아로 남는다
 *     (public/js/ 의 18개가 그것이고, 이들은 다른 사본이 없어 빼면 검색에서 영영 사라진다).
 * 그래서 ①루트에 바이트 동일한 원본이 있는 파일만 사본으로 본다. 내용이 **어긋난** 사본은
 * 일부러 남긴다 — 드리프트야말로 사람이 찾아야 할 것이다.
 *
 * ②③은 ①에 안 걸리는 파생물이다(변형이 있어 바이트가 다르다).
 */
const SEARCH_IGNORE_PATH = resolve(rootDir, ".ignore");
const SEARCH_IGNORE_BEGIN = "# >>> sync:public 생성 미러 — 자동 생성, 직접 편집 금지 >>>";
const SEARCH_IGNORE_END = "# <<< sync:public 생성 미러 <<<";

const SEARCH_IGNORE_HEADER = `# ripgrep 전용 제외 목록 — git 은 이 파일을 읽지 않는다(.gitignore 아님).
# 여기 적힌 것은 sync:public 이 루트에서 복사·파생한 사본이라, 검색에서 정본과 나란히
# 나오면 같은 내용을 두 번 읽게 된다. 원본은 들어오지 않는다(아래 블록은 자동 생성).
#
# 미러까지 포함해 찾아야 할 때 — 셋 다 살아 있다:
#   git grep <패턴>     git 은 .ignore 를 보지 않는다
#   rg -u <패턴>        --no-ignore
#   Read <경로>         경로를 직접 주는 읽기는 막히지 않는다
#
# 🔴 심볼·파일을 지우기 전 3면 grep(CLAUDE.md 원칙 9)에는 이 제외를 적용하지 말 것.
#    미러가 참조를 갖고 있는데 못 보면 "임포터 0" 을 죽음의 증거로 오독하게 된다.
#
# 갱신: npm run sync:public (마커 안쪽만 다시 쓴다)
`;

/** gitignore 문법의 메타문자를 escape 해서 경로를 리터럴로 만든다. */
function escapeIgnorePattern(relPath) {
  return relPath.replace(/[[\]*?!#\\]/g, (ch) => `\\${ch}`);
}

/**
 * 빌드가 만드는 산출물 디렉터리 — 미러 목록에 넣으면 안 된다.
 *
 * 왜 (2026-08-24): 이 블록은 **디스크에 있는 것**으로 만들어진다. `fortune/data/` 는
 * scripts/fortune-daily-once.mjs 가 빌드 때 만드는 추적 밖 데이터라, 로컬에서는 있고
 * CI 의 새 체크아웃에는 없다. 그래서 그 경로가 커밋된 `.ignore` 에 들어가면
 * verify:public-mirror-fresh 가 **환경에 따라 반대 결론**을 낸다 — 로컬은 "넣어라",
 * CI 는 "빼라". 어느 쪽으로 커밋해도 한쪽이 빨간불이라서, 매 세션 손으로 되돌리고 있었다.
 * 파일명이 날짜를 물고 도는 것(`daily-2026-08-24.json`)도 같은 뿌리의 증상이다.
 */
const MIRROR_EXCLUDED_DIRS = ["fortune/data"];

/** public/ 아래에서 "루트에 바이트 동일한 원본이 있는" 파일만 모은다. */
function collectMirroredPublicPaths(absDir, relDir, out) {
  for (const entry of readdirSync(absDir, { withFileTypes: true })) {
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    const abs = join(absDir, entry.name);
    if (MIRROR_EXCLUDED_DIRS.some((dir) => rel === dir || rel.startsWith(`${dir}/`))) continue;
    if (entry.isDirectory()) {
      collectMirroredPublicPaths(abs, rel, out);
      continue;
    }
    if (!entry.isFile()) continue;
    const rootAbs = resolve(rootDir, rel);
    // 루트에 대응 파일이 없으면 원본이다(고아 사본 포함). 여기서 걸러야 원본을 안 삼킨다.
    if (!existsSync(rootAbs) || !statSync(rootAbs).isFile()) continue;
    // 크기부터 본다 — 2.6MB 셸 같은 대형 파일을 매번 통째로 읽지 않기 위한 선필터다.
    if (statSync(abs).size !== statSync(rootAbs).size) continue;
    if (!readFileSync(abs).equals(readFileSync(rootAbs))) continue;
    out.add(`public/${rel}`);
  }
}

function syncSearchIgnoreList() {
  if (!existsSync(publicDir)) return;

  const mirrors = new Set();

  // ① 루트와 바이트 동일한 사본
  collectMirroredPublicPaths(publicDir, "", mirrors);

  // ② 루트 index.html 에서 파생한 셸 6벌 — applyLocaleSeoMeta 등으로 변형돼 ①에 안 걸린다.
  const derivedShells = ["index.html", "static/index.html", ...localeLandingDirs.map((loc) => `${loc}/index.html`)];
  for (const rel of derivedShells) {
    if (existsSync(resolve(publicDir, rel))) mirrors.add(`public/${rel}`);
  }

  // ③ public/manifest.json 에서 파생한 로케일 매니페스트 (writeLocaleManifest)
  for (const loc of localeLandingDirs) {
    const rel = `manifest.${loc}.json`;
    if (existsSync(resolve(publicDir, rel))) mirrors.add(`public/${rel}`);
  }

  const body = [...mirrors].sort().map((rel) => `/${escapeIgnorePattern(rel)}`);
  const block = [SEARCH_IGNORE_BEGIN, ...body, SEARCH_IGNORE_END].join("\n");

  const before = existsSync(SEARCH_IGNORE_PATH)
    ? stripLeadingBom(readFileSync(SEARCH_IGNORE_PATH)).toString("utf8")
    : null;

  let next;
  if (before === null) {
    next = `${SEARCH_IGNORE_HEADER}\n${block}\n`;
  } else {
    const beginAt = before.indexOf(SEARCH_IGNORE_BEGIN);
    const endAt = before.indexOf(SEARCH_IGNORE_END);
    if (beginAt !== -1 && endAt !== -1 && endAt > beginAt) {
      next = `${before.slice(0, beginAt)}${block}${before.slice(endAt + SEARCH_IGNORE_END.length)}`;
    } else {
      // 마커가 없으면 사람이 쓴 내용을 지우지 않고 뒤에 덧붙인다.
      next = `${before.replace(/\s*$/, "")}\n\n${block}\n`;
    }
  }

  if (before === next) {
    console.log(`[sync-legacy-static-to-public] Search ignore list unchanged (${body.length} mirrors).`);
    return;
  }
  writeFileSyncWithRetry(SEARCH_IGNORE_PATH, Buffer.from(next, "utf8"));
  console.log(`[sync-legacy-static-to-public] Wrote .ignore search-exclusion block (${body.length} mirrors).`);
}

syncRootAssetCacheKeys();

sanitizePublicGoogleFontReferences(publicDir);

// Generate policy documents after root assets are mirrored so their compiled stylesheet is not overwritten.
await import("./design/build-static-policy-pages.mjs");

// 🔴 반드시 마지막이다 — 위의 캐시키 재작성·폰트 정리가 사본 내용을 바꾸므로,
//    그전에 돌면 방금 어긋난 파일을 "미러 아님"으로 잘못 판정한다.
syncSearchIgnoreList();

console.log("[sync-legacy-static-to-public] Completed static asset sync.");
