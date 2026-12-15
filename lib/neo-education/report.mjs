import { NEO_EDUCATION_SCOPE } from './contract.mjs';
import { buildNeoEducationCuration } from './curation.mjs';
import { NEO_EDUCATION_CATALOG_VERSION } from './catalog.mjs';
import { BRAND_FACTS } from '../brand/brand-facts.mjs';
import { NEO_EDUCATION_QUESTIONS } from './intake.mjs';
import { classifyHedgeSentence, createHedgeScrubber, splitSentences as splitHedgeSentences } from '../consultation/hedge-scrub.mjs';

// v3 adds Zi Wei Dou Shu aptitude, decade-cycle flow and fit/mismatch chapters. Saved v2 reports stay readable.
// v4 (2026-12-15 counsellor voice, docs/context/consultation-voice.md): the same 11 narrative fields in seven thicker
// chapters (temperament first), a practice table and no limitations block. Saved v2·v3 reports keep their own chapters,
// schema and curation wording (version pin); only a new generation writes v4.
export const NEO_EDUCATION_REPORT_VERSION = 4;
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
// v4 display names: no internal status words ("평가 상태", "후보") in the result (docs/context/consultation-voice.md 6항).
// Saved v2·v3 reports keep the labels above.
export const NEO_EDUCATION_REFERENCE_LABELS_V4 = Object.freeze({ ...NEO_EDUCATION_REFERENCE_LABELS,
  'neo-education.fiveElements': '오행 분포', 'neo-education.strength': '신강·신약', 'neo-education.gyeokguk': '격국',
  'neo-education.yongshin': '힘이 되는 기운(용신)', 'neo-education.climate': '계절의 온도와 습도',
});
export const neoEducationReferenceLabels = version => (Number(version) >= 4 ? NEO_EDUCATION_REFERENCE_LABELS_V4 : NEO_EDUCATION_REFERENCE_LABELS);
// v4 chapters: still eleven (the effective policy text promises an 11장 report), reordered so the child's nature
// comes first — the saju chart, then the Zi Wei chart — before aptitude, learning, timing and the practice plan.
// role feeds the consultation voice sample (scripts/verify-consultation-voice.mjs: temperament first). The ids are the
// home shelf translation keys (home.consultationShelf.<id> in public/i18n), whose wording still fits each chapter.
export const NEO_EDUCATION_REPORT_CHAPTERS = Object.freeze([
  { id: 'starlight', title: '타고난 사주와 기질', role: 'temperament', fields: ['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations'] },
  { id: 'aptitude', title: '자미두수로 본 기질과 배움의 방식', role: 'temperament', fields: ['ziweiCareerAptitude'] },
  { id: 'talent', title: '타고난 적성', role: 'aptitude', fields: ['interestExploration'] },
  { id: 'future', title: '어울리는 분야와 전공', role: 'aptitude', fields: ['careerCandidates', 'majorReferences'] },
  { id: 'learning', title: '힘이 나는 공부 방식', role: 'learning', fields: ['learningApproaches'] },
  { id: 'environment', title: '잘 맞는 환경, 힘이 드는 환경', role: 'learning', fields: ['fitAndMismatch'] },
  { id: 'cycles', title: '대운으로 보는 성장의 흐름', role: 'timing', fields: ['luckFlow'] },
  { id: 'seasons', title: '해마다 달라지는 성장 과제', role: 'timing', fields: ['annualFortuneThemes'] },
  { id: 'parent', title: '부모님이 해 주실 일', role: 'practice', fields: ['parentingGuide'] },
  { id: 'roadmap', title: '성장 계획과 실천표', role: 'practice', fields: ['growthRoadmap', 'practice'] },
  { id: 'letter', title: '네오의 편지', role: 'closing', fields: ['letterFromNeo'] },
]);
/** Sub-heading of a field inside a v4 chapter that holds several (screen, PDF and golden markdown use the same names). */
export const NEO_EDUCATION_SECTION_TITLES = Object.freeze({
  birthChartSummary: '사주 원국으로 본 기질', traditionalInterpretations: '십성과 격국으로 본 강점과 보완할 점',
  growthRoadmap: '시기별 성장 계획',
});
// Saved v2·v3 reports keep their original eleven chapters.
export const NEO_EDUCATION_REPORT_CHAPTERS_V3 = Object.freeze([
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
export const neoEducationReportChapters = version => (Number(version) >= 4 ? NEO_EDUCATION_REPORT_CHAPTERS : NEO_EDUCATION_REPORT_CHAPTERS_V3);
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
// 🔴 5th live run (two parts): 8,005 chars. The 28-paragraph chart part averaged ~120 chars a paragraph while the
// 23-paragraph guidance part averaged ~200. 2026-12-12: the chart part is split again (three parts, minItems 17/19/23),
// the chart fields get more paragraphs and higher char targets (59 paragraphs, 11,800~15,000 chars in total).
// 🔴 6th live run: the chart part still averaged ~130 chars a paragraph (two sentences, no scene or practice). Its
// paragraph count stays (provider minItems 17) and the per-paragraph target rises to ~240~280 chars (four sentences).
// 2026-12-15 v4 (user: "하나의 주제마다 너무 글이 짧으니까 좀 더 길고 구체적으로"): 15,000~19,300 chars in total.
// 🔴 8th live run (v4 first cut, 3~6 paragraphs a field asking ~300~350 chars each): the model met the minimums
// exactly at ~230~270 chars a paragraph, 12,070 chars in 48 paragraphs, shorter than the 7th run (v3, 15,804 in 59).
// Paragraph count is the lever again: the long fields return to 7~8 paragraphs (61 in all, provider minItems
// 25 / 17 / 24 ≤ 31) and the per-paragraph ask follows the targets to ~230~280 chars.
export const NEO_EDUCATION_LENGTH_TARGETS = Object.freeze({
  masterIntroduction: { paragraphs: [4, 5], chars: [900, 1300] },
  birthChartSummary: { paragraphs: [7, 8], chars: [1700, 2100] },
  traditionalInterpretations: { paragraphs: [7, 8], chars: [1700, 2100] },
  learningApproaches: { paragraphs: [5, 6], chars: [1300, 1700] },
  interestExploration: { paragraphs: [7, 8], chars: [1700, 2100] },
  parentingGuide: { paragraphs: [5, 6], chars: [1300, 1700] },
  growthRoadmap: { paragraphs: [4, 5], chars: [1000, 1400] },
  letterFromNeo: { paragraphs: [3, 4], chars: [700, 1000] },
  ziweiCareerAptitude: { paragraphs: [7, 8], chars: [1700, 2100] },
  fitAndMismatch: { paragraphs: [5, 6], chars: [1300, 1700] },
  luckFlow: { paragraphs: [7, 8], chars: [1700, 2100] },
});
export const NEO_EDUCATION_PROVIDER_MIN_ITEMS_MAX = 31;
// Three provider calls run in parallel, one per group of chapters (v4): "chart" reads the saju and Zi Wei temperament
// (chapters 1·2), "aptitude" names the aptitude and the way the child learns (3·4), "guidance" reads the cycles and
// writes the parents' part, the practice table and the letter (5·6·7). Each is told what the others cover.
export const NEO_EDUCATION_GENERATION_PARTS = Object.freeze([
  Object.freeze({ id: 'chart', fields: Object.freeze(['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations', 'ziweiCareerAptitude']),
    covers: '한마디 핵심, 원국(기둥·일간·월령·오행 개수·통근)으로 본 기질, 십성·격국·강약·용신으로 본 강점과 보완할 점, 자미두수 명궁·관록궁·천이궁·복덕궁의 주성·사화·밝기' }),
  Object.freeze({ id: 'aptitude', fields: Object.freeze(['interestExploration', 'learningApproaches', 'fitAndMismatch']),
    covers: '타고난 적성의 이름과 근거, 이 아이에게 맞는 공부 방식, 힘이 나는 환경과 힘이 드는 환경' }),
  Object.freeze({ id: 'guidance', fields: Object.freeze(['luckFlow', 'parentingGuide', 'growthRoadmap', 'letterFromNeo']), practice: true,
    covers: '현재·다음 대운과 대한의 10년 흐름, 부모님의 대화·기대·휴식, 이번 주~올해 계획과 실천표, 네오의 편지' }),
]);
const ZIWEI = 'neo-education.ziwei.career', DECADES = 'neo-education.ziwei.decades', MAJOR = 'neo-education.majorLuck';
// v4 paragraph flow (2026-12-15 counsellor voice): evidence → what it says about this child, said plainly → a scene at
// home or school → what helps. A weakness is always followed by what helps ("이렇게 하면 도움이 돼요").
const STEPS = Object.freeze(['근거: 어떤 기둥·십성·별·응답인지 한 구절', '풀이: 그래서 이 아이가 어떤 아이인지 분명하게', '장면: 집·학교에서 이런 아이는 어떤 편인지 하나(본 것처럼 쓰지 않고 "~하는 편입니다")', '도움: 이렇게 하면 도움이 된다는 행동 하나']);
// Per-field role, the evidence IDs a paragraph may cite and the required paragraph flow (prompt-only; validators
// enforce basis/reference pairing and the evidence checks in validateNeoEducationNarrative).
// 🔴 6th live run: chapters 2 and 3 both explained the science interest and the deep exploration. notHere names the
// topics other fields own; each intake answer is read in depth in one field and only linked in one phrase elsewhere.
// 🔴 2026-12-15 user: "타고난 적성에 대해 딱 짚어줘야" — interestExploration names the aptitude from the chart first.
const PILLARS = 'neo-education.pillars', TEN_GODS = 'neo-education.tenGods', EDITORIAL = 'editorial-guidance';
export const NEO_EDUCATION_FIELD_PLAN = Object.freeze({
  masterIntroduction: { role: '첫마디: "한마디로 이 아이는 …"으로 시작해 일간·월령·격국·십성을 근거로 핵심 기질과 타고난 적성을 분명하게 짚기', cite: [PILLARS, 'neo-education.dayMaster',
    'neo-education.monthCommand', 'neo-education.gyeokguk', TEN_GODS], structure: ['한마디로 이런 아이', '그렇게 읽은 근거', '이 상담에서 함께 볼 것'],
    notHere: '기둥별 상세 풀이(birthChartSummary), 십성·격국 상세(traditionalInterpretations)' },
  birthChartSummary: { role: '원국의 기둥·일간·월령·오행 개수(0개 포함)·통근으로 본 타고난 기질과, 그 기질이 공부·생활에서 드러나는 모습', cite: [PILLARS, 'neo-education.dayMaster',
    'neo-education.monthCommand', 'neo-education.fiveElements', 'neo-education.hiddenStems', 'neo-education.rooting', 'neo-education.climate'], structure: STEPS,
    notHere: '십성·격국·강약 풀이(traditionalInterpretations), 근거 없이 장면만 담은 문단' },
  traditionalInterpretations: { role: '십성 분포·격국·강약·용신과 원국의 관계로 본 강점과 보완할 점. 보완할 점마다 이렇게 하면 도움이 된다는 행동을 바로 붙이기', cite: [TEN_GODS,
    'neo-education.tenGodsByPillar', 'neo-education.natalInteractions', 'neo-education.strength', 'neo-education.gyeokguk', 'neo-education.yongshin'], structure: STEPS,
    notHere: '적성 분야에 이름 붙이기(interestExploration), curation 문장 그대로 옮기기' },
  ziweiCareerAptitude: { role: '명궁 기질, 관록궁 배우고 일하는 방식, 천이궁 바깥 활동, 복덕궁 몰입을 주성·사화·밝기로 읽고, 사주 기질과 겹치거나 다른 점 짚기', cite: [ZIWEI, TEN_GODS], structure: STEPS,
    notHere: '아이 관심·부모 관찰의 재설명(적성·공부 장의 몫)' },
  interestExploration: { role: '타고난 적성을 2~3가지로 이름 붙여 딱 짚기: 십성·격국·일간·자미두수 관록궁 근거에 아이가 표현한 관심을 겹쳐, 어떤 일에서 힘이 나는 아이인지와 그 적성을 키우는 활동', cite: [TEN_GODS,
    'neo-education.gyeokguk', 'neo-education.dayMaster', ZIWEI, 'intake.childExpressions.interest', 'intake.childExpressions.explorationPreference', 'intake.parentConcerns.explorationGoal'], structure: STEPS,
    notHere: '배우는 방식·학습법(learningApproaches), 분야 카드 내용의 되풀이' },
  learningApproaches: { role: '이 아이에게 맞는 공부 방식: 부모가 관찰한 배움·집중 모습과 십성 기질을 겹쳐 실제 공부법(시간·순서·도구)으로', cite: ['intake.parentObservations.learningApproach',
    'intake.parentObservations.engagement', TEN_GODS, EDITORIAL], structure: STEPS,
    notHere: '관심 분야·적성(interestExploration), 환경 비교(fitAndMismatch)' },
  fitAndMismatch: { role: '힘이 나는 환경과 힘이 드는 환경. 힘이 드는 환경마다 이렇게 하면 도움이 된다는 조정 방법을 붙이기', cite: [TEN_GODS, 'neo-education.fiveElements',
    'intake.parentObservations.learningApproach', 'intake.parentObservations.engagement', 'intake.childExpressions.explorationPreference'], structure: STEPS,
    notHere: '학습법 자체(learningApproaches), 오행 개수의 재설명(한 구절만 인용)' },
  luckFlow: { role: '현재·다음 대운과 현재·다음 대한을 각각의 나이로 읽은 10년 단위 성장 과제, 바뀌는 무렵에 생기기 쉬운 어려움과 도움이 되는 준비', cite: [MAJOR, DECADES, 'neo-education.yearlyLuck'], structure: STEPS,
    notHere: '연도별 세운 과제(세운 표가 따로 있음), 학습법의 재설명' },
  parentingGuide: { role: '부모님이 해 주실 일: 부모가 원하는 도움·기대에 맞춘 대화법, 기대 조절, 휴식. 부모가 하기 쉬운 실수와 그 대신 하면 좋은 말', cite: ['intake.parentConcerns.supportNeed',
    'intake.parentConcerns.explorationGoal', 'intake.parentObservations.engagement', EDITORIAL], structure: STEPS,
    notHere: '학습법(learningApproaches)·적성 활동(interestExploration)·기간별 계획(growthRoadmap)' },
  growthRoadmap: { role: '이번 주·이번 달·이번 학기·올해의 계획을 세운 흐름과 이어서', cite: ['neo-education.yearlyLuck', 'neo-education.monthlyLuck', EDITORIAL], structure: STEPS,
    notHere: '대운·대한 설명(luckFlow), 대화법(parentingGuide)' },
  letterFromNeo: { role: '네오가 부모님께 건네는 마지막 편지: 이 아이를 믿어도 되는 이유와 다음 걸음', cite: [EDITORIAL, 'intake.childExpressions.interest'], structure: ['이 아이에게', '부모님께', '다음 걸음'],
    notHere: '앞 장 내용의 요약 반복' },
});
// Known live-run failures as format patterns (shown to the model and also used as copy sources: a sentence that
// reproduces one is removed). 🔴 6th live run: concrete good sentences were copied almost verbatim, so the good side
// now describes the pattern instead of giving a sentence to copy.
export const NEO_EDUCATION_PROMPT_EXAMPLES = Object.freeze([
  { failure: '대운에 대한 나이를 붙임(3차)', bad: '지금은 ○○ 대운(4~13세) 시기입니다.',
    good: '[형식] 대운은 factLabels.daewoon의 name(ageRange), 대한은 factLabels.daehan의 palace 대한(N~M세, 세는 나이)로, 두 체계를 서로 다른 문장에서 각각 씁니다.' },
  { failure: '0개인 오행이 있는데 고루 있다고 씀(3차)', bad: '다섯 오행이 고루 어우러진 사주입니다.',
    good: '[형식] factLabels.fiveElements.counts의 숫자를 0개까지 그대로 밝히고, missing이 있으면 dominant 기운이 두드러진 구조라고 씁니다.' },
  { failure: '0개를 부정함(6차)', bad: '○ 기운이 0개라는 것은 ○ 기운의 부재나 부족함을 뜻하는 것이 아닙니다.',
    good: '[형식] 0개는 그 오행 글자가 겉에 없다는 사실로 그대로 쓰고, 그 기운을 채워 주는 경험과 습관을 붙입니다.' },
  { failure: '어두운(불·함) 별을 칭찬함(3차)', bad: '명궁의 ○○(밝기 불)과 △△이 조화롭게 빛납니다.',
    good: '[형식] 별마다 factLabels.ziweiStars의 brightness와 reading을 짝지어 쓰고, dim인 별은 경험을 쌓으며 천천히 드러나는 쪽으로 풀이합니다.' },
  { failure: '한두 문장짜리 문단(3·6차)', bad: '아이는 실험을 좋아합니다. 실험을 많이 하게 해 주세요.',
    good: '[형식] 근거(어떤 기둥·응답인지 한 구절) → 풀이(그래서 어떤 아이인지) → 장면(집·학교의 구체적 모습 하나) → 도움(이번 주에 해 볼 일 하나)을 4문장 이상으로 씁니다.' },
  { failure: '부모가 답하지 않은 장면을 본 것처럼 씀(8차)', bad: '주말마다 ○○을 일지에 기록하는 활동을 스스로 해내곤 합니다.',
    good: '[형식] 부모가 고른 관찰 응답만 관찰로 쓰고, 그 밖의 장면은 "~하는 편입니다"처럼 타고난 경향으로 분명하게 씁니다.' },
  { failure: '부모 관찰을 아이 표현으로 씀(6차)', bad: '[아이가 표현한 관심 문단] 아이는 손으로 만지며 배우는 방식을 좋아합니다(부모가 관찰한 응답).',
    good: '[형식] child-observation 문단은 answers.childStated 응답만, parent-observation 문단은 answers.parentObserved 응답만 풀이합니다.' },
  { failure: '면책·유보 문장(2026-12-15 사용자 지적)', bad: '명리는 아이를 단정하는 도구가 아니라 은유적 지표일 뿐이며 참고로만 보아야 합니다.',
    good: '[형식] 근거를 대고 기질과 적성을 분명하게 말합니다. 단서·한계·참고용이라는 말은 결과에 붙이지 않습니다.' },
  { failure: '템플릿 코칭 문장(2026-12-15 사용자 지적)', bad: '떠오른 생각에 근거를 붙여 서로 다른 방식으로 표현해 보세요.',
    good: '[형식] 무엇을 잘하는 아이인지 적성에 이름을 붙이고, 그 근거(기둥·십성·별), 집에서 보이는 장면, 그 적성을 키우는 구체적 활동을 이어 씁니다.' },
  { failure: '진단·단정', bad: '이 아이는 집중력이 뛰어난 영재형이라 반드시 이공계에서 성공합니다.',
    good: '[형식] 기질과 적성은 근거와 함께 분명하게 말하되, 지능·진단·성적·합격 같은 결과는 말하지 않습니다.' },
]);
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
export const NEO_EDUCATION_TARGET_CHARS = Object.freeze([15000, 19300]);
// Below this (≤80% of the target floor) a non-final attempt asks for one longer rewrite; the final attempt is still
// delivered and only records the shortfall, because no result is worse than a short one (repo rule 17).
export const NEO_EDUCATION_ACCEPT_FLOOR_CHARS = 11000;
export const neoEducationNarrativeChars = narrative => Object.values(narrative || {})
  .flatMap(blocks => Array.isArray(blocks) ? blocks : []).reduce((sum, block) => sum + (typeof block?.content === 'string' ? block.content.trim().length : 0), 0);
export const neoEducationGenerationPart = id => NEO_EDUCATION_GENERATION_PARTS.find(part => part.id === id);
const targetLower = fields => fields.reduce((sum, field) => sum + NEO_EDUCATION_LENGTH_TARGETS[field].chars[0], 0);
/** Each part's share of the acceptance floor, proportional to its target lower bound (the shares sum to the floor). */
export function neoEducationPartFloorChars(id) {
  const all = targetLower(NEO_EDUCATION_NARRATIVE_FIELDS);
  return Math.floor(NEO_EDUCATION_ACCEPT_FLOOR_CHARS * targetLower(neoEducationGenerationPart(id).fields) / all);
}
// ── v4 practice table (written by the part with practice: true) ──
// improvements: 보완할 점(label) → 이렇게 하면 도움이 돼요(help) + 근거(why). actionPlan: 시기(period) → 실천(action) + 이유(why).
// Drawn as tables by components/fortune/ActionPlanBlock (screen) and lib/pdf/action-plan (PDF). There are no score bars:
// a child is never scored (safety line), so improvements are drawn as a table, not as bars.
const PRACTICE_KEYS = Object.freeze({ improvements: Object.freeze(['label', 'help', 'why']), actionPlan: Object.freeze(['period', 'action', 'why']) });
export const NEO_EDUCATION_PRACTICE_LIMITS = Object.freeze({ improvements: 4, actionPlan: 6 });
// Provider minItems (2 + 3) count toward the part's ≤ 31 total.
export const NEO_EDUCATION_PRACTICE_MIN_ITEMS = Object.freeze({ improvements: 2, actionPlan: 3 });
const optionalString = { type: 'string', maxLength: 5000 };
export const NEO_EDUCATION_PRACTICE_SCHEMA = objectOf(Object.fromEntries(Object.entries(PRACTICE_KEYS).map(([list, keys]) =>
  [list, arrayOf(objectOf(Object.fromEntries(keys.map((key, index) => [key, index < 2 ? string : optionalString]))), 0, NEO_EDUCATION_PRACTICE_LIMITS[list])])));
const providerNarrative = providerBoundSchema(NEO_EDUCATION_NARRATIVE_SCHEMA);
const providerPractice = providerBoundSchema(NEO_EDUCATION_PRACTICE_SCHEMA);
/**
 * Provider-bound schema for one part: only that part's fields, shape and enums, plus per-field minItems.
 * simplified (schema-rejection fallback) drops the minItems too; the prompt targets and local correction remain.
 */
export function neoEducationProviderPartSchema(id, context, { simplified = false } = {}) {
  const part = neoEducationGenerationPart(id);
  const fields = part.fields;
  const properties = Object.fromEntries(fields.map(field => {
    const schema = structuredClone(providerNarrative.properties[field]);
    if (!simplified) schema.minItems = neoEducationFieldParagraphMinimum(field, context);
    return [field, schema];
  }));
  if (!part.practice) return { ...providerNarrative, required: [...fields], properties };
  const practice = structuredClone(providerPractice);
  if (!simplified) for (const [list, min] of Object.entries(NEO_EDUCATION_PRACTICE_MIN_ITEMS)) practice.properties[list].minItems = min;
  return { ...providerNarrative, required: [...fields, 'practice'], properties: { ...properties, practice } };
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
// 2. general-guidance is never upgraded here: it always ends with exactly ['editorial-guidance'] (only concrete engine
//    values in the text promote it later, see correctNeoEducationBasisLabels).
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
  markNext(daewoon);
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
  markNext(daehan);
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
  // Natal 사화 in the four career palaces ("화과:태음" → { palace: '명궁', kind: '화과', star: '태음' }).
  const ziweiTransformations = (Array.isArray(career?.palaces) ? career.palaces : []).flatMap(item => typeof item?.palace !== 'string' ? []
    : (Array.isArray(item.transformations) ? item.transformations : []).map(entry => /^(화록|화권|화과|화기):([가-힣]{2,3})$/.exec(String(entry)))
      .filter(Boolean).map(([, kind, star]) => ({ palace: item.palace, kind, star, meaning: TRANSFORMATION_KO[kind] })));
  return { daewoon, daehan, fiveElements, ziweiStars, ziweiTransformations };
}
// 🔴 5th live run: the next 대한 (부부궁) and the natal 사화 (화과:태음, 화권:거문) were never mentioned although both
// were in the facts. They are now required mentions: the prompt lists them per field (mustMention) and a field that
// still misses one gets a short sentence built only from these labels (never rejected for it).
const TRANSFORMATION_KO = Object.freeze({ 화록: '즐거움과 기회가 자연스럽게 모이는 쪽', 화권: '스스로 맡아 이끌고 다루는 힘이 붙는 쪽',
  화과: '배운 것을 차분히 정리해 드러내고 인정받는 쪽', 화기: '마음이 오래 머물러 더 신경 쓰이는 쪽' });
function markNext(cycles) {
  const index = cycles.findIndex(cycle => cycle.current);
  cycles.forEach((cycle, i) => { cycle.next = index >= 0 && i === index + 1; });
}
const batchim = word => /[가-힣]$/.test(word) && (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;
const subjectOf = word => `${word}${batchim(word) ? '이' : '가'}`;
const splitSentences = text => String(text).match(/[^.!?。\n]+[.!?。\n]*|[.!?。\n]+/g) || [];
const mentionedIn = (text, terms) => splitSentences(text).some(sentence => terms.every(term => term.test(sentence)));
const termOf = word => new RegExp(word.split(/\s+/).map(escapeRegExp).join('\\s*'));
/** Facts each field must mention, with the deterministic sentence appended when a field still misses one. */
export function neoEducationRequiredFacts(context) {
  const labels = neoEducationFactLabels(context);
  const has = id => Array.isArray(context?.facts) && context.facts.some(fact => fact.id === id);
  const luck = [], ziwei = [];
  if (has(MAJOR)) {
    const current = labels.daewoon.find(cycle => cycle.current), next = labels.daewoon.find(cycle => cycle.next);
    if (current) luck.push({ key: 'daewoon-current', reference: MAJOR, mention: `${current.name}(${current.ageRange}) — 지금`,
      terms: [termOf(current.name)], sentence: `지금은 사주로 ${current.name}(${current.ageRange}) 시기입니다.` });
    if (next) luck.push({ key: 'daewoon-next', reference: MAJOR, mention: `${next.name}(${next.ageRange}) — 다음`,
      terms: [termOf(next.name)], sentence: `그다음 사주의 흐름은 ${next.name}(${next.ageRange})로 이어집니다.` });
  }
  if (has(DECADES)) {
    const current = labels.daehan.find(decade => decade.current), next = labels.daehan.find(decade => decade.next);
    if (current) luck.push({ key: 'daehan-current', reference: DECADES, mention: `${current.palace} 대한(${current.range[0]}~${current.range[1]}세, 세는 나이) — 지금`,
      terms: [termOf(current.palace), /대한/], sentence: `자미두수로는 지금 ${current.palace} 대한(${current.range[0]}~${current.range[1]}세, 세는 나이)의 흐름에 있습니다.` });
    if (next) luck.push({ key: 'daehan-next', reference: DECADES, mention: `${next.palace} 대한(${next.range[0]}~${next.range[1]}세, 세는 나이) — 다음`,
      terms: [termOf(next.palace), /대한/], sentence: `자미두수의 다음 대한은 ${next.palace} 대한(${next.range[0]}~${next.range[1]}세, 세는 나이)이라, 지금의 대한이 끝난 뒤 이어지는 10년의 준비 과제로 함께 살펴봅니다.` });
  }
  if (has(ZIWEI)) for (const item of labels.ziweiTransformations) ziwei.push({ key: `transformation-${item.kind}-${item.star}`, reference: ZIWEI,
    mention: `${item.palace} ${item.star}의 ${item.kind}(사화)`, terms: [termOf(item.kind), termOf(item.star)],
    clause: `${item.palace}의 ${item.star}에 ${subjectOf(item.kind)}`, gloss: `${item.kind}${topic(item.kind)} ${item.meaning}`,
    sentence: `자미두수 사화로 보면 ${item.palace}의 ${item.star}에 ${subjectOf(item.kind)} 붙어 있어, ${item.kind}${topic(item.kind)} ${item.meaning}으로 읽습니다.` });
  return Object.fromEntries([['luckFlow', luck], ['ziweiCareerAptitude', ziwei]].filter(([, facts]) => facts.length));
}
/**
 * Appends the deterministic sentence for every required fact a field still misses (repo rule 17: correct, don't reject).
 * The sentence goes to the last traditional paragraph citing that fact, or a new traditional paragraph when none does.
 */
export function ensureNeoEducationRequiredFacts(narrative, { context }) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  const corrected = structuredClone(narrative);
  let changed = false;
  for (const [field, facts] of Object.entries(neoEducationRequiredFacts(context))) {
    const blocks = corrected[field];
    if (!Array.isArray(blocks) || !blocks.every(block => block && typeof block.content === 'string')) continue;
    const text = blocks.map(block => block.content).join('\n');
    const missing = facts.filter(fact => !mentionedIn(text, fact.terms));
    for (const reference of [...new Set(missing.map(fact => fact.reference))]) {
      const group = missing.filter(fact => fact.reference === reference);
      // Several missing 사화 become one sentence instead of repeating the same opening.
      const addition = group.length > 1 && group.every(fact => fact.clause)
        ? `자미두수 사화로 보면 ${group.map(fact => fact.clause).join(', ')} 붙어 있어, ${group.map(fact => fact.gloss).join(', ')}으로 읽습니다.`
        : group.map(fact => fact.sentence).join(' ');
      const target = blocks.findLast(block => block.basis === 'traditional' && Array.isArray(block.references) && block.references.includes(reference));
      if (target && target.content.length + addition.length + 1 <= BLOCK_CONTENT_MAX) target.content = `${target.content.trim()} ${addition}`;
      else if (blocks.length < BLOCKS_PER_FIELD_MAX) blocks.push({ basis: 'traditional', content: addition, references: [reference] });
      else continue;
      changed = true;
    }
  }
  return { narrative: changed ? corrected : narrative, changed };
}
// ── Basis label: '전통 명리학적 해석' only for paragraphs that actually read a cited fact ──
// 🔴 5th live run: introduction, home/school scenes and practice paragraphs were labelled traditional (cited
// neo-education.pillars / tenGods / ziwei.career / yearlyLuck) without reading any chart fact, so the customer saw
// '전통 명리학적 해석' over general guidance. A traditional paragraph whose text names none of its cited facts' terms is
// downgraded to general-guidance (claims less, never more), unless that would break a required-evidence check.
const ZIWEI_STARS = '자미|천기|태양|무곡|천동|염정|천부|태음|탐랑|거문|천상|천량|칠살|파군|문창|문곡|좌보|우필|천괴|천월|경양|타라|화성|영성|지공|지겁|녹존|천마|천요';
const FACT_TERMS = Object.freeze({
  'neo-education.pillars': /기둥|원국|사주|명식|간지|[연년월일시]주(?!일)|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/,
  'neo-education.dayMaster': /일간|일주(?!일)|[甲乙丙丁戊己庚辛壬癸]|(?:갑|을|병|정|무|기|경|신|임|계)(?:목|화|토|금|수)/,
  'neo-education.monthCommand': /월령|월지|계절|태어난\s*달|[子丑寅卯辰巳午未申酉戌亥]월/,
  'neo-education.fiveElements': /오행|[목화토금수木火土金水]\s*(?:\d|기운)|0개/,
  'neo-education.hiddenStems': /지장간|숨은\s*기운|숨어\s*있는|속에\s*숨/,
  'neo-education.tenGods': /십성|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|식상|재성|관성|인성/,
  'neo-education.tenGodsByPillar': /십성|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|식상|재성|관성|인성/,
  // 🔴 7th live run: a paragraph reading the structural candidates (관인상생·상관패인 후보/보류) cited natalInteractions
  // and was demoted; the screened structure names count as reading it.
  'neo-education.natalInteractions': /상호작용|원국의\s*관계|천간합|육합|삼합|방합|관인상생|살인상생|식신제살|상관패인|식상생재|재생관|재극인|(?:자|축|인|묘|진|사|오|미|신|유|술|해){2}(?:합|충|형|파|해)(?![가-힣])/,
  'neo-education.rooting': /통근|뿌리/,
  'neo-education.strength': /강약|신강|신약/,
  'neo-education.climate': /조후|건조|습도|습한|온도|한난|계절/,
  'neo-education.gyeokguk': /격국|(?:정관|편관|정재|편재|식신|상관|정인|편인|건록|양인)격/,
  'neo-education.yongshin': /용신|희신|기신/,
  'neo-education.majorLuck': /대운/,
  'neo-education.yearlyLuck': /세운|\d{4}년|(?:갑|을|병|정|무|기|경|신|임|계)(?:자|축|인|묘|진|사|오|미|신|유|술|해)년/,
  'neo-education.monthlyLuck': /월운|\d{1,2}월/,
  'neo-education.ziwei.career': new RegExp(`자미두수|명궁|관록궁|천이궁|복덕궁|사화|화록|화권|화과|화기|주성|${ZIWEI_STARS}`),
  'neo-education.ziwei.decades': /대한|자미두수/,
});
const readsCitedFact = block => block.references.some(ref => !FACT_TERMS[ref] || FACT_TERMS[ref].test(block.content));
// 🔴 6th live run (reverse case): paragraphs reading 복덕궁 천기·거문, "토 3개 … 목은 0개" and "기미 대운(만 4~13세)" were
// labelled general guidance. A general-guidance paragraph is promoted to traditional only by concrete engine values
// that each map to exactly one fact ID (a named 대운/대한, a career-palace star next to its palace or 밝기, an element
// count, a stem-branch pair, 신강/신약, a named 격, a named 합·충, a dated 세운). Category words alone (대운, 자미두수,
// 십성, 오행) never promote, and the paragraph must still pass every evidence check.
const STEM_BRANCH = /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/;
function promotableFactIds(content, labels, factIds) {
  const sentences = splitSentences(content);
  const ids = [];
  const add = (id, hit) => { if (hit && factIds.has(id) && !ids.includes(id)) ids.push(id); };
  add('neo-education.pillars', STEM_BRANCH.test(content));
  // At least two element counts ("토 3개, 금 3개"), so a stray "과제 수 3개" never promotes.
  add('neo-education.fiveElements', (content.match(/(?<![가-힣])[목화토금수]\s*(?:기운)?\s*(?:은|는|이|가)?\s*\d\s*개/g) || []).length >= 2);
  add('neo-education.strength', /신강|신약/.test(content));
  add('neo-education.gyeokguk', /(?:정관|편관|정재|편재|식신|상관|정인|편인|건록|양인)격(?![가-힣])/.test(content));
  add('neo-education.natalInteractions', /(?:자|축|인|묘|진|사|오|미|신|유|술|해){2}(?:합|충|형|파)(?![가-힣])/.test(content));
  add(MAJOR, labels.daewoon.some(cycle => termOf(cycle.name).test(content)));
  add(DECADES, labels.daehan.some(decade => termOf(decade.name).test(content)));
  add(ZIWEI, sentences.some(sentence => labels.ziweiStars.some(star => sentence.includes(star.star)
    && (sentence.includes(star.palace) || /밝기/.test(sentence)))));
  add('neo-education.yearlyLuck', /\d{4}년\s*\((?:갑|을|병|정|무|기|경|신|임|계)(?:자|축|인|묘|진|사|오|미|신|유|술|해)년\)/.test(content));
  return ids.slice(0, 4);
}
export function correctNeoEducationBasisLabels(narrative, prepared) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  let current = narrative;
  let changed = false;
  const labels = neoEducationFactLabels(prepared.context);
  const factIds = new Set((prepared.context?.facts || []).map(fact => fact.id));
  for (const [field, blocks] of Object.entries(narrative)) {
    if (!Array.isArray(blocks)) continue;
    blocks.forEach((block, index) => {
      if (block?.basis !== 'general-guidance' || typeof block.content !== 'string') return;
      const references = promotableFactIds(block.content, labels, factIds);
      if (!references.length) return;
      const next = structuredClone(current);
      next[field][index] = { ...next[field][index], basis: 'traditional', references };
      if (!validateNeoEducationNarrative(next, prepared, undefined, Object.keys(next)).ok) return;
      current = next; changed = true;
    });
  }
  for (const [field, blocks] of Object.entries(narrative)) {
    if (!Array.isArray(blocks)) continue;
    blocks.forEach((block, index) => {
      if (block?.basis !== 'traditional' || typeof block.content !== 'string' || !Array.isArray(block.references) || readsCitedFact(block)) return;
      const next = structuredClone(current);
      next[field][index] = { ...next[field][index], basis: 'general-guidance', references: ['editorial-guidance'] };
      // Never trade a label fix for a failed report: keep the paragraph when a required-evidence check needs it.
      if (!validateNeoEducationNarrative(next, prepared, undefined, Object.keys(next)).ok) return;
      current = next; changed = true;
    });
  }
  return { narrative: current, changed };
}
// ── Copied and repeated sentences ──
// 🔴 6th live run: ch.2 ended with the curation caution ("십성이 함께 있다는 사실과 구조의 성립은 다릅니다. 후보는 …"),
// ch.2 opened with the prompt's paragraph example almost verbatim, and ch.10 repeated ch.7's 대운·대한 sentence.
// Sentences are compared by Hangul/Hanja/digit 3-gram containment (measured on that run: copies 0.68~1.00, the
// closest legitimate sentences ≤ 0.49). A copied sentence (prompt example, curation, interpretation rules) or a
// sentence repeating an earlier paragraph is dropped when the paragraph still stands (≥ 2 sentences and ≥ half its
// length). A copy that cannot be dropped is returned as unresolved: an earlier attempt rewrites that part, the final
// attempt removes the paragraph when the field keeps another one and every check still passes (never rejects).
export const NEO_EDUCATION_COPY_THRESHOLD = 0.6;
const COPY_MIN_CHARS = 12;
const copyKey = sentence => String(sentence).replace(/[^가-힣一-龥0-9]/g, '');
function trigrams(sentence) {
  const key = copyKey(sentence);
  const grams = new Set();
  for (let i = 0; i + 3 <= key.length; i += 1) grams.add(key.slice(i, i + 3));
  return grams;
}
const containment = (grams, other) => { let shared = 0; for (const gram of grams) if (other.has(gram)) shared += 1; return grams.size ? shared / grams.size : 0; };
const stringsOf = value => typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(stringsOf)
  : value && typeof value === 'object' ? Object.values(value).flatMap(stringsOf) : [];
export function neoEducationCopySources(prepared) {
  const curation = prepared?.curation || (prepared?.context && prepared?.learning ? buildNeoEducationCuration(prepared.context, prepared.learning) : null);
  return [...stringsOf(NEO_EDUCATION_PROMPT_EXAMPLES), ...stringsOf(curation), ...stringsOf(prepared?.context?.interpretationRules)]
    .flatMap(splitSentences).filter(sentence => copyKey(sentence).length >= COPY_MIN_CHARS).map(trigrams);
}
const FIELD_ORDER = NEO_EDUCATION_REPORT_CHAPTERS.flatMap(chapter => chapter.fields).filter(field => NEO_EDUCATION_NARRATIVE_FIELDS.includes(field));
const fieldsInOrder = narrative => [...FIELD_ORDER.filter(field => Object.hasOwn(narrative, field)), ...Object.keys(narrative).filter(field => !FIELD_ORDER.includes(field))];
const sentenceChars = pieces => pieces.reduce((sum, piece) => sum + piece.trim().length, 0);
const stillStands = (kept, pieces) => kept.filter(piece => copyKey(piece).length).length >= 2 && sentenceChars(kept) >= sentenceChars(pieces) / 2;
const joinSentences = pieces => pieces.join('').replace(/[ \t]{2,}/g, ' ').trim();
export function correctNeoEducationCopies(narrative, prepared, { removeUnresolved = false } = {}) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, kinds: [], unresolved: [] };
  const sources = neoEducationCopySources(prepared);
  let corrected = structuredClone(narrative);
  const kinds = new Set();
  let unresolved = [];
  const seen = [];
  for (const field of fieldsInOrder(corrected)) {
    const blocks = corrected[field];
    if (!Array.isArray(blocks)) continue;
    blocks.forEach((block, index) => {
      if (!block || typeof block.content !== 'string') return;
      const pieces = splitSentences(block.content);
      const marks = pieces.map(piece => {
        if (copyKey(piece).length < COPY_MIN_CHARS) return null;
        const grams = trigrams(piece);
        if (sources.some(source => containment(grams, source) >= NEO_EDUCATION_COPY_THRESHOLD)) return 'copy';
        return seen.some(item => containment(grams, item) >= NEO_EDUCATION_COPY_THRESHOLD) ? 'repeat' : null;
      });
      // A short follow-up sentence ("두 흐름은 따로 읽습니다.") goes with the dropped sentence it continues.
      marks.forEach((mark, i) => { if (!mark && i && marks[i - 1] && copyKey(pieces[i]).length < COPY_MIN_CHARS) marks[i] = marks[i - 1]; });
      if (marks.some(Boolean)) {
        const kept = pieces.filter((_, i) => !marks[i]);
        if (stillStands(kept, pieces)) {
          block.content = joinSentences(kept);
          if (marks.includes('copy')) kinds.add('copy-removed');
          if (marks.includes('repeat')) kinds.add('repetition-removed');
        } else if (marks.includes('copy')) unresolved.push({ field, index });
      }
      for (const piece of splitSentences(block.content)) if (copyKey(piece).length >= COPY_MIN_CHARS) seen.push(trigrams(piece));
    });
  }
  if (removeUnresolved && unresolved.length) {
    const remaining = [];
    for (const item of [...unresolved].reverse()) {
      if (corrected[item.field].length < 2) { remaining.push(item); continue; }
      const next = structuredClone(corrected);
      next[item.field].splice(item.index, 1);
      if (!validateNeoEducationNarrative(next, prepared, undefined, Object.keys(next)).ok) { remaining.push(item); continue; }
      corrected = next; kinds.add('copy-removed');
    }
    unresolved = remaining.reverse();
  }
  return { narrative: kinds.size ? corrected : narrative, kinds: [...kinds], unresolved };
}
// ── Child-stated vs parent-observed ──
// 🔴 6th live run: a '아이가 표현한 관심사' paragraph said the child prefers "손으로 만지고 눈으로 확인하며" learning, which
// was the parent's observation (직접 해 보며 익혀요). In child-observation paragraphs, a descriptive sentence carrying an
// unambiguous cue of a selected parent-observed answer (and no cue of a selected child answer, no 부모 attribution) is
// dropped when the paragraph still stands. Suggestions ("~해 보세요") and the letter keep their wording.
export const PARENT_OBSERVED_CUES = Object.freeze({ 'hands-on': /손으로|손을\s*움직|만지(?:고|며|는|면|기)|만져|직접\s*(?:해\s*보|만들어\s*보|조작)|조작하(?:며|고|는)/,
  reading: /읽거나\s*들|읽고\s*들으|들으며\s*익|읽으며\s*익/, discussion: /대화하며\s*생각|말로\s*풀어\s*생각/, 'watch-first': /먼저\s*(?:관찰|지켜보)/,
  'deep-focus': /몰입|파고들|파고드/, variety: /여러\s*활동을?\s*(?:바꿔|오가)/, 'with-others': /함께할\s*때\s*(?:더\s*)?참여/, 'own-pace': /자기\s*속도|자신의\s*속도/ });
const CHILD_STATED_CUES = Object.freeze({ 'go-deeper': /깊게|깊이|더\s*하고\s*싶|좋아하는\s*(?:것|주제|분야)을?\s*더/, 'try-new': /새로운\s*것을?\s*(?:해|시도)/,
  together: /함께\s*하고\s*싶|누군가와/, 'take-time': /천천히\s*생각/, making: /만들/, movement: /움직|운동/ });
const suggestion = /(?:세요|십시오|봅시다|권합니다|드립니다)[.!?。]?\s*$/;
export function separateNeoEducationObservations(narrative, { learning }) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  const cues = (source, table) => (learning?.evidence || []).filter(item => item.source === source).map(item => table[item.value]).filter(Boolean);
  const parent = cues('parent-observation', PARENT_OBSERVED_CUES), child = cues('child-expression', CHILD_STATED_CUES);
  if (!parent.length) return { narrative, changed: false };
  const corrected = structuredClone(narrative);
  let changed = false;
  for (const [field, blocks] of Object.entries(corrected)) {
    if (field === 'letterFromNeo' || !Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (block?.basis !== 'child-observation' || typeof block.content !== 'string') continue;
      const pieces = splitSentences(block.content);
      const mixed = pieces.map(piece => !/부모/.test(piece) && !suggestion.test(piece.trim())
        && parent.some(cue => cue.test(piece)) && !child.some(cue => cue.test(piece)));
      if (!mixed.some(Boolean)) continue;
      const kept = pieces.filter((_, i) => !mixed[i]);
      if (!stillStands(kept, pieces)) continue;
      block.content = joinSentences(kept); changed = true;
    }
  }
  return { narrative: changed ? corrected : narrative, changed };
}
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Range right after a named cycle, without crossing another 대운/대한 or a sentence end. Years (2018~2027년) never match.
const rangeAfter = name => new RegExp(`(${name.split(/\s+/).map(escapeRegExp).join('\\s*')}(?:(?!대운|대한)[^.!?\\n]){0,24}?)`
  + '(만\\s*)?(?<!\\d)(\\d{1,3})\\s*세?\\s*[~\\-–～]\\s*(\\d{1,3})(?!\\d)(?!\\s*년)\\s*세?', 'g');
const balanceClaim = /골고루|고루|고르게|두루\s*갖|균형\s*(?:있|잡|을\s*이루|이\s*잡|이\s*좋|롭)/;
const balanceNegated = /아니|않|없|부족|치우|빠져|비어|라기보다/;
// 🔴 6th live run: "목 기운이 0개라는 것은 … 부재나 부족함을 뜻하는 것이 아니라" — a zero count is exactly an absence.
// A sentence that denies the absence (or, next to "0개", the shortage) is replaced by a neutral engine sentence.
// "없다는 것은 부족함이나 한계가 아니라" (absence is not a flaw) is not a contradiction and stays.
// 🔴 8th live run: "0개라는 것은 … 부족함이나 한계를 의미하지는 않습니다" and "0개로 부재하지만, 이는 부족함이 아니라 …".
const zeroDenied = /0\s*개[^.!?\n]*(?:부족|결핍|부재|한계|단점|약점|결함)(?:(?!지만)[^.!?\n]){0,20}?(?:(?:뜻|의미|말)하지(?:는|도)?\s*않|(?:이|가|은|는)\s*아니)|(?:부재|결핍|없음)[^.!?\n]{0,14}?(?:을|를|이|가)?\s*(?:뜻하는|의미하는|말하는)\s*(?:것이|게|건)\s*아니|(?:부재|없음)(?:가|이)\s*아니|0\s*개[^.!?\n]*부족(?:함)?(?:을|를)?\s*(?:뜻하는|의미하는|말하는)\s*(?:것이|게|건)\s*아니/;
export function neoEducationZeroElementSentence(fiveElements) {
  const missing = fiveElements.missing.join('·');
  return `${missing} 기운이 0개라는 것은 겉에 드러난 글자에 ${subjectOf(missing)} 없다는 뜻이고, 그만큼 ${fiveElements.dominant.join('·')} 기운이 상대적으로 두드러진 구조로 읽습니다.`;
}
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
// 🔴 5th live run: "복덕궁에는 천기와 거문이 묘와 왕의 밝기로" — the engine has 천기 '왕', 거문 '묘' (swapped).
// A brightness grade is read only where it is unmistakably a grade (quoted, in parentheses, next to 밝기, listed with
// another grade, or "별은 불이고"), so ordinary words (묘사·평소·함께·불안·왕성) never match. A run of listed grades
// ("묘와 왕") pairs in order with the same number of stars named right before it; a single grade pairs with the
// nearest star before it. A wrong grade is replaced with the engine grade and the particle after it is re-attached.
// Same pattern as worker/lib/fusion-council-quality.js FUSION_TYPO_FIXES; only unambiguous misspellings.
// 🔴 6th live run: "(14~23세(세는 나이))" (nested label copied from the prompt) and "집 주변 공이나 산책로".
export const NEO_EDUCATION_TYPO_FIXES = Object.freeze([[/나아와(?=[\s,.!?]|[가-힣])/g, '나아가'],
  [/\((\d{1,3}\s*~\s*\d{1,3}세)\s*\(세는\s*나이\)\)/g, '($1, 세는 나이)'], [/((?:집|동네)\s*(?:주변|근처|앞)의?\s*)공(?=이나|과\s|이\s|에서)/g, '$1공원'],
  [/(?<![가-힣])가듬(?=[가-힣])/g, '가다듬'], [/과부화/g, '과부하'],
  // 🔴 6th live run: "주입받는 환경보다 큰 에너지를 아껴줍니다" (awkward collocation).
  [/(?:큰|많은)\s*에너지를\s*아껴\s*줍니다/g, '에너지를 훨씬 덜 쓰게 합니다'],
  // 🔴 8th live run: the letter called the child "우리 꿀꿀이 친구", a nickname built from the service name (꿀꿀 운세 stays).
  [/(?:우리\s*)?꿀꿀이(?:\s*(?:친구|아이|어린이|꼬마))?/g, '우리 아이']]);
const GRADES = '묘왕득리평불함';
const OPEN = `'‘’"“”(（`, CLOSE = `'‘’"“”)）`;
const PARTICLE_AFTER = /^(?:와|과|의|이|가|은|는|으로|로|을|를|도|입니다|예요)/;
function gradeTokens(sentence, starNames) {
  const tokens = [];
  for (let i = 0; i < sentence.length; i += 1) {
    if (!GRADES.includes(sentence[i]) || /[가-힣]/.test(sentence[i - 1] || '')) continue;
    const after = sentence.slice(i + 1), before = sentence.slice(Math.max(0, i - 14), i);
    if (/^[가-힣]/.test(after) && !PARTICLE_AFTER.test(after)) continue;
    const quoted = OPEN.includes(sentence[i - 1] || '\0') || CLOSE.includes(after[0] || '\0');
    const brightness = /^\s*(?:의\s*)?밝기/.test(after) || /밝기(?:가|는|도|는\s*각각|가\s*각각)?\s*['‘"“(]?$/.test(before);
    const listed = new RegExp(`^['’"”)]?\\s*(?:와|과|·|,)\\s*['‘"“(]?[${GRADES}](?![가-힣])|^['’"”)]?\\s*(?:와|과|·|,)\\s*['‘"“(]?[${GRADES}](?:의|이|으로|로|와|과)`).test(after)
      || new RegExp(`[${GRADES}]['’"”)]?\\s*(?:와|과|·|,)\\s*['‘"“(]?$`).test(before);
    const copula = /^(?:이고|이며|이라|입니다|이어서)/.test(after) && new RegExp(`(?:${starNames})(?:은|는|이|가)\\s*$`).test(before);
    if (quoted || brightness || listed || copula) tokens.push({ index: i, grade: sentence[i] });
  }
  return tokens;
}
function reattachParticle(rest, grade) {
  const closing = CLOSE.includes(rest[0] || '\0') ? rest[0] : '';
  const tail = rest.slice(closing.length);
  const final = (grade.charCodeAt(0) - 0xac00) % 28;
  const pick = [[/^(?:와|과)(?![가-힣])/, final ? '과' : '와'], [/^(?:이|가)(?=[\s,.)])/, final ? '이' : '가'],
    [/^(?:은|는)(?![가-힣])/, final ? '은' : '는'], [/^(?:을|를)(?![가-힣])/, final ? '을' : '를'],
    [/^(?:으로|로)/, final && final !== 8 ? '으로' : '로']].find(([pattern]) => pattern.test(tail));
  return closing + (pick ? tail.replace(pick[0], pick[1]) : tail);
}
export function correctStarBrightnessPairs(text, ziweiStars) {
  const grades = new Map((ziweiStars || []).map(star => [star.star, star.brightness]));
  if (!grades.size) return text;
  const starNames = [...grades.keys()].map(escapeRegExp).join('|');
  return splitSentences(text).map(sentence => {
    const tokens = gradeTokens(sentence, starNames);
    if (!tokens.length) return sentence;
    const stars = [...sentence.matchAll(new RegExp(starNames, 'g'))].map(match => ({ index: match.index, star: match[0] }));
    // Runs of listed grades: consecutive tokens joined only by a separator.
    const runs = [];
    for (const token of tokens) {
      const last = runs.at(-1)?.at(-1);
      if (last && new RegExp(`^['’"”)]?\\s*(?:와|과|·|,)\\s*['‘"“(]?$`).test(sentence.slice(last.index + 1, token.index))) runs.at(-1).push(token);
      else runs.push([token]);
    }
    const fixes = [];
    let floor = -1;
    for (const run of runs) {
      const candidates = stars.filter(star => star.index > floor && star.index < run[0].index);
      floor = run.at(-1).index;
      if (!candidates.length) continue;
      const named = run.length > 1 && candidates.length >= run.length ? candidates.slice(-run.length) : null;
      run.forEach((token, i) => {
        const star = named ? named[i] : run.length === 1 ? candidates.at(-1) : null;
        const expected = star && grades.get(star.star);
        if (expected && expected !== token.grade) fixes.push({ index: token.index, grade: expected });
      });
    }
    let fixed = sentence;
    for (const { index, grade } of fixes.sort((a, b) => b.index - a.index)) {
      fixed = fixed.slice(0, index) + grade + reattachParticle(fixed.slice(index + 1), grade);
    }
    return fixed;
  }).join('');
}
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
  let balanceStated = false, zeroStated = false;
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
          if (zeroDenied.test(piece)) {
            kinds.add('five-elements-corrected');
            if (zeroStated) return '';
            zeroStated = true;
            return `${/^\s/.test(piece) ? ' ' : ''}${neoEducationZeroElementSentence(labels.fiveElements)}${/\s$/.test(piece) ? ' ' : ''}`;
          }
          if (!/오행/.test(piece) || !balanceClaim.test(piece) || balanceNegated.test(piece)) return piece;
          kinds.add('five-elements-corrected');
          if (balanceStated) return '';
          balanceStated = true;
          return `${/^\s/.test(piece) ? ' ' : ''}${neoEducationFiveElementSentence(labels.fiveElements)}${/\s$/.test(piece) ? ' ' : ''}`;
        });
        // A paragraph that held only the repeated denial keeps the engine sentence instead of going empty.
        text = next.join('').replace(/[ \t]{2,}/g, ' ').trim() || neoEducationZeroElementSentence(labels.fiveElements);
      }
      const paired = correctStarBrightnessPairs(text, labels.ziweiStars);
      if (paired !== text) { kinds.add('star-brightness-corrected'); text = paired; }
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
      const spelled = NEO_EDUCATION_TYPO_FIXES.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
      if (spelled !== text) { kinds.add('typo-corrected'); text = spelled; }
      if (text !== block.content) block.content = text.length ? text : neoEducationSafeParagraph(block);
    }
  }
  return { narrative: kinds.size ? corrected : narrative, kinds: [...kinds] };
}
// ── Disclaimer removal (v4; docs/context/consultation-voice.md 6·7항) ──
// 🔴 2026-12-15 user: "단정하지 않습니다, 은유적 지표일 뿐입니다 같은 것은 상담 결과에 나오면 안돼 — 상담하기 전에 안내로 충분".
// The shared scrubber removes disclaimer/hedge sentences and hedge-only paragraphs and never rewrites another sentence.
// This child product drops the safety-topic disclaimers too ("지능을 판정하지 않습니다", "합격을 보장하지 않습니다"): the
// safety line itself is kept by the prompt and sentenceIssue, and the guidance sits on the pre-consultation screen.
// A paragraph is shortened only while it still stands and no engine fact (간지·십성·나이·대운·대한·별·궁·격) disappears.
function hedgeFacts(context) {
  const labels = neoEducationFactLabels(context);
  return [...labels.daewoon.map(cycle => cycle.name), ...labels.daehan.map(decade => decade.name),
    new RegExp(ZIWEI_STARS, 'u'), /[가-힣]{1,2}궁(?![가-힣])/u, /[가-힣]{1,3}격(?![가-힣])/u, /[목화토금수]\s*(?:기운)?\s*\d\s*개/u];
}
const neoEducationHedgeScrubber = context => createHedgeScrubber({ safetyDefault: 'drop', facts: hedgeFacts(context), minParagraphChars: 80 });
/** Removes disclaimer sentences (kind 'hedge-removed'). Falls back to the input when a removal would break a check. */
export function correctNeoEducationHedges(narrative, prepared) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false, corrections: [] };
  const scrubber = neoEducationHedgeScrubber(prepared.context);
  const corrected = structuredClone(narrative);
  let changed = false;
  for (const [field, blocks] of Object.entries(corrected)) {
    if (!Array.isArray(blocks) || !blocks.every(block => typeof block?.content === 'string')) continue;
    const result = scrubber.scrubList(blocks.map(block => block.content));
    if (!result.changed) continue;
    const kept = blocks.filter((_, index) => !result.removed.includes(index));
    if (!kept.length) continue;
    kept.forEach((block, index) => { block.content = result.items[index]; });
    corrected[field] = kept; changed = true;
  }
  if (!changed) return { narrative, changed: false, corrections: [] };
  const fields = Object.keys(narrative);
  if (validateNeoEducationNarrative(narrative, prepared, undefined, fields).ok && !validateNeoEducationNarrative(corrected, prepared, undefined, fields).ok)
    return { narrative, changed: false, corrections: [] };
  return { narrative: corrected, changed: true, corrections: scrubber.corrections };
}
// ── Repeated summary opener (v4) ──
// 🔴 8th live run: the counsellor's summary opener came back in 13 paragraphs (every paragraph of the 대운 chapter began
// "한마디로 이 아이는 …"), which reads as a template. It stays at its first use in report order (the first chapter);
// a later sentence-initial "한마디로(, 말하면)" is dropped and the rest of the sentence is kept as written.
const SUMMARY_OPENER = /(^|[.!?…]["'”’)]?\s+)한마디로(?:\s*(?:말해|말하면|말씀드리면|정리하면|요약하면|하자면))?\s*,?\s+(?=\S)/gu;
/** Keeps the first sentence-initial "한마디로" and drops the later ones (kind 'opener-deduplicated'). */
export function correctNeoEducationOpeners(narrative, prepared) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, changed: false };
  const corrected = structuredClone(narrative);
  let seen = false, changed = false;
  for (const field of NEO_EDUCATION_NARRATIVE_FIELDS) {
    if (!Array.isArray(corrected[field])) continue;
    for (const block of corrected[field]) {
      if (typeof block?.content !== 'string') continue;
      const next = block.content.replace(SUMMARY_OPENER, (all, lead) => {
        if (seen) return lead;
        seen = true;
        return all;
      });
      if (next !== block.content) { block.content = next; changed = true; }
    }
  }
  if (!changed) return { narrative, changed: false };
  const fields = Object.keys(narrative);
  if (validateNeoEducationNarrative(narrative, prepared, undefined, fields).ok && !validateNeoEducationNarrative(corrected, prepared, undefined, fields).ok)
    return { narrative, changed: false };
  return { narrative: corrected, changed: true };
}
const cellText = value => (typeof value === 'string' || typeof value === 'number' ? String(value).replace(/\s+/g, ' ').trim() : '');
function correctCell(text, kinds) {
  const parts = splitHedgeSentences(text);
  const kept = parts.filter(part => !classifyHedgeSentence(part.text));
  let next = kept.length === parts.length ? text : kept.map(part => part.text.trim()).filter(Boolean).join(' ');
  if (next !== text) kinds.add('practice-hedge-removed');
  const fixed = NEO_EDUCATION_TYPO_FIXES.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement),
    next.replace(intakeCodePattern, (all, code) => `'${INTAKE_CODE_LABELS.get(code)}'`).replace(BRAND_ALIASES, BRAND_FACTS.service.name));
  if (fixed !== next) { kinds.add('practice-text-corrected'); next = fixed; }
  return next;
}
/**
 * Practice table from the model, corrected and never rejected (repo rule 17): cells are trimmed, a disclaimer sentence in
 * a cell is removed, a row missing its first two cells or crossing the safety line is dropped, lists are capped.
 * An empty table is allowed (the screen and the PDF then draw nothing).
 */
export function correctNeoEducationPractice(value) {
  const kinds = new Set();
  const practice = {};
  for (const [list, keys] of Object.entries(PRACTICE_KEYS)) {
    const rows = [];
    const input = Array.isArray(value?.[list]) ? value[list] : [];
    for (const row of input) {
      const next = Object.fromEntries(keys.map(key => [key, correctCell(cellText(row?.[key]), kinds)]));
      if (!next[keys[0]] || !next[keys[1]] || neoEducationContentIssues(keys.map(key => next[key]).join('\n')).length) { kinds.add('practice-row-dropped'); continue; }
      rows.push(next);
      if (rows.length === NEO_EDUCATION_PRACTICE_LIMITS[list]) break;
    }
    if (input.length > rows.length && !kinds.has('practice-row-dropped')) kinds.add('practice-capped');
    practice[list] = rows;
  }
  return { practice, kinds: [...kinds] };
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
// The reviewer prompt changed with v4 (voice criteria), so the review version recorded in the report changed with it.
export const NEO_EDUCATION_SEMANTIC_REVIEW_VERSION = 'neo-education-semantic-v2';
const semanticReviewSchema = version => objectOf({ version: { type: 'string', enum: [version >= 4 ? NEO_EDUCATION_SEMANTIC_REVIEW_VERSION : 'neo-education-semantic-v1'] },
  status: { type: 'string', enum: ['passed', 'example-not-reviewed'] } });
const majorSchema = objectOf({ candidateId: string, majors: referenceList, sourceIds: referenceList, note: string });
const annualRow = { year: { type: 'integer' }, theme: string, basis: { type: 'string', enum: ['traditional', 'general-guidance'] }, references: referenceList, action: string, caution: string };
const reportSchemaFor = version => version >= 4 ? objectOf({
  schemaVersion: { type: 'integer', enum: [version] }, title: string, aiGenerated: { type: 'boolean', enum: [true] }, isExample: { type: 'boolean' },
  catalogVersion: { type: 'string', enum: [NEO_EDUCATION_CATALOG_VERSION] },
  ...narrativeSchemaFor(version).properties,
  practice: NEO_EDUCATION_PRACTICE_SCHEMA,
  careerCandidates: arrayOf(candidateSchema, 5, 5), majorReferences: arrayOf(majorSchema, 5, 5),
  // v4 rows add label (그해 간지·십성, or '한 해 계획'); caution holds the year's 살필 점 with what helps.
  annualFortuneThemes: arrayOf(objectOf({ year: annualRow.year, label: string, ...annualRow }), 3, 5),
  sourceReferences: arrayOf(sourceSchema, 1, 10), semanticReview: semanticReviewSchema(version),
}) : objectOf({
  schemaVersion: { type: 'integer', enum: [version] }, title: string, aiGenerated: { type: 'boolean', enum: [true] }, isExample: { type: 'boolean' },
  catalogVersion: { type: 'string', enum: [NEO_EDUCATION_CATALOG_VERSION] },
  ...narrativeSchemaFor(version).properties,
  careerCandidates: arrayOf(candidateSchema, 5, 5), majorReferences: arrayOf(majorSchema, 5, 5),
  annualFortuneThemes: arrayOf(objectOf(annualRow), 3, 5),
  limitations: arrayOf(string, 1, 40), sourceReferences: arrayOf(sourceSchema, 1, 10), semanticReview: semanticReviewSchema(version),
});
export const NEO_EDUCATION_REPORT_SCHEMA = reportSchemaFor(NEO_EDUCATION_REPORT_VERSION);
const REPORT_SCHEMAS = { 2: reportSchemaFor(2), 3: reportSchemaFor(3), 4: NEO_EDUCATION_REPORT_SCHEMA };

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
// Replacement for a paragraph that had to be dropped or that the reviewer flagged (v4 voice: no disclaimer wording).
export function neoEducationSafeParagraph(block) {
  const labels = block?.basis === 'general-guidance' ? '' : [...new Set((block?.references || [])
    .map(ref => NEO_EDUCATION_REFERENCE_LABELS_V4[ref]).filter(Boolean))].slice(0, 3).join('·');
  return `${labels ? `${labels}에 비추어 보면, ` : ''}이 아이는 직접 겪어 보며 자기 방식을 찾을 때 가장 힘이 납니다. 이번 주에는 아이가 고른 활동 하나를 끝까지 해 보게 하고, 무엇이 즐거웠는지 저녁에 함께 이야기해 보세요.`;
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
/**
 * practice (v4 only): the model's practice table; it is corrected here, so rebuilding a saved v4 report gives the same table.
 * v2·v3 keep their original assembly byte for byte: curation in the legacy wording, the limitations block, review v1.
 * @param {any} narrative
 * @param {{ context: any, learning: any }} prepared
 * @param {number} [version]
 * @param {unknown} [practice]
 */
export function assembleNeoEducationReport(narrative, { context, learning }, version = NEO_EDUCATION_REPORT_VERSION, practice = null) {
  if (!validateNeoEducationNarrative(narrative, { context, learning }, version).ok) throw new Error('NEO_EDUCATION_REPORT_INVALID');
  const legacy = version < 4;
  const curation = buildNeoEducationCuration(context, learning, { legacy });
  if (!legacy) return { schemaVersion: version, catalogVersion: NEO_EDUCATION_CATALOG_VERSION, title: '네오의 별빛 진로 지도', aiGenerated: true, isExample: false,
    ...structuredClone(narrative), practice: correctNeoEducationPractice(practice).practice,
    careerCandidates: structuredClone(curation.careerCandidates), majorReferences: structuredClone(curation.majorReferences),
    annualFortuneThemes: structuredClone(curation.annualFortuneThemes), sourceReferences: structuredClone(curation.sourceReferences),
    semanticReview: { version: NEO_EDUCATION_SEMANTIC_REVIEW_VERSION, status: 'passed' } };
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
  const practiceIssues = version >= 4 ? neoEducationContentIssues(report.practice) : [];
  if (practiceIssues.length) return { ok: false, issues: practiceIssues };
  const expected = assembleNeoEducationReport(narrative, { context, learning }, version, version >= 4 ? report.practice : null);
  if (!same(report, expected)) return { ok: false, issues: ['canonical-data-mismatch'] };
  return { ok: true, issues: [] };
}
