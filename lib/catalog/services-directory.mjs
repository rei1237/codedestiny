// /ggulggul/ 푸터 디렉터리(색인 페이지로 가는 내부 링크 42개) 정본.
// 2026-12-28: 모든 화면 푸터의 접힌 링크 묶음을 없애면서, 둘러보기 카드가 없는 색인 페이지를 여기로 옮겼다(잃는 주소는 locale-footer.static.test.js 가 막는다).
// FLOW_V2 off: /ggulggul/ 홈 맨 아래 접힘 목록으로 그대로 렌더한다(renderFooterDirectory — 예전 템플릿 줄과 바이트 동일).
// FLOW_V2 on: 2026-12-19 확정 ③ 에 따라 전체 보기 페이지(/ggulggul/services/, app/ggulggul/services/page.tsx)로 옮겼다.
//             홈에는 색인 허브로 가는 그림 카드 9개만 웹툰 서가 옆에 남긴다(renderHomeHubCards). 전체 보기로 가는 버튼은 고민 타일 아래에 있다(lib/marketing/yehwa-home.mjs).
// 링크 문구는 셸 코어 사전 키(data-cd-trans)를 그대로 쓴다 — 새로 번역하지 않는다.
import { FLOW_V2 } from '../flow-v2/flags.mjs';

export const SERVICES_PAGE_PATH = '/ggulggul/services/';

/** @typedef {{ href: string, label: string, key?: string, id?: string, ariaLabel?: string, localizedRoute?: string }} DirectoryLink */
/** @type {ReadonlyArray<{ id: string, title: string, links: ReadonlyArray<DirectoryLink> }>} */
export const SERVICES_DIRECTORY = Object.freeze([
  Object.freeze({ id: 'methods', title: '운세 방식', links: Object.freeze([
    { href: '/saju/', label: '사주', key: 'home.nav.saju' },
    { href: '/tarot/', label: '타로', key: 'home.nav.tarot' },
    { href: '/tarot/mingri/', label: '명리학 타로' },
    { href: '/ziwei/', label: '자미두수', key: 'home.nav.ziwei' },
    { href: '/ziwei/chart/', label: '자미두수 12궁 명반' },
    { href: '/astrology/', label: '점성술', key: 'home.nav.astrology' },
    { href: '/sukuyo/', label: '숙요점', key: 'home.nav.sukuyo' },
    { href: '/vedic/', label: '베다점', key: 'home.nav.vedic' },
    { href: '/nakshatra/', label: '나크샤트라', key: 'home.nav.nakshatra' },
    { href: '/manse/', label: '만세력', key: 'home.homeGuide.linkManse' },
  ]) }),
  Object.freeze({ id: 'topics', title: '주제별 운세', links: Object.freeze([
    { href: '/compatibility/', label: '궁합', key: 'home.homeGuide.compatTitle' },
    { href: '/love/', label: '연애운', key: 'home.homeGuide.linkLove' },
    { href: '/dream/', label: '꿈해몽', key: 'home.homeGuide.linkDream' },
    { href: '/physiognomy/', label: '관상', key: 'home.homeGuide.linkPhysiognomy' },
    { href: '/consultation-samples/', label: '상담 결과 예시', id: 'homeExample' },
    { href: '/reviews/', label: '실시간 사용자 후기' },
    { href: '/fortune/', label: '띠·별자리 운세', key: 'home.homeGuide.linkFortuneHub' },
    { href: '/fortune/today/', label: '오늘의 띠·별자리 운세' },
    { href: '/fortune/tomorrow/', label: '내일의 띠·별자리 운세' },
    { href: '/fortune/weekly/', label: '이번 주 띠·별자리 운세' },
    { href: '/fortune/date/', label: '날짜별 띠 운세', key: 'home.overseasCopy.daily', ariaLabel: '최근 30일 띠별 날짜 운세' },
    { href: '/fortune/monthly/', label: '이번 달 운세' },
    { href: '/saju/monthly/2026-09/', label: '2026년 9월 일간별 운세', key: 'home.guideCopy.monthlyAria' },
    { href: '/oracle/ifa/', label: 'IFA 오라클' },
    { href: '/saju/crystals/', label: '사주 원석 추천' },
    { href: '/fortune-tea-house/', label: '운명 찻집 상담' },
    { href: '/insights/', label: '운세 인사이트', key: 'home.homeGuide.linkInsights' },
    { href: '/insights/fusion/', label: '초융합 운세 인사이트' },
  ]) }),
  Object.freeze({ id: 'stories', title: '이야기와 가이드', links: Object.freeze([
    { href: '/recipes/', label: '연이의 사주 요리법 · 무료 웹툰', key: 'home.homeGuide.linkRecipes' },
    { href: '/insights/famous-saju/', label: '연예인·인물 사주', key: 'home.homeGuide.linkFamous' },
    { href: '/guides/', label: '운세 가이드', key: 'home.homeGuide.linkGuideHub' },
    { href: '/guides/complete-guide-to-saju/', label: '사주 완전 가이드' },
    { href: '/guides/how-tarot-actually-works/', label: '타로 리딩은 어떻게 작동하나요' },
    { href: '/guides/understanding-your-destiny/', label: '운명 해석을 현실적으로 읽는 법' },
    { href: '/saju/guide/', label: '사주 입문 가이드', key: 'home.homeGuide.linkSajuGuide' },
    { href: '/tarot/guide/', label: '타로 가이드', key: 'home.homeGuide.linkTarotGuide' },
    { href: '/insights/ziwei-basics/', label: '자미두수 기초 가이드' },
    { href: '/insights/sukuyo-basics/', label: '숙요점 기초 가이드' },
    { href: '/contents/', label: '달빛 이야기 — 웹툰·라이트 노벨·음악' },
    { href: '/stories/', label: '연이의 운명 노벨', key: 'home.homeGuide.linkStories' },
    { href: '/world/', label: '캐릭터와 세계관' },
    { href: '/methodology/', label: '콘텐츠 방법론' },
    { href: '/yeongnyangi/', label: '영냥이 상담', key: 'sajuReading.catTitle', localizedRoute: 'yeongnyangi' },
  ]) }),
]);

const EMBLEM = '<span class="yh-directory-emblem" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 8c5-1 8 0 12 3 4-3 7-4 12-3v16c-4-1-8 0-12 3-4-3-8-4-12-3zM16 11v16"/><path d="M9 12l3 1m8 0 3-1"/></svg></span>';

function renderLink(link) {
  return `<a${link.id ? ` id="${link.id}"` : ''} href="${link.href}"`
    + (link.ariaLabel ? ` aria-label="${link.ariaLabel}"` : '')
    + (link.localizedRoute ? ` data-cd-localized-route="${link.localizedRoute}"` : '')
    + (link.key ? ` data-cd-trans="${link.key}"` : '')
    + `>${link.label}</a>`;
}

/** FLOW_V2 off 의 홈 푸터 디렉터리. 예전 templates/home-funnel.html 줄과 바이트 단위로 같다. */
export function renderFooterDirectory() {
  const groups = SERVICES_DIRECTORY.map((group) => `<div><h3>${group.title}</h3><div>${group.links.map(renderLink).join('')}</div></div>`).join('');
  return '<details class="yh-footer-directory"><summary>' + EMBLEM
    + '<strong id="cdhDirectoryTitle" data-cd-trans="home.simpleHome.directoryTitle">운세 콘텐츠 둘러보기</strong><span class="yh-directory-toggle" aria-hidden="true"></span></summary>'
    + `<nav class="cdh-directory" aria-labelledby="cdhDirectoryTitle">${groups}</nav></details>`;
}

// FLOW_V2 on 일 때 홈에 직접 남기는 색인 허브(2026-12-19 실측, verify:internal-link-depth MAX_HOPS=2).
// 디렉터리를 전체 보기로만 옮기면 /ggulggul/ → 전체 보기 → 허브 가 2홉이 되어 허브 하위 607개가 3~4홉으로 밀린다.
// 아래 9개는 하나라도 빼면 가드가 실패하는 최소 집합이다(/insights 128 · /fortune 196 · /stories 73 · /insights/famous-saju 66 …).
// 문구·번역 키는 SERVICES_DIRECTORY 의 같은 링크를 그대로 쓴다.
export const HOME_HUB_HREFS = Object.freeze([
  '/saju/', '/fortune/', '/saju/monthly/2026-09/', '/compatibility/', '/dream/',
  '/insights/', '/insights/famous-saju/', '/guides/', '/stories/',
]);

export function homeHubLinks() {
  const all = SERVICES_DIRECTORY.flatMap((group) => group.links);
  return HOME_HUB_HREFS.map((href) => {
    const link = all.find((item) => item.href === href);
    if (!link) throw new Error(`HOME_HUB_HREFS: ${href} 가 SERVICES_DIRECTORY 에 없다`);
    return link;
  });
}

// 카드 그림. 저장소에 있던 소개 그림만 쓰고, 같은 그림을 두 카드에 쓰지 않는다. 주소를 바꾸면 여기에도 짝을 맞춘다(빠지면 빌드가 멈춘다).
const HOME_HUB_IMAGES = Object.freeze({
  '/saju/': '/images/service-introductions/saju-320.webp',
  '/fortune/': '/images/service-introductions/today-hub-320.webp',
  '/saju/monthly/2026-09/': '/images/service-introductions/daily-fortune-320.webp',
  '/compatibility/': '/images/service-introductions/saju-compatibility-card-320.webp',
  '/dream/': '/images/service-introductions/dream-320.webp',
  '/insights/': '/images/service-introductions/manse-320.webp',
  '/insights/famous-saju/': '/images/service-introductions/famous-saju-320.webp',
  '/guides/': '/images/service-introductions/fortune-prompt-hub-320.webp',
  '/stories/': '/images/home/explore-v2/novel-320.webp',
});

/** FLOW_V2 on 의 홈 자리: 색인 허브로 바로 가는 작은 그림 카드 9개(HOME_HUB_HREFS). 번역 키는 글자만 든 span 에 단다. */
export function renderHomeHubCards() {
  const cards = homeHubLinks().map((link) => {
    const image = HOME_HUB_IMAGES[link.href];
    if (!image) throw new Error(`HOME_HUB_IMAGES: ${link.href} 의 그림이 없다`);
    return `<li><a class="gk-home-hubs__card" href="${link.href}"><img src="${image}" width="320" height="213" alt="" loading="lazy" decoding="async"><span`
      + (link.key ? ` data-cd-trans="${link.key}"` : '') + `>${link.label}</span></a></li>`;
  }).join('');
  return '<nav class="gk-home-hubs" id="homeServices" aria-labelledby="cdhDirectoryTitle"><h3 class="gk-home-stories__sub" id="cdhDirectoryTitle" data-cd-trans="home.simpleHome.directoryTitle">운세 콘텐츠 둘러보기</h3>'
    + `<ul class="gk-home-hubs__grid">${cards}</ul></nav>`;
}

export function renderHomeDirectorySlot({ enabled = FLOW_V2 } = {}) {
  return enabled ? renderHomeHubCards() : renderFooterDirectory();
}
