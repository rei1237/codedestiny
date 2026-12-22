import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRequest } from '../../worker/neo-consultation/review.js';
import { handleNeoConsultations } from '../../worker/routes/neo-consultations.js';

const order={version:2,questions:[{}],deliveryMode:'manual_email',state:'received',payment:{status:'paid'}};
const prepare=async(_,asOf)=>({asOf,sections:['기본','성향','조언']});
const body={version:2,task:'상담',issues:[],instructions:['test@example.invalid 문장을 삭제하세요'],chapterStart:2,count:1};
const init=async()=> (await reviewRequest(order,'prepare-review',body,{prepare})).packet.asOf;

test('주문 변경·정정·발송 시도, 미인증과 일반 회원은 검수 모델 호출 불가',async()=>{
  for(const patch of [{version:3},{payment:{status:'refunded'}},{questions:[{correction:'수정'}]},{deliveryAttempt:{state:'unknown'}}]){
    await assert.rejects(reviewRequest({...order,...patch},'prepare-review',body,{}),{code:'STALE_ORDER'});
  }
  for(const name of ['prepare-review','write-review','audit-review']){
    let calls=0;
    const response=await handleNeoConsultations(new Request('https://example.invalid/api/admin/neo-consultations/order/'+name,{method:'POST'}),
      {service:{},userId:'member',review:()=>{calls++;}});
    assert.equal(response.status,401);
    assert.equal(calls,0);
  }
});

test('묶음 범위와 구조를 서버에서 결정하고 수정 지시와 이전 원고의 연락처를 가린다',async()=>{
  const response=await reviewRequest(order,'write-review',{...body,asOf:await init(),previous:{email:'010-0000-0000'}},{
    prepare,complete:async(prompt,options)=>{
      assert.doesNotMatch(prompt,/010-0000|@example/);
      assert.deepEqual(JSON.parse(prompt).sections,['성향']);
      assert.equal(options.responseSchema.properties.draft.properties.pages.maxItems,1);
      assert.equal(options.fallbackToWorkersAI,false);
      return {ok:true,text:JSON.stringify({changes:[],issues:[],draft:{pages:[{}]}})};
    }
  });
  assert.equal(response.output.draft.pages.length,1);
});

test('잘린 원고와 분량 초과는 분할하고 모의 응답과 일반 실패는 승인 대상에서 제외한다',async()=>{
  const data={...body,asOf:await init()};
  for(const [response,code] of [
    [{ok:true,truncated:true},'REVIEW_SPLIT'],[{error:'LLM_GENERATION_TIMEOUT'},'REVIEW_SPLIT'],
    [{error:'LLM_INPUT_TOKEN_LIMIT_EXCEEDED'},'REVIEW_SPLIT'],[{error:'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE'},'REVIEW_BUSY'],
    [{ok:true,isMock:true},'REVIEW_FAILED'],[{ok:true,text:'{}'},'REVIEW_FAILED']]){
    await assert.rejects(reviewRequest(order,'write-review',data,{prepare,complete:async()=>response}),{code});
  }
});
