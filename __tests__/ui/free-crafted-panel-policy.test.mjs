import '../fixtures/free-fortune-node-clock.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderCraftedDetail } from '../../js/feature-detail-panels.mjs';
import { currentFreeCraftedPanel } from '../../js/free-crafted-panel-policy.mjs';
import { isFreeFortuneFeatureKey } from '../../js/core/free-fortune-policy.mjs';
const root='public/feature-details/crafted';
const manifest=id=>JSON.parse(fs.readFileSync(`${root}/${id}/manifest.json`,'utf8'));
test('generated ESM is the unchanged canonical exact-key policy',()=>{
 assert.equal(fs.readFileSync('js/core/free-fortune-policy.mjs','utf8').split('\n').slice(1).join('\n'),fs.readFileSync('lib/payment/free-fortune-policy.mjs','utf8'));
 assert.equal(isFreeFortuneFeatureKey('human-design-report'),false);
});
test('legacy free conditions keep prose but suppress stale artwork; current art renders',()=>{
 const detail=manifest('sukuyo-yearly');
 const p=detail.panels.find(p=>p.id==='02-the-year-you-choose');
 assert.strictEqual(currentFreeCraftedPanel(detail,p),p);
 assert.ok(renderCraftedDetail(detail).includes(`src="${p.src}"`));
 const legacyPanel={...p,text:p.text.replace('분석 전 화면에 표시된\n프로필과 대상 연도를 확인해 주세요.','구매 전 화면에 표시된\n프로필·연도의 해금 범위를 확인해 주세요.')};
 assert.notEqual(legacyPanel.text,p.text);
 const legacyDetail={...detail,notice:detail.notice+' 현재 화면에 표시되는 해금 조건과 이용권 적용 여부를 확인해 주세요.',panels:detail.panels.map(panel=>panel===p?legacyPanel:panel)};
 const next=currentFreeCraftedPanel(legacyDetail,legacyPanel);
 assert.equal(next.currentFreeAccess,true);
 assert.ok(next.text.includes('한 해의 큰 주제를 읽은 뒤'));
 assert.ok(!next.text.includes('구매 전'));
 const html=renderCraftedDetail(legacyDetail);
 assert.ok(html.includes('data-current-free-access'));
 assert.ok(!html.includes(`src="${p.src}"`));
 assert.ok(html.includes('무료 계산형 콘텐츠입니다. AI 생성 상담은 별도 유료입니다.'));
 assert.ok(html.includes(detail.panels.find(p=>p.id==='05-four-domains-of-daily-life').src));
 assert.ok(html.includes('사건 발생일을 예측하는 서비스가 아닙니다.'));
});
test('no-purchase, fictional-review, and external-AI disclaimers preserve their illustrations',()=>{
 for(const [id,panelId] of [['life-skill-tree','04-skills-you-use-and-develop'],['nakshatra-compat','09-read-together'],['ziwei-compatibility','09-a-story-and-a-tool']]){const d=manifest(id),p=d.panels.find(p=>p.id===panelId);assert.strictEqual(currentFreeCraftedPanel(d,p),p);}
});
test('paid light/daewun, AI and unknown keys do not use the free replacement',()=>{
 const p={title:'안내',src:'/test.webp',text:'아래에서 현재 해금 조건을 확인하세요.'};
 for(const featureKey of ['section_summary','section_daewun','nakshatra-ai-consultation','unknown'])assert.strictEqual(currentFreeCraftedPanel({featureKey},p),p);
});
test('all shipped panels are current without relying on the free text fallback',()=>{
 const stale=[];
 for(const id of fs.readdirSync(root)){
  if(!fs.existsSync(`${root}/${id}/manifest.json`))continue;
  const detail=manifest(id);
  for(const panel of detail.panels||[]){
   const normalized=currentFreeCraftedPanel(detail,panel);
   if(normalized!==panel){
    assert.ok(isFreeFortuneFeatureKey(detail.featureKey));
    assert.equal(normalized.src,panel.src);
    assert.equal(normalized.title,panel.title);
    stale.push(`${id}/${panel.id}`);
   }
  }
 }
 assert.deepEqual(stale,[]);
});

test('price options use exact option keys and keep mixed AI prices intact',async()=>{
 const {renderFeatureDetailPanels}=await import('../../js/feature-detail-panels.mjs');
 const d={verification:'verified',featureKey:'nakshatra-basic-reading',title:'안내',href:'/nakshatra/',ctaLabel:'보기',priceOptions:[{featureKey:'nakshatra-basic-reading',label:'기본',amountKRW:3000},{featureKey:'nakshatra-ai-consultation',label:'AI',amountKRW:30000}]};
 const html=renderFeatureDetailPanels(d,{startPriceLabel:'기본과 AI 별도'});
 assert.ok(html.includes('<dt>기본</dt><dd>무료</dd>'));
 assert.ok(html.includes('<dt>AI</dt><dd>30,000원</dd>'));
 assert.ok(html.includes('기본과 AI 별도'));
 const free=renderFeatureDetailPanels({...d,priceOptions:[]},{startPriceLabel:'3,000원'});
 assert.ok(!free.includes('3,000원'));assert.ok(free.includes('무료 계산형 콘텐츠 · AI 생성 상담 별도'));
});

test('notice keeps disclaimers and personal-result limitations verbatim',async()=>{
 const {currentFreeCraftedNotice}=await import('../../js/free-crafted-panel-policy.mjs');
 for(const id of fs.readdirSync(root)){let d;try{d=manifest(id)}catch{continue}const n=currentFreeCraftedNotice(d);
 if(!isFreeFortuneFeatureKey(d.featureKey)){assert.equal(n,d.notice||'');continue;}
 for(const clause of (d.notice||'').split(/(?<=[.!?。])\s+/).filter(s=>/진단|보장|확률|후기|시간.*모르|시각.*미입력|포함하지 않|포함되지 않/.test(s)&&!/가격|조건|해금/.test(s)))assert.ok(n.includes(clause),id+': '+clause);
 assert.ok(!/기존 가격|결제 조건|해금 조건|현재해금조건|결제창/.test(n),id);
 }
 const d=manifest('astro-direct-synastry');
 assert.ok(currentFreeCraftedNotice(d).includes('외부 AI 답변이나 별도 질문 상담은 포함되지 않습니다.'));
 const oldDisclaimer='외부 AI의 답변이나 별도 질문 상담 구매를 포함하지 않습니다.';
 assert.ok(currentFreeCraftedNotice({...d,notice:oldDisclaimer}).includes(oldDisclaimer));
 const html=renderCraftedDetail(manifest('sukuyo-yearly'));assert.ok(!html.includes('구매 전 선택한 프로필·연도와 현재 결제 조건'));
});
test('basic renderer free CTA does not alter paid light or daewun bundle',async()=>{
 const {renderBasicFortuneDetail}=await import('../../js/basic-fortune-detail.mjs');
 for(const id of ['astro-basic-deep','ziwei-decade','sukuyo-nature','vedic-basic-reading']){const html=renderBasicFortuneDetail(manifest(id));assert.ok(html.includes('무료 상세 풀이 보기'));assert.ok(!html.includes('한 번 결제'));}
 for(const id of ['saju-summary','saju-daewun']){const html=renderBasicFortuneDetail({id,title:'제목'});assert.ok(html.includes('한 번 결제로 같은 생년월일의 사주에 영구히 열려요.'));assert.ok(html.includes('라이트 사주 풀이 열기'));assert.ok(!html.includes('무료 상세 풀이 보기'));}
});

test('crafted gallery summary prices follow exact free keys and preserve paid editions', async()=>{
 const {renderFeatureDetailPanels}=await import('../../js/feature-detail-panels.mjs');
 for(const [featureKey,price] of [['olympus-fc','무료'],['flower-fc','무료'],['section_summary','5,000원'],['human-design-report','5,000원']]){
  const item={featureKey,title:'안내',priceKRW:5000,panels:[{src:'/test.webp',text:'실질 설명',title:'안내'}]};
  const html=renderFeatureDetailPanels({verification:'verified',crafted:[item]});
  assert.ok(html.includes('그림 안내 1장 · '+price),featureKey);
 }
});

test('basic mastered free details reveal exact distinct scope without changing paid templates', async()=>{
 const {renderBasicFortuneDetail}=await import('../../js/basic-fortune-detail.mjs');
 for(const [id,excerpt] of [['sukuyo-nature','6개 탭'],['sukuyo-encyclopedia','27개 항목']]){
  const detail=manifest(id);
  const basic=renderBasicFortuneDetail(detail);
  const html=renderCraftedDetail(detail);
  assert.ok(html.startsWith(basic));
  const transcript=html.slice(basic.length);
  assert.match(transcript, /<details[^>]*><summary>이 풀이에서 제공하는 범위<\/summary><p>/);
  assert.ok(transcript.includes(excerpt));
  assert.doesNotMatch(transcript, /<img|<a[ >]|<script/i);
 }
 for(const id of ['saju-summary','saju-daewun']){
  const detail=manifest(id);
  assert.equal(renderCraftedDetail(detail),renderBasicFortuneDetail(detail));
 }
});
