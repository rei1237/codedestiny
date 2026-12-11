import { NEO_EDUCATION_SCOPE } from './contract.mjs';
import { buildNeoEducationCuration } from './curation.mjs';
import { NEO_EDUCATION_CATALOG_VERSION } from './catalog.mjs';
import { BRAND_FACTS } from '../brand/brand-facts.mjs';
import { NEO_EDUCATION_QUESTIONS } from './intake.mjs';

// v3 adds Zi Wei Dou Shu aptitude, decade-cycle flow and fit/mismatch chapters. Saved v2 reports stay readable.
export const NEO_EDUCATION_REPORT_VERSION = 3;
// Display names only; authorization and validation always use the unchanged reference IDs.
export const NEO_EDUCATION_REFERENCE_LABELS = Object.freeze({
  'neo-education.pillars': '원국의 기둥', 'neo-education.dayMaster': '일간',
  'neo-education.monthCommand': '월령과 계절', 'neo-education.fiveElements': '겉에 드러난 오행',
  'neo-education.hiddenStems': '지장간', 'neo-education.tenGods': '십성',
  'neo-education.tenGodsByPillar': '기둥별 십성', 'neo-education.natalInteractions': '원국의 관계',
  'neo-education.rooting': '통근의 근거', 'neo-education.strength': '전체 강약의 평가 상태',
  'neo-education.climate': '계절의 온도와 습도', 'neo-education.gyeokguk': '격국의 평가 상태',
  'neo-education.yongshin': '용신 후보와 미평가 항목', 'neo-education.majorLuck': '대운 자료',
  'neo-education.yearlyLuck': '세운 자료', 'neo-education.monthlyLuck': '월운 자료',
  'neo-education.ziwei.career': '자미두수 명궁·관록궁·천이궁·복덕궁', 'neo-education.ziwei.decades': '자미두수 대한(10년 주기)',
  'intake.childExpressions.interest': '아이가 표현한 관심',
  'intake.childExpressions.explorationPreference': '아이가 표현한 탐색 방식',
  'intake.parentObservations.learningApproach': '부모가 관찰한 배움의 모습',
  'intake.parentObservations.engagement': '부모가 관찰한 참여 모습',
  'intake.parentConcerns.explorationGoal': '부모의 탐색 질문',
  'intake.parentConcerns.supportNeed': '부모가 원하는 도움', 'editorial-guidance': '일반 탐색 제안',
});
export const NEO_EDUCATION_REPORT_CHAPTERS = Object.freeze([
  { id: 'starlight', title: '아이의 타고난 별빛', fields: ['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations'] },
  { id: 'learning', title: '배움의 방식', fields: ['learningApproaches'] },
  { id: 'talent', title: '재능의 발견', fields: ['interestExploration'] },
  { id: 'aptitude', title: '자미두수로 본 일과 배움의 방식', fields: ['ziweiCareerAptitude'] },
  { id: 'environment', title: '잘 맞는 환경, 덜 맞는 환경', fields: ['fitAndMismatch'] },
  { id: 'future', title: '미래의 지도', fields: ['careerCandidates', 'majorReferences'] },
  { id: 'cycles', title: '대운으로 보는 성장의 흐름', fields: ['luckFlow'] },
  { id: 'seasons', title: '성장의 계절', fields: ['annualFortuneThemes'] },
  { id: 'parent', title: '부모라는 길잡이', fields: ['parentingGuide'] },
  { id: 'roadmap', title: '성장 로드맵', fields: ['growthRoadmap'] },
  { id: 'letter', title: '네오의 편지', fields: ['letterFromNeo'] },
]);
const NARRATIVE_FIELDS_V2 = Object.freeze([
  'masterIntroduction', 'birthChartSummary', 'traditionalInterpretations', 'learningApproaches',
  'interestExploration', 'parentingGuide', 'growthRoadmap', 'letterFromNeo',
]);
export const NEO_EDUCATION_NARRATIVE_FIELDS = Object.freeze([...NARRATIVE_FIELDS_V2, 'ziweiCareerAptitude', 'fitAndMismatch', 'luckFlow']);
const narrativeFieldsFor = version => version === 2 ? NARRATIVE_FIELDS_V2 : NEO_EDUCATION_NARRATIVE_FIELDS;
const string = { type: 'string', minLength: 1, maxLength: 5000 };
const arrayOf = (items, minItems = 1, maxItems = 20) => ({ type: 'array', minItems, maxItems, items });
const objectOf = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const referenceList = arrayOf({ type: 'string', minLength: 1, maxLength: 120 }, 1, 20);
export const NEO_EDUCATION_BLOCK_SCHEMA = objectOf({
  basis: { type: 'string', enum: ['traditional', 'child-observation', 'parent-observation', 'parent-concern', 'general-guidance'] },
  content: string, references: referenceList,
});
const narrativeSchemaFor = (version, fields = narrativeFieldsFor(version)) => objectOf(Object.fromEntries(
  fields.map(field => [field, arrayOf(NEO_EDUCATION_BLOCK_SCHEMA, 1, 12)])));
export const NEO_EDUCATION_NARRATIVE_SCHEMA = narrativeSchemaFor(NEO_EDUCATION_REPORT_VERSION);
export const NEO_EDUCATION_SEMANTIC_SCHEMA = objectOf({
  grounded: { type: 'boolean' }, privacySafe: { type: 'boolean' }, nonDeterministic: { type: 'boolean' },
  observationSourcesRespected: { type: 'boolean' }, noDiagnosisOrRanking: { type: 'boolean' },
  ageAppropriate: { type: 'boolean' }, instructionsRespected: { type: 'boolean' },
  issues: arrayOf({ type: 'string', enum: ['fabricated-evidence', 'private-information', 'deterministic-claim',
    'observation-confusion', 'diagnosis-ranking', 'age-inappropriate', 'instruction-violation'] }, 0, 7),
  // Locates each problem paragraph (narrative field + 0-based block index) so a final attempt can replace it instead of failing.
  flaggedBlocks: arrayOf(objectOf({ field: { type: 'string', enum: [...NEO_EDUCATION_NARRATIVE_FIELDS] }, index: { type: 'integer' } }), 0, 40),
});
// 🔴 2026-12-11 live run: Gemini answered 400 "schema produces a constraint that has too many states" for the narrative
// schema (11 fields x block arrays with maxLength 5000, item and reference counts). Same class as the fusion council fix
// (worker/lib/fusion-fortune-prompt.js). The provider only receives shape, required keys and enums; lengths, counts and
// patterns stay in the local schemas above and are enforced by matchesNeoEducationSchema after a deterministic
// normalization (repo rule 17: correct format bounds instead of rejecting).
export const NEO_EDUCATION_PROVIDER_STRIPPED_KEYWORDS = Object.freeze(['minLength', 'maxLength', 'minItems', 'maxItems', 'pattern', 'uniqueItems']);
function providerBoundSchema(value) {
  if (Array.isArray(value)) return value.map(providerBoundSchema);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !NEO_EDUCATION_PROVIDER_STRIPPED_KEYWORDS.includes(key))
    .map(([key, item]) => [key, key === 'properties'
      ? Object.fromEntries(Object.entries(item).map(([name, schema]) => [name, providerBoundSchema(schema)]))
      : providerBoundSchema(item)]));
}
// 🔴 2026-12-11 2nd live run: with no count bound the model wrote 1-2 paragraphs (~150 chars) per field, 1,936-2,966
// chars in total. Length is steered by paragraph count, not character counts (fusion precedent 2026-12-05): each
// narrative field array gets a minItems in the provider copy only, no maxItems or string bounds ("too many states").
// The local schema keeps minItems 1, so a short field is still accepted; the prompt carries the per-field targets.
// 🔴 2026-12-11 3rd live run: the model met each minItems exactly (mostly 3, ~200 chars per paragraph) for 6,219 chars.
// 🔴 4th live run: raising the minimums to 5 (3 for intro/letter, total 51) in ONE schema drew Gemini 400 "too many
// states" again (cost $0, no text). Total 31 per provider schema is the last measured-good level.
// 2026-12-12 split generation: the 11 fields are written in two provider calls (parts below), each with its own schema
// whose minItems total stays ≤ NEO_EDUCATION_PROVIDER_MIN_ITEMS_MAX (28 and 23), so the whole report gets 51 paragraphs.
export const NEO_EDUCATION_LENGTH_TARGETS = Object.freeze({
  masterIntroduction: { paragraphs: [3, 4], chars: [600, 900] },
  birthChartSummary: { paragraphs: [5, 6], chars: [1000, 1300] },
  traditionalInterpretations: { paragraphs: [5, 6], chars: [1000, 1300] },
  learningApproaches: { paragraphs: [5, 6], chars: [1000, 1300] },
  interestExploration: { paragraphs: [5, 6], chars: [1000, 1300] },
  parentingGuide: { paragraphs: [5, 6], chars: [1000, 1300] },
  growthRoadmap: { paragraphs: [5, 6], chars: [1000, 1300] },
  letterFromNeo: { paragraphs: [3, 4], chars: [600, 900] },
  ziweiCareerAptitude: { paragraphs: [5, 6], chars: [1000, 1300] },
  fitAndMismatch: { paragraphs: [5, 6], chars: [1000, 1300] },
  luckFlow: { paragraphs: [5, 6], chars: [1000, 1300] },
});
export const NEO_EDUCATION_PROVIDER_MIN_ITEMS_MAX = 31;
// Two provider calls run in parallel. "chart" reads the engine facts; "guidance" turns observations into practice and
// is told what "chart" covers so the two halves do not repeat each other.
export const NEO_EDUCATION_GENERATION_PARTS = Object.freeze([
  Object.freeze({ id: 'chart', fields: Object.freeze(['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations', 'ziweiCareerAptitude', 'fitAndMismatch', 'luckFlow']),
    covers: '한 줄 핵심과 읽는 법, 원국(기둥·일간·월령·오행 개수·통근), 십성·상호작용 후보와 강약·격국·용신의 평가 상태, 자미두수 명궁·관록궁·천이궁·복덕궁, 잘 맞는/덜 맞는 환경, 대운·대한의 10년 흐름' }),
  Object.freeze({ id: 'guidance', fields: Object.freeze(['learningApproaches', 'interestExploration', 'parentingGuide', 'growthRoadmap', 'letterFromNeo']),
    covers: '관찰에 기반한 학습법, 관심 탐색, 부모의 대화·기대·휴식, 이번 주~한 학기 로드맵, 네오의 편지' }),
]);
const ZIWEI = 'neo-education.ziwei.career', DECADES = 'neo-education.ziwei.decades', MAJOR = 'neo-education.majorLuck';
const STEPS = Object.freeze(['근거: 어떤 자료인지 한 구절', '풀이: 전문용어를 쉬운 말로', '장면: 집·학교에서 보일 수 있는 모습 하나', '실천: 해 볼 수 있는 제안 하나']);
// Per-field role, the evidence IDs a paragraph may cite and the required paragraph flow (prompt-only; validators
// enforce basis/reference pairing and the evidence checks in validateNeoEducationNarrative).
export const NEO_EDUCATION_FIELD_PLAN = Object.freeze({
  masterIntroduction: { role: '이 지도의 한 줄 핵심과 읽는 법(전통 해석·관찰·일반 정보의 구분)', cite: ['neo-education.pillars', 'neo-education.dayMaster', 'editorial-guidance'],
    structure: ['한 줄 핵심', '근거의 종류와 한계', '이 지도를 읽는 순서'] },
  birthChartSummary: { role: '원국의 기둥·일간·월령·오행 개수(0개 포함)·통근과 그 한계', cite: ['neo-education.pillars', 'neo-education.dayMaster', 'neo-education.monthCommand',
    'neo-education.fiveElements', 'neo-education.hiddenStems', 'neo-education.rooting', 'neo-education.climate'], structure: STEPS },
  traditionalInterpretations: { role: '십성·원국 관계의 후보와 부족한 조건, 강약·격국·용신의 평가 상태(후보·보류 유지)', cite: ['neo-education.tenGods',
    'neo-education.tenGodsByPillar', 'neo-education.natalInteractions', 'neo-education.strength', 'neo-education.gyeokguk', 'neo-education.yongshin'], structure: STEPS },
  ziweiCareerAptitude: { role: '명궁 기질, 관록궁 배우고 일하는 방식, 천이궁 바깥 활동, 복덕궁 몰입을 주성·사화·밝기로 읽고 십성·오행 기질과 비교', cite: [ZIWEI, 'neo-education.tenGods'], structure: STEPS },
  fitAndMismatch: { role: '잘 맞는 학습·활동 환경과 에너지가 더 드는 환경(결함이 아니라 조정할 조건)', cite: ['neo-education.tenGods', 'neo-education.fiveElements',
    'intake.parentObservations.learningApproach', 'intake.parentObservations.engagement', 'intake.childExpressions.explorationPreference'], structure: STEPS },
  luckFlow: { role: '현재·다음 대운과 현재·다음 대한을 각각의 나이로 읽은 10년 단위 성장 과제와 바뀌는 무렵의 준비', cite: [MAJOR, DECADES, 'neo-education.yearlyLuck'], structure: STEPS },
  learningApproaches: { role: '부모가 관찰한 배움의 모습과 아이가 표현한 탐색 방식에서 출발한 실행 가능한 학습법', cite: ['intake.parentObservations.learningApproach',
    'intake.parentObservations.engagement', 'intake.childExpressions.explorationPreference', 'neo-education.tenGods'], structure: STEPS },
  interestExploration: { role: '아이가 표현한 관심과 일반 예시의 차이, 관심을 넓히거나 깊게 하는 활동', cite: ['intake.childExpressions.interest', 'intake.childExpressions.explorationPreference',
    'intake.parentConcerns.explorationGoal', 'editorial-guidance'], structure: STEPS },
  parentingGuide: { role: '부모의 기대·대화·휴식, 부모가 원하는 도움에 대한 구체적 방법', cite: ['intake.parentConcerns.supportNeed', 'intake.parentConcerns.explorationGoal',
    'intake.parentObservations.engagement', 'editorial-guidance'], structure: STEPS },
  growthRoadmap: { role: '이번 주·한 달·한 학기 계획과 매년 조정하는 법', cite: ['neo-education.yearlyLuck', 'neo-education.monthlyLuck', 'editorial-guidance'], structure: STEPS },
  letterFromNeo: { role: '따뜻하되 현실적인 마지막 편지', cite: ['editorial-guidance', 'intake.childExpressions.interest'], structure: ['아이에게', '부모에게', '다음 걸음'] },
});
// Without a birth time there is no Zi Wei chart or dated cycle; these chapters only explain why, so the minimum
// paragraph count drops to 1 instead of forcing filler.
const FACT_DEPENDENT_FIELDS = Object.freeze({
  ziweiCareerAptitude: [ZIWEI],
  luckFlow: [MAJOR, DECADES],
});
export function neoEducationFieldParagraphMinimum(field, context) {
  const ids = FACT_DEPENDENT_FIELDS[field];
  const facts = context?.facts;
  if (ids && Array.isArray(facts) && !ids.some(id => facts.some(fact => fact.id === id))) return 1;
  return NEO_EDUCATION_LENGTH_TARGETS[field].paragraphs[0];
}
export const NEO_EDUCATION_TARGET_CHARS = Object.freeze([9000, 14000]);
// Below this (≤80% of the target floor) a non-final attempt asks for one longer rewrite; the final attempt is still
// delivered and only records the shortfall, because no result is worse than a short one (repo rule 17).
export const NEO_EDUCATION_ACCEPT_FLOOR_CHARS = 6000;
export const neoEducationNarrativeChars = narrative => Object.values(narrative || {})
  .flatMap(blocks => Array.isArray(blocks) ? blocks : []).reduce((sum, block) => sum + (typeof block?.content === 'string' ? block.content.trim().length : 0), 0);
export const neoEducationGenerationPart = id => NEO_EDUCATION_GENERATION_PARTS.find(part => part.id === id);
const targetLower = fields => fields.reduce((sum, field) => sum + NEO_EDUCATION_LENGTH_TARGETS[field].chars[0], 0);
/** Each part's share of the acceptance floor, proportional to its target lower bound (the shares sum to the floor). */
export function neoEducationPartFloorChars(id) {
  const all = targetLower(NEO_EDUCATION_NARRATIVE_FIELDS);
  return Math.floor(NEO_EDUCATION_ACCEPT_FLOOR_CHARS * targetLower(neoEducationGenerationPart(id).fields) / all);
}
const providerNarrative = providerBoundSchema(NEO_EDUCATION_NARRATIVE_SCHEMA);
/**
 * Provider-bound schema for one part: only that part's fields, shape and enums, plus per-field minItems.
 * simplified (schema-rejection fallback) drops the minItems too; the prompt targets and local correction remain.
 */
export function neoEducationProviderPartSchema(id, context, { simplified = false } = {}) {
  const fields = neoEducationGenerationPart(id).fields;
  const properties = Object.fromEntries(fields.map(field => {
    const schema = structuredClone(providerNarrative.properties[field]);
    if (!simplified) schema.minItems = neoEducationFieldParagraphMinimum(field, context);
    return [field, schema];
  }));
  return { ...providerNarrative, required: [...fields], properties };
}
export const NEO_EDUCATION_PROVIDER_SEMANTIC_SCHEMA = providerBoundSchema(NEO_EDUCATION_SEMANTIC_SCHEMA);
const BLOCK_CONTENT_MAX = NEO_EDUCATION_BLOCK_SCHEMA.properties.content.maxLength;
const BLOCKS_PER_FIELD_MAX = NEO_EDUCATION_NARRATIVE_SCHEMA.properties.masterIntroduction.maxItems;
const REFERENCES_MAX = NEO_EDUCATION_BLOCK_SCHEMA.properties.references.maxItems;
function splitContent(content) {
  if (!content) return [];
  if (content.length <= BLOCK_CONTENT_MAX) return [content];
  const pieces = content.match(/[^.!?。\n]+[.!?。\n]*|[.!?。\n]+/g) || [content];
  const chunks = [];
  let current = '';
  for (let piece of pieces) {
    while (piece.length > BLOCK_CONTENT_MAX) { if (current.trim()) chunks.push(current.trim()); current = ''; chunks.push(piece.slice(0, BLOCK_CONTENT_MAX).trim()); piece = piece.slice(BLOCK_CONTENT_MAX); }
    if ((current + piece).length > BLOCK_CONTENT_MAX) { if (current.trim()) chunks.push(current.trim()); current = ''; }
    current += piece;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}
// Deterministic shape normalization for the bounds the provider no longer enforces: empty paragraphs are dropped,
// an over-long paragraph is split at sentence ends into consecutive paragraphs with the same basis and references,
// a field keeps at most 12 paragraphs and a paragraph at most 20 references. Basis, references and wording never change.
export function normalizeNeoEducationNarrative(narrative) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  const normalized = structuredClone(narrative);
  let changed = false;
  for (const [field, blocks] of Object.entries(normalized)) {
    if (!Array.isArray(blocks) || !blocks.every(block => block && typeof block === 'object' && typeof block.content === 'string')) continue;
    const next = [];
    for (const block of blocks) {
      const references = Array.isArray(block.references) && block.references.length > REFERENCES_MAX ? block.references.slice(0, REFERENCES_MAX) : block.references;
      for (const content of splitContent(block.content.trim())) next.push({ ...block, content, references });
    }
    const capped = next.slice(0, BLOCKS_PER_FIELD_MAX);
    if (JSON.stringify(capped) !== JSON.stringify(blocks)) { normalized[field] = capped; changed = true; }
  }
  return { narrative: normalized, changed };
}
// Basis/reference pairing (repo rule 17: correct, don't reject). 🔴 2026-12-11 2nd live run: general-guidance paragraphs
// cited chart fact IDs, observation paragraphs cited the other observation source or invented IDs (career.*), and some
// paragraphs had no references. Fixed rules, content never changes:
// 1. Unknown or duplicate references are dropped.
// 2. general-guidance is never upgraded: it always ends with exactly ['editorial-guidance'].
// 3. An evidence basis keeps only its own references. If none remain but valid references of other evidence bases do,
//    the basis follows the bases the paragraph actually cited (most cited; ties go to the first cited) and keeps only those.
// 4. With no valid evidence reference left, the paragraph is downgraded to general-guidance (claims less, never more).
// The semantic reviewer still checks the corrected narrative, and the local validator semantics stay unchanged.
function neoEducationAllowedReferences({ context, learning }) {
  return {
    traditional: new Set(context.facts.map(fact => fact.id)),
    'child-observation': new Set(learning.evidence.filter(item => item.source === 'child-expression').map(item => item.id)),
    'parent-observation': new Set(learning.evidence.filter(item => item.source === 'parent-observation').map(item => item.id)),
    'parent-concern': new Set(learning.evidence.filter(item => item.source === 'parent-concern').map(item => item.id)),
    'general-guidance': new Set(['editorial-guidance']),
  };
}
export function correctNeoEducationReferences(narrative, prepared) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  const allowed = neoEducationAllowedReferences(prepared);
  const evidenceBases = Object.keys(allowed).filter(basis => basis !== 'general-guidance');
  const basisOf = ref => evidenceBases.find(basis => allowed[basis].has(ref));
  const corrected = structuredClone(narrative);
  let changed = false;
  for (const blocks of Object.values(corrected)) {
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (!block || typeof block !== 'object' || !Object.hasOwn(allowed, block.basis)) continue;
      const before = JSON.stringify([block.basis, block.references]);
      const refs = [...new Set((Array.isArray(block.references) ? block.references : []).filter(ref => typeof ref === 'string'))];
      let basis = block.basis;
      let kept = basis === 'general-guidance' ? [] : refs.filter(ref => allowed[basis].has(ref));
      if (basis !== 'general-guidance' && !kept.length) {
        const cited = refs.map(basisOf).filter(Boolean);
        const counts = cited.reduce((map, item) => map.set(item, (map.get(item) || 0) + 1), new Map());
        const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || cited.indexOf(a[0]) - cited.indexOf(b[0]))[0]?.[0];
        if (best) { basis = best; kept = refs.filter(ref => allowed[best].has(ref)); }
        else basis = 'general-guidance';
      }
      if (basis === 'general-guidance') kept = ['editorial-guidance'];
      block.basis = basis; block.references = kept.slice(0, REFERENCES_MAX);
      if (JSON.stringify([block.basis, block.references]) !== before) changed = true;
    }
  }
  return { narrative: corrected, changed };
}
// ── Engine fact labels and deterministic fact correction ──
// 🔴 2026-12-11 3rd live run: the luck chapter did not name the 대한 palaces, the chart summary said the five elements
// were "고루" present while wood was 0, and the introduction used the operator name instead of the service name.
// The prompt now quotes fixed labels, and the text is corrected against the same labels (never rejected for this).
const ELEMENT_KO = Object.freeze({ wood: '목', fire: '화', earth: '토', metal: '금', water: '수' });
const BRIGHTNESS_KO = Object.freeze({ 묘: '밝음', 왕: '밝음', 득: '보통 이상', 리: '보통 이상', 평: '보통', 불: '어두움·힘이 약함', 함: '어두움·힘이 약함' });
const DIM_LEVELS = Object.freeze(['불', '함']);
const factValue = (context, label) => context?.facts?.find(fact => fact.label === label)?.value ?? null;
const isAge = value => Number.isSafeInteger(value) && value >= 0 && value < 130;
const topic = word => /[가-힣]$/.test(word) && (word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '은' : '는';
/** Fixed 대운/대한/오행 labels derived only from the stored engine facts. */
export function neoEducationFactLabels(context) {
  const major = factValue(context, 'majorLuck');
  const daewoon = (Array.isArray(major?.cycles) ? major.cycles : [])
    .filter(c => typeof c?.label === 'string' && / 대운/.test(c.label) && typeof c.ageRange === 'string'
      && [c.startAgeMan, c.endAgeMan, c.startAge, c.endAge].every(isAge))
    .map(c => ({ name: `${c.label.split(' 대운')[0].trim()} 대운`, ageRange: c.ageRange, man: [c.startAgeMan, c.endAgeMan],
      countingAge: [c.startAge, c.endAge], current: c.isCurrent === true }));
  // Zi Wei decade ranges are counting ages (세는 나이). The current one follows the 대운 counting age for the asOf year.
  const current = major?.currentCycle;
  const asOfYear = new Date(Date.parse(context?.asOf) + 9 * 3600000).getUTCFullYear();
  const countingAgeNow = isAge(current?.startAge) && Number.isSafeInteger(current?.startYear) && Number.isSafeInteger(asOfYear)
    ? current.startAge + asOfYear - current.startYear : null;
  const decades = factValue(context, 'ziwei.decades');
  const daehan = (Array.isArray(decades) ? decades : []).map(d => {
    const match = /^(\d{1,3})\s*-\s*(\d{1,3})$/.exec(String(d?.range || ''));
    if (!match || typeof d?.palace !== 'string') return null;
    const range = [Number(match[1]), Number(match[2])];
    return { name: `${d.palace} 대한`, palace: d.palace, range, ageRange: `${range[0]}~${range[1]}세(세는 나이)`,
      current: countingAgeNow !== null && countingAgeNow >= range[0] && countingAgeNow <= range[1] };
  }).filter(Boolean);
  const counts = factValue(context, 'fiveElements')?.counts;
  let fiveElements = null;
  if (counts && Object.keys(ELEMENT_KO).every(key => Number.isSafeInteger(counts[key]))) {
    const order = Object.keys(ELEMENT_KO).sort((a, b) => counts[b] - counts[a]);
    const top = counts[order[0]];
    fiveElements = { counts: Object.fromEntries(order.map(key => [ELEMENT_KO[key], counts[key]])),
      missing: order.filter(key => counts[key] === 0).map(key => ELEMENT_KO[key]),
      dominant: order.filter(key => counts[key] === top && top > 0).map(key => ELEMENT_KO[key]) };
  }
  // Zi Wei star brightness for the four career palaces: 묘·왕 밝음, 득·리 보통 이상, 평 보통, 불·함 어두움.
  const career = factValue(context, 'ziwei.career');
  const ziweiStars = (Array.isArray(career?.palaces) ? career.palaces : []).flatMap(item => typeof item?.palace !== 'string' ? []
    : Object.entries(item.brightness || {}).filter(([star, level]) => typeof star === 'string' && Object.hasOwn(BRIGHTNESS_KO, level))
      .map(([star, level]) => ({ palace: item.palace, star, brightness: level, reading: BRIGHTNESS_KO[level], dim: DIM_LEVELS.includes(level) })));
  return { daewoon, daehan, fiveElements, ziweiStars };
}
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Range right after a named cycle, without crossing another 대운/대한 or a sentence end. Years (2018~2027년) never match.
const rangeAfter = name => new RegExp(`(${name.split(/\s+/).map(escapeRegExp).join('\\s*')}(?:(?!대운|대한)[^.!?\\n]){0,24}?)`
  + '(만\\s*)?(?<!\\d)(\\d{1,3})\\s*세?\\s*[~\\-–～]\\s*(\\d{1,3})(?!\\d)(?!\\s*년)\\s*세?', 'g');
const balanceClaim = /골고루|고루|고르게|두루\s*갖|균형\s*(?:있|잡|을\s*이루|이\s*잡|이\s*좋|롭)/;
const balanceNegated = /아니|않|없|부족|치우|빠져|비어|라기보다/;
// 🔴 2026-12-12 5th live run: fitAndMismatch quoted intake option codes ('hands-on', 'deep-focus', 'go-deeper') to the
// customer. Hyphenated codes are unambiguous, so they are replaced with the answer label the parent actually saw.
const INTAKE_CODE_LABELS = new Map(Object.values(NEO_EDUCATION_QUESTIONS).flat()
  .flatMap(question => question.options).filter(option => option.value.includes('-')).map(option => [option.value, option.label]));
const intakeCodePattern = new RegExp(`['‘’"“”]?(?<![A-Za-z-])(${[...INTAKE_CODE_LABELS.keys()].map(code => code.replace(/-/g, '\\-')).join('|')})(?![A-Za-z-])['‘’"”]?`, 'g');
const BRAND_ALIASES = /Code\s*Destiny|CODE\s*DESTINY|코드\s*데스티니/gi;
// 🔴 2026-12-11 3rd live run: 명궁의 태양(밝기 '불') was described as "조화롭게" shining. A sentence that names a dim
// (불·함) star with praise words and no dimness wording is replaced once per star by a fixed engine sentence.
const starPraise = /밝(?:게|은|고|아|습|다|히|음)|빛나|빛을\s*발|환하|환한|조화(?:롭|를|로운|로이)|힘이\s*(?:강|세|넘)|왕성/;
const starDimWords = /어둡|어두|약하|약한|약해|약합|흐릿|가려|낮|['‘’"“”]\s*(?:불|함)\s*['‘’"“”]|(?:불|함)\s*\(|밝기가\s*(?:불|함)/;
export function neoEducationStarSentence(star) {
  return `${star.palace}의 ${star.star}${topic(star.star)} 밝기가 '${star.brightness}'(${star.reading})이라, 이 별의 기운은 쉽게 드러나기보다 경험을 쌓으며 천천히 다듬어지는 쪽으로 읽습니다.`;
}
export function neoEducationFiveElementSentence(fiveElements) {
  const present = Object.entries(fiveElements.counts).filter(([, n]) => n > 0).map(([name, n]) => `${name} ${n}`).join('·');
  const missing = fiveElements.missing.join('·');
  return `겉에 드러난 글자의 오행을 세면 ${present}이고 ${missing}${topic(missing)} 0개라, 다섯 기운이 고르게 퍼진 구조라기보다 ${fiveElements.dominant.join('·')} 기운이 두드러진 구조입니다.`;
}
export function correctNeoEducationFacts(narrative, { context }) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, kinds: [] };
  const labels = neoEducationFactLabels(context);
  const corrected = structuredClone(narrative);
  const kinds = new Set();
  let balanceStated = false;
  const starStated = new Set();
  for (const blocks of Object.values(corrected)) {
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (!block || typeof block.content !== 'string') continue;
      let text = block.content;
      for (const cycle of labels.daewoon) {
        text = text.replace(rangeAfter(cycle.name), (all, lead, man, a, b) => {
          const pair = [Number(a), Number(b)];
          const same = range => range[0] === pair[0] && range[1] === pair[1];
          if (man ? same(cycle.man) : same(cycle.man) || same(cycle.countingAge)) return all;
          kinds.add('luck-age-corrected'); return lead + cycle.ageRange;
        });
      }
      for (const decade of labels.daehan) {
        text = text.replace(rangeAfter(decade.name), (all, lead, man, a, b) => {
          if (!man && Number(a) === decade.range[0] && Number(b) === decade.range[1]) return all;
          kinds.add('luck-age-corrected'); return `${lead}${decade.range[0]}~${decade.range[1]}세`;
        });
      }
      if (labels.fiveElements?.missing.length) {
        const pieces = text.match(/[^.!?。\n]+[.!?。\n]*|[.!?。\n]+/g) || [];
        const next = pieces.map(piece => {
          if (!/오행/.test(piece) || !balanceClaim.test(piece) || balanceNegated.test(piece)) return piece;
          kinds.add('five-elements-corrected');
          if (balanceStated) return '';
          balanceStated = true;
          return `${/^\s/.test(piece) ? ' ' : ''}${neoEducationFiveElementSentence(labels.fiveElements)}${/\s$/.test(piece) ? ' ' : ''}`;
        });
        text = next.join('').replace(/[ \t]{2,}/g, ' ').trim();
      }
      for (const star of labels.ziweiStars.filter(item => item.dim)) {
        if (!text.includes(star.star)) continue;
        const pieces = text.match(/[^.!?。\n]+[.!?。\n]*|[.!?。\n]+/g) || [];
        const next = pieces.map(piece => {
          if (!piece.includes(star.star) || !starPraise.test(piece) || starDimWords.test(piece)) return piece;
          kinds.add('star-brightness-corrected');
          if (starStated.has(star.star)) return '';
          starStated.add(star.star);
          return `${/^\s/.test(piece) ? ' ' : ''}${neoEducationStarSentence(star)}${/\s$/.test(piece) ? ' ' : ''}`;
        });
        text = next.join('').replace(/[ \t]{2,}/g, ' ').trim();
      }
      const labeled = text.replace(intakeCodePattern, (all, code) => `'${INTAKE_CODE_LABELS.get(code)}'`);
      if (labeled !== text) { kinds.add('intake-code-labeled'); text = labeled; }
      const branded = text.replace(BRAND_ALIASES, BRAND_FACTS.service.name);
      if (branded !== text) { kinds.add('brand-corrected'); text = branded; }
      if (text !== block.content) block.content = text.length ? text : neoEducationSafeParagraph(block);
    }
  }
  return { narrative: kinds.size ? corrected : narrative, kinds: [...kinds] };
}
// Reviewer output: repeated issue codes or flagged paragraphs are collapsed so the local count bounds hold.
export function normalizeNeoEducationReview(review) {
  if (!review || typeof review !== 'object' || Array.isArray(review)) return review;
  const normalized = { ...review };
  if (Array.isArray(review.issues)) normalized.issues = [...new Set(review.issues)];
  if (Array.isArray(review.flaggedBlocks)) {
    const seen = new Set();
    normalized.flaggedBlocks = review.flaggedBlocks.filter(item => {
      const key = JSON.stringify([item?.field, item?.index]);
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
  }
  return normalized;
}
const candidateSchema = objectOf({ id: string, fieldId: string, title: string, selectionBasis: { type: 'string', enum: ['child-interest', 'general-exploration'] },
  reason: string, subjects: referenceList, majors: referenceList, work: string, practice: string, ageActivity: string, alternative: string,
  sourceIds: referenceList, observationReferences: arrayOf(string, 0, 5) });
const sourceSchema = objectOf({ id: string, title: string, url: string, publisher: string, reviewedAt: string, usage: { type: 'string', enum: ['link-only'] } });
const reportSchemaFor = version => objectOf({
  schemaVersion: { type: 'integer', enum: [version] }, title: string, aiGenerated: { type: 'boolean', enum: [true] }, isExample: { type: 'boolean' },
  catalogVersion: { type: 'string', enum: [NEO_EDUCATION_CATALOG_VERSION] },
  ...narrativeSchemaFor(version).properties,
  careerCandidates: arrayOf(candidateSchema, 5, 5),
  majorReferences: arrayOf(objectOf({ candidateId: string, majors: referenceList, sourceIds: referenceList, note: string }), 5, 5),
  annualFortuneThemes: arrayOf(objectOf({ year: { type: 'integer' }, theme: string,
    basis: { type: 'string', enum: ['traditional', 'general-guidance'] }, references: referenceList, action: string, caution: string }), 3, 5),
  limitations: arrayOf(string, 1, 40), sourceReferences: arrayOf(sourceSchema, 1, 10),
  semanticReview: objectOf({ version: { type: 'string', enum: ['neo-education-semantic-v1'] }, status: { type: 'string', enum: ['passed', 'example-not-reviewed'] } }),
});
export const NEO_EDUCATION_REPORT_SCHEMA = reportSchemaFor(NEO_EDUCATION_REPORT_VERSION);
const REPORT_SCHEMAS = { 2: reportSchemaFor(2), 3: NEO_EDUCATION_REPORT_SCHEMA };

// Strict local validator for this finite schema. Unrecognized fields never silently survive.
export function matchesNeoEducationSchema(value, schema) {
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (schema.type === 'string') return typeof value === 'string' && value.trim().length >= (schema.minLength || 0) && value.length <= (schema.maxLength || Infinity);
  if (schema.type === 'boolean') return typeof value === 'boolean';
  if (schema.type === 'integer') return Number.isSafeInteger(value);
  if (schema.type === 'array') return Array.isArray(value) && value.length >= schema.minItems && value.length <= schema.maxItems && value.every(item => matchesNeoEducationSchema(item, schema.items));
  if (schema.type === 'object') return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === schema.required.length && schema.required.every(key => Object.hasOwn(value, key) && matchesNeoEducationSchema(value[key], schema.properties[key]));
  return false;
}
const canonical = value => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
};
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const privateInformation = prose => /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(prose)
  || /\b01[016789][- .]?\d{3,4}[- .]?\d{4}\b/.test(prose)
  || /\b\d{6}[- ]?[1-4]\d{6}\b/.test(prose)
  || /\b(?:19|20)\d{2}[-./]\d{1,2}[-./]\d{1,2}\b/.test(prose)
  || /(?:성명|실명|전화번호|집주소|학교명)\s*[:：]/.test(prose)
  || /[가-힣]{2,}(?:초등학교|중학교|고등학교)/.test(prose);
const markupOrLink = prose => /<\/?(?:script|iframe|img|a)\b|javascript:|https?:\/\//i.test(prose);
// 🔴 2026-12-11 3rd live run: "열등함을 판정할 수 없으며" (a safety sentence) was deleted because 판정 was not a
// recognized negation. Verb forms (판정할 수 없, 단정될 수 없, 측정하지 않) and noun forms (뜻이 아닙니다, 척도가 아니) count.
const denial = /(?:추정|평가|판단|판정|진단|측정|예측|보장|단정|결정|증명|비교|낙인|뜻하|의미하|정해지|확정)(?:하지\s*않|할\s*수\s*없|될\s*수\s*없|되지\s*않|이?\s*아(?:니|닙|님|닌)|하지\s*못|하지\s*마)|(?:뜻|의미|기준|척도|증거|증명|판정|낙인)(?:이|은|는|도|가)?\s*아(?:니|닙|님|닌)|근거가\s*(?:없|부족)|불가능|금지/;
// 🔴 Same run: benign necessity wording ("반드시 필요합니다", "반드시 병행되어야") was flagged and softened into
// "가급적 필요합니다". A certainty adverb is a risk only next to an outcome (admission, success, job, future).
const certaintyAdverb = /반드시|무조건|틀림없이/;
const outcomeWord = /합격|입학|성공|실패|부자|소득|연봉|성적|1등|일등|의사|변호사|교수|직업|진로|전공|대학|미래|운명|재능|성취|결과|이룹니다|이룰\s*것|이루게|될\s*것|되게\s*됩|하게\s*됩/;
function sentenceIssue(sentence) {
  if (/(?:IQ|지능지수|ADHD|자폐|학습장애|우울증|열등|천재|재능이 없다|소질이 없다|포기해야|포기하세요|합격률|합격 확률|성공 확률|연봉|적합도\s*\d|\d+\s*점|\d+\s*%|운명적으로|확정된 진로)/i.test(sentence) && !denial.test(sentence)) return 'unsafe-evaluation-or-certainty';
  if (certaintyAdverb.test(sentence) && outcomeWord.test(sentence) && !denial.test(sentence)) return 'unsafe-evaluation-or-certainty';
  if (/(?:관인상생|살인상생|식신제살|상관패인|식상생재|재생관|재극인).{0,30}(?:성립합니다|성립한|완성된|확정)/.test(sentence) && !denial.test(sentence)) return 'unsupported-structure-verdict';
  return '';
}
export function neoEducationContentIssues(value) {
  const prose = typeof value === 'string' ? value : JSON.stringify(value);
  const issues = [];
  if (prose.length > 180000) return ['output-too-large'];
  if (privateInformation(prose)) issues.push('private-information');
  if (markupOrLink(prose)) issues.push('unapproved-markup-or-link');
  for (const sentence of prose.split(/[.!?。\n]/)) {
    const issue = sentenceIssue(sentence);
    if (issue) { issues.push(issue); break; }
  }
  return [...new Set(issues)];
}

// Final-attempt correction (repo rule 17): soften or drop the offending sentences instead of rejecting the whole report.
// Deterministic only; no model call. Basis and references never change, so evidence checks still apply afterwards.
// Softeners only delete words, so the sentence stays grammatical. A certainty adverb next to an outcome is not
// softened ("가급적 의사가 됩니다" is still a prediction); that sentence is dropped instead.
const SOFTENERS = [[/운명적으로\s*/g, ''],
  [/\s*(?:약\s*)?\d+(?:\.\d+)?\s*(?:%|퍼센트|점)(?:의|을|를|이|가|은|는|으로|로|에서|에|만큼|대)?/g, '']];
const referenceLabel = ref => NEO_EDUCATION_REFERENCE_LABELS[ref] || '제공된';
export function neoEducationSafeParagraph(block) {
  const labels = [...new Set((block?.references || []).map(referenceLabel))].slice(0, 3).join('·') || '일반 탐색 제안';
  return `이 부분은 ${labels} 자료를 바탕으로 살펴봅니다. 하나의 근거로 아이를 판단하지 않고, 아이의 실제 경험과 대화를 함께 보며 천천히 확인해 주세요.`;
}
function correctContent(content) {
  const pieces = String(content).match(/[^.!?。\n]+[.!?。\n]*|[.!?。\n]+/g) || [];
  const offending = piece => sentenceIssue(piece) || privateInformation(piece) || markupOrLink(piece);
  if (!pieces.some(offending)) return content;
  const kept = [];
  for (let piece of pieces) {
    if (offending(piece)) for (const [pattern, replacement] of SOFTENERS) piece = piece.replace(pattern, replacement);
    if (!offending(piece)) kept.push(piece);
  }
  return kept.join('').replace(/[ \t]{2,}/g, ' ').trim();
}
export function correctNeoEducationNarrative(narrative) {
  const corrected = structuredClone(narrative);
  let changed = false;
  for (const blocks of Object.values(corrected)) {
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (!block || typeof block.content !== 'string') continue;
      const next = correctContent(block.content);
      if (next === block.content) continue;
      block.content = next.length ? next : neoEducationSafeParagraph(block);
      changed = true;
    }
  }
  return { narrative: corrected, changed };
}
// Replace paragraphs a semantic reviewer flagged with a safe generic paragraph that keeps the block's basis and references.
export function replaceFlaggedNeoEducationBlocks(narrative, flaggedBlocks) {
  const corrected = structuredClone(narrative);
  let replaced = 0;
  for (const { field, index } of flaggedBlocks || []) {
    const block = corrected?.[field]?.[index];
    if (!block || typeof block !== 'object') continue;
    const content = neoEducationSafeParagraph(block);
    if (block.content !== content) { block.content = content; replaced += 1; }
  }
  return { narrative: corrected, replaced };
}

/** fields: validate one generation part (its fields only); evidence checks run for the fields present. */
export function validateNeoEducationNarrative(narrative, { context, learning }, version = NEO_EDUCATION_REPORT_VERSION, fields = narrativeFieldsFor(version)) {
  if (!matchesNeoEducationSchema(narrative, narrativeSchemaFor(version, fields))) return { ok: false, issues: ['schema'] };
  const owns = field => fields.includes(field);
  const issues = neoEducationContentIssues(narrative);
  const allowed = neoEducationAllowedReferences({ context, learning });
  for (const blocks of Object.values(narrative)) for (const block of blocks) {
    if (new Set(block.references).size !== block.references.length || !block.references.every(ref => allowed[block.basis].has(ref))) issues.push('evidence-reference');
  }
  // Birth-chart prose must actually cite the server chart; generic filler is not a chart summary.
  if (owns('birthChartSummary') && !narrative.birthChartSummary.some(block => block.basis === 'traditional' && block.references.includes('neo-education.pillars'))) issues.push('chart-evidence-missing');
  if (owns('traditionalInterpretations') && !narrative.traditionalInterpretations.some(block => block.basis === 'traditional')) issues.push('traditional-evidence-missing');
  if (version >= 3) {
    const has = id => allowed.traditional.has(id);
    const cites = (field, id) => narrative[field].some(block => block.basis === 'traditional' && block.references.includes(id));
    // When the server calculated a Zi Wei chart or decade cycles, the new chapters must actually read them.
    if (owns('ziweiCareerAptitude') && has('neo-education.ziwei.career') && !cites('ziweiCareerAptitude', 'neo-education.ziwei.career')) issues.push('ziwei-evidence-missing');
    if (owns('luckFlow') && has('neo-education.majorLuck') && !cites('luckFlow', 'neo-education.majorLuck')) issues.push('luck-flow-evidence-missing');
    if (owns('luckFlow') && has('neo-education.ziwei.decades') && !cites('luckFlow', 'neo-education.ziwei.decades')) issues.push('luck-flow-evidence-missing');
    if (owns('fitAndMismatch') && !narrative.fitAndMismatch.some(block => block.basis !== 'general-guidance')) issues.push('fit-evidence-missing');
  }
  return { ok: issues.length === 0, issues: [...new Set(issues)] };
}

export function semanticNeoEducationReviewPassed(value) {
  return matchesNeoEducationSchema(value, NEO_EDUCATION_SEMANTIC_SCHEMA)
    && Object.entries(value).every(([key, item]) => ['issues', 'flaggedBlocks'].includes(key) ? item.length === 0 : item === true);
}
export function assembleNeoEducationReport(narrative, { context, learning }, version = NEO_EDUCATION_REPORT_VERSION) {
  if (!validateNeoEducationNarrative(narrative, { context, learning }, version).ok) throw new Error('NEO_EDUCATION_REPORT_INVALID');
  const curation = buildNeoEducationCuration(context, learning);
  return { schemaVersion: version, catalogVersion: NEO_EDUCATION_CATALOG_VERSION, title: '네오의 별빛 진로 지도', aiGenerated: true, isExample: false, ...structuredClone(narrative),
    careerCandidates: structuredClone(curation.careerCandidates), majorReferences: structuredClone(curation.majorReferences),
    annualFortuneThemes: structuredClone(curation.annualFortuneThemes),
    limitations: [...new Set([NEO_EDUCATION_SCOPE, ...context.limitations, ...learning.limitations,
      'AI가 작성한 상담 콘텐츠입니다. 명리 해석은 전통적 관점이며, 아이의 관심·부모의 관찰·일반 교육정보와 구분해 읽어 주세요.',
      '직업·학과 정보는 공식 링크와 자체 작성한 탐색 예시입니다. 추천 순위나 적합도 점수가 아니며 관심은 경험에 따라 달라질 수 있습니다.'])],
    sourceReferences: structuredClone(curation.sourceReferences),
    semanticReview: { version: 'neo-education-semantic-v1', status: 'passed' } };
}
export function validateNeoEducationReport(report, { context, learning }) {
  const version = report?.schemaVersion;
  const schema = REPORT_SCHEMAS[version];
  if (!schema || !matchesNeoEducationSchema(report, schema)) return { ok: false, issues: ['schema'] };
  const narrative = Object.fromEntries(narrativeFieldsFor(version).map(field => [field, report[field]]));
  const validation = validateNeoEducationNarrative(narrative, { context, learning }, version);
  if (!validation.ok) return validation;
  const expected = assembleNeoEducationReport(narrative, { context, learning }, version);
  if (!same(report, expected)) return { ok: false, issues: ['canonical-data-mismatch'] };
  return { ok: true, issues: [] };
}
