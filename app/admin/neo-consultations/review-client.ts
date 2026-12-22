import { adminFetch, AdminApiError } from "../_lib/admin-api";
import { generateReview } from "@/lib/neo-consultation/generation.mjs";
import type { NeoOrder } from "@/app/neo-consultation/types";

type Change = {instruction:string;applied:boolean;detail:string};
type Verdict = {issues:string[];changes:Change[]};
type Draft = {subject:string;email:string;pages:{title:string;paragraphs:string[]}[]};
export type Edition = Verdict & {draft:Draft;pdf:Uint8Array;diff:{title:string;before:string;after:string}[]};
type Packet = {asOf:string;sections:string[];task:string;candidate?:Draft;chapterStart?:number;earlier?:unknown};
type Input = {packet:Packet;previous?:Draft;instructions:string[];issues:string[]};

function splitDraft(draft:Draft|undefined,start:number,end:number) {
  return draft && {...draft,pages:draft.pages.slice(start,end)};
}

export async function makeEdition(order:NeoOrder, prior:Edition|null, edits:string, progress:(s:string)=>void, signal:AbortSignal):Promise<Edition> {
  const post=<T,>(action:string,data:object)=>adminFetch<T>('/api/admin/neo-consultations/'+order.id+'/'+action,{
    method:'POST',body:{version:order.version,...data},signal
  });
  progress("명식과 명반을 대조하고 있습니다.");
  const {packet}=await post<{packet:Packet}>('prepare-review',{});
  const instructions=[...new Set(edits.split(/\r?\n/).map(s=>s.trim()).filter(Boolean))];
  async function compose({packet:p,previous,instructions,issues}:Input) {
    const common={asOf:packet.asOf,instructions,issues,task:p.task};
    if (!p.candidate) {
      const start=p.chapterStart||1;
      progress('편지 작성 중 · '+start+'~'+(start+p.sections.length-1)+'장 / 총 '+packet.sections.length+'장');
      return (await post<{output:unknown}>('write-review',{...common,previous,chapterStart:start,count:p.sections.length,earlier:p.earlier})).output;
    }
    // Stay under the model input ceiling even for ten questions and a full revision.
    const verdicts:Verdict[]=[];
    const pages=p.candidate.pages;
    let span=10;
    for(let i=0;i<pages.length;) {
      const end=Math.min(i+span,pages.length);
      progress('독립 검수 중 · '+(i+1)+'~'+end+'장 / 총 '+pages.length+'장');
      const slice={...common,task:p.task+' 전체 중 '+(i+1)+'~'+end+'장만 대조한다. 이 범위 밖의 수정 지시나 목차는 누락으로 다루지 않는다. 실제 차이가 있는 지시에만 적용 근거를 쓴다.',
        previous:splitDraft(previous,i,end),candidate:splitDraft(p.candidate,i,end)};
      try {
        verdicts.push((await post<{output:Verdict}>('audit-review',slice)).output);
        i=end;
      } catch(error) {
        if(!(error instanceof AdminApiError) || error.code!=='REVIEW_SPLIT' || end-i<=1) throw error;
        span=Math.ceil((end-i)/2);
      }
    }
    const changes=instructions.map(instruction=>{
      const hits=verdicts.flatMap(v=>v.changes).filter(c=>c.instruction===instruction&&c.applied===true&&c.detail?.trim());
      return {instruction,applied:hits.length>0,detail:[...new Set(hits.map(c=>c.detail.trim()))].join(' ')};
    });
    return {changes,issues:verdicts.flatMap(v=>v.issues)};
  }
  const render=async(p:Packet,d:Draft)=>{
    progress("PDF를 만들고 쪽별 여백을 확인하고 있습니다.");
    const {browserPdf}=await import('./browser-pdf');
    return browserPdf(p,d);
  };
  return generateReview({packet,previous:prior?.draft??null,instructions,compose,render}) as Promise<Edition>;
}

export function attachment(pdf:Uint8Array) {
  if(!pdf.length || pdf.length>20*1024*1024) throw Error('PDF 크기를 확인해 주세요.');
  const chunks:string[]=[];
  for(let i=0;i<pdf.length;i+=24576) chunks.push(btoa(String.fromCharCode(...pdf.subarray(i,i+24576))));
  return chunks.join('');
}
