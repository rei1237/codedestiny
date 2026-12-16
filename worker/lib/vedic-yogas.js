// 베다 품위 정밀화(물라트리코나)와 고전 요가의 성립 조건. 영냥이(worker/yeongnyangi/fortune/vedic/derived.ts)에서 옮겨 온 공용 모듈이다.
// jest·plain node 가 TS 없이 import 하므로 JS(ESM)로 둔다(선례: ziwei-derived-signals.js). 식과 문장은 옮기기 전과 같다.
// 🔴 엔진 출력(vedic-ai-chart.js)은 바꾸지 않는다. 요가는 성립 조건을 함께 싣고, 약해지면 partial, 상쇄되면 cancelled 로 적는다.
import { GRAHA_KO, SIGN_LORDS, SIGNS } from './vedic-derived-calculations.js';


const KENDRA=[1,4,7,10],DUSTHANA=[6,8,12];
const STARS=['Mars','Mercury','Jupiter','Venus','Saturn'];
const EXALTATION={Sun:'Aries',Moon:'Taurus',Mars:'Capricorn',Mercury:'Virgo',Jupiter:'Cancer',Venus:'Pisces',Saturn:'Libra'};
// BPHS 물라트리코나: [별자리, 시작 도수 이상, 끝 도수 미만]. 달·수성은 고양과 같은 별자리라 도수로 가른다.
const MOOLATRIKONA={Sun:['Leo',0,20],Moon:['Taurus',3,30],Mars:['Aries',0,12],Mercury:['Virgo',15,20],Jupiter:['Sagittarius',0,10],Venus:['Libra',0,15],Saturn:['Aquarius',0,20]};
const DIGNITY_KO={exalted:'높은 품위(고양)',moolatrikona:'물라트리코나 품위','own sign':'자기 별자리','friendly sign':'우호 별자리',neutral:'중립 별자리','enemy sign':'적대 별자리',debilitated:'낮은 품위(데빌리테이션)'};
const strong=(d)=>d==='exalted'||d==='moolatrikona'||d==='own sign';

const valid=(v)=>Array.isArray(v)?v.filter(p=>p&&typeof p==='object'):[];
const ko=(name)=>(GRAHA_KO)[name]||name;
const final=(word)=>{const c=word.trim().slice(-1).charCodeAt(0)-0xAC00;return c>=0&&c<11172?c%28:0;};
const iga=(w)=>`${w}${final(w)?'이':'가'}`;
const signIdx=(p)=>Number.isInteger(p?.signIndex)?p.signIndex:SIGNS.indexOf(p?.sign);
/** 같은 별자리를 0 으로 센 b 의 a 기준 칸(1~12). */
const fromSign=(a,b)=>((b-a+12)%12)+1;

/** 엔진 품위에 물라트리코나를 더한다. 달(황소 3도~)·수성(처녀 15~20도 물라트리코나, 20도~ 자기 별자리)은 도수로 고친다. */
export function refinedVedicDignity(p) {
 const name=String(p?.name??p?.nameEn??''),sign=String(p?.sign??p?.rashi??''),deg=Number(p?.degree??p?.degreeInRashi);
 const mt=MOOLATRIKONA[name];
 if(mt&&sign===mt[0]&&deg>=mt[1]&&deg<mt[2])return 'moolatrikona';
 if(name==='Mercury'&&sign==='Virgo'&&deg>=20)return 'own sign';
 return typeof p?.dignity==='string'?p.dignity:'';
}
/** planets·grahas 행의 dignity 를 정밀화한다. 다른 필드는 그대로 둔다. */
export const refineVedicRows=(rows)=>Array.isArray(rows)?rows.map(r=>r&&typeof r==='object'?{...r,dignity:refinedVedicDignity(r)}:r):rows;

const houseOf=(houses,n)=>houses.find(h=>Number(h.house)===n);
const lordOf=(houses,planets,n)=>planets.find(p=>p.name===houseOf(houses,n)?.lord);
const kendraFrom=(base,p)=>!!p&&base>=0&&KENDRA.includes(fromSign(base,signIdx(p)));

const MAHAPURUSHA={
 Mars:['Ruchaka Yoga','루차카 요가','추진력과 결단이 사회적 자리에서 드러나는 구조'],
 Mercury:['Bhadra Yoga','바드라 요가','말과 분석, 실무 감각이 자리를 만드는 구조'],
 Jupiter:['Hamsa Yoga','함사 요가','판단의 품격과 신뢰가 사람을 모으는 구조'],
 Venus:['Malavya Yoga','말라비아 요가','감각과 조화, 관계의 매력이 기회를 여는 구조'],
 Saturn:['Sasa Yoga','사사 요가','버티는 힘과 체계가 오래 가는 자리를 만드는 구조'],
};
const VIPARITA={
 6:['Harsha Yoga','하르샤 요가','경쟁과 무리를 견디는 힘이 커서 어려움을 이겨 내며 자리를 잡는 구조'],
 8:['Sarala Yoga','사랄라 요가','위기와 변화 앞에서 오래 버티며 끝내 정리해 내는 구조'],
 12:['Vimala Yoga','비말라 요가','쓸 곳과 놓아줄 곳을 가려 소모를 실속으로 바꾸는 구조'],
};

/**
 * 엔진이 보지 않는 고전 요가. 라그나가 없으면(출생 시각 없음) 하우스가 필요한 요가는 건너뛰고
 * 별자리만으로 판정되는 요가(부다디트야·케마드루마, 달 기준 니차 방가)만 본다.
 */
export function buildVedicYogas(planets,houses) {
 const ps=valid(planets).map((p)=>({...p,dignity:refinedVedicDignity(p)})),hs=valid(houses);
 const by=(n)=>ps.find(p=>p.name===n);
 const sun=by('Sun'),moon=by('Moon'),moonSign=signIdx(moon);
 const lagna=hs.length?SIGNS.indexOf(houseOf(hs,1)?.sign):-1;
 const yogas=[];
 // 1. 판차 마하푸루샤: 다섯 행성이 자기 별자리·고양·물라트리코나로 켄드라(1·4·7·10하우스)에 있다.
 if(lagna>=0)for(const name of STARS){
  const p=by(name);
  if(!p||!KENDRA.includes(Number(p.house))||!strong(p.dignity))continue;
  const [en,nameKo,meaning]=MAHAPURUSHA[name];
  const conditions=[`${iga(ko(name))} ${p.house}하우스(켄드라)에 있다`,`${iga(ko(name))} ${DIGNITY_KO[p.dignity]}에 있다`];
  if(p.combust)conditions.push(`${iga(ko(name))} 태양에 가까워 연소 — 힘이 약해져 부분 성립`);
  yogas.push({name:en,nameKo,planets:[name],meaning,status:p.combust?'partial':'full',conditions});
 }
 // 2. 부다디트야: 태양과 수성이 같은 별자리. 수성이 연소 범위면 부분 성립.
 const mercury=by('Mercury');
 if(sun&&mercury&&signIdx(sun)>=0&&signIdx(sun)===signIdx(mercury)){
  yogas.push({name:'Budhaditya Yoga',nameKo:'부다디트야 요가',planets:['Sun','Mercury'],
   meaning:'판단과 말이 또렷해 배움·기획·설명하는 일에서 이름이 나기 쉬운 구조',status:mercury.combust?'partial':'full',
   conditions:[`태양과 수성이 같은 별자리(${sun.signKo||sun.sign})에 있다`,mercury.combust?'수성이 태양에 너무 가까워 연소 — 부분 성립':'수성이 연소 범위 밖이다']});
 }
 // 3. 케마드루마: 달의 앞뒤 별자리(2·12번째)에 다섯 행성이 하나도 없다. 달과 같은 별자리·달의 켄드라에 행성이 있거나
 // 목성이 달을 보면 상쇄된다.
 if(moon&&moonSign>=0){
  const at=(offset)=>ps.filter(p=>STARS.includes(p.name)&&signIdx(p)===(moonSign+offset)%12);
  if(!at(1).length&&!at(11).length){
   const kendra=ps.filter(p=>STARS.includes(p.name)&&KENDRA.includes(fromSign(moonSign,signIdx(p))));
   const jupiter=by('Jupiter'),jupiterSees=!!jupiter&&[5,7,9].includes(fromSign(signIdx(jupiter),moonSign));
   const conditions=['달의 앞뒤 별자리에 화성·수성·목성·금성·토성이 하나도 없다'];
   if(kendra.length)conditions.push(`달의 켄드라(같은 별자리 포함)에 ${kendra.map(p=>ko(p.name)).join('·')} — 상쇄된다`);
   if(jupiterSees)conditions.push('목성이 달을 바라봐 상쇄된다');
   const cancelled=kendra.length>0||jupiterSees;
   yogas.push({name:'Kemadruma Yoga',nameKo:'케마드루마 요가',planets:['Moon'],
    meaning:'마음을 받쳐 줄 주변 기운이 비어 혼자 버티는 시기가 생기기 쉬운 구조 — 그런 때일수록 도움을 청하는 습관이 관리 포인트다',
    status:cancelled?'cancelled':'full',conditions});
  }
 }
 // 4. 비파리타 라자: 6·8·12하우스 주인이 6·8·12하우스에 있다. 그 주인이 1하우스도 다스리면 부분 성립.
 if(lagna>=0)for(const n of DUSTHANA){
  const lord=lordOf(hs,ps,n);
  if(!lord||!DUSTHANA.includes(Number(lord.house)))continue;
  const [en,nameKo,meaning]=VIPARITA[n];
  const alsoLagna=houseOf(hs,1)?.lord===lord.name;
  const conditions=[`${n}하우스 주인 ${iga(ko(lord.name))} ${lord.house}하우스에 있다`];
  if(alsoLagna)conditions.push(`${ko(lord.name)}은 1하우스 주인이기도 해 자기 기운도 함께 눌려 부분 성립`);
  yogas.push({name:en,nameKo,planets:[lord.name],meaning,status:alsoLagna?'partial':'full',conditions});
 }
 // 5. 니차 방가 라자: 낮은 품위의 행성에 대해, 그 별자리의 주인이나 그 별자리에서 고양되는 행성이 라그나나 달의 켄드라에 있다.
 const cancels=[];
 for(const p of ps.filter(p=>p.dignity==='debilitated'&&EXALTATION[p.name])){
  const sign=signIdx(p),dispositor=by(SIGN_LORDS[sign]);
  const exaltLord=by(Object.keys(EXALTATION).find(n=>EXALTATION[n]===SIGNS[sign])||'');
  const reasons=[];
  const where=p.signKo||SIGNS[sign];
  for(const [helper,role] of [[dispositor,`${where}의 주인`],[exaltLord,`${where}에서 고양되는 행성`]]){
   if(!helper||helper.name===p.name)continue;
   const fromLagna=lagna>=0&&KENDRA.includes(Number(helper.house)),fromMoon=kendraFrom(moonSign,helper)&&helper.name!=='Moon';
   if(fromLagna||fromMoon)reasons.push(`${role} ${iga(ko(helper.name))} ${fromLagna?'라그나':'달'}의 켄드라에 있다`);
  }
  if(reasons.length)cancels.push({planet:p.name,where,reasons});
 }
 if(cancels.length)yogas.push({name:'Neecha Bhanga Raja Yoga',nameKo:'니차 방가 라자 요가',planets:cancels.map(c=>c.planet),
  meaning:'약한 자리의 행성이 다른 행성의 도움으로 일어서는 구조 — 처음의 서툶이 나중의 강점이 되기 쉽다',status:'full',
  conditions:cancels.flatMap(c=>[`${iga(ko(c.planet))} 낮은 품위(${c.where})에 있다`,...c.reasons])});
 // 6. 라자: 켄드라 주인과 트리코나 주인이 같은 하우스에 있거나 별자리를 맞바꾼다. 한 행성이 켄드라·트리코나를 함께 다스리면 요가카라카.
 // 6·8·12하우스에서 맺히거나 연소된 행성이 끼면 부분 성립.
 if(lagna>=0){
  const kendraLords=[1,4,7,10].map(n=>({n,lord:houseOf(hs,n)?.lord })).filter(x=>x.lord);
  const trikonaLords=[1,5,9].map(n=>({n,lord:houseOf(hs,n)?.lord })).filter(x=>x.lord);
  const combos=[],seen=new Set ();
  for(const k of kendraLords)for(const t of trikonaLords){
   if(k.lord===t.lord){
    if(k.n===1||t.n===1)continue;
    const p=by(k.lord);if(!p)continue;
    // 요가카라카는 켄드라·트리코나에 낮은 품위 없이 앉을 때만 라자 요가로 센다(그렇지 않으면 차트 절반이 성립한다).
    const key=`karaka:${p.name}`;if(seen.has(key)||![1,4,5,7,9,10].includes(Number(p.house))||p.dignity==='debilitated')continue;seen.add(key);
    const weak=!!p.combust;
    combos.push({kind:'yogakaraka',planets:[p.name],houses:[k.n,t.n],weak,text:`${iga(ko(p.name))} ${k.n}하우스와 ${t.n}하우스를 함께 다스리는 요가카라카로 ${p.house}하우스에 있다${weak?' — 연소되어 부분 성립':''}`});
    continue;
   }
   const a=by(k.lord),b=by(t.lord);if(!a||!b)continue;
   const key=[a.name,b.name].sort().join('+');if(seen.has(key))continue;
   const together=a.house===b.house&&Number.isInteger(a.house);
   const exchange=SIGN_LORDS[signIdx(a)]===b.name&&SIGN_LORDS[signIdx(b)]===a.name;
   if(!together&&!exchange)continue;
   seen.add(key);
   const weak=(together&&DUSTHANA.includes(Number(a.house)))||!!a.combust||!!b.combust;
   const how=together?`${a.house}하우스에 함께 있다`:'서로의 별자리를 맞바꾼다';
   combos.push({kind:together?'conjunction':'exchange',planets:[a.name,b.name],houses:[k.n,t.n],weak,
    text:`${k.n}하우스 주인 ${ko(a.name)}과 ${t.n}하우스 주인 ${iga(ko(b.name))} ${how}${weak?' — 약해지는 조건이 있어 부분 성립':''}`});
  }
  if(combos.length)yogas.push({name:'Raja Yoga',nameKo:'라자 요가',planets:[...new Set(combos.flatMap(c=>c.planets))],
   meaning:'방향(켄드라)과 복(트리코나)을 다스리는 행성이 이어져 역할과 인정이 따라오기 쉬운 구조',
   status:combos.some(c=>!c.weak)?'full':'partial',
   combinations:combos.map(({text:_t,...c})=>c),conditions:combos.map(c=>c.text)});
 }
 return yogas;
}

// 건강 근거(derived.ts buildVedicHealthBasis)가 함께 쓰는 도구.
export const vedicShared=Object.freeze({DUSTHANA,DIGNITY_KO,strong,valid,ko,iga,houseOf,lordOf});
