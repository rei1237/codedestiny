import {computeShinsal} from '../../../../lib/saju/natal-core/shinsal/index.mjs';
import {familyBranchPairs} from '../../../../lib/saju/family-branch-evidence.mjs';
import {READING_V7_VERSION} from '../reading-policy';
import type {ChapterSpec} from '../book-contracts';
import type {DomainContext, Evidence} from '../shared/contracts';

type Row = Record<string, any>;
const rows = (value: unknown): Row[] => Array.isArray(value) ? value : [];

// The owner chapter supplies the permitted periods; never re-expand its time scope.
export function withFamilyBranchEvidence(context: DomainContext, chapter: ChapterSpec, facts: Evidence[]) {
  if (chapter.systems && !chapter.systems.includes('saju')) return facts;
  const questionOwner = chapter.layoutRole === 'answer' || chapter.ordinal === 0 && chapter.questionPolicy;
  if (!questionOwner && !['relations', 'timing'].includes(chapter.theme)) return facts;
  const allowed = chapter.version === READING_V7_VERSION || chapter.factIds ? facts : context.facts;
  const pillars = allowed.find(f => f.label === 'pillars')?.value;
  if (!pillars) return facts;
  const luckRows = facts.flatMap(({label, value}) => {
    if (label === 'yearlyLuck') return rows(value).map(r => ({scope:'sewoon', ganji:r.pillar, year:r.year}));
    if (label === 'monthlyLuck') return rows(value).map(r => ({scope:'wolwoon', ganji:r.pillar, year:r.start?.year, month:r.start?.month}));
    if (label !== 'majorLuck' || !value) return [];
    const major = value as Row;
    const cycles = [major.currentCycle, ...rows(major.cycles)].filter(Boolean);
    return [...new Map(cycles.map(c => [c.index, c])).values()].map(r => ({scope:'daewoon', ganji:r.pillar, year:r.startYear}));
  });
  const result = computeShinsal({ pillars, luckRows });
  if (!result.valid) return facts;
  const pairs = familyBranchPairs(result);
  // A period row has separate dated evidence. Retain only transit contacts with
  // the family positions here; another natal pair cannot become a year-month pair.
  const value = pairs.filter(row => row.scope !== 'luck' || row.pair.some((p: Row) => ['year','month'].includes(p.pillar)));
  return value.length ? [...facts, {id:'saju.familyBranchRelations',label:'familyBranchRelations',value}] : facts;
}
