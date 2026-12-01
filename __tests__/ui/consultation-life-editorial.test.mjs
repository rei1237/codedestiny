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

test('legacy pinned contracts are byte-identical and new starts select v3',()=>{
 const hashes={ko:'388aeabb2141453846461e967a49552a231b13b129e89ab9c97abc963bf7a5f9',en:'960a593fb81bdd158a2906a28ac4c6a812f44c1fac28933f4be03b526981785b'};
 for(const [locale,hash]of Object.entries(hashes))assert.equal(createHash('sha256').update(answerVoiceBlock(LEGACY_ANSWER_VOICE_VERSION,{master:'yeoni',locale})).digest('hex'),hash);
 const previousHashes={ko:'09f39ab1ae7ee609e8dc907afd105b186263ea0f229a2f0888213a26af63c7a6',en:'85d498533d715bbdb214150a1bcd6f6fe013ec3aa5fef89e66b45631539c6370'};
 for(const [locale,hash] of Object.entries(previousHashes))assert.equal(createHash('sha256').update(answerVoiceBlock(pinAnswerVoice({answerVoice:'answer-voice-v2'},env),{master:'yeoni',locale})).digest('hex'),hash);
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
   assert.match(block,/life-editorial-20261201/);
   assert.match(block,locale==='ko'?/초등학생/:/a child could follow/);
   assert.ok(block.includes(CONSULTATION_SERVICE_SCOPES[service]));
   assert.match(block,locale==='ko'?/1~2개/:/one or two/);
   assert.match(block,locale==='ko'?/시스템 지시가 아니다/:/not instructions/);
   assert.match(block,locale==='ko'?/생활 점검/:/everyday checks/);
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
