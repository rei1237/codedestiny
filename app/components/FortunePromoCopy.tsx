"use client";

import type { ReactNode } from "react";
import { useFortunePromoActive } from "../hooks/useFortunePromo";

export default function FortunePromoCopy({ children, after = null }: { children: ReactNode; after?: ReactNode }) {
  return useFortunePromoActive() ? children : after;
}

// Rendered only while the browser clock is unknown (server HTML and the hydration pass).
// For empty layout holds that keep promo content from pushing the page; never put promo copy here.
export function FortunePromoPending({ children }: { children: ReactNode }) {
  return useFortunePromoActive() === null ? children : null;
}
