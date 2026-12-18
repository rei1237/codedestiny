"use client";

import styles from "./purchase-flow.module.css";

/** Scroll only on initial arrival. A later poll must not steal focus from a reader. */
export function focusOrderSection(node: HTMLElement | null) {
  if (!node || typeof window === "undefined") return;
  window.requestAnimationFrame(() => {
    if (!node.isConnected || (document.activeElement !== document.body && document.activeElement !== node)) return;
    node.tabIndex = -1;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "start", behavior: "instant" });
  });
}

/** Presentation only. Each product owns its existing order lookup, retry and delivery controls. */
export function ExistingOrder({ completed, writing, needsAttention, onRefresh, resultId, className }: {
  completed?: boolean;
  writing?: boolean;
  needsAttention?: boolean;
  onRefresh?: () => void;
  resultId?: string;
  className?: string;
}) {
  return (
    <section className={`${styles.saved} ${className || ""}`} ref={focusOrderSection} aria-label="기존 상담">
      <p role="status">{completed ? "저장된 상담을 열었어요." : needsAttention
        ? "기존 주문의 상담 상태를 확인해 주세요."
        : writing ? "기존 주문으로 상담을 작성하고 있어요." : "주문과 상담 상태를 확인하고 있어요."}</p>
      <div>
        {completed && resultId && <a href={`#${resultId}`}>결과 읽기</a>}
        {!completed && onRefresh && <button type="button" onClick={onRefresh}>기존 주문 다시 확인하기</button>}
        <a href="/records/">보관함 보기</a>
      </div>
    </section>
  );
}
