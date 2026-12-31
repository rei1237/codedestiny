const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

test('대표 상담 편지의 첫 세 장과 웹툰 네 장은 스크립트 없이도 원래 경로를 보존한다', () => {
  const dom = new JSDOM(fs.readFileSync('public/ggulggul/index.html', 'utf8'), {virtualConsole: new VirtualConsole()});
  try {
    const section = dom.window.document.getElementById('cdSignatureConsult');
    const cards = [...section.querySelectorAll('.yh-featured-grid > article[data-picker-featured]')];
    assert.deepEqual(cards.map(card => card.querySelector('a.gk-card').dataset.featureKey), [
      'love-secret-ai-consultation', 'new-year-ai-consultation', 'life-book-ai-consultation', 'heukwol-warning-consultation',
    ]);
    const comics = [
      '/consultations/love-secret/#story', '/consultations/new-year/#story',
      '/consultations/life-book/#story', '/heukwol/#heukwol-story',
    ];
    for (const [index, card] of cards.entries()) {
      const preview = card.querySelector('details.yh-chapter-preview');
      assert.ok(preview && !preview.open);
      assert.match(preview.querySelector('summary').textContent, /챕터 자세히 보기/);
      assert.ok(preview.querySelector('.yh-chapter-preview__titles li'));
      const comic = card.querySelector('a.yh-webtoon-action');
      assert.equal(comic.getAttribute('href'), comics[index]);
      assert.match(comic.textContent, /웹툰으로 알아보기/);
      // 작은·가로 카드의 한 줄 행동(웹툰 | 목차)용 짧은 글자는 읽기 이름에서 빠진다 — 긴 글자(또는 aria-label)가 이름을 맡는다.
      for (const host of [comic, preview.querySelector('summary')]) assert.equal(host.querySelector('.yh-featured-short')?.getAttribute('aria-hidden'), 'true');
      assert.equal(comic.parentElement.closest('a, button, summary'), null);
      assert.equal(card.closest('[hidden], [inert], details'), null);
      assert.ok(card.querySelector('a.gk-card[href]'));
      assert.ok(card.querySelector('img[width][height]'));
    }
    assert.equal(section.querySelector('[data-sig-banner]'), null);
    const slides = [...section.querySelectorAll('[data-signature-letter-slide]')];
    assert.deepEqual(slides.slice(0, 3).map(el => el.dataset.cdService), ['fusion-fortune', 'new-year-ai', 'heukwol']);
    const warning = section.querySelectorAll('a[data-feature-key="heukwol-warning-consultation"]');
    assert.equal(warning.length, 2);
    for (const link of warning) {
      assert.equal(link.getAttribute('href'), '/heukwol/');
      assert.equal(link.hasAttribute('data-pvw-paid'), false);
    }
    const education = section.querySelectorAll('[data-neo-education-entry]');
    assert.equal(education.length, 1);
    assert.equal(education[0].querySelector('a').getAttribute('href'), '/neo-education/');
    assert.equal(education[0].closest('[hidden], [inert], details'), null);
  } finally {
    dom.window.close();
  }
});
