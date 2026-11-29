const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync('js/saju-engine.js', 'utf8');
const ast = ts.createSourceFile('saju.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
const node = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === '_requestSajuQuestionPrompt');
function setup(stored = true) {
  const calls = [], facts = { dayMaster: 'original' };
  const ctx = { _sajuPromptBuildCurrentRequestNonce: () => 'same-key', _sajuPromptResolveProfileId: () => 'profile',
    _buildSajuAIPromptPayload: () => ({ ...facts }), _sajuPromptActiveCalibration: { answers: ['original'] },
    _sajuPromptApiUrls: p => [p], _SE_SAJU_AI_RESUME_KIND: 'saju',
    _cdAIPromptRequestJson: async (url, init) => { calls.push({ action: 'prepare', url, body: JSON.parse(init.body) }); return { ok: stored, payload: { ok: stored } }; },
    _cdAIPromptFailureResult: () => ({ ok: false }),
    _cdAIPromptGate: async input => { calls.push({ action: 'gate', requestId: input.requestId }); facts.dayMaster = 'changed-during-checkout'; return { ok: true }; },
    _cdAIPromptGateEvidence: () => ({ requestId: 'saju-ai-prompt:same-key' }),
    _sajuPromptPostWithPaidEvidence: async (_nonce, _question, _privacy, _domain, evidence, options) => { calls.push({ action: 'start', evidence, original: options.preparedBody }); return { ok: true }; },
  };
  vm.createContext(ctx); vm.runInContext(node.getText(ast), ctx);
  return { calls, run: options => ctx._requestSajuQuestionPrompt('원래 상담 질문', {}, 'love', options) };
}
test('saju stores the exact original input before checkout and keeps it through checkout edits', async () => {
  const h = setup(); await h.run();
  assert.deepEqual(h.calls.map(c => c.action), ['prepare', 'gate', 'start']);
  assert.equal(h.calls[0].body.requestId, h.calls[1].requestId);
  assert.equal(h.calls[2].original.sajuResult.dayMaster, 'original');
  assert.equal(h.calls[2].original.question, '원래 상담 질문');
});
test('saju never opens checkout after unconfirmed input storage', async () => {
  const h = setup(false); assert.equal((await h.run()).ok, false);
  assert.deepEqual(h.calls.map(c => c.action), ['prepare']);
});
test('existing paid saju reuses evidence without a new prepare or checkout', async () => {
  const h = setup(false); await h.run({ paidEvidence: { requestId: 'old-purchase' } });
  assert.deepEqual(h.calls.map(c => c.action), ['start']); assert.equal(h.calls[0].evidence.requestId, 'old-purchase');
});
