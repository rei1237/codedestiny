import { existsSync, readdirSync, readFileSync } from "node:fs";
import { posix, resolve } from "node:path";
import { NODE_TEST_PATTERNS } from "./mock-test-config.mjs";

// node --test 스위트에는 Jest 의 --findRelatedTests 같은 import 그래프가 없다. 정적 가드는 소스를
// 텍스트로 읽으므로, 테스트 본문이 변경 파일의 경로·파일명·폴더를 언급하는지로 관련 여부를 고른다.
// 넓게 잡는 쪽이 안전하다(더 많이 돈다). 전체 스위트는 CI 와 critical 티어가 계속 돌린다.
const GENERIC_STEM = /^(?:index|page|layout|route|loading|error|not-found|template|default|styles?|main|utils?|types?|constants?|config|README)$/i;

/** test:node 가 실제로 도는 파일 목록(글롭을 디스크에서 푼다). 없는 폴더는 빈 목록이다. */
export function listNodeTestFiles(root = process.cwd(), patterns = NODE_TEST_PATTERNS) {
  const files = new Set();
  for (const pattern of patterns) {
    if (!pattern.includes("*")) {
      if (existsSync(resolve(root, pattern))) files.add(pattern);
      continue;
    }
    const dir = posix.dirname(pattern);
    if (dir.includes("*")) throw new Error(`Unsupported node test pattern: ${pattern}`);
    const name = new RegExp(`^${posix.basename(pattern).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`);
    let entries = [];
    try { entries = readdirSync(resolve(root, dir), { withFileTypes: true }); } catch { /* sparse checkout */ }
    for (const entry of entries) if (entry.isFile() && name.test(entry.name)) files.add(`${dir}/${entry.name}`);
  }
  return [...files].sort();
}

/** 변경 파일 하나가 테스트 본문에서 어떤 문자열로 불릴 수 있는지. */
export function needlesFor(file) {
  const path = file.replaceAll("\\", "/");
  const needles = new Set();
  const base = posix.basename(path);
  const stem = base.replace(/\.[^.]+$/, "");
  const generic = !stem || GENERIC_STEM.test(stem);
  // public/ 미러는 원본 경로로도 읽힌다(js/core/x.js ↔ public/js/core/x.js).
  for (const variant of path.startsWith("public/") ? [path, path.slice(7)] : [path]) {
    needles.add(variant);
    // 폴더 언급은 폴더가 곧 그 기능일 때만 쓴다: page·index 처럼 이름이 흔한 파일이거나 3단계 이상 깊은 폴더.
    // js/core/ 같은 얕은 공용 폴더까지 넣으면 스위트의 6분의 1이 딸려 온다(2027-01-01 실측 166/1,042개).
    const depth = posix.dirname(variant).split("/").length;
    if (posix.dirname(variant) !== "." && (depth >= 3 || (generic && depth >= 2))) needles.add(`${posix.dirname(variant)}/`);
  }
  if (!generic) {
    needles.add(base);
    // 확장자를 바꾸거나 뺀 import: '../lib/foo', "./foo.js"
    for (const tail of ["'", '"', "`", "."]) needles.add(`/${stem}${tail}`);
  }
  return [...needles];
}

/**
 * @returns {string[]} 변경된 테스트 파일 자체 + 변경 소스를 언급하는 node 테스트(정렬, 중복 없음)
 */
export function relatedNodeTests(changedFiles, { root = process.cwd(), tests = listNodeTestFiles(root), read = (file) => readFileSync(resolve(root, file), "utf8") } = {}) {
  const changed = [...new Set((changedFiles || []).map((file) => file.replaceAll("\\", "/")))];
  const selected = new Set(changed.filter((file) => tests.includes(file)));
  const needles = [...new Set(changed.filter((file) => !tests.includes(file)).flatMap(needlesFor))];
  if (needles.length) {
    for (const test of tests) {
      if (selected.has(test)) continue;
      const body = read(test);
      if (needles.some((needle) => body.includes(needle))) selected.add(test);
    }
  }
  return [...selected].sort();
}
