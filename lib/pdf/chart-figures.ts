import type { jsPDF as Pdf } from 'jspdf';
import { CONTENT_BOTTOM_MM, CONTENT_WIDTH_MM, MARGIN_X_MM, lineHeightMm } from './typeset-metrics';
import type { GridPalette } from './grid-table';

type Writer = { readonly y: number; space: (mm: number) => void; newPage: () => void };

export type ZiweiPalaceCell = { name: string; branch: number; body?: boolean; stars: string[] };
export type WheelPoint = { label: string; longitude: number };

// 기본 명반 배열(app/components/ziwei/ZiweiPalaceGrid.tsx ZIWEI_BRANCH_GRID_AREA 와 같다). 지지 인덱스 자0 … 해11 → [행, 열].
const BRANCH_CELL: Record<number, [number, number]> = {
  5: [0, 0], 6: [0, 1], 7: [0, 2], 8: [0, 3],
  4: [1, 0], 9: [1, 3],
  3: [2, 0], 10: [2, 3],
  2: [3, 0], 1: [3, 1], 0: [3, 2], 11: [3, 3],
};
const BRANCH_NAMES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

/** 12궁이 지지 12개에 하나씩 놓일 때만 그린다(화면 ziweiGroups 와 같은 조건). */
export function isDrawableZiwei(cells: ZiweiPalaceCell[] | null | undefined): cells is ZiweiPalaceCell[] {
  return Array.isArray(cells) && cells.length === 12 && new Set(cells.map(cell => cell.branch)).size === 12
    && cells.every(cell => Number.isInteger(cell.branch) && BRANCH_CELL[cell.branch] && String(cell.name || '').trim());
}

/** 자미두수 12궁 명반(4×4, 가운데 2×2 비움). 저장된 궁 이름·주성만 적는다. */
export function drawZiweiPalaceChart(pdf: Pdf, fontName: string, writer: Writer, cells: ZiweiPalaceCell[], palette: GridPalette, centerLabel = '자미두수 명반'): boolean {
  if (!isDrawableZiwei(cells)) return false;
  const width = CONTENT_WIDTH_MM / 4, height = 31, total = height * 4;
  if (writer.y + total + 4 > CONTENT_BOTTOM_MM) writer.newPage();
  const top = writer.y;
  pdf.setFont(fontName, 'normal');
  pdf.setDrawColor(...palette.rule);
  pdf.setLineWidth(0.25);
  pdf.setFillColor(...palette.wash);
  pdf.rect(MARGIN_X_MM + width, top + height, width * 2, height * 2, 'F');
  pdf.setFontSize(11);
  pdf.setTextColor(...palette.accent);
  pdf.text(centerLabel, MARGIN_X_MM + CONTENT_WIDTH_MM / 2, top + height * 2, { align: 'center' });
  pdf.setFontSize(8);
  pdf.setTextColor(...palette.muted);
  pdf.text('칸마다 궁 이름 · 지지 · 주성', MARGIN_X_MM + CONTENT_WIDTH_MM / 2, top + height * 2 + 6, { align: 'center' });
  for (const cell of cells) {
    const [row, col] = BRANCH_CELL[cell.branch];
    const x = MARGIN_X_MM + col * width, y = top + row * height;
    pdf.rect(x, y, width, height, 'S');
    pdf.setFontSize(9.5);
    pdf.setTextColor(...palette.accent);
    pdf.text((pdf.splitTextToSize(cell.name.trim(), width - 12) as string[])[0] || '', x + 2.2, y + 5);
    pdf.setFontSize(8);
    pdf.setTextColor(...palette.muted);
    pdf.text(BRANCH_NAMES[cell.branch], x + width - 2.2, y + 5, { align: 'right' });
    if (cell.body) pdf.text('신궁', x + width - 2.2, y + height - 2.4, { align: 'right' });
    pdf.setFontSize(8.6);
    pdf.setTextColor(...palette.ink);
    const stars = cell.stars.map(star => String(star || '').trim()).filter(Boolean);
    const lines = (pdf.splitTextToSize(stars.length ? stars.join(' · ') : '주성 없음', width - 4.4) as string[]).slice(0, 4);
    lines.forEach((line, index) => pdf.text(line, x + 2.2, y + 11 + index * lineHeightMm(8.6, 1.35)));
  }
  writer.space(total + 6);
  return true;
}

/** 커스프 12개 또는 황경이 있는 점이 3개 이상일 때만 출생 차트 원을 그린다. */
export function isDrawableWheel(cusps: number[] | undefined, points: WheelPoint[]): boolean {
  const validCusps = (cusps || []).filter(Number.isFinite);
  return points.filter(point => Number.isFinite(point.longitude) && String(point.label || '').trim()).length >= 3
    && (validCusps.length === 0 || validCusps.length === 12);
}

/**
 * 점성 출생 차트 원(화면 ReadingCharts Wheel 과 같은 각도 규칙: 0°가 위, 시계 방향).
 * 저장된 커스프·행성 황경만 쓰고, 이름은 좌우 열로 빼서 선으로 잇는다.
 */
export function drawAstrologyWheel(pdf: Pdf, fontName: string, writer: Writer, cusps: number[] | undefined, points: WheelPoint[], palette: GridPalette): boolean {
  if (!isDrawableWheel(cusps, points)) return false;
  const outer = 40, inner = 28, total = outer * 2 + 14;
  if (writer.y + total > CONTENT_BOTTOM_MM) writer.newPage();
  const cx = MARGIN_X_MM + CONTENT_WIDTH_MM / 2, cy = writer.y + 7 + outer;
  const at = (angle: number, r: number) => ({ x: cx + r * Math.cos((angle - 90) * Math.PI / 180), y: cy + r * Math.sin((angle - 90) * Math.PI / 180) });
  pdf.setFont(fontName, 'normal');
  pdf.setDrawColor(...palette.rule);
  pdf.setLineWidth(0.3);
  pdf.circle(cx, cy, outer, 'S');
  pdf.circle(cx, cy, inner, 'S');
  for (const angle of (cusps || []).filter(Number.isFinite)) { const p = at(angle, outer); pdf.line(cx, cy, p.x, p.y); }
  const valid = points.filter(point => Number.isFinite(point.longitude) && String(point.label || '').trim());
  // 합(가까운 황경)인 점은 안쪽으로 한 칸씩 들여 찍어 점과 선이 한 덩이로 겹치지 않게 한다.
  const rings: number[] = [];
  const placed = [...valid].sort((a, b) => a.longitude - b.longitude).map((point, index, sorted) => {
    const near = sorted.slice(0, index).filter((other, k) => Math.abs(((other.longitude - point.longitude + 540) % 360) - 180) < 9 && rings[k] !== undefined);
    const ring = near.length ? Math.max(...near.map(other => rings[sorted.indexOf(other)])) + 1 : 0;
    rings[index] = ring;
    return { point, p: at(point.longitude, inner - ring * 6) };
  });
  pdf.setFontSize(8.6);
  for (const right of [false, true]) {
    const side = placed.filter(item => (item.p.x >= cx) === right).sort((a, b) => a.p.y - b.p.y);
    const span = outer * 2 - 4;
    side.forEach((item, index) => {
      const y = cy - outer + 2 + (side.length > 1 ? index * span / (side.length - 1) : span / 2);
      const x = right ? cx + outer + 10 : cx - outer - 10;
      pdf.setDrawColor(...palette.muted);
      pdf.setLineWidth(0.15);
      pdf.line(item.p.x, item.p.y, right ? x - 1 : x + 1, y - 1);
      pdf.setFillColor(...palette.accent);
      pdf.circle(item.p.x, item.p.y, 0.9, 'F');
      pdf.setTextColor(...palette.ink);
      pdf.text(String(item.point.label).trim(), x, y, { align: right ? 'left' : 'right' });
    });
  }
  writer.space(total);
  return true;
}
