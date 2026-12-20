import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildHumanDesignReportPlan} from '../../lib/human-design/report-plan.js';
import {readStoredSections} from '../../worker/lib/review-stored-sections.js';
import {countHumanDesignSections} from '../../worker/lib/review-purchases.js';
import {readReviewBody} from '../../worker/routes/review-operations.js';

const original=JSON.parse(readFileSync(new URL('../fixtures/human-design/report-sample.ko.json',import.meta.url)));
const source={id:'human-design',collection:'humanDesignReports'};
const row={_id:'isolated-id',id:'isolated-report',userId:'synthetic',updatedAt:new Date('2026-12-01')};
const match={source,row,item:{resultId:row._id,access:'열람 가능'},user:{},settled:true,library:true,completed:true,accessEvidence:true};
function fixture() {
  const report=structuredClone(original);
  const ids=report.sections.flatMap(c=>[...c.evidence,...c.subsections.map(sub=>sub.id)]).filter(id=>!id.startsWith('topic:'));
  report.basis={chart:{birthInput:{birthDate:'1990-03-21',birthTime:'08:20'}},allowed:{all:ids}};
  return report;
}
function inspect(report,decision=null) {
  const db={collection(name){
    assert.equal(name,source.collection);
    return {findOne:async(query,{projection})=>{
      const filter=query.$and[1];
      assert.deepEqual([filter._id,filter.id,filter.userId,filter.updatedAt],[row._id,row.id,row.userId,row.updatedAt]);
      assert.equal(filter.status,'completed');
      assert.equal(filter.deletedAt,null);
      assert.equal(filter.revokedAt,null);
      assert.ok(filter.refundStatus.$nin.includes('refunded'));
      for(const field of ['basis','basis.chart','basis.chart.birthInput','basis.chart.birthInput.latitude',
        'basis.chart.birthInput.longitude','sections','sections.issues','generationError','lock']) assert.ok(!projection[field]);
      assert.equal(projection['basis.chart.birthInput.birthDate'],1);
      assert.equal(projection['basis.chart.birthInput.birthTime'],1);
      return structuredClone(report);
    }};
  }};
  return readReviewBody(match,{decision:async()=>decision},db);
}

test('휴먼디자인 원본 18장의 제목·본문·하위 설명·요점은 웹/PDF 본문 순서로 표시한다',async()=>{
  const report=fixture();
  report.sections.reverse();
  const result=await inspect(report);
  assert.equal(result.reason,null);
  assert.equal(result.chapters.length,18);
  const expected=buildHumanDesignReportPlan(original,{}).chapters;
  for(const [i,chapter] of result.chapters.entries()){
    const fromCustomer=expected[i];
    assert.equal(chapter.title,fromCustomer.key==='conditioningShadow'?'조건화 · 그림자 패턴':fromCustomer.title);
    const prose=fromCustomer.blocks.flatMap(b=>{
      if(['lead','paragraph','quote'].includes(b.kind))return [b.text];
      if(['steps','insight','summary'].includes(b.kind))return b.items.map(item=>item.text || item);
      return [];
    });
    assert.deepEqual(chapter.paragraphs.filter(text=>prose.includes(text)),prose);
  }
  const text=JSON.stringify(result);
  assert.match(text,/지 센터/);
  assert.match(text,/의사결정/);
  assert.doesNotMatch(text,/1990-03-21|08:20|birthInput|allowed|isolated-report|topic:|center:|providerCallCount/);
});

test('휴먼디자인은 출생 원본·버전·검증된 차트 식별자·소유자 없이는 열지 않는다',async()=>{
  for(const invalidate of [
    r=>delete r.basis,r=>delete r.basis.chart.birthInput.birthDate,r=>delete r.basis.chart.birthInput.birthTime,
    r=>delete r.basis.allowed,r=>r.basis.allowed.all=[],r=>r.contractVersion='unknown',
    r=>r.sections[0].order=12,r=>r.sections[6].subsections[0].id='center:UNKNOWN',
    r=>r.sections[12].subsections[0].id='topic:unverified',r=>r.sections[0].truncated=true,
    r=>r.birthInfo={birthDate:'2001-01-01'}
  ]) {
    const report=fixture();
    invalidate(report);
    assert.equal((await inspect(report)).chapters,null,String(invalidate));
  }
  for (const field of ['_id','id','userId','updatedAt']) {
    assert.equal(await readStoredSections({}, {source,row:{...row,[field]:null}}),null);
  }
});

test('자유 서술·고객 질문·거부 결정은 기존 개인정보 검사에 맡기고, 보류된 장은 제외한다',async()=>{
  for(const change of [
    r=>r.sections[0].body+=' https://example.invalid',
    r=>r.sections[7].subsections[0].title='topic:love',
    r=>r.sections[0].keyPoints.push('김가람님 확인'),
    r=>r.question='지인의 개인정보가 든 질문',r=>r.locale='en'
  ]) {
    const report=fixture();
    change(report);
    assert.equal((await inspect(report)).reason,'privacy',String(change));
  }
  assert.equal((await inspect(fixture(),{approved:false})).reason,'privacy');
  const report=fixture();
  report.sections[0].status='pending';
  report.sections[0].body='공개되지 않은 임시 본문';
  report.sections[1].status='degraded';
  report.sections[1].body+=' 1990-03-21 08:20';
  const result=await inspect(report);
  assert.equal(result.chapters.length,17);
  assert.match(result.checks.at(-1).issues[0],/18개 장.*17개/);
  assert.match(JSON.stringify(result),/가림/);
  assert.doesNotMatch(JSON.stringify(result),/공개되지 않은 임시 본문|1990-03-21|08:20/);
});

test('중복 제거로 비워진 하위 설명은 고객 화면과 같이 생략하고 검수에 표시한다',async()=>{
  const report=fixture();
  const sub=report.sections[6].subsections[0];
  sub.title='생략된 하위 제목';
  sub.body='  ';
  const result=await inspect(report);
  assert.equal(result.reason,null);
  assert.equal(result.chapters.length,18);
  assert.doesNotMatch(JSON.stringify(result),/생략된 하위 제목/);
  assert.equal(result.checks.at(-1).status,'확인 필요');
  assert.match(result.checks.at(-1).issues[0],/하위 설명이 1개/);
  assert.equal((await inspect(report,{approved:false})).reason,'privacy');
  sub.body=null;
  assert.equal((await inspect(report)).reason,'unavailable');
  sub.body='';
  sub.id='center:UNKNOWN';
  assert.equal((await inspect(report)).reason,'unavailable');
});

test('휴먼디자인 생성 자리와 중복 장은 저장된 장으로 중복 집계하지 않는다',()=>{
  const {sections,contractVersion}=fixture();
  const keys=sections.map(s=>s.key);
  const count=readyKeys=>countHumanDesignSections({contractVersion,readyKeys,incomplete:false,hasBody:true});
  assert.deepEqual(count([]),{expected:18,actual:0,incomplete:false,hasBody:false});
  assert.deepEqual(count(keys),{expected:18,actual:18,incomplete:false,hasBody:true});
  assert.equal(count([...keys.slice(1),keys[1],'unknown']).actual,17);
  assert.equal(countHumanDesignSections({contractVersion:'unknown',readyKeys:keys}).incomplete,true);
});
