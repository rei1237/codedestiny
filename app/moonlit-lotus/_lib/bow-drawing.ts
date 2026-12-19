import {BOW_CLIP} from '../model-review/sprite-clips';
type Pose={sheet:string;frame:number};
const downMs=BOW_CLIP.filter(p=>p.sheet==='bow-down').slice(0,-1).reduce((sum,p)=>sum+p.ms,0)+BOW_CLIP.filter(p=>p.sheet==='bow-lower').reduce((sum,p)=>sum+p.ms,0);
const upMs=BOW_CLIP.filter(p=>p.sheet==='bow-up').reduce((sum,p)=>sum+p.ms,0);
/** Read session time only. Keep its initial, lowest and final authored holds. */
export function bowDrawingAt(descent:readonly Pose[],elapsed:number):Pose{
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0,last=descent.length-1;
 if(t<600||t>=downMs+upMs-350)return descent[0];
 if(t<=downMs){const progress=Math.min(1,(t-600)/(downMs-600-800));return descent[Math.min(last,Math.floor(progress*last))];}
 const progress=Math.max(0,(t-downMs-400)/(upMs-400-350));
 return descent[Math.max(0,last-Math.floor(progress*last))];
}
// Both angles share the same contact beats. Use the original session clock, including
// the 1.2 s forehead hold. Retrace these drawings to avoid a jump in size on rising.
const beats=[0,600,760,1050,1210,1350,1480,1630,1800,2020,2230,2410,2560,2710,2850,3000,3160,3290,3420,3560,3700,3860,4030,4220,4450];
export function yeoniBowAt(poses:readonly Pose[],elapsed:number){
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 const low=downMs-800,rise=downMs+400,stand=downMs+upMs-350;
 if(t>=stand)return poses[0];
 // The recovery is shorter than the descent. Keep the knees down until the hands lift.
 const time=t<rise?t:low-(t-rise)/(stand-rise)*(low-beats[1]);
 for(let i=beats.length-1;i>0;i--)if(time>=beats[i])return poses[i];
 return poses[0];
}
export const YEONI_FRONT_DOWN:Pose[]=[
 ...Array.from({length:12},(_,frame)=>({sheet:'bow-down',frame})),
 ...Array.from({length:13},(_,index)=>({sheet:'bow-lower',frame:index+3})),
];
export const frontBowPoseAt=(elapsed:number)=>yeoniBowAt(YEONI_FRONT_DOWN,elapsed);
