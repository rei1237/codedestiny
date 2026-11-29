const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, names, globals) {
  const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  const ctx=vm.createContext({Request,Response,JSON,Date,...globals});
  for(const name of names) {const node=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);assert.ok(node,name);vm.runInContext(node.getText(ast).replace(/^export /,''),ctx);} return ctx;
}
const missing = () => ({select:missing,sort:missing,lean:async()=>null});
const models = { findOne:missing };
const common = { SERVICE_KEY:'service', readBillingAccessSignal:()=> 'membership_pass', collectBillingTokens:()=>['request'], billingTokenClauses:()=>[], pointHistoryTokenClauses:()=>[], findMoonstoneSpendEvidence:async()=>null,clean:value=>String(value||''),isAdmin:()=>false,FEATURE_KEY:'feature',NewYearAiConsultation:models,
  resolveBillingGateAccess:async()=>null,findPaidPayment:async()=>null,withMongoRetry:async(_env,fn)=>fn(),
  getConsultationOrderName:()=> 'title',getConsultationFeatureKey:()=> 'feature',getAcceptedFeatureKeys:()=>['feature'],
  nativeTossContext:()=>null,connectDb:async()=>{},billingContextFromBody:()=>({}),hasConsumedPassFeature:async()=>false,
  PaidExecutionRecord:models,Payment:models,PointHistory:models,MonthlyCreditLedger:models,hasPaidPayment:async()=>null,hasMonthlyConsume:async()=>null,loadUser:async()=>({}),
  resolveFeatureAccessPolicy(){throw new Error('new entitlement must not be queried');},canAccessPaidFeature(){throw new Error('new pass must not be considered');},
};
for(const service of ['new-year-ai','life-book-ai','saju-compat-premium','love-secret-ai','astrology-ai','neo-operation-room','ziwei-ai']) {
  const functionName=service==='ziwei-ai'?'resolveBillingGateAccess':['astrology-ai','neo-operation-room'].includes(service)?'resolveStartAccess':'resolveServerAccess';
  for(const hasReceipt of [false,true]) test(service+' admission only accepts existing receipt: '+hasReceipt, async()=>{
    let reads=0;
    const access={ok:hasReceipt,accessType:hasReceipt?'pass':undefined};
    const ctx=load('worker/routes/'+service+'.js',[functionName],{...common,deps:{Model:models,resolveFeatureAccessPolicy:common.resolveFeatureAccessPolicy},
      existingGgulPassAccess:async input=>{assert.equal(input.userId,'owner');assert.equal(input.featureKey,'feature');assert.equal(input.requestId,'request');reads++;return access;}});
    const result=await ctx[functionName]({auth:{userId:'owner',requireExisting:true},user:{},env:{},request:new Request('https://mock.invalid'),body:{},normalized:{inputHash:'hash'},pricing:{env:{}},idempotencyKey:'request',inputHash:'hash'});
    assert.equal(result,access);assert.equal(reads,1);
  });
  test(service+' trusted starter sets existing-only server authority',async()=>{
    let called=false;
    const ctx=load('worker/routes/'+service+'.js',['startPreparedConsultationOnServer'],{preparedGgulRequest:()=>new Request('https://mock.invalid'),
      handleStart:async(...args)=>{const auth=args.find(row=>row?.requireExisting);assert.equal(auth?.userId,'owner');called=true;return new Response(null,{status:202});}});
    await ctx.startPreparedConsultationOnServer({}, {service,userId:'owner'});assert.equal(called,true);
  });
}
test('receipt adapter never purchases and preserves uncertain database failures',async()=>{
  const ctx=load('worker/lib/ggul-native-delivery.js',['existingGgulPassAccess'],{});
  const input={userId:'owner',featureKey:'feature',requestId:'request'};
  for(const exists of [false,true]) {let reads=0; const result=await ctx.existingGgulPassAccess(input,{receipt:async(user,key,id)=>{reads++;assert.equal(user._id,'owner');assert.equal(key,'feature');assert.equal(id,'request');return exists;}});assert.equal(reads,1);assert.equal(result.ok,exists);if(exists){assert.equal(result.prepaid,true);assert.equal(result.usageAlreadyApplied,true);}}
  const error=new Error('database unavailable');await assert.rejects(ctx.existingGgulPassAccess(input,{receipt:async()=>{throw error;}}),value=>value===error);
});

for(const receipt of [false,true]) test('vedic existing-only admission preserves receipt and forbids entitlement fallback: '+receipt,async()=>{
  const ctx=load('worker/routes/vedic-ai.js',['resolveBillingEvidence'],{...common,objectId:value=>value,flattenEvidence:()=>({}),collectEvidenceIds:()=>['request'],readEvidenceAccessType:()=>'',loadBillingUser:async()=>({}),findDirectPayment:async()=>null,findPointEvidence:async()=>null,findMonthlyEvidence:async()=>null,hasConsumedPassFeature:async()=>receipt});
  const access=await ctx.resolveBillingEvidence({env:{},userId:'owner',body:{},idempotencyKey:'request',pricing:{},requireExisting:true});
  assert.equal(Boolean(access),receipt);if(receipt){assert.equal(access.source,'pass-receipt');assert.equal(access.prepaid,true);}
});
test('vedic starter and resolver preserve existing-only authority',async()=>{
  let called=false;const ctx=load('worker/routes/vedic-ai.js',['startPreparedConsultationOnServer','resolveStartAccess'],{...common,preparedGgulRequest:()=>new Request('https://mock.invalid'),handleStart:async(...args)=>{assert.ok(args.some(row=>row?.userId==='owner'&&row?.requireExisting));},resolveBillingEvidence:async args=>{assert.equal(args.requireExisting,true);called=true;return null;}});
  await ctx.startPreparedConsultationOnServer({}, {service:'vedic-ai',userId:'owner'});
  await ctx.resolveStartAccess({request:new Request('https://mock.invalid'),env:{},auth:{userId:'owner',requireExisting:true},body:{},normalized:{},idempotencyKey:'request',pricing:{}});assert.equal(called,true);
});
