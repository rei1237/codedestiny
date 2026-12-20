import {BOW_CLIP} from '../model-review/sprite-clips';
type Pose={sheet:string;frame:number};
const downMs=BOW_CLIP.filter(p=>p.sheet==='bow-down').slice(0,-1).reduce((sum,p)=>sum+p.ms,0)+BOW_CLIP.filter(p=>p.sheet==='bow-lower').reduce((sum,p)=>sum+p.ms,0);
const upMs=BOW_CLIP.filter(p=>p.sheet==='bow-up').reduce((sum,p)=>sum+p.ms,0);
/** Read session time only. Keep its initial, lowest and final authored holds. */
export function bowDrawingAt<T>(descent:readonly T[],elapsed:number):T{
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0,last=descent.length-1;
 const low=downMs-800,rise=downMs+400,stand=downMs+upMs-350;
 if(t<600||t>=stand)return descent[0];
 if(t>=low&&t<rise)return descent[last];
 // Ease into the cushion and slow again just before meeting the palms.
 const u=t<low?(t-600)/(low-600):1-(t-rise)/(stand-rise);
 const progress=u*(.5+u*(1.5-u));
 return descent[1+Math.round(progress*(last-2))];
}
// Both angles share the same contact beats. Use the original session clock, including
// the 1.2 s forehead hold. Retrace these drawings to avoid a jump in size on rising.
// Let the eyes close before bending. Settle at the knees, move through the
// near-identical hand-contact frames quickly, then slow into the final bow.
const beats=[0,600,740,1080,1230,1360,1490,1630,1800,2040,2230,2410,2510,2640,2810,3000,3190,3350,3490,3620,3750,3890,4050,4230,4450];
export function yeoniBowIndex(elapsed:number){
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 const low=downMs-800,rise=downMs+400,stand=downMs+upMs-350;
 if(t>=stand)return 0;
 // The recovery is shorter than the descent. Keep the knees down until the hands lift.
 const time=t<rise?t:low-(t-rise)/(stand-rise)*(low-beats[1]);
 for(let i=beats.length-1;i>0;i--)if(time>=beats[i])return i;
 return 0;
}
export function yeoniBowAt(poses:readonly Pose[],elapsed:number){
 return poses[yeoniBowIndex(elapsed)];
}
export const YEONI_FRONT_DOWN:Pose[]=[
 ...Array.from({length:12},(_,frame)=>({sheet:'bow-down',frame})),
 ...Array.from({length:13},(_,index)=>({sheet:'bow-lower',frame:index+3})),
];
export const frontBowPoseAt=(elapsed:number)=>yeoniBowAt(YEONI_FRONT_DOWN,elapsed);
