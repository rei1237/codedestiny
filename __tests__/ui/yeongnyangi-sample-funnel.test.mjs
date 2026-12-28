import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {build} from 'esbuild';

const bundled=await build({entryPoints:['app/yeongnyangi/_components/SampleExposure.tsx'],bundle:true,write:false,format:'cjs',platform:'node',external:['react','@/lib/analytics']});
test('sample exposure fires only when visible, once, with no input or URL data',()=>{
 let effect,observe,callback,disconnected=0;
 const events=[];
 const heading={};
 const context={exports:{},require:id=>id==='react'?{useEffect:fn=>{effect=fn;}}:{trackEvent:(...args)=>events.push(args)},window:{IntersectionObserver:true},document:{getElementById:()=>({querySelector:()=>heading})},IntersectionObserver:class{constructor(fn){callback=fn;}observe(node){observe=node;}disconnect(){disconnected++;}}};
 context.module={exports:{}};
 vm.runInNewContext(bundled.outputFiles[0].text,context);
 context.module.exports.default({targetId:'example',itemId:'yeongnyangi-saju-mackerel',contentId:'mackerel-question-v1'});
 const cleanup=effect();
 assert.equal(observe,heading);
 callback([{isIntersecting:false}]);assert.equal(events.length,0);
 callback([{isIntersecting:true}]);callback([{isIntersecting:true}]);
 assert.equal(events.length,1);
 assert.equal(events[0][0],'sample_view');
 assert.deepEqual(JSON.parse(JSON.stringify(events[0][1])),{service:'yeongnyangi',item_id:'yeongnyangi-saju-mackerel',sample_type:'editorial',content_id:'mackerel-question-v1',locale:'ko'});
 cleanup();assert.equal(disconnected,2);
});

test('hero and hub read mackerel facts from the catalog and explain which flow has how many chapters',()=>{
 const hero=readFileSync('app/yeongnyangi/_components/NightHero.tsx','utf8');
 assert.match(hero,/const starter=products\.find\(product=>product\.id==='saju_mackerel'\)!/);
 assert.match(hero,/질문 상담 \{starter\.priceKRW\.toLocaleString\('ko-KR'\)\}원부터/);
 // 2026-12-15 D3 A안: 고등어 한 줄 요약(「상담 가격 보기」)은 「상담 크기 고르기」 표로 합쳤다 — 고등어 행·생선 단위 풀이도 같은 카탈로그 행에서 읽는다.
 const block=readFileSync('app/yeongnyangi/_components/FishSizeChooser.tsx','utf8');
 assert.match(block,/const smallest=fishRows\[0\]/);
 assert.match(block,/\{row\.chapters\}챕터/);
 assert.match(block,/\$\{row\.followups\}회/);
 const hub=readFileSync('app/yeongnyangi/1000-won-fortune/page.tsx','utf8');
 assert.match(hub,/새 질문으로 시작하는 사주 고등어 상담은 \{EXPANDED_CHAPTERS\.mackerel\}개 챕터/);
 assert.match(hub,/새 한국어 질문으로 시작하면 같은 \{PRICE\}에 \{EXPANDED_CHAPTERS\.mackerel\}개 챕터/);
 assert.match(readFileSync('public/llms.txt','utf8'),/영냥이 상담 가격과 챕터 범위: https:\/\/code-destiny\.com\/yeongnyangi\/#yn-prices/);
});

test('landing Offer is the mackerel server price and all six systems share it',async()=>{
 const page=readFileSync('app/yeongnyangi/page.tsx','utf8');
 assert.ok(page.includes('buildKrwOffer("yeongnyangi-saju-mackerel",PATH)'));
 assert.doesNotMatch(page,/aggregateRating|reviewCount|ratingValue/);
 const {getBillingFeaturePricing}=await import('../../worker/lib/billing-feature-registry.js');
 const result=await build({stdin:{contents:"export {products} from './worker/yeongnyangi/payments/catalog';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'cjs',platform:'node'});
 const sandbox={exports:{},module:{exports:{}}};sandbox.module.exports=sandbox.exports;
 vm.runInNewContext(result.outputFiles[0].text,sandbox);
 const mackerels=sandbox.module.exports.products.filter(p=>p.readingKind==='single'&&p.fishId==='mackerel');
 assert.equal(mackerels.length,6);
 const amount=getBillingFeaturePricing({featureKey:'yeongnyangi-saju-mackerel'}).pricing.amountKRW;
 for(const product of mackerels){
  assert.equal(product.priceKRW,amount,product.id);
  assert.equal(getBillingFeaturePricing({featureKey:product.cdFeatureKey}).pricing.amountKRW,amount,product.cdFeatureKey);
 }
});

test('question CTA enters the expanded mackerel question flow and sample precedes long comparison',async()=>{
 const page=readFileSync('app/yeongnyangi/1000-won-fortune/page.tsx','utf8');
 const href=page.match(/const QUESTION_HREF='([^']+)'/)[1];
 const params=new URL(href,'https://code-destiny.com').searchParams;
 const result=await build({stdin:{contents:"export {products} from './worker/yeongnyangi/payments/catalog';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'cjs',platform:'node'});
 const sandbox={exports:{},module:{exports:{}}};sandbox.module.exports=sandbox.exports;
 vm.runInNewContext(result.outputFiles[0].text,sandbox);
 const {products}=sandbox.module.exports;
 const product=products.find(p=>p.domain===params.get('domain')&&p.fishId===params.get('fish')&&p.readingKind==='single');
 assert.equal(product.priceKRW,10000);assert.equal(params.get('flow'),'question');assert.equal(params.has('consultationKind'),false);
 assert.match(page,/contentId="mackerel-question-v1"/);
 const componentDir='app/yeongnyangi/_components/';
 const guide=readFileSync(componentDir+'YeongnyangiGuide.tsx','utf8');
 assert.match(guide,/<YeongnyangiSampleMenu samples=\{readingSamples\} tarotFeature=\{single\('tarot','salmon'\)\.cdFeatureKey\}/);
 const samples=readFileSync(componentDir+'yeongnyangi-examples.ts','utf8');
 assert.match(samples,/\['tarot',/);
 const menu=readFileSync(componentDir+'YeongnyangiSampleMenu.tsx','utf8');
 assert.match(menu,/sample\.key==='tarot'&&sample\.kind==='result'\?<YeongnyangiExampleToon question=\{sample\.question\} visual=\{sample\.visual\} visualAlt=\{sample\.visualAlt\} excerpts=\{sample\.excerpts\}/);
 assert.doesNotMatch(menu,/<YeongnyangiExampleToon \{\.\.\.sample\}/, 'React key stays on the sample panel');
 assert.match(menu,/<SampleExposure targetId=\{id\('panel',0\)\} itemId=\{tarotFeature\} contentId="tarot-salmon-question-v1"/);
 assert.ok(page.indexOf('id="example"')<page.indexOf('id="systems"'));
 assert.match(page,/실제 고객 데이터나 AI가 생성한 상담 원문이 아니/);
});
