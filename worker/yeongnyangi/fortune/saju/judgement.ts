import {computeShinsal} from '../../../../lib/saju/natal-core/index.mjs';
import {gradeTenGodPatterns,TEN_GOD_PATTERN_NAMES} from '../../../../lib/saju/ten-god-patterns.mjs';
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
const MAX_SHINSAL=8;
const ORDER:Pillar[]=['year','month','day','hour'];
export const SAJU_PALACES:Record<Pillar,{name:string;stem:string;branch:string}>={
 year:{name:'년주',stem:'조상·집안 배경, 사회가 처음 보는 나',branch:'유년 환경과 뿌리'},
 month:{name:'월주',stem:'부모·형제, 사회 활동에 쓰는 재능',branch:'월령: 직장·일의 무대, 기질의 바탕'},
 day:{name:'일주',stem:'나 자신(일간)',branch:'배우자 자리, 가정과 속마음'},
 hour:{name:'시주',stem:'자녀·후배, 일의 결과',branch:'말년, 오래 남기는 것'},
};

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

/** 패턴 이름 전체. 본문 교정(question-tier-prose.ts)이 패킷에 없는 패턴 언급을 찾는 데 쓴다. */
export const SAJU_PATTERN_NAMES=TEN_GOD_PATTERN_NAMES;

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

// monthInteractions=false drops only the month-by-month clash/combine rows; the month verdicts in luck.months stay (2026-12-25).
export type SajuJudgementOptions={premium:boolean;today:string;monthInteractions?:boolean};

/** Deterministic judgement packet for one saju context. Returns null without a day pillar. */
export function buildSajuJudgement(context:DomainContext,{premium,today,monthInteractions=true}:SajuJudgementOptions):Row|null{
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
 const patterns=gradeTenGodPatterns(all,isStrong,isJong).filter(p=>p.grade!=='불성립');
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
  ...(monthInteractions?monthly:[]).flatMap((r:Row)=>interactions(r.natalInteractions,'month',`${r.start.year}-${String(r.start.month).padStart(2,'0')}`,timeUnknown)),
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
