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
  // A real admin workspace is owned by the top-level admin document. Public
  // links, old sessionStorage flags and owner cookies never activate editing.
  function ownedFrame() {
    try {
      const frame = window.frameElement;
      if (parent === window || parent !== top || !/^\/admin(?:\/|$)/.test(parent.location.pathname)) return null;
      if (!frame?.matches("dialog[open] > iframe[data-cd-workspace][data-operator-id]")) return null;
      if ((new URL(frame.src).pathname === '/admin/screen-qa/') !== qa) return null;
      return frame;
    } catch { return null; }
  }
  const workspace = ownedFrame();
  const sessionKey = qa ? 'cd-screen-qa-editing' : 'cd-screen-editing';
  const storage = {
    read(key) {if (key===sessionKey) return workspace?.dataset.mode || null; try {return sessionStorage.getItem(key);} catch {return null;}},
    save(key, value) {if (key===sessionKey) {if(workspace) workspace.dataset.mode=value || '';return;} try {if (value===null) sessionStorage.removeItem(key); else sessionStorage.setItem(key,value);} catch { /* optional */ }}
  };
  const query = new URLSearchParams(location.search);
  // Keep editor commands out of the legacy app-return router during hydration.
  // Preserve campaign parameters and the original URL for the editor itself.
  const entry=location.href;
  const preview = query.has('cd-preview') && Boolean(window.frameElement?.ownerDocument.documentElement.dataset.cdWorkspace);
  if (workspace) document.documentElement.dataset.cdWorkspace = workspace.dataset.cdWorkspace;
  if (page==='/' && (workspace || preview)) {
    const visible=new URL(entry);
    for(const name of ['edit','cd-key','cd-preview']) visible.searchParams.delete(name);
    history.replaceState(history.state,'',visible);
  }
  let data;
  try {data=JSON.parse(node?.textContent||'null');} catch { /* retry below */ }
  if ((data?.scope==='qa')!==qa) data=null;
  let values=data?.entries || {};
  if (!data) try { values=JSON.parse(localStorage.getItem(cacheKey)||'{}'); } catch { /* use defaults */ }
  // Only match exact, registered text nodes and display attributes. Never
  // replace an element, evaluate HTML, or touch the value of an input.
  const rawNodes=new WeakMap(),targets=new WeakMap(),examples=new Map();
  let literalMap=new Map(), literalObserver;
  const fragments=new Map();
  // A paragraph may contain several independently selected sentences. Look up
  // candidates by their first six characters, then compare the entire source.
  function compose(source,keys){
    if(!fragments.size||source.length<12)return source;
    let result='',start=0;
    for(let i=0;i<=source.length-12;i++){
      if(i&&!/\s/.test(source[i-1]))continue;
      const hit=fragments.get(source.slice(i,i+6))?.find(({base})=>
        source.startsWith(base,i)&&(i+base.length===source.length||/\s/.test(source[i+base.length])));
      if(!hit)continue;
      keys.push(hit.key);
      result+=source.slice(start,i)+(values[hit.key]?.text??hit.base);
      start=i+hit.base.length;
      i=start-1;
    }
    return result+source.slice(start);
  }
  const skip='script,style,template,noscript,textarea,select,option,svg,code,pre,[contenteditable],[data-cd-copy],[data-cd-image],#cd-editor-host,[data-user-content],[data-private],[data-price]';
  const norm=v=>v.replace(/\s+/g,' ').trim();
  const attributes=['placeholder','aria-label','alt','title'];
  function processLiteral(node,attr=''){
    const el=attr?node:node.parentElement;
    if(!el || el.closest(skip))return;
    const current=attr?node.getAttribute(attr):node.nodeValue;
    const prev=rawNodes.get(node)?.[attr];
    const source=prev&&prev.output===current?prev.source:current;
    const key=source?literalMap.get(attr+'\n'+norm(source)):null;
    const keys=key?[key]:[];
    const output=key&&values[key]?.text!=null?source.replace(source.trim(),()=>values[key].text):
      !key&&!attr&&source?compose(source,keys):source;
    if(!keys.length&&!prev)return;
    if(!rawNodes.has(node))rawNodes.set(node,{});
    const record=rawNodes.get(node);
    for(const old of prev?.keys||[]){
      targets.get(el)?.delete(old);
      if(examples.get(old)===el)examples.delete(old);
    }
    if(keys.length){
      record[attr]={keys,source,output};
      if(editing){
        if(!targets.has(el))targets.set(el,new Set());
        for(const k of keys){
          targets.get(el).add(k);
          examples.set(k,el);
        }
      }
    }else delete record[attr];
    if(current!==output){
      if(attr)node.setAttribute(attr,output);else node.nodeValue=output;
    }
  }
  function scanLiterals(root){
    if(root.nodeType===3){processLiteral(root);return;}
    if(root.nodeType!==1||root.closest(skip))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{
      acceptNode:n=>n.nodeType===1&&n.matches(skip)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT
    });
    do {
      const n=walker.currentNode;
      if(n.nodeType===3)processLiteral(n);
      else for(const attr of attributes)if(n.hasAttribute(attr))processLiteral(n,attr);
    } while(walker.nextNode());
  }
  function bindLiterals(defs){
    if(qa || locale!=='ko')return;
    if(!literalMap.size&&!Object.keys(defs||{}).length)return;
    literalObserver?.disconnect();
    literalMap=new Map(Object.entries(defs||{}).map(([k,v])=>[(v.attr||'')+'\n'+norm(v.base),k]));
    fragments.clear();
    for(const [key,v] of Object.entries(defs||{})){
      if(!v.fragment||v.base.length<12)continue;
      const prefix=v.base.slice(0,6);
      if(!fragments.has(prefix))fragments.set(prefix,[]);
      fragments.get(prefix).push({key,base:v.base});
    }
    for(const group of fragments.values())group.sort((a,b)=>b.base.length-a.base.length);
    examples.clear();
    scanLiterals(document.body);
    if(!literalMap.size)return;
    literalObserver??=new MutationObserver(records=>{
      for(const r of records){
        if(r.type==='attributes')processLiteral(r.target,r.attributeName);
        else if(r.type==='characterData')processLiteral(r.target);
        else for(const n of r.addedNodes)scanLiterals(n);
      }
    });
    literalObserver.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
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
      if (!editing && (next.scope==='qa')===qa && next.entries && next.release>=(data?.release||0)) {data=next;values=next.entries;remember();render();bindLiterals(next.literals);window.dispatchEvent(new Event('cd-copy-change'));}
    } catch { /* keep last good state */ }
  }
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
  if (preview || workspace) {navigating=true;guard();}
  const api=window.cdScreen={selector,keyFor,originals,locale,endpoint,storage,sessionKey,qa,entry,
    get entries(){return values;},
    literalKeys(el){return [...(targets.get(el)||[])];},
    literalElement(key){return examples.get(key);},
    update(next,literals) {values=next;render();bindLiterals(literals);window.dispatchEvent(new Event('cd-copy-change'));},
    setDefault(key,text) {for(const el of document.querySelectorAll('[data-cd-copy]')) if(keyFor(el)===key && original.has(el)) original.get(el).text=text;},
    operatorId:workspace?.dataset.operatorId,
    finish(){workspace?.dispatchEvent(new Event('cd-editor-exit'));}};
  function revealHomeCopy() {
    // The original home fields remain editable inside the optional character guide.
    const guide=document.querySelector('[data-cd-copy="home.hero.title"]')?.closest('details');
    if (guide) guide.open=true;
  }
  async function start() {
    if (qa || preview) revealHomeCopy();
    if (data) remember(); else if (!preview && !navigating) void refresh(true);
    render();bindLiterals(data?.literals);
    const observer=new MutationObserver(records=>{
      if (!Object.keys(values).length && !editing) return;
      if (!records.some(r=>r.target.closest?.(selector) || [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(selector)||n.querySelector(selector))))) return;
      if(!timer) timer=requestAnimationFrame(()=>{timer=null;render();});
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    if(preview) {
      window.addEventListener('message',e=>{
        if (e.origin===location.origin && e.source===parent && e.data?.type==='cd-preview') api.update(e.data.values,e.data.literals);
      });
      parent.postMessage({type:'cd-preview-ready'},location.origin);return;
    }
    window.addEventListener('pageshow',e=>{if(e.persisted)void refresh();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
    if (!workspace) return;
    const close = () => workspace.dispatchEvent(new Event('cd-editor-error'));
    window.addEventListener('cd:auth-changed', close);
    try {
      const response=await fetch('/api/admin/session',{cache:'no-store',credentials:'same-origin'});
      const session=response.ok && await response.json();
      if (!session?.ok || !session.userId || session.userId!==api.operatorId ||
          !session.permissions?.includes('content.edit')) return close();
      editing=true;
      revealHomeCopy();
      const mod=await import('/cd-screen-editor.mjs?v=3');
      editor=await mod.openEditor(api);
    } catch { close(); } finally { navigating=false; }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else void start();
})();
