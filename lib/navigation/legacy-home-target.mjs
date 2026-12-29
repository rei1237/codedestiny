// Only functional legacy inputs leave the new home. Campaign attribution stays here.
export function legacyHomeTarget(search = "", hash = "") {
  const params = new URLSearchParams(search);
  const functional = [...params.keys()].some(key => !/^(utm_.+|gclid|gbraid|wbraid|fbclid|msclkid|ref|question|lang)$/.test(key));
  const legacyHash = hash && !["#home", "#readings", "#recommendations", "#room", "#questions"].includes(hash);
  return functional || legacyHash ? `/ggulggul/${search}${hash}` : null;
}

// 옛 전체 화면의 검색(`/#search`)과 놀이터(`/#play`)는 둘러보기가 대신한다.
export function exploreTarget(search = "", hash = "") {
  const pick = { "#search": ["focus", "search"], "#play": ["topic", "fun"] }[hash];
  const params = new URLSearchParams(search);
  if (!pick || params.get("question") || legacyHomeTarget(search, "")) return null;
  params.set(...pick);
  return `/ggulggul/services/?${params}`;
}
