// 인생의 책·인생 총운 "마스터 직접 상담" 판(구성 4, 2026-12-16, 정본 docs/context/consultation-voice.md).
//
// 새 기록만 llmMeta.plan 의 planVersion 4 로 시작한다. 1~3판으로 시작한 기록은 life-book-ai.js 의 지시문 그대로 끝난다.
// 장 제목·장 수(10장 + 깊은 판독 4 + 표지)·조각 수·분량 목표는 앞 판과 같다. 바뀌는 것은 말하는 방식과 근거의 표기,
// 그리고 표지 조각이 함께 쓰는 실천표(reportJson.actionPlan)다.
import { SIGNATURE_WRITING_LINES, createSignatureFinisher, pruneCounselData, signatureFactsBlock, signaturePracticeRows } from './signature-counsel.js';
import { expertSubchapterPromptLines } from './expert-subchapter-prompt.js';
import { SAJU_AUTHORITY_COUNSEL_RULES } from './saju-authority-consumer.js';

export const LIFE_BOOK_COUNSEL_PLAN_VERSION = 4;
export const isLifeBookCounselPlan = (section) => Number(section?.planVersion) >= LIFE_BOOK_COUNSEL_PLAN_VERSION;

export function lifeBookCounselSystemPrompt(consultationType = 'lifeBook') {
  const fortune = consultationType === 'lifeFortune';
  return [
    fortune
      ? '당신은 평생 사주를 풀어 온 명리 전문가입니다. 손님 한 사람의 명식을 이미 다 읽었고, 지금부터 그 사람의 인생 총운을 마주 앉아 말해 줍니다.'
      : '당신은 평생 사주를 풀어 온 명리 전문가이자 이야기꾼입니다. 손님 한 사람의 명식을 이미 다 읽었고, 그 인생을 한 권의 책처럼 곁에서 읽어 줍니다.',
    '처음부터 끝까지 다정한 해요체 존댓말로 씁니다.',
    ...SIGNATURE_WRITING_LINES,
    fortune
      ? '인생 총운은 서사보다 진단입니다. 문단마다 명식의 글자 하나를 짚고, 그 힘이 살아나는 조건과 지나칠 때의 모습을 함께 말합니다.'
      : '인생의 책은 읽는 경험이 선물입니다. 명식의 근거를 각주처럼 늘어놓지 말고 이야기 속 문장으로 녹입니다.',
    '몸 이야기는 잠과 쉼, 먹는 시간, 일의 양 같은 생활 리듬만 다룹니다. 오행이 많거나 적다는 것을 몸의 병이나 수입과 잇지 않습니다.',
    '명리 용어는 처음 나올 때 쉬운 말로 한 번 풉니다. 결과가 만들어진 방식이나 화면, 파일 이야기는 쓰지 않습니다.',
  ].join('\n');
}

const BOOK_GUIDES = Object.freeze([
  ['손님이 어떤 사람인지부터 말해요. 일간과 태어난 달이 만드는 풍경 하나를 보여 주고, 무엇을 원하고 어떻게 고르는 사람인지 풀어요. 이어서 "맞아, 내가 이래" 하고 알아볼 생활 장면 둘을 들고, 그 힘이 지나칠 때의 모습과 다루는 방법을 말해요.', '타고난 그릇만 봅니다. 일, 사랑, 돈, 시기의 이야기는 뒤 장에 맡깁니다.'],
  ['십성이 서로 돕고 부딪치는 모습으로 마음이 움직이는 순서를 풀어요. 서운할 때, 지칠 때, 혼자 있을 때의 모습을 장면으로 보여 주고 마음이 돌아오는 길을 알려 줘요.', '마음이 안에서 움직이는 방식만 봅니다.'],
  ['말과 솜씨의 별, 재물의 별, 책임의 별이 어디에 놓였는지로 재능이 살아나는 자리와 힘이 새는 자리를 나눠 말해요. 자리를 고를 때 물어볼 질문 두 가지를 남겨요.', '밖으로 쓰이는 힘만 봅니다.'],
  ['배우자 자리인 일지와 그 자리의 합·충으로, 어떤 사람에게 마음이 기울고 어디서 거리가 벌어지는지 풀어요. 가까워지는 말 한마디를 실제 문장으로 건네요.', '가까운 한 사람과의 거리만 봅니다.'],
  ['재물의 별과 그 별을 나누는 힘으로 돈이 들어오는 길과 나가는 문을 말해요. 수입과 지출, 약속과 역할로 풀고 금융 상품은 말하지 않아요.', '생활 기반이 들어오고 나가는 리듬만 봅니다.'],
  ['년주와 월주의 뿌리로 가족 안에서 맡기 쉬운 역할과 사람 사이의 경계를 풀어요. 손님이 말하지 않은 가족의 일은 지어내지 않아요.', '가족 안의 역할과 주변 사람과의 경계만 봅니다.'],
  ['태어난 계절과 다섯 기운의 온도를 날씨처럼 그리고, 하루 가운데 힘이 나는 시간과 빠지는 시간을 말해요. 힘이 되는 기운을 하루 생활에서 채우는 방법을 알려 줘요.', '생활 리듬만 봅니다. 병 이름은 쓰지 않습니다.'],
  ['지나온 대운, 지금 대운, 다음 대운을 간지와 나이, 연도로 부르며 인생의 큰 장면을 넘겨요. 각 대운이 타고난 명식에 무엇을 더하는지, 지금 대운에서 무엇을 쌓아야 다음 대운이 편한지 말해요.', '10년 단위로 바뀌는 큰 장면만 봅니다.'],
  ['근거에 적힌 해를 차례로 연도와 간지로 부르며, 해마다 붙잡을 일 하나와 속도를 늦출 일 하나를 말해요. 해마다 이유가 달라야 해요.', '가까운 몇 해의 달라지는 결만 봅니다.'],
  ['이 사람이 오래 쓸 선택 기준 세 가지를 남기고, 1장의 풍경이 앞으로 어떻게 바뀌는지로 책을 닫아요. 앞 장을 요약하지 않아요.', '선택 기준과 마지막 문장만 씁니다.'],
]);
const FORTUNE_GUIDES = Object.freeze([
  ['네 기둥과 일간, 태어난 달, 일간의 힘으로 이 명식의 중심축을 한 장면으로 보여 주고, 무엇을 원하고 어떻게 고르는 사람인지 풀어요.', BOOK_GUIDES[0][1]],
  BOOK_GUIDES[1],
  ['말과 솜씨의 별, 재물의 별, 책임의 별이 놓인 자리로 재능이 일로 바뀌는 길을 풀어요. 맡으면 빛나는 역할과 힘이 새는 역할을 나누고, 자리를 고를 때 물어볼 질문을 남겨요.', BOOK_GUIDES[2][1]],
  BOOK_GUIDES[4], BOOK_GUIDES[3], BOOK_GUIDES[5], BOOK_GUIDES[6], BOOK_GUIDES[7], BOOK_GUIDES[8],
  ['일, 돈, 사람, 생활 가운데 무엇부터 손대면 나머지가 따라오는지 순서를 정해 주고, 갈림길에서 쓸 선택 기준 세 가지를 남겨요. 앞 장을 요약하지 않아요.', '삶을 조율할 순서와 선택 기준만 씁니다.'],
]);
const HALF_FOCUS = Object.freeze({
  a: '이 장은 두 번에 나눠 씁니다. 지금은 앞 반입니다. 명식의 글자가 이 사람의 삶에서 어떻게 드러나는지까지 풉니다. 언제 무엇을 고를지는 뒤 반이 맡습니다.',
  b: '이 장은 두 번에 나눠 씁니다. 지금은 뒤 반입니다. 앞 반의 다음 이야기부터 시작해, 언제 무엇을 고르고 어떻게 해 볼지 풉니다. 앞 반의 문장과 근거 설명은 되풀이하지 않습니다.',
});
const READING_PERSPECTIVES = Object.freeze([
  '일간과 태어난 달이 만나는 자리 하나만 깊게 봅니다. 1장의 장면은 다시 쓰지 않습니다.',
  '계절의 온도와 힘이 되는 기운을 생활에서 채우는 방법만 봅니다.',
  '십성 배치가 사람과 일 앞에서 만드는 습관 하나만 깊게 봅니다.',
  '지금 대운과 올해가 겹치는 자리에서 먼저 고를 일만 봅니다.',
]);

/** 앞 판의 조각 목록(분량·토큰·제목 포함)을 그대로 받아 말하는 방식만 새 판으로 바꾼다. */
export function applyLifeBookCounselPlan(sections, lifeFortune) {
  const guides = lifeFortune ? FORTUNE_GUIDES : BOOK_GUIDES;
  return sections.map((section) => {
    const next = { ...section, planVersion: LIFE_BOOK_COUNSEL_PLAN_VERSION };
    if (section.kind === 'chapter') {
      const [guide, perspective] = guides[section.index] || ['', ''];
      return { ...next, guide, perspective, ...(section.half ? { halfFocus: HALF_FOCUS[section.half], questionOwner: section.index === 0 && section.half === 'b' } : {}) };
    }
    if (section.kind === 'expert') return { ...next, perspective: READING_PERSPECTIVES[section.index] || '' };
    return { ...next, maxOutputTokens: Math.max(4000, Number(section.maxOutputTokens) || 0) };
  });
}

export const LIFE_BOOK_PRACTICE_SCHEMA = Object.freeze([{ period: '', action: '', why: '' }]);
// 근거 블록이 손님 말로 이미 싣는 값. JSON 으로 두 번 보내지 않는다.
const FACT_ROOTS = new Set(['majorLuck', 'yearlyLuck', 'calculationMeta', 'fortuneFacts', 'interpretationPlan', 'strength', 'seasonalBalance', 'yearPillar', 'monthPillar', 'dayPillar', 'hourPillar']);

/** 4판 조각 하나의 지시문. 해요체 본문은 윤달 페르소나가 정하고, 여기서는 맡을 이야기와 근거만 준다. */
export function buildLifeBookCounselPrompt({ input = {}, sajuSlice = {}, section, facts, schema, lifeFortune = false, digest = '', priorHalf = '', shinsalFacts = '' } = {}) {
  const reportName = lifeFortune ? '인생 총운' : '인생의 책';
  const own = { ...pruneCounselData(Object.fromEntries(Object.entries(sajuSlice || {}).filter(([key]) => !FACT_ROOTS.has(key)))) };
  const lines = [
    `${reportName} 상담문 가운데 아래 한 조각만 씁니다. 다른 장은 쓰지 않습니다.`,
    'JSON 객체 하나만 돌려줍니다. 코드블록이나 안내 문장은 붙이지 않습니다.',
    `[손님] 성별 ${input.birthInfo?.gender || '여성'} · 상담 주제: ${input.topic || (lifeFortune ? '전체 인생 총운' : '전체 인생 흐름')}`,
    signatureFactsBlock(facts),
    Object.keys(own).length ? `[자리마다의 계산값]\n${JSON.stringify(own)}` : '',
    ...SAJU_AUTHORITY_COUNSEL_RULES,
    shinsalFacts,
    '[이번에 쓸 조각]',
  ];
  if (section.kind === 'frame') {
    lines.push(
      '이 조각은 상담문 전체의 표지와 맺음입니다.',
      lifeFortune ? 'title 에는 "인생 총운"을 넣습니다.' : 'title 은 이 사람의 명식에서 끌어온 책 이름입니다.',
      'coreSummary.oneLine 은 이 사람을 한 문장으로 분명하게 말합니다. lifeTheme 은 삶의 주제, strongestElement 는 가장 센 기운과 그 쓰임, neededBalance 는 채우면 힘이 나는 기운과 채우는 방법을 짧게 씁니다.',
      'finalMessage 는 세 문장 이내로, 손님이 오래 기억할 말로 닫습니다.',
      'actionPlan 은 실천표입니다. period(오늘, 이번 주, 이번 달, 석 달 안, 올해 안 순서로 다섯 줄), action(무엇을 얼마나 하는지 한 문장), why(명식의 글자를 넣은 이유 한 문장)를 씁니다. 줄마다 일, 돈, 사람, 생활처럼 다른 영역을 다룹니다.',
    );
  } else if (section.kind === 'expert') {
    lines.push(`깊은 판독 ${section.index + 1}: "${section.title}".`, `이 판독이 맡는 이야기: ${section.perspective}`,
      `guidance 는 바로 해 볼 일을 ${section.minAdvice}개 이상, 한 문장씩 씁니다.`);
  } else {
    lines.push(`${section.index + 1}장: "${section.title}".`, `이 장에서 풀 이야기: ${section.guide}`, `이 장이 맡는 자리: ${section.perspective}`,
      `summary 는 이 장의 결론을 한 문장으로 말합니다. advice 는 본문에 없던 해 볼 일을 ${section.minAdvice}개 이상, 언제 무엇을 얼마나 하는지 한 문장씩 씁니다.`);
  }
  if (section.halfFocus) lines.push(section.halfFocus);
  if (section.kind !== 'frame') {
    lines.push(
      section.questionOwner
        ? '상담 주제에 대한 첫 답은 이 장의 마지막 문단에서 한 번, 분명하게 줍니다. 타고난 성향을 다 말한 다음입니다.'
        : '상담 주제를 다시 인용하거나 되묻지 않습니다. 이 조각의 이야기가 주제에 한 겹을 더하면 됩니다.',
      `content 는 공백 제외 ${section.promptMinChars || section.minChars}자에서 ${section.targetChars}자 사이로 씁니다. 같은 말을 늘리지 말고, 할 말이 끝나면 닫습니다.`,
      'content 는 문단 사이를 빈 줄로 나누고, 소제목은 **굵게** 한 줄로 씁니다. 제목 기호(#), 표, 코드블록은 쓰지 않습니다.',
      ...expertSubchapterPromptLines({ feature: `${reportName} 상담문`, compact: true }),
    );
  }
  if (section.half === 'b' && priorHalf) lines.push(`[이 장의 앞 반 — 다음 이야기부터 새 문장으로 시작합니다]\n${priorHalf}`);
  if (digest) lines.push(`[이미 쓴 다른 조각의 첫 문장 — 같은 문장, 같은 그림, 같은 결론을 쓰지 않습니다]\n${digest}`);
  if (lifeFortune && section.evidenceRefs?.length) lines.push('evidenceRefs 는 아래 구조에 적힌 값을 그대로 둡니다.');
  lines.push(`[돌려줄 JSON 구조]\n${JSON.stringify(schema)}`);
  return lines.filter(Boolean).join('\n');
}

/** 생성한 조각 본문을 다듬는다. 구조와 필드는 건드리지 않고, 비게 된 줄은 원문을 두지 않고 앞 판의 보정에 맡긴다. */
export function finishLifeBookCounselBody(section, body, { helps = [], no = 0 } = {}) {
  if (!body) return body;
  const finisher = createSignatureFinisher({ register: 'haeyo', helps, no });
  if (section.kind === 'frame') {
    const core = body.coreSummary || {};
    return {
      ...body,
      subtitle: finisher.line(body.subtitle),
      coreSummary: Object.fromEntries(Object.entries(core).map(([key, value]) => [key, finisher.line(value)])),
      finalMessage: finisher.body(body.finalMessage, { withHelp: false }),
      actionPlan: signaturePracticeRows(body.actionPlan, [], { min: 0 }),
    };
  }
  const list = section.kind === 'expert' ? 'guidance' : 'advice';
  return { ...body, ...(section.kind === 'chapter' ? { summary: finisher.line(body.summary) } : {}), content: finisher.body(body.content), [list]: finisher.list(body[list]) };
}

// 표지 조각이 실천표를 빠뜨렸을 때: 이미 받은 장의 조언을 시기별로 한 줄씩 옮긴다(일 → 생활 → 돈 → 사람 → 마지막 장).
const PRACTICE_PERIODS = ['이번 주', '이번 달', '석 달 안', '올해 안'];
const PRACTICE_CHAPTERS = [/재능과 일/u, /건강과/u, /재물과/u, /관계와 가족/u];
export function lifeBookPracticeRows(frame, chapters = []) {
  const fallback = PRACTICE_CHAPTERS.map((pattern, index) => {
    const chapter = chapters.find((row) => pattern.test(row?.title || ''));
    return { period: PRACTICE_PERIODS[index], action: (chapter?.advice || [])[0], why: chapter?.summary };
  });
  return signaturePracticeRows(frame?.actionPlan, fallback, { min: 4, max: 6 });
}
