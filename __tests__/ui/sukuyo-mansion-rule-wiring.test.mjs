// 숙을 세는 모든 자리가 산출법(mansionRule)을 넘기는지 본다. 새 호출부가 빠지면 그 화면만 옛 숙을 말하게 된다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../../', import.meta.url);
const CALLS = /(?<!function )\b(?:calculateSukuyoForMoment|buildSukuyoFromMoonLongitude)\(/g;
// 산출법을 넘기지 않아도 되는 자리와 그 까닭. 개수가 달라지면 다시 살핀다.
const EXEMPT = {
  'worker/lib/sukuyo-coordinate.js': [1, '산출법을 얹는 정본 자신'],
  'worker/lib/sukuyo-astronomy.js': [2, '산출법을 얹는 정본 자신(options 를 그대로 넘긴다)'],
  'worker/lib/sukuyo-verified-provider.js': [1, '부른 쪽(business-api)이 산출법을 얹는다'],
  'worker/lib/nakshatra-codex.js': [1, '출생 쪽은 이미 일본 천문 음력 숙(japaneseSukuyo)을 받는다'],
  'worker/lib/life-calibration-signals.js': [2, '출생 달 황경 기준이 정해지지 않아 항상 unavailable'],
  'worker/routes/sukuyo.js': [3, '호출부가 없는 옛 연간운 사본(buildSukuyoYearlyFortuneResult)'],
  'worker/routes/saju-section.js': [2, '궁합 결제 열쇠는 옛 달 황경 숙 번호를 그대로 쓴다(이미 산 사람의 재열람)'],
  'worker/lib/today-sukuyo-detail.js': [3, '주석'],
  'src/features/fortune-tea-house/lib/sukuyoCompatibilityAdapter.ts': [1, '달 황경을 넘기는 호출부가 없는 미리보기 어댑터'],
  'worker/yeongnyangi/fortune/sukuyo/provider.ts': [1, '영냥이는 자기 프롬프트 판과 함께 옮긴다'],
};

function callText(source, at) {
  let depth = 0;
  for (let i = source.indexOf('(', at); i < source.length; i += 1) {
    if (source[i] === '(') depth += 1;
    if (source[i] === ')' && --depth === 0) return source.slice(at, i + 1);
  }
  return source.slice(at);
}

test('every mansion calculation names its rule or is a listed exception', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'worker', 'lib', 'app', 'src'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\n').filter((file) => /\.(?:m?js|tsx?)$/.test(file) && !/generated/.test(file) && fs.existsSync(new URL(file, root)));
  const missing = {};
  let seen = 0;
  for (const file of files) {
    const source = fs.readFileSync(new URL(file, root), 'utf8');
    for (const match of source.matchAll(CALLS)) {
      seen += 1;
      const wrapped = source.slice(Math.max(0, match.index - 20), match.index).endsWith('applyMansionRule(');
      const outer = wrapped ? callText(source, match.index - 'applyMansionRule('.length) : callText(source, match.index);
      if (!/mansionRule/.test(outer)) missing[file] = (missing[file] || 0) + 1;
    }
  }
  assert.ok(seen > 30, String(seen));
  assert.deepEqual(missing, Object.fromEntries(Object.entries(EXEMPT).map(([file, [count]]) => [file, count])));
});

test('browser screens read the core result, so none of them counts a mansion from the moon on its own', () => {
  const files = execFileSync('git', ['grep', '-lE', '__cdCalculateSukuyoAstronomy', '--', 'js', 'index.html', 'app', 'apps/toss/src'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(files.sort(), ['js/core/index-inline-runtime.js', 'js/core/saju/modalProfileState.js', 'js/core/sukuyo-astronomy.js', 'js/saju-engine-tarot-sukuyo-quantum.js']);
});
