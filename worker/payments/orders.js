import { consultationChannel } from './consultation-products.js';
import { YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { isChatFeatureKey, isChatOneQuestionKey } from '../../lib/fortune/chat-products.js';
import { assertFeatureEnabled } from '../lib/billing-feature-registry.js';
import { paymentOrderName, productNameForSnapshot } from '../lib/payment-product-name.js';
/**
 * 단계 ② 주문 생성 · ⑤ 주문 확정. **이 시스템의 모든 CAS 조건이 여기에만 있다.**
 *
 * ## 트랜잭션 없이 원자성을 얻는 법
 *
 * Atlas M0 에는 리플리카셋이 없어 startSession/withTransaction 이 아예 못 뜬다. 구 코드는 그것을
 * 503 MONTHLY_ATOMIC_UNAVAILABLE 로 표면화했는데, 재시도로 절대 성공하지 않는 **영구 503** 이라
 * 월정석 결제수단이 사실상 죽어 있었다.
 *
 * 여기서는 트랜잭션을 흉내내지 않는다. 대신 모든 전이를 **단일 문서 조건부 갱신**으로 만들고,
 * 쓰기 순서로 안전성을 얻는다:
 *
 *     PG 돈 먼저 → 주문 PAID 둘째 → entitlement 셋째
 *
 * 이 수열의 **모든 접두사는 접미사를 재생해 복구 가능하고, 어떤 접두사도 거짓이 아니다.**
 *   · 돈만 빠진 상태 → 주문은 이미 PENDING 으로 존재한다(결제창을 열기 전에 썼다). webhook·크론이 확정한다.
 *   · PAID 인데 미지급 → entitlementGrantedAt 이 비어 있어 크론이 찾아 재지급한다. 지급은 멱등이다.
 *   · 지급됐는데 돈이 없는 상태 → **불가능하다.** 지급은 T2 가 문서를 돌려준 뒤에만 돈다.
 *
 * 🔴 2026-08-12 에 클러스터가 M10 으로 올라가 트랜잭션이 **가능해졌지만 이 설계는 그대로 간다.**
 * 도입 계기는 M0 제약이었어도 결과물이 더 낫기 때문이다 — 위 수열은 크론·webhook 재생으로 복구되고
 * 멱등하며, 트랜잭션은 PG 호출 같은 외부 부작용을 어차피 못 되돌린다. 되돌리지 말 것.
 *
 * ## 상태는 다섯이고, 레거시 값은 읽기만 한다
 *
 * paymentSchema.status enum 에는 예전 값(success·fulfilled·processing·retryable)이 남아 있다.
 * 신규 코드는 그것들을 **절대 쓰지 않고** 읽을 때만 5상태로 접는다. 그래서 마이그레이션이 필요 없다 —
 * 기존 행 100% 가 그대로 매핑된다.
 */
import { assertPaypalOrderMatches } from './paypal.js';
import { Payment } from "../lib/models.js";
import { resolveConfirmedPaymentMethod } from "../lib/payment-method-label.js";
import { paymentError } from "./errors.js";
import { toObjectId } from "./db.js";
import { assertProductSaleNotPaused, assertProductSaleOpen } from "./catalog.js";
import { toForeignCardSnapshot } from "./foreign-card-policy.js";
import { ORDER_POLICY_VERSIONS, buildRefundConsentRecord } from "./policy-versions.js";
import { birthSnapshotFields, isBirthScopedProduct, resolvePaymentBirthIdentity } from "./birth-identity.js";

export const ORDER_STATUS = Object.freeze({
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
});

/* 확정을 더 시도하면 안 되는 상태. T2 의 $nin 이 이 목록이고, 두 가지를 동시에 막는다:
     · success/fulfilled — **구 코드가 쓴 주문**을 신규 코드가 다시 처리하는 것
     · refunded/cancelled — 늦게 도착한 webhook 이 환불된 주문을 되살리는 것 */
const NOT_CONFIRMABLE_RAW_STATUSES = Object.freeze(["paid", "success", "fulfilled", "refunded", "cancelled"]);
/* 🔴 예외 — 확정 전에 **우리 쪽 추정만으로** 닫힌 주문(2026-11-27). 크론 만료(ORDER_EXPIRED)와 클라이언트 실패
   보고(failureStage client_report)는 PG 사실이 아니라 추정으로 닫혔으므로, PortOne 이 PAID·금액 일치라고
   말하면(pg.verifyPgPayment) 되살린다 — 그대로 두면 돈만 나가고 혜택이 없다. PG 취소·환불·자동환불
   (result_failure_auto_refund)·월정석 할인 반환 주문은 여기에 들지 않는다. */
const REVIVABLE_CLOSED_FAILURE_CODE = "ORDER_EXPIRED";
const REVIVABLE_CLOSED_FAILURE_STAGE = "client_report";
const NON_REVIVABLE_FAILURE_STAGES = Object.freeze(["result_failure_auto_refund"]);

/** 되살릴 수 있는 닫힌 주문인가(순수 판정 — evaluateConfirmable 이 쓴다). 쿼리판은 revivableClosedOrderFilter. */
export function isRevivableClosedOrder(order) {
  if (!order) return false;
  const status = String(order.status || "");
  const stage = String(order.failureStage || "");
  if (order.refundedAt || order.metadata?.refundStatus || order.metadata?.moonstoneDiscountReleasedAt) return false;
  if (NON_REVIVABLE_FAILURE_STAGES.includes(stage)) return false;
  if (status === "cancelled" && String(order.failureCode || "") === REVIVABLE_CLOSED_FAILURE_CODE) return true;
  return (status === "cancelled" || status === "failed") && stage === REVIVABLE_CLOSED_FAILURE_STAGE;
}

/** isRevivableClosedOrder 의 Mongo 필터판. 호출마다 새 객체를 돌려준다(Mongoose 가 필터를 제자리에서 캐스팅한다). */
export function revivableClosedOrderFilter() {
  return {
    $and: [
      { $or: [
        { status: "cancelled", failureCode: REVIVABLE_CLOSED_FAILURE_CODE },
        { status: { $in: ["cancelled", "failed"] }, failureStage: REVIVABLE_CLOSED_FAILURE_STAGE },
      ] },
      { failureStage: { $nin: [...NON_REVIVABLE_FAILURE_STAGES] } },
      { refundedAt: null },
      { "metadata.refundStatus": { $exists: false } },
    ],
  };
}
/** 아직 PAID 로 취급해야 하는 레거시 값들. 환불·재지급 대상 판정에 쓴다. */
const PAID_RAW_STATUSES = Object.freeze(["paid", "success", "fulfilled"]);

/** 환불 락 유효 시간. 이보다 오래된 락은 죽은 것으로 보고 크론이 이어받는다. */
export const REFUND_LOCK_TTL_MS = 120_000;

/** 레거시 status → 5상태. 읽기 전용 매핑이라 마이그레이션이 필요 없다. */
export function toOrderStatus(doc) {
  const raw = String(doc?.status || "");
  if (PAID_RAW_STATUSES.includes(raw)) return ORDER_STATUS.PAID;
  if (raw === "failed") return ORDER_STATUS.FAILED;
  if (raw === "cancelled") return ORDER_STATUS.CANCELLED;
  if (raw === "refunded") return ORDER_STATUS.REFUNDED;
  return ORDER_STATUS.PENDING; // pending · processing · retryable · ""
}

/* 드라이버 7 은 findOneAndUpdate 가 문서를 직접 준다. 예전 형태({value})도 받아 두는 이유는
   드라이버 상향 한 번에 조용히 null 로 읽혀 **모든 CAS 가 "졌다"로 보이는** 사고를 막기 위해서다. */
function unwrap(result) {
  if (result && typeof result === "object" && "value" in result && !("_id" in result)) return result.value;
  return result;
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 🔴 주문 id 는 **파생값이지 랜덤이 아니다.**
 *
 * 구 코드(payments.js:2278 single/start)는 호출마다 새 랜덤 merchantUid 로 Payment.create 를 했다.
 * upsert 도 E11000 핸들러도 없어서 **연속 클릭이 PENDING 주문 두 개**를 만들었다. 여기서는 같은
 * (userId, idempotencyKey) 가 항상 같은 id 를 낳으므로, 인덱스가 없어 둘 다 insert 되더라도
 * merchantUid unique 에서 충돌한다 — 가드가 2중이다.
 */
export async function deriveOrderId(userId, idempotencyKey) {
  const key = String(idempotencyKey || "").trim();
  if (!key) throw paymentError("IDEMPOTENCY_KEY_REQUIRED", "결제 요청 식별자가 필요합니다.");
  const hex = await sha256Hex(`${String(userId || "").trim()}:${key}`);
  return `cd${hex.slice(0, 38)}`; // 40자 — PortOne paymentId 제한 안쪽
}

/**
 * 주문 스냅샷에 저장하는 복귀 경로 정규화. 클라이언트 입력이 길이·형식 제한 없이 DB 에 들어가던 것을 막는다.
 * 규칙은 routes/payments.js sanitizeReturnPath 와 같다(사이트 내부 상대경로만, 700자). 비어 있으면 그대로 비워 둔다.
 */
export function normalizeOrderReturnPath(value) {
  let candidate = String(value ?? "").trim();
  if (!candidate) return "";
  if (/^https?:\/\//i.test(candidate)) {
    try {
      const parsed = new URL(candidate);
      candidate = `${parsed.pathname || "/"}${parsed.search || ""}${parsed.hash || ""}`;
    } catch (_) {
      return "/";
    }
  }
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return "/";
  if (candidate.includes("\\") || /[\u0000-\u001f\u007f]/.test(candidate)) return "/";
  try {
    const base = "https://code-destiny.invalid";
    if (new URL(candidate, base).origin !== base) return "/";
  } catch (_) {
    return "/";
  }
  return candidate.slice(0, 700);
}

/**
 * T1 · (none) → PENDING. 사용자가 결제수단을 고른 시점. **Mongo 왕복 1회.**
 * 같은 idempotencyKey 로 다시 부르면 **같은 문서**가 그대로 돌아온다(같은 merchantUid → 같은 PG 창).
 */
export async function createOrder(db, {
  userId, product, idempotencyKey, paymentType = "digital_content",
  profileId = "", contentKey = "", scope = "", returnPath = "", paymentMethod = "unknown",
  strictConsultationInput = false, requestId = "", paidResume = null, env = {}, foreignCard = null, refundConsent = false,
  purchaseType = "SELF", giftDraft = null, moonstoneDiscount = null, paypalCharge = null,
  partnerProfileId = "", birthIdentity = null, ga4PurchaseContext = null, growthAttribution = null,
}) {
  const uid = toObjectId(userId);
  if (!uid) throw paymentError("UNAUTHORIZED", "로그인이 필요합니다.");
  // 신규 주문의 최후 방어선(입구는 index.js 라우트). 확정·환불은 createOrder 를 타지 않으므로 이미 만든 주문은 그대로 열린다.
  assertProductSaleOpen(product);
  assertProductSaleNotPaused(product, env);
  const enabled = assertFeatureEnabled(product, env);
  if (!enabled.ok) throw paymentError(enabled.code, enabled.message);
  if (product.featureKey === 'neo-email-consultation') {
    if (!product.consultationSnapshot) throw paymentError('INVALID_REQUEST','서버 상담 견적이 필요합니다.');
    const { resolveNeoOrderProduct } = await import('../neo-consultation/payment.js');
    product = await resolveNeoOrderProduct(db,product,userId,requestId,idempotencyKey);
  }
  /* 🔴 출생 기반 영구 해금은 **결제창을 열기 전에** 저장된 내 프로필인지 확인하고 그 생년월일을 주문에 박는다.
     profileId 가 없거나 남의 것이면 MISSING_PROFILE_ID / INVALID_PROFILE — 돈을 받은 뒤에 거절하지 않는다. */
  const birth = isBirthScopedProduct(product)
    ? (birthIdentity || await resolvePaymentBirthIdentity(db, { userId, profileId, partnerProfileId, featureKey: product.featureKey }))
    : null;
  if (birth) { profileId = birth.profileId; scope = birth.scope; }
  let beautyQuote;
  let neoEducationQuote;
  if (product.featureKey === 'neo-education-career') {
    const { assertNeoEducationCheckout } = await import('../neo-education/billing.js');
    neoEducationQuote = await assertNeoEducationCheckout(db, { userId, requestId, product, paymentMethod, moonstoneDiscount, paypalCharge });
    idempotencyKey = requestId;
    profileId = partnerProfileId = contentKey = scope = '';
    returnPath = '/neo-education/';
    ga4PurchaseContext = growthAttribution = paidResume = null;
  }
  if (product.featureKey === YEONI_BEAUTY_PRODUCT.key) {
    if (!YEONI_BEAUTY_SALE_TERMS?.methods.includes('single_purchase')) throw paymentError('PRODUCT_SALE_DISABLED','새 주문을 준비 중이에요.');
    const { assertBeautyCheckout } = await import('../yeoni-beauty/billing.js');
    beautyQuote = await assertBeautyCheckout(db, { userId, requestId, product, paymentMethod, moonstoneDiscount, paypalCharge });
    idempotencyKey = requestId;
    profileId = partnerProfileId = contentKey = scope = '';
    returnPath = `${YEONI_BEAUTY_PRODUCT.path}?orderId=${requestId}`;
    ga4PurchaseContext = growthAttribution = paidResume = null;
  }
  let fortunePaymentGeneration;
  if (product.fulfillmentType!=='service_pack' && String(product.featureKey || '').startsWith('yeongnyangi-')) {
    const {assertFortunePaymentIntent}=await import('../yeongnyangi/payment-intent.js');
    const fortune=await assertFortunePaymentIntent(db,{env,userId,requestId,product});
    profileId=fortune.profileId;
    fortunePaymentGeneration=Number(fortune.paymentGeneration || 0);
    idempotencyKey=generationKey(requestId,fortunePaymentGeneration);
  }
  let chatPaymentGeneration;
  if (isChatFeatureKey(product.featureKey) && (product.featureKey !== 'fortune-chat-consultation' || String(requestId || '').startsWith('fc-'))) {
    const {assertChatPaymentIntent}=await import('../yeongnyangi/payment-intent.js');
    const chat=await assertChatPaymentIntent(db,{env,userId,requestId,product});
    if (isChatOneQuestionKey(product.featureKey)) {
      // 탭이 몇 개든 상담 하나에는 주문 하나. 다음 주문은 결제사가 실패를 확인한 뒤 세대가 올라야 생긴다.
      profileId=chat.profileId||'';
      chatPaymentGeneration=Number(chat.paymentGeneration||0);
      idempotencyKey=generationKey(requestId,chatPaymentGeneration);
    }
  }
  const consultation = consultationChannel({ ...product, purchaseType, requestId });
  const inputRequestId = String(requestId || (consultation ? idempotencyKey : '') || '').trim();
  const orderId = await deriveOrderId(userId, idempotencyKey);
  if (fortunePaymentGeneration !== undefined) {
    const {reserveFortuneDirectFunding}=await import('../yeongnyangi/payment-intent.js');
    await reserveFortuneDirectFunding(db,{userId,requestId,featureKey:product.featureKey,orderId,generation:fortunePaymentGeneration});
  }
  const now = new Date();

  let result = null;
  try {
    result = await db.findOneAndUpdate(
      Payment,
      { userId: uid, idempotencyKey: String(idempotencyKey).trim(), paymentType },
      {
        $setOnInsert: {
          userId: uid,
          merchantUid: orderId,
          idempotencyKey: String(idempotencyKey).trim(),
          // 🔴 증빙 조회의 열쇠다. verifyPerUsePayment(nakshatra-paid-access.js)·기능 라우트들이
          // Payment 를 {requestId}·{idempotencyKey}·{merchantUid}·{impUid} 중 하나로 찾는데, 구
          // prepare(payments.js)는 이 필드를 썼고 V2 로 넘어오며 빠졌다. 클라이언트가 requestId 와
          // idempotencyKey 를 다른 값으로 보내면 {requestId} 절이 영영 매칭되지 않는다.
          requestId: inputRequestId,
          ...((growthAttribution || ga4PurchaseContext || paypalCharge || paidResume || (product.fulfillmentType==='service_pack'&&giftDraft) || String(product.featureKey || '').startsWith('yeongnyangi-') || chatPaymentGeneration !== undefined) ? { metadata: {
            ...(ga4PurchaseContext ? {ga4PurchaseContext} : {}),
            ...(growthAttribution ? {growthAttribution} : {}),
            ...(paidResume ? {paidResume} : {}),
            ...(paypalCharge ? {paypalCharge} : {}),
            ...(product.fulfillmentType==='service_pack'&&giftDraft?{giftDraft}:{}),
            ...(product.fulfillmentType!=='service_pack' && String(product.featureKey || '').startsWith('yeongnyangi-') ? {
              productType:'YEONGNYANGI_FORTUNE', paymentType:'ONE_TIME', fortuneRequestId:requestId.slice(3), fortunePaymentGeneration,
            } : {}),
            ...(chatPaymentGeneration !== undefined ? {
              productType:'FORTUNE_CHAT_QUESTION', paymentType:'ONE_TIME', fortuneRequestId:requestId.slice(3), fortunePaymentGeneration:chatPaymentGeneration,
            } : {}),
          } } : {}),
          paymentType,
          ...(product.fulfillmentType==='service_pack'?{purchaseType}:{}),
          accessType: "single_purchase",
          status: "pending",
          orderState: "PENDING",
          paymentAmount: moonstoneDiscount?.payableKRW ?? product.priceKRW,
          expectedChargedPoints: product.priceCoins,
          chargedPoints: 0,
          coinPrice: product.priceCoins,
          membershipCreditCost: product.monthlyCost,
          featureKey: product.featureKey,
          productId: product.productId,
          paymentMethod,
          source: "prepare",
          subscriptionTier: "",
          confirmAttempts: 0,
          // 가격을 주문 시점에 박아 둔다. 나중에 가격표가 바뀌어도 이 주문의 대조 기준은 흔들리지 않는다.
          pricingSnapshot: {
            productName: productNameForSnapshot(product, purchaseType),
            orderName: paymentOrderName(productNameForSnapshot(product, purchaseType)),
            ...(product.consultationSnapshot ? { consultation: product.consultationSnapshot } : {}),
            ...(beautyQuote ? { currency: 'KRW', beauty: beautyQuote } : {}),
            ...(neoEducationQuote ? { currency: 'KRW', neoEducation: neoEducationQuote } : {}),
            priceKRW: moonstoneDiscount?.payableKRW ?? product.priceKRW,
            ...(moonstoneDiscount ? {moonstoneDiscount} : {}),
            priceCoins: product.priceCoins,
            monthlyCost: product.monthlyCost,
            billingType: product.billingType,
            ...(product.billingType === 'business_api' ? { currency: 'KRW', businessTermsVersion: product.businessTermsVersion } : {}),
            ...(product.fulfillmentType==='service_pack'?{fulfillmentType:'service_pack',packSnapshot:product.packSnapshot}:{}),
            profileId, contentKey, scope, returnPath: normalizeOrderReturnPath(returnPath),
            ...birthSnapshotFields(birth),
            createdAt: now.toISOString(),
          },
          // 해외 발급 카드 결제창 노출 판정(foreign-card-policy.js)을 주문 시점에 박는다. prepare 응답은 지금 판정과 좁혀 낸다.
          foreignCard: foreignCard ? toForeignCardSnapshot(foreignCard, now) : null,
          // 주문 시점 게시 약관·개인정보처리방침 버전(policy-versions.js). 동의 기록이 아니다.
          policyVersions: { ...(neoEducationQuote?.policyVersions || beautyQuote?.policyVersions || ORDER_POLICY_VERSIONS) },
          // 주문 시점 환불·청약철회 동의 기록(단건 결제창). 동의가 없으면 null 이다 — 거절하지 않는
          // 이유는 policy-versions.js buildRefundConsentRecord 머리주석(구버전 앱·옛 셸 보호).
          // 🔴 $setOnInsert 다: 같은 키로 재전송해도 **첫 기록이 이긴다**(이용권 passes.js 와 같은 계약) —
          // 증빙은 사용자가 처음 동의한 사실이고, 나중 요청이 그것을 덧쓰면 증빙이 아니게 된다.
          refundConsent: buildRefundConsentRecord(refundConsent, { now, source: product.billingType === "business_api" ? "business_api_checkout" : "direct_modal" }),
          createdAt: now,
          updatedAt: now,
        },
        // 🔴 impUid 는 unique+sparse 다. 빈 문자열로 넣으면 두 번째 주문부터 전부 충돌한다 — 넣지 않는다.
      },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    /* 🔴 동시 요청의 패자다. 위 deriveOrderId 주석의 "가드가 2중"이 여기서 값을 치른다 —
       merchantUid unique 와 부분 유니크 {userId,idempotencyKey,paymentType} **두 면 모두**에서
       11000 이 날 수 있다. 승자의 문서를 그대로 돌려주는 것이 이 함수의 멱등 계약이다.

       이걸 잡지 않으면 11000 이 그대로 위로 올라가고, 11000 은 PERMANENT_MONGO_ERROR_CODES
       (lib/http.js)에 **없어서** error.name "MongoServerError" 가 /^Mongo/ 에 매치된다 →
       isDbUnavailableError → 503 DB_UNAVAILABLE + Retry-After. 그러면 클라이언트의
       status>=500 폴백(billing-client.ts shouldOpenRuntimePaymentFallback)이 발동해
       **결제창이 다시 열린다.** Atlas 는 멀쩡한데 중복키가 DB 장애로 둔갑하던 경로다.
       형제 정본: moonstone.js reserve() · entitlements.js · webhook.js. */
    if (Number(error?.code) !== 11000) throw error;
    result = null;
  }

  let order = unwrap(result);
  if (!order) {
    /* 재조회는 11000 이 났을 때만 도는 **콜드 패스**다 — 정상 경로의 mongoOps 예산(orders 1회)은
       그대로이고, 이 경로에서만 2회가 된다(payments/db.js makeCountingDb 의 카운터가 실측한다).
       createPayableOrder 가 세대를 올려 부를 때도 그 세대의 키가 그대로 여기 필터에 쓰인다. */
    order = unwrap(await db.findOne(Payment, {
      userId: uid,
      paymentType,
      $or: [{ merchantUid: orderId }, { idempotencyKey: String(idempotencyKey).trim() }],
    }));
  }
  if (!order) throw paymentError("INTERNAL_ERROR", "주문을 생성하지 못했습니다.", { orderId });
  if (strictConsultationInput && consultation && isPayableOrder(order) && (order.featureKey !== product.featureKey || (order.requestId || order.idempotencyKey) !== inputRequestId))
    throw paymentError('INVALID_REQUEST', '저장한 상담과 주문이 일치하지 않아요. 상담을 다시 확인해 주세요.');
  if ((beautyQuote || neoEducationQuote) && (order.featureKey !== product.featureKey || order.requestId !== requestId || order.paymentMethod !== paymentMethod))
    throw paymentError('IDEMPOTENCY_CONFLICT','이미 발급된 결제 정보를 확인해 주세요.');
  const reserved = order.pricingSnapshot?.moonstoneDiscount;
  if (Number(reserved?.quantity || 0) !== Number(moonstoneDiscount?.quantity || 0)
      || (reserved?.source ?? 'regular') !== (moonstoneDiscount?.source ?? 'regular')
      || (reserved?.source === 'event' && (order.featureKey !== product.featureKey
        || order.paymentAmount !== moonstoneDiscount.payableKRW || reserved.discountKRW !== moonstoneDiscount.discountKRW)))
    throw paymentError('IDEMPOTENCY_CONFLICT','진행 중인 주문의 월정석 종류와 수량은 바꿀 수 없어요. 기존 결제 상태를 먼저 확인해 주세요.');
  assertPaypalOrderMatches(order, { paymentMethod, priceKRW: product.priceKRW });
  return order;
}

/**
 * T2 · PENDING → PAID. 클라 확정·webhook·크론이 **전부 이 한 함수**를 부른다(주체별 분기 없음).
 * 호출 전에 pg.verifyPgPayment 가 통과해 있어야 한다 — 이 함수는 대조하지 않고 기록만 한다.
 */
export async function markOrderPaid(db, { orderId, order, pg }) {
  const result = await db.findOneAndUpdate(
    Payment,
    { merchantUid: orderId,
      // 확정 전 상태이거나 우리 추정으로만 닫힌 주문(isRevivableClosedOrder). 그 밖의 닫힌 주문은 되살리지 않는다.
      $or: [{ status: { $nin: NOT_CONFIRMABLE_RAW_STATUSES } }, revivableClosedOrderFilter()],
      'metadata.moonstoneDiscountReleasedAt':{$exists:false},
      ...(order?.pricingSnapshot?.moonstoneDiscount?.quantity ? {'metadata.moonstoneDiscountReserved':true} : {}),
    },
    {
      $set: {
        status: "paid",
        orderState: "PAID_VERIFIED",
        ...(consultationChannel(order) ? { consultationDispatch: { state: 'pending', dueAt: new Date(), attempts: 0 } } : {}),
        impUid: pg.pgTransactionId,
        paidAt: pg.paidAt || new Date(),
        // 🔴 PG 의 굵은 타입으로 결제창에서 고른 수단을 덮지 않는다 — PortOne V2 는 EasyPay 까지만
        // 알려줘서, 그대로 쓰면 카카오페이·계좌이체·상품권이 승인 순간 지워진다(2026-08-31).
        paymentMethod: resolveConfirmedPaymentMethod(order?.paymentMethod, pg.method),
        chargedPoints: Number(order?.expectedChargedPoints || 0),
        rawPortOne: pg.summary, // 요약본이다 — customer(PII)는 pg.js 가 이미 떨어뜨렸다
        failureCode: "", failureMessage: "", failureStage: "",
        updatedAt: new Date(),
      },
      $inc: { confirmAttempts: 1 },
    },
    { returnDocument: "after" },
  );
  return unwrap(result); // null = 누군가 이미 PENDING 밖으로 옮겼다 → 호출부가 재조회해 분기한다
}

/**
 * T1b · 미결제 주문의 가격 승계. 같은 멱등키의 PENDING 주문이 **옛 가격**으로 남아 있으면
 * 충돌(409)이 아니라 현재 정본 가격으로 갱신해 돌려준다 — 가격 개정·해석 정본 교체(#492) 뒤
 * 세션 고정 requestId 를 쓰는 클라이언트가 모든 환경에서 결제창 영구 409 에 갇히는 실장애의
 * 근본 수정(2026-08-12). `status: "pending"` 정확 일치 CAS 라 결제 완료·실패 주문은 절대
 * 재가격되지 않는다. null = 그 사이 PENDING 밖으로 이동 — 호출부가 409 로 처리한다.
 */
export async function repricePendingOrder(db, { orderId, product, now = new Date() }) {
  const result = await db.findOneAndUpdate(
    Payment,
    { merchantUid: orderId, status: "pending" },
    {
      $set: {
        paymentAmount: product.priceKRW,
        expectedChargedPoints: product.priceCoins,
        coinPrice: product.priceCoins,
        membershipCreditCost: product.monthlyCost,
        featureKey: product.featureKey,
        productId: product.productId,
        "pricingSnapshot.priceKRW": product.priceKRW,
        "pricingSnapshot.priceCoins": product.priceCoins,
        "pricingSnapshot.monthlyCost": product.monthlyCost,
        "pricingSnapshot.repricedAt": now.toISOString(),
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );
  return unwrap(result);
}

/**
 * 🔴 "이 주문으로 지금 결제창을 열어도 되는가"의 **단 하나의 술어.** 재사용 판정과 재가격 CAS 가
 * 반드시 같은 것을 봐야 한다 — 예전엔 게이트가 `toOrderStatus(...) === "PENDING"`(레거시 값
 * processing·retryable·"" 까지 PENDING 으로 접는다)이고 재가격 CAS 는 `status: "pending"` 정확
 * 일치라, 그 사이에 낀 주문이 게이트를 통과하고 CAS 는 빗나가 **영구 409** 가 됐다.
 * 여기서 정확 일치를 쓰므로 그 값들은 "재사용 불가"로 분류돼 새 세대를 받는다.
 */
function isPayableOrder(order) {
  return String(order?.status || "") === "pending";
}

function hasPriceDrift(order, product) {
  return Number(order?.paymentAmount) !== Number(product.priceKRW)
    || Number(order?.expectedChargedPoints ?? order?.coinPrice ?? 0) !== Number(product.priceCoins);
}

function hasFeatureDrift(order, product) {
  return Boolean(String(order?.featureKey || "") && String(product.featureKey || "")
    && String(order.featureKey) !== String(product.featureKey));
}

/**
 * 세대 0 은 원본 키 그대로 — 배포 시점에 살아 있는 PENDING 주문이 그대로 이어진다.
 * 🔴 이용권 주문(passes.js)도 같은 사다리를 쓴다. 구현을 두 벌 두면 한쪽만 고쳐 두 상품의
 * 멱등 계약이 갈라진다(셸·dp 코어가 실제로 그렇게 갈라져 있었다).
 */
export function generationKey(idempotencyKey, generation) {
  return generation === 0 ? idempotencyKey : `${idempotencyKey}#${generation}`;
}

/** 한 요청이 시도할 수 있는 세대 수. 첫 신규 발급은 반드시 재사용 가능하므로 실질 상한은 2다. */
export const MAX_ORDER_GENERATIONS = 3;

/**
 * 🔴 고정 사다리가 다 막혔을 때 쓰는 마지막 세대. 접미가 난수라 **기존 문서와 절대 겹치지 않는다** —
 * 곧 이 upsert 는 반드시 insert 이고 반드시 `pending` 이다.
 *
 * 왜 여기서 409 를 던지지 않는가: 고정 세대 3개가 전부 종료 상태라는 것은 "이 멱등키로 만들 수 있는
 * 주문을 다 써 버렸다"는 뜻이지 "이 결제가 잘못됐다"는 뜻이 아니다. 결정적 requestId 를 쓰는 호출부는
 * 같은 키를 계속 보내므로, 그 사용자는 **그 기능의 모든 결제가 영구히 409 로 시작**하게 된다
 * (클라가 새 키로 1회 재시도해 복구하지만 그 복구 비용이 결제창 앞 왕복 하나다).
 * 결제창이 열리기 전이고 새 merchantUid = 새 PortOne paymentId 이므로 이중결제 위험은 없다 —
 * 위 머리주석이 세대 승격을 정당화한 논리 그대로다.
 */
export function terminalGenerationKey(idempotencyKey) {
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return `${idempotencyKey}#x${suffix}`;
}

/**
 * T1' · **결제 가능한 주문을 반드시 돌려준다.** 카드 경로에서 409 를 없애는 지점.
 *
 * 구 구현은 `createOrder` 한 번으로 얻은 주문이 현재 의도와 다르면 409 를 던졌다. 그런데 멱등키의
 * 목적은 "같은 의도의 재전송을 이중청구하지 않는 것"이지 "의도가 달라졌을 때 거절하는 것"이 아니다 —
 * 의도가 다르다는 사실 자체가 이미 다른 주문이라는 증거다. 그래서 재사용할 수 없는 경우엔 거절하는
 * 대신 **세대를 올려 새 주문을 발급한다.** 새 merchantUid = 새 PortOne paymentId 이므로,
 * 결제 완료·만료 주문의 id 를 재사용해 PortOne 이 결제창을 그리기 전에 거절하던 형제 결함도 함께 닫힌다.
 *
 * 왕복 수: 정상 경로 **1회 그대로**. 재사용 불가일 때만 세대당 1회가 더 붙는다.
 *
 * 고정 세대를 다 쓰면 **난수 세대 1회로 반드시 새 주문을 발급한다**(terminalGenerationKey).
 * 예전에는 여기서 409 를 던졌는데, 결정적 requestId 를 쓰는 호출부(정적 셸의 숙요점·사주 AI 상담)는
 * 같은 키를 계속 보내므로 종료 주문 3개가 쌓인 뒤부터 **모든 결제가 409 로 시작**했다. 클라이언트가
 * 새 키로 1회 재시도해 복구는 했지만, 그 복구가 결제창 앞 checkout 왕복 하나를 통째로 더 쓴다
 * (= "PG 결제창이 늦게 뜬다"의 본체). IDEMPOTENCY_CONFLICT 자체는 남는다 — 난수 세대마저 재사용
 * 불가로 돌아오는 도달 불가 경로의 fail-closed 이고, 클라이언트의 새-키 재시도가 그 코드에 걸려 있다.
 */
export async function createPayableOrder(db, input) {
  if(input?.product?.fulfillmentType==='service_pack') {
    const {createServicePackOrder}=await import('./service-packs.js');
    return createServicePackOrder(db,input);
  }
  if (String(input?.product?.featureKey || '').startsWith('yeongnyangi-') || isChatOneQuestionKey(input?.product?.featureKey)) {
    const {advanceFortunePaymentGeneration}=await import('../yeongnyangi/payment-intent.js');
    for(let attempt=0;attempt<3;attempt++) {
      const order=await createOrder(db,input);
      if(isPayableOrder(order)) return order;
      // A not-yet-paid PG response is not a cancellation. Its original window may still pay.
      if(order.status==='failed' && order.failureCode==='PG_PAYMENT_NOT_PAID') {
        const restored=unwrap(await db.findOneAndUpdate(Payment,
          {merchantUid:order.merchantUid,status:'failed',failureCode:'PG_PAYMENT_NOT_PAID'},
          {$set:{status:'pending',orderState:'PENDING'},$unset:{failureCode:'',failureMessage:'',failureStage:''}},
          {returnDocument:'after'}));
        if(restored) return restored;
        continue;
      }
      if(order.status!=='failed' || order.failureStage!=='pg-retry-check'
        || !['PG_PAYMENT_FAILED','PG_PAYMENT_CANCELLED'].includes(order.failureCode))
        throw paymentError('ORDER_NOT_CONFIRMABLE','이 주문의 결제 상태를 먼저 확인해 주세요.');
      await advanceFortunePaymentGeneration(db,input.userId,input.requestId,Number(order.metadata?.fortunePaymentGeneration||0),order.merchantUid);
    }
    throw paymentError('IDEMPOTENCY_CONFLICT','결제 상태를 다시 확인한 뒤 시도해 주세요.');
  }
  if (input?.product?.featureKey === YEONI_BEAUTY_PRODUCT.key || input?.product?.featureKey === 'neo-education-career') {
    const order = await createOrder(db, input);
    if (isPayableOrder(order) && order.requestId === input.requestId && order.featureKey === input.product.featureKey
      && order.paymentMethod === input.paymentMethod && !hasPriceDrift(order, input.product)) return order;
    throw paymentError('ORDER_NOT_CONFIRMABLE','기존 결제 상태를 확인해 주세요.');
  }
  const baseKey = String(input?.idempotencyKey || "").trim();
  if (!baseKey) throw paymentError("IDEMPOTENCY_KEY_REQUIRED", "결제 요청 식별자가 필요합니다.");
  const product = input.product;
  let lastOrderId = "";
  // 신원은 세대마다 다시 풀지 않는다(ProfileCard 왕복 1회). 같은 키로 다른 생년월일을 사면 새 세대로 간다.
  const birthIdentity = isBirthScopedProduct(product)
    ? await resolvePaymentBirthIdentity(db, {
      userId: input.userId, profileId: input.profileId, partnerProfileId: input.partnerProfileId, featureKey: product.featureKey,
    })
    : null;
  const orderInput = { ...input, ...(birthIdentity ? { birthIdentity } : {}) };
  if (!orderInput.requestId && consultationChannel({ ...product, purchaseType: input.purchaseType })) orderInput.requestId = baseKey;

  for (let generation = 0; generation < MAX_ORDER_GENERATIONS; generation += 1) {
    const order = await createOrder(db, { ...orderInput, idempotencyKey: generationKey(baseKey, generation) });
    lastOrderId = String(order.merchantUid || "");
    if (!isPayableOrder(order)) continue; // 결제완료·실패·만료취소·레거시 상태 → 재사용하지 않는다
    if (hasFeatureDrift(order, product)) continue; // 다른 기능으로의 키 재사용 → 재가격 금지, 새 주문
    // 같은 키의 주문이 다른 생년월일(또는 구 주문이라 birthKey 없음)을 가리키면 재사용하지 않는다 — 지급이 엉뚱한 사람에게 간다.
    if (orderInput.requestId && consultationChannel({ ...product, requestId: orderInput.requestId }) && (order.requestId || order.idempotencyKey) !== orderInput.requestId) continue;
    if (birthIdentity && String(order?.pricingSnapshot?.birthKey || "") !== birthIdentity.birthKey) continue;
    if (!hasPriceDrift(order, product)) return order;
    // 같은 기능·미결제·옛 가격 → 충돌이 아니라 승계 대상이다(#497).
    const repriced = await repricePendingOrder(db, { orderId: lastOrderId, product });
    if (repriced) return repriced;
    // 그 사이 누가 PENDING 밖으로 옮겼다 → 다음 세대로.
  }

  // 고정 사다리 소진 — 겹칠 수 없는 키로 새 주문을 발급한다(위 terminalGenerationKey 머리주석).
  const fresh = await createOrder(db, { ...orderInput, idempotencyKey: terminalGenerationKey(baseKey) });
  if (isPayableOrder(fresh) && !hasPriceDrift(fresh, product)) return fresh;

  throw paymentError("IDEMPOTENCY_CONFLICT", "Idempotency key conflict. Request payload does not match existing product payment preparation.", {
    orderId: String(fresh?.merchantUid || lastOrderId || ""),
  });
}

/** T3 · PENDING → FAILED. `status: "pending"` 정확 일치 — **PAID 는 절대 FAILED 가 될 수 없다.** */
export async function markOrderFailed(db, { orderId, failureCode, failureMessage, failureStage }) {
  const result = await db.updateOne(
    Payment,
    { merchantUid: orderId, status: "pending" },
    {
      $set: {
        status: "failed",
        orderState: "FAILED",
        failureCode: String(failureCode || "").slice(0, 80),
        failureMessage: String(failureMessage || "").slice(0, 500),
        failureStage: String(failureStage || "").slice(0, 80),
        lastErrorAt: new Date(),
        updatedAt: new Date(),
      },
      $inc: { confirmAttempts: 1 },
    },
  );
  return result?.modifiedCount === 1;
}

/** T4 · PENDING → CANCELLED. 사용자가 결제창을 닫았거나, 크론이 만료 주문을 정리한다. */
export async function markOrderCancelled(db, { orderId, userId, reason = "USER_CANCELLED", olderThan = null, includeFailed = false }) {
  const filter = { merchantUid: orderId, status: includeFailed ? { $in: ["pending", "failed"] } : "pending" };
  // 사용자 요청이면 소유권을 함께 건다. 크론에는 주체가 없으므로 대신 나이 조건을 건다.
  if (userId) filter.userId = toObjectId(userId);
  if (olderThan) filter.createdAt = { $lt: olderThan };

  const result = await db.updateOne(Payment, filter, {
    $set: { status: "cancelled", orderState: "CANCELLED", failureCode: reason, updatedAt: new Date() },
  });
  return result?.modifiedCount === 1;
}

/**
 * T5-A · 환불 claim. PortOne 을 부르기 **전에** 락을 잡는다.
 * null = 다른 주체가 이미 진행 중 → 409 REFUND_IN_PROGRESS(재시도 가능).
 */
export async function claimRefund(db, { orderId, now = new Date() }) {
  const staleBefore = new Date(now.getTime() - REFUND_LOCK_TTL_MS);
  const result = await db.findOneAndUpdate(
    Payment,
    {
      merchantUid: orderId,
      status: { $in: PAID_RAW_STATUSES },
      $or: [
        { refundLock: { $exists: false } },
        { refundLock: null },
        { refundLock: { $lt: staleBefore } }, // 죽은 락은 이어받는다
      ],
    },
    { $set: { refundLock: now, updatedAt: now } },
    { returnDocument: "after" },
  );
  return unwrap(result);
}

/**
 * T5-B · 환불 정산. PortOne 이 2xx 를 준 뒤.
 * A~B 사이에 죽어도 락이 120s 뒤 만료되어 크론이 이어받고, PortOne 의 Idempotency-Key 가
 * (주문 id 파생이라 결정적) 두 번째 취소를 무해한 no-op 으로 만든다.
 */
export async function settleRefund(db, { orderId, now = new Date() }) {
  const result = await db.updateOne(
    Payment,
    { merchantUid: orderId, status: { $in: PAID_RAW_STATUSES } },
    {
      $set: { status: "refunded", orderState: "CANCELLED", refundedAt: now, updatedAt: now },
      $unset: { refundLock: "" },
    },
  );
  return result?.modifiedCount === 1;
}

/** 락을 잡았는데 PG 가 거절한 경우. 락만 놓아 준다(상태는 PAID 그대로). */
export async function releaseRefundLock(db, { orderId }) {
  await db.updateOne(Payment, { merchantUid: orderId }, { $unset: { refundLock: "" }, $set: { updatedAt: new Date() } });
}

/**
 * PG 웹훅발 취소의 관리자 검토 마커. 상태 전이는 markOrderCancelled(T4)·settleRefund(T5)가
 * 담당하고, 여기는 구 웹훅의 admin-review 시맨틱(어떤 취소였고 사람 확인이 필요한지)만 승계한다 —
 * /admin/orders 화면이 이 필드들로 검토 대상을 찾는다.
 */
export async function recordPgCancellationMarkers(db, { orderId, partial, reviewRequired, now = new Date() }) {
  await db.updateOne(
    Payment,
    { merchantUid: String(orderId || "").trim() },
    {
      $set: {
        failureCode: partial ? "partial_cancel_admin_review" : "cancel_admin_review",
        failureMessage: partial
          ? "Partial cancellation webhook received. Unlock is not revoked automatically."
          : (reviewRequired
            ? "Cancellation webhook received. Unlock revocation requires administrator review."
            : "Cancellation webhook received. Unlock was revoked."),
        failureStage: reviewRequired ? "webhook_cancel_admin_review" : "webhook_cancel_unlock_revoked",
        "metadata.cancellationReviewRequired": reviewRequired === true,
        updatedAt: now,
      },
    },
  );
}

/** 지급 완료 표식. 크론이 "PAID 인데 이 값이 없는 주문"을 찾는 근거가 된다. */
export async function markEntitlementGranted(db, { orderId, now = new Date() }) {
  await db.updateOne(
    Payment,
    { merchantUid: orderId, entitlementGrantedAt: null },
    { $set: { entitlementGrantedAt: now, updatedAt: now } },
  );
}

export async function findOrder(db, { orderId }) {
  return db.findOne(Payment, { merchantUid: String(orderId || "").trim() });
}

/** 주문 소유권은 users 컬렉션이 아니라 **주문 문서**로 판정한다 — 확정 경로의 Mongo 읽기 0회. */
export function assertOrderOwner(order, userId) {
  if (!order) throw paymentError("ORDER_NOT_FOUND", "주문을 찾을 수 없습니다.");
  if (String(order.userId) !== String(userId)) {
    throw paymentError("ORDER_FORBIDDEN", "이 주문에 접근할 수 없습니다.", { orderId: String(order.merchantUid || "") });
  }
  return order;
}

export const __ordersTestUtils = {
  NOT_CONFIRMABLE_RAW_STATUSES,
  PAID_RAW_STATUSES,
  sha256Hex,
  unwrap,
};
