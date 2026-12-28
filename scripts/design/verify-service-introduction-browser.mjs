import '../lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium, expect} from '@playwright/test';
import {assertArrivesAtExplore,exploreCardSelector,searchExplore} from '../lib/explore-journey.mjs';
import {FEATURE_KEY_PRICE_TABLE} from '../../worker/lib/paid-feature-registry.js';

// Remote fonts are deliberately blocked; capture the settled fallback font without waiting for font downloads.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const base = process.env.ART_TEST_ORIGIN || 'http://127.0.0.1:16883';
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const out=process.env.ART_REVIEW_OUTPUT || 'build-cache/service-introduction-review';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const evidence=[];
try {
  for(const width of [360,390,1440]){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
    const calls=[];
    await context.addInitScript(()=>sessionStorage.setItem('cd_signature_consult_session_closed_v1','1')); // 데스크톱 홈 상담 팝업이 상세 닫기를 가리지 않게 한다
    await context.route('**/*',route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.pathname.startsWith('/api/')){
        calls.push({path:url.pathname,method:request.method()});
        if(url.pathname==='/api/billing/features')return route.fulfill({json:{ok:true,legacyFeatureTable:Object.entries(FEATURE_KEY_PRICE_TABLE).map(([featureKey,value])=>({featureKey,...value}))}});
        if(['/api/auth/me','/api/auth/refresh'].includes(url.pathname))return route.fulfill({status:401,json:{ok:false,authenticated:false}});
        return route.fulfill({status:503,json:{ok:false,reason:'ART_REVIEW_MOCK'}});
      }
      if(url.origin!==base)return route.abort();
      return route.continue();
    });
    let page=await context.newPage();
    page.on('pageerror',error=>console.error('PAGEERROR',page.url(),error.stack));
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(180000);
    await page.goto(base+'/ggulggul/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.cd-boot-gate__veil')).toBeHidden({timeout:120000});
    // 손금 상세: 홈 셸의 손금 타일을 누르면 그림 상세가 열린다.
    await page.waitForFunction(()=>window.cdMobileCollectionFullscreen&&typeof window.cdOpenAllFortunes==='function');
    if(width<768)await page.evaluate(()=>window.cdMobileCollectionFullscreen.open('animalCollection')); // 모바일은 연 컬렉션의 카드만 그린다
    const palm=page.locator('a.tarot-tile--palm-destiny');
    await palm.evaluate(node=>node.click());
    const modal=page.locator('#tilePvwOverlay');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveClass(/pvw-visual/,{timeout:120000});
    const hero=modal.locator('[data-feature-visual-host] > .featureVisualDetail .featureDetailHero img.featureDetailArt');
    await expect(hero).toBeVisible({timeout:120000});
    await expect(hero).toHaveAttribute('src','/feature-details/assets/palm-reading-960.webp');
    await expect.poll(()=>hero.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
    await page.screenshot({timeout:30000,path:`${out}/${width}-palm-detail.png`});
    await page.locator('#tilePvwClose').click();
    // 검색은 둘러보기 한 곳에서 한다.
    await page.evaluate(()=>window.cdOpenAllFortunes());
    await assertArrivesAtExplore(page,`${width}px`);
    for(const [slug,query]of [['palm-reading','손금'],['ziwei','자미두수'],['sukuyo','숙요'],['vedic','베다'],['astrology','점성술'],['life-golden-map','인생의 책']]){
      console.log(`Searching ${width}px ${slug}`);
      assert.ok((await searchExplore(page,query)).includes(slug),`${query} finds ${slug}`);
      const card=page.locator('main '+exploreCardSelector(slug)).filter({visible:true}).first();
      await card.scrollIntoViewIfNeeded();
      const target=card.locator(`img[src="/images/explore/cards/${slug}-320.webp"]`);
      await expect.poll(()=>target.evaluate(n=>n.complete&&n.naturalWidth>0),{timeout:30000}).toBe(true);
      await card.screenshot({path:`${out}/${width}-${slug}-search.png`});
    }
    await page.close();
    for(const path of ['/','/palm-reading/','/ggulggul/services/?view=consult','/ziwei-ai/','/astrology-ai/','/vedic-ai/','/sukuyo-compatibility-ai/','/neo-consultation/']){
      console.log(`Checking ${width}px ${path}`);
      page=await context.newPage();
      page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(180000);
      const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200,path);
      // 둘러보기의 상담 보기는 카드 전용 정사각 그림을 사용한다.
      const images=page.locator(path.startsWith('/ggulggul/services/')?'img[src*="/images/explore/cards/"]':'img[src*="/service-introductions/"]').filter({visible:true});
      await expect.poll(()=>images.count(),{timeout:120000}).toBeGreaterThan(0);
      await images.first().scrollIntoViewIfNeeded();
      await expect.poll(()=>images.first().evaluate(n=>n.complete&&n.naturalWidth>0),{timeout:30000}).toBe(true);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${width} ${path} overflow`);
      await page.screenshot({timeout:30000,path:`${out}/${width}-${path.replace(/[^a-z0-9-]/g,'')||'home'}-entry.png`});
      evidence.push({width,path,images:await images.count()});
      fs.writeFileSync(`${out}/evidence.json`,JSON.stringify(evidence,null,2)+"\n");
      await page.close();
    }
    assert.equal(calls.some(x=>/(generate|purchase|confirm)/.test(x.path)),false,'Unexpected generation or payment request');
    await context.close();
  }
}finally{await browser.close();}
fs.writeFileSync(`${out}/evidence.json`,JSON.stringify(evidence,null,2)+'\n');
console.log(`PASS ${evidence.length} responsive entry checks plus six search images and palm detail at each width`);
