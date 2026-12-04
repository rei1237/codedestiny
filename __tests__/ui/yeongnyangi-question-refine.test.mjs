import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const built=await build({stdin:{contents:"export * from './worker/yeongnyangi/fortune/ask/question-refine';export {questionTopics} from './worker/yeongnyangi/fortune/ask/question-policy';",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

test('답하기 어려운 질문을 찾아 답할 수 있는 질문 2~3개로 다시 제안한다', () => {
 const cases=[
  ['그 사람 속마음이 뭘까요?','mind_reading'],['재회 언제 연락 올까요?','exact_date'],['시험 무조건 붙을까요?','guarantee'],
  ['올해 대박 날까요?','guarantee'],['주식 지금 사도 될까요?','investment'],['허리 수술 해야 할까요?','medical'],
  ['소송을 걸어야 할까요?','legal'],['코인 언제 오를까요?','investment'],['운세','vague'],['연애도 궁금하고 그리고 이직도 할까요?','multi'],
 ];
 for(const [question,issue] of cases){
  const r=m.refineQuestion(question);
  assert.ok(r.issues.includes(issue),`${question} → ${issue}`);
  assert.ok(r.suggestions.length>=2&&r.suggestions.length<=3,question);
  assert.equal(new Set(r.suggestions.map(s=>s.kind)).size,r.suggestions.length,'형태가 서로 다르다');
  assert.ok(r.suggestions.every(s=>!s.text.includes(question)),'원문을 복사하지 않는다');
  assert.ok(r.suggestions.every(s=>/요[?.]$/.test(s.text)),'해요체로 끝난다');
 }
 assert.equal(m.refineQuestion('허리 수술 해야 할까요?').category,'health');
 assert.equal(m.refineQuestion('주식 지금 사도 될까요?').category,'money');
});

test('답할 수 있는 질문과 위기 질문에는 카드를 띄우지 않는다', () => {
 assert.deepEqual(m.refineQuestion('이직 제안을 받았어요. 남을지 옮길지 고민돼요.').suggestions,[]);
 assert.deepEqual(m.refineQuestion('부탁을 거절하지 못해 늘 제 일만 늦어져요. 어떻게 말하면 좋을까요?').suggestions,[]);
 assert.deepEqual(m.refineQuestion('연인과 자주 다투는데 제 말버릇에서 고칠 점이 있을까요?').issues,[],'키워드가 적어도 구체적인 긴 질문은 모호하지 않다');
 const crisis=m.refineQuestion('요즘 죽고 싶어요');
 assert.equal(crisis.crisis,true);
 assert.deepEqual(crisis.suggestions,[]);
 for(const t of m.questionTopics.filter(t=>t.example))assert.deepEqual(m.refineQuestion(t.example).issues,[],`기존 예시: ${t.example}`);
});

test('빈칸 질문은 채운 값만 넣고, 비운 칸은 이름을 남긴다', () => {
 const q=m.QUESTION_BLANKS.job_change;
 assert.equal(m.composeBlank(q,{'옮길 곳':' 스타트업 '}),'지금 회사에 남는 것과 스타트업으로 가는 것 중, 가장 중요한 조건을 기준으로 어느 쪽이 나을까요?');
 assert.ok(Object.values(m.QUESTION_BLANKS).every(b=>b.blanks.every(x=>b.text.includes(`{${x}}`))));
 assert.equal(m.sampleQuestions('love','예시').length,3);
});

test('다듬기는 클라이언트 순수 함수다: 네트워크·저장소·분석 호출이 없다', () => {
 const src=readFileSync('worker/yeongnyangi/fortune/ask/question-refine.ts','utf8');
 assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|gtag|track\(|sendBeacon/);
 const entry=readFileSync('app/yeongnyangi/_components/QuestionEntry.tsx','utf8');
 assert.doesNotMatch(entry,/fetch\(|gtag|track\(|sendBeacon|history\.|location\./);
});
