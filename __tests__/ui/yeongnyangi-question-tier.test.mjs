import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const built=await build({stdin:{contents:`export {saju} from './worker/yeongnyangi/fortune/saju/index';
export {products} from './worker/yeongnyangi/payments/catalog';
export {questionManifest,QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';
export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation';
export {consultationKinds,consultationManifest,consultationDomain,supportsKind} from './worker/yeongnyangi/fortune/consultation-kinds';
export {withQuestionTier,hasQuestionTier,QUESTION_TIER_MINIMUM_RATIO,questionTierLengthContract,QUESTION_TIER_V2_ENABLED,QUESTION_TIER_VERSION,QUESTION_TIER_COPY} from './worker/yeongnyangi/fortune/question-tier';
export {baseChapters,assignBaseChapters} from './worker/yeongnyangi/fortune/base-chapters';
export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const TODAY='2026-12-03';
const QUESTION='지금 다니는 회사를 그만두고 이직해도 될까요?';
const decision={version:m.QUESTION_POLICY_VERSION,category:'job_change',target:'self',horizon:'current',period:'',situation:'',options:'',constraints:'',confirmed:true};
const single=fish=>m.products.find(p=>p.domain==='saju'&&p.fishId===fish&&p.readingKind==='single');
const questionPlan=fish=>m.lifeConsultationManifest(single(fish),m.questionManifest('saju',fish,decision,undefined,QUESTION),{decision,question:QUESTION});
const fusionPlan=fish=>{const p=m.products.find(x=>x.fishId===fish&&x.readingKind!=='single');return [p,m.lifeConsultationManifest(p,m.consultationManifest(p))];};
const on={domain:'saju',asOf:TODAY,enabled:true};

test('플래그는 켜져 있고(2026-12-03), 꺼서 부르면 manifest 가 그대로다', () => {
 assert.equal(m.QUESTION_TIER_V2_ENABLED,true);
 for(const fish of ['mackerel','salmon','flounder','tuna']){
  const rows=questionPlan(fish);
  assert.deepEqual(m.withQuestionTier(rows,fish,{domain:'saju',asOf:TODAY,enabled:false}),rows);
  assert.equal(m.hasQuestionTier(m.withQuestionTier(rows,fish,{domain:'saju',asOf:TODAY})),true,'기본 호출은 계약을 붙인다');
  assert.equal(m.hasQuestionTier(rows),false);
 }
});

test('켜면 장 수는 그대로이고, 모든 장이 계약 핀과 기본 장 배정을 갖는다', () => {
 const plans=[...['mackerel','salmon','flounder','tuna'].map(f=>[single(f),questionPlan(f)]),...['assorted','omakase'].map(fusionPlan)];
 for(const [product,rows] of plans){
  const tiered=m.withQuestionTier(rows,product.fishId,{...on,domain:m.consultationDomain(product)});
  assert.equal(tiered.length,rows.length,`${product.fishId} 장 수`);
  assert.deepEqual(tiered.map(r=>r.id),rows.map(r=>r.id));
  assert.deepEqual(tiered.map(r=>r.targetChars),rows.map(r=>r.targetChars),'예산은 바뀌지 않는다');
  assert.ok(tiered.every(r=>r.questionTier?.version===m.QUESTION_TIER_VERSION&&r.questionTier.asOf===TODAY));
  const owned=new Set(tiered.flatMap(r=>r.baseChapters||[]));
  for(const base of m.baseChapters(m.consultationDomain(product)))assert.ok(owned.has(base.id),`${product.fishId}: 기본 장 ${base.title}`);
 }
});

test('질문 계층 장은 프롬프트 분량 계약에만 목표 하한의 80% 하한을 싣고 manifest 는 그대로다(분량 부족 2026-12-03)', () => {
 assert.equal(m.QUESTION_TIER_MINIMUM_RATIO,.8);
 for(const fish of ['mackerel','salmon','flounder','tuna']){
  const rows=questionPlan(fish),tiered=m.withQuestionTier(rows,fish,on);
  for(const [i,row] of tiered.entries()){
   assert.equal(row.minimumChars,rows[i].minimumChars,'manifest 하한은 바꾸지 않는다');
   assert.deepEqual(row.sections,rows[i].sections,'manifest 소절은 바꾸지 않는다');
   const contract=m.questionTierLengthContract(row),low=row.targetChars?.[0]||0;
   if(low)assert.ok(contract.minimum>0&&contract.minimum<=low*.8,fish+' '+row.key+' 장 하한 '+contract.minimum+'/'+low);
   assert.ok(contract.minimum>=(row.minimumChars||0),'기존 하한을 낮추지 않는다');
   for(const section of contract.sections||[]){const sl=section.targetChars?.[0]||0;if(sl)assert.ok(section.minimumChars>0&&section.minimumChars<=sl*.8,fish+' '+row.key+' 소절 하한');}
   assert.deepEqual(m.questionTierLengthContract(rows[i]),{minimum:rows[i].minimumChars||0,sections:rows[i].sections},'계약 없는 장은 그대로');
  }
  assert.match(tiered.find(r=>r.layoutRole==='answer').focus,/minimumChars 이상/);
 }
});
test('질문 답 장의 깊이는 등급마다 다르고, 추가 장은 질문 계층 역할을 받는다', () => {
 const answer=fish=>m.withQuestionTier(questionPlan(fish),fish,on).find(r=>r.layoutRole==='answer').focus;
 assert.match(answer('mackerel'),/근거 하나/);
 assert.match(answer('mackerel'),/월별 계획·장기 흐름은 다루지 않는다/);
 assert.doesNotMatch(answer('mackerel'),/근거 세 가지|선택지 2~3개/);
 assert.match(answer('salmon'),/근거 세 가지[\s\S]*반례[\s\S]*월별[\s\S]*선택지/);
 assert.match(answer('flounder'),/입장을 같은 기준으로 비교[\s\S]*신호/);
 assert.match(answer('tuna'),/다음 주기/);
 const tuna=m.withQuestionTier(questionPlan('tuna'),'tuna',on);
 assert.match(tuna.find(r=>r.key==='life-roadmap').focus,/12개월 월별 작전/);
 assert.match(tuna.find(r=>r.key==='life-review').focus,/체크리스트/);
 assert.match(tuna.find(r=>r.key==='life-decade').focus,/다음 대운/);
 const [omakase,rows]=fusionPlan('omakase');
 assert.match(m.withQuestionTier(rows,'omakase',{...on,domain:m.consultationDomain(omakase)}).find(r=>r.key==='life-disagreement').focus,/엇갈리는 이유/);
 assert.ok(Object.values(m.QUESTION_TIER_COPY).every(copy=>!/지금 바로|놓치|한정|마감/.test(copy)),'등급 비교 문구는 결제를 재촉하지 않는다');
});

test('모든 메뉴 kind 는 기본 장을 갖고, 메뉴 목차에도 빠짐없이 배정된다', () => {
 for(const [domain,kinds] of Object.entries(m.consultationKinds)){
  const product=domain==='fusion'?m.products.find(p=>p.fishId==='assorted'&&p.readingKind!=='single'):m.products.find(p=>p.domain===domain&&p.fishId==='tuna'&&p.readingKind==='single');
  for(const kind of kinds.filter(k=>m.supportsKind(product,k))){
   const bases=m.baseChapters(domain,kind.id);
   assert.ok(bases.length>=4,`${domain}/${kind.id}`);
   const rows=m.assignBaseChapters(m.consultationManifest(product,kind),domain,kind.id);
   const owned=new Set(rows.flatMap(r=>r.baseChapters||[]));
   for(const base of bases)assert.ok(owned.has(base.id),`${domain}/${kind.id}: ${base.title}`);
  }
 }
});

test('계약이 있는 사주 장만 명리 판단 패킷을 받는다', async () => {
 const context=await m.saju.calculate({personA:{birthDate:'1997-02-10',birthTime:'12:00',gender:'female',calendar:'solar'},readingMode:'personal'},{asOf:TODAY});
 const plain=questionPlan('salmon')[1];
 assert.ok(!m.selectChapterFacts(context,plain).some(f=>f.label==='sajuJudgement'));
 const tiered=m.withQuestionTier(questionPlan('salmon'),'salmon',on)[1];
 const judgement=m.selectChapterFacts(context,tiered).find(f=>f.label==='sajuJudgement');
 assert.ok(judgement?.value?.natal,'판단 패킷은 원국 판단을 담는다');
});
