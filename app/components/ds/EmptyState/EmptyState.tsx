import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export type EmptyStateProps = {
  title: ReactNode;
  description?: ReactNode;
  /** 행동 하나(ds Button). */
  action?: ReactNode;
  /** 장식 그림. 뜻이 없으므로 보조 기술에 숨긴다. */
  art?: ReactNode;
};

/** 비로그인·비어 있음: 한 줄 설명 + 행동 하나. */
export default function EmptyState({ title, description, action, art }: EmptyStateProps) {
  return (
    <section className={styles.root} role="status">
      {art ? <div className={styles.art} aria-hidden="true">{art}</div> : null}
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </section>
  );
}
