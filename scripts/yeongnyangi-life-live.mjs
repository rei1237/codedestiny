#!/usr/bin/env node
// 영냥이 주문 1건을 로컬에서 끝까지 만든다 — prepare → (타로면 카드 뽑기) → 장 생성 → 본문 저장.
//
// 실제 service.ts(prepareFortune·drawTarotSpread·generateNextChapter)와 실제 장 검증·교정(validateChapter·deliverChapter)을
// 그대로 쓰고, 경계 셋만 바꾼다(__tests__/ui/yeongnyangi-omakase-delivery-simulation.test.mjs 와 같은 방식).
//   - 저장소(repository.js·db.js·models.js·llm-cache-store.js): 프로세스 메모리. 운영 DB 에 읽기·쓰기 모두 없다.
//     사용량 기록(llm-usage-meter)·장애 알림(provider-outage-alert)도 no-op 이다(Mongo 쓰기·운영자 메일 없음).
//   - 큐(queue.js): 없음. 아래 루프가 큐 소비자처럼 한 메시지에 한 장씩 부른다.
//   - 제공자(providers/code-destiny): 실제 소스를 싣되 mock 이면 generate 만 MockChapterProvider 본문으로 바꾼다(과금 0).
//     --live 일 때만 실제 CodeDestinyProvider 가 Gemini 를 부르고, 호출마다 요청·응답 원문과 usage 를 기록한다.
//   - 환경값: 운영 worker/wrangler.toml [vars](비밀 아님)를 그대로 싣는다. 영냥이 정확도 v2
//     (YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED)는 운영에서 꺼져 있어 기본 OFF 이고 --accuracy-v2 로만 켠다
//     (2026-12-15 전까지의 기본 ON 은 초융합 비용 분석용이었다).
//
// 🔴 --live 는 과금 실호출이다(절대 규칙 1). 골든 패턴(scripts/neo-education-golden.mjs, 게이트 scripts/lib/live-run-gate.mjs):
//    --plan(호출 0)이 같은 주문을 준비해 장마다 실제 장 요청을 만들어(제공자 앞에서 멈춘다) 최악 비용과 승인 토큰을 낸다.
//    --live 는 같은 범위로 다시 계산한 토큰과 --approve 가 같고, 절대 --env-file·절대 --out-dir 가 있고, 최악 비용이
//    $2 이하이며 --out-dir 에 run-state.json 이 없을 때만 돈다. 사용자의 정확한 1회 승인 없이 붙이지 않는다.
// 🔴 재시도는 새로 만들지 않는다. 장마다의 자동 시도(AUTOMATIC_CHAPTER_ATTEMPTS=3)와 과금 안 된 거절 반환
//    (UNBILLED_ATTEMPT_RETURNS)은 운영 저장소 규칙 그대로다. 복구 크론의 시스템 추가 시도(SYSTEM_CHAPTER_RETRY_GRANT)는
//    이 스크립트에서 쓰지 않는다 — 한 장이 자동 시도를 다 쓰면 주문을 FORTUNE_FAILED 로 멈추고 거기까지 저장한다.
//
// 사용:
//   node scripts/yeongnyangi-life-live.mjs                                     # mock 드라이런(기본, 호출 0, 질문 없는 옛 성향 주문)
//   node scripts/yeongnyangi-life-live.mjs --kind=ask --product=saju_mackerel --question="…" \
//     [--category=job_change --situation=… --options=… --period=… --constraints=… --target=self --horizon=current] --out-dir=<절대 경로>
//                                                                              # 질문 상담(questionDecision, 타로면 추천 배치 + 자동 뽑기)
//   node scripts/yeongnyangi-life-live.mjs --kind=personal --product=saju_mackerel --question="…" --out-dir=…   # 성향 리포트(questionReportVersion 1)
//   node scripts/yeongnyangi-life-live.mjs --kind=ask --persona=yeoni --product=saju_mackerel --question="…" --out-dir=…   # 연이·네오 질문 상담
//   … 같은 인자 + --plan                                                        # 최악 비용·승인 토큰(호출 0)
//   node scripts/yeongnyangi-life-live.mjs -- <같은 인자> --live --approve=<토큰> --env-file=<절대 .env.local>   # 승인된 실호출 1회(-- 필수)
//   … 같은 인자 + --chapters=life-nature,life-answer,…                          # 장 부분집합(첫 장 필수) — 최악 비용이 $2 를 넘는 묶음 주문의 표본 실행
//   node scripts/yeongnyangi-life-live.mjs --live --bundle-only                 # 실제 제공자 경로 번들만 확인(호출 0)
//   … 같은 인자 + --rehearse-live                                                # 실호출 경로 리허설(호출 0, Gemini 응답만 fixture) — 실호출 직전에 돌린다
// 산출물: --out-dir 가 있으면 그 폴더에 attempts-full.md(호출마다 요청·응답 원문) · report-full.md(전달된 장 전문 + 토큰·비용 표) ·
//   run-meta.json(비용·토큰·장별 시간·교정 기록) · run.json(주문 행·엔진 사실). 없으면 예전처럼 <out>.json · <out>.md
//   (기본 .tmp/live/yeongnyangi-life-<product>[-mock]-<시각>).
// 키는 --env-file 에서 이름(GEMINIF_API_KEY)으로만 읽고 출력·저장하지 않는다.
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
// --bundle-only: 번들·로드만 확인하고 끝낸다(호출 0). --live 와 함께 주면 실제 제공자 경로가 묶이는지만 본다.
const bundleOnly = argv.includes("--bundle-only");
// --mock-short(mock 전용): 실호출처럼 짧은 장(블록마다 첫 문단 240자)을 돌려 이어쓰기 경로를 보인다.
const mockShort = !live && !planOnly && argv.includes("--mock-short");
// --rehearse-live(호출 0): live 번들(실제 CodeDestinyProvider → callGeminiText → llm-client)을 돌리되 Gemini 응답만 fixture 장
// 본문으로 바꾼다. 1회뿐인 실호출 전에 요청 기록·예산·영수증·저장 배선이 끝까지 도는지 확인한다.
const rehearseLive = argv.includes("--rehearse-live");
const accuracyV2 = argv.includes("--accuracy-v2");
const verbose = argv.includes("--verbose");
const PRODUCT = arg("product", "fusion_all");
const PROFILE_ID = arg("profile", "seo-example-1997");
const KIND = arg("kind", "personal");
const QUESTION = String(arg("question", "")).trim();
const PERSONA = arg("persona", "");
const OUT_DIR = arg("out-dir", "");
// --chapters: prepareFortune 이 만든 장 계획에서 고른 장만 남긴다. 장의 프롬프트·근거·검증·교정은 실제 주문과 같고, 장 수와
// 비용만 준다(모둠 35장은 최악 $4.10 이라 게이트를 못 넘는다). 고른 장 id 가 승인 토큰에 들어간다.
const CHAPTERS = argv.some((a) => a === "--chapters" || a.startsWith("--chapters=")) ? arg("chapters", "").split(",").map((id) => id.trim()) : null;
const OWNER = "life-live-owner";
const die = (message) => { console.error(message); process.exit(2); };
if (live && planOnly) die("--live 와 --plan 은 함께 쓰지 않는다");
if (rehearseLive && (live || planOnly)) die("--rehearse-live 는 --live·--plan 과 함께 쓰지 않는다");
if (!["personal", "ask"].includes(KIND)) die(`알 수 없는 --kind=${KIND} (personal | ask)`);
if (KIND === "ask" && !QUESTION) die("--kind=ask 에는 --question 이 필요하다");
if (PERSONA && (!["yeoni", "neo"].includes(PERSONA) || KIND !== "ask")) die("--persona 는 yeoni | neo 이고 --kind=ask 와만 쓴다");
if (OUT_DIR && !path.isAbsolute(OUT_DIR)) die("--out-dir 는 절대 경로여야 한다");
if (live && !bundleOnly && !OUT_DIR) die("🔴 --live 에는 절대 --out-dir 가 필요하다");
// node v24 는 스크립트 뒤의 --env-file 도 가로채 .env 전체를 process.env 에 싣는다. -- 뒤에 둔 인자만 스크립트가 받는다.
if (live && !bundleOnly && !argv.includes("--")) die("🔴 --live 는 node scripts/yeongnyangi-life-live.mjs -- <인자…> 처럼 -- 구분자 뒤에 인자를 둔다(node v24 의 --env-file 가로채기 방지)");
if (planOnly && !OUT_DIR) die("--plan 에는 실호출과 같은 절대 --out-dir 가 필요하다(승인 토큰에 들어간다)");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outBase = path.resolve(root, String(arg("out", `.tmp/live/yeongnyangi-life-${PRODUCT}${live ? "" : "-mock"}-${stamp}`)).replace(/\.(json|md)$/i, ""));

// 가상 서울 출생 프로필(실고객 아님). ProfileCard(운영 DB) 대신 메모리에서 돌려준다.
const PROFILES = {
  "seo-example-1997": { birth: { year: 1997, month: 2, day: 10, hour: 14, minute: 30, timeUnknown: false, calType: "solar" }, gender: "F" },
  "seoul-1995": { birth: { year: 1995, month: 4, day: 18, hour: 8, minute: 30, timeUnknown: false, calType: "solar" }, gender: "F" },
  "seoul-1988-m": { birth: { year: 1988, month: 11, day: 3, hour: 21, minute: 15, timeUnknown: false, calType: "solar" }, gender: "M" },
};
const profile = PROFILES[PROFILE_ID];
if (!profile) die(`알 수 없는 --profile=${PROFILE_ID} (가능: ${Object.keys(PROFILES).join(", ")})`);
const SEOUL = { label: "서울", lat: 37.5665, lng: 126.978, tz: "Asia/Seoul" };

// 운영 [vars](비밀 아님). 다음 [섹션] 머리글 전까지의 KEY = "value" 줄만 읽는다.
function productionVars() {
  const text = fs.readFileSync(path.join(root, "worker/wrangler.toml"), "utf8").replace(/\r/g, "");
  const section = text.split(/^\[vars\]\s*$/m)[1]?.split(/^\[/m)[0] || "";
  return Object.fromEntries([...section.matchAll(/^([A-Z][A-Z0-9_]*)\s*=\s*"([^"]*)"\s*$/gm)].map((m) => [m[1], m[2]]));
}
// 운영 워커는 [vars] 위에 코드 기본 스위치(worker/lib/engine-rollout.js ENGINE_ROLLOUT_FLAGS)를 깔고 돈다(withEngineRollout).
// 같은 순서로 합쳐야 성향 프로필 2판·answer-voice-v6 같은 새 상담 판이 이 도구에서도 켜진다. [vars] 에 같은 키가 있으면 그 값이 이긴다.
const baseEnv = { ...ENGINE_ROLLOUT_FLAGS, ...productionVars(), LLM_DRY_RUN: "false", WORKERS_AI_ENABLED: "false", ...(accuracyV2 ? { YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED: "true" } : {}) };
const mockEnv = { ...baseEnv, GEMINIF_API_KEY: "mock-never-sent" };

// 네트워크: 천체력 파일은 로컬 public/ephe 에서. 승인 게이트를 통과한 live 만 Gemini generateContent·countTokens 를 연다.
const net = { armed: false, budget: 0, generate: 0, tokenizer: 0, calls: [], rehearse: null };
let persist = () => {};
let appendAttempt = () => {};
const realFetch = globalThis.fetch;
const GEMINI = /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-(?:flash|pro):(generateContent|countTokens)(?:\?|$)/;
globalThis.fetch = async (url, init) => {
  const u = String(url?.url || url);
  const ephe = u.match(/([A-Za-z0-9_.]+[.](se1|txt))(?:[?#].*)?$/);
  if (ephe) return new Response(await readFile(path.join(root, "public/ephe", ephe[1])), { status: 200 });
  const gemini = u.match(GEMINI);
  if (!net.armed || !gemini || String(init?.method || "GET").toUpperCase() !== "POST") throw new Error(`NETWORK_BLOCKED: ${redactKey(u)}`);
  if (gemini[1] === "countTokens") { net.tokenizer += 1; return net.rehearse ? Response.json({ totalTokens: 1000 }) : realFetch(url, init); }
  if (net.generate >= net.budget) throw new Error("LIVE_CALL_BUDGET_EXHAUSTED");
  net.generate += 1;
  const record = { seq: net.calls.length + 1, chapter: globalThis.__life?.row?.chapters.length ?? null, model: u.match(/models\/([^:]+):/)?.[1] || "",
    startedAt: Date.now(), request: geminiRequestText(init?.body) };
  net.calls.push(record); persist();
  try {
    const response = net.rehearse ? await net.rehearse(record) : await realFetch(url, init);
    const payload = await response.clone().json().catch(() => null);
    record.status = response.status; record.usage = payload?.usageMetadata || null;
    record.finishReason = payload?.candidates?.[0]?.finishReason || null;
    record.raw = payload ? geminiResponseText(payload) : await response.clone().text().catch(() => "");
    if (!response.ok) record.error = redactKey(JSON.stringify(payload?.error || payload || {})).slice(0, 600);
    return response;
  } catch (error) { record.error = String(error?.name || error?.message || error).slice(0, 200); throw error; }
  finally { record.durationMs = Date.now() - record.startedAt; appendAttempt(record); persist(); }
};

// 교정·생성 로그([yeongnyangi-*] JSON 한 줄)는 run-meta 의 corrections 로 모은다. --verbose 일 때만 화면에도 찍는다.
for (const level of ["log", "info", "warn"]) {
  const original = console[level].bind(console);
  console[level] = (...args) => {
    const tag = typeof args[0] === "string" && args[0].match(/^\[(yeongnyangi-[a-z0-9-]+)\]$/);
    if (tag && globalThis.__life) {
      let detail = args[1]; try { detail = JSON.parse(args[1]); } catch { /* 문자열 그대로 */ }
      globalThis.__life.logs.push({ tag: tag[1], level, detail });
      if (!verbose) return;
    }
    original(...args);
  };
}

const memoryProfile = `export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};
export const ProfileCard={findOne:()=>({lean:async()=>(${JSON.stringify({ updatedAt: null, ...profile, location: SEOUL })})})};
export const LlmResponseCache={};`;
const replacements = {
  "worker/lib/models.js": memoryProfile,
  "worker/lib/db.js": "export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();",
  "worker/lib/llm-cache-store.js": "export function createLlmCacheStore(){return {get:async()=>null,set:async()=>{}};}",
  "worker/yeongnyangi/queue.js": "export const enqueueConsultation=async()=>{};",
  // 실제 Gemini 경로가 부르는 사용량 기록·장애 알림(Mongo 쓰기·운영자 메일)은 끈다. 토큰은 receipt 로 따로 남긴다.
  "worker/lib/llm-usage-meter.js": "export async function recordGeminiUsage(){}export function budgetAlertMessage(){return '';}export async function checkLlmBudget(){return null;}",
  "worker/lib/provider-outage-alert.js": "export function outageAlertMessage(){return '';}export function recoveryAlertMessage(){return '';}export async function reportProviderOutage(){}export async function checkProviderRecovery(){}",
  "worker/yeongnyangi/repository.js": `
import {AUTOMATIC_CHAPTER_ATTEMPTS,UNBILLED_ATTEMPT_RETURNS} from './chapter-retry-policy.js';
const s=()=>globalThis.__life;
// Same as repository.js: the draw also stores the trait reading written from the drawn cards (2-6d; the 2-6 tarot live run lost it).
export const commitTarotDraw=async(e,u,id,{context,draw,traitReading=null})=>{const r=s().row;if(r.snapshot.tarotDraw)return r;
 if(r.state!=='AWAITING_DRAW')throw Object.assign(new Error('draw not available'),{code:'TAROT_DRAW_NOT_AVAILABLE'});
 r.state='CREATED';r.snapshot.analysis.contexts.tarot=context;r.snapshot.tarotDraw=draw;if(traitReading)r.snapshot.analysis.traitReading=traitReading;return r;};
export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected question-sky followup');};
export const saveAskAnalysis=async()=>{throw new Error('unexpected ask analysis');};
export const attachPayment=async()=>{throw new Error('no payment in this script');};
export const allowedChapterAttempts=()=>AUTOMATIC_CHAPTER_ATTEMPTS;
export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
export const createRequest=async(e,u,id,v,o={})=>{s().row??={...v,_id:id,userId:u,state:o.initialState||'CREATED',chapters:[],chapterAttempts:{},unbilledReturns:{}};return s().row;};
export const readRequest=async()=>{if(!s().row)throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return s().row;};
export const claimChapter=async()=>{const r=s().row;if(r.chapters.length>=r.snapshot.manifest.length){r.state='COMPLETED';return {row:r};}
 if(!['PAID','GENERATING'].includes(r.state))return {row:r};const i=r.chapters.length;
 r.chapterAttempts[i]=(r.chapterAttempts[i]||0)+1;r.state='GENERATING';r.leaseToken='lease';return {row:r,token:'lease'};};
export const saveChapterDraft=async(e,u,id,t,i,d,kind='chapterDrafts')=>{const r=s().row;r.generationCheckpoint||={};r.generationCheckpoint[kind]||={};r.generationCheckpoint[kind][i]=structuredClone(d);};
export const finishChapter=async(e,u,id,t,i,body,total)=>{const r=s().row;r.chapters.push(structuredClone(body));delete r.generationCheckpoint?.chapterDrafts?.[i];
 r.state=r.chapters.length===total?'COMPLETED':'PAID';r.leaseToken='';r.errorCode='';return r;};
export const failChapter=async(e,u,id,t,code,attempt,stage,allowed,detail,i,receipt)=>{const r=s().row;s().failures.push({chapter:i,code,stage,attempt,unbilled:!!receipt?.unbilled,detail:String(detail||'').slice(0,200)});
 r.leaseToken='';r.lastFailure={code,stage};
 if(receipt?.unbilled&&(r.unbilledReturns[i]||0)<UNBILLED_ATTEMPT_RETURNS){r.unbilledReturns[i]=(r.unbilledReturns[i]||0)+1;r.chapterAttempts[i]--;r.state='PAID';return;}
 if(attempt<allowed){r.state='PAID';return;}
 r.state='FORTUNE_FAILED';r.errorCode='GENERATION_REVIEW_REQUIRED';r.leaseUntil=null;};`,
};
// live: 실제 제공자 소스 끝에 receipt 기록만 덧붙인다(요청·응답은 건드리지 않는다).
const recordReceipts = `
for (const __name of ['generate','analyzeQuestion']) {
  const __orig = CodeDestinyProvider.prototype[__name];
  CodeDestinyProvider.prototype[__name] = async function (...args) {
    const startedAt = Date.now(); let ok = false;
    try { const out = await __orig.apply(this, args); ok = true; return out; }
    finally { globalThis.__life?.calls.push({ method: __name, chapter: globalThis.__life.row?.chapters.length ?? null, ok, ms: Date.now() - startedAt, receipt: this.receipt ? { ...this.receipt } : null }); }
  };
}`;
// mock: 실제 소스(예산 함수 등)는 그대로 두고 네트워크를 부르는 두 메서드만 바꾼다.
const mockPatch = `
CodeDestinyProvider.prototype.generate = async function (request) { return globalThis.__lifeMockGenerate(this, request); };
CodeDestinyProvider.prototype.analyzeQuestion = async function () { throw new Error('unexpected question analysis in mock'); };`;

async function loadBundle(mode) {
  const bundle = await build({
    stdin: { contents: `export {prepareFortune,generateNextChapter,presentFortune,drawTarotSpread,snapshotAnalysis} from './worker/yeongnyangi/service';
export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter';
export {estimateRequestTokens} from './worker/yeongnyangi/providers/input-budget';
export {chapterOutputTokenBudget} from './worker/yeongnyangi/providers/code-destiny';
export {StructuredChapterProvider,LIFE_CONTINUATION_MAX_PER_ORDER} from './worker/yeongnyangi/providers/chapter';
export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';
export {readingLocale} from './worker/yeongnyangi/fortune/reading-locale';
export {chapterTimeoutMs,CHAPTER_DELIVERY_VERSION} from './worker/yeongnyangi/chapter-delivery-contract.js';
export {AUTOMATIC_CHAPTER_ATTEMPTS,UNBILLED_ATTEMPT_RETURNS} from './worker/yeongnyangi/chapter-retry-policy.js';
export {recommendTarotSpread} from './lib/tarot/yeongnyangi-spread-recommend.mjs';`, resolveDir: root, loader: "ts" },
    bundle: true, platform: "node", format: "cjs", write: false, loader: { ".wasm": "binary" }, logLevel: "silent",
    plugins: [{ name: "memory-boundaries", setup(b) {
      b.onLoad({ filter: /worker[\\/](?:lib|yeongnyangi)[\\/]/ }, async (args) => {
        const p = args.path.replaceAll("\\", "/");
        if (/worker\/yeongnyangi\/providers\/code-destiny\.ts$/.test(p)) {
          return { contents: `${await readFile(args.path, "utf8")}\n${mode === "live" ? recordReceipts : mockPatch}`, loader: "ts", resolveDir: path.dirname(args.path) };
        }
        const key = Object.keys(replacements).find((k) => p.endsWith(k) || p.endsWith(`${k}.ts`));
        return key ? { contents: replacements[key], loader: "ts", resolveDir: path.dirname(args.path) } : undefined;
      });
    } }],
  });
  const Module = createRequire(import.meta.url)("node:module");
  const filename = path.join(root, `yeongnyangi-life-live-${mode}.cjs`);
  const loaded = new Module(filename); loaded.filename = filename; loaded.paths = Module._nodeModulePaths(root);
  loaded._compile(bundle.outputFiles[0].text, filename);
  return { m: loaded.exports, text: bundle.outputFiles[0].text };
}

if (bundleOnly) {
  const { m, text } = await loadBundle(live ? "live" : "mock");
  // DB·메일 경계가 번들에 새어 들어오지 않았는지 문자열로 확인한다(0이어야 한다).
  const leaks = ["mongoose.model(", "sendOperatorAlert(", "sendEmail("].map((t) => `${t}${text.split(t).length - 1}`).join(" ");
  console.log(`[yeongnyangi-life] bundle-only OK (${live ? "live" : "mock"} 제공자) — prepareFortune=${typeof m.prepareFortune} · 경계 누수 ${leaks}`);
  process.exit(0);
}

// mock: 실제 프롬프트 요청을 받아 입력 토큰과 출력 상한을 기록하고, 본문은 MockChapterProvider 로 만든다.
function installMockGenerate(m) {
  globalThis.__lifeMockGenerate = async (provider, request) => {
    const st = globalThis.__life, row = st.row, i = row.chapters.length, chapter = row.snapshot.manifest[i];
    const model = provider.model || (provider.reasoningTask ? "gemini-2.5-pro" : "gemini-2.5-flash");
    const outputCap = m.chapterOutputTokenBudget(request?.maxOutputTokens, request?.outputBudgetVersion);
    provider.receipt = { provider: "mock", model: "mock", finishReason: "STOP", inputTokens: 0, outputTokens: 0, thinkingTokens: 0, estimated: true, durationMs: 0, maxOutputTokens: outputCap, status: 200 };
    let estimated = null; try { estimated = m.estimateRequestTokens(request); } catch { /* 추정 실패는 기록만 비운다 */ }
    const base = { chapter: i, ok: true, ms: 0, model, outputCap, receipt: { ...provider.receipt }, estimatedInputTokens: estimated };
    // 이어쓰기 호출(스키마가 content 하나): 새 문단 두 개만 돌려준다. 장마다 다른 음절 문장(앞 장과 겹치면 기존 중복 교정이 지운다).
    const uniq = (c, k) => Array.from({ length: 40 }, (_, j) => String.fromCharCode(0xac00 + ((c * 131 + k * 977 + j * 53) % 11172)).repeat(3) + "다.").join(" ");
    if (request?.outputSchema?.properties?.content) {
      const raw = JSON.stringify({ content: `${i + 1}장 이어쓰기 mock 문단: 앞 본문과 겹치지 않는 조건별 갈림길과 생활 장면을 더한다(토큰 ${request.maxOutputTokens}). ${uniq(i, 0)}\n\n${i + 1}장 두 번째 mock 문단: 확인할 신호와 시기를 체계별로 나눠 설명한다. ${uniq(i, 1)}` });
      st.calls.push({ method: "continuation", ...base, raw });
      return { provider: "mock", model: "mock", result: raw };
    }
    const body = await new m.MockChapterProvider().generateChapter({ chapter, analysis: row.snapshot.analysis, previous: [] });
    if (mockShort && Array.isArray(body.blocks)) for (const block of body.blocks) block.paragraphs = (block.paragraphs || []).slice(0, 1).map((p) => p.slice(0, 240));
    const raw = JSON.stringify({ chapterId: chapter.id, complete: true, ...body });
    st.calls.push({ method: "generate", ...base, raw });
    return { provider: "mock", model: "mock", result: raw };
  };
}

function decisionFor(m) {
  if (KIND !== "ask") return undefined;
  return { version: m.QUESTION_POLICY_VERSION, category: arg("category", "self"), target: arg("target", "self"), horizon: arg("horizon", "current"),
    situation: arg("situation", ""), options: arg("options", ""), period: arg("period", ""), constraints: arg("constraints", ""), confirmed: true };
}

// 없는 장·중복·첫 장 누락은 거부한다(fail-closed). 첫 장은 질문과 타고난 성향을 여는 장이라 뒤 장의 전제다.
function pickChapters(manifest) {
  if (!CHAPTERS) return manifest;
  const known = manifest.map((c) => c.id);
  const wrong = CHAPTERS.filter((id, i) => !known.includes(id) || CHAPTERS.indexOf(id) !== i);
  if (wrong.length) die(`--chapters 에 없는 장이나 중복이 있다: ${wrong.map((id) => id || "(빈 값)").join(", ")} (가능: ${known.join(", ")})`);
  if (!CHAPTERS.includes(known[0])) die(`--chapters 에는 첫 장 ${known[0]} 이 있어야 한다`);
  return manifest.filter((c) => CHAPTERS.includes(c.id)).map((c, ordinal) => ({ ...c, ordinal }));
}

// 주문 1건 준비: prepare → (타로 v3 면 자동 뽑기) → 결제 대신 접근만 연다(실결제·이용권 차감 없음).
async function prepareOrder(m, env) {
  globalThis.__life = { row: null, failures: [], calls: [], logs: [] };
  const st = globalThis.__life;
  const decision = decisionFor(m);
  const [domain, fishId] = PRODUCT.split("_");
  const tarotSpreadId = KIND === "ask" && !PERSONA && domain === "tarot" ? arg("spread", "") || m.recommendTarotSpread({ question: QUESTION, tier: fishId }).bestInTier : undefined;
  const base = { profileId: "self", timezone: "Asia/Seoul", locale: "ko" };
  const body = PERSONA ? { ...base, persona: PERSONA, domain, fishId, topicId: "general", questionDecision: decision, question: QUESTION }
    : KIND === "ask" ? { ...base, productId: PRODUCT, consultationKind: "ask", topicId: "general", questionDecision: decision, question: QUESTION, ...(tarotSpreadId ? { tarotSpreadId, tarotInputs: {} } : {}) }
    : { ...base, productId: PRODUCT, consultationKind: "personal", ...(QUESTION ? { questionReportVersion: 1, question: QUESTION, topicId: "general" } : {}) };
  const startedAt = Date.now();
  let row = await m.prepareFortune(env, OWNER, body, PERSONA ? { persona: PERSONA } : {});
  if (row.state === "AWAITING_DRAW") row = await m.drawTarotSpread(env, OWNER, row._id, { auto: true });
  row.paymentId = "local-life-live"; row.state = "PAID";
  const plannedChapters = row.snapshot.manifest.length;
  row.snapshot.manifest = pickChapters(row.snapshot.manifest);
  return { row, st, manifest: row.snapshot.manifest, plannedChapters, decision, tarotSpreadId, startedAt };
}

// 계획(호출 0): 준비한 주문의 장마다 서비스와 같은 입력으로 실제 장 요청을 만들어 잡는다(제공자 앞에서 멈춘다).
// 본문을 만들지 않으므로 고정 fixture 가 통과하지 못하는 장(타로 카드 장·페르소나 장)도 요청 크기와 출력 상한을 잰다.
async function planOrder(m, env) {
  const order = await prepareOrder(m, env);
  const { row, manifest } = order;
  // 옛 질문 경로(questionDecision 없음)는 첫 장 전에 질문 분석 호출이 한 번 더 있다. 계획이 세지 않으므로 막는다.
  if (row.generationCheckpoint?.version === "ask-generation-v1") throw new Error("PLAN_UNSUPPORTED: 질문 분석 호출이 있는 옛 질문 주문");
  const requests = [];
  for (const [i, chapter] of manifest.entries()) {
    let sent;
    const input = { deliveryContract: m.CHAPTER_DELIVERY_VERSION, locale: m.readingLocale(row.snapshot.locale), outputContext: row.snapshot.outputContext, chapter,
      analysis: m.snapshotAnalysis(row.snapshot), previous: [], persona: row.snapshot.persona, voiceStyle: row.snapshot.voiceStyle, answerVoice: row.snapshot.answerVoice ?? null };
    await new m.StructuredChapterProvider({ generate: async (request) => { sent = request; throw new Error("PLAN_CAPTURED"); } })
      .generateChapter(input).catch((error) => { if (error?.message !== "PLAN_CAPTURED") throw error; });
    if (!sent) throw new Error(`PLAN_NO_REQUEST: ${chapter.id}`);
    requests.push({ chapter: i, id: chapter.id, model: /_tuna$/.test(PRODUCT) ? "gemini-2.5-pro" : "gemini-2.5-flash",
      estimatedInputTokens: m.estimateRequestTokens(sent), outputCap: m.chapterOutputTokenBudget(sent.maxOutputTokens, sent.outputBudgetVersion) });
  }
  return { ...order, requests };
}

// 장 루프: 큐 소비자처럼 한 번에 한 장씩.
async function runOrder(m, env) {
  const order = await prepareOrder(m, env);
  const { row, manifest, startedAt } = order;
  const steps = { n: 0, max: manifest.length * 8 };
  while (!["COMPLETED", "FORTUNE_FAILED"].includes(row.state) && steps.n < steps.max) {
    steps.n += 1;
    const before = row.chapters.length;
    try { await m.generateNextChapter(env, OWNER, row._id); }
    catch (error) { /* failChapter 가 이미 기록했다 */ void error; }
    if (row.chapters.length > before) process.stdout.write(row.chapters.length % 10 === 0 ? `${row.chapters.length}` : ".");
    persist();
  }
  process.stdout.write("\n");
  return { ...order, elapsedMs: Date.now() - startedAt, steps: steps.n };
}

const FLASH = loadTariff(root, "gemini-2.5-flash"), PRO = loadTariff(root, "gemini-2.5-pro");
const tariffOf = (model) => (/pro/.test(String(model)) ? PRO : FLASH);
const round = (n, d = 4) => Number(n.toFixed(d));
// 최악: 장마다 자동 시도 3회가 모두 과금되고(429·5xx 반환과 스키마 400 재전송은 과금 0), 호출마다 입력 상한 50,000과
// 출력 상한(thinking 포함)을 다 쓴다. 정확도 v2 는 장 이어쓰기(주문당 최대 10회), 참치는 검토 재작성(장마다 1회)을 더한다.
function costPlan(m, run) {
  const gen = run.requests;
  const worst = gen.flatMap((c) => Array.from({ length: m.AUTOMATIC_CHAPTER_ATTEMPTS }, () => ({ tariff: tariffOf(c.model), inputTokens: GEMINI_INPUT_HARD_LIMIT, outputCap: c.outputCap })));
  if (accuracyV2) for (const c of gen.slice(0, m.LIFE_CONTINUATION_MAX_PER_ORDER)) worst.push({ tariff: tariffOf(c.model), inputTokens: GEMINI_INPUT_HARD_LIMIT, outputCap: c.outputCap });
  if (/_tuna$/.test(PRODUCT)) for (const c of gen) worst.push({ tariff: PRO, inputTokens: GEMINI_INPUT_HARD_LIMIT, outputCap: c.outputCap });
  const oneAttemptUsd = gen.reduce((s, c) => s + usdFor(tariffOf(c.model), { input: c.estimatedInputTokens || 0, output: c.outputCap }), 0);
  return { chapters: run.manifest.length, worstBilledCalls: worst.length, worstUsd: round(worstCaseUsd(worst)),
    oneAttemptUsd: round(oneAttemptUsd), maxEstimatedInputTokens: Math.max(0, ...gen.map((c) => c.estimatedInputTokens || 0)),
    outputCaps: [...new Set(gen.map((c) => c.outputCap))], models: [...new Set(gen.map((c) => c.model))], ceilingUsd: LIVE_USD_CEILING,
    networkBudget: run.manifest.length * (m.AUTOMATIC_CHAPTER_ATTEMPTS + m.UNBILLED_ATTEMPT_RETURNS) * 2 + (accuracyV2 ? m.LIFE_CONTINUATION_MAX_PER_ORDER : 0) + (/_tuna$/.test(PRODUCT) ? run.manifest.length * 2 : 0) };
}
const CODE_FILES = ["scripts/yeongnyangi-life-live.mjs", "scripts/lib/live-run-gate.mjs", "worker/yeongnyangi/service.ts", "worker/yeongnyangi/providers/chapter.ts",
  "worker/yeongnyangi/providers/code-destiny.ts", "worker/yeongnyangi/providers/delivery.ts", "worker/yeongnyangi/fortune/voice-scrub.ts",
  "worker/yeongnyangi/fortune/practice-plan.ts", "worker/yeongnyangi/fortune/reading-supplement.ts", "worker/yeongnyangi/fortune/reading-depth.ts",
  "worker/yeongnyangi/fortune/counsel-finish.ts", "worker/yeongnyangi/fortune/counsel-help.ts", "worker/yeongnyangi/fortune/timing-voice.ts",
  "worker/yeongnyangi/fortune/astrology/claims.ts", "lib/consultation/weakness-help.mjs", "worker/wrangler.toml"];
const scopeOf = (run, estimate) => ({ service: "yeongnyangi", product: PRODUCT, kind: KIND, persona: PERSONA || null, profile: `${PROFILE_ID} (가상)`, question: QUESTION,
  decision: run.decision || null, tarotSpreadId: run.tarotSpreadId || null, accuracyV2, manifest: run.manifest.map((c) => c.id), plannedChapters: run.plannedChapters,
  flags: createHash("sha256").update(JSON.stringify(baseEnv)).digest("hex").slice(0, 16), worstBilledCalls: estimate.worstBilledCalls, worstUsd: estimate.worstUsd });

if (!live && !planOnly) console.log(`[yeongnyangi-life] mock 드라이런(호출 0) · ${PRODUCT} · ${KIND}${PERSONA ? ` · ${PERSONA}` : ""} · 프로필 ${PROFILE_ID} · 정확도 v2 ${accuracyV2 ? "ON" : "OFF(운영과 같음)"}`);
const mock = await loadBundle("mock");
installMockGenerate(mock.m);
const planned = await planOrder(mock.m, mockEnv);
const estimate = costPlan(mock.m, planned);
const scope = scopeOf(planned, estimate);
const token = OUT_DIR ? approvalToken({ scope, outDir: OUT_DIR, root, codeFiles: CODE_FILES }) : null;
if (planOnly) {
  const out = { mode: "plan", scope, estimate, requests: planned.requests, tariff: { flash: [FLASH.inputUsdPerMillion, FLASH.outputUsdPerMillion], pro: [PRO.inputUsdPerMillion, PRO.outputUsdPerMillion] },
    chapterTimeoutMs: mock.m.chapterTimeoutMs(planned.row), out: OUT_DIR, approve: token,
    run: `node scripts/yeongnyangi-life-live.mjs -- ${argv.filter((a) => a !== "--plan" && a !== "--").map((a) => JSON.stringify(a)).join(" ")} --live --approve=${token} --env-file=<absolute .env.local>` };
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, "plan.json"), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
  if (!(estimate.worstUsd <= LIVE_USD_CEILING)) { console.error(`🔴 최악 ${estimate.worstUsd} USD > ${LIVE_USD_CEILING} USD — 실호출 불가`); process.exit(1); }
  process.exit(0);
}

let run, mode = "mock";
if (live) {
  // 게이트: 같은 범위의 토큰·비용 상한·재실행 금지·키. 하나라도 어긋나면 네트워크 0회로 끝난다.
  let key;
  try { key = assertLiveAllowed({ approve: arg("approve"), token, envFile: arg("env-file"), outDir: OUT_DIR, worstUsd: estimate.worstUsd }); }
  catch (error) { console.error(`🔴 ${error.message}`); process.exit(2); }
  const liveBundle = await loadBundle("live");
  const runState = { scope, approvalToken: token, startedAt: new Date().toISOString(), phase: "live", estimate };
  const write = claimRunState(OUT_DIR, runState);
  persist = () => write({ ...runState, chapters: globalThis.__life?.row?.chapters.length ?? 0, state: globalThis.__life?.row?.state || null,
    failures: globalThis.__life?.failures || [], network: net.calls.map(({ request: _r, raw: _w, ...c }) => c), tokenizerCalls: net.tokenizer });
  appendAttempt = openAttempts("실호출");
  net.budget = estimate.networkBudget; net.armed = true;
  console.log(`[yeongnyangi-life] 🔴 LIVE(과금) · ${PRODUCT} · ${KIND}${PERSONA ? ` · ${PERSONA}` : ""} · ${estimate.chapters}장 · 최악 ${estimate.worstUsd} · 승인 ${token}`);
  try { run = await runOrder(liveBundle.m, { ...baseEnv, GEMINIF_API_KEY: key }); }
  finally { net.armed = false; }
  mode = "live";
} else if (rehearseLive) {
  const liveBundle = await loadBundle("live");
  net.rehearse = async (record) => {
    const row = globalThis.__life.row, chapter = row.snapshot.manifest[row.chapters.length];
    const body = await new liveBundle.m.MockChapterProvider().generateChapter({ chapter, analysis: row.snapshot.analysis, previous: [] });
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify({ chapterId: chapter.id, complete: true, ...body }) }] }, finishReason: "STOP" }],
      usageMetadata: { promptTokenCount: 0, candidatesTokenCount: 0, totalTokenCount: 0 }, modelVersion: record.model });
  };
  if (OUT_DIR) { await mkdir(OUT_DIR, { recursive: true }); appendAttempt = openAttempts("실호출 경로 리허설(LLM 호출 없음, fixture 응답)"); }
  net.budget = estimate.networkBudget; net.armed = true;
  try { run = await runOrder(liveBundle.m, mockEnv); }
  finally { net.armed = false; net.rehearse = null; }
  mode = "rehearse-live";
} else {
  run = await runOrder(mock.m, mockEnv);
}

// 호출마다 요청 system(처음 한 번 전문)·user·응답 원문을 attempts-full.md 에 덧붙인다(live·rehearse-live).
function openAttempts(label) {
  const attemptsFile = path.join(OUT_DIR, "attempts-full.md");
  const systems = new Map();
  fs.writeFileSync(attemptsFile, `# 영냥이 ${PRODUCT} ${KIND}${PERSONA ? ` · ${PERSONA}` : ""} ${label} 원문(생략 없음)\n\n- 질문: ${QUESTION || "(없음)"}\n- 프로필: ${PROFILE_ID} (가상, 실고객 아님)\n- 호출마다 요청 system(처음 한 번 전문)·user·응답 원문\n\n`);
  return (c) => {
    const hash = createHash("sha256").update(c.request.system || "").digest("hex").slice(0, 12);
    const first = !systems.has(hash); if (first) systems.set(hash, c.seq);
    const t = usageTokens(c.usage);
    fs.appendFileSync(attemptsFile, [`## #${c.seq} · ${c.chapter === null ? "-" : `${c.chapter + 1}장`} · ${c.model} · status ${c.status ?? "n/a"} · finish ${c.finishReason ?? "n/a"} · ${c.durationMs}ms`, "",
      `- 토큰: 입력 ${t.input}(캐시 ${t.cached}) · 출력 ${t.output} · thinking ${t.thinking} · maxOutputTokens ${c.request.config?.maxOutputTokens ?? "?"} · thinkingBudget ${c.request.config?.thinkingBudget ?? "?"}${c.error ? ` · 오류 ${c.error}` : ""}`, "",
      `### system (${hash})`, "", first ? ["```", c.request.system, "```"].join("\n") : `(#${systems.get(hash)} 과 같음)`, "",
      "### user", "", "```json", c.request.user, "```", "", "### 응답 원문", "", "```json", String(c.raw ?? ""), "```", "", ""].join("\n"));
  };
}

const { row, st, manifest } = run;
const factsOf = (snapshot) => Object.fromEntries(Object.entries(snapshot?.analysis?.contexts || {}).map(([system, ctx]) => [system, ctx?.facts || []]));
const tarotCards = (snapshot) => (snapshot?.analysis?.contexts?.tarot?.facts || []).find((f) => f.label === "cards")?.value || [];
const textOf = (ch) => [ch.summary, ...(ch.blocks || []).flatMap((b) => [b.title, ...(b.paragraphs || [])]), ...(ch.analysis || []), ch.example, ch.advice, ...(ch.highlights || [])].filter(Boolean).join("\n");
const cell = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\s*\n+\s*/g, " ");
const liveCalls = net.calls.map((c) => { const t = usageTokens(c.usage); return { seq: c.seq, chapter: c.chapter, model: c.model, status: c.status ?? null, finishReason: c.finishReason ?? null,
  error: c.error || null, durationMs: c.durationMs, tokens: t, usd: round(usdFor(tariffOf(c.model), t), 5) }; });
const tokens = liveCalls.reduce((a, c) => ({ input: a.input + c.tokens.input, cached: a.cached + c.tokens.cached, output: a.output + c.tokens.output, thinking: a.thinking + c.tokens.thinking }), { input: 0, cached: 0, output: 0, thinking: 0 });
const costUsd = round(liveCalls.reduce((a, c) => a + c.usd, 0), 5);
const perChapter = manifest.map((spec, i) => {
  const calls = mode !== "mock" ? liveCalls.filter((c) => c.chapter === i) : st.calls.filter((c) => c.chapter === i);
  const ch = row.chapters[i];
  return { ordinal: i + 1, id: spec.id, title: ch?.title || spec.title, targetChars: spec.targetChars || null, minimumChars: spec.minimumChars ?? null,
    deliveredChars: ch ? textOf(ch).length : 0, delivered: Boolean(ch), shortDelivery: Boolean(ch?.shortDelivery), practice: Boolean(ch?.practice),
    attempts: row.chapterAttempts?.[i] || 0, calls: calls.length, providerMs: calls.reduce((a, c) => a + (c.durationMs ?? c.ms ?? 0), 0),
    maxCallMs: Math.max(0, ...calls.map((c) => c.durationMs ?? c.ms ?? 0)) };
});
const deliveredChars = perChapter.reduce((a, c) => a + c.deliveredChars, 0);
const meta = { mode, generatedAt: new Date().toISOString(), product: PRODUCT, kind: KIND, persona: PERSONA || null, profile: `${PROFILE_ID} (가상, 실고객 아님)`,
  question: QUESTION, decision: run.decision || null, tarot: run.tarotSpreadId ? { spreadId: run.tarotSpreadId, cards: tarotCards(row.snapshot).map((c) => ({ name: c.nameKo || c.nameKr || c.name, nameEn: c.nameEn, orientation: c.orientation, position: c.positionLabel || c.position })) } : null,
  flags: { accuracyV2, answerVoice: baseEnv.CONSULTATION_ANSWER_VOICE_V1 || null, model: baseEnv.GEMINI_MODEL || null },
  state: row.state, errorCode: row.errorCode || "", chapters: { delivered: row.chapters.length, total: manifest.length, planned: run.plannedChapters },
  chapterTimeoutMs: mock.m.chapterTimeoutMs(row), deliveredChars, perChapter, failures: st.failures,
  network: { generateCalls: net.generate, countTokensCalls: net.tokenizer, budget: net.budget }, calls: mode !== "mock" ? liveCalls : st.calls.map(({ raw: _r, ...c }) => c),
  providerCalls: mode !== "mock" ? st.calls : undefined, tokens, costUsd, tariff: `gemini 2.5 flash/pro ${FLASH.reviewedAt}`, estimate, approvalToken: token,
  corrections: st.logs.filter((l) => !["yeongnyangi-generation"].includes(l.tag)), generationLog: st.logs.filter((l) => l.tag === "yeongnyangi-generation").map((l) => l.detail),
  timings: { totalMs: run.elapsedMs, steps: run.steps } };

function renderReport() {
  const lines = [`# 영냥이 ${PRODUCT} ${KIND === "ask" ? "질문 상담" : "성향 리포트"}${PERSONA ? ` · ${PERSONA === "yeoni" ? "연이" : "네오"}` : ""} — ${{ live: "실호출 결과", "rehearse-live": "실호출 경로 리허설(LLM 호출 없음)", mock: "mock 결과" }[mode]}`, "",
    "AI가 작성한 상담 결과예요.", "",
    `- 질문: ${QUESTION || "(없음)"}`, `- 프로필: ${PROFILE_ID} (가상, 서울 출생, 실고객 아님) · 생성 ${meta.generatedAt}`,
    ...(meta.tarot ? [`- 타로 배치 ${meta.tarot.spreadId}: ${meta.tarot.cards.map((c) => `${c.position} ${c.name}(${c.orientation === "reversed" ? "역" : "정"})`).join(" · ")}`] : []),
    `- 상태 ${row.state}${row.errorCode ? ` (${row.errorCode})` : ""} · 장 ${row.chapters.length}/${manifest.length} · 배달 본문 ${deliveredChars.toLocaleString()}자 · ${(run.elapsedMs / 1000).toFixed(1)}초`,
    ...(CHAPTERS ? [`- 장 부분집합: 실제 주문 ${run.plannedChapters}장 계획 중 ${manifest.length}장(${manifest.map((c) => c.id).join(" · ")})`] : []), ""];
  row.chapters.forEach((ch, i) => {
    const spec = manifest[i] || {};
    lines.push(`## ${i + 1}. ${ch.title || spec.title || spec.id}`, "");
    if (ch.summary) lines.push(`> ${ch.summary}`, "");
    for (const block of ch.blocks || []) lines.push(`### ${block.title || block.id || ""}`, "", ...(block.paragraphs || []).flatMap((p) => [p, ""]));
    for (const p of ch.analysis || []) lines.push(p, "");
    if (ch.example) lines.push(`**예시** ${ch.example}`, "");
    if (ch.advice) lines.push(`**조언** ${ch.advice}`, "");
    if (ch.highlights?.length) lines.push(...ch.highlights.map((h) => `- ${h}`), "");
    const p = ch.practice;
    if (p?.strengths?.length) lines.push("**강점**", "", "| 항목 | 점수 | 메모 |", "|---|---|---|", ...p.strengths.map((s) => `| ${cell(s.label)} | ${s.score ?? ""} | ${cell(s.note)} |`), "");
    if (p?.improvements?.length) lines.push("**보완할 점**", "", "| 항목 | 점수 | 도움이 되는 행동 |", "|---|---|---|", ...p.improvements.map((s) => `| ${cell(s.label)} | ${s.score ?? ""} | ${cell(s.help)} |`), "");
    if (p?.actionPlan?.length) lines.push("**실천 계획**", "", "| 시기 | 행동 | 이유 |", "|---|---|---|", ...p.actionPlan.map((a) => `| ${cell(a.period)} | ${cell(a.action)} | ${cell(a.why)} |`), "");
  });
  lines.push("---", "", "## 토큰·비용", "", `- 호출 ${mode !== "mock" ? net.generate : st.calls.length}회(countTokens ${net.tokenizer}) · 실패 기록 ${st.failures.length}건 · 토큰 입력 ${tokens.input.toLocaleString()}(캐시 ${tokens.cached}) · 출력 ${tokens.output.toLocaleString()} · thinking ${tokens.thinking.toLocaleString()} · 비용 $${costUsd}(최악 추정 $${estimate.worstUsd}, 1회 시도 상한 $${estimate.oneAttemptUsd})`, "",
    "| # | 장 | 모델 | status | finish | 입력 | 출력 | thinking | ms | USD |", "|---|---|---|---|---|---|---|---|---|---|",
    ...(mode !== "mock" ? liveCalls.map((c) => `| ${c.seq} | ${c.chapter === null ? "-" : c.chapter + 1} | ${c.model} | ${c.status ?? ""} | ${c.finishReason ?? ""} | ${c.tokens.input} | ${c.tokens.output} | ${c.tokens.thinking} | ${c.durationMs} | ${c.usd} |`)
      : st.calls.map((c, i) => `| ${i + 1} | ${c.chapter + 1} | ${c.model} (mock) | 200 | STOP | 추정 ${c.estimatedInputTokens ?? ""} | 상한 ${c.outputCap} | - | 0 | 0 |`)), "");
  if (st.failures.length) lines.push("## 실패 기록", "", ...st.failures.map((f) => `- ${f.chapter + 1}장 ${f.stage}:${f.code} 시도 ${f.attempt}${f.unbilled ? " (과금 안 됨)" : ""}${f.detail ? ` — ${f.detail}` : ""}`), "");
  return lines.join("\n");
}

const payload = { ...meta, manifest: manifest.map((c) => ({ id: c.id, title: c.title, targetChars: c.targetChars, minimumChars: c.minimumChars, accuracyVersion: c.accuracyVersion || "", practiceVersion: c.practiceVersion || "" })),
  consultation: row.snapshot?.analysis?.consultation || null, facts: factsOf(row.snapshot), chapters: row.chapters };
if (OUT_DIR) {
  await mkdir(OUT_DIR, { recursive: true });
  if (mode === "mock") await writeFile(path.join(OUT_DIR, "attempts-full.md"), [`# 영냥이 ${PRODUCT} ${KIND} mock 호출 원문`, "",
    ...st.calls.flatMap((c, i) => [`## #${i + 1} · ${c.chapter + 1}장 · ${c.method} · 입력 추정 ${c.estimatedInputTokens ?? "?"} · 출력 상한 ${c.outputCap}`, "", "```json", c.raw, "```", ""])].join("\n"));
  await writeFile(path.join(OUT_DIR, "report-full.md"), `${renderReport()}\n`);
  await writeFile(path.join(OUT_DIR, "run-meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  await writeFile(path.join(OUT_DIR, "run.json"), `${JSON.stringify(payload, null, 2)}\n`);
  if (mode === "live") persist();
} else {
  await mkdir(path.dirname(outBase), { recursive: true });
  await writeFile(`${outBase}.json`, `${JSON.stringify(payload, null, 2)}\n`);
  await writeFile(`${outBase}.md`, `${renderReport()}\n`);
}
console.log(`  상태 ${row.state} · 장 ${row.chapters.length}/${manifest.length} · 호출 ${mode !== "mock" ? net.generate : st.calls.length}회 · 토큰 입력 ${tokens.input} 출력 ${tokens.output} thinking ${tokens.thinking} · $${costUsd} · ${(run.elapsedMs / 1000).toFixed(1)}초`);
console.log(`[yeongnyangi-life] 산출물 → ${OUT_DIR || `${outBase}.json · ${outBase}.md`}`);
if (row.state !== "COMPLETED") { console.error(`FAIL — 주문이 끝나지 않았습니다(${row.state}${row.errorCode ? ` ${row.errorCode}` : ""}).`); process.exit(1); }
console.log("PASS yeongnyangi-life-live");
