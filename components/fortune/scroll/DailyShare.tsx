"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Download, Link2, Share2, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useCaptureShare } from "./useCaptureShare";
import { dailyShareUrl, renderDailyImage, type DailyImage } from "./daily-share-image";
import styles from "./daily-share.module.css";

export type DailyShareProps = DailyImage & {
  href: string;
  targetId?: string;
  fileName?: string;
};

export default function DailyShare(props: DailyShareProps) {
  // A result change must discard the previous preview and its ready-to-share file.
  const adapt = (text: string) => props.tomorrow ? text.replaceAll("오늘", "내일") : text;
  return <SharePanel key={JSON.stringify(props)} {...props}
    label={adapt(props.label)} caption={adapt(props.caption)} practice={adapt(props.practice)} />;
}

function SharePanel({ tomorrow = false, system, label, date, art, caption, practice, href, targetId, fileName }: DailyShareProps) {
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState(false);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(false);
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const day = tomorrow ? "내일" : "오늘";
  const period = tomorrow ? "tomorrow" : "today";
  const link = dailyShareUrl(system, href, tomorrow);
  const base = period + "-" + system + "-" + date;
  const full = useCaptureShare({ targetId: targetId || "", fileName: tomorrow ? base : fileName || base, shareTitle: label, shareText: "" });
  function record(stage: string) {
    trackEvent("daily_comic_share", { stage, period, system, format: story ? "story" : "square" });
  }

  useEffect(() => {
    if (!open) return;
    let gone = false;
    let url = "";
    renderDailyImage({ tomorrow, system, label, date, art, caption, practice }, story).then(blob => {
      if (gone) return;
      const file = new File([blob], base + (story ? "-story" : "-square") + ".png", { type: "image/png" });
      url = URL.createObjectURL(file);
      setPreview({ file, url });
    }).catch(() => {
      if (!gone) {
        setFailed(true);
        trackEvent("daily_comic_share", { stage: "image_failed", period, system, format: story ? "story" : "square" });
      }
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, tomorrow, period, system, label, date, art, caption, practice, story, base, retry]);

  function reset() {
    setNotice("");
    setManual(false);
    setPreview(null);
    setFailed(false);
  }
  function save() {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview.url;
    a.download = preview.file.name;
    a.click();
    setNotice("저장이 시작되지 않으면 그림을 길게 눌러 주세요.");
    record("save");
  }
  async function share() {
    if (!preview || sending) return;
    setSending(true);
    setNotice("");
    try {
      const files = [preview.file];
      if (!navigator.share || !navigator.canShare?.({ files })) {
        save();
        setNotice("이 기기에서는 저장한 그림을 직접 보내 주세요. 저장이 안 되면 그림을 길게 눌러 주세요.");
        record("fallback");
        return;
      }
      await navigator.share({ files, title: "꿀꿀 운세", text: "너의 " + day + "은 어때? " + link });
      record("shared");
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") {
        setNotice("공유 창을 열지 못했어요. 그림을 저장하거나 링크를 복사해 주세요.");
        record("error");
      }
    } finally {
      setSending(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice("친구가 자기 운세를 볼 수 있는 링크를 복사했어요.");
      record("copy");
    } catch {
      setManual(true);
      setNotice("아래 주소를 선택해 복사해 주세요.");
    }
  }
  return <div className={styles.root}>
    <button ref={trigger} type="button" aria-haspopup="dialog" className={styles.primary}
      onClick={() => { dialog.current?.showModal(); setOpen(true); record("open"); }}>
      <Share2 size={18} aria-hidden="true" /> {day}의 한 컷 공유하기
    </button>
    {targetId && <button type="button" disabled={!!full.busy} onClick={full.save}>
      <Download size={16} aria-hidden="true" />{full.busy ? "저장 준비 중…" : "전체 결과 이미지 저장"}
    </button>}
    {full.notice && <p role="status">{full.notice}</p>}
    <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog}
      onClose={() => { setOpen(false); reset(); trigger.current?.focus(); }}>
      <header><h3 id={titleId}>{day}의 한 컷</h3>
        <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}><X aria-hidden="true" size={22} /></button>
      </header>
      <div className={styles.formats} role="group" aria-label="이미지 비율">
        {[false, true].map(value => <button type="button" key={String(value)} aria-pressed={value === story}
          disabled={sending} onClick={() => { if (value !== story) { reset(); setStory(value); } }}>
          {value ? "스토리 9:16" : "정사각형 1:1"}
        </button>)}
      </div>
      <div className={styles.preview}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- transient local PNG, identical to the downloadable file
          <img src={preview.url} alt={[label, date, caption, practice].join(" · ")} width={1080} height={story ? 1920 : 1080} />
        ) : failed ? <div role="alert">그림을 만들지 못했어요.
          <button type="button" onClick={() => { reset(); setRetry(value => value + 1); }}>다시 시도하기</button>
        </div> : <p role="status">그림을 준비하고 있어요.</p>}
      </div>
      <p>그림에는 위 내용만 담겨요. 링크를 열면 친구가 자신의 {day} 운세를 볼 수 있어요.</p>
      <button type="button" className={styles.primary} disabled={!preview || sending} onClick={share}>
        <Share2 aria-hidden="true" size={18} />{sending ? "공유 중…" : "그림 공유하기"}
      </button>
      <div className={styles.row}>
        <button type="button" onClick={save} disabled={!preview || sending}><Download aria-hidden="true" size={17} />이미지 저장</button>
        <button type="button" onClick={copy}><Link2 aria-hidden="true" size={17} />링크 복사</button>
      </div>
      <p role="status">{notice}</p>
      {manual && <input aria-label="친구에게 보낼 주소" readOnly value={link} onFocus={e => e.currentTarget.select()} />}
    </dialog>
  </div>;
}
