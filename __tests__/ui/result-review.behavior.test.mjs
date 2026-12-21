import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import sift from 'sift';
import {resultReview} from '../../worker/routes/result-review.js';
import {reviewStore} from '../../worker/lib/result-review-store.js';
import {reviewChapters,maskedChapters} from '../../worker/lib/result-review-body.js';
import {reviewProducts} from '../../lib/records/review-products.mjs';

const actorId = 'a'.repeat(24);
const env = {RESULT_REVIEW_ENABLED:'1', RESULT_REVIEW_ADMIN_IDS:actorId};
const actor = {mode:'jwt',isAdmin:true,userId:actorId};
const p = reviewProducts.find(product=>product.id==='yn-saju');
const id = i => i.toString(16).padStart(64,'0');
const at = new Date('2026-11-30T20:00:00Z');
const text = '가상고객과 가상상대는 1990-01-05에 만났습니다. 010-0000-0000';
const row = {_id:id(1),userId:'synthetic-owner',state:'COMPLETED',accessMethod:'FAMILY',passEvidenceId:'test-pass',createdAt:at,
  snapshot:{locale:'ko',product:{domain:'saju',readingKind:'single'},manifest:[{title:'첫 장'}],
    analysis:{consultation:{relationship:{participants:{self:'가상고객',partner:'가상상대'}}}}},
  completionMailSentAt:at,lastViewedAt:at,chapterAttempts:{0:2},chapters:[{analysis:[text],internalBasis:'private prompt'}]};
const book = reviewChapters(p,row);
const decision = {approved:true, version:1, digest:createHash('sha256').update(JSON.stringify(book)).digest('hex'),
  masks:[[],['가상고객','가상상대','1990-01-05','010-0000-0000'].map(s=>[text.indexOf(s),text.indexOf(s)+s.length])]};
const list = '/api/admin/result-review';
function fixture() {
  const records = Array.from({length:21},(_,i)=>({...row,_id:id(i+1)}));
  records.push({...row,_id:id(22),state:'PAID'},{...row,_id:id(23),deletedAt:at},{...row,_id:id(24),persona:'neo'});
  records.push({...row,_id:id(25),accessMethod:'ACCOUNT_FREE_TRIAL'}, {...row,_id:id(26),accessMethod:'FAMILY',passEvidenceId:null},
    {...row,_id:id(27),accessMethod:'PER_USE',perUseSource:'admin'});
  const audits = [];
  // The in-memory Mongo matcher uses constructors for BSON type aliases.
  function match(query) {
    const aliases = JSON.parse(JSON.stringify(query), (k,v)=>k==='$type' && v==='date' ? Date : k==='$type' && v==='string' ? String :
      typeof v==='string' && /^2026-.*Z$/.test(v) ? new Date(v) : v);
    return sift(aliases);
  }
  const db = {collection(name) {
    const docs = name === 'yeongnyangi_requests' ? records : [];
    return {
      find(query){ const hits = docs.filter(match(query)).sort((a,b)=>b._id.localeCompare(a._id)); return {
        sort(){return this;},limit(n){return {toArray:async()=>hits.slice(0,n)};}
      };},
      findOne:async query=> docs.find(match(query)) || null
    };
  }};
  const store = {...reviewStore(db),audit:async (id,meta)=>audits.push({id,meta})};
  const run = (path,opts={}) => resultReview(new Request('https://synthetic.invalid'+path,{method:opts.method || 'GET'}),
    opts.env || env,opts.auth || (async()=>actor),async()=>opts.store || store);
  return {run,records,audits,store};
}
test('both GET boundaries deny missing, expired, shared and ungranted sessions before opening storage',async()=>{
  for(const path of [list,list+'/detail?product=yn-saju&id='+id(1)]) {
    for(const [who,expected] of [[null,401],[{...actor,isAdmin:false},403],[{...actor,userId:'b'.repeat(24)},403],[{...actor,mode:'flower'},403]]) {
      const response = await resultReview(new Request('https://test.invalid'+path),env,async()=>{
        if(!who) throw Object.assign(Error(),{status:401}); return who;
      },()=>assert.fail('opened private storage'));
      assert.equal(response.status,expected);
      assert.equal(response.headers.get('cache-control'),'private, no-store');
    }
    assert.equal((await fixture().run(path,{env:{}})).status,403);
    assert.equal((await fixture().run(path,{method:'POST'})).status,405);
  }
});
test('stable product/date pages, missing and deleted IDs, no list prose, no false delivery evidence',async()=>{
  const {run,audits,records} = fixture();
  const query = '?brand=yn&from=2026-12-01&to=2026-12-01';
  const first = await (await run(list+query)).json();
  assert.equal(first.items.length,20);
  assert.deepEqual(Object.keys(first.items[0]).sort(),['date','id','product']);
  const second = await (await run(list+query+'&cursor='+first.next)).json();
  assert.equal(second.items.length,1); assert.equal(second.next,null);
  assert.equal(new Set([...first.items,...second.items].map(r=>r.id)).size,21);
  assert.equal((await run(list+'?brand=ggul&cursor='+first.next)).status,400);
  assert.deepEqual((await (await run(list+'?product=yn-tarot')).json()).items,[]);
  const url = list+'/detail?product=yn-saju&id='+id(1);
  const detail = await (await run(url)).json();
  assert.equal(detail.chapters[0].paragraphs[0],'[가림]과 [가림]는 [가림]에 만났습니다. [가림]');
  assert.deepEqual(detail.evidence,{library:true,saved:true,mail:false,viewed:false});
  assert.equal(detail.promptVersion,null);
  assert.equal(detail.chapterRetries,1);
  assert.equal(detail.model,null);
  assert.ok(!JSON.stringify(audits).includes('가림') && !JSON.stringify(audits).includes(text));
  assert.equal((await run(url.replace('yn-saju','yn-tarot'))).status,404);
  records[0].deletedAt=at;
  assert.equal((await run(url)).status,404);
});
test('review metadata contains only stored, recognized models and complete numeric chapter counters',async()=>{
  const {run,store,records} = fixture();
  const url = list+'/detail?product=yn-saju&id='+id(1);
  for (const [counters, expected] of [[{0:1},0], [undefined,null], [{0:'2'},null], [{0:0},null]]) {
    records[0]={...row,chapterAttempts:counters};
    assert.equal((await (await run(url)).json()).chapterRetries,expected);
  }
  for (const [raw, expected] of [['models/gemini-2.5-flash','gemini-2.5-flash'],['@cf/zai-org/glm-4.7-flash','@cf/zai-org/glm-4.7-flash'],['private@example.com',null],[null,null]]) {
    const stored={llmMeta:{model:raw,sections:[]}};
    const response=await run(list+'/detail?product=new-year&id='+actorId,{store:{...store,detail:async()=>({row:stored,mailed:false})}});
    const detail=await response.json();
    assert.equal(detail.model,expected);
    assert.equal(detail.chapterRetries,null);
    assert.ok(!JSON.stringify(detail).includes('private@example.com'));
  }
});
test('ggul mail joins the same owner, service and record only; refund denies detail',async()=>{
  const owner = 'b'.repeat(24), product = reviewProducts.find(p=>p.id==='new-year');
  const row = {id:'synthetic-session',userId:owner,llmMeta:{sections:[{label:'첫 장',text:'본문'}]}};
  let jobs = [{service:'new-year-ai',recordId:row.id,userId:'foreign',status:'completed',mail:{sentAt:at}}];
  const db = {collection:name=>({findOne:async q=>name==='ggul_delivery_jobs' ? jobs.find(sift(q)) : row})};
  const store = reviewStore(db,async()=>false);
  assert.equal((await store.detail(product,actorId)).mailed,false);
  jobs = [{service:'new-year-ai',recordId:row.id,userId:owner,status:'completed',lastViewedAt:at,mail:{}}];
  assert.equal((await store.detail(product,actorId)).mailed,false);
  jobs[0].mail.sentAt=at;
  assert.equal((await store.detail(product,actorId)).mailed,true);
  assert.equal(await reviewStore(db,async()=>true).detail(product,actorId),null);
});
test('real admin router rejects expired and anonymous sessions for list and direct detail',async()=>{
  const {handleAdminRoutes} = await import('../../worker/routes/admin.js');
  const {signJwt} = await import('../../worker/lib/jwt.js');
  const config = {...env,JWT_ACCESS_SECRET:'synthetic-review-only-fixture-key-123456789',JWT_ISSUER:'review-test',JWT_AUDIENCE:'review-test',NODE_ENV:'test'};
  const expired = await signJwt({userId:actorId,role:'admin'},config.JWT_ACCESS_SECRET,{expiresIn:-60,issuer:'review-test',audience:'review-test'});
  for(const path of [list,list+'/detail?product=yn-saju&id='+id(1)]) {
    for(const headers of [{},{authorization:'Bearer '+expired}]) {
      const response = await handleAdminRoutes(new Request('https://test.invalid'+path,{headers}),config);
      assert.equal(response.status,401);
      assert.equal(response.headers.get('cache-control'),'private, no-store');
    }
  }
});
test('unknown or altered free text and unreadable masking decisions fail closed',async()=>{
  assert.equal(maskedChapters(book,null),null);
  assert.equal(maskedChapters(book,{...decision,masks:[[],[]]}),null);
  assert.equal(maskedChapters(book,{...decision,masks:[[],[[3,2]]]}),null);
  assert.equal(maskedChapters([{title:'changed',paragraphs:[text]}],decision),null);
  const {run,store} = fixture();
  assert.equal((await run(list+'/detail?product=yn-saju&id='+id(1),{store:{...store,audit:()=>{throw Error(text);}}})).status,503);
});
test('ordinary archived readings open on demand for all ten products without a per-record decision',async()=>{
  const {run,store} = fixture();
  const prose = '상대가 말을 마칠 때까지 기다리면 대화가 조금씩 편안해집니다.';
  for (const product of reviewProducts) {
    const yn = product.brand === 'yn';
    const chapter = {title:'현재의 흐름',body:prose,content:prose,analysis:[prose]};
    const saved = {birthInfo:{name:'김가온'},snapshot:{locale:'ko',manifest:[{title:chapter.title}]},chapters:[chapter],
      llmMeta:{reportJson:{chapters:[chapter]},sections:[{label:chapter.title,text:prose}]},
      result:{finalVerdict:{headline:chapter.title,rationale:prose}}};
    const response = await run(list+'/detail?product='+product.id+'&id='+(yn?id(1):actorId),
      {store:{...store,detail:async()=>({row:saved,mailed:false})}});
    const payload = await response.json();
    assert.deepEqual(payload.chapters,[{title:chapter.title,paragraphs:[prose]}],product.id);
  }
});
test('sensitive free prose, stale decisions and explicit holds cannot fall through to the automatic reader',async()=>{
  const {run,records,store} = fixture();
  const url = list+'/detail?product=yn-saju&id='+id(1);
  for (const line of ['친구 이서연 씨와 이야기해요.','이서연과 대화하는 흐름입니다.','연락처는 영일공으로 시작해요.','서울특별시 어느 동에 거주합니다.',
    '다니는 학교는 가상대학교입니다.','Call Example Person today.','友人 山田에게 물어보세요.']) {
    records[0]={...row,chapters:[{analysis:[line]}]};
    const response = await run(url);
    assert.equal((await response.json()).reason,'privacy');
  }
  for (const [question,readable] of [['올해 연애운이 궁금해요?',true],['도담과 같은 연구실에서 일하고 있어요.',false]]) {
    records[0]={...row,snapshot:{...row.snapshot,analysis:{...row.snapshot.analysis,question}}};
    assert.equal(Boolean((await (await run(url)).json()).chapters),readable);
  }
  records[0]=row;
  for (const override of [{approved:false},{...decision,digest:'stale'}]) {
    assert.equal((await (await run(url,{store:{...store,decision:async()=>override}})).json()).chapters,null);
  }
  const legacy = await run(url,{store:{...store,decision:async()=>decision}});
  assert.ok((await legacy.json()).chapters);
});
test('all ten adapters select final chapter fields, ordered independently of questions and drafts',()=>{
  for(const product of reviewProducts) {
    const r = product.brand==='yn' ? row : product.id==='fusion' ? {result:{title:'표제',openingMessage:'서문',finalVerdict:{headline:'결론',rationale:'실천'},sajuSection:{title:'사주',content:'본문'}}} :
      product.id==='life-book' ? {llmMeta:{reportJson:{chapters:[{title:'첫 장',content:'본문'}]}}} :
      product.id==='codex' ? {chapters:[{order:2,title:'둘째',body:'본문'},{order:1,title:'첫 장',body:'본문'}]} : {llmMeta:{sections:[{label:'첫 장',text:'본문'}]}};
    const parsed = reviewChapters(product,{...r,question:'비밀 질문',generationCheckpoint:{text:'미완성'}});
    assert.equal(parsed[0].title,product.id==='fusion'?'결론':'첫 장');
    assert.doesNotMatch(JSON.stringify(parsed),/비밀 질문|미완성|private prompt/);
  }
});
test('browser reads, filters and opens masked chapters without generating, billing or mailing', {skip:process.env.RESULT_REVIEW_BROWSER !== '1'},async()=>{
  const {chromium} = await import('playwright');
  const {build} = await import('esbuild');
  const bundle = await build({stdin:{contents:"import React from 'react';import {createRoot} from 'react-dom/client';import Page from './app/admin/result-review/page'; createRoot(document.getElementById('app')).render(React.createElement(Page));",resolveDir:process.cwd()},
    bundle:true,write:false,outdir:'out',external:['/assets/*','/fonts/*','/images/*'],jsx:'automatic',define:{'process.env.NODE_ENV':'"development"','process.env.NEXT_PUBLIC_EFFECTIVE_API_BASE_URL':'""'}});
  const {default:postcss} = await import('postcss');
  const {default:tailwind} = await import('tailwindcss');
  const {css} = await postcss([tailwind({content:['app/admin/result-review/page.tsx']})])
    .process('@tailwind base; @tailwind utilities;',{from:undefined});
  const {run,audits,records} = fixture();
  records[19]={...records[19],chapters:[{analysis:['일간(日干)을 살펴보세요. 친구 John Doe와 대화하세요.']} ]};
  const browser = await chromium.launch();
  const unexpected = [], outbound = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (...args) => {outbound.push(String(args[0]));throw Error('unexpected outbound call');};
  try {
    for(const width of [390,1280]) {
      const page = await browser.newPage({viewport:{width,height:850}});
      await page.route('**/*',async route=>{
        const req = route.request(),url = new URL(req.url());
        if(url.origin!=='http://localhost' || req.method()!=='GET') {unexpected.push(url.pathname);return route.abort();}
        if(url.pathname==='/admin/result-review/') return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="app"></div><script src="/bundle.js"></script>'});
        if(url.pathname==='/bundle.js') return route.fulfill({contentType:'application/javascript; charset=utf-8',body:bundle.outputFiles[0].text});
        if(!url.pathname.startsWith(list)) {unexpected.push(url.pathname);return route.abort();}
        const response = await run(url.pathname+url.search);
        return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
      });
      await page.goto('http://localhost/admin/result-review/?view=saved');
      await page.addStyleTag({content:css});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.getByRole('button',{name:'다음 페이지'}).click();
      await page.getByRole('button',{name:'이전 페이지'}).click();
      await page.getByLabel('브랜드',{exact:true}).selectOption('yn');
      await page.getByLabel('상품',{exact:true}).selectOption('yn-tarot');
      await page.getByText('이 조건에 해당하는 고객 제공 기록이 없습니다.').waitFor();
      await page.getByLabel('상품',{exact:true}).selectOption('yn-saju');
      await page.getByRole('button',{name:/영냥이 · 사주/}).first().click();
      await page.getByText('언어 ko · 프롬프트 버전 기록 없음').waitFor();
      await page.getByText('기록된 챕터 재시도 1회').waitFor();
      await page.waitForEvent('framenavigated',{predicate:f=>f.url()==='about:srcdoc',timeout:1500}).catch(()=>{});
      const frame = page.frames().find(f=>f.url()==='about:srcdoc');
      assert.ok(frame);
      assert.equal(await frame.locator('h2').textContent(),'첫 장');
      assert.ok((await frame.locator('p').textContent()).includes('[가림]'));
      assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
      await page.getByRole('button',{name:'목록으로'}).click();
      await page.getByRole('button',{name:/영냥이 · 사주/}).nth(1).click();
      const inspect=page.getByRole('button',{name:'문장별로 다시 검토하기'});
      await inspect.waitFor({timeout:4000});
      assert.equal(page.frames().filter(f=>f.url()==='about:srcdoc').length,0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await inspect.click();
      await page.getByText(/완전히 가린 문장/).waitFor({timeout:4000});
      await page.getByText('이전 표시와 비교').click();
      await page.getByText(/이전 표시 [0-9.]+% · 현재 표시/).waitFor({timeout:4000});
      if(!page.frames().some(f=>f.url()==='about:srcdoc')) await page.waitForEvent('framenavigated',{predicate:f=>f.url()==='about:srcdoc',timeout:4000});
      const shown=await page.frames().find(f=>f.url()==='about:srcdoc').locator('p').first().textContent();
      await page.getByText('검수 본문 표시 · 1개 장',{exact:true}).waitFor({timeout:4000});
      assert.match(shown,/日干.*문장 가림/);
      assert.doesNotMatch(shown,/John|친구/);
      assert.ok(audits.some(a=>a.meta.maskReview==='partial'));
      await page.close();
    }
    assert.ok(audits.some(a=>a.meta.id));
    assert.deepEqual(unexpected,[]);
    assert.deepEqual(outbound,[]);
  } finally {globalThis.fetch=originalFetch;await browser.close();}
});
