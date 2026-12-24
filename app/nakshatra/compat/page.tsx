"use client";

import styles from '../library.module.css';
import Link from "next/link";
import NakshatraCompatClient from "./NakshatraCompatClient";
import { useNakshatraPriceCopy } from "../_lib/copy";
import { useImageAlt } from "@/lib/i18n/useImageAlt";

export default function NakshatraCompatPage() {
  const imgAlt = useImageAlt();
  const copy = useNakshatraPriceCopy("compatPriceLabel");
  return (
    <main className={styles.page}>

      <div className="mx-auto w-full max-w-2xl">
        <nav className="mb-6 text-sm">
          <Link href="/nakshatra" className="text-amber-100/80 transition hover:text-amber-100">{copy.backToHubLink}</Link>
        </nav>
        <img className={styles.banner} src="/images/nakshatra/moonlight-library-960.webp" srcSet="/images/nakshatra/moonlight-library-480.webp 480w, /images/nakshatra/moonlight-library-960.webp 960w, /images/nakshatra/moonlight-library-1672.webp 1672w" sizes="(max-width: 760px) calc(100vw - 40px), 900px" width="1672" height="941" alt={imgAlt("nakshatraCompatLibrary", "두 사람의 별을 펼치는 달빛 서고")} />
        <header className="mb-7 text-center">
          <h1 className="mt-3 break-keep text-3xl font-bold leading-tight text-slate-50 md:text-4xl">{copy.compatPageQuestion || copy.compatPageHeading}</h1>
          <p className="mx-auto mt-4 max-w-md break-keep text-sm leading-7 text-slate-300">
            {copy.compatPageSub}
          </p>
        </header>
        <p className={styles.notice}>{copy.compatPriceLabel && <>궁합 {copy.compatPriceLabel} · </>}개인 AI 상담을 구매하지 않아도 이용할 수 있어요.</p>
        <NakshatraCompatClient />
      </div>
    </main>
  );
}
