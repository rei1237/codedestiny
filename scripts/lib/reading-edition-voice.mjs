// 문구 판이 있는 상품의 2판 표본. 1판을 그리는 실제 렌더러 출력에 2판 문구(worker/lib/reading-edition-rules.js)를 입혀 장으로 나눈다.
// static-voice-families.mjs 가 함께 묶어 표본을 쓰고, 채점기 목록 config/consultation-voice-manifest.json 이 그 표본을 문다.
import { applyReadingCopy } from '../../worker/lib/reading-edition-copy.js';
import { PEOPLE, renderLegacyReading } from './reading-edition-renders.mjs';

const ENTITIES = { '&middot;': '·', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&' };
const BLOCK = /<(?:br|\/?(?:p|div|li|h\d|section|article|dt|dd|tr|td|th|summary|details|header|footer|nav|ul|ol|table|caption|button|strong))\b[^>]*>/g;
const MARK = '\u0001';

/** 제목 클래스(heading)가 붙은 줄마다 새 장을 연다. 점수·이름표·오행 칩처럼 문장이 아닌 줄은 읽을 글이 아니라 뺀다. */
const SENTENCE = /[.!?](?:["'”’)]|\s)*$/;
function chaptersOf(html, heading, opening) {
  const lines = html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '').replace(/<[a-z][^>]*>/gi, (tag) => (heading.test(tag) ? `\n${MARK}${tag}` : tag))
    .replace(BLOCK, '\n').replace(/<[^>]+>/g, ' ').replace(/&(?:middot|nbsp|quot|#39|lt|gt|amp);/g, (entity) => ENTITIES[entity])
    .split('\n').map((line) => line.replace(/\s+/g, ' ').trim());
  const chapters = [{ role: 'answer', title: opening, paragraphs: [] }];
  let open = false;
  for (const line of lines) {
    if (line.startsWith(MARK)) open = true;
    const text = line.replaceAll(MARK, '').trim();
    if (!/[가-힣]/.test(text)) continue;
    if (open) { chapters.push({ role: 'answer', title: text, paragraphs: [] }); open = false; } else if (SENTENCE.test(text)) chapters.at(-1).paragraphs.push(text);
  }
  return chapters.filter((chapter) => chapter.paragraphs.length);
}

/** @param {{ heading: RegExp, opening: string, question: string, pick?: (value:any)=>string }} shape */
const edition = (featureKey, narrator, { heading, opening, question, pick = (value) => value.html }) => ({
  narrator,
  render: async (person = PEOPLE[0]) => ({ question, chapters: chaptersOf(pick(applyReadingCopy(featureKey, await renderLegacyReading(featureKey, person))), heading, opening) }),
});

export const EDITION_VOICE_FAMILIES = Object.freeze({
  'rpt-quantum': edition('rpt_quantumCard', '무성', { heading: /qm-sec-title/, opening: '퀀텀 사주', question: '내 명식의 판은 어떻게 짜여 있나요?' }),
  'rpt-villain': edition('rpt_villainCard', '무성', { heading: /villain-section-title/, opening: '빌런 리포트', question: '나는 어떤 사람을 조심해야 하나요?' }),
  'rpt-health': edition('rpt_healthReportCard', '무성', { heading: /cd-health-chapter__title/, opening: '건강 리듬', question: '내 몸의 리듬은 어떤가요?' }),
  'rpt-charm': edition('rpt_specialCharmCard', '무성', { heading: /cs-section-title/, opening: '매력 리포트', question: '나의 매력은 어디에서 나오나요?' }),
  'rpt-skill-tree': edition('rpt_skillTreeCard', '무성', { heading: /sk-(?:tree|innate)-label|sk-levelup-title/, opening: '인생 스킬 트리', question: '나는 어떤 재능을 타고났나요?' }),
});
