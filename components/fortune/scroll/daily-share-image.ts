import { BRAND_FACTS } from "../../../lib/brand/brand-facts.mjs";

export type DailyImage = {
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
export function dailyShareUrl(system: DailyImage["system"], href: string) {
  const site = BRAND_FACTS.service.siteUrl;
  if (system === "tarot") return site + "/today/#daily-tarot";
  if (system === "animal" || system === "zodiac") {
    const id = /^\/fortune\/today\/([a-z]+)\/?$/.exec(href.split(/[?#]/)[0])?.[1];
    return site + "/fortune/today/" + (id && signs[system].includes(id) ? id + "/" : "");
  }
  return site + (["saju", "sukuyo", "vedic", "number"].includes(system) ? "/today/?tab=" + system : "/today/");
}

export function validateDailyImage({ art, label, caption, practice, date }: DailyImage) {
  return /^\/images\/today\/scenes\/[a-z0-9_-]+\.webp$/i.test(art)
    && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && [label, caption, practice].every(value => value.length <= 180 &&
      !/(?:@|https?:|생년|태어난|출생|\d{4}|\d{2,3}[ .-]\d{3,4}[ .-]\d{4})/.test(value));
}

const family = '"Yeongnyangi Noto", "Noto Sans KR", "Malgun Gothic", sans-serif';

function drawLines(ctx: CanvasRenderingContext2D, text: string, center: number, size: number, weight: number) {
  const chars = Array.from(text.trim());
  let lines: string[];
  do {
    ctx.font = weight + " " + size + "px " + family;
    lines = [""];
    for (const char of chars) {
      const i = lines.length - 1;
      if (ctx.measureText(lines[i] + char).width > 940) lines.push(char.trim());
      else lines[i] += char;
    }
    if (lines.length <= 2 || size <= 36) break;
    size -= 2;
  } while (true);
  if (lines.length > 2) lines[1] = Array.from(lines[1]).slice(0, -1).join("") + "…";
  const top = center - (lines.length > 1 ? size * .63 : 0);
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 540, top + i * size * 1.26, 940));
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
  ctx.fillStyle = "#fff8eb";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#843555";
  ctx.font = "700 38px " + family;
  ctx.fillText(label + "  ·  " + date.replace(/-/g, "."), 540, story ? 270 : 64, 940);
  // The full 3:2 composition stays visible, even when rendered in the square frame.
  const width = story ? 1080 : 840;
  ctx.drawImage(picture, (1080 - width) / 2, story ? 360 : 126, width, width * 2 / 3);
  ctx.fillStyle = "#442136";
  drawLines(ctx, caption, story ? 1240 : 775, story ? 64 : 54, 700);
  ctx.fillStyle = "#6b4451";
  drawLines(ctx, practice, story ? 1440 : 920, story ? 50 : 42, 400);
  ctx.fillStyle = "#843555";
  ctx.font = "700 32px " + family;
  ctx.fillText("꿀꿀 운세   ·   " + new URL(BRAND_FACTS.service.siteUrl).hostname, 540, story ? 1620 : 1030);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("encoding failed")), "image/png"));
}
