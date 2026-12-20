const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const root = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");

test("auth return path applies internal-only redirect guards", () => {
  const source = read("app/_lib/auth-return.js");
  assert.match(source, /!raw\.startsWith\("\/"\)/);
  assert.match(source, /raw\.startsWith\("\/\/"\)/);
  assert.match(source, /raw\.includes\("\\\\"\)/);
  assert.match(source, /parsed\.origin !== base/);
  assert.match(source, /AUTH_ROUTE_PREFIXES/);
});

test("auth return path blocks external and auth-loop targets when actually run", async () => {
  // 🔴 KG이니시스 보안 권고(2026-09-18) 리다이렉트 피싱 항목. 위 소스 검사만으로는 가드가 실제로 무는지 모른다.
  const { sanitizeAuthReturnPath, resolveAuthReturnPath } = await import(pathToFileURL(path.join(root, "app/_lib/auth-return.js")).href);
  for (const input of ["//evil.com", "/\\evil.com", "/\tevil.com", "/\u0000x", "https://evil.com/x", "javascript:alert(1)", "evil.com", "/login?next=/x", "/auth/cb", `/${"a".repeat(1200)}`]) {
    assert.equal(sanitizeAuthReturnPath(input), null, `must reject ${JSON.stringify(input).slice(0, 40)}`);
  }
  assert.equal(sanitizeAuthReturnPath("/yeongnyangi/../admin"), "/admin");
  assert.equal(sanitizeAuthReturnPath("/saju?tab=1#r"), "/saju?tab=1#r");
  assert.equal(resolveAuthReturnPath(new URLSearchParams({ returnTo: "//evil.com", next: "/points" })), "/points");
  assert.equal(resolveAuthReturnPath(new URLSearchParams({ returnTo: "https://evil.com", next: "/login", redirect: "/\\evil" })), "/");
});

test("only a validated same-origin Yeongnyangi PG return requires a fresh document", async () => {
  const { isYeongnyangiCheckoutReturn } = await import(pathToFileURL(path.join(root, "app/_lib/auth-return.js")).href);
  const params = new URLSearchParams({ featureKey: "yeongnyangi-saju-mackerel", requestId: "a".repeat(64), portone_redirect: "1", paymentId: "fixture-payment" });
  const target = "/checkout/?" + params;
  assert.equal(isYeongnyangiCheckoutReturn(target), true);
  for (const path of ["/", "/checkout/", "/checkout/other", "/login", "/admin/", "/points/", "//example.invalid/checkout/", "https://example.invalid/checkout/", "/\\example.invalid/checkout/"]) {
    assert.equal(isYeongnyangiCheckoutReturn(path === "/checkout/" ? path : path + "?" + params), false);
  }
  for (const key of params.keys()) {
    const partial = new URLSearchParams(params);
    partial.delete(key);
    assert.equal(isYeongnyangiCheckoutReturn("/checkout/?" + partial), false);
    assert.equal(isYeongnyangiCheckoutReturn(target + "&" + key + "=" + params.get(key)), false);
  }
  assert.equal(isYeongnyangiCheckoutReturn(target.replace("yeongnyangi-", "other-")), false);
  assert.equal(isYeongnyangiCheckoutReturn(target.replace("a".repeat(64), "invalid")), false);
  assert.equal(isYeongnyangiCheckoutReturn(target.replace("fixture-payment", "")), false);
});

test("shared auth shell keeps email and social login in one mobile-first surface", () => {
  const shell = read("app/components/auth/AuthShell.tsx");
  assert.match(shell, /type=\"email\"/);
  assert.match(shell, /autoComplete=\{isSignup \? \"new-password\" : \"current-password\"\}/);
  assert.match(shell, /\["kakao", "naver", "google"\]/);
  // 🔴 만 14세 확인은 체크박스가 아니라 생년이다(2026-08-25). 카카오는 로그인 폼이, 네이버는
  // 제공 항목이 그 확인을 대신하므로 그때만 칸이 숨는다 — 구글·이메일 가입에는 항상 남는다.
  assert.match(shell, /birthYear: birthYear.trim()/);
  assert.match(shell, /id="auth-birth-year"/);
  assert.match(shell, /needsBirthYear/);
  assert.doesNotMatch(shell, /ageAttested/);
  assert.match(shell, /min-h-\[100dvh\]/);
  // 가입 화면이 받는 것은 이름·이메일·비밀번호·휴대폰 번호·필수동의뿐이다.
  // 🔴 번호는 2026-08-19 부터 필수 입력이다 — 카카오 개인정보 동의항목 심사가 "자체 회원가입에서도
  // 전화번호를 수집할 것"을 요구한다. 생년월일은 예전과 같이 여기서 받지 않는다(운세 기능에서 받는다).
  assert.doesNotMatch(shell, /birthDate|birthTime|gender/);
  assert.match(shell, /id="auth-phone"/);
  assert.match(shell, /type="tel"/);
  // 🔴 번호 칸은 이메일 가입 전용이다(2026-08-25). 소셜은 공급자가 주거나 첫 결제에서 받는다.
  assert.match(shell, /isSignup && !ticket && <Field id="auth-phone"/);
  assert.doesNotMatch(shell, /socialPhoneProvided/);
});

test("password toggle label comes from locale copy, not English literals", () => {
  // 2026-12-07 Phase 5 금지어: 한국어 화면에 영어 "Show"/"Hide" 가 그대로 보였다. aria(showPassword·hidePassword)와 같은 구조의 로케일 키를 쓴다.
  const shell = read("app/components/auth/AuthShell.tsx");
  assert.doesNotMatch(shell, /\? "Hide" : "Show"/);
  assert.ok(shell.includes("{showPassword ? copy.passwordToggleHide : copy.passwordToggleShow}"));
  // EN + 11 locale blocks (ko ja zh-CN zh-TW vi hi es fr de nl ms) all carry both labels.
  assert.equal(shell.match(/passwordToggleShow: "[^"]+", passwordToggleHide: "[^"]+"/g)?.length, 12);
  assert.match(shell, /passwordToggleShow: "보기", passwordToggleHide: "숨기기"/);
});

test("web auth response does not expose bearer tokens and post-login bootstrap is bounded", () => {
  const workerAuth = read("worker/routes/auth.js");
  const authStore = read("app/_lib/auth-store.ts");
  assert.match(workerAuth, /\.\.\.\(isMobileAppAuthRequest\(request\) \? \{/);
  assert.match(authStore, /if \(state\.isLoggingIn\)/);
  assert.match(authStore, /if \(refreshInFlight\) return refreshInFlight/);
  assert.match(authStore, /refreshAccessState/);
  assert.match(authStore, /if \(accessStateSupported\) return/);
  assert.match(authStore, /export function hydrateAuthSuccessUser/);
  assert.match(authStore, /void syncPostLoginData\(expectedAuthMutationSeq\)/);
  assert.match(authStore, /status: "temporarilyOffline"/);
  assert.match(authStore, /status: "expired"/);
});

test("Resend secret sync is env-only and can target one key", () => {
  const emailScript = read("scripts/test-resend-email.mjs");
  const syncScript = read("scripts/sync-cloudflare-worker-secrets.mjs");
  assert.match(emailScript, /process\.env\.RESEND_API_KEY/);
  assert.doesNotMatch(emailScript, /re_[A-Za-z0-9]{20,}/);
  assert.match(syncScript, /--only-key=/);
  assert.match(syncScript, /normalizeEnvKey\(key\) === onlyKey/);
});
