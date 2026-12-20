// Small public renderer. The editor itself is imported only on authenticated entry.
(() => {
  if (window.cdScreen) return;
  const script = document.currentScript;
  const node = document.getElementById('cd-screen-data');
  const locale = (script?.dataset.locale || document.documentElement.lang || 'ko').toLowerCase();
  const page = location.pathname;
  const qa=page==='/admin/screen-qa/';
  if (qa!==(script?.dataset.screenQa==='1')) return;
  const scoped=p=>qa ? {locale,page,scope:'qa'} : {locale,page:p};
  const endpoint=p=>'/api/cms/live?'+new URLSearchParams(scoped(p));
  const cacheKey = 'cd-screen:v1:' + locale + page;
  const storage = {
    read(key) {try {return sessionStorage.getItem(key);} catch {return null;}},
    save(key, value) {try {if (value===null) sessionStorage.removeItem(key); else sessionStorage.setItem(key,value);} catch { /* optional */ }}
  };
  const query = new URLSearchParams(location.search);
  // Keep editor commands out of the legacy app-return router during hydration.
  // Preserve campaign parameters and the original URL for the editor itself.
  const entry=location.href;
  if (page==='/' && script?.dataset.operator==='1' && (query.has('edit')||query.has('cd-preview'))) {
    const visible=new URL(entry);
    for(const name of ['edit','cd-key','cd-preview']) visible.searchParams.delete(name);
    history.replaceState(history.state,'',visible);
  }
  let data;
  try {data=JSON.parse(node?.textContent||'null');} catch { /* retry below */ }
  if ((data?.scope==='qa')!==qa) data=null;
  let values=data?.entries || {};
  if (!data) try { values=JSON.parse(localStorage.getItem(cacheKey)||'{}'); } catch { /* use defaults */ }
  const original = new WeakMap();
  const selector='[data-cd-copy],[data-cd-image],[data-cd-card]';
  const keyFor = el=>el.dataset.cdCopy||el.dataset.cdImage||el.dataset.cdCard;
  const originalOrder = new WeakMap();
  const originals = new Map();
  let editor=null, timer, editing=false, navigating=false;
  function apply(el) {
    const key=keyFor(el);
    const value=values[key];
    const image=el.hasAttribute('data-cd-image');
    const card=el.hasAttribute('data-cd-card');
    if (!original.has(el)) {
      if (card && !originalOrder.has(el.parentElement)) originalOrder.set(el.parentElement,Array.from(el.parentElement.children));
      const img=image ? (el.matches('img')?el:el.querySelector('img')) : null;
      const base={text:locale==='ko'?(data?.defaults?.[key]??el.textContent):el.textContent,style:el.getAttribute('style'),hidden:el.hidden,img,
        src:img?.getAttribute('src'),srcset:img?.getAttribute('srcset'),alt:img?.getAttribute('alt'),
        sources:Array.from(img?.closest('picture')?.querySelectorAll('source') || [],s=>[s,s.getAttribute('srcset')])};
      original.set(el,base);
      if (!card) originals.set(key,image ? base.src : base.text);
    }
    const saved=original.get(el);
    if (!value && !saved.changed) return;
    const attr=(target,name,v)=>{if (v==null) target.removeAttribute(name); else if (target.getAttribute(name)!==v) target.setAttribute(name,v);};
    if (card) {
      el.hidden=value?.hidden??saved.hidden;
      if (value?.hidden) el.style.setProperty('display','none','important');
      else if (saved.changed) attr(el,'style',saved.style);
      el.toggleAttribute('data-cd-featured',!!value?.featured);
    } else if (image) {
      const img=saved.img;
      if (img) {
        attr(img,'srcset',value?null:saved.srcset);
        saved.sources.forEach(([s,set])=>attr(s,'srcset',value?null:set));
        attr(img,'src',value?.src??saved.src);attr(img,'alt',value?.alt??saved.alt);
        img.style.objectPosition=value?.position || '';
      } else if(value) el.style.backgroundImage='url("'+value.src+'")';
      else attr(el,'style',saved.style);
    } else if (!el.isContentEditable) {
      const text=value?.text??saved.text;
      if (value?.link && !el.closest('a,button,[role="button"]') && /^\/(?!\/)[a-z0-9가-힣/_#-]*$/i.test(value.link)) {
        if (el.firstElementChild?.getAttribute('href')!==value.link || el.textContent!==text) {
          const a=document.createElement('a');a.href=value.link;a.textContent=text;el.replaceChildren(a);
        }
      } else if (el.textContent!==text || el.querySelector('a[data-cd-link]') || (saved.link && el.firstElementChild)) el.textContent=text;
      saved.link=value?.link;
      if (value) {
        el.style.fontWeight=value.bold?'700':'';
        el.style.color=value.accent?'var(--cd-accent,#916124)':'';
        el.style.fontSize=value.size==='large'?'1.12em':value.size==='small'?'.92em':'';
        el.style.textAlign=value.align||'';
        if (text.includes('\n')) el.style.whiteSpace='pre-line';
      } else attr(el,'style',saved.style);
    }
    saved.changed=!!value;
  }
  function render(root=document) {
    const groups=new Set();
    const elements=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
    for(const el of elements) {
      apply(el);
      if (el.dataset.cdCard && el.parentElement) groups.add(el.parentElement);
    }
    for (const group of groups) {
      const cards=[...group.children].filter(e=>e.dataset.cdCard);
      const base=originalOrder.get(group) || cards;
      const rank=c=>{const v=values[keyFor(c)];return (v?.featured?-1000000:0)+(v?.order??base.indexOf(c));};
      const sorted=[...cards].sort((a,b)=>rank(a)-rank(b));
      if (sorted.some((c,i)=>cards[i]!==c)) {
        const markers=cards.map(c=>{const marker=document.createComment('card'); c.before(marker); return marker;});
        markers.forEach((marker,i)=>marker.replaceWith(sorted[i]));
      }
    }
  }
  function remember() {
    try {localStorage.setItem(cacheKey,JSON.stringify(values));} catch { /* optional last published fallback */ }
  }
  async function refresh(initial=false) {
    if (editing || (!initial && (document.hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) ||
        document.querySelector('[aria-busy=true], [contenteditable=true]:focus')))) return;
    try {
      const r=await fetch(endpoint(location.pathname),{credentials:'omit',cache:'no-store'});
      if (!r.ok || editing) return;
      const next=await r.json();
      if (!editing && (next.scope==='qa')===qa && next.entries && next.release>=(data?.release||0)) {data=next;values=next.entries;remember();render();}
    } catch { /* keep last good state */ }
  }
  const preview=window.parent!==window && query.has('cd-preview');
  const sessionKey=qa?'cd-screen-qa-editing':'cd-screen-editing';
  // Guard before application handlers and keep it in navigation mode.
  const blockedPath=/\/(?:checkout|payment[s]?|purchase|consume|redeem|generate|reward|unlock|subscribe)(?:[/?#]|$)/i;
  const shouldGuard=()=>editing || preview || navigating;
  const allowed=(raw,method)=>{
    const u=new URL(raw,location.href);
    if (/^(GET|HEAD)$/i.test(method) && !blockedPath.test(u.pathname)) return true;
    if (qa && (u.searchParams.get('scope')!=='qa' || u.searchParams.get('page')!==page ||
        !/^\/api\/admin\/cms\/live\/(draft|publish|restore)$/.test(u.pathname))) return false;
    return u.origin===location.origin && u.pathname.startsWith('/api/admin/cms/live/');
  };
  function guard() {
    if (guard.installed) return;
    guard.installed=true;
    const originalFetch=window.fetch,open=XMLHttpRequest.prototype.open;
    window.fetch=function(input,init) {
      if (shouldGuard() && !allowed(input?.url||input,init?.method||input?.method||'GET'))
        return Promise.resolve(Response.json({ok:false,code:'EDIT_MODE'},{status:403}));
      return originalFetch.apply(this,arguments);
    };
    XMLHttpRequest.prototype.open=function(method,url) {
      if (shouldGuard() && !allowed(url,method)) throw new DOMException('편집 중 실행할 수 없습니다.','InvalidStateError');
      return open.apply(this,arguments);
    };
    for(const name of ['submit','click']) window.addEventListener(name,e=>{
      if (!shouldGuard() || e.target.closest?.('#cd-editor-host')) return;
      const a=e.target.closest?.('a,button,[role=button],[data-action]');
      if (name==='submit' || preview || (a && storage.read(sessionKey)==='browse' && (blockedPath.test(a.getAttribute('href')||'') ||
          /구매하기|결제하기|차감|보상 받기|상담 생성|이용권 사용|월정석으로|재생성/.test(a.textContent) ||
          /purchase|checkout|payment|consume|reward|generate|unlock/i.test(a.dataset.action||'')))) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (name==='click' && !preview) editor?.blocked?.();
      }
    },true);
  }
  if (preview || storage.read(sessionKey)) {navigating=true;guard();}
  const api=window.cdScreen={selector,keyFor,originals,locale,endpoint,storage,sessionKey,qa,entry,
    update(next) {values=next;render();},
    setDefault(key,text) {for(const el of document.querySelectorAll('[data-cd-copy]')) if(keyFor(el)===key && original.has(el)) original.get(el).text=text;},
    finish(){storage.save(sessionKey,null);const u=new URL(location.href);u.searchParams.delete('edit');u.searchParams.delete('cd-key');location.replace(u);}};
  function revealHomeCopy() {
    // The original home fields remain editable inside the optional character guide.
    const guide=document.querySelector('[data-cd-copy="home.hero.title"]')?.closest('details');
    if (guide) guide.open=true;
  }
  async function start() {
    if (qa || preview) revealHomeCopy();
    if (data) remember(); else if (!preview && !navigating) void refresh(true);
    render();
    const observer=new MutationObserver(records=>{
      if (!Object.keys(values).length && !editing) return;
      if (!records.some(r=>r.target.closest?.(selector) || [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(selector)||n.querySelector(selector))))) return;
      if(!timer) timer=requestAnimationFrame(()=>{timer=null;render();});
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    if(preview) {
      window.addEventListener('message',e=>{
        if (e.origin===location.origin && e.source===parent && e.data?.type==='cd-preview') api.update(e.data.values);
      });
      parent.postMessage({type:'cd-preview-ready'},location.origin);return;
    }
    window.addEventListener('pageshow',e=>{if(e.persisted)void refresh();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
    if (script?.dataset.operator!=='1' && !storage.read('flower_admin_token') && !query.has('edit') && !navigating) return;
    try {
      const r=await fetch('/api/admin/session',{cache:'no-store',credentials:'same-origin'});
      if (!r.ok || !(await r.json()).permissions?.includes('content.edit')) {storage.save(sessionKey,null);return;}
      const btn=document.createElement('button');btn.type='button';btn.textContent='화면 편집';btn.id='cd-edit-screen';
      btn.style.cssText='position:fixed;right:16px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:2147483639;background:#283958;color:white;font:600 15px system-ui;border:1px solid #b38a48;border-radius:24px;padding:12px 20px;min-height:46px;cursor:pointer';
      btn.onclick=async()=>{
        btn.disabled=true;guard();editing=true;
        revealHomeCopy();
        try {
          const mod=await import('/cd-screen-editor.mjs?v=2');
          editor=await mod.openEditor(api);btn.remove();
        } catch {editing=false;btn.textContent='편집기 다시 열기';btn.disabled=false;}
      };
      document.body.append(btn);
      if (query.has('edit') || navigating) await btn.onclick();
    } catch { /* admin unavailable, no tools */ } finally {navigating=false;}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else void start();
})();
