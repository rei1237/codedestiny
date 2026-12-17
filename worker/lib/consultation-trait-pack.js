// 유료 LLM 상담의 "성향 먼저" 묶음(2026-12-17, docs/context/trait-first.md "2판 · 상담 묶음").
// 새 한국어 상담을 시작할 때 성향 프로필 2판에서 장마다 쓸 줄과 보강 문장을 한 번 만들어 **글자 그대로** 저장한다.
// 생성·재시도·재개는 저장본만 읽으므로 원고를 고쳐도 시작한 상담은 바뀌지 않는다.
// 🔴 묶음이 곧 판 고정이다. 묶음이 없는 기록은 예전 지시문을 글자 그대로 쓴다.
// 🔴 순수 모듈이다(DB·LLM 없음). 장을 거부하지 않는다. 빠진 성향은 저장한 문장으로 채우고, 실패하면 본문을 그대로 둔다.
import { counselSentences } from '../../lib/consultation/weakness-help.mjs';
import { RECOGNITION_VOICE } from './consultation-chart-reading.js';
import { traitProfileV2On } from './engine-rollout.js';
import { crossTraitProfileV2 } from './trait-profile/index.js';
import { assignTraitFacts, findTraitInText, leadFacts, traitChapterParagraphs, traitProfilePromptLines, traitSpeech } from './trait-profile/frame.js';
import { traitPlainSpeech } from './trait-profile/plain-speech.js';

export const TRAIT_PACK_VERSION = 'trait-pack-20261217';
export const TRAIT_PACK_VOICE = RECOGNITION_VOICE;
const SYSTEM_KO = { saju: '사주', ziwei: '자미두수', western: '서양 점성술', vedic: '베다점', sukuyo: '숙요', tarot: '타로' };

/** 새 상담이 이 묶음을 쓰는지. 한국어이고 상품 스위치(TRAIT_PROFILE_V2)가 켜졌을 때만. */
export const traitPackOn = (env, id, locale = 'ko') => /^ko(?:-|$)/iu.test(String(locale || 'ko')) && traitProfileV2On(env, id);
/** 저장된 묶음. 없거나 다른 판이면 null 이고, 그 기록은 예전 지시문으로 끝난다. */
export const traitPackOf = (pack) => (pack?.version === TRAIT_PACK_VERSION && pack.rows ? pack : null);

const plainEvidence = (text) => String(text).replace('승인 판정 ', '격국 ');
const tagged = (fact, system) => ({ ...fact, evidence: `${SYSTEM_KO[fact.system || system] || ''} · ${plainEvidence(fact.evidence)}` });
const stored = (fact) => ({ key: fact.key, scene: fact.scene, misread: fact.misread, need: fact.need, strength: fact.strength, weakness: fact.weakness, help: fact.help });
// 카드는 지금 취하고 있는 태도다. 타고난 성격으로 부르지 않는다.
const stance = (lines) => lines.map((line) => line.replace('[타고난 성향 근거]', '[카드가 비추는 지금의 태도]').replace(/^- 대표 성향:/u, '- 지금 가장 앞선 태도:').replace(/나오는 성향:/u, '나오는 태도:'));
const isDraw = (facts, system) => (facts.length ? facts.every((fact) => (fact.system || system) === 'tarot') : system === 'tarot');

// 원고는 설명문이라, 본문에 넣을 때는 손님을 보며 꺼내는 한마디로 연다. 한 상담에서 같은 말로 두 번 열지 않는다. [해요체, 반말, 해라체]
const OPEN = {
  lead: [['먼저 어떤 분인지부터 말할게요.', '네 얘기부터 할게.', '네 얘기부터 한다.']],
  later: [
    ['여기서 버릇 하나가 또 보여요.', '여기서 네 버릇 하나가 또 보여.', '여기서 네 버릇 하나가 또 보인다.'],
    ['이 대목에서는 다른 얼굴이 나와요.', '이 대목에선 네 다른 얼굴이 나와.', '이 대목에서는 네 다른 얼굴이 나온다.'],
    ['무심코 하는 일을 하나 짚어 볼게요.', '네가 무심코 하는 일을 하나 짚어 줄게.', '네가 무심코 하는 일을 하나 짚는다.'],
    ['잘 말하지 않는 부분도 보여요.', '이건 네가 잘 말하지 않는 부분이야.', '이건 네가 잘 말하지 않는 부분이다.'],
    ['판을 다시 보면 이런 결도 있어요.', '네 판을 다시 보면 이런 결도 있어.', '네 판을 다시 보면 이런 결도 있다.'],
  ],
  drawLead: [['카드가 지금의 모습부터 보여 줘요.', '카드가 지금의 네 모습부터 보여 줘.', '카드가 지금의 네 모습부터 보여 준다.']],
  drawLater: [['카드에 지금의 태도가 하나 더 보여요.', '카드에 네 지금 태도가 하나 더 보여.', '카드에 네 지금 태도가 하나 더 보인다.']],
};
const SPEECH = ['haeyo', 'hae', 'haera'];
const speak = (text, speech) => (speech === 'haera'
  ? counselSentences(text).map((part) => traitPlainSpeech(part.text) + part.sep).join('')
  : counselSentences(text).map((part) => traitSpeech(part.text, speech) + part.sep).join('')).trim();
const compactLines = (facts, system, topicLine) => [
  ...facts.map((fact) => `- ${fact.label}(${tagged(fact, system).evidence}): ${[fact.scene[0], fact.strength[0], fact.weakness[0], fact.help[0]].join(' ')}`),
  ...(topicLine ? [`- 이 주제에서 중요하게 여기는 것: ${[topicLine.line, topicLine.help].filter(Boolean).join(' ')}`] : []),
];

/**
 * 새 상담의 성향 묶음.
 * @param {{profiles:(object|null)[], chapters:{id:string, topic?:string, system?:string, deep?:boolean, speech?:string}[], speech?:'haeyo'|'hae'|'haera'}} input
 *   profiles 는 체계별 2판 프로필(못 만든 체계는 null). 둘 이상이면 함께 가리키는 성향부터 말한다.
 *   chapters 의 첫 장은 사람을 깊게 알아보는 장이다. system('saju'…)을 주면 그 장은 그 체계에서 나온 성향만 쓴다. deep 은 그 체계의 성향을 둘까지 쓴다. speech 는 그 장만 다른 말투로 말하는 마스터일 때 준다.
 * @returns {null|object} 글자로만 된 저장본. 만들 수 없으면 null — 부르는 쪽은 예전 방식으로 시작한다.
 */
export function buildTraitPack({ profiles = [], chapters = [], speech = 'haeyo' } = {}) {
  try {
    const own = profiles.filter(Boolean);
    const main = own.length > 1 ? crossTraitProfileV2(own) : own[0];
    if (!main || !chapters.length) return null;
    const plan = new Map(), used = new Set(), names = new Map(), words = new Set();
    const factId = (fact, system) => (fact.system ? fact.key : `${system}:${fact.key}`);
    const shared = chapters.filter((chapter, index) => !index || !chapter.system || own.length < 2);
    for (const row of assignTraitFacts(main, shared)) {
      plan.set(row.id, { profile: main, row });
      for (const fact of row.facts) { used.add(factId(fact, main.system)); names.set(fact.label, true); }
    }
    for (const profile of own.length > 1 ? own : []) {
      const rows = chapters.slice(1).filter((chapter) => chapter.system === profile.system);
      // 첫 장이 이미 말한 성향은 체계 장에서 다시 쓰지 않는다. 같은 이름의 성향도 건너뛴다.
      const fresh = profile.facts.filter((fact) => !used.has(`${profile.system}:${fact.key}`) && !names.has(fact.label));
      if (!rows.length || !fresh.length) continue;
      const rest = { ...profile, headline: fresh[0], facts: fresh, lead: fresh.slice(0, rows[0].deep ? 2 : 1), tensions: [] };
      for (const row of assignTraitFacts(rest, rows)) plan.set(row.id, { profile: rest, row: row.role === 'lead' ? { ...row, role: 'fact' } : row });
    }
    const pack = { version: TRAIT_PACK_VERSION, kbVersion: main.kbVersion, systems: own.map((profile) => profile.system), speech, opening: chapters[0].id, lead: leadFacts(main)[0].label, head: compactLines(leadFacts(main).slice(0, 1), main.system)[0], rows: {} };
    let later = 0;
    for (const { id, speech: voice = speech } of chapters) {
      const hit = plan.get(id);
      if (!hit || hit.row.role === 'none') continue;
      const { profile, row } = hit, lead = id === pack.opening, facts = row.facts;
      const draw = isDraw(facts, profile.system);
      // '대표 성향'이라는 이름은 첫 장의 하나에만 붙인다.
      const rendered = traitProfilePromptLines(lead ? profile : { ...profile, headline: { key: '' } }, { facts: facts.map((fact) => tagged(fact, profile.system)), topicLine: row.topicLine, rule: false });
      const agreed = lead && profile.opening?.length ? [`- 여러 체계가 함께 가리키는 것: ${profile.opening.join(' ')}`] : [];
      const text = traitChapterParagraphs(profile, facts.length ? { ...row, role: 'fact', facts: facts.slice(0, 1) } : row, { used: words }).join(' ');
      const open = OPEN[`${draw ? 'draw' : ''}${lead ? (draw ? 'Lead' : 'lead') : draw ? 'Later' : 'later'}`];
      pack.rows[id] = {
        role: row.role,
        lines: [...(draw && facts.length ? stance(rendered) : rendered), ...agreed],
        compact: [draw ? '[카드가 비추는 지금의 태도]' : '[타고난 성향 근거]', ...compactLines(facts, profile.system, row.topicLine)],
        say: text ? `${open[(lead ? 0 : later++) % open.length][Math.max(0, SPEECH.indexOf(voice))]} ${speak(text, voice)}` : '',
        facts: facts.length ? facts.slice(0, lead ? 1 : 2).map(stored) : [{ key: 'topic', scene: [row.topicLine.line], misread: [], need: [], strength: [], weakness: [], help: [row.topicLine.help].filter(Boolean) }],
      };
    }
    return JSON.parse(JSON.stringify(pack));
  } catch {
    return null;
  }
}

const HOW = '위 성향의 뜻은 그대로 지키고, 문장은 이 사람의 질문과 처지에 맞게 새로 쓴다. 현재형으로 분명히 말하고 "~했을 수 있다"로 흐리지 않는다. 약점 바로 뒤에는 언제 무엇을 하면 되는지 행동을 잇는다. 근거 괄호 속 체계 이름을 바꿔 부르지 않고, 용어는 쉬운 말로 푼다. 여기에 없는 성격, 지나간 사건·가족사, 다른 사람의 속마음은 지어내지 않는다.';
const HOW_SHORT = HOW.slice(0, HOW.indexOf(' 근거 괄호'));
const FIRST = '이 글은 위 대표 성향으로 사람을 먼저 알아보는 데서 시작한다. 장면 → 남들이 잘못 보는 점 → 그때 지키려던 마음 → 장점 → 약점과 도움이 되는 행동을 한 흐름으로 쓰고, 이어서 바로 질문에 답한다.';
/**
 * 장 하나의 지시문 줄. level 0 은 전부, 1 은 짧은 사본, 2 는 첫 장에서 말한 성향의 이름만.
 * @param {object} pack @param {string} id @param {{level?:0|1|2, whose?:string}} [options] whose 는 궁합에서 누구의 성향인지.
 */
export function traitPackLines(pack, id, { level = 0, whose = '' } = {}) {
  const saved = traitPackOf(pack);
  if (!saved) return [];
  const row = saved.rows[id], lead = id === saved.opening;
  const told = lead ? [] : [`- 첫 장에서 이미 말한 성향: ${saved.lead}. 다시 설명하지 않는다.${row && level < 2 ? ' 이 장은 위에 배정된 성향 하나를 이 주제의 장면으로 한두 문장 짚은 뒤 바로 판단으로 넘어간다.' : ' 성향 소개 없이 바로 이 장의 판단을 말한다.'}`];
  if (!row || level === 2) return ['[타고난 성향]', ...(lead ? [`- 대표 성향: ${saved.lead}`] : told)];
  const lines = level ? row.compact : row.lines;
  return [
    whose ? lines[0].replace(']', `: ${whose}]`) : lines[0], ...lines.slice(1),
    `- 쓰는 법: ${level ? HOW_SHORT : HOW}`,
    ...(lead ? [`- ${FIRST}`] : told),
    ...(lead && saved.systems.length > 1 ? ['- 여러 체계가 함께 가리킨다는 말은 이 장에서 한 번만 한다. 드문 일치라거나 특별한 운명이라고 부풀리지 않는다.'] : []),
    ...(!isDrawPack(saved) && saved.systems.includes('tarot') ? ['- 타로 근거는 지금 취하고 있는 태도다. 타고난 성향이라고 말하지 않는다.'] : []),
  ];
}
const isDrawPack = (pack) => pack.systems.every((system) => system === 'tarot');

const letters = (text) => String(text || '').replace(/[^\p{L}\p{N}]/gu, '');
/**
 * 다 쓴 장에 성향이 빠졌을 때 앞에 더할 글. 이미 있거나, 앞 장에 나온 문장이거나, 묶음이 없으면 ''.
 * 검사와 교정이 모두 끝난 뒤에 부른다. 이 값으로 장을 거부하거나 다시 만들지 않는다.
 * @param {object} pack @param {string} id @param {string} text 그 장의 본문 @param {string} [spoken] 이 상담에서 이미 쓴 다른 글
 */
export function missingTraitText(pack, id, text, spoken = '') {
  try {
    const row = traitPackOf(pack)?.rows[id];
    if (!row?.say || !String(text || '').trim()) return '';
    const found = row.facts.map((fact) => findTraitInText(fact, text));
    if (row.role === 'lead' ? found[0].present : row.role === 'topic' ? found[0].steps.length > 0 : found.some(({ steps }) => steps.length > 1)) return '';
    const said = letters(`${spoken} ${text}`);
    const rows = counselSentences(row.say).map((part) => part.text.trim()).filter((sentence) => sentence && !said.includes(letters(sentence)));
    return rows.length > 1 ? rows.join(' ') : '';
  } catch {
    return '';
  }
}
