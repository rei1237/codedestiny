import { normalizeActionPlan } from "./action-plan.mjs";

// 실천표 이름표의 로케일 값과 조판 PDF 용 표 변환(2026-12-16). 대표 상담(인생의 책·연애 비책·신년운세)의 화면·보관함·PDF가 함께 쓴다.
// 화면 컴포넌트는 components/fortune/ActionPlanBlock.tsx, 데이터 형식은 action-plan.mjs 가 정본이다.

export type ActionPlanTableLabels = { title: string; plan: string; period: string; action: string; why: string };

const LABELS: Record<string, ActionPlanTableLabels> = {
  ko: { title: "실천 계획", plan: "시기별 실천표", period: "시기", action: "실천", why: "이유" },
  en: { title: "Your action plan", plan: "What to do, and when", period: "When", action: "Do this", why: "Why" },
  ja: { title: "行動計画", plan: "時期ごとの行動表", period: "時期", action: "行動", why: "理由" },
  "zh-CN": { title: "行动计划", plan: "分阶段行动表", period: "时间", action: "行动", why: "理由" },
  "zh-TW": { title: "行動計畫", plan: "分階段行動表", period: "時間", action: "行動", why: "理由" },
  vi: { title: "Kế hoạch hành động", plan: "Việc cần làm theo thời điểm", period: "Khi nào", action: "Việc làm", why: "Lý do" },
  hi: { title: "कार्य योजना", plan: "समय के अनुसार कदम", period: "समय", action: "कदम", why: "कारण" },
  es: { title: "Tu plan de acción", plan: "Qué hacer y cuándo", period: "Cuándo", action: "Acción", why: "Motivo" },
  fr: { title: "Votre plan d'action", plan: "Que faire, et quand", period: "Quand", action: "Action", why: "Raison" },
  de: { title: "Ihr Aktionsplan", plan: "Was wann zu tun ist", period: "Wann", action: "Schritt", why: "Grund" },
  nl: { title: "Je actieplan", plan: "Wat je wanneer doet", period: "Wanneer", action: "Stap", why: "Reden" },
  ms: { title: "Pelan tindakan anda", plan: "Apa yang perlu dibuat dan bila", period: "Bila", action: "Tindakan", why: "Sebab" },
};
export const actionPlanLabels = (locale?: string | null): ActionPlanTableLabels => LABELS[String(locale || "ko")] || LABELS.en;

/** 저장된 실천표를 조판 PDF 의 격자 도표로 바꾼다. 행이 없으면 빈 배열이라 앞 판 기록의 PDF 는 그대로다. */
export function actionPlanFigures(data: unknown, locale?: string | null) {
  const rows = normalizeActionPlan(data).actionPlan;
  if (!rows.length) return [];
  const label = actionPlanLabels(locale);
  return [{
    kind: "grid" as const,
    title: label.plan,
    table: { headers: [label.period, label.action, label.why], rows: rows.map((row) => [row.period, row.action, row.why || "-"]), firstColumnMm: 24, align: "left" as const },
  }];
}
