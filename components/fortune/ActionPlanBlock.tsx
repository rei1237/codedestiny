import { useId } from "react";
import { hasActionPlanContent, normalizeActionPlan } from "@/lib/consultation/action-plan.mjs";
import styles from "./action-plan-block.module.css";

// 상담 결과의 공용 실천 블록(2026-12-15, 정본 docs/context/consultation-voice.md 5항).
// 강점·보완점은 가로 막대, 실천 방안은 시기별 표로 그린다. 저장된 구조화 JSON 만 읽고 요청·생성·결제를 하지 않는다.
// 데이터 형식과 정규화는 lib/consultation/action-plan.mjs, PDF 는 lib/pdf/action-plan.ts 가 같은 형식을 쓴다.
// 색은 토큰으로만: garden 은 꿀꿀 --cd-*(연이·네오 테마를 따라감), night 는 영냥이 --yn-*.

export type ActionPlanLabels = {
  title: string;
  strengths: string;
  improvements: string;
  help: string;
  plan: string;
  period: string;
  action: string;
  why: string;
};

export const ACTION_PLAN_DEFAULT_LABELS: ActionPlanLabels = {
  title: "실천 계획",
  strengths: "타고난 강점",
  improvements: "보완하면 좋은 점",
  help: "이렇게 하면 도움이 돼요",
  plan: "실천표",
  period: "시기",
  action: "실천",
  why: "이유",
};

type Props = {
  /** 구조화 JSON(actionPlan·strengths·improvements). 정규화는 컴포넌트가 한다. */
  data: unknown;
  tone?: "garden" | "night";
  labels?: Partial<ActionPlanLabels>;
};

export default function ActionPlanBlock({ data, tone = "garden", labels }: Props) {
  const id = useId();
  const plan = normalizeActionPlan(data);
  if (!hasActionPlanContent(plan)) return null;
  const copy = { ...ACTION_PLAN_DEFAULT_LABELS, ...labels };
  const titleId = `${id}-title`;
  return (
    <section className={styles.root} data-tone={tone} data-yn-night={tone === "night" ? "" : undefined} aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.title}>{copy.title}</h3>
      {plan.strengths.length > 0 && (
        <div className={styles.group} data-kind="strength">
          <h4 className={styles.groupTitle}>{copy.strengths}</h4>
          <ul className={styles.bars}>
            {plan.strengths.map((bar) => (
              <li key={bar.label} className={styles.bar}>
                <div className={styles.barHead}>
                  <span className={styles.barLabel}>{bar.label}</span>
                  <span className={styles.barValue}>{bar.score}</span>
                </div>
                <div className={styles.track} aria-hidden="true"><span className={styles.fill} style={{ width: `${bar.score}%` }} /></div>
                {bar.note && <p className={styles.note}>{bar.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {plan.improvements.length > 0 && (
        <div className={styles.group} data-kind="improve">
          <h4 className={styles.groupTitle}>{copy.improvements}</h4>
          <ul className={styles.bars}>
            {plan.improvements.map((bar) => (
              <li key={bar.label} className={styles.bar}>
                <div className={styles.barHead}>
                  <span className={styles.barLabel}>{bar.label}</span>
                  <span className={styles.barValue}>{bar.score}</span>
                </div>
                <div className={styles.track} aria-hidden="true"><span className={styles.fill} style={{ width: `${bar.score}%` }} /></div>
                {bar.help && (
                  <p className={styles.help}><span className={styles.helpLabel}>{copy.help}</span> {bar.help}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {plan.actionPlan.length > 0 && (
        <table className={styles.plan}>
          <caption className={styles.groupTitle}>{copy.plan}</caption>
          <thead>
            <tr>
              <th scope="col" className={styles.periodHead}>{copy.period}</th>
              <th scope="col">{copy.action}</th>
            </tr>
          </thead>
          <tbody>
            {plan.actionPlan.map((row, index) => (
              <tr key={`${index}-${row.period}`}>
                <th scope="row" className={styles.period}>{row.period}</th>
                <td className={styles.cell}>
                  <p className={styles.action}>{row.action}</p>
                  {row.why && <p className={styles.why}><span className={styles.whyLabel}>{copy.why}</span> {row.why}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
