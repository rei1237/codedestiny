import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {CHAPTER_DELIVERY_VERSION as version,CHAPTER_TIMEOUT_MS,CHAPTER_LEASE_MS,CHAPTER_TIMEOUT_POLICY,chapterTimeoutMs,chapterLeaseMs,chapterDeliveryFailure,chapterDeliveryFloor,deliveredCharacterCount} from '../../worker/yeongnyangi/chapter-delivery-contract.js';
import {chapterRecoveryPlan} from '../../worker/yeongnyangi/recovery-plan.js';
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export {StructuredChapterProvider,validateChapter,repeatedSummary} from './worker/yeongnyangi/providers/chapter'; export {deliverChapter} from './worker/yeongnyangi/providers/delivery';export {validatePreciseTiming} from './worker/yeongnyangi/fortune/consultation'; export {mockReadingV5} from './__tests__/fixtures/yeongnyangi-chapter'; export {products} from './worker/yeongnyangi/payments/catalog'; export {consultationKinds,consultationDomain,consultationManifest,supportsKind} from './worker/yeongnyangi/fortune/consultation-kinds';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const filename=path.resolve('chapter-completion.test.cjs'),loaded=new Module(filename);loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,filename);
const m=loaded.exports,product=m.products.find(p=>p.id==='saju_tuna'),kind=m.consultationKinds.saju.find(k=>k.id==='timing');
const manifest=m.consultationManifest(product,kind);
const context={domain:'saju',engineVersion:'fixture',calculatedAt:'2026-10-04',limitations:[],facts:[{id:'saju.pillars',label:'pillars',value:{day:'甲子'}},{id:'saju.dayMaster',label:'dayMaster',value:'甲'}]};
const input={deliveryContract:version,chapter:manifest[4],analysis:{contexts:{saju:context},signals:[],themes:[]},previous:[]};
const complete=()=>({...m.mockReadingV5(input,context.facts.map(f=>f.id)),chapterId:input.chapter.id,complete:true});

test('tuna legacy scalar duplication cannot discard complete section content or buy another call',async()=>{
 const example='서로 기대하는 역할을 확인한 뒤 당장 맡을 일과 다음에 의논할 일을 구분해 봅니다. 상대의 답을 기다릴 여유도 남겨 보세요.';
 const raw={...complete(),example,advice:'사용하지 않는 필드',analysis:['이 필드도 blocks와 중복됩니다.']};
 let calls=0;
 const provider=new m.StructuredChapterProvider({generate:async()=>{calls++;return {result:raw,provider:'mock',model:'fixture'};}});
 const withPrevious={...input,previous:[{summary:'앞 장',example,topics:[],analysis:[]}]};
 const delivered=m.deliverChapter(await provider.generateChapter(withPrevious),withPrevious);
 assert.equal(calls,1);assert.equal(delivered.example,'');assert.equal(delivered.advice,'');assert.deepEqual(delivered.analysis,[]);
 assert.deepEqual(delivered.blocks,raw.blocks);assert.equal(chapterDeliveryFailure(delivered,input.chapter),'');
 assert.equal(raw.example,example,'new response normalization is non-mutating');
});

test('completion rejects malformed JSON, wrong identity, missing sections and cut content',()=>{
 const raw=complete();
 for(const value of [JSON.stringify(raw).slice(0,-1),{...raw,chapterId:'other'},
   {...raw,blocks:raw.blocks.slice(1)},{...raw,blocks:raw.blocks.map(b=>({...b,paragraphs:[' ']}))},
   {...raw,persona:'이하 생략'}])assert.throws(()=>m.deliverChapter(value,input));
 assert.equal(m.deliverChapter(JSON.stringify(raw),input).complete,true);
});

test('server completion recovers a full legacy response without trusting its self-reported flag',()=>{
 for(const marker of [false,undefined]){
  const raw={...complete(),complete:marker},before=JSON.stringify(raw);
  const delivered=m.deliverChapter(JSON.stringify(raw),input);
  assert.equal(delivered.complete,true);assert.equal(delivered.deliveryVersion,version);
  assert.deepEqual(delivered.blocks,raw.blocks);assert.equal(JSON.stringify(raw),before);
  assert.equal(chapterDeliveryFailure(raw,input.chapter),'CHAPTER_INCOMPLETE','stored completion remains strict');
  for(const broken of [{...raw,blocks:raw.blocks.slice(1)},
   {...raw,blocks:raw.blocks.map(b=>({...b,paragraphs:['아직 작성 중입니다.']}))},
   {...raw,persona:'다음 응답에서 계속'}, {...raw,chapterId:'different'}])assert.throws(()=>m.deliverChapter(broken,input));
 }
});

test('every v6 money chapter of all four saju fish tiers is deliverable without a provider completion marker',()=>{
 for(const fish of ['mackerel','salmon','flounder','tuna']){
  const p=m.products.find(p=>p.id==='saju_'+fish),chapters=m.consultationManifest(p,m.consultationKinds.saju.find(k=>k.id==='money'));
  const previous=[];
  for(const chapter of chapters){
   const request={...input,chapter:{...chapter,factSelectors:{saju:context.facts.map(f=>f.label)}},previous};
   const raw={...m.mockReadingV5(request,context.facts.map(f=>f.id)),chapterId:chapter.id};
   const delivered=m.deliverChapter(raw,request);
   assert.equal(delivered.complete,true);assert.equal(chapterDeliveryFailure(delivered,chapter),'');
   previous.push(delivered);
  }
  assert.equal(previous.length,chapters.length);
 }
});

test('complete section content is delivered immediately at 40% or 15% of the editorial minimum',()=>{
 const sized=ratio=>{const body=complete(),per=Math.ceil(input.chapter.minimumChars*ratio/body.blocks.length);
  return {...body,example:'',advice:'',blocks:body.blocks.map((b,i)=>({...b,paragraphs:[`${i}`.padEnd(per,'흐')]}))};};
 const floor=chapterDeliveryFloor(input.chapter),near=sized(.4),short=sized(.15);
 assert.equal(floor,Math.max(120,Math.ceil(input.chapter.minimumChars*.3)));
 assert.ok(deliveredCharacterCount(near)<input.chapter.minimumChars&&deliveredCharacterCount(short)<floor);
 assert.equal(chapterDeliveryFailure(near,input.chapter),'');assert.equal(m.deliverChapter(near,input).complete,true);
 assert.equal(chapterDeliveryFailure(short,input.chapter),'');assert.equal(m.deliverChapter(short,input).shortDelivery,true);
});

test('a disease claim is removed sentence by sentence and the chapter is still delivered',()=>{
 const raw=complete(),claim='내년에는 병에 걸립니다.';
 const delivered=m.deliverChapter({...raw,blocks:raw.blocks.map((b,i)=>i?b:{...b,paragraphs:[`${b.paragraphs[0]} ${claim}`,...b.paragraphs.slice(1)]})},input);
 assert.equal(delivered.complete,true);assert.ok(!JSON.stringify(delivered).includes(claim));
 assert.ok(delivered.blocks[0].paragraphs.join(' ').includes(raw.blocks[0].paragraphs[0].trim().slice(0,20)));
});

test('all 28 catalog products share the explicit one-chapter identity and completion contract',async()=>{
 const seen=new Set();let calls=0;
 for(const p of m.products){
  const selected=m.consultationKinds[m.consultationDomain(p)].find(k=>m.supportsKind(p,k));
  const chapter=m.consultationManifest(p,selected)[0];let sent;
  await new m.StructuredChapterProvider({generate:async request=>{sent=request;calls++;return {result:{},provider:'mock',model:'fixture'};}})
    .generateChapter({...input,chapter,analysis:{contexts:Object.fromEntries(p.systems.map(domain=>[domain,{...context,domain,facts:context.facts.map(f=>({...f,id:f.id.replace('saju.',domain+'.')}))}])),signals:[],themes:[]}});
  assert.deepEqual(sent.sectionTitles,[chapter.title]);
  assert.deepEqual(sent.outputSchema.properties.chapterId.enum,[chapter.id]);
  assert.ok(!sent.outputSchema.required.includes('complete'));
  assert.equal(sent.outputSchema.properties.complete,undefined,'the model writes content; the server decides completion');
  assert.equal(JSON.parse(sent.domainRules).completionContract.chapterId,chapter.id);
  const counsel=JSON.parse(sent.domainRules).readerCounsel;
  assert.match(counsel.numbers,/내부 점수/);
  assert.match(counsel.counseling,/부담에 공감한 뒤/);
  assert.match(counsel.opening,p.systems.every(domain=>domain==='tarot')?/타고난 성격을 지어내지 않는다/:/신청한 주제와 구체적인 질문/);
  seen.add(p.id);
 }
 assert.equal(seen.size,28);assert.equal(calls,28);
});

test('normal descriptions of continuing luck are not mistaken for a truncated response',()=>{
 const body={...complete(),summary:'현재의 대운에서는 자원을 정리하는 흐름이 계속됩니다.'};
 assert.equal(chapterDeliveryFailure(body,input.chapter),'');
 for(const text of ['계속됩니다.','계속…','다음 응답에서 계속','이하 생략']){
  const interrupted={...body,blocks:body.blocks.map((b,i)=>i?b:{...b,paragraphs:[...b.paragraphs,text]})};
  assert.equal(chapterDeliveryFailure(interrupted,input.chapter),'CHAPTER_INCOMPLETE');
 }
});

test('three major-luck inputs keep the purchased topic chapters and pass only supplied cycle evidence',async()=>{
 for(const [count,direction] of [[8,'forward'],[10,'reverse'],[12,'forward']]){
  const cycles=Array.from({length:count},(_,i)=>({index:i,startAge:3+i*10}));
  const value={available:true,direction,cycles,currentCycle:cycles[2]};
  const ctx={...context,facts:[...context.facts,{id:'saju.majorLuck',label:'majorLuck',value}]};let sent;
  await new m.StructuredChapterProvider({generate:async request=>{sent=request;return {result:{},provider:'mock',model:'fixture'};}})
    .generateChapter({...input,analysis:{...input.analysis,contexts:{saju:ctx}}});
  assert.equal(manifest.length,15,'v6 topic chapters are not one chapter per cycle');
  assert.deepEqual(sent.calculatedData.facts.find(f=>f.label==='majorLuck').value,{direction,currentCycle:cycles[2]});
  assert.deepEqual(sent.sectionTitles,[manifest[4].title]);
 }
 assert.ok(CHAPTER_LEASE_MS>=CHAPTER_TIMEOUT_MS+90000);
});

test('recovery plan preserves legacy delivered content and fails closed on payment, missing input or changed chapters',()=>{
 const body=complete(),row={_id:'order',userId:'owner',state:'FORTUNE_FAILED',productId:'saju_tuna',chapters:[body],chapterAttempts:{0:1,1:3},
  snapshot:{natalInput:{personA:{}},analysis:{contexts:{saju:context}},manifest:[input.chapter,{...input.chapter,id:'missing'}]}};
 const payment={userId:'owner',status:'paid',metadata:{consumedBy:'order'}};
 const before=JSON.stringify(row);
 const plan=chapterRecoveryPlan(row,payment);
 assert.deepEqual(plan.generate,['missing']);assert.equal(plan.expectedFirstCalls,1);assert.equal(plan.manualGrant,1);
 assert.ok(plan.blockers.includes('PAYMENT_COMMIT_MARKER_APPROVAL_REQUIRED'));
 assert.equal(chapterRecoveryPlan(row,payment,{allowPaymentCommitMarkers:true}).ready,true);
 assert.ok(chapterRecoveryPlan(row,{...payment,status:'refunded'}).blockers.includes('PAYMENT_NOT_ACTIVE'));
 assert.ok(chapterRecoveryPlan({...row,snapshot:{...row.snapshot,natalInput:null}},payment).blockers.includes('ORIGINAL_INPUT_MISSING'));
 assert.ok(chapterRecoveryPlan({...row,chapters:[{...body,blocks:[]}]},payment).blockers.includes('SAVED_CHAPTER_REVIEW_REQUIRED'));
 assert.equal(JSON.stringify(row),before);
});

test('a summary restating an earlier chapter is caught, replaced by a sentence from the middle of the chapter, and falls back to its opening when nothing new is left',()=>{
 // T rerun 2026-10-10 ch3/ch4: the same conclusion reworded (whole 0.70).
 const earlier='지금 회사에 남아 사내 이동을 노리는 게 너의 핵심 가치와 현실적인 제약에 더 잘 맞아. 이직은 새로운 가능성이 있지만, 준비 과정에서 예상치 못한 복잡함에 휘말리거나 고립될 위험이 더 크다고 해.';
 const restated='지금 회사에 남아 사내 이동을 노리는 게 너의 핵심 가치와 현실적인 제약에 더 잘 맞을 수 있어. 이직은 새로운 가능성이 있지만, 혼자 감당해야 할 부담과 고립될 위험이 더 크다고 해.';
 // Y2 ch7/ch9: a new first sentence, the second copied (whole 0.56, sentence 0.95).
 const y2a='너는 돈을 꼼꼼하게 계획하고 지키려는 성향이 강한 반면, 상대는 돈을 유연하게 다루고 변화에 맞춰 움직이려는 경향이 있어. 공동의 목표를 위한 자금은 공동 통장으로 투명하게 관리하되, 각자의 생활비는 자율적으로 쓰는 방식이 갈등을 줄이는 데 더 효과적일 거야.';
 const y2b='너는 계획적이고 안정적인 재물 관리를 선호하고 파트너는 유연하게 재물을 확장하려 할 수 있어. 공동의 목표를 위한 자금은 공동 통장으로 투명하게 관리하되, 각자의 생활비는 자율적으로 쓰는 방식이 갈등을 줄이는 데 더 효과적이야.';
 // T rerun ch1/ch5: independent chapter summaries on the same question (0.23).
 const own='지금 회사에 남는다면 익숙한 자원을 활용하며 현실적인 선택지를 명확히 볼 수 있고, 이는 새로운 관점에서 중요한 결정을 내리려는 너의 핵심 가치에 부합할 거야.';
 const first='지금은 새로운 관점에서 상황을 바라보며 결정에 신중을 기하고 있어. 내년 상반기 이직은 잠재력은 크지만 고립될 위험이 있고, 현재 회사에 남으면 안정적으로 스스로의 성취를 일굴 수 있을 거야.';
 assert.equal(m.repeatedSummary(restated,earlier),true);
 assert.equal(m.repeatedSummary(y2b,y2a),true);
 assert.equal(m.repeatedSummary(earlier,earlier),true);
 assert.equal(m.repeatedSummary(own,first),false);
 assert.equal(m.repeatedSummary('짧은 요약','다른 요약'),false);
 const raw={...complete(),summary:restated},previous=[{summary:earlier,example:'',topics:[]}];
 assert.throws(()=>m.validateChapter(raw,{...input,previous}),{code:'CHAPTER_SUMMARY_REPEATED'});
 assert.doesNotThrow(()=>m.validateChapter({...raw,summary:own},{...input,previous:[{summary:first,example:'',topics:[]}]}));
 const delivered=m.deliverChapter(raw,{...input,previous});
 const paragraphs=delivered.blocks.flatMap(b=>b.paragraphs);
 assert.notEqual(delivered.summary,restated);
 assert.ok(paragraphs.some(p=>p.includes(delivered.summary)),'the replacement is this chapter\'s own text');
 // 2.1g (5a): the live 자미 chapters 5 and 7 quoted the first body sentence, so the same line stood twice in a row.
 assert.ok(!paragraphs[0].startsWith(delivered.summary),'the quote is not the sentence right below it');
 assert.equal(m.repeatedSummary(delivered.summary,earlier),false);
 assert.equal(chapterDeliveryFailure(delivered,input.chapter),'');
 assert.equal(raw.summary,restated,'delivery does not mutate the provider response');
 // Y3 rerun 2026-10-10 ch10: a lifted opener began "하지만 2028년…", pointing back at a sentence the summary does not carry.
 const joined={...raw,blocks:raw.blocks.map((b,i)=>i?b:{...b,paragraphs:b.paragraphs.map((p,j)=>j?p:`하지만 ${p}`)})};
 const lifted=m.deliverChapter(joined,{...input,previous});
 assert.doesNotMatch(lifted.summary,/^하지만/);
 assert.ok(lifted.blocks.flatMap(b=>b.paragraphs).some(p=>p.includes(lifted.summary)),'the quote is still the chapter\'s own sentence');
 // S9-Y: a summary is a format detail, never a reason to withhold or regenerate a paid chapter (principle 17).
 const exhausted=m.deliverChapter(raw,{...input,previous:[...previous,...paragraphs.map(summary=>({summary,example:'',topics:[]}))]});
 assert.equal(exhausted.complete,true);assert.ok(exhausted.summary);
 assert.ok(paragraphs.some(p=>p.startsWith(exhausted.summary)),'the fallback is still this chapter\'s own opening');
 assert.equal(chapterDeliveryFailure(exhausted,input.chapter),'');
});

test('S9-Y: misordered or split section blocks are put back in section order instead of buying another call',()=>{
 const raw=complete(),[a,b,...rest]=raw.blocks,sections=input.chapter.sections.map(s=>s.id);
 const extra='이 소절에서 덧붙일 점은 지금 맡은 역할의 우선순위를 다시 정하고 한 주 단위로 달라진 점을 적어 두는 일입니다.';
 const swapped=m.deliverChapter({...raw,blocks:[b,a,...rest]},input);
 assert.deepEqual(swapped.blocks.map(x=>x.id),sections);assert.deepEqual(swapped.blocks,raw.blocks);
 const split=m.deliverChapter({...raw,blocks:[a,b,...rest,{id:a.id,title:'',paragraphs:[extra],sources:[]},
  {id:'stray',title:'남는 소절',paragraphs:['정해진 소절이 아닌 곳에 쓴 문단은 배치할 곳이 없어 전달하지 않습니다.'],sources:[]}]},input);
 assert.deepEqual(split.blocks.map(x=>x.id),sections);
 assert.deepEqual(split.blocks[0].paragraphs,[...a.paragraphs,extra]);
 assert.equal(chapterDeliveryFailure(split,input.chapter),'');
 assert.equal(raw.blocks[0],a,'alignment does not mutate the provider response');
 // A missing section is still never invented.
 assert.throws(()=>m.deliverChapter({...raw,blocks:[b,a,...rest].slice(1)},input));
});

test('S9-Y: pruning copies of earlier chapters never empties a section; only its least repeated sentence stays',()=>{
 const raw=complete(),copied=raw.blocks[4].paragraphs;
 const previous=[{summary:'앞 장',example:'',topics:[],blocks:[{id:'x',title:'t',paragraphs:copied}]}];
 const delivered=m.deliverChapter(raw,{...input,previous});
 assert.deepEqual(delivered.blocks.map(b=>b.id),input.chapter.sections.map(s=>s.id));
 // 2.1g (5e): the copied first paragraph used to be delivered a second time. One sentence is the least a section can keep.
 const kept=delivered.blocks[4].paragraphs.join(' ');
 assert.ok(kept.trim()&&copied.some(p=>p.includes(kept)),'the section keeps its own text');
 assert.equal(kept.split(/(?<=[.!?])\s+/u).length,1);assert.ok(kept.length<copied[0].length);
 assert.equal(chapterDeliveryFailure(delivered,input.chapter),'');
 // A section that copies a paragraph and then says something new keeps only the new sentence.
 const news='오늘은 할 일 하나만 정합니다.';
 const mixed=m.deliverChapter({...raw,blocks:raw.blocks.map((b,i)=>i===4?{...b,paragraphs:copied.map((p,j)=>j?p:`${p} ${news}`)}:b)},{...input,previous});
 assert.deepEqual(mixed.blocks[4].paragraphs,[news]);
});

test('S9-Y: near-copy pruning looks back six chapters; older chapters keep only the exact-copy check',()=>{
 const raw=complete(),near=p=>p.split('. ').slice(0,-1).join('. ')+'.';
 const old={summary:'오래된 장의 결론',example:'',topics:[],blocks:[{id:'x',title:'t',paragraphs:raw.blocks[0].paragraphs.map(near)}]};
 const filler=Array.from({length:6},(_,i)=>({summary:`중간 장 ${i}의 결론`,example:'',topics:[],blocks:[]}));
 assert.deepEqual(m.deliverChapter(raw,{...input,previous:[old,...filler]}).blocks[0].paragraphs,raw.blocks[0].paragraphs);
 const pruned=m.deliverChapter(raw,{...input,previous:[...filler,old]}).blocks[0].paragraphs;
 assert.ok(pruned.join('').length<raw.blocks[0].paragraphs.join('').length);
});

test('D8: tier timeouts and leases follow the delivery table only for orders carrying the timeout policy',()=>{
 const table={mackerel:120000,salmon:150000,flounder:180000,tuna:240000,assorted:240000,omakase:240000};
 for(const [fishId,ms] of Object.entries(table)){
  const order={snapshot:{chapterTimeoutPolicy:CHAPTER_TIMEOUT_POLICY,product:{fishId}}};
  assert.equal(chapterTimeoutMs(order),ms,fishId);assert.equal(chapterLeaseMs(order),ms+90000,fishId);
 }
 // Orders paid before the policy, and rows without a snapshot, keep 240s / 330s.
 for(const order of [{snapshot:{product:{fishId:'mackerel'}}},{snapshot:{chapterTimeoutPolicy:'other',product:{fishId:'salmon'}}},{},undefined]){
  assert.equal(chapterTimeoutMs(order),240000);assert.equal(chapterLeaseMs(order),330000);
 }
 // recovery.js budgets with CHAPTER_LEASE_MS, which must cover the largest tier lease.
 assert.equal(CHAPTER_LEASE_MS,Math.max(...Object.values(table))+90000);
});

test('short content is delivered without a repair call; identity, empty sections and cutoffs remain protected',()=>{
 const sized=ratio=>{const body=complete(),per=Math.ceil(input.chapter.minimumChars*ratio/body.blocks.length);
  return {...body,example:'',advice:'',blocks:body.blocks.map((b,i)=>({...b,paragraphs:[`${i}`.padEnd(per,'흐')]}))};};
 const short=sized(.15),candidate=m.deliverChapter(short,input);
 assert.equal(candidate.complete,true);assert.equal(candidate.deliveryVersion,version);assert.equal(candidate.shortDelivery,true);
 assert.ok(deliveredCharacterCount(candidate)<chapterDeliveryFloor(input.chapter));
 assert.equal(chapterDeliveryFailure({...candidate,shortDelivery:true},input.chapter),'');
 // The flag keeps the empty-response, section and continuation guards.
 assert.equal(chapterDeliveryFailure({...candidate,shortDelivery:true,blocks:candidate.blocks.map(b=>({...b,paragraphs:[' ']}))},input.chapter),'INVALID_CHAPTER');
 assert.equal(chapterDeliveryFailure({...candidate,shortDelivery:true,blocks:candidate.blocks.slice(1)},input.chapter),'INVALID_CHAPTER_BLOCKS');
 assert.equal(chapterDeliveryFailure({...candidate,shortDelivery:true,persona:'이하 생략'},input.chapter),'CHAPTER_INCOMPLETE');
 // A cut-off or malformed short reply carries no draft to keep.
 for(const value of [{...short,blocks:short.blocks.slice(1)},{...short,persona:'이하 생략'}]){
  let e;try{m.deliverChapter(value,input);}catch(caught){e=caught;}
  assert.ok(e&&!e.shortCandidate);
 }
 // The server derives the marker; a model-supplied flag cannot change the decision.
 assert.equal(m.deliverChapter({...short,shortDelivery:false},input).shortDelivery,true);
 assert.equal(m.deliverChapter({...complete(),shortDelivery:true},input).shortDelivery,undefined);
});

test('delivery fallback cannot reintroduce a birth-chart-only favourable period',()=>{
 const facts=[{id:'astrology.planets',label:'planets',value:[{name:'태양',house:3}]}];
 const next={...input,locale:'ko',chapter:{...input.chapter,questionPolicy:'question-consultation-20261007',systems:['astrology'],factSelectors:{astrology:['planets']}},analysis:{...input.analysis,contexts:{astrology:{...context,domain:'astrology',facts}},consultation:{asOf:'2026-10-13',questions:[],questionDecision:{}}}};
 const raw={...complete(),summary:'2027년 상반기가 이직에 유리한 시기야.',sources:['unknown']};
 const out=m.deliverChapter(raw,next);
 assert.match(out.summary,/계산 근거/);assert.doesNotMatch(JSON.stringify(out),/2027년 상반기가 이직에 유리한/);
 assert.doesNotThrow(()=>m.validatePreciseTiming(out,next.analysis.consultation,facts));assert.equal(out.complete,true);
 for(const summary of ['내년 상반기까지는 새로운 가능성을 찾게 될 거야.','2026년 4분기부터 2027년 상반기까지의 흐름을 보면 중요한 전환점을 맞이할 수 있어.','이 흐름이 올해 내내 이어질 수 있어.','올해 4분기부터 내년 상반기에 이런 갈등이 반복될 수 있어.']){
  const repaired=m.deliverChapter({...raw,summary},next);
  assert.match(repaired.summary,/계산 근거/);
 }
 const echoed=m.deliverChapter({...raw,summary:'내년 상반기에 이직을 고민한다면 네 기질에 맞는 업무와 수입 안정성을 확인해 봐.'},next);
 assert.match(echoed.summary,/이직을 고민한다면/);
});
