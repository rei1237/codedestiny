import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deliveryBudgetIssues, timeoutAssignmentIssues } from '../../scripts/lib/ggul-delivery-budget-contract.mjs';
const good = { httpBudgetMs:78000, edgeDeadlineMs:100000, lockTtlMs:330000, queueBudgetMs:240000, queueLeaseMs:330000 };
test('HTTP budget stays short while every caller protects the queue lease', () => {
  assert.deepEqual(deliveryBudgetIssues(good), []);
  for (const mutation of [{httpBudgetMs:240000},{httpBudgetMs:90000},{httpBudgetMs:NaN},{httpBudgetMs:0},{edgeDeadlineMs:80000},{queueBudgetMs:330000},{queueLeaseMs:240000},{lockTtlMs:120000},{lockTtlMs:390000}]) assert.ok(deliveryBudgetIssues({...good,...mutation}).length,JSON.stringify(mutation));
});
const imports = "import { clampSyncLlmTimeoutMs } from '../lib/sync-llm-timeout.js';\nimport { ggulNativeTimeoutMs } from '../lib/ggul-native-delivery.js';\n";
test('HTTP clamp is required on every timeout assignment including the queue wrapper', () => {
  for (const expression of ['clampSyncLlmTimeoutMs(env.timeout)','ggulNativeTimeoutMs(env.timeout, clampSyncLlmTimeoutMs(env.timeout))','ggulNativeTimeoutMs(env.timeout, Math.min(45000, clampSyncLlmTimeoutMs(env.timeout)))']) assert.deepEqual(timeoutAssignmentIssues(imports+'const timeoutMs = '+expression+';', 'timeoutMs'),[]);
  for (const expression of ['240000','env.timeout','ggulNativeTimeoutMs(env.timeout, 240000)','ggulNativeTimeoutMs(clampSyncLlmTimeoutMs(env.timeout), env.timeout)','Math.max(240000, clampSyncLlmTimeoutMs(env.timeout))','true ? 240000 : clampSyncLlmTimeoutMs(env.timeout)']) assert.ok(timeoutAssignmentIssues(imports+'const timeoutMs = '+expression+';', 'timeoutMs').length,expression);
  const mixed=imports+'function a(){const timeoutMs=clampSyncLlmTimeoutMs(1);} function b(){const timeoutMs=240000;}';
  assert.ok(timeoutAssignmentIssues(mixed,'timeoutMs').length,'one safe declaration must not mask a second unsafe one');
  assert.ok(timeoutAssignmentIssues(imports+'// const timeoutMs = clampSyncLlmTimeoutMs(1);','timeoutMs').length,'comments cannot satisfy the contract');
  assert.ok(timeoutAssignmentIssues("import { clampSyncLlmTimeoutMs } from '../lib/sync-llm-timeout.js'; const timeoutMs=ggulNativeTimeoutMs(1,clampSyncLlmTimeoutMs(1));",'timeoutMs').length,'untrusted queue helper must fail');
});
test('actual Vedic and astrology queue declarations reject removed HTTP clamps', () => {
  for (const [file,variable] of [['vedic-ai','vedicTimeoutMs'],['astrology-ai','timeoutMs']]) {
    const source=readFileSync('worker/routes/'+file+'.js','utf8');
    assert.deepEqual(timeoutAssignmentIssues(source,variable),[]);
    const broken=source.replace(/const (vedicTimeoutMs|timeoutMs) = ggulNativeTimeoutMs[^;]+;/,'const $1 = ggulNativeTimeoutMs(env.timeout, 240000);');
    assert.notEqual(broken,source);assert.ok(timeoutAssignmentIssues(broken,variable).length);
  }
});
test('love group property is checked inside its real generator and rejects HTTP budget leakage', () => {
  const source=readFileSync('worker/routes/love-secret-ai.js','utf8'),options={functionName:'generateLoveSecretGroup',property:true};
  assert.deepEqual(timeoutAssignmentIssues(source,'timeoutMs',options),[]);
  const broken=source.replace('ggulNativeTimeoutMs(timeoutMs, clampSyncLlmTimeoutMs(timeoutMs))','ggulNativeTimeoutMs(timeoutMs, 240000)');
  assert.notEqual(broken,source);assert.ok(timeoutAssignmentIssues(broken,'timeoutMs',options).length);
  assert.ok(timeoutAssignmentIssues(source,'timeoutMs',{functionName:'missingGroup',property:true}).length);
});
