import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {Module} from 'node:module';
import {resolve} from 'node:path';
import {connectPublicReading} from './offline/browser-public-reading.mjs';
import '../../../scripts/lib/mock-network-guard.cjs';

const repo=resolve(import.meta.dirname,'../../..');
async function startEphemeris(){
 const files=new Map();
 for(const name of ['sepl_18.se1','semo_18.se1','seas_18.se1','sefstars.txt']){
  files.set('/'+name,await readFile(resolve(repo,'public/ephe',name)));
 }
 const server=createServer((request,response)=>{
  const file=files.get(request.url);
  if(request.method!=='GET'||!file){response.writeHead(404).end();return;}
  response.writeHead(200,{'content-type':'application/octet-stream'}).end(file);
 });
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 return server;
}
async function connectLocalCalculators(context,origin){
 const compiled=await build({stdin:{contents:[
  "export * from './worker/toss/manse.js';",
  "export * from './worker/toss/pet-saju.js';",
  "export {tossVedicReading} from './worker/toss/vedic-reading.js';",
  "export {readTossAstroChart} from './worker/toss/astro-chart.js';",
  "export {readTossAstroSection} from './worker/toss/astro-section.js';",
  "export {saju} from './worker/yeongnyangi/fortune/saju/index.ts';",
 ].join('\n'),resolveDir:repo},bundle:true,write:false,platform:'node',format:'cjs',loader:{'.wasm':'binary'}});
 const mod=new Module(resolve(repo,'guest-calculators.cjs'));mod.paths=Module._nodeModulePaths(repo);mod._compile(compiled.outputFiles[0].text,mod.id);
 const {calculateTossManse,tossPetCatalog,calculateTossPet,tossVedicReading,saju}=mod.exports;
 const unexpected=[];
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===origin)return route.continue();
  if(url.origin!=='https://code-destiny.com'||!url.pathname.startsWith('/api/toss/'))return route.abort();
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
  const path=url.pathname.slice('/api/toss'.length),body=request.postDataJSON();
  let data,status=200;
  if(path==='/pet-saju/catalog')data=tossPetCatalog();
  else if(path==='/pet-saju/blueprint')data=calculateTossPet(body);
  else if(path==='/manse/calculate')data=await calculateTossManse(body,saju);
  else if(path==='/session'||path==='/canonical/auth/me')data={authenticated:false,user:null};
  else if(path==='/events')data={ok:true};
  else{if(request.method()==='POST')unexpected.push(path);status=404;data={error:'NOT_FOUND'};}
  return route.fulfill({status,headers:{...headers,'content-type':'application/json'},body:JSON.stringify(data)});
 });
 const {readTossAstroChart,readTossAstroSection}=mod.exports;
 return {unexpected,tossVedicReading,readTossAstroChart,readTossAstroSection};
}

const origin='http://127.0.0.1:'+Number(process.env.TOSS_TEST_PORT||4329);
const browser=await chromium.launch({channel:'chrome'});
let ephemeris;
try{
 ephemeris=await startEphemeris();
 const astroEnv={SWISS_EPHEMERIS_FILES_BASE_URL:'http://127.0.0.1:'+ephemeris.address().port+'/'};
 const ctx=await browser.newContext({viewport:{width:360,height:740},isMobile:true,serviceWorkers:'block'});
 const {unexpected,tossVedicReading,readTossAstroChart,readTossAstroSection}=await connectLocalCalculators(ctx,origin);
 const page=await ctx.newPage();
 async function open(label){
  await page.goto(origin);
  await page.locator('.world-entry-ggulggul').click();await page.getByRole('button',{name:'전체 펼치기',exact:true}).click();
  await page.getByRole('button',{name:new RegExp('^'+label)}).first().click();
 }
 await open('반려동물 사주');
 await page.getByRole('button',{name:/강아지/}).click();
 await page.getByRole('button',{name:/일반 \/ 모름/}).click();
 await page.getByLabel('이름',{exact:true}).fill('구름');
 await page.getByLabel('생년월일').fill('2021-09-08');
 await page.getByRole('button',{name:'운명 읽기'}).click();
 await page.getByRole('heading',{name:'구름',exact:true}).waitFor();
 await page.getByRole('heading',{name:'타고난 오행'}).waitFor();
 await open('반려동물 사주');
 await page.getByRole('button',{name:/저장한 아이 보기/}).click();
 await page.getByRole('button',{name:/구름.*오늘의 흐름 다시 보기/}).click();
 await page.getByRole('heading',{name:'구름',exact:true}).waitFor();
 await page.getByRole('button',{name:/심층 리포트 보기/}).click();
 await page.getByRole('link',{name:'토스로 로그인하기'}).waitFor();
 await open('만세력');
 await page.locator('input[type=date]').fill('1990-05-15');
 await page.getByLabel('태어난 시각을 몰라요').check();
 await page.getByLabel('계산에 사용하는 성별').selectOption('F');
 await page.getByLabel('출생 도시').selectOption({index:1});
 await page.getByRole('button',{name:'명식 확인하기'}).click();
 await page.getByRole('heading',{name:'대운의 흐름'}).waitFor();
 assert.match(await page.locator('.manse-result').innerText(),/[甲乙丙丁戊己庚辛壬癸]/);
 await open('베다점 출생차트');
 await page.locator('input[type=date]').fill('1990-05-15');
 await page.locator('input[type=time]').fill('08:30');
 await page.getByLabel('계산에 사용하는 성별').selectOption('F');
 await page.getByLabel('출생 도시').selectOption({index:1});
 const readings=[];
 await connectPublicReading(page,{'/vedic/reading':async input=>{
  const body=await tossVedicReading(input,astroEnv);
  readings.push(body);return {status:200,body};
 }});
 await page.getByRole('button',{name:'출생차트와 해석 펼치기'}).click();
 await page.getByRole('heading',{name:/라그나/}).waitFor();
 await page.getByRole('heading',{name:'현재 다샤',exact:true}).waitFor();
 assert.equal(readings.length,1);assert.equal(readings[0].stored,false);
 assert.equal(readings[0].samples.length,3);
 assert.ok(readings[0].samples.every(sample=>sample.engineQuality==='swiss'&&sample.fallbackUsed===false));
 await open('서양 점성술 출생차트');
 await page.locator('input[type=date]').fill('1990-05-15');
 await page.locator('input[type=time]').fill('08:30');
 await page.getByLabel('출생 도시').selectOption({index:1});
 const astro={};
 function localAstro(key,calculate){
  return async input=>{
   const response=await calculate(input,astroEnv);
   const body=await response.json();
   assert.equal(response.status,200,JSON.stringify(body));
   astro[key]=body;
   return {status:response.status,body};
  };
 }
 await connectPublicReading(page,{
  '/astro/chart':localAstro('chart',readTossAstroChart),
  '/astro/section':localAstro('section',readTossAstroSection),
 });
 await page.getByRole('button',{name:'출생차트 펼치기',exact:true}).click();
 await page.getByRole('heading',{name:'태어난 순간의 별자리'}).waitFor();
 assert.ok(astro.chart.planets.length>=7);
 assert.equal(astro.section.accessSource,'public');
 assert.equal(astro.section.featureKey,'astro_basic_deep_pack');
 const report=page.frameLocator('iframe[title]').locator('main');
 await report.locator('h2,h3,p').first().waitFor();
 assert.ok((await report.innerText()).length>150);
 await open('기본 숙요점');
 await page.getByRole('button',{name:'토스 로그인하고 연간 흐름 보기'}).click();
 await page.getByRole('button',{name:'토스로 로그인하기',exact:true}).waitFor();
 for(const label of ['휴먼 디자인 차트','운명의 꽃']){
  await open(label);
  await page.getByRole('button',{name:'토스 로그인하고 살펴보기',exact:true}).click();
  await page.getByRole('button',{name:'토스로 로그인하기',exact:true}).waitFor();
 }
 assert.deepEqual(unexpected,[]);
 const orders=await page.evaluate(()=>JSON.parse(localStorage.getItem('toss-offline-fixture'))?.orders??[]);
 assert.equal(orders.length,0);
 console.log('PASS guest Vedic Swiss chart, Western planets and public report, and Sukuyo annual, Human Design and flower account gates');
 console.log('PASS 360px guest home → pet original chart → paid account gate; home → manse original pillars without purchase');
}finally{
 if(ephemeris){
  ephemeris.closeAllConnections();
  await new Promise(resolve=>ephemeris.close(resolve));
 }
 await browser.close();
}
