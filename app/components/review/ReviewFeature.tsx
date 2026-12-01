"use client";
import Image from "next/image";
import { reviewLocalPath } from "@/js/review-public-contract.mjs";

export type ReviewFeatureData = { productName?: string; productImage?: string; productHref?: string };

export function ReviewFeature({ item }: { item: ReviewFeatureData }) {
  const src = reviewLocalPath(item.productImage);
  return <header className="flex min-w-0 items-center gap-3">
    {src && <Image unoptimized src={src} width={90} height={60} alt="" loading="lazy"
      className="h-[60px] w-[90px] shrink-0 rounded-lg object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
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
