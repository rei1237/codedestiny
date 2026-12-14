// 상담 실천 방안의 공용 데이터 형식(2026-12-15, 정본 docs/context/consultation-voice.md 5항).
// 화면(components/fortune/ActionPlanBlock.tsx)과 PDF(lib/pdf/action-plan.ts)가 같은 정규화를 쓴다.
//
// 입력은 LLM이나 엔진이 만든 구조화 JSON이다. 규칙 17에 따라 거부하지 않고 고친다:
// 빈 칸·점수 없는 항목은 버리고, 점수는 0~100 정수로 맞추고, 개수는 상한까지만 싣는다. 문장은 자르지 않는다.

export const ACTION_PLAN_SCHEMA = 'consultation-action-plan-v1';
export const ACTION_PLAN_LIMITS = Object.freeze({ rows: 12, bars: 6 });

/**
 * @typedef {{ period: string, action: string, why: string }} ActionPlanRow
 * @typedef {{ label: string, score: number, note?: string }} StrengthBar
 * @typedef {{ label: string, score: number, help?: string }} ImprovementBar
 * @typedef {{ actionPlan: ActionPlanRow[], strengths: StrengthBar[], improvements: ImprovementBar[] }} ActionPlanData
 */

const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).replace(/\s+/g, ' ').trim() : '');
function score(value) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number) ? Math.round(Math.min(100, Math.max(0, number))) : null;
}
function bars(list, extraKey) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    const label = text(item?.label);
    const value = score(item?.score);
    if (!label || value === null) continue;
    const extra = text(item?.[extraKey]);
    out.push(extra ? { label, score: value, [extraKey]: extra } : { label, score: value });
    if (out.length === ACTION_PLAN_LIMITS.bars) break;
  }
  return out;
}

/** @returns {ActionPlanData} */
export function normalizeActionPlan(input) {
  const rows = [];
  for (const row of Array.isArray(input?.actionPlan) ? input.actionPlan : []) {
    const period = text(row?.period);
    const action = text(row?.action);
    if (!period || !action) continue;
    rows.push({ period, action, why: text(row?.why) });
    if (rows.length === ACTION_PLAN_LIMITS.rows) break;
  }
  return { actionPlan: rows, strengths: bars(input?.strengths, 'note'), improvements: bars(input?.improvements, 'help') };
}

/** 그릴 것이 하나라도 있는가. 없으면 화면·PDF 모두 아무것도 내지 않는다. */
export function hasActionPlanContent(data) {
  return Boolean(data && (data.actionPlan?.length || data.strengths?.length || data.improvements?.length));
}
