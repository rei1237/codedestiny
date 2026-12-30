import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {listHomeCatalog} from '../../lib/catalog/product-catalog.mjs';
import {storyPrompts} from '../../lib/marketing/story-prompts.mjs';
import {directPrompts} from '../../lib/marketing/direct-detail.mjs';
import {masterEpisodes} from '../../lib/brand/master-episodes.mjs';
import {storyPriceKey} from '../../app/consultations/[slug]/story-edits.mjs';
import {consultationStories,storyBenefits,consultationDetails,detailThemes} from '../../lib/brand/consultation-stories.mjs';
import samples from '../../lib/marketing/result-samples.json' with {type:'json'};

// Check the actual vertical reader before hydration. Its cover, dialogue and
// service link must remain usable in a browser that hasn't run client scripts.
const require=createRequire(import.meta.url);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const love=consultationDetails['love-secret'];

test('each master episode delivers its cover, labelled panels, HTML dialogue and consultation link on the server',async()=>{
 const bundle=await build({
  entryPoints:['app/components/webtoon/MasterEpisode.tsx'],bundle:true,platform:'node',format:'cjs',
  write:false,jsx:'automatic',loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','next/image'],
 });
 const mod={exports:{}};
 // esbuild treats this ESM entry as a Node import. Use Next's actual default export.
 const load=id=>id==='next/image'?require(id).default:require(id);
 new Function('require','module','exports',bundle.outputFiles[0].text)(load,mod,mod.exports);
 const MasterEpisode=mod.exports.default;
 const clean=value=>value.replace(/[\s\u200b]+/g,'');
 for(const [id,episode] of Object.entries(masterEpisodes)){
  const anchor=id==='heukwol'?'heukwol-story':'story',startHref=id==='heukwol'?'#heukwol-profile':'/test/'+id+'/';
  const direct=directPrompts[id];
  const detailPrompt=storyPrompts[id] || (direct && [direct.concern,direct.reason,'상담 시작하기']);
  if(detailPrompt){
   const detail=JSDOM.fragment(renderToStaticMarkup(React.createElement(MasterEpisode,{id,startHref,primary:true,detailPrompt})));
   const one=key=>{
    const fields=detail.querySelectorAll('[data-cd-copy="'+key+'"]');
    assert.equal(fields.length,1,key);
    return fields[0];
   };
   const head=one('detail.'+id+'.concern');
   assert.equal(detail.querySelectorAll('h1').length,1,id);
   assert.equal(head,detail.querySelector('header h1'),id);
   assert.equal(head.textContent,detailPrompt[0],id);
   assert.equal(one('episode.'+id+'.name').textContent,episode.name,id);
   assert.equal(one('episode.'+id+'.summary').textContent,episode.summary,id);
   assert.equal(one('detail.'+id+'.reason').textContent,detailPrompt[1],id);
  }
  const html=renderToStaticMarkup(React.createElement(MasterEpisode,{
   id,startHref,primary:true,eager:true,...(id==='heukwol'?{anchor}:{}),
  }));
  const dom=new JSDOM(html);
  try {
   const root=dom.window.document.getElementById(anchor);
   assert.equal(root.dataset.episode,id);
   assert.equal(root.querySelector('h1').textContent,episode.name);
   const cover=root.querySelector('header img');
   assert.equal(cover.getAttribute('src'),episode.cover.src);
   assert.equal(cover.alt,episode.cover.alt);
   const reader=root.querySelector('[data-reading-comic="'+id+'"] ol');
   assert.equal(reader.getAttribute('aria-label'),episode.title);
   const intro=reader.closest('details');
   assert.ok(intro && !intro.open,id+' introduction is optional');
   assert.ok(root.querySelector('#detail-receive').compareDocumentPosition(intro) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING,id+' outline before comic');
   const cuts=[...reader.querySelectorAll('figure')];
   assert.equal(cuts.length,episode.cuts.length,id);
   for(const [index,frame] of cuts.entries()){
    const source=episode.cuts[index],img=frame.querySelector('img');
    assert.equal(img.getAttribute('src'),source.src);
    assert.equal(img.getAttribute('loading'),'lazy');
    assert.equal(img.alt,source.alt);
    assert.deepEqual([img.width,img.height],[source.w,source.h]);
    for(const line of source.lines){
     const dialogue=clean(frame.querySelector('figcaption').textContent);
     if(line.speaker)assert.ok(dialogue.includes(clean(line.speaker)),id+' speaker '+index);
     assert.ok(dialogue.includes(clean(line.text)),id+' dialogue '+index);
    }
   }
   if(id.startsWith('basic-')){
    const links=[...reader.querySelectorAll('[id^="chapter-"]')].map(el=>el.id);
    assert.deepEqual(links,['chapter-1','chapter-2','chapter-3','chapter-4'],id);
   }
   assert.equal(root.querySelector('a').getAttribute('href'),startHref);
   assert.ok(root.querySelector('a').textContent.includes('상담 시작하기'));
   assert.equal(root.querySelector('[aria-roledescription="carousel"]'),null);
  }finally{dom.window.close();}
 }
});

test('love-secret detail uses the copy deck headline and only public sources',()=>{
 assert.equal(love.headline,'그 사람과 나, 다가갈 때를 읽어요');
 assert.equal(love.benefitNotes.length,storyBenefits['love-secret'].length);
 const sample=samples.find(item=>item.id===love.preview.sample);
 for(const index of [love.preview.shown,...love.preview.blurred])assert.ok(sample.guide.examples[index]?.text,'public example '+index);
 assert.deepEqual(love.faq.map(item=>item.q),['상담은 어떻게 진행되나요?','결과는 어디서 다시 보나요?','이용권으로도 볼 수 있나요?']);
 assert.ok(existsSync('app/records/page.tsx'));
 const copy=JSON.stringify(love);
 assert.doesNotMatch(copy,/적중|반드시|100%|무조건|코인/);
 assert.doesNotMatch(copy,/\d{1,3},\d{3}원/,'prices come from the registry, not the copy');
});

// 5b(2026-12-15): 신년운세·인생의 책도 같은 템플릿이다. 제목은 카피 덱, 색은 담당 마스터의 세계, 대사는 짧게, 근거는 실제 상품 구성.
const FLAGSHIP_5B={
 'new-year':{headline:'{targetYear}년, 열두 달을 한 장씩 넘겨 봐요',theme:'neo-moon',readers:['neoNewYear'],review:'new-year',
  // 받는 것·대사가 기대는 실제 구성: 월별 장과 연도 선택.
  grounds:[['worker/routes/new-year-ai.js','label: "1월~12월 월별 흐름"'],['app/new-year-ai-consultation/NewYearAiClient.tsx','[currentYear, currentYear + 1].map']]},
 'life-book':{headline:'일, 사랑, 돈. 내 인생을 한 권으로 읽어요',theme:'yun-moon',readers:['yunLifeBook'],review:'life-book',
  // "열 개의 장"·깊은 판독 4편·출생시간 모름은 실제 생성 계약에 기댄다.
  grounds:[['worker/routes/life-book-ai.js','LIFE_BOOK_EXPECTED_CHAPTER_COUNT = 10'],['worker/routes/life-book-ai.js','"대운으로 보는 인생의 큰 장면"'],['worker/routes/life-book-ai.js','title: "대운과 세운이 비추는 선택의 시기"'],['app/life-book-ai/LifeBookAiClient.tsx','birthTimeUnknownLabel: "출생시간 모름"']]},
};
for(const [slug,want] of Object.entries(FLAGSHIP_5B)){
 test(`${slug} detail uses the copy deck headline, its master's world colours, and only public sources`,()=>{
  const detail=consultationDetails[slug];
  assert.equal(detail.headline,want.headline);
  assert.equal(detail.theme,want.theme);
  assert.equal(detailThemes[want.theme].scheme,'dark');
  assert.notEqual(detail.theme,love.theme,'not the love-secret garden');
  assert.equal(detail.benefitNotes.length,storyBenefits[slug].length);
  const sample=samples.find(item=>item.id===detail.preview.sample);
  assert.equal(sample.id,slug);
  for(const index of [detail.preview.shown,...detail.preview.blurred])assert.ok(sample.guide.examples[index]?.text,'public example '+index);
  const profiles=readFileSync('components/fortune/master-profiles.ts','utf8');
  assert.deepEqual(detail.readers,want.readers);
  for(const key of detail.readers)assert.match(profiles,new RegExp(`\\n  ${key}: \\{`),key);
  for(const [key,art] of Object.entries(detail.readerPortraits||{})){
   assert.ok(detail.readers.includes(key),key);
   for(const src of [art.src,...(art.srcSet||'').split(',').map(part=>part.trim().split(' ')[0]).filter(Boolean)])assert.ok(existsSync('public'+src),src);
  }
  assert.equal(detail.reviewProductId,want.review);
  assert.match(readFileSync('worker/lib/review-product-catalog.js','utf8'),new RegExp(`productId: "${want.review}"`));
  assert.equal(detail.faq.length,3);
  assert.ok(detail.faq.some(item=>item.a.includes('{passTier}')),'pass answer is filled from the pass table');
  for(const [file,needle] of want.grounds)assert.ok(readFileSync(file,'utf8').includes(needle),`${file} still has ${needle}`);
  const copy=JSON.stringify(detail);
  assert.doesNotMatch(copy,/적중|반드시|100%|무조건|코인|확실히|틀림없/);
  assert.doesNotMatch(copy,/\d{1,3},\d{3}원/,'prices come from the registry, not the copy');
 });
}

test('detail themes only point at existing fixed tokens, and every other story keeps the default look',()=>{
 const tokens=readFileSync('styles/theme-tokens.css','utf8');
 for(const [id,theme] of Object.entries(detailThemes)){
  for(const [key,value] of Object.entries(theme)){
   if(key==='scheme'){assert.match(value,/^(light|dark)$/);continue;}
   const name=value.match(/^var\((--cd-[a-z0-9-]+)\)$/)?.[1];
   assert.ok(name,`${id}.${key} must be a token reference`);
   assert.ok(tokens.includes(name+':'),`${name} exists`);
   assert.equal(tokens.split(name+':').length-1,1,`${name} is declared once, so neo mode cannot flip it`);
  }
 }
 for(const [slug,detail] of Object.entries(consultationDetails)){assert.ok(consultationStories[slug],slug);if(detail.theme)assert.ok(detailThemes[detail.theme],slug);}
 assert.equal(Object.keys(consultationStories).length,13,'no story removed');
 const page=readFileSync('app/consultations/[slug]/page.tsx','utf8');
 assert.match(page,/<MasterEpisode id=\{slug\}/,'shelf links open the shared vertical story');
 assert.match(page,/robots:\{index:false,follow:false\}/);
 assert.ok(page.includes('storyPriceKey(slug,service.featureKey)') && page.includes('consultationPriceFacts(priceKey)'),'detail reads the shared price helper');
 assert.equal(storyPriceKey('sukuyo-compat','sukuyo-compatibility-ai-consultation'),'sukuyo-compatibility-ai');
 assert.equal(storyPriceKey('new-year','original'),'original');
 assert.ok(readFileSync('lib/payment/consultation-price-facts.ts','utf8').includes('resolveServerFeaturePricing({ featureKey })'),'which reads the payment registry');
});

// FAQ 상자 테두리(2026-12-15): 강한 선 토큰을 카드색에 80% 섞은 색이 카드(안)·종이(밖) 양쪽에 3:1 이상이어야 한다.
test('FAQ border mixes the strong line token and keeps 3:1 against sheet and paper on every flagship theme',()=>{
 const css=readFileSync('app/consultations/[slug]/story.module.css','utf8');
 const share=Number(css.match(/\.faq details\{border:1px solid color-mix\(in srgb,var\(--dt-line-strong\) (\d+)%,var\(--dt-sheet\)\)/)?.[1]);
 assert.ok(share>0,'FAQ border uses the strong line token');
 const tokens=readFileSync('styles/theme-tokens.css','utf8');
 const hexOf=ref=>{const name=ref.match(/var\((--cd-[a-z0-9-]+)\)/)[1];const value=tokens.match(new RegExp(name+':\\s*(#[0-9a-f]{6})','i'))?.[1];assert.ok(value,name+' is a hex token');return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));};
 const lum=rgb=>rgb.map(c=>{c/=255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0);
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+0.05)/(y+0.05);};
 for(const [id,theme] of Object.entries(detailThemes)){
  const strong=hexOf(theme.lineStrong),sheet=hexOf(theme.sheet),paper=hexOf(theme.paper);
  const border=strong.map((c,i)=>c*share/100+sheet[i]*(1-share/100));
  assert.ok(ratio(border,sheet)>=3,`${id} border vs sheet ${ratio(border,sheet).toFixed(2)}`);
  assert.ok(ratio(border,paper)>=3,`${id} border vs paper ${ratio(border,paper).toFixed(2)}`);
 }
});

test('product guides carry only public examples and matching topics, leaving checkout data to the catalog',async()=>{
 const bundle=await build({
  entryPoints:['app/consultations/[slug]/_flow-v2/product-guide.ts'],bundle:true,platform:'node',format:'cjs',write:false,
 });
 const mod={exports:{}};
 new Function('require','module','exports',bundle.outputFiles[0].text)(require,mod,mod.exports);
 const {productGuide,FLOW_V2_EPISODES,previewCutNumbers}=mod.exports;
 // 가격 옆 숫자의 원본. fusion-followup.js 는 DB·모델을 불러오므로 import 하지 않고 상수 줄만 읽는다.
 const {LOVE_SECRET_AI_COMPAT_GROUPS}=await import('../../worker/lib/love-secret-ai-prompt.js');
 const {MASTER_LOVE_CODEX_CHAPTERS}=await import('../../worker/lib/master-love-codex-prompt.mjs');
 const {TEA_FOLLOW_UP_LIMIT}=await import('../../worker/lib/fortune-tea-follow-up-contract.js');
 const {NEO_REFINEMENT_LIMIT}=await import('../../worker/lib/neo-refinement-contract.js');
 const fusionLimit=Number(readFileSync('worker/lib/fusion-followup.js','utf8').match(/FUSION_FOLLOWUP_LIMIT = (\d+);/)?.[1]);
 const facts={'love-now':{chapters:LOVE_SECRET_AI_COMPAT_GROUPS.reduce((n,group)=>n+group.sections.length,0)},'love-pattern':{chapters:MASTER_LOVE_CODEX_CHAPTERS.length},
  'tarot-three':{followUps:TEA_FOLLOW_UP_LIMIT},'six-arts-fusion':{followUps:fusionLimit},'neo-direct-strategy':{checkIns:NEO_REFINEMENT_LIMIT}};
 const {resolveReviewProductByFeatureKey}=await import('../../worker/lib/review-product-catalog.js');
 const {items}=JSON.parse(readFileSync('lib/marketing/feature-visual-details.generated.json','utf8'));
 const coverOwners=new Map();
 for(const item of listHomeCatalog()){
  const guide=productGuide(item);
  assert.ok(guide.image && existsSync('public'+guide.image),item.id+' cover');
  const digest=createHash('sha256').update(readFileSync('public'+guide.image)).digest('hex');
  assert.ok(!coverOwners.has(digest),item.id+' shares a cover with '+coverOwners.get(digest));
  coverOwners.set(digest,item.id);
  assert.ok(Object.keys(guide).every(k=>['image','imageSrcSet','topics','sample','episode','reviewProductId','facts'].includes(k)),item.id);
  // 받는 것 숫자는 워커 정의와 같아야 하고, 장 수는 작성된 상세 목차와도 같아야 한다(어긋나면 받지 못할 것을 약속한다).
  assert.deepEqual(guide.facts,facts[item.id],item.id+' facts');
  const outline=Object.values(items).flatMap(entry=>entry.crafted||[]).find(card=>card.featureKey===item.legacy.productId);
  if(guide.facts?.chapters)assert.equal(outline?.chapters?.length,guide.facts.chapters,item.id+' written outline');
  for(const row of (guide.imageSrcSet||'').split(',').filter(Boolean)){const [src,w]=row.trim().split(' ');assert.ok(existsSync('public'+src)&&/^\d+w$/.test(w),item.id+' srcset '+row);}
  // 후기 상품은 워커 판정과 같아야 한다(값으로 둔 표가 어긋나면 다른 상품 후기를 보여 준다).
  assert.equal(guide.reviewProductId,resolveReviewProductByFeatureKey(item.legacy.productId)?.productId,item.id+' review product');
  const episodeId=FLOW_V2_EPISODES[item.id];
  if(episodeId){
   assert.equal(guide.episode?.id,episodeId,item.id);
   const episode=masterEpisodes[episodeId];
   assert.ok(guide.episode.cuts.length>=4&&guide.episode.cuts.length<=6,item.id+' shows 4-6 cuts');
   assert.equal(guide.episode.cuts[0].src,episode.cuts[0].src,'starts at the first cut');
   assert.equal(guide.episode.cuts.at(-1).src,episode.cuts.at(-1).src,'ends at the last cut');
   for(const cut of guide.episode.cuts)assert.ok(existsSync('public'+cut.src.split('?')[0])&&cut.lines.length,item.id+' '+cut.src);
  }else assert.equal(guide.episode,undefined,item.id);

  const source=Object.values(items).find(entry=>entry.verification==='verified'&&entry.featureKey===item.legacy.productId);
  if(source?.sample)assert.equal(guide.sample?.text,source.sample.text,item.id);
  if(guide.topics)assert.equal(new Set(guide.topics).size,guide.topics.length,item.id);
  if(item.id==='compatibility'||item.id==='tarot-three')assert.equal(guide.topics,undefined,item.id);
  if(item.id==='year-caution')assert.deepEqual(guide.topics,masterEpisodes.heukwol.points.map(p=>p.title));
 }
 for(const id of Object.keys(FLOW_V2_EPISODES))assert.ok(listHomeCatalog().some(item=>item.id===id),id+' is a home product');
 assert.deepEqual(previewCutNumbers(10,[1,5,10]),[1,5,7,10]);
 assert.deepEqual(previewCutNumbers(16,[5,8,12]),[1,5,8,12,16]);
 assert.deepEqual(previewCutNumbers(12,[2,3,4,5,6,7,8]),[1,2,3,4,5,12]);
});
