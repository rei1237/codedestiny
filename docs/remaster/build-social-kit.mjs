// Render approved source artwork into portable 4:5 social cards. No account or external requests.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {consultationWebtoons} from '../../lib/brand/consultation-webtoons.mjs';
import {SAJU_CRYSTAL_WEBTOON_CUTS} from '../../lib/brand/saju-crystal-webtoon.mjs';
import {ELEMENT_LABEL, elementBalanceLine} from '../../lib/free-saju/copy.ts';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const output = path.resolve(process.argv[2] || path.join(repo, '.tmp/remaster-social'));
const edition = process.argv[3] || new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date());
assert.match(edition, /^\d{4}-(0[1-9]|1[0-2])$/);
const month = Number(edition.slice(5));
const year = Number(edition.slice(0, 4));
const cards = [];
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function add(card) {
  const link = new URL(card.route, 'https://code-destiny.com');
  link.searchParams.set('utm_source','instagram');
  link.searchParams.set('utm_medium','organic_social');
  link.searchParams.set('utm_campaign','remaster-'+edition);
  link.searchParams.set('utm_content',card.id);
  cards.push({...card,link:link.href});
}
function panel(cut) {
  return {image:cut.src+'-'+cut.fallback+'.webp',alt:cut.alt};
}
const standard = {series:'달빛 점술방',cta:'영냥이 만나기',route:'/yeongnyangi/',night:true};
add({...standard,id:'yeongnyangi',title:'오늘은 어떤 이야기를\n가져왔어?',body:'마음에 걸리는 장면을 하나만 떠올려 봐. 어디부터 말할지 모르겠으면, 내가 먼저 물어볼게.',image:'/assets/yeongnyangi/original/hero-800.webp',alt:'초승달이 달린 남색 모자를 쓴 흰 고양이 영냥이',contain:true});
add({...standard,id:'yeongnyangi-question',series:'영냥이의 상담 이야기 · 예시',title:'답장을 쓰고\n세 번이나 지웠어.',body:'“뭐라고 보내지?” 영냥이가 물었어. “그 문장을 읽은 사람이 딱 한 가지 알아줬으면 하는 게 뭐야?”',image:'/assets/yeongnyangi/original/night-read.webp',alt:'밤의 점술방에서 책을 읽는 영냥이'});
const newYear=consultationWebtoons['new-year'];
for(const [index,headline,cut] of [[1,'빼곡한 새해 수첩',newYear.cuts[0]],[2,'점검하는 달에도',newYear.cuts[5]],[3,'운영을 정리하는 것도 일입니다',newYear.cuts[6]]]) {
  add({id:'new-year-'+index,series:'네오의 신년운세 · 상담 웹툰',title:headline,body:cut.lines.map(line=>(line.speaker?line.speaker+'  ':'')+line.text).join(' '),...panel(cut),route:'/consultations/new-year/',cta:'신년운세 웹툰 읽기'});
}
const monthCut=newYear.cuts[3];
add({id:'monthly',series:year+'년 '+month+'월 · 월간 운세',title:month+'월의 달력에\n남겨 둘 한 칸',body:'힘을 쏟을 일 하나와 돌아볼 일 하나를 적어 보세요. 한 달의 흐름을 읽을 때 두 일정 사이에 쉴 자리가 보입니다.',...panel(monthCut),route:'/today/',cta:'운세 달력 살펴보기'});
const sampleCounts={wood:2,fire:2,earth:1,metal:1,water:0};
add({id:'saju-result',series:'무료 사주 · 예시 결과',title:'나무와 불이\n함께 앞서는 명식',body:elementBalanceLine(sampleCounts),symbols:'木 火',color:'plum',route:'/saju/free/',cta:'내 사주 결과 보기'});
const elementNotes = {
  wood:['새 일을 펼칠 때','하고 싶은 일이 여럿이라면 오늘 시작할 한 가지를 고르세요. 첫 단계를 작게 잡으면 다음 날에도 이어가기 수월합니다.','leaf'],
  fire:['생각을 말로 꺼낼 때','자리가 끝난 뒤에도 남았으면 하는 문장을 하나 골라 보세요. 말할 기회를 얻었을 때 무엇부터 전할지 또렷해집니다.','rose'],
  earth:['맡은 일을 지킬 때','늘 내가 챙기는 일 하나를 적어 보세요. 혼자 감당하던 몫을 나눠 보면 오래 지키고 싶은 약속이 보입니다.','clay'],
  metal:['선택의 기준을 세울 때','미뤄 둔 결정에 꼭 필요한 조건 두 가지를 적어 보세요. 기준이 분명해지면 다음 사람에게도 이유를 설명할 수 있어요.','ink'],
  water:['상대의 이야기를 들을 때','어떤 말에서 대화 속도가 달라졌나요? 답을 서두르기 전에 그때 들었던 표현을 한 번 되짚어 보세요.','blue'],
};
for(const [key,[title,body,color]] of Object.entries(elementNotes)){
  const item=ELEMENT_LABEL[key];
  add({id:'element-'+key,series:'생활 속 오행 · '+item.name,title,body,symbols:item.hanja,symbolCaption:item.image,color,route:'/saju/five-elements/',cta:'오행의 의미 살펴보기'});
}
const crystal=SAJU_CRYSTAL_WEBTOON_CUTS[8];
add({id:'crystals',series:'연이의 원석 공방',title:'둘 다 마음에 들면,\n어느 돌을 고를까요?',body:'연이가 아마조나이트와 로즈쿼츠를 나란히 놓았습니다. 영냥이는 사주를 읽은 근거와 두 돌이 지닌 상징을 차례로 짚어 줍니다.',...panel(crystal),route:'/saju/crystals/',cta:'원석 공방 이야기 읽기'});
const masters=[
  ['tea','연이','자꾸 생각나는 한마디','못다 한 말을 찻잔 옆에 내려놓으세요. 연이는 당신의 질문을 듣고, 사주와 타로 중 어디부터 살피면 좋을지 함께 골라요.'],
  ['neo','네오','선택 앞에서 멈췄다면','“둘 다 중요하다는 말, 잠깐 접어 두자.” 네오는 약속한 날짜와 지금 쓸 수 있는 힘을 먼저 묻습니다. 오늘 할 일 하나를 정해 보세요.'],
  ['astrology','윤달','내 별자리만으로\n설명되지 않을 때','윤달은 태어난 시각과 장소부터 물어요. 태양과 달, 지평선 위로 떠오르던 별자리를 차례로 보며 마음과 행동의 속도를 읽습니다.'],
  ['ziwei','무성','일이 풀리는 자리를\n다시 읽다','무성은 사람과 돈, 일의 자리가 나뉜 명반을 펼칩니다. 요즘 고민이 닿아 있는 궁과 옆 궁의 관계부터 따라가 보세요.'],
  ['sukuyo-compat','서한비','같은 말이 다르게\n들렸던 두 사람','서한비는 두 사람이 태어날 때 달이 머문 자리를 나란히 놓아요. 서로에게 편안한 거리와 다시 꺼내 볼 약속을 함께 짚습니다.'],
  ['codex','인연의 서 마스터','처음은 달랐는데\n끝은 왜 닮았을까요?','지난 관계에서 되풀이한 선택을 떠올려 보세요. 마스터는 사주와 자미두수에 나타난 기질을 살피며 다음 관계에서 해 볼 질문을 건넵니다.'],
  ['heukwol','흑월','잠깐 멈춰\n다시 살필 자리','불편했던 장면을 하나 골라 보세요. 흑월의 경고에서 먼저 읽는 것은 그때 지나친 신호와 지금 확인할 수 있는 조건입니다.'],
];
for(const [slug,name,title,body] of masters){
  const story=consultationWebtoons[slug], cover=story.cuts.find(cut=>cut.cover);
  const art=slug==='codex'?{image:'/images/master-profiles/master-love-portrait.webp',alt:'검은 머리에 버건디 장식을 한 인연의 서 마스터',position:'center 32%'}:panel(cover);
  add({id:'master-'+slug,series:name+' · '+story.title,title,body,...art,night:['neo','heukwol','astrology'].includes(slug),route:slug==='heukwol'?'/heukwol/#heukwol-story':'/consultations/'+slug+'/',cta:'상담 이야기 읽기'});
}
const threadsUrl=new URL('https://code-destiny.com/saju/five-elements/');
threadsUrl.search=new URLSearchParams({utm_source:'threads',utm_medium:'organic_social',utm_campaign:'remaster-'+edition,utm_content:'element-column'});
const column='“제 사주에는 물이 없대요. 뭘 더 해야 하나요?” 오행을 처음 볼 때 자주 드는 질문이에요.\n\n겉에 드러난 글자의 수는 이야기를 시작할 실마리예요. 태어난 계절과 글자 사이의 관계, 실제로 편안했던 시기를 함께 살피면 같은 분포에서도 다른 해석이 나와요.\n\n오늘의 질문을 조금 바꿔 보세요. 최근 한 주에 애쓴 일 하나, 의외로 수월했던 일 하나는 무엇이었나요? 두 장면을 적어 두면 내 사주를 읽을 때 대조해 볼 이야기가 생겨요.';
const themes={leaf:['#dfeadc','#274d38'],rose:['#f9ded8','#823c43'],clay:['#f1e1c6','#705133'],ink:['#ece7dd','#494557'],blue:['#dde9ed','#345c72'],plum:['#e9dfec','#56395d']};
const styles='*{box-sizing:border-box}body{margin:0;font-family:Body,"Malgun Gothic",sans-serif}article{width:540px;height:675px;display:flex;flex-direction:column;background:#f7f0e6;color:#332b39;word-break:keep-all}article.night{background:#201d32;color:#fbf1de}header,footer{height:53px;flex:none;padding:0 32px;display:flex;align-items:center;justify-content:space-between;gap:12px}header strong{font-size:16px;letter-spacing:.035em}header span{font-size:13px;line-height:1.3}figure{margin:0;height:293px;flex:none;position:relative;overflow:hidden;background:var(--paper,#e6d6c6)}figure img{width:100%;height:100%;display:block;object-fit:cover}figure.contain{background:#242137}figure.contain img{object-fit:contain}.symbol{display:flex;align-items:center;justify-content:center;gap:26px;color:var(--ink);background:var(--paper);border-block:1px solid #0002}.symbol b{font:normal 160px/1 "Batang","Noto Serif CJK KR",serif}.symbol span{font-size:20px;font-weight:bold;writing-mode:vertical-rl;letter-spacing:.14em}section{padding:25px 34px 8px;flex:1;min-height:0}h1{font:700 40px/1.25 "Batang","Noto Serif CJK KR",Georgia,serif;letter-spacing:-.035em;white-space:pre-line;margin:0 0 13px}p{font-size:19px;line-height:1.54;margin:0;letter-spacing:-.025em}footer{height:47px;border-top:1px solid #75677755;font-size:14px}footer small{font-size:12px;letter-spacing:.06em}article.night footer{border-color:#a89b8e66}';
await fs.mkdir(output,{recursive:true});
const fontCss=await fs.readFile(path.join(repo,'public/assets/fonts/home/ggulggul.css'),'utf8');
const bodyRule=fontCss.split('\n').find(line=>line.includes('font-family:CodeDestinyBody'));
const bodyFont=bodyRule?.match(/url\(([^)]+)\)/)?.[1];
const font=bodyFont?'@font-face{font-family:Body;src:url(data:font/woff2;base64,'+(await fs.readFile(path.join(repo,'public',bodyFont))).toString('base64')+') format("woff2");font-weight:100 900;}':'';
const browser=await chromium.launch();
const manifest=[];
try{
  const page=await browser.newPage({viewport:{width:540,height:675},deviceScaleFactor:2,serviceWorkers:'block'});
  await page.route(/^https?:/,route=>route.abort());
  for(const card of cards){
    const [paper,ink]=themes[card.color]||['#e6d6c6','#332b39'];
    let visual;
    if(card.image){
      const bytes=await fs.readFile(path.join(repo,'public',card.image));
      visual='<figure class="'+(card.contain?'contain':'')+'"><img alt="'+escape(card.alt)+'" style="object-position:'+escape(card.position||'center')+'" src="data:image/webp;base64,'+bytes.toString('base64')+'"></figure>';
    }else visual='<figure class="symbol"><b>'+escape(card.symbols)+'</b><span>'+escape(card.symbolCaption||'예시 명식')+'</span></figure>';
    await page.setContent('<!doctype html><html lang="ko"><meta charset="utf-8"><style>'+font+styles+'</style><article class="'+(card.night?'night':'')+'" style="--paper:'+paper+';--ink:'+ink+'"><header><strong>꿀꿀 운세</strong><span>'+escape(card.series)+'</span></header>'+visual+'<section><h1>'+escape(card.title)+'</h1><p>'+escape(card.body)+'</p></section><footer><b>'+escape(card.cta)+'</b><small>code-destiny.com</small></footer></article></html>');
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(image=>image.decode()));});
    const fits=await page.evaluate(()=>document.documentElement.scrollWidth===540 && document.querySelector('p').getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top-4);
    assert.ok(fits,'카드 문구가 영역을 넘었습니다. '+card.id);
    const filename=card.id+'.jpg';
    await page.screenshot({path:path.join(output,filename),type:'jpeg',quality:91});
    manifest.push({id:card.id,file:filename,title:card.title.replaceAll('\n',' '),series:card.series,caption:card.body,alt:card.alt||card.symbols+' · '+card.title.replaceAll('\n',' '),cta:card.cta,url:card.link});
  }
}finally{await browser.close();}
const captions=manifest.map(c=>'## '+c.series+'\n\n'+c.title+'\n\n'+c.caption+'\n\n['+c.cta+']('+c.url+')\n\n대체 텍스트 · '+c.alt).join('\n\n');
await fs.writeFile(path.join(output,'captions.md'),'# 게시 문안과 연결 주소\n\n'+captions+'\n\n## 스레드 칼럼\n\n'+column+'\n\n[오행 읽기]('+threadsUrl+')\n');
await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify({edition,size:[1080,1350],cards:manifest,threads:{text:column,url:threadsUrl.href}},null,2)+'\n');
const links=manifest.map(c=>'<section><a href="'+escape(c.url)+'"><img src="'+escape(c.file)+'" alt="'+escape(c.alt)+'" width="1080" height="1350" loading="lazy"></a><p>'+escape(c.series)+' · '+escape(c.title)+'</p></section>').join('');
await fs.writeFile(path.join(output,'index.html'),'<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>꿀꿀 운세 소셜 편집본</title><style>body{max-width:1200px;margin:30px auto;padding:0 20px;font:16px/1.6 sans-serif;background:#f6f0e9;color:#302538}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px}img{width:100%;height:auto}p{margin:.4rem 0 1rem}</style><h1>꿀꿀 운세 소셜 편집본</h1><p><a href="captions.md">게시 문안과 링크</a></p><main>'+links+'</main></html>');
const previewIds=['yeongnyangi','master-tea','monthly','element-wood','crystals','master-ziwei'];
const thumbnails=await Promise.all(previewIds.map(async(id,i)=>({input:await sharp(path.join(output,id+'.jpg')).resize(252,315).toBuffer(),left:12+(i%3)*264,top:12+Math.floor(i/3)*327})));
await sharp({create:{width:804,height:666,channels:3,background:'#f2ece3'}}).composite(thumbnails).jpeg({quality:89}).toFile(path.join(output,'preview.jpg'));
console.log(JSON.stringify({edition,cards:cards.length,size:[1080,1350],columns:1,output}));
