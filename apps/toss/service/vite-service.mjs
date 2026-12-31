// Browser URLs retain the revision. Vite and sharp need the canonical disk path.
export function episodeAssetPath(src,revision){
 const match=/^\/images\/master-episodes\/([a-z0-9-]+)\/[a-z0-9-]+\.webp(\?v=[a-z0-9]+)?$/.exec(src);
 if(!match || match[0]!==src || (match[2]||'')!==(match[1].startsWith('basic-')?'?v='+revision:'')){
  throw Error('Unexpected webtoon art path '+src);
 }
 return src.split('?')[0];
}

import {COMPAT_ART} from '../../../js/saju-compat-art.mjs';
import {heukwolFeature,sukuyoFeature} from './story-product-keys.mjs';
import {islandArtwork,islandDocument} from './island-loader.mjs';
import {secretHouseDocument} from './secret-house-loader.mjs';
import {extractRpgEngine} from './rpg-loader.mjs';
import {extractVillainBindings} from './section-bindings-loader.mjs';
import {extractIfaEngine} from './ifa-engine-loader.mjs';
import {readFile,readdir,stat} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname,sep,extname} from 'node:path';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {extractOmikujiEngine} from './omikuji-engine-loader.mjs';
import {hatHouses,hatImage} from '../../../lib/yeongnyangi/hat-houses.ts';
import {TOSS_WEBP_ART} from './bundle-art.mjs';
const publicRoot=fileURLToPath(new URL('../../../public/',import.meta.url)).replace(/[\\/]$/,'');
const shim=fileURLToPath(new URL('../canonical/next.jsx',import.meta.url)).replaceAll('\\','/');
const defaults={'next/image':'Image','next/link':'Link','next/dynamic':'dynamic'};
const asset=/["'`(\s,](\/(?:assets|images|icons|neo-operation-room|fuctionassets\/omikuji-charms)\/[^"'`)\s,]*)(?=["'`)\s,])/g;
const mime={'.webp':'image/webp','.avif':'image/avif','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.json':'application/json'};

// The same font bytes already exist in the original artwork tree. Resolve by
// content hash, preserving font family, weight and unicode ranges exactly.
export function localBrandFonts(){
 let fonts;
 async function localFiles(){
  if(!fonts)fonts=(async()=>{
   const folder=resolve(publicRoot,'assets/yeongnyangi/fonts'),map=new Map();
   for(const file of await readdir(folder))if(file.endsWith('.woff2'))map.set(createHash('sha256').update(await readFile(resolve(folder,file))).digest('hex').slice(0,12),'/assets/yeongnyangi/fonts/'+file);
   return map;
  })();
  return fonts;
 }
 return {postcssPlugin:'toss-local-brand-fonts',async Declaration(decl){
  if(decl.prop==='src'&&decl.value.includes('https://assets.code-destiny.com/Mulmaru.woff2')){
   decl.value=decl.value.replace('https://assets.code-destiny.com/Mulmaru.woff2','/fonts/Mulmaru.woff2');return;
  }
  if(decl.prop!=='src'||!decl.value.includes('https://assets.code-destiny.com/fonts/serif-'))return;
  const map=await localFiles();
  decl.value=decl.value.replace(/https:\/\/assets\.code-destiny\.com\/fonts\/(serif-(?:kr|latin))\/([a-f0-9]+)\.woff2/g,(_url,family,hash)=>{
   if(family==='serif-latin')return '/fonts/'+family+'/'+hash+'.woff2';
   const file=map.get(hash);if(!file)throw new Error('Original font missing: '+hash);return file;
  });
 }};
}

// yeongnyangiCardArt requests the original 600px `std` artwork. The WebP
// fallback is supported independently of AVIF and retains every card.
// The Worker and web site's manifest are never modified.
export function screenDeckManifest(manifest){
 const screen=card=>{const {files,avifFiles,integrity,sourceContentHash,...metadata}=card;return {...metadata,files:{std:files.std},avifFiles:{}};};
 // The Toss card renderer draws the card or its back; it never requests the standalone frame artwork.
 const {frame,...deck}=manifest;
 return {...deck,cards:manifest.cards.map(screen),back:screen(manifest.back)};
}

// ReadingIntro builds sample URLs from a card id. A literal directory prefix
// must resolve to the same mobile deck as the reader, not the entire web archive.
export function resolveScreenDeckReferences(refs,manifest){
 const {cards,back}=screenDeckManifest(manifest);
 for(const card of [...cards,back])refs.add(card.files.std);
}

// The sample renderer only compares its own visual paths and the tea artwork.
// Keep their original records, while leaving the shared web registry untouched.
export function sampleIntroductionArt(registry,samples){
 if(!registry['fortune-tea-house'])throw new Error('Tea sample artwork missing');
 const visuals=new Set(samples.map(sample=>sample.visual));
 return Object.fromEntries(Object.entries(registry).filter(([id,art])=>id==='fortune-tea-house'||visuals.has(art.image)));
}
export function responsiveIntroductionArt(registry,samples){
 const visuals=new Set(Object.values(registry).map(art=>art.image)),refs=new Set();
 for(const sample of samples){if(!visuals.has(sample.visual))continue;const widths=sample.visual===registry['fortune-tea-house']?.image?[320,480,640,960]:[960];for(const width of widths)refs.add(sample.visual.replace(/\.webp$/,`-${width}.webp`));}
 const ziwei=registry['ziwei-ai']?.cardImage;
 if(typeof ziwei!=='string'||!ziwei.endsWith('-320.webp'))throw new Error('Ziwei responsive artwork missing');
 for(const width of [320,480,640,960])refs.add(ziwei.replace('-320.webp',`-${width}.webp`));
 return [...refs];
}
export function isTea640Reference(ref){return /^\/images\/service-introductions\/tea-\$\{[^}]+\}-640\.webp$/.test(ref);}
export function privateNeoMethodArtWidth(ref){return /^\/neo-operation-room\/methods\/\$\{[^}]+\}-textless-v2-(320|640)\.webp$/.exec(ref)?.[1];}
export function isYeongnyangi640Reference(ref){return /^\/images\/service-introductions\/yeongnyangi-\$\{[^}\r\n]+\}-640\.webp(?=[`"'])/.test(ref);}

// Encode the same 600×900 screen artwork at high quality; never resize or
// replace the shared source. Retain original bytes if recompression is larger.
export async function screenTarotBytes(source,quality=85){
 const encoded=await sharp(source).webp({quality,effort:6,alphaQuality:100}).toBuffer();
 return encoded.length<source.length?encoded:source;
}

// Phone screens show the remaining art at most about 430 CSS pixels wide.
// Keep each URL and format. Never resize sheets whose code reads pixel offsets,
// frame cells or exact sizes, nor art a share canvas draws at full size.
export const PHONE_ART_WIDTH=780;
export const KEEP_ART_SIZE=/sprite|atlas|sheet|strip|map|-print|frames?\b|tiles?|expressions|tutorial|reactions|motion|pet-tree|스프라이트|시트|^images\/fortune-tea-house\/|^neo-operation-room\/sprites\/|^assets\/yeongnyangi\/original\/|^assets\/sharing\//i;
export async function phoneArtBytes(ref,source){
 if(KEEP_ART_SIZE.test(ref)||!/\.(?:webp|png|jpe?g)$/i.test(ref))return source;
 let meta;try{meta=await sharp(source,{animated:true}).metadata();}catch{return source;}
 if((meta.pages||1)>1||!(meta.width>PHONE_ART_WIDTH))return source;
 const image=sharp(source).resize({width:PHONE_ART_WIDTH});
 const encoded=meta.format==='png'?await image.png({compressionLevel:9}).toBuffer():meta.format==='jpeg'?await image.jpeg({quality:80,mozjpeg:true}).toBuffer():meta.format==='webp'?await image.webp({quality:72,alphaQuality:90}).toBuffer():source;
 return encoded.length<source.length?encoded:source;
}

// Settings shows this so a reviewer can match the running bundle to its commit.
// CI passes GITHUB_SHA; local builds ask git; the date is the KST build day.
export function tossBuildId(sha=process.env.GITHUB_SHA,now=Date.now()){
 let short=String(sha||'').trim().slice(0,7);
 if(!short){try{short=execFileSync('git',['rev-parse','--short=7','HEAD'],{cwd:fileURLToPath(new URL('.',import.meta.url)),encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{short='';}}
 return (short||'unknown')+' · '+new Date(now+9*3600e3).toISOString().slice(0,10);
}
export default function serviceCompat(){
 const references=new Set(['/fuctionassets/rune.webp','/js/birth-place-groups.js']);
 let privateArt=false;
 const storyAssets=new Map();
 let offlineArt=false;
 const storySource=src=>privateArt?'/__story-art'+src:offlineArt?src:'https://code-destiny.com'+src;
 return {name:'canonical-service-runtime',enforce:'pre',
  config(){return {define:{__TOSS_BUILD_ID__:JSON.stringify(tossBuildId())}};},
  configResolved(config){privateArt=config.mode==='private-simulation';offlineArt=config.mode==='toss-offline';},
  transform(code,id){
   if(id.includes('node_modules'))return;
   if(id.replaceAll('\\','/').endsWith('/components/fortune/ExternalImageGuide.tsx')){
    const image='src={art.image}',download='href={file}';
    if(!code.includes(image)||!code.includes(download)||!code.includes('`${brand}-character.png`'))throw new Error('Report guide image contract changed');
    const projection=fileURLToPath(new URL('./bundle-art.mjs',import.meta.url)).replaceAll('\\','/');
    code=`import {tossImageSource as tossReportImageSource} from ${JSON.stringify(projection)};\n`+code.replace(image,'src={tossReportImageSource(art.image)}').replace(download,'href={tossReportImageSource(file)}').replace('`${brand}-character.png`','`${brand}-character.webp`');
   }
   // Toss displays the same phone artwork as the reading picker. A dynamic
   // responsive prefix would otherwise include all desktop and thumbnail variants.
   if(id.replaceAll('\\','/').endsWith('/app/yeongnyangi/_components/ReadingIntro.tsx')){
    const hero=/src=\{'\/images\/service-introductions\/yeongnyangi-'\+art\+'-960\.webp'\}\s+srcSet=\{\[640,960\]\.map\([^\n]+?\)\}\s+sizes="[^"]+"/;
    if(!hero.test(code))throw Error('Reading cover responsive image contract changed');
    code=code.replace(hero,'src={`/images/service-introductions/yeongnyangi-${art}-640.webp`}');
   }
   // Miniapp samples retain the original fallback and the highest responsive
   // candidate. Tea keeps its shared hero sizes to avoid a second decode.
   if(id.replaceAll('\\','/').endsWith('/lib/marketing/render-result-samples.mjs')){
    const widths='?[320,480,640,960]:[320,640,960]';
    if(!code.includes(widths))throw new Error('Sample responsive artwork contract changed');
    code=code.replace(widths,'?[320,480,640,960]:[960]');
   }
   // Toss sells only through its in-app purchase. The shared pass preview names the
   // web PG on its card path; no Toss code reads that label, so the bundle omits it.
   if(id.replaceAll('\\','/').split('?')[0].endsWith('/app/_lib/billing-client.ts')){const label=/(["'`])PORTONE_V2_KG_INICIS\1/g;if((code.match(label)||[]).length!==4)throw new Error('Billing provider label contract changed');code=code.replace(label,'""');}
   if(id.replaceAll('\\','/').endsWith('/app/neo-consultation/NeoConsultationClient.tsx'))code=code.replace(/["'](\/(?:assets|images)\/[^"']+\.webp)["']/g,'"https://code-destiny.com$1"');
   if(id.replaceAll('\\','/').endsWith('/app/palm-reading/PalmDestinyMain.tsx'))code=code.replace(/["'](\/images\/(?:service-introductions\/palm-reading-960|expert-characters\/yeoni\/shooting-guide)\.webp)["']/g,'"https://code-destiny.com$1"');
   if(id.replaceAll('\\','/').endsWith('/lib/palm/palm-ui-state.js'))return code.replace('module.exports = {','export default {');
   if(id.replaceAll('\\','/').endsWith('/assets/yeongnyangi/tarot/v1/manifest.json'))return JSON.stringify(screenDeckManifest(JSON.parse(code)));
   if(/\.[jt]sx?(?:\?|$)/.test(id))code=code.replace(/process\.env\.NEXT_PUBLIC_EFFECTIVE_API_BASE_URL\b/g,JSON.stringify('https://code-destiny.com')).replace(/process\.env\.(?!NODE_ENV\b)[A-Z][A-Z_0-9]*/g,'undefined');
   if(id.replaceAll('\\','/').includes('/js/core/')&&code.includes('module.exports = api')){const name=code.match(/(?:globalThis|root)\.([\w]+) = api;/)?.[1];if(name)code+='\nexport default globalThis.'+name+';';}
   return code;
  },
  resolveId(id,importer){
   if(id.replaceAll('\\','/').endsWith('/lib/r2-public-url')&&/\/(?:neo-war-room|fortune-tea-house)\/data\/assets\.ts$/.test(importer?.replaceAll('\\','/')||''))return fileURLToPath(new URL('./character-room-art.ts',import.meta.url));
   if(id==='virtual:service-guide')return '\0toss-service-guide';
   if(id==='virtual:destiny-island')return '\0toss-destiny-island';
   if(id==='virtual:secret-house-page')return '\0toss-secret-house';
   if(id==='virtual:rpg-sheet')return '\0toss-rpg-sheet';
   if(id==='virtual:section-villain-bindings')return '\0toss-villain-bindings';
   if(id==='virtual:ifa-engine')return '\0toss-ifa-engine';
   if(id==='virtual:omikuji-engine')return '\0toss-omikuji-engine';
   if(id.endsWith('/service-introduction-art.json')&&importer){
    const from=importer.split('?')[0].replaceAll('\\','/');
    if(from.endsWith('/lib/marketing/render-result-samples.mjs'))return '\0toss-sample-intro-art';
    if(from.endsWith('/app/ziwei-ai/ZiweiAiClient.tsx'))return '\0toss-ziwei-intro-art';
   }
   const sourceId=id.startsWith('.')&&importer?resolve(dirname(importer.split('?')[0]),id):id;
   const normalized=sourceId.replaceAll('\\','/');
   if(/\/app\/components\/ReviewRewardBanner(?:\.[jt]sx)?$/.test(normalized))return fileURLToPath(new URL('./WebReviewReward.jsx',import.meta.url));
   if(/\/app\/components\/recommendations\/RecommendationResult(?:\.[jt]sx)?$/.test(normalized))return fileURLToPath(new URL('./WebOnlyRecommendations.jsx',import.meta.url));
   if(/\/app\/(?:components\/activation\/ResultBenefits|yeongnyangi\/_components\/ResultSharing)(?:\.[jt]sx)?$/.test(normalized))return fileURLToPath(new URL('./WebReviewReward.jsx',import.meta.url));
   if(/\/components\/fortune\/ConsultationShare(?:\.[jt]sx)?$/.test(normalized))return fileURLToPath(new URL('./WebReviewReward.jsx',import.meta.url));
   if(/\/components\/fortune\/SavedRecordLink(?:\.[jt]sx)?$/.test(normalized))return fileURLToPath(new URL('./SavedRecordLink.jsx',import.meta.url));
   if(normalized.endsWith('/app/neo-consultation/checkout'))return fileURLToPath(new URL('./neo-email-checkout.ts',import.meta.url));
   if(normalized.endsWith('/app/hooks/usePayment'))return fileURLToPath(new URL('./payment-state.jsx',import.meta.url));
   if(/\/app\/_lib\/auth-client(?:\.[jt]s)?$/.test(normalized)&&!importer?.split('?')[0].replaceAll('\\','/').endsWith('/apps/toss/service/auth-client.jsx'))return fileURLToPath(new URL('./auth-client.jsx',import.meta.url));
   if(normalized.endsWith('/app/_lib/billing-client'))return fileURLToPath(new URL('./billing.jsx',import.meta.url));
   // The web direct-payment runtime is excluded from the review bundle; see web-checkout-entry.js.
   if(/\/js\/core\/checkout-entry(?:\.js)?$/.test(normalized))return fileURLToPath(new URL('./web-checkout-entry.js',import.meta.url));
   if(id.replaceAll('\\','/').endsWith('/app/checkout/CheckoutClient'))return fileURLToPath(new URL('./Checkout.jsx',import.meta.url));
   if(id==='next/navigation'||defaults[id])return '\0toss-service:'+id;
  },
  async load(id){
   if(id==='\0toss-service-guide'){
    const canonical = async path => {
     const file = resolve(publicRoot, '..', path);
     this.addWatchFile(file);
     return import(pathToFileURL(file).href + '?v=' + (await stat(file)).mtimeMs);
    };
    const [{quickGuideStories, guideGroups}, {homeStories}, {readingComics}, {RECORD_SERVICES}, {masterEpisodes,basicEpisodeArtRevision}] = await Promise.all([
     canonical('lib/brand/service-guide-webtoon.mjs'), canonical('lib/brand/home-stories.mjs'),
     canonical('lib/brand/reading-comics.mjs'), canonical('lib/records/service-registry.js'),
     canonical('lib/brand/master-episodes.mjs'),
    ]);
    const artRoot = '/images/story-comics';
    const destinations = Object.fromEntries(homeStories.map(({id}) => [
     id, id === 'heukwol' ? '/heukwol/?consult=1' : RECORD_SERVICES.find(service => service.id === id).href,
    ]));
    // Only one-price consultations can show a store quote before selecting the reading.
    const featureKeys = Object.fromEntries(homeStories.filter(({id})=>!['tea','codex'].includes(id)).map(({id}) => [
     id, id === 'heukwol' ? heukwolFeature : id==='sukuyo-compat' ? sukuyoFeature : RECORD_SERVICES.find(service => service.id === id).featureKey,
    ]));
    storyAssets.clear();
    if(privateArt){
     const ids = new Set(quickGuideStories.map(s => s.comic).filter(id=>!masterEpisodes[id]));
     for(const id of ids){
      for(const [index] of readingComics[id].panels.entries()){
       const original = artRoot + '/' + id + '/' + (index + 1) + '.webp';
       storyAssets.set(original, {original, width:480});
      }
     }
     for(const episode of Object.values(masterEpisodes)){
      for(const {src} of [episode.cover,...episode.cuts]){
       const original=episodeAssetPath(src,basicEpisodeArtRevision);
       storyAssets.set(original,{original,width:360,quality:66});
      }
     }
    }
    return 'export const guideGroups='+JSON.stringify(guideGroups)+';export const quickGuideStories='+JSON.stringify(quickGuideStories)+
     ';export const featureKeys='+JSON.stringify(featureKeys)+';export const episodeOrigin='+JSON.stringify(storySource(''))+
     ';export const destinations='+JSON.stringify(destinations)+';export const artRoot='+JSON.stringify(storySource(artRoot))+';';
   }
   if(id==='\0toss-destiny-island'){
    const file=resolve(publicRoot,'destiny-island.html');this.addWatchFile(file);
    for(const ref of islandArtwork)references.add(ref);
    return 'export default '+JSON.stringify(islandDocument(await readFile(file,'utf8')))+';';
   }
   if(id==='\0toss-secret-house'){
    const file=resolve(publicRoot,'secret-house_real.html');this.addWatchFile(file);
    const packed=gzipSync(secretHouseDocument(await readFile(file,'utf8')),{level:9}).toString('base64');
    return `import {gunzipSync,strFromU8} from 'fflate';export default strFromU8(gunzipSync(Uint8Array.from(atob(${JSON.stringify(packed)}),c=>c.charCodeAt(0))));`;
   }
   if(id==='\0toss-rpg-sheet'){
    const files=['entertain-engine.js','destiny-profile.js'].map(name=>resolve(publicRoot,'../js',name));
    files.forEach(file=>this.addWatchFile(file));
    return extractRpgEngine(...await Promise.all(files.map(file=>readFile(file,'utf8'))));
   }
   if(id==='\0toss-villain-bindings'){
    const source=resolve(publicRoot,'../js/core/saju/section-client.js');this.addWatchFile(source);
    return extractVillainBindings(await readFile(source,'utf8'));
   }
   if(id==='\0toss-ifa-engine'){
    const source=resolve(publicRoot,'ifa-oracle.html');this.addWatchFile(source);
    return extractIfaEngine(await readFile(source,'utf8'));
   }
   if(id==='\0toss-omikuji-engine'){const source=resolve(publicRoot,'emoi_omikuji_v2.html');this.addWatchFile(source);return extractOmikujiEngine(await readFile(source,'utf8'));}if(id==='\0toss-sample-intro-art'||id==='\0toss-ziwei-intro-art'){const registry=JSON.parse(await readFile(resolve(publicRoot,'../lib/marketing/service-introduction-art.json'),'utf8'));if(id==='\0toss-ziwei-intro-art'){if(!registry['ziwei-ai'])throw new Error('Ziwei artwork missing');return `export default ${JSON.stringify({'ziwei-ai':registry['ziwei-ai']})};`;}const samples=JSON.parse(await readFile(resolve(publicRoot,'../lib/marketing/result-samples.json'),'utf8'));return `export default ${JSON.stringify(sampleIntroductionArt(registry,samples))};`;}if(!id.startsWith('\0toss-service:'))return;const name=id.slice('\0toss-service:'.length);return defaults[name]?`export {${defaults[name]} as default} from ${JSON.stringify(shim)};`:`export {useRouter,usePathname,useSearchParams} from ${JSON.stringify(shim)};`;},
  configureServer(server){server.middlewares.use(async(req,res,next)=>{
   let path;try{path=resolve(publicRoot,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}catch{return next();}
   if(!path.startsWith(publicRoot+sep)||!mime[extname(path)])return next();
   try{const bytes=await readFile(path);res.setHeader('Content-Type',mime[extname(path)]);res.end(bytes);}catch{next();}
  });},
  async generateBundle(_options,bundle){
   for(const [name,{original,width,quality=78}] of storyAssets){
    const source=await sharp(resolve(publicRoot,'.'+original)).resize({width,withoutEnlargement:true}).webp({quality}).toBuffer();
    this.emitFile({type:'asset',fileName:'__story-art'+name,source});
   }
   let tea640=false,yeongnyangi640=false;
   const privateMethodWidths=new Set();
   // Inspect the emitted chunks, not every imported module before tree shaking.
   // Otherwise dead catalog entries and navigation URLs copy whole art archives.
   for(const entry of Object.values(bundle)){
    const source=entry.type==='chunk'?entry.code:entry.fileName.endsWith('.css')?String(entry.source):'';
    if(source.includes('/fuctionassets/%EC%97%B0%EC%9D%B4%20%EC%BA%90'))references.add('/fuctionassets/연이 캐릭터 스프라이트 시트.webp');
    if(source.includes('/fuctionassets/saju-relationship-temptation-768.webp'))references.add('/fuctionassets/saju-relationship-temptation-768.webp');
    // The new-year hero paints this phone backdrop from CSS; Toss is phone-only, so the desktop copy stays out.
    if(source.includes('/fuctionassets/new-year-almanac-v1-960.webp'))references.add('/fuctionassets/new-year-almanac-v1-960.webp');
    // Recipe cards render public originals or separately packaged private mobile copies.
    // The shared recipe data builds these URLs dynamically. A directory prefix is not a file request.
    const recipeReader=entry.type==='chunk'&&Object.keys(entry.modules).some(id=>id.replaceAll('\\','/').endsWith('/src/RecipeReader.jsx'));
    const lotusReader=entry.type==='chunk'&&Object.keys(entry.modules).some(id=>id.replaceAll('\\','/').endsWith('/service/TossMoonlitLotus.jsx'));
    // The Yeongnyangi FAQ webtoon renders ReadingComic with its default local root, unlike the story library.
    if(entry.type==='chunk'&&Object.keys(entry.modules).some(id=>id.replaceAll('\\','/').endsWith('/YeongnyangiFaqToon.tsx'))){
     for(const name of await readdir(resolve(publicRoot,'images/story-comics/faq')))if(name.endsWith('.webp'))references.add('/images/story-comics/faq/'+name);
    }
    for(const match of source.matchAll(asset)){
     const ref=match[1];
     // The shared web reader streams these images, the simulation emits only its selected stories above.
     if(ref.startsWith('/images/story-comics')||ref.startsWith('/images/master-episodes/'))continue;
     if(lotusReader&&ref.startsWith('/assets/profile-pets/'))throw Error('Unscoped web pet art in Toss Moonlit Lotus');
     // The Moonlit Lotus adapter resolves each original to its web or private art URL.
     if(ref.startsWith('/assets/moonlit-lotus/'))continue;
     if(recipeReader&&ref.startsWith('/images/five-elements/'))continue;
    // ChemiCoreCard builds idol and emblem URLs from STAGE_BASE. Some builds
    // retain its parent constant too, which would pull in the web share kit.
    if(ref==='/images/destiny-bias'||ref==='/images/destiny-bias/'){
     references.add('/images/destiny-bias/stage/');continue;
    }
     const methodWidth=privateArt&&privateNeoMethodArtWidth(ref);
     if(methodWidth){privateMethodWidths.add(methodWidth);continue;}
     if(isTea640Reference(ref)){tea640=true;continue;}
     if(ref.startsWith('/images/service-introductions/yeongnyangi-${')&&isYeongnyangi640Reference(source.slice(match.index+match[0].indexOf(ref),match.index+512))){yeongnyangi640=true;continue;}
     const prefix=ref.split('${')[0];
     if(prefix.length>8&&prefix!=='/neo-operation-room/')references.add(prefix);
    }
   }
   const deckFolder='/assets/yeongnyangi/tarot/v1/';
   if(references.delete(deckFolder)){
    const manifest=JSON.parse(await readFile(resolve(publicRoot,'.'+deckFolder+'manifest.json'),'utf8'));
    resolveScreenDeckReferences(references,manifest);
   }
   // Original named LOVE CODE character portraits (including Korean spaces) are used by the web engine.
   if(Object.values(bundle).some(entry=>entry.type==='chunk'&&entry.code.includes('/fuctionassets/러브 코드/'))){
    references.add('/fuctionassets/love code.webp');
    for(const file of await readdir(resolve(publicRoot,'fuctionassets/러브 코드')))if(file.endsWith('.webp'))references.add('/fuctionassets/러브 코드/'+file);
   }
   if(privateMethodWidths.size){
    // The Neo room selects these two responsive widths from its active method.
    // Other independently requested method images still enter references above.
    for(const file of await readdir(resolve(publicRoot,'neo-operation-room/methods'))){
     const width=/-textless-v2-(320|640)\.webp$/.exec(file)?.[1];
     if(privateMethodWidths.has(width))references.add('/neo-operation-room/methods/'+file);
    }
   }
   if(tea640)for(const file of await readdir(resolve(publicRoot,'images/service-introductions')))if(/^tea-.+-640\.webp$/.test(file))references.add('/images/service-introductions/'+file);
   if(yeongnyangi640)for(const file of await readdir(resolve(publicRoot,'images/service-introductions')))if(/^yeongnyangi-.+-640\.webp$/.test(file))references.add('/images/service-introductions/'+file);
   // The relationship report uses five scene records from the shared web
   // compatibility registry; the other compatibility flows are not in this shell.
   if(references.delete('/images/compat-story/'))for(const art of Object.values(COMPAT_ART))references.add(art.src);
   // The free list (lib/marketing/free-promo.mjs) joins its poster names onto SI/FL prefixes, so the URL scan sees only the folders.
   if(references.has('/images/free-list/')){
    const promo=await readFile(resolve(publicRoot,'../lib/marketing/free-promo.mjs'),'utf8');
    for(const match of promo.matchAll(/\b(SI|FL) \+ '([a-z0-9-]+\.webp)'/g))references.add((match[1]==='SI'?'/images/service-introductions/':'/images/free-list/')+match[2]);
   }
   const artwork=JSON.parse(await readFile(resolve(publicRoot,'../lib/marketing/service-introduction-art.json'),'utf8'));
   const samples=JSON.parse(await readFile(resolve(publicRoot,'../lib/marketing/result-samples.json'),'utf8'));
   for(const ref of responsiveIntroductionArt(artwork,samples))references.add(ref);
   // The PDF exporter constructs one of the canonical cover filenames. Do not
   // mistake that expression for a request to package every service's artwork.
   if(references.delete('/images/service-introductions/')){
    const themes=await readFile(resolve(publicRoot,'../lib/pdf/report-cover-theme.ts'),'utf8');
    for(const match of themes.matchAll(/artwork:\s*'([^']+)'/g))references.add('/images/service-introductions/'+match[1]+'-960.webp');
   }
   // Original product disclosures fetch their authored manifest after opening.
   const catalogue=JSON.parse(await readFile(resolve(publicRoot,'../content/product-details/catalog.json'),'utf8'));
   const ids=new Set(Object.entries(catalogue.products).filter(([key])=>key.startsWith('fortune-tea-house-')||key==='neo-operation-room-consultation'||key==='fusion-fortune-consultation'||key==='love-secret-ai-consultation'||key==='life-book-ai-consultation'||key==='life-fortune-ai-consultation').map(([,id])=>id));
   for(const id of ids){
    const ref='/feature-details/crafted/'+id+'/manifest.json';
    const source=await readFile(resolve(publicRoot,'.'+ref),'utf8');
    references.add(ref);
    for(const match of source.matchAll(asset))references.add(match[1]);
   }
   const emitted=new Set();
   const hatFolder='/assets/yeongnyangi/hat/';
   if([...references].some(ref=>ref.startsWith(hatFolder))){
    const pictures=['invitation',...hatHouses.map(house=>house.id)].map(id=>hatImage(id));
    for(const original of [...pictures,hatFolder+'spirit-hat-v2.png']){
     const spirit=original.endsWith('.png'),fileName=original.slice(1).replace(/\.png$/,'.webp');
     const source=await sharp(resolve(publicRoot,'.'+original)).resize({width:spirit?320:480,withoutEnlargement:true}).webp({quality:72}).toBuffer();
     this.emitFile({type:'asset',fileName,source});
    }
   }
   async function sourceBytes(path){
    const ref=path.slice(publicRoot.length+1).split(sep).join('/');
    if(/^assets\/result-samples\/[^/]+\.jpg$/.test(ref)){
     return sharp(path).resize({width:780,withoutEnlargement:true}).jpeg({quality:84}).toBuffer();
    }
    if(/^assets\/yeongnyangi\/report-art\/[^/]+\.webp$/.test(ref)){
     const width=ref.endsWith('-print.webp')?1000:780;
     return sharp(path).resize({width,withoutEnlargement:true}).webp({quality:80}).toBuffer();
    }
    // Preserve original URLs, sprite coordinates and animation frames in both Toss bundles.
    if(/^images\/fortune-tea-house\/[^/]+\.webp$/.test(ref)){
     const source=await readFile(path);
     const mobile=await sharp(source,{animated:true}).webp({quality:76,alphaQuality:92}).toBuffer();
     return mobile.length<source.length?mobile:source;
    }
    // Portraits and service thumbnails occupy a phone-width card.
    if(/^images\/(?:service-introductions|master-profiles|expert-characters|consultation-editorial)\/.+\.webp$/.test(ref)){
     const source=await readFile(path);
     const mobile=await sharp(source).resize({width:privateArt?480:640,withoutEnlargement:true}).webp({quality:76,alphaQuality:96}).toBuffer();
     return mobile.length<source.length?mobile:source;
    }
    if(ref.startsWith('fuctionassets/러브 코드/'))return sharp(path).resize({width:640,withoutEnlargement:true}).webp({quality:82}).toBuffer();
    if(ref==='fuctionassets/love code.webp')return sharp(path).resize({width:800,withoutEnlargement:true}).webp({quality:82}).toBuffer();
    if(ref.startsWith('images/compat-story/'))return sharp(path).resize({width:640,withoutEnlargement:true}).webp({quality:82}).toBuffer();
    // Guardians occupy a 72px reading portrait; the map also supports pinch zoom.
    if(/^images\/destiny-island\/guardians\/[^/]+-v1\.webp$/.test(ref))return sharp(path).resize({width:240,withoutEnlargement:true}).webp({quality:85}).toBuffer();
    if(ref==='images/destiny-island/exploration-map-v3.webp')return sharp(path).resize({width:1200,withoutEnlargement:true}).webp({quality:84}).toBuffer();
    if(/^assets\/yeongnyangi\/tarot\/v1\/[A-Z]\d{2}-600\.webp$/.test(ref)){
     // The private phone preview keeps every card face at mobile display size.
     if(privateArt)return sharp(path).resize({width:480,withoutEnlargement:true}).webp({quality:78,effort:6}).toBuffer();
     return screenTarotBytes(await readFile(path));
    }
    if(ref==='assets/yeongnyangi/tarot/v1/back-600.webp')return sharp(path).webp({quality:88,effort:6}).toBuffer();
    // Keep the three animation frames aligned on mobile, including transparent edges.
    if(/^assets\/yeongnyangi\/readings\/[^/]+-loading-sprite-v1\.webp$/.test(ref))return sharp(path).resize({width:privateArt?1152:1536,withoutEnlargement:true}).webp({quality:privateArt?82:87,alphaQuality:100}).toBuffer();
    // The web waiting scene is displayed at most 416 CSS pixels wide.
    if(ref==='images/consultation-webtoons/heukwol/portraits/moon-library.webp')return sharp(path).resize({width:640,withoutEnlargement:true}).webp({quality:84}).toBuffer();
    // These portraits and scene covers fill at most the miniapp content width.
    if(/^images\/fusion-fortune\/[^/]+\.webp$/.test(ref)){
     const source=await readFile(path);
     const {width}=await sharp(source).metadata();
     if(width>800)return sharp(source).resize({width:800}).webp({quality:88,alphaQuality:100}).toBuffer();
     return source;
    }
    return phoneArtBytes(ref,await readFile(path));
   }
   const collect=async(folder,prefix)=>{
    for(const entry of await readdir(folder,{withFileTypes:true})){
     const path=resolve(folder,entry.name);
     if(path===resolve(publicRoot,'.'+hatFolder))continue;
     if(entry.isDirectory()){if(path.startsWith(prefix)||prefix.startsWith(path+sep))await collect(path,prefix);}
     else if(path.startsWith(prefix)&&mime[extname(path)]&&!emitted.has(path)){
      if(/^images\/psychotest\/bmovie-v1\/[a-z]+-960\.webp$/.test(path.slice(publicRoot.length+1).split(sep).join('/')))continue;
      if(Object.hasOwn(TOSS_WEBP_ART,'/'+path.slice(publicRoot.length+1).replaceAll('\\','/')))continue;
      emitted.add(path);this.emitFile({type:'asset',fileName:path.slice(publicRoot.length+1).replaceAll('\\','/'),source:await sourceBytes(path)});
     }
    }
   };
   for(const ref of references){
    const path=resolve(publicRoot,'.'+ref);
    if(!path.startsWith(publicRoot+sep)||ref.startsWith(hatFolder))continue;
    // WidgetPreview loads its art from assetOrigin. A directory reference would
    // otherwise make collect() package every full-resolution wallpaper as well.
    if(ref==='/assets/talismans/'||ref.startsWith('/assets/talismans/wishes/')||
       ref.startsWith('/assets/talismans/originals/')||ref.startsWith('/assets/talismans/widget/'))continue;
    let info;try{info=await stat(path);}catch{/* Dynamic filename prefix. */}
    if(info?.isFile()){if(!Object.hasOwn(TOSS_WEBP_ART,ref)&&!emitted.has(path)){emitted.add(path);this.emitFile({type:'asset',fileName:ref.slice(1),source:await sourceBytes(path)});}continue;}
    const folder=info?.isDirectory()?path:dirname(path);
    try{await collect(folder,path);}catch(error){if(error.code!=='ENOENT')throw error;}
   }
  },
 };
}
