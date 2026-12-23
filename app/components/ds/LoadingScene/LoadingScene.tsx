"use client";
import { useEffect, useState } from "react";
import MasterRoomScene, { type RoomMaster } from "@/app/components/expert-consulting/MasterRoomScene";
import { GENERATION_ARCHIVE_LABEL, GENERATION_SLOW_AFTER_MS, LEAVE_SAFE_NOTICE, resolveGenerationCount } from "@/components/fortune/GenerationProgress";
import { useTPick } from "@/lib/i18n/useT";
import Button from "../Button/Button";
import styles from "./LoadingScene.module.css";

export type LoadingSceneProps = {
  /** 상담실 장면. 영상이 있는 마스터만 영상이고 나머지는 정지 이미지다(MasterRoomScene 이 정한다). */
  master?: RoomMaster;
  title: string;
  /** 서버가 돌려준 실제 완성 수. total 이 0 보다 클 때만 막대와 "3 / 8" 을 보여 준다. */
  completed?: number | null;
  total?: number | null;
  /** 단계 이름 목록. 실제 완성 수가 있을 때만 완료·진행 중을 표시한다. */
  steps?: readonly string[];
  /** 다시 볼 곳. 주면 "자리를 비워도 남는다"는 안내와 링크를 보여 준다. */
  archiveHref?: string;
  slowAfterMs?: number;
};

/** 생성 대기 화면. 가짜 퍼센트를 만들지 않는다 — 실제 개수가 없으면 끝을 모르는 막대만 보여 준다. */
export default function LoadingScene({ master, title, completed, total, steps, archiveHref, slowAfterMs = GENERATION_SLOW_AFTER_MS }: LoadingSceneProps) {
  const pick = useTPick(undefined, "ko");
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(timer);
  }, [slowAfterMs]);
  const count = resolveGenerationCount(completed, total);
  const countText = count ? `${count.completed} / ${count.total}` : "";
  const slowText = pick("ds.loadingScene.slow", "평소보다 오래 걸려요") || "평소보다 오래 걸려요";

  return (
    <section className={styles.root} data-mode={count ? "determinate" : "indeterminate"}>
      {master ? <MasterRoomScene master={master} /> : null}
      <h2 className={styles.title}>{title}</h2>

      {count ? (
        <div className={styles.track} role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={count.total} aria-valuenow={count.completed} aria-valuetext={countText}>
          <span className={styles.fill} style={{ transform: `scaleX(${count.completed / count.total})` }} />
        </div>
      ) : (
        <div className={styles.track} aria-hidden="true"><span className={styles.sweep} /></div>
      )}

      <div className={styles.live} aria-live="polite" aria-atomic="true">
        {count ? <p className={styles.count}>{countText}</p> : null}
        {slow ? <p className={styles.slow}>{slowText}</p> : null}
      </div>

      {steps && steps.length > 0 ? (
        <ol className={styles.steps}>
          {steps.map((label, index) => {
            const state = !count ? undefined : index < count.completed ? "done" : index === count.completed ? "current" : "pending";
            return (
              <li key={`${index}-${label}`} className={styles.step} data-state={state} aria-current={state === "current" ? "step" : undefined}>
                <span className={styles.marker}>{state === "done" ? "✓" : state === "current" ? "▸" : ""}</span>
                {label}
              </li>
            );
          })}
        </ol>
      ) : null}

      {archiveHref ? (
        <div className={styles.leave}>
          <p>{LEAVE_SAFE_NOTICE}</p>
          <Button tier="tertiary" href={archiveHref}>{GENERATION_ARCHIVE_LABEL}</Button>
        </div>
      ) : null}
    </section>
  );
}
