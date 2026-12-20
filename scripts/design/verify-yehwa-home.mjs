import { chromium } from 'playwright';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
const baseline = process.argv.includes('--baseline');
const committed = file => execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'});
const {renderYehwaHome, HOME_START_IDS} = baseline
 ? await import('data:text/javascript;base64,'+Buffer.from(committed('lib/marketing/yehwa-home.mjs')).toString('base64'))
 : await import('../../lib/marketing/yehwa-home.mjs');
const {HOME_CATEGORIES} = await import('../../lib/marketing/home-categories.mjs');
const registry = {};
runInNewContext(baseline ? committed('js/core/service-registry.js') : readFileSync('js/core/service-registry.js','utf8'),{window:registry});
const catalog = registry.__cdServiceRegistry;
if (!baseline) assert.deepEqual(JSON.parse(readFileSync('lib/marketing/yehwa-home.generated.json','utf8')),JSON.parse(JSON.stringify(catalog)),'generated catalog retains every original service');
const out = path.resolve(process.env.YEHWA_SCREENSHOTS || 'build-cache/yehwa-home');
mkdirSync(out,{recursive:true});
const publicRoot = path.resolve('public');
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const browser = await chromium.launch({headless:true});
const report = [];
try {
 for (const width of [375,430,768,1440]) {
  const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*', route=>{
   const url=new URL(route.request().url());
   if(url.hostname!=='yehwa.local')return route.abort();
   if(baseline && ['/styles/yehwa-home.css','/js/core/yehwa-home.mjs'].includes(url.pathname))return route.fulfill({body:committed(url.pathname.slice(1)),contentType:mime[path.extname(url.pathname)]});
   if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="/styles/theme-tokens.css"><link rel="stylesheet" href="/styles/yehwa-motifs.css"><link rel="stylesheet" href="/styles/ggulggul-kit.css"><link rel="stylesheet" href="/styles/home-funnel.css"><link rel="stylesheet" href="/styles/yehwa-home.css"><link rel="stylesheet" href="/styles/home-finder.css"><style>@font-face{font-family:CodeDestinySerifKR;src:url('/fonts/NanumMyeongjo-Bold.woff2')}body{margin:0;padding:20px;background:var(--cd-bg);--font-serif:CodeDestinySerifKR,serif;--font-body:Arial,sans-serif}*{box-sizing:border-box}</style></head><body><div id="cdHomeFunnel">${renderYehwaHome(catalog)}</div><script type="module" src="/js/core/yehwa-home.mjs"></script></body></html>`});
   const file=path.resolve(publicRoot,'.'+decodeURIComponent(url.pathname==='/'||url.pathname==='/ggulggul/'?'/static/index.html':url.pathname));
   if(!file.startsWith(publicRoot+path.sep)||!existsSync(file))return route.fulfill({status:404,body:''});
   return route.fulfill({body:readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await page.goto('https://yehwa.local/' + (process.env.YEHWA_FULL_SHELL ? 'static/index.html' : 'fixture')); 
  await page.locator('[data-yh-mounted]').waitFor();
  if (!baseline) {
   // 2026-12-11 설계 B: 히어로의 유일한 금색 CTA 가 무료 사주를 한 번에 연다.
   const free = page.locator('.yh-hero-cta');
   assert.equal(await free.getAttribute('data-action'),'cdOneStepFreeSajuEntry');
   assert.match(await free.getAttribute('href'),/[?&]action=cdOneStepFreeSajuEntry(?:&|$)/);
   assert.ok(await free.evaluate(node=>{const r=node.getBoundingClientRect();return r.height>=48&&r.bottom<innerHeight;}),'free start visible without scrolling');
   await free.focus();assert.equal(await free.evaluate(node=>node===document.activeElement),true);
   assert.deepEqual(JSON.parse(await page.locator('#cdHomeCategoryMap').textContent()).categories.map(c=>c.id),HOME_CATEGORIES.map(c=>c.id),'category map island lists every category');
   assert.deepEqual(await page.locator('.gk-home-cats__tile[data-cd-home-category]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href'))),HOME_CATEGORIES.map(c=>c.id==='today'?'/today/':'#services/'+c.id),'one crawlable tile per category');
   assert.equal(await page.locator('.gk-home-cats__all').count(),1);
   assert.deepEqual(await page.locator('#cdhStart a.gk-card').evaluateAll(nodes=>nodes.map(node=>node.dataset.cdServiceId)),HOME_START_IDS);
   for(const id of HOME_START_IDS)assert.ok(catalog.some(item=>item.id===id),`start rail ${id} comes from the registry`);
   for(const box of await page.locator('.gk-home-cats__tile, .gk-home-cats__all, #cdhStart a.gk-card').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return [r.width,r.height];})))assert.ok(box[0]>=44&&box[1]>=44,'taps at least 44px');
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width}px no overflow`);
  await page.locator('.yh-hero img').first().evaluate(image=>image.decode());
  await page.screenshot({path:path.join(out,`home-${width}.png`),fullPage:false});
  if (process.env.YEHWA_FULL_SHELL) {
   // 길잡이 투어의 시작 버튼은 "고민별 상담 더 살펴보기" 접힘 안에 있다. 6단계(2026-12-11)부터 이 접힘은 카탈로그(모든 운세) 안이다.
   const fold=page.locator('.yh-more-consults');
   if(!(await fold.isVisible()))await page.evaluate(()=>window.cdOpenAllFortunes());
   await fold.waitFor({state:'visible'});
   if(!(await fold.evaluate(node=>node.open)))await fold.locator(':scope > summary').click();
   await page.locator('[data-yh-start]').click();
   assert.match(await page.locator('[data-yh-progress]').innerText(),/1 \/ 3/);
   await page.locator('[data-yh-next]').click();
   const frameRatio=await page.locator('.yh-portrait img').evaluate(image=>image.getBoundingClientRect().width/image.parentElement.getBoundingClientRect().width);
   assert.equal(frameRatio,4,'sprite keeps four equal frames instead of shrinking sheet');
   await page.screenshot({path:path.join(out,`tutorial-${width}.png`)});
   await page.locator('[data-yh-prev]').click();
   await page.locator('[data-yh-next]').click();
   await page.locator('[data-yh-next]').click();
   await page.locator('[data-yh-next]').click();
   assert.equal(await page.locator('[data-yh-guide]').isVisible(),false);
   assert.equal(await page.locator('[data-yh-start]').evaluate(node=>node===document.activeElement),true);
   await page.locator('[data-yh-start]').click();await page.keyboard.press('Escape');
   assert.equal(await page.locator('[data-yh-guide]').isVisible(),false);
   await page.locator('[data-yh-start]').click();await page.locator('[data-yh-skip]').click();
   // 보관함은 한 목록을 읽기만 합쳐 보여 주고, 셸 메뉴에 꿀꿀운세 전체와 영냥이만 보기 입구를 함께 둔다(2026-12-19).
   assert.ok(await page.locator('a[href^="/records/"]').count()>0);
   assert.ok(await page.locator('a[href="/records/?source=yeongnyangi"]').count()>0);
   await page.keyboard.press('Escape');
   await fold.waitFor({state:'hidden'});
  }
  await page.evaluate(()=>document.documentElement.dataset.cdTheme='neo');
  await page.screenshot({path:path.join(out,`dark-${width}.png`)});
  if (process.env.YEHWA_FULL_SHELL) {
   const allIds=await page.evaluate(()=>window.CodeDestinyAllFortunes.filter({}).map(item=>item.id));
   for(const item of catalog)assert.ok(allIds.includes(item.id),`full search retains ${item.id}`);
   await page.locator('.gk-home-cats__all').click();
   const search=page.locator('#cdAllFortunesSearch');
   await search.fill('검색되지않는없는운세');
   await page.locator('#cdAllFortunesResults .cd-af__empty-title').waitFor({state:'visible'});
   await page.locator('#cdAllFortunesRoot [data-cd-search-clear]').click();
   assert.equal(await search.inputValue(),'');
   await search.fill('나크샤트라');
   await page.waitForFunction(()=>document.querySelectorAll('#cdAllFortunesResults a,#cdAllFortunesResults button').length>0);
   await search.fill('');
   const filterPanel=page.locator('#cdAllFortunesRoot [data-cd-filter-panel]');
   if(!(await filterPanel.evaluate(node=>node.open)))await filterPanel.locator('summary').click();
   await page.locator('#cdAllFortunesRoot [data-method="tarot"]').click();
   assert.equal(await page.locator('#cdAllFortunesRoot [data-method="tarot"]').getAttribute('aria-pressed'),'true');
   await page.locator('#cdAllFortunesRoot [data-cd-finder-reset]').click();
   assert.equal(await page.locator('#cdAllFortunesRoot [data-method="tarot"]').getAttribute('aria-pressed'),'false');
   await page.screenshot({path:path.join(out,`explore-${width}.png`)});
  }
  assert.deepEqual(errors,[]);
  report.push({width,services:catalog.length,errors});
  await page.close();
 }
 console.log(JSON.stringify({passed:true,report,out},null,2));
} finally {await browser.close();}
