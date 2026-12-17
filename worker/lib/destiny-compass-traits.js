// 나침반 심층 리포트의 성향 묶음(2026-12-17 2-3b, docs/context/trait-first.md "상담 묶음"). 새 배달 2판 세션이 시작할 때 한 번 저장한다.
// 근거는 화면이 계산해 보낸 확정값이다. 사주는 네 기둥, 타로는 뽑은 카드를 그 표에서 읽고, 자미와 숙요는 시드의 생년월일시로 다시 세운 뒤
// 🔴 화면 확정값(명궁 주성·본명숙)과 같을 때만 쓴다. 다르면 그 체계의 성향만 뺀다 — 한 리포트가 두 명반을 말하지 않게 한다.
// 🔴 시드 원문(생년월일시)은 저장하지 않는다. 묶음에는 원고 문장과 근거 이름만 남는다.
// 베다는 이 상품에서 태어난 요일만 계산하므로 성향 근거로 쓰지 않는다.
import { validateCompassSection } from './destiny-compass-report-contract.js';
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackOf, traitPackOn } from './consultation-trait-pack.js';
import { systemTraitProfile } from './consultation-trait-source.js';
import { natalMansionFromBirth } from './natal-mansion.js';
import { TRAIT_FIRST_META_V2, sukuyoTraitProfileV2 } from './trait-profile/index.js';
import { calculateZiweiAiChart } from './ziwei-ai-chart.js';

// 첫 장은 여러 체계가 함께 가리키는 성향, 체계 장은 그 체계의 다른 성향 하나, 뒤 장은 주제에 맞는 성향 하나로 연다.
// 겹침·항로·기회 장은 계산된 흐름이 주제라 성향을 되풀이하지 않는다.
const CHAPTERS = [{ id: 'opening' }, { id: 'saju_reading', system: 'saju' }, { id: 'ziwei_reading', system: 'ziwei' }, { id: 'sukuyo_reading', system: 'sukuyo' },
  { id: 'tarot_vara_reading', system: 'tarot' }, { id: 'blocked_and_care', topic: 'mind' }, { id: 'action_plan', topic: 'decision' }];
const STEMS = ['갑을병정무기경신임계', '甲乙丙丁戊己庚辛壬癸'], BRANCHES = ['자축인묘진사오미신유술해', '子丑寅卯辰巳午未申酉戌亥'];
const PILLARS = [['year', '연주'], ['month', '월주'], ['day', '일주'], ['hour', '시주']];
// app/destiny-compass/_engine/adapters/tarotAdapter.ts 의 카드 이름과 순서(0~21)
const MAJORS = ['바보', '마법사', '여사제', '여황제', '황제', '교황', '연인', '전차', '힘', '은둔자', '운명의 수레바퀴', '정의', '매달린 사람', '죽음', '절제', '악마', '탑', '별', '달', '태양', '심판', '세계'];

const itemOf = (pack, id) => (pack?.systems || []).flatMap((row) => row.items || []).find((item) => item.id === id);
const hanja = (text) => { const at = [STEMS[0].indexOf(text[0]), BRANCHES[0].indexOf(text[1])]; return at.includes(-1) ? null : STEMS[1][at[0]] + BRANCHES[1][at[1]]; };

function sajuProfile(pack) {
  const detail = String(itemOf(pack, 'saju.pillars')?.detail || '');
  const pillars = Object.fromEntries(PILLARS.map(([key, label]) => [key, new RegExp(`${label} ([가-힣]{2})`, 'u').exec(detail)?.[1]]).filter(([, text]) => text).map(([key, text]) => [key, hanja(text)]));
  return pillars.year && pillars.month && pillars.day ? systemTraitProfile('saju', { pillars, timeUnknown: !pillars.hour }) : null;
}
function tarotProfile(pack) {
  const name = String(itemOf(pack, 'tarot.card')?.term || '').replace(/\(정위\)$/u, ''), index = MAJORS.indexOf(name);
  return index < 0 ? null : systemTraitProfile('tarot', { cards: [{ code: `M${String(index).padStart(2, '0')}`, orientation: 'upright', key: 'today' }] });
}
/** directionScore.ts buildSeed 의 앞 다섯 칸. 모양이 다르면 null(자미·숙요만 뺀다). */
function seedBirth(seed) {
  const [birthDate, birthTime, gender, calendarType, leap] = String(seed || '').split('~');
  return /^\d{4}-\d{2}-\d{2}$/u.test(birthDate) && ['solar', 'lunar'].includes(calendarType)
    ? { birthDate, birthTime: /^\d{1,2}:\d{2}$/u.test(birthTime) ? birthTime : '', gender: gender === 'female' ? 'female' : 'male', calendarType, isLeapMonth: leap === '1' } : null;
}
const starList = (stars) => [...stars].sort().join('·');
async function ziweiProfile(pack, birth) {
  if (!birth?.birthTime) return null;
  try {
    const chart = await calculateZiweiAiChart({ birthInfo: { ...birth, birthTimeUnknown: false } }, { year: 2000 });
    const own = (chart.palaces || []).find((row) => row.name === '명궁')?.mainStars;
    const shown = String(itemOf(pack, 'ziwei.ming')?.term || '').replace(/^명궁\s*/u, '').split('·').filter((name) => name && name !== '무주성');
    return own && starList(own) === starList(shown) ? systemTraitProfile('ziwei', chart) : null;
  } catch {
    return null;
  }
}
function sukuyoProfile(pack, birth) {
  const mansion = birth && natalMansionFromBirth({ ...birth, birthTimeUnknown: !birth.birthTime });
  return mansion && String(itemOf(pack, 'sukuyo.mansion')?.term || '').includes(`(${mansion.mansionCh}宿)`) ? sukuyoTraitProfileV2(mansion) : null;
}

/** 켜지지 않았거나 만들 수 없으면 null — 예전 방식으로 시작한다. @param {{field:object, evidencePack:object}} input 시드 원문이 남아 있는 정규화된 입력 */
export async function startCompassReading(env, input, locale = 'ko') {
  if (!traitPackOn(env, 'destiny-compass', locale)) return null;
  try {
    const { evidencePack: pack, field } = input, birth = seedBirth(field?.seed);
    const traitPack = buildTraitPack({ profiles: [sajuProfile(pack), await ziweiProfile(pack, birth), sukuyoProfile(pack, birth), tarotProfile(pack)], chapters: CHAPTERS });
    return traitPack && { traitFirst: TRAIT_FIRST_META_V2, answerVoice: TRAIT_PACK_VOICE, traitPack };
  } catch {
    return null;
  }
}
export const compassReadingOf = (reading) => (traitPackOf(reading?.traitPack) ? reading : null);

/** 조립이 끝난 뒤 빠진 성향을 채운다. 리포트 금지어에 걸리는 문장은 덜어 내고, 여는 말만 남으면 본문을 그대로 둔다. */
export function withCompassTraits(reading, spec, body, spoken) {
  const missing = missingTraitText(reading?.traitPack, spec.key, body, spoken).split(/(?<=[.!?])\s+/u)
    .filter((sentence) => sentence && !validateCompassSection(sentence, { spec, allowedLabels: [], lengthRepair: true }).length);
  return missing.length > 1 ? `${missing.join(' ')}\n\n${body}` : body;
}
