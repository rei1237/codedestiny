"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDialogReturnFocus } from "@/app/_lib/use-dialog-return-focus";
import { ArrowLeft, Search, House } from "lucide-react";

import DiarySearchOverlay from "./DiarySearchOverlay";
import styles from "../_styles/diary.module.css";

const DIARY_TOP_BAR_TEXT = {
  ko: {
    back: "뒤로",
    home: "홈으로",
    search: "기록 검색",
    title: "달빛 다이어리",
  },
  en: {
    back: "Back",
    home: "Home",
    search: "Search entries",
    title: "Fortune Diary",
  },
} as const;

const copy = DIARY_TOP_BAR_TEXT.ko;

interface DiaryTopBarProps {
  /** 사람이 읽는 날짜 표기. 없으면 제목만 보인다. */
  subtitle?: string;
  embedded?: boolean;
  returnToProfile?: boolean;
}

/**
 * `/diary` 는 `CHROMELESS_ROUTES` 이자 `FEATURE_NAV_SELF_MANAGED_ROUTES` 라
 * 공용 back/home 이 렌더되지 않는다 — 그 의무를 이 바가 대신 진다.
 */
export default function DiaryTopBar({ subtitle, embedded = false, returnToProfile = false }: DiaryTopBarProps) {
  const router = useRouter();
  const [search, setSearch] = useState(false);
  const searchOpener = useDialogReturnFocus(search);

  const goBack = () => {
    if (returnToProfile) { router.push('/ggulggul/?action=dpOpenList'); return; }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/ggulggul/?action=dpOpenList");
  };

  return (
    <>
      <header className={styles.topBar}>
        {!embedded && <button type="button" className={styles.iconButton} onClick={goBack} aria-label={returnToProfile ? '프로필로 돌아가기' : copy.back}>
          <ArrowLeft size={21} strokeWidth={1.6} aria-hidden="true" />
        </button>}
        <h1 className={styles.topBarTitle}>
          {copy.title}
          {subtitle ? <span className={styles.topBarSub}>{subtitle}</span> : null}
        </h1>
        {/* 🔴 검색은 라우트가 아니라 오버레이다 — 개인 일기의 검색어를 URL·히스토리에
            남기지 않기 위해서다(`DiarySearchOverlay` 머리 주석). */}
        <button
          type="button"
          className={styles.iconButton}
          onClick={(event) => {
            searchOpener.current = event.currentTarget;
            setSearch(true);
          }}
          aria-expanded={search}
          aria-label={copy.search}
        >
          <Search size={21} strokeWidth={1.6} aria-hidden="true" />
        </button>
        {!embedded && <button
          type="button"
          className={styles.iconButton}
          onClick={() => router.push("/")}
          aria-label={copy.home}
        >
          <House size={21} strokeWidth={1.6} aria-hidden="true" />
        </button>}
      </header>
      {search ? <DiarySearchOverlay onClose={(restoreFocus) => {
        if (!restoreFocus) searchOpener.current = null;
        setSearch(false);
      }} /> : null}
    </>
  );
}
