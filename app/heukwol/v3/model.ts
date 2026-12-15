// 흑월 3판 결과의 화면·PDF 공용 표시 모델. 저장된 결정적 분석만 읽는다 — 새 계산·생성·요청을 하지 않는다.
// 🔴 상대 경로 import 만 쓴다(node:test 가 이 파일을 직접 읽는다).
import type { HeukwolV3Analysis, HeukwolV3Chapter, HeukwolV3Month, HeukwolV3Report } from '../types';

export const HEUKWOL_V3_GRADES = ['평이', '주의', '경계', '위험'] as const;
export const gradeOf = (level: number) => HEUKWOL_V3_GRADES[Math.max(0, Math.min(3, level | 0))];

/** 3판 화면으로 그릴 저장본인가(3판·4판). 2판·1판은 이전 화면 그대로 그린다(구매 결과 보존). */
export function isHeukwolV3Report(report: unknown): report is HeukwolV3Report {
  const r = report as { deliveryPlanVersion?: unknown; analysis?: { version?: unknown } } | null;
  const plan = Number(r?.deliveryPlanVersion);
  return plan === 3 || plan === 4 || r?.analysis?.version === 'heukwol-v3';
}
// 4판(deliveryPlanVersion 4, 2026-12-15 consultation-voice): 같은 화면을 쓰되 결과에는 'AI 생성' 한 줄만 남긴다.
// 해석의 범위 안내는 상담 전 화면(HeukwolClient)에 있다. 3판 저장본은 예전처럼 한계·불확실성 문장까지 그린다.
export function isHeukwolV4Report(report: unknown): boolean {
  return Number((report as { deliveryPlanVersion?: unknown } | null)?.deliveryPlanVersion) === 4;
}
export const HEUKWOL_AI_LINE = 'AI가 사주·자미두수 계산을 바탕으로 생성한 상담서예요.';
// 실천표(장의 practice.actionPlan)를 그릴 때의 칸 이름. 약점과 처방은 약점 → 도움 행동, 1년 작전표는 달 → 할 일.
export const PRACTICE_LABELS: Record<string, { title: string; plan: string; period: string; action: string; why: string }> = {
  weakness: { title: '약점과 처방', plan: '약점마다 이렇게 하면 도움이 돼요', period: '약점', action: '이렇게 하면 도움이 돼요', why: '근거' },
  'action-plan': { title: '1년 작전표', plan: '달마다 할 일', period: '달', action: '할 일', why: '이유' },
  default: { title: '실천표', plan: '실천표', period: '시기', action: '할 일', why: '이유' },
};

// 사용자 화면에 내부 이름이 새지 않게 한다. 자미해는 지지 관계 이름 형식으로 바로잡는다.
const TERM_FIXES: readonly [RegExp, string][] = [
  [/자미해(?![석설])/gu, '자·미 해(子未害)'],
  [/\s*시빌라\s*/gu, ' '],
  [/\s*annual-v1\s*/gu, ' '],
  [/점검 우선순위/gu, '살펴볼 순서'],
  [/주경보/gu, '핵심 경보'],
  [/절입 구간/gu, '절기 구간'],
];
export const cleanTerms = (text: unknown) => TERM_FIXES.reduce((out, [re, to]) => out.replace(re, to), String(text ?? '')).replace(/ {2,}/g, ' ').trim();

export const PART_LABELS: Record<string, string> = {
  verdict: '흑월의 판결', temperament: '타고난 성향', weakness: '약점과 처방', natal: '타고난 약점', domain: '영역별 경고', decade: '10년의 흐름', year: '올해 총평', month: '월별 경보', answer: '질문의 답과 작전표',
};
export const STRATEGY_CELLS = [
  { key: 'doNow', label: '지금 할 일' },
  { key: 'avoid', label: '피할 선택' },
  { key: 'stopSignal', label: '멈출 신호' },
  { key: 'goSignal', label: '진행할 신호' },
] as const;
export const SUPPORT_LABELS: Record<string, string> = { huaLu: '화록', huaQuan: '화권', huaKe: '화과', huaJi: '화기' };

/** '2027-03-06 04:39' → '3월 6일'. */
export function dayLabel(ts: string) {
  const m = String(ts || '').match(/^\d{4}-(\d{2})-(\d{2})/);
  return m ? `${Number(m[1])}월 ${Number(m[2])}일` : '';
}
/** 끝 시각은 제외 경계라 하루 앞 날짜로 보여 준다(3월 1일 00:00 끝 → 2월 말일까지). */
export function rangeLabel(start: string, end: string) {
  const endMs = toMs(end) - 60_000;
  const endDate = Number.isFinite(endMs) ? new Date(endMs) : null;
  const to = endDate ? `${endDate.getUTCMonth() + 1}월 ${endDate.getUTCDate()}일` : dayLabel(end);
  const from = dayLabel(start);
  return from === to ? from : `${from} ~ ${to}`;
}
function toMs(ts: string) {
  const m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : NaN;
}
/** 달 안에서 구간이 차지하는 위치(0~100%). 막대 그림용. */
export function spanInMonth(month: { start: string; end: string }, start: string, end: string) {
  const a = toMs(month.start), b = toMs(month.end), s = Math.max(a, toMs(start)), e = Math.min(b, toMs(end));
  if (!(b > a) || !(e > s)) return null;
  return { left: Math.round(((s - a) / (b - a)) * 1000) / 10, width: Math.max(2, Math.round(((e - s) / (b - a)) * 1000) / 10) };
}

const cellLevel = (d: { saju?: { level: number }; ziwei?: { level: number } }) => Math.max(d.saju?.level ?? 0, d.ziwei?.level ?? 0);

export type HeatCell = { id: string; title: string; level: number; grade: string; sajuGrade: string; ziweiGrade: string; cross: boolean };
export type HeatRow = { month: number; cells: HeatCell[] };
export function heatmapRows(analysis: HeukwolV3Analysis): HeatRow[] {
  return (analysis.monthsV3 || []).map(m => ({
    month: m.month,
    cells: m.domains.map(d => ({ id: d.id, title: d.title, level: cellLevel(d), grade: gradeOf(cellLevel(d)), sajuGrade: d.saju.grade, ziweiGrade: d.ziwei.grade, cross: !!d.crossAlert })),
  }));
}

export type MonthHeader = {
  month: number; period: string; level: number; grade: string;
  alerts: { id: string; title: string; grade: string; level: number; system: string; cross: boolean; period: string; span: { left: number; width: number } | null }[];
  breather: { period: string; span: { left: number; width: number } | null } | null;
  domains: { id: string; title: string; level: number; grade: string; cross: boolean }[];
};
export function monthHeader(m: HeukwolV3Month | undefined): MonthHeader | null {
  if (!m) return null;
  const level = Math.max(0, ...m.domains.map(cellLevel));
  return {
    month: m.month, period: rangeLabel(m.start, m.end), level, grade: gradeOf(level),
    alerts: (m.mainAlerts || []).map(a => ({ id: a.id, title: a.domainTitle, grade: a.grade, level: a.level, system: a.crossAlert ? '두 체계 교차' : a.systemLabel, cross: !!a.crossAlert,
      period: rangeLabel(a.period.start, a.period.end), span: spanInMonth(m, a.period.start, a.period.end) })),
    breather: m.breather ? { period: rangeLabel(m.breather.start, m.breather.end), span: spanInMonth(m, m.breather.start, m.breather.end) } : null,
    domains: m.domains.filter(d => cellLevel(d) >= 2).sort((a, b) => cellLevel(b) - cellLevel(a)).map(d => ({ id: d.id, title: d.title, level: cellLevel(d), grade: gradeOf(cellLevel(d)), cross: !!d.crossAlert })),
  };
}

export type DecadeYear = { year: number; age?: number; level: number; grade: string; cross: number; rank: number | null; daeun?: string; palace?: string };
export type DecadeBand = { system: '사주 대운' | '자미두수 대한'; label: string; from: number; to: number };
export function decadeTimeline(analysis: HeukwolV3Analysis) {
  const scan = analysis.riskScan10;
  const rank = new Map((scan?.top3 || []).map(t => [t.year, t.rank]));
  const years: DecadeYear[] = (scan?.years || []).map(y => {
    const level = Math.max(0, ...y.domains.map(cellLevel));
    return { year: y.year, age: y.age, level, grade: gradeOf(level), cross: y.crossAlertCount || 0, rank: rank.get(y.year) ?? null, daeun: y.daeunPillar, palace: y.decadePalace };
  });
  const from = scan?.fromYear ?? years[0]?.year ?? 0, to = scan?.toYear ?? years.at(-1)?.year ?? 0;
  const bands: DecadeBand[] = [];
  const daeun = analysis.sajuDaeun, decade = analysis.ziweiDecade;
  if (daeun?.current) bands.push({ system: '사주 대운', label: daeun.current.pillar, from: daeun.current.startYear, to: daeun.current.endYear });
  if (daeun?.next) bands.push({ system: '사주 대운', label: daeun.next.pillar, from: daeun.next.startYear, to: daeun.next.startYear + 9 });
  if (decade?.current) bands.push({ system: '자미두수 대한', label: decade.current.palaceName, from: decade.current.years[0], to: decade.current.years[1] });
  if (decade?.next) bands.push({ system: '자미두수 대한', label: decade.next.palaceName, from: decade.next.startYear, to: decade.next.startYear + 9 });
  return { from, to, years, bands: bands.map(b => ({ ...b, from: Math.max(from, b.from), to: Math.min(to, b.to) })).filter(b => b.to >= b.from) };
}

export type Verdict = {
  conclusion: string;
  /** grade 는 연간 등급(없으면 가장 높은 달 등급). 연간과 달 최고 등급은 note 로 나눠 보여 준다(결함 h). */
  areas: { id: string; title: string; grade: string; yearGrade: string | null; peakGrade: string; peakMonth: number | null; months: number[]; note: string }[];
  months: { month: number; grade: string; areas: string[] }[];
  years: { year: number; grade: string; areas: string[]; cross: boolean }[];
  timeline: { system: string; now: string; next: string }[];
};
export function verdictModel(report: HeukwolV3Report): Verdict {
  const a = report.analysis, months = a.monthsV3 || [];
  const titles = new Map<string, string>();
  const areaScore = new Map<string, { score: number; peak: number; peakMonth: number | null; months: number[] }>();
  for (const m of months) for (const d of m.domains) {
    titles.set(d.id, d.title);
    const cur = areaScore.get(d.id) || { score: 0, peak: 0, peakMonth: null, months: [] };
    const level = cellLevel(d);
    cur.score += level + (d.crossAlert ? 2 : 0);
    if (level > cur.peak || cur.peakMonth == null && level > 0) { cur.peak = Math.max(cur.peak, level); cur.peakMonth = m.month; }
    if (level >= 2) cur.months.push(m.month);
    areaScore.set(d.id, cur);
  }
  const order = [...titles.keys()];
  const yearCells = new Map((a.riskScan10?.years.find(y => y.year === report.year)?.domains || []).map(d => [d.id, d] as const));
  const areas = [...areaScore.entries()].sort((x, y) => y[1].score - x[1].score || order.indexOf(x[0]) - order.indexOf(y[0])).slice(0, 3)
    .map(([id, v]) => {
      const cell = yearCells.get(id), yearGrade = cell ? gradeOf(cellLevel(cell)) : null, peakGrade = gradeOf(v.peak);
      const peak = v.peakMonth != null ? `가장 높은 달 ${peakGrade}(${v.peakMonth}월)` : '';
      return { id, title: titles.get(id) || id, grade: yearGrade || peakGrade, yearGrade, peakGrade, peakMonth: v.peakMonth, months: v.months.slice(0, 4),
        note: [yearGrade ? `연간 ${yearGrade}` : '', peak].filter(Boolean).join(' · ') };
    });
  const monthScore = (m: HeukwolV3Month) => m.domains.reduce((n, d) => n + cellLevel(d) + (d.crossAlert ? 2 : 0), 0);
  const topMonths = [...months].sort((x, y) => monthScore(y) - monthScore(x) || x.month - y.month).slice(0, 3).map(m => {
    const level = Math.max(0, ...m.domains.map(cellLevel));
    return { month: m.month, grade: gradeOf(level), areas: m.domains.filter(d => cellLevel(d) === level).map(d => d.title).slice(0, 2) };
  });
  const years = (a.riskScan10?.top3 || []).slice(0, 3).map(t => ({
    year: t.year, grade: t.peakGrade, cross: t.crossAlertCount > 0,
    areas: (t.crossAlertDomains?.length ? t.crossAlertDomains : t.alertDomains).slice(0, 2).map(id => titles.get(id) || id),
  }));
  const timeline: Verdict['timeline'] = [];
  if (a.sajuDaeun?.current) timeline.push({ system: '사주 대운', now: `${a.sajuDaeun.current.pillar} (${a.sajuDaeun.current.startYear}~${a.sajuDaeun.current.endYear})`, next: a.sajuDaeun.next ? `${a.sajuDaeun.next.pillar} (${a.sajuDaeun.next.startYear}~)` : '' });
  if (a.ziweiDecade?.current) timeline.push({ system: '자미두수 대한', now: `${a.ziweiDecade.current.palaceName} (${a.ziweiDecade.current.years[0]}~${a.ziweiDecade.current.years[1]})`, next: a.ziweiDecade.next ? `${a.ziweiDecade.next.palaceName} (${a.ziweiDecade.next.startYear}~)` : '' });
  const first = areas[0], month = topMonths[0], year = years[0];
  const conclusion = first && month
    ? `${report.year}년에 가장 먼저 대비할 곳은 ${first.title}, 가장 무거운 달은 ${month.month}월이에요.${year ? ` 10년 안에서는 ${year.year}년을 가장 단단히 준비하세요.` : ''}`
    : `${report.year}년의 흐름을 달마다 나눠 살펴봐요.`;
  return { conclusion, areas, months: topMonths, years, timeline };
}

export type EvidenceCard = { month: number; period: string; saju: string[]; ziwei: string[]; alerts: string[]; breather: string };
export function monthEvidenceCards(analysis: HeukwolV3Analysis): EvidenceCard[] {
  return (analysis.monthsV3 || []).map(m => ({
    month: m.month, period: rangeLabel(m.start, m.end),
    saju: m.sajuSegments.map(s => cleanTerms(`${rangeLabel(s.start, s.end)} · ${s.pillar}월 · ${s.tenGod}`)),
    ziwei: m.ziweiSegments.map(z => cleanTerms(`${rangeLabel(z.start, z.end)} · ${z.label.replace(/^\d{4}년\s*/, '')}${z.huaJi ? ` · 화기 ${z.huaJi.star}(${z.huaJi.palaceName})` : ''}${z.supports?.length ? ` · ${z.supports.map(s => `${SUPPORT_LABELS[s.type] || s.type} ${s.star}(${s.palaceName})`).join(', ')}` : ''}`)),
    alerts: (m.mainAlerts || []).map(a => cleanTerms(`${a.domainTitle} ${a.grade} · ${a.crossAlert ? '두 체계 교차' : a.systemLabel} · ${rangeLabel(a.period.start, a.period.end)}`)),
    breather: m.breather ? `숨 돌릴 틈 ${rangeLabel(m.breather.start, m.breather.end)}` : '',
  }));
}

/** 원국·대운 관계 이름(예: 축·오 해(丑午害)). 엔진이 만든 이름 그대로, 내부 용어만 걸러 낸다. */
export function relationLabels(analysis: HeukwolV3Analysis) {
  const d = analysis.sajuDaeun;
  return {
    natal: (d?.natalRelations || []).map(r => cleanTerms(r.label)).filter(Boolean),
    daeun: (d?.current?.relations || []).map(r => cleanTerms(r.label)).filter(Boolean),
  };
}

export const chapterPart = (c: HeukwolV3Chapter) => c.part || (/^month-\d+$/.test(c.key) ? 'month' : '');
export const chapterMonth = (c: HeukwolV3Chapter) => { const m = c.key.match(/^month-(\d+)$/); return m ? Number(m[1]) : null; };
