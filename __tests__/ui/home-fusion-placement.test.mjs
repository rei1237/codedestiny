import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {createAssetCacheKeys} from '../../scripts/lib/asset-cache-keys.mjs';
import {exploreCard} from '../fixtures/explore-cards.mjs';
import {FEATURE_KEY_PRICE_TABLE} from '../../worker/lib/paid-feature-registry.js';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const d=new JSDOM(html).window.document;
test('fusion lives in the home consultation letter and on one Explore card without a standalone duplicate',()=>{
 const section=d.querySelector('#cdSignatureConsult');
 const popup=section.querySelector('[data-signature-letter-slide][data-cd-service="fusion-fortune"]');
 assert.ok(popup);
 // 2026-12-28: 초융합 비교 카드는 둘러보기로 합쳤다. 홈에는 편지 한 장만 남는다.
 assert.equal(d.querySelectorAll('[data-picker-service-id="fusion-fortune"],[data-picker-fusion-featured]').length,0);
 const link=popup.querySelector('.cd-consult-letter__action a');
 assert.equal(link.getAttribute('href'),'/fusion-fortune/?from=home_signature');
 assert.equal(link.dataset.featureKey,'fusion-fortune-consultation');
 assert.equal(link.dataset.pvwPaid,'true');
 assert.equal(link.hasAttribute('data-action'),false);
 const card=exploreCard('six-arts-fusion');
 assert.equal(card.href,'/fusion-fortune/');
 assert.equal(card.fk,'fusion-fortune-consultation');
 assert.ok(card.tags.includes('deep'),'깊은 상담 묶음에 나온다');
 const price=FEATURE_KEY_PRICE_TABLE['fusion-fortune-consultation'].amountKRW.toLocaleString('ko-KR')+'원';
 assert.equal(popup.querySelector('[data-cd-play-price]').textContent,price);
 assert.deepEqual(card.now,{k:'won',w:FEATURE_KEY_PRICE_TABLE['fusion-fortune-consultation'].amountKRW});
 assert.equal(d.querySelectorAll('.cdh-fusion-sig').length,0);
 assert.ok(d.querySelector('#cdhFusionSignature'),'old fragment remains');
 assert.equal(d.querySelector('#cdhFusionSignatureSlot').querySelectorAll('a').length,0);
 assert.equal(d.querySelectorAll('.yh-situation--paid [data-cd-price-key="heukwol-warning-consultation"]').length,0);
});

test('the fusion letter selects its original art at the appropriate pixel density',()=>{
 const image=d.querySelector('[data-signature-letter-slide][data-cd-service="fusion-fortune"] img');
 assert.ok(image, 'Fusion illustration must survive the home generator');
 assert.equal(image.getAttribute('src'),'/images/service-introductions/fusion-fortune-masters-v3-640.webp');
 const candidates=image.getAttribute('srcset').split(', ').map(entry=>entry.split(' '));
 assert.deepEqual(candidates.map(([,width])=>width),['320w','640w','960w','1200w']);
 for(const [url,width] of candidates){
   const suffix=width==='1200w'?'':'-'+parseInt(width,10);
   assert.equal(url,'/images/service-introductions/fusion-fortune-masters-v3'+suffix+'.webp');
 }
 assert.equal(image.getAttribute('sizes'),'(max-width: 699px) 220px, 300px');
 assert.equal(image.closest('picture'),null,'all widths are available on mobile, including high DPR devices');
 assert.match(image.getAttribute('alt'),/초융합/);
 assert.equal(image.getAttribute('loading'),'lazy');
 assert.equal(image.getAttribute('decoding'),'async');
 assert.equal(image.getAttribute('width'),'640');
 assert.equal(image.getAttribute('height'),'427');
});

test('deployable shells version the picker stylesheet directly before its parent, never via a bare immutable import',()=>{
 const css=readFileSync(new URL('../../styles/home-consultation-picker.css',import.meta.url),'utf8');
 const parent=readFileSync(new URL('../../styles/concern-first-home.css',import.meta.url),'utf8');
 assert.ok(!/@import[^;]*home-consultation-picker/.test(parent));
 for(const file of ['index.html','public/index.html','public/ggulggul/index.html','public/en/index.html','public/ja/index.html','public/zh/index.html','public/zh-tw/index.html']){
  const shell=readFileSync(new URL('../../'+file,import.meta.url),'utf8');
  const picker=shell.match(/<link[^>]+href="(\/styles\/home-consultation-picker\.css\?v=build-[a-f0-9]{12})"[^>]*>/);
  assert.ok(picker,file+': independently versioned picker link');
  assert.equal(picker[1],'/styles/home-consultation-picker.css?v='+createAssetCacheKeys(fileURLToPath(new URL('../../',import.meta.url))).resolve('/styles/home-consultation-picker.css','index.html').key,file+': actual content hash');
  assert.ok(shell.indexOf(picker[0])<shell.indexOf('<link rel="stylesheet" href="/styles/concern-first-home.css'),file+': preserve cascade order');
 }
 assert.equal(readFileSync(new URL('../../public/styles/home-consultation-picker.css',import.meta.url),'utf8'),css);
});
