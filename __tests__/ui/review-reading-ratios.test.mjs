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

test('isolate repeated question subjects in general guidance, preserve holds for accounts and names',()=>{
  const input={...row,consultation:{questions:['병원 선택을 고민해요. 부원장 역할과 새봄길, 푸른뜰 중 무엇이 좋을까요?']}};
  const safe=[
    '다른 병원에서는 카드의 흐름을 천천히 살펴보세요.',
    '부원장의 역할을 생각할 때는 명궁의 흐름을 함께 살펴보세요.',
    '새봄길을 생각할 때도 푸른뜰을 떠올릴 때도 선택의 기준을 천천히 정해 보세요.',
  ];
  const unsafe=[
    '가람 병원에서 치료를 받은 뒤 카드의 흐름을 보세요.',
    '부원장 이서연과 함께 선택의 기준을 정해 보세요.',
    '부원장 민지에게 먼저 대화의 속도를 맞춰 보세요.',
    '부원장이었던 시절을 생각하며 마음을 천천히 살펴보세요.',
    '병원에서 근무하는 가족의 건강을 먼저 생각해 보세요.',
    '새봄길과 푸른뜰의 관계를 차분하게 살펴보세요.',
    '새 봄 길을 떠올리고 푸른뜰을 보며 마음을 정리하세요.',
    '새봄길 푸른뜰 이야기로 마음을 들여다보세요.',
    '병원 선택을 고민해요.','부원장 민지의 이야기를 천천히 생각해 보세요.',
  ];
  const out=read([...safe,...unsafe],input);
  assert.deepEqual(out.chapters[0].paragraphs,[
    '다른 [가림]에서는 카드의 흐름을 천천히 살펴보세요.',
    '[가림]의 역할을 생각할 때는 명궁의 흐름을 함께 살펴보세요.',
    '[가림] 생각할 때도 [가림] 떠올릴 때도 선택의 기준을 천천히 정해 보세요.',
    ...unsafe.map(()=>'[문장 가림]')]);
});

test('keep the explanation around a detached foreign gloss, never disclose an unverified label',()=>{
  const lines=['명궁 (Unknown Label)의 흐름을 차분하게 살펴보세요.',
    '감정의 흐름(Unknown / Label)을 살펴보고 천천히 결정하세요.'];
  assert.deepEqual(read([neutral,...lines]).chapters[0].paragraphs.slice(1),[
    '명궁 ([가림])의 흐름을 차분하게 살펴보세요.',
    '감정의 흐름([가림])을 살펴보고 천천히 결정하세요.']);
});


test('a complete recommendation survives a held condition, never a fragment of an identity',()=>{
  const tail='천천히 마음을 정리하고 대화의 속도를 맞춰 보세요.';
  const held=['이름은 김가, 람에게 마음을 열고 대화의 속도를 맞춰 보세요.',
    '주소는 서울 강남구, 새봄길 근처에서 마음을 열고 대화의 속도를 맞춰 보세요.',
    '친구 이름은, 민지와 함께 마음을 열고 대화의 속도를 맞춰 보세요.',
    '그분은 “어제 일을 쉬었어요”라고 하셨고, '+tail,
    '연락처 010 00, 00 0000을 확인한 다음 마음을 정리하세요.'];
  const r=read([neutral,'근무지가 정해지지 않았다면, '+tail,...held]);
  assert.deepEqual(r.chapters[0].paragraphs,[neutral,'[가림], '+tail,...held.map(()=>'[문장 가림]')]);
});

test('a bounded quote is removed before rechecking its explanation, direct accounts remain closed',()=>{
  const good='“먼저 마음을 열고 천천히 기다리는 시간”은 카드가 보여 주는 관계의 흐름을 뜻합니다.';
  const bad=['“다음 달에 이직을 하려고 합니다”라고 하신 상황을 카드로 살펴보세요.',
    '“가람과 함께 서울에서 살고 있어요”라는 이야기에서 마음의 흐름을 살펴보세요.',
    '질문하신 “다음 달에 이직을 하려고 합니다”의 의미를 천천히 살펴보세요.'];
  const r=read([neutral,good,...bad]);
  assert.deepEqual(r.chapters[0].paragraphs,[neutral,'“[가림]”은 카드가 보여 주는 관계의 흐름을 뜻합니다.',...bad.map(()=>'[문장 가림]')]);
});

test('identifiers crossing a subject or comma boundary do not leak',()=>{
  const input={...row,consultation:{questions:['병원 선택과 부원장 역할에 대해 알려 주세요.']}};
  const bad=['부원장 민지와 대화의 속도를 천천히 맞춰 보세요.',
    '의사 김가람 부원장과 대화의 속도를 천천히 맞춰 보세요.',
    '병원 민지의 마음을 천천히 살펴보고 대화하세요.',
    '병원 선택과 부원장 역할에 대해 카드의 흐름을 살펴보세요.',
    '근무지인 서울, 김가람과 대화의 속도를 천천히 맞춰 보세요.'];
  assert.deepEqual(read([neutral,...bad],input).chapters[0].paragraphs,[neutral,...bad.map(()=>'[문장 가림]')]);
});

test('never recover a detached given name, ambiguous parenthetical name or multiword institution',()=>{
  const input={...row,consultation:{questions:['병원 선택과 부원장 역할에 대해 알려 주세요.']}};
  const bad=['병원에서 민지는 대화의 속도를 천천히 맞춰 보세요.',
    '근무지가 정해졌다면, 먼저 민지와 대화의 속도를 천천히 맞춰 보세요.',
    '민지 (Minji)의 마음을 먼저 살펴보고 대화하세요.',
    '가람 새봄 병원에서 진로를 고민하고 선택의 기준을 정해 보세요.',
    '병원에서 도담은 대화의 속도를 천천히 맞춰 보세요.',
    '근무지를 정하면, 행복약국에서 대화의 속도를 천천히 맞춰 보세요.',
    '근무지를 정하면, 먼저 은하랑 대화의 속도를 천천히 맞춰 보세요.',
    '근무지가 정해졌다면, 먼저 하늘과 대화의 속도를 천천히 맞춰 보세요.'];
  assert.deepEqual(read([neutral,...bad],input).chapters[0].paragraphs,[neutral,...bad.map(()=>'[문장 가림]')]);
});
