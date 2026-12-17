// 애니멀 토템의 "알아봐 주기 먼저"(2026-12-17 2-5b, docs/context/trait-first.md). 새 한국어 상담이 시작할 때 한 번 정해 기록에 저장한다.
// 출생 정보를 함께 준 상담은 사주 성향 프로필 2판의 대표 성향으로 사람을 알아보고, 없으면 뽑힌 동물이 비추는 지금의 마음을 알아본다.
// 🔴 토템 본문은 사주 용어를 쓰면 그 칸을 버린다(animal-totem.js KO_FORBIDDEN). 그래서 성향 줄에서 근거 이름을 떼고 뜻만 싣는다(sibyl-traits.js 선례).
// 🔴 출생 원문은 저장하지 않는다. 묶음에는 원고 문장만 남는다.
import { calculateNatalSaju } from '../../lib/korean-calendar/natal.js';
import { buildTraitPack, missingTraitText, traitPackLines, traitPackOf } from './consultation-trait-pack.js';
import { systemTraitProfile } from './consultation-trait-source.js';
import { recognitionBlock } from './recognition-first.js';

/** 출생 정보로 만든 성향 묶음. 날짜가 없거나 계산하지 못하면 null — 뽑힌 동물로 알아본다. */
export function totemTraitPack(birth) {
  try {
    if (!birth || typeof birth !== 'object' || !birth.birthDate) return null;
    const calendarType = String(birth.calendarType || 'solar').startsWith('lunar') ? (birth.isLeapMonth === true ? 'lunar_leap' : 'lunar') : 'solar';
    const time = /^(\d{1,2}):(\d{2})$/u.exec(String(birth.birthTime || '').trim());
    const natal = calculateNatalSaju({ birthDate: String(birth.birthDate).slice(0, 10), birthTime: time ? `${time[1].padStart(2, '0')}:${time[2]}` : '', calendarType });
    const timeUnknown = natal.calculationMeta.timeUnknown === true;
    return buildTraitPack({ profiles: [systemTraitProfile('saju', { pillars: { ...natal.pillars, hour: timeUnknown ? null : natal.pillars.hour }, timeUnknown })], chapters: [{ id: 'opening' }] });
  } catch {
    return null;
  }
}

const plain = (line) => line.replace(/\s*\((?:근거: )?사주 · .*?\)(?=:\s|$)/u, '').replace(' 근거 괄호 속 체계 이름을 바꿔 부르지 않고, 용어는 쉬운 말로 푼다.', '');
const OLD_OPENING = '- opening: 2~3문장. 질문을 받아 안는 인사. 카드 이름은 여기서 나열하지 않는다.';
const PICK = ['present_energy', 'heart', 'today_guide', 'gift'];

/** 새 판의 사용자 지시문. 예전 지시문의 opening 줄만 바꾸고 알아보는 근거를 뒤에 붙인다. */
export function totemRecognitionPrompt(prompt, input, traitPack, slotLabel = (slot) => slot) {
  const pack = traitPackOf(traitPack);
  const card = PICK.map((slot) => input.cards.find((row) => row.slot === slot)).find(Boolean) || input.cards[0];
  const opening = pack
    ? '- opening: 2~3문장. 인사 없이 아래 [타고난 성향 근거]의 대표 성향으로 이 사람을 알아보는 말(생활 장면 → 남들이 오해하는 점 → 속으로 지키려던 마음)로 시작한다. 체계 이름·한자·전문용어는 쓰지 않는다. 카드 이름은 여기서 나열하지 않는다.'
    : `- opening: 2~3문장. 인사 없이 '${card.animalName}'가 비추는 지금의 마음을 알아보는 말로 시작하고, 이어서 질문을 받아 안는다. 카드 이름은 이 한 마리만 쓰고 나열하지 않는다.`;
  const recognition = pack
    ? [...traitPackLines(pack, 'opening', { level: 1, then: 'question_answer 첫 문단에서 장점과 약점·도움이 되는 행동을 짧게 잇고 뽑힌 동물로 넘어간다.' }).map(plain),
      '- 성향은 태어난 결이고, 동물 카드는 지금의 마음이다. 둘을 섞어 카드로 성격을 단정하지 않는다.'].join('\n')
    : recognitionBlock('뽑힌 동물이 비추는 지금의 마음', [`'${slotLabel(card.slot)}' 자리의 ${card.animalName}: ${card.essence || ''}`],
      'opening 에서 이 근거로 지금 이 사람이 붙든 마음을 한두 문장으로 알아본다. 타고난 성격이라고 부르지 않는다.');
  return `${prompt.replace(OLD_OPENING, opening)}\n\n${recognition}`;
}

/** 보여 줄 opening. 대표 성향이 빠졌을 때만 저장한 문장을 앞에 더한다. 금지어에 걸리거나 실패하면 그대로다. */
export function totemOpeningToShow(narrative, traitPack, forbidden = []) {
  try {
    if (!narrative || !traitPackOf(traitPack)) return narrative;
    const extra = missingTraitText(traitPack, 'opening', narrative.opening, narrative.question_answer);
    if (!extra || forbidden.some((pattern) => pattern.test(extra))) return narrative;
    return { ...narrative, opening: `${extra} ${narrative.opening}` };
  } catch {
    return narrative;
  }
}
