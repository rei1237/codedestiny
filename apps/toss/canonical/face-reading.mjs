import {readFile,readdir} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {transform} from 'esbuild';

// Package the authored classic scripts as one compressed local asset. Photos
// and derived landmarks remain inside the isolated upload frame.
export default function faceReading(){
 const key='virtual:toss-face-reading',file='assets/face-reading-runtime.gz';
 const animalFolder='images/physiognomy/animals/';
 async function illustrations(){
  const names=await readdir(new URL('../../../public/'+animalFolder,import.meta.url));
  const paths=names.filter(name=>/^[a-z-]+\.webp$/.test(name)).map(name=>animalFolder+name);
  paths.push('images/physiognomy/detective-yeoni.webp','images/physiognomy/samjeong.webp');
  return new Map(await Promise.all(paths.map(async path=>[path,await readFile(new URL('../../../public/'+path,import.meta.url))])));
 }
 let promise;
 async function pack(){
  const texts=await Promise.all(['AnalysisEngine.js','PhysiognomyUI.js','PastLifeFaceUI.js'].map(name=>readFile(new URL('../../../'+name,import.meta.url),'utf8')));
  const policy=await readFile(new URL('../../../js/core/free-fortune-policy.js',import.meta.url),'utf8');
  const features=['physiognomy-compatibility','physiognomy-ogwan-mole-deep','physiognomy-pastlife-compatibility'];
  const bootstrap=policy+`
window.__CODE_DESTINY_RUNTIME_TARGET='mobile-app';
  let mayiPending;
  window.__phyTossMayiBuy=function(requestId,sections,grant,cancel){
    if(mayiPending||!window.__phyTossMayiAvailable){cancel();return;}
    mayiPending={requestId,grant,cancel};
    parent.postMessage({type:'toss-face-mayi-buy',requestId,sections},'*');
  };
  window.addEventListener('message',event=>{
    if(event.source!==parent||!mayiPending||event.data?.type!=='toss-face-mayi-result'||event.data.requestId!==mayiPending.requestId)return;
    const pending=mayiPending;
    mayiPending=null;
    if(event.data.paid===true){pending.grant();return;}
    pending.cancel();
    const notice=document.getElementById('phyMayiNotice');
    if(notice)notice.textContent='결제 상태를 확인하지 못했어요. 다시 결제하기 전에 기록 보관함을 확인해 주세요.';
  });
  window._cdCoinGatePerUse=function(cost,title,grant,ignored,offer){
    if(${JSON.stringify(features)}.includes(offer?.featureKey)&&window.cdIsFreeFortuneFeatureKey(offer.featureKey)){grant();return;}
    var notice=document.getElementById('toss-face-period-notice');
    if(!notice){notice=document.createElement('p');notice.id='toss-face-period-notice';notice.setAttribute('role','alert');document.body.prepend(notice);}
    notice.textContent='이 추가 분석의 무료 이용 기간이 끝났어요.';notice.scrollIntoView({block:'center'});
  };`;
  let source=texts.join('\n;\n');
  // These inserts advertise a web checkout after the reading. The Toss frame
  // resolves the three deterministic follow-ups directly from the free policy.
  source=source.replace(/import\('\/js\/core\/saju\/crafted-product-details\.mjs'\)\.then\(function\(module\) \{[^\n]*\n[^\n]*mountCraftedStaticOffer[^\n]*\n\s*\}\);/g,'');
  source=source.replaceAll('🐷 5,000원 결제','이용 조건 확인').replaceAll('5,000원에 정밀 분석 보기','오관·점 정밀 분석 보기').replace('오관·점 정밀 분석을 5,000원에 열람','오관·점 정밀 분석 열기')
   .replace("price: '5,000원'","price: '이용 조건 확인'").replace('PLF_DEEPER_CTAS.map(function','PLF_DEEPER_CTAS.filter(cta=>cta.mode==="compat").map(function')
   .replace("const PLF_STORY_ASSET_BASE = '/fuctionassets/","const PLF_STORY_ASSET_BASE = 'https://code-destiny.com/fuctionassets/")
   .replace("const PLF_COMPAT_ASSET_BASE = '/fuctionassets/","const PLF_COMPAT_ASSET_BASE = 'https://code-destiny.com/fuctionassets/");
  const bridge=`const closeFace=window.closePhysiognomyApp, closePast=window.closePastLifeFaceApp;
   window.dispatchEvent(new Event('phy-toss-ready'));
   if(window.__phyTossMayiRecovery)selectPhyCourse('mayi');
   window.closePhysiognomyApp=()=>{closeFace();parent.postMessage('toss-face-close','*');};
   window.closePastLifeFaceApp=()=>{closePast();if(window.__tossFaceMode==='past')parent.postMessage('toss-face-close','*');};
   window.addEventListener('message',e=>{if(e.source===parent&&e.data==='toss-face-back'){const p=document.getElementById('pastlife-face-app');if(p&&p.style.display==='flex')window.closePastLifeFaceApp();else window.closePhysiognomyApp();}});
   if(window.__tossFaceMode==='past')window.openPastLifeFaceApp();else window.openPhysiognomyApp();`;
  const {code}=await transform(bootstrap+'\n'+source+'\n'+bridge,{minify:true,charset:'utf8',target:'es2022'});
  const bytes=gzipSync(code,{level:9});
  return {bytes,hash:createHash('sha256').update(bytes).digest('hex').slice(0,16)};
 }
 const load=()=>promise||=(pack());
 return {name:'toss-face-reading',resolveId(id){if(id===key)return '\0'+key;},
  async load(id){if(id==='\0'+key){const {hash}=await load();return 'export default '+JSON.stringify('/'+file+'?v='+hash);}},
  async configureServer(server){
   const art=await illustrations();
   server.middlewares.use(async(req,res,next)=>{
    const path=req.url?.split('?')[0].slice(1);
    if(art.has(path)){res.setHeader('Content-Type','image/webp');res.end(art.get(path));return;}
    if(path!==file)return next();
    res.setHeader('Content-Type','application/octet-stream');res.end((await load()).bytes);
   });
  },
  async generateBundle(){
   this.emitFile({type:'asset',fileName:file,source:(await load()).bytes});
   for(const [fileName,source] of await illustrations())this.emitFile({type:'asset',fileName,source});
  }
 };
}
