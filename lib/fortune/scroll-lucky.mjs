// 오늘·내일 두루마리 결과에 들어가는 "오늘의 색·숫자·작은 실천".
// 🔴 LLM·네트워크를 쓰지 않는다. /today 의 색·숫자·실천은 해시가 아니라 카드가 이미 계산한 사실에서 나온다(2026-12-16).
//   사주 = 서버가 승인 엔진 용신에서 고른 "보완할 기운"(card.remedy) · 하도(河圖)의 수 / 숙요 = 오늘 수(宿)의 칠요
//   베다 = 오늘 낙샤트라의 지배성 / 수비학 = 그날의 수와 그 수를 맡은 행성
// 띠별 페이지는 gen-daily 가 만든 entry.lucky 를 그대로 쓰고, 여기서는 색 이름 → 스와치 색만 고른다.
import { dayRotationPick } from './daily-pick.mjs';

export const SCROLL_LUCKY_VERSION = 'scroll-lucky-v2';

// scripts/gen-daily.mjs COLOR_POOL 8색과 같은 이름. 스와치는 색 이름이 가리키는 실제 색(콘텐츠 데이터)이라 CSS 토큰이 아니다.
const SWATCH = {
  '샴페인 골드': '#d9bf86',
  '딥 네이비': '#1f2f55',
  '올리브 그린': '#6b7a3d',
  '테라코타': '#c0694a',
  '라벤더': '#a89bd6',
  '아이보리': '#f3ead2',
  '슬레이트 그레이': '#6f7886',
  '체리 레드': '#b3203f',
};
export const LUCKY_COLOR_NAMES = Object.keys(SWATCH);

/** 색 이름 → 스와치(알 수 없는 이름·비한국어 이름은 null — 스와치 없이 이름만 보인다). */
export function swatchFor(colorName) {
  return SWATCH[String(colorName || '').trim()] || null;
}

// 띠·별자리 페이지의 "오늘의 작은 실천". 해요체·한 문장·40자 안팎, 단정·공포 표현 없이 가볍게 해 볼 수 있는 행동만.
// 풀 크기는 6 이상으로 둔다(daily-pick: 이웃한 날짜가 같은 문장을 받지 않는 조건은 n≥3).
export const PRACTICE_POOLS = {
  zodiac: [
    '오늘은 나에게 어울리는 색 하나를 몸에 지녀 봐요.',
    '하루 중 한 번은 어깨를 펴고 크게 웃어 봐요.',
    '가까운 사람에게 따뜻한 말 한마디를 건네요.',
    '주변 정리를 5분만 해 봐요.',
    '식사 시간만큼은 느긋하게 즐겨 봐요.',
    '잠들기 전 내일 할 일 하나만 정해 둬요.',
  ],
};

const STEM_ELEMENT = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
const YANG_STEMS = '갑병무경임';
const ELEMENT_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
// 오방색(동 청·남 적·중앙 황·서 백·북 흑)에 가장 가까운 이름, 하도의 생수·성수 [양, 음].
const ELEMENT_LUCK = {
  목: { color: '올리브 그린', numbers: [3, 8] },
  화: { color: '체리 레드', numbers: [7, 2] },
  토: { color: '샴페인 골드', numbers: [5, 10] },
  금: { color: '아이보리', numbers: [9, 4] },
  수: { color: '딥 네이비', numbers: [1, 6] },
};
// 오늘 천간이 내 일간에 무엇이 되는가(십성) → 오늘의 실천.
const TEN_GOD_PRACTICE = {
  비겁: '미뤄 둔 일 하나를 골라 오늘 몸부터 움직여 끝내요.',
  식상: '하고 싶은 말을 세 줄로 적고 그중 한 줄만 전해요.',
  재성: '오늘 쓴 돈을 잠들기 전에 한 줄로 적어요.',
  관성: '가장 먼저 끝낼 일 하나를 아침에 정해요.',
  인성: '읽다 만 글을 열 쪽만 이어 읽어요.',
};
const TEN_GOD_GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
const PUBLIC_STEM_PRACTICE = { 목: '창문을 열고 화분이나 나무 곁에 잠시 서요.', 화: '햇볕이 드는 자리에서 오 분만 걸어요.', 토: '책상 위 물건 세 개를 제자리에 돌려놓아요.', 금: '쓰지 않는 것 하나를 골라 비워요.', 수: '따뜻한 물 한 잔을 천천히 마셔요.' };

// 스물일곱 수(宿)는 해·달과 다섯 별(칠요)이 나눠 맡는다. 숫자는 요일의 순서(일 1 ~ 토 7)다.
const MANSION_LUMINARY = { 角: '목', 亢: '금', 氐: '토', 房: '일', 心: '월', 尾: '화', 箕: '수', 斗: '목', 牛: '금', 女: '토', 虛: '일', 虚: '일', 危: '월', 室: '화', 壁: '수', 奎: '목', 婁: '금', 娄: '금', 胃: '토', 昴: '일', 畢: '월', 毕: '월', 觜: '화', 參: '수', 参: '수', 井: '목', 鬼: '금', 柳: '토', 星: '일', 張: '월', 张: '월', 翼: '화', 軫: '수', 轸: '수' };
const LUMINARIES = {
  일: { name: '해', color: '체리 레드', number: 1, practice: '가장 환한 시간에 밖으로 나가 오 분만 걸어요.' },
  월: { name: '달', color: '라벤더', number: 2, practice: '잠들기 전 달을 보며 숨을 세 번 고르게 쉬어요.' },
  화: { name: '화성', color: '테라코타', number: 3, practice: '급한 말은 한 박자 쉬었다가 꺼내요.' },
  수: { name: '수성', color: '딥 네이비', number: 4, practice: '답장을 미룬 사람에게 짧게 한 줄 보내요.' },
  목: { name: '목성', color: '올리브 그린', number: 5, practice: '고마운 사람에게 먼저 안부를 건네요.' },
  금: { name: '금성', color: '아이보리', number: 6, practice: '자주 머무는 자리를 예쁘게 한 번 닦아요.' },
  토: { name: '토성', color: '샴페인 골드', number: 7, practice: '약속 시간보다 십 분 먼저 도착해요.' },
};
// 나바그라하의 색과 수(인도 수비의 행성 번호).
const GRAHAS = {
  태양: { color: '테라코타', number: 1, hue: '구릿빛 붉은색', practice: '오늘 정할 일 하나를 내 이름으로 정해요.' },
  달: { color: '아이보리', number: 2, hue: '젖빛 흰색', practice: '물을 자주 마시고 일찍 눕는 날로 삼아요.' },
  목성: { color: '샴페인 골드', number: 3, hue: '강황빛 노란색', practice: '아는 것 하나를 필요한 사람에게 나눠요.' },
  라후: { color: '슬레이트 그레이', number: 4, hue: '연기빛', practice: '끌리는 소식은 출처를 본 다음 저장해요.' },
  수성: { color: '올리브 그린', number: 5, hue: '풀빛', practice: '해야 할 말을 종이에 먼저 적어요.' },
  금성: { color: '라벤더', number: 6, hue: '은은한 꽃빛', practice: '좋아하는 향이나 음악을 십 분 곁에 둬요.' },
  케투: { color: '슬레이트 그레이', number: 7, hue: '잿빛', practice: '알림을 끄고 십 분 동안 조용히 앉아요.' },
  토성: { color: '딥 네이비', number: 8, hue: '검푸른색', practice: '오래 미룬 일 하나를 십오 분만 이어 가요.' },
  화성: { color: '체리 레드', number: 9, hue: '붉은색', practice: '몸에 열이 돌 만큼 빠르게 걸어요.' },
};
const NUMBER_GRAHA = ['', '태양', '달', '목성', '라후', '수성', '금성', '케투', '토성', '화성'];
const digitRoot = (value) => ((value - 1) % 9) + 1;
const hasFinal = (word) => { const code = String(word).charCodeAt(String(word).length - 1); return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0; };

// 보완할 기운을 고른 까닭(worker/lib/today-saju-detail.js remedyFor 의 how).
function remedyWhy({ element, how, against, from, hourKnown }) {
  const name = ELEMENT_NAME[element];
  const heavy = ELEMENT_NAME[against] ? `${from === 'branch' ? '바닥에 깔린 ' : '이 '}${ELEMENT_NAME[against]}의 기운이 내 명식에는 무거워요. ` : '';
  if (how === 'flow') return `${heavy}그 힘을 흘려보내는 ${name}의 색과 숫자예요.`;
  if (how === 'hold') return `${heavy}그 힘을 붙잡아 주는 ${name}의 색과 숫자예요.`;
  return `${heavy}내 명식이 가장 ${hourKnown === false ? '자주' : '먼저'} 반기는 ${name}의 색과 숫자예요.`;
}

function sajuLuck(card) {
  const stem = /일진 · ([갑을병정무기경신임계])/u.exec(card.anchor || '')?.[1];
  if (!stem) return null;
  const day = STEM_ELEMENT[stem];
  const tenGod = /내 일간 .*오늘 ([가-힣]{2})/u.exec(card.detail || '')?.[1];
  const practice = TEN_GOD_PRACTICE[TEN_GOD_GROUP[tenGod]];
  const mine = practice && ELEMENT_LUCK[card.remedy?.element] ? card.remedy : null;
  const luck = ELEMENT_LUCK[mine ? mine.element : day];
  return {
    colorKr: luck.color, number: luck.numbers[YANG_STEMS.includes(stem) ? 0 : 1],
    why: mine
      ? `${stem}${day}일이 내게 ${tenGod}${hasFinal(tenGod) ? '으로' : '로'} 와요. ${remedyWhy(mine)}`
      : `${stem}${day}일이라 ${ELEMENT_NAME[day]}의 기운이 앞에 서요. 그 기운을 담은 색과 숫자예요.`,
    practice: practice || PUBLIC_STEM_PRACTICE[day],
  };
}

function sukuyoLuck(card) {
  const [, name, han] = /· ([^(]+)\(([^)]+)\)/u.exec(card.anchor || '') || [];
  const ruler = LUMINARIES[MANSION_LUMINARY[String(han || '').charAt(0)]];
  if (!ruler) return null;
  return { colorKr: ruler.color, number: ruler.number, why: `오늘 달이 머무는 ${name}${hasFinal(name) ? '은' : '는'} ${ruler.name}${hasFinal(ruler.name) ? '이' : '가'} 맡은 별자리예요. ${ruler.name}의 색과 요일의 수를 곁에 둬요.`, practice: ruler.practice };
}

function vedicLuck(card) {
  const [, name, lord] = /· (.+?) \(지배성 ([가-힣]+)\)/u.exec(card.anchor || '') || [];
  const graha = GRAHAS[lord];
  if (!graha) return null;
  return { colorKr: graha.color, number: graha.number, why: `달이 ${name}에 들었고, 이 별자리는 ${lord}의 자리예요. ${lord}의 ${graha.hue}과 수 ${graha.number}${[1, 3, 6, 7, 8].includes(graha.number) ? '을' : '를'} 곁에 둬요.`, practice: graha.practice };
}

function numberLuck(card) {
  const number = Number(/· (\d+)/u.exec(card.anchor || '')?.[1]);
  if (!Number.isInteger(number) || number < 1) return null;
  const lord = NUMBER_GRAHA[digitRoot(number)];
  return { colorKr: GRAHAS[lord].color, number, why: `생일과 날짜를 더한 오늘의 수 ${number}에는 ${lord}의 빛이 깃들어요.`, practice: GRAHAS[lord].practice };
}

const READERS = { saju: sajuLuck, sukuyo: sukuyoLuck, vedic: vedicLuck, number: numberLuck };

/**
 * /today 카드의 색·숫자·실천. 카드의 근거(anchor·detail·remedy)만 읽는다. 근거가 없으면 null — 지어내지 않는다.
 * @param {{system:string, anchor?:string, detail?:string, personalized?:boolean, remedy?:{element:string, how:string, against?:string, from?:string, hourKnown?:boolean}}} card
 * @param {{tomorrow?:boolean}} [options]
 */
export function luckyForCard(card, { tomorrow = false } = {}) {
  const luck = READERS[card?.system]?.(card);
  if (!luck) return null;
  const why = card.system === 'number' && !card.personalized ? luck.why.replace('생일과 날짜를', '날짜를') : luck.why;
  const when = (text) => (tomorrow ? text.replaceAll('오늘', '내일') : text);
  return { ...luck, swatch: swatchFor(luck.colorKr), why: when(why), practice: when(luck.practice) };
}

/** 카드 근거로 고르는 실천 문장 전부(테스트·감사용). */
export const FACT_PRACTICES = [...Object.values(TEN_GOD_PRACTICE), ...Object.values(PUBLIC_STEM_PRACTICE), ...Object.values(LUMINARIES).map((row) => row.practice), ...Object.values(GRAHAS).map((row) => row.practice)];

/** 띠·별자리 페이지의 작은 실천 한 문장(날짜별 순환). */
export function practiceFor({ dateKey, key }) {
  return dayRotationPick(dateKey, `${key}|zodiac|practice`, PRACTICE_POOLS.zodiac);
}
