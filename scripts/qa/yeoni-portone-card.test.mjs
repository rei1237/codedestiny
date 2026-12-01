import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { checkedChannel, createAudit, publicOrigin, webhookHandler } from './yeoni-portone-card.mjs';
import { YEONI_BEAUTY_PRODUCT as product } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';

const channel = {storeId:'mock-store',channelKey:'mock-channel'};
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  let reads=0, cancels=0;
  const raw = {
    status:'PAID', version:'V2', storeId:channel.storeId, currency:'KRW',
    orderName:product.title+' 카드 검수', amount:{total:product.priceKRW,paid:product.priceKRW,cancelled:0},
    channel:{key:channel.channelKey,type:'TEST',pgProvider:'TOSSPAYMENTS',pgMerchantId:'iamporttest_3'},
    method:{type:'PaymentMethodCard'},
  };
  const audit=createAudit(db,channel,{
    read: async () => { reads++; return structuredClone(raw); },
    cancel: async (_id, paidAmount) => { cancels++; raw.status='CANCELLED'; raw.amount.cancelled=paidAmount; },
  });
  const order=audit.create();
  raw.id=order.id;
  return { audit, order, raw, counts:()=>({reads,cancels}) };
}

test('keeps the original amount for test orders saved before the price adjustment', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const id = 'ybqa-' + 'a'.repeat(32);
  db.exec(`CREATE TABLE qa_orders (id TEXT PRIMARY KEY, created_at TEXT, state TEXT,
    paid_at TEXT, webhook_at TEXT, completed_at TEXT, cancelled_at TEXT, result TEXT)`);
  db.prepare('INSERT INTO qa_orders (id,created_at,state) VALUES (?,?,?)').run(id, '2026-11-30', 'PAID');
  const raw = {
    id, status: 'PAID', version: 'V2', storeId: channel.storeId, currency: 'KRW',
    orderName: product.title + ' 카드 검수', amount: { total: 20000, paid: 20000, cancelled: 0 },
    channel: { key: channel.channelKey, type: 'TEST', pgProvider: 'TOSSPAYMENTS', pgMerchantId: 'iamporttest_3' },
    method: { type: 'PaymentMethodCard' },
  };
  const audit = createAudit(db, channel, {
    read: async () => structuredClone(raw),
    cancel: async (_id, paidAmount) => { raw.status = 'CANCELLED'; raw.amount.cancelled = paidAmount; },
  });
  assert.equal(audit.create().amount_krw, 10000);
  assert.equal((await audit.cancel(id)).state, 'CANCELLED');
  assert.equal(raw.amount.cancelled, 20000);
});

test('only the console-verified channel and an isolated HTTPS receiver can start a checkout',()=>{
  assert.throws(()=>checkedChannel(channel),/TEST_CHANNEL_NOT_VERIFIED/);
  assert.equal(publicOrigin('https://example-qa.trycloudflare.com'),'https://example-qa.trycloudflare.com');
  assert.equal(publicOrigin('https://yeoni-card-qa.code-destiny.com'), 'https://yeoni-card-qa.code-destiny.com');
  for (const url of ['http://example-qa.trycloudflare.com','https://code-destiny.com','https://example-qa.trycloudflare.com@evil.example','https://example-qa.trycloudflare.com:99','https://example-qa.trycloudflare.com/x']) {
    assert.throws(()=>publicOrigin(url));
  }
  assert.equal(product.saleTerms,null);
});

test('foreign or ambiguous transactions never reach cancellation',async t=>{
  const f=fixture(t);
  const patches=[
    {version:'V1'},{id:'foreign'},{storeId:'other'},{currency:'USD'},{orderName:'other'},
    {channel:{...f.raw.channel,type:'LIVE'}},{channel:{...f.raw.channel,pgProvider:'INICIS_V2'}},
    {channel:{...f.raw.channel,key:'other'}},{channel:{...f.raw.channel,pgMerchantId:'other'}},
    {method:{type:'PaymentMethodEasyPay'}},{amount:{...f.raw.amount,total:1}},
    {amount:{...f.raw.amount,cancelled:1}},{status:'PARTIAL_CANCELLED'},
  ];
  for (const patch of patches) {
    const before={...f.raw};
    Object.assign(f.raw,patch);
    await assert.rejects(f.audit.cancel(f.order.id));
    Object.assign(f.raw,before);
  }
  await assert.rejects(f.audit.cancel('cd-live-order'),/UNKNOWN_TEST_ORDER/);
  assert.deepEqual(f.counts(),{ reads:patches.length,cancels:0 });
  assert.equal(f.audit.get(f.order.id).state,'CREATED');
});

test('a webhook only wakes a verified test order; result survives rereads and full cancellation is idempotent',async t=>{
  const f=fixture(t);
  const server=createServer(webhookHandler(f.audit,channel,'/only-receiver','challenge'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port;
  const callback=(id,type='Transaction.Paid')=>fetch(origin+'/only-receiver',{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({type,data:{storeId:channel.storeId,paymentId:id}}),
  });
  assert.equal((await fetch(origin+'/checkout',{method:'POST'})).status,404);
  assert.equal((await fetch(origin+'/')).status,404);
  assert.equal((await fetch(origin+'/only-receiver')).status,200);
  assert.equal((await callback('foreign')).status,404);
  assert.deepEqual(f.counts(),{reads:0,cancels:0});
  f.raw.method.type='PaymentMethodEasyPay';
  assert.equal((await callback(f.order.id)).status,204);
  assert.equal(f.audit.get(f.order.id).result,null);
  assert.equal(f.audit.get(f.order.id).state,'CREATED');
  f.raw.method.type='PaymentMethodCard';
  // An untrusted notification cannot cancel the order.
  assert.equal((await callback(f.order.id,'Transaction.Cancelled')).status,204);
  const paid=f.audit.get(f.order.id);
  assert.equal(paid.state,'PAID');
  assert.ok(paid.result && paid.webhook_at && paid.completed_at);
  assert.equal((await f.audit.refresh(f.order.id)).result,paid.result);
  assert.equal((await f.audit.cancel(f.order.id)).state,'CANCELLED');
  assert.equal((await f.audit.cancel(f.order.id)).result,null);
  assert.equal(f.counts().cancels,1);
});
