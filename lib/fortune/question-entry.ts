// Reuse Consultation's existing tab-local draft restoration. Never put private
// question text in a URL, analytics payload, or a server request at this step.
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';

export const CONSULTATION_DRAFT_KEY='yeongnyangi:consultation-login-draft';
export const QUESTION_ENTRY_HREF='/yeongnyangi/fortune/?flow=question';
export const QUESTION_ENTRY_LIMIT=1000;
/** 연이 한 질문 상담의 입력 초안. 질문은 주소가 아니라 이 탭의 저장소로만 옮긴다. */
export const YEONI_QUESTION_DRAFT_KEY='yeoni:one-question-draft';

/** 영냥이 화면에 적은 질문을 연이 한 질문 상담으로 옮긴다. 주제는 연이 화면에서 고른다. 연이 쪽에 남아 있던 초안은 방금 적은 질문으로 덮는다. */
export function carryQuestionToYeoni(question:string,domain?:string):void {
 const text=question.trim();
 if(!text)return;
 try{sessionStorage.setItem(YEONI_QUESTION_DRAFT_KEY,JSON.stringify({question:text.slice(0,QUESTION_ENTRY_LIMIT),domain,step:1,at:Date.now()}));}
 catch{/* 저장이 막혀도 연이 화면은 열린다. 질문만 다시 적는다. */}
}

export function questionEntryHref(domain?:DomainId){return domain?QUESTION_ENTRY_HREF+'&'+new URLSearchParams({domain}):QUESTION_ENTRY_HREF;}

export function saveQuestionEntry(question:string,domain?:DomainId):boolean {
 const text=question.trim();
 if(!text||text.length>QUESTION_ENTRY_LIMIT)return false;
 try {
  sessionStorage.setItem(CONSULTATION_DRAFT_KEY,JSON.stringify({
   path:questionEntryHref(domain),question:text,chatStep:'question',savedAt:Date.now(),
  }));
  return true;
 } catch {
  return false;
 }
}
