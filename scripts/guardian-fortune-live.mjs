#!/usr/bin/env node
// 연이·네오 운명 상담(가디언 유료 턴, fortune-chat-consultation) 1건을 로컬에서 만든다 — consultation-voice 2.1f 도구.
//
// 실제 유료 경로를 그대로 쓴다: seedGuardianPaidNarrative(계산 맥락·신살 핀) → guardianNarrativeAdapter.produce
// → generateGuardianFortuneWithConfiguredLLM → callGeminiText → lib/llm-client(countTokens 먼저). 빼는 것은 저장
// (ServiceExecutionTransaction)·결제 확인·큐뿐이다. 시도는 유료 서술 전달(paid-narrative-delivery, v2 아님)과 같이
// 최대 2회이고, 2번째는 1번째를 전달할 수 없을 때(제공자 실패·구조 미완·검증 실패)만 부른다.
//   - DB: mongoose 는 번들 밖에서 싣고 bufferCommands 를 끈다. 연결을 만들지 않으므로 어떤 조회·쓰기도 즉시 던진다.
//     사용량 기록(llm-usage-meter)·장애 알림(provider-outage-alert)·응답 캐시(llm-cache-store)는 no-op 이다.
//   - 환경값: 운영 worker/wrangler.toml [vars](비밀 아님) + WORKERS_AI_ENABLED=false(로컬에는 Workers AI 바인딩이 없다).
//   - 네트워크: 천체력 파일은 로컬 public/ephe. Gemini generateContent·countTokens 는 mock 이면 표본 응답, live 면 실제.
// 🔴 --live 는 과금 실호출이다(절대 규칙 1). 게이트는 scripts/lib/live-run-gate.mjs(yeongnyangi-life-live 와 같다):
//    --plan(호출 0)이 mock 으로 같은 턴을 돌려 실제 요청(출력 상한)을 잡고 최악 비용과 승인 토큰을 낸다. --live 는 같은
//    범위의 토큰과 --approve 가 같고, 절대 --env-file·--out-dir 가 있고, 최악 $2 이하이며 run-state.json 이 없을 때만 돈다.
//
// 사용:
//   node scripts/guardian-fortune-live.mjs --out-dir=<절대 경로>                   # mock 리허설(기본, 호출 0)
//   … 같은 인자 + --plan                                                           # 최악 비용·승인 토큰(호출 0)
//   node scripts/guardian-fortune-live.mjs -- <같은 인자> --live --approve=<토큰> --env-file=<절대 .env.local>   # 승인된 실호출 1회(-- 필수)
//   인자: --mode=yeoni|neo --category=saju|ziwei|… --topic=love|money_work|… --concern="…"
//   (기본: 연이·사주·연애. 가상 프로필 1994-03-21 07:40 여 서울 — scripts/guardian-voice-rehearse.mjs 와 같다.)
// 산출물(--out-dir): attempts-full.md(호출마다 요청·응답 원문) · report-full.md(결과 화면 순서의 전문 + 토큰·비용) ·
//   run-meta.json(비용·토큰·시도·교정 기록) · run.json(입력·계산 맥락·결과). 키는 --env-file 에서 이름으로만 읽는다.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "esbuild";
import { ENGINE_ROLLOUT_FLAGS } from "../worker/lib/engine-rollout.js";
import { approvalToken, assertLiveAllowed, claimRunState, loadTariff, usdFor, usageTokens, worstCaseUsd, redactKey,
  geminiRequestText, geminiResponseText, GEMINI_INPUT_HARD_LIMIT, LIVE_USD_CEILING } from "./lib/live-run-gate.mjs";

const root = process.cwd();
const argv = process.argv.slice(2);
const arg = (name, fallback) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback;
const live = argv.includes("--live");
const planOnly = argv.includes("--plan");
const OUT_DIR = arg("out-dir", "");
const MODE = arg("mode", "yeoni");
const die = (message) => { console.error(message); process.exit(2); };
if (live && planOnly) die("--live 와 --plan 은 함께 쓰지 않는다");
if (!["yeoni", "neo"].includes(MODE)) die(`알 수 없는 --mode=${MODE} (yeoni | neo)`);
if (!OUT_DIR || !path.isAbsolute(OUT_DIR)) die("--out-dir 는 절대 경로여야 한다(mock·plan·live 모두)");
// node v24 는 스크립트 뒤의 --env-file 도 가로채 .env 전체를 process.env 에 싣는다. -- 뒤에 둔 인자만 스크립트가 받는다.
if (live && !argv.includes("--")) die("🔴 --live 는 node scripts/guardian-fortune-live.mjs -- <인자…> 처럼 -- 구분자 뒤에 인자를 둔다(node v24 의 --env-file 가로채기 방지)");
const SPEAKER = MODE === "neo" ? "네오" : "연이";
const SAMPLE = JSON.parse(fs.readFileSync(path.join(root, `lib/consultation/samples/guardian-${MODE}.json`), "utf8"));
const DEFAULTS = { yeoni: { category: "saju", topic: "love" }, neo: { category: "ziwei", topic: "money_work" } }[MODE];
const INPUT = { category: arg("category", DEFAULTS.category), mode: MODE, topic: arg("topic", DEFAULTS.topic), concern: String(arg("concern", SAMPLE.question)).trim() };
const PROFILE = { birthDate: "1994-03-21", birthTime: "07:40", calendarType: "solar", gender: "female",
  birthPlace: { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" } };
const OWNER = "guardian-live-owner";
const REQUEST_ID = "guardian-live-local";

// 운영 [vars](비밀 아님). 다음 [섹션] 머리글 전까지의 KEY = "value" 줄만 읽는다.
function productionVars() {
  const text = fs.readFileSync(path.join(root, "worker/wrangler.toml"), "utf8").replace(/\r/g, "");
  const section = text.split(/^\[vars\]\s*$/m)[1]?.split(/^\[/m)[0] || "";
  return Object.fromEntries([...section.matchAll(/^([A-Z][A-Z0-9_]*)\s*=\s*"([^"]*)"\s*$/gm)].map((m) => [m[1], m[2]]));
}
// 운영 워커는 [vars] 위에 코드 기본 스위치(worker/lib/engine-rollout.js ENGINE_ROLLOUT_FLAGS)를 깔고 돈다(withEngineRollout).
// 같은 순서로 합쳐야 성향 프로필 2판·answer-voice-v6 같은 새 상담 판이 이 도구에서도 켜진다. [vars] 에 같은 키가 있으면 그 값이 이긴다.
const baseEnv = { ...ENGINE_ROLLOUT_FLAGS, ...productionVars(), LLM_DRY_RUN: "false", WORKERS_AI_ENABLED: "false" };

// mock 응답: 체크인된 같은 프로필의 표본(lib/consultation/samples/guardian-<mode>.json)을 모델 JSON 모양으로 되돌린다.
function sampleAnswerText() {
  const by = Object.fromEntries(SAMPLE.chapters.map((c) => [c.role, c.paragraphs]));
  return JSON.stringify({ title: SAMPLE.chapters[0].title, openingLine: by.answer.join("\n"), innerState: by.temperament, coreReading: by.reading,
    topicAdvice: by.counsel, cautionPattern: by.caution, luckyAction: by.action.join("\n"), evidenceLines: by.evidence,
    followUpQuestions: ["이 흐름은 언제쯤 달라질까요?", "먼저 무엇부터 해 보면 좋을까요?", "조심할 때는 어떻게 알아챌 수 있을까요?"],
    premiumCta: { reason: "반복되는 패턴을 더 깊이 보고 싶다면 다음 상담에서 이어갈 수 있어요." }, shareText: `${SPEAKER}가 지금 내 흐름을 정리해 줬어.` });
}

const net = { transport: "blocked", budget: 0, generate: 0, tokenizer: 0, calls: [] };
let currentAttempt = 0, estimateTokens = () => 0, appendAttempt = () => {}, persist = () => {};
const realFetch = globalThis.fetch;
const GEMINI = /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/(gemini-2\.5-(?:flash|pro)):(generateContent|countTokens)(?:\?|$)/;
globalThis.fetch = async (url, init) => {
  const u = String(url?.url || url);
  const ephe = u.match(/([A-Za-z0-9_.]+[.](se1|txt))(?:[?#].*)?$/);
  if (ephe) return new Response(await readFile(path.join(root, "public/ephe", ephe[1])), { status: 200 });
  const gemini = u.match(GEMINI);
  if (net.transport === "blocked" || !gemini || String(init?.method || "GET").toUpperCase() !== "POST") throw new Error(`NETWORK_BLOCKED: ${redactKey(u)}`);
  const request = geminiRequestText(init?.body);
  if (gemini[2] === "countTokens") {
    net.tokenizer += 1;
    return net.transport === "live" ? realFetch(url, init) : Response.json({ totalTokens: estimateTokens(request) });
  }
  if (net.generate >= net.budget) throw new Error("LIVE_CALL_BUDGET_EXHAUSTED");
  net.generate += 1;
  const record = { seq: net.calls.length + 1, attempt: currentAttempt, model: gemini[1], startedAt: Date.now(), request };
  net.calls.push(record); persist();
  try {
    let response;
    if (net.transport === "live") response = await realFetch(url, init);
    else {
      const text = sampleAnswerText(), input = estimateTokens(request), output = Math.ceil(text.length * 1.5);
      response = Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }],
        usageMetadata: { promptTokenCount: input, candidatesTokenCount: output, totalTokenCount: input + output }, modelVersion: gemini[1] });
    }
    const payload = await response.clone().json().catch(() => null);
    record.status = response.status; record.usage = payload?.usageMetadata || null;
    record.finishReason = payload?.candidates?.[0]?.finishReason || null;
    record.raw = payload ? geminiResponseText(payload) : await response.clone().text().catch(() => "");
    if (!response.ok) record.error = redactKey(JSON.stringify(payload?.error || payload || {})).slice(0, 600);
    return response;
  } catch (error) { record.error = String(error?.name || error?.message || error).slice(0, 200); throw error; }
  finally { record.durationMs = Date.now() - record.startedAt; appendAttempt(record); persist(); }
};

// 생성 지표·교정 로그([guardian-*]·[gemini]·[paid-narrative-*])는 run-meta 로 모은다. --verbose 일 때만 화면에도 찍는다.
const logs = [];
for (const level of ["log", "info", "warn"]) {
  const original = console[level].bind(console);
  console[level] = (...args) => {
    const tag = typeof args[0] === "string" && args[0].match(/^\[((?:guardian|gemini|paid-narrative|llm)[a-z0-9 _-]*)\]/);
    if (tag) { logs.push({ attempt: currentAttempt, tag: tag[1], level, detail: typeof args[1] === "object" ? args[1] : String(args[1] ?? "") }); if (!argv.includes("--verbose")) return; }
    original(...args);
  };
}

const stubs = {
  "worker/lib/llm-usage-meter.js": "export async function recordGeminiUsage(){}export function budgetAlertMessage(){return '';}export async function checkLlmBudget(){return null;}",
  "worker/lib/provider-outage-alert.js": "export function outageAlertMessage(){return '';}export function recoveryAlertMessage(){return '';}export async function reportProviderOutage(){}export async function checkProviderRecovery(){}",
  "worker/lib/llm-cache-store.js": "export function createLlmCacheStore(){return {get:async()=>null,set:async()=>{}};}",
};
const bundle = await build({
  stdin: { contents: `export {seedGuardianPaidNarrative,guardianNarrativeAdapter} from './worker/lib/guardian-paid-delivery.js';
export {buildGuardianFortuneContext,normalizeGuardianFortuneInput} from './worker/lib/guardian-fortune-context.js';
export {generateGuardianFortuneWithConfiguredLLM,__guardianShinsalTestUtils} from './worker/lib/guardian-fortune-llm.js';
export {getGuardianFortuneLLMConfig,getGuardianFortuneRealLlmBlockReason} from './worker/lib/guardian-fortune-llm-policy.js';
export {countGuardianFortuneVisibleTextLength} from './worker/lib/guardian-fortune-result.js';
export {GUARDIAN_FORTUNE_RESULT_LENGTH} from './worker/lib/guardian-fortune-runtime-contract.js';
export {GUARDIAN_FORTUNE_PAID_FEATURE_KEY,getGuardianFortuneDateKey} from './worker/lib/guardian-fortune-usage.js';
export {runWithPaidGenerationContext} from './worker/lib/paid-generation-context.js';
export {selectNarrativeCandidate} from './worker/lib/paid-narrative-candidate.js';
export {hasRepeatedReportPassage} from './worker/lib/paid-report-quality.js';
export {toAiLocale} from './lib/i18n/ai-locale.js';`, resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "cjs", write: false, loader: { ".wasm": "binary" }, logLevel: "silent", external: ["mongoose", "mongodb"],
  plugins: [{ name: "memory-boundaries", setup(b) {
    b.onLoad({ filter: /worker[\\/]lib[\\/]/ }, (args) => {
      const key = Object.keys(stubs).find((k) => args.path.replaceAll("\\", "/").endsWith(k));
      return key ? { contents: stubs[key], loader: "js", resolveDir: path.dirname(args.path) } : undefined;
    });
  } }],
});
const requireFromRoot = createRequire(path.join(root, "package.json"));
requireFromRoot("mongoose").set("bufferCommands", false);
const Module = requireFromRoot("node:module");
const filename = path.join(root, "guardian-fortune-live.cjs");
const loaded = new Module(filename); loaded.filename = filename; loaded.paths = Module._nodeModulePaths(root);
loaded._compile(bundle.outputFiles[0].text, filename);
const m = loaded.exports;
estimateTokens = (request) => m.__guardianShinsalTestUtils.estimateGuardianPromptTokens(request?.system || "") + m.__guardianShinsalTestUtils.estimateGuardianPromptTokens(request?.user || "");

const targetDate = m.getGuardianFortuneDateKey(new Date());
const original = { ...PROFILE, ...INPUT, locale: m.toAiLocale("ko-KR"), targetDate };
try { m.normalizeGuardianFortuneInput(original, { now: new Date() }); } catch (error) { die(`입력 검증 실패: ${error?.message || error}`); }

// 유료 턴 1건: 시드 → 부품 'answer' 를 최대 2회 시도(유료 서술 전달 v1 과 같은 수락 규칙) → 렌더.
async function runTurn(transport, key) {
  Object.assign(net, { transport, budget: 2, generate: 0, tokenizer: 0, calls: [] });
  logs.length = 0;
  const env = { ...baseEnv, GEMINIF_API_KEY: key || "mock-never-sent" };
  const startedAt = Date.now();
  const seeded = await m.seedGuardianPaidNarrative(env, original, OWNER, m.buildGuardianFortuneContext, { env, requestUrl: "https://local.invalid/api/fortune/guardian/generate" });
  const state = { ...seeded, evidenceHash: "guardian-live-evidence", body: { requestId: REQUEST_ID }, parts: {}, attempts: {}, drafts: {} };
  const generations = [], failures = [];
  const generator = async (args) => {
    const out = await m.generateGuardianFortuneWithConfiguredLLM(args);
    generations.push({ attempt: currentAttempt, deliverable: out?.deliverable ?? null, usedFallback: Boolean(out?.usedFallback), isMock: Boolean(out?.isMock),
      lengthDraft: Boolean(out?.lengthDraft), errorCode: out?.errorCode || null, issues: out?.issues || [], usage: out?.usage || null });
    return out;
  };
  const adapter = m.guardianNarrativeAdapter(env, OWNER, generator);
  const task = state.tasks[0];
  for (currentAttempt = 1; currentAttempt <= 2 && !state.parts[task.id]; currentAttempt += 1) {
    state.attempts[task.id] = currentAttempt;
    let value = null;
    try {
      value = await m.runWithPaidGenerationContext({ serviceId: m.GUARDIAN_FORTUNE_PAID_FEATURE_KEY, requestId: REQUEST_ID, sectionGroup: task.id, attempt: currentAttempt,
        generationSource: currentAttempt > 1 ? "recovery" : "initial" }, () => adapter.produce(task, state, { finalAttempt: currentAttempt >= 2 }));
    } catch (error) { failures.push({ attempt: currentAttempt, error: redactKey(String(error?.message || error)).slice(0, 300) }); }
    const valid = Boolean(value) && value.evidenceHash === state.evidenceHash && typeof value.body === "string" && value.body.length > 0;
    const body = valid && !m.hasRepeatedReportPassage(value.body) ? value.body : null;
    const candidate = m.selectNarrativeCandidate(null, body, { complete: adapter.completeBody, measure: adapter.measureBody });
    const accepted = candidate || (body && adapter.measureBody(body) >= (task.minChars || 0) ? body : null);
    if (accepted) state.parts[task.id] = accepted;
    else failures.push({ attempt: currentAttempt, reason: value ? (valid ? "REPEATED_OR_INCOMPLETE" : "INVALID_PART") : "NOT_DELIVERABLE", generation: generations.at(-1) || null });
    persist();
  }
  const rendered = state.parts[task.id] ? adapter.render(state) : null;
  return { state, rendered, generations, failures, elapsedMs: Date.now() - startedAt, logs: [...logs] };
}

const tariffOf = (model) => loadTariff(root, /pro/.test(String(model)) ? "gemini-2.5-pro" : "gemini-2.5-flash");
const round = (n, d = 5) => Number(n.toFixed(d));
const config = m.getGuardianFortuneLLMConfig(baseEnv);
const rehearsal = await runTurn("mock");
const captured = net.calls[0];
if (!captured) { console.error(`FAIL — mock 턴이 요청을 만들지 못했다: ${JSON.stringify(rehearsal.failures)}`); process.exit(1); }
const maxOutputTokens = Number(captured.request.config?.maxOutputTokens) || config.maxOutputTokens;
const thinkingBudget = Math.max(0, Number(captured.request.config?.thinkingBudget) || 0);
const outputCap = maxOutputTokens + thinkingBudget;
// 최악: 두 시도 모두 과금되고 호출마다 입력 상한 50,000과 출력 상한(thinking 포함)을 다 쓴다.
const worst = [1, 2].map(() => ({ tariff: tariffOf(captured.model), inputTokens: GEMINI_INPUT_HARD_LIMIT, outputCap }));
const estimate = { worstBilledCalls: worst.length, worstUsd: round(worstCaseUsd(worst), 4), estimatedInputTokens: estimateTokens(captured.request),
  oneAttemptUsd: round(usdFor(tariffOf(captured.model), { input: estimateTokens(captured.request), output: outputCap }), 4),
  model: captured.model, maxOutputTokens, thinkingBudget, timeoutMs: config.timeoutMs, ceilingUsd: LIVE_USD_CEILING };
const CODE_FILES = ["scripts/guardian-fortune-live.mjs", "scripts/lib/live-run-gate.mjs", "worker/lib/guardian-paid-delivery.js", "worker/lib/guardian-fortune-llm.js",
  "worker/lib/guardian-fortune-prompt.js", "worker/lib/guardian-fortune-result.js", "worker/lib/guardian-fortune-help.js", "worker/lib/guardian-fortune-runtime-contract.js", "lib/consultation/weakness-help.mjs", "worker/lib/guardian-fortune-context.js", "worker/lib/guardian-fortune-llm-policy.js", "worker/wrangler.toml"];
const scope = { service: "guardian", product: "fortune-chat-consultation", input: INPUT, profile: "1994-03-21 07:40 여 서울 (가상)", targetDate,
  flags: createHash("sha256").update(JSON.stringify(baseEnv)).digest("hex").slice(0, 16), model: estimate.model, maxOutputTokens, thinkingBudget,
  worstBilledCalls: estimate.worstBilledCalls, worstUsd: estimate.worstUsd };
const token = approvalToken({ scope, outDir: OUT_DIR, root, codeFiles: CODE_FILES });

if (planOnly) {
  const out = { mode: "plan", scope, estimate, out: OUT_DIR, approve: token,
    run: `node scripts/guardian-fortune-live.mjs -- ${argv.filter((a) => a !== "--plan" && a !== "--").map((a) => JSON.stringify(a)).join(" ")} --live --approve=${token} --env-file=<absolute .env.local>` };
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, "plan.json"), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
  if (!(estimate.worstUsd <= LIVE_USD_CEILING)) { console.error(`🔴 최악 ${estimate.worstUsd} USD > ${LIVE_USD_CEILING} USD — 실호출 불가`); process.exit(1); }
  process.exit(0);
}

let run = rehearsal, mode = "mock";
const attemptsFile = path.join(OUT_DIR, "attempts-full.md");
const systems = new Map();
const writeAttempt = (c) => {
  const hash = createHash("sha256").update(c.request.system || "").digest("hex").slice(0, 12);
  const first = !systems.has(hash); if (first) systems.set(hash, c.seq);
  const t = usageTokens(c.usage);
  fs.appendFileSync(attemptsFile, [`## #${c.seq} · 시도 ${c.attempt} · ${c.model} · status ${c.status ?? "n/a"} · finish ${c.finishReason ?? "n/a"} · ${c.durationMs}ms`, "",
    `- 토큰: 입력 ${t.input}(캐시 ${t.cached}) · 출력 ${t.output} · thinking ${t.thinking} · maxOutputTokens ${c.request.config?.maxOutputTokens ?? "?"} · thinkingBudget ${c.request.config?.thinkingBudget ?? "?"}${c.error ? ` · 오류 ${c.error}` : ""}`, "",
    `### system (${hash})`, "", first ? ["```", c.request.system, "```"].join("\n") : `(#${systems.get(hash)} 과 같음)`, "",
    "### user", "", "```", c.request.user, "```", "", "### 응답 원문", "", "```json", String(c.raw ?? ""), "```", "", ""].join("\n"));
};
const header = (label) => `# ${SPEAKER} 운명 상담(가디언 유료 턴) ${label} 원문(생략 없음)\n\n- 고민: ${INPUT.concern}\n- ${INPUT.category} · ${INPUT.topic} · 기준일 ${targetDate}\n- 프로필: 1994-03-21 07:40 여 서울 (가상, 실고객 아님)\n\n`;
if (live) {
  let key;
  try { key = assertLiveAllowed({ approve: arg("approve"), token, envFile: arg("env-file"), outDir: OUT_DIR, worstUsd: estimate.worstUsd }); }
  catch (error) { console.error(`🔴 ${error.message}`); process.exit(2); }
  const runState = { scope, approvalToken: token, startedAt: new Date().toISOString(), phase: "live", estimate };
  const write = claimRunState(OUT_DIR, runState);
  persist = () => write({ ...runState, attempts: currentAttempt, network: net.calls.map(({ request: _r, raw: _w, ...c }) => c), tokenizerCalls: net.tokenizer });
  fs.writeFileSync(attemptsFile, header("실호출"));
  appendAttempt = writeAttempt;
  console.log(`[guardian-live] 🔴 LIVE(과금) · ${SPEAKER} · ${INPUT.category}/${INPUT.topic} · 최악 $${estimate.worstUsd} · 승인 ${token}`);
  run = await runTurn("live", key);
  net.transport = "blocked";
  mode = "live";
} else {
  await mkdir(OUT_DIR, { recursive: true });
  fs.writeFileSync(attemptsFile, header("mock 리허설(LLM 호출 없음)"));
  for (const c of net.calls) writeAttempt(c);
}

const result = run.rendered?.result || null;
const calls = net.calls.map((c) => { const t = usageTokens(c.usage); return { seq: c.seq, attempt: c.attempt, model: c.model, status: c.status ?? null, finishReason: c.finishReason ?? null,
  error: c.error || null, durationMs: c.durationMs, tokens: t, usd: mode === "live" ? round(usdFor(tariffOf(c.model), t)) : 0 }; });
const tokens = calls.reduce((a, c) => ({ input: a.input + c.tokens.input, cached: a.cached + c.tokens.cached, output: a.output + c.tokens.output, thinking: a.thinking + c.tokens.thinking }), { input: 0, cached: 0, output: 0, thinking: 0 });
const costUsd = round(calls.reduce((a, c) => a + c.usd, 0));
const visibleChars = result ? m.countGuardianFortuneVisibleTextLength(result) : 0;
const meta = { mode, generatedAt: new Date().toISOString(), service: "guardian", product: "fortune-chat-consultation", speaker: SPEAKER, input: INPUT, targetDate,
  profile: "1994-03-21 07:40 여 서울 (가상, 실고객 아님)", delivered: Boolean(result), visibleChars, lengthContract: m.GUARDIAN_FORTUNE_RESULT_LENGTH,
  shortDraft: visibleChars < m.GUARDIAN_FORTUNE_RESULT_LENGTH.min, attempts: run.state.attempts.answer || 0, generations: run.generations, failures: run.failures,
  shinsalFacts: run.state.shinsalFacts || null, network: { generateCalls: net.generate, countTokensCalls: net.tokenizer, budget: net.budget }, calls, tokens, costUsd,
  estimate, approvalToken: token, timeoutMs: config.timeoutMs, logs: run.logs, timings: { totalMs: run.elapsedMs, maxCallMs: Math.max(0, ...calls.map((c) => c.durationMs || 0)) } };

const ORDER = [["openingLine", null], ["innerState", "타고난 성향"], ["coreReading", "지금의 흐름"], ["topicAdvice", "약점과 고칠 점, 도움이 되는 행동"],
  ["cautionPattern", "조심해서 볼 반복 패턴"], ["luckyAction", "지금 해볼 한 가지"]];
function renderReport() {
  const lines = [`# ${SPEAKER} 운명 상담 — ${mode === "live" ? "실호출 결과" : "mock 리허설 결과(LLM 호출 없음)"}`, "", "AI가 작성한 상담 결과예요.", "",
    `- 고민: ${INPUT.concern}`, `- ${INPUT.category} · ${INPUT.topic} · 기준일 ${targetDate} · 프로필 1994-03-21 07:40 여 서울(가상, 실고객 아님)`,
    `- 전달 ${result ? "됨" : "안 됨"} · 보이는 본문 ${visibleChars.toLocaleString()}자(계약 ${m.GUARDIAN_FORTUNE_RESULT_LENGTH.min}~${m.GUARDIAN_FORTUNE_RESULT_LENGTH.max}) · 시도 ${meta.attempts}회 · ${(run.elapsedMs / 1000).toFixed(1)}초`, ""];
  if (result) {
    lines.push(`## ${result.title || "(제목 없음)"}`, "");
    for (const [field, title] of ORDER) { if (title) lines.push(`## ${title}`, ""); lines.push(String(result[field] ?? ""), ""); }
    lines.push("## 읽은 근거", "", ...(result.evidenceLines || []).map((l) => `- ${l}`), "", "## 이어서 물어볼 질문", "", ...(result.followUpQuestions || []).map((q) => `- ${q}`), "");
    if (result.premiumCta?.reason) lines.push(`**다음 상담 안내** ${result.premiumCta.reason}`, "");
    if (result.shareText) lines.push(`**공유 문구** ${result.shareText}`, "");
    const known = new Set(["title", "evidenceLines", "followUpQuestions", "premiumCta", "shareText", ...ORDER.map(([f]) => f)]);
    const rest = Object.fromEntries(Object.entries(result).filter(([k]) => !known.has(k)));
    if (Object.keys(rest).length) lines.push("## 그 밖의 결과 필드", "", "```json", JSON.stringify(rest, null, 2), "```", "");
  }
  lines.push("---", "", "## 토큰·비용", "", `- 호출 ${net.generate}회(countTokens ${net.tokenizer}) · 토큰 입력 ${tokens.input.toLocaleString()}(캐시 ${tokens.cached}) · 출력 ${tokens.output.toLocaleString()} · thinking ${tokens.thinking.toLocaleString()} · 비용 $${costUsd}(최악 추정 $${estimate.worstUsd})`, "",
    "| # | 시도 | 모델 | status | finish | 입력 | 출력 | thinking | ms | USD |", "|---|---|---|---|---|---|---|---|---|---|",
    ...calls.map((c) => `| ${c.seq} | ${c.attempt} | ${c.model}${mode === "live" ? "" : " (mock)"} | ${c.status ?? ""} | ${c.finishReason ?? ""} | ${c.tokens.input} | ${c.tokens.output} | ${c.tokens.thinking} | ${c.durationMs} | ${c.usd} |`), "");
  if (run.failures.length) lines.push("## 실패 기록", "", ...run.failures.map((f) => `- 시도 ${f.attempt}: ${f.reason || ""}${f.error ? ` ${f.error}` : ""}${f.generation?.errorCode ? ` (${f.generation.errorCode})` : ""}`), "");
  return lines.join("\n");
}

await mkdir(OUT_DIR, { recursive: true });
await writeFile(path.join(OUT_DIR, "report-full.md"), `${renderReport()}\n`);
await writeFile(path.join(OUT_DIR, "run-meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
await writeFile(path.join(OUT_DIR, "run.json"), `${JSON.stringify({ ...meta, original, context: run.state.context, result, part: run.state.parts.answer || null }, null, 2)}\n`);
if (mode === "live") persist();
console.log(`  ${mode} · 전달 ${result ? "됨" : "안 됨"} · 본문 ${visibleChars}자 · 호출 ${net.generate}회 · 토큰 입력 ${tokens.input} 출력 ${tokens.output} thinking ${tokens.thinking} · $${costUsd} · ${(run.elapsedMs / 1000).toFixed(1)}초`);
console.log(`[guardian-live] 산출물 → ${OUT_DIR}`);
if (!result) { console.error("FAIL — 결과를 전달하지 못했다"); process.exit(1); }
console.log("PASS guardian-fortune-live");
