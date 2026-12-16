// 타로 태도 프로필 2판(2026-12-17). 타고난 성격이 아니라 뽑은 카드가 비추는 "지금 취하고 있는 태도"다.
// 무게 순서: '나' 자리 카드(정·역) → 수트·메이저 치우침 → 코트 카드의 역할 → 역방향 치우침.
// 🔴 수트가 한 장 많은 것은 흔한 일이다. 78장에서 우연히 그만큼 모일 확률이 LEAN_CHANCE 이하일 때만 치우침으로 말한다.
// 🔴 상대를 묻는 자리의 카드를 손님의 태도로 읽지 않는다.
import { assembleTraitProfile, fromPlaceCell, traitFact } from './frame.js';
import { MAJOR_ATTITUDES } from './kb/tarot-major.js';
import { CUP_ATTITUDES, WAND_ATTITUDES } from './kb/tarot-minor-a.js';
import { PENTACLE_ATTITUDES, SWORD_ATTITUDES } from './kb/tarot-minor-b.js';
import { COURT_CELLS, LEAN_CELLS } from './kb/tarot-lean.js';

export const TAROT_TRAIT_KB_V2 = 'tarot-trait-kb-20261217-v2';
export const TAROT_ATTITUDES = Object.freeze({ ...MAJOR_ATTITUDES, ...WAND_ATTITUDES, ...CUP_ATTITUDES, ...SWORD_ATTITUDES, ...PENTACLE_ATTITUDES });
const LEAN_CHANCE = 0.16;
const SUIT_KO = { W: '완드', C: '컵', S: '소드', P: '펜타클', major: '메이저' };
const COURT_KO = { 11: '페이지', 12: '나이트', 13: '퀸', 14: '킹' };
const choose = (n, k) => { let out = 1; for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i; return k < 0 || k > n ? 0 : out; };
const sum = (from, to, f) => { let out = 0; for (let k = from; k <= to; k++) out += f(k); return out; };
/** 78장에서 n장을 뽑을 때 크기 size 인 묶음이 count 장 이상 나올 확률. */
export const tarotGroupChance = (n, size, count) => sum(count, n, (k) => (choose(size, k) * choose(78 - size, n - k)) / choose(78, n));
const binomial = (n, p, from, to) => sum(from, to, (k) => choose(n, k) * p ** k * (1 - p) ** (n - k));

/** 카드가 놓인 자리 가운데 '나'를 묻는 자리. 없으면 상대를 묻지 않는 첫 자리. */
export function tarotSelfIndex(cards = []) {
  const at = (pattern) => cards.findIndex((card) => { const text = `${card.key || ''} ${card.position || ''}`; return pattern.test(text) && !/상대|partner|other/iu.test(text); });
  for (const pattern of [/\bself\b|내 마음|나의 마음|지금의 나|현재의 나|나 자신|본인/iu, /\bpresent\b|\bcurrent\b|\btoday\b|현재|지금|오늘/iu, /^/u]) { const index = at(pattern); if (index >= 0) return index; }
  return -1;
}

/**
 * 타로 태도 프로필. 계산할 수 없으면 null.
 * @param {{cards:{code:string, orientation?:string, reversed?:boolean, key?:string, position?:string}[], selfIndex?:number, reversedRate?:number}} input
 *   code 는 lib/tarot/tarot-cards.mjs 의 코드(M00~M21, W·C·S·P 01~14). reversedRate 는 그 상품이 카드를 뒤집는 비율(기본 0.5)이다.
 */
export function buildTarotTraitProfileV2({ cards, selfIndex, reversedRate = 0.5 } = {}) {
  try {
    const list = (Array.isArray(cards) ? cards : []).map((card) => ({ ...card, code: String(card?.code || '').toUpperCase(), down: card?.reversed === true || /^(?:reversed|역)/iu.test(String(card?.orientation || '')) }));
    if (!list.length || list.some((card) => !TAROT_ATTITUDES[card.code]) || new Set(list.map((card) => card.code)).size !== list.length) return null;
    const self = Number.isInteger(selfIndex) && list[selfIndex] ? selfIndex : tarotSelfIndex(list), n = list.length;
    if (self < 0) return null;
    const me = list[self], name = (card) => `${card.code} ${card.down ? '역방향' : '정방향'}`;
    const [label, axes, scene, misread, need, strength, weakness, help] = TAROT_ATTITUDES[me.code][me.down ? 'reversed' : 'upright'];
    const out = [traitFact({ key: `card:${me.code}:${me.down ? 'r' : 'u'}`, layer: '나 자리 카드', label, weight: 100, axes, place: 'now', scene, misread, need, strength, weakness, help, topics: 'mind decision', evidence: `나 자리 ${name(me)}${me.position ? `(${me.position})` : ''}` })];
    if (n >= 3) {
      const groups = Object.keys(SUIT_KO).map((suit) => {
        const count = list.filter((card) => (suit === 'major' ? 'M' : suit) === card.code[0]).length;
        return { suit, count, chance: suit === 'major' ? tarotGroupChance(n, 22, count) : Math.min(1, 4 * tarotGroupChance(n, 14, count)) };
      }).sort((a, b) => a.chance - b.chance);
      const [top, next] = groups;
      if (top.chance <= LEAN_CHANCE && top.chance < next.chance) out.push(fromPlaceCell(`lean:${top.suit}`, '수트 치우침', 85, `${n}장 가운데 ${SUIT_KO[top.suit]} ${top.count}장(우연히 이만큼 모일 확률 ${Math.round(top.chance * 100)}%)`, LEAN_CELLS[top.suit]));
      const down = list.filter((card) => card.down).length, p = Math.min(0.95, Math.max(0.05, Number(reversedRate) || 0.5));
      const turn = binomial(n, p, down, n) <= 0.13 ? 'inward' : binomial(n, p, 0, down) <= 0.13 ? 'outward' : '';
      if (turn) out.push(fromPlaceCell(`turn:${turn}`, '정·역 치우침', 70, `${n}장 가운데 역방향 ${down}장(이 상품의 역방향 비율 ${Math.round(p * 100)}%)`, LEAN_CELLS[turn]));
    }
    // '나' 자리가 코트 카드면 그 카드가 이미 역할까지 말한다.
    const court = me.code[0] !== 'M' && Number(me.code.slice(1)) > 10 ? null : list.find((card) => card.code[0] !== 'M' && Number(card.code.slice(1)) > 10 && !/상대|partner|other/iu.test(`${card.key || ''} ${card.position || ''}`));
    if (court) { const rank = Number(court.code.slice(1)); out.push(fromPlaceCell(`court:${rank}`, '코트 카드', 75, `${COURT_KO[rank]} ${name(court)}${court.position ? `(${court.position})` : ''}`, COURT_CELLS[rank])); }
    return assembleTraitProfile({ system: 'tarot', kbVersion: TAROT_TRAIT_KB_V2, candidates: out, dataQuality: { cards: n, selfIndex: self } });
  } catch {
    return null;
  }
}
