import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 2026-12-18 회귀: answer-first 배치가 보관함 휴먼디자인 리포트의 바디그래프를 닫힌 근거 상자 맨 끝으로 보내
// "원래 신체 이미지가 보였는데 지금은 글만 나온다"는 제보가 왔다. 휴먼디자인은 그래프가 곧 결과다.
const read = file => fs.readFileSync(file, 'utf8');

test('보관함 휴먼디자인 기록은 바디그래프를 근거 상자 밖, 본문 앞에 펼쳐 둔다', () => {
  const reading = read('app/records/view/SavedServiceReading.tsx');
  const branch = reading.match(/if\(family==='human-design'\)\s*\{[\s\S]*?\n \}/)?.[0];
  assert.ok(branch, 'human-design 분기를 찾지 못했다');
  const graph = branch.indexOf('<SavedHumanDesignGraph'), folded = branch.indexOf('answerFirst(');
  assert.ok(graph > -1, '바디그래프 렌더가 빠졌다');
  assert.ok(folded > -1 && graph < folded, '바디그래프가 answerFirst(근거 상자) 앞에 있어야 한다');
  assert.doesNotMatch(branch.slice(folded), /SavedHumanDesignGraph|BodyGraph/, '바디그래프를 근거 상자 안에 다시 넣지 않는다');
});

test('기록 바디그래프 컴포넌트는 그래프만 그린다(숫자 표는 근거 상자 쪽)', () => {
  const charts = read('app/records/view/SavedCharts.tsx');
  const fn = charts.match(/export function SavedHumanDesignGraph[\s\S]*?\n\}/)?.[0];
  assert.ok(fn);
  assert.match(fn, /<BodyGraph\b/);
  assert.doesNotMatch(fn, /SavedFacts|<details|ResultReference/);
});

test('/human-design/ 결과와 리포트 도표는 BodyGraph 를 접지 않고 마운트한다', () => {
  const client = read('app/human-design/HumanDesignClient.tsx');
  assert.match(client, /className=\{styles\.resultGraph\}>\s*<BodyGraph chart=\{chart\}/);
  assert.doesNotMatch(client, /ResultReference|ANSWER_FIRST_LAYOUT_V1/);
  const figure = read('app/human-design/report/_components/ChartFigure.tsx');
  assert.match(figure, /mounted \? \(\s*<BodyGraph/);
  assert.doesNotMatch(figure, /<details|ResultReference/);
});
