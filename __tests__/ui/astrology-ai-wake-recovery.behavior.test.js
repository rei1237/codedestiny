const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function extractEffect(file, match) {
  const source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let effect;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect' && node.arguments[0]?.getText(ast).includes(match)) effect = node.arguments[0].getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(effect, `effect containing "${match}" not found in ${file}`);
  return effect;
}

test('actual astrology-ai start-screen pending-check effect resumes on every foreground event, respects guards, and cleans up', async () => {
  const effect = extractEffect('app/astrology-ai/AstrologyAiClient.tsx', '/api/astrology-ai/pending');
  const handlers = new Map(), surface = name => ({
    addEventListener: (event, run) => handlers.set(name + event, run),
    removeEventListener: event => handlers.delete(name + event),
  });
  const opens = [], states = [];
  let currentOwner = true;
  const lockRef = { current: false };
  const context = {
    window: surface('window:'),
    document: { ...surface('document:'), visibilityState: 'visible' },
    captureOwner: () => () => currentOwner,
    lockRef,
    authFetch: async () => ({ ok: true, json: async () => ({ sessionId: 'abandoned-astrology-session' }) }),
    resultPath: (id) => `/astrology-ai/result?id=${id}`,
    paymentSurface: 'web',
    setCheckingHistory: state => states.push(state),
    setResultUrl: () => {},
    openResultPage: (url) => opens.push(url),
  };
  const transpiled = ts.transpileModule('(' + effect + ')()', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const cleanup = vm.runInNewContext(transpiled, context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(opens.length, 1, 'mount should resume the abandoned session once');

  assert.deepEqual(states, [true, false], 'the order check blocks a fresh checkout until it finishes');
  const originalFetch = context.authFetch;
  context.authFetch = async () => { throw new Error('offline'); };
  await handlers.get('window:online')();
  assert.equal(states.at(-1), 'unavailable', 'a lost connection prompts a retry of the order check');
  context.authFetch = async () => ({ok:false,status:401});
  await handlers.get('window:focus')();
  assert.equal(states.at(-1), false, 'a guest can still enter their details');
  let finish, count = 0;
  context.authFetch = () => { count++; return new Promise(resolve => { finish = resolve; }); };
  const first = handlers.get('window:focus')();
  assert.equal(states.at(-1), true, 'foreground refresh blocks duplicate submission');
  await handlers.get('window:pageshow')();
  await handlers.get('document:visibilitychange')();
  assert.equal(count, 1, 'overlapping foreground events must share one in-flight check');
  context.document.visibilityState = 'hidden';
  finish({ ok: true, json: async () => ({sessionId:'background'}) });
  await first;
  assert.equal(opens.length, 1, 'a late response must not open a result in the background');
  context.authFetch = originalFetch;
  context.document.visibilityState = 'visible';

  for (const key of ['window:pageshow', 'window:focus', 'window:online', 'document:visibilitychange']) {
    assert.equal(typeof handlers.get(key), 'function', `${key} handler must be registered`);
    lockRef.current = false;
    await handlers.get(key)();
  }
  assert.equal(opens.length, 5, 'every foreground event should re-trigger resume once unlocked');

  lockRef.current = false;
  context.document.visibilityState = 'hidden';
  await handlers.get('window:pageshow')();
  assert.equal(opens.length, 5, 'a hidden document must not resume');

  context.document.visibilityState = 'visible';
  lockRef.current = true;
  await handlers.get('window:focus')();
  assert.equal(opens.length, 5, 'an in-flight lock must not overlap');

  lockRef.current = false;
  currentOwner = false;
  await handlers.get('window:online')();
  assert.equal(opens.length, 5, 'a stale owner must discard the late response instead of resuming it');

  cleanup();
  assert.equal(handlers.size, 0, 'cleanup must remove every listener');
});

test('actual astrology-ai result-screen resume effect bumps resumeEpoch on every foreground event, respects the hidden guard, and cleans up', () => {
  const effect = extractEffect('app/astrology-ai/result/AstrologyAiResultClient.tsx', 'setResumeEpoch(value => value + 1)');
  const handlers = new Map(), surface = name => ({
    addEventListener: (event, run) => handlers.set(name + event, run),
    removeEventListener: event => handlers.delete(name + event),
  });
  const epochCalls = [];
  const context = {
    window: surface('window:'),
    document: { ...surface('document:'), visibilityState: 'visible' },
    setResumeEpoch: (updater) => epochCalls.push(updater),
  };
  const transpiled = ts.transpileModule('(' + effect + ')()', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const cleanup = vm.runInNewContext(transpiled, context);

  const foregroundEvents = ['window:pageshow', 'window:focus', 'window:online', 'document:visibilitychange'];
  for (const key of foregroundEvents) assert.equal(typeof handlers.get(key), 'function', `${key} handler must be registered`);

  foregroundEvents.forEach((key, index) => {
    handlers.get(key)();
    assert.equal(epochCalls.length, index + 1, `${key} should bump resumeEpoch`);
  });

  context.document.visibilityState = 'hidden';
  handlers.get('window:pageshow')();
  assert.equal(epochCalls.length, foregroundEvents.length, 'a hidden document must not bump resumeEpoch');

  cleanup();
  assert.equal(handlers.size, 0, 'cleanup must remove every listener');
});
