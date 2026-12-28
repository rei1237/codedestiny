import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';

test('SEO shells interpolate registry prices and attribute variables before JavaScript runs',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cd-locale-vars-'));
 try{
  mkdirSync(join(dir,'public/i18n'),{recursive:true});
  for(const [route,file] of [['en','en'],['ja','ja'],['zh','zh-cn'],['zh-tw','zh-tw']]){
   mkdirSync(join(dir,'dist',route),{recursive:true});
   writeFileSync(join(dir,'public/i18n',file+'.json'),JSON.stringify({price:'KRW {amount}',label:'Pay {amount}',name:'Pass',product:'Buy {product}'}));
   writeFileSync(join(dir,'dist',route,'index.html'),`<b data-cd-trans="price" data-cd-vars='{"amount":"9,000"}'>9,000원</b><span data-cd-trans="price" data-cd-vars="{&quot;amount&quot;:&quot;15,000&quot;}">15,000원</span><button aria-label="결제" data-cd-trans-attr="aria-label:label" data-cd-vars='{"amount":"9,000"}'>Pay</button><p data-cd-trans="product" data-cd-vars='{"product":"@name"}'>이용권</p>`);
  }
  execFileSync(process.execPath,[resolve('scripts/prerender-locale-shell-translations.mjs')],{cwd:dir,stdio:'pipe'});
  for(const route of ['en','ja','zh','zh-tw']){
   const html=readFileSync(join(dir,'dist',route,'index.html'),'utf8');
   assert.match(html,/>KRW 9,000<\/b>/);assert.match(html,/>KRW 15,000<\/span>/);
   assert.match(html,/aria-label="Pay 9,000"/);assert.match(html,/>Buy Pass<\/p>/);
   assert.match(html,/data-cd-origin-text="9,000원"/);assert.doesNotMatch(html,/\{amount\}|\{product\}/);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('all four published shells prerender without duplicate markers or unresolved registry prices',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cd-locale-full-'));
 try{
  mkdirSync(join(dir,'public/i18n'),{recursive:true});
  for(const [route,file] of [['en','en'],['ja','ja'],['zh','zh-cn'],['zh-tw','zh-tw']]){
   mkdirSync(join(dir,'dist',route),{recursive:true});
   writeFileSync(join(dir,'public/i18n',file+'.json'),readFileSync('public/i18n/'+file+'.json'));
   // FLOW_V2 on: the home grid is prerendered from the catalog namespace dictionary.
   mkdirSync(join(dir,'public/i18n',file),{recursive:true});
   for(const name of ['catalog.json','concept.json'])writeFileSync(join(dir,'public/i18n',file,name),readFileSync('public/i18n/'+file+'/'+name));
   writeFileSync(join(dir,'dist',route,'index.html'),readFileSync('public/'+route+'/index.html'));
  }
  execFileSync(process.execPath,[resolve('scripts/prerender-locale-shell-translations.mjs')],{cwd:dir,stdio:'pipe'});
  for(const route of ['en','ja','zh','zh-tw']){
   const html=readFileSync(join(dir,'dist',route,'index.html'),'utf8');
   const prices=[...html.matchAll(/data-cd-trans="home\.overseasCopy\.(?:krwAmount|passPerLimit|passTotal)"[^>]*>([^<]+)</g)].map(match=>match[1]);
   assert.ok(prices.length>=4,route+': consultation prices remain localized after the home pass comparison is removed');
   for(const price of prices)assert.doesNotMatch(price,/\{amount\}|원/,route+': '+price);
   const grid=html.match(/<section class="gk-home-band" id="flowV2Home"[\s\S]*?<\/section>/)?.[0]||'';
   assert.equal((grid.match(/<a class="gk-card"/g)||[]).length,62,route+': FLOW_V2 grid ships 12 products + 50 fortunes');
   // 덧붙인 운세 카드(#flowV2HomeMore)의 이름도 home.svcName.* 키로 프리렌더된다. 설명·가격 줄은 기존 #homeServices 카드와 같은 런타임 번역이라 제목만 본다.
   const moreTitles=[...(grid.match(/<ul class="gk-grid gk-flow-v2__more"[\s\S]*?<\/ul>/)?.[0]||'').matchAll(/<span class="gk-card__title">([\s\S]*?)<\/span><\/span>|<span class="gk-card__title">([^<]*)<\/span>/g)].map(match=>(match[1]??match[2]).replace(/<[^>]*>/g,''));
   assert.equal(moreTitles.length,50,route+': every added fortune card has a title');
   for(const title of moreTitles)assert.doesNotMatch(title,/[가-힣]/,route+': added fortune card name is prerendered in the locale: '+title);
   const gridText=grid.replace(/<ul class="gk-grid gk-flow-v2__more"[\s\S]*?<\/ul>/,' ').replace(/<[^>]*>/g,' ');
   assert.doesNotMatch(gridText,/[가-힣]/,route+': FLOW_V2 grid text is prerendered in the locale');
   const shelf=html.match(/<section[^>]*id="questionShelf"[\s\S]*?<\/section>/)?.[0]||'';
   assert.ok(shelf.includes('data-catalog-key="concept.'),route+': the question shelf is keyed to the concept dictionary');
   assert.doesNotMatch(shelf.replace(/<[^>]*>/g,' '),/[가-힣]/,route+': question shelf text is prerendered in the locale');
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
