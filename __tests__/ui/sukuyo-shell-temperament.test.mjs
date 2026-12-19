// 3-3b3: 셸 무료 숙요 화면(본명숙 결과·27숙 도감)이 4판부터 LLM 상담·본성 심화 4판과 같은 한 벌 원고로 성향을 말한다.
// 옛 화면 원고 표(baseData·professionalSukuyoTraits)는 유료 본성 심화 1판에 묶이므로 고치지 않고, 4판 전·다른 언어·번들 없음이면 옛 글 그대로다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { READING_EDITIONS, STATIC_JUDGEMENT_EDITION } from '../../lib/consultation/reading-edition.mjs';
import { natalShellTraits, mansionShellTraits } from '../../lib/sukuyo/temperament-shell.mjs';
import { natalMansionFromBirth } from '../../worker/lib/natal-mansion.js';
import { sukuyoTemperament } from '../../worker/lib/saju-section/sukuyo-temperament.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const QUANTUM = read('js/saju-engine-tarot-sukuyo-quantum.js');
const BUNDLE = read('js/core/sukuyo-temperament.generated.js');
const PRESENTATION = read('js/core/saju/basicFortunePresentation.js');
const LIVE = Date.parse(READING_EDITIONS.find(({ edition }) => edition === STATIC_JUDGEMENT_EDITION).startsAt);
const HAN = [...'角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'];
const BODY = ['core', 'love', 'social', 'work', 'wealth', 'advice'];
const TEXT = ['desc', ...BODY, 'hidden', 'karma', 'mantra'];

const slice = (from, to) => {
  const start = QUANTUM.indexOf(from);
  const end = QUANTUM.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `${from} … ${to}`);
  return QUANTUM.slice(start, end);
};
const LANG = slice('function _sajuQuantumNormalizeLang(', 'function _sajuQuantumText(');
const HELPERS = slice('/* ── 숙요 한 벌 원고(4판, 3-3b3)', 'function renderSukuyo(');

// 옛 화면 원고 두 벌(calcSukuyoData 안의 표). 위숙은 危가 '위1', 胃가 '위2'다.
const oldTables = (() => {
  const base = slice('const baseData = {', '\n    };\n') + '\n    };';
  const pro = slice('const professionalSukuyoTraits = {', '\n    };\n') + '\n    };';
  return vm.runInNewContext(`${base}\n${pro}\n({ baseData, professionalSukuyoTraits })`);
})();
const OLD_KEY = ['각', '항', '저', '방', '심', '미', '기', '두', '여', '허', '위1', '실', '벽', '규', '루', '위2', '묘', '필', '자', '삼', '정', '귀', '류', '성', '장', '익', '진'];
const sentences = (text) => String(text || '').split(/(?<=[.!?。])\s+/u).map((line) => line.trim()).filter((line) => line.length >= 12);

function shell({ now, lang = 'ko', bundle = true } = {}) {
  const requested = [];
  const document = { cookie: '', head: { appendChild: (node) => requested.push(node.src) }, createElement: () => ({}) };
  const context = { document, location: { search: lang === 'ko' ? '' : `?lang=${lang}`, pathname: '/', hostname: 'test' }, localStorage: { getItem: () => null }, URLSearchParams, Date: class extends Date { static now() { return now; } }, console };
  context.window = context;
  vm.createContext(context);
  if (bundle) vm.runInContext(BUNDLE, context);
  vm.runInContext(`${LANG}\n${HELPERS}\nwindow.sySukuyoShellTemperament = sySukuyoShellTemperament; window.sySukuyoTemperamentPending = sySukuyoTemperamentPending; window.syLoadSukuyoTemperament = syLoadSukuyoTemperament;`, context);
  return { context, requested };
}

// 1950~2010년 고정 표본(선형 합동, 씨앗 고정). 월숙표 본명숙과 칠요가 화면의 lunarObj 모양으로 들어온다.
function births(count) {
  let seed = 20261219;
  const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const start = Date.UTC(1950, 0, 1);
  return Array.from({ length: count }, () => new Date(start + next(22280) * 86400000).toISOString().slice(0, 10));
}
const lunarObjOf = (mansion) => ({ rule: mansion.rule, mansionIdx: mansion.index, weekday: mansion.weekday,
  lunarTable: { lunarMonth: mansion.lunarMonth, lunarDay: mansion.lunarDay, isLeapMonth: mansion.isLeapMonth } });

test('from edition 4 the natal reading names the same temperament as the paid nature deep dive (edition 4)', () => {
  const { context } = shell({ now: LIVE });
  const seen = new Set();
  for (const birthDate of births(300)) {
    const mansion = natalMansionFromBirth({ birthDate });
    assert.ok(mansion, birthDate);
    const shown = context.sySukuyoShellTemperament(lunarObjOf(mansion));
    assert.equal(shown.label, sukuyoTemperament(mansion).label, birthDate);
    assert.equal(shown.evidence[0], sukuyoTemperament(mansion).evidence[0], birthDate);
    for (const key of TEXT) assert.equal(typeof shown.traits[key], 'string', `${birthDate} ${key}`);
    assert.doesNotMatch(Object.values(shown.traits).join(' '), /undefined|NaN|null|\d+점/u, birthDate);
    seen.add(mansion.index);
  }
  assert.equal(seen.size, 27);
});

test('the 27 mansions no longer carry the screen misreadings or any sentence of the two old manuscripts', () => {
  // '분위기'·'뒷정리' 같은 낱말 속 글자는 오독이 아니다.
  const MISREAD = { 16: /돌봄|치유|공감/u, 26: /(?<!뒷)정리|종결|전환|마무리/u, 10: /(?<!분)위기|전환|용기/u, 15: /축적|분석|기획/u, 11: /꾸준|유지하는 시기/u };
  for (let index = 0; index < 27; index += 1) {
    for (const found of [mansionShellTraits(index), ...[0, 3, 6].map((weekday) => natalShellTraits({ rule: 'lunar-table-v1', mansionIdx: index, weekday, lunarTable: { lunarMonth: 3, lunarDay: 9, isLeapMonth: false } }))]) {
      const text = TEXT.map((key) => found.traits[key]).join(' ');
      if (MISREAD[index]) assert.doesNotMatch(text, MISREAD[index], `${HAN[index]} ${text}`);
      const key = OLD_KEY[index];
      const old = [oldTables.baseData[key], oldTables.professionalSukuyoTraits[key]].flatMap((row) => Object.values(row || {}).flatMap(sentences));
      assert.ok(old.length > 10, key);
      for (const line of old) assert.ok(!text.includes(line), `${HAN[index]} keeps "${line}"`);
      assert.ok(found.evidence[0].includes(`${HAN[index]}宿`), found.evidence[0]);
    }
  }
});

test('hidden and karma stay out of the free natal reading body (verify-sukuyo-reading-house rule) while the body names strength and weakness', () => {
  for (let index = 0; index < 27; index += 1) {
    for (const found of [mansionShellTraits(index), natalShellTraits({ rule: 'lunar-table-v1', mansionIdx: index, weekday: 1, lunarTable: { lunarMonth: 7, lunarDay: 15 } })]) {
      const body = BODY.map((key) => found.traits[key]).join('\n');
      for (const key of ['hidden', 'karma', 'mantra']) assert.ok(!found.traits[key] || !body.includes(found.traits[key]), `${HAN[index]} ${key}`);
      assert.ok(found.traits.core.includes('장점') || /복이에요|재주예요|매력이에요|밑천이에요/u.test(found.traits.core), `${HAN[index]} core names a strength`);
      // 장점과 약점은 성격 칸에 함께 나온다(단점 → 도움 행동은 '오늘의 작은 실천'). hidden 은 본문에 쓰지 않은 숙 분류의 약점이다(칠요를 모르는 도감은 비어 있다).
      assert.match(found.traits.core, /약점/u, `${HAN[index]} core names the weakness`);
      assert.ok(found.traits.advice && !found.traits.core.includes(found.traits.advice), `${HAN[index]} advice stands alone`);
      if (found.evidence.length === 3) assert.ok(found.traits.hidden.length > 10, `${HAN[index]} natal hidden`);
    }
  }
});

test('before edition 4, in other languages, or without the bundle the screen keeps its old copy', () => {
  const mansion = natalMansionFromBirth({ birthDate: '1988-03-14' });
  for (const options of [{ now: LIVE - 1 }, { now: LIVE, lang: 'en' }, { now: LIVE, lang: 'ja' }, { now: LIVE, bundle: false }]) {
    const { context } = shell(options);
    assert.equal(context.sySukuyoShellTemperament(lunarObjOf(mansion)), null, JSON.stringify(options));
    assert.equal(context.cdSukuyoShellTraitsByIndex(16), null, JSON.stringify(options));
  }
  // 달 황경으로 정한 옛 숙(월숙표 표식 없음)은 4판이어도 옛 글이다.
  const { context } = shell({ now: LIVE });
  assert.equal(context.sySukuyoShellTemperament({ mansionIdx: 3, weekday: 2 }), null);
  assert.equal(context.cdSukuyoShellTraitsByIndex(16).desc, mansionShellTraits(16).traits.desc);
});

test('only Korean screens fetch the bundle, once, from the cache-keyed URL', async () => {
  const ko = shell({ now: LIVE, bundle: false });
  assert.equal(ko.context.sySukuyoTemperamentPending(), true);
  ko.context.syLoadSukuyoTemperament().catch(() => {});
  ko.context.syLoadSukuyoTemperament().catch(() => {});
  assert.equal(ko.requested.length, 1);
  assert.match(ko.requested[0], /^\/js\/core\/sukuyo-temperament\.generated\.js\?v=build-[0-9a-f]{12}$/u);
  assert.doesNotMatch(ko.requested[0], /build-0{12}/u);
  const en = shell({ now: LIVE, lang: 'en', bundle: false });
  assert.equal(en.context.sySukuyoTemperamentPending(), false);
});

test('the renderer swaps only the trait copy and the 27-mansion reader prefers the edition 4 copy', () => {
  const render = slice('function renderSukuyo(', 'function renderQuantumStrategyStub(');
  // 바꿔 끼우기는 calcSukuyoData 결과 뒤, 대시보드·본문·질문 상담 기록(_syLastSukuyoBasicResult)보다 앞이다.
  const at = (needle) => { const index = render.indexOf(needle); assert.ok(index > 0, needle); return index; };
  assert.ok(at('let sData = calcSukuyoData(lunarObj);') < at('sData.traits = Object.assign(') && at('sData.traits = Object.assign(') < at('window._syLastSukuyoBasicResult = sData ?'));
  assert.ok(at('if (sySukuyoTemperamentPending())') < at('let sData = calcSukuyoData(lunarObj);'));
  assert.match(PRESENTATION, /window\.cdSukuyoShellTraitsByIndex\(m\.index\)[^\n]*\n[^\n]*syReadingBody\(v4\|\|m\.traits,labels\)/u);
  // 옛 표는 그대로 둔다(유료 본성 심화 1판이 같은 표를 묶는다).
  assert.ok(!slice('function calcSukuyoData(', 'function getDailyKarmicGuidance(').includes('SukuyoTemperament'));
});
