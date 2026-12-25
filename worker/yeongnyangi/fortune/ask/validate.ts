import type { ChapterBody } from '../book-contracts';
import type { Consultation } from '../consultation';
import { FortuneError } from '../shared/contracts';
import type { AskAnalysis } from './analysis';
import { ASK_GUIDE_V4, type EvidencePacket } from './contracts';
import { buildAskFirstChapterPrompt, isAskPeriodGuide } from './prompt';
import { requestsMonthlyEvidence } from './monthly';
import { periodOverlaps } from './window';
import {hasPurposeCounsel} from '../counsel-purpose';

type Answer = NonNullable<ChapterBody['questionAnswers']>[number] & {
  factIds?: unknown;
  timingIds?: unknown;
  evidenceStatus?: unknown;
};

const uniqueIds = (value: unknown, allowed: Set<string>) => Array.isArray(value) &&
  value.every(id => typeof id === 'string' && allowed.has(id)) &&
  new Set(value).size === value.length;

// A written date the period itself does not supply: anything but a requested range's first or last day (or its month).
function datesBeyondPeriod(text: string, restated: Set<string>, extended=false) {
  const pattern=extended?/((?:19|20|21)\d{2})[-/.년]\s*(\d{1,2})(?:[-/.월]\s*(\d{1,2}))?/gu:/(20\d{2})[-/.년]\s*(\d{1,2})(?:[-/.월]\s*(\d{1,2}))?/gu;
  return [...text.matchAll(pattern)].some(([, y, m, d]) => {
    const month = `${y}-${m.padStart(2, '0')}`;
    return !restated.has(d ? `${month}-${d.padStart(2, '0')}` : month);
  });
}

// The after-period reflection question is optional output: one that is malformed, leaks an internal key, pushes
// repeated checking or more consultations, or claims a reminder/record feature is dropped, never regenerated.
function normalizeReview(value: unknown) {
  if (typeof value !== 'string') return;
  const review = value.replace(/\s+/g, ' ').trim();
  if (review.length < 5 || review.length > 200 || /<\/?[a-z][^>]*>|\b[FT]\d{3}\b|\b(?:saju|ziwei|vedic|astrology|sukuyo|tarot)\.|[a-z][A-Z]/u.test(review) ||
      /매일|날마다|수시로|다시\s*상담|상담을\s*(?:더|또|다시)|다음\s*상담|알림|기록(?:해|을\s*남겨)\s*(?:드|두)|저장해\s*(?:드|두)|100\s*%|반드시|무조건/u.test(review)) return;
  return review;
}

// ask-first-chapter-v4: a month named without a year ('3월에 계약') in an answer whose question was offered nothing
// finer than a year. The sentence is removed, never rejected (principle 17); a field it would empty stays as written.
const BARE_MONTH = /(?<!\d)(?<!\d{4}\s?[-/.년]\s{0,2})(1[0-2]|[1-9])월(?!생)/gu;
const monthOf = (date?: string) => /^\d{4}-\d{2}/.test(date || '') ? Number(date!.slice(5, 7)) : 0;
function dropBareMonths(text: string, named: Set<number>) {
  const sentences = text.split(/(?<=[.!?…。])\s+|\n+/u);
  const kept = sentences.filter(sentence => ![...sentence.matchAll(BARE_MONTH)].some(([, month]) => !named.has(Number(month))));
  const next = kept.join(' ').trim();
  return kept.length === sentences.length || next.length < 20 ? text : next;
}

/** Validate private model citations before the public chapter is stored. */
export function validateAskChapter(body: ChapterBody, consultation: Consultation, analysis: AskAnalysis, packet: EvidencePacket): ChapterBody {
  const guide = buildAskFirstChapterPrompt(consultation, analysis, packet);
  const purpose=hasPurposeCounsel(consultation);
  if (!guide.questions.length) return body;
  const answers = body.questionAnswers as Answer[] | undefined;
  if (!Array.isArray(answers) || answers.length !== guide.questions.length)
    throw new FortuneError('ASK_EVIDENCE_INCOMPLETE');
  const facts = new Map(guide.evidence.facts.map(fact => [fact.id, fact]));
  const timing = new Map(guide.evidence.timing.map(period => [period.id, period]));
  const periodContract = isAskPeriodGuide(guide.version);
  // v4: the months an answer may always name are the consultation date's, the period boundaries' and the question's own.
  const monthCheck = guide.version === ASK_GUIDE_V4 && !requestsMonthlyEvidence(consultation);
  const namedMonths = new Set<number>(monthCheck ? [guide.asOf, guide.requestedPeriod.start, guide.requestedPeriod.end,
    ...(guide.requestedPeriod.ranges || []).flatMap(range => [range.start, range.end])].map(monthOf)
    .concat(consultation.questions.flatMap(q => [...q.text.matchAll(/(?<!\d)(1[0-2]|[1-9])월/gu)].map(([, month]) => Number(month)))) : []);
  const monthless = new Map<string, Set<number>>();
  // v3 answers name their consultation period in absolute dates; restating a range boundary is not a dated claim.
  const restated = new Set(periodContract ? (guide.requestedPeriod.ranges || [])
    .flatMap(range => [range.start, range.end, range.start.slice(0, 7), range.end.slice(0, 7)]) : []);
  for (const question of guide.questions) {
    const answer = answers.find(item => item?.questionId === question.questionId);
    if (!answer || !uniqueIds(answer.factIds, new Set(question.factIds)) ||
        !uniqueIds(answer.timingIds, new Set(question.timingIds)) ||
        !['grounded', 'limited'].includes(String(answer.evidenceStatus)))
      throw new FortuneError('ASK_EVIDENCE_INCOMPLETE');
    const factIds = answer.factIds as string[], timingIds = answer.timingIds as string[];
    if (monthCheck && !question.timingIds.some(id => ['month', 'day', 'instant'].includes(timing.get(id)!.resolution)))
      monthless.set(question.questionId, new Set([...namedMonths,
        ...question.timingIds.flatMap(id => [monthOf(timing.get(id)!.from), monthOf(timing.get(id)!.to)])]));
    if (answer.evidenceStatus === 'grounded' &&
        ((!factIds.length && question.factIds.length > 0) ||
         (!timingIds.length && question.needsTiming) ||
         (!question.factIds.length && !question.timingIds.length)))
      throw new FortuneError('ASK_EVIDENCE_INCOMPLETE');
    if (!question.needsTiming && timingIds.length)
      throw new FortuneError('ASK_UNSUPPORTED_TIMING');
    if (answer.evidenceStatus === 'limited' && datesBeyondPeriod(
      [answer.answer,answer.reason,answer.timing,answer.action].join('\n'), restated,purpose))
      throw new FortuneError('ASK_UNSUPPORTED_TIMING');
    for (const id of [...factIds, ...timingIds]) {
      const source = (facts.get(id) || timing.get(id))?.source.factId;
      if (!source || !body.sources.includes(source)) throw new FortuneError('ASK_EVIDENCE_INCOMPLETE');
    }
    if (answer.evidenceStatus === 'grounded' && question.needsTiming) {
      if (!question.majorQuestion && guide.requestedPeriod.start && guide.requestedPeriod.end &&
          timingIds.some(id => timing.get(id)!.relation !== 'in-effect' && !periodOverlaps(timing.get(id)!.from,timing.get(id)!.to,
            {from:guide.requestedPeriod.start!,to:guide.requestedPeriod.end!})))
        throw new FortuneError('ASK_UNSUPPORTED_TIMING');
      const citedPeriods = timingIds.map(id => timing.get(id)!);
      if (datesBeyondPeriod(answer.timing, restated,purpose) &&
          citedPeriods.every(period => period.resolution === 'year'||purpose&&period.from.length===4))
        throw new FortuneError('ASK_UNSUPPORTED_TIMING');
      const citedYears = new Set(timingIds.flatMap(id => {
        const period = timing.get(id)!;
        const first = Number(period.from.slice(0, 4)), last = Number(period.to.slice(0, 4));
        return Number.isInteger(first) && Number.isInteger(last) && last - first <= 30
          ? Array.from({length: last - first + 1}, (_, i) => String(first + i)) : [];
      }));
      for (const year of answer.timing.match(purpose?/(?:19|20|21)\d{2}/g:/20\d{2}/g) || [])
        if (year !== guide.asOf.slice(0, 4) && !citedYears.has(year)) throw new FortuneError('ASK_UNSUPPORTED_TIMING');
    }
  }
  const prose = [body.summary, body.persona, ...(body.analysis || []), ...(body.highlights || []),
    ...(body.blocks || []).flatMap(block => [block.title, ...block.paragraphs]),
    ...answers.flatMap(answer => [answer.answer, answer.reason, answer.timing, answer.action])].join('\n');
  if (/\b[FT]\d{3}\b|(?:100\s*%|반드시|무조건|guaranteed|definitely).{0,30}(?:재회|결혼|성공|reunion|marriage|success)/iu.test(prose))
    throw new FortuneError('ASK_UNSAFE_CLAIM');
  const categories=new Map(guide.questions.map(question=>[question.questionId,question.category]));
  // The citations stay on the stored chapter as server-only internalBasis (packet IDs plus the fact IDs they point at,
  // which outlive the ask checkpoint). presentFortune removes it; the public answers never carry them.
  const internalBasis={questionAnswers:answers.map(answer=>{
    const factIds=answer.factIds as string[],timingIds=answer.timingIds as string[];
    return {questionId:answer.questionId,factIds:[...factIds],timingIds:[...timingIds],evidenceStatus:answer.evidenceStatus as 'grounded'|'limited',
      sources:[...new Set([...factIds,...timingIds].map(id=>(facts.get(id)||timing.get(id))!.source.factId))]};
  })};
  let monthsRemoved = 0;
  const withoutBareMonths = (answer: Omit<Answer, 'factIds' | 'timingIds' | 'evidenceStatus' | 'review'>) => {
    const named = monthless.get(answer.questionId);
    if (!named) return answer;
    const next = {...answer};
    for (const field of ['answer', 'reason', 'timing', 'action'] as const) {
      next[field] = dropBareMonths(answer[field], named);
      if (next[field] !== answer[field]) monthsRemoved++;
    }
    return next;
  };
  const publicAnswers = answers.map(({factIds: _facts, timingIds: _timing, evidenceStatus, review: rawReview, ...written}) => {
    const answer = withoutBareMonths(written);
    const review = periodContract ? normalizeReview(rawReview) : undefined;
    return {...answer, ...(review ? {review} : {}), mode:(evidenceStatus==='limited'?'limited':categories.get(answer.questionId)==='health'?'care':'normal') as 'limited'|'care'|'normal'};
  });
  if (monthsRemoved) console.log('[yeongnyangi-ask-month-correction]', JSON.stringify({fields: monthsRemoved}));
  return {...body, internalBasis, questionAnswers: publicAnswers};
}
