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
  const db={connectDb:async()=>{},CmsEntry:{
    findOne:({locale})=>lean(heads.get(locale)),
    findOneAndUpdate:({locale,version},{$set})=>{
      if((heads.get(locale)?.version||0)!==version)return lean(null);
      heads.set(locale,structuredClone($set));return lean($set);
    }
  },CmsRevision:{
    create:async row=>{const id=randomUUID();revisions.set(id,row);return {_id:id};},
    findOne:({_id})=>lean(revisions.get(_id))
  }};
  const run=(action,obj,query='')=>liveCms(new Request(root+'/api/admin/cms/live'+action+'?'+query,obj?{method:'POST',body:JSON.stringify({requestId:randomUUID(),...obj})}:{}),env,action==='/public'?null:actor,action,db);
  return {db,run};
}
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
        if(p==='/api/admin/session')return route.fulfill({json:{permissions:owner?['content.edit']:[]}});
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
      return page;
    };
    const admin=await visit(true),guest=await visit(false,390);
    const host=admin.locator('#cd-editor-host');
    const field='[data-cd-copy="garden.home.gk.heroLead"]';
    const click=name=>host.getByRole('button',{name,exact:true}).click();
    assert.equal(await guest.locator('#cd-edit-screen').count(),0);
    const original=await guest.locator(field).innerText();
    await admin.locator('#cd-edit-screen').click();await host.locator('nav').waitFor();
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
    await admin.reload({waitUntil:'domcontentloaded'});await host.locator('nav').waitFor();
    assert.equal(await admin.locator(field).textContent(),text);
    await admin.locator(field).click();await admin.screenshot({path:path+'/edit.png'});
    await click('적용');await click('발행하기');await admin.screenshot({path:path+'/publish.png'});
    await click('선택 항목 발행하기');await host.getByText(/운영 반영 완료/).waitFor();
    await guest.reload({waitUntil:'domcontentloaded'});await guest.getByText(text,{exact:true}).waitFor();
    await admin.setViewportSize({width:390,height:844});await admin.locator(field).click();await admin.screenshot({path:path+'/mobile.png'});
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
      await admin.screenshot({path:path+'/welcome.png'});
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
