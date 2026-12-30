import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import {readFileSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const require=createRequire(import.meta.url);
require('../../scripts/lib/mock-network-guard.cjs');
const file=path=>fileURLToPath(new URL('../../'+path,import.meta.url));
const assets='public/assets/yeongnyangi/consult-motion-v1/';
const poses=['greet','listen','read','tarot','discover','comfort'];

test('the mobile companion uses independent transparent poses with the approved rig dimensions',async()=>{
 const sharp=require('sharp');
 for(const pose of poses) {
  const path=file(assets+pose+'.webp');
  const info=await sharp(path).metadata();
  assert.deepEqual([info.width,info.height,info.hasAlpha],[512,512,true]);
  assert.ok(statSync(path).size<96*1024,pose);
 }
});

test('a visible pose releases its layers and pointer handlers on suspension',async()=>{
 const result=await build({entryPoints:[file('app/yeongnyangi/_lib/consultation-motion.ts')],bundle:true,write:false,platform:'node',format:'cjs'});
 const layers=[],events=new Map(),frames=new Map();
 let next=0,paints=0;
 const window={devicePixelRatio:4,addEventListener(name,fn){events.set(name,fn)},removeEventListener(name,fn){assert.equal(events.get(name),fn);events.delete(name)}};
 const brush={addColorStop(){}};
 const pen=new Proxy({globalAlpha:1,drawImage(){paints++},createLinearGradient(){return brush},createRadialGradient(){return brush}},{get:(o,k)=>o[k]??(()=>{})});
 const board={getContext:()=>pen,getBoundingClientRect:()=>({width:96,height:96,left:24,top:60})};
 const document={hidden:false,createElement(tag){assert.equal(tag,'canvas');const layer={...board};layers.push(layer);return layer}};
 const mod={exports:{}};
 new Function('module','exports','window','document','Path2D','requestAnimationFrame','cancelAnimationFrame',result.outputFiles[0].text)(mod,mod.exports,window,document,class {},callback=>{frames.set(++next,callback);return next},id=>frames.delete(id));
 for(const pose of poses) {
  const dispose=mod.exports.animatePose(board,{naturalWidth:512},pose,'별을 따라, 오늘의 흐름을 읽어볼게.');
  assert.equal(board.width,240);
  assert.equal(events.size,2);
  events.get('pointerdown')({clientX:95,clientY:89});
  const before=paints;
  for(let tick=1;tick<240;tick++){
    assert.equal(frames.size,1);
    const [id,frame]=frames.entries().next().value;
    frames.delete(id);
    frame(tick*1000/60);
  }
  assert.ok(paints>before);
  dispose();
  assert.equal(events.size,0);
  assert.equal(frames.size,0);
  assert.equal(board.width,0);
  assert.ok(layers.every(c=>c.width===0&&c.height===0));
 }
 window.devicePixelRatio=1;
 for(const [width,expected] of [[96,192],[237,474],[400,512]]) {
  board.getBoundingClientRect=()=>({width,height:width,left:0,top:0});
  const dispose=mod.exports.animatePose(board,{naturalWidth:512},'greet','안녕');
  assert.equal(board.width,expected);
  dispose();
 }
});

test('the Toss mini-app stays on its existing static fallback',async()=>{
 const result=await build({entryPoints:[file('app/yeongnyangi/_components/ConsultationMotion.tsx')],bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',external:['react','react/jsx-runtime','*.css'],define:{__TOSS_BUILD_ID__:'"test"'},minify:true});
 assert.doesNotMatch(result.outputFiles[0].text,/consult-motion-v1|pointermove/);
});