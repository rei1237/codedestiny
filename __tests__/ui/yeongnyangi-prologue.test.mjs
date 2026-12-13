import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { renderStoryLibrary } from '../../lib/marketing/home-story-library.mjs';
import { mountStoryLibrary } from '../../js/core/home-story-library.mjs';
import { PROLOGUE } from '../../lib/yeongnyangi/prologue.mjs';

test('the retired comic cover, reader route and page images are absent', () => {
  assert.doesNotMatch(renderStoryLibrary(), /data-serial-(latest|resume)|yeoni-prologue/);
  assert.ok(!existsSync('app/yeongnyangi/season-1/prologue/page.tsx'));
  assert.ok(!existsSync('public/images/webtoons/yeoni-prologue/01-720.webp'));
  assert.ok(!existsSync('content/yeongnyangi/season-1/ep6/01-720.webp'));
});

test('the shelf keeps the most recently read episode separate from the latest published episode', async t => {
  const dom = new JSDOM(`<section class="yh-library" data-prologue-pages="${PROLOGUE.pages.length}"><a data-serial-latest></a><a data-serial-resume hidden></a></section>`, {url:'https://example.test/ggulggul/',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  const win = dom.window;
  const labels = JSON.parse(readFileSync('public/i18n/en.json', 'utf8')).home.shelf;
  win.cdTranslate = (key, vars) => labels[key.split('.').at(-1)].replace(/\{(\w+)\}/g, (_, name) => vars[name]);
  let enter, requests = 0;
  win.IntersectionObserver = class {
    constructor(callback) { enter = () => callback([{isIntersecting:true}]); }
    observe() {}
  };
  const latestEpisode = {no:2, slug:'ep2', href:'/yeongnyangi/season-1/ep2/', pages:12};
  win.fetch = async path => {
    assert.equal(path, '/assets/yeongnyangi/season-1/published.json');
    requests++;
    return {ok:true,json:async () => [latestEpisode]};
  };
  const progressKey = 'cd:webtoon:yeoni-s1-ep1:page';
  win.localStorage.setItem(progressKey, '4');
  win.localStorage.setItem('cd:webtoon:yeoni-s1-ep2:page', '2');
  win.localStorage.setItem('cd:webtoon:last-read', progressKey);
  mountStoryLibrary(win.document.querySelector('.yh-library'));
  assert.equal(requests, 0, 'the shelf only loads the episode manifest when reached');
  enter();
  await new Promise(resolve => setTimeout(resolve, 0));
  const latest = win.document.querySelector('[data-serial-latest]');
  const resume = win.document.querySelector('[data-serial-resume]');
  assert.equal(latest.pathname, latestEpisode.href);
  assert.equal(latest.hash, '');
  assert.equal(resume.hidden, false);
  assert.equal(resume.pathname, PROLOGUE.href);
  assert.equal(resume.hash, '#p-04');
  assert.equal(resume.textContent, 'Continue episode 1, page 4');
  assert.equal(latest.textContent, 'Read the latest episode (2)');
  assert.equal(resume.dataset.cdOriginText, '1화 4쪽 이어보기');
  win.localStorage.setItem('cd:webtoon:last-read', 'cd:webtoon:yeoni-s1-ep2:page');
  win.dispatchEvent(new win.Event('pageshow'));
  assert.equal(resume.pathname, latestEpisode.href);
  assert.equal(resume.hash, '#p-02');
  win.localStorage.setItem(progressKey, String(PROLOGUE.pages.length));
  win.localStorage.setItem('cd:webtoon:yeoni-s1-ep2:page', '-1');
  win.dispatchEvent(new win.Event('pageshow'));
  assert.equal(resume.hidden, true, 'completed and invalid bookmarks do not offer resume');
  assert.equal(requests, 1);
});
