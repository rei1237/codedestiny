// 흑월 3판 PDF. 저장된 원본만 조판한다(새 생성·요청 없음). 2판은 ../pdf.ts 가 이전 그대로 만든다.
// 표지(흑월의 판결) → 연결 차례 → 한눈에 보기(경보표·10년) → 27장(파트마다 새 쪽, 블록은 쪽을 넘기지 않게 묶음) → 부록.
import type { HeukwolV3Chapter, HeukwolV3Report } from '../types';
import { registerPdfFontsSafely } from '@/lib/pdf/export-result-pdf';
import { createTypesetWriter, paintPaper, drawFooters, PdfFontError, type PdfFonts } from '@/lib/pdf/typeset-writer';
import { planLinkedContents, drawLinkedContents } from '@/lib/pdf/linked-contents';
import { drawActionPlan } from '@/lib/pdf/action-plan';
import { CONTENT_BOTTOM_MM, CONTENT_WIDTH_MM, MARGIN_TOP_MM, MARGIN_X_MM, PT_TO_MM, lineHeightMm } from '@/lib/pdf/typeset-metrics';
import { blackMoonAvatar, readingParagraphs, voices } from '../reading-art';
import {
  HEUKWOL_AI_LINE, PART_LABELS, PRACTICE_LABELS, STRATEGY_CELLS, chapterMonth, isHeukwolV4Report, chapterPart, cleanTerms, decadeTimeline, heatmapRows, monthEvidenceCards, monthHeader, relationLabels, verdictModel,
} from './model';

type Rgb = [number, number, number];
// 화면 --hw-* 토큰과 같은 색.
const C = {
  night: [38, 30, 43], nightInk: [255, 246, 233], nightSoft: [235, 204, 162], gold: [200, 162, 110], goldDeep: [166, 122, 74],
  quote: [48, 35, 55], quoteInk: [255, 243, 227], quoteHead: [245, 215, 167], rose: [117, 60, 88], neo: [49, 82, 93],
  ink: [36, 33, 57], muted: [102, 91, 108], line: [217, 205, 187], blush: [243, 237, 244], cream: [250, 247, 241], tan: [234, 209, 180], paper: [255, 253, 248],
} satisfies Record<string, Rgb>;
const LEVEL_BG: Rgb[] = [C.cream, C.blush, C.tan, C.rose];
const LEVEL_INK: Rgb[] = [C.muted, C.ink, C.ink, C.paper];
const GRADE_LEVEL: Record<string, number> = { 평이: 0, 주의: 1, 경계: 2, 위험: 3 };
const X = MARGIN_X_MM, W = CONTENT_WIDTH_MM;

async function loadArt(path: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes[0] === 0xff && bytes[1] === 0xd8 ? bytes : null;
  } catch { return null; }
}

export async function exportHeukwolV3Pdf(report: HeukwolV3Report, isCurrent: () => boolean) {
  const { jsPDF } = await import('jspdf'); const pdf = new jsPDF('p', 'mm', 'a4');
  const fonts = await registerPdfFontsSafely(pdf, { only: ['heukwol'] }); if (!fonts) throw new PdfFontError(); if (!isCurrent()) return;
  const [moon, yeoni, neo] = await Promise.all([blackMoonAvatar.pdf, voices.yeoni.pdf, voices.neo.pdf].map(loadArt));
  if (!isCurrent()) return;
  const doc = typesetHeukwolV3(pdf, fonts, report, { moon, yeoni, neo });
  if (isCurrent()) doc.save(`흑월의-경고-${report.year}.pdf`);
}

type Art = { moon: Uint8Array | null; yeoni: Uint8Array | null; neo: Uint8Array | null };
type Pdf = InstanceType<typeof import('jspdf').jsPDF>;

/** 조판만 한다(내려받기·요청 없음). 검수 스크립트가 같은 함수로 쪽수를 잰다. */
export function typesetHeukwolV3(pdf: Pdf, fonts: PdfFonts, report: HeukwolV3Report, art: Art) {
  const a = report.analysis, chapters = report.chapters;
  // 4판은 결과에 'AI 생성' 한 줄만 둔다(해석 범위 안내는 상담 전 화면). 3판 저장본은 예전 각주·부록 그대로.
  const v4 = isHeukwolV4Report(report);
  // muted 도 흑월 토큰으로 준다(기본 인쇄 회색은 종이 위 4.47:1 이라 부록 맺음 각주가 4.5:1 에 못 미쳤다).
  const writer = createTypesetWriter(pdf, fonts, { accent: C.rose, title: C.ink, body: C.ink, gold: C.rose, muted: C.muted });
  const lh = (pt: number, f = 1.7) => lineHeightMm(pt, f);
  const color = (rgb: Rgb) => pdf.setTextColor(rgb[0], rgb[1], rgb[2]);
  const fill = (rgb: Rgb) => pdf.setFillColor(rgb[0], rgb[1], rgb[2]);
  const stroke = (rgb: Rgb, w = 0.3) => { pdf.setDrawColor(rgb[0], rgb[1], rgb[2]); pdf.setLineWidth(w); };
  const font = (pt: number, family = fonts.body) => { pdf.setFont(family, 'normal'); pdf.setFontSize(pt); };
  const split = (text: string, pt: number, width: number, family = fonts.body) => { font(pt, family); return (pdf.splitTextToSize(text, width) as string[]); };
  const write = (lines: string[], x: number, top: number, pt: number, rgb: Rgb, f = 1.7, family = fonts.body) => {
    font(pt, family); color(rgb); lines.forEach((line, i) => pdf.text(line, x, top + pt * PT_TO_MM + i * lh(pt, f))); return lines.length * lh(pt, f);
  };
  const chip = (text: string, x: number, top: number, level: number, pt = 8) => {
    font(pt); const w = pdf.getTextWidth(text) + 4; fill(LEVEL_BG[level] || C.cream); pdf.roundedRect(x, top, w, pt * PT_TO_MM + 2.4, 1.2, 1.2, 'F');
    color(LEVEL_INK[level] || C.ink); pdf.text(text, x + 2, top + pt * PT_TO_MM + 0.9); return w;
  };
  const room = () => CONTENT_BOTTOM_MM - writer.y;
  const fullPage = CONTENT_BOTTOM_MM - MARGIN_TOP_MM;
  /** 묶음 블록: 이 쪽에 다 안 들어가면 다음 쪽에서 시작한다. 한 쪽보다 길면 줄 단위로 나눠 쪽마다 같은 상자를 그린다. */
  function card(lines: string[], o: { pt: number; f?: number; pad?: number; bg?: Rgb; border?: Rgb; ink: Rgb; head?: { text: string; rgb: Rgb }; family?: string; indent?: number; art?: Uint8Array | null; gap?: number; split?: boolean }) {
    const pad = o.pad ?? 4, f = o.f ?? 1.7, line = lh(o.pt, f), headH = o.head ? lh(8.5, 1.6) + 1.5 : 0, indent = o.indent ?? 0;
    let rest = [...lines], first = true;
    while (rest.length || first) {
      const fits = Math.floor((fullPage - pad * 2 - (first ? headH : 0)) / line);
      let take = Math.max(1, Math.min(rest.length, fits));
      // split: 남은 자리에 머리와 3줄 이상이 들어가고 뒤에 2줄 이상 남으면 이 쪽에서 나눠 그린다(긴 상자가 통째로 넘어가 빈 반쪽이 남지 않게).
      const here = Math.floor((room() - pad * 2 - (first ? headH : 0)) / line);
      if (o.split && take * line + pad * 2 + (first ? headH : 0) > room() && here >= 3 && take - here >= 2) take = here;
      const height = pad * 2 + (first ? headH : 0) + take * line;
      if (height > room()) writer.newPage();
      const top = writer.y - 4;
      if (o.bg) { fill(o.bg); pdf.roundedRect(X, top, W, height, 2, 2, 'F'); }
      if (o.border) { stroke(o.border); pdf.roundedRect(X, top, W, height, 2, 2, 'S'); }
      if (first && o.art) { try { pdf.addImage(o.art, 'JPEG', X + pad, top + pad, 11, 11); } catch { /* 그림 없이 글은 남긴다 */ } }
      let y = top + pad;
      if (first && o.head) { font(8.5); color(o.head.rgb); pdf.text(o.head.text, X + pad + indent, y + 8.5 * PT_TO_MM); y += headH; }
      write(rest.slice(0, take), X + pad + indent, y, o.pt, o.ink, f, o.family);
      writer.space(height + (o.gap ?? 4));
      rest = rest.slice(take); first = false;
    }
  }
  // keepMm: 이름 줄과 함께 이 쪽에 있어야 할 첫 블록 높이(이름과 아바타만 쪽 끝에 남지 않게).
  const VOICE_HEAD_MM = 13;
  const voiceHead = (voice: 'yeoni' | 'neo', keepMm = PROSE_LINE * 2) => {
    writer.ensureSpace(VOICE_HEAD_MM + keepMm);
    const y = writer.y, img = art[voice];
    if (img) { try { pdf.addImage(img, 'JPEG', X, y - 3.5, 10, 10); } catch { /* 이름은 남긴다 */ } }
    const x = X + (img ? 13 : 0);
    font(12, fonts.title); color(voice === 'neo' ? C.neo : C.rose); pdf.text(voices[voice].name, x, y + 0.6);
    font(8.5); color(C.muted); pdf.text(voices[voice].role, x + pdf.getTextWidth(voices[voice].name) * 12 / 8.5 + 3, y + 0.6);
    writer.space(VOICE_HEAD_MM); // 아바타(10mm) 아래와 첫 상자 사이 여백을 둔다
  };
  // 본문은 10pt·행간 1.6. 문단 첫머리는 두 줄 이상 남을 때만 시작한다(쪽 끝 외톨이 줄 방지).
  const PROSE_PT = 10, PROSE_LINE = lh(PROSE_PT, 1.6);
  const paragraphs = (text: string) => readingParagraphs(cleanTerms(text)).forEach(p => {
    const lines = split(p, PROSE_PT, W);
    writer.ensureSpace(PROSE_LINE * Math.min(2, lines.length));
    for (const line of lines) { writer.ensureSpace(PROSE_LINE); font(PROSE_PT); color(C.ink); pdf.text(line, X, writer.y); writer.space(PROSE_LINE); }
    writer.space(2.2);
  });

  // ── 1쪽: 흑월의 판결
  const verdict = verdictModel(report);
  paintPaper(pdf);
  const titleLines = split(cleanTerms(report.title), 21, W - 40, fonts.title);
  const conclusionLines = split(verdict.conclusion, 12, W - 8, fonts.title);
  const bandH = 30 + Math.max(32, 12 + titleLines.length * lh(21, 1.3)) + conclusionLines.length * lh(12, 1.7) + 10;
  fill(C.night); pdf.rect(0, 0, 210, bandH, 'F'); fill(C.gold); pdf.rect(0, bandH - 1, 210, 1, 'F');
  if (art.moon) { try { pdf.addImage(art.moon, 'JPEG', X, 26, 32, 32); } catch { /* 표지 글은 남긴다 */ } }
  font(9.5); color(C.nightSoft); pdf.text(`${report.year}년 개인 상담서 · ${chapters.length}장 · 흑월의 판결`, X + 38, 32);
  write(titleLines, X + 38, 36, 21, C.nightInk, 1.3, fonts.title);
  let y = 30 + Math.max(32, 12 + titleLines.length * lh(21, 1.3));
  stroke(C.gold, 0.4); pdf.line(X, y, X + W, y);
  write(conclusionLines, X + 4, y + 3, 12, C.nightInk, 1.7, fonts.title);
  y = bandH + 10;
  const coverLists = [
    { heading: '먼저 대비할 영역', rows: verdict.areas.map(x => ({ label: x.title, grade: x.grade, note: x.note })) },
    { heading: '가장 무거운 달', rows: verdict.months.map(x => ({ label: `${x.month}월`, grade: x.grade, note: x.areas.join('·') })) },
    { heading: '10년 안에서 단단히 준비할 해', rows: verdict.years.map(x => ({ label: `${x.year}년`, grade: x.grade, note: `${x.areas.join('·')}${x.cross ? ' · 두 체계 교차' : ''}` })) },
  ];
  // 등급 배지와 설명은 세 목록 모두 같은 열에 세운다(이름 길이마다 들쭉날쭉하던 배지).
  font(10.5);
  const labelW = Math.max(0, ...coverLists.flatMap(l => l.rows.map((row, i) => pdf.getTextWidth(`${i + 1}. ${row.label}`))));
  const badgeX = X + 6 + labelW, noteX = badgeX + 14;
  const listBlock = (heading: string, rows: { label: string; grade: string; note: string }[]) => {
    font(10.5, fonts.title); color(C.rose); pdf.text(heading, X, y + 4); y += 8;
    rows.forEach((row, i) => {
      font(10.5); color(C.ink); pdf.text(`${i + 1}. ${row.label}`, X + 2, y + 4);
      chip(row.grade, badgeX, y + 0.6, GRADE_LEVEL[row.grade] ?? 1);
      font(9); color(C.muted); pdf.text(row.note, noteX, y + 4);
      y += 7;
    });
    y += 4;
  };
  for (const list of coverLists) listBlock(list.heading, list.rows);
  if (verdict.timeline.length) {
    font(10.5, fonts.title); color(C.rose); pdf.text('대운과 대한', X, y + 4); y += 8;
    for (const t of verdict.timeline) { const lines = split(`${t.system} · 지금 ${t.now}${t.next ? ` → 다음 ${t.next}` : ''}`, 9.5, W - 4); y += write(lines, X + 2, y, 9.5, C.ink); }
  }
  const foot = split(v4 ? HEUKWOL_AI_LINE : `※ ${cleanTerms(a.limitation)}`, 8, W);
  write(foot, X, Math.max(y + 6, 283 - foot.length * lh(8)), 8, C.muted, 1.6);

  // ── 연결 차례 자리(내용은 끝에서 쪽번호와 함께 그린다)
  const tocTitles = ['한눈에 보기 · 경보표와 10년의 흐름', ...chapters.map(c => `${c.no || ''}. ${cleanTerms(c.title)}`), '부록 · 월별 계산 근거'];
  const toc = planLinkedContents(pdf, fonts, tocTitles);
  for (let i = 0; i < toc.pages; i++) writer.newPage();
  let tocIndex = 0;
  const mark = (title: string) => { toc.entries[tocIndex++].destination = writer.page; pdf.outline.add(null, title, { pageNumber: writer.page }); };

  // ── 한눈에 보기
  writer.chapter('한눈에 보기', '열두 달 경보표와 10년의 흐름'); mark('한눈에 보기');
  card(split(report.question, 10, W - 9), { pt: 10, ink: C.ink, border: C.line, head: { text: '나의 상담 질문', rgb: C.rose } });
  const heat = heatmapRows(a);
  if (heat.length) {
    writer.ensureSpace(14 * 7 + 12);
    const top = writer.y, monthW = 16, colW = (W - monthW) / heat[0].cells.length, rowH = 6.6;
    font(8); color(C.muted);
    heat[0].cells.forEach((c, i) => pdf.text(c.title, X + monthW + colW * i + colW / 2, top, { align: 'center' }));
    heat.forEach((row, r) => {
      const ry = top + 3 + r * (rowH + 0.8);
      font(8.5); color(C.ink); pdf.text(`${row.month}월`, X + 2, ry + 4.4);
      row.cells.forEach((c, i) => {
        const cx = X + monthW + colW * i; fill(LEVEL_BG[c.level]); if (!c.level) stroke(C.line, 0.25); pdf.roundedRect(cx + 0.4, ry, colW - 0.8, rowH, 1, 1, c.level ? 'F' : 'FD');
        if (c.cross) { stroke(C.neo, 0.6); pdf.roundedRect(cx + 0.4, ry, colW - 0.8, rowH, 1, 1, 'S'); }
        font(8); color(LEVEL_INK[c.level]); pdf.text(c.cross ? `${c.grade}·교차` : c.grade, cx + colW / 2, ry + 4.4, { align: 'center' });
      });
    });
    writer.space(3 + heat.length * (rowH + 0.8) + 3);
    writer.caption('칸마다 사주와 자미두수 중 높은 등급을 적었어요. "교차"는 두 체계가 같은 달·같은 영역을 함께 가리킨 칸이에요. 등급은 살펴볼 순서이고 일이 일어날 확률이 아니에요.');
  }
  const decade = decadeTimeline(a);
  if (decade.years.length) {
    writer.heading(`${decade.from}~${decade.to}년 10년의 흐름`, 44);
    const top = writer.y, cw = W / decade.years.length;
    decade.years.forEach((yr, i) => {
      const cx = X + cw * i; fill(LEVEL_BG[yr.level]); pdf.roundedRect(cx + 0.4, top, cw - 0.8, 14, 1.2, 1.2, 'F');
      if (yr.rank) { stroke(C.neo, 0.7); pdf.roundedRect(cx + 0.4, top, cw - 0.8, 14, 1.2, 1.2, 'S'); }
      font(8); color(LEVEL_INK[yr.level]); pdf.text(String(yr.year), cx + cw / 2, top + 5, { align: 'center' });
      pdf.text(yr.rank ? `${yr.grade}·${yr.rank}순위` : yr.grade, cx + cw / 2, top + 10.5, { align: 'center' });
    });
    let by = top + 18;
    for (const system of ['사주 대운', '자미두수 대한'] as const) {
      font(7.5); color(C.muted); pdf.text(system, X, by + 4.2);
      decade.bands.filter(b => b.system === system).forEach((b, i) => {
        const bx = X + 24 + ((W - 24) * (b.from - decade.from)) / 10, bw = ((W - 24) * (b.to - b.from + 1)) / 10;
        fill(i ? C.neo : C.quote); pdf.roundedRect(bx + 0.3, by, bw - 0.6, 6, 1, 1, 'F');
        font(7.5); color(C.quoteInk); pdf.text(`${b.label} ${b.from}~${b.to}`, bx + bw / 2, by + 4.2, { align: 'center' });
      });
      by += 8;
    }
    writer.space(by - top + 4);
  }

  // ── 27장
  // 파트가 바뀌고 남은 자리가 40% 미만일 때만 새 쪽에서 시작한다. 나머지 장은 이어 흐르되, 제목과 첫 블록이 쪽 끝에 홀로 남지 않게 자리를 확인한다.
  const inlineChapter = (kicker: string, title: string, needMm: number) => {
    writer.ensureSpace(needMm); writer.space(6);
    stroke(C.line); pdf.line(X, writer.y - 6, X + W, writer.y - 6);
    font(8.5); color(C.rose); pdf.text(kicker, X, writer.y); writer.space(lh(8.5, 1.4) + 2);
    const tl = split(title, 15, W, fonts.title); write(tl, X, writer.y - 15 * PT_TO_MM, 15, C.ink, 1.35, fonts.title);
    writer.space(tl.length * lh(15, 1.35) + 5);
  };
  let previousPart = '';
  for (const [index, c] of chapters.entries()) {
    const part = chapterPart(c), kicker = `${PART_LABELS[part] || '상담'} · ${c.no || index + 1} / ${chapters.length}장`;
    // 파트 첫 장도 이 쪽에 40% 이상 남았으면 이어서 시작한다(파트 끝마다 반쪽 빈 쪽이 쌓여 50쪽이 되던 문제).
    if (part !== previousPart && (index === 0 || room() < fullPage * 0.4)) writer.chapter(kicker, cleanTerms(c.title)); else inlineChapter(kicker, cleanTerms(c.title), chapterMonth(c) ? 64 : 52);
    previousPart = part;
    mark(cleanTerms(c.title));
    if (c.fallback) card(split('이 장은 문장 생성이 끝나지 않아 저장된 계산 근거로만 정리했어요. 근거와 대응은 다른 장과 같은 기준이에요.', 9, W - 9), { pt: 9, ink: C.muted, border: C.gold, head: { text: '근거 기반 요약', rgb: C.rose } });
    // 달 머리 상자가 쪽 끝에 홀로 남지 않게 흑월의 예고 상자와 함께 둔다.
    const warningLines = split(cleanTerms(c.warning), 10.5, W - 24, fonts.title);
    monthBlock(c, Math.min(fullPage / 2, 9 + lh(8.5, 1.6) + 1.5 + warningLines.length * lh(10.5, 1.65)));
    card(warningLines, { pt: 10.5, f: 1.65, bg: C.quote, ink: C.quoteInk, family: fonts.title, indent: 16, art: art.moon, head: { text: '흑월의 예고', rgb: C.quoteHead }, pad: 4.5, gap: 4 });
    voiceHead('yeoni'); paragraphs(c.interpretation);
    // 4판 실천표(약점과 처방·1년 작전표): 화면 ActionPlanBlock 과 같은 정규화로 격자 표를 그린다.
    if (c.practice?.actionPlan?.length) {
      const L = PRACTICE_LABELS[c.key] || PRACTICE_LABELS.default;
      writer.heading(L.title, 30);
      drawActionPlan(pdf, fonts.body, writer, c.practice, { ink: C.ink, accent: C.rose, muted: C.muted, rule: C.line, wash: C.cream }, { period: L.period, action: L.action, why: L.why });
    }
    if (c.scene) card(split(cleanTerms(c.scene), 9.5, W - 9), { pt: 9.5, f: 1.55, bg: C.blush, ink: C.ink, head: { text: '연이가 그려 본 장면', rgb: C.rose }, split: true });
    // 질문 카드가 체크리스트 뒤에 홀로 다음 쪽으로 넘어가지 않게 둘을 함께 둔다.
    const linkLines = c.questionLink ? split(cleanTerms(c.questionLink), 9.5, W - 9) : null;
    const linkH = linkLines ? 9 + lh(8.5, 1.6) + 1.5 + linkLines.length * lh(9.5, 1.6) + 4 : 0;
    const checks = (c.checkpoints || []).map(cleanTerms);
    const keepAfterGrid = checks.length ? checkListHeight(checks) + linkH : 0;
    voiceHead('neo', strategyFirstRowHeight(c, keepAfterGrid)); strategyGrid(c, keepAfterGrid);
    if (checks.length) checkList(checks, linkH);
    if (linkLines) card(linkLines, { pt: 9.5, f: 1.6, ink: C.ink, border: C.gold, head: { text: '내 질문과 이어 보기', rgb: C.rose } });
  }

  function monthBlock(c: HeukwolV3Chapter, keepWith = 0) {
    const month = chapterMonth(c); const h = month ? monthHeader(a.monthsV3?.find(m => m.month === month)) : null;
    if (!h) return;
    // 경보·숨 돌릴 틈·이달 영역을 글자 칩으로 흘려 놓는다(색만으로 구분하지 않게 등급·기간을 글로 적는다).
    const alertDomains = new Set(h.alerts.map(x => x.title));
    const chips = [
      ...h.alerts.map(x => ({ text: `${x.title} ${x.grade}${x.cross ? '·교차' : ''} ${x.period}`, level: x.level })),
      ...(h.breather ? [{ text: `숨 돌릴 틈 ${h.breather.period}`, level: 0, breather: true }] : []),
      ...h.domains.filter(d => !alertDomains.has(d.title)).map(d => ({ text: `${d.title} ${d.grade}${d.cross ? '·교차' : ''}`, level: d.level })),
    ];
    font(8); const placed: { text: string; level: number; x: number; row: number; breather?: boolean }[] = [];
    let cx = 0, row = 0; const maxW = W - 9;
    for (const ch of chips) { const w = pdf.getTextWidth(ch.text) + 4; if (cx && cx + w > maxW) { row++; cx = 0; } placed.push({ ...ch, x: cx, row }); cx += w + 2; }
    const height = 21 + (chips.length ? (row + 1) * 6.6 : 0);
    if (height + keepWith > room()) writer.newPage();
    const top = writer.y - 4; fill(C.cream); pdf.roundedRect(X, top, W, height, 2, 2, 'F');
    font(11, fonts.title); color(C.ink); pdf.text(`${h.month}월`, X + 4.5, top + 8);
    chip(h.grade, X + 18, top + 3.6, h.level, 8.5);
    font(8.5); color(C.muted); pdf.text(`${h.period} · 한국 표준시`, X + 36, top + 8);
    const barY = top + 12, barW = W - 9; fill(C.paper); stroke(C.line); pdf.roundedRect(X + 4.5, barY, barW, 3.6, 1, 1, 'FD');
    if (h.breather?.span) { fill(C.neo); /* 화면 .breather 와 같은 색. blush 는 종이 위 1.1:1 이라 안 보였다 */ pdf.rect(X + 4.5 + (barW * h.breather.span.left) / 100, barY + 0.3, (barW * h.breather.span.width) / 100, 3, 'F'); }
    [...h.alerts].sort((p, q) => p.level - q.level).forEach(x => { if (!x.span) return; fill(x.level >= 3 ? C.rose : C.goldDeep); pdf.rect(X + 4.5 + (barW * x.span.left) / 100, barY + 0.3, (barW * x.span.width) / 100, 3, 'F'); });
    for (const p of placed) {
      const cy = barY + 6.4 + p.row * 6.6, w = chip(p.text, X + 4.5 + p.x, cy, p.level, 8);
      // 막대의 숨 돌릴 틈 색과 칩을 잇는다(화면 범례 점과 같은 역할).
      if (p.breather) { stroke(C.neo, 0.5); pdf.roundedRect(X + 4.5 + p.x, cy, w, 8 * PT_TO_MM + 2.4, 1.2, 1.2, 'S'); }
    }
    writer.space(height + 4);
  }
  function strategyCells(c: HeukwolV3Chapter) {
    const plan = c.strategyPlan;
    return plan ? STRATEGY_CELLS.filter(cell => plan[cell.key]).map(cell => ({ ...cell, lines: split(cleanTerms(plan[cell.key]), 8.8, (W - 4) / 2 - 7) })) : [];
  }
  function strategyRowHeight(pair: { lines: string[] }[]) { return 8.5 + Math.max(...pair.map(p => p.lines.length)) * lh(8.8, 1.5); }
  /** 네오 이름 줄과 함께 둘 첫 줄 높이. 한 줄짜리 격자면 뒤에 붙는 상자까지 함께 잰다. */
  function strategyFirstRowHeight(c: HeukwolV3Chapter, keepWith: number) {
    const cells = strategyCells(c);
    if (!cells.length) return PROSE_LINE * 2;
    return strategyRowHeight(cells.slice(0, 2)) + (cells.length <= 2 ? keepWith : 0);
  }
  /** keepWith: 마지막 줄과 함께 다음 쪽으로 가야 할 뒤 블록 높이("다시 확인할 기준" 상자가 홀로 넘어가지 않게). */
  function strategyGrid(c: HeukwolV3Chapter, keepWith = 0) {
    const plan = c.strategyPlan;
    if (!plan) { paragraphs(c.strategy); return; }
    const cells = strategyCells(c);
    for (let i = 0; i < cells.length; i += 2) {
      const pair = cells.slice(i, i + 2), rowH = strategyRowHeight(pair);
      if (rowH + (i + 2 >= cells.length ? keepWith : 0) > room()) writer.newPage();
      const top = writer.y - 4;
      pair.forEach((p, j) => {
        const cx = X + j * ((W + 4) / 2), cw = (W - 4) / 2; fill(C.cream); stroke(C.line); pdf.roundedRect(cx, top, cw, rowH, 2, 2, 'FD');
        font(9); color(p.key === 'avoid' || p.key === 'stopSignal' ? C.rose : C.neo); pdf.text(p.label, cx + 3.5, top + 5.3);
        write(p.lines, cx + 3.5, top + 6.4, 8.8, C.ink, 1.5);
      });
      writer.space(rowH + 2.5);
    }
    writer.space(2);
  }
  function checkListHeight(items: string[]) { return 11 + items.map(t => split(t, 9, W - 18)).reduce((n, r) => n + r.length * lh(9, 1.5) + 1.4, 0) + 4; }
  function checkList(items: string[], keepWith = 0) {
    const rows = items.map(t => split(t, 9, W - 18));
    const height = 11 + rows.reduce((n, r) => n + r.length * lh(9, 1.5) + 1.4, 0);
    if (height + keepWith > room()) writer.newPage();
    const top = writer.y - 4; stroke(C.line); pdf.roundedRect(X, top, W, height, 2, 2, 'S');
    font(8.5); color(C.rose); pdf.text('다시 확인할 기준', X + 4.5, top + 7);
    let ry = top + 10;
    for (const r of rows) { stroke(C.rose, 0.35); pdf.rect(X + 5, ry + 0.8, 3.4, 3.4, 'S'); ry += write(r, X + 12, ry, 9, C.ink, 1.5) + 1.4; }
    writer.space(height + 4);
  }

  // ── 부록
  if (room() < fullPage * 0.4) writer.chapter('부록', '월별 계산 근거'); else inlineChapter('부록', '월별 계산 근거', 60);
  mark('부록 · 월별 계산 근거');
  writer.body('사주는 절기 구간, 자미두수는 음력 달 구간으로 따로 계산해요. 두 체계의 등급은 합치지 않고, 같은 시기·같은 영역을 함께 가리킬 때만 교차로 표시해요.');
  const rel = relationLabels(a);
  if (rel.natal.length) writer.caption(`원국의 관계 · ${[...new Set(rel.natal)].join(' · ')}`);
  if (rel.daeun.length) writer.caption(`지금 대운과 원국 · ${[...new Set(rel.daeun)].join(' · ')}`);
  for (const card2 of monthEvidenceCards(a)) {
    const lines = [`사주`, ...card2.saju.map(s => `· ${s}`), `자미두수`, ...card2.ziwei.map(s => `· ${s}`), ...(card2.alerts.length ? ['경보', ...card2.alerts.map(s => `· ${s}`)] : []), ...(card2.breather ? [card2.breather] : [])]
      .flatMap(line => split(line, 8.8, W - 9));
    card(lines, { pt: 8.8, f: 1.6, bg: C.cream, ink: C.ink, head: { text: `${card2.month}월 · ${card2.period}`, rgb: C.rose }, gap: 4, split: true });
  }
  writer.caption(cleanTerms(a.method));
  if (!v4) { writer.caption(cleanTerms(a.limitation)); (a.uncertainty || []).forEach(line => writer.caption(cleanTerms(line))); }

  drawLinkedContents(pdf, fonts, toc, { ink: C.ink, rule: C.line, accent: C.rose });
  drawFooters(pdf, fonts, '꿀꿀 운세 · 흑월의 경고', toc.pages + 2, C.muted);
  return pdf;
}
