"use client";

import { useEffect, useMemo, useRef } from "react";
import { getApiBaseUrl } from "@/app/_lib/api-config";
import { mountPublicReviews, renderReviewShell } from "@/js/public-reviews.mjs";
import "@/styles/public-reviews.css";

export default function HomePublicReviews({ service }: { service: "ggulggul" | "yeongnyangi" }) {
  const host = useRef<HTMLElement>(null);
  // Keep the host markup stable across parent updates. The shared renderer owns its contents.
  const shell = useMemo(() => ({ __html: renderReviewShell(service) }), [service]);
  useEffect(() => {
    if (host.current) return mountPublicReviews(host.current, { service, apiBase: getApiBaseUrl() || "", linkFeature: true });
  }, [service]);
  return <section ref={host} className="cd-public-reviews" data-service={service}
    aria-labelledby={"public-reviews-" + service} dangerouslySetInnerHTML={shell} />;
}
