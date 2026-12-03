import {computeShinsal} from '../../../../lib/saju/natal-core/index.mjs';
import type {DomainContext} from '../shared/contracts';
import {sajuLuckJudgementFact} from './luck-judgement';
import {buildLuckOverlap} from './luck-overlap';

// 영냥이 명리 판단 패킷(2026-12-03). 이미 계산된 사실(pillarDetails·tenGodsByPillar·strengthHeuristic·natalInteractions·
// 운 행·luckJudgement·luckOverlap·정본 신살)을 판단 단위로 조립만 한다. 새로 계산하는 것은 패턴 성립 등급과 궁위·신살 연결뿐이다.
// 우선순위: 원국 → 궁위 십성(투간·지장간 구분) → 십성 패턴 → 합충형파해(층별) → 운 → 신살(보조, 주 판단에 연결될 때만).
export const SAJU_JUDGEMENT_VERSION='saju-judgement-20261203-v1';
export const SAJU_JUDGEMENT_RULE='판단은 원국·궁위 십성·패턴·합충·운 순서로 읽는다. 패턴은 grade가 성립이면 구조로, 경향이면 조건부 성향으로만 말하고 불성립은 언급하지 않는다. 오행 개수로 강약을 정하지 않는다. 신살은 supports에 적힌 주 판단을 보탤 때만 쓰고 신살만으로 결론·예언을 내리지 않는다. 길신은 도움을 받는 방식으로 풀어낸다.';

type Row=Record<string,any>;
type Pillar='year'|'month'|'day'|'hour';
type Grade='성립'|'경향'|'불성립';
const MAX_SHINSAL=8;
const ORDER:Pillar[]=['year','month','day','hour'];
export const SAJU_PALACES:Record<Pillar,{name:string;stem:string;branch:string}>={
 year:{name:'년주',stem:'조상·집안 배경, 사회가 처음 보는 나',branch:'유년 환경과 뿌리'},
 month:{name:'월주',stem:'부모·형제, 사회 활동에 쓰는 재능',branch:'월령: 직장·일의 무대, 기질의 바탕'},
 day:{name:'일주',stem:'나 자신(일간)',branch:'배우자 자리, 가정과 속마음'},
 hour:{name:'시주',stem:'자녀·후배, 일의 결과',branch:'말년, 오래 남기는 것'},
};
const FAMILY:Record<string,string[]>={비겁:['비견','겁재'],식상:['식신','상관'],재성:['편재','정재'],관성:['편관','정관'],인성:['편인','정인']};
const members=(term:string)=>FAMILY[term]||[term];

type Spot={pillar:Pillar;layer:'stem'|'main'|'hidden';god:string};
function spots(byPillar:Row,timeUnknown:boolean):Spot[]{
 const out:Spot[]=[];
 for(const pillar of ORDER){
  if(pillar==='hour'&&timeUnknown)continue;
  const p=byPillar?.[pillar];
  if(!p)continue;
  if(p.stemTenGod&&p.stemTenGod!=='일간')out.push({pillar,layer:'stem',god:p.stemTenGod});
  const hidden=Array.isArray(p.hiddenStemTenGods)?p.hiddenStemTenGods:[];
  const main=p.primaryHiddenTenGod||hidden[0]?.tenGod;
  if(main)out.push({pillar,layer:'main',god:main});
  hidden.forEach((h:Row,i:number)=>{if(h?.tenGod&&!(i===0&&h.tenGod===main))out.push({pillar,layer:'hidden',god:h.tenGod});});
 }
 return out;
}
const where=(s:Spot)=>`${SAJU_PALACES[s.pillar].name} ${s.layer==='stem'?'천간(투간)':s.layer==='main'?'지지 본기':'지장간'} ${s.god}`;

type PatternMeta={id:string;name:string;a:string;b?:string;strength:string;shadow:string;activatedBy:string[];concerns:string[]};
// a→b 연결형은 두 십성이 모두 드러나고(천간 또는 지지 본기) 하나 이상 투간하며 인접 궁위에 있을 때만 성립 후보다.
const PATTERNS:PatternMeta[]=[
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
/** 패턴 이름 전체. 본문 교정(question-tier-prose.ts)이 패킷에 없는 패턴 언급을 찾는 데 쓴다. */
export const SAJU_PATTERN_NAMES=PATTERNS.map(p=>p.name);

function gradePatterns(all:Spot[],isStrong:boolean|null,isJong:boolean){
 const of=(term:string)=>all.filter(s=>members(term).includes(s.god));
 const shown=(term:string)=>of(term).filter(s=>s.layer!=='hidden');
 const count=(term:string)=>shown(term).length;
 const adjacent=(x:Spot[],y:Spot[])=>x.some(a=>y.some(b=>Math.abs(ORDER.indexOf(a.pillar)-ORDER.indexOf(b.pillar))<=1));
 const linked=(a:string,b:string)=>{
  const x=shown(a),y=shown(b);
  return x.length>0&&y.length>0&&[...x,...y].some(s=>s.layer==='stem')&&adjacent(x,y);
 };
 const present=(a:string,b:string)=>of(a).length>0&&of(b).length>0;
 const chain=(a:string,b:string,cond=true):Grade=>linked(a,b)&&cond?'성립':present(a,b)?'경향':'불성립';
 const heavy=(term:string,needWeak?:boolean):Grade=>count(term)>=3&&(needWeak===undefined||needWeak)?'성립':count(term)===2?'경향':'불성립';
 const weak=isStrong===false&&!isJong;
 const grade:Record<string,Grade>={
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

const GROUPS:[string,string][]=[['stemCombinations','천간합'],['stemClashes','천간충'],['branchCombinations','육합'],['branchClashes','충'],
 ['branchHarms','해'],['branchBreaks','파'],['branchPunishments','형'],['threeHarmony','삼합'],['directionalGroups','방합']];
function interactions(source:Row|undefined,layer:'natal'|'decade'|'year'|'month',period:string,timeUnknown:boolean){
 const out:Row[]=[];
 for(const [key] of GROUPS)for(const hit of Array.isArray(source?.[key])?source[key]:[]){
  const pillars=(hit.pillars||[]).filter((p:string)=>ORDER.includes(p as Pillar)) as Pillar[];
  if(timeUnknown&&pillars.includes('hour'))continue;
  const spouse=pillars.includes('day')&&/branch|threeHarmony|directional/.test(key);
  const side=/^stem/.test(key)?'stem':'branch';
  out.push({id:`I.${layer}${period?'.'+period:''}.${hit.label}`,layer,anchors:pillars.map(p=>`${p}.${side}`),...(period?{period}:{}),type:hit.type,label:hit.label,
   palaces:pillars.map(p=>SAJU_PALACES[p].name),...(spouse?{touchesSpousePalace:true}:{}),...(hit.element?{element:hit.element}:{})});
 }
 return out;
}

export type SajuJudgementOptions={premium:boolean;today:string};

/** Deterministic judgement packet for one saju context. Returns null without a day pillar. */
export function buildSajuJudgement(context:DomainContext,{premium,today}:SajuJudgementOptions):Row|null{
 if(context.domain!=='saju')return null;
 const fact=(label:string)=>context.facts.find(f=>f.label===label)?.value as any;
 const pillars=fact('pillars') as Row|undefined;
 if(!pillars?.day)return null;
 const timeUnknown=!pillars.hour;
 const details=fact('pillarDetails')||{},byPillar=fact('tenGodsByPillar')||{},strength=fact('strengthHeuristic')||{},jong=fact('jong')||{};
 const season=fact('seasonalBalance')||{};
 const isStrong=typeof strength.isStrong==='boolean'?strength.isStrong:null,isJong=jong.isJong===true;
 const all=spots(byPillar,timeUnknown);
 const dayEl=details.day?.stemElement;
 const roots=ORDER.filter(p=>!(p==='hour'&&timeUnknown)&&(details[p]?.hiddenStems||[]).some((h:Row)=>h.element===dayEl)).map(p=>SAJU_PALACES[p].name);
 const monthHidden=(details.month?.hiddenStems||[]).map((h:Row)=>h.stem);
 const exposed=ORDER.filter(p=>p!=='month'&&p!=='day'&&!(p==='hour'&&timeUnknown)&&monthHidden.includes(details[p]?.heavenlyStem))
  .concat(monthHidden.includes(details.month?.heavenlyStem)?['month']:[]).map(p=>`${SAJU_PALACES[p as Pillar].name} ${details[p]?.heavenlyStem}`);
 const natal:Row={id:'N.structure',dayMaster:fact('dayMaster'),dayElement:dayEl,monthCommand:{branch:details.month?.earthlyBranch,mainTenGod:byPillar.month?.primaryHiddenTenGod},
  strength:{isStrong,score:strength.score,basis:'월령·통근·위치 가중 점수(오행 개수 아님)'},rootedIn:roots,monthHiddenExposed:exposed,
  climate:{type:season.type,moist:season.moistType,season:season.season},
  ...(premium?{usefulGod:fact('usefulGod'),jong:isJong?jong:{isJong:false}}:{})};
 const palaces=ORDER.filter(p=>!(p==='hour'&&timeUnknown)&&byPillar[p]).map(p=>{
  const row=byPillar[p];
  return {id:`G.${p}`,palace:SAJU_PALACES[p].name,pillar:row.pillar,stemMeaning:SAJU_PALACES[p].stem,branchMeaning:SAJU_PALACES[p].branch,
   surface:row.stemTenGod,branchMain:row.primaryHiddenTenGod,hidden:(row.hiddenStemTenGods||[]).map((h:Row)=>h.tenGod).filter((g:string,i:number,a:string[])=>!(i===0&&g===row.primaryHiddenTenGod))};
 });
 const patterns=gradePatterns(all,isStrong,isJong).filter(p=>p.grade!=='불성립');
 const year=Number(today.slice(0,4));
 const yearly=(Array.isArray(fact('yearlyLuck'))?fact('yearlyLuck'):[]).filter((r:Row)=>r.year===year||r.year===year+1);
 const monthly=(Array.isArray(fact('monthlyLuck'))?fact('monthlyLuck'):[]).filter((r:Row)=>[year,year+1].includes(Number(r.start?.year)));
 const major=fact('majorLuck');
 const cycles=Array.isArray(major?.cycles)?major.cycles:[];
 const current=major?.currentCycle,next=current?cycles.find((c:Row)=>c.index===current.index+1):undefined;
 const layered=[
  ...interactions(fact('natalInteractions'),'natal','',timeUnknown),
  ...(premium?[current,next].filter(Boolean).flatMap((c:Row)=>interactions(c.natalInteractions,'decade',`${c.startYear}-${c.endYear}`,timeUnknown)):[]),
  ...yearly.flatMap((r:Row)=>interactions(r.natalInteractions,'year',String(r.year),timeUnknown)),
  ...monthly.flatMap((r:Row)=>interactions(r.natalInteractions,'month',`${r.start.year}-${String(r.start.month).padStart(2,'0')}`,timeUnknown)),
 ];
 // 운의 판정은 기존 luckJudgement를 그대로 쓴다. 대운 층은 프리미엄에서만 남는다(ask 패킷 마스킹과 같은 경계).
 const selected=context.facts.filter(f=>['yearlyLuck','monthlyLuck',...(premium?['majorLuck']:[])].includes(f.label));
 const judged=sajuLuckJudgementFact(context,selected,premium)?.value as Row|undefined;
 const luck:Row={id:'L.flow'};
 if(judged){
  const {daeun,...rest}=judged;
  Object.assign(luck,rest,premium&&daeun?{decade:daeun}:{});
  if(Array.isArray(luck.years))luck.years=luck.years.filter((r:Row)=>[year,year+1].some(y=>String(r.label).startsWith(String(y))));
 }
 if(premium){
  const overlap=buildLuckOverlap(context.facts);
  if(overlap)luck.overlap={rule:overlap.rule,years:overlap.years.filter((r:Row)=>r.year===year||r.year===year+1).map(({majorLuckPillar,...r}:Row)=>({...r,decadePillar:majorLuckPillar}))};
 }
 // 신살은 정본(computeShinsal)에서 뽑고, 같은 글자 자리(궁위의 천간 또는 지지)에 걸린 성립 패턴·원국 합충이 있을 때만 남긴다.
 const anchors:Row[]=[...patterns.filter(p=>p.grade==='성립'),...layered.filter(i=>i.layer==='natal')];
 let canon:Row={hits:[]};
 try{canon=computeShinsal({pillars:{...pillars,hour:timeUnknown?null:pillars.hour},timeUnknown}) as Row;}catch{canon={hits:[]};}
 const shinsal=(canon.valid===false?[]:canon.hits||[]).filter((h:Row)=>ORDER.includes(h.pillar)).map((h:Row)=>{
  const palace=SAJU_PALACES[h.pillar as Pillar].name,spot=`${h.pillar}.${h.position==='stem'?'stem':'branch'}`;
  const supports=anchors.filter(a=>a.anchors.includes(spot)).map(a=>a.id).slice(0,3);
  return {id:`S.${h.ruleId}.${h.pillar}`,name:h.name,palace,polarity:h.polarity,supports,
   use:h.polarity==='good'?'도움을 받는 방식으로만 말한다':'주 판단의 결을 보태는 보조로만 말한다'};
 }).filter((s:Row)=>s.supports.length>0)
  .sort((a:Row,b:Row)=>Number(b.supports[0].startsWith('P.'))-Number(a.supports[0].startsWith('P.'))).slice(0,MAX_SHINSAL);
 return {version:SAJU_JUDGEMENT_VERSION,rule:SAJU_JUDGEMENT_RULE,timeUnknown,natal,palaces,patterns,interactions:layered,luck,shinsal};
}
