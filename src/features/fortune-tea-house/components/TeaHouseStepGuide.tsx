"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "../styles/tea-novel.module.css";
import { useTeaHouseCopy } from "../lib/teaHouseCopy";

/**
 * 2026-12-25: 찻집 이용 순서 길잡이(찻잔 → 차 우리기 → 방식·질문 → 풀이).
 * 처음 온 손님에게는 그림 4컷으로 펼치고, 한 번 본 뒤에는 한 줄로 접는다(다시 펼칠 수 있다).
 * 단계 그림은 한 장면에 한 뜻: 찻잔·주전자·상담 노트·편지 봉투(renewal 소품, 투명 512²).
 */
type Props = { current: 1 | 2 | 3 | 4 };
const SEEN_KEY = "cd:tutorial:tea-house-steps:seen";
const STEP_ART = [
 "/images/fortune-tea-house/renewal/prop-teacup.webp",
 "/images/fortune-tea-house/renewal/prop-teapot.webp",
 "/images/fortune-tea-house/renewal/prop-notebook.webp",
 "/images/fortune-tea-house/renewal/prop-envelope.webp",
] as const;
const KO = {
 heading: "찻잔을 고르면 이렇게 이어져요",
 steps: [
  { title: "찻잔 고르기", body: "잔마다 상담 주제가 있어요. 고민에 가까운 잔을 골라요." },
  { title: "차 우리기", body: "연이가 차를 우리며 고른 주제를 확인해요." },
  { title: "방식·질문", body: "타로·사주·숙요점 중 하나를 고르고 질문을 적어요." },
  { title: "풀이 받기", body: "연이가 고른 방식으로 읽고 편지처럼 답해 드려요." },
 ],
 freeNote: "찻잔 고르기까지는 무료예요. 이용료는 상담 방식을 고를 때 먼저 안내해요.",
 open: "순서 보기", close: "접기", currentLabel: "지금 단계",
};
function readSeen() {
 try { return window.localStorage.getItem(SEEN_KEY) === "1"; } catch { return false; }
}
export default function TeaHouseStepGuide({ current }: Props) {
 const copy = useTeaHouseCopy("stepGuide", KO);
 // 잔 선택 화면은 클라이언트에서만 열린다(첫 단계는 landing) → 초기값에서 바로 읽어도 수화 불일치가 없다.
 const [open, setOpen] = useState(() => current === 1 && !readSeen());
 const toggle = () => setOpen(value => !value);
 // 한 번 펼쳐 본 손님은 다음 방문부터 한 줄로 접어 둔다.
 useEffect(() => {
  if (current !== 1) return;
  try { window.localStorage.setItem(SEEN_KEY, "1"); } catch { /* noop */ }
 }, [current]);
 return <nav className={styles.stepGuide} data-open={open} aria-label={copy.heading}>
  <div className={styles.stepGuideHead}>
   <p className={styles.stepGuideTitle}>{copy.heading}</p>
   <button type="button" className={styles.stepGuideToggle} aria-expanded={open} onClick={toggle}>{open ? copy.close : copy.open}</button>
  </div>
  <ol className={styles.stepList}>
   {copy.steps.map((step, index) => {
    const n = index + 1;
    return <li key={step.title} data-current={n === current} aria-current={n === current ? "step" : undefined}>
     {open && <Image className={styles.stepArt} src={STEP_ART[index]} alt="" width={512} height={512} sizes="96px" />}
     <span className={styles.stepNo} aria-hidden>{n}</span>
     <strong>{step.title}{n === current && <span className="sr-only"> · {copy.currentLabel}</span>}</strong>
     {open && <small>{step.body}</small>}
    </li>;
   })}
  </ol>
  {open && <p className={styles.stepFree}>{copy.freeNote}</p>}
 </nav>;
}
