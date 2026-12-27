/** Run on a Korean typesetting host (Windows, Batang) when art or copy changes.
 * Each sheet is 3×2 in wishes.json order; the last cell is the picker portrait.
 * Run node scripts/build-widget-assets.mjs afterwards to verify and sync Android.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import sharp from "sharp";

const root = new URL("../../", import.meta.url);
const studio = new URL("app/app/home-widget/", root);
const catalog = JSON.parse(await readFile(new URL("wishes.json", studio), "utf8"));
const assets = new URL("public/assets/talismans/", root);
const hashes = {};
await mkdir(new URL("wishes/", assets), { recursive: true });

async function render({ src, wish, blessing, widget }) {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const canvas = document.createElement("canvas");
  const w = canvas.width = widget ? 420 : 1080;
  const h = canvas.height = widget ? 540 : 2160;
  const ctx = canvas.getContext("2d");
  const y = widget ? 60 : 438;
  // Fill the extra vertical space without cropping the lotus, hat or hand-held prop.
  ctx.fillStyle = wish.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = widget ? 0.95 : 0.28;
  ctx.filter = `blur(${w * .055}px)`;
  ctx.drawImage(picture, -w / 8, -h / 8, w * 1.25, h * 1.25);
  ctx.restore();
  const backing = ctx.createLinearGradient(0, 0, 0, h);
  backing.addColorStop(0, wish.paper + "26");
  backing.addColorStop(.17, wish.paper + "c9");
  backing.addColorStop(.8, wish.paper + "da");
  backing.addColorStop(1, wish.paper + "13");
  if (!widget) {
    ctx.fillStyle = backing;
    ctx.fillRect(0, 0, w, h);
  }
  // Fine paper grain with a fixed seed so exports stay stable.
  const paper = ctx.getImageData(0, 0, w, h);
  let seed = 307;
  for (let i = 0; i < paper.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = (seed >>> 28) - 7;
    for (let c = 0; c < 3; c++) paper.data[i+c] += grain;
  }
  ctx.putImageData(paper, 0, 0);
  ctx.drawImage(picture, 0, y, w, w);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const gold = ctx.createLinearGradient(0, 0, w, h);
  ["#b78948", "#fff0b3", "#be8741", "#ffe79d", "#b9894a"].forEach((color, i) => gold.addColorStop(i / 4, color));
  function frame(inset, radius, width) {
    ctx.beginPath();
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius);
    ctx.lineWidth = width;
    ctx.strokeStyle = gold;
    ctx.stroke();
  }
  if (!widget) {
    ctx.fillStyle = wish.ink;
    ctx.font = "bold 92px Batang, serif";
    ctx.fillText(wish.ko + " 부적", w / 2, 302);
    ctx.font = "bold 66px Batang, serif";
    blessing.split("\n").forEach((line, i) => ctx.fillText(line, w / 2, 1640 + i * 104, 900));
    // A small gold knot between two fine rules.
    ctx.save();
    ctx.translate(w / 2, 1894);
    ctx.strokeStyle = "#b88a4b";
    ctx.lineWidth = 3;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(50 * d, 0); ctx.lineTo(176 * d, 0); ctx.stroke();
    }
    ctx.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.roundRect(0, 0, 20, 20, 5); ctx.stroke(); ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }
  ctx.fillStyle = gold;
  for (const top of [y - 2, y + w - 1]) ctx.fillRect(0, top, w, 3);
  frame(widget ? 9 : 24, widget ? 20 : 46, widget ? 2 : 4);
  frame(widget ? 14 : 34, widget ? 16 : 39, 1);
  // The seal sits over the margin, away from faces and props.
  ctx.translate(widget ? 368 : 956, widget ? 24 : 366);
  if (!widget) ctx.scale(1.85, 1.85);
  ctx.rotate(.035);
  ctx.fillStyle = "#a73422";
  ctx.beginPath(); ctx.roundRect(-27, 0, 54, 88, 7); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#ffdca3";
  ctx.strokeRect(-23, 4, 46, 80);
  ctx.font = "bold 33px Batang, serif";
  ctx.fillStyle = "#fff3cf";
  [...wish.seal].forEach((char, i) => ctx.fillText(char, 0, 30 + i * 34));
  return canvas.toDataURL("image/png").split(",")[1];
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  if (!(await page.evaluate(() => document.fonts.check("66px Batang", "소원")))) {
    throw Error("Install Batang before rendering Korean labels");
  }
  for (const master of catalog.masters) {
    const sheet = await readFile(new URL(master.id + ".webp", import.meta.url));
    for (let i = 0; i < 6; i++) {
      const tile = sharp(sheet).extract({ left: (i % 3) * 512 + 2, top: Math.floor(i / 3) * 512 + 2, width: 508, height: 508 });
      if (i === 5) {
        await writeFile(new URL(`wishes/${master.id}.webp`, assets), await tile.resize(128).webp({ quality: 90 }).toBuffer());
        continue;
      }
      const src = "data:image/png;base64," + (await tile.png().toBuffer()).toString("base64");
      const wish = catalog.wishes[i];
      const blessing = wish.blessings[master.id];
      const id = `wish-${master.id}-${wish.id}`;
      hashes[id] = {};
      for (const widget of [false, true]) {
        const png = await page.evaluate(render, { src, wish, blessing, widget });
        const bytes = await sharp(Buffer.from(png, "base64")).webp({ quality: widget ? 91 : 87 }).toBuffer();
        await writeFile(new URL(`${widget ? "widget" : "wishes"}/${id}.webp`, assets), bytes);
        hashes[id][widget ? "widget" : "wallpaper"] = createHash("sha256").update(bytes).digest("hex");
      }
    }
    console.log(master.id);
  }
  await writeFile(new URL("wish-assets.json", studio), JSON.stringify(hashes, null, 2) + "\n");
} finally {
  await browser.close();
}
