import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReview } from '../../scripts/lib/neo-review-generation.mjs';

function fixture(count=24) {
  const packet={
    facts:{pillars:{year:'乙亥',month:'己丑',day:'甲辰',hour:'乙丑'}},
    sections:Array.from({length:count},(_,i)=>'편지 주제 '+(i+1)),
  };
  const draft={
    pillars:packet.facts.pillars,subject:'가상 상담 편지',email:'안녕하세요. AI 상담 결과입니다.',
    pages:packet.sections.map((title,i)=>({title,
      paragraphs:Array.from({length:5},(_,j)=>i+'장 '+j+'번째 예시 '+ '일을 맡기 전에 책임 범위와 마감 시각을 함께 정해 두세요. '.repeat(5)),
    })),
  };
  const writes=[], audits=[], renders=[];
  const compose=async request=>{
    const {packet:p,instructions,schema}=request;
    const report={changes:instructions.map(instruction=>({instruction,applied:true,detail:'담당 장의 문장 수정'})),issues:[]};
    if(p.candidate) {
      audits.push(request);
      assert.deepEqual(schema.required,['changes','issues']);
      return report;
    }
    writes.push(request);
    const start=p.chapterStart-1;
    const pageSchema=schema.properties.draft.properties.pages;
    assert.equal(pageSchema.minItems,p.sections.length);
    assert.equal(pageSchema.maxItems,p.sections.length);
    assert.deepEqual(p.sections,packet.sections.slice(start,start+p.sections.length));
    assert.deepEqual(p.outline,packet.sections);
    const chunk=structuredClone(draft);
    chunk.pages=chunk.pages.slice(start,start+p.sections.length);
    if(start) chunk.email=chunk.subject='';
    return {draft:chunk,...report};
  };
  const render=async (_,d)=>{renders.push(d);return Buffer.from('mock-pdf');};
  return {packet,draft,compose,render,writes,audits,renders};
}

test('시간·분량 제한으로 끊긴 묶음만 나눠 순서대로 이어 쓴다',async()=>{
  const f=fixture(15);
  const calls=[];
  const result=await generateReview({...f,compose:async req=>{
    const {chapterStart,sections}=req.packet;
    if(chapterStart) calls.push([chapterStart,sections.length]);
    if(chapterStart===6 && sections.length===5) throw Object.assign(Error(),{code:'REVIEW_SPLIT'});
    return f.compose(req);
  }});
  assert.deepEqual(calls,[[1,5],[6,5],[6,3],[9,2],[11,5]]);
  assert.deepEqual(result.draft,f.draft);
  assert.equal(f.audits.length,1);
});

test('긴 원고는 4~5장씩 순서대로 쓰고 합본 한 번만 독립 검수한다',async()=>{
  for(const size of [16,21,24,29,81]) {
    const f=fixture(size);
    const result=await generateReview(f);
    assert.ok(f.writes.every(r=>r.packet.sections.length>=4&&r.packet.sections.length<=5));
    assert.deepEqual(f.writes.flatMap(r=>r.packet.sections),f.packet.sections);
    assert.deepEqual(result.draft,f.draft);
    assert.deepEqual(result.issues,[]);
    assert.deepEqual(f.renders,[result.draft]);
    assert.equal(f.audits.length,1);
    assert.equal(f.audits[0].previous,null);
    assert.deepEqual(f.audits[0].packet.candidate,result.draft);
    assert.equal(f.audits[0].packet.earlier,undefined);
  }
});

test('장과 메일 본문 한정 수정은 다른 변경을 버리고 실제 차이만 보고한다',async()=>{
  const f=fixture();
  const instructions=['메일 본문만 다듬기','8장만 구체화'];
  const result=await generateReview({...f,previous:f.draft,instructions,compose:async req=>{
    const r=await f.compose(req);
    if(r.draft) {
      r.draft.email='AI 상담을 편지로 보내드립니다.';
      r.draft.subject='범위 밖 변경';
      r.draft.pages.forEach(p=>{p.title+=' 새 제목';});
    }
    return r;
  }});
  assert.equal(f.writes.length,2);
  assert.deepEqual(result.diff.map(d=>d.title),['메일 본문','편지 주제 8']);
  assert.deepEqual(f.audits[0].previous,f.draft);
  assert.deepEqual(result.issues,[]);
  assert.equal(result.changes.length,2);
});

test('서로 다른 지시 중 하나만 실제로 반영하면 재시도 후에도 누락을 남긴다',async()=>{
  const f=fixture();
  const result=await generateReview({...f,previous:f.draft,instructions:['메일만 다듬기','8장만 수정'],compose:async req=>{
    const r=await f.compose(req);
    if (r.draft) {
      r.draft.email='새 AI 상담 메일입니다.';
      r.draft.pages=r.draft.pages.map(()=>({title:'',paragraphs:[]}));
    }
    return r;
  }});
  assert.equal(f.audits.length,2);
  assert.ok(f.writes.at(-1).issues.length);
  assert.equal(result.changes[1].applied,false);
  assert.ok(result.issues.length);
  assert.deepEqual(result.draft.pages,f.draft.pages);
});

test('응답 잘림·불완전한 묶음은 한 번만 재시도하고 조각을 검수나 PDF에 넘기지 않는다',async()=>{
  const f=fixture();
  let n=0;
  await assert.rejects(generateReview({...f,compose:async req=>{
    n++;
    if(n===1) throw Error('REVIEW_AI_INCOMPLETE');
    assert.ok(req.issues.length);
    const r=await f.compose(req);
    r.draft.pages.pop();
    return r;
  }}),/DRAFT_INVALID/);
  assert.equal(n,2);
  assert.equal(f.audits.length+f.renders.length,0);
});
