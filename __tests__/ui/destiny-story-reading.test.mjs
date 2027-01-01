// 운명 서사 — 타고난 팔자 해설(lib/destiny-story/reading/healing.mjs). 설계: docs/context/destiny-story.md 11장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileDestinyProfile } from '../../lib/destiny-story/profile/compile.mjs';
import { buildDestinyReading, DestinyReadingInputError, DESTINY_ATTITUDE_KEYS } from '../../lib/destiny-story/reading/healing.mjs';
import { DESTINY_STORY_WORKS } from '../../lib/destiny-story/catalog.mjs';
import { buildDestinyStoryPreview } from '../../lib/destiny-story/preview.mjs';
import { READING_COPY_KO } from '../../app/destiny-story/reading-copy.mjs';

const place = { name: '서울', longitude: 126.978, latitude: 37.5665, timezone: 'Asia/Seoul' };
const profileOf = (extra) => compileDestinyProfile({ calendarType: 'solar', birthPlace: place, ...extra }, { asOf: '2027-01-01' });
const known = profileOf({ birthDate: '1992-08-15', birthTime: '14:30', gender: 'F' });
const unknownTime = profileOf({ birthDate: '1996-10-19', birthTimeUnknown: true, gender: 'M' });

test('해설 문장은 전부 프로필에 있는 문장이고, 같은 프로필이면 같은 해설이 나온다', () => {
  for (const profile of [known, unknownTime]) {
    const reading = buildDestinyReading(profile);
    assert.deepEqual(reading, buildDestinyReading(profile));
    assert.equal(reading.profileHash, profile.inputHash);
    const texts = new Set(profile.narrative.map((item) => item.text));
    for (const text of [reading.nature.text, reading.grow.text, reading.mend.text, reading.mend.help]) assert.ok(texts.has(text), text);
    assert.ok(reading.grow.evidence && reading.mend.evidence);
    assert.equal(reading.wind.headline, profile.timing.year.headline);
    assert.equal(reading.attitude.key, DESTINY_ATTITUDE_KEYS[profile.timing.year.wind]);
    assert.deepEqual(reading.dataGaps, profile.dataGaps);
  }
});

test('키울 장점은 가장 높은 능력치, 고칠 점은 도움 행동과 용신 쪽 능력치를 함께 준다', () => {
  const reading = buildDestinyReading(known);
  const top = Math.max(...known.stats.map((stat) => stat.base));
  assert.equal(reading.grow.stat.base, top);
  assert.equal(reading.mend.stat.key, known.stats.find((stat) => stat.growth).key);
  assert.ok(reading.mend.help.length > 0);
  // 약점이나 도움 행동 한쪽이 없으면 고칠 점 자체를 내보내지 않는다
  const noHelp = { ...known, narrative: known.narrative.filter((item) => item.key !== 'help') };
  assert.equal(buildDestinyReading(noHelp).mend, null);
});

test('작품 키를 주면 그 작품이 읽는 주제와 능력치만 고른다', () => {
  for (const work of DESTINY_STORY_WORKS) {
    const { focus } = buildDestinyReading(known, { workKey: work.key });
    assert.equal(focus.work, work.key);
    if (focus.topic) assert.ok(work.profileRefs.includes(`narrative.topic:${focus.topic.key}`));
    for (const stat of focus.stats) assert.ok(work.profileRefs.includes(`stats.${stat.key}`));
  }
  const love = buildDestinyReading(known, { workKey: 'flower-love-class' }).focus;
  assert.equal(love.topic.key, 'love');
  assert.deepEqual(love.stats.map((stat) => stat.key), ['will', 'expression']);
  assert.throws(() => buildDestinyReading(known, { workKey: 'nope' }), DestinyReadingInputError);
  assert.throws(() => buildDestinyReading({ version: 'x' }), DestinyReadingInputError);
});

test('화면 문구: 모든 키가 채워져 있고 겁주는 말·확정 예언·원작 설정어가 없다', () => {
  for (const key of Object.values(DESTINY_ATTITUDE_KEYS)) assert.ok(READING_COPY_KO[key], key);
  assert.ok(READING_COPY_KO['attitude.motto']);
  for (const stat of known.stats) assert.ok(READING_COPY_KO[`stat.${stat.key}`], stat.key);
  const all = Object.values(READING_COPY_KO).join(' ');
  assert.doesNotMatch(all, /반드시|무조건|큰일|망|불행|재앙|흉|청토끼|공망|흑월|깃털/);
});

test('미리보기는 해설·능력치·작품별 초점만 내보내고 명식 원자료는 내보내지 않는다', () => {
  const birth = { calendarType: 'solar', birthPlace: place, birthDate: '1992-08-15', birthTime: '14:30', gender: 'F' };
  const preview = buildDestinyStoryPreview(birth, { asOf: '2027-01-02' });
  assert.deepEqual(preview, buildDestinyStoryPreview(birth, { asOf: '2027-01-02' }));
  assert.deepEqual(Object.keys(preview).sort(), ['reading', 'stats', 'version', 'works']);
  assert.equal(preview.works.length, DESTINY_STORY_WORKS.length);
  assert.equal(preview.stats.length, 6);
  assert.ok(!('focus' in preview.reading) && !JSON.stringify(preview).includes('"pillars"'));
  // 장소·성별이 없는 프로필 카드도 읽힌다(대운만 빠진다)
  const bare = buildDestinyStoryPreview({ calendarType: 'solar', birthDate: '1990-03-02', birthTime: null, birthTimeUnknown: true, gender: null }, { asOf: '2027-01-02' });
  assert.ok(bare.reading.grow && bare.reading.dataGaps.length > 0);
});
