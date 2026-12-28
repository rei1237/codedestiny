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
   // The home worry tiles are prerendered from the explore namespace dictionary, the question shelf from concept.
   mkdirSync(join(dir,'public/i18n',file),{recursive:true});
   for(const name of ['catalog.json','concept.json','explore.json'])writeFileSync(join(dir,'public/i18n',file,name),readFileSync('public/i18n/'+file+'/'+name));
   writeFileSync(join(dir,'dist',route,'index.html'),readFileSync('public/'+route+'/index.html'));
  }
  execFileSync(process.execPath,[resolve('scripts/prerender-locale-shell-translations.mjs')],{cwd:dir,stdio:'pipe'});
  for(const route of ['en','ja','zh','zh-tw']){
   const html=readFileSync(join(dir,'dist',route,'index.html'),'utf8');
   const prices=[...html.matchAll(/data-cd-trans="home\.overseasCopy\.(?:krwAmount|passPerLimit|passTotal)"[^>]*>([^<]+)</g)].map(match=>match[1]);
   assert.ok(prices.length>=4,route+': consultation prices remain localized after the home pass comparison is removed');
   for(const price of prices)assert.doesNotMatch(price,/\{amount\}|원/,route+': '+price);
   const worries=html.match(/<nav class="gk-home-band gk-home-worries"[\s\S]*?<\/nav>/)?.[0]||'';
   assert.equal((worries.match(/<a class="gk-home-worries__tile"/g)||[]).length,8,route+': eight worry tiles');
   const labels=[...worries.matchAll(/data-catalog-key="explore\.worry\.[^"]+"[^>]*>([^<]*)</g)].map(match=>match[1]);
   assert.equal(labels.length,8,route+': every worry tile has a label');
   for(const label of labels)assert.ok(label.trim()&&!/[가-힣]/.test(label),route+': worry label is prerendered in the locale: '+label);
   const hubs=html.match(/<nav class="gk-home-hubs"[\s\S]*?<\/nav>/)?.[0]||'';
   assert.equal((hubs.match(/<a class="gk-home-hubs__card"/g)||[]).length,9,route+': nine hub cards');
   for(const [name,part] of [['worry tiles',worries],['hub cards',hubs]])assert.doesNotMatch(part.replace(/<[^>]*>/g,' '),/[가-힣]/,route+': '+name+' are prerendered in the locale');
   const shelf=html.match(/<section[^>]*id="questionShelf"[\s\S]*?<\/section>/)?.[0]||'';
   assert.ok(shelf.includes('data-catalog-key="concept.'),route+': the question shelf is keyed to the concept dictionary');
   assert.doesNotMatch(shelf.replace(/<[^>]*>/g,' '),/[가-힣]/,route+': question shelf text is prerendered in the locale');
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
