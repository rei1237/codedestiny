// 사이트 공용 타로 덱(public/tarot-cards) 그림 주소.
// 카드 뜻까지 함께 싣는 tarot-cards.mjs 를 화면 번들에 끌어오지 않으려고 파일 이름만 둔다.
const MAJORS = ['thefool', 'themagician', 'thehighpriestess', 'theempress', 'theemperor', 'thehierophant', 'TheLovers', 'thechariot', 'thestrength', 'thehermit', 'wheeloffortune', 'justice', 'thehangedman', 'death', 'temperance', 'thedevil', 'thetower', 'thestar', 'themoon', 'thesun', 'judgement', 'theworld'];
const RANKS = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
const SUITS = { W: 'wands', C: 'cups', S: 'swords', P: 'pentacles' };

/** @param {string} [cardCode] M00~M21, W·C·S·P 01~14. 모르는 코드는 빈 문자열. */
export function publicTarotCardImage(cardCode) {
  const [, group, number] = /^([MWCSP])(\d{2})$/.exec(String(cardCode || '')) || [];
  if (!group) return '';
  const rank = RANKS[Number(number) - 1];
  const file = group === 'M' ? MAJORS[Number(number)] : rank && `${rank}of${SUITS[group]}`;
  return file ? `/tarot-cards/${file}.webp` : '';
}
