import assert from 'node:assert/strict';
import test from 'node:test';
import {reviewReading} from '../../worker/lib/review-reading.js';

const birthInfo={name:'김해솔',birthDate:'1994-04-22'};
const row={birthInfo,consultation:{situation:'기타 개인 질문',questions:[{text:'도담과 승진을 원합니다'}]}};
const read=(lines,input=row)=>reviewReading([{title:'관계의 속도',paragraphs:lines}],input,'codex',null,true);
const neutral='대운이 바뀔 때는 변화의 속도를 천천히 살펴보세요.';
test('compare identical bodies without counting whitespace, labels or chapter headings',()=>{
  const ordinary=[neutral,'앞으로 3개월 동안 일지(日支)의 변화를 천천히 기록해 보세요.',
    '“관계의 속도”를 살피며 최선을 다해 보세요.', '목의 기운이 강하면 새로운 일을 시작할 때 힘이 붙어요.',
    '재성의 흐름을 읽을 때는 지출 습관을 함께 봅니다.'];
  const tail='님은 하루에 3번 주위를 살펴보세요.';
  const lines=[...ordinary,'김해솔'+tail,'test@example.invalid 이메일로 받은 조언을 기억해 보세요.','영업팀 연봉은 삼천만원이에요.'];
  const result=read(lines);
  const stats=result.maskStats;
  const p=result.chapters[0].paragraphs;
  assert.deepEqual(p,[...ordinary,'[가림]'+tail,'[가림] 이메일로 받은 조언을 기억해 보세요.','[문장 가림]']);
  assert.equal(result.chapters[0].title,'관계의 속도');
  const count=items=>Array.from(items.join('').replace(/\s/gu,'')).length;
  assert.equal(stats.bodyVisiblePercent,Math.round(1000*count([...ordinary,tail,' 이메일로 받은 조언을 기억해 보세요.'])/count(lines))/10);
  assert.ok(stats.previousVisiblePercent<stats.bodyVisiblePercent);
  assert.equal(stats.previousHiddenTitles,1);
  assert.equal(stats.hiddenTitles,0);
  assert.equal(stats.bodySentences,lines.length);
  assert.equal(stats.hiddenSentences,1);
  assert.equal(stats.maskedSentences,2);
});
test('separate names, quoted situations and ambiguous numeric continuations are held',()=>{
  for(const line of ['이서연 이야기를 들어 보세요.','정가람 이야기를 들어 보세요.',
    '도 담과 미래를 정리해 보세요.', '도담이는 계획을 천천히 정리해 보세요.',
    '그분이 “일을 잠시 쉬고 있습니다”라고 하셨어요.','010 00\n00 0000입니다.','봄빛로 37길 11입니다.']){
    const result=read([neutral,line]);
    assert.equal(result.chapters[0].paragraphs[1].trim(),'[문장 가림]',line);
  }
  assert.equal(read(['개인 정보는 010 00\n00 0000입니다.'],{birthInfo}).chapters,null);
});
