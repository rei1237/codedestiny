import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {finalBody,sharedFeatureFixtures} from '../fixtures/records-reading-fixtures.mjs';
import {createHeukwolMock,HEUKWOL_MOCK_PROFILE} from '../../scripts/fixtures/mock-heukwol.mjs';

// Keep the real saved reader, legacy layout, paragraph formatter and version switch.
// No account, browser, PDF download or API is involved in this rendering test.
const stubs={
 'heukwol.module.css':'export default {}',
 image:'export default ()=>null',
 RemedyCaseCards:'export default ()=>null',
 HeukwolV3Result:'export default ()=>"V3 reader"',
 'profile-card-storage':'export const readDestinyProfileAccountId=()=>null',
 pdf:'export const exportHeukwolPdf=()=>{throw Error("unexpected PDF request")}',
};
const bundle=await build({
 entryPoints:['app/heukwol/SavedHeukwol.tsx'],bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic',
 external:['react','react/jsx-runtime'],
 plugins:[{name:'reader-only',setup(b){
  b.onResolve({filter:/.*/},({path})=>{
   const name=path.split('/').at(-1);
   if(Object.hasOwn(stubs,name))return {path:name,namespace:'stub'};
  });
  b.onLoad({filter:/.*/,namespace:'stub'},({path})=>({contents:stubs[path],loader:'js'}));
 }}],
});
const compiled={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(createRequire(import.meta.url),compiled,compiled.exports);
const render=value=>renderToStaticMarkup(createElement(compiled.exports.default,{value}));
const compact=sharedFeatureFixtures['heukwol-warning-consultation'];

function fullReport(){
 const run=createHeukwolMock();
 function call(route,body){
  let result;
  run(route,body,'mock-user',(status,data)=>{assert.equal(status,200);result=data;},new URLSearchParams());
  return result;
 }
 const input={profileId:HEUKWOL_MOCK_PROFILE.id,year:2027,question:'검증용 상담 질문입니다. 저장 결과를 다시 확인합니다.',requestId:'fixture-request'};
 call('POST /api/heukwol/prepare',input);
 let current=call('POST /api/heukwol/start',input);
 for(let i=1;i<27;i++)current=call('POST /api/heukwol/continue',{id:current.id});
 return current.report;
}

test('compact legacy records retain all saved passages without a fabricated count, month or PDF',()=>{
 const html=render(compact);
 for(const text of ['타고난 성향','조건부 경고','원인 해석','실행 조언','확인할 조건',finalBody,'저장된 월별 자료가 없어','PDF로 저장할 수 없어요']){
  assert.ok(html.includes(text),text);
 }
 assert.doesNotMatch(html,/본문 [\d,]+자|월 선택|전체 리포트 PDF 저장하기|undefined|NaN/);
});

test('a content-only chapter stays readable and a partial year opens its first usable month',()=>{
 const value=fullReport(),month=value.analysis.months[3];
 value.analysis.months=[{month:1},month];
 value.chapters=[{key:'month-4',title:'기록된 4월',content:finalBody}];
 const html=render(value);
 assert.match(html,/4월의 점검과 대응/);
 assert.match(html,/자료가 남아 있는 달만/);
 assert.ok(html.includes(finalBody));
 assert.doesNotMatch(html,/1월의 점검과 대응|올해 먼저 점검할 달|전체 리포트 PDF 저장하기|연이의 해석<\/h3>/);
});

test('legacy concatenated content is not repeated when monthly data is missing',()=>{
 const chapter=compact.chapters[0];
 const content=[chapter.warning,chapter.interpretation,chapter.strategy,...chapter.checkpoints].join('\n\n');
 const html=render({...compact,analysis:{},chapters:[{...chapter,content}]});
 assert.equal(html.split(chapter.warning).length,2);
});

test('complete legacy reports retain 27 chapters, all month buttons and the original PDF control',()=>{
 const html=render(fullReport());
 assert.equal((html.match(/id="chapter-mock-/g)||[]).length,27);
 assert.equal((html.match(/aria-pressed=/g)||[]).length,12);
 assert.match(html,/1월의 점검과 대응/);
 assert.match(html,/전체 리포트 PDF 저장하기/);
 assert.doesNotMatch(html,/저장된 월별 자료가 없어|PDF로 저장할 수 없어요/);
});

test('V3 and V4 still take the dedicated reader branch',()=>{
 for(const deliveryPlanVersion of [3,4])assert.match(render({...compact,deliveryPlanVersion}),/V3 reader/);
});
