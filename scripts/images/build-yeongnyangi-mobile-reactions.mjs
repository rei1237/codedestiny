// Run with node scripts/images/build-yeongnyangi-mobile-reactions.mjs when the original sheets change.
// Same 4x4 artwork and order as the full-size sheet. Only the web delivery resolution changes.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const dir = new URL('../../public/assets/yeongnyangi/original/pet-v2/', import.meta.url);
const path = name => fileURLToPath(new URL(name, dir));
for (const action of ['tilt', 'wave', 'hug', 'hop']) {
  const source = sharp(path(action + '-mobile.webp'));
  const {width, height} = await source.metadata();
  if (width !== 4 * 576 || height !== width) throw Error('Unexpected sprite dimensions for ' + action);
  const edge = 4 * 352;
  const result = await source.resize(edge, edge).webp({quality: 84, alphaQuality: 90, effort: 5})
    .toFile(path(action + '-352.webp'));
  console.log(action, result.width, result.height, result.size);
}
