import '../../scripts/lib/mock-network-guard.cjs';
// 2026-12-17 사용자 결정: 자미 단독 상품은 생시 필수, 다체계 상품은 생시 미상이면 자미만 빼고 푼다.
// 결제 전 입력 단계에서만 막고, 결제 뒤 생성·이어받기는 막지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {
  ZIWEI_BIRTH_TIME_BLOCK_DETAIL, ZIWEI_BIRTH_TIME_NOTICE, ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, ZIWEI_BIRTH_TIME_REQUIRED_REASON,
  ZIWEI_BIRTH_TIME_STATEMENT, ZIWEI_TIME_FREE_ALTERNATIVES, hasZiweiBirthTimeNotice,
} from '../../lib/ziwei/birth-time-requirement.mjs';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';
import { crossTraitProfileV2 as cross, sajuTraitProfileV2 as saju, ziweiTraitProfileV2 as ziwei } from '../../worker/lib/trait-profile/index.js';
import { buildKarmaDestinyIntegratedResult } from '../../worker/lib/karma-destiny-ai-calculations.js';

const read = (file) => fs.readFileSync(file, 'utf8');
const quiet = async (run) => { const { log, warn } = console; console.log = console.warn = () => {}; try { return await run(); } finally { Object.assign(console, { log, warn }); } };
function functionText(text, name) {
  const ast = ts.createSourceFile('route.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const node = ast.statements.find((n) => ts.isFunctionDeclaration(n) && n.name?.text === name);
  assert.ok(node, name); return node.getText(ast);
}

test('the sentence the user asked for is the one every surface shows', () => {
  assert.equal(ZIWEI_BIRTH_TIME_STATEMENT, '자미두수는 태어난 시간이 정확해야 하며, 시간이 다르면 명반 자체가 모두 달라집니다.');
  assert.ok(ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE.startsWith(ZIWEI_BIRTH_TIME_STATEMENT));
  assert.equal(ZIWEI_BIRTH_TIME_REQUIRED_REASON, 'BIRTH_TIME_REQUIRED');
  // 정적 셸(js/saju-engine.js)은 모듈을 가져올 수 없어 같은 문장을 복사해 둔다. 어긋나면 여기서 잡는다.
  const shell = read('js/saju-engine.js');
  assert.ok(shell.includes(`var _ZW_BIRTH_TIME_STATEMENT = '${ZIWEI_BIRTH_TIME_STATEMENT}';`));
  assert.ok(shell.includes(`var _ZW_BIRTH_TIME_BLOCK_DETAIL = '${ZIWEI_BIRTH_TIME_BLOCK_DETAIL}';`));
  for (const { href } of ZIWEI_TIME_FREE_ALTERNATIVES) {
    assert.ok(fs.existsSync(`app${href}page.tsx`) || fs.existsSync(`app${href}page.js`), href);
    assert.ok(shell.includes(`href="${href}"`), `shell links ${href}`);
  }
  assert.equal(hasZiweiBirthTimeNotice(ZIWEI_BIRTH_TIME_NOTICE), true);
  for (const old of [undefined, null, '', 'other']) assert.equal(hasZiweiBirthTimeNotice(old), false);
});

test('shell question AI and compatibility refuse an unknown time before any payment gate', () => {
  const shell = read('js/saju-engine.js');
  const compat = shell.slice(shell.indexOf('window._runZwCompatibility = function'), shell.length);
  assert.ok(compat.indexOf('_zwBirthTimeUnknownNow()') > 0 && compat.indexOf('_zwBirthTimeUnknownNow()') < compat.indexOf('_cdCoinGatePerUse'));
  // 질문 AI: 저장본 재열람(zwReuse)과 결제 증빙이 있는 복귀는 막지 않는다.
  assert.match(shell, /if \(zwBirthTimeBlocked && !zwReuse && !paidEvidence && !paidPayload\) \{/);
});

test('ziwei deep asks for the time only when it would ask for payment; a paid key still passes', () => {
  const prepare = functionText(read('worker/routes/ziwei-deep-report.js'), 'handlePrepare');
  const paid = prepare.indexOf('if (decision?.allowed)'), refuse = prepare.indexOf('if (normalized.birthInfo.birthTimeUnknown) return json(');
  assert.ok(paid > 0 && refuse > paid);
  assert.ok(prepare.slice(refuse).trimEnd().split('\n')[1].trim().startsWith('return paymentRequired('));
  // 토스 앱: 주문 번호가 있거나 이미 만든 의도가 있으면 막지 않는다.
  for (const file of ['worker/toss/native-ziwei.js', 'worker/toss/native-ziwei-deep.js']) {
    const text = read(file);
    assert.match(text, /!orderId/, file); assert.match(text, /\.lean\(\)\)throw new TossError\('BIRTH_TIME_REQUIRED',422\)/, file);
  }
});

test('neo asks for the time only when the ziwei method is chosen', () => {
  const context = vm.createContext({});
  vm.runInContext(functionText(read('worker/routes/neo-operation-room.js'), 'ziweiBirthTimeMissing'), context);
  const known = { birthTimeUnknown: false }, unknown = { birthTimeUnknown: true };
  assert.equal(context.ziweiBirthTimeMissing({ input: { selectedMethod: 'ziwei', birthInfo: unknown } }), true);
  assert.equal(context.ziweiBirthTimeMissing({ input: { selectedMethod: 'ziwei', birthInfo: known, partnerBirthInfo: unknown } }), true);
  assert.equal(context.ziweiBirthTimeMissing({ input: { selectedMethod: 'ziwei', birthInfo: known } }), false);
  assert.equal(context.ziweiBirthTimeMissing({ input: { selectedMethod: 'saju', birthInfo: unknown } }), false);
});

test('cross agreement leaves out a ziwei chart drawn without a birth time', async () => {
  const birth = { birthDate: '1990-05-15', birthTime: '10:30', gender: '여성', birthPlace: '서울', calendarType: 'solar' };
  const chart = await quiet(() => calculateZiweiAiChart(birth));
  const sajuProfile = saju({ pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } });
  assert.ok(cross([sajuProfile, ziwei(chart)]).systems.includes('ziwei'));
  const withoutTime = cross([sajuProfile, ziwei(chart, { timeUnknown: true })]);
  assert.deepEqual(withoutTime.systems, ['saju']);
  assert.ok(withoutTime.facts.every((fact) => fact.system !== 'ziwei'));
  assert.equal(cross([ziwei(chart, { timeUnknown: true })]), null);
});

test('karma drops the ziwei lens for new records only; older records keep the provisional chart', async () => {
  const unknown = { birthDate: '1990-05-15', birthTime: '', birthTimeUnknown: true, calendarType: 'solar', gender: 'female' };
  const fresh = await quiet(() => buildKarmaDestinyIntegratedResult({}, unknown, { omitUnknownZiwei: true }));
  assert.equal(fresh.lenses.ziwei.confidence, 'none'); assert.equal(fresh.lenses.ziwei.data, null);
  assert.ok(fresh.limitations.some((row) => row.system === 'ziwei' && row.message.startsWith(ZIWEI_BIRTH_TIME_STATEMENT)));
  const old = await quiet(() => buildKarmaDestinyIntegratedResult({}, unknown));
  assert.equal(old.lenses.ziwei.confidence, 'provisional'); assert.ok(old.lenses.ziwei.data);
  const known = await quiet(() => buildKarmaDestinyIntegratedResult({}, { ...unknown, birthTime: '10:30', birthTimeUnknown: false }, { omitUnknownZiwei: true }));
  assert.equal(known.lenses.ziwei.confidence, 'full');
});
