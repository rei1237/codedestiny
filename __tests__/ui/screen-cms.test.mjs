import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {allowedWrite,permissionsFor} from '../../worker/lib/operator-access.js';
import {cleanField,liveCms} from '../../worker/routes/live-cms.js';
import {handleAdminRoutes} from '../../worker/routes/admin.js';
import {liveFields} from '../../lib/cms/live-registry.mjs';

const actor={mode:'owner',userId:'a'.repeat(24),isAdmin:true};
const env={RESULT_REVIEW_ADMIN_IDS:actor.userId,RESULT_REVIEW_ENABLED:'1'};
const key='home.hero.title';
const root='http://127.0.0.1:4001';
function fixture(){
  const heads=new Map(),revisions=new Map();
  const lean=value=>({lean:async()=>structuredClone(value)});
  const id=({namespace,key,locale})=>[namespace,key,locale].join(':');
  const db={connectDb:async()=>{},CmsEntry:{
    findOne:q=>lean(heads.get(id(q))),
    findOneAndUpdate:(q,{$set})=>{
      if((heads.get(id(q))?.version||0)!==q.version)return lean(null);
      heads.set(id(q),structuredClone($set));return lean($set);
    }
  },CmsRevision:{
    create:async row=>{const id=randomUUID();revisions.set(id,row);return {_id:id};},
    findOne:q=>{const row=revisions.get(q._id);return lean(row&&id(row)===id(q)&&row.version===q.version?row:null);}
  }};
  const run=(action,obj,query='')=>liveCms(new Request(root+'/api/admin/cms/live'+action+'?'+query,obj?{method:'POST',body:JSON.stringify(obj.qa?obj:{requestId:randomUUID(),...obj})}:{}),env,action==='/public'?null:actor,action,db);
  return {db,run};
}
// Only a top-level admin document with an explicit workspace can mount the editor.
async function workspace(page,origin,entry){
  await page.route(origin+'/admin/',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><meta name="viewport" content="width=device-width"><style>dialog,iframe{width:100%;height:100%;padding:0;border:0;max-width:none;max-height:none;margin:0}</style><dialog open></dialog>'}));
  await page.goto(origin+'/admin/');
  await page.evaluate(({entry,userId})=>{
    const f=document.createElement('iframe');
    f.dataset.cdWorkspace=crypto.randomUUID();f.dataset.operatorId=userId;f.src=entry;
    f.sandbox='allow-scripts allow-same-origin allow-modals';document.querySelector('dialog').append(f);
  },{entry,userId:actor.userId});
  const frame=await (await page.locator('iframe').elementHandle()).contentFrame();
  await frame.locator('#cd-editor-host').waitFor({state:'attached'});
  return frame;
}
const qaPath='/admin/screen-qa/';
const qaQuery='locale=ko&scope=qa&page='+qaPath;
test('QA uses isolated drafts, revisions and anonymous responses, including dropped or duplicated parameters',async()=>{
  const {run}=fixture();
  const write=(action,data,query=qaQuery)=>run(action,{qa:{requestId:randomUUID(),...data}},query);
  const draft={revision:0,changes:{[key]:{text:'연습 제목'}}};
  for(const q of ['', 'page='+qaPath,'scope=qa&page=/','scope=other&page=/',
    qaQuery+'&scope=qa',qaQuery+'&locale=en',qaQuery+'&page=/','locale=en&scope=qa&page='+qaPath]) {
    assert.equal((await write('/draft',draft,q)).status,400,q);
  }
  assert.equal((await run('/draft',draft,qaQuery)).status,400);
  assert.equal((await run('/media',null,qaQuery)).status,400);
  assert.equal((await write('/draft',{revision:0,changes:{'yn.hero.intro':{text:'연습'}}})).status,400);
  assert.equal((await write('/draft',{revision:0,changes:{[key]:{text:'연습',link:'/features/'}}})).status,400);
  assert.equal((await write('/draft',draft)).status,200);
  const get=async(action='',q=qaQuery)=>(await run(action,null,q)).json();
  assert.deepEqual(Object.keys((await get()).registry).sort(),['home.hero.body',key]);
  assert.deepEqual((await get('/public')).entries,{});
  assert.deepEqual((await get('','')).draft,{});
  assert.equal((await run('/draft',{revision:0,changes:{[key]:{text:'원본'}}})).status,200);
  assert.equal((await run('/publish',{revision:1,keys:[key]})).status,200);
  assert.equal((await write('/publish',{revision:1,keys:[key]})).status,200);
  const qa=await get('/public');
  assert.equal(qa.scope,'qa');
  assert.equal(qa.entries[key].text,'연습 제목');
  assert.deepEqual(Object.keys(qa).sort(),['defaults','entries','release','scope']);
  assert.equal((await get('/public','page=/')).entries[key].text,'원본');
  assert.equal((await write('/restore',{revision:2,version:0})).status,200);
  assert.deepEqual((await get('/public')).entries,{});
  assert.equal((await write('/restore',{revision:3,version:1})).status,200);
  assert.equal((await get('/public')).entries[key].text,'연습 제목');
  const initial=await get('','');
  assert.equal(initial.published[key].text,'원본');
  assert.equal(initial.history.length,1);
  assert.equal(initial.revision,2);
});
test('QA exercises the actual Pages HTML, editor, anonymous confirmation and rollback', {
  skip:process.env.SCREEN_QA!=='1',timeout:100000
},async()=>{
  const {Miniflare,convertV4MiniflareOptions}=await import('miniflare');
  const {chromium}=await import('playwright');
  const {db,run}=fixture();
  const source=await readFile('dist/index.html','utf8');
  const writes=[];
  const origin='https://code-destiny.com';
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:await readFile('public/_worker.js','utf8'),
    compatibilityDate:'2025-06-01',bindings:{API_WORKER_ORIGIN:'https://api.example.test'},
    serviceBindings:{ASSETS:req=>new URL(req.url).pathname==='/' ?
      new Response(source,{headers:{'content-type':'text/html; charset=utf-8'}}):new Response(null,{status:404})},
    outboundService:async req=>{
      const {pathname,searchParams}=new URL(req.url);
      if(pathname==='/api/cms/live')return liveCms(req,env,null,'/public',db);
      if(pathname.startsWith('/api/admin/cms/live')){
        const action=pathname.slice('/api/admin/cms/live'.length);
        if(req.method==='POST')writes.push([action,searchParams.get('scope'),searchParams.get('page')]);
        return liveCms(req,env,actor,action,db);
      }
      return new Response(null,{status:404});
    }}));
  let browser;
  try {
    browser=await chromium.launch({headless:true});
    const visit=async owner=>{
      const ctx=await browser.newContext({viewport:{width:owner?1440:390,height:900},serviceWorkers:'block'});
      const page=await ctx.newPage();page.setDefaultTimeout(10000);
      await ctx.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url()),p=url.pathname;
        if(url.origin!==origin)return route.abort();
        if(p==='/api/admin/session')return route.fulfill({json:{ok:true,userId:actor.userId,permissions:owner?['content.edit']:[]}});
        if(p.startsWith('/api/admin/')&&!owner)return route.fulfill({status:401});
        if(p==='/' || p===qaPath || p.startsWith('/api/')){
          const headers=req.headers();
          if(p==='/'&&owner)headers.cookie='flower_admin_token=test-hint';
          const r=await mf.dispatchFetch(req.url(),{headers,method:req.method(),body:req.postData()??undefined});
          return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()});
        }
        if(p==='/cd-screen.js'||p==='/cd-screen-editor.mjs')return route.fulfill({path:resolve('public','.'+p),contentType:'text/javascript'});
        if(p.startsWith('/_next/')&&/\.(js|css)$/.test(p))return route.fulfill({path:resolve('dist','.'+p),contentType:p.endsWith('.css')?'text/css':'text/javascript'});
        return route.fulfill({status:404});
      });
      const r=await page.goto(origin+qaPath+(owner?'?edit=1':''),{waitUntil:'domcontentloaded'});
      assert.equal(r.status(),200);
      assert.match(r.headers()['x-robots-tag'],/noindex/);
      assert.match(r.headers()['cache-control'],/no-store/);
      assert.equal(await page.locator('script[src]').count(),1);
      await page.getByText('발행 연습 전용',{exact:false}).waitFor();
      assert.equal(await page.locator('#cd-editor-host').count(),0);
      return owner ? workspace(page,origin,qaPath+'?edit=1') : page;
    };
    const editor=await visit(true),guest=await visit(false);
    const host=editor.locator('#cd-editor-host');
    const title='[data-cd-copy="home.hero.title"]';
    const click=name=>host.getByRole('button',{name,exact:true}).click();
    const check=async version=>{
      await host.getByText('연습 화면 반영 완료 · '+version+'판',{exact:false}).waitFor();
      assert.equal(await guest.locator('#cd-edit-screen').count(),0);
      const r=await mf.dispatchFetch(origin+'/');
      assert.equal(r.status,200);
      const html=await r.text();
      assert(!html.includes('발행 연습 전용') && !html.includes('연습 제목'));
      assert(html.includes(liveFields[key].base));
      assert.equal((await (await run('')).json()).revision,0);
      await guest.reload({waitUntil:'domcontentloaded'});
    };
    await host.locator('nav').waitFor();
    await editor.locator(title).click();
    await host.getByLabel('바로 수정').fill('연습 제목');
    await click('적용');
    assert.equal(await guest.locator(title).textContent(),liveFields[key].base);
    await click('발행하기');
    await click('선택 항목 발행하기');
    await check(1);
    assert.equal(await guest.locator(title).textContent(),'연습 제목');
    await click('발행 기록');
    await click('현재 버전과 비교·복원');
    await click('선택 항목 복원');
    await check(2);
    assert.equal(await guest.locator(title).textContent(),liveFields[key].base);
    assert.deepEqual(writes,['/draft','/publish','/restore'].map(path=>[path,'qa',qaPath]));
    const historyFrame=await workspace(editor.page(),origin,'/?edit=history&utm_source=qa');
    const historyHost=historyFrame.locator('#cd-editor-host');
    await historyHost.getByRole('heading',{name:'발행 기록',exact:true}).waitFor();
    await historyFrame.waitForFunction(sel=>Object.keys(document.querySelector(sel)||{}).some(k=>k.startsWith('__reactFiber')),title);
    assert.equal(historyFrame.url(),origin+'/?utm_source=qa');
    await historyHost.locator('#cover').getByRole('button',{name:'닫기'}).click();
    await historyHost.getByLabel('미리보기 너비').selectOption('390');
    await historyHost.frameLocator('iframe').locator(title).waitFor();
    assert.equal(await historyHost.frameLocator('iframe').locator(title).innerText(),liveFields[key].base);
    assert.equal((await (await run('')).json()).revision,0);
  }finally{await browser?.close();await mf.dispose();}
});
test('operator grants are pinned and never inferred from a password flag or a shared session',async()=>{
  assert(permissionsFor(env,actor).includes('results.recover'));
  for(const a of [{...actor,userId:'b'.repeat(24)},{...actor,isAdmin:false},{...actor,mode:'flower'},null]) {
    assert(!permissionsFor(env,a).includes('results.read'));
    assert(!permissionsFor(env,a).includes('content.edit'));
  }
  assert(!permissionsFor({...env,RESULT_REVIEW_ENABLED:'0'},actor).includes('results.read'));
  for(const path of ['session','result-review','cms/live','session/audit','result-review/purchase']) {
    const res=await handleAdminRoutes(new Request(root+'/api/admin/'+path),env);
    assert.equal(res.status,401,path);assert.match(res.headers.get('Cache-Control'),/no-store/);
  }
  for(const origin of [root,'https://elsewhere.test',''])assert.equal(allowedWrite(new Request(root,{method:'POST',headers:{origin,'Content-Type':'application/json'}})),origin===root);
});
test('protect unsupported fields, monetary literals, unsafe markup and external URLs',()=>{
  for(const [k,v] of [['prompt.system',{text:'x'}],['__proto__',{text:'x'}],[key,{text:'<img>'}],[key,{text:'3,000원'}],[key,{text:'x',link:'//x'}],[key,{text:'x',link:'/api/charge'}],[key,{text:'x',link:'javascript:alert()'}]])
    assert.throws(()=>cleanField(k,v));
});
test('private drafts, page and locale isolation, subset release, duplicate submit, conflict and non-destructive restoration',async()=>{
  const {run,db}=fixture();
  const second='home.hero.body';
  const d=await run('/draft',{revision:0,changes:{[key]:{text:'여름'},[second]:{text:'저녁'}}});
  assert.equal(d.status,200);assert.deepEqual((await (await run('/public')).json()).entries,{});
  assert.equal((await run('/draft',{revision:0,changes:{[key]:null}})).status,409);
  const pub={revision:1,keys:[key],requestId:randomUUID()};
  const result=await (await run('/publish',pub)).json();
  assert.equal(result.draft[second].text,'저녁');assert.equal(result.release,1);
  assert.equal((await (await run('/publish',pub)).json()).release,1);
  assert.deepEqual((await (await run('/public',null,'locale=en')).json()).entries,{});
  assert.deepEqual((await (await run('/public',null,'page=/yeongnyangi/')).json()).entries,{});
  assert.equal((await (await run('/public')).json()).entries[key].text,'여름');
  const create=db.CmsRevision.create;
  db.CmsRevision.create=async()=>{throw Error('offline');};
  assert.equal((await run('/publish',{revision:2,keys:[second]})).status,503);
  assert.equal((await (await run('/public')).json()).release,1);
  db.CmsRevision.create=create;
  const reset=await (await run('/restore',{version:0,revision:2})).json();
  assert.equal(reset.release,2);assert.deepEqual(reset.published,{});
  const restored=await (await run('/restore',{version:1,revision:3})).json();
  assert.equal(restored.published[key].text,'여름');assert.equal(restored.history.length,3);
});
test('legacy language roots and static mirrors deliver the garden page without other page contents',async()=>{
  for(const [page,locale] of [['/static/index.html','ko'],['/ggulggul/index.html','ko'],['/en/','en'],['/ja/','ja'],['/zh/','zh-cn'],['/zh-tw/','zh-tw']]){
    const {run}=fixture(),key='garden.home.gk.heroLead';
    assert.equal((await run('/draft',{revision:0,changes:{[key]:{text:'Test'}}},'locale='+locale)).status,200);
    assert.equal((await run('/publish',{revision:1,keys:[key]},'locale='+locale)).status,200);
    const response=await (await run('/public',null,'locale='+locale+'&page='+page)).json();
    assert.equal(response.entries[key]?.text,'Test',page);
    assert.equal(response.defaults[key],liveFields[key].base);
  }
});
test('public browsing ignores editor links, stale tabs and operator hints', {skip:process.env.SCREEN_BROWSER!=='1'}, async()=>{
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true});
  try {
    for (const width of [390,1280]) {
      const page=await browser.newPage({viewport:{width,height:840}});
      const admin=[];
      await page.route('**/*',route=>{
        const p=new URL(route.request().url()).pathname;
        if(p==='/cd-screen.js')return route.fulfill({path:resolve('public/cd-screen.js'),contentType:'text/javascript'});
        if(p==='/')return route.fulfill({contentType:'text/html',body:
          '<!doctype html><script>sessionStorage.setItem("cd-screen-editing","edit");sessionStorage.setItem("flower_admin_token","old")</script>'+
          '<script id="cd-screen-data" type="application/json">{"release":0,"entries":{}}</script>'+
          '<script src="/cd-screen.js" data-operator="1"></script><button data-cd-copy="home.hero.title" onclick="this.textContent=123">결제하기</button>'});
        if(p.startsWith('/api/admin/') || p==='/cd-screen-editor.mjs')admin.push(p);
        return route.fulfill({json:{ok:true}});
      });
      for(const url of ['/','/?edit=1','/?edit=history','/?cd-preview=1']){
        await page.goto(root+url);
        await page.getByRole('button').click();
        assert.equal(await page.locator('button').innerText(),'123');
        assert.equal(await page.evaluate(()=>fetch('/api/payment/prepare',{method:'POST'}).then(r=>r.status)),200);
        assert.equal(await page.locator('#cd-edit-screen,#cd-editor-host').count(),0);
      }
      assert.deepEqual(admin,[]);
      await page.close();
    }
  }finally{await browser.close();}
});

test('real Ggulggul shell and public browser use separate draft and release paths',{skip:process.env.SCREEN_BROWSER!=='1',timeout:150000},async()=>{
  const {chromium}=await import('playwright');
  const {run}=fixture();
  const browser=await chromium.launch({headless:true});
  const path=resolve('.tmp/screen-qa');await mkdir(path,{recursive:true});
  const errors=[];
  try {
    const replacement='/api/insights/images/insights/body/2026/12/screen.webp';
    const visit=async(owner,width=1280)=>{
      const ctx=await browser.newContext({viewport:{width,height:860}});
      const page=await ctx.newPage();page.setDefaultTimeout(14000);
      page.on('pageerror',e=>errors.push(e.stack?.slice(0,240)||e.message));
      await ctx.addInitScript(()=>sessionStorage.setItem('privacyAgreed','true'));
      await ctx.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url()),p=url.pathname;
        if(url.origin!==root)return route.abort();
        if(p==='/api/admin/session')return route.fulfill({json:{ok:true,userId:actor.userId,permissions:owner?['content.edit']:[]}});
        if(p==='/api/admin/cms/live/image'){
          assert(owner && req.postDataBuffer().includes(Buffer.from('WEBP')));
          return route.fulfill({json:{src:replacement},status:201});
        }
        if(p===replacement)return route.fulfill({path:resolve('docs/admin-cms/images/operator-settings.webp'),contentType:'image/webp'});
        if(p.startsWith('/api/admin/cms/live')||p==='/api/cms/live'){
          if(!owner&&p.startsWith('/api/admin'))throw Error('visitor requested administrator data');
          const r=await run(p==='/api/cms/live'?'/public':p.slice('/api/admin/cms/live'.length),req.postDataJSON(),url.search.slice(1));
          return route.fulfill({status:r.status,json:await r.json()});
        }
        if(p==='/api/auth/me')return route.fulfill({json:{ok:false,user:null},status:401});
        if(p.startsWith('/api/'))return route.fulfill({json:{ok:true,profiles:[],unlocks:[],products:[],items:[]}});
        if(p==='/yeongnyangi/'){
          const html=await readFile('out/yeongnyangi/index.html','utf8');
          return route.fulfill({contentType:'text/html',body:html.replace('</head>','<script src="/cd-screen.js" data-operator="'+Number(owner)+'" data-locale="ko"></script></head>')});
        }
        if(p.startsWith('/_next/')){
          return route.fulfill({path:resolve('out','.'+p)}).catch(()=>route.abort());
        }
        if(p==='/ggulggul/'){
          const html=await readFile('index.html','utf8');assert(html.includes('garden.home.gk.heroLead'));
          const publicData=await (await run('/public',null,'page=/ggulggul/')).json();
          const value=publicData.entries['garden.home.gk.heroLead'];
          const rendered=value?html.replace(/(data-cd-copy="garden.home.gk.heroLead">)[^<]+/,'$1'+value.text):html;
          return route.fulfill({contentType:'text/html',body:rendered.replace('</head>','<script id="cd-screen-data" type="application/json">'+JSON.stringify(publicData)+'</script><script src="/cd-screen.js" data-operator="'+Number(owner)+'" data-locale="ko"></script></head>')});
        }
        try {
          const file=resolve('public','.'+p);
          if(!file.startsWith(resolve('public')))return route.abort();
          const body=await readFile(file).catch(()=>readFile(resolve('.'+p)));
          return route.fulfill({contentType:({'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'})[extname(p)]||'application/octet-stream',body});
        }catch{return route.fulfill({status:404});}
      });
      await page.goto(root+'/ggulggul/',{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('#cd-edit-screen,#cd-editor-host').count(),0);
      return owner ? workspace(page,root,'/ggulggul/') : page;
    };
    const admin=await visit(true),guest=await visit(false,390);
    const host=admin.locator('#cd-editor-host');
    const field='[data-cd-copy="garden.home.gk.heroLead"]';
    const click=name=>host.getByRole('button',{name,exact:true}).click();
    assert.equal(await guest.locator('#cd-edit-screen').count(),0);
    const original=await guest.locator(field).innerText();
    await host.locator('nav').waitFor();
    for(const path of ['/api/payment/prepare','/api/consult/generate','/api/reward']){
      assert.equal(await admin.evaluate(p=>fetch(p,{method:'POST'}).then(r=>r.status),path),403);
    }
    const title=admin.locator('[data-cd-copy="garden.home.yehwa.titleA"]');
    const oldTitle=await title.innerText();
    await title.click();
    const input=host.getByLabel('바로 수정');
    await input.dispatchEvent('compositionstart');
    await input.fill('오늘 풀어 볼 이야기');
    assert.equal(await title.innerText(),oldTitle);
    await input.dispatchEvent('compositionend');
    assert.equal(await title.innerText(),'오늘 풀어 볼 이야기');
    await click('변경 취소');
    assert.equal(await title.innerText(),oldTitle);
    const greeting=admin.locator('[data-cd-copy="garden.home.shelf.greet"]').first();
    await greeting.click();
    await input.fill('연이에게 말 걸기');
    assert.equal(await greeting.textContent(),'연이에게 말 걸기');
    await click('변경 취소');
    await admin.locator(field).click();
    await host.locator('textarea').fill('새로운 이야기\n함께 읽어요.');
    assert.equal(await admin.locator(field).textContent(),'새로운 이야기\n함께 읽어요.');
    await click('변경 취소');
    const widths=host.getByLabel('미리보기 너비');
    for (const width of [390,1440]) {
      await widths.selectOption(String(width));
      const view=host.frameLocator('iframe').locator(field);
      await view.waitFor();
      assert.equal(await view.evaluate(el=>el.ownerDocument.defaultView.innerWidth),width);
      assert.equal(await view.innerText(),original);
      await widths.selectOption('');
    }
    const cards=admin.locator('.yh-featured-grid [data-cd-card]');
    const firstCard=await cards.first().getAttribute('data-cd-card');
    const secondCard=await cards.nth(1).getAttribute('data-cd-card');
    await cards.first().locator('[data-cd-image]').first().click();
    await host.getByRole('button',{name:'이미지 보관함'}).waitFor();
    await host.locator('input[type=file]').setInputFiles(resolve('docs/admin-cms/images/operator-settings.webp'));
    await cards.first().locator('img[src="'+replacement+'"]').waitFor();
    await host.getByPlaceholder('이미지 대체 텍스트').fill('관리자 화면 예시');
    await click('변경 취소');
    assert.notEqual(await cards.first().locator('[data-cd-image]').first().getAttribute('src'),replacement);
    await cards.first().locator('[data-cd-image]').first().click();
    await click('카드 순서와 노출 설정');
    await host.getByRole('button',{name:'아래로',exact:true}).first().click();
    assert.equal(await cards.first().getAttribute('data-cd-card'),secondCard);
    await click('변경 취소');
    assert.equal(await cards.first().getAttribute('data-cd-card'),firstCard);
    await admin.evaluate(()=>window.scrollTo(0,0));
    await admin.locator(field).click();
    const text='오늘의 흐름을 연이와 함께 읽어 보세요.';
    await host.locator('textarea').fill(text);
    assert.equal(await admin.locator(field).textContent(),text);
    await click('실행 취소');assert.equal(await admin.locator(field).textContent(),original);
    await click('다시 실행');await click('임시 저장');
    await host.getByText(/임시 저장 완료/).waitFor();
    await guest.reload({waitUntil:'domcontentloaded'});assert.equal(await guest.locator(field).innerText(),original);
    await admin.goto(admin.url(),{waitUntil:'domcontentloaded'});await host.locator('nav').waitFor();
    assert.equal(await admin.locator(field).textContent(),text);
    await admin.locator(field).click();await admin.page().screenshot({path:path+'/edit.png'});
    await click('적용');await click('발행하기');await admin.page().screenshot({path:path+'/publish.png'});
    await click('선택 항목 발행하기');await host.getByText(/운영 반영 완료/).waitFor();
    await guest.reload({waitUntil:'domcontentloaded'});await guest.getByText(text,{exact:true}).waitFor();
    await admin.page().setViewportSize({width:390,height:844});await admin.locator(field).click();await admin.page().screenshot({path:path+'/mobile.png'});
    assert(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('적용');await click('도구');await click('발행 기록');await click('현재 버전과 비교·복원');await click('선택 항목 복원');
    await host.getByText(/운영 반영 완료/).waitFor();
    await guest.reload({waitUntil:'domcontentloaded'});assert.equal(await guest.locator(field).innerText(),original);
    if(process.env.SCREEN_EXPORT==='1'){
      await admin.goto(root+'/yeongnyangi/',{waitUntil:'domcontentloaded'});
      await host.locator('nav').waitFor();
      const intro=admin.locator('[data-cd-copy="yn.hero.intro"]').first();
      await intro.click();
      await host.locator('textarea').fill('궁금한 일을 하나 골라 주세요.');
      await click('적용');
      await click('탐색 모드로');
      const essential=admin.getByRole('button',{name:'필수만 사용'});
      if(await essential.isVisible())await essential.click();
      const firstGuide=admin.locator('[data-cd-copy="yn.home.new"]');
      await firstGuide.click();
      const replay=admin.locator('section:has(> dialog[aria-labelledby="yn-first-title"]) > div > button').first();
      await replay.click();
      await admin.locator('dialog[open]').waitFor();
      await click('편집 모드로');
      await admin.locator('[data-cd-copy="yn.welcome.title"]').click();
      await host.locator('textarea').fill('영냥이와 처음 만나는 날');
      await click('적용');
      assert.equal(await admin.locator('[data-cd-copy="yn.welcome.title"]').innerText(),'영냥이와 처음 만나는 날');
      await admin.page().screenshot({path:path+'/welcome.png'});
      await admin.goto(root+'/ggulggul/',{waitUntil:'domcontentloaded'});
      await host.locator('nav').waitFor();
      await admin.goto(root+'/yeongnyangi/',{waitUntil:'domcontentloaded'});
      await host.locator('nav').waitFor();
      assert.equal(await intro.textContent(),'궁금한 일을 하나 골라 주세요.');
      await click('탐색 모드로');
      await firstGuide.click();
      await replay.click();
      await admin.locator('dialog[open]').waitFor();
      assert.equal(await admin.locator('[data-cd-copy="yn.welcome.title"]').textContent(),'영냥이와 처음 만나는 날');
    }
    assert.deepEqual(errors.filter(s=>/cdScreen|cd-screen/.test(s)),[]);
  }catch(e){
    console.log('page errors',errors.slice(0,3));console.log(await browser.contexts()[0].pages()[0].evaluate(()=>[!!window.cdScreen,document.querySelector('script[src*=cd-screen]')?.outerHTML,window.location.pathname,document.readyState]));
    const p=browser.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:path+'/fail.png'}).catch(()=>{});
    console.log(e.message.slice(0,600));throw e;
  }finally{await browser.close();}
});

test('catalogue is restricted, paginated and page exceptions are revisioned with the shared copy',async()=>{
  const {run}=fixture();
  assert.equal((await liveCms(new Request(root+'/api/admin/cms/live/catalog'),env,null,'/catalog')).status,403);
  assert.equal((await run('/catalog',null,qaQuery)).status,405);
  const catalog=await (await run('/catalog',null,'group=results')).json();
  assert.equal(Object.keys(catalog.registry).length,50);
  assert(catalog.count>5000);
  const k='service.tarot.title', page='/features/tarot/', second='/features/';
  const shared={text:'함께 보는 타로'};
  const scoped={...shared,perPage:{[page]:{text:'나의 타로'}}};
  const publicPage=async page=>(await (await run('/public',null,'page='+page)).json());
  assert.throws(()=>cleanField(k,{...shared,perPage:{'/admin/':shared}}));
  assert.throws(()=>cleanField(k,{...shared,perPage:{[page]:{text:'100원'}}}));
  assert.equal((await run('/draft',{revision:0,changes:{[k]:scoped}})).status,200);
  assert.equal((await publicPage(page)).entries[k],undefined);
  await run('/publish',{revision:1,keys:[k]});
  assert.equal((await publicPage(page)).entries[k].text,'나의 타로');
  assert.equal((await publicPage(second)).entries[k].text,shared.text);
  assert.equal((await publicPage(second)).entries[k].perPage,undefined);
  await run('/draft',{revision:2,changes:{[k]:{text:'전체 수정'}}});
  await run('/publish',{revision:3,keys:[k]});
  assert.equal((await publicPage(page)).entries[k].text,'전체 수정');
  await run('/restore',{revision:4,version:1,keys:[k]});
  assert.equal((await publicPage(page)).entries[k].text,'나의 타로');
  const privateKey=Object.keys(catalog.registry).find(key=>key.startsWith('archive.'));
  assert(privateKey);
  await run('/draft',{revision:5,changes:{[privateKey]:{text:'고정 문구 검수'}}});
  await run('/publish',{revision:6,keys:[privateKey]});
  assert.equal((await (await run('/version',null,'version=4')).json()).published[privateKey].text,'고정 문구 검수');
  assert.equal((await publicPage('/records/view/')).entries[privateKey],undefined);
});

test('operator edits a composed passage, searches hidden results and previews a page exception',{skip:process.env.SCREEN_BROWSER!=='1',timeout:45000},async()=>{
  const {run}=fixture();
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({viewport:{width:390,height:844}});
    const page=await ctx.newPage();
    page.setDefaultTimeout(7000);
    const entry='/saju/animal-destiny/', phrase='자기 기준, 독립성, 경쟁심이 직접 드러난다.';
    const getCopy=async p=>(await (await run('/public',null,'page='+p)).json());
    await ctx.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url()),p=u.pathname;
      if(u.origin!==root)return route.abort();
      if(p==='/api/admin/session')return route.fulfill({json:{ok:true,userId:actor.userId,permissions:['content.edit']}});
      if(p.startsWith('/api/admin/cms/live')||p==='/api/cms/live'){
        const r=await run(p==='/api/cms/live'?'/public':p.slice('/api/admin/cms/live'.length),req.postDataJSON(),u.search.slice(1));
        return route.fulfill({status:r.status,json:await r.json()});
      }
      if(['/cd-screen.js','/cd-screen-editor.mjs'].includes(p))return route.fulfill({path:resolve('public','.'+p),contentType:'text/javascript'});
      const data=await getCopy(p);
      return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><script id="cd-screen-data" type="application/json">'+JSON.stringify(data)+'</script><script src="/cd-screen.js"></script><main style="padding:170px 20px"><p id="copy">비견 해석. '+phrase+' 다음 문장.</p><div data-user-content>'+phrase+'</div><input value="'+phrase+'"></main>'});
    });
    const frame=await workspace(page,root,entry);
    const host=frame.locator('#cd-editor-host');
    const click=name=>host.getByRole('button',{name,exact:true}).click();
    await frame.locator('#copy').click();
    assert.equal(await host.getByLabel('적용 범위').inputValue(),entry);
    await host.getByLabel('수정할 문구').fill('내 기준으로 결정하는 힘이 있어요.');
    assert.equal(await frame.locator('#copy').innerText(),'비견 해석. 내 기준으로 결정하는 힘이 있어요. 다음 문장.');
    assert.equal(await frame.locator('[data-user-content]').innerText(),phrase);
    assert.equal(await frame.locator('main input').inputValue(),phrase);
    await click('적용');await click('발행하기');
    await click('선택 항목 발행하기');
    await host.getByText(/운영 반영 완료/).waitFor();
    const guest=await ctx.newPage();
    await guest.goto(root+entry);
    assert.match(await guest.locator('#copy').innerText(),/내 기준으로/);
    await click('전체 문구');
    await host.getByLabel('문구 검색').fill('사주 라이트 궁합');
    await host.locator('#cover .box').filter({hasText:'사주 라이트 궁합'}).first().waitFor();
    assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await mkdir('.tmp/screen-qa',{recursive:true});
    await page.screenshot({path:'.tmp/screen-qa/all-copy.png'});
    await host.locator('#cover .box button').first().click();
    await host.getByText('보관함에서 다시 열 때 적용됩니다.').waitFor();
  } finally {await browser.close();}
});
