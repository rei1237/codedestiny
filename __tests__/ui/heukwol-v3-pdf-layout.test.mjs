import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import { buildHeukwolMockV3Report } from '../../scripts/fixtures/mock-heukwol-v3.mjs';
import { HEUKWOL_MOCK_PROFILE } from '../../scripts/fixtures/mock-heukwol.mjs';

const bundle = await build({ entryPoints: ['app/heukwol/v3/pdf-v3.ts'], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external' });
const { typesetHeukwolV3 } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

test('(i) 흑월 3판 PDF는 "다시 확인할 기준" 상자를 홀로 다음 쪽에 넘기지 않고, 파트 끝 반쪽 빈 쪽을 쌓지 않는다', async () => {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF('p', 'mm', 'a4');
  // 한글 줄바꿈 폭이 실제와 같아야 쪽 나눔을 잴 수 있어 화면과 같은 글꼴을 싣는다.
  pdf.addFileToVFS('NotoSansKR-report.ttf', fs.readFileSync('public/assets/fonts/heukwol/NotoSansKR-report.ttf').toString('base64'));
  pdf.addFont('NotoSansKR-report.ttf', 'CodeDestinyHeukwol', 'normal');
  const firstText = new Map();
  const text = pdf.text.bind(pdf);
  pdf.text = (value, ...rest) => {
    const page = pdf.getCurrentPageInfo().pageNumber;
    if (!firstText.has(page)) firstText.set(page, String(Array.isArray(value) ? value[0] : value));
    return text(value, ...rest);
  };
  const report = buildHeukwolMockV3Report({ id: 'pdf-layout', profile: HEUKWOL_MOCK_PROFILE, year: 2027, question: '내년에 지인과 디자인 일을 시작해도 될까요?' });
  const doc = typesetHeukwolV3(pdf, { title: 'CodeDestinyHeukwol', body: 'CodeDestinyHeukwol' }, report, { moon: null, yeoni: null, neo: null });
  const pages = doc.getNumberOfPages();
  const orphans = [...firstText].filter(([, first]) => first === '다시 확인할 기준').map(([page]) => page);
  assert.deepEqual(orphans, [], `기준 상자로 시작하는 쪽: ${orphans.join(', ')}`);
  for (let page = 1; page <= pages; page++) assert.ok(firstText.has(page), `${page}쪽이 비어 있다`);
  // 이전 조판은 같은 mock 으로 58쪽(파트마다 새 쪽 + 상자 단독 쪽)이었다.
  assert.ok(pages <= 52, `쪽수 ${pages}`);
});
