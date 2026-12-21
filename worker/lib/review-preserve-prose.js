import { withoutDomainTerms } from './review-domain-terms.js';
import { hideIdentifiers, maskReviewLine } from './result-review-privacy.js';


// Work on one original sentence at a time. A redaction is either an exact
// substitution, or a hold for the whole sentence. Never generate replacement prose.

const fold=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const organization=/(?:주식회사|㈜|[가-힣]{2,18}(?:주식회사|대학교|고등학교|중학교|초등학교|연구소|병원|의원|성당|교회|법인|초교|중고교|빌딩|아파트|오피스텔|지점|영업팀|물류센터|학원|공단|시청|구청|본부|유치원)|[가-힣]{2,18}(?:기업|회사|상사|재단|센터|그룹|식당|은행|공사)(?:에서|에다니|에입사|직원|근무)|재직중|다니는회사|다니는학교|근무지|직장명)/u;
const workplaceKey=text=>fold(text.replace(/(^|\s)(?:정의된|열린|미정의|아즈나|헤드|목|지|감정|비장|루트|천골|의지|자아|심장|뿌리|머리|태양신경총)\s+센터에서(?=\s|$)/gu,'$1센터흐름'));
const personal=/(?:주민등록|여권번호|아이디는|카카오톡|카톡|계좌|통장번호|카드번호|우편번호|실명|본명(?!숙)|닉네임|별명|성함|상호명|학번|환자번호|정확한주소|집주소|상세주소|동호수|생년월일|(?<!기)본적|태어난곳|태어난시|거주지|거주중|군번|면허증|소셜계정|기숙사|재학중|장애등급|혈액형|가족력|치료를받|치료중|진단받|진단을|수술을|복용중|복용하|의료기록|처방받|입원중|임신중|성관계|불륜|외도|가정폭력|성폭력|학대|자살|자해|암투병|송금|고소장|피고인|형사사건|파산신청|전과기록|종교는|지지정당|잘려서|해고됐|해고되|해고당|대출금|전세금|계약금|연봉은|월급은|채무액|[일이삼사오육칠팔구십백천만억]{2,}원)/u;
const places=/(?:서울|인천|부산|울산|대전|광주|대구|세종|수원|강남구|강북구|송파구|제주|경기도|강원도|충청[남북]도|경상[남북]도|전라[남북]도|특별시|광역시|특별자치|[가-힣]{2,18}(?:시|군|구)[가-힣]{2,18}(?:동|읍|면|리)(?:에살|에서|번지|\d)|[가-힣]+(?:번길|대로)\d|\d동\d+호|출신지|고향은|사는곳|살고있는곳)/u;
const numberRisk=/(?:\d{5,}|\d{2,4}년생|\d+살(?:에|인|이|의|입니다)|\d+세(?:인|이신|입니다)|\d+(?:만원|억원|천원|원짜리|번지|호실|학번|학년)|(?:생일|생시|출생|태어난|생년|생신).{0,14}\d|\d+월\d+일(?:출생|태어|생일)|\d{1,3}[.]\d{4,})/u;
const story=/(?:사연에서|말씀하신|말씀해주신|적어주신|보내주신|질문하신|질문자|고객님의질문|여쭤보신|알려주신|고민하신|언급하신|물어보신|전해주신|다고하셨|셨다니|셨군요|셨잖|셨던|주셨던|라고하신|에서일하|이혼했|재혼했|임신했|결혼했|졸업했|입사했|퇴사했|재직하|헤어졌|만나셨|사귀고있|퇴사를했|동거중|동거를|이혼소송|재혼중|파견직|입사한|임신한|사귀는사이)/u;
const kin=/(?:남편|아내|아들|따님|딸이|아버지|어머니|부모님|여자친구|남자친구|형제|자녀|애인|남친|여친|교수님|팀장님|직장상사|동료분|친구분|그녀가|그분이)/u;
const neutral=/^(?:자신|사람|상대|상대방|관계|운세|올해|내년|오늘|중요|정리|안정|강점|시간|변화|지금|하루|기운|에너지|나중|가능성|감정|상황|시작|조금|마음|쪽으로|생각|결정|선택|재성|성향|인연|운명|속도|기회|기준|기질|흐름|표현|대화|중심|여유|행동|조율|신뢰|사주|오행|명식|재물|일간|직장|대운|목표|생활|금전|금전운|일상|가족|건강|일정|사업|학업|연애|올해의|기본|원국|궁합|경향|준비|확인|타로|정보|기억|반복|과정|조언|안내|부담|방향|스스로|행운|자연|속마음|궁금|앞으로|조심|필요|있어요|습니다|알려줘|주세요|보세요|이번|궁금해요|싶어요|당신|자기|계획|결과|현실|대상|자미두수|숙요점|베다점|별자리|행성|카드|별빛|해석|하우스|좋아요|도움|승부|성장|전환|주변|달빛|상담|첫째|둘째|자신감|연락|습관|사랑|경제|자연스럽게|성격|경험|방식|운동|의견|방법|해결|내면|중요한|필요한|편안한|계절|기본적|시기|정도|약속|유지|주의|업무|공간|영향|잠시|성공|운영|일주|지지|천간|일지|월지|감각|매력|감정적|노력|요즘|서로|생활비|일단|기분|균형|장점|단점|안정감|최선|장기적|이동|이성|자신만|작은|앞선|그대로|상대에게|가까운|소통|본인|목소리|첫인상|선생님|고객|회원|내담자|상담자)$/u;
const particle=/(?:와의|과의|에게는|으로는|에게서|이랑|에게|한테|께서|에서는|에서|으로|와|과|이|가|은|는|의|을|를|께|님|씨|에)$/u;
const address=/(?:^|[^\p{L}])([가-힣]{2,5})\s*(?:님|씨|군|양)(?:께서|에게|과|와|께|은|는|의|이|가|을|를)?(?=\s|[.!?,]|$)/gu;
const associated=/(?:친구|동료|상사|동생|남친|여친|대리|과장|파트너|배우자|학생|연인|교사|후배|선배)\s*[가-힣]{2,5}(?:에게|한테|씨|님|와|과|의|이랑|라는|이라고)(?=\s|[,.!?]|$)/u;
const nameLike=/(?:^|[\s("'“‘])([이정강조장임한신서안전고문양손배오유차우민하지진심노성주공나백권김박최윤송홍황류허남도변곽][가-힣]{2})(에게|한테|과|와|이랑|씨|님|께서|의|은|는|이|가|을|를)?(?=[\s,.:!?…”’)]|$)/gu;
const suspected=/(?:[가-힣]{2,4}(?:이라는사람|라는사람|이란사람)|[가-힣]{2,4}(?:팀장|과장|부장|대리)님)/u;
const probableName=/(?:^|[\s"'(])(?!(?:좋은지|맞은지|많은지|같은지|높은지|낮은지|작은지|싶은지|받은지|없는지|짧은지|깊은지|남은지)(?=[\s,.!?]|$))(?:[가-힣](?:서연|가람|민수|지훈|지민|서준|서윤|민준|수빈|현우|지은|지영|하윤|지우|예진|도현|수진|유진|지현|주원|지원|은지|지수|은영|현진|수현|민지|현수|준호|영수|재훈|서진|예원|재민|태희|도윤))(?:이랑|에게|한테|씨|님|이|가|과|와|의|은|는|을|를)?(?=[\s,.:!?)]|$)/u;
const splitName=/(?:^|[\s"'(])(?:[가-힣]\s+){2,}[가-힣](?:과|와|은|는|의|씨|님|에게)?(?=[\s.!?,]|$)/u;
const skipUnsafe=/[\p{Cf}\p{Co}\p{Cs}\u1100-\u11ff\u3131-\u318e]|https?:|www\.|(?:system\s*prompt|user\s*input)|[<>@]|(?:\d[\s().+-]*){7}/iu;

// The same topic or grammatical ending can occur in thousands of readings.
// Never exempt a direct question, input name, or a long quotation on this basis.
const topics=new Set((
  '역할 친구 동료 연인 결혼 재회 연애운 인간관계 애정 남자 여자 배우자 우정 대인관계 사이 직업 직업운 직장운 '+
  '재물운 이직운 건강운 적성 진로 재정 자산 커리어 시험운 합격운 사업운 전반 전체 종합 총운 전반적 '+
  '전체적 관련 중심 위주 구체적 가장 어떤 어떻게 언제 어디 무엇 대한 대해 궁금합니다 알려주세요 '+
  '싶습니다 있을까요 있나요 있는 하는 하고 같은 되는 계속 싶은 싶은데 자세히 우리 나는 제가 '+
  '앞날 앞으로 어떤지 정말 너무 일반 조금 이번 보이는 궁금한 궁금해서 얼마나 무엇인지 '+
  '지금부터 가까운 싶고 알아보고 알고 보고 싶어요 생길지 어떻게 해야 앞으로의 다른 어떤가요 '+
  '관해서 변할지 이유 모습 부분 사람들 상대방과 만남 미래 과거 특징 성격 잘되는 원하는 가능 여부 '+
  '별자리 자미두수 명궁 재백궁 관록궁 부부궁 본명숙 숙요점 행성 사주팔자 리딩 조언 운세 오행 십성'
).split(/\s+/u));
const topicWord=word=>neutral.test(word) || topics.has(word) || ordinary.test(word);

// Only recover guidance with distinct, bounded subjects. A direct account,
// named party or a quotation still needs review even if a subject is known.
const guidance=/(?:흐름|기운|성향|경향|기질|마음|조언|선택|속도|대화|감정|관계|에너지|카드|명궁|보세요|필요|가능성|신호|기준|방향|준비|결정|중요|유리|주의|확인|경계|생각|균형|변화|도움|조율|정리|판단|의미|성장|기회|시기|살펴|집중|현실|행동|고민|표현|안정|반복|이야기|핵심|미래|현재|상대|예상|연락|차분|상황|문제|드러|보여|보입니다)/u;
const account=/(?:했|하셨|였|이었|셨|겪|다니|만났|근무|직장|직원|의사|재직|출근|입사|퇴사|이직|취업|계약|치료|진료|환자|진단|수술|입원|의료|복용|결혼|이혼|거주|살고|살았|가족|이름|성함|사연|주소|연락처|말씀|저는|제가|저희|우리집|에게|한테|이라는사람|라는사람|씨|[0-9])/u;
function generalGuidance(text) {
  const clean=text.replace(maskedSpan,' ')
    .replace(/(?:상대방?|사람들?|자신|스스로|서로|누구|모두|타인|당신|본인|여러분|연인|나)에게/gu,'')
    .replace(/(^|\s)\d{1,2}(?:개월|주간|하우스|번째|번 카드|가지|주일|일간|년간|년 후|달 후)/gu,'$1');
  return guidance.test(clean) && !account.test(fold(clean)) && !clean.includes('님') && !/[“”‘’「」『』"']/u.test(text);
}

// Removing a title or a prefix must not turn a short name into a
// grammatical subject, or separate a person's Korean and Latin names.
function redactAmbiguousNouns(text) {
  return text.replace(/(^|[\s,])([가-힣]{2,6}?)(이랑|랑|와|과|의|에서|은|는|이|가)(?=[\s,.!?]|$)/gu,(hit,left,word,suffix)=>{
    if (topicWord(word) || grammar.test(word) || grammar.test(word+suffix) || topicWord(word+suffix)) return hit;
    return left+'[가림]'+suffix;
  });
}
function possibleParty(text) {
  if (/[가-힣]+(?:약국|마을|상가|읍|동|지점|센터|은행|본점)(?:에서|에|로|으로)/u.test(text)) return true;
  for (const [,word] of text.matchAll(/(?:^|[\s,])([가-힣]{2,4})(?:에게|한테|이랑|랑|와|과|의|씨|님|에서)(?=[\s,.!?]|$)/gu)) {
    if (!topicWord(word) && !grammar.test(word)) return true;
  }
  return false;
}

// A compact workplace match can join an ordinary modifier to a topic.
// Redact the whole noun phrase, including an ambiguous modifier. Never
// detach an unclassified name from a bare title or exempt an arbitrary place.
const subject=/(^|\s)(?:([가-힣]{1,10})\s+)?(병원|[가-힣]{1,6}원장)(에서는|에서도|에서|으로|이라면|처럼|보다|은|는|이|가|를|을|의|에|로|도|만)?(?=\s|[,.!?]|$)/gu;
const modifier=/^(?:이|그|저|다른|새로운|해당|어떤|큰|두|한|작은|새|기존|같은|어느|현재|지금|좋은|가까운|여러|특정|첫|각)$/u;
function hideQuestionSubject(text,questions) {
  if (!/(?:병원|원장)/u.test(text) || !generalGuidance(text)) return text;
  const result=text.replace(subject,(hit,left,prior,word,ending='',offset)=>{
    if (prior && (probableName.test(prior) || organization.test(prior) || highRisk(prior))) return hit;
    if (suspected.test(fold(text)) || associated.test(text)) return hit;
    if (!questions.some(q=>q.includes(word))) return hit;
    const next=text.slice(offset+hit.length).trimStart().split(/[\s,.!?]/u)[0];
    if (/^[가-힣]{2,4}(?:은|는|이|가)$/u.test(next) && !topicWord(next.replace(particle,'')) && !grammar.test(next)) return hit;
    if (!ending &&
        !topicWord(next.replace(particle,'')) && !/^(?:입장|자리|책임|태도|관점|자질|리더십|분야|방식|문제|일|운|준비|과정|관련|업무|직책|진출|자격|제안|직위|목표|방향|경로|시기|활동|후보|정도)(?:은|는|이|가|의|와|과|을|를|에|에서|에는|로|으로|도|만)?$/u.test(next)) return hit;
    if (/^[가-힣]{2,4}(?:와|과|의|에게|한테|이랑|씨|님)$/u.test(next) && !topicWord(next.replace(particle,''))) return hit;
    const keep=prior && (modifier.test(prior) || topicWord(prior.replace(particle,'')));
    if (prior && !keep && offset>0) {
      const before=text.slice(0,offset).trimEnd().split(/\s/u).at(-1);
      if (before && !/[,.:!?]$/u.test(before) && !topicWord(before.replace(particle,'')) &&
          !grammar.test(before) && !/^(?:\[가림\]님?(?:의|이|은|과|께서)?|[가-힣]+(?:에서|하면|해도|보다|때는|으로|처럼|지만|하는|되는|있는|없는))$/u.test(before)) return hit;
    }

    const prefix=keep ? hit.slice(0,hit.length-word.length-ending.length) : left;
    return prefix+'[가림]'+ending;
  });
  return result===text ? text : redactAmbiguousNouns(result);
}

// A hit spanning separators might be an intentionally split identifier.
// Hold those and named narratives. Remove separated ambiguous words in full
// only when the remaining explanation passes the same contextual checks.
function questionFilter(questions) {
  const parts=new Set(), quotes=new Set();
  for (const input of questions) {
    const q=fold(input);
    for(let i=0;i+7<=q.length;i++) quotes.add(q.slice(i,i+7));
    for(const word of input.normalize('NFKC').match(/[가-힣]{2,}/gu)||[]) {
      const root=word.replace(particle,'');
      if (root.length>=2 && root.length<=8 && !topicWord(word) && !topicWord(root)) parts.add(root);
    }
  }
  return (flat,masked,body,originalKey)=>{
    for(let i=0;i+7<=originalKey.length;i++) if(quotes.has(originalKey.slice(i,i+7))) return null;
    const hits=[...parts].filter(part=>flat.includes(part));
    if (!hits.length) return masked;
    if (/[“”「」『』"']/u.test(masked)) return null;
    const multiple=hits.length>1;
    if (multiple && (hits.length>6 || !body || !generalGuidance(masked))) return null;
    let removed=0, named=false, end=-1;
    const covered=new Set();
    let candidate=masked.replace(/\[가림\]|[가-힣]+/gu,(word,offset)=>{
      if (word==='[가림]') return word;
      const matches=hits.filter(token=>word.includes(token));
      if (!matches.length) return word;
      for (const token of matches) {
        covered.add(token);
        if (word.startsWith(token) && /^(?:의|이와|이는|이가|이랑|님|씨|께서|에게|한테|라는|이라고|와|과)/u.test(word.slice(token.length))) named=true;
      }
      if (end>=0 && !/[가-힣]/u.test(masked.slice(end,offset))) named=true;
      end=offset+word.length;
      removed++;
      return '[가림]';
    });
    if (multiple) candidate=redactAmbiguousNouns(candidate);
    const residual=candidate.replace(maskedSpan,' ');
    if (multiple && possibleParty(residual)) return null;
    const rest=fold(residual);
    if (named || covered.size!==hits.length || hits.some(token=>rest.includes(token))) return null;
    if (multiple) return removed<=5 && rest.length>=16 && guidance.test(residual) && !uncertain(contextCopy(mechanics(residual)),true) ? candidate : null;
    return removed===1 && rest.length>=12 ? candidate : null;
  };
}

// Words with a common surname prefix are frequently ordinary Korean nouns.
// Keep well-known vocabulary. Redact isolated ambiguous tokens in otherwise
// impersonal prose. Personal context and likely people's names still hold.
const ordinary=/^(?:정확한|정확히|정리한|중요한|지나친|필요한|이러한|이상적|이상형|이유로|이라고|이라는|이어서|이해할|자신감|자신만|자연스|시너지|고민해|장기적|전체적|하나씩|하나하나|차분한|지금껏|현실적|직접적|감정적|안정적|강력한|구체적|적극적|개인적|판단력|추진력|잠재력|표현력|창의력|집중력|에너지|가능성|강박적|상대방|상대적|사회적|심리적|실질적|정서적|정신적|긍정적|부정적|관계성|경제적|이성적|일시적|한마디|이야기|지속적|신중한|진정한|중심점|단계적|방향성|장단점|공통점|차이점|호기심|자존감|직관력|일주일|상반기|하반기|일상적|한동안|전반적|정체성|강인한|조화로|마무리|자미성|천기성|천동성|태음성|거문성|염정성|명왕성|천왕성|해왕성|상승궁|재백궁|관록궁|부부궁|부모궁|본명숙|일간별|금전운|직업운|재물운|연애운|건강운|주도권|유연성|최대한|최우선|최적의|최고의|최선의|최선을|최악의|최소한|최상의|최종적|확실한|기본적|지혜로|신뢰감|성장통|의사소통|고정된|이해관계|공감대|공감력|공간적|지속성|성취감|성실함|개인차|장거리|신체적)$/u;
const grammar=/(?:적인|하는|되는|스런|하게|라는|부터|처럼|에서|으로|까지|한다|하면|다가|있는|에게|스럽|세요|느낌|관계|하기|하지|하고|되어|정리|동안|운세|됩니다|움직임|리듬|체크)$/u;
function maskAmbiguities(line) {
  return line.replace(nameLike,(hit,name,suffix)=>{
    if (neutral.test(name) || neutral.test(name.replace(particle,'')) || ordinary.test(name) || grammar.test(name)) return hit;
    if (!suffix && !/^(?:김|박|최|윤|권|황|송|류|홍|백|허)/u.test(name)) return hit;
    return hit.replace(name,'[가림]');
  });
}

// A gloss in brackets is separable from its Korean explanation. Only the
// dictionary may release foreign text. Mask unrecognised annotations, never
// a name in direct address, a handle, or an arbitrary foreign sentence.
const annotation=/([가-힣][ \t]?)[(（]([\p{Script=Han}]{1,12}|[a-zA-Z][a-zA-Z /-]{0,44})[)）]/gu;
function hideUnknownGloss(text) {
  return text.replace(annotation,(hit,ko,foreign)=>{
    if (ko && !/\p{L}/u.test(withoutDomainTerms(foreign))) return hit;
    return ko+'([가림])';
  }).replace(/(^|[\s(·])([\p{Script=Han}]{1,8})(?=(?:의|가|에|와|과|를|을|이|은|는|으로|로)?(?:[\s)·,]|$))/gu,
    (hit,left,han)=>withoutDomainTerms(han)===han ? left+'[가림]' : hit);
}

// A one-syllable nickname followed by 님 also identifies a person.
// The first pass must defer to the same safe replacement on these lines.
const vocative=/(^|[^\p{L}\p{N}_])([가-힣]{1,6})님(?=(?:께서도|께서는|께서|에게는|에게|에게도|과의|과는|과|께|이|은|의|을|도|만|처럼|이라면|이라|한테|부터|까지|께도|이시라면|입니다|께는)?(?:[^\p{L}\p{N}_]|$))/gu;
const genericAddress=/^(?:고객|회원|내담자|상담자|선생|부모|상대방?|부처|하느|하나)$/u;
function concealAddress(text) {
  return text.replace(vocative,(hit,left,word)=>
    genericAddress.test(word)
      ? hit : left+'[가림]님');
}

// The noun before a removed address must not attach to the leftover 님 or
// particle. Preserve spacing in the displayed text. A separator exists only
// on the copy used for name recognition.
const maskedSpan=/\[가림\](?:[ \t]*(?:님|씨))?/gu;
function mechanics(text) {
  if (/(?:생년|년생|출생지|태어난|\d{2,4}\s*년|\d+\s*(?:월|시|분)|오전|오후|생시|새벽|거주)/u.test(text)) return text;
  // Narrow method labels only. No birth values, place or time statements.
  return text
    .replace(/(^|[\s(])출생[ \t]*차트(?=(?:의|에서|는|와|가|를|에|도|로|라는)?(?:\s|[).,!?:]|$))/gu,'$1차트')
    .replace(/(^|[\s(])출생[ \t]*시간(?=(?:에 따라|이 정확하지 않|이 불확실하|을 모를 때|에 따른|을 모르면|이 달라지면))/gu,'$1시각');
}

// Do not infer an identifying relationship from an ordinary grammatical
// subject. Direct references, third-party names and personal accounts stay held.
function contextCopy(text) {
  return text
    .replace(/(^|\s)(?:친구|동료)(?=(?:들(?:의|과|이|을|에게|도)?|처럼|로서|로는|로|가|는|의|와의|와|를|나|도|에게|에게는|한테|만|보다|라면|라고|라는|일|일수록|일수도|일지라도|인가|인데|이자|같은|사이)(?:\s|[,.:!?]|$))/gu,'$1상대')
    .replace(/(^|\s)(?:때 한 번|때 두 번|한 번 더|한 걸음 더|한 발 더|한 번 쯤|두 번 더|한 번 꼭|할 수 밖에|할 수 도|해 볼 수|해 낼 수|이 둘 중|그 중 한|또 한 번|그 한 번|한 번 쉴|한 발 앞)(?=\s|$)/gu,'$1잠시')
    .replace(/([가-힣](?:는|은|을|던|한|될|할|일|인|야|의|런|진|된|갈|든|질|운|올|설|낼|볼|칠|줄|길|난))\s+지점(?=[은이을에도과의,.\s]|$)/gu,'$1 부분');
}

function uncertain(text,privateInput) {
  const compact=fold(text);
  if (skipUnsafe.test(text) || splitName.test(text) || organization.test(workplaceKey(text)) || places.test(compact) ||
      personal.test(compact) || numberRisk.test(compact) || story.test(compact) || suspected.test(compact) ||
      associated.test(text) || /(?:^|[\s(])[가-힣]{2,5}\s*(?:에게|한테|이랑)\s/u.test(text.replace(/(?:상대방?|사람들?|자신|스스로|고객|서로|누구|모두|타인|당신|아이|가족|본인|주변인|여러분|연인|나)에게/gu,''))) return true;
  if (privateInput && (kin.test(compact) && /(?:생일|거주|다니|이름|했|헤어|근무|만나|나이|살고|겪|통화|병|돈을|받은|출산|사는|출생|살았|치료|진단|학교|다툰|때문에|이혼|사건|다친|다쳤|싸웠)/u.test(compact) || /친구|동료|직장명|학교|병원|치료|수술|약물|계약금|남편|아내|성함|사연|상대의이름|만났|사는동네|연구소|정규직|계약직|살고있|근무하|근무중|동거|출생|상대방의사연/u.test(compact))) return true;
  for (const hit of text.matchAll(address)) if (!neutral.test(hit[1]) && !/^(?:부모|선생|상대방?)$/.test(hit[1])) return true;
  if (probableName.test(text) || /(?:^|\s)(?:김|박|최|윤|권|황|송|류|홍|백|허)[가-힣]{2}(?:에게|과|와|이랑|한테)(?=\s|[!,.?]|$)/u.test(text)) return true;
  return false;
}

// Identifiers can straddle a line break. Do not make a harmless-looking tail
// public merely because a line or a paragraph ends in the middle of a number.
const boundary=/[0-9]{2,}\s*$|[a-z0-9_.+-]+@\s*$|(?:주소|전화번호|연락처|이름|성함|거주지|계좌번호)\s*[:：]\s*$/iu;
const continuation=/^\s*(?:[0-9][\s.()-]*){3,}|^\s*[\w.+-]+\.[a-z]{2,}\b/iu;
const hazardous=/(?:[가-힣]+(?:대로|번길|길|로)\s*\d+(?:번길|길|번지|동|호)|\d{2,}\s*(?:동|호실)|\d{2,}\s*길\s*\d+|[0-9]{2,}\s*[.]?\s*년\s*생|[공영일이삼사오육칠팔구]{7,})/iu;
const splitContact=/(?:\d[\s.()+-]*){7,}|(?:\d[\s-]*){3,}(?:입니다|이에요|예요|입니다만)/u;
const bareIdentity=/(?:친구|동료|상사|파트너|원장|선생|이름은|이름이|본명(?!숙)|성함|별명)\s*[가-힣]{2,4}(?=님|씨|에게|한테|[이가은는와과의]|[,.!\s]|$)/u;
const explicitQuote=/[“「『"'][^”」』"'\n]{5,}[”」』"']\s*(?:라며|라고|라는|이라며|이라고|이라고는|라고는|한다며|하셨)/u;
const unresolvedAddress=text=>[...text.matchAll(/([가-힣]+)님/gu)].some(([,word])=>!genericAddress.test(word));
const highRisk=text=>personal.test(text) || places.test(text) || story.test(text);
export function sensitiveContext(text) {
  const context=contextCopy(text);
  return hazardous.test(text) || unresolvedAddress(text) || probableName.test(text) || splitName.test(context) || organization.test(workplaceKey(context)) || highRisk(fold(context)) || explicitQuote.test(text);
}

// Only recover a complete recommendation following a grammatical condition.
// A comma inside a name, address, number or quotation is not a safe boundary.
function adviceTail(original,inspect) {
  if (original.length>4096 || !original.includes(', ') || /[\n\r“”‘’「」『』"'()[\]<>@0-9]/u.test(original) ||
      skipUnsafe.test(original) || splitName.test(contextCopy(original)) || hazardous.test(original) ||
      highRisk(fold(original)) || /이름|주소|성함|연락처|닉네임|계정|아이디|전화|메일/u.test(original)) return null;
  const at=original.lastIndexOf(', ');
  if (!/(?:면|지만|때는|경우|때문에|으므로|따라|하니|하고|거나|는데|는데도|있어|아도|어도|이고|되고|해서)$/u.test(original.slice(0,at))) return null;
  const tail=original.slice(at+2);
  if (possibleParty(tail)) return null;
  if (fold(tail).length<16 || !generalGuidance(tail) ||
      !/(?:세요|해요|니다|있어요|좋아요|거예요|보여요|보여줘요|이에요|예요)[.!]\s*$/u.test(tail)) return null;
  const safe=inspect(tail,true,null);
  return safe && guidance.test(safe) ? '[가림], '+safe : null;
}

// Preserve the punctuation around a single balanced emphasis. An attributed
// quotation, user narrative or unmatched delimiter remains a sentence hold.
const emphasis=/“[^“”\n]{12,160}”|「[^「」\n]{12,160}」|『[^『』\n]{12,160}』|"[^"\n]{12,160}"|'[^'\n]{12,160}'/u;
function hideEmphasis(text) {
  const match=emphasis.exec(text);
  if (!match || !generalGuidance(text.replace(emphasis,' ')) ||
      !generalGuidance(match[0].slice(1,-1)) || highRisk(fold(text)) || uncertain(contextCopy(text),true)) return text;
  return text.replace(emphasis,hit=>hit[0]+'[가림]'+hit.at(-1));
}

export function proseFilter(literals,questions,restricted) {
  const protectQuestion=questionFilter(questions);
  const ids=literals.map(fold).filter(v=>v.length>=2);
  let previous='';
  function inspect(original,body,structured,prior='') {
    if (boundary.test(original) && /(?:\d[ .()-]*){4,}\s*$/u.test(original) || boundary.test(prior) && continuation.test(original) || hazardous.test(original) ||
        explicitQuote.test(original) || splitName.test(contextCopy(original)) || original.length>4096) return null;
    const supplied=hideIdentifiers(original,literals);
    const addressed=concealAddress(supplied);
    const masked=body && restricted ? hideQuestionSubject(hideEmphasis(addressed),questions) : addressed;
    const clean=masked.replace(maskedSpan,' · ');
    const key=fold(clean);
    const originalKey=masked===addressed ? key : fold(addressed.replace(maskedSpan,' '));
    if (unresolvedAddress(clean)) return null;
    const context=contextCopy(mechanics(clean));
    if (masked!==addressed && (key.length<16 || !guidance.test(clean) || highRisk(fold(addressed)) ||
        probableName.test(addressed) || ids.some(token=>originalKey.includes(token)))) return null;
    if (supplied!==addressed) {
      const beforeAddress=contextCopy(supplied);
      if (associated.test(beforeAddress) || bareIdentity.test(beforeAddress) || suspected.test(fold(supplied))) return null;
    }
    // Fixed questionnaires already passed the product's strict parser. Do
    // not apply guesses about free-text questions to their generic vocabulary.
    // The same independent safety checks still apply to each visible span.
    if (!restricted && structured===masked && !sensitiveContext(clean) && !splitContact.test(clean) &&
        !numberRisk.test(key) && !associated.test(clean) && !suspected.test(key) && !skipUnsafe.test(clean)) {
      const verified=maskAmbiguities(structured);
      if (verified===structured || (body && fold(verified.replace(/\[가림\]/gu,'')).length>=6)) return verified;
    }
    if (!key || !/[가-힣]/u.test(clean) || splitContact.test(clean) || uncertain(context,restricted) ||
        (restricted && bareIdentity.test(context)) ||
        ids.some(token=>key.includes(token))) return null;
    if (!body && (original!==masked || /질문|사연|문의|신청자|고객명|상담자|[?？]/u.test(clean))) return null;
    // No standalone fragments of a person's details or an incomplete quote.
    if (body && restricted && (key.length<4 || /(?:^|\s)(?:저희|제가|저는|저의|우리집)\s/u.test(clean) ||
        /(?:상대|남자|여자|가족|친구)\s*(?:이름|실명)|[“「『"'][^”」』"'\n]{12,}[”」』"']/u.test(clean))) return null;
    try {
      // Keep identifiers masked. Only disambiguate bounded Korean
      // expressions on the validation copy, never on the returned text.
      const filtered=protectQuestion(key,masked,body,originalKey);
      if (!filtered) return null;
      const candidate=maskAmbiguities(filtered);
      const check=mechanics(candidate.replace(maskedSpan,' · ')).replace(nameLike,(hit,name,suffix)=>/^(?:과|와)$/u.test(suffix) && (ordinary.test(name) || neutral.test(name)) ? hit.replace(name,'흐름') : hit)
        .replace(/(^|[\s(“‘])본명숙(?=[(의이가은를을과에도\s,.!?]|$)/gu,'$1숙요점')
        .replace(/(^|\s)앞으로(?=\s+\d{1,2}(?:개월|일|주|년|번)(?:간|에|은|이|을)?(?:\s|[,.!?]|$))/gu,'$1향후')
        .replace(/(^|\s)최선을(?=\s+다(?:해|하|했|할|한|합))/gu,'$1노력을');
      let safe=candidate;
      try {
        if (maskReviewLine(check,[])!==check) return null;
      } catch {
        for (const [,label] of check.matchAll(/(?:^|\s)([가-힣]{1,10})[ \t]+[(（][a-zA-Z\p{Script=Han}]/gu)) {
          if (!topicWord(label) && !/^(?:흐름|명궁|일간|부부궁|재백궁|관록궁|센터|유형|게이트|채널|권위|프로필|정의|전략|활성화|에너지|십성|일주|월주|년주|시주)$/u.test(label)) return null;
        }
        const revised=hideUnknownGloss(check);
        if (revised===check || maskReviewLine(revised,[])!==revised) return null;
        safe=hideUnknownGloss(candidate);
      }
      if (safe.includes('[가림]') && (!body || fold(safe.replace(maskedSpan,'')).length<6)) return null;
      return safe;
    } catch { return null; }
  }
  return (original,body,structured)=>{
    const prior=previous;
    previous=original;
    const result=inspect(original,body,structured,prior);
    if (result || !body || boundary.test(prior)) return result;
    return adviceTail(original,inspect);
  };
}
