// These suites exercise the services as offered on the last promotional day.
// Keep asynchronous work on real timers while the server's clock is deterministic.
const { afterAll, beforeAll, beforeEach, jest: clock } = require('@jest/globals');
const lastFreeMillisecond = Date.parse('2027-02-12T23:59:59.999+09:00');
beforeAll(() => clock.useFakeTimers({
  now: lastFreeMillisecond,
  doNotFake: ['hrtime', 'performance', 'nextTick', 'queueMicrotask', 'setImmediate', 'clearImmediate',
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
}));
beforeEach(() => clock.setSystemTime(lastFreeMillisecond));
afterAll(() => clock.useRealTimers());
