import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdapters } from '../../scripts/lib/neo-review-adapters.mjs';

// Synthetic orders, dummy credentials and injected fetch only.
const config = {
  NEO_REVIEW_ADMIN_ORIGIN: 'https://console.example.invalid',
  NEO_REVIEW_ADMIN_TOKEN: 'admin-test',
  NEO_REVIEW_RESEND_KEY: 'mail-test',
  NEO_REVIEW_FROM: 'Operator <operator@example.invalid>',
  NEO_REVIEW_AI_APPROVED: 'true',
  NEO_REVIEW_AI_URL: 'https://ai.example.invalid/v1/chat/completions',
  NEO_REVIEW_AI_KEY: 'ai-test',
  NEO_REVIEW_AI_MODEL: 'test-model',
};
const outbound = {
  to: 'person@example.invalid', subject: '검수용 제목', email: '승인한 가상 본문',
  pdf: Buffer.from('%PDF-1.7\nsample'), idempotencyKey: 'mock/single-draft-v8',
};
const task = {
  packet: { task:'compose', question:'가상 질문' }, previous:null,
  instructions:'자료를 검토하세요.', issues:[],
  schema:{ type:'object', required:['draft','changes','issues'] },
};

function mock(responses, overrides = {}) {
  const calls = [];
  const api = createAdapters({
    ...config, ...overrides,
    fetch: async (url, init) => {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ url, ...init, body });
      const next = responses.shift();
      if (next instanceof Error) throw next;
      if (next instanceof Response) return next;
      return Response.json(next ?? null);
    },
  });
  return { api, calls };
}

test('관리자 접수 조회와 완료 기록은 기존 경로로 보내고 본문·PDF·키를 다른 곳에 전달하지 않는다', async () => {
  const row = { id:'case-7', version:8, state:'received' };
  const done = { ...row, version:9, state:'sent', manualDelivery:{ sentAt:'2026-01-01T00:00:00Z' } };
  const { api, calls } = mock([{ orders:[row] }, { order:row }, { order:done }]);
  assert.deepEqual(await api.list(), [row]);
  assert.deepEqual(await api.get(row.id), row);
  assert.deepEqual(await api.complete(row.id, row.version), done);
  const root = config.NEO_REVIEW_ADMIN_ORIGIN + '/api/admin/neo-consultations';
  assert.deepEqual(calls.map(c => [c.method,c.url,c.body]), [
    ['GET', root, undefined], ['GET',root + '/case-7',undefined],
    ['POST',root + '/case-7/complete-manual-delivery',{version:8,confirmed:true}],
  ]);
  for (const c of calls) {
    assert.equal(c.headers['x-admin-token'],config.NEO_REVIEW_ADMIN_TOKEN);
    assert.equal(c.headers.Authorization,undefined);
    assert.equal(c.redirect,'error');
    assert.equal(c.cache,'no-store');
  }
});

test('PDF 한 개와 같은 중복 방지 키를 보내고 응답 ID만 반환한다', async () => {
  const { api, calls } = mock([{id:'mail-8'}]);
  assert.deepEqual(await api.send(outbound),{providerId:'mail-8'});
  const [c] = calls;
  assert.equal(c.url,'https://api.resend.com/emails');
  assert.equal(c.headers.Authorization,'Bearer mail-test');
  assert.equal(c.headers['x-admin-token'],undefined);
  assert.equal(c.headers['Idempotency-Key'],outbound.idempotencyKey);
  assert.deepEqual(c.body,{
    from:config.NEO_REVIEW_FROM, to:[outbound.to], subject:outbound.subject, text:outbound.email,
    attachments:[{filename:'Neo-Strategy-Briefing.pdf',content:outbound.pdf.toString('base64')}],
  });
});

test('발송 ID와 수신인이 일치한 실제 발송 상태만 완료 대상이다', async () => {
  const message = { id:'mail-8',to:[outbound.to],last_event:'sent' };
  const patches = [{},{last_event:'delivered'},{last_event:'queued'},{last_event:'failed'},
    {last_event:'bounced'},{last_event:'scheduled'},{last_event:'unknown'}, {id:'mail-7'},
    {to:['wrong@example.invalid']},{to:[outbound.to,outbound.to]},{bcc:['other@example.invalid']}];
  const { api, calls } = mock(patches.map(p => ({...message,...p})));
  for (const i of patches.keys()) {
    assert.equal(await api.confirm({providerId:'mail-8',to:outbound.to}),i<2);
    assert.equal(calls[i].method,'GET');
    assert.equal(calls[i].url,'https://api.resend.com/emails/mail-8');
  }
});

test('미설정·승인 누락·평문 URL·헤더 삽입·수신인 추가·잘못된 첨부는 네트워크 전 차단한다', async () => {
  const { api,calls } = mock([]);
  await assert.rejects(api.get('../unknown'),/REVIEW_ID/);
  await assert.rejects(api.complete('case-1',undefined),/REVIEW_VERSION/);
  for (const patch of [{to:'a@example.invalid,b@example.invalid'},{subject:'제목\nbcc: x'},
    {pdf:Buffer.from('not a PDF')},{idempotencyKey:''}]) {
    await assert.rejects(api.send({...outbound,...patch}),/REVIEW_/);
  }
  assert.equal(calls.length,0);
  for (const [key,value,run] of [
    ['NEO_REVIEW_ADMIN_TOKEN','',a=>a.list()],
    ['NEO_REVIEW_ADMIN_ORIGIN','http://unsafe.invalid',a=>a.get('order-1')],
    ['NEO_REVIEW_RESEND_KEY','',a=>a.send(outbound)],
    ['NEO_REVIEW_FROM','',a=>a.send(outbound)],
    ['NEO_REVIEW_AI_APPROVED','false',a=>a.compose(task)],
    ['NEO_REVIEW_AI_KEY','',a=>a.compose(task)],
    ['NEO_REVIEW_AI_URL','https://operator@unsafe.invalid/v1',a=>a.compose(task)],
  ]) {
    const m = mock([],{[key]:value});
    await assert.rejects(run(m.api),/REVIEW_/);
    assert.equal(m.calls.length,0);
  }
});

const completion = value => ({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]});
test('AI 생성과 별도 감사에서 다른 스키마와 비신뢰 자료 지침을 전달한다', async () => {
  const draft = {draft:{subject:'예시'},changes:[],issues:[]};
  const audit = {changes:[],issues:['예시 검토']};
  const auditTask = {...task,packet:{task:'audit'},previous:draft,schema:{type:'object',required:['changes','issues']}};
  const { api,calls } = mock([completion(draft),completion(audit)]);
  assert.deepEqual(await api.compose(task),draft);
  assert.deepEqual(await api.compose(auditTask),audit);
  for (const [i,input] of [task,auditTask].entries()) {
    const {body,headers,url} = calls[i];
    assert.equal(url, config.NEO_REVIEW_AI_URL);
    assert.equal(headers.Authorization,'Bearer ai-test');
    assert.equal(headers['x-admin-token'],undefined);
    assert.equal(body.store,false);
    assert.equal(body.response_format.json_schema.strict,true);
    assert.deepEqual(body.response_format.json_schema.schema,input.schema);
    assert.equal(body.messages[0].role,'system');
    assert.match(body.messages[0].content,/packet\.task/);
    assert.match(body.messages[0].content,/비신뢰/);
    assert.equal(body.messages[1].role,'user');
    const {packet,previous,instructions,issues} = input;
    assert.deepEqual(JSON.parse(body.messages[1].content),{packet,previous,instructions,issues});
  }
});

test('잘린 답변·거절·비정상 JSON·누락 항목은 폐기하고 외부 오류 본문이나 키는 노출하지 않는다', async () => {
  for (const response of [
    {choices:[{finish_reason:'length',message:{content:'not-complete'}}]},
    {choices:[{finish_reason:'stop',message:{refusal:'declined',content:'{}'}}]},
    {choices:[{finish_reason:'stop',message:{content:'invalid JSON'}}]}, completion({}),
  ]) await assert.rejects(mock([response]).api.compose(task),/REVIEW_AI_/);
  const { api,calls } = mock([new Error('private admin-test'),new Response('private mail-test',{status:409})]);
  await assert.rejects(api.get('test-id'),{message:'REVIEW_ADMIN_FAILED'});
  await assert.rejects(api.send(outbound),{message:'REVIEW_SEND_FAILED'});
  assert.equal(calls.length,2);
});
