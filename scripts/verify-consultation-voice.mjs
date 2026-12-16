#!/usr/bin/env node
/**
 * 상담 결과 "마스터 직접 상담" 채점기 (2026-12-15, 정본 docs/context/consultation-voice.md).
 *
 * 목록 config/consultation-voice-manifest.json 이 카탈로그 상품 전부를 분류한다.
 *   enforced — 등록한 mock 출력(fixture)·고정 문구(source)를 아래 기준으로 채점한다. 하나라도 어기면 실패.
 *   pending  — 아직 개편 라운드 전이다. 목록에만 올리고 실패시키지 않는다(round 필수).
 *   excluded — 판매 종료·과거 상품·사람 작성 등 채점 대상이 아니다(reason 필수).
 * 라운드가 끝난 상품은 pending → enforced 로 바꾸고 mock 출력을 samples 에 건다.
 *
 * fail-closed (CLAUDE.md 원칙 10):
 *   - 카탈로그(scripts/lib/paid-delivery-inventory.mjs)에 있는데 목록에 없는 상품 → 실패
 *   - 목록에 있는데 카탈로그에 없는 상품, 모르는 필드·상태, 빈 samples, 없는 파일, 모르는 표본 형식 → 실패
 *   - 채점한 enforced 항목이 0개면 실패(아무것도 안 보는 가드는 가드가 아니다)
 *
 * 채점 기준(enforced):
 *   1. 면책·유보 문장 0 — lib/consultation/hedge-scrub.mjs 와 같은 분류기. 안전선 주제는 safetyAllowance 만큼만 허용(기본 0)
 *   2. 첫 장이 타고난 성향 풀이(role 'temperament') — temperamentFirst 가 false 면 건너뛴다. leadRoles(예: 흑월 'verdict')는 앞에 와도 된다
 *   3. 틀 문장 반복 0 — 공백·문장부호를 뺀 minRepeatChars 자 이상 문장이 두 번 나오면 실패
 *   4. 화자 일치 — 표본 narrator·장 speaker 가 목록과 같고, 다른 마스터로 자기소개하지 않고, '~냥'은 영냥이만 쓴다
 *   5. 타로(tarot:true) — 카드마다 이름·자리·정역이 있고, 풀이가 minCardChars 자 이상이며 카드 이름과 자리를 말한다. 카드 사이 흐름(flow) 필수
 *   6. 약점 → 도움(helpAfterWeakness:true) — 약점·마찰·위험을 짚은 장은 같은 장에서 "이렇게 하면 도움이 돼"와 실제 행동으로 잇는다.
 *      판정은 생성 뒤 보강과 같은 lib/consultation/weakness-help.mjs. 새 라운드는 목록 항목에 helpAfterWeakness 를 켜고 enforced 로 올린다.
 *      'answer' 는 절들이 한 답으로 이어지는 상담(연이 운명 상담)이다 — 앞 절의 약점을 뒤 절이 풀어도 되고, 근거 목록(evidence)은 계산 사실이라 뺀다.
 *
 *   7. 흐린 예측 0 — "~할 수 있어요"(저절로 일어나는 일·상태), "가능성이 높아요", "~지도 몰라요". 능력·선택("직접 고를 수 있어요")은 걸지 않는다.
 *      판정은 lib/consultation/hedged-prediction.mjs. 문구를 아직 고치지 못한 상품만 hedgedPredictionAllowance 로 남은 개수를 적는다(늘면 실패, 줄면 낮추라고 실패).
 *
 *   8. 알아봐 주기(표본의 answerVoice 가 'answer-voice-v6' 일 때만) — 첫 장이 계산에서 나온 성향의 생활 장면으로 열리고, 속마음·장점·약점이 짝으로 있고,
 *      약점 뒤에 도움이 오고, 그 뒤에 질문의 답이 오며, 누구에게나 맞는 문장이 없다. 뒤 장이 같은 성향을 되풀이하지 않는다.
 *      표본에 recognition {reading, question, facts} 를 함께 적는다(facts 는 worker/lib/trait-profile 의 사실 그대로). 판정은 scripts/lib/recognition-score.mjs.
 *      항목에 recognition:true 를 켜면 그 상품의 표본이 모두 v6 여야 한다. 🔴 개발 중 검사다. 고객 결과를 막는 조건으로 쓰지 않는다.
 *
 * 고객 문구의 글자 수 약속도 함께 막는다(2.5a, scripts/lib/length-promise.mjs).
 * LLM 을 부르지 않는다. 실행: npm run verify:consultation-voice
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { classifyHedgeSentence, SAFETY_TOPICS, splitSentences } from '../lib/consultation/hedge-scrub.mjs';
import { classifyHedgedPrediction, withoutQuotes } from '../lib/consultation/hedged-prediction.mjs';
import { weaknessFollowUp } from '../lib/consultation/weakness-help.mjs';
import { verifyNoLengthPromise } from './lib/length-promise.mjs';
import { RECOGNITION_SAMPLE_VOICE, scoreRecognition, weaknessThenAction } from './lib/recognition-score.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const MANIFEST_PATH = 'config/consultation-voice-manifest.json';
export const MANIFEST_SCHEMA = 'consultation-voice-manifest-v1';
export const SAMPLE_SCHEMA = 'consultation-voice-sample-v1';
const STATUSES = ['enforced', 'pending', 'excluded'];
const ENTRY_KEYS = new Set(['id', 'status', 'round', 'reason', 'note', 'narrator', 'coNarrators', 'temperamentFirst', 'leadRoles', 'tarot', 'safetyAllowance', 'hedgedPredictionAllowance', 'samples', 'minCardChars', 'minFlowChars', 'helpAfterWeakness', 'recognition']);
const DEFAULT_KEYS = new Set(['temperamentFirst', 'minCardChars', 'minFlowChars', 'minRepeatChars', 'helpAfterWeakness']);
const SAMPLE_TYPES = ['fixture', 'source'];
const HELP_SCOPES = [true, false, 'answer'];
// 기존 화자 정의(docs/context/design-canon.md 2절, worker/lib/expert-character-persona-text.js)의 마스터 이름.
export const MASTERS = Object.freeze(['영냥이', '연이', '네오', '흑월', '윤달', '무성', '서한비', '꽃돼지']);
const SAFETY_CATEGORIES = new Set(SAFETY_TOPICS.map(([name]) => name));

const compact = (text) => String(text ?? '').replace(/\s+/g, '');
const normalizeSentence = (text) => String(text ?? '').replace(/[\s.,!?。…~'"“”‘’「」『』()[\]·:;-]+/gu, '');
const isText = (value) => typeof value === 'string' && value.trim().length > 0;

/** 표본에서 결과로 보이는 글을 모두 꺼낸다(장 문단·카드 풀이·흐름·실천 블록 문구). */
function resultTexts(sample) {
  const out = [];
  (sample.chapters || []).forEach((chapter, index) => (chapter?.paragraphs || []).forEach((text, k) => out.push({ where: `chapters[${index}].paragraphs[${k}]`, text })));
  (sample.tarot?.cards || []).forEach((card, index) => out.push({ where: `tarot.cards[${index}].reading`, text: card?.reading }));
  if (sample.tarot?.flow) out.push({ where: 'tarot.flow', text: sample.tarot.flow });
  const practice = sample.practice || {};
  (practice.strengths || []).forEach((bar, index) => bar?.note && out.push({ where: `practice.strengths[${index}].note`, text: bar.note }));
  (practice.improvements || []).forEach((bar, index) => bar?.help && out.push({ where: `practice.improvements[${index}].help`, text: bar.help }));
  (practice.actionPlan || []).forEach((row, index) => {
    if (row?.action) out.push({ where: `practice.actionPlan[${index}].action`, text: row.action });
    if (row?.why) out.push({ where: `practice.actionPlan[${index}].why`, text: row.why });
  });
  return out.filter((item) => isText(item.text));
}

function hedgeIssues(texts, entry) {
  const issues = [];
  const safetyCount = {};
  for (const { where, text } of texts) {
    for (const part of splitSentences(text)) {
      const hit = classifyHedgeSentence(part.text);
      if (!hit) continue;
      if (hit.kind === 'generic') { issues.push(`hedge(${hit.category}) ${where}: "${part.text.trim()}"`); continue; }
      safetyCount[hit.category] = (safetyCount[hit.category] || 0) + 1;
      if (safetyCount[hit.category] > (entry.safetyAllowance?.[hit.category] ?? 0)) issues.push(`safety-hedge(${hit.category}) ${where}: "${part.text.trim()}"`);
    }
  }
  return issues;
}

// 7. 흐린 예측. 남은 개수가 목록에 적은 수와 다르면 실패한다 — 고친 뒤에도 허용치가 남아 새 문장을 숨기지 않게.
function hedgedPredictionIssues(texts, entry) {
  const hits = texts.flatMap(({ where, text }) => splitSentences(withoutQuotes(text)).map((part) => ({ where, text: part.text.trim(), hit: classifyHedgedPrediction(part.text) })).filter((item) => item.hit));
  const allowance = entry.hedgedPredictionAllowance ?? 0;
  if (hits.length === allowance) return [];
  if (hits.length < allowance) return [`hedged-prediction: hedgedPredictionAllowance is ${allowance} but only ${hits.length} left — lower it`];
  return hits.map(({ where, text, hit }) => `hedged-prediction(${hit.category}) ${where}: "${hit.match}" in "${text}"`);
}

/** mock 출력 하나를 채점한다. @returns {string[]} 어긴 항목(없으면 통과) */
export function scoreSample(sample, entry, defaults = {}) {
  const issues = [];
  if (sample?.schema !== SAMPLE_SCHEMA) return [`schema: expected ${SAMPLE_SCHEMA}, got ${sample?.schema}`];
  const chapters = Array.isArray(sample.chapters) ? sample.chapters : [];
  if (!chapters.length) issues.push('structure: no chapters');
  chapters.forEach((chapter, index) => {
    if (!isText(chapter?.role) || !isText(chapter?.title)) issues.push(`structure: chapters[${index}] needs role and title`);
    if (!Array.isArray(chapter?.paragraphs) || !chapter.paragraphs.length || !chapter.paragraphs.every(isText)) issues.push(`structure: chapters[${index}] needs non-empty paragraphs`);
  });
  const texts = resultTexts(sample);
  issues.push(...hedgeIssues(texts, entry), ...hedgedPredictionIssues(texts, entry));

  // 2. 성향 먼저
  if (entry.temperamentFirst ?? defaults.temperamentFirst ?? true) {
    const lead = new Set(entry.leadRoles || []);
    const first = chapters.find((chapter) => !lead.has(chapter?.role));
    if (first?.role !== 'temperament') issues.push(`temperament-first: first chapter role is ${first?.role ?? 'missing'}`);
  }

  // 3. 틀 문장 반복
  const minRepeat = defaults.minRepeatChars ?? 16;
  const seen = new Map();
  for (const { where, text } of texts) {
    for (const part of splitSentences(text)) {
      const key = normalizeSentence(part.text);
      if (key.length < minRepeat) continue;
      if (seen.has(key)) issues.push(`repeated-sentence ${where} (first at ${seen.get(key)}): "${part.text.trim()}"`);
      else seen.set(key, where);
    }
  }

  // 4. 화자
  const voices = new Set([entry.narrator, ...(entry.coNarrators || [])]);
  if (sample.narrator !== entry.narrator) issues.push(`narrator: sample says ${sample.narrator}, manifest says ${entry.narrator}`);
  chapters.forEach((chapter, index) => {
    if (chapter?.speaker !== undefined && !voices.has(chapter.speaker)) issues.push(`narrator: chapters[${index}].speaker ${chapter.speaker} is not ${[...voices].join('/')}`);
  });
  const others = MASTERS.filter((name) => !voices.has(name));
  const selfIntro = others.length ? new RegExp(`(?:저는|나는|난|제가|내가)\\s*(${others.join('|')})(?:이에요|예요|입니다|이야|야|이다|다|가|이|는|은|\\s|[.,!?])`, 'u') : null;
  for (const { where, text } of texts) {
    const intro = selfIntro?.exec(text);
    if (intro) issues.push(`narrator: ${where} speaks as ${intro[1]}`);
    if (!voices.has('영냥이') && /냥(?![가-힣])/u.test(text)) issues.push(`narrator: ${where} uses 영냥이's '~냥' tic`);
  }

  // 5. 타로 카드별 풀이
  if (entry.tarot) {
    const cards = Array.isArray(sample.tarot?.cards) ? sample.tarot.cards : [];
    const minCard = entry.minCardChars ?? defaults.minCardChars ?? 150;
    if (!cards.length) issues.push('tarot: no cards');
    cards.forEach((card, index) => {
      const at = `tarot.cards[${index}]`;
      if (!isText(card?.name) || !isText(card?.position)) { issues.push(`tarot: ${at} needs name and position`); return; }
      if (!['upright', 'reversed'].includes(card.orientation)) issues.push(`tarot: ${at} orientation must be upright|reversed`);
      if (compact(card.reading).length < minCard) issues.push(`tarot: ${at} reading is ${compact(card.reading).length} chars (< ${minCard})`);
      if (!String(card.reading || '').includes(card.name)) issues.push(`tarot: ${at} reading never names ${card.name}`);
      if (!String(card.reading || '').includes(card.position)) issues.push(`tarot: ${at} reading never names its position ${card.position}`);
    });
    const minFlow = entry.minFlowChars ?? defaults.minFlowChars ?? 80;
    if (compact(sample.tarot?.flow).length < minFlow) issues.push(`tarot: flow between cards is ${compact(sample.tarot?.flow).length} chars (< ${minFlow})`);
  }

  // 6. 약점 → 도움
  const helpScope = entry.helpAfterWeakness ?? defaults.helpAfterWeakness ?? false;
  if (helpScope) {
    const graded = chapters.map((chapter) => (helpScope === 'answer' && chapter?.role === 'evidence') || !Array.isArray(chapter?.paragraphs) ? [] : chapter.paragraphs);
    const follow = sample.answerVoice === RECOGNITION_SAMPLE_VOICE ? weaknessThenAction : weaknessFollowUp;
    graded.forEach((own, index) => {
      if (!follow(own).weakness) return;
      const { weakness, followed } = follow(helpScope === 'answer' ? graded.slice(index).flat() : own);
      if (!followed) issues.push(`help-after-weakness: chapters[${index}] names a weakness and never says what helps: "${weakness}"`);
    });
  }

  // 8. 알아봐 주기(v6 표본만)
  if (sample.answerVoice === RECOGNITION_SAMPLE_VOICE) issues.push(...scoreRecognition(sample, entry));
  else if (sample.answerVoice !== undefined) issues.push(`recognition: unknown answerVoice ${sample.answerVoice}`);
  else if (entry.recognition || sample.recognition) issues.push(`recognition: the sample must declare answerVoice ${RECOGNITION_SAMPLE_VOICE}`);
  return issues;
}

/** 고정 문구 소스에서 한글 문자열 상수를 꺼낸다(주석은 뺀다). 템플릿 자리는 ○로 둔다. */
export function koreanLiterals(source) {
  const code = String(source).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const literals = code.match(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g) || [];
  return literals.map((literal) => literal.slice(1, -1).replace(/\$\{[^}]*\}/g, '○')).filter((text) => /[가-힣]/u.test(text));
}

/** 고정 문구 소스 하나를 채점한다(면책 문장과 흐린 예측만 본다 — 성향·반복·화자는 렌더 결과가 있어야 잴 수 있다). */
export function scoreSource(source, entry) {
  const texts = koreanLiterals(source).map((text, index) => ({ where: `literal[${index}]`, text }));
  return [...hedgeIssues(texts, entry), ...hedgedPredictionIssues(texts, entry)];
}

function entryShapeIssues(id, entry) {
  const issues = [];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [`${id}: entry must be an object`];
  for (const key of Object.keys(entry)) if (!ENTRY_KEYS.has(key)) issues.push(`${id}: unknown field ${key}`);
  if (!STATUSES.includes(entry.status)) return [...issues, `${id}: status must be ${STATUSES.join('|')}, got ${entry.status}`];
  if (entry.status === 'pending' && !isText(entry.round)) issues.push(`${id}: pending needs round`);
  if (entry.status === 'excluded' && !isText(entry.reason)) issues.push(`${id}: excluded needs reason`);
  if (entry.status === 'enforced') {
    if (!isText(entry.narrator)) issues.push(`${id}: enforced needs narrator`);
    for (const voice of [entry.narrator, ...(entry.coNarrators || [])]) if (isText(voice) && !MASTERS.includes(voice)) issues.push(`${id}: unknown narrator ${voice}`);
    if (!Array.isArray(entry.samples) || !entry.samples.length) issues.push(`${id}: enforced needs samples`);
  }
  if (entry.helpAfterWeakness !== undefined && !HELP_SCOPES.includes(entry.helpAfterWeakness)) issues.push(`${id}: helpAfterWeakness must be true, false or 'answer'`);
  if (entry.recognition !== undefined && entry.recognition !== true) issues.push(`${id}: recognition must be true`);
  if (entry.recognition && entry.status === 'enforced' && !entry.samples?.some((sample) => sample?.type === 'fixture')) issues.push(`${id}: recognition needs a fixture sample`);
  if (entry.hedgedPredictionAllowance !== undefined && (!Number.isInteger(entry.hedgedPredictionAllowance) || entry.hedgedPredictionAllowance < 1)) issues.push(`${id}: hedgedPredictionAllowance must be a positive integer`);
  for (const [category, allowance] of Object.entries(entry.safetyAllowance || {})) {
    if (!SAFETY_CATEGORIES.has(category) || !Number.isInteger(allowance) || allowance < 0) issues.push(`${id}: bad safetyAllowance ${category}=${allowance}`);
  }
  return issues;
}

/**
 * 목록 전체를 검사한다.
 * @param {object} manifest
 * @param {{ productIds: string[], read?: (path:string)=>string, exists?: (path:string)=>boolean }} io
 */
export function verifyManifest(manifest, { productIds, read = (path) => readFileSync(resolve(root, path), 'utf8'), exists = (path) => existsSync(resolve(root, path)) }) {
  const failures = [];
  const scored = [];
  let helpRule = 0;
  const pending = {};
  const excluded = [];
  if (manifest?.schema !== MANIFEST_SCHEMA) return { failures: [`manifest: schema must be ${MANIFEST_SCHEMA}`], scored, pending, excluded };
  const defaults = manifest.defaults || {};
  for (const key of Object.keys(defaults)) if (!DEFAULT_KEYS.has(key)) failures.push(`manifest: unknown default ${key}`);
  if (!Array.isArray(productIds) || !productIds.length) failures.push('manifest: product catalog is empty — cannot prove every product is classified');
  const products = manifest.products && typeof manifest.products === 'object' ? manifest.products : {};
  const catalog = new Set(productIds || []);
  for (const id of catalog) if (!Object.hasOwn(products, id)) failures.push(`${id}: unclassified product — add it to ${MANIFEST_PATH} as enforced|pending|excluded`);
  for (const id of Object.keys(products)) if (!catalog.has(id)) failures.push(`${id}: not in the product catalog — remove or rename it`);
  const references = Array.isArray(manifest.references) ? manifest.references : [];
  const referenceIds = new Set();
  for (const reference of references) {
    const id = `reference:${reference?.id}`;
    if (!isText(reference?.id) || referenceIds.has(reference.id)) failures.push(`${id}: reference needs a unique id`);
    referenceIds.add(reference?.id);
    if (reference?.status !== 'enforced') failures.push(`${id}: references are canon examples and must be enforced`);
  }
  const entries = [...references.map((reference) => [`reference:${reference?.id}`, reference]), ...Object.entries(products)];
  for (const [id, entry] of entries) {
    const shape = entryShapeIssues(id, entry);
    failures.push(...shape);
    if (shape.length) continue;
    if (entry.status === 'pending') { (pending[entry.round] ||= []).push(id); continue; }
    if (entry.status === 'excluded') { excluded.push(id); continue; }
    for (const sample of entry.samples) {
      const at = `${id} ${sample?.path}`;
      if (!SAMPLE_TYPES.includes(sample?.type) || !isText(sample?.path)) { failures.push(`${id}: sample needs type ${SAMPLE_TYPES.join('|')} and path`); continue; }
      if (!exists(sample.path)) { failures.push(`${at}: file not found`); continue; }
      let issues;
      try {
        issues = sample.type === 'fixture' ? scoreSample(JSON.parse(read(sample.path)), entry, defaults) : scoreSource(read(sample.path), entry);
      } catch (error) {
        issues = [`unreadable sample: ${error.message}`];
      }
      failures.push(...issues.map((issue) => `${at}: ${issue}`));
      scored.push(at);
      if (sample.type === 'fixture' && (entry.helpAfterWeakness ?? defaults.helpAfterWeakness)) helpRule += 1;
    }
  }
  if (!scored.length) failures.push('manifest: no enforced sample was scored — a guard that checks nothing is not a guard');
  return { failures, scored, pending, excluded, helpRule };
}

async function main() {
  process.chdir(root);
  const { buildPaidDeliveryInventory } = await import('./lib/paid-delivery-inventory.mjs');
  const productIds = buildPaidDeliveryInventory().products.map((row) => row.featureKey);
  const manifest = JSON.parse(readFileSync(resolve(root, MANIFEST_PATH), 'utf8'));
  const { failures, scored, pending, excluded, helpRule } = verifyManifest(manifest, { productIds });
  const lengthPromise = verifyNoLengthPromise({ root });
  failures.push(...lengthPromise.errors);
  const pendingCount = Object.values(pending).reduce((sum, ids) => sum + ids.length, 0);
  const rounds = Object.entries(pending).sort(([a], [b]) => a.localeCompare(b)).map(([round, ids]) => `${round}=${ids.length}`).join(' ');
  if (failures.length) {
    console.error(`[verify-consultation-voice] FAIL (${failures.length})`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(`[verify-consultation-voice] OK: scored ${scored.length} enforced sample(s), weakness→help on ${helpRule}; pending ${pendingCount} (${rounds}); excluded ${excluded.length}; catalog ${productIds.length}`);
  console.log(`[verify-consultation-voice] OK: no length promise in ${lengthPromise.count} customer copy file(s)`);
  if (process.argv.includes('--report')) for (const [round, ids] of Object.entries(pending)) console.log(`  pending ${round}: ${ids.join(', ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(`[verify-consultation-voice] ERROR ${error.stack || error.message}`); process.exitCode = 1; });
}
