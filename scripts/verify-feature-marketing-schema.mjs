#!/usr/bin/env node
/**
 * 상세 팝업 마케팅 카피 스키마 가드 (feature-marketing-cro-v20260731)
 *
 * 왜 필요한가: 이 영역은 오랫동안 가드가 하나도 없었다. 그 사이 결과 미리보기가 blur 로
 * 가려진 채 굳었고, 흐린 본문에 aria-hidden 이 붙어 스크린리더에서도 사라져 있었다.
 * 되돌아가기 쉬운 실수 세 가지를 여기서 막는다.
 *
 *   1) 블러 회귀        — 샘플 리포트를 다시 흐리게 가리는 CSS 가 들어오면 실패
 *   2) 과장             — reportScale 은 사람이 실측해 적은 양의 정수만 허용하고,
 *                         카테고리 템플릿에는 아예 두지 못하게 한다(공용 숫자 = 과장)
 *   3) 빈 카드          — 샘플/FAQ/비교표에 공백 항목이 섞이면 제목만 남은 카드가 생긴다
 *
 * 추가로, 30,000원 이상 유료 상품은 전부 자기 샘플 리포트를 갖도록 강제한다
 * (없으면 카테고리 일반 샘플로 떨어져 "무엇을 사는지" 가 다시 흐려진다).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { extractObjectLiteral } from "./lib/feature-marketing-extract.mjs";
import { loadTsModule } from "./lib/load-ts-module.mjs";
import { verifyNeoEducationPresentation } from './lib/neo-education-presentation-contract.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHELL = resolve(ROOT, "index.html");
const HIGH_PRICE_KRW = 30000;

const errors = [];
const fail = (msg) => errors.push(msg);

const html = readFileSync(SHELL, "utf8");

/* ── 1. 블러/aria-hidden 회귀 가드 ─────────────────────────────────── */

// 샘플 리포트 계열 셀렉터에 filter:blur 가 다시 들어왔는지 본다.
// (결과 페이지 페이월인 .cd-section-gate / .phy-premium-blur 는 검사 대상이 아니다 —
//  그쪽 블러는 실제 유료 콘텐츠를 가리는 정상 장치다.)
for (const line of html.split("\n")) {
  const trimmed = line.trim();
  if (!/^\.tile-pvw-(sample|rpreview)/.test(trimmed)) continue;
  if (/filter\s*:\s*[^;}]*blur\(/.test(trimmed)) {
    fail(`샘플 리포트에 blur 가 다시 걸렸습니다 → ${trimmed.slice(0, 90)}`);
  }
}

// 🔴 가짜 결과 예시는 금지다 — 실제 출력이 아닌 문장을 "실제 리포트 예시"로 보여주면
// 팝업 설명이 기능과 달라진다. 예전에는 이 가드가 오히려 샘플을 "요구"했다.
if (/id="tilePvwSampleDoc"/.test(html)) {
  fail("#tilePvwSampleDoc 이 되살아났습니다 — 지어낸 결과 예시 블록은 다시 넣지 않습니다.");
}

// 🔴 같은 금지가 App Router 허브 모달에도 걸린다. 셸에서 지운 지어낸 결과 예시가 /app 사본에
// 그대로 남아 있었고(2026-09-02 에 sampleReport 8 + resultPreview 9 = 17블록 제거), 그동안
// 이 가드는 셸만 읽어 초록불이었다. 파일을 못 읽으면 통과가 아니라 실패다(fail-closed).
const HUB_MODAL = resolve(ROOT, "app/components/FeatureMarketingDetailModal.tsx");
let hubSource = "";
try {
  hubSource = readFileSync(HUB_MODAL, "utf8");
} catch (err) {
  fail(`app/components/FeatureMarketingDetailModal.tsx 를 읽지 못했습니다(${err.code || err.message}) — 파일을 옮겼다면 이 가드의 경로도 함께 고치세요.`);
}
for (const banned of ["sampleReport", "resultPreview"]) {
  if (hubSource.includes(banned)) {
    fail(`FeatureMarketingDetailModal.tsx 에 ${banned} 가 다시 들어왔습니다 — 지어낸 결과 예시는 셸과 허브 양쪽에서 금지입니다.`);
  }
}

// 순서 계약(feature-marketing-premium-v20260911): 구매 결정 흐름 순서다.
// 누구에게 → 무엇을 받나 → 결과 화면 구성 → 어떻게 분석 → 신뢰 → 가격·혜택 → 안심 → FAQ
const ORDER = [
  "tilePvwAudSec", "tilePvwQuestSec", "tilePvwReceiveSec", "tilePvwScaleSec",
  "tilePvwOutlineSec", "tilePvwStepsSec", "tilePvwReqSec", "tilePvwTrustSec",
  "tilePvwPriceSec", "tilePvwPaywall", "tilePvwPremiumBlock", "tilePvwCmpSec",
  "tilePvwAssure", "tilePvwFaqSec",
];
if (!html.includes("feature-marketing-premium-v20260911")) {
  fail("상세창 계약 주석 feature-marketing-premium-v20260911 이 사라졌습니다 — 템플릿을 바꿨다면 계약 버전과 이 가드를 함께 올리세요.");
}
let cursor = -1;
for (const id of ORDER) {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) { fail(`#${id} 노드가 없습니다 — 팝업 섹션 순서 계약이 깨졌습니다.`); continue; }
  if (at < cursor) fail(`#${id} 가 순서를 벗어났습니다 (대상 → 받는 것 → 구성 → 분석 → 신뢰 → 가격 → 안심 → FAQ).`);
  cursor = at;
}

// 🔴 세로 한 글자 줄바꿈의 근본 원인 재발 방지. .tile-pvw-step 은 2열 grid(마커 28px | 본문)라
// b·span 이 li 에 바로 붙으면 grid item 이 3개가 되어 설명 span 이 28px 칸으로 떨어진다.
// 렌더러가 둘을 .tile-pvw-step-body 한 겹으로 감싸야 한다.
if (!/className\s*=\s*'tile-pvw-step-body'/.test(html)) {
  fail("_fillPairs 가 b·span 을 .tile-pvw-step-body 로 감싸지 않습니다 — 모바일에서 설명이 28px 칸에 세로로 한 글자씩 끊깁니다.");
}

/* ── 2. 카피 데이터 추출 ───────────────────────────────────────────── */

// 파서는 scripts/lib/feature-marketing-extract.mjs 가 정본이다
// (사전 가드·sync:marketing-copy 와 공유 — 사본이 갈리면 한 곳만 조용히 빗나간다).

let COPY;
let TEMPLATES;
try {
  COPY = extractObjectLiteral(html, "FEATURE_MARKETING_COPY");
  TEMPLATES = extractObjectLiteral(html, "FEATURE_MARKETING_TEMPLATES");
} catch (err) {
  console.error(`[verify:feature-marketing-schema] ${err.message}`);
  process.exit(1);
}

/* ── 3. 스키마 검사 ────────────────────────────────────────────────── */

const SCALE_KEYS = ["chapters", "sections", "dataPoints", "minWords", "readMinutes"];
const PREMIUM_BANNED_TERMS = ["기능", "계산값", "컬럼", "데이터", "규칙 기반 시각화", "시스템", "프롬프트", "내부 로직"];

function checkEntry(label, entry) {
  if (!entry || typeof entry !== "object") return;

  if (entry.reportScale !== undefined) {
    const scale = entry.reportScale;
    if (!scale || typeof scale !== "object" || Array.isArray(scale)) {
      fail(`${label}: reportScale 이 객체가 아닙니다.`);
    } else {
      const keys = Object.keys(scale);
      if (!keys.length) fail(`${label}: reportScale 이 비었습니다 — 값이 없으면 필드를 지우세요.`);
      for (const key of keys) {
        if (!SCALE_KEYS.includes(key)) {
          fail(`${label}: reportScale.${key} 는 허용되지 않는 키입니다 (${SCALE_KEYS.join(", ")}).`);
          continue;
        }
        const value = scale[key];
        if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
          fail(`${label}: reportScale.${key}=${JSON.stringify(value)} — 실측한 양의 정수만 허용합니다.`);
        }
      }
    }
  }

  // 🔴 지어낸 결과물 필드는 존재 자체가 실패다(2026-08-14). 실제 기능 출력이 아닌 문장을
  // 결과 예시로 내보내면 유료 결제 앞에서 사실과 다른 설명이 된다.
  for (const banned of ["sampleReport", "resultPreview"]) {
    if (entry[banned] !== undefined) {
      fail(`${label}: ${banned} 는 금지된 필드입니다 — 지어낸 결과 예시를 다시 넣지 마세요.`);
    }
  }

  if (entry.faq !== undefined) {
    if (!Array.isArray(entry.faq)) fail(`${label}: faq 가 배열이 아닙니다.`);
    else entry.faq.forEach((item, i) => {
      if (!String(item?.q || "").trim()) fail(`${label}: faq[${i}].q 가 비었습니다.`);
      if (!String(item?.a || "").trim()) fail(`${label}: faq[${i}].a 가 비었습니다.`);
    });
  }

  if (entry.valueCompare !== undefined) {
    const rows = entry.valueCompare?.rows;
    // `{rows:[]}` 는 "이 상품에는 비교표를 두지 않는다"는 명시적 숨김이다. 필드를 지우면
    // _pickPreviewField 가 레거시 D·카테고리 템플릿의 비교표로 떨어진다(!=null 조회).
    if (!Array.isArray(rows)) fail(`${label}: valueCompare.rows 가 배열이 아닙니다.`);
    else rows.forEach((row, i) => {
      if (!String(row?.axis || "").trim()) fail(`${label}: valueCompare.rows[${i}].axis 가 비었습니다.`);
      if (!String(row?.premium || "").trim()) fail(`${label}: valueCompare.rows[${i}].premium 이 비었습니다.`);
    });
  }

  if (entry.analysisSteps !== undefined) {
    if (!Array.isArray(entry.analysisSteps)) fail(`${label}: analysisSteps 가 배열이 아닙니다.`);
    else entry.analysisSteps.forEach((step, i) => {
      if (!String(step?.label || "").trim()) fail(`${label}: analysisSteps[${i}].label 이 비었습니다.`);
    });
  }

  // 상세창 프리미엄 문서(v20260911): "내가 받게 되는 것"(icon·title·한 문장)과 "결과 화면 구성".
  for (const field of ["receives", "outline"]) {
    if (entry[field] === undefined) continue;
    if (!Array.isArray(entry[field]) || !entry[field].length) { fail(`${label}: ${field} 가 비었거나 배열이 아닙니다.`); continue; }
    entry[field].forEach((item, i) => {
      if (!String(item?.title || "").trim()) fail(`${label}: ${field}[${i}].title 이 비었습니다.`);
      if (!String(item?.detail || "").trim()) fail(`${label}: ${field}[${i}].detail 이 비었습니다.`);
    });
  }
  // 결과 화면 구성 이미지는 이미 있는 자산만 쓴다 — 없는 경로면 빈 액자가 뜬다.
  if (entry.outlineImage !== undefined) {
    const src = String(entry.outlineImage || "");
    if (!src.startsWith("/") || !existsSync(resolve(ROOT, "public", `.${src}`))) {
      fail(`${label}: outlineImage ${JSON.stringify(src)} 파일이 public/ 에 없습니다.`);
    }
  }
  // 새 형식으로 옮긴 상품(receives 보유)은 개발 문서 말투를 쓰지 않는다. 옛 형식 98개는 후속 배치에서 옮긴다.
  if (entry.receives !== undefined) {
    const text = JSON.stringify(entry);
    for (const word of PREMIUM_BANNED_TERMS) {
      if (text.includes(word)) fail(`${label}: 상세창 카피에 금지어 "${word}" 가 있습니다 — 사용자가 받는 것으로 풀어 쓰세요.`);
    }
  }
}

for (const [key, entry] of Object.entries(COPY)) checkEntry(`COPY['${key}']`, entry);

for (const [key, entry] of Object.entries(TEMPLATES)) {
  checkEntry(`TEMPLATES['${key}']`, entry);
  if (entry?.reportScale !== undefined) {
    fail(`TEMPLATES['${key}']: 카테고리 템플릿에는 reportScale 을 둘 수 없습니다 — 공용 숫자는 그 상품의 실제 분량이 아닙니다.`);
  }
}

/* ── 3-b. 카테고리 템플릿이 상품 주장을 흘리지 못하게 한다 ─────────────
 *
 * 팝업이 "실제 기능과 다른 설명"을 하던 경로는 하나였다: 자기 마케팅 카피가 없는 타일이
 * 카테고리 템플릿을 통째로 상속받아, 혈액형 테스트가 '명식 계산' 단계를, 화투점이
 * '태어난 시간을 모르면 못 보나요?' FAQ 를, 무료 타일 전부가 '왜 유료인가요' 비교표를
 * 달고 있었다. 셸의 _TEMPLATE_CLAIM_FIELDS 가 그 상속을 끊는데, 나중에 템플릿에 새 필드가
 * 생기면 그 필드만 조용히 다시 새어 나간다. 그래서 목록을 손으로 믿지 않고,
 * 템플릿의 실제 키를 전수 발견해 미분류를 실패시킨다(원칙 10).
 */
const TEMPLATE_TONE_FIELDS = new Set(["badge"]);

function extractStringArray(name) {
  const match = html.match(new RegExp(`var\\s+${name}\\s*=\\s*(\\[[^\\]]*\\])`));
  if (!match) return null;
  return new Function(`return ${match[1]};`)();
}

const claimFields = extractStringArray("_TEMPLATE_CLAIM_FIELDS");
if (!Array.isArray(claimFields) || !claimFields.length) {
  fail("_TEMPLATE_CLAIM_FIELDS 를 셸에서 찾지 못했습니다 — 카테고리 템플릿 상속 차단이 사라졌습니다.");
} else {
  const claimSet = new Set(claimFields);
  for (const [key, entry] of Object.entries(TEMPLATES)) {
    for (const field of Object.keys(entry || {})) {
      if (claimSet.has(field) || TEMPLATE_TONE_FIELDS.has(field)) continue;
      fail(
        `TEMPLATES['${key}'].${field} 가 미분류입니다 — 카테고리 값이 자기 카피 없는 타일로 새어 나갑니다. ` +
        `상품별 사실 주장이면 index.html 의 _TEMPLATE_CLAIM_FIELDS 에, 분류/톤이면 이 가드의 TEMPLATE_TONE_FIELDS 에 등록하세요.`,
      );
    }
  }
}

if (!/_templateForTile\(/.test(html)) {
  fail("_templateForTile 이 사라졌습니다 — 카피 없는 타일이 카테고리 템플릿을 통째로 상속합니다.");
}
if (!/if\(merged\.ct!=='paid'\)merged\.valueCompare=null;/.test(html)) {
  fail("무료 타깃의 '왜 유료인가요' 비교표 차단이 사라졌습니다 — 무료 기능이 다시 유료로 설명됩니다.");
}
if (!/d\.ct==='paid'\?_pvwTr\('preview\.ctaNoteDefault'/.test(html)) {
  fail("CTA 보조 문구가 다시 무조건 '결제 후 …' 로 붙습니다 — 무료 타깃에서는 기본 문구를 쓰지 않습니다.");
}

/* ── 4. 고가 상품은 자기 샘플을 갖는다 ─────────────────────────────── */

function resolveCopy(key, depth = 0) {
  if (!key || depth > 6) return null;
  const entry = COPY[key];
  if (!entry) return null;
  if (entry.inherit) return { ...(resolveCopy(entry.inherit, depth + 1) || {}), ...entry };
  return entry;
}

const byFeatureId = new Map();
for (const key of Object.keys(COPY)) {
  const resolved = resolveCopy(key);
  if (resolved?.featureId && !byFeatureId.has(resolved.featureId)) byFeatureId.set(resolved.featureId, resolved);
}

const { FEATURE_KEY_PRICE_TABLE } = await import("../worker/lib/paid-feature-registry.js");
// Yeongnyangi has its own product selector and checkout, not the legacy tile popup.
// Verify that actual presentation against the same server prices instead of introducing
// a second marketing copy tree (and a generic pass-based popup) for these one-time products.
const {products:catProducts,chatQuestionProducts}=loadTsModule('worker/yeongnyangi/payments/catalog.ts');
const {depthDescriptions}=loadTsModule('worker/yeongnyangi/fortune/reading-policy.ts');
const catSelector=readFileSync(resolve(ROOT,'app/yeongnyangi/_components/Consultation.tsx'),'utf8');
const catCheckout=readFileSync(resolve(ROOT,'app/checkout/CheckoutClient.tsx'),'utf8');
// The selected consultation kind can change its manifest; compare the actual
// chapter count rather than the catalog's default composition.
for(const expected of ['payments/catalog','depthDescriptions[item.fishId]','item.priceKRW','consultationManifest(item,kind,topicId).length']) {
  if(!catSelector.includes(expected))fail(`영냥이 상품 안내 연결 누락: ${expected}`);
}
if(!catCheckout.includes('yeongnyangi'))fail('영냥이 전용 결제 안내가 없습니다.');
const dedicatedCopy=new Map();
for(const product of catProducts){
  const price=FEATURE_KEY_PRICE_TABLE[product.cdFeatureKey]?.amountKRW;
  if(!product.name || !product.fishName || !depthDescriptions[product.fishId] || !product.systems.length ||
    !Number.isInteger(product.chapterCount) || product.chapterCount<1 || product.priceKRW!==price){
    fail(`${product.cdFeatureKey}: 전용 상품 안내의 이름·분석 깊이·챕터 수·가격을 확인하세요.`);
  }else dedicatedCopy.set(product.cdFeatureKey,product);
}
// Question consultations publish their scope and price through a dedicated catalog API.
// Check that existing contract too; these SKUs do not use the legacy tile popup.
const {questionScopes,FOLLOWUP_LIMITS}=loadTsModule('worker/yeongnyangi/fortune/ask/question-policy.ts');
const chatCatalogRoute=readFileSync(resolve(ROOT,'worker/routes/fortune-chat-consultations.js'),'utf8');
for(const expected of ['chatQuestionProducts().map','scope:questionScopes[product.fishId]','followups:FOLLOWUP_LIMITS[product.fishId]']) {
  if(!chatCatalogRoute.includes(expected))fail(`연이·네오 질문 상품 안내 연결 누락: ${expected}`);
}
for(const product of chatQuestionProducts()){
  const price=FEATURE_KEY_PRICE_TABLE[product.cdFeatureKey]?.amountKRW;
  const followups=FOLLOWUP_LIMITS[product.fishId];
  if(!product.name || !product.fishName || !questionScopes[product.fishId] || !product.systems.length ||
    !Number.isInteger(followups) || followups<0 || product.priceKRW!==price){
    fail(`${product.cdFeatureKey}: 전용 질문 상품 안내의 이름·상담 범위·추가 질문·가격을 확인하세요.`);
  }else dedicatedCopy.set(product.cdFeatureKey,product);
}
// 네오 이메일 상담은 공용 타일 팝업이 아닌 전용 신청 화면에서 구성과 가격을 안내한다.
// 실제 화면과 홈 진입점이 동일한 서버 가격 정본을 쓰는지 확인한다.
const { NEO_EMAIL_FEATURE, neoUnitPrice, neoZiweiAddonPrice } = await import('../lib/neo-consultation/contract.js');
const { renderNeoEmailHomeEntry } = await import('../lib/brand/neo-email-home-entry.mjs');
const neoClient = readFileSync(resolve(ROOT, 'app/neo-consultation/NeoConsultationClient.tsx'), 'utf8');
const neoHomeEntry = renderNeoEmailHomeEntry();
const neoRegistry = FEATURE_KEY_PRICE_TABLE[NEO_EMAIL_FEATURE];
if (!neoRegistry || neoUnitPrice() !== neoRegistry.amountKRW || neoZiweiAddonPrice() !== neoRegistry.ziweiAddonKRW ||
    !neoClient.includes('priceLabel(neoUnitPrice())') || !neoClient.includes('priceLabel(neoUnitPrice() + neoZiweiAddonPrice())') ||
    !neoClient.includes(': neoMoney(amount)') ||
    !neoClient.includes('이메일로 전합니다') || !neoClient.includes('작성·검수') ||
    !neoHomeEntry.includes('href="/neo-consultation/"') || !neoHomeEntry.includes('이메일 상담')) {
  fail(NEO_EMAIL_FEATURE + ': 전용 상담의 이메일 전달·검수·가격 안내를 확인하세요.');
} else {
  dedicatedCopy.set(NEO_EMAIL_FEATURE, { source: 'neo-email-dedicated-page' });
}
// 흑월의 경고도 공용 타일 팝업이 아닌 전용 페이지에서 구성과 가격을 안내한다.
// 화면 가격이 서버 가격 API에서 오는지, 리포트 구성 안내가 남아 있는지 확인한다.
const HEUKWOL_FEATURE = 'heukwol-warning-consultation';
const heukwolPage = readFileSync(resolve(ROOT, 'app/heukwol/page.tsx'), 'utf8');
const heukwolClient = readFileSync(resolve(ROOT, 'app/heukwol/HeukwolClient.tsx'), 'utf8');
const heukwolRoute = readFileSync(resolve(ROOT, 'worker/routes/heukwol.js'), 'utf8');
if (!FEATURE_KEY_PRICE_TABLE[HEUKWOL_FEATURE] || !heukwolPage.includes('월별 주의 흐름') || !heukwolPage.includes('리포트와 PDF') ||
    !heukwolClient.includes('pricing?.displayPrice') || !heukwolClient.includes('약 5만 자') ||
    !heukwolRoute.includes("path==='/api/heukwol/pricing'") || !heukwolRoute.includes('getBillingFeaturePricing({featureKey:HEUKWOL_FEATURE_KEY})')) {
  fail(HEUKWOL_FEATURE + ': 전용 페이지의 구성·서버 가격 안내를 확인하세요.');
} else {
  dedicatedCopy.set(HEUKWOL_FEATURE, { source: 'heukwol-dedicated-page' });
}
// 네오 교육도 전용 안내·입력 화면을 쓴다. 실제 화면을 검증한 경우에만
// 전용 카피로 인정하며, 셸 팝업에 사용하지 않는 카피를 중복 등록하지 않는다.
const { NEO_EDUCATION_PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase } = await import('../lib/neo-education/product.mjs');
const neoEducationErrors = verifyNeoEducationPresentation({
  page: readFileSync(resolve(ROOT, 'app/neo-education/page.tsx'), 'utf8'),
  client: readFileSync(resolve(ROOT, 'app/neo-education/NeoEducationClient.tsx'), 'utf8'),
  homeHtml: html,
  product: NEO_EDUCATION_PRODUCT,
  settings: NEO_EDUCATION_SETTINGS,
  registry: FEATURE_KEY_PRICE_TABLE[NEO_EDUCATION_PRODUCT.key],
  canPurchase: canStartNeoEducationPurchase(),
});
if (neoEducationErrors.length) {
  neoEducationErrors.forEach(message => fail(`${NEO_EDUCATION_PRODUCT.key}: ${message}`));
} else {
  dedicatedCopy.set(NEO_EDUCATION_PRODUCT.key, { source: 'neo-education-dedicated-page' });
}
const highPrice = Object.entries(FEATURE_KEY_PRICE_TABLE)
  .map(([key, value]) => [key, Number(value?.amountKRW) || Number(value?.cost) * 100])
  .filter(([, won]) => won >= HIGH_PRICE_KRW)
  .map(([key]) => key)
  .sort();

for (const featureKey of highPrice) {
  const entry = byFeatureId.get(featureKey) || dedicatedCopy.get(featureKey);
  if (!entry) {
    fail(`${featureKey}: ${HIGH_PRICE_KRW.toLocaleString("ko-KR")}원 이상인데 마케팅 카피가 없습니다 (카테고리 폴백으로 떨어집니다).`);
    continue;
  }
  // 고가 상품에 자기 카피가 있는지까지만 본다. 샘플 결과물 의무는 폐기했다(가짜 강제였다).
}

/* ── 결과 ──────────────────────────────────────────────────────────── */

if (errors.length) {
  console.error("[verify:feature-marketing-schema] 실패");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

const scaleCount = Object.values(COPY).filter((e) => e?.reportScale).length;
console.log(
  `[verify:feature-marketing-schema] OK — 카피 ${Object.keys(COPY).length}개 / 템플릿 ${Object.keys(TEMPLATES).length}개 / ` +
  `실측 reportScale ${scaleCount}개 / 고가 상품 ${highPrice.length}종 카피 보유 / 가짜 결과 예시 0`
);
