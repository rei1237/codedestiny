import {crossTraitProfileV2} from '../../../lib/trait-profile/index.js';
import {traitChapterParagraphs,traitSpeech} from '../../../lib/trait-profile/frame.js';
import {traitProfileV2On} from '../../../lib/engine-rollout.js';
import {TRAIT_FREE_ID,domainTraitProfile,plainEvidence,traitOpener} from '../trait-reading';
import type {NatalProfile} from '../shared/natal-profile';
import type {DomainContext,DomainId,FortuneInput} from '../shared/contracts';

/**
 * 무료 운세의 타고난 성향 2판(2026-12-17 2-2). 유료 상담과 같은 프로필에서 고르고, 영냥이의 반말로 옮긴다.
 * TRAIT_PROFILE_V2 에서 'yeongnyangi-free' 를 빼면 다음 날 새로 여는 결과부터 1판(natalProfile)으로 돌아간다. 이미 연 결과는 저장본을 연다.
 */
export const FREE_TRAIT_VERSION='natal-reading-v2';
export const freeTraitsOn=(env:unknown)=>traitProfileV2On(env,TRAIT_FREE_ID);
const has=(word:string)=>{const code=word.charCodeAt(word.length-1)-0xac00;return code>=0&&code<=11171&&code%28>0;};
const josa=(word:string,withFinal:string,without:string)=>word+(has(word)?withFinal:without);
const PLANET_KO:Record<string,string>={Sun:'태양',Moon:'달',Mercury:'수성',Venus:'금성'};
const TOPIC_KO:[string,string][]=[['love','사랑에서는 이래.'],['work','일에서는 이래.'],['money','돈 앞에서는 이래.']];
// 같은 풀이에서 같은 말로 두 번 열지 않는다.
export function traitStory(profile:any,count:number):string[]{
 const used=new Set<string>(),draw=profile.system==='tarot';
 return profile.facts.slice(0,count).map((fact:any,index:number)=>`${traitOpener(draw?'draw':'birth',index?'later':'lead',index?index-1:0,'hae')} ${traitChapterParagraphs(profile,{role:'fact',facts:[fact],topicLine:null},{speech:'hae',used}).join(' ')}`);
}
const traitBasis=(profile:any,count:number)=>profile.facts.slice(0,count).map((fact:any)=>({label:fact.label,value:plainEvidence(fact.evidence)}));
const say=(text:string)=>traitSpeech(text,'hae');
const summaryOf=(profile:any)=>{const fact=profile.facts[0];return [fact.scene[0],fact.strength[0]].map(say).join(' ');};
/** 숙요 원고는 음력 월숙표 기준이라 아직 붙이지 않는다. 저장된 본명숙의 핵심어를 분명한 문장으로만 옮긴다. */
function mansionNatal(context:DomainContext):Pick<NatalProfile,'summary'|'paragraphs'>|undefined{
 const person=context.facts.find(fact=>fact.label==='personA')?.value as any;
 const words=(value:unknown)=>Array.isArray(value)?value.map(String).filter(Boolean).join(', '):'';
 const name=String(person?.nameKo||person?.name||'');if(!name)return;
 const strengths=words(person.strengths),shadows=words(person.shadows),keywords=words(person.keywords);
 const paragraphs=[`네 본명숙은 ${josa(name,'이야','야')}. 태어난 순간의 달이 머문 자리라서, 네가 사람과 거리를 잡는 방식이 여기서 나와.`,
  ...(keywords?[`이 숙을 이루는 낱말은 ${josa(keywords,'이야','야')}. 낯선 자리에 들어가면 이 모습이 먼저 나와.`]:[]),
  ...(strengths?[`네 힘은 ${josa(strengths,'이야','야')}. 이걸 알아봐 주는 사람 옆에서 넌 훨씬 편하게 움직여.`]:[]),
  ...(shadows?[`지칠 때는 ${josa(shadows,'이','가')} 먼저 나와. 그럴 땐 바로 결론 내지 말고, 원하는 것 하나만 말로 꺼내 봐.`]:[])];
 return {summary:paragraphs[0],paragraphs};
}
// 결과 화면에는 면책 문장과 영어 이름을 싣지 않는다. 계산 범위를 알리는 한계(출생시간 없음 등)는 그대로 둔다.
const DISCLAIMER=/확정하지 않|타고난 성격 진단|단정하지|성격 전부/u;
export const plainLimits=(rows:string[])=>rows.filter(text=>!DISCLAIMER.test(text));
export function freeNatalV2(domain:DomainId,context:DomainContext,natal:NatalProfile,input:FortuneInput,env:unknown):NatalProfile{
 const base=natal.basis.filter(row=>!/[A-Za-z]{3,}/u.test(row.value)).map(row=>({...row,label:PLANET_KO[row.label]||row.label})),limitations=plainLimits(natal.limitations);
 const profile=domainTraitProfile(domain,context,{env,id:TRAIT_FREE_ID,birth:input.personA as any});
 if(!profile){
  const mansion=domain==='sukuyo'?mansionNatal(context):undefined;
  return mansion?{...natal,...mansion,version:FREE_TRAIT_VERSION,basis:base,limitations}:natal;
 }
 const story=traitStory(profile,Math.min(3,profile.facts.length)),said=story.join(' ');
 const topics=TOPIC_KO.flatMap(([topic,open])=>{const line=profile.facts.map((fact:any)=>fact.topics[topic]).find((row:any)=>row&&!said.includes(say(row.line)));return line?[`${open} ${[line.line,line.help].filter(Boolean).map(say).join(' ')}`]:[];});
 return {...natal,version:FREE_TRAIT_VERSION,summary:summaryOf(profile),paragraphs:[...story,...topics],
  basis:[...base,...traitBasis(profile,3).filter((row:any)=>!base.some(item=>item.label===row.label))],limitations,status:'candidate'};
}
/** 기본 운세·타로의 첫 문단. 프로필이 없으면 아무것도 더하지 않는다. */
export function freeTraitLead(domain:DomainId,context:DomainContext,input:FortuneInput,env:unknown):string[]{
 const profile=domainTraitProfile(domain,context,{env,id:TRAIT_FREE_ID,birth:input.personA as any});
 return profile?traitStory(profile,1):[];
}
/** 종합 운세: 여러 체계가 함께 가리키는 성향부터 말한다. 흔한 일이므로 드문 일치라고 하지 않는다. */
export function freeCross(contexts:Partial<Record<DomainId,DomainContext>>,input:FortuneInput,env:unknown):{summary:string;paragraphs:string[];basis:{label:string;value:string}[]}|null{
 const own=(Object.entries(contexts) as [DomainId,DomainContext][]).map(([domain,context])=>domainTraitProfile(domain,context,{env,id:TRAIT_FREE_ID,birth:input.personA as any})).filter(Boolean);
 const profile:any=own.length>1?crossTraitProfileV2(own):own[0];
 if(!profile)return null;
 return {summary:summaryOf(profile),paragraphs:traitStory(profile,3),basis:traitBasis(profile,3)};
}
