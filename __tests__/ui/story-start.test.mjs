import '../../scripts/lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const read = file => readFileSync(file, 'utf8');
const scripts = {
  'love-secret': 'app/love-secret-ai/LoveSecretAiClient.tsx',
  'new-year': 'app/new-year-ai-consultation/NewYearAiClient.tsx',
  'life-book': 'app/life-book-ai/LifeBookAiClient.tsx',
  tea: 'src/features/fortune-tea-house/components/FortuneTeaHouseLanding.tsx',
  neo: 'src/features/neo-war-room/NeoOperationRoomPage.tsx',
  codex: 'src/features/master-love-codex/components/CodexBirthGate.tsx',
  ziwei: 'app/ziwei-ai/ZiweiAiClient.tsx',
  astrology: 'app/astrology-ai/AstrologyAiClient.tsx',
  vedic: 'app/vedic-ai/VedicAiClient.tsx',
  'sukuyo-compat': 'app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx',
  'legacy-naming': 'app/naming-ai/NamingAiClient.tsx',
  karma: 'app/karma-destiny-ai/KarmaDestinyAiClient.tsx',
  fusion: 'app/fusion-fortune/FusionFortuneClient.tsx',
  'neo-education': 'app/neo-education/NeoEducationClient.tsx',
  'yeoni-beauty': 'app/yeoni-beauty/BeautyCheckout.tsx',
};

function compile(file, globals = {}) {
  const code = ts.transpileModule(read(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, URLSearchParams, ...globals });
  return exports;
}
const startFile = 'app/consultations/story-start.ts';
const { storyStartHref } = compile(startFile);
const codex = 'src/features/master-love-codex/MasterLoveCodexPage.tsx';
const tea = 'src/features/fortune-tea-house/FortuneTeaHousePage.tsx';

// Run the same entry hooks as the browser, including the no-storage case in an app webview.
function entry(source, marker, globals) {
  const ast = ts.createSourceFile(source, read(source), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let handler;
  const visit = node => {
    if (ts.isCallExpression(node) && ['useEffect', 'useState'].includes(node.expression.getText(ast)) &&
        node.arguments[0]?.getText(ast).includes(marker)) handler = node.arguments[0].getText(ast);
    if (ts.isFunctionDeclaration(node) && node.name?.text === marker) handler = node.getText(ast);
    ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.ok(handler, source + ' / ' + marker);
  const js = ts.transpileModule('(' + handler + ')', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  return vm.runInNewContext(js, {URL, URLSearchParams, ...globals});
}

test('찻집은 상담 선택 위치에서 멈추고, 상담 종류를 누르면 첫 방문도 질문·프로필 입력으로 간다', () => {
  const window = { location:{hash:'#tea-methods',search:''}, scrollTo(){ throw Error('unexpected scroll reset'); } };
  const {isStoryStart} = compile(startFile, {window});
  entry(tea, 'window.scrollTo', {window, isStoryStart, stage:'landing', setNotice(){}})();
  const events = [];
  const enter = entry(tea, 'enterTeaHouse', {
    getTeaHouseCupById:id=>({topic:id}), trackEvent(){}, setSelectedCup(){}, setSubmitError(){},
    setQuestionInput:input=>events.push(input.consultationMode), goToStage:stage=>events.push(stage),
  });
  for (const mode of ['saju','sajuCompatibility','sukuyo','tarot']) {
    enter(mode);
    assert.deepEqual(events.splice(0),[mode,'questionInput']);
  }
});

test('인연의 서는 웹툰 링크에서 출생 정보로 바로 진입하고 기존 주문 조회·기록 열기는 남긴다', () => {
  const window = {location:{hash:'#codex-birth',search:''}};
  const {isStoryStart} = compile(startFile, {window});
  const initialPhase = entry(codex, 'isStoryStart("codex")', {isStoryStart});
  assert.equal(initialPhase(), 'birth');
  window.location.search = '?prologue=replay';
  assert.equal(initialPhase(), 'landing');
  window.location.search = '?sessionId=existing';
  assert.equal(initialPhase(), 'landing');
  assert.match(read(codex), /pendingSessionId \|\| storedPurchases\.length \? library/);
  assert.match(read(codex), /floatingCta=\{!awaitingOrder && !continuing/);
});

test('네오의 첫 앱 방문에서 저장 공간이 차단되어도 프롤로그 대신 입력을 열고 명시한 다시보기는 보존한다', () => {
  const window = {location:{hash:'#neo-operation-command-deck',search:''}, scrollTo(){},
    localStorage:{getItem(){throw Error('no storage');}}};
  const {isStoryStart} = compile(startFile,{window});
  let revision,entered,completed;
  const run = entry(scripts.neo, 'setHasSeenPrologue(savedPrologueSeen)', {
    window, isStoryStart, bgmAudioRef:{current:null}, guideSeed:{current:''}, readGuideQuestion:()=>'',
    NEO_STRATEGY_PROLOGUE_SEEN_KEY:'seen', NEO_OPERATION_ROOM_ENTRY_REVISION:'active',
    NEO_WAR_ROOM_BGM_STORAGE_KEY:'bgm', paymentSurface:'web',
    setEntryRevision:v=>{revision=v;}, setHasEnteredWarRoom:v=>{entered=v;}, setHasCompletedPrologue:v=>{completed=v;},
    setHasSeenPrologue(){}, setDialogueSeed(){}, setPrologueStep(){}, setIsBgmPreferenceReady(){},
  });
  run();
  assert.deepEqual([revision,entered,completed],['active',true,true]);
  window.location.search='?neoPrologue=replay';
  run();
  assert.deepEqual([revision,entered,completed],['active',true,false]);
});

test('흑월의 입력 링크와 앱 간편 진입은 직접 입력으로 가고 기존 결과가 있으면 주문 복구를 먼저 한다', () => {
  const values = [], location = {href:'https://test.invalid/heukwol/'};
  const visit = entry('app/heukwol/HeukwolClient.tsx', 'mounted.current=true;owner.current', {
    mounted:{}, owner:{}, readDestinyProfileAccountId:()=>'', location, window:{addEventListener(){}},
    setReady(){}, takeLoginWallDraft:()=>null, consumeSeoLandingProfile:()=>null, FEATURE:'mock', setResultView(){},
    loadPrice(){}, setShowForm:()=>values.push('form'), follow:id=>values.push(id),
  });
  for (const [suffix, expected] of [['#heukwol-profile',['form']],['?consult=1',['form']],
      ['?consult=1#heukwol-story',[]],['?result=existing#heukwol-profile',['form','existing']]]) {
    location.href='https://test.invalid/heukwol/'+suffix;
    visit();
    assert.deepEqual(values.splice(0),expected);
  }
});

test('상담 시작 링크는 각 상품의 실제 입력 또는 선택 위치로 이동하고 상품 옵션을 유지한다', () => {
  for (const [slug, file] of Object.entries(scripts)) {
    const href = '/service/?mode=compat&ref=home';
    const target = storyStartHref(slug, href);
    assert.ok(target.startsWith(href + '#'), slug);
    const source = read(file), id = target.split('#')[1];
    assert.ok(source.includes('id="' + id + '"') || source.includes('FORM_ANCHOR_ID = "' + id + '"'), slug);
    assert.match(source, /focusStoryStart/);
  }
});

test('기존 주문·상담·리플레이·명시적 앵커·미등록 서비스는 그대로 둔다', () => {
  for (const suffix of ['?orderId=abc', '?paymentId=a', '?sid=xyz', '?cid=xyz', '?history=1', '?neoPrologue=1', '#result', '?mode=compat#review']) {
    assert.equal(storyStartHref('neo', '/neo/' + suffix), '/neo/' + suffix);
  }
  assert.equal(storyStartHref('__proto__', '/example/'), '/example/');
  assert.equal(storyStartHref('heukwol', '/heukwol/?consult=1'), '/heukwol/?consult=1');
});

test('늦게 표시된 입력칸에는 그룹 초점만 주고, 이동 도중 주문이 복귀하거나 사용자가 입력하면 초점을 뺏지 않는다', () => {
  const calls = [], queue = [], body = {}, document = { body, activeElement: body };
  const location = { hash: '#codex-birth', search: '' };
  const window = { location, requestAnimationFrame: fn => queue.push(fn) };
  const { focusStoryStart, isStoryStart } = compile(startFile, { document, location, window });
  const group = { id: 'codex-birth', isConnected: true,
    focus: options => calls.push(options.preventScroll), scrollIntoView: options => calls.push(options.block) };
  assert.equal(isStoryStart('codex'), true);
  focusStoryStart(group); queue.shift()();
  assert.equal(group.tabIndex, -1);
  assert.deepEqual(calls, [true, 'start']);
  focusStoryStart(group); document.activeElement = {}; queue.shift()();
  document.activeElement = body;
  focusStoryStart(group); location.search = '?cid=paid'; queue.shift()();
  assert.deepEqual(calls, [true, 'start']);
  assert.equal(isStoryStart('codex'), false);
});

test('생년월일 요약은 윤달과 시간 미상을 구분하고 숙요점의 불필요한 시간은 생략한다', () => {
  const { birthSummary } = compile('app/components/purchase-flow/PurchaseFacts.tsx', { require: () => ({}) });
  const record = { nickname: '소라', birthDate: '1990-06-18', calendarType: 'lunar', isLeapMonth: true, birthTimeUnknown: true, birthTime: '09:00' };
  assert.equal(birthSummary(record), '소라 · 1990-06-18 · 음력 윤달 · 시간 모름');
  assert.equal(birthSummary(record, false), '소라 · 1990-06-18 · 음력 윤달');
  assert.equal(birthSummary({ ...record, calendarType: 'solar', birthTimeUnknown: false }), '소라 · 1990-06-18 · 양력 · 09:00');
});

test('웹에서 기존 상담을 확인하는 동안 결제 버튼과 고정 CTA를 숨기고 기존 재시도 기능을 유지한다', () => {
  for (const key of ['new-year', 'ziwei', 'vedic', 'sukuyo-compat', 'fusion']) {
    const source = read(scripts[key]);
    assert.match(source, /<ExistingOrder[\s\S]+?onRefresh=/);
    if (key === 'new-year' || key === 'ziwei') assert.match(source, /!viewingOrder && [^\n]*ExpertStickyCta/);
    if (key === 'vedic') assert.match(source, /!savedId && \(\s*<ExpertStickyCta/);
    if (key === 'fusion') assert.match(source, /!viewingOrder && [^\n]*styles\.orderBar/);
  }
  assert.match(read(scripts['neo-education']), /!initialId && <section/);
  assert.match(read(scripts['yeoni-beauty']), /setStart\(!YEONI_BEAUTY_ORDER_ID\.test\(id\)\)/);
  const ziwei = read(scripts.ziwei);
  assert.doesNotMatch(ziwei, /checked=\{form.birthTimeUnknown\}/);
  assert.ok(ziwei.indexOf('<ZiweiBirthTimeStatement />') < ziwei.indexOf('<BirthTimeInput aria-label'));
});
