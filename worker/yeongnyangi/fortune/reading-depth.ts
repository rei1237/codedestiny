import {tokensRequiredForChars} from '../../lib/llm-budget.js';
import type {ChapterBody,ChapterSpec} from './book-contracts';
import {hasReadingSections} from './reading-policy';
import {chapterProse} from './speech-register';
import {helpKind,isActionSentence,isConcreteAction,sentencesOf} from '../../../lib/consultation/weakness-help.mjs';

/**
 * 2026-12-15 consultation-voice 2.1g (1·2): "하나의 주제마다 너무 글이 짧으니까 좀 더 길고 구체적으로 설명되도록" (user, verbatim).
 * The live chapters stopped at 27~100% of their target floor with finishReason STOP: a section promised 500~950 characters
 * and received one or two paragraphs. A character number does not move the model; a paragraph count does (neo 3584f52fea).
 * A marked chapter therefore tells the model how many paragraphs each section needs, how long one paragraph is and what it
 * carries, and the provider schema asks for the average count with minItems.
 *
 * Only manifests prepared after this version carry the marker, so a stored or in-progress order keeps its request, and the
 * chapter plan itself (ids, sections, targets) never changes. Nothing here rejects a chapter: the delivered length is what
 * the model wrote (principle 17).
 */
export const READING_DEPTH_VERSION='reading-depth-20261215';
/** What one paragraph is asked to be. The live paragraphs measured 230~270 characters under this shape. */
export const DEPTH_PARAGRAPH_CHARS=[230,280] as const;
const PARAGRAPH_CHARS=240,MAX_PARAGRAPHS=6;
/** Gemini answered 400 "too many states" at a minItems total of 51 and accepted 31 (neo, 3584f52fea). */
export const PROVIDER_MIN_ITEMS=31;
/** practice-plan.ts: strengths 1 + improvements 1 + actionPlan 2. */
const PRACTICE_MIN_ITEMS=4;

/** Called only while preparing a new Korean order; spirit, question-sky and follow-up modes are filtered by the caller. */
export const withReadingDepth=(manifest:ChapterSpec[]):ChapterSpec[]=>manifest.map(chapter=>
 hasReadingSections(chapter.version)&&chapter.sections?.length&&!chapter.depthVersion?{...chapter,depthVersion:READING_DEPTH_VERSION}:chapter);

/** Paragraphs each section needs to reach its own target floor. */
export function depthSections(chapter:Pick<ChapterSpec,'depthVersion'|'sections'|'editorialShape'>):{id:string;paragraphs:number}[]{
 if(!chapter.depthVersion||!chapter.sections?.length)return [];
 return chapter.sections.map(section=>{
  const count=Math.min(MAX_PARAGRAPHS,Math.max(1,Math.ceil((section.targetChars?.[0]||0)/PARAGRAPH_CHARS)));
  // One chapter holding every life area (연이·네오): the temperament and the answer itself get room to be explained.
  return {id:section.id,paragraphs:chapter.editorialShape==='sections'&&/^(?:nature|meaning)$/.test(section.id)?Math.max(2,count):count};
 });
}
const total=(rows:{paragraphs:number}[])=>rows.reduce((sum,row)=>sum+row.paragraphs,0);
/** The minItems every `paragraphs` array can carry while the whole provider schema stays at or under 31. */
export function depthMinParagraphs(chapter:ChapterSpec,questionCount:number):number{
 const rows=depthSections(chapter);
 if(!rows.length)return 1;
 // blocks + one source per block + top-level sources + one answer per question + the practice plan.
 const fixed=rows.length*2+1+questionCount+(chapter.practiceVersion?PRACTICE_MIN_ITEMS:0);
 return Math.max(1,Math.min(Math.round(total(rows)/rows.length),Math.floor((PROVIDER_MIN_ITEMS-fixed)/rows.length)));
}
/** The same schema with blocks[].paragraphs asking for `minimum` items. */
export function withParagraphFloor(schema:any,minimum:number):any{
 const paragraphs=schema?.properties?.blocks?.items?.properties?.paragraphs;
 if(!paragraphs||paragraphs.minItems===minimum)return schema;
 const blocks=schema.properties.blocks;
 return {...schema,properties:{...schema.properties,blocks:{...blocks,items:{...blocks.items,properties:{...blocks.items.properties,paragraphs:{...paragraphs,minItems:minimum}}}}}};
}
/** Output room for every planned paragraph at its upper length, the headings, the summary and the answers. */
export const depthOutputTokens=(chapter:ChapterSpec,questionCount:number,answerChars:number)=>
 chapter.depthVersion?tokensRequiredForChars(total(depthSections(chapter))*DEPTH_PARAGRAPH_CHARS[1]+600+questionCount*answerChars):0;
const FLOOR_RATIO=.8;
/**
 * Prompt-only numbers that agree with the paragraph plan: without them lengthContract would still ask for the old, shorter
 * target next to it. A target already above the plan (the long fusion chapters) stays. The manifest, the validators and the
 * delivery floor keep their own values.
 */
export function depthLengthContract<T extends {minimum:number;sections:ChapterSpec['sections']}>(chapter:ChapterSpec,contract:T):T&{target?:[number,number]}{
 const rows=depthSections(chapter),[low,high]=DEPTH_PARAGRAPH_CHARS;
 if(!rows.length)return contract;
 const raised=(target:readonly number[]|undefined,count:number):[number,number]=>[Math.max(target?.[0]||0,count*low),Math.max(target?.[1]||0,count*high)];
 const target=raised(chapter.targetChars,total(rows));
 return {...contract,target,minimum:Math.max(contract.minimum,Math.floor(target[0]*FLOOR_RATIO)),
  sections:contract.sections?.map((section,index)=>{const range=raised(section.targetChars,rows[index].paragraphs);return {...section,targetChars:range,minimumChars:Math.max(section.minimumChars||0,Math.floor(range[0]*FLOOR_RATIO))};})};
}

const REUSE_WINDOW=8;
const clip=(text:string,size:number)=>{const clean=text.replace(/\s+/gu,' ').trim();return clean.length>size?`${clean.slice(0,size).replace(/\s+\S*$/u,'')}…`:clean;};
const SPOKEN=/["“]([^"”]{8,80})["”]|['‘]([^'’]{8,80})['’]/gu;
/** Actions and example lines earlier chapters already gave: 숙요 3·5·6장 and 리포트 3·5장 prescribed the same thing again. */
function usedBefore(previous:readonly Partial<ChapterBody>[]){
 const recent=previous.slice(-REUSE_WINDOW);
 // The action itself, not the lead-in that opens it ("이럴 때는 이렇게 하면 도움이 돼").
 const actions=recent.flatMap(body=>{const rows=sentencesOf(body.blocks?.at(-1)?.paragraphs).filter(text=>!helpKind(text)&&isActionSentence(text));return rows.filter(isConcreteAction).concat(rows).slice(0,1);}).slice(-6).map(text=>clip(text,40));
 const quotes=[...new Set(recent.flatMap(body=>chapterProse(body)).flatMap(text=>[...text.matchAll(SPOKEN)].map(hit=>(hit[1]||hit[2]).trim())))].slice(-6).map(text=>clip(text,30));
 return actions.length||quotes.length?{rule:'앞 장에서 이미 권한 행동과 쓴 대사다. 되풀이하지 않고 이 장에서만 나오는 새 행동과 새 장면을 쓴다.',...(actions.length?{actions}:{}),...(quotes.length?{quotes}:{})}:undefined;
}
/** domainRules.readingDepth: how many paragraphs, what they carry, and the weakness → help order. The same for every speaker (chapter.ts personaPrompt). */
export function readingDepthPrompt(input:{chapter:ChapterSpec;previous?:readonly Partial<ChapterBody>[]},{cardsOnly=false,traits=false}:{cardsOnly?:boolean;traits?:boolean}={}):Record<string,unknown>|undefined{
 const sections=depthSections(input.chapter);
 if(!sections.length)return undefined;
 const count=total(sections),[low,high]=DEPTH_PARAGRAPH_CHARS;
 const used=usedBefore(input.previous||[]);
 // Kept short on purpose: an opening chapter over six systems sits just under the 40,000-token input target.
 return {
  rule:`소절마다 sections에 적힌 수만큼 문단을 쓴다. 문단 하나는 ${low}~${high}자, 네 문장 이상으로 논점 하나를 끝까지 푼다(장 전체 ${count}문단, 약 ${count*Math.round((low+high)/2)}자). 다 채우기 전에 끝내지 않고, 앞 문단을 바꿔 말하는 대신 새 근거·장면·조건·행동을 쓴다.`,
  sections:Object.fromEntries(sections.map(row=>[row.id,row.paragraphs])),
  flow:`소절의 역할 안에서 이 순서를 빠짐없이 잇는다: ${cardsOnly?'뽑은 카드의 이름과 놓인 자리, 질문한 상황에서 가리키는 것 → 그것이 하루 중 드러나는 장면 → 잘 쓸 때의 힘과 지나칠 때의 걸림돌':'계산 근거의 이름과 쉬운 뜻, 타고난 기질에서 드러나는 모습 → 하루 중 그 기질이 보이는 장면 → 잘 쓰일 때의 힘과 과해질 때의 약점'} → ${traits?'오늘 할 행동 하나와 그 행동이 이 손님에게 맞는 이유':'화자의 말투로 "이렇게 하면 도움이 된다"고 여는 오늘 할 행동과 그 이유'} → 상황이 갈리는 조건과 확인할 신호.`,
  help:traits?'약점·마찰·위험을 말하면 바로 다음 문장에서 언제·어디서·무엇을·얼마나 할지 행동으로 잇는다. "이럴 때는 이렇게 하면 도움이 돼"처럼 내용 없는 이음말은 쓰지 않고 행동을 바로 말한다. 약점만 말하고 장을 끝내지 않는다.':`약점·마찰·위험을 말하면 같은 소절이나 바로 다음 소절에서 반드시 "이렇게 하면 도움이 된다"는 말을 화자의 말투로 이어, 언제·어디서·무엇을·얼마나 할지 말한다. 약점만 말하고 장을 끝내지 않는다.`,
  ...(used?{used}:{}),
 };
}
