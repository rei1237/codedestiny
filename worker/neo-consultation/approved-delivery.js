import { NEO_EMAIL_FEATURE, neoError } from '../../lib/neo-consultation/contract.js';
import { getEnv } from '../lib/env.js';

const PDF_BYTES = 20*1024*1024;
const providerId = id => typeof id==='string' && /^[A-Za-z0-9_-]{1,180}$/.test(id);
const sentEvents = new Set(['sent','delivered','opened','clicked']);
const fail = (code,message,status=409) => {throw Object.assign(neoError(code,message,status),{safeDeliveryError:true});};
export const pendingPdf = row => ['sending','unknown','confirm'].includes(row.deliveryAttempt?.state);

// Do not allocate a second copy of the entire PDF in the Worker.
function validPdf(value) {
  if (typeof value!=='string' || value.length<16 || value.length%4 || value.length>4*Math.ceil(PDF_BYTES/3)) return false;
  const pad = value.endsWith('==')?2:value.endsWith('=')?1:0;
  if (value.length/4*3-pad>PDF_BYTES || /[^A-Za-z0-9+/]/.test(value.slice(0,value.length-pad))) return false;
  try {return atob(value.slice(0,12)).startsWith('%PDF-') && /%%EOF\s*$/.test(atob(value.slice(-1024)));}
  catch {return false;}
}

function validate(input) {
  if (input?.confirmed!==true || !Number.isSafeInteger(input.version) ||
      typeof input.subject!=='string' || !input.subject.trim() || input.subject.length>200 || /[\x00-\x1f\x7f]/.test(input.subject) ||
      typeof input.email!=='string' || !input.email.trim() || input.email.length>30000 || !input.email.includes('AI') ||
      !validPdf(input.pdf))
    fail('INVALID_BRIEFING','승인한 메일 제목, AI 상담 고지와 PDF 한 개를 확인해 주세요.',400);
}

// Never allow a client to choose the sender, recipients, attachment URL or idempotency key.
export function approvedPdfTransport(env, sendEmail, fetchImpl=globalThis.fetch) {
  return {
    async send(to,content,key) {
      const result=await sendEmail(env,{
        to,subject:content.subject,text:content.email,privateErrors:true,signal:AbortSignal.timeout(30000),
        attachments:[{filename:'Neo-Strategy-Briefing.pdf',content:content.pdf,content_type:'application/pdf'}],
        idempotencyKey:key,
      });
      if (result?.ok && providerId(result.data?.id)) return {state:'confirm',providerId:result.data.id};
      // Budget failures are preflight rejections. A timeout, invalid success response,
      // 409 or ambiguous provider failure never permits another send.
      if (!result?.ok && ([400,401,403,413,422,429].includes(result?.status) ||
          result?.error==='missing_api_key' || (result?.status===503 && !result.data && /^mail_/.test(result.error))))
        return {state:'failed'};
      return {state:'unknown'};
    },
    async confirm(id,to) {
      if (!providerId(id)) return false;
      const key=getEnv(env,'RESEND_API_KEY');
      if (!key) return false;
      const response=await fetchImpl('https://api.resend.com/emails/'+id,{
        method:'GET',headers:{Authorization:'Bearer '+key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),
      });
      if (!response.ok) return false;
      const message=await response.json();
      return message?.id===id && Array.isArray(message.to) && message.to.length===1 && message.to[0]===to &&
        !message.cc?.length && !message.bcc?.length && sentEvents.has(message.last_event);
    },
  };
}

async function keyFor(id) {
  // Same idempotency namespace as the operator workstation.
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
  return 'neo-review-'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
}

export function approvedPdfMethods({read,save,payments,now,transport}) {
  async function current(admin,id) {
    if (!admin?.id) fail('ADMIN_REQUIRED','관리자 로그인이 필요합니다.',403);
    if (!transport) fail('DELIVERY_UNAVAILABLE','발송 연결을 확인해 주세요.',503);
    const row=await read(id);
    if (row.deliveryMode!=='manual_email' || row.contentDeletedAt || row.cancellationRequestedAt ||
        row.payment?.status!=='paid' || row.payment.blocked || !row.payment.id ||
        !row.questions?.length || row.questions.some(q=>q.correction) || row.mailJobs.some(j=>j.kind==='answer') ||
        row.deliveries?.length || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(row.email))
      fail('DELIVERY_BLOCKED','주문의 결제·취소·정정 상태와 이메일을 확인해 주세요.');
    const p=await payments.read(row.payment.id);
    if (p.status!=='paid' || p.blocked || p.userId!==row.userId || p.featureKey!==NEO_EMAIL_FEATURE ||
        p.amountKRW!==row.quote?.totalKRW || p.requestId!==id || p.quoteId!==row.quote?.id)
      fail('PAYMENT_MISMATCH','주문과 결제 상태를 확인해 주세요.');
    return row;
  }

  async function confirmApprovedPdf(admin,id) {
    const row=await current(admin,id);
    if (row.manualDelivery) return row;
    if (row.state!=='received' || row.deliveryAttempt?.state!=='confirm' || !providerId(row.deliveryAttempt.providerId))
      fail('CHECK_DELIVERY','발송 이력을 확인해 주세요. 재발송은 중지했습니다.');
    let sent=false;
    try {sent=await transport.confirm(row.deliveryAttempt.providerId,row.email);}
    catch { /* Unknown delivery is never permission to resend. */ }
    if (!sent) return row;
    const latest=await current(admin,id);
    if (latest.manualDelivery) return latest;
    if (latest.state!=='received' || latest.email!==row.email || latest.deliveryAttempt?.state!=='confirm' ||
        latest.deliveryAttempt.providerId!==row.deliveryAttempt.providerId)
      fail('CHECK_DELIVERY','주문이 변경되었습니다. 발송 이력을 확인해 주세요.');
    latest.manualDelivery={by:latest.deliveryAttempt.by,sentAt:now()};
    latest.deliveryAttempt.state='sent';
    latest.state='sent';
    latest.contentDeleteAfter=new Date(Date.parse(now())+7*86400000).toISOString();
    return save(latest,latest.version);
  }

  return {
    confirmApprovedPdf,
    async sendApprovedPdf(admin,id,content) {
      validate(content);
      const key=await keyFor(id);
      const row=await current(admin,id);
      if (row.version!==content.version || row.state!=='received' || row.manualDelivery ||
          (row.deliveryAttempt && row.deliveryAttempt.state!=='failed'))
        fail('CHECK_DELIVERY','이미 발송을 시도했거나 주문이 변경됐습니다. 최신 주문을 확인해 주세요.');
      row.deliveryAttempt={state:'sending',startedAt:now(),by:admin.id};
      // One durable claim per order. Only its winner may call the provider.
      // No message, file or snapshot is put into a retriable outbox.
      await save(row,row.version);
      let result;
      try {result=await transport.send(row.email,content,key);}
      catch { /* Preserve the claim on ambiguous failure. */ }
      const outcome=result?.state==='confirm' && providerId(result.providerId)
        ? {state:'confirm',providerId:result.providerId}
        : {state:result?.state==='failed'?'failed':'unknown'};
      // Outbox receipt delivery may also update the row while the provider responds.
      // Retry the metadata CAS only, never the external side effect.
      for (let attempt=0;attempt<3;attempt++) {
        const fresh=await read(id);
        if (fresh.manualDelivery || fresh.deliveryAttempt?.state!=='sending') return fresh;
        Object.assign(fresh.deliveryAttempt,outcome);
        let saved;
        try {saved=await save(fresh,fresh.version);}
        catch (e) {if (e.code==='STALE_ORDER' && attempt<2) continue; throw e;}
        if (outcome.state==='confirm') return confirmApprovedPdf(admin,id);
        return saved;
      }
    },
  };
}
