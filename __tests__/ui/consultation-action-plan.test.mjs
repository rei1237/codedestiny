import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { build } from 'esbuild';
import { normalizeActionPlan } from '../../lib/consultation/action-plan.mjs';

// 공용 실천 블록: 데이터 정규화(lib/consultation/action-plan.mjs) · 화면(components/fortune/ActionPlanBlock.tsx) · PDF(lib/pdf/action-plan.ts).
const require = createRequire(import.meta.url);
const Module = require('node:module');
const sample = JSON.parse(readFileSync('lib/consultation/samples/canon-saju.json', 'utf8')).practice;
let loaded;
async function load() {
  if (loaded) return loaded;
  const contents = "export { default as ActionPlanBlock } from './components/fortune/ActionPlanBlock';export { drawActionPlan } from './lib/pdf/action-plan';";
  const bundle = await build({ stdin: { contents, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', alias: { '@': process.cwd() }, loader: { '.css': 'empty', '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom', 'jspdf'] });
  const mod = new Module(path.resolve('consultation-action-plan-tests.cjs'));
  mod.paths = Module._nodeModulePaths(process.cwd());
  mod._compile(bundle.outputFiles[0].text, mod.id);
  return (loaded = mod.exports);
}
async function render(props) {
  const { ActionPlanBlock } = await load();
  const React = require('react');
  return require('react-dom/server').renderToStaticMarkup(React.createElement(ActionPlanBlock, props));
}

test('normalization clamps scores, drops unusable rows and caps the counts instead of rejecting', () => {
  const plan = normalizeActionPlan({
    strengths: [{ label: '추진력', score: 140 }, { label: '', score: 50 }, { label: '집중', score: 'x' }, { label: '끈기', score: '61.6' }],
    improvements: [{ label: '멈추기', score: -5, help: '  마감을   먼저 적어 봐  ' }],
    actionPlan: [{ period: '이번 주', action: '목록 쓰기' }, { period: '', action: '빈 시기' }, ...Array.from({ length: 20 }, (_, i) => ({ period: `${i + 1}주`, action: '산책' }))],
  });
  assert.deepEqual(plan.strengths, [{ label: '추진력', score: 100 }, { label: '끈기', score: 62 }]);
  assert.deepEqual(plan.improvements, [{ label: '멈추기', score: 0, help: '마감을 먼저 적어 봐' }]);
  assert.equal(plan.actionPlan.length, 12);
  assert.deepEqual(plan.actionPlan[0], { period: '이번 주', action: '목록 쓰기', why: '' });
});

test('the block renders labelled bars, the help line and one table row per period', async () => {
  const html = await render({ data: sample });
  for (const bar of [...sample.strengths, ...sample.improvements]) {
    assert.match(html, new RegExp(`${bar.label}</span><span[^>]*>${bar.score}</span>`));
    assert.match(html, new RegExp(`width:${bar.score}%`));
  }
  assert.equal((html.match(/이렇게 하면 도움이 돼요/g) || []).length, sample.improvements.length);
  assert.equal((html.match(/<th scope="row"/g) || []).length, sample.actionPlan.length);
  assert.match(html, /<caption[^>]*>실천표<\/caption>/);
  assert.match(html, /data-tone="garden"/);
  assert.match(await render({ data: sample, tone: 'night', labels: { title: '영냥이의 처방' } }), /data-tone="night" data-yn-night="".*영냥이의 처방/);
});

test('nothing renders when there is nothing to show', async () => {
  assert.equal(await render({ data: null }), '');
  assert.equal(await render({ data: { strengths: [{ label: '', score: 3 }], actionPlan: [] } }), '');
});

function fakePdf() {
  const texts = [];
  const rects = [];
  const pdf = {
    setFont() {}, setFontSize() {}, setTextColor() {}, setFillColor() {}, setDrawColor() {}, setLineWidth() {}, line() {},
    rect: (x, y, w, h, style) => rects.push({ x, y, w, h, style }),
    text: (text) => texts.push(String(text)),
    splitTextToSize: (text, width) => String(text).match(new RegExp(`.{1,${Math.max(4, Math.floor(width / 3))}}`, 'gu')) || [''],
  };
  const writer = { y: 30, pages: 1, space(mm) { this.y += mm; }, newPage() { this.pages += 1; this.y = 24; } };
  return { pdf, writer, texts, rects };
}

test('the PDF helper typesets the same bars and plan rows, and skips empty data', async () => {
  const { drawActionPlan } = await load();
  const { pdf, writer, texts, rects } = fakePdf();
  assert.equal(drawActionPlan(pdf, 'body', writer, sample), true);
  const all = texts.join(''); // 칸 안에서 줄바꿈된 조각은 이어서 그려지므로 붙여서 찾는다
  for (const label of ['타고난 강점', '보완하면 좋은 점', '시기', '실천', '이유', ...sample.strengths.map((bar) => bar.label), ...sample.actionPlan.map((row) => row.period)]) assert.ok(all.includes(label), label);
  const fills = rects.filter((rect) => rect.style === 'F');
  assert.ok(fills.some((rect) => Math.abs(rect.w - (166 * sample.strengths[0].score) / 100) < 0.01), 'bar width follows the score');
  const empty = fakePdf();
  assert.equal(drawActionPlan(empty.pdf, 'body', empty.writer, {}), false);
  assert.equal(empty.texts.length + empty.rects.length, 0);
});

test('every signature consultation draws the plan on its first result page, and life fortune keeps it in the PDF', () => {
  const pages = ['app/life-book-ai/result/LifeBookAiResultClient.tsx', 'app/premium-unlock/PremiumSalesContent.tsx', 'app/love-secret-ai/result/LoveSecretAiResultClient.tsx', 'app/new-year-ai-consultation/NewYearAiClient.tsx'];
  for (const file of pages) assert.match(readFileSync(file, 'utf8'), /<ActionPlanBlock data=\{\{ actionPlan/, file);
  // 인생 총운의 PDF 는 화면에서 data-pdf-section 조각만 캡처한다.
  assert.match(readFileSync(pages[1], 'utf8'), /data-pdf-section\s+className="[^"]*"\s*>\s*<ActionPlanBlock /);
});

test('the library pairs the plan ink and paper, so night text never lands on the light card', () => {
  assert.match(readFileSync('app/records/view/SavedServiceReading.tsx', 'utf8'), /<div className=\{styles\.planTable\}><ActionPlanBlock /);
  const css = readFileSync('app/records/view/saved-reading.module.css', 'utf8');
  for (const rule of ['.planTable > section', '.book .planTable > section']) {
    const body = css.split(`\n${rule} {`)[1]?.split('}')[0] || '';
    for (const token of ['--ap-ink', '--ap-muted', '--ap-head', '--ap-paper']) assert.ok(body.includes(`${token}: `), `${rule} ${token}`);
  }
});
