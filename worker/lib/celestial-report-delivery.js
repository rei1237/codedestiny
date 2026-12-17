import { salvageTruncatedJsonObject } from '../../lib/llm-text.js';
import { PAID_LLM_PARTS_PER_REQUEST } from "./sync-llm-timeout.js";
import { callGeminiText } from "./gemini.js";
import { appendAnswerVoice } from './consultation-answer-contract.js';
import { buildTarotPack, missingTarotTraits, settleTarotPrompt, tarotPackPin, tarotTraitPrompt } from './tarot-trait-reading.js';
import { TAROT_CARDS } from '../../lib/tarot/tarot-cards.mjs';
import { runWithAiLocale } from "./ai-locale-context.js";
import { countPaidReportBodyChars, hasRepeatedReportPassage } from "./paid-report-quality.js";

export const CELESTIAL_CARD_BODY_FIELDS = ["archetypeReading", "consciousMessage", "unconsciousPattern", "shadowWarning", "soulLesson", "integrationPractice"];
const CARD_FIELDS = ["cardMeaning", "planetMeaning", ...CELESTIAL_CARD_BODY_FIELDS];
const SUMMARY_FIELDS = ["overallTheme", "strongestPlanetSignal", "deepestShadow", "soulLesson", "integrationPath", "finalOracle"];
const DOMAINS = ["love", "work", "money", "health"];
const strings = value => typeof value === "string" ? value : Array.isArray(value) ? value.map(strings).join("\n") : value && typeof value === "object" ? Object.values(value).map(strings).join("\n") : "";
const enough = (value, min) => typeof value === "string" && countPaidReportBodyChars(value) >= min;
const present = value => enough(value, 1);
const PART_IDS = [...Array.from({length:11},(_,i)=>String(i)),"summary"];
// A usable saved part is final; length remains a generation target.
const accepted = (delivery, id) => Boolean(delivery.parts?.[id]);
// 새 상담은 화면 맨 위에 놓이는 종합부터 쓴다.
const OPENING_FIRST = ['summary', ...PART_IDS.slice(0, -1)];
function pendingParts(delivery, order = PART_IDS) {
  return order.filter(id => !accepted(delivery, id) && (delivery.attempts?.[id] || 0) < 2);
}
const parse = raw => { try { const value = String(raw || ""); return JSON.parse(value.slice(value.indexOf("{"), value.lastIndexOf("}") + 1)); } catch { return salvageTruncatedJsonObject(String(raw || "")); } };
const boundedSetting = (value, fallback, min, max) => {
  const number = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

// 카드마다의 태도는 화면에서 앞세우는 칸 하나에서만 말한다.
const celestialTraitLines = (pack, id) => (pack ? `${tarotTraitPrompt(pack, id)}\n- ${id === 'summary' ? '위 태도는 overallTheme의 첫 문단에서 말하고 바로 지금 가장 뚜렷한 흐름으로 답한다. closingFortune.overall은 그 태도를 한 문장으로만 짚고 오늘의 흐름으로 넘어간다. strongestPlanetSignal과 deepestShadow는 열한 장을 직접 견주어 뜻이 가장 또렷한 자리와 가장 무거운 자리를 고르고 그 카드를 근거로 댄다.' : '위 태도는 archetypeReading에서만 말하고 다른 필드에서 되풀이하지 않는다.'}` : '');
/**
 * 새 상담의 지시문과 태도 묶음. 상품이 꺼져 있거나 만들 수 없으면 null — 부르는 쪽은 예전 지시문으로 시작한다. 웹과 토스가 함께 쓴다.
 * 태양(자아) 카드가 손님의 자리다. 계산처럼 실려 있던 '가장 강한 행성'(늘 태양)과 '가장 깊은 그림자'(늘 화성)는 고정값이라 뺀다.
 */
export function pinCelestialTraits(env, reading, prompt, locale = 'ko') {
  const pack = buildTarotPack(env, 'celestial-harmony', { locale, selfIndex: 0,
    cards: reading.cards.map(card => ({ code: TAROT_CARDS.find(row => row.nameKo === card.cardNameKo)?.code, orientation: card.orientation, position: card.planetKo, role: 'other' })),
    chapters: [{ id: 'summary', then: '이어서 열한 장이 함께 말하는 지금 가장 뚜렷한 흐름으로 답한다.' }, ...reading.cards.map((_, card) => ({ id: String(card), card }))] });
  if (!pack) return null;
  const pin = tarotPackPin(pack), base = prompt.replace(/\n(?:strongestPlanetSignal|deepestShadow)=[^\n]*/gu, '');
  return { ...pin, prompt: appendAnswerVoice(settleTarotPrompt(pack, base), pin.answerVoice, { service: 'celestial-harmony', reading: 'tarot', master: 'neutral', locale }) };
}

export function celestialDeliveryComplete(delivery) {
  return PART_IDS.every(id=>accepted(delivery,id));
}
// No part is left to try: every unsaved part already used both attempts.
export function celestialDeliveryExhausted(delivery) {
  return !celestialDeliveryComplete(delivery) && !pendingParts(delivery).length;
}

function validateCard(value, card) {
  if (!value || countPaidReportBodyChars(CARD_FIELDS.map(field => typeof value[field] === "string" ? value[field] : "").join("\n")) < 120) return null;
  // evidence는 프롬프트가 실어 보낸 값이라 그대로 되돌려주기만 해도 통과한다.
  // 저장되는 본문이 실제로 뽑힌 카드와 행성을 말하는지 계산값과 직접 대조한다.
  const body = CELESTIAL_CARD_BODY_FIELDS.map(field=>String(value[field])).join("\n");
  if (value.evidence?.cardNameKo && value.evidence.cardNameKo !== card.cardNameKo && !body.includes(card.cardNameKo)) return null;
  return {part:Object.fromEntries(CARD_FIELDS.map(field=>[field,typeof value[field] === "string" ? value[field] : ""])),
    short:!CARD_FIELDS.every(field=>enough(value[field], CELESTIAL_CARD_BODY_FIELDS.includes(field) ? 100 : 40))};
}
function validateSummary(value) {
  const lists = ["planetHighlights","practices","ritualPlan"];
  const fields = floor => SUMMARY_FIELDS.every(field=>floor(value[field],field === "overallTheme" ? 1000 : field === "finalOracle" ? 250 : 60))
    && DOMAINS.every(field=>floor(value.insightMatrix?.[field],60) && floor(value.closingFortune?.[field],60)) && floor(value.closingFortune?.overall,250)
    && lists.every(field=>value[field].every(item=>floor(item,20)));
  if (!value || countPaidReportBodyChars(SUMMARY_FIELDS.map(field => typeof value[field] === 'string' ? value[field] : '').join('\n')) < 120) return null;
  value = { ...value, ...Object.fromEntries(SUMMARY_FIELDS.map(field => [field, typeof value[field] === 'string' ? value[field] : ''])),
    insightMatrix: value.insightMatrix || {}, closingFortune: value.closingFortune || {},
    ...Object.fromEntries(lists.map(field => [field, Array.isArray(value[field]) ? value[field].filter(item => typeof item === 'string') : []])) };
  return {part:Object.fromEntries([...SUMMARY_FIELDS,"insightMatrix","closingFortune",...lists].map(field=>[field,value[field]])), short:!fields(enough)};
}

// Each completed card is saved immediately; a request contains at most four 45s calls.
// 11 cards x 6 fields x 130~150 chars plus the summary is about 12,000 chars.
// The floor below only marks a part short; a usable part is still delivered.
export async function generateCelestialWave(env, snapshot, checkpoint) {
  let delivery = structuredClone(snapshot.delivery || {version:1,parts:{},attempts:{},invalidAttempts:{}});
  delivery.short ||= {};
  const missing = pendingParts(delivery, snapshot.traitPack ? OPENING_FIRST : PART_IDS).slice(0, PAID_LLM_PARTS_PER_REQUEST);
  // The repair flag is saved before the call so a lost response never buys a second repair.
  const drafts = Object.fromEntries(missing.filter(id=>delivery.parts[id]).map(id=>[id,JSON.stringify(delivery.parts[id])]));
  for (const id of missing) {
    if (drafts[id]) delivery.attempts[`${id}:lengthRepair`]=1;
    delivery.attempts[id]=(delivery.attempts[id]||0)+1;
  }
  const persist = () => checkpoint(structuredClone(delivery));
  if (missing.length) await persist();
  let queue=Promise.resolve();
  const calls=await Promise.allSettled(missing.map(async id=>{
    const card = id === "summary" ? null : snapshot.reading.cards[Number(id)];
    const instruction = card
      ? `이번 호출은 ${Number(id)+1}번 카드 하나만 해설합니다. 11장 전체 JSON 대신 다음 단일 객체만 출력하세요. ${JSON.stringify({evidence:{planetId:card.planetId,cardNameKo:card.cardNameKo,orientation:card.orientation},...Object.fromEntries(CARD_FIELDS.map(field=>[field,"해설 본문"]))})}. cardMeaning/planetMeaning은 본문 40자 이상, 나머지 여섯 필드는 각각 공백·제목·마크다운 제외 120자 이상, 목표 130~150자입니다. 기존 카드와 행성 배치를 바꾸지 마세요. 근거, 생활 패턴, 반대 조건과 주의점, 구체적인 행동을 서로 다른 관점으로 배분하되 필드마다 핵심 하나만 두세 문장으로 쓰세요.`
      : `이번 호출은 전체 11장 흐름을 종합하는 summary 객체만 출력하세요. cards나 바깥 summary 키는 쓰지 마세요. overallTheme은 본문 공백 제외 1000자 이상, finalOracle 250자 이상, strongestPlanetSignal/deepestShadow/soulLesson/integrationPath 각 60자 이상입니다. insightMatrix의 love/work/money/health와 closingFortune의 love/work/money/health는 각 60자 이상, closingFortune.overall은 250자 이상입니다. planetHighlights/practices/ritualPlan은 각각 3개 이상이며 각 항목 20자 이상입니다. 계산된 행성 배치와 카드 정역방향을 바꾸거나 상대방의 마음을 단정하지 마세요.`;
    let ai;
    const repair=drafts[id] ? `\n[저장된 초안 보완]\n${drafts[id]}\n위 초안의 해석 방향을 보존하고 기준에 못 미친 필드의 근거·반대 조건·행동 조언만 보완한 같은 객체 전체를 다시 출력하세요. 같은 문장 반복이나 새 계산값으로 분량을 채우지 마세요.` : "";
    const requestPrompt=`${snapshot.prompt}\n\n[이번 호출 범위가 전체 출력 형식보다 우선합니다]\n${instruction}${celestialTraitLines(snapshot.traitPack, id)}${repair}`;
    try {
      ai=await runWithAiLocale(snapshot.locale||"ko",()=>callGeminiText(env,requestPrompt,{
        model:["CELESTIAL_HARMONY_GEMINI_MODEL", "GEMINI_MODEL", "PREMIUM_GEMINI_MODEL"].map(key=>String(env?.[key]||"").trim()).find(Boolean),
        maxProviderAttempts:1,taskType:"fortune",temperature:boundedSetting(env?.CELESTIAL_HARMONY_TEMPERATURE,0.68,0,1),
        timeoutMs:boundedSetting(env?.CELESTIAL_HARMONY_PROVIDER_TIMEOUT_MS,45000,15000,45000),
        maxOutputTokens:boundedSetting(env?.CELESTIAL_HARMONY_MAX_OUTPUT_TOKENS,7000,4000,7000),fallbackToWorkersAI:false,logContext:{sectionGroup:id},
      }));
    } catch { return; }
    const value=ai?.ok && !/mock/i.test(ai.provider||"") ? parse(ai.text) : null;
    const checked=card ? validateCard(value,card) : validateSummary(value);
    const part=checked?.part;
    const save=async()=>{
      delivery.rawResponses = { ...delivery.rawResponses, [id]: ai?.rawText || ai?.text || "" };
      // The repeat check excludes this part's own draft, which a repair preserves.
      const others=Object.fromEntries(Object.entries(delivery.parts).filter(([key])=>key!==id));
      if (!part || hasRepeatedReportPassage(strings(part)) || hasRepeatedReportPassage(strings(others)+"\n"+strings(part))) {
        if(ai?.ok){delivery.invalidAttempts[id]=(delivery.invalidAttempts[id]||0)+1;await persist();}return;
      }
      // A complete part always replaces a draft; a short one only when it is longer.
      if (delivery.parts[id] && checked.short && countPaidReportBodyChars(strings(delivery.parts[id])) >= countPaidReportBodyChars(strings(part))) return;
      delivery={...delivery,parts:{...delivery.parts,[id]:part},short:{...delivery.short,[id]:checked.short},providers:{...delivery.providers,[id]:{provider:ai.provider,model:ai.model||""}}};
      await persist();
    };
    queue=queue.then(save,save);await queue;
  }));
  const failed=calls.find(call=>call.status==="rejected");if(failed)throw failed.reason;
  return {delivery,limited:PART_IDS.some(id=>!delivery.parts[id] && delivery.attempts[id]>=2)
    || (!celestialDeliveryComplete(delivery) && !pendingParts(delivery).length)};
}

// 빠진 태도를 화면에서 앞세우는 칸 앞에 더한 사본. 저장된 본문은 고치지 않는다.
function withCelestialTraits(snapshot) {
  const state=snapshot.delivery,parts=state.parts;
  const extras=missingTarotTraits(snapshot.traitPack,Object.fromEntries(Object.entries(parts).map(([id,part])=>[id,strings(part)])),OPENING_FIRST);
  if(!Object.keys(extras).length)return state;
  return {...state,parts:Object.fromEntries(Object.entries(parts).map(([id,part])=>{
    const field=id==="summary"?"overallTheme":"archetypeReading";
    return [id,extras[id]?{...part,[field]:[extras[id],part[field]].filter(Boolean).join("\n\n")}:part];
  }))};
}
export function celestialReadingFromDelivery(snapshot) {
  const state=withCelestialTraits(snapshot);
  return {...snapshot.reading,cards:snapshot.reading.cards.map((card,index)=>({...card,...(state.parts[String(index)] || Object.fromEntries(CARD_FIELDS.map(field=>[field,""])))})),
    summary:{...snapshot.reading.summary,...(state.parts.summary||Object.fromEntries(SUMMARY_FIELDS.map(field=>[field,""])))},
    meta:{...snapshot.reading.meta,apiUsed:true,deliveryStatus:celestialDeliveryComplete(state)?"delivery_pending":"partial",completedParts:Object.keys(state.parts),totalParts:12,
      ...(celestialDeliveryExhausted(state)?{skippedParts:PART_IDS.filter(id=>!accepted(state,id))}:{})}};
}
