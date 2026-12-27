const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const root = path.resolve(__dirname, '../..');
const { jobs } = yaml.load(fs.readFileSync(path.join(root, '.github/workflows/paid-flow-gates.yml'), 'utf8'));

// 샤드 하나가 빠지면 그 몫의 테스트가 실패 없이 사라진다. 스위트는 npm test 를 건너뛰므로 여기가 유일한 관문이다.
test('paid flow test shards cover all of npm test', () => {
  const job = jobs['paid-flow-tests'];
  assert.equal(job.if, "needs.scope.outputs.run != 'false' && (needs.scope.outputs.runs_critical != 'true' || github.event_name == 'workflow_dispatch')");
  for (const suite of ['jest', 'node']) {
    const shards = job.strategy.matrix.include.filter((entry) => entry.suite === suite).map((entry) => entry.shard);
    assert.ok(shards.length > 0, suite);
    assert.deepEqual(shards, shards.map((_, index) => `${index + 1}/${shards.length}`), suite);
  }
  const step = (suite) => job.steps.find((entry) => entry.if === `matrix.suite == '${suite}'`);
  assert.equal(step('jest').run, 'npm run test:jest -- --shard=${{ matrix.shard }}');
  assert.equal(step('node').run, 'npm run test:node');
  assert.equal(step('node').env.CD_NODE_TEST_SHARD, '${{ matrix.shard }}');
});

test('the node runner puts the shard before the file patterns', async () => {
  const { mockTestInvocation } = await import('../../scripts/run-mock-tests.mjs');
  const { args } = mockTestInvocation('node', [], { CD_NODE_TEST_SHARD: '2/3' });
  assert.deepEqual(args.slice(0, 2), ['--test', '--test-shard=2/3']);
  assert.throws(() => mockTestInvocation('node', [], { CD_NODE_TEST_SHARD: 'all' }));
});
