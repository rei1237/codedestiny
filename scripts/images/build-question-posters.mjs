#!/usr/bin/env node
// 질문형 상담 8종의 포스터(원본 비율)와 3:2 썸네일을 만든다.
// build-poster-variants.mjs 는 3:4 로 가운데를 자르므로 쓰지 않는다 — 이 그림들은 약 4:5 이고 얼굴이 위쪽에 있다.
// 사용: node scripts/images/build-question-posters.mjs [--src=<dir>] [--force] [id ...]
// 자르기 좌표와 원본 이름의 정본은 docs/design/question-shelf-art.json 이다. 크기와 원본 해시도 거기에 되쓴다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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

for (const asset of assets) {
  const bytes = readFileSync(join(src, asset.source));
  const { width, height } = await sharp(bytes).metadata();
  const [left, top, right, bottom] = asset.wideCrop;
  // 세로 원화로는 두 얼굴을 3:2 에 담을 수 없는 상품은 따로 그린 가로판을 쓴다.
  const wideBytes = asset.wideSource ? readFileSync(resolve(src, asset.wideSource)) : bytes;
  const wideMeta = await sharp(wideBytes).metadata();
  if (right > wideMeta.width || bottom > wideMeta.height) throw new Error(`${asset.id}: 자르기 좌표가 원본(${wideMeta.width}x${wideMeta.height})을 벗어납니다.`);
  const wide = await sharp(wideBytes).extract({ left, top, width: right - left, height: bottom - top }).png().toBuffer();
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
