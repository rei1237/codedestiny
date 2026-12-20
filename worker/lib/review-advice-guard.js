// A separate, operator-requested pass for Korean advice in question-based
// readings. Never return the story, question, names, or their paraphrased facts.
const compact = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const privateStory = /(?:동거|이혼|결혼|재혼|외도|임신|불임|출산|자녀|딸|아들|아버지|어머니|부모|형제|남편|아내|애인|남친|여친|남자친구|여자친구|가족|아빠|엄마|언니|오빠|동생|누나|사장|부장|대리|과장|팀장|대표|교수|교사|직원|학생|선배|후배|군인|재직|퇴직|해고|입사|퇴사|진학|합격|직업|직장|회사|가게|업체|매장|지점|사업자|부채|대출|부동산|소득|연봉|만원|월급|계약금|빌라|전세|월세|거래처|사는 곳|다녔|만나는 사람|입학|가명|상호명|출신|학교|학번|호실|번지|교회|차량|고등|중학|통장|성별|지역|고향|국적|외국|도시|이사|전학|출장|출국|유학|외국인|거래소|종교|정치|진료|건강|약물|복용|질병|환자|정신과|치료|장애|수술|폭력|범죄|피해|죽음|자살|학대|중독|임상|입원|병명|생일|띠인|년생|세대|나이|사연|질문|문의|말씀|라고|라는|다던|셨|했어|했습|였던|다니|보내신|알려주신|주셨|헤어|만났|지인|연인|당사자|그녀|누군가의|본인|자신의 이름|(?:님|씨|군|양|학생)(?:의|과|와|께|에게|이|가|은|는|를|을)?(?=\s|[.?!,]|$)|[가-힣]+(?:시청|구청|마을|아파트|동네|공단|공사|빌딩|거리|동역|지하철|병원|학원|센터|법인|서울|부산|제주)|서울|부산|대전|광주|인천|대구|울산|제주|수원|세종|경기도|강남|홍대|신촌|동네|(?:[가-힣]{1,5})(?:구|도|동|시|군|읍|면|리|역|로)(?:에서|에\s|으로\s)|[가-힣]+(?:에게|한테|이랑|이라는)|(?:^|\s)(?!(?:정리해|정리한|정리할|시간을|시간이|천천히|편안한|확인해|자연스러운|중요한|지금은|지금의|조금씩|조금은|자신의|변화가|이렇게|하나씩|필요한|이번엔|안정감|가능성|자신이|생각이|필요해|감정을|하루를|상대의|흐름이)(?=\s))(?:이|정|강|조|장|임|한|신|서|안|전|고|문|양|손|배|오|유|차|우|민|하|지|진|심|노|성|주|공|나|백|권|김|박|최|윤|송|홍|황|류|허|남|도|변|곽|황보|남궁)[가-힣]{2}(?:과|와|이|가|은|는|를|을|의|께|님|씨)?(?=\s|[.?!,]|$))/u;
const topic = /(?:마음|생각|감정|흐름|관계|인연|표현|말투|대화|답장|연락|기준|선택|결정|습관|방향|태도|집중|계획|시작|일정|정리|경계|자신|스스로|성향|반응|행동|균형|걸음|속도|호흡|수면|산책|기록|연습|휴식|여유|리듬|기회|가능성|지출|약속|천천히|잠시|조금|먼저|가볍게|오늘|이번|당장|차분|확인|살펴|조절|조언|에너지|기질|기운|운세|오행|일간|명식|사주|운의|운은|대운|천간|지지|재성|관성|인성|십성|용신|자미|명궁|궁의|카드|별자리|행성|하우스|낙샤트라|숙요|달의|태양|상승궁|라그나|다샤|원소|강점|장점|안정|변화|계절|중심|성장|배움|목표|준비|도움|조심|주의|신호|조율|신뢰|과정|편안|서두르|필요|중요|우선|반복|경향|차이|자연스럽|효과|유리|역할|가능해|잘 맞|잘 맞는|바꾸|좋아|보시|보세요|해봐|바랍니다)/u;
const named = /(?:^|\s)(?!(?:흐름|관계|마음|생각|감정|대화|기준|습관|시간|자신|속도|의미|방향|에너지|기질|일간|계획|오늘|서로|운세|카드|균형|기회|선택|변화|행동|주변|상대|하루|상황|신호|일정|경계|시작|자연|표현|당신|서로|일상|여유|정리|현실|안정|사주|인연|삶|지금)(?:의|와|과)\s)[가-힣]{2,4}(?:의|와|과|랑|에게|씨|님|께)(?:\s|[.,]|$)/u;
const ending = /(?:요|니다|시오|보자|보렴|거야|해봐|보세요|세요|좋아|거든|해요|해라|이다|한다|있다|없다|좋다|란다|보라|해도 돼)[.!?。！？…]*\s*$/u;
const excluded = /[\p{N}“”"'‘’<>[\]{}:=%+*|]|(?:^|\s)[가-힣]{2,4}(?:님|씨|군|양)(?=\s|[.,!]|$)/u;

// Use only short, standalone, impersonal guidance. Overlapping fragments of a
// question are withheld even if spacing or punctuation changed.
export function adviceGuard(questions) {
  const fragments=new Set();
  for (const question of questions) {
    const key=compact(question);
    for (let i=0;i+4<=key.length;i++) fragments.add(key.slice(i,i+4));
    for(const word of question.match(/[가-힣]{2,}/gu)||[]) {
      const base=word.replace(/(?:에게|한테|에서|께서|이랑|님|씨|은|는|이|가|을|를|와|과|의|에)$/u,'');
      if (base.length>=2 && base.length<=4 && !topic.test(base)) fragments.add(base);
    }
  }
  return sentence=>{
    if (sentence.length>240 || excluded.test(sentence) || named.test(sentence) || !topic.test(sentence) || !ending.test(sentence) ||
        privateStory.test(sentence) || sentence.normalize('NFKC')!==sentence) return false;
    const key=compact(sentence);
    if (key.length<7) return false;
    for(let i=0;i<key.length;i++) for(let n=2;n<=4;n++){
      if(fragments.has(key.slice(i,i+n))) return false;
    }
    return true;
  };
}
