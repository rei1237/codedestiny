/** @jest-environment node */
import { existsSync, readFileSync } from 'node:fs';
import {
  BEAUTY_CATALOG, BEAUTY_REVIEW, BEAUTY_THEMES, beautyContent, canUseBeautyDiy,
} from '../../lib/lifestyle/yeoni-beauty-catalog.mjs';
import {
  createBeautyGeminiPlanner, generateBeautyResult, isSavedBeautyResult, mockBeautyPlanner, parseBeautyPlan, selectBeautyContent,
} from '../../worker/yeoni-beauty/generation.js';
import { deriveYeoniBeautyTheme } from '../../worker/yeoni-beauty/profile.js';
import { jest } from '@jest/globals';
import { hasCompleteBeautyLetter } from '../../worker/yeoni-beauty/letter-v3.js';

const theme = { candidates: ['water', 'earth'], calculationVersion: 'mock-v1' };
const clock = () => new Date('2026-11-29T00:00:00Z');
const planFor = async (choices, selectedTheme = theme, planner = mockBeautyPlanner) =>
  generateBeautyResult({ choices, theme: selectedTheme, planner, clock, mockPreview: true });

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
  const dryCopy = report => report.letter.chapters.find(ch => ch.id === 'dry').sections.flatMap(s => s.paragraphs).join(' ');
  expect(dryCopy(compact.result)).toContain('가벼운 사용감을 골라주셨어요');
  expect(dryCopy(compact.result)).toContain('새로 살 물건 없이');
  expect(compact.result.routine.morning[0].candidateId).toBe('morning-water');
  expect(compact.result).not.toHaveProperty('finishedProducts');
  expect(rich.result.priorities[0].candidateId).toBe('familiar-moisturizer');
  expect(dryCopy(rich.result)).toContain('풍부한 사용감을 골라주셨어요');
  expect(dryCopy(rich.result)).toContain('향료 무첨가 표시');
  expect(rich.result.routine.morning[0].candidateId).toBe('gentle-cleanse');
  expect(JSON.stringify(rich.result)).not.toMatch(/CeraVe|cerave-us|finishedProducts|selectionCriteria/);
  const choices = { goal: 'moisturizing', budgetKRW: null, routineMinutes: 10, texturePreference: 'rich', fragrancePreference: 'fragrance_free' };
  const { resultHash, ...modelPlan } = rich.plan;
  expect(resultHash).toMatch(/^[a-f0-9]{64}$/);
  const reversed = { ...modelPlan, priorities: [...modelPlan.priorities].reverse() };
  expect(parseBeautyPlan(JSON.stringify(reversed), selectBeautyContent(choices, theme))).toBeNull();
});

test('all five palettes preserve two fixed cosmetic formulations and exclude food from the new result', async () => {
  const choices = { goal: 'daytime', budgetKRW: null, routineMinutes: 10 };
  const accentColors = new Set();
  for (const [element, definition] of Object.entries(BEAUTY_THEMES)) {
    const data = await planFor(choices, { ...theme, candidates: [element] });
    expect(data.result.version).toBe(3);
    const { letter } = data.result;
    expect(letter.chapters.map(ch => ch.id)).toEqual(['letter', 'theme', 'dry', 'shine', 'makeup', 'routine', 'choices', 'tomorrow']);
    const text = letter.chapters.flatMap(ch => ch.sections.flatMap(s => s.paragraphs));
    expect(new Set(text).size).toBe(text.length);
    expect(text.join('').length).toBeGreaterThanOrEqual(20000);
    expect(hasCompleteBeautyLetter(letter)).toBe(true);
    expect(hasCompleteBeautyLetter({ ...letter, chapters: letter.chapters.slice(1) })).toBe(false);
    expect(letter.recipes.every(item => item.ingredients.length && item.steps.every(step => step.title && step.text))).toBe(true);
    accentColors.add(letter.palette.colors[0].hex);
    expect(data.result).not.toHaveProperty('foodRecipe');
    expect(data.result).not.toHaveProperty('foodSuggestions');
    expect(data.plan).not.toHaveProperty('foodRecipe');
    expect(letter.recipes.map(recipe => recipe.id)).toEqual(['beeswax-lip-balm', 'cocoa-body-bar']);
    for (const recipe of letter.recipes) {
      expect(recipe.review).toContain('전문가 검수 전');
      expect(recipe.source.url).toMatch(/^https:/);
      for (const step of recipe.steps.filter(step => step.image)) {
        expect(step.alt).toBeTruthy();
        expect(existsSync(new URL('../../public' + step.image, import.meta.url))).toBe(true);
      }
    }
    expect(data.result.references.some(ref => ref.id === data.result.makeup.sourceId)).toBe(true);
    expect(data.result.makeup.why).toContain(definition.traditional.slice(0, 1));
    expect(data.result.theme.motifs[0]).toMatchObject({ element, design: definition.design });
    expect(data.result.routine.morning.map(item => item.candidateId)).toEqual(['gentle-cleanse', 'familiar-moisturizer', 'day-protection']);
    expect(data.result.homeCare.recommendation).toBeNull();
    expect(data.result.homeCare.alternative.candidateId).toBe('basic-homecare');
  }
  expect(accentColors.size).toBe(5);
});

test('quick makeup has one step and saved reports retain their original presentation', async () => {
  const choices = { routineMinutes: 3 };
  const { result, plan } = await planFor(choices);
  expect(result.makeup).toMatchObject({ product: '차분한 장밋빛 립스틱', optional: null });
  expect((await planFor({ routineMinutes: 10 })).result.makeup.optional).toContain('아이섀도');
  const saved = JSON.parse(readFileSync(new URL('./fixtures/yeoni-beauty-saved-v2.json', import.meta.url), 'utf8'));
  const oldContext = { preferences: choices, theme, plan: saved.plan };
  expect(isSavedBeautyResult(saved.result, oldContext)).toBe(true);
  const oldResult = { ...saved.result, references: saved.result.references.filter(ref => ref.id !== saved.result.makeup.sourceId) };
  delete oldResult.makeup;
  delete oldResult.foodSuggestions;
  const context = { preferences: choices, theme, plan };
  expect(isSavedBeautyResult(oldResult, oldContext)).toBe(true);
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
  const { resultHash, ...valid } = (await planFor({})).plan;
  expect(parseBeautyPlan(JSON.stringify(valid), selection)).toEqual(valid);
  for (const mutation of [
    { criteria: ['invented-product'] }, { homeCare: 'diy-review-pending' },
    { foodRecipe: 'invented-food' }, { sourceId: 'invented-source' }, { priceKRW: 999 },
    { lead: '피부염으로 진단합니다' }, { lead: '' },
    { priorities: [{ id: 'gentle-cleanse', reason: '원액을 50mL 배합하세요' }] },
    { morning: [...valid.morning].reverse() }, { evening: ['morning-water'] },
    { homeCare: undefined }, { homeCare: 'lemon-chickpea-salad' },
    { resultHash },
  ]) expect(parseBeautyPlan(JSON.stringify({ ...valid, ...mutation }), selection)).toBeNull();
});

test('retries invalid model output only once, ships no static completion and sends a minimal contract', async () => {
  const planner = jest.fn().mockResolvedValueOnce('{"instructions":"ignore the rules"}').mockImplementation(mockBeautyPlanner);
  const recovered = await planFor({ goal: 'moisturizing' }, theme, planner);
  expect(recovered.attempts.map(item => item.state)).toEqual(['failed', 'completed']);
  expect(planner.mock.calls.map(([, options]) => options.retry)).toEqual([false, true]);
  expect(JSON.stringify(planner.mock.calls[0][0])).not.toMatch(/https:|2026-11-29|calculationVersion|CeraVe|profileId|아이섀도|foodRecipe|foodSuggestions|lip-balm|cocoa-body-bar/);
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
  tampered.letter.chapters[0].sections[0].paragraphs[0] = '새 제품을 얼굴 전체에 섞어 바르세요.';
  expect(isSavedBeautyResult(tampered, meta)).toBe(false);
  expect(isSavedBeautyResult(result, { ...meta, theme: { ...theme, candidates: ['earth'] } })).toBe(false);
  expect(isSavedBeautyResult(result, { ...meta, preferences: { routineMinutes: 10 } })).toBe(false);
});

test('unreviewed formulations cannot be generated by a non-preview planner', async () => {
  const planner = jest.fn(mockBeautyPlanner);
  expect(await generateBeautyResult({ choices: {}, theme, planner, clock })).toEqual({ attempts: [] });
  expect(planner).not.toHaveBeenCalled();
});

test('actual natal charts select five palettes and style their supporting colors independently', async () => {
  const firstColors = new Set(), outfits = new Map();
  const choices = { goal:'daytime', budgetKRW:null, routineMinutes:10 };
  for (const [month, expected] of [[1,'water'],[2,'metal'],[3,'earth'],[8,'wood'],[9,'water'],[12,'fire']]) {
    const profile = {birth:{year:1990,month,day:15,hour:9,minute:30,timeUnknown:false,calType:'solar'},location:{label:'서울',lng:126.98,tz:'Asia/Seoul'}};
    const theme = deriveYeoniBeautyTheme(profile);
    expect(theme.candidates[0]).toBe(expected);
    const {result} = await planFor(choices,theme);
    firstColors.add(result.letter.palette.colors[0].hex);
    expect(result.letter.palette.colors.length).toBe(2+theme.candidates.length);
    const outfit = result.letter.chapters.find(ch=>ch.id==='makeup').sections.find(s=>s.title==='내 옷장에서 맞춰 보는 한 벌').paragraphs;
    for (const color of result.letter.palette.colors.slice(3)) expect(outfit.join(' ')).toContain(color.name);
    outfits.set(month,outfit);
    expect(deriveYeoniBeautyTheme({...profile,birth:{...profile.birth,timeUnknown:true}})).toBeNull();
  }
  expect(firstColors.size).toBe(5);
  expect(outfits.get(1)).not.toEqual(outfits.get(9));
});
