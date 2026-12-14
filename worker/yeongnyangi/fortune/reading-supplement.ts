import type {ChapterBody,ChapterSpec} from './book-contracts';
import {savedTarotConsultation} from './tarot/consultation-prompt';

/**
 * 2026-12-15 consultation-voice 2.1e (docs/context/consultation-voice.md 2·4항, 감사 문서 3.10): two deterministic
 * supplements that run after every other correction instead of asking the model again (principle 17).
 * - A Korean tarot position block shorter than TAROT_POSITION_MIN_CHARS gets sentences built from its stored card:
 *   name, orientation, keywords and the position's own question. The scorer's per-card floor is the same 150 chars.
 * - The opening temperament chapter that cites no engine fact of its system gets one sentence of those facts
 *   (사주 일간·월령, 자미 명궁 주성, 숙요 본명숙, 베다 라그나, 서양 점성술 태양·달·상승점).
 * Only stored calculation values are quoted, in 영냥이's voice (반말, or 해요체 for honorific and persona orders).
 * Both are idempotent: a second pass finds the length or the fact and adds nothing. Only chapters of a manifest prepared
 * after this version carry the marker (withReadingSupplement), so stored and in-progress books are generated as before.
 */
export const READING_SUPPLEMENT_VERSION='reading-supplement-20261215';
export const TAROT_POSITION_MIN_CHARS=150;
/** Called only while preparing a new Korean order (not spirit or a mode). Returns a new manifest; the input is not mutated. */
export function withReadingSupplement(manifest:ChapterSpec[]):ChapterSpec[]{
 if(!manifest.length||manifest.some(chapter=>chapter.supplementVersion))return manifest;
 return manifest.map(chapter=>({...chapter,supplementVersion:READING_SUPPLEMENT_VERSION}));
}

type SupplementInput={locale?:string;chapter:ChapterSpec;analysis:any;persona?:string;voiceStyle?:string};
const compact=(text:string)=>text.replace(/\s+/g,'');
const DIGIT_BATCHIM='0136780';
/** Final consonant of the word's last syllable: 0 none, 8 ㄹ, other >0, -1 unknown. */
function finalConsonant(word:string){
 const last=word.replace(/\([^)]*\)$/u,'').trim().slice(-1);
 const code=last.charCodeAt(0);
 if(code>=0xac00&&code<=0xd7a3)return (code-0xac00)%28;
 if(/\d/.test(last))return DIGIT_BATCHIM.includes(last)?1:0;
 return -1;
}
const has=(word:string)=>finalConsonant(word)!==0;
const topic=(word:string)=>has(word)?'은':'는';
const subject=(word:string)=>has(word)?'이':'가';
const object=(word:string)=>has(word)?'을':'를';
const copula=(word:string,polite:boolean)=>polite?(has(word)?'이에요':'예요'):(has(word)?'이야':'야');
const polite=(input:SupplementInput)=>input.voiceStyle==='honorific'||Boolean(input.persona);
const plainKorean=(input:SupplementInput)=>Boolean(input.chapter.supplementVersion)&&(input.locale||'ko')==='ko'&&!input.analysis?.consultation?.spirit&&!input.analysis?.consultation?.questionSky;

// ── Tarot positions ──────────────────────────────────────────────────────
function positionLines(card:any,text:string,soft:boolean):string[]{
 const name=String(card.name||''),label=String(card.positionLabel||''),dir=card.orientation==='reversed'?'역방향':'정방향';
 const keywords=(Array.isArray(card.meaning?.keywords)?card.meaning.keywords:[]).map(String).filter(Boolean).slice(0,3);
 const lines:string[]=[];
 if(!text.includes(name)||!text.includes(label))lines.push(`${label} 자리에는 ${name} ${dir}이 놓였${soft?'어요':'어'}.`);
 if(keywords.length)lines.push(`${name} ${dir}이 이 자리에서 건네는 열쇠말은 ${keywords.join('·')}${copula(keywords.at(-1)!,soft)}.`);
 // Every line names its own position or card, so two cards' lines never read as near copies (reading-restatement.ts).
 const question=String(card.positionQuestion||'').trim();
 if(question&&keywords[0])lines.push(`${label} 자리가 묻는 '${question}'에 비춰 보면, 지금은 ${keywords[0]}${subject(keywords[0])} 가장 먼저 눈여겨볼 대목${copula('대목',soft)}.`);
 if(keywords.length)lines.push(`${label} 자리의 ${name}${topic(name)} ${keywords.at(-1)}${object(keywords.at(-1)!)} 어떻게 다루느냐가 다음 걸음을 정한다고 말${soft?'해요':'해'}.`);
 lines.push(`${label} 자리의 ${name}${topic(name)} 앞뒤 카드와 함께 읽을 때 뜻이 더 또렷해${soft?'져요':'져'}.`);
 return lines;
}
/** Lengthens each stored-card position block of a Korean tarot chapter to TAROT_POSITION_MIN_CHARS. */
export function supplementTarotPositions(body:ChapterBody,input:SupplementInput):{body:ChapterBody;supplemented:number}{
 const context=input.analysis?.contexts?.tarot;
 if(!plainKorean(input)||!context||!Array.isArray(body.blocks))return {body,supplemented:0};
 const evidence=savedTarotConsultation(context) as any;
 const cards:any[]=Array.isArray(evidence?.cards)?evidence.cards:[];
 const sections=input.chapter.sections||[];
 if(!cards.length||!sections.some(section=>cards.some(card=>card.positionLabel===section.title)))return {body,supplemented:0};
 let supplemented=0;
 const blocks=body.blocks.map(block=>{
  const title=sections.find(section=>section.id===block.id)?.title;
  const card=title?cards.find(row=>row.positionLabel===title):undefined;
  const paragraphs=Array.isArray(block.paragraphs)?block.paragraphs.filter((p):p is string=>typeof p==='string'):[];
  if(!card||!paragraphs.length)return block;
  const text=paragraphs.join(' ');
  let extra='';
  for(const line of positionLines(card,text,polite(input))){
   if(compact(text+extra).length>=TAROT_POSITION_MIN_CHARS)break;
   extra+=(extra?' ':'')+line;
  }
  if(!extra)return block;
  supplemented++;
  const out=[...block.paragraphs];
  out[out.length-1]=`${String(out[out.length-1]).trim()} ${extra}`;
  return {...block,paragraphs:out};
 });
 return supplemented?{body:{...body,blocks},supplemented}:{body,supplemented:0};
}

// ── Temperament facts ────────────────────────────────────────────────────
const STEM_KO:Record<string,string>={甲:'갑',乙:'을',丙:'병',丁:'정',戊:'무',己:'기',庚:'경',辛:'신',壬:'임',癸:'계'};
const BRANCH_KO:Record<string,string>={子:'자',丑:'축',寅:'인',卯:'묘',辰:'진',巳:'사',午:'오',未:'미',申:'신',酉:'유',戌:'술',亥:'해'};
const ELEMENT_HAN:Record<string,string>={목:'木',화:'火',토:'土',금:'金',수:'水'};
const factValue=(context:any,label:string)=>(context?.facts||[]).find((fact:any)=>fact?.label===label)?.value;
type FactLine={cited:(text:string)=>boolean;line:string};
function sajuLine(context:any,soft:boolean):FactLine|undefined{
 const details=factValue(context,'pillarDetails'),pillars=factValue(context,'pillars');
 const stem=String(details?.day?.heavenlyStem||factValue(context,'dayMaster')||'');
 const element=String(details?.day?.stemElement||'');
 if(!STEM_KO[stem])return undefined;
 const ko=`${STEM_KO[stem]}${ELEMENT_HAN[element]?element:''}`,han=`${stem}${ELEMENT_HAN[element]||''}`;
 const branch=String(details?.month?.earthlyBranch||String(pillars?.month||'').slice(1));
 const month=BRANCH_KO[branch]?`${BRANCH_KO[branch]}월(${branch}月)`:'';
 const day=`${ko}(${han})`;
 return {cited:text=>[ko.length>1?ko:'',han.length>1?han:'',`(${stem})`].some(token=>token&&text.includes(token))||(text.includes('일간')&&text.includes(stem)),
  line:`${soft?'':'네 '}원국의 중심인 일간은 ${day}${month?`이고, 태어난 달의 기운인 월령은 ${month}${copula(month,soft)}`:copula(day,soft)}.`};
}
function ziweiLine(context:any,soft:boolean):FactLine|undefined{
 const palaces=factValue(context,'palaces');
 const stars:string[]=(Array.isArray(palaces)?palaces.find((p:any)=>p?.name==='명궁')?.mainStars:[])?.map(String).filter(Boolean)||[];
 if(!stars.length)return undefined;
 return {cited:text=>stars.some(star=>text.includes(star)),line:`명궁의 주성은 ${stars.join('·')}${copula(stars.at(-1)!,soft)}.`};
}
function sukuyoLine(context:any,soft:boolean):FactLine|undefined{
 const person=factValue(context,'personA');
 const ko=String(person?.nameKo||''),han=String(person?.nameHan||'');
 if(!ko)return undefined;
 const name=`${ko}숙${han?`(${han}宿)`:''}`;
 return {cited:text=>text.includes(`${ko}숙`)||Boolean(han&&text.includes(han)),line:`본명숙은 ${name}${copula('숙',soft)}.`};
}
function vedicLine(context:any,soft:boolean):FactLine|undefined{
 const lagna=factValue(context,'lagna');
 const sign=String(lagna?.signKo||lagna?.rashiKo||'');
 if(!sign)return undefined;
 return {cited:text=>text.includes(sign),line:`라그나${topic('라그나')} ${sign}${copula(sign,soft)}.`};
}
function astrologyLine(context:any,soft:boolean):FactLine|undefined{
 const planets=factValue(context,'planets'),ascendant=factValue(context,'ascendant');
 const sun=String(planets?.Sun?.signKo||''),moon=String(planets?.Moon?.signKo||''),rising=String(ascendant?.signKo||'');
 const parts=[sun&&`태양은 ${sun}`,moon&&`달은 ${moon}`,rising&&`상승점은 ${rising}`].filter(Boolean) as string[];
 if(!parts.length)return undefined;
 const last=[sun,moon,rising].filter(Boolean).at(-1)!;
 return {cited:text=>[sun,rising].some(sign=>sign&&text.includes(sign)),line:`${parts.join(', ')}${copula(last,soft)}.`};
}
const FACT_LINES:Record<string,(context:any,soft:boolean)=>FactLine|undefined>={saju:sajuLine,ziwei:ziweiLine,sukuyo:sukuyoLine,vedic:vedicLine,astrology:astrologyLine};
/** The chapter may quote only facts its own selectors hand it (a spirit chapter selects fiveElements alone). */
const FACT_SELECTORS:Record<string,string[]>={saju:['dayMaster','pillars','pillarDetails'],ziwei:['palaces'],sukuyo:['personA'],vedic:['lagna'],astrology:['ascendant','planets']};
const selected=(chapter:ChapterSpec,system:string)=>((chapter.factSelectors as Record<string,string[]>|undefined)?.[system]||[])
 .some(selector=>FACT_SELECTORS[system]?.some(label=>selector===label||selector.startsWith(label+'[')||selector.startsWith(label+'.')));
const proseOf=(body:ChapterBody)=>[body.summary,body.example,body.advice,...(body.analysis||[]),...(body.highlights||[]),
 ...(body.blocks||[]).flatMap(block=>block.paragraphs||[])].filter((text):text is string=>typeof text==='string').join('\n');
/** The opening temperament chapter cites at least one engine fact of each of its systems; a missing one is added. */
export function supplementTemperamentFacts(body:ChapterBody,input:SupplementInput):{body:ChapterBody;added:string[]}{
 if(!plainKorean(input)||input.chapter.ordinal!==0||input.chapter.theme!=='self')return {body,added:[]};
 const text=proseOf(body),soft=polite(input),added:string[]=[],lines:string[]=[];
 for(const system of input.chapter.systems||[]){
  const fact=selected(input.chapter,system)?FACT_LINES[system]?.(input.analysis?.contexts?.[system],soft):undefined;
  if(!fact||fact.cited(text))continue;
  added.push(system);lines.push(fact.line);
 }
 if(!lines.length)return {body,added};
 const extra=lines.join(' ');
 const block=(body.blocks||[]).findIndex(row=>Array.isArray(row.paragraphs)&&row.paragraphs.some(p=>typeof p==='string'&&p.trim()));
 if(block>=0){
  const blocks=body.blocks!.map((row,i)=>{
   if(i!==block)return row;
   const paragraphs=[...row.paragraphs];const at=paragraphs.findIndex(p=>typeof p==='string'&&p.trim());
   paragraphs[at]=`${paragraphs[at].trim()} ${extra}`;
   return {...row,paragraphs};
  });
  return {body:{...body,blocks},added};
 }
 if(Array.isArray(body.analysis)&&typeof body.analysis[0]==='string')return {body:{...body,analysis:[`${body.analysis[0].trim()} ${extra}`,...body.analysis.slice(1)]},added};
 return {body:{...body,summary:`${String(body.summary||'').trim()} ${extra}`.trim()},added};
}
