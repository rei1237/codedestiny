import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {directory, fortuneCollections, directoryDestination, searchDirectory, serviceName, suggestions, worries} from '../src/home-directory.ts';
import {chartFixture} from './chart-fixture.mjs';

test('each fortune destination belongs to exactly one explicit collection with no omitted original entry',()=>{
 const originals=directory.find(group=>group.kind==='fortune').entries.map(directoryDestination);
 const classified=fortuneCollections.flatMap(group=>group.destinations);
 assert.equal(classified.length,new Set(classified).size);assert.deepEqual(classified.toSorted(),originals.toSorted());
 assert.ok(fortuneCollections.every(group=>group.destinations.length<=12));
});
test('all original catalogue entries remain globally searchable regardless of display collection',()=>{
 for(const group of directory)for(const item of group.entries){
  const found=searchDirectory(item.title).map(directoryDestination);
  assert.ok(found.includes(directoryDestination(item)),item.title);
 }
});
test('each of the eight worries offers at least three services this app has, with existing pictures',()=>{
 const listed=new Set(directory.flatMap(group=>group.entries).map(directoryDestination));
 assert.deepEqual(worries.map(worry=>worry.id),['heart','reunion','compat','money','career','year','self','date']);
 for(const worry of worries){
  assert.ok(worry.entries.length>=3,worry.id);assert.equal(new Set(worry.entries).size,worry.entries.length,worry.id);
  assert.ok(worry.entries.every(item=>listed.has(directoryDestination(item))),worry.id);
 }
 const pictures=[...worries,...searchDirectory('')].map(item=>item.picture);
 for(const picture of pictures.filter(path=>!path.startsWith('/__mini-game-covers/')))assert.ok(['../../../public','../public'].some(root=>existsSync(new URL(root+picture,import.meta.url))),picture);
});
test('web-only question consultations never enter the mini-app directory',()=>{
 const reachable=[...searchDirectory(''),...worries.flatMap(worry=>worry.entries),...suggestions].map(directoryDestination).join('\n');
 for(const id of ['concept','fortune-chat','money-bowl','nine-charm','marriage-secret','reunion-reading','feng-shui','success-path','saju-tier','crush-reading','slump-reading','noble-and-foe','egypt-oracle'])assert.ok(!reachable.includes(id),id);
});
test('everyday words find services by meaning and an unknown word finds none',()=>{
 for(const [word,title] of [['남친','연애 비책'],['퇴사','타로 리딩 · 이직 운명의 카드'],['이직','타로 리딩 · 이직 운명의 카드'],['이사','나크샤트라 택일'],['태몽','드림 타로'],['로또','퀀텀 로또 리포트'],['재회','타로 리딩 · 재회운 등대 타로']])assert.ok(searchDirectory(word).map(serviceName).includes(title),word);
 assert.deepEqual(searchDirectory('우주여행'),[]);
});
test('a worry filters the directory, survives Back, clears on a second press, and an empty search offers three services',async()=>{
 const {dom,React,createRoot,Component}=await chartFixture('FortuneDirectory.tsx','/');
 const opened=[],$=selector=>[...document.querySelectorAll(selector)];
 const tile=()=>$('.directory-worries button').find(button=>button.textContent==='재회');
 const click=button=>React.act(()=>button.click());
 let root;const mount=()=>{root=createRoot(document.getElementById('chart'));return React.act(()=>root.render(React.createElement(Component,{onOpen:id=>opened.push(id),onConsult(){}})));};
 const reunion=worries.find(worry=>worry.id==='reunion').entries;
 try{
  await mount();assert.equal(tile().getAttribute('aria-pressed'),'false');assert.equal($('.directory-group').length,4);
  await click(tile());assert.equal(tile().getAttribute('aria-pressed'),'true');assert.equal($('.directory-group').length,0);
  assert.deepEqual($('.directory-list small').map(node=>node.textContent),reunion.map(serviceName));
  await React.act(()=>root.unmount());await mount();assert.equal(tile().getAttribute('aria-pressed'),'true');
  await click(tile());assert.equal(tile().getAttribute('aria-pressed'),'false');assert.equal($('.directory-group').length,4);
  await React.act(()=>{const input=document.querySelector('input[type=search]');Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,'우주여행');input.dispatchEvent(new window.Event('input',{bubbles:true}));});
  assert.match(document.querySelector('[role=status]').textContent,/일치하는 운세가 없어요/);
  assert.deepEqual($('.directory-suggestions small').map(node=>node.textContent),suggestions.map(serviceName));assert.equal(suggestions.length,3);
  await click($('.directory-suggestions button')[0]);assert.deepEqual(opened,[directoryDestination(suggestions[0])]);
 }finally{await React.act(()=>root.unmount());dom.window.close();}
});
test('explore lists every group open and the free filter keeps only free cards',async()=>{
 const {dom,React,createRoot,Component}=await chartFixture('FortuneDirectory.tsx','/');
 const $=selector=>[...document.querySelectorAll(selector)];let root;
 try{
  root=createRoot(document.getElementById('chart'));await React.act(()=>root.render(React.createElement(Component,{onOpen(){},onConsult(){}})));
  assert.equal($('.directory-group [hidden]').length,0);assert.equal($('[aria-expanded]').length,0);
  const all=$('.directory-group .explore-card').length;assert.equal(all,directory.reduce((sum,group)=>sum+group.entries.length,0));
  await React.act(()=>$('.directory-filters button').find(button=>button.textContent==='무료만').click());
  const prices=$('.directory-group .explore-price');assert.ok(prices.length>0&&prices.length<all);
  assert.ok(prices.every(node=>/is-(free|start|mostly)\b/.test(node.className)),'only free cards remain');
 }finally{await React.act(()=>root.unmount());dom.window.close();}
});
