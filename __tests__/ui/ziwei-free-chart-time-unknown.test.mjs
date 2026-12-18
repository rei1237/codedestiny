import '../../scripts/lib/mock-network-guard.cjs';
// 2026-12-19 (3-2b3) 무료 명반 세 곳(셸 기본 명반·/ziwei/chart/·토스)은 생시 미상이면 정오 명반 대신 안내를 보인다.
// 순서: 이미 연 장은 남긴다 → 결제 버튼은 내지 않는다(결제 전 게이트) → 명반·요약만 안내로 바꾼다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
  ZIWEI_CHART_TIME_UNKNOWN_DETAIL, ZIWEI_TIME_FREE_ALTERNATIVES,
} from '../../lib/ziwei/birth-time-requirement.mjs';

const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const shell = read('js/saju-engine.js');

function shellFunction(name) {
  const start = shell.indexOf(`  function ${name}(`);
  assert.ok(start > 0, name);
  const end = shell.indexOf('\n  }\n', start);
  return shell.slice(start, end + 4);
}

test('the shell carries the same chart sentence as the shared module', () => {
  assert.ok(shell.includes(`var _ZW_CHART_TIME_UNKNOWN_DETAIL = '${ZIWEI_CHART_TIME_UNKNOWN_DETAIL}';`));
  const notice = shellFunction('_zwBirthTimeChartNoticeHtml');
  assert.match(notice, /_ZW_BIRTH_TIME_STATEMENT/);
  assert.match(notice, /_ZW_CHART_TIME_UNKNOWN_DETAIL/);
  for (const { href } of ZIWEI_TIME_FREE_ALTERNATIVES) assert.ok(notice.includes(`href="${href}"`), href);
});

test('the shell decides from the birth that drew this chart, not from the active card', () => {
  const fn = shellFunction('_zwChartBirthTimeUnknown');
  const run = (birth) => vm.runInNewContext(`${fn}; _zwChartBirthTimeUnknown()`, { window: { _ziweiBirth: birth, __cdActiveBirthProfile: { birth: { unknownHour: true } } } });
  assert.equal(run({ hour: 12, unknownHour: true }), true);
  assert.equal(run({ hour: 9, minute: 30 }), false);
  assert.equal(run(undefined), false);
});

test('every path that sets the chart birth marks an unknown time', () => {
  assert.match(shell, /window\._ziweiBirth = \{ year: corrYear,[\s\S]{0,160}unknownHour: b\.unknownHour === true \|\| b\.timeUnknown === true \|\| !hasBirthHour,/);
  assert.match(shell, /window\._ziweiBirth=\{year:zwClock\.year,[^\n]*unknownHour:_birthTimeUnknown/);
  for (const file of ['js/core/saju/modalProfileState.js', 'js/saju-engine-continuation.js']) {
    const text = read(file);
    const at = text.indexOf('window._ziweiBirth = {');
    assert.ok(at > 0, file);
    assert.match(text.slice(at, at + 520), /unknownHour: b\.unknownHour === true \|\| b\.timeUnknown === true \|\| b\.hour == null \|\| b\.hour === ''/, file);
  }
});

test('renderZiwei swaps the grid for the guidance and keeps the question AI and report slots', () => {
  const swap = shell.indexOf('var zwChartTimeUnknown = _zwChartBirthTimeUnknown();');
  const mount = shell.indexOf("var sec = document.getElementById(targetId || 'ziweiSection');");
  assert.ok(swap > 0 && swap < mount);
  const block = shell.slice(swap, mount);
  assert.match(block, /_zwBirthTimeChartNoticeHtml\(\)/);
  assert.match(block, /zwDeepAiPromptHtml/);
  assert.match(block, /id="zwComprehensiveReport"/);
  for (const gone of ['zw-grid', 'zw-cell', 'zwDetailPanel', 'zwDestinyPortfolioMount', 'zwLifeAnimalPanel']) assert.ok(!block.includes(gone), gone);
  // 격자를 다시 배치하는 표현 계층은 안내 화면에서 멈춘다.
  const presentation = read('js/core/saju/basicFortunePresentation.js');
  const ziwei = presentation.slice(presentation.indexOf('  function ziwei(area, data) {'));
  assert.ok(ziwei.indexOf("[data-zw-birth-time-unknown-view]") > 0 && ziwei.indexOf("[data-zw-birth-time-unknown-view]") < ziwei.indexOf("area.querySelector('.zw-dashboard')"));
});

test('the unknown-time report keeps only chapters already opened and offers no purchase', () => {
  const fn = shellFunction('_zwOwnedChapter');
  const run = (key, win) => vm.runInNewContext(`${fn}; _zwOwnedChapter(${JSON.stringify(key)})`, { window: win });
  const promo = () => true, paidPeriod = () => false;
  // 무료 기간: 모두에게 열린 키는 해금 원장에 있을 때만 "연 장"이다.
  assert.equal(run('ziwei_love_deep', { cdIsFreeFortuneFeatureKey: promo, isTileKeyUnlocked: () => true, unlockedFeatureMap: {} }), false);
  assert.equal(run('ziwei_love_deep', { cdIsFreeFortuneFeatureKey: promo, isTileKeyUnlocked: () => true, unlockedFeatureMap: { ziwei_love_deep: true } }), true);
  // 유료 기간: 셸의 해금 판정(카드 범위 포함)을 따른다.
  assert.equal(run('ziwei_love_deep', { cdIsFreeFortuneFeatureKey: paidPeriod, isTileKeyUnlocked: () => true }), true);
  assert.equal(run('ziwei_love_deep', { cdIsFreeFortuneFeatureKey: paidPeriod, isTileKeyUnlocked: () => false }), false);
  assert.equal(run('', {}), false);

  const start = shell.indexOf('} else if (_zwChartBirthTimeUnknown()) {');
  const end = shell.indexOf('} else {', start);
  assert.ok(start > 0 && end > start);
  const branch = shell.slice(start, end);
  assert.match(branch, /\.filter\(function\(row\) \{ return _zwOwnedChapter\(row\[0\]\); \}\)/);
  // 결제 버튼을 만드는 조각은 이미 연 장(해금된 게이트)뿐이다. 새 게이트·기본 해석 3장은 없다.
  for (const gone of ['zwBasicPaidGateHtml(', 'ziweiReadingStack', 'sec_persona', 'unlockPremiumFeature']) assert.ok(!branch.includes(gone), gone);
  assert.match(branch, /sec_compat/);
  const keys = [...branch.matchAll(/\['(ziwei_[a-z_]+)', zwExt/g)].map((m) => m[1]);
  const list = shell.match(/var _ZW_OWNED_CHAPTER_KEYS = \[([^\]]+)\];/)[1].match(/ziwei_[a-z_]+/g);
  assert.deepEqual(keys, list);
  // 해금이 늦게 오면 같은 판정으로 다시 맞춘다.
  assert.match(shell, /window\.addEventListener\('cd:unlocks-changed', zwSyncOwnedChapters\);/);
  assert.match(shell, /window\.addEventListener\('cd:tile-locks-updated', zwSyncOwnedChapters\);/);
});

test('the time-known shell report still builds every chapter from the same pieces', () => {
  const stack = shell.slice(shell.indexOf('var ziweiReadingStack ='), shell.indexOf("var contentHtml = '';"));
  for (const name of ['zwExtLoveDeep', 'zwExtTwelvePalaces', 'zwExtDahan', 'zwExtSymbolic', 'zwExtLifeYearly']) assert.match(stack, new RegExp(`\\+${name}\\n`), name);
});

test('/ziwei/chart/ and Toss show the chart guidance instead of a noon chart', () => {
  const section = read('app/components/AdvancedZiweiSectionV2.tsx');
  const branch = section.slice(section.indexOf('if (locale === "ko" && chart.user?.unknownHour) {'));
  assert.ok(section.indexOf('if (locale === "ko" && chart.user?.unknownHour) {') > section.indexOf('if (!chart || !activeChapter) {'));
  const view = branch.slice(0, branch.indexOf('\n  }\n'));
  assert.match(view, /<ZiweiBirthTimeRequired\s+variant="chart"/);
  assert.match(view, /<ZiweiDeepPdfPanel [^>]*birthTimeGuideShown/);
  assert.ok(!view.includes('ZiweiPalaceGrid'));
  const toss = read('apps/toss/src/ZiweiChart.tsx');
  assert.ok(toss.indexOf('if(birth.unknown){setChart(null);setTimeUnknown(true);return;}') < toss.indexOf('calculateZiweiChart(normalized.input)'));
  assert.ok(!toss.includes('정오를 기준으로'));

  const notice = read('app/components/ziwei/ZiweiBirthTimeNotice.tsx');
  assert.match(notice, /chart \? ZIWEI_CHART_TIME_UNKNOWN_DETAIL : ZIWEI_BIRTH_TIME_BLOCK_DETAIL/);
  assert.match(notice, /\{ZIWEI_BIRTH_TIME_STATEMENT\}/);
  assert.match(notice, /ZIWEI_TIME_FREE_ALTERNATIVES\.map/);
});
