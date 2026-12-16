// 최애 카드의 오라·무드·한마디는 두 사람의 사주에서 나온다. 이름을 바꿔도 같아야 한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = await build({
  stdin: { contents: "export { analyzeDestinyBias } from './app/saju/destiny-bias/engine/destinyBiasEngine'; export * from './app/saju/destiny-bias/engine/destinyBiasMeta';", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', write: false, absWorkingDir: root, alias: { '@': root.replace(/[\\/]$/, '') }, logLevel: 'silent',
});
const { analyzeDestinyBias, getAuraTheme, getMoodKeywords } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'));
const read = (userName, biasName, biasBirthDateInput = '1997-09-01') => analyzeDestinyBias({ userName, biasName, userBirthDateInput: '1994-08-17', biasBirthDateInput, biasMood: '청량', relationMood: '응원형', themeKey: 'moonlight_neon', themeLabel: '' });
const meta = ({ auraType, auraReason, auraMaterial, energyColor, editionLabel, moodKeywords, fansignMessage }) => ({ auraType, auraReason, auraMaterial, energyColor, editionLabel, moodKeywords, fansignMessage });

test('이름만 바꾸면 오라·무드·한마디가 그대로다', () => {
  const base = meta(read('하늘', '별이'));
  for (const [me, bias] of [['바다', '별이'], ['하늘', '달이'], ['A', 'B']]) assert.deepEqual(meta(read(me, bias)), base);
  assert.equal(base.moodKeywords.length, 3);
  assert.match(base.auraReason, /일간/u);
});

test('최애의 일간이 바뀌면 오라가 바뀐다', () => {
  const auras = new Set(Array.from({ length: 10 }, (_, day) => read('하늘', '별이', `1997-09-${String(day + 1).padStart(2, '0')}`).auraType));
  assert.equal(auras.size, 10, '열 천간이 열 오라를 만든다');
});

test('무드는 지표 순위와 신호에서 나온다', () => {
  const facts = { favoriteDayStem: '丁', tenGod: '정인', scores: { emotion: 60, excitement: 50, stability: 90, fanBias: 40, longTerm: 80, communication: 30 }, hasCharm: false, hasMystic: false, hasClash: false };
  assert.deepEqual(getMoodKeywords(facts), ['안정형', '서사형', '치유형']);
  assert.deepEqual(getMoodKeywords({ ...facts, hasMystic: true }), ['몽환형', '안정형', '서사형']);
  assert.equal(getAuraTheme(facts).editionLabel, 'DESTINY VERIFIED');
});

test('해시로 고르는 길이 없다', () => {
  const source = readFileSync(new URL('../../app/saju/destiny-bias/engine/destinyBiasMeta.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /charCodeAt|16777619|Math\.imul|Math\.random/u);
});
