/**
 * 튜토리얼 웹툰 4종의 정의 — 컷 순서 · 재사용 그림 · 말풍선 사전 키 · 마지막 버튼.
 *
 * - 그림은 기존 자산만 다시 쓴다(글자가 구워진 그림은 쓰지 않는다). 그림이 없는 컷은 안내자 초상과 말풍선만 보인다.
 * - 말풍선 글은 `tutorial` 네임스페이스(i18n/authored/tutorial-01.json)에 있고, 여기에는 키만 둔다.
 * - 자동 노출은 한 번만: 본 기록은 `cd:tutorial:<id>:seen` 에 남긴다. 다시 보기는 /faq/ 에 있다.
 * - 안내자: 꿀꿀 운세 = 연이, 영냥이 화면 = 영냥이, 상품 화면 = 그 상품의 진행자(네오·윤달 포함).
 */
import { MOONLIGHT_PASS_HREF } from '../brand/moonlight-guide.mjs';

export const TUTORIAL_NAMESPACE = 'tutorial';

/** 자동 노출을 한 번으로 묶는 localStorage 키. */
export const tutorialSeenKey = (id) => `cd:tutorial:${id}:seen`;

const art = (src, width, height, crop) => Object.freeze(crop ? { src, width, height, crop: Object.freeze(crop) } : { src, width, height });

/** 안내자. voice 는 한국어 말투 갈래(polite: 해요체, plain: 반말, cat: 영냥이 말투)다. */
export const TUTORIAL_GUIDES = Object.freeze({
  yeoni: Object.freeze({ nameKey: 'guide.yeoni', voice: 'polite', portrait: art('/images/home/illustrated/yeoni-joy-160.webp', 160, 160) }),
  yeongnyangi: Object.freeze({ nameKey: 'guide.yeongnyangi', voice: 'cat', portrait: art('/assets/yeongnyangi/expressions/welcome.webp', 128, 128) }),
  neo: Object.freeze({ nameKey: 'guide.neo', voice: 'plain', portrait: art('/images/home/illustrated/neo-human-240.webp', 240, 358) }),
  yun: Object.freeze({ nameKey: 'guide.yun', voice: 'polite', portrait: art('/images/master-profiles/avatars/yun-life-book.webp', 128, 128) }),
});

// 3칸 안내 그림(1440×480)은 칸마다 잘라 쓴다. 영냥이 판은 칸 경계가 480 을 넘어 실측한 빈 띠에서 자른다.
const YEONI_STRIP = '/images/first-visit/yeoni-tutorial-v2.webp';
const CAT_STRIP = '/images/first-visit/yeongnyangi-tutorial-v1.webp';
const yeoniPanel = (index) => art(YEONI_STRIP, 1440, 480, { x: index * 480, width: 480 });
const YEONI_INPUT = yeoniPanel(0);
const YEONI_READ = yeoniPanel(1);
const YEONI_DEPTH = yeoniPanel(2);
const CAT_INPUT = art(CAT_STRIP, 1440, 480, { x: 0, width: 488 });
const CAT_READ = art(CAT_STRIP, 1440, 480, { x: 950, width: 490 });
// 네오·윤달은 3칸 안내 그림이 없어 이미 있는 장면 그림을 쓴다(입력·읽기 한 장씩).
const NEO_INPUT = art('/images/entry-webtoon/record-neo-tea-720.webp', 720, 480);
const NEO_READ = art('/images/records/neo-reading-320.webp', 320, 320, { x: 26, width: 267 }); // 좌우 투명 여백(실측 x<26, x>292)을 잘라 틀을 채운다
const YUN_INPUT = art('/images/consultation-rooms/yun.webp', 960, 540);
const YUN_READ = art('/images/consultation-editorial/yun-768.webp', 768, 512);

// noDepthText: 깊이 선택이 없는 상품에서 대신 쓰는 말풍선 키(깊이 문장을 뺀 문구).
const cut = (id, text, artByGuide = {}, noDepthText) => Object.freeze({ id, text, art: Object.freeze(artByGuide), ...(noDepthText ? { noDepthText } : null) });

export const TUTORIAL_WEBTOONS = Object.freeze({
  // ① 처음 오셨나요: 서비스 한 바퀴
  'service-tour': Object.freeze({
    id: 'service-tour',
    copy: 'serviceTour',
    guides: Object.freeze(['yeoni']),
    voices: Object.freeze([]),
    cutRange: Object.freeze([4, 6]),
    cuts: Object.freeze([
      cut('c1', 'serviceTour.c1', { yeoni: art('/images/moonlight-guide/first-720.webp', 720, 720) }),
      cut('c2', 'serviceTour.c2', { yeoni: art('/images/moonlight-guide/question.webp', 627, 627) }),
      cut('c3', 'serviceTour.c3', { yeoni: art('/images/moonlight-guide/2.webp', 508, 508) }),
      cut('c4', 'serviceTour.c4', { yeoni: YEONI_READ }),
      cut('c5', 'serviceTour.c5', { yeoni: art('/images/moonlight-guide/records.webp', 627, 627) }),
    ]),
    cta: Object.freeze({ href: '/consultations/', labelKey: 'serviceTour.cta' }),
  }),
  // ② 이 상담은 이렇게 진행돼요
  'consultation-flow': Object.freeze({
    id: 'consultation-flow',
    copy: 'consultationFlow',
    guides: Object.freeze(['yeoni', 'yeongnyangi', 'neo', 'yun']),
    voices: Object.freeze(['polite', 'plain', 'cat']),
    cutRange: Object.freeze([3, 4]),
    cuts: Object.freeze([
      cut('c1', 'consultationFlow.c1', { yeoni: YEONI_INPUT, yeongnyangi: CAT_INPUT, neo: NEO_INPUT, yun: YUN_INPUT }),
      cut('c2', 'consultationFlow.c2', { yeoni: YEONI_DEPTH }, 'consultationFlow.c2NoDepth'),
      cut('c3', 'consultationFlow.c3', { yeoni: YEONI_READ, yeongnyangi: CAT_READ, neo: NEO_READ, yun: YUN_READ }),
    ]),
    cta: Object.freeze({ href: '/consultations/', labelKey: 'consultationFlow.cta' }),
    hereLabelKey: 'consultationFlow.ctaHere',
  }),
  // ③ 결과 읽는 법
  'result-reading': Object.freeze({
    id: 'result-reading',
    copy: 'resultReading',
    guides: Object.freeze(['yeoni', 'neo', 'yun']),
    voices: Object.freeze(['polite', 'plain']),
    cutRange: Object.freeze([3, 4]),
    cuts: Object.freeze([
      cut('c1', 'resultReading.c1', { yeoni: art('/assets/mascot/yeoni-reading-guide-v1.webp', 640, 640) }),
      cut('c2', 'resultReading.c2', { yeoni: YEONI_READ, neo: NEO_READ, yun: YUN_READ }),
      cut('c3', 'resultReading.c3', { yeoni: art('/images/moonlight-guide/6.webp', 508, 508) }),
      cut('c4', 'resultReading.c4', { yeoni: art('/images/moonlight-guide/records.webp', 627, 627) }),
    ]),
    cta: Object.freeze({ href: '/records/', labelKey: 'resultReading.cta' }),
    hereLabelKey: 'resultReading.ctaHere',
  }),
  // ④ 이용권과 결제 안내 — 풀이는 worker/lib/fortune-glossary.js, 순서는 payment-gating(이용권 → 월정석)과 같다. 코인은 화면에 내지 않는다.
  'pass-payment': Object.freeze({
    id: 'pass-payment',
    copy: 'passPayment',
    guides: Object.freeze(['yeoni']),
    voices: Object.freeze([]),
    cutRange: Object.freeze([3, 4]),
    cuts: Object.freeze([
      cut('c1', 'passPayment.c1', { yeoni: art('/images/entry-webtoon/offer-pig-720.webp', 720, 480) }),
      cut('c2', 'passPayment.c2', { yeoni: art('/images/home/pass-duo-v2-480.webp', 480, 480) }),
      cut('c3', 'passPayment.c3', { yeoni: art('/images/home/honey-pot-duo-480.webp', 480, 480) }),
      cut('c4', 'passPayment.c4', { yeoni: art('/images/reviews/yeoni-moonstone-gift-v1.webp', 480, 480) }),
    ]),
    cta: Object.freeze({ href: MOONLIGHT_PASS_HREF, labelKey: 'passPayment.cta' }),
  }),
});

export const TUTORIAL_IDS = Object.freeze(Object.keys(TUTORIAL_WEBTOONS));

/** 상품(카탈로그 항목)의 안내자. 진행자가 표에 없으면(흑월·마스터 여럿·없음) 연이가 안내한다. */
export function tutorialGuideFor(item) {
  if (item && typeof item.narrator === 'string' && Object.hasOwn(TUTORIAL_GUIDES, item.narrator)) return item.narrator;
  if (item && item.host === 'yun') return 'yun';
  return 'yeoni';
}

/**
 * 화면이 그대로 그릴 수 있게 푼 정의. 모르는 id 는 null(그리지 않는다), 이 안내가 받지 않는 안내자는 첫 안내자로 바꾼다.
 * 반환하는 키는 모두 `tutorial` 네임스페이스 안의 경로다.
 * options.noDepth: 깊이 선택이 없는 상품. 깊이 문장을 뺀 문구로 바꾸고, 그 컷의 그림(둘 중 고르는 장면)은 빼서 초상과 말풍선만 둔다.
 */
export function resolveTutorial(id, guideId, options) {
  if (typeof id !== 'string' || !Object.hasOwn(TUTORIAL_WEBTOONS, id)) return null;
  const tutorial = TUTORIAL_WEBTOONS[id];
  const guide = tutorial.guides.includes(guideId) ? guideId : tutorial.guides[0];
  const profile = TUTORIAL_GUIDES[guide];
  const voice = tutorial.voices.includes(profile.voice) ? profile.voice : tutorial.voices[0];
  return {
    id: tutorial.id,
    guide,
    guideNameKey: profile.nameKey,
    portrait: profile.portrait,
    bannerKey: `${tutorial.copy}.banner`,
    titleKey: `${tutorial.copy}.title`,
    cuts: tutorial.cuts.map((entry) => {
      const flat = Boolean(options && options.noDepth && entry.noDepthText);
      const text = flat ? entry.noDepthText : entry.text;
      return { id: entry.id, textKey: voice ? `${text}.${voice}` : text, art: flat ? null : entry.art[guide] || null };
    }),
    cta: tutorial.cta,
    hereLabelKey: tutorial.hereLabelKey || tutorial.cta.labelKey,
  };
}
