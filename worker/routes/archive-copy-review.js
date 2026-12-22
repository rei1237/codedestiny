// The operator router has verified the cookie, origin, content permission and audit log.
// Only source keys and counts cross this boundary. No customer text or record ids.
import { archiveFields } from '../../lib/cms/archive-fields.mjs';
import { archiveTypes, presentArchiveCopy, reviewQuery, reviewSlot } from '../lib/archive-copy.js';
import { CmsEntry, ServiceExecutionTransaction } from '../lib/models.js';
import { connectDb } from '../lib/db.js';

const response=(status,body={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
const size=30;
async function readPage(page) {
  const projection={'metadata.archive':1,_id:0};
  const records=await ServiceExecutionTransaction.find({
    reportType:{$in:archiveTypes}, status:'success', 'metadata.archive.result.sections.0':{$exists:true},
  },projection).sort({_id:-1}).skip((page-1)*size).limit(size+1).maxTimeMS(6000).lean();
  return records.map(item=>item.metadata.archive);
}
async function readPublished(env) {
  const { readPublishedCopy }=await import('./live-cms.js');
  return readPublishedCopy(env,'/records/view/','ko');
}
export function summarizeReview(archives,published,links) {
  const grouped=new Map();
  let automatic=0, unmatched=0;
  const decisions=Object.fromEntries(links.map(link=>[link.id,link]));
  for (const archive of archives) {
    const seen=new Set();
    presentArchiveCopy(archive,published,decisions,(kind,slot)=>{
      if (kind==='automatic') {automatic++;return;}
      if (kind==='unmatched') {unmatched++;return;}
      if (seen.has(slot.id)) return;
      seen.add(slot.id);
      let row=grouped.get(slot.id);
      if (!row) {
        const {keys,...metadata}=slot;
        row={...metadata,count:0,action:decisions[slot.id]?.action||'pending',key:decisions[slot.id]?.key||'',
          candidates:keys.map(key=>({key,label:archiveFields[key].label,text:published[key]?.text||slot.base}))};
        grouped.set(slot.id,row);
      }
      row.count++;
    });
  }
  return {automatic,unmatched,items:[...grouped.values()]};
}
export async function archiveCopyReview(request,env,actor,db={CmsEntry,connectDb,readPage,readPublished}) {
  if (!actor?.userId) return response(403);
  if (!['GET','POST'].includes(request.method)) return response(405);
  const url=new URL(request.url);
  const page=Number(url.searchParams.get('page')||1);
  if (url.searchParams.has('scope') || !Number.isSafeInteger(page) || page<1 || page>10000) return response(400);
  await db.connectDb(env);
  const head=await db.CmsEntry.findOne(reviewQuery).lean();
  const revision=head?.version||0;
  const links=head?.fields?.links||[];
  const [archives,published]=await Promise.all([db.readPage(page),db.readPublished(env)]);
  const rows=archives.slice(0,size);
  const summary=summarizeReview(rows,published,links);
  if (request.method==='GET') return response(200,{...summary,revision,records:rows.length,more:archives.length>size});
  const raw=await request.text();
  if (raw.length>8000) return response(413);
  let input;
  try {input=JSON.parse(raw);} catch {return response(400);}
  if (!['approve','hold','cancel'].includes(input?.action)) return response(400);
  if (input.revision!==revision) return response(409);
  // Recreate the slot from the same masked page. Reject changed publications,
  // forged key/position pairs and stale decisions from a concurrent session.
  const item=summary.items.find(row=>row.id===input.id);
  const candidate=item?.candidates.find(row=>row.key===input.key);
  if (!item || !candidate || candidate.text!==input.preview ||
      reviewSlot(item.reportType,item.position,input.key)?.id!==item.id) return response(409);
  const next=links.filter(link=>link.id!==item.id);
  if (input.action!=='cancel') next.push({id:item.id,action:input.action,key:input.key});
  if (JSON.stringify(next).length>2000000) return response(413);
  try {
    const result=await db.CmsEntry.findOneAndUpdate({...reviewQuery,version:revision},
      {$set:{fields:{links:next},version:revision+1,updatedBy:actor.userId,status:'draft',channel:'runtime'}},
      {upsert:!head,new:true,setDefaultsOnInsert:false}).lean();
    return result ? response(200,{ok:true,revision:result.version}) : response(409);
  } catch (error) {
    if (error.code===11000) return response(409);
    throw error;
  }
}
