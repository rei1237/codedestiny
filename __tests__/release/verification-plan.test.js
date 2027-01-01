const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');
const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
const load = () => import('../../scripts/lib/verification-plan.mjs');
const input = (files, complete = true) => ({ files, complete, baseSha: 'a'.repeat(40), headSha: 'b'.repeat(40), errors: complete ? [] : ['Missing base'] });

test('payment, access, resume and paid service changes select the CI suite exactly once', async () => {
  const { createVerificationPlan } = await load();
  for (const file of ['js/core/access-store.js', 'public/js/core/access-store.js', 'worker/payments/confirm.js', 'app/hooks/usePaidResume.ts', 'src/features/master-love-codex/MasterLoveCodexPage.tsx', 'scripts/run-paid-gate-suite.mjs']) {
    const plan = createVerificationPlan(input([file]), { scripts });
    assert.equal(plan.steps.filter(step => step.file === 'scripts/run-paid-gate-suite.mjs').length, 1, file);
    assert.deepEqual(plan.steps.find(step => step.file === 'scripts/run-paid-gate-suite.mjs').args.slice(0, 2), ['--base', 'a'.repeat(40)], file);
  }
  assert.equal(createVerificationPlan(input(['styles/site.css']), { scripts }).steps.some(step => step.file === 'scripts/run-paid-gate-suite.mjs'), false);
});

test('a critical plan drops from the paid suite only what it runs itself', async () => {
  const { createVerificationPlan } = await load();
  const plan = createVerificationPlan(input(['worker/payments/confirm.js']), { scripts });
  assert.equal(plan.tier, 'critical');
  const { args } = plan.steps.find(step => step.file === 'scripts/run-paid-gate-suite.mjs');
  const skipped = args.filter((_, index) => args[index - 1] === '--skip-exact');
  assert.ok(skipped.includes('npm test'));
  for (const run of skipped.filter(item => item !== 'npm test')) assert.ok(plan.steps.some(step => step.kind === 'npm' && `npm run ${step.name}` === run), run);
  for (const name of ['test:jest', 'test:node']) assert.equal(plan.steps.filter(step => step.name === name).length, 1, name);
});

test('the paid suite skips exact entries only', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/run-paid-gate-suite.mjs', ...args], { encoding: 'utf8' });
  const exact = run('--only', 'npm run verify:paid-gate-scope', '--skip-exact', 'npm run verify:paid-gate-scope');
  assert.equal(exact.status, 1);
  assert.match(exact.stderr, /선택된 항목이 없다/);
  const prefix = run('--only', 'npm run verify:paid-gate-scope', '--skip-exact', 'npm run verify:paid-gate');
  assert.equal(prefix.status, 0, prefix.stdout + prefix.stderr);
  assert.match(prefix.stdout, /1개 항목/);
});

test('local paid selection reads the CI paths and rejects a malformed contract', async () => {
  const { needsPaidGateSuite } = await import('../../scripts/resolve-paid-gate-scope.mjs');
  const workflow = 'on:\n  push:\n    paths:\n      - "features/new-paid/**"\n';
  assert.equal(needsPaidGateSuite(['features/new-paid/screen.tsx'], workflow), true);
  assert.equal(needsPaidGateSuite(['styles/site.css'], workflow), false);
  assert.throws(() => needsPaidGateSuite(['styles/site.css'], 'on: push'), /paths/);
});

for (const [name, files, tier, builds] of [
  ['documentation', ['docs/context/payment-gating.md'], 'fast', [false, false]],
  ['presentation CSS', ['styles/site.css'], 'fast', [false, false]],
  ['translation source', ['i18n/authored/shell-02.json'], 'fast', [false, false]],
  ['UI', ['app/components/Button.tsx'], 'standard', [true, false]],
  ['Worker only', ['worker/routes/ziwei-ai.js'], 'critical', [false, true]],
  ['payment', ['lib/payment/portone.ts'], 'critical', [true, true]],
  ['unknown', ['new-unclassified.xyz'], 'critical', [true, true]],
  ['shared', ['lib/shared.ts'], 'critical', [true, true]],
  ['shared config', ['config/feature-flags.json'], 'critical', [true, true]],
  ['UI with regenerated sitemap ledger', ['app/components/Button.tsx', 'config/sitemap-lastmod.json'], 'standard', [true, false]],
  ['test only', ['__tests__/worker/example.test.js'], 'critical', [true, false]],
  ['mirror', ['public/js/core/pass-verdict.js'], 'critical', [true, true]],
  ['mixed', ['docs/a.md', 'worker/routes/payments.js'], 'critical', [true, true]],
]) {
  test(name + ' selects expected risk and independent build targets', async () => {
    const { createVerificationPlan } = await load();
    const plan = createVerificationPlan(input(files), { scripts });
    assert.equal(plan.tier, tier);
    assert.deepEqual([plan.buildTargets.frontend, plan.buildTargets.worker], builds);
    if (name === 'test only') assert.ok(plan.steps.some((step) => step.name === 'test:jest'));
  });
}

test('fast cannot reduce critical contract; each expensive step runs once', async () => {
  const { createVerificationPlan, criticalSteps } = await load();
  for (const profile of ['fast', 'ui', 'worker', 'payment', 'all']) {
    const plan = createVerificationPlan(input(['worker/routes/payments.js']), { scripts, profile });
    for (const step of criticalSteps(scripts)) assert.ok(plan.steps.some((candidate) => JSON.stringify(candidate) === JSON.stringify(step)));
    for (const name of ['typecheck', 'smoke:core', 'build:worker', 'build:cf']) assert.equal(plan.steps.filter((step) => step.name === name).length, 1);
  }
});

test('missing base and empty diff select full checks', async () => {
  const { createVerificationPlan } = await load();
  for (const changes of [input(['docs/a.md'], false), input([])]) {
    const plan = createVerificationPlan(changes, { scripts });
    assert.equal(plan.failClosed, true);
    assert.equal(plan.tier, 'critical');
    assert.deepEqual(plan.buildTargets, { frontend: true, worker: true });
  }
});

test('presentation-only changes skip typecheck but keep related static guards', async () => {
  const { createVerificationPlan } = await load();
  const steps = (files) => createVerificationPlan(input(files), { scripts }).steps;
  const names = (files) => steps(files).map((step) => step.name);
  for (const files of [['styles/site.css'], ['app/channel/page.module.css'], ['styles/site.css', 'public/images/a.webp']]) {
    assert.equal(names(files).includes('typecheck'), false, files.join());
    // 전체 test:node(약 20분)는 CI 와 critical 몫이다. 그 밖에는 관련 node 테스트만 돈다.
    assert.equal(names(files).includes('test:node'), false, files.join());
    assert.equal(steps(files).filter((step) => step.kind === 'node-related').length, 1, files.join());
  }
  for (const files of [['app/components/Button.tsx'], ['styles/site.css', 'app/components/Button.tsx'], ['styles/site.css', 'lib/payment/portone.ts']]) {
    assert.equal(names(files).includes('typecheck'), true, files.join());
  }
});

test('the full node suite runs exactly when the plan is critical', async () => {
  const { createVerificationPlan } = await load();
  for (const [files, options, full] of [
    [['app/components/Button.tsx'], {}, false],
    [['app/components/Button.tsx', 'config/sitemap-lastmod.json'], {}, false],
    [['app/components/Button.tsx'], { profile: 'ui' }, false],
    [['app/components/Button.tsx'], { forceCritical: true }, true],
    [['app/components/Button.tsx'], { profile: 'all' }, true],
    [['worker/routes/payments.js'], {}, true],
    [['lib/shared.ts'], {}, true],
    [['new-unclassified.xyz'], {}, true],
    [['__tests__/ui/example.test.mjs'], {}, true],
    [[], {}, true],
  ]) {
    const plan = createVerificationPlan(input(files), { scripts, ...options });
    assert.equal(plan.tier === 'critical', full, files.join());
    assert.equal(plan.steps.filter((step) => step.name === 'test:node').length, full ? 1 : 0, files.join());
    assert.equal(plan.steps.filter((step) => step.kind === 'node-related').length, full ? 0 : 1, files.join());
  }
  assert.equal(createVerificationPlan(input(['docs/a.md']), { scripts }).steps.some((step) => step.kind === 'node-related' || step.name === 'test:node'), false);
});

test('related node tests are the changed tests plus the tests that mention a changed source', async () => {
  const { relatedNodeTests, listNodeTestFiles, needlesFor } = await import('../../scripts/lib/related-node-tests.mjs');
  const bodies = {
    '__tests__/ui/a.test.mjs': "readFileSync('app/components/Button.tsx')",
    '__tests__/ui/b.test.mjs': "import x from '../../js/core/access-store.js'",
    '__tests__/ui/c.test.js': "const dir = 'app/destiny/'; require('../../src/features/thing')",
    '__tests__/ui/d.test.js': 'nothing relevant',
  };
  const options = { tests: Object.keys(bodies), read: (file) => bodies[file] };
  assert.deepEqual(relatedNodeTests(['app/components/Button.tsx'], options), ['__tests__/ui/a.test.mjs']);
  assert.deepEqual(relatedNodeTests(['public/js/core/access-store.js'], options), ['__tests__/ui/b.test.mjs']);
  assert.deepEqual(relatedNodeTests(['app/destiny/page.tsx', 'src/features/thing.ts'], options), ['__tests__/ui/c.test.js']);
  assert.deepEqual(relatedNodeTests(['__tests__/ui/d.test.js', 'app/components/Button.tsx'], options), ['__tests__/ui/a.test.mjs', '__tests__/ui/d.test.js']);
  assert.deepEqual(relatedNodeTests(['app/unmentioned/page.tsx'], options), []);
  // 흔한 이름(page·index)은 파일명만으로 고르지 않는다 — 경로와 폴더로만 고른다.
  assert.equal(needlesFor('app/x/page.tsx').includes('page.tsx'), false);
  const all = listNodeTestFiles();
  assert.ok(all.includes('__tests__/release/verification-plan.test.js'));
  assert.ok(all.length > 100);
  assert.throws(() => listNodeTestFiles(process.cwd(), ['__tests__/*/x.test.js']), /Unsupported/);
});

test('the node runner runs only the given files and refuses an empty list', async () => {
  const { mockTestInvocation } = await import('../../scripts/run-mock-tests.mjs');
  const { NODE_TEST_PATTERNS } = await import('../../scripts/lib/mock-test-config.mjs');
  assert.deepEqual(mockTestInvocation('node', [], {}, { files: ['__tests__/ui/a.test.mjs'] }).args, ['--test', '__tests__/ui/a.test.mjs']);
  assert.deepEqual(mockTestInvocation('node', [], {}).args, ['--test', ...NODE_TEST_PATTERNS]);
  assert.throws(() => mockTestInvocation('node', [], {}, { files: [] }), /non-empty/);
  assert.throws(() => mockTestInvocation('jest', [], {}, { files: ['a'] }), /non-empty/);
});

test('only a complete empty diff counts as nothing to verify', async () => {
  const { nothingToVerify } = await load();
  assert.equal(nothingToVerify(input([])), true);
  assert.equal(nothingToVerify(input([], false)), false);
  assert.equal(nothingToVerify(input(['docs/a.md'])), false);
  assert.equal(nothingToVerify({ ...input([]), hasDeletionOrRename: true }), false);
});

test('rename includes source and destination; deletion stays in risk input', async () => {
  const { parseNameStatus, createVerificationPlan } = await load();
  const files = parseNameStatus('R100\0worker/routes/payments.js\0docs/retired.md\0D\0app/hooks/usePaidResume.ts\0');
  assert.deepEqual(files, ['app/hooks/usePaidResume.ts', 'docs/retired.md', 'worker/routes/payments.js']);
  assert.equal(createVerificationPlan(input(files), { scripts }).tier, 'critical');
  assert.throws(() => parseNameStatus('R100\0old.js\0'), /destination/);
});

test('unsupported critical syntax blocks instead of dropping a guard', async () => {
  const { criticalSteps } = await load();
  assert.throws(() => criticalSteps({ 'check:critical': 'node unknown.js' }), /Unsupported/);
});

test('skip-build preserves critical Worker contract and static guards', async () => {
  const { createVerificationPlan } = await load();
  const plan = createVerificationPlan(input(['worker/routes/payments.js']), { scripts, skipBuild: true });
  assert.ok(plan.steps.some((step) => step.name === 'build:worker'));
  assert.ok(plan.steps.some((step) => step.name === 'test:node'));
  assert.ok(!plan.steps.some((step) => step.name === 'build:cf'));
});

test('git collector includes staged renames, deleted paths, untracked files and missing-base errors', async () => {
  const { collectChanges } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'cd-plan-'));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  try {
    git('init');
    writeFileSync(join(dir, 'before.js'), 'export const x = 1;\n');
    git('add', '.');
    git('-c', 'user.email=test@invalid', '-c', 'user.name=test', 'commit', '-m', 'fixture');
    git('mv', 'before.js', 'after.js');
    writeFileSync(join(dir, 'untracked.js'), 'new');
    // 안에 .git 이 있는 미추적 폴더는 별도 저장소라 변경 파일로 세지 않는다.
    mkdirSync(join(dir, 'nested'));
    spawnSync('git', ['init'], { cwd: join(dir, 'nested') });
    writeFileSync(join(dir, 'nested', 'skill.md'), 'other session');
    const changes = collectChanges({ root: dir, base: 'HEAD' });
    assert.equal(changes.complete, true);
    assert.deepEqual(changes.files, ['after.js', 'before.js', 'untracked.js']);
    assert.deepEqual(changes.embeddedRepos, ['nested/']);
    assert.equal(collectChanges({ root: dir, base: 'missing-base' }).complete, false);
    git('reset', '--hard', 'HEAD');
    rmSync(join(dir, 'before.js'));
    assert.ok(collectChanges({ root: dir, base: 'HEAD' }).files.includes('before.js'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('all expands CI guards and deduplicates static tests and critical checks', async () => {
  const { createVerificationPlan, expandCiGuards, ciGuardSteps } = await load();
  const workflow = { jobs: { guards: { steps: [
    { uses: 'actions/checkout@v4' }, { run: 'npm ci' },
    { run: 'npm run test:node\nnpm run verify:sitemap-drift\nnode scripts/i18n-check.mjs' },
    { run: 'npm run verify:public-mirror-fresh' },
  ] }, critical: { steps: [{ run: 'npm test' }] } } };
  const plan = expandCiGuards(createVerificationPlan(input(['styles/site.css']), { scripts, profile: 'all' }), workflow, scripts);
  assert.equal(plan.steps.filter((step) => step.name === 'test:node').length, 1);
  assert.equal(plan.steps.filter((step) => step.name === 'verify:sitemap-drift').length, 1);
  assert.ok(plan.steps.some((step) => step.kind === 'node' && step.file === 'scripts/i18n-check.mjs'));
  assert.ok(!plan.steps.some((step) => step.kind === 'ci-static-guards'));
  assert.ok(plan.steps.findIndex((step) => step.name === 'verify:public-mirror-fresh') < plan.steps.findIndex((step) => step.name === 'test:node'));
  assert.equal(plan.steps.filter((step) => step.name === 'verify:public-mirror-fresh').length, 1);
  for (const step of [{ run: 'echo ignored' }, { run: 'npm run test:node', if: 'false' }, { run: 'npm run missing-check' }]) {
    assert.throws(() => ciGuardSteps({ jobs: { guards: { steps: [step] } } }, scripts), /Unsupported/);
  }
  assert.throws(() => ciGuardSteps({ jobs: { guards: { steps: [{ run: 'npm ci' }] } } }, scripts), /no checks/);
});

test('smoke is omitted only when both full suites provably contain every target', async () => {
  const { fullSuitesCoverSmoke, createVerificationPlan } = await load();
  const jestConfig = { roots: ['<rootDir>/__tests__'], testPathIgnorePatterns: ['/__tests__/ui/'] };
  assert.equal(fullSuitesCoverSmoke(scripts, jestConfig), true);
  assert.equal(fullSuitesCoverSmoke({ ...scripts, 'test:jest': 'node scripts/run-mock-tests.mjs jest', 'test:node': 'node scripts/run-mock-tests.mjs node' }, jestConfig), true);
  for (const command of ['jest --runInBand --testEnvironment node', 'jest --testEnvironment node']) {
    assert.equal(fullSuitesCoverSmoke({ ...scripts, 'test:jest': command }, jestConfig), true);
  }
  assert.equal(fullSuitesCoverSmoke({ ...scripts, 'test:jest': 'jest --testEnvironment node __tests__/one.test.js' }, jestConfig), false);
  const plan = createVerificationPlan(input(['worker/routes/payments.js']), { scripts, jestConfig });
  assert.ok(!plan.steps.some((step) => step.name === 'smoke:core'));
  assert.ok(plan.steps.some((step) => step.name === 'test:jest'));
  assert.ok(plan.steps.some((step) => step.name === 'test:node'));
  assert.equal(fullSuitesCoverSmoke(scripts, { ...jestConfig, testPathIgnorePatterns: ['/__tests__/worker/'] }), false);
  assert.equal(fullSuitesCoverSmoke({ ...scripts, 'test:node': 'node --test other/*.js' }, jestConfig), false);
  assert.equal(fullSuitesCoverSmoke(scripts, undefined), false);
});

test('generic app deletion and rename escalate after reading real git statuses', async () => {
  const { collectChanges, createVerificationPlan } = await load();
  const { mkdirSync } = require('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'cd-plan-removal-'));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  try {
    git('init');
    mkdirSync(join(dir, 'app'));
    writeFileSync(join(dir, 'app/card.js'), 'export const card = 1;\n');
    git('add', '.');
    git('-c', 'user.email=test@invalid', '-c', 'user.name=test', 'commit', '-m', 'fixture');
    git('mv', 'app/card.js', 'app/panel.js');
    const renamed = collectChanges({ root: dir, base: 'HEAD' });
    assert.equal(renamed.hasDeletionOrRename, true);
    assert.deepEqual(renamed.deletedOrRenamedFiles, ['app/card.js', 'app/panel.js']);
    for (const changes of [renamed]) {
      const plan = createVerificationPlan(changes, { scripts });
      assert.equal(plan.tier, 'critical');
      assert.ok(plan.steps.some((step) => step.name === 'test:jest'));
      assert.deepEqual(plan.buildTargets, { frontend: true, worker: true });
    }
    git('reset', '--hard', 'HEAD');
    rmSync(join(dir, 'app/card.js'));
    const removed = collectChanges({ root: dir, base: 'HEAD' });
    assert.equal(removed.hasDeletionOrRename, true);
    assert.equal(createVerificationPlan(removed, { scripts }).tier, 'critical');
    git('add', '.');
    git('-c', 'user.email=test@invalid', '-c', 'user.name=test', 'commit', '-m', 'remove');
    assert.equal(createVerificationPlan(collectChanges({ root: dir, base: 'HEAD^', working: false }), { scripts }).tier, 'critical');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('all includes critical static checks, preserves flags, and excludes CI setup', async () => {
  const { createVerificationPlan, expandCiGuards } = await load();
  const workflow = { jobs: {
    guards: { steps: [{ run: 'npm run test:node' }] },
    critical: { steps: [
      { name: 'Setup Node', uses: 'actions/setup-node@v4' },
      { name: 'Install', if: "needs.classify.outputs.runs_critical == 'true'", run: 'npm ci' },
      { name: 'Notice', if: "needs.classify.outputs.runs_critical != 'true'", run: 'echo skipped' },
      { name: 'Tests', if: "needs.classify.outputs.runs_critical == 'true'", run: 'npm test' },
      { name: 'Static deployment contracts', if: "needs.classify.outputs.runs_critical == 'true'", env: { GITHUB_TOKEN: '${{ github.token }}' }, run: '# fixture-only checks\nnpm run verify:deploy-safe\nnpm run verify:deployed-sha -- --self-test\nnode scripts/apply-staging-noindex.mjs --self-test' },
    ] },
  } };
  const initial = createVerificationPlan(input(['styles/site.css']), { scripts, profile: 'all' });
  const plan = expandCiGuards(initial, workflow, scripts);
  assert.equal(plan.steps.filter((step) => step.name === 'test:node').length, 1);
  assert.equal(plan.steps.filter((step) => step.name === 'test:jest').length, 1);
  assert.ok(plan.steps.some((step) => step.name === 'verify:deployed-sha' && step.args[0] === '--self-test'));
  assert.ok(plan.steps.some((step) => step.file === 'scripts/apply-staging-noindex.mjs' && step.args[0] === '--self-test'));
  assert.equal(plan.ciExcludedSteps.length, 3);
  for (const run of ['npm run verify:deployed-sha', 'node scripts/apply-staging-noindex.mjs', 'npm run deploy:production']) {
    const unsafe = structuredClone(workflow);
    unsafe.jobs.critical.steps = [{ run }];
    assert.throws(() => expandCiGuards(initial, unsafe, scripts), /requires|Unsupported/);
  }
  const missing = structuredClone(workflow);
  delete missing.jobs.critical;
  assert.throws(() => expandCiGuards(initial, missing, scripts), /Missing CI critical/);
});
