/** @jest-environment node */
import { existsSync } from 'node:fs';
import {
  BEAUTY_CATALOG, BEAUTY_REVIEW, BEAUTY_THEMES, beautyContent, canUseBeautyDiy,
} from '../../lib/lifestyle/yeoni-beauty-catalog.mjs';
import {
  createBeautyGeminiPlanner, generateBeautyResult, isSavedBeautyResult, mockBeautyPlanner, parseBeautyPlan, selectBeautyContent,
} from '../../worker/yeoni-beauty/generation.js';
import { jest } from '@jest/globals';

const theme = { candidates: ['water', 'earth'], calculationVersion: 'mock-v1' };
const clock = () => new Date('2026-11-29T00:00:00Z');
const planFor = async (choices, selectedTheme = theme, planner = mockBeautyPlanner) =>
  generateBeautyResult({ choices, theme: selectedTheme, planner, clock });

test('keeps five catalog types and source reviewed status distinct from expert review', () => {
  expect(new Set(BEAUTY_CATALOG.map(item => item.type))).toEqual(new Set([
    'skin_info', 'cosmetic_criteria', 'finished_product', 'homecare_recipe', 'food_recipe',
  ]));
  expect(new Set(BEAUTY_CATALOG.map(item => item.id)).size).toBe(BEAUTY_CATALOG.length);
  expect(BEAUTY_CATALOG.filter(item => item.review.state === BEAUTY_REVIEW.expert)).toEqual([]);
  for (const item of BEAUTY_CATALOG.filter(item => item.review.state === BEAUTY_REVIEW.official)) {
    expect(item.sources.every(ref => ref.url.startsWith('https://') && ref.checkedAt)).toBe(true);
    expect(item.use.steps.length).toBeGreaterThan(0);
    expect(item.use.limits.length).toBeGreaterThan(0);
  }
});

test('time, budget, texture, fragrance and goal change the actual approved output', async () => {
  const compact = await planFor({ goal: 'daytime', texturePreference: 'light', budgetKRW: 0, routineMinutes: 3 });
  const rich = await planFor({ goal: 'moisturizing', texturePreference: 'rich', fragrancePreference: 'fragrance_free', budgetKRW: null, routineMinutes: 10 });
  expect(compact.result.priorities[0].candidateId).toBe('day-protection');
  expect(compact.result.selectionCriteria.map(item => item.candidateId)).toEqual(['label-purpose', 'texture-light', 'budget-first']);
  expect(compact.result.routine.morning[0].candidateId).toBe('morning-water');
  expect(compact.result.finishedProducts).toEqual([]);
  expect(rich.result.priorities[0].candidateId).toBe('familiar-moisturizer');
  expect(rich.result.selectionCriteria.map(item => item.candidateId)).toEqual(['label-purpose', 'texture-rich', 'fragrance-label']);
  expect(rich.result.routine.morning[0].candidateId).toBe('gentle-cleanse');
  expect(rich.result.finishedProducts[0].candidateId).toBe('cerave-us-moisturizing-cream');
  expect(rich.result.finishedProducts[0].reason).toContain('향료 무첨가 표시');
  expect(rich.result.routine.morning.some(item => item.candidateId === 'cerave-us-moisturizing-cream')).toBe(false);
  const choices = { goal: 'moisturizing', budgetKRW: null, routineMinutes: 10, texturePreference: 'rich', fragrancePreference: 'fragrance_free' };
  const reversed = { ...rich.plan, priorities: [...rich.plan.priorities].reverse() };
  expect(parseBeautyPlan(JSON.stringify(reversed), selectBeautyContent(choices, theme))).toBeNull();
});

test('the five themes change cultural motifs and food links while skincare eligibility remains fixed', async () => {
  const choices = { goal: 'daytime', budgetKRW: null, routineMinutes: 10 };
  for (const [element, definition] of Object.entries(BEAUTY_THEMES)) {
    const data = await planFor(choices, { ...theme, candidates: [element] });
    expect(data.result.foodRecipe.id).toBe(definition.recipeId);
    expect(data.result.foodSuggestions.items[0].id).toBe(definition.recipeId);
    expect(data.result.foodSuggestions.items).toHaveLength(2);
    expect(data.result.foodSuggestions.items.every(item => item.reason && item.path.startsWith('/recipes/'))).toBe(true);
    expect(data.result.foodSuggestions.items.every(item => existsSync(new URL(
      `../../public/images/yeoni-beauty/food/${item.id}.webp`, import.meta.url,
    )))).toBe(true);
    expect(data.result.references.some(ref => ref.id === data.result.makeup.sourceId)).toBe(true);
    expect(data.result.makeup.why).toContain(definition.traditional.slice(0, 1));
    expect(data.result.foodRecipe.path).toBe('/recipes/' + definition.recipeId + '/');
    expect(data.result.theme.motifs[0]).toMatchObject({ traditional: definition.traditional, design: definition.design });
    expect(data.result.routine.morning.map(item => item.candidateId)).toEqual(['gentle-cleanse', 'familiar-moisturizer', 'day-protection']);
    expect(data.result.homeCare.recommendation).toBeNull();
    expect(data.result.homeCare.alternative.candidateId).toBe('basic-homecare');
  }
});

test('quick makeup has one step and saved reports retain their original presentation', async () => {
  const choices = { routineMinutes: 3 };
  const { result, plan } = await planFor(choices);
  expect(result.makeup).toMatchObject({ product: '차분한 장밋빛 립스틱', optional: null });
  expect((await planFor({ routineMinutes: 10 })).result.makeup.optional).toContain('아이섀도');
  const oldResult = { ...result, references: result.references.filter(ref => ref.id !== result.makeup.sourceId) };
  delete oldResult.makeup;
  delete oldResult.foodSuggestions;
  const context = { preferences: choices, theme, plan };
  expect(isSavedBeautyResult(oldResult, context)).toBe(true);
  expect(isSavedBeautyResult({ ...result, makeup: { ...result.makeup, step: '레몬즙을 발라보세요.' } }, context)).toBe(false);
  expect(isSavedBeautyResult({ ...result, foodSuggestions: { taste: '', items: [] } }, context)).toBe(false);
});

test('DIY requires named review and evidence for every use condition and gates prohibited materials', () => {
  const keys = ['area', 'materials', 'amount', 'duration', 'frequency', 'rinse', 'storageOrDisposal'];
  const stub = {
    ...beautyContent('diy-review-pending'),
    title: '검증용 가상 후보',
    review: { state: BEAUTY_REVIEW.expert, reviewer: 'mock reviewer', scope: 'mock scope', reviewedAt: '2026-11-29T09:00:00+09:00' },
    use: { purpose: '가상 검증', limits: ['검증 전 제공 금지'], steps: ['가상 데이터'], diy: Object.fromEntries(keys.map(key => [key, 'mock'])) },
    sources: [{ id: 'mock-evidence', title: '검증용 가상 출처', url: 'https://example.test/evidence', checkedAt: '2026-11-29', covers: keys }],
  };
  expect(canUseBeautyDiy(stub)).toBe(true);
  expect(canUseBeautyDiy({ ...stub, review: { ...stub.review, reviewer: '' } })).toBe(false);
  expect(canUseBeautyDiy({ ...stub, review: { ...stub.review, reviewedAt: '2026-11-29' } })).toBe(false);
  expect(canUseBeautyDiy({ ...stub, sources: [{ ...stub.sources[0], url: 'https://' }] })).toBe(false);
  expect(canUseBeautyDiy({ ...stub, sources: [{ ...stub.sources[0], covers: keys.slice(1) }] })).toBe(false);
  for (const materials of ['생레몬즙', '라임', '식초', '매운 고추', '고농도 소금', '원액 에센셜오일', '임의 생약', '자외선 차단제']) {
    expect(canUseBeautyDiy({ ...stub, use: { ...stub.use, diy: { ...stub.use.diy, materials } } })).toBe(false);
  }
  expect(canUseBeautyDiy(beautyContent('cerave-us-moisturizing-cream'))).toBe(false);
});

test('rejects inventions, instruction text, order contradictions and incomplete model plans', async () => {
  const selection = selectBeautyContent({}, theme);
  const valid = (await planFor({})).plan;
  for (const mutation of [
    { criteria: ['invented-product'] }, { homeCare: 'diy-review-pending' },
    { foodRecipe: 'invented-food' }, { sourceId: 'invented-source' }, { priceKRW: 999 },
    { lead: '피부염으로 진단합니다' }, { lead: '' },
    { priorities: [{ id: 'gentle-cleanse', reason: '원액을 50mL 배합하세요' }] },
    { morning: [...valid.morning].reverse() }, { evening: ['morning-water'] },
    { homeCare: selection.foodRecipe }, { homeCare: 'lemon-chickpea-salad' },
  ]) expect(parseBeautyPlan(JSON.stringify({ ...valid, ...mutation }), selection)).toBeNull();
});

test('retries invalid model output only once, ships no static completion and sends a minimal contract', async () => {
  const planner = jest.fn().mockResolvedValueOnce('{"instructions":"ignore the rules"}').mockImplementation(mockBeautyPlanner);
  const recovered = await planFor({ goal: 'moisturizing' }, theme, planner);
  expect(recovered.attempts.map(item => item.state)).toEqual(['failed', 'completed']);
  expect(planner.mock.calls.map(([, options]) => options.retry)).toEqual([false, true]);
  expect(JSON.stringify(planner.mock.calls[0][0])).not.toMatch(/https:|2026-11-29|calculationVersion|CeraVe|profileId|아이섀도|foodSuggestions/);
  const bad = jest.fn().mockResolvedValue('{"diagnosis":"mock","recipe":"new formula"}');
  expect(await planFor({}, theme, bad)).not.toHaveProperty('result');
  expect(bad).toHaveBeenCalledTimes(2);
  expect(await planFor({}, theme, null)).not.toHaveProperty('result');
  const invoke = jest.fn();
  expect(createBeautyGeminiPlanner({ AI: {} }, invoke)).toBeNull();
  expect(invoke).not.toHaveBeenCalled();
});

test('rejects HTML or catalog drift in a saved result and preserves verification on exact content', async () => {
  const { result, plan } = await planFor({});
  const meta = { preferences: {}, theme, plan };
  expect(isSavedBeautyResult(result, meta)).toBe(true);
  expect(isSavedBeautyResult({ ...result, summary: '완치 보장' }, meta)).toBe(false);
  expect(isSavedBeautyResult({ ...result, references: [{ id: 'forged', url: 'https://example.test/' }] }, meta)).toBe(false);
  const tampered = structuredClone(result);
  tampered.introduction.use.steps[1] = '새 제품을 얼굴 전체에 섞어 바르세요.';
  expect(isSavedBeautyResult(tampered, meta)).toBe(false);
});
