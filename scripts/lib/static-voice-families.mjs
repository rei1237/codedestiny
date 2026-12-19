// 결정적 상담의 표본 조립. 각 render() 는 실제 렌더러를 부르고, 손님 화면에 나오는 글만 장으로 옮긴다.
// 시각·난수에 흔들리지 않게 입력을 모두 고정한다.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildIjikReading } from '../../lib/tarot/ijik-reading.mjs';
import { buildCrystalSoulV3Reading } from '../../lib/tarot/crystal-soul-reading.mjs';
import { buildFallbackInterpretation, buildNumerologyContext, normalizeCardInput } from '../../lib/tarot/numerology-tarot.mjs';
import { buildLegacyReadingPayload, interpretTarotReading } from '../../lib/tarot/tarot-interpretation-engine.mjs';
import { getTarotCardByAnyId } from '../../lib/tarot/tarot-cards.mjs';
import { buildAuraLetter } from '../../worker/yeoni-beauty/aura.js';
import { buildSajuSectionHtml } from '../../worker/lib/saju-section/report.js';
import { turtleModule } from '../../apps/toss/canonical/turtle-oracle.mjs';
import { buildPremiumYearReading, drawPremiumYearCards } from '../../lib/tarot/tarot-year-premium.mjs';
import { buildAstroCelebSynastry, buildAstroDirectSynastry } from '../../worker/lib/astro-section/synastry.js';
import { EDITION_VOICE_FAMILIES } from './reading-edition-voice.mjs';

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

// 개인 일수는 로컬 달·날로 센다. 로컬 시각으로 만든 날이라 어느 시간대·어느 날 돌려도 같은 표본이 나온다.
const SAMPLE_DAY = new Date(2026, 11, 16, 12);

function numerology({ cards: picked = NUMBER_CARDS, topic = 'love', birthDate = '1992-04-17', now = SAMPLE_DAY } = {}) {
  const context = buildNumerologyContext({ birthDate, topic, now });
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

// 화면 스크립트를 통째로 읽는다(창이 열리기 전에는 화면을 만지지 않는다).
let animals;
function mbtiAnimals({ pair: [first, second] = ['INFJ', 'ESTP'] } = {}) {
  animals ||= vm.runInNewContext(`${readFileSync(new URL('../../js/astral-soul.js', import.meta.url), 'utf8')}\n;({ data: ASTRAL_DATA, read: getSynergyText })`, { window: {} });
  const mine = animals.data[first]; const partner = animals.data[second];
  const reading = animals.read(mine, partner);
  const plain = (text) => text.replace(/<[^>]+>/g, '');
  return {
    question: `${first}인 저와 ${second}인 그 사람은 잘 맞나요?`,
    chapters: [
      { role: 'temperament', title: `${mine.title} · ${mine.desc}`, paragraphs: [mine.layer1, mine.layer2, mine.layer3] },
      { role: 'answer', title: reading.title, paragraphs: [plain(reading.pros)] },
      { role: 'advice', title: '주의 포인트와 관계 유지 팁', paragraphs: [reading.cons, reading.advice] },
    ],
  };
}

const YEAR_CARDS = drawPremiumYearCards({ seed: 'static-voice', year: 2027 });

// 화면과 같은 순서: 한 해의 열쇠 → 총운 → 열두 달 → 분야 → 마지막 말.
function tarotYear({ cards = YEAR_CARDS } = {}) {
  const data = buildPremiumYearReading({ reading: spreadReading('yearly_twelve_card', cards, 'general', ''), year: 2027 });
  const { annualSummary: summary, annualOverview: overview, mainCardReading: main } = data;
  return {
    question: '2027년 나의 한 해는 어떻게 흐를까요?',
    chapters: [
      { role: 'answer', title: '올해의 열쇠', paragraphs: [summary.oneLineMessage, summary.summary, summary.coreAdvice] },
      { role: 'temperament', title: '올해의 핵심 카드', paragraphs: [main.basicMeaning, main.yearAppearance, main.brightSide, main.shadowSide, main.moneyMeaning, main.careerMeaning, main.relationshipMeaning, main.healthMeaning, main.combinationReading.summary, main.combinationReading.advice, main.avoidAttitude, main.bestUse] },
      { role: 'basis', title: '1년 총운', paragraphs: [overview.overallFlow, summary.overallMood, overview.recurringTheme, overview.cautionPattern, overview.openingPattern, overview.stance] },
      ...Object.values(data.categoryReadings).map((item) => ({ role: 'analysis', title: item.title, paragraphs: [item.reading, item.caution, item.action] })),
      { role: 'advice', title: '전환점과 행동', paragraphs: [...data.turningPoints.map((item) => `${item.meaning} ${item.advice}`), ...data.luckyActions] },
      { role: 'closing', title: '마지막 메시지', paragraphs: Object.values(data.finalMessage) },
    ],
    tarot: {
      cards: data.monthlyReadings.map((month) => ({ name: month.mainCard.nameKo, orientation: month.orientation, position: `${month.month}월`, reading: [month.overall, month.combinationReading.summary, month.triadReading, month.advice, month.flow, month.money, month.work, month.relationship, month.health, month.caution, month.action].join(' ') })),
      flow: data.yearNarrative.join(' '),
    },
  };
}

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

const ENTITIES = { '&middot;': '·', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&' };
/** 서버가 만든 결과 HTML 을 손님이 읽는 글로 편다. heading 에 맞는 줄에서 장을 나눈다. */
function htmlChapters(html, heading, opening) {
  const texts = html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '')
    .replace(/<(?:br|\/?(?:p|div|li|h\d|section|article|dt|dd|tr|td|th|summary|details|header|footer|nav|ul|ol|table|caption|button|strong))\b[^>]*>/g, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&(?:middot|nbsp|quot|#39|lt|gt|amp);/g, (entity) => ENTITIES[entity])
    .split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter((line) => /[가-힣]/.test(line));
  const chapters = [{ role: 'answer', title: opening, paragraphs: [] }];
  for (const line of texts) {
    if (heading.test(line)) chapters.push({ role: 'answer', title: line, paragraphs: [] });
    else chapters.at(-1).paragraphs.push(line);
  }
  return chapters.filter((chapter) => chapter.paragraphs.length);
}

const SEOUL = { name: '대한민국 (서울)', timezone: 'Asia/Seoul', longitude: 127, latitude: 37.6, baseTzOffset: 9 };
function ziweiCompat({ birth = { calendarDate: '1992-04-17', hour: 9, minute: 30 }, gender = 'M', partner = { date: '1994-08-21', time: '14:20' } } = {}) {
  const report = buildSajuSectionHtml({ featureKey: 'compat-ziwei-compatibility', birth, gender, name: '지우', lang: 'ko', now: new Date('2026-12-16T03:00:00Z'), partner: { ...partner, city: SEOUL } });
  return { question: '우리 두 사람은 잘 맞을까요?', chapters: htmlChapters(report.html, /^\d\. /, '리포트 제목').filter((chapter) => chapter.title !== '1. 관계의 큰 흐름2. 두 명반의 성향과 근거') };
}

function sukuyoCompat(part, { mine = 100, partner = 200 } = {}) {
  const report = buildSajuSectionHtml({ featureKey: 'compat-sukuyo-compatibility', lang: 'ko', gender: 'M', partnerGender: 'F', now: new Date('2026-12-16T03:00:00Z'), sukuyo: { mine: { moonEclipticLongitude: mine }, partner: { moonEclipticLongitude: partner } } });
  return { question: '이 사람과 나는 어떤 인연인가요?', chapters: htmlChapters(report[part], part === 'html' ? /^(?:판정 요약|인연 요약|핵심 구간|바로 쓸 관계 처방|주의 신호|누가 어느 자리에 서는가|관계 해설 14장|거리 수식자)/ : /^Section \d+/, '숙요 궁합') };
}

// 행성 황경만 고정한 가상 출생 하늘. 서버 Swiss 결과와 같은 모양이다.
export const sky = (longitudes, ascendant) => ({ planets: Object.fromEntries(Object.entries({ Mercury: 200, Jupiter: 130, Saturn: 289, Uranus: 276, Neptune: 282, Pluto: 226, ...longitudes }).map(([name, longitude]) => [name, { longitude, retrograde: false }])), ascendant: { longitude: ascendant } });
function astroSynastry(kind, { chart = sky({ Sun: 200.6, Moon: 148.9, Venus: 195.9, Mars: 74.2 }, 304), other = sky({ Sun: 355.8, Moon: 151.4, Venus: 338.2, Mars: 310.6 }, 62) } = {}) {
  const report = kind === 'celeb'
    ? buildAstroCelebSynastry({ chart, celebChart: other, celeb: { name: '뉴진스 하니', birth: '2004-10-06', hour: 12 } })
    : buildAstroDirectSynastry({ chart, partnerChart: other, partner: { name: '민지', date: '1992-03-16', time: '09:10', gender: 'F', tzOffsetHours: 9, latitude: 35.2, longitude: 129, cityLabel: '부산' } });
  const body = report.html.split('<div class="astro-syn-prompt-card"')[0];
  return { question: '이 사람과 나는 어떤 하늘 아래 만났나요?', chapters: htmlChapters(body, /^(?:한눈에 보기|💕 연애 궁합|🤝 비즈니스 궁합|✨ 영적 궁합|📊 점수는|⚡ 두 하늘|🏠 서로의 방|⚖️ 빛과 그림자)/u, '두 하늘') };
}

// 확장자 없는 import 를 쓰는 워커 모듈은 번들해서 실제 코드를 그대로 부른다.
let nakshatraModule;
const nakshatra = () => (nakshatraModule ||= (async () => {
  const { build } = await import('esbuild');
  const out = await build({
    stdin: { contents: "export { assembleNatalCodex } from './worker/lib/nakshatra-codex.js'; export { buildNakshatraMuhurta } from './worker/lib/nakshatra-muhurta.js'; export { assembleNakshatraCompat } from './worker/lib/nakshatra-compat.js'; export { getSukuyoByIndex } from './worker/lib/sukuyo-premium.js';", resolveDir: fileURLToPath(new URL('../../', import.meta.url)) },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
  });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
})());

// 2027-03-01 부터 60일. 달은 하루 13.18° 씩 옮겨 간다(가상 하늘, 오늘 날짜와 무관).
const muhurtaDays = (moon) => Array.from({ length: 60 }, (_, day) => {
  const date = new Date(Date.UTC(2027, 2, 1 + day));
  const moonLongitude = (moon + day * 13.18) % 360;
  return { date: date.toISOString().slice(0, 10), weekdayIndex: date.getUTCDay(), moonLongitude, sukuyoIndex: (Math.floor(moonLongitude / (360 / 27)) + 14) % 27 };
});
async function muhurta({ purposeKey = 'marriage', myMansionIndex = 17, myNakIndex = 3, moon = 211 } = {}) {
  const { buildNakshatraMuhurta } = await nakshatra();
  const report = buildNakshatraMuhurta({ purposeKey, myMansionIndex, myNakIndex, days: muhurtaDays(moon) });
  return {
    question: '언제 날을 잡으면 좋을까요?',
    chapters: [
      { role: 'answer', title: '가장 좋은 날', paragraphs: report.best.map((day) => day.reason) },
      ...(report.avoid.length ? [{ role: 'detail', title: '옮길 수 있으면 피할 날', paragraphs: report.avoid.map((day) => day.reason) }] : []),
      ...report.sections.map((section) => ({ role: 'detail', title: section.title, paragraphs: [section.keyInsight, ...section.paragraphs] })),
    ].filter((chapter) => chapter.paragraphs.length),
  };
}

async function nakshatraCompat({ a = 47, b = 231, genderA = 'female', genderB = 'male' } = {}) {
  const { assembleNakshatraCompat, getSukuyoByIndex } = await nakshatra();
  const person = (moonLon, gender) => { const index = (Math.floor(moonLon / (360 / 27)) + 14) % 27; return { moonLon, gender, sukuyo: { ...getSukuyoByIndex(index), index } }; };
  const { unified, india, dongyang } = assembleNakshatraCompat(person(a, genderA), person(b, genderB));
  return {
    question: '우리 두 사람은 어떤 인연인가요?',
    chapters: [
      { role: 'answer', title: unified.verdict, paragraphs: [unified.convergence, unified.divergence, `함께 이야기할 주제: ${unified.discussion.join(' · ')}`] },
      { role: 'detail', title: '인도 — 아쉬타쿠타', paragraphs: [india.verdict, india.orientation, ...india.items.map((item) => `${item.label} ${item.note}`), ...india.doshas] },
      { role: 'advice', title: '동양 — 숙요 격각', paragraphs: [`나 ${dongyang.roleActionGuide.meAction}`, `상대 ${dongyang.roleActionGuide.otherAction}`] },
    ],
  };
}

// 달 황경·상승점·행성만 고정한 가상 출생. 일본 구력 본명숙은 번호로 준다.
async function nakshatraBasic({ moonLon = 47, mansion = 3, ascendant = 100, timeUnknown = false, planets = { Sun: 12, Mars: 310, Mercury: 25, Jupiter: 95, Venus: 350, Saturn: 280, Rahu: 170, Ketu: 350 } } = {}) {
  const { assembleNatalCodex, getSukuyoByIndex } = await nakshatra();
  const codex = assembleNatalCodex({
    moonLon, birthUtc: new Date('1992-04-17T00:30:00Z'), now: new Date('2026-12-16T03:00:00Z'), timeUnknown,
    japaneseSukuyo: { ...getSukuyoByIndex(mansion), index: mansion, lunar: { convention: '구력' }, calculationBasis: '구력 생일' },
    rawChart: { ascendantSidereal: ascendant, planets: { Moon: moonLon, ...planets } },
  });
  const { unified, dongyang, india, lifeReading } = codex;
  return {
    question: '나는 어떤 별의 사람인가요?',
    chapters: [
      ...lifeReading.map((topic, index) => ({ role: index ? 'answer' : 'temperament', title: topic.title, paragraphs: [topic.sukuyo, topic.vedic, topic.action] })),
      { role: 'detail', title: unified.fusionTitle, paragraphs: [dongyang.easternExpert, india.indianExpert, unified.convergence, unified.divergence, unified.fusionReading].filter(Boolean) },
    ],
  };
}

// 번들에 넣기 어려운 화면 스크립트는 글을 만드는 구간만 잘라 그대로 돌린다(화면이 쓰는 바로 그 함수).
const slices = new Map();
function runSlice(path, [from, to], expose, globals = {}) {
  if (!slices.has(path)) {
    const source = readFileSync(new URL('../../' + path.split('#')[0], import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const start = source.indexOf(from); const end = source.indexOf(to, start);
    if (start < 0 || end < 0) throw new Error(`${path}: 글을 만드는 구간을 찾지 못했습니다.`);
    slices.set(path, vm.runInNewContext(`(()=>{${source.slice(start, end)}\n;return {${expose.join(',')}};})()`, globals));
  }
  return slices.get(path);
}

const RUNE_SECTION_COPY = { sectionTitleCore: '핵심 해석', sectionTitleRelationship: '관계의 흐름', sectionTitleWork: '일과 돈', sectionTitleCaution: '주의 신호' };
const RUNES = [['raidho', false], ['uruz', true], ['jera', false], ['laguz', false], ['mannaz', true], ['fehu', true], ['ansuz', false], ['isa', false], ['tiwaz', true], ['berkano', false], ['wyrd', false], ['ehwaz', false]];

function rune(count, { runes = RUNES } = {}) {
  const { RUNES_DATA, SPREAD_LABELS, buildSpreadInsight, getDetailedReading } = runSlice('StonehengeRune.jsx', ['const RUNES_DATA =', '// ─── MAIN COMPONENT'],
    ['RUNES_DATA', 'SPREAD_LABELS', 'buildSpreadInsight', 'getDetailedReading']);
  const picked = runes.slice(0, count).map(([id, isReversed]) => ({ ...RUNES_DATA.find((item) => item.id === id), isReversed }));
  const insight = buildSpreadInsight(picked, count);
  return {
    question: '지금 나에게 필요한 말은 무엇인가요?',
    chapters: [
      { role: 'answer', title: insight.title, paragraphs: [...insight.narrative, ...insight.points] },
      ...picked.map((item, index) => {
        const reading = getDetailedReading(item, SPREAD_LABELS[count]?.[index], RUNE_SECTION_COPY);
        return { role: 'detail', title: `${item.name} ${reading.direction}`, paragraphs: [reading.summary, reading.intro, reading.positionNote, ...reading.sections.map((section) => section.text), reading.mantra].filter(Boolean) };
      }),
    ],
  };
}

// '[제목]' 줄로 나뉜 신탁 글을 장으로 옮긴다.
const bracketChapters = (text, intro, roles = {}) => String(text).split(/\n(?=\[)/).map((block, index) => {
  const [head, ...rest] = lines(block);
  const titled = /^\[(.+)\]$/.exec(head);
  return { role: index ? roles[titled?.[1]] || 'detail' : 'answer', title: titled?.[1] || intro, paragraphs: titled ? rest : [head, ...rest] };
});

function ifa({ left = 4, right = 9, category = 'love' } = {}) {
  const engine = runSlice('public/ifa-oracle.html', ['const O = [', 'async function cast(){'], ['getInterp', 'CATEGORY_META', 'ODU_MARKS', 'setBits:(value)=>{bits=value}']);
  // 두 다리의 표식은 그 오두의 전통 무늬다(0 = 홑표식, 1 = 겹표식).
  engine.setBits([...engine.ODU_MARKS[left], ...engine.ODU_MARKS[right]].map(Number));
  return { question: '이 사람과의 관계는 어디로 가나요?', chapters: bracketChapters(engine.getInterp(left, right, category), '이파의 신탁') };
}

let turtleEngine;

async function juyuk({ question = '이 회사를 옮겨도 될까요?', seed = 7 } = {}) {
  turtleEngine ??= import('data:text/javascript;base64,' + Buffer.from(turtleModule()).toString('base64'));
  const reading = (await turtleEngine).castTurtle(question, seed);
  return {
    question,
    chapters: [
      { role: 'answer', title: reading.hexName, paragraphs: [reading.echo, reading.wisdom.summary, reading.wisdom.advice] },
      { role: 'detail', title: reading.relation.title, paragraphs: [reading.relation.text] },
      { role: 'advice', title: '비책', paragraphs: [reading.strategy, reading.change] },
      { role: 'detail', title: '다섯 갈래의 형세', paragraphs: reading.categories.map((row) => (row.up === row.lo ? `${row.label} 겉과 속이 하나: ${row.up}` : `${row.label} 겉: ${row.up} / 속: ${row.lo}`)) },
      { role: 'advice', title: reading.answer.title, paragraphs: [reading.answer.advice] },
      { role: 'detail', title: '갈무리', paragraphs: [reading.ending] },
    ],
  };
}

// 나침반 심화 3종 — 실제 계산 엔진과 화면 글을 함께 묶어 부른다.
let compassModule;
export const compassRuntime = () => (compassModule ||= (async () => {
  const { build } = await import('esbuild');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const out = await build({
    stdin: { contents: "export { computeDirectionField } from './app/destiny-compass/_engine/directionScore'; export { computeCrossroad } from './app/destiny-compass/_engine/crossroad'; export { totalOf } from './app/destiny-compass/_engine/sajuReading'; export { guessPathKind } from './app/destiny-compass/_lib/path-copy'; export { crossroadConsult, futureSimConsult, voyageConsult } from './app/destiny-compass/_lib/compass-consult';", resolveDir: root, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent', tsconfig: fileURLToPath(new URL('../../tsconfig.json', import.meta.url)), loader: { '.wasm': 'binary' },
  });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
})());
const COMPASS_INPUT = { birth: { birthDate: '1992-04-17', birthTime: '08:20', gender: 'female', calendarType: 'solar' }, answers: [], dateSeed: '2026-12-16', tarotCard: 17 };

async function compass(kind, { input = COMPASS_INPUT, a = '이직한다', b = '지금 회사에 남는다', kinds = { a: { direction: 'career', stance: 'move' }, b: { direction: 'career', stance: 'stay' } } } = {}) {
  const m = await compassRuntime();
  const field = await m.computeDirectionField(input);
  // 점수 내역(접힌 표)은 글이 아니라 근거 목록이라 표본에 싣지 않는다. 문구는 destiny-compass-grounded-scores.test.mjs 가 본다.
  const practice = (rows) => rows.map(({ period, action, why }) => ({ when: period, action, why }));
  if (kind === 'crossroads') {
    const result = m.computeCrossroad(field, a, b, kinds);
    const text = m.crossroadConsult(field, result);
    return { question: `‘${a}’와 ‘${b}’, 어느 쪽이 맞을까요?`, chapters: [text.temperament, text.answer, ...text.paths], practice: practice(text.practice) };
  }
  const text = kind === 'voyage' ? m.voyageConsult(field) : m.futureSimConsult(field);
  return {
    question: kind === 'voyage' ? '앞으로 3년, 내 삶은 어디로 흘러가나요?' : '언제 움직이면 좋을까요?',
    chapters: [text.temperament, ...text.phases.map((row) => ({ role: 'analysis', title: row.title, paragraphs: row.paragraphs })), text.answer],
    practice: practice(text.practice),
  };
}

const tableRows = (rows) => rows.map(({ period, action, why }) => ({ when: period, action: strip(action), why: why || '' }));
const strip = (text) => String(text).replace(/<[^>]+>/g, '').trim();

// 영국 홍차점 — 잔은 실제로 무작위로 뽑으므로, 표본은 저장된 잔 하나를 다시 여는 길로 만든다.
async function royalTea({ intent = 'love', drawn = 2026121601 } = {}) {
  const html = readFileSync(new URL('../../royal-tea-oracle.html', import.meta.url), 'utf8');
  const cut = (from, to) => { const start = html.indexOf(from); const end = html.indexOf(to, start + from.length); if (start < 0 || end < 0) throw new Error('royal-tea-oracle.html: ' + from); return html.slice(start, end); };
  class Fixed extends Date { constructor(...args) { super(...(args.length ? args : ['2026-12-16T03:00:00Z'])); } }
  const engine = vm.runInNewContext([cut('const SYMBOLS =', 'const canvas ='), cut('function getSymbolKeywords', 'function getDrinkerKey'), cut('function getKstDateKey', 'function setRoyalTeaPaymentPending'),
    'drawCup = () => drawn;', '({ INTENTS, buildCupMap, composeZoneReading, composePairing, composeWarning, composePrescription, composeCupOverview })'].join('\n'), { Date: Fixed, drawn, getDrinkerKey: () => 'sample' });
  const cup = engine.buildCupMap(intent);
  return {
    question: `${cup.intentLabel}의 물음으로 잔을 따랐어요.`,
    chapters: [
      { role: 'answer', title: cup.cupName, paragraphs: [...engine.composeCupOverview(cup)] },
      ...cup.readings.map((reading) => { const zone = engine.composeZoneReading(reading); return { role: 'detail', title: `${reading.zone.name} · ${reading.codex.ko}`, paragraphs: [zone.lead, zone.body, zone.bearing, zone.lens, zone.focus] }; }),
      { role: 'detail', title: '형상의 만남', paragraphs: [engine.composePairing(cup.rim, cup.wall).text, engine.composePairing(cup.wall, cup.base).text, ...cup.signs.map((sign) => sign.text)] },
      { role: 'advice', title: '노신사의 당부', paragraphs: [...engine.composeWarning(cup)] },
    ],
    practice: tableRows([...engine.composePrescription(cup)]),
  };
}

// 케멧 — 세 장을 이미 고른 뒤의 글이다(섞기는 js/oracle-kcg.js 가 실제 난수로 한다).
async function kemet({ spread = [2, 6, 10], category = 'love' } = {}) {
  const engine = runSlice('js/oracle-kcg.js', ['const KEMET_GODS =', 'function findKemetAiPromptPanel'], ['KEMET_GODS', 'buildKemetSynthesis']);
  const { buildKemetPractice } = runSlice('js/oracle-kcg.js#practice', ['function buildKemetPractice', 'function buildKemetSynthesis'], ['buildKemetPractice']);
  const gods = spread.map((index) => engine.KEMET_GODS[index]);
  return {
    question: '이 사람과 다시 이어질까요?',
    chapters: [
      { role: 'answer', title: '세 신의 합', paragraphs: lines(engine.buildKemetSynthesis(...gods, category).replace(/<br\s*\/?>/g, '\n')).map(strip).filter(Boolean) },
      ...gods.map((god, index) => ({ role: 'detail', title: god.god, paragraphs: [god.nileOracle, god.positional[['past', 'present', 'future'][index]], god[category]].map(strip) })),
    ],
    practice: tableRows(buildKemetPractice(gods)),
  };
}

// 전생 궁합 — 얼굴에서 잰 값만 고정한 가상 인물 둘.
let faceEngine;
export function loadFaceEngine() {
  if (!faceEngine) {
    const context = { window: {}, console };
    vm.runInNewContext(readFileSync(new URL('../../AnalysisEngine.js', import.meta.url), 'utf8'), context);
    faceEngine = context.window.faceAnalysisEngine;
  }
  return faceEngine;
}
async function pastLife({ mine = { faceRatio: 0.8, eyeSlant: -2, eyeDistRatio: 1.05, mouthCurve: 0.004, mouthRatio: 1.4, noseWidthRatio: 0.9, samjung: { upper: 0.33, middle: 0.3, lower: 0.37 } }, other = { faceRatio: 0.9, eyeSlant: 1, eyeDistRatio: 1.18, mouthCurve: 0, mouthRatio: 1.35, noseWidthRatio: 0.98, samjung: { upper: 0.29, middle: 0.28, lower: 0.43 } } } = {}) {
  const r = loadFaceEngine().calculatePastLifeCompatibility({ primaryAnimal: '사슴상', emoji: '🦌', extractedFeatures: mine }, { primaryAnimal: '곰상', emoji: '🐻', extractedFeatures: other });
  return {
    question: '우리는 전생에 어떤 사이였나요?',
    chapters: [
      { role: 'answer', title: r.subtitle, paragraphs: [r.summary] },
      ...r.sections.map((section) => ({ role: 'detail', title: section.title, paragraphs: [section.body] })),
      { role: 'detail', title: '이번 생의 관계 미션', paragraphs: [r.closing] },
    ],
    practice: tableRows([...r.practice]),
  };
}

// 오관·점 — 가상 얼굴 하나의 랜드마크와 얼굴색 화소에 점을 찍어, 화면이 쓰는 analyze() 를 그대로 돌린다.
const OGWAN_FACE = {
  2: [0.5, 0.585, -0.1], 6: [0.5, 0.47], 10: [0.5, 0.2], 152: [0.5, 0.8], 149: [0.42, 0.77, 0.06], 378: [0.58, 0.77, 0.06],
  234: [0.28, 0.5], 454: [0.72, 0.5], 127: [0.285, 0.43], 356: [0.715, 0.43], 132: [0.3, 0.62], 116: [0.33, 0.54], 345: [0.67, 0.54],
  55: [0.46, 0.405], 46: [0.335, 0.4], 52: [0.4, 0.383], 70: [0.345, 0.385], 107: [0.465, 0.39],
  285: [0.54, 0.405], 276: [0.665, 0.4], 282: [0.6, 0.383], 300: [0.655, 0.385], 336: [0.535, 0.39],
  133: [0.455, 0.455], 226: [0.345, 0.445], 159: [0.4, 0.436], 145: [0.4, 0.464],
  362: [0.545, 0.455], 446: [0.655, 0.445], 386: [0.6, 0.436], 374: [0.6, 0.464],
  168: [0.5, 0.44], 129: [0.445, 0.57], 358: [0.555, 0.57], 164: [0.5, 0.62],
  61: [0.42, 0.665], 291: [0.58, 0.665], 13: [0.5, 0.662], 14: [0.5, 0.668], 0: [0.5, 0.642], 17: [0.5, 0.692],
};
export const ogwanFace = (moved = {}) => Array.from({ length: 478 }, (_, index) => { const [x, y, z = 0] = moved[index] || OGWAN_FACE[index] || [0.5, 0.5]; return { x, y, z }; });
const BROWN = [120, 70, 45], BLACK = [40, 38, 38];
/** dots 가 null 이면 화소를 읽지 못한 사진이다. */
export async function ogwanReport({ face = ogwanFace(), aspect = 1, dots = [[345, BROWN], [2, BLACK]] } = {}) {
  const engine = loadFaceEngine(), size = 640;
  engine._moleSample = null;
  if (dots) {
    const data = new Uint8ClampedArray(size * size * 4).map((_, index) => [205, 170, 150, 255][index % 4]);
    for (const [at, color] of dots) for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) {
      if (x * x + y * y <= 9) data.set(color, ((Math.round(face[at].y * size) + y) * size + Math.round(face[at].x * size) + x) * 4);
    }
    engine._moleSample = { data, width: size, height: size };
  }
  const { JSDOM } = await import('jsdom');
  const { expertReportHtml } = await engine.analyze(face, null, aspect);
  engine._moleSample = null;
  const blocks = [...new JSDOM(expertReportHtml).window.document.body.firstElementChild.children];
  return { organs: blocks.find((node) => /오관\(五官\) 정밀 분석/.test(node.textContent)), moles: blocks.find((node) => /피부와 점\(痣\) 분석/.test(node.textContent)) };
}
function mayiDeep() {
  const engine = loadFaceEngine();
  const report = engine.readMayi(engine.extractGeometricFeatures(ogwanFace(), 1));
  return {
    question: '얼굴의 여러 자리를 함께 보면 어떤 흐름이 보이나요?',
    chapters: [
      { role: 'answer', title: report.title, paragraphs: [report.summary] },
      ...report.topics.map(({ title, observation, tradition, reading, advice }) => ({
        role: 'detail', title, paragraphs: [observation, tradition, reading, advice],
      })),
    ],
  };
}

async function ogwanMole(input) {
  const { organs, moles } = await ogwanReport(input);
  const text = (node) => node.textContent.replace(/\s+/g, ' ').trim();
  const leaves = (node) => [...node.querySelectorAll('div, p')].filter((item) => !item.querySelector('div, p')).map(text).filter(Boolean);
  return {
    question: '제 얼굴에서 무엇이 가장 먼저 보이나요?',
    chapters: [
      { role: 'answer', title: '다섯 자리에서 가장 멀리 나온 두 곳', paragraphs: [text(organs.querySelector('p'))] },
      ...[...organs.querySelectorAll('li')].map((item) => ({ role: 'detail', title: text(item.firstElementChild), paragraphs: [...item.children].slice(1).map(text) })),
      { role: 'detail', title: '피부와 점', paragraphs: leaves(moles).slice(1) },
    ],
    practice: [...organs.querySelectorAll('tr')].map((row) => ({ when: text(row.cells[0]), action: text(row.cells[1].firstChild), why: text(row.cells[1].lastElementChild) })),
  };
}

// 오늘의 운세 — 날짜와 하늘을 고정하고 서버가 쓰는 네 풀이를 그대로 부른다. 색·숫자는 카드 근거에서 나온다.
let todayModule;
async function todayHub({ birthDate = '1992-04-17', pillar = { stem: '庚', branch: '辰' }, natalMansion = 3, mansion = 12, sun = 239, moon = 47 } = {}) {
  const { build } = await import('esbuild');
  todayModule ??= build({
    stdin: { contents: "export { judgeSajuDayFortune } from './worker/lib/saju-day-fortune.js'; export { buildTodaySajuDetail } from './worker/lib/today-saju-detail.js'; export { calculateLifeBookAiSaju } from './worker/lib/life-book-ai-saju.js'; export { buildTodaySukuyoDetail } from './worker/lib/today-sukuyo-detail.js'; export { buildTodayNumberDetail } from './worker/lib/today-number-detail.js'; export { buildTodayVedicPublic, computePanchanga } from './worker/lib/today-vedic-detail.js'; export { getSukuyoByIndex } from './worker/lib/sukuyo-premium.js'; export { judgeDayFortune } from './worker/lib/sukuyo-relation-core.js'; export { hubVoice } from './worker/lib/today-hub-voice.js'; export { luckyForCard } from './lib/fortune/scroll-lucky.mjs';", resolveDir: fileURLToPath(new URL('../../', import.meta.url)) },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
  }).then((out) => import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`));
  const m = await todayModule;
  const natal = m.calculateLifeBookAiSaju({ birthDate, birthTime: '08:20', calendarType: 'solar', gender: 'female' });
  const verdict = m.judgeSajuDayFortune(natal, pillar, {});
  const star = (index) => ({ ...m.getSukuyoByIndex(index), index });
  const day = m.judgeDayFortune(natalMansion, mansion);
  const number = m.buildTodayNumberDetail({ month: 4, day: 17 }, { year: 2026, month: 12, day: 16 });
  const sky = m.buildTodayVedicPublic({ panchanga: m.computePanchanga({ sunLon: sun, moonLon: moon, weekday: 3 }), moonLon: moon });
  const rows = (detail) => detail.sections.flatMap((section) => [...(section.lines || []), ...(section.items || []).map((item) => item.note)]).filter(Boolean);
  const saju = m.buildTodaySajuDetail({ verdict, natal });
  const cards = [
    { system: 'saju', title: verdict.headline, anchor: verdict.anchor, detail: `내 일간 ${verdict.dayMasterKo} · 오늘 ${verdict.tenGod}`, remedy: saju.remedy, text: [verdict.advice, ...rows(saju)] },
    { system: 'sukuyo', title: day.headline, anchor: `오늘의 수(宿) · ${star(mansion).nameKo}(${star(mansion).nameHan})`, text: [day.advice, ...rows(m.buildTodaySukuyoDetail({ verdict: day, todayMansion: star(mansion), natalMansion: star(natalMansion) }))] },
    { system: 'vedic', title: sky.headline, anchor: sky.anchor, text: [sky.body, ...rows(sky)] },
    { system: 'number', personalized: true, title: number.headline, anchor: number.anchor, text: [number.body, ...rows(number)] },
  ].map((card) => ({ ...m.hubVoice(card), lucky: m.luckyForCard(card) }));
  return {
    question: '오늘 하루는 어떻게 흘러가나요?',
    chapters: cards.map((card, index) => ({ role: index ? 'detail' : 'answer', title: card.title, paragraphs: [...new Set([...card.text, card.lucky.why])] })),
    practice: tableRows(cards.map((card) => ({ period: { saju: '사주', sukuyo: '숙요', vedic: '베다', number: '수비학' }[card.system], action: card.lucky.practice, why: card.anchor }))),
  };
}

// 운명의 만남 장소 — 화면이 쓰는 명식 계산과 장소 엔진을 그대로 부른다. 질문 모음은 손님이 복사해 쓰는 지시문이라 글에 넣지 않는다.
let meetingModule;
export const meetingRuntime = () => (meetingModule ||= (async () => {
  const { build } = await import('esbuild');
  const out = await build({
    stdin: { contents: "export { generateDestinyMeetingPlaceResult, meetingChartStems } from './components/fortune/destiny-meeting-place/destinyMeetingPlaceEngine'; export { computeNatalFromInput } from './app/saju/animal-destiny/lib/sajuAdapter';", resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent', tsconfig: fileURLToPath(new URL('../../tsconfig.json', import.meta.url)),
  });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
})());
async function meetingPlace({ birthDate = '1992-04-17', birthTime = '08:20' } = {}) {
  const m = await meetingRuntime();
  const { dayStem, pillars, timeUnknown } = m.computeNatalFromInput({ birthDate, birthTime, calendarType: 'solar', gender: 'female' });
  const r = m.generateDestinyMeetingPlaceResult({ dayStem, pillars, timeUnknown });
  const plan = r.practicalPlan;
  return {
    question: '내 인연은 어디에서 만나나요?',
    chapters: [
      { role: 'answer', title: r.summary.title, paragraphs: [r.summary.oneLine, r.energyProfile.needReason] },
      ...r.recommendedPlaces.map((place) => ({ role: 'detail', title: place.name, paragraphs: [`${place.sceneDescription} ${place.reason}`, place.baziInsight, `${place.fitStrategy} ${place.avoidWhen}`, `${place.ritual} ${place.actionTip}`, place.conversationOpener].filter(Boolean) })),
      { role: 'detail', title: '타이밍', paragraphs: [r.luckyTiming.explanation] },
      { role: 'detail', title: '도시 무드 추천', paragraphs: r.recommendedCountries.slice(0, 2).map((city) => `${city.country} ${city.cities.join(' · ')} — ${city.reason}`) },
      { role: 'advice', title: '주의할 흐름', paragraphs: [r.avoidGuide.reason, plan.toneReminder] },
    ],
    practice: tableRows([['오늘', plan.todayAction], ['이번 주', plan.thisWeekAction], ['이번 달', plan.thisMonthAction], ['원정 플랜', plan.travelAction]].map(([period, action]) => ({ period, action }))),
  };
}

// 베다 아쉬타쿠타 — 화면이 쓰는 calcCompatibility 를 그대로 부른다.
let vedicPage;
export async function vedicKoota(a, b) {
  vedicPage ??= import('../../apps/toss/canonical/vedic-reading.mjs').then(({ vedicReadingModule }) => import('data:text/javascript;base64,' + Buffer.from(vedicReadingModule()).toString('base64')));
  const page = await vedicPage;
  const chart = ({ lon, gender }) => ({ f: { gender }, nak: { name: KOOTA_NAKS[Math.floor(lon / (360 / 27))] }, rasi: { planets: { Moon: { lon, sign: KOOTA_SIGNS[Math.floor(lon / 30)] } } } });
  return page.calcCompatibility(chart(a), chart(b));
}
const KOOTA_NAKS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const KOOTA_SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
async function vedicCompat({ a = { lon: 47, gender: 'F' }, b = { lon: 231, gender: 'M' } } = {}) {
  const r = await vedicKoota(a, b);
  return {
    question: '우리 두 사람의 달은 서로 맞나요?',
    chapters: [
      { role: 'answer', title: r.verdict, paragraphs: r.overallReason.split('<br>').map(strip) },
      { role: 'detail', title: '여덟 자리', paragraphs: r.breakdown.map((row) => `${row.n} ${row.why}`) },
      { role: 'advice', title: '달이 건네는 말', paragraphs: [strip(r.advice)] },
    ],
    practice: tableRows([...r.practice]),
  };
}

export const STATIC_VOICE_FAMILIES = Object.freeze({
  'royal-tea': { narrator: '연이', render: royalTea },
  'kemet-oracle': { narrator: '연이', render: kemet },
  'pastlife-compat': { narrator: '연이', render: pastLife },
  'ogwan-mole': { narrator: '연이', render: ogwanMole },
  'mayi-deep': { narrator: '연이', render: mayiDeep },
  'today-hub': { narrator: '연이', render: todayHub },
  'meeting-place': { narrator: '연이', render: meetingPlace },
  'vedic-compat': { narrator: '윤달', render: vedicCompat },
  'compass-crossroads': { narrator: '연이', render: (input) => compass('crossroads', input) },
  'compass-future': { narrator: '연이', render: (input) => compass('future', input) },
  'compass-voyage': { narrator: '연이', render: (input) => compass('voyage', input) },
  'juyuk-turtle': { narrator: '서한비', render: juyuk },
  'ifa-oracle': { narrator: '윤달', render: ifa },
  'rune-single': { narrator: '윤달', render: (input) => rune(1, input) },
  'rune-triad': { narrator: '윤달', render: (input) => rune(3, input) },
  'rune-deep': { narrator: '윤달', render: (input) => rune(5, input) },
  'rune-yearly': { narrator: '윤달', render: (input) => rune(12, input) },
  'nakshatra-basic': { narrator: '윤달', render: nakshatraBasic },
  'nakshatra-muhurta': { narrator: '윤달', render: muhurta },
  'nakshatra-compat': { narrator: '윤달', render: nakshatraCompat },
  'tarot-ijik': { narrator: '연이', render: ijik },
  'tarot-crystal': { narrator: '연이', render: crystal },
  'tarot-numerology': { narrator: '연이', render: numerology },
  'mbti-animals': { narrator: '연이', render: mbtiAnimals },
  'tarot-year': { narrator: '연이', render: tarotYear },
  'tarot-reunion': { narrator: '연이', render: reunion },
  'yeoni-beauty': { narrator: '연이', render: aura },
  'ziwei-compat': { narrator: '무성', render: ziweiCompat },
  'astro-synastry': { narrator: '윤달', render: (input) => astroSynastry('celeb', input) },
  'astro-direct-synastry': { narrator: '윤달', render: (input) => astroSynastry('direct', input) },
  'sukuyo-compat': { narrator: '서한비', render: (input) => sukuyoCompat('html', input) },
  'sukuyo-precision': { narrator: '서한비', render: (input) => sukuyoCompat('precisionHtml', input) },
  ...EDITION_VOICE_FAMILIES,
});
