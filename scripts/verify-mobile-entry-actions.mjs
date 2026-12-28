import fs from "node:fs";
import path from "node:path";

import { isBuildArtifactDir } from "./lib/source-scan-ignore.mjs";

const root = process.cwd();
const registryPath = path.join(root, "docs/design/mobile-feature-registry.md");
const registryText = readRequired(registryPath);

const sourceFiles = [
  "index.html",
  "js/mobile-interaction-patch.js",
  "js/core/index-inline-runtime.js",
  "js/core/uiBindings.js",
  "app/_lib/serviceFeatureRegistry.ts",
  "app/components/FeatureLandingPage.tsx",
  "app/components/HomeServiceSections.tsx",
  "app/components/SiteFooterHub.jsx",
  "app/page.js",
];

const sourceCorpus = sourceFiles.map((file) => readOptional(path.join(root, file))).join("\n");
const redirectRules = parseRedirectRules();
const rows = parseRows(registryText);
const routeFailures = [];
const actionFailures = [];

for (const row of rows) {
  const tokens = extractBacktickTokens(row.entry);
  for (const token of tokens) {
    if (isRouteToken(token) && !routeHasImplementation(token)) {
      routeFailures.push(`${row.name} :: ${token}`);
    }
    if (isActionToken(token) && !actionHasImplementation(token)) {
      actionFailures.push(`${row.name} :: ${token}`);
    }
  }
}

const mobileActionButtons = [
  ["mobile tarot preview CTA", ".moon-preview-card", 'href="/tarot/mingri/"'],
  ["mobile membership guide CTA", "#honeyMembershipMini", 'data-membership-cta="benefits"'],
  ["bottom nav Explore link", "#cdMobileBottomNav", 'data-nav-key="explore" data-nav-icon="✦" href="/ggulggul/services/"'],
];

const mobileFailures = mobileActionButtons
  .filter(([, scope, token]) => !(sourceCorpus.includes(scope) && sourceCorpus.includes(token)))
  .map(([label]) => label);

if (routeFailures.length || actionFailures.length || mobileFailures.length) {
  console.error("Mobile entry action verification failed.");
  printList("Missing route/static/API implementation", routeFailures);
  printList("Missing action implementation", actionFailures);
  printList("Missing mobile action wiring", mobileFailures);
  process.exitCode = 1;
} else {
  console.log("Mobile entry action verification OK");
  console.log(`- Registry rows checked: ${rows.length}`);
  console.log(`- Route tokens checked: ${countRoutes(rows)}`);
  console.log(`- Action tokens checked: ${countActions(rows)}`);
  console.log(`- Mobile action wiring: ${mobileActionButtons.length}/${mobileActionButtons.length}`);
}

function readRequired(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`Missing file: ${filePath}`);
  return fs.readFileSync(filePath, "utf8");
}

function readOptional(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
}

function parseRows(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.startsWith("|") && !line.includes("---") && !line.includes("기능명 |"))
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 7)
    .map((cells) => ({ name: cells[0], entry: cells[2] }));
}

function extractBacktickTokens(text) {
  return [...text.matchAll(/`([^`]+)`/g)]
    .map((match) => match[1].trim())
    .filter(Boolean);
}

function isRouteToken(token) {
  return token.startsWith("/") || token.startsWith("#");
}

function isActionToken(token) {
  return /^(open|goto|go|navigateTo|share|unlock|start|close|reveal|toggle|set|copy|save|clear|reset|dp)[A-Za-z0-9_]+$/.test(token);
}

function routeHasImplementation(token) {
  if (token === "/") return fileExists("index.html");
  if (token.startsWith("#")) {
    const id = token.slice(1);
    return sourceCorpus.includes(`id="${id}"`) || sourceCorpus.includes(`id='${id}'`) || sourceCorpus.includes(token);
  }
  if (token.startsWith("/api/")) {
    return sourceCorpus.includes(token) || appApiRouteExists(token) || workerRouteMentions(token);
  }

  const routePath = token.split("?")[0].split("#")[0].replace(/^\/+|\/+$/g, "");
  if (!routePath) return true;

  if (sourceCorpus.includes(`href="${token}"`) || sourceCorpus.includes(`href='${token}'`) || sourceCorpus.includes(`"${token}"`) || sourceCorpus.includes(`'${token}'`)) {
    if (staticOrAppRouteExists(routePath) || routeAliasExists(token)) return true;
  }

  return staticOrAppRouteExists(routePath) || routeAliasExists(token) || redirectResolves(token);
}

/**
 * 301/302 로 회수되는 경로도 "도달 가능"으로 인정한다.
 *
 * 레지스트리는 은퇴한 경로를 일부러 남겨 둔다 — 예: `/famous-saju` 는 2026-08-17 에 라우트가
 * 삭제됐지만 별칭 169개(`public/famous-saju-aliases.json`)와 `js/inline/saju-core-bootstrap.js`
 * 가 아직 그 URL 을 만들어서, `public/_redirects` 의 301 이 유일한 회수 수단이다. 그 사실을
 * 레지스트리에서 지우면 살아있는 리다이렉트 정보가 사라지므로, 지워야 할 쪽은 가드의 무지다.
 *
 * 🔴 fail-closed 로 판정한다 — 규칙이 있다는 것만으로 통과시키지 않고 **목적지가 실제로
 * 존재할 때만** 통과시킨다. 목적지가 없는 리다이렉트는 그대로 실패로 남아야 한다.
 * 🔴 목록을 손으로 적지 않는다(원칙 10) — `public/_redirects` 에서 전수로 읽는다.
 */
function redirectResolves(token) {
  const normalized = token.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  for (const rule of redirectRules) {
    if (!matchesRedirectFrom(rule.from, normalized)) continue;
    const target = rule.to.split("?")[0].split("#")[0].replace(/^\/+|\/+$/g, "");
    if (!target) return true; // 루트로 회수
    if (target.includes(":")) continue; // `:slug` 치환 목적지는 이 토큰만으로 확정할 수 없다
    if (staticOrAppRouteExists(target)) return true;
  }
  return false;
}

/** `/a/:slug` 는 한 세그먼트, `/a/*` 는 나머지 전부를 매칭한다(Cloudflare Pages 규칙). */
function matchesRedirectFrom(from, routeToken) {
  const fromNorm = from.replace(/\/+$/, "") || "/";
  if (fromNorm === routeToken) return true;
  if (!fromNorm.includes(":") && !fromNorm.includes("*")) return false;
  const pattern = fromNorm
    .split("/")
    .map((segment) => {
      if (segment === "*") return "(?:.+)";
      if (segment.startsWith(":")) return "[^/]+";
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return new RegExp(`^${pattern}$`).test(routeToken);
}

function parseRedirectRules() {
  const text = readOptional(path.join(root, "public", "_redirects"));
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [from, to, status] = trimmed.split(/\s+/);
    if (!from || !to || !from.startsWith("/")) continue;
    if (status && !/^30[128]$/.test(status)) continue; // 200(rewrite)·404 는 회수가 아니다
    rules.push({ from, to });
  }
  return rules;
}

function staticOrAppRouteExists(routePath) {
  if (routePath.includes("[") && routePath.includes("]")) {
    return appDynamicRouteExists(routePath);
  }
  const candidates = [
    routePath,
    `${routePath}.html`,
    path.join("public", routePath),
    path.join("public", `${routePath}.html`),
    path.join("public", routePath, "index.html"),
    path.join("app", routePath, "page.tsx"),
    path.join("app", routePath, "page.ts"),
    path.join("app", routePath, "page.jsx"),
    path.join("app", routePath, "page.js"),
  ];
  return candidates.some(fileExists);
}

function appDynamicRouteExists(routePath) {
  const appPath = path.join(root, "app");
  if (!fs.existsSync(appPath)) return false;
  const segments = routePath.split("/");
  return dynamicWalk(appPath, segments, 0);
}

function dynamicWalk(current, segments, index) {
  if (index >= segments.length) {
    return ["page.tsx", "page.ts", "page.jsx", "page.js"].some((file) => fs.existsSync(path.join(current, file)));
  }
  const segment = segments[index];
  const direct = path.join(current, segment);
  if (fs.existsSync(direct) && dynamicWalk(direct, segments, index + 1)) return true;
  const dirs = fs.readdirSync(current, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  for (const dir of dirs) {
    if (/^\[.*\]$/.test(dir.name) && dynamicWalk(path.join(current, dir.name), segments, index + 1)) return true;
  }
  return false;
}

function routeAliasExists(token) {
  const normalized = token.replace(/\/+$/, "");
  const aliases = {
    "/today": ["#destinyCardForm", "/static/#destinyCardForm"],
    "/animal/physio": ["openPhysiognomyApp"],
    "/services/animal-totem": ["openAnimalTotemModal"],
    "/services/palm-reading": ["/palm-reading"],
    "/services/tarot": ["openTarotModal", "/tarot/mingri"],
    "/flower/destiny": ["openDestinyFlowerStudio"],
    "/flower/astrology": ["openAstrologyFlowerStudio"],
    "/flower/jamidusu": ["openJamidusuFlowerStudio"],
    "/flower/sukuyo": ["openSukuyoFlowerStudio"],
    "/dream/tarot": ["openDreamModal"],
    "/dream/psycho": ["openPsychoDreamModal"],
    "/oracle/hwatu": ["openHwatuModal", "/index.html?action=openHwatuModal"],
    "/oracle/kemet": ["openKemetModal", "/index.html?action=openKemetModal"],
    "/oracle/juyuk": ["openJuyukModal", "/index.html?action=openJuyukModal"],
    "/saju/lifebook": ["/life-book-ai"],
    "/saju-picture": ["sajuPicture", "sajuFourCut"],
  };
  return (aliases[normalized] || []).some((alias) => sourceCorpus.includes(alias) || routeHasImplementation(alias));
}

/** App Router 가 직접 들고 있는 /api 핸들러(app/<경로>/route.ts). */
function appApiRouteExists(token) {
  const routePath = token.replace(/^\/+|\/+$/g, "");
  if (!routePath) return false;
  return ["route.ts", "route.tsx", "route.js", "route.mjs"]
    .some((entry) => fileExists(path.join("app", routePath, entry)));
}

function workerRouteMentions(token) {
  const workerDir = path.join(root, "worker");
  if (!fs.existsSync(workerDir)) return false;
  const sources = collectFiles(workerDir, /\.(js|mjs|ts)$/).map((file) => fs.readFileSync(file, "utf8"));
  if (sources.some((source) => source.includes(token))) return true;

  /* 🔴 워커는 /api/<묶음> 을 벗겨 하위 라우터에 넘긴다(worker/index.js:1479 등). 그래서 핸들러
     소스에는 접두사 없는 경로만 남고, 전체 토큰으로는 절대 안 잡힌다. 접두사가 index.js 에
     **실제로 등록돼 있을 때만** 나머지 경로로 다시 찾는다 — 아무 꼬리나 인정하지 않는다.
     핸들러 줄이 사라지면 따옴표째 사라지므로 가드는 그대로 문다. */
  const entry = path.join(workerDir, "index.js");
  if (!fs.existsSync(entry)) return false;
  const entrySource = fs.readFileSync(entry, "utf8");
  const segments = token.split("/").filter(Boolean);
  for (let cut = segments.length - 1; cut >= 2; cut -= 1) {
    const mount = `/${segments.slice(0, cut).join("/")}`;
    const rest = `/${segments.slice(cut).join("/")}`;
    if (!entrySource.includes(`"${mount}"`) && !entrySource.includes(`"${mount}/"`)) continue;
    if (sources.some((source) => source.includes(`"${rest}"`))) return true;
  }
  return false;
}

function actionHasImplementation(action) {
  const patterns = [
    `function ${action}`,
    `window.${action}`,
    `window['${action}']`,
    `window["${action}"]`,
    `${action}:`,
    `case '${action}'`,
    `case "${action}"`,
    `action === '${action}'`,
    `action === "${action}"`,
    `[data-action="${action}"]`,
  ];
  return patterns.some((pattern) => sourceCorpus.includes(pattern));
}

function fileExists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function collectFiles(dir, pattern) {
  const output = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // 여기서 번들을 읽으면 실패가 아니라 **거짓 통과**가 난다: 라우트가 사라져도 번들 안의
      // 옛 문자열이 workerRouteMentions() 를 만족시켜 "구현 있음"으로 보고된다.
      if (isBuildArtifactDir(entry.name)) continue;
      output.push(...collectFiles(full, pattern));
    } else if (pattern.test(entry.name)) output.push(full);
  }
  return output;
}

function countRoutes(parsedRows) {
  return parsedRows.reduce((sum, row) => sum + extractBacktickTokens(row.entry).filter(isRouteToken).length, 0);
}

function countActions(parsedRows) {
  return parsedRows.reduce((sum, row) => sum + extractBacktickTokens(row.entry).filter(isActionToken).length, 0);
}

function printList(title, items) {
  if (!items.length) return;
  console.error(`\n${title}:`);
  for (const item of items) console.error(`- ${item}`);
}
