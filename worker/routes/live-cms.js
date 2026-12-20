// 기존 CmsEntry의 언어별 한 행을 교체한다. 이력은 활성 행에서 참조된 것만 읽는다.
import { readCmsThroughCache } from '../lib/cms-cache.js';
import { connectDb } from '../lib/db.js';
import { CmsEntry, CmsRevision } from '../lib/models.js';
import { RUNTIME_LOCALES } from '../../lib/i18n/locale-normalize.js';
import { liveFields } from '../../lib/cms/live-registry.mjs';

const namespace = 'screen-editor';
const locales = RUNTIME_LOCALES.map(l=>l.toLowerCase());
const respond = (status, data={}) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const has = (key) => Object.hasOwn(liveFields,key);
const validKey = key => typeof key === 'string' && has(key);
const fail = (status=400) => {throw Object.assign(new Error('invalid screen revision'),{status});};
const limited = (s,n) => typeof s === 'string' && s.length <= n && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/.test(s);
const pathFor = p => String(p||'/').split(/[?#]/)[0].replace(/^\/(ko|en|ja|zh|zh-cn|zh-tw|es|fr|vi|de|hi|ms|nl)(?=\/|$)/i,'').replace(/\/index\.html$/i,'').replace(/\/+$/,'') || '/';
const pairs = obj => Object.entries(obj).map(([key,value])=>({key,value}));
const unpack = rows => Object.fromEntries((rows||[]).filter(row=>validKey(row.key)).map(row=>[row.key,row.value]));
const pick = (candidate, values, fallback) => values.includes(candidate) ? candidate : fallback;
const imageUrl = /^\/api\/insights\/images\/insights\/(?:body|featured)\/\d{4}\/\d{2}\/[a-zA-Z0-9._%-]+\.(?:jpe?g|png|webp)$/i;
export function cleanField(key,value) {
  if (!validKey(key)) fail();
  if (value === null) return null; // clear the override, keep the original code default
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail();
  const field=liveFields[key];
  if (field.type==='card') {
    if (!Number.isInteger(value.order) || Math.abs(value.order)>100000) fail();
    return {order:value.order,hidden:value.hidden===true,featured:value.featured===true};
  }
  if (field.type==='image') {
    if (typeof value.src!=='string' || (!imageUrl.test(value.src) && value.src!==field.base) || !limited(value.alt,240)) fail();
    return {src:value.src,alt:value.alt,position:pick(value.position,['top','center','bottom'],'center')};
  }
  if (!limited(value.text,field.max || 2000) || !value.text.trim() ||
      /(?:\d[\d,.]*\s*(?:원|월정석|개월권|회권|% 할인)|(?:₩|\$)\s*\d|무제한 제공|평생 이용|자동 지급)/.test(value.text)) fail();
  let link='';
  if (value.link) {
    if (!limited(value.link,300) || !/^\/(?!\/)[a-z0-9가-힣/_-]*\/?(?:#[a-z0-9_-]+)?$/i.test(value.link) ||
        /^\/(?:admin|api|payment|checkout|auth|logout)(?:\/|$)/i.test(value.link)) fail();
    link=value.link;
  }
  return {text:value.text,link,bold:value.bold===true,accent:value.accent===true,
    size:pick(value.size,['small','large'],''),align:pick(value.align,['left','center','right'],'')};
}
export function prepareChanges(state, action, input, saved) {
  const published={...state.published}, draft={...state.draft};
  if (action==='/draft') {
    if (!input.changes || typeof input.changes!=='object' || Array.isArray(input.changes)) fail();
    for (const [key,val] of Object.entries(input.changes)) {
      const clean=cleanField(key,val);
      if (JSON.stringify(published[key]??null)===JSON.stringify(clean)) delete draft[key];
      else draft[key]=clean;
    }
    for (const key of input.discard || []) { if (!validKey(key)) fail(); delete draft[key]; }
    return {published,draft};
  }
  const restore=action==='/restore';
  const source=restore ? saved : draft;
  const keys=restore && !input.keys ? [...new Set([...Object.keys(source),...Object.keys(published)])] : input.keys;
  if (!Array.isArray(keys) || !keys.length || new Set(keys).size!==keys.length) fail();
  for (const key of keys) {
    if (!validKey(key) || (!restore && !Object.hasOwn(draft,key))) fail();
    const v=cleanField(key,source[key]??null);
    if (v===null) delete published[key]; else published[key]=v;
    if (!restore || JSON.stringify(draft[key])===JSON.stringify(v)) delete draft[key];
  }
  return {published,draft,keys};
}
function byPage(entries,page) {
  const paths=new Set([pathFor(page)]);
  if(paths.has('/static') || /^\/(?:en|ja|zh|zh-tw)(?:\/(?:index\.html)?)?$/i.test(page))paths.add('/ggulggul');
  return Object.fromEntries(Object.entries(entries).filter(([key])=>{
    const def=liveFields[key];
    return def && (def.page==='*' || [def.page,...(def.pages||[])].some(p=>paths.has(pathFor(p))));
  }));
}
export async function liveCms(request,env,actor,action,db={CmsEntry,CmsRevision,connectDb}) {
  try {
    const url=new URL(request.url);
    const locale=(url.searchParams.get('locale')||'ko').toLowerCase();
    if (!locales.includes(locale)) return respond(400);
    const query={namespace,key:'screen',locale};
    const isPublic=action==='/public';
    const get=request.method==='GET';
    if (isPublic ? !get : !actor?.userId) return respond(403);
    const load = async () => {
      await db.connectDb(env);
      const row=await db.CmsEntry.findOne(query,isPublic ? {'fields.published':1,'fields.release':1} : {}).lean();
      return row || {};
    };
    const head=isPublic && db.CmsEntry===CmsEntry
      ? (await readCmsThroughCache({key:'screen-content:v1:'+locale,ttlSeconds:2,staleTtlSeconds:86400,load})).value
      : await load();
    const fields=head?.fields||{};
    const published=unpack(fields.published);
    const release=fields.release||0;
    if (isPublic) {
      const path=url.searchParams.get('page')||'/';
      if (!path.startsWith('/') || path.length>500) return respond(400);
      const entries=byPage(published,path);
      const defaults=Object.fromEntries(Object.keys(entries).filter(k=>liveFields[k].type==='text').map(k=>[k,liveFields[k].base]));
      return respond(200,{release,entries,defaults});
    }
    const draft=unpack(fields.draft), revision=head?.version||0;
    const history=fields.history||[];
    const state={published,draft,release,revision};
    const revisionFor=async version=>{
      if (version===0) return {};
      const item=history.find(x=>x.release===version);
      if (!item) fail(404);
      const doc=await db.CmsRevision.findOne({...query,_id:item.id,version}).lean();
      if (!doc) fail(404);
      return unpack(doc.fields.published);
    };
    if (get && action==='') return respond(200,{...state,registry:liveFields,history});
    if (get && action==='/version') {
      const version=Number(url.searchParams.get('version'));
      return respond(200,{published:await revisionFor(version)});
    }
    if (get && action==='/media') {
      const media = await db.CmsEntry.find({namespace,key:/^media-/}).sort({updatedAt:-1}).limit(100).select('fields').lean();
      return respond(200,{items:media.map(item=>item.fields)});
    }
    if (request.method!=='POST' || !['/draft','/publish','/restore'].includes(action)) return respond(405);
    const raw=await request.text();
    if (raw.length>500000) return respond(413);
    let input;
    try { input=JSON.parse(raw); } catch { return respond(400); }
    if (!input || !/^[a-z0-9-]{12,80}$/i.test(input.requestId)) return respond(400);
    if (fields.requestId===input.requestId || history.some(h=>h.requestId===input.requestId)) return respond(200,{...state,history});
    if (input.revision!==revision) return respond(409,{...state,history});
    const saved=action==='/restore' ? await revisionFor(input.version) : null;
    const change=prepareChanges(state,action,input,saved);
    const next={published:pairs(change.published),draft:pairs(change.draft),release,history,requestId:input.requestId};
    if (JSON.stringify(next).length>3000000) return respond(413);
    const updatedBy=actor.userId;
    if (change.keys) {
      const note=limited(input.note,300) ? input.note : '';
      const version=release+1;
      const doc=await db.CmsRevision.create({...query,version,fields:{published:next.published},updatedBy,note,status:'published'});
      next.release=version;
      next.history=[{release:version,id:doc._id,keys:change.keys,updatedBy,note,at:new Date(),requestId:input.requestId,from:saved ? input.version : null},...history];
    }
    // Only one CAS succeeds. A losing writer's unreferenced revision can never be read as a release.
    const updated=await db.CmsEntry.findOneAndUpdate({...query,version:revision},
      {$set:{fields:next,version:revision+1,updatedBy,status:'draft',channel:'runtime'}},
      {upsert:!head.version,new:true,setDefaultsOnInsert:false}).lean();
    if (!updated) return respond(409);
    return respond(200,{published:change.published,draft:change.draft,revision:updated.version,release:next.release,history:next.history});
  } catch(e) {
    return respond(e.code===11000 ? 409 : [400,404,413].includes(e.status) ? e.status : 503);
  }
}
