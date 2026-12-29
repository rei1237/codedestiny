"use client";
import { useEffect, useRef, useState } from "react";
import { useServerPrice } from "@/app/hooks/useServerPrice";
import { renderFeatureDetailPanels, revealCraftedTranscript, type VisualDetail, type FeatureEdition } from "@/js/feature-detail-panels.mjs";
import { useFortunePromoActive } from "../hooks/useFortunePromo";
import { isFreeFortuneFeatureKey, normalizeFreeFortuneFeatureKey } from "@/lib/payment/free-fortune-policy.mjs";
import { fortuneReturnOffer } from "@/lib/marketing/fortune-return-offer.mjs";

export default function FeatureIntroductionActions({ detail, panel, edition }: { edition?: FeatureEdition; detail: Pick<VisualDetail, "slug" | "featureKey" | "featureKeyTo" | "priceFrom" | "accessType" | "href" | "ctaLabel">; panel?: VisualDetail }) {
  const price = useServerPrice({ featureKey: detail.featureKey || undefined });
  const upper = useServerPrice({ featureKey: detail.priceFrom ? undefined : detail.featureKeyTo || undefined });
  const [sticky, setSticky] = useState(false);
  const bottom = useRef<HTMLElement>(null);
  const range = detail.priceFrom && price.amountKRW > 0 ? `${price.label}부터` : detail.featureKeyTo && upper.amountKRW > price.amountKRW ? `${price.label} ~ ${upper.label}` : price.label;
  const promo = useFortunePromoActive();
  const listed = normalizeFreeFortuneFeatureKey(detail.featureKey);
  const offer = fortuneReturnOffer(listed);
  const currentlyFree = isFreeFortuneFeatureKey(detail.featureKey);
  const cta = listed && (promo === null || !currentlyFree) ? detail.ctaLabel.replace(/^무료로\s+/, "") : detail.ctaLabel;
  // A promotion may remove the free-access prefix. The underlying policy text stays protected.
  const liveCta = !/무료|이용권|결제|월정석|[0-9]원/.test(detail.ctaLabel);
  const ctaCopy = liveCta ? `service.${detail.slug}.cta` : undefined;
  const label = listed && promo === null ? "이용 조건 확인 중"
    : currentlyFree || (!listed && detail.accessType === "free") ? "무료"
    : offer?.kind === "bundle" ? "라이트 사주 풀이에 포함"
    : offer?.kind === "owned" ? "기존 구매 결과 다시 보기"
    : price.loading || (!detail.priceFrom && detail.featureKeyTo && upper.loading) ? "이용 가격 확인 중" : range || "시작 화면에서 이용 조건 확인";
  useEffect(() => {
    document.addEventListener('error', revealCraftedTranscript, true);
    document.querySelectorAll<HTMLImageElement>('.craftedDetail img').forEach(image => {
      if (image.complete && image.naturalWidth === 0) revealCraftedTranscript({ target: image });
    });
    return () => document.removeEventListener('error', revealCraftedTranscript, true);
  }, []);
  useEffect(() => {
    const slot = document.querySelector<HTMLElement>('[data-fortune-hero-action]');
    if (!slot) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const current = document.querySelector('[data-fortune-hero-action]');
      if (!current) return;
      const bottomTop = bottom.current?.getBoundingClientRect().top ?? Infinity;
      setSticky(current.getBoundingClientRect().bottom < 0 && bottomTop >= window.innerHeight);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, [detail.href, promo]);
  return <>
    {panel && <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: renderFeatureDetailPanels(
      { ...panel, ctaLabel: cta },
      { edition, liveCopy: true, liveCta, introOnly: promo === null, headingLevel: 2, startPriceLabel: label }
    ) }} />}
    <section ref={bottom} aria-label="기능 시작하기" className="featureIntroductionActions fortuneAction">
      <p role="status">{label}</p><a suppressHydrationWarning data-cd-copy={ctaCopy} href={detail.href}>{cta}</a>
    </section>
    <div className="fortuneSticky fortuneAction" hidden={!sticky}><div><p>{label}</p><a suppressHydrationWarning data-cd-copy={ctaCopy} href={detail.href}>{cta}</a></div></div>
  </>;
}
