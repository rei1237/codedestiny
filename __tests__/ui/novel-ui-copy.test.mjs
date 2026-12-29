import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html=readFileSync(new URL('../../public/codedestiny-novel.html',import.meta.url),'utf8');
const copy=JSON.parse(readFileSync(new URL('../../content/novel/ui-copy.json',import.meta.url),'utf8'));
const helpers=html.slice(html.indexOf('function nt('),html.indexOf('/*',html.indexOf('function nt(')));

for(const locale of copy.locales){
  test(`novel main and settings use authored ${locale} UI copy without changing options`,()=>{
    const dom=new JSDOM(html,{runScripts:'outside-only'});
    try{
      const w=dom.window;w.NOVEL_UI_COPY=copy;w.NOVEL_LOCALE=locale;w.eval(helpers);
      w.applyNovelUiCopy();
      assert.equal(w.document.querySelector('#mainSettings').textContent,copy.copy['설정'][copy.locales.indexOf(locale)]);
      assert.equal(w.document.querySelector('#novelLanguage option').textContent,'한국어');
      for(const selector of ['#enter','#main','#setOv','#logOv','#idxOv']){
        const element=w.document.querySelector(selector).cloneNode(true);
        element.querySelectorAll('option').forEach(option=>option.remove());
        assert.doesNotMatch(element.textContent,/[가-힣]/,selector);
      }
      assert.equal(w.document.querySelector('.novelWorld').getAttribute('href'), '/world/?novelLang='+locale);
      Object.assign(w, {
        LOG:[{s:'yeon', t:'…'}, {s:'crow', t:'…'}, {s:'mu', t:'…'}, {s:'neo', nm:'?', t:'…'}],
        NAME:{yeon:'연이',crow:'까마귀',mu:'무성',neo:'네오'}, openOv:()=>{}, escapeHtml:value=>value,
      });
      w.eval(html.slice(html.indexOf('function openLog('),html.indexOf('function toast(')));
      w.openLog();
      const names = Array.from(w.document.querySelectorAll('#logList .who'), node=>node.textContent);
      assert.deepEqual(names, ['연이','까마귀','무성'].map(key=>copy.copy[key][copy.locales.indexOf(locale)]).concat('?'));
      // Reverting the edition restores the source labels, not a previous translation.
      w.NOVEL_LOCALE='ko';w.applyNovelUiCopy();
      assert.equal(w.document.querySelector('#mainSettings').textContent,'설정');
    }finally{dom.window.close();}
  });
}

test('dynamic menu, playback controls and chapter buttons use the edition language',()=>{
  const dom=new JSDOM(html,{runScripts:'outside-only'});
  try{
    const w=dom.window;w.NOVEL_UI_COPY=copy;w.NOVEL_LOCALE='en';w.eval(helpers);
    Object.assign(w,{S:{save:null,ep:0},EPISODES:[{no:'PROLOGUE',title:'Opening',beatCount:77}],NOVEL_MANIFEST:{},openOv:()=>{},startNovel:()=>{},escapeHtml:value=>value});
    w.eval(html.slice(html.indexOf('function openScenePicker('),html.indexOf('/* --- background swap')));
    w.eval(html.slice(html.indexOf('var MENU=['),html.indexOf('function buildEnterPig(')));
    w.eval(html.slice(html.indexOf('function buildCtl('),html.indexOf('function chapSkip(')));
    w.buildMenu();w.buildCtl();w.openScenePicker();
    for(const selector of ['#menu','#serviceMenu','#ctl','#idxList'])assert.doesNotMatch(w.document.querySelector(selector).textContent,/[가-힣]/);
    assert.equal(w.document.querySelector('.idxEpTog').getAttribute('aria-label'),'Show scenes');
  }finally{dom.window.close();}
});
