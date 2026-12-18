"use client";

import { useState, type ReactNode } from "react";
import { masters, resultMood, sceneArt, sceneTitles, type Mood, type StorySystem } from "@/lib/fortune/today-scenes";
import type { FortuneScrollProps } from "./FortuneScroll";
import DailyShare from "./DailyShare";
import styles from "./daily-story.module.css";

type Props = {
  system: StorySystem;
  tomorrow?: boolean;
  encouragement?: string;
  personalized?: boolean;
  id: string;
  date: string;
  label: string;
  title: string;
  summary?: string;
  practice?: string;
  lucky?: FortuneScrollProps["lucky"];
  anchor?: string;
  /** 사주 개인 카드의 타고난 결 한 줄(월령 기준 일간, 종합 사주·상담과 같은 원본). 한국어 허브에만 온다. */
  temperament?: { label: string; line: string };
  footnote?: string;
  highlights?: string[];
  score?: number | null;
  master?: {insight:string; action:string; mood:string} | null;
  takeaway?: string;
  badge?: ReactNode;
  href: string;
  detailHref?: string;
  card?: number;
};

function SceneArt({ scene, mood, inset = false }: { scene: StorySystem; mood?: Mood; inset?: boolean }) {
  const [failed,setFailed] = useState(false);
  if (failed) return null;
  // Same local artwork for the page and the generated PNG. No remote image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={sceneArt(scene,mood)} width={750} height={500} alt={mood ? masters[scene] + "의 운세 삽화" : sceneTitles[scene][0]}
    className={inset ? styles.inset : styles.art} loading={inset ? "lazy" : "eager"}
    onError={() => setFailed(true)} />;
}

export default function DailyStory({
  id, system, label, date, title, summary, anchor, temperament, footnote, highlights, score, master, takeaway, badge,
  tomorrow = false, encouragement, personalized,
  lucky, practice, href, detailHref, card,
}: Props) {
  const [large, setLarge] = useState(false);
  const [plain, setPlain] = useState(false);
  const mood: Mood = system !== "number" && (master?.mood === "rise" || master?.mood === "pause")
    ? master.mood : resultMood(system,score,card,lucky?.number,practice);
  const day = tomorrow ? "내일" : "오늘";
  const caption = takeaway || master?.action || (system === "zodiac" || system === "animal" ? "오늘의 키워드 · " + title : sceneTitles[system][1].replace("오늘", day));
  const context = system === "zodiac" || system === "animal";
  const tarot = system === "tarot";

  return <div className={styles.reader} data-system={system} data-large={large}>
    <div className={styles.tools} role="group" aria-label="운세 읽기 설정">
      <button type="button" aria-pressed={plain} onClick={() => setPlain(!plain)}>{plain ? "그림 보기" : "글만 보기"}</button>
      <button type="button" aria-pressed={large} onClick={() => setLarge(!large)}>{large ? "기본 글씨" : "큰 글씨"}</button>
      <a href={"#" + id + "-share"}>공유하기</a>
    </div>
    <article id={id} aria-label={label + " " + day + "의 운세"} data-fortune-scroll className={styles.paper}>
      <header>
        <p className={styles.byline}>{masters[system]}의 {label} <span>{date.replace(/-/g, ". ")}</span></p>
        <h2>{caption}</h2>
      </header>
      {!plain && <SceneArt key={system + mood} scene={system} mood={mood}/>}
      <div className={styles.body}>
        {master && <div className={styles.practice}>
          <strong>{masters[system]}의 한마디</strong>
          <p>{master.insight}</p>
        </div>}
        {practice && !master && <div className={styles.practice}>
          <strong>{day}의 작은 실천</strong>
          <p>{practice}</p>
        </div>}
        {!tarot && <section className={styles.reading}>
          {!plain && <SceneArt key={system} scene={system} inset/>}
          <h3>{context ? "오늘의 흐름" : title}</h3>
          {anchor && <p className={styles.meta}>{master && <strong>{personalized ? "내 운세의 근거" : "공통 운세의 근거"}<br/></strong>}{anchor}</p>}
          {temperament && <p className={styles.meta}><strong>타고난 결 · {temperament.label}</strong><br/>{temperament.line}</p>}
          {badge || (context && score != null && <p className={styles.meta}>총운 {score}/10</p>)}
          {summary && <p className={styles.summary}>{summary}</p>}
          {!!highlights?.length && <ul>{highlights.map((line) => <li key={line}>{line}</li>)}</ul>}
          {footnote && <p className={styles.note}>{footnote}</p>}
        </section>}
        {lucky && <section className={styles.clues}>
          <dl>
            <div><dt>{day}의 색</dt><dd>{lucky.swatch && <i style={{backgroundColor:lucky.swatch}}/>}{lucky.colorKr}</dd></div>
            <div><dt>{day}의 숫자</dt><dd>{lucky.number}</dd></div>
          </dl>
          {master && practice && <p className={styles.note}><strong>{day}의 작은 실천</strong><br/>{practice}</p>}
          {lucky.why && <p className={styles.note}>{lucky.why}</p>}
        </section>}
        {tarot && <p className={styles.meta}>{title}</p>}
        {detailHref && <a data-html2canvas-ignore="true" className={styles.detail} href={detailHref}>분야별 운세 자세히 보기</a>}
        {encouragement && <p className={styles.closing}>{encouragement}</p>}
        <p className={styles.signature}>{masters[system]} · 꿀꿀 운세</p>
      </div>
    </article>
    <div className={styles.share} id={id + "-share"}>
      <DailyShare tomorrow={tomorrow} system={system} date={date} label={masters[system] + ' · ' + label} caption={caption}
        practice={encouragement || practice || ""} href={href} art={sceneArt(system,mood)}
        targetId={tarot ? undefined : id} fileName={id + "-" + date}/>
    </div>
  </div>;
}
