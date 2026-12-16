/** @jest-environment node */
import { readFileSync } from 'node:fs';
import engine from '../../js/services/geomancy-chart.js';
import { geomancyNarrativeAdapter, seedGeomancyNarrative } from '../../worker/routes/oracle.js';

// 전통 무늬(머리→발, 1=홑점 2=짝점). 코드 표가 아니라 서양 지오맨시 전승에서 옮긴 기준값이다.
const TRADITION = { Via: '1111', Populus: '2222', Puer: '1121', Puella: '1211', 'Fortuna Major': '2211', 'Fortuna Minor': '1122',
  Acquisitio: '2121', Amissio: '1212', Albus: '2212', Rubeus: '2122', 'Caput Draconis': '2111', 'Cauda Draconis': '1112',
  Conjunctio: '2112', Carcer: '1221', Tristitia: '2221', Laetitia: '1222' };
const rows = Object.fromEntries(Object.values(engine.FIG).map((figure) => [figure.en, figure.r]));
const key = (figure) => figure.map((dot) => (dot ? 1 : 2)).join('');

test('the sixteen figures carry their traditional points', () => {
  expect(Object.fromEntries(Object.entries(rows).map(([name, figure]) => [name, key(figure)]))).toEqual(TRADITION);
  expect(new Set(Object.values(rows).map(key)).size).toBe(16);
  for (const [a, b] of [['Puer', 'Puella'], ['Fortuna Major', 'Fortuna Minor'], ['Acquisitio', 'Amissio'], ['Albus', 'Rubeus'],
    ['Caput Draconis', 'Cauda Draconis'], ['Laetitia', 'Tristitia'], ['Via', 'Via'], ['Populus', 'Populus'], ['Conjunctio', 'Conjunctio'], ['Carcer', 'Carcer']]) {
    expect(key([...rows[a]].reverse())).toBe(key(rows[b]));
  }
});

test('every possible cast ends in a judge with an even number of points', () => {
  const judges = new Set();
  for (let cast = 0; cast < 65536; cast++) judges.add(engine.findFig(engine.fromCounts(Array.from({ length: 16 }, (_, i) => (cast >> i) & 1)).judge).en);
  expect([...judges].sort()).toEqual(['Acquisitio', 'Amissio', 'Carcer', 'Conjunctio', 'Fortuna Major', 'Fortuna Minor', 'Populus', 'Via']);
});

const counts = [9, 10, 10, 11, 9, 9, 10, 10, 10, 9, 10, 9, 10, 10, 9, 10]; // 어머니: Carcer, Fortuna Minor, Acquisitio, Albus
const names = (seed) => ['cause', 'flow', 'judge'].map((role) => seed.input[role].english);
test('the paid reading is calculated on the server from the raw cast', () => {
  const forged = { english: 'Puer', korean: '조작', meaning: '브라우저가 보낸 뜻', advice: '조작' };
  const body = { question: '무엇을 먼저 할까요?', requestId: 'r1', theme: 'alchemist', cards: { cause: forged, flow: forged, judge: forged } };
  // 손계산: 조카 1=1001+1100=0101, 2=0101+0010=0111, 딸=1100·0110·0001·1010, 조카 3=1010, 4=1011
  // 오른쪽 증인 0101+0111=0010(Albus), 왼쪽 증인 1010+1011=0001(Tristitia), 판관 0011(Fortuna Major)
  for (const raw of [{ counts }, { chart: { mothers: [[1, 0, 0, 1], [1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 1, 0]], judge: [1, 0, 0, 0] } }]) {
    const seed = seedGeomancyNarrative({ ...body, ...raw });
    expect(names(seed)).toEqual(['Albus', 'Tristitia', 'Fortuna Major']);
    expect(seed.prompt).not.toMatch(/조작|브라우저가 보낸/);
  }
  expect(names(seedGeomancyNarrative({ ...body, cards: { cause: { english: 'Via' }, flow: { english: 'Albus' }, judge: forged } }))).toEqual(['Via', 'Albus', 'Puer']);
  const missing = seedGeomancyNarrative({ ...body, chart: { mothers: 'broken' }, cards: { judge: forged } });
  expect(names(missing)).toEqual(names(seedGeomancyNarrative({ ...body, chart: {}, cards: { judge: forged } })));
  expect(Object.keys(TRADITION)).toContain(missing.input.judge.english);
});

test('a reading saved before the correction keeps its names, text and drawn points', () => {
  const saved = { english: 'Puer', korean: '불의 충동', meaning: '저장된 뜻', advice: '저장된 조언' };
  const view = geomancyNarrativeAdapter({}).render({ parts: { answer: '저장된 본문' }, body: { requestId: 'old' }, locale: 'ko', input: { question: '질문', theme: 'sultan', cause: saved, flow: saved, judge: saved } });
  expect(view.cards.judge).toEqual(saved);
  expect(engine.SAVED_ROWS.Puer).toEqual([1, 0, 0, 1]);
  expect(readFileSync('geomancy-oracle-v4.html', 'utf8')).toContain('card.rows||SAVED_ROWS[figure.en]||figure.r');
});
