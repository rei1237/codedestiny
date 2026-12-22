// 서비스 검색: 웹 탐색 화면, /ggulggul/ 찾기, 앱인토스가 함께 쓰는 순수 함수.
//
// 순위 규칙
// 1. 직접 일치가 동의어 확장보다, 동의어 확장이 오타 허용보다 늘 앞선다.
// 2. 같은 단계 안에서는 필드 가중치 순: 이름 > 쉬운 이름 > 고유 이름 > 카드 키워드 > 질문 > 동의어 > 주제 > 설명.
//    오타 허용 결과는 직접·동의어 일치가 하나도 없을 때만 쓴다.
// 3. 두 글자 이하 검색어는 낱말 시작에서만 찾는다. "이사"가 "풀이 사람은"을 붙여 쓴 "풀이사람은"에 걸리지 않게 한다.
// 4. 여러 낱말 검색어는 전체 문구 일치와 "모든 낱말이 일치" 중 높은 쪽을 쓴다.
// 사전 조회는 Map 으로 한다. constructor·__proto__ 같은 입력이 객체 속성에 걸리지 않게 하기 위해서다.

const SEPARATORS = /[\s·,.?!:~()[\]{}/'"“”‘’&+|-]+/;
const SEPARATORS_ALL = new RegExp(SEPARATORS.source, 'g');
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const MAX_QUERY = 40;

const FIELDS = [
  ['name', 100], ['displayName', 90], ['brandName', 80], ['cardKeywords', 60],
  ['question', 50], ['synonyms', 45], ['topics', 35], ['desc', 20], ['legacy', 20],
];

// 검색어 → 같은 뜻으로 함께 찾을 말. 묶음 안의 낱말은 서로를 부른다.
const SYNONYM_GROUPS = [
  ['이직', '퇴사', '취업', '직장', '커리어', '진로', '직업'],
  ['재물', '금전', '돈', '재테크', '재정', '수입'],
  ['결혼', '배우자', '혼인', '결혼운'],
  ['재회', '다시만남', '헤어진'],
  ['궁합', '케미', '상성'],
  ['연애', '사랑', '인연', '남친', '여친', '남자친구', '여자친구'],
  ['신년', '새해', '올해', '내년', '연간운세'],
  ['자미두수', '자미', '紫微'],
  ['숙요점', '숙요', '27수', '이십칠수'],
  ['베다점', '베다', '나크샤트라', '인도점성술'],
  ['점성술', '별자리', '호로스코프', '서양점성술'],
  ['사주', '명리', '팔자', '만세력'],
  ['오늘', '오늘의운세', '일일운세', '데일리'],
  ['꿈', '해몽', '꿈해몽'],
  ['택일', '길일', '좋은날'],
  ['작명', '이름짓기', '개명'],
];
// 한쪽으로만 부르는 말(오래된 별칭, 흔한 오타 포함).
const ONE_WAY = [
  ['헤어진사람', ['재회', '궁합']], ['전남친', ['재회']], ['전여친', ['재회']],
  ['시험', ['학업', '진로', '공부', '적성']], ['조심할때', ['올해조심할때', '흑월의경고']],
  ['썸', ['그사람마음', '속마음']], ['짝사랑', ['그사람마음', '속마음']],
  ['연예운', ['연애']], ['사쥬', ['사주']], ['타루', ['타로']], ['이사', ['택일']],
  ['아기이름', ['작명']], ['애기이름', ['작명']],
];

export const normalize = text => String(text ?? '').toLowerCase().normalize('NFC').replace(SEPARATORS_ALL, '');
const tokensOf = text => String(text ?? '').toLowerCase().normalize('NFC').split(SEPARATORS).filter(Boolean);
const chosung = text => text.replace(/[가-힣]/g, ch => INITIALS[Math.floor((ch.charCodeAt(0) - 44032) / 588)]);
const isInitials = text => /^[ㄱ-ㅎ]+$/.test(text);

const EXPANSIONS = (() => {
  const map = new Map();
  const add = (from, to) => {
    const key = normalize(from);
    const list = map.get(key) || [];
    for (const word of to.map(normalize)) if (word !== key && !list.includes(word)) list.push(word);
    map.set(key, list);
  };
  for (const group of SYNONYM_GROUPS) for (const word of group) add(word, group);
  for (const [from, to] of ONE_WAY) add(from, to);
  return map;
})();

function asList(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

// 항목마다 정규화한 필드를 한 번만 만든다.
const prepared = new WeakMap();
function prepare(item) {
  let fields = prepared.get(item);
  if (fields) return fields;
  fields = FIELDS.map(([key, weight]) => ({
    weight,
    texts: asList(item[key]).filter(Boolean).map(text => {
      const tokens = tokensOf(text);
      return { full: normalize(text), tokens, initials: tokens.map(chosung) };
    }),
  }));
  prepared.set(item, fields);
  return fields;
}

function quality(entry, term) {
  if (entry.full === term) return 1;
  if (entry.tokens.includes(term)) return 0.95;
  if (entry.tokens.some(token => token.startsWith(term))) return 0.85;
  if (isInitials(term) && entry.initials.some(token => token.startsWith(term))) return 0.8;
  if (term.length >= 3 && entry.full.includes(term)) return 0.7;
  return 0;
}

// 가장 강한 필드 점수에, 같은 말이 다른 필드에도 있으면 그 근거를 10%씩 더한다(동점 정리).
function directScore(fields, term) {
  let best = 0, total = 0;
  for (const { weight, texts } of fields) {
    let field = 0;
    for (const entry of texts) field = Math.max(field, weight * quality(entry, term));
    best = Math.max(best, field);
    total += field;
  }
  return best ? best + (total - best) * 0.1 : 0;
}

function editDistanceAtMostOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function fuzzyScore(fields, term) {
  if (term.length < 3 || isInitials(term)) return 0;
  let best = 0;
  for (const { weight, texts } of fields.slice(0, 6)) {
    for (const entry of texts) {
      if (entry.tokens.some(token => editDistanceAtMostOne(token, term))) best = Math.max(best, weight * 0.5);
    }
  }
  return best;
}

// 한 낱말(정규화됨)에 대한 [단계, 점수]. 단계: 3 직접, 2 동의어, 1 오타 허용, 0 없음.
function termMatch(fields, term) {
  const direct = directScore(fields, term);
  if (direct > 0) return [3, direct];
  let expanded = 0;
  for (const word of EXPANSIONS.get(term) || []) expanded = Math.max(expanded, directScore(fields, word));
  if (expanded > 0) return [2, expanded];
  const fuzzy = fuzzyScore(fields, term);
  return fuzzy > 0 ? [1, fuzzy] : [0, 0];
}

function better(a, b) {
  return a[0] !== b[0] ? (a[0] > b[0] ? a : b) : (a[1] >= b[1] ? a : b);
}

function scoreItem(item, whole, parts) {
  const fields = prepare(item);
  let result = termMatch(fields, whole);
  if (parts.length > 1) {
    let all = [3, Infinity];
    for (const part of parts) {
      const hit = termMatch(fields, part);
      if (!hit[0]) { all = [0, 0]; break; }
      all = [Math.min(all[0], hit[0]), Math.min(all[1], hit[1])];
    }
    result = better(result, all);
  }
  return result;
}

/**
 * @param {Array<object>} items  name·displayName·brandName·cardKeywords·question·synonyms·topics·desc·legacy 를 가진 항목
 * @param {string} query
 * @returns {Array<object>} 일치한 항목(순위순). 검색어가 비면 입력 그대로.
 */
export function rankServices(items, query) {
  const raw = String(query ?? '').slice(0, MAX_QUERY);
  const whole = normalize(raw);
  if (!whole) return items;
  const parts = tokensOf(raw).map(normalize).filter(Boolean);
  const hits = items
    .map((item, index) => ({ item, index, hit: scoreItem(item, whole, parts) }))
    .filter(({ hit }) => hit[0] > 0);
  // 오타 허용 결과는 더 나은 일치가 하나도 없을 때만 보여 준다("속궁합"이 "궁합" 전체로 번지지 않게).
  const floor = hits.some(({ hit }) => hit[0] > 1) ? 2 : 1;
  return hits
    .filter(({ hit }) => hit[0] >= floor)
    .sort((a, b) => b.hit[0] - a.hit[0] || b.hit[1] - a.hit[1] || a.index - b.index)
    .map(({ item }) => item);
}

/**
 * 결과가 없으면 matches 는 비우고, 따로 보여 줄 제안(suggestions)을 돌려준다. 제안은 일치 결과가 아니다.
 * @param {Array<object>} items
 * @param {string} query
 * @param {{ fallback?: string[] }} [options]
 */
export function searchServices(items, query, { fallback = [] } = {}) {
  const matches = rankServices(items, query);
  const suggestions = normalize(query) && !matches.length
    ? fallback.map(id => items.find(item => item.id === id)).filter(Boolean)
    : [];
  return { matches, suggestions };
}
