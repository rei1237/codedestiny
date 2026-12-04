// verify-fusion-coverage 와 단위 테스트가 쓰는 장 카탈로그 빌더.
// - 초융합: worker/lib/fusion-fortune-prompt.js 의 그룹 스펙에서 실제 장 key 를 모은다.
// - 영냥이: worker/yeongnyangi 의 TS 를 esbuild 로 묶어 lifeConsultationManifest 를 실제로 돌린다.
// 런타임 모듈(lib/fusion-council/coverage-matrix.mjs)은 이 파일을 import 하지 않는다 — 프롬프트 빌더와의 순환을 피한다.
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { FUSION_SECTION_GROUP_SPECS, FUSION_DEPTH_GROUP_SPECS, FUSION_DOMAIN_GROUP_SPECS } from "../../worker/lib/fusion-fortune-prompt.js";
import { COVERAGE_SYSTEMS } from "../../lib/fusion-council/coverage-matrix.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** 장이 아닌 응답 필드(제목·인사·요약·시각화·맺음·공유문). 커버리지를 맡을 수 없다. */
export const FUSION_NON_CHAPTER_KEYS = Object.freeze(["title", "openingMessage", "executiveSummary", "visualization", "closingMessage", "shareText"]);

export function fusionChapterCatalog() {
  // v3 심화 장은 그 체계 하나만 다룬다(커버리지 소유 체계 = group.systems).
  const depthSystems = new Map(FUSION_DEPTH_GROUP_SPECS.flatMap((group) => group.keys.map((key) => [key, [...group.systems]])));
  const keys = [...FUSION_SECTION_GROUP_SPECS, ...FUSION_DEPTH_GROUP_SPECS, ...FUSION_DOMAIN_GROUP_SPECS].flatMap((group) => group.keys);
  const chapters = [];
  for (const key of new Set(keys)) {
    if (FUSION_NON_CHAPTER_KEYS.includes(key)) continue;
    const own = COVERAGE_SYSTEMS.find((system) => key === `${system}Section`);
    chapters.push({ key, systems: depthSystems.get(key) || (own ? [own] : [...COVERAGE_SYSTEMS]) });
  }
  if (!chapters.length) throw new Error("fusion chapter catalog is empty (fail-closed)");
  return chapters;
}

let yeongnyangiModule = null;
async function loadYeongnyangi() {
  if (yeongnyangiModule) return yeongnyangiModule;
  const result = await build({
    stdin: {
      contents: "export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation'; export {products} from './worker/yeongnyangi/payments/catalog'; export {fusionPremiumManifest} from './worker/yeongnyangi/fortune/consultation-budget';",
      resolveDir: ROOT,
      loader: "ts",
    },
    bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent",
  });
  const id = path.join(ROOT, ".fusion-coverage-yeongnyangi.cjs");
  const mod = new Module(id);
  mod.filename = id;
  mod.paths = Module._nodeModulePaths(ROOT);
  mod._compile(result.outputFiles[0].text, id);
  yeongnyangiModule = mod.exports;
  return yeongnyangiModule;
}

/** 영냥이 융합 상품(모둠·오마카세)마다 실제 매니페스트 장 목록. */
export async function lifeProductCatalogs() {
  const { products, lifeConsultationManifest, fusionPremiumManifest } = await loadYeongnyangi();
  const fusionProducts = products.filter((product) => product.readingKind && product.readingKind !== "single");
  if (!fusionProducts.length) throw new Error("no yeongnyangi fusion products found (fail-closed)");
  return fusionProducts.map((product) => ({
    id: product.id,
    systems: [...product.systems],
    chapters: lifeConsultationManifest(product, fusionPremiumManifest(product)).map((chapter) => ({ key: chapter.key, systems: [...(chapter.systems || [])] })),
  }));
}

/** tarot-oracle-delivery.js 의 GENERAL [id, 제목] 을 원문에서 읽는다(그 파일은 DB 모듈을 물어 import 하지 않는다). */
export function tarotGeneralFromSource() {
  const text = fs.readFileSync(path.join(ROOT, "worker/lib/tarot-oracle-delivery.js"), "utf8");
  const block = text.match(/const GENERAL = \[([\s\S]*?)\n\];/);
  if (!block) throw new Error("GENERAL not found in tarot-oracle-delivery.js (fail-closed)");
  return [...block[1].matchAll(/\['([^']+)',\s*'([^']+)'/g)].map((match) => [match[1], match[2]]);
}
