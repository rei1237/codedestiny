import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

// Independent King Wen composition fixture: lower/upper trigram numbers.
// https://iching.sourceforge.net/Documentation/design/design-one/index.html
// 1=heaven, 2=earth, 3=thunder, 4=wind, 5=fire, 6=water, 7=lake, 8=mountain.
const pairs = `11 22 36 68 16 61 62 26 14 71 12 21 51 15 82 23
37 48 72 24 35 58 28 32 31 18 38 47 66 55 87 43
81 13 25 52 54 75 86 63 78 34 17 41 27 42 67 46
57 45 33 88 84 73 53 85 44 77 64 76 74 83 56 65`.split(/\s+/);
const symbols = ['', '☰', '☷', '☳', '☴', '☲', '☵', '☱', '☶'];
const source = readFileSync(new URL('../../js/iching-engine.js', import.meta.url), 'utf8');

function harness() {
  let result;
  const context = vm.createContext({
    window: {},
    document: { getElementById: id => id === 'ichingQuestion' ? { value: '  나의 진로  ' } : null },
    setTimeout: fn => fn(),
    capture: (...args) => { result = args; },
  });
  vm.runInContext(source.replace(/\}\)\(\);\s*$/, `
    window.reveal = _doReveal;
    window.names = HEXAGRAM_NAMES;
    window.wisdom = HEXAGRAM_WISDOM;
    _renderResult = capture;
  })();`), context);
  return { context, reveal(seed) { context.window.reveal(seed); return result; } };
}

test('all 64 rendered hexagrams match lower/upper composition, name and wisdom', () => {
  const { context, reveal } = harness();
  const seen = new Set();
  for (let seed = 0; seed < 8192; seed++) {
    const [upper, lower, char, name, wisdom, question] = reveal(seed);
    const index = char.charCodeAt(0) - 0x4DC0;
    const pair = pairs[index];
    assert.ok(pair, `invalid hexagram at seed ${seed}`);
    assert.equal(lower.sym, symbols[Number(pair[0])], `lower at seed ${seed}`);
    assert.equal(upper.sym, symbols[Number(pair[1])], `upper at seed ${seed}`);
    assert.equal(name, context.window.names[index]);
    assert.equal(wisdom, context.window.wisdom[name]);
    assert.equal(question, '나의 진로');
    seen.add(index);
  }
  assert.equal(seen.size, 64);
});

test('seed zero resolves fire over mountain to hexagram 56, not mountain over water', () => {
  const { reveal } = harness();
  const [upper, lower, char, name] = reveal(0);
  assert.equal(upper.sym, '☲');
  assert.equal(lower.sym, '☶');
  assert.equal(char, String.fromCharCode(0x4DC0 + 55));
  assert.equal(name, '화산려');
  assert.deepEqual(reveal(0), reveal(0));
});

test('maximum unsigned RNG output remains inside the eight trigram indexes', () => {
  const { reveal } = harness();
  // Inverse LCG: force the first or second generated uint32 to 0xffffffff.
  const previous = value => Number(BigInt.asUintN(32, (BigInt(value) - 1013904223n) * 4276115653n));
  for (const state of [previous(0xffffffff), previous(previous(0xffffffff))]) {
    const result = reveal(state ^ 0xCAFEBABE);
    assert.ok(result[0].sym);
    assert.ok(result[1].sym);
    assert.ok(result[3]);
  }
});

// 2026-12-19: 여섯 효·변효·지괘, 괘 단위 나아감/멈춤, 질문 답은 뽑은 괘로(docs/handoff/innate-temperament-2026-12-17/results/3-4.md).
// 세 효(아래부터, 1 = 양효). 위 fixture 번호 기준이라 엔진 표와 따로 적은 기준이다.
const trigramLines = { 1: [1, 1, 1], 2: [0, 0, 0], 3: [1, 0, 0], 4: [0, 1, 1], 5: [1, 0, 1], 6: [0, 1, 0], 7: [1, 1, 0], 8: [0, 0, 1] };
const hexLines = (index) => [...trigramLines[pairs[index][0]], ...trigramLines[pairs[index][1]]];

test('moving lines flip into the relating hexagram, about one line in four moves', () => {
  const { reveal } = harness();
  let moved = 0;
  const seen = new Set();
  for (let seed = 0; seed < 4096; seed++) {
    const [, , char, , , , , cast] = reveal(seed);
    const index = char.charCodeAt(0) - 0x4DC0;
    assert.deepEqual([...cast.lines], hexLines(index), `lines at seed ${seed}`);
    const flipped = cast.lines.map((line, at) => (cast.moving.includes(at) ? 1 - line : line));
    const target = pairs.findIndex((_, i) => hexLines(i).join('') === flipped.join(''));
    assert.equal(cast.toChar, String.fromCharCode(0x4DC0 + target), `relating hexagram at seed ${seed}`);
    assert.equal(cast.toNo, target + 1);
    moved += cast.moving.length;
    seen.add(cast.moving.length);
  }
  const rate = moved / (4096 * 6);
  assert.ok(rate > 0.23 && rate < 0.27, `moving line rate ${rate}`);
  assert.ok(seen.has(0) && seen.has(1) && seen.has(4), 'no-change, one-line and many-line casts all occur');
});

const turtle = await import('data:text/javascript;base64,' + Buffer.from((await import('../../apps/toss/canonical/turtle-oracle.mjs')).turtleModule()).toString('base64'));

test('direction comes from the hexagram, not the upper trigram, and the answer follows the cast', () => {
  const answers = new Set();
  let retreat = 0;
  for (let seed = 0; seed < 6000; seed++) {
    const reading = turtle.castTurtle('이 사람과의 연애가 이어질까요?', seed);
    assert.equal(reading.answer.title, '💕 연애·관계');
    answers.add(reading.answer.advice.split(' 물음에')[0]);
    // 천산둔(遯)은 물러날 때다. 상괘가 하늘이어도 나아감이 되면 안 된다.
    if (reading.hexName === '천산둔' && !/지괘/.test(reading.strategy)) { retreat += 1; assert.match(reading.strategy, /멈춤의 괘/); }
  }
  assert.ok(retreat > 0, 'retreat hexagram was drawn');
  assert.ok(answers.size >= 60, `answer should name the drawn hexagram, got ${answers.size} variants`);
  // '내일'의 '일'은 진로 물음이 아니다.
  assert.notEqual(turtle.castTurtle('내일 마음이 편해질까요?', 1).answer.title, '💼 진로·커리어');
  assert.ok(!turtle.castTurtle('질문', 1).hexName.includes('지림'));
});

test('hexagram 19 is named 지택림', () => {
  const { context } = harness();
  assert.equal(context.window.names[18], '지택림');
  assert.ok(context.window.wisdom['지택림']);
});
