const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { resolve } = require("node:path");
const { test } = require("node:test");

const runner = import("../../scripts/lib/payment-flow-fixture.mjs");
const systemEnv = Object.fromEntries(["SystemRoot", "TEMP", "TMP", "TMPDIR", "PATH"]
  .filter(key => process.env[key]).map(key => [key, process.env[key]]));
const scripts = {
  account: "verify-test-account-payment-flow.mjs",
  catalog: "verify-all-paid-services-payment-flow.mjs",
};

test("both commands reject database selectors and legacy account options before starting Jest", async () => {
  const { paymentFlowFixtureInvocation } = await runner;
  for (const [scope, filename] of Object.entries(scripts)) {
    for (const args of [["--email", "buyer@example.invalid"], ["--profileId", "fixture"],
      ["--points", "1"], ["--uri", "mongodb://db.invalid/example"], ["--live"]]) {
      assert.throws(() => paymentFlowFixtureInvocation(scope, args, {}), /인자 없이/);
    }
    for (const key of ["MONGO_URI", "MONGODB_URI", "MONGO_URL", "DATABASE_URL", "MONGO_DB_NAME", "MONGO_NAME", "MONGODB_DB_NAME"]) {
      assert.throws(() => paymentFlowFixtureInvocation(scope, [], { [key]: "fixture-only" }), /DB 연결/);
    }
    const file = resolve(__dirname, "../../scripts", filename);
    const { env } = paymentFlowFixtureInvocation(scope, [], systemEnv);
    // Both the old fallback order and a real local database must be rejected.
    const competingTargets = { MONGO_URI: "mongodb://127.0.0.1:9/local-fixture", MONGODB_URI: "mongodb+srv://db.invalid/fixture" };
    const probes = [
      { args: [], extraEnv: competingTargets, status: 1, expected: /DB 연결/ },
      { args: ["--email", "buyer@example.invalid"], extraEnv: {}, status: 1, expected: /인자 없이/ },
      // A successful preflight must pass through the test process's exit status.
      { args: [], extraEnv: {}, status: 23, expected: /합성/ },
    ];
    for (const { args, extraEnv, status, expected } of probes) {
      const probe = `
        import fs from 'node:fs';
        import childProcess from 'node:child_process';
        import { syncBuiltinESMExports } from 'node:module';
        import { pathToFileURL } from 'node:url';
        for (const method of ['existsSync', 'readFileSync', 'openSync']) {
          const original = fs[method];
          fs[method] = function (path, ...rest) {
            if (/(^|[\\\\/])\\.env(\\.|$)/i.test(String(path))) throw Error('UNEXPECTED_ENV_FILE');
            return original.call(this, path, ...rest);
          };
        }
        childProcess.spawnSync = () => ({ status: 23 });
        syncBuiltinESMExports();
        await import(pathToFileURL(process.argv[1]));
      `;
      const result = spawnSync(process.execPath, ["--input-type=module", "-e", probe, file, ...args],
        { env: { ...env, ...extraEnv }, encoding: "utf8", windowsHide: true, timeout: 10000 });
      assert.equal(result.status, status, result.stderr);
      assert.match(result.stderr + result.stdout, expected);
      if (status === 1) assert.equal(result.stdout, "");
      assert.doesNotMatch(result.stderr + result.stdout, /UNEXPECTED|db\.invalid|local-fixture|buyer@example/);
    }
  }
});

test("the test child only receives system paths, mock configuration and fixed suites", async () => {
  const { paymentFlowFixtureInvocation } = await runner;
  for (const scope of Object.keys(scripts)) {
    const { args, env } = paymentFlowFixtureInvocation(scope, [], {
      ...systemEnv, JWT_SECRET: "fixture-secret", PORTONE_API_SECRET: "fixture-secret",
      CD_PREVIEW_TEST_EMAIL: "buyer@example.invalid", NODE_OPTIONS: "--require=ambient.cjs",
    });
    assert.equal(env.JWT_SECRET, undefined);
    assert.equal(env.PORTONE_API_SECRET, undefined);
    assert.equal(env.CD_PREVIEW_TEST_EMAIL, undefined);
    assert.equal(env.CD_MOCK_NETWORK_OFFLINE, "1");
    assert.equal(env.CD_MOCK_TESTS, "true");
    assert.doesNotMatch(env.NODE_OPTIONS, /ambient/);
    assert.match(env.NODE_OPTIONS, /mock-network-guard/);
    assert.ok(args.includes("--runTestsByPath"));
    assert.equal(args.includes("__tests__/worker/payments-v2.prepare-compat.test.js"), scope === "catalog");
  }
});

test("memory payment fixtures cannot open a local socket, resolve DNS or fetch a provider", async () => {
  const { paymentFlowFixtureInvocation } = await runner;
  const { env } = paymentFlowFixtureInvocation("account", [], systemEnv);
  const probe = `
    import assert from 'node:assert/strict';
    import net from 'node:net';
    import tls from 'node:tls';
    import dns from 'node:dns';
    assert.throws(() => net.connect(9, '127.0.0.1'), { code: 'MOCK_NETWORK_BLOCKED' });
    assert.throws(() => net.connect({ path: 'unused-payment-fixture-socket' }), { code: 'MOCK_NETWORK_BLOCKED' });
    assert.throws(() => tls.connect({ host: '::1', port: 9 }), { code: 'MOCK_NETWORK_BLOCKED' });
    assert.throws(() => dns.resolveSrv('_mongodb._tcp.db.invalid', () => {}), { code: 'MOCK_NETWORK_BLOCKED' });
    await assert.rejects(fetch('https://provider.invalid'), { code: 'MOCK_NETWORK_BLOCKED' });
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", probe],
    { env, encoding: "utf8", windowsHide: true, timeout: 10000 });
  assert.equal(result.status, 0, result.stderr);
});
