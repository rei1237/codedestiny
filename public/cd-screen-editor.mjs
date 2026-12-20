const styles = `
:host{all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;color:#202638;font:15px/1.52 system-ui,"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
*,*::before,*::after{box-sizing:border-box}
nav,aside,#cover>section,#floating{pointer-events:auto;background:#fffefa;box-shadow:0 7px 30px #18203322;border:1px solid #e2dccf}
nav{background:#202b46;color:#fff;display:flex;align-items:center;gap:5px;padding:6px 12px;flex-wrap:wrap;max-height:30dvh;overflow:auto}
button,input,select,textarea{font:inherit;min-height:44px;padding:8px 11px;max-width:100%;border-radius:10px;border:1px solid #c8c9ce;background:white;color:#273550}
button,select{cursor:pointer}button:hover{background:#f7efdd;color:#222d49}
button:disabled{opacity:.5;cursor:default}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #c0964a}
nav button,nav select{border-color:#58647d;background:#2e3d5c;color:white;font-size:14px}
[aria-pressed=true],nav .primary{background:#f3dfb2;color:#212d46}
.primary{background:#344670;color:white;font-weight:650}
#status{font-size:13px;flex:1;padding:4px 10px;min-width:140px}
aside{position:fixed;top:var(--bar,72px);right:10px;width:min(390px,96vw);max-height:calc(100dvh - var(--bar,72px) - 12px);overflow:auto;padding:20px;border-radius:16px}
h2{font-size:19px;line-height:1.4;margin:0 0 12px}p{margin:9px 0;white-space:pre-line}small{display:block;font-size:13px;color:#596379}label{display:flex;align-items:center;gap:7px}
textarea,input:not([type=checkbox]){width:100%}textarea{resize:vertical;min-height:88px}
input[type=checkbox]{min-height:22px;width:21px}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0}
.box{margin:10px 0;padding:12px 0;border-bottom:1px solid #dedbd0}
.sticky{position:sticky;bottom:0;background:#fffefa;padding:8px 0 0;border-top:1px solid #e2dccf;margin-bottom:0;flex-shrink:0}.sticky button{flex:1;padding:8px 5px}.panel-scroll{min-height:0;overflow:auto;overscroll-behavior:contain}aside{display:flex;flex-direction:column}summary{cursor:pointer;min-height:36px;padding:6px 0;color:#344670}

#more{display:none}
#extra{display:contents}
#extra button,#extra select{min-height:44px}
#hint{font-size:13px;color:#55627b}
#focus{position:fixed;border:2px solid #b38a48;border-radius:6px;pointer-events:none}
#tip{position:absolute;left:0;top:100%;background:#263557;color:white;font-size:13px;border-radius:8px;padding:5px 9px;width:max-content;max-width:min(80vw,370px)}
#cover{position:fixed;inset:var(--bar,64px) 0 0;overflow:auto;background:#10193196;pointer-events:auto;padding:16px}
#cover>section{margin:auto;width:min(780px,100%);padding:22px;border-radius:18px;max-height:100%;overflow:auto}
iframe{display:block;max-width:none;border:0;margin:auto;background:white;height:calc(100dvh - var(--bar,64px) - 38px)}
img{max-width:100%;max-height:205px;object-fit:cover;border-radius:10px}del,ins{display:block;white-space:pre-line;margin-top:6px}del{color:#923a44}ins{color:#096045;text-decoration:none}
#floating{position:fixed;z-index:4;border:2px solid #aa8143;min-width:160px;font-size:16px}
[hidden]{display:none!important}
@media(max-width:1000px){#more{display:block}#extra{display:none}#extra.open{display:flex;flex-wrap:wrap;gap:5px;position:absolute;right:8px;top:var(--bar);width:min(335px,96vw);max-height:calc(80dvh - var(--bar));overflow:auto;padding:12px;background:#202b46;border-radius:0 0 14px 14px;box-shadow:0 9px 24px #10193133;pointer-events:auto;z-index:5}nav #status{order:-1;flex:1 0 100%;padding:0 5px}nav button{flex:auto}#extra select{flex:1 0 100%}}
@media(max-width:740px){nav{padding:6px 7px 8px;gap:4px;max-height:110px}nav button,nav select{font-size:13px;padding:4px 6px}nav #status{order:-1;flex:1 0 100%;padding:0 6px}aside{top:auto;bottom:var(--keyboard,0px);right:0;width:100%;max-height:min(47dvh,calc(100dvh - var(--bar,150px) - var(--keyboard,0px)));padding:14px 16px max(12px,env(safe-area-inset-bottom));border-radius:18px 18px 0 0}#cover{padding:6px}#cover>section{padding:14px}input,textarea{font-size:16px}}
`;
function make(tag,text='',cls='') {
  const el=document.createElement(tag);if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function button(text,fn,cls='') {
  const el=make('button',text,cls);el.type='button';el.onclick=fn;return el;
}
function select(items,callback,defaultValue='') {
  const el=make('select');
  for(const [id,label] of items)el.add(new Option(label,id));
  el.value=defaultValue;el.onchange=()=>callback(el.value);return el;
}
const uid=()=>crypto.randomUUID();
const own=(o,k)=>Object.hasOwn(o,k);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function openEditor(api) {
  const url=new URL(api.entry||location.href);
  const path='/api/admin/cms/live';
  const {locale,storage,sessionKey,keyFor,qa}=api;
  if (Boolean(qa)!==(url.pathname==='/admin/screen-qa/')) throw Error('연습 화면 주소를 확인해 주세요.');
  const localKey=(qa?'cd-unsaved-qa:':'cd-unsaved:')+locale;
  async function request(action='',body) {
    const target=new URL(path+action,location.origin);target.searchParams.set('locale',locale);
    if (qa) {
      if (body instanceof FormData) throw Error('연습 화면에서는 문구만 수정할 수 있어요.');
      target.searchParams.set('scope','qa');
      target.searchParams.set('page',url.pathname);
      if(body)body={qa:body};
    }
    const opts={cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer'};
    if(body)Object.assign(opts,{method:'POST',headers:body instanceof FormData?{}:{'Content-Type':'application/json'},body:body instanceof FormData?body:JSON.stringify(body)});
    const r=await fetch(target,opts);
    if(!r.ok)throw Object.assign(new Error(r.status===409?'다른 탭에서 저장한 내용이 있어요.':r.status===400?'문구 길이와 링크, 가격 관련 표현을 확인해 주세요.':r.status===401?'다시 로그인해 주세요.':r.status===403?'이 작업을 할 권한이 없습니다.':'저장하지 못했습니다. 다시 시도해 주세요.'),{status:r.status});
    const data=await r.json();
    if ((data.scope==='qa')!==Boolean(qa)) throw Error('발행 대상이 달라 작업을 중단했어요.');
    return data;
  }
  let state=await request();
  const registry=state.registry;
  let draft={...state.draft},dirty=false,saving=null,publishing=false,composing=false,timeout,selected,inline,frame;
  let edit=storage.read(sessionKey)!=='browse',historyView=null,redo=[],undo=[];
  storage.save(sessionKey,edit?'edit':'browse');
  const host=make('div');host.id='cd-editor-host';
  // Native modal dialogs make all siblings inert. Keep the controls in
  // the open dialog while editing, including the first-visit guide.
  function mountControls() {
    const dialogs=document.querySelectorAll('dialog[open]');
    const target=[...dialogs].reverse().find(el=>el.matches(':modal'))||document.body;
    if(host.parentNode!==target)target.append(host);
  }
  mountControls();
  const modalObserver=new MutationObserver(records=>{
    if(!host.isConnected || records.some(record=>record.target.nodeName==='DIALOG' ||
        [...record.addedNodes].some(n=>n.nodeName==='DIALOG')))mountControls();
  });
  modalObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  const shadow=host.attachShadow({mode:'open'});document.body.append(host);
  const nav=make('nav'),status=make('span'),aside=make('aside'),cover=make('div'),outline=make('div'),tip=make('span');
  status.id='status';status.setAttribute('role','status');cover.id='cover';outline.id='focus';tip.id='tip';outline.append(tip);
  cover.hidden=aside.hidden=outline.hidden=true;
  shadow.append(make('style',styles),nav,outline,aside,cover);
  const say=text=>{status.textContent=(qa?'연습 전용 · ':'')+(Object.keys(draft).length?'수정한 항목 '+Object.keys(draft).length+'개 · ':'')+text;};
  const blocked=()=>say('편집 종료 후 이용할 수 있어요.');
  const base=key=>registry[key].base;
  const read=key=>own(draft,key)?draft[key]:state.published[key];
  const display=(key,v)=>v?.text??v?.src??(registry[key]?.type==='card' && v ? (v.hidden?'숨김':v.featured?'대표 상담':'노출')+' · 순서 '+(v.order+1) : base(key));
  const fields=()=>Object.fromEntries(Object.entries({...state.published,...draft}).filter(([,v])=>v!==null));
  function render(){
    const next=historyView||fields();
    for(const key of Object.keys(state.published)) if(!next[key] && registry[key]?.type==='text')api.setDefault(key,base(key));
    api.update(next);
    if(frame)frame.contentWindow?.postMessage({type:'cd-preview',values:next},location.origin);
  }
  function closePanel() {
    inline?.remove();inline=null;selected=null;aside.hidden=outline.hidden=true;aside.replaceChildren();
  }
  function dismiss() {
    cover.hidden=true;cover.replaceChildren();frame=null;historyView=null;render();
  }
  function dialog(title) {
    closePanel();dismiss();cover.hidden=false;
    const box=make('section'),head=make('div','','row');
    head.append(make('h2',title),button('닫기',dismiss));box.append(head);cover.append(box);return box;
  }
  function mark() {
    dirty=true;storage.save(localKey,JSON.stringify({revision:state.revision,draft}));
    say('발행 대기');render();clearTimeout(timeout);
    if(!composing)timeout=setTimeout(()=>void save(),750);
  }
  function change(values,coalesce=false) {
    if(publishing)return;
    if(!coalesce){undo.push(draft);if(undo.length>100)undo.shift();redo=[];}
    draft={...draft};
    for(const [key,value] of Object.entries(values)){
      if(value===undefined || same(value,state.published[key]??null)) delete draft[key];
      else draft[key]=value;
    }
    mark();
  }
  function move(from,to) {
    if(!from.length || composing || publishing)return;
    closePanel();to.push(draft);draft=from.pop();mark();
  }
  function conflict() {
    clearTimeout(timeout);
    const box=dialog('다른 탭에서 저장한 내용이 있어요');
    box.append(make('p','두 내용을 비교하고 이어서 수정할 초안을 선택해 주세요.'));
    request().then(latest=>{
      const choices={};
      for(const key of new Set([...Object.keys(draft),...Object.keys(latest.draft),...Object.keys(state.draft)])) {
        if(!registry[key])continue;
        if(same(draft[key],state.draft[key]))continue;
        const label=make('label'),check=make('input');check.type='checkbox';choices[key]=check;
        label.append(check,make('strong',registry[key].label+' · 내 내용 유지'));
        box.append(label,make('p','서버 · '+display(key,own(latest.draft,key)?latest.draft[key]:latest.published[key])+'\n내 내용 · '+display(key,read(key))));
      }
      box.append(button('선택한 내용으로 저장',()=>{
        const merged={...latest.draft};
        for(const [key,toggle] of Object.entries(choices))if(toggle.checked) {
          if(own(draft,key))merged[key]=draft[key];else delete merged[key];
        }
        state=latest;draft=merged;undo=[];redo=[];dismiss();mark();void save();
      },'primary'));
    }).catch(e=>say(e.message));
  }
  async function save() {
    clearTimeout(timeout);
    if(composing)return false;
    if(saving){if(!await saving)return false;if(dirty)return save();return true;}
    if(!dirty)return true;
    const snapshot=draft;const discard=Object.keys(state.draft).filter(k=>!own(snapshot,k));
    const changes=Object.fromEntries(Object.entries(snapshot).filter(([k,v])=>!same(v,state.draft[k])));
    say('저장 중');
    saving=request('/draft',{revision:state.revision,changes,discard,requestId:uid()})
      .then(next=>{
        state=next;dirty=snapshot!==draft;
        if(!dirty){draft={...next.draft};storage.save(localKey,null);say('임시 저장 완료');}
        else {storage.save(localKey,JSON.stringify({revision:state.revision,draft}));timeout=setTimeout(()=>void save(),750);}
        return true;
      }).catch(e=>{
        say('저장 실패 · '+e.message);if(e.status===409)conflict();return false;
      }).finally(()=>{saving=null;});
    return saving;
  }
  function find(key) {return [...document.querySelectorAll(api.selector)].find(el=>keyFor(el)===key && el.getClientRects().length);}
  function focus(el) {
    if(!el || !el.isConnected){outline.hidden=true;return;}
    const r=el.getBoundingClientRect();outline.hidden=false;
    Object.assign(outline.style,{top:r.top-3+'px',left:r.left-3+'px',width:r.width+6+'px',height:r.height+6+'px'});
    tip.textContent='✎ '+registry[keyFor(el)]?.label;
  }
  function preview(width) {
    closePanel();dismiss();cover.hidden=false;
    const target=new URL(location.href);target.searchParams.delete('edit');target.searchParams.set('cd-preview','1');
    frame=make('iframe');frame.title='실제 서비스 미리보기';frame.width=String(width);
    frame.setAttribute('sandbox','allow-same-origin allow-scripts');frame.src=target.href;cover.append(frame);
  }
  window.addEventListener('message',e=>{if(e.origin===location.origin && e.source===frame?.contentWindow && e.data?.type==='cd-preview-ready')render();});
  function textControls(key,el) {
    const info=registry[key];
    const area=make('textarea'),count=make('small'),tools=make('div','','row');
    const value=()=>read(key) || {text:base(key)};
    area.value=value().text;area.maxLength=info.max||2000;area.setAttribute('aria-label','수정할 문구');
    let last=0;
    const update=source=>{
      const now=Date.now();if(inline && source!==inline)inline.value=source.value;
      if(source!==area)area.value=source.value;
      count.textContent=area.value.length+' / '+area.maxLength+'자';
      change({[key]:{...value(),text:source.value}},now-last<700);last=now;
    };
    const bind=input=>{
      input.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timeout);});
      input.addEventListener('compositionend',()=>{composing=false;update(input);});
      input.oninput=()=>{if(!composing)update(input);};
    };
    bind(area);count.textContent=area.value.length+' / '+area.maxLength+'자';
    for (const [prop,label] of [['bold','굵게'],['accent','강조색']]) {
      const b=button(label,()=>{change({[key]:{...value(),[prop]:!value()[prop]}});b.setAttribute('aria-pressed',String(!!value()[prop]));});
      b.setAttribute('aria-pressed',String(!!value()[prop]));tools.append(b);
    }
    tools.append(select([['','기본 크기'],['small','작게'],['large','크게']],size=>change({[key]:{...value(),size}}),value().size),
      select([['','기본 정렬'],['left','왼쪽'],['center','가운데'],['right','오른쪽']],align=>change({[key]:{...value(),align}}),value().align));
    const format=make('details');format.open=!matchMedia('(max-width:740px)').matches;
    format.append(make('summary','글자 모양과 링크 설정'),tools);
    aside.append(area,count,format);
    if(!qa && !el?.closest('button,a,[role=button]')) {
      const link=make('input');link.placeholder='내부 링크 예) /features/';link.value=value().link||'';
      link.onchange=()=>change({[key]:{...value(),link:link.value.trim()}});format.append(link);
    }
    if(el && !matchMedia('(max-width:740px)').matches && area.value.length<=56 && !area.value.includes('\n')) {
      const r=el.getBoundingClientRect();inline=make('input');inline.id='floating';inline.value=area.value;
      inline.maxLength=area.maxLength;inline.setAttribute('aria-label','바로 수정');
      Object.assign(inline.style,{top:Math.max(nav.offsetHeight,r.top)+'px',left:Math.max(0,Math.min(innerWidth-320,r.left))+'px',width:Math.max(245,Math.min(r.width,520))+'px'});
      bind(inline);shadow.append(inline);inline.focus();inline.select();
    } else {area.focus({preventScroll:true});}
  }
  function imageControls(key) {
    let value=read(key);const img=make('img'),alt=make('input'),file=make('input');
    img.src=display(key,value);img.alt='교체할 그림';file.type='file';file.accept='image/png,image/jpeg,image/webp';alt.placeholder='이미지 대체 텍스트';alt.maxLength=240;alt.value=value?.alt||'';
    const help=make('small','JPG, PNG, WebP · 최대 6MB');
    img.onload=()=>{help.textContent='권장 비율 '+img.naturalWidth+' × '+img.naturalHeight+' · 최대 6MB';};
    const choose=src=>{value={src,alt:alt.value,position:'center'};img.src=src;change({[key]:value});};
    file.onchange=async()=>{
      const f=file.files[0];if(!f)return;
      try {
        if(f.size>6*1024*1024 || !['image/webp','image/png','image/jpeg'].includes(f.type))throw Error();
        file.disabled=true;help.textContent='이미지 확인 중';
        const bitmap=await createImageBitmap(f);
        if(bitmap.width*bitmap.height>48000000)throw Error();
        const ratio=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
        const canvas=make('canvas');canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.87));
        if(!blob || blob.type!=='image/webp' || blob.size>6*1024*1024)throw Error();
        const form=new FormData();form.append('file',blob,'screen.webp');form.append('width',String(canvas.width));form.append('height',String(canvas.height));form.append('alt',alt.value);
        const result=await request('/image',form);choose(result.src);
      }catch{help.textContent='파일 형식과 크기를 확인한 뒤 다시 선택해 주세요.';}finally{file.disabled=false;}
    };
    alt.oninput=()=>{value={...(value||{src:base(key),position:'center'}),alt:alt.value};change({[key]:value});};
    const list=make('div','','row');
    aside.append(img,help,file,alt,select([['center','가운데 맞춤'],['top','위쪽 맞춤'],['bottom','아래쪽 맞춤']],position=>{
      value={...(value||{src:base(key),alt:alt.value}),position};img.style.objectPosition=position;change({[key]:value});
    },value?.position||'center'),button('이미지 보관함',async()=>{
      try {
        const {items}=await request('/media');list.replaceChildren();
        if(!items.length)list.append(make('p','아직 업로드한 이미지가 없어요.'));
        for(const item of items) {
          const b=button('',()=>{alt.value=item.alt;choose(item.src);}),thumbnail=make('img');thumbnail.src=item.src;thumbnail.width=90;thumbnail.alt=item.alt||'이 이미지 사용';b.append(thumbnail);list.append(b);
        }
      }catch(e){say(e.message);}
    }),list);
  }

  function cardControls(key,el) {
    const group=registry[key].group;
    const keys=[...new Set(Array.from(el?.parentElement?.children||[],c=>c.dataset.cdCard).filter(k=>k&&registry[k]?.group===group))];
    if(!keys.includes(key))keys.push(key);
    const row=k=>read(k)||{order:keys.indexOf(k),hidden:false,featured:false};
    const list=make('div');
    function reorder(from,to) {
      if(to<0||to>=keys.length||from===to)return;
      keys.splice(to,0,keys.splice(from,1)[0]);
      change(Object.fromEntries(keys.map((k,i)=>[k,{...row(k),order:i}])));draw();
    }
    function draw() {
      list.replaceChildren();
      keys.forEach((k,i)=>{
        const line=make('div','','box');line.draggable=true;
        line.ondragstart=e=>e.dataTransfer.setData('text/plain',k);
        line.ondragover=e=>e.preventDefault();
        line.ondrop=e=>{e.preventDefault();const from=keys.indexOf(e.dataTransfer.getData('text/plain'));if(from>=0)reorder(from,i);};
        const buttons=make('div','','row');
        const up=button('위로',()=>reorder(i,i-1)),down=button('아래로',()=>reorder(i,i+1));
        up.disabled=i===0;down.disabled=i===keys.length-1;
        buttons.append(up,down,
          button(row(k).hidden?'다시 표시':'숨기기',()=>{change({[k]:{...row(k),hidden:!row(k).hidden}});draw();}),
          button(row(k).featured?'대표 해제':'대표 지정',()=>{change({[k]:{...row(k),featured:!row(k).featured}});draw();}));
        line.append(make('strong',registry[k].label),buttons);list.append(line);
      });
    }
    draw();aside.append(make('p','끌어서 순서를 바꿀 수 있어요. 숨긴 카드도 기존 구매자의 보관함에 남아요.'),list);
  }
  function choose(key,el=find(key)) {
    if (!registry[key])return;
    closePanel();selected=key;
    if(el && matchMedia('(max-width:740px)').matches) {
      const r=el.getBoundingClientRect();
      const safeTop=nav.getBoundingClientRect().bottom+18;
      const safeBottom=innerHeight*.53-30;
      if(r.bottom>safeBottom || r.top<safeTop)window.scrollBy({top:r.top-(safeTop+safeBottom-r.height)/2,behavior:'instant'});
    }
    const info=registry[key],before=draft;
    aside.hidden=false;aside.scrollTop=0;
    const actions=make('div','','row sticky');
    actions.append(button('기본값 복원',()=>{api.setDefault(key,base(key));change({[key]:null});choose(key);}),
      button('변경 취소',()=>{draft=before;closePanel();mark();}),button('적용',async()=>{if(await save())closePanel();},'primary'));
    const heading=make('div','','row');
    heading.style.justifyContent='space-between';
    const caption=make('h2',info.label);caption.style.margin='0';
    heading.append(caption,button('닫기',closePanel));
    aside.append(heading,make('small',info.pages?.length>1?'여러 화면에서 함께 사용하는 문구입니다.':info.type==='text'?'고치면 화면에서 바로 확인할 수 있어요.':''));
    if(matchMedia('(max-width:740px)').matches)heading.style.marginTop='0';
    if(el)focus(el);
    if(info.type==='text'){
      const current=make('details');current.open=!matchMedia('(max-width:740px)').matches;
      current.append(make('summary','현재 발행 문구'),make('p',display(key,state.published[key])));
      aside.append(current,make('strong','수정할 문구'));textControls(key,el);
    } else if(info.type==='image') imageControls(key);else cardControls(key,el);
    const parent=el?.closest('[data-cd-card]');
    if(parent && parent!==el)aside.append(button('카드 순서와 노출 설정',()=>choose(keyFor(parent),parent)));
    const panelBody=make('div','','panel-scroll');
    panelBody.append(...aside.childNodes);aside.append(panelBody,actions);
    const apply=actions.lastElementChild;
    apply.textContent='적용';
    if(!el && info.type!=='card')say('이 항목이 표시되는 화면에서 미리보기를 확인하세요.');
  }
  async function go(key) {
    const el=find(key);
    if(el){dismiss();el.scrollIntoView({block:'center'});choose(key,el);return;}
    const info=registry[key];
    if (info.page===location.pathname || info.page==='*') {dismiss();choose(key);say('화면에서 내용을 열어 위치를 확인해 주세요.');return;}
    if(!await save())return;
    const target=new URL(info.page,location.origin);
    if(target.origin!==location.origin)return;
    target.searchParams.set('edit','1');target.searchParams.set('cd-key',key);
    location.href=target;
  }
  function search() {
    const box=dialog('문구와 이미지 찾기'),input=make('input'),list=make('div');
    input.placeholder='서비스명 또는 문구 검색';
    box.append(input,list);input.focus();
    function populate() {
      list.replaceChildren();
      const q=input.value.trim().toLowerCase();
      const items=Object.entries(registry).filter(([k,info])=>
        q?[info.label,info.serviceId,info.base,display(k,read(k)),info.page].join(' ').toLowerCase().includes(q)
          : [info.page,...(info.pages||[])].includes(location.pathname));
      list.append(make('small',items.length+'개 항목'));
      let start=0;
      function more(){
        const batch=items.slice(start,start+40);start+=batch.length;
        for(const [k,info] of batch){
          const item=make('div','','box');
          item.append(button(info.label,()=>go(k)),make('small',info.page+' · '+String(display(k,read(k))).slice(0,100)));list.append(item);
        }
        if(start<items.length){const b=button('더 보기',()=>{b.remove();more();});list.append(b);}
      }
      more();
    }
    input.oninput=populate;populate();
  }
  async function verify(version,keys) {
    const pages=[...new Set(keys.flatMap(k=>registry[k].pages||[registry[k].page]))].filter(p=>p!=='*');
    if(!pages.length)pages.push(location.pathname);
    const end=Date.now()+5000;
    while(Date.now()<end) {
      try {
        for (let i=0;i<pages.length;i+=5) await Promise.all(pages.slice(i,i+5).map(async p=>{
          const r=await fetch(api.endpoint(p),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(2500)});
          const data=await r.json();
          if(!r.ok || data.release!==version || (data.scope==='qa')!==Boolean(qa))throw Error();
          for(const k of keys.filter(k=>[registry[k].page,...(registry[k].pages||[])].includes(p))) {
            if(!same(data.entries[k],state.published[k]))throw Error();
          }
        }));
        // Check the anonymous Pages response as well as the Worker API.
        const target=locale==='ko'?pages[0]:'/'+(locale==='zh-cn'?'zh':locale)+pages[0];
        const response=await fetch(target,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3200)});
        if(!response.ok || new URL(response.url).origin!==location.origin)throw Error();
        const template=document.createElement('template');
        template.innerHTML=await response.text();
        const delivered=JSON.parse(template.content.querySelector('#cd-screen-data')?.textContent||'null');
        if(delivered?.release!==version || (delivered.scope==='qa')!==Boolean(qa))throw Error();
        if(qa && (new URL(response.url).pathname!==url.pathname || !response.headers.get('X-Robots-Tag')?.includes('noindex')))throw Error();
        for(const k of keys) {
          const el=template.content.querySelector('[data-cd-copy="'+CSS.escape(k)+'"]');
          const text=state.published[k]?.text;
          if(qa && (!el || el.textContent!==(text??base(k))))throw Error();
          if(locale==='ko' && el && text!==undefined && el.textContent!==text)throw Error();
        }
        say((qa?'연습 화면 반영 완료 · ':'운영 반영 완료 · ')+version+'판');return;
      } catch {await wait(500);}
    }
    say((qa?'연습 화면':'운영')+' 반영 확인 중 · 발행 기록에서 다시 확인하세요.');
  }
  async function changes(version) {
    if(!await save())return;
    let snapshot;
    if(version!==undefined) {
      try { snapshot=(await request('/version?version='+version)).published; }
      catch(e){say(e.message);return;}
    }
    const keys=snapshot?[...new Set([...Object.keys(snapshot),...Object.keys(state.published)])].filter(k=>!same(snapshot[k],state.published[k])):Object.keys(draft);
    const box=dialog(snapshot?'이전 버전으로 복원':qa?'수정한 내용을 연습 화면에 반영하시겠어요?':'수정한 내용을 운영 서비스에 반영하시겠어요?');
    if(qa)box.append(make('p','연습 화면에만 적용됩니다. 고객 화면은 그대로 유지됩니다.'));
    if(!keys.length){box.append(make('p','변경사항 없음'));return;}
    const chosen=new Set(keys),summary=make('strong'),list=make('div'),note=make('input');
    note.placeholder='발행 메모 (선택)';note.maxLength=300;
    function describe(){
      const pages=new Set([...chosen].flatMap(k=>registry[k].pages||[registry[k].page]));
      summary.textContent='선택한 항목 '+chosen.size+'개 · 영향받는 페이지 '+pages.size+'개';
    }
    describe();box.append(summary,list);
    for(const k of keys) {
      const row=make('div','','box'),label=make('label'),check=make('input');
      check.type='checkbox';check.checked=true;
      check.onchange=()=>{if(check.checked)chosen.add(k);else chosen.delete(k);describe();};
      const info=registry[k],v=snapshot?snapshot[k]:draft[k];
      label.append(check,make('strong',info.label+(info.pages?.length>1?' · 공통 문구':'')));
      row.append(label,make('small',[info.serviceId,info.page].filter(Boolean).join(' · ')),make('del',display(k,state.published[k])),make('ins',display(k,v)));
      if(v?.text?.length>Math.min(36,info.max*.85))row.append(make('small','모바일 줄바꿈을 확인해 주세요.'));
      if(v?.src){const img=make('img');img.src=v.src;img.alt=v.alt;row.append(img);}
      list.append(row);
    }
    const publish=button(snapshot?'선택 항목 복원':'선택 항목 발행하기',async()=>{
      if(!chosen.size||publishing)return;
      publishing=true;publish.disabled=true;say('발행 중');
      const selectedKeys=[...chosen];
      try {
        state=await request(snapshot?'/restore':'/publish',{revision:state.revision,version,keys:selectedKeys,note:note.value,requestId:uid()});
        draft={...state.draft};undo=[];redo=[];dismiss();
        say(qa?'연습 화면 반영 확인 중':'운영 반영 확인 중');await verify(state.release,selectedKeys);
      }catch(e){say(e.message);if(e.status===409)conflict();}
      finally {publish.disabled=false;publishing=false;}
    },'primary');
    box.append(note,publish);
  }
  function historyList(){
    const box=dialog('발행 기록');
    if(!state.history.length)box.append(make('p','아직 발행한 내용이 없어요.'));
    for (const item of [...state.history,{release:0,keys:[],note:'코드 기본값'}]){
      const row=make('div','','box');
      row.append(make('strong',item.release+'판 · '+item.keys.length+'개 수정'),make('small',item.at?new Date(item.at).toLocaleString('ko-KR')+' · '+item.updatedBy:'기본 버전'),make('p',item.note));
      if(item.release===state.release)row.append(button(qa?'연습 화면 반영 다시 확인':'운영 반영 다시 확인',()=>verify(item.release,item.keys.filter(k=>registry[k]))));
      else row.append(button('현재 버전과 비교·복원',()=>changes(item.release)));
      row.append(button('이 버전 미리보기',async()=>{
        try {const data=await request('/version?version='+item.release);dismiss();historyView=data.published;render();say(item.release+'판 미리보기 · ESC로 돌아가기');}
        catch(e){say(e.message);}
      }));
      box.append(row);
    }
  }
  const mode=button('',()=>{edit=!edit;storage.save(sessionKey,edit?'edit':'browse');closePanel();dismiss();refreshMode();});
  function refreshMode(){mode.textContent=qa?'연습 전용':edit?'탐색 모드로':'편집 모드로';if(qa)mode.disabled=true;say(edit?'수정할 글이나 그림을 선택하세요.':'메뉴를 열고 편집 모드로 돌아오세요.');mode.setAttribute('aria-pressed',String(edit));}
  refreshMode();
  const widths=select([['','실제 화면'],['360','모바일 360'],['390','모바일 390'],['412','모바일 412'],['768','태블릿 768'],['1024','PC 1024'],['1440','PC 1440'],['custom','직접 입력']],w=>{
    if(!w){dismiss();return;}
    const width=w==='custom'?Number(prompt('너비를 입력하세요 (320~1920px)','390')):Number(w);
    if(width>=320&&width<=1920)preview(width);else widths.value='';
  });
  widths.setAttribute('aria-label','미리보기 너비');
  const exit=async()=>{if(await save())api.finish();};
  const extra=make('div');extra.id='extra';
  const more=button('도구',()=>{extra.classList.toggle('open');more.setAttribute('aria-expanded',String(extra.classList.contains('open')));});
  more.id='more';more.setAttribute('aria-expanded','false');
  function hideTools(){extra.classList.remove('open');more.setAttribute('aria-expanded','false');}
  extra.append(widths,button('실행 취소',()=>move(undo,redo)),button('다시 실행',()=>move(redo,undo)),button('검색',search),button('변경 내역',()=>changes()),button('발행 기록',historyList),
    button('미리보기',()=>{if(frame){dismiss();widths.value='';}else preview(innerWidth);}),button('편집 종료',exit));
  extra.addEventListener('click',e=>{if(e.target.tagName==='BUTTON')hideTools();});
  extra.addEventListener('change',hideTools);
  shadow.addEventListener('pointerdown',e=>{if(!extra.contains(e.target)&&e.target!==more)hideTools();});
  nav.append(mode,extra,status,button('임시 저장',async()=>{if(await save())say('임시 저장 완료');}),button('발행하기',()=>changes(),'primary'),more);
  new ResizeObserver(()=>{host.style.setProperty('--bar',nav.offsetHeight+'px');document.documentElement.style.scrollPaddingTop=nav.offsetHeight+16+'px';}).observe(nav);
  visualViewport?.addEventListener('resize',()=>host.style.setProperty('--keyboard',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px'));
  const outside=e=>e.target!==host && !e.composedPath().includes(host);
  const editable=e=>e.target.closest?.(api.selector);
  window.addEventListener('pointerover',e=>{
    if(edit && outside(e) && !selected) {const el=editable(e);focus(registry[el && keyFor(el)]?el:null);}
  },true);
  window.addEventListener('scroll',()=>{if(selected){const el=find(selected);focus(el);if(inline && el){const r=el.getBoundingClientRect();inline.style.top=r.top+'px';inline.hidden=r.top<nav.offsetHeight;}}else outline.hidden=true;},true);
  window.addEventListener('click',e=>{
    if(!outside(e))return;hideTools();
    const el=editable(e);
    if(!edit){
      const a=e.target.closest('a[href]');
      if(!a)return;
      if(a.origin!==location.origin){e.preventDefault();e.stopImmediatePropagation();blocked();return;}
      if(dirty || saving) {e.preventDefault();e.stopImmediatePropagation();void save().then(ok=>{if(ok)location.assign(a.href);});}
      return;
    }
    e.preventDefault();e.stopImmediatePropagation();
    if(el && registry[keyFor(el)])choose(keyFor(el),el);else closePanel();
  },true);
  window.addEventListener('keydown',e=>{
    if(e.isComposing||composing)return;
    if(e.key==='Escape'){if(selected||!cover.hidden||extra.classList.contains('open'))e.preventDefault();if(extra.classList.contains('open')){hideTools();return;}if(!cover.hidden||historyView){dismiss();widths.value='';say('편집 모드');}else {const cancel=[...aside.querySelectorAll('button')].find(b=>b.textContent==='변경 취소');if(cancel)cancel.click();else closePanel();}return;}
    if(!e.ctrlKey&&!e.metaKey)return;
    const k=e.key.toLowerCase();
    if(k==='s'||k==='z'){e.preventDefault();e.stopImmediatePropagation();if(k==='s')void save();else if(e.shiftKey)move(redo,undo);else move(undo,redo);}
  },true);
  window.addEventListener('beforeunload',e=>{if(dirty||saving||publishing){e.preventDefault();e.returnValue='';}});
  try {
    const pending=JSON.parse(storage.read(localKey));
    if(pending){draft=pending.draft;dirty=true;if(pending.revision===state.revision)mark();else conflict();}
  } catch {storage.save(localKey,null);}
  render();say(dirty?'저장 중':Object.keys(draft).length?'임시 저장 완료':edit?'수정할 글이나 그림을 선택하세요.':'메뉴를 열고 편집 모드로 돌아오세요.');
  const target=url.searchParams.get('cd-key');
  if(url.searchParams.get('edit')==='history')historyList();
  if(target && registry[target])setTimeout(()=>{const el=find(target);if(el)el.scrollIntoView({block:'center'});choose(target,el);},350);
  return {blocked};
}
