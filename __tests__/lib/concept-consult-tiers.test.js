/** @jest-environment node */
import { CONCEPT_MIN_RATIO, CONCEPT_TIERS, chapterBudgets, followUpLimit, tierFor } from '../../lib/concept-consult/tiers.mjs';

// 컨셉 상담 가격 단계 — 장 수·엔진 수 경계값과 장별 분량.
const chapters = (count) => Array.from({ length: count }, (_, index) => ({ id: `c${index + 1}` }));
const tier = (count, engines = ['saju']) => tierFor({ chapters: chapters(count), engines });

describe('tierFor 경계값', () => {
  test.each([[4, 'bite'], [5, 'bite'], [6, 'basic'], [8, 'deep'], [11, 'fine']])('%i장은 %s', (count, expected) => {
    expect(tier(count)).toBe(expected);
  });

  test('3장과 17장은 오류다', () => {
    expect(() => tier(3)).toThrow('4개 이상');
    expect(() => tier(17, ['saju', 'tarot', 'ziwei'])).toThrow('16개 이하');
  });

  test('14장이어도 엔진이 2개면 fine, 3개면 master', () => {
    expect(tier(14, ['saju', 'tarot'])).toBe('fine');
    expect(tier(14, ['saju', 'tarot', 'ziwei'])).toBe('master');
  });
});

describe('분량과 후속 질문', () => {
  test('장별 하한은 목표의 80% 이고 합은 단계 목표와 맞는다', () => {
    const product = { tier: 'bite', chapters: [{ id: 'a', weight: 2 }, { id: 'b' }, { id: 'c' }, { id: 'd' }] };
    const budgets = chapterBudgets(product);
    expect(budgets.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(budgets[0].targetChars).toBe(1600);
    expect(budgets[1].targetChars).toBe(800);
    for (const item of budgets) expect(item.minChars).toBe(Math.floor(item.targetChars * CONCEPT_MIN_RATIO));
    expect(budgets.reduce((sum, item) => sum + item.targetChars, 0)).toBe(CONCEPT_TIERS.bite.targetChars);
  });

  test('후속 질문 횟수는 단계 기본값이고 상품이 정수로 덮어쓸 수 있다', () => {
    expect(followUpLimit({ tier: 'bite' })).toBe(0);
    expect(followUpLimit({ tier: 'deep' })).toBe(2);
    expect(followUpLimit({ tier: 'deep', followUps: 0 })).toBe(0);
  });
});
