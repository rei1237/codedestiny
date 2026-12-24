import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const built=await build({stdin:{contents:`export {saju} from './worker/yeongnyangi/fortune/saju/index';
export {buildSajuJudgement} from './worker/yeongnyangi/fortune/saju/judgement';
export {judgementFocus,JUDGEMENT_RULES} from './worker/yeongnyangi/fortune/ask/judgement-rules';
export {buildEvidencePacket} from './worker/yeongnyangi/fortune/ask/packet';
export {buildAskFirstChapterPrompt} from './worker/yeongnyangi/fortune/ask/prompt';
export {ASK_CATEGORIES} from './worker/yeongnyangi/fortune/ask/contracts';`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const {saju,buildSajuJudgement,judgementFocus,JUDGEMENT_RULES,buildEvidencePacket,buildAskFirstChapterPrompt,ASK_CATEGORIES}=
 await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const TODAY='2026-12-03';
const sample=(birthTime='12:00')=>saju.calculate({personA:{birthDate:'1997-02-10',birthTime,gender:'female',calendar:'solar'},readingMode:'personal'},{asOf:TODAY});
// 합성 명식: 천간 십성과 지지 본기만 지정한다. 판정 경계만 보려는 최소 사실이다.
const pillar=(stemTenGod,main)=>({pillar:'甲子',stemTenGod,primaryHiddenTenGod:main,hiddenStemTenGods:main?[{tenGod:main}]:[]});
const synthetic=(byPillar,isStrong)=>({domain:'saju',engineVersion:'test',limitations:[],facts:[
 {id:'p',label:'pillars',value:{year:'甲子',month:'甲子',day:'甲子',hour:'甲子'}},
 {id:'t',label:'tenGodsByPillar',value:byPillar},
 {id:'s',label:'strengthHeuristic',value:{isStrong}}]});
const grade=(j,name)=>j.patterns.find(p=>p.name===name)?.grade||'불성립';

test('식상생재: 투간·인접·신강이면 성립, 신약이면 경향, 떨어져 있어도 경향, 없으면 불성립', () => {
 const adjacent={year:pillar('정재','비견'),month:pillar('식신','비견'),day:pillar('일간','비견'),hour:pillar('비견','비견')};
 assert.equal(grade(buildSajuJudgement(synthetic(adjacent,true),{premium:true,today:TODAY}),'식상생재'),'성립');
 assert.equal(grade(buildSajuJudgement(synthetic(adjacent,false),{premium:true,today:TODAY}),'식상생재'),'경향');
 const apart={year:pillar('정재','비견'),month:pillar('비견','비견'),day:pillar('일간','비견'),hour:pillar('식신','비견')};
 assert.equal(grade(buildSajuJudgement(synthetic(apart,true),{premium:true,today:TODAY}),'식상생재'),'경향');
 const none={year:pillar('비견','비견'),month:pillar('비견','비견'),day:pillar('일간','비견'),hour:pillar('비견','비견')};
 const j=buildSajuJudgement(synthetic(none,true),{premium:true,today:TODAY});
 assert.equal(grade(j,'식상생재'),'불성립');
 assert.ok(j.patterns.every(p=>p.grade!=='불성립'),'불성립 패턴은 패킷에 남지 않는다');
});

test('지장간에만 있는 십성은 성립 근거가 되지 않는다', () => {
 const hiddenOnly={year:{...pillar('정재','비견'),hiddenStemTenGods:[{tenGod:'비견'},{tenGod:'식신'}]},month:pillar('비견','비견'),day:pillar('일간','비견'),hour:pillar('비견','비견')};
 const j=buildSajuJudgement(synthetic(hiddenOnly,true),{premium:true,today:TODAY});
 assert.equal(grade(j,'식상생재'),'경향');
 assert.ok(j.patterns.find(p=>p.name==='식상생재').evidence.some(e=>e.includes('지장간 식신')));
});

test('상관견관은 인성이 드러나면 성립하지 않고, 재다신약은 신약일 때만 성립한다', () => {
 const clash={year:pillar('비견','비견'),month:pillar('상관','비견'),day:pillar('일간','정관'),hour:pillar('비견','비견')};
 assert.equal(grade(buildSajuJudgement(synthetic(clash,true),{premium:true,today:TODAY}),'상관견관'),'성립');
 const guarded={...clash,hour:pillar('정인','비견')};
 assert.equal(grade(buildSajuJudgement(synthetic(guarded,true),{premium:true,today:TODAY}),'상관견관'),'경향');
 const wealth={year:pillar('정재','편재'),month:pillar('편재','비견'),day:pillar('일간','비견'),hour:pillar('비견','비견')};
 assert.equal(grade(buildSajuJudgement(synthetic(wealth,false),{premium:true,today:TODAY}),'재다신약'),'성립');
 assert.notEqual(grade(buildSajuJudgement(synthetic(wealth,true),{premium:true,today:TODAY}),'재다신약'),'성립');
});

test('실제 명식: 궁위 십성은 투간과 지장간을 나누고, 합충은 궁위를 달고 층으로 나뉜다', async () => {
 const j=buildSajuJudgement(await sample(),{premium:true,today:TODAY});
 assert.equal(j.natal.strength.isStrong,false);
 assert.match(j.natal.strength.basis,/오행 개수 아님/);
 const month=j.palaces.find(p=>p.palace==='월주');
 assert.equal(month.surface,'겁재');
 assert.equal(month.branchMain,'상관');
 assert.deepEqual(month.hidden,['정재','정관']);
 assert.equal(grade(j,'관살혼잡'),'성립');
 const clash=j.interactions.find(i=>i.id==='I.natal.축미충');
 assert.deepEqual(clash.palaces,['년주','일주']);
 assert.equal(clash.touchesSpousePalace,true);
 assert.deepEqual([...new Set(j.interactions.map(i=>i.layer))].sort(),['decade','month','natal','year']);
 assert.ok(j.luck.decade?.length,'프리미엄은 대운 판정을 읽는다');
 assert.ok(j.luck.overlap,'프리미엄은 대운×세운 겹침을 읽는다');
});

test('신살은 정본에서 오고, 주 판단에 연결된 것만 보조로 남는다', async () => {
 const j=buildSajuJudgement(await sample(),{premium:true,today:TODAY});
 assert.ok(j.shinsal.length>0&&j.shinsal.length<=8);
 const ids=new Set([...j.patterns.map(p=>p.id),...j.interactions.map(i=>i.id)]);
 for(const s of j.shinsal){
  assert.ok(s.supports.length>0,`${s.name}은 주 판단 없이 남았다`);
  assert.ok(s.supports.every(id=>ids.has(id)),`${s.name}의 근거 id가 패킷에 없다`);
 }
 // 금여(월지 寅)는 월지에 걸린 성립 패턴·원국 합충이 없어 빠진다.
 assert.ok(!j.shinsal.some(s=>s.name==='금여'));
});

test('프리미엄 아래는 용신·종격·대운 층을 싣지 않는다', async () => {
 const j=buildSajuJudgement(await sample(),{premium:false,today:TODAY});
 assert.equal(j.natal.usefulGod,undefined);
 assert.equal(j.natal.jong,undefined);
 assert.equal(j.luck.decade,undefined);
 assert.equal(j.luck.overlap,undefined);
 assert.equal(j.luck.natal?.yongsin,undefined);
 assert.ok(!j.interactions.some(i=>i.layer==='decade'));
});

test('출생시간 미상이면 시주 궁위·시주 합충·시주 신살을 싣지 않는다', async () => {
 const j=buildSajuJudgement(await sample(''),{premium:true,today:TODAY});
 assert.equal(j.timeUnknown,true);
 assert.ok(!j.palaces.some(p=>p.palace==='시주'));
 assert.ok(!j.interactions.some(i=>i.palaces.includes('시주')));
 assert.ok(!j.shinsal.some(s=>s.palace==='시주'));
});

test('ask 패킷은 계약이 켤 때만 판단 패킷을 싣는다', async () => {
 const ctx=await sample();
 const base={contexts:{saju:ctx},today:TODAY,tier:'mackerel',birthTimeKnown:true};
 assert.ok(!buildEvidencePacket(base).facts.some(f=>f.label==='sajuJudgement'));
 const on=buildEvidencePacket({...base,includeSajuJudgement:true}).facts.find(f=>f.label==='sajuJudgement');
 assert.ok(on);
 assert.equal(on.value.natal.usefulGod,undefined);
 assert.ok(on.tags.includes('love')&&on.tags.includes('money'));
});

test('규칙표는 16개 카테고리를 모두 덮고, 초점은 카테고리 궁위를 먼저 고른다', async () => {
 assert.deepEqual(Object.keys(JUDGEMENT_RULES).sort(),[...ASK_CATEGORIES].sort());
 for(const rule of Object.values(JUDGEMENT_RULES))assert.ok(rule.answerShape&&rule.forbidden&&rule.timing&&rule.primary.length);
 const j=buildSajuJudgement(await sample(),{premium:true,today:TODAY});
 const love=judgementFocus(j,'love');
 assert.deepEqual(love.palaces,['G.day']);
 assert.ok(love.patterns.includes('P.gwansal-honjap'));
 assert.ok(love.interactions.every(id=>j.interactions.find(i=>i.id===id).palaces.includes('일주')));
});
<<<<<<< HEAD
test('ask v4 패킷은 연애 시기 근거를 연애 계열 질문에만 싣고, 판단 근거의 기간 밖 합충 행을 프롬프트에서 뺀다', async () => {
 const base={includeSajuCycles:true,contexts:{saju:await sample()},today:TODAY,tier:'mackerel',birthTimeKnown:true,birthProfileAvailable:true};
 const stored=buildEvidencePacket(base),v4=buildEvidencePacket({...base,guide:'ask-first-chapter-v4',includeSajuJudgement:true});
 const romance=p=>[...p.facts,...p.timing].filter(a=>a.label.startsWith('romanceTiming'));
 assert.equal('guide' in stored,false);
 assert.ok(romance(stored).length&&romance(stored).every(a=>a.tags.includes('money')));
 assert.equal(v4.guide,'ask-first-chapter-v4');
 assert.ok(romance(v4).length&&romance(v4).every(a=>a.tags.join()==='love,reunion,marriage,compatibility,other'));
 const range={scale:'year',label:'2027년',start:'2027-01-01',end:'2027-12-31'};
 const consultation={asOf:TODAY,timezone:'Asia/Seoul',period:{kind:'requested',label:'2027년',start:range.start,end:range.end,ranges:[range],resolver:'ask-period-v1'},
  questions:[{id:'q1',text:'2027년 재물운은 어떤가요?',chapterId:'first'},{id:'q2',text:'연애는 언제 풀릴까요?',chapterId:'first'}]};
 const analysis={version:'ask-analysis-v1',source:'rules',questions:[{questionId:'q1',category:'money',needsTiming:true},{questionId:'q2',category:'love',needsTiming:true}]};
 const old=buildAskFirstChapterPrompt(consultation,analysis,stored),guide=buildAskFirstChapterPrompt(consultation,analysis,v4);
 assert.equal(old.version,'ask-first-chapter-v3');
 assert.ok(old.questions.every(q=>!('first' in q.answerGuide))&&!old.evidence.facts.some(f=>f.label==='sajuJudgement'));
 assert.equal(guide.version,'ask-first-chapter-v4');
 const judgement=guide.evidence.facts.find(f=>f.label==='sajuJudgement'),rows=new Set(judgement.value.interactions.map(i=>i.id));
 const [money,love]=guide.questions;
 assert.equal(money.answerGuide.first.factId,judgement.id);
 assert.deepEqual(love.answerGuide.first.palaces,['G.day']);
 assert.ok(money.factIds.includes(judgement.id)&&money.answerGuide.first.interactions.every(id=>rows.has(id)));
 // 상담일(2026-12)부터 요청 기간 끝(2027-12)까지의 세운·월운 합충만 남고, 원국 합충은 그대로다.
 assert.ok([...rows].some(id=>id.startsWith('I.natal.'))&&[...rows].some(id=>id.startsWith('I.year.2027.')));
 assert.ok(![...rows].some(id=>/^I\.month\.2026-(0\d|1[01])\./.test(id)));
 const offered=q=>new Set([...q.factIds,...q.timingIds]);
 const romanceIds=romance(v4).map(a=>a.id);
 assert.ok(romanceIds.every(id=>!offered(money).has(id))&&romanceIds.some(id=>offered(love).has(id)));
=======

test('월 합충 행만 끄면 월 판정(luck)과 다른 층은 그대로 남는다 (2026-12-25 참치 토큰)', async () => {
 const ctx=await sample();
 const full=buildSajuJudgement(ctx,{premium:true,today:TODAY});
 const lean=buildSajuJudgement(ctx,{premium:true,today:TODAY,monthInteractions:false});
 assert.ok(full.interactions.some(i=>i.layer==='month'));
 assert.ok(!lean.interactions.some(i=>i.layer==='month'));
 assert.deepEqual(lean.interactions,full.interactions.filter(i=>i.layer!=='month'));
 assert.deepEqual(lean.luck,full.luck);
 assert.deepEqual({...lean,interactions:null,shinsal:null},{...full,interactions:null,shinsal:null});
 assert.ok(JSON.stringify(lean).length<JSON.stringify(full).length);
>>>>>>> origin/main
});
