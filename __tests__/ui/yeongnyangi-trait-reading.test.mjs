// 2026-12-17 2-2: 영냥이 28종과 무료 운세의 성향 프로필 2판. 실제 계산과 프롬프트 코드로 돌리고 모델·DB·결제는 부르지 않는다.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {m,env,offEnv,order,request} from '../fixtures/yeongnyangi-trait-harness.mjs';

const paid=m.products.filter(product=>m.traitReadingApplies(env,{productId:product.id,locale:'ko'}));
const rulesOf=seen=>JSON.parse(seen.domainRules);
const bodyOf=(row,paragraphs=['이번 선택은 일의 크기보다 맡을 몫이 분명한지로 갈려.'],extra={})=>({summary:'옮겨도 돼.',topics:[],keywords:[],blocks:row.snapshot.manifest[0].sections.map((section,index)=>({id:section.id,title:section.title,paragraphs:index?['오늘 밤에 놓고 갈 일을 적어.']:paragraphs,sources:[]})),...extra});
const finish=(row,body,index=0,previous=[])=>m.finishCounselChapter(structuredClone(body),{chapter:row.snapshot.manifest[index],analysis:m.snapshotAnalysis(row.snapshot),previous,locale:'ko'},()=>false);
const CHARS_PER_TOKEN=.38,TOKEN_LIMIT=50000;

test('28종 모두 켜져 있고, 프로필을 저장하며, 입력 상한 안에서 성향을 싣는다',async()=>{
 assert.equal(paid.length,28);
 for(const product of paid){
  const ask=m.consultationKinds[m.consultationDomain(product)].find(kind=>kind.id==='ask');
  const row=await order(product.id,{kind:ask&&m.supportsKind(product,ask)?'ask':null}),{analysis,answerVoice}=row.snapshot,reading=analysis.traitReading;
  assert.equal(reading?.version,m.TRAIT_READING_VERSION,product.id);assert.equal(answerVoice,'answer-voice-v6',product.id);
  if(reading.pending){assert.ok(product.id.startsWith('tarot_'),product.id);continue;}
  const {seen,text}=await request(row),rules=rulesOf(seen);
  assert.ok((text.systemPrompt+text.prompt).length*CHARS_PER_TOKEN<TOKEN_LIMIT,`${product.id} input`);
  assert.equal(rules.recognition.version,m.TRAIT_RECOGNITION_VERSION,product.id);
  assert.ok(rules.innateTraits.lines.length,product.id);
  assert.doesNotMatch(JSON.stringify(rules.innateTraits),/undefined|Uttara|Ashadha|Sagittarius|Taurus/u,product.id);
  assert.ok(reading.question.say,product.id);if(analysis.consultation.questions.some(question=>question.chapterId===row.snapshot.manifest[0].id))assert.ok(rules.innateTraits.forThisQuestion?.length,`${product.id} question`);
 }
});

test('스위치에서 빼면 새 상담은 옛 방식이고, 이미 시작한 상담은 저장본으로 끝난다',async()=>{
 const off=await order('saju_mackerel',{flags:offEnv});
 assert.equal(off.snapshot.analysis.traitReading,undefined);
 const before=rulesOf((await request(off)).seen);
 assert.equal(before.innateTraits,undefined);assert.equal(before.recognition.version,'grounded-recognition-20261007');
 const plain=bodyOf(off);assert.deepEqual(finish(off,plain).blocks[0].paragraphs.slice(0,1),plain.blocks[0].paragraphs);
 const on=await order('saju_mackerel'),stored=structuredClone(on.snapshot.analysis.traitReading);
 on.snapshot.analysis.traitReading.rows[on.snapshot.manifest[0].id].lines=['- 저장된 줄만 쓴다'];
 assert.deepEqual(rulesOf((await request(on)).seen).innateTraits.lines,['- 저장된 줄만 쓴다']);
 assert.ok(stored.rows[on.snapshot.manifest[0].id].lines.length>5);
});

test('비한국어·연이와 네오 채팅·모드 상담은 켜지 않는다',()=>{
 for(const extra of [{locale:'en'},{persona:'yeoni'},{mode:'spirit-v1'}])assert.equal(m.traitReadingApplies(env,{productId:'saju_mackerel',...extra}),false);
 assert.equal(m.traitReadingApplies({...env,TRAIT_PROFILE_V2:'yeongnyangi-ziwei-tuna'},{productId:'saju_mackerel'}),false);
});

test('장마다 다른 성향을 주고, 융합은 함께 가리키는 성향으로 연다',async()=>{
 const row=await order('fusion_saju_ziwei',{kind:null}),{traitReading}=row.snapshot.analysis,manifest=row.snapshot.manifest;
 const keys=manifest.map(chapter=>traitReading.rows[chapter.id]).filter(item=>item?.role==='fact'||item?.role==='lead').flatMap(item=>item.facts.map(fact=>`${fact.system}:${String(fact.key).replace(`${fact.system}:`,'')}`));
 assert.ok(keys.length>=5);assert.equal(new Set(keys).size,keys.length,'같은 성향을 두 장에 주지 않는다');
 assert.match(traitReading.rows[manifest[0].id].lines.join('\n'),/여러 체계가 함께 가리키는 것/u);
 assert.doesNotMatch(JSON.stringify(traitReading),/드문|흔치 않|특별한 인연|기적/u);
 assert.match(rulesOf((await request(row,1)).seen).innateTraits.alreadyToldInFirstChapter[0],/·/u);
});

test('모델이 빠뜨린 성향·질문 연결은 영냥이 반말로 더하고, 두 번 더하지 않는다',async()=>{
 const row=await order('saju_mackerel'),question=row.snapshot.analysis.consultation.questions[0];
 const body=bodyOf(row,undefined,{questionAnswers:[{questionId:question.id,answer:'옮겨도 돼.',reason:'올해는 일이 드러나.',timing:'봄까지 봐.',action:'목표를 물어봐.'}]});
 body.blocks.at(-1).paragraphs=['이럴 때는 이렇게 하면 도움이 돼. 오늘 밤에 놓고 갈 일을 적어.'];
 const out=finish(row,body),first=out.blocks[0].paragraphs[0];
 assert.match(first,/^네 얘기부터 할게\. /u);assert.match(first,/장점이야\. .*약점이야\. /u);assert.doesNotMatch(first,/(?:요|니다)[.!]/u);
 assert.equal(out.blocks[0].paragraphs[1],body.blocks[0].paragraphs[0]);
 assert.match(out.questionAnswers[0].reason,/^올해는 일이 드러나\. 이 질문 앞에서도 네 방식이 그대로 나와\./u);
 assert.equal(out.blocks.at(-1).paragraphs[0],'오늘 밤에 놓고 갈 일을 적어.');
 assert.deepEqual(finish(row,out),out);
 const honorific=await order('saju_mackerel',{voiceStyle:'honorific'});
 if(honorific.snapshot.voiceStyle==='honorific')assert.match(finish(honorific,bodyOf(honorific)).blocks[0].paragraphs[0],/^손님 얘기부터 할게요\. /u);
});

test('모델이 이미 말한 성향은 다시 넣지 않고, 저장본이 망가져도 본문은 그대로 나간다',async()=>{
 const row=await order('saju_mackerel'),chapter=row.snapshot.manifest[0],fact=row.snapshot.analysis.traitReading.rows[chapter.id].facts[0];
 const told=[fact.scene,fact.need,fact.strength,fact.weakness,fact.help].flat().join(' ');
 assert.equal(finish(row,bodyOf(row,[told])).blocks[0].paragraphs[0],told);
 const broken=structuredClone(row);broken.snapshot.analysis.traitReading.rows[chapter.id]={role:'lead',say:'가. 나.',facts:null};
 const body=bodyOf(broken);assert.equal(finish(broken,body).blocks[0].paragraphs[0],body.blocks[0].paragraphs[0]);
});

test('타로는 카드를 뽑은 뒤에 지금의 태도로 저장하고 타고난 성향이라고 말하지 않는다',async()=>{
 const row=await order('tarot_salmon',{kind:'spread',tarotSpreadId:'yn_knot_three'});
 assert.equal(row.snapshot.analysis.traitReading.pending,true);
 const drawn=await m.drawTarotSpread(env,'owner',row._id,{picks:[1,2,3]}),reading=drawn.snapshot.analysis.traitReading;
 assert.equal(reading.pending,undefined);
 const first=reading.rows[drawn.snapshot.manifest[0].id];
 assert.match(first.lines.join('\n'),/카드가 비추는 지금의 태도/u);assert.match(first.say,/^카드가 지금의 네 모습부터 보여 줘\. /u);
 assert.doesNotMatch(JSON.stringify(reading),/타고난|태어나/u);
 assert.match(rulesOf((await request(drawn)).seen).recognition.contract,/카드로 타고난 성격을 말하지 않는다/u);
});
// 2-6d (2026-12-18): 새 타로 주문만 "카드를 성향·기질이라 부르지 않는다" 줄을 준비할 때 고정한다. 그 전에 준비한 주문은 카드를 뒤에 뽑아도 줄이 붙지 않고,
// 인식 지시는 2-6d 직전 origin/main(1b73d0ec38)에서 잰 해시와 같다.
test('새 타로 주문은 카드를 지금의 태도로 부르는 줄을 고정하고, 그 전 주문의 인식 지시는 한 글자도 같다',async()=>{
 const rule=/"성향"·"기질"·"성격"이라고 부르지 않는다/u;
 const row=await order('tarot_salmon',{kind:'spread',tarotSpreadId:'yn_knot_three'});
 assert.equal(row.snapshot.analysis.traitReading.stance,m.TAROT_STANCE_VERSION);
 const drawn=await m.drawTarotSpread(env,'owner',row._id,{picks:[1,2,3]}),reading=drawn.snapshot.analysis.traitReading;
 assert.equal(reading.stance,m.TAROT_STANCE_VERSION);assert.equal(reading.pending,undefined);
 assert.match(rulesOf((await request(drawn)).seen).recognition.contract,rule);
 for(const placement of ['opening','detail','followup'])assert.match(m.traitRecognition(reading,placement).contract,rule);
 // 2-6d 전에 준비해 카드를 아직 안 뽑은 주문
 const earlier=await order('tarot_salmon',{kind:'spread',tarotSpreadId:'yn_knot_three'});
 delete earlier.snapshot.analysis.traitReading.stance;
 const late=(await m.drawTarotSpread(env,'owner',earlier._id,{picks:[1,2,3]})).snapshot.analysis.traitReading;
 assert.equal(late.stance,undefined);
 assert.doesNotMatch(rulesOf((await request(await m.drawTarotSpread(env,'owner',earlier._id,{picks:[1,2,3]}))).seen).recognition.contract,rule);
 const out={};
 for(const systems of [['tarot'],['saju'],['astrology','tarot']])for(const placement of ['opening','detail','followup'])for(const head of [['- 대표 태도: x'],[]]){
  out[`${systems.join('+')}/${placement}/${head.length}`]=createHash('sha256').update(JSON.stringify(m.traitRecognition({systems,head,rows:{}},placement))).digest('hex').slice(0,12);
 }
 assert.equal(createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0,16),'2ab4753ac4a872b1');
 // 생시·별 체계 주문에는 붙지 않는다.
 assert.equal((await order('saju_mackerel')).snapshot.analysis.traitReading.stance,undefined);
});

test('숙요 원고는 월숙표로 정한 본명숙에만 붙고, 옛 방식으로 저장된 상담에는 붙지 않는다',async()=>{
 const context=(await order('sukuyo_mackerel')).snapshot.analysis.contexts.sukuyo,name=context.facts.find(fact=>fact.label==='personA').value;
 assert.equal(name.name,'위');assert.equal(name.rule,'lunar-table-v1');
 assert.match(JSON.stringify(m.domainTraitProfile('sukuyo',context)),/위숙\(危宿\), 음력 4월 21일/u);
 const {rule,lunarTable,...legacy}=name;
 assert.equal(m.domainTraitProfile('sukuyo',{...context,facts:context.facts.map(fact=>fact.label==='personA'?{...fact,value:legacy}:fact)}),null);
 const off=await order('sukuyo_mackerel',{flags:{...env,NATAL_MANSION_LUNAR_TABLE_V1:'false'}}),old=off.snapshot.analysis.contexts.sukuyo.facts.find(fact=>fact.label==='personA').value;
 assert.equal(old.rule,undefined);assert.notEqual(old.name,'위');
});

test('출생시간을 몰라도 사주 상담은 시주 없이 성향으로 연다',async()=>{
 const row=await order('saju_mackerel',{profileId:'notime'}),first=row.snapshot.analysis.traitReading.rows[row.snapshot.manifest[0].id];
 assert.equal(first.role,'lead');assert.doesNotMatch(JSON.stringify(row.snapshot.analysis.traitReading),/시주|시간/u);
});

test('저장된 성향 원고는 손님 화면 응답에 나가지 않는다',async()=>{
 const row=await order('saju_mackerel');
 assert.doesNotMatch(JSON.stringify(m.presentFortune({...row,state:'CREATED'})),/traitReading|남들이 오해하는 점/u);
});

test('새 판에서는 흐리거나 서로 부딪히는 지시가 남지 않는다',async()=>{
 for(const id of ['saju_mackerel','vedic_salmon','fusion_all']){
  const {text}=await request(await order(id)),all=`${text.systemPrompt}\n${text.prompt}`;
  for(const old of ["'이렇게 하면 도움이 된다'는 행동 순으로",'하나의 근거로 성격·직업','일간 비유 하나로 성격을 확정하지','앞 장의 요약·질문 답·기질 설명으로','전체 인격의 강약이나','만약 …한 상황이 반복됐다면'])assert.ok(!all.includes(old),`${id}: ${old}`);
 }
 assert.notEqual(m.recognitionPersona(false),m.persona);assert.match(m.recognitionPersona(true),/손님이 평소 어떻게 움직이는지.*배정된 성향/u);
});

const freeInput={personA:{birthDate:'1990-05-15',birthTime:'10:30',calendarType:'solar',gender:'female',birthPlace:{name:'서울',latitude:37.5665,longitude:126.978,timezone:'Asia/Seoul'}},question:'이직해도 될까?',readingMode:'personal'};
const cards=[['M08','힘','upright','cause'],['M12','매달린 사람','reversed','process'],['M19','태양','upright','outcome']].map(([cardId,nameKo,orientation,positionKey])=>({cardId,nameKo,orientation,positionKey,interpretation:`${nameKo}의 뜻.`}));
test('무료 운세: 성향부터 분명하게 말하고, 영어 이름·면책 문장이 없으며, 끄면 1판이다',async()=>{
 for(const category of ['saju','ziwei','astrology','vedic','sukuyo','comprehensive','basic','tarot']){
  const reading=await m.calculateFree(category,freeInput,{},'2026-12-17',env,cards),text=[reading.summary,...reading.paragraphs].join('\n');
  assert.equal(reading.version,['comprehensive','basic','tarot'].includes(category)?'anchovy-free-v3':'anchovy-natal-v2',category);
  assert.doesNotMatch(text,/확정하지|단정|[A-Za-z]{4,}|허이야|드문|(?:요|니다)[.!]/u,category);
  assert.doesNotMatch(JSON.stringify([reading.basis,reading.limitations]),/Uttara|"Sun"|"Moon"|확정하지 않|승인 판정/u,category);
  assert.match(reading.paragraphs[0],category==='tarot'?/^카드가 지금의 네 모습부터/u:/^네 얘기부터 할게/u,category);
  if(category==='tarot')assert.doesNotMatch(text,/타고난/u);
  assert.equal(new Set(reading.paragraphs).size,reading.paragraphs.length,category);
 }
 const off=await m.calculateFree('saju',freeInput,{},'2026-12-17',offEnv);
 assert.equal(off.version,'anchovy-natal-v1');assert.match(off.summary,/^네 바탕에서/u);
});
