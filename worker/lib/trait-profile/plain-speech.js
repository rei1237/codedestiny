// 성향 원고(해요체)의 말끝을 해라체로 바꾼다. 네오 작전실처럼 해라체 하나로 쓰는 상담에 원고 문장을 넣을 때만 쓴다.
// 🔴 원고(kb/*)의 말끝은 정해져 있어 규칙과 표로 전부 바꿀 수 있다. 새 말끝이 들어오면 __tests__/ui/consultation-trait-pack.test.mjs 가 알려 준다.
//    모르는 말끝은 반말(traitSpeech 'hae')로 두어 존댓말이 섞이지 않게 한다.
import { traitSpeech } from './frame.js';

// 부탁하는 말: …세요 → …라
const ASK = [[/물어보세요$/, '물어봐라'], [/보세요$/, '봐라'], [/두세요$/, '둬라'], [/주세요$/, '줘라'], [/마세요$/, '마라'], [/하세요$/, '해라'], [/쓰세요$/, '써라'], [/고르세요$/, '골라라'], [/세세요$/, '세라']];
// 형용사와 "있다·없다"는 -다. 나머지는 동사로 보고 -ㄴ다/-는다.
const STATE = [
  [/아니에요$/, '아니다'], [/이에요$/, '이다'], [/예요$/, '다'], [/(있|없|겠|았|었|했|났|졌|왔|됐|봤|랐)어요$/, '$1다'], [/거든요$/, '거든'],
  [/싶어요$/, '싶다'], [/힘들어요$/, '힘들다'], [/드물어요$/, '드물다'], [/시려요$/, '시리다'], [/싫어요$/, '싫다'], [/좋아요$/, '좋다'], [/같아요$/, '같다'], [/많아요$/, '많다'], [/높아요$/, '높다'], [/밝아요$/, '밝다'], [/짧아요$/, '짧다'], [/얇아요$/, '얇다'], [/잦아요$/, '잦다'],
  [/넓어요$/, '넓다'], [/적어요$/, '적다'], [/길어요$/, '길다'], [/커요$/, '크다'], [/빨라요$/, '빠르다'], [/달라요$/, '다르다'], [/바빠요$/, '바쁘다'], [/기뻐요$/, '기쁘다'], [/그래요$/, '그렇다'], [/나아요$/, '낫다'],
  [/쉬워요$/, '쉽다'], [/로워요$/, '롭다'], [/러워요$/, '럽다'], [/까워요$/, '깝다'], [/려워요$/, '렵다'], [/서워요$/, '섭다'], [/가워요$/, '갑다'], [/거워요$/, '겁다'], [/다워요$/, '답다'],
  [/(편|안|요|강|급|중|심|비슷|귀|능숙|익숙|서툰|쓸쓸|든든|늠름|떳떳|또렷|조용|분명|정확|답답|행복|불편|편안|불안|확실|솔직|단단|부족|미안|필요|궁금|허전|탄탄|섬세|예민|대단|충분|유능|꼼꼼|신중|특별|당당|선명|담담|넉넉|차분|똑똑|따뜻|지독|약|뚜렷|개운|시원|가득|흡족|어색)해요$/, '$1하다'],
];
// 동사. 줄어든 모양을 되돌릴 수 없는 것만 적고, 나머지는 아래 규칙이 바꾼다.
const FIRST = [[/(열중|조심|안심)해요$/, '$1한다']];
const VERB = [
  [/깨달아요$/, '깨닫는다'], [/들떠요$/, '들뜬다'], [/(^|\s)펴요$/, '$1편다'], [/(^|\s)말아요$/, '$1만다'],
  [/알아요$/, '안다'], [/몰라요$/, '모른다'], [/들어요$/, '든다'], [/놀아요$/, '논다'], [/돌아요$/, '돈다'], [/살아요$/, '산다'], [/밀어요$/, '민다'], [/걸어요$/, '건다'], [/열어요$/, '연다'], [/울어요$/, '운다'], [/줄어요$/, '준다'], [/풀어요$/, '푼다'], [/달아요$/, '단다'],
  [/물어요$/, '묻는다'], [/올라요$/, '오른다'], [/골라요$/, '고른다'], [/흘러요$/, '흐른다'], [/눌러요$/, '누른다'], [/불러요$/, '부른다'], [/물러요$/, '무른다'], [/서둘러요$/, '서두른다'],
  [/(따|치)라요$/, '$1른다'], [/놀라요$/, '놀란다'], [/자라요$/, '자란다'], [/바라요$/, '바란다'], [/나무라요$/, '나무란다'], [/도와요$/, '돕는다'], [/누워요$/, '눕는다'], [/부어요$/, '붓는다'], [/나아가요$/, '나아간다'], [/저어요$/, '젓는다'],
  [/두어요$/, '둔다'], [/피어요$/, '핀다'], [/비어요$/, '빈다'], [/베어요$/, '벤다'], [/(^|\s|나)서요$/, '$1선다'], [/써요$/, '쓴다'], [/꺼요$/, '끈다'], [/모아요$/, '모은다'], [/따라가요$/, '따라간다'], [/쉬어요$/, '쉰다'], [/뀌어요$/, '뀐다'],
];
const NOT_STATE = /(?:편하|쉽|크|같|좋|많|롭|럽|깝|렵|섭|갑|쁘|싶|개운하|강하|급하|분명하|익숙하|길|가볍|무겁|낮|높|다르)지(?:는|도)? 않아요$/u;
const HAN = 0xac00;
const parts = (ch) => { const code = ch.charCodeAt(0) - HAN; return code < 0 || code > 11171 ? null : [Math.floor(code / 588), Math.floor((code % 588) / 28), code % 28]; };
const make = (lead, vowel, tail) => String.fromCharCode(HAN + lead * 588 + vowel * 28 + tail);
// 줄어든 모음을 되돌린 값: ㅕ→ㅣ, ㅝ→ㅜ, ㅘ→ㅗ, ㅙ→ㅚ. ㅏ·ㅓ·ㅐ·ㅔ·ㅡ 는 그대로 쓴다.
const OPEN = { 6: 20, 14: 13, 9: 8, 10: 11 };
function verb(word) {
  const stem = word.slice(0, -1), last = stem.at(-1), shape = parts(last);
  if (!shape) return '';
  if (last === '해') return `${stem.slice(0, -1)}한다`;
  if (last === '아' || last === '어') {
    const before = parts(stem.at(-2) || '');
    if (before?.[2]) return `${stem.slice(0, -1)}는다`;
    return '';
  }
  if (shape[2]) return '';
  return `${stem.slice(0, -1)}${make(shape[0], OPEN[shape[1]] ?? shape[1], 4)}다`;
}

/** 해요체 문장 하나 → 해라체. 이미 …요로 끝나지 않으면 그대로 둔다. */
export function traitPlainSpeech(sentence) {
  const text = String(sentence || ''), tail = text.match(/([.!?]?["'”’]?)$/u)[1], body = tail ? text.slice(0, -tail.length) : text;
  if (!/요$/u.test(body)) return text;
  // "…지 않아요"는 앞말이 형용사면 않다, 동사면 않는다.
  if (/지(?:는|도)? 않아요$/u.test(body)) return `${body.slice(0, -2)}${NOT_STATE.test(body) ? '다' : '는다'}${tail}`;
  for (const [pattern, value] of [...FIRST, ...ASK, ...STATE, ...VERB]) if (pattern.test(body)) return `${body.replace(pattern, value)}${tail}`;
  const word = body.match(/[가-힣]+$/u)[0], plain = verb(word);
  return plain ? `${body.slice(0, -word.length)}${plain}${tail}` : traitSpeech(text, 'hae');
}

/** 해요체 문장 하나 → 합니다체. 부탁하는 말(…세요)은 합니다체 글에서도 그대로 쓰므로 두고, 모르는 말끝도 그대로 둔다. */
export function traitFormalSpeech(sentence) {
  const text = String(sentence || ''), tail = text.match(/([.!?]?["'”’]?)$/u)[1], body = tail ? text.slice(0, -tail.length) : text;
  if (!/요$/u.test(body) || /세요$/u.test(body)) return text;
  if (/거든요$/u.test(body)) return text.replace(/거든요(?=[^가-힣]*$)/u, '기 때문입니다');
  for (const [pattern, value] of [[/아니에요$/, '아닙니다'], [/거예요$/, '것입니다'], [/(?:이에요|예요)$/, '입니다']]) if (pattern.test(body)) return `${body.replace(pattern, value)}${tail}`;
  const plain = traitPlainSpeech(body);
  if (!plain.endsWith('다')) return text;
  const stem = plain.slice(0, -1), last = parts(stem.at(-1)), before = parts(stem.at(-2) || '');
  if (!last) return text;
  if (stem.endsWith('는') && before?.[2]) return `${stem.slice(0, -1)}습니다${tail}`;
  // 받침이 없거나 ㄴ·ㄹ 이면 ㅂ니다, 그 밖의 받침은 습니다.
  return [0, 4, 8].includes(last[2]) ? `${stem.slice(0, -1)}${make(last[0], last[1], 17)}니다${tail}` : `${stem}습니다${tail}`;
}
