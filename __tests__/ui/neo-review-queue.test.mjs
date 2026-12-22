import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { reviewQueue, deliveryJournal } from '../../scripts/lib/neo-review-queue.mjs';
import { generateReview } from '../../scripts/lib/neo-review-generation.mjs';
import { briefingSections } from '../../scripts/lib/neo-briefing-pdf.mjs';
import { createNeoMock } from '../../scripts/lib/neo-consultation-mock.mjs';
import { handleNeoConsultations } from '../../worker/routes/neo-consultations.js';
import { createAdapters } from '../../scripts/lib/neo-review-adapters.mjs';

test('실제 주문 형식으로 결제 전 대기 → 명반 계산 → 수정·승인 → 발송 확인 → 완료 기록만 남긴다',async t=>{
  const m=createNeoMock();
  const {folder,calls}=await setup(t);
  const owner='test-owner';
  const admin={id:'test-admin'};
  let order=await m.service.create(owner,{
    questions:[{text:'상가를 팔려는데 언제 문서를 검토할까요?',readingMode:'saju'}],
    email:'fiction@example.invalid',consent:true,locale:'ko',
    birth:{gender:'male',calendar:'solar',date:'1994-11-12',time:'16:05',timeUnknown:false,
      birthPlace:{name:'부산',latitude:35.18,longitude:129.08,timezone:'Asia/Seoul'}},
  });
  order=await m.service.quote(owner,order.id,order.version);
  order=await m.service.prepare(owner,order.id,order.quote.id);
  const adapters=createAdapters({NEO_REVIEW_ADMIN_ORIGIN:'https://mock.invalid',NEO_REVIEW_ADMIN_TOKEN:'test',
    fetch:async (url,init)=>{
      assert.equal(new URL(url).origin,'https://mock.invalid');
      return handleNeoConsultations(new Request(url,init),{service:m.service,admin});
    }});
  adapters.send=async msg=>{calls.send.push(msg);return {providerId:'example'};};
  adapters.confirm=async()=>true;
  const queue=reviewQueue({journal:deliveryJournal(folder),adapters,
    generate:async({packet,instructions})=>{
      assert.ok(packet.facts.ziwei.propertyMonths.length>=12);
      assert.ok(packet.facts.majorLuck.length);
      assert.equal(packet.facts.assumedSeoul,false);
      assert.equal(JSON.stringify(packet).includes(order.email),false);
      const email='가상의 AI 답변 '+instructions.join(' ');
      return {draft:{subject:'검수용',email},pdf:Buffer.from('%PDF-'+email),issues:[],changes:[],diff:[]};
    }});
  await queue.scan();
  assert.equal(queue.views().length,0);
  await m.pay(order.id);
  await queue.scan();
  const [initial]=queue.views();
  assert.equal(initial.state,'ready');
  await queue.act({...initial,action:'revise',instructions:'잔금일 예시 추가'});
  assert.equal(calls.send.length,0);
  await queue.act({...queue.views()[0],action:'approve'});
  const done=await m.service.adminGet(admin,order.id);
  assert.equal(done.state,'sent');
  assert.ok(done.manualDelivery.sentAt);
  assert.equal(calls.send.length,1);
  assert.match(calls.send[0].email,/잔금일 예시/);
  assert.doesNotMatch(JSON.stringify(done),/가상의 AI 답변|잔금일 예시|%PDF-/);
  assert.equal((await m.service.get(owner,order.id)).state,'sent');
  assert.equal(m.paymentRows.size,1);
});

// Exercise the real workflow and journal with fictitious data. Never invoke a model,
// browser, mail provider, payment system or service endpoint.
async function setup(t) {
  const folder = await mkdtemp(join(tmpdir(),'neo-review-test-'));
  t.after(() => rm(folder,{recursive:true,force:true}));
  const order = {
    id:'mock-1', version:2, email:'reader@example.invalid', state:'received',
    payment:{status:'paid'}, deliveryMode:'manual_email', locale:'ko', context:'진로 고민',
    questions:[{id:'q1',readingMode:'saju',text:'어떤 일이 맞을까요?'}],
  };
  const packet = {
    facts:{pillars:{year:'乙亥',month:'己丑',day:'甲辰',hour:'乙丑'}},
    sections:briefingSections(order),
  };
  const draft = {
    pillars:packet.facts.pillars, subject:'가상 전략 편지', email:'AI 상담 결과를 검토한 후 전달합니다.',
    pages:packet.sections.map((title,i)=>({
      title, paragraphs:[0,1,2,3].map(n=>i+'장 '+n+'번째 사례 '+ '실제 업무와 책임의 범위를 물어보고 제안받은 조건을 비교하세요. '.repeat(5)),
    })),
  };
  const calls = {compose:[],send:[],confirm:[],complete:[],render:[]};
  const adapters = {
    list:async()=>[structuredClone(order)],
    get:async()=>structuredClone(order),
    async compose(request) {
      calls.compose.push(request);
      const {packet:{candidate},instructions,previous}=request;
      const changes=instructions.map(instruction=>({instruction,applied:true,detail:'메일 반영'}));
      if (candidate) return {changes,issues:[]};
      const next=structuredClone(previous||draft);
      if (instructions.length) next.email+='\n'+instructions.join('\n');
      return {draft:next,changes,issues:[]};
    },
    async send(message) {calls.send.push(message);return {providerId:'mail-id'};},
    async confirm(ref) {calls.confirm.push(ref);return true;},
    async complete(...args) {
      calls.complete.push(args);
      order.manualDelivery={sentAt:'2026-01-01T00:00:00Z'};
      order.state='sent';
      return structuredClone(order);
    },
  };
  const render = async (_,d)=>{calls.render.push(d);return Buffer.from('%PDF-'+d.email);};
  const restart = ()=>reviewQueue({
    adapters,journal:deliveryJournal(folder),calculate:async()=>packet,
    generate:input=>generateReview({...input,render}),
  });
  const queue=restart();
  const view=()=>queue.views()[0];
  const act=(action,instructions)=>queue.act({id:order.id,revision:view().revision,action,instructions});
  return {adapters,order,queue,view,act,calls,restart,folder};
}

test('접수 후 독립 감사와 PDF 생성까지 자동 진행하되 보류·재개·재조회만으로 발송하지 않는다',async t=>{
  const {queue,view,act,calls}=await setup(t);
  await Promise.all([queue.scan(),queue.scan()]);
  const ready=view();
  assert.equal(ready.state,'ready');
  assert.equal(calls.compose.length,2);
  assert.deepEqual(calls.compose[1].packet.candidate,ready.draft);
  assert.equal(calls.render.length,1);
  assert.ok(queue.pdf(ready.id,ready.revision));
  await act('hold');
  await queue.scan();
  assert.equal(view().state,'hold');
  assert.equal(queue.pdf(ready.id,ready.revision),null);
  await assert.rejects(act('approve'),/INVALID_ACTION/);
  await act('resume');
  assert.equal(view().state,'ready');
  await assert.rejects(queue.act({...ready,action:'approve'}),/INVALID_REVISION/);
  assert.equal(calls.send.length+calls.complete.length,0);
});

test('조회 오류가 난 주문 다음의 유료 건도 처리하고 지연된 발송 확인은 재발송 없이 끝낸다',async t=>{
  const {adapters,queue,order,view,calls,act}=await setup(t);
  const get=adapters.get;
  adapters.list=async()=>[{...order,id:'unavailable'},order];
  adapters.get=async id=>{if(id==='unavailable')throw Error('offline');return get(id);};
  await assert.rejects(queue.scan(),/PARTIAL_SCAN/);
  assert.equal(view().state,'ready');
  adapters.list=async()=>[order];
  adapters.confirm=async()=>false;
  await act('approve');
  assert.equal(view().state,'confirm');
  adapters.confirm=async()=>true;
  await queue.scan();
  assert.equal(view().state,'sent');
  assert.equal(calls.send.length,1);
  assert.equal(calls.complete.length,1);
});

test('미결제·차단·취소·정정·기발송·삭제 주문을 목록에서 제외한다',async t=>{
  const {adapters,order,queue,calls}=await setup(t);
  adapters.list=async()=>[
    {payment:{status:'pending'}},{payment:{status:'paid',blocked:true}},
    {cancellationRequestedAt:'today'},{contentDeletedAt:'today'},{questions:[{correction:'정정'}]},
    {manualDelivery:{sentAt:'today'}},{deliveries:[{}]},{mailJobs:[{kind:'answer'}]},
    {deliveryMode:'legacy'},{state:'cancelled'},
  ].map((patch,i)=>({...order,id:'invalid-'+i,...patch}));
  await queue.scan();
  assert.deepEqual(queue.views(),[]);
  assert.equal(calls.compose.length,0);
});

test('연속 수정은 직전 초안과 비교하며 최신 승인본 한 건만 같은 PDF와 발송한다',async t=>{
  const {order,queue,act,view,calls}=await setup(t);
  await queue.scan();
  await assert.rejects(act('revise','   '),/INVALID_INSTRUCTION/);
  await act('revise','첫 수정\n첫 수정\n\n둘째 수정');
  const first=view();
  assert.deepEqual(first.changes.map(c=>c.instruction),['첫 수정','둘째 수정']);
  await act('revise','마지막 수정');
  const last=view();
  assert.equal(last.number,3);
  assert.deepEqual(calls.compose.at(-1).previous,first.draft);
  assert.equal(last.diff[0].before,first.draft.email);
  assert.equal(last.diff[0].after,last.draft.email);
  await assert.rejects(queue.act({...first,action:'approve'}),/INVALID_REVISION/);
  const pdf=queue.pdf(last.id,last.revision);
  const results=await Promise.allSettled([act('approve'),queue.act({...last,action:'approve'})]);
  assert.deepEqual(results.map(r=>r.status),['fulfilled','rejected']);
  assert.equal(calls.send.length,1);
  assert.equal(calls.send[0].email,last.draft.email);
  assert.equal(calls.send[0].to,order.email);
  assert.deepEqual(calls.send[0].pdf,pdf);
  assert.deepEqual(calls.confirm,[{providerId:'mail-id',to:order.email}]);
  assert.deepEqual(calls.complete,[[order.id,order.version]]);
  assert.equal(view().state,'sent');
  assert.equal(view().draft,undefined);
  assert.ok(!queue.pdf(last.id,last.revision));
});

test('수정 실패 시 기존 결과와 지시를 유지하되 이전 결과를 승인할 수 없다',async t=>{
  const {adapters,queue,view,act,calls}=await setup(t);
  await queue.scan();
  const initial=view();
  const compose=adapters.compose;
  adapters.compose=async()=>{throw Error('MOCK_OFFLINE');};
  await act('revise','직업 예시 보강');
  assert.equal(view().state,'failed');
  assert.deepEqual(view().draft,initial.draft);
  assert.deepEqual(view().pending,['직업 예시 보강']);
  await assert.rejects(act('approve'),/INVALID_ACTION/);
  adapters.compose=compose;
  await act('retry');
  assert.equal(view().state,'ready');
  assert.match(view().draft.email,/직업 예시 보강/);
  assert.equal(calls.send.length,0);
});

test('작성자가 반영을 주장해도 독립 감사의 미반영·누락이나 실제 차이 부재가 있으면 승인 차단',async t=>{
  for (const mode of ['unapplied','missing','unchanged']) {
    const {adapters,queue,view,act,calls}=await setup(t);
    await queue.scan();
    const initial=view().draft;
    const compose=adapters.compose;
    adapters.compose=async req=>{
      const answer=await compose(req);
      if (req.packet.candidate && mode==='unapplied') answer.changes[0].applied=false;
      if (req.packet.candidate && mode==='missing') answer.changes=[];
      if (!req.packet.candidate && mode==='unchanged') answer.draft=initial;
      return answer;
    };
    await act('revise','예시 추가');
    assert.equal(view().state,'issues',mode);
    assert.ok(view().issues.length);
    assert.ok(calls.compose.at(-2).issues.length);
    await assert.rejects(act('approve'),/INVALID_ACTION/);
    assert.equal(calls.send.length,0);
  }
});

test('AI 고지 누락은 자동 보완 대상으로 보내고 반복 실패 시 PDF를 발송하지 않는다',async t=>{
  const {adapters,queue,view,calls}=await setup(t);
  const compose=adapters.compose;
  adapters.compose=async req=>{
    const answer=await compose(req);
    answer.draft.email='상담 원문입니다.';
    return answer;
  };
  await queue.scan();
  assert.equal(view().state,'failed');
  assert.equal(calls.compose.length,2);
  assert.ok(calls.compose.at(-1).issues.length);
  assert.equal(calls.render.length+calls.send.length,0);
});

test('승인 직전 주소·질문·결제·취소·버전 변경은 이전 검수본의 발송을 막는다',async t=>{
  for (const patch of [
    {email:'different@example.invalid'},{questions:[{text:'바뀐 질문'}]},
    {payment:{status:'refunded'}},{cancellationRequestedAt:'today'},{version:3},
  ]) {
    const {order,queue,act,view,calls}=await setup(t);
    await queue.scan();
    Object.assign(order,patch);
    await act('approve');
    assert.equal(view().state,'stale');
    assert.equal(calls.send.length+calls.complete.length,0);
  }
});

test('발송 응답 불명은 재시작해도 재전송·완료 기록 없이 확인 대기한다',async t=>{
  const {adapters,queue,view,act,calls,restart}=await setup(t);
  await queue.scan();
  const send=adapters.send;
  adapters.send=async msg=>{await send(msg);throw Error('MOCK_TIMEOUT');};
  await act('approve');
  assert.equal(view().state,'unknown');
  const next=restart();
  await next.scan();
  const job=next.views()[0];
  assert.equal(job.state,'unknown');
  await assert.rejects(next.act({...job,action:'approve'}),/INVALID_ACTION/);
  assert.equal(calls.send.length,1);
  assert.equal(calls.complete.length,0);
});

test('같은 주문의 동시 승인도 공유 기록에 따라 한 번만 전송한다',async t=>{
  const {queue,restart,calls}=await setup(t);
  const other=restart();
  await Promise.all([queue.scan(),other.scan()]);
  await Promise.all([queue,other].map(q=>q.act({...q.views()[0],action:'approve'})));
  assert.equal(calls.send.length,1);
  assert.equal(calls.complete.length,1);
});

test('발송 확인 지연과 완료 기록 실패 뒤에는 재시작해도 기록만 재시도하며 본문은 디스크에 남기지 않는다',async t=>{
  const {order,adapters,queue,act,view,calls,restart,folder}=await setup(t);
  const confirm=adapters.confirm,complete=adapters.complete;
  adapters.confirm=async()=>false;
  await queue.scan();
  const ready=view();
  await act('approve');
  assert.equal(view().state,'confirm');
  assert.equal(calls.complete.length,0);
  adapters.confirm=confirm;
  adapters.complete=async()=>{throw Error('MOCK_UNAVAILABLE');};
  await act('record');
  assert.equal(view().state,'confirm');
  adapters.complete=complete;
  const next=restart();
  await next.scan();
  const job=next.views()[0];
  assert.equal(job.state,'confirm');
  assert.equal(job.draft,undefined);
  await next.act({...job,action:'record'});
  assert.equal(next.views()[0].state,'sent');
  assert.equal(calls.send.length,1);
  assert.deepEqual(calls.complete,[[order.id,order.version]]);
  const names=await readdir(folder);
  const stored=(await Promise.all(names.map(n=>readFile(join(folder,n),'utf8')))).join('');
  for (const value of [order.email,order.id,order.questions[0].text,ready.draft.email,ready.draft.subject,'%PDF-']) {
    assert.equal(stored.includes(value),false);
  }
});
