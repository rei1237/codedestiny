/** @jest-environment node */
import { CONCEPT_SAJU_PAIR_FIELDS, branchPairRelations, buildSajuPairEvidence } from '../../worker/lib/concept-consult/evidence/saju-pair.js';

// 두 사람 사주 근거 — 어댑터 결과 둘을 읽기만 한다. 엔진·LLM·DB 는 쓰지 않는다.
const adapter = (patch = {}) => ({
  source: 'saju-natal',
  pillars: { year: '경오', month: { ganji: '신사' }, day: '경진', hour: '경진' },
  tenGodsSummary: '비견이 가장 많습니다.',
  evidence: ['saju.dayMaster', 'saju.tenGods'],
  ...patch,
});
const partner = (patch = {}) => adapter({ pillars: { year: '임신', month: '계해', day: '을유', hour: '병술' }, tenGodsSummary: '정관이 가장 많습니다.', ...patch });
const build = (args = {}) => buildSajuPairEvidence({ me: adapter(), partner: partner(), meTimeKnown: true, partnerTimeKnown: true, ...args });
const factOf = (part, id) => part.facts.find((row) => row.id === id);

test('같은 입력은 언제나 같은 근거를 내고 필드 목록과 맞는다', () => {
  const part = build();
  expect(part).toEqual(build());
  expect(part.facts.map((row) => row.id)).toEqual([...CONCEPT_SAJU_PAIR_FIELDS]);
  expect(part).toMatchObject({ engine: 'saju', timing: [], unknown: [] });
});

test('두 일간의 관계와 오행의 생극 방향을 적는다', () => {
  const part = build();
  expect(factOf(part, 'pairDayMasters')).toMatchObject({ value: '나 경금, 상대 을목', detail: { me: '경', partner: '을', stemPair: '천간합' } });
  expect(factOf(part, 'pairElementFit')).toMatchObject({ value: '내 금이 상대 목을 누른다(극)', detail: { relation: '극', giver: 'me' } });
  expect(factOf(part, 'pairTenGods').detail).toEqual({ partnerToMe: '정재', meToPartner: '정관' });
  // 상대가 나를 살리는 쪽이면 방향이 뒤집힌다.
  const fed = factOf(build({ partner: partner({ pillars: { year: '임신', month: '계해', day: '기유', hour: '병술' } }) }), 'pairElementFit');
  expect(fed).toMatchObject({ value: '상대 토가 내 금을 살린다(생)', detail: { relation: '생', giver: 'partner' } });
});

test('같은 자리 지지끼리 합·충·형을 적는다', () => {
  expect(factOf(build(), 'pairClash')).toMatchObject({
    value: '일지 진·유 육합, 월지 사·해 충, 시지 진·술 충',
    detail: { day: { me: '진', partner: '유', relations: ['육합'] }, month: { relations: ['충'] }, year: { relations: [] }, hour: { relations: ['충'] } },
  });
  // 삼합은 왕지를 낀 두 글자만 반합으로 본다.
  expect(branchPairRelations('申', '子')).toEqual(['삼합']);
  expect(branchPairRelations('申', '辰')).toEqual([]);
  expect(branchPairRelations('寅', '巳')).toEqual(['형']);
  expect(branchPairRelations('午', '午')).toEqual(['자형']);
});

test('상대가 태어난 시간을 모르면 시지를 견주지 않고 모름으로 남긴다', () => {
  const part = build({ partner: partner({ pillars: { year: '임신', month: '계해', day: '을유', hour: '병술' } }), partnerTimeKnown: false });
  expect(part.unknown).toEqual(['partnerBirthTime']);
  expect(factOf(part, 'pairClash').detail.hour).toBeUndefined();
  expect(factOf(part, 'pairClash').plain).toContain('시지는 견주지 않았습니다');
  // 어댑터가 시간 모름 표시를 붙였으면 인자가 참이어도 모름이다.
  expect(build({ me: adapter({ evidence: ['saju.tenGods', 'saju.birth_time_unknown'] }) }).unknown).toEqual(['birthTime']);
});

test('상대의 십성 분포는 어댑터가 계산 표시를 붙였을 때만 낸다', () => {
  expect(factOf(build(), 'partnerTenGods')).toMatchObject({ value: '정관이 가장 많습니다.', source: 'saju.partner.tenGods' });
  expect(factOf(build({ partner: partner({ evidence: ['saju.dayMaster'] }) }), 'partnerTenGods')).toBeUndefined();
});

test('명식을 읽을 수 없으면 근거를 지어내지 않는다', () => {
  expect(build({ partner: partner({ pillars: { year: '임신', month: '계해', day: '', hour: null } }) }).facts).toEqual([]);
  expect(buildSajuPairEvidence().facts).toEqual([]);
});
