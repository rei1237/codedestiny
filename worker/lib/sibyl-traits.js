// 시빌라 연간 리포트의 성향 묶음(2026-12-17 2-3b, docs/context/trait-first.md "상담 묶음"). 새 2판 기록이 시작할 때 한 번 저장한다.
// 시빌라 본문은 숫자·한자·간지·전문용어를 쓰지 않는다(sibyl-report-store.js 의 검사). 그래서 성향 줄에서 근거 이름을 떼고 뜻만 싣는다.
// 🔴 묶음이 없는 기록은 예전 지시문과 본문을 그대로 쓴다.
import { appendAnswerVoice } from './consultation-answer-contract.js';
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackLines, traitPackOf, traitPackOn } from './consultation-trait-pack.js';
import { systemTraitProfile } from './consultation-trait-source.js';
import { TRAIT_FIRST_META_V2 } from './trait-profile/index.js';

// 성향을 맡는 장만 적는다. 위험·균형·연간·월별 장은 계산된 흐름이 주제라 성향을 되풀이하지 않는다.
const CHAPTERS = [{ id: 'coreMatrix' }, { id: 'aptitudeAnalysis', topic: 'work' }, { id: 'tenGodPattern', topic: 'mind' },
  { id: 'relationship', topic: 'love' }, { id: 'moneyCareer', topic: 'money' }, { id: 'finalMessage', topic: 'decision' }];
const PILLARS = { 년주: 'year', 연주: 'year', 월주: 'month', 일주: 'day', 시주: 'hour' };

/** 켜지지 않았거나 명식을 읽지 못하면 null — 예전 방식으로 시작한다. @param {() => object} readAnalysis buildSibylAnnual 결과를 돌려주는 함수 */
export function startSibylReading(env, readAnalysis, locale = 'ko') {
  if (!traitPackOn(env, 'sibyl-annual', locale)) return null;
  try {
    const pillars = Object.fromEntries(readAnalysis().pillars.map(({ label, pillar }) => [PILLARS[label], pillar]));
    const traitPack = buildTraitPack({ profiles: [systemTraitProfile('saju', { pillars, timeUnknown: !pillars.hour })], chapters: CHAPTERS });
    return traitPack && { traitFirst: TRAIT_FIRST_META_V2, answerVoice: TRAIT_PACK_VOICE, traitPack };
  } catch {
    return null;
  }
}
export const sibylReadingOf = (reading) => (traitPackOf(reading?.traitPack) ? reading : null);

const plain = (line) => line.replace(/\s*\((?:근거: )?사주 · .*?\)(?=:\s|$)/u, '').replace(' 근거 괄호 속 체계 이름을 바꿔 부르지 않고, 용어는 쉬운 말로 푼다.', '');
function traitBlock(pack, wanted) {
  const rows = wanted.filter(([key]) => pack.rows[key]), seen = new Set();
  return rows.flatMap(([key, title]) => [`[${title}에 싣는 성향]`, ...traitPackLines(pack, key, { level: key === pack.opening ? 0 : 1, then: '이어서 올해의 핵심을 말한다.' })
    .filter((line) => !/^\[|첫 장에서 이미 말한/u.test(line) && !(line.startsWith('- 쓰는 법') && (seen.size || !seen.add(line)))).map(plain)]);
}

/** 새 기록의 지시문. 첫 호출은 열 장 전부, 보완 호출은 남은 장만 쓴다. */
export function buildSibylTraitPrompt(reading, analysis, chapters, wanted, notes = '') {
  const { traitPack, answerVoice } = reading, opening = wanted.some(([key]) => key === traitPack.opening);
  const body = `당신은 한 해의 흐름을 읽는 시빌라입니다. 앞에 앉은 한 사람에게 존댓말로, 확신 있고 신비로운 목소리로 말합니다. 제공된 명리 계산 사실만 근거로 씁니다.
계산하지 말고 미래 사건을 정해진 일처럼 말하지 마세요. 사건 확률, 성공 보장, 공포·모욕, 투자·의료 판단 대행은 해명 없이 아예 쓰지 않습니다.
${opening ? `'${chapters[0][1]}'은 아래 대표 성향으로 이 사람을 먼저 알아보고, 이어서 올해의 핵심을 말합니다. ` : ''}나머지 장은 그 장의 판단 → 이유 → 생활에서 알아볼 장면 → 해 볼 행동 → 생각을 바꿀 신호를 자연스러운 짧은 문단으로 쓰세요. 성향이 배정된 장은 그 성향의 장면 한두 문장으로 시작합니다. 같은 문장이나 같은 조언으로 분량을 채우지 마세요. 직장 밖의 일에도 적용하세요.
각 장은 한글 600~900자${wanted.length === chapters.length ? ', 전체 7000~9000자' : ''}를 목표로 합니다. 태어난 시각이나 큰 흐름의 근거가 없으면 꺼내지 말고 있는 근거를 더 깊이 푸세요.
${traitBlock(traitPack, wanted).join('\n')}${notes ? `\n나머지 장은 이미 완성되었습니다. 아래 ${wanted.length}개 장만 순서대로 다시 작성하세요.\n보완 요청:\n${notes}` : ''}`;
  return `${appendAnswerVoice(body, answerVoice, { service: 'sibyl-annual', scope: 'life', reading: 'natal', locale: 'ko' })}

[본문 표기 규칙 — 위의 모든 지시보다 우선]
숫자·날짜·간지·사주 전문용어는 화면이 계산값 그대로 보여 줍니다. 상담 본문에는 숫자, 퍼센트, 한자, 간지, 달 이름, 십성과 용신 같은 전문용어를 쓰지 말고 '아래 근거의 주의 구간'처럼 가리키세요. "반드시", "무조건"도 쓰지 않습니다.
JSON만 반환: {"chapters":[{"key":"지정 key","content":"상담 본문","evidenceIds":["annual 또는 major 또는 month-1 등 제공 근거 ID"]}]}. ${notes ? '' : '반드시 아래 열 장을 순서대로 작성하세요.'}
장: ${JSON.stringify(wanted)}
계산 근거: ${JSON.stringify(analysis)}`;
}

/** 열 장이 모두 통과한 뒤 빠진 성향을 채운다. scrub 은 본문 검사에 걸리는 문장을 덜어 내는 함수다. */
export function fillSibylTraits(reading, chapters, scrub) {
  const saved = sibylReadingOf(reading);
  if (!saved) return chapters;
  return chapters.map((chapter) => {
    const spoken = chapters.filter((other) => other !== chapter).map((other) => other.content).join('\n');
    const missing = scrub(missingTraitText(saved.traitPack, chapter.key, chapter.content, spoken));
    // 여는 말 한 문장만 남았으면 더하지 않는다.
    return (missing.match(/[.!?](?:\s|$)/gu) || []).length > 1 ? { ...chapter, content: `${missing}\n\n${chapter.content}` } : chapter;
  });
}
