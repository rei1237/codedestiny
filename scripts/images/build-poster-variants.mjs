#!/usr/bin/env node
// 서비스 포스터(3:4) 변형본을 만든다. 원본 PNG 는 저장소 밖(D:/CodeDestiny-Build/posters/png)에 둔다.
// 사용: node scripts/images/build-poster-variants.mjs [--src=<dir>] [--crop=top] [id ...]
// --crop=top 은 위를 살리고 아래만 덜어 낸다(물건이 위쪽에 있는 2:3 원본용).
// 결과: public/images/posters/<id>-{360,720,1024}.{avif,webp}
// 원본보다 큰 폭은 만들지 않는다(확대 금지). 원본 폭이 1200 미만이면 경고로 남긴다.
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const srcArg = args.find(arg => arg.startsWith('--src='));
const src = srcArg ? srcArg.slice(6) : 'D:/CodeDestiny-Build/posters/png';
const cropTop = args.includes('--crop=top');
const only = args.filter(arg => !arg.startsWith('--'));
const out = join(root, 'public', 'images', 'posters');
export const POSTER_WIDTHS = [360, 720, 1024];

if (!existsSync(src)) {
  console.error(`원본 폴더가 없습니다: ${src}`);
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const files = readdirSync(src).filter(name => name.endsWith('.png'))
  .filter(name => !only.length || only.includes(basename(name, '.png')));
if (!files.length) {
  console.error('변환할 원본이 없습니다.');
  process.exit(1);
}

for (const name of files) {
  const id = basename(name, '.png');
  const input = sharp(join(src, name));
  const { width, height } = await input.metadata();
  // 3:4 로 가운데를 자른다. 2:3(1024x1536) 원본이면 위아래를 똑같이 덜어 낸다.
  const cropHeight = Math.min(height, Math.round(width * 4 / 3));
  const cropWidth = Math.min(width, Math.round(cropHeight * 3 / 4));
  const left = Math.floor((width - cropWidth) / 2);
  const top = cropTop ? 0 : Math.floor((height - cropHeight) / 2);
  const base = await input.extract({ left, top, width: cropWidth, height: cropHeight }).toBuffer();
  if (cropWidth < 1200) console.warn(`${id}: 원본 폭 ${cropWidth}px (목표 1200 미만, 확대하지 않음)`);
  for (const target of POSTER_WIDTHS.filter(w => w <= cropWidth)) {
    const resized = sharp(base).resize({ width: target, height: Math.round(target * 4 / 3), fit: 'cover' });
    await resized.clone().webp({ quality: 80, effort: 6 }).toFile(join(out, `${id}-${target}.webp`));
    await resized.clone().avif({ quality: 52, effort: 6 }).toFile(join(out, `${id}-${target}.avif`));
  }
  console.log(`${id} OK (${cropWidth}x${cropHeight})`);
}
