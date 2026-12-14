import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

// 유료 결과 PDF 의 표·차트(2026-12-10 묶음 B): 저장된 결정적 값만 옮기고, 값이 없는 과거 기록은 표 없이 예전과 같게 출력한다.
const load = async (entry) => {
  const bundle = await build({entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external'});
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
};
const {buildYeongnyangiReportPlan, readingChartVisual} = await load('lib/pdf/yeongnyangi-report-plan.ts');
const {typesetYeongnyangiReport} = await load('lib/pdf/export-yeongnyangi-report-pdf.ts');
const {jsPDF} = await import('jspdf');
const fonts = {title: 'helvetica', body: 'helvetica'};

const pillarGroup = (label, value) => ({id: label, label, chapterIds: [], items: [{label: '천간·지지', value}, {label: '천간 십성', value: '비견'}]});
const sajuChart = {domain: 'saju', title: '사주', source: '구매 당시 저장된 계산 근거', limitations: ['출생 시간 기준'], groups: [pillarGroup('시주', '경신'), pillarGroup('일주', '무진(戊辰)'), pillarGroup('월주', '병인'), pillarGroup('년주', '갑자'), {id: 'e', label: '오행 분포', chapterIds: [], items: [{label: '목', value: '2'}]}]};
const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const ziweiChart = {domain: 'ziwei', title: '자미두수', source: '', limitations: [], groups: BRANCHES.map((branch, index) => ({id: 'p' + index, label: index + '궁', chapterIds: [], items: [{label: '주성', value: '자미'}], ziwei: {name: ['명궁', '형제궁', '부처궁', '자녀궁', '재백궁', '질액궁', '천이궁', '노복궁', '관록궁', '전택궁', '복덕궁', '부모궁'][index], hanja: null, branch: index, body: index === 3, notes: [], stars: [{name: '자미', hanja: null, kind: 'main', grade: '묘', gradeHanja: null, basis: null, hua: index === 0 ? '화록' : undefined}]}}))};
const astrologyChart = {domain: 'astrology', title: '점성술', source: '', limitations: [], cusps: Array.from({length: 12}, (_, i) => i * 30 + 5), groups: ['태양', '달', '수성', '금성'].map((label, i) => ({id: label, label, chapterIds: [], longitude: i * 80 + 10, items: [{label: '별자리', value: '양자리'}]}))};

test('영냥이 계산 근거는 만세력 격자·12궁 명반·출생 차트 원을 싣고, 모양이 안 맞으면 예전 표만 남는다', async () => {
  const grid = readingChartVisual(sajuChart, 'ko');
  assert.equal(grid.kind, 'grid');
  assert.deepEqual(grid.table.headers, ['구분', '시주', '일주', '월주', '년주']);
  assert.deepEqual(grid.table.rows[0], ['천간·지지', '경신', '무진', '병인', '갑자']);
  assert.equal(readingChartVisual(ziweiChart).kind, 'ziwei');
  assert.equal(readingChartVisual(ziweiChart).palaces[0].stars[0], '자미 화록');
  assert.equal(readingChartVisual(astrologyChart).kind, 'wheel');
  assert.equal(readingChartVisual({...sajuChart, groups: sajuChart.groups.slice(1)}), null);
  assert.equal(readingChartVisual({...ziweiChart, groups: ziweiChart.groups.slice(1)}), null);
  assert.equal(readingChartVisual({...astrologyChart, cusps: [1, 2]}), null);
  assert.equal(readingChartVisual(sajuChart, 'en'), null);

  const row = {createdAt: '2026-12-10T00:00:00.000Z', product: {name: '오마카세', readingKind: 'fusion'}, manifest: [{id: 'a', title: '첫 장', part: '1부'}], chapters: [{chapterId: 'a', title: '첫 장', summary: '요약', blocks: [{id: 'b', title: '흐름', paragraphs: ['본문']}]}]};
  const plan = buildYeongnyangiReportPlan({...row, charts: [sajuChart, ziweiChart, astrologyChart]});
  const sajuBlocks = plan.find((chapter) => chapter.id === 'chart-saju').blocks;
  assert.equal(sajuBlocks[0].kind, 'grid');
  assert.ok(!sajuBlocks.some((block) => block.kind === 'heading' && ['시주', '일주', '월주', '년주'].includes(block.text)), '격자에 담긴 네 기둥 표는 다시 싣지 않는다');
  assert.ok(sajuBlocks.some((block) => block.text === '오행 분포'));
  assert.equal(plan.find((chapter) => chapter.id === 'chart-ziwei').blocks.filter((block) => block.kind === 'table').length, 12, '명반 아래 궁별 상세 표는 그대로');
  const old = buildYeongnyangiReportPlan({...row, charts: [{...sajuChart, groups: sajuChart.groups.slice(1)}]});
  assert.ok(!old.find((chapter) => chapter.id === 'chart-saju').blocks.some((block) => block.kind === 'grid'));

  const pdf = new jsPDF('p', 'mm', 'a4');
  await typesetYeongnyangiReport(pdf, fonts, {row: {...row, charts: [sajuChart, ziweiChart, astrologyChart]}, fileName: 'x.pdf'});
  await typesetYeongnyangiReport(new jsPDF('p', 'mm', 'a4'), fonts, {row, fileName: 'x.pdf'});
  assert.ok(pdf.getNumberOfPages() > 4);
});

test('2.1b: the closing chapter practice plan becomes one PDF block after its prose; chapters without it are unchanged', async () => {
  const practice = {strengths: [{label: '꾸준함', score: 120, note: '근거'}], improvements: [{label: '속도', score: 40, help: '쉬기'}], actionPlan: [{period: '이번 주', action: '목록 쓰기', why: ''}, {period: '', action: '빈 시기'}]};
  const row = {createdAt: '2026-12-15T00:00:00.000Z', product: {name: '고등어', readingKind: 'single'}, manifest: [{id: 'a', title: '첫 장', part: '1부'}, {id: 'b', title: '마감 장', part: '1부'}],
    chapters: [{chapterId: 'a', summary: '요약', blocks: [{id: 'x', title: '흐름', paragraphs: ['본문']}]}, {chapterId: 'b', summary: '마감', blocks: [{id: 'y', title: '행동', paragraphs: ['본문']}], practice}]};
  const [first, last] = buildYeongnyangiReportPlan(row);
  assert.ok(!first.blocks.some((block) => block.kind === 'practice'));
  const block = last.blocks.find((item) => item.kind === 'practice');
  assert.deepEqual(block.data, {actionPlan: [{period: '이번 주', action: '목록 쓰기', why: ''}], strengths: [{label: '꾸준함', score: 100, note: '근거'}], improvements: [{label: '속도', score: 40, help: '쉬기'}]});
  assert.equal(last.blocks.indexOf(block), last.blocks.length - 1);
  await typesetYeongnyangiReport(new jsPDF('p', 'mm', 'a4'), fonts, {row, fileName: 'x.pdf'});
});
