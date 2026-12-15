import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-12-15 consultation-voice 2.1e: deterministic supplements from stored facts, never a second provider call.
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/reading-supplement';export {TAROT_SPREAD_VERSION} from './worker/yeongnyangi/fortune/tarot/spread-v3';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const loaded=new Module(path.resolve('reading-supplement-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const compact=text=>text.replace(/\s+/g,'');
const LONG='다음 자리의 바보 역방향은 절벽 끝에서 발밑을 보지 않고 서두르는 모습이야. 정방향이면 가벼운 출발이지만 역방향이라 준비 없이 뛰어드는 무모함을 먼저 짚어. 다음 자리에 왔으니 서두르기 전에 한 번 더 확인하라는 말이고, 질문과 이으면 연락보다 준비가 먼저라는 뜻이야. 그러니 오늘은 보낼 말을 적어 두고 하루 묵힌 다음 다시 읽어 봐. 서두르지 않는 쪽이 바보 카드의 발걸음을 가볍게 만들어 줘.';
const tarot={domain:'tarot',facts:[{id:'tarot.tarotConsultation',label:'tarotConsultation',value:{version:m.TAROT_SPREAD_VERSION,cards:[
 {name:'별',orientation:'upright',positionKey:'now',positionLabel:'현재',positionQuestion:'지금 내 마음은 어디에 머물러 있나?',meaning:{keywords:['희망','회복','신뢰 재건']}},
 {name:'바보',orientation:'reversed',positionKey:'next',positionLabel:'다음',meaning:{keywords:['무모함','준비 부족','회피']}}]}}]};
const positions={ordinal:1,theme:'tarot',supplementVersion:'reading-supplement-20261215',sections:[{id:'evidence',title:'현재'},{id:'position-next',title:'다음'},{id:'flow',title:'흐름'}]};
const tarotBody=()=>({summary:'',analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:[],blocks:[
 {id:'evidence',title:'현재',paragraphs:['지금은 마음을 추스르는 때야.']},{id:'position-next',title:'다음',paragraphs:[LONG]},{id:'flow',title:'흐름',paragraphs:['짧아.']}]});

test('only a new manifest carries the marker, on every chapter, without touching the input',()=>{
 const rows=[{ordinal:0},{ordinal:1}],marked=m.withReadingSupplement(rows);
 assert.ok(marked.every(row=>row.supplementVersion===m.READING_SUPPLEMENT_VERSION));assert.ok(rows.every(row=>!row.supplementVersion));
 assert.equal(m.withReadingSupplement(marked),marked);assert.deepEqual(m.withReadingSupplement([]),[]);
});
test('a short position block reaches the per-card floor from its stored card; long and non-position blocks stay as written',()=>{
 const input={locale:'ko',chapter:positions,analysis:{contexts:{tarot}}};
 const out=m.supplementTarotPositions(tarotBody(),input);
 assert.equal(out.supplemented,1);
 const [now,next,flow]=out.body.blocks;
 assert.ok(compact(now.paragraphs.join(' ')).length>=m.TAROT_POSITION_MIN_CHARS);
 assert.match(now.paragraphs[0],/^지금은 마음을 추스르는 때야\. 현재 자리에는 별 정방향이 놓였어\. 별 정방향이 이 자리에서 건네는 열쇠말은 희망·회복·신뢰 재건이야\./);
 assert.deepEqual(next.paragraphs,[LONG]);assert.deepEqual(flow.paragraphs,['짧아.']);
 assert.equal(m.supplementTarotPositions(out.body,input).supplemented,0);
 assert.match(m.supplementTarotPositions(tarotBody(),{...input,voiceStyle:'honorific'}).body.blocks[0].paragraphs[0],/놓였어요\. .*신뢰 재건이에요\./);
 for(const other of [{...input,locale:'en'},{...input,analysis:{contexts:{tarot},consultation:{spirit:{}}}},{...input,chapter:{...positions,sections:[{id:'evidence',title:'답'}]}},{...input,chapter:{...positions,supplementVersion:undefined}}])
  assert.equal(m.supplementTarotPositions(tarotBody(),other).supplemented,0);
});
test('the opening temperament chapter quotes the engine facts it left out, once, and only for its own systems',()=>{
 const saju={domain:'saju',facts:[{id:'saju.pillarDetails',label:'pillarDetails',value:{day:{heavenlyStem:'癸',stemElement:'수'},month:{earthlyBranch:'寅'}}}]};
 const ziwei={domain:'ziwei',facts:[{id:'ziwei.palaces',label:'palaces',value:[{name:'명궁',mainStars:['자미','천부']}]}]};
 const astrology={domain:'astrology',facts:[{id:'astrology.planets',label:'planets',value:{Sun:{signKo:'물병자리'},Moon:{signKo:'물고기자리'}}},{id:'astrology.ascendant',label:'ascendant',value:{signKo:'쌍둥이자리'}}]};
 const body=text=>({summary:'요약',analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:[],blocks:[{id:'nature',title:'기질',paragraphs:[text,'둘째 문단이야.']}]});
 const chapter={ordinal:0,theme:'self',systems:['saju','ziwei'],supplementVersion:'reading-supplement-20261215',factSelectors:{saju:['dayMaster','pillars'],ziwei:['palaces[명궁]'],astrology:['ascendant','planets.Sun']}},analysis={contexts:{saju,ziwei,astrology}};
 const out=m.supplementTemperamentFacts(body('너는 조용히 오래 버티는 사람이야.'),{locale:'ko',chapter,analysis});
 assert.deepEqual(out.added,['saju','ziwei']);
 assert.equal(out.body.blocks[0].paragraphs[0],'너는 조용히 오래 버티는 사람이야. 네 원국의 중심인 일간은 계수(癸水)이고, 태어난 달의 기운인 월령은 인월(寅月)이야. 명궁의 주성은 자미·천부야.');
 assert.deepEqual(m.supplementTemperamentFacts(out.body,{locale:'ko',chapter,analysis}).added,[]);
 assert.deepEqual(m.supplementTemperamentFacts(body('계수 일간이라 물처럼 스며들어. 명궁 자미가 중심을 잡아.'),{locale:'ko',chapter,analysis}).added,[]);
 // 2.1g: a 연이·네오 order stores no speech level, so the added line takes the one its chapter is written in (합니다체 by default).
 for(const [text,ending] of [['바람처럼 움직이는 분입니다.','입니다.'],['바람처럼 움직이는 분이에요.','예요.'],['나는 바람 같은 사람.','입니다.']])
  assert.equal(m.supplementTemperamentFacts({...body(text),blocks:[{id:'nature',title:'기질',paragraphs:[text]}]},{locale:'ko',chapter:{...chapter,systems:['astrology']},analysis,persona:'yeoni'}).body.blocks[0].paragraphs[0],
   `${text} 태양은 물병자리, 달은 물고기자리, 상승점은 쌍둥이자리${ending}`);
 for(const other of [{locale:'en',chapter,analysis},{locale:'ko',chapter:{...chapter,ordinal:1},analysis},{locale:'ko',chapter,analysis:{...analysis,consultation:{questionSky:{}}}},{locale:'ko',chapter:{...chapter,supplementVersion:undefined},analysis},{locale:'ko',chapter:{...chapter,factSelectors:{saju:['fiveElements'],ziwei:['bureau']}},analysis}])
  assert.deepEqual(m.supplementTemperamentFacts(body('너는 조용한 사람이야.'),other).added,[]);
});
