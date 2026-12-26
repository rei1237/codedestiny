import '../lib/mock-network-guard.cjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { masterEpisodes } from '../../lib/brand/master-episodes.mjs';

// Render the real server components and CSS. No live payments or session calls.
const root = process.cwd();
const out = process.env.EPISODE_QA_DIR || path.join(root, '.tmp', 'master-episode-qa');
fs.mkdirSync(out, {recursive: true});
const source = `
import {renderToStaticMarkup} from 'react-dom/server';
import Consultation from './app/consultations/[slug]/page';
import Heukwol from './app/heukwol/FateWarningEpisode';
import Basic from './app/components/BasicFortuneStory';
import Special from './app/components/ConsultationStory';
import {consultationPriceFacts} from './lib/payment/consultation-price-facts';
import {NEO_EDUCATION_SETTINGS} from './lib/neo-education/product.mjs';
import {YEONI_BEAUTY_PRODUCT} from './lib/lifestyle/yeoni-beauty-contract.mjs';
export async function render(id) {
  if (id === 'heukwol') return renderToStaticMarkup(<Heukwol priceLabel={consultationPriceFacts('heukwol-warning-consultation')?.price || '가격 확인 중'}/>);
  if (id.startsWith('basic-')) return renderToStaticMarkup(<Basic id={id.slice(6)}/>);
  const special = id === 'neo-education' ? NEO_EDUCATION_SETTINGS : id === 'yeoni-beauty' ? YEONI_BEAUTY_PRODUCT : null;
  if(special) return renderToStaticMarkup(<Special product={id} startHref={id==='neo-education'?'#intake':'#beauty-order'} price={'단건 결제 '+special.priceKRW.toLocaleString('ko-KR')+'원'} />);
  return renderToStaticMarkup(await Consultation({params:Promise.resolve({slug:id})}));
}`;
const mocks = {
  'next/image':'export default ({unoptimized,priority,fetchPriority,...rest})=><img {...rest}/>;',
  'next/navigation':'export function notFound(){throw Error("unexpected route")}',
  'ReviewProof':'export default ()=>null;',
  'PriceBadge':'import {consultationPriceFacts} from "./lib/payment/consultation-price-facts"; export const PriceBadge=({prefix,featureKey,className})=><span className={className}>{prefix}{consultationPriceFacts(featureKey)?.price||"가격 확인 중"}</span>;',
};
const bundle = await build({ stdin:{contents:source,resolveDir:root,loader:'tsx'}, bundle:true,write:false,platform:'node',
  outdir:out,jsx:'automatic',format:'cjs',external:['react','react-dom','/images/*','/fonts/*','/assets/*'],
  plugins:[{name:'offline',setup(api){
    api.onResolve({filter:/.*/},({path:file})=>{
      const key = Object.hasOwn(mocks,file) ? file : file.split('/').at(-1);
      if (Object.hasOwn(mocks,key)) return {path:key,namespace:'offline'};
    });
    api.onLoad({filter:/.*/,namespace:'offline'},({path:key})=>({contents:mocks[key],resolveDir:root,loader:'jsx'}));
  }}]});
const req = createRequire(import.meta.url);
const mod = {exports:{}};
new Function('module','exports','require',bundle.outputFiles.find(f=>f.path.endsWith('.js')).text)(mod,mod.exports,req);
const css = fs.readFileSync('public/styles/theme-tokens.css','utf8')+'*{box-sizing:border-box}body{margin:0;background:#100f1a;font-family:sans-serif}'+bundle.outputFiles.find(f=>f.path.endsWith('.css')).text;
const widths = [320,360,390,430,1280];
const pages = {};
const ids = Object.keys(masterEpisodes).filter(id=>!process.env.EPISODE_QA_SUBSET || process.env.EPISODE_QA_SUBSET.split(',').includes(id));
for(const id of ids) {
  const body=await mod.exports.render(id);
  pages[id]='<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body>'+body+'</body></html>';
  fs.writeFileSync(path.join(out,id+'.html'),pages[id]);
}
const browser = await chromium.launch({headless:true});
try {
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.route('**/*',async route=>{
    const url = new URL(route.request().url());
    const file=path.resolve('public', '.'+decodeURI(url.pathname));
    if(url.hostname!=='story.local')return route.abort();
    if(pages[url.pathname.slice(1)])return route.fulfill({body:pages[url.pathname.slice(1)],contentType:'text/html'});
    if(file.startsWith(path.resolve('public')+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
    return route.abort();
  });
  for(const id of ids){
    await page.goto('http://story.local/'+id);
    const story=page.locator('[data-episode]');
    assert.equal(await story.count(),1,id);
    if (!id.startsWith('basic-')) {
      const caption = await story.locator('header').innerText();
      assert.match(caption, /[0-9,]+원/, id + ' price from product settings');
      assert.doesNotMatch(caption, /가격 확인 중/, id);
    }
    assert.equal(await story.locator('figure img').count(),masterEpisodes[id].cuts.length,id);
    assert.equal(await story.locator('figcaption').count(),masterEpisodes[id].cuts.length,id);
    assert.equal(await story.locator('[id^=chapter-]').count(),id.startsWith('basic-')?4:0,id);
    assert.equal(await story.getByText('“'+masterEpisodes[id].question+'”',{exact:true}).count(),1,id);
    const preview = story.locator('#detail-receive li');
    assert.deepEqual(await preview.locator('strong').allTextContents(),masterEpisodes[id].points.map(point=>point.title),id);
    assert.deepEqual(await preview.locator('img').evaluateAll(images=>images.map(img=>img.getAttribute('src'))),
      id==='heukwol'?[]:masterEpisodes[id].points.map(({cut})=>masterEpisodes[id].cuts[cut-1].src),id);
    await story.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode();})));
    for(const width of widths){
      await page.setViewportSize({width,height:width===320?568:width===1280?840:820});
      for(const progress of [0,0.46,0.94]){
        const state=await story.evaluate((root,fraction)=>{
          window.scrollTo(0,Math.max(0,root.offsetHeight*fraction));
          const button=root.querySelector('a[href]').getBoundingClientRect();
          const at=document.elementFromPoint(button.left+button.width/2,button.top+button.height/2);
          return {overflow:document.documentElement.scrollWidth-innerWidth,
            hidden:[...root.querySelectorAll('figcaption,figcaption p,header p,header h1,header h2,#detail-receive li,#detail-receive p')].filter(n=>n.scrollWidth>n.clientWidth+1).length,
            cta:button.height>=44 && button.bottom<=innerHeight+1 && !!at?.closest('[data-episode] a[href]')};
        },progress);
        assert.deepEqual(state,{overflow:0,hidden:0,cta:true},id+' at '+width+' progress '+progress+' '+JSON.stringify(state));
        if(progress===0.94 && width===390)await story.locator('#detail-receive').screenshot({path:path.join(out,id+'-guide.png')});
        if(progress===0 && (width===390||['ziwei','heukwol','neo','tea'].includes(id)))await page.screenshot({path:path.join(out,id+'-'+width+'.png')});
      }
    }
    console.log(id,masterEpisodes[id].cuts.length,'panels ·',widths.join('/'),'·',await story.locator('a').first().getAttribute('href'));
  }
} finally {await browser.close();}
