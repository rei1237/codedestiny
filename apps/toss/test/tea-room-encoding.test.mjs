import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import serviceCompat from '../service/vite-service.mjs';

test('production tea room packs smaller local images without changing sprite or animation geometry',async()=>{
 const paths=['tea-cups-corrected-photoroom.webp','yeoni-sprite2-thanks-photoroom.webp','yeoni-tea-brewing-v2.webp']
  .map(name=>'images/fortune-tea-house/'+name);
 const originals=await Promise.all(paths.map(path=>readFile(new URL('../../../public/'+path,import.meta.url))));
 const plugin=serviceCompat(),emitted=new Map();
 plugin.configResolved({mode:'production'});
 await plugin.generateBundle.call({emitFile({fileName,source}){emitted.set(fileName,source);}}, {}, {
  app:{type:'chunk',modules:{},code:JSON.stringify(paths.map(path=>'/'+path))},
 });
 let savings=0;
 for(const [index,path] of paths.entries()){
  const source=originals[index],packed=emitted.get(path);
  assert.ok(packed,path);
  const before=await sharp(source,{animated:true}).metadata(),after=await sharp(packed,{animated:true}).metadata();
  for(const key of ['format','width','height','hasAlpha','pageHeight','pages','delay','loop']){
   assert.deepEqual(after[key],before[key],path+' '+key);
  }
  assert.ok(packed.length<=source.length,path);
  savings+=source.length-packed.length;
  assert.deepEqual(await readFile(new URL('../../../public/'+path,import.meta.url)),source);
 }
 assert.ok(savings>0,'the production archive should use compact tea room artwork');
});
