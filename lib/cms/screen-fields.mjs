// Server only. Separate published overrides from the source catalogue, which
// includes paid copy and must never be shipped to an anonymous client.
import {liveFields} from './live-registry.mjs';
import {editorialFields} from './editorial-inventory.mjs';
import {staticFields} from './static-inventory.mjs';
import {archiveFields} from './archive-fields.mjs';
import inventory from './screen-inventory.generated.json' with {type:'json'};

import { directDetailFields } from './direct-detail.mjs';
import { standaloneDetailFields } from './standalone-detail.mjs';
import { consultationDetailFields } from './consultation-detail.mjs';
import { pairDetailFields } from './pair-detail.mjs';
import { catDetailFields } from './cat-detail.mjs';
import { featureDetailFields } from './feature-detail.mjs';

const fields=Object.assign(Object.create(null),liveFields,archiveFields,
  consultationDetailFields,pairDetailFields,catDetailFields,featureDetailFields,standaloneDetailFields,directDetailFields);
const names=new Map(Object.values(liveFields).filter(f=>f.serviceId&&f.label.endsWith(' / 서비스명')).map(f=>[f.serviceId,f.base]));
const seen=new Set();
function registerLiteral(key,field) {
  const pages=(field.pages||[field.page]).filter(page=>{
    const id=page+'\n'+(field.attr||'')+'\n'+field.base.replace(/\s+/g,' ').trim();
    if(seen.has(id))return false;
    seen.add(id);
    return true;
  });
  if(!pages.length)return;
  fields[key]={...field,page:pages[0],pages};
}
for(const [key,field] of Object.entries(staticFields))registerLiteral(key,field);
for(const [key,field] of Object.entries(editorialFields))registerLiteral(key,field);
for(const [id,base,attr,pages] of inventory){
  const serviceId=pages[0].split('/')[1]||'home';
  const name=names.get(serviceId)||({home:'홈',ggulggul:'꿀꿀운세',yeongnyangi:'영냥이',today:'오늘의 운세',fortune:'운세',about:'서비스 소개'})[serviceId]||serviceId;
  const kind=({placeholder:'입력 안내',alt:'그림 설명',title:'도움말','aria-label':'접근성 안내'})[attr]||'화면';
  registerLiteral('ui.'+id,{type:'text',label:name+' / '+kind,serviceId,literal:true,attr,base,pages,max:Math.max(60,base.length*3)});
}
seen.clear();
export const screenFields=Object.freeze(fields);
export const pathFor = p => String(p||'/').split(/[?#]/)[0].replace(/^\/(ko|en|ja|zh|zh-cn|zh-tw|es|fr|vi|de|hi|ms|nl)(?=\/|$)/i,'').replace(/\/index\.html$/i,'').replace(/\/+$/,'') || '/';
export function fieldPage(field,page){
  const path=pathFor(page);
  const paths=field.pages||[field.page];
  return paths.find(p=>p==='*'||pathFor(p)===path) ||
    (path==='/static' || /^\/(?:en|ja|zh|zh-tw)(?:\/(?:index\.html)?)?$/i.test(page) ? paths.find(p=>pathFor(p)==='/ggulggul') : undefined);
}

const services=new Map();
function serviceOf(f){return f.serviceId||f.page.split('/')[1]||'home';}
for(const f of Object.values(fields)){
  const id=serviceOf(f);
  if(!services.has(id)){
    const label=names.get(id)||f.label.split(' / ')[0];
    services.set(id,{id,label,count:0});
  }
  services.get(id).count++;
}
const serviceList=[...services.values()].sort((a,b)=>a.label.localeCompare(b.label,'ko'));
export function catalog(params,state){
  const q=(params.get('q')||'').trim().toLowerCase().slice(0,200);
  const group=params.get('group'),service=params.get('service');
  const page=params.get('page');
  const offset=Math.max(0,Number(params.get('offset'))||0);
  const registry=Object.create(null);
  let count=0;
  for(const [key,f] of Object.entries(fields)){
    if(service&&serviceOf(f)!==service)continue;
    if(group==='here'&&!fieldPage(f,page))continue;
    if(group==='results'&&!/^(static|remedy|archive)\./.test(key))continue;
    if(group==='shared'&&!(f.pages?.length>1))continue;
    if(group==='ui'&&(f.type!=='text'||/^(static|remedy|archive)\./.test(key)))continue;
    if(group==='pending'&&!Object.hasOwn(state.draft,key))continue;
    if(q&&![key,f.label,f.serviceId,f.base,...(f.pages||[f.page]),state.published[key]?.text,state.draft[key]?.text,
      ...Object.values(state.published[key]?.perPage||{}).map(v=>v.text),...Object.values(state.draft[key]?.perPage||{}).map(v=>v.text)]
      .some(v=>v?.toLowerCase().includes(q)))continue;
    if(count>=offset&&count<offset+50)registry[key]=f;
    count++;
  }
  return {registry,count,...(offset===0?{services:serviceList}:{})};
}
