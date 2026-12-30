import test from 'node:test';
import assert from 'node:assert/strict';
import {standaloneDetails, standaloneDetailFields} from '../../lib/cms/standalone-detail.mjs';
import {catDetailFields} from '../../lib/cms/cat-detail.mjs';
import {readingGuideIntros, readingIntros} from '../../app/yeongnyangi/_lib/reading-intros.mjs';

test('each standalone and Yeongnyangi reading opens with a distinct question and a scoped introduction', () => {
  const titles = new Set();
  const intros = new Set();
  function check(id, title, intro) {
    assert.match(title, /^[^?]+\?$/u, id);
    assert.ok(intro.trim(), id);
    assert.ok(!titles.has(title), id);
    assert.ok(!intros.has(intro), id);
    titles.add(title);
    intros.add(intro);
  }
  for (const [path, detail] of Object.entries(standaloneDetails)) {
    const {prefix, focus, lead} = detail;
    check(path, focus, lead);
    const title = standaloneDetailFields[prefix + '.focus'];
    const intro = standaloneDetailFields[prefix + '.lead'];
    assert.equal(title.page, path + '/');
    assert.equal(title.base, focus);
    if (path === '/saju/lotto-ritual') {
      assert.equal(intro, undefined);
      assert.match(lead, /당첨 가능성을 예측할 수는 없어요/);
    } else {
      assert.equal(intro.page, title.page);
      assert.equal(intro.base, lead);
      assert.ok(lead.length <= intro.max);
    }
  }
  // Existing published copy must remain valid even though the default is shorter.
  assert.ok(standaloneDetailFields['detail.standalone.saju-ai-prompt-card.lead'].max >= 134);
  for (const [key, title] of Object.entries(catDetailFields)) {
    if (!key.endsWith('.title')) continue;
    const intro = catDetailFields[key.replace(/\.title$/, '.intro')];
    assert.equal(intro.page, title.page);
    check(key, title.base, intro.base);
  }
});

test('guide and consultation defaults stay independent while sharing the existing CTA and FAQ', () => {
  const domains = Object.keys(readingIntros).filter(id => !id.startsWith('fusion-'));
  assert.deepEqual(Object.keys(readingGuideIntros).sort(), domains.sort());
  for (const domain of domains) {
    const guide = readingGuideIntros[domain];
    const reading = readingIntros[domain];
    for (const key of ['title', 'intro', 'cta', 'faq', 'answer']) {
      const field = catDetailFields['detail.cat.guide.' + domain + '.' + key];
      assert.equal(field.page, '/yeongnyangi/readings/' + domain + '/');
      assert.equal(field.base, guide[key]);
      const input = catDetailFields['detail.cat.' + domain + '.' + key];
      assert.equal(input.page, '/yeongnyangi/fortune/');
      assert.equal(input.base, reading[key]);
      if (key === 'title' || key === 'intro') assert.notEqual(guide[key], reading[key]);
      else assert.equal(guide[key], reading[key]);
    }
  }
});
