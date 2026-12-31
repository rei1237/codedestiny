import test from 'node:test';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dailyConsultations, isDailyConsultationOnSale } from '../../components/fortune/scroll/daily-consultations.mjs';
import { RECORD_SERVICES } from '../../lib/records/service-registry.js';
import { consultationStories } from '../../lib/brand/consultation-stories.mjs';
import { masterEpisodes } from '../../lib/brand/master-episodes.mjs';

test('recommendations use current sale entries and published consultation covers', () => {
  const all = new Map();
  for (const system of ['saju','sukuyo','vedic','number','tarot','zodiac','animal']) {
    for (const signal of ['연애','지출','이직','답장','결정','변화','휴식','바람']) {
      const rows = dailyConsultations(system,[signal]);
      assert.ok(rows.length > 0 && rows.length <= 2);
      for (const row of rows) all.set(row.id,row);
    }
  }
  assert.ok(all.size >= 10);
  for (const [id, row] of all) {
    const service = RECORD_SERVICES.find(item => item.id === id);
    assert.ok(isDailyConsultationOnSale(service.featureKey));
    assert.equal(row.name, service.name);
    assert.equal(row.href, '/consultations/'+id+'/');
    assert.ok(consultationStories[id] && masterEpisodes[id]);
    assert.equal(row.image, '/images/story-comics/'+id+'/cover-640.webp');
    assert.ok(existsSync(new URL('../../public'+row.image, import.meta.url)));
  }
  for (const id of ['missing','tarot-myeongri-three-card']) assert.equal(isDailyConsultationOnSale(id),false);
});

test('prioritize the reading, cap and deduplicate, never forward the signal', () => {
  const rows = dailyConsultations('saju',['직장','지출','관계','홍길동 1999-03-04']);
  assert.deepEqual(rows.map(row=>row.id),['life-book','ziwei','tea']);
  assert.doesNotMatch(JSON.stringify(rows),/홍길동|1999/);
  assert.deepEqual(dailyConsultations('tarot',['안부','연락']).map(row=>row.id),['tea','karma']);
  assert.equal(dailyConsultations('zodiac',['별자리']).length,1);
  assert.equal(dailyConsultations('saju',[]).length,0);
});

test('the daily reading returns to sale at the configured end of the promotion', t => {
  const end = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
  t.mock.timers.enable({apis: ['Date'], now: end - 1});
  assert.equal(isDailyConsultationOnSale('daily-fortune-reading'), false);
  t.mock.timers.setTime(end);
  assert.equal(isDailyConsultationOnSale('daily-fortune-reading'), true);
});
