import type { jsPDF as Pdf } from 'jspdf';
import { CONTENT_BOTTOM_MM, CONTENT_WIDTH_MM, MARGIN_X_MM, lineHeightMm } from './typeset-metrics';

type RGB = readonly [number, number, number];
/** 쓰는 쪽(상담서 writer·책 writer)이 다르므로 필요한 것만 받는다. */
type GridWriter = { readonly y: number; space: (mm: number) => void; newPage: () => void };

export type GridTable = {
  headers: string[];
  rows: string[][];
  /** 첫 열(행 이름) 너비. 나머지 열은 남은 폭을 똑같이 나눈다. */
  firstColumnMm?: number;
  /** 머리행 다음 첫 줄(보통 간지)을 굵게 크게 보여 줄 때. */
  emphasizeFirstRow?: boolean;
  /** 강조할 열(일주 등). 0 이 첫 열이다. */
  emphasizeColumn?: number;
  /** 첫 열 밖 칸의 정렬. 기본은 가운데(간지·짧은 값), 문장 칸(실천표 등)은 'left'. */
  align?: 'center' | 'left';
};
export type GridPalette = { ink: RGB; accent: RGB; muted: RGB; rule: RGB; wash: RGB };

export const GRID_DEFAULT_PALETTE: GridPalette = {
  ink: [46, 40, 58], accent: [97, 66, 122], muted: [96, 86, 108], rule: [217, 205, 224], wash: [244, 237, 245],
};

const SIZE = 9.6;
const PAD = 2.2;

/** 그릴 수 있는 격자인지(머리 2열 이상, 모든 행이 같은 열 수, 빈 칸만 있는 행 없음). */
export function isDrawableGrid(table: GridTable | null | undefined): table is GridTable {
  if (!table || table.headers.length < 2 || !table.rows.length) return false;
  return table.rows.every(row => row.length === table.headers.length && row.slice(1).some(cell => String(cell || '').trim()));
}

/** 격자 전체 높이(mm). 짧은 표는 제목·캡션과 한 쪽에 묶도록 호출자가 제목 lookahead 로 쓴다. */
export function gridTableHeightMm(pdf: Pdf, fontName: string, table: GridTable): number {
  if (!isDrawableGrid(table)) return 0;
  const count = table.headers.length;
  const first = Math.min(table.firstColumnMm ?? 26, CONTENT_WIDTH_MM / 2);
  const widths = [first, ...Array.from({ length: count - 1 }, () => (CONTENT_WIDTH_MM - first) / (count - 1))];
  pdf.setFont(fontName, 'normal');
  const rows = table.rows.reduce((sum, row, index) => {
    const size = index === 0 && table.emphasizeFirstRow ? 13 : SIZE;
    pdf.setFontSize(size);
    const lines = Math.max(...row.map((cell, i) => (pdf.splitTextToSize(String(cell ?? '').trim() || '-', widths[i] - PAD * 2) as string[]).length));
    return sum + lines * lineHeightMm(size, 1.45) + PAD * 2;
  }, 0);
  return lineHeightMm(SIZE, 1.45) + PAD * 2 + rows + 5;
}

/**
 * 저장된 값으로 만든 N열 격자를 그린다(사주 원국표·합의표 등). 쪽이 넘어가면 머리행을 다시 그린다.
 * 그릴 수 없는 모양이면 아무것도 그리지 않고 false — 호출자는 표를 생략하거나 다른 표로 대신한다.
 */
export function drawGridTable(pdf: Pdf, fontName: string, writer: GridWriter, table: GridTable, palette: GridPalette = GRID_DEFAULT_PALETTE): boolean {
  if (!isDrawableGrid(table)) return false;
  const count = table.headers.length;
  const first = Math.min(table.firstColumnMm ?? 26, CONTENT_WIDTH_MM / 2);
  const rest = (CONTENT_WIDTH_MM - first) / (count - 1);
  const widths = [first, ...Array.from({ length: count - 1 }, () => rest)];
  const xs = widths.map((_, i) => MARGIN_X_MM + widths.slice(0, i).reduce((sum, w) => sum + w, 0));
  const line = lineHeightMm(SIZE, 1.45);
  const headHeight = line + PAD * 2;
  pdf.setFont(fontName, 'normal');

  const wrapRow = (cells: string[], size: number) => {
    pdf.setFontSize(size);
    return cells.map((cell, i) => pdf.splitTextToSize(String(cell ?? '').trim() || '-', widths[i] - PAD * 2) as string[]);
  };
  const drawHead = () => {
    const top = writer.y;
    pdf.setFillColor(...palette.wash);
    pdf.rect(MARGIN_X_MM, top, CONTENT_WIDTH_MM, headHeight, 'F');
    pdf.setFontSize(SIZE);
    pdf.setTextColor(...palette.accent);
    table.headers.forEach((label, i) => {
      const text = (pdf.splitTextToSize(String(label || ''), widths[i] - PAD * 2) as string[])[0] || '';
      if (i === 0 || table.align === 'left') pdf.text(text, xs[i] + PAD, top + PAD + line * 0.78);
      else pdf.text(text, xs[i] + widths[i] / 2, top + PAD + line * 0.78, { align: 'center' });
    });
    pdf.setDrawColor(...palette.accent);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN_X_MM, top + headHeight, MARGIN_X_MM + CONTENT_WIDTH_MM, top + headHeight);
    writer.space(headHeight);
  };

  const firstRowSize = table.emphasizeFirstRow ? 13 : SIZE;
  const rowsLines = table.rows.map((row, index) => wrapRow(row, index === 0 ? firstRowSize : SIZE));
  const rowHeight = (index: number) => {
    const size = index === 0 ? firstRowSize : SIZE;
    return Math.max(...rowsLines[index].map(cell => cell.length)) * lineHeightMm(size, 1.45) + PAD * 2;
  };
  // 머리행과 첫 두 줄이 한 쪽에 같이 있게 한다.
  const lead = headHeight + rowHeight(0) + (table.rows.length > 1 ? rowHeight(1) : 0);
  if (writer.y + lead > CONTENT_BOTTOM_MM) writer.newPage();
  drawHead();
  table.rows.forEach((row, index) => {
    const size = index === 0 ? firstRowSize : SIZE;
    const rowLine = lineHeightMm(size, 1.45);
    const height = rowHeight(index);
    if (writer.y + height > CONTENT_BOTTOM_MM) { writer.newPage(); drawHead(); }
    const top = writer.y;
    if (table.emphasizeColumn !== undefined && table.emphasizeColumn > 0) {
      pdf.setFillColor(...palette.wash);
      pdf.rect(xs[table.emphasizeColumn], top, widths[table.emphasizeColumn], height, 'F');
    }
    pdf.setFontSize(size);
    rowsLines[index].forEach((cell, i) => {
      pdf.setFontSize(i === 0 ? SIZE : size);
      pdf.setTextColor(...(i === 0 ? palette.muted : palette.ink));
      const cellLine = i === 0 ? lineHeightMm(SIZE, 1.45) : rowLine;
      cell.forEach((text, k) => {
        const y = top + PAD + cellLine * 0.78 + k * cellLine;
        if (i === 0 || table.align === 'left') pdf.text(text, xs[i] + PAD, y);
        else pdf.text(text, xs[i] + widths[i] / 2, y, { align: 'center' });
      });
    });
    pdf.setDrawColor(...palette.rule);
    pdf.setLineWidth(0.18);
    pdf.line(MARGIN_X_MM, top + height, MARGIN_X_MM + CONTENT_WIDTH_MM, top + height);
    writer.space(height);
  });
  writer.space(5);
  return true;
}
