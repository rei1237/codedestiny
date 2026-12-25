"use client";

import { useTPick } from "@/lib/i18n/useT";
import { TUTORIAL_IDS, TUTORIAL_NAMESPACE } from "@/lib/tutorial/tutorial-webtoons.mjs";
import koDictionary from "@/public/i18n/ko/tutorial.json";
import TutorialWebtoon from "./TutorialWebtoon";
import styles from "./tutorial-webtoon.module.css";

/** 이용 안내 웹툰 다시 보기 — 자동으로는 한 번만 뜨는 안내 4종을 도움말 화면에서 언제든 다시 연다. */
export default function TutorialReplayShelf() {
  const pick = useTPick(TUTORIAL_NAMESPACE, "ko");
  const ui = koDictionary.tutorial.ui;
  return (
    <section className={styles.shelf} aria-labelledby="tutorial-replay-title" data-tutorial-replay>
      <h2 id="tutorial-replay-title" className={styles.shelfTitle}>{pick("tutorial.ui.replayTitle", ui.replayTitle) || ui.replayTitle}</h2>
      <p className={styles.shelfLead}>{pick("tutorial.ui.replayLead", ui.replayLead) || ui.replayLead}</p>
      {TUTORIAL_IDS.map((id) => <TutorialWebtoon key={id} id={id} mode="replay" />)}
    </section>
  );
}
