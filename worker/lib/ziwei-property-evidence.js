import { sihuaLandings, yearStemIndex } from '../../lib/ziwei-derived-facts.js';

// 접수 주제와 계약 단계는 별개다. '매도'만으로 주식 질문을 부동산에 보내지 않는다.
const PROPERTY = /전택궁|부동산|문서운|등기|상가(?:가|를|는|의|건물|매|임|분|\s|$)|건물|아파트|오피스텔|주택|토지|전세|월세|임대차|임대인|세입자|분양|집(?:값|을?\s*(?:팔|사고|사려|매매|계약|매도|매수))|매매계약/u;
export function isZiweiPropertyQuestion(question) {
  return typeof question === 'string' && PROPERTY.test(question);
}

/** @type {[RegExp,string][]} */
const STAGES = [
  [/매수|매입|분양|청약|사려|사고\s*싶/u,'매수는 취득 여력'],
  [/매도|매각|팔리|팔려|팔아|팔고|팔까|팔\s*수|처분/u,'매도는 매수자와 조건 접점'],
  [/계약|문서|서명|특약|날인/u,'계약은 문구 합의'],
  [/이전|잔금|등기|이사|입주|인도/u,'이전은 잔금·등기·인도'],
];

export function ziweiPropertyGuide(question = '') {
  const stages = STAGES.filter(([pattern]) => pattern.test(question)).map(([, label]) => label);
  return [
    '전택궁 본궁 강약→대궁 자녀궁→삼합 형제궁·질액궁 순으로 실제 별만 대조. 재백궁은 대금, 부모궁은 문서, 천이궁은 외부 접점이다. 문창·문곡의 소재 궁과 사화를 대조하되 문서만으로 성사 판단 금지.',
    '생년(바탕)·대한(기간)·유년(해) 사화와 궁간 자화(같은 궁 안의 반응)를 분리. 같은 별에 겹친 긴장과 완화 근거를 각각 풀고 상쇄하지 않는다. 없는 근거·시기는 보류.',
    (stages.length ? stages : STAGES.map(s=>s[1])).join(', ') + '. 매수·매도·계약·이전 시점은 별개다. 기간 근거보다 좁은 날짜·가격·성사를 예언하지 않는다.',
  ].join(' ');
}

const list = value => Array.isArray(value) ? value : [];
const STAR = /^[가-힣]{2,3}$/u;
const HUA = /^화[록권과기]:[가-힣]{2,3}$/u;
const PALACES = ['전택궁','자녀궁','형제궁','질액궁','재백궁','부모궁','천이궁','복덕궁','명궁','부부궁','노복궁','교우궁','관록궁'];
function stars(p) {
  return [...list(p.mainStars), ...list(p.assistantStars), ...list(p.auxiliaryStars), ...list(p.maleficStars)]
    .map(star => typeof star === 'string' ? star : star?.name).filter(star => typeof star === 'string' && STAR.test(star));
}

// 명반·저장 스냅샷은 바꾸지 않는다. 실제 배치가 확인되는 사화만 좁혀 쓴다.
// yearlyLuck.transformations는 그 궁의 생년사화다. 유년은 지정된 해와 명반의 별로 기존 사화표에서 대조한다.
export function ziweiPropertyLines(chart, { question = '', focus = '', gender = '', knownTime = true, allowAnnual = false } = {}) {
  if (focus !== 'property' && !isZiweiPropertyQuestion(question)) return [];
  if (!knownTime || chart?.uncertainty?.birthTimeUnknown || chart?.user?.birthTimeUnknown) {
    return ['생시 미상. 전택궁·문서성의 배치와 매수·매도·계약·이전 시기를 특정하지 않는다.'];
  }
  const palaces = list(chart?.palaces).filter(p => PALACES.includes(p?.name));
  if (!palaces.some(p => p.name === '전택궁')) return ['전택궁 자료가 없어 부동산·문서운 판정은 보류한다.'];
  const rows = palaces.map(p => ({ name:p.name, stars:stars(p) }));
  const lines = [ziweiPropertyGuide(question)];
  const hits = [];
  for (const p of palaces) {
    const own = stars(p), docs = own.filter(star => star === '문창' || star === '문곡');
    const marks = key => [...new Set(list(p[key]).filter(x => typeof x === 'string' && HUA.test(x) && own.includes(x.split(':')[1])))].slice(0,4);
    if (!docs.length && !PALACES.slice(0,7).includes(p.name)) continue;
    const signs = [...docs, ...marks('transformations').map(x=>'생년 '+x), ...marks('selfTransformations').map(x=>'자'+x)];
    if (signs.length) hits.push(p.name+' '+signs.join('·'));
  }
  const placements = hits.join(' / ');
  if (placements && placements.length <= 300) lines.push(placements);
  const year = chart?.yearlyLuck?.year;
  if (allowAnnual && Number.isInteger(year) && year >= 1900 && year < 2200 && rows.length === 12 && new Set(rows.map(r=>r.name)).size === 12) {
    const age = Number.isInteger(chart.lunar?.year) ? year - chart.lunar.year + 1 : 0;
    const decade = ['male','female'].includes(gender) && age > 0 && list(chart.majorLuck).find(p=>p?.startAge <= age && age <= p.endAge);
    if (decade && PALACES.includes(decade.palaceName)) {
      const marks = list(decade.transformations).filter(x => typeof x === 'string' && /^화[록권과기]:[가-힣]{2,3}\([가-힣]{2,4}궁\)$/u.test(x) &&
        rows.some(r => x.endsWith('('+r.name+')') && r.stars.includes(x.split(':')[1].split('(')[0])));
      if (marks.length && marks.length <= 4) lines.push('현재 대한 '+decade.palaceName+' '+marks.join('·'));
    }
    const annual = sihuaLandings(yearStemIndex(year),rows).map(h=>h.slot+':'+h.star+'('+h.palaceName+')');
    if (annual.length) lines.push(year+'년 유년 '+annual.join('·'));
  }
  return lines;
}
