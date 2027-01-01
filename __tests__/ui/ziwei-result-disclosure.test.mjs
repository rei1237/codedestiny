import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { createHash } from 'node:crypto';
const { withOpenResultReferences } = loadTsModule('lib/pdf/with-open-result-references.ts');

test('PDF includes closed chart sections and restores open/closed reader choices on success and failure', async () => {
  for (const fail of [false, true]) {
    const dom = new JSDOM('<main><details data-ziwei-chart-details><p>saved chart</p></details><details data-ziwei-chart-details open><p>already open</p></details><details><p>optional tools</p></details></main>');
    try {
      const root = dom.window.document.querySelector('main'), details = [...root.querySelectorAll('details')];
      const run = withOpenResultReferences(root, async () => {
        assert.deepEqual(details.map(item => item.open), [true, true, false]);
        assert.equal(root.textContent, 'saved chartalready openoptional tools');
        if (fail) throw new Error('mock PDF failure');
        return 'downloaded';
      });
      if (fail) await assert.rejects(run, /mock PDF failure/);
      else assert.equal(await run, 'downloaded');
      assert.deepEqual(details.map(item => item.open), [false, true, false]);
    } finally { dom.window.close(); }
  }
});

test('nested shared references retain their original reader state through failed PDF capture', async () => {
  const dom = new JSDOM('<main><details data-result-reference><details data-result-reference open>nested saved evidence</details></details></main>');
  const root = dom.window.document.querySelector('main');
  try {
    await assert.rejects(withOpenResultReferences(root, async () => {
      assert.equal(root.querySelectorAll('details[open]').length, 2);
      throw new Error('capture failed');
    }), /capture failed/);
    assert.equal(root.querySelector('details').open, false);
    assert.equal(root.querySelector('details details').open, true);
  } finally { dom.window.close(); }
});

test('PDF capture also opens reading evidence and karma evidence, then restores them', async () => {
  const dom = new JSDOM('<main><details data-reading-evidence><p>chart</p></details><details class="kdo-evidence"><p>basis</p></details><details class="kdo-evidence" open><p>kept</p></details><details><p>tools</p></details></main>', { pretendToBeVisual: true });
  const root = dom.window.document.querySelector('main'), details = [...root.querySelectorAll('details')];
  try {
    assert.equal(await withOpenResultReferences(root, async () => details.map(item => item.open)).then(state => { assert.deepEqual(state, [true, true, true, false]); return 'ok'; }), 'ok');
    assert.deepEqual(details.map(item => item.open), [false, false, true, false]);
  } finally { dom.window.close(); }
});

test('other service presentation changes preserve named payment, storage and parsing functions', () => {
  const scopes = {
    'app/vedic-ai/VedicAiClient.tsx': ['VedicAiClient', 'StructuredReadingResult', 'handlePdfDownload'],
    'app/astrology-ai/result/AstrologyAiResultClient.tsx': ['AstrologyAiResultClient'],
    'app/new-year-ai-consultation/NewYearAiClient.tsx': ['NewYearAiConsultationPage', 'DomainConsultationCards'],
    'app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx': ['CompatResultModal', 'ChapterReadingArticle'],
  };
  for (const [file, allowed] of Object.entries(scopes)) {
    const functions = source => {
      const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), result = {};
      const visit = node => { if (ts.isFunctionDeclaration(node) && node.name) result[node.name.text] = node.getText(ast).replaceAll('\r\n','\n'); ts.forEachChild(node,visit); };
      visit(ast); return result;
    };
    // 숙요 렌더러 두 기준은 승인된 8b(0a632d3a0)의 장·서한비 표시와 planV2 전달을 포함한다.
    // 신년 SajuProfilePanel 기준은 새 상담 판의 명식 표기(wording)를 포함한다. 표기가 없는 앞 판 기록은 같은 네 칸을 그린다.
    // 베다 applyProfileSeedToForm·buildPayload 기준은 윤달 생일일 때만 윤달 표시를 옮기고 싣는 줄을 포함한다(그 밖의 요청은 같다).
    // 숙요 TraitCompareTable·CompareSection 기준은 새 결과에 없는 칸(옛 숙 분류·음양)을 그리지 않는 줄을 포함한다(옛 결과는 같은 여섯 칸). SukuyoCompatibilityAiClient 기준은 입력 화면의 본명숙 안내 한 문장을 포함한다.
    // 베다 resumeSavedConsultation은 확인할 기록과 조회 실패를 표시한다. 기존 pollVedicResult 호출과 오류 전달은 유지한다.
    // 숙요 loadRecentConsultation은 웹에도 조회 중·해제 상태를 표시한다. SukuyoCompatibilityAiClient는 웹툰에서 두 사람의 입력으로
    // 연결하고, 로그인 복귀·구매 요약과 기존 상담 확인을 구분한다. 웹은 링크의 cid를 먼저 열고 조회 중 새 결제 버튼을 숨긴다.
    // 신년 loadFormFromProfileCard 기준은 고른 프로필을 인생 경험 보정용으로 기억하는 한 줄을 포함한다(2027-01-01). 폼 채우기는 같다.
    // 결제 제출·권한 판정·저장·파싱 함수 및 그 밖의 기존 해시는 그대로 보존한다.
    const previous = JSON.parse(fs.readFileSync('__tests__/fixtures/result-presentation-preservation.json', 'utf8')).functions[file];
    const current = functions(fs.readFileSync(file,'utf8'));
    for (const [name, hash] of Object.entries(previous)) if (!allowed.includes(name)) assert.equal(createHash('sha256').update(current[name] || '').digest('hex'), hash, `${file}: ${name}`);
  }
});

test('web Vedic and Sukuyo reopen the requested record and continue only the existing pending session', async () => {
  const load = (file, name, context) => {
    const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let source;
    function visit(node) {
      if (ts.isFunctionDeclaration(node) && node.name?.text === name) source = node.getText(ast);
      ts.forEachChild(node, visit);
    }
    visit(ast);
    assert.ok(source, name);
    vm.runInNewContext(ts.transpile(source, {target: ts.ScriptTarget.ES2022}), context);
    return context[name];
  };
  const id = 'saved/id', calls = [], record = {id, status:'completed'};
  const vedic = load('app/vedic-ai/VedicAiClient.tsx', 'resumeSavedConsultation', {
    captureOwner: () => () => true, setPhase() {}, setViewedRecord() {}, setLookupFailed() {},
    pollVedicResult: async key => { calls.push(['poll', key]); return {consultation:record}; },
    setConsultation: value => calls.push(['read', value.id]),
  });
  assert.equal(await vedic(id), true);
  assert.deepEqual(calls.splice(0), [['poll', id], ['read', id]]);

  for (const status of [200, 202]) {
    const lookup = load('app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx', 'loadRecentConsultation', {
      paymentSurface:'web', captureDeliveryScope: () => () => true, submitLockRef:{current:false},
      setWebRecordId() {}, setCheckingRecord() {}, setError(message) { assert.equal(message, ''); },
      authFetch: async (url, options) => {
        calls.push([options?.method || 'GET', url]);
        return {status, json:async () => ({ok:true, consultation:status === 200 ? record : null, idempotencyKey:'original'})};
      },
      setConsultation: value => calls.push(['read', value.id]),
      rememberConsultationUrl: key => calls.push(['remember', key]),
      startConsultation: (key, input, resume, args) => calls.push(['resume', key, Object.keys(input), resume, args.resumeSessionId]),
    });
    await lookup(id);
    assert.deepEqual(calls.splice(0), [
      ['GET', '/api/sukuyo-compatibility-ai/result?id=saved%2Fid'],
      ...(status === 200 ? [['read', id], ['remember', id]] : [['resume', 'original', [], true, id]]),
    ]);
  }
});

test('web Vedic and Sukuyo results retain their entry query and fragment when adding the consultation id', () => {
  for (const file of ['app/vedic-ai/VedicAiClient.tsx','app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx']) {
    const tree=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    let declaration;
    function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='rememberConsultationUrl')declaration=node.getText(tree);ts.forEachChild(node,visit);}
    visit(tree);assert.ok(declaration);
    const href='https://web.invalid/consultation?locale=ko&theme=lunar#result';
    let address;
    const context=vm.createContext({paymentSurface:'web',URL,window:{location:{href},history:{replaceState:(_state,_title,url)=>address=url}}});
    vm.runInContext(ts.transpile(declaration,{target:ts.ScriptTarget.ES2022}),context);
    context.rememberConsultationUrl('result/id');
    assert.equal(address,'https://web.invalid/consultation?locale=ko&theme=lunar&cid=result%2Fid#result');
  }
});

test('legacy result wrapper mirrors remain byte-identical', () => {
  for (const file of ['js/core/paid-editorial-report.mjs','css/paid-editorial-report.css']) {
    assert.equal(fs.readFileSync(file,'utf8'),fs.readFileSync('public/'+file,'utf8'));
  }
});

test('stored conclusions lead the reading while the original guide stays available without content mutation', () => {
  const source = fs.readFileSync('app/ziwei-ai/ZiweiAiClient.tsx', 'utf8');
  const ast = ts.createSourceFile('client.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  // 순서·글리프는 lib/ziwei/ziwei-ai-chapters.ts로 옮겼다. 화면의 분할 함수는 그 모듈의 정렬을 그대로 쓴다.
  const { orderZiweiAiSections } = loadTsModule('lib/ziwei/ziwei-ai-chapters.ts');
  const names = ['splitAssistantSections'];
  const declarations = ast.statements.filter(node =>
    ts.isFunctionDeclaration(node) && names.includes(node.name?.text)
    || ts.isVariableStatement(node) && node.declarationList.declarations.some(declaration => names.includes(declaration.name.getText(ast))));
  assert.equal(declarations.length, 1);
  const code = ts.transpileModule(declarations.map(node => node.getText(ast)).join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const record = JSON.stringify({ sections: {
    reading_guide: { title: 'old guide', body: 'original guide' },
    structure_core: { title: 'original character', body: 'original character body' },
    core_answer: { title: 'original answer', body: 'original answer body' },
  } });
  const sections = vm.runInNewContext(code + '\nsplitAssistantSections(record)', {
    record, parseStructuredZiweiResult: JSON.parse, asRecord: value => value || {}, toText: String, orderZiweiAiSections,
  });
  assert.deepEqual(Array.from(sections.filter(section => !section.isGuide), section => section.body), ['original answer body', 'original character body']);
  assert.deepEqual(Array.from(sections.filter(section => section.isGuide), section => section.body), ['original guide']);
  assert.equal(JSON.parse(record).sections.reading_guide.body, 'original guide');
});
