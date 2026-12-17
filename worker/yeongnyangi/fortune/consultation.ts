import type { ChapterBody, ChapterSpec } from './book-contracts';
import { FortuneError, type DomainContext } from './shared/contracts';
import { topicLabel } from './topics';
import { ASK_PERIOD_RESOLVER, resolveAskPeriods, type AskPeriodRange } from './ask/period';
import { ELEMENT_KO, PLANET_KO } from './block-anchors';
import { DASHA_ORDER } from '../../lib/vedic-derived-calculations.js';

export interface Consultation {
  questionDecision?: import('./ask/question-policy').QuestionDecision;
  counselVersion?: string;
  tarotConsultation?: {version:string;kind:string;spreadId?:string};
  relationship?: {version:string;questionId?:string;participants?:{self:string;partner:string}};
  consultationKind?: string;
  kindVersion?: 1;
  kindLabel?: string;
  questionSky?: import('./question-sky-contract').SkyPublic;
  spirit?: import('./spirit-contract').SpiritPublic;
  version: 1;
  topicId: string;
  topicLabel: string;
  question: string;
  questions: { id: string; text: string; chapterId: string }[];
  asOf: string;
  timezone: string;
  period: { kind: 'requested' | 'default'; label: string; start?: string; end?: string; years?: QuestionYear[];
    ranges?: AskPeriodRange[]; resolver?: typeof ASK_PERIOD_RESOLVER };
}

export interface QuestionYear { year: number; label: string; ganji: string }

const STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'], STEMS_KO = '갑을병정무기경신임계';
const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'], BRANCHES_KO = '자축인묘진사오미신유술해';
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** Calendar-year 간지, e.g. 2026 → '丙午(병오)'. */
export function yearGanji(year: number) {
  const s = mod(year - 4, 10), b = mod(year - 4, 12);
  return `${STEMS[s]}${BRANCHES[b]}(${STEMS_KO[s]}${BRANCHES_KO[b]})`;
}
const RELATIVE_YEARS: [RegExp, number][] = [[/^재작년$/, -2], [/^(?:작년|지난\s*해|전년)$/, -1], [/^(?:올해|금년|이번\s*해)$/, 0],
  [/^(?:내년|다음\s*해|명년)$/, 1], [/^(?:내후년|후년)$/, 2]];
const RELATIVE_WORDS = '재작년|내후년|작년|지난\\s*해|전년|올해|금년|이번\\s*해|내년|다음\\s*해|명년|후년';
const GANJI_YEAR = '(?<![가-힣])([갑을병정무기경신임계][자축인묘진사오미신유술해]|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])\\s*[년年]';
const relativeOffset = (word: string) => RELATIVE_YEARS.find(([re]) => re.test(word))?.[1];

/** Every year the question names, resolved against the consultation date: 올해 is always the asOf year. */
export function resolveQuestionYears(question: string, asOf: string): QuestionYear[] {
  const base = Number(asOf.slice(0, 4)), found = new Map<number, string>();
  for (const m of question.matchAll(new RegExp(`${RELATIVE_WORDS}|(20\\d{2})\\s*년|${GANJI_YEAR}`, 'gu'))) {
    let year: number | undefined;
    if (m[1]) year = Number(m[1]);
    else if (m[2]) {
      const [a, b] = [...m[2]];
      const s = Math.max(STEMS.indexOf(a), STEMS_KO.indexOf(a)), br = Math.max(BRANCHES.indexOf(b), BRANCHES_KO.indexOf(b));
      // Only real sexagenary pairs (same parity); the nearest such year to the consultation date.
      if (s % 2 !== br % 2) continue;
      const offset = mod((s * 6 - br * 5) - mod(base - 4, 60), 60);
      year = base + (offset >= 30 ? offset - 60 : offset);
    } else {
      const offset = relativeOffset(m[0]);
      if (offset !== undefined) year = base + offset;
    }
    if (year !== undefined && !found.has(year)) found.set(year, m[0].replace(/\s+/g, ' '));
  }
  return [...found].sort(([a], [b]) => a - b).map(([year, label]) => ({ year, label, ganji: yearGanji(year) }));
}

const yearWord = (year: number, base: number) => ['재작년', '작년', '올해', '내년', '내후년'][year - base + 2];
/**
 * Principle 17: a relative year word paired with an explicit year that contradicts the consultation date
 * ('올해(2025년)' when asOf is 2026) is corrected deterministically, never regenerated. The year number is the
 * evidence; the word is the model's inference, so the word follows the number.
 */
export function alignRelativeYears(body: ChapterBody, asOf: string, locale = 'ko'): { body: ChapterBody; count: number } {
  if (locale !== 'ko' || !/^\d{4}-/.test(asOf || '')) return { body, count: 0 };
  const base = Number(asOf.slice(0, 4));
  let count = 0;
  const wordFirst = new RegExp(`(${RELATIVE_WORDS})(\\s*[(（]\\s*)(20\\d{2})(\\s*년?\\s*[)）])`, 'gu');
  const yearFirst = new RegExp(`(20\\d{2})(\\s*년\\s*[(（]\\s*)(${RELATIVE_WORDS})(\\s*[)）])`, 'gu');
  const plain = new RegExp(`(${RELATIVE_WORDS})(\\s*)(20\\d{2})(\\s*년)`, 'gu');
  const fix = (value: unknown) => {
    if (typeof value !== 'string' || !value) return value;
    const next = value.replace(wordFirst, (whole, word: string, open: string, y: string, close: string) => {
      const year = Number(y), offset = relativeOffset(word);
      if (offset === undefined || base + offset === year) return whole;
      count++;
      const right = yearWord(year, base);
      return right ? `${right}${open}${y}${close}` : `${y}년`;
    }).replace(yearFirst, (whole, y: string, open: string, word: string, close: string) => {
      const year = Number(y), offset = relativeOffset(word);
      if (offset === undefined || base + offset === year) return whole;
      count++;
      const right = yearWord(year, base);
      return right ? `${y}${open}${right}${close}` : `${y}년`;
    }).replace(plain, (whole, word: string, space: string, y: string, suffix: string) => {
      const year=Number(y),offset=relativeOffset(word);
      if(offset===undefined||base+offset===year)return whole;
      count++;
      const right=yearWord(year,base);
      return right?`${right}${space}${y}${suffix}`:`${y}${suffix}`;
    });
    return next;
  };
  const out: ChapterBody = { ...body, summary: fix(body.summary) as string, example: fix(body.example) as string,
    ...(body.title===undefined?{}:{title:fix(body.title) as string}),
    advice: fix(body.advice) as string, persona: fix(body.persona) as string,
    analysis: Array.isArray(body.analysis) ? body.analysis.map(fix) as string[] : body.analysis,
    highlights: Array.isArray(body.highlights) ? body.highlights.map(fix) as string[] : body.highlights,
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map(b => !b || typeof b !== 'object' ? b : { ...b,
      title:fix(b.title) as string, paragraphs: Array.isArray(b.paragraphs) ? b.paragraphs.map(fix) as string[] : b.paragraphs }) } : {}),
    ...(Array.isArray(body.questionAnswers) ? { questionAnswers: body.questionAnswers.map(a => !a || typeof a !== 'object' ? a :
      { ...a, answer: fix(a.answer) as string, reason: fix(a.reason) as string, timing: fix(a.timing) as string, action: fix(a.action) as string, ...(typeof a.review === 'string' ? { review: fix(a.review) as string } : {}) }) } : {}),
  };
  return count ? { body: out, count } : { body, count: 0 };
}

export function consultationClock(timezone: unknown, now = new Date()) {
  const zone = typeof timezone === 'string' && timezone ? timezone : 'Asia/Seoul';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const part = (type: string) => parts.find(p => p.type === type)!.value;
    return { timezone: zone, asOf: `${part('year')}-${part('month')}-${part('day')}` };
  } catch { throw new FortuneError('INVALID_TIMEZONE'); }
}

// askPeriods: only the '무엇이든 물어보기' kind resolves week/month ranges and carries the period contract;
// every other product keeps its earlier period output byte for byte.
export function createConsultation(question: string, topicId: string, clock: ReturnType<typeof consultationClock>, manifest: ChapterSpec[], askPeriods = false): Consultation {
  // Preserve every character of the input in the snapshot; splitting only assigns
  // answer slots, it never asks another model to rewrite the user's intent.
  const units = question.trim().split(/\n+|(?<=[?？])\s*/u).map(s => s.trim()).filter(Boolean);
  const questions = units.length > 8 ? [...units.slice(0, 7), units.slice(7).join('\n')] : units;
  return { version: 1, topicId, topicLabel: topicLabel(topicId) || '전체 흐름', question,
    questions: questions.map((text, i) => ({ id: `q${i + 1}`, text, chapterId: manifest[0].id })), ...clock,
    period: consultationPeriod(question, clock, askPeriods) };
}

/** The consulted period alone; question products resolve it before calculation so timing facts can reach its end. */
export function consultationPeriod(question: string, clock: ReturnType<typeof consultationClock>, askPeriods = false): Consultation['period'] {
  const requested = question.match(/(?:20\d{2}\s*년(?:\s*\d{1,2}\s*(?:월\s*)?(?:[~～–-]\s*\d{1,2}\s*)?월(?:\s*\d{1,2}\s*일)?)?|\d{1,2}\s*(?:월\s*)?[~～–-]\s*\d{1,2}\s*월|\d{1,2}\s*월(?:\s*\d{1,2}\s*일)?|(?:앞으로|향후)\s*\d+(?:\s*[~～–-]\s*\d+)?\s*(?:개월|달|년|주)|재작년|내후년|작년|지난\s*해|올해|금년|내년|명년|이번\s*달|다음\s*달|이번\s*주|다음\s*주|차주|상반기|하반기|봄|여름|가을|겨울)/gu);
  const requestedLabels: string[] = requested ? [...requested] : [];
  // A named year becomes an explicit calendar range, so '올해' can never drift to another year downstream.
  const years = resolveQuestionYears(question, clock.asOf);
  // Weeks and months become absolute ranges too; the request then spans their union, never the whole window.
  const ranges = askPeriods ? resolveAskPeriods(question, clock.asOf, resolveQuestionYears) : [];
  const resolver = askPeriods ? { resolver: ASK_PERIOD_RESOLVER } : {};
  const span = ranges.length ? { start: ranges.map(r => r.start).sort()[0], end: ranges.map(r => r.end).sort().at(-1)!, ranges } : undefined;
  const end = new Date(`${clock.asOf}T12:00:00Z`);
  const day=end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth()+3);
  const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();
  end.setUTCDate(Math.min(day,last));
  return requestedLabels.length || years.length || span ? { kind: 'requested', label: [...new Set([...requestedLabels, ...years.map(y => y.label)
      .filter(label => !requestedLabels.some(r => r.replace(/\s+/g, ' ').includes(label)))])].join(' · '),
      ...(years.length ? { start: `${years[0].year}-01-01`, end: `${years[years.length - 1].year}-12-31`, years } : {}),
      ...(span || {}), ...resolver }
      : { kind: 'default', label: `${clock.asOf}부터 3개월의 흐름과 실천·점검`, start: clock.asOf, end: end.toISOString().slice(0, 10), ...resolver };
}

export function validateConsultationAnswers(body: ChapterBody, chapter: ChapterSpec, consultation?: Consultation) {
  if (!consultation) return;
  const expected = consultation.questions.filter(q => q.chapterId === chapter.id);
  const answers = body.questionAnswers || [];
  if (answers.length !== expected.length || new Set(answers.map(a => a.questionId)).size !== answers.length ||
    expected.some(q => !answers.some(a => a.questionId === q.id)) || answers.some(a =>
      !a || ![a.answer, a.reason, a.timing, a.action].every(s => typeof s === 'string' && s.trim().length >= 10 && s.length <= 2000 && !/<\/?[a-z][^>]*>/i.test(s)))) {
    console.warn('[yeongnyangi-answer-validation]',JSON.stringify({chapter:chapter.ordinal,expectedCount:expected.length,actualCount:Array.isArray(answers)?answers.length:null}));
    throw new FortuneError('QUESTION_ANSWER_INCOMPLETE');
  }
}

export const professionalEvidenceNames: Record<string, string> = {
  preventionEvidence:'주의할 흐름과 예방 행동의 근거',
  relationshipBasis:'관계의 바탕',relationshipComparison:'두 사람의 교차 비교',relationshipTiming:'계산된 관계 시기',
  fiveElements: '오행의 분포', dayMaster: '일간 — 나를 나타내는 천간', pillars: '사주 네 기둥',
  pillarDetails: '천간과 지지의 구성', seasonalBalance: '월령과 계절에 따른 오행의 균형',
  tenGods: '십성의 구성', tenGodsByPillar: '각 기둥의 십성 관계', strengthHeuristic: '일간의 세력과 생조·설기 관계',
  natalInteractions: '원국의 합·충·형 관계', shinsal: '신살의 배치와 해석상 한계', usefulGod: '용신과 희신',
  majorLuck: '대운의 흐름', yearlyLuck: '세운의 흐름', monthlyLuck: '월운의 흐름', advancedFactors: '지지와 오행의 추가 관계',
  elementProfile: '오행의 과다·결핍과 기질', tenGodProfile: '십성 군집의 발달과 조합',
  movementSignals: '이동수·해외운의 근거(역마·충·병존)', romanceTiming: '연애·결혼운의 시기 근거(배우자성·도화·일지 합충)',
  healthBasis: '생활 리듬과 컨디션 관리의 근거',
  businessBasis: '사업운의 근거(재백·자녀·전택·관록궁과 궁간 비화)',
  palaces: '자미두수의 궁과 별 배치', bodyPalace: '신궁의 위치', planets: '행성의 위치',
  ascendant: '상승점', aspects: '행성 간 각도', houseCusps: '하우스의 경계',
  houseRulers: '하우스 주인(전통 룰러)과 그 배치', chartSect: '주간·야간 차트(섹트)', elementBalance: '원소·모드 분포',
  vimshottariDasha: '빔쇼타리 다샤의 기간', cards: '뽑힌 카드와 위치별 상징',
  todaySaju: '오늘의 사주 일진', todaySukuyo: '오늘의 숙요 일운', todayVedic: '오늘의 베다 판창가와 타라 발라',
  todayNumerology: '오늘의 수비학 개인 수', sajuYearlyLuck: '사주 세운의 흐름', sajuMonthlyLuck: '사주 월운의 흐름',
};

const exposedKeys = (factLabels: string[], locale: string) =>
  [...new Set([...Object.keys(professionalEvidenceNames),...factLabels.filter(k=>/^[A-Za-z][A-Za-z0-9]+$/.test(k))])].filter(key=>locale==='ko'||/[a-z][A-Z]|[0-9_]/.test(key));

export function assertProfessionalProse(body: ChapterBody, question = '', factLabels: string[] = [], locale = 'ko') {
  const prose = [body.title || '',body.summary, body.example, body.advice, body.persona, ...(body.analysis || []), ...(body.highlights || []),
    ...(body.blocks || []).flatMap(b => [b.title, ...b.paragraphs]),
    ...(body.questionAnswers || []).flatMap(a => [a.answer, a.reason, a.timing, a.action])].join('\n');
  const text = question ? prose.split(question).join('') : prose;
  // Detail names the matched class and key only (never model text), so the next exposure is diagnosable.
  const system = text.match(/\b(?:saju|ziwei|vedic|astrology|sukuyo|tarot)\.[A-Za-z][\w.[\]-]*|\b(?:FortuneFact|CALCULATED_DATA|USER_QUESTION|factSelectors|requiredSections|engineVersion|questionAnswers)\b/);
  if (system) throw new FortuneError('INTERNAL_EVIDENCE_EXPOSED',400,(system[0].includes('.')?`id:${system[0]}`:`system:${system[0]}`).slice(0,80));
  const key = exposedKeys(factLabels,locale).find(key => new RegExp(`\\b${key}\\b`).test(text));
  if (key) throw new FortuneError('INTERNAL_EVIDENCE_EXPOSED',400,`key:${key}`.slice(0,80));
}

// Principle 17: an internal evidence ID in the prose is corrected, not paid for again. A bracket that holds only
// IDs/keys is dropped; in Korean a bare ID/key becomes its professional name with the particle fixed.
// Anything else (system names, unknown keys, non-Korean bare keys) is left for assertProfessionalProse to reject.
const EVIDENCE_ID = /\b(saju|ziwei|vedic|astrology|sukuyo|tarot)\.([A-Za-z][\w[\]-]*(?:\.[A-Za-z0-9][\w[\]-]*)*)/g;
const BRACKETED = /[ \t]*[(\[（【]\s*([^()[\]（）【】\n]{1,200}?)\s*[)\]）】]/g;
const CITATION_LABEL = /^(?:근거|출처|참고|데이터|자료|sources?|evidence|ref|根拠|出典|依据|依據)\s*[:：]?\s*/i;
const PARTICLES: [string, string][] = [['으로','로'],['은','는'],['을','를'],['과','와'],['이','가']];
const finalConsonant = (s: string) => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c <= 11171 ? c % 28 : 0; };

/** Tarot position keys of the drawn cards (inner_vocation → '마음의 소명'); a key without a stored label maps to ''. */
export function tarotPositionNames(context?: DomainContext): Record<string, string> {
  const out: Record<string, string> = {};
  for (const fact of context?.facts || []) {
    const cards = fact.label === 'cards' ? fact.value : fact.label === 'tarotConsultation' ? (fact.value as { cards?: unknown })?.cards : undefined;
    if (Array.isArray(cards)) for (const card of cards) {
      const key = String(card?.positionKey || '');
      if (/^[a-z][a-z0-9_]*$/.test(key)) out[key] = out[key] || String(card.positionLabel || '');
    }
  }
  return out;
}

export function redactInternalEvidence(body: ChapterBody, question = '', factLabels: string[] = [], locale = 'ko', positions: Record<string, string> = {}): { body: ChapterBody; count: number } {
  // A one-word position key ('calling', 'current') is ordinary English outside Korean prose.
  const positionKeys = Object.keys(positions).filter(k => locale === 'ko' || k.includes('_'));
  const keys = [...exposedKeys(factLabels, locale), ...positionKeys];
  const isInternal = (token: string) => new RegExp(`^${EVIDENCE_ID.source}$`).test(token) || keys.includes(token);
  const shortName = (key: string) => positions[key] || professionalEvidenceNames[key]?.split(' — ')[0];
  let count = 0;
  const particle = (name: string, found?: string) => {
    if (!found) return '';
    const pair = PARTICLES.find(p => p.includes(found))!, fc = finalConsonant(name);
    return pair[0] === '으로' ? (fc && fc !== 8 ? '으로' : '로') : fc ? pair[0] : pair[1];
  };
  const PARTICLE = '(?:(?<particle>으로|로|은|는|을|를|과|와|이|가)(?=[\\s.,!?·)\\]」』]|$))?';
  const names = [...Object.keys(professionalEvidenceNames).filter(k => keys.includes(k)), ...positionKeys.filter(k => positions[k])];
  const renames = [new RegExp(`\\b(?:saju|ziwei|vedic|astrology|sukuyo|tarot)\\.(?<key>[A-Za-z][\\w[\\]-]*(?:\\.[A-Za-z0-9][\\w[\\]-]*)*)${PARTICLE}`, 'g'),
    ...(names.length ? [new RegExp(`\\b(?<key>${names.join('|')})\\b${PARTICLE}`, 'g')] : [])];
  const fix = (value: unknown) => {
    if (typeof value !== 'string' || !value) return value;
    let fixed = 0, next = value.replace(BRACKETED, (whole, inner: string) => {
      const tokens = inner.replace(CITATION_LABEL, '').split(/[\s,，、·/|;]+/).filter(Boolean);
      if (!tokens.length || !tokens.every(isInternal)) return whole;
      fixed++; return '';
    });
    if (locale === 'ko') for (const pattern of renames) next = next.replace(pattern, (...args) => {
      const whole = args[0] as string, groups = args[args.length - 1] as { key: string; particle?: string };
      const name = shortName(groups.key.split(/[.[]/)[0]);
      if (!name) return whole;
      fixed++; return name + particle(name, groups?.particle);
    });
    if (next === value) return value;
    next = next.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.,!?。])/g, '$1').trim();
    // Never blank a field to pass: an emptied string stays as written for the guard to reject.
    if (!next) return value;
    count += fixed; return next;
  };
  if (question && (new RegExp(EVIDENCE_ID.source).test(question) || keys.some(k => new RegExp(`\\b${k}\\b`).test(question)))) return { body, count: 0 };
  const out: ChapterBody = { ...body,
    title: fix(body.title) as string, summary: fix(body.summary) as string, example: fix(body.example) as string,
    advice: fix(body.advice) as string, persona: fix(body.persona) as string,
    analysis: Array.isArray(body.analysis) ? body.analysis.map(fix) as string[] : body.analysis,
    highlights: Array.isArray(body.highlights) ? body.highlights.map(fix) as string[] : body.highlights,
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map(b => !b || typeof b !== 'object' ? b : { ...b, title: fix(b.title) as string,
      paragraphs: Array.isArray(b.paragraphs) ? b.paragraphs.map(fix) as string[] : b.paragraphs }) } : {}),
    ...(Array.isArray(body.questionAnswers) ? { questionAnswers: body.questionAnswers.map(a => !a || typeof a !== 'object' ? a :
      { ...a, answer: fix(a.answer) as string, reason: fix(a.reason) as string, timing: fix(a.timing) as string, action: fix(a.action) as string, ...(typeof a.review === 'string' ? { review: fix(a.review) as string } : {}) }) } : {}),
  };
  if (body.title === undefined) delete (out as {title?: string}).title;
  return count ? { body: out, count } : { body, count: 0 };
}

// Principle 17: markup the reading screen does not render is corrected, not regenerated. Backticks and '*' footnote or
// emphasis marks (no footnote ever follows) are dropped. In Korean, the stuttered '미 미치는'/'미 줄' loses the stray
// syllable and an English '(Dignity: domicile)' label is dropped; an English gloss such as '금성(Venus)' stays.
// Also in Korean: a bracket carrying an internal score ('(-4점)', '(일간 강약 점수 41)', '(… score -4)') is dropped whole,
// a bare English element word ('metal') becomes its Korean name, and a word repeated in its own bracket ('형(형)') folds.
// A bracket with a different value ('辛金(신금)') stays; a dotted ID is left for redactInternalEvidence.
export function correctProseMarkup(body: ChapterBody, locale = 'ko'): { body: ChapterBody; count: number } {
  const rules: [RegExp, string][] = [[/`+/g, ''], [/(\*{1,2})(?=[^\s*])([^*\n]*?[^\s*])\1/gu, '$2'], [/(?<=[\p{L}\p{N})\]])\*{1,2}(?=[\s.,!?)\]」』:;·]|$)/gu, ''], [/(?<=^|[\s(「『])\*{1,2}(?=[\p{L}\p{N}])/gu, ''],
    ...(locale === 'ko' ? [[/(?<![가-힣])미\s+(?=미[치쳐칠]|줄|준|주[는고])/gu, ''], [/[ \t]*[(（]\s*[A-Za-z][A-Za-z ]*:\s*[A-Za-z][A-Za-z ,'-]*[)）]/g, ''],
      [/[ \t]*[(（](?=[^()（）\n]{0,200}?(?:(?:점수|\bscore\b)\s*[:：]?\s*[-+−]?\d|[-+−]?\d+(?:\.\d+)?\s*점(?![가-힣])))[^()（）\n]{1,200}[)）]/gu, ''],
      ...Object.entries(ELEMENT_KO).map(([en, ko]) => [new RegExp(`(?<!\\w|\\w\\.)${en}(?!\\w|\\.\\w)`, 'g'), ko]),
      [/(?<![\p{L}\p{N}])([\p{L}\p{N}]+)\s*[(（]\s*\1\s*[)）]/gu, '$1']] as [RegExp, string][] : [])];
  let count = 0;
  const fix = (value: unknown) => {
    if (typeof value !== 'string' || !value) return value;
    let next = value;
    for (const [pattern, to] of rules) next = next.replace(pattern, (...m) => (count++, to.replace(/\$(\d)/g, (_, i) => m[+i])));
    return next === value ? value : next.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.,!?。])/g, '$1').trim() || value;
  };
  const out: ChapterBody = { ...body, summary: fix(body.summary) as string, example: fix(body.example) as string,
    advice: fix(body.advice) as string, persona: fix(body.persona) as string,
    analysis: Array.isArray(body.analysis) ? body.analysis.map(fix) as string[] : body.analysis,
    highlights: Array.isArray(body.highlights) ? body.highlights.map(fix) as string[] : body.highlights,
    ...(body.title === undefined ? {} : { title: fix(body.title) as string }),
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map(b => !b || typeof b !== 'object' ? b : { ...b, title: fix(b.title) as string,
      paragraphs: Array.isArray(b.paragraphs) ? b.paragraphs.map(fix) as string[] : b.paragraphs }) } : {}),
    ...(Array.isArray(body.questionAnswers) ? { questionAnswers: body.questionAnswers.map(a => !a || typeof a !== 'object' ? a :
      { ...a, answer: fix(a.answer) as string, reason: fix(a.reason) as string, timing: fix(a.timing) as string, action: fix(a.action) as string, ...(typeof a.review === 'string' ? { review: fix(a.review) as string } : {}) }) } : {}),
  };
  return count ? { body: out, count } : { body, count: 0 };
}

// Principle 17: the counselor's own name used as the reader's ('연이님은', '연이님,') is corrected, not regenerated.
// The prompt never carries the reader's name, so '<counselor>님/씨' is always a mis-address. A vocative is dropped;
// any other use becomes '당신' with the particle refitted. Korean prose only.
export function correctPersonaAddress(body: ChapterBody, name: string, locale = 'ko'): { body: ChapterBody; count: number } {
  if (locale !== 'ko' || !name) return { body, count: 0 };
  const who = `(?<![가-힣])${name}\\s?(?:님|씨)`;
  const lead = new RegExp(`${who}\\s*[,，!]\\s*`, 'g'), tail = new RegExp(`\\s*[,，]\\s*${who}(?=\\s*[.!?。]|$)`, 'g');
  // '님' already takes the consonant particle; only '씨' + a vowel-form particle (씨는·씨로서) needs refitting.
  const rest = new RegExp(`${who}(?<particle>는|를|와|가|로)?`, 'g');
  const fit: Record<string, string> = { 는: '은', 를: '을', 와: '과', 가: '이', 로: '으로' };
  let count = 0;
  const fix = (value: unknown) => {
    if (typeof value !== 'string' || !value.includes(name)) return value;
    const next = value.replace(lead, () => (count++, '')).replace(tail, () => (count++, ''))
      .replace(rest, (...args) => { count++; const p = (args[args.length - 1] as { particle?: string }).particle; return '당신' + (p ? fit[p] : ''); });
    return next.trim() ? next : value;
  };
  const out: ChapterBody = { ...body, summary: fix(body.summary) as string, example: fix(body.example) as string,
    advice: fix(body.advice) as string, persona: fix(body.persona) as string,
    analysis: Array.isArray(body.analysis) ? body.analysis.map(fix) as string[] : body.analysis,
    highlights: Array.isArray(body.highlights) ? body.highlights.map(fix) as string[] : body.highlights,
    ...(body.title === undefined ? {} : { title: fix(body.title) as string }),
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map(b => !b || typeof b !== 'object' ? b : { ...b, title: fix(b.title) as string,
      paragraphs: Array.isArray(b.paragraphs) ? b.paragraphs.map(fix) as string[] : b.paragraphs }) } : {}),
    ...(Array.isArray(body.questionAnswers) ? { questionAnswers: body.questionAnswers.map(a => !a || typeof a !== 'object' ? a :
      { ...a, answer: fix(a.answer) as string, reason: fix(a.reason) as string, timing: fix(a.timing) as string, action: fix(a.action) as string, ...(typeof a.review === 'string' ? { review: fix(a.review) as string } : {}) }) } : {}),
  };
  return count ? { body: out, count } : { body, count: 0 };
}

export function validatePreciseTiming(body: ChapterBody, consultation: Consultation | undefined, evidence: unknown) {
  if(!consultation)return;
  const text=[body.summary,body.example,body.advice,body.persona,...body.analysis,...(body.blocks || []).flatMap(b=>b.paragraphs),
    ...(body.questionAnswers || []).flatMap(a=>[a.answer,a.reason,a.timing,a.action])].join('\n');
  const dates=(value:string)=>[...value.matchAll(/(20\d{2})(?:년\s*|-|\/)(\d{1,2})(?:월\s*|-|\/)(\d{1,2})일?/g)].map(m=>`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`);
  const allowed=new Set(dates(JSON.stringify(evidence)+' '+JSON.stringify(consultation)));
  if(dates(text).some(date=>!allowed.has(date)))throw new FortuneError('UNSUPPORTED_PRECISE_TIMING');
  validateMonthPillars(text.split('\n'),evidence,Boolean(consultation.questionDecision));
  if(consultation.questionDecision&&natalOnlyTiming(evidence))validateUngroundedTiming(text);
  validateDashaSequence(text,evidence);
  validateYearLabels(text,consultation.asOf);
  validateYearlyPalaces(text,evidence);
}

/** "내년 2026년": a relative year word followed by its year must agree with the consultation date. */
export function validateYearLabels(text: string, asOf: string) {
  if(!/^\d{4}-/.test(asOf || ''))return;
  const base=Number(asOf.slice(0,4));
  for(const m of text.matchAll(new RegExp(`(?<![가-힣])(${RELATIVE_WORDS})(?:인)?\\s+(20\\d{2})\\s*년`,'gu'))){
    const offset=relativeOffset(m[1]);
    if(offset!==undefined&&base+offset!==Number(m[2]))throw new FortuneError('CHAPTER_YEAR_LABEL_MISMATCH');
  }
}

const ZIWEI_PALACES='명궁|형제궁|부부궁|자녀궁|재백궁|질액궁|천이궁|노복궁|교우궁|관록궁|전택궁|복덕궁|부모궁';
/** "2027년 세운이 재백궁으로": the palace named with a year's 세운 must be that year's palace in the ziwei yearly timeline. */
export function validateYearlyPalaces(text: string, evidence: unknown) {
  const rows=(Array.isArray(evidence)?evidence:[]).filter((f:any)=>String(f?.id).startsWith('ziwei.')&&(f.label==='yearlyTimeline'||f.label==='yearlyLuck'))
    .flatMap((f:any)=>Array.isArray(f.value)?f.value:[f.value]);
  if(!rows.length)return;
  // Only "the year moves into / is palace X". "2027년 유년 관록궁" is the flow-year chart's own career palace, and
  // "세운은 노복궁에 거문 화기" places a transformation, so neither names the yearly palace.
  // A flow year has one palace, so a half of that year ("2027년 하반기에는 유년이") names the same row.
  for(const m of text.matchAll(new RegExp(`(20\\d{2})\\s*년\\s*(?:(?:상반기|하반기|초|말)\\s*(?:에는|에|엔|의)?\\s*)?(?:의\\s*)?(?:세운|유년)(?:\\s*[(（][^)）]*[)）])?(?:\\s*궁)?\\s*(?:이|은|는|가)\\s*(${ZIWEI_PALACES})(?:\\s*[(（][^)）]*[)）])?\\s*(?:으로|로|(?:이|에\\s*해당)(?:다|야|에요|예요|입니다|하)|에\\s*(?:들어|자리|놓|머물|위치))`,'gu'))){
    const row=rows.find((r:any)=>r?.year===Number(m[1]));
    if(row&&row.palaceName!==(m[2]==='교우궁'?'노복궁':m[2]))throw new FortuneError('CHAPTER_YEARLY_PALACE_MISMATCH');
  }
}

// The last antardasha of a mahadasha is fixed by the cycle order: it is the lord just before the mahadasha lord.
function dashaCycle(evidence: unknown) {
  // Question chapters carry the dasha inside questionTiming periods, not as a vimshottariDasha fact.
  const md=(Array.isArray(evidence)?evidence:[]).flatMap((f:any)=>f?.label==='vimshottariDasha'?[f.value?.currentMahadasha?.lord]
   :f?.label==='questionTiming'&&Array.isArray(f.value?.periods)?f.value.periods.map((p:any)=>p?.currentMahadasha?.lord):[]).find(Boolean);
  const i=DASHA_ORDER.indexOf(md);
  if(i<0)return;
  const lords=DASHA_ORDER.map(l=>PLANET_KO[l]).join('|');
  return {lord:PLANET_KO[md],last:PLANET_KO[DASHA_ORDER[(i+8)%9]],beforeLast:PLANET_KO[DASHA_ORDER[(i+7)%9]],
    otherMahadasha:new RegExp(`(${lords})\\s*(?:\\([^)]*\\)\\s*)?마하다샤`,'gu'),
    lastClaim:new RegExp(`마지막(\\s*안타르다샤(?:\\s*\\([^)]*\\))?(?:인\\s*|\\s+))(${lords})(?:\\s*-\\s*(${lords}))?(?![가-힣]*\\s*(?:이\\s*)?아니)`,'gu')};
}
const namesOtherMahadasha=(sentence:string,cycle:NonNullable<ReturnType<typeof dashaCycle>>)=>[...sentence.matchAll(cycle.otherMahadasha)].some(m=>m[1]!==cycle.lord);

export function validateDashaSequence(text: string, evidence: unknown) {
  const cycle=dashaCycle(evidence);
  if(!cycle)return;
  for(const sentence of text.split(/\n|(?<=[.!?。])\s+/)){
    if(namesOtherMahadasha(sentence,cycle))continue;
    for(const m of sentence.matchAll(cycle.lastClaim))
      if((m[3]||m[2])!==cycle.last)throw new FortuneError('CHAPTER_DASHA_SEQUENCE_MISMATCH');
  }
}

const DASHA_LEVEL_KO:Record<string,string>={mahadasha:'마하다샤',antardasha:'안타르다샤',pratyantar:'프라티안타르다샤'};
// The stored lord at each dasha level, highest level first: ask chapters carry dashaPeriods rows, others the current
// periods of vimshottariDasha or questionTiming.
function dashaLevels(evidence: unknown) {
  const found:[string,unknown][]=[];
  for(const f of (Array.isArray(evidence)?evidence:[]) as any[]){
    if(f?.label==='dashaPeriods'&&Array.isArray(f.value))for(const r of f.value)found.push([r?.level,r?.lord]);
    const current=f?.label==='vimshottariDasha'?[f.value]:f?.label==='questionTiming'&&Array.isArray(f.value?.periods)?f.value.periods:[];
    for(const c of current)found.push(['mahadasha',c?.currentMahadasha],['antardasha',c?.currentAntardasha],['pratyantar',c?.currentPratyantarDasha]);
  }
  const level:Record<string,string>={};
  for(const name of Object.keys(DASHA_LEVEL_KO))for(const [at,value] of found){
    const lord=PLANET_KO[typeof value==='string'?value:(value as any)?.lord];
    if(at===name&&lord&&DASHA_ORDER.some(l=>PLANET_KO[l]===lord))level[lord]||=name;
  }
  return level;
}
const VOWEL_PARTICLE:Record<string,string>={이야:'야',이에요:'예요',이라:'라',이고:'고',이:'가',은:'는',을:'를',과:'와',으로:'로'};

// Principle 17: the antardasha just before the last one, called "the last" ('마지막 안타르다샤인 금성' in a Moon
// mahadasha whose last is the Sun), is corrected to '마지막 바로 앞'. Any other wrong lord is left for validation.
// A planet named with the saju word '대운' ('목성 대운', MO 2026-10-10) takes its stored level instead; a planet at no
// stored level becomes the current mahadasha, the period '대운' stands for. '다음 달 대운' is a month, not the Moon.
// levelEvidence also carries the stored vedic facts: an ask chapter's selected facts can lack the mahadasha.
export function correctDashaSequence(body: ChapterBody, evidence: unknown, levelEvidence: unknown = evidence): { body: ChapterBody; count: number } {
  const cycle=dashaCycle(evidence),levels=dashaLevels(levelEvidence);
  const mahadasha=Object.keys(levels).find(lord=>levels[lord]==='mahadasha');
  if(!cycle&&!Object.keys(levels).length)return { body, count: 0 };
  const others=DASHA_ORDER.map(l=>PLANET_KO[l]).filter(lord=>lord!=='달').join('|');
  const planetLuck=new RegExp(`(?<![가-힣])(${others}|(?<!(?:이번|다음|지난|이|그|한|매|몇|첫|두|세|네)\\s*)달)(\\s*\\([A-Za-z]+\\))?\\s*대운(이야|이에요|이라|이고|으로|[이은을과](?![가-힣]))?`,'gu');
  let count = 0;
  const fix = (input: unknown) => {
    if (typeof input !== 'string') return input;
    let value = input;
    if (value.includes('대운')) value = value.replace(planetLuck, (whole, lord: string, paren: string|undefined, particle: string|undefined) => {
      const at = levels[lord] ? lord : mahadasha;
      if (!at) return whole;
      count++;
      const english = Object.keys(PLANET_KO).find(k => PLANET_KO[k] === at);
      return `${at}${paren ? (at === lord ? paren : `(${english})`) : ''} ${DASHA_LEVEL_KO[levels[at]]}${particle ? VOWEL_PARTICLE[particle] : ''}`;
    });
    if (!cycle || !value.includes('마지막')) return value;
    return value.split(/(?<=[.!?。\n])/u).map(sentence=>namesOtherMahadasha(sentence,cycle)?sentence:
      sentence.replace(cycle.lastClaim,(whole,link,lord,pair,at)=>{
        if(pair||lord!==cycle.beforeLast)return whole;
        count++;
        // '마지막 안타르다샤인 금성과 태양' names the last two together.
        const both=new RegExp(`^\\s*(?:과|와)\\s*${cycle.last}`).test(sentence.slice(at+whole.length));
        return `마지막 ${both?'두':'바로 앞'}${link}${lord}`;
      })).join('');
  };
  const out: ChapterBody = { ...body, summary: fix(body.summary) as string, example: fix(body.example) as string,
    advice: fix(body.advice) as string, persona: fix(body.persona) as string,
    analysis: Array.isArray(body.analysis) ? body.analysis.map(fix) as string[] : body.analysis,
    highlights: Array.isArray(body.highlights) ? body.highlights.map(fix) as string[] : body.highlights,
    ...(body.title === undefined ? {} : { title: fix(body.title) as string }),
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map(b => !b || typeof b !== 'object' ? b : { ...b, title: fix(b.title) as string,
      paragraphs: Array.isArray(b.paragraphs) ? b.paragraphs.map(fix) as string[] : b.paragraphs }) } : {}),
    ...(Array.isArray(body.questionAnswers) ? { questionAnswers: body.questionAnswers.map(a => !a || typeof a !== 'object' ? a :
      { ...a, answer: fix(a.answer) as string, reason: fix(a.reason) as string, timing: fix(a.timing) as string, action: fix(a.action) as string, ...(typeof a.review === 'string' ? { review: fix(a.review) as string } : {}) }) } : {}),
  };
  return count ? { body: out, count } : { body, count: 0 };
}

// Facts that move with time. A question chapter holding none of them can name a period but cannot rank one.
const TIMING_LABELS=new Set(['monthlyLuck','yearlyLuck','majorLuck','questionTiming','yearlyTimeline','minorLuck','vimshottariDasha','dasha','transits']);
const REPAIRABLE_TIMING=new Set(['UNSUPPORTED_PRECISE_TIMING','CHAPTER_MONTH_PILLAR_MISMATCH','CHAPTER_UNGROUNDED_TIMING','CHAPTER_DASHA_SEQUENCE_MISMATCH','CHAPTER_YEAR_LABEL_MISMATCH','CHAPTER_YEARLY_PALACE_MISMATCH']);
/** Keep the useful prose; unsupported timing becomes an explicit limit on both delivery paths. */
export function correctTimingEvidence(body:ChapterBody,consultation:Consultation|undefined,evidence:unknown,locale='ko',polite=true,limitText=''):ChapterBody{
 if(locale!=='ko'||!consultation)return body;
 try{validatePreciseTiming(body,consultation,evidence);return body;}
 catch(error){if(!(error instanceof FortuneError)||!REPAIRABLE_TIMING.has(error.code))throw error;}
 const limit=limitText||(polite?'제공된 계산 근거로는 이 시기나 사건을 특정하기 어려워요. 실제 선택은 준비 상태와 생활 조건을 함께 확인해 주세요.':'제공된 계산 근거로는 이 시기나 사건을 특정하기 어려워. 실제 선택은 준비 상태와 생활 조건을 함께 확인해 봐.');
 const fix=(text:string)=>{
  let limited=false;
  return text.split(/(?<=[.!?。？！])\s+|\n/u).map(sentence=>{
   try{validatePreciseTiming({summary:sentence,analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:[]},consultation,evidence);return sentence;}
   catch(error){
    if(!(error instanceof FortuneError)||!REPAIRABLE_TIMING.has(error.code))throw error;
    if(limited)return '';limited=true;return limit;
   }
  }).filter(Boolean).join(' ');
 };
 return {...body,summary:fix(body.summary),analysis:body.analysis.map(fix),example:fix(body.example),advice:fix(body.advice),persona:fix(body.persona),
  highlights:body.highlights.map(fix),...(body.title===undefined?{}:{title:fix(body.title)}),
  ...(body.blocks?{blocks:body.blocks.map(block=>({...block,title:fix(block.title),paragraphs:block.paragraphs.map(fix)}))}:{}),
  ...(body.questionAnswers?{questionAnswers:body.questionAnswers.map(answer=>({...answer,answer:fix(answer.answer),reason:fix(answer.reason),timing:fix(answer.timing),action:fix(answer.action),...(answer.review===undefined?{}:{review:fix(answer.review)})}))}:{})};
}
/** Astrology question chapters carry the birth chart only (no transits), so no period can be called favourable from them. */
export function natalOnlyTiming(evidence: unknown) {
  const facts=Array.isArray(evidence)?evidence:[];
  return facts.length>0&&facts.every((f:any)=>String(f?.id).startsWith('astrology.')&&!TIMING_LABELS.has(f?.label));
}
export const PERIOD_WORD=/20\d{2}\s*년|올해|금년|내년|명년|다음\s*해|[상하]반기|[1-4]\s*분기|(?<![\d.])\d{1,2}\s*월(?!\s*\d)/u;
export const TIMING_CLAIM=/(?:유리한|불리한|긍정적인|부정적인|좋은|나쁜|적절한|적합한|알맞은|길한|흉한|위험한)\s*(?:시기|때|타이밍|시점)|적기|호기|(?:시기|때|타이밍|시점)(?:가|이|는|로|라)?\s*(?:좋|유리|무르익|열리)/u;
export const TIMING_DENIAL=/(?:특정|단정|판단|예측|가늠)(?:할|하기|하지|되지)?\s*(?:수\s*)?(?:없|않|어렵)|근거가\s*없|알\s*수\s*없/u;
const NATAL_EVENT_FORECAST=/(?:새로운\s*)?가능성을\s*찾게\s*될|전환점을\s*맞이|기회(?:가|는)\s*(?:찾아오|열리|강해|늘어)|운(?:이|은|의\s*흐름이)\s*(?:좋아지|강해지|풀리)|흐름이.{0,40}(?:올해|내년).{0,24}(?:이어질|지속될)|(?:갈등|긴장)이.{0,20}반복될/u;
/** A sentence that ranks a named period ('2027년 상반기가 유리한 시기') without denying it is unsupported here. */
export function validateUngroundedTiming(text: string) {
  for(const sentence of text.split(/\n|(?<=[.!?。])\s+/))
    if(PERIOD_WORD.test(sentence)&&(TIMING_CLAIM.test(sentence)||NATAL_EVENT_FORECAST.test(sentence))&&!TIMING_DENIAL.test(sentence))throw new FortuneError('CHAPTER_UNGROUNDED_TIMING');
}

const STEM_KO='갑을병정무기경신임계',STEM_HJ='甲乙丙丁戊己庚辛壬癸',BRANCH_KO='자축인묘진사오미신유술해',BRANCH_HJ='子丑寅卯辰巳午未申酉戌亥';
const MONTH_PILLAR=new RegExp(`(\\d{1,2})\\s*월[^\\n\\d]{0,8}?([${STEM_HJ}][${BRANCH_HJ}]|[${STEM_KO}][${BRANCH_KO}])(?:\\s*\\([^)\\n]{1,8}\\))?\\s*월`,'gu');
const hanjaPillar=(p:string)=>STEM_KO.includes(p[0])?STEM_HJ[STEM_KO.indexOf(p[0])]+BRANCH_HJ[BRANCH_KO.indexOf(p[1])]:p;
/**
 * 'N년 M월 + 간지월' must be the monthlyLuck row whose 절입 falls in that civil month. A month absent from the rows is
 * unsupported. The year is the nearest 'N년' before the month in the same paragraph; a month without one is skipped.
 */
export function validateMonthPillars(paragraphs: string[], evidence: unknown, required = false) {
  const rows=(Array.isArray(evidence)?evidence:[]).filter((f:any)=>f?.label==='monthlyLuck'&&Array.isArray(f.value)).flatMap((f:any)=>f.value);
  if(!rows.length&&!required)return;
  for(const paragraph of paragraphs){
    const years=[...paragraph.matchAll(/(20\d{2})\s*년/g)];
    for(const m of paragraph.matchAll(MONTH_PILLAR)){
      const year=years.filter(y=>y.index!<=m.index!).at(-1)?.[1];
      if(!year)continue;
      const row=rows.find((r:any)=>r?.start?.year===Number(year)&&r?.start?.month===Number(m[1]));
      if(!row||row.pillar!==hanjaPillar(m[2]))throw new FortuneError('CHAPTER_MONTH_PILLAR_MISMATCH');
    }
  }
}
