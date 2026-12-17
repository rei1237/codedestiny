import { appendAnswerVoice, selectAnswerVoice } from './consultation-answer-contract.js';
import { pinTarotNarrativeSeed, assertTarotNarrativeSnapshot } from './tarot-fact-consumer.js';
import { narrativePriorDigest, normalizeNarrativeBody, parseNarrativeResponse, NARRATIVE_RESPONSE_SCHEMA } from './paid-narrative-candidate.js';
import { normalizeNarrativeParagraphs } from './narrative-format.js';
import { dropRepeatedReportSentences } from './paid-report-quality.js';
import { buildOracleConsultationPrompt, validateOracleConsultationInput } from '../../lib/tarot/oracle-consultation.mjs';
import { ORACLE_CONSULTATION_TIERS, resolveOracleConsultationTier } from '../../lib/tarot/oracle-consultation-pricing.mjs';
import { runPaidNarrativeDelivery } from './paid-narrative-delivery.js';
import { FEATURE_KEY_PRICE_TABLE } from './paid-feature-registry.js';
import { ServiceExecutionTransaction } from './models.js';
import { connectDb } from './db.js';
import { getAmbientAiLocale } from './ai-locale-context.js';
import { callGeminiText } from './gemini.js';
import { createHttpError, json } from './http.js';
import { buildTarotPositionPin, findTarotProseViolation, TAROT_SHARED_RULE_BLOCK } from '../../lib/tarot/paid-reading-contract.mjs';
import { buildTarotPack, settleTarotPrompt, supplementTarotParts, tarotPackPin, tarotPositionRole, tarotTraitPrompt } from './tarot-trait-reading.js';
import { getTarotCardByAnyId } from '../../lib/tarot/tarot-cards.mjs';

// 분량은 가격 대비 목표다(짧아도 완결된 부분은 전달한다). 공통 12부분 5,300자 + 카드 + 짝 400자씩:
// 전 구간 5,000원: 카드 전체 목표 3,000자, 카드당 최소 450자라 장수가 많으면 카드 분량만 늘어난다. 100코인 구간 값은 옛 가격 호환용이다.
const GENERAL = [
  ['coreQuestion', '질문을 해석하는 기준', 500], ['bigPicture', '전체 배열의 흐름', 800],
  ['tension', '카드 사이의 긴장과 반대 조건', 600], ['categoryFocus', '질문 주제에 맞춘 심화 해석', 800],
  ['caution', '주의점과 현실의 확인 기준', 500], ['closingLine', '상담을 맺는 조언', 300],
  ['timeline.now', '현재 국면의 근거', 400], ['timeline.near', '가까운 흐름의 조건', 400],
  ['timeline.turning', '변화의 분기점과 확인 신호', 400],
  ['action.0', '현재 카드의 흐름에 맞는 선택과 그 이유', 200], ['action.1', '관계나 상황의 변화에 따라 대응이 달라질 조건', 200],
  ['action.2', '선택을 다시 검토할 기준', 200],
];
// 카드 전체 목표(코인 가격별): 50코인 3,000자, 100코인 5,500자. 카드당 최소 450자.
const LEGACY_ACTION_TITLES = { 'action.0': '오늘 실천할 행동과 확인 방법', 'action.1': '일주일 동안 점검할 행동' };
const CARD_BUDGET = { 50: 3000, 100: 5500 };
// A bare title let the closing part restate the whole consultation (B1a).
const SCOPE = { closingLine: '앞의 해석을 요약해 다시 쓰지 않고, 질문에 대한 마지막 조언과 스스로 확인할 기준만 두세 문단으로 맺는다.' };
const paragraphs = body => String(body || '').split(/\n\s*\n/).map(value => value.trim()).filter(Boolean);

function seedOracle(body, env) {
  const validated = validateOracleConsultationInput(body);
  if (!validated.ok) throw createHttpError(400, '카드 정보를 확인해 주세요.', { reason: validated.reason });
  const input = validated.data;
  const locale = getAmbientAiLocale() || body.locale || 'ko';
  const built = buildOracleConsultationPrompt({ ...input, locale, env });
  // 자리 이름은 손님이 고친 글일 수 있다. 이름만으로 모르면 자리 설명에서 상대 자리인지만 본다.
  const roleOf = card => { const role = tarotPositionRole(card.positionLabel); return role === 'other' && tarotPositionRole(card.positionDescription) === 'partner' ? 'partner' : role; };
  const pack = buildTarotPack(env, 'tarot-oracle', { locale, reversedRate: 0.35, // 브라우저 덱이 카드를 뒤집는 비율
    cards: input.cards.map(card => ({ code: card.card.code, orientation: card.orientation, position: card.positionLabel, role: roleOf(card) })),
    chapters: [{ id: 'coreQuestion' }, { id: 'bigPicture' }, ...input.cards.map((_, card) => ({ id: `card.${card}.0`, card })), { id: 'categoryFocus' }] });
  const { answerVoice = selectAnswerVoice(env) } = tarotPackPin(pack);
  const tasks = GENERAL.map(([id, currentTitle, minChars]) => {
    // 새 상담의 첫 글은 해석 기준을 설명하지 않고 사람을 알아보고 질문에 답한다.
    if (pack && id === 'coreQuestion') return { id, title: '지금의 마음과 질문의 답', minChars: 650, prompt: '지금의 태도를 알아보는 말로 열고 바로 이어 질문에 답한다. 읽는 법이나 해석 기준은 설명하지 않는다.' };
    const title = answerVoice ? currentTitle : (LEGACY_ACTION_TITLES[id] ?? currentTitle);
    return { id, title, prompt: SCOPE[id] ? `${title}: ${SCOPE[id]}` : title, minChars };
  });
  const cost = FEATURE_KEY_PRICE_TABLE[resolveOracleConsultationTier(input.cards.length).featureKey]?.cost;
  const cardMinimum = Math.max(450, Math.ceil((CARD_BUDGET[cost] || CARD_BUDGET[100]) / input.cards.length));
  const segments = Math.ceil(cardMinimum / 2200);
  input.cards.forEach((card, index) => {
    for (let part = 0; part < segments; part += 1) tasks.push({
      id: `card.${index}.${part}`, title: card.positionLabel, cardIndex: index, part,
      prompt: `${card.index}번 ${card.positionLabel}, ${segments}개 부분 중 ${part + 1}번째 해석. 카드의 정체성과 정역방향을 그대로 유지한다. 포지션 의미와 질문의 실제 조건을 연결한다. 최소 두 문단으로 쓰고 마지막 문단은 이 해석에 따른 현실적인 행동 조언이다.\n${buildTarotPositionPin({ label: card.positionLabel, question: card.positionDescription,
        cards: [{ name: card.card.nameKo, orientation: card.orientation }] })}`,
      minChars: Math.ceil(cardMinimum / segments),
    });
  });
  const pairs = input.cards.length < 3 ? [] : Array.from({ length: Math.min(3, input.cards.length - 1) }, (_, i) => [0, i + 1]);
  pairs.forEach(([a, b], index) => tasks.push({ id: `synergy.${index}`, title: `${a + 1}번 × ${b + 1}번`,
    prompt: `${a + 1}번과 ${b + 1}번 카드의 관계를 함께 해석한다. 각 카드의 단독 설명을 반복하지 말고 두 카드가 만날 때 달라지는 조건을 설명한다.`, minChars: 400 }));
  return pinTarotNarrativeSeed({ input, pairs, segments, tasks, ...(answerVoice ? { answerVoice } : {}), ...tarotPackPin(pack),
    systemPrompt: appendAnswerVoice(settleTarotPrompt(pack, built.systemPrompt), answerVoice, { service: 'tarot-oracle', question:input.question, owner:'coreQuestion', master: 'neutral', locale }),
    // Keep canonical card/topic facts; the old whole-report JSON/short field limits
    // are replaced by the bounded part contract below.
    prompt: settleTarotPrompt(pack, `${built.userPrompt.split('[출력 형식]')[0]}\n${TAROT_SHARED_RULE_BLOCK}`) }, env, { ...body, locale });
}

function renderOracle(state) {
  const parts = supplementTarotParts(state.traitPack, state.parts, state.tasks.map(task => task.id), () => '\n\n');
  const text = id => parts[id] || '';
  const consultation = Object.fromEntries(GENERAL.filter(([id]) => !id.includes('.')).map(([id]) => [id, text(id)]));
  consultation.timeline = Object.fromEntries(['now', 'near', 'turning'].map(id => [id, text(`timeline.${id}`)]));
  consultation.actions = [0, 1, 2].map(index => text(`action.${index}`)).filter(Boolean);
  consultation.positionReadings = state.input.cards.map((card, index) => {
    const chunks = Array.from({ length: state.segments }, (_, part) => paragraphs(text(`card.${index}.${part}`)));
    return { positionOrder: card.index, headline: card.positionLabel,
      reading: chunks.flatMap(chunk => chunk.slice(0, -1)).join('\n\n'),
      positionAdvice: chunks.flatMap(chunk => chunk.slice(-1)).join('\n\n') };
  });
  consultation.cardSynergies = state.pairs.map(([a, b], index) => ({ pairLabel: `${a + 1} × ${b + 1}`, insight: text(`synergy.${index}`) }));
  return { consultation, source: 'llm', accessVerified: true, requestId: state.body.requestId,
    locale: state.locale, resumeInputs: state.body,
    ...(state.engineFacts ? { engineFacts: state.engineFacts } : {}),
    sections: state.tasks.filter(task => state.parts[task.id]).map(task => ({ key: task.id, title: task.title, body: text(task.id) })) };
}

// The paid-intent task seeds a proven intent with the same function.
export { seedOracle as seedTarotOracleNarrative };
export async function deliverTarotOracle(request, env, auth, body, verify) {
  const resumeId = request.method === 'GET' ? new URL(request.url).searchParams.get('resultId') : body.resumeResultId;
  let featureKey = resolveOracleConsultationTier(body.cards?.length).featureKey;
  if (request.method === 'GET' || resumeId) {
    if (resumeId && (typeof resumeId !== 'string' || !/^[a-zA-Z0-9:_-]{8,120}$/.test(resumeId))) return json({ ok: false, reason: 'INVALID_RESULT_ID' }, { status: 422 });
    try {
      await connectDb(env);
      const existing = await ServiceExecutionTransaction.findOne({ userId: auth.userId,
        featureKey: { $in: ORACLE_CONSULTATION_TIERS.map(tier => tier.featureKey) },
        ...(resumeId ? { executionKey: resumeId } : { status: 'pending', 'metadata.paidNarrative': { $exists: true } }),
      }).sort({ createdAt: -1 }).lean();
      if (!existing) return json({ ok: false, reason: 'RESULT_NOT_FOUND' }, { status: 404 });
      featureKey = existing.featureKey;
    } catch { throw Object.assign(Error('Result storage unavailable'), { code: 'RESULT_STORAGE_UNAVAILABLE', resultId: resumeId || 'pending' }); }
  }
  return runPaidNarrativeDelivery(request, env, auth, body, { ...tarotOracleNarrativeAdapter(env), featureKey, verify, seed: original => seedOracle(original, env) });
}
// The route and the server resume task share render and produce.
export function tarotOracleNarrativeAdapter(env) {
  return {
    reportType: 'tarotOracleConsultation', render: renderOracle,
    produce: async (task, state, { finalAttempt = false } = {}) => {
      assertTarotNarrativeSnapshot(state);
      const ai = await callGeminiText(env, `${state.prompt}\n[이번 부분 ${task.id}] ${task.prompt}${tarotTraitPrompt(state.traitPack, task.id, state.prompt.length > 45_000)}${narrativePriorDigest(state, task)}\nJSON {"body":"본문"}만 출력한다. 제목·목차·기호·공백 제외 최소 ${task.minChars}자, 목표 ${Math.ceil(task.minChars * 1.3)}~${Math.ceil(task.minChars * 1.5)}자. 각 문단에 서로 다른 근거, 생활 사례, 반대 조건과 행동 조언을 배분한다. 다른 부분을 반복하지 않는다.`, {
        systemPrompt: state.systemPrompt, timeoutMs: 45000, maxOutputTokens: 9500, thinkingBudget: 0,
        temperature: 0.55, fallbackToWorkersAI: false, responseMimeType: 'application/json', responseSchema: NARRATIVE_RESPONSE_SCHEMA,
      });
      if (!ai?.ok || ai.isMock || /mock/i.test(`${ai.provider || ''} ${ai.model || ''}`)) return null;
      const value = parseNarrativeResponse(ai.text, state.evidenceHash);
      if (!value) return null;
      // Drop sentences already given, then split a one-paragraph card answer instead of buying it again.
      const prior = Object.entries(state.parts || {}).filter(([id]) => id !== task.id).map(([, body]) => body).join('\n');
      value.body = dropRepeatedReportSentences(normalizeNarrativeBody(value.body), prior);
      if (task.cardIndex !== undefined && paragraphs(value.body).length < 2) value.body = normalizeNarrativeParagraphs(value.body, 2);
      // The last allowed call keeps a one-paragraph card answer that has no second sentence to split.
      if (task.cardIndex !== undefined && paragraphs(value.body).length < (finalAttempt ? 1 : 2)) return null;
      // Naming an undrawn card or flipping an orientation is a failed attempt within the cap. Position
      // labels are free text (과거, 현재, 미래) that prose uses as plain words, so they are not checked.
      const drawn = state.input.cards.map(card => ({ name: getTarotCardByAnyId(card.card?.code)?.nameKo || card.card?.nameKo, orientation: card.orientation }));
      if (findTarotProseViolation(value.body, { drawn })) return null;
      return value;
    },
  };
}
