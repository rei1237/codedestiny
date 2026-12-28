import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';
import { accessOf, isFree } from '../../lib/marketing/explore-view.mjs';
import { PICK_CONCERNS, PICK_MODES, PICK_SIZE, drawPicks, pickCandidates, pickReasonKeys, pickReasons } from '../../lib/marketing/explore-picks.mjs';

const json = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
const cards = exploreCards(json('lib/marketing/yehwa-home.generated.json'), json('public/i18n/ko/catalog.json'));
// 추천 이유 문구. 키가 하나라도 없으면 화면에 빈 줄이 나온다.
const reasons = json('public/i18n/ko/explore.json').explore.reason;
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const each = run => {
  // 무료 행사 중(true)과 끝난 뒤(false). 무료가 줄어도 고를 것이 남아야 한다.
  for (const promo of [true, false]) {
    for (const { id } of PICK_CONCERNS) for (const mode of PICK_MODES) run(pickCandidates(cards, id, mode, promo), id, mode, promo, `행사 ${promo} ${id} ${mode}`);
  }
};

test('두 번 누른 열두 조합마다 고를 것이 여섯 개 이상이고, 고민에 딱 맞는 것이 앞에 온다', () => {
  each((candidates, id, mode, promo, label) => {
    assert.ok(candidates.length >= 6, `${label}: ${candidates.length}`);
    assert.equal(candidates[0].tier, 1, `${label}: 딱 맞는 카드가 없다`);
  });
});

test('무료로 고르면 무료이거나 무료로 시작하는 것만, 깊게 고르면 상담만 나온다', () => {
  each((candidates, id, mode, promo, label) => {
    for (const { card } of candidates) {
      if (mode === 'free') assert.ok(isFree(card, promo), `${label}: ${card.id}`);
      if (mode === 'deep') assert.ok(['won', 'from'].includes(accessOf(card, promo).k), `${label}: ${card.id}`);
      assert.ok(!card.read, `${label}: ${card.id}`);
    }
  });
});

test('다시 뽑아도 늘 서로 다른 세 장이고, 추천 이유도 세 장이 다르다', () => {
  each((candidates, id, mode, promo, label) => {
    const next = random(7);
    let seen = [];
    for (let turn = 0; turn < 40; turn += 1) {
      const picks = drawPicks(candidates, { seen, random:next });
      const ids = picks.map(({ card }) => card.id);
      assert.equal(new Set(ids).size, PICK_SIZE, label);
      assert.ok(ids.every(item => !seen.slice(-PICK_SIZE).includes(item)), `${label}: 방금 본 카드가 바로 다시 나왔다`);
      assert.equal(new Set(pickReasons(picks, id, mode, promo)).size, PICK_SIZE, `${label}: ${ids}`);
      seen = [...seen, ...ids];
    }
  });
});

test('추천 이유는 그 카드에 맞는 것만 붙는다', () => {
  each((candidates, id, mode, promo) => {
    for (const pick of candidates) {
      const keys = pickReasonKeys(pick, id, mode, promo);
      for (const key of keys) assert.ok(key.split('.').reduce((node, part) => node?.[part], reasons), `문구가 없는 이유 ${key}`);
      assert.ok(new Set(keys).size >= PICK_SIZE, pick.card.id);
      assert.equal(keys.includes(`${id}.${mode}`), pick.tier === 1, pick.card.id);
      assert.equal(keys.includes('need.partner'), pick.card.need === 'partner', pick.card.id);
    }
  });
});
