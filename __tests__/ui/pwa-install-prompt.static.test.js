const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync(require('node:path').join(__dirname,'../../js/pwa-lifecycle.js'),'utf8');
function runtime(options={}){
 const dom=new JSDOM('<button data-pwa-install>앱으로 사용하기</button><button id="read">읽기</button>',{url:options.url||'https://example.test/insights/test/',runScripts:'outside-only'});
 const w=dom.window;w.matchMedia=()=>({matches:!!options.standalone});w.fetch=options.fetch||(()=>Promise.reject(new Error('offline fixture')));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 if(options.native)w.__CODE_DESTINY_RUNTIME_TARGET='mobile-app';
 w.eval(source);w.document.dispatchEvent(new w.Event('DOMContentLoaded'));w.__cdPwaLifecycle.policy.delay=0;
 return dom;
}
const tick=()=>new Promise(r=>setTimeout(r,15));
test('install event is consumed only by explicit click and decline sets a 30-day snooze',async()=>{
 const dom=runtime(),w=dom.window;let calls=0;const e=new w.Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{calls++;return Promise.resolve();};e.userChoice=Promise.resolve({outcome:'dismissed'});w.dispatchEvent(e);assert.equal(calls,0);assert.equal(e.defaultPrevented,true);
 w.document.getElementById('read').dispatchEvent(new w.Event('pointerdown',{bubbles:true}));await tick();assert.ok(w.document.querySelector('.cd-moon-install'));
 w.document.querySelector('.cd-moon-install button').click();await tick();assert.equal(calls,1);assert.ok(Number(w.localStorage.getItem('cd.pwa.snooze'))>Date.now()+29*86400000);assert.equal(w.document.querySelector('.cd-moon-install'),null);dom.window.close();
});
test('a hidden modal shell does not block the install banner, a visible one does',()=>{
 const dom=runtime(),w=dom.window;w.HTMLElement.prototype.getClientRects=()=>[{width:100,height:40}];
 const modal=w.document.createElement('div');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.style.visibility='hidden';w.document.body.appendChild(modal);
 assert.equal(w.__cdPwaLifecycle.isSafe(),true);
 modal.style.visibility='visible';assert.equal(w.__cdPwaLifecycle.isSafe(),false);dom.window.close();
});
test('home shows the update notice without share.js but never the install banner',async()=>{
 const version={commit:'a'.repeat(40),appRelease:{id:'moon-library-next',notes:['새 소식']}};
 const dom=runtime({url:'https://example.test/',fetch:()=>Promise.resolve({ok:true,headers:{get:()=>'application/json'},json:()=>Promise.resolve(version)})}),w=dom.window;
 const e=new w.Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>Promise.resolve();e.userChoice=Promise.resolve({outcome:'dismissed'});w.dispatchEvent(e);await tick();
 w.document.getElementById('read').dispatchEvent(new w.Event('pointerdown',{bubbles:true}));await tick();
 assert.match(w.document.querySelector('dialog.cd-moon-letter').textContent,/새로운 이야기가 도착했어요.*새 소식/);
 [...w.document.querySelectorAll('dialog button')].find(b=>b.textContent==='지금은 계속 볼게요').click();
 w.document.getElementById('read').dispatchEvent(new w.Event('pointerdown',{bubbles:true}));await tick();
 assert.equal(w.document.querySelector('dialog'),null);assert.equal(w.document.querySelector('.cd-moon-install'),null);dom.window.close();
});
test('home still refuses updates during payment or input, and the ggulggul shell waits for share.js',()=>{
 const dom=runtime({url:'https://example.test/'}),w=dom.window;assert.equal(w.__cdPwaLifecycle.isSafe(),true);
 w.__CD_PAYMENT_PROCESSING__=true;assert.equal(w.__cdPwaLifecycle.isSafe(),false);w.__CD_PAYMENT_PROCESSING__=false;
 const input=w.document.createElement('input');w.document.body.appendChild(input);input.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(w.__cdPwaLifecycle.isSafe(),false);dom.window.close();
 const shell=runtime({url:'https://example.test/ggulggul/'});assert.equal(shell.window.__cdPwaLifecycle.isSafe(),false);shell.window.close();
});
test('manual fallback describes supported browser menus without claiming installation',()=>{
 const dom=runtime(),w=dom.window;w.__cdPwaLifecycle.install();assert.match(w.document.querySelector('dialog').textContent,/공유 또는 메뉴/);assert.doesNotMatch(w.document.querySelector('dialog').textContent,/Safari에서 이 페이지/);assert.equal(w.localStorage.getItem('installed'),null);dom.window.close();
});
test('standalone and native runtime hide manual installation',()=>{
 for(const option of [{standalone:true},{native:true}]){const dom=runtime(option);assert.equal(dom.window.document.querySelector('[data-pwa-install]').hidden,true);dom.window.close();}
});
test('unsaved input makes update safety false even after blur',()=>{
 const dom=runtime(),w=dom.window;const input=w.document.createElement('input');w.document.body.appendChild(input);input.value='private';input.dispatchEvent(new w.Event('input',{bubbles:true}));input.blur();assert.equal(w.__cdPwaLifecycle.isSafe(),false);assert.equal(w.localStorage.length,0);dom.window.close();
});
