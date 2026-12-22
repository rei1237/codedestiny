import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentLuckEvidence, documentLuckGuidance } from '../../worker/lib/saju-document-luck.js';
import { buildSajuCounselPromptPrefix } from '../../worker/lib/saju-ai-counsel.js';

test('운의 인성이 직접 합할 때와 원국 인성에 닿을 때를 구별한다', () => {
  const pillars = { year:'庚午', month:'乙酉', day:'壬辰', hour:'乙巳' };
  const yearlyLuck = [{year:2029,pillar:'己酉'},{year:2030,pillar:'庚戌'},{year:2035,pillar:'乙卯'}];
  const result = documentLuckEvidence({pillars,yearlyLuck});
  assert.equal(result.periods[0].incoming[0].tenGod,'정인');
  assert.equal(result.periods[0].incoming[0].label,'진유합');
  assert.equal(result.periods[1].incoming[0].tenGod,'편인');
  assert.equal(result.periods[2].incoming.length,0);
  assert.equal(result.periods[2].existing[0].target,'庚');
  assert.ok(result.natal.some(hit=>hit.label==='을경합'));
});

test('지지 합과 같은 주의 천간 인성을 섞지 않고 확인된 기간에만 대운·세운과 잇는다',()=>{
  const pillars={day:'壬子'};
  const monthlyLuck=[{start:{year:2027,month:1,day:5},pillar:'辛丑'}];
  const yearlyLuck=[{year:2026,pillar:'丙戌'},{year:2027,pillar:'丁亥'}];
  const majorLuck=[{pillar:'丙子',startDate:'2027-02-01',endDate:'2037-01-31'}];
  assert.deepEqual(documentLuckEvidence({pillars,monthlyLuck,majorLuck}).periods,[]);
  const p=documentLuckEvidence({pillars,monthlyLuck,yearlyLuck,majorLuck}).periods;
  assert.deepEqual(p[0].incoming.map(h=>[h.label,h.position]),[['병신합','세운']]);
  majorLuck[0].startDate='2026-12-01';
  assert.equal(documentLuckEvidence({pillars,monthlyLuck,majorLuck}).periods[0].incoming[0].position,'대운');
  // 乙庚合金 does not imply an incoming 資源 for a fire day master.
  assert.deepEqual(documentLuckEvidence({pillars:{day:'丙戌',month:'乙丑'},yearlyLuck:[{year:2030,pillar:'庚戌'}]}).periods[0].incoming,[]);
});

test('문서와 부동산 사주 질문에만 유료 상담 지침을 싣는다',()=>{
  const question='상가 매매와 문서운을 알고 싶습니다.';
  const guard=documentLuckGuidance(question);
  assert.match(guard,/대운/);
  assert.ok(buildSajuCounselPromptPrefix({question}).includes(guard));
  assert.ok(!buildSajuCounselPromptPrefix({question:'진로가 궁금해요'}).includes(guard));
});
