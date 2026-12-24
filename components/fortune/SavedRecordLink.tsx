"use client";
import { useLocale } from '@/lib/i18n/useT';
import { recordsCopy } from '@/lib/records/copy';
import { savedRecordPath } from '@/lib/records/service-registry';
import KakaoSendToMe from '@/app/components/KakaoSendToMe';

/** A link only reopens a stored reading. Sending it is a separate, explicit user action. */
export default function SavedRecordLink({ source, id, allowKakaoMemo = false }: { source: string; id: string; allowKakaoMemo?: boolean }) {
  const locale = useLocale();
  const c = recordsCopy(locale);
  if (!id) return null;
  const button = 'inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--cd-border)] px-5 py-2 text-sm text-[var(--cd-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4';
  return <>
    <nav aria-label={c.title} className="my-6 flex flex-wrap justify-center gap-3"><a className={button} href={savedRecordPath(source,id)}>{c.open}</a><a className={button} href="/records/">{c.title}</a></nav>
    {allowKakaoMemo && locale === 'ko' && <KakaoSendToMe key={`${source}:${id}`} source={source} id={id} returnToRecords />}
  </>;
}
