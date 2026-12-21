import test from 'node:test';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FREE_PROMO, FREE_PROMO_COPY_KO, freePromoDaysLeft, freePromoDayLabel } from '../../lib/marketing/free-promo.mjs';

const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('free promo countdown follows the KST calendar through the last millisecond', () => {
  const end = FREE_PROMO.endsAt;
  assert.equal(end, '2026-12-31T23:59:59.999+09:00');
  assert.equal(freePromoDaysLeft(end, Date.parse('2026-11-12T09:00:00+09:00')), 49);
  assert.equal(freePromoDayLabel(49), 'D-49');
  // Late on the eve and early on the final day of the promotion.
  assert.equal(freePromoDaysLeft(end, Date.parse('2026-12-30T23:59:00+09:00')), 1);
  assert.equal(freePromoDaysLeft(end, Date.parse('2026-12-31T00:01:00+09:00')), 0);
  assert.equal(freePromoDayLabel(0), 'D-DAY');
  assert.equal(freePromoDaysLeft(end, Date.parse('2026-12-31T23:59:59.999+09:00')), 0);
  assert.equal(freePromoDaysLeft(end, Date.parse('2027-01-01T00:00:00+09:00')), null);
  assert.equal(freePromoDayLabel(null), '');
});

test('free promo Korean copy, authored i18n and baked shell stay in sync', () => {
  const authored = { ...JSON.parse(read('i18n/authored/freePromo-01.json')), ...JSON.parse(read('i18n/authored/freePromo-02.json')) };
  for (const [key, ko] of Object.entries(FREE_PROMO_COPY_KO)) {
    const entry = authored['freePromo.' + key];
    assert.ok(entry, 'missing authored key freePromo.' + key);
    assert.equal(entry.ko, ko, 'ko drift: freePromo.' + key);
    assert.equal(Object.keys(entry).length, 12, 'freePromo.' + key + ' must cover 12 locales');
  }
  const shell = read('index.html');
  assert.ok(shell.includes(`data-ends="${FREE_PROMO.endsAt}"`), 'index.html banner must carry FREE_PROMO.endsAt');
  assert.ok(shell.includes('data-cd-trans="freePromo.badge">' + FREE_PROMO_COPY_KO.badge + '<'));
});

test('payment policy stays independent of marketing imports', () => {
  for (const path of ['lib/payment/free-fortune-policy.mjs', 'worker/lib/paid-feature-registry.js']) {
    assert.ok(!read(path).includes('free-promo'), path + ' must not read the display-only promo');
  }
});

test('the campaign stays inside Kkulkkul and leaves the public chooser and question flow clear', () => {
  const root = read('app/page.js');
  const shell = read('index.html');
  const yeongnyangi = read('app/yeongnyangi/_home/FortuneHome.tsx');
  const banner = read('app/components/FreePromoBanner.tsx');
  assert.doesNotMatch(root, /<FreePromoBanner\s*\/>/);
  assert.match(shell, /class="cdh-promo"/);
  assert.doesNotMatch(yeongnyangi, /FreePromoBanner/);
  assert.match(banner, /yeoni-cheer\.webp|FREE_PROMO_YEONI\.image/);
  assert.match(banner, /hero-480\.webp/);
  assert.match(banner, /<details className=\{styles\.list\}/);
});

test('free promo list shows only features that are already free and reachable', async () => {
  const { FREE_PROMO_GROUPS, FREE_PROMO_SAJU_ACTION, FREE_PROMO_YEONI, freePromoItemHref } = await import('../../lib/marketing/free-promo.mjs');
  const { isFreeFortuneFeatureKey } = await import('../../lib/payment/free-fortune-policy.mjs');
  const { existsSync } = await import('node:fs');
  const vm = await import('node:vm');
  const win = {};
  vm.runInNewContext(read('js/core/service-registry.js'), { window: win });
  const registry = win.__cdServiceRegistry;
  const authored = JSON.parse(read('i18n/authored/freePromo-01.json'));
  const shell = read('index.html');
  const actionOk = (action) => action === FREE_PROMO_SAJU_ACTION || registry.some(entry => entry.action === action);
  const shellDocument = new JSDOM(shell).window.document;
  const seen = new Set();
  for (const group of FREE_PROMO_GROUPS) {
    assert.ok(FREE_PROMO_COPY_KO[group.labelKey], 'group label ' + group.labelKey);
    for (const item of group.items) {
      assert.ok(!seen.has(item.id), 'duplicate item ' + item.id);
      seen.add(item.id);
      if (item.policyKey) {
        assert.ok(isFreeFortuneFeatureKey(item.policyKey, FREE_PROMO.endsAt), item.id + ': ' + item.policyKey + ' is not free in policy');
      } else {
        const entry = registry.find(e => e.id === item.freeStart);
        assert.ok(entry && ['무료 시작', '무료', '차트 공개'].includes(entry.price), item.id + ' must be a free-start service');
        if (item.action) assert.equal(entry.action, item.action, item.id + ' action drift');
      }
      const href = freePromoItemHref(item);
      if (item.action) assert.ok(actionOk(item.action), item.id + ' unknown action');
      else assert.ok(['js', 'jsx', 'tsx'].some(ext => existsSync(new URL('../../app' + href + 'page.' + ext, import.meta.url))), item.id + ' route missing: ' + href);
      const entry = authored['freePromo.item.' + item.id];
      assert.ok(entry && entry.ko === item.ko && Object.keys(entry).length === 12, 'authored drift: freePromo.item.' + item.id);
      assert.equal(shellDocument.querySelector('[data-cd-free-promo-item="'+item.id+'"]').getAttribute('href'),href);
    }
  }
  for (const paid of ['section_summary', 'section_daewun', 'saju_lifetime_bundle', 'saju_light']) {
    assert.ok(!FREE_PROMO_GROUPS.some(g => g.items.some(i => i.policyKey === paid)), paid + ' must not be advertised');
  }
  assert.ok(shell.includes(`href="${FREE_PROMO_YEONI.href}" data-cd-free-promo-yeoni`), 'index.html Yeoni entry missing');
});

test('campaign entries use existing actions and existing result sections', async () => {
 const {FREE_PROMO_GROUPS,FREE_PROMO_FEATURED,freePromoItemHref}=await import('../../lib/marketing/free-promo.mjs');
 const doc=new JSDOM(read('index.html')).window.document;
 const dynamic=read('js/saju-engine.js');
 for(const item of FREE_PROMO_GROUPS.flatMap(g=>g.items)){
  if(item.action)assert.equal(new URL(freePromoItemHref(item),'https://example.test').searchParams.get('action'),item.action);
  if(item.target)assert.ok(doc.getElementById(item.target)||dynamic.includes(item.target),'missing section '+item.target);
 }
 assert.equal(FREE_PROMO_GROUPS.flatMap(g=>g.items).length,23);
 assert.equal(FREE_PROMO_FEATURED.length,7);
 const {freePromoEndDateIso}=await import('../../lib/marketing/free-promo.mjs');
 assert.equal(freePromoEndDateIso('2026-12-31T23:59:59+09:00'),'2026-12-31');
 assert.equal(freePromoEndDateIso('2026-12-31T15:00:00Z'),'2027-01-01');
 for(const item of FREE_PROMO_FEATURED){
  const card=doc.querySelector('#cdQuickServices [data-cd-service-id="'+item.serviceId+'"]');
  assert.ok(card,'missing catalog identity '+item.serviceId);
  assert.equal(card.getAttribute('href'),freePromoItemHref(item));
 }
 for(const card of doc.querySelectorAll('#cdQuickServices > a')){
  assert.ok(card.querySelector('img'));assert.equal(card.querySelectorAll('a,button').length,0);
 }
 assert.ok(doc.querySelector('.cdh-promo__cta').compareDocumentPosition(doc.getElementById('cdQuickServices'))&4,'primary CTA precedes feature list');
});

test('stage 6 free card list covers every promo item and keeps the chip markup behind its rollback flag', async () => {
  const { FREE_PROMO_GROUPS, FREE_PROMO_CATALOG, FREE_PROMO_FEATURED } = await import('../../lib/marketing/free-promo.mjs');
  const { GUIDED_FREE_LIST_ENABLED } = await import('../../lib/guided-flow/flags.mjs');
  const { existsSync } = await import('node:fs');
  assert.equal(typeof GUIDED_FREE_LIST_ENABLED, 'boolean');
  const ids = FREE_PROMO_GROUPS.flatMap(group => group.items.map(item => item.id));
  assert.deepEqual(Object.keys(FREE_PROMO_CATALOG).sort(), [...ids].sort());
  const authored = [JSON.parse(read('i18n/authored/freePromo-01.json')), JSON.parse(read('i18n/authored/freePromo-02.json'))];
  const authoredKo = key => authored.map(file => file[key]?.ko).find(Boolean);
  for (const id of ids) {
    const meta = FREE_PROMO_CATALOG[id];
    assert.match(meta.image, /^\/images\/(service-introductions|free-list)\/[a-z0-9-]+-320\.webp$/, id);
    assert.ok(existsSync(new URL('../../public' + meta.image, import.meta.url)), meta.image);
    assert.ok(Number.isInteger(meta.minutes) && meta.minutes >= 1 && meta.minutes <= 5, id);
    // ko 사전과 표시 원문이 같아야 한다(번역 키가 원문을 덮어쓰지 않게).
    assert.equal(authoredKo('freePromo.desc.' + id), meta.description, id);
    const featured = FREE_PROMO_FEATURED.find(item => item.id === id);
    if (featured) assert.equal(featured.description, meta.description, id);
  }
  for (const key of ['freeBadge', 'minutes']) assert.equal(authoredKo('freePromo.' + key), FREE_PROMO_COPY_KO[key]);
  const banner = read('app/components/FreePromoBanner.tsx');
  // 켬: 카드 목록, 끔: 이전 칩 목록. 두 갈래 모두 같은 주소·data 속성·aria-current 를 쓴다.
  assert.match(banner, /GUIDED_FREE_LIST_ENABLED\?<details className=\{styles\.list\}/);
  assert.match(banner, /:\s*<details className=\{styles\.list\} ref=\{list\}><summary>\{t\('all'\)\}<\/summary><div className=\{styles\.groups\}>/);
  assert.match(banner, /<ul className=\{styles\.chips\}>/);
  assert.equal(banner.match(/data-cd-free-promo-item=\{item\.id\}/g)?.length, 3);
});
