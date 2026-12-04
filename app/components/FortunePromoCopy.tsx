"use client";

import type { ReactNode } from "react";
import { useFortunePromoActive } from "../hooks/useFortunePromo";

export default function FortunePromoCopy({ children, after = null }: { children: ReactNode; after?: ReactNode }) {
  return useFortunePromoActive() ? children : after;
}
