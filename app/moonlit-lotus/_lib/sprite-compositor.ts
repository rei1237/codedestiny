// Atlas cells were trimmed to the whole silhouette. The flower, scarf and tail
// move its centre even when both knees are still. Anchor to the painted hooves
// in a 384 px cell, then to the knees as the weight transfers to the hands.
const registration:Record<string,{x:number[];y:number[];scale?:number[]}>={
 'rear-v3/down':{
  x:[201,199,194,191,198,196,195,193,199,198,195,193,200,201,202,202],
  y:[352,352,352,352,352,352,352,352,353,353,353,353,352,352,353,353],
 },
 'rear-v3/lower':{
  x:[202,197,192,189,203,197,192,187,203,197,193,186,201,196,192,186],
  y:[352,353,353,353,353,353,353,352,352,352,352,352,353,353,352,353],
 },
 '2d-v2/bow-down':{
  x:[199,197,191,185,202,200,192,186,200,196,196,188,205,201,197,188],
  y:[345,345,346,345,345,340,341,345,347,348,350,348,349,351,350,350],
  scale:[1,1,1,1,1,1,1,1,.965,.965,.97,.97],
 },
 '2d-v2/bow-lower':{
  x:[199,198,198,198,198,198,198,198,198,198,198,198,198,198,198,198],
  y:[350,351,351,350,351,351,351,351,352,351,350,350,351,351,350,351],
  scale:[.97,.97,.97,.97,.972,.975,.98,.985,.99,.995],
 },
};
export function yeoniRegistration(src:string,frame:number){
 const sheet=src?.match(/\/yeoni\/(rear-v3\/(?:down|lower)|2d-v2\/bow-(?:down|lower))\.webp(?:[?#]|$)/)?.[1];
 if(!sheet)return null;
 const anchors=registration[sheet],scale=anchors.scale?.[frame]??1;
 return {x:192-anchors.x[frame]*scale,y:352-anchors.y[frame]*scale,scale};
}
// Layout in the original 384 px coordinate space, independent of preview resolution.
export const bowCell={front:{width:336,height:336},rear:{width:256,height:308}};
/** One decoded drawing per paint. Presentation never owns session time or completion. */
export function createSpriteCompositor(canvas: HTMLCanvasElement, size = 384) {
 const context = canvas.getContext('2d');
 if (!context) throw new Error('Sprite canvas unavailable');
 canvas.width = canvas.height = size;
 type Drawing = {image:HTMLImageElement;frame:number;columns:number;rows:number};
 let displayed:Drawing|null=null, latest:Drawing|null=null, disposed=false;
 const paint=()=>{
  if(disposed||!latest)return;
  const {image,frame,columns,rows}=latest;
  if(displayed?.image===image&&displayed.frame===frame&&displayed.columns===columns&&displayed.rows===rows)return;
  const width=image.naturalWidth/columns,height=image.naturalHeight/rows;
  // clear + draw run in one task. The browser never presents the cleared surface.
  // Blending distinct silhouettes causes ghost edges even with complementary alpha.
  context.clearRect(0,0,size,size);
  // Native-resolution cells were cropped around x=192 with eight pixels below the feet.
  if(image.src?.includes('/yeoni/bow-v1/')){
   const ratio=size/384,cell=image.src.includes("/bow-v1/rear.")?bowCell.rear:bowCell.front;
   context.drawImage(image,frame%columns*width,Math.floor(frame/columns)*height,width,height,
    (192-cell.width/2)*ratio,(360-cell.height)*ratio,cell.width*ratio,cell.height*ratio);
   displayed=latest;
   return;
  }
  const anchor=yeoniRegistration(image.src,frame);
  const x=(anchor?.x??0)*size/384,y=(anchor?.y??0)*size/384,extent=(anchor?.scale??1)*size;
  const draw=()=>context.drawImage(image,frame%columns*width,Math.floor(frame/columns)*height,width,height,x,y,extent,extent);
  draw();
  if(anchor){
   // Knock back faint rectangular matte residue using the same frame's alpha.
   context.globalCompositeOperation='destination-in';
   draw();
   context.globalCompositeOperation='source-over';
  }
  displayed=latest;
 };
 return {
  show(image:HTMLImageElement,frame:number,_immediate=false,columns=4,rows=4){
   if(disposed||!image.naturalWidth||!image.naturalHeight||!Number.isInteger(frame)||frame<0||frame>=columns*rows)return;
   latest={image,frame,columns,rows};paint();
  },
  dispose(){disposed=true;latest=displayed=null;}
 };
}
