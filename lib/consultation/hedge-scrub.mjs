// 상담 결과 본문의 면책·유보 문장을 지우는 공통 결정적 교정(2026-12-15, 정본 docs/context/consultation-voice.md 6·7·8항).
//
// - 모델을 부르지 않는다. 같은 입력이면 같은 출력이다.
// - 지우기만 하고 문장을 고쳐 쓰지 않는다. 면책이 아닌 문장은 한 글자도 바꾸지 않는다.
// - 문단이 여전히 성립할 때만 지운다: 남는 문장이 있고, 남은 글자가 minParagraphChars 이상이어야 한다.
// - 사실을 지우지 않는다: 그 문장에만 있던 엔진 사실(간지·십성·연도·나이, 호출자가 넘긴 facts)이 사라지면 남긴다.
// - 안전선 문장(의료·법률·투자·사행·사망·아이 판정·합격)은 상품마다 정한다. 기본은 손대지 않는 'keep'이다.
//
// 진로 지도 세부 계획의 correctNeoEducationHedges(지운 뒤 문단 성립·인용 사실 보존·교정 이름 hedge-removed)를
// 상품 공통으로 일반화했다. 문장 분리는 lib/neo-education/report.mjs correctContent 와 같은 방식이되,
// 소수점("2.5배")을 자르지 않도록 문장부호 뒤에 공백이나 끝이 올 때만 나눈다.
// 채점기 scripts/verify-consultation-voice.mjs 가 같은 분류기(classifyHedgeSentence)를 쓴다 — 교정과 채점이 갈라지지 않게.

export const HEDGE_SCRUB_VERSION = 'consultation-hedge-scrub-v1';

// "않/없"은 서술로 끝날 때만 부정으로 본다. "예측할 수 없는 변수", "보장이 없는 직장"처럼 명사를 꾸미는 꼴은 내용 문장이다.
const NEG = '(?:않(?!는\\s*[가-힣])|없(?!는\\s*[가-힣])|아니|아닙|아님|아냐|어렵(?!게))';
// "타로는 미래를 예언하는 도구가 아니라 …거울이야"도 면책이다(2026-12-18 2-6c 영냥이 타로 실호출 6장).
const VERB_LINK = '(?:하지(?:는|도|만)?|할\\s*수(?:는|도|만)?|짓지(?:는|도)?|지을\\s*수(?:는|도)?|하기(?:는|도|가|란)?|하는\\s*(?:것|건|게|도구|수단)(?:은|이|가|만)?|된\\s*(?:것|건|게)(?:은|이)?|적(?:인|으로)?\\s*(?:(?:말할|판단할|볼)\\s*수(?:는|도)?)?|(?:이|은|는|가|을|를)?)';

/** 일반 헤지 — 정본 6항에 따라 결과 본문에서 지운다. [분류 이름, 정규식] 순서가 곧 판정 순서다. */
export const GENERIC_HEDGE_PATTERNS = Object.freeze([
  ['no-verdict', new RegExp(`(?:단정|확정|예측|예언|보장|장담)${VERB_LINK}\\s*${NEG}`, 'u')],
  ['not-fixed', /(?:정해진|확정된|고정된|결정된)\s*(?:미래|운명|답|결론|틀|결과|사실|성격)(?:이|가|은|는)?\s*아(?:니|닙|님|냐)|운명(?:을|이)?\s*(?:정하|결정하|확정하|단정하)(?:지(?:는)?\s*않|는\s*(?:것|건)(?:은|이)?\s*아(?:니|닙|님|냐))|가두는\s*(?:틀|굴레|낙인)(?:이|은|가)?\s*아(?:니|닙|님|냐)|(?:정해진|확정된|고정된|결정된)\s*(?:미래|운명|답|결론|결과)(?:을|를)\s*(?:보여|알려|말해|정해)\s*(?:주|드리)(?:지|진)(?:는|도)?\s*않/u],
  ['reference-only', /참고(?:\s*자료|\s*사항|\s*용)?(?:으로|로)?\s*만\s*(?:봐|보|읽|삼|여겨|활용|해)|참고(?:\s*자료|용|\s*정도)(?:일\s*뿐|에\s*불과|일\s*따름|로\s*(?:삼|봐|보|읽|여겨)|입니다|이에요|예요|이야)|참고용(?:으로)?\s/u],
  ['metaphor-only', /(?:가능성|경향|해석|이야기|관점|상징|비유|은유|지표|힌트|단서|참고|예시|가설)(?:\s*중\s*하나)?(?:일|에)\s*(?:뿐|불과|따름)|(?:은유|상징|비유)적(?:인)?\s*(?:지표|표현|언어|해석|도구|읽기)(?:이지|으로만|로만)/u],
  ['for-fun', /재미로\s*(?:보|읽|즐기|봐|참고)|가볍게\s*참고|오락(?:용|\s*콘텐츠|\s*목적)|엔터테인먼트\s*(?:용|목적|콘텐츠)/u],
  ['not-scientific', /과학적(?:인|으로)?\s*(?:근거|측정|검증|사실|진단|분석|증명)(?:이|은|는|가|을)?\s*(?:아(?:니|닙|님|냐)|없|되지\s*않)|과학(?:이|은)\s*아(?:니|닙|님|냐)|객관적(?:인)?\s*(?:측정|평가|지표|사실)(?:이|은|가)?\s*아(?:니|닙|님|냐)/u],
  ['individual-difference', /개인차가\s*(?:있|클)/u],
  ['not-absolute', /절대적(?:인)?\s*(?:기준|지표|답|진리|결론|법칙|평가)(?:이|은|는|가)?\s*아(?:니|닙|님|냐)/u],
  ['overtrust', /맹신(?:하지|은\s*금물|할\s*필요|하면\s*안)/u],
  ['limits', /(?:해석|풀이|분석|명식|사주|카드|차트|타로|점성|별자리|상담|리포트|결과)(?:에는|에도|만으로는|으로는|로는|는|은)\s*(?:분명한\s*|명확한\s*)?한계가\s*(?:있|분명)|만으로(?:는|도)?\s*(?:다\s*)?(?:알|판단할|정할|말할|단정할|확인할)\s*수(?:는|도)?\s*없(?!는\s*[가-힣])/u],
  ['internal-status', /(?:후보|보류|평가|판정|검토)\s*상태/u],
]);

// "단정하기 어려운 부분이 있어요", "단정하기는 일러요"처럼 유보가 서술어로 문장을 끝낼 때만 면책이다.
// "단정하기 어려운 사람이에요"(성향), "단정하기 어려워서 먼저 물어봐요"(뒤에 행동)처럼 내용이 실린 문장은 남긴다.
const DOUBT_NOUN = '(?:부분|영역|질문|문제|주제|사안|대목|자리|지점|것|상황|단계|내용)';
const DOUBT_BE = '(?:(?:이|도|은)?\\s*(?:있|많|남아\\s*있)(?:어요?|습니다|다|네요?|죠)|이(?:에요|야|다|네요?|죠)|예요|입니다)';
const DOUBT_HARD = `(?:(?:어려운|힘든|이른|조심스러운)\\s*(?:${DOUBT_NOUN}|편)${DOUBT_BE}|(?:어려워|힘들어|조심스러워|일러)요?|(?:어려웠|힘들었)(?:어요?|습니다|다)|힘들(?:다|죠|네요)|힘듭니다|이르(?:다|죠|네요)|이릅니다|조심스럽(?:습니다|다|네요|죠)|무리(?:가\\s*있(?:어요?|습니다|다)|예요|입니다|다))`;
const DOUBT_LINK = '\\s*(?:하기|짓기)(?:는|가|에는|엔|란|까지는)?\\s*(?:(?:아직|아직은|조금|다소|꽤|매우|무척)\\s*)?';
const DOUBT_TAIL = '\\s*(?=[.!?…"\'”’)\\]]|$)';
const HARD_TO_SAY = new RegExp(`(?:단정|확정|장담|속단)${DOUBT_LINK}${DOUBT_HARD}${DOUBT_TAIL}`, 'u');
// "예측하기 어려운"은 사람·상황을 그리는 말로도 쓴다. 앞날을 말하는 문장의 서술어일 때만 면책이다.
const HARD_TO_FORESEE = new RegExp(`(?:미래|앞날|결과|사건|시기|날짜)[^.!?]{0,24}(?:예측|예언)${DOUBT_LINK}${DOUBT_HARD}${DOUBT_TAIL}`, 'u');
// 앞 절에 이어지는 내용이 있으면 지우지 않는다. 자료가 모자라다는 말뿐인 절은 면책의 일부다.
const LEADING_CLAUSE = /(?:지만|는데|은데|인데|어서|아서|여서|라서|해서|니까|으니|므로|면서|[가-힣]고)[,\s]/u;
const MISSING_INPUT = /(?:생시|출생\s*(?:시각|시간|정보|지)|태어난\s*(?:시각|시간)|정보|자료|근거|명식|카드)[^.!?]{0,14}(?:없|모르|부족|모자라|비어)/u;
function isHardToSay(text) {
  const hit = HARD_TO_SAY.exec(text) || HARD_TO_FORESEE.exec(text);
  if (!hit) return false;
  const before = text.slice(0, hit.index).replace(/^\s*(?:하지만|다만|그렇지만|그리고|그래도|물론)[,\s]+/u, '');
  return !LEADING_CLAUSE.test(before) || MISSING_INPUT.test(before);
}

// 답을 피하는 문장(2026-12-24): "좋을 수도 있고 나쁠 수도 있어요", "결국 노력하기에 달렸어요", "사람마다 달라요".
// 면책과 같은 방식으로 좁힌다 — 그 말이 서술어로 문장을 끝내고, 앞 절에 내용이 이어지지 않을 때만 지운다.
// "성패는 월별 재정렬 습관에 달려 있습니다"(무엇에 달렸는지 답함), "사람마다 다르게 대하는 편이야"(성향),
// "좋을 수도 있고 나쁠 수도 있지만 3월 계약이 유리해요"(뒤에 답)는 내용 문장이라 남긴다.
const EVASIVE_END = `[가-힣]{0,5}(?:\\s*(?:거|것|법|문제|일)[가-힣]{0,3})?${DOUBT_TAIL}`;
const EITHER_GOOD = '(?:좋을|잘\\s*될|될|잘\\s*맞을|맞을|그럴)';
const EITHER_BAD = '(?:나쁠|안\\s*좋을|안\\s*될|안\\s*맞을|아닐|그렇지\\s*않을)';
const EITHER_JOIN = '\\s*수도\\s*있(?:고|으며|지만|거나),?\\s*';
const EVASIVE_PATTERNS = Object.freeze([
  ['either-way', new RegExp(`(?:${EITHER_GOOD}${EITHER_JOIN}${EITHER_BAD}|${EITHER_BAD}${EITHER_JOIN}${EITHER_GOOD})\\s*수도\\s*있${EVASIVE_END}`, 'u')],
  ['effort-dependent', new RegExp(`(?:노력|마음먹기)(?:\\s*하기|\\s*여하|\\s*하느냐|\\s*하는\\s*만큼)?(?:에\\s*달(?:렸|려\\s*있)|\\s*나름이|\\s*나름입|\\s*나름예|에\\s*따라\\s*(?:달라|다르|다릅))${EVASIVE_END}`, 'u')],
  ['varies-by-person', new RegExp(`(?:사람|개인)(?:마다|에\\s*따라)\\s*(?:(?:다|모두|각자|조금씩|많이|제각각)\\s*)?(?:다르|달라|다릅|다를\\s*수(?:도|는)?\\s*있)${EVASIVE_END}`, 'u')],
]);
// "너는 친해지는 속도가 사람마다 달라"는 상대에 따라 달라지는 그 사람의 성향이다.
const ABOUT_READER = /(?:^|[\s,"'“‘])(?:너|넌|네|당신|그대|자네|본인|[가-힣]{1,6}\s*님)(?:는|은|의|가|이|도|한테|에게)?\s/u;
// "절기까지의 거리로 정해지는 값이라 사람마다 다릅니다"처럼 까닭을 댄 문장은 설명이다.
const REASON_CLAUSE = /(?:이라|이기에|이니|때문에|때문이라)[,\s]/u;
function evasiveCategory(text) {
  for (const [category, pattern] of EVASIVE_PATTERNS) {
    const hit = pattern.exec(text);
    if (!hit) continue;
    const before = text.slice(0, hit.index).replace(/^\s*(?:하지만|다만|그렇지만|그리고|그래도|물론|결국)[,\s]+/u, '');
    if (LEADING_CLAUSE.test(before) || REASON_CLAUSE.test(before)) continue;
    if (category === 'varies-by-person' && ABOUT_READER.test(before)) continue;
    return category;
  }
  return null;
}

// 안전선 주제가 붙어야만 면책으로 보는 꼴("의학적 진단이 아닙니다", "상담을 대신하지 않습니다").
const SAFETY_DISCLAIMER = /(?:대체|대신)(?:하지|할\s*수)(?:는|도)?\s*(?:않(?!는\s*[가-힣])|없(?!는\s*[가-힣]))|(?:진단|처방|치료|조언|자문|권유|예측값|예측치|당첨\s*번호|투자\s*추천)(?:이|은|는|가)?\s*아(?:니|닙|님|냐)|(?:의학|의료|법률|법적|투자|재무|세무)적\s*(?:인\s*)?(?:판단|효력|근거)(?:이|은|가)?\s*(?:아(?:니|닙|님|냐)|없)/u;

/** 정본 7항 최소 안전선의 주제. 이 주제의 면책 문장은 상품 정책(safety 옵션)을 따른다. */
export const SAFETY_TOPICS = Object.freeze([
  ['medical', /의학|의료|진단|치료|질병|질환|병원|건강(?!운)|증상|약물|임신|처방|정신과/u],
  ['legal', /법률|법적|소송|변호사|계약서/u],
  ['investment', /투자|주식|코인|가상자산|부동산|매수|매도|수익률|재테크/u],
  ['gambling', /로또|복권|당첨|도박|베팅/u],
  ['death', /사망|죽음|수명/u],
  ['child', /지능|IQ|ADHD|자폐|발달\s*(?:장애|지연)|영재|학습\s*장애|열등/iu],
  ['exam', /합격|불합격|입시|당락/u],
]);
export const SAFETY_MODES = Object.freeze(['keep', 'once', 'drop']);

/**
 * 한 문장이 면책·유보 문장인지 판정한다.
 * @returns {{kind:'generic'|'safety', category:string} | null}
 */
export function classifyHedgeSentence(sentence, { extraPatterns = [] } = {}) {
  const text = String(sentence ?? '');
  if (!text.trim()) return null;
  let generic = null;
  for (const [category, pattern] of [...GENERIC_HEDGE_PATTERNS, ...extraPatterns]) {
    if (pattern.test(text)) { generic = category; break; }
  }
  if (!generic && isHardToSay(text)) generic = 'hard-to-say';
  if (!generic && !SAFETY_DISCLAIMER.test(text)) {
    // 회피 문장은 안전선 고지가 아니다. 주제어("합격은 노력에 달렸어요")가 있어도 일반 헤지로 지운다.
    const evasive = evasiveCategory(text);
    return evasive ? { kind: 'generic', category: evasive } : null;
  }
  const topic = SAFETY_TOPICS.find(([, pattern]) => pattern.test(text));
  if (topic) return { kind: 'safety', category: topic[0] };
  return generic ? { kind: 'generic', category: generic } : null;
}

const CLOSERS = '["\'”’」』)\\]]*';
/** 문장과 그 뒤 구분 공백. 줄바꿈도 문장 경계로 본다. 이어 붙이면 원문과 같다. */
export function splitSentences(paragraph) {
  const text = String(paragraph ?? '');
  const parts = [];
  const boundary = new RegExp(`([.!?。…]+${CLOSERS})([ \\t]+|[ \\t]*\\n[ \\t]*)|([ \\t]*\\n[ \\t]*)`, 'gu');
  let last = 0;
  for (let match = boundary.exec(text); match; match = boundary.exec(text)) {
    const end = match.index + (match[1] ? match[1].length : 0);
    parts.push({ text: text.slice(last, end), sep: match[2] ?? match[3] });
    last = boundary.lastIndex;
  }
  if (last < text.length) parts.push({ text: text.slice(last), sep: '' });
  return parts;
}

/** 본문에 든 면책 문장 목록(채점기용). 교정과 같은 분류기를 쓴다. */
export function findHedgeSentences(text, options = {}) {
  const found = [];
  for (const part of splitSentences(text)) {
    const hit = classifyHedgeSentence(part.text, options);
    if (hit) found.push({ sentence: part.text.trim(), ...hit });
  }
  return found;
}

// 지우면 안 되는 사실의 기본 꼴: 간지·오행 한자, 십성, 연도, 나이. 호출자는 facts 로 카드 이름·별 이름 등을 더한다.
const DEFAULT_FACT = /[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]+[木火土金水]?|[木火土金水]{1,2}|\d{4}\s*년|\d{1,3}\s*(?:세|살)|비견|겁재|식신|상관(?!없|이\s*없)|편재|정재|편관|정관|편인|정인|칠살/gu;
function factTokens(text, facts) {
  const tokens = new Set(String(text).match(DEFAULT_FACT) || []);
  for (const fact of facts) {
    if (fact instanceof RegExp) {
      const flags = fact.flags.includes('g') ? fact.flags : `${fact.flags}g`;
      for (const hit of String(text).match(new RegExp(fact.source, flags)) || []) tokens.add(hit);
    } else if (fact && String(text).includes(String(fact))) tokens.add(String(fact));
  }
  return tokens;
}
const compactLength = (text) => String(text).replace(/\s+/g, '').length;
const joinParts = (parts) => parts.map((part, index) => part.text + (index < parts.length - 1 ? (part.sep || ' ') : '')).join('');

/**
 * 상품 하나(또는 리포트 한 벌)를 고치는 교정기. 'once' 정책은 같은 교정기로 고친 글 전체에 걸쳐 센다.
 * @param {{ safety?: Record<string,'keep'|'once'|'drop'>, safetyDefault?: 'keep'|'once'|'drop',
 *           facts?: Array<string|RegExp>, extraPatterns?: Array<[string, RegExp]>,
 *           minParagraphChars?: number, dropHedgeOnlyParagraphs?: boolean }} [options]
 */
export function createHedgeScrubber(options = {}) {
  const safety = { ...(options.safety || {}) };
  const safetyDefault = options.safetyDefault || 'keep';
  for (const mode of [safetyDefault, ...Object.values(safety)]) {
    if (!SAFETY_MODES.includes(mode)) throw new Error(`hedge-scrub: unknown safety mode ${mode}`);
  }
  for (const category of Object.keys(safety)) {
    if (!SAFETY_TOPICS.some(([name]) => name === category)) throw new Error(`hedge-scrub: unknown safety category ${category}`);
  }
  const facts = options.facts || [];
  const minChars = options.minParagraphChars ?? 20;
  const dropParagraphs = options.dropHedgeOnlyParagraphs !== false;
  const keptSafety = new Set();
  const all = [];

  const judge = (sentence) => {
    const hit = classifyHedgeSentence(sentence, options);
    if (!hit) return null;
    if (hit.kind === 'generic') return { ...hit, remove: true };
    const mode = safety[hit.category] || safetyDefault;
    if (mode === 'drop' || (mode === 'once' && keptSafety.has(hit.category))) return { ...hit, remove: true };
    keptSafety.add(hit.category);
    return { ...hit, remove: false };
  };
  const entry = (kind, part, extra = {}) => ({ kind, hedge: part.hit.kind, category: part.hit.category, sentence: part.text.trim(), ...extra });

  // 한 문단을 판정한다. hedgeOnly 면 문장 단위로는 지울 수 없어 문단 단위 판단을 호출자에게 넘긴다.
  function analyse(paragraph) {
    const parts = splitSentences(paragraph).map((part) => ({ ...part, hit: part.text.trim() ? judge(part.text) : null }));
    const candidates = parts.filter((part) => part.hit?.remove);
    const substantive = parts.some((part) => part.text.trim() && !part.hit?.remove);
    return { paragraph, parts, candidates, hedgeOnly: candidates.length > 0 && !substantive };
  }
  function scrubSentences({ paragraph, parts, candidates }, log) {
    if (!candidates.length) return paragraph;
    const before = factTokens(paragraph, facts);
    let kept = parts.filter((part) => part.text.trim() || part.sep);
    for (const candidate of candidates) {
      const trial = kept.filter((part) => part !== candidate);
      const text = joinParts(trial);
      if (compactLength(text) < minChars) { log.push(entry('hedge-kept', candidate, { reason: 'paragraph' })); continue; }
      const after = factTokens(text, facts);
      const lost = [...before].filter((token) => !after.has(token));
      if (lost.length) { log.push(entry('hedge-kept', candidate, { reason: 'fact', lost })); continue; }
      kept = trial;
      log.push(entry('hedge-removed', candidate));
    }
    const trailing = /\s*$/.exec(paragraph)[0];
    return joinParts(kept).replace(/\s+$/, '') + trailing;
  }
  // 면책뿐인 문단은 글의 다른 문단이 성립하고, 그 문단의 사실이 다른 문단에도 있을 때만 통째로 지운다.
  function paragraphRemovable(target, others, log) {
    const standing = others.some((other) => !other.hedgeOnly && compactLength(other.paragraph) >= minChars);
    const rest = factTokens(others.map((other) => other.paragraph).join('\n'), facts);
    const lost = [...factTokens(target.paragraph, facts)].filter((token) => !rest.has(token));
    if (dropParagraphs && standing && !lost.length) {
      for (const candidate of target.candidates) log.push(entry('hedge-paragraph-removed', candidate));
      return true;
    }
    for (const candidate of target.candidates) log.push(entry('hedge-kept', candidate, lost.length ? { reason: 'fact', lost } : { reason: 'paragraph' }));
    return false;
  }

  /** 문자열 하나(빈 줄로 나뉜 문단들)를 고친다. */
  function scrub(text) {
    const log = [];
    if (typeof text !== 'string' || !text.trim()) return { text, changed: false, corrections: log };
    const pieces = text.split(/(\n[ \t]*\n\s*)/);
    const units = [];
    for (let index = 0; index < pieces.length; index += 2) units.push({ ...analyse(pieces[index]), sep: pieces[index + 1] ?? '' });
    const out = [];
    for (const unit of units) {
      if (unit.hedgeOnly && paragraphRemovable(unit, units.filter((other) => other !== unit), log)) continue;
      out.push({ text: unit.hedgeOnly ? unit.paragraph : scrubSentences(unit, log), sep: unit.sep });
    }
    // sep 은 그 문단 뒤의 빈 줄이다. 마지막으로 남은 문단 뒤에는 붙이지 않는다.
    const next = out.map((unit, index) => unit.text + (index < out.length - 1 ? unit.sep : '')).join('');
    all.push(...log);
    return { text: next, changed: next !== text, corrections: log };
  }

  /** 문단 배열을 고친다. 면책뿐인 항목은 지우고 그 위치를 removed 로 돌려준다(구조화 블록을 쓰는 상품용). */
  function scrubList(items) {
    const log = [];
    const list = Array.isArray(items) ? items : [];
    const units = list.map((item) => (typeof item === 'string' ? analyse(item) : null));
    const kept = [];
    const removed = [];
    list.forEach((item, index) => {
      const unit = units[index];
      if (!unit) { kept.push(item); return; }
      if (unit.hedgeOnly && paragraphRemovable(unit, units.filter((other) => other && other !== unit), log)) { removed.push(index); return; }
      kept.push(unit.hedgeOnly ? item : scrubSentences(unit, log));
    });
    all.push(...log);
    return { items: kept, removed, changed: removed.length > 0 || kept.some((item, index) => item !== list[index]), corrections: log };
  }

  return { scrub, scrubList, get corrections() { return [...all]; } };
}

/** 한 번만 고칠 때의 단축형. */
export function scrubHedges(text, options = {}) {
  return createHedgeScrubber(options).scrub(text);
}
