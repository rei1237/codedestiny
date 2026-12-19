/** @jest-environment node */
// 2026-11-28 S5: 자동 환불이 닿지 않는 유료 전달 실패(보류된 서사·토스·수동 검토 상담)를 운영자에게 알린다.
// 보류 → 표식 → 전달 성공 뒤에만 표식 해제, 미전달이면 다음 주기 재발송, 알림에 개인정보 없음.
import { jest } from '@jest/globals';

const DAY = 86400000, NOW = Date.parse('2026-11-28T00:00:00Z'), UID = '64b7f2a1c3d4e5f601234567';
let settleRefund, runReviews, watchedModels, ledger;
const alertReviews = (env, options) => runReviews(env, { ledger, ...options });
beforeEach(() => { ledger = memoryLedger(); });
const get = (doc, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), doc);
function matches(doc, filter) {
  return Object.entries(filter).every(([key, cond]) => {
    if (key === '$expr') {
      const [field, expressions] = cond.$ne;
      const rhs = Array.isArray(expressions) ? expressions.map(e => get(doc, e.$ifNull[0].slice(1)) ?? null)
        : get(doc, expressions.slice(1));
      return JSON.stringify(get(doc, field.slice(1))) !== JSON.stringify(rhs);
    }
    if (key === '$or') return cond.some(c => matches(doc, c));
    if (key === '$and') return cond.every(c => matches(doc, c));
    const value = get(doc, key);
    if (cond && typeof cond === 'object' && !(cond instanceof Date) && Object.keys(cond).some(k => k.startsWith('$'))) {
      return Object.entries(cond).every(([op, arg]) => {
        if (op === '$eq') return arg === null ? value == null : value === arg;
        if (op === '$lt') return value < arg;
        if (op === '$gt') return value > arg;
        if (op === '$in') return arg.some(a => (a === null ? value == null : String(a) === String(value)));
        if (op === '$exists') return arg ? value !== undefined : value === undefined;
        if (op === '$ne') return String(value) !== String(arg);
        if (op === '$lte') return value != null && (value instanceof Date) === (arg instanceof Date) && new Date(value).getTime() <= new Date(arg).getTime();
        throw Error(`op ${op}`);
      });
    }
    return cond === null ? value == null : String(value) === String(cond);
  });
}
function apply(doc, update) {
  if (Array.isArray(update)) {
    const [parent, fields] = update[0].$set.llmMeta.$mergeObjects;
    doc.llmMeta = { ...get(doc, parent.slice(1)), operatorAlertedAt: fields.operatorAlertedAt,
      operatorReviewVersion: fields.operatorReviewVersion.$literal };
    return;
  }
  for (const [path, value] of Object.entries(update.$set || {})) {
    const keys = path.split('.'), end = keys.pop();
    let cur = doc;
    for (const k of keys) {
      if (cur[k] === null) throw Error("Cannot create field under null");
      cur = cur[k] ??= {};
    }
    cur[end] = value;
  }
}
const q = value => ({ lean: async () => structuredClone(value), select() { return this; }, sort() { value.sort((a, b) => String(a._id).localeCompare(String(b._id))); return this; }, limit(count) { value = value.slice(0, count); return this; } });
const store = docs => ({
  docs,
  exists: async filter => docs.some(d => matches(d, filter)),
  find: filter => q(docs.filter(d => matches(d, filter))),
  updateOne: async (filter, update) => { const d = docs.find(x => matches(x, filter)); if (d) apply(d, update); return { matchedCount: d ? 1 : 0, modifiedCount: d ? 1 : 0 }; },
});
function memoryLedger() {
  const rows = new Map();
  return {
    rows,
    findOne: async ({ _id }) => structuredClone(rows.get(_id)),
    async updateOne(filter, update, options = {}) {
      let row = rows.get(filter._id);
      const matched = row && matches(row, filter);
      if (!matched && !options.upsert) return { matchedCount: 0 };
      if (!matched && row) throw Object.assign(Error('duplicate _id'), { code: 11000 });
      if (!row) { row = { _id: filter._id, ...structuredClone(update.$setOnInsert) }; rows.set(filter._id, row); }
      apply(row, update);
      for (const [k, inc] of Object.entries(update.$inc || {})) row[k] = (row[k] || 0) + inc;
      return { matchedCount: matched ? 1 : 0, upsertedCount: matched ? 0 : 1 };
    },
  };
}
const narrative = (over = {}) => ({
  _id: 'exec-held-0001-abcdef', userId: UID, featureKey: 'geomancy', reportType: 'geomancyOracle', executionKey: 'paid-narrative:abcdef12',
  idempotencyKey: 'req-1', status: 'pending', refundStatus: 'none', reasonCode: 'PAID_NARRATIVE_EXHAUSTED', lock: { token: '', until: null },
  createdAt: new Date(NOW - 8 * DAY),
  metadata: { paidNarrative: { tasks: [{ id: 'a' }, { id: 'b' }], parts: { a: 'saved A' }, attempts: { a: 1, b: 2 } } },
  ...over,
});
const consult = (over = {}) => ({ id: 'consult-0001-xyz', userId: UID, status: 'generation_failed', createdAt: new Date(NOW - 3 * DAY),
  birth: '1990-01-01', email: 'someone@example.com', llmMeta: { refundEligibleAt: new Date(NOW - DAY).toISOString() }, ...over });

beforeAll(async () => {
  const db = await import('../../worker/lib/db.js');
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({ ...db, connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn() }));
  ({ settlePaidNarrativeRefund: settleRefund } = await import('../../worker/routes/paid-narrative-retry.js'));
  ({ alertPaidDeliveryReviews: runReviews, CONSULTATION_MODELS: watchedModels } = await import('../../worker/lib/paid-delivery-review-alert.js'));
});

test('입력 승격이 보류된 결제 의도도 원본을 보존한 채 운영자에게 한 번 알린다', async () => {
  const doc = { _id: 'intent-held-123456', userId: UID, featureKey: 'tarot-mindscan', status: 'awaiting_payment',
    metadata: { paidIntent: { reviewRequired: true, code: 'PROMOTION_UNCONFIRMED', body: { question: 'private-question' } } } };
  const model = store([doc]), notify = jest.fn(async () => ({ delivered: true }));
  await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} });
  expect(notify).toHaveBeenCalledTimes(1); expect(notify.mock.calls[0][0].text).not.toContain('private-question');
  expect(doc.metadata.paidIntent.body.question).toBe('private-question'); expect(doc.status).toBe('awaiting_payment');
  await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} });
  expect(notify).toHaveBeenCalledTimes(1);
});

test('증빙 없는 보류는 표식을 세우고, 전달 성공 뒤에만 표식을 내린다', async () => {
  const model = store([narrative()]);
  expect(await settleRefund({}, model.docs[0], 'r', { now: NOW, model, settle: jest.fn(), evidence: async () => ({ ok: false }) })).toBe('admin_review');
  expect(model.docs[0].metadata.paidNarrativeRetry.alertPending).toBe(true);
  const notify = jest.fn(async () => ({ delivered: true }));
  expect(await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} })).toEqual({ alerted: 1 });
  const { subject, text } = notify.mock.calls[0][0];
  expect(subject).toContain('1건');
  expect(text).toContain('exec-held-00');
  expect(text).toContain('PAID_NARRATIVE_REFUND_EVIDENCE_MISSING');
  expect(text).not.toContain(UID);
  expect(model.docs[0].metadata.paidNarrativeRetry.alertPending).toBe(false);
  // 한 번 알린 건은 다시 보내지 않는다.
  expect(await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} })).toEqual({ alerted: 0 });
  expect(notify).toHaveBeenCalledTimes(1);
});

test('PG 환불 실패(refund_failed)도 표식을 세운다', async () => {
  const model = store([narrative({ sourceTransactionId: '64b7f2a1c3d4e5f601234599' })]);
  const settle = async (_env, id) => { model.docs.find(d => d._id === id).status = 'failed'; return { status: 'failed' }; };
  expect(await settleRefund({}, model.docs[0], 'r', { now: NOW, model, settle, evidence: async () => ({ ok: true, kind: 'card' }) })).toBe('refund_failed');
  expect(model.docs[0].metadata.paidNarrativeRetry.alertPending).toBe(true);
  const notify = jest.fn(async () => ({ delivered: true }));
  await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} });
  expect(notify.mock.calls[0][0].text).toContain('REFUND_FAILED');
});

test('미전달(채널 미설정·실패)이면 표식을 그대로 두고 다음 주기에 다시 보낸다', async () => {
  const model = store([narrative({ metadata: { ...narrative().metadata, tossPaidNarrative: true,
    paidNarrativeRetry: { heldAt: new Date(NOW), holdCode: 'PAID_NARRATIVE_REFUND_EVIDENCE_MISSING', alertPending: true } } })]);
  const consultations = store([consult({ accessSource: 'toss' })]);
  const failing = jest.fn(async () => ({ delivered: false, reason: 'unconfigured' }));
  expect(await alertReviews({}, { notify: failing, now: NOW, executionModel: model, consultationModels: { 'new-year-ai': consultations } }))
    .toEqual({ alerted: 0, reason: 'unconfigured' });
  expect(model.docs[0].metadata.paidNarrativeRetry.alertPending).toBe(true);
  expect(consultations.docs[0].llmMeta.operatorAlertedAt).toBeUndefined();
  const notify = jest.fn(async () => ({ delivered: true }));
  expect(await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: { 'new-year-ai': consultations } })).toEqual({ alerted: 1 });
  await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: { 'new-year-ai': consultations } });
  const { text } = notify.mock.calls[0][0];
  expect(text).toContain('[토스]');
  expect(text).toContain('토스 콘솔 환불 요청 승인');
  expect(notify.mock.calls[1][0].text).toContain('TOSS_ORDER_REVIEW_REQUIRED');
  for (const secret of [UID, '1990-01-01', 'someone@example.com', 'saved A']) expect(text).not.toContain(secret);
  expect(consultations.docs[0].llmMeta.operatorAlertedAt).toEqual(new Date(NOW));
  expect(model.docs[0].metadata.paidNarrativeRetry.alertPending).toBe(false);
});

test('상담: *_REVIEW 수동 검토는 알리고, 웹 결제의 정상 환불 대기·진행 중 문서는 알리지 않는다', async () => {
  const consultations = store([
    consult({ id: 'review-0001', llmMeta: { deliveryRefund: { status: 'manual_review', code: 'PAYMENT_AMOUNT_REVIEW' } } }),
    consult({ id: 'pending-0001' }),
    consult({ id: 'running-0001', status: 'generating', accessSource: 'toss' }),
  ]);
  const notify = jest.fn(async () => ({ delivered: true }));
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'life-book-ai': consultations } })).toEqual({ alerted: 1 });
  expect(notify.mock.calls[0][0].text).toContain('PAYMENT_AMOUNT_REVIEW');
  expect(notify.mock.calls[0][0].text).not.toContain('pending-0001');
});

test('대상이 없으면 보내지 않는다', async () => {
  const notify = jest.fn();
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([narrative()]), consultationModels: {} })).toEqual({ alerted: 0 });
  expect(notify).not.toHaveBeenCalled();
});

test('7일이 지난 구형 partial은 재시도 표지가 없어도 탐지하고 원본·결제 상태는 바꾸지 않는다', async () => {
  const doc = consult({ id: 'legacy-partial', status: 'partial', createdAt: new Date(NOW - 24 * DAY),
    updatedAt: new Date(NOW - 17 * DAY), accessType: 'paid',
    llmMeta: { savedSections: [{ text: 'private saved chapter', ok: true }], resumeBody: { question: 'private question' } } });
  const original = structuredClone(doc), model = store([doc]);
  const notify = jest.fn(async () => ({ delivered: true }));
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'new-year-ai': model } })).toEqual({ alerted: 1 });
  expect(notify.mock.calls[0][0].text).toContain('DELIVERY_WINDOW_EXPIRED_UNSETTLED');
  expect(notify.mock.calls[0][0].text).toContain('자동 재생성·환불 없음');
  for (const secret of [UID, 'private saved chapter', 'private question']) expect(notify.mock.calls[0][0].text).not.toContain(secret);
  const { operatorAlertedAt, operatorReviewVersion, ...meta } = model.docs[0].llmMeta;
  expect(operatorAlertedAt).toEqual(new Date(NOW));
  expect({ ...model.docs[0], llmMeta: meta }).toEqual(original);
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'new-year-ai': model } })).toEqual({ alerted: 0 });
});

test('오래돼도 완료·환불 대기·관리자·유효한 생성 잠금은 구형 누락으로 오인하지 않는다', async () => {
  const old = { createdAt: new Date(NOW - 24 * DAY), llmMeta: {} };
  const model = store([
    consult({ ...old, id: 'done', status: 'completed' }),
    consult({ ...old, id: 'refund', status: 'partial', llmMeta: { refundEligibleAt: new Date(NOW - DAY) } }),
    consult({ ...old, id: 'refunded', status: 'partial', llmMeta: { deliveryRefund: { status: 'refunded' } } }),
    consult({ ...old, id: 'admin', status: 'partial', accessType: 'admin' }),
    consult({ ...old, id: 'leased', status: 'generating', llmMeta: { lockedAt: new Date(NOW - 60000) } }),
    consult({ ...old, id: 'recent', status: 'partial', createdAt: new Date(NOW - 6 * DAY) }),
  ]);
  const notify = jest.fn();
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'new-year-ai': model } })).toEqual({ alerted: 0 });
  expect(notify).not.toHaveBeenCalled();
});

// 2026-12-06 재발 방지: 운영에서 7일 넘게 멈춘 휴먼 디자인 2건은 어떤 알림 조건에도 들지 않았다.
const HD_ID = `human-design-report:${UID}:inputhash:ko`;
const hdReport = (over = {}) => consult({ _id: '6750aa11bb22cc33dd44ee55', id: HD_ID, status: 'partial', createdAt: new Date(NOW - 20 * DAY),
  updatedAt: new Date(NOW - 19 * DAY), accessType: 'paid', accessSource: 'payment', billingRequestId: 'req-hd-1',
  sections: [{ key: 'type', body: 'private hd chapter' }], llmMeta: null, ...over });

test('7일이 지난 휴먼 디자인 리포트도 기본 감시 대상이고, 한 번 알린 뒤 주문·본문은 그대로 둔다', async () => {
  const { HumanDesignReport } = await import('../../worker/lib/models.js');
  expect(watchedModels['human-design-report']).toBe(HumanDesignReport);
  const doc = hdReport(), original = structuredClone(doc), model = store([doc]);
  const notify = jest.fn(async () => ({ delivered: true }));
  const run = () => alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'human-design-report': model } });
  expect(await run()).toEqual({ alerted: 1 });
  const { text } = notify.mock.calls[0][0];
  expect(text).toContain('human-design-report 6750aa11bb22 DELIVERY_WINDOW_EXPIRED_UNSETTLED');
  expect(text).toContain('자동 재생성·환불 없음');
  for (const secret of [UID, 'inputhash', 'private hd chapter', 'req-hd-1']) expect(text).not.toContain(secret);
  // 쓰는 것은 알림 표식뿐이다: 상태·결제 필드·본문은 그대로다.
  expect({ ...doc, llmMeta: null }).toEqual(original);
  expect(Object.keys(doc.llmMeta).sort()).toEqual(['operatorAlertedAt', 'operatorReviewVersion']);
  expect(await run()).toEqual({ alerted: 0 });
  expect(notify).toHaveBeenCalledTimes(1);
});

test('휴먼 디자인: 완료·관리자·7일 이내 문서는 알리지 않는다', async () => {
  const model = store([hdReport({ _id: 'a1', status: 'completed' }), hdReport({ _id: 'a2', accessType: 'admin' }),
    hdReport({ _id: 'a3', status: 'generating', createdAt: new Date(NOW - 6 * DAY) })]);
  const notify = jest.fn();
  expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'human-design-report': model } })).toEqual({ alerted: 0 });
  expect(notify).not.toHaveBeenCalled();
});

// 2026-12-20 FLOW_V2 STEP 6-5: 연애 비책·네오 상담실은 정체 정산이 실패하면 7일이 지나도 아무 알림에 들지 않았다.
// 두 상품의 id 는 userId 끝 8자를 품으므로(lsai_·neoop_) 알림에는 문서 _id 만 쓴다.
const sessionDoc = (id, over = {}) => consult({ _id: '6760bb22cc33dd44ee55ff66', id, status: 'generating', createdAt: new Date(NOW - 9 * DAY),
  updatedAt: new Date(NOW - 8 * DAY), accessType: 'paid', paymentId: 'pay-private-1',
  llmMeta: { delivery: { resumeBody: { question: 'private love question' } } }, ...over });

for (const [service, prefix] of [['love-secret-ai', 'lsai'], ['neo-operation-room', 'neoop']]) {
  test(`${service}: 7일이 지난 미정산 생성 문서는 기본 감시 대상이고 한 번만 알린다`, async () => {
    const models = await import('../../worker/lib/models.js');
    expect(watchedModels[service]).toBe(service === 'love-secret-ai' ? models.LoveSecretAiConsultation : models.NeoOperationRoomConsultation);
    const doc = sessionDoc(`${prefix}_${UID.slice(-8)}_mabc123_tok`), original = structuredClone(doc), model = store([doc]);
    const notify = jest.fn(async () => ({ delivered: true }));
    const run = () => alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { [service]: model } });
    expect(await run()).toEqual({ alerted: 1 });
    const { text } = notify.mock.calls[0][0];
    expect(text).toContain(`${service} 6760bb22cc33 DELIVERY_WINDOW_EXPIRED_UNSETTLED`);
    for (const secret of [UID.slice(-8), prefix + '_', 'private love question', 'pay-private-1']) expect(text).not.toContain(secret);
    const { operatorAlertedAt, operatorReviewVersion, ...meta } = doc.llmMeta;
    expect(operatorAlertedAt).toEqual(new Date(NOW));
    expect({ ...doc, llmMeta: meta }).toEqual(original);
    expect(await run()).toEqual({ alerted: 0 });
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test(`${service}: 완료·환불 대상·다시 시도 보류·관리자·7일 이내·살아 있는 잠금은 알리지 않는다`, async () => {
    const model = store([
      sessionDoc('a', { _id: 'b1', status: 'completed' }),
      sessionDoc('b', { _id: 'b2', status: 'generation_failed', llmMeta: { retryable: { refundAt: new Date(NOW + DAY) } } }),
      sessionDoc('c', { _id: 'b3', status: 'generation_failed', llmMeta: { refundEligibleAt: new Date(NOW - DAY).toISOString() } }),
      sessionDoc('d', { _id: 'b4', accessType: 'admin' }),
      sessionDoc('e', { _id: 'b5', createdAt: new Date(NOW - 6 * DAY) }),
      sessionDoc('f', { _id: 'b6', llmMeta: { lockedAt: new Date(NOW - 60000) } }),
    ]);
    const notify = jest.fn();
    expect(await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { [service]: model } })).toEqual({ alerted: 0 });
    expect(notify).not.toHaveBeenCalled();
  });
}

// 결제 전 접수(v2) 표식이 없는 질문 상품 원장은 7일 정산 조건 밖이라 스윕이 매일 다시 보류만 했다(운영 1건).
const legacyQuestion = (over = {}) => narrative({ _id: 'exec-legacy-q-0001', featureKey: 'vedic_ai_prompt_generator', reportType: 'featureQuestionConsultation',
  reasonCode: 'PAID_NARRATIVE_REVIEW_REQUIRED', createdAt: new Date(NOW - 9 * DAY), updatedAt: new Date(NOW - DAY), ...over });

test('7일이 지난 구형 질문 원장은 한 번 알리고 환불·상태·저장된 부분은 바꾸지 않는다', async () => {
  const doc = legacyQuestion(), original = structuredClone(doc), model = store([doc]);
  const notify = jest.fn(async () => ({ delivered: true }));
  const run = () => alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} });
  expect(await run()).toEqual({ alerted: 1 });
  const { text } = notify.mock.calls[0][0];
  expect(text).toContain('exec-legacy- vedic_ai_prompt_generator PAID_NARRATIVE_REVIEW_REQUIRED');
  expect(text).toContain('자동 환불·재생성 없음');
  for (const secret of [UID, 'saved A', 'req-1']) expect(text).not.toContain(secret);
  const { paidNarrativeRetry, ...metadata } = doc.metadata;
  expect(paidNarrativeRetry).toEqual({ alertPending: false, alertedAt: new Date(NOW) });
  expect({ ...doc, metadata }).toEqual(original);
  expect(await run()).toEqual({ alerted: 0 });
  expect(notify).toHaveBeenCalledTimes(1);
});

test('구형 질문 원장: v2 접수·7일 이내·환불 진행·완료·보류 코드 없음·정산 대상 상품은 이 알림에 들지 않는다', async () => {
  const model = store([
    legacyQuestion({ _id: 'q-v2', metadata: { ...narrative().metadata, paidNarrativeProof: { deliveryVersion: 2 } } }),
    legacyQuestion({ _id: 'q-recent', createdAt: new Date(NOW - 6 * DAY) }),
    legacyQuestion({ _id: 'q-refunding', refundStatus: 'pending' }),
    legacyQuestion({ _id: 'q-done', status: 'success' }),
    legacyQuestion({ _id: 'q-progressing', reasonCode: '' }),
    legacyQuestion({ _id: 'q-claimed', reasonCode: 'PAID_NARRATIVE_EXHAUSTION_CLAIMED' }),
    legacyQuestion({ _id: 'q-settle-scope', featureKey: 'geomancy' }),
  ]);
  const notify = jest.fn();
  expect(await alertReviews({}, { notify, now: NOW, executionModel: model, consultationModels: {} })).toEqual({ alerted: 0 });
  expect(notify).not.toHaveBeenCalled();
});

test('알림 중 완료된 상담에는 오래된 검토 표식을 쓰지 않는다', async () => {
  const model = store([consult({ id: 'racing', status: 'partial', createdAt: new Date(NOW - 24 * DAY), llmMeta: {} })]);
  const notify = jest.fn(async () => { model.docs[0].status = 'completed'; return { delivered: true }; });
  const logs = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await alertReviews({}, { notify, now: NOW, executionModel: store([]), consultationModels: { 'new-year-ai': model } });
    expect(model.docs[0].llmMeta.operatorAlertedAt).toBeUndefined();
    expect(logs).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ reason: 'source_changed' }));
  } finally { logs.mockRestore(); }
});

test('Mixed 메타데이터의 ISO 문자열 잠금도 오래된 미전달 조회에서 놓치지 않는다', async () => {
  const model = store([consult({ id: 'iso-lease', status: 'partial', createdAt: new Date(NOW - 24 * DAY),
    llmMeta: { lockedAt: new Date(NOW - DAY).toISOString() } })]);
  const notify = jest.fn(async () => ({delivered:true}));
  expect(await alertReviews({}, {notify,now:NOW,executionModel:store([]),consultationModels:{'new-year-ai':model}})).toEqual({alerted:1});
});

test.each([null, undefined])('overdue metadata %p accepts the marker', async meta => {
  const doc = consult({ status: 'partial', createdAt: new Date(NOW - 9 * DAY), llmMeta: meta });
  if (meta === undefined) delete doc.llmMeta;
  await alertReviews({}, { now: NOW, executionModel: store([]), consultationModels: { test: store([doc]) },
    notify: async () => ({ delivered: true }) });
  expect(doc.llmMeta.operatorAlertedAt).toEqual(new Date(NOW));
});

function incident(id) {
  return consult({ _id: id, id, status: 'partial', createdAt: new Date(NOW - 9 * DAY), llmMeta: null });
}
function tick(model, notify, options) {
  return alertReviews({}, { now: NOW, executionModel: store([]), consultationModels: { test: model }, notify, ...options });
}
const accepted = () => jest.fn(async () => ({ delivered: true }));

test('a failed marker does not block other incidents and is repaired without another mail', async () => {
  const a = incident('a'), b = incident('b'), model = store([a, b]), notify = accepted();
  const update = model.updateOne;
  model.updateOne = jest.fn(async (filter, ...rest) => {
    if (filter.id === 'a') throw Error('db unavailable');
    return update(filter, ...rest);
  });
  const logs = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await tick(model, notify);
    await tick(model, notify);
    expect(b.llmMeta.operatorAlertedAt).toBeDefined();
    expect(a.llmMeta).toBeNull();
    expect(logs).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ reason: 'marker_write_failed' }));
    model.updateOne = update;
    await tick(model, notify, { now: NOW + 2 * DAY });
    expect(a.llmMeta.operatorAlertedAt).toBeDefined();
    expect(notify).toHaveBeenCalledTimes(2);
  } finally { logs.mockRestore(); }
});

test('a killed worker after acceptance leaves an owned incident across reordered pages and key expiry', async () => {
  const model = store([incident('b')]), notify = accepted();
  const update = ledger.updateOne.bind(ledger);
  ledger.updateOne = async (f, u, o) => {
    if (u.$set?.state === 'accepted') throw Error('worker stopped before receipt');
    return update(f, u, o);
  };
  await tick(model, notify);
  expect([...ledger.rows.values()].find(r => r.message).state).toBe('dispatching');
  ledger.updateOne = update;
  model.docs.unshift(incident('a'));
  await tick(model, notify, { now: NOW + 2 * DAY, limit: 1 });
  await tick(model, notify, { now: NOW + 3 * DAY });
  expect(notify).toHaveBeenCalledTimes(2);
  expect(new Set(notify.mock.calls.map(([m]) => m.idempotencyKey)).size).toBe(2);
});

test('late provider acceptance after a real sender timeout remains in the review ledger', async () => {
  const { createOperatorAlertSender } = await import('../../worker/payments/fulfillment-alert.js');
  let finish;
  const send = jest.fn(() => new Promise(resolve => { finish = resolve; }));
  const notify = createOperatorAlertSender({}, { send, timeoutMs: 5 });
  const model = store([incident('timeout')]);
  await tick(model, notify);
  finish({ results: [{ ok: true }] });
  await tick(model, notify, { now: NOW + DAY * 2 });
  expect(send).toHaveBeenCalledTimes(1);
  expect([...ledger.rows.values()].find(r => r.message).state).toBe('unknown');
  expect(ledger.rows.get('budget/2026-11-28').attempts).toBe(1);
});

test.each([1, 25])('an unconfigured retry at %i hours uses the frozen request only inside the window', async hours => {
  const doc = incident('unconfigured'), model = store([doc]), notify = accepted();
  notify.mockResolvedValueOnce({ delivered: false, reason: 'unconfigured' });
  await tick(model, notify);
  doc.updatedAt = new Date(NOW + 2000);
  await tick(model, notify, { now: NOW + hours * 3600000 });
  expect(notify).toHaveBeenCalledTimes(hours === 1 ? 2 : 1);
  if (hours === 1) expect(notify.mock.calls[1]).toEqual(notify.mock.calls[0]);
});

test('overlapping scans of one incident take a single send right', async () => {
  const model = store([incident('same')]), notify = accepted();
  await Promise.all(Array.from({ length: 12 }, () => tick(model, notify)));
  expect(notify).toHaveBeenCalledTimes(1);
  expect(ledger.rows.get('budget/2026-11-28').attempts).toBe(1);
});

test('concurrent distinct incidents including failures use five UTC slots and resume at midnight', async () => {
  const models = Array.from({ length: 8 }, (_, i) => store([incident(String(i))]));
  const notify = accepted();
  notify.mockRejectedValueOnce(Error('response lost'));
  await Promise.all(models.map(m => tick(m, notify, { now: NOW + DAY - 1 })));
  expect(notify).toHaveBeenCalledTimes(5);
  expect(ledger.rows.get('budget/2026-11-28').attempts).toBe(5);
  for (const m of models) await tick(m, notify, { now: NOW + DAY });
  expect(notify).toHaveBeenCalledTimes(8);
  expect(ledger.rows.get('budget/2026-11-29').attempts).toBe(3);
});

test('budget storage outage sends nothing and leaves the original review available', async () => {
  const model = store([incident('outage')]), notify = accepted(), update = ledger.updateOne.bind(ledger);
  ledger.updateOne = (f, u, o) => { if (f._id.startsWith('budget/')) throw Error('budget down'); return update(f,u,o); };
  expect(await tick(model, notify)).toEqual({ alerted: 0, reason: 'budget_unavailable' });
  expect(notify).not.toHaveBeenCalled();
  expect(model.docs[0].llmMeta).toBeNull();
  ledger.updateOne = update;
  await tick(model, notify);
  expect(notify).toHaveBeenCalledTimes(1);
});

test('manual review after overdue delivery on the same consultation is a new incident', async () => {
  const doc = incident('changed'), model = store([doc]), notify = accepted();
  await tick(model, notify);
  doc.status = 'generation_failed';
  doc.llmMeta.deliveryRefund = { status: 'manual_review', code: 'PG_REVIEW', updatedAt: new Date(NOW + DAY) };
  await tick(model, notify);
  await tick(model, notify);
  expect(notify).toHaveBeenCalledTimes(2);
  expect(notify.mock.calls[1][0].idempotencyKey).not.toBe(notify.mock.calls[0][0].idempotencyKey);
});

test('completed narrative with an old pending flag never generates an operator message', async () => {
  const model = store([narrative({ status: 'completed', metadata: { paidNarrativeRetry: { alertPending: true } } })]);
  const notify = accepted();
  await alertReviews({}, { executionModel: model, consultationModels: {}, notify });
  expect(notify).not.toHaveBeenCalled();
});

test('the operator sender passes the incident key through to the Resend request', async () => {
  const { createOperatorAlertSender } = await import('../../worker/payments/fulfillment-alert.js');
  const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"id":"fake"}', { status: 200 }));
  try {
    const sender = createOperatorAlertSender({ ADMIN_FEEDBACK_EMAIL: 'ops@example.test', EMAIL_FROM: 'test@example.test',
      RESEND_API_KEY: 'fixture', FEEDBACK_DISCORD_WEBHOOK_URL: ' ', FEEDBACK_SLACK_WEBHOOK_URL: ' ' });
    await tick(store([incident('transport')]), sender);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const row = [...ledger.rows.values()].find(r => r.message);
    const [, request] = fetchMock.mock.calls[0];
    expect(request.headers['Idempotency-Key']).toBe(row.message.idempotencyKey);
    expect(JSON.parse(request.body)).toMatchObject({ subject: row.message.subject, to: ['ops@example.test'] });
    expect(row.state).toBe('accepted');
  } finally { fetchMock.mockRestore(); }
});

test('restart while the accepting worker never returns cannot dispatch that incident again', async () => {
  const model = store([incident('abrupt')]);
  let acceptedByProvider, finish;
  const arrived = new Promise(resolve => { acceptedByProvider = resolve; });
  const notify = jest.fn(() => new Promise(resolve => { finish = resolve; acceptedByProvider(); }));
  const interrupted = tick(model, notify);
  await arrived;
  // Nothing after notify has run. A new worker sees only the persisted pre-send state.
  await tick(model, notify, { now: NOW + 2 * DAY });
  expect(notify).toHaveBeenCalledTimes(1);
  expect([...ledger.rows.values()].find(r => r.message).state).toBe('dispatching');
  finish({ delivered: true });
  await interrupted;
});
