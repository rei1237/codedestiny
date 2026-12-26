"use client";

import { useEffect, useState } from "react";
import { useTPick } from "@/lib/i18n/useT";
import Sheet from "../Sheet/Sheet";
import { hideGlobalNav } from "../Sheet/sheet-lock.mjs";
import styles from "./ChapterNav.module.css";

/** no: 전체에서 몇 번째 장인지. 일부 장만 완성됐을 때 준다. 없으면 목록 순서다. */
export type ChapterNavChapter = { id: string; title: string; no?: number };
export type ChapterFontScale = 1 | 2 | 3;

export type ChapterNavProps = {
  chapters: readonly ChapterNavChapter[];
  /** 지금 장의 id. */
  current: string;
  /** 전체 장 수. 일부 장만 완성됐을 때 준다. 없으면 목록 길이다. */
  total?: number;
  onSelect: (id: string) => void;
  /** 목차 시트 제목 앞에 붙는 상담 이름. */
  serviceName?: string;
  /** 글자 크기 3단. onFontScale 과 함께 줄 때만 버튼이 보인다. 값의 적용·저장은 호스트가 한다. */
  fontScale?: ChapterFontScale;
  onFontScale?: (next: ChapterFontScale) => void;
};

const FONT_KO: Record<ChapterFontScale, string> = { 1: "보통", 2: "크게", 3: "아주 크게" };

/** 결과 화면 아래에 고정되는 장 이동 막대. 이전·다음·목차(Sheet)·글자 크기. 본문 DOM 은 건드리지 않는다. */
export default function ChapterNav({ chapters, current, total: planned, onSelect, serviceName, fontScale, onFontScale }: ChapterNavProps) {
  const pick = useTPick(undefined, "ko");
  const t = (key: string, ko: string) => pick(`ds.chapterNav.${key}`, ko) || ko;
  const [open, setOpen] = useState(false);
  const total = chapters.length;
  // 하단 막대가 전역 하단 내비와 겹치지 않게, 떠 있는 동안 내비를 숨긴다.
  useEffect(() => (total ? hideGlobalNav() : undefined), [total]);
  if (!total) return null;

  const index = Math.max(0, chapters.findIndex((chapter) => chapter.id === current));
  const chapter = chapters[index];
  const count = `${chapter.no ?? index + 1} / ${planned ?? total}`;
  const tocLabel = t("toc", "목차");
  const go = (target: number) => { if (target >= 0 && target < total) onSelect(chapters[target].id); };

  return (
    <>
      <nav className={styles.bar} aria-label={t("label", "장 이동")}>
        <div className={styles.inner}>
          <button type="button" className={styles.toc} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`${tocLabel}, ${count} ${chapter.title}`}>
            <span className={styles.count}>{count}</span>
            <span className={styles.title}>{chapter.title}</span>
            <span className={styles.tocMark} aria-hidden="true">☰</span>
          </button>
          <button type="button" className={styles.step} onClick={() => go(index - 1)} disabled={index === 0} aria-label={t("prev", "이전 장")}>
            <span aria-hidden="true">‹</span>
          </button>
          <button type="button" className={styles.step} onClick={() => go(index + 1)} disabled={index >= total - 1} aria-label={t("next", "다음 장")}>
            <span aria-hidden="true">›</span>
          </button>
          {fontScale && onFontScale ? (
            <button
              type="button"
              className={styles.font}
              onClick={() => onFontScale(((fontScale % 3) + 1) as ChapterFontScale)}
              aria-label={`${t("font", "글자 크기")} ${t(`font${fontScale}`, FONT_KO[fontScale])}`}
            >
              <span aria-hidden="true">가</span>
              <small aria-hidden="true">{t(`font${fontScale}`, FONT_KO[fontScale])}</small>
            </button>
          ) : null}
        </div>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title={serviceName ? `${serviceName} ${tocLabel}` : tocLabel} size="sm">
        <ol className={styles.list}>
          {chapters.map((item, itemIndex) => {
            const active = itemIndex === index;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles.item}
                  aria-current={active ? "true" : undefined}
                  data-autofocus={active ? "" : undefined}
                  onClick={() => { setOpen(false); onSelect(item.id); }}
                >
                  <span className={styles.itemNo}>{item.no ?? itemIndex + 1}</span>
                  <span className={styles.itemTitle}>{item.title}</span>
                  {active ? <span className={styles.itemMark} aria-hidden="true">●</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </Sheet>
    </>
  );
}
