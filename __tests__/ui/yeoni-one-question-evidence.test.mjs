import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
import {chapterDeliveryFailure} from '../../worker/yeongnyangi/chapter-delivery-contract.js';
// 연이 한 질문의 답 장(2026-12-28): 어떤 근거를 읽고 어떤 순서로 답하라고 지시하는지 고정한다. 모델은 부르지 않는다.
process.env.TZ='UTC';
const Module=createRequire(import.meta.url)('node:module');
globalThis.__yeoniEvidence={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:()=>({lean:async()=>({updatedAt:null,birth:{year:1997,month:2,day:10,hour:14,minute:30,timeUnknown:false,calType:'solar'},gender:'F',location:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`
  const db=()=>globalThis.__yeoniEvidence.rows;
  export const commitTarotDraw=async(e,u,id,{context,draw,traitReading})=>{const r=db().get(id);if(r.snapshot.tarotDraw)return r;r.state='CREATED';r.snapshot.analysis.contexts.tarot=context;r.snapshot.tarotDraw=draw;if(traitReading)r.snapshot.analysis.traitReading=traitReading;return r;};
  export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected')};
  export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
  export const createRequest=async(e,u,id,v,o={})=>{if(!db().has(id))db().set(id,{...v,_id:id,userId:u,state:o.initialState||'CREATED',chapters:[],chapterAttempts:{}});return db().get(id)};
  export const readRequest=async(e,u,id)=>{if(!db().has(id))throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return db().get(id)};
  export const attachPayment=async()=>{throw new Error('no payment in test')};
  export const claimChapter=0,saveChapterDraft=0,saveAskAnalysis=0,finishChapter=0,failChapter=0;`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(){throw new Error('no provider in test')}}`,
};
const SALE_LINES=/("(?:fortune-chat|yeongnyangi)-one-question-\w+": \{ )saleEnabled: (?:true|false), /g;
const bundle=await build({stdin:{contents:[
 "export {prepareFortune,drawTarotSpread} from './worker/yeongnyangi/service';",
 "export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",
 "export {ONE_QUESTION_PLAN_IDS,YEONI_ANSWER_VERSION,yeoniVerdictSide,oneQuestionManifest,yeoniQuestionManifest} from './worker/yeongnyangi/fortune/ask/one-question';",
 "export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';",
 "export {readingCharts} from './worker/yeongnyangi/fortune/reading-presentation';",
 "export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';",
 "export {deliverChapter} from './worker/yeongnyangi/providers/delivery';",
 "export {finishCounselChapter} from './worker/yeongnyangi/fortune/counsel-finish';",
 "export {yeoniDirection,settleYeoniChapter} from './worker/yeongnyangi/fortune/ask/yeoni-direction';",
 "export {yeoniPolite,withoutMindReading} from './worker/yeongnyangi/fortune/ask/yeoni-speech';",
 "export {mockReadingV5} from './__tests__/fixtures/yeongnyangi-chapter';",
].join('\n'),resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},
 plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const p=args.path.replaceAll('\\','/');
  if(p.endsWith('worker/lib/paid-feature-registry.js')){const text=readFileSync(args.path,'utf8');assert.equal(text.match(SALE_LINES)?.length,6);return {contents:text.replaceAll(SALE_LINES,'$1saleEnabled: true, '),loader:'js'};}
  const key=Object.keys(replacements).find(k=>p.endsWith(k)||p.endsWith(k+'.ts')||p.endsWith(k.replace(/\.js$/,'.ts')));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const filename=path.resolve('yeoni-one-question-evidence-tests.cjs'),loaded=new Module(filename);loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,filename);
const m=loaded.exports;
const env={...ENGINE_ROLLOUT_FLAGS,GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const DOMAINS=['saju','ziwei','sukuyo','vedic','astrology','tarot'];
const BASIS={saju:'일간',ziwei:'명궁',vedic:'라그나',astrology:'상승',sukuyo:'본명숙',tarot:'카드'};
const decision=(extra={})=>({version:m.QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',situation:'연락을 망설이고 있어요',options:'',period:'',constraints:'',confirmed:true,...extra});
const CONTACT='그 사람에게 먼저 연락해도 될지 궁금해요';
async function prepare(domain,{question=CONTACT,scope={},persona='yeoni',plan='core'}={}){globalThis.__yeoniEvidence.rows=new Map();
 let row=await m.prepareFortune(env,'owner',{...(persona?{persona,questionPlan:plan}:{productId:`oneq_${domain}_${plan}`}),domain,profileId:'self',timezone:'Asia/Seoul',locale:'ko',topicId:'general',consultationKind:'ask',question,
  questionDecision:decision(scope),...(domain==='tarot'?{tarotSpreadId:'yn_contact_first'}:{})},persona?{persona}:{});
 if(row.state==='AWAITING_DRAW')row=await m.drawTarotSpread(env,'owner',row._id,{auto:true});
 return row;}
const answerOf=row=>row.snapshot.manifest.find(chapter=>chapter.layoutRole==='answer');
const meaningOf=chapter=>chapter.sections.find(section=>section.id==='meaning').instruction;
const factLabels=(row,chapter=answerOf(row))=>m.selectChapterFacts(Object.values(row.snapshot.analysis.contexts)[0],chapter,'general').map(fact=>fact.label);
const requestOf=(row,previous=[])=>({locale:'ko',chapter:answerOf(row),analysis:row.snapshot.analysis,previous,persona:'yeoni'});
async function capture(input){let sent;
 try{await new m.StructuredChapterProvider({generate:async request=>{sent=request;return {result:{},provider:'mock',model:'fixture'};}}).generateChapter(input);}catch{}
 assert.ok(sent,'request reached the provider');return sent;}

test('시기 근거가 계산되는 운세는 답 장이 대운·대한·다샤까지 읽는다',async()=>{
 const expected={saju:['majorLuck','yearlyLuck','monthlyLuck'],ziwei:['majorLuck','yearlyTimeline'],vedic:['vimshottariDasha']};
 for(const [domain,labels] of Object.entries(expected)){
  const row=await prepare(domain),read=factLabels(row);
  for(const label of labels)assert.equal(read.filter(x=>x===label).length,1,`${domain} ${label}`);
 }
 // 옮겨 가는 시기를 묻는 질문은 따로 계산된 questionTiming 하나만 읽는다.
 const moving=await prepare('saju',{question:'이직은 언제가 좋을까요',scope:{category:'job_change',horizon:'transition',period:'앞으로 1년',options:'남기, 옮기기',constraints:'생활비'}});
 assert.ok(factLabels(moving).includes('questionTiming'));
 assert.equal(answerOf(moving).factSelectors.saju.some(selector=>selector.startsWith('majorLuck')),false);
});

test('사주 답 장의 대운은 지금 대운의 이름·기간·관계만 싣고 해마다의 세부 행은 싣지 않는다',async()=>{
 const row=await prepare('saju'),stored=row.snapshot.analysis.contexts.saju.facts.find(fact=>fact.label==='majorLuck').value;
 const read=m.selectChapterFacts(row.snapshot.analysis.contexts.saju,answerOf(row),'general').find(fact=>fact.label==='majorLuck').value;
 const {annual,...interpretation}=stored.currentCycle.interpretation;
 assert.ok(annual.length);
 assert.deepEqual(read,{direction:stored.direction,ageRule:stored.ageRule,daeunNumber:stored.daeunNumber,...(stored.transition?{transition:stored.transition}:{}),currentCycle:{...stored.currentCycle,interpretation}});
});

test('영냥이 한 질문의 장과 근거는 그대로이고 연이는 답 장만 다르다',async()=>{
 const spread={positions:[{id:'now',label:'지금',question:'지금 마음은',role:'current',readOrder:1}]};
 for(const domain of DOMAINS)for(const plan of m.ONE_QUESTION_PLAN_IDS){
  const args=[domain,plan,decision(),domain==='tarot'?spread:undefined,CONTACT];
  const base=m.oneQuestionManifest(...args),yeoni=m.yeoniQuestionManifest(...args);
  assert.equal(yeoni.length,base.length);
  assert.ok(base.every(chapter=>!('answerVersion' in chapter)));
  base.forEach((source,i)=>{
   // 연이의 모든 장에는 답변 규칙 표시가 하나 더 붙는다(2026-12-30).
   const chapter={...source,answerVersion:m.YEONI_ANSWER_VERSION};
   if(chapter.layoutRole!=='answer')return assert.deepEqual(yeoni[i],chapter,`${domain} ${plan} ${i}`);
   assert.ok(meaningOf(yeoni[i]).startsWith(meaningOf(chapter)));
   assert.deepEqual({...yeoni[i],factSelectors:0,sections:yeoni[i].sections.map(s=>({...s,instruction:0}))},{...chapter,factSelectors:0,sections:chapter.sections.map(s=>({...s,instruction:0}))});
  });
 }
 const row=await prepare('saju',{persona:''});
 assert.equal(row.persona,undefined);
 assert.equal(factLabels(row).includes('majorLuck'),false);
 assert.doesNotMatch(meaningOf(answerOf(row)),/더 강한 근거/);
});

test('답 장은 답, 이유, 달라지는 조건, 오늘 할 행동 순서로 쓰고 확정하지 않는다',async()=>{
 for(const domain of DOMAINS){
  const text=meaningOf(answerOf(await prepare(domain)));
  const at=['첫 문장에서 질문에 바로 답','근거 두세 가지','결론이 달라지는 조건','오늘 할 행동 하나'].map(phrase=>text.indexOf(phrase));
  assert.ok(at.every((value,i)=>value>=0&&(!i||value>at[i-1])),`${domain} ${at}`);
  for(const phrase of ['할지 말지','언제를','왜를','어떻게를','더 강한 근거','속마음','합격','수익','건강','의료·법률·투자'])assert.ok(text.includes(phrase),`${domain} ${phrase}`);
  const timed=['saju','ziwei','vedic'].includes(domain);
  assert.equal(text.includes('날짜나 달을 지어내지 않고'),!timed,domain);
 }
});

test('연이에게 가는 요청에는 연이의 말투만 있고 영냥이 이름과 말투가 없다',async()=>{
 for(const domain of DOMAINS){
  const sent=await capture(requestOf(await prepare(domain))),text=JSON.stringify(sent);
  assert.match(text,/연이/);
  assert.match(text,/첫 문장에서 질문에 바로 답/);
  const foreign=[...text.matchAll(/.{0,60}(?:영냥이|고등어|냥체|했냥|이냥|다냥).{0,40}/g)].map(match=>match[0]);
  assert.deepEqual(foreign,[],domain);
 }
});

test('답 장의 요청은 결론부터 쓰고 근거를 이름으로 부르라는 규칙으로 끝난다',async()=>{
 for(const domain of DOMAINS){
  const row=await prepare(domain),sent=await capture(requestOf(row)),rules=JSON.parse(sent.domainRules);
  assert.equal(Object.keys(rules).at(-1),'yeoniAnswer',domain);
  assert.ok(sent.system.endsWith(rules.yeoniAnswer.firstSentence),domain);
  // 요청 안에서 부딪히는 공통 지시를 하나씩 짚어 어느 쪽을 따를지 밝힌다.
  for(const phrase of ['readingDepth','공감을 먼저','전문 용어를 줄여라','professionalEvidenceNames','앞 장에서 푼 근거'])assert.ok(rules.yeoniAnswer.priority.includes(phrase),`${domain} ${phrase}`);
  assert.ok(rules.yeoniAnswer.evidence.includes(BASIS[domain]),domain);
  // 다른 장과 표시가 없는 옛 주문에는 들어가지 않는다.
  const other=row.snapshot.manifest.find(chapter=>chapter.layoutRole!=='answer'),{answerVersion,...stored}=answerOf(row);
  assert.ok(answerVersion);
  for(const chapter of [other,stored])assert.doesNotMatch(JSON.stringify(await capture({...requestOf(row),chapter})),/yeoniAnswer/,domain);
 }
 const cat=await prepare('saju',{persona:''});
 assert.doesNotMatch(JSON.stringify(await capture({...requestOf(cat),persona:undefined})),/yeoniAnswer/);
});

test('사주 답 장은 계산된 근거의 이름을 짚어 주고 예고 문장을 시키지 않는다',async()=>{
 const row=await prepare('saju'),sent=await capture(requestOf(row)),rules=JSON.parse(sent.domainRules);
 assert.deepEqual(rules.yeoniAnswer.namedBasis,['일간 계수','축미충(년주와 일주)','정계충(년주와 일주)','지금 지나는 을사 대운']);
 // 모델이 묶음 이름을 본문에 옮겼으므로(2026-12-31 실호출) 연이의 모든 장에는 계산된 이름을 보낸다. 옛 주문은 그대로다.
 assert.equal(rules.professionalEvidenceNames.natalInteractions,'축미충, 정계충');assert.equal(rules.professionalEvidenceNames.majorLuck,'을사 대운');
 for(const chapter of row.snapshot.manifest){
  const {sajuYearlyLuck,...sent}=JSON.parse((await capture({...requestOf(row),chapter})).domainRules).professionalEvidenceNames,names=JSON.stringify(sent),{answerVersion,...stored}=chapter;
  assert.doesNotMatch(names,/합·충·형 관계|대운의 흐름|세운의 흐름|십성의 구성/);
  assert.equal(JSON.parse((await capture({...requestOf(row),chapter:stored})).domainRules).professionalEvidenceNames.natalInteractions,'원국의 합·충·형 관계');
 }
 assert.deepEqual(Object.keys(rules.readingDepth),['rule','sections']);
 for(const domain of DOMAINS.filter(x=>x!=='saju'))assert.equal('namedBasis' in JSON.parse((await capture(requestOf(await prepare(domain)))).domainRules).yeoniAnswer,false,domain);
 // 성향을 맡은 첫 장만 공통 문단 순서를 그대로 받는다.
 const other=row.snapshot.manifest[0];
 assert.ok(JSON.parse((await capture({...requestOf(row),chapter:other})).domainRules).readingDepth.flow);
});

test('결과 맨 위에 놓이는 첫 장의 짧은 답도 결론과 근거 이름으로 답하고 본문 규칙은 그대로다',async()=>{
 for(const domain of DOMAINS){
  const row=await prepare(domain),[first,second]=row.snapshot.manifest,rulesOf=async chapter=>JSON.parse((await capture({...requestOf(row),chapter})).domainRules);
  assert.equal(row.snapshot.analysis.consultation.questions[0].chapterId,first.id,domain);
  const {answerVersion,...stored}=first,rules=await rulesOf(first),{yeoniShortAnswer:short,yeoniVoice,yeoniRole,...rest}=rules;
  assert.equal(Object.keys(rules).at(-1),'yeoniShortAnswer',domain);
  for(const key of ['answer','reason','timing','action'])assert.ok(short[key].startsWith(key),`${domain} ${key}`);
  assert.ok(short.reason.includes(BASIS[domain]),domain);
  assert.deepEqual(short.namedBasis,domain==='saju'?['일간 계수','축미충(년주와 일주)','정계충(년주와 일주)','지금 지나는 을사 대운']:undefined,domain);
  // 옛 주문의 첫 장은 연이의 규칙만 없고 나머지는 같다. 질문이 배정되지 않은 장과 답 장에는 붙지 않는다.
  const {lifeChapterCarry,professionalEvidenceNames:oldNames,...before}=await rulesOf(stored),{professionalEvidenceNames:names,...same}=rest;assert.deepEqual(before,same,domain);
  if(domain!=='saju')assert.deepEqual(names,oldNames,domain);
  for(const chapter of [second,answerOf(row)])assert.equal('yeoniShortAnswer' in await rulesOf(chapter),false,domain);
 }
 const cat=await prepare('saju',{persona:''});
 assert.doesNotMatch(JSON.stringify(await capture({...requestOf(cat),chapter:cat.snapshot.manifest[0],persona:undefined})),/yeoniShortAnswer/);
});

test('답 장이 아닌 연이의 장에도 보고서 말투를 쓰지 말라는 규칙이 가고 상담 흐름은 그대로다',async()=>{
 const row=await prepare('saju'),rulesOf=async(chapter,extra={})=>JSON.parse((await capture({...requestOf(row),...extra,chapter})).domainRules);
 for(const chapter of row.snapshot.manifest){
  const rules=await rulesOf(chapter),{answerVersion,...stored}=chapter;
  assert.equal('yeoniVoice' in await rulesOf(stored),false,'옛 주문에는 없다');
  if(chapter.layoutRole==='answer'){assert.equal('yeoniVoice' in rules,false);continue;}
  for(const word of ['데이터','명반','천문학','비유'])assert.ok(rules.yeoniVoice.includes(word),word);
  assert.match(rules.yeoniVoice,/약점을 말한 뒤 도움이 되는 행동으로 잇는 순서는 지키되/);
  assert.equal(Boolean(rules.readingDepth.flow),chapter.layoutRole==='foundation');
 }
 const cat=await prepare('saju',{persona:''});
 assert.doesNotMatch(JSON.stringify(await capture({...requestOf(cat),chapter:cat.snapshot.manifest[1],persona:undefined})),/yeoniVoice/);
});

test('결과에서 먼저 읽는 두 글이 공통 지시와 부딪혀도 결론·행동·근거가 한 방향으로 이어진다',async()=>{
 const row=await prepare('saju'),[first]=row.snapshot.manifest,rulesOf=async input=>JSON.parse((await capture(input)).domainRules);
 const short=(await rulesOf({...requestOf(row),chapter:first})).yeoniShortAnswer;
 for(const phrase of ['공감을 먼저','기준일','한계'])assert.ok(short.scope.includes(phrase),phrase);
 assert.match(short.reason,/근거 두 가지/);
 const previous=[{chapterId:first.id,summary:'요약',example:'',topics:[],highlights:[],blocks:[],questionAnswers:[{questionId:'q1',answer:'네, 먼저 안부를 보내 보세요.',reason:'이유',timing:'조건',action:'오늘 안부 한 줄을 보내 보세요.'}]}];
 const answer=(await rulesOf(requestOf(row,previous))).yeoniAnswer;
 assert.equal(answer.todayAction,'오늘 안부 한 줄을 보내 보세요.');
 assert.equal('todayAction' in (await rulesOf(requestOf(row))).yeoniAnswer,false);
 assert.match(answer.priority,/앞 장보다 먼저 읽는다/);
 for(const phrase of ['highlights','persona','보낼 문장'])assert.ok(answer.oneVerdict.includes(phrase),phrase);
 assert.doesNotMatch(answer.oneVerdict,/이럴 때는 달라져요/);
 // 이름을 부른 근거의 id 는 실제로 이 장에 실린 id 여야 한다.
 const ids=m.selectChapterFacts(row.snapshot.analysis.contexts.saju,answerOf(row),'general').map(fact=>fact.id),told=answer.namedBasisRule.match(/saju\.\w+/g);
 assert.deepEqual(told,['saju.dayMaster','saju.natalInteractions','saju.majorLuck']);
 for(const id of told)assert.ok(ids.includes(id),id);
});

test('연이 한 질문의 답에는 이음말이 자동으로 끼어들지 않는다',async()=>{
 const row=await prepare('saju'),input={...requestOf(row),analysis:{...row.snapshot.analysis,traitReading:undefined}},chapter=input.chapter;
 const body={summary:'먼저 안부를 보내 보세요.',blocks:chapter.sections.map((section,i)=>({id:section.id,title:'제목',paragraphs:i?['오미합은 끌어당기고 축미충은 부딪혀요.']:['네, 가볍게 안부부터 보내 보세요.','서운함을 오래 쌓아 두면 말이 날카로워지기 쉬워요.','오늘 저녁 여덟 시에 안부 한 줄을 보내 보세요.']}))};
 const text=value=>value.blocks.flatMap(block=>block.paragraphs).join('\n');
 const {answerVersion,...stored}=chapter;
 assert.notEqual(text(m.finishCounselChapter(body,{...input,chapter:stored},()=>false)),text(body),'옛 주문에서는 지금처럼 끼어든다');
 assert.equal(text(m.finishCounselChapter(body,input,()=>false)),text(body));
});

test('첫 장의 짧은 답에는 연도 문장이 자동으로 붙지 않고 시기는 요청에서 이름으로 부르게 한다',async()=>{
 const row=await prepare('saju'),[first]=row.snapshot.manifest,input={...requestOf(row),chapter:first},{answerVersion,...stored}=first;
 const answer={questionId:'q1',answer:'네, 먼저 안부를 보내 보세요.',reason:'일간 계수는 서운함을 오래 담아 두는 편이에요.',timing:'답이 짧게라도 오면 이어 가고, 답이 없으면 거기서 멈추세요.',action:'오늘 안부 한 줄을 보내 보세요.'};
 const body={summary:'먼저 안부를 보내 보세요.',questionAnswers:[answer],blocks:first.sections.map(section=>({id:section.id,title:'제목',paragraphs:['일간 계수는 조용히 스며드는 물이에요.']}))};
 const timingOf=chapter=>m.finishCounselChapter(body,{...input,chapter},()=>false).questionAnswers[0].timing;
 assert.match(timingOf(stored),/세운의 해/,'옛 주문에서는 지금처럼 붙는다');
 assert.equal(timingOf(first),answer.timing);
 const rules=JSON.parse((await capture(input)).domainRules);
 assert.ok(rules.timingVoice.names.length);
 assert.match(rules.yeoniShortAnswer.timing,/timingVoice의 names/);
});

test('같은 명식이라도 질문이 다르면 답 장의 지시와 근거가 달라진다',async()=>{
 const contact=await prepare('saju'),moving=await prepare('saju',{question:'이직은 언제가 좋을까요',scope:{category:'job_change',horizon:'transition',period:'앞으로 1년',options:'남기, 옮기기',constraints:'생활비'}});
 const why=await prepare('saju',{question:'돈이 왜 모이지 않을까요',scope:{category:'money',period:'앞으로 3개월',options:'지출 줄이기, 수입 늘리기',constraints:'대출'}});
 const pillars=row=>row.snapshot.analysis.contexts.saju.facts.find(fact=>fact.label==='pillars').value;
 assert.deepEqual(pillars(contact),pillars(moving));
 const seen=new Set();
 for(const row of [contact,moving,why]){
  const sent=JSON.stringify(await capture(requestOf(row)));
  assert.ok(sent.includes(row.snapshot.questionContract?.question||row.question||''),'question reaches the provider');
  seen.add(answerOf(row).title+meaningOf(answerOf(row)));
 }
 assert.equal(seen.size,3);
 assert.notDeepEqual(factLabels(contact),factLabels(moving));
});

test('짧거나 소절 순서가 뒤바뀐 답도 다시 사지 않고 고쳐서 전달한다',async()=>{
 const row=await prepare('saju'),input={...requestOf(row),deliveryContract:'chapter-delivery-20261004'},chapter=input.chapter;
 const ids=m.selectChapterFacts(row.snapshot.analysis.contexts.saju,chapter,'general').map(fact=>fact.id);
 const whole={...m.mockReadingV5(input,ids),chapterId:chapter.id,complete:true};
 const per=Math.ceil(chapter.minimumChars*.4/whole.blocks.length);
 const short={...whole,example:'',advice:'',blocks:[...whole.blocks].reverse().map((block,i)=>({...block,paragraphs:[`${i}`.padEnd(per,'흐')]}))};
 let calls=0;
 const provider=new m.StructuredChapterProvider({generate:async()=>{calls++;return {result:short,provider:'mock',model:'fixture'};}});
 const delivered=m.deliverChapter(await provider.generateChapter(input),input);
 assert.equal(calls,1);
 assert.equal(delivered.complete,true);
 assert.deepEqual(delivered.blocks.map(block=>block.id),chapter.sections.map(section=>section.id));
 assert.equal(chapterDeliveryFailure(delivered,chapter),'');
});

test('답에 쓴 근거 표는 계산된 이름과 쉬운 뜻이고, 새 연이 주문의 사주에만 실린다',async()=>{
 const chartsOf=(row,manifest=row.snapshot.manifest)=>m.readingCharts(row.snapshot.analysis,manifest,undefined,'ko');
 const row=await prepare('saju'),[chart]=chartsOf(row),rules=JSON.parse((await capture(requestOf(row))).domainRules).yeoniAnswer;
 // 결론을 정한 올해의 관계가 맨 위에 온다.
 const [decided,...natal]=chart.basis;
 assert.deepEqual([decided.name,decided.place],['오미합','2026년 운과 태어난 날 사이']);assert.match(decided.meaning,/끌어당기는/);
 assert.deepEqual(natal.map(item=>[item.name,item.place]),[['일간 계수','태어난 날'],['축미충','태어난 해·날 사이'],['정계충','태어난 해·날 사이'],['을사 대운','지금 지나는 구간']]);
 assert.match(natal[0].meaning,/비와 이슬/);assert.match(natal[1].meaning,/속마음.*맞부딪혀/);
 assert.match(natal[2].meaning,/겉으로 드러나는.*맞부딪히/);
 // 표와 요청문은 같은 계산에서 나온다.
 natal.forEach((item,index)=>assert.ok(rules.namedBasis[index].includes(item.name),item.name));
 assert.equal(rules.dayMasterImage,'비와 이슬');
 const old=chartsOf(row,row.snapshot.manifest.map(({answerVersion,...chapter})=>chapter));
 assert.equal('basis' in old[0],false);assert.deepEqual({...chart,basis:undefined},{...old[0],basis:undefined});
 for(const domain of DOMAINS.filter(x=>x!=='saju')){
  const other=await prepare(domain);assert.equal(chartsOf(other).some(item=>'basis' in item),false,domain);
  assert.equal('dayMasterImage' in JSON.parse((await capture(requestOf(other))).domainRules).yeoniAnswer,false,domain);
 }
});

test('연이의 장은 저마다 다른 이야기를 맡고 앞 장의 문장 목록을 받지 않는다',async()=>{
 const previous=[{chapterId:'first',title:'첫 장',summary:'앞 장 요약 문장입니다.',example:'앞 장 예시',topics:['앞 장 주제'],highlights:['앞 장 핵심 문장입니다.'],blocks:[{id:'nature',title:'성향',paragraphs:['앞 장 본문 첫 문장은 이렇게 길게 시작했습니다.']}],questionAnswers:[{questionId:'Q1',answer:'조금 더 기다려 보세요.',reason:'',timing:'',action:''}]}];
 for(const domain of DOMAINS){
  const row=await prepare(domain,{plan:'deep'}),jobs=new Set();
  for(const chapter of row.snapshot.manifest){
   const sent=await capture({...requestOf(row,previous),chapter}),rules=JSON.parse(sent.domainRules),{answerVersion,...stored}=chapter;
   if(chapter.layoutRole==='answer')assert.equal('yeoniRole' in rules,false);else{jobs.add(rules.yeoniRole.job);assert.match(rules.yeoniRole.scene,/생활 장면 하나/);}
   for(const copied of ['앞 장 주제','앞 장 핵심 문장입니다.','앞 장 요약 문장입니다.','앞 장 본문 첫 문장은'])assert.equal(JSON.stringify(sent).includes(copied),false,`${domain} ${copied}`);
   assert.match(JSON.stringify(sent),/조금 더 기다려 보세요/,'앞에서 정한 답은 그대로 간다');
   const old=JSON.stringify(await capture({...requestOf(row,previous),chapter:stored}));
   assert.doesNotMatch(old,/yeoniRole/);assert.match(old,/앞 장 요약 문장입니다/);
  }
  assert.equal(jobs.size,row.snapshot.manifest.length-1,domain);
 }
 const cat=await prepare('saju',{persona:''}),sent=JSON.stringify(await capture({...requestOf(cat,previous),chapter:cat.snapshot.manifest[1],persona:undefined}));
 assert.doesNotMatch(sent,/yeoniRole|chartFacts/);assert.match(sent,/앞 장 요약 문장입니다/);
});

test('결론의 방향에 따라 신호의 뜻이 정해지고 뒤 장이 결론을 그대로 받는다',async()=>{
 for(const [text,side] of [
  ['네, 가벼운 내용으로 먼저 연락해 보셔도 괜찮습니다.','go'],['네, 먼저 안부를 보내 보세요. 답은 기다려 보세요.','go'],['기다리는 것보다 먼저 연락해 보세요.','go'],['네, 연락하셔도 좋지만 답을 재촉하지 마세요.','go'],
  ['지금은 조금 더 기다려 보세요.','stop'],['지금은 먼저 연락하지 않는 편이 좋아요.','stop'],['네, 지금은 기다리는 편이 좋아요.','stop'],['아직은 연락하지 마세요.','stop'],
  ['네, 먼저 연락하고 답은 천천히 기다려 보세요.',''],['서로 말할 때를 놓친 것이 가장 큰 원인이에요.',''],['','']])assert.equal(m.yeoniVerdictSide(text),side,text);
 const row=await prepare('saju',{plan:'deep'}),told=answer=>[{summary:'요약',example:'',topics:[],highlights:[],blocks:[],questionAnswers:[{questionId:'Q1',answer,reason:'',timing:'',action:''}]}];
 const go='네, 먼저 안부를 보내 보세요.',stop='지금은 조금 더 기다려 보세요.';
 for(const chapter of row.snapshot.manifest.slice(1)){
  const rulesOf=async previous=>{const rules=JSON.parse((await capture({...requestOf(row,previous),chapter})).domainRules);return rules.yeoniRole||rules.yeoniAnswer;};
  const yes=await rulesOf(told(go)),no=await rulesOf(told(stop));
  assert.equal(yes.verdict,go);assert.match(yes.verdictRule,/잠시 멈출 신호/);assert.doesNotMatch(yes.verdictRule,/이제 움직여도 되는 신호/);
  assert.equal(no.verdict,stop);assert.match(no.verdictRule,/이제 움직여도 되는 신호/);assert.doesNotMatch(no.verdictRule,/잠시 멈출 신호/);
  assert.equal('verdict' in await rulesOf([]),false);
 }
});

test('사주의 모든 장에 계산된 개수와 관계가 실리고 다른 운세에는 실리지 않는다',async()=>{
 const row=await prepare('saju'),input={...requestOf(row),analysis:{...row.snapshot.analysis,consultation:{...row.snapshot.analysis.consultation,asOf:'2026-12-30'}}};
 for(const chapter of row.snapshot.manifest){
  const rules=JSON.parse((await capture({...input,chapter})).domainRules),{chartFacts,chartFactsRule}=rules.yeoniRole||rules.yeoniAnswer;
  assert.match(chartFactsRule,/한 개뿐인 기운/);
  assert.equal(chartFacts[0],'여덟 글자의 오행: 목 1개, 화 1개, 토 4개, 금 0개, 수 2개');
  // 대운은 그 장이 실제로 읽는 근거에 있을 때만 적는다.
  assert.equal(chartFacts.some(line=>line.startsWith('지금 지나는 을사 대운')&&line.endsWith('충은 없음')),factLabels(row,chapter).includes('majorLuck'),chartFacts.join('/'));
  assert.ok(chartFacts.some(line=>/^2026년 병오년의 운: .*병임충\(월주\).*오미합\(일주·시주\)/.test(line)),chartFacts.join('/'));
 }
 for(const domain of DOMAINS.filter(x=>x!=='saju'))assert.doesNotMatch(JSON.stringify(await capture(requestOf(await prepare(domain)))),/chartFacts/,domain);
});

test('연이의 요약과 핵심 정리는 다른 자리의 문장을 옮기지 않고 사주 용어는 쉬운 말로 나간다',async()=>{
 const row=await prepare('saju'),chapter=row.snapshot.manifest[1],input={...requestOf(row),chapter,analysis:{...row.snapshot.analysis,traitReading:undefined}};
 const answer={questionId:'Q1',answer:'지금은 조금 더 기다려 보는 편이 좋습니다.',reason:'부딪히는 기운이 겹쳐 있습니다.',timing:'',action:''};
 const previous=[{summary:'곧장 마음을 전하기보다 호흡을 먼저 가다듬는 것이 안전합니다.',highlights:['마음의 기준을 먼저 세우는 것이 실수를 줄입니다.'],blocks:[],questionAnswers:[answer]}];
 const body={summary:'지금은 조금 더 기다려 보는 편이 좋습니다. 부딪히는 기운이 겹쳐 있어 호흡을 챙기는 편이 안전하기 때문입니다. 답장의 길이가 길어지면 그때 안부를 건네도 좋습니다.',
  highlights:['마음의 기준을 먼저 세우는 것이 실수를 줄입니다.',answer.answer,'답장이 짧아도 먼저 온 연락이면 신호입니다.'],
  blocks:chapter.sections.map((section,i)=>({id:section.id,title:'제목',paragraphs:[i?'병오(丙午) 세운에는 새 계획을 세운 사람이 움직입니다. 병오년의 세운은 뜨겁습니다.':'원국은 흙이 많고, 원국과 만나는 해가 다가옵니다.']}))};
 const fixed=m.finishCounselChapter(body,{...input,previous},()=>false),text=fixed.blocks.flatMap(block=>block.paragraphs).join(' ');
 assert.equal(fixed.summary,'답장의 길이가 길어지면 그때 안부를 건네도 좋습니다.');
 assert.deepEqual(fixed.highlights,['답장이 짧아도 먼저 온 연락이면 신호입니다.']);
 assert.match(text,/타고난 사주는 흙이 많고, 타고난 사주와 만나는/);assert.match(text,/병오\(丙午\)년 운에는 새 계획을 세운 사람/);assert.match(text,/병오년 운은 뜨겁습니다/);
 const empty=m.finishCounselChapter({...body,summary:'이번 해석은 네 기둥의 배치를 바탕으로 합니다.',highlights:[answer.answer]},{...input,previous},()=>false);
 assert.equal(empty.summary,'');assert.deepEqual(empty.highlights,[]);
 const {answerVersion,...stored}=chapter,old=m.finishCounselChapter(body,{...input,chapter:stored,previous},()=>false);
 assert.match(old.blocks[0].paragraphs[0],/원국은/);assert.match(old.summary,/안전하기 때문입니다/);
});

test('요약과 핵심 정리가 비어도 연이의 장은 전달된다',async()=>{
 const row=await prepare('saju'),input={...requestOf(row),deliveryContract:'chapter-delivery-20261004'},chapter=input.chapter;
 const ids=m.selectChapterFacts(row.snapshot.analysis.contexts.saju,chapter,'general').map(fact=>fact.id),whole={...m.mockReadingV5(input,ids),chapterId:chapter.id,complete:true};
 const provider=new m.StructuredChapterProvider({generate:async()=>({result:{...whole,summary:whole.blocks[0].paragraphs[0].split('. ')[0],highlights:[]},provider:'mock',model:'fixture'})});
 const delivered=m.deliverChapter(await provider.generateChapter(input),input);
 assert.equal(delivered.complete,true);assert.equal(chapterDeliveryFailure(delivered,chapter),'');
});

test('연락해도 될지 묻는 연애·재회 질문의 결론은 모델이 아니라 올해 운과 태어난 날의 합·충이 정한다',async()=>{
 const row=await prepare('saju'),base=row.snapshot.analysis;
 const ask=(question,category='love',relations)=>{const analysis=structuredClone(base);analysis.consultation.questions[0].text=question;analysis.consultation.questionDecision.category=category;
  if(relations)analysis.contexts.saju.facts.find(fact=>fact.label==='yearlyLuck').value.forEach(item=>{item.natalInteractions={...item.natalInteractions,branchCombinations:[],branchClashes:[],...relations};});
  return m.yeoniDirection(analysis);};
 const clash={branchClashes:[{type:'지지충',label:'축미충',pillars:['luck','day'],pillarLabels:['운','일주']}]};
 for(const question of [CONTACT,'먼저 연락할까요','고백해도 괜찮을까요']){
  assert.equal(ask(question).side,'go',question);assert.match(ask(question).reason,/2026년 병오년의 운이 태어난 날과 오미합/);
  for(const [category,none] of [['love','go'],['reunion','stop']]){assert.equal(ask(question,category,clash).side,'stop');assert.equal(ask(question,category,{}).side,none);
   for(const relations of [undefined,clash,{}]){const made=ask(question,category,relations);assert.equal(m.yeoniVerdictSide(made.verdict),made.side);}}
 }
 // 방향이 뒤집히거나 안전이 먼저인 질문, 되돌리기 어려운 결정, 할지 말지가 아닌 질문은 정하지 않는다.
 for(const question of ['헤어져도 될까요','연락을 그만해도 될까요','언제 연락해도 될까요','그 사람이 연락할까요','스토킹 신고 뒤 연락해도 될까요','속마음이 궁금해요'])assert.equal(ask(question),undefined,question);
 assert.equal(ask('이직해도 될까요','job_change'),undefined);
 assert.equal(m.yeoniDirection(base,'지금은 연락하지 않는 편이 좋아요.'),undefined,'이미 반대로 답한 상담은 그 답을 따른다');
 const [first,why,last]=row.snapshot.manifest;
 for(const [chapter,key] of [[first,'yeoniShortAnswer'],[why,'yeoniChapter'],[last,'yeoniAnswer']]){
  const sent=JSON.stringify(await capture({...requestOf(row),chapter}));assert.ok(sent.includes('settledAnswer')&&sent.includes('네, 먼저 연락해 보셔도 괜찮아요.'),key);
  const {answerVersion,...stored}=chapter;assert.ok(!JSON.stringify(await capture({...requestOf(row),chapter:stored})).includes('settledAnswer'),'옛 주문에는 없다');
 }
});

test('모델이 정해진 결론을 어기면 다시 부르지 않고 결론·이유·근거 이름을 바로잡는다',async()=>{
 const row=await prepare('saju'),[first,why,last]=row.snapshot.manifest,analysis=row.snapshot.analysis;
 const wrong='지금 당장 먼저 연락하기보다는, 며칠 동안 마음을 정돈하고 가볍게 방향을 가늠해 보세요.';
 const block=(id,...paragraphs)=>({id,title:'제목',paragraphs});
 const opened=m.settleYeoniChapter({summary:'요약이에요.',persona:'당신의 마음을 함께 헤아리는 연이입니다.',blocks:[],questionAnswers:[{questionId:'q1',answer:wrong,reason:'거리 조절이 필요해요.',timing:'신중한 것이 좋아요.',action:'가벼운 안부 한 문장을 보내 보세요.'}]},first,analysis).body;
 assert.equal(opened.persona,'');
 assert.equal(opened.questionAnswers[0].answer,'네, 먼저 연락해 보셔도 괜찮아요.');
 assert.match(opened.questionAnswers[0].reason,/오미합/);
 assert.equal(opened.questionAnswers[0].action,'가벼운 안부 한 문장을 보내 보세요.','같은 방향의 행동은 남긴다');
 const reasons=m.settleYeoniChapter({summary:wrong,blocks:[block('evidence','올해의 운이 맞물려요. 연락하기보다 기다리는 편이 좋아요.'),block('pattern','답이 없으면 더 다가가기보다 쉬어 가세요.')]},why,analysis).body;
 assert.match(reasons.blocks[0].paragraphs[0],/오미합.*축미충/);assert.doesNotMatch(reasons.blocks[0].paragraphs[0],/연락하기보다/);
 assert.equal(reasons.blocks[1].paragraphs[0],'답이 없으면 더 다가가기보다 쉬어 가세요.','조건을 단 문장은 남긴다');
 const closing=m.settleYeoniChapter({summary:wrong,persona:'천천히 가도 괜찮아요.',blocks:[block('meaning',wrong+' 많이 망설이셨죠.'),block('evidence','오미합과 축미충이 있어요.')]},last,analysis).body;
 assert.equal(closing.blocks[0].paragraphs[0],'네, 먼저 연락해 보셔도 괜찮아요. 많이 망설이셨죠.');
 assert.equal(closing.summary,'네, 먼저 연락해 보셔도 괜찮아요.');assert.equal(closing.persona,'천천히 가도 괜찮아요.');
});

// 2026-12-31 실호출: 영냥이 반말로 적힌 성향 자료를 첫 장이 그대로 옮겨 한 장이 통째로 반말이 됐다.
test('반말 문장은 해요체로 바뀌고 인용문·수를 세는 말·대답·명사는 그대로다',()=>{
 for(const [from,to] of [
  ['네 바탕에서 보이는 건 표현하려는 욕구야. 강점은 돌파하는 힘이야.','타고난 바탕에서 보이는 건 표현하려는 욕구예요. 강점은 돌파하는 힘이에요.'],
  ['일 쪽부터 짚어 볼게. 결과물을 살펴봐. 하나만 정해 봐. 구체적이 돼.','일 쪽부터 짚어 볼게요. 결과물을 살펴보세요. 하나만 정해 보세요. 구체적이 돼요.'],
  ['격국은 상관격(일반격)으로 봐.','격국은 상관격(일반격)으로 봐요.'],
  ['성격 차이야. 서두르지 마. 그래도 괜찮다. 좋은 신호가 아니다.','성격 차이예요. 서두르지 마세요. 그래도 괜찮아요. 좋은 신호가 아니에요.'],
  ['네가 지닌 기질은 네 마음을 지켜. 너에게 맞아. 생각이 살아나. 자주 이끌어내지.','손님이 지닌 기질은 손님의 마음을 지켜요. 손님께 맞아요. 생각이 살아나요. 자주 이끌어내죠.'],
 ])assert.equal(m.yeoniPolite(from),to);
 for(const same of ['네, 먼저 연락해 보셔도 괜찮아요.','네 먼저 연락해도 좋아요.','네 기둥과 네 가지 이유를 봤어요.','"오늘 어때? 나 여기 있어."라고 보내 보세요.','너무 급해요.','짧은 편지. 단단한 의지. 새로운 분야.','좋습니다. 그렇습니까?'])assert.equal(m.yeoniPolite(same),same);
});

test('새 연이 주문에는 성향 자료가 해요체로 가고 옛 주문은 원문 그대로 받는다',async()=>{
 const row=await prepare('saju'),analysis={...row.snapshot.analysis,traitReading:undefined},BANMAL=/(?:거야|이야|욕구야|봐|줄게|볼게|있어|쉬워|보여|구체적이 돼)\./u;
 const profile=sent=>JSON.stringify(sent).match(/(?:네|타고난) 바탕(?=에서 가장 먼저)/u)?.[0];
 for(const chapter of row.snapshot.manifest){
  const sent=JSON.stringify(await capture({...requestOf(row),chapter,analysis}));
  assert.match(sent,/타고난 바탕에서 가장 먼저 보이는/u);assert.doesNotMatch(sent.replaceAll('으로 봐.',''),BANMAL,'격국 고정 문장은 공용 규칙이라 그대로 가고 완성된 글에서 고친다');assert.doesNotMatch(sent,/네 바탕에서/u);
 }
 const {answerVersion,...stored}=row.snapshot.manifest[0];
 assert.equal(profile(await capture({...requestOf(row),chapter:stored,analysis})),'네 바탕');
});

test('생성된 글에 남은 반말과 상대 마음 짐작은 새 연이 주문에서만 고친다',async()=>{
 const row=await prepare('saju'),chapter=row.snapshot.manifest[1],input={...requestOf(row),chapter,analysis:{...row.snapshot.analysis,traitReading:undefined}};
 const guess='상대방 역시 거리를 좁히고 싶어 하면서도 조심스러워하고 있을 가능성이 높아요.';
 const body={summary:'먼저 다가가는 힘이 강해.',highlights:['그 사람도 그리워하고 있을 거예요.','짧은 안부가 어울려.'],
  blocks:chapter.sections.map(section=>({id:section.id,title:'제목',paragraphs:[`정계충이 있어 말이 앞서기 쉬워. ${guess} 그러니 내가 먼저 안부를 건네는 편이 좋아.`]}))};
 const fixed=m.finishCounselChapter(body,input,()=>false),text=JSON.stringify(fixed);
 assert.match(text,/말이 앞서기 쉬워요\. 내가 먼저 안부를 건네는 편이 좋아요\./u);assert.doesNotMatch(text,/가능성이 높아요|그리워하고/u);assert.match(text,/짧은 안부가 어울려요/u);
 assert.equal(m.withoutMindReading(guess),guess,'문단이 비지 않게 하나뿐인 문장은 남긴다');
 for(const kept of ['인사를 건네요. 상대가 망설인다면 기다려요.','인사를 건네요. 상대의 마음이 있는지는 알 수 없어요.'])assert.equal(m.withoutMindReading(kept),kept);
 const {answerVersion,...stored}=chapter,old=m.finishCounselChapter(body,{...input,chapter:stored},()=>false);
 assert.match(JSON.stringify(old),/가능성이 높아요/u);assert.match(JSON.stringify(old),/앞서기 쉬워\./u);
});
