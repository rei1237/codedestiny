// Yeoni/Neo consultations on the shared consultation pipeline (worker/yeongnyangi): the same requests, queue,
// chapter generation, validation and recovery as Yeongnyangi, at the fortune-chat per-use price with the
// account's one free consultation. Creating and activating are gated by ENABLE_FORTUNE_CHAT_CONSULTATIONS;
// reading, continuing and listing stay open so a consultation already started is never stranded by the flag.
// Every consultation needs an account; guests only read the flag (/consultations/status) and log in to start.
import { requireUserFromRequest } from '../lib/auth.js';
import { withMongoRetry } from '../lib/db.js';
import { json, readJson, createHttpError, handleRouteError, notFound } from '../lib/http.js';
import { enforceSensitiveEndpointSecurity } from '../lib/security/index.js';
import { CHAT_FEATURE_KEYS, isChatFeatureKey, chatPaymentRequestId, hasRequestAccess } from '../yeongnyangi/access-methods.js';
import { readAndContinueFortune } from '../yeongnyangi/delivery.js';
import { touchViewed } from '../yeongnyangi/view-heartbeat.js';
import { retryFortune } from '../yeongnyangi/retry.js';
import { CHAT_ACCESS_CHOICES } from '../yeongnyangi/per-use-access.js';
import { ownerId, readRequest, YeongnyangiRequest } from '../yeongnyangi/repository.js';
import { activateFortune, drawTarotSpread, prepareFortune, presentFortune } from '../yeongnyangi/service.ts';

import { chatQuestionProducts, yeoniQuestionProducts } from '../yeongnyangi/payments/catalog.ts';
import { ONE_QUESTION_PLANS } from '../yeongnyangi/fortune/ask/one-question.ts';
import { questionConversation } from '../yeongnyangi/question-followup.ts';
import { QUESTION_POLICY_VERSION, FOLLOWUP_LIMITS, questionScopes } from '../yeongnyangi/fortune/ask/question-policy.ts';
// 인생 보정(docs/context/life-calibration.md): 소비처 id 'fortune-chat'. 로더는 쓸 때만 불러온다.
const loadChatHistory = async (env, args) => (await import('../lib/life-calibration-compute.js')).loadSelfLifeCalibration(env, args);

const PERSONAS = ['yeoni', 'neo'];
const readOptions = { retries: 1, retryOnOperationTimeout: true, retryAdmissionOnOverload: true };
const messages = {
  QUESTION_SCOPE_REQUIRED: '질문과 필요한 상황을 확인한 뒤 상담 범위를 선택해 주세요.',
  QUESTION_PRODUCT_MISMATCH: '질문의 범위와 선택한 상품이 달라요. 상담 범위를 다시 확인해 주세요.',
  QUESTION_SCOPE_UNSUPPORTED: '이 체계에서 지원하는 상담 범위를 확인해 주세요.',
  PARTNER_REQUIRED: '두 사람을 비교하려면 상대 프로필도 선택해 주세요.',
  QUESTION_FOLLOWUP_BUSY: '같은 질문의 답변을 확인 중이에요. 잠시 후 다시 확인해 주세요.',
  QUESTION_FOLLOWUP_SUPPORT: '추가 질문 횟수는 사용하지 않았어요. 기존 상담을 기준으로 지원 문의를 남겨 주세요.',
  QUESTION_CONVERSATION_CLOSED: '이 상담의 추가 질문이 마무리됐어요. 저장된 답변은 계속 읽을 수 있어요.',
  INVALID_PERSONA: '상담할 친구를 다시 골라 주세요.',
  PRODUCT_SALE_DISABLED: '지금은 새 한 질문 상담을 받지 않아요. 이미 시작한 상담은 보관함에서 이어 볼 수 있어요.',
  INVALID_QUESTION: '질문은 1,000자까지 적을 수 있어요. 가장 궁금한 한 가지만 남겨 주세요.',
  PRODUCT_NOT_FOUND: '이 운세는 아직 대화형 상담으로 준비되지 않았어요. 다른 운세를 골라 주세요.',
  QUESTION_REQUIRED: '가장 궁금한 한 가지를 적어 주세요.',
  INVALID_CONSULTATION_KIND: '타로로 볼 고민의 종류를 다시 골라 주세요.',
  PROFILE_REQUIRED: '상담할 프로필을 선택해 주세요.',
  PROFILE_NOT_FOUND: '이 계정에서 프로필을 찾지 못했어요. 다시 선택해 주세요.',
  BIRTH_TIME_REQUIRED: '이 운세에는 출생시간이 필요해요. 프로필의 시간을 확인해 주세요.',
  BIRTH_PLACE_REQUIRED: '이 운세에는 출생지역이 필요해요. 도시와 국가를 입력해 주세요.',
  PREMIUM_BIRTH_REQUIRED: '이 상담에는 출생시간, 성별, 출생지역이 모두 필요해요.',
  INVALID_BIRTH_DATE: '생년월일을 다시 확인해 주세요.',
  INVALID_LUNAR_DATE: '음력 날짜와 윤달 여부를 다시 확인해 주세요.',
  INVALID_BIRTH_TIME: '출생시간을 시와 분으로 입력해 주세요.',
  READING_LOCALE_UNAVAILABLE: '이 상담은 한국어로 이용해 주세요.',
  PAYMENT_REQUIRED: '이번 상담은 1회 결제 후 이어서 볼 수 있어요.',
  DIRECT_ONLY_PAYMENT_REQUIRED: '한 질문 상담은 카드 결제로만 열 수 있어요. 이용권과 월정석은 쓰이지 않아요.',
  FREE_TRIAL_USED: '신규 무료 상담은 종료됐어요. 상담 범위와 결제 수단을 확인해 주세요.',
  PAYMENT_EVIDENCE_PENDING: '결제 확인이 아직 끝나지 않았어요. 다시 결제하지 말고 잠시 후 다시 확인해 주세요.',
  PG_PAYMENT_NOT_PAID: '진행 중인 결제가 있어요. 결제를 마치거나 취소한 뒤 다시 선택해 주세요.',
  FREE_TRIAL_RESTORED: '상담을 완료하지 못했어요. 기존 상담 내역을 기준으로 지원 문의를 남겨 주세요.',
  INSUFFICIENT_HONEY_DROPS: '꿀방울이 부족해요. 매일 출석해 30방울을 모으면 연이 상담을 열 수 있어요.',
  HONEY_NOT_AVAILABLE: '꿀방울은 연이 기본 상담에서만 쓸 수 있어요. 결제나 이용권을 선택해 주세요.',
  HONEY_ALREADY_RESTORED: '이 상담의 꿀방울은 이미 돌려드렸어요. 새 상담을 시작해 주세요.',
  HONEY_RESTORED: '상담을 완료하지 못해 사용한 꿀방울 30개를 돌려드렸어요.',
  COIN_RESTORED: '상담을 완료하지 못해 사용한 코인을 돌려드렸어요.',
  PAYMENT_NOT_ACTIVE:'결제 또는 환불 상태 확인이 필요해요. 다시 결제하지 말고 결제 내역을 확인해 주세요.',
  PRICE_CHANGED: '상담 가격이 바뀌었어요. 처음 화면에서 가격을 확인한 뒤 다시 시작해 주세요.',
  LLM_NOT_CONFIGURED: '지금은 상담을 준비하고 있어요. 결제는 진행되지 않아요.',
  GENERATION_QUEUE_UNAVAILABLE: '상담 재개를 접수하지 못했어요. 잠시 후 같은 상담에서 다시 시도해 주세요.',
  GENERATION_REVIEW_REQUIRED: '남은 이야기를 이어서 만드는 중이에요. 이미 저장된 부분은 지금 볼 수 있고, 추가 결제 없이 복구해요.',
  FORTUNE_PROVIDER_FAILED: '상담을 잠시 멈췄어요. 다시 결제하지 말고 같은 상담에서 이어가 주세요.',
  FORTUNE_NOT_FOUND: '상담을 찾지 못했어요.',
};

const enabled = env => String(env?.ENABLE_FORTUNE_CHAT_CONSULTATIONS || '').trim() === 'true';
const persona = value => (PERSONAS.includes(value) ? value : '');
const isChat = row => Boolean(persona(row?.persona)) && isChatFeatureKey(row?.featureKey);



// 판매 중인 한 질문 등급만 알린다. 화면은 여기서 받은 가격·장 수·이어 묻기만 보여 준다.
const oneQuestionOffers = () => yeoniQuestionProducts().map(product => ({
  id: product.id, domain: product.domain, plan: product.questionPlan, name: ONE_QUESTION_PLANS[product.questionPlan].name,
  featureKey: product.cdFeatureKey, priceKRW: product.priceKRW, chapters: product.chapterCount, followups: ONE_QUESTION_PLANS[product.questionPlan].followups,
}));

async function present(env, userId, row) {
  const paid = hasRequestAccess(row);
  return {
    ...presentFortune(row),
    persona: row.persona,
    paidFeatureKey: row.featureKey,
    paymentRequestId: chatPaymentRequestId(String(row._id)),
    // 결제 수단은 이 상담 화면에만 알린다. presentFortune 은 공유·기록 라이브러리도 쓰므로 거기에 넣지 않는다.
    perUseSource: row.perUseSource || '',
    ...(paid || row.state !== 'CREATED' ? {} : { freeTrialAvailable: false }),
  };
}

// A Yeongnyangi request never answers here; this route only serves the consultations it created.
async function readChat(env, userId, id) {
  const row = await readRequest(env, userId, id);
  if (!isChat(row)) throw createHttpError(404, messages.FORTUNE_NOT_FOUND, { code: 'FORTUNE_NOT_FOUND' });
  return row;
}

async function list(env, userId, chosen) {
  const rows = await withMongoRetry(env, () => YeongnyangiRequest.find({ userId: ownerId(userId), persona: chosen, featureKey: { $in: CHAT_FEATURE_KEYS } })
    .select('_id productId state paymentId accessMethod perUseSource persona createdAt completedAt completedChapters snapshot.product.systems snapshot.manifest.id snapshot.analysis.consultation.question')
    .sort({ createdAt: -1, _id: -1 }).limit(30).lean(), readOptions);
  return rows.map(row => ({
    id: row._id, persona: row.persona, state: row.state, paid: hasRequestAccess(row), perUseSource: row.perUseSource || '', domain: row.snapshot?.product?.systems?.[0] || '',
    completedChapters: row.completedChapters || 0, totalChapters: row.snapshot?.manifest?.length || 0,
    question: row.snapshot?.analysis?.consultation?.question || '', createdAt: row.createdAt, completedAt: row.completedAt,
  }));
}

/** `path` is relative to /api/fortune-chat and starts with /consultations. */
export async function handleFortuneChatConsultations(request, env, path) {
  try {
    const url = new URL(request.url), method = request.method.toUpperCase();
    // Guests pick the room before they log in, so only the flag is public here — never a consultation.
    if (/^\/consultations\/status\/?$/.test(path)) {
      return method === 'GET' ? json({ ok: true, enabled: enabled(env) }) : notFound();
    }
    if (/^\/consultations\/catalog\/?$/.test(path)) {
      return method === 'GET' ? json({ok:true,enabled:enabled(env),version:QUESTION_POLICY_VERSION,products:chatQuestionProducts().map(product=>({...product,scope:questionScopes[product.fishId],followups:FOLLOWUP_LIMITS[product.fishId]})),oneQuestion:oneQuestionOffers()}, {headers:{'Cache-Control':'no-store'}}) : notFound();
    }
    const match = path.match(/^\/consultations(?:\/([a-f0-9]{64})(?:\/(activate|generate|draw|conversation)(?:\/(continue))?)?)?\/?$/);
    if (!match) return notFound();
    const [, id, action, conversationAction] = match;
    if (conversationAction && action !== 'conversation') return notFound();
    const auth = await requireUserFromRequest(request, env);
    if (method !== 'GET') {
      const security = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: `fortune-chat:consultations:${action || 'create'}`,
        allowedMethods: ['POST'], requireJson: true, rateLimit: { limit: 30, windowSeconds: 60 }, rateLimitKey: `${auth.userId}:fortune-chat-consultations:write` });
      if (!security.ok) return security.response;
    }
    const noStore = { headers: { 'Cache-Control': 'private, no-store' } };
    if (!id && method === 'GET') {
      const chosen = persona(url.searchParams.get('persona'));
      if (!chosen) throw createHttpError(400, messages.INVALID_PERSONA, { code: 'INVALID_PERSONA' });
      // `enabled` tells the page whether to open the new room for a fresh consultation; history and reading stay open either way.
      return json({ ok: true, enabled: enabled(env), consultations: await list(env, auth.userId, chosen) }, noStore);
    }
    if (!id && method === 'POST') {
      if (!enabled(env)) return notFound();
      const body = await readJson(request);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw createHttpError(400, '상담 요청 정보를 확인해 주세요.', { code: 'INVALID_REQUEST' });
      // Keep the deployed paid client usable until the question-first UI ships.
      // Any tier-bearing request must use the new contract; it cannot fall back to a legacy product.
      if((body.questionDecision!==undefined||body.fishId!==undefined||body.questionPlan!==undefined)&&body.questionDecision?.version!==QUESTION_POLICY_VERSION)throw createHttpError(400,'질문과 상담 범위를 먼저 확인해 주세요.',{code:'QUESTION_SCOPE_REQUIRED'});
      const chosen = persona(body.persona);
      if (!chosen) throw createHttpError(400, messages.INVALID_PERSONA, { code: 'INVALID_PERSONA' });
      const row = await prepareFortune(env, auth.userId, body, { persona: chosen, loadLifeHistory: loadChatHistory });
      return json({ ok: true, consultation: await present(env, auth.userId, row) }, { status: 201, ...noStore });
    }
    if (!id) return notFound();
    if (!action && method === 'GET') {
      await readChat(env, auth.userId, id);
      // Owner-scoped heartbeat for the completion mail; it never rejects.
      const [row] = await Promise.all([readAndContinueFortune(env, auth.userId, id), touchViewed(env, auth.userId, id)]);
      return json({ ok: true, consultation: await present(env, auth.userId, row) }, noStore);
    }
    if (action === 'activate' && method === 'POST') {
      if (!enabled(env)) return notFound();
      const body = await readJson(request);
      await readChat(env, auth.userId, id);
      const access = CHAT_ACCESS_CHOICES.includes(body?.access) ? body.access : '';
      const row = await activateFortune(env, auth.userId, id, { access });
      return json({ ok: true, consultation: await present(env, auth.userId, row) }, noStore);
    }
    if ((action === 'draw' || action === 'conversation') && method === 'POST') {
      await readChat(env, auth.userId, id);
      const body = await readJson(request);
      const row = action === 'draw' ? await drawTarotSpread(env, auth.userId, id, body) : await questionConversation(env, auth.userId, id, conversationAction === 'continue' ? { ...body, action: 'continue' } : body, loadChatHistory);
      return json({ok:true,consultation:await present(env,auth.userId,row)},noStore);
    }
    if (action === 'generate' && method === 'POST') {
      await readChat(env, auth.userId, id);
      const row = await retryFortune(env, auth.userId, id);
      return json({ ok: true, consultation: await present(env, auth.userId, row) }, { status: row.state === 'COMPLETED' ? 200 : 202, ...noStore });
    }
    return notFound();
  } catch (error) {
    const code = error?.code || error?.payload?.code;
    if (code === 'GENERATION_QUEUE_UNAVAILABLE') return json({ ok: false, code, message: messages[code], retryable: true, retryAfterSeconds: 30 }, { status: 503, headers: { 'Retry-After': '30' } });
    if (code && messages[code] && error?.status) return handleRouteError(createHttpError(error.status, messages[code], { ...error.payload, code }), { request, env });
    if (error?.code && error?.status && !error.payload) {
      return handleRouteError(createHttpError(error.status, '상담을 이어가지 못했어요. 잠시 후 다시 확인해 주세요.', { code: error.code }), { request, env });
    }
    return handleRouteError(error, { request, env });
  }
}
