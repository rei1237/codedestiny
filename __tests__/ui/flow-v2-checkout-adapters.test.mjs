import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { consultationStories } from '../../lib/brand/consultation-stories.mjs';
import {
  buildCheckoutPlan, buildProfileCard, needsTeaCup, teaCupId,
  SEO_LANDING_ENTRY_KEY, COMPAT_PREMIUM_PREFILL_KEY, TEA_QUESTION_DRAFT_KEY, YEONGNYANGI_DRAFT_KEY, TEA_CUP_TOPICS,
} from '../../lib/catalog/checkout-adapters.mjs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const NOW = 1_800_000_000_000;
const ME = { name: '가상인', birthDate: '1994-03-07', birthTime: '08:30', timeUnknown: false, calendarType: 'solar', gender: 'female' };
const PARTNER = { name: '상대', birthDate: '1992-11-20', timeUnknown: true, calendarType: 'lunar_leap', gender: 'male' };
const QUESTION = '이번 선택, 해도 될까요?';
const CUP = 'lotus-moon';
const DRAFT = { me: ME, partner: PARTNER, question: QUESTION, cupId: CUP };
const PERSONAL = [ME.name, ME.birthDate, '19940307', PARTNER.name, PARTNER.birthDate, QUESTION, 'female', 'male'];

function routeExists(href) {
  const path = new URL(href, 'https://x.invalid').pathname.replace(/^\/|\/$/g, '');
  return ['page.tsx', 'page.js', 'page.jsx'].some((file) => existsSync(new URL(`app/${path}/${file}`, root)));
}

const SHAPES = {
  [SEO_LANDING_ENTRY_KEY]: (value, href) => {
    assert.deepEqual(Object.keys(value).sort(), ['accountId', 'action', 'createdAt', 'path', 'profile']);
    assert.equal(value.path, new URL(href, 'https://x.invalid').pathname);
    assert.equal(value.createdAt, NOW);
    assert.equal(value.profile.birthDate, ME.birthDate);
    assert.deepEqual(value.profile.birth, { year: 1994, month: 3, day: 7, calType: 'solar', timeUnknown: false, hour: 8, minute: 30 });
  },
  [COMPAT_PREMIUM_PREFILL_KEY]: (value) => {
    assert.equal(value.v, 1);
    assert.equal(value.savedAt, NOW);
    assert.deepEqual(value.self, { name: ME.name, gender: 'female', birthDate: ME.birthDate, birthTime: '08:30', birthTimeUnknown: false, calendarType: 'solar', isLeapMonth: false });
    assert.deepEqual(value.partner, { name: PARTNER.name, gender: 'male', birthDate: PARTNER.birthDate, birthTime: '', birthTimeUnknown: true, calendarType: 'lunar', isLeapMonth: true });
  },
  [TEA_QUESTION_DRAFT_KEY]: (value) => {
    assert.equal(value.owner, 'guest');
    assert.equal(value.at, NOW);
    assert.equal(value.cupId, CUP);
    assert.equal(value.input.concernTopic, TEA_CUP_TOPICS[CUP]);
    assert.equal(value.input.consultationMode, 'tarot');
    assert.equal(value.input.question, QUESTION);
    assert.ok(['three', 'five'].includes(value.input.tarotSpread));
    assert.equal(typeof value.input.concernTopic, 'string');
  },
  [YEONGNYANGI_DRAFT_KEY]: (value, href) => {
    assert.equal(value.path, href, 'Consultation.tsx compares pathname+search exactly');
    assert.equal(value.savedAt, NOW);
    assert.equal(value.question, QUESTION);
    assert.equal(value.chatStep, 'question');
  },
};

test('tea cup mirror matches teaHouseCups id and topic one to one', () => {
  const source = read('src/features/fortune-tea-house/data/teaCups.ts');
  const pairs = Object.fromEntries([...source.matchAll(/\n    id: "([^"]+)",\n    name: "[^"]+",\n    topic: "([^"]+)",/g)].map((m) => [m[1], m[2]]));
  assert.ok(Object.keys(pairs).length >= 6, 'parsed teaHouseCups');
  assert.deepEqual({ ...TEA_CUP_TOPICS }, pairs);
  assert.equal(teaCupId('nope'), '');
  assert.equal(teaCupId('toString'), '');
});

test('tarot items require a cup: without one the adapter writes nothing and records a gap', () => {
  const tarot = listHomeCatalog().find((row) => row.id === 'tarot-three');
  assert.equal(needsTeaCup(tarot, 'base'), true);
  assert.equal(needsTeaCup(tarot, 'deep'), true);
  for (const item of listHomeCatalog()) if (item.id !== 'tarot-three') assert.equal(needsTeaCup(item, 'base'), false, item.id);
  const plan = buildCheckoutPlan(tarot, 'base', { me: ME, question: QUESTION }, { now: NOW });
  assert.deepEqual(plan.writes, []);
  assert.deepEqual(plan.gaps.map((gap) => gap.channel), ['self']);
  const picked = buildCheckoutPlan(tarot, 'deep', { me: ME, question: QUESTION, cupId: 'gold-cinnamon' }, { now: NOW });
  assert.equal(picked.writes[0].value.cupId, 'gold-cinnamon');
  assert.equal(picked.writes[0].value.input.tarotSpread, 'five');
});

test('product screen requires a tea cup before the CTA and reads cups from the tea house data', () => {
  const screen = read('app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx');
  assert.match(screen, /from '@\/src\/features\/fortune-tea-house\/data\/teaCups'/);
  assert.match(screen, /disabled=\{busy \|\| Boolean\(blocked\)\}/);
  // STEP 4: CTA 는 로그인 판정 뒤 같은 인계 객체(찻잔 포함)로 startCheckout 을 부른다.
  assert.match(screen, /const handoff = \{[^}]*cupId \};/);
  assert.match(screen, /startCheckout\(item, depth, handoff\)/);
});

test('heukwol consumes the one-shot profile handoff on mount', () => {
  const client = read('app/heukwol/HeukwolClient.tsx');
  assert.match(client, /consumeSeoLandingProfile\(url\.pathname\)/);
  assert.match(client, /if\(handoff&&!restored\)/);
  const item = listHomeCatalog().find((row) => row.id === 'year-caution');
  const plan = buildCheckoutPlan(item, 'base', { me: ME }, { now: NOW });
  assert.equal(plan.href, '/heukwol/');
  assert.equal(plan.writes[0].key, SEO_LANDING_ENTRY_KEY);
  assert.equal(plan.writes[0].value.path, '/heukwol/');
});

test('baby naming takes one profile: the person the name is for', () => {
  const item = listHomeCatalog().find((row) => row.id === 'baby-naming');
  assert.equal(item.inputs, 'me');
  const plan = buildCheckoutPlan(item, 'base', { me: ME }, { now: NOW });
  assert.equal(plan.href, '/naming-ai/');
  assert.equal(plan.writes[0].value.path, '/naming-ai/');
  assert.match(read('app/naming-ai/NamingAiClient.tsx'), /useAiProfileSeed\(/);
  assert.match(read('app/consultations/[slug]/_flow-v2/copy.ts'), /'baby-naming': '이름을 지을 사람의 정보'/);
});

test('reader keys the adapter writes match the source readers', () => {
  assert.match(read('app/_lib/profile-card-storage.ts'), new RegExp(`"${SEO_LANDING_ENTRY_KEY}"`));
  assert.match(read('app/saju/compatibility/premium/_lib/premium-delivery.ts'), new RegExp(`"${COMPAT_PREMIUM_PREFILL_KEY}"`));
  assert.match(read('src/features/fortune-tea-house/FortuneTeaHousePage.tsx'), new RegExp(`"${TEA_QUESTION_DRAFT_KEY}"`));
  assert.match(read('lib/fortune/question-entry.ts'), new RegExp(`'${YEONGNYANGI_DRAFT_KEY}'`));
});

for (const item of listHomeCatalog()) {
  for (const depth of item.deep ? ['base', 'deep'] : ['base']) {
    test(`${item.id} × ${depth}: real route, documented writes, no personal data in href`, () => {
      const plan = buildCheckoutPlan(item, depth, DRAFT, { accountId: '', now: NOW });
      const expected = depth === 'deep' ? item.deep.legacy.productId : item.legacy.productId;
      assert.equal(plan.productId, expected);
      assert.ok(routeExists(plan.href), `${plan.href} has an app route`);
      for (const value of PERSONAL) assert.ok(!decodeURIComponent(plan.href).includes(value), `${plan.href} leaks ${value}`);
      for (const write of plan.writes) {
        assert.equal(write.storage, 'session');
        assert.ok(SHAPES[write.key], `unknown channel ${write.key}`);
        SHAPES[write.key](write.value, plan.href);
      }
      const channels = new Set(plan.gaps.map((gap) => gap.channel));
      if (item.inputs !== 'me+partner') assert.ok(!channels.has('partner'));
      if (item.inputs !== 'me+question') assert.ok(!channels.has('question'));
      assert.ok(plan.writes.length + plan.gaps.length > 0, 'every channel is either written or listed as a gap');
    });
  }
}

test('gap table matches the documented channels', () => {
  const table = Object.fromEntries(listHomeCatalog().flatMap((item) => (item.deep ? ['base', 'deep'] : ['base']).map((depth) => {
    const plan = buildCheckoutPlan(item, depth, DRAFT, { now: NOW });
    return [`${item.id}:${depth}`, plan.gaps.map((gap) => gap.channel).sort().join(',')];
  })));
  assert.deepEqual(table, {
    'new-year-2027:base': '',
    'saju-reading:base': 'self', 'saju-reading:deep': 'self',
    'saju-question:base': 'self', 'saju-question:deep': 'self',
    'tarot-three:base': '', 'tarot-three:deep': '',
    'love-now:base': '', 'love-pattern:base': '',
    'compatibility:base': 'partner,self', 'compatibility:deep': '',
    'life-golden-map:base': '', 'year-caution:base': '', 'six-arts-fusion:base': '',
    'neo-direct-strategy:base': 'question,self', 'baby-naming:base': '',
  });
});

test('yeongnyangi uses the saved profile id when one was picked', () => {
  const item = listHomeCatalog().find((row) => row.id === 'saju-reading');
  const plan = buildCheckoutPlan(item, 'deep', { me: { ...ME, profileId: 'p-1' } }, { accountId: 'u1', now: NOW });
  assert.equal(plan.href, '/yeongnyangi/fortune/?flow=legacy&domain=saju&fish=tuna');
  assert.deepEqual(plan.writes, [{ storage: 'session', key: YEONGNYANGI_DRAFT_KEY, value: { accountId: 'u1', path: plan.href, savedAt: NOW, profileId: 'p-1' } }]);
  assert.deepEqual(plan.gaps, []);
});

test('empty draft writes nothing and never throws', () => {
  for (const item of listHomeCatalog()) {
    const plan = buildCheckoutPlan(item, 'base', {}, { now: NOW });
    assert.deepEqual(plan.writes, [], item.id);
  }
  assert.equal(buildProfileCard({ birthDate: 'nope' }), null);
});

test('flag on: [slug] static params add catalog ids only behind FLOW_V2 and ids never collide with story slugs', () => {
  assert.match(read('lib/flow-v2/flags.mjs'), /export const FLOW_V2 = true;/);
  const page = read('app/consultations/[slug]/page.tsx');
  const params = page.split('\n').find((line) => line.startsWith('export function generateStaticParams'));
  assert.ok(params, 'generateStaticParams line');
  assert.match(params, /\.\.\.\(FLOW_V2\?listHomeCatalog\(\)[^:]*:\[\]\)/);
  assert.match(page, /const item=FLOW_V2\?getCatalogItem\(slug\):null/);
  for (const item of listHomeCatalog()) assert.ok(!Object.hasOwn(consultationStories, item.id), `${item.id} collides with a story slug`);
});

// 상품 상세의 "받는 것" 그림 카드와 진행 3단계: 표(benefit-guide.mjs)·그림 파일·ko 사전이 서로 맞아야 한다.
test('benefit guide: every flow-v2 product has 3-5 illustrated cards, existing art, no repeated art, and ko copy', async () => {
  const { benefitGuide, FLOW_V2_BENEFIT_IDS } = await import('../../app/consultations/[slug]/_flow-v2/benefit-guide.mjs');
  const ko = JSON.parse(read('public/i18n/ko/catalog.json'));
  const text = (key) => key.split('.').reduce((node, part) => node?.[part], { catalog: ko.catalog ?? ko });
  const items = listHomeCatalog();
  assert.deepEqual([...FLOW_V2_BENEFIT_IDS].sort(), items.map(item => item.id).sort(), 'the table covers exactly the home catalog');
  for (const item of items) {
    const guide = benefitGuide(item);
    assert.ok(guide.cards.length >= 3 && guide.cards.length <= 5, `${item.id}: ${guide.cards.length} cards`);
    assert.deepEqual(guide.steps.map(step => step.id), ['input', 'reading', 'result'], item.id);
    const arts = [...guide.cards, ...guide.steps, ...(guide.sample ? [guide.sample] : [])].map(entry => entry.art);
    assert.equal(new Set(arts.map(art => art.src)).size, arts.length, `${item.id}: an art file is used twice`);
    for (const art of arts) {
      assert.ok(existsSync(new URL(`public${art.src}`, root)), `${item.id}: missing ${art.src}`);
      assert.ok(art.w > 0 && art.h > 0, `${item.id}: ${art.src} needs a reserved size`);
    }
    const keys = [...guide.cards.flatMap(card => [card.titleKey, card.textKey]), ...guide.steps.flatMap(step => [step.labelKey, step.textKey]),
      ...(guide.sample ? [guide.sample.altKey, guide.sample.captionKey] : [])].filter(Boolean);
    for (const key of keys) assert.ok(typeof text(key) === 'string' && text(key).trim(), `${item.id}: ko copy missing for ${key}`);
  }
});
