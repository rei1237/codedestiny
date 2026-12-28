"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Download, Grid2X2, Maximize2, RefreshCw, X } from "lucide-react";
import { base64Of, nativeExports } from "../talismans/native-export";
import { fittedWallpaper, normalizeScreen } from "../talismans/wallpaper-fit";
import catalog from "./wishes.json";
import hashes from "./wish-assets.json";

type WishId = keyof typeof hashes;
export function isWishId(id: string): id is WishId {
  return Object.prototype.hasOwnProperty.call(hashes, id);
}

const { masters, wishes } = catalog;
type MasterId = keyof typeof wishes[number]["blessings"];
const artRoot = "/assets/talismans/";
type Props = {
  id: string;
  locale: string;
  ko: boolean;
  native: boolean;
  editing: boolean;
  supported: boolean;
  busy: boolean;
  message: string;
  onChange: (id: string) => void;
  onOther: () => void;
  onPlace: () => void;
};

async function saveImage(url: string, id: string, paper: string) {
  const plugin = nativeExports();
  const fallback = { width: 1080, height: 2160 };
  const device = await plugin?.getScreenInfo?.().catch(() => undefined);
  const screen = device ? normalizeScreen(device.width, device.height)
    : window.innerWidth < 740 ? normalizeScreen(1080, 1080 * window.screen.height / window.screen.width) : fallback;
  const file = await fittedWallpaper(url, fallback, screen, 1, .5, paper, id + ".png", true);
  if (plugin) {
    const { status } = await plugin.exportImage({
      action: "save", fileName: file.name, base64: await base64Of(file), target: "home",
    });
    if (status === "cancelled") return false;
    if (status !== "saved") throw new Error("SAVE_FAILED");
  } else {
    const link = document.createElement("a");
    link.download = file.name;
    link.href = URL.createObjectURL(file);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return true;
}

// A changed selection must never inherit the preceding picture's ready state.
function useArtwork(id: string, widget: boolean) {
  const variant = widget ? "widget" : "wallpaper";
  const path = artRoot + (widget ? "widget/" : "wishes/") + id + ".webp";
  const [image, setImage] = useState<{ path: string; url?: string; failed?: boolean }>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    setImage(undefined);
    const controller = new AbortController();
    let url = "";
    async function load() {
      if (!isWishId(id)) throw new Error("UNKNOWN_WISH");
      const response = await fetch(path, { signal: controller.signal });
      if (!response.ok) throw new Error("MISSING_WISH");
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const actual = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      if (actual !== hashes[id][variant]) throw new Error("WRONG_WISH");
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
      const preview = new Image();
      preview.src = url;
      await preview.decode();
      if (!controller.signal.aborted) setImage({ path, url });
    }
    load().catch(() => {
      if (!controller.signal.aborted) setImage({ path, failed: true });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, path, variant, attempt]);
  return {
    image: image?.path === path ? image : undefined,
    retry: () => { setImage(undefined); retry(n => n + 1); },
  };
}

export function WishStudio({ id, locale, ko, native, supported, editing, busy, message, onChange, onOther, onPlace }: Props) {
  const [, masterId, wishId] = id.split("-");
  const master = masters.find(item => item.id === masterId)!;
  const wish = wishes.find(item => item.id === wishId)!;
  const [wallpaper, setWallpaper] = useState(false);
  const enlarged = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<"idle" | "saved" | "failed" | "cancelled">("idle");
  const widget = native && supported && !wallpaper;
  const { image, retry } = useArtwork(id, widget);
  const locked = busy || saving;
  const lang = ko ? "ko" : "en";
  const blessing = wish.blessings[master.id as MasterId].replace("\n", " ");
  const label = master[lang] + " · " + wish[lang] + (ko ? " 부적" : " charm");
  const saveLabel = ko ? "배경화면 저장하기" : "Save wallpaper";
  const widgetLabel = editing ? (ko ? "위젯 변경하기" : "Update widget") : (ko ? "위젯 추가하기" : "Add widget");
  const guidance = ko ? "저장한 이미지를 휴대폰 배경화면으로 설정해 주세요." : "Set the saved image as your phone wallpaper.";
  const saveMessage = result === "failed" ? (ko ? "저장하지 못했어요. 다시 시도하거나 원본을 열어 주세요." : "Try again or open the original image.")
    : result === "cancelled" ? (ko ? "저장을 취소했어요." : "Save cancelled.")
    : result === "saved" ? guidance
    : native && !supported ? (ko ? "이 기기에서는 부적을 배경화면으로 저장할 수 있어요." : "Save this charm as wallpaper on this device.")
    : guidance;

  function choose(nextMaster: string, nextWish: string) {
    setResult("idle");
    onChange(`wish-${nextMaster}-${nextWish}`);
  }

  async function save() {
    if (!image?.url || locked) return;
    setSaving(true);
    try {
      setResult(await saveImage(image.url, id, wish.paper) ? "saved" : "cancelled");
    } catch {
      setResult("failed");
    } finally {
      setSaving(false);
    }
  }

  return <main className="cd-wishes" lang={locale}>
    <header className="cd-wish-top">
      <a href="/" aria-label={ko ? "홈으로" : "Home"}><ArrowLeft size={21} aria-hidden /></a>
      <h1>{ko ? "나의 소원 부적" : "My wish charm"}</h1>
      <button type="button" disabled={locked} onClick={onOther}>
        {ko ? "다른 꾸미기" : "More styles"}<ChevronRight size={16} aria-hidden />
      </button>
    </header>
    <div className="cd-wish-layout">
      <figure className="cd-wish-stage" style={{ backgroundColor: wish.paper }}>
        {image?.url ? <img key={image.path} className={widget ? "is-widget" : "is-wallpaper"}
          src={image.url} alt={label + (widget ? "" : " · " + blessing)} />
          : image?.failed ? <div role="alert">
            <p>{ko ? "그림을 불러오지 못했어요." : "Unable to load artwork."}</p>
            <button type="button" onClick={retry}><RefreshCw size={16} aria-hidden />{ko ? "다시 시도하기" : "Try again"}</button>
          </div> : <span role="status">{ko ? "부적을 준비하고 있어요." : "Preparing your charm…"}</span>}
        {image?.url && !widget && <>
          <button className="cd-wish-zoom" type="button" aria-label={ko ? "배경화면 크게 보기" : "Enlarge wallpaper"}
            onClick={() => enlarged.current?.showModal()}><Maximize2 size={18} aria-hidden /></button>
          <dialog className="cd-wish-detail" ref={enlarged} aria-label={label}
            onClick={event => { if (event.target === event.currentTarget) enlarged.current?.close(); }}>
            <img src={image.url} alt={label + " · " + blessing} />
            <button type="button" aria-label={ko ? "닫기" : "Close"} onClick={() => enlarged.current?.close()}><X size={22} aria-hidden /></button>
          </dialog>
        </>}
      </figure>
      <section className="cd-wish-controls" aria-label={ko ? "부적 꾸미기" : "Customize charm"}>
        <fieldset disabled={locked}>
          <legend>{ko ? "어떤 복을 담을까요?" : "Choose a wish"}</legend>
          <div className="cd-wish-row">
            {wishes.map(item => <label key={item.id}>
              <input type="radio" name="wish" value={item.id} checked={wishId === item.id} onChange={() => choose(masterId, item.id)} />
              <span>{item[lang]}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset disabled={locked}>
          <legend>{ko ? "함께할 마스터" : "Choose a guide"}</legend>
          <div className="cd-wish-row cd-wish-masters">
            {masters.map(item => <label key={item.id}>
              <input type="radio" name="master" value={item.id} checked={masterId === item.id} onChange={() => choose(item.id, wishId)} />
              <span><img src={artRoot + "wishes/" + item.id + ".webp"} alt="" width="48" height="48" />
                {masterId === item.id && <Check size={16} aria-hidden />}{item[lang]}</span>
            </label>)}
          </div>
        </fieldset>
        <div className="cd-wish-action">
          <button type="button" className="cd-wish-primary" disabled={locked || !image?.url} onClick={widget ? onPlace : save}>
            {widget ? <Grid2X2 size={19} aria-hidden /> : <Download size={20} aria-hidden />}
            {locked ? (ko ? "준비하는 중…" : "Preparing…") : widget ? widgetLabel : saveLabel}
          </button>
          {native && supported && <button type="button" disabled={locked} onClick={() => { setWallpaper(widget); setResult("idle"); }}>
            {widget ? (ko ? "배경화면으로 보기" : "Preview wallpaper") : (ko ? "위젯으로 보기" : "Preview widget")}
            <ChevronRight size={16} aria-hidden />
          </button>}
          <p role="status" aria-live="polite">{widget ? message : saveMessage}</p>
          {!widget && image?.url && result !== "idle" && result !== "cancelled" &&
            <a href={image.url} target="_blank" rel="noreferrer">{ko ? "원본 이미지 열기" : "Open image"}</a>}
        </div>
      </section>
    </div>
  </main>;
}
