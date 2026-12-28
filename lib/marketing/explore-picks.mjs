// "연이가 골라 줄게요": 두 번 누르면 카드 세 장을 고른다. 카드에 붙은 태그만 보고 고르며 LLM 을 부르지 않는다.
// 받는 목록에 있는 것만 고르므로, 질문형 상담(conceptEntries)은 판매가 확인된 것만 넣어서 부른다.
export const PICK_SIZE = 3;
export const PICK_CONCERNS = [
  { id:'people', topics:['love'], near:['self'] },
  { id:'work', topics:['work'], near:['life'] },
  { id:'year', topics:['life','today'], near:['family','self'] },
  { id:'self', topics:['self','fun'], near:['life'] },
];

// won 은 카탈로그 상품에만 있다. 나머지는 화면에 적는 가격 글자에서 읽는다.
export function priceInWon(entry) {
  if (Number.isFinite(entry.won)) return entry.won;
  const digits = /([\d,]+)원/.exec(entry.price || '')?.[1];
  return digits ? Number(digits.replaceAll(',', '')) : 0;
}

const isConsultation = entry => Boolean(entry.concept || entry.consultHref || entry.method === '상담');
const MODES = {
  free:entry => Boolean(entry.free || entry.freeStart),
  friend:entry => Boolean(entry.friend),
  deep:entry => Boolean(entry.purchasable && (isConsultation(entry) || entry.depth || priceInWon(entry) >= 10_000)),
};
export const PICK_MODES = Object.keys(MODES);

const has = (entry, topics) => (entry.topicIds || []).some(topic => topics.includes(topic));

// 고른 고민에 딱 맞는 것(1) → 이웃 주제(2) → 보는 방식만 맞는 것(3). 보는 방식은 끝까지 지켜서 "무료로"에 유료가 섞이지 않는다.
export function pickCandidates(entries, concernId, mode) {
  const concern = PICK_CONCERNS.find(item => item.id === concernId);
  const fits = MODES[mode];
  if (!concern || !fits) return [];
  return entries
    .filter(entry => entry.kind !== 'pass' && !has(entry, ['read']) && fits(entry))
    .map(entry => ({ entry, tier:has(entry, concern.topics) ? 1 : has(entry, concern.near) ? 2 : 3 }))
    .sort((a, b) => a.tier - b.tier);
}

const shuffled = (list, random) => {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

// seen 은 이미 보여 준 id. 딱 맞는 것부터 쓰고, 같은 단계 안에서는 보는 방법(타로·사주…)이 겹치지 않는 것을 먼저 고른다.
// 남은 것이 세 장보다 적으면 방금 보여 준 세 장(seen 의 끝)만 빼고 처음부터 다시 섞는다.
export function drawPicks(candidates, { seen = [], random = Math.random } = {}) {
  const without = ids => candidates.filter(({ entry }) => !ids.includes(entry.id));
  let pool = without(seen);
  if (pool.length < PICK_SIZE) pool = without(seen.slice(-PICK_SIZE));
  if (pool.length < PICK_SIZE) pool = candidates;
  const picks = [];
  for (const tier of [1, 2, 3]) {
    let rest = shuffled(pool.filter(item => item.tier === tier), random);
    while (rest.length && picks.length < PICK_SIZE) {
      const methods = picks.map(({ entry }) => entry.method);
      const next = rest.find(({ entry }) => !methods.includes(entry.method)) || rest[0];
      picks.push(next);
      rest = rest.filter(item => item !== next);
    }
  }
  return picks;
}

// 카드마다 붙는 이유 한 줄의 문구 키. 카드에 실제로 적힌 사실(준비할 것·무료 여부·담당·보는 방법·주제)만 쓴다.
const NEED_REASONS = new Set(['none', 'question', 'time', 'partner', 'mbti', 'photo', 'dream', 'child', 'pet']);
const METHOD_REASONS = {
  사주:'saju', 타로:'tarot', '인도 별점':'vedic', '서양 별자리':'astrology', 자미두수:'ziwei', 숙요:'sukuyo',
  신탁:'oracle', 상담:'talk', 궁합:'match',
};
export function pickReasonKeys({ entry, tier }, concernId, mode) {
  const need = NEED_REASONS.has(entry.need) ? ['need.' + entry.need] : [];
  const access = mode !== 'free' || need.length ? [] : [entry.freeStart ? 'free.start' : 'free.birth'];
  const by = entry.by?.[0] ? ['by.' + entry.by[0]] : [];
  // 어느 카드에나 맞는 두 문장. 앞의 것과 합쳐 카드마다 늘 세 개 이상이라 세 장의 이유가 겹치지 않는다.
  const always = ['any.' + mode, 'method.' + (METHOD_REASONS[entry.method] || 'other')];
  // 딱 맞는 주제가 아니면 그 사실을 먼저 말한다.
  if (tier !== 1) return ['near.' + mode, ...need, ...access, ...by, ...always];
  const topic = concernId + '.' + mode;
  return mode === 'free' ? [...need, ...access, topic, ...by, ...always] : [topic, ...need, ...by, ...always];
}

// 세 장의 이유가 서로 다르게 나오도록 나눠 준다. 앞쪽 문구일수록 그 카드에 더 잘 맞으므로 순번의 합이 작은 쪽을 고른다.
export function pickReasons(picks, concernId, mode) {
  const options = picks.map(pick => pickReasonKeys(pick, concernId, mode));
  let best = { cost:Infinity, keys:options.map(keys => keys[0]) };
  const assign = (index, keys, cost) => {
    if (cost >= best.cost) return;
    if (index === options.length) { best = { cost, keys }; return; }
    options[index].forEach((key, order) => { if (!keys.includes(key)) assign(index + 1, [...keys, key], cost + order); });
  };
  assign(0, [], 0);
  return best.keys;
}
