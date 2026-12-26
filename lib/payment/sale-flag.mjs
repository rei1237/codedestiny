// 판매 플래그 값 하나로 전체 또는 상품별 판매를 연다. 워커 변수를 상품마다 늘리지 않으려고 값에 목록을 담는다.
//   "1" · "true" · "on"                     → 그 플래그가 붙은 상품을 모두 판다
//   "concept-money-bowl,concept-nine-charm" → 적힌 가격 키만 판다
// 그 밖의 값과 빈 값은 닫힌다(fail-closed). "1,concept-x" 도 전체로 열리지 않고 concept-x 만 열린다.
export function saleFlagAllows(value, featureKey) {
  const text = String(value ?? "").trim().toLowerCase();
  if (["1", "true", "on"].includes(text)) return true;
  const key = String(featureKey ?? "").trim().toLowerCase();
  return Boolean(key) && text.split(",").some((entry) => entry.trim() === key);
}
