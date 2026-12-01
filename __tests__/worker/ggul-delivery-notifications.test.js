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
    if (key === '$and') return value.every(part => match(row, part));
    const actual = get(row, key);
    if (value && typeof value === 'object' && '$lte' in value) return actual != null && +new Date(actual) <= +new Date(value.$lte);
    if (value && typeof value === 'object' && '$gte' in value) return actual != null && +new Date(actual) >= +new Date(value.$gte);
    if (value && typeof value === 'object' && '$in' in value) return value.$in.includes(actual);
    return value == null ? actual == null : String(actual) === String(value);
  });
}
function write(row, fields) {
  for (const [path, value] of Object.entries(fields)) { const keys = path.split('.'), last = keys.pop(); let target = row; for (const key of keys) target = target[key] ||= {}; target[last] = value; }
}
function memoryModel(rows) {
  const apply = (row, update) => {
    write(row, update.$set || {});
    for (const [path, amount] of Object.entries(update.$inc || {})) write(row, { [path]: (get(row, path) || 0) + amount });
  };
  return {
    find: filter => {
      let found = rows.filter(row => match(row, filter));
      return {
        sort(fields) { found.sort((a, b) => {
          for (const [key, direction] of Object.entries(fields)) {
            const comparison = (+new Date(get(a, key) || 0) - +new Date(get(b, key) || 0)) * direction;
            if (comparison) return comparison;
          }
          return 0;
        }); return this; },
        limit(count) { found = found.slice(0, count); return this; },
        select() { return this; }, lean: async () => structuredClone(found),
      };
    },
    findOneAndUpdate: (filter, update) => ({ lean: async () => {
      const row = rows.find(value => match(value, filter)); if (!row) return null;
      apply(row, update); return structuredClone(row);
    } }),
    updateOne: async (filter, update) => { const row = rows.find(value => match(value, filter)); if (row) apply(row, update); },
  };
}
const now = Date.now();
function setup() {
  const row = { _id: 'a'.repeat(64), userId: 'private-owner', service: 'new-year-ai', recordId: 'original-result', status: 'completed', completedAt: new Date(now - 1000), mail: {} };
  const model = memoryModel([row]);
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
  expect(await sendMail({}, row, options)).toBe('taken'); expect(send).toHaveBeenCalledTimes(1);
  expect(await sendMail({}, row, { ...options, now: +row.mail.nextAttemptAt })).toBe('sent');
  expect(send.mock.calls[0][1].idempotencyKey).toBe(send.mock.calls[1][1].idempotencyKey);
});

test('failed email attempts back off exponentially with a one-hour cap', async () => {
  const { row, options, send } = setup(); send.mockResolvedValue({ ok: false });
  let at = now;
  for (const seconds of [60, 120, 240, 480, 960, 1920, 3600, 3600]) {
    expect(await sendMail({}, row, { ...options, now: at })).toBe('pending');
    expect(+row.mail.nextAttemptAt - at).toBe(seconds * 1000);
    expect(+row.mail.lastAttemptAt).toBe(at);
    at = +row.mail.nextAttemptAt;
  }
  expect(row.mail.attempts).toBe(8);
  expect(row.status).toBe('completed');
});

function sweepSetup() {
  const rows = Array.from({ length: 6 }, (_, i) => ({
    _id: String(i).padStart(64, 'a'), userId: String(i), service: 'new-year-ai', recordId: `record-${i}`,
    status: 'completed', createdAt: new Date(now - 3600000), completedAt: new Date(now - 3600000), mail: {},
  }));
  const send = jest.fn(async (_env, { to }) => ({ ok: to === '5@example.com' }));
  return { rows, send, options: { model: memoryModel(rows), preparedModel: memoryModel([]),
    send, now, readUser: async id => ({ email: `${id}@example.com` }), notify: async () => ({ delivered: false }) } };
}

test('five permanently failing recipients cannot starve another completion email', async () => {
  const { rows, send, options } = sweepSetup();
  await notifyRun({}, options);
  expect(send).toHaveBeenCalledTimes(5); expect(rows[5].mail.sentAt).toBeUndefined();
  // Every failed address is due again, but the untouched recipient must go first.
  await notifyRun({}, { ...options, now: now + 600000 });
  expect(+rows[5].mail.sentAt).toBe(now + 600000);
  expect(send.mock.calls.filter(([, mail]) => mail.to === '5@example.com')).toHaveLength(1);
  expect(rows.slice(0, 5).every(row => !row.mail.sentAt && row.mail.code === 'MAIL_PENDING')).toBe(true);
});

test('leased or backed-off emails do not occupy the bounded sweep slots', async () => {
  const { rows, send, options } = sweepSetup();
  for (const [index, row] of rows.slice(0, 5).entries()) {
    row.mail[index % 2 ? 'leaseUntil' : 'nextAttemptAt'] = new Date(now + 3600000);
  }
  expect((await notifyRun({}, options)).mailed).toBe(1);
  expect(send).toHaveBeenCalledTimes(1); expect(rows[5].mail.sentAt).toBeDefined();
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

test('viewing partial content shortly before completion does not suppress the completion mail', async () => {
  const { row, options, send } = setup();
  row.lastViewedAt = new Date(+row.completedAt - 1000);
  expect(await sendMail({}, row, options)).toBe('sent');
  expect(send).toHaveBeenCalledTimes(1);
  expect(row.mail.skipped).toBeUndefined();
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

test('normal completion sends only the customer result notice', async () => {
  const { options, send } = setup(), notify = jest.fn();
  const result = await notifyRun({}, { ...options, preparedModel: memoryModel([]), notify });
  expect(result).toEqual({ mailed: 1, alerted: 0 });
  expect(send.mock.calls[0][1]).toMatchObject({ to: 'buyer@example.com', subject: '[꿀꿀 운세] 상담 결과가 준비되었어요' });
  expect(notify).not.toHaveBeenCalled();
});
