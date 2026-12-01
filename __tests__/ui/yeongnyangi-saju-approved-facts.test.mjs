import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {approvedSajuLabels} from '../../worker/lib/saju-authority-consumer.js';

const require=createRequire(import.meta.url),Module=require('node:module');
const bundle=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:[
 "export {saju} from './worker/yeongnyangi/fortune/saju';",
 "export {withSajuCycleEvidence} from './worker/yeongnyangi/fortune/saju/cycle-evidence';",
 "export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';",
 "export {buildEvidencePacket} from './worker/yeongnyangi/fortune/ask/packet';",
 "export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';",
].join('\n')},bundle:true,write:false,format:'cjs',platform:'node'});
const loaded=new Module(path.resolve('yn-approved-chart-test.cjs'));
loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const {saju,withSajuCycleEvidence,selectChapterFacts,buildEvidencePacket,StructuredChapterProvider}=loaded.exports;
const self={birthDate:'1990-05-15',birthTime:'08:30',calendarType:'solar',gender:'female'};
const partner={...self,birthDate:'1988-11-02',birthTime:'',gender:'male'};
const today='2026-11-04';
const run=(personA,enabled,personB)=>saju.calculate({personA,personB,readingMode:personB?'compatibility':'personal'},
 {asOf:today,runtimeEnv:{SAJU_GYEOKGUK_AUTHORITY_V2:String(enabled)}});
const facts=c=>Object.fromEntries(c.facts.map(f=>[f.label,f.value]));
const selectors=['pillars','usefulGod','seasonalBalance','jong','strengthHeuristic','yearlyLuck'];
const chapter={id:'saju-grounded',version:'destiny-book-v4',title:'판단의 근거',ordinal:0,key:'base',theme:'timing',tier:'tuna',systems:['saju'],factSelectors:{saju:selectors}};
test('new chart, question packet, chapter provider and followup selection use the same approved natal candidates',async()=>{
 const on=await run(self,true),off=await run(self,false);
 const row=facts(on),baseline=facts(off),labels=approvedSajuLabels(row.pillars);
 assert.equal(on.approvedSajuProjection,'candidate-facts-v1');
 for(const label of ['pillars','dayMaster','fiveElements','tenGods','yearlyLuck','monthlyLuck','majorLuck','tombAnalysis'])
   assert.deepEqual(row[label],baseline[label],label);
 assert.deepEqual(row.jong,labels.jong);
 assert.equal(row.strengthHeuristic.score,labels.strengthScore);
 assert.deepEqual(row.usefulGod.candidates,labels.candidates);
 assert.equal(row.seasonalBalance.adjustment,labels.yongshinExplanation);
 assert.equal(row.seasonalBalance.advice,undefined);
 assert.equal(row.advancedFactors.gyeokguk.specialDecision,labels.specialDecision);
 assert.equal(row.tombAnalysis.natalAnalysisId,labels.natalAnalysisId);
 const current=withSajuCycleEvidence(on,today);
 const packet=buildEvidencePacket({contexts:{saju:current},today,tier:'tuna',birthTimeKnown:true,includeSajuCycles:true});
 assert.ok(packet.facts.some(f=>f.source.factId==='saju.usefulGod'));
 assert.doesNotMatch(JSON.stringify(packet),/daewun-yongshin-policy|물을? 기운으로 조절하면/);
 const requestInput={chapter,analysis:{contexts:{saju:current},signals:[],themes:[],question:'올해 일에서 어떤 선택이 좋을까?'},previous:[]};
 let request;
 await new StructuredChapterProvider({generate:async value=>{request=value;return {provider:'mock',model:'mock',result:{}};}}).generateChapter(requestInput);
 const selected=selectChapterFacts(current,chapter);
 const judge=selected.find(f=>f.label==='luckJudgement').value;
 assert.equal(judge.natal.yongsin,undefined);
 assert.equal(judge.periodVerdict,'not-evaluated');
 assert.ok(judge.periodSources.length);
 assert.ok(judge.periodSources.every(id=>selected.some(f=>f.id===id)));
 assert.match(request.system,/고정된 명반/);
 assert.ok(request.calculatedData.facts.some(f=>f.label==='luckJudgement'&&f.value.periodVerdict==='not-evaluated'));
 // A stored authority order made before this projection keeps its original judgement, even with approvedSajuRules.
 const historical={...current};delete historical.approvedSajuProjection;
 assert.ok(selectChapterFacts(historical,chapter).find(f=>f.label==='luckJudgement').value.natal.yongsin.yongsin);
 assert.equal(off.approvedSajuProjection,undefined);
});
test('compatibility keeps the two natal subjects distinct and unknown-hour inputs pending',async()=>{
 const c=await run(self,true,partner),values=facts(c),other=values.partnerChart;
 const own=approvedSajuLabels(values.pillars),theirs=approvedSajuLabels(other.pillars);
 assert.equal(other.pillars.hour,null);assert.equal(theirs.status,'pending');
 assert.equal(other.jong.isJong,null);assert.equal(other.strengthHeuristic.isStrong,null);assert.equal(other.strengthHeuristic.score,null);
 assert.deepEqual(other.usefulGod.candidates,[]);
 const compare=values.compatibility.seasonalComparison;
 assert.deepEqual(compare.selfJong,own.jong);assert.deepEqual(compare.partnerJong,theirs.jong);
 assert.deepEqual(compare.self,values.seasonalBalance);assert.deepEqual(compare.partner,other.seasonalBalance);
 assert.equal(values.compatibility.yongshinSupport.selfYongshin,own.yongshinLabel);
 assert.equal(values.compatibility.yongshinSupport.partnerYongshin,theirs.yongshinLabel);
});
