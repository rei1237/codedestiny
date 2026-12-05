// 초융합 v3 큐 주문의 컨텍스트 캐시 — jest 는 llm-client 를 null 캐시 스텁으로 바꾸므로 진짜 구현으로 여기서 본다(네트워크는 mock).
// 🔴 2026-12-04 실호출: 묶음 systemPrompt 에 질문 정합 블록이 붙는데 캐시는 블록 없이 구워져 적중 0 이었다.
import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FUSION_PREMIUM_V2, FUSION_PREMIUM_V3 } from '../../lib/fusion-premium-report.js';
import { FUSION_EXPERT_VERSION } from '../../worker/lib/fusion-expert-contract.js';
import { generateFusionFortuneWithRealLLM } from '../../worker/lib/fusion-fortune.js';

const systems = ['saju', 'ziwei', 'vedic', 'sukuyo', 'astrology', 'tarot'];
const context = {
  version: FUSION_EXPERT_VERSION, locale: 'ko', birthTimeKnown: true, birthPlaceKnown: true, topic: '이직', customerQuestion: '지금 옮길지 준비부터 할지',
  systems: Object.fromEntries(systems.map((s) => [s, s === 'tarot' ? { cards: [] } : { expertEvidence: { theme: '준비' } }])), tarotSpread: { cards: [] },
  reportVersion: FUSION_PREMIUM_V2, questionReportVersion: 1, groupPlanVersion: 2, councilVersion: FUSION_PREMIUM_V3,
};
const prior = Object.fromEntries(systems.map((s) => [`${s}Section`, { title: s, content: `${s} 준비와 책임의 근거를 살핍니다. `.repeat(60), keyPoints: ['a'] }]));

test('v3 queue orders bake the question-fit block into the one shared context cache', async () => {
  const original = globalThis.fetch;
  const created = [];
  globalThis.fetch = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    if (path.endsWith(':countTokens')) return Response.json({ totalTokens: 1000 });
    if (path.endsWith('/cachedContents') && init.method === 'POST') { created.push(JSON.parse(init.body)); return Response.json({ name: `cachedContents/mock-${created.length}` }); }
    if (path.includes('/cachedContents/') && init.method === 'DELETE') return new Response(null, { status: 204 });
    throw new Error(`unexpected network request ${path}`);
  };
  try {
    const sent = [];
    await generateFusionFortuneWithRealLLM({
      input: { birthDate: '1995-04-18', concern: '지금 옮길지 준비부터 할지 알려 주세요', locale: 'ko' }, context, stage: 2, priorResult: prior, requestId: 'v3-cache', budget: 'queue',
      env: { ENABLE_FUSION_FORTUNE_REAL_LLM: 'true', ALLOW_FUSION_FORTUNE_REAL_LLM: 'true', GEMINI_API_KEY: 'mock-only' },
      priorSnapshot: { attempts: {} }, onCheckpoint: async () => {}, onAttempt: async () => 1,
      providerCall: async (_env, _prompt, opts) => { sent.push(opts); return { ok: false, error: 'llm_failed' }; },
    });
    assert.equal(created.length, 1);
    assert.ok(sent.length > 0);
    for (const opts of sent) {
      assert.match(opts.systemPrompt, /question-fit-v1/);
      // 캐시는 callLLM 과 같은 로케일·조언 꼬리를 덧붙여 굽는다 — 앞부분이 보낼 systemPrompt 와 같아야 적중한다.
      assert.ok(opts.geminiCachedContent?.systemPrompt.startsWith(`${opts.systemPrompt}\n`), opts.logContext?.sectionGroup);
    }
  } finally {
    globalThis.fetch = original;
  }
});
