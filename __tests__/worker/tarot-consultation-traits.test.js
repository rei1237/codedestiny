/** @jest-environment node */
// 타로 상담의 "지금의 태도" 묶음(2026-12-17, docs/context/trait-first.md). 묶음이 없는 상담은 지시문·수치·글이 고치기 전과 글자까지 같다.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { jest } from '@jest/globals';
import { appendLifeEditorial } from '../../worker/lib/consultation-life-editorial.js';
import { mindscanCardSignal, mindscanSignals } from '../../lib/tarot/mindscan-signals.mjs';
import { TAROT_CARDS } from '../../lib/tarot/tarot-cards.mjs';
import { buildCelestialMelodyReading } from '../../lib/tarot/celestial-melody-reading.mjs';

const sha = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex').slice(0, 16);
let calls, engineRolloutEnv, products, celestial;
const CARDS = [['S08', 'reversed'], ['M06', 'upright'], ['C05', 'upright'], ['W12', 'reversed'], ['P04', 'upright'], ['M19', 'upright']];
// 부분마다 다른 글자 조각을 문단 여덟 개로. 카드 이름은 쓰지 않는다.
const WORDS = '가로등 나침반 다락방 라디오 마당비 바람개비 사다리 아궁이 자전거 찻주전자 카메라 타자기 파라솔 하모니카 거울 노을 돌담 램프 모래 별빛'.split(' ');
const prose = (id, count = 10) => Array.from({ length: count }, (_, p) => Array.from({ length: 2 }, (_, n) => {
  const at = parseInt(sha(`${id}:${p}:${n}`).slice(0, 8), 16);
  return `${WORDS[at % 20]} ${WORDS[(at >> 5) % 20]} 곁에 놓인 ${WORDS[(at >> 9) % 20]} 이야기를 ${sha(`${id}${p}${n}`).slice(0, 6)}번 장에 적어 둡니다.`;
}).join(' ')).join('\n\n');

const CARD_FIELDS = ['cardMeaning', 'planetMeaning', 'archetypeReading', 'consciousMessage', 'unconsciousPattern', 'shadowWarning', 'soulLesson', 'integrationPractice'];
const SUMMARY_FIELDS = ['overallTheme', 'strongestPlanetSignal', 'deepestShadow', 'soulLesson', 'integrationPath', 'finalOracle'];
const skyPart = id => id === 'summary'
  ? { ...Object.fromEntries(SUMMARY_FIELDS.map(field => [field, prose(`s${field}`, 2)])), insightMatrix: { love: prose('il', 1) }, closingFortune: { overall: prose('co', 1) }, planetHighlights: [], practices: [], ritualPlan: [] }
  : Object.fromEntries(CARD_FIELDS.map(field => [field, prose(`${id}${field}`, 1)]));
const SKY = ['S08', 'M18', 'C05', 'M06', 'W12', 'M10', 'P04', 'M16', 'C13', 'S13', 'M19'].map((cardId, index) => ({ cardId, orientation: index % 3 ? 'upright' : 'reversed' }));

beforeAll(async () => {
  const draw = await import('../../worker/lib/paid-tarot-draw.js'), gemini = await import('../../worker/lib/gemini.js');
  jest.unstable_mockModule('../../worker/lib/paid-tarot-draw.js', () => ({ ...draw, bindPaidTarotDraw: async (_env, { featureKey }) => ({ featureKey, version: 'paid-tarot-draw-v1', deckVersion: 'fixture', cards: [] }) }));
  jest.unstable_mockModule('../../worker/lib/gemini.js', () => ({ ...gemini, callGeminiText: async (_env, prompt, options) => {
    calls.push(`${options.systemPrompt || ''}\n${prompt}`);
    const sky = options.logContext?.sectionGroup;
    if (sky) return { ok: true, provider: 'gemini', model: 'fixture', text: JSON.stringify(skyPart(sky)) };
    const id = prompt.match(/\[이번 부분 ([^\]]+)\]/)?.[1];
    return { ok: true, provider: 'gemini', model: 'fixture', text: JSON.stringify({ evidenceHash: 'fixed', body: prose(id, { summary: 10, matrix: 8, overview: 3, final: 4 }[id] || (id.startsWith('section') ? 6 : 4)) }) };
  } }));
  ({ engineRolloutEnv } = await import('../../worker/lib/engine-rollout.js'));
  const { buildLoveTarotBase } = await import('../../worker/routes/tarot.js');
  const love = await import('../../worker/lib/love-tarot-delivery.js'), mind = await import('../../worker/lib/mindscan-delivery.js'), oracle = await import('../../worker/lib/tarot-oracle-delivery.js');
  const loveBody = { requestId: 'fixed-love', locale: 'ko', userQuestion: '그 사람과 다시 가까워질 수 있을까요?', cards: CARDS.map(([cardId, orientation]) => ({ cardId, orientation })) };
  const mindBody = { requestId: 'fixed-mind', locale: 'ko', question: '그 사람은 지금 나를 어떻게 생각할까요?', pairs: [[1, 40], [17, 52], [12, 60], [33, 5], [21, 70]].map(([mainCardId, subCardId], i) => ({ slot: i + 1, positionId: ['top', 'left', 'center', 'right', 'bottom'][i], mainCardId, subCardId })) };
  const oracleBody = { requestId: 'fixed-oracle', locale: 'ko', question: '이직해도 괜찮을까요?', category: 'career', spreadTitle: '세 장 배열',
    cards: [['나의 마음', 'W07', 'upright'], ['장애물', 'S02', 'reversed'], ['조언', 'M11', 'upright']].map(([positionLabel, code, orientation], i) => ({ index: i + 1, positionLabel, positionDescription: '', orientation, cardId: code })) };
  celestial = { ...await import('../../worker/routes/celestial-harmony.js'), ...await import('../../worker/lib/celestial-report-delivery.js') };
  products = {
    'love-tarot': { body: loveBody, seed: (env, body = loveBody) => love.seedLoveTarot(env, 'owner', body, buildLoveTarotBase), adapter: love.loveTarotNarrativeAdapter },
    mindscan: { body: mindBody, seed: (env, body = mindBody) => mind.seedMindscanNarrative(env, 'owner', body), adapter: mind.mindscanNarrativeAdapter },
    'tarot-oracle': { body: oracleBody, seed: async (env, body = oracleBody) => oracle.seedTarotOracleNarrative(body, env), adapter: oracle.tarotOracleNarrativeAdapter },
  };
});
beforeEach(() => { calls = []; });

async function start(name, env, body) {
  const product = products[name], seeded = JSON.parse(JSON.stringify(await product.seed(env, body)));
  return { ...seeded, body: body || product.body, locale: (body || product.body).locale, evidenceHash: 'fixed', parts: {}, attempts: {} };
}
async function run(name, env, body) {
  const product = products[name], state = await start(name, env, body), adapter = product.adapter(env);
  for (const task of state.tasks) state.parts[task.id] = (await adapter.produce(task, state)).body;
  return { state, rendered: adapter.render(state), prompts: [...calls] };
}

// 고치기 전 소스(a047540143)로 잰 값. 바꾸지 않는다.
const BEFORE = {
  'love-tarot:OFF': ['3a6fe93e71834fc1', 'ea4376b7b3d2c543', '8fbde52a3aedda8a'],
  'love-tarot:ROLLOUT': ['91cb26f02c26fa7d', 'b85f43cb58b62f5d', '1534d859597e0835'],
  'mindscan:OFF': ['5f7fdd97811d472a', '019373e9fe1a88b3', '7259a8cb0a9f8e8f'],
  'mindscan:ROLLOUT': ['97a06c7859428bd5', '88d00388fc405918', 'de1419f4d529885a'],
  'tarot-oracle:OFF': ['125bd055cc8c0555', '1c9b14c05c12d368', '82b2c63ba269ce5c'],
  'tarot-oracle:ROLLOUT': ['95962c7e3006225c', 'e162e177ed420c8a', '757283eb31089db5'],
  'sky:WEB': ['09ae0abb4490963e', '8cf5315bfa5fea52', '628631af37889748'],
  'tea:three': [9, 28751, 'c2a6e3933979020f'],
  'tea:five': [11, 33234, 'd3ebe1d926159b4a'],
  'sky:TOSS': ['09ae0abb4490963e', 'f275c453d78f27af', '628631af37889748'],
};
describe('묶음이 없는 상담은 고치기 전과 같다', () => {
  for (const name of ['love-tarot', 'mindscan', 'tarot-oracle']) for (const [label, env] of [['OFF', {}], ['ROLLOUT', { TRAIT_PROFILE_V2: '' }]]) test(`${name} ${label}`, async () => {
    const { state, rendered, prompts } = await run(name, label === 'OFF' ? {} : engineRolloutEnv(env));
    const got = [sha(state), sha(prompts), sha(rendered)];
    expect(got).toEqual(BEFORE[`${name}:${label}`]);
  });
  test('묶음 없이 시작한 상담은 스위치가 켜진 뒤에 이어 써도 같다', async () => {
    for (const name of ['love-tarot', 'mindscan', 'tarot-oracle']) {
      calls = [];
      const state = await start(name, engineRolloutEnv({ TRAIT_PROFILE_V2: '' })), adapter = products[name].adapter(engineRolloutEnv({ TRAIT_PROFILE_V2: 'true' }));
      for (const task of state.tasks) state.parts[task.id] = (await adapter.produce(task, state)).body;
      expect([sha(state), sha(calls), sha(adapter.render(state))]).toEqual(BEFORE[`${name}:ROLLOUT`]);
    }
  });
});
async function runSky(env, snapshot) {
  let state = snapshot;
  for (let i = 0; i < 12; i += 1) state = { ...state, delivery: (await celestial.generateCelestialWave(env, state, async () => {})).delivery };
  return { state, rendered: celestial.celestialReadingFromDelivery(state), prompts: [...calls] };
}
const skyReading = () => buildCelestialMelodyReading({ cards: SKY, payment: {} }).reading;
describe('천체의 선율: 묶음이 없는 상담', () => {
  for (const [label, locale] of [['WEB', 'ko'], ['TOSS', '']]) test(label, async () => {
    const reading = skyReading(), base = celestial.buildCelestialHarmonyPrompt(reading, null);
    const { state, rendered, prompts } = await runSky({}, { body: {}, reading, locale: 'ko', prompt: locale ? appendLifeEditorial(base, { service: 'celestial-harmony', locale }) : base, delivery: { version: 1, parts: {}, attempts: {}, invalidAttempts: {} }, limited: false });
    const got = [sha(state.delivery), sha(prompts), sha([rendered.cards, rendered.summary])];
    expect(got).toEqual(BEFORE[`sky:${label}`]);
  });
});

const TEA = {
  three: [['present', '현재', 'S08', 'reversed'], ['flow', '흐름', 'M06', 'upright'], ['advice', '조언', 'S03', 'upright']],
  five: [['present', '현재', 'S08', 'reversed'], ['other', '상대/상황', 'M06', 'upright'], ['obstacle', '장애', 'S03', 'upright'], ['possibility', '가능성', 'W12', 'reversed'], ['advice', '조언', 'P04', 'upright']],
};
async function teaStart(spread) {
  const { __fortuneTeaHouseTestUtils: tea } = await import('../../worker/routes/fortune-tea-house.js');
  const tarotSpreadCards = TEA[spread].map(([positionId, positionLabel, code, orientation]) => {
    const card = TAROT_CARDS.find(row => row.code === code);
    return { positionId, positionLabel, positionMeaning: `${positionLabel}의 자리입니다.`, cardId: code, number: card.number, nameKo: card.nameKo, nameEn: card.nameEn, orientation, keywords: card.keywords, meaning: card[orientation].coreMeaning, reading: `${card.nameKo} 카드입니다.`, source: 'existing-card-data' };
  });
  const request = tea.normalizeRequest({ attemptId: 'tea', consultationMode: 'tarot', consultationVersion: 'tea-v2', tarotSpread: spread, selectedTeaCupId: 'gold-cinnamon', selectedTeaCupName: '황금 계피차', selectedTeaCupTopic: '금전운', question: '올해 돈의 흐름을 어떻게 잡아야 할까요?' });
  const fallback = tea.normalizeDraftResult({ consultationMode: 'tarot', tarotSpread: spread, tarot: tarotSpreadCards[0], tarotSpreadCards }, request);
  return { tea, request, fallback, groups: tea.buildTeaCheckpointGroups(request, fallback) };
}
const teaPrompts = async (env, { tea, request, fallback, groups }, extra) => {
  calls = [];
  for (const group of groups) await tea.generateFortuneTeaGroup(env, { request, fallback, group, consultationMode: 'tarot', timeoutMs: 1000, ...extra });
  return calls.map(prompt => prompt.replace(/"todayKst": "[^"]+"/gu, '"todayKst": ""'));
};
describe('찻집 타로: 묶음이 없는 상담', () => {
  for (const spread of ['three', 'five']) test(spread, async () => {
    const at = await teaStart(spread), prompts = await teaPrompts({}, at, { answerVoice: 'answer-voice-v5' });
    expect([prompts.length, Math.max(...prompts.map(prompt => prompt.length)), sha(prompts)]).toEqual(BEFORE[`tea:${spread}`]);
  });
});

const on = engineId => engineRolloutEnv({ TRAIT_PROFILE_V2: engineId });
test('바꿔 쓰는 지시의 원문이 소스에 그대로 있다', () => {
  const read = file => readFileSync(file, 'utf8').replace(/\r\n/gu, '\n'), pairs = (text, name) => [...text.split(`const ${name} = [`)[1].split('\n];')[0].matchAll(/^ {2}\[(['"])(.+?)\1, /gmu)].map(([, , from]) => from);
  const shared = pairs(read('worker/lib/tarot-trait-reading.js'), 'SETTLEMENTS'), tea = read('worker/routes/fortune-tea-house.js'), own = pairs(tea, 'TEA_TAROT_SETTLEMENTS');
  const sources = ['lib/tarot/paid-reading-contract.mjs', 'lib/tarot/topic-lock.mjs', 'lib/tarot/oracle-consultation.mjs'].map(read).join('\n');
  expect([shared.length, own.length]).toEqual([3, 7]);
  for (const from of shared) expect(sources).toContain(from);
  for (const from of own) expect(tea.split(from).length).toBeGreaterThan(2);
});
describe('찻집 타로: 새 상담', () => {
  test('맨 먼저 읽는 글이 사람을 알아보고, 카드는 자리의 뜻으로, 치우침은 보정한 값만 싣는다', async () => {
    const at = await teaStart('five'), meta = at.tea.teaTarotTraitMeta(on('tea-house-tarot'), at.request, at.fallback, at.groups, 'ko');
    expect([meta.answerVoice, meta.traitPack.opening]).toEqual(['answer-voice-v6', 'reading-main']);
    const prompts = await teaPrompts({}, at, meta), of = key => prompts[at.groups.findIndex(group => group.key === key)];
    expect(of('reading-main')).toContain('지금 가장 앞선 태도: 끈을 푸는 손끝의 마음');
    expect(of('tarot-card-0')).toContain('이미 알아봐 주었다');
    expect(of('tarot-card-1')).toContain('카드에 비친 상대의 모습');
    expect(of('tarot-card-2')).toContain('막히는 자리의 카드다');
    expect(of('action')).toContain('첫 글에서 이미 말한 태도');
    for (const prompt of prompts) {
      expect(prompt).not.toMatch(/수트 편중|무게중심|우세: |환영 인사 한 번만|어서 오세요 류|타고난 성향|대표 성향/u);
      expect(prompt).toContain('우연히도 흔히 나오는 정도');
    }
    if (process.env.SHOW_TAROT) console.log(Math.max(...prompts.map(prompt => prompt.length)));
  });
  test('다른 언어·다른 상품·모르는 카드는 예전 방식으로 시작한다', async () => {
    const at = await teaStart('three'), meta = (env, fallback, locale) => at.tea.teaTarotTraitMeta(env, at.request, fallback, at.groups, locale);
    expect(meta(on('tea-house-tarot'), at.fallback, 'en')).toEqual({});
    expect(meta(on('tea-house'), at.fallback, 'ko')).toEqual({});
    expect(meta(on('tea-house-tarot'), { tarotSpreadCards: [{ cardId: 'x', nameEn: 'x' }] }, 'ko')).toEqual({});
  });
  test('빠진 태도는 제자리 앞에 붙고, 묶음이 깨지면 본문이 그대로 나간다', async () => {
    const at = await teaStart('three'), meta = at.tea.teaTarotTraitMeta(on('tea-house-tarot'), at.request, at.fallback, at.groups, 'ko');
    const detail = id => Object.fromEntries(['coreMeaning', 'currentSituation', 'questionLink', 'advice', 'caution'].map(key => [key, prose(id + key, 1)]));
    const result = { ...at.fallback, yeoniReading: { intro: prose('ti', 1), main: prose('tm', 2), advice: prose('ta', 1), caution: prose('tc', 1) }, synthesis: { summary: prose('ts', 1) }, tarotSpreadCards: at.fallback.tarotSpreadCards.map((card, i) => ({ ...card, detail: detail(`d${i}`) })) };
    const out = at.tea.supplementTeaTarotTraits(result, { ...meta, groups: at.groups });
    expect(out.yeoniReading.intro).toMatch(/^카드가 지금의 모습부터 보여 줘요\./u);
    expect(out.yeoniReading.intro.endsWith(result.yeoniReading.intro)).toBe(true);
    expect(out.yeoniReading.main).toBe(result.yeoniReading.main);
    expect(out.tarotSpreadCards[0]).toEqual(result.tarotSpreadCards[0]);
    expect(out.tarotSpreadCards[2].detail.coreMeaning).toMatch(/^이 카드가 권하는 태도는 분명해요\./u);
    expect(at.tea.supplementTeaTarotTraits(out, { ...meta, groups: at.groups })).toEqual(out);
    expect(at.tea.supplementTeaTarotTraits(result, { traitPack: { ...meta.traitPack, rows: null }, groups: at.groups })).toEqual(result);
    if (process.env.SHOW_TAROT) console.log(out.yeoniReading.intro, out.tarotSpreadCards.map(card => card.detail.coreMeaning), out.synthesis.summary, out.yeoniReading.advice);
  });
});
describe('연애 타로: 새 상담', () => {
  test('첫 글이 사람을 알아보고, 카드마다 그 카드의 태도를 자리의 뜻으로 쓴다', async () => {
    const { state, prompts, rendered } = await run('love-tarot', on('love-tarot'));
    expect(state.answerVoice).toBe('answer-voice-v6');
    expect(state.tasks[0].id).toBe('overview');
    expect(state.traitPack.opening).toBe('overview');
    // 내가 바라보는 상대 = 손님의 자리(소드 에잇 역방향)
    expect(prompts[0]).toContain('지금 가장 앞선 태도: 끈을 푸는 손끝의 마음');
    expect(prompts[0]).toContain('지금의 태도를 알아보는 말 → 핵심 답');
    const card = id => prompts[state.tasks.findIndex(task => task.id === id)].split('[이번 부분')[1];
    expect(card('card-0')).toContain('이미 알아봐 주었다');
    expect(card('card-1')).toContain('카드에 비친 상대의 모습');
    expect(card('card-1')).not.toContain('지키려던 속마음:');
    expect(card('card-4')).toContain('막히는 자리의 카드다');
    expect(card('matrix')).toContain('우연히도 흔히 나오는 정도');
    for (const prompt of prompts) expect(prompt).not.toMatch(/\[타고난 성향|대표 성향/u);
    // 빠진 태도는 첫 문단에 이어 붙어 칸이 밀리지 않는다.
    expect(rendered.reading.overallVibe).toContain('카드가 지금의 모습부터 보여 줘요.');
    expect(rendered.reading.overallVibe.endsWith(state.parts.overview.split('\n\n')[0])).toBe(true);
    expect(rendered.reading.deepReading).toBe(state.parts.overview.split('\n\n')[1]);
    expect(rendered.reading.positionBreakdown.map(row => row.caution)).toEqual([0, 1, 2, 3, 4, 5].map(i => state.parts[`card-${i}`].split('\n\n')[3]));
    const said = rendered.deliverySections.map(row => row.body).join(' ').match(/[^.?!]+[.?!]/gu).map(line => line.trim());
    expect(new Set(said).size).toBe(said.length);
    if (process.env.SHOW_TAROT) console.log(rendered.deliverySections.map(row => `## ${row.title}\n${row.body.split('\n\n')[0]}`).join('\n\n'), Math.max(...prompts.map(p => p.length)));
  });
  test('이미 쓴 태도는 다시 붙이지 않고, 묶음이 깨져도 본문은 그대로 나간다', async () => {
    const { state } = await run('love-tarot', on('love-tarot'));
    const adapter = products['love-tarot'].adapter({}), say = state.traitPack.rows.overview.say;
    const told = { ...state, parts: { ...state.parts, overview: `${say} ${state.parts.overview}` } };
    expect(adapter.render(told).reading.overallVibe).toBe(told.parts.overview.split('\n\n')[0]);
    const broken = { ...state, traitPack: { ...state.traitPack, rows: { overview: { say: 3, facts: null } } } };
    expect(adapter.render(broken).reading.overallVibe).toBe(state.parts.overview.split('\n\n')[0]);
  });
  test('다른 언어와 꺼진 상품은 예전 방식으로 시작한다', async () => {
    const body = { ...products['love-tarot'].body, locale: 'en' };
    expect((await start('love-tarot', on('love-tarot'), body)).traitPack).toBeUndefined();
    expect((await start('love-tarot', on('mindscan'))).traitPack).toBeUndefined();
  });
});
describe('마인드스캔: 새 상담', () => {
  const section = (main, sub, orientation = 'upright') => ({ mainCard: { code: main }, subCard: { code: sub }, orientation });
  test('78장 모두 정·역의 신호가 있고, 같은 자리라도 카드가 다르면 신호가 다르다', () => {
    for (const card of TAROT_CARDS) for (const orientation of ['upright', 'reversed']) {
      const { signal, temperature } = mindscanCardSignal(card.code, orientation);
      expect(['긍정', '혼란', '방어', '미련', '거리두기', '재접근 가능']).toContain(signal);
      expect(temperature >= 1 && temperature <= 5).toBe(true);
    }
    const warm = mindscanSignals([['C02', 'M19'], ['C10', 'W12'], ['C06', 'C11'], ['M06', 'C01'], ['M17', 'W08']].map(([a, b]) => section(a, b)));
    const cold = mindscanSignals([['S13', 'S14'], ['C04', 'S10'], ['W07', 'S08'], ['M09', 'M13'], ['M21', 'W10']].map(([a, b]) => section(a, b)));
    expect(warm.sections.map(row => row.loveSignal)).toEqual(['긍정', '긍정', '미련', '긍정', '재접근 가능']);
    expect(cold.sections.map(row => row.loveSignal)).toEqual(['방어', '거리두기', '방어', '거리두기', '거리두기']);
    expect([warm.emotionalTemperature, cold.emotionalTemperature]).toEqual([5, 2]);
    expect(warm.relationshipStage).not.toBe(cold.relationshipStage);
    expect(mindscanSignals([section('C01', 'XX')])).toBeNull();
  });
  test('첫 글이 사람을 알아보고 답하며, 화면의 신호가 카드에서 나온다', async () => {
    const { state, prompts, rendered } = await run('mindscan', on('mindscan'));
    expect([state.tasks[0].id, state.traitPack.opening]).toEqual(['intro', 'intro']);
    const expected = mindscanSignals(state.sectionInputs);
    expect(rendered.sections.map(row => [row.loveSignal, row.emotionalTemperature])).toEqual(expected.sections.map(row => [row.loveSignal, row.emotionalTemperature]));
    expect(rendered.summaryCard.emotionalTemperature).toBe(expected.emotionalTemperature);
    prompts.slice(1, 6).forEach((prompt, i) => expect(prompt).toContain(`애정 신호 "${expected.sections[i].loveSignal}"`));
    expect(prompts[2]).toContain('카드에 비친 상대의 모습');
    expect(prompts[5].split('[이번 부분')[1]).toContain('이미 알아봐 주었다');
    expect(prompts.join()).not.toMatch(/단정할 수 없는 이유|함께 읽는 기준|\[타고난 성향/u);
    expect(rendered.intro.startsWith('카드가 지금의 모습부터 보여 줘요.')).toBe(true);
    expect(rendered.sections[1].caution).toBe(state.parts['section-1'].split('\n\n')[4]);
    if (process.env.SHOW_TAROT) console.log(rendered.deliverySections.map(row => `## ${row.title}\n${row.body.split('\n\n')[0]}`).join('\n\n'), JSON.stringify(expected), state.sectionInputs.map(x => `${x.mainCard.nameKo}+${x.subCard.nameKo} ${x.orientation}`), Math.max(...prompts.map(p => p.length)));
  });
});
describe('오라클: 새 상담', () => {
  test('첫 글이 해석 기준 대신 사람을 알아보고, 카드는 자리의 뜻으로 읽는다', async () => {
    const { state, prompts, rendered } = await run('tarot-oracle', on('tarot-oracle'));
    const at = id => prompts[state.tasks.findIndex(task => task.id === id)];
    expect(state.tasks[0]).toMatchObject({ id: 'coreQuestion', title: '지금의 마음과 질문의 답' });
    expect(at('coreQuestion')).toContain('혼자여도 제 뜻을 지키는 배짱');
    expect(at('card.0.0').split('[이번 부분')[1]).toContain('이미 알아봐 주었다');
    expect(at('card.1.0')).toContain('막히는 자리의 카드다');
    expect(at('card.2.0')).toContain('조언 자리의 카드다');
    expect(prompts.join()).not.toMatch(/참고용 조언|질문을 해석하는 기준|\[타고난 성향/u);
    expect(rendered.consultation.coreQuestion.startsWith('카드가 지금의 모습부터 보여 줘요.')).toBe(true);
    expect(rendered.sections[0].body).toBe(rendered.consultation.coreQuestion);
    expect(rendered.consultation.positionReadings[1].positionAdvice).toBe(state.parts['card.1.0'].split('\n\n').at(-1));
  });
  test('카드가 가장 많은 배열은 태도를 짧게 실어 호출 길이가 예전과 거의 같다', async () => {
    const base = products['tarot-oracle'].body, longest = async (env, count) => {
      calls = [];
      const { prompts } = await run('tarot-oracle', env, { ...base, cards: TAROT_CARDS.slice(30, 30 + count).map((card, i) => ({ index: i + 1, positionLabel: `${i + 1}번째 흐름`, orientation: i % 2 ? 'upright' : 'reversed', cardId: card.code })) });
      return Math.max(...prompts.map(prompt => prompt.length));
    };
    const sizes = [await longest(engineRolloutEnv({ TRAIT_PROFILE_V2: '' }), 3), await longest(on('tarot-oracle'), 3), await longest(engineRolloutEnv({ TRAIT_PROFILE_V2: '' }), 14), await longest(on('tarot-oracle'), 14)];
    if (process.env.SHOW_TAROT) console.log(sizes);
    expect(sizes[3] - sizes[2]).toBeLessThan(1_000);
  });
  test('자리 이름이 상대뿐이면 손님의 태도를 지어내지 않고 예전 방식으로 시작한다', async () => {
    const body = { ...products['tarot-oracle'].body, cards: [{ ...products['tarot-oracle'].body.cards[0], positionLabel: '상대의 속마음' }] };
    expect((await start('tarot-oracle', on('tarot-oracle'), body)).traitPack).toBeUndefined();
  });
  test('나의 태도 자리를 먼저 찾고 주변 환경은 손님의 태도로 읽지 않는다', async () => {
    const labels = ['현재 상황', '주변 환경', '나의 태도', '과거 영향'], base = products['tarot-oracle'].body;
    const body = { ...base, cards: ['M01', 'C04', 'S08', 'P09'].map((cardId, i) => ({ index: i + 1, positionLabel: labels[i], orientation: 'upright', cardId })) };
    const { traitPack } = await start('tarot-oracle', on('tarot-oracle'), body);
    expect(traitPack.lead).toBe('느슨한 끈에 묶인 마음');
    expect(Object.fromEntries(Object.entries(traitPack.rows).map(([id, row]) => [id, row.role]))).toMatchObject({ 'card.0.0': 'other', 'card.1.0': 'around', 'card.2.0': 'self', 'card.3.0': 'past' });
    expect(traitPack.rows['card.1.0'].say + traitPack.rows['card.3.0'].say).toBe('');
  });
});
describe('천체의 선율: 새 상담', () => {
  const fresh = env => {
    const reading = skyReading();
    return { body: {}, reading, locale: 'ko', ...celestial.pinCelestialTraits(env, reading, celestial.buildCelestialHarmonyPrompt(reading, null)), delivery: { version: 1, parts: {}, attempts: {}, invalidAttempts: {} }, limited: false };
  };
  test('화면 맨 위 종합이 태양 카드로 사람을 알아보고, 행성마다 그 카드의 태도를 쓴다', async () => {
    const snapshot = fresh(on('celestial-harmony'));
    expect(snapshot.answerVoice).toBe('answer-voice-v6');
    const { state, rendered, prompts } = await runSky({}, snapshot);
    const scope = index => prompts[index].split('[이번 호출 범위가')[1];
    expect(scope(0)).toContain('지금 가장 앞선 태도: 끈을 푸는 손끝의 마음');
    expect(scope(0)).toContain('overallTheme의 첫 문단에서');
    expect(scope(1)).toContain('이미 알아봐 주었다');
    expect(scope(2)).toContain('이 자리의 카드] 달');
    expect(prompts.join()).not.toMatch(/\n(?:strongestPlanetSignal|deepestShadow)=|\[타고난 성향/u);
    expect(rendered.summary.overallTheme.startsWith('카드가 지금의 모습부터 보여 줘요.')).toBe(true);
    expect(rendered.cards[0].archetypeReading).toBe(state.delivery.parts[0].archetypeReading);
    expect(rendered.cards[4].archetypeReading.endsWith(state.delivery.parts[4].archetypeReading)).toBe(true);
    expect(rendered.cards.filter((card, i) => card.archetypeReading !== state.delivery.parts[i].archetypeReading)).toHaveLength(10);
    if (process.env.SHOW_TAROT) console.log(rendered.summary.overallTheme, rendered.cards.map(card => card.archetypeReading.split('\n\n')[0]).join('\n'), Math.max(...prompts.map(p => p.length)));
  });
  test('꺼져 있거나 다른 언어면 예전 지시문으로 시작한다', () => {
    const reading = skyReading();
    expect(celestial.pinCelestialTraits(on('love-tarot'), reading, 'p')).toBeNull();
    expect(celestial.pinCelestialTraits(on('celestial-harmony'), reading, 'p', 'en')).toBeNull();
  });
});
