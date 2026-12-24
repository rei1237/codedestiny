import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { build } from 'esbuild';
import { buildResultSummary, hasResultSummary, hasSummaryCard, summaryToneOf } from '../../lib/consultation/result-summary.mjs';
import { trustRecordCopy } from '../../lib/marketing/trust-record.mjs';

// 결과 맨 위 요약: 유도(lib/consultation/result-summary.mjs) · 화면(components/fortune/ResultSummaryHeader.tsx).
// 저장된 필드만 쓰고, 없는 조각은 그리지 않는다.
const require = createRequire(import.meta.url);
const Module = require('node:module');
let loaded;
async function load() {
  if (loaded) return loaded;
  const stubs = {
    'next/link': 'import React from "react"; export default ({ href, prefetch, children, ...props }) => React.createElement("a", { href, ...props }, children);',
    'useT': 'export const useLocale = () => globalThis.__summaryLocale || "ko"; export const useTPick = () => (key, current) => current;',
  };
  const bundle = await build({
    stdin: { contents: "export { default as ResultSummaryHeader } from './components/fortune/ResultSummaryHeader';", resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', alias: { '@': process.cwd() },
    loader: { '.css': 'empty', '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'],
    plugins: [{ name: 'stubs', setup(b) {
      b.onResolve({ filter: /^next\/link$|\/lib\/i18n\/useT$/ }, (args) => ({ path: args.path === 'next/link' ? 'next/link' : 'useT', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => ({ contents: stubs[args.path], loader: 'js', resolveDir: process.cwd() }));
    } }],
  });
  const mod = new Module(path.resolve('result-summary-tests.cjs'));
  mod.paths = Module._nodeModulePaths(process.cwd());
  mod._compile(bundle.outputFiles[0].text, mod.id);
  return (loaded = mod.exports);
}
async function render(props, locale = 'ko') {
  const { ResultSummaryHeader } = await load();
  globalThis.__summaryLocale = locale;
  const React = require('react');
  return require('react-dom/server').renderToStaticMarkup(React.createElement(ResultSummaryHeader, props));
}

const newYear = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, timing: i === 3 || i === 8 ? '기회' : i === 6 ? '주의' : '정비' }));

test('an old or empty record yields an empty summary and no markup', async () => {
  for (const input of [undefined, null, {}, { keywords: 'x', months: 'y', good: {}, actionPlan: [{ period: '', action: '' }], actions: [''] }]) {
    const summary = buildResultSummary(input);
    assert.deepEqual(summary, { conclusion: '', keywords: [], good: [], caution: [], goodMonths: [], cautionMonths: [], action: null, timeline: [] });
    assert.equal(hasResultSummary(summary), false);
    assert.equal(await render({ summary }), '');
  }
});

test('stored tone words map to three tones and unknown words are dropped, not guessed', () => {
  assert.deepEqual(['기회', '최상', '좋음', '주의', '정비', '보통', '기회와 주의', '대박', '', null].map(summaryToneOf),
    ['good', 'good', 'good', 'caution', 'steady', 'steady', 'steady', null, null, null]);
  const { timeline } = buildResultSummary({ months: [{ month: '2027-01', grade: '최상' }, { monthLabel: '2월', grade: '주의' }, { month: 3, timing: '알 수 없음' }, { month: 13, timing: '기회' }, { month: 1, grade: '주의' }] });
  assert.deepEqual(timeline, [{ month: 1, tone: 'good' }, { month: 2, tone: 'caution' }]);
});

test('timing comes from stored lists first, then from the month tones', () => {
  const derived = buildResultSummary({ months: newYear });
  assert.deepEqual([derived.goodMonths, derived.cautionMonths, derived.timeline.length], [[4, 9], [7], 12]);
  const stored = buildResultSummary({ good: ['9월 — 용신 수가 닿는 달', '9월 — 용신 수가 닿는 달', ' '], caution: ['8월 — 공망이 겹치는 달'], months: newYear });
  assert.deepEqual([stored.good, stored.caution], [['9월 — 용신 수가 닿는 달'], ['8월 — 공망이 겹치는 달']]);
});

test('keywords are trimmed, de-duplicated and capped at three; the action is the first stored row', () => {
  const summary = buildResultSummary({
    conclusion: '  지금은   서두르지 않는 편이 유리한 흐름입니다. ',
    keywords: [' 신중 ', '신중', '회복', 7, '확장', '넷째'],
    actionPlan: [{ period: '', action: '빈 시기' }, { period: '이번 주', action: '안부 연락 한 번', why: '속도를 늦추는 달' }],
    actions: ['쓰이지 않는 문장'],
  });
  assert.equal(summary.conclusion, '지금은 서두르지 않는 편이 유리한 흐름입니다.');
  assert.deepEqual(summary.keywords, ['신중', '회복', '7']);
  assert.deepEqual(summary.action, { period: '이번 주', text: '안부 연락 한 번' });
  assert.deepEqual(buildResultSummary({ actions: ['', '가벼운 안부 연락부터 시작하세요'] }).action, { period: '', text: '가벼운 안부 연락부터 시작하세요' });
  assert.equal(hasSummaryCard(buildResultSummary({ keywords: ['신중'] })), false);
});

test('the header draws only the pieces it was given', async () => {
  const full = await render({ summary: buildResultSummary({ conclusion: '서두르지 않는 편이 유리합니다.', keywords: ['신중', '회복'], months: newYear, actionPlan: [{ period: '이번 주', action: '안부 연락 한 번' }] }), basis: true });
  for (const piece of ['한 줄 결론', '서두르지 않는 편이 유리합니다.', '<li>신중</li>', '좋은 시기', '4월 · 9월', '주의할 시기', '<dd>7월</dd>', '지금 할 일', '이번 주', '안부 연락 한 번', '달별 흐름']) assert.ok(full.includes(piece), piece);
  assert.equal((full.match(/data-tone="(good|caution|steady)"/g) || []).length, 12);

  const actionOnly = await render({ summary: buildResultSummary({ actionPlan: [{ period: '오늘', action: '산책 20분' }] }) });
  assert.ok(actionOnly.includes('산책 20분'));
  for (const absent of ['한 줄 결론', '좋은 시기', '주의할 시기', '달별 흐름', 'data-cd-result-basis']) assert.ok(!actionOnly.includes(absent), absent);
  // 달이 둘뿐이면 흐름 띠는 그리지 않고 시기만 적는다.
  const twoMonths = await render({ summary: buildResultSummary({ months: [{ monthLabel: '8월', grade: '주의' }, { monthLabel: '9월', grade: '좋음' }] }) });
  assert.ok(twoMonths.includes('<dd>9월</dd>') && !twoMonths.includes('달별 흐름'));
});

test('the basis line reads the trust-record canon, shows in Korean only and adds no new claim', async () => {
  const html = await render({ summary: buildResultSummary({}), basis: true });
  assert.ok(html.includes(trustRecordCopy.short) && html.includes(trustRecordCopy.link) && html.includes(`href="${trustRecordCopy.href}"`));
  assert.equal((html.match(/data-cd-result-basis/g) || []).length, 1);
  assert.equal(await render({ summary: buildResultSummary({}), basis: true }, 'en'), '');
  const source = readFileSync('components/fortune/ResultSummaryHeader.tsx', 'utf8') + readFileSync('i18n/authored/resultSummary-01.json', 'utf8');
  assert.doesNotMatch(source, /대통령|적중|보장|100%|유일|1위/);
  const english = await render({ summary: buildResultSummary({ months: newYear }) }, 'en');
  assert.ok(english.includes('Apr · Sep') && !/\d월/.test(english));
});

test('카드가 말한 좋은 달·주의할 달은 달 띠에서도 같은 뜻이다', () => {
  const summary = buildResultSummary({
    good: ['4월', '9월'],
    caution: ['7월'],
    months: [
      { month: 4, timing: '기회' },
      { month: 7, timing: '기회' },
      { month: 9, timing: '정비' },
      { month: 10, timing: '정비' },
    ],
  });
  assert.deepEqual(summary.timeline, [
    { month: 4, tone: 'good' },
    { month: 7, tone: 'caution' },
    { month: 9, tone: 'good' },
    { month: 10, tone: 'steady' },
  ]);
});
