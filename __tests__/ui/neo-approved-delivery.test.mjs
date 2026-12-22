import test from 'node:test';
import assert from 'node:assert/strict';
import { createNeoMock } from '../../scripts/lib/neo-consultation-mock.mjs';
import { createNeoService } from '../../worker/neo-consultation/service.js';
import { handleNeoConsultations } from '../../worker/routes/neo-consultations.js';
import { approvedPdfTransport } from '../../worker/neo-consultation/approved-delivery.js';
import { sendEmail } from '../../worker/lib/resend.js';

const admin = {id:'admin'};
const owner = 'customer';
const email = 'fiction@example.invalid';
const approval = {
  email:'AI 상담을 검수했습니다. 가상의 편지 전문',subject:'테스트 승인 메일',confirmed:true,
  pdf:Buffer.from('%PDF-1.7\n'+'0'.repeat(300000)+'\n%%EOF\n').toString('base64'),
};
const state = m => m.repository.get(m.order.id);
async function setup() {
  const m=createNeoMock();
  let order=await m.service.create(owner,{
    questions:[{text:'업무 변화가 궁금합니다',readingMode:'saju'}],
    birth:{date:'1997-03-20',calendar:'solar',gender:'female',time:'13:10',timeUnknown:false},
    email,consent:true,
  });
  order=await m.service.quote(owner,order.id,order.version);
  order=await m.service.prepare(owner,order.id,order.quote.id);
  order=await m.pay(order.id);
  const calls=[];
  const transport={
    async send(...args){calls.push(args);return {state:'confirm',providerId:'mock-receipt'};},
    async confirm(){return true;},
  };
  const service=createNeoService({...m,approvedTransport:transport});
  async function post(action='send-approved-pdf',data={},actor=admin) {
    const request=new Request('https://mock.invalid/api/admin/neo-consultations/'+order.id+'/'+action,{
      method:'POST',body:JSON.stringify({...data}),
    });
    const result=await handleNeoConsultations(request,{service,admin:actor});
    return {status:result.status,...await result.json()};
  }
  const send=(args={},actor=admin)=>post('send-approved-pdf',{...approval,version:order.version,...args},actor);
  return {...m,order,service,calls,transport,send,post};
}

test('관리자 승인 1회만 전달하고 수신자는 주문에서 고정한다. 환불·정정·버전·중복 검사',async()=>{
  const m=await setup();
  await m.service.maintenance(m.order.id);
  assert.equal((await state(m)).version,m.order.version);
  for (const bad of [{version:m.order.version-1},{confirmed:false},{email:'고지 누락'},{pdf:'eA=='},{subject:'Subject\nCC: abc'}]) {
    assert.notEqual((await m.send(bad)).status,200);
  }
  assert.equal((await m.send({},null)).status,401);
  assert.equal(m.calls.length,0);
  const result=await Promise.all([m.send({to:'other@example.invalid'}),m.send()]);
  const done=result.find(row=>row.status===200);
  assert.equal(m.calls.length,1);
  assert.equal(m.calls[0][0],email);
  assert.match(m.calls[0][2],/^neo-review-[a-f0-9]{64}$/);
  assert.equal(done.order.state,'sent');
  assert.equal(done.order.manualDelivery.by,admin.id);
  assert.ok(done.order.contentDeleteAfter);
  assert.equal(done.order.deliveryAttempt.state,'sent');
  assert.equal((await m.send({version:done.order.version})).status,409);
  assert.equal(m.calls.length,1);
  const publicRow=await m.service.get(owner,m.order.id);
  assert.equal(publicRow.deliveryAttempt,undefined);
  assert.doesNotMatch(JSON.stringify(await state(m)),/테스트 승인 메일|가상의 편지 전문|JVBERi0/);
  assert.equal(done.order.deliveries.length,0);
  assert.equal(done.order.mailJobs.length,1);
});

test('결제 차단·환불·주문 불일치와 취소·정정이 있으면 메일을 보내지 않는다',async()=>{
  for(const changes of [{blocked:true},{status:'refunded'},{status:'pending'},{amountKRW:1},{requestId:'mismatch'},{quoteId:'mismatch'}]){
    const m=await setup();
    Object.assign(m.paymentRows.get(m.order.payment.id),changes);
    assert.equal((await m.send()).status,409);
    assert.equal(m.calls.length,0);
  }
  for(const correction of [true,false]){
    const m=await setup();
    const changed=correction
      ? await m.service.requestCorrection(admin,m.order.id,'q1','질문 정정',m.order.version)
      : await m.service.requestCancellation(owner,m.order.id,m.order.version);
    assert.equal((await m.send({version:changed.version})).status,409);
    assert.equal(m.calls.length,0);
  }
});

test('확인 지연과 기록 충돌이 발생해도 확인 경로는 메일을 다시 보내지 않는다',async()=>{
  const m=await setup();
  m.transport.confirm=async()=>false;
  const pending=(await m.send()).order;
  assert.equal(pending.deliveryAttempt.state,'confirm');
  assert.equal(pending.manualDelivery,undefined);
  assert.equal((await m.send({version:pending.version})).status,409);
  await assert.rejects(m.service.requestCorrection(admin,pending.id,'q1','내용 변경',pending.version),{code:'DELIVERY_PENDING'});
  await assert.rejects(m.service.requestCancellation(owner,pending.id,pending.version),{code:'DELIVERY_CHECK_REQUIRED'});
  m.transport.confirm=async()=>true;
  const cas=m.repository.compareAndSwap;
  m.repository.compareAndSwap=async()=>false;
  assert.equal((await m.post('confirm-approved-pdf')).status,503);
  m.repository.compareAndSwap=cas;
  const done=(await m.post('confirm-approved-pdf')).order;
  assert.equal(done.state,'sent');
  assert.equal((await m.post('confirm-approved-pdf')).order.version,done.version);
  assert.equal(m.calls.length,1);
});

test('불명 응답과 확실한 발송 거부를 구별한다',async()=>{
  const m=await setup();
  m.transport.send=async()=>{throw Error('비공개 원문');};
  const uncertain=await m.send();
  assert.equal(uncertain.order.deliveryAttempt.state,'unknown');
  assert.doesNotMatch(JSON.stringify(uncertain),/비공개 원문|가상의 편지 전문/);
  assert.equal((await m.send({version:uncertain.order.version})).status,409);
  assert.equal((await m.post('confirm-approved-pdf')).status,409);
  const n=await setup();
  const send=n.transport.send;
  n.transport.send=async()=>({state:'failed'});
  const rejected=(await n.send()).order;
  assert.equal(rejected.deliveryAttempt.state,'failed');
  n.transport.send=send;
  assert.equal((await n.send({version:rejected.version})).order.state,'sent');
});

test('Resend 전송은 예산 중단을 존중하고 PDF 하나만 첨부한다. 수신자와 상태 확인도 일치해야 한다',async t=>{
  const env={RESEND_API_KEY:'mock',EMAIL_FROM:'sender@example.invalid'};
  const envelope={id:'mock-mail',to:[email],last_event:'sent'};
  const transport=approvedPdfTransport(env,sendEmail,async(url,options)=>{
    assert.equal(url,'https://api.resend.com/emails/mock-mail');
    assert.equal(options.method,'GET');
    return Response.json(envelope);
  });
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    calls.push({url,init});
    return Response.json({id:'mock-mail'});
  });
  const paused=approvedPdfTransport({...env,RESEND_SEND_LIMITS:'paused'},sendEmail);
  assert.equal((await paused.send(email,approval,'key')).state,'failed');
  assert.equal(calls.length,0);
  assert.deepEqual(await transport.send(email,approval,'key'),{state:'confirm',providerId:'mock-mail'});
  assert.equal(calls.length,1);
  assert.equal(calls[0].init.headers['Idempotency-Key'],'key');
  const payload=JSON.parse(calls[0].init.body);
  assert.equal(payload.attachments.length,1);
  assert.equal(payload.attachments[0].content,approval.pdf);
  assert.deepEqual(payload.to,[email]);
  assert.equal(await transport.confirm('mock-mail',email),true);
  envelope.last_event='bounced';
  assert.equal(await transport.confirm('mock-mail',email),false);
  envelope.last_event='delivered';
  envelope.to.push('other@example.invalid');
  assert.equal(await transport.confirm('mock-mail',email),false);
});
