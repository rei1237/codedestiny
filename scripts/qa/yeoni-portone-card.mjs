import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { YEONI_BEAUTY_PRODUCT as product } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { fetchPortOnePayment, cancelPortOnePayment } from '../../worker/lib/portone.js';
import { generateBeautyResult, mockBeautyPlanner } from '../../worker/yeoni-beauty/generation.js';

const project = fileURLToPath(new URL('../../', import.meta.url));
const directory = resolve(project, '.tmp/yeoni-v2-card');
const channelFingerprint = '0dcdd493bc323ee6f3033365b8d3150b53bcb65292cae6813403d05f1f509fec';
const name = product.title + ' 카드 검수';
const amount = product.priceKRW;
const originalQaAmount = 20000; // Orders created before this tool stored the approved amount.
const testId = /^ybqa-[a-f0-9]{32}$/;
const localhost = '127.0.0.1';
const adminOrigin = 'http://' + localhost + ':9417';
const webhookPort = 9418;

export function checkedChannel(source) {
  const { storeId, channelKey } = source;
  const hash = createHash('sha256').update(storeId + '\n' + channelKey).digest('hex');
  if (hash !== channelFingerprint) throw new Error('TEST_CHANNEL_NOT_VERIFIED');
  return { storeId, channelKey };
}

export function verifyPayment(raw, order, channel) {
  const selected = raw?.channel;
  const expectedAmount = order?.amount_krw;
  if (!order || !testId.test(order.id) || raw?.id !== order.id || raw.version !== 'V2' || raw.storeId !== channel.storeId
    || selected?.key !== channel.channelKey || selected.type !== 'TEST' || selected.pgProvider !== 'TOSSPAYMENTS'
    || selected.pgMerchantId !== 'iamporttest_3' || raw.method?.type !== 'PaymentMethodCard'
    || !Number.isSafeInteger(expectedAmount) || expectedAmount <= 0 || raw.currency !== 'KRW'
    || raw.amount?.total !== expectedAmount || raw.orderName !== name) throw new Error('PAYMENT_PROOF_MISMATCH');
  if (raw.status === 'PAID' && raw.amount.paid === expectedAmount && raw.amount.cancelled === 0) return 'PAID';
  if (raw.status === 'CANCELLED' && raw.amount.cancelled === expectedAmount) return 'CANCELLED';
  throw new Error('PAYMENT_NOT_FINAL');
}

export function createAudit(db, channel, provider) {
  db.exec(`CREATE TABLE IF NOT EXISTS qa_orders (
    id TEXT PRIMARY KEY, created_at TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'CREATED',
    paid_at TEXT, webhook_at TEXT, completed_at TEXT, cancelled_at TEXT, result TEXT, amount_krw INTEGER NOT NULL
  )`);
  if (!db.prepare('PRAGMA table_info(qa_orders)').all().some(column => column.name === 'amount_krw')) {
    db.exec(`ALTER TABLE qa_orders ADD COLUMN amount_krw INTEGER NOT NULL DEFAULT ${originalQaAmount}`);
  }
  const get = id => db.prepare('SELECT * FROM qa_orders WHERE id = ?').get(id);
  const create = () => {
    const id = 'ybqa-' + randomUUID().replaceAll('-', '');
    db.prepare('INSERT INTO qa_orders (id,created_at,amount_krw) VALUES (?,?,?)').run(id, new Date().toISOString(), amount);
    return get(id);
  };
  async function refresh(id, source) {
    const row = get(id);
    if (!row || !testId.test(id)) throw new Error('UNKNOWN_TEST_ORDER');
    const raw = await provider.read(id);
    const state = verifyPayment(raw, row, channel);
    const now = new Date().toISOString();
    if (state === 'CANCELLED') {
      db.prepare("UPDATE qa_orders SET state='CANCELLED',cancelled_at=COALESCE(cancelled_at,?),result=NULL WHERE id=?").run(now, id);
    } else if (!row.result && row.state !== 'CANCELLED') {
      const { result } = await generateBeautyResult({
        choices: { goal:'moisturizing', texturePreference:'rich', fragrancePreference:'fragrance_free', routineMinutes:10, budgetKRW:null },
        theme: { candidates:['water'], calculationVersion:'qa-synthetic-v1' },
        clock: () => new Date(), planner: mockBeautyPlanner,
      });
      if (!result) throw new Error('MOCK_GENERATION_FAILED');
      db.prepare("UPDATE qa_orders SET state='PAID',paid_at=COALESCE(paid_at,?),completed_at=COALESCE(completed_at,?),result=COALESCE(result,?) WHERE id=? AND state!='CANCELLED'")
        .run(raw.paidAt || now, new Date().toISOString(), JSON.stringify(result), id);
    }
    if (source === 'webhook') db.prepare('UPDATE qa_orders SET webhook_at=COALESCE(webhook_at,?) WHERE id=?').run(now,id);
    return get(id);
  }
  async function cancel(id) {
    const row = await refresh(id, 'operator');
    if (row.state === 'CANCELLED') return row;
    await provider.cancel(id, row.amount_krw);
    const after = await refresh(id, 'operator');
    if (after.state !== 'CANCELLED') throw new Error('CANCELLATION_PENDING');
    return after;
  }
  return { create, get, refresh, cancel };
}

export function publicOrigin(value) {
  const url = new URL(value);
  const receiver = url.hostname === 'yeoni-card-qa.code-destiny.com' || /^[a-z0-9-]+\.trycloudflare\.com$/.test(url.hostname);
  if (url.protocol !== 'https:' || !receiver
    || url.origin + '/' !== url.href || url.port) throw new Error('WEBHOOK_ORIGIN_INVALID');
  return url.origin;
}

function send(res, status, body = '', type = 'text/plain') {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer' });
  res.end(body);
}

const page = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>연이 무출금 카드 검수</title><main><h1>연이 무출금 카드 검수</h1>
<p>토스페이먼츠 공용 테스트 카드 채널입니다. 이 주문의 결과는 이 컴퓨터의 검수 DB에 저장합니다.</p>
<label>테스트할 카드사
<select id="issuer">
<option value="CARD_COMPANY_SHINHAN_CARD">신한카드</option>
<option value="CARD_COMPANY_HYUNDAI_CARD">현대카드</option>
<option value="CARD_COMPANY_SAMSUNG_CARD">삼성카드</option>
<option value="CARD_COMPANY_KOOKMIN_CARD">KB국민카드</option>
</select></label>
<button id="card">테스트 결제창 열기</button><p id="status" role="status"></p></main>
<script src="https://cdn.portone.io/v2/browser-sdk.js"></script><script>
document.querySelector('#card').onclick = async (event) => {
  const button=event.currentTarget, status=document.querySelector('#status'); button.disabled=true;
  try {
    const response=await fetch('/checkout',{method:'POST'});
    if(!response.ok) throw Error();
    const request = await response.json();
    request.card = { cardCompany: document.querySelector('#issuer').value };
    const result = await PortOne.requestPayment(request);
    status.textContent=result?.code ? '결제창에서 완료되지 않았어요.' : '서버에서 승인 내역을 확인해 주세요.';
  } catch { status.textContent='검수 채널과 웹훅 연결을 확인한 뒤 다시 시도해 주세요.'; }
  finally { button.disabled=false; }
};
</script></html>`;

export function webhookHandler(audit, channel, hookPath, challenge) {
  return async (req,res) => {
    if (req.url !== hookPath) return send(res,404);
    if (req.method === 'GET') return send(res,200,challenge);
    if (req.method !== 'POST' || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return send(res,405);
    try {
      let body = Buffer.alloc(0);
      for await (const chunk of req) {
        if (body.length + chunk.length > 8192) return send(res,413);
        body = Buffer.concat([body,chunk]);
      }
      const event = JSON.parse(body.toString());
      if (!['Transaction.Paid','Transaction.Cancelled'].includes(event.type)) return send(res,204);
      const id = event.data?.paymentId;
      if (event.data?.storeId !== channel.storeId || !testId.test(id) || !audit.get(id)) return send(res,404);
      // The callback is a wake-up signal. Only authenticated PortOne REST data can change the audit order.
      await audit.refresh(id,'webhook');
      return send(res,204);
    } catch (error) {
      // Retrying a verified mismatch cannot turn an EasyPay transaction into a card payment.
      if (error.message === 'PAYMENT_PROOF_MISMATCH') return send(res,204);
      return send(res,503);
    }
  };
}

async function run() {
  const command = process.argv[2] || 'serve';
  if (!['serve','status','refresh','cancel'].includes(command)) throw new Error('UNKNOWN_COMMAND');
  await mkdir(directory,{ recursive:true });
  const channel = checkedChannel(JSON.parse(await readFile(resolve(directory,'public-channel.json'),'utf8')));
  const api = { PORTONE_API_SECRET:process.env.YEONI_QA_PORTONE_API_SECRET, PORTONE_API_BASE_URL:'https://api.portone.io',
    PORTONE_STORE_ID:channel.storeId, PORTONE_CHANNEL_KEY:channel.channelKey };
  if (command !== 'status' && !api.PORTONE_API_SECRET) throw new Error('YEONI_QA_PORTONE_API_SECRET_REQUIRED');
  const db = new DatabaseSync(resolve(directory,'orders.sqlite'));
  const audit = createAudit(db, channel, {
    read: async id => (await fetchPortOnePayment(api,id)).rawV2,
    cancel: (id, paidAmount) => cancelPortOnePayment(api,{ merchantUid:id, reason:'연이 무출금 카드 검수 전액 취소', amount:paidAmount,
      currentCancellableAmount:paidAmount, idempotencyKey:id + '-cancel' }),
  });
  if (command !== 'serve') {
    if (command !== 'status') {
      const id=process.argv[3];
      if (!testId.test(id)) throw new Error('TEST_ORDER_ID_REQUIRED');
      if (command === 'cancel') await audit.cancel(id);
      else await audit.refresh(id,'operator');
    }
    console.table(db.prepare('SELECT id,state,paid_at,webhook_at,completed_at,cancelled_at FROM qa_orders ORDER BY created_at DESC LIMIT 10').all());
    db.close();
    return;
  }
  const token = randomBytes(24).toString('hex');
  const challenge = randomBytes(24).toString('hex');
  const path = '/yeoni-card/' + token;
  const hook = createServer(webhookHandler(audit, channel, path, challenge));
  let order;
  const admin = createServer(async (req,res) => {
    if (req.headers.host !== new URL(adminOrigin).host || req.headers['x-forwarded-for'] || req.headers['forwarded']) return send(res,403);
    if (req.method === 'GET' && req.url === '/') return send(res,200,page,'text/html');
    if (req.url !== '/checkout' || req.method !== 'POST' || req.headers.origin !== adminOrigin) return send(res,403);
    try {
      const origin = publicOrigin((await readFile(resolve(directory,'webhook-origin.txt'),'utf8')).trim());
      const noticeUrl = origin + path;
      const probe = await fetch(noticeUrl,{redirect:'error',signal:AbortSignal.timeout(6000)});
      if (!probe.ok || (await probe.text()) !== challenge) throw new Error('WEBHOOK_NOT_CONNECTED');
      order ??= audit.create();
      if (audit.get(order.id)?.state !== 'CREATED') return send(res,409);
      return send(res,200,JSON.stringify({ ...channel, paymentId:order.id, orderName:name, totalAmount:amount,
        currency:'CURRENCY_KRW', payMethod:'CARD', noticeUrls:[noticeUrl], customer:{ customerId:order.id, fullName:'검수용 연이' } }), 'application/json');
    } catch { return send(res,503); }
  });
  try {
    await bind(hook,webhookPort);
    await bind(admin,9417);
  } catch (error) { hook.close(); admin.close(); db.close(); throw error; }
  console.log('Local checkout ' + adminOrigin + '/ · webhook receiver 127.0.0.1:' + webhookPort);
}

function bind(server,port) {
  return new Promise((done,fail)=>{ server.once('error',fail); server.listen(port,localhost,done); });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run().catch(error => { console.error(/^[A-Z_]+$/.test(error.message) ? error.message : 'QA_COMMAND_FAILED'); process.exitCode=1; });
}
