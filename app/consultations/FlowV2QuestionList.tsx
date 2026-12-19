"use client";
// FLOW_V2 "상담" 탭(2026-12-19 확정 ②): 질문을 받는(me+question) 카탈로그 상품을 상담 목록 맨 위에 보여 준다.
// 새 라우트를 만들지 않고 기존 /consultations/ 화면을 쓴다. 문구는 catalog 네임스페이스 사전에서 고르고,
// 사전이 없으면 한국어 원문(ko/catalog.json)을 그대로 쓴다.
import { ArrowUpRight } from 'lucide-react';
import { listHomeCatalog } from '@/lib/catalog/product-catalog';
import { SERVICES_PAGE_PATH } from '@/lib/catalog/services-directory.mjs';
import koCatalog from '@/public/i18n/ko/catalog.json';
import { useLocale, useTPick } from '@/lib/i18n/useT';
import { consultationCopy } from './consultation-copy';
import styles from './consultations.module.css';

type KoCatalog = { catalog: { items: Record<string, { title?: string; hook?: string; world?: string }>; consultTab: Record<string, string>; sheet: Record<string, string> } };
const ko = (koCatalog as unknown as KoCatalog).catalog;
export const FLOW_V2_QUESTION_ITEMS = listHomeCatalog().filter((item) => item.inputs === 'me+question');

export default function FlowV2QuestionList() {
  const pick = useTPick('catalog');
  const open = consultationCopy(useLocale()).open;
  const text = (key: string, fallback: string) => pick(key, fallback) || fallback;
  const won = (amount: number) => text('catalog.sheet.won', ko.sheet.won).replace('{amount}', amount.toLocaleString('ko-KR'));
  return <section id="ask" className={styles.section} aria-labelledby="ask-title" data-flow-v2-consult-tab>
    <div className={styles.sectionHeading}>
      <h2 id="ask-title">{text('catalog.consultTab.title', ko.consultTab.title)}</h2>
      <p>{text('catalog.consultTab.lead', ko.consultTab.lead)}</p>
    </div>
    <div className={styles.rows}>
      {FLOW_V2_QUESTION_ITEMS.map((item) => {
        const copy = ko.items[item.id] || {};
        const title = text(item.titleKey, copy.title || item.id);
        return <article key={item.id} className={`${styles.row} ${styles.rowText}`} data-catalog-id={item.id}>
          <div className={styles.rowBody}>
            <h3>{title}</h3>
            {copy.hook ? <p className={styles.description}>{text(String(item.hookKey), copy.hook)}</p> : null}
            <p className={styles.prices}>{won(item.price)}</p>
          </div>
          <a className={styles.rowLink} href={`/consultations/${item.id}/`} aria-label={`${title} · ${open}`}>
            {open}<ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </article>;
      })}
    </div>
    <p><a className={styles.rowLink} href={SERVICES_PAGE_PATH}>{text('catalog.consultTab.seeAll', ko.consultTab.seeAll)}<ArrowUpRight size={14} aria-hidden="true" /></a></p>
  </section>;
}
