// Real home controls, local fixtures only. No provider, payment or production traffic.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.HOME_UI_ORIGIN || 'http://127.0.0.1:4188';
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const profile = { id:'home-art-fixture', name:'검증용 프로필', gender:'F', birth:{year:1990,month:5,day:15,hour:12,minute:0,calType:'solar'}, location:{tz:'Asia/Seoul',tzOffset:9,baseTzOffset:9,lng:126.978,lat:37.5665,label:'대한민국 (서울)'} };
(async () => {
  const browser = await chromium.launch({headless:true});
  const results = [];
  const { FREE_PROMO_FEATURED } = await import('../../lib/marketing/free-promo.mjs');
  try {
    async function pageFor(width=390) {
      const page = await browser.newPage({viewport:{width,height:844},hasTouch:width<640,isMobile:width<640,reducedMotion:'reduce',serviceWorkers:'block'});
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname.startsWith('/api/')) return route.fulfill({json:url.pathname==='/api/auth/me'?{ok:true,authenticated:true,user:{id:'home-art-fixture'}}:{ok:true,profiles:[],unlocks:[],data:null}});
        const resized = url.pathname.match(/^\/cdn-cgi\/image\/[^/]+\/(.+)$/);
        if(resized) { const file=path.resolve('public',decodeURIComponent(resized[1])); if(file.startsWith(path.resolve('public')+path.sep)&&fs.existsSync(file))return route.fulfill({path:file}); }
        return route.continue();
      });
      await page.addInitScript(()=>sessionStorage.setItem('privacyAgreed','true'));
      page.on('dialog',dialog=>dialog.dismiss());
      await page.goto(origin+'/ggulggul/',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__codeDestinyGlobalActionsBound && window.cdMobileCollectionFullscreen);
      return page;
    }
    for(const width of [360,390,430,1440]) {
      const page=await pageFor(width);
      // 2026-12-28 홈 정리: 무료 레일이 빠지고, 달빛 운세 정원의 대표 카드가 무료 사주와 여러 체계를 연다.
      const services='#cdQuickServices a[data-cd-free-promo-item]';
      const ids=await page.locator(services).evaluateAll(nodes=>nodes.map(n=>n.dataset.cdFreePromoItem));
      assert.deepEqual(ids,FREE_PROMO_FEATURED.map(item=>item.id));
      for(const mode of ['pig','neo']) {
        // 작은 화면에서는 테마 전환이 메뉴(접힘) 안에 있다.
        await page.locator('#cdhThemeSlot').evaluate(node=>{const fold=node.closest('details');if(fold)fold.open=true;});
        await page.locator(`#cdhThemeSlot [data-theme-mode="${mode}"]`).click();
        await page.locator('#cdhThemeSlot').evaluate(node=>{const fold=node.closest('details');if(fold)fold.open=false;});
        const geometry=await page.locator(services).evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,width:b.width,height:b.height};}));
        assert.ok(geometry.every(b=>b.height>=44&&b.width>=44),'touch targets at least 44px');
        assert.ok(geometry[0].x>=0&&geometry[0].right<=width,'first start card fully inside viewport');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'the rail scrolls inside itself, not the page');
        // 2026-10-13: 라이트·다크 모두 연이 하나다(네오 히어로 그림 제거).
        assert.equal(await page.locator('.yh-hero [data-home-yeoni]').isVisible(),true);
        assert.equal(await page.locator('.yh-hero [data-character="neo"], .yh-hero [data-home-neo]').count(),0);
      }
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.documentElement.classList.contains('neo-mode'));
      assert.equal(await page.locator('.yh-hero [data-home-yeoni]').isVisible(),true,'saved dark mode keeps Yeoni');
      const tarot=page.locator(services+'[data-cd-service-id="tarot"]');
      await tarot.scrollIntoViewIfNeeded();await tarot.focus();await page.keyboard.press('Enter');
      // R4-3(2026-11-21 승인): 홈 타로 진입은 /tarot/mingri/ 랜딩의 무료 세 장으로 간다(js/destiny-profile.js cdHomeTarotEntry).
      await page.waitForURL(/\/tarot\/mingri\/?(?:[?#]|$)/);
      assert.equal(await page.locator('#tarotModalOverlay').isVisible().catch(()=>false),false,'home tarot entry does not open a card-draw modal over the home');
      results.push({width,modePersistence:true,methods:true,tarotEntry:true});
      await page.close();
    }
    // 자미두수·숙요·점성술·베딕은 홈 아이콘이 아니라 "모든 운세 보기" 목록에서 연다(verify-home-funnel 이 그 흐름을 잰다).
    for(const target of [{id:'saju'}]) {
      const page=await pageFor();
      if(target.id!=='saju')await page.evaluate(async p=>{await window.__cdEnsureDestinyProfileLoaded();const s=window.DestinyProfileManager.storage;s.save([p]);s.setCurrent(p.id);await window.__cdEnsureBirthModalDepsLoaded();},profile);
      await page.locator(`#cdQuickServices [data-cd-service-id="${target.id}"]`).click();
      if(target.id==='saju')await page.locator('#destinyCardForm #nameInput').waitFor({state:'visible'});
      else if(target.id==='vedic'){await page.waitForURL(/\/vedic-astrology(?:\.html)?(?:[?#]|$)/);await page.locator('#vedicConsultation').waitFor({state:'visible',timeout:30000});}
      else await page.locator('#'+target.overlay).waitFor({state:'visible',timeout:30000});
      results.push({action:target.id,opened:true});await page.close();
    }
    fs.mkdirSync('build-cache/home-art',{recursive:true});fs.writeFileSync('build-cache/home-art/interactions.json',JSON.stringify(results,null,2));
    console.log('[illustrated-home] PASS '+JSON.stringify(results));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
