#!/usr/bin/env node
// 단독 상품 핵심 항목이 초융합 v3·영냥이 모둠/오마카세 장에 빠짐없이 배정됐는지 검사한다(fail-closed).
// 실패: 매핑 없는 항목, 없는 장 key, 그 체계를 다루지 않는 장, 낡은 매핑/면제, 타로 GENERAL 사본 불일치.
import fs from "node:fs";
import { auditCoverage, coreCoverageItems, coverageFocusText, COVERAGE_MAP, TAROT_ORACLE_PARTS } from "../lib/fusion-council/coverage-matrix.mjs";
import { fusionChapterCatalog, lifeProductCatalogs, tarotGeneralFromSource } from "./lib/fusion-coverage-catalogs.mjs";

// 워커는 TS 를 임포트하는 coverage-matrix 를 직접 물 수 없어(jest 에 TS 로더가 없다) 생성 표를 읽는다.
// `node scripts/verify-fusion-coverage.mjs --write` 로 다시 만들고, 기본 실행은 표가 낡으면 실패한다.
const FOCUS_TABLE = new URL("../lib/fusion-council/fusion-coverage-focus.generated.mjs", import.meta.url);
function renderFocusTable(fusionChapters) {
  const table = {};
  for (const { key, systems } of fusionChapters) {
    const text = coverageFocusText({ scope: "fusion", chapterKey: key, systems });
    if (text) table[key] = text;
  }
  return "// 생성 파일 — 손으로 고치지 말 것. node scripts/verify-fusion-coverage.mjs --write\n"
    + `export const FUSION_COVERAGE_FOCUS = Object.freeze(${JSON.stringify(table, null, 2)});\n`;
}

const errors = [];
try {
  const source = tarotGeneralFromSource();
  if (JSON.stringify(source) !== JSON.stringify(TAROT_ORACLE_PARTS.map((part) => [...part]))) {
    errors.push("TAROT_ORACLE_PARTS differs from GENERAL in worker/lib/tarot-oracle-delivery.js");
  }
  const items = coreCoverageItems();
  const fusionChapters = fusionChapterCatalog();
  const lifeProducts = await lifeProductCatalogs();
  errors.push(...auditCoverage({ items, map: COVERAGE_MAP, fusionChapters, lifeProducts }));
  const focusTable = renderFocusTable(fusionChapters);
  if (process.argv.includes("--write")) fs.writeFileSync(FOCUS_TABLE, focusTable);
  else if (!fs.existsSync(FOCUS_TABLE) || fs.readFileSync(FOCUS_TABLE, "utf8") !== focusTable) {
    errors.push("lib/fusion-council/fusion-coverage-focus.generated.mjs is stale — run node scripts/verify-fusion-coverage.mjs --write");
  }
  if (!errors.length) {
    const exempt = items.filter((item) => COVERAGE_MAP[item.id]?.exempt !== undefined).length;
    console.log(`verify-fusion-coverage: OK — ${items.length} core items (${exempt} exempt), ${fusionChapters.length} fusion chapters, life products ${lifeProducts.map((p) => `${p.id}:${p.chapters.length}`).join(", ")}`);
  }
} catch (error) {
  errors.push(`verify-fusion-coverage crashed: ${error?.stack || error}`);
}
if (errors.length) {
  console.error(`verify-fusion-coverage: FAIL (${errors.length})`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
