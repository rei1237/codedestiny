// 카르마·찻집 후속 질문의 말투(2026-12-17 2-5b). 처음 상담이 성향 묶음(answer-voice-v6)으로 시작했으면 후속 답도 v6 로 연다.
// 옛 판 해시는 2-5b 직전 소스(f2cfe6ed4a)의 지시문(시스템 + 본문)에서 쟀다. 묶음이 없는 상담은 글자까지 같아야 한다.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { __karmaDestinyAiTestUtils as karma } from '../../worker/routes/karma-destiny-ai.js';
import { __fortuneTeaHouseTestUtils as tea } from '../../worker/routes/fortune-tea-house.js';
import { buildTraitPack } from '../../worker/lib/consultation-trait-pack.js';
import { systemTraitProfile } from '../../worker/lib/consultation-trait-source.js';

// 2026-12-18: 찻집 본문은 JSON 문자열 안에 todayKst 를 싣는다(따옴표가 \" 로 이스케이프됨). 두 꼴 모두 날짜를 지워야 KST 날짜가 바뀌어도 같다.
// 바꾸기 전 해시는 2026-12-17 에 잰 값이라 그날 날짜를 넣으면 그대로 맞는다(2-6b 확인). 아래 찻집 해시는 날짜를 지운 같은 본문의 값이다.
const sha = (value) => createHash('sha256').update(JSON.stringify(value).replace(/("todayKst":"|\\"todayKst\\":\\")\d{4}-\d{2}-\d{2}/g, '$1D')).digest('hex');
const env = { CONSULTATION_ANSWER_VOICE_V1: 'true' };
const question = '언제 옮기면 좋을까요';
const consultation = { birthInfo: { name: '하나', gender: 'female', birthDate: '1990-05-15', birthTime: '10:30' }, topic: 'career', userQuestion: '이직해도 될까요', messages: [{ role: 'assistant', content: '처음 상담 본문입니다.' }], integratedResult: { lenses: {} } };
const pack = buildTraitPack({ profiles: [systemTraitProfile('saju', { pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } })], chapters: [{ id: 'chapter-00' }] });
const karmaCall = (doc) => { const call = karma.karmaFollowUpCall(doc, question); return [karma.buildSystemPrompt('follow_up', call.options.answerVoice ?? 'answer-voice-v5'), call.prompt]; };
const teaDoc = (mode, checkpoint = {}) => ({ consultationMode: mode, result: { consultationMode: mode, summary: '요약' }, generationCheckpoint: checkpoint });
const teaCall = (doc) => { const call = tea.teaFollowUpCall(doc, question, env, ''); return [call.systemPrompt, call.prompt]; };

test('묶음이 없는 상담의 후속 질문 지시문은 바꾸기 전과 글자까지 같다', () => {
  // 붉은 실은 2인 사주 비교의 허용 범위와 개인 상담의 후속 질문 지침을 적용한 판으로 고정한다.
  const karmaFollowUp = karmaCall(consultation);
  assert.match(karmaFollowUp[1], /특정 상대의 자료가 없습니다/u);
  assert.doesNotMatch(karmaFollowUp[1], /인생의 책 후속 상담/u);
  assert.equal(sha(karmaFollowUp), '7bce8a1eed0106c693d8fea1f3d583ffab31a5dded3802c092bf8647df6a6cb5');
  const old = { saju: 'c74adbc36a3d28677e4a414e57a84ad30068a013d2eae4fda81addb71ec12f89', sajuCompatibility: '2d025b9b1d501561f5eb6383daf1b5c45d2657f59e1d79778efbdce27021870b',
    sukuyo: 'b737205743c3523a28fd54bb12d59202b1f85530c40117cff65db1b17b329bce', tarot: '4537be8ad27b0ce07edbb97d0d08dc5195798ed88d8f1d4b217e3fcfb4380983' };
  for (const [mode, hash] of Object.entries(old)) assert.equal(sha(teaCall(teaDoc(mode))), hash, mode);
});

test('카르마: 묶음으로 시작한 상담의 후속 질문은 v6 로 열고 대표 성향을 다시 알려 준다', () => {
  assert.ok(pack);
  const [system, prompt] = karmaCall({ ...consultation, llmMeta: { traitPack: pack, answerVoice: 'answer-voice-v6' } });
  assert.match(system, /answer-voice-v6/u);
  assert.doesNotMatch(system, /첫 문장부터 사용자의 새 질문에 직접 답합니다\./u);
  assert.match(system, /처음 상담에서 알아본 대표 성향이 이 새 질문의 장면에서/u);
  assert.match(prompt, /\[타고난 성향 — 처음 상담에서 이미 알아본 것\]\n- 대표 성향: 초여름 불 앞에 놓인 쇠/u);
  assert.ok(prompt.startsWith(karma.karmaFollowUpCall(consultation, question).prompt));
});

test('찻집: 저장된 말투가 v6 인 상담만 후속 답을 v6 로 연다', () => {
  const [system, prompt] = teaCall(teaDoc('saju', { answerVoice: 'answer-voice-v6', traitPacks: { self: pack } }));
  assert.match(system, /answer-voice-v6/u);
  const body = JSON.parse(prompt);
  assert.match(body.traitReminder[1], /^- 대표 성향: 초여름 불 앞에 놓인 쇠/u);
  assert.match(body.rules[0], /traitReminder의 대표 성향/u);
  const [sukuyoSystem, sukuyoPrompt] = teaCall(teaDoc('sukuyo', { answerVoice: 'answer-voice-v6' }));
  assert.match(sukuyoSystem, /answer-voice-v6/u);
  assert.equal(JSON.parse(sukuyoPrompt).traitReminder, undefined);
  assert.doesNotMatch(teaCall(teaDoc('saju', { answerVoice: 'answer-voice-v5' }))[0], /answer-voice-v6/u);
  // 2-5a 찻집 타로는 묶음을 generationCheckpoint.traitPack 에 둔다. 후속 답은 카드가 비춘 태도로 다시 알려 준다.
  const tarotPack = buildTraitPack({ profiles: [systemTraitProfile('tarot', { cards: [{ code: 'M00', orientation: 'upright', key: 'today' }] })], chapters: [{ id: 'reading-main' }] });
  const [tarotSystem, tarotPrompt] = teaCall(teaDoc('tarot', { answerVoice: 'answer-voice-v6', traitPack: tarotPack }));
  assert.match(tarotSystem, /카드가 비추는 지금의 태도/u);
  assert.match(JSON.parse(tarotPrompt).traitReminder.join('\n'), /태도/u);
});
