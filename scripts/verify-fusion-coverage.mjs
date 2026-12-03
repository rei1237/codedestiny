#!/usr/bin/env node
// 단독 상품 핵심 항목이 초융합 v3·영냥이 모둠/오마카세 장에 빠짐없이 배정됐는지 검사한다(fail-closed).
// 실패: 매핑 없는 항목, 없는 장 key, 그 체계를 다루지 않는 장, 낡은 매핑/면제, 타로 GENERAL 사본 불일치.
import { auditCoverage, coreCoverageItems, COVERAGE_MAP, TAROT_ORACLE_PARTS } from "../lib/fusion-council/coverage-matrix.mjs";
import { fusionChapterCatalog, lifeProductCatalogs, tarotGeneralFromSource } from "./lib/fusion-coverage-catalogs.mjs";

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
