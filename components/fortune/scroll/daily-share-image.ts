import { BRAND_FACTS } from "../../../lib/brand/brand-facts.mjs";

export type DailyImage = {
  tomorrow?: boolean;
  system: "saju" | "sukuyo" | "vedic" | "number" | "tarot" | "zodiac" | "animal";
  label: string;
  date: string;
  art: string;
  caption: string;
  practice: string;
};

// Never forward location.search, profile fields, selected cards or a result identifier.
const signs = {
  zodiac: "aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces".split(" "),
  animal: "rat ox tiger rabbit dragon snake horse goat monkey rooster dog pig".split(" "),
};
export function dailyShareUrl(system: DailyImage["system"], href: string, tomorrow = false) {
  const site = BRAND_FACTS.service.siteUrl;
  if (system === "tarot") return site + (tomorrow ? "/today/?period=tomorrow" : "/today/#daily-tarot");
  if (system === "animal" || system === "zodiac") {
    const id = /^\/fortune\/(?:today|tomorrow)\/([a-z]+)\/?$/.exec(href.split(/[?#]/)[0])?.[1];
    return site + (tomorrow ? "/fortune/tomorrow/" : "/fortune/today/") + (id && signs[system].includes(id) ? id + "/" : "");
  }
  const url = new URL("/today/", site);
  if (tomorrow) url.searchParams.set("period", "tomorrow");
  if (["saju", "sukuyo", "vedic", "number"].includes(system)) url.searchParams.set("tab", system);
  return url.href;
}

export function validateDailyImage({ art, label, caption, practice, date }: DailyImage) {
  return /^\/images\/today\/scenes\/[a-z0-9_-]+\.webp$/i.test(art)
    && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && [label, caption, practice].every(value => value.length <= 180 &&
      !/(?:@|https?:|생년|태어난|출생|\d{4}|\d{2,3}[ .-]\d{3,4}[ .-]\d{4})/.test(value));
}

const family = '"Yeongnyangi Noto", "Noto Sans KR", "Malgun Gothic", sans-serif';

// Prefer a balanced break at a word boundary. Only split an individual word when
// it cannot fit even at the minimum font size.
function drawLines(ctx: CanvasRenderingContext2D, text: string, center: number, size: number, weight: number) {
  const value = text.trim().replace(/\s+/gu, " ");
  const width = (part: string) => ctx.measureText(part).width;
  const limit = 888;
  let lines = [value];
  for (; size >= 36; size -= 2) {
    ctx.font = weight + " " + size + "px " + family;
    if (width(value) <= limit) break;
    let best = Infinity;
    for (let i = 1; i < value.length; i++) {
      if (value[i] !== " ") continue;
      const left = value.slice(0, i), right = value.slice(i + 1);
      const widest = Math.max(width(left), width(right));
      if (widest <= limit && widest < best) {
        lines = [left, right];
        best = widest;
      }
    }
    if (lines.length === 2) break;
    if (size === 36) {
      const chars = Array.from(value);
      const fit = () => {
        let row = "";
        while (chars.length && width(row + chars[0] + "…") <= limit) row += chars.shift();
        return row.trim();
      };
      const first = fit(), second = fit();
      lines = [first, second + (chars.length ? "…" : "")];
      break;
    }
  }
  const leading = size * 1.29;
  lines.forEach((line, i) => ctx.fillText(line, 540, center + (i - (lines.length - 1) / 2) * leading, limit));
}

// This local PNG is both the preview and the exact file sent to the share sheet.
export async function renderDailyImage(data: DailyImage, story: boolean): Promise<Blob> {
  if (!validateDailyImage(data)) throw new Error("invalid daily image");
  const { label, art, date, caption, practice } = data;
  const picture = new Image();
  picture.src = art;
  const sample = label + caption + practice + "꿀꿀 운세";
  await Promise.all([picture.decode(), document.fonts?.load("700 54px " + family, sample), document.fonts?.load("400 42px " + family, sample)]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = story ? 1920 : 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  const height = canvas.height;
  const frame = (inset: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(inset, inset, 1080 - inset * 2, height - inset * 2);
  };
  frame(0, "#25182f");
  frame(16, "#d5ae7e");
  frame(19, "#25182f");
  frame(34, "#fff8eb");
  frame(46, "#dfc397");
  frame(48, "#fff8eb");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#79354e";
  ctx.font = "700 " + (story ? 48 : 36) + "px " + family;
  ctx.fillText(label + "   ·   " + date.replace(/-/g, "."), 540, story ? 280 : 101, 914);

  // Keep all 3:2 artwork and important story text clear of the top and bottom overlays.
  const width = story ? 936 : 804;
  const x = (1080 - width) / 2, y = story ? 375 : 155;
  ctx.fillStyle = "#cfac79";
  ctx.fillRect(x - 6, y - 6, width + 12, width * 2 / 3 + 12);
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(x - 4, y - 4, width + 8, width * 2 / 3 + 8);
  ctx.drawImage(picture, x, y, width, width * 2 / 3);

  const hasPractice = practice.trim() && practice.trim() !== caption.trim();
  ctx.fillStyle = "#402036";
  drawLines(ctx, caption, hasPractice ? (story ? 1160 : 772) : (story ? 1270 : 837), story ? 64 : 50, 700);
  if (hasPractice) {
    ctx.fillStyle = "#684452";
    drawLines(ctx, practice, story ? 1380 : 898, story ? 50 : 40, 400);
  }
  const footer = story ? 1580 : 990;
  ctx.fillStyle = "#c5a06c";
  ctx.fillRect(112, footer, 138, 2);
  ctx.fillRect(830, footer, 138, 2);
  ctx.fillStyle = "#79354e";
  ctx.font = "700 " + (story ? 36 : 30) + "px " + family;
  ctx.fillText("꿀꿀 운세   ·   " + new URL(BRAND_FACTS.service.siteUrl).hostname, 540, footer, 536);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("encoding failed")), "image/png"));
}
