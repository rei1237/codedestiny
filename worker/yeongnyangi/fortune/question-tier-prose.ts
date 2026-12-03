import type {ChapterBody} from './book-contracts';
import {SENTENCE_BOUNDARY} from './reading-quality';
import {SAJU_PATTERN_NAMES} from './saju/judgement';

// 질문 계층 계약(question-tier.ts) 장의 결정적 문장 교정(2026-12-03). 계약이 없는 장에는 부르지 않으므로
// 기존 주문·플래그 OFF 출력은 그대로다. 거부하지 않고 문장만 지운다(원칙 17). 지우는 양은 본문의 15% 이하이고,
// 블록이 비면 원래 첫 문단을 되살린다.
//  1. 근거 불일치: 판단 패킷(sajuJudgement)에 없는 십성 패턴 이름을 말한 문장.
//  2. 신살 단독 결론: 신살 이름과 단정·예언이 한 문장에 있고, 그 문장과 바로 앞 문장 어디에도 주 근거(십성·오행·궁위·합충·운)가 없다.
//  3. 양식 문장: 정해 둔 상투 표현이 한 장에 TEMPLATE_LIMIT 번을 넘으면 넘친 문장.
//  4. 말투 이탈: 반말·해요체가 섞인 문장 수를 센다. 어미를 기계적으로 바꾸면 뜻이 흔들리므로 고치지 않고 계측만 한다.
// 장 사이 반복(n-gram)은 기존 pruneRestatements 가 맡는다.
export const QUESTION_TIER_PROSE_VERSION='question-tier-prose-20261203';
export const TEMPLATE_LIMIT=2;
export const PRUNE_BUDGET=.15;

const SHINSAL=/도화|홍염|화개|역마|천을\s?귀인|문창|양인|괴강|백호|공망|귀문|원진|천덕|월덕|학당|금여|암록|천라지망|고신|과숙|현침|천의성/u;
const MAIN_EVIDENCE=new RegExp([
 '일간','월령','대운','세운','월운','오행','용신','통근','투간','년주','월주','일주','시주','배우자\\s?자리','천간','지지',
 '삼합','육합','방합','[자축인묘진사오미신유술해]\\S?\\s?충','비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인',
 '식상','재성','관성','인성','비겁','[목화토금수]\\s?기운',...SAJU_PATTERN_NAMES,
].join('|'),'u');
const VERDICT=/반드시|틀림없|무조건|확실히|분명히|운명|타고났|피할 수 없|(?:된|생긴|온|일어난|겪는)다[.!]?$|(?:될|생길|올|겪을)\s?(?:거야|거예요|겁니다|것이다)/u;
const TEMPLATES:RegExp[]=[
 /(?:하는|두는|갖는|지키는) 것이 (?:중요|필요)(?:합니다|해요|해|하다)/u,
 /확인할 조건은/u,
 /라고 할 수 있(?:습니다|어요|어|다)/u,
 /^(?:결론적으로|요약하자면|정리하자면)/u,
 /에 주목할 필요가/u,
 /(?:것을|걸) 잊지 마/u,
 /균형을 (?:잡는|맞추는) (?:것|게) (?:중요|필요)/u,
];
const POLITE_END=/(?:요|니다|니까|죠)[.!?…]*["'”’)]*$/u;
const PLAIN_END=/(?:[^요다]야|[^요]해|[^요]지|[^요]어|[^요]아|[^요]네|[^요]래|[^요]자)[.!?…]*["'”’)]*$/u;

export type ProseCounts={pattern:number;shinsal:number;template:number;registerDrift:number;removedChars:number;restored:number};
type Judgement={patterns?:{name:string}[]};
type Hit={block:number;paragraph:number;sentence:number;rank:number;chars:number};

const parts=(paragraph:string)=>paragraph.split(SENTENCE_BOUNDARY);
const plain=(s:string)=>s.normalize('NFC').replace(/\s+/g,' ').trim();

/** sajuJudgement 가 없는 장(사주 밖)은 패턴 검사를 건너뛴다. polite 는 해요체·존댓말 모드. */
export function correctQuestionTierProse(body:ChapterBody,{judgement,polite}:{judgement?:Judgement|null;polite:boolean}):{body:ChapterBody;counts:ProseCounts}{
 const counts:ProseCounts={pattern:0,shinsal:0,template:0,registerDrift:0,removedChars:0,restored:0};
 if(!Array.isArray(body.blocks))return {body,counts};
 const allowed=new Set((judgement?.patterns||[]).map(p=>p.name));
 const hits:Hit[]=[];
 let total=0,templates=0;
 body.blocks.forEach((block,b)=>(block?.paragraphs||[]).forEach((paragraph,p)=>{
  if(typeof paragraph!=='string')return;
  const list=parts(paragraph).map(plain);
  list.forEach((s,i)=>{
   const chars=Array.from(s).length;total+=chars;
   if(!s)return;
   if(polite?PLAIN_END.test(s):POLITE_END.test(s))counts.registerDrift++;
   if(judgement&&SAJU_PATTERN_NAMES.some(name=>s.includes(name)&&!allowed.has(name))){hits.push({block:b,paragraph:p,sentence:i,rank:0,chars});counts.pattern++;return;}
   if(SHINSAL.test(s)&&VERDICT.test(s)&&!MAIN_EVIDENCE.test(s)&&!(i>0&&MAIN_EVIDENCE.test(list[i-1]))){hits.push({block:b,paragraph:p,sentence:i,rank:1,chars});counts.shinsal++;return;}
   if(TEMPLATES.some(t=>t.test(s))&&++templates>TEMPLATE_LIMIT){hits.push({block:b,paragraph:p,sentence:i,rank:2,chars});counts.template++;}
  });
 }));
 if(!hits.length)return {body,counts};
 // 근거 오류부터 지우고, 예산을 넘기는 문장은 남긴다.
 const budget=Math.floor(total*PRUNE_BUDGET);
 const drop=new Set<string>();
 for(const hit of [...hits].sort((x,y)=>x.rank-y.rank)){
  if(counts.removedChars+hit.chars>budget)continue;
  counts.removedChars+=hit.chars;drop.add(`${hit.block}/${hit.paragraph}/${hit.sentence}`);
 }
 const blocks=body.blocks.map((block,b)=>{
  if(!block||!Array.isArray(block.paragraphs))return block;
  const paragraphs=block.paragraphs.flatMap((paragraph,p)=>{
   if(typeof paragraph!=='string')return [paragraph];
   const kept=parts(paragraph).filter((_,i)=>!drop.has(`${b}/${p}/${i}`)).join('').trim();
   return kept?[kept]:[];
  });
  if(paragraphs.length||!block.paragraphs.length)return {...block,paragraphs};
  counts.restored++;
  return {...block,paragraphs:[block.paragraphs[0]]};
 });
 return {body:{...body,blocks},counts};
}
