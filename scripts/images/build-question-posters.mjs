#!/usr/bin/env node
// 질문형 상담 8종의 포스터(원본 비율)와 3:2 썸네일을 만든다.
// build-poster-variants.mjs 는 3:4 로 가운데를 자르므로 쓰지 않는다 — 이 그림들은 약 4:5 이고 얼굴이 위쪽에 있다.
// 사용: node scripts/images/build-question-posters.mjs [--src=<dir>] [--force] [id ...]
// 자르기 좌표와 원본 이름의 정본은 docs/design/question-shelf-art.json 이다. 크기와 원본 해시도 거기에 되쓴다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ledgerPath = join(root, 'docs', 'design', 'question-shelf-art.json');
const out = join(root, 'public', 'images', 'posters');
const args = process.argv.slice(2);
const src = args.find((arg) => arg.startsWith('--src='))?.slice(6) || 'D:/코드데스티니 새로 만들 기능 에셋';
const force = args.includes('--force');
const only = args.filter((arg) => !arg.startsWith('--'));
const MAX_BYTES = 300 * 1024;
// 360px 은 둘러보기 목록 카드에도 쓰인다. 한 화면에 여러 장이 깔리므로 더 가볍게 만든다.
const MAX_CARD_BYTES = 40000;
const POSTER_WIDTHS = [360, 720, 1024];
const WIDE_WIDTHS = [360, 720];

const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
const assets = ledger.assets.filter((asset) => !only.length || only.includes(asset.id));
if (!assets.length) throw new Error('변환할 상품이 없습니다.');

async function write(base, file, format, maxBytes = MAX_BYTES) {
  const target = join(out, file);
  if (existsSync(target) && !force) throw new Error(`같은 이름이 이미 있습니다(덮어쓰려면 --force): ${file}`);
  const [start, step] = format === 'avif' ? [52, 6] : [80, 6];
  for (let quality = start; quality >= 30; quality -= step) {
    const buffer = await base.clone()[format]({ quality, effort: 6 }).toBuffer();
    if (buffer.length > maxBytes) continue;
    writeFileSync(target, buffer);
    return;
  }
  throw new Error(`${maxBytes}바이트 안에 들어오지 않습니다: ${file}`);
}

// 배경만 있는 왼쪽 띠를 뒤집어 늘이고 흐리게 이어 붙인다. 오른쪽까지 채우면 인물의 옷이 반사돼 보인다.
async function extendLeft(cut, width, height, side, strip = 100) {
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><linearGradient id="f"><stop offset="0" stop-opacity="0"/><stop offset="${Math.round((strip / width) * 100)}%"/></linearGradient><rect width="100%" height="100%" fill="url(#f)"/></svg>`);
  const front = await sharp(cut).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const fill = await sharp(cut).extract({ left: 0, top: 0, width: strip, height }).flop().resize({ width: side, height, fit: 'fill' }).png().toBuffer();
  const back = await sharp(cut).extend({ left: side }).composite([{ input: fill, left: 0, top: 0 }]).png().toBuffer();
  return sharp(back).blur(14).composite([{ input: front, left: side, top: 0 }]).png().toBuffer();
}

for (const asset of assets) {
  const bytes = readFileSync(join(src, asset.source));
  const { width, height } = await sharp(bytes).metadata();
  const [left, top, right, bottom] = asset.wideCrop;
  if (right > width || bottom > height) throw new Error(`${asset.id}: 자르기 좌표가 원본(${width}x${height})을 벗어납니다.`);
  const cut = await sharp(bytes).extract({ left, top, width: right - left, height: bottom - top }).png().toBuffer();
  // 3:2 보다 좁게 자른 그림(머리와 손을 함께 담으려면 원본 폭이 모자란다)은 왼쪽 배경을 이어 채운다.
  const fullWidth = Math.round(((bottom - top) * 3) / 2);
  const side = fullWidth - (right - left);
  const wide = side < 4 ? cut : await extendLeft(cut, right - left, bottom - top, side);
  const poster = [];
  for (const target of POSTER_WIDTHS.filter((value) => value <= width)) {
    const targetHeight = Math.round((target * height) / width);
    const resized = sharp(bytes).resize({ width: target, height: targetHeight, fit: 'fill' });
    for (const format of ['webp', 'avif']) await write(resized, `${asset.id}-${target}.${format}`, format, target === 360 ? MAX_CARD_BYTES : MAX_BYTES);
    poster.push([target, targetHeight]);
  }
  for (const target of WIDE_WIDTHS) {
    const resized = sharp(wide).resize({ width: target, height: Math.round((target * 2) / 3), fit: 'cover' });
    for (const format of ['webp', 'avif']) await write(resized, `${asset.id}-wide-${target}.${format}`, format);
  }
  Object.assign(asset, { sourceSize: [width, height], sourceSha256: createHash('sha256').update(bytes).digest('hex'), posterSizes: poster });
  const largest = Math.max(...POSTER_WIDTHS.flatMap((value) => ['webp', 'avif'].map((format) => join(out, `${asset.id}-${value}.${format}`)))
    .filter(existsSync).map((file) => statSync(file).size));
  console.log(`${asset.id} OK 원본 ${width}x${height}, 최대 ${Math.round(largest / 1024)}KB`);
}
writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
