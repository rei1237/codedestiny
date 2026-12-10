import type {ReadingChart} from '@/worker/yeongnyangi/fortune/reading-presentation';

/**
 * 장 머리 "이 장의 계산 근거" 칩과 체계 비교 표에 쓸 값을 고른다(B3, 2026-12-10).
 * 구매 때 저장된 계산 스냅숏(row.charts)의 그룹 가운데 이 장에 연결된 것(chapterIds)만 쓴다. LLM 본문은 읽지 않는다.
 * 체계마다 이 장에만 좁게 연결된 그룹을 먼저 고른다(연결된 장 수가 적을수록 이 장에 특화된 근거다).
 * 시기 그룹·오행 분포·값이 비어 있는 칸은 칩으로 만들지 않는다. 고를 것이 없으면 빈 배열을 돌려준다.
 */
export interface EvidenceChip {domain:string;label:string;value:string}
type Group=ReadingChart['groups'][number];

const EMPTY=new Set(['','자료 없음','없음']);
const LAGNA=' · 라그나';
// 연결된 장 수가 같을 때의 순서. 없으면 차트에 저장된 순서를 따른다.
const PRIORITY:Record<string,string[]>={saju:['일주','월주','년주','시주'],ziwei:['명궁'],sukuyo:['나의 본명숙'],vedic:['라그나','달의 자리'],astrology:['태양','달','상승점'],tarot:['현재']};
const SIGNS=new Set(['양자리','황소자리','쌍둥이자리','게자리','사자자리','처녀자리','천칭자리','전갈자리','사수자리','염소자리','물병자리','물고기자리']);

function chipOf(domain:string,group:Group):EvidenceChip|undefined{
 if(group.kind==='timing'||group.label.startsWith('오행 분포'))return undefined;
 if(domain==='vedic'){
  // 베다 별자리 칸은 항목이 그 칸에 든 행성이다. 라그나 칸은 행성이 없어도 근거가 된다.
  if(group.label.endsWith(LAGNA))return {domain,label:'라그나',value:group.label.slice(0,-LAGNA.length)};
  if(SIGNS.has(group.label)){const planet=group.items.find(item=>!EMPTY.has(item.label.trim()));return planet?{domain,label:group.label,value:planet.label}:undefined;}
 }
 // 점성은 행성·상승점 칸만 쓴다(두 행성 사이의 각은 칩으로 줄이면 뜻이 흐려진다).
 if(domain==='astrology'&&typeof group.longitude!=='number'&&group.label!=='상승점')return undefined;
 // 자미 궁은 주성만 칩으로 쓴다(빈 궁에 보조 항목이 대신 들어가지 않게).
 const items=domain==='ziwei'?group.items.filter(item=>item.label==='주성'):group.items;
 const value=items.find(item=>!EMPTY.has(String(item.value??'').trim()))?.value;
 if(!value)return undefined;
 const reversed=domain==='tarot'&&group.items.some(item=>item.label==='방향'&&item.value==='역방향');
 return {domain,label:group.label,value:reversed?`${value} 역방향`:String(value)};
}

// core: 한 체계만 다루는 장은 그 체계의 중심 근거(일주·명궁·라그나…)를 먼저, 여러 체계를 엮는 장은 이 장에 좁게 연결된 근거를 먼저 고른다.
export function chapterEvidence(charts:ReadingChart[]|null|undefined,chapterId:string,systems?:string[],{perDomain=1,max=6,core=false}:{perDomain?:number;max?:number;core?:boolean}={}):EvidenceChip[]{
 if(!charts?.length||!chapterId)return [];
 const order=systems?.length?systems:charts.map(chart=>chart.domain);
 const out:EvidenceChip[]=[];
 for(const domain of order){
  const chart=charts.find(c=>c.domain===domain);
  if(!chart)continue;
  const rank=(group:Group)=>{const i=(PRIORITY[domain]||[]).indexOf(group.label.endsWith(LAGNA)?'라그나':group.label);return i<0?99:i;};
  const picked=chart.groups
   .map((group,index)=>({group,index,chip:group.chapterIds?.includes(chapterId)?chipOf(domain,group):undefined}))
   .filter((entry):entry is {group:Group;index:number;chip:EvidenceChip}=>!!entry.chip)
   .sort((a,b)=>{const width=a.group.chapterIds.length-b.group.chapterIds.length,priority=rank(a.group)-rank(b.group);return (core?priority||width:width||priority)||a.index-b.index;})
   .slice(0,perDomain).map(entry=>entry.chip);
  out.push(...picked);
  if(out.length>=max)break;
 }
 return out.slice(0,max);
}

/** 시기 교차표의 체계 상태("계산 있음", "해당 계산 없음 (…)")를 표에 쓸 짧은 말로 줄인다. 상태가 없으면 undefined. */
export const timingStatusLabel=(status?:string)=>!status?undefined:status.startsWith('해당 계산 없음')?'해당 계산 없음':status.startsWith('계산 있음')?'계산 있음':undefined;

interface SpecLike {id:string;systems?:string[]}
interface BodyLike {summary?:string;highlights?:string[]}
/** 체계 비교 장이 놓일 자리(manifest 의 *-comparison 장). 저장 전이거나 없으면 -1. */
export const comparisonIndex=(manifest:SpecLike[],saved:number)=>manifest.findIndex((spec,i)=>i<saved&&/(^|-)comparison$/.test(spec.id)&&(spec.systems?.length||0)>1);

/** 체계별 요지 표의 행. 한 체계만 다루는 저장된 장(그 체계의 첫 장)이 있는 체계만 넣는다. */
export function systemConclusionRows(manifest:SpecLike[],chapters:BodyLike[],charts:ReadingChart[]|null|undefined,title:(i:number)=>string,status?:Record<string,string>,systemName?:(domain:string)=>string){
 const seen=new Set<string>();
 return manifest.flatMap((spec,i)=>{
  const domain=spec.systems?.length===1?spec.systems[0]:undefined,chapter=chapters[i];
  if(!domain||!chapter||seen.has(domain))return [];
  const point=(chapter.highlights?.[0]||chapter.summary||'').trim();
  if(!point)return [];
  seen.add(domain);
  return [{domain,chapterId:spec.id,title:title(i),point,chips:chapterEvidence(charts,spec.id,[domain],{perDomain:2,core:true}),timing:timingStatusLabel(systemName?status?.[systemName(domain)]:undefined)}];
 });
}
