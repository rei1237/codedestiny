// 자미 질문 화면이 자시(0시)·정각(0분)을 생시 미상처럼 빼던 결함(2026-12-17 2-5b). 새 요청부터 화면이 0을 그대로 보낸다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../../js/saju-engine.js', import.meta.url), 'utf8');
const body = source.match(/function _zwPromptClockPart\(values, max\) \{[\s\S]*?\n  \}\n/u)?.[0];
const clockPart = new Function(`${body}; return _zwPromptClockPart;`)();

test('0시·0분은 그대로, 빈 값은 다음 후보, 범위 밖은 버린다', () => {
  assert.equal(clockPart([0, 13], 23), 0);
  assert.equal(clockPart(['0', 13], 23), 0);
  assert.equal(clockPart(['', 13], 23), 13);
  assert.equal(clockPart([undefined, null], 23), undefined);
  assert.equal(clockPart([24], 23), undefined);
  assert.equal(clockPart([0], 59), 0);
});

test('질문 화면은 생시를 알 때만 이 함수를 쓰고, 생시 미상은 예전 값을 그대로 보낸다', () => {
  assert.match(source, /birthHour: unknownHour \? \(Number\(profileBirth\.hour \|\| birth\.hour \|\| 0\) \|\| undefined\) : _zwPromptClockPart\(\[profileBirth\.hour, birth\.hour\], 23\)/u);
  assert.match(source, /birthMinute: unknownHour \? \(Number\(profileBirth\.minute \|\| birth\.minute \|\| 0\) \|\| undefined\) : _zwPromptClockPart\(\[profileBirth\.minute, birth\.minute\], 59\)/u);
});
