import { automaticReviewChapters, hideIdentifiers, sourceLiterals, privateQuestions, structuredQuestion } from './result-review-privacy.js';
import { maskedChapters } from './result-review-body.js';
import { withoutDomainTerms } from './review-domain-terms.js';

// The second reviewer works on masked text only. Never infer approval, persist an
// override or use a partial reading to certify delivery or close a review.
const supported = new Set(['yn-saju','yn-sukuyo','yn-ziwei','yn-vedic','yn-tarot','yn-astrology',
  'human-design','codex','new-year','fusion','life-book']);
const omitted = '[문장 가림]';
const unsafeContext = /(?:이름|별명|닉네임|직장명|연락처|계정|아이디(?!어)|전화|주민|주소|거주|출생|태어난|생년|학교|병원|아파트|번지|환자|처방|진단|진료|소송|성관계|계좌|카드번호|회사명|친구|동료|대표님|상사|파트너|실명|회사에서|가족력|[가-힣]{2,}\s*(?:씨|님)(?:께|이|의|에게|은|과|을)?(?=\s|$|[.,!?])|[\p{Cf}\p{Co}\p{Cs}\p{M}]|[@<>_/\\#]|(?:\d[\s().+-]*){6}|[가-힣]+(?:시|군|구)\s+[가-힣]+(?:동|리|면|읍)|\d동\s*\d|[가-힣]+(?:번길|대로)\s*\d)/u;
const words = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const han = /[가-힣]/u;

function eligibleInput(chapters,row,product) {
  if (!supported.has(product) || !chapters.length || chapters.length>300) return null;
  const literals=sourceLiterals(row);
  if (!literals.length || literals.length>128) return null;
  const locale = row.snapshot?.locale || row.result?.expertMeta?.locale || row.deliveryMeta?.locale ||
    row.locale || row.llmMeta?.locale || row.llmMeta?.resumeBody?.locale || row.llmMeta?.input?.locale;
  if (locale && locale!=='ko') return null;
  const inputs=privateQuestions(row);
  if (inputs.some(value=>typeof value!=='string' || value.length>4096)) return null;
  // A private narrative needs an independent human decision. The masked second
  // pass can handle a structured reading with a suspicious sentence.
  if (inputs.some(value=>!structuredQuestion(product,row,value))) return null;
  const evidence = [row.birthInfo,row.generationSnapshot?.input,row.snapshot?.natalInput?.personA,
    row.llmMeta?.input,row.llmMeta?.resumeBody].some(v=>v?.name || v?.birthDate);
  if (!evidence && !row.snapshot?.analysis?.consultation?.relationship?.participants) return null;
  return literals;
}

function inspect(chapters,row,product,literals) {
  const tokens=literals.map(words).filter(v=>v.length>=2);
  let volume=0, segments=0, removed=0, retained=0;
  function part(input,body) {
    if (!input.trim()) return input;
    if (++segments>3000) throw Error();
    const masked=hideIdentifiers(input,literals);
    const clean=masked.replace(/\[가림\](?:님|씨)?/gu,' ');
    const flat=words(clean);
    // Independent context and literal scan, then re-run the strict reader on
    // the original fragment with its original input and check the final text.
    if (!unsafeContext.test(clean) && !tokens.some(token=>flat.includes(token))) {
      const safe=automaticReviewChapters([{title:'',paragraphs:[input]}],row,product)?.[0]?.paragraphs[0];
      if (safe && !unsafeContext.test(safe) && !/\p{L}/u.test(withoutDomainTerms(safe.replace(/\[가림\](?:님|씨)?/gu,' ')).replace(/[가-힣]/gu,''))) {
        if (body && han.test(clean) && flat.length>=6) retained++;
        return safe;
      }
    }
    removed++;
    return omitted;
  }
  function line(value,body) {
    if (typeof value!=='string' || (volume+=value.length)>250000) throw Error();
    return value.split(/(?<=[.!?。！？])(?=\s)|(?<=\n)/u).map(s=>part(s,body)).join('');
  }
  const safe=chapters.map(chapter=>({title:line(chapter.title,false),
    paragraphs:chapter.paragraphs.map(value=>line(value,true))}));
  if (!retained || !removed) return null;
  return {chapters:safe,maskReview:'partial',hiddenSentences:removed};
}

export function reviewReading(chapters,row,product,decision,requested=false) {
  const blocked={chapters:null,maskReview:'held'};
  if (!chapters?.length) return blocked;
  if (decision!=null) {
    const approved=decision.approved===true && maskedChapters(chapters,decision,row);
    return approved ? {chapters:approved,maskReview:'approved'} : blocked;
  }
  const strict=automaticReviewChapters(chapters,row,product);
  if (strict) return {chapters:strict};
  try {
    const literals=eligibleInput(chapters,row,product);
    if (!literals) return blocked;
    if (!requested) return {chapters:null,maskReview:'available'};
    return inspect(chapters,row,product,literals) || blocked;
  } catch { return blocked; }
}
