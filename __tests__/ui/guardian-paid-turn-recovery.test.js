const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=ts.transpileModule(fs.readFileSync('app/fortune-chat/paid-turn-recovery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture(replies){const values=new Map(),calls=[];let active=true;const context={exports:{},DOMException,sessionStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}};vm.runInNewContext(source,context);const body={requestId:'paid-original',birthDate:'1990-01-01',concern:'원래 질문'};return {api:context.exports,values,calls,body,stop:()=>{active=false;},run:(extra={})=>context.exports.requestGuardianTurn({url:'https://mock.test/generate',sessionId:'owned-session',paid:true,body,headers:{},signal:new AbortController().signal,active:()=>active,wait:async()=>{},fetcher:async(_url,opts)=>{calls.push(JSON.parse(opts.body));const item=replies.shift();if(typeof item==='function')return item();if(item instanceof Error)throw item;return {status:item.status,json:async()=>item.payload};},...extra})};}
const pending={status:202,payload:{ok:false,retryable:true,paymentRetainedForRetry:true}},completed={status:200,payload:{ok:true,saved:true,generationSource:'paid',requestId:'paid-original',result:{coreReading:'저장한 본문'}}};
test('lost response and pending save reuse the exact original request',async()=>{const f=fixture([new Error('lost'),pending,completed]);assert.equal((await f.run()).ok,true);assert.equal(f.calls.length,3);for(const call of f.calls)assert.deepEqual(call,f.body);assert.equal(f.api.readPendingTurn('owned-session'),null);assert.equal(f.api.readPendingTurn('owned-session',true).completed,true);});
test('refresh retains original birth, question and request key',async()=>{const f=fixture([pending,pending,pending,pending,completed]);await f.run();assert.ok(f.api.readPendingTurn('owned-session'));await f.run({body:{...f.body,birthDate:'2000-02-02',concern:'새 질문'}});assert.deepEqual(f.calls.at(-1),f.body);assert.equal(f.api.readPendingTurn('other-session',true),null);});
test('revocation removes local retry hint',async()=>{const f=fixture([{status:403,payload:{ok:false}}]);assert.equal((await f.run()).status,403);assert.equal(f.api.readPendingTurn('owned-session',true),null);});
test('account switch discards late result and does not mark it complete',async()=>{const f=fixture([()=>{f.stop();return {status:200,json:async()=>completed.payload};}]);const response=await f.run();assert.equal(response.stale,true);assert.equal(f.api.readPendingTurn('owned-session',true).completed,false);});
test('provider exhaustion remains incomplete without another purchase',async()=>{const f=fixture([{status:202,payload:{ok:false,retryable:false,paymentRetainedForRetry:true}}]);assert.equal((await f.run()).ok,false);assert.equal(f.calls.length,1);assert.ok(f.api.readPendingTurn('owned-session'));});
test('redirect ticket carries the pre-question turns so the resumed body equals the in-page paid body',async()=>{const {JSDOM}=require('jsdom'),file='app/fortune-chat/FortuneChatClient.tsx',ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),hook=ts.createSourceFile('hook.ts',fs.readFileSync('app/hooks/usePaidResume.ts','utf8'),ts.ScriptTarget.Latest,true),found={};
 (function visit(node){if(ts.isVariableDeclaration(node)&&['send','requestReading','buildResume'].includes(node.name.getText(ast)))found[node.name.getText(ast)]=node.initializer;ts.forEachChild(node,visit);})(ast);
 const js=text=>ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,recovery={exports:{}};vm.runInNewContext(source,recovery);
 const question='다음 달에 이사해도 될까요?',posts=[],gates=[],messagesRef={current:[{id:'a0',speaker:'assistant',text:'어서 와요.'},{id:'u1',speaker:'user',text:'올해 이직해도 될까요?'},{id:'a1',speaker:'assistant',text:'흐름은 열려 있어요.',detail:'하반기가 더 좋아요.'}]};
 const context=vm.createContext({...recovery.exports,PAID_FEATURE_KEY:'fortune-chat-consultation',registerPaidNarrativeIntent:async()=>({alreadyPaid:false}),messagesRef,AbortController,window:{setTimeout:()=>1,clearTimeout(){}},busy:false,isPaying:false,sessionId:'owned-session',question,topic:'',CONCERN_MAX_LENGTH:300,birth:{birthDate:'1990-05-17',birthTime:'07:30',calendarType:'solar',gender:'female'},activeCategory:'tarot',topicKey:'decision',character:'yeoni',needsPayment:true,apiBase:'',AI_LOCALE_HEADER:'X-Locale',localeRequestEpochRef:{current:0},activeReadingRef:{current:null},toAiLocale:locale=>locale,detectLocale:()=>'ko',makeRequestId:()=>'paid-turn-1',id:()=>'m-new',append(){},persist(){},setMessages(){},setBusy(){},setError(){},setNotice(){},setShareDraftToken(){},setBirthOpen(){},presentAttempt:()=>true,friendlyError:(_e,message)=>message,
  readPendingTurn:()=>null,requestGuardianTurn:async options=>{posts.push(JSON.parse(JSON.stringify(options.body)));return {status:200,ok:true,payload:{}};},buildResume:args=>({kind:'fortune-chat-consultation',action:'',args}),
  // append 는 참조를 바로 바꾸지 않지만, 결제창을 기다리는 동안 다시 그려져 참조에 이 질문이 들어온다.
  openPaymentGate:async(_requestId,resume)=>{gates.push(resume);messagesRef.current=[...messagesRef.current,{id:'m-new',speaker:'user',text:question}];return {ok:true};}});
 for(const node of hook.statements)if(ts.isFunctionDeclaration(node)&&/PaidResumeArg$/.test(node.name.text))vm.runInContext(js(node.getText(hook).replace(/^export /,'')),context);
 context.requestReading=vm.runInContext(js('('+found.requestReading.arguments[0].getText(ast)+')'),context);
 const send=vm.runInContext(js('('+found.send.getText(ast)+')'),context),runner=vm.runInContext(js('('+found.buildResume.arguments[1].getText(ast)+')'),context);
 await send();const inPage=posts[0],ticket=JSON.parse(JSON.stringify(gates[0]));
 // 복귀 문서: bootstrap 이 서버에서 대화를 채우기 전에 재개가 돈다.
 posts.length=0;messagesRef.current=[];
 const dom=new JSDOM('<!doctype html><body></body>',{url:'https://mock.test/fortune-chat/',runScripts:'outside-only'});dom.window.eval(fs.readFileSync('js/core/checkout-entry.js','utf8'));
 const entry=dom.window.__cdCheckoutEntry;entry.registerPaidResumeHandler('fortune-chat-consultation',(descriptor,grant)=>runner(descriptor.args,grant||null));
 assert.equal(await entry.runPaidResume(ticket,{requestId:'paid-turn-1',merchantUid:'paid-id',payload:{}}),true);
 assert.deepEqual(posts[0],inPage);
 assert.deepEqual(inPage.recentTurns,[{speaker:'assistant',text:'어서 와요.'},{speaker:'user',text:'올해 이직해도 될까요?'},{speaker:'assistant',text:'흐름은 열려 있어요. 하반기가 더 좋아요.'}]);
 // Personal saju stays on this product; paid retries keep their original identity.
 posts.length=0;context.activeCategory='saju';
 await send();assert.equal(gates.length,2);assert.equal(posts[0].category,'saju');
 posts.length=0;context.readPendingTurn=()=>({body:{...inPage,category:'saju'},completed:false});
 await send();assert.equal(gates.length,2);
 assert.equal(posts[0].category,'saju');assert.equal(posts[0].requestId,inPage.requestId);
 // 점성 상담의 출생지는 등록한 입력·결제 본문·복귀 본문에 같은 값으로 실린다. 비우면 아무 도시도 보내지 않는다.
 const birthPlace={city:'대한민국 · 부산',country:'대한민국',latitude:35.1796,longitude:129.0756,timezone:'Asia/Seoul'},registered=[];
 context.readPendingTurn=()=>null;context.activeCategory='astrology';context.registerPaidNarrativeIntent=async(_key,body)=>{registered.push(JSON.parse(JSON.stringify(body)));return {alreadyPaid:false};};
 posts.length=0;await send();assert.equal('birthPlace' in posts[0],false);
 context.birth={...context.birth,birthPlace};posts.length=0;gates.length=0;messagesRef.current=[];
 await send();assert.deepEqual(posts[0].birthPlace,birthPlace);assert.deepEqual(registered[1],posts[0]);const placed=posts[0];
 posts.length=0;assert.equal(await runner(entry.sanitizePaidResumeDescriptor?.(gates[0])?.args??JSON.parse(JSON.stringify(gates[0])).args,{requestId:'paid-turn-1'}),true);assert.deepEqual(posts[0],placed);
 posts.length=0;context.activeCategory='saju';await send();assert.equal('birthPlace' in posts[0],false);
 dom.window.close();});
