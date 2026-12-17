// 자미두수 상담의 시기 근거 줄(2026-12-17 2-4b). 새 판(성향 묶음이 있는 상담)의 지시문에만 쓴다.
// 🔴 새로 계산하지 않는다. 대한·소한·오행국은 명반에 있는 값을, 유년사화의 자리는 검증된 lib/ziwei-derived-facts.js 를 읽는다.
// 🔴 명반 객체에 되넣지 않는다(verify:ziwei-worker-chart-facts 길이 상한). 생시를 모르면 대한·유년궁·소한궁은 정할 수 없어 별 이름만 준다.
import { sihuaLandings, sihuaOverlaps, yearBranchIndex, yearStemIndex } from '../../lib/ziwei-derived-facts.js';

const STEMS = '갑을병정무기경신임계', BRANCHES = '자축인묘진사오미신유술해';
const ganji = (year) => `${STEMS[yearStemIndex(year)]}${BRANCHES[yearBranchIndex(year)]}`;
const starRows = (palaces) => palaces.map((palace) => ({ name: palace.name, stars: [...(palace.mainStars || []), ...(palace.assistantStars || []), ...(palace.maleficStars || [])] }));
const stars = (palace) => (palace?.mainStars?.length ? palace.mainStars.join('·') : '주성 없음');
const luckLine = (label, row, palaces) => `${label}: 세는나이 ${row.range}세 · ${row.palaceName}(${row.earthlyBranch}) · 주성 ${stars(palaces.find((palace) => palace.name === row.palaceName))}${row.transformations?.length ? ` · 대한사화 ${row.transformations.join(', ')}` : ''}`;

/**
 * @param {any} chart calculateZiweiAiChart 결과(저장본) @returns {{year:number, bureau:string, decade:string[], year12:string[], sihua:string[], minor:string}|null} 기준 연도가 없으면 null
 */
export function ziweiTimeFacts(chart) {
  const year = Number(chart?.yearlyLuck?.year), palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  if (!Number.isInteger(year) || palaces.length !== 12) return null;
  const known = chart?.uncertainty?.birthTimeUnknown !== true, rows = starRows(palaces);
  const age = year - Number(chart?.lunar?.year) + 1, luck = Array.isArray(chart?.majorLuck) ? chart.majorLuck : [];
  const at = luck.findIndex((row) => Number(row?.startAge) <= age && age <= Number(row?.endAge));
  const natal = sihuaLandings(yearStemIndex(Number(chart?.lunar?.year)), rows);
  const yearly = [['올해', year], ['내년', year + 1]].map(([label, y]) => ({ label, y, landings: sihuaLandings(yearStemIndex(y), rows), palace: palaces.find((item) => item.earthlyBranch === BRANCHES[yearBranchIndex(y)]) }));
  const overlaps = known && Number.isFinite(age) ? sihuaOverlaps(natal, yearly[0].landings).map((row) => `${row.palaceName}(생년 ${row.natalSlot}·유년 ${row.decadeSlot})`) : [];
  return {
    year,
    bureau: known && chart?.bureau?.name ? `오행국: ${chart.bureau.name}(첫 대한은 세는나이 ${chart.bureau.number}세에 시작)` : '',
    decade: known && at >= 0 ? [luckLine(`현재 대한(올해 세는나이 ${age}세)`, luck[at], palaces), ...(luck[at + 1] ? [luckLine('다음 대한', luck[at + 1], palaces)] : [])] : [],
    year12: known ? yearly.filter((row) => row.palace).map((row) => `${row.label} ${row.y}년(${ganji(row.y)}년) 유년궁: ${row.palace.name} · 주성 ${stars(row.palace)}`) : [],
    sihua: [...yearly.filter((row) => row.landings.length).map((row) => `${row.label} ${row.y}년 유년사화: ${row.landings.map((hit) => `${hit.slot} ${hit.star}${known ? `(${hit.palaceName})` : ''}`).join(', ')}`),
      ...(overlaps.length ? [`올해 유년사화가 생년사화와 만나는 궁: ${overlaps.join(', ')}`] : [])],
    minor: known && chart?.minorLuck?.current?.year === year ? `올해 소한: ${chart.minorLuck.current.palaceName}` : '',
  };
}

const HEAD = '[시기 근거 — 서버 계산값]';
const FLOW =   '- 시기는 위 연도와 나이 구간만 쓴다. 10년의 결(대한) 안에서 올해의 결(유년)이 어떻게 움직이는지 한 흐름으로 잇고, 손님의 타고난 성향이 그 시기에 어떤 힘이 되고 어디서 걸리는지로 말한다.';
const SOFT = '- 화기가 앉은 자리는 겁주는 말 대신 조심할 장면과 그때 할 행동으로 말한다. 여기 없는 연도·나이·사건은 만들지 않는다.';
const UNKNOWN = '- 시기는 위 연도만 쓴다. 태어난 시각을 모르므로 유년사화의 별을 시기 판단의 중심에 두고, 대한의 나이 구간이나 유년이 드는 궁은 못박지 않는다.';

/** 시기를 다루는 장에 싣는 줄. @param {any} chart @param {{skipKnown?:boolean}} [options] skipKnown 은 대한·유년궁·소한이 이미 확정값 줄에 있는 자미 상담용. */
export function ziweiTimeLines(chart, { skipKnown = false } = {}) {
  const facts = ziweiTimeFacts(chart);
  if (!facts) return [];
  const decade = skipKnown ? facts.decade.slice(1) : facts.decade;
  const body = [...(skipKnown ? [] : [facts.bureau]), ...decade, ...(skipKnown ? [] : facts.year12), ...facts.sihua, ...(skipKnown ? [] : [facts.minor])].filter(Boolean);
  return body.length ? [HEAD, ...body.map((line) => `- ${line}`), chart?.uncertainty?.birthTimeUnknown === true ? UNKNOWN : FLOW, SOFT] : [];
}
