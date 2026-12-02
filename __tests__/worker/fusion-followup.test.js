import { jest } from '@jest/globals';
import { fusionFollowupRoute, deliverFusionFollowup } from '../../worker/lib/fusion-followup.js';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';

function setup() {
  const db = makeFakePaymentDb(), id = crypto.randomUUID();
  const row = { id, userId:'owner', featureKey:'fusion-fortune-consultation', status:'completed', result:{title:'저장된 상담'}, idempotencyKey:'original-receipt' };
  db.rows.push(row);
  const model = { findOne:f=>({lean:()=>db.findOne(null,f)}),
    findOneAndUpdate:(f,u)=>({lean:()=>db.findOneAndUpdate(null,f,u,{returnDocument:'after'})}),
    updateOne:(f,u)=>db.updateOne(null,f,u) };
  const paid = jest.fn(async (_env,doc)=>!!doc && doc.userId==='owner');
  const generate = jest.fn(async (_env,doc)=>doc.followupPending.question+'에 대한 저장 답변');
  const deps = { model, paid, generate, connect:async()=>{}, run:fn=>fn(), available:()=>true };
  const env = { GGUL_DELIVERY_QUEUE:{send:jest.fn(async()=>{})} };
  const submit = body=>fusionFollowupRoute(env,'owner',id,body,deps);
  const consume = ()=>deliverFusionFollowup(env,id,deps);
  return {id,row,env,deps,submit,consume};
}
test('three questions survive closing the tab and duplicate deliveries',async()=>{
  const {row,submit,consume,deps,env,id} = setup();
  for(let i=1;i<=3;i++) {
    const body={questionId:crypto.randomUUID(),question:'선택 기준 '+i};
    const res=await submit(body); expect(res.status).toBe(202);
    expect(env.GGUL_DELIVERY_QUEUE.send).toHaveBeenLastCalledWith({version:1,fusionFollowupId:id});
    await Promise.all([consume(),consume()]);
    expect((await (await submit(null)).json()).exchanges).toHaveLength(i);
    expect((await submit(body)).status).toBe(200);
  }
  expect((await submit({questionId:crypto.randomUUID(),question:'네 번째 질문'})).status).toBe(409);
  expect(deps.generate).toHaveBeenCalledTimes(3);
  expect(row.result).toEqual({title:'저장된 상담'});
  expect((await fusionFollowupRoute(env,'another-owner',id,null,deps)).status).toBe(404);
});
test('publication or provider failure keeps the original question and allowance',async()=>{
  const {env,row,deps,submit,consume}=setup();
  env.GGUL_DELIVERY_QUEUE.send.mockRejectedValue(Error('offline'));
  const body={questionId:crypto.randomUUID(),question:'이직 시점을 어떻게 고를까요?'};
  await submit(body);
  deps.generate.mockRejectedValueOnce(Error('timeout'));
  await consume();
  expect(row.followupAnswers).toBeUndefined(); expect(row.followupPending.state).toBe('queued');
  row.followupPending.dueAt=new Date(0); await consume();
  expect((await (await submit(null)).json()).exchanges[0].question).toBe(body.question);
});
test('revocation during generation prevents persistence and subsequent reads',async()=>{
  const {row,deps,submit,consume}=setup();
  await submit({questionId:crypto.randomUUID(),question:'관계를 어떻게 읽나요?'});
  deps.generate.mockImplementationOnce(async()=>{deps.paid.mockResolvedValue(false);return '답변';});
  await consume();
  expect(row.followupAnswers).toBeUndefined();
  expect((await submit(null)).status).toBe(404);
});
