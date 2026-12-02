const artPath = '/images/consultation-webtoons/heukwol/report';
export const readingCover = artPath + '/cover.jpg';
export const voices = {
  heukwol: { name: '흑월의 예고', role: '주의할 조건', src: artPath + '/heukwol.jpg' },
  yeoni: { name: '연이의 해석', role: '흐름을 읽는 근거', src: artPath + '/yeoni.jpg' },
  neo: { name: '네오의 대응', role: '지금 할 수 있는 일', src: artPath + '/neo.jpg' },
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
