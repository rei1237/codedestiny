// 사주 전문가 상담(saju_ai_question_prompt) 3판 목소리 mock 리허설(2026-12-16 consultation-voice 2.4-1).
// LLM·네트워크·DB 를 부르지 않는다. 가상 명식과 손으로 쓴 원문(scripts/fixtures/saju-counsel-mock.mjs)을 실제 지시문
// 조립과 생성 뒤 교정(worker/lib/saju-ai-counsel.js)에 통과시켜 채점기 표본(consultation-voice-sample-v1)으로 쓴다.
// 채점기 목록 config/consultation-voice-manifest.json 의 saju_ai_question_prompt 가 이 표본을 문다.
// 사용: node scripts/saju-counsel-voice-rehearse.mjs [--write]
//   --write : lib/consultation/samples/saju-counsel.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSajuAIPromptWithDomain, selectSajuPromptAuthority } from '../worker/lib/saju-ai-prompt.js';
import { SAJU_COUNSEL_SECTION_GROUPS, buildSajuCounselFacts, buildSajuCounselPromptPrefix, finishSajuCounselSection, readSajuCounselPractice, sajuCounselPracticeLine } from '../worker/lib/saju-ai-counsel.js';
import { SAJU_COUNSEL_MOCK_QUESTION as QUESTION, SAJU_COUNSEL_MOCK_RESULT as RESULT, SAJU_COUNSEL_MOCK_SECTIONS as RAW, SAJU_COUNSEL_MOCK_YEAR as YEAR } from './fixtures/saju-counsel-mock.mjs';

export const SAJU_COUNSEL_SAMPLE_PATH = 'lib/consultation/samples/saju-counsel.json';
const ROLES = { 1: 'temperament', 2: 'answer', 7: 'timing', 8: 'timing', 11: 'practice', 12: 'closing' };
const PERSONA = { YEONI_LETTER: '연이', YEONI_ACTION: '연이', NEO_CONCLUSION: '네오', NEO_BASIS: '네오', NEO_CAUTION: '네오', NEO_NEXT_CHECK: '네오' };

/** 손님이 보는 글. raw 를 주면 그 원문으로 만든다(채점기가 무는지 보는 변이 확인용). */
export function rehearseSajuCounsel(raw = RAW) {
  const built = buildSajuAIPromptWithDomain({ question: QUESTION, sajuResult: RESULT, domain: 'career', sajuAuthority: selectSajuPromptAuthority(RESULT, { enabled: true }) });
  const facts = buildSajuCounselFacts({ factSnapshot: built.factSnapshot, sajuResult: RESULT, readingYear: YEAR });
  const sections = SAJU_COUNSEL_SECTION_GROUPS.map((group) => finishSajuCounselSection(raw[group.key], group, { helps: facts.helps }));
  const text = sections.map((section) => section.text).join('\n\n');
  const practice = readSajuCounselPractice(text);
  const table = new Set((practice?.actionPlan || []).map(sajuCounselPracticeLine));
  const titles = new Map(SAJU_COUNSEL_SECTION_GROUPS.flatMap((group) => group.chapters.map((chapter) => [`${chapter.no}. ${chapter.title}`, chapter])));
  const chapters = [];
  const voices = { 연이: [], 네오: [] };
  for (const line of text.split('\n').map((value) => value.trim()).filter(Boolean)) {
    const chapter = titles.get(line);
    const field = /^([A-Z_]+):\s*(.+)$/u.exec(line);
    if (chapter) chapters.push({ role: ROLES[chapter.no] || 'reading', title: chapter.title, paragraphs: [] });
    else if (field) voices[PERSONA[field[1]]].push(field[2]);
    else if (!line.startsWith('[[') && !table.has(line)) chapters.at(-1).paragraphs.push(line);
  }
  return {
    facts, text, practice,
    prompt: buildSajuCounselPromptPrefix({ facts, question: QUESTION, domainLabel: '직업' }),
    corrections: sections.map((section) => section.corrections),
    sample: {
      schema: 'consultation-voice-sample-v1', id: 'saju-counsel',
      note: '가상 명식(경오·무자·기미·갑술, 2026년)과 손으로 쓴 원문으로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 원문에 섞은 면책 문장·작업 용어·이음말 없는 약점은 생성 뒤 교정이 고쳤다.',
      narrator: '연이', question: QUESTION,
      chapters: [...chapters, { role: 'persona', title: '연이의 편지', speaker: '연이', paragraphs: voices.연이 }, { role: 'persona', title: '네오의 정리', speaker: '네오', paragraphs: voices.네오 }],
      practice,
    },
  };
}

export const renderSajuCounselSample = () => `${JSON.stringify(rehearseSajuCounsel().sample, null, 1)}\n`;

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const file = new URL(`../${SAJU_COUNSEL_SAMPLE_PATH}`, import.meta.url);
  const body = renderSajuCounselSample();
  if (process.argv.includes('--write')) fs.writeFileSync(file, body);
  const stale = !fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== body;
  console.log(JSON.stringify({ sample: SAJU_COUNSEL_SAMPLE_PATH, corrections: rehearseSajuCounsel().corrections, stale }));
  if (stale) process.exitCode = 1;
}
