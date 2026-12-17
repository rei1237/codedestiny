/** @jest-environment node */
// 타로 상담의 "지금의 태도" 묶음(2026-12-17, docs/context/trait-first.md). 묶음이 없는 상담은 지시문·수치·글이 고치기 전과 글자까지 같다.
import { createHash } from 'node:crypto';
import { jest } from '@jest/globals';
import { appendLifeEditorial } from '../../worker/lib/consultation-life-editorial.js';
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
  'sky:TOSS': ['09ae0abb4490963e', 'f275c453d78f27af', '628631af37889748'],
};
describe('묶음이 없는 상담은 고치기 전과 같다', () => {
  for (const name of ['love-tarot', 'mindscan', 'tarot-oracle']) for (const [label, env] of [['OFF', {}], ['ROLLOUT', { TRAIT_PROFILE_V2: '' }]]) test(`${name} ${label}`, async () => {
    const { state, rendered, prompts } = await run(name, label === 'OFF' ? {} : engineRolloutEnv(env));
    const got = [sha(state), sha(prompts), sha(rendered)];
    expect(got).toEqual(BEFORE[`${name}:${label}`]);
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
