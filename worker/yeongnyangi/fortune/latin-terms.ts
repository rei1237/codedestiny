import type {ChapterBody} from './book-contracts';
import {mapChapterProse,refitParticle} from './speech-register';

/**
 * 2026-12-15 consultation-voice 2.1g (5d): the live 자미 reading said "천기 Star에 실려 있어". The engine stores a few English
 * codes (star, palace and house types, planets, signs), and the model sometimes copies one into a Korean sentence. A known
 * code becomes its Korean name, or is dropped when the word before it already says the same thing. Any other Latin word is
 * left alone (MBTI, SNS, a brand, a word of the question), and so is a word the reader typed.
 */
const TERMS:Record<string,string>={star:'별',stars:'별',palace:'궁',house:'하우스',houses:'하우스',planet:'행성',planets:'행성',sign:'별자리',
 sun:'태양',moon:'달',mercury:'수성',venus:'금성',mars:'화성',jupiter:'목성',saturn:'토성',uranus:'천왕성',neptune:'해왕성',pluto:'명왕성',rahu:'라후',ketu:'케투',
 aries:'양자리',taurus:'황소자리',gemini:'쌍둥이자리',cancer:'게자리',leo:'사자자리',virgo:'처녀자리',libra:'천칭자리',scorpio:'전갈자리',sagittarius:'사수자리',capricorn:'염소자리',aquarius:'물병자리',pisces:'물고기자리',
 ascendant:'상승점',midheaven:'중천점',lagna:'라그나',rashi:'라시',nakshatra:'나크샤트라',mahadasha:'마하다샤',antardasha:'안타르다샤',dasha:'다샤',
 trine:'조화각',sextile:'조화각',square:'긴장각',opposition:'대립각',conjunction:'합',transit:'트랜짓',retrograde:'역행'};
// A 자미 star's own name already says 별; '천기 Star에' reads '천기에'.
const STAR_NAME=/(?:자미|천기|태양|무곡|천동|염정|천부|태음|탐랑|거문|천상|천량|칠살|파군|문창|문곡|좌보|우필|천괴|천월|녹존|천마|경양|타라|화성|영성|지공|지겁)성?$/u;
const SAME_ENDING:Record<string,RegExp>={별:/(?:별|성)$/u,궁:/궁$/u,하우스:/하우스$/u,별자리:/자리$/u,행성:/(?:행성|성)$/u};
const says=(word:string,korean:string)=>Boolean(word)&&(word===korean||word.endsWith(korean)||Boolean(SAME_ENDING[korean]?.test(word))||korean==='별'&&STAR_NAME.test(word));
const WORDS=Object.keys(TERMS).sort((a,b)=>b.length-a.length).join('|');
const PARTICLE='(?:으로|로|이야|이에요|예요|이라|이나|이|가|은|는|을|를|과|와|야|라|나)';
const IN_PARENS=new RegExp(`([가-힣]+)\\s*[(（]\\s*(${WORDS})\\s*[)）]`,'giu');
const IN_TEXT=new RegExp(`(?:([가-힣]+)(\\s+)|(?<![\\p{L}\\p{N}_./@-]))(${WORDS})(?![A-Za-z0-9_@./-]|\\s+[A-Za-z])(${PARTICLE}(?![가-힣]))?`,'giu');
/** Returns the same body when no known code is in the prose. */
export function correctLatinTerms(body:ChapterBody,question='',locale='ko'):{body:ChapterBody;count:number}{
 if(locale!=='ko')return {body,count:0};
 const asked=new Set((question.match(/[A-Za-z]+/g)||[]).map(word=>word.toLowerCase()));
 let count=0;
 const out=mapChapterProse(body,text=>{
  if(!/[A-Za-z]{3}/.test(text))return text;
  return text.replace(IN_PARENS,(whole,before:string,word:string)=>{
   const korean=TERMS[word.toLowerCase()];
   if(asked.has(word.toLowerCase())||!says(before,korean))return whole;
   count++;return before;
  }).replace(IN_TEXT,(whole,before:string|undefined,gap:string|undefined,word:string,particle:string|undefined)=>{
   const korean=TERMS[word.toLowerCase()];
   if(asked.has(word.toLowerCase()))return whole;
   count++;
   if(before&&says(before,korean))return `${before}${refitParticle(particle,before)}`;
   return `${before||''}${gap||''}${korean}${refitParticle(particle,korean)}`;
  });
 });
 return {body:count?out:body,count};
}
