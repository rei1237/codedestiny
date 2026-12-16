// 성향 프로필 2판의 공용 틀(2026-12-17). 체계(사주·자미·서양·베다·숙요·타로)마다 파일 하나가 후보 사실을 만들고,
// 고르기·모순 정리·장 배정·프롬프트 줄·고객 문장은 모두 여기서 한다. 쓰는 법은 docs/context/trait-first.md "2판".
// 🔴 순수 모듈이다(DB·LLM 없음). 켜는 스위치와 판 고정은 index.js 와 engine-rollout.js 가 맡는다.
// 🔴 여기 판정은 LLM 본문을 막는 조건으로 쓰지 않는다. 빠진 것을 채우는 데만 쓴다.
import { sentencesOf } from '../../../lib/consultation/weakness-help.mjs';

export const TRAIT_PROFILE_V2 = 'trait-profile-v2';
export const MAX_TRAIT_FACTS = 8;
const MAX_TENSIONS = 2;
export const TRAIT_TOPICS = Object.freeze(['love', 'work', 'money', 'people', 'mind', 'decision']);
export const TRAIT_STEPS = Object.freeze(['scene', 'misread', 'need', 'strength', 'weakness', 'help']);

// 방향 꼬리표. 두 사실이 같은 축에서 반대를 가리키는지로 모순을 찾는다. [이어 주는 말, 맺는 말]
export const TRAIT_AXES = Object.freeze({
  v: { '+': ['하고 싶은 말을 바로 꺼내는데', '하고 싶은 말을 바로 꺼내요'], '-': ['속마음을 좀처럼 말하지 않는데', '속마음을 안에 담아 둬요'] },
  p: { '+': ['먼저 움직이고 보는데', '먼저 움직이고 봐요'], '-': ['오래 살피고 움직이는데', '오래 살핀 뒤에 움직여요'] },
  s: { '+': ['사람과 함께할 때 힘이 나는데', '사람에게 기대고 싶어져요'], '-': ['혼자 해내려고 하는데', '혼자 짊어지려고 해요'] },
  r: { '+': ['정해진 기준을 잘 지키는데', '정해진 기준부터 지켜요'], '-': ['내 방식대로 하는데', '내 방식대로 하고 싶어져요'] },
  b: { '+': ['시원하게 벌이는데', '시원하게 벌여요'], '-': ['아끼고 지키는데', '아끼고 지켜요'] },
});
// 성향이 드러나는 자리. [자리 이름, 두 번째 성향을 꺼낼 때 앞에 두는 말]
export const TRAIT_PLACES = Object.freeze({
  usual: ['평소에는', ''],
  duty: ['맡은 일 앞에서는', '맡은 일 앞에서는 이런 모습도 나와요.'],
  close: ['가까운 사람 앞에서는', '가까운 사람 앞에서는 또 다른 얼굴이 나와요.'],
  money: ['돈이나 몫이 걸리면', '돈이나 몫이 걸린 자리에서는 이런 모습도 있어요.'],
  judged: ['평가받는 자리에서는', '평가받는 자리에서는 이런 모습도 나와요.'],
  learn: ['무언가를 익힐 때는', '무언가를 익힐 때도 나다운 버릇이 있어요.'],
  joy: ['좋아하는 일을 할 때는', '좋아하는 일을 할 때는 이런 모습이 나와요.'],
  rival: ['겨루는 자리에서는', '겨루는 자리에 서면 이런 모습이 나와요.'],
  crowd: ['여럿이 함께 있을 때는', '여럿이 함께 있을 때는 이런 모습도 보여요.'],
  first: ['처음 만난 자리에서는', '처음 만난 자리에서는 이런 모습이 먼저 보여요.'],
  alone: ['혼자 있을 때는', '혼자 남으면 이런 마음이 올라와요.'],
  later: ['나이가 들수록', '나이가 들수록 또렷해지는 모습도 있어요.'],
  talk: ['말하고 결정할 때는', '말하고 결정할 때는 이런 버릇이 나와요.'],
  love: ['사랑을 할 때는', '사랑을 할 때는 이런 얼굴이 돼요.'],
  press: ['마음이 눌릴 때는', '마음이 눌릴 때는 이런 모습이 올라와요.'],
  path: ['삶의 방향을 정할 때는', '삶의 방향을 정할 때는 이런 힘이 움직여요.'],
  // 타로: 타고난 성격이 아니라 지금의 태도라서, 자리도 지금을 가리킨다.
  now: ['겉으로는', ''],
  spread: ['요즘 흐름을 보면', '요즘 흐름을 넓게 보면 이런 기운이 함께 있어요.'],
  role: ['사람들 사이에서는', '요즘 사람들 사이에서는 이런 자리를 맡고 있어요.'],
  mood: ['속을 들여다보면', '속을 한 겹 더 들여다보면 이런 흐름이 있어요.'],
});

const arr = (value) => (Array.isArray(value) ? value : [value]).map((v) => String(v ?? '').trim()).filter(Boolean);

/** 'v+ s-' → { v: 1, s: -1 } */
export function parseAxes(text = '') {
  const out = {};
  for (const token of String(text).split(/\s+/).filter(Boolean)) {
    const [axis, sign] = [token[0], token[1]];
    if (!TRAIT_AXES[axis] || !['+', '-'].includes(sign) || token.length !== 2) throw new Error(`INVALID_TRAIT_AXIS:${token}`);
    out[axis] = sign === '+' ? 1 : -1;
  }
  return out;
}

/**
 * 사실 하나를 만든다. 체계 파일은 이 함수로만 사실을 만든다.
 * @param {{key:string, layer:string, label:string, evidence:string, scene:any, misread?:any, need?:any, root?:any, strength:any, weakness:any, help:any,
 *   topics?:Record<string,{line:string,help?:string}>|string, weight:number, axes?:string, place?:string, family?:string}} input
 *   topics 는 주제별 문장이거나 'work money' 같은 주제 이름 목록(그때는 장면 문장을 쓴다).
 */
export function traitFact(input) {
  const { key, layer, label, evidence, weight, axes = '', place = 'usual', family = '' } = input;
  if (!key || !layer || !label || !evidence || !Number.isFinite(weight)) throw new Error(`INVALID_TRAIT_FACT:${key || ''}`);
  if (!TRAIT_PLACES[place]) throw new Error(`INVALID_TRAIT_PLACE:${place}`);
  const steps = { scene: arr(input.scene), misread: arr(input.misread), need: arr(input.need), strength: arr(input.strength), weakness: arr(input.weakness), help: arr(input.help) };
  for (const step of ['scene', 'need', 'strength', 'weakness', 'help']) if (!steps[step].length) throw new Error(`INCOMPLETE_TRAIT_FACT:${key}:${step}`);
  const topics = typeof input.topics === 'string'
    ? Object.fromEntries(input.topics.split(/\s+/).filter(Boolean).map((topic) => [topic, { line: steps.scene[0], help: steps.help[0] }]))
    : { ...(input.topics || {}) };
  for (const topic of Object.keys(topics)) if (!TRAIT_TOPICS.includes(topic)) throw new Error(`INVALID_TRAIT_TOPIC:${topic}`);
  return { key, layer, label, evidence, ...steps, root: arr(input.root), topics, weight, axes: parseAxes(axes), place, family: family.split(/\s+/).filter(Boolean) };
}

/** 원고 한 칸 [쉬운 이름, 자리, 무리, 방향 꼬리표, 주제, 장면, 오해, 속마음, 장점, 약점, 도움]을 사실로. 칸이 없으면 null. */
export function fromPlaceCell(key, layer, weight, evidence, cell) {
  if (!cell) return null;
  const [label, place, family, axes, topics, scene, misread, need, strength, weakness, help] = cell;
  return traitFact({ key, layer, weight, evidence, label, place, family, axes, topics, scene, misread, need, strength, weakness, help });
}

const sign = (n) => (n > 0 ? '+' : '-');
const opposedAxes = (a, b) => Object.keys(a.axes).filter((axis) => b.axes[axis] && b.axes[axis] !== a.axes[axis]);

function synthesize(a, b, axis) {
  return `${TRAIT_PLACES[a.place][0]} ${TRAIT_AXES[axis][sign(a.axes[axis])][0]}, ${TRAIT_PLACES[b.place][0]} ${TRAIT_AXES[axis][sign(b.axes[axis])][1].replace(/요$/, '요.')} 어느 한쪽이 거짓인 게 아니라, 자리에 따라 다른 모습이 나오는 거예요.`;
}

/**
 * 후보에서 최대 8개를 고른다. 무게 순서대로 보고
 *  1) 같은 무리(family)를 이미 다룬 사실은 버린다(같은 이야기를 두 번 하지 않는다).
 *  2) 이미 고른 사실과 방향이 반대면, 드러나는 자리가 다를 때만 두 모습으로 묶어 받는다(최대 2쌍). 자리가 같으면 버린다.
 * @returns {null|{version:string,kbVersion:string,system:string,headline:object,facts:object[],tensions:{a:string,b:string,axis:string,synthesis:string}[],dataQuality:object,timeUnknown:boolean}}
 */
export function assembleTraitProfile({ system, kbVersion, candidates = [], timeUnknown = false, dataQuality = {} }) {
  const sorted = candidates.filter(Boolean).map((fact, index) => ({ fact, index })).sort((x, y) => y.fact.weight - x.fact.weight || x.index - y.index).map((row) => row.fact);
  if (!sorted.length) return null;
  const facts = [], tensions = [], families = new Set(), splitAxes = new Set();
  for (const fact of sorted) {
    if (facts.length >= MAX_TRAIT_FACTS) break;
    if (facts.some((kept) => kept.key === fact.key) || fact.family.some((name) => families.has(name))) continue;
    const clashes = facts.flatMap((kept) => opposedAxes(kept, fact).map((axis) => ({ kept, axis })));
    if (clashes.some(({ kept }) => kept.place === fact.place)) continue;
    // 아직 설명하지 않은 축만 새 쌍이 된다. 이미 "자리에 따라 다르다"고 말한 축은 다시 묶지 않는다.
    const fresh = [...new Map(clashes.filter(({ axis }) => !splitAxes.has(axis)).map((row) => [row.axis, row])).values()];
    if (tensions.length + fresh.length > MAX_TENSIONS) continue;
    for (const { kept, axis } of fresh) {
      tensions.push({ a: kept.key, b: fact.key, axis, synthesis: synthesize(kept, fact, axis) });
      splitAxes.add(axis);
    }
    facts.push(fact);
    for (const name of fact.family) families.add(name);
  }
  return { version: TRAIT_PROFILE_V2, kbVersion, system, headline: facts[0], facts, tensions, dataQuality, timeUnknown: timeUnknown === true };
}

/**
 * 첫 장에서 함께 말하는 성향: 대표 성향과, 가까운 사람 앞에서 나오는 성향 하나(없으면 다음 사실).
 * 일하는 모습(격국 등)은 뒤 장 몫으로 남긴다. 생시를 알든 모르든 같은 사람의 첫 문단이 같아진다.
 */
export function leadFacts(profile) {
  if (!profile) return [];
  if (profile.lead) return profile.lead;
  const rest = profile.facts.slice(1);
  return [profile.headline, rest.find((fact) => fact.place === 'close') || rest[0]].filter(Boolean);
}
/** 맨 앞에 말하는 성향 조합의 이름. 변별력을 잴 때 쓴다. */
export const leadSignature = (profile) => leadFacts(profile).map((fact) => fact.key).join(' + ');

/**
 * 장마다 쓸 성향을 나눈다. 첫 장은 대표 성향(과 둘째 사실), 뒤 장은 그 주제가 본업인(topics 의 첫 이름) 아직 안 쓴 사실 하나.
 * 없으면 대표 성향의 주제 문장, 그다음은 주제에 걸치는 사실, 남은 사실 순서다. 다 쓰면 'none'. 같은 사실을 되풀이하지 않는다.
 * @param {object} profile
 * @param {{id:string, topic?:string}[]} chapters
 * @returns {{id:string, role:'lead'|'fact'|'topic'|'none', facts:object[], topic:string, topicLine:null|{line:string,help?:string}}[]}
 */
export function assignTraitFacts(profile, chapters = []) {
  const used = new Set(), usedTopics = new Set();
  const main = (fact) => Object.keys(fact.topics)[0];
  return chapters.map(({ id, topic = '' }, index) => {
    const row = { id, role: 'none', facts: [], topic, topicLine: null };
    if (!profile) return row;
    if (index === 0) {
      const facts = leadFacts(profile);
      facts.forEach((fact) => used.add(fact.key));
      return { ...row, role: 'lead', facts };
    }
    const free = profile.facts.filter((fact) => !used.has(fact.key));
    const matched = free.find((fact) => main(fact) === topic);
    const take = (fact) => { used.add(fact.key); return { ...row, role: 'fact', facts: [fact] }; };
    if (matched) return take(matched);
    const line = profile.headline.topics[topic];
    // 주제 문장이 따로 없어 장면을 주제로 쓴 사실은, 첫 장에서 이미 말한 장면을 되풀이하지 않는다.
    if (line && !usedTopics.has(topic) && line.line !== profile.headline.scene[0]) { usedTopics.add(topic); return { ...row, role: 'topic', topicLine: line }; }
    const near = free.find((fact) => fact.topics[topic]) || free[0];
    return near ? take(near) : row;
  });
}

const STEP_KO = { scene: '장면', misread: '남들이 오해하는 점', need: '지키려던 속마음', root: '바탕', strength: '장점', weakness: '약점', help: '도움이 되는 행동' };
const factLine = (fact, title) => [`- ${title}: ${fact.label} (근거: ${fact.evidence})`,
  ...['scene', 'misread', 'need', 'root', 'strength', 'weakness', 'help'].filter((step) => fact[step].length).map((step) => `  · ${STEP_KO[step]}: ${fact[step].join(' ')}`)];
export const TRAIT_PROMPT_RULE = '위 성향은 이 사람의 계산에서 나온 사실이다. 뜻을 지키면서 손님의 질문과 처지에 맞게 다시 쓰고, 문장을 그대로 옮기지 않는다. 장점과 약점은 짝으로, 약점 바로 뒤에는 도움이 되는 행동을 잇는다. 근거 괄호 속 용어는 본문에서 쉬운 말로 풀고, 여기에 없는 성격이나 과거 일을 지어내지 않는다.';

/**
 * 프로필 → 프롬프트 줄. facts 를 주면 그 장에 배정된 사실만 싣는다.
 * @param {object|null} profile
 * @param {{facts?:object[], topicLine?:{line:string,help?:string}|null, rule?:boolean}} [options]
 * @returns {string[]}
 */
export function traitProfilePromptLines(profile, { facts, topicLine = null, rule = true } = {}) {
  if (!profile) return [];
  const list = facts || profile.facts;
  if (!list.length && !topicLine) return [];
  const keys = new Set(list.map((fact) => fact.key));
  return [
    '[타고난 성향 근거]',
    ...list.flatMap((fact) => factLine(fact, fact.key === profile.headline.key ? '대표 성향' : `${TRAIT_PLACES[fact.place][0].replace(/는$/, '')} 나오는 성향`)),
    ...(topicLine ? [`- 이 주제에서 중요하게 여기는 것: ${topicLine.line}${topicLine.help ? ` 도움이 되는 행동: ${topicLine.help}` : ''}`] : []),
    ...profile.tensions.filter((row) => keys.has(row.a) && keys.has(row.b)).map((row) => `- 두 모습이 함께 있는 까닭: ${row.synthesis}`),
    ...(profile.timeUnknown ? ['- 태어난 시각을 몰라, 시각에 따라 달라지는 성향은 뺐다. 빠진 것이 있다고 손님에게 말하지 않는다.'] : []),
    ...(rule ? [`- 쓰는 법: ${TRAIT_PROMPT_RULE}`] : []),
  ];
}

const SPEECH_TAIL = [
  [/물어보세요\.$/, '물어봐.'], [/보세요\.$/, '봐.'], [/두세요\.$/, '둬.'], [/주세요\.$/, '줘.'], [/마세요\.$/, '마.'], [/하세요\.$/, '해.'],
  [/아니에요\.$/, '아니야.'], [/쓰세요\.$/, '써.'], [/고르세요\.$/, '골라.'], [/이에요\.$/, '이야.'], [/예요\.$/, '야.'],
];
/** 고객 문장의 말끝을 바꾼다. 원고는 해요체가 정본이고 반말(hae)은 여기서만 만든다. 따옴표 안의 말은 건드리지 않는다. 해라체는 지원하지 않는다. */
export function traitSpeech(sentence, speech = 'haeyo') {
  const text = String(sentence || '');
  if (speech !== 'hae') return text;
  for (const [pattern, value] of SPEECH_TAIL) if (pattern.test(text)) return text.replace(pattern, value);
  return text.replace(/요\.$/, '.');
}

// 오해 문장에 보는 사람이 빠져 있으면 채운다("힘든 일을 좋아하는 줄 알아요" → "다들 힘든 일을…"). 원고는 프롬프트 줄에서 "남들이 오해하는 점" 아래 놓이므로 주어를 적지 않아도 된다.
const SEEN_BY = /다들|남들|사람들|주변|주위|곁에서|누가|누군가|상대|친구|가족|오해받/u;
const SEERS = ['다들', '주변에서는', '사람들은', '남들은', '곁에서는', '옆에서는'];
// 한 사람의 글에서 같은 이음말이 두 번 나오지 않게 돌려 쓴다. 결과 하나를 만드는 동안 같은 used(Set)를 넘긴다.
// 장점 표지는 대표 성향만 "장점이에요"로 말하고, 뒤의 성향은 뜻이 같은 다른 말로 짚는다. 시작하는 말은 문장 길이와 체계로 정해, 사람마다 상품마다 같은 순서로 나오지 않게 한다.
const INNER = ['사실은', '실은', '알고 보면'];
const BUTS = ['대신', '하지만', '그런데', '다만', '그러면서도'];
const MERITS = ['큰 힘이에요', '남들이 부러워하는 점이에요', '사람을 끄는 매력이에요', '든든한 밑천이에요', '쉽게 흉내 내지 못할 재주예요', '타고난 복이에요', '가까이서 볼수록 빛나는 점이에요'];
const pick = (used, list, at = 0) => {
  const order = list.map((_, index) => list[(at + index) % list.length]);
  const word = order.find((item) => !used.has(item)) || order[0];
  used.add(word);
  return word;
};
// 원고가 이음말로 시작하는 문장. 처음이면 그대로, 이미 썼으면 안 쓴 말로 바꾸고, 다 썼으면 이음말 없이 쓴다.
const vary = (used, list, line) => {
  const word = list.find((item) => line.startsWith(`${item} `));
  if (!word) return line;
  if (!used.has(word)) { used.add(word); return line; }
  const rest = line.slice(word.length + 1);
  return list.every((item) => used.has(item)) ? rest : `${pick(used, list, list.indexOf(word))} ${rest}`;
};
const seen = (line, used) => {
  if (SEEN_BY.test(line) || !/(?:알아|여겨|봐|해|생각해|말해|기억해|놀라|놀려|맡겨|지나가)요\.$/u.test(line) || /(?:사람으로 통해|들어)요\.$/u.test(line)) return vary(used, SEERS, line);
  const who = pick(used, SEERS, line.length);
  return line.startsWith('그래서 ') ? `그래서 ${who} ${line.slice(4)}` : `${who} ${line}`;
};
// 오해 뒤에 속마음이 이유를 말하는 꼴("…거예요")이 아니면 "사실은"으로 잇는다.
const inner = (fact, used) => fact.need.map((line, index) => {
  if (index || !fact.misread.length || /^(?:속|실은|사실|그런데|하지만|정작|정말|바라는|그 밑|마음속|머릿속|이미|안에서)/u.test(line) || /(?:거예요|때문이에요|그래요|뿐이에요|아니에요|몰라요)\.$/u.test(line)) return vary(used, INNER, vary(used, BUTS, line));
  return INNER.every((item) => used.has(item)) ? line : `${pick(used, INNER)} ${line}`;
});
// 타로는 "지금의 태도"라서 타고났다는 말이나 오래 보아야 아는 말을 쓰지 않는다.
const NOW_MERITS = MERITS.slice(0, 4);
const merit = (fact, used, head, system) => fact.strength.map((line) => {
  if (!line.endsWith(' 장점이에요.')) return line;
  if (head && !used.has('장점이에요')) { used.add('장점이에요'); return line; }
  if (line.endsWith('지금의 장점이에요.')) return line.replace(/지금의 장점이에요\.$/u, `지금 ${pick(used, NOW_MERITS, line.length)}.`);
  return line.replace(/(?:가장 큰 )?장점이에요\.$/u, `${pick(used, line.includes('재주') ? MERITS.filter((word) => !word.includes('재주')) : MERITS, line.length + system.length * 2)}.`);
});
// 약점은 장점 바로 뒤에 오므로 이음말이 없어도 이어진다.
const flaw = (fact, used) => fact.weakness.map((line) => vary(used, BUTS, line));
const tensionOf = (profile, a, b) => profile.tensions.find((row) => row.a === a.key && row.b === b.key);
// 둘째 성향의 장면이 이미 자리를 말하고 있으면 여는 말을 붙이지 않는다.
const PLACED = /^(?:가까운|좋아하는 (?:사람|마음)|친한|처음|새로운 자리|낯선|퇴근|통장|혼자|집|상대|사랑|곁에|약속|한번 마음|마음에 드는|함께|오래 연락)|사람(?:이|에게|과|을|의)? .*(?:기분|표정|말투)/u;

/**
 * 프로필 → 고객에게 그대로 보여 줄 수 있는 문단. LLM 을 거치지 않는다.
 * 1문단은 알아봐 주기(장면 → 오해 → 속마음 → 바탕), 2문단은 장점 → 약점 → 도움, 3문단은 둘째 성향을 같은 순서로 쓴다.
 * 도움 문장은 "…세요"로 스스로 서므로 앞에 "이렇게 하면 도움이 돼요"를 붙이지 않는다.
 * @param {object|null} profile
 * @param {{facts?:object[], speech?:'haeyo'|'hae', compact?:boolean, used?:Set<string>}} [options] compact 는 대표 성향 여섯 걸음을 한 문단으로 쓴다.
 *   used 는 결과 하나를 만드는 동안 함께 쓰는 이음말 기록이다. 장마다 같은 Set 을 넘기면 같은 이음말이 되풀이되지 않는다.
 * @returns {string[]}
 */
export function traitCustomerParagraphs(profile, { facts, speech = 'haeyo', compact = false, used = new Set() } = {}) {
  if (!profile) return [];
  const [first, second] = facts || leadFacts(profile);
  if (!first) return [];
  // 교차 일치 프로필(cross-agreement.js)만 여는 말과 두 얼굴을 잇는 말을 갖는다.
  const opening = first.key === profile.headline.key ? profile.opening || [] : (compact && profile.tensions.find((row) => row.bridge && row.b === first.key)?.synthesis) || [];
  const say = (list) => list.map((sentence) => traitSpeech(sentence, speech)).join(' ');
  const open = (fact) => [...fact.scene.map((line) => vary(used, BUTS, line)), ...fact.misread.map((line) => seen(line, used)), ...inner(fact, used), ...fact.root];
  const balance = (fact) => [...merit(fact, used, fact.key === profile.headline.key, profile.system), ...flaw(fact, used), ...fact.help];
  const one = [...arr(opening), ...open(first)];
  if (compact) return [say([...one, ...balance(first)])];
  const out = [say(one), say(balance(first))];
  if (second) {
    const tension = tensionOf(profile, first, second);
    const link = tension ? sentencesOf([tension.synthesis])[0] : PLACED.test(second.scene[0]) ? '' : TRAIT_PLACES[second.place][1];
    out.push(say([link, ...open(second), ...balance(second)].filter(Boolean)));
  }
  return out;
}

/** 장 하나에 배정된 성향을 고객 문단으로. assignTraitFacts 의 한 줄을 그대로 받는다. */
export function traitChapterParagraphs(profile, assignment, { speech = 'haeyo', used = new Set() } = {}) {
  if (!profile || !assignment || assignment.role === 'none') return [];
  if (assignment.role === 'topic') return [[assignment.topicLine.line, assignment.topicLine.help].filter(Boolean).map((s) => traitSpeech(s, speech)).join(' ')];
  return traitCustomerParagraphs(profile, { facts: assignment.facts, speech, used, compact: assignment.role !== 'lead' });
}

/** 결과 하나의 모든 장. 장 나누기와 이음말 기록을 함께 맡는다. @returns {{id:string, topic:string, role:string, facts:object[], paragraphs:string[]}[]} */
export function traitResultParagraphs(profile, chapters, { speech = 'haeyo' } = {}) {
  const used = new Set();
  return assignTraitFacts(profile, chapters).map(({ id, topic, role, facts, ...row }) => ({ id, topic, role, facts, paragraphs: traitChapterParagraphs(profile, { id, topic, role, facts, ...row }, { speech, used }) }));
}

// 본문에 성향이 들어 있는지. 같은 뜻을 다르게 쓴 문장까지 다 알아보지는 못한다(빠졌다고 잘못 볼 수 있다). 그래서 채우는 데만 쓴다.
const STOP = new Set(['그래', '하지', '대신', '그런', '그러', '사람', '이렇', '도움', '장점', '약점', '가장', '있어', '없어', '때문', '먼저', '마음', '거예', '것이', '하는', '하고', '해서', '같은']);
const stems = (text) => new Set((String(text).match(/[가-힣]{2,}/g) || []).map((word) => word.slice(0, 2)).filter((stem) => !STOP.has(stem)));
const MIN_COVER = 0.4;
/** 성향의 한 걸음이 처음 나타나는 문장 번호. 없으면 -1. 두 문장에 걸쳐 쓴 것도 앞 문장 번호로 본다. */
export function traitStepIndex(fact, step, sentences) {
  const windows = sentences.map((sentence, index) => stems(`${sentence} ${sentences[index + 1] || ''}`));
  const own = sentences.map((sentence) => stems(sentence));
  const covered = (want, have) => [...want].filter((stem) => have.has(stem)).length / want.size >= MIN_COVER;
  const hits = (fact[step] || []).map((line) => stems(line)).filter((want) => want.size > 1)
    .map((want) => { const at = own.findIndex((have) => covered(want, have)); return at >= 0 ? at : windows.findIndex((have) => covered(want, have)); }).filter((at) => at >= 0);
  return hits.length ? Math.min(...hits) : -1;
}
/** 성향 사실의 어느 걸음이 본문에 나타나는지. present 는 장면이나 속마음 하나와 장점·약점 가운데 하나가 있을 때 참이다. */
export function findTraitInText(fact, text) {
  const sentences = sentencesOf(Array.isArray(text) ? text : [String(text || '')]);
  const found = TRAIT_STEPS.filter((step) => traitStepIndex(fact, step, sentences) >= 0);
  return { steps: found, present: (found.includes('scene') || found.includes('need')) && (found.includes('strength') || found.includes('weakness')) };
}

/** LLM 본문에서 대표 성향이 빠졌을 때 덧붙일 문단. 이미 있으면 빈 배열. 본문을 거절하거나 지우는 데 쓰지 않는다. */
export function missingTraitParagraphs(profile, text, { facts, speech = 'haeyo' } = {}) {
  const [first] = facts || leadFacts(profile);
  if (!first || findTraitInText(first, text).present) return [];
  return traitCustomerParagraphs(profile, { facts: [first], speech, compact: true });
}
