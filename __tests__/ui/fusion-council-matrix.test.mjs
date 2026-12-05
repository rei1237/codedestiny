import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFusionEvidenceCrossCheck } from '../../worker/lib/fusion-expert-contract.js';
import { fusionEvidenceContext } from '../../lib/fusion-council/chart-facts.mjs';
import { normalizeCouncilOpinions } from '../../lib/fusion-council/opinion-schema.mjs';
import { COUNCIL_PRIORITY, buildAgreementMatrix } from '../../lib/fusion-council/agreement-matrix.mjs';

const context = fusionEvidenceContext({
  saju: { expertEvidence: { majorLuck: { cycles: [{ pillar: '', startYear: 1990 }, { pillar: '庚辰', startYear: 1993 }] }, usefulGod: '수', calculationMeta: { birthDate: '1990-05-15' } } },
  ziwei: { domain: 'ziwei', facts: [{ id: 'ziwei.lifePalace', label: 'lifePalace', value: '명궁' }, { id: 'ziwei.birthDate', label: 'birthDate', value: '1990-05-15' }] },
  vedic: { vimshottariDasha: { periods: [{ lord: 'Venus', startDate: '2020-01-01', endDate: '2040-01-01' }] } },
  tarot: { cards: [{ name: 'The Star', orientation: 'upright' }] },
});
const timing = { rows: [{ id: 'saju:daeun:1', system: 'saju' }, { id: 'vedic:maha:0', system: 'vedic' }] };
const opinion = (system, domain, stance, strength = '중', extra = {}) => ({
  system, domain, stance, strength, claim: `${system} ${domain}`,
  evidenceIds: [system === 'tarot' ? 'tarot.cards.0.name' : system === 'ziwei' ? 'ziwei.expertEvidence.lifePalace' : system === 'vedic' ? 'vedic.expertEvidence.vimshottariDasha' : 'saju.expertEvidence.usefulGod'],
  ...extra,
});

test('의견 교정: 계약 경로 규칙으로 근거를 거르고 틀린 칸만 고친다', () => {
  const { opinions, issues } = normalizeCouncilOpinions([
    { system: 'saju', domain: '시기', claim: '대운이 바뀐다', strength: '최강', stance: '추진', window: 'saju:daeun:1',
      evidenceIds: ['majorLuck.cycles[1].pillar', 'saju.expertEvidence.calculationMeta.birthDate', 'saju.expertEvidence.missing', 'ziwei.expertEvidence.lifePalace'] },
    { system: 'ziwei', domain: '관계', claim: '명궁', strength: '강', evidenceIds: ['ziwei.expertEvidence.birthDate'] },
    { system: 'vedic', domain: '건강 리듬', claim: '다샤', strength: '약', window: 'saju:daeun:1', evidenceIds: ['vedic.expertEvidence.vimshottariDasha.periods.0.lord'] },
    { system: 'tarot', domain: '마음', claim: '별 카드', strength: '중', evidenceIds: ['cards.0.name', 'tarot.cards.0'] },
    { system: 'moon', domain: '시기', claim: 'x', evidenceIds: ['moon.x'] },
    { system: 'saju', domain: '운명', claim: 'x', evidenceIds: ['saju.expertEvidence.usefulGod'] },
  ], { context, timing });
  assert.deepEqual(opinions[0], { system: 'saju', domain: 'timing', claim: '대운이 바뀐다', strength: '약', stance: 'advance', window: 'saju:daeun:1',
    evidenceIds: ['saju.expertEvidence.majorLuck.cycles.1.pillar'] });
  assert.equal(opinions[1].system, 'vedic', '출생 원본 키만 근거로 든 의견은 버린다');
  assert.equal(opinions[1].domain, 'health');
  assert.equal(opinions[1].window, undefined, '다른 체계의 시기 행은 window 로 쓸 수 없다');
  assert.deepEqual(opinions[2].evidenceIds, ['tarot.cards.0.name'], '타로는 카드 칸까지 내려간 경로만 받는다');
  assert.equal(opinions.length, 3);
  const actions = issues.map((issue) => `${issue.index}:${issue.field}:${issue.action}`);
  for (const expected of ['0:evidenceIds:removed', '0:strength:corrected', '1:evidenceIds:dropped', '2:window:removed', '3:evidenceIds:removed', '4:system:dropped', '5:domain:dropped']) {
    assert.ok(actions.includes(expected), expected);
  }
  assert.equal(issues.filter((issue) => issue.index === 0 && issue.field === 'evidenceIds').length, 3, '금지 키·없는 값·남의 체계 근거를 각각 뺀다');
});

test('우선 체계: 기존 PRIORITY 를 그대로 읽고 돈·건강 리듬만 새로 둔다', () => {
  assert.deepEqual([...COUNCIL_PRIORITY.timing].sort(), ['astrology', 'saju', 'vedic']);
  assert.deepEqual([...COUNCIL_PRIORITY.relationship].sort(), ['sukuyo', 'ziwei']);
  assert.deepEqual(COUNCIL_PRIORITY.psychology, ['tarot']);
  assert.deepEqual(COUNCIL_PRIORITY.work, ['saju', 'ziwei']);
  assert.deepEqual(COUNCIL_PRIORITY.money, ['saju', 'ziwei']);
  assert.deepEqual(COUNCIL_PRIORITY.health, ['saju', 'vedic']);
});

test('매트릭스: 우선 체계로 결론을 내고 칸을 찬반으로 가른다', () => {
  const opinions = [
    opinion('saju', 'timing', 'advance', '강'), opinion('vedic', 'timing', 'advance'), opinion('tarot', 'timing', 'pause'),
    opinion('ziwei', 'timing', 'adapt'), opinion('saju', 'money', 'pause'), opinion('tarot', 'money', 'advance', '강'),
  ];
  const matrix = buildAgreementMatrix(opinions);
  const timing = matrix.domains.timing;
  assert.equal(timing.status, 'resolved');
  assert.equal(timing.conclusion, 'advance');
  assert.deepEqual(timing.basisSystems, ['saju', 'vedic']);
  assert.deepEqual(timing.cells, { saju: 'agree', ziwei: 'neutral', vedic: 'agree', sukuyo: 'none', astrology: 'none', tarot: 'conflict' });
  const legacy = buildFusionEvidenceCrossCheck(
    Object.fromEntries(['saju', 'vedic', 'tarot', 'ziwei'].map((system) => [`${system}Section`, { signals: [{ domain: 'timing', period: 'current',
      stance: opinions.find((o) => o.system === system && o.domain === 'timing').stance, summary: 'x', evidenceKeys: [opinion(system, 'timing').evidenceIds[0]] }] }])),
    context,
  );
  assert.equal(legacy.divergent[0].conclusion, timing.conclusion, '시기 결론은 기존 교차 검증과 같다');
  assert.equal(matrix.legacyCrossCheck.divergent[0].conclusion, 'advance');
  assert.equal(matrix.domains.money.conclusion, 'pause', '돈 영역은 사주·자미가 우선이다');
  assert.equal(matrix.domains.money.status, 'resolved', '기준 체계가 중이면 반대가 강해도 갈리지 않는다');
  assert.equal(matrix.domains.money.cells.tarot, 'conflict');
  assert.equal(matrix.domains.relationship.status, 'none');
  assert.ok(Object.values(matrix.domains.relationship.cells).every((cell) => cell === 'none'));
});

test('갈림 규칙: 우선 체계가 약이고 반대 체계가 강이면 split', () => {
  const split = buildAgreementMatrix([opinion('saju', 'work', 'advance', '약'), opinion('tarot', 'work', 'pause', '강')]).domains.work;
  assert.equal(split.status, 'split');
  assert.equal(split.splitReason, '기준 체계가 약한데 반대 체계가 강함');
  assert.deepEqual([split.cells.saju, split.cells.tarot], ['agree', 'conflict']);
  const held = buildAgreementMatrix([opinion('saju', 'work', 'advance', '중'), opinion('tarot', 'work', 'pause', '강')]).domains.work;
  assert.equal(held.status, 'resolved');
  const healthSplit = buildAgreementMatrix([opinion('saju', 'health', 'pause', '약'), opinion('vedic', 'health', 'pause', '약'), opinion('ziwei', 'health', 'advance', '강')]).domains.health;
  assert.equal(healthSplit.status, 'split', '확장 영역에도 같은 갈림 규칙');
  const conditional = buildAgreementMatrix([opinion('saju', 'timing', 'advance'), opinion('vedic', 'timing', 'pause')]).domains.timing;
  assert.equal(conditional.conclusion, 'conditional');
  assert.equal(conditional.status, 'split');
  assert.deepEqual([conditional.cells.saju, conditional.cells.vedic], ['conflict', 'conflict']);
  const single = buildAgreementMatrix([opinion('tarot', 'psychology', 'pause', '약'), opinion('saju', 'psychology', undefined, '강')]).domains.psychology;
  assert.equal(single.status, 'single');
  assert.equal(single.cells.saju, 'neutral');
});
