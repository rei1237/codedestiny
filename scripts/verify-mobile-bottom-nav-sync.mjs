#!/usr/bin/env node
/**
 * 모바일 하단 네비 정합성 가드.
 *
 * 탭 정의 정본은 app/_lib/mobile-tabs.ts 이고, 정적 셸(index.html)은 같은 내용을 손으로 미러링한다.
 * 런타임으로 공유할 수 없는 구조라(셸은 바닐라 HTML) 어긋나면 두 화면의 탭이 갈라진다.
 * 여기서 key·라벨·href·순서가 같은지 확인하고, public/ 미러 5벌도 함께 본다.
 *
 * 사용법: node scripts/verify-mobile-bottom-nav-sync.mjs
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();

const SHELL_FILES = [
  "index.html",
  "public/index.html",
  "public/static/index.html",
  "public/en/index.html",
  "public/ja/index.html",
  "public/zh/index.html",
  // zh-TW 는 나중에 열린 로케일(lib/i18n/locales.ts)이라 이 목록에서 빠져 있었다 —
  // 그 셸의 탭이 어긋나도 검사가 통과했다.
  "public/zh-tw/index.html",
];

const failures = [];

function fail(message) {
  failures.push(message);
}

/**
 * app/_lib/mobile-tabs.ts 의 탭 배열 리터럴을 정규식으로 읽는다(빌드 없이 검사하기 위함).
 * 기본 묶음은 MOBILE_TABS(5개), FLOW_V2 가 켜지면 FLOW_V2_MOBILE_TABS(4개)가 렌더된다.
 */
function readCanonicalTabs(arrayName = "MOBILE_TABS") {
  const source = readFileSync(resolve(rootDir, "app/_lib/mobile-tabs.ts"), "utf8");

  const constants = {};
  // MOBILE_TABS 가 참조하는 액션 상수는 전부 여기 있어야 한다. 빠지면 템플릿 보간이 펼쳐지지 않아
  // 셸과 정본이 실제로는 같은데도 불일치로 잡힌다.
  for (const name of ["SAJU_TAB_ACTION", "ALL_FORTUNES_ACTION", "PROFILE_SHEET_ACTION", "LIBRARY_SHEET_ACTION", "ACCOUNT_SHEET_ACTION"]) {
    const found = source.match(new RegExp(`export const ${name}\\s*=\\s*"([^"]+)"`));
    if (!found) throw new Error(`app/_lib/mobile-tabs.ts 에서 ${name} 을 찾지 못했습니다.`);
    constants[name] = found[1];
  }

  const block = source.match(new RegExp(`export const ${arrayName}\\b[^=]*=\\s*\\[([\\s\\S]*?)\\n\\] as const;`));
  if (!block) throw new Error(`app/_lib/mobile-tabs.ts 에서 ${arrayName} 배열을 찾지 못했습니다.`);

  // 상수 참조를 먼저 펼친다. 템플릿 보간(`${SAJU_TAB_ACTION}`)을 남겨두면 항목 분해가
  // `}` 에서 끊기고, 맨 식별자 참조(shellAction: SAJU_TAB_ACTION)는 값이 빈 문자열로 읽힌다.
  let body = block[1];
  for (const [name, value] of Object.entries(constants)) {
    body = body.split("${" + name + "}").join(value);
    body = body.replace(new RegExp(`\\b${name}\\b`, "g"), `"${value}"`);
  }

  const tabs = [];
  for (const entry of body.split(/\{\s*key:/).slice(1)) {
    const read = (field, raw = entry) => {
      const found = raw.match(new RegExp(`${field}:\\s*[\`"']([^\`"']*)[\`"']`));
      return found ? found[1] : "";
    };
    const keyMatch = entry.match(/^\s*[`"']([^`"']*)[`"']/);
    if (!keyMatch) continue;
    tabs.push({
      key: keyMatch[1],
      label: read("label"),
      href: read("href"),
      glyph: read("glyph"),
      shellAction: read("shellAction"),
    });
  }
  return tabs;
}

/** 셸의 .cd-mobile-bottom-nav__main 안 앵커들을 순서대로 뽑는다. */
function readShellTabs(html) {
  const main = html.match(/<div class="cd-mobile-bottom-nav__main">([\s\S]*?)<\/div>/);
  if (!main) return null;

  const tabs = [];
  const anchorPattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/g;
  let match;
  while ((match = anchorPattern.exec(main[1])) !== null) {
    const attrs = match[1];
    const attr = (name) => {
      const found = attrs.match(new RegExp(`${name}="([^"]*)"`));
      return found ? found[1] : "";
    };
    tabs.push({
      key: attr("data-nav-key"),
      label: match[2].replace(/<[^>]*>/g, "").trim(),
      href: attr("href"),
      glyph: attr("data-nav-icon"),
      shellAction: attr("data-action"),
      ariaLabel: attr("aria-label"),
    });
  }
  return tabs;
}

// FLOW_V2 플래그 값으로 활성 묶음을 고른다. 플래그를 못 읽으면 통과시키지 않는다(fail-closed).
const { FLOW_V2 } = await import(pathToFileURL(resolve(rootDir, "lib/flow-v2/flags.mjs")).href);
if (typeof FLOW_V2 !== "boolean") {
  throw new Error("lib/flow-v2/flags.mjs 의 FLOW_V2 가 boolean 이 아닙니다.");
}
const tabsSource = readFileSync(resolve(rootDir, "app/_lib/mobile-tabs.ts"), "utf8");
if (!/export const ACTIVE_MOBILE_TABS[^=]*=\s*FLOW_V2 \? FLOW_V2_MOBILE_TABS : MOBILE_TABS;/.test(tabsSource)) {
  fail("app/_lib/mobile-tabs.ts: ACTIVE_MOBILE_TABS 가 FLOW_V2 ? FLOW_V2_MOBILE_TABS : MOBILE_TABS 가 아닙니다 — 이 검사의 활성 묶음 판정과 렌더러가 어긋납니다.");
}
const activeArray = FLOW_V2 ? "FLOW_V2_MOBILE_TABS" : "MOBILE_TABS";
const expectedCount = FLOW_V2 ? 4 : 5;
const canonical = readCanonicalTabs(activeArray);

if (canonical.length !== expectedCount) {
  fail(`${activeArray} 는 ${expectedCount}개여야 합니다 (현재 ${canonical.length}개).`);
}
// 꺼진 쪽 묶음도 파싱이 돼야 켜기/끄기 커밋에서 검사가 갑자기 깨지지 않는다.
const inactive = readCanonicalTabs(FLOW_V2 ? "MOBILE_TABS" : "FLOW_V2_MOBILE_TABS");
if (inactive.length !== (FLOW_V2 ? 5 : 4)) {
  fail(`${FLOW_V2 ? "MOBILE_TABS" : "FLOW_V2_MOBILE_TABS"} 개수가 예상과 다릅니다 (현재 ${inactive.length}개).`);
}

for (const relativePath of SHELL_FILES) {
  const absolutePath = resolve(rootDir, relativePath);
  if (!existsSync(absolutePath)) {
    fail(`${relativePath}: 파일이 없습니다. npm run sync:public 을 실행하세요.`);
    continue;
  }

  const shellTabs = readShellTabs(readFileSync(absolutePath, "utf8"));
  if (!shellTabs) {
    fail(`${relativePath}: .cd-mobile-bottom-nav__main 블록을 찾지 못했습니다.`);
    continue;
  }

  if (shellTabs.length !== canonical.length) {
    fail(`${relativePath}: 탭 개수 불일치 (정본 ${canonical.length} vs 셸 ${shellTabs.length}).`);
    continue;
  }

  // 로케일 셸(public/<locale>/index.html)은 sync:public 의 localizeHubLinks 가 그 로케일 허브가 있는
  // 경로를 /<locale>/… 로 바꾼다(예: zh-tw 의 /today/ → /zh-tw/today/). 같은 로케일 접두사만 허용한다.
  const localePrefix = (relativePath.match(/^public\/(en|ja|zh|zh-tw)\/index\.html$/) || [])[1];
  canonical.forEach((tab, index) => {
    const shellTab = shellTabs[index];
    if (localePrefix && shellTab.href === `/${localePrefix}${tab.href}`) shellTab.href = tab.href;
    // shellAction 은 셸에서 이동 대신 실행할 전역 액션이다. 어긋나면 탭이 이동해버리거나
    // 반대로 아무 일도 일어나지 않는다.
    for (const field of ["key", "label", "href", "glyph", "shellAction"]) {
      if (shellTab[field] !== tab[field]) {
        fail(`${relativePath}: ${index + 1}번째 탭 ${field} 불일치 — 정본 "${tab[field]}" vs 셸 "${shellTab[field]}".`);
      }
    }
    if (!shellTab.ariaLabel) {
      fail(`${relativePath}: ${index + 1}번째 탭(${tab.key})에 aria-label 이 없습니다.`);
    }
  });
}

// ── 로케일 라벨 길이 ───────────────────────────────────────────────────────
// 위 검사는 **한국어 라벨만** 본다. 그래서 2026-08-29 에 fr·en·nl·hi·es 의 사주 탭이
// 실기기에서 잘리고 있었는데도 이 가드가 초록불이었다(Galaxy M15, 384px 뷰포트 기준
// 한 칸의 텍스트 가용폭은 58px 인데 `Quatre Piliers (BaZi)` 는 95.5px 였다).
//
// 🔴 정확한 판정은 폰트를 가진 브라우저에서만 된다 — 여기 있는 건 **글자 수 상한 프록시**다.
// 넘치던 값들이 14~21자였고 지금 남은 값은 전부 12자 이하라 이 상한이 그 재발을 잡는다.
// 반대로 12자 이하인데도 넘치는 조합은 못 잡는다(실제로 `All Readings` 12자가 59px 였다).
// 폭이 걱정되는 문구를 새로 넣을 때는 문서의 재현 절차로 기기에서 직접 재라:
// docs/handoff/android-web-sync-2026-08-29.md
const LABEL_MAX_CHARS = 12;
const NAV_LABEL_PATH = ["shell", "cdMobileBottomNav", "cdMobileBottomNavMain"];
const DICTIONARY_DIR = resolve(rootDir, "public", "i18n");

/** 사전 파일을 전수 발견한다 — 손으로 로케일을 나열하면 새 로케일이 검사에서 빠진다. */
const dictionaryFiles = existsSync(DICTIONARY_DIR)
  ? readdirSync(DICTIONARY_DIR).filter((name) => name.endsWith(".json")).sort()
  : [];

if (dictionaryFiles.length === 0) {
  fail("public/i18n 에서 로케일 사전을 하나도 찾지 못했습니다. 검사 대상이 0건이면 통과가 아니라 실패입니다.");
}

let labelsChecked = 0;
for (const fileName of dictionaryFiles) {
  const dictionary = JSON.parse(readFileSync(resolve(DICTIONARY_DIR, fileName), "utf8"));
  let node = dictionary;
  for (const part of NAV_LABEL_PATH) node = node?.[part];
  if (!node || typeof node !== "object") {
    fail(`public/i18n/${fileName}: ${NAV_LABEL_PATH.join(".")} 가 없습니다. 하단 네비 라벨이 번역되지 않습니다.`);
    continue;
  }
  for (const [key, value] of Object.entries(node)) {
    // aria-label 은 화면에 안 보이므로 길이 제한 대상이 아니다.
    if (typeof value !== "string") continue;
    labelsChecked += 1;
    if ([...value].length > LABEL_MAX_CHARS) {
      fail(
        `public/i18n/${fileName}: 탭 라벨 ${key} 가 ${[...value].length}자입니다(상한 ${LABEL_MAX_CHARS}자) — "${value}". ` +
          "한 칸이 58px 뿐이라 잘립니다. 그 로케일의 짧은 형을 쓰세요(예: vi \"Tứ Trụ\", de \"Vier Säulen\").",
      );
    }
  }
}

if (failures.length > 0) {
  console.error("모바일 하단 네비 정합성 검사 실패:\n");
  for (const message of failures) console.error(`- ${message}`);
  console.error("\n루트 index.html 을 고친 뒤 npm run sync:public 을 실행하세요.");
  process.exit(1);
}

console.log("Mobile bottom nav sync OK");
console.log(`- FLOW_V2=${FLOW_V2} → ${activeArray}`);
console.log(`- Tabs: ${canonical.map((tab) => `${tab.key}(${tab.label})`).join(", ")}`);
console.log(`- Shells checked: ${SHELL_FILES.length}`);
console.log(`- Locale labels checked: ${labelsChecked} (${dictionaryFiles.length} dictionaries, max ${LABEL_MAX_CHARS} chars)`);
