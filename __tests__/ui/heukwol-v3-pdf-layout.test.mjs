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

const lum = rgb => { const [r, g, b] = rgb.map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('(ii) 2차 실호출 PDF 결함: 네오 이름·달 머리 상자만 쪽 끝에 남지 않고, 표지 배지는 한 열, 숨 돌릴 틈 막대·맺음 각주는 보인다', async () => {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF('p', 'mm', 'a4');
  pdf.addFileToVFS('NotoSansKR-report.ttf', fs.readFileSync('public/assets/fonts/heukwol/NotoSansKR-report.ttf').toString('base64'));
  pdf.addFont('NotoSansKR-report.ttf', 'CodeDestinyHeukwol', 'normal');
  const texts = new Map(), fills = [];
  let ink = [0, 0, 0], fillRgb = [0, 0, 0];
  const setText = pdf.setTextColor.bind(pdf), setFill = pdf.setFillColor.bind(pdf), text = pdf.text.bind(pdf), rect = pdf.rect.bind(pdf);
  pdf.setTextColor = (...rgb) => { ink = rgb; return setText(...rgb); };
  pdf.setFillColor = (...rgb) => { fillRgb = rgb; return setFill(...rgb); };
  pdf.rect = (...args) => { if (args[4] === 'F' && args[3] === 3) fills.push(fillRgb); return rect(...args); };
  pdf.text = (value, x, ...rest) => {
    const page = pdf.getCurrentPageInfo().pageNumber;
    if (!texts.has(page)) texts.set(page, []);
    texts.get(page).push({ text: String(Array.isArray(value) ? value[0] : value), x, ink });
    return text(value, x, ...rest);
  };
  const report = buildHeukwolMockV3Report({ id: 'pdf-layout-2', profile: HEUKWOL_MOCK_PROFILE, year: 2027, question: '내년에 지인과 디자인 일을 시작해도 될까요?' });
  const doc = typesetHeukwolV3(pdf, { title: 'CodeDestinyHeukwol', body: 'CodeDestinyHeukwol' }, report, { moon: null, yeoni: null, neo: null });
  const footer = t => t === '꿀꿀 운세 · 흑월의 경고' || /^\d+$/.test(t);
  for (const [page, list] of texts) {
    const body = list.filter(t => !footer(t.text)).map(t => t.text);
    const tail = body.slice(-2);
    const header = body.lastIndexOf(body.findLast(t => t.endsWith('한국 표준시')));
    if (header >= 0) assert.ok(body.slice(header).includes('흑월의 예고'), `${page}쪽이 달 머리 상자로 끝난다`);
    assert.ok(!tail.some(t => /^(?:네오의 대응|연이의 해석|지금 할 수 있는 일|흐름을 읽는 근거)$/.test(t)), `${page}쪽이 화자 이름으로 끝난다: ${tail.join(' / ')}`);
  }
  const badges = texts.get(1).filter(t => ['평이', '주의', '경계', '위험'].includes(t.text));
  assert.ok(badges.length >= 3);
  assert.equal(new Set(badges.map(t => t.x.toFixed(2))).size, 1, '표지 등급 배지 열이 어긋난다');
  const paper = [255, 253, 248];
  const breathers = fills.filter(rgb => contrast(rgb, paper) < 3);
  assert.deepEqual(breathers, [], '월 막대에 종이와 구분되지 않는 칸이 있다');
  const last = texts.get(doc.getNumberOfPages()).filter(t => !footer(t.text));
  for (const t of last) assert.ok(contrast(t.ink, paper) >= 4.5, `맺음 각주 대비 ${contrast(t.ink, paper).toFixed(2)}: ${t.text}`);
});
