// 네오 진로 상담 v4 결과의 읽기 모형(2026-12-15 상담 목소리 개편, 정본 docs/context/consultation-voice.md).
// 결과 화면(app/neo-education/NeoReportBook.tsx), 그 PDF, 골든 원문(scripts/neo-education-golden.mjs),
// 상담 목소리 표본(scripts/neo-education-voice-rehearse.mjs)이 같은 장·소제목·표를 쓴다.
// 저장된 v4 리포트만 읽는다. v2·v3 리포트는 화면의 기존 11장 배치를 그대로 쓴다(버전 고정).
import { NEO_EDUCATION_REFERENCE_LABELS_V4, NEO_EDUCATION_REPORT_CHAPTERS, NEO_EDUCATION_SECTION_TITLES } from './report.mjs';

export const isNeoEducationCounselReport = report => Number(report?.schemaVersion) >= 4;

/** 표 세 개의 머리말. 화면은 ActionPlanBlock labels, PDF 는 격자 표 머리행으로 쓴다. */
export const NEO_EDUCATION_PLAN_LABELS = Object.freeze({
  annual: Object.freeze({ title: '세운 흐름표', plan: '연도별 과제', period: '해', action: '그해의 과제', why: '살필 점' }),
  improvements: Object.freeze({ title: '보완하면 좋은 점', plan: '이렇게 하면 도움이 돼요', period: '보완할 점', action: '도움이 되는 행동', why: '근거' }),
  actionPlan: Object.freeze({ title: '시기별 실천표', plan: '이렇게 해 보세요', period: '시기', action: '실천', why: '이유' }),
});
export const NEO_EDUCATION_CAREER_BADGES = Object.freeze({ 'child-interest': '아이가 고른 관심과 이어진 분야', 'general-exploration': '비교해 볼 분야' });

const blocksOf = (report, field) => (Array.isArray(report?.[field]) ? report[field] : [])
  .filter(block => block && typeof block === 'object' && typeof block.content === 'string' && block.content.trim());

/** 세운 표: ActionPlanBlock·drawActionPlan 이 그리는 actionPlan 행으로 옮긴다. */
export function neoEducationAnnualPlan(report) {
  return { actionPlan: (Array.isArray(report?.annualFortuneThemes) ? report.annualFortuneThemes : []).map(row => ({
    period: row.basis === 'traditional' && row.label ? `${row.year}년 ${row.label}` : `${row.year}년`,
    action: `${row.theme} — ${row.action}`, why: row.caution || '' })) };
}
/** 보완할 점 → 이렇게 하면 도움이 돼요(+근거). 아이에게 점수를 매기지 않으므로 막대가 아니라 표다. */
export function neoEducationImprovementPlan(report) {
  return { actionPlan: (Array.isArray(report?.practice?.improvements) ? report.practice.improvements : [])
    .map(row => ({ period: row.label, action: row.help, why: row.why || '' })) };
}
export function neoEducationActionPlan(report) {
  return { actionPlan: (Array.isArray(report?.practice?.actionPlan) ? report.practice.actionPlan : [])
    .map(row => ({ period: row.period, action: row.action, why: row.why || '' })) };
}

/**
 * @typedef {{ period: string, action: string, why: string }} NeoEducationPlanRow
 * @typedef {{ title: string, plan: string, period: string, action: string, why: string }} NeoEducationPlanLabels
 * @typedef {{ field: string, kind: 'paragraphs', title: string | null, paragraphs: string[] }
 *   | { field: string, kind: 'careers', title: string | null, careers: Array<Record<string, any>>, tip: string, note: string }
 *   | { field: string, kind: 'plan', title: null, data: { actionPlan: NeoEducationPlanRow[] }, labels: NeoEducationPlanLabels }} NeoEducationSection
 * @typedef {{ id: string, title: string, role: string, sections: NeoEducationSection[], basis: string[] }} NeoEducationChapterView
 */
/**
 * 장 → 절 목록. 절 kind: paragraphs(문단), careers(분야 카드), plan(표 — data 는 ActionPlanData).
 * 여러 필드를 담은 장은 필드마다 소제목을 단다(첫마디 masterIntroduction 은 소제목 없이 장을 연다).
 * basis 는 그 장 문단이 인용한 근거 이름(일반 제안 제외, 중복 없이).
 * @returns {NeoEducationChapterView[]}
 */
export function neoEducationReportView(report) {
  return NEO_EDUCATION_REPORT_CHAPTERS.map(chapter => {
    const multi = chapter.fields.filter(field => field !== 'majorReferences').length > 1;
    /** @type {NeoEducationSection[]} */
    const sections = [];
    /** @type {string[]} */
    const references = [];
    for (const field of chapter.fields) {
      if (field === 'majorReferences') continue;
      const title = multi && field !== 'masterIntroduction' ? NEO_EDUCATION_SECTION_TITLES[field] || null : null;
      if (field === 'careerCandidates') {
        const careers = Array.isArray(report?.careerCandidates) ? report.careerCandidates : [];
        // The stage tip (ageActivity) and the major note are one sentence each, repeated for every card in the data;
        // the reader sees each once under the cards. A card's own activity is its catalog practice.
        const once = values => [...new Set(values.filter(value => typeof value === 'string' && value.trim()))].join(' ');
        const tip = once(careers.map(career => career?.ageActivity));
        const note = once((Array.isArray(report?.majorReferences) ? report.majorReferences : []).map(item => item?.note));
        if (careers.length) sections.push({ field, kind: 'careers', title, tip, note, careers: careers.map(career => ({ ...career,
          badge: NEO_EDUCATION_CAREER_BADGES[career.selectionBasis] || NEO_EDUCATION_CAREER_BADGES['general-exploration'],
          sources: (career.sourceIds || []).map(id => report?.sourceReferences?.find(source => source.id === id)).filter(Boolean) })) });
        continue;
      }
      if (field === 'annualFortuneThemes') {
        const data = neoEducationAnnualPlan(report);
        if (data.actionPlan.length) sections.push({ field, kind: 'plan', title: null, data, labels: NEO_EDUCATION_PLAN_LABELS.annual });
        continue;
      }
      if (field === 'practice') {
        const improvements = neoEducationImprovementPlan(report);
        if (improvements.actionPlan.length) sections.push({ field, kind: 'plan', title: null, data: improvements, labels: NEO_EDUCATION_PLAN_LABELS.improvements });
        const plan = neoEducationActionPlan(report);
        if (plan.actionPlan.length) sections.push({ field, kind: 'plan', title: null, data: plan, labels: NEO_EDUCATION_PLAN_LABELS.actionPlan });
        continue;
      }
      const blocks = blocksOf(report, field);
      if (!blocks.length) continue;
      for (const block of blocks) for (const ref of block.references || []) if (ref !== 'editorial-guidance') references.push(ref);
      sections.push({ field, kind: 'paragraphs', title, paragraphs: blocks.map(block => block.content.trim()) });
    }
    const basis = [...new Set(references.map(ref => NEO_EDUCATION_REFERENCE_LABELS_V4[ref]).filter(Boolean))];
    return { id: chapter.id, title: chapter.title, role: chapter.role, sections, basis };
  }).filter(chapter => chapter.sections.length);
}

const planRows = data => data.actionPlan.map(row => [row.period, row.action, row.why || '-']);
/**
 * PDF 입력(lib/pdf/export-consultation-book-pdf.ts). 장 본문은 "## 소제목"으로 나누고, 표 세 개는 본문 뒤
 * '실천 계획' 쪽에 격자 표로 싣는다(공용 PDF 모듈은 고치지 않는다).
 */
export function neoEducationPdfInput(report) {
  const chapters = neoEducationReportView(report).map(chapter => {
    const lines = [];
    for (const section of chapter.sections) {
      if (section.title) lines.push(`## ${section.title}`, '');
      if (section.kind === 'paragraphs') for (const paragraph of section.paragraphs) lines.push(paragraph, '');
      if (section.kind === 'careers') {
        for (const career of section.careers) lines.push(`● ${career.title}`, `${career.badge}. ${career.reason}`,
          `과목과 전공: ${career.subjects.join(' · ')} / ${career.majors.join(' · ')}`,
          `어떤 일을 하나요: ${career.work}`, `지금 해볼 활동: ${career.practice}.`, `흥미가 없다면: ${career.alternative}`, '');
        for (const line of [section.tip, section.note]) if (line) lines.push(line, '');
      }
      // The yearly flow reads as text in its own chapter; every table is also drawn on the closing '실천 계획' pages.
      if (section.kind === 'plan' && section.field === 'annualFortuneThemes') for (const row of section.data.actionPlan)
        lines.push(`● ${row.period}`, row.action, ...(row.why ? [`${section.labels.why}: ${row.why}`] : []), '');
      else if (section.kind === 'plan') lines.push(`${section.labels.title}: 마지막 '실천 계획'에 표로 정리했어요.`, '');
    }
    if (chapter.basis.length) lines.push(`이 장의 근거: ${chapter.basis.join(' · ')}`);
    return { title: chapter.title, body: lines.join('\n').trim(), speaker: '네오' };
  });
  const figures = neoEducationReportView(report).flatMap(chapter => chapter.sections.filter(section => section.kind === 'plan'))
    .map(section => ({ kind: 'grid', title: section.labels.title,
      table: { headers: [section.labels.period, section.labels.action, section.labels.why], rows: planRows(section.data), firstColumnMm: 30, align: 'left' } }));
  const sources = (Array.isArray(report?.sourceReferences) ? report.sourceReferences : []).map(source => [`${source.title} · ${source.publisher}`, source.url].filter(Boolean).join(' · '));
  return { chapters, appendix: figures.length ? { title: '실천 계획', figures: sources.length
    ? [...figures, { kind: 'list', title: '진로 정보 공식 자료', items: sources }] : figures } : null };
}
