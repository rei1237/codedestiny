import { buildRelationshipAnalysis, buildRelationshipPrompt, normalizeRelationshipContext, prepareKarmaPair } from '../../worker/lib/karma-relationship-analysis.js';

test('excludes absent and omitted chart facts and preserves provisional evidence', () => {
  const analysis = buildRelationshipAnalysis({ scene: 'Repeated demands' }, {
    saju: { confidence: 'full', data: { dayMaster: '갑', strength: {}, unrelated: 'never export' } },
    western: { confidence: 'provisional', provisionalFields: ['moon'], omittedFields: ['corePlanets'], data: { moon: { sign: 'Cancer' }, corePlanets: ['not reliable'] } },
    vedic: { confidence: 'none', data: { nakshatra: 'must not appear' } },
  });
  expect(analysis.evidence.saju.basisPaths).toEqual(['dayMaster']);
  expect(analysis.evidence.western.basisPaths).toEqual(['moon']);
  expect(analysis.evidence.western.provisionalFields).toEqual(['moon']);
  expect(analysis.evidence.vedic).toBeUndefined();
  expect(analysis.partnerChartAvailable).toBe(false);
  const prompt = buildRelationshipPrompt(analysis, 'chapter-12');
  expect(prompt).not.toContain('7일');
  expect(prompt).toContain('대신 할 작은 행동');
  expect(prompt).toContain('지속·거리두기·정리');
  expect(prompt).not.toContain('not reliable');
  expect(buildRelationshipPrompt(analysis, 'chapter-07')).toBe('');
});

test('blank context is omitted and invalid input is rejected rather than silently lost', () => {
  expect(normalizeRelationshipContext({ person: '  ' })).toEqual({ ok: true, context: null });
  expect(normalizeRelationshipContext({ person: {}, scene: 'test' }).ok).toBe(false);
  expect(normalizeRelationshipContext([]).ok).toBe(false);
  expect(normalizeRelationshipContext({ wish: 'x'.repeat(241) }).ok).toBe(false);
  expect(normalizeRelationshipContext({ person: ' A ', secret: 'ignored' }).context).toEqual({ person: 'A' });
  expect(buildRelationshipPrompt(buildRelationshipAnalysis(null), 'chapter-05')).toContain('특정 상대의 자료가 없습니다');
});

const place = { timezone: 'Asia/Seoul', longitude: 126.978 };
const me = { birthDate: '1990-03-02', birthTime: '12:20', birthPlace: place, calendarType: 'solar', birthTimeUnknown: false };
const other = { ...me, birthDate: '1994-05-16', birthTime: '17:15' };
const paired = { consultationMode: 'pair', partnerConsent: true, partnerBirthInfo: other };

test('two real natal charts produce directional compatibility without forwarding raw partner data', () => {
  const input = { ...paired, partnerBirthInfo: { ...other, name: 'PRIVATE', pillars: { day: 'spoofed' } }, pair: { facts: ['spoofed'] } };
  const result = prepareKarmaPair(input, me);
  expect(result.ok).toBe(true);
  expect(result.input.partnerBirthInfo).toEqual(other);
  const byId = Object.fromEntries(result.pair.facts.map(row => [row.id, row]));
  expect(byId.pairDayMasters.value).toBe('나 병화, 상대 임수');
  expect(byId.pairElementFit.detail).toMatchObject({ relation: '극', giver: 'partner' });
  expect(byId.pairClash.detail.hour).toBeDefined();
  expect(byId.pairTenGods.detail).toEqual({ partnerToMe: '편관', meToPartner: '편재' });
  const analysis = buildRelationshipAnalysis({ relationship: '직장 동료' }, {}, result.pair);
  for (const id of ['chapter-01', 'chapter-05', 'chapter-12', 'follow_up']) {
    const prompt = buildRelationshipPrompt(analysis, id);
    expect(prompt).toContain('나 병화, 상대 임수');
    expect(prompt).toContain('직장 동료');
    expect(prompt).not.toMatch(/PRIVATE|spoofed|1994-05-16|17:15|Asia\/Seoul|7일/);
  }
});

test('unknown times omit both hour branches and lunar inputs use the calendar engine', () => {
  const first = prepareKarmaPair(paired, { ...me, birthTimeUnknown: true });
  const second = prepareKarmaPair({ ...paired, partnerBirthInfo: { ...other, birthTimeUnknown: true } }, me);
  for (const result of [first, second]) {
    expect(result.pair.facts.find(row => row.id === 'pairClash').detail.hour).toBeUndefined();
    expect(result.pair.unknown).toHaveLength(1);
  }
  expect(second.input.partnerBirthInfo.birthTime).toBe('');
  const lunar = prepareKarmaPair({ ...paired, partnerBirthInfo: { ...other, calendarType: 'lunar', birthDate: '2023-02-01', isLeapMonth: true } }, me);
  const solar = prepareKarmaPair({ ...paired, partnerBirthInfo: { ...other, birthDate: '2023-03-22' } }, me);
  expect(lunar.ok).toBe(true);
  expect(lunar.pair).toEqual(solar.pair);
});

test('a missing, invalid or unconsented second chart never falls back to personal mode', () => {
  for (const invalid of [
    { consultationMode: 'pair' }, { ...paired, consultationMode: 'personal' }, { ...paired, partnerConsent: false },
    { ...paired, consultationMode: 'unknown' }, { partnerBirthInfo: other },
    ...[{ birthDate: '1994-02-30' }, { birthTime: '25:00' }, { birthTimeUnknown: 'yes' }, { calendarType: 'lunar', isLeapMonth: true, birthDate: '2023-03-01' },
      { birthPlace: { ...place, longitude: 181 } }, { birthPlace: { ...place, timezone: 'No/Such' } }].map(fields => ({ ...paired, partnerBirthInfo: { ...other, ...fields } })),
  ]) expect(prepareKarmaPair(invalid, me).ok).toBe(false);
});
