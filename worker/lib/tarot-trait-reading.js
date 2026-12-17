// 타로 상담의 "지금의 태도" 묶음(2026-12-17 2-5a, docs/context/trait-first.md "상담 묶음").
// 연애 타로·마인드스캔·오라클·천체의 선율·찻집 타로가 새 한국어 상담을 시작할 때 한 번 만들어 글자 그대로 저장한다.
// 첫 글은 '나' 자리 카드로 사람을 알아보고, 카드를 푸는 글은 그 카드가 새로 보여 주는 태도를 자리의 뜻에 맞게 쓴다.
// 🔴 묶음이 없는 기록은 이 모듈의 어떤 함수도 글자를 바꾸지 않는다. 보강은 본문을 거부하지 않고, 실패하면 본문을 그대로 둔다.
// 🔴 카드는 타고난 성격이 아니라 지금의 태도다. 상대 자리의 카드로 상대의 속마음을 사실처럼 말하지 않는다.
import { getTarotCardByAnyId } from '../../lib/tarot/tarot-cards.mjs';
import { TRAIT_PACK_VERSION, TRAIT_PACK_VOICE, missingTraitText, traitPackOf } from './consultation-trait-lines.js';
import { traitProfileV2On } from './engine-rollout.js';
import { assignTraitFacts, leadFacts, traitCustomerParagraphs, traitFact } from './trait-profile/frame.js';
import { TAROT_ATTITUDES, buildTarotTraitProfileV2, tarotSelfIndex } from './trait-profile/tarot-profile.js';

const ORIENTATION = { upright: '정방향', reversed: '역방향' };
const STEP_KO = { scene: '장면', misread: '남들이 오해하는 점', need: '지키려던 속마음', strength: '장점', weakness: '약점', help: '도움이 되는 행동' };
const STEPS = Object.keys(STEP_KO);
// 자리 이름에서 카드가 누구의 무엇을 말하는지 정한다. 상품이 자리를 정해 둔 배열은 role 을 직접 준다.
const ROLES = [['partner', /상대|그\s?사람|그이|그녀|partner|other/iu], ['around', /환경|주변|외부/u], ['past', /과거|지나온|지난|\bpast\b/iu], ['advice', /조언|처방|열쇠|행동|해야 할|advice/iu],
  ['block', /장애|가로막|막힌|막는|걸림|방해|문제|위험|약점|그림자|block|obstacle/iu], ['future', /미래|앞으로|다가올|결과|결말|가능성|future|outcome/iu]];
export const tarotPositionRole = (position) => ROLES.find(([, pattern]) => pattern.test(String(position || '')))?.[0] || 'other';

const HOW = '- 쓰는 법: 위 태도의 뜻은 그대로 지키고, 문장은 이 사람의 질문과 처지에 맞게 새로 쓴다. 현재형으로 분명히 말하고 "~했을 수 있다"로 흐리지 않는다. 약점 바로 뒤에는 언제 무엇을 하면 되는지 행동을 잇는다. 타고난 성격이라고 부르지 않는다. 여기에 없는 성격, 지나간 사건·가족사, 다른 사람의 속마음은 지어내지 않는다.';
const CARD_HOW = {
  self: '- 이 카드의 태도는 첫 글에서 이미 알아봐 주었다. 다시 소개하지 않고 이 카드의 상징과 방향, 이 자리의 질문을 깊게 푼다.',
  partner: '- 상대 자리의 카드다. 위 모습은 "카드에 비친 상대"로만 말하고 상대가 속으로 무엇을 느끼는지 확인된 사실처럼 말하지 않는다. 상담받는 사람의 태도로 바꿔 읽지 않는다. 이어서 상담받는 사람이 할 일을 말한다.',
  past: '- 지나온 자리의 카드다. 어떤 일이 있었다고 지어내지 않고, 카드의 상징이 지금에 남긴 분위기만 말한다.',
  around: '- 둘레의 사정을 묻는 자리의 카드다. 상담받는 사람의 태도로 읽지 않고, 그 사정 앞에서 무엇을 먼저 챙기면 되는지 말한다.',
  block: '- 막히는 자리의 카드다. 위 태도가 지금 어디서 발목을 잡는지 장면 하나로 짚고 바로 도움이 되는 행동을 잇는다.',
  future: '- 앞으로의 자리의 카드다. 일어날 일을 정해 말하지 않고, 위 태도가 언제 힘이 되고 무엇을 놓치기 쉬운지 말한다.',
  advice: '- 조언 자리의 카드다. 위 장점과 행동을 지금 취할 태도로 분명하게 권한다.',
  other: '- 이 카드가 새로 보여 주는 태도 하나를 한두 문장으로 짚으며 시작하고 바로 이 자리의 해석으로 넘어간다.',
};
// 자리마다 지시문에 싣는 걸음과, 빠졌을 때 본문에 더할 걸음.
const LINE_STEPS = { partner: ['scene', 'strength', 'weakness'], block: STEPS, future: ['strength', 'weakness', 'help'], advice: ['strength', 'help'], other: STEPS };
const SAY_STEPS = { partner: ['scene', 'strength'], block: ['scene', 'weakness', 'help'], future: ['strength', 'weakness', 'help'], advice: ['strength', 'help'], other: ['scene', 'strength', 'weakness', 'help'] };
const OPEN = {
  lead: ['카드가 지금의 모습부터 보여 줘요.'],
  pattern: ['카드들을 함께 놓고 보면 태도 하나가 더 보여요.', '펼친 카드 전체에는 이런 결도 흘러요.', '여러 카드가 한목소리로 말하는 것도 있어요.'],
  partner: ['카드에 비친 상대는 이런 모습이에요.', '상대 쪽 카드에는 이런 모습도 비쳐요.', '상대의 자리에서는 이런 태도가 보여요.', '이 카드가 비추는 상대는 또 달라요.'],
  block: ['막히는 자리에는 이런 모습이 걸려 있어요.'],
  future: ['앞으로의 자리에는 이런 태도가 놓여 있어요.'],
  advice: ['이 카드가 권하는 태도는 분명해요.'],
  other: ['이 카드는 다른 얼굴을 비춰요.', '여기서는 이런 태도가 새로 보여요.', '이 자리의 카드는 조금 다른 말을 해요.', '이 카드 앞에서는 이런 모습이 나와요.', '눈길이 가는 태도가 하나 더 있어요.', '이 카드가 잡아낸 순간도 있어요.'],
};
// 상대 이야기에 '나·내'가 들어간 원고는 누구 말인지 헷갈리므로 쓰지 않는다.
const FIRST_PERSON = /(?:^|[\s"'])(?:나|내)(?:만|는|가|게|도|에게|의)?\s/u;
const label = (position) => String(position || '').replace(/[\s"<>[\]{}]+/gu, ' ').trim();
const cardName = (code, orientation) => `${getTarotCardByAnyId(code)?.nameKo || code} ${ORIENTATION[orientation]}`;
const readable = (evidence) => evidence.replace(/^나 자리 /u, '').replace(/\b([MWCSP]\d{2})\b/gu, (code) => getTarotCardByAnyId(code)?.nameKo || code);
const stepLines = (fact, steps = STEPS) => steps.filter((step) => fact[step].length).map((step) => `  · ${STEP_KO[step]}: ${fact[step].join(' ')}`);
const only = (fact, steps) => ({ ...fact, ...Object.fromEntries(STEPS.filter((step) => !steps.includes(step)).map((step) => [step, []])) });
const stored = (fact) => Object.fromEntries(['key', ...STEPS].map((step) => [step, fact[step]]));
// 첫머리를 여는 '대표 성향'은 프로필에서만 "장점이에요"로 말한다. 카드 장은 이름 없는 프로필로 같은 이음말 기록을 나눠 쓴다.
const CARD_PROFILE = { headline: { key: '' }, tensions: [], system: 'tarot' };

/** 새 상담이 이 묶음을 쓰는지. 한국어이고 상품 스위치(TRAIT_PROFILE_V2)가 켜졌을 때만. */
const tarotPackOn = (env, id, locale) => /^ko(?:-|$)/iu.test(String(locale || 'ko')) && traitProfileV2On(env, id);

/**
 * 새 상담의 태도 묶음. 상품이 꺼져 있거나 만들 수 없으면 null — 부르는 쪽은 예전 방식으로 시작한다.
 * @param {any} env @param {string} id 상품 id
 * @param {{locale?:string, cards:{code:string, orientation:string, position?:string, role?:string}[], chapters:{id:string, card?:number, topic?:string, then?:string}[], selfIndex?:number, reversedRate?:number}} input
 *   chapters 의 첫 장이 사람을 알아보는 글이다. card 를 주면 그 카드의 태도를, 없으면 배열 전체에서 나온 태도(수트·코트·정역 치우침)를 쓴다.
 */
export function buildTarotPack(env, id, { locale = 'ko', cards = [], chapters = [], selfIndex, reversedRate = 0.5 } = {}) {
  if (!tarotPackOn(env, id, locale) || !chapters.length) return null;
  try {
    const rows = cards.map((card) => ({ ...card, orientation: card.orientation === 'reversed' ? 'reversed' : 'upright', position: label(card.position), role: card.role || tarotPositionRole(card.position) }));
    // 상대·둘레의 사정·지나온 자리는 손님의 지금 태도가 아니다. 남는 자리가 없을 때만 상대가 아닌 자리를 쓴다.
    const find = (skip) => { const own = rows.findIndex((row) => !skip.includes(row.role) && /(?:^|\s)(?:나의|내)\s|나 자신|본인|질문자/u.test(row.position)); return own >= 0 ? own : tarotSelfIndex(rows.map((row) => ({ position: skip.includes(row.role) ? '상대' : row.position }))); };
    const now = find(['partner', 'around', 'past']), self = Number.isInteger(selfIndex) ? selfIndex : now >= 0 ? now : find(['partner']);
    const profile = self < 0 ? null : buildTarotTraitProfileV2({ selfIndex: self, reversedRate, cards: rows.map((row, index) => ({ code: row.code, orientation: row.orientation, position: row.role === 'partner' && index !== self ? '상대' : row.position })) });
    if (!profile) return null;
    const lead = leadFacts(profile), used = new Set(), turns = {};
    const open = (kind) => { const list = OPEN[kind], at = turns[kind] || 0; turns[kind] = at + 1; return list[at % list.length]; };
    const told = `- 첫 글에서 이미 말한 태도: ${lead[0].label}. 다시 설명하지 않는다.`;
    // 수트·메이저·정역의 치우침은 우연 기준으로 보정해 사실로 인정된 것만 말한다(tarot-profile.js).
    const leans = profile.facts.filter((fact) => /^(?:lean|turn):/u.test(fact.key)).map((fact) => fact.evidence);
    const balance = leans.length ? `- 카드 치우침: ${leans.join(' · ')}. 이 치우침만 쉬운 말로 짚고, 확률 숫자는 쓰지 않으며, 다른 수트나 방향이 우세하다고 말하지 않는다.`
      : '- 카드 치우침: 이번 배열의 수트·메이저·정역 비율은 우연히도 흔히 나오는 정도다. 어느 쪽이 우세하다거나 편중되었다고 말하지 않고, 자리의 뜻과 카드 사이의 관계로 말한다.';
    const pack = { version: TRAIT_PACK_VERSION, kbVersion: profile.kbVersion, systems: ['tarot'], speech: 'haeyo', opening: chapters[0].id, lead: lead[0].label, told, balance, rows: {} };
    const patterns = new Map(assignTraitFacts(profile, chapters.filter((chapter, index) => !index || chapter.card === undefined)).map((row) => [row.id, row]));
    chapters.forEach((chapter, index) => {
      const card = rows[chapter.card];
      if (index && card) {
        const role = chapter.card === self ? 'self' : card.role, cell = TAROT_ATTITUDES[card.code]?.[card.orientation];
        const head = [`[이 자리의 카드] ${cardName(card.code, card.orientation)}${card.position ? ` · 자리 "${card.position}"` : ''}`];
        if (!LINE_STEPS[role] || !cell) { pack.rows[chapter.id] = { role, lines: [...head, CARD_HOW[role] || CARD_HOW.other, ...(role === 'self' ? [] : [told])], say: '', facts: [] }; return; }
        const [name, axes, scene, misread, need, strength, weakness, help] = cell;
        const whole = traitFact({ key: `card:${card.code}:${card.orientation[0]}`, layer: '카드', label: name, evidence: card.code, weight: 1, axes, place: 'now', scene, misread, need, strength, weakness, help });
        const fact = role === 'partner' ? only(whole, STEPS.filter((step) => !FIRST_PERSON.test(whole[step][0]))) : whole;
        const spoken = only(fact, SAY_STEPS[role]), text = role === 'partner' && !spoken.scene.length ? '' : traitCustomerParagraphs(CARD_PROFILE, { facts: [spoken], compact: true, used })[0];
        pack.rows[chapter.id] = { role,
          lines: [...head, `- ${role === 'partner' ? '카드에 비친 상대의 모습' : '이 카드가 비추는 태도'}: ${name}`, ...stepLines(fact, LINE_STEPS[role]), HOW, CARD_HOW[role], told],
          say: text ? `${open(role)} ${text}` : '', facts: [stored(spoken)] };
        return;
      }
      const row = patterns.get(chapter.id), facts = row?.facts || [];
      if (!facts.length) return;
      const first = !index, text = traitCustomerParagraphs(first ? profile : CARD_PROFILE, { facts: facts.slice(0, 1), compact: true, used })[0];
      pack.rows[chapter.id] = { role: first ? 'lead' : 'fact',
        lines: ['[카드가 비추는 지금의 태도]', ...facts.flatMap((fact, at) => [`- ${first && !at ? '지금 가장 앞선 태도' : '함께 보이는 태도'}: ${fact.label} (근거: ${readable(fact.evidence)})`, ...stepLines(fact)]), HOW,
          first ? `- 이 글은 위의 가장 앞선 태도로 사람을 먼저 알아보는 데서 시작한다. 장면 → 남들이 잘못 보는 점 → 그때 지키려던 마음 → 장점 → 약점과 도움이 되는 행동을 한 흐름으로 쓰고, ${chapter.then || '이어서 바로 질문에 답한다.'}`
            : `${told} 위 태도 하나를 한두 문장으로 짚은 뒤 바로 이 부분의 판단으로 넘어간다.`, balance],
        say: `${open(first ? 'lead' : 'pattern')} ${text}`, facts: facts.slice(0, 1).map(stored) };
    });
    return JSON.parse(JSON.stringify(pack));
  } catch {
    return null;
  }
}
/** 묶음이 있는 상담에 함께 저장하는 값. 없으면 빈 객체라 기록의 글자가 그대로다. */
export const tarotPackPin = (pack) => (pack ? { answerVoice: TRAIT_PACK_VOICE, traitPack: pack } : {});
/** 부분 하나의 지시문에 붙일 글. 묶음이 없으면 ''. brief 는 입력이 긴 호출용으로, 사람을 알아보는 첫 글이 아니면 카드와 태도의 이름·자리 지시만 남긴다. */
export function tarotTraitPrompt(pack, id, brief = false) {
  const saved = traitPackOf(pack);
  if (!saved) return '';
  const lines = saved.rows[id]?.lines || [`${saved.told} 태도 소개 없이 바로 이 부분의 판단을 말한다.`, saved.balance];
  return `\n${(brief && id !== saved.opening ? lines.filter((line) => !line.startsWith('  · ') && line !== HOW && line !== saved.balance) : lines).join('\n')}`;
}

// 알아봐 주기와 부딪히는 공용 지시. 묶음이 있는 새 상담의 지시문에서만 바꾼다(원문은 lib/tarot/paid-reading-contract.mjs, topic-lock.mjs).
const SETTLEMENTS = [
  ['해석 순서는 핵심 답 →', '해석 순서는 지금의 태도를 알아보는 말 → 핵심 답 →'],
  ['답변은 다음 흐름을 지킨다.', '여는 글은 지금의 태도를 알아보는 말로 시작하고, 이어지는 답변은 다음 흐름을 지킨다.'],
  ['말하지 말고 참고용 조언으로만 표현합니다.', '말하지 않고, 손님이 준비하고 확인할 일을 조언합니다.'],
];
/** @param {object|null} pack @param {string} text @param {string[][]} [own] 상품 지시문의 치환 */
export const settleTarotPrompt = (pack, text, own = []) => (traitPackOf(pack) ? [...SETTLEMENTS, ...own].reduce((out, [from, to]) => out.split(from).join(to), text) : text);

/**
 * 다 쓴 부분에 태도가 빠졌으면 저장한 문장을 앞에 더한 사본. 화면에 그릴 때 부르고 저장된 본문은 고치지 않는다.
 * 묶음이 없거나 더할 것이 없거나 실패하면 받은 parts 를 그대로 돌려준다.
 * @param {object} pack @param {Record<string,string>} parts @param {string[]} order 읽는 순서 @param {(id:string)=>string} [glue] 문단 수로 자리를 나누는 부분은 ' '로 잇는다.
 */
export function supplementTarotParts(pack, parts, order, glue = () => ' ') {
  const extras = Object.entries(missingTarotTraits(pack, parts, order));
  return extras.length ? { ...parts, ...Object.fromEntries(extras.map(([id, extra]) => [id, `${extra}${glue(id)}${parts[id]}`])) } : parts;
}
/** 부분마다 빠진 태도 글만. 본문이 객체인 상품(천체의 선율)은 글로 편 parts 를 주고 받은 글을 제자리에 넣는다. */
export function missingTarotTraits(pack, parts, order) {
  const out = {};
  if (!traitPackOf(pack)) return out;
  try {
    let spoken = order.map((id) => parts[id] || '').join(' ');
    for (const id of order) {
      const extra = missingTraitText(pack, id, parts[id], spoken);
      if (!extra) continue;
      out[id] = extra;
      spoken += ` ${extra}`;
    }
  } catch { return {}; }
  return out;
}
