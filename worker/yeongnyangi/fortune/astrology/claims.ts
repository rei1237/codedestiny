import type {ChapterBody} from '../book-contracts';
import {mapChapterProse,refitParticle} from '../speech-register';

// Principle 17, the same shape as ziwei/claims.ts: an aspect claim the calculated chart contradicts is rewritten to the
// engine's aspect, or its sentence is dropped, never regenerated. Korean natal prose only.
// Live 2026-12-15 (5·점성): '금성과 화성이 마주 보고 있으면서 목성과 긴장각을 이루고 있기 때문에' — the chart holds Venus–Mars
// opposition (true) with Venus–Jupiter trine and Mars–Jupiter sextile, so the second claim must read 조화각.
// Skipped on purpose: transits, partners and synastry, hypotheticals, 'A와 B의 배치 및 긴장각', '행성 간의 긴장각' and any
// aspect word without two named planets. An aspect word that fits ANY named pair is left alone.
type Kind='conjunction'|'sextile'|'square'|'trine'|'opposition';
export type AstrologyAspect={p1?:string;p2?:string;type?:string};
const PLANET:Record<string,string>={태양:'Sun',수성:'Mercury',금성:'Venus',화성:'Mars',목성:'Jupiter',토성:'Saturn',천왕성:'Uranus',해왕성:'Neptune',명왕성:'Pluto',달:'Moon'};
// '이번 달·한 달·달라진' are not the Moon.
const PLANETS=()=>/(태양|천왕성|해왕성|명왕성|수성|금성|화성|목성|토성)|(?<![가-힣])(?<!(?:이번|지난|다음|한|두|세|네|몇|매|첫|그|반|여러|\d)\s*)(달)(?=(?:과|와|이|은|을|의|에|도|만|·|,|\s|$))/gu;
const KINDS:Kind[]=['conjunction','sextile','square','trine','opposition'];
type Style='noun'|'loan'|'degree'|'opposite'|'joined';
const WORDS:{word:string;kinds:Kind[];style:Style}[]=[
 {word:'긴장각',kinds:['square','opposition'],style:'noun'},{word:'조화각',kinds:['trine','sextile'],style:'noun'},{word:'대립각',kinds:['opposition'],style:'noun'},
 {word:'스퀘어',kinds:['square'],style:'loan'},{word:'트라인',kinds:['trine'],style:'loan'},{word:'섹스타일',kinds:['sextile'],style:'loan'},{word:'오포지션',kinds:['opposition'],style:'loan'},{word:'컨정션',kinds:['conjunction'],style:'loan'},
 {word:'180도',kinds:['opposition'],style:'degree'},{word:'120도',kinds:['trine'],style:'degree'},{word:'90도',kinds:['square'],style:'degree'},{word:'60도',kinds:['sextile'],style:'degree'},
];
const NOUN:Record<Kind,string>={conjunction:'합',sextile:'조화각',trine:'조화각',square:'긴장각',opposition:'대립각'};
const LOAN:Record<Kind,string>={conjunction:'컨정션',sextile:'섹스타일',trine:'트라인',square:'스퀘어',opposition:'오포지션'};
const DEGREE:Record<Kind,string>={conjunction:'0도',sextile:'60도',trine:'120도',square:'90도',opposition:'180도'};
const CLAIM=()=>/(긴장각|조화각|대립각|스퀘어|트라인|섹스타일|오포지션|컨정션|(?<!\d)(?:180|120|90|60)도)(으로|로|이라|라|이|가|은|는|을|를|과|와)?|(마주\s*보|마주\s*본|마주\s*봐)|(겹쳐\s*있|겹친|겹쳐서|겹쳐져\s*있|합을\s*이루)/gu;
// Another chart, the moving sky or a supposition: the natal table does not speak about these.
const OTHER_FRAME=/상대|파트너|궁합|두\s*사람|서로의\s*차트|시나스트리|트랜[짓싯]|지금\s*하늘|올해\s*하늘|운행|만약|만일|가령/u;
const LOOSE=/배치\s*(?:및|와)|여러\s*행성|행성\s*(?:간|사이|들)/u;
// A new clause names its own pair; one planet alone takes the subject of the clause before ('A와 B가 …면서 C와 …').
const CLAUSE=/(?:면서|지만|는데|은데|인데|반면|으며|하며|이며|고\s*있고|있고|이고|하고),?\s+/gu;
const HARD_READING=/부딪|충돌|갈등|긴장(?!각)|압박|어긋|답답|버겁|버거|팽팽|흔들리|예민/u,SOFT_READING=/편안|편하|조화롭|순조|자연스럽|부드럽|수월|매끄|잘\s*어울/u;
const hard=(kind:Kind)=>kind==='square'||kind==='opposition',soft=(kind:Kind)=>kind==='trine'||kind==='sextile';
const pairKey=(a:string,b:string)=>[a,b].sort().join('-');

export function aspectTable(aspects:unknown):Map<string,Kind>{
 const table=new Map<string,Kind>();
 for(const row of Array.isArray(aspects)?aspects as AstrologyAspect[]:[]){
  const kind=String(row?.type||'').toLowerCase() as Kind;
  if(row?.p1&&row?.p2&&KINDS.includes(kind)&&!table.has(pairKey(row.p1,row.p2)))table.set(pairKey(row.p1,row.p2),kind);
 }
 return table;
}
const PROMPT_PLANET=Object.fromEntries(Object.entries(PLANET).map(([korean,english])=>[english,korean]));
const PROMPT_KIND:Record<Kind,string>={conjunction:'합(겹침, 0도)',sextile:'조화각(섹스타일, 60도)',trine:'조화각(트라인, 120도)',square:'긴장각(스퀘어, 90도)',opposition:'대립각(오포지션, 180도)'};
/** The stored aspect rows as the prompt shows them to a marked chapter: the two planets and the aspect by their Korean names. */
export const aspectPromptRows=(aspects:unknown):unknown=>Array.isArray(aspects)?aspects.map(row=>!row||typeof row!=='object'?row:{...row,
 p1:PROMPT_PLANET[row.p1]||row.p1,p2:PROMPT_PLANET[row.p2]||row.p2,type:PROMPT_KIND[String(row.type||'').toLowerCase() as Kind]||row.type}):aspects;
export const ASTROLOGY_ASPECT_CONTRACT='행성 사이의 각은 aspects에 적힌 두 행성의 관계만 그 이름 그대로 말한다. 조화각은 서로 돕는 흐름, 긴장각과 대립각은 부딪치며 조율을 배우는 흐름으로 읽고 이름을 바꿔 부르지 않는다. 목록에 없는 두 행성에는 각을 만들지 않는다. 출생 차트는 기간을 계산하지 않으므로 "앞으로 1년 동안"처럼 길이를 정해 전망하지 않고 "지금부터"라고 말한다.';
type Change={at:number;length:number;text:string};
function oppositeVerb(sentence:string,at:number,kind:Kind):Change|null{
 const noun=NOUN[kind],object=`${noun}을`;
 const rows:[RegExp,string][]=[[/^마주\s*보고\s*있/u,`${object} 이루고 있`],[/^마주\s*보는/u,`${object} 이루는`],[/^마주\s*보면서/u,`${object} 이루면서`],[/^마주\s*보며/u,`${object} 이루며`],
  [/^마주\s*보고/u,`${object} 이루고`],[/^마주\s*본다/u,`${object} 이룬다`],[/^마주\s*본/u,`${object} 이룬`],[/^마주\s*보기/u,`${object} 이루기`],[/^마주\s*봐/u,`${object} 이뤄`]];
 const rest=sentence.slice(at);
 for(const [re,text] of rows){const hit=re.exec(rest);if(hit)return {at,length:hit[0].length,text};}
 return null;
}
function joinedVerb(sentence:string,at:number,kind:Kind):Change|null{
 const noun=NOUN[kind],object=`${noun}을`;
 const rows:[RegExp,string][]=[[/^겹쳐(?:져)?\s*있/u,`${object} 이루고 있`],[/^겹친/u,`${object} 이룬`],[/^겹쳐서/u,`${object} 이뤄서`],[/^합을\s*이루/u,`${object} 이루`]];
 const rest=sentence.slice(at);
 for(const [re,text] of rows){const hit=re.exec(rest);if(hit)return {at,length:hit[0].length,text};}
 return null;
}

/** Corrects natal aspect claims against the calculated aspect list. Never empties a field; unresolved claims stay as written and are counted. */
export function correctAstrologyClaims(body:ChapterBody,aspects:unknown,locale='ko'):{body:ChapterBody;replaced:number;dropped:number;unresolved:number}{
 const none={body,replaced:0,dropped:0,unresolved:0};
 const table=aspectTable(aspects);
 if(locale!=='ko'||!table.size)return none;
 let replaced=0,dropped=0,unresolved=0;
 const review=(sentence:string):{text:string;drop:boolean;changes:number}=>{
  const keep={text:sentence,drop:false,changes:0};
  if(OTHER_FRAME.test(sentence))return keep;
  const planets=[...sentence.matchAll(PLANETS())].map(m=>({id:PLANET[m[1]||m[2]],at:m.index!,end:m.index!+m[0].length}));
  if(planets.length<2)return keep;
  const starts=[0,...[...sentence.matchAll(CLAUSE)].map(m=>m.index!+m[0].length)];
  const claims=[...sentence.matchAll(CLAIM())];
  const changes:Change[]=[];let subject:string[]=[],dropReason=false,seenClaims=0;
  let clauseOf=-1;
  for(const claim of claims){
   const at=claim.index!,start=starts.filter(index=>index<=at).pop()!;
   // Planets of the previous clause are the subject this clause may inherit.
   if(start!==clauseOf){
    const before=planets.filter(p=>p.at<start);const previousStart=starts.filter(index=>index<start).pop()??0;
    const inherited=before.filter(p=>p.at>=previousStart).map(p=>p.id);
    subject=inherited.length?inherited:subject;clauseOf=start;
   }
   const own=planets.filter(p=>p.at>=start&&p.end<=at),last=own.at(-1);
   const verb=Boolean(claim[3]||claim[4]);
   if(!last||at-last.end>(verb?12:24)||LOOSE.test(sentence.slice(Math.max(0,own[0].at),at)))continue;
   const named=[...new Set(own.map(p=>p.id))];
   const pairs=named.length>=2?named.flatMap((a,i)=>named.slice(i+1).map(b=>[a,b])):[...new Set(subject)].filter(id=>id!==named[0]).map(id=>[id,named[0]]);
   if(!pairs.length)continue;
   seenClaims++;
   const row=WORDS.find(item=>item.word===claim[1]);
   const kinds:Kind[]=row?row.kinds:claim[3]?['opposition']:['conjunction'];
   const found=pairs.map(([a,b])=>table.get(pairKey(a,b)));
   if(found.some(kind=>kind&&kinds.includes(kind)))continue;
   // '마주 보는 긴장각' names one relation twice: the longer phrase is judged once, on its noun.
   const actual=found.filter((kind):kind is Kind=>Boolean(kind));
   if(!actual.length){dropReason=true;continue;}
   const last2=pairs.length>1?table.get(pairKey(pairs.at(-1)![0],pairs.at(-1)![1])):undefined;
   const kind=last2||actual[0];
   const flipped=kinds.every(hard)&&soft(kind)&&HARD_READING.test(sentence)||kinds.every(soft)&&hard(kind)&&SOFT_READING.test(sentence);
   if(flipped&&claims.length===1){dropReason=true;}
   let change:Change|null=null;
   if(claim[1]){
    const word=row!.style==='loan'?LOAN[kind]:row!.style==='degree'?DEGREE[kind]:NOUN[kind];
    change={at,length:claim[0].length,text:word+refitParticle(claim[2],word)};
   }else change=claim[3]?oppositeVerb(sentence,at,kind):joinedVerb(sentence,at,kind);
   if(change)changes.push(change);else dropReason=true;
  }
  if(!seenClaims||!changes.length&&!dropReason)return keep;
  let text=sentence;
  for(const change of [...changes].sort((a,b)=>b.at-a.at))text=text.slice(0,change.at)+change.text+text.slice(change.at+change.length);
  return {text,drop:dropReason,changes:changes.length};
 };
 const out=mapChapterProse(body,text=>{
  const parts=text.split(/(?<=[.!?。？！])(?=\s)/u),rows=parts.map(review);
  if(!rows.some(row=>row.drop||row.changes))return text;
  // Prefer removing a sentence whose reading rests on the wrong aspect; a field with nothing else keeps it, corrected.
  const left=rows.filter(row=>!row.drop).map(row=>row.text).join('').trim();
  if(left){
   dropped+=rows.filter(row=>row.drop).length;replaced+=rows.filter(row=>!row.drop).reduce((sum,row)=>sum+row.changes,0);
   return rows.filter(row=>!row.drop).map(row=>row.text).join('').replace(/^\s+/u,'').trim();
  }
  const changes=rows.reduce((sum,row)=>sum+row.changes,0);
  replaced+=changes;unresolved+=rows.filter(row=>row.drop&&!row.changes).length;
  return changes?rows.map(row=>row.text).join('').trim():text;
 });
 return replaced||dropped||unresolved?{body:out,replaced,dropped,unresolved}:none;
}

const NO_TIMING=new Set(['astrology','sukuyo']);
const OPEN_PERIOD=/앞으로\s*(?:약\s*)?(\d+|한|두|세|석|반|일|몇)\s*(년|해|개월|달)\s*(?:동안|간)(에는|에는|은|에|의)?\s*/gu;
/**
 * A natal chart or a birth mansion has no calculated period, so '앞으로 1년 동안은 …' claims a timing the engine never gave.
 * The phrase becomes '지금부터는'; the reader's own period (the same number and unit in the question) is left as asked.
 */
export function correctOpenPeriods(body:ChapterBody,domains:string[],question='',locale='ko'):{body:ChapterBody;count:number}{
 if(locale!=='ko'||!domains.length||!domains.every(domain=>NO_TIMING.has(domain)))return {body,count:0};
 const asked=question.replace(/\s+/g,'');
 let count=0;
 const out=mapChapterProse(body,(text,field)=>field==='timing'?text:text.replace(OPEN_PERIOD,(whole,n:string,unit:string,particle:string|undefined)=>{
  if(asked.includes(`${n}${unit}`))return whole;
  count++;return particle==='의'?'지금부터의 ':particle?'지금부터는 ':'지금부터 ';
 }));
 return {body:count?out:body,count};
}
