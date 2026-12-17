import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import sharp from 'sharp';
import {consultationStories,storyBenefits,consultationDetails,detailThemes} from '../../lib/brand/consultation-stories.mjs';
import samples from '../../lib/marketing/result-samples.json' with {type:'json'};

// 상세 화면 D4 템플릿(2026-12-15): 웹툰 훅 캐러셀은 JS 없이도 넘겨 보는 목록이고, 연애 비책 데이터는 공개 근거만 쓴다.
const require=createRequire(import.meta.url),Module=require('node:module');
const CAROUSEL='app/consultations/[slug]/HookCarousel.tsx';
let loaded;
async function load(){
 if(loaded)return loaded;
 const bundle=await build({stdin:{contents:`export {default} from './${CAROUSEL}';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','react-dom']});
 const mod=new Module(path.resolve('consultation-detail-tests.cjs'));mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(bundle.outputFiles[0].text,mod.id);
 return loaded=mod.exports.default;
}
async function renderCarousel(slides){
 const HookCarousel=await load();
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 return new JSDOM(renderToStaticMarkup(React.createElement(HookCarousel,{label:'연애 비책 웹툰',slides}))).window.document;
}
const love=consultationDetails['love-secret'];
const slidesOf=detail=>detail.hook.map(cut=>({...cut,width:720,height:900}));

test('server markup is a labelled carousel whose slides scroll without JS and read "n / total"',async()=>{
 const doc=await renderCarousel(slidesOf(love));
 const root=doc.querySelector('[aria-roledescription="carousel"]');
 assert.equal(root.getAttribute('role'),'region');
 assert.equal(root.getAttribute('aria-label'),'연애 비책 웹툰');
 assert.equal(root.getAttribute('data-ready'),'false','controls stay hidden until hydration');
 const track=root.querySelector('[data-carousel-track]');
 assert.equal(track.getAttribute('tabindex'),'0','keyboard can reach the scroll area');
 const slides=[...track.children];
 assert.deepEqual(slides.map(s=>[s.getAttribute('role'),s.getAttribute('aria-roledescription'),s.getAttribute('aria-label')]),[['group','slide','1 / 3'],['group','slide','2 / 3'],['group','slide','3 / 3']]);
 // 첫 컷만 즉시 요청하고 다음 두 컷은 브라우저가 미리 받을 수 있게 크기와 URL을 남긴다.
 assert.deepEqual(slides.map(s=>s.querySelector('img').getAttribute('loading')),['eager','lazy','lazy']);
 for(const slide of slides) {
   const img=slide.querySelector('img');
   assert.ok(img.src && img.width === 720 && img.height === 900);
 }
 assert.deepEqual(slides.map(s=>s.querySelector('img').getAttribute('fetchpriority')),['high','low','low']);
 // 버튼은 JS 전에는 눌러도 아무 일이 없으니 비활성이고, 크기는 44px 이상(CSS)이다.
 for(const sel of ['[data-carousel-prev]','[data-carousel-next]']){const b=root.querySelector(sel);assert.ok(b.hasAttribute('disabled'),sel);assert.ok(b.getAttribute('aria-label'),sel);}
 assert.equal(root.querySelector('[aria-live="polite"]').textContent,'');
 assert.equal(root.querySelectorAll('[data-carousel-dot]').length,3);
 assert.equal(root.querySelector('[data-carousel-dot]').closest('[aria-hidden="true"]')!==null,true);
 // 대사는 그림이 아닌 HTML 글자이고, 화자는 화면 낭독기에 알린다.
 const text=track.textContent.replace(/ /g,' ');
 for(const line of ['읽고 답이 없어…','읽음','급할수록 내 연애 습관부터 봐요.','다가갈 때와 지킬 거리, 둘 다 알려 줄게요.'])assert.ok(text.includes(line),line);
 assert.ok(text.includes('연이: ')&&text.includes('서한비: '));
});

test('carousel source has no autoplay and honours reduced motion; CSS keeps 44px steps and snap',()=>{
 const src=readFileSync(CAROUSEL,'utf8'),css=readFileSync('app/consultations/[slug]/hook-carousel.module.css','utf8');
 assert.doesNotMatch(src,/setInterval|setTimeout|autoplay/i);
 assert.match(src,/prefers-reduced-motion: reduce/);
 assert.match(src,/ArrowLeft/);assert.match(src,/ArrowRight/);
 assert.match(css,/scroll-snap-type:x mandatory/);
 assert.match(css,/\.step\{[^}]*width:44px;height:44px/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\s*\.track\{scroll-behavior:auto\}/);
 assert.doesNotMatch(css,/infinite/);
 const fontSizes=[...css.matchAll(/(?:font-size:|font:\s*\d+\s+)(?:clamp\()?(\d+)px/g)].map(m=>Number(m[1]));
 assert.ok(fontSizes.length&&fontSizes.every(size=>size>=14),'bubble and caption text >= 14px');
});

test('love-secret detail uses the copy deck headline, text-free hook art and only public sources',async()=>{
 assert.equal(love.headline,'그 사람과 나, 다가갈 때를 읽어요');
 assert.equal(love.hook.length,3);
 for(const cut of love.hook){
  const file='public'+cut.src;
  assert.ok(existsSync(file),file);
  const meta=await sharp(file).metadata();
  assert.deepEqual([meta.width,meta.height],[720,900],file);
  assert.ok(statSync(file).size<=125*1024,file+' size');
  for(const b of cut.bubbles){assert.ok(b.x>=0&&b.x<=100&&b.y>=0&&b.y<=100&&(!b.w||b.x+b.w<=100),b.text);}
 }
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
 test(`${slug} detail uses the copy deck headline, its master's world colours, short HTML bubbles and only public sources`,async()=>{
  const detail=consultationDetails[slug];
  assert.equal(detail.headline,want.headline);
  assert.equal(detail.theme,want.theme);
  assert.equal(detailThemes[want.theme].scheme,'dark');
  assert.notEqual(detail.theme,love.theme,'not the love-secret garden');
  assert.equal(detail.hook.length,3);
  for(const cut of detail.hook){
   const file='public'+cut.src;
   assert.ok(cut.src.startsWith(`/images/story-comics/${slug}/hook-`),cut.src);
   assert.ok(existsSync(file),file);
   const meta=await sharp(file).metadata();
   assert.deepEqual([meta.width,meta.height],[720,900],file);
   assert.ok(statSync(file).size<=125*1024,file+' size');
   assert.ok(cut.alt&&cut.bubbles.length,file);
   for(const b of cut.bubbles){
    assert.ok(b.x>=0&&b.x<=100&&b.y>=0&&b.y<=100&&(!b.w||b.x+b.w<=100),b.text);
    assert.ok(b.text.replace(/ /g,' ').length<=22,'bubble <= 22 chars: '+b.text);
   }
  }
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
 assert.match(page,/id="story"/,'shelf links to #story keep working');
 assert.match(page,/robots:\{index:false,follow:false\}/);
 assert.ok(page.includes('consultationPriceFacts(service.featureKey)'),'detail reads the shared price helper');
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
