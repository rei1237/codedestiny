// 2-7 (2026-12-18) 이어 묻기 추천 질문. 질문 답을 맡은 장이 선택 필드 followUpSuggestions 로 0~3개를 내고,
// 규칙에 어긋난 것은 버린 뒤 모자란 만큼 고민 종류별 준비 문장으로 채운다. 이 일로 장 생성을 거부하지 않는다(규칙 17).
// 판 고정: 새 주문 snapshot.followUpSuggest === FOLLOWUP_SUGGEST_VERSION 일 때만 요청·저장·표시한다. 한국어만.
// 채운 결과는 장 본문과 함께 저장되므로 다시 열어도 같고, 재열람에 LLM 을 부르지 않는다.

export const FOLLOWUP_SUGGEST_VERSION = 'fus-1';
export const FOLLOWUP_SUGGEST_FLAG = 'YEONGNYANGI_FOLLOWUP_SUGGESTIONS_V1';
export const FOLLOWUP_SUGGEST_MIN = 12;
export const FOLLOWUP_SUGGEST_MAX = 60;
export const FOLLOWUP_SUGGEST_COUNT = 3;
/** 추천 필드 몫으로 장 출력 토큰 상한에 더하는 양. */
export const FOLLOWUP_SUGGEST_TOKENS = 200;

export function followUpSuggestContract(register = 'hae') {
  return '선택 필드 followUpSuggestions: 이 장을 읽은 사용자가 상담가에게 이어서 물어볼 만한 질문 0~3개. '
    + `사용자가 직접 묻는 1인칭 한 문장 의문문으로 ${FOLLOWUP_SUGGEST_MIN}~${FOLLOWUP_SUGGEST_MAX}자, `
    + (register === 'haeyo' ? '해요체(예: ~할까요?)로 쓴다. ' : '반말(예: ~할까?)로 쓴다. ')
    + '이번 장 본문에 실제로 나온 근거(카드·격국·시기 등)나 제안한 행동을 이어받는다. '
    + '본문에 없는 사건·사람·날짜, 확정 예언을 바라는 질문, 면책·AI 언급, 상품·결제 권유, 이미 답한 질문의 반복, '
    + '의료·법률·투자 결정을 대신 내려 달라는 질문은 쓰지 않는다. 마땅한 질문이 없으면 빈 배열로 둔다.';
}

// 고민 종류 15가지(worker/yeongnyangi/fortune/ask/question-policy.ts questionTopics)별 준비 문장. 모두 '까?' 로 끝나
// 해요체는 '까요?' 로 바꿔 쓴다. 12~60자, 1인칭, 확정 예언·결정 대행 없음.
const PREPARED = Object.freeze({
  self: ['내 성향에서 먼저 바꿔 보면 좋은 습관은 무엇일까?', '부담을 덜 느끼려면 하루를 어떻게 나눠 쓰면 좋을까?', '내 강점을 지금 고민에 어떻게 살려 볼까?'],
  love: ['내 마음을 부담 없이 전하려면 어떻게 말하면 좋을까?', '상대의 반응을 볼 때 무엇을 신호로 삼으면 좋을까?', '관계를 서두르지 않으려면 무엇부터 지켜 볼까?'],
  reunion: ['연락한다면 첫 문장은 어떻게 시작하는 게 좋을까?', '답이 없을 때 어디까지 기다리는 게 좋을까?', '같은 이유로 멀어지지 않으려면 무엇을 먼저 바꿀까?'],
  compatibility: ['우리가 자주 부딪히는 지점은 어떻게 풀어 볼까?', '서로 다른 점을 맞춰 가려면 무엇부터 이야기할까?', '함께 지낼 때 내가 먼저 지켜야 할 선은 무엇일까?'],
  marriage: ['결혼 이야기를 꺼낸다면 어떤 순서로 말하면 좋을까?', '함께 살기 전에 꼭 맞춰 볼 생활 조건은 무엇일까?', '결정을 미루는 마음은 어떻게 정리해 볼까?'],
  family: ['가족에게 내 선택을 설명할 때 어떻게 말하면 좋을까?', '가족의 기대와 내 생활 사이에 선을 어떻게 그을까?', '부딪힌 뒤에 관계를 다시 잇는 방법은 무엇일까?'],
  study: ['남은 기간 공부 순서를 어떻게 다시 짜면 좋을까?', '집중이 흐트러질 때 무엇부터 정리하면 좋을까?', '점수가 멈췄을 때 확인해 볼 신호는 무엇일까?'],
  career: ['나에게 맞는 일을 고를 때 무엇을 기준으로 삼을까?', '지원하기 전에 내 강점을 어떻게 정리해 볼까?', '지금 경험을 쌓으려면 어떤 일부터 시작할까?'],
  job_change: ['옮긴다면 어떤 조건부터 확인해야 할까?', '지금 회사에서 먼저 이야기해 볼 것은 무엇일까?', '결정하기 전에 무엇을 더 알아보면 좋을까?'],
  money: ['지출에서 가장 먼저 줄여 볼 항목은 무엇일까?', '돈을 모으려면 통장을 어떻게 나눠 쓰면 좋을까?', '수입을 늘리려면 내 강점을 어디에 써 볼까?'],
  business: ['확장하기 전에 꼭 확인할 숫자는 무엇일까?', '고정비 부담을 줄이려면 무엇부터 정리할까?', '사업에서 내 강점을 더 살릴 방법은 무엇일까?'],
  move: ['옮기기 전에 생활비를 어떻게 다시 계산해 볼까?', '새 곳에서 적응하려면 무엇부터 준비하면 좋을까?', '옮길지 정할 때 무엇을 기준으로 삼으면 좋을까?'],
  timing: ['지금 시기에 가장 먼저 힘을 실을 일은 무엇일까?', '흐름이 바뀌는 때를 어떤 신호로 알아차릴까?', '다음 시기를 준비하려면 지금 무엇을 해 둘까?'],
  health: ['지칠 때 생활 리듬을 어디서부터 다시 잡을까?', '쉬는 시간을 지키려면 일과를 어떻게 나눌까?', '회복을 돕는 작은 습관은 무엇부터 시작할까?'],
  other: ['이번 상담에서 내가 먼저 해 볼 행동은 무엇일까?', '말해 준 기준을 내 상황에 적용하면 어떻게 될까?', '특히 주의하라고 한 부분을 더 자세히 알 수 있을까?'],
});
// 대표 성향 틀: 장 본문이 읽어 낸 성향에 기대는 질문. 고민 종류와 무관하게 마지막으로 채운다.
const TRAIT_FRAMES = Object.freeze([
  '내 성향으로 보면 이 고민에서 먼저 조심할 점은 무엇일까?',
  '내 강점을 이번 고민에 살리려면 어떻게 해야 할까?',
]);

// 사용자 질문으로 부적절한 것: 상품·결제 권유, AI·면책 언급, 확정 예언, 결정 대행, 내부 근거 ID, 링크·마크업.
const BANNED = /(?:\bAI\b|인공지능|챗봇|면책|결제|이용권|월정석|구매|상품|가격|할인|쿠폰|보장|반드시|무조건|100\s*%|확실히|틀림없이|진단|처방|약을|복용|소송|고소|변호사|투자(?:해|할|하)|주식|코인|대출을?\s*받|https?:|www\.|<\/?[a-z]|[A-Za-z]+\.[A-Za-z]+|\b[FT]\d+\b)/iu;
// 상담가가 사용자에게 하는 말(2인칭 지시)은 사용자의 1인칭 질문이 아니다.
const SECOND_PERSON = /^(?:너는|너의|네가|당신은|당신의|당신이|손님은|손님의|손님이)/u;

const squash = (text) => String(text || '').replace(/[\s\p{P}\p{S}]/gu, '');
function grams(text) {
  const s = squash(text);
  const set = new Set();
  for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
  return set;
}
function similar(a, b) {
  const x = grams(a), y = grams(b);
  if (!x.size || !y.size) return squash(a) === squash(b);
  let shared = 0;
  for (const g of x) if (y.has(g)) shared++;
  return 2 * shared / (x.size + y.size) >= 0.8;
}
const withRegister = (text, register) => register === 'haeyo' ? text.replace(/까\?$/u, '까요?') : text;

/** 모델이 낸 문장 하나를 다듬는다. 규칙에 어긋나면 빈 문자열. */
export function cleanSuggestion(value) {
  if (typeof value !== 'string') return '';
  let text = value.replace(/\s+/gu, ' ').trim()
    .replace(/^(?:[-*•·]|\d+[.)]|[“"'‘「『])\s*/u, '')
    .replace(/[”"'’」』]+$/u, '')
    .replace(/？/gu, '?')
    .trim();
  if (!text.endsWith('?')) return '';
  if (/[.!?。！]/u.test(text.slice(0, -1))) return '';
  const length = [...text].length;
  if (length < FOLLOWUP_SUGGEST_MIN || length > FOLLOWUP_SUGGEST_MAX) return '';
  if (BANNED.test(text) || SECOND_PERSON.test(text)) return '';
  return text;
}

/**
 * 모델 추천과 준비 문장을 합쳐 정확히 3개를 돌려준다. 같은 입력이면 늘 같은 결과(결정적)다.
 * asked: 원 질문과 이미 물은 질문들. 이와 같거나 거의 같은 문장은 버린다.
 */
export function normalizeFollowUpSuggestions(raw, { category = 'other', asked = [], register = 'hae' } = {}) {
  const picked = [];
  const taken = (text) => asked.some((q) => similar(text, q)) || picked.some((p) => similar(text, p));
  for (const item of Array.isArray(raw) ? raw : []) {
    const text = cleanSuggestion(item);
    if (text && !taken(text)) picked.push(text);
    if (picked.length >= FOLLOWUP_SUGGEST_COUNT) return picked;
  }
  const prepared = [...(PREPARED[category] || []), ...TRAIT_FRAMES, ...PREPARED.other].map((text) => withRegister(text, register));
  for (const text of prepared) {
    if (picked.length >= FOLLOWUP_SUGGEST_COUNT) break;
    if (!taken(text)) picked.push(text);
  }
  return picked;
}

export const FOLLOWUP_PREPARED_TOPICS = Object.freeze(Object.keys(PREPARED));

/** 모델의 원래 응답(문자열 또는 객체)에서 followUpSuggestions 배열만 꺼낸다. 없거나 깨졌으면 빈 배열. */
export function rawFollowUpSuggestions(raw) {
  let value = raw;
  if (typeof value === 'string') { try { value = JSON.parse(value); } catch { return []; } }
  return value && typeof value === 'object' && Array.isArray(value.followUpSuggestions) ? value.followUpSuggestions : [];
}

/**
 * 판이 고정된 주문의 질문 답 장(questionAnswers 가 있는 장)에 추천 3개를 붙인다. 다른 장은 그대로 돌려준다.
 * 이미 붙은 추천(저장된 초안)을 먼저 살리고, 모델 응답 → 준비 문장 순으로 채운다.
 */
export function attachFollowUpSuggestions(body, raw, { consultation, persona, voiceStyle } = {}) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.questionAnswers) || !body.questionAnswers.length) return body;
  const existing = Array.isArray(body.followUpSuggestions) ? body.followUpSuggestions : [];
  const asked = [consultation?.question, ...(consultation?.questions || []).map((q) => q?.text)].filter((q) => typeof q === 'string' && q.trim());
  const category = consultation?.questionDecision?.category || consultation?.topicId || 'other';
  const register = persona || voiceStyle === 'honorific' ? 'haeyo' : 'hae';
  return { ...body, followUpSuggestions: normalizeFollowUpSuggestions([...existing, ...rawFollowUpSuggestions(raw)], { category, asked, register }) };
}

/** 대화 화면에 보일 추천: 판 고정 주문의 저장된 추천 중 아직 묻지 않은 것. 없으면 undefined. */
export function visibleFollowUpSuggestions(snapshot, chapters, askedQuestions = []) {
  if (snapshot?.followUpSuggest !== FOLLOWUP_SUGGEST_VERSION) return undefined;
  const saved = (Array.isArray(chapters) ? chapters : []).find((chapter) => Array.isArray(chapter?.followUpSuggestions) && chapter.followUpSuggestions.length)?.followUpSuggestions;
  if (!saved) return undefined;
  const asked = new Set(askedQuestions.map(squash));
  return saved.filter((text) => typeof text === 'string' && !asked.has(squash(text)));
}
