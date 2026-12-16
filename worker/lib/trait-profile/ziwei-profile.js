// 자미두수 성향 프로필 2판(2026-12-17). 입력은 calculateZiweiAiChart 결과 그대로이고, 별을 다시 계산하지 않는다.
// 무게 순서: 명궁 주성(쌍성은 조합, 빈 궁은 맞은편 별) → 생년 사화 → 격국 → 명궁의 보좌성·살성 → 신궁 → 복덕궁(속마음) → 천이궁(겉모습) → 생년 화록.
// 🔴 명궁이 비었을 때 맞은편 별을 빌리는 규칙은 1-3a 가 ziwei-ai-chart.js coreStars 에 두는 것과 같다. 여기서는 12궁 표만 읽으므로 그 값이 바뀌어도 고칠 것이 없다.
// 🔴 생시 미상이면 명궁이 정해지지 않는다. 태어난 해에만 걸린 사화 하나만 쓴다(같은 해 천간에 태어난 사람은 같은 문장을 받는다 → dataQuality.partial).
import { assembleTraitProfile, traitFact } from './frame.js';
import { LIFE_EMPTY_CELLS, LIFE_PAIR_CELLS, LIFE_STAR_CELLS } from './kb/ziwei-life.js';
import { AUX_CELLS, BODY_CELLS, INNER_CELLS, OUTER_CELLS, PALACE_TOPICS, PATTERN_CELLS, SIHUA_JI_CELLS, SIHUA_LIFE_CELLS, SIHUA_LU_CELLS, YEAR_CELLS } from './kb/ziwei-palaces.js';

export const ZIWEI_TRAIT_KB_V2 = 'ziwei-trait-kb-20261217-v2';
const RANK = ['묘', '왕', '득', '리', '평', '불', '함'];
const BRIGHT = new Set(RANK.slice(0, 4));
// 명궁에 여럿이 함께 앉으면 앞의 것을 쓴다. 성격을 가장 뚜렷하게 바꾸는 살성부터 본다.
const AUX_ORDER = [['경양', ['경양']], ['타라', ['타라']], ['화령', ['화성', '영성']], ['공겁', ['지공', '지겁']], ['녹존', ['녹존']], ['창곡', ['문창', '문곡']], ['좌우', ['좌보', '우필']], ['괴월', ['천괴', '천월']], ['천마', ['천마']], ['함요', ['함지', '천요']]];
const TRIAD = ['명궁', '재백궁', '관록궁', '천이궁'];

const starsOf = (palace) => (Array.isArray(palace?.mainStars) ? palace.mainStars : []);
const named = (palace, star) => { const level = palace?.brightness?.[star]; return level ? `${star}(${level})` : star; };
const listed = (palace) => starsOf(palace).map((star) => named(palace, star)).join(', ') || '주성 없음';
/** 두 별이 함께 있으면 힘이 센 별. 힘이 같으면 앞의 별. 빈 궁은 '빈'. */
const leadStar = (palace) => [...starsOf(palace)].sort((a, b) => ((RANK.indexOf(palace.brightness?.[a]) + 99) % 99 || 0) - ((RANK.indexOf(palace.brightness?.[b]) + 99) % 99 || 0))[0] || '빈';
const fromCell = (key, layer, weight, evidence, cell) => {
  if (!cell) return null;
  const [label, place, family, axes, topics, scene, misread, need, strength, weakness, help] = cell;
  return traitFact({ key, layer, weight, evidence, label, place, family, axes, topics, scene, misread, need, strength, weakness, help });
};

function lifeFact(palace) {
  const life = palace('명궁'), facing = palace('천이궁');
  const own = starsOf(life), borrowed = !own.length, stars = borrowed ? starsOf(facing) : own;
  // 쌍성의 이름 순서는 원고 칸의 순서를 따른다.
  const find = (cells) => Object.keys(cells).find((name) => name.split('+').length === stars.length && name.split('+').every((star) => stars.includes(star)));
  const cells = borrowed ? LIFE_EMPTY_CELLS : own.length > 1 ? LIFE_PAIR_CELLS : LIFE_STAR_CELLS;
  const name = find(cells);
  if (!name) return null;
  const [label, axes, scene, misread, need, root, strength, weakness, help] = cells[name];
  const topics = Object.fromEntries([['love', '부부궁'], ['money', '재백궁'], ['work', '관록궁']].map(([topic, at]) => [topic, PALACE_TOPICS[topic][leadStar(palace(at))]]));
  topics.decision = PALACE_TOPICS.decision[leadStar(life)];
  return traitFact({ key: `${borrowed ? 'empty' : 'life'}:${name}`, layer: '명궁 주성', label, weight: 100, axes, place: 'usual', scene, misread, need,
    root: Array.isArray(root) ? root[BRIGHT.has(life.brightness?.[name]) ? 0 : 1] : root, strength, weakness, help,
    evidence: borrowed ? `명궁에 주성이 없어 맞은편 천이궁의 ${listed(facing)}을 빌려 봄` : `명궁 ${listed(life)}`,
    topics: Object.fromEntries(Object.entries(topics).map(([topic, [line, tip]]) => [topic, { line, help: tip }])) });
}

/** 명궁 삼방사정으로만 판정한다. 성립한 것 가운데 앞의 하나. */
function patternOf(palace) {
  const rows = TRIAD.map(palace), life = starsOf(rows[0]);
  const at = (star) => rows.find((row) => starsOf(row).includes(star));
  const all = (...stars) => stars.every(at);
  const level = (star) => at(star)?.brightness?.[star];
  const changes = rows.flatMap((row) => (row?.transformations || []).map((text) => String(text).split(':')[0]));
  if (['화록', '화권', '화과'].every((name) => changes.includes(name))) return ['삼기가회', '명궁 삼방사정에 화록·화권·화과가 모두 있음'];
  if (all('태양', '태음')) {
    if (['태양', '태음'].every((star) => ['묘', '왕'].includes(level(star)))) return ['일월병명', '삼방사정의 태양과 태음이 모두 묘·왕'];
    if (['태양', '태음'].every((star) => ['불', '함'].includes(level(star)))) return ['일월반배', '삼방사정의 태양과 태음이 모두 불·함'];
  }
  if (life.some((star) => ['칠살', '파군', '탐랑'].includes(star)) && all('칠살', '파군', '탐랑')) return ['살파랑', '명궁이 칠살·파군·탐랑의 삼합에 있음'];
  if (life.some((star) => ['천기', '태음', '천동', '천량'].includes(star)) && all('천기', '태음', '천동', '천량')) return ['기월동량', '명궁 삼방사정에 천기·태음·천동·천량이 모두 있음'];
  if (life.some((star) => ['자미', '염정', '무곡'].includes(star)) && all('자미', '염정', '무곡') && (at('천부') || at('천상'))) return ['자부염무상', '명궁이 자미·염정·무곡의 삼합에 있고 천부나 천상이 더해짐'];
  if (all('천부', '천상')) return ['부상조원', '삼방사정에서 천부와 천상이 명궁을 받쳐 줌'];
  return null;
}

/**
 * 자미 성향 프로필. 계산할 수 없으면 null(던지지 않는다. 성향이 빠져도 상담은 나가야 한다).
 * @param {object} chart calculateZiweiAiChart 결과(저장본도 된다). 생시 미상은 uncertainty.birthTimeUnknown 을 읽는다.
 * @param {{timeUnknown?:boolean}} [options]
 */
export function buildZiweiTraitProfileV2(chart, { timeUnknown = false } = {}) {
  try {
    if (timeUnknown === true || chart?.uncertainty?.birthTimeUnknown === true) {
      const { huaLu, huaJi } = chart.fourTransformations || {};
      const fact = fromCell(`year:${huaLu}`, '생년 사화', 100, `태어난 해의 사화: ${huaLu} 화록, ${huaJi} 화기`, YEAR_CELLS[huaLu]);
      return assembleTraitProfile({ system: 'ziwei', kbVersion: ZIWEI_TRAIT_KB_V2, candidates: [fact], timeUnknown: true,
        dataQuality: { hourKnown: false, partial: true, dropped: '시각에 따라 달라지는 명궁·신궁과 12궁 배치' } });
    }
    const rows = Array.isArray(chart?.palaces) ? chart.palaces : [];
    const palace = (name) => rows.find((row) => row?.name === name);
    if (!TRIAD.every(palace)) return null;
    const head = lifeFact(palace);
    if (!head) return null;
    const life = palace('명궁');
    const landed = (name) => {
      for (const row of rows) for (const text of row.transformations || []) { const [change, star] = String(text).split(':'); if (change === name) return { row, star }; }
      return null;
    };
    const ji = landed('화기'), lu = landed('화록'), pattern = patternOf(palace);
    const sitting = [...(life.assistantStars || []), ...(life.maleficStars || [])];
    const aux = AUX_ORDER.map(([name, stars]) => [name, stars.filter((star) => sitting.includes(star))]).filter(([, stars]) => stars.length);
    const inner = palace('복덕궁'), outer = palace('천이궁');
    const candidates = [head,
      ji && fromCell(`ji:${ji.row.name}`, '생년 사화', 92, `생년 ${ji.star} 화기가 ${ji.row.name}에 앉음`, SIHUA_JI_CELLS[ji.row.name]),
      ...['화권', '화과'].map((name) => { const hit = landed(name); return hit?.row === life ? fromCell(`life:${name}`, '생년 사화', 88, `생년 ${hit.star} ${name === '화과' ? '화과가' : `${name}이`} 명궁에 앉음`, SIHUA_LIFE_CELLS[name]) : null; }),
      pattern && fromCell(`pattern:${pattern[0]}`, '격국', 84, `${pattern[0]}: ${pattern[1]}`, PATTERN_CELLS[pattern[0]]),
      ...aux.slice(0, 1).map(([name, stars]) => fromCell(`aux:${name}`, '명궁 보좌성·살성', 78, `명궁에 ${stars.map((star) => named(life, star)).join(', ')} 동궁`, AUX_CELLS[name])),
      fromCell(`body:${chart.bodyPalace}`, '신궁', 72, `신궁이 ${chart.bodyPalace}에 앉음(${listed(palace(chart.bodyPalace))})`, BODY_CELLS[chart.bodyPalace]),
      inner && fromCell(`inner:${leadStar(inner)}`, '복덕궁', 66, `복덕궁 ${listed(inner)}`, INNER_CELLS[leadStar(inner)]),
      // 명궁이 비면 천이궁 별은 이미 대표 성향에 썼다.
      starsOf(life).length ? fromCell(`outer:${leadStar(outer)}`, '천이궁', 64, `천이궁 ${listed(outer)}`, OUTER_CELLS[leadStar(outer)]) : null,
      lu && fromCell(`lu:${lu.row.name}`, '생년 사화', 60, `생년 ${lu.star} 화록이 ${lu.row.name}에 앉음`, SIHUA_LU_CELLS[lu.row.name]),
    ];
    return assembleTraitProfile({ system: 'ziwei', kbVersion: ZIWEI_TRAIT_KB_V2, candidates, dataQuality: { hourKnown: true, borrowed: !starsOf(life).length, partial: false } });
  } catch {
    return null;
  }
}
