// 판매 플래그 값 하나로 전체 또는 상품별 판매를 연다. 워커 변수를 상품마다 늘리지 않으려고 값에 목록을 담는다.
//   "1" · "true" · "on"                     → 그 플래그가 붙은 상품을 모두 판다
//   "concept-money-bowl,concept-nine-charm" → 적힌 가격 키만 판다
// 그 밖의 값과 빈 값은 닫힌다(fail-closed). "1,concept-x" 도 전체로 열리지 않고 concept-x 만 열린다.
// 판매를 마친 가격 키. 플래그가 전체 열림이거나 키가 적혀 있어도 새로 팔지 않는다. 산 결과의 재열람과는 무관하다.
const RETIRED_SALE_KEYS = Object.freeze(["concept-saju-tier"]);

export function saleFlagAllows(value, featureKey) {
  const text = String(value ?? "").trim().toLowerCase();
  const key = String(featureKey ?? "").trim().toLowerCase();
  if (RETIRED_SALE_KEYS.includes(key)) return false;
  if (["1", "true", "on"].includes(text)) return true;
  return Boolean(key) && text.split(",").some((entry) => entry.trim() === key);
}
