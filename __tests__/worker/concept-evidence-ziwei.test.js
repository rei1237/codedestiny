/** @jest-environment node */
import { buildZiweiEvidence, loadZiweiChart, CONCEPT_ZIWEI_FIELDS, CONCEPT_ZIWEI_PEOPLE_FIELDS, ZIWEI_PEOPLE_TARGETS } from '../../worker/lib/concept-consult/evidence/ziwei.js';

// 컨셉 상담 자미두수 근거(부부궁·재백궁). 명반은 엔진이 준 모양 그대로의 작은 표본을 쓴다.
const palace = (name, branchIndex, earthlyBranch, patch = {}) => ({ name, branchIndex, earthlyBranch, stem: '정', mainStars: [], assistantStars: [], maleficStars: [], transformations: [], selfTransformations: [], brightness: {}, ...patch });
const chart = (patch = {}) => ({
  palaces: [
    palace('부부궁', 11, '해', { mainStars: ['천동'], transformations: ['화기:천동'], selfTransformations: ['화권:천동'], brightness: { 천동: '묘' } }),
    palace('재백궁', 9, '유', { stem: '을', maleficStars: ['경양'], brightness: { 경양: '함' } }),
    palace('복덕궁', 3, '묘', { mainStars: ['천기', '거문'], assistantStars: ['함지'], brightness: { 천기: '왕', 거문: '묘' } }),
    palace('관록궁', 5, '사', { mainStars: ['천량'], brightness: { 천량: '함' } }),
  ],
  sanFangSiZheng: { byPalace: { 부부궁: { opposite: '관록궁', palaceNames: ['부부궁', '복덕궁', '천이궁', '관록궁'] } } },
  uncertainty: { birthTimeUnknown: false, brightnessUnavailable: false },
  ...patch,
});
const fact = (out, id) => out.facts.find((item) => item.id === id);
const INPUT = { birthDate: '1990-05-17', birthTime: '08:30', hasBirthTime: true, calendarType: 'solar', gender: 'female', targetDate: '2026-12-23' };

test('부부궁·재백궁의 자리와 별을 네 근거로 내고, 같은 명반은 같은 결과다', () => {
  const out = buildZiweiEvidence({ chart: chart(), timeKnown: true });
  expect(out.facts.map((item) => item.id).sort()).toEqual([...CONCEPT_ZIWEI_FIELDS].sort());
  expect(out).toMatchObject({ timing: [], unknown: [] });
  expect(fact(out, 'ziweiSpousePalace')).toMatchObject({ value: '정해 자리 · 주성 천동(묘)', source: 'ziwei.palaces.spouse', detail: { empty: false, opposite: '관록궁', triad: ['복덕궁', '천이궁', '관록궁'] } });
  expect(fact(out, 'ziweiSpouseStars').detail).toMatchObject({ main: [{ name: '천동', brightness: '묘' }], transformations: [{ kind: '화기', star: '천동' }], selfTransformations: [{ kind: '화권', star: '천동' }] });
  expect(buildZiweiEvidence({ chart: chart() })).toEqual(out);
});

test('주성이 없는 궁은 빈 궁이라 적고 맞은편 궁의 주성을 붙인다', () => {
  const out = buildZiweiEvidence({ chart: chart() });
  // 삼방사정이 없으면 맞은편은 지지 자리(여섯 칸 건너)로 찾는다: 유(9) ↔ 묘(3).
  expect(fact(out, 'ziweiWealthPalace')).toMatchObject({ value: '을유 자리 · 주성 없음(빈 궁)', detail: { empty: true, opposite: '복덕궁' } });
  expect(fact(out, 'ziweiWealthPalace').plain).toContain('맞은편 복덕궁의 주성은 천기(왕), 거문(묘)입니다.');
  expect(fact(out, 'ziweiWealthStars')).toMatchObject({ value: '주성 없음 · 살성 경양(함)', detail: { main: [], malefic: [{ name: '경양', brightness: '함' }], opposite: { palace: '복덕궁' } } });
});

test('태어난 시간을 모르면 근거 없이 unknown 만 낸다', () => {
  const empty = { facts: [], timing: [], unknown: ['birthTime'] };
  expect(buildZiweiEvidence({ chart: chart(), timeKnown: false })).toEqual(empty);
  expect(buildZiweiEvidence({ chart: chart({ uncertainty: { birthTimeUnknown: true } }) })).toEqual(empty);
});

test('없는 것은 지어내지 않는다 — 궁이 없으면 그 근거만 빠지고, 밝기를 모르면 밝기를 적지 않는다', () => {
  const noWealth = buildZiweiEvidence({ chart: chart({ palaces: chart().palaces.filter((item) => item.name !== '재백궁') }) });
  expect(noWealth.facts.map((item) => item.id)).toEqual(['ziweiSpousePalace', 'ziweiSpouseStars']);
  const dim = buildZiweiEvidence({ chart: chart({ uncertainty: { birthTimeUnknown: false, brightnessUnavailable: true } }) });
  expect(fact(dim, 'ziweiSpouseStars').detail.main).toEqual([{ name: '천동' }]);
  expect(buildZiweiEvidence({ chart: null })).toEqual({ facts: [], timing: [], unknown: [] });
});

test('명반은 기존 어댑터로 부르고, 시간이 없으면 부르지 않으며, 기준일이 없으면 실패한다', async () => {
  const calls = [];
  const calculator = async (args, options) => { calls.push([args.birthInfo.birthDate, options.year]); return chart(); };
  expect(await loadZiweiChart(INPUT, { calculator })).toEqual(chart());
  expect(calls).toEqual([['1990-05-17', 2026]]);
  expect(await loadZiweiChart({ ...INPUT, birthTime: '', hasBirthTime: false }, { calculator })).toBeNull();
  await expect(loadZiweiChart({ ...INPUT, targetDate: undefined }, { calculator })).rejects.toMatchObject({ code: 'CONCEPT_EVIDENCE_INVALID' });
  expect(calls).toHaveLength(1);
});

test('사람 자리는 교우궁(엔진 이름 노복궁)과 천이궁을 같은 방식으로 내고, 기존 두 궁의 근거는 바뀌지 않는다', async () => {
  const real = await loadZiweiChart(INPUT);
  const people = buildZiweiEvidence({ chart: real, timeKnown: true, targets: ZIWEI_PEOPLE_TARGETS });
  expect(people.facts.map((item) => item.id).sort()).toEqual([...CONCEPT_ZIWEI_PEOPLE_FIELDS].sort());
  expect(fact(people, 'ziweiFriendsPalace').label).toContain('교우궁');
  expect(JSON.stringify(people.facts.map(({ label, value, plain }) => [label, value, plain]))).not.toContain('노복궁');
  expect(buildZiweiEvidence({ chart: real, timeKnown: false, targets: ZIWEI_PEOPLE_TARGETS })).toEqual({ facts: [], timing: [], unknown: ['birthTime'] });
});

test('실제 엔진의 명반에서도 네 근거가 나온다', async () => {
  const out = buildZiweiEvidence({ chart: await loadZiweiChart(INPUT), timeKnown: true });
  expect(out.facts.map((item) => item.id).sort()).toEqual([...CONCEPT_ZIWEI_FIELDS].sort());
  expect(fact(out, 'ziweiSpousePalace').value).toBe('정해 자리 · 주성 천동(묘)');
  expect(fact(out, 'ziweiWealthPalace').detail).toMatchObject({ empty: true, opposite: '복덕궁' });
});
