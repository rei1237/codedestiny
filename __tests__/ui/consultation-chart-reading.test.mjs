import '../../scripts/lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {computeShinsal} from '../../lib/saju/natal-core/shinsal/index.mjs';
import {familyBranchPairs} from '../../lib/saju/family-branch-evidence.mjs';
import {answerVoiceBlock} from '../../worker/lib/consultation-answer-contract.js';

const require=createRequire(import.meta.url);
const bundle=await build({stdin:{contents:`export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';
export {personaPrompt} from './worker/yeongnyangi/providers/chapter';
export {readingCharts} from './worker/yeongnyangi/fortune/reading-presentation';
export {resolveAskPeriods} from './worker/yeongnyangi/fortune/ask/period';`,resolveDir:process.cwd()},
  bundle:true,format:'cjs',platform:'node',packages:'external',write:false});
const mod={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(require,mod,mod.exports);
const {selectChapterFacts,personaPrompt,readingCharts,resolveAskPeriods}=mod.exports;
const pillars={year:'乙丑',month:'壬午',day:'甲子',hour:null};
const month={pillar:'戊午',stemTenGod:'편재',start:{year:2026,month:6,day:5}};
const facts=Object.entries({pillars,monthlyLuck:[month],yearlyLuck:[{year:2026,pillar:'丙午',stemTenGod:'식신'}]})
  .map(([label,value])=>({label,id:'saju.'+label,value}));
const context={domain:'saju',calculatedAt:'2026-06-10',engineVersion:'fixture',facts,limitations:[]};
const chapter={id:'family',key:'family',ordinal:2,title:'가족',theme:'relations',systems:['saju'],tier:'tuna'};
const version='answer-voice-v5';

test('same natal pair is one placement; another natal pair and a transit remain distinguishable',()=>{
  const pairs=familyBranchPairs(computeShinsal({pillars,luckRows:[{scope:'월운',ganji:'戊午',year:2026,month:6}]}));
  const direct=pairs.filter(p=>p.scope==='year-month');
  assert.equal(direct.length,1);
  for(const name of ['원진','귀문','해']) assert.ok(direct[0].relations.includes(name));
  assert.ok(pairs.some(p=>p.scope==='other-natal'&&p.relations.includes('충')));
  assert.ok(pairs.some(p=>p.scope==='luck'&&p.year===2026&&p.month===6));
  assert.ok(pairs.every(p=>p.pair.every(node=>node.pillar!=='hour')));
  assert.deepEqual(familyBranchPairs(computeShinsal({})),[]);
});

test('only new relevant chapters receive positional evidence and the new Korean register',()=>{
  const select=(voice,spec=chapter)=>selectChapterFacts(context,spec,'general',voice).find(f=>f.label==='familyBranchRelations');
  assert.ok(select(version));
  assert.ok(select('answer-voice-v4')); // v4 로 고정된 주문과 저장본도 같은 근거를 쓴다.
  assert.ok(!select('answer-voice-v3'));
  assert.ok(!select(version,{...chapter,theme:'career'}));
  for(const register of ['banmal','honorific']){
    assert.match(personaPrompt(undefined,register,'answer-voice-v3'),/한 장에 한두 번/);
    assert.doesNotMatch(personaPrompt(undefined,register,version),/한 장에 한두 번/);
    assert.match(personaPrompt(undefined,register,version),/슬쩍 챙겨/);
  }
  const guide=answerVoiceBlock(version,{domains:['vedic']});
  assert.match(guide,/마하다샤와 안타르다샤/);
  assert.doesNotMatch(guide,/연지와 월지의 직접 관계/);
});

test('the chart and major-cycle overlap use the same solar-term month, including the final stored term',()=>{
 const july={...month,pillar:'己未',start:{year:2026,month:7,day:7}};
 const months=[month,july];
 const overlap={rule:'fixture',years:[],months:months.map(r=>({year:r.start.year,month:r.start.month,pillar:r.pillar}))};
 const ctx={...context,facts:context.facts.filter(f=>f.label!=='monthlyLuck').concat(
   {id:'saju.monthlyLuck',label:'monthlyLuck',value:months},{id:'saju.luckOverlap',label:'luckOverlap',value:overlap})};
 for(const [date,pillar] of [['2026-07-06',month.pillar],['2026-07-07',july.pillar],['2026-08-15',null]]){
  const spec={...chapter,version:'destiny-book-v6',theme:'timing',factSelectors:{saju:['monthlyLuck','luckOverlap']},timeScope:{start:date,end:date,years:[2026]}};
  const selected=selectChapterFacts(ctx,spec,'general',version);
  assert.deepEqual(selected.find(f=>f.label==='monthlyLuck')?.value?.map(r=>r.pillar)||[],pillar?[pillar]:[]);
  assert.deepEqual(selected.find(f=>f.label==='luckOverlap').value.months.map(r=>r.pillar),pillar?[pillar]:[]);
 }
});

test('a question covering a dasha transition carries the parent and both children in that window',()=>{
 const intervals=[['parent','2024-01-01','2030-01-01'],['first','2026-03-01','2026-05-08'],['second','2026-05-08','2026-12-03'],['outside','2027-01-01','2028-01-01']].map(([lord,start,end])=>({lord,start,end}));
 const ctx={...context,domain:'vedic',facts:[{id:'vedic.dashaPeriods',label:'dashaPeriods',value:intervals},{id:'vedic.vimshottariDasha',label:'vimshottariDasha',value:{periods:[]}}]};
 const spec={...chapter,systems:['vedic'],version:'destiny-book-v6',tier:'tuna',factSelectors:{vedic:['dashaPeriods','vimshottariDasha']},timeScope:{years:[2026],start:'2026-05-01',end:'2026-05-31'}};
 const selected=selectChapterFacts(ctx,spec,'general',version);
 assert.deepEqual(selected.find(f=>f.label==='dashaPeriods').value.map(r=>r.lord),['parent','first','second']);
 assert.ok(!selected.some(f=>f.label==='vimshottariDasha'));
});

test('stored period rows supply the notes, and no legacy table or candidate becomes a verdict',()=>{
  const analysis={contexts:{saju:context}};
  const current=readingCharts(analysis,[chapter],version)[0].groups;
  const old=readingCharts(analysis,[chapter],'answer-voice-v3')[0].groups;
  assert.ok(old.every(g=>g.items.every(i=>i.label!=='해석 근거')));
  assert.ok(current.some(g=>g.items.some(i=>i.value==='2026-06-05')&&g.items.some(i=>i.value.includes('편재'))));
  assert.ok(current.some(g=>g.items.some(i=>i.value.includes('식신'))&&g.items.some(i=>i.label==='부담이 될 때')));
  assert.deepEqual(resolveAskPeriods('그럼 내년 봄에 나갈까?', '2026-12-02',()=>[]).map(r=>[r.start,r.end]),[['2027-03-01','2027-05-31']]);
});
