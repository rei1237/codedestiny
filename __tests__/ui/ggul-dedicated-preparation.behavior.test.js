const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, names, globals) {
  const ast = ts.createSourceFile(file, fs.readFileSync(file,'utf8'), ts.ScriptTarget.Latest,true);
  const ctx = vm.createContext({ Request, Response, JSON, Date, ...globals });
  for (const name of names) {
    const node = ast.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === name);
    assert.ok(node,name); vm.runInContext(node.getText(ast).replace(/^export /,''),ctx);
  }
  return ctx;
}
const body = {requestId:'original-paid-request',question:'original question'};
const request = () => new Request('https://mock.invalid/prepare',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const common = { clean:value=>String(value||''), readJson:req=>req.json(), getOptionalUserFromRequest:async()=>({userId:'owner'}),
  requireUserFromRequest:async()=>({userId:'owner'}), normalizeInput:()=>({ok:true,inputHash:'hash',mode:'solo',input:{}}),
  buildCharts(){}, calculateZiweiConsumerChart(){}, resolveAiLocaleFromRequest:()=> 'ko', FEATURE_KEY:'ziwei-deep-pdf',
  resolveMode:()=>({featureKey:'master-love-codex'}), validateFusionFortuneInput:value=>value,preparedFusionHash:()=> 'hash',
  buildFusionFortuneContext:async()=>({ok:true}), FUSION_FORTUNE_PAID_FEATURE_KEY:'fusion-fortune-consultation',
  PAID_FEATURE_ACCESS_USER_PROJECTION:{}, json:(data,options)=>Response.json(data,options), respond:data=>Response.json(data),
};
for(const [file,name,feature] of [['master-love-codex','handleEnsureAccess','master-love-codex'],['ziwei-deep-report','handlePrepare','ziwei-deep-pdf'],['fusion-fortune','handleFusionPrepare','fusion-fortune-consultation']]) {
  test(file+' preparation persistence fails before access, debit or provider',async()=>{
    let attempts=0;
    const storage=Object.assign(new Error('storage unavailable'),{code:'DELIVERY_INPUT_STORAGE_UNAVAILABLE'});
    const ctx=load('worker/routes/'+file+'.js',[name],{...common,registerPreparedGgulDelivery:async(_env,value)=>{
      attempts++;assert.equal(value.userId,'owner');assert.equal(value.featureKey,feature);assert.equal(value.requestId,body.requestId);assert.equal(value.body.question,body.question);throw storage;
    },getPricing(){throw new Error('must not proceed to access');},consumePassForFeature(){throw new Error('must not debit');}});
    await assert.rejects(ctx[name](request(),{GGUL_DELIVERY_QUEUE:{}}),error=>error===storage);assert.equal(attempts,1);
  });
}
test('trusted codex startup cannot consume a new pass when original evidence vanished',async()=>{
  const ctx=load('worker/routes/master-love-codex.js',['resolveStartAccess'],{...common,asObject:value=>value,isAdmin:()=>false,connectDb:async()=>{},
    findBillingEvidence:async()=>({ok:false}),withMongoRetry:async(_env,work)=>work(),loadBillingUser:async()=>({}),hasConsumedPassFeature:async()=>false,
    getPricing(){throw new Error('new quota must never be consumed');}});
  const access=await ctx.resolveStartAccess(request(),{}, {userId:'owner'}, {},{mode:'solo',inputHash:'hash'},body.requestId,true);
  assert.equal(access.ok,false);
});
for (const service of ['master-love-codex','ziwei-deep-report','fusion-fortune']) {
  test(service+' trusted starter preserves owner and existing-payment-only authority',async()=>{
    let called=false;
    const ctx=load('worker/routes/'+service+'.js',['startPreparedConsultationOnServer'],{...common,
      preparedGgulRequest:()=>request(),loadFusionPriorConsultation:async()=>null,
      startCodexSession:async(_request,_env,auth,_body,native,existing)=>{assert.equal(auth.userId,'owner');assert.equal(native,null);assert.equal(existing,true);called=true;return new Response(null,{status:202});},
      runZiweiDeepReportDeliveryBatch:async(_request,_env,_body,auth,options)=>{assert.equal(auth.userId,'owner');assert.equal(options.requireExisting,true);called=true;return new Response(null,{status:202});},
      runFusionFortuneDeliveryStage:async(_env,options)=>{assert.equal(options.userId,'owner');assert.equal(options.requestId,body.requestId);assert.equal(options.requireExisting,true);called=true;return{ok:true,status:202};},
    });
    await ctx.startPreparedConsultationOnServer({}, {service,userId:'owner',requestId:body.requestId,body});assert.equal(called,true);
    await assert.rejects(ctx.startPreparedConsultationOnServer({}, {service,requestId:body.requestId,body}),/PREPARED_OWNER_REQUIRED/);
  });
}

for (const state of ['completed', 'partial']) {
  test('fusion trusted startup reuses ' + state + ' original without provider or debit', async () => {
    const prior = { id:'saved-report', userId:'owner', status:state, generationSnapshot:{input:body} };
    let queued = 0, replayed = 0;
    const ctx = load('worker/routes/fusion-fortune.js',['startPreparedConsultationOnServer'], { ...common,
      preparedGgulRequest:()=>request(), loadFusionPriorConsultation:async()=>prior,
      respondFusionConsultation:async row=>{ assert.equal(row,prior); replayed++; return new Response(null,{status:200}); },
      deferStoredGgulDelivery:async(_env,service,owner,id)=>{ assert.equal(service,'fusion-fortune'); assert.equal(owner,'owner'); assert.equal(id,prior.id); queued++; return true; },
      runFusionFortuneDeliveryStage(){ throw new Error('existing original must not regenerate during admission'); },
    });
    const response = await ctx.startPreparedConsultationOnServer({}, {service:'fusion-fortune',userId:'owner',requestId:body.requestId,body});
    assert.equal(response.status,state==='completed'?200:202); assert.equal(queued,state==='partial'?1:0); assert.equal(replayed,state==='completed'?1:0);
  });
}
