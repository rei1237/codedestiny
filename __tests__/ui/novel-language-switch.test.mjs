import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { preferredNovelLocale, novelHref } from '../../lib/stories/vn/locales.mjs';
import { localizeNovelRuntime } from '../../scripts/lib/novel-localized-runtime.mjs';

const html = readFileSync(new URL('../../public/codedestiny-novel.html', import.meta.url), 'utf8');
const ui=JSON.parse(readFileSync(new URL('../../content/novel/ui-copy.json', import.meta.url),'utf8'));
const controller = html.slice(html.indexOf("var NOVEL_LOCALE='ko';"), html.indexOf('function retainEpisode('));
function setup({ search = '', cookie = '', saved = '', site = '', language = 'ko-KR' } = {}) {
  const writes = [], requests = [];
  const select = { options: ['ko','en','ja','zh-CN','zh-TW'].map(value => ({value})) };
  const status = {};
  const root = {
    applyNovelUiCopy: () => {},
    URL, URLSearchParams, window: {NOVEL_UI_COPY:ui}, navigator: { language },
    document: {cookie, documentElement: {}, getElementById: id => id === 'novelLanguage' ? select : status},
    location: {search, href: 'https://local.test/codedestiny-novel.html'+search, assign: url => writes.push(['url',url])},
    localStorage: {getItem: key => key==='cd_lang'?site:saved, setItem: (...args) => writes.push(args)},
    fetch: async path => {requests.push(path);return {ok:true,json:async()=>({sourceHash:'current',locale:'en',episodes:[]})};},
  };
  vm.runInNewContext(html.slice(html.indexOf('function nt('),html.indexOf('function applyNovelUiCopy('))+controller, root);
  return {root, select, status, writes, requests};
}
test('saved locale selects English for other supported service languages', async () => {
  const {root,requests}=setup({cookie:'cd_locale=fr'});
  const result=await root.selectNovelEdition({sourceHash:'current',availableLocales:['ko','en']});
  assert.equal(result.locale,'en');assert.deepEqual(requests,['/data/novel/en/manifest.json']);
});
test('a stale geo locale cookie alone never picks the novel language', () => {
  const {root}=setup({cookie:'cd_geo_locale=fr'});
  assert.equal(root.requestedNovelLocale(),'ko');
});
test('novel preference wins and selection changes neither consultation locale nor bookmark', async () => {
  const {root,select,writes}=setup({saved:'ja',cookie:'cd_locale=fr'});
  assert.equal(root.requestedNovelLocale(),'ja');
  await root.selectNovelEdition({sourceHash:'current',availableLocales:['ko','en']});
  select.value='en';select.onchange();
  assert.deepEqual(writes.map(row=>row[0]),['cd:novel:language','url']);
  assert.match(writes[1][1],/novelLang=en/);
});
test('unpublished translations cannot be selected and their absence is disclosed', async () => {
  const {root,select,status,requests}=setup({search:'?novelLang=ja'});
  await root.selectNovelEdition({sourceHash:'current',availableLocales:['ko']});
  assert.equal(select.options.find(option=>option.value==='ja').disabled,true);
  assert.equal(status.lang,'ja');assert.match(status.textContent,/準備中/);assert.equal(requests.length,0);
});

test('late saved locale refreshes title-screen data without interrupting active reading', async()=>{
  const {root}=setup({cookie:'cd_locale=fr'});
  root.S={screen:'main'};
  root.NOVEL_ROOT_MANIFEST={availableLocales:['ko','en']};
  root.NOVEL_EPISODE_LOADS={old:Promise.resolve()};
  root._episodeLRU=[3];root.NOVEL_DATA_READY=Promise.resolve();
  let loads=0;
  root.initNovelData=async()=>{loads++;if(loads===2)root.NOVEL_LOCALE='en';};
  await root.refreshNovelLocale();
  assert.equal(loads,2);assert.equal(root.NOVEL_LOCALE,'en');assert.equal(root._episodeLRU.length,0);
  root.S.screen='player';root.window.__cdAppLanguage='ko';
  await root.refreshNovelLocale();
  assert.equal(root.NOVEL_LOCALE,'en');assert.equal(root.document.documentElement.lang,'en');
});
test('localized runtime retains story and bookmark identities, replacing only display copy', () => {
  const runtime={sourceHash:'current',episodes:[{id:'ep-01',no:'EP.01',title:'제목',tag:'태그',rev:2,beats:[{id:'b1',t:'본문',bg:'room',s:'yeon'}]}]};
  const tr={schemaVersion:1,locale:'en',sourceHash:'current',episodes:[{id:'ep-01',no:'EP.01',title:'Title',tag:'Chapter',beats:[{id:'b1',t:'Story'}]}]};
  const result=localizeNovelRuntime(runtime,tr);
  assert.equal(result.episodes[0].beats[0].bg,'room');assert.equal(result.episodes[0].rev,2);
  assert.equal(result.episodes[0].beats[0].t,'Story');assert.equal(runtime.episodes[0].beats[0].t,'본문');
  assert.throws(()=>localizeNovelRuntime(runtime,{...tr,sourceHash:'old'}));
  tr.episodes[0].beats[0].t='';assert.throws(()=>localizeNovelRuntime(runtime,tr));
});

test('world, reader and player agree on site defaults and isolated novel overrides', () => {
  for (const [input, expected] of [
    [{site:'zh-Hant',cookie:'cd_locale=ko'},'zh-TW'],
    [{site:'zh-tw',search:'?lang=zh-Hans'},'zh-CN'],
    [{site:'ja',saved:'ko'},'ko'],
    [{site:'en',saved:'ja',search:'?novelLang=ko'},'ko'],
    [{language:'fr-FR'},'en'],
    [{language:'ja-JP'},'ja'],
  ]) {
    const {root}=setup(input);
    assert.equal(preferredNovelLocale(root),expected);
    assert.equal(root.requestedNovelLocale(),expected);
    for(const path of ['/stories/','/world/','/codedestiny-novel.html']) {
      assert.equal(novelHref(path,expected),path+'?novelLang='+expected);
    }
    assert.equal(novelHref('/stories/ep-01/?ref=x#part',expected),'/stories/ep-01/?ref=x&novelLang='+expected+'#part');
    assert.equal(novelHref('/fortune-chat/',expected),'/fortune-chat/');
  }
});
