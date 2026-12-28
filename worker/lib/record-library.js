import { CHAT_FEATURE_KEYS, CHAT_ONE_QUESTION_PATH, chatOneQuestionResultPath, isChatOneQuestionKey } from '../../lib/fortune/chat-products.js';
import * as models from './models.js';
import { mongoose } from './db.js';
import { scopeConnection } from './db-scope-connection.js';
import { RECORD_SERVICES, SAVED_FEATURES, savedRecordPath } from '../../lib/records/service-registry.js';
import { resolveReviewProductByFeatureKey } from './review-product-catalog.js';
import { isStoredPaidResultRevoked } from './paid-result-revocation.js';
import { listServerPricedFeatureKeys, normalizePaidFeatureKey, getPaidFeatureBillingType } from './paid-feature-registry.js';
import { createHttpError } from './http.js';
import { getMasterLoveCodexPlan, MASTER_LOVE_CODEX_CHAPTERS_V2 } from './master-love-codex-prompt.mjs';
import { getMasterLoveCodexCompatPlan } from './master-love-codex-compat-prompt.mjs';
import { codexDedupedChapterFloor } from './master-love-codex-quality.js';
import { hasRequestAccess } from '../yeongnyangi/access-methods.js';
import { UNATTACHED_ORDER_LIMIT, keptRequestIds, unattachedPaidOrderFilter, unpaidVisibilityCondition } from '../yeongnyangi/library-visibility.js';

export const RECORD_METADATA_PROJECTION = Object.freeze({
  _id: 1, id: 1, sessionId: 1, resultId: 1, executionKey: 1, createdAt: 1,
  title: 1, topic: 1, question: 1, userQuestion: 1, questionSummary: 1, selectedTopic: 1,
  status: 1, generationStatus: 1, premiumStatus: 1, stage: 1, mode: 1,
  featureKey: 1, featureId: 1, serviceType: 1, reportType: 1, consultationType: 1, characterId: 1,
  state: 1, persona: 1, purchaseProfileId: 1, completedChapters: 1, questionExcerpt: 1, paymentId: 1, orderId: 1, merchantUid: 1,
  'snapshot.analysis.consultation.question': 1,
  'metadata.paidNarrative.body.question': 1, 'metadata.paidNarrative.body.userQuestion': 1,
  'metadata.paidNarrative.body.topic': 1, 'metadata.archive.title': 1,
  'result.title': 1, 'result.sessionTitle': 1, 'result.question': 1, 'result.questionSummary': 1, 'initialBriefing.operationTitle': 1,
  'inputSummary.topic': 1, 'llmMeta.input.consultationType': 1,
  'llmMeta.deliveryRefund.status': 1,
  // R7b: 다시 시도 보류 표지(서비스마다 위치가 다르다) — 보관함이 '실패'와 '다시 시도 가능'을 가른다.
  'llmMeta.retryable': 1, 'llmMeta.refundEligibleAt': 1, 'llmMeta.billingCleanupPending': 1,
  'metadata.retryable': 1, 'deliveryMeta.retryable': 1, 'deliveryMeta.reviewReason': 1,
  // R10 작명: 보류 표지가 result.namingPrompt 아래에 있고, 다시 시도 화면은 executionId 로 연다.
  executionId: 1, 'result.namingPrompt.retryable': 1, 'result.namingPrompt.refundEligibleAt': 1, 'result.namingPrompt.tossIntentId': 1,
});
export const readRecordField = (doc, path) => path.split('.').reduce((value, key) => value?.[key], doc);
const clean = (value, size = 600) => typeof value === 'string' ? value.trim().slice(0, size) : '';
const questionFields = ['question', 'userQuestion', 'questionSummary', 'selectedTopic', 'snapshot.analysis.consultation.question', 'inputSummary.topic', 'metadata.paidNarrative.body.question', 'metadata.paidNarrative.body.userQuestion', 'result.question', 'result.questionSummary'];
const titleFields = ['title', 'result.title', 'result.sessionTitle', 'initialBriefing.operationTitle', 'metadata.archive.title', 'metadata.paidNarrative.body.topic', 'topic'];
const futureAt = (value, now) => new Date(value ?? NaN).getTime() > now;
/**
 * R7b(2026-11-20): 결제 건이 추가 결제·차감 없이 다시 시도할 수 있는 보류 상태인가. 각 서비스 라우트의 판정과 같다 —
 * 연애 비책·인생의 책·신년·네오·찻집·전문가 상담(R10: 베다점 …)은 generation_failed + llmMeta.retryable, 흑월은 pending + metadata.retryable,
 * 마스터 인연의 서는 generation_failed + deliveryMeta.reviewReason RETRY_AVAILABLE. 표지 없음·환불 시작·고객 환불 요청·
 * 닫힘·창(refundAt) 경과는 false(fail-closed: 기존 실패·생성 중·환불 표시로 남는다).
 */
function retryHeld(doc, status, now) {
  const llm = doc.llmMeta, held = llm?.retryable;
  if (status === 'generation_failed' && held && !llm.deliveryRefund && !llm.refundEligibleAt && !llm.billingCleanupPending &&
    !held.settledAt && !held.refundRequestedAt && futureAt(held.refundAt, now)) return true;
  const execution = doc.metadata?.retryable;
  // 실행 원장은 시작 때 premiumStatus:'generating' 이 들어가 파생 status 가 generating 이 된다. 보류 판정은 원장 status 로 한다.
  if (doc.status === 'pending' && execution && (!doc.refundStatus || doc.refundStatus === 'none') &&
    !execution.refundRequestedAt && futureAt(execution.refundAt, now)) return true;
  const naming = doc.result?.namingPrompt, named = naming?.retryable;
  if (status === 'generation_failed' && named && !naming.refundEligibleAt && !naming.tossIntentId &&
    !named.refundSettledAt && futureAt(named.refundAt, now)) return true;
  const codex = doc.deliveryMeta?.retryable;
  return status === 'generation_failed' && doc.deliveryMeta?.reviewReason === 'RETRY_AVAILABLE' && Boolean(codex) &&
    !codex.closedAt && !codex.refundRequestedAt && futureAt(codex.refundAt, now);
}
export function recordStatus(doc, source, now = Date.now()) {
  // 라이트 사주 풀이는 해금 행이다. 목록 조건이 ACTIVE 만 고르므로 열람 가능한 저장 상태다.
  if (['yeoni-beauty', 'neo-education'].includes(source.id)) {
    if (['refund_pending','refund_review'].includes(doc.status)) return 'refund_pending';
    if (['queued', 'validating', 'persisted'].includes(doc.status)) return 'generating';
  }
  if (source.id === 'saju-bundle') return doc.status === 'ACTIVE' ? 'saved' : 'revoked';
  // 영냥이 상담: 결제 전 주문은 결제 대기, 장이 일부 저장됐거나 추가 질문을 기다리면 일부 저장이다. 나머지는 아래 공통 판정(환불·완료·생성 중·실패)을 따른다.
  if (source.id === 'yeongnyangi' && doc.refundStatus !== 'pending') {
    if (doc.state === 'CREATED' && !hasRequestAccess(doc)) return 'awaiting_payment';
    if (doc.state === 'AWAITING_FOLLOWUP' || (['PAID', 'GENERATING'].includes(doc.state) && doc.completedChapters > 0)) return 'partial';
  }
  const refund = doc.llmMeta?.deliveryRefund?.status;
  if (refund === 'refunded') return 'revoked';
  if (['pending', 'manual_review'].includes(refund)) return 'refund_pending';
  const status = clean(doc.state || doc.premiumStatus || doc.generationStatus || doc.status, 40).toLowerCase();
  if (['refunded', 'cancelled', 'canceled', 'revoked'].includes(doc.status)) return 'revoked';
  if(status!=='refunded'&&(doc.refundStatus==='pending'||doc.generationCheckpoint?.deliveryRefund?.status==='pending'))return 'refund_pending';
  if (retryHeld(doc, status, now)) return 'retry_available';
  if (doc.stage === 1 || ['partial', 'delivery_pending'].includes(status)) return 'partial';
  if (['completed', 'success', 'delivered'].includes(status)) {
    if (source.id === 'codex' && Array.isArray(doc.chapterManifest)) {
      // V2 개인판(2026-11-08, 장당 약 1,000~1,500자)은 짧은 장도 전달된 장이다 — 생성 경로와 같이 본문만 있으면 된다.
      const compactSolo = doc.mode !== 'compat' && Number(doc.chapterPlanVersion) === 2;
      const plan = doc.mode === 'compat' ? getMasterLoveCodexCompatPlan() : compactSolo ? { chapters: MASTER_LOVE_CODEX_CHAPTERS_V2 } : getMasterLoveCodexPlan();
      if (!plan.chapters.every(spec => doc.chapterManifest.some(row => row.id === spec.id && row.ok !== false && (compactSolo ? row.chars > 0 : row.chars >= codexDedupedChapterFloor(spec))))) return 'partial';
    }
    if (source.id === 'chat-consultation' && doc.manifestCount > doc.completedChapters) return 'partial';
    return 'completed';
  }
  if (['generating', 'pending', 'processing', 'created', 'paid', 'awaiting_followup', 'awaiting_draw'].includes(status)) return doc.partCount > 0 ? 'partial' : 'generating';
  if (['failed', 'fortune_failed', 'generation_failed', 'abandoned', 'refund_failed'].includes(status)) return 'failed';
  if (['refunded', 'cancelled'].includes(status)) return 'revoked';
  if (source.group === 'chat') return 'conversation';
  // Legacy models whose schema predates status have persisted result documents.
  return status || 'saved';
}
// 라이트 사주 풀이 다시 보기는 구매 프로필로 연다. profileCardId 는 같은 계정 소유 프로필 카드 조회로만 채워지는
// 불투명 카드 id 다(출생 정보·다른 계정 아님). 카드를 지웠으면 표식 없이 평소 사주 진입으로 연다.
function reopenHref(source, doc) {
  if (!source.reopenHref) return '';
  const card = clean(doc.profileCardId, 80);
  return card ? `${source.reopenHref}&profile=${encodeURIComponent(card)}` : source.reopenHref;
}
// 구매 프로필 카드 id 후보: 출생 기반 행은 purchaseProfileId, 이관 전 PROFILE 행은 profileId 가 카드 id 다.
const bundleProfileRef = doc => clean(doc?.purchaseProfileId, 80) || (doc?.scope === 'PROFILE' ? clean(doc?.profileId, 80) : '');
export function recordMetadata(source, doc) {
  const id = String(doc[source.idField] || doc._id || '');
  const featureKey = clean(doc.featureKey || doc.featureId || doc.serviceType || (source.id === 'codex' && doc.mode === 'compat' ? 'master-love-codex-compat' : source.featureKey), 160);
  const product = featureKey && resolveReviewProductByFeatureKey(featureKey);
  const variant = SAVED_FEATURES[featureKey];
  // 연이의 한 질문 상담도 사본이 아니라 원래 결과 화면에서 다시 연다(이어 묻기가 그 화면에 있다).
  const oneQuestionHref = source.id === 'chat-consultation' && isChatOneQuestionKey(featureKey) ? chatOneQuestionResultPath(id) : '';
  const name = oneQuestionHref ? '연이 한 질문 상담' : source.dynamic ? (variant?.name || product?.name || source.name) :
    source.id === 'life-book' && (featureKey === 'life-fortune-ai-consultation' || (doc.consultationType || doc.llmMeta?.input?.consultationType) === 'lifeFortune') ? '인생 총운' :
      source.id === 'ziwei' && doc.serviceType === 'ziwei-island-palace-consult' ? '운명의 섬 12궁 상담' : source.name;
  const status = recordStatus(doc, source);
  // 풍수 상담의 장별 삽화와 읽던 흐름을 유지한다. 보관함의 해당 주문 번호로만 다시 연다.
  const fengShuiHref = source.id === 'executions' && featureKey === 'concept-feng-shui' && doc.executionKey
    && ['completed', 'generating', 'partial'].includes(status) ? `${variant.href}?resultId=${encodeURIComponent(id)}` : '';
  // 라이트 사주 풀이 행에는 제목 필드가 없어 제목이 서비스명과 같아진다 — 구매 프로필 이름을 제목으로 쓴다.
  const bundleTitle = source.id === 'saju-bundle' && clean(doc.profileName, 80) ? `${clean(doc.profileName, 80)} 프로필` : '';
  return { id, source: source.id, key: `${source.id}:${id}`, serviceId: featureKey || source.id, serviceName: name,
    // 후기 작성 링크(/reviews/?write=1&product=…)가 쓰는 카탈로그 slug. 콘텐츠 ID 가 아니다.
    reviewProductId: product?.productId || '',
    title: source.id === 'yeongnyangi' ? clean(doc.snapshot?.analysis?.consultation?.kindLabel, 200) || clean(doc.snapshot?.product?.name, 200) || name : source.id === 'neo-education' ?`${clean(doc.subject?.nickname, 30) || '아이'}의 성장 기록` : titleFields.map(field => clean(readRecordField(doc, field), 200)).find(Boolean) || bundleTitle || name,
    question: bundleTitle ? '' : questionFields.map(field => clean(readRecordField(doc, field))).find(Boolean) || clean(doc.questionExcerpt) || clean(doc.summaryExcerpt) || (clean(doc.profileName, 80) ? `${clean(doc.profileName, 80)} 프로필` : ''),
    createdAt: doc.createdAt && Number.isFinite(Date.parse(doc.createdAt)) ? new Date(doc.createdAt).toISOString() : null,
    status, group: source.dynamic ? variant?.group || source.group : source.group, character: clean(doc.persona || doc.characterId || source.character, 30),
    // 영냥이 상담은 보관함 사본이 아니라 원래 결과 화면에서 다시 연다(장 읽기·이미지 리포트·다시 시도가 그 화면에 있다).
    href: oneQuestionHref ? oneQuestionHref : source.id === 'yeongnyangi' ? `${source.resultPath}${encodeURIComponent(id)}&source=library` : fengShuiHref || reopenHref(source, doc) || savedRecordPath(source.id, id), startHref: oneQuestionHref ? CHAT_ONE_QUESTION_PATH : variant?.href || product?.href || source.href,
    recoveryHref: oneQuestionHref ? oneQuestionHref : featureKey === 'heukwol-warning-consultation' ? `/heukwol/?result=${encodeURIComponent(id)}` : featureKey === 'premium-sibyl-dominator' ? savedRecordPath(source.id,id) : featureKey === 'premium-naming-prompt' && doc.executionId ? `/naming-ai/result?executionId=${encodeURIComponent(doc.executionId)}` : source.id === 'chat-consultation' ? source.resultPath + encodeURIComponent(id): source.id === 'tea' ? `/fortune-tea-house/?recoverResultId=${encodeURIComponent(id)}` : source.resultPath && source.group !== 'chat' ? source.resultPath + encodeURIComponent(id) : '/points/history/',
    nativeHref: source.reopenHref && status === 'saved' ? reopenHref(source, doc) : status === 'completed' && featureKey === 'nakshatra-compat' && doc.metadata?.nakshatraCompat ? '/nakshatra/compat/?resultId=' + encodeURIComponent(id) : status === 'completed' && source.resultPath && doc[source.idField] ? source.resultPath + encodeURIComponent(id) : '',
  };
}
export function ownerQuery(userId) {
  const values = [String(userId)];
  if (mongoose.Types.ObjectId.isValid(String(userId))) values.push(new mongoose.Types.ObjectId(String(userId)));
  // Native queries preserve both historical String and ObjectId ownership, without identity aliases.
  return { userId: { $in: values } };
}
function collectionFor(source) {
  const db = (scopeConnection() || mongoose.connection).db;
  return db.collection(source.collection || models[source.model].collection.collectionName);
}
const paidRecordFeatureKeys = [...new Set([...listServerPricedFeatureKeys(), ...Object.keys(SAVED_FEATURES)])].filter(key => {
  const normalized = normalizePaidFeatureKey(key);
  return getPaidFeatureBillingType(key) && normalized !== 'human-design-chart' && !normalized.startsWith('destiny-bias-');
});

export function sourceCondition(source) {
  return { $and: [resultCondition(source),
    { accessType: { $nin: ['free', 'free_trial'] }, accessSource: { $nin: ['free', 'free_trial'] } },
    ...(source.dynamic ? [{ [source.id === 'executions' ? 'featureKey' : 'featureId']: { $in: paidRecordFeatureKeys } }] : []),
  ] };
}

function resultCondition(source) {
  if (source.id === 'chat') return { 'messages.0': { $exists: true } };
  if (source.where) return source.where;
  if (source.id === 'executions') return { reportType: { $ne: 'expertFollowUp' }, $or: [
    { 'metadata.result': { $exists: true } }, { 'metadata.archive': { $exists: true } },
    { 'metadata.paidNarrative': { $exists: true } }, { 'metadata.palmResult': { $exists: true } }, { 'metadata.celestialDelivery': { $exists: true } },
  ] };
  if (source.id === 'paid-results') return { $or: [
    { 'result.namingPrompt': { $exists: true } }, { 'result.report': { $exists: true } },
    { 'result.result': { $exists: true } }, { 'result.resultText': { $exists: true } },
    { 'result.text': { $exists: true } }, { 'result.content': { $exists: true } },
    { 'result.sajuAi': { $exists: true } }, { 'result.prashnaResult': { $exists: true } },
    { featureId: { $in: ['tarot-year-fortune', 'saju_ai_prompt_generator', 'premium-naming-prompt', 'vedic_prashna_prompt'] } },
  ] };
  return {};
}
const cursorError = () => createHttpError(400, '목록 위치가 유효하지 않아요. 처음부터 다시 확인해 주세요.', { code: 'INVALID_CURSOR' });
export function decodeRecordCursor(value, userId, queryKey) {
  if (!value) return { version: 1, user: String(userId), query: queryKey, cutoff: new Date().toISOString(), positions: {}, done: [] };
  if (value.length > 16000) throw cursorError();
  let cursor;
  try { cursor = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')); } catch { throw cursorError(); }
  if (cursor.version !== 1 || cursor.user !== String(userId) || cursor.query !== queryKey ||
      !Number.isFinite(Date.parse(cursor.cutoff)) || !cursor.positions || !Array.isArray(cursor.done)) throw cursorError();
  for (const position of Object.values(cursor.positions)) {
    if (!position || typeof position.id !== 'string' || position.id.length > 240 ||
      (position.at !== null && !Number.isFinite(Date.parse(position.at))) || !['string', 'objectId'].includes(position.type) ||
      (position.type === 'objectId' && !mongoose.Types.ObjectId.isValid(position.id))) throw cursorError();
  }
  return cursor;
}
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const positionFor = doc => ({ at: doc.createdAt ? new Date(doc.createdAt).toISOString() : null, id: String(doc._id), type: typeof doc._id === 'string' ? 'string' : 'objectId' });
export function recordPageQuery(source, userId, cursor, search) {
  const conditions = [ownerQuery(userId), sourceCondition(source), { $or: [{ createdAt: { $lte: new Date(cursor.cutoff) } }, { createdAt: null }] }];
  const position = cursor.positions[source.id];
  if (position) {
    const id = position.type === 'objectId' ? new mongoose.Types.ObjectId(position.id) : position.id;
    conditions.push(position.at ? { $or: [
      { createdAt: { $lt: new Date(position.at) } }, { createdAt: new Date(position.at), _id: { $lt: id } }, { createdAt: null },
    ] } : { createdAt: null, _id: { $lt: id } });
  }
  if (search) {
    const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fields = [...titleFields, ...questionFields].map(field => ({ [field]: { $regex: pattern, $options: 'i' } }));
    if (source.id === 'chat') fields.push({ messages: { $elemMatch: { $and: [{ $or: [{ role: 'user' }, { speaker: 'user' }] }, { $or: [{ content: { $regex: pattern, $options: 'i' } }, { text: { $regex: pattern, $options: 'i' } }] }] } } });
    conditions.push({ $or: fields });
  }
  return { $and: conditions };
}
// 출처별로 요청마다 다시 계산하는 노출 조건. 영냥이는 영냥이 내 상담과 같은 미결제 숨김을 쓴다 —
// 아직 요청에 붙지 않은 결제 완료 주문은 숨기지 않고, 그 주문 조회가 실패하면 아무것도 숨기지 않는다(결제한 상담이 사라져 보이지 않게).
const SOURCE_VISIBILITY = Object.freeze({
  yeongnyangi: async userId => {
    const orders = await collectionFor({ model: 'Payment' }).find(unattachedPaidOrderFilter(ownerQuery(userId).userId), { projection: { requestId: 1 }, limit: UNATTACHED_ORDER_LIMIT, maxTimeMS: 4000 }).toArray().catch(() => null);
    return unpaidVisibilityCondition(keptRequestIds(orders));
  },
});
async function recordVisibility(userId) {
  return Object.fromEntries(await Promise.all(Object.entries(SOURCE_VISIBILITY).map(async ([id, build]) => [id, await build(userId)])));
}
// Per-store keyset positions advance ONLY for emitted rows. Failed stores keep their
// position, including on the last page, so retries never skip their unread records.
export async function listRecords(userId, params, readPage = async (source, query, limit) => {
  const firstQuestion = { $arrayElemAt: [{ $map: { input: { $filter: { input: { $ifNull: ['$messages', []] }, as: 'message', cond: { $or: [{ $eq: ['$$message.role', 'user'] }, { $eq: ['$$message.speaker', 'user'] }] }, limit: 1 } }, as: 'message', in: { $ifNull: ['$$message.content', '$$message.text'] } } }, 0] };
  const projection = { ...RECORD_METADATA_PROJECTION,
    summaryExcerpt: { $substrCP: [{ $convert: { input: { $ifNull: ['$summary', '$result.summary'] }, to: 'string', onError: '', onNull: '' } }, 0, 600] },
    questionExcerpt: { $substrCP: [{ $convert: { input: firstQuestion, to: 'string', onError: '', onNull: '' } }, 0, 600] },
    ...(source.id === 'codex' ? { chapterPlanVersion: '$deliveryMeta.chapterPlanVersion', chapterManifest: { $map: { input: { $ifNull: ['$chapters', []] }, as: 'chapter', in: { id: '$$chapter.id', ok: '$$chapter.ok', chars: { $strLenCP: { $convert: { input: { $ifNull: ['$$chapter.body', '$$chapter.content'] }, to: 'string', onError: '', onNull: '' } } } } } } } : {}),
    ...(source.id === 'chat-consultation' ? { refundStatus:'$generationCheckpoint.deliveryRefund.status',manifestCount: { $size: { $ifNull: ['$snapshot.manifest', []] } } } : {}),
    ...(source.id === 'executions' ? { partCount: { $size: { $objectToArray: { $ifNull: ['$metadata.paidNarrative.parts', {}] } } } } : {}),
    ...(source.id === 'saju-bundle' ? { profileName: 1, profileCardId: 1 } : {}),
    ...(source.id === 'yeongnyangi' ? { passEvidenceId: 1, moonstoneLedgerId: 1, packEntitlementId: 1, accessMethod: 1, 'snapshot.product.name': 1, 'snapshot.analysis.consultation.kindLabel': 1, refundStatus: '$generationCheckpoint.deliveryRefund.status' } : {}),
    ...(source.id === 'neo-education' ? { 'subject.nickname': 1 } : {}),
    ...(source.id === 'tea' ? { partCount: { $size: { $objectToArray: { $ifNull: ['$generationCheckpoint.parts', {}] } } } } : {}),
  };
  // A Payment mirror is the same naming delivery as its paid execution. Resolve
  // that relationship before limiting, so dedupe cannot lose a later page.
  const mirror = source.id === 'legacy-naming' ? [{ $lookup: {
    from: models.PaidExecutionRecord.collection.collectionName, let: { merchant: '$merchantUid' },
    pipeline: [{ $match: { ...ownerQuery(userId), featureId: 'premium-naming-prompt', $expr: { $and: [{ $ne: ['$$merchant', null] }, { $ne: ['$$merchant', ''] }, { $eq: ['$paymentId', '$$merchant'] }] } } }, { $limit: 1 }, { $project: { _id: 1 } }], as: '_mirror',
  } }, { $match: { '_mirror.0': { $exists: false } } }] : source.id === 'executions' ? [{ $lookup: {
    from: models.FortuneChatSession.collection.collectionName,
    let: { messageId: { $concat: [{ $ifNull: ['$metadata.paidNarrative.body.requestId', ''] }, ':1'] }, feature: '$featureKey' },
    pipeline: [{ $match: { ...ownerQuery(userId), $expr: { $and: [{ $eq: ['$$feature', 'fortune-chat-consultation'] }, { $ne: ['$$messageId', ':1'] }, { $in: ['$$messageId', { $ifNull: ['$messages.id', []] }] }] } } }, { $limit: 1 }, { $project: { _id: 1 } }], as: '_conversation',
  } }, { $match: { '_conversation.0': { $exists: false } } }] : source.id === 'saju-bundle' ? [{ $lookup: {
    // 출생 기반 이관 사본(PROFILE→BIRTH 복사·BACKFILL)은 원 주문의 orderId 를 그대로 가진다. 같은 계정·같은 주문의
    // 열람 가능한 행 중 _id 가 가장 작은 행(원 구매 행)만 싣는다. 주문 번호가 없는 행은 묶지 않고 그대로 싣는다(숨기지 않는다).
    from: source.collection, let: { order: { $ifNull: ['$orderId', ''] }, self: '$_id' },
    pipeline: [{ $match: { $and: [ownerQuery(userId), sourceCondition(source)], $expr: { $and: [{ $ne: ['$$order', ''] }, { $eq: ['$orderId', '$$order'] }, { $lt: ['$_id', '$$self'] }] } } }, { $limit: 1 }, { $project: { _id: 1 } }], as: '_canonical',
  } }, { $match: { '_canonical.0': { $exists: false } } }, { $lookup: {
    // 같은 계정의 구매 프로필 이름·카드 id 만 붙인다(출생 정보·다른 계정은 읽지 않는다). 프로필을 지웠으면 이름 없이 남는다.
    from: models.ProfileCard.collection.collectionName,
    let: { profile: { $ifNull: ['$purchaseProfileId', { $cond: [{ $eq: ['$scope', 'PROFILE'] }, '$profileId', null] }] } },
    pipeline: [{ $match: { ...ownerQuery(userId), $expr: { $eq: ['$profileId', '$$profile'] } } }, { $limit: 1 }, { $project: { _id: 0, name: 1, profileId: 1 } }], as: '_profile',
  } }, { $set: { profileName: { $arrayElemAt: ['$_profile.name', 0] }, profileCardId: { $arrayElemAt: ['$_profile.profileId', 0] } } }] : [];
  return collectionFor(source).aggregate([{ $match: query }, { $sort: { createdAt: -1, _id: -1 } }, ...mirror, { $limit: limit }, { $project: projection }], { maxTimeMS: 5000 }).toArray();
}) {
  const search = clean(params.get('q'), 160), group = params.get('group') || 'all';
  if (!['all', 'report', 'chat', 'chart'].includes(group)) throw cursorError();
  const size = Math.max(1, Math.min(30, Number(params.get('limit')) || 20));
  const sourceId = params.get('source') || '';
  if (sourceId && !RECORD_SERVICES.some(source => source.id === sourceId)) throw cursorError();
  const cursor = decodeRecordCursor(params.get('cursor'), userId, `${group}:${search}${sourceId ? ':source=' + sourceId : ''}`);
  const sources = RECORD_SERVICES.filter(source => (!sourceId || source.id === sourceId) && (group === 'all' || source.group === group || source.dynamic) && !cursor.done.includes(source.id));
  const visibility = sources.some(source => SOURCE_VISIBILITY[source.id]) ? await recordVisibility(userId) : {};
  const pages = [];
  for (let offset = 0; offset < sources.length; offset += 4) {
    pages.push(...await Promise.all(sources.slice(offset, offset + 4).map(async source => {
      try {
        const query = recordPageQuery(source, userId, cursor, search);
        if (visibility[source.id]) query.$and.push(visibility[source.id]);
        if (source.dynamic && group !== 'all') query.$and.push(group === 'chat' ? { featureKey: { $in: CHAT_FEATURE_KEYS } } : group === 'chart' ? { _id: null } : { featureKey: { $nin: CHAT_FEATURE_KEYS } });
        return { source, rows: await readPage(source, query, size + 1) };
      }
      catch { return { source, error: true, rows: [] }; }
    })));
  }
  const failures = pages.filter(page => page.error).map(page => ({ source: page.source.id, name: page.source.name }));
  if (pages.length && failures.length === pages.length) return { ok: false, items: [], failures, retryCursor: encode(cursor) };
  const candidates = pages.flatMap(page => page.rows.map(doc => ({ source: page.source, doc, item: recordMetadata(page.source, doc) })));
  candidates.sort((a, b) => (Date.parse(b.item.createdAt || '') || 0) - (Date.parse(a.item.createdAt || '') || 0) || b.source.id.localeCompare(a.source.id) || String(b.doc._id).localeCompare(String(a.doc._id)));
  const selected = candidates.slice(0, size);
  for (const row of selected) cursor.positions[row.source.id] = positionFor(row.doc);
  for (const page of pages) if (!page.error && page.rows.length <= size && selected.filter(row => row.source.id === page.source.id).length === page.rows.length) cursor.done.push(page.source.id);
  const hasMore = failures.length > 0 || candidates.length > size || pages.some(page => page.rows.length > size);
  return { ok: true, items: selected.map(row => row.item), failures, nextCursor: hasMore ? encode(cursor) : null };
}

function withoutSecrets(value) {
  if (Array.isArray(value)) return value.map(withoutSecrets);
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString() : null;
  if (typeof value.toHexString === 'function') return value.toHexString();
  return Object.fromEntries(Object.entries(value).filter(([key]) => !/token|authorization|password|secret|^(?:lease.*|lock|llmMeta|generationCheckpoint|providerResponse|resumeInputs|resumeBody|prompt|systemPrompt|tasks|internalBasis|source|provider|engineMeta)$/i.test(key)).map(([key, item]) => [key, withoutSecrets(item)]));
}
export async function readRecord(userId, sourceId, id, env, { getCollection = collectionFor, beautyService } = {}) {
  const source = RECORD_SERVICES.find(item => item.id === sourceId);
  if (!source || !id || id.length > 240) return null;
  let recordId = id;
  if (source.idField === '_id' && !['chat-consultation', 'yeongnyangi'].includes(source.id) && mongoose.Types.ObjectId.isValid(id)) recordId = new mongoose.Types.ObjectId(id);
  const identity = source.idField !== '_id' && mongoose.Types.ObjectId.isValid(id) ? { $or: [{ [source.idField]: id }, { _id: new mongoose.Types.ObjectId(id) }] } : { [source.idField]: recordId };
  const visibility = SOURCE_VISIBILITY[source.id] ? (await recordVisibility(userId))[source.id] : {};
  const doc = await getCollection(source).findOne({ $and: [ownerQuery(userId), sourceCondition(source), identity, visibility] });
  if (!doc) return null;
  // 영냥이 상담 본문은 원래 결과 화면이 맡는다. 여기서는 내 기록인지와 여는 길만 알려 주고 본문은 내보내지 않는다.
  if (source.id === 'yeongnyangi') {
    doc.refundStatus = doc.generationCheckpoint?.deliveryRefund?.status;
    const record = recordMetadata(source, doc);
    record.nativeHref = record.status === 'revoked' ? '' : record.href;
    return { record, content: {} };
  }
  if (source.id === 'chat-consultation') doc.manifestCount = doc.snapshot?.manifest?.length || 0;
  doc.partCount = Object.keys(doc.metadata?.paidNarrative?.parts || doc.generationCheckpoint?.parts || {}).length;
  if (source.id === 'saju-bundle' && bundleProfileRef(doc)) {
    const card = await collectionFor({ model: 'ProfileCard' }).findOne({ $and: [ownerQuery(userId), { profileId: bundleProfileRef(doc) }] }, { projection: { _id: 0, name: 1, profileId: 1 } });
    doc.profileName = card?.name; doc.profileCardId = card?.profileId;
  }
  const record = recordMetadata(source, doc);
  record.title = titleFields.map(field => readRecordField(doc, field)).find(value => typeof value === 'string' && value.trim()) || record.title;
  record.question = questionFields.map(field => readRecordField(doc, field)).find(value => typeof value === 'string' && value.trim()) ||
    (doc.messages || []).find(message => message.role === 'user' || message.speaker === 'user')?.content || (doc.messages || []).find(message => message.speaker === 'user')?.text || '';
  if (source.id === 'ziwei' && doc.serviceType === 'ziwei-island-palace-consult') {
    record.startHref = '/island-consult/';
    record.nativeHref = record.status === 'completed' ? `/island-consult/?sessionId=${encodeURIComponent(record.id)}` : '';
    record.recoveryHref = `/island-consult/?sessionId=${encodeURIComponent(record.id)}`;
  }
  if (source.id === 'codex' && record.status === 'completed') {
    const { isCodexArchiveComplete } = await import('../routes/master-love-codex.js');
    if (!isCodexArchiveComplete(doc)) { record.status = 'partial'; record.nativeHref = ''; }
  }
  if (source.id === 'neo-education') {
    if (record.status === 'revoked') throw createHttpError(403, '취소·환급된 결과예요.', { code: 'RESULT_REVOKED' });
    if (record.status !== 'completed') return { record, content: {} };
    const { createNeoEducationOrderService } = await import('../neo-education/work.js');
    const result = await createNeoEducationOrderService(env).read(userId, id);
    if (result.status !== 200 || !result.data.result) throw createHttpError(403, '현재 열 수 있는 결과가 없어요.', { code: 'RESULT_REVOKED' });
    return { record, content: result.data.result };
  }
  if (source.id === 'yeoni-beauty') {
    if (record.status === 'revoked') throw createHttpError(403, '취소·환급된 결과예요.', { code: 'RESULT_REVOKED' });
    if (record.status !== 'completed') return { record, content: {} };
    const { createBeautyOrderService } = await import('../yeoni-beauty/work.js');
    const result = await (beautyService || createBeautyOrderService(env)).read(userId, id);
    if (result.status !== 200 || !result.data.result) throw createHttpError(403, '현재 열 수 있는 결과가 없어요.', { code: 'RESULT_REVOKED' });
    return { record, content: result.data.result };
  }
  if (record.status === 'revoked' || (record.serviceId && source.featureKey !== '' && await isStoredPaidResultRevoked(userId, record.serviceId, doc)) ||
      (source.dynamic && (doc.featureKey || doc.featureId) && await isStoredPaidResultRevoked(userId, doc.featureKey || doc.featureId, doc))) {
    throw createHttpError(403, '취소·환불된 상담 결과는 제공할 수 없어요.', { code: 'RESULT_REVOKED' });
  }
  let content = source.id === 'executions' ? doc.metadata?.result || doc.metadata?.archive || doc.metadata?.palmResult || doc.metadata?.celestialDelivery?.reading || {} :
    source.id === 'paid-results' ? doc.result : source.id === 'legacy-naming' ? doc.namingPrompt || doc.pricingSnapshot?.namingPrompt : doc;
  // 라이트 사주 풀이는 저장 본문이 없다 — 해금 행의 주문·출생 신원을 화면에 내보내지 않고, 사주 결과 화면으로 다시 연다.
  if (source.id === 'saju-bundle') content = {};
  if (source.id === 'codex') content = { ...doc, status: record.status, consultationHash: undefined, consultation: doc.consultation ? { ...doc.consultation, records: undefined } : null };
  // 연애 비책·신년운세 새 상담 판의 실천표만 꺼낸다(저장 메타는 내보내지 않는다). 옛 기록에는 이 표가 없어 보이던 그대로 남는다.
  if (source.id === 'love-secret' && Array.isArray(doc.llmMeta?.reading?.actionPlan)) content = { ...doc, actionPlan: doc.llmMeta.reading.actionPlan };
  if (source.id === 'new-year' && Array.isArray(doc.llmMeta?.actionPlan)) content = { ...doc, actionPlan: doc.llmMeta.actionPlan };
  if (source.id === 'chat-consultation') {
    const { presentFortune } = await import('../yeongnyangi/service.ts');
    content = { ...presentFortune(doc), persona: doc.persona };
    // 연이·네오 상담실도 결제 건이 끊긴 채 멈췄으면 보관함에서 '다시 시도'로 상담실을 연다 — 판정은 상담실 버튼과 같은 userCanRetry(fail-closed).
    if (['failed', 'partial', 'generating'].includes(record.status) && content.recovery?.canRetryNow === true) record.status = 'retry_available';
    record.nativeHref = isChatOneQuestionKey(record.serviceId) ? chatOneQuestionResultPath(record.id) : '';
  }
  if (source.id === 'human-design-reading' && doc.calculationId) {
    const chartSource = RECORD_SERVICES.find(item => item.id === 'human-design-chart');
    const saved = await collectionFor(chartSource).findOne({ $and: [ownerQuery(userId), { id: doc.calculationId }] });
    if (saved?.calculation) content = { ...content, calculation: saved.calculation };
  }
  if (source.id === 'tea' && !doc.result && doc.generationCheckpoint?.parts) {
    const checkpoint = doc.generationCheckpoint;
    content = { sections: (checkpoint.groups || []).filter(group => checkpoint.parts[group.key]).map(group => ({ title: group.label, ...(typeof checkpoint.parts[group.key] === 'string' ? { body: checkpoint.parts[group.key] } : checkpoint.parts[group.key]) })) };
    if (content.sections.length && record.status === 'generating') record.status = 'partial';
  }
  if (source.id === 'executions') {
    if (content === doc.metadata?.archive) {
      const { readArchivePresentation } = await import('./archive-copy.js');
      content = await readArchivePresentation(content, env);
    }
    const saved = doc.metadata?.paidNarrative;
    const original = saved?.body || {};
    content = { ...content,
      ...(!doc.metadata?.result && !doc.metadata?.archive && saved?.parts ? { chapters: Object.entries(saved.parts).filter(([,part]) => typeof part === 'string' && part.trim()).map(([key,body]) => ({ title: saved.tasks?.find(task => task.id === key)?.title || key, body })) } : {}),
      ...(original.cards ? { cards: original.cards } : {}),
      ...(saved?.base?.reading?.positionBreakdown ? { savedCards: saved.base.reading.positionBreakdown } : {}),
      ...(saved?.input?.cards ? { cards: saved.input.cards } : {}),
      ...(doc.metadata?.celestialDelivery?.body?.cards ? { cards: doc.metadata.celestialDelivery.body.cards } : {}),
    };
  }
  return { record, content: withoutSecrets(content) };
}
