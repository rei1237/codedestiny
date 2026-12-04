import { jest } from '@jest/globals';
import mongoose from 'mongoose';

// Model the Mongo transaction, the _id unique constraint and the conditional
// increment. A rejected recipient must roll back both account reservations.
let rows = new Map(), serial = Promise.resolve();
const update = jest.fn(async (filter, mutation, { session }) => {
  const key = String(filter._id), row = session.get(key);
  if (row != null && row.score > filter.score.$lte) throw Object.assign(Error('duplicate _id'), { code: 11000 });
  const score = (row?.score || 0) + mutation.$inc.score;
  session.set(key, { ...filter, ...mutation.$setOnInsert, score });
  return { score };
});
const transaction = operation => {
  const next = serial.then(async () => {
    const session = new Map(rows), result = await operation(session);
    rows = session;
    return result;
  });
  serial = next.catch(() => {});
  return next;
};
jest.unstable_mockModule('../../worker/lib/db.js', () => ({
  mongoose,
  withMongoRetry: async (_env, op) => op(), mongoTransactionOptions: () => ({}),
}));
jest.unstable_mockModule('../../worker/lib/db-scope-connection.js', () => ({ scopeConnection: () => ({ transaction }), scopedModel: model => model }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ AbuseScore: { collection: { findOneAndUpdate: update } } }));
let reserveResendBudget, sendEmail, notifyOperators;
beforeAll(async () => {
  ({ reserveResendBudget } = await import('../../worker/lib/resend-budget.js'));
  ({ sendEmail } = await import('../../worker/lib/resend.js'));
  ({ notifyOperators } = await import('../../worker/lib/feedback-notify.js'));
});
const at = Date.parse('2026-12-01T00:20:00Z');
const envFor = (daily, monthly, recipientDaily) => ({
  RESEND_API_KEY: 'mock', RESEND_SEND_LIMITS: JSON.stringify({ daily, monthly, recipientDaily }),
});
const notify = jest.fn(), run = (env, recipients, time = at) => reserveResendBudget(env, recipients, { clock: () => time, notify });
beforeEach(() => { rows = new Map(); update.mockClear(); notify.mockClear(); });

test('paused or invalid configuration stops the shared provider at the normal send entry', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(() => { throw Error('outbound attempted'); });
  try {
    for (const [setting, error] of [['paused','mail_paused'],['{}','mail_budget_invalid'],['x','mail_budget_invalid']]) {
      expect(await sendEmail({ RESEND_API_KEY:'mock', RESEND_SEND_LIMITS:setting }, { to:'owner@example.test', subject:'receipt' })).toMatchObject({ok:false,error});
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  } finally { fetch.mockRestore(); }
});
test('recipient aliases share a daily limit and a denied batch does not consume other budgets', async () => {
  const env=envFor(3,4,1);
  expect((await run(env,['Ada <A@example.test>'])).ok).toBe(true);
  expect((await run(env,['b@example.test','a@example.test'])).error).toBe('mail_budget_exhausted');
  expect((await run(env,['b@example.test','c@example.test'])).ok).toBe(true);
  expect((await run(env,['d@example.test'])).error).toBe('mail_budget_exhausted');
  expect((await run(env,['a@example.test'],at+86_400_000)).ok).toBe(true);
  expect((await run(env,['b@example.test'],at+86_400_000)).error).toBe('mail_budget_exhausted');
  expect((await run(env,['b@example.test'],Date.parse('2027-01-01T01:00Z'))).ok).toBe(true);
  expect(JSON.stringify([...rows.values()])).not.toContain('example.test');
  expect([...rows.values()].every(row=>row.expiresAt instanceof Date)).toBe(true);
});
test('concurrent sends stay inside both account ceilings and each threshold is reported once', async () => {
  const env=envFor(5,5,5);
  const attempts=await Promise.all(Array.from({length:12},(_,i)=>run(env,[i+'@example.test'])));
  expect(attempts.filter(result=>result.ok)).toHaveLength(5);
  const reports=notify.mock.calls.map(([,reached])=>reached);
  expect(reports).toHaveLength(2);
  expect(reports.map(list=>list.map(({scope,used})=>[scope,used]))).toEqual([
    [['monthly',4],['daily',4]], [['monthly',5],['daily',5]],
  ]);
});
test('storage loss, invalid multi-recipient strings and UTC rollover stop outgoing mail', async () => {
  const env=envFor(2,10,2);
  expect((await run(env,['a@example.test, Person <b@example.test>'])).error).toBe('mail_recipient_invalid');
  expect((await run(env,[])).error).toBe('mail_recipient_invalid');
  expect(update).not.toHaveBeenCalled();
  update.mockRejectedValueOnce(Error('storage unavailable'));
  expect((await run(env,['a@example.test'])).error).toBe('mail_budget_unavailable');
  const clock=jest.fn().mockReturnValueOnce(at).mockReturnValue(at+86_400_000);
  expect((await reserveResendBudget(env,['a@example.test'],{clock,notify})).error).toBe('mail_budget_window_changed');
});
test('threshold notifications cannot send a second email even when operator mail is configured', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(() => { throw Error('outbound attempted'); });
  try {
    const result=await notifyOperators({ADMIN_FEEDBACK_EMAIL:'owner@example.test'}, {subject:'quota',text:'test',skipEmail:true});
    expect(result.results).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  } finally { fetch.mockRestore(); }
});
