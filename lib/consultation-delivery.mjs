export const SAME_DAY_DELIVERY = 'payment-day-asia-seoul-v1';
export const SAME_DAY_NOTICE = '완성 리포트는 결제 확인 당일(한국시간 자정 전)까지 보관함에서 열 수 있어요.';

export function consultationDeliveryFields(rule, confirmedAt) {
  if (rule !== SAME_DAY_DELIVERY || !confirmedAt) return {};
  const date = new Date(confirmedAt);
  if (!Number.isFinite(date.getTime())) return {};
  const koreaDay = new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10);
  const end = new Date(koreaDay + 'T23:59:59.999+09:00');
  return { deliveryDueAt: end.toISOString() };
}
