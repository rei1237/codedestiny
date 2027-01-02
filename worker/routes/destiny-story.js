// 운명 서사 — "내 팔자 이야기" 미리보기(GET /api/destiny-story/preview). 설계: docs/context/destiny-story.md 11.3.
// 로그인한 이용자의 저장된 프로필 카드 하나를 읽어 결정론 해설을 돌려준다. DB 쓰기·LLM·결제가 없다.
// 스위치는 worker/lib/engine-rollout.js 표의 DESTINY_STORY_PREVIEW_V1('true' 일 때만 켜짐). 줄이 없으면 404 다.
import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { ProfileCard } from '../lib/models.js';
import { json, notFound, methodNotAllowed, createHttpError, handleRouteError, readJson } from '../lib/http.js';
import { natalInputFromProfile } from '../lib/life-calibration-compute.js';
import { todayKstYmd } from '../lib/love-secret-ai-calendar.js';
import { buildDestinyStoryPreview } from '../../lib/destiny-story/preview.mjs';
import { DestinyProfileInputError, compileDestinyProfile } from '../../lib/destiny-story/profile/compile.mjs';
import { buildDestinyReading } from '../../lib/destiny-story/reading/healing.mjs';
import { buildStatConsult } from '../../lib/destiny-story/reading/stat-consult.mjs';
import { STORY_TURN_GENERATION } from '../../lib/destiny-story/engine/turn-prompt.mjs';
import { findStoryPartner, rankStoryPartners, storyCast, storyPartnerBond } from '../../lib/destiny-story/engine/partner.mjs';
import { getStoryPack } from '../../lib/destiny-story/packs/index.mjs';
import { READING_COPY_KO } from '../../app/destiny-story/reading-copy.mjs';
import { callGeminiText } from '../lib/gemini.js';
import { createDestinyStoryStore } from '../lib/destiny-story-store.js';
import { startStory, playStoryTurn, storySessionView, storySessionSummary, STORY_PLAY_LIMITS, mockTurnRaw, StoryPlayError } from '../destiny-story/play.js';

export const destinyStoryPreviewOn = (env) => String(env?.DESTINY_STORY_PREVIEW_V1 ?? '').trim() === 'true';

export async function handleDestinyStoryPreview(request, env) {
  let response;
  try {
    if (!destinyStoryPreviewOn(env)) return notFound();
    if (request.method !== 'GET') return methodNotAllowed();
    const auth = await requireUserFromRequest(request, env);
    const profileId = String(new URL(request.url).searchParams.get('profileId') || '').trim();
    if (!profileId) throw createHttpError(400, 'profileId is required', { code: 'PROFILE_REQUIRED' });
    await connectDb(env);
    const card = await withMongoRetry(env, () => ProfileCard.findOne({ userId: String(auth.userId), profileId }).lean());
    const natalInput = card ? natalInputFromProfile(card) : null;
    if (!natalInput) throw createHttpError(404, 'profile not found', { code: 'PROFILE_NOT_FOUND' });
    const gender = ['M', 'F'].includes(card.gender) ? card.gender : null;
    try {
      response = json({ ok: true, ...buildDestinyStoryPreview({ ...natalInput, gender }, { asOf: todayKstYmd() }) });
    } catch (error) {
      if (!(error instanceof DestinyProfileInputError)) throw error;
      throw createHttpError(422, 'birth info is incomplete', { code: 'BIRTH_INFO_INCOMPLETE' });
    }
  } catch (error) { response = await handleRouteError(error, { request, env }); }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

// ── 턴 루프(docs/context/destiny-story.md 13장) ─────────────────────────────────────────
// POST /api/destiny-story/sessions            { profileId, packKey, partnerId? }     → 이야기 시작(첫 장면 생성). 상대 인물이 있는 작품은 partnerId 필수
// GET  /api/destiny-story/sessions/partners?profileId=&packKey=&gender=             → 타고난 합이 높은 상대 3명(읽기 전용)
// GET  /api/destiny-story/sessions/:id                                               → 이어 읽기
// GET  /api/destiny-story/sessions/consult?profileId=                               → 시작 전 능력치 상담(읽기 전용)
// POST /api/destiny-story/sessions/:id/turns  { requestId, revision, choiceIndex | text } → 한 턴
// 스위치는 DESTINY_STORY_PLAY_V1('true' 일 때만). 🔴 결제가 붙기 전이라 운영에서 켜지 않는다(켜면 로그인 이용자가 LLM 을 무료로 쓴다).
export const destinyStoryPlayOn = (env) => String(env?.DESTINY_STORY_PLAY_V1 ?? '').trim() === 'true';

const STAT_NAMES = Object.fromEntries(Object.entries(READING_COPY_KO).filter(([key]) => key.startsWith('stat.')).map(([key, value]) => [key.slice(5), value]));

const storyGenerator = (env) => async (prompt) => {
  const result = await callGeminiText(env, prompt.user, {
    systemPrompt: prompt.system,
    locale: 'ko',
    responseMimeType: 'application/json',
    responseSchema: prompt.schema,
    ...STORY_TURN_GENERATION,
    logContext: { feature: 'destiny-story-turn', promptVersion: prompt.version },
  });
  if (!result.ok) return { ok: false, code: result.error || 'LLM_FAILED' };
  if (result.isMock) return { ok: true, raw: mockTurnRaw(prompt) };
  try { return { ok: true, raw: JSON.parse(result.text) }; } catch { return { ok: true, raw: null }; }
};

// 프로필 카드 → 운명 프로필. 이야기 시작과 능력치 상담이 같은 길로 읽는다.
async function loadDestinyProfile(env, userId, rawProfileId) {
  const profileId = String(rawProfileId || '').trim();
  if (!profileId) throw createHttpError(400, 'profileId is required', { code: 'PROFILE_REQUIRED' });
  const card = await withMongoRetry(env, () => ProfileCard.findOne({ userId, profileId }).lean());
  const natalInput = card ? natalInputFromProfile(card) : null;
  if (!natalInput) throw createHttpError(404, 'profile not found', { code: 'PROFILE_NOT_FOUND' });
  const birthInfo = { ...natalInput, gender: ['M', 'F'].includes(card.gender) ? card.gender : null };
  try {
    return { profileId, birthInfo, profile: compileDestinyProfile(birthInfo, { asOf: todayKstYmd() }) };
  } catch (error) {
    if (!(error instanceof DestinyProfileInputError)) throw error;
    throw createHttpError(422, 'birth info is incomplete', { code: 'BIRTH_INFO_INCOMPLETE' });
  }
}

export async function handleDestinyStoryPlay(request, env) {
  let response;
  try {
    if (!destinyStoryPlayOn(env)) return notFound();
    const parts = new URL(request.url).pathname.replace(/\/+$/, '').split('/').slice(4);
    const auth = await requireUserFromRequest(request, env);
    const userId = String(auth.userId);
    await connectDb(env);
    const store = createDestinyStoryStore(env);
    const generate = storyGenerator(env);
    if (parts.length === 0 && request.method === 'GET') {
      // 이어 보기 목록(읽기 전용). 한 사람의 이야기는 sessionsPerUser 를 넘지 않으므로 그 수만큼만 읽는다.
      const rows = await store.listByUser(userId, STORY_PLAY_LIMITS.sessionsPerUser);
      response = json({ ok: true, sessions: rows.map(storySessionSummary).filter(Boolean) });
    } else if (parts.length === 0) {
      if (request.method !== 'POST') return methodNotAllowed();
      const body = await readJson(request);
      const { profileId, profile, birthInfo } = await loadDestinyProfile(env, userId, body?.profileId);
      const packKey = String(body?.packKey || '').trim();
      // 상대 인물이 있는 작품: 고른 상대와의 타고난 합을 서버가 다시 계산해 저장한다(화면이 보낸 값을 믿지 않는다).
      const member = findStoryPartner(getStoryPack(packKey), String(body?.partnerId || '').trim());
      const partner = member ? storyPartnerBond(birthInfo, member, { asOf: todayKstYmd() }) : null;
      const view = await startStory({ userId, profileId, packKey, profile, partner, reading: buildDestinyReading(profile, { workKey: packKey }), statNames: STAT_NAMES, store, generate, newId: () => crypto.randomUUID() });
      response = json({ ok: true, session: view }, { status: 201 });
    } else if (parts.length === 1 && parts[0] === 'consult') {
      // 이야기 시작 전 능력치 상담(읽기 전용: LLM·DB 쓰기 없음). 이야기 ID 는 UUID 라 이 이름과 겹치지 않는다.
      if (request.method !== 'GET') return methodNotAllowed();
      const { profile } = await loadDestinyProfile(env, userId, new URL(request.url).searchParams.get('profileId'));
      response = json({ ok: true, consult: buildStatConsult(profile) });
    } else if (parts.length === 1 && parts[0] === 'partners') {
      // 상대 고르기(읽기 전용: LLM·DB 쓰기 없음). 타고난 합이 높은 순서로 세 명만 내보낸다.
      if (request.method !== 'GET') return methodNotAllowed();
      const query = new URL(request.url).searchParams;
      const pack = getStoryPack(String(query.get('packKey') || '').trim());
      if (!storyCast(pack)) throw createHttpError(404, 'story has no cast', { code: 'STORY_CAST_NOT_FOUND' });
      const { birthInfo } = await loadDestinyProfile(env, userId, query.get('profileId'));
      const gender = ['M', 'F'].includes(query.get('gender')) ? query.get('gender') : null;
      response = json({ ok: true, partners: rankStoryPartners(birthInfo, pack, { asOf: todayKstYmd(), gender }) });
    } else {
      const session = await store.findOwned(String(parts[0] || '').slice(0, 80), userId);
      if (!session) throw createHttpError(404, 'story not found', { code: 'STORY_NOT_FOUND' });
      if (parts.length === 1) {
        if (request.method !== 'GET') return methodNotAllowed();
        response = json({ ok: true, session: storySessionView(session) });
      } else if (parts.length === 2 && parts[1] === 'turns') {
        if (request.method !== 'POST') return methodNotAllowed();
        const body = await readJson(request);
        response = json({ ok: true, session: await playStoryTurn({ session, input: body, statNames: STAT_NAMES, store, generate }) });
      } else return notFound();
    }
  } catch (error) {
    response = error instanceof StoryPlayError
      ? json({ ok: false, code: error.code, ...error.extra }, { status: error.status })
      : await handleRouteError(error, { request, env });
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
