const artPath = '/images/consultation-webtoons/heukwol/report';
export const readingCover = artPath + '/cover.jpg';
// 흑월은 /world 초상과 같은 검은 달로 그린다(2026-12-03 사용자 요청). 원본 public/images/novel/world/heukwol.webp
// 의 x127 y100 390px 정사각 크롭. jsPDF 는 webp 를 못 읽어 PDF 는 같은 크롭의 jpg 를 쓴다.
const blackMoon = '/images/consultation-webtoons/heukwol/black-moon';
export const blackMoonAvatar = { src: blackMoon + '-320.webp', small: blackMoon + '-160.webp', pdf: blackMoon + '-320.jpg' };
export const voices = {
  heukwol: { name: '흑월의 예고', role: '주의할 조건', src: blackMoonAvatar.small, pdf: blackMoonAvatar.pdf },
  yeoni: { name: '연이의 해석', role: '흐름을 읽는 근거', src: artPath + '/yeoni.jpg', pdf: artPath + '/yeoni.jpg' },
  neo: { name: '네오의 대응', role: '지금 할 수 있는 일', src: artPath + '/neo.jpg', pdf: artPath + '/neo.jpg' },
};
export type ReadingVoice = keyof typeof voices;

// Keep authored paragraphs. Split a long, unbroken answer at a sentence boundary.
export function readingParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).flatMap(block => {
    if (block.length <= 220) return [block];
    const sentences = block.split(/(?<=[.!?。])\s+(?=\S)/u);
    const paragraphs: string[] = [];
    let paragraph = '';
    for (const sentence of sentences) {
      if (paragraph.length >= 120) { paragraphs.push(paragraph); paragraph = ''; }
      paragraph = paragraph ? paragraph + ' ' + sentence : sentence;
    }
    if (paragraph) paragraphs.push(paragraph);
    return paragraphs;
  });
}
