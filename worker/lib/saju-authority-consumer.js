import { sha256Text } from '../../lib/sha256-text.mjs';
import { buildApprovedNatalAnalysis, projectApprovedGyeokguk, GYEOKGUK_AUTHORITY_VERSION } from '../../lib/saju/gyeokguk-authority.mjs';
import { legacyJongShape } from '../../lib/saju/natal-core/index.mjs';
import { authorityText } from '../../lib/saju/gyeokguk-authority-copy.mjs';

const positions = ['year', 'month', 'day', 'hour'];
const schema = 'saju-consumer-authority-v1';
const copy = value => JSON.parse(JSON.stringify(value));
// 🔴 Mongoose minimize(기본값)는 저장할 때 일반 객체 안의 undefined·빈 객체를 (위로 번지며) 지운다. 배열 안은 건드리지 않는다.
//    다이제스트를 그 모양으로 계산해야 저장했다 읽은 고정값이 검증을 통과한다(2026-11-22 인생의 책 LLM 0회 정체 환불 원인).
//    빈 객체가 없던 고정값은 다이제스트가 그대로라 기존 저장본과 호환된다.
const isPlain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
function minimized(value) {
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    const next = isPlain(item) ? minimized(item) : item;
    if (next !== undefined) out[key] = next;
  }
  return Object.keys(out).length ? out : undefined;
}
const canonical = value => minimized(copy(value)) ?? {};
const hash = value => sha256Text(JSON.stringify(canonical(value)));
function freeze(value) {
  if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(freeze); }
  return value;
}

export const SAJU_AUTHORITY_PROMPT_RULES = Object.freeze([
  '고정된 명반과 판정 버전만 사용합니다. 격국·외격·용신을 다시 계산하지 않습니다.',
  '용신 후보는 확정 용신이 아닙니다. pending과 not-evaluated는 보류·미평가로 유지하고 누락된 시각·점수·시기를 채우지 않습니다.',
  '특수격 후보의 fail/unknown을 성립한 외격으로 설명하지 않습니다. 학파별 관점의 충돌을 임의로 중재하지 않습니다.',
  '질문에 대한 결론과 구체적인 해석·실천 조언을 먼저 제공합니다. 계산 방법 설명으로 상담을 대체하지 않습니다.',
]);

/**
 * 상담 문구 표기(2026-12-16, docs/context/consultation-voice.md "승인 판정 표기"). 계산과 판정은 기본 표기와 같고,
 * 고객과 프롬프트에 닿는 말만 다르다: '후보 목·수' → '목·수', '판정 보류'·'추가 판정이 필요한 항목' → 빈 값(말하지 않는다).
 * 🔴 새 기록에만 쓴다. 저장된 결과를 다시 그리는 곳에서는 부르지 않는다. 기본값(표기 없음)은 글자 하나 바뀌지 않는다.
 */
export const SAJU_COUNSEL_WORDING = 'counsel-v1';
export const SAJU_AUTHORITY_COUNSEL_RULES = Object.freeze([
  '고정된 명식과 근거에 적힌 값만 씁니다. 격국·강약·힘이 되는 기운을 다시 계산하거나 새 이름을 붙이지 않습니다.',
  '힘이 되는 기운은 적힌 이름 그대로 분명하게 말합니다. 적히지 않은 값은 없다고 밝히지 말고 이야기에서 건너뜁니다.',
  '질문에 대한 결론과 구체적인 해석, 해 볼 일을 먼저 말합니다. 계산하는 방법은 설명하지 않습니다.',
]);
export const sajuAuthorityPromptRules = (wording = '') => (wording === SAJU_COUNSEL_WORDING ? SAJU_AUTHORITY_COUNSEL_RULES : SAJU_AUTHORITY_PROMPT_RULES);
/** 기본 라벨을 상담 문구로 옮긴다. 정하지 못한 값은 빈 문자열·null 이라 부르는 쪽이 줄째 뺀다. */
function counselLabels(labels) {
  const names = labels.status === 'pending' ? [] : labels.candidateNames;
  const single = !names.length && labels.status !== 'pending' && labels.yongshinLabel !== authorityText('singleUnresolved') ? labels.yongshinLabel : '';
  const useful = names.length ? names.join('·') : single;
  return { ...labels, wording: SAJU_COUNSEL_WORDING,
    gyeokguk: labels.gyeokgukStatus === 'pending' ? '' : labels.gyeokguk, gyeokgukReason: '',
    strength: labels.isStrong === null ? '' : labels.strength,
    yongshinLabel: useful, yongshinExplanation: useful ? `${useful}의 기운이 들어올 때 힘이 납니다.` : '', gisinLabel: '',
    reading: labels.status === 'pending' ? null : labels.reading, promptRules: [...SAJU_AUTHORITY_COUNSEL_RULES] };
}

export function consumerPillars(rows) {
  const stems = [...'甲乙丙丁戊己庚辛壬癸'], branches = [...'子丑寅卯辰巳午未申酉戌亥'];
  const stemKo = [...'갑을병정무기경신임계'], branchKo = [...'자축인묘진사오미신유술해'];
  return Object.fromEntries(positions.map(position => {
    const row = rows.find(r => r.position === position);
    if (!row) return [position, null];
    const stem = stems.includes(row.stem) ? row.stem : stems[stemKo.indexOf(row.stem)];
    const branch = branches.includes(row.branch) ? row.branch : branches[branchKo.indexOf(row.branch)];
    if (!stem || !branch) throw new Error('INVALID_AUTHORITY_PILLAR');
    return [position, { stem, branch, ganji: stem + branch }];
  }));
}

export function readSajuAuthority(snapshot, expectedPillars) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) throw new Error('SAJU_AUTHORITY_PIN_INVALID');
  const pinned = copy(snapshot);
  const { digest, ...payload } = pinned;
  if (pinned.schema !== schema || pinned.calculationVersion !== GYEOKGUK_AUTHORITY_VERSION
      || digest !== hash(payload)) throw new Error('SAJU_AUTHORITY_PIN_INVALID');
  if (expectedPillars && JSON.stringify(expectedPillars) !== JSON.stringify(pinned.pillars)) throw new Error('SAJU_AUTHORITY_CHART_MISMATCH');
  const id = pinned.analysis?.evidence?.natalAnalysisId;
  if (!id || ['gyeokgukAnalysis', 'yongshinAnalysis', 'careerAnalysis'].some(key => pinned.analysis[key]?.natalAnalysisId !== id)) throw new Error('SAJU_AUTHORITY_ID_MISMATCH');
  return freeze(pinned);
}

export function sajuAuthorityPromptFacts(snapshot) {
  const pinned = readSajuAuthority(snapshot);
  return { calculationVersion: pinned.calculationVersion, natalAnalysisId: pinned.analysis.evidence.natalAnalysisId,
    pillars: pinned.pillars, gyeokguk: pinned.analysis.gyeokgukAnalysis, yongshin: pinned.analysis.yongshinAnalysis,
    interpretationRules: SAJU_AUTHORITY_PROMPT_RULES };
}

/** stored must come from the authenticated server record, never request JSON. */
export function selectSajuAuthority(pillars, { enabled = false, stored = null, hasExistingRecord = false } = {}) {
  if (stored) return readSajuAuthority(stored, pillars);
  if (hasExistingRecord || enabled !== true) return null;
  // 저장 전후 모양이 같도록 만들 때부터 정규화한다(위 minimized 주석).
  const payload = canonical({ schema, calculationVersion: GYEOKGUK_AUTHORITY_VERSION, pillars: copy(pillars), analysis: buildApprovedNatalAnalysis(pillars) });
  return freeze({ ...payload, digest: hash(payload) });
}

export const sajuAuthorityOn = env => env?.SAJU_GYEOKGUK_AUTHORITY_V2 === 'true';

const elementKo = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const pillarRow = value => typeof value === 'string' ? (value.length >= 2 ? { stem: value[0], branch: value[1] } : null) : value || null;

/**
 * 고객 라벨·프롬프트 사실에 쓰는 승인 판정 투영. 계산은 하지 않는다.
 * pillars 는 {year:'庚午'} 또는 {year:{stem,branch}}. 시주가 없으면 보류(pending)로 나온다.
 * 호출하는 쪽이 신규 계산에서만 부른다. 저장된 결과에는 쓰지 않는다.
 * wording 에 SAJU_COUNSEL_WORDING 을 주면 같은 판정을 상담 문구로 돌려준다.
 */
export function approvedSajuLabels(pillars = {}, { wording = '' } = {}) {
  const rows = Object.fromEntries(positions.flatMap(position => {
    const row = pillarRow(pillars[position]);
    return row ? [[position, row]] : [];
  }));
  const { authority, core, gyeokgukAnalysis: g, yongshinAnalysis: y, reading } = projectApprovedGyeokguk(rows);
  const names = y.usefulCandidateNames;
  const johu = [...new Set([...(core.yongshin.johu?.hanNan?.elements || []), ...(core.yongshin.johu?.joSeup?.elements || [])])];
  const { season, hourKnown, complete, hanNan, joSeup, needLevel, supplements } = core.climate;
  const labels = { ...authority, status: y.status, gyeokguk: g.status === 'pending' ? authorityText('unknown') : g.finalGyeokguk,
    gyeokgukStatus: g.status, gyeokgukReason: g.judgmentReason, specialDecision: g.specialDecision, adoptedSpecialId: g.adoptedSpecialId,
    strengthScore: core.strength.complete ? core.strength.score : null,
    jong: g.status === 'pending' ? { isJong: null } : { ...legacyJongShape(core) },
    climate: { season, hourKnown, complete, hanNan, joSeup, needLevel, supplements },
    strength: authorityText(!core.strength.complete ? 'unknown' : core.strength.isStrong ? 'strong' : 'weak'),
    isStrong: core.strength.complete ? core.strength.isStrong : null,
    candidates: [...y.usefulCandidates], candidateNames: [...names],
    johuCandidates: johu, johuCandidateNames: johu.map(el => elementKo[el]),
    yongshinLabel: y.status === 'pending' ? authorityText('unknown') : names.length ? `후보 ${names.join('·')}` : y.coreYongshinKo,
    yongshinExplanation: y.requiredExplanation.whyThisElement, gisinLabel: authorityText('notEvaluated'), reading,
    promptRules: [...SAJU_AUTHORITY_PROMPT_RULES] };
  return wording === SAJU_COUNSEL_WORDING ? counselLabels(labels) : labels;
}

/** buildSajuNatalAnalysis 결과 위에 승인 판정을 덮는다. 원본의 강약·용신이 신규 결과로 새지 않게 한다. */
export function overlayApprovedNatalAnalysis(analysis, labels) {
  return { ...analysis,
    power: analysis.power ? { dayEl: analysis.power.dayEl, parEl: analysis.power.parEl, isStrong: labels.isStrong, score: labels.strengthScore,
      yongshin: labels.candidates, kijishin: [], johuYongshin: labels.johuCandidates, yongshinPolicy: labels.calculationVersion } : analysis.power,
    jong: labels.jong,
    johu: { ...labels.climate, type: labels.climate.hanNan.type, moistType: labels.climate.joSeup.type, score: labels.climate.hanNan.score ?? null },
    analysisBasis: labels.calculationVersion, strength: labels.strength,
    usefulGod: [labels.yongshinLabel, labels.yongshinExplanation].filter(Boolean).join('. '), unfavorableGod: labels.gisinLabel,
    limitation: labels.yongshinExplanation };
}

/**
 * 정적 사주 페이지·유료 섹션의 표시용 판정. 대운·궁합 점수 입력(G_POWER)은 덮지 않고 사본만 돌려준다.
 * p 는 {y,m,d,h:{g,j}}. 강약을 정하지 못하면 isStrong 은 null, strengthPending 은 true, 기존 값은 referenceIsStrong 에 둔다.
 */
export function approvedDisplaySaju(power, p, unknown) {
  const text = {}, rows = {};
  for (const position of positions) {
    const row = p?.[position[0]];
    if (!row?.g || !row?.j || (position === 'hour' && unknown)) continue;
    text[position] = row.g + row.j;
    rows[position] = { stem: row.g, branch: row.j };
  }
  try {
    const labels = approvedSajuLabels(text);
    const { gyeokgukAnalysis } = projectApprovedGyeokguk(rows);
    return {
      power: { ...power, isStrong: labels.isStrong, referenceIsStrong: power?.isStrong,
        strengthPending: labels.isStrong === null, yongshin: labels.candidates, kijishin: [],
        johuYongshin: labels.johuCandidates, approved: labels },
      gyeokguk: labels.gyeokgukStatus === 'pending' ? { ...gyeokgukAnalysis, confident: false } : gyeokgukAnalysis,
    };
  } catch {
    return { power: { ...power, isStrong: null, referenceIsStrong: power?.isStrong, strengthPending: true, yongshin: [], kijishin: [], johuYongshin: [] }, gyeokguk: null };
  }
}

export function lifeBookPillars(raw) {
  return consumerPillars(positions.flatMap(position => {
    if (position === 'hour' && raw.calculationMeta?.timeUnknown) return [];
    const text = raw[`${position}Pillar`];
    return text ? [{ position, stem: text[0], branch: text[1] }] : [];
  }));
}

/** 프롬프트·화면에 함께 싣는 승인 판정 요약. 보류면 격국 이름도 보류로 보여 준다(시주에 따라 갈리는 후보이기 때문). */
export function approvedSajuFacts(labels) {
  return { projectionVersion: 'candidate-facts-v1', status: labels.status, gyeokguk: labels.gyeokgukStatus === 'pending' && !labels.wording ? authorityText('unknown') : labels.gyeokguk,
    gyeokgukStatus: labels.gyeokgukStatus, gyeokgukReason: labels.gyeokgukReason, strength: labels.strength, isStrong: labels.isStrong,
    yongshinLabel: labels.yongshinLabel, yongshinExplanation: labels.yongshinExplanation, gisinLabel: labels.gisinLabel,
    candidateNames: labels.candidateNames, johuCandidateNames: labels.johuCandidateNames, promptRules: labels.promptRules,
    calculationVersion: labels.calculationVersion, natalAnalysisId: labels.natalAnalysisId, ...(labels.wording ? { wording: labels.wording } : {}) };
}

/**
 * 라이프북 명식 위에 승인 판정만 덮는다. 대운·세운·오행처럼 서비스가 읽는 값은 그대로 둔다.
 * usefulGod 는 '후보 목·수' 같은 라벨이라 charAt(0) 로 오행을 뽑는 입력에 넘기면 안 된다.
 * 궁합 점수·일진 점수처럼 알고리즘 입력이 필요한 곳은 덮기 전의 raw 를 쓴다.
 */
const SINGLE_YONGSHIN_TEXT = [
  [/용신 연결|기신 연결/g, '오행 연결 참고'],
  [/용신·희신성 지장간이 함께 열려 기회로 쓰일 여지가 큽니다|기신성 지장간이 열릴 수 있어 부담과 갈등을 낮추어 다뤄야 합니다/g, '희기 판단은 단정하지 말고 질문 주제와 함께 살펴야 합니다'],
];

// 상담 문구에서는 희기를 가릴 수 없는 문장을 통째로 뺀다.
const SINGLE_YONGSHIN_COUNSEL_TEXT = [[/\s*(?:—|\()\s*(?:용신 연결|기신 연결|중립 보조)\)?/g, ''], [/용신 연결|기신 연결|중립 보조/g, ''], [SINGLE_YONGSHIN_TEXT[1][0], '']];

/** 신살·개고의 희기 표현은 단일 용신으로 계산됐다. 계산은 그대로 두고 프롬프트로 나갈 값만 판정 없는 표현으로 바꾼다. */
export function withoutSingleYongshinText(value, wording = '') {
  if (typeof value === 'string') return (wording === SAJU_COUNSEL_WORDING ? SINGLE_YONGSHIN_COUNSEL_TEXT : SINGLE_YONGSHIN_TEXT).reduce((text, [pattern, to]) => text.replace(pattern, to), value);
  if (Array.isArray(value)) return value.map(item => withoutSingleYongshinText(item, wording));
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
    key === 'favorable' || key === 'isFavorableOverall' ? null : withoutSingleYongshinText(item, wording)]));
}

export function overlayApprovedLifeBookChart(raw, labels = approvedSajuLabels(lifeBookPillars(raw))) {
  const facts = approvedSajuFacts(labels), season = raw.seasonalBalance, gyeokguk = raw.advancedFactors?.gyeokguk, reading = raw.fortuneFacts;
  return { ...raw, strength: labels.strength, usefulGod: labels.yongshinLabel, unfavorableGod: labels.gisinLabel, approvedSaju: facts,
    ...(raw.natalAnalysis ? { natalAnalysis: overlayApprovedNatalAnalysis(raw.natalAnalysis, labels) } : {}),
    ...(season ? { seasonalBalance: { ...season, adjustment: labels.yongshinExplanation,
      runtimeInterpretation: { powerScore: labels.strengthScore, isStrong: labels.isStrong, yongshin: labels.candidates, kijishin: [],
        johuType: labels.climate.hanNan.type, jongCandidate: labels.jong.name || '',
        johuCandidates: labels.johuCandidateNames, limitation: labels.yongshinExplanation } } } : {}),
    ...(raw.shinsal ? { shinsal: withoutSingleYongshinText(raw.shinsal, labels.wording) } : {}),
    ...(gyeokguk ? { advancedFactors: { ...withoutSingleYongshinText(raw.advancedFactors, labels.wording), gyeokguk: { ...gyeokguk, finalGyeokguk: facts.gyeokguk, finalType: null,
      judgmentReason: labels.gyeokgukReason, judgmentReasonNeo: labels.gyeokgukReason, status: labels.gyeokgukStatus } } } : {}),
    ...(reading ? { fortuneFacts: { ...reading,
      ...(reading.readingBase ? { readingBase: { ...reading.readingBase, strength: labels.strength, usefulGod: labels.yongshinLabel, unfavorableGod: labels.gisinLabel } } : {}),
      ...(reading.elementBalance ? { elementBalance: { ...reading.elementBalance, seasonalAdjustment: labels.yongshinExplanation } } : {}) } } : {}) };
}

/** 궁합의 보완 지표는 오행 수량 계산값이다. 점수 입력은 그대로 두고 이름만 판정이 아님을 밝힌다. */
export function approvedCompatSupportFacts(support, selfLabels, partnerLabels) {
  if (!support) return support;
  const side = row => row && { countHintElement: row.usefulElement, countExcessElement: row.unfavorableElement, supplied: row.supplied, suppliedCount: row.suppliedCount, amplified: row.amplified };
  return { basis: '오행 수량 보완 지표 — 확정 용신·기신 판정 아님', self: side(support.self), partner: side(support.partner), mutual: support.mutual,
    selfStrength: selfLabels.strength, partnerStrength: partnerLabels.strength, selfYongshin: selfLabels.yongshinLabel, partnerYongshin: partnerLabels.yongshinLabel };
}

/** Wrapper projection; the engine and existing saved snapshots are untouched. */
export function connectLifeBookSajuAuthority(raw, options = {}) {
  if (options.hasExistingRecord) {
    if (raw.sajuAuthority) readSajuAuthority(raw.sajuAuthority, lifeBookPillars(raw));
    return raw;
  }
  if (options.enabled !== true && !options.stored) return raw;
  const pinned = selectSajuAuthority(lifeBookPillars(raw), options);
  if (!pinned) return raw;
  const analysis = pinned.analysis, reading = analysis.evidence.reading;
  return {
    ...raw, sajuAuthority: pinned, natalAnalysis: analysis,
    calculationMeta: { ...raw.calculationMeta, analysisVersion: pinned.calculationVersion, natalAnalysisId: analysis.evidence.natalAnalysisId,
      ...(!options.stored ? { approvedSajuProjection: 'candidate-facts-v1' } : {}) },
    strength: analysis.dayMaster.strength,
    usefulGod: authorityText('singleUnresolved'), unfavorableGod: authorityText('notEvaluated'),
    elementBalance: { status: 'not-evaluated' },
    seasonalBalance: { monthBranch: raw.seasonalBalance?.monthBranch, season: raw.seasonalBalance?.season,
      climate: analysis.johu.climate, adjustment: analysis.yongshinAnalysis.requiredExplanation.whyThisElement,
      runtimeInterpretation: { ...analysis.evidence, yongshinStatus: analysis.yongshinAnalysis.status,
        yongshinCandidates: analysis.yongshinAnalysis.usefulCandidates, coreYongshin: null } },
    advancedFactors: { gyeokguk: analysis.gyeokgukAnalysis, yongshin: analysis.yongshinAnalysis },
    fortuneFacts: { ...reading, yongshinStatus: analysis.yongshinAnalysis.status },
  };
}

export function authorityGuardianResult(raw) {
  const pinned = readSajuAuthority(raw.sajuAuthority, lifeBookPillars(raw));
  const a = pinned.analysis, r = a.evidence.reading;
  return { pillars: Object.fromEntries(positions.map(p => [p, pinned.pillars[p]?.ganji || null])),
    calculationMeta: raw.calculationMeta, sajuAuthority: pinned,
    ...(raw.majorLuck ? { timingFacts: copy({ schema: 'saju-timing-facts-v1',
      majorLuck: raw.majorLuck, yearlyLuck: raw.yearlyLuck || [],
      rules: ['원국의 바탕, 대운의 배경, 세운의 변화를 함께 읽되 제공된 값만 사용합니다.',
        'available=false이거나 현재 구간·시작일이 없으면 이를 추정하지 않습니다. 과거 사건이나 날짜를 만들지 않습니다.'] }) } : {}),
    dayMaster: raw.dayMaster, personalityHook: r.summary, currentFlow: r.action,
    tenGodsSummary: r.career, fiveElementsSummary: a.yongshinAnalysis.requiredExplanation.whyThisElement,
    cautions: [a.yongshinAnalysis.requiredExplanation.whyThisElement],
    expertEvidence: { gyeokguk: a.gyeokgukAnalysis, yongshin: a.yongshinAnalysis, calculationVersion: pinned.calculationVersion,
      natalAnalysisId: a.evidence.natalAnalysisId },
    evidence: ['saju.authority', 'saju.gyeokguk', 'saju.yongshinCandidates'], source: pinned.calculationVersion };
}
