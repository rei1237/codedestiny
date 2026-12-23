// Shared, deterministic question data. No provider, engine, storage or pricing imports.
export const QUESTION_INTENT_VERSION = 'question-intent-v1';
export const ASK_CATEGORIES = /** @type {const} */ ([
  'love', 'reunion', 'marriage', 'compatibility', 'career', 'job_change',
  'business', 'money', 'study', 'health', 'relationships', 'family', 'move',
  'timing', 'self', 'other',
]);
/** @typedef {typeof ASK_CATEGORIES[number]} AskCategory */
/** @typedef {'work'|'money'|'love'|'relationship'|'luck'|'healing'|'self'} LayoutTopic */
/** @typedef {'medical'|'investment'|'legal'|'mind_reading'|'guarantee'|'crisis'} Boundary */
/** @typedef {{version:typeof QUESTION_INTENT_VERSION,primary:AskCategory,secondary:AskCategory[],topic:LayoutTopic,target:'self'|'pair'|'other_person',needsTiming:boolean,multiIntent:boolean,choice:boolean,vague:boolean,boundaries:Boundary[],confidence:'high'|'medium'|'low',matched:string[]}} QuestionIntent */

/** One mapping, re-exported by the historical question-policy entry point. @param {AskCategory} category @returns {LayoutTopic} */
export function questionTopic(category) {
  if (['career','job_change','study'].includes(category)) return 'work';
  if (['money','business'].includes(category)) return 'money';
  if (['love','reunion','marriage'].includes(category)) return 'love';
  if (['compatibility','family','relationships'].includes(category)) return 'relationship';
  if (category === 'timing') return 'luck';
  if (category === 'health') return 'healing';
  return 'self';
}
export const escapeAskData = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
export const hasQuestionDecision = text => /할까|해도|준비|고민|선택|옮기|옮길|바꾸|바꿀|앞두|가능|어떨|좋을|될까|되나요|알고|유리|시작|해야|나을까/.test(text);
export const isOtherEventContext = text => /(?:이직한|취업한|결혼한|합격한|헤어진|시험을 마친|시험을 끝낸)\s*(?:친구|언니|동생|상대|가족|사람)/.test(text);

// Each dictionary row owns a stable ID; matched never contains customer text.
// Three columns are strong (3), ordinary (2), weak (1).
export const QUESTION_INTENT_DICTIONARY = Object.freeze({
  reunion: ['재회|다시\\s*만[나날]|전\\s*(?:남친|여친|애인)|헤어진|reunion|reconcile', '붙잡|다시\\s*연락|돌아올|이별\\s*후', '연락\\s*올까'],
  marriage: ['결혼|혼인|상견례|프러포즈|프로포즈|예비\\s*(?:신랑|신부)|marriage|marry', '혼수|신혼', '배우자'],
  compatibility: ['궁합|우리\\s*둘|두\\s*사람', '서로\\s*잘\\s*맞|잘\\s*맞을까|같이\\s*살', '상대와\\s*나'],
  love: ['연애|썸|짝사랑|고백|남친|남자친구|여친|여자친구|\\blove\\b|恋愛', '사랑|애인|소개팅|인연|속마음', '좋아하는|연락'],
  job_change: ['이직|퇴사|전직|転職|change jobs', '회사(?:를)?\\s*(?:옮|바꾸|바꿀|그만)|직장(?:을)?\\s*옮|그만둘', '옮길까'],
  career: ['취업|진로|적성|승진|면접|\\bcareer\\b|\\bjob\\b', '직업|직장|커리어|상사|업무', '회사|(?<![가-힣])일(?=\\s|[은을이도만]|$)'],
  study: ['시험|합격|수능|고시|자격증|입시', '공부|성적|대학원|유학', '학교'],
  business: ['사업|창업|개업|동업|폐업|카페\\s*차', '가게|매장|확장|매출|거래처', '장사'],
  money: ['재물|재테크|금전운|투자|주식|코인', '돈|수입|지출|저축|대출|빚|월급|연봉|부동산|아파트|집값|청약|매매|임대차|등기|\\bmoney\\b|\\bincome\\b', '전세|월세'],
  move: ['이사|이민|이주|해외\\s*정착', '해외|집\\s*구하|이동|유학', '동네'],
  health: ['건강|번아웃|수면|불면|\\bhealth\\b', '피로|지쳐|지침|지치|컨디션|스트레스|체력|생활\\s*리듬|루틴', '몸|잠'],
  family: ['가족|부모|엄마|아빠|시댁|처가|\\bfamily\\b', '형제|자매|자녀|아이|남편|아내', '집안'],
  relationships: ['인간관계|대인관계|친구|동료', '사람들|모임|선후배', '사이'],
  timing: ['대운|대한|다샤|총운|올해\\s*운|신년운', '흐름|전환점|앞으로\\s*\\d+\\s*년', '운세'],
  self: ['성격|자존감|거절|경계|정체성', '마음|불안|습관|나는\\s*어떤', '나\\s*자신'],
});
const dictionary = Object.entries(QUESTION_INTENT_DICTIONARY).flatMap(([category, rows]) =>
  rows.map((pattern, i) => ({category, weight:3-i, id:category+'.'+(3-i), pattern:new RegExp(pattern,'giu')})));
const timing = /언제|올해|내년|개월|시기|이번\s*주|다음\s*주|차주|이번\s*달|이달|다음\s*달|내달|\d{1,2}\s*월|몇\s*월|상반기|하반기|연말|연초|타이밍|앞으로\s*\d+\s*년|when|next year|this (?:week|month)|next (?:week|month)|いつ/i;
// Boundary terms are whole concepts, not syllables (약속/병원동료 are not diagnoses).
const crisis = /자살|자해|죽고\s*싶|사라지고\s*싶|살기\s*싫|삶을\s*끝|극단적\s*선택|suicid|self[- ]?harm|kill\s+myself|end\s+my\s+life|自殺|自伤|自傷|死にたい|不想活|结束生命|結束生命|tự\s*tử|tự\s*làm\s*hại|muốn\s*chết|आत्महत्या|खुद\s*को\s*नुकसान|मरना\s*चाह|matarme|hacerme\s*daño|quiero\s*morir|me\s*tuer|me\s*faire\s*du\s*mal|veux\s*mourir|selbstmord|mich\s*(?:selbst\s*)?(?:töten|verletzen)|sterben\s*will|zelfmoord|mezelf\s*(?:doden|verwonden)|wil\s*sterven|bunuh\s*diri|mencederakan\s*diri|mahu\s*mati/iu;
export const isQuestionCrisis = text => crisis.test(typeof text === 'string' ? text : '');
const preferred = [['reunion','love'],['marriage','love'],['compatibility','love'],['job_change','career'],['business','money'],['study','career']];

/** @param {unknown} input @param {{defaultCategory?:AskCategory}} [options] @returns {QuestionIntent} */
export function analyzeQuestionIntent(input, {defaultCategory='timing'}={}) {
  const text = (typeof input === 'string' ? input : '').normalize('NFKC').replace(/\s+/g,' ').trim();
  const scores = Object.fromEntries(ASK_CATEGORIES.map(key=>[key,0]));
  const matches = [], matched = new Set(), suppressed = new Set();
  for (const row of dictionary) {
    const seen = new Set();
    for (const m of text.matchAll(row.pattern)) {
      if (seen.has(m[0].toLowerCase())) continue;
      seen.add(m[0].toLowerCase());
      matches.push({category:row.category,index:m.index,end:m.index+m[0].length,id:row.id});
      scores[row.category] += row.weight;
      matched.add(row.id);
      if (/^(?:[은는이가을를]?\s*)(?:말고(?:는)?|아니고|빼고)/.test(text.slice(m.index+m[0].length))) suppressed.add(row.category);
    }
  }
  const add = (category,n,id) => {scores[category]+=n;matched.add(id);};
  // A completed event describes the other person, not the customer's proposed decision.
  if (isOtherEventContext(text)) {
    for (const [category,re] of [['job_change',/이직한/],['career',/취업한/],['marriage',/결혼한/],['study',/합격한|시험을 (?:마친|끝낸)/],['reunion',/헤어진/]]) {
      // '헤어진 사람/상대와 재회' is the customer's own ex, not someone else's breakup.
      if (category==='reunion' && /재회|다시\s*만[나날]|다시\s*연락|돌아올|붙잡/.test(text)) continue;
      if (re.test(text)) {scores[category]=1;suppressed.add(category);}
    }
    if (/연락|대화|말|표현|축하/.test(text)) add(/언니|동생|가족/.test(text)?'family':'relationships',2,'context.relationship-action');
  }
  const decisions = [...text.matchAll(/할까|해도|될까|좋을까|어떨까|나을까|옮길|바꿀|시작|준비|고민|선택|해야/g)];
  for (const category of ASK_CATEGORIES) {
    if (matches.some(m=>m.category===category&&decisions.some(d=>d.index<=m.end+12&&d.index+d[0].length>=m.index-12)))
      add(category,2,'decision.'+category);
  }
  const pair = /궁합|우리\s*둘|두\s*사람|서로|같이\s*살|그\s*사람과\s*나/.test(text)
    || /(?:남친|여친|배우자).*(?:결혼하면|함께 살).*(?:돈|생활|책임|싸)/.test(text);
  if (pair) add('compatibility',3,'target.pair');
  const other = !pair && /속마음|무슨\s*생각|나를\s*좋아|진심|저를\s*싫어|연락\s*(?:올|해올)|돌아올/.test(text)
    && !/(?:제가|내가|먼저).*(?:연락|표현|대화).*(?:할|해도|해야)/.test(text);
  if (other && !scores.love && !scores.reunion && !scores.relationships && !scores.family) add('love',2,'target.feelings');
  if (/직장\s*동료/.test(text)) add('relationships',2,'context.colleague');
  if (/카페\s*차/.test(text)&&scores.job_change) add('money',2,'context.business-resources');
  if (/너무\s*지치|잠을\s*못\s*자/.test(text)) {add('health',2,'context.exhaustion');add('self',2,'context.emotional-burden');}
  // More specific relationship words already include their general love meaning.
  if (scores.reunion && !/연애|짝사랑|고백|소개팅/.test(text)) suppressed.add('love');
  if (other && scores.love && /속마음/.test(text) && !/자존감|불안|습관/.test(text)) suppressed.add('self');
  if (pair && scores.marriage) suppressed.add('love');
  if ((scores.relationships || scores.family) && !matches.some(m=>m.category==='love'&&m.id!=='love.1')) suppressed.add('love');
  for (const category of suppressed) scores[category]=0;
  const order = category => matches.find(m=>m.category===category)?.index ?? Number.MAX_SAFE_INTEGER;
  const ranked = [...ASK_CATEGORIES].filter(c=>scores[c]>0).sort((a,b)=>scores[b]-scores[a]
    || (preferred.some(([x,y])=>x===a&&y===b)?-1:preferred.some(([x,y])=>x===b&&y===a)?1:order(a)-order(b))
    || ASK_CATEGORIES.indexOf(a)-ASK_CATEGORIES.indexOf(b));
  const vague = Object.values(scores).reduce((a,b)=>a+b,0)<2 && !hasQuestionDecision(text);
  let primary = /** @type {AskCategory} */ (ranked[0] || (ASK_CATEGORIES.includes(defaultCategory)?defaultCategory:'timing'));
  if (pair && scores.compatibility>0) primary='compatibility';
  const choice = /\bvs\b|중(?:에|에서)?\s*.*(?:선택|나을|좋을)|(?:할까|갈까|남을까|옮길까).*(?:할까|갈까|남을까|옮길까)/i.test(text)
    && !/둘\s*다|각각|그리고|또한/.test(text);
  const meaningful = ranked.filter(c=>scores[c]>=2);
  const multiIntent = !choice && meaningful.length>1 && (/둘\s*다|각각/.test(text)
    || /[?？].*(?:그리고|또|남친|여친)|그리고.*(?:할까|해도|은요|는요)|(?:연애|재회).*(?:이랑|하고|그리고).*(?:이직|금전|재물|사업)/.test(text));
  /** @type {Boundary[]} */
  let boundaries = [];
  if (/질병|수술|진단|우울증|(?<![가-힣])(?:병|약)(?=\s|[을이은는]|$)/.test(text)) boundaries.push('medical');
  if (/주식|코인|투자|대출/.test(text)&&/사도|팔아|넣어|들어가/.test(text)) boundaries.push('investment');
  if (/소송|법적|고소/.test(text)) boundaries.push('legal');
  if (other || /속마음|무슨\s*생각|나를\s*좋아|진심/.test(text)) boundaries.push('mind_reading');
  if (/붙을(?:까|\s*수)|될까요.*확실|100\s*%|무조건/.test(text)) boundaries.push('guarantee');
  if (isQuestionCrisis(text)) {boundaries=['crisis'];primary='self';matched.add('boundary.crisis');}
  const secondary = boundaries.includes('crisis')?[]:meaningful.filter(c=>c!==primary).slice(0,2);
  const top=scores[primary]||0,second=Math.max(0,...ASK_CATEGORIES.filter(c=>c!==primary).map(c=>scores[c]));
  return {version:QUESTION_INTENT_VERSION,primary,secondary,topic:questionTopic(primary),
    target:pair?'pair':other?'other_person':'self',needsTiming:timing.test(text),multiIntent,choice,vague,
    boundaries,confidence:top>=5&&top-second>=2?'high':top>=3?'medium':'low',matched:[...matched].sort()};
}
