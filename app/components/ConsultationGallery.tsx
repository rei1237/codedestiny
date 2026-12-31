"use client";

import { useState } from "react";
import { POPULAR_SERVICES, SHOWCASE_QUESTIONS, serviceArtwork } from "@/js/core/popular-services.mjs";
import styles from "./home-recommendations.module.css";

const topics: Record<string, string[]> = {
  "사랑·궁합": ["love-secret-ai","master-love-codex","fortune-tea-house","karma-destiny-ai","nakshatra-ai","tarot-mindscan"],
  "일·돈": ["neo-operation-room","neo-consultation","new-year-ai","saju-sibyl"],
  "올해 운세": ["new-year-ai","heukwol","saju-sibyl"],
  "나의 기질": ["life-book-ai","fusion-fortune","fortune-chat","naming-ai","karma-destiny-ai"],
  "타로": ["tarot-mindscan","fortune-tea-house"],
};
const first = ["fusion-fortune","new-year-ai","heukwol","karma-destiny-ai","tarot-mindscan","nakshatra-ai","neo-operation-room","fortune-chat","naming-ai","saju-sibyl","neo-consultation"];
const ordered = [...first, ...POPULAR_SERVICES.map(service => service.id).filter(id => !first.includes(id))];

export default function ConsultationGallery() {
  const [active, change] = useState("전체");
  return <section id="catalog" aria-labelledby="catalogTitle" className={styles.gallery} data-cd-cross-sell="/">
    <div className={styles.titleRow}>
      <h2 id="catalogTitle">상담 둘러보기</h2>
      <a href="/ggulggul/services/">모든 운세 보기 <span aria-hidden="true">→</span></a>
    </div>
    <div role="group" aria-label="상담 주제" className={styles.choices}>
      {["전체", ...Object.keys(topics)].map(topic => <button key={topic} type="button" aria-pressed={topic === active} onClick={() => change(topic)}>{topic}</button>)}
    </div>
    <ul className={styles.covers}>
      {(topics[active] ?? ordered).map(id => {
        const service = POPULAR_SERVICES.find(row => row.id === id);
        const art = serviceArtwork(id);
        if (!service || !art) return null;
        return <li key={id}><a href={service.href} data-cd-target-service={service.id} data-cd-cta-placement="catalog">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...art} sizes="(max-width: 660px) 45vw, 340px" width="480" height="320" decoding="async" alt="" loading="lazy"/>
          <strong>{service.name}</strong>
          <span>{SHOWCASE_QUESTIONS[id as keyof typeof SHOWCASE_QUESTIONS]}</span>
          <b>{service.price.toLocaleString("ko-KR")}원{service.priceFrom && "부터"}</b>
        </a></li>;
      })}
    </ul>
  </section>;
}
