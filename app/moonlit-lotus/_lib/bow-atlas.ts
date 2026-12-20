import {bowDrawingAt,yeoniBowIndex} from './bow-drawing';
import type {ZodiacSpecies} from './companions';

export function yeoniBowDrawing(rear:boolean,elapsed:number){
 return {url:'/assets/moonlit-lotus/yeoni/bow-v1/'+(rear?'rear':'front')+'.webp',frame:yeoniBowIndex(elapsed),columns:5,rows:5};
}

// The painted rows restart from standing at frame 4. Follow the knees down before
// extending the paws, then retrace the same silhouettes to avoid a hop at loop end.
const kneel=[0,1,2,5,6,7,9,8];
const descent:Record<ZodiacSpecies|'cat'|'hanbi',number[]>={
 cat:[0,1,2,3,5,6,7,8,9],
 hanbi:[0,1,2,4,5,6,7,9,8],
 mouse:kneel,ox:kneel,tiger:kneel,dragon:kneel,sheep:kneel,monkey:kneel,pig:kneel,
 rabbit:[0,1,2,4,5,6,7,8],
 snake:[0,1,2,4,5,6,9,8,7],
 horse:[0,1,2,5,6,7,8],
 rooster:[0,1,2,5,6,9,7,8],
 dog:[0,1,2,5,6,9,7,8],
};
export function companionBowFrame(id:keyof typeof descent,elapsed:number){
 return bowDrawingAt(descent[id],elapsed);
}
