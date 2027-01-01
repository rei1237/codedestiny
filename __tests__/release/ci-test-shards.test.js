const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const yaml = require('js-yaml');

const root = path.resolve(__dirname, '../..');
const { jobs } = yaml.load(fs.readFileSync(path.join(root, '.github/workflows/pr-ci.yml'), 'utf8'));
const SUITES = [
  { job: 'node-tests', runs: "needs.classify.outputs.runs_guards == 'true'", total: 3, run: 'npm run test:node', env: { CD_NODE_TEST_SHARD: '${{ matrix.shard }}' }, result: 'NODE_TESTS_RESULT' },
  { job: 'jest-tests', runs: "needs.classify.outputs.runs_critical == 'true'", total: 2, run: 'npm run test:jest -- --shard=${{ matrix.shard }}', env: undefined, result: 'JEST_TESTS_RESULT' },
];
// 바깥 node --test 가 넘긴 러너 상태를 자식이 물려받지 않게 한다.
const childEnv = (extra = {}) => {
  const env = { ...process.env, ...extra };
  delete env.NODE_TEST_CONTEXT;
  delete env.CD_NODE_TEST_SHARD;
  return env;
};

// 샤드 하나가 빠지거나 집계에서 떨어지면 그 몫의 테스트가 실패 없이 사라진다. 여기가 그 관문이다.
test('pr-ci runs every shard of both suites and CI required waits for all of them', () => {
  for (const suite of SUITES) {
    const job = jobs[suite.job];
    assert.ok(job, suite.job);
    assert.equal(job.if, suite.runs, suite.job);
    assert.equal(job['continue-on-error'], undefined, suite.job);
    assert.deepEqual(Object.keys(job.strategy.matrix), ['shard'], suite.job);
    assert.deepEqual(job.strategy.matrix.shard, Array.from({ length: suite.total }, (_, index) => `${index + 1}/${suite.total}`), suite.job);
    const runs = job.steps.filter((step) => step.run);
    for (const step of job.steps) assert.ok(!step.if && !step['continue-on-error'], `${suite.job}: ${step.name}`);
    const last = runs.at(-1);
    assert.equal(last.run, suite.run, suite.job);
    assert.deepEqual(last.env, suite.env, suite.job);
    const order = runs.map((step) => step.run);
    for (const prep of ['npm ci', 'npm run fortune:build-data', 'node --test __tests__/release/ci-test-shards.test.js']) {
      assert.ok(order.indexOf(prep) !== -1 && order.indexOf(prep) < order.length - 1, `${suite.job}: ${prep}`);
    }
    const aggregate = jobs['ci-required'];
    assert.ok(aggregate.needs.includes(suite.job), suite.job);
    assert.equal(aggregate.steps.at(-1).env[suite.result], `\${{ needs.${suite.job}.result }}`, suite.job);
  }
  assert.equal(jobs['ci-required'].if, '${{ always() }}');
  assert.ok(jobs['node-tests'].steps.some((step) => /playwright install/.test(step.run || '')));
  // 샤드 잡 밖에서 같은 스위트를 조건부로 또 돌리면 어느 쪽이 정본인지 흐려진다.
  for (const [name, job] of Object.entries(jobs)) {
    if (SUITES.some((suite) => suite.job === name)) continue;
    for (const step of job.steps || []) assert.ok(!/^\s*npm (?:test|run test:(?:node|jest))\s*$/m.test(step.run || ''), `${name}: ${step.name}`);
  }
});

test('the aggregate gate reads both shard jobs', async () => {
  const { auditLanes } = await import('../../scripts/verify-ci-required-lanes.mjs');
  const green = { CLASSIFY_RESULT: 'success', TIER: 'critical', RUNS_FAST: 'true', RUNS_GUARDS: 'true', RUNS_BUILD: 'true', RUNS_CRITICAL: 'true', FAST_RESULT: 'success', GUARDS_RESULT: 'success', BUILD_RESULT: 'success', CRITICAL_RESULT: 'success', NODE_TESTS_RESULT: 'success', JEST_TESTS_RESULT: 'success' };
  assert.deepEqual(auditLanes(green), []);
  for (const key of ['NODE_TESTS_RESULT', 'JEST_TESTS_RESULT']) {
    for (const value of ['failure', 'cancelled', 'skipped', '']) assert.equal(auditLanes({ ...green, [key]: value }).length, 1, `${key}=${value}`);
  }
});

test('node --test-shard runs every file in exactly one shard', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cd-shards-'));
  try {
    const files = Array.from({ length: 11 }, (_, index) => `case-${String(index).padStart(2, '0')}.test.js`);
    const log = path.join(dir, 'ran.log');
    for (const file of files) {
      fs.writeFileSync(path.join(dir, file), "require('node:test')('marks itself', () => require('node:fs').appendFileSync(process.env.CD_SHARD_LOG, process.env.CD_SHARD_ID + ' ' + require('node:path').basename(__filename) + '\\n'));\n");
    }
    const total = SUITES[0].total;
    for (let index = 1; index <= total; index += 1) {
      const result = spawnSync(process.execPath, ['--test', `--test-shard=${index}/${total}`, '*.test.js'], { cwd: dir, encoding: 'utf8', env: childEnv({ CD_SHARD_LOG: log, CD_SHARD_ID: String(index), NODE_OPTIONS: '' }) });
      assert.equal(result.status, 0, result.stdout + result.stderr);
    }
    const ran = fs.readFileSync(log, 'utf8').trim().split('\n').map((line) => line.split(' '));
    assert.deepEqual(ran.map(([, file]) => file).sort(), files);
    assert.equal(new Set(ran.map(([shard]) => shard)).size, total);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('jest --shard lists every test in exactly one shard', () => {
  const list = (...args) => {
    const result = spawnSync(process.execPath, ['scripts/run-mock-tests.mjs', 'jest', '--listTests', '--json', ...args], { cwd: root, encoding: 'utf8', env: childEnv(), maxBuffer: 64 * 1024 * 1024 });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout).sort();
  };
  const full = list();
  const total = SUITES[1].total;
  const shards = Array.from({ length: total }, (_, index) => list(`--shard=${index + 1}/${total}`));
  assert.ok(full.length > 100, `jest lists ${full.length} tests`);
  assert.equal(shards.reduce((sum, shard) => sum + shard.length, 0), full.length);
  assert.deepEqual(shards.flat().sort(), full);
});
