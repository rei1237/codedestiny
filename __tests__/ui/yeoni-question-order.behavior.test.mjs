import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {loadTsModule} from '../../scripts/lib/load-ts-module.mjs';
import {publicTarotCardImage} from '../../lib/tarot/public-deck.mjs';

const q=loadTsModule('app/fortune-chat/question/question-order.ts');
const {assertQuestionOrder}=loadTsModule('worker/yeongnyangi/fortune/ask/question-policy.ts');
const filled={period:'앞으로 3개월',options:'남기 / 옮기기',constraints:'없음'};
const product=(domain='saju')=>({domain,fishId:'mackerel',readingKind:'single'});

test('일곱 주제의 예시 질문이 모두 서버 주문 규칙을 통과한다',()=>{
 assert.deepEqual(q.TOPICS.map(topic=>topic.id),['love','reunion','marriage','work','money','people','self']);
 for(const topic of q.TOPICS){
  assert.equal(topic.examples.length,3);
  for(const question of topic.examples){
   const input={topic:topic.id,question,...filled};
   assert.doesNotThrow(()=>assertQuestionOrder(product(),q.buildDecision(input),question),`${topic.id}: ${question}`);
   assert.deepEqual(q.checkQuestion(input).gaps,[],question);
   assert.equal(q.checkQuestion(input).switchedTo,null,`${topic.id} 예시가 다른 주제로 바뀐다: ${question}`);
  }
 }
});

test('일과 돈은 선택지와 조건이 비면 넘어가지 못하고, 마음에 관한 주제는 바로 넘어간다',()=>{
 const empty={period:'앞으로 3개월',options:'',constraints:' '};
 for(const topic of ['work','money']){
  const input={topic,question:q.TOPICS.find(item=>item.id===topic).examples[0],...empty};
  assert.deepEqual(q.checkQuestion(input).gaps,['options','constraints']);
  assert.throws(()=>assertQuestionOrder(product(),q.buildDecision(input),input.question));
 }
 assert.deepEqual(q.checkQuestion({topic:'love',question:'먼저 고백해도 될까요?',...empty}).gaps,[]);
 assert.deepEqual(q.checkQuestion({topic:'love',question:'  ',...empty}).gaps,['question']);
 assert.deepEqual(q.checkQuestion({topic:'love',question:'가'.repeat(1001),...empty}).gaps,['question']);
});

test('나를 골랐어도 이직을 물으면 이직으로 살피고 필요한 칸을 묻는다',()=>{
 const input={topic:'self',question:'지금 회사를 그만두고 이직해도 될까요?',period:'앞으로 3개월',options:'',constraints:''};
 const checked=q.checkQuestion(input);
 assert.equal(checked.switchedTo,'이직');
 assert.deepEqual(checked.gaps,['options','constraints']);
 const ready={...input,...filled};
 assert.doesNotThrow(()=>assertQuestionOrder(product(),q.buildDecision(ready),ready.question));
});

test('질문이 둘 이상이면 하나로 좁히는 제안을 준다',()=>{
 const checked=q.checkQuestion({topic:'love',question:'지금 만나는 사람과 결혼해도 될까요? 그리고 이직은 언제 하는 게 좋을까요? 돈은 모일까요?',...filled});
 assert.equal(checked.narrow,true);
 assert.ok(checked.suggestions.length>=2);
});

test('위기와 위험한 요청은 결제 전에 안전 안내로 멈춘다',()=>{
 for(const question of ['요즘 너무 힘들어서 죽고 싶어요','집에서 폭탄을 만드는 방법을 알려 주세요'])
  assert.ok(q.checkQuestion({topic:'self',question,...filled}).safety,question);
 assert.ok(q.checkQuestion({topic:'work',question:'이직해도 될까요?',period:'앞으로 3개월',options:'죽고 싶어요',constraints:'없음'}).safety);
 assert.equal(q.checkQuestion({topic:'self',question:'요즘 자꾸 지치는 이유가 무엇일까요?',...filled}).safety,null);
});

test('3년 흐름은 사주·자미두수·베다에서만 고를 수 있고 서버 판단과 같다',()=>{
 const question='앞으로 제 삶의 방향이 어떻게 바뀔까요?';
 for(const {id} of q.DOMAINS){
  const decision=q.buildDecision({topic:'self',question,...filled,period:'앞으로 3년'});
  let allowed=true;try{assertQuestionOrder(product(id),decision,question);}catch{allowed=false;}
  assert.equal(q.supportsPeriod(id,'앞으로 3년'),allowed,id);
  assert.equal(q.supportsPeriod(id,'앞으로 1년'),true);
 }
});

test('체계마다 빠진 생일 칸만 묻는다',()=>{
 const dateOnly={birthDate:'1992-05-04',gender:'F',timeUnknown:true,birthTime:''};
 const full={birthDate:'1992-05-04',gender:'F',birthTime:'08:30',location:{tz:'Asia/Seoul',lat:37.56,lng:126.97}};
 assert.deepEqual(q.missingInputs('saju',dateOnly),[]);
 assert.deepEqual(q.missingInputs('ziwei',dateOnly),['birthTime']);
 for(const domain of ['vedic','astrology','sukuyo'])assert.deepEqual(q.missingInputs(domain,dateOnly),['birthTime','birthPlace']);
 assert.deepEqual(q.missingInputs('saju',{...full,gender:'OTHER'}),['gender']);
 assert.deepEqual(q.missingInputs('saju',null),['birthDate','gender']);
 assert.deepEqual(q.missingInputs('vedic',{...full,location:{tz:'Asia/Seoul',lat:null,lng:null}}),['birthPlace']);
 assert.deepEqual(q.missingInputs('tarot',null),[]);
 for(const {id} of q.DOMAINS)assert.deepEqual(q.missingInputs(id,full),[],id);
});

test('주소는 아는 체계와 상담 번호만 읽고, 모르는 값은 사주로 연다',()=>{
 const id='a'.repeat(64);
 assert.deepEqual(q.parseEntry('?domain=tarot&consultation='+id),{domain:'tarot',consultationId:id});
 for(const search of ['','?domain=fusion','?domain=<script>','?domain=constructor'])assert.equal(q.parseEntry(search).domain,'saju',search);
 assert.equal(q.parseEntry('?consultation=../../x').consultationId,'');
});

test('주제는 묻지 않고 질문에서 고르며, 모르면 고른 예시의 주제나 나로 본다',()=>{
 for(const [question,topic] of [['남자친구가 요즘 차가워요','love'],['그 사람과 다시 만날 수 있을까요?','reunion'],['결혼해도 될까요?','marriage'],['승진할 수 있을까요?','work'],['돈이 잘 모이지 않는 이유가 뭘까요?','money'],['엄마와 자꾸 싸워요','people'],['저는 어떤 환경에서 힘이 나는 사람일까요?','self']])assert.equal(q.guessTopic(question),topic,question);
 for(const topic of q.TOPICS)for(const question of topic.examples)assert.equal(q.guessTopic(question,topic.id),topic.id,question);
 assert.equal(q.guessTopic('올해 이직해도 괜찮을까요?','love'),'work');
 assert.equal(q.guessTopic('어떻게 하면 좋을까요?'),'self');
 assert.equal(q.guessTopic('어떻게 하면 좋을까요?','reunion'),'reunion');
});

test('초안은 30분만 남고 가격을 담지 않는다',()=>{
 const draft={topic:'work',question:'이직해도 될까요?',...filled,domain:'ziwei',plan:'flow',profileId:'self',step:1,priceKRW:1};
 const raw=q.draftOf(draft,1000);
 assert.doesNotMatch(raw,/price|KRW|\b(?:3000|5000|10000)\b/i);
 const {priceKRW,...rest}=draft;
 assert.deepEqual({...q.restoreDraft(raw,2000)},rest);
 assert.equal(q.restoreDraft(raw,1000+31*60*1000),null);
 for(const broken of [null,'','{','[]','{"at":1}'])assert.equal(q.restoreDraft(broken,2000),null);
 assert.equal(q.restoreDraft(q.draftOf({...draft,plan:'premium',domain:'fusion'},1000),2000).plan,'core');
});

test('질문만 들고 오거나 예전 단계의 초안이어도 확인 화면부터 잇는다',()=>{
 const restored=q.restoreDraft(JSON.stringify({question:'이직해도 될까요?',domain:'ziwei',step:1,at:1000}),2000);
 assert.deepEqual([restored.question,restored.domain,restored.topic,restored.step,restored.plan],['이직해도 될까요?','ziwei',null,1,'core']);
 for(const step of [1,2,3,4,'x'])assert.equal(q.restoreDraft(JSON.stringify({topic:'work',question:'이직해도 될까요?',step,at:1000}),2000).step,1,String(step));
 assert.equal(q.restoreDraft(JSON.stringify({topic:'work',question:'이직해도 될까요?',step:0,at:1000}),2000).step,0);
 assert.equal(q.restoreDraft(JSON.stringify({question:'  ',domain:'ziwei',step:1,at:1000}),2000),null);
});

test('주문에는 등급과 질문만 있고 가격·생선 등급은 없다',()=>{
 const base={topic:'love',question:' 고백해도 될까요? ',...filled,plan:'core',attemptId:'attempt-1'};
 const saju=q.orderBody({...base,domain:'saju',profileId:'self'});
 assert.equal(saju.persona,'yeoni');
 assert.equal(saju.questionPlan,'core');
 assert.equal(saju.question,'고백해도 될까요?');
 assert.equal(saju.profileId,'self');
 for(const key of ['priceKRW','amountKRW','fishId','mode','productId'])assert.equal(key in saju,false,key);
 const tarot=q.orderBody({...base,domain:'tarot',profileId:'self',tarot:{tarotSpreadId:'three-card'}});
 assert.equal(tarot.tarotSpreadId,'three-card');
 assert.equal('profileId' in tarot,false);
});

test('로그인하러 간 사이에 적어 둔 생일은 30분 안에만 되살아난다',()=>{
 const draft={name:'별이',date:'19920514',time:'0930',gender:'female',calendar:'solar',place:'서울',unknown:false};
 const raw=q.birthDraftOf(draft,1_000);
 assert.deepEqual(q.restoreBirthDraft(raw,2_000),draft);
 assert.equal(q.restoreBirthDraft(raw,1_000+31*60_000),null);
 assert.equal(q.restoreBirthDraft('{깨짐',2_000),null);
 assert.equal(q.restoreBirthDraft(null,2_000),null);
});

test('결제 취소·거절·결과 모름을 다르게 말하고, 결제됐을 수 있을 때만 다시 결제를 막는다',()=>{
 const {paymentStageForbidsRepay}=loadTsModule('app/_lib/payment-failure-stage.ts');
 const seen=[['PAYMENT_CANCELLED','cancelled',false],['PG_DECLINED','declined',false],['PAYMENT_RESULT_UNKNOWN','unknown',true]].map(([code,stage,locked])=>{
  const stop=q.paymentStop({code,message:''});
  assert.equal(stop.stage,stage,code);
  assert.equal(paymentStageForbidsRepay(stop.stage),locked,code);
  return stop.notice;
 });
 assert.equal(new Set(seen).size,3);
 assert.deepEqual(q.paymentStop({code:'PRODUCT_SALE_DISABLED',message:'지금은 열려 있지 않아요.'}),{stage:null,notice:'지금은 열려 있지 않아요.'});
});

test('결제됐을 수 있는 상담은 새로 고쳐도 확인 중으로 남고, 취소·거절이나 30분 뒤에는 남지 않는다',()=>{
 const at=1_000_000;
 for(const stage of ['paidPending','unknown']){
  const raw=q.checkingOf(stage,at);
  assert.equal(q.restoreChecking(raw,at+60_000),stage);
  assert.equal(q.restoreChecking(raw,at+31*60_000),null);
 }
 for(const stage of ['cancelled','declined','passCheck',null]) assert.equal(q.checkingOf(stage,at),null);
 for(const raw of [null,'','{','[]','{"stage":"paidPending"}',JSON.stringify({stage:'cancelled',at})]) assert.equal(q.restoreChecking(raw,at),null);
 assert.notEqual(q.checkingKey('a'),q.checkingKey('b'));
});

test('읽는 순서는 답이 맨 앞이고, 쓰는 중에는 끝난 장만 나온다',()=>{
 const manifest=['foundation','question','answer','foundation','question'].map((layoutRole,index)=>({id:'c'+index,layoutRole}));
 const ids=count=>q.orderForReading(manifest,manifest.slice(0,count)).map(item=>item.spec.id);
 assert.deepEqual(ids(5),['c2','c0','c1','c3','c4']);
 assert.deepEqual(ids(2),['c0','c1']);
 assert.deepEqual(ids(0),[]);
});

test('지연·멈춤·확인·환불을 서로 다른 문장으로 말하고, 환불은 서버가 시작했을 때만 말한다',()=>{
 const row=extra=>({state:'GENERATING',errorCode:null,recovery:{},manifest:[1,2,3],chapters:[1],...extra});
 const cases=[
  [row({}),'writing'],
  [row({errorCode:'PROVIDER_TIMEOUT'}),'late'],
  [row({errorCode:'AUTOMATIC_RECOVERY_STOPPED',recovery:{canRetryNow:true}}),'paused'],
  [row({errorCode:'GENERATION_REVIEW_REQUIRED',recovery:{reviewRequired:true}}),'held'],
  [row({errorCode:'PAYMENT_NOT_ACTIVE'}),'stopped'],
  [row({recovery:{refundPending:true,canRetryNow:true}}),'refunding'],
  [row({state:'REFUNDED',chapters:[]}),'refunded'],
  [row({state:'COMPLETED',chapters:[1,2,3]}),'done'],
 ];
 for(const [value,kind] of cases) assert.equal(q.resultStatus(value).kind,kind);
 const messages=cases.map(([value])=>q.resultStatus(value).message).filter(Boolean);
 assert.equal(new Set(messages).size,messages.length);
});

test('펼친 자료는 시기마다 연도를 붙이고, 카드는 실제로 있는 공용 덱 그림을 쓴다',()=>{
 const {datedTimingLabel,chartCopy,chartLimitation}=loadTsModule('app/yeongnyangi/_lib/reading-chart-copy.ts');
 const label=(name,...items)=>datedTimingLabel({label:'계산된 시기 · '+name,items:items.map(([key,value])=>({label:key,value}))});
 assert.equal(label('丙午',['연도','2026']),'2026년 병오');
 assert.equal(label('庚子',['절입일','2026-12-07']),'2026년 12월 경자');
 assert.equal(label('신축 대운 · 2025년 4월 무렵부터',['시작','2025']),'신축 대운 · 2025년 4월 무렵부터');
 assert.equal(label('Venus',['시작','2024-03-02']),'Venus · 2024년 3월부터');
 assert.notEqual(chartCopy('ko','honorific').heading,chartCopy('ko').heading);
 assert.equal(chartCopy('en','honorific').heading,chartCopy('en').heading);
 assert.equal(chartLimitation('확인하는 자료가 아니다.','ko'),'확인하는 자료가 아니다.');
 assert.equal(chartLimitation('확인하는 자료가 아니다.','ko','honorific'),'확인하는 자료는 아니에요.');
 const codes=[...Array(22).keys()].map(n=>'M'+String(n).padStart(2,'0')).concat(['W','C','S','P'].flatMap(suit=>[...Array(14).keys()].map(n=>suit+String(n+1).padStart(2,'0'))));
 const files=new Set(readdirSync('public/tarot-cards')),images=codes.map(publicTarotCardImage);
 assert.equal(new Set(images).size,78);
 for(const image of images) assert.ok(files.has(image.split('/').pop()),image);
 for(const code of ['M22','W00','W15','X01','',undefined]) assert.equal(publicTarotCardImage(code),'');
});
