"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTPick } from "@/lib/i18n/useT";
import Button from "../Button/Button";
import styles from "./Toast.module.css";

export type ToastType = "success" | "error" | "info";
export type ToastAction = { label: string; onClick: () => void };
type ToastItem = { id: number; message: string; type: ToastType; action?: ToastAction };

// 모듈 수준 싱글턴 — 기존 app/components/Toast.tsx 와 같은 형태지만 상태는 따로다.
let dispatch: ((item: Omit<ToastItem, "id">) => void) | null = null;
let nextId = 1;

/** ToastProvider 가 떠 있을 때만 보인다. 행동이 붙으면 더 오래 머문다. */
export function showToast(message: string, type: ToastType = "success", action?: ToastAction) {
  dispatch?.({ message, type, action });
}

const ICON: Record<ToastType, string> = { success: "✓", error: "!", info: "i" };
const TYPE_KO: Record<ToastType, string> = { success: "완료", error: "오류", info: "안내" };
const STAY_MS = 4000;
const STAY_WITH_ACTION_MS = 8000;

function ToastCard({ item, onRemove }: { item: ToastItem; onRemove: (id: number) => void }) {
  const pick = useTPick(undefined, "ko");
  const typeLabel = pick(`ds.toast.${item.type}`, TYPE_KO[item.type]) || TYPE_KO[item.type];
  const closeLabel = pick("ds.toast.close", "닫기") || "닫기";
  const { id, action } = item;

  useEffect(() => {
    const timer = setTimeout(() => onRemove(id), action ? STAY_WITH_ACTION_MS : STAY_MS);
    return () => clearTimeout(timer);
  }, [id, action, onRemove]);

  return (
    <div className={styles.toast} data-type={item.type}>
      <span className={styles.icon} role="img" aria-label={typeLabel}>{ICON[item.type]}</span>
      <p className={styles.message}>{item.message}</p>
      {action ? (
        <Button tier="tertiary" onClick={() => { action.onClick(); onRemove(id); }}>{action.label}</Button>
      ) : null}
      <button type="button" className={styles.close} onClick={() => onRemove(id)} aria-label={closeLabel}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** 앱에 한 번만 둔다. 오류는 role="alert", 나머지는 role="status" 영역에 쌓인다. */
export function ToastProvider() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    dispatch = (item) => setToasts((previous) => [...previous, { ...item, id: nextId++ }]);
    return () => { dispatch = null; };
  }, []);

  const remove = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  if (!mounted) return null;
  const cards = (items: ToastItem[]) => items.map((item) => <ToastCard key={item.id} item={item} onRemove={remove} />);

  // 라이브 영역은 항상 떠 있어야 새 토스트를 읽는다. 토스트마다 role 을 또 달면 두 번 읽는다.
  return createPortal(
    <div className={styles.viewport}>
      <div className={styles.region} role="alert">{cards(toasts.filter((toast) => toast.type === "error"))}</div>
      <div className={styles.region} role="status">{cards(toasts.filter((toast) => toast.type !== "error"))}</div>
    </div>,
    document.body,
  );
}
