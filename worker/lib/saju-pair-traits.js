// 두 사람의 사주를 함께 읽는 상담(고급 궁합·라이트 궁합·바람끼)이 쓰는 성향 묶음(2026-12-17 2-3b, docs/context/trait-first.md "상담 묶음").
// 묶음을 만들고 읽는 일은 consultation-trait-pack.js·consultation-trait-lines.js 가 한다. 여기에는 두 사람을 한 장에서 잇는 순서만 둔다.
// 🔴 묶음이 없는 기록은 빈 배열과 ''만 받는다. 예전 지시문은 글자 하나 바뀌지 않는다.
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackLines, traitPackOf, traitPackOn } from './consultation-trait-pack.js';
import { systemTraitProfile } from './consultation-trait-source.js';
import { TRAIT_FIRST_META_V2 } from './trait-profile/index.js';

/**
 * 새 한국어 상담이 시작할 때 한 번 만들어 저장할 값. 켜지지 않았거나 만들 수 없으면 null — 예전 방식으로 시작한다.
 * 상대의 명식이 모자라면 상대 묶음만 빠진다. self 를 안 주면 상대 한 사람만 읽는 상담이다.
 * @param {{locale?:string, self?:object, partner?:object, chapters?:object[], partnerChapters?:object[], speech?:string}} input self·partner 는 {pillars, timeUnknown}
 * @returns {null|{traitFirst:string, answerVoice:string, traitPacks:{self?:object, partner?:object}}}
 */
export function startSajuPairReading(env, id, { locale = 'ko', self, partner, chapters = [], partnerChapters = [], speech = 'haeyo' }) {
  if (!traitPackOn(env, id, locale)) return null;
  const build = (source, rows, subject) => (source && rows.length ? buildTraitPack({ profiles: [systemTraitProfile('saju', source)], chapters: rows, speech, subject }) : null);
  const own = build(self, chapters, 'self');
  if (self && !own) return null;
  const other = build(partner, partnerChapters, 'partner');
  if (!own && !other) return null;
  return { traitFirst: TRAIT_FIRST_META_V2, answerVoice: TRAIT_PACK_VOICE, traitPacks: { ...(own ? { self: own } : {}), ...(other ? { partner: other } : {}) } };
}
export const sajuPairReadingOf = (reading) => (traitPackOf(reading?.traitPacks?.self || reading?.traitPacks?.partner) ? reading : null);

const THEN = '이어서 상대를 알아본다.';
const meet = (me) => `- 두 사람을 잇는 순서: ${me}을 알아본다 → 상대를 알아본다 → 두 성향이 한자리에서 만날 때 생기는 일을 장면으로 푼다 → 이 관계에서 궁금해하는 것에 답한다. 두 사람의 대표 성향이 같으면 같은 결을 지닌 두 사람이라고 한 번만 말한다. 상대의 속마음은 사실처럼 말하지 않는다.`;
/** 장 하나의 지시문 줄. @param {{level?:0|1|2, then?:string, me?:string}} [options] then 은 상대 묶음이 없을 때 첫 장이 이어 갈 일, me 는 그 상담의 지시문이 손님을 부르는 말('본인'·'당신'). */
export function sajuPairLines(reading, id, { level = 0, then, me = '본인' } = {}) {
  const asOwn = (line) => line.replaceAll('상담자가', `${me}이`).replaceAll('상담자를', `${me}을`);
  const packs = sajuPairReadingOf(reading)?.traitPacks;
  if (!packs) return [];
  const partner = traitPackOf(packs.partner), other = partner?.rows[id] ? traitPackLines(partner, id, { level, whose: '상대' }).map(asOwn) : [];
  if (!packs.self) return traitPackLines(partner, id, { level }).map(asOwn);
  if (!partner) return traitPackLines(packs.self, id, { level, then });
  const own = packs.self.rows[id] || !other.length ? traitPackLines(packs.self, id, { level, whose: me, then: THEN }) : [];
  // 쓰는 법은 두 사람에게 같은 말이라 한 번만 싣는다.
  return [...own, ...(own.some((line) => line.startsWith('- 쓰는 법:')) ? other.filter((line) => !line.startsWith('- 쓰는 법:')) : other), ...(id === packs.self.opening ? [meet(me)] : [])];
}
/** 다 쓴 장에 빠진 성향을 채울 문단. 본인, 상대 순서다. 이미 있으면 빈 배열이고, 이 값으로 장을 거부하지 않는다. */
export function missingSajuPairTraits(reading, id, text, spoken = '') {
  const packs = sajuPairReadingOf(reading)?.traitPacks;
  if (!packs) return [];
  const own = missingTraitText(packs.self, id, text, spoken);
  return [['self', own], ['partner', missingTraitText(packs.partner, id, text, `${spoken} ${own}`)]].flatMap(([who, value]) => (value ? [{ who, text: value }] : []));
}
