import { appendAnswerVoice, selectAnswerVoice } from './consultation-answer-contract.js';
import { pinTarotNarrativeSeed, assertTarotNarrativeSnapshot } from './tarot-fact-consumer.js';
import { narrativePriorDigest, normalizeNarrativeBody, parseNarrativeResponse, NARRATIVE_RESPONSE_SCHEMA } from './paid-narrative-candidate.js';
import { buildLoveReadingPrompt } from '../../lib/tarot/love-reading-llm.mjs';
import { buildLoveConsultingHighlights } from '../../lib/tarot/love-reading-normalizer.mjs';
import { buildOutputLanguageDirective } from '../../lib/i18n/ai-locale.js';
import { runPaidNarrativeDelivery } from './paid-narrative-delivery.js';
import { bindPaidTarotDraw } from './paid-tarot-draw.js';
import { buildTarotPositionPin, findTarotProseViolation, TAROT_SHARED_RULE_BLOCK } from '../../lib/tarot/paid-reading-contract.mjs';
import { getTarotCardByAnyId } from '../../lib/tarot/tarot-cards.mjs';
import { getAmbientAiLocale } from './ai-locale-context.js';
import { callGeminiText } from './gemini.js';
import { normalizeNarrativeParagraphs } from './narrative-format.js';
import { buildTarotPack, settleTarotPrompt, supplementTarotParts, tarotPackPin, tarotTraitPrompt } from './tarot-trait-reading.js';
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from './paid-report-quality.js';

const paragraphs = body => String(body || '').split(/\n\s*\n/).map(text => text.trim()).filter(Boolean);
const MATRIX = ['projectionGap', 'relationshipFrame', 'blockToOutcome', 'wholeStory', 'dominantSuit', 'majorArcanaSignal', 'reversedSignal', 'courtCardSignal'];
const MATRIX_SCOPE = ['내가 보는 관계와 상대가 보는 관계의 차이', '두 사람이 관계를 대하는 틀', '막힌 지점에서 결과로 이어지는 흐름', '여섯 카드가 함께 말하는 이야기', '가장 많이 나온 수트의 의미', '메이저 아르카나가 주는 신호', '역방향 카드가 주는 신호', '인물 카드가 주는 신호'];
// 배열이 정한 자리의 뜻(lib/tarot/spreads.mjs relationship_six_card). 첫 자리는 손님이 상대를 보는 마음이다.
const ROLES = ['self', 'partner', 'partner', 'partner', 'block', 'future'];
const FINAL = ['instantMission', 'conversationTip', 'relationshipBoundary', 'nextSevenDays'];
// One call per card, overview, final advice and matrix: 9 parts. Each part returns fixed paragraphs
// that render splits into reading fields. 5,000원 상품: 1250 ×6 + 1800 + 1100 + 2200 = 12,600자.
// 분량은 목표이고 짧아도 완결된 부분은 전달한다.
// The cards must be the server draw the body names (paid-tarot-draw.js), checked before any build.
async function seed(env, userId, body, buildBase) {
  const draw = await bindPaidTarotDraw(env, { featureKey: 'tarot-love-relationship', owner: userId, body });
  const locale = getAmbientAiLocale() || body.locale || 'ko';
  // The bound server deal owns the positions and meanings shown before checkout.
  const presented = draw.presentationFacts?.facts;
  const base = buildBase(presented ? { ...body, cards: presented.cards } : body, locale);
  if (presented) base.cards = presented.cards;
  const rows = base.reading.positionBreakdown;
  const pack = buildTarotPack(env, 'love-tarot', { locale, selfIndex: 0,
    cards: rows.map((card, index) => ({ code: getTarotCardByAnyId(card.cardId)?.code, orientation: card.orientation, position: card.positionTitle, role: ROLES[index] })),
    chapters: [{ id: 'overview' }, ...rows.map((_, card) => ({ id: `card-${card}`, card })), { id: 'final' }, { id: 'matrix' }] });
  const { answerVoice = selectAnswerVoice(env) } = tarotPackPin(pack);
  const tasks = base.reading.positionBreakdown.map((card, index) => ({ id: `card-${index}`, title: card.positionTitle, cardIndex: index, paragraphs: 4, minChars: 1250,
    prompt: `${index + 1}번 카드만 정확히 네 문단으로 해설한다. 첫 문단은 카드의 상징·방향·포지션 질문을 연결한 구체적인 생활 장면, 둘째 문단은 관계에서 드러나는 감정의 신호와 반대 조건, 셋째 문단은 ${answerVoice ? '그 마음을 어떻게 전하면 좋을지와 이유' : '사용자가 실행할 조언'}, 넷째 문단은 조심할 조건과 중단·재검토 기준이다. 다른 카드는 이름만 짧게 언급한다.\n${buildTarotPositionPin({ label: card.positionTitle,
      cards: [{ name: getTarotCardByAnyId(card.cardId)?.nameKo || card.cardName, orientation: card.orientation }] })}` }));
  // 새 상담은 사람을 알아보는 첫 글부터 만들어, 뒤의 부분이 그 말을 되풀이하지 않게 한다.
  tasks[pack ? 'unshift' : 'push']({ id: 'overview', title: '관계의 온도와 흐름', paragraphs: 3, minChars: 1800,
    prompt: pack ? '정확히 세 문단으로 쓴다. 첫 문단은 지금의 태도를 알아보는 말로 열고 바로 이어 질문에 답하며 현재 관계의 온도를 말한다. 둘째 문단은 겉모습과 속마음의 간극, 셋째 문단은 현실 조건과 가까운 흐름을 여섯 카드의 연결 근거와 함께 해석한다. 카드별 해설을 반복하지 않는다.' : '정확히 세 문단으로 현재 관계의 온도, 겉모습과 속마음의 간극, 현실 조건과 가까운 흐름을 순서대로 여섯 카드의 연결 근거와 함께 해석한다. 카드별 해설을 반복하지 않는다.' });
  tasks.push({ id: 'final', title: '실천과 계획', paragraphs: 4, minChars: 1100,
    prompt: answerVoice ? '정확히 네 문단으로 지금 상황에 맞는 선택, 대화가 필요한 경우의 말투, 지켜야 할 관계의 경계, 한 주 동안 상대의 반응에 따라 대응이 달라질 조건을 순서대로 설명한다. 같은 숙제를 반복하지 않고 카드의 흐름과 선택의 이유를 연결한다.'
      : '정확히 네 문단으로 오늘의 실천, 대화의 방법, 관계의 경계, 일주일의 계획을 순서대로 현실적인 조언과 반대 조건, 사례와 함께 설명한다.' });
  tasks.push({ id: 'matrix', title: '여섯 카드의 연결과 구성', paragraphs: 8, minChars: 2200,
    prompt: `정확히 여덟 문단으로 ${MATRIX_SCOPE.join(', ')}을 순서대로 해설한다. 고정 입력의 카드와 방향을 바꾸지 않는다.` });
  return pinTarotNarrativeSeed({ base, tasks, ...(answerVoice ? { answerVoice } : {}), ...tarotPackPin(pack),
    prompt: appendAnswerVoice(settleTarotPrompt(pack, `${buildOutputLanguageDirective(locale)}\n${buildLoveReadingPrompt(base.reading, locale, { userQuestion: body.userQuestion }).split('[리딩 작성 형식]')[0]}\n${TAROT_SHARED_RULE_BLOCK}`), answerVoice, { service: 'love-tarot', question:body.userQuestion, owner:'overview', master: 'neutral', locale }) }, env, { ...body, locale }, draw);
}
// The stored cards a part may name. Naming another card, flipping an orientation or moving a card
// to another position title makes the answer a failed attempt within the two-attempt cap. A state
// with no stored draw has nothing to check against; every seeded delivery holds one.
function drawnEvidence(state) {
  const rows = state.base?.reading?.positionBreakdown, name = row => getTarotCardByAnyId(row.cardId)?.nameKo || row.cardName;
  if (!rows?.length) return null;
  return { drawn: rows.map(row => ({ name: name(row), orientation: row.orientation })), positions: new Map(rows.map(row => [row.positionTitle, name(row)])) };
}
// Records started before the 9-part layout keep rendering from their 21 part ids.
function render(state) {
  // 부분의 문단 수가 화면의 칸을 정하므로, 빠진 태도는 첫 문단에 이어 붙인다.
  const parts = supplementTarotParts(state.traitPack, state.parts, state.tasks.map(task => task.id));
  const text = id => parts[id] || '';
  const base = state.base.reading;
  const positionBreakdown = base.positionBreakdown.map((row, index) => {
    const card = paragraphs(text(`card-${index}`));
    const meaning = card.length ? card.slice(0, 2) : paragraphs(text(`card-${index}-meaning`));
    const action = card.length ? card.slice(2) : paragraphs(text(`card-${index}-action`));
    return { ...row, headline: row.positionTitle, summary: '', detail: meaning.slice(0, -1).join('\n\n'),
      relationshipInsight: meaning.slice(-1).join('\n\n'), advice: action.slice(0, -1).join('\n\n'), caution: action.slice(-1).join('\n\n') };
  });
  const overview = paragraphs(text('overview')), final = paragraphs(text('final'));
  const matrix = parts.matrix ? paragraphs(text('matrix')) : [...paragraphs(text('matrix-0')), ...paragraphs(text('matrix-1'))];
  const field = (rows, index, legacyId) => rows.length ? rows[index] || '' : text(legacyId);
  const reading = { ...base, overallVibe: field(overview, 0, 'overallVibe'), deepReading: field(overview, 1, 'deepReading'),
    realityAndFuture: field(overview, 2, 'realityAndFuture'), positionBreakdown,
    relationshipMatrix: { ...base.relationshipMatrix, ...Object.fromEntries(MATRIX.map((key, i) => [key, matrix[i] || ''])) },
    finalAdvice: Object.fromEntries(FINAL.map((id, i) => [id, field(final, i, id)])) };
  return { ...state.base, reading, consultingHighlights: buildLoveConsultingHighlights(reading), readingSource: 'llm', isRelationshipReading: true, api: 'love-reading',
    requestId: state.body.requestId, resumeInputs: state.body, locale: state.locale,
    ...(state.engineFacts ? { engineFacts: state.engineFacts } : {}),
    deliverySections: state.tasks.filter(task => state.parts[task.id]).map(task => ({ key: task.id, title: task.title, body: text(task.id) })) };
}
// The paid-intent task seeds a proven intent with the same function.
export { seed as seedLoveTarot };
export function deliverLoveTarot(request, env, auth, body, verify, buildBase) {
  return runPaidNarrativeDelivery(request, env, auth, body, { ...loveTarotNarrativeAdapter(env), seed: original => seed(env, auth.userId, original, buildBase), verify });
}
// The route and the server resume task share render and produce.
export function loveTarotNarrativeAdapter(env) {
  return { featureKey: 'tarot-love-relationship', reportType: 'loveTarot', render,
    produce: async (task, state, { finalAttempt = false } = {}) => {
      assertTarotNarrativeSnapshot(state);
      const ai = await callGeminiText(env, `${state.prompt}\n[이번 부분 ${task.id}] ${task.prompt}${tarotTraitPrompt(state.traitPack, task.id)}${narrativePriorDigest(state, task)}\nJSON {"body":"본문"}만 출력한다. 문단은 빈 줄로 나누고 번호·항목명을 붙이지 않는다. 제목·기호·공백 제외 최소 ${task.minChars}자, 목표 ${Math.ceil(task.minChars * 1.3)}~${Math.ceil(task.minChars * 1.5)}자. 같은 문장을 반복하지 않는다.`, {
        timeoutMs: 45000, maxOutputTokens: 9500, thinkingBudget: 0, temperature: 0.55, responseMimeType: 'application/json', responseSchema: NARRATIVE_RESPONSE_SCHEMA, fallbackToWorkersAI: false,
      });
      if (!ai?.ok || ai.isMock || /mock/i.test(`${ai.provider || ''} ${ai.model || ''}`)) return null;
      const value = parseNarrativeResponse(ai.text, state.evidenceHash);
      if (!value || typeof value.body !== 'string' || !value.body.trim()) return null;
      // Drop sentences already given before fixing the paragraph count, so render never shifts fields.
      const prior = Object.entries(state.parts || {}).filter(([id]) => id !== task.id).map(([, body]) => body).join('\n');
      value.body = dropRepeatedReportSentences(normalizeNarrativeBody(value.body), prior);
      if (!countPaidReportBodyChars(value.body) || hasRepeatedReportPassage(value.body)) return null;
      const legacyCard = !task.paragraphs && task.cardIndex !== undefined;
      const count = task.paragraphs || (task.id.startsWith('matrix-') ? 4 : 0);
      if (count) value.body = normalizeNarrativeParagraphs(value.body, count);
      else if (legacyCard && paragraphs(value.body).length < 2) value.body = normalizeNarrativeParagraphs(value.body, 2);
      const found = paragraphs(value.body).length;
      // The last allowed call keeps a deduped answer with too few sentences to split; render leaves the
      // fields it cannot fill empty instead of refunding a paid reading for its paragraph count.
      if (finalAttempt ? found < 1 : (count && found !== count) || (legacyCard && found < 2)) return null;
      const evidence = drawnEvidence(state);
      if (evidence && findTarotProseViolation(value.body, evidence)) return null;
      return value;
    },
  };
}
