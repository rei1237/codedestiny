"use client";
import Image from "next/image";
import { reviewImageSrcSet, reviewLocalPath } from "@/js/review-public-contract.mjs";

export type ReviewFeatureData = { productName?: string; productImage?: string; productHref?: string };

export function ReviewFeature({ item }: { item: ReviewFeatureData }) {
  const src = reviewLocalPath(item.productImage);
  const srcSet = reviewImageSrcSet(item.productImage);
  // 후기마다 어떤 상담인지 바로 보이도록 상품 그림을 카드 폭 전체 3:2 로 크게 둔다.
  return <header className="flex min-w-0 flex-col gap-3">
    {src && (srcSet
      ? <img src={src} srcSet={srcSet} sizes="(max-width: 760px) 92vw, 360px" width={320} height={213} alt="" loading="lazy" decoding="async"
        className="aspect-[3/2] h-auto w-full rounded-xl object-cover" onError={event => { event.currentTarget.hidden = true; }} />
      : <Image unoptimized src={src} width={320} height={213} alt="" loading="lazy"
        className="aspect-[3/2] h-auto w-full rounded-xl object-cover" onError={event => { event.currentTarget.hidden = true; }} />)}
    <strong className="break-words">{item.productName || "상담 후기"}</strong>
  </header>;
}

export function ReviewDestination({ item }: { item: ReviewFeatureData }) {
  const href = reviewLocalPath(item.productHref);
  return href ? <a className="mt-2 inline-flex min-h-11 items-center gap-2 self-start font-semibold underline underline-offset-4 focus-visible:outline"
    href={href} aria-label={item.productName + " 상담 살펴보기"}>이 상담 살펴보기 <span aria-hidden="true">→</span></a> : null;
}

export function ReviewBody({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  const chars = Array.from(text);
  const excerpt = chars.slice(0, 160).join("");
  if (chars.length <= 160) return <p className={className}>{text}</p>;
  return <div className={className}>
    <p>{excerpt}…</p>
    <details><summary className="min-h-11 cursor-pointer py-3 font-semibold focus-visible:outline">후기 이어 읽기</summary>
      <p>{chars.slice(160).join("")}</p>
    </details>
  </div>;
}
