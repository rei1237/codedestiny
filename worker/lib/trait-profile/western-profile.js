// 서양 점성 성향 프로필 2판(2026-12-17). 입력은 toNatalReadingChart 모양의 출생 차트이고, 자리·각·원소 무게는 무료 화면과 같은 계산(natal-reading.js context)을 쓴다.
// 무게 순서: 태양(상승을 알면 첫인상을 함께) → 달 → 상승 → 상승 주인 별 → 가장 정확한 긴장각 → 원소 치우침 → 금성·화성·수성.
// 🔴 생시를 모르면 상승·하우스·주인 별·달의 각을 쓰지 않는다. 그날 별자리를 옮기는 별(주로 달)도 쓰지 않는다(origin/main astrology-time-unknown.js 와 같은 원칙).
// 🔴 생시를 모르는 차트는 정오로 계산된 것이어야 한다. 하루 동안의 움직임을 정오 앞뒤로 나눠 판정한다.
import natalReading from '../../../js/core/astro/natal-reading.js';
import { assembleTraitProfile, traitFact } from './frame.js';
import { ASC_CELLS, MARS_CELLS, MERCURY_CELLS, MOON_CELLS, SUN_CELLS, SUN_TOPICS, VENUS_CELLS } from './kb/western-signs.js';
import { ASPECT_CELLS, ELEMENT_CELLS, RULER_HOUSE_CELLS } from './kb/western-structure.js';

const { context, SIGN, KO, RULER, ELEMENTS, EL_KO, WEIGHT, jo } = natalReading._shared;
export const WESTERN_TRAIT_KB_V2 = 'western-trait-kb-20261217-v2';
const MODERN_RULER = { 7: 'Pluto', 10: 'Uranus', 11: 'Neptune' };
// 정오 앞뒤 열두 시간 동안 가장 많이 움직이는 각도.
const HALF_DAY = { Sun: 0.52, Moon: 7.7, Mercury: 1.15, Venus: 0.65, Mars: 0.45 };
const PERSONAL = Object.keys(HALF_DAY);
// 합도 넣는다. 원고는 두 별이 부딪히거나 겹칠 때의 모습만 다룬다(해와 달의 합은 뺀다).
const ASPECT_KO = { conjunction: '합', square: '사각', opposition: '대립' };
const DIGNITY_KO = { 5: '제 별자리', 4: '고양', '-4': '추락', '-5': '손상' };

const fromCell = (key, layer, weight, place, evidence, [label, axes, topics, scene, need, strength, weakness, help]) => (
  traitFact({ key, layer, weight, place, evidence, label, axes, topics, scene, need, strength, weakness, help }));
const signCell = ([label, axes, scene, need, strength, weakness, help], topics) => [label, axes, topics, scene, need, strength, weakness, help];

/**
 * 서양 성향 프로필. 계산할 수 없으면 null(던지지 않는다. 성향이 빠져도 상담은 나가야 한다).
 * @param {{chart?:object, timeUnknown?:boolean, daySigns?:Record<string,[number,number]>}} input
 *   chart 는 worker/lib/astro-basic-deep-report.js toNatalReadingChart(swissChart, timeKnown) 결과. 출생지를 몰라 asc 가 없으면 상승·하우스 없이 쓴다.
 *   daySigns 는 생시 미상일 때 그날 0시와 23시 59분의 별자리 번호({ Moon: [5, 6] }). 안 주면 정오 자리와 하루 움직임으로 판정한다.
 */
export function buildWesternTraitProfileV2({ chart, timeUnknown = false, daySigns = null } = {}) {
  try {
    if (!chart?.sun || !chart?.moon) return null;
    const hourKnown = timeUnknown !== true;
    const ctx = context(chart, { timeKnown: hourKnown });
    const { pos } = ctx;
    const sure = (body) => {
      if (!pos[body]) return false;
      if (hourKnown) return true;
      const day = daySigns?.[body];
      if (Array.isArray(day) && day.length === 2) return day[0] === day[1];
      return pos[body].deg > HALF_DAY[body] && pos[body].deg < 30 - HALF_DAY[body];
    };
    const at = (body) => SIGN[pos[body].signIdx];
    const out = [];
    // 1. 태양. 상승을 알면 '남들이 오해하는 점'을 첫인상으로 쓴다.
    if (sure('Sun')) {
      const [label, axes, scene, misread, need, root, strength, weakness, help] = SUN_CELLS[pos.Sun.signIdx];
      const asc = pos.ASC ? pos.ASC.signIdx : null;
      out.push(traitFact({ key: asc === null ? `sun:${at('Sun')}` : `sun:${at('Sun')}/asc:${SIGN[asc]}`, layer: '태양', weight: 100, place: 'usual', label, axes, scene,
        misread: asc === null ? misread : ASC_CELLS[asc][2], need, root, strength, weakness, help,
        evidence: `태양 ${at('Sun')}${asc === null ? '' : `, 첫인상은 상승 ${SIGN[asc]}`}`,
        topics: Object.fromEntries(Object.entries(SUN_TOPICS).map(([topic, rows]) => [topic, { line: rows[pos.Sun.signIdx][0], help: rows[pos.Sun.signIdx][1] }])) }));
    }
    // 2. 달
    if (sure('Moon')) out.push(fromCell(`moon:${at('Moon')}`, '달', 95, 'close', `달 ${at('Moon')}`, signCell(MOON_CELLS[pos.Moon.signIdx], 'mind love')));
    // 3. 상승과 4. 상승 주인 별(전통 방식. 현대 행성은 근거 줄에 보조로만 적는다)
    if (pos.ASC) {
      const asc = pos.ASC.signIdx, [label, axes, , scene, need, strength, weakness, help] = ASC_CELLS[asc];
      out.push(fromCell(`asc:${SIGN[asc]}`, '상승', 90, 'first', `상승 ${SIGN[asc]}`, [label, axes, 'people', scene, need, strength, weakness, help]));
      const ruler = pos[RULER[asc]], modern = pos[MODERN_RULER[asc]];
      out.push(fromCell(`ruler:${ruler.house}`, '상승 주인 별', 80, 'path',
        `상승 ${SIGN[asc]}의 주인 별 ${jo(KO[RULER[asc]], '이/가')} ${ruler.house}하우스 ${SIGN[ruler.signIdx]}에 있음${DIGNITY_KO[ruler.dignity] ? `(${DIGNITY_KO[ruler.dignity]})` : ''}${modern ? `, 보조 주인 별 ${KO[MODERN_RULER[asc]]} ${modern.house}하우스` : ''}`,
        RULER_HOUSE_CELLS[ruler.house - 1]));
    }
    // 5. 긴장각. 생시를 알 때와 모를 때 같은 각을 먼저 말하도록, 달이 끼지 않은 각 하나를 앞에 두고 달의 각은 뒤에 둔다.
    const named = (row) => `${row.a}-${row.b}`;
    const hard = ctx.aspects.filter((row) => ASPECT_KO[row.type] && ASPECT_CELLS[named(row)] && !(named(row) === 'Sun-Moon' && row.type === 'conjunction'));
    const still = hard.filter((row) => row.a !== 'Moon' && row.b !== 'Moon');
    // 생시를 모르면 하루 안에 순서가 바뀌지 않을 만큼 앞선 각만 쓴다.
    const first = hourKnown || !still[1] || still[1].orb - still[0].orb > 2 ? still[0] : null;
    const settled = first && (hourKnown || first.orb <= 4.5) ? first : null;
    const moonRow = hourKnown ? hard.find((row) => row.a === 'Moon' || row.b === 'Moon') : null;
    const pressed = [[settled, 75], [moonRow, 58]].filter(([row]) => row).map(([row, weight]) => fromCell(`aspect:${named(row)}`, '긴장각', weight, 'press', `${jo(KO[row.a], '과/와')} ${KO[row.b]}의 ${ASPECT_KO[row.type]}(오차 ${row.orb}도)`, ASPECT_CELLS[named(row)]));
    // 달의 각이 앞의 각과 반대를 말하면 넣지 않는다. 그래야 생시를 모를 때 받은 글과 어긋나지 않는다.
    out.push(...pressed.filter((fact) => fact === pressed[0] || !Object.keys(fact.axes).some((axis) => pressed[0].axes[axis] && pressed[0].axes[axis] !== fact.axes[axis])));
    // 6. 원소 치우침. 생시를 모르면 빠진 무게(상승, 자리를 옮기는 별)가 어디에 붙어도 결과가 같을 때만 쓴다.
    const element = sure('Sun') && elementOf(ctx, sure, hourKnown && !!pos.ASC);
    if (element) out.push(fromCell(`element:${element.cell}`, '원소', 65, 'usual', element.evidence, ELEMENT_CELLS[element.cell]));
    // 7. 금성·화성·수성
    const body = (name, cells, layer, weight, place, topics) => { if (sure(name)) out.push(fromCell(`${name.toLowerCase()}:${at(name)}`, layer, weight, place, `${KO[name]} ${at(name)}`, signCell(cells[pos[name].signIdx], topics))); };
    body('Venus', VENUS_CELLS, '금성', 57, 'love', 'love');
    body('Mars', MARS_CELLS, '화성', 56, 'duty', 'work');
    body('Mercury', MERCURY_CELLS, '수성', 55, 'talk', 'decision people');
    const moving = PERSONAL.filter((name) => pos[name] && !sure(name));
    return assembleTraitProfile({ system: 'western', kbVersion: WESTERN_TRAIT_KB_V2, candidates: out, timeUnknown: !hourKnown,
      dataQuality: { hourKnown, ascendant: !!pos.ASC, ...(moving.length ? { moving } : {}), ...(hourKnown ? {} : { dropped: '상승·하우스·주인 별·달의 각' }) } });
  } catch {
    return null;
  }
}

function elementOf({ pos, balance }, sure, complete) {
  const share = (key) => balance.elements.find((row) => row.key === key).share;
  if (complete) {
    if (balance.dominant) return { cell: `${balance.dominant}-high`, evidence: `${EL_KO[balance.dominant]} 원소가 별 무게의 ${share(balance.dominant)}%` };
    return balance.empty[0] ? { cell: `${balance.empty[0]}-none`, evidence: `태양부터 화성까지 ${EL_KO[balance.empty[0]]} 원소가 없음` } : null;
  }
  const weight = Object.fromEntries(ELEMENTS.map((key) => [key, 0]));
  let open = pos.ASC ? 0 : WEIGHT.ASC, total = open;
  for (const [name, value] of Object.entries(WEIGHT)) {
    if (name === 'ASC' || !pos[name]) continue;
    total += value;
    if (PERSONAL.includes(name) && !sure(name)) open += value;
    else weight[ELEMENTS[pos[name].signIdx % 4]] += value;
  }
  const [top, next] = Object.entries(weight).sort((a, b) => b[1] - a[1]);
  if (top[1] / total >= 0.4 && top[1] > next[1] + open) return { cell: `${top[0]}-high`, evidence: `${EL_KO[top[0]]} 원소가 시각과 상관없이 별 무게의 ${Math.round(100 * top[1] / total)}% 이상` };
  // 상승이 어디에 있어도 어느 원소가 40%를 넘지 않아야, 생시를 알 때도 같은 말을 한다.
  if (PERSONAL.every(sure) && (top[1] + open) / total < 0.4 && balance.empty[0]) return { cell: `${balance.empty[0]}-none`, evidence: `태양부터 화성까지 ${EL_KO[balance.empty[0]]} 원소가 없음` };
  return null;
}
