import { createHash } from 'node:crypto';
import { sourceLiterals } from './result-review-privacy.js';
import { FUSION_DOMAIN_KEYS, FUSION_DEPTH_KEYS, isDomainFusion } from '../../lib/fusion-premium-report.js';

// Only customer-facing narrative fields. No recursive object flattening.
export function reviewChapters(product, row) {
  const chapter = (title, ...parts) => {
    const paragraphs = parts.flat().filter(value => value !== undefined && value !== null && value !== '');
    if (typeof title !== 'string' || !paragraphs.length || paragraphs.some(p => typeof p !== 'string')) throw Error();
    return { title, paragraphs };
  };
  try {
    if (product.brand === 'yn') {
      const manifest = row.snapshot?.manifest;
      if (!manifest?.length || manifest.length !== row.chapters?.length) return null;
      const localized = row.snapshot.locale && row.snapshot.locale !== 'ko';
      if (localized && manifest.some((c,i) => c.titleKey || !row.chapters[i].title)) return null;
      const entries = row.chapters.map((c, i) => chapter(localized ? c.title : manifest[i].title, c.summary, c.highlights,
        ...(c.questionAnswers || []).map(a => [a.answer, a.reason, a.timing, a.action, a.review]),
        ...(c.blocks?.length ? c.blocks.map(b => [b.title, ...b.paragraphs]) : [c.analysis]), c.example, c.advice, c.persona));
      if (typeof row.snapshot.product?.name === 'string') entries.unshift({title:row.snapshot.product.name,paragraphs:[]});
      return entries;
    }
    if (product.id === 'new-year') {
      const stored = Array.isArray(row.llmMeta?.sections) ? row.llmMeta.sections : [];
      const valid = stored.filter(s=>typeof s?.text==='string' && s.text.trim() && s.ok!==false && !s.truncated);
      if (valid.length && valid.length===stored.length) return valid.map(s=>chapter(typeof s.label==='string' ? s.label : '',s.text));
      // Never expose savedSections, intermediate generations, questions, or a
      // partially extracted report. Only the final customer answer is allowed.
      const answers = (row.messages || []).filter(m=>m?.role==='assistant');
      const text = answers.length===1 && answers[0].content;
      if (typeof text!=='string' || !text.trim() || /^\s*[{[]/.test(text)) return null;
      return [chapter('',text)];
    }
    if (product.id === 'codex') return [...row.chapters].sort((a,b) => a.order - b.order).map(c => chapter(c.title, c.body || c.content));
    if (product.id === 'life-book') {
      const report = row.llmMeta.reportJson, core = report.coreSummary;
      const entries = report.chapters.map(c => chapter(c.title, c.summary, c.content, c.advice));
      if (report.title || report.subtitle || core) entries.unshift({
        title:report.title || '', paragraphs:[report.subtitle,core?.oneLine,core?.lifeTheme,core?.strongestElement,core?.neededBalance].filter(Boolean),
      });
      for (const r of report.expertReadings || []) entries.push(chapter(r.title,r.content,r.guidance));
      if (report.finalMessage) entries.push(chapter('',report.finalMessage));
      if (entries.some(c => typeof c.title !== 'string' || c.paragraphs.some(s => typeof s !== 'string'))) return null;
      return entries;
    }
    const r = row.result, v = r.finalVerdict;
    if (!v || r.expertMeta?.complete === false) return null;
    const chapters = [chapter(v.headline, ...(v.systemVerdicts || []).map(s => [s.label, s.note]), v.rationale, v.doNow, v.avoid)];
    if (r.openingMessage || r.executiveSummary) chapters.push(chapter(r.title, r.openingMessage, r.executiveSummary));
    // v3 심화 장은 체계 장 바로 뒤에 둔다. 저장된 v2 결과에는 이 키가 없어 장 목록이 바뀌지 않는다.
    const keys = ['saju','ziwei','vedic','sukuyo','astrology','tarot'].flatMap(s => [`${s}Section`, ...FUSION_DEPTH_KEYS.filter(k => k === `${s}DepthSection`)]).concat('integratedReading',
      ...(isDomainFusion(r) ? FUSION_DOMAIN_KEYS : []), 'timingAndAction');
    for (const k of keys) if (r[k]?.content) chapters.push(chapter(r[k].title, r[k].content, r[k].keyPoints, r[k].luckyActions, r[k].cautionPatterns));
    if (r.closingMessage) chapters.push(chapter('', r.closingMessage));
    return chapters;
  } catch { return null; }
}

// A trusted privacy decision binds every title and paragraph (including order)
// to a reviewed set of UTF-16 mask intervals. Never trust annotations on a customer record.
export function maskedChapters(chapters, decision, row = {}) {
  if (!chapters?.length || decision?.version !== 1) return null;
  const digest = createHash('sha256').update(JSON.stringify(chapters)).digest('hex');
  if (decision.digest !== digest || !Array.isArray(decision.masks)) return null;
  const lines = chapters.flatMap(c => [c.title, ...c.paragraphs]);
  if (decision.masks.length !== lines.length) return null;
  let literals;
  try { literals = sourceLiterals(row); } catch { return null; }
  const masked = [];
  for (const [i, line] of lines.entries()) {
    let pos = 0, text = '';
    if (!Array.isArray(decision.masks[i])) return null;
    for (const range of decision.masks[i]) {
      if (!Array.isArray(range) || range.length !== 2) return null;
      const [start,end] = range;
      if (![start,end].every(Number.isSafeInteger) || start < pos || start >= end || end > line.length) return null;
      text += line.slice(pos,start) + '[가림]';
      pos = end;
    }
    let visible = text + line.slice(pos);
    for (const literal of literals) visible = visible.split(literal).join('[가림]');
    if (/@|https?:|\d{3}[-.\s]?\d{3,4}[-.\s]?\d{4}|\d{4}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}/i.test(visible)) return null;
    masked.push(visible);
  }
  let i = 0;
  return chapters.map(c => ({ title: masked[i++], paragraphs: c.paragraphs.map(() => masked[i++]) }));
}
