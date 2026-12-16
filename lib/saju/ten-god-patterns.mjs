// 십성 조합의 성립 등급(성립·경향·불성립) 정본. 영냥이 판단 패킷(worker/yeongnyangi/fortune/saju/judgement.ts)과
// 사주 성향 프로필(worker/lib/trait-profile/saju-profile.js)이 같은 판정을 쓴다. 2026-12-17 judgement.ts 에서 글자 그대로 옮겼다.
/** @typedef {'year'|'month'|'day'|'hour'} TenGodPillar */
/** @typedef {{pillar:TenGodPillar,layer:'stem'|'main'|'hidden',god:string}} TenGodSpot */
/** @type {TenGodPillar[]} */
const ORDER=['year','month','day','hour'];
const PALACE={year:'년주',month:'월주',day:'일주',hour:'시주'};
/** @type {Record<string,string[]>} */
const FAMILY={비겁:['비견','겁재'],식상:['식신','상관'],재성:['편재','정재'],관성:['편관','정관'],인성:['편인','정인']};
/** @param {string} term */
const members=(term)=>FAMILY[term]||[term];
/** @param {TenGodSpot} s */
const where=(s)=>`${PALACE[s.pillar]} ${s.layer==='stem'?'천간(투간)':s.layer==='main'?'지지 본기':'지장간'} ${s.god}`;

// a→b 연결형은 두 십성이 모두 드러나고(천간 또는 지지 본기) 하나 이상 투간하며 인접 궁위에 있을 때만 성립 후보다.
const PATTERNS=[
 {id:'P.siksang-saengjae',name:'식상생재',a:'식상',b:'재성',strength:'재능과 표현이 수입·성과로 이어진다',shadow:'벌이는 일이 많아 기운이 새기 쉽다',activatedBy:['식상','재성'],concerns:['money','business','career','job_change']},
 {id:'P.jae-saenggwan',name:'재생관',a:'재성',b:'관성',strength:'성과와 관리 능력이 직위·평판으로 이어진다',shadow:'성과 압박과 책임이 함께 커진다',activatedBy:['재성','관성'],concerns:['career','money','marriage']},
 {id:'P.gwanin-sangsaeng',name:'관인상생',a:'관성',b:'인성',strength:'책임이 배움으로, 배움이 자격·평판으로 이어진다',shadow:'인정받을 때까지 결정을 미루기 쉽다',activatedBy:['관성','인성'],concerns:['career','study','job_change']},
 {id:'P.sarin-sangsaeng',name:'살인상생',a:'편관',b:'인성',strength:'압박과 위기를 공부·전문성으로 바꿔 버틴다',shadow:'압박이 와야 움직이는 습관이 생긴다',activatedBy:['편관','인성'],concerns:['career','study','health']},
 {id:'P.siksin-jesal',name:'식신제살',a:'식신',b:'편관',strength:'압박을 기술·실력으로 풀어낸다',shadow:'과로로 버티는 방식이 굳기 쉽다',activatedBy:['식신','편관'],concerns:['career','business','health']},
 {id:'P.sanggwan-gyeongwan',name:'상관견관',a:'상관',b:'정관',strength:'잘못된 규칙을 바꾸자고 말할 수 있다',shadow:'윗사람·규칙과 정면으로 부딪히기 쉽다',activatedBy:['상관','정관'],concerns:['career','job_change','relationships','marriage']},
 {id:'P.sanggwan-paein',name:'상관패인',a:'상관',b:'인성',strength:'날카로운 표현을 지식·근거로 다듬는다',shadow:'생각이 많아 실행이 늦어진다',activatedBy:['상관','인성'],concerns:['study','career','self']},
 {id:'P.pyeonin-dosik',name:'편인도식',a:'편인',b:'식신',strength:'남과 다른 관점과 직관',shadow:'시작한 일을 의심하다 결과 전에 멈추기 쉽다',activatedBy:['편인'],concerns:['study','business','health','self']},
 {id:'P.gwansal-honjap',name:'관살혼잡',a:'정관',b:'편관',strength:'여러 역할을 동시에 감당하는 순발력',shadow:'기준과 책임이 여러 갈래로 겹쳐 우선순위가 흔들린다',activatedBy:['관성'],concerns:['career','love','marriage','relationships']},
 {id:'P.gungeop-jaengjae',name:'군겁쟁재',a:'비겁',b:'재성',strength:'경쟁 속에서 몫을 지키는 승부욕',shadow:'공동 자금·동업에서 몫 다툼이 생기기 쉽다',activatedBy:['비겁'],concerns:['money','business','relationships','family']},
 {id:'P.jaeda-sinyak',name:'재다신약',a:'재성',strength:'기회를 넓게 보는 현실 감각',shadow:'맡은 범위가 감당할 힘보다 커지기 쉽다',activatedBy:['재성'],concerns:['money','business','career','health']},
 {id:'P.inseong-gwada',name:'인성과다',a:'인성',strength:'배우고 생각하는 깊이',shadow:'준비만 길어지고 실행이 늦어진다',activatedBy:['인성'],concerns:['study','self','career']},
 {id:'P.bigeop-gwada',name:'비겁과다',a:'비겁',strength:'자립심과 버티는 힘',shadow:'고집과 경쟁으로 도움을 밀어내기 쉽다',activatedBy:['비겁'],concerns:['self','relationships','money','business']},
];

export function gradeTenGodPatterns(all,isStrong,isJong){
 const of=(term)=>all.filter(s=>members(term).includes(s.god));
 const shown=(term)=>of(term).filter(s=>s.layer!=='hidden');
 const count=(term)=>shown(term).length;
 const adjacent=(x,y)=>x.some(a=>y.some(b=>Math.abs(ORDER.indexOf(a.pillar)-ORDER.indexOf(b.pillar))<=1));
 const linked=(a,b)=>{
  const x=shown(a),y=shown(b);
  return x.length>0&&y.length>0&&[...x,...y].some(s=>s.layer==='stem')&&adjacent(x,y);
 };
 const present=(a,b)=>of(a).length>0&&of(b).length>0;
 const chain=(a,b,cond=true)=>linked(a,b)&&cond?'성립':present(a,b)?'경향':'불성립';
 const heavy=(term,needWeak)=>count(term)>=3&&(needWeak===undefined||needWeak)?'성립':count(term)===2?'경향':'불성립';
 const weak=isStrong===false&&!isJong;
 const grade={
  'P.siksang-saengjae':chain('식상','재성',isStrong!==false),
  'P.jae-saenggwan':chain('재성','관성',isStrong!==false),
  'P.gwanin-sangsaeng':chain('관성','인성'),
  'P.sarin-sangsaeng':chain('편관','인성'),
  'P.siksin-jesal':chain('식신','편관'),
  'P.sanggwan-gyeongwan':chain('상관','정관',count('인성')===0),
  'P.sanggwan-paein':chain('상관','인성'),
  'P.pyeonin-dosik':chain('편인','식신',count('재성')===0),
  'P.gwansal-honjap':linked('정관','편관')?'성립':present('정관','편관')&&(count('정관')+count('편관'))>=1?'경향':'불성립',
  'P.gungeop-jaengjae':count('비겁')>=3&&count('재성')>=1&&count('식상')===0?'성립':count('비겁')>=2&&of('재성').length>0?'경향':'불성립',
  'P.jaeda-sinyak':isJong?'불성립':count('재성')>=3&&weak?'성립':count('재성')>=2&&isStrong!==true?'경향':'불성립',
  'P.inseong-gwada':heavy('인성',isStrong!==false),
  'P.bigeop-gwada':heavy('비겁',isStrong!==false),
 };
 return PATTERNS.map(p=>{
  const ev=[...of(p.a),...(p.b?of(p.b):[])];
  return {id:p.id,name:p.name,grade:grade[p.id],evidence:ev.map(where),
   anchors:[...new Set(ev.filter(s=>s.layer!=='hidden').map(s=>`${s.pillar}.${s.layer==='stem'?'stem':'branch'}`))],
   strength:p.strength,shadow:p.shadow,activatedBy:p.activatedBy,concerns:p.concerns};
 });
}
/** 조합 이름 전체. */
export const TEN_GOD_PATTERN_NAMES=PATTERNS.map(p=>p.name);
