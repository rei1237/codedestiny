import type {ChapterBody} from './book-contracts';

/**
 * 2026-12-15 consultation-voice 2.1g (5c): the speech level a server-written sentence must share with the chapter.
 * 영냥이 speaks 반말, or 해요체 on an honorific order. A chat persona (연이·네오) stores no level and the live 연이
 * reading answered in 합니다체, so the chapter's own endings choose between 합니다체 and 해요체.
 */
export type Register='banmal'|'haeyo'|'hapnida';
export type RegisterInput={persona?:string;voiceStyle?:string};

/** Every reader-visible prose string of one chapter, in reading order. The practice plan is a table and is left out. */
export function chapterProse(body:Partial<ChapterBody>):string[]{
 const answers=(body.questionAnswers||[]).flatMap(answer=>[answer?.answer,answer?.reason,answer?.timing,answer?.action,answer?.review]);
 return [body.summary,...answers,...(body.analysis||[]),...(body.blocks||[]).flatMap(block=>block?.paragraphs||[]),body.example,body.advice,body.persona,...(body.highlights||[])]
  .filter((text):text is string=>typeof text==='string'&&text.trim()!=='');
}
/** Same walk as chapterProse, rewriting each string. Returns the input body when nothing changed. */
export function mapChapterProse(body:ChapterBody,fn:(text:string,field:'summary'|'answer'|'timing'|'analysis'|'block'|'other'|'highlight',section?:string)=>string):ChapterBody{
 let changed=false;
 const edit=<T>(value:T,field:Parameters<typeof fn>[1],section?:string):T=>{
  if(typeof value!=='string'||!value)return value;
  const next=fn(value,field,section);
  if(next===value)return value;
  changed=true;return next as T;
 };
 const out:ChapterBody={...body,summary:edit(body.summary,'summary'),example:edit(body.example,'other'),advice:edit(body.advice,'other'),persona:edit(body.persona,'other'),
  analysis:Array.isArray(body.analysis)?body.analysis.map(text=>edit(text,'analysis')):body.analysis,
  highlights:Array.isArray(body.highlights)?body.highlights.map(text=>edit(text,'highlight')):body.highlights,
  ...(Array.isArray(body.blocks)?{blocks:body.blocks.map(block=>!block||typeof block!=='object'||!Array.isArray(block.paragraphs)?block
   :{...block,paragraphs:block.paragraphs.map(text=>edit(text,'block',block.id))})}:{}),
  ...(Array.isArray(body.questionAnswers)?{questionAnswers:body.questionAnswers.map(answer=>!answer||typeof answer!=='object'?answer
   :{...answer,answer:edit(answer.answer,'answer'),reason:edit(answer.reason,'answer'),timing:edit(answer.timing,'timing'),action:edit(answer.action,'answer'),
    ...(typeof answer.review==='string'?{review:edit(answer.review,'answer')}:{})})}:{})};
 return changed?out:body;
}

const QUOTED=/["“][^"”]*["”]|['‘][^'’]*['’]/gu;
const count=(text:string,re:RegExp)=>(text.match(re)||[]).length;
export function registerOf(input:RegisterInput,body?:Partial<ChapterBody>):Register{
 if(!input.persona)return input.voiceStyle==='honorific'?'haeyo':'banmal';
 const text=body?chapterProse(body).join('\n').replace(QUOTED,''):'';
 return count(text,/요\s*(?=[.!?~…])/gu)>count(text,/(?:니다|니까|십시오)\s*(?=[.!?~…])/gu)?'haeyo':'hapnida';
}
/** One of three endings for the register. */
export const say=(register:Register,banmal:string,haeyo:string,hapnida:string)=>register==='banmal'?banmal:register==='haeyo'?haeyo:hapnida;

const DIGIT_BATCHIM='0136780';
/** Final consonant of the word's last syllable: 0 none, 8 ㄹ, other >0, -1 unknown. A closing parenthesis is skipped. */
export function finalConsonant(word:string){
 const last=word.replace(/\([^)]*\)$/u,'').trim().slice(-1);
 const code=last.charCodeAt(0);
 if(code>=0xac00&&code<=0xd7a3)return (code-0xac00)%28;
 if(/\d/.test(last))return DIGIT_BATCHIM.includes(last)?1:0;
 return -1;
}
const has=(word:string)=>finalConsonant(word)!==0;
export const topicParticle=(word:string)=>has(word)?'은':'는';
export const subjectParticle=(word:string)=>has(word)?'이':'가';
export const objectParticle=(word:string)=>has(word)?'을':'를';
/** 이야·이에요·입니다 for the word the sentence ends on. */
export const copula=(word:string,register:Register)=>register==='hapnida'?'입니다':register==='haeyo'?(has(word)?'이에요':'예요'):(has(word)?'이야':'야');
const PARTICLES:[string,string][]=[['으로','로'],['이','가'],['은','는'],['을','를'],['과','와'],['이야','야'],['이에요','예요'],['이라','라'],['이나','나']];
/** Keeps a particle that followed a replaced word grammatical after the new word. */
export function refitParticle(particle:string|undefined,word:string):string{
 if(!particle)return '';
 const pair=PARTICLES.find(row=>row.includes(particle));
 if(!pair)return particle;
 const final=finalConsonant(word);
 if(pair[0]==='으로')return final>0&&final!==8?'으로':'로';
 return final!==0?pair[0]:pair[1];
}
