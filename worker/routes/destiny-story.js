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
import { STORY_TURN_RESPONSE_SCHEMA } from '../../lib/destiny-story/engine/turn-output.mjs';
import { READING_COPY_KO } from '../../app/destiny-story/reading-copy.mjs';
import { callGeminiText } from '../lib/gemini.js';
import { createDestinyStoryStore } from '../lib/destiny-story-store.js';
import { startStory, playStoryTurn, storySessionView, mockTurnRaw, StoryPlayError } from '../destiny-story/play.js';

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
// POST /api/destiny-story/sessions            { profileId, packKey }                 → 이야기 시작(첫 장면 생성)
// GET  /api/destiny-story/sessions/:id                                               → 이어 읽기
// POST /api/destiny-story/sessions/:id/turns  { requestId, revision, choiceIndex | text } → 한 턴
// 스위치는 DESTINY_STORY_PLAY_V1('true' 일 때만). 🔴 결제가 붙기 전이라 운영에서 켜지 않는다(켜면 로그인 이용자가 LLM 을 무료로 쓴다).
export const destinyStoryPlayOn = (env) => String(env?.DESTINY_STORY_PLAY_V1 ?? '').trim() === 'true';

const STAT_NAMES = Object.fromEntries(Object.entries(READING_COPY_KO).filter(([key]) => key.startsWith('stat.')).map(([key, value]) => [key.slice(5), value]));

const storyGenerator = (env) => async (prompt) => {
  const result = await callGeminiText(env, prompt.user, {
    systemPrompt: prompt.system,
    locale: 'ko',
    responseMimeType: 'application/json',
    responseSchema: STORY_TURN_RESPONSE_SCHEMA,
    // 본문 상한 1,400자 + 선택지 3개 + JSON 틀. 넉넉히 잡아 잘림을 막는다(분량을 올리면 이 값도 올린다).
    maxOutputTokens: 4096,
    thinkingBudget: 0,
    temperature: 0.9,
    timeoutMs: 45000,
    logContext: { feature: 'destiny-story-turn', promptVersion: prompt.version },
  });
  if (!result.ok) return { ok: false, code: result.error || 'LLM_FAILED' };
  if (result.isMock) return { ok: true, raw: mockTurnRaw(prompt) };
  try { return { ok: true, raw: JSON.parse(result.text) }; } catch { return { ok: true, raw: null }; }
};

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
    if (parts.length === 0) {
      if (request.method !== 'POST') return methodNotAllowed();
      const body = await readJson(request);
      const profileId = String(body?.profileId || '').trim();
      if (!profileId) throw createHttpError(400, 'profileId is required', { code: 'PROFILE_REQUIRED' });
      const card = await withMongoRetry(env, () => ProfileCard.findOne({ userId, profileId }).lean());
      const natalInput = card ? natalInputFromProfile(card) : null;
      if (!natalInput) throw createHttpError(404, 'profile not found', { code: 'PROFILE_NOT_FOUND' });
      let profile;
      try {
        profile = compileDestinyProfile({ ...natalInput, gender: ['M', 'F'].includes(card.gender) ? card.gender : null }, { asOf: todayKstYmd() });
      } catch (error) {
        if (!(error instanceof DestinyProfileInputError)) throw error;
        throw createHttpError(422, 'birth info is incomplete', { code: 'BIRTH_INFO_INCOMPLETE' });
      }
      const packKey = String(body?.packKey || '').trim();
      const view = await startStory({ userId, profileId, packKey, profile, reading: buildDestinyReading(profile, { workKey: packKey }), statNames: STAT_NAMES, store, generate, newId: () => crypto.randomUUID() });
      response = json({ ok: true, session: view }, { status: 201 });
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
