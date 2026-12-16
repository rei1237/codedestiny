// 누구에게나 맞는 성향 문장(바넘 문장)을 찾는 규칙(2026-12-17, 정본 docs/context/consultation-voice.md 규칙 13 "바꿔치기 시험").
// 개발 중 채점과 원고 검사에만 쓴다. 고객 결과를 막거나 고치는 데 쓰지 않는다.
/** @type {ReadonlyArray<readonly [string, RegExp]>} */
const UNIVERSAL = [
  ['strong-outside-soft-inside', /겉(?:은|으론|으로는|모습은)\s*[^.!?]{0,14}(?:강|세|차가|단단|무뚝뚝)[^.!?]{0,10}(?:속|마음|안)(?:은|으론|으로는|마음은)?\s*[^.!?]{0,8}(?:여[리려린릴]|약[하해한]|부드[럽러]|따뜻)/u],
  ['sometimes-both', /때로는\s*[^.!?]{2,40}때로는/u],
  ['nobody-knows', /(?:아무도|남들은)\s*(?:잘\s*)?(?:몰라\s*(?:줬|주)|모르(?:는|지만))[^.!?]{0,20}(?:외로|상처|아픔|눈물)/u],
  ['effort-unrewarded', /노력한\s*만큼\s*(?:인정|보상|대가)[^.!?]{0,12}못/u],
  ['warm-heart', /(?:정이\s*많|마음이\s*(?:따뜻|여리|착)|속이\s*깊)(?:은|고|지만)?\s*[^.!?]{0,10}(?:사람|분|편|타입)/u],
  ['hurt-easily', /상처를\s*(?:잘|쉽게|많이)\s*받(?:는|지만|아|으면서)/u],
  ['hidden-potential', /(?:숨은|숨겨진|아직\s*쓰지\s*않은)\s*(?:잠재력|가능성|능력)이\s*(?:많|있|커|큰)/u],
  ['balance', /균형(?:이|을|감)\s*(?:중요|필요|찾|잡는\s*것이)/u],
];
/** @param {string} sentence @returns {{category:string, match:string}|null} */
export function classifyUniversalTrait(sentence) {
  const text = String(sentence ?? '');
  for (const [category, pattern] of UNIVERSAL) {
    const hit = pattern.exec(text);
    if (hit) return { category, match: hit[0] };
  }
  return null;
}
