import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mesh, motionTime, pose, project } from '../../js/core/home-yeoni-motion.mjs';

test('normal frames keep their timing and one stall recovers without a sudden jump', () => {
  let clock = { target: 0, lag: 0 };
  for (const time of [11, 22, 44, 61]) {
    clock = motionTime(clock, time);
    assert.equal(clock.lag, 0);
  }
  clock = motionTime(clock, 151);
  assert.equal(clock.target - clock.lag, 61 + 33);
  for (let t = 162; t < 850; t += 11) {
    const next = motionTime(clock, t);
    const advance = (next.target - next.lag) - (clock.target - clock.lag);
    assert.ok(advance >= 11 - 1e-6 && advance <= 12.1 + 1e-6);
    clock = next;
  }
  assert.equal(clock.lag, 0);
  for (let t = 900; t < 3000; t += 50) {
    clock = motionTime(clock, t);
    assert.ok(clock.lag <= 65);
  }
});

const atlas = JSON.parse(readFileSync(new URL('../../public/images/home/yeoni-expressions/human.json', import.meta.url)));
test('the greeting fits the portrait and expression atlas', () => {
  assert.deepEqual(atlas.canvas, [600, 720]);
  const { left, top, width, height } = atlas.face;
  assert.deepEqual([left, top, width, height], [216, 99, 132, 101]);
  assert.deepEqual(atlas.states, ['half', 'closed', 'smile', 'smileClosed', 'smileHalf']);
});

for (const action of ['welcome', 'listen', 'offer', 'speak']) {
  test(action + ' starts and ends at rest and keeps the skin continuous', () => {
    const m = mesh();
    const rest = new Float32Array(m.vertices.flatMap(v => [v.x, v.y]));
    const last = rest.slice();
    let smallestArea = Infinity, largestStep = 0;
    for (let i = 0; i <= 180; i++) {
      const q = pose(action, i / 60);
      const { xy, indices } = project(m, q);
      if (i === 0 || i === 180) {
        assert.equal(q.blink + q.smile, 0);
        for (let p = 0; p < xy.length; p++) assert.ok(Math.abs(rest[p] - xy[p]) < 0.001);
      }
      for (let p = 0; p < xy.length; p += 2) {
        largestStep = Math.max(largestStep, Math.hypot(xy[p] - last[p], xy[p + 1] - last[p + 1]));
      }
      for (let p = 0; p < indices.length; p += 3) {
        const a = indices[p] * 2, b = indices[p + 1] * 2, c = indices[p + 2] * 2;
        const twiceArea = (xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1])
          - (xy[c] - xy[a]) * (xy[b + 1] - xy[a + 1]);
        smallestArea = Math.min(smallestArea, twiceArea);
      }
      last.set(xy);
    }
    assert.ok(smallestArea > 0, 'no triangle may fold or collapse');
    assert.ok(largestStep > 0.1 && largestStep < 2, 'motion must be visible and continuous');
  });
}
