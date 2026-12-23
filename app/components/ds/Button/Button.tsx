import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonTier = "brand" | "primary" | "secondary" | "tertiary";

export type ButtonProps = {
  /** brand: 첫 화면의 대표 행동 하나. primary: 화면·섹션당 하나(결제 버튼은 금액을 라벨에 넣는다). secondary: 대안. tertiary: 이동·약관. */
  tier?: ButtonTier;
  size?: "md" | "lg";
  block?: boolean;
  /** true 면 눌리지 않고 aria-busy 를 건다. 라벨은 그대로 두어 폭이 바뀌지 않는다. */
  loading?: boolean;
  /** 주면 링크로 그린다. */
  href?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

/** 공통 버튼. 색·치수는 전부 --cd-* 토큰이라 테마(연이·네오·night·toss)를 따로 분기하지 않는다. */
export default function Button({ tier = "primary", size = "md", block = false, loading = false, href, children, className, disabled, type = "button", ...rest }: ButtonProps) {
  const cls = [styles.btn, styles[tier], size === "lg" ? styles.lg : "", block ? styles.block : "", className || ""].filter(Boolean).join(" ");
  const inactive = disabled || loading;
  if (href && !inactive) return <Link className={cls} href={href}>{children}</Link>;
  return (
    <button {...rest} type={type} className={cls} disabled={inactive} aria-busy={loading || undefined} data-loading={loading || undefined}>
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
