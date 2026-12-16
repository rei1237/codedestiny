// 베다 성향 프로필 2판(2026-12-17). 입력은 calculateVedicAiChart 결과(항성 황도, 라히리, 온별자리 하우스) 그대로이고 별을 다시 계산하지 않는다.
// 무게 순서: 달이 머문 낙샤트라·파다 → 라그나와 주인 별 → 달 라시 → 아트마카라카 → 요가 → 태양 라시.
// 🔴 생시를 모르면 라그나·하우스·파다를 쓰지 않는다. 달이 그날 낙샤트라나 라시를 넘으면 그 사실도 쓰지 않는다.
//    달은 하루에 낙샤트라 하나만큼 움직여서, 생시 미상이면 낙샤트라가 정해지는 날이 드물다. 그때는 달 라시나 태양 라시가 앞에 선다.
// 🔴 생시를 모르는 차트는 정오로 계산된 것이어야 한다(calculateVedicAiChart 가 그렇게 한다).
import { SIGNS_KO, nakshatraInfo } from '../vedic-derived-calculations.js';
import { buildVedicYogas } from '../vedic-yogas.js';
import { assembleTraitProfile, fromPlaceCell, traitFact } from './frame.js';
import { NAKSHATRA_CELLS, NAKSHATRA_KO, NAKSHATRA_TOPICS, PADA_LINES } from './kb/vedic-stars.js';
import { ATMAKARAKA_CELLS, LAGNA_CELLS, LAGNA_LORD_CELLS, MOON_SIGN_CELLS, SUN_SIGN_CELLS, YOGA_CELLS } from './kb/vedic-structure.js';

export const VEDIC_TRAIT_KB_V2 = 'vedic-trait-kb-20261217-v2';
const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KO = { Sun: '태양', Moon: '달', Mars: '화성', Mercury: '수성', Jupiter: '목성', Venus: '금성', Saturn: '토성' };
// 정오 앞뒤 열두 시간 동안 가장 많이 움직이는 각도.
const HALF_DAY = { Sun: 0.52, Moon: 7.7, Mars: 0.45, Mercury: 1.15, Jupiter: 0.13, Venus: 0.65, Saturn: 0.08 };
const span = (value, size) => Math.floor((((value % 360) + 360) % 360 + 1e-9) / size);
// 온전히 성립한 요가만, 앞 순서부터 둘까지. [요가 이름, 원고 칸]
const YOGAS = [['Kemadruma Yoga', 'kemadruma'], ['Gaja Kesari Yoga', 'gajakesari'], ['Ruchaka Yoga', 'ruchaka'], ['Bhadra Yoga', 'bhadra'], ['Hamsa Yoga', 'hamsa'], ['Malavya Yoga', 'malavya'], ['Sasa Yoga', 'sasa'],
  ['Neecha Bhanga Raja Yoga', 'neechaBhanga'], ['Harsha Yoga', 'viparita'], ['Sarala Yoga', 'viparita'], ['Vimala Yoga', 'viparita'], ['Raja Yoga', 'raja'], ['Budhaditya Yoga', 'budhaditya']];

/**
 * 베다 성향 프로필. 계산할 수 없으면 null.
 * @param {object} chart calculateVedicAiChart 결과(저장본도 된다)
 * @param {{timeUnknown?:boolean, moonRange?:[number,number]}} [options]
 *   moonRange 는 생시 미상일 때 그날 0시와 23시 59분의 달 항성 황경. 안 주면 정오 자리에서 열두 시간의 최대 움직임으로 판정한다.
 */
export function buildVedicTraitProfileV2(chart, { timeUnknown = false, moonRange = null } = {}) {
  try {
    const planets = Array.isArray(chart?.planets) ? chart.planets : [];
    const at = Object.fromEntries(SEVEN.map((name) => [name, planets.find((row) => row?.name === name)]));
    if (!SEVEN.every((name) => Number.isFinite(at[name]?.longitude))) return null;
    const hourKnown = timeUnknown !== true && chart.calculationMeta?.unavailableReason !== 'birth-time-missing';
    const lon = (name) => at[name].longitude;
    // 하루 동안 지나는 구간의 처음과 끝이 같은 칸이면 시각과 상관없이 정해진 사실이다.
    const stays = (name, size) => {
      if (hourKnown) return true;
      const [from, to] = name === 'Moon' && moonRange?.every(Number.isFinite) ? moonRange : [lon(name) - HALF_DAY[name], lon(name) + HALF_DAY[name]];
      return span(from, size) === span(to, size);
    };
    const sign = (name) => span(lon(name), 30);
    const ko = (name) => SIGNS_KO[sign(name)];
    const out = [];
    // 1. 달이 머문 낙샤트라. 파다는 생시를 알 때만 바탕 문장을 한 줄 더한다.
    if (stays('Moon', 360 / 27)) {
      const { index, pada } = nakshatraInfo(lon('Moon'));
      const [label, axes, scene, misread, need, root, strength, weakness, help] = NAKSHATRA_CELLS[index];
      const name = NAKSHATRA_KO[index];
      out.push(traitFact({ key: hourKnown ? `nakshatra:${index}/${pada}` : `nakshatra:${index}`, layer: '달 낙샤트라', label, weight: 100, axes, place: 'usual', scene, misread, need,
        root: hourKnown ? [root, PADA_LINES[(index * 4 + pada - 1) % 12]] : root, strength, weakness, help,
        evidence: `달 ${name} 낙샤트라${hourKnown ? ` ${pada}파다(나밤샤 ${SIGNS_KO[(index * 4 + pada - 1) % 12]})` : ''}`,
        topics: Object.fromEntries(Object.entries(NAKSHATRA_TOPICS).map(([topic, rows]) => [topic, { line: rows[index][0], help: rows[index][1] }])) }));
    }
    // 2. 라그나와 주인 별
    const lagna = hourKnown && Number.isFinite(chart.lagna?.longitude) ? span(chart.lagna.longitude, 30) : null;
    if (lagna !== null) {
      out.push(fromPlaceCell(`lagna:${lagna}`, '라그나', 90, `라그나 ${SIGNS_KO[lagna]}`, LAGNA_CELLS[lagna]));
      const lord = chart.houses?.find((row) => row.house === 1)?.lord, house = lord ? ((sign(lord) - lagna + 12) % 12) + 1 : 0;
      if (house) out.push(fromPlaceCell(`lagna-lord:${house}`, '라그나 주인 별', 85, `라그나 ${SIGNS_KO[lagna]}의 주인 별 ${KO[lord]}: ${house}하우스 ${ko(lord)}`, LAGNA_LORD_CELLS[house - 1]));
    }
    // 3. 달 라시
    if (stays('Moon', 30)) out.push(fromPlaceCell(`moon-sign:${sign('Moon')}`, '달 라시', 80, `달 ${ko('Moon')}(항성 기준)`, MOON_SIGN_CELLS[sign('Moon')]));
    // 4. 아트마카라카: 일곱 별 가운데 라시 안의 도수가 가장 큰 별. 생시를 모르면 하루 안에 순서가 바뀌지 않을 때만.
    const reach = SEVEN.map((name) => {
      const half = hourKnown ? 0 : HALF_DAY[name], crosses = !stays(name, 30), degree = ((lon(name) % 30) + 30) % 30;
      return { name, low: crosses ? 0 : degree - half, high: crosses ? 30 : degree + half, degree };
    }).sort((a, b) => b.degree - a.degree);
    if (reach.slice(1).every((row) => row.high < reach[0].low) || (hourKnown && reach[0].degree > reach[1].degree)) {
      out.push(fromPlaceCell(`atmakaraka:${reach[0].name}`, '아트마카라카', 70, `아트마카라카 ${KO[reach[0].name]}(${ko(reach[0].name)} ${reach[0].degree.toFixed(1)}도, 일곱 카라카 방식)`, ATMAKARAKA_CELLS[reach[0].name]));
    }
    // 5. 요가. 생시를 모르면 별자리만으로 정해지고 달이 그날 라시를 옮기지 않을 때만 본다.
    const settled = (names) => names.every((name) => stays(name, 30));
    const found = [
      ...buildVedicYogas(planets, hourKnown ? chart.houses : []).filter((row) => row.status === 'full'),
      ...(Array.isArray(chart.yogas) ? chart.yogas : []).filter((row) => row.name === 'Gaja Kesari Yoga' && row.strength === 'notable' && !at.Jupiter.combust),
    ].filter((row) => hourKnown || (row.name === 'Budhaditya Yoga' ? settled(['Sun', 'Mercury']) : settled(SEVEN)));
    YOGAS.map(([name, cell]) => [found.find((row) => row.name === name), cell]).filter(([row]) => row).filter(([, cell], i, all) => all.findIndex((row) => row[1] === cell) === i).slice(0, 2)
      .forEach(([row, cell], i) => out.push(fromPlaceCell(`yoga:${cell}`, '요가', 62 - i * 4, `${row.nameKo || '가자 케사리 요가'} 성립(${row.conditions?.join(', ') || '목성이 달의 켄드라에 있음'})`, YOGA_CELLS[cell])));
    // 6. 태양 라시
    if (stays('Sun', 30)) out.push(fromPlaceCell(`sun-sign:${sign('Sun')}`, '태양 라시', 50, `태양 ${ko('Sun')}(항성 기준)`, SUN_SIGN_CELLS[sign('Sun')]));
    return assembleTraitProfile({ system: 'vedic', kbVersion: VEDIC_TRAIT_KB_V2, candidates: out, timeUnknown: !hourKnown,
      dataQuality: { hourKnown, lagna: lagna !== null, ...(hourKnown ? {} : { dropped: '라그나·하우스·파다', nakshatraSettled: stays('Moon', 360 / 27), moonSignSettled: stays('Moon', 30) }) } });
  } catch {
    return null;
  }
}
