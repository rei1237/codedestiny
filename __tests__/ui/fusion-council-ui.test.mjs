import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {COUNCIL_DOMAIN_LABELS} from '../../lib/fusion-council/opinion-schema.mjs';
import {COUNCIL_SPEAKER_SYSTEMS} from '../../lib/fusion-council/council-v3.mjs';
import {FUSION_SYSTEM_KEYS} from '../../worker/lib/fusion-expert-contract.js';
import {buildFusionReportPlan} from '../../lib/pdf/fusion-report-plan.js';

// 초융합 v3 마스터 회의 화면(app/fusion-fortune/FusionCouncil.tsx)·PDF 회의 장·회의 없는 결과의 무변경.
const require=createRequire(import.meta.url),Module=require('node:module');
let loadedModule;
// next/image 는 Next 런타임이 있어야 그려진다. 의장의 중립 오브(ThreadAvatar)를 알아볼 수 있게 표식만 남긴다.
const nextImageStub={name:'next-image-stub',setup(b){b.onResolve({filter:/^next\/image$/},()=>({path:'next-image',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'import {createElement} from "react";export default function Image(props){return createElement("span",{"data-next-image":props.src});}',loader:'js',resolveDir:process.cwd()}));}};
async function load(){
 if(loadedModule)return loadedModule;
 const contents=`export * from './app/fusion-fortune/FusionCouncil';export {CouncilGlance,SystemEvidenceChips,DomainAgreementStrip} from './app/fusion-fortune/FusionCouncilGlance';export {buildCouncilPreview,buildFusionPreviewResult} from './lib/dev-preview/fixtures/fusion-fortune';`;
 const bundle=await build({stdin:{contents,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','react-dom'],plugins:[nextImageStub]});
 const loaded=new Module(path.resolve('fusion-council-ui-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
 return loadedModule=loaded.exports;
}
async function render(props,name='FusionCouncil'){
 const mod=await load(),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 return renderToStaticMarkup(React.createElement(mod[name],props));
}
const count=(html,pattern)=>(html.match(pattern)||[]).length;

test('client label maps stay equal to the server council originals',async()=>{
 const mod=await load();
 assert.deepEqual([...mod.COUNCIL_SYSTEMS],FUSION_SYSTEM_KEYS);
 assert.deepEqual(mod.COUNCIL_DOMAIN_NAMES,COUNCIL_DOMAIN_LABELS);
 for(const [speaker,systems] of Object.entries(COUNCIL_SPEAKER_SYSTEMS))assert.deepEqual(mod.councilSpeakerSystems(speaker),[...systems],speaker);
});

test('council chapter renders every turn, a neutral chair, the matrix and the timing timeline',async()=>{
 const {council,councilEvidence}=(await load()).buildCouncilPreview();
 const html=await render({council,evidence:councilEvidence});
 assert.equal(count(html,/data-speaker="/g),council.turns.length);
 const chair=html.slice(html.indexOf('data-speaker="chair"'));
 assert.match(chair.slice(0,chair.indexOf('</li>')),/의장/);
 assert.doesNotMatch(chair.slice(0,chair.indexOf('</li>')),/<img/,'chair has no master portrait');
 assert.match(chair.slice(0,chair.indexOf('</li>')),/data-next-image=/,'chair uses the neutral fusion orb');
 assert.equal(count(html,/<img /g),council.turns.length-1);
 assert.match(html,/모인 결론/);assert.match(html,/판단 기준: /);
 assert.ok(count(html,/data-status="split"/g)>=2,'split row highlighted in table and mobile list');
 assert.doesNotMatch(html,/data-domain="health"/,'domain without any evidence stays out of the matrix');
 for(const cell of ['agree','conflict','neutral','none'])assert.match(html,new RegExp(`data-cell="${cell}"`));
 assert.match(html,/data-zone="동조"/);assert.match(html,/data-zone="엇갈림"/);
 assert.match(html,/data-council-timeline-desktop/);assert.match(html,/data-council-timeline-mobile/);
 assert.match(html,/data-council-no-calculation[^>]*>.*숙요 · 점성 · 타로/);
 assert.match(html,/2025 – 2034/);assert.doesNotMatch(html,/34~43세/);assert.match(html,/2027-03 – 2029-11 무렵/);
});

test('turn order and count come from the data; missing evidence drops matrix and timeline',async()=>{
 const html=await render({council:{turns:[{speaker:'yeoni',line:'카드 한 줄'},{speaker:'chair',line:'정리'},{speaker:'musung',domain:'work',line:'대한 한 줄'}],consensus:'합의',split:[]}});
 assert.deepEqual([...html.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),['yeoni','chair','musung']);
 assert.match(html,/크게 갈린 영역은 없었습니다/);
 assert.doesNotMatch(html,/data-council-matrix|data-council-timeline/);
});

test('result thread shows the council only inside the Korean integrated reading chapter',()=>{
 const source=readFileSync('app/fusion-fortune/FusionResultThread.tsx','utf8');
 assert.match(source,/const council = voiced && result\.council\?\.turns\?\.length \? result\.council : undefined;/);
 assert.equal(count(source,/<FusionCouncil /g),1);
 assert.match(source,/\{key === "integratedReading" && council && <FusionCouncil council=\{council\} evidence=\{result\.councilEvidence\} \/>\}/);
});

test('dev preview adds the council only on request',async()=>{
 const {buildFusionPreviewResult}=await load();
 const plain=buildFusionPreviewResult('success',false),withCouncil=buildFusionPreviewResult('success',true);
 assert.equal('council' in plain.result,false);assert.equal('councilEvidence' in plain.result,false);
 assert.ok(withCouncil.result.council.turns.length>2);
 assert.equal(Object.keys(plain.result).some(k=>k.endsWith('DepthSection')),false);
 assert.equal(Object.keys(withCouncil.result).filter(k=>k.endsWith('DepthSection')).length,6);
});

test('PDF adds a council chapter only when the result has one',async()=>{
 const {buildFusionPreviewResult}=await load();
 const base=buildFusionPreviewResult('success',false).result,v3=buildFusionPreviewResult('success',true).result;
 const before=buildFusionReportPlan(base,{includeVisual:true}),after=buildFusionReportPlan(v3,{includeVisual:true});
 assert.equal(before.some(c=>c.kicker==='마스터 회의'),false);
 assert.deepEqual(after.filter(c=>c.kicker!=='마스터 회의'&&!c.kicker.includes(' 심화 · ')),before);
 assert.equal(after[after.findIndex(c=>c.kicker==='사주')+1].kicker,'사주 심화 · 십성 구조와 오행 균형');
 const chapter=after.find(c=>c.kicker==='마스터 회의');
 assert.equal(after.indexOf(chapter),after.findIndex(c=>c.kicker==='여섯 체계 통합 리딩')+1);
 const text=JSON.stringify(chapter.blocks);
 for(const line of ['네오: ','윤달: ','무성: ','연이: ','의장: ','모인 결론','관계 — ','(판단 기준: '])assert.ok(text.includes(line),line);
 assert.deepEqual(buildFusionReportPlan({...base,council:{turns:[],consensus:'x'}}),buildFusionReportPlan(base));
});

test('glance, evidence chips and domain strip read only stored structured data and hide when it is missing',async()=>{
 const {council,councilEvidence}=(await load()).buildCouncilPreview();
 const glance=await render({question:'이직할까요?',council,evidence:councilEvidence},'CouncilGlance');
 assert.match(glance,/data-council-glance/);assert.match(glance,/이직할까요\?/);
 assert.match(glance,/data-status="resolved"[^]*?>2<span[^>]*>영역/);assert.match(glance,/data-status="split"[^]*?>1<span/);
 assert.match(glance,/일 · <span class="whitespace-nowrap tabular-nums">2027-03 – 2027-09/);assert.doesNotMatch(glance,/2026 – 2027/,'crossed zones stay out of the together list');
 const bare=await render({council:{turns:[{speaker:'chair',line:'x'}],consensus:'합의',split:[{summary:'a'}]}},'CouncilGlance');
 assert.match(bare,/갈린 영역 <b[^>]*>1<\/b>/);assert.doesNotMatch(bare,/data-council-glance-zones/);
 const saju=await render({system:'saju',evidence:councilEvidence},'SystemEvidenceChips');
 assert.match(saju,/계산 근거/);assert.match(saju,/임오 대운/);assert.match(saju,/2027년 정미 세운/);assert.doesNotMatch(saju,/마하다샤/);
 assert.equal(await render({system:'astrology',evidence:councilEvidence},'SystemEvidenceChips'),'','no stored values, no chips');
 const consulted=await render({system:'astrology',evidence:{opinions:[{system:'astrology',domain:'work',evidenceIds:['astrology.expertEvidence.ascendant','astrology.expertEvidence.unknownKey']}]}},'SystemEvidenceChips');
 assert.match(consulted,/살핀 근거/);assert.match(consulted,/상승궁/);assert.doesNotMatch(consulted,/unknownKey/);
 const tarot=await render({system:'tarot',tarotCards:[{name:'바보',orientation:'upright'},{name:'마법사',orientation:'reversed'}]},'SystemEvidenceChips');
 assert.match(tarot,/바보/);assert.match(tarot,/마법사 \(역\)/);
 const career=await render({chapterKey:'careerSection',evidence:councilEvidence},'DomainAgreementStrip');
 assert.match(career,/data-council-domain-strip="work"/);assert.match(career,/결론 옮길 준비/);assert.equal(count(career,/data-cell="/g),6);
 const stance=await render({chapterKey:'lifeCycleSection',evidence:{matrix:{domains:{timing:{status:'split',conclusion:'conditional',cells:{saju:'agree'}}}}}},'DomainAgreementStrip');
 assert.match(stance,/결론 조건부/);assert.match(stance,/갈림/);
 assert.equal(await render({chapterKey:'healthSection',evidence:councilEvidence},'DomainAgreementStrip'),'','domain with no opinions stays hidden');
 assert.equal(await render({chapterKey:'careerSection'},'DomainAgreementStrip'),'');
});

test('result thread adds the glance, chips and domain strip only for council results',()=>{
 const source=readFileSync('app/fusion-fortune/FusionResultThread.tsx','utf8');
 assert.match(source,/\{council && !exporting && <li data-council-glance-row/);
 assert.match(source,/\{council && !exporting && chapter\.artKey === systemKey && systemKey !== "fusion" && <SystemEvidenceChips /);
 assert.match(source,/\{council && !exporting && \(DOMAIN_SECTION_KEYS as readonly string\[\]\)\.includes\(key\) && <DomainAgreementStrip /);
});
