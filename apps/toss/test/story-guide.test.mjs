import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import serviceCompat,{episodeAssetPath} from '../service/vite-service.mjs';
import {quickGuideStories, guideGroups} from '../../../lib/brand/service-guide-webtoon.mjs';
import {homeStories} from '../../../lib/brand/home-stories.mjs';
import {readingComics} from '../../../lib/brand/reading-comics.mjs';
import {masterEpisodes,basicEpisodeArtRevision} from '../../../lib/brand/master-episodes.mjs';
import {RECORD_SERVICES} from '../../../lib/records/service-registry.js';

for (const mode of ['production','private-simulation','toss-offline']) test('webtoon guide uses canonical stories and resolves original art: '+mode,async()=>{
 const plugin=serviceCompat();
 plugin.configResolved({mode});
 const source=await plugin.load.call({addWatchFile(){}},plugin.resolveId('virtual:service-guide'));
 const guide=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.deepEqual(guide.quickGuideStories,quickGuideStories);
 assert.deepEqual(guide.guideGroups,guideGroups);
 const base=mode==='production'?'https://code-destiny.com':mode==='private-simulation'?'/__story-art':'';
 assert.equal(guide.artRoot,base+'/images/story-comics');
 assert.equal(guide.episodeOrigin,base);
 for (const {id} of homeStories) {
  const destination=id==='heukwol'?'/heukwol/?consult=1':RECORD_SERVICES.find(service=>service.id===id).href;
  assert.equal(guide.destinations[id],destination,id);
  const feature=id==='heukwol'?'heukwol-warning-consultation':id==='sukuyo-compat'?'sukuyo-compatibility-ai':RECORD_SERVICES.find(service=>service.id===id).featureKey;
  assert.equal(guide.featureKeys[id],['tea','codex'].includes(id)?undefined:feature,id);
 }
 assert.deepEqual(Object.keys(guide.destinations).sort(),homeStories.map(s=>s.id).sort());
 const ids=new Set(guide.quickGuideStories.map(s=>s.comic).filter(id=>!masterEpisodes[id]));
 assert.deepEqual(ids,new Set(['daily','cat']));
 for (const id of ids) {
  const story=readingComics[id];
  assert.ok(story.title && story.summary && story.panels.length,id);
  for (const [i,panel] of story.panels.entries()) {
   assert.ok(panel.text && panel.alt && panel.speaker,id);
   assert.ok(existsSync(new URL('../../../public/images/story-comics/'+id+'/'+(i+1)+'.webp',import.meta.url)),id);
  }
 }
});

test('22 master episodes have 194 independent cuts and 22 covers with accessible text',()=>{
 const ids=[...homeStories.map(s=>s.id),'basic-saju','basic-tarot','basic-ziwei','basic-sukuyo','basic-astrology','basic-vedic','neo-education','yeoni-beauty'];
 assert.equal(ids.length,22);
 assert.deepEqual(Object.keys(masterEpisodes).sort(),ids.sort());
 const paths=new Set();
 for(const [id,story] of Object.entries(masterEpisodes)){
  assert.ok(story.name && story.title && story.summary,id);
  assert.ok(story.cuts.length>=6,id);
  if(id.startsWith('basic-'))assert.equal(story.cuts.length,8,id);
  if(id==='heukwol')assert.equal(story.cuts.length,16);
  for(const [index,art] of [story.cover,...story.cuts].entries()){
   const original='/images/master-episodes/'+id+'/'+(index?String(index).padStart(2,'0'):'cover')+'.webp';
   assert.equal(art.src,original+(id.startsWith('basic-')?'?v='+basicEpisodeArtRevision:''));
   assert.equal(episodeAssetPath(art.src,basicEpisodeArtRevision),original);
   assert.ok(art.w>0&&art.h>0&&art.alt,art.src);
   paths.add(original);
   if(index)for(const line of art.lines)assert.ok(typeof line.speaker==='string'&&line.text.trim(),art.src);
  }
 }
 assert.equal(paths.size,22+194);
});

test('every master episode image is present for release and offline simulation',async()=>{
 const missing=[];
 for(const episode of Object.values(masterEpisodes))for(const {src,w,h} of [episode.cover,...episode.cuts]){
  const file=fileURLToPath(new URL('../../../public'+src,import.meta.url));
  if(!existsSync(file)){missing.push(src);continue;}
  const {format,width,height}=await sharp(file).metadata();
  assert.deepEqual([format,width,height],['webp',w,h],src);
 }
 assert.equal(missing.length,0,'Missing '+missing.length+' assets, first '+missing[0]);
});

test('episode packaging rejects unexpected paths and stale revisions',()=>{
 for(const file of ['basic-saju/cover.webp?v=stale','basic-saju/../cover.webp','neo/01.webp?x=1','neo/01.webp?v='+basicEpisodeArtRevision,'basic-saju/01.webp?v='+basicEpisodeArtRevision+'&extra=1']){
  assert.throws(()=>episodeAssetPath('/images/master-episodes/'+file,basicEpisodeArtRevision),/Unexpected webtoon art path/);
 }
});
