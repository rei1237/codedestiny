// Only source-side fields that can identify a person or quote their question.
// These values participate in redaction; none are returned as metadata.
const inputRoots = ['birthInfo', 'partnerInfo', 'inputSummary', 'generationSnapshot.input',
  'llmMeta.resumeBody', 'llmMeta.input', 'snapshot.natalInput.personA', 'snapshot.natalInput.personB'];
const inputKeys = ['name','nickname','userName','birthDate','birthTime','birthPlace.name','birthPlace.label','birthPlace.city',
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
  const participants = consultation?.relationship?.participants;
  if (Array.isArray(participants)) {
    for (const participant of participants) add(participant.name,true);
  } else if (participants) {
    add(participants.self,true);
    add(participants.partner,true);
  }
  for (const question of privateQuestions(row)) add(question);
  return [...values].filter(Boolean).sort((a,b)=>b.length-a.length);
}

// No network, model or second copy of the result. All changes are replacements of
// original spans. Ambiguous identifiers hide the record rather than returning a partial book.
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\+82[- .]?(?:\(0\))?[- .]?(?:10|2|[3-6]\d)|0(?:1[016789]|2|[3-6]\d))[- .]?\d{3,4}[- .]?\d{4}\b/gi;
const preciseDate = /(?:19|20)\d{2}\s*(?:년\s*|[-./]\s*)\d{1,2}\s*(?:월\s*|[-./]\s*)\d{1,2}(?:\s*일)?/g;
const preciseTime = /(?:(?:오전|오후|새벽|아침|저녁|밤)\s*)?\d{1,2}(?:\s*:\s*\d{2}(?::\d{2})?|\s*시\s*\d{1,2}\s*분)|(?:오전|오후|새벽|아침|저녁|밤)\s*\d{1,2}\s*시/g;
const confidential = /[\p{Cf}\p{Co}]|[\u1100-\u11ff\u3131-\u318e]|https?:|www\.|@|(?:\d[\s().+-]*){7}|위도|경도|주민등록|계좌번호|(?:연락처|전화번호|카톡|카카오톡|인스타|아이디|상세주소|거주지|번지|우편번호)|(?:아파트|오피스텔|학교|병원|주식회사)\s*[\d가-힣]+(?:동|호|지점)|[가-힣]+(?:대로|로|길)\s*\d|(?:시스템\s*프롬프트|system\s*prompt|user\s*input)|[<>]/iu;
const unknownName = /(?:^|[\s("'“‘])(?:김|박|최|윤|권|황|송|류|홍|백|허|남궁|황보|제갈)[가-힣]{2}(?:에게|한테|씨|님|이가|이와|이랑|은|는|의|과|와|이|가)?(?=[\s,.:!?…”’)]|$)/u;
const privateContext = /(?:[가-힣]{2,}(?:대학교|초등학교|중학교|고등학교|병원|주식회사|상사|아파트|특별시|광역시)|[가-힣]{2,}[시군구]\s+[가-힣]{2,}[동읍면리]|[가-힣]{2,}동\s*\d|혈액형|환자번호|주민번호|[가-힣]{2,}(?:팀장|과장|부장|대리)\s*님|(?:출생|태어난|생년월일|생시).{0,16}\d)/u;
const genericHonorific = /(?:고객|회원|내담자|상담자|부모|선생|부처|하느|하나|상대방?)님/g;
const personalAddress = /[가-힣]{2,8}(?:\s*씨(?:께|는|가|와|의)?(?=[\s,.!?]|$)|님(?:께|의|은|이|과|을)?(?=[\s,.!?]|$))|(?:본명|실명|닉네임|별명|이름은|성함은)|(?:다니는|재직\s*중인)\s+[가-힣A-Za-z]+(?:학교|회사|병원)/u;
function privateQuestions(row) {
  const consultation = row.snapshot?.analysis?.consultation;
  const texts = [row.consultation?.situation,row.consultation?.question,row.topic,row.snapshot?.analysis?.question,
    consultation?.question,row.generationCheckpoint?.followup?.question,row.snapshot?.tarotInputs?.options?.a,
    row.snapshot?.tarotInputs?.options?.b,...(row.consultation?.focusQuestions || [])];
  for (const root of inputRoots) {
    for (const key of ['question','topic','consultationTopic','concern']) texts.push(read(read(row,root),key));
  }
  for (const entry of [...(consultation?.questions || []),...(row.consultation?.questions || [])]) {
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
export function automaticReviewChapters(chapters,row) {
  if (!chapters?.length || !row) return null;
  const locale = row.snapshot?.locale || row.result?.expertMeta?.locale || row.deliveryMeta?.locale ||
    row.locale || row.llmMeta?.locale || row.llmMeta?.resumeBody?.locale || row.llmMeta?.input?.locale;
  if (locale && locale !== 'ko') return null;
  try {
    const literals = sourceLiterals(row);
    // A legacy projection with no original input cannot establish which names or questions were supplied.
    if (!literals.length) return null;
    if (!privateQuestions(row).every(genericQuestion)) return null;
    function redact(line) {
      if (line.normalize('NFKC') !== line && /[\uFF01-\uFFEF\u1100-\u11FF]/u.test(line)) throw Error();
      let visible = line;
      for (const value of literals) visible = visible.split(value).join(mask);
      visible = visible.replace(contact,mask).replace(preciseDate,mask).replace(preciseTime,mask);
      const residual = visible.replace(genericHonorific,'').replaceAll(mask,'');
      const possiblePersonalName = /(?:^|[\s"'“‘(])(?:[이정강조장임한신서안전고문양손배][가-힣]{2}(?=(?:과|와|한테|에게)(?:서|는|도)?[\s,.!?)]|이라는\s*사람)|[가-힣]{2,4}(?=이라는\s*사람))/u;
      const birthOrLocation = /(?:\d{2,4}|[가-힣]{2,8})년생|\d{1,2}\s*월\s*\d{1,2}\s*일.{0,8}(?:생일|태어|출생)|\d{1,3}\.\d{4,}|[가-힣]+(?:특별자치도|특별자치시|구청|번길)|\d+\s*동\s*\d+\s*호/u;
      if (confidential.test(residual) || birthOrLocation.test(residual) || privateContext.test(residual) || personalAddress.test(residual) || possiblePersonalName.test(residual) ||
          unknownName.test(residual)) throw Error();
      // Mixed-language names, handles or external instructions cannot be certified by the Korean rules.
      const domainTerms = /\b(?:MBTI|AI|PDF|[EI][NS][FT][JP]|The Moon|The Sun|The Star|The Fool|The World)\b/g;
      const letters = residual.replace(domainTerms,'').match(/\p{L}/gu) || [];
      if (letters.some(letter => !/^[가-힣]$/.test(letter))) throw Error();
      return visible;
    }
    return chapters.map(chapter=>({title:redact(chapter.title),paragraphs:chapter.paragraphs.map(redact)}));
  } catch { return null; }
}
