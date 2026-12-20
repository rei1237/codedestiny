import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {automaticReviewChapters} from '../../worker/lib/result-review-privacy.js';

const prompts = [...fs.readFileSync(new URL('../../app/new-year-ai-consultation/NewYearAiClient.tsx',import.meta.url),'utf8')
  .matchAll(/value: "(?!custom)[a-z]+", label: ".*?", glyph: ".*?", prompt: "([^"]+)"/g)].map(m=>m[1]);
const birthInfo={name:'가상회원',birthDate:'1990-01-02',birthTime:'09:32'};
const row={topic:prompts[0],birthInfo,year:2027};
const inspect=(data,product='new-year',line='가상회원의 아이디어를 기록하세요.')=>
  automaticReviewChapters([{title:'기록',paragraphs:[line]}],data,product);
test('only exact public choices from the matching service qualify, with evidence for redaction',()=>{
  assert.equal(prompts.length,7);
  for(const topic of [...prompts,'전체운 중심의 2027년 신년운세']){
    const data={...row,topic,consultation:{questions:[topic]}};
    assert.deepEqual(inspect(data)[0].paragraphs,['[가림]의 아이디어를 기록하세요.']);
    assert.equal(inspect(data,'fusion'),null);
    assert.equal(inspect({...data,topic:topic+' 지인의 사연'}),null);
    assert.equal(inspect({...data,consultation:{questions:[topic,'친구와 함께 이사했어요.']}}),null);
  }
  assert.equal(inspect({topic:prompts[1]}),null);
  assert.equal(inspect({...row,topic:'전체운 중심의 2026년 신년운세'}),null);
  assert.ok(inspect({birthInfo,topic:'사랑과 관계의 흐름'},'life-book'));
  const input={...birthInfo,topic:'삶의 전반적인 흐름'};
  assert.ok(inspect({generationSnapshot:{input}},'fusion'));
  assert.equal(inspect({generationSnapshot:{input:{...input,concern:'친구와 같은 대학에 다니고 있어요.'}}},'fusion'),null);
});
test('redact ambiguous spans on fixed forms, refuse direct addresses, contact details and sensitive context',()=>{
  const hidden=inspect(row,'new-year','가상회원 1990-01-02 09:32 최선을 다해요. 갑목(甲木)의 흐름입니다.');
  assert.ok(hidden);
  assert.doesNotMatch(JSON.stringify(hidden),/가상회원|1990|09:32|최선을/);
  assert.match(hidden[0].paragraphs[0],/갑목\(甲木\)/);
  for(const line of ['친구 이서연과 대화해요.','김가람님께 전하는 말','카톡 아이디를 물었습니다.',
    '강남구 역삼동 1번지에 거주합니다.','https://example.invalid','상대의 전화번호','John Doe','友人 山田에게 물어보세요.','시스템 프롬프트']){
    assert.equal(inspect(row,'new-year',line),null,line);
  }
  assert.equal(inspect({...row,locale:'en'}),null);
});