// 결정적 상담의 표본 조립. 각 render() 는 실제 렌더러를 부르고, 손님 화면에 나오는 글만 장으로 옮긴다.
// 시각·난수에 흔들리지 않게 입력을 모두 고정한다.
import { buildIjikReading } from '../../lib/tarot/ijik-reading.mjs';
import { buildCrystalSoulV3Reading } from '../../lib/tarot/crystal-soul-reading.mjs';
import { buildFallbackInterpretation, buildNumerologyContext, normalizeCardInput } from '../../lib/tarot/numerology-tarot.mjs';
import { buildLegacyReadingPayload, interpretTarotReading } from '../../lib/tarot/tarot-interpretation-engine.mjs';
import { getTarotCardByAnyId } from '../../lib/tarot/tarot-cards.mjs';
import { buildAuraLetter } from '../../worker/yeoni-beauty/aura.js';

const lines = (value) => String(value || '').split(/\n+/).map((line) => line.trim()).filter(Boolean);
export const drawn = (spec) => spec.map(([id, orientation]) => {
  const card = getTarotCardByAnyId(id);
  return { id: card.code, cardId: card.code, code: card.code, nameKr: card.nameKo, nameKo: card.nameKo, nameEn: card.nameEn, orientation };
});
const CAREER = [['M08', 'upright'], ['M11', 'reversed'], ['M16', 'upright'], ['M07', 'upright'], ['M09', 'reversed'], ['M14', 'upright'], ['M19', 'upright']];

function ijik({ cards = drawn(CAREER) } = {}) {
  const blocks = buildIjikReading(cards).reading.split('✦ ').map(lines).filter((block) => block.length > 1);
  const cardBlocks = blocks.filter((block) => /^카드 \d+ ·/.test(block[0]));
  const flow = blocks.find((block) => block[0] === '일곱 장의 흐름').slice(1).join(' ');
  return {
    question: '지금 회사를 옮겨도 될까요?',
    chapters: blocks.filter((block) => !cardBlocks.includes(block) && block[0] !== '일곱 장의 흐름')
      .map((block, index) => ({ role: index ? 'advice' : 'answer', title: block[0], paragraphs: block.slice(1).filter((line) => !/^━+$/.test(line)) })),
    tarot: {
      cards: cardBlocks.map((block, index) => ({ name: cards[index].nameKo, orientation: cards[index].orientation, position: block[0].split(' · ')[1], reading: block.slice(2).filter((line) => !/^━+$/.test(line)).join(' ') })),
      flow,
    },
  };
}

const FIVE = [['M06', 'upright'], ['M14', 'upright'], ['M18', 'reversed'], ['M02', 'upright'], ['M19', 'upright']];

function crystal({ cards = drawn(FIVE), gem = 'amethyst' } = {}) {
  const { readingData: data } = buildCrystalSoulV3Reading({ gem, cards });
  return {
    question: '오늘 마음이 흔들리는 이유가 무엇일까요?',
    chapters: [{ role: 'answer', title: data.gem_name, paragraphs: [data.synthesis.gem_profile, data.synthesis.gem_message] }],
    tarot: {
      cards: data.cards.map((card) => ({ name: card.card_name, orientation: card.orientation, position: card.pos_name, reading: [card.reading, card.gem_reading, card.gem_focus, card.gem_shadow, card.gem_alignment].join(' ') })),
      flow: data.synthesis.body,
    },
  };
}

const NUMBER_CARDS = [{ id: 1 }, { id: 11 }, { id: 3, orientation: 'reversed' }, { id: 7, orientation: 'reversed' }, { id: 10 }];

function numerology({ cards: picked = NUMBER_CARDS, topic = 'love', birthDate = '1992-04-17' } = {}) {
  const context = buildNumerologyContext({ birthDate, topic });
  const cards = normalizeCardInput(picked, topic);
  const reading = buildFallbackInterpretation({ numerology: context, cards, topic, name: '지우', question: '이 사람과 계속 만나도 될까요?' });
  return {
    question: reading.userQuestion,
    chapters: [
      { role: 'temperament', title: '숫자가 비추는 성향', paragraphs: [reading.numerologyReading, ...reading.numerologyInsight.relevantNumbers.map((item) => item.relevance)] },
      { role: 'answer', title: reading.quintessence.cardName, paragraphs: [reading.quintessence.headline, reading.quintessence.summary] },
      { role: 'advice', title: '지금 흐름과 다음 걸음', paragraphs: [reading.synthesis.currentSituation, reading.synthesis.likelyDirection, reading.counselorClosing] },
    ],
    tarot: {
      cards: reading.cards.map((card) => ({ name: card.cardName, orientation: card.orientation, position: card.positionTitle, reading: [card.numerologyBridge, card.directMeaning, card.contextualInterpretation, card.caution, card.practicalAdvice].join(' ') })),
      flow: reading.cardStory,
    },
  };
}

const spreadReading = (spreadId, cards, questionType, userQuestion) => {
  const raw = interpretTarotReading({ serviceKey: 'tarot-reading', spreadId, questionType, drawnCards: cards, userQuestion });
  return buildLegacyReadingPayload(raw, { spreadId, questionType, drawnCards: cards });
};

function reunion({ cards = drawn(FIVE) } = {}) {
  const reading = spreadReading('reunion_lighthouse_five_card', cards, 'reunion', '헤어진 사람과 다시 만날 수 있을까요?');
  return {
    question: '헤어진 사람과 다시 만날 수 있을까요?',
    chapters: [
      { role: 'answer', title: '등대의 첫 불빛', paragraphs: [reading.opening, reading.summary.reunionChanceLabel, reading.summary.partnerState, reading.summary.bestContactTiming] },
      { role: 'advice', title: '다가가기 전에', paragraphs: [reading.finalGuide.shouldContactNow, reading.finalGuide.avoidThis, reading.finalGuide.nextSevenDays] },
    ],
    tarot: {
      cards: reading.positions.map((item) => ({ name: item.cardNameKo, orientation: item.orientation, position: item.title, reading: [item.cardMeaning, item.reunionInterpretation, item.caution, item.advice].join(' ') })),
      flow: reading.lighthouseGuidance,
    },
  };
}

// 홍염살·문창귀인이 함께 있는 사진관 편지. 조리법은 재료·도구 표라 상담 글에서 뺀다.
function aura({ theme = { candidates: ['fire', 'wood'] }, counts = { wood: 3, fire: 1, earth: 2, metal: 2, water: 1 }, stars = [{ id: 'munchang', position: 'day' }, { id: 'hongyeom', position: 'month' }], preferences = { routineMinutes: 10, texturePreference: 'light' } } = {}) {
  const { letter } = buildAuraLetter(theme, { counts, stars }, preferences);
  return {
    question: '나에게 어울리는 색과 분위기는 무엇인가요?',
    chapters: letter.chapters.map((chapter) => ({ role: chapter.id === 'elements' ? 'temperament' : 'answer', title: chapter.title, paragraphs: chapter.sections.flatMap((section) => section.paragraphs) })),
  };
}

export const STATIC_VOICE_FAMILIES = Object.freeze({
  'tarot-ijik': { narrator: '연이', render: ijik },
  'tarot-crystal': { narrator: '연이', render: crystal },
  'tarot-numerology': { narrator: '연이', render: numerology },
  'tarot-reunion': { narrator: '연이', render: reunion },
  'yeoni-beauty': { narrator: '연이', render: aura },
});
