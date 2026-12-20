import { withoutDomainTerms } from './review-domain-terms.js';

// Only source-side fields that can identify a person or quote their question.
// These values participate in redaction; none are returned as metadata.
const inputRoots = ['birthInfo', 'partnerInfo', 'inputSummary', 'generationSnapshot.input',
  'llmMeta.resumeBody', 'llmMeta.input', 'snapshot.natalInput.personA', 'snapshot.natalInput.personB'];
const inputKeys = ['originalCalendar.date','name','nickname','userName','birthDate','birthTime','birthPlace.name','birthPlace.label','birthPlace.city',
  'email','phone','question','topic','consultationTopic','concern'];
export const privateReviewPaths = [...inputRoots.flatMap(root => inputKeys.map(key => root + '.' + key)),
  'snapshot.tarotInputs.options.a','snapshot.tarotInputs.options.b','topic','consultation.situation','consultation.question','consultation.questions','consultation.focusQuestions',
  'snapshot.analysis.question','snapshot.analysis.consultation.question','snapshot.analysis.consultation.questions.text',
  'snapshot.analysis.consultation.relationship.participants','generationCheckpoint.followup.question'];

const mask = '[가림]';
const read = (object, path) => path.split('.').reduce((value, key) => value?.[key],object);
const placeholders = new Set(['나','본인','상대','상대방','고객','당신','모름','미상']);
export function sourceLiterals(row) {
  const values = new Set();
  function add(text, name = false) {
    if (text == null) return;
    if (typeof text !== 'string') throw Error('unexpected private field');
    const value = text.trim();
    if (!value || placeholders.has(value)) return;
    values.add(value);
    if (name && /^[가-힣]{3}$/.test(value)) values.add(value.slice(1)); // Given-name address in a later paragraph.
    if (name && /^[a-z]+(?: [a-z]+)+$/i.test(value)) value.split(' ').forEach(part => values.add(part));
    if (!name && value.length > 3) values.add(value.replace(/[?!.。？！]+$/u,''));
  }
  for (const root of inputRoots) {
    const profile = read(row,root);
    for (const key of inputKeys) add(read(profile,key),['name','nickname','userName'].includes(key));
  }
  const consultation = row.snapshot?.analysis?.consultation;
  for (const participants of [consultation?.relationship?.participants,row.previousReviewInput?.consultation?.relationship?.participants]) {
    if (Array.isArray(participants)) {
      for (const participant of participants) add(participant.name,true);
    } else if (participants) {
      add(participants.self,true);
      add(participants.partner,true);
    }
  }
  for (const question of privateQuestions(row)) add(question);
  return [...values].filter(Boolean).sort((a,b)=>b.length-a.length);
}

// No network, model or second copy of the result. All changes are replacements of
// original spans. Ambiguous identifiers hide the record rather than returning a partial book.
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\+82[- .]?(?:\(0\))?[- .]?(?:10|2|[3-6]\d)|0(?:1[016789]|2|[3-6]\d))[- .]?\d{3,4}[- .]?\d{4}\b/gi;
const personalNumber = /(?<!\d)\d{6}[ -]?[1-8]\d{6}(?!\d)/g;
const preciseDate = /(?:19|20)\d{2}\s*(?:년\s*|[-./]\s*)\d{1,2}\s*(?:월\s*|[-./]\s*)\d{1,2}(?:\s*일)?/g;
const preciseTime = /(?:(?:오전|오후|새벽|아침|저녁|밤)\s*)?\d{1,2}(?:\s*:\s*\d{2}(?::\d{2})?|\s*시\s*\d{1,2}\s*분)|(?:오전|오후|새벽|아침|저녁|밤)\s*\d{1,2}\s*시/g;
const confidential = /[\p{Cf}\p{Co}]|[\u1100-\u11ff\u3131-\u318e]|https?:|www\.|@|(?:\d[\s().+-]*){7}|위도|경도|주민등록|계좌번호|(?:연락처|전화번호|카톡|카카오톡|인스타|아이디(?!어(?:를|가|는|와|도|에|의|로|에서|입니다|만|들의|처럼|하고|보다|까지|부터|인)?(?:[\s,.!?]|$))|상세주소|거주지|번지|우편번호)|(?:아파트|오피스텔|학교|병원|주식회사)\s*[\d가-힣]+(?:동|호|지점)|[가-힣]+(?:대로|로|길)\s*\d|(?:시스템\s*프롬프트|system\s*prompt|user\s*input)|[<>]/iu;
const unknownName = /(?:^|[\s("'“‘])(?:김|박|최|윤|권|황|송|류|홍|백|허|남궁|황보|제갈)[가-힣]{2}(?:에게|한테|씨|님|이가|이와|이랑|은|는|의|과|와|이|가)?(?=[\s,.:!?…”’)]|$)/u;
const privateContext = /(?:[가-힣]{2,}(?:대학교|초등학교|중학교|고등학교|병원|주식회사|상사|아파트|특별시|광역시)|[가-힣]{2,}[시군구]\s+[가-힣]{2,}[동읍면리]|[가-힣]{2,}동\s*\d|혈액형|환자번호|주민번호|[가-힣]{2,}(?:팀장|과장|부장|대리)\s*님|(?:출생|태어난|생년월일|생시).{0,16}\d)/u;
const genericHonorific = /(?:고객|회원|내담자|상담자|부모|선생|부처|하느|하나|상대방?)님/g;
const personalAddress = /[가-힣]{2,8}(?:\s*씨(?:께|는|가|와|의)?(?=[\s,.!?]|$)|님(?:께|의|은|이|과|을)?(?=[\s,.!?]|$))|(?:본명|실명|닉네임|별명|이름은|성함은)|(?:다니는|재직\s*중인)\s+[가-힣A-Za-z]+(?:학교|회사|병원)/u;
// Mask compound identifiers before matching a shorter name inside them.
export function hideIdentifiers(line,literals) {
  let text = line.normalize('NFC').replace(contact,mask).replace(personalNumber,mask)
    .replace(preciseDate,mask).replace(preciseTime,mask);
  for (const raw of literals) {
    const literal = raw.normalize('NFC');
    if (/[A-Za-z]/.test(literal) && literal.length <= 256) {
      const escaped = literal.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');
      text = text.replace(new RegExp(escaped,'giu'),mask);
    } else text = text.split(literal).join(mask);
  }
  return text;
}
export function privateQuestions(row) {
  const consultation = row.snapshot?.analysis?.consultation;
  const original = row.previousReviewInput;
  const texts = [original?.question,original?.consultation?.question,row.consultation?.situation,row.consultation?.question,row.topic,row.snapshot?.analysis?.question,
    consultation?.question,row.generationCheckpoint?.followup?.question,row.snapshot?.tarotInputs?.options?.a,
    row.snapshot?.tarotInputs?.options?.b,...(row.consultation?.focusQuestions || [])];
  for (const root of inputRoots) {
    for (const key of ['question','topic','consultationTopic','concern']) texts.push(read(read(row,root),key));
  }
  for (const entry of [...(original?.consultation?.questions || []),...(consultation?.questions || []),...(row.consultation?.questions || [])]) {
    if (typeof entry === 'string') texts.push(entry);
    else if (typeof entry?.text === 'string') texts.push(entry.text);
    else throw Error('unsupported question shape');
  }
  return texts.filter(value => value != null && value !== '');
}

// A novel personal story can identify a third party even after literal masking.
// Automatically open only structured input or ordinary topic/questions built from
// these generic words. Other free input needs an independent decision bound to the book.
const genericWords = new Set(('전반 종합 일반 사주 운세 총운 연애 연애운 사랑 관계 궁합 재회 금전 재물 재물운 일 직장 이직 직업 사업 건강 가족 인생 ' +
  '올해 내년 이번 달 다음 앞으로 지금 제 저 내 나 저는 나의 상대 상대방 우리 어떤 어떻게 언제 무엇 무엇을 흐름 흐름이 흐름을 ' +
  '좋은 기회 시기 선택 방향 마음 조언 운이 궁금해요 궁금합니다 알고 싶어요 알려주세요 볼까요 될까요 어떨까요 어떤가요 어떨지 ' +
  'general career love wealth health relationship').split(/\s+/));
function genericQuestion(text) {
  if (typeof text !== 'string') return false;
  const words = text.replace(/[?.!？。！,]/gu,' ').trim().split(/\s+/);
  return words.every(word => genericWords.has(word) || genericWords.has(word.replace(/(?:에서는|에서|에는|으로|이|가|은|는|의|을|를|와|과|에)$/u,'')));
}
// Frozen public choices, not a client-supplied "custom question" flag. Keep
// historical choices here if the UI copy changes. Only exact matches qualify.
const newYearChoices = new Set([
  '올해 제 명식에서 가장 먼저 붙잡아야 할 흐름과, 무리하지 않아야 할 시기를 함께 짚어주세요.',
  '올해 인연이 열리는 결, 다시 다가오는 마음, 관계에서 서두르지 말아야 할 때를 깊게 봐주세요.',
  '올해 돈이 모이는 방식과 새는 자리, 수입을 키우기 좋은 달과 조심할 달을 짚어주세요.',
  '올해 일의 방향, 이직과 전환의 타이밍, 제 명식에 맞는 선택 기준을 봐주세요.',
  '올해 몸과 마음의 기운이 흔들리기 쉬운 시기와 회복을 도울 생활 리듬을 살펴주세요.',
  '올해 가족과 가까운 사람들 사이에서 풀리는 흐름과 조심해야 할 말의 결을 봐주세요.',
  '올해 공부, 자격, 성장운에서 힘을 써야 할 방향과 집중이 잘 열리는 시기를 봐주세요.',
]);
const lifeChoices = new Set(['전체 인생 흐름','사랑과 관계의 흐름','재물과 안정의 흐름','일과 커리어의 방향',
  '인간관계의 반복 장면','가족과 인연의 장','삶의 목적과 사명','전환점과 기회의 장']);
const fusionChoices = new Set(['삶의 전반적인 흐름','연애와 관계','일과 돈','마음과 회복']);
function publicChoice(product,row,text) {
  if (product==='life-book') return lifeChoices.has(text);
  if (product==='fusion') return fusionChoices.has(text);
  if (product!=='new-year' || typeof text!=='string' || text!==row.topic) return false;
  if (newYearChoices.has(text)) return true;
  return Number.isInteger(row.year) && row.year>=1900 && row.year<=2100 &&
    ['전체운','연애운','재물운','일과 직업운','건강운','인간관계','학업운'].some(label=>text===label+' 중심의 '+row.year+'년 신년운세');
}
export const structuredQuestion=(product,row,text)=>genericQuestion(text) || publicChoice(product,row,text);
export function automaticReviewChapters(chapters,row,product='') {
  if (!chapters?.length || !row) return null;
  const locale = row.snapshot?.locale || row.result?.expertMeta?.locale || row.deliveryMeta?.locale ||
    row.locale || row.llmMeta?.locale || row.llmMeta?.resumeBody?.locale || row.llmMeta?.input?.locale;
  if (locale && locale !== 'ko') return null;
  try {
    const literals = sourceLiterals(row);
    // A legacy projection with no original input cannot establish which names or questions were supplied.
    if (!literals.length) return null;
    const questions=privateQuestions(row);
    if (!questions.every(text=>structuredQuestion(product,row,text))) return null;
    // A menu choice alone is insufficient evidence for redacting a person's name.
    if (questions.some(text=>!genericQuestion(text)) && ![row.birthInfo,row.generationSnapshot?.input].some(p=>p?.birthDate || p?.name)) return null;
    const fixedInput = questions.every(text=>publicChoice(product,row,text)) &&
      (product==='new-year' && publicChoice(product,row,row.topic) && !!row.birthInfo?.birthDate ||
       product==='fusion' && !!row.generationSnapshot?.input?.birthDate ||
       product==='human-design' && !!row.birthInfo?.birthDate);

    const redact=line=>maskReviewLine(line,literals,fixedInput);
    return chapters.map(chapter=>({title:redact(chapter.title),paragraphs:chapter.paragraphs.map(redact)}));
  } catch { return null; }
}

export function maskReviewLine(line,literals,fixedInput=false) {
  if (line.normalize('NFKC') !== line && /[\uFF01-\uFFEF\u1100-\u11FF]/u.test(line)) throw Error();
  let visible = hideIdentifiers(line,literals);
  if (fixedInput) {
    // A short surname-like word in an impersonal report is still masked.
    // Never release uncertain words, addresses, foreign names or direct forms of address.
    if (privateContext.test(visible) || personalAddress.test(visible.replace(genericHonorific,'')) ||
        /(?:이라는 사람|라는 사람|친구|동료|상사)\s*[가-힣]{2,4}(?:에게|한테|씨|님|와|과)/u.test(visible)) throw Error();
    visible = visible.replace(/(^|[\s("'“‘])(?:김|박|최|윤|권|황|송|류|홍|백|허|남궁|황보|제갈)[가-힣]{2}(?:은|는|의|이|가)?(?=[\s,.:!?…”’)]|$)/gu, '$1'+mask)
      .replace(/(^|[\s"'“‘(])(?:[이정강조장임한신서안전고문양손배][가-힣]{2})(?=(?:과|와)(?:서|는|도)?[\s,.!?)])/gu,'$1'+mask);
  }
  const residual = visible.replace(genericHonorific,'').replace(/\[가림\](?:님|씨)?/gu,' ');
  const possiblePersonalName = /(?:^|[\s"'“‘(])(?:[이정강조장임한신서안전고문양손배][가-힣]{2}(?=(?:과|와|한테|에게)(?:서|는|도)?[\s,.!?)]|이라는\s*사람)|[가-힣]{2,4}(?=이라는\s*사람))/u;
  const birthOrLocation = /(?:\d{2,4}|[가-힣]{2,8})년생|\d{1,2}\s*월\s*\d{1,2}\s*일.{0,8}(?:생일|태어|출생)|\d{1,3}\.\d{4,}|[가-힣]+(?:특별자치도|특별자치시|구청|번길)|\d+\s*동\s*\d+\s*호/u;
  if (confidential.test(residual) || birthOrLocation.test(residual) || privateContext.test(residual) || personalAddress.test(residual) || possiblePersonalName.test(residual) ||
      unknownName.test(residual)) throw Error();
  // Mixed-language names, handles or external instructions cannot be certified by the Korean rules.
  const letters = withoutDomainTerms(residual).match(/\p{L}/gu) || [];
  if (letters.some(letter => !/^[가-힣]$/.test(letter))) throw Error();
  return visible;
}
