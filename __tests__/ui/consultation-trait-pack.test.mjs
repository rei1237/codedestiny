// 상담 묶음(worker/lib/consultation-trait-pack.js, 2026-12-17 2-3a): 시작할 때 만든 글자 그대로의 성향 줄과 보강 문장.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { TRAIT_PACK_VERSION, buildTraitPack, missingTraitText, traitPackLines, traitPackOf, traitPackOn } from '../../worker/lib/consultation-trait-pack.js';
import { collectTraitProfiles, systemTraitProfile } from '../../worker/lib/consultation-trait-source.js';
import { natalMansionFromBirth } from '../../worker/lib/natal-mansion.js';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';
import { traitFormalSpeech, traitPlainSpeech } from '../../worker/lib/trait-profile/plain-speech.js';

const saju = systemTraitProfile('saju', { pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' } });
const tarot = systemTraitProfile('tarot', { cards: [{ code: 'W07', orientation: 'upright', key: 'current' }, { code: 'C05', orientation: 'reversed', key: 'inner' }, { code: 'M09', orientation: 'upright', key: 'obstacle' }] });
const ziwei = systemTraitProfile('ziwei', calculateZiweiAiChart({ birthInfo: { birthDate: '1990-05-15', birthTime: '10:30', calendarType: 'solar', gender: 'female' } }, { year: 2026 }));
const chapters = [{ id: 'first' }, { id: 'love', topic: 'love' }, { id: 'work', topic: 'work' }, { id: 'money', topic: 'money' }, { id: 'mind', topic: 'mind' }];

describe('성향 묶음', () => {
  it('스위치와 한국어일 때만 켜지고, 다른 판의 저장본은 읽지 않는다', () => {
    assert.equal(traitPackOn({ TRAIT_PROFILE_V2: 'fusion' }, 'fusion'), true);
    assert.equal(traitPackOn({ TRAIT_PROFILE_V2: 'fusion' }, 'fusion', 'en'), false);
    assert.equal(traitPackOn({ TRAIT_PROFILE_V2: '' }, 'fusion'), false);
    assert.equal(traitPackOf(undefined), null);
    assert.equal(traitPackOf({ version: 'old', rows: {} }), null);
    assert.deepEqual(traitPackLines(null, 'first'), []);
    assert.equal(buildTraitPack({ profiles: [null], chapters }), null);
    assert.equal(systemTraitProfile('ziwei', { palaces: [] }), null);
  });

  it('첫 장은 대표 성향, 뒤 장은 서로 다른 성향을 쓰고 DB 에 담을 수 있는 값만 갖는다', () => {
    const pack = buildTraitPack({ profiles: [saju], chapters });
    assert.equal(pack.version, TRAIT_PACK_VERSION);
    assert.deepEqual(JSON.parse(JSON.stringify(pack)), pack);
    assert.match(traitPackLines(pack, 'first').join('\n'), /- 대표 성향: .*\(근거: 사주 · /u);
    const says = Object.values(pack.rows).map((row) => row.say);
    assert.equal(new Set(says).size, says.length);
    const scenes = Object.values(pack.rows).flatMap((row) => row.facts.flatMap((fact) => fact.scene));
    assert.equal(new Set(scenes).size, scenes.length);
    for (const id of Object.keys(pack.rows).slice(1)) {
      const lines = traitPackLines(pack, id).join('\n');
      assert.doesNotMatch(lines, /대표 성향:/u);
      assert.ok(lines.includes(`첫 장에서 이미 말한 성향: ${pack.lead}.`));
    }
    // 짧은 사본과 이름만 남긴 줄은 차례로 짧아진다.
    const size = (level) => traitPackLines(pack, 'first', { level }).join('\n').length;
    assert.ok(size(0) > size(1) && size(1) > size(2));
    assert.doesNotMatch(JSON.stringify(pack), /undefined|승인 판정/u);
  });

  it('체계 장은 자기 체계에서만 고르고, 카드는 지금의 태도로 부른다', () => {
    const pack = buildTraitPack({ profiles: [saju, ziwei, tarot], chapters: [{ id: 'first' }, { id: 's', system: 'saju', deep: true }, { id: 't', system: 'tarot' }] });
    assert.ok(pack.rows.s.lines.filter((line) => line.startsWith('- ')).every((line) => line.includes('근거: 사주 · ') || line.startsWith('- 두 모습')));
    assert.match(pack.rows.t.lines.join('\n'), /^\[카드가 비추는 지금의 태도\][\s\S]*타로 · /u);
    assert.match(traitPackLines(pack, 'first').join('\n'), /드문 일치라거나 특별한 운명이라고 부풀리지 않는다/u);
  });

  it('빠진 성향만 채우고, 이미 쓴 글이나 묶음 없는 기록은 건드리지 않는다', () => {
    const pack = buildTraitPack({ profiles: [saju], chapters });
    const body = '이직은 조건을 확인한 뒤에 움직이는 편이 낫다.';
    const extra = missingTraitText(pack, 'first', body);
    assert.ok(extra.startsWith('먼저 어떤 분인지부터 말할게요.'));
    assert.equal(missingTraitText(pack, 'first', `${extra} ${body}`), '');
    assert.equal(missingTraitText(pack, 'work', body, missingTraitText(pack, 'work', body)), '');
    assert.equal(missingTraitText(null, 'first', body), '');
    assert.equal(missingTraitText(pack, 'first', ''), '');
    assert.equal(missingTraitText(pack, 'none', body), '');
  });
  // 2-6d: 다른 글에서 이미 풀어 쓴 성향은 다시 붙이지 않지만, 스치듯 한 걸음만 나온 성향 때문에 이 장의 문단이 빠지지는 않는다.
  it('다른 글에 두 걸음 이상 나온 성향만 이미 말한 것으로 본다', () => {
    const pack = buildTraitPack({ profiles: [saju], chapters });
    assert.equal(pack.rows.love.role, 'topic');
    const body = '이직은 조건을 확인한 뒤에 움직이는 편이 낫다.';
    const once = '동료 사이에서도 말과 행동이 같은 사람에게 열리고, 작은 거짓말 하나에는 오래 닫혀요.';
    const twice = `${once} 닫힌 일은 이유를 한 문장으로 알려 주고 고칠 기회를 한 번 주세요.`;
    assert.ok(missingTraitText(pack, 'love', body, once).includes('고칠 기회를 한 번 주세요.'));
    assert.equal(missingTraitText(pack, 'love', body, twice), '');
    assert.equal(missingTraitText(pack, 'love', `${body} ${once}`), '');
  });

  it('원고의 모든 해요체 말끝을 해라체와 합니다체로 바꾼다', () => {
    const dir = new URL('../../worker/lib/trait-profile/', import.meta.url);
    const files = [...fs.readdirSync(new URL('kb/', dir)).map((name) => `kb/${name}`), 'saju-kb.js', 'cross-agreement.js', 'frame.js'];
    const bad = new Set();
    for (const file of files) for (const [, words] of fs.readFileSync(new URL(file, dir), 'utf8').matchAll(/((?:[가-힣]+ )?[가-힣]+요\.)/gu)) {
      const plain = traitPlainSpeech(words);
      if (words !== '날의 칠요.' && !/(?:다|라|자|거든)\.$/u.test(plain)) bad.add(`${words} → ${plain}`);
      const formal = traitFormalSpeech(words);
      if (words !== '날의 칠요.' && !/(?:니다|세요)\.$/u.test(formal)) bad.add(`${words} → ${formal}`);
    }
    assert.deepEqual([...bad], []);
    assert.equal(traitPlainSpeech('맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가요.'), '맡은 일이 생기면 힘들다는 말보다 손이 먼저 나간다.');
    assert.equal(traitPlainSpeech('나눌 자리를 먼저 정해 두세요.'), '나눌 자리를 먼저 정해 둬라.');
    assert.equal(traitPlainSpeech('급해서 그런 것이 아니에요.'), '급해서 그런 것이 아니다.');
    assert.equal(traitFormalSpeech('맡은 일이 생기면 손이 먼저 나가요.'), '맡은 일이 생기면 손이 먼저 나갑니다.');
    assert.equal(traitFormalSpeech('마음이 놓이지 않아서 그런 거예요.'), '마음이 놓이지 않아서 그런 것입니다.');
    assert.equal(traitFormalSpeech('나눌 자리를 먼저 정해 두세요.'), '나눌 자리를 먼저 정해 두세요.');
    const pack = buildTraitPack({ profiles: [saju], chapters, speech: 'haera' });
    for (const row of Object.values(pack.rows)) assert.doesNotMatch(row.say.replace(/"[^"]*"/gu, ''), /요[.!?]/u);
  });

  it('궁합에서 상대의 묶음은 상대를 남으로 부르고 속마음을 빼며, 보강은 장면과 장점만 쓴다', () => {
    const pack = buildTraitPack({ profiles: [saju], chapters: [{ id: 'other' }, { id: 'pull', topic: 'love' }], speech: 'hamnida', subject: 'partner' });
    const lines = traitPackLines(pack, 'other', { whose: '상대' }).join('\n');
    assert.match(lines, /^\[타고난 성향 근거: 상대\]/u);
    assert.doesNotMatch(lines, /지키려던 속마음|바로 질문에 답한다/u);
    assert.ok(pack.rows.other.say.startsWith('상대는 이런 사람입니다.'));
    assert.doesNotMatch(pack.rows.other.say, /세요[.]|약점/u);
    assert.match(traitPackLines(pack, 'pull', { whose: '상대' }).join('\n'), /이미 말한 상대의 성향/u);
  });

  it('계산기에 붙인 귀는 만들 수 없는 체계를 조용히 건너뛴다', () => {
    const ear = collectTraitProfiles();
    ear.onTraitSource('saju', { pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: null }, timeUnknown: true });
    ear.onTraitSource('vedic', null);
    ear.onTraitSource('astrology', { planets: {} });
    assert.deepEqual(ear.profiles().map((profile) => [profile.system, profile.timeUnknown]), [['saju', true]]);
  });

  it('숙요는 월숙표로 정한 본명숙만 받고, 베다와 둘뿐이면 일치로 세지 않는다', () => {
    const mansion = natalMansionFromBirth({ birthDate: '1990-05-15', birthTime: '10:30', calendarType: 'solar' });
    const ear = collectTraitProfiles();
    ear.onTraitSource('sukuyo', { index: mansion.index, nameKo: mansion.nameKo });
    assert.deepEqual(ear.profiles(), []);
    ear.onTraitSource('sukuyo', { index: mansion.index, rule: mansion.rule, weekday: mansion.weekday, lunarTable: { month: mansion.month, day: mansion.day } });
    const [sukuyo] = ear.profiles();
    assert.equal(sukuyo.system, 'sukuyo');
    const pack = buildTraitPack({ profiles: [sukuyo, { ...sukuyo, system: 'vedic' }], chapters: [{ id: 'first' }, { id: 'own', system: 'sukuyo' }] });
    assert.doesNotMatch(pack.rows.first.lines.join('\n'), /여러 체계가 함께 가리키는 것/u);
    assert.match(pack.rows.own.lines.join('\n'), /근거: 숙요 · /u);
  });
});
