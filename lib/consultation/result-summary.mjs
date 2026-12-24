// 유료 상담 결과 화면 맨 위 요약(2026-12-24, 마스터 지시서 7-4).
// 화면은 components/fortune/ResultSummaryHeader.tsx 가 그린다.
//
// 이미 저장된 결과 필드에서만 뽑는다. 요청·생성·저장을 하지 않고, 필드가 없으면 그 조각을 비운다.
// 한 줄 결론은 상품이 한 줄로 저장한 필드만 받는다 — 장 본문의 첫 문장은 결론이 아닐 수 있어 쓰지 않는다
// (신년운세의 첫 문장은 장면 묘사다: worker/lib/new-year-counsel.js). 문장은 자르지 않는다.
import { normalizeActionPlan } from './action-plan.mjs';

export const RESULT_SUMMARY_LIMITS = Object.freeze({ keywords: 3, periods: 3, months: 12 });

/**
 * @typedef {'good' | 'caution' | 'steady'} SummaryTone
 * @typedef {{ month: number, tone: SummaryTone }} SummaryMonth
 * @typedef {{ period: string, text: string }} SummaryAction
 * @typedef {{
 *   conclusion: string,
 *   keywords: string[],
 *   good: string[],
 *   caution: string[],
 *   goodMonths: number[],
 *   cautionMonths: number[],
 *   action: SummaryAction | null,
 *   timeline: SummaryMonth[],
 * }} ResultSummary
 * @typedef {{
 *   conclusion?: unknown,
 *   keywords?: unknown,
 *   good?: unknown,
 *   caution?: unknown,
 *   months?: unknown,
 *   actionPlan?: unknown,
 *   actions?: unknown,
 * }} ResultSummaryInput
 */

const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).replace(/\s+/g, ' ').trim() : '');

function list(value, limit) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    const entry = text(item);
    if (!entry || out.includes(entry)) continue;
    out.push(entry);
    if (out.length === limit) break;
  }
  return out;
}

/**
 * 저장된 등급 낱말을 세 갈래로 옮긴다. 엔진이 쓰는 낱말만 안다:
 * 신년운세 timing 기회·주의·정비(worker/lib/new-year-counsel.js), 연애 비책 grade 최상·좋음·보통·주의(worker/lib/love-secret-ai-calendar.js).
 * 기회와 주의가 함께 든 달은 신년운세 엔진과 같이 정비로 본다. 모르는 낱말은 null 이라 그 달을 그리지 않는다.
 * @returns {SummaryTone | null}
 */
export function summaryToneOf(value) {
  const word = text(value);
  if (!word) return null;
  const good = word.includes('기회') || word === '최상' || word === '좋음';
  const caution = word.includes('주의');
  if (good && caution) return 'steady';
  if (good) return 'good';
  if (caution) return 'caution';
  if (word.includes('정비') || word === '보통') return 'steady';
  return null;
}

/** 달 번호(1~12). 숫자, "2027-03", "3월" 을 읽고 그 밖은 null. */
function monthOf(row) {
  const raw = row?.month;
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 1 && raw <= 12 ? raw : null;
  const iso = /^\d{4}-(\d{2})$/.exec(text(raw));
  const label = iso || /^(\d{1,2})월$/.exec(text(row?.monthLabel));
  const month = label ? Number(label[1]) : NaN;
  return month >= 1 && month <= 12 ? month : null;
}

function timelineOf(rows) {
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const row of rows) {
    const month = monthOf(row);
    const tone = summaryToneOf(row?.timing ?? row?.grade);
    if (month === null || tone === null || out.some((item) => item.month === month)) continue;
    out.push({ month, tone });
    if (out.length === RESULT_SUMMARY_LIMITS.months) break;
  }
  return out;
}

/** 저장된 시기 문구("9월", "4월·9월")에서 달 번호만 읽는다. */
function namedMonths(lines) {
  const out = new Set();
  for (const line of lines) {
    for (const match of line.matchAll(/(\d{1,2})월/g)) {
      const month = Number(match[1]);
      if (month >= 1 && month <= 12) out.add(month);
    }
  }
  return out;
}

/**
 * 카드와 달 띠가 서로 다른 말을 하지 않게 맞춘다(2026-12-25 화면 확인에서 발견).
 * 상품이 좋은 시기·주의할 시기로 저장한 달은 띠에서도 그 뜻으로 그린다. 양쪽에 다 든 달은 무난으로 둔다.
 * 띠에 없는 달을 새로 만들지는 않는다.
 */
function alignTimeline(timeline, good, caution) {
  const goodSet = namedMonths(good);
  const cautionSet = namedMonths(caution);
  if (!goodSet.size && !cautionSet.size) return timeline;
  return timeline.map((item) => {
    const isGood = goodSet.has(item.month);
    const isCaution = cautionSet.has(item.month);
    if (isGood && isCaution) return { month: item.month, tone: 'steady' };
    if (isGood) return { month: item.month, tone: 'good' };
    if (isCaution) return { month: item.month, tone: 'caution' };
    return item;
  });
}

/** @returns {SummaryAction | null} */
function actionOf(input) {
  const row = normalizeActionPlan({ actionPlan: input?.actionPlan }).actionPlan[0];
  if (row) return { period: row.period, text: row.action };
  const first = list(input?.actions, 1)[0];
  return first ? { period: '', text: first } : null;
}

/**
 * @param {ResultSummaryInput} [input]
 * @returns {ResultSummary}
 */
export function buildResultSummary(input) {
  const good = list(input?.good, RESULT_SUMMARY_LIMITS.periods);
  const caution = list(input?.caution, RESULT_SUMMARY_LIMITS.periods);
  const timeline = alignTimeline(timelineOf(input?.months), good, caution);
  const monthsOf = (tone) => timeline.filter((item) => item.tone === tone).map((item) => item.month).slice(0, RESULT_SUMMARY_LIMITS.periods);
  return {
    conclusion: text(input?.conclusion),
    keywords: list(input?.keywords, RESULT_SUMMARY_LIMITS.keywords),
    good,
    caution,
    goodMonths: monthsOf('good'),
    cautionMonths: monthsOf('caution'),
    action: actionOf(input),
    timeline,
  };
}

/** 요약 카드(좋은 시기·주의할 시기·지금 할 일)에 그릴 것이 있는가. */
export function hasSummaryCard(summary) {
  return Boolean(summary && (summary.good?.length || summary.caution?.length || summary.goodMonths?.length || summary.cautionMonths?.length || summary.action));
}

/** 그릴 조각이 하나라도 있는가. 없으면 화면은 요약을 내지 않는다. */
export function hasResultSummary(summary) {
  return Boolean(summary && (summary.conclusion || summary.keywords?.length || summary.timeline?.length || hasSummaryCard(summary)));
}
