import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogEntries } from '../../lib/marketing/explore-catalog.mjs';
import { PICK_CONCERNS, PICK_MODES, PICK_SIZE, drawPicks, pickCandidates, pickReasonKeys, pickReasons } from '../../lib/marketing/explore-picks.mjs';

const json = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
const registry = json('lib/marketing/yehwa-home.generated.json');
const copy = json('public/i18n/ko/catalog.json');
// 무료 기간 안과 끝난 뒤. 무료가 줄어도 고를 것이 남아야 한다.
const days = ['2026-12-28T12:00:00+09:00', '2027-01-02T12:00:00+09:00'];
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const each = run => {
  for (const day of days) {
    const entries = catalogEntries(registry, copy, Date.parse(day));
    for (const { id } of PICK_CONCERNS) for (const mode of PICK_MODES) run(pickCandidates(entries, id, mode), id, mode, `${day} ${id} ${mode}`);
  }
};

test('두 번 누른 열두 조합마다 고를 것이 여섯 개 이상이고, 고민에 딱 맞는 것이 앞에 온다', () => {
  each((candidates, id, mode, label) => {
    assert.ok(candidates.length >= 6, `${label}: ${candidates.length}`);
    assert.equal(candidates[0].tier, 1, `${label}: 딱 맞는 카드가 없다`);
  });
});

test('무료로 고르면 무료이거나 무료로 시작하는 것만, 깊게 고르면 상담만 나온다', () => {
  each((candidates, id, mode, label) => {
    for (const { entry } of candidates) {
      if (mode === 'free') assert.ok(entry.free || entry.freeStart, `${label}: ${entry.id}`);
      if (mode === 'deep') assert.ok(entry.purchasable, `${label}: ${entry.id}`);
      assert.notEqual(entry.kind, 'pass', `${label}: ${entry.id}`);
    }
  });
});

test('다시 뽑아도 늘 서로 다른 세 장이고, 추천 이유도 세 장이 다르다', () => {
  each((candidates, id, mode, label) => {
    const next = random(7);
    let seen = [];
    for (let turn = 0; turn < 40; turn += 1) {
      const picks = drawPicks(candidates, { seen, random:next });
      const ids = picks.map(({ entry }) => entry.id);
      assert.equal(new Set(ids).size, PICK_SIZE, label);
      assert.ok(ids.every(item => !seen.slice(-PICK_SIZE).includes(item)), `${label}: 방금 본 카드가 바로 다시 나왔다`);
      assert.equal(new Set(pickReasons(picks, id, mode)).size, PICK_SIZE, `${label}: ${ids}`);
      seen = [...seen, ...ids];
    }
  });
});

test('추천 이유는 그 카드에 맞는 것만 붙는다', () => {
  each((candidates, id, mode) => {
    for (const pick of candidates) {
      const keys = pickReasonKeys(pick, id, mode);
      assert.ok(new Set(keys).size >= PICK_SIZE, pick.entry.id);
      assert.equal(keys.includes(`${id}.${mode}`), pick.tier === 1, pick.entry.id);
      assert.equal(keys.includes('need.partner'), pick.entry.need === 'partner', pick.entry.id);
    }
  });
});
