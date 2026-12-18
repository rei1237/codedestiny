// 셸 자미 질문 AI 직접 경로(fortune.js handleZiweiAIPrompt)의 생시 규칙(3-2, 2-5c 남은 일).
// 이용권으로 바로 부른 새 요청은 이용권을 쓰기 전에 422 로 돌려보내고, 결제한 요청·이미 이용권을 쓴 요청은 그대로 잇는다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync('worker/routes/fortune.js', 'utf8');
const handler = source.slice(source.indexOf('async function handleZiweiAIPrompt('), source.indexOf('async function handleZiweiAIPrompt(') + 12000);

test('the unknown-hour rule runs after access is found and before anything is consumed', () => {
  const rule = handler.indexOf('chartResult?.user?.unknownHour === true');
  assert.ok(rule > 0, 'rule present');
  assert.ok(handler.indexOf('if (!preflightAccess)') < rule, 'after the payment check');
  assert.ok(rule < handler.indexOf('handlePigCoinConsume('), 'before the pass or coins are used');
  const line = handler.slice(rule, handler.indexOf('\n', rule));
  assert.match(line, /preflightAccess\.source === "pass_payload"/, 'only the not-yet-paid pass path');
  assert.match(line, /passReplayed !== true/, 'a replayed pass request finishes');
  assert.match(handler.slice(rule, rule + 400), /ZIWEI_BIRTH_TIME_REQUIRED_REASON, ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, 422/);
});

test('the pass evidence says whether this request already used the pass', () => {
  assert.match(source, /passReplayed: alreadyConsumed === true/);
});
