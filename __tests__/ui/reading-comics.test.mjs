import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {JSDOM} from 'jsdom';
import {readingComics} from '../../lib/brand/reading-comics.mjs';
import {basicFortuneStories} from '../../lib/brand/basic-fortune-stories.mjs';
import {homeStories} from '../../lib/brand/home-stories.mjs';

test('published comic pages and book covers match the reader dimensions', async () => {
  const expertIds = new Set(homeStories.map(({id}) => id));
  for (const [id, comic] of Object.entries(readingComics)) {
    assert.ok(comic.title && comic.summary, id);
    assert.equal(comic.panels.length, 4, id);
    const sizes = comic.panels.map((panel, index) => {
      assert.ok(panel.alt && panel.speaker && panel.text, id);
      return [(index + 1) + '.webp', 720, 840];
    });
    if (id.startsWith('basic-') || ['guide','moonlit'].includes(id)) sizes.push(['cover-320.webp',320,213]);
    if (expertIds.has(id) || id.startsWith('basic-')) sizes.push(['cover-640.webp',640,427]);
    if (expertIds.has(id)) sizes.push(['shelf.webp',320,400]);
    for (const [file,width,height] of sizes) {
      const meta = await sharp('public/images/reading-comics/' + id + '/' + file).metadata();
      assert.deepEqual([meta.width, meta.height],[width,height],id + '/' + file);
    }
  }
});

test('home basic contents match the published guides and links', async () => {
  const {window} = new JSDOM(await readFile('index.html','utf8'));
  try {
    for (const [id,story] of Object.entries(basicFortuneStories)) {
      const tile = window.document.querySelector('[data-deck-basic="' + id + '"]');
      assert.equal(tile.querySelector('summary').textContent, '볼 수 있는 풀이');
      const links = [...tile.querySelectorAll('details ol a')];
      assert.deepEqual(links.map(link => link.lastElementChild.textContent),story.chapters);
      assert.deepEqual(links.map(link => link.getAttribute('href')),story.chapters.map((_,i) => '/' + id + '/guide/#chapter-' + (i + 1)));
    }
  } finally { window.close(); }
});
