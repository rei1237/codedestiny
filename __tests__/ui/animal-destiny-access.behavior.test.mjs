import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {FREE_FORTUNE_PROMO_EXPIRES_AT} from '../../lib/payment/free-fortune-policy.mjs';

const require = createRequire(import.meta.url);
const React = require('react');
const {act} = React;
const {createRoot} = require('react-dom/client');
const cutoff = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const key = 'animal-destiny-unlock';
const result = await build({
  stdin: {contents: `export {default as Result} from './app/saju/animal-destiny/components/AnimalResultScreen';
    export {fetchAnimalPaidReading} from './app/saju/animal-destiny/lib/paidReading';`, resolveDir:process.cwd()},
  bundle:true, write:false, format:'cjs', platform:'node', jsx:'automatic', external:['react','react/jsx-runtime'],
  plugins:[{name:'animal-fixtures', setup(b) {
    const mocks = {
      leaf:'export default ()=>null;',
      auth:'export const authFetch=(...args)=>globalThis.__animalFetch(...args);',
      seed:'export const readAiProfileSeed=()=>({});',
      locale:'export const getCurrentLoadingLocale=()=>"ko";',
    };
    for (const [filter,path] of [[/\/auth-client$/,'auth'], [/\/ai-prefill-seed$/,'seed'], [/\/loadingMessages$/,'locale'],
      [/\/DestinyIcon$|\/AnimalCompatibilityPanel$|\/TwelveAnimal(AdviceCard|DexGrid|ResultCard|ShareCard|Tabs)$/,'leaf']]) {
      b.onResolve({filter},()=>({path,namespace:'fixture'}));
    }
    b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({contents:mocks[path]}));
  }}],
});
const mod={exports:{}};
new Function('require','module','exports',result.outputFiles[0].text)(require,mod,mod.exports);
const {Result,fetchAnimalPaidReading}=mod.exports;
const input={birthDate:'1990-01-01',calendarType:'solar'};
const denied={ok:false,reason:'PAYMENT_REQUIRED',featureKey:key,coinPrice:70};

test('the existing server reading is the only source of full animal text, and a purchase link needs a real 402',async t=>{
  let clock=cutoff-1;
  t.mock.method(Date,'now',()=>clock);
  const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/saju/animal-destiny/'});
  globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const root=createRoot(document.getElementById('root'));
  const props={animal:{saju_stage:'장생',animal_ko:'호랑이'},twelveStages:{primary:'장생'},sajuResult:null,partner:{},onRetryPaid(){}};
  async function render(status,body){
    globalThis.__animalFetch=async(url,init)=>{
      assert.equal(url,'/api/saju/section');assert.equal(init.method,'POST');
      assert.equal(JSON.parse(init.body).featureKey,key);
      return {ok:status===200,status,json:async()=>body};
    };
    const paid=await fetchAnimalPaidReading(input);
    await act(async()=>root.render(React.createElement(Result,{...props,paid})));
    return document.querySelector('[data-animal-paid-lock]');
  }
  try {
    const first=await render(402,denied);
    assert.equal(first.querySelector('a'),null);
    clock=cutoff;
    await act(async()=>window.dispatchEvent(new window.Event('pageshow')));
    const locked=await render(402,denied);
    const link=locked.querySelector('a');
    assert.equal(link.getAttribute('href'),'/ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard');
    assert.match(link.textContent,/라이트 사주 풀이/);
    assert.doesNotMatch(locked.textContent,/70|코인/);
    assert.match((await render(401,{})).querySelector('a').getAttribute('href'),/^\/login\?redirect=/);
    for(const [status,body] of [[400,{requiresProfile:true}],[403,{}],[503,{}],[200,{ok:true,unlocked:false,featureKey:key,animal:{}}],[200,{ok:true,unlocked:true,featureKey:'other',animal:{}}]]){
      const unavailable=await render(status,body);
      assert.equal(unavailable.querySelector('a'),null);
      assert.ok(unavailable.querySelector('button'));
    }
    const reading={animalId:'tiger'};
    globalThis.__animalFetch=async()=>({ok:true,status:200,json:async()=>({ok:true,unlocked:true,featureKey:key,animal:reading})});
    assert.deepEqual(await fetchAnimalPaidReading(input),{status:'ready',reading});
  } finally {await act(async()=>root.unmount());dom.window.close();}
});
