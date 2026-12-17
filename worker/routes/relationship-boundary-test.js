import { appendLifeEditorial } from "../lib/consultation-life-editorial.js";
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { buildSajuRelationshipEvidence } from '../lib/saju-relationship-evidence.js';
import { createHash } from "node:crypto";
import { appendAnswerVoice } from "../lib/consultation-answer-contract.js";
import { sajuPairLines, startSajuPairReading } from "../lib/saju-pair-traits.js";
import { getAmbientAiLocale } from "../lib/ai-locale-context.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getOptionalUserFromRequest } from "../lib/auth.js";
import { nativeTossContext } from '../toss/native-context.js';
import { TossError } from '../toss/policy.js';
import { isTransientMongoError } from "../lib/db.js";

import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { verifyPerUsePayment } from "../lib/nakshatra-paid-access.js";

import { calculateLoveSecretAiSaju, normalizeLoveSecretAiInput } from "../lib/love-secret-ai-calculation.js";

import { completeServiceExecution, failServiceExecution, startServiceExecution } from "../lib/service-execution-task.js";
import { runRelationshipDelivery, findRelationshipResult, relationshipPending, relationshipPublicResult, relationshipRevoked } from "../lib/relationship-delivery-store.js";
import { relationshipDeliveryComplete } from "../lib/relationship-report-delivery.js";
import { STUCK_LIVE_LEASE_MS, logStuckSettled, logStuckUnsettled } from "../lib/paid-delivery-stuck.js";
import { connectDb } from "../lib/db.js";
import { RelationshipBoundaryTest } from "../lib/models.js";


const FEATURE_KEY = "relationship-boundary-test";
const SERVICE_KEY = "relationship-boundary-test";
const ORDER_NAME = "그 사람의 바람끼 테스트";
const CURRENT_PRICING = getBillingFeaturePricing({featureKey: FEATURE_KEY}).pricing;
const COST = Number(CURRENT_PRICING?.coinPrice);
const AMOUNT_KRW = Number(CURRENT_PRICING?.amountKRW);

const clean = (value, max = 0) => {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return max ? text.slice(0, max) : text;
};
const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");


function normalize(body = {}) {
  const target = body.targetInfo && typeof body.targetInfo === "object" ? body.targetInfo : {};
  const normalized = normalizeLoveSecretAiInput({
    myInfo: target,
    partnerInfo: body.selfInfo,
    relationshipStatus: "상대방 마음이 궁금한 상태",
    topic: "전체 연애 흐름",
    userQuestion: "관계 경계와 외부 자극에 흔들릴 수 있는 경향",
  });
  if (!normalized.ok) return normalized;
  if (target.calendarType === "lunar" && typeof target.isLeapMonth !== "boolean") {
    return { ok: false, message: "음력 입력은 윤달 여부를 함께 확인해 주세요." };
  }
  if (body.selfInfo !== undefined) {
    const own = normalizeLoveSecretAiInput({ myInfo: body.selfInfo, relationshipStatus: "상대방 마음이 궁금한 상태", topic: "전체 연애 흐름" });
    if (!own.ok || (body.selfInfo.calendarType === "lunar" && typeof body.selfInfo.isLeapMonth !== "boolean")) return { ok: false, message: "본인의 생년 정보와 음력 윤달 여부를 확인해 주세요." };
  }
  return { mode: body.selfInfo ? "couple" : "target", selfInfo: body.selfInfo || null, ok: true, targetInfo: { ...normalized.input.myInfo, isLeapMonth: target.calendarType === "lunar" && Boolean(target.isLeapMonth) }, normalized, inputHash: hash(body.selfInfo ? { version: 2, mode: "couple", target: { ...normalized.input.myInfo, isLeapMonth: target.isLeapMonth === true }, self: { ...normalized.input.partnerInfo, isLeapMonth: body.selfInfo.isLeapMonth === true } } : normalized.input.myInfo) };
}

function pricing() {
  const resolved = getBillingFeaturePricing({ featureKey: FEATURE_KEY });
  const current = resolved?.pricing || {};
  if (!resolved?.ok || Number(current.coinPrice || current.cost) !== COST || Number(current.amountKRW) !== AMOUNT_KRW) throw new Error("PRICE_NOT_FOUND");
  return { coinPrice: COST, amountKRW: AMOUNT_KRW, membershipCreditCost: calculateMembershipCreditCost(COST) };
}

// The original input normalizer and registry price remain authoritative for
// the native intent. This does not create or approve a Toss sale SKU.
export function nativeRelationshipContract(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.idempotencyKey !== 'string') throw new TossError('INVALID_INPUT', 422);
  const personKeys=new Set(['gender','birthDate','birthTime','birthTimeUnknown','calendarType','isLeapMonth']);
  const person=value=>value && typeof value==='object' && !Array.isArray(value) && Object.keys(value).every(key=>personKeys.has(key));
  if (!Object.keys(body).every(key=>['idempotencyKey','targetInfo','selfInfo'].includes(key)) || !person(body.targetInfo) || (body.selfInfo !== undefined && !person(body.selfInfo))) throw new TossError('INVALID_INPUT',422);
  const requestId=clean(body.idempotencyKey,180),input=normalize(body);
  if (requestId !== body.idempotencyKey || !/^[a-zA-Z0-9_:-]{12,180}$/.test(requestId) || !input.ok) throw new TossError('INVALID_INPUT', 422);
  try { calculateLoveSecretAiSaju(input.normalized, { mode: 'validate' }); } catch { throw new TossError('CALCULATION_FAILED', 422); }
  return {requestId,resultId:`rbt_${hash({requestId}).slice(0,48)}`,featureKey:FEATURE_KEY,inputHash:input.inputHash,pricing:{amountKRW:pricing().amountKRW}};
}

export async function nativeRelationshipStoredState(env,userId,value,by='id') {
  if (typeof userId !== 'string' || !userId || typeof value !== 'string' || !/^[a-zA-Z0-9_:-]{8,180}$/.test(value) || !['id','request'].includes(by)) throw new TossError('RESULT_NOT_FOUND',404);
  return findRelationshipResult(env,{userId,...(by==='request'?{idempotencyKey:value}:{id:value})});
}

function paymentPayload(requestId) {
  const current = pricing();
  return {
    featureKey: FEATURE_KEY, serviceKey: SERVICE_KEY, productId: FEATURE_KEY, productType: FEATURE_KEY,
    reason: ORDER_NAME, title: ORDER_NAME, orderName: ORDER_NAME, cost: current.coinPrice, coinPrice: current.coinPrice,
    amountKRW: current.amountKRW, amountKrw: current.amountKRW, paymentAmount: current.amountKRW,
    membershipCreditCost: current.membershipCreditCost, requestId, idempotencyKey: requestId,
    allowedPaymentModes: ["MEMBERSHIP_PASS", "MOONLIGHT_STONE", "DIRECT_KRW"], commonPaidGate: true,
  };
}

function storyDirectionFor(score) {
  if (score <= 30) return { key: "steady", scene: "비가 그친 뒤, 한 사람에게 돌아오는 발걸음", tension: "외부의 호의보다 관계 안의 약속이 먼저 떠오르는 흐름", action: "평소의 신뢰를 말과 행동으로 계속 확인하기" };
  if (score <= 55) return { key: "balanced", scene: "창가에 앉아 들어온 메시지를 잠시 내려놓는 장면", tension: "새로운 설렘은 알아채지만 선을 선택할 여지가 큰 흐름", action: "가벼운 교류의 기준을 서로 미리 말해 두기" };
  if (score <= 75) return { key: "responsive", scene: "도시의 불빛과 익숙한 집 사이에서 잠시 멈춘 장면", tension: "권태나 인정 욕구가 쌓이면 분위기에 마음이 빨리 반응할 수 있는 흐름", action: "지치거나 공허한 순간의 연락·모임 경계를 구체적으로 합의하기" };
  return { key: "porous", scene: "여러 갈래 불빛이 교차하는 밤거리의 선택 장면", tension: "시선과 기회가 많은 자리에서 관계 밖 자극이 크게 느껴질 수 있는 흐름", action: "오해가 생기기 전, 관계의 우선순위와 거절 기준을 분명히 확인하기" };
}

function scoreBoundary(saju = {}) {
  const chart = saju.myChart || {};
  const stars = chart.shinsal || chart.specialStars || {};
  const hit = (name) => Number(stars?.[name]?.score || stars?.[name]?.intensity || stars?.[name] || 0);
  const factors = [];
  let score = 28;
  const peach = hit("도화") + hit("taohua") + hit("peachBlossom");
  const red = hit("홍염") + hit("hongyeom");
  if (peach > 0) { score += 20; factors.push("도화 기운이 사람의 시선을 끄는 상황에서 두드러집니다."); }
  if (red > 0) { score += 12; factors.push("홍염 기운이 감정 표현과 분위기 반응을 빠르게 만들 수 있습니다."); }
  const interactions = chart.natalInteractions || {};
  const tension = ["branchClashes", "branchHarms", "branchPunishments"].reduce((sum, key) => sum + (Array.isArray(interactions[key]) ? interactions[key].length : 0), 0);
  if (tension) { score += Math.min(18, tension * 5); factors.push("합충형해의 긴장이 쌓일 때 관계 밖 자극에 시선이 옮겨갈 수 있습니다."); }
  const dominant = clean(chart.reference?.dominantTenGod || chart.dominantTenGod);
  if (/식신|상관|편재|정재/.test(dominant)) { score += 10; factors.push(`${dominant}의 표현·교류 성향은 경계를 분명히 할 때 강점으로 작동합니다.`); }
  if (!factors.length) factors.push("한쪽 기운이 과하게 몰리지 않아, 관계의 약속을 생활 리듬으로 지킬 여지가 있습니다.");
  score = Math.max(0, Math.min(100, score));
  const grade = score >= 65 ? "high" : score >= 43 ? "medium" : "low";
  return { score, grade, scoreFactors: factors.slice(0, 4), storyDirection: storyDirectionFor(score) };
}

function fallback(result) {
  const label = result.grade === "high" ? "경계가 흐려지기 쉬운 구간" : result.grade === "medium" ? "거리 조절이 필요한 구간" : "관계를 안정시키는 구간";
  return {
    character: { title: "약속을 고르는 밤의 주인공", caption: `${result.storyDirection.tension}입니다. 실제 행동이나 외도를 판정하는 이름표는 아닙니다.` },
    summary: `${label}입니다. 이 점수는 실제 행동이나 외도를 판정하지 않고, 관계 밖 자극에 반응하는 경향만 읽습니다.`,
    sections: [
      { title: "프롤로그: 첫 장면", body: `이 명식은 ${result.scoreFactors[0]} 관심을 받는 힘 자체는 잘못이 아닙니다. 다만 어떤 자리에서 선을 어떻게 말로 확인하느냐가 관계의 온도를 가릅니다. 익숙한 관계가 편안해질수록, 사소한 호의도 서로 다른 뜻으로 읽힐 수 있습니다. 이 리포트는 그 장면에서 무엇을 먼저 확인하면 좋은지 살펴봅니다.` },
      { title: "시선이 머무는 이유", body: "관계 밖 자극은 늘 특별한 사건으로 시작하지 않습니다. 피곤한 날의 짧은 공감, 알아봐 주는 말 한마디, 답답한 마음을 대신 설명해 주는 사람이 계기가 되기도 합니다. 이 사람에게 중요한 것은 유혹을 두려워하는 일이 아니라, 마음이 비는 순간을 빨리 알아차리는 일입니다. 평소에 감정을 나눌 통로가 있으면 작은 자극이 과하게 커지는 일을 줄일 수 있습니다." },
      { title: "흔들리는 조건", body: "권태·스트레스·연락 공백이 길어질수록 외부의 가벼운 반응이 크게 느껴질 수 있습니다. 특히 서운함을 바로 말하지 못하고 쌓아 두는 습관이 있다면, 다른 자리의 친절이 더 선명하게 다가올 수 있습니다. 사실 확인을 서두르기보다, 최근 관계에서 비어 있던 대화가 무엇인지 돌아보는 편이 먼저입니다. 감정이 흔들린다는 사실 자체보다 그 다음 선택이 관계의 방향을 만듭니다." },
      { title: "관계를 지키는 힘", body: "이 명식에도 관계를 안정시키는 힘은 분명히 있습니다. 약속을 생활의 리듬으로 만들고, 불편한 순간을 늦지 않게 말하면 그 힘이 더 잘 드러납니다. 서로의 휴식 시간과 친구 관계를 존중하면서도, 오해가 생길 만한 상황의 기준은 미리 맞춰 두는 것이 좋습니다. 신뢰는 확인을 피하는 데서가 아니라, 확인해도 안전하다고 느끼는 대화에서 자랍니다." },
      { title: "에필로그: 현실적인 선택", body: "상대를 감시하거나 시험하지 마세요. 대신 불편했던 장면과 원하는 경계를 한 문장씩 나누고, 서로 지킬 수 있는 연락·만남의 리듬을 합의해 보세요. 모임, 이성 친구, 늦은 연락처럼 민감한 주제는 정답을 강요하기보다 각자가 안전하다고 느끼는 기준을 찾는 것이 중요합니다. 관계를 지키는 가장 현실적인 선택은 의심을 키우는 것이 아니라, 필요한 말을 미루지 않는 것입니다." },
    ],
    finalMessage: "사주는 선택을 대신하지 않습니다. 관계를 지키는 힘은 의심이 아니라, 서로가 이해하는 경계를 꾸준히 확인하는 데서 생깁니다.",
  };
}

const SECTION_SPECS = Object.freeze([
  Object.freeze({ title: "프롤로그: 첫 장면", focus: "이 명식이 관계 안에서 서 있는 자리를 한 장면으로 연다. 확정 근거를 쉬운 말로 풀고, 관심을 받는 힘 자체는 잘못이 아니라는 전제를 세운다." }),
  Object.freeze({ title: "시선이 머무는 이유", focus: "관계 밖 자극이 시작되는 일상의 계기를 구체적인 장면으로 쓴다. 사건이 아니라 마음이 비는 순간을 알아차리는 법으로 전개한다." }),
  Object.freeze({ title: "흔들리는 조건", focus: "권태·스트레스·연락 공백처럼 경계가 얇아지는 조건을 계산된 근거에 걸어 설명한다. 사실 확인을 재촉하지 않는다." }),
  Object.freeze({ title: "관계를 지키는 힘", focus: "이 명식이 가진 안정시키는 힘과 그것이 잘 드러나는 생활 리듬을 쓴다. 그대로 말해 볼 수 있는 대화 문장을 따옴표로 제시한다." }),
  Object.freeze({ title: "에필로그: 현실적인 선택", focus: "오늘부터 할 수 있는 합의와 순서를 단계별로 정리한다. 감시·시험·압박이 아닌 방식만 제안한다." }),
]);

const COUPLE_SECTION_SPECS = Object.freeze([
  { title: "우리 관계의 큰 흐름", focus: "두 사람의 일간과 오행·조후 근거로 관계 총평을 쓴다. 대상자 경계 지수를 궁합 점수로 바꾸지 않는다." },
  { title: "끌림과 소통의 결", focus: "일간 상생상극 방향과 년월주 교차 근거로 끌림·표현·사회생활의 호흡을 설명하고 대화 예시를 제시한다." },
  { title: "긴장과 관계의 경계", focus: "일지와 실제 형충파해·원진·귀문 근거가 있는 경우만 생활의 마찰과 완충 조건을 해석한다. 외도를 단정하지 않는다." },
  { title: "생활을 나누고 신뢰를 쌓는 법", focus: "년주 배경 → 월주 사회생활 → 일주 가까운 관계 → 시주 미래 계획의 기승전결로 생활 리듬·신뢰·책임을 연결한다. 시각 미상은 시주를 제외한다." },
  { title: "함께할 미래와 오늘의 선택", focus: "장기 관계의 강점과 조율 과제를 정리하고 실행 행동·확인 기준·판단을 바꿀 조건을 제안한다. 결혼·이별 시기를 예언하지 않는다." },
]);
const sectionSpecs = saju => saju.relationshipEvidence ? COUPLE_SECTION_SPECS : SECTION_SPECS;
const SECTION_TITLES = Object.freeze(SECTION_SPECS.map((spec) => spec.title));

const GUARDRAILS = [
  "당신은 명리학 근거를 심리 스릴러 웹툰의 내레이션처럼 풀어 쓰는 관계 상담가입니다.",
  "제공된 계산 사실 밖의 신살·점수·사건을 만들지 말고, 외도 사실·타인의 마음·관계 결말을 단정하지 마세요.",
  "감시, 압박, 시험, 집착을 조언하지 마세요.",
  "관계 상담 리포트에 맞게 요약을 반복하지 말고, 본문을 충분히 풍부하게 작성하세요. 단순 반복으로 분량을 채우지 마세요.",
];

/** 🔴 6개 프롬프트가 모두 같은 앵커를 봐야 장면들이 한 사람의 이야기로 이어진다. */
function anchors(saju, result, targetGender, reading) {
  return [
    ...(saju.relationshipEvidence ? [`[두 사람 모드] myChart는 대상자, partnerChart는 본인입니다. relationshipEvidence의 self는 본인, partner는 대상자입니다. 대상자 성향 점수는 외도 확률이나 궁합 점수가 아닙니다. 원국 내부와 교차 작용을 구분하고 합화·관계 결말을 단정하지 마세요.`, `[본인 명식] ${JSON.stringify(saju.partnerChart)}`, `[두 사람 궁합] ${JSON.stringify(saju.compatibility)}`, `[기둥 교차 근거] ${JSON.stringify(saju.relationshipEvidence)}`] : []),
    `[확정 점수] ${result.score}/100, 등급=${result.grade}`,
    `[대상자 성별] ${targetGender === "female" ? "여성" : "남성"}`,
    `[점수대 연출] 장면=${result.storyDirection.scene}; 긴장=${result.storyDirection.tension}; 보호 행동=${result.storyDirection.action}`,
    `[확정 근거] ${result.scoreFactors.join(" ")}`,
    `[명식] 일간=${clean(saju.myChart?.dayMaster)} 일주=${clean(saju.myChart?.dayPillar)} 대운=${clean(saju.myChart?.majorLuck?.currentCycle?.pillar, 20)}`,
    `[계산 근거 정본] ${JSON.stringify(saju.myChart || {})}`,
    reading ? "계산값은 바꾸지 말고 해설하세요. 정본이 보류한 값은 본문에 꺼내지 않고 확정된 근거로만 말하세요. 근거가 없는 시기나 신살은 만들지 마세요." : "계산값은 바꾸지 말고 해설하세요. 출생시각 미상·절입 경계·용신 해석 조건은 정본이 제공한 기준과 한계에 따라 설명하세요. 근거가 없는 시기나 신살은 만들지 마세요.",
  ];
}

// 성향 묶음이 저장된 새 상담(2026-12-17 2-3b)에서만 쓰는 지시문. reading 이 없으면 위 GUARDRAILS 를 글자 그대로 쓴다.
const guardrails = reading => reading ? [
  GUARDRAILS[0],
  "제공된 계산 사실 밖의 신살·점수·사건을 만들지 마세요. 바람을 피웠다·피운다·피울 것이라는 말과 상대의 지금 속마음은 사실처럼 말하지 않습니다. 타고난 성향과 거기서 나오는 버릇은 현재형으로 분명히 말하세요.",
  reading.traitPacks.self ? "손님은 본인입니다. 본인의 성향을 먼저 알아봐 주고, 이어서 상대의 성향을 말합니다." : "손님은 이 사람을 알고 싶어 온 사람입니다. 성향을 말하는 대상은 그 사람이고, 손님의 성향은 명식이 없으니 지어내지 않습니다.",
  ...GUARDRAILS.slice(2),
] : GUARDRAILS;
const TRAIT_SERVICE = "relationship-boundary-test";
// 장마다 첫 장은 대표 성향, 뒤 장은 그 장 주제에 맞는 다른 성향 하나로 시작한다.
const TRAIT_CHAPTERS = [{ id: "0" }, { id: "1", topic: "love" }, { id: "2", topic: "mind" }, { id: "3", topic: "people" }, { id: "4", topic: "decision" }];
const traitSource = (chart, timeUnknown) => ({ timeUnknown: timeUnknown === true, pillars: Object.fromEntries(["year", "month", "day", "hour"].map(key => [key, key === "hour" && timeUnknown ? null : chart?.[`${key}Pillar`] || null])) });
function startTraitReading(env, saju, input) {
  const people = input.normalized.input;
  return startSajuPairReading(env, TRAIT_SERVICE, {
    locale: getAmbientAiLocale() || "ko",
    ...(saju.relationshipEvidence ? { self: traitSource(saju.partnerChart, people.partnerInfo?.birthTimeUnknown), chapters: TRAIT_CHAPTERS } : {}),
    partner: traitSource(saju.myChart, people.myInfo.birthTimeUnknown), partnerChapters: TRAIT_CHAPTERS,
  });
}
const traitLines = (reading, index, level) => sajuPairLines(reading, String(index), { level, ...(reading?.traitPacks.self ? {} : { me: "손님" }) });
// 두 사람 모드는 명식 원본만 9만 바이트를 넘는다. 입력 상한(50,000토큰)에 여유를 두려고 넘치는 장만 성향 줄을 줄인다.
const TRAIT_PROMPT_BYTES = 100_000;
function fitTraits(write) {
  let text = write(0);
  for (const level of [1, 2]) if (new TextEncoder().encode(text).byteLength > TRAIT_PROMPT_BYTES) text = write(level);
  return text;
}
const withVoice = (text, reading) => reading
  ? appendAnswerVoice(text, reading.answerVoice, { service: TRAIT_SERVICE, domains: ["saju"], scope: "relationship" })
  : appendLifeEditorial(text, { service: TRAIT_SERVICE });

function buildSectionPrompt(saju, result, targetGender, index, reading = null, level = 0) {
  const spec = sectionSpecs(saju)[index];
  const others = sectionSpecs(saju).map(item => item.title).filter((_, i) => i !== index);
  return [
    ...guardrails(reading),
    ...anchors(saju, result, targetGender, reading),
    `[이번에 쓸 장면] ${index + 1}장 「${spec.title}」`,
    `[이 장면의 역할] ${spec.focus}`,
    ...traitLines(reading, index, level),
    `[다른 장면이 맡은 주제 — 침범하지 마세요] ${others.join(" / ")}`,
    "이 장면의 본문만 2200~2500자로 쓰세요. 제목·번호·머리말·마크다운을 붙이지 말고 본문 문장만 출력합니다. 짧은 문단을 빈 줄로 나눠 8~12개 문단으로 구성하세요.",
  ].join("\n");
}

// 프레임(캐릭터명·요약·마지막 메시지)만 JSON 으로 받는다. 짧아서 잘림 위험이 낮다.
function prompt(saju, result, targetGender, reading = null) {
  return [
    ...guardrails(reading),
    "결과는 JSON 하나만 반환하세요.",
    ...anchors(saju, result, targetGender, reading),
    ...(reading ? [...traitLines(reading, 0, 2), "캐릭터명과 summary는 위 대표 성향에서 출발하되, 성향 문장을 그대로 옮기지 않습니다."] : []),
    "대상자 성별과 점수대 연출을 참고해, 이 사람만의 재미있는 웹툰 캐릭터명(8~18자)과 소개 한 줄을 새로 지으세요. 고정된 별명이나 유명 인물 이름을 반복하지 마세요. 캐릭터명은 비난·낙인·외도 단정 없이, 선택과 관계의 분위기를 표현해야 합니다.",
    `[본문 다섯 장면이 이미 맡은 주제] ${sectionSpecs(saju).map(item => item.title).join(" / ")}`,
    "summary는 본문 장면을 되풀이하지 말고 6~8문장으로 전체를 꿰어 씁니다. finalMessage는 4~6문장으로 씁니다.",
    JSON.stringify({ character: { title: "웹툰 캐릭터명", caption: "한 문장 소개" }, summary: "6~8문장", finalMessage: "4~6문장" }),
  ].join("\n");
}

async function handlePrepare(request, env) {
  // Toss uses its own immutable intent and must never receive the web checkout payload.
  if (nativeTossContext(request)) return notFound();
  const body = await readJson(request); const requestId = clean(body.idempotencyKey || request.headers.get("Idempotency-Key"), 180); const input = normalize(body);
  if (!input.ok || requestId.length < 12) return json({ ok: false, reason: "INVALID_INPUT", message: input.message || "대상자의 생년 정보와 성별을 확인해 주세요." }, { status: 422 });
  try { calculateLoveSecretAiSaju(input.normalized, { mode: "validate" }); } catch { return json({ ok: false, reason: "CALCULATION_FAILED", message: "사주 계산을 준비하지 못했어요. 입력값을 확인해 주세요." }, { status: 422 }); }
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return json({ ok: false, reason: "LOGIN_REQUIRED", message: "로그인 후 이용해 주세요." }, { status: 401 });
  await registerPreparedGgulDelivery(env, { service: 'relationship-boundary-test', userId: auth.userId, featureKey: FEATURE_KEY, requestId, inputHash: input.inputHash, body });
  return json({ ok: false, reason: "PAYMENT_REQUIRED", paymentPayload: paymentPayload(requestId) }, { status: 402 });
}

// ── 결제 차감 복구 ───────────────────────────────────────────────────────────
// 이용권 차감은 저장된 passRefund 증빙으로 복구하고, 관리자 통과는 제외한다.
// 형태는 human-design-report.js:230-275 와 같다(같은 verifyPerUsePayment 입력).
const executionKeyOf = (requestId) => `${FEATURE_KEY}:${requestId}`;

// paymentRef: 카드·간편결제 증빙의 PG 결제 참조. 원장에 있어야 실패 확정 때 runPaymentCancel 이 결제를 찾는다($setOnInsert, 새 원장만).
async function openRefundableExecution(env, userId, requestId, sessionId, transactionId, passRefund, paymentRef) {
  if (!transactionId && !passRefund) return;
  await startServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId), requestId: executionKeyOf(requestId),
    featureKey: FEATURE_KEY, cost: COST, sourceTransactionId: transactionId,
    ...(paymentRef ? { payment: paymentRef } : {}),
    reportId: sessionId, reportType: FEATURE_KEY, idempotencyKey: requestId,
    metadata: { featureKey: FEATURE_KEY, reportId: sessionId, ...(passRefund ? { passRefund } : {}) },
  }).catch((error) => { console.warn("[relationship-boundary-test] execution open failed", clean(error?.message || error, 200)); });
}

async function closeExecution(env, userId, requestId, sessionId, transactionId, passRefund) {
  if (!transactionId && !passRefund) return;
  await completeServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId), requestId: executionKeyOf(requestId),
    reportId: sessionId, metadata: { featureKey: FEATURE_KEY, reportId: sessionId, ...(passRefund ? { passRefund } : {}) },
  }).catch((error) => { console.warn("[relationship-boundary-test] execution close failed", clean(error?.message || error, 200)); });
}

async function refundExecution(env, userId, requestId, sessionId, reasonMessage, transactionId, passRefund) {
  if (!transactionId && !passRefund) return false;
  const result = await failServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId), requestId: executionKeyOf(requestId),
    reportId: sessionId, reasonCode: "relationship_boundary_test_generation_failed",
    reasonMessage: clean(reasonMessage, 300), failureStage: "generation", forceRefundOnClose: true,
  }).catch((error) => { console.error("[relationship-boundary-test] execution refund failed", clean(error?.message || error, 200)); return null; });
  // failServiceExecution 은 { execution: toSummary, settlement } 를 돌려준다. 이미 닫힌 실행(멱등)은 execution.status,
  // 이번 정산은 settlement.status 가 "refunded" 일 때만 환불 완료다. 보류(pending)·실패·404 는 미환불.
  return result?.execution?.status === "refunded" || result?.settlement?.status === "refunded";
}

function relationshipSeed(env, input) {
  const saju = calculateLoveSecretAiSaju(input.normalized), boundary = scoreBoundary(saju);
  if (input.mode === "couple") saju.relationshipEvidence = buildSajuRelationshipEvidence(
    { ...saju.partnerChart, birthTimeUnknown: input.normalized.input.partnerInfo?.birthTimeUnknown },
    { ...saju.myChart, birthTimeUnknown: input.normalized.input.myInfo.birthTimeUnknown });
  const reading = startTraitReading(env, saju, input), gender = input.targetInfo.gender;
  return {
    fields: { ...boundary, character: fallback(boundary).character, sajuFacts: { dayMaster: saju.myChart?.dayMaster, dayPillar: saju.myChart?.dayPillar } },
    // scoreAnchor 는 품질 게이트가 본문을 대조할 계산값이다. 프롬프트에 실리는 확정 점수와 같은 출처다.
    meta: { schemaVersion: 2, mode: input.mode, sceneIds: input.mode === "couple" ? ["overview", "communication", "boundary", "trust", "future"] : ["opening", "attention", "tension", "trust", "choice"], facts: saju, titles: sectionSpecs(saju).map(item => item.title), scoreAnchor: { score: boundary.score, grade: boundary.grade }, ...(reading ? { traitReading: reading } : {}), framePrompt: withVoice(prompt(saju, boundary, gender, reading), reading), sectionPrompts: SECTION_SPECS.map((_, i) => reading ? fitTraits(level => withVoice(buildSectionPrompt(saju, boundary, gender, i, reading, level), reading)) : withVoice(buildSectionPrompt(saju, boundary, gender, i), null)) },
  };
}

async function handleStart(request, env, recoveryAuth = null) {
  const body = await readJson(request);
  const native = nativeTossContext(request);
  const auth = native?.auth || recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  const supplied = { ...body, idempotencyKey: body.idempotencyKey || request.headers.get("Idempotency-Key") || "" };
  if (!supplied.resumeSessionId && supplied.idempotencyKey.length < 12) return json({ ok: false, reason: "INVALID_INPUT" }, { status: 422 });
  if (!native && !supplied.resumeSessionId) {
    const input = normalize(supplied);
    if (input.ok) await assertPreparedGgulInput(env, { userId: auth.userId, featureKey: FEATURE_KEY, requestId: supplied.idempotencyKey, inputHash: input.inputHash });
  }
  return runRelationshipDelivery(env, auth, supplied, {
    normalize,
    ...(native ? { native: true, assertStored: doc => native.assertStored(doc), revoked: async doc => { await native.assertStored(doc); return false; } } : {}),
    verify: (userId, requestId, input) => native ? native.access(requestId, input) : verifyPerUsePayment(env, { userId, featureKey: FEATURE_KEY, coinPrice: COST, requestId,
      requireExisting: Boolean(supplied.resumeSessionId || recoveryAuth) }),
    seed: input => relationshipSeed(env, input),
    open: (...args) => native ? undefined : openRefundableExecution(env, ...args),
    close: (...args) => native ? undefined : closeExecution(env, ...args),
    refund: (...args) => native ? false : refundExecution(env, ...args),
  });
}
async function handleResult(request, env) {
  const native = nativeTossContext(request);
  const auth = native?.auth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const sessionId = clean(params.get("sessionId"), 120);
  const doc = await findRelationshipResult(env, { userId: String(auth.userId), ...(native ? {accessType:'toss'} : {}), ...(sessionId ? { id: sessionId } : { status: { $in: ["generating", "partial", "delivery_pending"] } }) });
  if (!doc) return json({ ok: false, reason: "RESULT_NOT_FOUND" }, { status: 404 });
  if ((doc.accessType === 'toss') !== Boolean(native)) return notFound();
  if (native) {
    await native.assertStored(doc);
    if (doc.status === "completed") return json(relationshipPublicResult(doc));
    if (doc.status === "generation_failed") return json({ ok: false, reason: "GENERATION_FAILED", retryable: false, sessionId: doc.id }, { status: 503 });
    return relationshipPending(doc);
  }
  const proof = await verifyPerUsePayment(env, { userId: auth.userId, featureKey: FEATURE_KEY, coinPrice: COST, requestId: doc.idempotencyKey });
  if (proof.proven === null) return json({ ok: false, reason: "RESULT_STORAGE_UNAVAILABLE", retryable: true, resultId: doc.id }, { status: 503 });
  if (!proof.proven || await relationshipRevoked(doc)) return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  if (doc.status === "completed") return json(relationshipPublicResult(doc));
  if (doc.status === "generation_failed") return json({ ok: false, reason: "GENERATION_FAILED", retryable: false, sessionId: doc.id }, { status: 503 });
  return relationshipPending(doc);
}

export async function handleRelationshipBoundaryTestRoutes(request, env = {}) {
  // 🔴 await 없이 반환하면 핸들러 예외가 이 try/catch 를 지나쳐 최상위로 샌다
  //    (그러면 DB_DEGRADED 판정도 못 하고 비-JSON 응답이 될 수 있다).
  try { const path = getRoutePath(request, "/api/relationship-boundary-test"); if (request.method === "POST" && path === "/prepare") return await handlePrepare(request, env); if (request.method === "POST" && path === "/generate") return await handleStart(request, env); if (request.method === "GET" && path === "/result") return await handleResult(request, env); return ["GET", "POST"].includes(request.method) ? notFound() : methodNotAllowed(); }
  catch (error) { if (nativeTossContext(request) && Number.isInteger(error?.status) && error.status >= 400 && error.status < 600) return json({ok:false,reason:error.code || 'RESULT_NOT_AVAILABLE'}, {status:error.status}); if (error.code === "RESULT_STORAGE_UNAVAILABLE") return json({ ok: false, retryable: true, reason: error.code, resultId: error.resultId }, { status: 503 }); if (isTransientMongoError(error)) return json({ ok: false, retryable: true, reason: "DB_DEGRADED", message: "일시적인 연결 문제가 있어요." }, { status: 503 }); console.error("[relationship-boundary-test]", clean(error?.message || error, 300)); return json({ ok: false, reason: "SERVER_ERROR", message: "결과를 준비하는 중 문제가 생겼어요." }, { status: 500 }); }
}

export const __relationshipBoundaryTestTestUtils = { relationshipSeed, normalize, scoreBoundary, storyDirectionFor, prompt, buildSectionPrompt, SECTION_SPECS, SECTION_TITLES, paymentPayload };

// 복구 크론의 정체 자동 확정. 결제 회수 건·검토된 무환불 복구(recoveryNoRefund)는 쓰지 않고 경보만 남긴다.
// delivery_pending 은 경로와 같은 완성 판정(relationshipDeliveryComplete)을 통과하면 완료로 구제한다. 나머지는 생성 실패로
// 먼저 CAS 한 뒤(체크포인트 가드가 generation_failed 만 환불 대상으로 본다) 기존 즉시 환불 경로(refundExecution)를 한 번 부른다.
export async function settleStuckDelivery(env, { doc, now = Date.now(), model } = {}) {
  if (!doc?.id || !doc?.userId) return { outcome: "unsupported" };
  await connectDb(env);
  const target = model || RelationshipBoundaryTest;
  const owner = { id: String(doc.id), userId: String(doc.userId) };
  const fresh = await target.findOne(owner).lean();
  if (!fresh || !["generating", "partial", "delivery_pending"].includes(fresh.status)) return { outcome: "progressed" };
  if (now - new Date(fresh.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS
    || (fresh.llmMeta?.lease?.token && new Date(fresh.llmMeta.lease.until || 0).getTime() > now)) return { outcome: "leased" };
  if (fresh.accessType === "toss") { logStuckUnsettled(SERVICE_KEY, fresh); return { outcome: "unsettled" }; }
  const idempotencyKey = clean(fresh.idempotencyKey, 180);
  if (!idempotencyKey) return { outcome: "unsupported" };
  let revoked;
  try { revoked = await relationshipRevoked(fresh); } catch { return { outcome: "pending" }; } // 판단 보류 — 이어쓰기로 둔다.
  if (revoked || fresh.llmMeta?.recoveryNoRefund === true) { logStuckUnsettled(SERVICE_KEY, fresh); return { outcome: "unsettled" }; }
  const stalls = Number(fresh.deliveryWatch?.stalls || 0);
  const cas = { ...owner, status: fresh.status, updatedAt: fresh.updatedAt };
  const unlock = fresh.llmMeta ? { "llmMeta.lease": { token: "", until: null } } : {};
  const passRefund = fresh.llmMeta?.passRefund || null;
  if (fresh.status === "delivery_pending" && relationshipDeliveryComplete(fresh.llmMeta?.delivery || {})) {
    const done = await target.updateOne(cas, { $set: { status: "completed", generationError: null, ...unlock } });
    if (!done?.modifiedCount) return { outcome: "progressed" };
    await closeExecution(env, owner.userId, idempotencyKey, owner.id, fresh.paymentId, passRefund);
    logStuckSettled({ service: SERVICE_KEY, sessionId: owner.id, outcome: "rescued", stalls });
    return { outcome: "rescued" };
  }
  const result = await target.updateOne(cas, { $set: { status: "generation_failed",
    generationError: { reason: "DELIVERY_STUCK", code: "DELIVERY_STUCK", message: "recovery made no progress", at: new Date(now).toISOString() }, ...unlock } });
  if (!result?.modifiedCount) return { outcome: "progressed" };
  let refundStatus = "pending";
  try {
    if (await refundExecution(env, owner.userId, idempotencyKey, owner.id, "DELIVERY_STUCK", fresh.paymentId, passRefund)) refundStatus = "refunded";
  } catch { refundStatus = "pending"; }
  // 실행 기록이 pending 이면 타임아웃 스위프가 생성 실패 문서를 보고 환불한다. 실행 기록이 없는 건은 재시도 경로가 없다 — 경보로 남긴다.
  if (refundStatus === "pending") logStuckUnsettled(SERVICE_KEY, fresh);
  logStuckSettled({ service: SERVICE_KEY, sessionId: owner.id, outcome: "generation_failed", refundStatus, stalls });
  return { outcome: "generation_failed", refundStatus };
}

export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const stored=await findRelationshipResult(env,{userId:String(doc.userId),id:String(doc.id)});
  if(!stored)return json({ok:false,reason:'RESULT_NOT_FOUND'},{status:404});
  const request = new Request("https://internal.invalid/api/relationship-boundary-test/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc.id) }) });
  if(stored.accessType==='toss'){
    const {bindNativeRelationshipRecovery}=await import('../toss/native-relationship.js');
    await bindNativeRelationshipRecovery(request,env,stored);
  }
  return handleStart(request, env, { userId: String(doc.userId) });
}

export async function recoverUnstartedNativeConsultations(env,options){
  const {bootstrapNativeRelationshipOrders}=await import('../toss/native-relationship.js');
  return bootstrapNativeRelationshipOrders(env,options);
}

export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'relationship-boundary-test' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  return handleStart(preparedGgulRequest(env, intent, '/api/relationship-boundary-test/generate'), env, { userId: intent.userId, requireExisting: true });
}
