"use client";
// 홈 `/` 추천 상담과 인기 순위. 그리기·요청·분석은 js/core/popular-top5.mjs 가 맡는다.
// 즉시 표시(2026-11-22): 정적 CSS(styles/popular-top5.css)와 SSR 스켈레톤으로 첫 페인트부터 예화 프레임을 보이고,
// 순위를 불러오지 못하면 운영진이 고른 상담을 안내한다.
import { useEffect, useRef, useState } from 'react';
import { mountPopularTop5, popularTop5SkeletonHtml, POPULAR_TOP5_SHOWCASE_TITLE } from '@/js/core/popular-top5.mjs';
import '@/styles/popular-top5.css';

const SKELETON = { __html: popularTop5SkeletonHtml({ showcase: true }) };

export default function PopularTop5() {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // 개발 모드 이중 실행에서도 한 번만 채운다 — 두 번째 호출은 'loading' 을 보고 바로 false 를 돌려주므로
    // 숨김 판단은 모듈이 남긴 'failed' 표식으로만 한다.
    mountPopularTop5(node, { surface: 'home', removeOnFail: false })
      .then((ok) => { if (!ok && node.dataset.cdPop5State === 'failed') setHidden(true); })
      .catch(() => setHidden(true));
  }, []);

  if (hidden) return null;
  // 서버에서 추천 제목으로 시작하고, 모듈이 실제 제목을 aria-labelledby로 연결한다.
  return <section ref={ref} className="cd-pop5" data-cd-pop5-showcase="" data-cd-no-trans data-cd-korean-only
    aria-label={POPULAR_TOP5_SHOWCASE_TITLE} dangerouslySetInnerHTML={SKELETON} suppressHydrationWarning />;
}
