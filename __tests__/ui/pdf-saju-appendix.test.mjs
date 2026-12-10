import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

// 유료 결과 PDF 의 표·차트(2026-12-10 묶음 B): 저장된 결정적 값만 옮기고, 값이 없는 과거 기록은 표 없이 예전과 같게 출력한다.
const load = async (entry) => {
  const bundle = await build({entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external'});
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
};
const saju = await load('lib/pdf/saju-pillar-figure.ts');
const {typesetConsultationBook} = await load('lib/pdf/export-consultation-book-pdf.ts');
const {buildLoveSajuAppendix} = await load('app/love-secret-ai/result/love-report-overview.ts');
const {jsPDF} = await import('jspdf');
const fonts = {title: 'helvetica', body: 'helvetica'};

const lifeBookSaju = {yearPillar: '甲子', monthPillar: '병인', dayPillar: '무진', hourPillar: '', dayMaster: '무토', fiveElements: {wood: 2, fire: 1, earth: 3, metal: 0, water: 2}};

test('저장된 원국을 한글 간지 격자로 옮기고, 시주를 모르면 비워 둔다', () => {
  const data = saju.sajuPillarFigureData(lifeBookSaju);
  assert.deepEqual(data.table.headers, ['구분', '년주', '월주', '일주', '시주']);
  assert.deepEqual(data.table.rows[0], ['간지', '갑자', '병인', '무진', '시 미상']);
  assert.deepEqual(data.table.rows[1], ['천간', '갑 · 목', '병 · 화', '무 · 토', '시 미상']);
  assert.equal(data.table.rows[3][3], '일간');
  assert.match(data.caption, /시주는 비워/);
  assert.deepEqual(data.elements.map((row) => row.value), ['2', '1', '3', '0', '2']);
  // 신년운세 sajuProfile 모양(라벨 배열)도 같은 표가 된다.
  const profile = saju.sajuPillarFigureData({pillars: [{label: '년주', value: '갑자'}, {label: '월주', value: '병인'}, {label: '일주', value: '무진'}, {label: '시주', value: '미산출'}], strength: '신강'});
  assert.deepEqual(profile.table.rows[0], ['간지', '갑자', '병인', '무진', '시 미상']);
  assert.match(profile.caption, /신강/);
  assert.equal(profile.elements, null);
});

test('원국이 없거나 깨진 과거 기록은 표를 만들지 않는다', () => {
  for (const value of [null, undefined, {}, {yearPillar: '계산 제한'}, {pillars: []}, 'text', {yearPillar: '갑자', monthPillar: '병인'}]) {
    assert.equal(saju.sajuPillarFigureData(value), null);
    assert.deepEqual(saju.sajuChartFigures(value), []);
  }
  assert.equal(saju.sajuChartAppendix([]), null);
  assert.equal(saju.storedSajuOf({sajuResult: lifeBookSaju}), lifeBookSaju);
  assert.equal(saju.storedSajuOf({}), null);
  assert.equal(buildLoveSajuAppendix({reading: {}}, 'ko'), null);
  const love = buildLoveSajuAppendix({myInfo: {name: '민지'}, sajuSummary: {myChart: lifeBookSaju, partnerChart: {yearPillar: '을축', monthPillar: '정묘', dayPillar: '기사', hourPillar: '경오'}}}, 'ko');
  assert.deepEqual(love.figures.map((figure) => figure.title), ['민지 · 사주 원국표', '민지 · 오행 분포', '상대 · 사주 원국표']);
});

test('계산 근거 쪽은 본문 뒤 차례 마지막 줄로 들어가고, 없으면 조판이 그대로다', () => {
  const options = {title: 'Book', productLabel: 'Book', fileName: 'x.pdf', chapters: [{title: '첫 장', body: '본문입니다.'}, {title: '둘째 장', body: '본문입니다.'}]};
  const plain = typesetConsultationBook(new jsPDF('p', 'mm', 'a4'), fonts, options);
  const old = typesetConsultationBook(new jsPDF('p', 'mm', 'a4'), fonts, {...options, appendix: saju.sajuChartAppendix(saju.sajuChartFigures(null))});
  const withChart = typesetConsultationBook(new jsPDF('p', 'mm', 'a4'), fonts, {...options, appendix: saju.sajuChartAppendix(saju.sajuChartFigures(lifeBookSaju))});
  assert.deepEqual(old.destinations, plain.destinations);
  assert.equal(old.appendixFigures, 0);
  assert.equal(withChart.appendixFigures, 2);
  assert.equal(withChart.destinations.length, plain.destinations.length + 1);
  assert.ok(withChart.destinations.at(-1) > withChart.destinations.at(-2));
});
