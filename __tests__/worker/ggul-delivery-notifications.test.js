import { jest } from '@jest/globals';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn() }));
jest.unstable_mockModule('../../worker/lib/ggul-delivery-model.js', () => ({ GgulDeliveryJob: {} }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ User: {} }));
jest.unstable_mockModule('../../worker/lib/resend.js', () => ({ sendEmail: () => { throw new Error('Real mail forbidden'); } }));
let sendMail, alertCode, link, notifyRun;
beforeAll(async () => {
  ({ sendGgulCompletionMail: sendMail, ggulDeliveryAlertCode: alertCode, runGgulDeliveryNotifications: notifyRun } = await import('../../worker/lib/ggul-delivery-notifications.js'));
  ({ ggulDeliveryLink: link } = await import('../../worker/lib/ggul-delivery-status.js'));
});
const get = (row, path) => path.split('.').reduce((value, key) => value?.[key], row);
function match(row, query) {
  return Object.entries(query).every(([key, value]) => {
    if (key === '$or') return value.some(part => match(row, part));
    const actual = get(row, key);
    if (value && typeof value === 'object' && '$lte' in value) return actual != null && +new Date(actual) <= +new Date(value.$lte);
    return value == null ? actual == null : String(actual) === String(value);
  });
}
function write(row, fields) {
  for (const [path, value] of Object.entries(fields)) { const keys = path.split('.'), last = keys.pop(); let target = row; for (const key of keys) target = target[key] ||= {}; target[last] = value; }
}
const now = Date.now();
function setup() {
  const row = { _id: 'a'.repeat(64), userId: 'private-owner', service: 'new-year-ai', recordId: 'original-result', status: 'completed', completedAt: new Date(now - 1000), mail: {} };
  const model = {
    findOneAndUpdate: (filter, update) => ({ lean: async () => { if (!match(row, filter)) return null; write(row, update.$set); return structuredClone(row); } }),
    updateOne: async (filter, update) => { if (match(row, filter)) write(row, update.$set); },
  };
  const send = jest.fn().mockResolvedValue({ ok: true }), readUser = async () => ({ email: 'buyer@example.com' });
  return { row, options: { model, send, readUser, now }, send };
}
test('completion mail is owner addressed, private-content free, idempotent and sent once', async () => {
  const { row, options, send } = setup(); row.question = 'private-question';
  expect(await sendMail({}, row, options)).toBe('sent');
  expect(await sendMail({}, row, options)).toBe('taken'); expect(send).toHaveBeenCalledTimes(1);
  const envelope = send.mock.calls[0][1];
  expect(envelope.to).toBe('buyer@example.com'); expect(envelope.idempotencyKey).toBe(`ggul-complete:${row._id}`);
  expect(envelope.text).toContain('/records/view/'); expect(envelope.text).not.toContain('private-question'); expect(envelope.text).not.toContain('private-owner');
});
test('expired crash claim is recoverable; active claim does not duplicate send', async () => {
  const { row, options, send } = setup(); row.mail.leaseUntil = new Date(now + 1000);
  expect(await sendMail({}, row, options)).toBe('taken');
  row.mail.leaseUntil = new Date(now - 1000);
  expect(await sendMail({}, row, options)).toBe('sent'); expect(send).toHaveBeenCalledTimes(1);
});
test('mailer failure never changes saved delivery and next attempt uses the same key', async () => {
  const { row, options, send } = setup(); send.mockResolvedValueOnce({ ok: false });
  expect(await sendMail({}, row, options)).toBe('pending'); expect(row.status).toBe('completed'); expect(row.mail.sentAt).toBeUndefined();
  expect(await sendMail({}, row, options)).toBe('sent');
  expect(send.mock.calls[0][1].idempotencyKey).toBe(send.mock.calls[1][1].idempotencyKey);
});

test('a hung mail provider is bounded and leaves a recoverable claim plus alert', async () => {
  const { row, options, send } = setup();
  send.mockImplementation(() => new Promise(() => {}));
  expect(await sendMail({}, row, {...options,sendTimeoutMs:1})).toBe('pending');
  expect(row.status).toBe('completed'); expect(row.mail.code).toBe('MAIL_PENDING');
  expect(+new Date(row.mail.leaseUntil)).toBeGreaterThan(now);
  expect(row.mail.sentAt).toBeUndefined();
});
test('old results, unfinished work, watched results and absent email are not mailed', async () => {
  for (const kind of ['old', 'pending', 'viewed', 'no-email']) {
    const { row, options, send } = setup();
    if (kind === 'old') row.completedAt = new Date(now - 2 * 86400000);
    if (kind === 'pending') row.status = 'pending';
    if (kind === 'viewed') row.lastViewedAt = new Date(now);
    if (kind === 'no-email') options.readUser = async () => ({});
    await sendMail({}, row, options); expect(send).not.toHaveBeenCalled();
  }
});
test('generation expiry, paid-without-save and stale lease remain operational obligations', () => {
  expect(alertCode({ status: 'review_required', code: 'QUEUE_RETRIES_EXHAUSTED' }, now)).toBe('QUEUE_RETRIES_EXHAUSTED');
  expect(alertCode({ status: 'pending', createdAt: new Date(now - 301000) }, now)).toBe('PAID_WITHOUT_FIRST_SAVE');
  expect(alertCode({ status: 'pending', firstSavedAt: new Date(now - 1000000), leaseUntil: new Date(now - 301000) }, now)).toBe('STALE_DELIVERY_LEASE');
  expect(alertCode({ status: 'pending', firstSavedAt: new Date(now - 1900000), lastProgressAt: new Date(now - 1800001) }, now)).toBe('DELIVERY_PROGRESS_STALLED');
  expect(alertCode({ status: 'pending', firstSavedAt: new Date(now - 1900000), lastProgressAt: new Date(now - 1000) }, now)).toBe('');
});
test('original narrative and new-year links use the existing library without creating another result', () => {
  expect(link({ service: 'paid-narrative', recordId: 'paid-narrative:abc' }).href).toBe('/records/view/?source=executions&id=paid-narrative%3Aabc');
  expect(link({ service: 'new-year-ai', recordId: 'saved' }).serviceName).toBe('신년운세 상담');
});

test('operator notification marks only successfully delivered, bounded review rows', async () => {
  const q = rows => ({sort(){return this;},limit(){return this;},select(){return this;},lean:async()=>rows});
  const jobs = Array.from({length:10},(_,i)=>({_id:String(i).padStart(64,'a'),service:'new-year-ai',status:'review_required',
    updatedAt:new Date(now),code:'QUEUE_RETRIES_EXHAUSTED',question:'private-question'}));
  const model = {find:query=>q(query.status==='completed'?[]:jobs),updateOne:jest.fn().mockResolvedValue({})};
  const preparedModel = {find:()=>q([{_id:'b'.repeat(64),service:'vedic-ai',code:'ADMISSION_DEAD_LETTER'}]),updateOne:jest.fn()};
  const notify = jest.fn().mockResolvedValueOnce({delivered:false}).mockResolvedValue({delivered:true});
  expect(await notifyRun({}, {model,preparedModel,notify,now})).toEqual({mailed:0,alerted:0});
  expect(model.updateOne).not.toHaveBeenCalled();
  expect(await notifyRun({}, {model,preparedModel,notify,now})).toEqual({mailed:0,alerted:10});
  expect(model.updateOne).toHaveBeenCalledTimes(10);
  // The held row omitted from this bounded message must remain for a later tick.
  expect(preparedModel.updateOne).not.toHaveBeenCalled();
  expect(notify.mock.calls[1][0].text.length).toBeLessThan(1900);
  expect(notify.mock.calls[1][0].text).not.toContain('private-question');
});
