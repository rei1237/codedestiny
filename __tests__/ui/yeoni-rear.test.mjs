import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import sharp from 'sharp';
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const clips=data(compile(readFileSync('app/moonlit-lotus/model-review/sprite-clips.ts','utf8')));
const {BOW_CLIP}=await import(clips);
const motion=data(compile(readFileSync('app/moonlit-lotus/_lib/bow-drawing.ts','utf8')).replace("'../model-review/sprite-clips'",JSON.stringify(clips)));
const {frontBowPoseAt,YEONI_FRONT_DOWN}=await import(motion);
const source=compile(readFileSync('app/moonlit-lotus/_lib/yeoni-rear.ts','utf8')).replace("'./bow-drawing'",JSON.stringify(motion));
const {rearPoseAt,REAR_DOWN,REAR_UP}=await import(data(source));
test('registered silhouettes never rise during descent or drop during recovery',()=>{
 const manifest=JSON.parse(readFileSync('public/assets/moonlit-lotus/yeoni/rear-v3/manifest.json','utf8'));
 for(const [sequence,direction] of [[REAR_DOWN,-1],[REAR_UP,1]]){
  const heights=sequence.map(p=>manifest.sheets[p.sheet].frames[p.frame].height);
  for(let i=1;i<heights.length;i++){assert((heights[i]-heights[i-1])*direction>=0);assert(Math.abs(heights[i]-heights[i-1])<=18);}
 }
});
test('rear timeline uses one atlas seam and retraces the same silhouettes before completion',()=>{
 const cycle=BOW_CLIP.reduce((sum,p)=>sum+p.ms,0),seen=new Set();
 for(let t=0;t<=cycle;t+=10){const p=rearPoseAt(t);assert(['down','lower','up'].includes(p.sheet));assert(p.frame>=0&&p.frame<16);seen.add(p.sheet+':'+p.frame);}
 assert.equal(seen.size,new Set(REAR_DOWN.map(p=>p.sheet+':'+p.frame)).size);
 assert.deepEqual(REAR_UP,[...REAR_DOWN].reverse());
 assert.equal(REAR_DOWN.filter((p,i)=>i&&p.sheet!==REAR_DOWN[i-1].sheet).length,1);
 assert.deepEqual(rearPoseAt(cycle-1),{sheet:'down',frame:0});
 for(const t of [NaN,-10,Infinity])assert.deepEqual(rearPoseAt(t),{sheet:'down',frame:0});
});
test('painted rear assets have alpha, 48 registered cells, valid sizes and real files',async()=>{
 const base='public/assets/moonlit-lotus/yeoni/rear-v3/',manifest=JSON.parse(readFileSync(base+'manifest.json','utf8'));
 assert.equal(manifest.authoredFrames,48);
 for(const [name,sheet] of Object.entries(manifest.sheets)){
  const bytes=readFileSync(base+name+'.webp'),meta=await sharp(bytes).metadata();
  assert.equal(meta.width,1536);assert.equal(meta.height,1536);assert(meta.hasAlpha);assert.equal(bytes.length,sheet.bytes);assert(bytes.length<1000000);
  assert.equal(sheet.frames.length,16);
  for(const frame of sheet.frames){assert.equal(frame.y+frame.height,354);assert(frame.x>=0&&frame.x+frame.width<=384);assert(frame.y>=0);}
 }
});

test('presentation holds and front atlas seam preserve the existing session duration',()=>{
 const down=BOW_CLIP.filter(p=>p.sheet==='bow-down').slice(0,-1).reduce((s,p)=>s+p.ms,0)+BOW_CLIP.filter(p=>p.sheet==='bow-lower').reduce((s,p)=>s+p.ms,0);
 const cycle=BOW_CLIP.reduce((s,p)=>s+p.ms,0);
 for(const t of [0,599,cycle-1,cycle,cycle+100])assert.deepEqual(frontBowPoseAt(t),YEONI_FRONT_DOWN[0]);
 for(const t of [down-800,down,down+399])assert.deepEqual(frontBowPoseAt(t),YEONI_FRONT_DOWN.at(-1));
 assert.equal(YEONI_FRONT_DOWN.filter((p,i)=>i&&p.sheet!==YEONI_FRONT_DOWN[i-1].sheet).length,1);
 assert.deepEqual(YEONI_FRONT_DOWN[10],{sheet:'bow-down',frame:10});assert.deepEqual(YEONI_FRONT_DOWN[11],{sheet:'bow-down',frame:11});
 assert.deepEqual(YEONI_FRONT_DOWN[12],{sheet:'bow-lower',frame:3});
});

test('the same beats support both hands, pause deeply and stand in both angles',()=>{
 const compositor=readFileSync('app/moonlit-lotus/_lib/sprite-compositor.ts','utf8');
 return import(data(compile(compositor))).then(({yeoniRegistration})=>{
  for(const [poses,at,dir] of [[YEONI_FRONT_DOWN,frontBowPoseAt,'2d-v2'],[REAR_DOWN,rearPoseAt,'rear-v3']]){
   assert.equal(poses.length,25);
   for(const [ms,index] of [[0,0],[1800,8],[2410,11],[3000,15],[4450,24],[5649,24],[7890,0]])assert.deepEqual(at(ms),poses[index]);
   for(const {sheet,frame} of poses){
    const transform=yeoniRegistration('/assets/moonlit-lotus/yeoni/'+dir+'/'+sheet+'.webp',frame);
    assert.ok(Math.abs(transform.x)<25&&Math.abs(transform.y)<25);
   }
  }
  assert.equal(yeoniRegistration('/assets/moonlit-lotus/companions-rear-v1/cat/down.webp',1),null);
 });
});

const atlas=await import(data(compile(readFileSync('app/moonlit-lotus/_lib/bow-atlas.ts','utf8')).replace("'./bow-drawing'",JSON.stringify(motion))));
test('packed cells keep both angles on the cushion without rising, clipping or a second atlas',async()=>{
 for(const rear of [false,true]){
  const {url,columns,rows}=atlas.yeoniBowDrawing(rear,0);
  const {data:pixels,info}=await sharp('public'+url).extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
  const width=info.width/columns,height=info.height/rows;
  assert.equal(columns*rows,25);
  assert(info.width*info.height<3_000_000);
  let previous=height;
  for(let i=0;i<25;i++){
   let top=height,bottom=0;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=pixels[(Math.floor(i/columns)*height+y)*info.width+(i%columns)*width+x];
    if(a<=128)continue;
    if(x===0||x===width-1)assert.fail('clipped at frame '+i);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
   assert(top>0&&bottom>=height-10&&bottom<=height-8);
   assert(bottom-top<=previous,'jump at frame '+i);
   previous=bottom-top;
  }
 }
});
test('all fourteen front companions hold the low pose and return along the same path',()=>{
 const ids=Object.keys(JSON.parse(readFileSync('app/moonlit-lotus/_lib/companion-rear-timelines.json','utf8')));
 for(const id of ids){
  const pose=ms=>atlas.companionBowFrame(id,ms);
  const low=id==='cat'?9:id==='snake'?7:8;
  assert.equal(pose(599),0);assert.equal(pose(4450),low);assert.equal(pose(5649),low);assert.equal(pose(7890),0);
  const frames=(from,to)=>[...new Set(Array.from({length:(to-from)/10+1},(_,n)=>pose(from+10*n)))];
  const down=frames(0,4450);
  assert.ok(down.length>=7);
  assert.deepEqual(frames(5650,7890),down.slice(0,-1).reverse(),id);
 }
});
