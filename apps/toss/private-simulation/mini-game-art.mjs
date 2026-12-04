const documents=new Set(['__mini-games/destiny-poker.html','__mini-games/fortune-fish.html']);
const embeddedWebp=/data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}/g;

function splitGameArt(source){
 const parts=[],images=[],indices=new Map();
 let cursor=0,repeated=false;
 for(const match of source.matchAll(embeddedWebp)){
  const image=match[0];
  if(indices.has(image))repeated=true;
  else{indices.set(image,images.length);images.push(image);}
  parts.push(source.slice(cursor,match.index),indices.get(image));
  cursor=match.index+image.length;
 }
 parts.push(source.slice(cursor));
 return repeated?{parts,images}:null;
}

export function packGameArt(source){
 const pieces=splitGameArt(source);
 if(!pieces)return source;
 const csp=source.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/i)?.[0];
 if(!csp)throw Error('Private mini game is missing its frame policy');
 // Keep the opaque frame, its private window.name state, the exact HTML and
 // every data URL. No image fetch or canvas-origin change is needed.
 const payload=JSON.stringify(pieces).replaceAll('<','\\u003c');
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8">'+csp
  +'</head><body><script>addEventListener("load",()=>{const {parts,images}='+payload
  +';const html=parts.map(part=>typeof part==="number"?images[part]:part).join("");'
  +'document.open();document.write(html);document.close();},{once:true});</script></body></html>';
}

export default function privateMiniGameArt(){
 return {name:'private-mini-game-image-deduplication',generateBundle(_options,bundle){
  for(const name of documents){
   const document=bundle[name];
   if(document?.type!=='asset')throw Error('Missing private mini game '+name);
   const source=typeof document.source==='string'?document.source:new TextDecoder().decode(document.source);
   document.source=packGameArt(source);
  }
 }};
}
