/**
 * 고객 화면에서 결과 글자 수를 약속하지 않는다 (2026-12-16 사용자 지시, 인수인계 2.5a).
 * 공개·구매 전 문구의 '약 5만 자', '30,000 characters', '3万字', A4 환산 분량, reportScale.minWords 를 찾는다.
 * 프롬프트 목표·검증 하한·토큰 한도(worker/)는 대상이 아니다. 입력 글자 수 제한은 ALLOWED 에 이유와 함께 적는다.
 * 정규식으로 잡히는 표현만 본다. 이미지에 그려진 글자와 CMS 운영 값은 볼 수 없다.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const MIN_PROMISE = 2000;
const PATHS = ['index.html', 'app', 'src', 'components', 'apps/toss/service', 'js', 'lib/marketing', 'lib/seo', 'content/product-details', 'i18n/authored', 'i18n/pending', 'public/i18n', 'public/feature-details'];
const EXTENSION = /\.(?:[cm]?[jt]sx?|json|html)$/;
// 운영자·개발 화면, 무료 소설 본문 정보, 화면에 쓰이지 않는 편집 원고(panels.cjs·editable-layout.html)는 고객 약속이 아니다.
const OUTSIDE = /^app\/(?:admin|dev|stories)\/|(?:^|\/)__tests__\/|\.test\.|\/panels\.cjs$|\/editable-layout\.html$/;

const DIGITS = '(?<!\\d)\\d[\\d.,\\u00a0\\u202f ]{0,12}';
const SCALE = '(?:만|천|万|萬|千)';
const CJK_UNIT = '(?:글자|자(?![가-힣])|자(?=(?:이|로|를|의|가|는|까지|분량|내외|안팎|이상|대|씩|짜리|쯤|정도|입니다|예요|규모)))|字|文字';
const NUMBER_FIRST = new RegExp(`(${DIGITS})(${SCALE}?)\\s*(?:여\\s*|多|余|餘|\\+)?\\s*(?:${CJK_UNIT})`, 'gu');
const WORD_FIRST = new RegExp(`(${DIGITS})(k?)\\+?\\s*(?:characters?|caracteres|caractères|Zeichen|tekens|ký tự|aksara|अक्षर)`, 'giu');
const HANGUL_NUMBER = /[일이삼사오육칠팔구십수몇]+\s*[만천]\s*(?:여\s*)?(?:글자|자(?![가-힣]))/gu;
// 숫자를 변수로 만들어 붙이는 약속과, 글자 수를 다른 단위로 바꾼 약속.
const BUILT = [
  ['reportScale.minWords', /\bminWords\b/u],
  ['A4 환산 분량', /\bA4\s*(?:약|1장|about|約|约)|A4_PAGE_NOTE|\ba4Label\b/u],
  ['목표 분량 변수', /(?:\btarget|TARGETS?)\b[^\n]{0,60}\}\s*(?:만\s*)?(?:자|字|characters)/u],
  ['분량 배수', /분량(?:이|은)?\s*\d+\s*배|\d\s*(?:x|times) the length|分量が?\s*\d\s*倍|篇幅(?:是)?\s*\d\s*倍/iu],
  ['목표 글자 수 표기', /target (?:characters|text length)|characters target|目[標标](?:文字数|字数|字數)|글자 수 목표|분량 목표|caractères visés|caracteres previstos|Zielzeichenzahl|streefaantal tekens|sasaran aksara|mục tiêu ký tự|लक्षित अक्षर/iu],
  // 숫자 없이 "짧은 장은 자동으로 보강한다"고 말하는 것도 분량 기준을 약속하는 문장이다.
  ['분량 기준 자동 보강', /분량이?\s*(?:기준|목표)[^\n]{0,10}(?:못\s*미치|미달|모자라)|짧은 장은[^\n]{0,12}보강|short of the length|below the length (?:standard|target)|分量が(?:基準|目標)に(?:届か|満た)|篇幅未[达達]|Umfang nicht erreichen|no alcanzan la extensión|n['’]atteint pas la longueur|लंबाई के मानक से कम|tidak mencapai panjang|omvang niet halen|chưa đạt độ dài/iu],
];

/** 입력 제한이나 내부 프롬프트처럼 결과 분량 약속이 아닌 자리. 더는 맞지 않는 항목은 실패한다. */
const INPUT = '입력 칸의 글자 수 제한이다';
export const ALLOWED = [
  { file: 'app/heukwol/HeukwolClient.tsx', text: 'heukwol-question-help', reason: INPUT },
  { file: 'apps/toss/service/TossDream.tsx', text: '8~6,000자로 적어 주세요', reason: INPUT },
  { file: 'apps/toss/service/TossHeukwol.tsx', text: '12~3,000자 · 현재', reason: INPUT },
  { file: 'content/product-details/dream-psycho/manifest.json', text: '8~6,000자', reason: INPUT },
  { file: 'public/feature-details/crafted/dream-psycho/manifest.json', text: '8~6,000자', reason: INPUT },
  { file: 'app/fortune/prompt-hub/kusei-calc.ts', text: '2,500자', reason: '모델에 주는 내부 프롬프트다' },
  { file: 'js/iching-engine.js', text: "'문체: 따뜻한 존댓말로", reason: '모델에 주는 내부 프롬프트다' },
  { file: 'i18n/authored/shellRuntime-27.json', text: '15,120자', reason: '번역 작업량을 적은 _meta 기록이다' },
  { file: 'i18n/authored/shellRuntime-30.json', text: '26,879자', reason: '번역 작업량을 적은 _meta 기록이다' },
];

const toNumber = (digits, scale) => {
  const compact = digits.trim().replace(/[.,]$/, '');
  const plain = /^\d{1,3}(?:[.,   ]\d{3})+$/.test(compact) ? compact.replace(/[^\d]/g, '') : compact.replace(/[,   ]/g, '');
  return Number(plain) * (/[만万萬]/u.test(scale) ? 10000 : /[천千k]/iu.test(scale) ? 1000 : 1);
};
const blank = text => text.replace(/[^\n]/g, ' ');
/** 코드 주석은 고객이 보지 않는다. 줄 번호를 지키며 지운다. JSON 은 그대로 본다. */
export const withoutComments = (source, file) => (file.endsWith('.json') ? source : source
  .replace(/(?<=^|[\s{(,;])\/\*[\s\S]*?\*\//g, blank)
  .replace(/<!--[\s\S]*?-->/g, blank)
  .replace(/^[ \t]*\/\/.*$/gm, blank));

/** 한 줄에서 결과 분량 약속으로 읽히는 표현을 모두 돌려준다. */
export function findLengthPromises(line) {
  const found = [];
  for (const pattern of [NUMBER_FIRST, WORD_FIRST]) for (const match of line.matchAll(pattern)) {
    if (toNumber(match[1], match[2] || '') >= MIN_PROMISE) found.push(match[0].trim());
  }
  for (const match of line.matchAll(HANGUL_NUMBER)) found.push(match[0]);
  for (const [name, pattern] of BUILT) if (pattern.test(line)) found.push(name);
  return found;
}

export const lengthPromiseFiles = root => execFileSync('git', ['ls-files', '--cached', '--', ...PATHS], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\n').filter(file => file && EXTENSION.test(file) && !OUTSIDE.test(file));

export function verifyNoLengthPromise({ root, files = lengthPromiseFiles(root), read = file => readFileSync(join(root, file), 'utf8'), allowed = ALLOWED, minimumFiles = 1000 }) {
  const errors = [];
  if (files.length < minimumFiles) errors.push(`분량 약속 검사 대상이 ${files.length}개뿐이다(최소 ${minimumFiles}). 경로 목록을 확인하라.`);
  const used = new Set();
  for (const file of files) {
    const rules = allowed.filter(rule => rule.file === file);
    withoutComments(read(file), file).split('\n').forEach((line, index) => {
      const hits = findLengthPromises(line);
      if (!hits.length) return;
      const rule = rules.find(item => line.includes(item.text));
      if (rule) { used.add(rule); return; }
      errors.push(`${file}:${index + 1} 고객 문구에 글자 수 약속이 있다 [${hits.join(' / ')}]. 분량 대신 무엇을 읽어 주는지 적어라.`);
    });
  }
  for (const rule of allowed) if (!used.has(rule)) errors.push(`ALLOWED 의 ${rule.file} "${rule.text}" 는 더 이상 맞지 않는다. 항목을 지워라.`);
  return { errors, count: files.length };
}
