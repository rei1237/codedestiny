"use client";
import { useEffect, useRef, useState } from 'react';
import { getApiBaseUrl } from '@/app/_lib/api-config';
import { loadPublicReviews, renderPublicReviewState, renderReviewShell } from '@/js/public-reviews.mjs';
import '@/styles/public-reviews.css';
export default function HomePublicReviews({ service }: { service: 'ggulggul' | 'yeongnyangi' }) {
  const [content, setContent] = useState<string | undefined>(undefined);
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    let active: AbortController | undefined;
    let disposed = false;
    const refresh = async () => {
      active?.abort(); const controller = new AbortController(); active = controller;
      try {
        const data = await loadPublicReviews({ service, apiBase: getApiBaseUrl() || '', signal: controller.signal });
        if (!disposed && !controller.signal.aborted) setContent(renderPublicReviewState({ status: 'ready', ...data }));
      } catch { if (!disposed && !controller.signal.aborted) setContent(renderPublicReviewState({ status: 'error' })); }
    };
    retry.current = () => { void refresh(); };
    const onReturn = () => { if (document.visibilityState === 'visible') void refresh(); };
    setContent(undefined); void refresh();
    window.addEventListener('focus', onReturn); document.addEventListener('visibilitychange', onReturn);
    return () => { disposed = true; active?.abort(); window.removeEventListener('focus', onReturn); document.removeEventListener('visibilitychange', onReturn); };
  }, [service]);
  return <section className="cd-public-reviews" data-service={service} aria-labelledby={'public-reviews-' + service}
    onClick={event => { if ((event.target as HTMLElement).closest('[data-review-retry]')) retry.current(); }}
    dangerouslySetInnerHTML={{ __html: renderReviewShell(service, content) }} />;
}
