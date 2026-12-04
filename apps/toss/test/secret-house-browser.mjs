import assert from 'node:assert/strict';
import {chromium} from 'playwright';

// The public shelf and the private story have distinct release checks.
// private-secret-house.mjs plays the private menu through the ending and restart.
const origin=process.env.TOSS_PUBLIC_TEST_ORIGIN||'http://127.0.0.1:4363';
assert.equal(new URL(origin).hostname,'127.0.0.1');
const browser=await chromium.launch({channel:'chrome'});
try {
  const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,serviceWorkers:'block'});
  const posts=[];
  await context.route('**/*',route=>{
    const request=route.request();
    if(request.method()==='POST')posts.push(new URL(request.url()).pathname);
    return new URL(request.url()).origin===origin?route.continue():route.abort();
  });
  const page=await context.newPage();
  await page.goto(origin);
  await page.locator('.world-entry-ggulggul').click();
  const search=page.getByRole('searchbox',{name:'운세 찾기'});
  await search.fill('시크릿 하우스');
  await page.getByRole('status').filter({hasText:'일치하는 운세가 없어요'}).waitFor();
  assert.equal(await page.locator('.directory-list button').count(),0);
  await page.getByRole('button',{name:'검색어 지우기'}).click();
  await search.fill('사주 리포트');
  await page.getByRole('button',{name:/^사주 리포트/}).click();
  const readings=page.getByLabel('풀이 선택');
  await readings.waitFor();
  assert.ok(await readings.getByRole('option',{name:'사주 원국 풀이',exact:true}).count());
  assert.equal(await readings.locator('option[value="rpt_secretHouseEntryCard"]').count(),0);
  assert.equal(await page.locator('iframe[title="시크릿 하우스 합숙"]').count(),0);
  assert.deepEqual(posts,[]);
  console.log('PASS 360px public home search and Saju reading menu exclude private Secret House.');
} finally {
  await browser.close();
}
