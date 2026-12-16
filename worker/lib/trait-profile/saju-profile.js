// 사주 성향 프로필 2판(2026-12-17). 계산은 승인 엔진만 쓰고(강약·격국·종격·조후), 여기서는 원고 칸을 고르는 일만 한다.
// 무게 순서: 일간×태어난 달 → 격국 → 일주 → 두드러진 십성 → 성립한 조합 → 강약의 원인 → 없거나 숨은 십성 → 조후·오행 → 합충.
// 🔴 생시 미상이면 가능한 12시주마다 후보를 만들어 모두에 남는 사실만 쓴다. 격국·강약은 승인 엔진이 보류하므로 뺀다.
// 🔴 오행은 29%/0개 기준, 용신·희신은 성향으로 쓰지 않는다. 건강 이야기로 쓰지 않는다.
import { projectApprovedGyeokguk } from '../../../lib/saju/gyeokguk-authority.mjs';
import { possibleHourPillars } from '../../../lib/saju/natal-core/relations.mjs';
import { surfaceElementCounts } from '../../../lib/saju/natal-core/index.mjs';
import { EL_KO, RELATION_KO, STEM_KO, BRANCH_KO, hiddenLayers, mainHidden, tenGod } from '../../../lib/saju/natal-core/tables.mjs';
import { gradeTenGodPatterns } from '../../../lib/saju/ten-god-patterns.mjs';
import { buildElementProfile } from '../saju-derived-signals.js';
import { assembleTraitProfile, traitFact } from './frame.js';
import { MONTH_CELLS_A } from './kb/saju-month-a.js';
import { MONTH_CELLS_B } from './kb/saju-month-b.js';
import { DAY_PILLAR_CELLS } from './kb/saju-day.js';
import { DAY_STEM_TOPICS } from './kb/saju-topics.js';
import { CLIMATE_CELLS, ELEMENT_CELLS, GYEOKGUK_CELLS, HIDDEN_FAMILY_CELLS, MISSING_FAMILY_CELLS, PATTERN_CELLS, RELATION_CELLS, STRENGTH_CELLS, TEN_GOD_CELLS } from './kb/saju-structure.js';

export const SAJU_TRAIT_KB_V2 = 'saju-trait-kb-20261217-v2';
export const MONTH_CELLS = Object.freeze({ ...MONTH_CELLS_A, ...MONTH_CELLS_B });
export const MONTH_ORDER = Object.freeze([...'寅卯辰巳午未申酉戌亥子丑']);
const POSITIONS = ['year', 'month', 'day', 'hour'];
const SHORT = { year: 'y', month: 'm', day: 'd', hour: 'h' };
const POS_KO = { year: '연주', month: '월주', day: '일주', hour: '시주' };
const FAMILIES = { 비겁: ['비견', '겁재'], 식상: ['식신', '상관'], 재성: ['편재', '정재'], 관성: ['편관', '정관'], 인성: ['편인', '정인'] };
const SELF_PUNISH = new Set([...'辰午酉亥']);
const STEMS = new Set(Object.keys(STEM_KO)), BRANCHES = new Set(Object.keys(BRANCH_KO));
const KO_STEM = Object.fromEntries(Object.entries(STEM_KO).map(([han, ko]) => [ko, han]));
const KO_BRANCH = Object.fromEntries(Object.entries(BRANCH_KO).map(([han, ko]) => [ko, han]));

function pillarOf(source) {
  const raw = source?.ganji || source;
  const stem = typeof raw === 'string' ? raw[0] : raw?.stem || raw?.gan || raw?.g;
  const branch = typeof raw === 'string' ? raw[1] : raw?.branch || raw?.zhi || raw?.ji || raw?.j;
  const row = { stem: KO_STEM[stem] || stem, branch: KO_BRANCH[branch] || branch };
  return STEMS.has(row.stem) && BRANCHES.has(row.branch) ? row : null;
}

// 격국 이름(가종·한자 병기 포함) → 원고 칸.
function gyeokgukCell(name = '') {
  const plain = String(name).replace(/\(.*\)/, '').trim();
  if (GYEOKGUK_CELLS[plain]) return plain;
  if (/^가?종재격$/.test(plain)) return '종재격';
  if (/^가?종살격$/.test(plain)) return '종살격';
  if (/^가?종아격$/.test(plain)) return '종아격';
  if (/^(?:종왕|종강|곡직|염상|가색|종혁|윤하)격$/.test(plain)) return '종왕강격';
  if (/^화[목화토금수]격$/.test(plain)) return '화기격';
  return '';
}

// 시각을 모를 때 시주에만 걸린 사실은 근거 글이 빈다. 어차피 12시주 모두에 남지 못하므로 만들지 않는다.
const fromCell = (key, layer, weight, evidence, cell) => {
  if (!evidence) return null;
  const [label, place, family, axes, topics, scene, misread, need, strength, weakness, help] = cell;
  return traitFact({ key, layer, weight, evidence, label, place, family, axes, topics, scene, misread, need, strength, weakness, help });
};

function spotsOf(pillars) {
  const day = pillars.day.stem, out = [];
  for (const pillar of POSITIONS) {
    const row = pillars[pillar];
    if (!row) continue;
    if (pillar !== 'day') out.push({ pillar, layer: 'stem', god: tenGod(day, row.stem) });
    const main = mainHidden(row.branch);
    out.push({ pillar, layer: 'main', god: tenGod(day, main) });
    for (const { stem } of hiddenLayers(row.branch)) if (stem !== main) out.push({ pillar, layer: 'hidden', god: tenGod(day, stem) });
  }
  return out;
}
const LAYER_KO = { stem: '천간', main: '지지 본기', hidden: '지장간' };

// 강약의 원인. natal-core eokbuOrder 와 같은 기준(일간 포함·월지 2배 글자 수)이다. 글자 수와 판정이 엇갈리는 명식은 원인을 말하지 않는다.
function strengthCause({ isStrong, byRel }) {
  const own = (byRel.self || 0) - 1 + (byRel.parent || 0);
  if (isStrong) return own < 3 ? '' : (byRel.parent || 0) > (byRel.self || 0) - 1 ? 'strong-support' : 'strong-self';
  if (own >= 4) return '';
  const heaviest = ['officer', 'output', 'wealth'].sort((a, b) => (byRel[b] || 0) - (byRel[a] || 0))[0];
  return `weak-${heaviest}`;
}

function candidatesFor(pillars, { hourGuess = false, judgement = null } = {}) {
  const { core, gyeokgukAnalysis } = projectApprovedGyeokguk(pillars);
  const { stem, branch } = pillars.day, month = pillars.month.branch;
  const stored = judgement || {};
  const out = [];
  // 1. 일간 × 태어난 달
  const [label, axes, scene, misread, need, root, strength, weakness, help] = MONTH_CELLS[stem][MONTH_ORDER.indexOf(month)];
  out.push(traitFact({ key: `month:${stem}${month}`, layer: '일간×월지', label, evidence: `${stem} 일간이 ${month}월에 태어남`, weight: 100, axes, place: 'usual',
    scene, misread, need, root, strength, weakness, help, topics: Object.fromEntries(Object.entries(DAY_STEM_TOPICS[stem]).map(([topic, [line, tip]]) => [topic, { line, help: tip }])) }));
  // 2. 격국(승인 판정이 확정일 때만)
  const status = stored.gyeokgukStatus || gyeokgukAnalysis.status;
  const name = stored.gyeokguk || gyeokgukAnalysis.finalGyeokguk;
  const special = core.special.decision === 'special';
  const cell = !hourGuess && status === 'evaluated' ? gyeokgukCell(name) : '';
  if (cell) out.push(fromCell(`gyeok:${cell}`, '격국', 90, `승인 판정 ${name}`, GYEOKGUK_CELLS[cell]));
  // 3. 일주(배우자 자리이자 속마음 자리)
  const [dayLabel, dayAxes, dayScene, dayNeed, dayStrength, dayWeakness, dayHelp] = DAY_PILLAR_CELLS[stem + branch];
  out.push(traitFact({ key: `day:${stem}${branch}`, layer: '일주', label: dayLabel, evidence: `일주 ${stem}${branch}, 일지 본기 ${tenGod(stem, mainHidden(branch))}`, weight: 80, axes: dayAxes, place: 'close',
    scene: dayScene, need: dayNeed, strength: dayStrength, weakness: dayWeakness, help: dayHelp, topics: 'love people' }));
  // 4. 두드러진 십성(겉에 둘 이상)과 없거나 숨은 무리
  const spots = spotsOf(pillars), shown = spots.filter((spot) => spot.layer !== 'hidden');
  const known = (spot) => !hourGuess || spot.pillar !== 'hour';
  const spotText = (list) => list.filter(known).map((spot) => `${POS_KO[spot.pillar]} ${LAYER_KO[spot.layer]} ${spot.god}`).join(', ');
  const gods = Object.keys(TEN_GOD_CELLS).map((god) => ({ god, list: shown.filter((spot) => spot.god === god) })).filter(({ list }) => list.length >= 2).sort((a, b) => b.list.length - a.list.length);
  gods.forEach(({ god, list }, index) => out.push(fromCell(`god:${god}`, '십성', 70 + Math.min(list.length, 5) - index * 0.1, spotText(list), TEN_GOD_CELLS[god])));
  for (const [family, members] of Object.entries(FAMILIES)) {
    const all = spots.filter((spot) => members.includes(spot.god));
    if (!all.length) out.push(fromCell(`none:${family}`, '십성 없음', 58, `천간·지지·지장간에 ${family} 없음`, MISSING_FAMILY_CELLS[family]));
    else if (all.every((spot) => spot.layer === 'hidden')) out.push(fromCell(`inner:${family}`, '숨은 십성', 46, spotText(all) && `겉에 없고 ${spotText(all)}`, HIDDEN_FAMILY_CELLS[family]));
  }
  // 5. 성립한 조합, 6. 강약의 원인. 종격이면 일반 억부 이야기를 하지 않는다.
  if (!special) {
    const isStrong = typeof stored.isStrong === 'boolean' ? stored.isStrong : core.strength.isStrong;
    for (const row of gradeTenGodPatterns(spots, isStrong, false)) {
      if (row.grade === '성립' && PATTERN_CELLS[row.name]) out.push(fromCell(`pattern:${row.name}`, '십성 조합', 66, `${row.name} 성립`, PATTERN_CELLS[row.name]));
    }
    const cause = !hourGuess && core.strength.complete ? strengthCause({ isStrong, byRel: core.counts.byRel }) : '';
    if (cause) {
      const by = cause === 'strong-self' ? 'self' : cause === 'strong-support' ? 'parent' : cause.slice(5);
      out.push(fromCell(`power:${cause}`, '강약의 원인', 60, `승인 판정 ${isStrong ? '신강' : '신약'}, 가장 크게 작용한 무리 ${RELATION_KO[by]}`, STRENGTH_CELLS[cause]));
    }
  }
  // 7. 조후가 계절과 엇갈릴 때, 오행의 치우침
  const { season, hanNan } = core.climate;
  if (season === '여름' && ['neutral', 'cool', 'cold'].includes(hanNan.type)) out.push(fromCell('climate:summer-cool', '조후', 50, '여름 월령이지만 한난 판정이 뜨겁지 않음', CLIMATE_CELLS['summer-cool']));
  if (season === '겨울' && ['neutral', 'warm', 'hot'].includes(hanNan.type)) out.push(fromCell('climate:winter-warm', '조후', 50, '겨울 월령이지만 한난 판정이 차갑지 않음', CLIMATE_CELLS['winter-warm']));
  const chart = Object.fromEntries(POSITIONS.map((pos) => [SHORT[pos], pillars[pos] ? { g: pillars[pos].stem, j: pillars[pos].branch } : {}]));
  const { balance } = buildElementProfile(surfaceElementCounts(chart));
  for (const el of balance.excess) out.push(fromCell(`element:${el}-high`, '오행', 42, `겉 글자에서 ${EL_KO[el]} 기운이 29% 이상`, ELEMENT_CELLS[`${el}-high`]));
  for (const el of balance.missing) out.push(fromCell(`element:${el}-none`, '오행', 44, `겉 글자에 ${EL_KO[el]} 기운 없음`, ELEMENT_CELLS[`${el}-none`]));
  // 8. 일주와 이웃 기둥의 합충
  const relation = (key, weight, evidence) => out.push(fromCell(`relation:${key}`, '합충', weight, evidence, RELATION_CELLS[key]));
  const touchesDay = (row) => row.adjacent && [row.a, row.b, ...(row.positions || [])].includes('d');
  const { stems, branches } = core.relations;
  const chung = branches.chung.find(touchesDay), liuhe = branches.liuhe.find(touchesDay), hap = stems.find((row) => row.involvesDay && row.adjacent);
  if (chung) relation('day-branch-clash', 48, `일지 충(${chung.chars})`);
  if (liuhe) relation('day-branch-union', 38, `일지 육합(${liuhe.pair})`);
  if (hap) relation('day-stem-union', 40, `일간 합(${hap.pair})`);
  if (SELF_PUNISH.has(branch) && [pillars.month, pillars.hour].some((row) => row?.branch === branch)) relation('day-branch-punish', 39, `일지 자형(${branch}${branch})`);
  return { out: out.filter(Boolean), core, status };
}

/** 저장된 승인 판정(sajuAuthority) → 이 파일이 쓰는 값. 없으면 null(그때는 같은 승인 엔진으로 계산한다). */
function storedJudgement(authority) {
  const analysis = authority?.analysis;
  if (!analysis?.gyeokgukAnalysis) return null;
  const strength = analysis.dayMaster?.strengthEvidence;
  return { gyeokguk: analysis.gyeokgukAnalysis.finalGyeokguk, gyeokgukStatus: analysis.gyeokgukAnalysis.status, ...(strength?.complete ? { isStrong: strength.isStrong } : {}) };
}

/**
 * 사주 성향 프로필. 계산할 수 없으면 null(던지지 않는다. 성향이 빠져도 상담은 나가야 한다).
 * @param {{pillars?:object, authority?:object|null, timeUnknown?:boolean}} input pillars 는 '庚午' 문자열, {stem,branch}, {g,j}, 한글 표기를 모두 받는다.
 *   authority 는 저장된 승인 판정(selectSajuAuthority 결과)이며 있으면 그 판정을 따른다. 생시 미상이면 hour 를 비우거나 timeUnknown 을 준다.
 */
export function buildSajuTraitProfileV2({ pillars, authority = null, timeUnknown = false } = {}) {
  try {
    const source = pillars || authority?.pillars || {};
    const rows = Object.fromEntries(POSITIONS.map((pos) => [pos, pillarOf(source[pos] ?? source[SHORT[pos]])]));
    if (!rows.year || !rows.month || !rows.day) return null;
    const unknown = timeUnknown === true || !rows.hour;
    if (!unknown) {
      const { out, core, status } = candidatesFor(rows, { judgement: storedJudgement(authority) });
      return assembleTraitProfile({ system: 'saju', kbVersion: SAJU_TRAIT_KB_V2, candidates: out, timeUnknown: false,
        dataQuality: { hourKnown: true, gyeokguk: status, strength: core.strength.complete ? 'evaluated' : 'pending', analysisId: core.analysisId } });
    }
    const variants = possibleHourPillars(rows.day.stem).map((hour) => candidatesFor({ ...rows, hour: { stem: hour.g, branch: hour.j } }, { hourGuess: true }).out);
    const always = variants[0].filter((fact) => variants.every((list) => list.some((other) => other.key === fact.key)));
    // 시각에 따라 무게가 달라지지 않게, 시각을 모를 때의 무게는 12가지 가운데 가장 낮은 값으로 둔다.
    const candidates = always.map((fact) => ({ ...fact, weight: Math.min(...variants.map((list) => list.find((other) => other.key === fact.key).weight)) }));
    return assembleTraitProfile({ system: 'saju', kbVersion: SAJU_TRAIT_KB_V2, candidates, timeUnknown: true,
      dataQuality: { hourKnown: false, gyeokguk: 'pending', strength: 'pending', dropped: '시각에 따라 달라지는 격국·강약·십성·합충' } });
  } catch {
    return null;
  }
}
