import { proseFilter, sensitiveContext } from './review-preserve-prose.js';
import { adviceGuard } from './review-advice-guard.js';
import { automaticReviewChapters, hideIdentifiers, maskReviewLine, sourceLiterals, privateQuestions, structuredQuestion } from './result-review-privacy.js';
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
  const privateInput=inputs.filter(value=>!structuredQuestion(product,row,value));
  const evidence = [row.birthInfo,row.generationSnapshot?.input,row.snapshot?.natalInput?.personA,
    row.llmMeta?.input,row.llmMeta?.resumeBody].some(v=>v?.name || v?.birthDate);
  const yn=product.startsWith('yn-') && row.snapshot?.product?.domain===product.slice(3) &&
    row.snapshot.product.readingKind==='single' && row.snapshot?.manifest?.length>0;
  const submitted=yn && inputs.some(q=>q.trim().length>=2);
  if (!evidence && !row.snapshot?.analysis?.consultation?.relationship?.participants && !submitted) return null;
  const restrict=privateInput.length>0 || (!evidence && submitted);
  if (restrict && !(submitted || (product==='codex' && row.consultation?.questions?.length && evidence) ||
      (product==='life-book' && row.topic && evidence) || (product==='new-year' && row.topic && evidence) ||
      (product==='fusion' && row.generationSnapshot?.input?.birthDate))) return null;
  return {literals,questions:privateInput,advice:restrict ? adviceGuard(inputs) : null};
}

function inspect(chapters,row,product,{literals,advice,questions}) {
  const tokens=literals.map(words).filter(v=>v.length>=2);
  // Calculate the 5a6eff4ca4 comparison in memory on exactly the same input.
  // A strict structured result still has to pass the independent context checks.
  function previous(input,body) {
    const masked=hideIdentifiers(input,literals);
    const clean=masked.replace(/\[가림\](?:님|씨)?/gu,' ');
    const flat=words(clean);
    // Independent context and literal scan, then re-run the strict reader on
    // the original fragment with its original input and check the final text.
    if ((!advice || (body && advice(masked))) && !unsafeContext.test(clean) && !tokens.some(token=>flat.includes(token))) {
      let safe;
      try { safe=advice ? maskReviewLine(input,literals) : automaticReviewChapters([{title:'',paragraphs:[input]}],row,product)?.[0]?.paragraphs[0]; }
      catch { safe=null; }
      if (safe && !unsafeContext.test(safe) && !/\p{L}/u.test(withoutDomainTerms(safe.replace(/\[가림\](?:님|씨)?/gu,' ')).replace(/[가-힣]/gu,''))) {
        return safe;
      }
    }
    return null;
  }
  const protect=proseFilter(literals,questions,!!advice);
  const count=value=>Array.from(value.replace(/\[가림\]|\s/gu,'')).length;
  let volume=0, segments=0, retained=0, characters=0, visible=0, previousVisible=0;
  let bodySentences=0, hiddenSentences=0, maskedSentences=0, hiddenTitles=0;
  let previousHiddenSentences=0, previousHiddenTitles=0;
  function part(input,body) {
    if (!input.trim()) return input;
    if (++segments>3000) throw Error();
    const before=previous(input,body);
    const after=protect(input,body,advice ? null : before);
    if (body) {
      bodySentences++;
      characters+=count(input);
      if (before) previousVisible+=count(before);
      else previousHiddenSentences++;
      if (!after) hiddenSentences++;
      else {
        visible+=count(after);
        if (after.includes('[가림]')) maskedSentences++;
        if (han.test(after) && count(after)>=6) retained++;
      }
    } else if (!before) previousHiddenTitles++;
    return after || omitted;
  }
  function line(value,body) {
    if (typeof value!=='string' || (volume+=value.length)>250000) throw Error();
    return value.split(/(?<=[.!?。！？])(?=\s)|(?<=\n)/u).map(s=>part(s,body)).join('').replace(/(?:\[문장 가림\]\s*){2,}/gu,omitted+' ');
  }
  const safe=chapters.map((chapter,index)=>{
    const title=line(chapter.title,false);
    const hideTitle=title.includes(omitted);
    if (hideTitle) hiddenTitles++;
    const paragraphs=chapter.paragraphs.map(value=>line(value,true));
    return {title:hideTitle ? String(index+1)+'장' : title,paragraphs};
  });
  if (!retained || !characters) return null;
  const ratio=n=>Math.min(100,Math.round(n*1000/characters)/10);
  return {chapters:safe,maskReview:'partial',hiddenSentences,
    maskStats:{bodyVisiblePercent:ratio(visible),hiddenSentences,maskedSentences,bodySentences,hiddenTitles,
      previousVisiblePercent:ratio(previousVisible),previousHiddenSentences,previousHiddenTitles}};
}

export function reviewReading(chapters,row,product,decision,requested=false) {
  const blocked={chapters:null,maskReview:'held'};
  if (!chapters?.length) return blocked;
  if (decision!=null) {
    const approved=decision.approved===true && maskedChapters(chapters,decision,row);
    return approved ? {chapters:approved,maskReview:'approved'} : blocked;
  }
  const strict=automaticReviewChapters(chapters,row,product);
  if (strict && !strict.some(c=>[c.title,...c.paragraphs].some(sensitiveContext))) return {chapters:strict};
  try {
    const basis=eligibleInput(chapters,row,product);
    if (!basis) return blocked;
    if (!requested) return {chapters:null,maskReview:'available'};
    return inspect(chapters,row,product,basis) || blocked;
  } catch { return blocked; }
}
