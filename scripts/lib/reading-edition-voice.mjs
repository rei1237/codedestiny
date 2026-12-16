// 문구 판이 있는 상품의 2판 표본. 1판을 그리는 실제 렌더러 출력에 2판 문구(worker/lib/reading-edition-rules.js)를 입혀 장으로 나눈다.
// static-voice-families.mjs 가 함께 묶어 표본을 쓰고, 채점기 목록 config/consultation-voice-manifest.json 이 그 표본을 문다.
import { applyReadingCopy } from '../../worker/lib/reading-edition-copy.js';
import { PEOPLE, renderLegacyReading } from './reading-edition-renders.mjs';

const ENTITIES = { '&middot;': '·', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&' };
const BLOCK = /<(?:br|\/?(?:p|div|li|h\d|section|article|dt|dd|tr|td|th|summary|details|header|footer|nav|ul|ol|table|caption|button|strong))\b[^>]*>/g;
const MARK = '\u0001';

/** 제목 클래스(heading)가 붙은 줄이나 제목 글(line)에 맞는 줄마다 새 장을 연다. 점수·이름표·오행 칩처럼 문장이 아닌 줄은 읽을 글이 아니라 뺀다. */
const SENTENCE = /[.!?](?:["'”’)]|\s)*$/;
function chaptersOf(html, { heading = /(?!)/, line = /(?!)/, opening }) {
  const lines = html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '').replace(/<[a-z][^>]*>/gi, (tag) => (heading.test(tag) ? `\n${MARK}${tag}` : tag))
    .replace(BLOCK, '\n').replace(/<[^>]+>/g, ' ').replace(/&(?:middot|nbsp|quot|#39|lt|gt|amp);/g, (entity) => ENTITIES[entity])
    .split('\n').map((line) => line.replace(/\s+/g, ' ').trim());
  const chapters = [{ role: 'answer', title: opening, paragraphs: [] }];
  let open = false;
  for (const raw of lines) {
    const text = raw.replaceAll(MARK, '').trim();
    if (raw.startsWith(MARK) || line.test(text)) open = true;
    if (!/[가-힣]/.test(text)) continue;
    if (open) { chapters.push({ role: 'answer', title: text, paragraphs: [] }); open = false; } else if (SENTENCE.test(text)) chapters.at(-1).paragraphs.push(text);
  }
  return chapters.filter((chapter) => chapter.paragraphs.length);
}

/** @param {{ heading?: RegExp, line?: RegExp, opening: string, question: string, pick?: (value:any)=>string }} shape */
const edition = (featureKey, narrator, { question, sample = PEOPLE[0], pick = (value) => value.html, ...shape }) => ({
  narrator,
  render: async (person = sample) => ({ question, chapters: chaptersOf(pick(applyReadingCopy(featureKey, await renderLegacyReading(featureKey, person))), shape) }),
});

const PALACE = '(?:명궁|형제궁|부부궁|자녀궁|재백궁|질액궁|천이궁|노복궁|관록궁|전택궁|복덕궁|부모궁)';
// 동물 운명은 글 묶음(객체)으로 나간다. 화면 순서대로 편다. 도감의 본인 동물은 위 본문과 같은 글이라 뺀다.
const animalPage = ({ animal: { result, sections, detailed, dex } }) => {
  const page = (title, texts) => `<h3>${title}</h3>${texts.flat().map((text) => String(text).split('\n').map((row) => `<p>${row}</p>`).join('')).join('')}`;
  const { summary, personality, strengths, shadows, love, workMoney, relationships, stressPattern, recoveryGuide, todayAction, growthMission, compatibleEnergy, cautionEnergy } = result;
  return page(result.animalTitle, [summary, personality, strengths, shadows, love, workMoney, relationships, stressPattern, recoveryGuide, todayAction, growthMission, compatibleEnergy, cautionEnergy])
    + sections.map((section) => page(section.label, [section.content])).join('') + page('깊이 읽기', Object.values(detailed)) + page('열두 동물 도감', dex.filter((entry) => entry.stageKey !== result.stageKey).map((entry) => [entry.personality, entry.growthMission]));
};

// 점성 글은 문단 앞 <b>가 소제목이다.
const boldHeads = ({ html }) => html.replace(/<b>([^<]*)<\/b>/g, '<h4>$1</h4>');
const ROOM = { heading: /<h4/, pick: boldHeads };
// 비전서는 장·절이 든 객체로 나간다. 제목이 있는 묶음마다 장을 연다. 본문과 같은 글을 다시 싣는 120년 지도(periods)와 27수 표(terrain)는 뺀다.
const codexPage = ({ chapters }) => {
  const walk = (node) => {
    if (typeof node === 'string') return `<p>${node}</p>`;
    if (Array.isArray(node)) return node.map(walk).join('');
    if (!node || typeof node !== 'object') return '';
    return (node.title ? `<h3>${node.title}</h3>` : '') + Object.entries(node).map(([key, item]) => (['id', 'icon', 'title', 'periods', 'terrain'].includes(key) ? '' : walk(item))).join('');
  };
  return walk(chapters);
};

export const EDITION_VOICE_FAMILIES = Object.freeze({
  'rpt-quantum': edition('rpt_quantumCard', '무성', { heading: /qm-sec-title/, opening: '퀀텀 사주', question: '내 명식의 판은 어떻게 짜여 있나요?' }),
  'rpt-villain': edition('rpt_villainCard', '무성', { heading: /villain-section-title/, opening: '빌런 리포트', question: '나는 어떤 사람을 조심해야 하나요?' }),
  'rpt-health': edition('rpt_healthReportCard', '무성', { heading: /cd-health-chapter__title/, opening: '건강 리듬', question: '내 몸의 리듬은 어떤가요?' }),
  'rpt-charm': edition('rpt_specialCharmCard', '무성', { heading: /cs-section-title/, opening: '매력 리포트', question: '나의 매력은 어디에서 나오나요?' }),
  'rpt-skill-tree': edition('rpt_skillTreeCard', '무성', { heading: /sk-(?:tree|innate)-label|sk-levelup-title/, opening: '인생 스킬 트리', question: '나는 어떤 재능을 타고났나요?' }),
  // 화면 위쪽에 먼저 펼친 현재·다음 대한은 아래 타임라인의 두 칸과 같은 글이라 표본은 타임라인만 담는다.
  'ziwei-decade': edition('ziwei_decade_luck', '무성', { line: /\d+대한 · /, opening: '열두 대한', question: '내 인생의 십 년들은 어떻게 흐르나요?', pick: ({ html }) => html.slice(html.indexOf('전체 12단계 타임라인')) }),
  'ziwei-twelve-palaces': edition('ziwei_twelve_palaces', '무성', { line: new RegExp(`^\\S+ ${PALACE}(?: |$)|^12궁 정밀 해설`, 'u'), opening: '열두 궁의 지도', question: '내 명반의 열두 자리는 무엇을 말하나요?' }),
  'ziwei-love-deep': edition('ziwei_love_deep', '무성', { heading: /section-title|zw-oracle-card__title/, line: /^\d\. /, opening: '부부궁 관계 흐름', question: '내 사랑은 어떤 모양인가요?' }),
  'ziwei-symbolic': edition('ziwei_symbolic_layer', '무성', { line: /SEAL ·|^인장 서사|인장 · |빛과 그림자|생활 적용/, opening: '네 개의 인장', question: '나를 지키는 상징은 무엇인가요?' }),
  'sukuyo-extreme-t': edition('sukuyo-extreme-t-relationship', '서한비', { line: /^\[/, opening: '관계 회로', question: '나는 관계에서 왜 이렇게 말하나요?', pick: (value) => value.html + value.sajuBaseHtml + value.prescriptionHtml }),
  'animal-destiny': edition('animal-destiny-unlock', '연이', { heading: /<h3>/, opening: '동물 운명', question: '나를 지키는 동물은 누구인가요?', pick: animalPage }),
  'astro-career-talent': edition('astro_career_talent_deep', '윤달', { heading: /<h4|<strong/, pick: boldHeads, opening: '일의 별', question: '내 일의 별은 어디를 가리키나요?' }),
  'astro-talent-attraction': edition('astro_talent_attraction_deep', '윤달', { heading: /<strong/, opening: '재능과 매력', question: '내 매력은 어디에서 빛나나요?' }),
  'astro-relationship': edition('astro_relationship_deep', '윤달', { heading: /<strong/, opening: '관계의 별', question: '나는 어떤 사랑을 하나요?' }),
  'astro-growth-shadow': edition('astro_growth_shadow_deep', '윤달', { heading: /<strong/, opening: '과제의 별', question: '내가 넘어야 할 문턱은 무엇인가요?' }),
  'astro-career-room': edition('astro_stellar_career_room', '윤달', { ...ROOM, opening: '일과 역할', question: '세상에 어떤 이름으로 남을까요?' }),
  'astro-talent-room': edition('astro_stellar_talent_room', '윤달', { ...ROOM, opening: '재능과 끌림', question: '내 매력은 사람에게 어떻게 닿나요?' }),
  'astro-relationship-room': edition('astro_stellar_relationship_room', '윤달', { ...ROOM, opening: '관계의 문', question: '사랑은 어디로 들어와 머무나요?' }),
  'astro-growth-room': edition('astro_stellar_growth_room', '윤달', { ...ROOM, opening: '과제와 변화', question: '나는 무엇을 지나고 있나요?' }),
  // 첫 사람은 연애와 돈 칸에 같은 금성 흐름(날짜까지 같은 한 줄)이 실려 둘째 사람으로 담는다.
  'astro-yearly': edition('astro_yearly_transit', '윤달', { sample: PEOPLE[1], heading: /class="(?:as-h4|as-year-month|as-year-field)"/, opening: '한 해의 별', question: '올해 별은 언제 움직이나요?' }),
  'nakshatra-vvip': edition('nakshatra-vvip-codex', '윤달', { heading: /<h3>/, opening: '두 하늘의 이름', question: '내 별의 주인은 누구인가요?', pick: codexPage }),
});
