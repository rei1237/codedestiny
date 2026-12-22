import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogEntries } from '../../lib/marketing/explore-catalog.mjs';
import { pickConsultations, CARD_SPREAD_SIZE } from '../../lib/catalog/consultation-picks.mjs';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const registry = JSON.parse(read('lib/marketing/yehwa-home.generated.json'));
const copy = JSON.parse(read('public/i18n/ko/catalog.json'));
const entries = catalogEntries(registry, copy);

test('하단 카드 덱은 지금 상담을 빼고 그림이 있는 상담 다섯 장, 같은 고민 묶음은 둘까지만 앞에 둔다', () => {
  const self = entries.find(entry => entry.id === 'love-now');
  const picks = pickConsultations(entries, { currentId: 'love-now' });
  assert.equal(picks.length, CARD_SPREAD_SIZE);
  assert.ok(picks.every(pick => pick.id !== 'love-now' && pick.href.startsWith('/consultations/') && pick.image));
  const groups = picks.map(pick => entries.find(entry => entry.id === pick.id).group);
  assert.deepEqual(groups.slice(0, 2), [self.group, self.group]);
  assert.ok(groups.slice(2).every(group => group !== self.group));
  // 이야기 슬러그는 같은 상품 키로 자기 상품을 뺀다.
  const byKey = pickConsultations(entries, { currentId: 'love-secret', featureKey: self.featureKey });
  assert.ok(!byKey.some(pick => pick.id === 'love-now'));
});

test('카드는 뒤집기 버튼, 이동은 공개 패널의 실제 링크이고 두 상세 화면 모두 덱을 그린다', () => {
  const component = read('app/consultations/ConsultationCardSpread.tsx');
  assert.match(component, /aria-pressed=\{open\}/);
  assert.match(component, /className=\{styles\.reveal\}[^>]*data-cd-cross-sell=\{from\}/);
  assert.match(component, /<a href=\{card\.href\}>/);
  assert.match(read('app/consultations/consultation-card-spread.module.css'), /prefers-reduced-motion: reduce/);
  assert.match(read('app/consultations/[slug]/page.tsx'), /<ConsultationCardSpread picks=\{consultationPicks\(slug,priceKey\)\}/);
  assert.match(read('app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx'), /<ConsultationCardSpread picks=\{picks\}/);
});
