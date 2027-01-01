// 대표 상담(인생의 책·인생 총운·연애 비책·신년운세)의 "마스터 직접 상담" 공용 부품(2026-12-16, 정본 docs/context/consultation-voice.md).
//
// 사주 전문가 상담 3판(saju-ai-counsel.js)의 명식 근거와 이음말을 그대로 쓰고, 상품마다 다른 것(말끝·JSON 필드)만 받는다.
// 🔴 새 기록이 각 상품의 새 판을 저장할 때만 부른다. 옛 판으로 시작한 기록은 이 파일을 모른다.
// 🔴 거부하거나 다시 부르지 않는다(규칙 17). 같은 입력이면 같은 출력이다.
import { createHedgeScrubber } from '../../lib/consultation/hedge-scrub.mjs';
import { normalizeActionPlan } from '../../lib/consultation/action-plan.mjs';
import { unquoteHelp } from '../../lib/consultation/weakness-help.mjs';
import { INTERNAL_WORDS, buildSajuCounselFacts, counselHelpPhrases, joinHelp } from './saju-ai-counsel.js';
import { consumerPillars, selectSajuAuthority } from './saju-authority-consumer.js';
import { buildSajuTemperamentProfile } from './saju-temperament.js';
import { buildSajuTraitProfile } from './trait-profile/saju.js';
import { DAY_MASTER_KB } from './trait-profile/saju-kb.js';

/** 새 판을 새로 고르는 것만 끈다(되돌리기). 이미 새 판으로 시작한 기록은 그대로 끝난다. */
export const signatureCounselOn = (env) => env?.SIGNATURE_COUNSEL_ENABLED !== 'false';

/** 네 상품이 함께 쓰는 글쓰기 약속. 말투와 화자는 각 상품의 페르소나가 정한다. */
export const SIGNATURE_WRITING_LINES = Object.freeze([
  '타고난 성향을 먼저, 분명하게 말합니다. 확신에 차 있고 신비로운 목소리입니다. 신비로움은 이 명식의 글자에서 끌어온 그림 한 장면에서 나오고, 바로 다음 문장에서 그 뜻을 누구나 아는 쉬운 말로 풉니다.',
  '약점이나 조심할 점을 짚으면 바로 뒤에 "이렇게 하면 도움이 된다"는 말로 잇고, 언제 무엇을 할지 실제 행동을 이어 말합니다.',
  '같은 해석, 같은 조언, 같은 그림은 상담 전체에서 가장 어울리는 자리에 한 번만 씁니다. 문단마다 새 근거나 새 장면이 하나씩 있습니다.',
  '십성·오행·강약·격국·대운·세운은 [명식 풀이 근거]에 적힌 값만 씁니다. 대운은 간지와 나이로, 해는 "2026년 병오년"처럼 연도와 간지로 부릅니다. 적히지 않은 시기와 사건은 꺼내지 않습니다. 일간은 처음에 한 번 "태양의 기운을 타고났다"처럼 자연의 모습으로 풀고, 십성은 이름을 처음 부를 때 쉬운 뜻을 바로 붙입니다.',
  '"단정하지 않습니다", "참고일 뿐입니다", "가능성이 있습니다" 같은 해명과 유보 문장, 그리고 후보·보류·판정·근거 부족·출생 시각 미상 같은 작업 용어는 본문에 쓰지 않습니다. 근거가 없는 이야기는 설명 없이 건너뜁니다.',
  '죽음이나 병을 예언하지 않고, 의료·법률·투자 결정을 지시하지 않고, 합격·수익·결혼을 보장하지 않습니다. 이 네 가지는 해명하지 말고 아예 꺼내지 않습니다.',
  '손님이 말하지 않은 직업·연애 상태·가족 이야기·상대의 마음은 지어내지 않습니다. 점수와 등급 이름은 쓰지 않습니다.',
]);

const POSITIONS = ['year', 'month', 'day', 'hour'];
/** 간지 문자열(한글·한자)을 공통 명식 모양으로 바꾼다. 읽을 수 없는 기둥은 뺀다. */
function pillarRows(pillars = {}) {
  return POSITIONS.flatMap((position) => {
    const value = pillars[position];
    const text = typeof value === 'string' ? value.trim() : value ? `${value.stem || ''}${value.branch || ''}` : '';
    if (text.length < 2) return [];
    const row = { position, stem: text[0], branch: text[1] };
    try { consumerPillars([row]); return [row]; } catch { return []; }
  });
}

const FAMILY_MEANING = Object.freeze({ 비겁: '나와 같은 힘', 식상: '표현하고 만드는 힘', 재성: '챙기고 굴리는 힘', 관성: '책임과 기준의 힘', 인성: '배우고 받아들이는 힘' });
const andWord = (word) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '과' : '와');

/**
 * 타고난 성향을 여는 줄: 일간의 대표 성향 하나, 많거나 숨은 십성 무리, 함께 있는 두 마음. 원고는 trait-profile/saju-kb.js 그대로다.
 * 승인 판정과 맞서는 말은 싣지 않는다. 태어난 시각을 모르면 '겉에 없다'는 말이 시주 하나로 뒤집히므로 그 줄을 뺀다.
 * 실패하면 빈 배열이라 이 줄만 빠진다(상담은 나간다).
 */
function innateTraitLines(rows, strength, seed = '') {
  try {
    const isStrong = strength === '신강' ? true : strength === '신약' ? false : null;
    const hourKnown = rows.some((row) => row.position === 'hour');
    const temperament = buildSajuTemperamentProfile({ pillars: Object.fromEntries(rows.map((row) => [row.position, row.stem + row.branch])), power: { isStrong }, timeUnknown: !hourKnown });
    const profile = buildSajuTraitProfile(temperament, { seed });
    if (!profile) return [];
    const told = ({ keywords, light, shadow, scenes }) => [
      `결은 ${keywords.join('·')}`,
      // 신약에는 "혼자 버티기보다 받쳐 주는 기운과 함께할 때 힘이 난다"가 이미 실린다.
      `장점은 ${light.filter((word) => isStrong !== false || word !== '스스로 버티는 힘').join(', ')}`,
      `약점은 ${shadow.join(', ')}`, `드러나는 때: ${scenes.join(' / ')}`].join('. ');
    return [
      ...profile.facts.flatMap((fact) => {
        const [, kind, name, state] = fact.key.split('.');
        if (kind === 'dayMaster') return [`- 가장 먼저 짚을 성향: ${fact.label}, ${DAY_MASTER_KB[name].symbol}. ${told(fact)}`];
        if (kind !== 'tenGodFamily' || (!hourKnown && (state === 'absent' || state === 'latent'))) return [];
        // 비겁이 없는 신강은 '자기 확신이 흔들리기 쉬움' 원고와 맞서므로 건너뛴다.
        if (name === '비겁' && state === 'absent' && isStrong) return [];
        const family = temperament.families.find((row) => row.family === name);
        const place = { developed: `겉에 ${family.visible}자리로 많다${family.monthMain ? ', 태어난 달의 주인' : ''}`, monthMain: `겉에 ${family.visible}자리, 태어난 달의 주인`,
          latent: '겉에 없고 지지 속에 숨어 있다', absent: '겉에도 속에도 없다' }[state];
        return [`- ${name}(${FAMILY_MEANING[name]}) — ${place}: ${told(fact)}`];
      }),
      // 원고의 '…로 확인한다'는 풀이하는 쪽에 주는 말이라 손님 말로 쓰는 줄에서는 뺀다.
      ...profile.tensions.map((row) => `- 함께 있는 두 마음(${row.a}${andWord(row.a)} ${row.b}): ${row.synthesis.split(/(?<=\.)\s+/u).filter((line) => !/확인한다\.$/u.test(line)).join(' ')}`),
    ];
  } catch {
    return [];
  }
}

/**
 * 프롬프트에 싣는 명식 풀이 근거. 이미 계산된 네 기둥·대운·올해만 받고 새 달력 계산은 하지 않는다.
 * 겉에 드러난 십성의 성향은 센 것부터 모두 싣는다. 앞 판이 [사주 성향 해석 근거]로 싣던 줄이 새 판에서 줄지 않게 한다.
 * @param {{ pillars: object, authority?: object|null, majorLuck?: object|null, readingYear?: number, yearCount?: number, innate?: boolean, seed?: string }} input
 *   authority 는 기록에 고정한 승인 판정(sajuAuthority). 없으면 같은 기둥으로 같은 판정을 조회한다.
 *   innate 는 타고난 성향을 여는 장에만 준다(innateTraitLines). seed 는 상품마다 다른 장면을 고르는 고정 문자열이다.
 * @returns {{ lines: string[], helps: string[], current: object|null, year: number }}
 */
export function buildSignatureFacts({ pillars, authority = null, majorLuck = null, readingYear = 0, yearCount = 2, innate = false, seed = '' } = {}) {
  const rows = pillarRows(pillars);
  if (!rows.some((row) => row.position === 'day') || !rows.some((row) => row.position === 'month')) return { lines: [], helps: [], current: null, year: 0 };
  const pinned = authority || selectSajuAuthority(consumerPillars(rows), { enabled: true });
  const analysis = pinned?.analysis || {};
  const daewun = (Array.isArray(majorLuck?.cycles) ? majorLuck.cycles : []).filter((row) => row?.pillar)
    .map((row) => ({ age: row.startAge, startYear: row.startYear, endYear: row.endYear, gan: row.pillar[0], zhi: row.pillar[1] }));
  const { lines, helps, current, year } = buildSajuCounselFacts({
    factSnapshot: {
      pillars: pinned.pillars,
      dayMaster: { strength: analysis.dayMaster?.strength },
      // 태어난 시각을 모르면 승인 판정은 격국을 정하지 않는다(pending). 정하지 않은 이름은 싣지 않는다.
      majorStructures: { gyeokguk: analysis.gyeokgukAnalysis?.status === 'pending' ? null : analysis.gyeokgukAnalysis, yongshin: analysis.yongshinAnalysis },
    },
    sajuResult: { engineContext: { quantumMyeongli: { daewun, currentAge: Number(majorLuck?.currentAgeKoreanStyle) || 0 } } },
    readingYear, yearCount, everyTrait: true,
  });
  const opening = innate ? innateTraitLines(rows, analysis.dayMaster?.strength, seed) : [];
  const at = lines.findIndex((line) => /의 성향\(/u.test(line));
  return { lines: opening.length ? [...lines.slice(0, at), ...opening, ...lines.slice(at)] : lines, helps, current, year };
}
export const signatureFactsBlock = (facts, title = '명식 풀이 근거') => (facts?.lines?.length
  ? [`[${title}] 여기에 적힌 값만 씁니다.`, ...facts.lines].join('\n') : '');

const WORK_KEY = /^(?:sajuAuthority|approvedSaju|usefulGod|unfavorableGod|usefulElement|unfavorableElement|용신|판정규칙|불확실 요소|promptRules|interpretationRules|limitation|status|calculationVersion|natalAnalysisId|judgmentReason|judgmentReasonNeo|analysisBasis)$/u;
const WORK_TEXT = /후보|보류|미확정|미평가|미산출|확정하|확정도|단정하|추가 판정|not-evaluated|pending|억부|확인 범위/u;
/** 계산 JSON 에서 작업 용어가 든 키와 문장을 뺀다. 명식 값은 [명식 풀이 근거]가 손님 말로 싣는다. */
export function pruneCounselData(value) {
  if (typeof value === 'string') return WORK_TEXT.test(value) ? undefined : value;
  if (Array.isArray(value)) return value.map(pruneCounselData).filter((item) => item !== undefined);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (WORK_KEY.test(key)) continue;
    const next = pruneCounselData(item);
    if (next !== undefined && next !== null && next !== '' && !(typeof next === 'object' && !Object.keys(next).length)) out[key] = next;
  }
  return out;
}

const REGISTERS = Object.freeze({ haeyo: '돼요', haera: '된다', hapnida: '됩니다' });
// 전문가 상담의 이음말은 장 번호에 맞춘 것이라 때를 말하는 것이 섞여 있다('올해는', '이번 달에는'). 여기서는 조각 순서로 고르므로
// 어느 장에 놓여도 맞는 말만 쓴다. '이렇게 …면 도움이' 꼴이어야 도움 말로 알아본다(lib/consultation/weakness-help.mjs).
const HELP_LEADS = Object.freeze(['이렇게 하면', '그 자리는 이렇게 풀면', '이럴 때는 이렇게 하면', '그럴수록 이렇게 하면', '먼저 이렇게 해 보면',
  '같은 자리에 걸릴 때는 이렇게 하면', '생활에서는 이렇게 하면', '앞으로는 이렇게 하면', '그런 순간에는 이렇게 하면', '작은 것부터 이렇게 바꾸면']);
const WORK_SENTENCES = [['work-term', /판정(?:을|은|이)?\s*보류|미확정|미평가|추가\s*판정이\s*필요|출생\s*시(?:각|간)(?:을|이|은)?\s*(?:모르|없|미상)|(?:pending|not-evaluated)/u]];
const HEADING_ONLY = /^\s*(?:\*\*[^*\n]+\*\*|#{1,6}\s[^\n]+)\s*$/u;

/**
 * 생성한 글 한 조각을 결정적으로 다듬는다: 작업 용어 → 면책·유보 문장 → 약점 뒤 도움.
 * @param {{ register?: 'haeyo'|'haera'|'hapnida', helps?: string[], no?: number, fallbacks?: string[] }} options no 는 조각의 순서다. 조각마다 다른 이음말을 고르게 한다.
 * fallbacks 는 본문에 도움 말이 없을 때 넣는 처방이다. 주제가 정해진 상담(연애 등)은 그 주제의 처방을 준다.
 */
export function createSignatureFinisher({ register = 'haeyo', helps = [], no = 0, fallbacks } = {}) {
  const ending = REGISTERS[register] || REGISTERS.haeyo;
  const base = counselHelpPhrases(`도움이 ${ending}.`, HELP_LEADS);
  const phrases = Array.isArray(fallbacks) && fallbacks.length ? Object.freeze({ ...base, fallbacks }) : base;
  // 성향 사전의 조절법은 성향을 말하는 첫 조각에만 어울린다. 나머지 조각은 어느 자리에나 맞는 생활 처방을 순서를 돌려 쓴다.
  const general = phrases.fallbacks;
  const turn = no % general.length;
  const rotated = [...(no === 0 ? helps : []), ...general.slice(turn), ...general.slice(0, turn)];
  const scrubber = createHedgeScrubber({
    safety: { medical: 'once', legal: 'once', investment: 'drop', gambling: 'drop', death: 'drop', exam: 'drop', child: 'drop' },
    extraPatterns: WORK_SENTENCES,
  });
  const used = new Set();
  const words = (value) => INTERNAL_WORDS.reduce((text, [from, to]) => text.replace(from, to), unquoteHelp(String(value ?? ''), ending));
  const paragraphs = (value) => words(value).replace(/\r\n/g, '\n').split(/\n[ \t]*\n+/u).map((row) => row.trim()).filter(Boolean);
  const help = (rows, chapterNo) => {
    const at = rows.map((row, index) => (HEADING_ONLY.test(row) ? -1 : index)).filter((index) => index >= 0);
    const joined = joinHelp(at.map((index) => rows[index]), { no: chapterNo, helps: rotated, used, phrases });
    const out = [...rows];
    at.forEach((index, order) => { out[index] = joined[order]; });
    return out;
  };
  return {
    /** 여러 문단 본문. advice 를 함께 주면 약점 뒤 도움을 본문 안에서 찾고, 없을 때만 넣는다. */
    body: (value, { chapterNo = no, withHelp = true } = {}) => {
      const rows = scrubber.scrubList(paragraphs(value)).items;
      return (withHelp ? help(rows, chapterNo) : rows).join('\n\n');
    },
    /** 한 줄 필드. 전부 유보 문장이면 빈 문자열이 된다. */
    line: (value) => scrubber.scrubList(paragraphs(value)).items.join(' '),
    list: (values) => (Array.isArray(values) ? values : []).map((value) => words(value).trim()).filter(Boolean)
      .map((value) => scrubber.scrub(value).text.trim()).filter(Boolean),
  };
}

/** 실천표 행. 모델이 준 행을 먼저 쓰고, 모자라면 fallback 행으로 채운다. 하나도 없으면 빈 배열. */
export function signaturePracticeRows(rows, fallback = [], { min = 3, max = 6 } = {}) {
  const tidy = (list) => normalizeActionPlan({ actionPlan: (Array.isArray(list) ? list : []).map((row) => ({
    period: row?.period, action: String(row?.action ?? '').replace(/\*\*/g, ''), why: String(row?.why ?? '').replace(/\*\*/g, ''),
  })) }).actionPlan;
  const picked = tidy(rows).slice(0, max);
  for (const row of tidy(fallback)) {
    if (picked.length >= min) break;
    if (!picked.some((item) => item.action === row.action || item.period === row.period)) picked.push(row);
  }
  return picked;
}
