import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {compileFunction} from 'node:vm';
import {build} from 'esbuild';
import {act, createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {JSDOM} from 'jsdom';
import {catDetailFields} from '../../lib/cms/cat-detail.mjs';
import {screenFields, fieldPage} from '../../lib/cms/screen-fields.mjs';
import {readingTopics, topicSamples} from '../../app/yeongnyangi/_lib/reading-intros.mjs';

const root=path.resolve(import.meta.dirname,'../..');
const source=file=>readFileSync(path.join(root,'app/yeongnyangi/_components',file),'utf8');
const entry='/yeongnyangi/fortune/';
const result=await build({
  stdin:{resolveDir:root,loader:'tsx',contents:`
    export {default as Intro} from './app/yeongnyangi/_components/ReadingIntro';
    export {default as QuestionEntry} from './app/yeongnyangi/_components/QuestionEntry';
    export {products} from './worker/yeongnyangi/payments/catalog';
    export {consultationKinds,consultationDomain,supportsKind,consultationManifest} from './worker/yeongnyangi/fortune/consultation-kinds';
    export {fusionPremiumManifest} from './worker/yeongnyangi/fortune/consultation-budget';
    export {PREVENTION_TITLE} from './worker/lib/fortune-prevention.js';
    export {v7Label} from './app/yeongnyangi/_lib/reading-v7-copy';
    export {consultationTitle} from './app/yeongnyangi/_lib/consultation-copy';
  `},
  plugins:[{name:'question-widgets',setup(context){
    context.onResolve({filter:/^\.\/(FirstVisitProgress|YeongnyangiRoomScene|OneQuestionLink)$/},args=>({path:args.path,namespace:'local-stub'}));
    context.onLoad({filter:/.*/,namespace:'local-stub'},()=>({contents:'export default function Widget(){return null}'}));
  }}],
  platform:'node',format:'cjs',jsx:'automatic',external:['react','react/*'],
  bundle:true,write:false,outdir:'build-cache/cat-detail-edition',logLevel:'silent',
});
const mod={exports:{}};
compileFunction(result.outputFiles.find(f=>f.path.endsWith('.js')).text,['module','exports','require'])(mod,mod.exports,createRequire(import.meta.url));
const {Intro, QuestionEntry, products, consultationDomain, consultationKinds, supportsKind,
  consultationManifest, fusionPremiumManifest, PREVENTION_TITLE, v7Label, consultationTitle}=mod.exports;

// Use the default spread, as before a visitor types a question. Never create an order or request a reading.
function propsFor(product,kind){
  const domain=consultationDomain(product);
  const fusion=domain==='fusion';
  const rows=fusion?fusionPremiumManifest(product,'general'):consultationManifest(product,kind,'general');
  const contents=rows.map(row=>v7Label(row.titleKey,'ko')||row.title);
  if(fusion) contents.push(PREVENTION_TITLE);
  return {domain,productId:product.id,kind:kind.id,label:kind.label,contents,
    tier:fusion?consultationTitle(product):product.fishName,amount:product.priceKRW.toLocaleString('ko-KR')+'원'};
}

test('catalogue combinations retain their actual price, ordered chapters, examples, images and local CTA',t=>{
  const dom=new JSDOM('');
  t.after(()=>dom.window.close());
  const d=dom.window.document;
  const seenTopics=new Set();
  let count=0;
  for(const product of products){
    const domain=consultationDomain(product);
    for(const kind of consultationKinds[domain].filter(k=>supportsKind(product,k))){
      const props=propsFor(product,kind);
      const name=product.id+' / '+kind.id;
      const id=domain==='fusion'?product.id.replaceAll('_','-'):domain;
      const topic=id+'-'+kind.id;
      const copyId=Object.hasOwn(readingTopics,topic)?topic:id;
      if(copyId===topic) seenTopics.add(topic);
      d.body.innerHTML=renderToStaticMarkup(createElement(Intro,props));
      assert.equal(d.querySelectorAll('h1').length,1,name);
      assert.equal(d.querySelector('h1').dataset.cdCopy,'detail.cat.'+copyId+'.title',name);
      assert.equal(d.querySelector('[data-price] strong').textContent,props.amount,name);
      assert.equal(d.querySelector('[data-price] [data-cd-copy]'),null,name);
      assert.equal(d.querySelector('[data-price] span').textContent,props.tier+' · '+props.contents.length+'개 챕터',name);
      const chapters=d.querySelector('details#yn-reading-contents');
      assert.ok(chapters.querySelector('summary')?.textContent.includes(props.tier),name);
      assert.deepEqual([...chapters.querySelectorAll('li')].map(el=>el.textContent),props.contents,name);
      const cta=d.querySelector('a [data-cd-copy$=".cta"]')?.closest('a');
      assert.equal(cta?.getAttribute('href'),domain==='tarot'?'#consultation-question':'#yn-reading-input',name);
      assert.ok(cta?.textContent.trim(),name);
      const sample=d.querySelector('#yn-reading-sample');
      assert.match(sample.textContent,/가상 예시/,name);
      assert.equal(sample.querySelector('h2').dataset.cdCopy,'detail.cat.'+copyId+'.question',name);
      if(domain==='tarot'){
        assert.equal(sample.querySelector('button')?.getAttribute('aria-expanded'),'false',name);
        assert.ok(sample.querySelector('p').hidden,name);
        const art=topicSamples[topic]?.[2]||'S09';
        assert.ok(sample.querySelector('img[src$="/'+art+'-600.webp"]'),name);
      }
      for(const el of d.querySelectorAll('[data-cd-copy]')){
        const key=el.dataset.cdCopy, field=catDetailFields[key];
        assert.equal(field?.page,entry,name+' / '+key);
        assert.equal(el.textContent,field.base,name+' / '+key);
      }
      for(const image of d.querySelectorAll('img')){
        assert.ok(image.hasAttribute('alt'),name);
        const sources=[image.src,...image.srcset.split(',').map(x=>x.trim().split(' ')[0]).filter(Boolean)];
        for(const src of sources) assert.ok(existsSync(path.join(root,'public',src)),src);
      }
      count++;
    }
  }
  assert.equal(count,170);
  assert.deepEqual([...seenTopics].sort(),Object.keys(topicSamples).sort());
  assert.deepEqual([...seenTopics].sort(),Object.keys(readingTopics).sort());
});

test('editor defaults are page-scoped and exclude system values, price claims and guarantees',()=>{
  for(const [key,field] of Object.entries(catDetailFields)){
    assert.equal(screenFields[key]?.base,field.base,key);
    assert.equal(fieldPage(field,field.page),field.page,key);
    assert.equal(fieldPage(field,'/checkout/'),undefined,key);
    assert.match(key,/^detail\.cat\..+\.(title|intro|cta|question|example|faq|answer)$/);
    assert.ok(field.base.trim() && field.base.length<=field.max,key);
    assert.doesNotMatch(field.base,/\d[\d,]*\s*원(?:부터|씩)?|100%|무조건|성공 보장|코인|무제한|평생 이용|자동 지급|7일 플랜/,key);
  }
  const form=source('Consultation.tsx');
  assert.match(form,/showReadingIntro=premiumPicker&&siteLocale==='ko'&&!relationshipStage/);
  assert.match(form,/amount=\{productPrice\(product\)\} contents=\{chapterTitles\(\)\}/);
  for(const id of ['yn-reading-input','yn-reading-options','yn-reading-tiers']) assert.ok(form.includes(id),id);
  assert.match(form,/fieldProps\('question'\)/);
  assert.match(source('tarot/TarotSpreadPlanner.tsx'),/textarea id="consultation-question"/);
});

test('opening the outline and turning a fictional tarot card keeps the question and checkout untouched',async t=>{
  const dom=new JSDOM('<main></main>',{url:'https://example.invalid'+entry+'?domain=tarot'});
  const props={window:dom.window,document:dom.window.document,HTMLDetailsElement:dom.window.HTMLDetailsElement,IS_REACT_ACT_ENVIRONMENT:true};
  const before=Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,props);
  let app;
  t.after(()=>{
    if(app) act(()=>app.unmount());
    dom.window.close();
    for(const name of Object.keys(props)){
      if(before[name]) Object.defineProperty(globalThis,name,before[name]);
      else delete globalThis[name];
    }
  });
  const {createRoot}=await import('react-dom/client');
  const product=products.find(p=>p.id==='tarot_mackerel');
  const d=dom.window.document;
  app=createRoot(d.querySelector('main'));
  const render=kind=>act(()=>app.render(createElement(Intro,propsFor(product,consultationKinds.tarot.find(k=>k.id===kind)))));
  render('spread');
  const button=d.querySelector('#yn-reading-sample button');
  const example=d.querySelector('#yn-reading-sample p');
  act(()=>button.click());
  assert.match(button.textContent,/소드 나인 · 역방향/);
  assert.equal(example.hidden,false);
  assert.equal(button.getAttribute('aria-expanded'),'true');
  act(()=>button.click());
  assert.equal(example.hidden,true);
  act(()=>d.querySelector('a[href="#yn-reading-contents"]').click());
  assert.equal(d.querySelector('#yn-reading-contents').open,true);
  render('contact');
  const next=d.querySelector('#yn-reading-sample button');
  assert.equal(next.getAttribute('aria-expanded'),'false');
  act(()=>next.click());
  assert.match(next.textContent,/은둔자 · 정방향/);
  assert.equal(d.querySelector('form,button[type="submit"]'),null);
});

test('directed and open questions use separate editable text and keep the real input and submit gate',t=>{
  const dom=new JSDOM('');
  t.after(()=>dom.window.close());
  const d=dom.window.document, seen=new Set();
  for(const domain of Object.keys(consultationKinds)){
    const id='detail.cat.question.'+(domain==='fusion'?'':domain+'.');
    d.body.innerHTML=renderToStaticMarkup(createElement(QuestionEntry,{question:'',domain}));
    assert.equal(d.querySelector('h1').dataset.cdCopy,id+'title');
    assert.equal(d.querySelectorAll('[data-cd-copy]').length,3);
    for(const el of d.querySelectorAll('[data-cd-copy]')){
      const key=el.dataset.cdCopy;
      assert.ok(key.startsWith(id)&&!seen.has(key),key);
      assert.equal(el.textContent,screenFields[key].base,key);
      seen.add(key);
    }
    assert.equal(d.querySelector('label').htmlFor,d.querySelector('textarea').id);
    assert.equal(d.querySelectorAll('[role="group"] button[type="button"]').length,3);
    assert.equal(d.querySelector('button[type="submit"]').disabled,true);
    d.body.innerHTML=renderToStaticMarkup(createElement(QuestionEntry,{domain,question:'입력한 질문'}));
    assert.equal(d.querySelector('button[type="submit"]').disabled,false);
    assert.equal(d.querySelector('textarea').value,'입력한 질문');
  }
});