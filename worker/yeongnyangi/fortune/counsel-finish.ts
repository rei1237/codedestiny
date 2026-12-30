import {counselSentences,helpKind,isActionSentence} from '../../../lib/consultation/weakness-help.mjs';
import type {ChapterBody,ChapterSpec} from './book-contracts';
import {settleYeoniChapter,yeoniTidy} from './ask/yeoni-direction';
import {readsOtherMind,withoutMindReading,yeoniPolite} from './ask/yeoni-speech';
import {supplementCounselHelp} from './counsel-help';
import {supplementTraitReading,traitReadingOf} from './trait-reading';
import {bodyCharacterCount} from './reading-quality';
import {RESTATE_DICE_PREVIOUS,pruneRestatements} from './reading-restatement';
import {NORM,dice,gramsOf} from './reading-v7-quality';
import {chapterProse} from './speech-register';
import {alignChapterHalfYears,supplementTimingVoice} from './timing-voice';

/**
 * 2026-12-15 consultation-voice 2.1g: the last editing pass of a marked chapter (reading-depth.ts), shared by the strict
 * path and the local delivery path. It runs after every check and prune, so nothing it adds can be cut again and nothing
 * it removes can hide an unsupported claim. Order matters: repeats out, quote and key points, dates, named timing, and the
 * weakness → help join last. It corrects and supplements; it never rejects and never empties a section.
 */
type FinishInput={locale?:string;chapter:ChapterSpec;analysis:any;previous:Partial<ChapterBody>[];persona?:string;voiceStyle?:string};

const sentencesOf=(text:unknown)=>typeof text==='string'?counselSentences(text).map(part=>part.text.trim()).filter(Boolean):[];
const key=(text:string)=>text.replace(/[^\p{L}\p{N}]/gu,'');
const paragraphsOf=(body:Partial<ChapterBody>)=>body.blocks?.length?body.blocks.map(block=>(block?.paragraphs||[]).filter(text=>typeof text==='string')):[(body.analysis||[]).filter(text=>typeof text==='string')];
const alike=(a:string,b:string,line:number,cache:Map<string,Set<string>>)=>key(a)===key(b)||dice(gramsOf(NORM(a),cache),gramsOf(NORM(b),cache))>=line;

// A sentence that leans on the one before it cannot open a chapter on its own.
const LEANING=/^(?:(?:However|But|So|And|Also|Therefore|Instead|This|That|These|Those|It|They|Then)\b|しかし|ただし|だから|そのため|そして|また|これ|それ|この|その|但是|不过|不過|所以|因此|而且|这|那|這|하지만|그러나|그런데|그래서|그리고|또한|또|게다가|반면에?|반대로|따라서|그러니까?|그럼에도|특히|즉|다만|만약|만일|예를\s*들|먼저|다음으로|마지막으로|여기|결국|덕분에|대신|물론|한편|이는|이것|그것|이런|그런|이럴|그럴|이처럼|그처럼|이렇게|그렇게|이때|그때|이후|이\s|그\s|저\s|["“'‘])/u;
const standsAlone=(text:string)=>{const size=Array.from(text).length;return size>=(/[\p{Script=Hangul}\p{Script=Latin}]/u.test(text)?25:14)&&size<=140&&!LEANING.test(text)&&!/[?？]["”'’]?$/u.test(text)&&!/["”'’]$/u.test(text)&&!helpKind(text);};
/**
 * A sentence from the middle of the chapter that reads on its own, for the quote above the chapter. The opening paragraph
 * is skipped: quoting it printed the same line twice in a row (자미 5·7장). A judgement is preferred over an instruction.
 */
export function pullQuote(body:Partial<ChapterBody>,fresh:(text:string)=>boolean):string|undefined{
 const rows=paragraphsOf(body).flatMap((paragraphs,block)=>paragraphs.flatMap((paragraph,index)=>sentencesOf(paragraph).map((text,at)=>({text,at,opening:block===0&&index===0}))));
 const first=rows[0]?.text;
 const usable=rows.filter(row=>standsAlone(row.text)&&row.text!==first&&(!row.opening||row.at>1));
 const ordered=[...usable.filter(row=>!row.opening&&!isActionSentence(row.text)),...usable.filter(row=>!row.opening&&isActionSentence(row.text)),...usable.filter(row=>row.opening)];
 return ordered.find(row=>fresh(row.text))?.text;
}
const SENTENCE_MIN=35;
/**
 * 5e: what a section keeps when every paragraph of it copies an earlier chapter. Local delivery used to send the copied first
 * paragraph again so the section would not be empty (S9-Y). Now only its sentences that no chapter has said stay; when there is
 * none, the single sentence least like the earlier chapters stays. The section is never empty and repeats one sentence at most.
 */
export function unsaidSentences(paragraphs:string[],previous:readonly Partial<ChapterBody>[]):string[]{
 const cache=new Map<string,Set<string>>(),earlier=previous.flatMap(row=>paragraphsOf(row).flat()).flatMap(sentencesOf);
 const said=new Set(earlier.map(key)),grams=earlier.filter(text=>text.length>SENTENCE_MIN).map(text=>gramsOf(NORM(text),cache));
 const likeness=(text:string)=>said.has(key(text))?1:Math.max(0,...grams.map(other=>dice(gramsOf(NORM(text),cache),other)));
 const rows=paragraphs.map(paragraph=>sentencesOf(paragraph).map(text=>({text,like:likeness(text)})));
 const kept=rows.map(row=>row.filter(item=>item.like<(item.text.length>SENTENCE_MIN?RESTATE_DICE_PREVIOUS:1)).map(item=>item.text).join(' ')).filter(Boolean);
 if(kept.length)return kept;
 const least=rows.flat().filter(item=>item.text.length>=15).sort((a,b)=>a.like-b.like)[0]||rows.flat()[0];
 return least?[least.text]:paragraphs.slice(0,1);
}
/** The summary without the sentences that also open the body; a mid-chapter quote when nothing else is left. */
function distinctSummary(body:ChapterBody,fresh:(text:string)=>boolean):ChapterBody{
 const cache=new Map<string,Set<string>>(),opening=sentencesOf(paragraphsOf(body).flat()[0]).slice(0,3);
 const own=sentencesOf(body.summary),kept=own.filter(text=>!opening.some(line=>alike(text,line,.85,cache)));
 if(!opening.length||kept.length===own.length)return body;
 const rest=kept.join(' ');
 const summary=Array.from(rest).length>=25&&!LEANING.test(rest)?rest:pullQuote(body,fresh);
 return summary?{...body,summary}:body;
}
/** Key points this chapter has not shared yet. Copied ones go; an emptied list is refilled from the chapter's own sentences. */
function freshHighlights(body:ChapterBody,previous:readonly Partial<ChapterBody>[]):{body:ChapterBody;removed:number}{
 if(!Array.isArray(body.highlights)||!body.highlights.length)return {body,removed:0};
 const cache=new Map<string,Set<string>>(),earlier=previous.flatMap(row=>row.highlights||[]).filter(text=>typeof text==='string');
 const repeated=(text:string)=>earlier.some(line=>alike(text,line,.8,cache));
 const kept=body.highlights.filter((text,index,all)=>!repeated(text)&&all.findIndex(line=>key(line)===key(text))===index);
 const removed=body.highlights.length-kept.length;
 if(!removed)return {body,removed};
 if(kept.length)return {body:{...body,highlights:kept},removed};
 const lines=paragraphsOf(body).flatMap(paragraphs=>paragraphs.flatMap(text=>sentencesOf(text).slice(1)))
  .filter(text=>Array.from(text).length<=80&&standsAlone(text)&&!repeated(text)&&!sentencesOf(body.summary).some(line=>alike(text,line,.8,cache))).slice(0,2);
 return {body:{...body,highlights:lines},removed};
}

const SPOKEN=/["“]([^"”]{12,})["”]|['‘]([^'’]{12,})['’]/gu;
const spokenLines=(text:string)=>[...text.matchAll(SPOKEN)].map(hit=>key(hit[1]||hit[2]));
/** A line of dialogue an earlier chapter already used ('이 부분은 어디까지 진행되었을까요?' three times in 숙요). The section keeps two sentences. */
function dropSpokenRepeats(body:ChapterBody,previous:readonly Partial<ChapterBody>[]):{body:ChapterBody;removed:number}{
 const used=new Set(previous.flatMap(row=>chapterProse(row)).flatMap(spokenLines));
 if(!used.size||!Array.isArray(body.blocks))return {body,removed:0};
 let removed=0;
 const blocks=body.blocks.map(block=>{
  if(!Array.isArray(block?.paragraphs))return block;
  let left=block.paragraphs.reduce((sum,text)=>sum+sentencesOf(text).length,0),changed=false;
  const paragraphs=block.paragraphs.flatMap(paragraph=>{
   const parts=sentencesOf(paragraph),kept=parts.filter(text=>{
    if(left<=2||!spokenLines(text).some(line=>used.has(line)))return true;
    left--;removed++;changed=true;return false;
   });
   return kept.length===parts.length?[paragraph]:kept.length?[kept.join(' ')]:[];
  });
  return changed?{...block,paragraphs}:block;
 });
 return {body:removed?{...body,blocks}:body,removed};
}

/**
 * 연이 한 질문은 짧아서 요약과 핵심 정리가 다른 자리의 문장을 옮기면 바로 눈에 띈다(2026-12-30 실호출: 2장이 1장의 것을 그대로 실었다).
 * 이미 나온 문장과 앞말 없이는 뜻이 안 통하는 문장을 빼고, 비어도 본문에서 다시 채우지 않는다. 화면은 빈 자리를 그리지 않는다.
 */
const ANNOUNCING=/^(?:이번|이)\s*(?:해석|풀이|상담|장|글)(?:은|는|에서는|에서)\s/u;
const BECAUSE=/때문(?:입니다|이에요|이죠|이지요)[.!]?$/u;
function distinctSurfaces(body:ChapterBody,previous:readonly Partial<ChapterBody>[]):{body:ChapterBody;removed:number}{
 const cache=new Map<string,Set<string>>(),rows=[...previous,body];
 const answers=rows.flatMap(row=>row.questionAnswers||[]).flatMap(answer=>[answer.answer,answer.reason,answer.timing,answer.action]).flatMap(sentencesOf);
 const said=[...answers,...paragraphsOf(body).flat().flatMap(sentencesOf),...previous.flatMap(row=>[row.summary,...(row.highlights||[])]).flatMap(sentencesOf)];
 const repeated=(text:string,lines:readonly string[])=>lines.some(line=>alike(text,line,.8,cache));
 const own=sentencesOf(body.summary),summary:string[]=[];
 own.forEach((text,at)=>{
  const orphan=(BECAUSE.test(text)||LEANING.test(text))&&(!at||summary.at(-1)!==own[at-1]);
  if(!orphan&&!ANNOUNCING.test(text)&&!repeated(text,said))summary.push(text);
 });
 const listed=Array.isArray(body.highlights)?body.highlights:[],highlights:string[]=[];
 for(const text of listed)if(typeof text==='string'&&!ANNOUNCING.test(text)&&!repeated(text,[...said,...summary,...highlights]))highlights.push(text);
 const removed=own.length-summary.length+listed.length-highlights.length;
 return removed?{body:{...body,summary:summary.join(' '),...(Array.isArray(body.highlights)?{highlights}:{})},removed}:{body,removed};
}
/** 풀이 없이 나온 사주 용어 둘을 쉬운 말로 바꾼다. '세운'은 간지 바로 뒤에서만 바꾼다("계획을 세운"은 그대로). */
const CHART_JOSA:Record<string,string>={은:'는',이:'가',을:'를',과:'와',으로:'로'};
const plainTerms=(text:string)=>withoutMindReading(yeoniPolite(yeoniTidy(text)))
 .replace(/(?<![가-힣])원국(으로|은|이|을|과)?(?=[^가-힣]|에|의|도|만|안|속|$)/gu,(_,josa='')=>'타고난 사주'+(CHART_JOSA[josa]||''))
 .replace(/(?<![가-힣])([갑을병정무기경신임계][자축인묘진사오미신유술해](?:\([^)]{2}\))?)(?:년의?)?\s*세운/gu,'$1년 운');
function plainChapter(body:ChapterBody):ChapterBody{
 const lines=(value:string[])=>value.map(text=>typeof text==='string'?plainTerms(text):text);
 return {...body,...(typeof body.summary==='string'?{summary:plainTerms(body.summary)}:{}),
  ...(typeof body.persona==='string'?{persona:plainTerms(body.persona)}:{}),
  ...(Array.isArray(body.highlights)?{highlights:lines(body.highlights).filter(text=>typeof text!=='string'||!readsOtherMind(text))}:{}),
  ...(Array.isArray(body.analysis)?{analysis:lines(body.analysis)}:{}),
  ...(Array.isArray(body.blocks)?{blocks:body.blocks.map(block=>Array.isArray(block?.paragraphs)?{...block,paragraphs:lines(block.paragraphs)}:block)}:{}),
  ...(Array.isArray(body.questionAnswers)?{questionAnswers:body.questionAnswers.map(answer=>Object.fromEntries(Object.entries(answer).map(([name,text])=>[name,name!=='questionId'&&typeof text==='string'?plainTerms(text):text])) as typeof answer)}:{})};
}

// Against the last eight chapters a restated sentence starts at .53~.60 (2.1f live books); independent ones stay under .5.
const RESTATED=.6,WINDOW=8;
export function finishCounselChapter(value:ChapterBody,input:FinishInput,repeatedSummary:(a:string,b:string)=>boolean):ChapterBody{
 if((input.locale||'ko')!=='ko')return value;
 if(!input.chapter.depthVersion)return withTraits(value,input);
 let body=value;
 const asOf=input.analysis?.consultation?.asOf,log:Record<string,unknown>={};
 // A copied sentence always goes; a restated one goes while the chapter keeps four fifths of what the model wrote.
 const copied=pruneRestatements(body,input.previous,{},{exactOnly:true});body=copied.body;
 const keep=Math.floor(bodyCharacterCount(body)*.8);
 const restated=pruneRestatements(body,input.previous,{minimumChars:keep,targetChars:[keep*2,keep*2]},{previousDice:RESTATED,window:WINDOW});body=restated.body;
 const spoken=dropSpokenRepeats(body,input.previous);body=spoken.body;
 const repeats=copied.exact+restated.exact+restated.near+restated.previous+spoken.removed;if(repeats)log.repeats=repeats;
 // 연이 한 질문의 새 주문만 표식(answerVersion)이 있다.
 const yeoni=Boolean(input.chapter.answerVersion);
 if(yeoni){const surfaces=distinctSurfaces(body,input.previous);body=surfaces.body;if(surfaces.removed)log.surfaces=surfaces.removed;}
 else{
 const fresh=(text:string)=>!input.previous.some(row=>repeatedSummary(text,String(row.summary||'')));
 const summarized=distinctSummary(body,fresh);if(summarized!==body){body=summarized;log.summary=true;}
 const points=freshHighlights(body,input.previous);body=points.body;if(points.removed)log.highlights=points.removed;
 }
 const halves=alignChapterHalfYears(body,asOf);body=halves.body;if(halves.count)log.halfYears=halves.count;
 const timing=supplementTimingVoice(body,input);body=timing.body;if(timing.added.length)log.timing=timing.added;
 // An order with a pinned trait profile gets its own help sentence (trait-reading.ts) instead of the shared lead-ins.
 if(!traitReadingOf(input.analysis)){const help=supplementCounselHelp(body,input);body=help.body;if(help.added.lead||help.added.sentence)log.help=help.added;}
 if(yeoni){const settled=settleYeoniChapter(plainChapter(body),input.chapter,input.analysis,String(input.previous.flatMap(item=>item.questionAnswers||[])[0]?.answer||''));body=settled.body;if(settled.fixed.length)log.settled=settled.fixed;}
 if(Object.keys(log).length)console.log('[yeongnyangi-counsel-finish]',JSON.stringify({chapter:input.chapter.ordinal,...log}));
 return withTraits(body,input);
}
/** Last of all: what the model left out of the pinned trait profile. Nothing happens for any other order. */
function withTraits(body:ChapterBody,input:FinishInput):ChapterBody{
 const traits=supplementTraitReading(body,input);
 if(traits.added.length)console.log('[yeongnyangi-trait-reading]',JSON.stringify({chapter:input.chapter.ordinal,added:traits.added}));
 return traits.body;
}
