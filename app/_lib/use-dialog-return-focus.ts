"use client";

import { useEffect, useRef } from "react";

/** Remember the actual opener across loading and content swaps. Clear it before navigating away. */
export function useDialogReturnFocus(open: boolean) {
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) return;
    const button = opener.current;
    opener.current = null;
    if (!button?.isConnected || button.disabled) return;

    const doc = button.ownerDocument;
    // A newly focused control or another open modal takes precedence.
    if (doc.activeElement && doc.activeElement !== doc.body) return;
    const covered = Array.from(doc.querySelectorAll('dialog[open], [aria-modal="true"]'))
      .some((panel) => !panel.contains(button) && panel.getAttribute("aria-hidden") !== "true" && panel.getClientRects().length > 0);
    if (!covered) button.focus({ preventScroll: true });
  }, [open]);

  return opener;
}
