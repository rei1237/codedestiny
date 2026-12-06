/**
 * 꿀꿀 운세 브랜드 사실 정본. 2026-10-15 사용자 결정으로 공식 서비스명은 "꿀꿀 운세"다.
 *
 * 서비스 이름·운영자·캐릭터·공식 채널·과거 이름은 여기서만 정한다. 구조화 데이터
 * (lib/seo/siteSeo.ts, lib/structured-data.ts), 검색 엔티티(lib/seo/entity-registry.mjs),
 * 정적 셸 생성기(scripts/sync-legacy-static-to-public.mjs), llms.txt 생성기가 이 값을 읽는다.
 *
 * - "꿀꿀운세"는 붙여 쓴 별칭이다. 공식명 자리(title 접미사, og:site_name, WebSite.name 등)에 쓰지 않는다.
 * - 대표 이름은 "꿀꿀 운세" 하나다(2026-11-13 사용자 결정). 운영자 CODE DESTINY 는 서비스가 아니라 Organization 이름이다.
 *   다만 예전에 사이트 이름처럼 쓰인 "코드 데스티니"·"Code Destiny"로 찾는 사람이 같은 사이트임을 알 수 있게
 *   WebSite 별칭(service.alternateNames)에는 넣는다. 공식명 자리에는 쓰지 않는다.
 * - 과거 이름은 이력 설명에만 쓴다. 검색 신호(제목·사이트명·구조화 데이터 이름)에 다시 나오면 테스트가 실패한다.
 * - 등록 상호(legalName)는 lib/site-policy-config.js 의 BUSINESS_IDENTITY 가 정본이다. 여기서 복제하지 않는다.
 *
 * 값을 바꾸면 version 을 올리고 reviewedAt 을 갱신한다.
 * 브라우저·Next·Node 스크립트·API worker 가 모두 읽으므로 의존성 없는 ESM 으로 둔다.
 */

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

export const BRAND_FACTS = deepFreeze({
  version: 5,
  reviewedAt: "2026-12-06",
  service: {
    name: "꿀꿀 운세",
    // 첫 항목은 붙여 쓴 표기다(문구가 alternateNames[0] 을 읽는다). 뒤의 둘은 운영자 이름으로 찾는 검색용 별칭이다.
    alternateNames: ["꿀꿀운세", "코드 데스티니", "Code Destiny"],
    siteUrl: "https://code-destiny.com",
    homeUrl: "https://code-destiny.com/",
    appEntryPath: "/ggulggul/",
    summary: "CODE DESTINY가 운영하는 사주·명리학·자미두수·숙요점·베다점·서양 점성술·타로 운세 상담 서비스",
  },
  operator: {
    name: "CODE DESTINY",
    nameKo: "코드 데스티니",
    alternateNames: ["코드 데스티니", "Code Destiny", "코드데스티니", "CodeDestiny"],
  },
  characters: [
    { key: "yeoni", name: "꽃돼지 연이", role: "꿀꿀 운세의 안내 캐릭터" },
    { key: "neo", name: "네오", role: "대표 명리학자 박병하의 활동명" },
    // 2026-11-13 사용자 결정(2026-10-16 결정을 대체): 영냥이는 꿀꿀 운세 안의 상담가·상품 이름으로만 쓴다.
    // "운세보는 영냥이"·"사주보는 영냥이"는 설명 문장과 alternateName 에만 둔다. 사이트 별칭(service.alternateNames)에 넣지 않는다.
    {
      key: "yeongnyangi",
      name: "영냥이",
      serviceName: "영냥이 상담",
      alternateNames: ["운세보는 영냥이", "사주보는 영냥이", "사주보는 고양이 영냥이", "운세 보는 영냥이"],
      role: "꿀꿀 운세의 사주보는 고양이 상담 서비스",
      path: "/yeongnyangi/",
    },
  ],
  // 2026-12-06 사용자 결정: 꿀꿀 운세 안의 두 공간을 이렇게 부르고 가른다. 공식 서비스명(service.name)·URL·title·
  // description·구조화 데이터의 브랜드 이름은 바꾸지 않는다. 공간 호칭은 화면의 카드·안내 문장에만 쓴다.
  // - 왼쪽(꽃돼지 /ggulggul/) 공간의 호칭은 "연이의 꽃정원"이다. 큰 주제를 골라 한 권으로 읽는 곳.
  // - 영냥이(/yeongnyangi/)는 내 고민에 딱 맞는 세부 카테고리를 먼저 골라, 필요한 깊이만큼만 값을 내는 상담이다.
  //   가성비는 사실(시작 가격, 등급별 장 수, 추가 질문 수)로만 말한다. 다른 공간을 깎아내리는 비교·"최저가"는 쓰지 않는다.
  // - 영냥이의 이름 자리는 "영냥이"만 쓴다(2026-11-13 결정 유지). "운세보는 고양이"는 설명 문장에만 둔다.
  spaces: [
    { key: "yeoni", name: "연이의 꽃정원", path: "/ggulggul/", concept: "큰 주제를 골라 한 권으로 읽는 곳" },
    { key: "yeongnyangi", name: "영냥이", path: "/yeongnyangi/", concept: "세부 고민을 골라 필요한 깊이만큼만 묻는 상담" },
  ],
  // 운영자가 소유를 확인한 외부 프로필(2026-10-15). 순서는 푸터 렌더 순서다.
  sameAs: [
    { key: "youtube", url: "https://www.youtube.com/@CodeDestiny_Official" },
    { key: "threads", url: "https://www.threads.com/@codedestiny_official" },
    { key: "instagram", url: "https://www.instagram.com/codedestiny_official/" },
    { key: "naverBlog", url: "https://blog.naver.com/neosaju" },
    // 2026-10-31 공개 글과 기존 관리자 접근 권한으로 공식 운영을 확인했다.
    { key: "wordpress", url: "https://ggulggulinsights.wordpress.com/" },
    { key: "x", url: "https://x.com/sajuseongj97497" },
    // 2026-11-14 사용자 결정: 카카오톡 채널을 공식 외부 프로필로 선언한다. lib/marketing/kakao-crm.mjs 의 KAKAO_CHANNEL.url 과 같은 값이다(테스트가 지킨다).
    { key: "kakaoChannel", url: "https://pf.kakao.com/_GgxaGX" },
  ],
  formerNames: ["사주 달빛 정원", "사주 달빛정원", "꿀꿀 사주", "꿀꿀사주"],
  // 과거 이름과 글자가 겹치지만 현재 기능 이름이라 과거 이름으로 세지 않는다.
  protectedNames: ["나의 달빛 정원"],
  historyKo:
    "꿀꿀 운세는 이전에 ‘사주 달빛 정원’과 ‘꿀꿀 사주’라는 이름을 쓴 적이 있습니다. 지금 공식 서비스명은 ‘꿀꿀 운세’이고, 붙여 쓴 ‘꿀꿀운세’도 같은 서비스입니다.",
  // 운영자 확인 전에는 공개 사실로 쓰지 않는다.
  pendingConfirmation: [
    "네오가 1:1 상담을 새로 받는지",
    "콘텐츠 검수에서 사람이 확인하는 범위",
  ],
});

/** 과거 이름이 들어 있으면 그 이름들을 돌려준다. 보호된 현재 기능 이름은 먼저 지운다. */
export function findFormerBrandNames(text) {
  let value = String(text || "");
  for (const name of BRAND_FACTS.protectedNames) value = value.split(name).join("");
  return BRAND_FACTS.formerNames.filter((name) => value.includes(name));
}
