// 단건 결제 리다이렉트 복귀(모바일·카카오페이 새 탭) 재개 — jsdom 실행 검증.
//
// 배경: 모바일은 모든 수단이 상위 창 리다이렉트로 돌아오고, 유일한 재개 코드가
// js/destiny-profile.js 의 _dpResumeDirectPaymentAfterRedirect 다. 2026-09-05 이전에는
//   (1) 대기 오버레이 mode 'confirm' 이 허용목록에 없어 조용히 안 떴고
//   (2) "콘텐츠를 여는 중" 문구를 띄우고는 아무것도 열지 않았고
//   (3) access-state 60초 스냅샷을 무효화하지 않아 방금 산 기능이 잠긴 채 보였고
//   (4) URL 에 PG 파라미터가 남아 새로고침마다 confirm 이 재실행됐고
//   (5) GRANT_PENDING(200+code) 을 "결제 완료"로 표시했다.
// 2026-09-06 에 (2) 를 실제로 고쳤다: 재개 서술자가 있으면 그 기능을 다시 열고, 없거나 실패하면
// 사라지는 완료 오버레이 대신 **지속 카드**(#cdDirectResumeCard)를 남긴다. 그래서 완료 표시가
// 오버레이 mode 'payment-complete' 로 나오는 경우는 "정말 무언가를 연 경우" 하나뿐이다.
// 정적 문자열 가드는 scripts/verify-direct-confirm-pending-recovery.mjs 가 맡고, 여기서는 실제로
// 실행해 호출 횟수·저장소·URL·이벤트를 잰다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const profileJs = fs.readFileSync(path.join(root, "js/destiny-profile.js"), "utf8");
const checkoutEntryJs = fs.readFileSync(path.join(root, "js/core/checkout-entry.js"), "utf8");
const nativeLangJs = fs.readFileSync(path.join(root, "js/cd-lang-native.js"), "utf8");

const RESUME_KEY = "cd_direct_payment_resume";

function jsonResponse(body, status) {
  const text = JSON.stringify(body);
  const code = status || 200;
  const res = {
    ok: code >= 200 && code < 300,
    status: code,
    headers: { get: (k) => (String(k).toLowerCase() === "content-type" ? "application/json" : null) },
    json: () => Promise.resolve(JSON.parse(text)),
    text: () => Promise.resolve(text),
  };
  res.clone = () => res;
  return res;
}

/**
 * dp 는 eval 시점에 resume 을 곧바로 시작하므로(__cdDirectPaymentResumeStarted) 케이스마다
 * 새 JSDOM 을 만든다. confirm 응답과 복귀 URL 만 케이스별로 바꾼다.
 */
function boot(options) {
  const opts = options || {};
  // jsdom 은 실제 이동 대신 "navigation" 미구현 오류를 낸다. 그것이 문서 재이동의 관측점이다.
  const navigations = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    if (/navigation/i.test(String(error && error.message))) navigations.push(String(error.message));
  });
  const dom = new JSDOM(
    '<!doctype html><html><body><main><a href="#" data-feature-key="neville-meditation">네빌 명상</a></main></body></html>',
    { url: opts.url, pretendToBeVisual: true, runScripts: "outside-only", virtualConsole },
  );
  const { window } = dom;
  // jsdom 이 비워 두는 브라우저 API 를 Node 전역으로 채운다(dp 의 fetch 폴백이 Headers 를 만든다).
  if (typeof window.Headers === "undefined") window.Headers = Headers;
  if (typeof window.AbortController === "undefined") window.AbortController = AbortController;
  if (typeof window.CSS === "undefined") window.CSS = { escape: (s) => String(s) };

  const calls = { status: [], confirm: [], pass: [], report: [], alert: [], overlay: [], refresh: 0, scroll: 0, events: [], navigations };
  window.Element.prototype.scrollIntoView = function () { calls.scroll += 1; };
  window.alert = (msg) => { calls.alert.push(String(msg)); };
  window._cdSetCoinGateOverlay = (open, message, mode) => { calls.overlay.push({ open: !!open, message: String(message || ""), mode: String(mode || "") }); };
  window.CodeDestinyUserAccessCache = {
    refreshUserAccessAfterPayment: () => { calls.refresh += 1; return Promise.resolve(); },
  };
  window.addEventListener("cd:direct-payment-resumed", (event) => { calls.events.push(event.detail); });
  window.fetch = (url, init) => {
    const target = String(url);
    if (/\/api\/payments\/orders\/[^/]+\/resume/.test(target)) {
      return Promise.resolve(jsonResponse({ ok: true, context: opts.serverContext || null }));
    }
    if (/\/api\/payments\/orders\/[^/]+$/.test(target)) {
      calls.status.push(target);
      return Promise.resolve(jsonResponse({ ok: true, order: opts.order || { status: 'paid' } }));
    }
    if (target.indexOf('/api/billing/coin-gate') >= 0) {
      calls.pass.push(JSON.parse(String(init.body)));
      return Promise.resolve(opts.passResponse ? opts.passResponse() : jsonResponse({ ok: true, data: { consume: { ok: true, requestId: 'original-attempt' }, accessGrant: { ok: true, featureKey: 'tea' } } }));
    }
    if (target.indexOf("/api/billing/confirm") >= 0 || target.indexOf('/api/payments/subscription/confirm') >= 0) {
      calls.confirm.push({ url: target, body: JSON.parse(String((init && init.body) || "{}")) });
      return Promise.resolve(opts.confirmResponse ? opts.confirmResponse() : jsonResponse({ ok: true }));
    }
    if (target.indexOf("/api/payments/report-failure") >= 0) {
      calls.report.push(JSON.parse(String((init && init.body) || "{}")));
      return Promise.resolve(jsonResponse({ ok: true }));
    }
    return Promise.resolve(jsonResponse({ ok: true }));
  };

  if (opts.ticket !== null) {
    window.localStorage.setItem(RESUME_KEY, JSON.stringify(Object.assign({
      at: Date.now(),
      merchantUid: "ord_1",
      paymentMethod: "kakaopay",
      confirmBody: { featureKey: "neville-meditation", paymentMethod: "kakaopay", merchantUid: "ord_1" },
    }, opts.ticket || {})));
  }

  window.eval(checkoutEntryJs);
  assert.ok(window.__cdCheckoutEntry, "checkout-entry 가 window.__cdCheckoutEntry 로 등록되지 않았다");
  // 기능 스크립트는 dp 보다 먼저 로드될 수도, 나중일 수도 있다. 재개 핸들러 등록은 그 사이에 끼운다.
  if (typeof opts.beforeProfile === "function") opts.beforeProfile(window, calls);
  window.eval(profileJs);
  assert.equal(window.__cdDirectPaymentResumeStarted, true, "dp 가 복귀 재개를 시작하지 않았다");
  return { window, calls };
}

// resume 은 fetch → 파싱 → 후처리가 여러 마이크로/매크로태스크에 걸쳐 있다. 조건이 참이 될 때까지
// 짧게 기다리되 상한을 둬서 실패가 행으로 끝나지 않게 한다.
async function waitFor(predicate, label) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  assert.fail(`${label}: 1초 안에 조건이 참이 되지 않았다`);
}

function resumeCard(window) {
  return window.document.getElementById("cdDirectResumeCard");
}

for (const [status, title] of [
  ['retrying', '상담을 이어서 준비하고 있어요'],
  ['failed', '상담을 끝까지 만들지 못했어요'],
  ['refunding', '결제를 되돌리고 있어요'],
  ['refunded', '환불이 완료됐어요'],
]) {
  test(`재개 ${status} 보고 후 false: 상태 카드·보관함·영수증 보존과 리스너 해제`, async () => {
    const listeners = new Set();
    const { window, calls } = boot({
      url: 'https://code-destiny.com/new-year-ai-consultation/?portone_redirect=1&paymentId=ord_1',
      ticket: { resume: { kind: 'outcome-fixture', action: '', args: {} } },
      beforeProfile(win) {
        const add = win.addEventListener.bind(win), remove = win.removeEventListener.bind(win);
        win.addEventListener = (name, fn, ...rest) => { if (name === 'cd:paid-resume-outcome') listeners.add(fn); return add(name, fn, ...rest); };
        win.removeEventListener = (name, fn, ...rest) => { if (name === 'cd:paid-resume-outcome') listeners.delete(fn); return remove(name, fn, ...rest); };
        win.__cdCheckoutEntry.registerPaidResumeHandler('outcome-fixture', () => {
          assert.equal(listeners.size, 1, '핸들러 실행 전에 리스너 부착');
          win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'outcome-fixture', status: 'failed' } }));
          win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'outcome-fixture', status } }));
          win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'other-product', status: 'failed' } }));
          win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'outcome-fixture', status: 'unknown' } }));
          return false;
        });
      },
    });
    try {
      await waitFor(() => calls.events.length === 1 && resumeCard(window), '상태 카드');
      const card = resumeCard(window);
      assert.equal(card.querySelector('.cd-direct-resume-title').textContent, title);
      assert.doesNotMatch(card.textContent, /결제가 완료되었습니다|지금 열기/);
      assert.equal(card.querySelectorAll('a').length, 1);
      assert.equal(card.querySelector('a').getAttribute('href'), '/records/');
      assert.equal(card.querySelectorAll('button').length, 1, '닫기만 버튼이며 재생성 버튼 없음');
      assert.ok(window.localStorage.getItem(RESUME_KEY));
      assert.ok(window.__cdCheckoutEntry.peekPaidGrantReceipt({ featureKey: 'neville-meditation', contentKey: '', profileId: '' }));
      assert.equal(calls.events[0].resumed, false);
      assert.equal(calls.confirm.length, 1);
      assert.equal(listeners.size, 0, '완료 후 리스너 해제');
    } finally { window.close(); }
  });
}

test('신호 없이 상담 재개 실패: 성공 문구 없이 같은 주문과 영수증을 보존한다', async () => {
  const { window, calls } = boot({
    url: 'https://code-destiny.com/fusion-fortune/?portone_redirect=1&paymentId=ord_1',
    ticket: { confirmBody: { featureKey: 'fusion-fortune-consultation', requestId: 'paid-request', merchantUid: 'ord_1' }, resume: { kind: 'fusion-fortune-consultation', action: '', args: { requestId: 'paid-request' } } },
    beforeProfile(win) {
      win.__cdCheckoutEntry.registerPaidResumeHandler('fusion-fortune-consultation', () => false);
    },
  });
  try {
    await waitFor(() => calls.events.length === 1 && resumeCard(window), '미확정 카드');
    const card = resumeCard(window);
    assert.match(card.textContent, /결제는 확인됐지만 상담을 바로 열지 못했어요/);
    assert.doesNotMatch(card.textContent, /결제가 완료되었습니다|지금 열기|환불/);
    assert.equal(card.querySelector('.cd-direct-resume-open').textContent, '같은 주문 다시 확인하기');
    const receipt = () => window.__cdCheckoutEntry.peekPaidGrantReceipt({ featureKey: 'fusion-fortune-consultation', contentKey: '', profileId: '' });
    assert.ok(receipt());
    assert.ok(window.localStorage.getItem(RESUME_KEY));
    assert.equal(calls.confirm.length, 1);
    card.querySelector('.cd-direct-resume-open').click();
    await waitFor(() => calls.events.length === 2, '같은 주문 수동 확인');
    assert.equal(calls.confirm.length, 2);
    assert.deepEqual(calls.confirm[1], calls.confirm[0]);
    assert.ok(receipt());
  } finally { window.close(); }
});

test('다른 상품의 상태는 기존 false 복귀 카드를 바꾸지 않는다', async () => {
  const { window, calls } = boot({
    url: 'https://code-destiny.com/?portone_redirect=1&paymentId=ord_1',
    ticket: { resume: { kind: 'no-outcome', action: '', args: {} } },
    beforeProfile(win) {
      win.__cdCheckoutEntry.registerPaidResumeHandler('no-outcome', () => {
        win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'other', status: 'refunding' } }));
        return false;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, '기존 카드');
    assert.match(resumeCard(window).textContent, /결제가 완료되었습니다/);
    assert.ok(resumeCard(window).querySelector('.cd-direct-resume-open'));
  } finally { window.close(); }
});

for (const ending of ['completed', 'dismissed']) {
  test(`후속 상태는 같은 요청 카드만 갱신하며 ${ending} 이후 되살리지 않는다`, async () => {
    const { window, calls } = boot({
      url: 'https://code-destiny.com/fusion-fortune/?portone_redirect=1&paymentId=ord_1',
      ticket: { confirmBody: { featureKey: 'fusion-fortune-consultation', requestId: 'paid-request', merchantUid: 'ord_1' }, resume: { kind: 'fusion-fortune-consultation', action: '', args: { requestId: 'paid-request' } } },
      beforeProfile(win) {
        win.__cdCheckoutEntry.registerPaidResumeHandler('fusion-fortune-consultation', () => {
          win.dispatchEvent(new win.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'fusion-fortune-consultation', requestId: 'paid-request', status: 'retrying' } }));
          return false;
        });
      },
    });
    const report = (status, requestId = 'paid-request') => window.dispatchEvent(new window.CustomEvent('cd:paid-resume-outcome', { detail: { kind: 'fusion-fortune-consultation', requestId, status } }));
    try {
      await waitFor(() => calls.events.length === 1, '복귀 종료');
      report('failed', 'another-request');
      assert.match(resumeCard(window).textContent, /이어서 준비/);
      report('failed');
      assert.match(resumeCard(window).textContent, /끝까지 만들지 못했어요/);
      report('refunding');
      assert.match(resumeCard(window).textContent, /결제를 되돌리고/);
      report('refunded');
      assert.match(resumeCard(window).textContent, /환불이 완료됐어요/);
      assert.equal(calls.confirm.length, 1, '표시 갱신은 confirm 재호출 없음');
      assert.ok(window.__cdCheckoutEntry.peekPaidGrantReceipt({ featureKey: 'fusion-fortune-consultation', contentKey: '', profileId: '' }));
      if (ending === 'completed') report('completed');
      else resumeCard(window).querySelector('button').click();
      assert.equal(resumeCard(window), null);
      report('retrying');
      assert.equal(resumeCard(window), null);
    } finally { window.close(); }
  });
}

/* 🔴 "10분째 새로고침"(2026-11-05): 홈 셸에서 재개가 changeLanguage 를 부르면 문서가 다시 열려 재개가
   끊기고, 티켓이 남아 다음 문서가 같은 일을 반복했다. 실제 cd-lang-native 를 올려 재이동을 잰다. */
const HOME_RETURN_URL = "https://code-destiny.com/ggulggul/?portone_redirect=1&paymentId=ord_1";
const ATTEMPTS_KEY = "cd_direct_resume_attempts:ord_1";

function bootHomeReturn(locale, handler, extra) {
  return boot({
    url: HOME_RETURN_URL,
    ticket: { resume: { kind: "home-fixture", action: "", args: {}, locale } },
    beforeProfile(win, calls) {
      win.eval(nativeLangJs);
      win.__cdCheckoutEntry.registerPaidResumeHandler("home-fixture", () => handler(win, calls));
      if (extra) extra(win);
    },
  });
}

// cd-lang-native 의 재이동은 번역 적용(.finally) 뒤에 온다. 그 비동기까지 기다린 뒤 재이동 수를 잰다.
const settle = () => new Promise((r) => setTimeout(r, 150));

test("언어가 같은 홈 복귀는 문서를 다시 열지 않고 기능을 연 뒤 티켓을 지운다", async () => {
  let opened = 0;
  const { window, calls } = bootHomeReturn("ko", () => { opened += 1; return true; });
  try {
    await waitFor(() => opened === 1, "handler");
    await waitFor(() => !window.localStorage.getItem(RESUME_KEY), "ticket cleared");
    await settle();
    assert.deepEqual(calls.navigations, []);
    assert.equal(calls.confirm.length, 1);
    assert.equal(window.sessionStorage.getItem(ATTEMPTS_KEY), null, "성공하면 시도 기록을 지운다");
  } finally { window.close(); }
});

test("언어가 다른 홈 복귀는 이동 없이 언어를 복원하고 그 언어로 기능을 연다", async () => {
  const seen = [];
  const { window, calls } = bootHomeReturn("en", (win) => { seen.push(win.cdGetCurrentLanguage()); return true; });
  try {
    await waitFor(() => seen.length === 1, "handler");
    await settle();
    assert.deepEqual(seen, ["en"]);
    assert.deepEqual(calls.navigations, []);
    assert.equal(window.document.documentElement.getAttribute("data-cd-lang"), "en");
  } finally { window.close(); }
});

test("자동 재개 시도는 핸들러 실행 전에 기록된다 — 핸들러가 문서를 끊어도 횟수가 남는다", async () => {
  const recorded = [];
  const { window } = bootHomeReturn("ko", (win) => { recorded.push(win.sessionStorage.getItem(ATTEMPTS_KEY)); return false; });
  try {
    await waitFor(() => recorded.length === 1, "handler");
    assert.deepEqual(recorded, ["1"]);
  } finally { window.close(); }
});

test("같은 주문을 이미 두 번 자동 재개했으면 멈추고 카드만 띄우며, 지금 열기로 직접 열 수 있다", async () => {
  let opened = 0;
  const { window, calls } = bootHomeReturn("ko", () => { opened += 1; return true; }, (win) => {
    win.sessionStorage.setItem(ATTEMPTS_KEY, "2");
  });
  try {
    await waitFor(() => resumeCard(window), "card");
    assert.equal(opened, 0, "상한을 넘었는데 자동 재개했다");
    assert.ok(window.localStorage.getItem(RESUME_KEY), "지금 열기를 위해 티켓을 보존한다");
    assert.equal(calls.confirm.length, 1);
    resumeCard(window).querySelector(".cd-direct-resume-open").click();
    await waitFor(() => opened === 1, "user open");
    await waitFor(() => !window.localStorage.getItem(RESUME_KEY), "ticket cleared after open");
  } finally { window.close(); }
});

test('이용권 상점 복귀는 원래 상담의 서버 소비 증빙으로 같은 workflow를 실행한다', async () => {
  let executed = 0;
  const { window, calls } = boot({
    url: 'https://code-destiny.com/fortune-tea-house?paid_pass_resume=1&paymentId=pass-order',
    ticket: null,
    serverContext: { merchantUid: 'pass-order', originPath: '/fortune-tea-house', resume: { kind: 'tea-pass', action: '', args: { question: 'original' } }, gate: { featureKey: 'tea', requestId: 'original-attempt', cost: 50 }, confirmBody: { merchantUid: 'pass-order' } },
    beforeProfile(win) {
      win.__cdCheckoutEntry.registerPaidResumeHandler('tea-pass', (descriptor, grant) => {
        assert.equal(descriptor.args.question, 'original');
        assert.equal(grant.requestId, 'original-attempt');
        assert.equal(grant.payload.data.consume.ok, true);
        executed++;
        return true;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, 'pass workflow resume');
    assert.match(calls.confirm[0].url, /subscription\/confirm/);
    assert.equal(calls.pass.length, 1);
    assert.equal(calls.pass[0].paymentMode, 'MEMBERSHIP_PASS');
    assert.equal(executed, 1);
    assert.doesNotMatch(window.location.search, /paid_pass_resume/);
  } finally { window.close(); }
});

test('다른 탭 주문의 입력을 현재 승인에 붙이지 않는다', async () => {
  const { window, calls } = boot({
    url: 'https://code-destiny.com/?portone_redirect=1&paymentId=ord_2',
    ticket: { merchantUid: 'ord_1', confirmBody: { merchantUid: 'ord_1', requestId: 'wrong-attempt', featureKey: 'wrong-feature' } },
  });
  try {
    await waitFor(() => calls.events.length === 1, 'different order');
    assert.equal(calls.confirm[0].body.merchantUid, 'ord_2');
    assert.equal(calls.confirm[0].body.requestId, undefined);
    assert.ok(window.localStorage.getItem(RESUME_KEY), '다른 주문의 context를 지우지 않는다');
  } finally { window.close(); }
});

test('주문별 티켓은 다른 결제의 저장/완료로 덮어쓰거나 삭제하지 않는다', () => {
  const { window } = boot({ url: 'https://code-destiny.com/', ticket: null });
  try {
    const entry = window.__cdCheckoutEntry;
    entry.saveDirectPaymentResumeTicket({ merchantUid: 'a', resume: { kind: 'tea', action: '', args: { question: 'a' } } });
    entry.saveDirectPaymentResumeTicket({ merchantUid: 'b', resume: { kind: 'tea', action: '', args: { question: 'b' } } });
    assert.equal(entry.readDirectPaymentResumeTicket('a').resume.args.question, 'a');
    entry.clearDirectPaymentResumeTicket('a');
    assert.equal(entry.readDirectPaymentResumeTicket('a'), null);
    assert.equal(entry.readDirectPaymentResumeTicket('b').resume.args.question, 'b');
  } finally { window.close(); }
});

test("local/sessionStorage 없는 모바일 복귀는 서버 context 입력과 승인 증빙으로 실행한다", async () => {
  let received;
  const { window, calls } = boot({
    url: "https://code-destiny.com/fortune-tea-house?portone_redirect=1&paymentId=ord_2",
    ticket: null,
    serverContext: { merchantUid: 'ord_2', resume: { kind: 'tea-fixture', action: '', args: { cards: '[1,2,3]', question: 'saved question' } }, confirmBody: { featureKey: 'tea', requestId: 'same-attempt', merchantUid: 'ord_2' } },
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: 'tea' }),
    beforeProfile(win) {
      win.__cdCheckoutEntry.registerPaidResumeHandler('tea-fixture', (descriptor, grant) => { received = { descriptor, grant }; return true; });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, 'server resume');
    assert.equal(received.descriptor.args.question, 'saved question');
    assert.equal(received.grant.requestId, 'same-attempt');
    assert.equal(calls.confirm[0].body.merchantUid, 'ord_2');
    assert.equal(calls.events[0].resumed, true);
  } finally { window.close(); }
});

test("생성 실패 후 티켓·URL을 유지하고 같은 입력으로 다시 실행한다", async () => {
  let executions = 0;
  const { window, calls } = boot({
    url: 'https://code-destiny.com/?portone_redirect=1&paymentId=ord_1',
    ticket: { resume: { kind: 'retry-fixture', action: '', args: { question: 'original' } } },
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true }),
    beforeProfile(win) {
      win.__cdCheckoutEntry.registerPaidResumeHandler('retry-fixture', descriptor => {
        assert.equal(descriptor.args.question, 'original');
        return ++executions > 1;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, 'failed resume');
    assert.ok(window.localStorage.getItem(RESUME_KEY));
    assert.match(window.location.search, /portone_redirect/);
    resumeCard(window).querySelector('.cd-direct-resume-open').click();
    await waitFor(() => calls.events.length === 2, 'retried resume');
    assert.equal(executions, 2);
    assert.equal(calls.events[1].resumed, true);
    assert.equal(window.localStorage.getItem(RESUME_KEY), null);
    assert.equal(calls.confirm.every(call => call.body.merchantUid === 'ord_1'), true);
  } finally { window.close(); }
});

test("같은 문서의 중복 resume는 하나의 실행에 합류한다", async () => {
  const { window, calls } = boot({ url: 'https://code-destiny.com/', ticket: null });
  try {
    let executions = 0;
    window.__cdCheckoutEntry.registerPaidResumeHandler('duplicate-fixture', async () => { executions++; return true; });
    const descriptor = { kind: 'duplicate-fixture', action: '', args: {} };
    const proof = { merchantUid: 'same-order', requestId: 'same-attempt', payload: { ok: true } };
    const outcomes = await Promise.all(Array.from({ length: 4 }, () => window.__cdCheckoutEntry.runPaidResume(descriptor, proof)));
    assert.equal(outcomes.every(Boolean), true);
    assert.equal(executions, 1);
    assert.equal(calls.confirm.length, 0);
  } finally { window.close(); }
});

test("route unmount removes only its own handler and resume waits for the next screen", async () => {
  const { window } = boot({ url: 'https://code-destiny.com/', ticket: null });
  try {
    const api = window.__cdCheckoutEntry;
    const old = () => false;
    let executions = 0;
    const current = () => { executions++; return true; };
    api.registerPaidResumeHandler('route-return', old);
    assert.equal(api.unregisterPaidResumeHandler('route-return', old), true);
    const pending = api.runPaidResume({ kind: 'route-return', action: '', args: {} }, { merchantUid: 'route-order' });
    window.setTimeout(() => api.registerPaidResumeHandler('route-return', current), 20);
    assert.equal(await pending, true);
    assert.equal(executions, 1);
    assert.equal(api.unregisterPaidResumeHandler('route-return', old), false);
    assert.equal(await api.runPaidResume({ kind: 'route-return', action: '', args: {} }, { merchantUid: 'second-order' }), true);
    assert.equal(executions, 2);
  } finally { window.close(); }
});

test("승인 복귀(재개 서술자 없음): 미완료 티켓·URL 보존 → 지속 카드·카드 강조·이벤트", async () => {
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_1&transactionType=PAYMENT&txId=tx_1&keep=1#tab",
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: "neville-meditation" }),
  });
  try {
    await waitFor(() => calls.events.length === 1, "복귀 성공 이벤트");

    assert.equal(calls.confirm.length, 1, "confirm 은 정확히 1회");
    assert.equal(calls.confirm[0].body.merchantUid, "ord_1");
    assert.equal(calls.confirm[0].body.paymentId, "ord_1");
    assert.equal(calls.confirm[0].body.paymentMethod, "kakaopay", "티켓의 confirmBody 가 그대로 실린다");
    assert.equal(calls.refresh, 1, "access-state 60초 스냅샷 무효화는 1회");
    assert.equal(calls.alert.length, 0, "성공에 alert 없음");
    assert.ok(window.localStorage.getItem(RESUME_KEY), "실행하지 못한 주문의 티켓은 보존한다");

    const search = window.location.search;
    assert.match(search, /portone_redirect=1/, "다음 방문도 동일 승인 주문으로 복구한다");
    assert.match(search, /keep=1/, "무관한 쿼리는 보존한다");
    assert.equal(window.location.hash, "#tab", "해시를 보존한다");

    // 대기는 'unlock-saving'(3렌더러 공통 허용) 하나뿐이다. 🔴 아무것도 안 열었으므로 사라지는
    // 완료 오버레이를 띄우면 안 된다 — 그것이 "결제했는데 메인 화면만 보인다"의 절반이었다.
    const modes = calls.overlay.filter((c) => c.open).map((c) => c.mode);
    assert.deepEqual(modes, ["unlock-saving"], JSON.stringify(calls.overlay));
    assert.match(calls.overlay[0].message, /카카오페이/, "대기 문구에 수단 이름");
    assert.doesNotMatch(calls.overlay[0].message, /자동으로 돌아옵니다/, "복귀 단계에 '돌아옵니다' 문구 금지");

    // 대신 누르기 전까지 남는 카드가 뜬다.
    const card = resumeCard(window);
    assert.ok(card, "재개 서술자가 없으면 지속 카드가 남아야 한다");
    const desc = card.querySelector(".cd-direct-resume-desc").textContent;
    assert.match(desc, /카카오페이 결제가 확인되었습니다/);
    assert.match(desc, /추가 결제 없이/, "재클릭이 무료라는 사실이 사용자가 할 수 있는 유일한 행동이다");
    assert.doesNotMatch(desc, /여는 중/, "아무것도 안 열면서 '여는 중' 을 말하면 거짓 안내");
    assert.equal(card.querySelector(".cd-direct-resume-open"), null, "딥링크가 없으면 열기 버튼도 없다");
    assert.ok(card.querySelector(".cd-direct-resume-dismiss"), "닫기는 항상 있다");
    assert.equal(calls.events[0].resumed, false, "자동으로 연 것이 아니다");

    // 🔴 재과금 차단. 회당 결제 키는 서버 보유 목록에 안 남으므로, 못 연 채로 다시 누르면
    // 영수증이 없는 한 또 결제된다.
    assert.ok(
      window.__cdCheckoutEntry.peekPaidGrantReceipt({ featureKey: "neville-meditation", contentKey: "", profileId: "" }),
      "자동 재개가 없었으면 영수증은 남아 있어야 한다",
    );

    assert.equal(calls.scroll, 1, "결제한 카드로 스크롤");
    assert.equal(calls.events[0].featureKey, "neville-meditation");
    assert.equal(calls.events[0].paymentMethod, "kakaopay");
    assert.equal(calls.events[0].paymentId, "ord_1");
    assert.ok(calls.events[0].tile, "이벤트에 카드 노드가 실린다");
  } finally {
    window.close();
  }
});

test("GRANT_PENDING(200+code): 실패도 완료도 아니다 — 티켓·URL 유지, access 갱신 0회, alert 0회", async () => {
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_1",
    confirmResponse: () => jsonResponse({ code: "GRANT_PENDING", recoveryRequired: true, message: "결제는 승인되었고 반영을 기다리고 있어요.", pollUrl: "/api/billing/orders/ord_1" }),
  });
  try {
    await waitFor(() => calls.overlay.filter((c) => c.open && c.mode === "unlock-saving").length >= 2, "PENDING 안내 오버레이");

    assert.equal(calls.confirm.length, 1);
    assert.equal(calls.refresh, 0, "열람 권한이 아직 없으니 access 갱신을 부르지 않는다");
    assert.equal(calls.alert.length, 0, "PENDING 은 alert 로 닫지 않는다");
    assert.equal(calls.events.length, 0, "성공 이벤트 없음");
    assert.ok(window.localStorage.getItem(RESUME_KEY), "티켓을 남겨 새로고침이 멱등 재시도가 되게 한다");
    assert.match(window.location.search, /portone_redirect=1/, "URL 도 그대로 둔다");
    const pendingNotice = calls.overlay.filter((c) => c.open && c.mode === "unlock-saving").pop();
    assert.match(pendingNotice.message, /승인되었고 반영을 기다리고/, "서버 message 를 그대로 보여 준다");
    assert.equal(calls.overlay.some((c) => c.mode === "payment-complete"), false, "완료 스킨 금지");
  } finally {
    window.close();
  }
});

test("PG 거절 복귀(code 있음): confirm 0회, 수단 이름+문의 코드 카드, 티켓 회수, URL 정리, 실패 보고", async () => {
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_1&code=FAILURE_TYPE_PG_PROVIDER&message=PG_RAW_MESSAGE",
  });
  try {
    await waitFor(() => resumeCard(window), "실패 카드");

    assert.equal(calls.confirm.length, 0, "거절 복귀는 confirm 을 부르지 않는다");
    assert.equal(calls.refresh, 0);
    assert.equal(calls.alert.length, 0);
    assert.match(resumeCard(window).textContent, /결제가 완료되지 않았어요/);
    assert.match(resumeCard(window).textContent, /카카오페이 결제를 마치지 못했어요/);
    assert.doesNotMatch(resumeCard(window).textContent, /결제 상태를 확인/, "결제가 없었으니 보관함에서 결제 상태를 찾으라고 하지 않는다");
    assert.match(resumeCard(window).textContent, /다시 시도하거나 다른 결제 수단/);
    assert.match(resumeCard(window).textContent, /문의 코드: FAILURE_TYPE_PG_PROVIDER/, "코드는 고객 문의의 단서다");
    assert.doesNotMatch(resumeCard(window).textContent, /PG_RAW_MESSAGE/);
    assert.equal(resumeCard(window).querySelector('a').getAttribute('href'), '/records/');
    assert.equal(window.localStorage.getItem(RESUME_KEY), null, "승인 안 된 복귀는 티켓을 회수한다");
    assert.doesNotMatch(window.location.search, /portone_redirect|code=/, "새로고침마다 같은 alert 가 뜨지 않게 URL 을 정리한다");
    await waitFor(() => calls.report.length === 1, "report-failure");
    assert.equal(calls.report[0].code, "FAILURE_TYPE_PG_PROVIDER");
    assert.equal(calls.report[0].stage, "pg_redirect_return");
    assert.equal(calls.report[0].message, "PG_RAW_MESSAGE");
  } finally {
    window.close();
  }
});

for (const [path, image, greeting] of [
  ['/ggulggul/', '/assets/yeongnyangi/companion/yeoni.webp', '천천히 골라도 괜찮아요. 따뜻한 차 한 잔 준비해 둘게요.'],
  ['/yeongnyangi/fortune/', '/assets/yeongnyangi/consult-motion-v1/comfort.webp', '영냥이는 여기서 기다릴게요. 편할 때 다시 와요.'],
]) test(`PG 취소 복귀는 캐릭터 안내와 닫기만 제공한다 (${path})`, async () => {
  const { window, calls } = boot({
    url: `https://code-destiny.com${path}?portone_redirect=1&paymentId=ord_1&code=PAYMENT_CANCELLED&message=PG_RAW_MESSAGE`,
  });
  try {
    await waitFor(() => resumeCard(window), "취소 카드");
    const card = resumeCard(window);
    assert.equal(calls.alert.length, 0);
    assert.equal(calls.confirm.length, 0);
    assert.match(card.textContent, /결제를 취소했어요/);
    assert.equal(card.querySelector('.cd-direct-resume-desc').textContent, greeting);
    assert.equal(card.querySelector('img').getAttribute('src'), image);
    assert.doesNotMatch(card.textContent, /PAYMENT_CANCELLED|PG_RAW_MESSAGE|문의 코드|보관함/);
    assert.equal(card.querySelectorAll('a,button').length, 1);
    const dismiss = card.querySelector('.cd-direct-resume-dismiss');
    assert.equal(dismiss.textContent, '닫기');
    assert.equal(window.document.activeElement, dismiss);
    assert.equal(window.localStorage.getItem(RESUME_KEY), null);
    assert.doesNotMatch(window.location.search, /portone_redirect|code=/);
    await waitFor(() => calls.report.length === 1, "취소 보고 보존");
    assert.equal(calls.report[0].code, 'PAYMENT_CANCELLED');
    dismiss.click();
    assert.equal(resumeCard(window), null);
  } finally { window.close(); }
});

/* 조용한 티켓 폴백(2026-09-11). PG 카드창 안의 "간편결제(카카오페이 등)" 하위 흐름은 상위 프레임을
   redirectUrl 로 돌려보내지 못하고 끝나는 경우가 있다 — 쿼리 신호(portone_redirect=1)가 전혀 없는
   재진입이다. 살아있는 티켓만으로도 확정을 시도해야 하고, 확인 중 오버레이는 조용히 생략한다. */
test("쿼리 신호 없는 재진입도 유효한(60초 이상 지난) 티켓이 있으면 조용히 확정하고 콘텐츠를 연다", async () => {
  const handled = [];
  const { window, calls } = boot({
    url: "https://code-destiny.com/",
    ticket: {
      at: Date.now() - 61000,
      resume: { kind: "silent-fallback-fixture", action: "", args: { question: "silent" } },
    },
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: "neville-meditation" }),
    beforeProfile: (win) => {
      win.__cdCheckoutEntry.registerPaidResumeHandler("silent-fallback-fixture", (descriptor) => {
        handled.push(descriptor);
        return true;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, "조용한 폴백 복귀 이벤트");
    assert.equal(handled.length, 1, "핸들러는 정확히 1회");
    assert.equal(calls.confirm[0].body.merchantUid, "ord_1");
    assert.equal(calls.overlay.some((c) => c.mode === "unlock-saving"), false, "무관한 페이지라 확인 중 오버레이를 띄우지 않는다");
  } finally {
    window.close();
  }
});

test("쿼리 신호 없고 티켓이 60초 미만이면(결제창이 아직 열려 있을 수 있음) 이번 로드에서는 건드리지 않는다", async () => {
  const { window, calls } = boot({
    url: "https://code-destiny.com/",
    ticket: { at: Date.now() - 5000 },
  });
  try {
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(calls.confirm.length, 0, "방금 시작한 결제를 섣불리 확정하지 않는다");
    assert.equal(calls.events.length, 0);
    assert.ok(window.localStorage.getItem(RESUME_KEY), "티켓은 지우지 않고 다음 로드에 다시 시도한다");
  } finally {
    window.close();
  }
});

test("티켓 없는 새 탭 복귀: 쿼리 paymentId 만으로 confirm 하고 Generic 문구를 쓴다", async () => {
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_9",
    ticket: null,
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true }),
  });
  try {
    await waitFor(() => calls.events.length === 1, "복귀 성공 이벤트");
    assert.equal(calls.confirm.length, 1);
    assert.equal(calls.confirm[0].body.merchantUid, "ord_9");
    assert.equal(calls.refresh, 1);
    const card = resumeCard(window);
    assert.ok(card, "티켓이 없어도 완료 카드는 남는다");
    assert.match(
      card.querySelector(".cd-direct-resume-desc").textContent,
      /^결제가 확인되었습니다/,
      "수단을 모르면 Generic 판",
    );
    assert.equal(calls.overlay.some((c) => c.mode === "payment-complete"), false, "아무것도 안 열었다");
    assert.equal(calls.scroll, 0, "featureKey 를 모르니 카드 강조는 건너뛴다");
    assert.equal(calls.events[0].paymentMethod, "");
  } finally {
    window.close();
  }
});

// 나가는 절반. 위 재개가 성립하려면 결제 **전에** 서술자가 게이트까지 도달해 티켓에 실려야 한다.
// 타로 3종은 옵션 백 없는 축약형 window._cdCoinGatePerUse(cost, reason, cb, onCancel) 를 쓰므로,
// 이 래퍼가 resume 을 빠뜨리면 핸들러를 아무리 잘 등록해도 복귀 시 되살릴 것이 없다(홈으로 떨어진다).
test("_cdCoinGatePerUse 는 resume 서술자를 결제 게이트까지 그대로 넘긴다", async () => {
  const captured = [];
  const descriptor = { kind: "tarot-love-final", action: "openTarotLoveModal", args: { cards: "[]" } };
  const { window } = boot({
    url: "https://code-destiny.com/",
    ticket: null,
    beforeProfile: (win) => {
      win._cdOpenPaidServiceGate = function (options) {
        captured.push(options);
        return Promise.resolve({ status: "cancelled" });
      };
    },
  });
  try {
    window._cdCoinGatePerUse(50, "우리는 무슨 사이? 타로 리딩", () => {}, undefined, { resume: descriptor });
    await waitFor(() => captured.length === 1, "결제 게이트 호출");

    assert.deepEqual(captured[0].resume, descriptor, "resume 이 게이트 옵션에서 사라졌다");
    assert.equal(captured[0].featureKey, "tarot-love-relationship", "reason 으로 featureKey 가 해석된다");
  } finally {
    window.close();
  }
});

// 이번 변경의 본체. 결제 전에 남긴 서술자로 기능이 **스스로** 열리고, 그 대가로 영수증을 쓴다.
test("재개 서술자 + 등록된 핸들러: 기능이 스스로 열리고 영수증을 소비하며 지속 카드는 뜨지 않는다", async () => {
  const handled = [];
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_1",
    ticket: { resume: { kind: "sukuyo-compat", action: "openSukuyoModal", args: { y: "1990" } } },
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: "neville-meditation" }),
    beforeProfile: (win) => {
      win.__cdCheckoutEntry.registerPaidResumeHandler("sukuyo-compat", (descriptor) => {
        handled.push(descriptor);
        return true;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, "복귀 성공 이벤트");

    assert.equal(handled.length, 1, "핸들러는 정확히 1회");
    assert.equal(handled[0].args.y, "1990", "서술자의 args 가 그대로 전달된다");
    assert.equal(calls.events[0].resumed, true);
    assert.equal(resumeCard(window), null, "스스로 열었으면 '지금 열기' 카드는 필요 없다");
    assert.ok(calls.overlay.some((c) => c.open && c.mode === "payment-complete"), "실제로 열 때만 완료 오버레이");
    // 🔴 자동 개방이 곧 소비다. 안 쓰면 회당 결제 1회로 자동 개방 + 다음 클릭 무료가 되어 두 번 열린다.
    assert.equal(
      window.__cdCheckoutEntry.peekPaidGrantReceipt({ featureKey: "neville-meditation", contentKey: "", profileId: "" }),
      null,
      "재개에 성공했으면 영수증은 소비된다",
    );
  } finally {
    window.close();
  }
});

/* 계약 확장(2026-09-06). 재개 핸들러 중에는 화면을 열기만 하는 것이 아니라 **결제 증빙을 서버에 다시
   싣는** 것이 있다(AI 상담 프롬프트·인연 레이더 아카이브 쓰기). 증빙이 안 넘어오면 그쪽은 화면만 열리고
   서버 기록이 없어 다음에 또 결제된다 — 그래서 증빙 전달을 실행으로 고정한다. */
test("재개 핸들러는 서술자와 함께 결제 증빙(requestId·merchantUid·확정 응답)을 받는다", async () => {
  const received = [];
  const { window, calls } = boot({
    url: "https://code-destiny.com/?portone_redirect=1&paymentId=ord_1",
    ticket: {
      confirmBody: { featureKey: "sukuyo-past-life-reading", paymentMethod: "kakaopay", merchantUid: "ord_1", requestId: "req_9" },
      resume: { kind: "sukuyo-bond-report", action: "openSukuyoModal", args: { partnerDate: "1992-03-04" } },
    },
    confirmResponse: () => jsonResponse({
      ok: true,
      unlocked: true,
      featureKey: "sukuyo-past-life-reading",
      accessGrant: { featureKey: "sukuyo-past-life-reading", requestId: "req_9" },
    }),
    beforeProfile: (win) => {
      win.__cdCheckoutEntry.registerPaidResumeHandler("sukuyo-bond-report", (descriptor, grant) => {
        received.push({ descriptor, grant });
        return true;
      });
    },
  });
  try {
    await waitFor(() => calls.events.length === 1, "복귀 성공 이벤트");

    assert.equal(received.length, 1, "핸들러는 정확히 1회");
    const { grant } = received[0];
    assert.ok(grant, "증빙이 두 번째 인자로 넘어오지 않았다");
    assert.equal(grant.requestId, "req_9", "서버가 결제 문서를 찾는 열쇠가 그대로 실려야 한다");
    assert.equal(grant.merchantUid, "ord_1");
    assert.equal(grant.featureKey, "sukuyo-past-life-reading");
    // 인페이지 gateResult 와 같은 자리 — 기능 파일의 기존 증빙 조립기가 고칠 것 없이 읽는다.
    assert.equal(grant.payload.accessGrant.requestId, "req_9", "확정 응답이 payload 로 그대로 넘어와야 한다");
  } finally {
    window.close();
  }
});

/* 복귀 직후에는 언어 사전이 아직 없어 수단 라벨이 한글 폴백으로 온다. 영어 문구에 그대로 끼면
   "Confirming your 신용카드 · 간편결제 payment" 가 된다. */
const HANGUL = /[가-힣]/;
const englishReturn = (extra) => ({
  url: "https://code-destiny.com/en/?portone_redirect=1&paymentId=ord_1",
  ticket: { paymentMethod: "card_general" },
  confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: "neville-meditation" }),
  beforeProfile: (win) => {
    win.localStorage.setItem("cd_lang", "en");
    if (extra) extra(win);
  },
});

test("영어 복귀: 사전이 없으면 확인 중·완료 문구 모두 한글 라벨 없이 Generic 판을 쓴다", async () => {
  const { window, calls } = boot(englishReturn());
  try {
    await waitFor(() => calls.events.length === 1 && resumeCard(window), "복귀 카드");
    const confirming = calls.overlay.filter((entry) => entry.open).map((entry) => entry.message);
    assert.ok(confirming.length > 0, "확인 중 문구가 표시돼야 한다");
    assert.doesNotMatch(confirming.join(" "), HANGUL);
    assert.doesNotMatch(resumeCard(window).textContent, HANGUL);
  } finally { window.close(); }
});

test("영어 복귀: 문구를 만들 때 사전이 있으면 영어 수단 이름을 쓴다", async () => {
  const { window, calls } = boot(englishReturn((win) => {
    win.cdTranslate = (key, fallback) => (key === "payment.directModal.method.card" ? "Credit card · Easy pay" : fallback);
  }));
  try {
    await waitFor(() => calls.events.length === 1 && resumeCard(window), "복귀 카드");
    assert.match(resumeCard(window).textContent, /Credit card · Easy pay/);
    assert.doesNotMatch(resumeCard(window).textContent, HANGUL);
  } finally { window.close(); }
});

test("영어 영냥이 PG 취소 복귀에도 보관함과 한글을 표시하지 않는다", async () => {
  const { window } = boot(Object.assign(englishReturn(), {
    url: "https://code-destiny.com/yeongnyangi/fortune/?portone_redirect=1&paymentId=ord_1&code=PAYMENT_CANCELLED",
  }));
  try {
    await waitFor(() => resumeCard(window), "취소 카드");
    const card = resumeCard(window);
    assert.match(card.textContent, /Payment cancelled/);
    assert.doesNotMatch(card.textContent, HANGUL);
    assert.equal(card.querySelector('a'), null);
  } finally { window.close(); }
});

test("영어 실패 복귀: 카드 문구에도 한글 라벨이 없다", async () => {
  const { window, calls } = boot(Object.assign(englishReturn(), {
    url: "https://code-destiny.com/en/?portone_redirect=1&paymentId=ord_1&code=FAILURE_TYPE_PG",
  }));
  try {
    await waitFor(() => resumeCard(window), "실패 카드");
    assert.equal(calls.alert.length, 0);
    assert.doesNotMatch(resumeCard(window).textContent, HANGUL);
    assert.match(resumeCard(window).textContent, /Support code: FAILURE_TYPE_PG/);
  } finally { window.close(); }
});

test("한국어 복귀: 수단 이름을 그대로 보여 준다", async () => {
  const { window, calls } = boot({
    url: HOME_RETURN_URL,
    ticket: { paymentMethod: "card_general" },
    confirmResponse: () => jsonResponse({ ok: true, unlocked: true, featureKey: "neville-meditation" }),
  });
  try {
    await waitFor(() => calls.events.length === 1 && resumeCard(window), "복귀 카드");
    assert.match(resumeCard(window).textContent, /신용카드 · 간편결제 결제가 확인/);
  } finally { window.close(); }
});

// A long generator must not delay the handoff or receive another success screen after its result.
test('confirmed payment hands off before long generation and never reopens completion over the result', async () => {
  let finish, started = false;
  const pending = new Promise(resolve => { finish = resolve; });
  const {window, calls} = boot({
    url: 'https://code-destiny.com/neo-operation-room/?portone_redirect=1&paymentId=ord_1',
    ticket: {resume: {kind: 'long-generation', action: '', args: {requestId: 'original'}}},
    beforeProfile: win => win.__cdCheckoutEntry.registerPaidResumeHandler('long-generation', async () => {started = true; await pending; return true;}),
  });
  try {
    await waitFor(() => started, 'generation starts');
    assert.equal(calls.overlay.filter(c => c.open && c.mode === 'payment-complete').length, 1);
    assert.ok(window.localStorage.getItem(RESUME_KEY), 'keep the original recovery ticket until delivered');
    finish(); await waitFor(() => calls.events.length === 1, 'result delivered');
    assert.equal(calls.overlay.filter(c => c.open && c.mode === 'payment-complete').length, 1);
    assert.equal(window.localStorage.getItem(RESUME_KEY), null);
  } finally {finish(); window.close();}
});


test('new-tab pending grant recovers automatically even when both storage APIs reject writes', async () => {
  let confirmed = 0, opened = 0;
  const { window, calls } = boot({
    url: 'https://code-destiny.com/neo-operation-room/?portone_redirect=1&paymentId=ord_1', ticket: null,
    serverContext: { at: Date.now(), merchantUid: 'ord_1', confirmBody: { featureKey: 'neo-operation-room-consultation', requestId: 'original', merchantUid: 'ord_1' }, resume: { kind: 'pending-new-tab', action: '', args: { question: 'original question' } } },
    confirmResponse: () => jsonResponse(++confirmed === 1 ? { ok: true, code: 'GRANT_PENDING', recoveryRequired: true } : { ok: true, unlocked: true }),
    beforeProfile(win) {
      win.Storage.prototype.setItem = () => { throw new Error('storage blocked'); };
      const timer = win.setTimeout.bind(win);
      win.setTimeout = (fn, ms, ...args) => timer(fn, ms === 3000 ? 10 : ms, ...args);
      win.__cdCheckoutEntry.registerPaidResumeHandler('pending-new-tab', (descriptor, grant) => {
        assert.equal(descriptor.args.question, 'original question'); assert.equal(grant.requestId, 'original'); opened++; return true;
      });
    },
  });
  try {
    await waitFor(() => opened === 1, 'pending grant automatically resumed');
    await new Promise(r => setTimeout(r, 60));
    assert.equal(calls.confirm.length, 2); assert.equal(opened, 1);
    assert.equal(calls.alert.length, 0); assert.equal(resumeCard(window), null);
    assert.doesNotMatch(window.location.search, /paymentId/);
  } finally { window.close(); }
});

test('already-paid redirect verifies the original order instead of destroying recovery', async () => {
  let opened = 0;
  const { window, calls } = boot({ url: HOME_RETURN_URL + '&code=PAYMENT_ALREADY_PAID',
    ticket: { resume: { kind: 'duplicate-return', action: '', args: {} } },
    beforeProfile(win) { win.__cdCheckoutEntry.registerPaidResumeHandler('duplicate-return', () => { opened++; return true; }); },
  });
  try {
    await waitFor(() => opened === 1, 'duplicate return resumed');
    assert.equal(calls.confirm.length, 1); assert.equal(calls.alert.length, 0); assert.equal(calls.report.length, 0);
  } finally { window.close(); }
});

test('temporary confirmation failure retains input and retries the same paid order', async () => {
 let count=0,opened=0;
 const {window,calls}=boot({url:HOME_RETURN_URL,ticket:{resume:{kind:'transient-confirm',action:'',args:{question:'kept'}}},
  confirmResponse:()=>++count===1?jsonResponse({ok:false,code:'SERVICE_UNAVAILABLE'},503):jsonResponse({ok:true,unlocked:true}),
  beforeProfile(win){const timer=win.setTimeout.bind(win);win.setTimeout=(fn,ms,...args)=>timer(fn,ms===3000?10:ms,...args);win.__cdCheckoutEntry.registerPaidResumeHandler('transient-confirm',descriptor=>{assert.equal(descriptor.args.question,'kept');opened++;return true;});}
 });
 try{await waitFor(()=>opened===1,'transient confirmation recovered');assert.equal(calls.confirm.length,2);assert.equal(calls.alert.length,0);assert.equal(resumeCard(window),null);}finally{window.close();}
});
