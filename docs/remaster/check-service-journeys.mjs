// Exercise the checked-in service inventory against a local static export.
// The server only serves out/. Every API request stays on the fixture.
import '../../scripts/lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root=process.cwd();
const selectedDist=process.argv.find(arg=>arg.startsWith('--dist='))?.slice('--dist='.length);
const out=path.resolve(root,selectedDist || (process.argv.includes('--turtle')?'public':'out'));
const sectionIds={
  'energy-travel':'energyCoordCard','health-rhythm':'healthReportCard','life-skill-tree':'skillTreeCard',
  'personal-charm':'specialCharmCard','quantum-saju':'quantumCard','relationship-boundaries':'villainCard',
  'saju-image-prompts':'aiPromptCard',
};
if (!existsSync(path.join(out, 'ggulggul/index.html'))) throw Error('Build the static export or synchronize the public shell first');
const inventory = readFileSync(path.join(root, 'docs/remaster/SERVICE_INVENTORY.md'), 'utf8');
const section = inventory.split('| 서비스 ID |')[1].split(/\r?\n\s*\r?\n/)[0];
const services = section.split(/\r?\n/).filter(line => /^\| [a-z][\w-]+ \|/.test(line)).map(line => {
  const [id, name, entries] = line.split('|').slice(1, 4).map(value => value.trim());
  return { id, name, entries: entries.split(' · ') };
});
const homeCards = JSON.parse(readFileSync(path.join(root,'lib/marketing/yehwa-home.generated.json'),'utf8'));
if (!services.length || services.length !== new Set(services.map(service => service.id)).size) throw Error('Invalid service table');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript',
  '.css':'text/css', '.json':'application/json', '.txt':'text/plain', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.avif':'image/avif',
  '.woff2':'font/woff2', '.woff':'font/woff', '.mp3':'audio/mpeg', '.webm':'video/webm', '.mp4':'video/mp4' };
function fileFor(urlPath) {
  if (process.argv.includes('--updated-neville') && urlPath === '/neville-meditation.html') {
    return path.join(root,'public','neville-meditation.html');
  }
  if (process.argv.includes('--updated-brain') && urlPath === '/js/core/saju/destiny-anatomy/boot.js') {
    return path.join(root,'public','js/core/saju/destiny-anatomy/boot.js');
  }
  const target = path.resolve(out, '.' + decodeURIComponent(urlPath));
  if (target !== out && !target.startsWith(out + path.sep)) return null;
  return [target, path.join(target, 'index.html'), target + '.html'].find(file => existsSync(file) && statSync(file).isFile());
}
const server = createServer((req, res) => {
  // This same policy protects a manual browser opening the fixture outside the test runner.
  res.setHeader('Content-Security-Policy', "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'self' about: blob:; base-uri 'self'");
  const url = new URL(req.url, 'http://localhost');
  if (/^\/(api|v1)\//.test(url.pathname)) {
    res.writeHead(url.pathname === '/api/auth/me' ? 200 : 401, { 'Content-Type':'application/json' });
    res.end(JSON.stringify({ ok:false, authenticated:false, mock:true })); return;
  }
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  const file = fileFor(url.pathname);
  if (!file) return res.writeHead(404).end();
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
if (process.argv.includes('--serve')) {
  console.log(origin);
} else {
  try { await run(); } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}

async function run() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ serviceWorkers:'block', reducedMotion:'reduce', viewport:{width:1080,height:900} });
    await context.addCookies([{name:'cd_cookie_consent',value:'essential',url:origin}]);
    await context.addInitScript(() => {
      localStorage.setItem('cd:first-visit:v1:ggulggul:guest', JSON.stringify({status:'dismissed',step:0}));
      sessionStorage.setItem('cdBootGateShownV1','1');
    });
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (/^\/(api|v1)\//.test(url.pathname)) {
        return route.fulfill({status:url.pathname === '/api/auth/me' ? 200 : 401,json:{ok:false,authenticated:false,mock:true}});
      }
      if (!['GET','HEAD'].includes(request.method())) return route.fulfill({status:405,body:''});
      const file = fileFor(url.pathname);
      if (!file) return route.fulfill({status:404,body:''});
      return route.fulfill({status:200,contentType:types[path.extname(file)] || 'application/octet-stream',path:file});
    });
    await context.routeWebSocket('**/*', route => route.close());
    if (process.argv.includes('--remaining')) {
      await checkRemaining(context);
      return;
    }
    if (process.argv.includes('--turtle')) {
      const page = await context.newPage();
      try {
        await page.goto(origin + '/ggulggul/?action=cdOpenAllFortunes',{waitUntil:'domcontentloaded'});
        const search = page.locator('#cdAllFortunesSearch');
        await search.fill('주역');
        const card = page.locator('#cdAllFortunesResults a').filter({hasText:'주역 거북점'}).first();
        await card.waitFor();
        const href = await card.getAttribute('href'), paid = [];
        page.on('request',r => { if (r.method() === 'POST' && /^\/api\/(payments|billing|checkout)(\/|$)/.test(new URL(r.url()).pathname)) paid.push(r.url()); });
        await card.click();
        const shell = page.locator('#tcShellBtn');
        await shell.waitFor({timeout:12000});
        await page.locator('#ichingQuestion').fill('새로운 일을 준비하며 무엇을 점검하면 좋을까요?');
        await shell.scrollIntoViewIfNeeded();
        const bounds = await shell.boundingBox();
        await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
        await page.mouse.down();
        try {
          await page.waitForFunction(()=>{
            const result = document.querySelector('#tcResult');
            return (result?.innerText || '').trim().length>100 || location.pathname.startsWith('/login')
              || [...document.querySelectorAll('#loginRequiredModal,.login-required-modal')].some(e=>e.checkVisibility());
          },null,{timeout:14000}).catch(()=>{});
        } finally { await page.mouse.up(); }
        const resultChars = (await page.locator('#tcResult').innerText()).trim().length;
        assert.ok(resultChars>100,'a generated result must be visible');
        assert.deepEqual(paid,[]);
        console.log({href,resultChars,paymentPosts:paid.length});
      } finally { await page.close(); }
      return;
    }
    if (process.argv.includes('--free-results')) {
      await checkFreeResults(context);
      return;
    }
    if (process.argv.includes('--inspect')) {
      const page = await context.newPage();
      for (const route of process.argv.slice(process.argv.indexOf('--inspect') + 1)) {
        await page.goto(origin + route, {waitUntil:'domcontentloaded'});
        console.log(route, await page.evaluate(() => ({
          headings:[...document.querySelectorAll('h1,h2')].filter(x => x.checkVisibility()).map(x => x.innerText.trim()).slice(0,14),
          affordances:[...document.querySelectorAll('main button,main input,main select,body:not(:has(main)) button')].filter(x => x.checkVisibility()).slice(0,35).map(x => [x.tagName,x.id,x.innerText?.trim().slice(0,42),x.type]),
        })));
      }
      return;
    }
    const records = [];
    const directRoutes = new Map();
    for (const item of services) {
      const candidates = item.entries.filter(entry => /^\/[^\s]*$/.test(entry));
      const route = candidates.find(entry => !/[?&]action=/.test(entry) && fileFor(new URL(entry,origin).pathname));
      const featureKey = homeCards.find(card => card.id === item.id)?.featureKey || '';
      const action = item.entries.map(entry => entry.match(/[?&]action=([\w]+)/)?.[1] || (/^open\w+$/.test(entry) ? entry : null)).find(Boolean)
        || (/^open\w+$/.test(featureKey) ? featureKey : null);
      if (route) directRoutes.set(route, null);
      records.push({id:item.id,name:item.name,route,action});
    }
    const queue = [...directRoutes.keys()];
    async function reader() {
      for (let route; (route = queue.shift());) {
          const page = await context.newPage();
          try {
            const response = await page.goto(origin + route, {waitUntil:'domcontentloaded',timeout:30000});
            await page.waitForFunction(() => document.body.innerText.trim().length > 20, null, {timeout:6500});
            const outcome = await page.evaluate(() => {
              const visible = element => element.checkVisibility({opacityProperty:true,visibilityProperty:true}) && element.getBoundingClientRect().width > 0;
              const main = [...document.querySelectorAll('main')].find(element=>visible(element) && element.innerText.trim().length>20) || document.body;
              const heading = [...main.querySelectorAll('h1,h2,[role=heading]')].find(element => visible(element) && element.innerText.trim())?.innerText.trim()
                || main.innerText.trim().split('\n').find(Boolean);
              const controls = [...main.querySelectorAll('a[href],button,input,select,textarea')].filter(visible).length;
              const anchor = location.hash ? Boolean(document.getElementById(decodeURIComponent(location.hash.slice(1)))) : null;
              return {heading:heading?.replace(/\s+/g,' ').slice(0,110), controls, anchor};
            });
            const finalPath = new URL(page.url()).pathname;
            directRoutes.set(route,{status:response?.status(), finalPath, ...outcome});
          } catch(error) { directRoutes.set(route,{error:String(error.message).split('\n')[0]}); }
          finally { await page.close(); }
      }
    }
    await Promise.all(Array.from({length:4}, reader));
    for (const record of records) if (record.route) record.page = directRoutes.get(record.route);
    const overlays = {
      openAnimalTotemModal:'animalTotemOverlay', openAstroModal:'astroModalOverlay', openPsychoDreamModal:'psychoDreamModalOverlay',
      openKemetModal:'kemetOracleOverlay', openJuyukModal:'juyukModalOverlay', openMbtiModal:'astralModal', openSukuyoModal:'sukuyoModalOverlay',
      openTarotModal:'tarotModalOverlay', openTarotLoveModal:'tarotLoveOverlay', openTarotReunionModal:'tarotReunionOverlay',
      openTarotYearFortuneModal:'tarotYearFortuneOverlay', openDestinyFlowerStudio:'destinyFlowerStudioOverlay',
    };
    const actions = records.filter(record => record.action && !record.route && !['saju-brain','saju-compat-basic-free'].includes(record.id));
    async function inspectAction() {
      for (let record; (record = actions.shift());) {
        const page = await context.newPage();
        try {
          await page.goto(origin + '/ggulggul/?action=' + encodeURIComponent(record.action), {waitUntil:'domcontentloaded',timeout:45000});
          const candidate = await page.waitForFunction(expected => {
            const visible = element => element && element.checkVisibility() && element.getBoundingClientRect().width > 0;
            if (!location.pathname.startsWith('/ggulggul')) return {kind:location.pathname.startsWith('/login')?'login':'redirect', target:location.pathname};
            if (expected && visible(document.getElementById(expected))) return {kind:'modal',target:expected};
            const gate = [...document.querySelectorAll('#loginRequiredModal,.login-required-modal')].find(visible);
            if (gate) return {kind:'login', target:gate.id || gate.className};
            return null;
          },overlays[record.action] || '',{timeout:10000});
          record.shell = await candidate.jsonValue();
        } catch(error) { record.shell = {kind:'unconfirmed',message:String(error.message).split('\n')[0]}; }
        finally { await page.close(); }
      }
    }
    await Promise.all(Array.from({length:2}, inspectAction));
    const report = {services:records.length,distinctPathQueries:directRoutes.size,records};
    const output=process.argv.slice(2).find(arg=>!arg.startsWith('--'));
    if (output) writeFileSync(output, JSON.stringify(report,null,2)); else console.log(JSON.stringify(report,null,2));
  } finally { await browser.close(); }
}

// Match the ordinary, non-admin account in verify-saju-compact-browser.mjs.
// Only identity and library reads are authorized by these fixtures.
async function expandForUser(locator) {
  await locator.waitFor({state:'attached',timeout:30000});
  // Use normal clicks, walking the current DOM after each expansion. The summary
  // renderer can replace an entire disclosure when the reading becomes ready.
  for(let step=0;step<8;step++){
    const handle=await locator.evaluateHandle(el=>{
      let outer;
      for(let parent=el.parentElement;parent;parent=parent.parentElement) {
        if(parent.tagName==='DETAILS' && !parent.open) outer=parent;
      }
      return outer?.querySelector(':scope > summary') || null;
    });
    try{
      const button=handle.asElement();
      if(!button) return;
      try { await button.click({timeout:3500}); }
      catch(error){ if(!/not attached/.test(error.message)) throw error; }
    } finally {await handle.dispose();}
  }
}

async function servePublicSections(page) {
  const {isFreeFortuneFeatureKey}=await import('../../lib/payment/free-fortune-policy.mjs');
  const {handleSajuSection}=await import('../../worker/routes/saju-section.js');
  const allowed=new Set(Object.values(sectionIds).map(id=>'rpt_'+id).filter(isFreeFortuneFeatureKey));
  await page.route(/\/api\/saju\/section\/?$/,async route=>{
    const req=route.request();
    if(new URL(req.url()).origin!==origin || req.method()!=='POST') return route.fallback();
    const input=req.postDataJSON();
    if(!allowed.has(input?.featureKey)) return route.fallback();
    const res=await handleSajuSection(new Request(origin+'/api/saju/section',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}),{});
    return route.fulfill({status:res.status,contentType:'application/json',body:await res.text()});
  });
}

async function mockOwnedProfile(page) {
  const user = {id:'mock-ui-user',_id:'mock-ui-user',name:'검증',email:'mock@example.invalid'};
  const profile = {id:'mock-reading-profile',name:'달빛 프로필',birth:{year:1990,month:5,day:15,hour:9,minute:30,calType:'solar'},location:{tz:'Asia/Seoul',tzOffset:9,lng:126.978,lat:37.5665},gender:'F'};
  await page.addInitScript(({user})=>{
    localStorage.setItem('fortune_auth_user',JSON.stringify(user));
    sessionStorage.setItem('privacyAgreed','true');
    sessionStorage.setItem('cd_signature_consult_session_closed_v1','1');
  },{user});
  const responses = new Map([
    ['/api/auth/me',{ok:true,authenticated:true,user}],
    ['/api/profile',{ok:true,profiles:[profile],currentId:profile.id}],
    ['/api/saju-compat-basic/archive',{ok:true,items:[]}],
  ]);
  // A missing fixture endpoint should not sign this verified-in-this-page account out.
  await page.route('**/api/**',route=>new URL(route.request().url()).origin===origin
    ? route.fulfill({status:404,json:{ok:false,code:'MOCK_ROUTE_NOT_IMPLEMENTED'}}) : route.abort());
  await page.route(/\/api\/(auth\/me|profile|saju-compat-basic\/archive)\/?(\?.*)?$/,route=>{
    const url=new URL(route.request().url());
    if (url.origin!==origin || route.request().method()!=='GET') return route.fallback();
    return route.fulfill({json:responses.get(url.pathname.replace(/\/$/,''))});
  });
}

async function mockCompatArchive(page) {
  const {requestBody,samplePairs,llmResponse}=await import('../../__tests__/fixtures/saju-compat-llm-fixture.mjs');
  const {normalizeSajuCompatInput,sajuCompatTasks,shapeSajuCompatGroup,buildSajuCompatPart,assembleSajuCompatSnapshot}=await import('../../worker/lib/saju-compat-schema.js');
  const [a,b]=samplePairs(4242,1)[0];
  const input=normalizeSajuCompatInput(requestBody(a,b,'love','하늘'));
  const state={input,tasks:sajuCompatTasks(input),parts:{}},seen=new Set();
  for(const task of state.tasks){
    const shaped=shapeSajuCompatGroup(task.id,llmResponse(task.id,input),input,seen);
    state.parts[task.id]=buildSajuCompatPart(task.id,shaped,{model:'mock'});
  }
  const result=assembleSajuCompatSnapshot(state);
  const item={resultId:'mock-compat-owner',createdAt:'2026-12-02T12:00:00Z',compatType:'love',partnerName:'하늘'};
  await page.route(/\/api\/saju-compat-basic\/archive(?:\/mock-compat-owner)?$/,route=>{
    const r=route.request(),url=new URL(r.url());
    if(url.origin!==origin || r.method()!=='GET') return route.fallback();
    return route.fulfill({json:url.pathname.endsWith('/'+item.resultId)?{ok:true,...item,result}:{ok:true,items:[item]}});
  });
}

async function checkRemaining(context) {
  const samples = [
    ['neville-guest','/neville-meditation.html?course=30',false,async page=>{
      await page.waitForURL(url=>url.pathname.startsWith('/login') && url.searchParams.get('next')==='/neville-meditation.html?course=30');
      return {path:new URL(page.url()).pathname,returnTo:new URL(page.url()).searchParams.get('next')};
    }],
    ['olympus-oracle','/olympus/',false,async page=>{
      await page.getByRole('button',{name:'오늘의 신탁만 보기'}).click();
      await page.locator('input[type=date]').fill('1992-03-14');
      await page.getByRole('button',{name:'신탁 듣기'}).click();
      await page.getByRole('button',{name:'다른 별자리 보기'}).waitFor();
      const result = (await page.locator('.oracle-scroll').innerText()).trim();
      assert.ok(result.length>18);
      return result;
    }],
    ['past-life-face','/ggulggul/?action=cdOpenAllFortunes',false,async page=>{
      await page.locator('#cdAllFortunesSearch').fill('전생');
      await page.locator('#cdAllFortunesResults [data-action=openPastLifeFaceApp]').click();
      const button=page.locator('#plfPickBtn');
      await button.waitFor();
      const fileChooser=page.waitForEvent('filechooser');
      await button.click();
      const file=await fileChooser;
      assert.equal(await file.element().getAttribute('id'),'plfFileInput');
      return '전생 관상 전용 모달에서 사진 선택창 열림';
    }],
    ['neville-meditation','/neville-meditation.html',true,async page=>{
      const cards=page.locator('#landing .cards .card');
      await cards.first().waitFor();
      assert.equal(await cards.count(),2);
      if(process.argv.includes('--updated-neville')) {
        await page.locator('#nevilleFreeAccess').waitFor();
        assert.doesNotMatch(await page.locator('#landing').innerText(),/5,000원/);
      }
      await cards.first().click();
      await page.locator('#meditation:not(.hidden)').waitFor();
      await page.waitForFunction(()=>document.querySelector('#guidance')?.textContent?.trim().length>10);
      return (await page.locator('#guidance').innerText()).trim().slice(0,110);
    }],
    ['mbti-animal-compat','/ggulggul/?action=cdOpenAllFortunes',false,async page=>{
      await page.locator('#cdAllFortunesSearch').fill('MBTI');
      const card=page.locator('#cdAllFortunesResults [data-action=openMbtiModal]');
      await card.click();
      const grid=page.locator('#astralGrid');
      await grid.waitFor();
      assert.equal(await grid.locator('[data-code]').count(),16);
      await grid.locator('[data-code=INFP]').click();
      await grid.locator('[data-code=ENTJ]').click();
      await page.locator('[data-action=revealAstralSynergy]').click();
      await page.locator('#astralResult').waitFor();
      const text=(await page.locator('#astralResultContent').innerText()).trim();
      assert.ok(text.length>40);
      return text.slice(0,115);
    }],
    ['saju-compatibility','/saju/compatibility/',false,async page=>{
      await page.locator('a[href="/saju/compatibility/premium/"]').first().click();
      await page.waitForURL(url=>url.pathname==='/saju/compatibility/premium/');
      const h=page.locator('main h1').first();
      await h.waitFor();
      return {route:new URL(page.url()).pathname,title:(await h.innerText()).trim()};
    }],
    ['saju-compat-archive','/ggulggul/?action=openSajuCompatArchive',true,async page=>{
      const sheet=page.locator('#cdSajuCompatArchive');
      await sheet.waitFor();
      const row=sheet.locator('[data-cd-compat-open=mock-compat-owner]');
      await row.click();
      const back=sheet.locator('[data-cd-compat-back]');
      await back.waitFor();
      const detail=(await sheet.innerText()).trim();
      assert.match(detail,/하늘/);
      assert.ok(detail.length>500);
      await back.click();
      await row.waitFor();
      return {owner:'mock-ui-user',characters:detail.length,returnedToList:true};
    }],
    ['saju-brain','/ggulggul/?action=cdOpenAllFortunes',true,async page=>{
      await page.waitForFunction(()=>window.__cdDestinyProfileServerReady===true && window.__cdGetCurrentDestinyProfile?.()?.birth,null,{timeout:30000});
      await page.locator('#cdAllFortunesSearch').fill('사주');
      const start=page.locator('#cdAllFortunesResults [data-action=cdOneStepFreeSajuEntry],#cdAllFortunesResults a[href*=cdOneStepFreeSajuEntry]').first();
      await start.click();
      const brain=page.locator('#destinyAnatomyCard');
      await page.waitForFunction(()=>window.__cdDirectSajuEntryState?.inFlight===false,null,{timeout:30000});
      const entry=brain.locator('[data-da-trigger]');
      await expandForUser(entry);
      if(!await brain.locator('details[data-da-report]').evaluate(el=>el.open)) await entry.click();
      const title=brain.locator('#daReportTitle');
      await title.waitFor({timeout:20000});
      const intro=await brain.locator('.da-hero__intro').innerText();
      assert.ok(intro.trim().length>5);
      return {title:await title.innerText(),intro};
    }],
    ['saju-compat-basic-free','/ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard',true,async page=>{
      const name=page.locator('#compatName');
      await page.waitForFunction(()=>window.__cdDirectSajuEntryState?.inFlight===false,null,{timeout:30000});
      await expandForUser(name);
      await name.fill('가명');
      await page.locator('#compatBirthDate').fill('1992-03-14');
      await page.locator('#compatBirthTimeText').fill('08:30');
      await page.locator('#compatRunBtn').click();
      const output=page.locator('#compatResult');
      await page.waitForFunction(()=>document.querySelector('#compatResult')?.innerText.trim().length>40);
      return (await output.innerText()).trim().slice(0,180);
    }],
    ['saju-dashboard','/ggulggul/?action=cdOneStepFreeSajuEntry',true,async page=>{
      await page.waitForFunction(()=>document.querySelector('#reportDashboard .rpt-v2-block'),null,{timeout:30000});
      await page.waitForFunction(()=>window.__cdDirectSajuEntryState?.inFlight===false,null,{timeout:30000});
      const results=[];
      for(const [service,target] of Object.entries(sectionIds)){
        const card=page.locator('#rpt-v2-section-'+target),button=card.locator('.rpt-v2-toggle-btn');
        let opened=false;
        try {
          await expandForUser(button);
          const label=await button.getAttribute('data-label') || (await button.textContent()).trim();
          await button.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
          await button.click({timeout:6500});
          if(await button.getAttribute('aria-expanded')!=='true'){
            await page.waitForFunction(id=>document.querySelector('#rpt-v2-section-'+id+' .rpt-v2-toggle-btn')?.getAttribute('aria-expanded')==='true',target,{timeout:4000});
          }
          opened=true;
          const body=card.locator('.rpt-v2-body');
          await body.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          await page.waitForFunction(id=>(document.getElementById('rpt-v2-body-'+id)?.innerText.trim().length||0)>80,target,{timeout:7000});
          const content=(await body.innerText()).trim();
          assert.doesNotMatch(content,/다시 시도|로그인해 주세요|읽지 못했/);
          results.push({id:service,label,characters:content.length,text:content.slice(0,60)});
        } catch(err) {
          const ancestry=await button.evaluate(el=>{const a=[];for(let e=el;e && a.length<10;e=e.parentElement)a.push([e.tagName,e.id,e.className,e.getBoundingClientRect().width,e.open]);return a;});
          const display=await card.locator('.rpt-v2-body').evaluate(el=>{
            const result=[];for(let p=el.firstElementChild;p && result.length<10;p=p.parentElement){
              const s=getComputedStyle(p),r=p.getBoundingClientRect();result.push([p.id||p.className,s.display,s.visibility,s.contentVisibility,r.width,r.height,Math.round(r.y),p.hidden]);
            }return result;});
          results.push({id:service,opened,error:err.message.split('\n').slice(0,2).join(' '),body:(await card.locator('.rpt-v2-body').textContent()).trim().slice(0,100),display,ancestry});
        }
      }
      return results;
    }],
  ];
  const only = process.argv.slice(process.argv.indexOf('--remaining')+1).filter(arg=>!arg.startsWith('--'));
  const results=[];
  for (const [id,route,signed,action] of samples.filter(sample=>!only.length || only.includes(sample[0]))) {
    const page=await context.newPage(), endpoints=new Set(), publicSections=[], alerts=[];
    page.setDefaultTimeout(10000);
    page.on('dialog',async dialog=>{alerts.push(dialog.message()); await dialog.dismiss();});
    page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin && url.pathname.startsWith('/api/')) endpoints.add(request.method()+' '+url.pathname);});
    page.on('response',async response=>{
      if(id!=='saju-dashboard'||new URL(response.url()).pathname!=='/api/saju/section') return;
      const input=response.request().postDataJSON(),body=await response.json().catch(()=>({}));
      publicSections.push({featureKey:input?.featureKey,status:response.status(),characters:body.html?.length,reason:body.reason||body.code||null});
    });
    try {
      if(signed) await mockOwnedProfile(page);
      if(id==='saju-dashboard') await servePublicSections(page);
      if(id==='saju-compat-archive') await mockCompatArchive(page);
      if(id==='saju-brain') await page.addInitScript(()=>{
        const events=[];
        window.__journeySajuEvents=events;
        for(const name of ['cd:saju-summary-ready','cd:auth-changed','cd:auth-session-invalidated','cd:profile-changed','destiny:profile-changed','popstate','storage','cd:unlocks-changed','cd:tile-locks-updated']) {
          window.addEventListener(name,event=>events.push({name,at:Math.round(performance.now()),key:event.key||null,profile:window.__cdCurrentDestinyProfile?.id||'',user:JSON.parse(localStorage.getItem('fortune_auth_user')||'null')?.id||''}));
        }
      });
      if(id==='mbti-animal-compat'||id==='past-life-face') await page.setViewportSize({width:390,height:844});
      await page.goto(origin+route,{waitUntil:'domcontentloaded'});
      const detail=await action(page);
      const ok=!Array.isArray(detail)||detail.every(row=>!row.error);
      results.push({id,ok,detail,endpoints:[...endpoints],...(publicSections.length?{publicSections}:{}),alerts});
    } catch(err) {
      const visible=await page.evaluate(()=>({
        title:document.title,path:location.pathname,head:document.body.innerText.trim().slice(0,440),
        profile:window.__cdCurrentDestinyProfile?.id,ready:window.__cdDestinyProfileServerReady,
        identityEvents:window.__journeySajuEvents,
        markers:['resultPage','reportDashboard','sajuCompactOverview','cdLibrarySheet','sajuCard','sajuSection','sajuReadingHeader','destinyAnatomyCard'].map(id=>{const el=document.getElementById(id);return [id,!!el,el?.checkVisibility(),el?.innerText.trim().slice(0,60)];}),
        dialogs:[...document.querySelectorAll('[role=dialog],dialog,.cd-sheet')].filter(el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(el=>[el.id,el.innerText.trim().slice(0,250)]).slice(-5),
        tail:document.body.innerText.trim().slice(-500),
      })).catch(()=>null);
      results.push({id,ok:false,error:String(err.message).split('\n').slice(0,3).join(' '),visible,endpoints:[...endpoints],alerts});
    } finally {await page.close();}
  }
  console.log(JSON.stringify(results,null,2));
  if(results.some(row=>!row.ok)) process.exitCode=1;
}

async function checkFreeResults(context) {
  const examples = [
    ['maya','/maya/',async page => {
      const dates = page.locator('select[aria-label]');
      await dates.first().waitFor();
      const year = dates.filter({has:page.locator('option[value="2012"]')});
      await year.selectOption('2012');
      const month = page.locator('select').filter({has:page.locator('option[value="12"]')}).filter({hasNot:page.locator('option[value="13"]')});
      await month.selectOption('12');
      const day = page.locator('select').filter({has:page.locator('option[value="21"]')}).filter({hasNot:page.locator('option[value="2012"]')});
      await day.selectOption('21');
      await page.getByText('13.0.0.0.0',{exact:true}).waitFor();
      await day.selectOption('22');
      await page.getByText('13.0.0.0.1',{exact:true}).waitFor();
      return '2012-12-21 → 13.0.0.0.0; next day → 13.0.0.0.1';
    }],
    ['tarot-numerology','/tarot/numerology/',async page => {
      await page.getByPlaceholder('이름',{exact:true}).fill('달빛연습');
      await page.getByPlaceholder('YYYY-MM-DD',{exact:true}).fill('1992-03-14');
      const job=page.getByRole('button',{name:'직업운',exact:true});
      await job.click();
      if(await job.getAttribute('aria-pressed')!=='true') await job.click();
      await page.getByText('이직이나 이동을 준비해도 괜찮을까요?',{exact:true}).click();
      await page.getByRole('button',{name:'카드 5장 직접 뽑기 · 무료'}).click();
      for (const n of [1,3,5,7,9]) await page.getByRole('button',{name:n+'번 자리 카드 뽑기',exact:true}).click();
      const cards = await page.locator('[aria-label] article img').evaluateAll(images => images.map(img => img.alt).filter(Boolean).slice(-5));
      assert.equal(new Set(cards).size,5);
      assert.equal(await page.locator('button[disabled][aria-pressed=true]').count(),5);
      return cards.join(', ');
    }],
    ['blood-type','/blood-type-app.html',async page => {
      await page.locator('.bt-card.bt-b').click();
      await page.locator('#fortune-card').waitFor();
      assert.match(await page.locator('#dash-badge').innerText(),/B/);
      assert.ok((await page.locator('#fortune-card').innerText()).trim().length>20);
      await page.waitForFunction(()=>{
        const screen=document.querySelector('#pg-dashboard');
        return screen?.classList.contains('active') && !screen.style.visibility;
      });
      await page.locator('#nav-compatibility').click();
      await page.locator('.partner-chip').filter({hasText:'AB'}).click();
      const selected = page.locator('.partner-chip.active');
      assert.match(await selected.innerText(),/AB/);
      return 'B형 오늘의 해석 → AB형 짝 선택';
    }],
    ['yeongnyangi-faq','/yeongnyangi/faq/',async page => {
      const details = page.locator('details').filter({has:page.locator('summary')});
      const detail = details.filter({hasText:/환불/}).first();
      await detail.locator('summary').click();
      assert.ok(await detail.evaluate(element => element.open));
      const answer = await detail.innerText();
      assert.match(answer,/환불/);
      return (await detail.locator('summary').innerText()).trim();
    }],
  ];
  const results = [];
  for (const [id,route,action] of examples) {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const writes = [];
    page.on('request',req => {
      const {pathname} = new URL(req.url());
      if (/^\/api\/(billing|payments|checkout|llm|.*generate)(\/|$)/.test(pathname)) writes.push(pathname);
    });
    try {
      await page.goto(origin + route,{waitUntil:'domcontentloaded'});
      const result = await action(page);
      assert.deepEqual(writes,[]);
      results.push({id,ok:true,result});
    } catch(error) { results.push({id,ok:false,error:error.message.split('\n').slice(0,4).join(' '),body:(await page.locator('body').innerText()).trim().slice(0,1400)}); }
    finally { await page.close(); }
  }
  console.log(JSON.stringify(results));
  if (results.some(result=>!result.ok)) process.exitCode = 1;
}
