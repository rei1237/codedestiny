import assert from 'node:assert/strict';
import test from 'node:test';
import {reviewReading} from '../../worker/lib/review-reading.js';
import {reviewProducts} from '../../lib/records/review-products.mjs';
import {reviewStore} from '../../worker/lib/result-review-store.js';

const profile={name:'가상회원',nickname:'The Moon',birthDate:'1999-04-03',birthTime:'09:20'};
const row={birthInfo:profile};
const prose='오행(五行)의 흐름과 일간(日干)을 함께 살펴봅니다.';
const chapter=(text)=>[{title:'달의 흐름',paragraphs:[text]}];
const unsafe='새로운 친구 John Doe를 만났어요.';
const book=chapter(prose+' '+unsafe+' '+prose);
test('a matching source wins even when a name resembles a term, date, time and contacts are hidden',()=>{
  const line='가상회원님과 THE MOON, 1999년 4월 3일 오전 9시 20분, 010-1234-5678, demo@example.invalid, 991212-1234567. '+prose;
  const result=reviewReading(chapter(line),row,'new-year',null);
  assert.ok(result.chapters);
  assert.match(result.chapters[0].paragraphs[0],/五行/);
  assert.doesNotMatch(JSON.stringify(result),/가상|MOON|1999|20분|010|example|9912/);
});
test('11 product paths keep known terms, inspect a suspect sentence only on request and leave sources unchanged',()=>{
  const before=JSON.stringify(book);
  const products=reviewProducts.map(p=>p.id).concat('human-design');
  assert.equal(products.length,11);
  for (const p of products) {
    assert.equal(reviewReading(book,row,p,null).chapters,null);
    const safe=reviewReading(book,row,p,null,true);
    assert.equal(safe.maskReview,'partial',p);
    assert.equal(safe.hiddenSentences,1);
    assert.ok(safe.chapters[0].paragraphs[0].includes(prose));
    assert.doesNotMatch(JSON.stringify(safe),/John|Doe|친구/);
  }
  assert.equal(JSON.stringify(book),before);
});
test('never disclose held, stale, malformed, unidentified or personal narratives through the second pass',()=>{
  for(const decision of [{approved:false},{approved:true,version:1,digest:'stale',masks:[]},{}]) {
    assert.equal(reviewReading(book,row,'new-year',decision,true).chapters,null);
  }
  for(const r of [{}, {...row,locale:'en'}, {...row,consultation:{situation:'친구와 이사했어요.'}}, {birthInfo:{name:{}}}]) {
    assert.equal(reviewReading(book,r,'new-year',null).maskReview,'held');
    assert.equal(reviewReading(book,r,'new-year',null,true).chapters,null);
  }
  assert.equal(reviewReading(chapter(unsafe),row,'codex',null,true).chapters,null);
});
test('approved corrections must match the exact request, profile, fingerprint and manifest',async()=>{
  const id='a'.repeat(64);
  const correction={status:'approved',version:1,requestId:id,profileId:'demo',fingerprint:'print',
    analysis:{contexts:[],question:'연애운'},chapters:[{title:'정정'}]};
  const stored={_id:id,state:'COMPLETED',profileId:'demo',fingerprint:'print',correction,
    snapshot:{manifest:[{title:'제목'}]},chapters:[{title:'원래'}]};
  const db={collection:()=>({findOne:async(_q,{projection})=>{
    assert.equal(projection['correction.chapters'],1);
    return stored;
  }})};
  const read=()=>reviewStore(db).detail(reviewProducts[0],id);
  assert.equal((await read()).row.chapters[0].title,'정정');
  correction.fingerprint='different';
  assert.equal((await read()).row.chapters[0].title,'원래');
});

test('question-based products show only distinct neutral guidance after an explicit second review',()=>{
  const question='도담 연구소에서 정규직으로 일하고 싶어요.';
  const advice='대화의 속도를 천천히 맞춰 보세요.';
  const cases=[
    ...reviewProducts.filter(p=>p.brand==='yn').map(p=>[p.id,{snapshot:{
      manifest:[{title:'개인 질문'}],locale:'ko',product:{domain:p.domain,readingKind:'single'},
      analysis:{question,consultation:{questions:[{text:question}]}}}}]),
    ['codex',{...row,consultation:{situation:question,questions:[{text:question}]}}],
    ['life-book',{...row,topic:question}],
  ];
  const privateText=['서울 강남구 집에서 계획을 천천히 정리해 보세요.',
    '연구소에서 정규직으로 일하는 흐름입니다.','도담의 계획을 살펴보세요.',
    '학교에서 친한 사람과 대화해 보세요.','출생 시각은 04:00입니다.',
    '김영수와 대화를 잠시 미루세요.', '친구 민지의 기운을 살펴보세요.',
    '치료를 받는 동안 약물 반응에 주의해 보세요.', '상대가 보낸 계약금은 오백만원입니다.',
    'John과 관계를 정리해 보세요.',question];
  for (const [product,source] of cases) {
    const input=[{title:question,paragraphs:[...privateText,advice]}];
    assert.equal(reviewReading(input,source,product,null).maskReview,'available',product);
    const result=reviewReading(input,source,product,null,true);
    assert.equal(result.maskReview,'partial',product);
    assert.equal(result.chapters[0].title,'1장');
    assert.deepEqual(result.chapters[0].paragraphs.filter(t=>t!=='[문장 가림]'),[advice],product);
    assert.equal(reviewReading(chapter(privateText[0]),source,product,null,true).chapters,null);
    assert.equal(reviewReading(input,source,product,{approved:false},true).chapters,null);
  }
});
