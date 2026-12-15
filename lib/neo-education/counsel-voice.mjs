// 네오 진로 상담의 생성 뒤 목소리 교정(2026-12-16 consultation-voice 2.4-0, 정본 docs/context/consultation-voice.md).
// 8차 실호출 원문에서 나온 두 가지를 결정적으로 고친다. 모델을 부르지 않고, 거부하거나 다시 쓰게 하지도 않는다(규칙 17).
//   1. 장면: 부모가 답하지 않은 모습을 본 것처럼 적었다("기록하는 활동을 스스로 해내곤 합니다") → "~하는 편입니다".
//      관찰로 남는 것은 부모가 실제로 고른 관찰 응답뿐이다.
//   2. 도움: 약점을 짚은 장에 "이렇게 하면 도움이 됩니다"가 이어지지 않으면 이미 쓴 행동 앞에 잇거나 한 문장을 붙인다.
// 새로 만드는 리포트에만 쓴다. 저장된 리포트는 봉인값으로 다시 열리고 이 파일을 거치지 않는다.
import { counselSentences, HELP_BACKWARD, HELP_CONNECTIVE, isActionSentence, isConcreteAction, isWeaknessSentence, weaknessFollowUp } from '../consultation/weakness-help.mjs';
import { NEO_EDUCATION_REPORT_CHAPTERS, PARENT_OBSERVED_CUES, validateNeoEducationNarrative } from './report.mjs';

// ── 1. 본 것처럼 적은 장면 ──
const END = '([.!]*\\s*)$';
const ADVERB = '(?:(?:자주|종종|흔히|곧잘|가끔|늘|쉽게|잘)\\s*)?';
const BY_FORM = [
  // "몰두하는 모습을 자주 보이곤 합니다", "던지는 모습이 자주 관찰됩니다", "읽는 모습을 흔히 볼 수 있습니다"
  { pattern: new RegExp(`(?<=[가-힣])(는)\\s*모습(?:을|이|도)\\s*${ADVERB}(?:보이곤\\s*(?:합니다|해요)|보(?:입니다|여요|여\\s*(?:줍니다|줘요))|관찰(?:됩니다|돼요|되곤\\s*(?:합니다|해요))|눈에\\s*띕니다|(?:볼|보실|확인할|확인하실)\\s*수\\s*있(?:습니다|어요))${END}`, 'u'), stem: () => '는' },
  // "집중력이 떨어진 태도를 보입니다"
  { pattern: new RegExp(`((?:태도|반응|기색|집중력)(?:를|을)\\s*)보(?:입니다|여요|이곤\\s*(?:합니다|해요))${END}`, 'u'), stem: match => `${match[1]}보이는` },
  // "스스로 해내곤 합니다", "답답함을 느끼고는 해요"
  { pattern: new RegExp(`([가-힣])(?:곤|고는)\\s*(?:합니다|해요|한답니다|하지요|하죠)${END}`, 'u'), stem: match => `${dropRieul(match[1])}는` },
];
// 버릇을 말하는 부사·장소와 함께 쓴 현재형("평소 … 오랜 시간을 보냅니다"). 흔한 동사만 바꾼다.
const HABIT_CUE = /(?:^|\s)(?:평소|자주|종종|흔히|매일|주말(?:에|이면|마다)|방과\s*후|집(?:에서|이나)|학교(?:에서|나)|교실에서)/u;
const HABIT_VERBS = [[/보냅니다|보내요/, '보내는'], [/몰두(?:합니다|해요)/, '몰두하는'], [/몰입(?:합니다|해요)/, '몰입하는'], [/관찰(?:합니다|해요)/, '관찰하는'],
  [/기록(?:합니다|해요)/, '기록하는'], [/정리(?:합니다|해요)/, '정리하는'], [/질문(?:합니다|해요)/, '질문하는'], [/던집니다|던져요/, '던지는'],
  [/찾아봅니다|찾아봐요/, '찾아보는'], [/읽습니다|읽어요/, '읽는'], [/만듭니다|만들어요/, '만드는'], [/즐깁니다|즐겨요/, '즐기는'],
  [/물어봅니다|물어봐요/, '물어보는'], [/파고듭니다|파고들어요/, '파고드는'], [/반복(?:합니다|해요)/, '반복하는']]
  .map(([verb, stem]) => ({ pattern: new RegExp(`(?:${verb.source})${END}`, 'u'), stem: () => stem, cue: HABIT_CUE }));
const NOT_CHILD = /부모님(?:께서|은|이|의)|네오|저는|이\s*상담|오늘\s*상담|운이|대운|대한|궁에/u;
const PARENT_SAID = /부모님(?:께서|이)?\s*(?:이미\s*)?(?:관찰(?:해\s*주신|하신)|보신|말씀해\s*주신|답해\s*주신|알려\s*주신)\s*(?:것처럼|대로|모습처럼|바와\s*같이)\s*,?\s*/u;
const WATCHING = /^(\s*)(?:(?:집|학교|집이나\s*학교)에서\s*)?아이를\s*(?:지켜보면|관찰(?:해\s*보)?면|살펴보면)\s*,?\s*/u;
// '만들'+'는' → '만드는'. 받침 ㄹ 만 떨어진다.
function dropRieul(syllable) {
  const code = syllable.charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 === 8 ? String.fromCharCode(syllable.charCodeAt(0) - 8) : syllable;
}
/** 관찰로 적을 수 있는 응답: 부모가 고른 관찰 답의 신호. */
const parentCues = learning => (learning?.evidence || []).filter(item => item.source === 'parent-observation').map(item => PARENT_OBSERVED_CUES[item.value]).filter(Boolean);

function tendency(sentence, strong) {
  for (const { pattern, stem, cue } of [...BY_FORM, ...HABIT_VERBS]) {
    if (cue && !cue.test(sentence)) continue;
    const match = pattern.exec(sentence);
    if (!match) continue;
    const before = sentence.slice(0, match.index);
    if (/(?:이런|그런|이러한|그러한|같은|다른)\s*$/u.test(before)) return sentence;
    const polite = /(?:요|죠)[.!]*\s*$/u.test(sentence);
    const ending = strong ? (polite ? '성향이 강해요' : '성향이 강합니다') : (polite ? '편이에요' : '편입니다');
    return `${before}${stem(match)} ${ending}${match[match.length - 1] || ''}`.replace(WATCHING, '$1');
  }
  return sentence;
}
/** 부모가 답하지 않은 장면을 경향으로 바꾼 문단. 바뀐 것이 없으면 원문 그대로다. */
function correctScenes(block, cues, counter) {
  const observed = sentence => (block.basis === 'parent-observation' || PARENT_SAID.test(sentence)) && cues.some(cue => cue.test(sentence));
  return counselSentences(block.content).map(({ text, sep }) => {
    if (observed(text)) return text + sep;
    // 부모가 고르지 않은 모습에는 "부모님이 관찰하신 대로"도 붙이지 않는다.
    const claimed = text.replace(PARENT_SAID, '');
    if (NOT_CHILD.test(claimed)) return claimed + sep;
    const next = tendency(claimed, !isWeaknessSentence(claimed) && counter.n % 3 === 2);
    if (next !== claimed) counter.n += 1;
    return next + sep;
  }).join('');
}

// ── 2. 약점 뒤의 도움 ──
// 모델이 프롬프트 말을 이름처럼 되풀이한 꼴(8차: 한 장에 네 번 "이렇게 하면 도움이 되는 행동으로, …"). 장마다 첫 번째만 도입으로 푼다.
const LEAD = '이렇게 하면 도움이 됩니다.';
const NAMED_HELP = /이렇게\s*하면\s*도움이\s*되는\s*(?:행동|방법|실천|습관)(?:으로|로|은|는)\s*,?\s*/gu;
const FIXED_HELP = Object.freeze({
  starlight: '하루를 마칠 때 잘한 일 하나와 어려웠던 일 하나를 차례로 말하게 해 주면 도움이 됩니다.',
  aptitude: '새로 배운 것을 아이가 자기 말로 한 번 설명하게 해 주면 도움이 됩니다.',
  talent: '흥미가 식은 날에는 같은 주제를 만들기나 그리기로 바꿔 주면 도움이 됩니다.',
  learning: '어려운 과제는 10분 안에 끝나는 조각으로 나누어 시작하면 도움이 됩니다.',
  environment: '집중이 흐트러진 날에는 자리를 바꾸고 5분 쉰 뒤 다시 시작하게 해 주면 도움이 됩니다.',
  cycles: '시기가 바뀔 때는 잠자는 시간과 쉬는 날을 먼저 정해 두면 도움이 됩니다.',
  parent: '의견이 부딪힐 때는 아이의 말을 그대로 한 번 되풀이한 뒤 부모님의 생각을 말하면 도움이 됩니다.',
  roadmap: '계획이 밀린 주에는 할 일을 하나로 줄이고 그것만 끝내게 해 주면 도움이 됩니다.',
});
function joinHelp(narrative) {
  for (const chapter of NEO_EDUCATION_REPORT_CHAPTERS) {
    const fixed = FIXED_HELP[chapter.id];
    const blocks = chapter.fields.flatMap(field => Array.isArray(narrative[field]) ? narrative[field] : []).filter(block => typeof block?.content === 'string');
    if (!fixed || !blocks.length) continue;
    let named = 0;
    for (const block of blocks) block.content = block.content.replace(NAMED_HELP, () => (named++ ? '' : `${LEAD} `));
    if (weaknessFollowUp(blocks.map(block => block.content)).followed) continue;
    const cells = blocks.flatMap((block, at) => counselSentences(block.content).map((part, index) => ({ at, index, text: part.text.trim() })));
    const weak = cells.findIndex(cell => isWeaknessSentence(cell.text));
    const actions = cells.slice(weak + 1).filter(cell => isActionSentence(cell.text) && !HELP_BACKWARD.test(cell.text));
    const action = actions.find(cell => isConcreteAction(cell.text)) || actions[0];
    if (!action) { blocks[cells[weak].at].content = `${blocks[cells[weak].at].content.trim()} ${fixed}`; continue; }
    blocks[action.at].content = counselSentences(blocks[action.at].content)
      .map((part, index) => (index === action.index ? `${/^\s*/u.exec(part.text)[0]}${LEAD} ${part.text.trim().replace(HELP_CONNECTIVE, '')}` : part.text) + part.sep).join('');
  }
}

const eachBlock = (narrative, change) => {
  for (const blocks of Object.values(narrative)) if (Array.isArray(blocks)) for (const block of blocks)
    if (typeof block?.content === 'string') block.content = change(block);
};
/**
 * 두 교정을 차례로 적용한다. 교정 뒤 검사를 통과하지 못하면 그 교정만 되돌린다(원문 유지).
 * @param {any} narrative
 * @param {{ context: any, learning: any }} prepared
 * @returns {{ narrative: any, kinds: string[] }}
 */
export function correctNeoEducationCounselVoice(narrative, prepared) {
  if (!narrative || typeof narrative !== 'object' || Array.isArray(narrative)) return { narrative, kinds: [] };
  const cues = parentCues(prepared.learning), counter = { n: 0 };
  const steps = [
    ['scene-as-tendency', draft => eachBlock(draft, block => correctScenes(block, cues, counter))],
    ['help-joined', joinHelp],
  ];
  const fields = Object.keys(narrative), valid = draft => validateNeoEducationNarrative(draft, prepared, undefined, fields).ok;
  const wasValid = valid(narrative), kinds = [];
  let current = narrative;
  for (const [kind, apply] of steps) {
    const draft = structuredClone(current);
    apply(draft);
    if (JSON.stringify(draft) === JSON.stringify(current) || (wasValid && !valid(draft))) continue;
    current = draft; kinds.push(kind);
  }
  return { narrative: current, kinds };
}
