import { markLiveGarden } from "./mark-live-garden.mjs";
import { renderReviewShell } from '../../js/public-reviews.mjs';
import { renderFlowV2Home } from '../../lib/catalog/render-flow-v2-home.mjs';
import { renderHomeDirectorySlot } from '../../lib/catalog/services-directory.mjs';
import { consultationStories, storyBenefits } from '../../lib/brand/consultation-stories.mjs';
import { moonlightVideo } from '../../lib/marketing/moonlight-video.mjs';
import { renderPassBenefits, passBenefitOffers, passPeriodValue } from '../../lib/marketing/pass-benefits.mjs';
import lightFortunes from '../../lib/payment/light-fortunes.generated.json' with { type: 'json' };
import { JSDOM } from 'jsdom';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { CURRENT_PASS_PLANS, CURRENT_PASS_POLICY_VERSION } from '../../lib/payment/pass-policy.js';
import { FEATURE_KEY_PRICE_TABLE, UNLOCK_PRODUCT_BY_FEATURE_KEY } from '../../worker/lib/paid-feature-registry.js';
import { assertFeatureEnabled } from '../../worker/lib/billing-feature-registry.js';
import { renderNeoEmailHomeEntry } from '../../lib/brand/neo-email-home-entry.mjs';
import { CONSULTATION_MASTERS } from '../../lib/marketing/consultation-discovery.mjs';
import { renderConsultationMethodGuide } from '../../lib/brand/consultation-methods.mjs';

import { brandCopy } from '../../lib/seo/brand-copy.mjs';
import { renderQuestionShelf, shelfText } from '../../lib/catalog/render-question-shelf.mjs';
import { renderYehwaHome, renderHomeCategoryMap, renderSituationCards, renderLightSajuAndMasters, renderHomeCategorySections, renderCatalogChips, renderCatalogSkeleton } from '../../lib/marketing/yehwa-home.mjs';
import { renderTrustBar, renderCompareSection } from '../../lib/marketing/home-trust-compare.mjs';
import { renderHomeConsultationPicker } from '../../lib/marketing/home-consultation-picker.mjs';
import { renderStoryLibrary } from '../../lib/marketing/home-story-library.mjs';
import { chatQuestionFeatureKey } from '../../lib/fortune/chat-products.js';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
import { renderFreePromoShellBanner } from '../../lib/marketing/free-promo-shell.mjs';
import { popularTop5SkeletonHtml, POPULAR_TOP5_ENABLED, POPULAR_TOP5_HOME_BODY_ENABLED, POPULAR_TOP5_CURATED_TITLE } from '../../js/core/popular-top5.mjs';

const campaignDisplayTime = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1;
const original = readFileSync('index.html', 'utf8');
// 인기 TOP5 자리·스켈레톤을 미리 그린다(2026-11-22 즉시 표시·CLS 방지). 채우기는 js/core/yehwa-home.mjs → popular-top5.mjs.
const popularTop5ShellHtml = () => POPULAR_TOP5_ENABLED ? '<link rel="stylesheet" href="/styles/popular-top5.css?v=build-000000000000"><section class="cd-pop5" data-cd-pop5-shell data-cd-no-trans data-cd-korean-only aria-label="' + POPULAR_TOP5_CURATED_TITLE + '">' + popularTop5SkeletonHtml() + '</section>' : '';
// 본문 자리(2026-11-24 "두 홈 모두 복귀"). 스타일 link 는 문서에서 먼저 나오는 '모든 운세' 시트 자리의 것을 함께 쓴다.
const popularTop5BodyHtml = () => POPULAR_TOP5_ENABLED && POPULAR_TOP5_HOME_BODY_ENABLED ? '<section class="cd-pop5" data-cd-pop5-shell="ggulggul-home" data-cd-no-trans data-cd-korean-only aria-label="' + POPULAR_TOP5_CURATED_TITLE + '">' + popularTop5SkeletonHtml() + '</section>' : '';
const vars = {mvSrc720:moonlightVideo.src720,mvSrc1080:moonlightVideo.src1080,mvCaptions:moonlightVideo.captions};
vars.popularRanking = popularTop5ShellHtml();
vars.consultationMethods = renderConsultationMethodGuide('ggul-consultation-methods');

// 가벼운 체험만 선별한다. 승인된 무료 키는 무료 정책을, 나머지 유료 표시는 서버 상품 정본을 따른다.
const LIGHT_FORTUNES = [
  { name: '포춘 피쉬', href: '/fortune-teller-fish.html', image: '/images/mini-games/fortune-fish-320.webp', desc: '작은 금붕어의 몸짓으로 오늘의 기분 읽기' },
  { name: '오미쿠지', href: '/emoi_omikuji_v2.html', image: '/images/mini-games/omikuji-320.webp', desc: '제비통에서 꺼내 보는 오늘의 한 장' },
  { name: '심리테스트', href: '/psychotest/', image: '/images/mini-games/psychotest-320.webp', desc: '나는 어떤 타입일까? 친구와 성향 비교하기' },
  { name: '영국 홍차점', href: '/oracle/royal-tea/', image: '/images/service-introductions/royal-tea-oracle-v3-320.webp', desc: '찻잎이 남긴 모양에서 찾는 오늘의 힌트', key: 'royal-tea-oracle' },
  { name: '운명의 꽃', href: '/flower/', image: '/images/service-introductions/destiny-flower-320.webp', desc: '나의 기질을 닮은 꽃과 색을 카드에 담기', key: 'flower-fc' },
  { name: '최애운명', href: '/saju/destiny-bias/', image: '/images/service-introductions/bias-destiny-320.webp', desc: '최애와 나의 케미를 포토카드로 만나기', key: 'destiny-bias-analyze' },
];
vars.lightFortunes = LIGHT_FORTUNES.map(item => {
  const free = !item.key || isFreeFortuneFeatureKey(item.key, campaignDisplayTime);
  const product = !free && (FEATURE_KEY_PRICE_TABLE[item.key] || UNLOCK_PRODUCT_BY_FEATURE_KEY[item.key]);
  if (!free && (!Number.isSafeInteger(product?.amountKRW) || product.amountKRW <= 0)) throw new Error('Missing light fortune price: ' + item.key);
  const price = product ? (product.accessModel === 'unlock' ? '해금 ' : '1회 ') + product.amountKRW.toLocaleString('ko-KR') + '원' : '무료';
  return '<a class="cdh-light__item" href="' + item.href + '"><img src="' + item.image + '" width="160" height="100" loading="lazy" decoding="async" alt=""><span class="cdh-light__copy"><strong>' + item.name + '</strong><span>' + item.desc + '</span><small' + (!free ? ' data-cd-play-price data-cd-play-feature="' + item.key + '" data-cd-play-kind="' + (product.accessModel === 'unlock' ? 'unlock' : 'perUse') + '" data-cd-price-key="' + item.key + '" data-price-krw="' + product.amountKRW + '"' : (item.key ? ' data-cd-promo-key="' + item.key + '"' : '') + ' data-cd-price-free="true"') + '>' + price + '</small></span></a>';
}).join('');

const introductionArt = JSON.parse(readFileSync('lib/marketing/service-introduction-art.json', 'utf8'));

// 2026-10-17 "직관성": 홈은 대표 상담 덱·무료 여섯 체계·1:1 상담·이용권·뮤직비디오를 조립한다. 예전 홈 섹션(고민 칩·탐색기·오늘 허브 등)은
// 모두 생성 영역 안에만 있었으므로 영역을 갈아끼우면 함께 빠진다 — 기능 페이지와 URL 은 그대로다.
// 무료로 먼저 — 여섯 체계. 모두 레지스트리의 '무료 시작' 항목이고 액션도 레지스트리에서 읽는다(오늘의 운세는 전체 운세 시트에 남긴다).
const registryWindow = {};
runInNewContext(readFileSync('js/core/service-registry.js', 'utf8'), { window: registryWindow });
writeFileSync('lib/marketing/yehwa-home.generated.json', JSON.stringify(registryWindow.__cdServiceRegistry, null, 2) + '\n');
const FREE_CARDS = [
  { id: 'saju', key: 'freeSaju', title: '무료 만세력', noteKo: '생년월일로 바로 보기', attrs: 'data-cdh-free ' },
  { id: 'tarot', key: 'freeTarot', title: '타로', noteKo: '카드 한 장으로 가볍게' },
  { id: 'ziwei', key: 'freeZiwei', title: '자미두수', noteKo: '12궁 명반 보기' },
  { id: 'sukuyo', key: 'freeSukuyo', title: '숙요점', noteKo: '나의 본명숙 찾기' },
  { id: 'vedic', key: 'freeVedic', title: '베다점', noteKo: '라그나·나크샤트라 보기' },
  { id: 'astrology', key: 'freeAstro', title: '점성술', noteKo: '출생차트 행성 배치' },
].map(card => {
  const service = registryWindow.__cdServiceRegistry.find(item => item.id === card.id);
  if (service?.price !== '무료 시작' || !service.action) throw new Error('Free home card must retain its catalog free entry: ' + card.id);
  return { attrs: '', ...card, action: service.action };
});
vars.quick = `<section id="cdQuickServices" class="cdh-free__grid" aria-labelledby="cdhFreeTitle" data-cd-funnel-section="quick_services" data-marker="cd-quick-services-free-v20261017b">${FREE_CARDS.map(card => `<a class="cdh-free-card" ${card.attrs}href="/?action=${card.action}" data-action="${card.action}" data-cd-service-id="${card.id}"><span class="cdh-free-card__medal" aria-hidden="true"><img src="/images/service-introductions/${card.id}-320.webp" width="160" height="160" alt="" loading="lazy" decoding="async"></span><span class="cdh-free-card__copy"><strong data-cd-trans="home.simpleHome.${card.key}">${card.title}</strong><small data-cd-trans="home.simpleHome.${card.key}Note">${card.noteKo}</small></span><span class="cdh-free-card__seal" data-cd-trans="freePromo.tileBadge">기간 한정 무료</span></a>`).join('')}</section>`;

// 1:1 상담 — 연이 대화 상담(1회 5,000원)과 네오 이메일 상담. e76391603 에서 홈에서 빠졌던 두 입구를 다시 둔다.
const chatPrice = Number(FEATURE_KEY_PRICE_TABLE['fortune-chat-consultation']?.amountKRW);
if (chatPrice !== 5000) throw new Error('Yeoni chat home door copy says 1회 5,000원; registry amount changed: ' + chatPrice);
vars.neoEmailConsultation = renderNeoEmailHomeEntry();
// 영냥이 메인 배너(2026-10-18 복구) — 생선 등급 가격은 registry 값을 그대로 쓴다.
for (const fish of ['mackerel', 'salmon', 'flounder', 'tuna']) {
  const featureKey = `yeongnyangi-saju-${fish}`;
  const price = FEATURE_KEY_PRICE_TABLE[featureKey]?.amountKRW;
  if (!Number.isSafeInteger(price) || price <= 0) throw new Error(`Missing Yeongnyangi home price: ${featureKey}`);
  vars[`yeongnyangi${fish[0].toUpperCase()}${fish.slice(1)}Price`] = price.toLocaleString('ko-KR');
}

// 초융합의 기존 소개·구성은 유지하고, 전문가 초상만 개별 상담 입구로 연결한다.
// 마스터 배정은 components/fortune/master-profiles.ts productMasters.fusion(결과 화면 화자)과 같다.
const won = value => Number(value).toLocaleString('ko-KR') + '원';
const FUSION_MASTERS = [
  { id: 'neo', role: '사주 · 재물 · 일' },
  { id: 'yeoni', role: '타로 · 연애' },
  { id: 'hanbi', role: '숙요 · 결혼 · 관계' },
  { id: 'yun', role: '점성술 · 시기 · 건강' },
  { id: 'musung', role: '자미두수 · 성향' },
].map(({ id, role }) => ({ ...CONSULTATION_MASTERS.find(master => master.id === id), role }));
const FUSION_SYSTEMS = ['사주', '자미두수', '숙요', '베다', '점성술', '타로'];
const FUSION_AREAS = ['타고난 성향', '인생의 시기', '연애', '결혼', '재물', '직업', '건강', '인간관계'];
// Preserve old fragment targets without a second visible standalone entry.
vars.fusionSignature = '<span id="cdhFusionSignature" aria-hidden="true"></span>';
// 다른 재밌는 운세 — 질문 카테고리(2026-10-17 복구). e76391603 에서 빠진 #cdConcernPick 을 데이터로 다시 그린다.
// DOM 계약(카드·패널·질문 링크 속성)과 home.concernPick.* i18n 키는 예전 그대로 — index.html 의 토글 스크립트·계측(analytics.js)을 재사용한다.
// 카테고리마다 핵심 질문 셋, 보조 링크는 무료인 것만 남긴다. price 는 i18n 가격 키(w5000 / from5000 / free)이고 레지스트리 금액과 대조한다.
const QUESTION_MASTER = {
  yeoni: '/images/master-profiles/avatars/yeoni.webp', neo: '/images/master-profiles/avatars/neo.webp', yun: '/images/master-profiles/avatars/yun.webp',
  hanbi: '/images/master-profiles/avatars/hanbi.webp', musung: '/images/master-profiles/avatars/musung.webp', master: '/images/master-profiles/avatars/master.webp',
  yeongnyangi: '/assets/yeongnyangi/original/avatar.webp',
};
const QUESTION_CATEGORIES = [
  { id: 'love', label: '사랑', chip: '그 사람의 마음 · 내 다음 연애', img: '/images/home-questions/love', questions: [
    { id: 'loveMind', href: '/tarot/mindscan/', key: 'tarot-mindscan', master: 'yeoni', t: '그 사람의 말과 행동, 왜 다를까?', b: '말과 행동 사이 타로', price: 'w5000' },
    { id: 'loveStatus', href: '/tarot/love/', key: 'tarot-love-relationship', master: 'yeoni', t: '우리는 지금 어떤 사이일까?', b: '타로 · 우리는 무슨 사이?', price: 'w5000' },
    { id: 'loveNext', href: '/master-love-codex/', key: 'master-love-codex', master: 'master', t: '내 다음 연애는 언제 시작될까?', b: '사주 · 마스터 인연의 서', price: 'from30000' },
  ] },
  { id: 'reunion', label: '재회', chip: '다시 만날 가능성', img: '/images/home-questions/reunion', questions: [
    { id: 'reunionAgain', href: '/tarot/reunion/', key: 'tarot-reunion-reading', master: 'yeoni', t: '우리, 다시 만날 수 있을까?', b: '재회운 타로', price: 'w5000' },
    { id: 'reunionContact', href: '/yeongnyangi/?question=reconnect#questions', key: 'yeongnyangi-tarot-mackerel', master: 'yeongnyangi', t: '다시 연락해도 될까, 기다려야 할까?', b: '영냥이 · 타로', price: 'from10000' },
    { id: 'reunionClosure', href: '/fortune-tea-house/', key: 'fortune-tea-house-tarot-consultation', master: 'yeoni', t: '이 마음, 어떻게 정리하면 좋을까?', b: '타로·사주 · 운명의 찻집', price: 'from5000' },
  ] },
  { id: 'marriage', label: '결혼', chip: '결혼할 사람', img: '/images/home-questions/marriage', questions: [
    { id: 'marriagePartner', href: '/yeongnyangi/?question=partner#questions', key: 'yeongnyangi-saju-mackerel', master: 'yeongnyangi', t: '나는 어떤 사람과 결혼하게 될까?', b: '영냥이 · 사주', price: 'from10000' },
    { id: 'marriageDate', href: '/nakshatra/muhurta/', key: 'nakshatra-muhurta', master: 'yun', t: '이 일, 언제 하면 좋을까?', b: '인도 점성술 · 택일 무후르타', price: 'w5000' },
  ] },
  { id: 'money', label: '돈', chip: '돈이 풀리는 때', img: '/assets/yeongnyangi/scenes/wealth', questions: [
    { id: 'moneyWhen', href: '/yeongnyangi/?question=money#questions', key: 'yeongnyangi-saju-salmon', master: 'yeongnyangi', t: '내 돈은 언제부터 풀릴까?', b: '영냥이 · 사주', price: 'from15000' },
    { id: 'moneyWay', href: '/ziwei/chart/', master: 'musung', t: '나에게 맞는 돈 버는 방식은 뭘까?', b: '자미두수 명반', price: 'free' },
    { id: 'moneyMonth', href: '/tarot/year/', key: 'tarot-year-fortune', master: 'yeoni', t: '돈이 모이는 달을 미리 알 수 있을까?', b: '타로 · 십이지신 천운 타로', price: 'w5000' },
  ] },
  { id: 'career', label: '일', chip: '이직해도 될까', img: '/assets/yeongnyangi/scenes/work', questions: [
    { id: 'careerMove', href: '/tarot-ijik.html', key: 'tarot-ijik', master: 'yeoni', t: '지금 이직해도 괜찮을까?', b: '타로 · 이직 운명의 카드', price: 'w5000' },
    { id: 'careerFit', href: '/yeongnyangi/?question=career-astrology#questions', key: 'yeongnyangi-astrology-salmon', master: 'yeongnyangi', t: '나에게 맞는 일은 따로 있을까?', b: '영냥이 · 점성술', price: 'from15000' },
    { id: 'careerTurn', href: '/destiny-compass/', key: 'destiny-compass-life-voyage', master: 'neo', t: '지금 방향을 바꿔도 될까?', b: '4체계 · 운명의 나침반', price: 'w5000' },
  ] },
  { id: 'future', label: '미래', chip: '내 인생의 황금기 · 올해 가장 중요한 일', img: '/assets/yeongnyangi/scenes/journey', questions: [
    { id: 'futurePrime', href: '/life-book-ai/', key: 'life-book-ai-consultation', master: 'yun', t: '내 인생의 황금기는 언제일까?', b: '사주 대운 · 인생의 책', price: 'w30000' },
    { id: 'futureYear', href: '/new-year-ai-consultation/', key: 'new-year-ai-consultation', master: 'neo', t: '올해 나에게 가장 중요한 일은 뭘까?', b: '사주 · 신년운세', price: 'w30000' },
    { id: 'futureCross', href: '/fusion-fortune/?from=home_question', key: 'fusion-fortune-consultation', master: 'musung', fusion: true, t: '운세마다 말이 다를 때, 무엇을 따를까?', b: '6체계 교차 · 초융합 심층 리딩', price: 'w50000' },
  ] },
  { id: 'self', label: '나 자신', chip: '나는 왜 같은 선택을 반복할까?', img: '/assets/yeongnyangi/scenes/self', questions: [
    { id: 'selfRepeat', href: '/yeongnyangi/readings/saju/', key: 'yeongnyangi-saju-mackerel', master: 'yeongnyangi', t: '나는 왜 같은 선택을 반복할까?', b: '영냥이 · 사주', price: 'from10000' },
    { id: 'selfStrength', href: '/saju/animal-destiny/', key: 'animal-destiny-unlock', master: 'neo', t: '남들이 모르는 내 강점은 뭘까?', b: '사주 · 십이운성 동물점', price: 'w7000', alt: { href: '/human-design/', name: '휴먼 디자인' } },
    { id: 'selfGrain', href: '/?action=cdOneStepFreeSajuEntry', master: 'neo', t: '나는 어떤 결의 사람일까?', b: '사주팔자', price: 'free' },
  ] },
  { id: 'people', label: '인간관계', chip: '가까워질수록 왜 지칠까?', img: '/images/home-questions/people', questions: [
    { id: 'peopleTired', href: '/yeongnyangi/readings/sukuyo/', key: 'yeongnyangi-sukuyo-mackerel', master: 'yeongnyangi', t: '가까워질수록 왜 지칠까?', b: '영냥이 · 숙요', price: 'from10000', alt: { href: '/index.html?action=openSukuyoModal', name: '숙요점' } },
    { id: 'peopleMatch', href: '/nakshatra/compat/', key: 'nakshatra-compat', master: 'hanbi', t: '그 사람과 나, 어떤 궁합일까?', b: '인도 점성술·숙요 · 동서 통합 궁합', price: 'w5000' },
    { id: 'peopleDistance', href: '/fortune-chat/', key: 'fortune-chat-consultation', master: 'yeoni', t: '이 관계, 거리를 둬야 할까?', b: '대화형 운명 상담', price: 'w5000' },
  ] },
];
const questionPriceLabel = price => {
  if (price === 'free') return '무료';
  const [, from, amount] = price.match(/^(w|from)(\d+)$/);
  return won(amount) + (from === 'from' ? '부터' : '');
};
for (const question of QUESTION_CATEGORIES.flatMap(category => category.questions)) {
  if (!QUESTION_MASTER[question.master]) throw new Error('Unknown question master: ' + question.id);
  if (question.price === 'free') { if (question.key) throw new Error('Free home question must not carry a paid feature key: ' + question.id); continue; }
  // Free access overrides historical registry amounts kept for purchase reconciliation.
  if (isFreeFortuneFeatureKey(question.key, campaignDisplayTime)) { question.price = 'free'; continue; }
  const amount = Number(FEATURE_KEY_PRICE_TABLE[question.key]?.amountKRW);
  if (amount !== Number(question.price.replace(/\D/g, ''))) throw new Error(`Home question ${question.id} says ${question.price}; registry amount for ${question.key} is ${amount}`);
}
// 덱 순서가 곧 강약이다. 대표 상담 3종(연애 비책·신년운세·인생의 책)을 Ⅰ–Ⅲ 첫 줄에 두고, 네오·연이·마스터 상담이 뒤를 잇는다.
const storySlugByProduct = {'love-secret-ai':'love-secret','new-year-ai':'new-year','life-book-ai':'life-book','neo-operation-room':'neo','fortune-tea-house':'tea','master-love-codex':'codex'};
const signatureProducts = [
  {
    id: 'heukwol', href: '/heukwol/', title: '흑월의 경고',
    question: '해를 고르면 열두 달 중 언제 조심하고 뭘 준비할지 미리 알려줘요',
    popupCopy: '해를 고르면 열두 달 중 언제 조심하고 뭘 준비할지 미리 알려줘요',
    featureKey: 'heukwol-warning-consultation', cta: '내가 주의할 시기 보기',
    resultFormat: '사주 × 자미두수 · 월별 흐름과 대응 조언'
  },
  {
    id: 'love-secret-ai',
    className: 'love',
    href: '/love-secret-ai/',
    title: '연애 비책',
    popupCopy: '내가 사랑을 표현하는 방식을 사주로 읽어요. 상대의 생년월일을 더하면 두 사람의 궁합도 함께 살펴봐요.',
    image: '/images/home/love-secret-masters-v1-1200.webp',
    imageSrcset: '/images/home/love-secret-masters-v1-600.webp 600w, /images/home/love-secret-masters-v1-1200.webp 1200w',
    imageAlt: '달빛 찻집에서 찻잔을 든 연이와 관계 장부를 곁에 둔 서한비',
    featureKey: 'love-secret-ai-consultation',
    master: { caption: '공동 마스터', names: '연이 · 서한비', avatars: ['yeoni-love', 'hanbi-love'] },
    cta: '연애 비책 시작하기',
  },
  {
    id: 'new-year-ai',
    className: 'year',
    href: '/new-year-ai-consultation/',
    title: '신년운세',
    question: '올해 판세는 내가 먼저 읽는다. 어디서 밀고, 언제 멈출까?',
    popupCopy: '올해 어디서 밀고 언제 멈출지, 시기별 판세와 행동 기준을 정리해요.',
    image: '/images/home/new-year-neo-v1-1200.webp',
    imageSrcset: '/images/home/new-year-neo-v1-600.webp 600w, /images/home/new-year-neo-v1-1200.webp 1200w',
    imageAlt: '새해 첫 해가 드는 작전실에서 열두 달 작전판을 짚는 네오와 백사자',
    featureKey: 'new-year-ai-consultation',
    master: { caption: '마스터', names: '네오', avatars: ['neo-new-year'] },
    cta: '신년운세 받기',
  },
  {
    id: 'life-book-ai',
    className: 'life',
    href: '/life-book-ai/',
    title: '인생의 책',
    question: '당신의 인생, 첫 장부터 읽어 드릴게요.',
    popupCopy: '타고난 기질과 인생의 큰 흐름을 한 권의 이야기처럼 읽어 드려요.',
    image: '/images/home/life-book-yun-v2-1200.webp',
    imageSrcset: '/images/home/life-book-yun-v2-600.webp 600w, /images/home/life-book-yun-v2-1200.webp 1200w',
    imageAlt: '달빛 서고에서 빛이 오르는 녹색 인생의 책을 펼친 윤달과 흰 고양이',
    featureKey: 'life-book-ai-consultation',
    master: { caption: '마스터', names: '윤달', avatars: ['yun-life-book'] },
    cta: '인생의 책 펼치기',
  },
  {
    id: 'neo-operation-room',
    className: 'neo',
    href: '/neo-operation-room/',
    title: '네오의 팩폭 전략실',
    question: '고민은 충분히 했다. 이제 무엇부터 바꿀까?',
    popupCopy: '고민을 정리하고 지금 실행할 작전을 현실적으로 세워보세요.',
    image: '/images/feature-details/neo-operation-room-hero-v2-textless.webp',
    imageAlt: '달빛 전략실에서 선택의 판세를 정리하는 네오',
    featureKey: 'neo-operation-room-consultation',
    master: { caption: '마스터', names: '네오', avatars: ['neo'] },
    cta: '전략실 입장하기',
  },
  {
    id: 'fortune-tea-house',
    className: 'tea',
    href: '/fortune-tea-house/',
    title: '연이의 운명 찻집',
    question: '재회부터 사업까지, 어떤 선택이 고민인가요?',
    popupCopy: '재회부터 사업까지, 마음에 걸린 선택을 연이와 차분히 풀어보세요.',
    image: '/images/home/yeoni-tea-together-v1-1200.webp',
    imageAlt: '한복 입은 연이와 꽃돼지가 함께 차를 건네는 운명의 찻집',
    featureKey: 'fortune-tea-house-tarot-consultation',
    master: { caption: '마스터', names: '연이', avatars: ['yeoni'] },
    cta: '운명 찻집 들어가기',
  },
  {
    id: 'master-love-codex',
    className: 'master',
    href: '/master-love-codex/',
    title: '마스터 인연의 서',
    question: '사람은 바뀌는데, 연애의 고민은 왜 비슷할까?',
    popupCopy: '비슷한 연애 고민이 반복되는 이유를 나의 인연 패턴부터 읽어보세요.',
    image: '/images/feature-details/master-love-codex-hero-v3.webp',
    imageAlt: '달빛 아래 인연의 지도를 펼쳐 보는 마스터 인연의 서',
    featureKey: 'master-love-codex',
    master: { caption: '인연의 서', names: '마스터', avatars: ['master'] },
    priceSuffix: '~',
    cta: '인연의 서 펼치기',
  },
  {
    id: 'fusion-fortune', href: '/fusion-fortune/?from=home_signature', title: '초융합 운세',
    question: '다섯 마스터가 여섯 체계로 교차해 읽는 한 권. 타고난 성향부터 시기·연애·결혼·재물까지 영역별로 짚어 드려요.',
    popupCopy: '다섯 마스터가 사주·자미두수·숙요·베다·점성술·타로를 교차해 읽어요.',
    featureKey: 'fusion-fortune-consultation', cta: '상담 살펴보기',
    resultFormat: '여섯 체계의 개별 해석 · 겹치는 흐름과 다른 관점 · 생활 영역별 실천 방향'
  },
];
for (const product of signatureProducts) {
  if (storySlugByProduct[product.id]) product.question = consultationStories[storySlugByProduct[product.id]].lead;
  const art = introductionArt[product.id];
  if (!art) throw new Error(`Missing introduction artwork: ${product.id}`);
  product.image = art.image.replace('.webp', '-640.webp');
  const entry = registryWindow.__cdServiceRegistry.find(item => item.id === product.id);
  product.imageSrcset = entry?.imageSrcset || `${art.cardImage} 320w, ${product.image} 640w, ${art.image} 1536w`;
  product.imageAlt = art.alt;
  if (entry?.priceFrom) product.priceSuffix = '부터';
}
const signaturePrice = (featureKey, suffix = '') => {
  const amount = FEATURE_KEY_PRICE_TABLE[featureKey]?.amountKRW;
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error(`Missing signature consultation price: ${featureKey}`);
  return `${amount.toLocaleString('ko-KR')}원${suffix}`;
};
// Keep the established consultation entries; the shared picker owns layout.
const introCards = [
  { id: 'fortune-chat', href: '/fortune-chat/?character=yeoni', title: '연이와 대화하기', desc: '말로 풀어놓고 싶은 고민을 연이와 차근차근 살펴봐요.', image: '/images/service-introductions/fortune-chat-yeoni.webp', action: '연이와 상담하기' },
  { id: 'yeongnyangi-question', href: '/yeongnyangi/', title: '영냥이 고민 상담', desc: '연애·일·돈 고민을 남기면, 질문에 맞춘 AI 운세 해석과 행동 조언을 받아요.', image: '/images/service-introductions/yeongnyangi-question-v2-640.webp', action: '영냥이에게 물어보기' },
];
// 달빛 이야기는 대표 상담이 아니라 MV 아래 슬롯({{moonStories}})에 둔다.
vars.moonStories = readFileSync("templates/home-moon-stories.html", "utf8").replace("{{webtoonShelf}}", renderStoryLibrary());
const picker = renderHomeConsultationPicker({
  concernComparisonHtml: readFileSync("templates/home-concern-comparison.html", "utf8").replace("{{neoEmailConsultation}}", vars.neoEmailConsultation),
  catalog: registryWindow.__cdServiceRegistry,
  basicIds: FREE_CARDS.map(card => card.id),
  products: signatureProducts.map(product => ({...product, priceLabel:signaturePrice(product.featureKey, product.priceSuffix), resultFormat:product.resultFormat || storyBenefits[storySlugByProduct[product.id]].join(' · ')})),
  intros: introCards.map(card => card.id === 'yeongnyangi-question' ? {...card, featureKey:chatQuestionFeatureKey('mackerel'), priceLabel:signaturePrice(chatQuestionFeatureKey('mackerel'), '부터'), priceSuffix:'부터'} : card),
  categories: QUESTION_CATEGORIES.map(category => ({...category, questions:category.questions.map(question => ({...question, priceLabel:questionPriceLabel(question.price)}))})),
});

// 2026-12-11 홈 재구성(설계 B): 대표 상담(6)·카테고리 섹션(8)·이야기 웹툰 레일(9)을 템플릿 자리로 나눠 싣는다.
vars.featured = '<div class="cdh-slot" id="cdhFeatured"><div id="cdhSignatureSlot"><span id="homeSignature"></span>' + picker.featured + '</div></div>';
vars.basicStories = picker.basicStories;
// 6단계 카탈로그(설계 C): 칩 내비·스켈레톤, 그리고 홈에서 옮겨 온 고민별 상담 접힘(#homeConcerns·#cdConcernPick).
vars.concernsFold = picker.concerns;
vars.catalogChips = renderCatalogChips();
vars.catalogSkeleton = renderCatalogSkeleton();
// FLOW_V2 STEP 2 홈 상품 그리드. 플래그 off 면 빈 문자열이라 기존 홈과 같다.
vars.flowV2Home = renderFlowV2Home({ registry: registryWindow.__cdServiceRegistry });
// 푸터 디렉터리 25링크. FLOW_V2 on 이면 /ggulggul/services/ 로 옮기고 홈에는 그 링크만 둔다.
// 카탈로그 런타임(home-service-finder.js)이 읽는 카테고리 정본 JSON. 화면 구역이 아니라 '모든 운세' 창 바로 뒤에 둔다.
vars.homeCategoryMap = renderHomeCategoryMap();
vars.footerDirectory = renderHomeDirectorySlot();
// 카드 이름 번역 키(home.svcName.<id>). 이미 home.gk.svcName.* 로 옮겨지는 이름(CMS 편집 표식 대상)은 그 키를 그대로 쓰도록 뺀다.
const koHome = JSON.parse(readFileSync(new URL('../../public/i18n/ko.json', import.meta.url), 'utf8')).home || {};
const gkCardNames = new Set(Object.values(koHome.gk?.svcName || {}));
const serviceNames = Object.fromEntries(Object.entries(koHome.svcName || {}).filter(([, name]) => !gkCardNames.has(name)));
vars.categorySections = renderHomeCategorySections(registryWindow.__cdServiceRegistry, { questionCategories: QUESTION_CATEGORIES, serviceNames });

// Mark the new comparison copy through the existing native locale contract.
// Amounts and tier names remain derived from the shared purchase registry.
function localizedPassBenefits() {
  const copy = JSON.parse(readFileSync('i18n/authored/homeOverseas-09.json', 'utf8'));
  const labels = new Map(Object.entries(copy).filter(([, value]) => !value.ko.includes('{')).map(([key, value]) => [value.ko, { key }]));
  const add = (key, values) => labels.set(copy[key].ko.replace(/\{(\w+)\}/g, (_, name) => values[name]), { key, values });
  const lightCount = String(lightFortunes.count);
  add('home.benefitsCopy.lightBanner', { count: lightCount });
  for (const phase of [lightFortunes, lightFortunes.afterPromo]) {
    add('home.benefitsCopy.lightLine', { count: lightCount, free: String(phase.freeCount) });
    add('home.benefitsCopy.lightWorth', { amount: phase.paidValueKRW.toLocaleString('ko-KR') });
  }
  add('home.benefitsCopy.lightListTitle', { count: lightCount });
  const cutoff = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
  for (const offer of [...passBenefitOffers('honey', cutoff - 1), ...passBenefitOffers('honey', cutoff)]) {
    add('home.benefitsCopy.consultAmount', { amount: offer.consultLimit.toLocaleString('ko-KR') });
    if (!offer.family) add('home.benefitsCopy.consultCap', { amount: offer.cap.toLocaleString('ko-KR') });
    if (!offer.family) add('home.benefitsCopy.signatureLimit', { amount: offer.cap.toLocaleString('ko-KR') });
    add('home.benefitsCopy.percent', { amount: String(Math.floor((1 - offer.price / offer.value) * 100)) });
    add('home.benefitsCopy.saving', { amount: (offer.value - offer.price).toLocaleString('ko-KR') });
    if (!offer.family) add('home.benefitsCopy.cap', { amount: offer.cap.toLocaleString('ko-KR') });
    const nameKey = 'home.overseasCopy.pass' + offer.id[0].toUpperCase() + offer.id.slice(1);
    labels.set(offer.name + ' 이용권 확인하기', { key: 'home.benefitsCopy.cta', values: { name: '@' + nameKey } });
  }
  const dom = new JSDOM(renderPassBenefits('honey', 'ggul-honey-pass', { host: 'ggulggul' }));
  try {
    const walker = dom.window.document.createTreeWalker(dom.window.document.body, dom.window.NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.textContent.trim(), entry = labels.get(text);
      if (!entry) continue;
      if (node.parentElement.childNodes.length === 1) {
        node.parentElement.setAttribute('data-cd-trans', entry.key);
        if (entry.values) node.parentElement.setAttribute('data-cd-vars', JSON.stringify(entry.values));
        continue;
      }
      const span = dom.window.document.createElement('span');
      span.setAttribute('data-cd-trans', entry.key);
      if (entry.values) span.setAttribute('data-cd-vars', JSON.stringify(entry.values));
      span.textContent = text;
      node.replaceWith(node.textContent.match(/^\s*/)[0], span, node.textContent.match(/\s*$/)[0]);
    }
    for (const image of dom.window.document.querySelectorAll('img[alt]')) {
      const entry = labels.get(image.alt);
      if (entry) image.setAttribute('data-cd-trans-attr', 'alt:' + entry.key);
    }
    return dom.window.document.body.innerHTML;
  } finally { dom.window.close(); }
}
vars.pass = '<script type="module" src="/js/core/pass-duet.js?v=build-000000000000"></script><link rel="stylesheet" href="/styles/pass-benefits.css?v=build-000000000000">' + localizedPassBenefits() + `<section class="cdh-pass" data-cd-localized-pass aria-labelledby="cdhPassTitle" data-design-marker="moonlight-pass-banner-v20260626">
  <div class="cdh-pass__intro">
    <img class="cdh-pass__mascot" src="/images/home/honey-pot-duo-240.webp" srcset="/images/home/honey-pot-duo-240.webp 240w, /images/home/honey-pot-duo-480.webp 480w" sizes="(max-width: 640px) 104px, 168px" alt="꿀단지 하나를 함께 든 꽃돼지 연이와 영냥이" data-cd-trans-attr="alt:home.gardenCopy.passMascotAlt" width="240" height="240" loading="lazy" decoding="async">
    <div class="cdh-pass__copy">
      <span class="cdh-pass__eyebrow" data-cd-trans="home.gardenCopy.passEyebrow">기간·자동갱신 없는 이용권</span>
      <h2 class="cdh-pass__title" id="cdhPassTitle" data-cd-trans="home.gardenCopy.passTitle">연이가 알려드리는 이용권</h2>
      <p class="cdh-pass__desc" data-cd-trans="home.gardenCopy.passDesc">가끔은 단건 결제로, 자주 본다면 이용권으로 이용해요. 사용할 수 있는 상담과 이용 한도를 확인해 주세요.</p>
    </div>
  </div>
  <ul class="cdh-pass__tiers" role="list">${Object.values(CURRENT_PASS_PLANS).map(plan => `
    <li class="cdh-pass__tier${plan.tier === 'family' ? ' cdh-pass__tier--family' : ''}"><a class="cdh-pass__tier-link" href="/points/?source=flower-membership&amp;plan=${plan.tier}">
      <span class="cdh-pass__tier-name">${plan.name}</span>
      <strong class="cdh-pass__tier-price"><span data-cd-play-price data-cd-play-pass="${plan.tier}" data-cd-play-policy="${CURRENT_PASS_POLICY_VERSION}" data-cd-trans="home.overseasCopy.krwAmount" data-cd-vars='{"amount":"${Number(plan.wonPrice).toLocaleString('en-US')}"}'>${won(plan.wonPrice)}</span> <small data-cd-trans="home.gardenCopy.passPer">· 기간 제한 없음</small></strong>
      <span class="cdh-pass__tier-line" data-cd-trans="home.overseasCopy.${plan.tier === 'family' ? 'passNoLimit' : 'passPerLimit'}" data-cd-vars='{"amount":"${Number(plan.maxCoveredCoin * 100).toLocaleString('en-US')}"}'>${plan.tier === 'family' ? '유료 리딩 건당 한도 없음' : `건당 ${won(plan.maxCoveredCoin * 100)} 이하`}</span>
      <span class="cdh-pass__tier-line cdh-pass__tier-line--total" data-cd-trans="home.overseasCopy.passTotal" data-cd-vars='{"amount":"${Number(plan.monthlyLimitCoin * 100).toLocaleString('en-US')}"}'>누적 ${won(plan.monthlyLimitCoin * 100)}까지</span>
    </a></li>`).join('')}
  </ul>
  <p class="cdh-pass__light">${passPeriodValue(...[lightFortunes, lightFortunes.afterPromo].map(phase => `<span data-cd-trans="home.gardenCopy.passLight" data-cd-vars='{"count":"${lightFortunes.count}","amount":"${phase.paidValueKRW.toLocaleString('en-US')}"}'>모든 꿀단지에 라이트 운세 ${lightFortunes.count}종이 횟수 제한 없이 포함돼요. 지금 무료로 열려 있는 운세를 빼면 각 1회 기준 ${won(phase.paidValueKRW)} 상당이며, 대표 상담은 제외예요.</span>`))}</p>
  <p class="cdh-pass__note" data-cd-trans="home.gardenCopy.passNote">꿀단지는 꿀꿀 운세의 대상 상담에 쓸 수 있고, 영냥이 상담은 꿀단지 등급마다 적용 범위가 달라요. 상담 한도와 건당 상한을 확인해 주세요. 이미 구매한 이용권의 상담 한도는 그대로이고, 라이트 운세 혜택은 사용 중인 이용권에도 적용됩니다.</p>
  <a class="cdh-pass__btn" href="/points/?source=flower-membership" data-cd-trans="home.gardenCopy.passCta">나에게 맞는 이용권 확인하기</a>
</section>`;
const template = readFileSync('templates/home-funnel.html', 'utf8');
vars.fortuneGarden = renderFreePromoShellBanner();
vars.myFortuneGuide = [
  renderSituationCards(registryWindow.__cdServiceRegistry),
  renderLightSajuAndMasters(),

  renderCompareSection(),
  renderTrustBar(),
].join('');

// 웹에서 신규 주문을 받는 상담만 비교한다. 전부 닫히면 연이 상담실로 연결한다.
const oneQuestionPrices = Object.entries(FEATURE_KEY_PRICE_TABLE)
  .filter(([featureKey]) => featureKey.startsWith('fortune-chat-one-question-') && assertFeatureEnabled({ featureKey }).ok)
  .map(([, row]) => row.amountKRW);
const readKo = file => JSON.parse(readFileSync(`public/i18n/ko/${file}.json`, 'utf8'));
vars.yehwaHome = renderYehwaHome(registryWindow.__cdServiceRegistry, {
  oneQuestionPrice: Math.min(...oneQuestionPrices),
  questionShelf: renderQuestionShelf({ surface: 'garden', text: shelfText(readKo('concept'), readKo('catalog')) }),
});
vars.popularBody = popularTop5BodyHtml();
vars.install = "<aside class=\"cd-home-install-entry\" data-pwa-install-entry hidden aria-label=\"홈 화면에 추가\" lang=\"ko\" data-cd-no-trans><span class=\"cd-home-install-entry__icon\"><img src=\"/icons/moonlight-garden-v1-48.png\" srcset=\"/icons/moonlight-garden-v1-96.png 2x, /icons/moonlight-garden-v1-192.png 4x\" width=\"48\" height=\"48\" alt=\"\" loading=\"lazy\"></span><div><strong>다음에도 바로 찾아오세요</strong><p>홈 화면의 아이콘으로 꿀꿀 운세를 열어요.</p><p class=\"cd-home-install-entry__note\">iPhone·일부 앱 안 브라우저에서는 버튼으로 바로 추가되지 않을 수 있어요. Safari의 공유 버튼 → ‘홈 화면에 추가’로 담아 주세요.</p></div><button type=\"button\" data-pwa-install>홈 화면에 추가하기</button></aside>";
vars.reviews = '<link rel="stylesheet" href="/styles/public-reviews.css?v=build-000000000000"><section class="cd-public-reviews" data-service="ggulggul" data-public-review-service="ggulggul" data-cd-korean-only aria-labelledby="public-reviews-ggulggul">' + renderReviewShell('ggulggul') + '</section><script type="module" src="/js/core/public-reviews.js?v=build-000000000000"></script>';
vars.passSlot = '<div class="cdh-slot cdh-slot--pass" id="cdhPass"><div id="cdhPassSlot">' + vars.pass + '</div></div>';
let homeHtml = template.replace(/\{\{(\w+)\}\}/g, (_token, key) => {
  if (!(key in vars)) throw new Error(`Unknown home funnel template token: ${key}`);
  return vars[key];
});

homeHtml = homeHtml.replace('id="cdSigGrid"', 'id="cdSigGrid" data-home-stagger="signature"');

// Mark authored text-only home labels; preserve nested markup and original quotations.
const overseasLabels = Object.assign({}, ...readdirSync('i18n/authored').filter(file => /^homeOverseas-\d+\.json$/.test(file)).sort().map(file => JSON.parse(readFileSync('i18n/authored/' + file, 'utf8'))));
const labelKeys = new Map(Object.entries(overseasLabels).filter(([, value]) => !value.ko.includes('{')).map(([key, value]) => [value.ko, key]));
const varsAttribute = values => ' data-cd-vars="' + JSON.stringify(values).replaceAll('"', '&quot;') + '"';
const copyReference = text => {
  const key = labelKeys.get(text);
  if (!key) throw new Error('Missing authored home label: ' + text);
  return '@' + key;
};
for (const product of signatureProducts) {
  if (!product.master) continue;
  homeHtml = homeHtml.replace('aria-label="' + product.title + ' — ' + product.cta + '"',
    'aria-label="' + product.title + ' — ' + product.cta + '" data-cd-trans-attr="aria-label:home.guideCopy.cardLabel"' + varsAttribute({ title: copyReference(product.title), action: copyReference(product.cta) }));
  homeHtml = homeHtml.replace('alt="' + product.imageAlt + '"',
    'alt="' + product.imageAlt + '" data-cd-trans-attr="alt:home.guideCopy.sceneAlt"' + varsAttribute({ name: copyReference(product.master.names), title: copyReference(product.title) }));
}
for (const master of FUSION_MASTERS) {
  homeHtml = homeHtml.replace('aria-label="' + master.name + '에게 물어보기 · ' + master.text + '" title="' + master.name + '에게 물어보기"',
    'aria-label="' + master.name + '에게 물어보기 · ' + master.text + '" title="' + master.name + '에게 물어보기" data-cd-trans-attr="aria-label:home.guideCopy.masterLabel,title:home.guideCopy.askMaster"' + varsAttribute({ name: copyReference(master.name), role: copyReference(master.role) }));
}
homeHtml = homeHtml.replace('alt="연이·꽃돼지 연이의 연이와 나누는 대화 상담 상담 장면"',
  'alt="연이·꽃돼지 연이의 연이와 나누는 대화 상담 상담 장면" data-cd-trans-attr="alt:home.guideCopy.sceneAlt"' + varsAttribute({ name: '@home.guideCopy.yeoniName', title: '@home.guideCopy.tabYeoni' }));
// The Korean source restored by the locale runtime must match its authored template too.
homeHtml = homeHtml.replace(/<[a-z][^>]*data-cd-trans-attr="([^"]+)"[^>]*>/g, (tag, markers) => {
  const raw = tag.match(/data-cd-vars="([^"]+)"/)?.[1];
  if (!raw) return tag;
  const values = JSON.parse(raw.replaceAll('&quot;', '"'));
  for (const marker of markers.split(',')) {
    const [attribute, key] = marker.split(':');
    const source = overseasLabels[key]?.ko;
    if (!source) continue;
    const rendered = source.replace(/\{(\w+)\}/g, (token, name) => {
      const value = values[name];
      return typeof value === 'string' && value.startsWith('@') ? overseasLabels[value.slice(1)]?.ko ?? token : value ?? token;
    }).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    tag = tag.replace(new RegExp('(^|\\s)' + attribute + '="[^"]*"'), (_match, space) => space + attribute + '="' + rendered + '"');
  }
  return tag;
});
homeHtml = homeHtml.replace(/(<[a-z][^>]*>)([^<>]+)(<\/[a-z][a-z0-9]*>)/g, (whole, open, text, close) => {
  if (/^해금 \d[\d,]*원$/.test(text) && !/\sdata-cd-trans(?=[\s=>])/.test(open)) {
    return open.slice(0, -1) + ' data-cd-trans="home.guideCopy.unlockPrice"' + varsAttribute({ amount: text.replace(/^해금 |원$/g, '') }) + '>' + text + close;
  }
  if (/^\d[\d,]*원(?:부터)?$/.test(text) && !/\sdata-cd-trans(?=[\s=>])/.test(open)) {
    return open.slice(0, -1) + ' data-cd-trans="' + (text.endsWith('부터') ? 'home.simple.priceFrom' : 'home.overseasCopy.krwAmount') + '" data-cd-vars=\"' + JSON.stringify({amount:text.replace(/원(?:부터)?$/, '')}).replaceAll('\"', '&quot;') + '\">' + text + close;
  }
  const key = labelKeys.get(text);
  return !key || /\sdata-cd-trans(?=[\s=>])/.test(open) ? whole : open.slice(0, -1) + ' data-cd-trans="' + key + '">' + text + close;
});

// Translate accessibility copy alongside visible text, without replacing controls.
homeHtml = homeHtml.replace(/<[a-z][^>]*>/g, open => {
  const entries = [];
  for (const attr of ['aria-label', 'title', 'alt', 'placeholder']) {
    const value = open.match(new RegExp('\\s' + attr + '="([^"]*)"'))?.[1];
    const key = labelKeys.get(value);
    if (key && !open.includes(attr + ':')) entries.push(attr + ':' + key);
  }
  if (!entries.length) return open;
  return open.includes('data-cd-trans-attr="')
    ? open.replace(/(data-cd-trans-attr=")([^"]*)"/, (_all, start, attrs) => start + attrs + ',' + entries.join(',') + '"')
    : open.slice(0, -1) + ' data-cd-trans-attr="' + entries.join(',') + '">';
}).replaceAll(' lang="ko"', '');

homeHtml = markLiveGarden(homeHtml);

let cleaned = original;

const marker = /<!-- cd-home-funnel:start[\s\S]*?<!-- cd-home-funnel:end -->/;
let updated;
if (marker.test(cleaned)) {
  updated = cleaned.replace(marker, homeHtml.trimEnd());
} else {
  updated = cleaned.replace('    <header class="logo-area" role="banner">', homeHtml + '\n    <header class="logo-area" role="banner">');
}

if (!updated.includes('href="/styles/question-shelf.css')) {
  updated = updated.replace(/(<link rel="stylesheet" href="\/styles\/yehwa-home\.css[^>]*>)/, '$1\n<link rel="stylesheet" href="/styles/question-shelf.css?v=build-000000000000">');
}

// Result samples now live on their own application pages. Do not load their stylesheet on the home shell.
if (!updated.includes('href="/styles/consultation-method-guide.css')) {
  updated = updated.replace('<link rel="stylesheet" href="/styles/home-funnel.css">', '<link rel="stylesheet" href="/styles/home-funnel.css">\n<link rel="stylesheet" href="/styles/consultation-method-guide.css?v=build-000000000000">');
}
updated = updated.replace(/\s*<link rel="stylesheet" href="\/styles\/result-samples\.css(?:\?v=[^"]*)?">/g, '');

// Same Korean discovery message in the React homepage and legacy shell.
const homeSearchTitle = brandCopy('homeSearchTitle');
const homeSearchDescription = brandCopy('homeSearchDescription');
updated = updated.replace(/<title>[^<]*<\/title>/, '<title>' + homeSearchTitle + '</title>')
  .replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*"/g, '$1' + homeSearchTitle + '"')
  .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g, '$1' + homeSearchDescription + '"')
  .replace(/("@type": "WebPage",[\s\S]*?"name": )"[^"]*"/, (_, prefix) => prefix + JSON.stringify(homeSearchTitle));
if (!updated.includes('<meta name="keywords"')) updated = updated.replace('<meta name="description"', '<meta name="keywords" content="꿀꿀 운세, 사주, 자미두수, 베다점, 숙요점, 타로, 휴먼 디자인, MBTI">\n<meta name="description"');

if (process.argv.includes('--check')) {
  // The generator emits ?v=build-000000000000 placeholders; sync:public/restamp later
  // replaces them with the real asset hash, so compare with stamps normalized.
  const unstamp = html => html.replace(/\?v=build-[0-9a-f]{12}/g, '?v=build-000000000000');
  if (unstamp(original) !== unstamp(updated)) throw new Error('Home funnel needs regeneration');
  console.log('[home-funnel] current');
} else {
  writeFileSync('index.html', updated);
  console.log('[home-funnel] assembled from existing sections; no runtime DOM reflow');
}
