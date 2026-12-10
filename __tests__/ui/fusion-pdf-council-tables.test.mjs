import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

// 유료 결과 PDF 의 표·차트(2026-12-10 묶음 B): 저장된 결정적 값만 옮기고, 값이 없는 과거 기록은 표 없이 예전과 같게 출력한다.
const load = async (entry) => {
  const bundle = await build({entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external'});
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
};
const {buildFusionReportPlan, councilEvidenceBlocks} = await load('lib/pdf/fusion-report-plan.js');

test('초융합 회의 장에 영역별 합의표·시기 근거 표를 싣고, 근거층이 없으면 예전 구성이다', () => {
  const evidence = {
    matrix: {domains: {relationship: {status: 'split', cells: {saju: 'agree', ziwei: 'conflict'}}, money: {status: 'none'}, timing: {status: 'resolved', cells: {saju: 'agree', tarot: 'neutral'}}}},
    timingRows: [{id: 't2', system: 'ziwei', kind: 'decade', label: '대한 관록궁', start: '2027', end: '2036'}, {id: 't1', system: 'saju', kind: 'daeun', label: '대운 갑자', start: null, end: null, precision: 'age', startAge: 32, endAge: 41, approximate: true}],
  };
  const blocks = councilEvidenceBlocks(evidence);
  const [matrix, timing] = blocks.filter((block) => block.kind === 'grid');
  assert.deepEqual(matrix.table.headers, ['영역', '사주', '자미두수', '베다', '숙요', '점성', '타로']);
  assert.deepEqual(matrix.table.rows.map((row) => row[0]), ['시기 · 합의', '관계 · 갈림']);
  assert.deepEqual(matrix.table.rows[1].slice(1, 4), ['같음', '반대', '근거 없음']);
  assert.deepEqual(timing.table.rows, [['사주', '대운 갑자', '32~41세 무렵'], ['자미두수', '대한 관록궁', '2027 – 2036']]);
  assert.deepEqual(councilEvidenceBlocks(undefined), []);
  assert.deepEqual(councilEvidenceBlocks({matrix: {domains: {money: {status: 'none'}}}}), []);

  const result = {integratedReading: {content: '통합'}, council: {turns: [{speaker: 'neo', line: '말'}], consensus: '결론'}};
  const council = (plan) => plan.find((chapter) => chapter.kicker === '마스터 회의').blocks;
  assert.ok(!council(buildFusionReportPlan(result)).some((block) => block.kind === 'grid'));
  assert.equal(council(buildFusionReportPlan({...result, councilEvidence: evidence})).filter((block) => block.kind === 'grid').length, 2);
});
