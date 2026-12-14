import {createHedgeScrubber,classifyHedgeSentence,splitSentences} from '../../../lib/consultation/hedge-scrub.mjs';
import type {ChapterBody} from './book-contracts';

/**
 * 2026-12-15 consultation-voice (docs/context/consultation-voice.md): a disclaimer the model still wrote is removed
 * after generation instead of regenerating the chapter (principle 17). Korean prose only; the scrubber never drops a
 * sentence whose engine fact (간지·십성·연도·나이, drawn card names) appears nowhere else, and never empties a field.
 * D3 (2026-12-15, recommended default): a medical or gambling safety line stays once per result. An earlier chapter
 * that already said it makes this chapter drop it. The other safety topics keep their line.
 */
export const YEONGNYANGI_VOICE_SCRUB_VERSION='yeongnyangi-voice-scrub-v1';
export const YEONGNYANGI_ONCE_TOPICS=['medical','gambling'] as const;

type Prose=Partial<ChapterBody>;
function proseTexts(body:Prose):string[]{
 const out:string[]=[];
 for(const key of ['summary','example','advice','persona'] as const)if(typeof body[key]==='string')out.push(body[key] as string);
 for(const key of ['analysis','highlights'] as const)if(Array.isArray(body[key]))out.push(...(body[key] as unknown[]).filter((v):v is string=>typeof v==='string'));
 for(const block of body.blocks||[])out.push(...(block.paragraphs||[]).filter(v=>typeof v==='string'));
 for(const answer of body.questionAnswers||[])for(const key of ['answer','reason','timing','action','review'] as const)if(typeof answer[key]==='string')out.push(answer[key] as string);
 return out;
}
/** Safety topics whose disclaimer an earlier chapter of the same result already kept. */
export function spokenSafetyTopics(previous:Prose[]):Set<string>{
 const seen=new Set<string>();
 for(const row of previous||[])for(const text of proseTexts(row))for(const part of splitSentences(text)){
  const hit=part.text.trim()?classifyHedgeSentence(part.text):null;
  if(hit?.kind==='safety')seen.add(hit.category);
 }
 return seen;
}

export type VoiceScrubResult={body:ChapterBody;removed:number;kept:number;categories:string[]};
/** Removes generic disclaimers from every reader-visible prose field of a Korean chapter. */
export function scrubChapterVoice(body:ChapterBody,{previous=[],facts=[]}:{previous?:Prose[];facts?:string[]}={}):VoiceScrubResult{
 const spoken=spokenSafetyTopics(previous);
 const safety=Object.fromEntries(YEONGNYANGI_ONCE_TOPICS.map((topic):[string,'drop'|'once']=>[topic,spoken.has(topic)?'drop':'once']));
 const scrubber=createHedgeScrubber({safety,facts:facts.filter(Boolean)});
 const one=(value:unknown)=>typeof value==='string'?scrubber.scrub(value).text:value;
 const out:any={...body};
 for(const key of ['summary','example','advice','persona'] as const)if(typeof body[key]==='string')out[key]=one(body[key]);
 for(const key of ['analysis','highlights'] as const)if(Array.isArray(body[key]))out[key]=(body[key] as unknown[]).map(one);
 if(Array.isArray(body.blocks))out.blocks=body.blocks.map(block=>Array.isArray(block.paragraphs)?{...block,paragraphs:scrubber.scrubList(block.paragraphs).items}:block);
 if(Array.isArray(body.questionAnswers))out.questionAnswers=body.questionAnswers.map(answer=>{
  const row:any={...answer};
  for(const key of ['answer','reason','timing','action','review'])if(typeof row[key]==='string')row[key]=one(row[key]);
  return row;
 });
 const log=scrubber.corrections;
 const removed=log.filter((entry:any)=>entry.kind!=='hedge-kept').length;
 return {body:removed?out:body,removed,kept:log.length-removed,categories:[...new Set(log.filter((entry:any)=>entry.kind!=='hedge-kept').map((entry:any)=>String(entry.category)))]};
}
