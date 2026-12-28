// FLOW_V2 상품 상세의 "받는 것" 그림 카드와 "이렇게 진행돼요" 3단계 그림. 화면은 이 표를 그리기만 한다.
// 문구는 catalog 사전(저작 i18n/authored/catalog-03.json)의 키로만 가리킨다:
//   카드  catalog.benefits.<상품 id>.c<번호>.title|text
//   단계  catalog.flow.steps.label.input|reading|result, catalog.flow.steps.reading.<상품 id>
// 그림은 이미 있는 자산만 쓴다. 한 상품 안(카드 + 단계)에서 같은 그림을 두 번 쓰지 않고,
// 캐릭터가 주인공인 그림은 그 상품의 진행자일 때만 쓴다(사물 그림은 어디서나).

/** @typedef {{ src: string, w: number, h: number, fit?: 'cover', pos?: string }} GuideArt */
/** @typedef {{ art: GuideArt, titleKey: string, textKey: string }} BenefitCard */
/** @typedef {{ id: 'input' | 'reading' | 'result', art: GuideArt, labelKey: string, textKey: string | null }} GuideStep */

/** @type {(src: string, w: number, h?: number, extra?: Partial<GuideArt>) => GuideArt} */
const art = (src, w, h = w, extra = {}) => Object.freeze({ src, w, h, ...extra });
const method = (name) => art(`/images/home/illustrated/method-${name}-160.webp`, 160);
const readingArt = (name) => art(`/assets/yeongnyangi/reading-art/${name}.webp`, 720, 480, { fit: 'cover' });

const ART = {
  calendar: art('/images/entry-webtoon/imagine-calendar-720.webp', 720, 480, { fit: 'cover', pos: '100% 50%' }),
  bookOnTable: art('/images/entry-webtoon/decade-table-720.webp', 720, 480, { fit: 'cover' }),
  bookCover: art('/images/expert-consulting/life-book-cover-20260923-176.webp', 176, 235),
  envelope: art('/images/fortune-tea-house/renewal/prop-envelope.webp', 512),
  notebook: art('/images/fortune-tea-house/renewal/prop-notebook.webp', 512),
  incense: art('/assets/moonlit-lotus/ritual-v1/prop-incense-burner.webp', 512),
  lantern: art('/assets/moonlit-lotus/ritual-v1/prop-lantern-lit.webp', 512),
  yeoniTarotAnswer: art('/images/consultation-benefits/tarot-answer-720.webp', 720, 480, { fit: 'cover' }),
  yeoniReading: art('/images/fortune-tea-house/flower-pig-reading.webp', 512),
  yeoniLove: art('/images/home-questions/love-400.webp', 400, 267, { fit: 'cover' }),
  yeoniTwoTablets: art('/images/service-introductions/saju-compatibility-card-640.webp', 640, 427, { fit: 'cover' }),
  yeoniTeaTable: art('/images/home-questions/people-400.webp', 400, 267, { fit: 'cover' }),
  catReading: art('/assets/service-intro/cat-reading-entry-480.webp', 480, 384),
  catBook: art('/assets/yeongnyangi/report-art/cover-320.webp', 320, 213, { fit: 'cover' }),
  neo: art('/images/home/illustrated/neo-human-240.webp', 240, 358, { fit: 'cover', pos: '50% 6%' }),
  form: method('saju'), brushBook: method('naming-v1'), sphere: method('astrology'), cards: method('tarot'),
  starDisc: method('ziwei'), twoStars: method('sukuyo'), beads: method('zodiac-v1'),
  insight: readingArt('insight'), balance: readingArt('balance'), timeline: readingArt('timeline'), map: readingArt('guide'),
};

/** 상품별 카드 그림(순서 = c1, c2, …). 3~5장. */
const CARD_ART = {
  'new-year-2027': [ART.calendar, ART.envelope, ART.sphere, ART.notebook],
  'saju-reading': [ART.insight, ART.balance, ART.timeline, ART.map],
  'saju-question': [ART.insight, ART.balance, ART.timeline, ART.map],
  'tarot-three': [ART.yeoniTarotAnswer, ART.cards, ART.incense, ART.envelope],
  'love-now': [ART.yeoniLove, ART.notebook, ART.envelope, ART.calendar],
  'love-pattern': [ART.notebook, ART.beads, ART.starDisc, ART.twoStars, ART.envelope],
  'compatibility': [ART.yeoniTwoTablets, ART.yeoniTeaTable, ART.twoStars, ART.starDisc],
  'life-golden-map': [ART.bookOnTable, ART.starDisc, ART.notebook, ART.bookCover],
  'year-caution': [ART.calendar, ART.sphere, ART.beads, ART.notebook],
  'six-arts-fusion': [ART.sphere, ART.twoStars, ART.calendar, ART.notebook, ART.envelope],
  'neo-direct-strategy': [ART.starDisc, ART.beads, ART.notebook, ART.envelope],
  'baby-naming': [ART.brushBook, ART.beads, ART.starDisc, ART.envelope],
};

/** 결과 예시 화면(가상 프로필로 만든 결과 발췌, public/assets/result-samples/SOURCE.md). 맞는 그림이 있는 상품만. */
const sample = (name) => art(`/assets/result-samples/${name}.jpg`, 1080, 1350);
const SAMPLE_ART = { 'new-year-2027': sample('new-year'), 'love-now': sample('love-secret'), 'saju-reading': sample('yn-saju'), 'saju-question': sample('yn-saju') };

/** 풀이 단계 그림: 진행자가 연이·영냥이·네오면 그 캐릭터, 아니면 불 켜진 등. */
const READING_ART = { yeoni: ART.yeoniReading, yeongnyangi: ART.catReading, neo: ART.neo };
/** 결과 단계 그림 예외(같은 그림이 카드에 이미 있는 상품). */
const RESULT_ART = { 'baby-naming': ART.notebook };

export const FLOW_V2_BENEFIT_IDS = Object.freeze(Object.keys(CARD_ART));

/** @param {{ id: string, narrator?: string | null }} item @returns {{ cards: BenefitCard[], steps: GuideStep[], sample: { art: GuideArt, altKey: string, captionKey: string } | null }} */
export function benefitGuide(item) {
  const cards = (CARD_ART[item.id] || []).map((picture, index) => ({
    art: picture,
    titleKey: `catalog.benefits.${item.id}.c${index + 1}.title`,
    textKey: `catalog.benefits.${item.id}.c${index + 1}.text`,
  }));
  const label = (id) => `catalog.flow.steps.label.${id}`;
  const steps = [
    { id: 'input', art: ART.form, labelKey: label('input'), textKey: null },
    { id: 'reading', art: READING_ART[item.narrator || ''] || ART.lantern, labelKey: label('reading'), textKey: `catalog.flow.steps.reading.${item.id}` },
    { id: 'result', art: RESULT_ART[item.id] || (item.narrator === 'yeongnyangi' ? ART.catBook : ART.brushBook), labelKey: label('result'), textKey: null },
  ];
  // 표에 없는 상품은 풀이 한 줄이 없으므로 입력·결과 두 단계만 보여 준다.
  const picture = SAMPLE_ART[item.id];
  const sampleShot = picture ? { art: picture, altKey: 'catalog.benefits.sample.alt', captionKey: 'catalog.benefits.sample.caption' } : null;
  return { cards, steps: cards.length ? steps : steps.filter((step) => step.id !== 'reading'), sample: sampleShot };
}
