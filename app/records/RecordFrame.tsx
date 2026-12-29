"use client";
import type { ReactNode } from 'react';
import { Archive, ArrowLeft, MessageCircleHeart } from 'lucide-react';
import { useLocale } from '@/lib/i18n/useT';
import { recordsCopy } from '@/lib/records/copy';
import styles from './records.module.css';
import neoTheme from '@/src/features/neo-war-room/neo-operation-room-result.module.css';
export const recordButton = styles.button;
/** 진행 카드의 주 행동(채운 알약)과 보조 행동(밑줄 글자). 두 버튼이 같은 무게로 보이지 않게 한다. */
export const recordPrimaryAction = styles.recordOpen;
export const recordQuietAction = styles.recordReview;
const readingCovers = {
  garden: { src: '/images/yeoni/garden/yeoni-library-moonlight-v1-640.webp', width: 640, height: 427 },
  compatibility: { src: '/images/yeoni/compatibility.webp', width: 1080, height: 720 },
  neo: { src: '/images/records/neo-reading-320.webp', width: 320, height: 320 },
  yeongnyangi: { src: '/assets/yeongnyangi/hero.webp', width: 480, height: 480 },
};
export default function RecordFrame({ title, lead, children, view = 'library', reading = '', cover, paymentSurface = 'web' }: { title: string; lead?: string; children: ReactNode; view?: 'library' | 'hub' | 'result'; reading?: string; cover?: keyof typeof readingCovers; paymentSurface?: 'web' | 'toss' }) {
  const c = recordsCopy(useLocale());
  const useLetter = reading === 'tea' || cover === 'compatibility';
  const theme = view === 'library' ? styles.lightFrame : useLetter ? styles.letterFrame : [neoTheme.savedDocuments, styles.nightFrame].join(' ');
  return <main className={[styles.page, theme].join(' ')} data-record-view={view} data-reading-family={reading || undefined}>
    <div className={styles.frame}>
      <nav className={styles.navigation} aria-label={title}>
        <a className={styles.back} href={view === 'result' ? '/records/' : paymentSurface === 'toss' ? '/' : '/ggulggul/'}><ArrowLeft size={18} aria-hidden />{view === 'result' ? c.back : c.home}</a>
        {paymentSurface === 'toss' ? view === 'result' && <a className={styles.back} href="/"><ArrowLeft size={18} aria-hidden />{c.home}</a> : <a className={styles.back} href={view === 'hub' ? '/records/' : '/ggulggul/services/?view=consult'}>{view === 'hub' ? <Archive size={18} aria-hidden /> : <MessageCircleHeart size={18} aria-hidden />}{view === 'hub' ? c.title : c.hub}</a>}
      </nav>
      <header className={styles.heading} data-reading-cover={cover}>
        <div><h1 suppressHydrationWarning={view === "library"} data-cd-copy={view === "library" ? "records.title" : undefined}>{title}</h1>{lead && (view !== 'result' || lead !== title) && <p suppressHydrationWarning={view === "library"} data-cd-copy={view === "library" ? "records.lead" : undefined}>{lead}</p>}</div>
        {cover && <img className={styles.resultArt} {...readingCovers[cover]} alt="" decoding="async" />}
        {view === 'library' && <img src="/images/yeoni/garden/yeoni-library-moonlight-v1-640.webp" srcSet="/images/yeoni/garden/yeoni-library-moonlight-v1-640.webp 640w, /images/yeoni/garden/yeoni-library-moonlight-v1-960.webp 960w" sizes="(max-width: 680px) 100vw, 460px" alt="" width="640" height="427" className={styles.libraryArt} />}
        <span className={styles.flower} aria-hidden="true" />
      </header>
      {children}
    </div>
  </main>;
}
