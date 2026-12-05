#!/usr/bin/env node
// 영냥이 모둠·오마카세(life-consultation) 1주문을 로컬에서 끝까지 만든다 — prepare → 장 생성 → 본문 저장.
//
// 실제 service.ts(prepareFortune·generateNextChapter)와 실제 장 검증·교정(validateChapter·deliverChapter)을
// 그대로 쓰고, 경계 셋만 바꾼다(__tests__/ui/yeongnyangi-omakase-delivery-simulation.test.mjs 와 같은 방식).
//   - 저장소(repository.js·db.js·models.js·llm-cache-store.js): 프로세스 메모리. 운영 DB 에 읽기·쓰기 모두 없다.
//     사용량 기록(llm-usage-meter)·장애 알림(provider-outage-alert)도 no-op 이다(Mongo 쓰기·운영자 메일 없음).
//   - 큐(queue.js): 없음. 아래 루프가 큐 소비자처럼 한 메시지에 한 장씩 부른다.
//   - 제공자(providers/code-destiny): 기본은 mock(MockChapterProvider 본문, 과금 0).
//     --live 일 때만 실제 CodeDestinyProvider 가 Gemini 를 부르고, 호출마다 receipt(토큰)를 기록한다.
//
// 🔴 --live 는 과금 실호출이다(절대 규칙 1). 사용자의 정확한 1회 승인 없이 붙이지 않는다.
// 🔴 재시도는 새로 만들지 않는다. 장마다의 자동 시도(AUTOMATIC_CHAPTER_ATTEMPTS=3)와 과금 안 된 거절 반환
//    (UNBILLED_ATTEMPT_RETURNS)은 운영 저장소 규칙 그대로다. 복구 크론의 시스템 추가 시도(SYSTEM_CHAPTER_RETRY_GRANT)는
//    이 스크립트에서 쓰지 않는다 — 한 장이 자동 시도를 다 쓰면 주문을 FORTUNE_FAILED 로 멈추고 거기까지 저장한다.
//
// 사용:
//   node scripts/yeongnyangi-life-live.mjs                       # mock 드라이런(기본, 호출 0)
//   node scripts/yeongnyangi-life-live.mjs --live --bundle-only     # 실제 제공자 경로 번들만 확인(호출 0)
//   node --env-file=.env.local scripts/yeongnyangi-life-live.mjs --live [--product=fusion_all] [--profile=seo-example-1997] [--out=<경로>]
// 산출물: <out>.json(주문 행·장 원문·호출별 토큰) · <out>.md(장 전문 + 토큰 표). 기본 .tmp/live/yeongnyangi-life-<product>[-mock]-<시각>.
// 키는 process.env 에서 이름(GEMINIF_API_KEY)으로만 읽고 출력하지 않는다. 플래그 YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED 는
// 이 프로세스의 env 객체에만 켠다.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const argv = process.argv.slice(2);
const arg = (name, fallback) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback;
const live = argv.includes("--live");
// --bundle-only: 번들·로드만 확인하고 끝낸다(호출 0). --live 와 함께 주면 실제 제공자 경로가 묶이는지만 본다.
const bundleOnly = argv.includes("--bundle-only");
// --mock-short(mock 전용): 실호출처럼 짧은 장(블록마다 첫 문단 240자)을 돌려 이어쓰기 경로를 보인다.
const mockShort = !live && argv.includes("--mock-short");
const PRODUCT = arg("product", "fusion_all");
const PROFILE_ID = arg("profile", "seo-example-1997");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outBase = path.resolve(root, String(arg("out", `.tmp/live/yeongnyangi-life-${PRODUCT}${live ? "" : "-mock"}-${stamp}`)).replace(/\.(json|md)$/i, ""));

// 서울 출생 프로필. ProfileCard(운영 DB) 대신 메모리에서 돌려준다.
const PROFILES = {
  "seo-example-1997": { birth: { year: 1997, month: 2, day: 10, hour: 14, minute: 30, timeUnknown: false, calType: "solar" }, gender: "F" },
  "seoul-1995": { birth: { year: 1995, month: 4, day: 18, hour: 8, minute: 30, timeUnknown: false, calType: "solar" }, gender: "F" },
};
const profile = PROFILES[PROFILE_ID];
if (!profile) { console.error(`알 수 없는 --profile=${PROFILE_ID} (가능: ${Object.keys(PROFILES).join(", ")})`); process.exit(2); }
const SEOUL = { label: "서울", lat: 37.5665, lng: 126.978, tz: "Asia/Seoul" };

const env = {
  LLM_DRY_RUN: "false",
  WORKERS_AI_ENABLED: "false",
  YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED: "true",
  GEMINIF_API_KEY: live ? process.env.GEMINIF_API_KEY || "" : "mock-never-sent",
};
if (live && !bundleOnly && !env.GEMINIF_API_KEY) { console.error("🔴 GEMINIF_API_KEY 가 없습니다 — node --env-file=.env.local 로 실행하세요."); process.exit(2); }

// 네트워크: 천체력 파일은 로컬 public/ephe 에서. mock 은 그 밖을 전부 막고, live 는 Gemini 만 연다.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url?.url || url);
  const ephe = u.match(/([A-Za-z0-9_.]+[.](se1|txt))(?:[?#].*)?$/);
  if (ephe) return new Response(await readFile(path.join(root, "public/ephe", ephe[1])), { status: 200 });
  if (live && /^https:\/\/generativelanguage\.googleapis\.com\//.test(u)) return realFetch(url, init);
  throw new Error(`NETWORK_BLOCKED: ${u.replace(/key=[^&]+/g, "key=***")}`);
};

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
export const commitTarotDraw=async()=>{throw new Error('unexpected tarot draw');};
export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected question-sky followup');};
export const saveAskAnalysis=async()=>{throw new Error('unexpected ask analysis');};
export const attachPayment=async()=>{throw new Error('no payment in this script');};
export const allowedChapterAttempts=()=>AUTOMATIC_CHAPTER_ATTEMPTS;
export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
export const createRequest=async(e,u,id,v)=>{s().row??={...v,_id:id,userId:u,state:'CREATED',chapters:[],chapterAttempts:{},unbilledReturns:{}};return s().row;};
export const readRequest=async()=>s().row;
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
const mockProvider = `export class CodeDestinyProvider{constructor(){this.receipt=undefined;}async generate(request){return globalThis.__lifeMockGenerate(this,request);}
async analyzeQuestion(){throw new Error('unexpected question analysis in mock');}}`;

const bundle = await build({
  stdin: { contents: `export {prepareFortune,generateNextChapter,presentFortune} from './worker/yeongnyangi/service';
export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter';
export {estimateRequestTokens} from './worker/yeongnyangi/providers/input-budget';`, resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "cjs", write: false, loader: { ".wasm": "binary" }, logLevel: "silent",
  plugins: [{ name: "memory-boundaries", setup(b) {
    b.onLoad({ filter: /worker[\\/](?:lib|yeongnyangi)[\\/]/ }, async (args) => {
      const p = args.path.replaceAll("\\", "/");
      if (/worker\/yeongnyangi\/providers\/code-destiny\.ts$/.test(p)) {
        return { contents: live ? `${await readFile(args.path, "utf8")}\n${recordReceipts}` : mockProvider, loader: "ts", resolveDir: path.dirname(args.path) };
      }
      const key = Object.keys(replacements).find((k) => p.endsWith(k) || p.endsWith(`${k}.ts`));
      return key ? { contents: replacements[key], loader: "ts", resolveDir: path.dirname(args.path) } : undefined;
    });
  } }],
});
const Module = createRequire(import.meta.url)("node:module");
const filename = path.join(root, "yeongnyangi-life-live.cjs");
const loaded = new Module(filename); loaded.filename = filename; loaded.paths = Module._nodeModulePaths(root);
loaded._compile(bundle.outputFiles[0].text, filename);
const m = loaded.exports;
if (bundleOnly) {
  // DB·메일 경계가 번들에 새어 들어오지 않았는지 문자열로 확인한다(0이어야 한다).
  const leaks = ["mongoose.model(", "sendOperatorAlert(", "sendEmail("].map((t) => `${t}${bundle.outputFiles[0].text.split(t).length - 1}`).join(" ");
  console.log(`[yeongnyangi-life] bundle-only OK (${live ? "live" : "mock"} 제공자) — prepareFortune=${typeof m.prepareFortune} · 경계 누수 ${leaks}`);
  process.exit(0);
}

globalThis.__life = { row: null, failures: [], calls: [] };
const state = globalThis.__life;
if (!live) {
  // mock: 실제 프롬프트 요청을 받아 입력 토큰만 추정하고, 본문은 MockChapterProvider 로 만든다.
  globalThis.__lifeMockGenerate = async (provider, request) => {
    const row = state.row, i = row.chapters.length, chapter = row.snapshot.manifest[i];
    const body = await new m.MockChapterProvider().generateChapter({ chapter, analysis: row.snapshot.analysis, previous: [] });
    if (mockShort && Array.isArray(body.blocks)) for (const block of body.blocks) block.paragraphs = (block.paragraphs || []).slice(0, 1).map((p) => p.slice(0, 240));
    provider.receipt = { provider: "mock", model: "mock", finishReason: "STOP", inputTokens: 0, outputTokens: 0, thinkingTokens: 0, estimated: true, durationMs: 0, maxOutputTokens: request?.maxOutputTokens || 0, status: 200 };
    let estimated = null; try { estimated = m.estimateRequestTokens(request); } catch { /* 추정 실패는 기록만 비운다 */ }
    // 이어쓰기 호출(스키마가 content 하나): 새 문단 두 개만 돌려준다.
    // 장마다 다른 음절 문장(앞 장과 겹치면 기존 중복 교정이 지운다).
    const uniq = (c, k) => Array.from({ length: 40 }, (_, j) => String.fromCharCode(0xac00 + ((c * 131 + k * 977 + j * 53) % 11172)).repeat(3) + "다.").join(" ");
    if (request?.outputSchema?.properties?.content) {
      state.calls.push({ method: "continuation", chapter: i, ok: true, ms: 0, receipt: { ...provider.receipt }, estimatedInputTokens: estimated });
      const n = request.maxOutputTokens;
      return { provider: "mock", model: "mock", result: JSON.stringify({ content: `${i + 1}장 이어쓰기 mock 문단: 앞 본문과 겹치지 않는 조건별 갈림길과 생활 장면을 더한다(토큰 ${n}). ${uniq(i, 0)}\n\n${i + 1}장 두 번째 mock 문단: 확인할 신호와 시기를 체계별로 나눠 설명한다. ${uniq(i, 1)}` }) };
    }
    state.calls.push({ method: "generate", chapter: i, ok: true, ms: 0, receipt: { ...provider.receipt }, estimatedInputTokens: estimated });
    return { provider: "mock", model: "mock", result: JSON.stringify({ chapterId: chapter.id, complete: true, ...body }) };
  };
}

console.log(`[yeongnyangi-life] ${live ? "🔴 LIVE(과금)" : "mock 드라이런(호출 0)"} · 상품 ${PRODUCT} · 프로필 ${PROFILE_ID}(서울) · 정확도 v2 ON(이 프로세스만)`);
const startedAt = Date.now();
const row = await m.prepareFortune(env, "life-live-owner", { productId: PRODUCT, profileId: "self", timezone: "Asia/Seoul", consultationKind: "personal" });
const manifest = row.snapshot.manifest;
console.log(`  prepare 완료 — ${manifest.length}장 · accuracyVersion ${[...new Set(manifest.map((c) => c.accuracyVersion || "-"))].join(",")}`);
console.log(`  최대 호출: ${manifest.length}장 × 자동 시도 3 = ${manifest.length * 3}회(+과금 안 된 거절 반환). 정상이면 약 ${manifest.length}회.`);
// 결제 대신 접근만 연다(실결제·이용권 차감 없음).
row.paymentId = "local-life-live"; row.state = "PAID";

const steps = { n: 0, max: manifest.length * 8 };
while (!["COMPLETED", "FORTUNE_FAILED"].includes(row.state) && steps.n < steps.max) {
  steps.n += 1;
  const before = row.chapters.length;
  try { await m.generateNextChapter(env, "life-live-owner", row._id); }
  catch (error) { /* failChapter 가 이미 기록했다 */ void error; }
  if (row.chapters.length > before) process.stdout.write(row.chapters.length % 10 === 0 ? `${row.chapters.length}` : ".");
}
process.stdout.write("\n");
const elapsedMs = Date.now() - startedAt;

const sum = (key) => state.calls.reduce((a, c) => a + (Number(c.receipt?.[key]) || 0), 0);
const totals = { calls: state.calls.length, billedFailures: state.failures.filter((f) => !f.unbilled).length, unbilledFailures: state.failures.filter((f) => f.unbilled).length,
  inputTokens: sum("inputTokens"), outputTokens: sum("outputTokens"), thinkingTokens: sum("thinkingTokens"),
  estimatedInputTokens: state.calls.reduce((a, c) => a + (Number(c.estimatedInputTokens) || 0), 0) };
const deliveredChars = row.chapters.reduce((a, ch) => a + textOf(ch).length, 0);

function textOf(ch) {
  return [ch.summary, ...(ch.blocks || []).flatMap((b) => [b.title, ...(b.paragraphs || [])]), ...(ch.analysis || []), ch.example, ch.advice, ...(ch.highlights || [])].filter(Boolean).join("\n");
}
function renderMarkdown() {
  const lines = [`# 영냥이 ${PRODUCT} ${live ? "실호출" : "mock 드라이런"} 결과`, "",
    `- 생성: ${new Date().toISOString()} · 명령: \`node ${process.argv.slice(1).map((a) => path.relative(root, a) || a).join(" ")}\``,
    `- 프로필: ${PROFILE_ID} (서울) · 상품 ${PRODUCT} · 장 ${row.chapters.length}/${manifest.length} · 상태 ${row.state}${row.errorCode ? ` (${row.errorCode})` : ""} · ${(elapsedMs / 1000).toFixed(1)}초`,
    `- 편집 버전: ${[...new Set(manifest.map((c) => c.editorialVersion || "-"))].join(",")} · 정확도 버전: ${[...new Set(manifest.map((c) => c.accuracyVersion || "-"))].join(",")}`,
    `- 호출 ${totals.calls}회 · 실패 기록 ${state.failures.length}건(과금 ${totals.billedFailures} · 과금 안 됨 ${totals.unbilledFailures})`,
    `- 토큰: 입력 ${totals.inputTokens.toLocaleString()} · 출력 ${totals.outputTokens.toLocaleString()} · thinking ${totals.thinkingTokens.toLocaleString()}${live ? "" : ` · (mock 입력 추정 ${totals.estimatedInputTokens.toLocaleString()})`}`,
    `- 배달 본문 ${deliveredChars.toLocaleString()}자`, "",
    "## 호출별 토큰", "", "| # | 장 | 방식 | 모델 | ok | finish | 입력 | 출력 | thinking | maxOut | ms |", "|---|---|---|---|---|---|---|---|---|---|---|",
    ...state.calls.map((c, i) => `| ${i + 1} | ${c.chapter === null ? "-" : c.chapter + 1} | ${c.method} | ${c.receipt?.model || ""} | ${c.ok ? "Y" : "N"} | ${c.receipt?.finishReason || ""} | ${c.receipt?.inputTokens ?? ""}${c.estimatedInputTokens ? ` (추정 ${c.estimatedInputTokens})` : ""} | ${c.receipt?.outputTokens ?? ""} | ${c.receipt?.thinkingTokens ?? ""} | ${c.receipt?.maxOutputTokens ?? ""} | ${c.ms} |`), ""];
  if (state.failures.length) lines.push("## 실패 기록", "", ...state.failures.map((f) => `- ${f.chapter + 1}장 ${f.stage}:${f.code} 시도 ${f.attempt}${f.unbilled ? " (과금 안 됨)" : ""}${f.detail ? ` — ${f.detail}` : ""}`), "");
  lines.push("## 장 전문", "");
  row.chapters.forEach((ch, i) => {
    const spec = manifest[i] || {};
    lines.push(`### ${i + 1}. ${ch.title || spec.title || spec.id} \`${spec.id}\``, "", `- 목표 ${spec.targetChars ? spec.targetChars.join("~") : "-"}자 · 실제 ${textOf(ch).length}자${ch.shortDelivery ? " · 🔸 짧은 배달" : ""}`, "");
    if (ch.summary) lines.push(`> ${ch.summary}`, "");
    for (const block of ch.blocks || []) lines.push(`#### ${block.title || block.id || ""}`, "", ...(block.paragraphs || []).flatMap((p) => [p, ""]));
    for (const p of ch.analysis || []) lines.push(p, "");
    if (ch.example) lines.push(`**예시** ${ch.example}`, "");
    if (ch.advice) lines.push(`**조언** ${ch.advice}`, "");
    if (ch.highlights?.length) lines.push(...ch.highlights.map((h) => `- ${h}`), "");
  });
  return lines.join("\n");
}

await mkdir(path.dirname(outBase), { recursive: true });
const payload = { generatedAt: new Date().toISOString(), mode: live ? "live" : "mock", product: PRODUCT, profile: PROFILE_ID, elapsedMs, steps: steps.n, totals, deliveredChars,
  state: row.state, errorCode: row.errorCode || "", failures: state.failures, calls: state.calls, manifest: manifest.map((c) => ({ id: c.id, title: c.title, targetChars: c.targetChars, accuracyVersion: c.accuracyVersion || "" })),
  chapters: row.chapters };
await writeFile(`${outBase}.json`, `${JSON.stringify(payload, null, 2)}\n`);
await writeFile(`${outBase}.md`, `${renderMarkdown()}\n`);
console.log(`  상태 ${row.state} · 장 ${row.chapters.length}/${manifest.length} · 호출 ${totals.calls}회 · 토큰 입력 ${totals.inputTokens} 출력 ${totals.outputTokens} thinking ${totals.thinkingTokens} · ${(elapsedMs / 1000).toFixed(1)}초`);
console.log(`[yeongnyangi-life] 산출물 → ${outBase}.json · ${outBase}.md`);
if (row.state !== "COMPLETED") { console.error(`FAIL — 주문이 끝나지 않았습니다(${row.state}${row.errorCode ? ` ${row.errorCode}` : ""}).`); process.exit(1); }
console.log("PASS yeongnyangi-life-live");
