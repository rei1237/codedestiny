import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewReading} from '../../worker/lib/review-reading.js';

// Synthetic inputs only. A single paragraph deliberately alternates reading and private facts.
const birthInfo = {name:'김가람',birthDate:'1999-04-22',birthTime:'09:41'};
const partnerInfo = {name:'박도원',birthDate:'1998-01-13'};
const situation = '마루별 연구소에서 계약직으로 일하고 있습니다.';
const question = '이직을 준비할까요?';
const input = situation+' '+question;
const reading = '오행(五行)의 흐름과 일간(日干)을 함께 살펴봅니다.';
const nature = '일간은 타고난 기질을 보여 줍니다.';
const rhythm = '대화의 속도를 천천히 맞춰 보세요.';
const advice = '지금은 감정을 정리한 뒤 대화를 시작해 보세요.';
const idea = '좋은 아이디어가 떠오르면 기록해 보세요.';
const privateLine = '김가람님과 박도원님의 이야기';
const book = (...lines) => [{title:privateLine,paragraphs:[lines.join(' ')]}];
const codex = {birthInfo,partnerInfo,consultation:{situation,questions:[{text:question}]}};
const yn = {snapshot:{
  locale:'ko',product:{domain:'saju',readingKind:'single'},manifest:[{title:'사주 상담'}],
  natalInput:{personA:birthInfo,personB:partnerInfo},
  analysis:{consultation:{questions:[{text:input}],relationship:{participants:{self:birthInfo.name,partner:partnerInfo.name}}}},
}};
const cases = [
  ['codex',codex],
  ['yn-saju',yn],
  ['life-book',{birthInfo,topic:input}],
  ['new-year',{birthInfo,topic:input}],
  ['fusion',{generationSnapshot:{input:{...birthInfo,concern:input}}}],
];
const privateText = [
  '김가람님과 박도원님은 동거 중입니다.',
  situation,question,'연구소에서 파견직으로 일하면서 진로를 고민합니다.',
  '영업팀 연봉은 삼천만원이에요.',
  '친구 이서연과 함께 살 계획입니다.',
  '가람이는 오늘도 치료를 받았습니다.',
  '거주지는 서울시 강남구 별빛로 37길 11입니다.',
  '그분의 집은 푸른별아파트 104동 204호입니다.',
  'garam+private@demo.invalid 또는 010-0000-0000입니다.',
];
function assertPrivate(result,product) {
  const normalized=JSON.stringify(result).normalize('NFKC').replace(/[^가-힣a-z0-9]/giu,'');
  assert.doesNotMatch(normalized,/가람|도원|마루별|연구소|파견직|계약직|연봉|삼천만원|영업팀|이서연|이직|동거|치료|서울|강남구|별빛로|푸른별|거주지|garam|private|demoinvalid|010|0000|1999|1998|0941/iu,product);
}
function firstParagraph(result) {
  assert.equal(result.maskReview,'partial');
  assert.equal(result.chapters[0].title,'1장');
  assert.ok(result.hiddenSentences>0);
  return result.chapters[0].paragraphs[0];
}

test('질문형 상담의 첫 문단에서 사연을 걷어 내고 명리 해설과 일반 조언의 원래 순서를 유지한다',()=>{
  const chapters=book(privateText[0],reading,...privateText.slice(1,5),nature,privateText[5],rhythm,
    ...privateText.slice(6),advice,idea);
  for(const [product,row] of cases){
    const before=structuredClone({chapters,row});
    const initial=reviewReading(chapters,row,product,null);
    assert.equal(initial.chapters,null,product);
    assert.equal(initial.maskReview,'available',product);
    const result=reviewReading(chapters,row,product,null,true);
    const paragraph=firstParagraph(result);
    assertPrivate(result,product);
    let previous=-1;
    for (const sentence of [reading,nature,rhythm,advice,idea]) {
      const at=paragraph.indexOf(sentence);
      assert.ok(at>previous,product+' · '+sentence);
      previous=at;
    }
    assert.deepEqual({chapters,row},before);
  }
});

test('상대 이름과 직장, 이메일, 전화, 주소가 공백·줄바꿈·분리 입력에 걸쳐도 식별 단서가 남지 않는다',()=>{
  const chapters=book(reading,
    '김 가 람의 연락처는 010 00\n00 0000입니다.',
    '박 도 원과 이야기하며 마음을 정리해 보세요.',
    '마 루 별 연 구 소에서 박 도 원과 일하는 중입니다.',
    '거주지는 서울시 강남구\n별빛로 37길 11입니다.',
    '메일은 garam+private@\ndemo.invalid입니다.',
    '가람이는 오늘도 치료를 받았습니다.'.normalize('NFD'),advice);
  const row={...yn,previousReviewInput:{consultation:{relationship:{participants:{self:birthInfo.name,partner:partnerInfo.name}}}},
    generationCheckpoint:{followup:{question:situation}}};
  const result=reviewReading(chapters,row,'yn-saju',null,true);
  const paragraph=firstParagraph(result);
  assert.ok(paragraph.includes(reading) && paragraph.includes(advice));
  assertPrivate(result,'yn-saju');
  assert.doesNotMatch(paragraph,/000|37|11|연락처|메일은|demo|invalid/iu);
});

test('한국어 인명으로 읽히는 문장과 일반 표현을 구별하고 상담 용어와 같은 입력 이름도 우선 가린다',()=>{
  const chapters=book('강민수의 대화를 살펴보세요.',advice,'이서연과 감정을 정리해 보세요.',
    '허서연의 흐름을 살펴보세요.',idea,'천천히 대화를 이어가세요.');
  const checked=reviewReading(chapters,codex,'codex',null,true);
  const paragraph=firstParagraph(checked);
  assert.doesNotMatch(paragraph,/강민수|서연/);
  for (const safe of [advice,idea,'천천히 대화를 이어가세요.']) assert.ok(paragraph.includes(safe));
  const overlap={birthInfo:{...birthInfo,nickname:'일간'},partnerInfo:{...partnerInfo,nickname:'The Moon'}};
  const masked=reviewReading(book(reading,'The Moon의 흐름과 일간(日干)의 관계를 살펴봅니다.',rhythm),overlap,'new-year',null,true);
  assert.ok(masked.chapters?.[0].paragraphs[0].includes(rhythm));
  assert.doesNotMatch(JSON.stringify(masked),/일간|moon|가람|도원/iu);
});

test('일반 서술이 있어도 명시적 보류, 오래된 승인, 잘못된 입력과 식별 근거 부재는 우회하지 않는다',()=>{
  for (const [product,row] of cases) {
    const chapters=book(reading,...privateText,advice);
    for(const decision of [{approved:false},{approved:true,version:1,digest:'stale',masks:[]},{}]){
      const result=reviewReading(chapters,row,product,decision,true);
      assert.equal(result.maskReview,'held',product);
      assert.equal(result.chapters,null,product);
    }
    assert.equal(reviewReading(book(...privateText),row,product,null,true).chapters,null,product);
  }
  for(const row of [{},{birthInfo:{name:{}}},{...codex,locale:'en'},{...codex,consultation:{questions:[{}]}}]){
    assert.equal(reviewReading(book(reading,...privateText),row,'codex',null,true).chapters,null);
  }
});
