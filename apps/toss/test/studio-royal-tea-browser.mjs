import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {royalTeaModule} from '../canonical/royal-tea.mjs';
const {INTENTS}=await import('data:text/javascript;base64,'+Buffer.from(royalTeaModule()).toString('base64'));
const origin=process.env.TOSS_OFFLINE_ORIGIN||'http://127.0.0.1:4329';
assert.equal(new URL(origin).hostname,'127.0.0.1');
const browser=await chromium.launch({channel:'chrome'});
try{
  const context=await browser.newContext({viewport:{width:360,height:740},serviceWorkers:'block',reducedMotion:'reduce'});
  const paths=[];await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();paths.push(url.pathname);return route.continue();});
  const page=await context.newPage();await page.goto(origin);await page.locator('.world-entry-ggulggul').click();await page.getByRole('button',{name:'전체 펼치기',exact:true}).click();await page.getByRole('button',{name:/영국 홍차점/}).click();
  const topic=page.getByLabel('질문 영역');await topic.waitFor();
  const serials=new Set();let workSerial;
  for(const {id} of INTENTS){
    await topic.selectOption(id);await page.getByRole('button',{name:'찻잔 읽기'}).click();
    // 잔은 실제로 뽑으므로 노드에서 다시 만든 잔과 같지 않다. 화면에 나온 잔의 번호를 읽는다.
    const report=page.getByRole('article');
    await report.waitFor();assert.equal(await report.locator('.cert-zone').count(),3);assert.equal(await report.locator('.cert-block__title').count(),5);
    assert.equal(await report.locator('.cert-cupmap').count(),1);const serial=/RTO-[0-9A-Z]+/.exec(await report.innerText())?.[0];assert.ok(serial);serials.add(serial);if(id==='work')workSerial=serial;
    assert.equal(await report.locator('a,script,iframe,[onclick]').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
    await page.getByRole('button',{name:'다른 질문으로 읽기'}).click();
  }
  assert.equal(serials.size,5);await page.reload();await topic.selectOption('work');await page.getByRole('button',{name:'찻잔 읽기'}).click();
  assert.ok((await page.getByRole('article').innerText()).includes(workSerial));
  assert.equal(paths.some(path=>/\/auth\/me|\/checkout|\/orders\//.test(path)),false);
  console.log('PASS five guest tea questions → original cup map/three zones/eight sections → relaunch same KST certificate.');
}finally{await browser.close();}
