import type { jsPDF as Pdf } from 'jspdf';
import { hasActionPlanContent, normalizeActionPlan } from '../consultation/action-plan.mjs';
import { drawGridTable, GRID_DEFAULT_PALETTE, type GridPalette } from './grid-table';
import { CONTENT_BOTTOM_MM, CONTENT_WIDTH_MM, MARGIN_X_MM, lineHeightMm } from './typeset-metrics';

// 공용 실천 블록의 PDF 판(2026-12-15). 화면 components/fortune/ActionPlanBlock.tsx 와 같은 데이터·같은 순서:
// 타고난 강점 막대 → 보완하면 좋은 점 막대(+도움이 되는 행동) → 시기별 실천표.
// 저장된 구조화 JSON 만 그린다. 그릴 것이 없으면 아무것도 그리지 않고 false.

type Writer = { readonly y: number; space: (mm: number) => void; newPage: () => void };
export type ActionPlanPdfLabels = { strengths: string; improvements: string; help: string; period: string; action: string; why: string };
export const ACTION_PLAN_PDF_LABELS: ActionPlanPdfLabels = {
  strengths: '타고난 강점', improvements: '보완하면 좋은 점', help: '이렇게 하면 도움이 돼요',
  period: '시기', action: '실천', why: '이유',
};

const LABEL_SIZE = 9.6;
const HEAD_SIZE = 10.5;
const BAR_MM = 2.6;
const VALUE_MM = 12;

function drawBars(pdf: Pdf, fontName: string, writer: Writer, title: string, bars: Array<{ label: string; score: number; extra?: string }>, fill: GridPalette['accent'], palette: GridPalette, extraLabel = '') {
  if (!bars.length) return;
  const line = lineHeightMm(LABEL_SIZE, 1.45);
  const head = lineHeightMm(HEAD_SIZE, 1.4);
  pdf.setFont(fontName, 'normal');
  const wrap = (text: string) => { pdf.setFontSize(LABEL_SIZE); return pdf.splitTextToSize(text, CONTENT_WIDTH_MM) as string[]; };
  const rowHeight = (bar: { extra?: string }) => line + BAR_MM + 2 + (bar.extra ? wrap(`${extraLabel}${bar.extra}`).length * line : 0) + 3;
  // 제목이 홀로 쪽 끝에 남지 않게 첫 막대와 함께 넘긴다.
  if (writer.y + head + rowHeight(bars[0]) > CONTENT_BOTTOM_MM) writer.newPage();
  pdf.setFontSize(HEAD_SIZE);
  pdf.setTextColor(...palette.accent);
  pdf.text(title, MARGIN_X_MM, writer.y + head * 0.78);
  writer.space(head + 1);
  for (const bar of bars) {
    if (writer.y + rowHeight(bar) > CONTENT_BOTTOM_MM) writer.newPage();
    const top = writer.y;
    pdf.setFontSize(LABEL_SIZE);
    pdf.setTextColor(...palette.ink);
    pdf.text((pdf.splitTextToSize(bar.label, CONTENT_WIDTH_MM - VALUE_MM) as string[])[0] || '', MARGIN_X_MM, top + line * 0.78);
    pdf.setTextColor(...palette.muted);
    pdf.text(String(bar.score), MARGIN_X_MM + CONTENT_WIDTH_MM, top + line * 0.78, { align: 'right' });
    const barTop = top + line + 0.6;
    pdf.setFillColor(...palette.wash);
    pdf.rect(MARGIN_X_MM, barTop, CONTENT_WIDTH_MM, BAR_MM, 'F');
    const width = (CONTENT_WIDTH_MM * bar.score) / 100;
    if (width > 0) { pdf.setFillColor(...fill); pdf.rect(MARGIN_X_MM, barTop, width, BAR_MM, 'F'); }
    writer.space(line + BAR_MM + 2);
    if (bar.extra) {
      pdf.setTextColor(...palette.muted);
      for (const text of wrap(`${extraLabel}${bar.extra}`)) { pdf.text(text, MARGIN_X_MM, writer.y + line * 0.78); writer.space(line); }
    }
    writer.space(3);
  }
  writer.space(2);
}

/**
 * 실천 블록을 그린다. 강점 막대는 palette.accent, 보완점 막대는 palette.muted 로 칠해 화면처럼 두 묶음을 제목과 색으로 나눈다.
 * @returns 무엇이든 그렸으면 true
 */
export function drawActionPlan(pdf: Pdf, fontName: string, writer: Writer, input: unknown, palette: GridPalette = GRID_DEFAULT_PALETTE, labels: Partial<ActionPlanPdfLabels> = {}): boolean {
  const plan = normalizeActionPlan(input);
  if (!hasActionPlanContent(plan)) return false;
  const copy = { ...ACTION_PLAN_PDF_LABELS, ...labels };
  drawBars(pdf, fontName, writer, copy.strengths, plan.strengths.map((bar) => ({ label: bar.label, score: bar.score, extra: bar.note })), palette.accent, palette);
  drawBars(pdf, fontName, writer, copy.improvements, plan.improvements.map((bar) => ({ label: bar.label, score: bar.score, extra: bar.help })), palette.muted, palette, `${copy.help} — `);
  if (plan.actionPlan.length) {
    drawGridTable(pdf, fontName, writer, {
      headers: [copy.period, copy.action, copy.why],
      rows: plan.actionPlan.map((row) => [row.period, row.action, row.why || '-']),
      firstColumnMm: 24,
      align: 'left',
    }, palette);
  }
  return true;
}
