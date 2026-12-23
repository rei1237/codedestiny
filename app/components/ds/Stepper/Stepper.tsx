"use client";

import { useTPick } from "@/lib/i18n/useT";
import styles from "./Stepper.module.css";

export type StepperProps = {
  /** 지금 단계. 1부터 센다. */
  current: number;
  total: number;
  /** 지금 단계의 이름. 없으면 숫자와 막대만 보인다. */
  label?: string;
};

/** 진행 표시만 한다. 단계 제어는 lib/guided-flow/step-controller.mjs 가 맡는다. */
export default function Stepper({ current, total, label }: StepperProps) {
  const pick = useTPick(undefined, "ko");
  const max = Math.max(1, Math.floor(total));
  const now = Math.min(max, Math.max(1, Math.floor(current)));
  const count = `${now} / ${max}`;
  return (
    <div
      className={styles.stepper}
      role="progressbar"
      aria-label={label || pick("ds.stepper.label", "진행 단계") || "진행 단계"}
      aria-valuemin={1}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={count}
    >
      <div className={styles.head}>
        {label ? <span className={styles.label}>{label}</span> : null}
        <span className={styles.count}>{count}</span>
      </div>
      <div className={styles.track}>
        <span className={styles.fill} style={{ transform: `scaleX(${now / max})` }} />
      </div>
    </div>
  );
}
