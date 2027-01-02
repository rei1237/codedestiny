const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const file = 'app/components/PaymentProcessingContext.tsx';
const source = fs.readFileSync(file, 'utf8');
const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(name) {
  let found;
  function visit(node) {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) && node.name?.getText(ast) === name) found = node;
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(found, name);
  return ts.isVariableDeclaration(found) ? `const ${found.getText(ast)};` : found.getText(ast);
}

test('취소 안내는 12개 언어에서 이전 제목·PG 메시지·실패 코드를 표시하지 않는다', () => {
  const cancellations = [];
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(ast) === 'cancelled') cancellations.push(node.initializer.getText(ast));
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(cancellations.length, 12);
  for (const [index, locale] of ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms'].entries()) {
    const localized = vm.runInNewContext('(' + cancellations[index] + ')');
    const ctx = vm.createContext({ PAID_GATE_COPY: { cancelled: localized }, resolvePaidGateLocalizedCopy: () => localized });
    vm.runInContext(ts.transpileModule(extract('resolvePaidGateCopy'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
    const result = ctx.resolvePaidGateCopy({ status: 'cancelled', title: '이용권 확인 실패', message: 'PG_RAW PAYMENT_CANCELLED' }, locale);
    assert.ok(result.title && result.message);
    assert.doesNotMatch(result.title + result.message, /PG_RAW|PAYMENT_CANCELLED|확인 실패/);
    if (locale === 'ko') assert.match(result.title, /결제를 취소했어요/);
  }
});

test('취소 시트는 캐릭터와 돌아가기만 보여 주고 결과 미확정일 때만 보관함을 제공한다', () => {
  const showPayAction = extract('showPayAction');
  assert.equal(vm.runInNewContext(showPayAction + '\nshowPayAction', { state: { status: 'cancelled' } }), false);
  const notice = fs.readFileSync('app/components/common/PaymentCancelledNotice.tsx', 'utf8');
  const css = fs.readFileSync('styles/payment-host.css', 'utf8');
  assert.match(notice, /step="cancelled"/);
  assert.match(css, /companion\/yeoni\.webp/);
  assert.match(css, /consult-motion-v1\/comfort\.webp/);
  assert.equal((notice.match(/<button\b/g) || []).length, 1);
  assert.match(notice, /onClick=\{onClose\}/);
  assert.doesNotMatch(notice, /href=|보관함|checkout|points/);
  assert.equal((source.match(/href=\{isYeongnyangi/g) || []).length, 1);
  assert.match(source, /showStageLibrary \? \(\s*<a href=/);
  for (const [state, expected] of [
    [{status: 'cancelled'}, true],
    [{status: 'noEntitlement', paymentStage: 'cancelled'}, true],
    [{status: 'paymentFailed', paymentStage: 'cancelled'}, true],
    [{status: 'error', paymentStage: 'paidPending'}, false],
    [{status: 'paymentFailed', paymentStage: 'unknown'}, false],
    [{status: 'paymentFailed', paymentStage: 'declined'}, false],
  ]) assert.equal(vm.runInNewContext(extract('showCancellation') + '\nshowCancellation', {state}), expected);
  assert.match(source, /state\.cost !== null && state\.status !== "cancelled"/);
});