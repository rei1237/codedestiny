// 대표 상담(인생의 책·인생 총운·연애 비책·신년운세) 새 판 목소리 mock 리허설(2026-12-16 consultation-voice 2.4-2).
// LLM·네트워크·DB 를 부르지 않는다. 가상 명식과 손으로 쓴 원문(scripts/fixtures/signature-counsel-mock.mjs)을 실제 지시문
// 조립·생성 뒤 교정·조립 코드에 통과시켜 채점기 표본(consultation-voice-sample-v1)으로 쓴다.
// 사용: node scripts/signature-counsel-voice-rehearse.mjs [--write]
//   --write : lib/consultation/samples/signature-*.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { calculateLifeBookAiSaju } from '../worker/lib/life-book-ai-saju.js';
import { connectLifeBookSajuAuthority } from '../worker/lib/saju-authority-consumer.js';
import { LIFE_BOOK_COUNSEL_PLAN_VERSION } from '../worker/lib/life-book-counsel.js';
import { __lifeBookAiTestUtils as lifeBook } from '../worker/routes/life-book-ai.js';
import { calculateLoveSecretAiSaju, normalizeLoveSecretAiInput } from '../worker/lib/love-secret-ai-calculation.js';
import { LOVE_SECRET_AI_COUNSEL_GROUPS, LOVE_SPEAKER_BY_GROUP, loveSecretGroupsForPlan, assembleLoveSecretConsultation, buildLoveSecretGroupPrompt, dedupeLoveSecretSections, parseLoveSecretGroupResponse, validateLoveSecretConsultation } from '../worker/lib/love-secret-ai-prompt.js';
import { finishLoveCounselGroup, loveCounselHelps, loveCounselPracticeRows } from '../worker/lib/love-secret-counsel.js';
import { NEW_YEAR_COUNSEL_PLAN_VERSION, finishNewYearCounselText, newYearCounselFacts, newYearPracticeRows } from '../worker/lib/new-year-counsel.js';
import { connectNewYearTiming } from '../worker/lib/representative-consumer-facts.js';
import { SAJU_COUNSEL_WORDING } from '../worker/lib/saju-authority-consumer.js';
import { __newYearAiTestUtils as newYear } from '../worker/routes/new-year-ai.js';
import { LIFE_BOOK_MOCK, LOVE_MOCK, NEW_YEAR_MOCK, SIGNATURE_MOCK_NOW as NOW, SIGNATURE_MOCK_BIRTH as BIRTH, SIGNATURE_MOCK_YEAR as YEAR } from './fixtures/signature-counsel-mock.mjs';

const NOTE = '가상 명식(임신·병오·신유·임진, 2026년)과 손으로 쓴 원문으로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 원문에 섞은 면책 문장·작업 용어·이음말 없는 약점은 생성 뒤 교정이 고쳤다.';
const split = (text) => String(text || '').split(/\n\s*\n/u).map((row) => row.trim()).filter(Boolean);
const sample = (id, fields) => ({ schema: 'consultation-voice-sample-v1', id, note: NOTE, ...fields });

const CHAPTER_KEYS = {
  lifeBook: ['nature', 'mind', 'work', 'love', 'money', 'family', 'rhythm', 'daewoon', 'seun', 'closing'],
  lifeFortune: ['nature', 'mind', 'work', 'money', 'love', 'family', 'rhythm', 'daewoon', 'seun', 'closing'],
};
/** 인생의 책·인생 총운. raw 를 주면 그 원문으로 만든다(변이 확인용). */
export function rehearseLifeBook(consultationType = 'lifeBook', raw = LIFE_BOOK_MOCK) {
  const input = { consultationType, serviceType: consultationType, topic: raw.topic, locale: 'ko', birthInfo: BIRTH };
  const sajuResult = connectLifeBookSajuAuthority(calculateLifeBookAiSaju(BIRTH, { year: YEAR }), { enabled: true });
  const plan = lifeBook.buildSectionPlan(input, { version: LIFE_BOOK_COUNSEL_PLAN_VERSION });
  const sections = {}, prompts = {};
  plan.forEach((section, no) => {
    const facts = lifeBook.lifeBookCounselFacts(sajuResult, section);
    prompts[section.id] = lifeBook.buildSectionPrompt(input, lifeBook.pickSajuSlice(sajuResult, section.evidenceRefs), section, '', { facts });
    const chapter = raw.chapters[CHAPTER_KEYS[consultationType][section.index]];
    const parsed = section.kind === 'frame' ? { ...raw.frame, ...(consultationType === 'lifeFortune' ? { title: `인생 총운 — ${raw.frame.title}` } : {}) }
      : section.kind === 'expert' ? raw.readings[section.index]
        : { summary: chapter.summary, content: (section.half ? chapter[section.half] : [...chapter.a, ...chapter.b]).join('\n\n'), advice: chapter.advice };
    sections[section.id] = { id: section.id, ok: true, body: lifeBook.finishLifeBookCounselBody(section, lifeBook.normalizeSectionBody(section, parsed), { helps: facts.helps, no }) };
  });
  const report = lifeBook.assembleReport(input, plan, sections);
  const roles = { 1: 'temperament', 8: 'timing', 9: 'timing', 10: 'closing' };
  return {
    prompts, report,
    sample: sample(`signature-${consultationType === 'lifeBook' ? 'life-book' : 'life-fortune'}`, {
      narrator: '윤달', question: raw.topic,
      chapters: [
        ...report.chapters.map((chapter) => ({ role: roles[chapter.chapterNumber] || 'reading', title: chapter.title, speaker: '윤달', paragraphs: [chapter.summary, ...split(chapter.content), ...chapter.advice] })),
        ...report.expertReadings.map((reading) => ({ role: 'reading', title: reading.title, speaker: '윤달', paragraphs: [...split(reading.content), ...reading.guidance] })),
        { role: 'closing', title: '맺는 말', speaker: '윤달', paragraphs: split(report.finalMessage) },
      ],
      practice: { actionPlan: report.actionPlan },
    }),
  };
}

/** 연애 비책. 생성 응답 파서·교정·조립·되풀이 정리까지 실제 코드를 지난다. 표본은 3판, plan 5 는 8부 34장(궁합 부, 7일 실천 표 없음)을 지난다. */
export function rehearseLoveSecret(raw = LOVE_MOCK, { plan = 3 } = {}) {
  const normalized = normalizeLoveSecretAiInput(raw.body);
  const sajuResult = calculateLoveSecretAiSaju(normalized, { authorityEnabled: true, counselWording: true, nowMs: NOW });
  const groups = plan === 3 ? LOVE_SECRET_AI_COUNSEL_GROUPS : loveSecretGroupsForPlan(plan), helps = loveCounselHelps(sajuResult), prompts = {};
  // 장 본문은 필드 이름으로 찾는다. 판이 바뀌어 장이 다른 부로 옮겨 가도 같은 원문을 쓴다.
  const byField = { ...Object.fromEntries(LOVE_SECRET_AI_COUNSEL_GROUPS.flatMap((group) => group.sections.map((section, index) => [section.field, raw.groups[group.key].sections[index]]))), ...raw.compatSections };
  const rows = groups.map((group) => {
    prompts[group.key] = buildLoveSecretGroupPrompt(normalized.input, sajuResult, group);
    const { sevenDayGuide, ...rest } = raw.groups[group.key] || {};
    const mock = group.v5 ? rest : { ...rest, ...(sevenDayGuide ? { sevenDayGuide } : {}) };
    const text = JSON.stringify({ ...mock, sections: group.sections.map((section) => ({ title: section.title, body: byField[section.field] })) });
    return finishLoveCounselGroup(group, parseLoveSecretGroupResponse(text, group, { lengthRepair: true }), { helps, groups });
  });
  const assembled = dedupeLoveSecretSections(assembleLoveSecretConsultation(rows, { input: normalized.input, sajuResult }));
  const reading = { ...assembled.reading, actionPlan: loveCounselPracticeRows(assembled.reading.sevenDayGuide) };
  const speakerOf = new Map(groups.flatMap((group) => group.sections.map((section) => [section.title, LOVE_SPEAKER_BY_GROUP[group.key] === 'hanbi' ? '서한비' : '연이'])));
  const roles = { [groups[0].sections[0].title]: 'temperament', '마지막 상담사의 한마디': 'closing' };
  return {
    prompts, rows, assembled: { ...assembled, reading }, quality: validateLoveSecretConsultation(assembled, { sajuResult }),
    sample: sample('signature-love-secret', {
      narrator: '연이', question: raw.body.userQuestion,
      chapters: [
        ...assembled.sections.map((section) => ({ role: roles[section.title] || (/타이밍|올해|날짜|결혼운|30일/u.test(section.title) ? 'timing' : 'reading'), title: section.title, speaker: speakerOf.get(section.title), paragraphs: split(section.body) })),
        { role: 'closing', title: '마지막 한마디', speaker: '연이', paragraphs: [reading.finalMessage, assembled.finalLine, ...reading.actionSecrets] },
      ],
      practice: { actionPlan: reading.actionPlan },
    }),
  };
}

/** 신년운세. 계산 표기·지시문·교정·실천표 분리·조립·품질 검사까지 실제 코드를 지난다. */
export function rehearseNewYear(raw = NEW_YEAR_MOCK) {
  const { input } = newYear.normalizeConsultationInput(raw.body);
  const fortuneData = connectNewYearTiming(newYear.calculateNewYearFortuneData(input, { authorityEnabled: true, wording: SAJU_COUNSEL_WORDING }), input.birthInfo, { SAJU_CONSUMER_FACTS_V1: 'true' });
  const plan = newYear.newYearSectionsForPlan(NEW_YEAR_COUNSEL_PLAN_VERSION), helps = newYearCounselFacts(fortuneData).helps, prompts = {};
  const results = [];
  plan.forEach((section, no) => {
    prompts[section.key] = newYear.buildSectionPrompt(input, fortuneData, section, [], '', results);
    results.push({ key: section.key, section, ok: true, ...finishNewYearCounselText(raw.sections[section.key], { helps, no, withHelp: section.key !== 'monthly' }) });
  });
  const text = newYear.assembleConsultationSections(results);
  const actionPlan = newYearPracticeRows(results.find((row) => row.key === 'health').actionPlan, fortuneData);
  const roles = { nature: 'temperament', overview: 'timing', monthly: 'timing', health: 'closing' };
  return {
    prompts, results, text, actionPlan, fortuneData,
    quality: newYear.validateConsultationQuality(text, { fortuneData, hasCustomQuestion: true, counsel: true }),
    session: newYear.publicSession({ id: 'mock', status: 'completed', year: YEAR, birthInfo: input.birthInfo,
      messages: [{ role: 'user', content: input.topic }, { role: 'assistant', content: text }],
      llmMeta: { sectionPlanVersion: NEW_YEAR_COUNSEL_PLAN_VERSION, fortuneData, actionPlan, sections: results.map((row) => ({ key: row.key, label: row.section.label, text: row.text })) } }),
    sample: sample('signature-new-year', {
      narrator: '네오', question: raw.body.question,
      chapters: results.map((row) => ({ role: roles[row.key] || 'reading', title: row.section.label, speaker: '네오',
        paragraphs: split(row.text).map((paragraph) => paragraph.replace(/\*\*/g, '')) })),
      practice: { actionPlan },
    }),
  };
}

export const SIGNATURE_SAMPLES = Object.freeze({
  'lib/consultation/samples/signature-life-book.json': () => rehearseLifeBook('lifeBook').sample,
  'lib/consultation/samples/signature-life-fortune.json': () => rehearseLifeBook('lifeFortune').sample,
  'lib/consultation/samples/signature-love-secret.json': () => rehearseLoveSecret().sample,
  'lib/consultation/samples/signature-new-year.json': () => rehearseNewYear().sample,
});
export const renderSignatureSample = (path) => `${JSON.stringify(SIGNATURE_SAMPLES[path](), null, 1)}\n`;

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  for (const path of Object.keys(SIGNATURE_SAMPLES)) {
    const file = new URL(`../${path}`, import.meta.url);
    const body = renderSignatureSample(path);
    if (process.argv.includes('--write')) fs.writeFileSync(file, body);
    const stale = !fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== body;
    console.log(JSON.stringify({ sample: path, stale }));
    if (stale) process.exitCode = 1;
  }
}
