// Local, synthetic report only. The browser is never allowed to make live requests.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { briefingSections } from '../lib/neo-consultation/briefing.mjs';

const long = process.argv.includes('--long');
const order = {questions: Array.from({length:long?10:1},()=>({
  text:'상가 계약을 할 때 무엇을 챙길까요?',readingMode:long?'saju_ziwei':'saju',
}))};
const sections = briefingSections(order);
const pillars = {year:'乙亥',month:'己丑',day:'甲辰',hour:'乙丑'};
const ziwei = {
  lifePalace:'명궁',bodyPalace:'관록궁',bureau:{name:'목삼국'},
  palaces:'명궁 형제궁 부부궁 자녀궁 재백궁 질액궁 천이궁 노복궁 관록궁 전택궁 복덕궁 부모궁'.split(' ').map((name,i)=>({
    name, earthlyBranch:'자축인묘진사오미신유술해'[i], mainStars:i%2?['천기','태음']:[],
  })),
};
const packet = {sections,asOf:'2026-12-01',facts:{pillars,ziwei}};
const draft = {
  pillars,subject:'가상의 전략 편지',email:'AI 상담을 안내합니다.',
  pages:sections.map((s,i)=>({
    title:'어떤 조건이라면 마음을 정하시겠어요?',
    paragraphs:Array.from({length:5},(_,n)=>s+' 예시 '+i+'-'+n+' '+ '계약 조건이 바뀔 수 있으니 실제 일정을 확인하세요. '.repeat(i===0?2:5)),
  })),
};

const {outputFiles} = await build({
  stdin:{contents:'import {browserPdf} from "./app/admin/neo-consultations/browser-pdf"; window.browserPdf=browserPdf;',resolveDir:process.cwd()},
  bundle:true, write:false, platform:'browser',target:'es2020',
});
const assets = new Map([
  ['/',['text/html','<!doctype html><meta charset="utf-8"><script src="/bundle.js"></script>']],
  ['/bundle.js',['text/javascript',Buffer.from(outputFiles[0].contents)]],
  ['/images/master-profiles/neo-strategy-portrait.webp',['image/webp',await readFile('public/images/master-profiles/neo-strategy-portrait.webp')]],
  ['/assets/fonts/heukwol/NotoSansKR-report.ttf',['font/ttf',await readFile('public/assets/fonts/heukwol/NotoSansKR-report.ttf')]],
]);
const browser = await chromium.launch();
try {
  const p = await browser.newPage({viewport:{width:390,height:850}});
  const unexpected=[];
  const origin = 'http://127.0.0.1:8234';
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    const asset = url.origin===origin && assets.get(url.pathname);
    if (!asset) { unexpected.push(url.pathname); return route.abort(); }
    return route.fulfill({contentType:asset[0],body:asset[1]});
  });
  p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,160));});
  p.on('pageerror',e=>console.error(e.message.slice(0,160)));
  await p.goto(origin);
  const bytes = [];
  await p.exposeFunction('collect', data=>bytes.push(Buffer.from(data,'base64')));
  await p.evaluate(async ({packet,draft})=>{
    const pdf = await window.browserPdf(packet,draft);
    for (let i=0; i<pdf.length; i+=32768) await window.collect(btoa(String.fromCharCode(...pdf.subarray(i,i+32768))));
    const tooLong = structuredClone(draft);
    tooLong.pages[0].paragraphs[0]='검토 '.repeat(5000);
    try { await window.browserPdf(packet,tooLong); throw Error('overflow accepted'); }
    catch(e) { if(e.message!=='CHECK_PAGE_FIT')throw e; }
    if(document.querySelector('iframe'))throw Error('preview not removed');
  }, {packet,draft});
  const buffer=Buffer.concat(bytes);
  const pdf=buffer.toString('latin1');
  const pages=sections.length+2;
  assert.equal(pdf.slice(0,5),'%PDF-');
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length,pages);
  assert.ok((pdf.match(/\/Subtype\s*\/Link\b/g)?.length || 0) >= pages+15);
  assert.ok(!pdf.includes('/URI '));
  assert.deepEqual(unexpected,[]);
  console.log({pages,bytes:buffer.length});
  await mkdir('build-cache/neo-browser-pdf',{recursive:true});
  await writeFile('build-cache/neo-browser-pdf/'+pages+'.pdf',buffer);
  assert.ok(buffer.length < (long?20:12)*1024*1024);
} finally {
  await browser.close();
}
