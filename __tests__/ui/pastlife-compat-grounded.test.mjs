// 전생 궁합 점수는 두 얼굴에서 잰 값으로만 움직인다. 이름·동물 해시가 다시 들어오면 실패한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const context = { window: {}, console };
vm.runInNewContext(read('AnalysisEngine.js'), context);
const engine = context.window.faceAnalysisEngine;
const face = (extra = {}) => ({ faceRatio: 0.8, eyeSlant: -2, eyeDistRatio: 1.05, mouthCurve: 0.004, mouthRatio: 1.4, noseWidthRatio: 0.9, samjung: { upper: 0.35, middle: 0.33, lower: 0.32 }, ...extra });
const read2 = (a, b, names = ['사슴상', '곰상']) => JSON.parse(JSON.stringify(engine.calculatePastLifeCompatibility({ primaryAnimal: names[0], extractedFeatures: a }, { primaryAnimal: names[1], extractedFeatures: b })));

test('얼굴이 같으면 동물상 이름이 달라도 점수와 풀이가 같다', () => {
  const one = read2(face(), face({ eyeSlant: 1 }));
  const two = read2(face(), face({ eyeSlant: 1 }), ['호랑이상', '토끼상']);
  assert.deepEqual([two.score, two.metrics, two.sections, two.practice], [one.score, one.metrics, one.sections, one.practice]);
});

test('한 부위만 바꾸면 그 부위가 맡은 지표만 움직이고 까닭이 남는다', () => {
  const base = read2(face(), face());
  const moved = (change) => { const next = read2(face(), face(change)); return next.metrics.filter((row, index) => row.value !== base.metrics[index].value).map((row) => row.label); };
  assert.deepEqual(moved({ eyeSlant: 1 }), ['전생 끌림']);
  assert.deepEqual(moved({ mouthCurve: -0.004 }), ['말투 궁합']);
  assert.deepEqual(moved({ noseWidthRatio: 0.99 }), ['현실 궁합']);
  assert.deepEqual(moved({ eyeDistRatio: 1.2 }), ['업장 부채', '재회 자력']);
  for (const row of base.metrics) {
    assert.ok(row.reasons.length && row.reasons.every(([name, point]) => name && Number.isInteger(point)), row.label);
    assert.equal(row.value, row.reasons.reduce((sum, [, point]) => sum + point, row.base), row.label);
  }
});

test('실제 얼굴 157개에서 뽑은 쌍이 한 결과로 몰리지 않는다', () => {
  const fixture = JSON.parse(read('scripts/fixtures/physiognomy-landmark-vectors.json'));
  const faces = fixture.samples.map((sample) => {
    const points = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    fixture.indices.forEach((at, index) => { const [x, y, z] = sample.points[index]; points[at] = { x, y, z }; });
    return { extractedFeatures: engine.extractGeometricFeatures(points, sample.aspect) };
  });
  // 일정한 간격으로 고른 1,000쌍 — 돌릴 때마다 같은 표본이다.
  const rows = Array.from({ length: 1000 }, (_, i) => engine.calculatePastLifeCompatibility(faces[(i * 37) % faces.length], faces[(i * 37 + 1 + (i * 11) % (faces.length - 1)) % faces.length]));
  const share = (pick) => { const count = new Map(); for (const row of rows) count.set(pick(row), (count.get(pick(row)) || 0) + 1); return [...count.values()].sort((a, b) => b - a).map((n) => n / rows.length); };
  const relation = share((row) => row.relationType), grade = share((row) => row.grade);
  assert.ok(relation.length === 12 && relation[0] < 0.3, `관계 ${relation.length}종, 가장 잦은 관계 ${relation[0]}`);
  assert.ok(grade.length === 4 && grade[0] < 0.5 && grade.at(-1) > 0.05, `등급 ${grade}`);
  rows[0].metrics.forEach((metric, index) => {
    assert.ok(new Set(rows.map((row) => row.metrics[index].value)).size >= 8, `${metric.label} 점수가 몇 값에 멈췄다`);
    const text = share((row) => row.metrics[index].text);
    assert.ok(text[0] < 0.5, `${metric.label} 문장 하나가 ${text[0]} 를 차지한다`);
  });
});

test('전생 관상 화면에도 해시로 고르는 길이 없다', () => {
  for (const path of ['PastLifeFaceUI.js']) assert.doesNotMatch(read(path), /plfHash|faceSeed|mixSeed|Math\.imul|16777619/u, path);
  const source = read('AnalysisEngine.js');
  const body = source.slice(source.indexOf('  calculatePastLifeCompatibility('), source.indexOf('  calculateCompatibility('));
  assert.doesNotMatch(body, /hash|charCodeAt|seed|Math\.random/iu);
});

// 궁합 화면의 관계 서사 함수들만 떼어 돌린다.
const bond = (() => {
  const source = read('PastLifeFaceUI.js');
  const between = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
  const sandbox = { plfParagraphsHtml: (rows) => rows.join('\n') };
  vm.runInNewContext(`${between('  function plfJosa(', '  /**\n   * 두 사람의 전생')}${between('  function plfBondScenes(', '  /**\n   * 두 사람의 3령')}${between('  function plfPackOverlapLine(', '  /** 점수가 움직인')}`, sandbox);
  return sandbox;
})();

test('겹치는 령이 하나라도 있으면 없다고 말하지 않는다', () => {
  const pack = (names) => Object.fromEntries(['main', 'beside', 'shadow'].map((slot, index) => [slot, { name: names[index] }]));
  for (let mine = 0; mine < 3; mine += 1) for (let theirs = 0; theirs < 3; theirs += 1) {
    const other = ['라', '마', '바'];
    other[theirs] = ['가', '나', '다'][mine];
    assert.doesNotMatch(bond.plfPackOverlapLine(pack(['가', '나', '다']), pack(other)), /하나도 없습니다/u, `${mine}:${theirs}`);
  }
  assert.match(bond.plfPackOverlapLine(pack(['가', '나', '다']), pack(['라', '마', '바'])), /하나도 없습니다/u);
});

test('상대의 전생을 말할 때는 당신이라고 부르지 않는다', () => {
  const guardians = { pack: { title: '담과 눈' }, main: { name: '곰' }, beside: { name: '사슴' }, shadow: { name: '여우' } };
  const person = (name) => ({
    roleName: `${name}지기`, roleTraits: ['끈기'], shapeName: '방형', world: { era: name, place: `${name} 당신의 자리는 당신이 아니라 당신을 본 사람의 것이었습니다.` },
    eventTitle: name, eventAftermath: `${name} 당신은 남았습니다.`, eventEcho: `${name} 당신도 압니다.`, roleEnd: `${name} 당신에게 남았습니다.`, roleEpitaph: `${name} 당신`, roleEcho: `${name} 당신은 지킵니다.`, guardians,
  });
  const scenes = bond.plfBondScenes({ relationType: '', grade: '', closing: '' }, person('숲'), person('강'));
  const partner = scenes.flatMap((scene) => scene.body.split(/(?<=[.」])\s+/u)).filter((sentence) => sentence.includes('강 '));
  assert.equal(partner.length, 6);
  for (const sentence of partner) assert.doesNotMatch(sentence.replace(/「숲 당신」/u, ''), /당신/u);
  assert.match(scenes[1].body, /강 상대의 자리는 상대가 아니라 상대를 본 사람의 것이었습니다\./u);
  assert.match(scenes[0].body, /숲지기였고, 상대는 강지기였습니다\.[\s\S]*‘끈기’라는 기질/u);
});
