import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import roomArt from '../service/yeongnyangi-room-art.mjs';

const entry=new URL('../../../app/yeongnyangi/_components/useLandingPetMotion.ts',import.meta.url);
const local='/assets/yeongnyangi/original/pet-v2';
const remote='https://code-destiny.com'+local;

test('production pet motion streams the same originals without changing frame or fallback behavior',async()=>{
 const source=await readFile(entry,'utf8'),plugin=roomArt();
 plugin.config({}, {mode:'production'});
 const output=plugin.transform(source,fileURLToPath(entry));
 assert.equal(output.replace(remote,local),source);
 assert.ok(output.includes(remote));
 assert.ok(!output.includes("'"+local));
 let bytes=0;
 for(const reaction of ['tilt','wave','hug','hop'])for(const size of ['mobile','desktop']){
  bytes+=(await stat(new URL('../../../public'+local+'/'+reaction+'-'+size+'.webp',import.meta.url))).size;
 }
 assert.ok(bytes>11_000_000,'the excluded local copies explain the observed bundle overage');
});

test('offline pet motion retains local originals and changing the source contract fails closed',async()=>{
 const source=await readFile(entry,'utf8');
 for(const mode of ['development','preview-fixtures','private-simulation']){
  const plugin=roomArt();plugin.config({}, {mode});
  assert.equal(plugin.transform(source,fileURLToPath(entry)),source);
 }
 const plugin=roomArt();plugin.config({}, {mode:'production'});
 assert.throws(()=>plugin.transform(source.replace('const ASSET_DIR','const OTHER_DIR'),fileURLToPath(entry)),/asset contract changed/);
 assert.equal(plugin.transform(source,'/repo/app/other/useLandingPetMotion.ts'),undefined);
});
