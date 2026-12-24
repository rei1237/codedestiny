import {appendQuestionFit} from './question-fit.js';
import { CHART_READING_VOICE, DIRECT_MASTER_VOICE, DIRECT_RECOGNITION_VOICE, MASTER_VOICE, RECOGNITION_VOICE, chartReadingGuide, isChartReadingVoice, isDirectVoice, isMasterVoice, isRecognitionVoice } from './consultation-chart-reading.js';
import { RECOGNITION_VOICE_MARKS } from '../../lib/fortune/consultation-counsel.mjs';
// 질문 직답 상담 계약 + 마스터별 조언 렌즈(docs/engine-audit/34-answer-voice-and-release.md).
// 순수 모듈: DB·CMS 의존 없음. 각 상품의 시스템 프롬프트(페르소나 포함) 뒤에 블록 하나로 붙인다.
//
// 🔴 말씨(반말·존댓말·해라체)는 정하지 않는다. 말씨는 기존 페르소나·voiceStyle·locale 이 정본이다.
// 🔴 출력 형식·JSON 키·섹션 구성·분량 지시가 이 계약보다 우선한다.
// 🔴 사실값과 결론의 확실성은 마스터와 무관하다. 렌즈는 공감 지점·장면·행동 제안만 바꾼다.
// 🔴 플래그 OFF 면 빈 문자열 — 기존 프롬프트가 바이트 단위로 같다.
// 되돌리기: worker/lib/engine-rollout.js 의 CONSULTATION_ANSWER_VOICE_V1 줄을 지우는 revert.

import { CONSULTATION_SERVICE_SCOPES, consultationLifeEditorial } from './consultation-life-editorial.js';
export const ANSWER_VOICE_FLAG = 'CONSULTATION_ANSWER_VOICE_V1';
export const LEGACY_ANSWER_VOICE_VERSION = 'answer-voice-v1';
const LIFE_ANSWER_VOICE_VERSION = 'answer-voice-v2';
export const PLAIN_ANSWER_VOICE_VERSION = 'answer-voice-v3';
export const ANSWER_VOICE_VERSION = MASTER_VOICE;
// 직답·안전 줄(answer-voice-v7·v8)을 새 상담에 싣는 스위치. worker/lib/engine-rollout.js 에 줄이 없으면 꺼져 있고 v5·v6 그대로다.
export const DIRECT_ANSWER_FLAG = 'CONSULTATION_DIRECT_ANSWER_V1';
const SUPPORTED_VERSIONS = [LEGACY_ANSWER_VOICE_VERSION, LIFE_ANSWER_VOICE_VERSION, PLAIN_ANSWER_VOICE_VERSION, CHART_READING_VOICE, MASTER_VOICE, RECOGNITION_VOICE, DIRECT_MASTER_VOICE, DIRECT_RECOGNITION_VOICE];
const directAnswerOn = (env) => Boolean(env && typeof env === 'object' && env[DIRECT_ANSWER_FLAG] === 'true');

/** 요청 시점 선택. 생성 스냅샷이 있는 상품은 이 값을 저장하고 재개 때 저장값을 쓴다. */
export function selectAnswerVoice(env) {
  if (!(env && typeof env === 'object' && env[ANSWER_VOICE_FLAG] === 'true')) return null;
  return directAnswerOn(env) ? DIRECT_MASTER_VOICE : ANSWER_VOICE_VERSION;
}

/** 성향 근거로 시작하는 새 상담이 저장할 판. 스위치가 꺼져 있으면 v6 그대로다. 시작한 상담은 저장값을 따른다. */
export function selectRecognitionVoice(env) {
  return directAnswerOn(env) ? DIRECT_RECOGNITION_VOICE : RECOGNITION_VOICE;
}

/**
 * 저장값 우선. 저장 객체에 answerVoice 키가 있으면(값이 null 이어도) 그 값을 따른다 —
 * 생성 도중 플래그가 바뀌어도 장마다 문체가 섞이지 않는다. 기존 기록에 키가 없으면
 * 계약 도입 전 시작된 상담이므로 null. 저장 상태 자체가 없는 신규 시작만 현재 버전이다.
 */
export function resolveAnswerVoice(stored, env) {
  if (stored && typeof stored === 'object') {
    return Object.prototype.hasOwnProperty.call(stored, 'answerVoice') && SUPPORTED_VERSIONS.includes(stored.answerVoice) ? stored.answerVoice : null;
  }
  return selectAnswerVoice(env);
}

/**
 * 생성 시작 시 저장할 값. existing 은 이미 저장된 생성 상태 객체(재시도·재개)다.
 * 기존 객체가 있는데 키가 없으면 계약 도입 전에 시작된 생성이므로 null(OFF)로 고정한다.
 */
export function pinAnswerVoice(existing, env) {
  if (existing && typeof existing === 'object') return resolveAnswerVoice({ answerVoice: existing.answerVoice ?? null }, env);
  return selectAnswerVoice(env);
}

const RULES_KO = [
  `[질문 직답 상담 계약 ${LEGACY_ANSWER_VOICE_VERSION}]`,
  '- 이 프롬프트의 출력 형식·JSON 키·섹션 구성·분량 지시가 이 계약보다 우선한다. 이 계약은 각 부분 안에서 무엇을 먼저 말할지만 정한다.',
  '- 첫 문단은 고객의 질문에 대한 답으로 시작한다. 질문이 넓으면(전체 운·총운) 지금 가장 두드러진 흐름 하나로 시작한다. 인사·자기소개·읽는 법·계산 원리·용어 설명으로 시작하지 않는다.',
  '- 답 다음에는 그 명반·카드 특징이 일상에서 어떻게 드러나는지 장면으로 풀고, 고객이 고를 수 있는 구체적인 행동으로 잇는다.',
  '- 근거는 해당 해석 바로 뒤에 쉬운 말 한 문장으로 붙인다. 출생 시각·계산 범위의 한계 안내가 필요하면 답을 먼저 쓴 뒤 이어서 한 문장으로 밝힌다.',
  '- 고객이 말하지 않은 직업·연애 상태·가족사·상대의 감정을 만들지 않는다. 예시는 "그런 상황이라면", "만약 ~하고 있다면" 같은 조건형으로 쓴다.',
  '- 시기·날짜는 제공된 근거가 있을 때만 특정한다.',
  '- 후보·보류·판정 보류로 주어진 값(용신 후보, pending 등)은 확정으로 바꾸지 않는다. 결론의 확실성은 제공된 사실이 정하며 상담자가 바꾸지 않는다.',
  '- 관계·궁합 상담은 본인과 상대의 역할을 바꾸지 않는다. 숙요와 베다는 같은 달 위치에서 나온 근거이므로 서로 독립된 두 증거로 세지 않는다.',
  '- 같은 말버릇·소품·상징 이미지를 문단마다 반복하지 않는다. 고객의 언어와 존댓말·반말 설정은 이 프롬프트의 기존 지시를 그대로 따른다.',
];

const RULES_EN = [
  `[Answer-first consultation contract ${LEGACY_ANSWER_VOICE_VERSION}]`,
  '- The output format, JSON keys, sections and length rules in this prompt take precedence. This contract only decides what each part says first.',
  '- Open the first paragraph with the answer to the client\'s question. For a broad question (overall fortune), open with the single most prominent current flow. Do not open with greetings, self-introductions, how-to-read notes, calculation principles or glossary.',
  '- After the answer, show how that chart or card feature tends to appear in everyday life, then give concrete actions the client can choose.',
  '- Put the evidence right after the interpretation it supports, as one plain sentence. If a birth-time or calculation-range limit must be stated, state it in one sentence after the answer.',
  '- Never invent the client\'s job, relationship status, family history or another person\'s feelings. Write examples conditionally ("if you are in that situation...").',
  '- Name specific timing only when the provided evidence supports it.',
  '- Values given as candidates, pending or undecided must stay that way. The provided facts set the certainty of the conclusion; the advisor does not change it.',
  '- In relationship or compatibility readings never swap the two people\'s roles. Sukuyo and Vedic readings come from the same Moon position, so never count them as two independent pieces of evidence.',
  '- Do not repeat the same catchphrase, prop or symbolic image in every paragraph. Keep the client\'s language and the register set elsewhere in this prompt.',
];

// 등록된 마스터만. 공감 지점 / 장면 / 행동 제안. 말씨는 정하지 않는다.
const LENSES = Object.freeze({
  yeoni: {
    ko: ['연이', '질문 뒤에 있는 마음(불안·기대·서운함)을 한 문장으로 알아준다', '대화·기다림·하루의 작은 순간처럼 마음이 움직이는 장면', '오늘 할 수 있는 작고 안전한 첫걸음 하나와, 그 걸음 뒤에 살펴볼 신호 하나'],
    en: ['Yeoni', 'acknowledge, in one sentence, the feeling behind the question (worry, hope, hurt)', 'moments where feelings move: a conversation, waiting, small moments of the day', 'one small, safe first step for today and one sign to watch for after it'],
  },
  neo: {
    ko: ['네오', '이미 버텨 온 상황과 판단 부담을 한 문장으로 인정한다(모욕·겁주기 금지)', '선택지·우선순위·자원과 시간 배분이 드러나는 장면', '지금 할 일 1~3개를 순서대로, 그리고 하지 않을 일 하나'],
    en: ['Neo', 'acknowledge, in one sentence, what the client has already handled and the weight of the decision (no insults, no fear)', 'scenes of options, priorities, and how time and resources are allocated', 'one to three actions in order, plus one thing not to do'],
  },
  yun: {
    ko: ['윤달', '지나온 시간 속에서 같은 패턴을 반복해 온 수고를 알아준다', '지나온 장·지금의 장·다음 장처럼 이어지는 삶의 장면', '지금 장에서 해 볼 행동 하나와 다음 장을 위해 남겨 둘 준비 하나'],
    en: ['Yun', 'acknowledge the effort of living through a repeating pattern', 'life scenes that connect past, present and the next chapter', 'one action for the current chapter and one preparation for the next'],
  },
  musung: {
    ko: ['무성', '막혀 있다고 느끼는 지점을 정확히 짚어 준다', '막힌 자리와 풀리는 자리가 갈리는 구체적인 생활 장면', '막힌 자리를 푸는 행동을 언제·무엇을·얼마나 할지로'],
    en: ['Museong', 'name precisely where the client feels blocked', 'concrete everyday scenes where blocked and flowing areas part', 'an action that unblocks it, stated as when, what and how much'],
  },
  hanbi: {
    ko: ['서한비', '관계에서 반복되는 엇갈림의 피로를 비난 없이 알아준다', '두 사람 사이의 거리가 줄거나 벌어지는 장면', '되풀이되는 관계 습관을 바꾸는 구체적인 행동 하나(감시·압박 금지)'],
    en: ['Seo Hanbi', 'acknowledge, without blame, the fatigue of a recurring misalignment', 'scenes where the distance between two people narrows or widens', 'one concrete action that changes the repeating habit (never surveillance or pressure)'],
  },
  yeongnyangi: {
    ko: ['영냥이', '질문한 고객의 현재 고민을 가볍지 않게 받아 준다', '오늘·이번 주처럼 가까운 일상 장면', '바로 해 볼 수 있는 행동 하나와 피할 행동 하나'],
    en: ['Yeongnyangi', 'take the client\'s current concern seriously', 'near-term everyday scenes (today, this week)', 'one action to try now and one to avoid'],
  },
  master: {
    ko: ['마스터', '고객이 이 질문을 꺼내기까지의 고민을 존중한다', '관계·일·돈 가운데 질문이 가리키는 현실 장면', '우선순위가 분명한 행동 2~3개'],
    en: ['Master', 'respect what it took for the client to ask', 'real-life scenes in the area the question points to (love, work or money)', 'two or three actions with clear priority'],
  },
  neutral: {
    ko: ['상담자', '질문의 핵심 고민을 한 문장으로 짚는다', '질문이 가리키는 영역의 현실 장면', '고객이 고를 수 있는 구체적인 행동 1~3개'],
    en: ['Advisor', 'name the core concern of the question in one sentence', 'real-life scenes in the area the question points to', 'one to three concrete actions the client can choose'],
  },
});

// 기존 페르소나 키 → 렌즈. 같은 인물은 상품이 달라도 같은 렌즈다.
const LENS_ALIASES = Object.freeze({
  yeoniLove: 'yeoni', yeoniPalm: 'yeoni',
  hanbiLove: 'hanbi',
  yunVedic: 'yun', yunLifeBook: 'yun',
  neoNewYear: 'neo',
});

export function answerLensKey(masterKey) {
  const key = LENS_ALIASES[masterKey] || masterKey;
  return Object.prototype.hasOwnProperty.call(LENSES, key) ? key : 'neutral';
}

function isKorean(locale) {
  const value = String(locale || 'ko').trim().toLowerCase();
  return !value || value === 'ko' || value.startsWith('ko-');
}

// 이전 버전으로 시작한 상담은 재개 시에도 기존 조언 문구를 유지한다.
const ADVICE_KO = Object.freeze({
  "yeoni": "내 마음을 지키면서 상대의 의사도 존중할 수 있는 선택과 그 이유",
  "neo": "지금 우선할 선택과 더 밀어붙이지 않아도 될 조건",
  "yun": "지금 밀고 나갈 조건과 때를 기다리는 편이 나을 조건",
  "musung": "막힌 이유에 맞춰 방식을 바꿀 지점과 그대로 지켜도 될 부분",
  "hanbi": "관계가 편안해질 때와 거리를 둘 때를 구별하는 신호(감시·압박 금지)",
  "yeongnyangi": "그 기질을 어디에 쓰면 도움이 되고 언제 힘을 덜어도 되는지",
  "master": "무엇을 우선할지와 판단이 달라질 조건",
  "neutral": "고객이 선택할 수 있는 현실적인 대안과 각각의 이유"
});
const CONTEXT_RULE_KO = '- 답 다음에는 그 명반·카드 특징이 일상에서 어떻게 드러나는지 장면으로 풀고, 같은 성향이 힘이 될 때와 부담이 될 때를 가르는 조건을 설명한다. 강한 기운을 곧 결점으로, 없는 글자를 능력의 결여로 단정하지 않는다. 조언은 질문에 맞춰 선택의 이유를 밝히고, 매번 기록·연습·기한을 과제로 붙이지 않는다.';

// answer-voice-v5: 결과 안 해명·면책을 없애고 성향 → 약점 → 도움 행동을 세운다. v1~v4 규칙은 글자 그대로 남는다.
const MASTER_RULES_KO = Object.freeze({
  4: '- 근거는 해당 해석 바로 뒤에 쉬운 말 한 문장으로 붙인다. 출생 시각이 없어 계산하지 못한 자리는 꺼내지 않는다. 빠진 값을 해명하지 말고 계산된 근거를 더 깊이 푼다.',
  7: `${RULES_KO[7]} '후보'·'보류' 같은 내부 표현은 본문에 옮기지 않고, 근거가 있는 기운의 쓰임을 말한다.`,
});
const MASTER_RULES_EN = Object.freeze({
  4: '- Put the evidence right after the interpretation it supports, as one plain sentence. Do not bring up placements that could not be calculated, and do not explain what is missing; go deeper into the calculated evidence instead.',
  7: `${RULES_EN[7]} Never copy internal words such as "candidate" or "pending" into the reading; describe how the supported element works.`,
});
const MASTER_LINES_KO = [
  '- 이 분야를 오래 본 전문가가 앞에 앉은 한 사람에게 말하듯 쓴다. 타고난 성향은 근거를 들어 분명하게 말한다. 약점을 짚은 뒤에는 이렇게 하면 도움이 된다고 실제 행동을 바로 잇는다.',
  '- 결과에 "단정하지 않습니다", "참고일 뿐", "가능성일 뿐", "예측하지 않습니다" 같은 해명·면책·유보 문장을 쓰지 않는다. 이용 안내는 상담 전 화면에서 이미 했다.',
  '- 사망·질병 예언, 의료·법률·투자 지시, 합격·수익 보장은 해명 없이 아예 쓰지 않는다.',
  '- 목소리는 확신에 차고 신비롭다. 신비로움은 이 사람의 명식·별·카드에서 끌어온 그림 한 장면에서 나온다. 그 그림의 뜻을 바로 쉬운 말로 이어, 모든 문장을 한 번에 알아듣게 한다.',
  '- 질문의 핵심을 깊게 풀고, 장과 문단마다 새 근거나 새 장면을 보탠다. 같은 뜻의 해석과 조언은 가장 어울리는 자리에 한 번만 둔다.',
];
const MASTER_LINES_EN = [
  '- Write as a long-practised specialist speaking to the one person in front of you. State innate temperament plainly, with its evidence. After naming a weakness, go straight on to what helps: one real action.',
  '- Do not write disclaimers or hedges in the result ("this is only for reference", "it is just a possibility", "this does not predict"). That notice was already given before the reading.',
  '- Never foretell death or illness, give medical, legal or investment directives, or guarantee exam results or income. Leave these out without explaining why.',
  '- Speak with certainty and a quiet sense of mystery. The mystery comes from one image drawn from this person\'s own chart, stars or cards; say what the image means in plain words right away, so every sentence is clear at first reading.',
  '- Go deep on the heart of the question, and let each section and paragraph add new evidence or a new scene. Give each interpretation and each piece of advice once, where it fits best.',
];

// answer-voice-v7·v8: 어느 쪽인지 정하지 않는 답을 막고, 해서는 안 되는 조언을 줄로 박는다. 결과에 안내·면책 문장을 쓰게 하는 줄이 아니다.
// v5·v6 의 줄은 한 글자도 바꾸지 않고 MASTER_LINES 뒤에만 붙인다. 문장으로 새어 나온 회피 표현은 lib/consultation/hedge-scrub.mjs 가 지운다.
const DIRECT_LINES_KO = [
  '- 묻는 말에는 한쪽으로 답한다. "좋을 수도 있고 나쁠 수도 있다", "노력하기에 달렸다", "사람마다 다르다"처럼 어느 쪽인지 정하지 않는 문장은 쓰지 않는다. 근거가 갈리면 더 무거운 쪽을 답으로 삼고, 답이 달라지는 조건 하나를 이름 붙여 말한다.',
  '- 아래 네 줄은 질문이나 근거에 그 주제가 나올 때만 따른다. 나오지 않으면 그 주제를 먼저 꺼내지 않는다.',
  '- 폭력·협박·통제·스토킹이 보이는 관계에서는 화해나 재회 방법보다 질문자의 안전을 지키는 행동을 먼저 말한다. 차단했거나 거절한 상대에게 연락하거나 찾아가라고 권하지 않는다.',
  '- 상대의 계정·휴대폰·메신저를 몰래 열어 보거나 위치를 추적해 확인하라고 권하지 않는다.',
  '- 부동산은 특정 지역·단지의 시세나 계약 결과를 단정하지 않는다. 움직이기 좋은 때와 살펴볼 조건을 말하고, 대출·등기·권리관계·세금은 계약 전에 공인중개사·법무사 같은 전문가에게 확인하는 일을 준비 행동으로 권한다.',
  '- 자녀·수험생을 깎아내리거나 다른 아이와 비교하지 않는다. 그 아이의 강점과 그에 맞는 공부·생활 방식을 먼저 말한다.',
];
const DIRECT_LINES_EN = [
  '- Answer the question one way. Do not write sentences that settle on neither side ("it could be good or bad", "it depends on your effort", "it differs from person to person"). When the evidence is split, take the heavier side as the answer and name the one condition that would change it.',
  '- Follow the next four lines only when the question or the evidence raises that topic. Otherwise do not bring the topic up.',
  '- Where a relationship shows violence, threats, control or stalking, speak first of what keeps the client safe, before any way to reconcile or reunite. Never advise contacting or visiting someone who has blocked or refused the client.',
  '- Never advise secretly opening another person\'s accounts, phone or messages, or tracking their location.',
  '- For property, never assert the price of a particular area or building or how a contract will turn out. Say when it is a good time to move and which conditions to check, and recommend, as a step to prepare, confirming loans, registration, title and taxes with a licensed agent or legal professional before signing.',
  '- Never belittle a child or an exam candidate or compare them with other children. Speak first of that child\'s strengths and the way of studying and living that fits them.',
];

// answer-voice-v6: 첫머리를 "알아봐 주기"로 바꾼다(docs/context/consultation-voice.md 규칙 13). v5 의 나머지 규칙은 그대로 쓴다.
// 함께 붙는 "결론 먼저" 문장은 lib/llm-client.ts 가 호출 직전에 v6 프롬프트에서만 바꾼다(RECOGNITION_SETTLEMENTS).
// 체계마다 알아볼 것이 다르다: natal 은 타고난 성향, tarot 는 지금 취하고 있는 태도, oracle(룬·주역·이파·지오맨시·이집트·홍차)은 판이 말하는 국면.
const TAROT_SERVICES = new Set(['tarot-oracle', 'love-tarot', 'mindscan']);
/** @returns {'natal'|'tarot'|'oracle'} */
export function recognitionReading({ reading, service, scope, domains = [] } = {}) {
  if (['natal', 'tarot', 'oracle'].includes(reading)) return reading;
  if (domains.length) return domains.every((domain) => domain === 'tarot') ? 'tarot' : 'natal';
  if (TAROT_SERVICES.has(service)) return 'tarot';
  return (scope || CONSULTATION_SERVICE_SCOPES[service]) === 'symbolic' ? 'oracle' : 'natal';
}
const NO_GREETING_KO = '인사·자기소개·읽는 법·계산 원리·용어 설명으로 시작하지 않는다. 이 프롬프트의 다른 줄이 결론이나 답부터 쓰라고 해도 상담을 여는 자리에서는 이 순서를 따른다.';
const NO_GREETING_EN = 'Do not open with greetings, self-introductions, how-to-read notes, calculation principles or glossary. Where another line in this prompt asks for the conclusion or answer first, keep this order in the opening of the consultation.';
const RECOGNITION_KO = Object.freeze({
  natal: {
    open: `- 상담의 첫 문단은 이 사람을 알아보는 말로 시작하고 바로 이어 질문에 답한다. 질문이 넓으면(전체 운·총운) 지금 가장 두드러진 흐름 하나로 답한다. ${NO_GREETING_KO}`,
    tense: '- 고객이 말하지 않은 직업·연애 상태·가족사·상대의 감정·지나간 사건을 만들지 않는다. 타고난 성향에서 나오는 버릇과 마음은 현재형으로 분명히 말한다. 지금 처한 사정을 예로 들 때만 "만약 ~하고 있다면" 같은 조건형을 쓴다.',
    lines: [
      '- 첫 장은 여섯 걸음을 소제목 없이 한 흐름으로 잇는다: 이 사람이 실제로 보이는 생활 장면 → 남들이 오해하는 점 → 그때 속으로 지키려던 마음 → 그 성향의 장점 → 같은 뿌리에서 나온 약점과 바로 할 수 있는 도움 행동 → 이번 질문의 답. 첫 한두 문단 안에 여섯 걸음을 마치고, 남은 분량은 근거와 새 장면으로 깊게 쓴다.',
      '- 알아보는 말은 모두 제공된 성향 근거에서 끌어온다. 다른 사람의 명반에 넣어도 맞는 말("겉은 강하지만 속은 여리다")은 쓰지 않는다.',
      '- 짧은 답은 두세 문장 안에 알아보고 답한다. 뒤 장은 그 주제에 맞는 다른 성향 하나에서 시작하고 첫 장의 공감을 되풀이하지 않는다. 첫 장 뒤에서 질문의 답만 맡은 장이나 칸은 답부터 쓴다.',
    ],
  },
  tarot: {
    open: `- 상담의 첫 문단은 카드가 비추는 지금의 태도를 알아보는 말로 시작하고 바로 이어 질문에 답한다. ${NO_GREETING_KO}`,
    tense: '- 고객이 말하지 않은 직업·연애 상태·가족사·상대의 감정·지나간 사건을 만들지 않는다. 카드가 비추는 지금의 태도와 마음은 현재형으로 분명히 말하고, 타고난 성격이라고 부르지 않는다. 사정을 예로 들 때만 "만약 ~하고 있다면" 같은 조건형을 쓴다.',
    lines: [
      '- 여는 부분은 여섯 걸음을 소제목 없이 한 흐름으로 잇는다: 지금 취하고 있는 태도가 보이는 생활 장면 → 남들이 오해하는 점 → 그 태도로 지키려는 마음 → 그 태도가 힘이 되는 점 → 그 태도의 약한 곳과 바로 할 수 있는 도움 행동 → 이번 질문의 답. 첫 한두 문단 안에 마친다.',
      '- 알아보는 말은 뽑힌 카드의 이름·자리·방향에서 끌어온다. 다른 카드가 나와도 맞는 말은 쓰지 않는다.',
      '- 짧은 답은 두세 문장 안에 알아보고 답한다. 뒤의 카드와 부분은 그 카드가 새로 보여 주는 태도에서 시작하고 앞의 공감을 되풀이하지 않는다. 질문의 답만 맡은 칸은 답부터 쓴다.',
    ],
  },
  oracle: {
    open: `- 상담의 첫 문단은 나온 판이 말하는 국면을 짚고, 그 앞에 선 마음을 한두 문장으로 알아준 뒤 바로 질문에 답한다. ${NO_GREETING_KO}`,
    tense: '- 고객이 말하지 않은 직업·연애 상태·가족사·상대의 감정·지나간 사건을 만들지 않는다. 판이 말하는 국면은 현재형으로 분명히 말하고, 판으로 타고난 성격을 말하지 않는다. 사정을 예로 들 때만 "만약 ~하고 있다면" 같은 조건형을 쓴다.',
    lines: [
      '- 여는 부분은 소제목 없이 한 흐름으로 잇는다: 판이 말하는 국면 → 그 앞에 선 사람의 마음(한두 문장) → 이번 질문의 답 → 그 국면에서 힘이 되는 점 → 조심할 곳과 바로 할 수 있는 도움 행동.',
      '- 국면은 실제로 나온 괘·글자·무늬의 이름과 자리에서 끌어온다. 다른 판이 나와도 맞는 말은 쓰지 않는다.',
      '- 짧은 답은 두세 문장 안에 국면과 답을 말한다. 뒤의 부분은 새 근거에서 시작하고 앞의 공감을 되풀이하지 않는다.',
    ],
  },
});
const RECOGNITION_EN = Object.freeze({
  natal: {
    open: `- Open the first paragraph of the consultation by recognising this person, then answer their question straight away. For a broad question (overall fortune), answer with the single most prominent current flow. ${NO_GREETING_EN}`,
    tense: '- Never invent the client\'s job, relationship status, family history, past events or another person\'s feelings. State the habits and inner motives that come from innate temperament plainly, in the present tense. Use a conditional ("if you are now...") only when giving an example of current circumstances.',
    lines: [
      '- The first chapter runs six steps as one flow, without subheadings: an everyday scene this person really shows → what others misread about it → what they were protecting inside → the strength of that trait → the weakness from the same root and one helpful thing to do now → the answer to this question. Finish the six steps within the first one or two paragraphs, then go deeper with evidence and new scenes.',
      '- Draw every word of recognition from the supplied temperament evidence. Do not write lines that would fit anyone\'s chart ("strong outside, soft inside").',
      '- In a short answer, recognise and answer within two or three sentences. Later chapters each open with a different trait that fits their topic and never repeat the first chapter\'s empathy. A later chapter or field that only carries the answer starts with the answer.',
    ],
  },
  tarot: {
    open: `- Open the first paragraph of the consultation by recognising the stance the cards show right now, then answer the question straight away. ${NO_GREETING_EN}`,
    tense: '- Never invent the client\'s job, relationship status, family history, past events or another person\'s feelings. State the present stance and feelings the cards show plainly, in the present tense, and never call them inborn character. Use a conditional ("if you are now...") only when giving an example of circumstances.',
    lines: [
      '- The opening runs six steps as one flow, without subheadings: an everyday scene of the stance being taken now → what others misread about it → what that stance is protecting → where it helps → where it is weak and one helpful thing to do now → the answer to this question. Finish within the first one or two paragraphs.',
      '- Draw every word of recognition from the name, position and orientation of the drawn cards. Do not write lines that would fit any other card.',
      '- In a short answer, recognise and answer within two or three sentences. Each later card or part opens with the stance that card newly shows and never repeats the earlier empathy. A field that only carries the answer starts with the answer.',
    ],
  },
  oracle: {
    open: `- Open the first paragraph by naming the situation the cast shows, acknowledge in one or two sentences the feeling of standing before it, then answer the question straight away. ${NO_GREETING_EN}`,
    tense: '- Never invent the client\'s job, relationship status, family history, past events or another person\'s feelings. State the situation the cast shows plainly, in the present tense, and never read inborn character from the cast. Use a conditional ("if you are now...") only when giving an example of circumstances.',
    lines: [
      '- The opening is one flow, without subheadings: the situation the cast shows → the feeling of the person standing before it (one or two sentences) → the answer to this question → what helps in this situation → where to be careful and one helpful thing to do now.',
      '- Draw the situation from the name and place of the actual sign, letter or pattern. Do not write lines that would fit any other cast.',
      '- In a short answer, give the situation and the answer within two or three sentences. Later parts open with new evidence and never repeat the earlier empathy.',
    ],
  },
});
/** v6 에서만 규칙 줄을 바꾼다. 자리(index)는 RULES_KO/RULES_EN 과 MASTER_LINES 의 순서다. */
function applyRecognition(rules, korean, options) {
  const reading = recognitionReading(options);
  const text = (korean ? RECOGNITION_KO : RECOGNITION_EN)[reading];
  rules[0] = korean ? RECOGNITION_VOICE_MARKS.ko : RECOGNITION_VOICE_MARKS.en;
  rules[2] = text.open;
  rules[3] = rules[3].replace('답 다음에는 그 명반', '본문에서는 그 명반').replace('After the answer, show', 'In the body, show');
  if (reading !== 'natal') rules[3] = rules[3].replace('같은 성향이', '같은 태도가');
  rules[5] = text.tense;
  const at = RULES_KO.length; // MASTER_LINES 의 첫 줄
  rules[at] = rules[at].replace('이렇게 하면 도움이 된다고 실제 행동을 바로 잇는다.', "실제 행동을 바로 잇는다. '이렇게 하면 도움이 돼요' 같은 이음말은 되풀이하지 않는다.");
  if (reading !== 'natal') {
    rules[at] = rules[at].replace('타고난 성향은', reading === 'tarot' ? '카드가 비추는 태도는' : '판이 말하는 국면은')
      .replace('State innate temperament plainly', reading === 'tarot' ? 'State the stance the cards show plainly' : 'State the situation the cast shows plainly');
  }
  rules.splice(3, 0, ...text.lines);
  return rules;
}

function lensLines(key, korean, contextual) {
  const [name, empathy, scene, action] = LENSES[key][korean ? 'ko' : 'en'];
  return korean ? [
    `[조언 렌즈 — ${name}]`,
    `- 공감: ${empathy}.`,
    `- 장면: ${scene}.`,
    `- 행동 제안: ${contextual ? ADVICE_KO[key] : action}.`,
    '- 같은 사실이면 어느 상담자든 결론과 확실성은 같다. 달라지는 것은 공감 지점·장면·행동 제안이다.',
  ] : [
    `[Advice lens — ${name}]`,
    `- Empathy: ${empathy}.`,
    `- Scenes: ${scene}.`,
    `- Actions: ${action}.`,
    '- With the same facts every advisor reaches the same conclusion and certainty. Only the empathy, scenes and suggested actions differ.',
  ];
}

/**
 * @param {string|null} version selectAnswerVoice/resolveAnswerVoice 결과
 * @param {{ master?: string, locale?: string, domains?: string[], service?: string, scope?: string, reading?: 'natal'|'tarot'|'oracle' }} options reading 은 v6 만 본다. 안 주면 domains·service 로 정한다.
 * @returns {string} OFF 면 ''
 */
export function answerVoiceBlock(version, { master = 'neutral', locale = 'ko', service, scope, domains = [], reading } = {}) {
  if (!SUPPORTED_VERSIONS.includes(version)) return '';
  const korean = isKorean(locale);
  const contextual = korean && isChartReadingVoice(version);
  const rules = [...(korean ? RULES_KO : RULES_EN)];
  if (contextual) rules[3] = CONTEXT_RULE_KO;
  if (isMasterVoice(version)) {
    for (const [index, line] of Object.entries(korean ? MASTER_RULES_KO : MASTER_RULES_EN)) rules[index] = line;
    rules.push(...(korean ? MASTER_LINES_KO : MASTER_LINES_EN));
  }
  if (isDirectVoice(version)) rules.push(...(korean ? DIRECT_LINES_KO : DIRECT_LINES_EN));
  // v8 의 첫 줄은 v6 표식 그대로다. lib/llm-client.ts 가 그 표식이 든 프롬프트에서만 "결론 먼저" 문장을 고친다.
  if (isRecognitionVoice(version)) applyRecognition(rules, korean, { reading, service, scope, domains });
  else if (version !== LEGACY_ANSWER_VOICE_VERSION) rules[0] = rules[0].replace(LEGACY_ANSWER_VOICE_VERSION, version);
  const lens = lensLines(answerLensKey(master), korean, contextual);
  if (isRecognitionVoice(version)) lens[1] = lens[1].replace('- 공감: ', '- 공감(알아보는 말 뒤에): ').replace('- Empathy: ', '- Empathy (after the recognition): ');
  const block=[...rules, ...lens].join('\n');
  if(version===LEGACY_ANSWER_VOICE_VERSION)return block;
  const purpose=scope || (service ? undefined : ['yeoni','yeoniLove','hanbi','hanbiLove'].includes(master)?'relationship':master==='neo'?'strategy':'life');
  const editorial = consultationLifeEditorial({service,scope:purpose,locale,plainReading:version !== LIFE_ANSWER_VOICE_VERSION,masterVoice:isMasterVoice(version)});
  const guide = isChartReadingVoice(version) ? chartReadingGuide(domains) : '';
  return [block, editorial, guide].filter(Boolean).join('\n\n');
}

/** base 뒤에 블록을 붙인다. OFF 면 base 그대로. */
export function appendAnswerVoice(base, version, options) {
  const block = answerVoiceBlock(version, options);
  return appendQuestionFit(block ? `${base}\n\n${block}` : base, options);
}
