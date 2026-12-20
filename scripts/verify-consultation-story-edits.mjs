import './lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { consultationStories, consultationDetails, storyBenefits } from '../lib/brand/consultation-stories.mjs';
import { masterEpisodes } from '../lib/brand/master-episodes.mjs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { preparation, storyEdits } from '../app/consultations/[slug]/story-edits.mjs';

const samples = JSON.parse(readFileSync(new URL('../lib/marketing/result-samples.json', import.meta.url)));
const { items } = JSON.parse(readFileSync(new URL('../lib/marketing/feature-visual-details.generated.json', import.meta.url)));
const slugs = Object.keys(consultationStories);
assert.equal(slugs.length, 13);
for (const slug of slugs) {
  assert.ok(preparation[slug]?.trim(), slug + ' input guidance');
  const detail = consultationDetails[slug];
  const edit = storyEdits[slug];
  assert.equal(storyBenefits[slug].length, 3, slug);
  assert.ok(masterEpisodes[slug], slug + ' vertical edition');
  const sample = detail?.preview?.sample ?? edit?.sample;
  if (sample) {
    assert.equal(sample, slug === 'tea' ? 'yeoni' : slug);
    const example = samples.find(row => row.id === sample)?.guide?.examples[detail?.preview?.shown ?? 1];
    assert.ok(example?.title && example?.text, slug);
  } else {
    const item = items[edit.feature];
    assert.ok(item?.sample?.title && item.sample.text && item.sample.action, slug);
    const published = JSON.parse(readFileSync(new URL(`../public/feature-details/${edit.feature}.json`, import.meta.url)));
    assert.deepEqual(item.sample, published.sample, slug);
  }
}
// Every illustrated beat must be real, unique, legible without rasterized dialogue,
// and independently addressable. An unfinished export must fail this check.
const revisions = Object.entries(masterEpisodes);
assert.equal(revisions.length, 22);
const fingerprints = new Map();
let panels = 0;
for (const [id, episode] of revisions) {
  const { title, summary, cover, cuts } = episode;
  const expected = id === 'heukwol' ? 16 :
    ['love-secret','life-book','new-year','tea','neo','codex','fusion'].includes(id) ? 10 :
    slugs.includes(id) || id.startsWith('basic-') ? 8 : 6;
  assert.equal(cuts.length, expected, id);
  assert.ok(title.trim() && summary.trim(), id);
  panels += cuts.length;
  for (const scene of [cover, ...cuts]) {
    const file = new URL('../public' + scene.src, import.meta.url);
    assert.ok(existsSync(file) && scene.alt.trim(), scene.src);
    const bytes = readFileSync(file);
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.ok(!fingerprints.has(digest), scene.src + ' duplicate of ' + fingerprints.get(digest));
    fingerprints.set(digest, scene.src);
    const { width, height, format } = await sharp(bytes).metadata();
    assert.deepEqual([width, height, format], [scene.w, scene.h, 'webp'], scene.src);
    if (scene !== cover) {
      assert.ok(scene.lines.length, scene.src);
      for (const { speaker, text } of scene.lines) {
        assert.equal(typeof speaker, 'string', scene.src);
        assert.ok(text.trim() && !/[<>]/.test(text), scene.src);
      }
    }
  }
}
assert.equal(panels, 194);
console.log(`${revisions.length} covers · ${panels} illustrated scenes · ${slugs.length} verified consultation examples`);
