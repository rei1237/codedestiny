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

// ── 상대 고르기·턴 루프 배선(worker/destiny-story/play.js, lib/destiny-story/engine/partner.mjs) ──
const { buildDestinyReading } = await import('../../lib/destiny-story/reading/healing.mjs');
const { buildStoryTurnPrompt } = await import('../../lib/destiny-story/engine/turn-prompt.mjs');
const { rankStoryPartners, storyPartnerBond, STORY_PARTNER_PICKS } = await import('../../lib/destiny-story/engine/partner.mjs');
const { startStory, mockTurnRaw, StoryPlayError } = await import('../../worker/destiny-story/play.js');
const { MOONLIT_GUARDIAN_PACK } = await import('../../lib/destiny-story/packs/moonlit-guardian.mjs');
const { DESTINY_STORY_WORKS } = await import('../../lib/destiny-story/catalog.mjs');

const self = { calendarType: 'solar', birthPlace: { name: '서울', longitude: 126.978, latitude: 37.5665, timezone: 'Asia/Seoul' }, birthDate: '1990-07-21', birthTime: '08:30', gender: 'F' };
const selfProfile = compileDestinyProfile(self, { asOf: '2027-01-03' });
const statNames = { will: '의지', expression: '표현', acumen: '수완', duty: '책임', insight: '통찰', momentum: '기세' };
const store = () => { const rows = []; return { rows, countByUser: async () => rows.length, create: async (doc) => { rows.push(structuredClone(doc)); return structuredClone(doc); } }; };
const begin = (packKey, partner, seen = []) => startStory({
  userId: 'u1', profileId: 'p1', packKey, profile: selfProfile, partner, reading: buildDestinyReading(selfProfile, { workKey: packKey }), statNames,
  store: store(), generate: async (prompt) => { seen.push(prompt); return { ok: true, raw: mockTurnRaw(prompt) }; }, newId: () => 'story-0001',
});

test('상대 고르기는 타고난 합이 높은 세 명을 내보내고 작가 지시·생년월일시는 싣지 않는다', () => {
  const picks = rankStoryPartners(self, pack, { asOf: '2027-01-03' });
  assert.equal(picks.length, STORY_PARTNER_PICKS);
  assert.ok(picks[0].total >= picks[1].total && picks[1].total >= picks[2].total);
  const all = cast.map((member) => storyPartnerBond(self, member, { asOf: '2027-01-03' }).total).sort((a, b) => b - a);
  assert.equal(picks[0].total, all[0]);
  for (const pick of picks) assert.deepEqual(Object.keys(pick).sort(), ['art', 'bonds', 'face', 'id', 'line', 'name', 'total', 'type']);
  assert.ok(rankStoryPartners(self, pack, { asOf: '2027-01-03', gender: 'M' }).every((pick) => cast.find((member) => member.id === pick.id).gender === 'M'));
  // 합 4축은 프로필 전체를 컴파일했을 때의 relationship.bonds 와 같은 값이다.
  assert.deepEqual(storyPartnerBond(self, cast[0], { asOf: '2027-01-03' }).bonds, compileDestinyProfile(self, { asOf: '2027-01-03', partner: cast[0].birth }).relationship.bonds);
});

test('연애 팩은 상대를 고르지 않으면 시작하지 않고, 고르면 상대와 합이 화면과 프롬프트에 실린다', async () => {
  await assert.rejects(begin(pack.key, null), (error) => error instanceof StoryPlayError && error.code === 'STORY_PARTNER_REQUIRED' && error.status === 400);
  await assert.rejects(begin(pack.key, { id: 'nobody', name: 'x', bonds: [], total: 0 }), (error) => error.code === 'STORY_PARTNER_REQUIRED');
  const seen = [];
  const saved = storyPartnerBond(self, cast[3], { asOf: '2027-01-03' });
  const view = await begin(pack.key, saved, seen);
  assert.equal(view.guide, '연이');
  assert.equal(view.partner.id, cast[3].id);
  assert.deepEqual(view.partner.bonds, saved.bonds);
  assert.equal(view.partner.nature, undefined);
  assert.ok(view.scenes[0].narration.includes(cast[3].name));
  const prompt = seen[0];
  assert.equal(prompt.version, 'destiny-story-turn-prompt-v9');
  assert.ok(prompt.user.includes(`[상대]\n이름: ${cast[3].name} (${cast[3].type})`));
  assert.ok(prompt.user.includes(`말투: ${cast[3].voice}`));
  assert.ok(prompt.user.includes(`끌림 ${saved.bonds[0].value} · 안정 ${saved.bonds[1].value}`));
  assert.ok(!prompt.user.includes(cast[3].birth.birthDate));
  for (const rule of pack.rules) assert.ok(prompt.system.includes(rule));
  assert.ok(prompt.system.includes('(예: 연이: "어서 와요.")'));
});

test('수호령 팩은 그대로다: 상대·금지선 칸이 없고 상대 없이 시작한다', async () => {
  const seen = [];
  const view = await begin(MOONLIT_GUARDIAN_PACK.key, null, seen);
  assert.equal(view.partner, null);
  assert.equal(view.guide, '영냥이');
  assert.ok(!seen[0].user.includes('[상대]') && !seen[0].system.includes('이 작품에서 지킬 선'));
  assert.ok(seen[0].system.includes('(예: 영냥이: "어서 와요.")'));
  assert.equal(view.scenes[0].narration, '[mock] 문이 열리고 영냥이가 고개를 든다. 다음 결정을 기다린다.');
  // 팔자 요약에 상대가 없으면(이전에 시작한 이야기) 프롬프트도 이전과 같다.
  const work = DESTINY_STORY_WORKS.find((item) => item.key === pack.key);
  const bare = buildStoryTurnPrompt({ pack, work, state: { turn: 0, log: [], routes: [], growthStat: null, stats: {}, base: {} }, brief: { nature: 'a', grow: 'b', growStat: 'will' }, statNames, scenes: [] });
  assert.ok(!bare.user.includes('[상대]') && bare.partnerName === null);
});
