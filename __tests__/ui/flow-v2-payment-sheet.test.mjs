// FLOW_V2 한 장 결제 시트(STEP 5a) 순수 상태 모듈 테스트. node --test 로 실행한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECENT_PAY_METHOD_KEY, SHEET_FAILURE_KEY, executeSheetPlan, planSheetClose, planSheetOpen, planSheetPay,
  eventMoonstonesFor, quoteMoonstoneDiscount, quoteSelection, resolvePayMethods, resolveSheetModel, selectionForOption,
  SHEET_PACK_MODE, SHEET_PACK_PREFIX,
} from '../../app/consultations/[slug]/_flow-v2/payment-sheet-state.mjs';
import { readFileSync } from 'node:fs';

// 상태 모듈은 문구 키 + 치환값만 돌려준다(STEP 5b). 사용자에게 보일 한국어는 ko 사전으로 PaymentSheet 와 같게 만들어 단언한다.
const KO = JSON.parse(readFileSync(new URL('../../public/i18n/ko/catalog.json', import.meta.url), 'utf8')).catalog.sheet;
const fill = (template, vars) => template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
const ko = (ref) => {
  assert.ok(ref && KO[ref.key], `ko 사전에 catalog.sheet.${ref?.key} 가 없습니다`);
  const vars = {};
  for (const [name, value] of Object.entries(ref.vars || {})) {
    vars[name] = name === 'amount' ? fill(KO.won, { amount: Number(value).toLocaleString('ko-KR') }) : typeof value === 'number' ? value.toLocaleString('ko-KR') : String(value);
  }
  return fill(KO[ref.key], vars);
};

const base = { listPriceKRW: 9900, membershipCreditCost: 99, policy: { discountAllowed: true }, signedIn: true };
const gate = { featureKey: 'yeongnyangi-saju-mackerel', reason: '사주', requestId: 'yn-abc', cost: 99, amountKRW: 9900, membershipCreditCost: 99 };

test('이용권이 전액을 덮으면 혜택은 보유 이용권 사용, 최종 0원, 버튼은 바로 보기', () => {
  const model = resolveSheetModel({ ...base, eligibility: { passCanUse: true, monthlyBalance: 500 } });
  assert.equal(model.auto, 'pass-store');
  const quote = quoteSelection(model, model.auto);
  assert.equal(quote.paymentMode, 'MEMBERSHIP_PASS');
  assert.equal(quote.finalKRW, 0);
  assert.equal(ko(quote.benefit), '보유 이용권 사용 −9,900원');
  assert.equal(quote.showMethods, false);
  assert.equal(ko(quote.button), '바로 보기');
});

test('이용권이 없고 월정석이 있으면 월정석 할인 한 줄(잔액 1,000원 이상 유지)', () => {
  const model = resolveSheetModel({ ...base, eligibility: { passCanUse: false, monthlyBalance: 500 } });
  assert.equal(model.auto, 'monthly-discount');
  const quote = quoteSelection(model, model.auto);
  assert.equal(quote.paymentMode, 'DIRECT_KRW');
  assert.equal(quote.moonstoneQuantity, 89);
  assert.equal(quote.finalKRW, 1000);
  assert.equal(ko(quote.benefit), '월정석 할인 −8,900원');
  assert.equal(ko(quote.button), '1,000원 결제하기');
});

test('혜택이 없으면 정가 단건, 수단 행과 동의 줄을 보인다', () => {
  const model = resolveSheetModel({ ...base, eligibility: { monthlyBalance: 0 } });
  const quote = quoteSelection(model, model.auto);
  assert.equal(model.auto, 'direct');
  assert.equal(quote.benefit, null);
  assert.equal(quote.finalKRW, 9900);
  assert.ok(quote.showMethods && quote.showConsent);
  assert.equal(ko(quote.button), '9,900원 결제하기');
});

test('[변경] 목록: 세 옵션 + 이용권 확인, 정책 제외를 따른다', () => {
  const all = resolveSheetModel({ ...base, eligibility: {} });
  assert.deepEqual(all.options.map((o) => o.id), ['pass-store', 'direct', 'monthly', 'pass-check']);
  const directOnly = resolveSheetModel({ ...base, policy: { directOnly: true }, eligibility: { passCanUse: true, monthlyCanUse: true } });
  assert.deepEqual(directOnly.options.map((o) => o.id), ['direct']);
  const noMonthly = resolveSheetModel({ ...base, policy: { monthlyExcluded: true }, eligibility: { monthlyBalance: 999 } });
  assert.deepEqual(noMonthly.options.map((o) => o.id), ['pass-store', 'direct', 'pass-check']);
  assert.equal(noMonthly.discount, null);
  const passExcluded = resolveSheetModel({ ...base, policy: { passExcluded: true }, eligibility: { passCanUse: true } });
  assert.ok(!passExcluded.options.some((o) => o.id === 'pass-store' || o.id === 'pass-check'));
  assert.equal(passExcluded.auto, 'direct');
});

test('이용권 확인은 서버 판정(MEMBERSHIP_PASS)이고 최종 금액을 미리 말하지 않는다', () => {
  const model = resolveSheetModel({ ...base, eligibility: { passCanUse: false } });
  assert.equal(selectionForOption(model, 'pass-check'), 'pass-check');
  const quote = quoteSelection(model, 'pass-check');
  assert.equal(quote.paymentMode, 'MEMBERSHIP_PASS');
  assert.equal(quote.finalKRW, null);
  assert.equal(quote.showMethods, false);
  const plan = planSheetPay({ quote, gate });
  assert.deepEqual(plan.steps.map((s) => s.call), ['runPaidAccessGate']);
  assert.equal(plan.steps[0].args[0].paymentMode, 'MEMBERSHIP_PASS');
});

test('월정석 라디오: 전액 가능하면 MOONLIGHT_STONE, 아니면 부분 할인', () => {
  const full = resolveSheetModel({ ...base, eligibility: { monthlyCanUse: true, monthlyBalance: 120 } });
  assert.equal(selectionForOption(full, 'monthly'), 'monthly');
  const q = quoteSelection(full, 'monthly');
  assert.equal(q.paymentMode, 'MOONLIGHT_STONE');
  assert.equal(q.moonstoneQuantity, 0);
  assert.equal(ko(q.button), '바로 보기');
  const partial = resolveSheetModel({ ...base, eligibility: { monthlyCanUse: false, monthlyBalance: 10 } });
  assert.equal(selectionForOption(partial, 'monthly'), 'monthly-discount');
  const none = resolveSheetModel({ ...base, eligibility: { monthlyBalance: 0 } });
  assert.equal(selectionForOption(none, 'monthly'), '');
});

test('여는 것만으로는 실행 단계가 없다', () => {
  assert.deepEqual(planSheetOpen(), []);
});

test('단건 실행 순서: 수단 기록 → 동의 true → 게이트(DIRECT_KRW)', async () => {
  const model = resolveSheetModel({ ...base, eligibility: {} });
  const quote = quoteSelection(model, 'direct');
  const plan = planSheetPay({ quote, methodId: 'KAKAOPAY', gate });
  const calls = [];
  const run = await executeSheetPlan(plan.steps, {
    setSelectedDirectPayMethod: (id) => { calls.push(['method', id]); return id; },
    setRefundConsentAgreed: (v) => { calls.push(['consent', v]); return v; },
    runPaidAccessGate: async (args) => { calls.push(['gate', args.paymentMode, args.requestId]); return { ok: true }; },
  });
  assert.equal(run.ok, true);
  assert.deepEqual(calls, [['method', 'KAKAOPAY'], ['consent', true], ['gate', 'DIRECT_KRW', 'yn-abc']]);
});

test('수단이 거절되면 게이트를 부르지 않는다', async () => {
  const quote = quoteSelection(resolveSheetModel({ ...base, eligibility: {} }), 'direct');
  const plan = planSheetPay({ quote, methodId: 'MOBILE', gate });
  let gateCalls = 0;
  const run = await executeSheetPlan(plan.steps, {
    setSelectedDirectPayMethod: () => '', setRefundConsentAgreed: () => true, runPaidAccessGate: async () => { gateCalls += 1; },
  });
  assert.equal(run.ok, false);
  assert.equal(gateCalls, 0);
  assert.equal(planSheetPay({ quote, methodId: '', gate }).blocked, true);
});

test('닫기는 동의를 false 로 지운다', async () => {
  const calls = [];
  await executeSheetPlan(planSheetClose(), { setRefundConsentAgreed: (v) => calls.push(v) });
  assert.deepEqual(calls, [false]);
  assert.equal(SHEET_FAILURE_KEY, 'failure');
  assert.match(KO[SHEET_FAILURE_KEY], /결제가 완료되지 않았어요/);
});

test('앱: 수단 행 없음·수단 기록 없음, iOS 단건은 막힌다', () => {
  const app = resolveSheetModel({ ...base, native: true, eligibility: { monthlyBalance: 500 } });
  assert.equal(app.discount, null, '앱에서는 월정석 부분 할인을 걸지 않는다');
  const quote = quoteSelection(app, 'direct');
  assert.equal(quote.showMethods, false);
  assert.equal(ko(quote.button), 'Google Play로 결제하기');
  assert.deepEqual(planSheetPay({ quote, gate }).steps.map((s) => s.call), ['runPaidAccessGate']);
  const ios = resolveSheetModel({ ...base, native: true, ios: true, eligibility: {} });
  const iq = quoteSelection(ios, 'direct');
  assert.equal(iq.blocked, true);
  assert.equal(iq.button, null);
  assert.deepEqual(planSheetPay({ quote: iq, gate }), { blocked: true, steps: [] });
});

test('최근 수단: 표에 있고 활성일 때만, 최대 4개 안에 보이게', () => {
  const order = ['CARD', 'TRANSFER', 'KAKAOPAY', 'PAYPAL', 'MOBILE', 'GIFT_CULTURELAND'];
  const enabled = (id) => id !== 'MOBILE';
  assert.equal(RECENT_PAY_METHOD_KEY, 'cd:flowv2:recent-pay-method');
  assert.deepEqual(resolvePayMethods({ order, isEnabled: enabled, recent: null, fallback: 'CARD' }), { visible: ['CARD', 'TRANSFER', 'KAKAOPAY', 'PAYPAL'], selected: 'CARD' });
  assert.deepEqual(resolvePayMethods({ order, isEnabled: enabled, recent: 'gift_cultureland', fallback: 'CARD' }).visible, ['CARD', 'TRANSFER', 'KAKAOPAY', 'GIFT_CULTURELAND']);
  assert.equal(resolvePayMethods({ order, isEnabled: enabled, recent: 'MOBILE', fallback: 'CARD' }).selected, 'CARD');
  assert.equal(resolvePayMethods({ order, isEnabled: enabled, recent: 'BOGUS', fallback: 'CARD' }).selected, 'CARD');
});

test('월정석 할인 견적은 서버 식과 같다(정수·잔액 1,000원 이상)', () => {
  assert.deepEqual(quoteMoonstoneDiscount({ listPriceKRW: 9900, membershipCreditCost: 99, balance: 10 }), { quantity: 10, discountKRW: 1000, payableKRW: 8900 });
  assert.equal(quoteMoonstoneDiscount({ listPriceKRW: 9900, membershipCreditCost: 99, balance: 0 }), null);
});

// ── STEP 5b: 영냥이 이용권 팩 · 꿀꿀 로컬 스냅샷(월정석 잔량 모름) ──
const packs = [
  { id: 'ent-expired', label: '고등어 3회권', remainingUses: 0, available: false },
  { id: 'ent-1', label: '고등어 3회권', remainingUses: 2, available: true },
];

test('팩: 보유 팩이 [변경] 목록 맨 앞에 오고, 쓸 수 있는 첫 팩이 이용권보다 먼저 자동 선택된다', () => {
  const model = resolveSheetModel({ ...base, packs, eligibility: { passCanUse: true, monthlyBalance: 500 } });
  assert.deepEqual(model.options.slice(0, 2).map((o) => [o.id, o.enabled]), [[`${SHEET_PACK_PREFIX}ent-expired`, false], [`${SHEET_PACK_PREFIX}ent-1`, true]]);
  assert.equal(model.auto, 'pack:ent-1');
  assert.equal(selectionForOption(model, 'pack:ent-expired'), '');
  const quote = quoteSelection(model, model.auto);
  assert.equal(quote.paymentMode, SHEET_PACK_MODE);
  assert.equal(quote.finalKRW, 0);
  assert.equal(ko(quote.benefit), '고등어 3회권 1회 사용 · 사용 후 1회');
  assert.ok(!quote.showMethods && !quote.showConsent && !quote.blocked);
  assert.equal(ko(quote.button), '바로 보기');
});

test('팩이 없거나 모두 못 쓰면 기존 우선순위(이용권 → 월정석 할인 → 단건)', () => {
  assert.equal(resolveSheetModel({ ...base, packs: [packs[0]], eligibility: { passCanUse: true } }).auto, 'pass-store');
  assert.equal(resolveSheetModel({ ...base, packs: [], eligibility: { monthlyBalance: 500 } }).auto, 'monthly-discount');
  assert.equal(resolveSheetModel({ ...base, eligibility: {} }).auto, 'direct');
});

test('팩 실행: 주입된 redeemServicePack 한 번만, 게이트·수단·동의 0', async () => {
  const model = resolveSheetModel({ ...base, packs, eligibility: {} });
  const plan = planSheetPay({ quote: quoteSelection(model, 'pack:ent-1'), methodId: 'CARD', gate });
  const calls = [];
  const run = await executeSheetPlan(plan.steps, {
    redeemServicePack: async (args, id) => { calls.push(['redeemServicePack', args.requestId, id]); return 'done'; },
    setSelectedDirectPayMethod: (id) => { calls.push(['setSelectedDirectPayMethod', id]); return id; },
    setRefundConsentAgreed: (v) => { calls.push(['setRefundConsentAgreed', v]); },
    runPaidAccessGate: async () => { calls.push(['runPaidAccessGate']); return { ok: true }; },
  });
  assert.deepEqual(calls, [['redeemServicePack', 'yn-abc', 'ent-1']]);
  assert.equal(run.result, 'done');
});

test('팩 redeem 이 주입되지 않으면 실행하지 않는다(fail-closed)', async () => {
  const model = resolveSheetModel({ ...base, packs, eligibility: {} });
  const plan = planSheetPay({ quote: quoteSelection(model, 'pack:ent-1'), gate });
  const run = await executeSheetPlan(plan.steps, { runPaidAccessGate: async () => ({ ok: true }) });
  assert.equal(run.ok, false);
  assert.equal(run.aborted, 'missing:redeemServicePack');
});

test('꿀꿀 로컬 스냅샷: 월정석 잔량을 모르면 월정석은 고를 수 있고 서버(게이트)가 판정한다, 자동·할인 없음', () => {
  const model = resolveSheetModel({ ...base, eligibility: { passCanUse: false, monthlyKnown: false, monthlyBalance: 9999 } });
  assert.equal(model.auto, 'direct');
  assert.equal(model.discount, null);
  assert.ok(model.options.some((o) => o.id === 'monthly' && o.enabled));
  const quote = quoteSelection(model, selectionForOption(model, 'monthly'));
  assert.equal(quote.paymentMode, 'MOONLIGHT_STONE');
  assert.equal(quote.finalKRW, null);
  assert.equal(ko(quote.button), '월정석으로 보기');
  assert.equal(resolveSheetModel({ ...base, eligibility: { passCanUse: true, monthlyKnown: false } }).auto, 'pass-store');
});

test('게이트 인자에 페이지가 결제 모드를 넣어도 시트 선택이 이긴다', () => {
  const model = resolveSheetModel({ ...base, eligibility: {} });
  const plan = planSheetPay({ quote: quoteSelection(model, 'direct'), methodId: 'CARD', gate: { ...gate, paymentMode: 'MEMBERSHIP_PASS', requireRecordedPass: true, profileId: 'p1' } });
  const args = plan.steps.at(-1).args[0];
  assert.equal(args.paymentMode, 'DIRECT_KRW');
  assert.equal(args.requireRecordedPass, true);
  assert.equal(args.profileId, 'p1');
});

test('상태 모듈에는 사용자 문구 리터럴이 없고, 낼 수 있는 키는 12개 로케일 사전에 모두 있다', () => {
  const source = readFileSync(new URL('../../app/consultations/[slug]/_flow-v2/payment-sheet-state.mjs', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(source, /[가-힣]/, '상태 모듈 코드에 한국어 문구가 남아 있습니다(사전 catalog.sheet.* 로)');
  const keys = [...source.matchAll(/key: (?:'(\w+)'|quote\.paymentMode === 'MOONLIGHT_STONE' \? '(\w+)' : '(\w+)')/g)].flatMap((m) => m.slice(1).filter(Boolean));
  assert.ok(keys.length >= 11, `키 추출이 너무 적습니다: ${keys.join(',')}`);
  for (const locale of ['ko', 'en', 'ja', 'zh-cn', 'zh-tw', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms']) {
    const sheet = JSON.parse(readFileSync(new URL(`../../public/i18n/${locale}/catalog.json`, import.meta.url), 'utf8')).catalog.sheet;
    for (const key of [...keys, 'won', SHEET_FAILURE_KEY]) assert.ok(sheet[key], `${locale} 사전에 catalog.sheet.${key} 없음`);
  }
});

const eventPricing = { featureKey: gate.featureKey, amountKRW: 10000, membershipCreditCost: 1000, monthlyExcluded: false, monthlyCreditMultiplier: 1 };
const eventWallet = { eventStoneBalance: 250, eventStoneExpiresAt: '2027-01-01T00:00:00Z' };
const eventOffer = { featureKey: gate.featureKey, price: 10000, stoneCost: 1000, maxQuantity: 150, maxDiscountKRW: 1500 };
const eventInput = {
  pricing: eventPricing, wallet: eventWallet,
  exchange: { maxPercent: 20, minimumPrice: 10000, eventConsultations: [eventOffer] },
  now: Date.parse('2026-12-23T00:00:00Z'),
};
const eventBase = {
  ...base, listPriceKRW: eventOffer.price, membershipCreditCost: eventOffer.stoneCost,
  eventMoonstones: eventMoonstonesFor(eventInput), eligibility: { monthlyBalance: 300 },
};
test('출석 할인을 고를 때만 별도 잔액과 상품 한도가 적용되고 게이트가 실제 결제액을 받는다', () => {
  const model = resolveSheetModel(eventBase);
  assert.equal(model.auto, 'monthly-discount');
  const event = quoteSelection(model, selectionForOption(model, 'event-discount'));
  assert.equal(event.paymentMode, 'DIRECT_KRW');
  assert.equal(event.moonstoneQuantity, 150);
  assert.equal(event.finalKRW, 8500);
  assert.equal(ko(event.benefit),'출석 할인 −1,500원');
  assert.equal(ko(event.button),'8,500원 결제하기');
  assert.equal(planSheetPay({quote:event,methodId:'PAYPAL',gate}).blocked,true);
  const eventArgs = planSheetPay({ quote:event,methodId:'CARD',gate }).steps.at(-1).args[0];
  assert.equal(eventArgs.expectedPayableKRW,8500);
  assert.equal(eventArgs.moonstoneSource,'event');
  assert.equal(eventArgs.moonstoneQuantity,150);
  for (const selection of ['monthly-discount','direct','monthly','pass-check']) {
    const regular = quoteSelection(model,selection);
    const regularArgs = planSheetPay({ quote:regular,methodId:'CARD',gate:eventArgs }).steps.at(-1).args[0];
    assert.equal(regularArgs.moonstoneSource,undefined);
    assert.equal(regularArgs.expectedPayableKRW,undefined);
    assert.equal(regularArgs.moonstoneQuantity,selection==='monthly-discount'?300:0);
  }
});
test('출석 잔액보다 많이 차감하지 않고, 상품·가격·기한·할인 한도 확인에 실패하면 정가로 넘어가지 않는다', () => {
  const small=eventMoonstonesFor({...eventInput,wallet:{...eventWallet,eventStoneBalance:50}});
  assert.equal(small.discount.quantity,50);
  assert.equal(small.discount.payableKRW,9500);
  const unknown=[{}, {featureKey:'other'}, {price:12000}, {stoneCost:500},
    {maxQuantity:201,maxDiscountKRW:2010}, {maxQuantity:120,maxDiscountKRW:1500}];
  const blocked = [
    ...unknown.map(change=>({eventMoonstones:eventMoonstonesFor({...eventInput,
      exchange:{...eventInput.exchange,eventConsultations:Object.keys(change).length?[{...eventOffer,...change}]:[]}})})),
    {eventMoonstones:eventMoonstonesFor({...eventInput,now:Date.parse(eventWallet.eventStoneExpiresAt)})},
    {eventMoonstones:eventMoonstonesFor({...eventInput,wallet:{...eventWallet,eventStoneUnavailable:true}})},
    {native:true},{signedIn:false},{policy:{...eventBase.policy,monthlyExcluded:true}},
    {eligibility:{monthlyKnown:false}},
  ];
  for(const input of blocked) {
    const model=resolveSheetModel({...eventBase,...input});
    assert.equal(selectionForOption(model,'event-discount'),'');
    const stale=quoteSelection(model,'event-discount');
    assert.equal(stale.blocked,true);
    assert.deepEqual(planSheetPay({quote:stale,methodId:'CARD',gate}).steps,[]);
  }
});
