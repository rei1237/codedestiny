// 같은 출생 입력을 초융합 어댑터·영냥이 컨텍스트·흑월(읽기 전용)에 넣었을 때 대운·대한·신살·십성이 일치하는지 본다.
// 세 서비스가 모두 내놓는 값만 비교하고, 한쪽이 내놓지 않는 값은 있는 쪽만 확인하며 빈칸을 적어 둔다.
//   - 신살: 초융합·흑월은 신살을 내놓지 않는다. 영냥이 shinsal 사실은 연애 신살(worker/lib/saju-shinsal.js)이라
//     정본(lib/saju/natal-core) 결과와 모양이 다르다 → 세 서비스의 기둥을 판단 어댑터에 넣은 정본 신살로 비교한다.
//   - 십성: 초융합 사주 어댑터는 십성 분포를 글(tenGodsSummary)로만 내놓는다 → 분포는 영냥이·흑월끼리, 초융합은 대운 십성으로 비교한다.
import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import { build } from 'esbuild';
import { buildSajuAdapter } from '../../worker/lib/guardian-fortune/adapters/saju.js';
import { buildZiweiAdapter } from '../../worker/lib/guardian-fortune/adapters/ziwei.js';
import { buildHeukwolAnalysis } from '../../worker/lib/heukwol-analysis.js';
import { chartFacts } from '../../lib/fusion-council/chart-facts.mjs';
import { buildTimingRows } from '../../lib/fusion-council/timing-concordance.mjs';
import { readSajuJudgement, sajuPillarsFrom } from '../../lib/fusion-council/saju-judgement-adapter.mjs';

const AS_OF = '2026-06-15T03:00:00Z';
const NOW = new Date(AS_OF);
const BIRTH = { birthDate: '1990-05-15', birthTime: '14:30', gender: 'female', calendarType: 'solar' };

async function loadYeongnyangi() {
  const out = await build({
    stdin: { contents: "export {saju} from './worker/yeongnyangi/fortune/saju/index'; export {ziwei} from './worker/yeongnyangi/fortune/ziwei/index';", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', loader: { '.wasm': 'binary' },
  });
  const filename = `${process.cwd()}/fusion-council-yeongnyangi.cjs`;
  const mod = new Module(filename);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(process.cwd());
  mod._compile(out.outputFiles[0].text, filename);
  return mod.exports;
}

const services = (async () => {
  const yn = await loadYeongnyangi();
  const fusionInput = { ...BIRTH, hasBirthTime: true, targetDate: '2026-06-15', topic: 'daily' };
  const profile = { personA: BIRTH };
  return {
    fusion: {
      saju: await buildSajuAdapter(fusionInput, { fusionExpert: true, now: NOW }),
      ziwei: await buildZiweiAdapter(fusionInput, { fusionExpert: true }),
    },
    yeongnyangi: {
      saju: await yn.saju.calculate(yn.saju.validateInput(profile), { asOf: AS_OF }),
      ziwei: await yn.ziwei.calculate(yn.ziwei.validateInput(profile), { asOf: AS_OF }),
    },
    heukwol: buildHeukwolAnalysis({ date: BIRTH.birthDate, time: BIRTH.birthTime, timeKnown: true, gender: BIRTH.gender }, 2026, NOW),
  };
})();

test('원국 기둥: 세 서비스가 같은 네 기둥을 낸다', async () => {
  const { fusion, yeongnyangi, heukwol } = await services;
  const fromFusion = sajuPillarsFrom(fusion.saju);
  assert.deepEqual(sajuPillarsFrom(chartFacts(yeongnyangi.saju)), fromFusion);
  assert.deepEqual(sajuPillarsFrom(heukwol), fromFusion);
  assert.ok(Object.values(fromFusion).every(Boolean));
});

test('대운: 기둥·연도 구간·십성이 초융합과 영냥이에서 같고, 흑월의 현재 대운과도 같다', async () => {
  const { fusion, yeongnyangi, heukwol } = await services;
  const cycles = (facts) => facts.majorLuck.cycles.filter((c) => c.pillar).map((c) => [c.pillar, c.startYear, c.endYear, c.stemTenGod]);
  const fusionFacts = chartFacts(fusion.saju), ynFacts = chartFacts(yeongnyangi.saju);
  assert.deepEqual(cycles(ynFacts), cycles(fusionFacts));
  const current = fusionFacts.majorLuck.cycles.find((c) => c.pillar && c.startYear <= 2026 && 2026 <= c.endYear);
  assert.equal(heukwol.luckJudgement.daeun.pillar, current.pillar);
  assert.equal(heukwol.months[0].saju[0].major.pillar, current.pillar);
  assert.equal(heukwol.months[0].saju[0].major.tenGod, current.stemTenGod);
  // 시기 행: 영냥이는 교운일까지 있어 date, 초융합은 연도 구간만 있어 year — 같은 대운을 같은 순서로 가리킨다.
  const rows = (chart) => buildTimingRows({ saju: chart }).rows.filter((row) => row.kind === '대운');
  assert.deepEqual(rows(yeongnyangi.saju).map((row) => [row.id, row.pillar]), rows(fusion.saju).map((row) => [row.id, row.pillar]));
  assert.ok(rows(yeongnyangi.saju).every((row) => row.precision === 'date' && row.approximation === '무렵'));
  assert.ok(rows(fusion.saju).every((row) => row.precision === 'year'));
});

test('대한: 궁·나이 구간과 연도 환산이 세 서비스에서 같다', async () => {
  const { fusion, yeongnyangi, heukwol } = await services;
  const daehan = (list) => list.map((item) => [item.palaceName, item.startAge, item.endAge]);
  const fusionFacts = chartFacts(fusion.ziwei), ynFacts = chartFacts(yeongnyangi.ziwei);
  assert.deepEqual(daehan(ynFacts.majorLuck), daehan(fusionFacts.majorLuck));
  assert.deepEqual(daehan(heukwol.chart.majorLuck), daehan(fusionFacts.majorLuck));
  assert.equal(ynFacts.minorLuck.baseYear, fusionFacts.minorLuck.baseYear);
  assert.equal(heukwol.chart.minorLuck.baseYear, fusionFacts.minorLuck.baseYear);
  const years = (chart) => buildTimingRows({ ziwei: chart }).rows.filter((row) => row.kind === '대한').map((row) => [row.id, row.start, row.end]);
  assert.deepEqual(years(yeongnyangi.ziwei), years(fusion.ziwei));
  assert.deepEqual(years(heukwol.chart), years(fusion.ziwei));
  const first = years(fusion.ziwei)[0];
  assert.equal(Number(first[1]), fusionFacts.minorLuck.baseYear + fusionFacts.majorLuck[0].startAge - 1);
});

test('신살·판단: 판단 어댑터가 세 서비스의 기둥에서 같은 결과를 내고 흑월 판정과 맞는다', async () => {
  const { fusion, yeongnyangi, heukwol } = await services;
  const read = (source) => readSajuJudgement({ pillars: sajuPillarsFrom(source), periods: [{ daeun: heukwol.luckJudgement.daeun.pillar, label: '대운' }] });
  const [f, y, h] = [read(fusion.saju), read(chartFacts(yeongnyangi.saju)), read(heukwol)];
  assert.ok(f.shinsal.valid && f.shinsal.ruleIds.length > 0);
  assert.deepEqual(y.shinsal.ruleIds, f.shinsal.ruleIds);
  assert.deepEqual(h.shinsal.ruleIds, f.shinsal.ruleIds);
  assert.equal(y.shinsalBlock, f.shinsalBlock);
  assert.ok(f.shinsalBlock.length > 0);
  assert.deepEqual(h.natal, heukwol.luckJudgement.natal, '흑월 원국 판정과 같다');
  assert.deepEqual(h.luck[0], heukwol.luckJudgement.daeun, '흑월 대운 판정과 같다');
  assert.deepEqual(f.natal, h.natal);
  // 영냥이 shinsal 사실은 연애 신살 엔진이라 정본과 직접 비교하지 않는다(빈칸). 모양만 확인한다.
  assert.ok(Array.isArray(chartFacts(yeongnyangi.saju).shinsal?.stars));
});

test('십성: 분포는 영냥이·흑월이 같고, 초융합은 대운 십성으로만 확인한다', async () => {
  const { fusion, yeongnyangi, heukwol } = await services;
  assert.deepEqual(chartFacts(yeongnyangi.saju).tenGods, heukwol.natal.tenGods);
  assert.equal(fusion.saju.expertEvidence.tenGods, undefined, '초융합은 십성 분포를 근거로 내놓지 않는다(빈칸)');
  assert.match(fusion.saju.tenGodsSummary, /십성/);
});
