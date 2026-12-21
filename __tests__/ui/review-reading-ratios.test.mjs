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

test('keep domain prose and isolate uncertain terms without ever returning an unknown name',()=>{
  const common=['본명숙(本命宿)의 관계를 천천히 살펴보세요.', '현재의 정체성과 방향성을 확인하세요.',
    '상승궁의 흐름을 읽고 차분한 마음을 유지하세요.', '지 센터에서 방향을 잡는 연습을 합니다.',
    '강인한 추진력의 이면에 일간(日干)의 힘이 있습니다.'];
  const result=read([...common,'명궁(未詳語)의 흐름을 천천히 살펴보세요.',
    '정체성(Confidential)의 방향을 생각해 보세요.', '이름은 정체성(Confidential)입니다.',
    '본명은 김가람이에요.','친구 이서연과 대화를 해 보세요.']);
  assert.deepEqual(result.chapters[0].paragraphs,[...common,'명궁([가림])의 흐름을 천천히 살펴보세요.',
    '정체성([가림])의 방향을 생각해 보세요.','[문장 가림]','[문장 가림]','[문장 가림]']);
});
test('generic structured advice remains readable while identifying context stays held',()=>{
  for(const [product,input] of [['fusion',{generationSnapshot:{input:birthInfo}}],['new-year',{birthInfo}],['human-design',{birthInfo}]]){
    const plain=['현재의 정체성과 방향성을 확인하세요.','마음의 중심을 잡으며 천천히 행동하세요.','스스로에게 질문을 건네 보세요.','긍정적인 방향으로 힘을 모으세요.'];
    const result=reviewReading([{title:'올해의 선택',paragraphs:[...plain,'이서연 이야기를 들어 보세요.', '별빛연구소에서 계약직으로 근무하고 있습니다.','010 00\n00 0000입니다.']}],input,product,null,true);
    assert.deepEqual(result.chapters[0].paragraphs.slice(0,plain.length),plain);
    assert.doesNotMatch(JSON.stringify(result.chapters),/이서연|별빛|계약직|010|0000/u);
  }
});

test('self-contained guidance survives shared interests, generic relationships and branch homonyms',()=>{
  const input={...row,consultation:{questions:['앞으로 연애운이 어떤지 궁금합니다. 친구와의 관계도 알고 싶어요.']}};
  const plain=['친구와의 관계는 서로 기대하는 지점에서 차이가 나요.',
    '동료에게는 한 번 더 천천히 설명해 보세요.', '친구처럼 편안한 사이도 존중이 필요합니다.',
    '연애운이 좋은지 궁금할 때는 대화의 흐름을 보세요.', '기본적인 성향을 파악할 때 한 번 더 생각해 보세요.',
    '친구가 먼저 다가올 때는 마음을 열어 보세요.'];
  const out=read([...plain,'솔님은 친구에게 먼저 가볍게 인사를 건네 보세요.',
    '햇살님과 좋은 관계를 이어 가세요.', '친구 민지의 이야기를 들어보세요.',
    '친구인 민지가 말한 내용입니다.', '지점은 서울 강남구에 있어요.',
    '새봄지점에서 근무 중에 연락하세요.', '동료와 헤어졌다고 하셨습니다.'],input);
  assert.deepEqual(out.chapters[0].paragraphs,[...plain,'[가림]님은 친구에게 먼저 가볍게 인사를 건네 보세요.',
    '[가림]님과 좋은 관계를 이어 가세요.',...Array(5).fill('[문장 가림]')]);
});

test('mask one repeated ambiguous word, hold quotes, separated names and multiple clues',()=>{
  const input={...row,consultation:{questions:['별무리에서 하늘숲과 오래 지내며 일자리를 구합니다.']}};
  const output=read([neutral,'별무리를 떠올리며 자신의 속도를 천천히 살펴보세요.',
    '별무리에서 하늘숲과 오래 지내며 만났어요.', '별 무 리에서 천천히 살펴보세요.',
    '하늘숲과 대화의 속도를 천천히 맞춰 보세요.', '별무리 하늘숲 이야기로 마음을 들여다보세요.'],input);
  assert.deepEqual(output.chapters[0].paragraphs,[neutral,'[가림] 떠올리며 자신의 속도를 천천히 살펴보세요.',...Array(4).fill('[문장 가림]')]);
  assert.doesNotMatch(JSON.stringify(output),/별무리|하늘숲/);
});

test('short personal forms of address never survive strict or secondary checks',()=>{
  for(const product of ['new-year','human-design','codex']){
    const book=[{title:'진로',paragraphs:[neutral,'솔님은 충분한 여유를 가지고 결정하세요.', '솔님께서도 작은 습관을 바꿔 보세요.', '솔님으로부터 메시지가 도착했어요.']}];
    assert.equal(reviewReading(book,{birthInfo},product,null).maskReview,'available');
    const result=reviewReading(book,{birthInfo},product,null,true);
    assert.equal(result.chapters[0].paragraphs[1],'[가림]님은 충분한 여유를 가지고 결정하세요.');
    assert.doesNotMatch(JSON.stringify(result),/솔님/u);
  }
});

test('an already masked address does not turn the preceding noun into a new name',()=>{
  const lines=['따뜻한 말투로 김해솔 님에게 마음을 전해 보세요.',
    '때로는 김해솔 님과 대화의 속도를 맞춰 보세요.',
    '주변에서는 김해솔 님의 차분함에 편안함을 느낍니다.',
    '선택을 앞두고 김해솔 씨가 기준을 정하는 것이 중요합니다.'];
  const out=read([neutral,...lines,'친구 박도원 씨와 시간을 보내세요.']);
  assert.deepEqual(out.chapters[0].paragraphs,[neutral,...lines.map(t=>t.replace('김해솔','[가림]')),'[문장 가림]']);
  assert.equal(out.maskStats.maskedSentences,lines.length);
});

test('explain natal chart mechanics without disclosing an actual birth detail',()=>{
  const safe=['출생 차트의 7하우스는 관계의 방식을 보여 줍니다.',
    '출생차트에서 달(Moon)의 위치를 확인하세요.', '출생 시간에 따라 해석이 달라질 수 있습니다.',
    '출생 시간이 정확하지 않으면 상승궁을 확정하기 어렵습니다.'];
  const unsafe=['출생 차트는 1994년 4월로 보입니다.', '출생 시각은 04:00입니다.','출생 시간은 새벽 두 시로 알려져 있습니다.',
    '출생지는 서울 강남구입니다.','출생 차트는 1994년생을 위한 분석입니다.'];
  const out=read([...safe,...unsafe]);
  assert.deepEqual(out.chapters[0].paragraphs,[...safe,...unsafe.map(()=>'[문장 가림]')]);
});
