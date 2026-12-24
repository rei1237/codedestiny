// Public entry only. Prices and availability come from the server catalog.
export const ONE_QUESTION_HREF = '/yeongnyangi/fortune/?flow=question&oneQuestion=1';

export function matchesOneQuestion(term) {
  return /^(?:한질문(?:상담)?|질문(?:하기|상담)?|고민상담|짧은상담|카(?:카오)?톡(?:상담)?|카카오톡으로받기)$/.test(term.replace(/\s/g, ''));
}
