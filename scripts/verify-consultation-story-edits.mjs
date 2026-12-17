import './lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { consultationStories, consultationDetails, storyBenefits } from '../lib/brand/consultation-stories.mjs';
import { readingComics } from '../lib/brand/reading-comics.mjs';
import { preparation, storyEdits } from '../app/consultations/[slug]/story-edits.mjs';

const samples = JSON.parse(readFileSync(new URL('../lib/marketing/result-samples.json', import.meta.url)));
const { items } = JSON.parse(readFileSync(new URL('../lib/marketing/feature-visual-details.generated.json', import.meta.url)));
const slugs = Object.keys(consultationStories);
assert.equal(slugs.length, 13);
for (const slug of slugs) {
  assert.ok(preparation[slug]?.trim(), slug + ' input guidance');
  const detail = consultationDetails[slug];
  const edit = storyEdits[slug];
  const { panels } = readingComics[slug];
  assert.equal(storyBenefits[slug].length, 3, slug);
  assert.equal(panels.length, 4, slug);
  for (const [i, panel] of panels.entries()) {
    assert.ok(panel.speaker && panel.text && panel.alt, slug);
    assert.ok(existsSync(new URL(`../public/images/story-comics/${slug}/${i + 1}.webp`, import.meta.url)), slug);
  }
  if (detail?.hook) {
    assert.equal(detail.hook.length, 3, slug);
    for (const cut of detail.hook) {
      assert.ok(cut.bubbles?.length && cut.alt && existsSync(new URL(`../public${cut.src}`, import.meta.url)), slug);
    }
  } else {
    assert.ok(edit?.cuts.length === 3 && edit.cuts[0] === 1 && [2, 3].includes(edit.cuts[1]) && edit.cuts[2] === 4, slug);
  }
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
console.log(`${slugs.length} consultation stories verified · three scenes, four original panels and a public example each`);
