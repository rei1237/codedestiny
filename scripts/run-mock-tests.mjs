import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NODE_TEST_PATTERNS, JEST_BASE_ARGS } from './lib/mock-test-config.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

// files 를 주면 node 모드는 전체 글롭 대신 그 파일만 돈다(check:fast 의 관련 테스트 실행). 빈 목록은 전체로 번지지 않게 막는다.
export function mockTestInvocation(mode, extraArgs = [], inherited = process.env, { files } = {}) {
  if (!['jest', 'node'].includes(mode)) throw new Error('Usage: node scripts/run-mock-tests.mjs <jest|node> [test arguments]');
  const concurrency = inherited.CD_NODE_TEST_CONCURRENCY;
  if (mode === 'node' && concurrency !== undefined && !/^[1-9]\d{0,2}$/.test(concurrency)) throw new Error('CD_NODE_TEST_CONCURRENCY must be a positive integer');
  const shard = inherited.CD_NODE_TEST_SHARD;
  if (mode === 'node' && shard !== undefined && !/^[1-9]\d?\/[1-9]\d?$/.test(shard)) throw new Error('CD_NODE_TEST_SHARD must look like 1/3');
  if (files !== undefined && (mode !== 'node' || !Array.isArray(files) || !files.length)) throw new Error('files must be a non-empty list for node mode');
  const guard = resolve(root, 'scripts/lib/mock-network-guard.cjs').replaceAll('\\', '/');
  return {
    args: mode === 'jest'
      ? [require.resolve('jest/bin/jest'), ...JEST_BASE_ARGS, ...extraArgs]
      : ['--test', ...(concurrency === undefined ? [] : [`--test-concurrency=${concurrency}`]), ...(shard === undefined ? [] : [`--test-shard=${shard}`]), ...(files ?? NODE_TEST_PATTERNS), ...extraArgs],
    env: {
      ...inherited,
      NODE_OPTIONS: `${inherited.NODE_OPTIONS || ''} --experimental-vm-modules --require="${guard}"`.trim(),
      LLM_DRY_RUN: 'true', WORKERS_AI_ENABLED: 'false', NEXT_TELEMETRY_DISABLED: '1',
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const mode = process.argv[2];
    const invocation = mockTestInvocation(mode, process.argv.slice(3), {
      ...process.env,
      ...(mode === 'jest' ? { CD_MOCK_TESTS: 'true' } : {}),
    });
    const result = spawnSync(process.execPath, invocation.args, {
      cwd: root, env: invocation.env, stdio: 'inherit', windowsHide: true,
    });
    if (result.error) console.error(result.error.message);
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
