import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { STATIC_VOICE_IDS, renderStaticVoiceSample, samplePath } from '../../scripts/static-voice-samples.mjs';
import { MANIFEST_PATH } from '../../scripts/verify-consultation-voice.mjs';

// 결정적 상담의 표본은 실제 렌더러 출력이어야 한다 — 문구만 고치고 표본을 두면 채점기가 옛 글을 통과시킨다.
const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const enforcedPaths = new Set(Object.values(manifest.products)
  .filter((entry) => entry.status === 'enforced')
  .flatMap((entry) => entry.samples.map((sample) => sample.path)));

for (const id of STATIC_VOICE_IDS) {
  test(`${id}: the committed sample equals a fresh render and the manifest scores it`, async () => {
    const path = samplePath(id);
    assert.ok(existsSync(path), `${path} missing — run node scripts/static-voice-samples.mjs --write`);
    assert.equal(readFileSync(path, 'utf8').replace(/\r\n/g, '\n'), await renderStaticVoiceSample(id), `${path} is stale — run node scripts/static-voice-samples.mjs --write`);
    assert.ok(enforcedPaths.has(path), `${path} is not scored by an enforced manifest entry`);
  });
}
