// 2판 문구 규칙이 함께 쓰는 조사 도우미. 받침에 맞춰 붙이고, 천간·지지 한자는 읽는 소리로 판단한다.
const READING = Object.freeze({ 甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무", 己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계", 子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사", 午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해" });
export const closed = (word) => { const last = READING[word.at(-1)] || word.at(-1); return (last.charCodeAt(0) - 0xac00) % 28 > 0; };
export const josa = (word, withJong, without) => `${word}${closed(word) ? withJong : without}`;
