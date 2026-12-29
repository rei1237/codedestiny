/**
 * 튜토리얼 웹툰 4종(lib/tutorial/tutorial-webtoons.mjs) — 컷 수, 재사용 그림, 마지막 버튼, 말풍선 사전 키,
 * 그리고 결제 안내 문구가 용어집·해제 순서 정본과 같은지.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TUTORIAL_GUIDES, TUTORIAL_IDS, TUTORIAL_NAMESPACE, TUTORIAL_WEBTOONS, resolveTutorial, tutorialGuideFor, tutorialSeenKey,
} from '../../lib/tutorial/tutorial-webtoons.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));
const authored = JSON.parse(read('i18n/authored/tutorial-01.json'));
const ko = JSON.parse(read('public/i18n/ko/tutorial.json'))[TUTORIAL_NAMESPACE];
const koText = (key) => key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), ko);

/** 안내 하나를 받을 수 있는 안내자마다 푼 결과(깊이 선택이 없는 상품용 변형 포함). */
const resolvedAll = () => TUTORIAL_IDS.flatMap((id) => TUTORIAL_WEBTOONS[id].guides.flatMap((guide) => [resolveTutorial(id, guide), resolveTutorial(id, guide, { noDepth: true })]));

test('4종이고 컷 수가 정해진 범위 안이다', () => {
  assert.deepEqual(TUTORIAL_IDS, ['service-tour', 'consultation-flow', 'result-reading', 'pass-payment']);
  for (const id of TUTORIAL_IDS) {
    const { cuts, cutRange: [min, max], guides } = TUTORIAL_WEBTOONS[id];
    assert.ok(cuts.length >= min && cuts.length <= max, `${id}: ${cuts.length}컷`);
    assert.equal(new Set(cuts.map((cut) => cut.id)).size, cuts.length, `${id}: 컷 id 중복`);
    assert.ok(guides.length > 0 && guides.every((guide) => Object.hasOwn(TUTORIAL_GUIDES, guide)), `${id}: 안내자`);
    assert.equal(tutorialSeenKey(id), `cd:tutorial:${id}:seen`);
  }
  assert.deepEqual(TUTORIAL_WEBTOONS['service-tour'].cutRange, [4, 6]);
  for (const id of TUTORIAL_IDS.slice(1)) assert.deepEqual(TUTORIAL_WEBTOONS[id].cutRange, [3, 4], id);
});

test('그림과 초상은 public 에 있는 기존 파일이고, 잘라 쓰는 칸은 그림 안에 있다', () => {
  const arts = [
    ...Object.values(TUTORIAL_GUIDES).map((guide) => guide.portrait),
    ...TUTORIAL_IDS.flatMap((id) => TUTORIAL_WEBTOONS[id].cuts.flatMap((cut) => Object.values(cut.art))),
  ];
  assert.ok(arts.length > 10);
  for (const art of arts) {
    assert.match(art.src, /^\/(images|assets)\/.+\.webp$/, art.src);
    assert.ok(exists(`public${art.src}`), `${art.src} 파일이 없다`);
    assert.ok(Number.isInteger(art.width) && art.width > 0 && Number.isInteger(art.height) && art.height > 0, `${art.src} 크기(CLS 방지)`);
    if (art.crop) assert.ok(art.crop.x >= 0 && art.crop.width > 0 && art.crop.x + art.crop.width <= art.width, `${art.src} 자르는 범위`);
  }
  // 그림이 있는 컷의 안내자는 그 안내를 받는 안내자여야 한다.
  for (const id of TUTORIAL_IDS) {
    for (const cut of TUTORIAL_WEBTOONS[id].cuts) {
      for (const guide of Object.keys(cut.art)) assert.ok(TUTORIAL_WEBTOONS[id].guides.includes(guide), `${id}.${cut.id}: ${guide}`);
    }
  }
});

test('마지막 버튼은 실제 화면으로 간다', () => {
  for (const id of TUTORIAL_IDS) {
    const { href } = TUTORIAL_WEBTOONS[id].cta;
    const [, route, anchor] = /^\/([a-z0-9/-]+)\/(?:\?[a-z]+=[a-z]+)?(?:#([a-z0-9-]+))?$/.exec(href) || [];
    assert.ok(route, `${id}: ${href}`);
    assert.ok(['page.tsx', 'page.js', 'page.jsx'].some((file) => exists(`app/${route}/${file}`)), `${id}: app/${route}/ 화면이 없다`);
    if (anchor) {
      const sources = fs.readdirSync(path.join(root, 'app', route)).filter((file) => /\.(tsx|jsx|js)$/.test(file));
      assert.ok(sources.some((file) => read(`app/${route}/${file}`).includes(anchor)), `${id}: #${anchor} 자리가 없다`);
    }
  }
});

test('말풍선·버튼·배너 키가 모두 사전에 있고, 사전에 안 쓰는 키가 없다', () => {
  const used = new Set(['ui.skip', 'ui.dismiss', 'ui.replayTitle', 'ui.replayLead']);
  for (const tutorial of resolvedAll()) {
    for (const key of [tutorial.guideNameKey, tutorial.bannerKey, tutorial.titleKey, tutorial.cta.labelKey, tutorial.hereLabelKey, ...tutorial.cuts.map((cut) => cut.textKey)]) used.add(key);
  }
  for (const key of used) {
    const text = koText(key);
    assert.ok(typeof text === 'string' && text.trim(), `ko 사전에 ${key} 가 없다`);
    assert.ok(authored[`${TUTORIAL_NAMESPACE}.${key}`], `저작 파일에 ${key} 가 없다`);
  }
  assert.deepEqual(Object.keys(authored).map((key) => key.slice(TUTORIAL_NAMESPACE.length + 1)).sort(), [...used].sort());
  // 한 컷은 한 가지만: 한두 문장.
  for (const tutorial of resolvedAll()) {
    for (const cut of tutorial.cuts) {
      const sentences = koText(cut.textKey).split(/(?<=[.?!])\s+/).filter(Boolean);
      assert.ok(sentences.length <= 2, `${tutorial.id}.${cut.id}(${tutorial.guide}): ${sentences.length}문장`);
    }
  }
});

test('안내자: 모르는 안내자는 첫 안내자로, 상품 진행자가 표에 없으면 연이', () => {
  assert.equal(resolveTutorial('no-such-tutorial'), null);
  assert.equal(resolveTutorial('pass-payment', 'neo').guide, 'yeoni');
  assert.equal(resolveTutorial('consultation-flow', 'yeongnyangi').cuts[0].textKey, 'consultationFlow.c1.cat');
  assert.equal(resolveTutorial('result-reading', 'neo').cuts[0].textKey, 'resultReading.c1.plain');
  assert.equal(resolveTutorial('result-reading', 'yun').cuts[0].textKey, 'resultReading.c1.polite');
  assert.equal(tutorialGuideFor({ narrator: 'yeongnyangi' }), 'yeongnyangi');
  assert.equal(tutorialGuideFor({ narrator: 'neo' }), 'neo');
  assert.equal(tutorialGuideFor({ host: 'yun' }), 'yun');
  // 흑월은 주인공으로 쓰지 않는다.
  assert.equal(tutorialGuideFor({ host: 'heukwol' }), 'yeoni');
  assert.equal(tutorialGuideFor({ narrator: 'constructor' }), 'yeoni');
  assert.equal(tutorialGuideFor(null), 'yeoni');
});

test('깊이 선택이 없는 상품: c2 는 깊이 문장을 뺀 문구가 모든 말투에 있고 그 문구가 그림 없이 나온다', () => {
  const { voices, guides } = TUTORIAL_WEBTOONS['consultation-flow'];
  for (const voice of voices) {
    const key = `consultationFlow.c2NoDepth.${voice}`;
    // 깊이 문장만 뺀 것: 기존 문구의 뒷문장(가격 확인·시작 버튼)과 같다.
    for (const locale of ['ko', 'en', 'ja', 'zh-CN', 'zh-TW']) {
      const text = authored[`${TUTORIAL_NAMESPACE}.${key}`]?.[locale];
      const full = authored[`${TUTORIAL_NAMESPACE}.consultationFlow.c2.${voice}`][locale];
      assert.ok(typeof text === 'string' && text.trim() && text !== full && full.endsWith(text), `${key} (${locale})`);
    }
    assert.doesNotMatch(koText(key), /깊이/, key);
    assert.match(koText(key), /가격을 확인하고 시작 버튼/, key);
  }
  for (const guide of guides) {
    const { voice } = TUTORIAL_GUIDES[guide];
    const c2 = resolveTutorial('consultation-flow', guide, { noDepth: true }).cuts[1];
    assert.equal(c2.textKey, `consultationFlow.c2NoDepth.${voice}`);
    assert.equal(c2.art, null, `${guide}: 둘 중 고르는 그림은 깊이 선택이 없으면 빼야 한다`);
    assert.equal(resolveTutorial('consultation-flow', guide).cuts[1].textKey, `consultationFlow.c2.${voice}`);
  }
  // 변형이 없는 컷·안내는 그대로다.
  assert.deepEqual(resolveTutorial('result-reading', 'neo', { noDepth: true }), resolveTutorial('result-reading', 'neo'));
  // 상품 화면은 깊이 선택(item.deep)이 없을 때 이 변형을 넘긴다.
  assert.match(read('app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx'), /<TutorialWebtoon id="consultation-flow"[^>]*noDepth=\{!item\.deep\}/);
});

test('이용권과 결제 안내는 용어집 풀이·해제 순서와 같고 가격 숫자가 없다', () => {
  const glossary = read('worker/lib/fortune-glossary.js');
  const copy = ko.passPayment;
  const shared = {
    c1: ['원화로 보여'],
    c2: ['한 번 결제해 두고', '정해진 이용 한도 안에서', '추가 결제 없이', '기간 제한과 자동결제가 없고', '이용 한도를 다 쓰면'],
    c3: ['가입 혜택이나 이벤트로 받는 보너스 포인트', '살 수는 없고', '받은 뒤 정해진 기간 안에'],
  };
  for (const [cut, phrases] of Object.entries(shared)) {
    for (const phrase of phrases) {
      assert.ok(copy[cut].includes(phrase), `${cut}: "${phrase}"`);
      assert.ok(glossary.includes(phrase), `용어집에 "${phrase}" 가 없다 — 풀이가 바뀌었으면 안내도 함께 고친다`);
    }
  }
  // 해제 순서 정본: 이용권 → 월정석 → 코인. 코인은 내부 단위라 화면에는 내지 않는다(design-canon).
  assert.match(read('docs/context/payment-gating.md'), /\*\*이용권\*\*.*→ \*\*월정석\*\*.*→ \*\*코인\*\*/);
  const order = ['이용권', '월정석'].map((term) => copy.c4.indexOf(term));
  assert.ok(order[0] >= 0 && order[0] < order[1], `c4 순서: ${order}`);
  // 가격·횟수·기간 숫자와 보장 표현, 코인을 쓰지 않는다.
  for (const [key, text] of Object.entries(copy)) {
    assert.doesNotMatch(text, /\d/, `${key}: 숫자`);
    assert.doesNotMatch(text, /보장|무조건|반드시|100%|마감 임박/, `${key}: 보장·긴급 표현`);
    assert.doesNotMatch(text, /코인/, `${key}: 코인`);
  }
});

test('Neo reading cut is a full 3:2 scene shared by both tutorials, without cropping', () => {
  const expected = { src: '/images/first-visit/neo-reading-720.webp', width: 720, height: 480 };
  const flow = resolveTutorial('consultation-flow', 'neo');
  assert.deepEqual(flow.cuts.find((cut) => cut.id === 'c3').art, expected);
  assert.deepEqual(resolveTutorial('result-reading', 'neo').cuts.find((cut) => cut.id === 'c2').art, expected);
  assert.equal(flow.cuts[0].art.width, expected.width);
  assert.equal(flow.cuts[0].art.height, expected.height);
  assert.ok(exists('public/images/records/neo-reading-320.webp'), 'records portrait remains available');
});
