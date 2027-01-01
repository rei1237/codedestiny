// 운명 서사 — "내 팔자 이야기" 미리보기(GET /api/destiny-story/preview). 설계: docs/context/destiny-story.md 11.3.
// 로그인한 이용자의 저장된 프로필 카드 하나를 읽어 결정론 해설을 돌려준다. DB 쓰기·LLM·결제가 없다.
// 스위치는 worker/lib/engine-rollout.js 표의 DESTINY_STORY_PREVIEW_V1('true' 일 때만 켜짐). 줄이 없으면 404 다.
import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { ProfileCard } from '../lib/models.js';
import { json, notFound, methodNotAllowed, createHttpError, handleRouteError } from '../lib/http.js';
import { natalInputFromProfile } from '../lib/life-calibration-compute.js';
import { todayKstYmd } from '../lib/love-secret-ai-calendar.js';
import { buildDestinyStoryPreview } from '../../lib/destiny-story/preview.mjs';
import { DestinyProfileInputError } from '../../lib/destiny-story/profile/compile.mjs';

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
