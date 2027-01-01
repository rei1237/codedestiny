// 저장된 성향 묶음을 읽는 쪽(2026-12-17). 만드는 쪽은 consultation-trait-pack.js 다.
// 지시문 파일들이 불러 쓰므로 성향 원고와 역법 계산기를 끌어오지 않는다.
import { counselSentences } from '../../lib/consultation/weakness-help.mjs';
import { SAJU_TERMS_RULE, SAJU_TERMS_VERSION } from '../../lib/saju/plain-terms.mjs';
import { RECOGNITION_VOICE } from './consultation-chart-reading.js';
import { findTraitInText } from './trait-profile/frame.js';

export const TRAIT_PACK_VERSION = 'trait-pack-20261217';
export const TRAIT_PACK_VOICE = RECOGNITION_VOICE;
/** 저장된 묶음. 없거나 다른 판이면 null 이고, 그 기록은 예전 지시문으로 끝난다. */
export const traitPackOf = (pack) => (pack?.version === TRAIT_PACK_VERSION && pack.rows ? pack : null);

const HOW = '위 성향의 뜻은 그대로 지키고, 문장은 이 사람의 질문과 처지에 맞게 새로 쓴다. 현재형으로 분명히 말하고 "~했을 수 있다"로 흐리지 않는다. 약점 바로 뒤에는 언제 무엇을 하면 되는지 행동을 잇는다. 근거 괄호 속 체계 이름을 바꿔 부르지 않고, 용어는 쉬운 말로 푼다. 여기에 없는 성격, 지나간 사건·가족사, 다른 사람의 속마음은 지어내지 않는다.';
const HOW_SHORT = HOW.slice(0, HOW.indexOf(' 근거 괄호'));
const FIRST = '이 글은 위 대표 성향으로 사람을 먼저 알아보는 데서 시작한다. 장면 → 남들이 잘못 보는 점 → 그때 지키려던 마음 → 장점 → 약점과 도움이 되는 행동을 한 흐름으로 쓰고, ';
const FIRST_PARTNER = '위 대표 성향으로 상대가 어떤 사람인지 먼저 알아본다. 장면 → 남들이 잘못 보는 점 → 장점 → 약점과 상담자가 곁에서 할 수 있는 일을 한 흐름으로 쓴다. 상대가 상담자를 어떻게 느끼는지는 짐작해 쓰지 않는다.';
/**
 * 장 하나의 지시문 줄. level 0 은 전부, 1 은 짧은 사본, 2 는 첫 장에서 말한 성향의 이름만.
 * @param {object} pack @param {string} id @param {{level?:0|1|2, whose?:string, then?:string}} [options] whose 는 궁합에서 누구의 성향인지, then 은 첫 장이 사람을 알아본 뒤 이어 갈 일.
 */
export function traitPackLines(pack, id, { level = 0, whose = '', then = '이어서 바로 질문에 답한다.' } = {}) {
  const saved = traitPackOf(pack);
  if (!saved) return [];
  const row = saved.rows[id], lead = id === saved.opening;
  const told = lead ? [] : [`- ${saved.subject === 'partner' ? '상대를 다룬' : '첫'} 장에서 이미 말한 ${saved.subject === 'partner' ? '상대의 ' : ''}성향: ${saved.lead}. 다시 설명하지 않는다.${row && level < 2 ? ' 이 장은 위에 배정된 성향 하나를 이 주제의 장면으로 한두 문장 짚은 뒤 바로 판단으로 넘어간다.' : ' 성향 소개 없이 바로 이 장의 판단을 말한다.'}`];
  if (!row || level === 2) return ['[타고난 성향]', ...(lead ? [`- 대표 성향: ${saved.lead}`] : told)];
  const lines = level ? row.compact : row.lines;
  return [
    whose ? lines[0].replace(']', `: ${whose}]`) : lines[0], ...lines.slice(1),
    `- 쓰는 법: ${level ? HOW_SHORT : HOW}`,
    ...(lead ? [`- ${saved.subject === 'partner' ? FIRST_PARTNER : `${FIRST}${then}`}`] : told),
    ...(lead && saved.terms === SAJU_TERMS_VERSION ? [`- ${SAJU_TERMS_RULE}`] : []),
    ...(lead && saved.systems.length > 1 ? ['- 여러 체계가 함께 가리킨다는 말은 이 장에서 한 번만 한다. 드문 일치라거나 특별한 운명이라고 부풀리지 않는다.'] : []),
    ...(!isDrawPack(saved) && saved.systems.includes('tarot') ? ['- 타로 근거는 지금 취하고 있는 태도다. 타고난 성향이라고 말하지 않는다.'] : []),
  ];
}
/**
 * 두 사람 상담의 지시문 줄. 상담자와 상대의 묶음을 함께 저장한 상담에 쓴다. 상대 묶음이 없으면 한 사람 상담과 같다.
 * @param {{self:object, partner?:object}} packs @param {string} id @param {{level?:0|1|2, then?:string, later?:string}} [options] later 는 상대를 자세히 다루는 곳의 이름.
 */
export function traitPairLines({ self, partner }, id, { level = 0, then, later = '' } = {}) {
  if (!traitPackOf(partner)) return traitPackLines(self, id, { level, then });
  const own = self.rows[id] || !partner.rows[id] ? traitPackLines(self, id, { level, whose: '상담자', then }) : [];
  return [...own, ...(partner.rows[id] ? traitPackLines(partner, id, { level, whose: '상대' }) : []),
    ...(id === self.opening ? [`- 상대의 대표 성향(${later}에서 자세히 말하므로 여기서는 한 문장만 짚는다): ${partner.head.replace(/^- /u, '')}`] : [])];
}
/**
 * 후속 질문(처음 상담 뒤의 짧은 답)에 싣는 성향 줄(2026-12-17 2-5b). 처음 상담에서 알아본 대표 성향만 다시 알려 주고 되풀이를 막는다.
 * 묶음이 없으면 [] 이고, 그 상담의 후속 질문은 예전 지시문 그대로다.
 */
export function followUpTraitLines(pack) {
  const saved = traitPackOf(pack);
  if (!saved || saved.subject === 'partner') return [];
  return [isDrawPack(saved) ? '[카드가 비추는 지금의 태도 — 처음 상담에서 이미 알아본 것]' : '[타고난 성향 — 처음 상담에서 이미 알아본 것]',
    `- 대표 ${isDrawPack(saved) ? '태도' : '성향'}: ${String(saved.head || saved.lead).replace(/^- /u, '')}`,
    '- 쓰는 법: 처음 상담의 공감과 여섯 걸음을 되풀이하지 않는다. 첫 한두 문장에서 이 성향이 이번 질문의 장면에서 어떻게 움직이는지 현재형으로 짚고 바로 답한다. 여기에 없는 성격, 지나간 사건·가족사, 다른 사람의 속마음은 지어내지 않는다.'];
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
    // least: 주제 장이 그 성향을 말했다고 볼 걸음 수. 이 장 본문은 한 걸음이면 되고, 다른 글은 두 걸음 이상 풀어 썼을 때만 센다.
    const told = (body, least) => {
      const found = row.facts.map((fact) => findTraitInText(fact, body));
      return row.role === 'lead' ? found[0].present : row.role === 'topic' ? found[0].steps.length >= least : found.some(({ steps }) => steps.length > 1);
    };
    // 2026-12-18 2-6c: 다른 장에서 이미 풀어 쓴 성향을 이 장 앞에 다시 붙이면 같은 말이 두 번 나온다(실호출 서양 점성: 금성 양자리 장면이 첫 장과 둘째 장에 거듭).
    // 2-6d: 다른 글에 스치듯 한 걸음만 나온 성향 때문에 이 장의 성향 문단이 빠지지 않게, 다른 글은 두 걸음 이상일 때만 이미 말한 것으로 본다.
    if (told(text, 1) || (String(spoken || '').trim() && told(spoken, 2))) return '';
    const said = letters(`${spoken} ${text}`);
    const rows = counselSentences(row.say).map((part) => part.text.trim()).filter((sentence) => sentence && !said.includes(letters(sentence)));
    return rows.length > 1 ? rows.join(' ') : '';
  } catch {
    return '';
  }
}
