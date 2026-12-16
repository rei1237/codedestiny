// 화면의 베다 궁합(vedic-astrology.html)이 전통 아쉬타쿠타 정본(nakshatra-ashtakuta-v2)과 같은 점수를 내는지 본다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { vedicKoota } from '../../scripts/lib/static-voice-families.mjs';

const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../worker/lib/nakshatra-ashtakuta-v2.js', import.meta.url))], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
const { ashtakutaFromMoon } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const NAK = 360 / 27;
// 낙샤트라 안에서 라시가 갈리는 자리까지 잡히도록 두 점씩 고른다.
const MOONS = Array.from({ length: 54 }, (_, index) => index * (NAK / 2) + 3);
const GENDER = { M: 'male', F: 'female', '': undefined };

test('여덟 쿠타와 총점이 정본과 같다', async () => {
  for (const lonA of MOONS) for (const lonB of MOONS) {
    for (const [ga, gb] of [['F', 'M'], ['M', 'F'], ['F', 'F'], ['', '']]) {
      const page = await vedicKoota({ lon: lonA, gender: ga }, { lon: lonB, gender: gb });
      const canon = ashtakutaFromMoon({ nakIndexA: Math.floor(lonA / NAK), moonLonA: lonA, genderA: GENDER[ga], nakIndexB: Math.floor(lonB / NAK), moonLonB: lonB, genderB: GENDER[gb] });
      const label = `${lonA}/${lonB}/${ga}${gb}`;
      assert.deepEqual(Array.from(page.breakdown, (row) => [row.key, row.sc, row.max]), canon.items.map((item) => [item.key, (item.scoreRange[0] + item.scoreRange[1]) / 2, item.max]), label);
      assert.equal(page.total, Math.round(((canon.totalRange[0] + canon.totalRange[1]) / 2) * 10) / 10, label);
    }
  }
});

test('셋째·다섯째·일곱째 타라에는 점수를 주지 않는다', async () => {
  const score = async (step) => (await vedicKoota({ lon: 3, gender: 'M' }, { lon: step * NAK + 3, gender: 'F' })).breakdown.find((row) => row.key === 'tara').sc;
  assert.equal(await score(0), 3);
  for (const step of [2, 4, 6]) assert.equal(await score(step), 1.5, `${step + 1}번째 타라`);
});

test('점수마다 어느 별자리에서 나온 값인지 적는다', async () => {
  const page = await vedicKoota({ lon: 47, gender: 'F' }, { lon: 231, gender: 'M' });
  for (const row of page.breakdown) assert.match(row.why, / — .{10,}/u, row.n);
  // 신랑·신부 자리를 바꿔 계산해도 화면 제목과 같은 차례(나 ↔ 상대)로 적는다.
  const yoni = async (mine, other) => (await vedicKoota({ lon: 47, gender: mine }, { lon: 231, gender: other })).breakdown.find((row) => row.key === 'yoni').why;
  assert.match(await yoni('F', 'M'), /^뱀 ↔ 사슴 — /u);
  assert.match(await yoni('M', 'F'), /^뱀 ↔ 사슴 — /u);
});
