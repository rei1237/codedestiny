import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const root = new URL('../../', import.meta.url);
async function load(path) {
  const {outputText} = ts.transpileModule(readFileSync(new URL(path, root), 'utf8'), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022},
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
}
const {restoreStrand, turnBead, dragFraction, beadKey, addVisit, visitKey, visitDays} =
  await load('app/moonlit-lotus/_lib/bead-session.ts');
const {kstTodayYmd} = await load('app/diary/_lib/kst-date.ts');

test('each goal resumes independently, and a finished strand cannot overcount', () => {
  let state = restoreStrand(null);
  assert.equal(state.goal, 9);
  for (const goal of [9, 27, 108]) {
    state = {...state, goal};
    for (let i = 0; i < goal; i++) {
      state = turnBead(state);
      state = restoreStrand(JSON.stringify(state));
      assert.equal(state.counts[state.goal], i + 1);
    }
    assert.equal(turnBead(state), state);
  }
  assert.deepEqual(state.counts, {9: 9, 27: 27, 108: 108});
});

test('drag clamps to a single downward step at narrow and wide widths', () => {
  for (const width of [150, 250, 320]) {
    assert.equal(dragFraction(-50, width), 0);
    assert.ok(dragFraction(10, width) < 1);
    assert.equal(dragFraction(Math.max(24, width * .14), width), 1);
    assert.equal(dragFraction(width * 3, width), 1);
  }
});

test('corrupt local values cannot award a round, a flower, or enable vibration', () => {
  const empty = restoreStrand(null);
  assert.deepEqual(restoreStrand('{'), empty);
  assert.deepEqual(restoreStrand('{"goal":10,"counts":{"9":-1,"27":2.3,"108":109},"vibration":"yes"}'), empty);
  assert.deepEqual(visitDays('{"count":7}'), []);
  assert.deepEqual(visitDays('["2026-02-30",null,"2026-04-01","2026-04-01"]'), ['2026-04-01']);
});

test('a bow and a bead share one petal per KST day, even across missed dates and profile changes', () => {
  const data = new Map();
  const storage = {getItem: key => data.get(key), setItem: (key, value) => data.set(key, value)};
  const a = 'local|a', b = 'local|b';
  assert.notEqual(beadKey(a), visitKey(a));
  assert.notEqual(beadKey(a), beadKey(b));
  const before = kstTodayYmd(new Date('2026-11-30T14:59:59Z'));
  const after = kstTodayYmd(new Date('2026-11-30T15:00:00Z'));
  assert.equal(addVisit(storage, a, before), true);
  assert.equal(addVisit(storage, a, before), false);
  assert.equal(addVisit(storage, a, after), true);
  assert.equal(addVisit(storage, b, after), true);
  for (const day of [11, 15, 21, 24, 27]) assert.equal(addVisit(storage, a, '2026-12-' + day), true);
  assert.equal(addVisit(storage, a, '2027-01-01'), false);
  assert.equal(visitDays(data.get(visitKey(a))).length, 7);
  assert.deepEqual(visitDays(data.get(visitKey(b))), ['2026-12-01']);
  assert.equal(addVisit(null, a, before), false);
  assert.equal(addVisit({getItem() { throw Error('disabled'); }}, a, before), false);
  assert.equal(addVisit({getItem() { return null; }, setItem() { throw Error('quota'); }}, a, before), false);
});
