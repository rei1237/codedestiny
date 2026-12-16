const SIGN_NAMES = ["양자리", "황소자리", "쌍둥이자리", "게자리", "사자자리", "처녀자리", "천칭자리", "전갈자리", "사수자리", "염소자리", "물병자리", "물고기자리"];
const ELEMENTS = ["fire", "earth", "air", "water"];
const MODALITIES = ["cardinal", "fixed", "mutable"];
const BALANCE_PLANETS = ["태양", "달", "수성", "금성", "화성", "목성", "토성"];

/**
 * 태어난 시각을 모르는 차트에서 시각이 있어야 정해지는 값(상승·MC·하우스·타임로드·달이 낀 각)을 뺀다.
 * @param {object} astrologyResult 브라우저가 보낸 정오 기준 결과
 * @param {{ placements: object[], majorAspects: object[], signs: Record<string, [number, number]> } | null} day
 *   그날을 다시 계산한 값. signs 는 행성(한국어 이름)마다 0시와 23시 59분의 별자리 번호다. 계산하지 못했으면 null.
 */
export function withoutBirthTime(astrologyResult, day = null) {
  const { focus: _focus, timelord: _timelord, elements: _elements, modalities, ascSign: _asc, mcSign: _mc, descSign: _desc, moonSign: _moon, ...rest } = astrologyResult;
  const { hour: _hour, minute: _minute, ...birth } = astrologyResult.birth || {};
  const settled = (planet) => {
    const [first, last] = day?.signs?.[planet] || [];
    if (!SIGN_NAMES[first] || !SIGN_NAMES[last]) return null;
    return first === last ? { idx: first, text: SIGN_NAMES[first] } : { idx: null, text: `${SIGN_NAMES[first]}에서 ${SIGN_NAMES[last]}로 건너가는 날` };
  };
  const rows = day?.placements?.length ? day.placements : (Array.isArray(astrologyResult.placements) ? astrologyResult.placements : []);
  const placements = rows.filter((row) => day || !/달|moon/i.test(String(row?.planet || ""))).map((row) => {
    const sign = settled(row.planet);
    const exact = row.planet !== "달" && (!sign || sign.idx !== null);
    return { planet: row.planet, sign: exact ? row.sign : sign?.text || "", degree: exact ? row.degree : "-" };
  }).filter((row) => row.sign);
  const aspects = day ? day.majorAspects : (Array.isArray(astrologyResult.majorAspects) ? astrologyResult.majorAspects : []).filter((row) => !/달|moon/i.test(String(row?.pair || "")));
  const counted = BALANCE_PLANETS.map((planet) => settled(planet)?.idx).filter((idx) => Number.isInteger(idx));
  const tally = (names) => Object.fromEntries(names.map((name, at) => [name, counted.filter((idx) => idx % names.length === at).length]));
  const top = (counts) => Object.keys(counts).reduce((a, b) => (counts[a] >= counts[b] ? a : b));
  const low = (counts) => Object.keys(counts).reduce((a, b) => (counts[a] <= counts[b] ? a : b));
  const elements = tally(ELEMENTS), qualities = tally(MODALITIES);
  const sun = settled("태양");
  return {
    ...rest,
    birth: { ...birth, timeKnown: false },
    coreSigns: { sun: sun?.idx === null ? sun.text : astrologyResult.coreSigns?.sun || sun?.text || "", moon: settled("달")?.text || "" },
    ...(counted.length ? {
      elements: { dominant: top(elements), weakest: low(elements), counts: elements, percentages: Object.fromEntries(Object.entries(elements).map(([name, count]) => [name, Math.round(count / counted.length * 100)])) },
      modalities: { dominant: top(qualities), counts: qualities, advice: modalities?.dominant === top(qualities) ? modalities.advice || "" : "" },
    } : {}),
    placements,
    majorAspects: aspects,
  };
}
