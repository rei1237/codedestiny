import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { prepare } from '../neo-briefing.mjs';
import { generateReview } from './neo-review-generation.mjs';

const hash = x=>createHash('sha256').update(x).digest('hex');
const fail = code=>{throw Error(code);};
const eligible = o => o && o.state==='received' && o.deliveryMode==='manual_email' &&
  o.payment?.status==='paid' && !o.payment.blocked && !o.cancellationRequestedAt && !o.contentDeletedAt &&
  (!o.deliveryAttempt || o.deliveryAttempt.state==='failed') && !o.manualDelivery && !o.deliveries?.length && !o.mailJobs?.some(j=>j.kind==='answer') &&
  o.questions?.length && !o.questions.some(q=>q.correction) && /^[^\s@,;<>]+@[^\s@,;<>]+$/.test(o.email);
const stamp = o=>hash(JSON.stringify([o.id,o.version,o.email,o.birth,o.partnerBirth,o.questions,o.locale,o.context,o.goodPeriod,o.difficultPeriod,o.quote]));
const today = ()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());

// Separate from the service. Persist only single-use delivery claims and provider IDs.
// An interrupted or ambiguous send must never fall back to another send on restart.
export function deliveryJournal(folder) {
  const file=(id,kind)=>join(folder,hash(id)+'.'+kind);
  async function read(id,kind) {
    try {return await readFile(file(id,kind),'utf8');}
    catch (e) {if (e.code!=='ENOENT') throw e;}
  }
  async function put(id,kind,data) {
    await mkdir(folder,{recursive:true,mode:0o700});
    await writeFile(file(id,kind),data,{flag:'wx',mode:0o600,flush:true});
  }
  return {
    async find(id) {
      const claim=await read(id,'claim');
      if (claim===undefined) return null;
      return {stamp:claim,providerId:await read(id,'receipt')};
    },
    claim:(id,value)=>put(id,'claim',value),
    receipt:(id,value)=>put(id,'receipt',value),
  };
}

export function reviewQueue({adapters,journal,calculate=prepare,generate=generateReview}) {
  const jobs=new Map();
  let scanning=false;
  const check = async job=>{
    const fresh=await adapters.get(job.id);
    if (!eligible(fresh) || stamp(fresh)!==job.stamp) fail('STALE_ORDER');
    return fresh;
  };
  const rotate=(j,state)=>{j.state=state;j.revision=randomUUID();};
  async function build(j,instructions) {
    rotate(j,'generating');
    j.pending=instructions;
    try {
      const order=await check(j);
      const packet=await calculate(order,today());
      const result=await generate({packet,previous:j.result?.draft,instructions,compose:adapters.compose});
      await check(j);
      j.result=result;
      j.number++;
      j.pending=result.issues.length?instructions:[];
      rotate(j,result.issues.length?'issues':'ready');
    } catch(e) {
      rotate(j,e.message==='STALE_ORDER'?'stale':'failed');
    }
  }
  async function record(j) {
    rotate(j,'recording');
    try {
      const saved=await journal.find(j.id);
      if (!saved?.providerId || saved.stamp!==j.stamp) return rotate(j,'unknown');
      if (!await adapters.confirm({providerId:saved.providerId,to:j.to})) return rotate(j,'confirm');
      const fresh=await adapters.get(j.id);
      if (!fresh.manualDelivery) {
        if (!eligible(fresh) || stamp(fresh)!==j.stamp) return rotate(j,'conflict');
        const done=await adapters.complete(j.id,fresh.version);
        if (!done?.manualDelivery?.sentAt) fail('NOT_RECORDED');
      }
      j.result=null;
      j.questions=[];
      j.to='';
      rotate(j,'sent');
    } catch { rotate(j,'confirm'); }
  }
  async function deliver(j) {
    rotate(j,'sending');
    let started=false;
    try {
      const row=await check(j);
      const {draft,pdf}=j.result;
      await journal.claim(j.id,j.stamp);
      started=true;
      const {providerId}=await adapters.send({to:row.email,subject:draft.subject,email:draft.email,pdf,
        idempotencyKey:'neo-review-'+hash(j.id)});
      if (!providerId) fail('UNCERTAIN');
      await journal.receipt(j.id,providerId);
      await record(j);
    } catch(e) {rotate(j,started?'unknown':e.message==='STALE_ORDER'?'stale':'conflict');}
  }
  async function scan() {
    if (scanning) return;
    scanning=true;
    try {
      const rows=await adapters.list();
      let incomplete=false;
      for (const row of rows) {
        const old=jobs.get(row.id);
        if (old?.state==='confirm') {
          // A slow mail event must not require a second approval or resend.
          await record(old);
          continue;
        }
        if (old && ['generating','sending','recording','sent','unknown','conflict'].includes(old.state)) continue;
        if (!eligible(row)) {jobs.delete(row.id);continue;}
        if (old && old.stamp===stamp(row) && old.state!=='stale') continue;
        // Invalidate the displayed revision before waiting on any network call.
        if (old) rotate(old,'stale');
        try {
          const order=await adapters.get(row.id);
          if (!eligible(order)) {jobs.delete(row.id);continue;}
          const saved=await journal.find(row.id);
          const j={id:row.id,to:order.email,stamp:stamp(order),number:0,pending:[],
            questions:order.questions.map(q=>({text:q.text,mode:q.readingMode}))};
          jobs.set(j.id,j);
          if (saved) rotate(j,saved.providerId?'confirm':'unknown');
          else await build(j,[]);
        } catch {
          // One unavailable order must not starve the rest of the paid queue.
          incomplete=true;
        }
      }
      if (incomplete) fail('PARTIAL_SCAN');
    } finally {scanning=false;}
  }
  async function act({id,revision,action,instructions}) {
    const j=jobs.get(id);
    if (!j || !revision || revision!==j.revision) fail('INVALID_REVISION');
    if (action==='record' && j.state==='confirm') return record(j);
    if (action==='approve' && j.state==='ready' && j.result && !j.result.issues.length) return deliver(j);
    if (action==='hold' && ['ready','issues','failed'].includes(j.state)) {
      j.resume=j.state;return rotate(j,'hold');
    }
    if (action==='resume' && j.state==='hold') return rotate(j,j.resume);
    if (action==='retry' && j.state==='failed') return build(j,j.pending);
    if (action==='revise' && j.result && ['ready','issues','failed'].includes(j.state)) {
      if (typeof instructions!=='string'||instructions.length>4000||!instructions.trim()) fail('INVALID_INSTRUCTION');
      const lines=instructions.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      return build(j,[...new Set(lines)]);
    }
    fail('INVALID_ACTION');
  }
  return {scan,act,
    views:()=>[...jobs.values()].map(({id,to,questions,state,revision,number,result,pending})=>({
      id,to,questions,state,revision,number,pending,
      ...(result?{draft:result.draft,changes:result.changes,issues:result.issues,diff:result.diff}:{}),
    })),
    pdf:(id,revision)=>{const job=jobs.get(id);return job && job.revision===revision?job.result?.pdf:null;},
  };
}
