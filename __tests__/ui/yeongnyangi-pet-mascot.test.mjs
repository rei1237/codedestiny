import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import ts from 'typescript';
import {JSDOM} from 'jsdom';

const require=createRequire(import.meta.url);
const root='app/yeongnyangi/_components';
const source=fs.readFileSync(root+'/PetMascot.tsx','utf8');
const css=fs.readFileSync(root+'/pet-mascot.module.css','utf8');
// 깜빡임 부분 시트(MasterMotionPatch, .tsx)는 이 하네스에서 그리지 않는다 — 계약은 master-motion-assets.test.mjs, 화면은 실측(F7).
const stubs={'@/app/components/master-motion/MasterMotion':{MasterMotionPatch:()=>null}};
function loadTs(input){
 const js=ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const mod={exports:{}};
 vm.runInThisContext('(function(require,module,exports){'+js+'\n})')((id)=>id.endsWith('.css')?new Proxy({},{get:(_,key)=>key==='__esModule'?false:key}):stubs[id]??require(id.startsWith('@/')?'../../'+id.slice(2):id),mod,mod.exports);
 return mod.exports;
}
stubs['@/src/hooks/useSpritePlaybackGate']=loadTs(fs.readFileSync('src/hooks/useSpritePlaybackGate.ts','utf8'));
stubs['./landingPetRig']=loadTs(fs.readFileSync(root+'/landingPetRig.ts','utf8'));
stubs['./useLandingPetMotion']=loadTs(fs.readFileSync(root+'/useLandingPetMotion.ts','utf8'));
const {default:PetMascot,RoomPetMascot}=loadTs(source);
async function harness(run,{variant,reducedMotion=false,component=PetMascot,setup}={}){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://test.invalid'});
 dom.window.matchMedia=query=>({matches:reducedMotion&&query==='(prefers-reduced-motion: reduce)',addEventListener(){},removeEventListener(){}});
 const saved=Object.fromEntries(['window','document','IS_REACT_ACT_ENVIRONMENT','Image','Path2D','IntersectionObserver'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 Object.assign(globalThis,{window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const host=document.getElementById('root'),root=createRoot(host);
 const calls=[];
 try{
  setup?.(dom);
  await act(async()=>root.render(React.createElement(component,{variant,alt:'기다리는 영냥이',onReact:row=>calls.push(row)})));
  const btn=host.querySelector('button');
  const image=()=>btn.querySelector('[data-pet-sprite] img');
  const event=(type,w=0,h=0)=>act(async()=>{
   const el=image();Object.defineProperties(el,{naturalWidth:{value:w},naturalHeight:{value:h}});
   el.dispatchEvent(new dom.window.Event(type));
  });
  return await run({image,host,btn,calls,press:()=>act(async()=>btn.click()),load:(w,h)=>event('load',w,h),fail:()=>event('error')});
 }
 finally{
  await act(async()=>root.unmount());dom.window.close();
  for(const [k,v] of Object.entries(saved)){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}
 }
}

test('native mascot button renders original only until user activates and a correct atlas loads',()=>harness(async({image,host,btn,calls,press,load})=>{
 assert.equal(btn.type,'button');
 assert.equal(btn.getAttribute('aria-label'),'영냥이 쓰다듬기');
 assert.match(btn.textContent,/쓰다듬어 봐/);
 assert.equal(image(),null);
 assert.match(btn.querySelector('img').getAttribute('src'),/hero-800/);
 await press();
 assert.match(image().getAttribute('src'),/mascot-reactions\.webp$/);
 assert.equal(btn.querySelector('[data-pet-sprite]').dataset.petSprite,'idle');
 assert.ok(btn.querySelector('.fallbackReaction'));
 await load(1024,1024);
 assert.equal(btn.querySelector('[data-pet-sprite]').dataset.petSprite,'active');
 assert.equal(image().style.getPropertyValue('--pet-row'),'0%');
 assert.match(host.querySelector('[role=status]').textContent,/눈을 깜빡/);
 const rows=[0,1,2,3,0];
 for (const i of rows.slice(1)){
  const previous=image(),motion=image().dataset.motion;
  await press();
  assert.equal(btn.dataset.reaction,String(i));
  assert.equal(image(),previous);
  assert.notEqual(image().dataset.motion,motion);
 }
 assert.deepEqual(calls,rows);
 assert.equal(btn.querySelectorAll('[data-pet-sprite] img').length,1);
}));
test('missing and incorrect sprite metadata keep the original image with no retry loop',async()=>{
 for(const invalid of ['network','shape','grid']){
  await harness(async({image,btn,press,fail,load})=>{
   await press();
   if(invalid==='network')await fail();
   else if(invalid==='shape')await load(768,576);
   else await load(767,767);
   await press();
   assert.equal(image(),null);
   assert.ok(btn.querySelector('img:not(.inactive)'));
  });
 }
});

test('direct room entry preserves all four original atlas reactions and accessibility feedback',()=>harness(async({btn,host,calls,press,load,image})=>{
 await press();await load(1024,1024);
 for(let row=0;row<4;row++){
  if(row)await press();
  assert.equal(btn.dataset.petPlacement,'room');
  assert.equal(btn.dataset.reaction,String(row));
  assert.equal(btn.querySelector('[data-pet-sprite]').dataset.petSprite,'active');
  assert.equal(image().style.getPropertyValue('--pet-row'),`${-row*25}%`);
  assert.ok(host.querySelector('[role=status]').textContent);
 }
 assert.deepEqual(calls,[0,1,2,3]);
 assert.match(image().getAttribute('src'),/mascot-reactions\.webp$/);
 assert.equal(btn.querySelector('canvas'),null);
},{component:RoomPetMascot}));
test('reduced motion renders a static existing face without relying on CSS motion',()=>{
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)[\s\S]*?animation:none!important/);
 assert.match(css,/width:400%; height:400%/);
 assert.match(css,/\.atlas \{ transform:translate\(-50%,var\(--pet-row\)\); \}/);
 assert.match(css,/focus-visible/);
});

test('landing keeps the original picture and announces reactions when motion is reduced',()=>harness(async({btn,host,calls,press})=>{
 const sprite=btn.querySelector('canvas');
 assert.equal(sprite.dataset.petSprite,'idle');
 await press();
 await press();
 assert.equal(sprite.dataset.petSprite,'idle');
 assert.ok(btn.querySelector('img:not(.inactive)'));
 assert.match(host.querySelector('[role=status]').textContent,/앞발을 들어 인사/);
 assert.deepEqual(calls,[0,1]);
},{variant:'landing',reducedMotion:true}));

// Keep the browser clock under test control. Decode the existing blink strip and
// the mobile 4×4 sheets only when requested, without hitting any real network.
function motionEnvironment(dom) {
 const w=dom.window, callbacks=new Map(), requests=[];
 let request=0, visibility, draws=0, paints=0;
 const context=new Proxy({drawImage(){draws++;},clearRect(){paints++;}}, {get:(target,key)=>target[key]??(()=>{})});
 w.HTMLCanvasElement.prototype.getContext=()=>context;
 Object.defineProperty(w.HTMLImageElement.prototype,'naturalWidth',{get(){return 800;},configurable:true});
 w.HTMLImageElement.prototype.decode=async()=>{};
 Object.defineProperty(w.document,'hidden',{value:false,writable:true,configurable:true});
 w.matchMedia=query=>({matches:query==='(max-width: 699px)',addEventListener(){},removeEventListener(){}});
 w.requestAnimationFrame=cb=>{callbacks.set(++request,cb);return request;};
 w.cancelAnimationFrame=id=>callbacks.delete(id);
 globalThis.IntersectionObserver=class {
  constructor(cb){visibility=cb;}
  observe(){} disconnect(){}
 };
 globalThis.Path2D=class {};
 globalThis.Image=class {
  set src(value) {
   requests.push(value);
   const blink=value.endsWith('mascot-sheet.webp');
   this.naturalWidth=blink?972:1408;
   this.naturalHeight=blink?160:1408;
  }
  decode(){return Promise.resolve();}
  removeAttribute(){}
 };
 return {
  requests,
  visible:value=>act(async()=>visibility([{isIntersecting:value}])),
  hidden:value=>act(async()=>{document.hidden=value;document.dispatchEvent(new w.Event('visibilitychange'));}),
  step:ms=>act(async()=>{
   const ticks=[...callbacks.values()];callbacks.clear();
   for(const cb of ticks)cb(ms);
  }),
  pending:()=>callbacks.size,
  drawn:()=>draws,
  painted:()=>paints,
 };
}

test('landing moves the original on demand, pauses offscreen, and releases its canvas on motion opt-out',async()=>{
 let clock;
 await harness(async({host,btn,calls})=>{
  const idle=host.querySelector('[data-pet-rig]');
  const still=host.querySelector('button[aria-pressed]');
  assert.deepEqual(clock.requests,[]);
  await clock.visible(true);
  assert.equal(idle.dataset.petRig,'ready');
  assert.ok(idle.width>1&&idle.width<=672);
  assert.equal(clock.requests.length,1);
  assert.match(clock.requests[0],/mascot-sheet\.webp$/);
  const first=clock.drawn();
  await clock.step(16);await clock.step(50);
  assert.ok(clock.drawn()>first);
  await clock.visible(false);
  assert.equal(idle.dataset.petRig,'idle');
  assert.equal(idle.width,1);
  assert.equal(clock.pending(),0);
  await clock.visible(true);
  assert.equal(clock.pending(),1);
  await clock.hidden(true);
  assert.equal(clock.pending(),0);
  await clock.hidden(false);
  assert.equal(clock.pending(),1);
  await act(async()=>still.click());
  assert.equal(clock.pending(),0);
  assert.equal(still.getAttribute('aria-pressed'),'true');
  assert.ok(btn.querySelector('img:not(.inactive)'));
  const saved=clock.requests.length;
  await act(async()=>btn.click());
  assert.deepEqual(calls,[0]);
  assert.equal(clock.requests.length,saved);
  await act(async()=>still.click());
  assert.equal(clock.pending(),1);
 },{variant:'landing',setup:dom=>clock=motionEnvironment(dom)});
 assert.equal(clock.pending(),0);
});

test('each landing action loads just its mobile sheet and then returns to the idle rig',async()=>{
 let clock;
 await harness(async({host,calls})=>{
  await clock.visible(true);
  const actions=host.querySelectorAll('[role="group"] button');
  assert.deepEqual([...actions].map(button=>button.textContent),['인사하기','말 걸기','간식 주기','놀아 주기']);
  for(const [n,name] of ['wave','tilt','hug','hop'].entries()){
   await act(async()=>actions[n].click());
   assert.equal(clock.requests.at(-1),'/assets/yeongnyangi/original/pet-v2/'+name+'-352.webp');
   assert.equal(host.querySelector('[data-pet-sprite]').dataset.petSprite,'active');
   assert.equal(host.querySelector('[data-pet-rig]').dataset.petRig,'idle');
   assert.equal(clock.pending(),1);
   await clock.step(n*2000+10);
   await clock.step(n*2000+1700);
   assert.equal(host.querySelector('[data-pet-rig]').dataset.petRig,'ready');
   assert.equal(host.querySelector('[data-pet-sprite]').width,1);
   assert.equal(clock.pending(),1);
  }
  assert.deepEqual(calls,[1,0,2,3]);
  assert.equal(clock.requests.length,5);
 },{variant:'landing',setup:dom=>clock=motionEnvironment(dom)});
 assert.equal(clock.pending(),0);
});

test('landing replays only requested, downsized sheets and closes all bitmaps offscreen',async()=>{
 for(const memory of [4,8]){
  let clock, released=0;
  await harness(async({host})=>{
   await clock.visible(true);
   const actions=host.querySelectorAll('[role="group"] button');
   const sprite=host.querySelector('[data-pet-sprite]');
   assert.equal(clock.requests.length,1);
   for(const [index,action] of [0,1,2,3,3,2].entries()){
    await act(async()=>actions[action].click());
    assert.equal(sprite.width,memory===4?288:352);
    assert.equal(sprite.dataset.petSprite,'active');
    await clock.step(index*2000+10);
    await clock.step(index*2000+1700);
    assert.equal(sprite.width,1);
   }
   assert.equal(clock.requests.length,5);
   assert.equal(released,memory===4?2:0);
   await clock.visible(false);
   assert.equal(released,4);
   assert.equal(clock.pending(),0);
  },{variant:'landing',setup:dom=>{
   clock=motionEnvironment(dom);
   Object.defineProperty(dom.window.navigator,'deviceMemory',{value:memory});
   dom.window.createImageBitmap=async(_,options)=>({
    width:options.resizeWidth,height:options.resizeHeight,close(){released++;},
   });
  }});
  assert.equal(released,4);
 }
});

test('landing responds on the rig before the first sheet is ready and drops a late bitmap after pause',async()=>{
 let clock,resolveBitmap,released=0;
 await harness(async({host,press,calls})=>{
  await clock.visible(true);
  await clock.step(100);
  const start=clock.painted();
  await press();
  assert.deepEqual(calls,[0]);
  assert.equal(host.querySelector('[data-pet-rig]').dataset.petRig,'ready');
  await clock.step(134);
  assert.equal(clock.painted(),start+1);
  await clock.hidden(true);
  await act(async()=>resolveBitmap({width:1408,height:1408,close(){released++;}}));
  assert.equal(released,1);
  assert.equal(clock.pending(),0);
  assert.equal(host.querySelector('[data-pet-sprite]').dataset.petSprite,'idle');
 },{variant:'landing',setup:dom=>{
  clock=motionEnvironment(dom);
  dom.window.createImageBitmap=()=>new Promise(resolve=>{resolveBitmap=resolve;});
 }});
});

test('landing paints at 15 Hz while resting and 30 Hz during touch even on a 120 Hz clock',async()=>{
 let clock;
 await harness(async()=>{
  await clock.visible(true);
  await clock.step(100);
  const rest=clock.painted();
  for(let n=1;n<=120;n++)await clock.step(100+n*1000/120);
  assert.equal(clock.painted()-rest,15);
  const active=clock.painted();
  for(let n=1;n<=120;n++){
   const event=new window.MouseEvent('pointermove',{clientX:n,clientY:70});
   Object.defineProperty(event,'isPrimary',{value:true});
   document.dispatchEvent(event);
   await clock.step(1100+n*1000/120);
  }
  assert.equal(clock.painted()-active,30);
 },{variant:'landing',setup:dom=>clock=motionEnvironment(dom)});
});

test('mobile web reactions deliver 16 transparent frames under the transfer budget',async()=>{
 const sharp=require('sharp');
 for(const action of ['tilt','wave','hug','hop']){
  const file='public/assets/yeongnyangi/original/pet-v2/'+action+'-352.webp';
  const info=await sharp(file).metadata();
  assert.deepEqual([info.width,info.height,info.hasAlpha],[1408,1408,true]);
  assert.ok(fs.statSync(file).size < 460*1024);
 }
});
