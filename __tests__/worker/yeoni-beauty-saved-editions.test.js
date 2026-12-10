/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { jest } from '@jest/globals';

// Fixtures are byte-for-byte outputs of the builders that were on sale: aura-v4 from fd45ac15ac^ and aura-v5 from
// fd45ac15ac. They stand in for purchases already stored in the database.
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/yeoni-beauty-saved-${name}.json`, import.meta.url), 'utf8'));
const savedV4 = fixture('aura-v4');
const savedV5 = fixture('aura-v5');
const context = saved => ({ ...saved.input, plan: saved.plan });

let isSavedBeautyResult, generateAuraResult;
beforeAll(async () => {
  // Simulate the next edition bump: the builder now writes v6 and the current constants no longer name v4 or v5.
  const actual = await import('../../worker/yeoni-beauty/aura.js');
  jest.unstable_mockModule('../../worker/yeoni-beauty/aura.js', () => ({
    ...actual,
    AURA_CONTENT_VERSION: 'yeoni-aura-v6',
    AURA_EDITION: 'aura-v6',
    buildAuraLetter: (...args) => {
      const result = actual.buildAuraLetter(...args);
      return result && { ...result, contentVersion: 'yeoni-aura-v6' };
    },
  }));
  ({ isSavedBeautyResult, generateAuraResult } = await import('../../worker/yeoni-beauty/generation.js'));
});

test('purchased aura v4 and v5 results still open after the builder moves to a new edition', () => {
  expect(savedV4.result.contentVersion).toBe('yeoni-aura-v4');
  expect(savedV5.result.contentVersion).toBe('yeoni-aura-v5');
  expect(isSavedBeautyResult(savedV4.result, context(savedV4))).toBe(true);
  expect(isSavedBeautyResult(savedV5.result, context(savedV5))).toBe(true);
  const fresh = generateAuraResult(savedV5.input);
  expect(fresh.result.contentVersion).toBe('yeoni-aura-v6');
  expect(isSavedBeautyResult(fresh.result, { ...savedV5.input, plan: fresh.plan })).toBe(true);
});

test('tampered, relabelled or unknown saved results are still rejected', () => {
  for (const saved of [savedV4, savedV5]) {
    const tampered = structuredClone(saved.result);
    tampered.letter.chapters[0].sections[0].paragraphs[0] = '새 제품을 얼굴 전체에 섞어 바르세요.';
    expect(isSavedBeautyResult(tampered, context(saved))).toBe(false);
    expect(isSavedBeautyResult({ ...saved.result, summary: '완치 보장' }, context(saved))).toBe(false);
    expect(isSavedBeautyResult(saved.result, { ...context(saved), plan: { ...saved.plan, resultHash: 'f'.repeat(64) } })).toBe(false);
    expect(isSavedBeautyResult(saved.result, { ...context(saved), plan: { edition: saved.plan.edition } })).toBe(false);
    expect(isSavedBeautyResult(saved.result, { ...context(saved), aura: undefined })).toBe(false);
    expect(isSavedBeautyResult(saved.result, { ...context(saved), theme: { ...saved.input.theme, candidates: ['earth'] } })).toBe(false);
  }
  // An edition swap is rejected because the hash covers the edition label.
  expect(isSavedBeautyResult({ ...savedV4.result, contentVersion: 'yeoni-aura-v5' }, { ...context(savedV4), plan: { ...savedV4.plan, edition: 'aura-v5' } })).toBe(false);
  expect(isSavedBeautyResult(savedV5.result, { ...context(savedV5), plan: { ...savedV5.plan, edition: 'aura-v4' } })).toBe(false);
  // Unknown editions are never accepted, even with a self-consistent plan.
  for (const contentVersion of ['yeoni-aura-v7', 'constructor', 'hasOwnProperty', '__proto__', undefined]) {
    expect(isSavedBeautyResult({ ...savedV5.result, contentVersion }, context(savedV5))).toBe(false);
  }
});
