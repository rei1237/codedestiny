import {useEffect,useRef,useState} from 'react';
import {walkDrawing} from './companions';
import {loadSpriteImage} from './sprite-images';
import type {AvatarStyle} from './use-space-profile';
type Point={x:number;y:number};
type Destination=Point & {arrive?:()=>void};
export function useGardenWalk(home:Point,scene:string,view:string,disabled:boolean,kind:string,look:AvatarStyle,image:string){
 const [point,setPoint]=useState<Point|null>(null),[stride,setStride]=useState<number|null>(null);
 const pos=useRef<Point|null>(null),stop=useRef<(()=>void)|null>(null);
 const sprite=walkDrawing(kind,look,image);
 const cancel=()=>{stop.current?.();stop.current=null;setStride(null);};
 const reset=()=>{cancel();pos.current=null;setPoint(null);};
 useEffect(()=>{reset();return()=>stop.current?.();},[scene,view,disabled,kind,image]);
 const walkTo=({x,y,arrive}:Destination)=>{
  cancel();
  const from=pos.current||home;
  const ms=Math.min(950,Math.max(270,Math.hypot(from.x-x,from.y-y)*22));
  let alive=true,raf=0;
  const update=(p:number)=>{pos.current={x:from.x+(x-from.x)*p,y:from.y+(y-from.y)*p};setPoint(pos.current);};
  const finish=()=>{if(!alive)return;cancel();update(1);arrive?.();};
  if(disabled){finish();return;}
  const visible=()=>{if(document.hidden)finish();};
  const timeout=setTimeout(finish,ms+650);
  document.addEventListener('visibilitychange',visible);
  stop.current=()=>{alive=false;clearTimeout(timeout);cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',visible);};
  void loadSpriteImage(sprite.url).then(()=>{
   if(!alive)return;
   const start=performance.now();
   const tick=(now:number)=>{
    if(!alive)return;
    const p=Math.max(0,(now-start)/ms);
    if(p>=1){finish();return;}
    update(p*p*(3-2*p));setStride(Math.floor((now-start)/75)%sprite.frames);
    raf=requestAnimationFrame(tick);
   };
   raf=requestAnimationFrame(tick);
  },finish);
 };
 return {point:point||home,reset,walkTo,drawing:stride===null?null:{url:sprite.url,frame:sprite.offset+stride,rows:sprite.rows}};
}
