import {yeoniBowAt} from './bow-drawing';
export const REAR_BASE='/assets/moonlit-lotus/yeoni/rear-v3';
type Pose={sheet:string;frame:number};
const poses=(sheet:string,frames:number[]):Pose[]=>frames.map(frame=>({sheet,frame}));
// Keep the hands travelling from the chest to the floor on the original down sheet.
// Lower starts with the same kneel, so join it only after both knees are planted.
export const REAR_DOWN:Pose[]=[
 ...poses('down',[0,1,2,3,4,5,6,8,9,10,7,12,13,14,15]),...poses('lower',[6,7,8,9,10,11,12,13,14,15]),
];
export const REAR_UP:Pose[]=[...REAR_DOWN].reverse();
/** Read the same session time as the front animation. Never emits completion events. */
export function rearPoseAt(elapsed:number){
 return yeoniBowAt(REAR_DOWN,elapsed);
}
