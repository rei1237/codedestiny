// 연이의 한 질문 상담 그림: 원본 PNG 폴더 → 화면 폭별 AVIF·WebP.
// 사용: node scripts/images/build-yeoni-question-art.mjs <원본 폴더> [--force]
// 원본은 저장소에 두지 않는다. 출처와 sha256 은 docs/design/yeoni-garden-art.jsonl 에 있다.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "public", "images", "fortune-chat", "question");
const [source, ...flags] = process.argv.slice(2);
const force = flags.includes("--force");
if (!source) throw new Error("원본 폴더를 첫 인자로 주세요.");

const topic = id => ({ id: `topic-${id}`, widths: [160, 320], limit: 40 });
const JOBS = [
  { id: "hero-mobile", crop: { left: 0, top: 64, width: 1024, height: 1280 }, widths: [480, 828], limit: 150 },
  { id: "hero-wide", crop: { left: 0, top: 80, width: 1536, height: 864 }, widths: [960, 1536], limit: 220 },
  { id: "wait-letter", widths: [360, 720], limit: 110 },
  { id: "result-letter", widths: [720, 1280], limit: 150 },
  ...["love", "reunion", "marriage", "work", "money", "people", "self"].map(topic),
];

const encode = (image, format, quality) => format === "avif"
  ? image.clone().avif({ quality, effort: 6 }).toBuffer()
  : image.clone().webp({ quality, effort: 6 }).toBuffer();

/** 용량 상한을 넘으면 품질을 한 단계씩 낮춘다. */
async function fit(image, format, limit) {
  for (let quality = format === "avif" ? 56 : 82; ; quality -= 6) {
    const buffer = await encode(image, format, quality);
    if (buffer.length <= limit * 1024 || quality <= 34) return { buffer, quality };
  }
}

mkdirSync(OUT, { recursive: true });
const rows = await Promise.all(JOBS.flatMap(job => job.widths.flatMap(width => ["avif", "webp"].map(async format => {
  const file = path.join(OUT, `${job.id}-${width}.${format}`);
  if (existsSync(file) && !force) throw new Error(`이미 있습니다(--force 필요): ${file}`);
  let image = sharp(path.join(source, `${job.id}.png`));
  if (job.crop) image = image.extract(job.crop);
  const { data, info } = await image.resize({ width, withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { buffer, quality } = await fit(sharp(data, { raw: info }), format, job.limit);
  writeFileSync(file, buffer);
  return `${job.id}-${width}.${format} ${info.width}x${info.height} q${quality} ${Math.round(buffer.length / 1024)}KB`;
}))));
console.log(rows.join("\n"));
