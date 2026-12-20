import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {JSDOM} from 'jsdom';
import {readingComics, readingComicPanelSize} from '../../lib/brand/reading-comics.mjs';
import {basicFortuneStories} from '../../lib/brand/basic-fortune-stories.mjs';
import {homeStories} from '../../lib/brand/home-stories.mjs';

import {masterEpisodes} from '../../lib/brand/master-episodes.mjs';

const numberOfCuts={
  heukwol:16, 'love-secret':10, 'new-year':10, 'life-book':10, tea:10, neo:10, codex:10, fusion:10,
  ziwei:8, astrology:8, vedic:8, 'sukuyo-compat':8, 'legacy-naming':8, karma:8,
  'basic-saju':8, 'basic-tarot':8, 'basic-ziwei':8, 'basic-astrology':8, 'basic-vedic':8, 'basic-sukuyo':8,
  'neo-education':6, 'yeoni-beauty':6,
};
async function assertSize(path,width,height){
  const meta=await sharp('public'+path.split('?')[0]).metadata();
  assert.deepEqual([meta.width,meta.height],[width,height],path);
}

test('22 master episodes have 22 covers and 194 panels with their own art, text and matching dimensions',async()=>{
  assert.deepEqual(Object.keys(masterEpisodes).sort(),Object.keys(numberOfCuts).sort());
  const expertIds=new Set(homeStories.map(({id})=>id));
  const files=new Set();
  for(const [id,episode] of Object.entries(masterEpisodes)){
    assert.ok(episode.title&&episode.name&&episode.summary,id);
    assert.equal(episode.cuts.length,numberOfCuts[id],id);
    for(const frame of [episode.cover,...episode.cuts]){
      assert.ok(frame.alt.trim()&&frame.src.startsWith('/images/master-episodes/'+id+'/'),id);
      assert.ok(!files.has(frame.src),frame.src);
      files.add(frame.src);
      await assertSize(frame.src,frame.w,frame.h);
    }
    for(const frame of episode.cuts){
      assert.ok(frame.lines.length&&frame.lines.every(line=>typeof line.speaker==='string'&&line.text.trim()),frame.src);
    }
    const art='/images/story-comics/'+id+'/';
    if(id.startsWith('basic-'))await assertSize(art+'cover-320.webp',320,213);
    if(expertIds.has(id)||id.startsWith('basic-'))await assertSize(art+'cover-640.webp',640,427);
    if(expertIds.has(id))await assertSize(art+'shelf.webp',320,400);
  }
  assert.equal(files.size,22+194);
});

test('each illustrated guide connects a concrete question and three takeaways to its own artwork',()=>{
  for(const [id,episode] of Object.entries(masterEpisodes)){
    assert.match(episode.question, /[?]$/, id);
    assert.equal(episode.points.length,3,id);
    assert.equal(new Set(episode.points.map(point=>point.cut)).size,3,id);
    for(const {cut,title,description} of episode.points){
      assert.ok(Number.isInteger(cut) && episode.cuts[cut-1], id);
      assert.ok(title.trim() && description.trim(), id);
    }
  }
});

test('seven complementary guides keep their existing numbered illustrations',async()=>{
  assert.deepEqual(Object.keys(readingComics).sort(),['cat','crystals','daily','faq','guide','honey','moonlit']);
  for(const [id,comic] of Object.entries(readingComics)){
    assert.ok(comic.title&&comic.summary,id);
    assert.equal(comic.panels.length,4,id);
    assert.equal(new Set(comic.panels.map(panel=>panel.topic)).size,comic.panels.length,id);
    for(const [index,panel] of comic.panels.entries()){
      assert.ok(panel.alt&&panel.speaker&&panel.text&&panel.topic,id);
      assert.ok(Number.isInteger(panel.speakerX)&&panel.speakerX>0&&panel.speakerX<100,id);
      await assertSize('/images/story-comics/'+id+'/'+(index+1)+'.webp',readingComicPanelSize.width,readingComicPanelSize.height);
    }
    if(['guide','moonlit'].includes(id))await assertSize('/images/story-comics/'+id+'/cover-320.webp',320,213);
  }
});

test('the new year episode explains the yearly domains through a decision with Neo',()=>{
  const lines=masterEpisodes['new-year'].cuts.flatMap(frame=>frame.lines);
  assert.equal(lines[0].speaker,'손님');
  assert.equal(lines[1].speaker,'네오');
  const copy=lines.map(line=>line.text).join(' ');
  for(const domain of ['사주','돈','직업','애정','대인관계','건강','1월부터 12월'])assert.ok(copy.includes(domain),domain);
});

test('home basic contents match the published guides and links', async () => {
  const {window} = new JSDOM(await readFile('index.html','utf8'));
  try {
    for (const [id,story] of Object.entries(basicFortuneStories)) {
      // 2026-12-11 홈 재구성: 카드(<a data-deck-basic>) 아래 접힌 장 목록이 같은 항목(<li>)에 있다.
      const tile = window.document.querySelector('[data-deck-basic="' + id + '"]').closest('li');
      assert.equal(tile.querySelector('summary').textContent, '볼 수 있는 풀이');
      const links = [...tile.querySelectorAll('details ol a')];
      assert.deepEqual(links.map(link => link.lastElementChild.textContent),story.chapters);
      assert.deepEqual(links.map(link => link.getAttribute('href')),story.chapters.map((_,i) => '/' + id + '/guide/#chapter-' + (i + 1)));
    }
  } finally { window.close(); }
});
