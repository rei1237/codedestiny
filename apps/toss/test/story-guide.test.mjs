import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import serviceCompat from '../service/vite-service.mjs';
import {quickGuideStories, guideGroups} from '../../../lib/brand/service-guide-webtoon.mjs';
import {homeStories} from '../../../lib/brand/home-stories.mjs';
import {readingComics} from '../../../lib/brand/reading-comics.mjs';
import {RECORD_SERVICES} from '../../../lib/records/service-registry.js';

for (const mode of ['production','private-simulation']) test('webtoon guide uses canonical stories and resolves original art: '+mode,async()=>{
 const plugin=serviceCompat();
 plugin.configResolved({mode});
 const source=await plugin.load.call({addWatchFile(){}},plugin.resolveId('virtual:service-guide'));
 const guide=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.deepEqual(guide.quickGuideStories,quickGuideStories);
 assert.deepEqual(guide.guideGroups,guideGroups);
 assert.equal(guide.artRoot,(mode==='production'?'https://code-destiny.com':'/__story-art')+'/images/story-comics');
 for (const {id} of homeStories) {
  const destination=id==='heukwol'?'/heukwol/?consult=1':RECORD_SERVICES.find(service=>service.id===id).href;
  assert.equal(guide.destinations[id],destination,id);
  assert.ok(existsSync(new URL('../../../public/images/story-comics/'+id+'/shelf.webp',import.meta.url)),id);
 }
 const ids=new Set([...homeStories.map(s=>s.id),...guide.quickGuideStories.map(s=>s.comic)]);
 for (const id of ids) {
  const story=readingComics[id];
  assert.ok(story.title && story.summary && story.panels.length===4,id);
  for (const [i,panel] of story.panels.entries()) {
   assert.ok(panel.text && panel.alt && panel.speaker,id);
   assert.ok(existsSync(new URL('../../../public/images/story-comics/'+id+'/'+(i+1)+'.webp',import.meta.url)),id);
  }
 }
});
