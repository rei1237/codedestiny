// 앱(Android) 빌드 산출물 후처리.
//
// `npm run build:mobile`이 만든 dist/를 Capacitor에 넘기기 전에 앱 전용으로 손질한다.
// 웹 배포(dist → Cloudflare Pages)는 이 스크립트를 타지 않으므로 웹은 전혀 영향받지 않는다.
//
// 하는 일:
//   1) 모든 HTML의 <head> 최상단에 앱 가드를 주입한다
//      — destiny-profile.js보다 먼저 실행돼야 PortOne 경로를 가로챌 수 있다.
//   2) 웹 결제 스토어만 제거한다(구매 내역과 읽기 콘텐츠는 유지).
//   3) 죽은 자산을 제거한다(참조 0건 디렉터리 + webp 쌍이 있는 PNG 원본).
//   4) 남아 있는 위반 지점을 검사하고, 발견되면 빌드를 실패시킨다.
//
// 실행: node scripts/build-mobile-app.mjs [--dist <path>]

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { compactMobileJson } from "./lib/mobile-json.mjs";
import { CONCEPT_LIVE_PRODUCT_IDS } from "../lib/concept-consult/flags.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distArgIndex = process.argv.indexOf("--dist");
const DIST = path.resolve(ROOT, distArgIndex > -1 ? process.argv[distArgIndex + 1] : "dist");

const GUARD_SOURCE = path.join(ROOT, "scripts", "app-payment-guard.js");
const GUARD_PUBLIC_PATH = "/js/app-payment-guard.js";
// 네이티브 브릿지(window.CodeDestinyNative). 가드가 결제할 때 이걸 찾는다.
// React /app 레이아웃에만 있으면 클래식 셸에서 결제가 전부 죽으므로 전 HTML에 함께 주입한다.
const BRIDGE_SOURCE = path.join(ROOT, "scripts", "app-native-bridge.js");
const BRIDGE_PUBLIC_PATH = "/js/app-native-bridge.js";
// 앱 번들은 https://localhost 출처에서 서빙되나 그 출처엔 서버가 없다. 모든 /api/* 호출이
// 프로덕션 워커로 가도록 API base 를 가장 먼저 확정한다(가드·api-config 가 이 값을 읽음).
// API 초기화는 외부 브릿지의 첫 실행으로 옮긴다. React가 소유한 head 앞에 인라인
// 스크립트를 추가하면 기존 인라인 노드와 순서가 어긋나 hydration #418이 발생한다.
// 앱은 https://localhost 출처라, assets.code-destiny.com 의 호트링크 보호(Cloudflare)가
// Referer=https://localhost 인 프리미엄 캐릭터 컷아웃 요청을 403(error 1011)으로 막는다.
// (webp·리사이즈 등 대부분은 통과하지만, 대형 -Photoroom.png 컷아웃과 노벨 CDN 자산이 걸린다.)
// Referer 를 아예 안 보내면(no-referer) 그 Worker 가 전부 200 으로 통과시킨다 — 실측 확인.
// 이 meta 는 앱 번들 후처리에서만 주입되므로 웹(code-destiny.com Referer 유지)엔 영향 없다.
// 앱은 Referer 의존 로직이 없다(API=Bearer 헤더, OAuth=딥링크).
const REFERRER_META = `<meta name="referrer" content="no-referrer">`;
const STAGING_TEST_ORIGIN = "https://staging.code-destiny.com";
const STAGING_TEST_META = `<meta name="cd-mobile-staging-api" content="${STAGING_TEST_ORIGIN}"><meta http-equiv="Content-Security-Policy" content="connect-src 'self' ${STAGING_TEST_ORIGIN}">`;
// 브릿지가 가드보다 먼저다 — 브릿지가 런타임 타깃 플래그를 심고 window.CodeDestinyNative를
// 설치한다. (가드는 결제 시점에 지연 조회하므로 순서에 엄격하진 않지만, 명시적으로 둔다.)
const GUARD_TAG = `${REFERRER_META}<script src="${BRIDGE_PUBLIC_PATH}"></script><script src="${GUARD_PUBLIC_PATH}"></script>`;

// 앱에 없는 라우트. scripts/app-payment-guard.js의 PRUNED_ROUTES와 짝을 이룬다 —
// 여기서 파일을 지우고, 가드가 남은 링크를 제거한다. 한쪽만 하면 404가 난다.
//
//   points / premium-unlock : 웹 결제 스토어(PortOne). 앱은 /app/store를 쓴다.
//   points/history, insights, famous-saju : 동일 계정 기록과 읽기 콘텐츠이므로 보존한다.
// fortune/date: 지난 30일 날짜별 띠운세 보관함(웹 SEO 전용, 상세는 noindex). 앱에서는 약 50MB(압축 10MiB)를 차지해 뺀다.
// consultations/<컨셉 상담>: 웹에서만 판다(2026-12-28 승인 범위). 산 결과는 앱에서도 /records/view/ 로 읽는다.
const REMOVED_ROUTE_DIRS = ["premium-unlock", "fortune/date", ...CONCEPT_LIVE_PRODUCT_IDS.map((id) => `consultations/${id}`)];
const LOCALE_PREFIXES = ["", "en", "ja", "zh", "zh-tw"];

// 자산은 목록으로 지우지 않는다 — 반드시 참조 검사를 거친다.
//
// (한때 fuctionassets/tadagochi*를 "참조 0건"으로 보고 목록에 넣었다가 다마고치
//  기능이 깨질 뻔했다. tadagochi.html이 그 이미지들을 쓰고 index.html이 /tadagochi로
//  링크한다. 목록 방식은 이런 오판을 걸러낼 방법이 없다.)

// 참조 검사 대상 — 자산 파일명이 이 확장자들 안에 한 번도 안 나오면 죽은 것으로 본다.
const REFERENCE_TEXT_EXTENSIONS = new Set([".html", ".js", ".mjs", ".css", ".json", ".txt", ".xml", ".webmanifest"]);

async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir, filter, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, filter, out);
    else if (filter(full)) out.push(full);
  }
  return out;
}

async function installGuardAsset() {
  const targets = [];
  for (const [source, publicPath] of [[GUARD_SOURCE, GUARD_PUBLIC_PATH], [BRIDGE_SOURCE, BRIDGE_PUBLIC_PATH]]) {
    const target = path.join(DIST, publicPath.replace(/^\//, ""));
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(source, target);
    targets.push(target);
  }
  return targets;
}

export function injectGuardTag(html, { stagingTest = process.env.CODE_DESTINY_MOBILE_STAGING_TEST === "1" } = {}) {
  if (html.includes(GUARD_PUBLIC_PATH)) return { html, changed: false };
  const guardTag = stagingTest ? STAGING_TEST_META + GUARD_TAG : GUARD_TAG;

  // 다른 스크립트(특히 destiny-profile.js)보다 먼저 실행돼야 결제 경로를 가로챌 수 있다.
  // 단 <meta charset>보다는 뒤에 둔다 — charset이 밀리면 문서 인코딩 판정이 흔들린다.
  const charsetMatch = html.match(/<meta[^>]+charset[^>]*>/i);
  if (charsetMatch) {
    const at = charsetMatch.index + charsetMatch[0].length;
    return { html: `${html.slice(0, at)}${guardTag}${html.slice(at)}`, changed: true };
  }

  const headMatch = html.match(/<head[^>]*>/i);
  if (headMatch) {
    const at = headMatch.index + headMatch[0].length;
    return { html: `${html.slice(0, at)}${guardTag}${html.slice(at)}`, changed: true };
  }

  // <head>가 없는 조각 문서는 맨 앞에 붙인다.
  return { html: `${guardTag}${html}`, changed: true };
}

// 루트 단독 HTML(예: destiny-island.html)은 확장자 없는 링크(`/destiny-island`)로도 참조된다.
// Capacitor 로컬 서버·RouteProcessor 는 그 경로를 destiny-island/index.html 로 해석하는데,
// 별칭 파일이 없으면 RouteProcessor 폴백이 홈 셸을 돌려줘 "홈으로 튕김"이 된다.
// 별칭을 만들어 두면 classifyRoute 도 "real"로 판정해 링크 재작성까지 함께 동작한다.
const STANDALONE_HTML_ROUTE_ALIASES = ["destiny-island"];

async function aliasStandaloneHtmlRoutes() {
  const aliased = [];
  for (const route of STANDALONE_HTML_ROUTE_ALIASES) {
    const source = path.join(DIST, `${route}.html`);
    if (!(await exists(source))) continue;
    const dir = path.join(DIST, route);
    await fs.mkdir(dir, { recursive: true });
    await fs.copyFile(source, path.join(dir, "index.html"));
    aliased.push(`${route}/index.html`);
  }
  return aliased;
}

export async function removeAppForbiddenRoutes(dist = DIST) {
  const removed = [];
  for (const prefix of LOCALE_PREFIXES) {
    for (const route of REMOVED_ROUTE_DIRS) {
      const dir = path.join(dist, prefix, route);
      if (!(await exists(dir))) continue;
      await fs.rm(dir, { recursive: true, force: true });
      removed.push(path.relative(dist, dir).replace(/\\/g, "/"));
    }
    // /points/history 는 같은 서버 계정의 결제 내역이다. 웹 결제 진입 파일만 제거한다.
    for (const route of [...REMOVED_ROUTE_DIRS, "points"]) {
      const file = path.join(dist, prefix, `${route}.html`);
      if (!(await exists(file))) continue;
      await fs.rm(file, { force: true });
      removed.push(path.relative(dist, file).replace(/\\/g, "/"));
    }
    const pointsDir = path.join(dist, prefix, "points");
    if (await exists(pointsDir)) {
      for (const entry of await fs.readdir(pointsDir, { withFileTypes: true })) {
        if (entry.name === "history" && entry.isDirectory()) continue;
        const target = path.join(pointsDir, entry.name);
        await fs.rm(target, { recursive: true, force: true });
        removed.push(path.relative(dist, target).replace(/\\/g, "/"));
      }
    }
  }
  return removed;
}

// 앱은 한국어 화면만 싣는다(2026-11-08 결정). en·ja·zh·zh-tw 폴더는 웹 검색용 번역 사본으로 약 105MB다.
// 앱 안의 언어는 네이티브 언어 브리지(app-native-bridge.js, ?lang=)와 Android 앱별 언어 설정이 맡고,
// 이 폴더로 이동하지 않는다. 남은 링크는 scripts/app-payment-guard.js 가 한국어 경로로 바꾸거나
// 걷어내고, 화면의 언어 선택기도 숨긴다(두 파일이 짝을 이룬다).
// 예외: 일본 특정상거래법 고지(ja/tokushoho)는 한국어판이 없는 법정 고지라 남긴다. 일본어로 보는
// 사용자의 푸터가 이 주소를 건다(__tests__/ui/locale-footer.static.test.js). 가드의 예외와 짝이다.
export const APP_REMOVED_LOCALE_DIRS = ["en", "ja", "zh", "zh-tw"];
export const APP_KEPT_LOCALE_PAGES = ["ja/tokushoho"];

export async function removeLocaleMirrors(dist = DIST) {
  const removed = [];
  for (const locale of APP_REMOVED_LOCALE_DIRS) {
    const dir = path.join(dist, locale);
    if (!(await exists(dir))) continue;
    const kept = APP_KEPT_LOCALE_PAGES.filter((page) => page.startsWith(`${locale}/`)).map((page) => page.slice(locale.length + 1));
    if (!kept.length) {
      await fs.rm(dir, { recursive: true, force: true });
      removed.push(locale);
      continue;
    }
    for (const entry of await fs.readdir(dir)) {
      if (kept.includes(entry)) continue;
      await fs.rm(path.join(dir, entry), { recursive: true, force: true });
    }
    removed.push(`${locale}(${kept.join(", ")} 제외)`);
  }
  return removed;
}

// 웹 배포 전용 산출물 — 앱(Capacitor 로컬 번들) 런타임은 아무도 읽지 않는다.
// 2026-09-02 3면 git grep 감사: 앱 코드·네이티브(MainActivity/RouteProcessor)·가드 스크립트에 fetch·참조 0건.
// 참조 검사 방식이 아니라 명시 목록인 이유: og/ 는 <meta og:image> 절대 URL 속 파일명을
// buildReferencedNameIndex 가 "참조 있음"으로 잡아 보호해 버린다(메타 태그는 앱이 fetch 하지 않는데도).
// 그래서 이 삭제는 색인 생성보다 먼저 돌아야 한다 — main() 의 호출 순서를 옮기지 말 것.
// admin/ 은 2026-09-03 사용자 결정으로 앱에서 제외한다 — 관리자 진입은 웹에서만 한다.
// 셸의 유일한 진입점(#cdAdminFlowerWrap)은 아래 stripAppOnlyBlocks 가 같은 빌드에서 걷어내므로
// 앱에 도달 경로가 남지 않는다. 둘 중 하나만 하면 "눌렀는데 404" 가 된다 — 함께 유지할 것.
const WEB_ONLY_ARTIFACTS = ["_worker.js", "_routes.json", "_headers", "sitemap.xml", "robots.txt", "og", "404", "500", "admin", "assets/moonrise"];

async function removeWebOnlyArtifacts() {
  const removed = [];
  for (const name of WEB_ONLY_ARTIFACTS) {
    const target = path.join(DIST, name);
    if (!(await exists(target))) continue;
    await fs.rm(target, { recursive: true, force: true });
    removed.push(name);
  }
  // fail-closed: 한 건도 못 지웠다면 dist 구조가 바뀐 것이다 — 조용히 넘어가면
  // 검증기(verify-app-no-portone)의 부재 단언과 이 목록이 서로 다른 것을 보게 된다.
  if (removed.length === 0) {
    throw new Error("웹 전용 산출물을 한 건도 찾지 못했다 — dist 구조가 바뀌었거나 이 단계가 두 번 돌았다.");
  }
  return removed;
}

/**
 * dist의 모든 텍스트 파일을 한 번만 읽어 "참조된 파일명" 색인을 만든다.
 * (파일마다 grep하면 1080개라 못 쓴다)
 *
 * 파일명만 본다 — 경로 전체가 아니라. 동적으로 디렉터리를 조립하는 코드
 * (`'/images/' + dir + '/' + name`)가 있어도 파일명 리터럴은 남기 때문이다.
 */
export async function buildReferencedNameIndex(dist = DIST) {
  const files = await walk(dist, (file) => REFERENCE_TEXT_EXTENSIONS.has(path.extname(file).toLowerCase()));
  const referenced = new Set();
  for (const file of files) {
    let text = "";
    try {
      text = await fs.readFile(file, "utf8");
    } catch {
      continue;
    }
    // 파일명처럼 생긴 토큰만 뽑는다(확장자 포함). URL 인코딩된 것도 풀어서 함께 넣는다.
    for (const match of text.matchAll(/[A-Za-z0-9_%.\-가-힣 ]+\.(?:png|webp|jpg|jpeg|gif|svg)/gi)) {
      const raw = match[0];
      referenced.add(raw);
      try {
        referenced.add(decodeURIComponent(raw));
      } catch {
        /* 잘못된 인코딩은 무시 */
      }
    }
  }
  return referenced;
}

/**
 * webp 쌍이 있는 죽은 PNG 원본 제거.
 *
 * `X.png`와 `X.webp`가 같은 디렉터리에 있고 `X.png` 파일명이 dist 어디에도
 * 안 나오면, 그 PNG는 webp로 변환하고 남은 원본이다(-photoroom 등).
 * 웹 사용자에게도 그냥 나가고 있었지만, 여기서는 앱 번들만 손댄다.
 *
 * fail-safe: 참조가 하나라도 잡히면 남긴다. 지운 목록은 호출부가 출력한다.
 */
async function removeDeadPngOriginals(referenced) {
  const pngFiles = await walk(DIST, (file) => file.toLowerCase().endsWith(".png"));
  const removed = [];
  for (const png of pngFiles) {
    if (isTalismanOriginal(png, DIST)) continue;
    const webpTwin = `${png.slice(0, -4)}.webp`;
    if (!(await exists(webpTwin))) continue;
    const name = path.basename(png);
    if (referenced.has(name)) continue;
    const bytes = (await fs.stat(png)).size;
    await fs.rm(png, { force: true });
    removed.push({ path: path.relative(DIST, png).replace(/\\/g, "/"), bytes });
  }
  return removed;
}

// Brand source artwork is kept in public for future authoring. The app needs
// only its responsive derivatives; never remove a source that is referenced,
// lacks a derivative, or lives outside this explicitly owned asset directory.
export async function removeUnusedBrandSources(referenced, dist = DIST) {
  const directory = path.join(dist, "images", "brand");
  if (!(await exists(directory))) return [];
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const removed = [];
  for (const entry of entries) {
    const name = entry.name;
    if (!name.endsWith("-source.png") || referenced.has(name)) continue;
    const stem = name.slice(0, -"-source.png".length);
    if (!entries.some(other => other.isFile() && other.name.startsWith(`${stem}-`) && /-\d+\.(?:webp|avif)$/.test(other.name))) continue;
    const file = path.join(directory, name);
    const stat = await fs.lstat(file);
    if (!stat.isFile()) continue;
    await fs.rm(file);
    removed.push({ path: path.relative(dist, file).replace(/\\/g, "/"), bytes: stat.size });
  }
  return removed;
}

// 앱이 쓰지 않는 것으로 하나씩 확인한 이미지 묶음(2026-11-08, 출시 번들 텍스트와 소스 git grep).
// 파일명만으로 일괄 판정하면 `${name}-v1.webp` 같은 조립 경로(네오 스프라이트·숲 조각·보고서 인쇄본·
// 수호신·HEAVEN LIGHT v72 컷 등)를 놓치므로, 조립 경로가 없음을 확인한 묶음만 여기에 적는다.
// 원본은 public 에 남는다(생성 스크립트는 public 을 읽는다). 이름이 번들 어디든 나오면 남긴다.
export const APP_VERIFIED_DEAD_IMAGES = [
  [/^fuctionassets\/다마고치 에셋\//, "다마고치 화면은 리다이렉트 스텁만 남음"],
  [/^images\/brand\/(?:moonlight-garden-(?:adaptive|icon)-source\.png|moonlight-garden-splash-\d+\.(?:webp|avif)|yeongnyangi-yeoni-cameo\.png|[a-z-]+-loading-v\d+-source\.webp|yeoni-yeongnyangi-loading-v2-\d+\.(?:webp|avif))$/, "아이콘·스플래시 생성 원본과 은퇴한 로딩 그림"],
  [/^assets\/yeongnyangi\/companion\/[a-z-]+-original\.png$/, "잠금화면 동행 그림의 webp 이전 원본"],
  [/^assets\/yeongnyangi\/service-packs\/[a-z]+-gift-set-v1\.webp$/, "선물 세트 그림은 v2만 사용"],
  [/^assets\/yeongnyangi\/mv\/heaven-light-(?:v[456]-ch\d-320|(?:v5-)?poster-\d+)\.webp$/, "HEAVEN LIGHT는 v7 포스터·v72 컷만 사용"],
  [/^assets\/yeongnyangi\/hat\/[a-z-]+-v\d+-(?:\d+\.avif|(?:640|960|1536)\.webp)$/, "앱 모자 화면은 초대장·기숙사별 기준 WebP만 사용"],
  [/^images\/destiny-island\/gate-hero-(?:mobile|desktop)(?:-v2)?\.webp$/, "운명섬 첫 그림 교체 전 사본"],
  [/^images\/destiny-bias\/stage\/idol-[fm]\d\.webp$/, "최애 무대는 배경 그림만 사용"],
  [/^assets\/sharing\/[a-z]+-letter-v1\.jpg$/, "OG 카드는 웹 서버가 사이트에서 직접 가져감"],
  [/^assets\/threads\//, "스레드 게시 이미지는 워커가 사이트 URL로 게시"],
  [/^(?:assets\/mascot\/moonstone-lotus-v2(?:-480)?\.(?:png|webp)|images\/consultation\/seo-hanbi-tiger-v1-\d+\.webp|icons\/code-destiny-moonlight-pass\.webp|icons\/neo-mode-icon\.png|assets\/yeongnyangi\/payment-alliance\/moonlight-fish-ticket-shop-v1\.webp|assets\/yeongnyangi\/detail\/01-consultation-intro\.webp)$/, "참조가 없는 단일 그림"],
];

export async function removeVerifiedDeadImages(referenced, dist = DIST) {
  const images = await walk(dist, (file) => /\.(?:png|webp|avif|jpe?g|gif)$/i.test(file));
  const removed = [];
  for (const file of images) {
    const relative = path.relative(dist, file).replace(/\\/g, "/");
    const rule = APP_VERIFIED_DEAD_IMAGES.find(([pattern]) => pattern.test(relative));
    if (!rule || referenced.has(path.basename(file))) continue;
    const { size } = await fs.stat(file);
    await fs.rm(file, { force: true });
    removed.push({ path: relative, bytes: size, reason: rule[1] });
  }
  return removed;
}

// ── 앱 전용: 이미지 축소 ─────────────────────────────────────────────────────
// 일반 이미지는 1080px로 제한한다. 상세 소개 그림은 원래 해상도를 유지한다.
// 2026-08-29 실측(`unzip -v` 로 압축 크기 집계):
// AAB 110.7MB 중 이미지가 72.4MB(65%)였고 텍스트·코드는 전부 합쳐 32.4MB였다.
// 선명해야 하는 자산(스프라이트 시트·컷아웃·타로 카드)의 분류는 scripts/optimize-images.mjs
// 의 HERO_PATTERNS 와 같은 정책이다 — 그 모듈은 import 하면 run()이 돌아 여기에 다시 적는다.
const IMAGE_MAX_WIDTH = 1080;
const IMAGE_QUALITY_DEFAULT = 76;
const IMAGE_QUALITY_CRISP = 86;
const IMAGE_QUALITY_AVIF = 50;
const PNG_PALETTE_QUALITY = 90;
const CRISP_PATTERNS = ["sprite", "photoroom", "mascot", "pig", "tarot", "tea-cups", "ten-gods"];
const RESIZABLE_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg"]);
// AVIF variants were copied at source quality and bypassed the mobile budget.
// Keep every URL/format, including responsive alternatives; only encode the app copy.
const OPTIMIZABLE_EXTENSIONS = new Set([...RESIZABLE_EXTENSIONS, ".avif"]);
export function isTalismanOriginal(file, dist = DIST) {
  return path.relative(dist, file).replace(/\\/g, "/").startsWith("assets/talismans/originals/");
}
export function isIntroductionImage(file, dist = DIST) {
  const relative = path.relative(dist, file).replace(/\\/g, "/");
  return ["feature-details/", "images/service-introductions/", "images/consultation-editorial/", "images/feature-details/"].some(prefix => relative.startsWith(prefix));
}

export function mobileImageCacheKey(input, filename, versions, preserveDimensions = false) {
  const ext = path.extname(filename).toLowerCase();
  const quality = CRISP_PATTERNS.some(p => path.basename(filename).toLowerCase().includes(p)) ? IMAGE_QUALITY_CRISP : IMAGE_QUALITY_DEFAULT;
  const policy = {schema:2,ext,quality,avif:IMAGE_QUALITY_AVIF,pngPalette:PNG_PALETTE_QUALITY,width:IMAGE_MAX_WIDTH};
  if (preserveDimensions) Object.assign(policy, { schema: 3, width: null, preserveIntroductionDimensions: true });
  return createHash("sha256").update(input).update(JSON.stringify({...policy,sharp:versions.sharp,vips:versions.vips})).digest("hex");
}

// Runtime readers fetch manifests and use panel.src/variants. Keep all manifests,
// referenced basenames (including dynamically assembled URLs), and unknown folders.
// The separate images/feature-details library uses literal image URLs in the
// shipped catalogs. Do not extend this to service-introductions: PDF artwork
// there is also selected by a dynamically assembled theme name.
export async function removeUnusedIntroductionImages(referenced, dist = DIST) {
  const directory = path.join(dist, "feature-details", "crafted");
  const removed = [];
  async function removeUnreferencedWebps(folder) {
    if (!(await exists(folder))) return;
    for (const image of await fs.readdir(folder, { withFileTypes: true })) {
      if (!image.isFile() || !/^[a-z0-9-]+\.webp$/i.test(image.name) || referenced.has(image.name)) continue;
      const file = path.join(folder, image.name);
      const bytes = (await fs.stat(file)).size;
      await fs.rm(file);
      removed.push({ path: path.relative(dist, file).replace(/\\/g, "/"), bytes });
    }
  }
  if (await exists(directory)) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const folder = path.join(directory, entry.name);
      const manifest = path.join(folder, "manifest.json");
      if (!(await exists(manifest))) continue;
      const detail = JSON.parse(await fs.readFile(manifest, "utf8"));
      if (!Array.isArray(detail.panels) || detail.panels.length === 0) continue;
      await removeUnreferencedWebps(folder);
    }
  }
  await removeUnreferencedWebps(path.join(dist, "images", "feature-details"));
  return removed;
}

// The yeongnyangi deck UI asks only for the default 'std' size (lib/tarot/yeongnyangi-deck.ts).
// The deck manifest bundled into JS still lists thumb/hi, so the name index keeps them alive;
// the app drops those two sizes explicitly and fails closed if any 'std' file is missing.
// The app also ships the webp only: TarotCardArt/TarotDrawRitual skip the avif source under IS_APP_BUILD,
// because a <picture> whose chosen source 404s does not fall back to its <img>.
export const APP_TAROT_KEPT_SIZE = "std";
export async function removeUnusedTarotSizes(dist = DIST) {
  const folder = path.join(dist, "assets", "yeongnyangi", "tarot", "v1");
  const manifestFile = path.join(folder, "manifest.json");
  if (!(await exists(manifestFile))) return [];
  const manifest = JSON.parse(await fs.readFile(manifestFile, "utf8"));
  const arts = [...(manifest.cards || []), manifest.back].filter(Boolean);
  const local = (src) => path.join(dist, ...String(src).split("?")[0].replace(/^\//, "").split("/"));
  for (const art of arts) {
    for (const src of [art.files?.[APP_TAROT_KEPT_SIZE]].filter(Boolean)) {
      if (!(await exists(local(src)))) throw new Error(`타로 ${APP_TAROT_KEPT_SIZE} 이미지가 없다: ${src}`);
    }
  }
  const removed = [];
  for (const art of arts) {
    for (const [format, files] of [["webp", art.files], ["avif", art.avifFiles]]) {
      for (const [size, src] of Object.entries(files || {})) {
        if (format === "webp" && size === APP_TAROT_KEPT_SIZE) continue;
        const file = local(src);
        if (!(await exists(file))) continue;
        const bytes = (await fs.stat(file)).size;
        await fs.rm(file);
        removed.push({ path: path.relative(dist, file).replace(/\\/g, "/"), bytes });
      }
    }
  }
  return removed;
}

// Crafted detail artwork is fetched only after a closed <details> is opened, and a failed
// image opens the full transcript (CraftedProductDetail onErrorCapture). The app points
// those panels at the same files on the website instead of shipping ~100MB of art.
// Fail-safe: a file stays bundled unless the website serves bytes identical to public/,
// and any path that code or HTML names directly (not just a manifest) stays bundled too.
export const CRAFTED_REMOTE_ORIGIN = "https://code-destiny.com";
const CRAFTED_PREFIX = "/feature-details/crafted/";
const CRAFTED_IMAGE_RE = /^\/feature-details\/crafted\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|avif|png|jpe?g)$/i;
const REMOTE_VERIFY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function collectCraftedImageSources(value, out = new Set()) {
  if (typeof value === "string") { if (CRAFTED_IMAGE_RE.test(value)) out.add(value); }
  else if (Array.isArray(value)) value.forEach((item) => collectCraftedImageSources(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectCraftedImageSources(item, out));
  return out;
}
function rewriteCraftedImageSources(value, remote) {
  if (typeof value === "string") return remote.has(value) ? CRAFTED_REMOTE_ORIGIN + value : value;
  if (Array.isArray(value)) return value.map((item) => rewriteCraftedImageSources(item, remote));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rewriteCraftedImageSources(item, remote)]));
  return value;
}

async function sha256OfUrl(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "user-agent": "code-destiny-app-build" } });
  if (!response.ok) return null;
  return createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex");
}

export async function offloadCraftedDetailImages({ dist = DIST, root = ROOT, remoteHash = sha256OfUrl, now = Date.now() } = {}) {
  const directory = path.join(dist, "feature-details");
  if (!(await exists(path.join(directory, "crafted")))) return { offloaded: [], kept: [], network: 0 };
  // Crafted manifests and the feature-detail JSON that embeds crafted editions are the only readers.
  const manifests = [];
  for (const file of await walk(directory, (name) => name.toLowerCase().endsWith(".json"))) {
    manifests.push({ file, detail: JSON.parse(await fs.readFile(file, "utf8")) });
  }
  const sources = new Set();
  for (const { detail } of manifests) collectCraftedImageSources(detail, sources);

  // Paths written literally into code/HTML/RSC are rendered without the manifest rewrite.
  const named = new Set();
  const texts = await walk(dist, (file) => /\.(?:html|js|mjs|txt|css)$/i.test(file));
  for (const file of texts) {
    const text = await fs.readFile(file, "utf8");
    if (!text.includes(CRAFTED_PREFIX)) continue;
    for (const match of text.matchAll(/\/feature-details\/crafted\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|avif|png|jpe?g)/gi)) named.add(match[0]);
  }

  const cacheFile = path.join(root, "build-cache", "app-remote-verified-v1.json");
  let cache = {};
  try { cache = JSON.parse(await fs.readFile(cacheFile, "utf8")); } catch { /* first run */ }
  const candidates = [];
  const kept = [];
  for (const src of sources) {
    const bundled = path.join(dist, ...src.slice(1).split("/"));
    const original = path.join(root, "public", ...src.slice(1).split("/"));
    if (named.has(src)) { kept.push({ src, reason: "named-in-code" }); continue; }
    if (!(await exists(bundled)) || !(await exists(original))) { kept.push({ src, reason: "missing-local" }); continue; }
    candidates.push({ src, bundled, sha: createHash("sha256").update(await fs.readFile(original)).digest("hex") });
  }
  const verified = new Set();
  let cursor = 0;
  let network = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const item = candidates[cursor++];
      const hit = cache[item.src];
      if (hit && hit.sha === item.sha && now - hit.at < REMOTE_VERIFY_TTL_MS) { verified.add(item.src); continue; }
      let remote = null;
      try { network += 1; remote = await remoteHash(CRAFTED_REMOTE_ORIGIN + item.src); } catch { /* keep bundled */ }
      if (remote === item.sha) { verified.add(item.src); cache[item.src] = { sha: item.sha, at: now }; }
      else { kept.push({ src: item.src, reason: remote ? "remote-differs" : "remote-missing" }); delete cache[item.src]; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(12, candidates.length) }, worker));
  await fs.mkdir(path.dirname(cacheFile), { recursive: true });
  await fs.writeFile(cacheFile, JSON.stringify(cache));

  for (const { file, detail } of manifests) {
    const before = JSON.stringify(detail);
    const after = rewriteCraftedImageSources(detail, verified);
    if (JSON.stringify(after) !== before) await fs.writeFile(file, JSON.stringify(after, null, 2));
  }
  const offloaded = [];
  for (const item of candidates) {
    if (!verified.has(item.src)) continue;
    const bytes = (await fs.stat(item.bundled)).size;
    await fs.rm(item.bundled);
    offloaded.push({ path: item.src.slice(1), bytes });
  }
  return { offloaded, kept, network };
}

// 부적 원본(장당 약 2.6MB)은 배경화면 스튜디오에서 고를 때만 웹 출처에서 받는다(TalismanStudio가
// verifyOriginal로 sha를 다시 본다). 카탈로그 sha와 번들 사본·웹 사본이 모두 같을 때만 뺀다.
export async function offloadTalismanOriginals({ dist = DIST, root = ROOT, remoteHash = sha256OfUrl, now = Date.now() } = {}) {
  const catalogFile = path.join(dist, "assets", "talismans", "catalog.json");
  if (!(await exists(catalogFile))) return { offloaded: [], kept: [], network: 0 };
  const catalog = JSON.parse(await fs.readFile(catalogFile, "utf8"));
  const cacheFile = path.join(root, "build-cache", "app-remote-verified-v1.json");
  let cache = {};
  try { cache = JSON.parse(await fs.readFile(cacheFile, "utf8")); } catch { /* first run */ }
  const offloaded = [];
  const kept = [];
  let network = 0;
  for (const asset of catalog.assets || []) {
    const src = String(asset.src || "");
    if (!/^\/assets\/talismans\/originals\/[a-z0-9-]+\.png$/.test(src)) continue;
    const bundled = path.join(dist, ...src.slice(1).split("/"));
    if (!(await exists(bundled))) continue;
    const sha = createHash("sha256").update(await fs.readFile(bundled)).digest("hex");
    if (sha !== asset.sha256) { kept.push({ src, reason: "local-differs" }); continue; }
    const hit = cache[src];
    let ok = Boolean(hit && hit.sha === sha && now - hit.at < REMOTE_VERIFY_TTL_MS);
    if (!ok) {
      let remote = null;
      try { network += 1; remote = await remoteHash(CRAFTED_REMOTE_ORIGIN + src); } catch { /* keep bundled */ }
      ok = remote === sha;
      if (ok) cache[src] = { sha, at: now };
      else { kept.push({ src, reason: remote ? "remote-differs" : "remote-missing" }); delete cache[src]; }
    }
    if (!ok) continue;
    const bytes = (await fs.stat(bundled)).size;
    await fs.rm(bundled);
    offloaded.push({ path: src.slice(1), bytes });
  }
  await fs.mkdir(path.dirname(cacheFile), { recursive: true });
  await fs.writeFile(cacheFile, JSON.stringify(cache));
  return { offloaded, kept, network };
}

// 기능 소개 그림은 기능마다 한 장(<기능>-960.webp)과 목록용 썸네일 한 장(-320)만 앱에 싣는다. 다른 크기 변형(원본 1536·480·640),
// 메타 태그 전용 OG, 그림이 같은 feature-details 사본은 빼고 "뺀 경로 → 남긴 한 장" 표를 남긴다.
// MainActivity.resolveRoute(AppImageAliases)가 이 표로 요청을 돌려주므로 srcset이나 `${base}-320.webp`처럼
// 조립되는 경로도 그대로 그려진다. 웹 원본(public)은 건드리지 않는다.
export const APP_IMAGE_ALIAS_FILE = "app-image-aliases.tsv";
// limit: 48×32 축소본 픽셀 평균 차이. 같은 형식 사본은 2 미만, jpeg↔webp 재인코딩은 7 안팎, 다른 그림은 30 이상이다.
async function sharpSameArt(a, b, limit = 2) {
  const { default: sharp } = await import("sharp");
  // 버퍼로 읽는다 — 경로를 주면 sharp가 핸들을 쥔 채라 윈도우에서 뒤이은 삭제가 막힌다.
  const [ba, bb] = await Promise.all([fs.readFile(a), fs.readFile(b)]);
  const [ma, mb] = await Promise.all([sharp(ba).metadata(), sharp(bb).metadata()]);
  if (ma.width !== mb.width || ma.height !== mb.height) return false;
  const raw = (buffer) => sharp(buffer).resize(48, 32, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const [ra, rb] = await Promise.all([raw(ba), raw(bb)]);
  let diff = 0;
  for (let i = 0; i < ra.length; i += 1) diff += Math.abs(ra[i] - rb[i]);
  return diff / ra.length < limit;
}
export async function consolidateIntroductionImages({ dist = DIST, sameArt = sharpSameArt } = {}) {
  const introDir = path.join(dist, "images", "service-introductions");
  const detailDir = path.join(dist, "feature-details", "assets");
  const aliases = new Map();
  const removed = [];
  const drop = async (dir, name, target) => {
    const file = path.join(dir, name);
    const bytes = (await fs.stat(file)).size;
    await fs.rm(file);
    const from = "/" + path.relative(dist, file).replace(/\\/g, "/");
    aliases.set(from, target);
    removed.push({ path: from.slice(1), bytes });
  };
  const introNames = (await exists(introDir)) ? (await fs.readdir(introDir)).filter((name) => name.endsWith(".webp")) : [];
  const intro = new Set(introNames);
  for (const name of introNames) {
    const match = name.match(/^(.+?)(?:-(320|480|640))?\.webp$/);
    // 목록 썸네일(표시 폭 약 100~160px)이 960 그림을 디코드하지 않게 같은 비율의 -320 한 장은 남긴다.
    if (!match || name.endsWith("-960.webp") || match[2] === "320" || !intro.has(`${match[1]}-960.webp`)) continue;
    await drop(introDir, name, `/images/service-introductions/${match[1]}-960.webp`);
  }
  if (await exists(detailDir)) {
    const slugs = new Map();
    for (const name of await fs.readdir(detailDir)) {
      const match = name.match(/^(.+?)-(320|480|960|catalog-320|og)\.webp$/);
      if (!match) continue;
      if (!slugs.has(match[1])) slugs.set(match[1], []);
      slugs.get(match[1]).push(name);
    }
    for (const [slug, names] of slugs) {
      const own = `${slug}-960.webp`;
      const shared = intro.has(own) ? `/images/service-introductions/${own}` : null;
      let keep = names.includes(own) ? `/feature-details/assets/${own}` : shared;
      if (!keep) continue;
      if (shared && keep !== shared && await sameArt(path.join(detailDir, own), path.join(introDir, own))) {
        await drop(detailDir, own, shared);
        keep = shared;
      }
      // 작은 변형(320·catalog-320)은 남긴 그림과 짝인 썸네일 한 장으로 모은다: 소개 그림을 쓰면 소개 -320,
      // 아니면 이 기능의 -320, 그것도 없으면 큰 그림.
      const introThumb = `${slug}-320.webp`;
      const ownThumb = keep === shared && intro.has(introThumb) ? null : names.find((name) => name === introThumb) || null;
      const thumb = ownThumb ? `/feature-details/assets/${ownThumb}` : keep === shared && intro.has(introThumb) ? `/images/service-introductions/${introThumb}` : keep;
      for (const name of names) {
        if (name === own || name === ownThumb) continue;
        await drop(detailDir, name, /-(?:catalog-)?320\.webp$/.test(name) ? thumb : keep);
      }
    }
  }
  const table = [...aliases].sort(([a], [b]) => a.localeCompare(b)).map(([from, to]) => `${from}\t${to}`).join("\n");
  await fs.writeFile(path.join(dist, APP_IMAGE_ALIAS_FILE), table ? table + "\n" : "");
  return { removed, aliases };
}

/**
 * 타로 카드 그림(tarot-cards)은 같은 그림이 jpeg·webp 두 벌로 실려 있다. 여러 화면이 `.jpeg` 이름을
 * 조립해 부르므로 호출부를 고치는 대신 jpeg를 빼고 별칭 표에 "jpeg → 같은 이름 webp"를 더한다.
 * WebView는 이미지를 바이트 서명으로 디코드하므로 jpeg 경로로 webp 바이트를 받아도 그려진다.
 * 크기가 다르거나 그림이 달라 보이면 남긴다. consolidateIntroductionImages 뒤에 돌아 표에 덧붙인다.
 */
export const APP_TAROT_JPEG_SAME_ART_LIMIT = 12;
export async function aliasTarotCardJpegs({ dist = DIST, sameArt = (a, b) => sharpSameArt(a, b, APP_TAROT_JPEG_SAME_ART_LIMIT) } = {}) {
  const dir = path.join(dist, "tarot-cards");
  const removed = [];
  const aliases = new Map();
  if (!(await exists(dir))) return { removed, aliases };
  const names = new Set(await fs.readdir(dir));
  for (const name of [...names].sort()) {
    const match = name.match(/^(.+)\.jpe?g$/i);
    if (!match || !names.has(`${match[1]}.webp`)) continue;
    const file = path.join(dir, name);
    if (!(await sameArt(file, path.join(dir, `${match[1]}.webp`)))) continue;
    const bytes = (await fs.stat(file)).size;
    await fs.rm(file);
    aliases.set(`/tarot-cards/${name}`, `/tarot-cards/${match[1]}.webp`);
    removed.push({ path: `tarot-cards/${name}`, bytes });
  }
  if (aliases.size) {
    const tableFile = path.join(dist, APP_IMAGE_ALIAS_FILE);
    const rows = new Map();
    if (await exists(tableFile)) {
      for (const line of (await fs.readFile(tableFile, "utf8")).split(/\r?\n/)) {
        const [from, to] = line.split("\t");
        if (from && to) rows.set(from, to);
      }
    }
    for (const [from, to] of aliases) rows.set(from, to);
    await fs.writeFile(tableFile, [...rows].sort(([a], [b]) => a.localeCompare(b)).map(([from, to]) => `${from}\t${to}`).join("\n") + "\n");
  }
  return { removed, aliases };
}

/**
 * 바이트가 같은 이미지 사본 중 참조 0건인 것 제거.
 *
 * fail-safe 둘: 참조가 하나라도 잡히면 남긴다. 한 묶음이 전부 참조 0건이면 한 벌은
 * 남긴다 — 파일명을 동적으로 조립하는 코드를 색인이 놓쳤을 수 있다(tadagochi 사고와 같은 축).
 */
export async function removeRedundantImageCopies(referenced, dist = DIST) {
  const images = await walk(dist, (file) => RESIZABLE_EXTENSIONS.has(path.extname(file).toLowerCase()));
  const byDigest = new Map();
  for (const image of images) {
    const digest = createHash("sha1").update(await fs.readFile(image)).digest("hex");
    if (!byDigest.has(digest)) byDigest.set(digest, []);
    byDigest.get(digest).push(image);
  }
  const removed = [];
  for (const copies of byDigest.values()) {
    if (copies.length < 2) continue;
    const dead = copies.filter((file) => !isTalismanOriginal(file, dist) && !referenced.has(path.basename(file)));
    const drop = dead.length === copies.length ? dead.slice(1) : dead;
    for (const file of drop) {
      const bytes = (await fs.stat(file)).size;
      await fs.rm(file, { force: true });
      removed.push({ path: path.relative(dist, file).replace(/\\/g, "/"), bytes });
    }
  }
  return removed;
}

/**
 * 폭이 상한을 넘는 이미지를 줄이고 다시 인코딩한다. 앱 번들(dist 사본)만 손대므로
 * public/ 원본과 웹 배포본은 그대로다.
 *
 * fail-safe 셋: 결과가 원본보다 크면 버리고 원본을 남긴다. 인코딩이 실패해도 원본을 남긴다.
 * 여러 프레임(애니메이션 webp/gif)은 건너뛴다 — 재인코딩하면 첫 장으로 눌린다.
 * 확대는 하지 않는다. 소개 그림은 크기를 바꾸지 않고 인코딩만 최적화한다.
 */
export async function shrinkOversizedImages(dist = DIST) {
  // verify-app-no-portone.mjs 가 이 모듈에서 색인 함수만 가져다 쓴다 —
  // 그 경로까지 네이티브 모듈(sharp)을 물리지 않도록 여기서만 불러온다.
  const { default: sharp } = await import("sharp");
  const cacheDir = path.join(ROOT, "build-cache", "mobile-images-v2");
  await fs.mkdir(cacheDir, { recursive: true });
  const images = await walk(dist, (file) => OPTIMIZABLE_EXTENSIONS.has(path.extname(file).toLowerCase()));
  let rewritten = 0;
  let skipped = 0;
  let freed = 0;
  let cursor = 0;
  // A bounded pool keeps large existing asset libraries from serializing release builds.
  // Each worker owns a distinct file; encoding settings and size safeguards are unchanged.
  async function resizeWorker() {
   while (cursor < images.length) {
    const image = images[cursor++];
    if (isTalismanOriginal(image, dist)) { skipped += 1; continue; }
    const input = await fs.readFile(image);
    const before = input.length;
    const ext = path.extname(image).toLowerCase();
    const base = path.basename(image).toLowerCase();
    const preserveDimensions = isIntroductionImage(image, dist);
    const quality = CRISP_PATTERNS.some((p) => base.includes(p)) ? IMAGE_QUALITY_CRISP : IMAGE_QUALITY_DEFAULT;
    let output;
    const cachedFile = path.join(cacheDir, mobileImageCacheKey(input, image, sharp.versions, preserveDimensions));
    try { output = await fs.readFile(cachedFile); } catch { /* Cache misses follow the same encoder. */ }
    try {
     if (!output) {
      // 버퍼로 넘긴다 — 경로를 주면 sharp 가 핸들을 쥔 채라 같은 파일 쓰기가 윈도우에서 막힌다.
      const source = sharp(input);
      const meta = await source.metadata();
      if ((meta.pages ?? 1) > 1) {
        skipped += 1;
        continue;
      }
      // Keep the source dimensions of introduction art, including small type.
      // Reuse the existing quality policy; never replace it with a larger encode.
      const sized = !preserveDimensions && meta.width > IMAGE_MAX_WIDTH ? source.resize({ width: IMAGE_MAX_WIDTH }) : source;
      if (ext === ".png") output = await sized.png({ compressionLevel: 9, palette: true, quality: PNG_PALETTE_QUALITY, effort: 8 }).toBuffer();
      else if (ext === ".avif") output = await sized.avif({ quality: IMAGE_QUALITY_AVIF, effort: 5 }).toBuffer();
      else if (ext === ".webp") output = await sized.webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
      else output = await sized.jpeg({ quality }).toBuffer();
      const temporary = cachedFile + "." + randomUUID() + ".tmp";
      await fs.writeFile(temporary, output.length < before ? output : input);
      try { await fs.rename(temporary, cachedFile); } catch { await fs.rm(temporary, { force: true }); }
     }
    } catch {
      skipped += 1;
      continue;
    }
    if (output.length >= before) {
      skipped += 1;
      continue;
    }
    await fs.writeFile(image, output);
    rewritten += 1;
    freed += before - output.length;
   }
  }
  await Promise.all(Array.from({ length: Math.min(4, images.length) }, resizeWorker));
  return { rewritten, skipped, freed, total: images.length };
}

// ── 앱 전용: 실제-페이지 라우트 링크를 /route/index.html 로 해석 ──────────────
// Capacitor 로컬 서버는 확장자 없는 URL을 html5mode SPA 폴백으로 루트 홈 셸에 넘긴다
// (WebViewLocalServer html5mode=true, 경로단위 RouteProcessor 없음). 이 사이트는 다중
// 페이지 정적 export(각 라우트=route/index.html)라서, "실제 페이지" 라우트(로그인/회원가입/
// 프리미엄 AI 등)로 가는 확장자 없는 링크가 홈 셸로 가로채져 "메인으로 돌아가는" 것처럼 보인다.
// → 앱 번들에서 실제 페이지로 가는 링크만 /route/index.html 로 바꿔 폴백을 우회한다.
//   셸로 덮어쓴 기능 라우트(/saju/basic 등)는 그대로 둬 셸+자동열기가 동작하게 한다.
// 웹 빌드(build:cf)는 이 스크립트를 타지 않으므로 웹은 영향 없음.

// promote-static-shell-to-root.mjs의 assertShellLooksReady와 동일한 셸 판별 마커.
const SHELL_MARKERS = ['id="authQuickLinks"', "openHwatuModal"];

const routeClassCache = new Map(); // route(clean) → 'real' | 'shell' | 'missing' | 'ext' | 'root'
async function classifyRoute(routePath) {
  const clean = String(routePath || "").replace(/\/+$/, "");
  if (!clean || clean === "/") return "root";
  const last = clean.slice(clean.lastIndexOf("/") + 1);
  if (last.includes(".")) return "ext"; // 이미 확장자 있음(직접 서빙됨)
  if (routeClassCache.has(clean)) return routeClassCache.get(clean);
  const indexFile = path.join(DIST, clean.replace(/^\//, ""), "index.html");
  let cls;
  if (!(await exists(indexFile))) {
    cls = "missing";
  } else {
    let content = "";
    try {
      content = await fs.readFile(indexFile, "utf8");
    } catch {
      content = "";
    }
    cls = SHELL_MARKERS.every((m) => content.includes(m)) ? "shell" : "real";
  }
  routeClassCache.set(clean, cls);
  return cls;
}

// 정규식 매치(group3=경로)에서 실제-페이지 라우트만 골라 rewrite 맵을 만든다.
async function buildRealRouteRewriteMap(text, re) {
  const paths = new Set();
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null) {
    const p = m[3];
    if (!p || p.startsWith("//")) continue; // 프로토콜상대/외부 제외
    paths.add(p);
  }
  const map = new Map();
  for (const p of paths) {
    if ((await classifyRoute(p)) === "real") map.set(p, p.replace(/\/+$/, "") + "/index.html");
  }
  return map;
}

// <a href="/route"> → <a href="/route/index.html">  (실제 페이지만; #hash·?query 보존)
// 대용량 VN·음원 자산을 번들에서 빼고 CDN 으로 참조한다(게임 앱의 자산 스트리밍 방식).
//
// codedestinyassets 는 앱 번들 최대 블록(102MB)이다. 그중 CDN 에 실재하는 remote 80개만 빼고,
// CDN 에 없는 bundledLocalOnly 17개(캐릭터 스프라이트 webp)는 반드시 남긴다 — 빼면 캐릭터가 깨진다.
// 목록은 scripts/app-remote-assets.json 이 정본이다. 🔴 CDN 실재를 검증하는 스크립트는 없다 —
// 목록을 고칠 때는 CDN(assets.code-destiny.com)에서 해당 경로를 손으로 확인할 것.
//
// 참조 재작성은 VN 의 `var X = PROD ? "<CDN>" : "<로컬>";` 삼항에서 베이스를 **파싱해서** 쓴다.
// 하드코딩하면 CDN 주소가 바뀔 때 조용히 어긋난다.
const REMOTE_ASSET_MANIFEST = path.join(ROOT, "scripts", "app-remote-assets.json");

async function readRemoteAssetManifest() {
  try {
    return JSON.parse(await fs.readFile(REMOTE_ASSET_MANIFEST, "utf8"));
  } catch {
    return null;
  }
}

// `var NOVEL=PROD?"https://assets…/CodeDestinyNovel/":"/codedestinyassets/CodeDestinyNovel/";`
// → { NOVEL: { cdn: "https://assets…/CodeDestinyNovel/", prefix: "CodeDestinyNovel/" } }
function parseVnAssetBases(html) {
  const bases = {};
  const re = /var\s+([A-Z][A-Z0-9_]*)\s*=\s*PROD\s*\?\s*"([^"]+)"\s*:\s*"\/codedestinyassets\/([^"]*)"/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    bases[match[1]] = { cdn: match[2], prefix: match[3] };
  }
  return bases;
}

function rewriteVnAssetsToCdn(html, remoteSet) {
  const bases = parseVnAssetBases(html);
  const names = Object.keys(bases);
  if (!names.length) return { html, changed: false, rewritten: 0 };

  let rewritten = 0;
  const re = new RegExp(`\\b(${names.join("|")})\\s*\\+\\s*enc\\("([^"]+)"\\)`, "g");
  const out = html.replace(re, (full, varName, rest) => {
    const base = bases[varName];
    if (!base) return full;
    // CDN 에 없는 파일은 로컬 참조를 그대로 둔다(번들에도 남긴다).
    if (!remoteSet.has(base.prefix + rest)) return full;
    rewritten += 1;
    return `"${base.cdn}"+enc("${rest}")`;
  });
  return { html: out, changed: rewritten > 0, rewritten };
}

async function removeRemoteAssetFiles(remoteList) {
  let removed = 0;
  let bytes = 0;
  for (const rel of remoteList) {
    const target = path.join(DIST, "codedestinyassets", rel);
    try {
      const stat = await fs.stat(target);
      await fs.rm(target, { force: true });
      removed += 1;
      bytes += stat.size;
    } catch {
      // 이미 없는 파일은 넘어간다(재빌드 시 정상).
    }
  }
  return { removed, bytes };
}

// 연이/네오 토글은 앱에서도 그대로 둔다.
//
// 한동안 앱 빌드에서 이 토글 마크업을 들어냈다. 그런데 셸의 마지막 테마 적용(js/share.js 의
// window.load 핸들러)이 #themeCheckbox 존재 여부로 감싸여 있어, 마크업이 없으면 <html> 과 <body> 의
// 테마 상태가 어긋난 채 남는다 — 이 프로젝트가 금지한 "반쪽 오버라이드" 상태다.
// 그 결과 로딩 중 다크→연이로 뒤집혀 보였고, 여기에 테마 강제까지 겹치자 홈이 흰 화면이 됐다.
// 상단이 상태바에 가리는 문제는 마크업 삭제가 아니라 safe-area 보정으로 푼다(styles/app-shell.css).

// 자사 절대 URL 앵커 → 상대경로.
//
// Capacitor 는 앱 출처와 다른 호스트를 웹뷰에 로드하지 않고 외부 Chrome 으로 던진다
// (Bridge.launchIntent). 그래서 <a href="https://code-destiny.com/…"> 를 한 번만 눌러도
// 사용자가 앱 밖 웹사이트에 갇히고, 그 페이지엔 결제 가드가 없어 Play 안티스티어링
// 위반 소지까지 생긴다.
//
// ⚠️ 앵커만 바꾼다. canonical·og:image·PWA 아이콘·JSON-LD 는 절대 URL 이어야 정상이라
//    같이 바꾸면 공유 카드와 아이콘이 깨진다(dist 기준 절대 URL 2,499건 중 대부분이 그쪽이다).
const OWN_ABSOLUTE_ANCHOR_RE = /(<a\s[^>]*?href=)(["'])https?:\/\/(?:www\.)?code-destiny\.com([^"']*)\2/gi;

function rewriteOwnAbsoluteAnchors(html) {
  let changed = false;
  const out = html.replace(OWN_ABSOLUTE_ANCHOR_RE, (full, prefix, quote, rest) => {
    changed = true;
    const relative = rest && rest.startsWith("/") ? rest : `/${rest || ""}`;
    return `${prefix}${quote}${relative}${quote}`;
  });
  return { html: out, changed };
}

async function rewriteRealPageLinks(html) {
  const HREF_RE = /(\bhref=)(["'])(\/[^"'#?]+)([#?][^"']*)?\2/g;
  const map = await buildRealRouteRewriteMap(html, HREF_RE);
  if (map.size === 0) return { html, changed: false };
  const out = html.replace(HREF_RE, (full, pre, q, p, suffix) => {
    const target = map.get(p);
    return target ? `${pre}${q}${target}${suffix || ""}${q}` : full;
  });
  return { html: out, changed: out !== html };
}

// location.assign('/route') / location.href='/route' / window.open('/route', …)
// → 실제 페이지면 /route/index.html 로. 완결된 문자열 리터럴만 대상(연결식은 매치 안 됨).
async function rewriteRealPageJsNav(js) {
  const NAV_RE = /((?:window\.)?location\.(?:assign|replace)\(\s*|(?:window\.)?location\.href\s*=\s*|window\.open\(\s*)(["'])(\/[^"'#?]+)([#?][^"']*)?\2/g;
  const map = await buildRealRouteRewriteMap(js, NAV_RE);
  if (map.size === 0) return { js, changed: false };
  const out = js.replace(NAV_RE, (full, pre, q, p, suffix) => {
    const target = map.get(p);
    return target ? `${pre}${q}${target}${suffix || ""}${q}` : full;
  });
  return { js: out, changed: out !== js };
}

// 동일 오리진 Cloudflare Image Resizing 접두어 제거.
//
// `/cdn-cgi/image/<opts>/<path>` 는 Cloudflare **존(zone) 기능**이라 앱에는 존재하지 않는다 —
// 앱은 https://localhost 출처이고 번들에 cdn-cgi/ 디렉터리가 없으며, MainActivity 의
// RouteProcessor 는 마지막 세그먼트에 "." 이 있으면 자산 요청으로 그대로 흘려보내므로 전부 404 다.
// 홈의 "당신에게 맞는 운세를 선택하세요" 카드 6장이 실기기에서 깨진 이미지로 뜨던 원인(2026-08-30).
// 마크업의 인라인 onerror 폴백은 재현 하네스에서는 구제하는데 실기기에서는 구제하지 못했다 —
// 그래서 폴백을 손보는 대신 죽은 URL 자체를 앱 번들에서 없앤다.
//
// ⚠️ 두 가지는 건드리지 않는다:
//   - 교차 오리진(https://assets.code-destiny.com/cdn-cgi/…) — 별개 존이라 앱에서도 정상이다.
//     정규식이 구분자(따옴표·공백·괄호·= ·,)로 시작하도록 강제해 호스트 뒤의 경로는 매치되지 않는다.
//   - 뒤에 경로가 없는 조각 리터럴("/cdn-cgi/image/width=220,quality=82,format=auto") — 런타임에
//     조립되므로 잘라내면 접합이 깨진다. 옵션 뒤의 `/<path>.<ext>` 를 요구해 자연히 제외된다.
const SAME_ORIGIN_RESIZE_RE = /([\s"'(=,])\/cdn-cgi\/image\/[^/"'()\s]+\/(?=[^"'()\s]*\.[A-Za-z0-9]{2,5})/g;

export function stripSameOriginResizePrefixes(text) {
  let rewritten = 0;
  const out = text.replace(SAME_ORIGIN_RESIZE_RE, (full, delimiter) => {
    rewritten += 1;
    return `${delimiter}/`;
  });
  return { text: out, rewritten };
}

// 앱 전용 스트립 — 소스가 `<!--cd-app-strip-->` … `<!--/cd-app-strip-->` 로 감싼 구간을 걷어낸다.
//
// 왜 마커인가: 셸 index.html 은 문자열로 읽는 verify 스크립트가 61개라 소스에서 지울 수 없고,
// 클래스·id 를 정규식으로 겨누면 마크업이 조금만 바뀌어도 조용히 빗나간다. 마커는 무엇을 지우는지가
// 소스 옆에 남고, 옮겨도 따라간다.
//
// 🔴 이 마커는 scripts/strip-dist-html-comments.mjs 의 mustKeep 이 보존해 준다 — 그 예외를 빼면
//    postbuild 가 표식을 먼저 지워 이 패스가 대상 0건으로 죽는다(아래 fail-closed 가 그때 문다).
//
// 현재 대상(둘 다 index.html 푸터):
//   · cd-footer-shell — SEO 내부 링크 허브. 앱에는 하단 네비·홈 IA 가 같은 진입을 갖고,
//     그 안의 /insights/ 는 REMOVED_ROUTE_DIRS 로 앱에서 지워지는 죽은 링크다.
//   · cdAdminFlowerWrap — 관리자 진입. WEB_ONLY_ARTIFACTS 의 admin/ 제거와 한 쌍이다.
// 남기는 것: 개인정보 수집 안내문 · 정책 링크 6개 · 사업자 정보(법적 필수). 언어 선택기는 가드가 CSS로 숨긴다.
const APP_STRIP_RE = /<!--cd-app-strip-->[\s\S]*?<!--\/cd-app-strip-->/g;
const APP_STRIP_MARKER_RE = /<!--\/?cd-app-strip-->/g;

export function stripAppOnlyBlocks(html) {
  let stripped = 0;
  const out = html.replace(APP_STRIP_RE, () => {
    stripped += 1;
    return "";
  });
  return { html: out, stripped };
}

export async function stripAppOnlyMarkedBlocks(dist = DIST) {
  const files = await walk(dist, (file) => file.toLowerCase().endsWith(".html"));
  let touched = 0;
  let stripped = 0;
  for (const file of files) {
    const original = await fs.readFile(file, "utf8");
    if (!original.includes("<!--cd-app-strip-->")) continue;
    const result = stripAppOnlyBlocks(original);
    if (!result.stripped) continue;
    await fs.writeFile(file, result.html, "utf8");
    touched += 1;
    stripped += result.stripped;
  }

  // fail-closed ①: 대상이 0건이면 통과가 아니라 실패다 — 소스에서 마커가 사라졌거나
  // postbuild 의 주석 제거가 표식을 먹은 것이다(stripSameOriginImageResizing 과 같은 정책).
  if (stripped === 0) {
    throw new Error(
      "앱 전용 스트립 마커(<!--cd-app-strip-->)를 한 건도 찾지 못했다.\n" +
        "   · 소스 index.html 에서 마커가 지워졌는지\n" +
        "   · scripts/strip-dist-html-comments.mjs 의 mustKeep 이 여전히 마커를 보존하는지 확인할 것."
    );
  }

  // fail-closed ②: 짝이 안 맞아 남은 표식이 있으면 그 구간은 앱에 그대로 남았다는 뜻이다.
  const remaining = [];
  for (const file of files) {
    const text = await fs.readFile(file, "utf8");
    const left = (text.match(APP_STRIP_MARKER_RE) || []).length;
    if (left) remaining.push(`${path.relative(dist, file).split(path.sep).join("/")} (표식 ${left}개)`);
  }
  if (remaining.length) {
    throw new Error(`짝이 맞지 않는 앱 스트립 표식이 남았다:\n   - ${remaining.join("\n   - ")}`);
  }

  return { files: touched, stripped };
}

const RESIZE_SCAN_EXTENSIONS = /\.(?:html|css|js|mjs|json|webmanifest|xml|txt)$/i;

export async function stripSameOriginImageResizing(dist = DIST) {
  const files = await walk(dist, (file) => RESIZE_SCAN_EXTENSIONS.test(file));
  let touched = 0;
  let rewritten = 0;
  for (const file of files) {
    const original = await fs.readFile(file, "utf8");
    if (!original.includes("/cdn-cgi/image/")) continue;
    const result = stripSameOriginResizePrefixes(original);
    if (!result.rewritten) continue;
    await fs.writeFile(file, result.text, "utf8");
    touched += 1;
    rewritten += result.rewritten;
  }

  // fail-closed ①: 대상이 0건이면 통과가 아니라 실패다 — 정본이 바뀌었거나 이 재작성기가 죽은 것이다.
  // (rewriteVnAssetsToCdn 이 매칭 0건으로 조용히 통과하며 죽어 있던 전례가 있다.)
  if (rewritten === 0) {
    throw new Error(
      "동일 오리진 /cdn-cgi/image/ 참조를 한 건도 찾지 못했다 — 정본이 바뀌었거나 이 재작성기가 죽었다.\n" +
        "   참조가 정말 사라졌다면 이 패스를 테스트와 함께 제거할 것."
    );
  }

  // fail-closed ②: 재작성 뒤에도 남아 있으면 앱에서 그 이미지는 404 다.
  const remaining = [];
  for (const file of files) {
    const text = await fs.readFile(file, "utf8");
    const left = stripSameOriginResizePrefixes(text).rewritten;
    if (left) remaining.push(`${path.relative(dist, file).split(path.sep).join("/")} (${left}건)`);
  }
  if (remaining.length) {
    throw new Error(`동일 오리진 /cdn-cgi/image/ 참조가 남았다:\n   - ${remaining.join("\n   - ")}`);
  }

  return { files: touched, rewritten };
}

async function main() {
  if (process.env.CODE_DESTINY_MOBILE_STAGING_TEST === "1" && process.env.NEXT_PUBLIC_API_URL !== STAGING_TEST_ORIGIN) {
    throw new Error(`Set NEXT_PUBLIC_API_URL=${STAGING_TEST_ORIGIN} for the staging test bundle.`);
  }
  if (!(await exists(DIST))) {
    console.error(`❌ dist를 찾을 수 없습니다: ${DIST}\n   먼저 \`npm run build:mobile\`을 실행하세요.`);
    process.exit(1);
  }

  console.log(`\n📦 앱 빌드 후처리: ${path.relative(ROOT, DIST) || DIST}`);

  const guardAssets = await installGuardAsset();
  const guardAssetNames = guardAssets.map((target) => path.relative(DIST, target).replace(/\\/g, "/"));
  console.log(`  ✅ 결제 가드·네이티브 브릿지 배치: ${guardAssetNames.join(", ")}`);

  const removed = await removeAppForbiddenRoutes();
  console.log(`  ✅ 앱에 없는 라우트 제거: ${removed.length ? removed.join(", ") : "(없음)"}`);
  const removedLocales = await removeLocaleMirrors();
  console.log(`  ✅ 외국어 웹 사본 제외(앱은 한국어 경로만): ${removedLocales.length ? removedLocales.join(", ") : "(없음)"}`);

  const aliased = await aliasStandaloneHtmlRoutes();
  console.log(`  ✅ 단독 HTML 라우트 별칭: ${aliased.length ? aliased.join(", ") : "(없음)"}`);

  const webOnly = await removeWebOnlyArtifacts();
  console.log(`  ✅ 웹 전용 산출물 제거: ${webOnly.join(", ")}`);

  // 색인보다 먼저 — 지워진 마크업이 참조하던 자산까지 죽은 것으로 잡히게(라우트 제거와 같은 이유).
  const appStripped = await stripAppOnlyMarkedBlocks();
  console.log(`  ✅ 앱 전용 스트립 구간 제거: ${appStripped.stripped}블록 / HTML ${appStripped.files}개`);

  // 라우트를 지운 뒤에 색인을 만든다 — 지워진 SEO 페이지가 참조하던 자산까지 죽은 것으로 잡히게.
  const referenced = await buildReferencedNameIndex();
  const removedIntroductions = await removeUnusedIntroductionImages(referenced);
  console.log(`  ✅ 미사용 상세 소개 그림 제외: ${removedIntroductions.length}개 (${(removedIntroductions.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB)`);
  const removedTarot = await removeUnusedTarotSizes();
  console.log(`  ✅ 앱이 쓰지 않는 타로 크기(thumb·hi) 제외: ${removedTarot.length}개 (${(removedTarot.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB)`);
  const crafted = await offloadCraftedDetailImages();
  console.log(`  ✅ 상세 그림 웹 참조 전환: ${crafted.offloaded.length}개 (${(crafted.offloaded.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB), 번들 유지 ${crafted.kept.length}개, 원격 확인 ${crafted.network}건`);
  for (const item of crafted.kept.filter((entry) => entry.reason !== "named-in-code").slice(0, 10)) console.log(`       - 유지 ${item.src} (${item.reason})`);
  const talismans = await offloadTalismanOriginals();
  console.log(`  ✅ 부적 원본 웹 참조 전환: ${talismans.offloaded.length}개 (${(talismans.offloaded.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB), 번들 유지 ${talismans.kept.length}개, 원격 확인 ${talismans.network}건`);
  for (const item of talismans.kept) console.log(`       - 유지 ${item.src} (${item.reason})`);
  const introductions = await consolidateIntroductionImages();
  // 남긴 한 장은 이름이 코드에 조립돼 있어도 지워지지 않게 참조 색인에 넣는다(중복 사본 정리 단계).
  for (const target of introductions.aliases.values()) referenced.add(path.posix.basename(target));
  console.log(`  ✅ 기능 소개 그림 한 장으로: ${introductions.removed.length}개 제외 (${(introductions.removed.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB), 남긴 그림 ${new Set(introductions.aliases.values()).size}장`);
  const tarotJpegs = await aliasTarotCardJpegs();
  for (const target of tarotJpegs.aliases.values()) referenced.add(path.posix.basename(target));
  console.log(`  ✅ 타로 카드 jpeg를 같은 그림 webp로: ${tarotJpegs.removed.length}개 제외 (${(tarotJpegs.removed.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB)`);
  const removedSources = await removeUnusedBrandSources(referenced);
  console.log(`  ✅ 미사용 브랜드 원본 사본 제외: ${removedSources.length}개 (${(removedSources.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB)`);
  const removedDead = await removeVerifiedDeadImages(referenced);
  console.log(`  ✅ 확인된 미사용 이미지 묶음 제외: ${removedDead.length}개 (${(removedDead.reduce((bytes, item) => bytes + item.bytes, 0) / 1048576).toFixed(1)} MB)`);
  const removedPngs = await removeDeadPngOriginals(referenced);
  const freedMB = removedPngs.reduce((sum, item) => sum + item.bytes, 0) / 1048576;
  console.log(`  ✅ 죽은 PNG 원본 제거: ${removedPngs.length}개 (${freedMB.toFixed(1)} MB)`);
  // 무엇이 사라졌는지 보이게 남긴다 — 이미지가 깨지면 여기부터 본다.
  for (const item of removedPngs.slice(0, 30)) {
    console.log(`       - ${item.path} (${(item.bytes / 1048576).toFixed(2)} MB)`);
  }
  if (removedPngs.length > 30) console.log(`       … 외 ${removedPngs.length - 30}개`);

  const removedCopies = await removeRedundantImageCopies(referenced);
  const copiesMB = removedCopies.reduce((sum, item) => sum + item.bytes, 0) / 1048576;
  console.log(`  ✅ 중복 이미지 사본 제거: ${removedCopies.length}개 (${copiesMB.toFixed(1)} MB)`);

  const htmlFiles = await walk(DIST, (file) => file.toLowerCase().endsWith(".html"));
  let injected = 0;
  let linkRewritten = 0;
  let absoluteRewritten = 0;
  let vnAssetRewrites = 0;
  const remoteManifest = await readRemoteAssetManifest();
  const remoteSet = new Set(remoteManifest?.remote || []);
  if (!remoteSet.size) {
    console.warn("  ⚠️ scripts/app-remote-assets.json 을 읽지 못했다 — 대용량 자산이 번들에 그대로 들어간다");
  }
  for (const file of htmlFiles) {
    const original = await fs.readFile(file, "utf8");
    const guarded = injectGuardTag(original);
    const vnAssets = remoteSet.size ? rewriteVnAssetsToCdn(guarded.html, remoteSet) : { html: guarded.html, changed: false, rewritten: 0 };
    const absolute = rewriteOwnAbsoluteAnchors(vnAssets.html);
    const linked = await rewriteRealPageLinks(absolute.html);
    if (!guarded.changed && !vnAssets.changed && !absolute.changed && !linked.changed) continue;
    await fs.writeFile(file, linked.html, "utf8");
    vnAssetRewrites += vnAssets.rewritten;
    if (guarded.changed) injected += 1;
    if (absolute.changed) absoluteRewritten += 1;
    if (linked.changed) linkRewritten += 1;
  }
  console.log(`  ✅ 결제 가드 주입: HTML ${injected}/${htmlFiles.length}개`);
  if (remoteSet.size) {
    const purged = await removeRemoteAssetFiles(remoteManifest.remote);
    console.log(`  ✅ VN·음원 자산 CDN 참조 전환: 참조 ${vnAssetRewrites}건 재작성`);
    console.log(`     번들에서 제외: ${purged.removed}개 / ${(purged.bytes / 1024 / 1024).toFixed(1)} MB (CDN 미보유 ${remoteManifest.bundledLocalOnly?.length || 0}개는 유지)`);
  }
  console.log(`  ✅ 자사 절대 URL 앵커 → 상대경로: HTML ${absoluteRewritten}개`);
  console.log(`  ✅ 실제-페이지 링크(html5mode 우회) 재작성: HTML ${linkRewritten}개`);

  // JS 내 정적 네비게이션(location.assign/replace/href, window.open)도 실제 페이지는
  // /route/index.html 로 — 프리미엄 AI 등 클릭 시 홈 셸로 튕기는 문제 우회.
  const jsFiles = await walk(path.join(DIST, "js"), (file) => file.toLowerCase().endsWith(".js"));
  let jsNavRewritten = 0;
  for (const file of jsFiles) {
    const original = await fs.readFile(file, "utf8");
    const { js, changed } = await rewriteRealPageJsNav(original);
    if (!changed) continue;
    await fs.writeFile(file, js, "utf8");
    jsNavRewritten += 1;
  }
  console.log(`  ✅ JS 정적 네비(html5mode 우회) 재작성: ${jsNavRewritten}개`);

  const resized = await stripSameOriginImageResizing();
  console.log(`  ✅ 동일 오리진 이미지 리사이징 접두어 제거: ${resized.rewritten}건 / ${resized.files}개 파일`);

  const shrunk = await shrinkOversizedImages();
  console.log(`  ✅ 이미지 축소: ${shrunk.rewritten}/${shrunk.total}개 재인코딩 (${(shrunk.freed / 1048576).toFixed(1)} MB 절감, 건너뜀 ${shrunk.skipped}개)`);

  const json = await compactMobileJson(DIST);
  console.log(`  ✅ 앱 JSON 공백 제거: ${json.rewritten}/${json.total}개 (${((json.beforeBytes - json.afterBytes) / 1048576).toFixed(1)} MB 절감, 값·문자열·숫자 토큰 유지)`);

  console.log("\n✅ 앱 빌드 후처리 완료 — 이어서 `node scripts/verify-app-no-portone.mjs`로 검증하세요.\n");
}

// 직접 실행할 때만 돈다. verify-app-no-portone.mjs가 buildReferencedNameIndex를
// 재사용하려고 import하는데(판정 규칙을 두 벌 두지 않으려고), 그때 후처리가 돌면 안 된다.
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(`❌ 앱 빌드 후처리 실패: ${error.message}`);
    process.exit(1);
  });
}
