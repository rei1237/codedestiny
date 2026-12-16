// 오관·점 정밀 분석은 얼굴에서 잰 값과 사진의 화소로만 말한다. 모두에게 같은 상이 나오거나 없는 것을 지어내면 실패한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadFaceEngine, ogwanFace, ogwanReport } from '../../scripts/lib/static-voice-families.mjs';

const engine = loadFaceEngine();
const fixture = JSON.parse(readFileSync(new URL('../../scripts/fixtures/physiognomy-landmark-vectors.json', import.meta.url), 'utf8'));
// 픽스처에는 입술 바깥선(0·17)과 오른쪽 귀 앞점(356)이 없어 보통 두께의 입술과 왼쪽 귀의 거울상으로 채운다.
const faces = fixture.samples.map((sample) => {
  const points = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  fixture.indices.forEach((at, index) => { const [x, y, z] = sample.points[index]; points[at] = { x, y, z }; });
  const lip = Math.hypot((points[61].x - points[291].x) * sample.aspect, points[61].y - points[291].y) * 0.156;
  points[0] = { ...points[13], y: points[13].y - lip };
  points[17] = { ...points[14], y: points[14].y + lip };
  points[356] = { ...points[127], x: points[234].x + points[454].x - points[127].x, y: points[127].y + points[454].y - points[234].y };
  return { points, aspect: sample.aspect };
});

test('실제 얼굴 157개가 부위마다 여러 상으로 갈리고 닮은 정도는 100점을 넘지 않는다', () => {
  const rows = faces.map(({ points, aspect }) => engine.readFiveOrgans(points, aspect));
  const share = (index) => { const count = new Map(); for (const row of rows) count.set(row[index].best.name, (count.get(row[index].best.name) || 0) + 1); return [...count.values()].sort((a, b) => b - a).map((n) => n / rows.length); };
  for (const [index, kinds, most] of [[0, 5, 0.35], [1, 7, 0.3], [2, 4, 0.35], [3, 4, 0.4], [4, 3, 0.45]]) {
    const got = share(index);
    assert.ok(got.length >= kinds && got[0] <= most, `${rows[0][index].part} ${got.length}종, 가장 잦은 상 ${got[0]}`);
  }
  for (const row of rows.flat()) {
    const scores = [row.best, ...row.near].map((type) => type.score);
    assert.ok(scores.every((score) => Number.isInteger(score) && score > 0 && score <= 100) && scores[0] >= scores[1], `${row.part} ${scores}`);
    assert.doesNotMatch(row.best.name, /삼백안/, '홍채 점이 없는 얼굴에 삼백안을 붙이지 않는다');
  }
});

test('한 부위만 바꾸면 그 부위의 상만 바뀌고 까닭이 되는 잰 값이 함께 나온다', () => {
  const names = (face) => engine.readFiveOrgans(face, 1).map((organ) => organ.best.name);
  const base = names(ogwanFace());
  const drooping = names(ogwanFace({ 46: [0.335, 0.425], 276: [0.665, 0.425], 52: [0.4, 0.398], 282: [0.6, 0.398] }));
  assert.notEqual(drooping[0], base[0]);
  assert.deepEqual(drooping.slice(1), base.slice(1));
  // 고개가 기운 사진도 같은 상으로 읽는다
  const tilt = 8 * Math.PI / 180;
  const tilted = ogwanFace().map(({ x, y, z }) => ({ x: 0.5 + (x - 0.5) * Math.cos(tilt) - (y - 0.5) * Math.sin(tilt), y: 0.5 + (x - 0.5) * Math.sin(tilt) + (y - 0.5) * Math.cos(tilt), z }));
  assert.deepEqual(names(tilted), base);
});

test('점은 화소에 있는 것만 한 번씩 세고, 못 읽은 사진을 점 없는 얼굴이라 하지 않는다', async () => {
  const said = async (dots) => (await ogwanReport({ dots })).moles.textContent.replace(/\s+/g, ' ');
  // 코끝의 점은 이웃한 인중 자리에도 걸치지만 한 번만 센다
  assert.match(await said([[2, [40, 38, 38]]]), /점 1개를 찾았습니다/);
  assert.match(await said([]), /읽은 17곳에 또렷한 점이 없습니다/);
  const blind = await said(null);
  assert.match(blind, /읽지 못했습니다/);
  assert.doesNotMatch(blind, /또렷한 점이 없/);
});

test('점 풀이는 질병·출산·외도·소송·투자를 말하지 않는다', async () => {
  const { organs, moles } = await ogwanReport();
  assert.doesNotMatch(organs.textContent, /일치율|일치도|확률|경합/);
  const source = readFileSync(new URL('../../AnalysisEngine.js', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('  analyzeMolePositions('), source.indexOf('  async loadFaceApiModels('));
  const copy = [...body.matchAll(/(?:title|desc|advice): '([^']+)'/gu)].map((match) => match[1]).join('\n');
  assert.ok(copy.length > 1500 && moles.textContent.length > 100);
  assert.doesNotMatch(copy, /질병|질환|수술|건강|자궁|난산|유산|불임|출산|외도|바람기|소송|송사|투자|주식|부동산|단명|사망/u);
});
