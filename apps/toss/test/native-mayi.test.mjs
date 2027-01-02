import '../../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {mayiProduct, MAYI_LISTING, MAYI_SALE, isMayiSku, MAYI_FEATURE, MAYI_PRICE_KRW, MAYI_SUPPLY_KRW} from '../../../lib/toss-mayi-sale.mjs';
import {nativeProduct} from '../../../worker/toss/native-consultation.js';
import {approvedNativeTeaProduct, nativeTeaCatalog} from '../../../worker/toss/native-tea.js';
import {NEW_PURCHASES_AVAILABLE} from '../../../lib/toss-release.mjs';
import faceReading from '../canonical/face-reading.mjs';

const config=MAYI_LISTING;
test('the Worker catalog sells Mayi and the console-registered fixed-price consultations',()=>{
  assert.equal(MAYI_LISTING.sku,'ait.0000019957.1e361df5.76910b6d05.7555220693');
  assert.equal(MAYI_LISTING.priceEvidence,'https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products&inAppProductId=ait.0000019957.1e361df5.76910b6d05.7555220693');
  assert.equal(NEW_PURCHASES_AVAILABLE,true);
  assert.equal(isMayiSku(MAYI_LISTING.sku),true);
  assert.equal(isMayiSku('ait.other.product'),false);
  assert.equal(approvedNativeTeaProduct(MAYI_LISTING.sku),MAYI_SALE);
  assert.throws(()=>approvedNativeTeaProduct('ait.other.product'));
  assert.deepEqual(nativeTeaCatalog().filter(item=>item.available),[{
    id:'native:mayi:'+MAYI_FEATURE,name:'연이의 마의상법 심층 관상',
    sku:MAYI_LISTING.sku,featureKey:MAYI_FEATURE,approvedPriceKRW:9999,available:true,
  },{
    id:'native:new-year:new-year-ai-consultation',name:'신년운세 전문가 상담',
    sku:'ait.0000019957.ab912d15.2d4f90a19a.8708946445',featureKey:'new-year-ai-consultation',approvedPriceKRW:29997,available:true,
  },{
    id:'native:heukwol:heukwol-warning-consultation',name:'흑월의 경고',
    sku:'ait.0000019957.46e8ab7c.5576ec1ead.8708989231',featureKey:'heukwol-warning-consultation',approvedPriceKRW:49995,available:true,
  },{
    id:'native:fusion:fusion-fortune-consultation',name:'초융합 운세',
    sku:'ait.0000019957.f515861c.508a919903.8900641807',featureKey:'fusion-fortune-consultation',approvedPriceKRW:49995,available:true,
  }]);
});
test('only console-confirmed Mayi SKU at the approved Toss price qualifies',()=>{
  assert.equal(MAYI_SUPPLY_KRW,9090);
  assert.equal(MAYI_PRICE_KRW,9999);
  for(const change of [{approved:false},{sku:''},{priceEvidence:''},{sku:'ait.other.product'},{approvedPriceKRW:10000},{supplyPriceKRW:9000}]){
    assert.equal(mayiProduct({...config,...change}),null);
  }
  const item=mayiProduct(config);
  assert.equal(item.sku,MAYI_LISTING.sku);
  assert.equal(item.productId,'native:mayi:'+MAYI_FEATURE);
  assert.equal(nativeProduct(item,{featureKey:MAYI_FEATURE,pricing:{amountKRW:9999}}),item);
  assert.throws(()=>nativeProduct(item,{featureKey:MAYI_FEATURE,pricing:{amountKRW:10000}}));
});

const auth={_id:'identity',ownerId:'owner',environment:'SANDBOX'};
const requestId='mayi-01900000-1111-7111-8111-000000000042';
const orderId='01900000-1111-7111-8111-000000000042';
const id='a'.repeat(64);
const sections=Array.from({length:6},(_,i)=>({title:'관상 '+i,body:'저장한 상담 글 '+i}));
const state=globalThis.__mayiNativeTest={};
const stubs={
  './models.js':`export const TossNativeConsultation={findOne:query=>({lean:async()=>{
    const row=globalThis.__mayiNativeTest.row;
    return row&&Object.entries(query).every(([k,v])=>row[k]===v)?row:null;
  }})};`,
  './native-tea.js':`
  export const nativeOwnerFilter=(a,nativeService)=>({identityId:a._id,ownerId:a.ownerId,environment:a.environment,nativeService});
  export const prepareNativeConsultation=async(env,a,input,orderId,contract,service)=>({input,orderId,contract,service});
  export const verifiedIntent=async(e,a,row)=>{if(!row||row.status!=='paid'||globalThis.__mayiNativeTest.refunded)throw Error('UNVERIFIED');};
  `
};
const built=await build({entryPoints:[fileURLToPath(new URL('../../../worker/toss/native-mayi.js',import.meta.url))],
  bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'mayi-offline',setup(b){
    b.onResolve({filter:/.*/},a=>Object.hasOwn(stubs,a.path)?{path:a.path,namespace:'mock'}:null);
    b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:stubs[a.path]}));
  }}]});
const {prepareNativeMayi,readNativeMayi,mayiLibraryItem}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'));
test('Mayi stores only six text sections, reads the original after payment, and rejects wrong accounts or refunded orders',async()=>{
  for(const input of [{requestId,sections,photo:'photo'},{requestId,sections:sections.slice(1)},
    {requestId,sections:sections.map(s=>({...s,body:'data:image/png;base64,abc'}))},
    {requestId,sections:sections.map(s=>({...s,landmarks:[]}))}]){
    await assert.rejects(prepareNativeMayi({},auth,input),/INVALID_MAYI_REPORT/);
  }
  const receipt=await prepareNativeMayi({},auth,{requestId,sections});
  assert.deepEqual(receipt.input,{sections});
  assert.equal(receipt.contract.pricing.amountKRW,9999);
  assert.equal(receipt.service,'mayi');
  const altered=await prepareNativeMayi({},auth,{requestId,sections:sections.map(s=>({...s,body:'다른 상담'}))});
  assert.notEqual(receipt.contract.inputHash,altered.contract.inputHash);
  const identity={identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment,nativeService:'mayi',featureKey:MAYI_FEATURE};
  const purchase={...identity,_id:orderId,status:'PURCHASED'};
  assert.equal((await mayiLibraryItem({},auth,purchase)).href,'/animal/physio/?orderId='+orderId);
  state.row={...identity,_id:id,orderId,input:receipt.input,status:'prepared'};
  await assert.rejects(readNativeMayi({},auth,id),/UNVERIFIED/);
  state.row.status='paid';
  await assert.rejects(readNativeMayi({},{...auth,ownerId:'other'},id),/UNVERIFIED/);
  assert.deepEqual(await readNativeMayi({},auth,id),{sections});
  assert.equal((await mayiLibraryItem({},auth,{...purchase,requestId:id})).href,'/animal/physio/?intentId='+id);
  state.refunded=true;
  await assert.rejects(readNativeMayi({},auth,id),/UNVERIFIED/);
  await assert.rejects(mayiLibraryItem({},auth,{...purchase,requestId:id}),/UNVERIFIED/);
});

test('the sandbox bundle contains the Yeoni portrait and all animal plates',async()=>{
  const files=new Map();
  await faceReading().generateBundle.call({emitFile:({fileName,source})=>files.set(fileName,source)});
  assert.equal([...files.keys()].filter(name=>name.startsWith('images/physiognomy/animals/')).length,27);
  assert.ok(files.has('images/physiognomy/detective-yeoni.webp'));
  assert.ok(files.has('images/physiognomy/samjeong.webp'));
  const code=gunzipSync(files.get('assets/face-reading-runtime.gz')).toString();
  assert.ok(code.includes('toss-face-mayi-buy')&&code.includes('toss-face-mayi-result'));
  assert.equal(code.includes('crafted-product-details.mjs'),false);
});
