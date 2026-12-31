// 컨셉 상담 상품 등록소. 새 상품은 products/<id>.mjs 를 만들고 아래 CONCEPT_PRODUCT_LIST 에 한 줄 더한다.
// 설계: docs/plans/concept-consult/02-framework.md 3절. 검증은 fail-closed 다(어기면 던진다).
import { saleFlagAllows } from "../payment/sale-flag.mjs";
import { CONCEPT_TIERS, tierFor } from "./tiers.mjs";
import { NINE_CHARM_PRODUCT } from "./products/nine-charm.mjs";
import { MONEY_BOWL_PRODUCT } from "./products/money-bowl.mjs";
import { MARRIAGE_SECRET_PRODUCT } from "./products/marriage-secret.mjs";
import { REUNION_READING_PRODUCT } from "./products/reunion-reading.mjs";
import { SAJU_TIER_PRODUCT } from "./products/saju-tier.mjs";
import { SUCCESS_PATH_PRODUCT } from "./products/success-path.mjs";
import { CRUSH_READING_PRODUCT } from "./products/crush-reading.mjs";
import { SLUMP_READING_PRODUCT } from "./products/slump-reading.mjs";
import { NOBLE_AND_FOE_PRODUCT } from "./products/noble-and-foe.mjs";
import { EGYPT_ORACLE_PRODUCT } from "./products/egypt-oracle.mjs";
import { FENG_SHUI_PRODUCT } from "./products/feng-shui.mjs";

export const CONCEPT_CONSULT_FLAG = "CONCEPT_CONSULT_V1";
export const CONCEPT_FEATURE_PREFIX = "concept-";
export const CONCEPT_BRANDS = Object.freeze(["ggulggul", "yeongnyangi"]);
export const CONCEPT_MASTERS = Object.freeze(["yeoni", "neo", "hanbi", "yun", "musung", "yeongnyangi"]);
// 근거 추출기가 있는 엔진만 쓸 수 있다. 추출기를 더하면 여기에도 더한다.
export const CONCEPT_ENGINES = Object.freeze(["saju", "ziwei", "sukuyo", "egypt"]);
// 상품이 받는 입력. 정의에 inputs 가 없으면 본인 생년월일만 받는다.
export const CONCEPT_INPUTS = Object.freeze(["me", "partner", "question", "cards"]);
export const conceptInputs = (product) => (Array.isArray(product?.inputs) && product.inputs.length ? product.inputs : ["me"]);

// 여기 올린 상품은 결제 키 concept-<id> 의 가격 행(worker/lib/paid-feature-registry.js)과 함께 등록한다.
// 플래그가 꺼져 있으면 라우트도 결제도 열리지 않는다(가격 행의 saleFlag).
const CONCEPT_PRODUCT_LIST = Object.freeze([NINE_CHARM_PRODUCT, MONEY_BOWL_PRODUCT, MARRIAGE_SECRET_PRODUCT, REUNION_READING_PRODUCT, SUCCESS_PATH_PRODUCT, SAJU_TIER_PRODUCT, CRUSH_READING_PRODUCT, SLUMP_READING_PRODUCT, NOBLE_AND_FOE_PRODUCT, EGYPT_ORACLE_PRODUCT, FENG_SHUI_PRODUCT]);

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export function conceptFeatureKey(id) {
  return `${CONCEPT_FEATURE_PREFIX}${id}`;
}

// evidenceFields: 엔진 이름 → 그 추출기가 내는 근거 id 목록. rules: 등록된 결정적 판정 규칙 이름 목록.
export function validateConceptProduct(product, { evidenceFields = {}, rules = [] } = {}) {
  const errors = [];
  const fail = (message) => errors.push(`${product?.id || "(id 없음)"}: ${message}`);
  if (!product || typeof product !== "object") return ["상품 정의가 객체가 아니다"];
  if (!ID_PATTERN.test(product.id || "")) fail("id 는 소문자·숫자·하이픈이어야 한다");
  if (!CONCEPT_BRANDS.includes(product.brand)) fail(`brand 가 ${CONCEPT_BRANDS.join("|")} 가 아니다`);
  if (!CONCEPT_MASTERS.includes(product.master)) fail("master 가 등록된 마스터가 아니다");
  for (const key of ["nameKey", "questionKey"]) if (typeof product[key] !== "string" || !product[key]) fail(`${key} 가 없다`);
  if (!Array.isArray(product.engines) || product.engines.length === 0) fail("engines 가 비었다");
  else for (const engine of product.engines) if (!CONCEPT_ENGINES.includes(engine)) fail(`엔진 ${engine} 의 근거 추출기가 없다`);
  if (!CONCEPT_TIERS[product.tier]) fail("tier 가 등록된 단계가 아니다");
  if (product.amountKRW != null && !(Number.isInteger(product.amountKRW) && product.amountKRW > 0 && product.amountKRW % 100 === 0)) fail("amountKRW 는 100원 단위 양의 정수여야 한다");
  if (product.inputs != null) {
    const inputs = Array.isArray(product.inputs) ? product.inputs : [];
    if (!inputs.includes("me")) fail("inputs 에 me 가 없다");
    if (new Set(inputs).size !== inputs.length) fail("inputs 가 겹친다");
    for (const input of inputs) if (!CONCEPT_INPUTS.includes(input)) fail(`입력 ${input} 을 받는 장치가 없다`);
  }
  if (!Array.isArray(product.chapters)) return [...errors, `${product.id}: chapters 가 배열이 아니다`];

  if (CONCEPT_TIERS[product.tier] && Array.isArray(product.engines)) {
    try {
      const computed = tierFor(product);
      if (computed !== product.tier) fail(`장 수·엔진 수로 계산한 단계는 ${computed} 인데 정의는 ${product.tier} 다`);
    } catch (error) {
      fail(error.message);
    }
  }

  // 판정 규칙의 결과 id 는 규칙 이름과 같다. 그 장이 쓰는 규칙의 결과도 근거로 고를 수 있다.
  const known = new Set([...(product.engines || []).flatMap((engine) => evidenceFields[engine] || []), ...rules]);
  const seen = new Set();
  for (const chapter of product.chapters) {
    const where = `장 ${chapter?.id || "(id 없음)"}`;
    if (!ID_PATTERN.test(chapter?.id || "")) fail(`${where}: id 형식이 틀렸다`);
    if (seen.has(chapter?.id)) fail(`${where}: id 가 겹친다`);
    seen.add(chapter?.id);
    if (typeof chapter?.titleKey !== "string" || !chapter.titleKey) fail(`${where}: titleKey 가 없다`);
    if (typeof chapter?.purpose !== "string" || !chapter.purpose) fail(`${where}: purpose 가 없다`);
    if (!Array.isArray(chapter?.evidence) || chapter.evidence.length < 2) fail(`${where}: 근거가 2개 미만이다`);
    else for (const field of chapter.evidence) if (!known.has(field)) fail(`${where}: 근거 ${field} 를 내는 추출기가 없다`);
    if (chapter?.rule != null && !rules.includes(chapter.rule)) fail(`${where}: 판정 규칙 ${chapter.rule} 이 등록되지 않았다`);
    if (chapter?.weight != null && !(chapter.weight > 0)) fail(`${where}: weight 는 0보다 커야 한다`);
  }
  if (product.followUps != null && !(Number.isInteger(product.followUps) && product.followUps >= 0)) fail("followUps 는 0 이상 정수여야 한다");
  // 고민을 직접 받는 상품은 그 고민에 바로 답하는 장 하나를 지목한다(질문 정합 계약의 owner).
  if (conceptInputs(product).includes("question")) {
    if (!product.chapters.some((chapter) => chapter?.id === product.questionOwner)) fail("question 입력을 받는데 questionOwner 장이 없다");
  } else if (product.questionOwner != null) fail("question 입력이 없는데 questionOwner 가 있다");
  if (!product.seo || typeof product.seo.titleKey !== "string" || typeof product.seo.descriptionKey !== "string") fail("seo.titleKey·descriptionKey 가 없다");
  return errors;
}

export function buildConceptRegistry(products, options) {
  const byId = new Map();
  const errors = [];
  for (const product of products) {
    errors.push(...validateConceptProduct(product, options));
    if (byId.has(product?.id)) errors.push(`${product.id}: 상품 id 가 겹친다`);
    byId.set(product?.id, product);
  }
  if (errors.length) throw new Error(`concept-consult 상품 정의 오류\n${errors.join("\n")}`);
  return byId;
}

export function listConceptProducts() {
  return CONCEPT_PRODUCT_LIST;
}

export function getConceptProduct(id) {
  return CONCEPT_PRODUCT_LIST.find((product) => product.id === id) || null;
}

// 이 상품을 지금 새로 파는가. 플래그 값 규칙은 결제 판정과 같은 함수(saleFlagAllows)를 쓴다. 값이 없으면 닫힘(기본 OFF).
export function isConceptSaleOpen(env, id) {
  return saleFlagAllows(env?.[CONCEPT_CONSULT_FLAG], conceptFeatureKey(id));
}
