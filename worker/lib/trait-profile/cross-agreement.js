// 여러 체계가 함께 가리키는 성향을 먼저 말하는 교차 일치 프로필(2026-12-17). 입력은 체계별 2판 프로필이고 별을 다시 계산하지 않는다.
//  1) 사실마다 부록 G 의 일곱 축 가운데 어디를 가리키는지 본다(표에 없는 칸은 "확장"으로 새로 매겼다. docs/context/trait-kb-review.md 40절).
//  2) 서로 다른 두 근거 이상이 같은 축을 가리키면 일치다. 🔴 숙요와 베다는 둘 다 달이 머문 별에서 나오므로 한 근거로 센다.
//  3) 가장 크게 일치한 축을 먼저 말하고, 그 축을 받치는 가장 무거운 사실의 장면을 잇는다.
//  4) 다른 체계의 성향이 같은 자리에서 반대를 가리키면 하나를 숨기지 않고 "한 사람의 두 얼굴"로 잇는다.
// 돌려주는 모양은 다른 프로필과 같아서(headline·facts·tensions) 공용 틀의 문단·프롬프트 함수를 그대로 쓴다.
import { MAX_TRAIT_FACTS, TRAIT_AXES, TRAIT_PLACES, TRAIT_PROFILE_V2, leadFacts, parseAxes } from './frame.js';
import { AGREEMENT_AXES, AGREEMENT_OPENERS, SYSTEM_NAMES, TWO_FACES } from './kb/cross-axes.js';

export const CROSS_TRAIT_KB_V2 = 'cross-trait-kb-20261217-v2';
/** 근거의 뿌리. 같은 뿌리에서 나온 두 체계는 한 근거다. */
export const TRAIT_LINEAGE = Object.freeze({ saju: 'saju', ziwei: 'ziwei', western: 'western', vedic: 'moon', sukuyo: 'moon', tarot: 'tarot' });
const CORE = 1, EXT = 0.6, MIN_SUPPORT = 0.5, STRONG = 0.7, MAX_FACES = 2;

// 축 이름 앞에 ~ 를 붙인 것은 부록에 없어 새로 매긴 확장이다(무게를 낮춘다).
const SIGN_AXES = { 양: 'drive', 쌍둥이: 'expression', 게: 'care', 사자: 'standing', 처녀: 'sharp', 천칭: '~care', 전갈: 'sharp depth', 사수: 'freedom', 염소: 'standing', 물병: 'freedom', 물고기: '~depth ~care' };
const SIGN_ORDER = ['양', '황소', '쌍둥이', '게', '사자', '처녀', '천칭', '전갈', '사수', '염소', '물병', '물고기'];
const STEM = { 甲: 'drive', 丙: 'expression', 己: 'care', 辛: 'sharp', 壬: 'depth', 乙: '~care', 丁: '~care', 戊: '~standing', 庚: '~sharp ~drive', 癸: '~depth' };
const GOD = { 식신: 'expression', 상관: 'expression', 정관: 'standing', 편관: 'drive', 편인: 'depth', 정인: '~care', 비견: 'freedom', 겁재: 'freedom drive' };
// 부록에 있어도 우리 원고의 장면이 축과 다른 이야기를 하는 칸(천부: 곳간을 채움, 정인: 받은 정을 기억함)은 대표로 세우지 않고 받침으로만 센다.
const STAR = { 탐랑: 'expression', 거문: 'expression depth', 문곡: 'expression', 자미: 'standing', 천부: '~standing', 칠살: 'freedom drive', 파군: 'freedom drive', 무곡: 'sharp', 태음: 'depth care', 천량: 'care', 천기: '~expression', 태양: '~standing ~care', 천동: '~care', 천상: '~care', 염정: '~drive' };
const AUX = { 경양: 'sharp', 창곡: 'expression', 화령: '~drive', 천마: '~drive', 좌우: '~care' };
const NAKSHATRA = { 0: 'drive', 2: 'sharp', 4: 'expression', 7: 'care', 8: 'depth', 9: 'standing', 12: 'expression', 14: 'freedom', 17: 'standing', 23: 'depth', 1: '~depth', 3: '~care', 5: '~expression', 6: '~care', 11: '~standing', 13: '~sharp', 15: '~drive', 16: '~care', 18: '~depth', 19: '~expression', 20: '~standing', 21: '~depth', 24: '~drive', 25: '~depth', 26: '~care' };
const GRAHA = { Sun: 'standing', Moon: 'care', Mars: 'drive', Mercury: 'expression', Saturn: 'standing', Jupiter: '~care' };
const MANSION = { 觜: 'expression', 張: 'expression', 昴: 'standing', 斗: 'standing', 箕: 'freedom', 參: 'freedom drive', 井: 'sharp', 女: 'sharp', 壁: 'depth', 心: 'depth', 房: 'care', 室: 'drive', 角: '~care', 亢: '~freedom', 氐: '~drive', 尾: '~depth', 虛: '~depth', 危: '~drive', 奎: '~sharp', 婁: '~care', 胃: '~drive', 畢: '~standing', 鬼: '~freedom', 柳: '~drive', 星: '~depth', 翼: '~standing', 軫: '~care' };
const ASPECT = { Mercury: 'expression', Saturn: 'standing', Mars: 'drive', Pluto: 'depth', Moon: '', Venus: '~care', Uranus: '~freedom', Neptune: '~depth' };
const COURT = { 11: '', 12: 'drive', 13: 'care', 14: 'standing' };
const signs = (text) => String(text).split('/').map((part) => SIGN_AXES[part.replace(/^.*:/u, '').replace(/자리$/u, '')] || '');

/** 사실 하나가 가리키는 축과 무게. 부딪히는 방향의 사실은 그 축을 받치지 못한다. @returns {Record<string, number>} */
export function factAgreementAxes(system, fact) {
  const [kind, rest = ''] = [fact.key.slice(0, fact.key.indexOf(':')), fact.key.slice(fact.key.indexOf(':') + 1)];
  const rows = []; // [축 이름들, 이 칸의 몫, 칸마다 장면이 다른지]
  if (system === 'saju') {
    // 일간은 같아도 달마다 장면이 다르다. 그 칸의 방향이 축과 같을 때만 대표가 될 수 있다.
    if (kind === 'month' || kind === 'day') rows.push([STEM[rest[0]], kind === 'month' ? 1 : 0.7, true]);
    if (kind === 'god' || kind === 'gyeok') rows.push([GOD[rest.replace(/격$/u, '')], 1]);
    if (fact.key === 'none:관성') rows.push(['freedom', 1]);
    if (fact.key === 'element:metal-high') rows.push(['sharp', 1]);
    if (fact.key === 'element:water-high') rows.push(['depth', 1]);
  } else if (system === 'ziwei') {
    if (['life', 'empty', 'inner', 'outer', 'year'].includes(kind)) for (const star of rest.split('+')) rows.push([star === '화권' ? 'standing' : STAR[star], kind === 'life' ? 1 : 0.8]);
    if (kind === 'aux') rows.push([AUX[rest], 1]);
  } else if (system === 'western') {
    if (kind === 'sun') signs(rest).forEach((axes, i) => rows.push([axes, i ? 0.6 : 1]));
    if (['moon', 'asc', 'mercury', 'venus', 'mars'].includes(kind)) rows.push([signs(rest)[0], 0.8]);
    if (kind === 'aspect') { const planet = rest.split('-').find((name) => !['Sun', 'Moon'].includes(name)); rows.push([planet ? ASPECT[planet] : '', 0.8]); }
  } else if (system === 'vedic') {
    if (kind === 'nakshatra') rows.push([NAKSHATRA[rest.split('/')[0]], 1]);
    if (['lagna', 'moon-sign', 'sun-sign'].includes(kind)) rows.push([SIGN_AXES[SIGN_ORDER[rest]], 0.9]);
    if (kind === 'atmakaraka') rows.push([GRAHA[rest], 0.8]);
  } else if (system === 'sukuyo') {
    if (kind === 'mansion') rows.push([MANSION[rest], 1]);
  } else if (system === 'tarot') {
    const [code, turn] = rest.split(':');
    // 역방향은 그 힘이 막힌 모습이라 일치로 세지 않는다.
    if (kind === 'card' && turn === 'u') {
      rows.push([{ M00: 'freedom', M01: 'expression', M02: 'depth', M03: 'care', M04: 'standing', M07: 'drive', M11: 'sharp', M18: 'depth', C11: 'expression', S11: 'expression' }[code] || (code[0] === 'M' ? '' : COURT[Number(code.slice(1))] || ''), 1]);
    }
    if (kind === 'court') rows.push([COURT[rest], 0.8]);
    if (fact.key === 'lean:S') rows.push(['sharp', 0.9]);
  }
  const out = {};
  for (const [axes, share, varies] of rows) for (const token of String(axes || '').split(/\s+/).filter(Boolean)) {
    const ext = token[0] === '~', axis = ext ? token.slice(1) : token;
    const [tag, dir] = Object.entries(parseAxes(AGREEMENT_AXES[axis][1]))[0];
    if (fact.axes[tag] && fact.axes[tag] !== dir) continue;
    out[axis] = Math.max(out[axis] || 0, (ext ? EXT : CORE) * share * (varies && !fact.axes[tag] ? 0.65 : 1) * (fact.weight / 100));
  }
  return out;
}

// 방향 꼬리표로는 안 잡히는 반대: 새로 바꾸는 장면과 오래 지니는 장면.
const CHANGES = /처음부터 다시 놓|들어내|싫증|금세 (?:다른|질)|하루 만에 (?:바꾸|뒤집)|판을 뒤집|갈아엎/u;
const KEEPS = /몇 년을|몇 년이(?:고|나)|질리지 않|늘 가던|익숙한 것|오래 쓰|바꾸지 않/u;
const habit = (fact) => { const text = [...fact.scene, ...fact.need].join(' '); return CHANGES.test(text) ? 1 : KEEPS.test(text) ? -1 : 0; };
// 자리를 가리지 않고 나오는 성향끼리만 "같은 자리"로 본다. 숙요·베다·사주의 대표 성향은 모두 usual 이다.
const clash = (a, b) => {
  const axes = Object.keys(a.axes).filter((axis) => b.axes[axis] && b.axes[axis] !== a.axes[axis]);
  // 새것과 익숙한 것을 잇는 말은 빠르고 느린 것(p)까지 함께 설명한다.
  if (habit(a) * habit(b) < 0) return { axis: 'n', dir: habit(a), same: true, count: 1 + axes.filter((axis) => axis !== 'p').length };
  // 두 사실의 첫 꼬리표(가장 두드러진 방향)가 부딪히면 그 축을 먼저 고른다.
  const axis = axes.find((name) => Object.keys(b.axes)[0] === name) || axes[0];
  return axis ? { axis, dir: a.axes[axis], same: a.place === b.place, count: axes.length } : null;
};
const faces = (a, b, { axis, dir, same }) => {
  const sign = dir > 0 ? '+' : '-', back = dir > 0 ? '-' : '+';
  const line = same || axis === 'n' ? TWO_FACES[axis][sign] : `${TRAIT_PLACES[a.place][0]} ${TRAIT_AXES[axis][sign][0]}, ${TRAIT_PLACES[b.place][0]} ${TRAIT_AXES[axis][back][1]}.`;
  return { a: a.key, b: b.key, axis, bridge: true, synthesis: line };
};
const josa = (word, pair) => { const code = word.charCodeAt(word.length - 1) - 0xac00; return `${word}${code >= 0 && code % 28 ? pair[0] : pair[1]}`; };
const fill = (line, a, b) => line.replace('{A}와', josa(a, ['과', '와'])).replace('{B}와', josa(b, ['과', '와'])).replace('{B}를', josa(b, ['을', '를'])).replace('{B}가', josa(b, ['이', '가'])).replace('{A}', a).replace('{B}', b);

/**
 * 체계별 2판 프로필 여럿 → 교차 일치 프로필. 프로필이 하나도 없으면 null. 하나뿐이거나 일치가 없으면 agreed 가 빈 배열이고 가장 앞선 체계의 대표 성향으로 연다.
 * @param {(object|null)[]} profiles 체계마다 하나. 같은 체계는 앞의 것만 쓴다. 순서는 동점일 때의 우선순위다.
 * @returns {null|object} facts 의 key 는 "체계:원래 key" 이고 system 을 함께 갖는다. agreed: [{axis, label, line, score, lineages, support:string[]}]
 */
export function buildCrossTraitProfileV2(profiles = []) {
  // 🔴 생시를 모르는 자미 명반은 교차 일치에 넣지 않는다(2026-12-17). 시간이 다르면 명반 자체가 달라진다.
  // 묶음은 시작할 때 저장되므로 이미 시작한 상담의 글은 바뀌지 않는다.
  const list = (Array.isArray(profiles) ? profiles : []).filter((profile) => profile?.headline && TRAIT_LINEAGE[profile.system])
    .filter((profile) => !(profile.system === 'ziwei' && profile.timeUnknown === true)).filter((profile, i, all) => all.findIndex((row) => row.system === profile.system) === i);
  if (!list.length) return null;
  const facts = list.flatMap((profile, order) => profile.facts.map((fact) => ({ ...fact, key: `${profile.system}:${fact.key}`, system: profile.system, lineage: TRAIT_LINEAGE[profile.system], order, agrees: factAgreementAxes(profile.system, fact) })))
    .sort((a, b) => b.weight - a.weight || a.order - b.order);
  const byKey = (key) => facts.find((fact) => fact.key === key);
  // 축마다 뿌리별로 가장 센 받침 하나만 센다.
  const agreed = Object.keys(AGREEMENT_AXES).map((axis) => {
    const best = new Map();
    for (const fact of facts) if ((fact.agrees[axis] || 0) >= MIN_SUPPORT && (fact.agrees[axis] > (best.get(fact.lineage)?.agrees[axis] || 0))) best.set(fact.lineage, fact);
    const support = [...best.values()].sort((a, b) => b.agrees[axis] - a.agrees[axis]);
    return { axis, label: AGREEMENT_AXES[axis][0], line: AGREEMENT_AXES[axis][2], score: support.reduce((sum, fact) => sum + fact.agrees[axis], 0), lineages: support.map((fact) => fact.lineage), support: support.map((fact) => fact.key) };
  // 확장으로 매긴 칸끼리만 만난 것은 일치로 치지 않는다. 적어도 한쪽은 부록의 칸이어야 한다.
  }).filter((row) => row.lineages.length > 1 && row.support.some((key) => byKey(key).agrees[row.axis] >= STRONG)).sort((a, b) => b.score - a.score);
  const top = agreed[0];
  // 카드는 지금의 태도라서, 타고난 근거가 하나라도 있으면 카드가 먼저 나서지 않는다.
  const headline = top ? byKey(top.support.find((key) => !key.startsWith('tarot:')) || top.support[0]) : facts.find((fact) => fact.system !== 'tarot') || facts[0];
  const kept = [headline], tensions = [], split = new Set(), families = new Set(headline.family.map((name) => `${headline.system}:${name}`));
  const take = (fact) => {
    if (kept.includes(fact) || fact.family.some((name) => families.has(`${fact.system}:${name}`))) return false;
    const rows = kept.map((prev) => ({ prev, hit: clash(prev, fact) })).filter((row) => row.hit);
    // 한 사실이 여러 축에서 부딪히면 한 문장으로 이을 수 없다. 이미 두 얼굴로 말한 축도 다시 꺼내지 않는다.
    const axes = new Set(rows.map((row) => row.hit.axis));
    if (axes.size > 1 || rows.some((row) => row.hit.count > 1 || split.has(row.hit.axis)) || (rows.length && tensions.length >= MAX_FACES)) return false;
    if (rows.length) { tensions.push(faces(rows[0].prev, fact, rows[0].hit)); split.add(rows[0].hit.axis); }
    kept.push(fact);
    for (const name of fact.family) families.add(`${fact.system}:${name}`);
    return true;
  };
  // 둘째로 말하는 성향은 다른 뿌리의 가장 무거운 사실이다. 일치 문장과 다른 이야기를 하게, 같은 축을 받치는 사실은 뒤로 미룬다.
  const others = facts.filter((fact) => fact.lineage !== headline.lineage && fact.system !== 'tarot');
  const second = [...others.filter((fact) => !top || !fact.agrees[top.axis]), ...others, ...facts].find(take);
  // 남은 자리는 뿌리를 돌아가며 채운다. 카드(지금의 태도)도 한 번은 들어간다.
  const queue = new Map();
  for (const fact of facts) queue.set(fact.lineage, [...(queue.get(fact.lineage) || []), fact]);
  for (let more = true; more && kept.length < MAX_TRAIT_FACTS;) {
    more = false;
    for (const rest of queue.values()) { while (rest.length && kept.length < MAX_TRAIT_FACTS) { more = true; if (take(rest.shift())) break; } }
  }
  const names = top ? top.lineages.filter((name) => name !== 'tarot').map((name) => SYSTEM_NAMES[name]) : [];
  const openers = !top ? [] : names.length < 2 ? AGREEMENT_OPENERS.now : names.length > 2 ? AGREEMENT_OPENERS.many : AGREEMENT_OPENERS.two;
  const opener = openers[headline.scene[0].length % (openers.length || 1)];
  return { version: TRAIT_PROFILE_V2, kbVersion: CROSS_TRAIT_KB_V2, system: 'cross', systems: list.map((profile) => profile.system), agreed, headline, facts: kept, tensions,
    lead: [headline, second].filter(Boolean), opening: top ? [fill(opener, names.length > 2 ? names.slice(0, -1).join(', ') : names[0], names.at(-1)), top.line] : [],
    dataQuality: { kb: Object.fromEntries(list.map((profile) => [profile.system, profile.kbVersion])) }, timeUnknown: list.some((profile) => profile.timeUnknown) };
}
/** 맨 앞에 나오는 조합의 이름. 변별력을 잴 때 쓴다. */
export const crossSignature = (profile) => [profile.agreed[0]?.axis || 'none', ...leadFacts(profile).map((fact) => fact.key)].join(' + ');
