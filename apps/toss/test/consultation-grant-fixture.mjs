import assert from 'node:assert/strict';

export const auth={_id:'toss-identity',ownerId:'internal-owner',revision:0,environment:'SANDBOX'};
export function grantFixture(product, requestId='original') {
  const request = {
    _id: requestId, userId: auth.ownerId, productId: product.productId,
    amountKRW: product.approvedPriceKRW, state: 'CREATED', chapters: [],
  };
  if (product.serviceId === 'yeoni') {
    Object.assign(request, { persona: 'yeoni', snapshot: { persona: 'yeoni' }, featureKey: 'fortune-chat-consultation' });
  }
  let data = { purchases: {}, requests: { [requestId]: request } };
  let serial=Promise.resolve();
  const store={transaction(task){
    const run=serial.then(async()=>{
      const draft=structuredClone(data);
      const value=await task({
        assertIdentity:async identity=>assert.equal(identity._id,auth._id),
        purchase:async id=>draft.purchases[id],
        insertPurchase:async p=>{assert.equal(draft.purchases[p._id],undefined);draft.purchases[p._id]=p;},
        request:async(id,owner)=>draft.requests[id]?.userId===owner?draft.requests[id]:null,
        attachRequest:async(id,owner,orderId)=>Object.assign(draft.requests[id],{state:'PAID',accessMethod:'TOSS_IAP',paymentClaimOrderId:orderId}),
        assignPurchase:async(id,requestId)=>{draft.purchases[id].requestId=requestId;},
      });
      data=draft;return value;
    });
    serial=run.catch(()=>{});return run;
  }};
  return {store,get:()=>data};
}
