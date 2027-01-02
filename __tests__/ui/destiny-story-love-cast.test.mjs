// 운명 서사 — 「꽃빛 연애 수업」 팩과 상대 14명. 원본(Love Code 캐릭터 데이터)과 어긋나면 여기서 잡는다. 설계: docs/context/destiny-story.md 16장.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { calculateNatalSaju } from '../../lib/korean-calendar/natal.js';
import { compileDestinyProfile } from '../../lib/destiny-story/profile/compile.mjs';
import { validateStoryPack, totalTurns } from '../../lib/destiny-story/engine/play.mjs';
import { FLOWER_LOVE_CLASS_PACK as pack } from '../../lib/destiny-story/packs/flower-love-class.mjs';
import { FLOWER_LOVE_CAST as cast } from '../../lib/destiny-story/packs/flower-love-class-cast.mjs';

const read = (path) => fs.readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const STEMS = { 갑목: '甲', 을목: '乙', 병화: '丙', 정화: '丁', 무토: '戊', 기토: '己', 경금: '庚', 신금: '辛', 임수: '壬', 계수: '癸' };

test('상대는 14명이고 네오·연이는 없다', () => {
  assert.equal(cast.length, 14);
  assert.equal(new Set(cast.map((item) => item.id)).size, 14);
  for (const item of cast) {
    assert.ok(!/neo|yeoni/i.test(item.id) && !/네오|연이/.test(item.name), item.id);
    assert.ok(['M', 'F'].includes(item.gender) && item.birth.gender === item.gender, item.id);
  }
});

test('상대 그림 파일이 있다', () => {
  for (const item of cast) assert.ok(fs.existsSync(new URL(`../../public${item.art}`, import.meta.url)), item.art);
});

test('원본 Love Code 데이터와 생년월일시·성격·말투가 같다', () => {
  const charts = read('app/saju/love-simulation/_data/characterCharts.ts');
  const source = read('app/saju/love-simulation/_data/loveCodeMvp.ts');
  for (const item of cast) {
    const gender = item.gender === 'M' ? 'male' : 'female';
    assert.ok(charts.includes(`name: "${item.name}", birthDate: "${item.birth.birthDate}", birthTime: "${item.birth.birthTime}", gender: "${gender}", calendarType: "solar"`), `${item.id} birth`);
    for (const field of ['type', 'line', 'nature', 'voice', 'clash', 'approach']) assert.ok(source.includes(item[field]), `${item.id} ${field}`);
  }
});

test('고정 생년월일시로 계산한 일간이 선언한 일간과 같다', () => {
  for (const item of cast) {
    const saju = calculateNatalSaju({ ...item.birth, birthTimeUnknown: false });
    assert.equal(String(saju.pillars.day)[0], STEMS[item.dayMaster], item.id);
  }
});

test('팩 형식이 맞고 그림은 모두 있는 파일이다', () => {
  validateStoryPack(pack);
  assert.equal(totalTurns(pack), 24);
  const files = [...Object.values(pack.art).map((item) => item.src), ...pack.acts.map((act) => act.scene), ...pack.endings.map((ending) => ending.art)];
  for (const src of files) assert.ok(fs.existsSync(new URL(`../../public${src}`, import.meta.url)), src);
  assert.ok(pack.rules.some((rule) => rule.includes('스킨십은 쓰지 않는다')));
  assert.ok(pack.rules.some((rule) => rule.includes('공개된 장소')));
});

test('타고난 합 4축은 같은 입력에서 같은 값이 나온다', () => {
  const birth = { calendarType: 'solar', birthPlace: { name: '서울', longitude: 126.978, latitude: 37.5665, timezone: 'Asia/Seoul' }, birthDate: '1990-07-21', birthTime: '08:30', gender: 'F' };
  const bonds = () => compileDestinyProfile(birth, { asOf: '2027-01-03', partner: cast[0].birth }).relationship.bonds;
  const first = bonds();
  assert.deepEqual(first.map((item) => item.key), ['attraction', 'stability', 'communication', 'endurance']);
  for (const item of first) assert.ok(Number.isInteger(item.value) && item.value >= 0 && item.value <= 100, item.key);
  assert.deepEqual(bonds(), first);
});
