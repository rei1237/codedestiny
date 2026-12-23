"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTPick } from "@/lib/i18n/useT";
import { focusableIn, lockBodyScroll, trapTabTarget } from "./sheet-lock.mjs";
import styles from "./Sheet.module.css";

export type SheetProps = {
  open: boolean;
  /** 닫기 버튼·Esc·가림막 클릭에서 불린다. dismissible 이 false 면 불리지 않는다. */
  onClose: () => void;
  title: ReactNode;
  /** 768px 이상에서의 대화상자 폭. 모바일은 항상 화면 폭 하단 시트다. */
  size?: "sm" | "md";
  /** false 면 닫기 버튼이 없고 Esc·가림막으로 닫히지 않는다. 닫는 행동은 children 이 준다. */
  dismissible?: boolean;
  children: ReactNode;
};

type HostTheme = { theme?: string; master?: string };

/**
 * 공통 시트. 모바일은 하단 시트, 768px 이상은 가운데 대화상자.
 * 열리면 안쪽 [data-autofocus] → 첫 포커스 가능 요소 → 패널 순으로 포커스를 주고, 닫히면 열기 전 요소로 돌려준다.
 * 본문 스크롤 잠금은 sheet-lock 의 참조 계수를 쓴다(시트가 겹쳐도 마지막이 닫힐 때만 풀린다).
 * document.body 로 portal 하므로, 제자리의 data-cd-theme·data-cd-master 를 읽어 시트에 다시 붙인다.
 */
export default function Sheet({ open, onClose, title, size = "md", dismissible = true, children }: SheetProps) {
  const pick = useTPick(undefined, "ko");
  const closeLabel = pick("ds.sheet.close", "닫기") || "닫기";
  const titleId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HostTheme | null>(null);
  const shown = open && host !== null;

  useEffect(() => {
    if (!open) { setHost(null); return; }
    const anchor = anchorRef.current;
    setHost({
      theme: anchor?.closest<HTMLElement>("[data-cd-theme]")?.dataset.cdTheme,
      master: anchor?.closest<HTMLElement>("[data-cd-master]")?.dataset.cdMaster,
    });
  }, [open]);

  useEffect(() => {
    if (!shown) return;
    const panel = panelRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const release = lockBodyScroll();
    const preferred = panel?.querySelector<HTMLElement>("[data-autofocus]");
    const target = preferred || (panel ? focusableIn(panel)[0] : null) || panel;
    target?.focus({ preventScroll: true });
    preferred?.scrollIntoView({ block: "nearest" });
    return () => {
      release();
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [shown]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      // 겹친 시트에서 바깥 시트까지 닫히지 않게 한다(portal 이벤트는 React 트리로 올라간다).
      event.stopPropagation();
      if (dismissible) { event.preventDefault(); onClose(); }
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = focusableIn(panelRef.current);
    if (!items.length) { event.preventDefault(); return; }
    const target = trapTabTarget(items, document.activeElement, event.shiftKey);
    if (target) { event.preventDefault(); target.focus(); }
  };

  const onLayerClick = (event: MouseEvent<HTMLDivElement>) => {
    if (dismissible && event.target === event.currentTarget) onClose();
  };

  return (
    <>
      <span ref={anchorRef} hidden />
      {shown && host
        ? createPortal(
            <div className={styles.root} data-cd-theme={host.theme} data-cd-master={host.master}>
              <div className={styles.layer} onClick={onLayerClick}>
                <div
                  ref={panelRef}
                  className={`${styles.panel} ${size === "sm" ? styles.sm : styles.md}`}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={titleId}
                  tabIndex={-1}
                  onKeyDown={onKeyDown}
                >
                  <div className={styles.head}>
                    <h2 id={titleId} className={styles.title}>{title}</h2>
                    {dismissible ? (
                      <button type="button" className={styles.close} onClick={onClose} aria-label={closeLabel}>
                        <span aria-hidden="true">×</span>
                      </button>
                    ) : null}
                  </div>
                  <div className={styles.body}>{children}</div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
