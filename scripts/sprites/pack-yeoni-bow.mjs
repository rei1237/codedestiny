/** node scripts/sprites/pack-yeoni-bow.mjs — source sheets stay available for photos and the model review. */
import sharp from 'sharp';
import jiti from 'jiti';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';

const load=jiti(import.meta.url);
const {YEONI_FRONT_DOWN}=load('../../app/moonlit-lotus/_lib/bow-drawing.ts');
const {REAR_DOWN}=load('../../app/moonlit-lotus/_lib/yeoni-rear.ts');
const {yeoniRegistration,bowCell}=load('../../app/moonlit-lotus/_lib/sprite-compositor.ts');
const root='/assets/moonlit-lotus/yeoni/';
const output='public'+root+'bow-v1/';
await mkdir(output,{recursive:true});

// Keep native pixel density. The compositor restores this centred crop with 8 px below the hooves.
for(const [name,dir,poses] of [
 ['front','2d-v2',YEONI_FRONT_DOWN],
 ['rear','rear-v3',REAR_DOWN],
]){
 const {width,height}=bowCell[name];
 const sheets=new Map(), layers=[];
 if(poses.length!==25)throw Error('Expected five rows of five poses');
 for(const [index,{sheet,frame}] of poses.entries()){
  const url=root+dir+'/'+sheet+'.webp';
  if(!sheets.has(url))sheets.set(url,await sharp('public'+url).raw().toBuffer());
  const image=sheets.get(url);
  const cell=Buffer.alloc(384*384*4);
  for(let row=0;row<384;row++){
   const start=4*(1536*(Math.floor(frame/4)*384+row)+frame%4*384);
   image.copy(cell,row*384*4,start,start+384*4);
  }
  // Bake the previous destination-in pass once, cutting the faint rectangular matte at source.
  for(let a=3;a<cell.length;a+=4)cell[a]=cell[a]<=60?0:Math.round(cell[a]**2/255);
  const {x,y,scale}=yeoniRegistration(url,frame);
  const size=Math.round(384*scale);
  const left=Math.round(192-width/2-x),top=Math.round(360-height-y);
  const input=await sharp(cell,{raw:{width:384,height:384,channels:4}})
   .resize(size,size).extract({left,top,width,height}).raw().toBuffer();
  for(let a=3;a<input.length;a+=4){
   const u=(a>>2)%width,v=Math.floor((a>>2)/width);
   if(input[a]>5&&(u<2||u>=width-2||v<2||v>=height-2))throw Error('Clipped '+name+' '+index+' '+u+' '+v);
  }
  layers.push({input,raw:{width,height,channels:4},left:index%5*width,top:Math.floor(index/5)*height});
 }
 const {data,info}=await sharp({create:{width:5*width,height:5*height,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:93,alphaQuality:100,effort:6}).toBuffer({resolveWithObject:true});
 const target=output+name+'.webp';
 if(!existsSync(target)||!data.equals(await readFile(target)))await writeFile(target,data);
 console.log(name,info.width,info.height,info.size);
}
