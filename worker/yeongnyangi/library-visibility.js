// 영냥이 '내 상담' 목록(GET /api/yeongnyangi/requests)과 꿀꿀운세 보관함의 영냥이 출처(/api/records?source=yeongnyangi)가
// 함께 쓰는 노출 규칙이다. 두 목록이 다른 상담을 보여 주지 않게 한쪽에서만 바꾸지 않는다.

// 일반 영냥이 상담만 고른다: 연이·네오 상담실(persona yeoni/neo)은 빼고, 카드를 고르기 전 타로 주문(AWAITING_DRAW)은
// 결제가 붙을 수 없으므로 항상 숨긴다.
export const LIBRARY_BASE_WHERE = Object.freeze({ persona: null, state: { $ne: 'AWAITING_DRAW' } });

// 결제창에서 취소·이탈한 상담(접근권 없는 CREATED)은 기록 목록에서만 뺀다. 문서는 지우지 않는다.
// 유예는 미결제 주문 만료(worker/payments/reconcile.js PENDING_EXPIRY_MS)와 같은 30분이다.
// 결제는 됐지만 아직 요청에 안 붙은 주문(웹훅 지연·복구 크론 보류)은 요청이 CREATED 로 보이므로 그 요청은 숨기지 않는다(keep).
export const UNPAID_HIDE_AFTER_MS = 30 * 60 * 1000;
export const staleUnpaid = (cutoff, keep) => ({ state: 'CREATED', paymentId: null, passEvidenceId: null, moonstoneLedgerId: null, packEntitlementId: null, accessMethod: null, createdAt: { $lt: cutoff }, ...(keep.length ? { _id: { $nin: keep } } : {}) });

// 아직 요청에 붙지 않은 결제 완료 주문. owner 는 호출하는 쪽의 소유자 조건 값이다.
export const UNATTACHED_ORDER_LIMIT = 50;
export const unattachedPaidOrderFilter = owner => ({ userId: owner, requestId: /^yn-[a-f0-9]{64}$/,
  paymentType: 'digital_content', status: { $in: ['paid', 'success', 'fulfilled'] }, 'metadata.consumedBy': { $in: [null, ''] } });
// 주문 조회가 실패했으면(null) keep 도 null 이다.
export const keptRequestIds = orders => orders ? orders.map(order => order.requestId.slice(3)) : null;
// keep=null 이면 숨기지 않는다(결제 주문 조회 실패 — 결제한 상담이 사라져 보이는 쪽보다 취소 건이 보이는 쪽이 안전하다).
export const unpaidVisibilityCondition = (keep, now = Date.now()) => keep ? { $nor: [staleUnpaid(new Date(now - UNPAID_HIDE_AFTER_MS), keep)] } : {};
