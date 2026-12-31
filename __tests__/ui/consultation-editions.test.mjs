import test from 'node:test';
import conceptLocale from '../../public/i18n/ko/concept.json' with { type: 'json' };
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {listHomeCatalog, listConceptCatalog} from '../../lib/catalog/product-catalog.mjs';
import {consultationStories} from '../../lib/brand/consultation-stories.mjs';
import {editions} from '../../lib/marketing/consultation-editions.mjs';
import {conceptPrompts, storyPrompts} from '../../lib/marketing/story-prompts.mjs';
import {buildCheckoutPlan} from '../../lib/catalog/checkout-adapters.mjs';
import {requestedNewYearTargetYear} from '../../lib/fortune/new-year-target-year.mjs';
import {screenFields, fieldPage} from '../../lib/cms/screen-fields.mjs';
import {liveFields} from '../../lib/cms/live-registry.mjs';
import {consultationDetailFields} from '../../lib/cms/consultation-detail.mjs';

test('public detail screens have their own scene, editorial copy and page-local keys', () => {
  const titles=new Set();
  for(const {id} of listHomeCatalog()){
    const edition=editions[id];
    assert.ok(edition,id);
    const {title,art,chapters}=edition;
    assert.ok(!titles.has(title),id);
    titles.add(title);
    for(const size of ['-640','']) assert.ok(existsSync('public/images/service-introductions/'+art+size+'.webp'),art);
    for(const field of ['title','intro','cta','concern','reason','voice','question','answer']){
      assert.equal(screenFields['detail.'+id+'.'+field]?.base,edition[field]);
    }
    for(const [key,[head,body]] of Object.entries(chapters)) {
      const prefix='detail.'+id+'.chapter.'+key;
      assert.equal(screenFields[prefix+'.title'].base,head);
      assert.equal(screenFields[prefix+'.body'].base,body);
    }
  }
  for(const id of Object.keys(consultationStories)){
    assert.ok(storyPrompts[id],id);
    assert.ok(liveFields['episode.'+id+'.name'],id);
    assert.equal(screenFields['detail.'+id+'.cta'].base,storyPrompts[id][2]);
  }
  for(const {id} of listConceptCatalog()){
    assert.ok(conceptPrompts[id],id);
    assert.equal(screenFields['detail.'+id+'.cta'].base,conceptPrompts[id][3]);
  }
});
test('newly available readings use the original web questions, first FAQ and input button', () => {
  for (const id of ['success-path','crush-reading','slump-reading','noble-and-foe']) {
    const [namespace, ...values] = conceptPrompts[id];
    const {ui, [namespace]: book} = conceptLocale.concept;
    const expected = [book.question, book.lead, ui.ctaStart, ui.faqNoviceQ, ui.faqNoviceA];
    assert.deepEqual(values,[...expected, 'novice']);
    for (const [index, part] of ['title','intro','cta','question','answer'].entries()) {
      const f = screenFields['detail.'+id+'.'+part];
      assert.equal(f.base,expected[index]);
      assert.equal(f.page,'/consultations/'+id+'/');
    }
  }
});

test('details keep published keys and never bind billing and consent fields as editable copy', () => {
  for(const [key,f] of Object.entries(liveFields)) assert.equal(screenFields[key],f,key);
  for(const [key,f] of Object.entries(screenFields)){
    if(!key.startsWith('detail.'))continue;
    assert.equal(f.type,'text');
    assert.ok(f.base.trim() && f.max>=f.base.length,key);
    assert.ok(fieldPage(f,f.page),key);
    assert.equal(fieldPage(f,'/unrelated-page/'),undefined,key);
    assert.doesNotMatch(key,/\.(price|sku|terms|entitlement|consent|checkoutUrl|payment)(\.|$)/i);
    assert.doesNotMatch(f.base,/\d[0-9,]*원|평생 이용|100% 보장|자동 지급/);
  }
  for(const [key,f] of Object.entries(consultationDetailFields)) assert.equal(screenFields[key],f,key);
});
test('the 2027 listing selects the same year exactly once, independent of default season and draft', () => {
  const item=listHomeCatalog().find(item=>item.id==='new-year-2027');
  for(const now of [Date.parse('2026-12-31T14:59Z'),Date.parse('2026-12-31T15:01Z')]){
    const plan=buildCheckoutPlan(item,'base',{question:'private question',me:{birthDate:'1992-04-12',gender:'female',timeUnknown:true,calendarType:'solar'}},{now,accountId:'mock'});
    const url=new URL(plan.href,'https://mock.invalid');
    assert.equal(url.pathname,'/new-year-ai-consultation/');
    assert.deepEqual([...url.searchParams],[['year','2027']]);
    assert.equal(requestedNewYearTargetYear(url.search),2027);
    assert.equal(plan.writes[0].value.path,url.pathname);
  }
  assert.equal(buildCheckoutPlan({...item,id:'unseasoned'}).href,'/new-year-ai-consultation/');
});

test('light compatibility skips duplicate introduction, premium keeps its existing intake', () => {
  const item=listHomeCatalog().find(item=>item.id==='compatibility');
  assert.equal(buildCheckoutPlan(item,'base').href,'/saju/compatibility/#pair-birth');
  assert.equal(buildCheckoutPlan(item,'deep').href,'/saju/compatibility/premium/');
});
