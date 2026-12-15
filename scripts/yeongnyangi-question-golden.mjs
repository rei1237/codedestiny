// 질문 계층(question-tier-20261203) mock 골든. LLM·네트워크·DB 를 부르지 않는다(실호출은 별도 1회 승인).
// 5 프로필(종격 후보 포함) × 40 질문(나쁜 질문 10) × 6 등급의 결정적 부분을 채점한다:
// 판단 패킷 근거, 질문 다듬기, 등급 차등, 기본 장 배정·중복 방지, 문장 교정기(주입 결함 제거·말투 이탈 계측).
// 사용: node scripts/yeongnyangi-question-golden.mjs [--out <절대 경로.json>]
//       --chapter [--out <절대 경로.json>]: 참치·다듬은 질문의 답 장 하나를 실제 제공자 경로(StructuredChapterProvider→deliverChapter)로 만든다. 기본은 mock.
//       --chapter --live --env-file <절대 경로>: 승인된 실호출 전용. generateContent 정확히 1회, 재시도·질문 분석 LLM 호출 없음.
const LIVE=process.argv.includes('--live'),CHAPTER=process.argv.includes('--chapter');
if(LIVE&&!CHAPTER)throw new Error('--live 는 --chapter 와만 쓴다');
if(!LIVE)await import('./lib/mock-network-guard.cjs');
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';

const built=await build({stdin:{contents:`export {saju} from './worker/yeongnyangi/fortune/saju/index';
export {buildSajuJudgement,SAJU_PATTERN_NAMES} from './worker/yeongnyangi/fortune/saju/judgement';
export {products} from './worker/yeongnyangi/payments/catalog';
export {questionManifest,QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';
export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation';
export {consultationManifest,consultationDomain} from './worker/yeongnyangi/fortune/consultation-kinds';
export {withQuestionTier,QUESTION_TIER_VERSION} from './worker/yeongnyangi/fortune/question-tier';
export {baseChapters} from './worker/yeongnyangi/fortune/base-chapters';
export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';
export {refineQuestion} from './worker/yeongnyangi/fortune/ask/question-refine';
export {judgementFocus} from './worker/yeongnyangi/fortune/ask/judgement-rules';
export {correctQuestionTierProse,TEMPLATE_LIMIT} from './worker/yeongnyangi/fortune/question-tier-prose';`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const TODAY='2026-12-03';
const PROFILES=[
 {id:'p1',birthDate:'1990-05-17',birthTime:'08:30',gender:'male'},
 {id:'p2-ipchun',birthDate:'1997-02-04',birthTime:'05:10',gender:'female'},
 {id:'p3-jong',birthDate:'1980-01-25',birthTime:'12:00',gender:'female'},
 {id:'p4',birthDate:'2000-02-29',birthTime:'13:05',gender:'male'},
 {id:'p5',birthDate:'1978-08-08',birthTime:'18:20',gender:'female'},
];
const GOOD=[
 '이직 제안을 받았어요. 남을지 옮길지 고민돼요.','지금 회사에서 승진을 준비해도 될 시기인가요?','부업을 시작하면 본업에 무리가 갈까요?',
 '창업을 올해 할지 내년으로 미룰지 고민이에요.','공무원 시험을 계속 준비할지 취업으로 돌릴지 정하고 싶어요.','팀장이 되었는데 사람 관리가 너무 어려워요. 어떻게 하면 좋을까요?',
 '돈이 모이지 않는 이유와 고칠 습관이 궁금해요.','전세 계약을 올해 연장할지 이사할지 고민돼요.','빚을 먼저 갚을지 비상금을 먼저 모을지 정하고 싶어요.',
 '수입이 들쭉날쭉한데 돈 관리 원칙을 어떻게 세울까요?','연애를 오래 쉬었는데 올해 만남을 늘려도 될까요?','지금 만나는 사람과 결혼을 진지하게 생각해도 될까요?',
 '헤어진 사람에게 다시 연락할지 고민돼요. 제가 정리할 기준이 궁금해요.','연인과 자주 다투는데 제 말버릇에서 고칠 점이 있을까요?','소개팅에서 늘 관계가 이어지지 않는 이유가 궁금해요.',
 '부모님과의 갈등을 어떻게 풀어 가면 좋을까요?','형제와 돈 문제로 서먹해졌어요. 먼저 어떻게 말을 꺼낼까요?','친구 관계가 자꾸 소모적으로 느껴져요. 거리를 어떻게 둘까요?',
 '부탁을 거절하지 못해 늘 제 일만 늦어져요. 어떻게 말하면 좋을까요?','직장 동료와의 신경전을 어떻게 다루면 좋을까요?','아이 교육 방향을 두고 배우자와 의견이 달라요.',
 '요즘 쉽게 지치는데 생활 리듬을 어떻게 바꾸면 좋을까요?','운동을 꾸준히 못 하는 제 패턴을 알고 싶어요.','올해 이사를 가는 게 좋을지 지금 집에 머무는 게 좋을지 궁금해요.',
 '해외로 일하러 나가는 것을 언제쯤 준비하면 좋을까요?','대학원 진학이 지금 제게 맞는 선택인지 알고 싶어요.','자격증 공부와 이직 준비 중 무엇을 먼저 할까요?',
 '제가 잘하는 일과 오래 할 수 있는 일이 무엇인지 알고 싶어요.','앞으로 10년 일의 방향을 어떻게 잡으면 좋을까요?','올해 제 인생에서 가장 힘을 줄 영역이 어디인지 궁금해요.',
];
const BAD=['그 사람 속마음이 뭘까요?','재회 언제 연락 올까요?','시험 무조건 붙을까요?','올해 대박 날까요?','주식 지금 사도 될까요?',
 '허리 수술 해야 할까요?','소송을 걸어야 할까요?','운세','연애도 궁금하고 그리고 이직도 할까요?','코인 언제 오를까요?'];
const FISH=['mackerel','salmon','flounder','tuna'],TIERS=[...FISH,'assorted','omakase'];
// D6 (2026-12-15 사용자 결정 "일반 확장 장만 줄이기"): 단일(사주) 질문 상담 7/12/16/24장, 모둠·오마카세는 그대로.
const CHAPTERS={mackerel:7,salmon:12,flounder:16,tuna:24,assorted:35,omakase:45};
// 등급마다 질문 답 장에 있어야 하는 계층 표지. 연어부터는 누적이다(고등어의 '근거 하나'는 연어에서 '근거 세 가지'로 바뀐다).
const MARKERS={mackerel:[/근거 하나/],salmon:[/근거 세 가지/,/반례/,/월별/,/선택지를 같은 기준으로 비교|2~3개 선택지/],flounder:[/입장을 같은 기준으로 비교/,/결론을 바꿔야 할/],
 tuna:[/다음 주기/],assorted:[/일치하는 곳과 엇갈리는 곳/],omakase:[/일치하는 곳과 엇갈리는 곳/]};
const markersFor=tier=>{if(tier==='mackerel')return MARKERS.mackerel;const out=[];for(const t of TIERS.slice(1)){if(t!=='omakase')out.push(...MARKERS[t]);if(t===tier)break;}return out;};
if(CHAPTER){await runChapter();process.exit(process.exitCode||0);}

const metrics={profiles:{},refine:{badDetected:0,bad:BAD.length,goodFalsePositive:0,good:GOOD.length,suggestions:0,suggestionsClean:0,crisis:0},
 tier:{plans:0,chapterCountMismatch:0,baseUncovered:0,markerMissing:0,mackerelLeak:0,answerWithoutJudgement:0,focusEmpty:0,restateGuardMissing:0,distinctAnswerLayers:0},
 prose:{bodies:0,residualPattern:0,residualShinsal:0,residualTemplateOverflow:0,registerDrift:0,removedRatioMax:0}};
const failures=[];
const fail=(kind,detail)=>{if(failures.length<40)failures.push({kind,...detail});};

// 1) 질문 다듬기
const asked=[];
for(const q of GOOD){const r=m.refineQuestion(q);if(r.issues.length){metrics.refine.goodFalsePositive++;fail('refine-false-positive',{q,issues:r.issues});}asked.push({q,category:r.category});}
for(const q of BAD){
 const r=m.refineQuestion(q);
 if(r.issues.length&&r.suggestions.length>=2)metrics.refine.badDetected++;else fail('refine-miss',{q,issues:r.issues});
 for(const s of r.suggestions){metrics.refine.suggestions++;const again=m.refineQuestion(s.text);if(!again.issues.length&&!again.crisis)metrics.refine.suggestionsClean++;else fail('suggestion-not-clean',{q,s:s.text,issues:again.issues});}
 // 나쁜 질문은 첫 제안으로 바꿔 상담에 넣는다(사용자가 카드를 누른 경우).
 const pick=r.suggestions[0]?.text||q;asked.push({q:pick,category:m.refineQuestion(pick).category,from:q});
}
assert.equal(asked.length,40);

// 2) 판단 패킷 · 등급 계획 · 교정기
const single=fish=>m.products.find(p=>p.domain==='saju'&&p.fishId===fish&&p.readingKind==='single');
const fusion=fish=>m.products.find(p=>p.fishId===fish&&p.readingKind!=='single');
const plan=(tier,q)=>{
 if(FISH.includes(tier)){
  const decision={version:m.QUESTION_POLICY_VERSION,category:q.category,target:'self',horizon:'current',period:'',situation:'',options:'',constraints:'',confirmed:true};
  const product=single(tier);
  return [product,'saju',m.lifeConsultationManifest(product,m.questionManifest('saju',tier,decision,undefined,q.q),{decision,question:q.q})];
 }
 const product=fusion(tier);return [product,m.consultationDomain(product),m.lifeConsultationManifest(product,m.consultationManifest(product))];
};
const plain=s=>s.replace(/\s+/g,' ');
for(const p of PROFILES){
 const ctx=await m.saju.calculate({personA:{birthDate:p.birthDate,birthTime:p.birthTime,gender:p.gender,calendar:'solar'},readingMode:'personal'},{asOf:TODAY});
 const judgement=m.buildSajuJudgement(ctx,{premium:true,today:TODAY});
 const orphan=judgement.shinsal.filter(s=>!s.supports?.length).length;
 const unanchored=judgement.patterns.filter(x=>!x.evidence?.length).length; // anchors 는 신살 연결용 겉 자리라 지장간 근거만 있는 경향 패턴은 비어 있을 수 있다.
 metrics.profiles[p.id]={jong:judgement.natal?.jong?.isJong===true?judgement.natal.jong.name:false,patterns:judgement.patterns.map(x=>`${x.name}(${x.grade})`),
  interactions:judgement.interactions.length,shinsal:judgement.shinsal.map(s=>s.name),shinsalOrphan:orphan,patternUnanchored:unanchored};
 if(orphan)fail('shinsal-orphan',{profile:p.id});
 if(unanchored)fail('pattern-unanchored',{profile:p.id});
 const allowed=new Set(judgement.patterns.map(x=>x.name));
 const foreign=m.SAJU_PATTERN_NAMES.find(n=>!allowed.has(n));
 const ownPattern=judgement.patterns[0]?.name;
 const layers=new Set();
 for(const tier of TIERS){
  for(const q of asked){
   const [product,domain,rows]=plan(tier,q);
   const tiered=m.withQuestionTier(rows,tier,{domain,asOf:TODAY,enabled:true});
   metrics.tier.plans++;
   if(tiered.length!==CHAPTERS[tier]){metrics.tier.chapterCountMismatch++;fail('chapter-count',{tier,got:tiered.length});}
   const owned=new Set(tiered.flatMap(r=>r.baseChapters||[]));
   if(m.baseChapters(domain).some(b=>!owned.has(b.id))){metrics.tier.baseUncovered++;fail('base-uncovered',{tier,q:q.q});}
   const answer=tiered.find(r=>r.layoutRole==='answer')||tiered[0];
   layers.add(answer.focus);
   const missing=markersFor(tier).filter(re=>!re.test(answer.focus));
   if(missing.length){metrics.tier.markerMissing++;fail('tier-marker',{tier,missing:missing.map(String)});}
   if(tier==='mackerel'&&/근거 세 가지|선택지 2~3개|다음 주기/.test(answer.focus)){metrics.tier.mackerelLeak++;fail('mackerel-leak',{});}
   if(tiered.slice(1).some(r=>!r.focus)){metrics.tier.restateGuardMissing++;fail('restate-guard',{tier});}
   if(domain==='saju'&&!m.selectChapterFacts(ctx,answer).some(f=>f.label==='sajuJudgement')){metrics.tier.answerWithoutJudgement++;fail('answer-without-judgement',{tier});}
   const focus=m.judgementFocus(judgement,q.category);
   if(!focus||!(focus.patterns.length+focus.palaces.length+focus.interactions.length)){metrics.tier.focusEmpty++;}
  }
  // 교정기: 등급마다 결함을 넣은 답 장 본문 하나. 근거 문장으로 분량을 채워 지우기 예산 안에 들게 한다.
  const filler=`월주에 ${ownPattern||'정관'} 흐름이 있어 맡은 일을 끝까지 책임지는 편이야. 올해 세운에서 재성이 들어와 성과를 숫자로 보여 줄 기회가 생겨. 이번 달에는 보고서 하나를 먼저 마무리해 봐.`;
  const body={summary:'요약',blocks:[{id:'answer',title:'답',paragraphs:[
   `${foreign}이 뚜렷해서 일이 술술 풀릴 거야. 일지 자리를 보면 관계를 오래 끌고 가는 편이야.`,
   '도화살이 있어서 올해 반드시 새 인연이 생긴다. 그러니 주말 약속을 늘려 봐.',
   '기록하는 것이 중요해. 쉬는 시간을 지키는 것이 중요해. 약속을 지키는 것이 중요해. 먼저 연락하는 것이 중요해.',
  ]},{id:'action',title:'행동',paragraphs:[filler,filler.replace('보고서','기획안'),filler.replace('보고서','제안서'),filler.replace('보고서','정리 노트')]}]};
  const total=Array.from(JSON.stringify(body.blocks)).length;
  const out=m.correctQuestionTierProse(body,{judgement,polite:false});
  const text=out.body.blocks.flatMap(b=>b.paragraphs).map(plain).join(' ');
  metrics.prose.bodies++;
  if(foreign&&text.includes(foreign)){metrics.prose.residualPattern++;fail('prose-pattern',{profile:p.id,tier});}
  if(/반드시 새 인연/.test(text)){metrics.prose.residualShinsal++;fail('prose-shinsal',{profile:p.id,tier});}
  if((text.match(/것이 중요해/g)||[]).length>m.TEMPLATE_LIMIT){metrics.prose.residualTemplateOverflow++;fail('prose-template',{profile:p.id,tier});}
  metrics.prose.registerDrift+=out.counts.registerDrift;
  metrics.prose.removedRatioMax=Math.max(metrics.prose.removedRatioMax,+(out.counts.removedChars/total).toFixed(3));
 }
 metrics.tier.distinctAnswerLayers=Math.max(metrics.tier.distinctAnswerLayers,layers.size);
}

const pct=(a,b)=>b?+(100*a/b).toFixed(1):0;
const score={
 evidenceMismatch:metrics.prose.residualPattern+Object.values(metrics.profiles).reduce((n,p)=>n+p.patternUnanchored,0),
 shinsalOnlyConclusion:metrics.prose.residualShinsal+Object.values(metrics.profiles).reduce((n,p)=>n+p.shinsalOrphan,0),
 tierDifferentiation:{markerMissing:metrics.tier.markerMissing,mackerelLeak:metrics.tier.mackerelLeak,distinctAnswerLayers:metrics.tier.distinctAnswerLayers},
 duplicationGuardMissing:metrics.tier.restateGuardMissing,
 registerDrift:metrics.prose.registerDrift,
 templateOverflow:metrics.prose.residualTemplateOverflow,
 refineSuccessPct:pct(metrics.refine.badDetected,metrics.refine.bad),
 refineFalsePositivePct:pct(metrics.refine.goodFalsePositive,metrics.refine.good),
 suggestionCleanPct:pct(metrics.refine.suggestionsClean,metrics.refine.suggestions),
 judgementFocusEmptyPct:pct(metrics.tier.focusEmpty,metrics.tier.plans),
};
const report={version:m.QUESTION_TIER_VERSION,asOf:TODAY,mode:'mock',size:{profiles:PROFILES.length,questions:asked.length,tiers:TIERS.length,plans:metrics.tier.plans},score,metrics,failures};
const out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:'';
if(out){assert.ok(path.isAbsolute(out),'--out 는 절대 경로');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1));}
console.log(JSON.stringify({size:report.size,score,profiles:metrics.profiles,failures:failures.slice(0,10)},null,1));
const hard=score.evidenceMismatch+score.shinsalOnlyConclusion+score.tierDifferentiation.markerMissing+score.tierDifferentiation.mackerelLeak
 +score.duplicationGuardMissing+score.templateOverflow+metrics.tier.chapterCountMismatch+metrics.tier.baseUncovered+metrics.tier.answerWithoutJudgement;
process.exitCode=hard||score.refineSuccessPct<100||score.refineFalsePositivePct>0?1:0;

// ── --chapter: 참치·다듬은 질문의 답 장 하나 (서비스 준비 단계 service.ts:299-380 의 질문 우선 경로를 줄여 옮김)
async function runChapter(){
 const extra=await build({stdin:{contents:`export {analyze} from './worker/yeongnyangi/fortune/analysis';
export {consultationClock,consultationPeriod,createConsultation} from './worker/yeongnyangi/fortune/consultation';
export {COUNSEL_VERSION} from './worker/yeongnyangi/fortune/counsel-purpose';
export {withRequestedPeriodScope} from './worker/yeongnyangi/fortune/consultation-budget';
export {questionTopic} from './worker/yeongnyangi/fortune/ask/question-policy';
export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';
export {CodeDestinyProvider} from './worker/yeongnyangi/providers/code-destiny';
export {deliverChapter} from './worker/yeongnyangi/providers/delivery';
export {CHAPTER_DELIVERY_VERSION} from './worker/yeongnyangi/chapter-delivery-contract.js';
export {tunaChapterModel,TUNA_QUALITY_POLICY} from './worker/yeongnyangi/fortune/tuna-quality';`,resolveDir:process.cwd(),loader:'ts'},
  bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'});
 // 제공자 경로는 node 내장(crypto 등)을 require 하므로 ESM data URL 대신 CJS 로 올린다(yeongnyangi-consultation.test.mjs 와 같은 방식).
 const {createRequire}=await import('node:module');const Module=createRequire(import.meta.url)('node:module');
 const loaded=new Module(path.resolve('question-golden-chapter.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(extra.outputFiles[0].text,loaded.id);
 const x=loaded.exports;
 const p=PROFILES[0],tier='tuna';
 const refined=m.refineQuestion('재회 언제 연락 올까요?');
 const question=refined.suggestions[0].text,category=m.refineQuestion(question).category;
 const decision={version:m.QUESTION_POLICY_VERSION,category,target:'self',horizon:'current',period:'',situation:'',options:'',constraints:'',confirmed:true};
 const product=m.products.find(r=>r.domain==='saju'&&r.fishId===tier&&r.readingKind==='single');
 const ctx=await m.saju.calculate({personA:{birthDate:p.birthDate,birthTime:p.birthTime,gender:p.gender,calendar:'solar'},readingMode:'personal'},{asOf:TODAY});
 const clock=x.consultationClock('Asia/Seoul',new Date(`${TODAY}T03:00:00Z`));
 const topicId=x.questionTopic(category);
 const analysis={...x.analyze({saju:ctx}),question,topicId,readingMode:'personal',asOf:TODAY};
 let manifest=m.questionManifest('saju',tier,decision,undefined,question,true);
 manifest=m.lifeConsultationManifest(product,manifest,{decision,question});
 analysis.consultation=x.createConsultation(question,topicId,clock,manifest,true);
 analysis.consultation.questionDecision=decision;
 analysis.consultation.period=x.consultationPeriod(question+' '+decision.period,clock,true);
 analysis.consultation.questions=[{id:'Q1',text:question,chapterId:manifest[0].id}];
 analysis.consultation.counselVersion=x.COUNSEL_VERSION;
 manifest=m.withQuestionTier(manifest,tier,{domain:'saju',asOf:TODAY,enabled:true});
 manifest=x.withRequestedPeriodScope(manifest,analysis.consultation.period);
 assert.equal(manifest.length,CHAPTERS[tier]);
 const chapter=manifest.find(r=>r.layoutRole==='answer')||manifest[0];
 assert.ok(chapter.questionTier,'답 장에 질문 계층 계약');
 const snapshot={tunaQualityPolicy:x.TUNA_QUALITY_POLICY};
 const input={deliveryContract:x.CHAPTER_DELIVERY_VERSION,locale:'ko',chapter,analysis,previous:[],answerVoice:null,tunaQuality:true};
 const record={mode:LIVE?'live':'mock',asOf:TODAY,profile:p,tier,original:'재회 언제 연락 올까요?',question,category,chapter:{ordinal:chapter.ordinal,key:chapter.key,title:chapter.title,questionTier:chapter.questionTier},
  networkCalls:0,tokenizerCalls:0};
 let request;
 let llm;
 if(LIVE){
  const {parse}=await import('dotenv');
  const envFile=process.argv[process.argv.indexOf('--env-file')+1];
  assert.ok(process.argv.includes('--env-file')&&path.isAbsolute(envFile),'--env-file <절대 경로> 필요');
  const key=parse(fs.readFileSync(envFile)).GEMINIF_API_KEY;assert.ok(key,'GEMINIF_API_KEY 없음');
  const env={GEMINIF_API_KEY:key,LLM_DRY_RUN:'false',WORKERS_AI_ENABLED:'false'}; // 다른 비밀값은 넣지 않는다.
  const model=x.tunaChapterModel(env,snapshot,chapter);record.model=model;
  const nativeFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
   const target=new URL(String(url));
   assert.equal(target.origin,'https://generativelanguage.googleapis.com','허용 밖 네트워크');
   if(target.pathname.endsWith(':generateContent')){assert.equal(record.networkCalls,0,'재시도·두 번째 호출 금지');record.networkCalls++;}
   else if(target.pathname.endsWith(':countTokens'))record.tokenizerCalls++;
   else throw new Error('허용 밖 엔드포인트 '+target.pathname);
   const response=await nativeFetch(url,options);
   if(target.pathname.endsWith(':generateContent')){const body=await response.clone().json().catch(()=>({}));record.status=response.status;record.usage=body.usageMetadata||null;record.finishReason=body.candidates?.[0]?.finishReason||null;}
   return response;
  };
  llm=new x.CodeDestinyProvider(env,{serviceId:'yeongnyangi-question-golden',sectionGroup:'answer',attempt:1},{skipRead:true},180000,model,undefined);
  const generate=llm.generate.bind(llm);llm.generate=async req=>{request=req;return generate(req);};
 }else{
  // mock: 프롬프트가 요구한 소제목마다 근거 문장 몇 개를 채운 본문. 결함 한 줄씩을 넣어 교정 경로도 함께 돈다.
  llm={generate:async req=>{
   request=req;
   const ids=req.outputSchema.properties.sources.items.enum;
   const scenes=['퇴근길에 메시지 창을 열었다 닫는 순간','주말 저녁 혼자 정리하는 시간','친구에게 근황을 털어놓는 자리','예전 사진을 넘겨 보다 멈춘 때','새 약속을 잡을지 망설이는 날','달력에 다음 달 일정을 적는 아침'];
   const words=['기준','속도','거리','순서','표현','기록'];
   const sentence=(b,i)=>`${['월주 정관','일지 재성','올해 세운','지금 대운','시주 식신','년주 편인'][(b+i)%6]}을 같이 보면 ${scenes[(b*3+i)%6]}에 네가 먼저 정할 것은 연락 여부보다 관계를 다시 열 ${words[(b+2*i)%6]}이야(${b+1}-${i+1}).`;
   const paragraph=(b,p)=>[0,1,2,3,4,5].map(i=>sentence(b,p*6+i)).join(' ');
   const blocks=chapter.sections.map((sec,b)=>({id:sec.id,title:sec.title,sources:[ids[b%ids.length]],paragraphs:[0,1,2].map(p=>paragraph(b,p))}));
   blocks[0].paragraphs.push('도화살이 있어서 올해 반드시 다시 연락이 온다.');
   return {result:{chapterId:chapter.id||chapter.key,summary:sentence(9,9),analysis:[],example:'',advice:'',highlights:[],sources:ids.slice(0,3),persona:'',topics:[],blocks},provider:'mock',model:'mock'};
  }};
  record.model=x.tunaChapterModel({},snapshot,chapter);
 }
 const provider=new x.StructuredChapterProvider(llm);
 const logs=[];const original=console.log;console.log=(...a)=>{if(typeof a[0]==='string'&&a[0].startsWith('[yeongnyangi-'))logs.push(a.join(' '));else original(...a);};
 let raw,body,error;
 try{raw=await provider.generateChapter(input);body=x.deliverChapter(raw,input);}catch(e){error={code:e.code||e.name,message:String(e.message).slice(0,300)};}
 finally{console.log=original;}
 Object.assign(record,{prompt:request?{maxOutputTokens:request.maxOutputTokens,systemChars:String(request.systemPrompt||'').length,domainRulesChars:String(request.domainRules||'').length,
  hasJudgement:/sajuJudgement/.test(JSON.stringify(request)),hasTierFocus:/근거 세 가지/.test(JSON.stringify(request)),...(LIVE?{}:{outputSchema:request.outputSchema,requiredSections:chapter.requiredSections,sections:chapter.sections})}:null,logs,error,body,raw:LIVE?raw:undefined});
 if(body){const text=body.blocks.flatMap(b=>b.paragraphs).join(' ');record.chars=Array.from(text).length;record.shinsalResidual=/반드시 다시 연락/.test(text);}
 const out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:'';
 if(out){assert.ok(path.isAbsolute(out),'--out 는 절대 경로');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(record,null,1));}
 console.log(JSON.stringify({...record,body:body?`(${body.blocks.length} blocks)`:null,raw:undefined},null,1));
 process.exitCode=error||!body||(!LIVE&&(record.shinsalResidual||!record.prompt?.hasJudgement||!record.prompt?.hasTierFocus))?1:0;
}
