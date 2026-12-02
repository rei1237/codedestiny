import type {HeukwolReport} from './types';
import {registerPdfFontsSafely} from '@/lib/pdf/export-result-pdf';
import {createTypesetWriter,paintPaper,drawFooters,PdfFontError} from '@/lib/pdf/typeset-writer';
import { MARGIN_X_MM } from '@/lib/pdf/typeset-metrics';
import { readingCover, readingParagraphs, voices, type ReadingVoice } from './reading-art';

async function loadReadingArt(path: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes[0] === 0xff && bytes[1] === 0xd8 ? bytes : null;
  } catch { return null; }
}

/** Saved text, not a newly generated reading or a huge DOM screenshot. */
export async function exportHeukwolPdf(report:HeukwolReport,isCurrent:()=>boolean){
 const {jsPDF}=await import('jspdf');const pdf=new jsPDF('p','mm','a4');
 const fonts=await registerPdfFontsSafely(pdf,{only:['heukwol']});if(!fonts)throw new PdfFontError();if(!isCurrent())return;
 const [cover, heukwol, yeoni, neo] = await Promise.all(
   [readingCover, voices.heukwol.src, voices.yeoni.src, voices.neo.src].map(loadReadingArt)
 );
 if (!isCurrent()) return;
 const portraits = { heukwol, yeoni, neo };
 const writer = createTypesetWriter(pdf, fonts, { accent: [105, 58, 77] });
 paintPaper(pdf);
 const imageHeight = cover ? 109 : 0;
 if (cover) pdf.addImage(cover, 'JPEG', 0, 0, 210, imageHeight, 'cover');
 pdf.setFont(fonts.body, 'normal');
 pdf.setFontSize(24);
 const titleLines: string[] = pdf.splitTextToSize(report.title, 166);
 const bandHeight = 27 + 11 * titleLines.length;
 pdf.setFillColor(38,30,43);
 pdf.rect(0, imageHeight, 210, bandHeight, 'F');
 pdf.setTextColor(235,204,162);
 pdf.setFontSize(11);
 pdf.text(`${report.year}년 개인 상담서 · ${report.chapters.length}장`, MARGIN_X_MM, imageHeight+12);
 pdf.setTextColor(255,246,233);
 pdf.setFontSize(24);
 pdf.text(titleLines, MARGIN_X_MM, imageHeight+27);
 writer.space(imageHeight + bandHeight - writer.y + 12);
 writer.heading('나의 상담 질문', 12);
 writer.body(report.question);
 writer.caption(report.analysis.limitation);

 function writeVoice(voice: ReadingVoice, text: string) {
   writer.ensureSpace(33);
   const y = writer.y;
   const portrait = portraits[voice];
   if (portrait) pdf.addImage(portrait, 'JPEG', MARGIN_X_MM, y-3, 14, 14, voice);
   const x = MARGIN_X_MM + (portrait ? 18 : 0);
   pdf.setTextColor(voice==='neo' ? '#31525d' : voice==='yeoni' ? '#82405c' : '#483247');
   pdf.setFontSize(14);
   pdf.text(voices[voice].name, x, y+3);
   pdf.setFontSize(9);
   pdf.text(voices[voice].role, x, y+9);
   writer.space(17);
   readingParagraphs(text).forEach(paragraph => writer.body(paragraph));
 }
 for (const [index, c] of report.chapters.entries()) {
   if (!isCurrent()) return;
   writer.chapter(`${index+1} / ${report.chapters.length}장`, c.title);
   pdf.outline.add(null, c.title, { pageNumber: writer.page });
   writeVoice('heukwol', c.warning);
   writeVoice('yeoni', c.interpretation);
   writeVoice('neo', c.strategy);
   if (c.checkpoints?.length) {
     writer.heading('다시 확인할 기준', 12);
     c.checkpoints.forEach((line,i) => writer.body(`${i+1}. ${line}`));
   }
 }
 for(const m of report.analysis.months){writer.chapter(`부록 · ${m.month}월`,'월별 근거와 점검');
  for(const d of m.domains){writer.heading(d.title);writer.body(`사주 점검 우선순위 ${d.sajuPriority}\n${d.sign}\n${d.action}\n판단 전환: ${d.change}`);}
  for(const s of m.saju)writer.body(`${s.start} ~ ${s.end} KST · ${s.pillar} · ${s.tenGod}\n${s.tensions.map(t=>t.label).join(' · ')||'뚜렷한 충형파해 신호 없음'}`);
  for(const z of m.ziwei)writer.body(`${z.start} ~ ${z.end} KST · 음력 ${z.leap?'윤':''}${z.lunarMonth}월\n${z.marks.map(mark=>`${({huaLu:'화록',huaQuan:'화권',huaKe:'화과',huaJi:'화기'} as Record<string,string>)[mark.type]}: ${mark.star} (${mark.palaces.join('·')})`).join('\n')}`);
 }

 writer.body(report.analysis.method);drawFooters(pdf,fonts,'꿀꿀 운세 · 흑월의 경고',1);
 if(isCurrent())pdf.save(`흑월의-경고-${report.year}.pdf`);
}
