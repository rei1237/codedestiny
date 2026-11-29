import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(root, '../../..');
const source = process.argv[2];
if (!source) throw new Error('Usage: node prepare-assets.mjs <generated-cover.png>');
await fs.mkdir(path.join(root, 'images'), { recursive: true });
await fs.copyFile(source, path.join(root, 'images/moonlight-cover-original.png'));
// Both crops come from the same original. Keep both faces, paws and the shared book.
for (const [name, width, height] of [['desktop', 1200, 800], ['mobile', 780, 600], ['small', 640, 492]]) {
  await sharp(source).resize(width, height, { fit: 'cover', position: 'centre' }).webp({ quality: 84, effort: 6 }).toFile(path.join(root, `images/moonlight-cover-${name}.webp`));
}
const assets = {
  'moonlight-video-poster.webp': 'public/images/home/mv/moonlight-destiny-poster-960.webp',
  'moonlight-ko.vtt': 'public/media/mv/moonlight-destiny-ko-v1.vtt',
  'master-neo.webp': 'public/images/consultation-rooms/neo.webp',
  'master-musung.webp': 'public/images/master-profiles/musung-ziwei-portrait.webp',
  'master-hanbi.webp': 'public/images/master-profiles/hanbi-sukuyo-portrait.webp',
  'master-yun.webp': 'public/images/master-profiles/yun-astrology-portrait.webp',
};
for (const [name, relative] of Object.entries(assets)) {
  if (name.startsWith('master')) await sharp(path.join(repo, relative)).resize(360, 432, { fit: 'cover', position: name === 'master-neo.webp' ? 'centre' : 'attention' }).webp({ quality: 82 }).toFile(path.join(root, 'images', name));
  else await fs.copyFile(path.join(repo, relative), path.join(root, 'images', name));
}
console.log('Cover original, three WebP sizes, existing master portraits, video poster and subtitles prepared.');
