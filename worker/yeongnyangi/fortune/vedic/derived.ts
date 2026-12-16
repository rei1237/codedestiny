/**
 * 베다(조티샤) 파생 근거 — 품위 정밀화(물라트리코나), 고전 요가의 성립 조건, 건강(1·6·8·12하우스 주인).
 *
 * 🔴 엔진 출력(worker/lib/vedic-ai-chart.js)은 바꾸지 않는다. 영냥이 저장 context 에서만 다듬고 더한다.
 * 🔴 결정적이다. 요가는 성립 조건을 함께 싣고, 힘이 약해지는 조건이 있으면 부분 성립(partial),
 *    상쇄 조건이 있으면 상쇄(cancelled)로 적는다. 조건이 없으면 싣지 않는다.
 * 🔴 요가는 기존 yogas 사실에 덧붙여 단계 필터(PREMIUM_LABEL·PREMIUM_KEY)로 참치에만 남는다.
 * 🔴 건강은 의학 판단이 아니다. 질병명 없이 생활 리듬·컨디션 관리의 조건으로만 쓰고 고지문을 싣는다. 수명은 다루지 않는다.
 */
import {refinedVedicDignity,vedicShared} from '../../../lib/vedic-yogas.js';

/** 품위 정밀화와 고전 요가는 공용 모듈 worker/lib/vedic-yogas.js 에 있고 여기는 재수출만 한다. */
export {refinedVedicDignity,refineVedicRows,buildVedicYogas} from '../../../lib/vedic-yogas.js';

export const VEDIC_DERIVED_VERSION='vedic-derived-20261004-v1';
export const VEDIC_HEALTH_DISCLAIMER='베다 차트의 1·6·8·12하우스와 그 주인으로 생활 리듬과 컨디션 흐름을 살핀 운세 콘텐츠입니다. 의학적 진단이나 치료를 대체하지 않으며, 실제 건강 문제가 있거나 지속적인 통증·불편감이 있다면 반드시 전문 의료진과 상담하세요.';
/** 파생 요가 이름 → 원장 slug. 엔진 요가의 slug 는 reading-v7-ledger.ts YOGA_SLUGS 가 가진다. */
export const VEDIC_YOGA_SLUGS:Record<string,string>={
 'Ruchaka Yoga':'ruchaka','Bhadra Yoga':'bhadra','Hamsa Yoga':'hamsa','Malavya Yoga':'malavya','Sasa Yoga':'sasa',
 'Budhaditya Yoga':'budhaditya','Kemadruma Yoga':'kemadruma','Harsha Yoga':'harsha','Sarala Yoga':'sarala','Vimala Yoga':'vimala',
 'Neecha Bhanga Raja Yoga':'neechaBhanga','Raja Yoga':'raja',
};

type O=Record<string,any>;
const {DUSTHANA,DIGNITY_KO,strong,valid,ko,iga,houseOf,lordOf}=vedicShared as {DUSTHANA:number[];DIGNITY_KO:Record<string,string>;strong:(d:string)=>boolean;valid:(v:unknown)=>O[];ko:(name:string)=>string;iga:(w:string)=>string;houseOf:(houses:O[],n:number)=>O|undefined;lordOf:(houses:O[],planets:O[],n:number)=>O|undefined};

const ROLE:Record<number,string>={1:'기본 체력과 회복력',6:'일상의 무리와 회복 습관',8:'오래 쌓이는 피로와 회복 속도',12:'잠과 쉼, 소모'};
const PULL:Record<number,string>={6:'일·경쟁·잡무',8:'오래 쌓이는 긴장',12:'소모와 늦은 생활'};
const MALEFIC=['Sun','Mars','Saturn','Rahu','Ketu'];
const TEMPER:Record<string,string>={Sun:'몸을 달구는 과열',Mars:'열이 오르고 페이스가 급해지는 경향',Saturn:'몸이 굳고 회복이 느린 경향',Rahu:'생활 리듬이 불규칙해지는 경향',Ketu:'몸의 신호에 예민했다 무심했다 하는 기복'};

/** 1·6·8·12하우스 주인의 자리·품위·연소, 그 하우스의 흉성, 달의 밝기로 생활 리듬과 컨디션 관리의 조건을 적는다. */
export function buildVedicHealthBasis(planets:unknown,houses:unknown):O{
 const ps=valid(planets).map((p):O=>({...p,dignity:refinedVedicDignity(p)})),hs=valid(houses);
 const by=(n:string)=>ps.find(p=>p.name===n);
 const links:string[]=[];
 const lords=hs.length?[1,6,8,12].map(n=>{
  const lord=lordOf(hs,ps,n);
  return {house:n,role:ROLE[n],lord:houseOf(hs,n)?.lord??null,placedHouse:lord?.house??null,sign:lord?.sign??null,
   dignity:lord?.dignity??'',combust:!!lord?.combust,retrograde:!!lord?.retrograde};
 }):[];
 for(const row of lords){
  const name=ko(String(row.lord||'')),at=Number(row.placedHouse);
  if(!row.lord||!at)continue;
  if(row.house===1){
   if(strong(row.dignity))links.push(`1하우스 주인 ${iga(name)} ${DIGNITY_KO[row.dignity]}에 있다 — 기본 체력과 회복력이 받쳐 주는 조건이다.`);
   if(row.dignity==='debilitated')links.push(`1하우스 주인 ${iga(name)} ${DIGNITY_KO.debilitated}에 있다 — 컨디션이 한번 무너지면 회복에 시간이 걸리기 쉬워 생활 리듬을 먼저 지킨다.`);
   if(DUSTHANA.includes(at))links.push(`1하우스 주인 ${iga(name)} ${at}하우스에 있다 — ${PULL[at]} 쪽으로 기운이 끌려가기 쉬운 조건이다.`);
   if(row.combust)links.push(`1하우스 주인 ${iga(name)} 태양에 가려 연소된다 — 무리를 늦게 알아차리기 쉬우니 피로 신호를 미리 정해 둔다.`);
   continue;
  }
  if(at===1)links.push(`${row.house}하우스 주인 ${iga(name)} 1하우스에 있다 — ${{6:'일상의 무리가 곧바로 몸의 컨디션으로 드러나는',8:'피로가 오래 쌓였다가 한꺼번에 드러나기 쉬운',12:'잠과 쉼이 모자라면 바로 기운이 빠지는'}[row.house as 6|8|12]} 조건이다.`);
  else if(DUSTHANA.includes(at))links.push(`${row.house}하우스 주인 ${iga(name)} ${at}하우스에 있다 — ${{6:'무리와 경쟁을 견디는 힘(하르샤 조건)이 있어 회복 습관만 지키면 버티는 힘이 크다',8:'긴장을 오래 끌지 않고 정리하는 힘(사랄라 조건)이 있다',12:'소모를 줄이고 쉼을 실속 있게 쓰는 힘(비말라 조건)이 있다'}[row.house as 6|8|12]}.`);
 }
 const occupants=hs.length?[1,6,8,12].map(n=>({house:n,planets:ps.filter(p=>Number(p.house)===n).map(p=>p.name as string)})).filter(o=>o.planets.length):[];
 for(const {house,planets:names} of occupants){
  const malefics=names.filter(n=>MALEFIC.includes(n));
  if(house===6&&malefics.length)links.push(`6하우스의 ${malefics.map(ko).join('·')} — 일상의 무리를 이겨 내는 힘(우파차야)이다.`);
  if(house===1)for(const n of malefics)links.push(`1하우스에 ${ko(n)} — ${TEMPER[n]}이 있어 페이스 조절이 관리 포인트다.`);
  if(house===1&&names.includes('Jupiter'))links.push('1하우스에 목성 — 회복력을 받쳐 주는 조건이다.');
  if(house===8&&malefics.length)links.push(`8하우스에 ${malefics.map(ko).join('·')} — 긴장이 몸에 오래 남는 조건이라 푸는 시간을 따로 둔다.`);
  if(house===12&&malefics.length)links.push(`12하우스에 ${malefics.map(ko).join('·')} — 잠과 쉼이 소모되기 쉬운 조건이다.`);
 }
 const sun=by('Sun'),moon=by('Moon');
 let moonRow:O|null=null;
 if(moon){
  const elongation=Number.isFinite(Number(moon.longitude))&&Number.isFinite(Number(sun?.longitude))?((Number(moon.longitude)-Number(sun!.longitude))%360+360)%360:null;
  const phase=elongation==null?null:elongation<180?'waxing':'waning';
  const dark=elongation!=null&&Math.min(elongation,360-elongation)<72;
  moonRow={sign:moon.sign??null,house:moon.house??null,dignity:moon.dignity,phase,dark};
  const weakSpot=moon.dignity==='debilitated'?DIGNITY_KO.debilitated:DUSTHANA.includes(Number(moon.house))?`${moon.house}하우스`:'';
  if(weakSpot)links.push(`달이 ${weakSpot}에 있다 — 감정의 피로가 몸으로 번지기 쉬워 수면 리듬이 관리 포인트다.`);
  if(dark)links.push('달이 태양에 가까운 어두운 달이다 — 마음의 기운이 쉽게 가라앉아 쉼의 리듬을 일정하게 둔다.');
  else if(strong(moon.dignity)&&elongation!=null)links.push(`달이 ${DIGNITY_KO[moon.dignity]}에 있는 밝은 달이다 — 마음의 회복력이 몸을 받쳐 주는 조건이다.`);
 }
 if(!links.length)links.push(hs.length?'1·6·8·12하우스 주인과 그 자리에 두드러진 연결이 없다 — 건강은 6하우스의 기본 결로만 읽는다.':'두드러진 연결이 없다 — 건강은 달의 기본 결로만 읽는다.');
 return {
  version:VEDIC_DERIVED_VERSION,lords,occupants,moon:moonRow,links,
  rule:'1·6·8·12하우스 주인의 자리·품위·연소와 그 하우스에 든 행성, 달의 밝기로 생활 리듬과 컨디션 관리의 조건만 읽는다. 진단하지 않는다.',
  ...(hs.length?{}:{limitation:'출생 시각을 몰라 라그나와 하우스 주인을 정할 수 없다 — 건강은 달의 상태로만 읽는다.'}),
  disclaimer:VEDIC_HEALTH_DISCLAIMER,
 };
}
