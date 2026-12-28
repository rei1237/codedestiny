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

// 옛 상담 목록(`/consultations/`)은 둘러보기의 상담 보기가 대신한다. 웹은 워커(public/_worker.js)가 301 로 먼저 옮기고,
// 워커가 없는 앱은 화면이 같은 규칙으로 옮긴다. 결제·로그인 복귀 값은 모두 지킨다.
// 앱 주소는 셸의 cd-explore-redirect 처럼 index.html 까지 적는다. 한 문자열로 적어야 앱 빌드의 주소 치환(build-mobile-app)이 index.html 을 또 붙이지 않는다.
export function consultListTarget(search = "", hash = "", app = false) {
  const params = new URLSearchParams(search);
  params.set("view", "consult");
  return `${app ? "/ggulggul/services/index.html" : "/ggulggul/services/"}?${params}${hash}`;
}
