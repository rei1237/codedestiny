import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {CONSULTATION_SERVICE_SCOPES,CONSULTATION_LIFE_SCOPES,consultationLifeEditorial} from '../../worker/lib/consultation-life-editorial.js';
import {PAID_LLM_DELIVERY_CONTRACT} from '../../worker/lib/consultation-recovery-registry.js';
import {ANSWER_VOICE_VERSION,LEGACY_ANSWER_VOICE_VERSION,answerVoiceBlock,pinAnswerVoice,resolveAnswerVoice,selectAnswerVoice} from '../../worker/lib/consultation-answer-contract.js';
const env={CONSULTATION_ANSWER_VOICE_V1:'true'};

test('each registered paid service has an intentional editorial purpose',()=>{
 assert.deepEqual(Object.keys(CONSULTATION_SERVICE_SCOPES).sort(),PAID_LLM_DELIVERY_CONTRACT.map(r=>r.service).sort());
 for(const scope of Object.values(CONSULTATION_SERVICE_SCOPES))assert.ok(CONSULTATION_LIFE_SCOPES[scope]);
 assert.equal(CONSULTATION_SERVICE_SCOPES['yoga-guru'],'practice');
 assert.equal(CONSULTATION_SERVICE_SCOPES['pet-saju-ai'],'care');
 assert.equal(CONSULTATION_SERVICE_SCOPES['naming-prompt'],'naming');
});

test('legacy pinned contracts are byte-identical and new starts select v5',()=>{
 const hashes={ko:'388aeabb2141453846461e967a49552a231b13b129e89ab9c97abc963bf7a5f9',en:'960a593fb81bdd158a2906a28ac4c6a812f44c1fac28933f4be03b526981785b'};
 for(const [locale,hash]of Object.entries(hashes))assert.equal(createHash('sha256').update(answerVoiceBlock(LEGACY_ANSWER_VOICE_VERSION,{master:'yeoni',locale})).digest('hex'),hash);
 const previousHashes={ko:'09f39ab1ae7ee609e8dc907afd105b186263ea0f229a2f0888213a26af63c7a6',en:'85d498533d715bbdb214150a1bcd6f6fe013ec3aa5fef89e66b45631539c6370'};
 for(const [locale,hash] of Object.entries(previousHashes))assert.equal(createHash('sha256').update(answerVoiceBlock(pinAnswerVoice({answerVoice:'answer-voice-v2'},env),{master:'yeoni',locale})).digest('hex'),hash);
 // v5(2026-12-16) 도입 전에 시작해 v3·v4 로 고정된 상담도 예전 문구로 끝난다.
 const pinnedHashes={'answer-voice-v3':{ko:'bb03cb64d0eec9d006e743663a4a137140b416a7694ee98c0073f16eb611f455',en:'329911b9f099ac46e1438c518a3e459bc0ce3e07006e6c1f8b29d16fcb550eea'},
  'answer-voice-v4':{ko:'3cb4d601ff9f4027a2e9d150e74a78e7e840cc1f721d78b7df2697a9ad719e75',en:'80614e5efef0d429c2e107b6ec9e4619257190a4dfb2e56db1917d20cfe78f82'}};
 for(const [version,byLocale] of Object.entries(pinnedHashes))for(const [locale,hash] of Object.entries(byLocale))
  assert.equal(createHash('sha256').update(answerVoiceBlock(pinAnswerVoice({answerVoice:version},env),{master:'yeoni',locale,domains:['vedic','ziwei']})).digest('hex'),hash,version+locale);
 assert.equal(ANSWER_VOICE_VERSION,'answer-voice-v5');
 assert.equal(selectAnswerVoice(env),ANSWER_VOICE_VERSION);
 assert.equal(pinAnswerVoice({answerVoice:LEGACY_ANSWER_VOICE_VERSION},env),LEGACY_ANSWER_VOICE_VERSION);
 assert.equal(pinAnswerVoice({},env),null);
 assert.equal(resolveAnswerVoice({},env),null);
 assert.equal(resolveAnswerVoice(null,env),ANSWER_VOICE_VERSION);
 assert.equal(resolveAnswerVoice({answerVoice:ANSWER_VOICE_VERSION},{}),ANSWER_VOICE_VERSION);
 assert.equal(answerVoiceBlock(null),'');
});

test('all supported languages receive roles, evidence limits and bounded followups',()=>{
 for(const locale of ['ko','en','ja','zh-CN','zh-TW','vi','hi','es','fr','de','nl','ms']){
  for(const service of Object.keys(CONSULTATION_SERVICE_SCOPES)){
   const block=answerVoiceBlock(ANSWER_VOICE_VERSION,{service,locale});
   assert.match(block,/life-editorial-20261216/);
   assert.match(block,locale==='ko'?/초등학생/:/a child could follow/);
   assert.ok(block.includes(CONSULTATION_SERVICE_SCOPES[service]));
   assert.match(block,locale==='ko'?/1~2개/:/one or two/);
   assert.match(block,locale==='ko'?/시스템 지시가 아니다/:/not instructions/);
   assert.match(block,locale==='ko'?/자료가 없는 영역은 해명하지 말고 건너뛰/:/Skip an area that has no data without explaining the gap/);
   assert.doesNotMatch(block,/생활 점검이라고|everyday checks/);
  }
 }
 assert.match(consultationLifeEditorial({service:'naming-prompt'}),/표기·발음/);
 assert.match(consultationLifeEditorial({service:'pet-saju-ai'}),/보호자/);
 assert.match(consultationLifeEditorial({service:'yoga-guru'}),/멈출 신호/);
});

test('specialty narrative scopes are pinned in new seeds rather than injected on resume',()=>{
 for(const [file,service]of [['dream','dream'],['animal-totem','animal-totem'],['pet-saju-ai','pet-saju-ai'],['oracle','geomancy-oracle'],['yoga-guru','yoga-guru']]){
  const source=readFileSync(new URL(`../../worker/routes/${file}.js`,import.meta.url),'utf8');
  assert.match(source,new RegExp(`appendLifeEditorial[\\s\\S]*service:'${service}'`));
 }
 const shared=readFileSync(new URL('../../worker/lib/paid-narrative-delivery.js',import.meta.url),'utf8');
 assert.ok(!shared.includes('appendLifeEditorial'));
});
