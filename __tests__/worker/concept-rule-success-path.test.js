/** @jest-environment node */
import { SUCCESS_PATHS, successPathRule } from '../../worker/lib/concept-consult/rules/success-path.js';
import { successWindowsRule, tierWindowsRule } from '../../worker/lib/concept-consult/rules/tier-windows.js';

// 성공으로 가는 길 판정. 고정 명식: 일간 임(수), 재성(화) 3개, 태어난 달은 사(화).
const PILLARS = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const PATH = { id: 'luckPath', value: '경진 기묘 무인 정축 병자 을해 갑술 계유' };
const facts = (pillars, extra = []) => [...Object.entries(pillars).filter(([, value]) => value).map(([key, value]) => ({ id: `${key}Pillar`, value })), PATH, ...extra];
const career = (detail) => ({ id: 'ziweiCareerStars', value: '', detail });
const judge = (pillars = PILLARS, extra) => successPathRule({ facts: facts(pillars, extra) }).value;

test('같은 명식은 언제나 같은 길이고, 단계 이름과 점수는 내지 않는다', () => {
  const out = judge();
  expect(judge()).toEqual(out);
  expect(out.type).toBe(SUCCESS_PATHS.wealth.type);
  expect(out.mainSkill.basis).toBe('재성 3개로 가장 많다');
  expect(out.fits).toHaveLength(3);
  expect(out.avoids).toHaveLength(2);
  expect(out.growOrder.length).toBeGreaterThan(0);
  expect(JSON.stringify(out)).not.toMatch(/티어|등급|상위|점수|%/);
});

test('수가 같은 묶음이 있으면 가장 많다고 하지 않고 태어난 달로 골랐다고 밝힌다', () => {
  // 갑술·정묘·병오·임진: 식상·비겁·인성이 2개씩이고 태어난 달은 인성이다.
  const { basis } = judge({ year: '갑술', month: '정묘', day: '병오', hour: '임진' }).mainSkill;
  expect(basis).toBe('인성 2개로 식상·비겁과 수가 같고, 태어난 달의 힘이라 앞세운다');
});

test('원국에 없는 십성은 잠긴 능력이고, 키울 순서는 켜짐과 잠김을 밝히며 연습은 따로 담는다', () => {
  const out = judge();
  const [locked] = out.lockedSkills;
  expect(locked.basis).toBe('비겁이 원국의 천간과 지지 본기에 없다');
  const lockedNames = out.lockedSkills.map((row) => row.name);
  out.growOrder.forEach((row) => expect(row.state).toContain(lockedNames.includes(row.name) ? '아직 잠겨' : '이미 켜져'));
  expect(out.practices.map((row) => row.name)).toEqual(out.growOrder.map((row) => row.name));
  expect(out.practices.every((row) => row.practice)).toBe(true);
  expect(JSON.stringify([out.lockedSkills, out.growOrder])).not.toContain(out.practices[0].practice);
});

test('태어난 시간을 모르면 세 기둥으로 답하고 자미두수를 쓰지 않았다고 밝힌다', () => {
  const out = judge({ ...PILLARS, hour: null });
  expect(out.career).toBeUndefined();
  expect(out.note).toContain('세 기둥');
});

test('관록궁은 사주가 고른 길과 견주고, 빈 궁이면 맞은편 별을 빌려 본다', () => {
  expect(judge(PILLARS, [career({ main: [{ name: '무곡' }] })]).career).toMatchObject({ seat: '관록궁', stars: '무곡', meets: expect.stringContaining('같은 쪽') });
  const borrowed = judge(PILLARS, [career({ main: [], opposite: { palace: '부부궁', main: [{ name: '칠살' }] } })]).career;
  expect(borrowed.seat).toContain('부부궁');
  expect(borrowed.meets).toContain('다른 방식');
});

test('성과가 나는 해는 티어 때와 같은 해를 고르고 티어라는 말을 쓰지 않는다', () => {
  const args = {
    facts: facts(PILLARS), input: { targetDate: '2027-01-01' },
    timing: [{ id: 'yearFlow', value: [
      { year: 2027, until: '2028-02-04', pillar: '정미', stemTenGod: '정재', stemGroup: '재성', branchTenGod: '비견', branchGroup: '비겁' },
    ] }],
  };
  const out = successWindowsRule(args);
  expect(out.value.years).toHaveLength(1);
  expect(out.value.years).toEqual(tierWindowsRule(args).value.years);
  expect(JSON.stringify(out)).not.toContain('티어');
});

test('대운이나 기둥이 모자라면 판정하지 않는다', () => {
  expect(() => successPathRule({ facts: [] })).toThrow();
});
