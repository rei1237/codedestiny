import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const verifier = resolve('scripts/verify-hydrated-h1-integrity.mjs');
function run(t, page, children = {}) {
  const root = mkdtempSync(join(tmpdir(), 'hydrated-h1-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function route(name, body, modules) {
    const dir = join(root, 'app', name);
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(root, 'dist', name), { recursive: true });
    writeFileSync(join(root, 'dist', name, 'index.html'), '');
    writeFileSync(join(dir, 'page.tsx'), body);
    for (const [key, source] of Object.entries(modules)) writeFileSync(join(dir, key + '.tsx'), source);
  }
  // The CLI requires both declared exceptions to be exercised.
  for (const name of ['yeongnyangi/result', 'profile/life']) {
    route(name, "const C = dynamic(() => import('./Child'), { ssr: false }); const h = <h1>Server</h1>;",
      { Child: 'export default () => <h1>Client</h1>' });
  }
  route('today', page, children);
  try {
    return execFileSync(process.execPath, [verifier], {
      cwd: root, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, HYDRATED_H1_OUT_DIR: 'dist' },
    });
  } catch (error) {
    assert.equal(error.status, 1);
    return error.stderr;
  }
}

const today = `
const A = dynamic(() => import('./QuestionJourney')
  .then(module => module.FreeQuestionNext)
  .catch(() => function QuestionLinkFallback() { return <a href="/fallback">Link</a>; }), { ssr: false });
const B = dynamic(() => import('./RemedyCaseCards')
  .catch(() => ({ default: () => <p role="status">Retry</p> })), {
    ssr: false, loading: () => <p>Loading</p>,
  });
const C = enabled ? dynamic(() => import('./Guided'), { ssr: false })
  : dynamic(() => import('./Daily'), { ssr: false });
`;
const heading = 'export default () => <h1>Title</h1>';
test('both catch chains and both plain imports reach their client headings', t => {
  const names = ['QuestionJourney', 'RemedyCaseCards', 'Guided', 'Daily'];
  const log = run(t, today + heading, Object.fromEntries(names.map(name => [name, heading])));
  assert.match(log, /\/today: 서버/);
  for (const name of names) assert.ok(log.includes('app/today/' + name + '.tsx'), log);
  assert.doesNotMatch(log, /해석하지 못했다/);
});
test('loading headings disappear, default SSR and named imports remain on the server', t => {
  const log = run(t, `
    function Placeholder() { return <h1>Loading</h1>; }
    const A = dynamic(() => import('./Client'), { ssr: false, loading: () => <Placeholder/> },);
    const B = dynamic(() => import('./Server').then(m => m.Card));
  `, { Client: heading, Server: 'export const Card = () => <h2>Title</h2>' });
  assert.match(log, /\[hydrated-h1\] OK/);
});
test('an import with no options still owns its server heading', t => {
  const log = run(t, today + "const S = dynamic(() => import('./Server'));",
    { Server: heading, Daily: heading });
  assert.match(log, /\/today: 서버/);
  assert.ok(log.includes('app/today/Daily.tsx'));
});
test('unknown loaders and nonliteral imports fail closed', t => {
  const log = run(t, `
    const A = dynamic(() => import(path), { ssr: false });
    const B = dynamic(() => import('./Card').unsupported(m => m.Card));
  `);
  assert.match(log, /app\/today\/page.tsx \(2건\)/);
});
