import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {coverageFocusText,COVERAGE_NO_REPEAT_RULE} from '../../lib/fusion-council/coverage-matrix.mjs';

// 영냥이 모둠·오마카세 정확도 계층(LIFE_ACCURACY_VERSION). 플래그 OFF 는 매니페스트·프롬프트가 바이트 단위로 같아야 한다.
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/life-consultation'; export * from './worker/yeongnyangi/fortune/life-consultation-contract'; export * from './worker/yeongnyangi/fortune/life-accuracy'; export {products} from './worker/yeongnyangi/payments/catalog'; export {consultationBudget,fusionPremiumManifest} from './worker/yeongnyangi/fortune/consultation-budget'; export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
const loaded=new Module(path.resolve('life-accuracy-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const fusion=m.products.filter(p=>p.readingKind!=='single');
const sha=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const ASOF='2026-12-03';
const fact=(domain,label,value)=>({id:`${domain}.${label}`,label,value});
const ctx=(domain,facts)=>({domain,engineVersion:'fixture',calculatedAt:ASOF,limitations:[],facts});
const contexts={
 saju:ctx('saju',[fact('saju','dayMaster','甲'),fact('saju','majorLuck',{cycles:[
  {index:1,pillar:'丁丑',startYear:2023,endYear:2032,startDate:'2023-07-05',endDate:'2033-07-04',isCurrent:true},
  {index:2,pillar:'丙子',startYear:2033,endYear:2042,startDate:'2033-07-05',endDate:'2043-07-04'},
  {index:3,pillar:'乙亥',startYear:2043,endYear:2052}]}),
  fact('saju','yearlyLuck',[{year:2026,pillar:'丙午'},{year:2027,pillar:'丁未'},{year:2031,pillar:'辛亥'}])]),
 ziwei:ctx('ziwei',[fact('ziwei','lifePalace','명궁'),fact('ziwei','majorLuck',[{palaceName:'부부궁',startAge:35,endAge:44},{palaceName:'형제궁',startAge:45,endAge:54}]),
  fact('ziwei','minorLuck',{baseYear:1989,entries:[{age:38,year:2026,palaceName:'재백궁'}]}),fact('ziwei','yearlyLuck',{year:2026,palaceName:'관록궁'})]),
 vedic:ctx('vedic',[fact('vedic','lagna','Leo'),fact('vedic','vimshottariDasha',{periods:[
  {lord:'Venus',startDate:'2013-01-01',endDate:'2033-01-01'},{lord:'Sun',startDate:'2033-01-01',endDate:'2039-01-01'}],
  currentAntardasha:{lord:'Mars',startDate:'2026-02-01',endDate:'2027-04-01'}})]),
 astrology:ctx('astrology',[fact('astrology','planets',[{name:'Sun',sign:'Leo'}]),fact('astrology','transits',{date:ASOF,aspects:[]})]),
 sukuyo:ctx('sukuyo',[fact('sukuyo','personA',{mansion:'角宿'})]),
 tarot:ctx('tarot',[fact('tarot','cards',[{name:'The Star',reversed:false}])]),
};
const consultation={version:1,topicId:'general',topicLabel:'',asOf:ASOF,timezone:'Asia/Seoul',questions:[]};
const request=async(chapter)=>{
 let sent;
 await new m.StructuredChapterProvider({generate:async value=>{sent=value;return {result:{},provider:'mock',model:'fixture'};}})
  .generateChapter({chapter,locale:'ko',analysis:{contexts,consultation,signals:[],themes:[]},previous:[]}).catch(()=>{});
 return sent;
};
const sent=r=>[r.system,r.domainRules,JSON.stringify(r.calculatedData),JSON.stringify(r.outputSchema),r.promptVersion,r.maxOutputTokens].join('\0');

// 정확도 계층 작업 시작 전(2026-12-03, base 3f39c07c41) 실측 기준값.
// 2026-12-15 consultation-voice 2.1 의도 변경으로 갱신: 페르소나·면책 지시 정리, 확장 장 지시문의 면책 문구 제거, 예방 장 "나를 돕는 조건" 제목.
// 2026-12-16 consultation-voice 2.4-0 의도 변경: answer-voice-v5(면책 지시 제거, 약점 → 도움)로 prompts 만 바뀐다.
// 2026-12-16 consultation-voice 10·11항 의도 변경: 공용 상담 안내에 확신·신비로움·중복 금지 문장을 더해 prompts 만 다시 바뀐다.
const BASELINE={manifests:'8cc998940a484af261a089fddb7a1fdfafba1983941ee423d5a6995a6259e14f',prompts:'6162258c2611710cae73cf6e020efa0c8745cc33cb49b64a112732343c139b16'};

test('flag off: every fusion manifest and fusion_all prompt stay byte-identical',async()=>{
 const manifests=fusion.map(p=>[p.id,m.lifeConsultationManifest(p,m.fusionPremiumManifest(p),{})]);
 assert.equal(sha(manifests),BASELINE.manifests);
 const all=fusion.find(p=>p.id==='fusion_all'),rows=m.lifeConsultationManifest(all,m.fusionPremiumManifest(all),{});
 const hash=createHash('sha256');
 for(const chapter of rows)hash.update(chapter.id+'\0'+sent(await request(chapter))+'\0');
 assert.equal(hash.digest('hex'),BASELINE.prompts);
});

const on=p=>m.lifeConsultationManifest(p,m.fusionPremiumManifest(p),{accuracy:true});
const off=p=>m.lifeConsultationManifest(p,m.fusionPremiumManifest(p),{});
const rulesOf=async chapter=>JSON.parse((await request(chapter)).domainRules);

test('flag on: chapter count, budgets and output tokens are unchanged; every chapter is stamped',()=>{
 for(const p of fusion){
  const a=off(p),b=on(p);
  assert.equal(b.length,a.length,p.id);
  assert.equal(b.length,p.id==='fusion_all'?45:35,p.id);
  b.forEach((row,i)=>{
   assert.equal(row.accuracyVersion,m.LIFE_ACCURACY_VERSION);
   for(const k of ['id','key','systems','targetChars','minimumChars','outputTokens','sections','factSelectors','editorialVersion'])assert.deepEqual(row[k],a[i][k],`${p.id} ${row.key} ${k}`);
  });
  assert.ok(a.every(row=>!('accuracyVersion' in row)&&!('crossFactSelectors' in row)),p.id);
 }
 assert.ok(m.lifeAccuracyEnabled({YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED:'TRUE'}));
 assert.ok(!m.lifeAccuracyEnabled({})&&!m.lifeAccuracyEnabled(undefined)&&!m.lifeAccuracyEnabled({YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED:'1'}));
});

test('flag on: system chapters carry their own coverage and rules; cross chapters carry the tables',()=>{
 const rows=on(fusion.find(p=>p.id==='fusion_all'));
 const structure=rows.find(r=>r.key==='life-saju-structure'),conditions=rows.find(r=>r.key==='life-ziwei-conditions');
 const expected=coverageFocusText({scope:'life',chapterKey:'life-saju-structure',systems:['saju']});
 assert.ok(expected&&structure.focus.includes(expected.replace(` ${COVERAGE_NO_REPEAT_RULE}`,'')));
 assert.ok(!structure.focus.includes(COVERAGE_NO_REPEAT_RULE));
 assert.match(structure.focus,/시기를 판단하지 않는다/);
 assert.equal(structure.crossFactSelectors,undefined);
 assert.deepEqual(conditions.crossFactSelectors,['timingRows']);
 assert.match(conditions.focus,/lifeAccuracy\.timingRows/);
 for(const key of ['life-comparison','life-disagreement','life-integration','life-current','life-decade','life-roadmap']){
  const row=rows.find(r=>r.key===key);
  assert.ok(row,key);
  assert.deepEqual(row.crossFactSelectors,['timingRows','transitionConcordance'],key);
  assert.match(row.focus,/같은 곳을 가리킨다/);
 }
});

// 2026-12-04: the accuracy path drops the early-stop sentence and appends lifeEvidenceSlots (multi-system) and lifeDepth.
const EARLY_STOP='새 정보가 부족하면 짧게 끝내며 분량을 채우지 않는다. ';
test('flag on: prompt prefix is unchanged apart from the early-stop sentence; accuracy keys come last',async()=>{
 const all=fusion.find(p=>p.id==='fusion_all'),a=off(all),b=on(all);
 for(const key of ['life-comparison','life-saju-structure','life-ziwei-conditions']){
  const i=b.findIndex(r=>r.key===key),x=await request(a[i]),y=await request(b[i]);
  assert.ok(x.system.includes(EARLY_STOP),key);
  assert.equal(y.system,x.system.replace(EARLY_STOP,''),key);
  assert.equal(y.maxOutputTokens,x.maxOutputTokens,key);
  assert.equal(y.promptVersion,`${x.promptVersion}-${m.LIFE_ACCURACY_VERSION}`,key);
  const rx=JSON.parse(x.domainRules),ry=JSON.parse(y.domainRules);
  assert.equal(Object.keys(ry).at(-1),'lifeDepth',key);delete ry.lifeDepth;
  if(b[i].systems.length>1){assert.equal(Object.keys(ry).at(-1),'lifeEvidenceSlots',key);delete ry.lifeEvidenceSlots;}
  else assert.ok(!('lifeEvidenceSlots' in ry),key);
  if(b[i].crossFactSelectors){assert.equal(Object.keys(ry).at(-1),'lifeAccuracy',key);delete ry.lifeAccuracy;}
  else assert.ok(!('lifeAccuracy' in ry),key);
  assert.ok(ry.narrativeTask.startsWith(rx.narrativeTask.replace(EARLY_STOP,'')),key);
  delete rx.narrativeTask;delete ry.narrativeTask;
  assert.deepEqual(ry,rx,key);
 }
});

test('timing table: windowed per system, shared long-period change years, no-calculation status',async()=>{
 const rows=on(fusion.find(p=>p.id==='fusion_all'));
 const t=(await rulesOf(rows.find(r=>r.key==='life-decade'))).lifeAccuracy;
 assert.equal(t.version,m.LIFE_ACCURACY_VERSION);
 assert.equal(t.status['사주'],'계산 있음');
 assert.match(t.status['숙요점'],/^해당 계산 없음/);
 assert.match(t.status['타로'],/^해당 계산 없음/);
 const pick=(system,relation,kind)=>t.timingRows.filter(r=>r.system===system&&r.relation===relation&&(!kind||r.kind===kind));
 assert.equal(pick('사주','current','대운')[0].label.includes('丁丑'),true);
 assert.equal(pick('사주','next','대운')[0].label.includes('丙子'),true);
 // 엔진이 소한 기준년으로 나이 구간을 연도로 바꾼 행(35~44세 → 2023~2032)을 그대로 옮긴다.
 assert.match(pick('자미두수','current','대한')[0].label,/35~44세/);
 assert.equal(pick('자미두수','next','대한')[0].start,'2033');
 assert.ok(pick('베다점','current').some(r=>r.kind==='안타르다샤'));
 assert.ok(!t.timingRows.some(r=>r.label.includes('乙亥')),'only current and next long periods');
 assert.ok(!t.timingRows.some(r=>r.kind==='세운'&&r.start?.startsWith('2031')),'only this and next year');
 const y2033=t.transitionConcordance.years.find(y=>y.year===2033);
 assert.deepEqual(y2033?.systems.map(s=>s.system).sort(),['베다점','사주','자미두수'].sort());
 assert.ok(t.timingRows.length<=24);
});

test('모둠 sees only its two systems; stored chapters without the stamp get no table',async()=>{
 const pair=fusion.find(p=>p.id==='fusion_saju_ziwei');
 const row=on(pair).find(r=>r.key==='life-comparison');
 const t=(await rulesOf(row)).lifeAccuracy;
 assert.deepEqual(Object.keys(t.status).sort(),['사주','자미두수'].sort());
 assert.ok(t.timingRows.every(r=>['사주','자미두수'].includes(r.system)));
 const stored=off(pair).find(r=>r.key==='life-comparison');
 assert.ok(!('lifeAccuracy' in await rulesOf(stored)));
 const noAsOf=m.lifeAccuracyEvidence(row,contexts,undefined);
 assert.deepEqual(noAsOf.timingRows,[]);
});

test('reading screen: per-chapter table is recomputed only for stamped chapters, never for earlier books',()=>{
 const product=fusion.find(p=>p.id==='fusion_all');
 assert.equal(m.lifeAccuracyByChapter(off(product),contexts,ASOF),undefined);
 const rows=on(product),view=m.lifeAccuracyByChapter(rows,contexts,ASOF);
 const expected=rows.filter(r=>r.crossFactSelectors?.length).map(r=>r.id);
 assert.deepEqual(Object.keys(view),expected);
 const decade=rows.find(r=>r.key==='life-decade');
 assert.deepEqual(view[decade.id],m.lifeAccuracyEvidence(decade,contexts,ASOF));
});

test('reading screen: the table appears once per distinct view, only in Korean books, with no-calculation systems listed',async()=>{
 const ui=await build({stdin:{contents:`export {default,concordancePlacement} from './app/yeongnyangi/_components/LifeTimingConcordance';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','react-dom'],logLevel:'silent'});
 const mod=new Module(path.resolve('life-concordance-ui-test.cjs'));mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(ui.outputFiles[0].text,mod.id);
 const product=fusion.find(p=>p.id==='fusion_all'),rows=on(product),views=m.lifeAccuracyByChapter(rows,contexts,ASOF);
 const placed=mod.exports.concordancePlacement(rows,rows.length,views,'ko');
 assert.ok(placed.size>0&&placed.size<=Object.keys(views).length);
 assert.equal(new Set([...placed.values()].map(v=>JSON.stringify(v))).size,placed.size);
 assert.equal(mod.exports.concordancePlacement(rows,rows.length,views,'en').size,0);
 assert.equal(mod.exports.concordancePlacement(rows,rows.length,undefined,'ko').size,0);
 assert.equal(mod.exports.concordancePlacement(rows,0,views,'ko').size,0,'unsaved chapters never show the table');
 const require=createRequire(import.meta.url),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const [index,view]=[...placed.entries()].find(([,v])=>v.timingRows?.length);
 const html=renderToStaticMarkup(React.createElement(mod.exports.default,{view,id:rows[index].id}));
 assert.match(html,/data-life-concordance/);assert.match(html,/체계별 시기 맞춰 보기/);
 assert.ok((html.match(/<li data-relation|<li data-concord|<li>/g)||[]).length>=view.timingRows.length);
 if(Object.values(view.status||{}).some(v=>v.startsWith('해당 계산 없음')))assert.match(html,/해당 계산 없음/);
});
