import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
async function bundle(entry){
 const result=await build({entryPoints:[root+entry],bundle:true,write:false,minify:true,charset:'utf8',platform:'browser',format:'esm',jsx:'automatic',alias:{'@':root},external:['react','react/jsx-runtime'],plugins:[{name:'css-fixture',setup(b){b.onLoad({filter:/\.css$/},()=>({contents:'export default {};',loader:'js'}));}}]});
 return result.outputFiles[0].text;
}

test('room entry keeps its original atlas without bundling the unused landing sprites',async()=>{
 const room=await bundle('app/yeongnyangi/_home/RoomPresence.tsx');
 assert.ok(room.includes('mascot-reactions.webp'));
 assert.ok(room.includes('영냥이 쓰다듬기'));
 assert.ok(!room.includes('original/pet-v2'));
 assert.ok(!room.includes('landingSprite'));
});

test('the web landing still includes its complete dedicated animation',async()=>{
 const landing=await bundle('app/yeongnyangi/_components/PetMascot.tsx');
 assert.ok(landing.includes('original/pet-v2'));
 for(const reaction of ['tilt','wave','hug','hop'])assert.ok(landing.includes(reaction));
 assert.ok(landing.includes('mascot-reactions.webp'));
});
