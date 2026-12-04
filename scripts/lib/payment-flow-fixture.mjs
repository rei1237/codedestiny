import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mockTestInvocation } from "../run-mock-tests.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const accountSuites = [
  "payments-v2.pass-check",
  "payments-v2.moonstone",
  "yeongnyangi-moonstone-funding",
  "payments-v2.confirm-compat",
];
const catalogSuites = [
  ...accountSuites,
  "payments-v2.prepare-compat",
  "payments-v2.moonstone-discount",
  "payments-v2.neo-consultation",
  "yeoni-beauty-checkout",
  "pass-coverage-matrix",
  "free-fortune-no-new-charge",
  "legacy-coin-disabled.static",
];
const suites = { account: accountSuites, catalog: catalogSuites };
const scopes = {
  account: "합성 계정의 이용권 판정·소비, 월정석 원장, 단건 결제 확정·재시도",
  catalog: "현재 카탈로그의 상품별 합성 주문 준비·확정, 전용 주문 경로, 이용권·월정석과 과거 COIN 차감 차단",
};

// Only pass OS paths required by Node and Jest. Credentials, account selectors,
// inherited Node preloads and service configuration have no place in these fixtures.
const systemPaths = new Set(["PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "TMPDIR", "HOME", "USERPROFILE", "LOCALAPPDATA"]);
const databaseTargets = new Set([
  "MONGO_URI", "MONGODB_URI", "MONGO_URL", "MONGODB_URL", "DATABASE_URL",
  "MONGO_DB_NAME", "MONGODB_DB_NAME", "MONGO_NAME", "MONGODB_NAME", "DB_NAME",
]);

export function paymentFlowFixtureInvocation(scope, argv, inheritedEnv) {
  if (!Object.hasOwn(suites, scope)) throw new Error("알 수 없는 결제 검수 범위입니다.");
  if (argv.length) throw new Error("인자 없이 실행해 주세요. DB 주소·계정·프로필·잔액 지정은 지원하지 않습니다.");
  const entries = Object.entries(inheritedEnv);
  if (entries.some(([key, value]) => databaseTargets.has(key.toUpperCase()) && value?.trim())) {
    throw new Error("DB 연결 주소 또는 이름이 설정되어 있습니다. 해당 환경변수를 비운 뒤 메모리 검수를 실행해 주세요.");
  }
  const systemEnv = Object.fromEntries(entries.filter(([key]) => systemPaths.has(key.toUpperCase())));
  const files = suites[scope].map(name => `__tests__/worker/${name}.test.js`);
  return mockTestInvocation("jest", ["--runInBand", "--silent", "--runTestsByPath", ...files], {
    ...systemEnv,
    CD_MOCK_TESTS: "true",
    CD_MOCK_NETWORK_OFFLINE: "1",
  });
}

export function runPaymentFlowFixture(scope) {
  try {
    const argv = process.argv.slice(2);
    if (argv.length === 1 && argv[0] === "--help") {
      console.log(`${scopes[scope]}\n인자 없이 실행하면 메모리 DB와 모의 결제 응답을 사용합니다.`);
      return 0;
    }
    const { args, env } = paymentFlowFixtureInvocation(scope, argv, process.env);
    console.log(`[payment-fixture] ${scopes[scope]}`);
    const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: "inherit", windowsHide: true });
    if (result.error) throw result.error;
    return result.status ?? 1;
  } catch (error) {
    console.error(`[payment-fixture] ${error.message}`);
    return 1;
  }
}
