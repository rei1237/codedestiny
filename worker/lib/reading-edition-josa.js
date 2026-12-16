// 2판 문구 규칙이 함께 쓰는 조사 도우미. 받침에 맞춰 붙이고, 천간·지지 한자는 읽는 소리로 판단한다.
const READING = Object.freeze({ 甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무", 己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계", 子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사", 午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해" });
export const closed = (word) => { const last = READING[word.at(-1)] || word.at(-1); return (last.charCodeAt(0) - 0xac00) % 28 > 0; };
export const josa = (word, withJong, without) => `${word}${closed(word) ? withJong : without}`;

const PAIRS = [["은", "는"], ["이", "가"], ["을", "를"], ["과", "와"]];
/** 앞말의 받침에 맞게 조사를 고쳐 붙인다. refit("토성", "는") → "토성은" */
export const refit = (word, particle) => josa(word, ...PAIRS.find((pair) => pair.includes(particle)));
/** 값이 들어가는 자리 뒤에 하나로 박혀 있는 조사("토성는")를 맞추는 규칙. tail 은 조사 바로 뒤에 오는 글(정규식)이다. */
export const fitJosa = (...tails) => [new RegExp(`(\\S)(은|는|이|가|을|를|과|와)(?=${tails.join("|")})`, "g"), (all, last, particle) => refit(last, particle)];

// "…하는 편입니다"는 "…합니다"로, "…하는 편이 좋습니다"는 "…하세요"로 말한다. 받침 있는 어간의 권유(걷는 편이)는 활용이 갈려 그대로 둔다.
export const FIRM = Object.freeze([
  [/려는 편입니다(?=\.)/g, "려 합니다"],
  [/([가-힣])는 편입니다(?=\.)/g, (all, end) => (closed(end) ? `${end}습니다` : `${String.fromCharCode(end.charCodeAt(0) + 17)}니다`)],
  [/([가-힣])는 편이 (?:좋|낫)습니다(?=\.)/g, (all, end) => (closed(end) ? all : `${end}세요`)],
]);
