import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare } from '../../scripts/neo-briefing.mjs';
import { documentHtml, review } from '../../scripts/lib/neo-briefing-pdf.mjs';
import { calculateZiweiConsumerChart } from '../../worker/lib/ziwei-consumer-chart.js';
import { buildZiweiDomainBriefLines, getZiweiPromptTemplate } from '../../worker/lib/ziwei-ai-prompt-templates.mjs';
import { buildZiweiPersonalityContextLines } from '../../worker/lib/ziwei-personality-context.js';
import { ZIWEI_V2_GROUP_SPECS, ZIWEI_V2_SECTION_RULES } from '../../worker/lib/ziwei-ai-delivery-v2.js';

const order = {
  state:'received', deliveryMode:'manual_email', locale:'ko', payment:{status:'paid'},
  birth:{ date:'1990-01-01', calendar:'lunar', leapMonth:false, time:'13:30', timeUnknown:false },
  questions:[{ readingMode:'saju', chartReading:false, text:'이직 시기가 궁금해요. sample@example.org' }],
  email:'operator@example.org', context:'문의 010-0000-0000',
};
const day = '2026-12-20';
test('미결제·차단·취소·완료·정정·추가 풀이를 기본 건으로 처리하지 않는다', async () => {
  for (const patch of [
    {payment:{status:'pending'}},{payment:{status:'paid',blocked:true}},{state:'cancelled'},
    {cancellationRequestedAt:day},{manualDelivery:{sentAt:day}},{contentDeletedAt:day},
    {locale:'en'},{deliveryMode:'legacy'},
    {questions:[]},{questions:Array(11).fill(order.questions[0])},
    {birth:{...order.birth,gender:'bad'}},{birth:{...order.birth,birthPlace:{name:'서울'}}},
    ...[{correction:'정정'},{chartReading:true},{readingMode:'ziwei'}].map(q=>({questions:[order.questions[0],{...order.questions[0],...q}]})),
  ]) await assert.rejects(prepare({...order,...patch},day),/CHECK_ORDER/);
});
test('영냥이 음력 변환·공통 명식·다음 해 월운·네오 문체를 가져오고 연락처와 대운을 제외한다', async () => {
  const p = await prepare(order,day);
  assert.equal(p.sections.length,21);
  assert.equal(p.editorial.version,'destiny-book-v7');
  assert.equal(p.facts.assumedSeoul,true);
  assert.equal(p.facts.correctionMinutes,-32);
  assert.equal(p.facts.ziwei.hourBranch,p.facts.pillars.hour[1]);
  assert.equal(p.facts.ziwei.palaces.length,12);
  assert.ok(p.facts.gyeokguk.finalGyeokguk);
  assert.equal(typeof p.facts.strengthHeuristic.isStrong,'boolean');
  assert.match(p.persona,/네오/);
  assert.ok(p.facts.monthlyLuck.some(m=>m.start.year===2027 && m.start.month===7));
  assert.doesNotMatch(JSON.stringify(p),/example\.org|010-0000|majorLuck|minorLuck|dayun_now|순행|역행/);
  const solar = await prepare({...order,birth:{...order.birth,calendar:'solar',date:'1990-01-27'}},day);
  assert.deepEqual(p.facts.pillars,solar.facts.pillars);
  const d = {
    pillars:p.facts.pillars, subject:'전략 편지', email:'안녕하세요, 네오입니다. AI 상담 결과를 보내드립니다.',
    pages:p.sections.map((s,i)=>({
      title:s,paragraphs:[0,1,2,3].map(n=>s+' 예시 '+i+'-'+n+' 확인할 자료 <script> '+ '마음의 부담을 살피고 맡을 업무를 확인합니다. '.repeat(7)),
    })),
  };
  const html = documentHtml(p,d,'');
  assert.match(html,/&lt;script&gt;/);
  assert.doesNotMatch(html,/<script>/);
  assert.throws(()=>review(p,{...d,pillars:{}}),/CHECK_PILLARS/);
  assert.throws(()=>review(p,{...d,email:'당신의 일주는 갑자이고 당신의 일주는 병인입니다.'}),/SAJU_PILLAR_CONTRADICTION/);
  assert.throws(()=>review(p,{...d,pages:d.pages.slice(1)}),/CHECK_CHAPTERS/);
  assert.throws(()=>review(p,{...d,email:'AI가 무조건 성공합니다'}),/CHECK_COPY/);
});

test('기존 신청의 상대 생시 미상은 세 기둥만 별도로 쓰며 신청자 자료와 장 수가 같다', async()=>{
  const partnerBirth={date:'1994-03-01',calendar:'solar',timeUnknown:true,time:'13:45',name:'상대원자료',gender:'male'};
  const single=await prepare(order,day);
  const together=await prepare({...order,partnerBirth},day);
  const {partner,...self}=together.facts;
  assert.deepEqual(self,single.facts);
  assert.deepEqual(together.sections,single.sections);
  assert.deepEqual(together.customer,single.customer);
  assert.equal('partner' in single.facts,false);
  assert.equal(partner.timeUnknown,true);
  assert.deepEqual(partner.pillars,{year:'甲戌',month:'丙寅',day:'丙戌'});
  assert.equal(partner.dayMaster,'丙');
  assert.equal(Object.values(partner.fiveElements.counts).reduce((a,b)=>a+b,0),6);
  assert.doesNotMatch(JSON.stringify(partner),/hour|gender|majorLuck|yearlyLuck|ziwei/);
  assert.doesNotMatch(JSON.stringify(together),/1994-03-01|13:45|상대원자료/);
  assert.match(together.constraints,/상대는 생시 미상/);
});

test('신규 주문의 배우자 명식은 일주 검증에 섞이지 않으며 신청자의 모순은 계속 차단한다', async()=>{
  const birth={...order.birth,gender:'female'};
  const partnerBirth={date:'1994-03-01',calendar:'solar',timeUnknown:false,time:'13:45'};
  const p=await prepare({...order,birth,partnerBirth},day);
  assert.equal(p.facts.partner.pillars.hour,'乙未');
  assert.equal(p.facts.partner.tenGodsByPillar.hour.stemTenGod,'정인');
  assert.equal(p.facts.partner.pillars.day,'丙戌');
  assert.notEqual(p.facts.pillars.day,p.facts.partner.pillars.day);
  assert.ok(p.facts.majorLuck.length);
  assert.doesNotMatch(JSON.stringify(p.facts.partner),/majorLuck|minorLuck|gender|1994-03-01|13:45/);
  const draft={
    pillars:p.facts.pillars,subject:'두 사람의 대화',email:'AI 상담 안내입니다. 배우자의 일주는 병술입니다.',
    pages:p.sections.map((title,i)=>({title,paragraphs:[1,2,3,4].map(n=>
      i+'장 '+n+'번째 예시 '+'가까운 사람과 중요한 결정을 의논할 때는 서로 원하는 것을 먼저 이야기해 보세요. '.repeat(4))})),
  };
  assert.doesNotThrow(()=>review(p,draft));
  assert.throws(()=>review(p,{...draft,email:'AI 상담입니다. 당신의 일주는 병술입니다.'}),/SAJU_PILLAR_CONTRADICTION/);
  await assert.rejects(prepare({...order,partnerBirth:{...partnerBirth,time:null}},day),/CHECK_PARTNER_BIRTH/);
});

test('기본 자미두수와 같은 명반·주제·성향·장별 지침을 쓰고 심층 질문을 구분한다', async () => {
  const birthPlace = {name:'부산',latitude:35.18,longitude:129.08,timezone:'Asia/Seoul'};
  const birth = {...order.birth,gender:'female',birthPlace};
  const question = {text:'부동산을 매매하는 시기와 준비가 궁금해요.',readingMode:'saju_ziwei'};
  const p = await prepare({...order,birth,questions:[question]},day);
  const basic = calculateZiweiConsumerChart({
    birthDate:'1990-01-27',birthTime:birth.time,calendarType:'solar',birthPlace,gender:birth.gender,
  },{year:2026});
  const z = p.facts.ziwei;
  const guide = p.editorial.ziweiConsultation;
  const lastMonth = z.propertyMonths.find(m=>m.lunarYear===2026 && m.lunarMonth===12);
  assert.equal(lastMonth.start,'2027-01-08');
  assert.equal(lastMonth.end,'2027-02-06');
  assert.equal(lastMonth.stem,'신');
  assert.ok(lastMonth.marks.some(mark=>mark.startsWith('문창 화기')));
  assert.equal(z.propertyMonths.filter(m=>m.lunarYear===2027 && m.palace==='전택궁').length,1);
  assert.equal(p.sections.length,29);
  assert.equal(p.facts.assumedSeoul,false);
  assert.equal(p.facts.correctionMinutes,-24);
  assert.equal(z.hourBranch,p.facts.pillars.hour[1]);
  assert.ok(p.facts.majorLuck.length && z.majorLuck.length && z.minorLuck.length);
  assert.deepEqual(z.fourTransformations,basic.fourTransformations);
  assert.deepEqual(z.yearlyTimeline.map(t => t.year),[2026,2027]);
  for (const [i, palace] of basic.palaces.entries()) {
    for (const key of ['name','mainStars','assistantStars','maleficStars','earthlyBranch','transformations','selfTransformations']) {
      assert.deepEqual(z.palaces[i][key],palace[key]);
    }
    assert.ok(z.palaces[i].facing && z.palaces[i].trines.length === 2);
  }
  assert.deepEqual(guide.personality,buildZiweiPersonalityContextLines(basic));
  assert.deepEqual(guide.sectionRules,ZIWEI_V2_SECTION_RULES);
  assert.deepEqual(guide.groups.map(g => g.sections),ZIWEI_V2_GROUP_SPECS.map(g => g.sections));
  assert.deepEqual(guide.overall.guide,buildZiweiDomainBriefLines(getZiweiPromptTemplate('overall')));
  assert.deepEqual(guide.topics[0].guide,buildZiweiDomainBriefLines(getZiweiPromptTemplate('property')));
  const mixed = await prepare({...order,questions:[order.questions[0],question],goodPeriod:'2012년',difficultPeriod:'2009년~2012년'},'2026-01-01');
  assert.equal(mixed.sections.length,34);
  assert.deepEqual(mixed.customer.questions.map(q => q.readingMode),['saju','saju_ziwei']);
  assert.deepEqual(mixed.facts.historicalYears.map(t => [t.year,t.pillar]),[[2009,'己丑'],[2012,'壬辰']]);
  assert.deepEqual(mixed.facts.yearlyLuck.map(t => t.year),[2025,2026,2027]);
  assert.equal(mixed.facts.monthlyLuck[0].start.year,2025);
  assert.equal(mixed.facts.monthlyLuck.at(-1).start.month,12);
  assert.equal(mixed.facts.monthlyLuck.at(-1).start.year,2027);
  assert.doesNotMatch(JSON.stringify(mixed.facts),/majorLuck|minorLuck|순행|역행/);
});
