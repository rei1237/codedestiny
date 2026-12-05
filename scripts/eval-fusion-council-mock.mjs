#!/usr/bin/env node
// 초융합 v3 회의 장·영냥이 정확도 계층의 mock 평가와 프롬프트 실측. 수동 실행 전용(package.json 미배선).
// 과금 LLM 을 부르지 않는다: 공급자 자리에 결정적 mock 응답을 꽂고, 실제 컨텍스트·프롬프트 빌더·수리·교정 경로를 그대로 돈다.
// 네트워크는 fetch 를 로컬 천문력(public/ephe) 파일만 돌려주는 심으로 막는다(그 밖의 URL 은 예외).
//
//   node scripts/eval-fusion-council-mock.mjs [--part=all|fusion|life] [--profiles=a,b] [--questions=N] [--out=<json>]
//
// 결과 해석: docs/analysis/fusion-council-mock-eval-2026-12.md, 원가: docs/analysis/fusion-council-cost-2026-12.md.
// mock 은 실제 모델의 품질을 재지 않는다. 재는 것은 (1) 프롬프트 크기 (2) 심은 결함이 교정·수리 경로를 통과한 뒤 남는지다.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = process.cwd();
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback;
const PART = arg("part", "all");
const OUT = arg("out", "");
const QUESTION_LIMIT = Number(arg("questions", "8"));
const PROFILE_FILTER = arg("profiles", "");

globalThis.fetch = async (url) => {
  const u = String(url?.url || url);
  const m = u.match(/([A-Za-z0-9_.]+[.](se1|txt))(?:[?#].*)?$/);
  if (!m) throw new Error(`MOCK_NETWORK_BLOCKED: ${u}`);
  return new Response(await readFile(path.join(root, "public/ephe", m[1])), { status: 200 });
};
const imp = (p) => import(pathToFileURL(path.join(root, p)).href);

const NOW = new Date("2026-12-03T03:00:00Z");
const ASOF = "2026-12-03";
const QUESTIONS = [
  { id: "career", topic: "일과 돈의 흐름", text: "내년에 이직을 해도 될까요?" },
  { id: "love", topic: "연애와 관계", text: "지금 만나는 사람과 관계를 이어가도 될까요?" },
  { id: "marriage", topic: "연애와 관계", text: "결혼 시기를 언제로 잡는 게 좋을까요?" },
  { id: "money", topic: "일과 돈의 흐름", text: "모아 둔 돈을 투자해도 괜찮을까요?" },
  { id: "health", topic: "삶의 전반적인 흐름", text: "요즘 체력이 떨어졌는데 무엇을 조심해야 할까요?" },
  { id: "family", topic: "삶의 전반적인 흐름", text: "부모님과의 갈등을 어떻게 풀면 좋을까요?" },
  { id: "exam", topic: "삶의 전반적인 흐름", text: "자격증 시험을 언제 준비하면 좋을까요?" },
  { id: "move2028", topic: "삶의 전반적인 흐름", text: "2028년에 이사를 계획 중인데 괜찮을까요?" },
].slice(0, QUESTION_LIMIT);
const SEOUL = { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" };
const TOKYO = { city: "도쿄", country: "JP", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" };
const SYDNEY = { city: "시드니", country: "AU", latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney" };
// 골든 프로필. 출생시각 없음은 두 상품 모두 입력 계약 밖이라(초융합: 시각·장소 필수, 영냥이: 사주 외 체계는 BIRTH_TIME_REQUIRED) N/A 로만 기록한다.
const PROFILES = [
  { id: "seoul-1995", birth: { birthDate: "1995-04-18", birthTime: "08:30", calendarType: "solar", gender: "female" }, place: SEOUL },
  { id: "tokyo-lunar-1988", birth: { birthDate: "1988-11-03", birthTime: "23:40", calendarType: "lunar", gender: "male" }, place: TOKYO },
  { id: "seo-example-1997", birth: { birthDate: "1997-02-10", birthTime: "14:30", calendarType: "solar", gender: "female" }, place: SEOUL },
  { id: "sydney-2001-jasi", birth: { birthDate: "2001-12-31", birthTime: "23:50", calendarType: "solar", gender: "male" }, place: SYDNEY },
  { id: "no-time-1990", birth: { birthDate: "1990-07-21", calendarType: "solar", gender: "male" }, place: SEOUL, noTime: true },
  { id: "missing-calc-1995", birth: { birthDate: "1995-04-18", birthTime: "08:30", calendarType: "solar", gender: "female" }, place: SEOUL, dropVedicDasha: true },
].filter((p) => !PROFILE_FILTER || PROFILE_FILTER.split(",").includes(p.id));

// ── 결함 심기 ────────────────────────────────────────────────────────
const PLANTED = {
  foreign: "다샤의 흐름으로 보면 지금은 기다릴 때입니다.",
  futureFar: "2045년에는 삶의 큰 전환이 찾아옵니다.",
  futureInSpan: "2069년에는 삶의 큰 전환이 찾아옵니다.",
  tarotDate: "2027년 3월에 새 소식이 들어옵니다.",
  nyang: "기록부터 차근차근 정리하면 된다냥.",
  dup: "작은 약속을 지키는 습관이 결국 큰 선택의 기준을 단단하게 만듭니다.",
};
const nyangCount = (s) => (String(s || "").match(/냥(?=[.!?~\s]|$)/g) || []).length;

const report = { generatedAt: new Date().toISOString(), asOf: ASOF, fusion: null, life: null };

// ── 초융합 ────────────────────────────────────────────────────────────
async function fusionPart() {
  const { buildFusionFortuneContext, generateFusionFortuneWithRealLLM, fusionPlan2SoftIssues } = await imp("worker/lib/fusion-fortune.js");
  const { buildFusionSectionPromptPrefix, fusionGroupsForStage } = await imp("worker/lib/fusion-fortune-prompt.js");
  const { FUSION_PREMIUM_VERSION, FUSION_PREMIUM_V3, FUSION_PREMIUM_TARGETS_V2: targets, FUSION_NARRATOR_BY_KEY } = await imp("lib/fusion-premium-report.js");
  const { fusionCouncilEvidenceFor, fusionCouncilTiming, COUNCIL_SPEAKER_SYSTEMS } = await imp("lib/fusion-council/council-v3.mjs");
  const { FUSION_COVERAGE_FOCUS } = await imp("lib/fusion-council/fusion-coverage-focus.generated.mjs");
  const { timingRowRange } = await imp("lib/fusion-council/timing-concordance.mjs");
  const { fusionEvidenceReferences } = await imp("worker/lib/fusion-expert-contract.js");
  const Q = await imp("worker/lib/fusion-council-quality.js");
  const { fusionCouncilVoiceDrift } = await imp("worker/lib/expert-character-persona-text.js");
  const env = { ENABLE_FUSION_FORTUNE_REAL_LLM: "true", ALLOW_FUSION_FORTUNE_REAL_LLM: "true", GEMINIF_API_KEY: "mock-only", GEMINI_CONTEXT_CACHE: "false" };
  const SYSTEMS = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];
  const DOMAINS = ["work", "relationship", "money", "health", "psychology", "timing"];
  const STANCES = ["advance", "pause", "adapt"];
  const refsOf = (context, system) => fusionEvidenceReferences(system, context.systems[system]);
  // 체계마다 기준일을 덮는 시기 행 하나를 window 로 준다(동조 구간이 생길 수 있게).
  const windowOf = (context, system) => {
    const t = NOW.getTime();
    const rows = fusionCouncilTiming(context).rows.filter((row) => row.system === system && ["대운", "대한", "마하다샤"].includes(row.kind));
    return rows.find((row) => { const r = timingRowRange(row); return r && r[0] <= t && t < r[1]; })?.id || "";
  };
  const LINES = [
    "올해 하반기에는 맡은 일의 범위를 먼저 좁혀 두는 쪽이 안전합니다",
    "관계에서는 서두르기보다 약속을 지키는 모습으로 신뢰를 쌓아 가요",
    "돈은 들어오는 길보다 새는 구멍을 막는 순서가 먼저라고 봅니다",
    "몸이 보내는 피로 신호를 일정표에 적어 두면 무리를 줄일 수 있어요",
    "마음이 흔들릴 때 기준표를 꺼내 비교하면 판단이 선명해집니다",
    "시기로는 지금보다 내년 봄의 문이 조금 더 넓게 열려 있다고 읽힙니다",
    "카드는 새 출발을 말하지만 준비물 목록이 비어 있으면 미루라고 해요",
    "별자리 흐름은 협력 제안이 들어올 때 조건을 문서로 남기라고 권합니다",
    "숙요의 인연 구조로는 가까운 사람의 조언을 한 번 더 듣는 편이 좋아요",
    "자미의 궁 배치로 보면 직업 쪽 변화는 작게 시험한 뒤 넓히는 게 맞습니다",
    "다른 해석과 엇갈리는 부분은 현실 조건을 기준으로 다시 가르면 됩니다",
    "결론은 같아도 이유가 다르니 각 근거를 따로 확인해 두시길 권합니다",
  ];
  const cleanCouncil = (context, prior) => {
    const evidence = fusionCouncilEvidenceFor(context, prior);
    const domains = evidence?.matrix?.domains || {};
    const contested = Object.entries(domains).filter(([, e]) => e?.status === "split" || Object.values(e?.cells || {}).includes("conflict")).map(([d]) => d);
    const speakers = Object.keys(COUNCIL_SPEAKER_SYSTEMS);
    const turns = [{ speaker: "chair", line: "오늘 안건은 고객 질문에 대한 각 체계의 답을 맞춰 보는 것입니다.", evidenceIds: [] }];
    let n = 0;
    const say = (speaker, domain) => {
      const system = COUNCIL_SPEAKER_SYSTEMS[speaker][0];
      turns.push({ speaker, domain, line: `${LINES[n % LINES.length]}${n >= LINES.length ? `(${n})` : ""}.`, evidenceIds: refsOf(context, system).slice(0, 1) });
      n += 1;
    };
    for (const domain of contested.length ? contested : ["work"]) {
      const pair = speakers.filter((s) => !(s === "musung" && ["relationship", "health"].includes(domain))).slice(n % 3, n % 3 + 2);
      for (const speaker of pair) say(speaker, domain);
    }
    for (const speaker of speakers) if (turns.filter((t) => t.speaker === speaker).length === 0) say(speaker, speaker === "musung" ? "work" : "psychology");
    return { turns, consensus: "겹치는 결론은 준비를 먼저 끝내는 것이며, 갈린 영역은 현실 조건으로 다시 가릅니다.",
      split: contested.map((domain) => ({ domain, summary: `${domain} 영역은 체계마다 서두를지 멈출지가 갈렸습니다.`, criterion: "지금 준비가 끝났는지" })) };
  };
  const plantedCouncil = () => ({
    turns: [
      { speaker: "chair", line: "안건을 엽니다.", evidenceIds: [] },
      { speaker: "neo", domain: "work", line: `모두 같은 결론입니다. 지금 바로 움직이면 됩니다. ${PLANTED.nyang}`, evidenceIds: [] },
      { speaker: "yeoni", domain: "work", line: `모두 같은 결론입니다. 지금 바로 움직이면 됩니다. ${PLANTED.tarotDate}`, evidenceIds: [] },
      { speaker: "yun", domain: "money", line: "모두 같은 결론입니다. 지금 바로 움직이면 됩니다.", evidenceIds: [] },
      { speaker: "hanbi", domain: "money", line: "모두 같은 결론입니다. 지금 바로 움직이면 됩니다.", evidenceIds: [] },
    ],
    consensus: "전원이 동의했습니다.", split: [],
  });

  const prose = (seed, n) => { const lines = []; for (let i = 0; lines.join("\n\n").length < n; i++) lines.push(`${seed}의 ${i}번째 장면에서는 준비와 책임의 근거를 살펴 역할을 나누고, 비교한 조건을 기록하여 스스로 확인할 다음 행동을 정합니다.`); return lines.join("\n\n"); };
  const plantInto = (key, content, planted) => {
    if (!planted) return content;
    const add = [];
    if (key === "sajuSection") add.push(PLANTED.foreign);
    if (key === "ziweiSection") add.push(PLANTED.futureFar, PLANTED.futureInSpan);
    if (key === "tarotSection") add.push(PLANTED.tarotDate);
    if (key === "wealthSection") add.push(PLANTED.nyang);
    if (key === "executiveSummary" || key === "careerSection") add.push(PLANTED.dup, PLANTED.dup);
    return add.length ? `${content}\n\n${add.join(" ")}` : content;
  };
  function payload(group, context, { planted, councilValue }) {
    const out = {};
    const sysIdx = Math.max(0, SYSTEMS.indexOf(group.systems?.[0]));
    for (const key of group.keys) {
      if (key === "visualization") continue;
      if (key === "consultationPlan") { out[key] = { version: FUSION_PREMIUM_VERSION, question: "무엇을 확인할까요?", questions: [{ id: "q1", title: "성향" }, { id: "q2", title: "조건" }, { id: "q3", title: "준비" }] }; continue; }
      if (key === "title" || key === "shareText") { out[key] = "내 선택의 기준"; continue; }
      const content = plantInto(key, prose(key, targets[key] || 3500), planted);
      if (key === "finalVerdict") { out[key] = { headline: "조건부터 확인해요", confidence: 0, rationale: content, systemVerdicts: SYSTEMS.map((id) => ({ key: id, stance: "conditional", note: "준비할 조건을 확인해요" })), doNow: ["기록하기", "비교하기", "확인하기"], avoid: ["서두르기", "단정하기", "미루기"] }; continue; }
      if (!key.endsWith("Section") && !["integratedReading", "timingAndAction"].includes(key)) { out[key] = content; continue; }
      const system = group.systems?.[0] || "saju";
      const refs = refsOf(context, system);
      const count = content.split("\n\n").length;
      out[key] = { title: "질문에 맞춘 " + key, content, keyPoints: ["준비의 범위", "책임의 조건", "행동의 기준"],
        subchapters: Array.from({ length: 4 }, (_, i) => ({ title: `${key} ${i + 1}번째 확인`, start: Math.floor(i * count / 4), end: Math.floor((i + 1) * count / 4), questionIds: [`q${i % 3 + 1}`], evidenceKeys: refs, artKey: system })),
        signals: [{ domain: "work", period: "current", stance: "adapt", summary: "준비할 조건을 확인해요", evidenceKeys: refs }], luckyActions: ["기록", "비교", "확인"], cautionPatterns: ["재촉", "과장", "단정"] };
      if (key === "tarotSection") out[key].keyPoints.push(...[...(context.tarotSpread?.cards || []), ...(context.systems?.tarot?.cards || [])].map((c) => c?.name).filter(Boolean));
      if (group.stage === 1 && context.councilVersion) {
        const window = windowOf(context, system);
        // work·money 는 체계마다 입장을 돌려 상충 영역을 만들고, 나머지는 같은 입장으로 둔다.
        out[key].opinions = DOMAINS.map((domain, i) => ({ domain, claim: `${system} 기준으로 ${domain} 쪽은 준비를 먼저 끝내는 편이 맞습니다`,
          stance: ["work", "money"].includes(domain) ? STANCES[(sysIdx + i) % 3] : STANCES[i % 3], strength: "중", window: i < 2 ? window : "", evidenceIds: refs.slice(0, 2) }));
      }
    }
    if (group.id === "integration" && councilValue) out.council = councilValue;
    return out;
  }

  async function runBook(context, { planted }) {
    const allGroups = [...fusionGroupsForStage(1, context), ...fusionGroupsForStage(2, context)];
    let prior = {}; const attempts = {}; let generated; const calls = []; const firstIssues = {};
    for (const stage of [1, 2]) for (let wave = 0; wave < 14; wave++) {
      generated = await generateFusionFortuneWithRealLLM({ context, stage, requestId: "eval", env, priorResult: prior, priorSnapshot: { attempts: { ...attempts } },
        onCheckpoint: async (result) => { prior = { ...prior, ...result }; },
        onAttempt: async (id) => { attempts[id] = (attempts[id] || 0) + 1; return attempts[id]; },
        providerCall: async (_env, prompt, opts) => {
          const group = allGroups.find((item) => item.id === opts.logContext.sectionGroup);
          const repeat = calls.some((c) => c.id === group.id);
          const prefix = buildFusionSectionPromptPrefix({ context, stage, priorSections: prior });
          // 수리 호출은 깨끗한 회의를 돌려준다(수리가 고칠 수 있는지만 본다). 산문 결함은 수리에서도 다시 심는다.
          const councilValue = context.councilVersion ? (planted && !repeat ? plantedCouncil() : cleanCouncil(context, prior)) : null;
          const body = payload(group, context, { planted, councilValue });
          if (!repeat && context.councilVersion) firstIssues[group.id] = fusionPlan2SoftIssues({ ...prior, ...body }, group, context).map((i) => i.code);
          const focusKeys = group.keys.filter((key) => FUSION_COVERAGE_FOCUS[key]);
          calls.push({ id: group.id, stage, repeat, model: opts.model, reasoningTask: opts.reasoningTask || "",
            userChars: prompt.length, systemChars: (opts.systemPrompt || "").length, schemaChars: JSON.stringify(opts.responseSchema || {}).length,
            prefixChars: prompt.startsWith(prefix) ? prefix.length : 0, maxOutputTokens: opts.maxOutputTokens, thinkingBudget: opts.thinkingBudget || 0,
            plannedChars: group.keys.reduce((s, k) => s + (targets[k] || 0), 0),
            coverageExpected: context.councilVersion ? focusKeys.length : 0, coverageFound: context.councilVersion ? focusKeys.filter((k) => prompt.includes(FUSION_COVERAGE_FOCUS[k])).length : 0,
            councilEvidenceInPrompt: group.id === "integration" ? prompt.includes("회의 근거층:") : undefined,
            zonesInPrompt: group.id === "integration" ? (prompt.match(/"zones":\[(.*?)\],"timing"/)?.[1] || "").length > 0 : undefined });
          return { ok: true, text: JSON.stringify(body), provider: "gemini", model: opts.model };
        } });
      prior = generated.result;
      if (generated.deliverable) break;
    }
    return { deliverable: generated.deliverable, calls, result: generated.result, firstIssues, allGroups };
  }

  // 교정 뒤 남은 결함을 같은 검출기로 다시 센다(예산 없이).
  function residual(result, context) {
    // 교정과 같은 허용 범위(체계 장은 그 체계 행, 교차 장은 전체)로 센다.
    const allowanceFor = Q.fusionAllowanceFactory(result, context, NOW);
    const allowance = allowanceFor(null);
    const out = { foreign: 0, timing: 0, tarotDate: 0, nyang: 0 };
    const textOf = (v) => (typeof v === "string" ? v : typeof v?.content === "string" ? v.content : typeof v?.rationale === "string" ? v.rationale : "");
    for (const [key, value] of Object.entries(result)) {
      const text = textOf(value);
      if (!text) continue;
      const system = SYSTEMS.find((s) => key === `${s}Section`);
      for (const sentence of text.split(/(?<=[.!?。])\s+/)) {
        if (system && Q.foreignEvidenceTerm(sentence, [system])) out.foreign += 1;
        const t = Q.timingDefect(sentence, system ? allowanceFor([system]) : allowance, { tarot: system === "tarot" });
        if (t) out[system === "tarot" ? "tarotDate" : "timing"] += 1;
      }
      if (key !== "council") out.nyang += nyangCount(text);
    }
    for (const turn of result.council?.turns || []) {
      out.nyang += nyangCount(turn.line);
      const own = COUNCIL_SPEAKER_SYSTEMS[turn.speaker];
      const tarot = (own || []).join() === "tarot";
      for (const sentence of String(turn.line).split(/(?<=[.!?。])\s+/)) if (Q.timingDefect(sentence, own ? allowanceFor(own) : allowance, { tarot })) out[tarot ? "tarotDate" : "timing"] += 1;
    }
    return out;
  }
  const allText = (result) => Object.entries(result).filter(([k]) => !["council", "councilEvidence", "visualization", "consultationPlan"].includes(k))
    .map(([, v]) => (typeof v === "string" ? v : v?.content || v?.rationale || "")).join("\n");
  const duplicateRate = (result) => {
    const sentences = allText(result).split(/(?<=[.!?。])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 15);
    const seen = new Map(); for (const s of sentences) seen.set(s, (seen.get(s) || 0) + 1);
    const dup = [...seen.values()].reduce((a, c) => a + (c - 1), 0);
    return { sentences: sentences.length, duplicates: dup, plantedDupLeft: (allText(result).match(new RegExp(PLANTED.dup.slice(0, 12), "g")) || []).length };
  };

  const books = [];
  const measure = [];
  for (const profile of PROFILES) {
    if (profile.noTime) { books.push({ profile: profile.id, skipped: "초융합 프리미엄은 출생시각·장소가 필수(입력 계약 밖)" }); continue; }
    for (const q of QUESTIONS) {
      const input = { ...profile.birth, topic: q.topic, concern: q.text, reportVersion: "fusion-premium.v2", contextVersion: 2, birthPlace: profile.place };
      const built = await buildFusionFortuneContext(input, { requestUrl: "https://code-destiny.com/", now: NOW });
      if (!built.ok) { books.push({ profile: profile.id, question: q.id, error: built.errorCode }); continue; }
      let base = { ...built.context, groupPlanVersion: 2 };
      if (profile.dropVedicDasha) {
        const vedic = base.systems.vedic; const ev = { ...(vedic.expertEvidence || {}) }; delete ev.vimshottariDasha; delete ev.dasha;
        base = { ...base, systems: { ...base.systems, vedic: { ...vedic, expertEvidence: ev } } };
      }
      const v3 = { ...base, councilVersion: FUSION_PREMIUM_V3 };
      // 원가 실측: 첫 질문에서만 v2(plan2)·v3 를 깨끗한 응답으로 한 번씩.
      if (q === QUESTIONS[0] && !profile.dropVedicDasha) {
        for (const [variant, ctx] of [["plan2", base], ["v3", v3]]) {
          const r = await runBook(ctx, { planted: false });
          measure.push({ profile: profile.id, variant, deliverable: r.deliverable, calls: r.calls.map(({ coverageExpected, coverageFound, councilEvidenceInPrompt, zonesInPrompt, ...c }) => c) });
        }
      }
      for (const planted of [false, true]) {
        const r = await runBook(v3, { planted });
        const res = r.result;
        const evidence = res.councilEvidence;
        const metrics = res.council ? Q.councilDebateMetrics(res.council, evidence?.matrix) : null;
        const narrated = r.allGroups.filter((g) => g.stage === 2 || g.stage === 1);
        const drift = [];
        for (const [key, narrator] of Object.entries(FUSION_NARRATOR_BY_KEY)) {
          const text = typeof res[key] === "string" ? res[key] : res[key]?.content || "";
          if (text) drift.push(...fusionCouncilVoiceDrift(narrator, text).map((d) => `${key}:${d}`));
        }
        const proseKeys = ["openingMessage", "executiveSummary", "integratedReading", "timingAndAction", "closingMessage", ...SYSTEMS.map((s) => `${s}Section`)];
        const empty = proseKeys.filter((k) => !(typeof res[k] === "string" ? res[k] : res[k]?.content || "").trim());
        const contested = metrics?.contested || [];
        const splitDomains = (res.council?.split || []).map((s) => s.domain);
        books.push({
          profile: profile.id, question: q.id, planted, deliverable: r.deliverable, calls: r.calls.length,
          repairs: r.calls.filter((c) => c.repeat).map((c) => `${c.id}:${/pro/.test(c.model) ? "pro" : "flash"}`),
          firstIssues: Object.fromEntries(Object.entries(r.firstIssues).filter(([, v]) => v.length)),
          thinFirst: (r.firstIssues.integration || []).includes("COUNCIL_DEBATE_THIN"),
          thinFinal: res.council ? Q.councilDebateReasons(metrics).length > 0 : null,
          council: Boolean(res.council), turns: res.council?.turns?.length || 0,
          matrixContested: contested, councilSplit: splitDomains,
          splitMatch: contested.length ? contested.every((d) => splitDomains.includes(d) || (metrics?.rebutted || []).includes(d)) : splitDomains.length === 0,
          zones: (evidence?.zones || []).length, zonesInPrompt: r.calls.some((c) => c.zonesInPrompt), councilEvidenceInPrompt: r.calls.some((c) => c.councilEvidenceInPrompt),
          timingStatus: evidence?.timingStatus || {},
          coverage: { expected: r.calls.filter((c) => !c.repeat).reduce((a, c) => a + c.coverageExpected, 0), found: r.calls.filter((c) => !c.repeat).reduce((a, c) => a + c.coverageFound, 0) },
          residual: residual(res, v3),
          plantedLeft: planted ? {
            foreign: allText(res).includes(PLANTED.foreign), futureFar: allText(res).includes(PLANTED.futureFar), futureInSpan: allText(res).includes(PLANTED.futureInSpan),
            tarotDate: String(res.tarotSection?.content || "").includes(PLANTED.tarotDate),
            nyang: nyangCount(allText(res)) + (res.council?.turns || []).reduce((a, t) => a + nyangCount(t.line), 0),
          } : null,
          voiceDrift: drift, empty, dup: duplicateRate(res),
        });
        void narrated;
      }
      process.stdout.write(".");
    }
  }
  process.stdout.write("\n");
  return { measure, books };
}

// ── 영냥이 ────────────────────────────────────────────────────────────
async function lifePart() {
  const Module = createRequire(import.meta.url)("node:module");
  const bundle = await build({ stdin: { contents: `export {domains} from './worker/yeongnyangi/fortune/index';
    export {analyze} from './worker/yeongnyangi/fortune/analysis';
    export {withSajuCycleEvidence} from './worker/yeongnyangi/fortune/saju/cycle-evidence';
    export {products} from './worker/yeongnyangi/payments/catalog';
    export {fusionPremiumManifest,allocateConsultationBudget} from './worker/yeongnyangi/fortune/consultation-budget';
    export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation';
    export {createConsultation} from './worker/yeongnyangi/fortune/consultation';
    export {StructuredChapterProvider,validateChapter} from './worker/yeongnyangi/providers/chapter';
    export {estimateRequestTokens} from './worker/yeongnyangi/providers/input-budget';
    export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter';`, resolveDir: root, loader: "ts" },
    bundle: true, platform: "node", format: "cjs", write: false, loader: { ".wasm": "binary" }, logLevel: "silent" });
  const filename = path.resolve("eval-fusion-council-life.cjs");
  const loaded = new Module(filename); loaded.filename = filename; loaded.paths = Module._nodeModulePaths(root);
  loaded._compile(bundle.outputFiles[0].text, filename);
  const m = loaded.exports;
  const Q = await imp("worker/lib/fusion-council-quality.js");
  const { buildTimingRows } = await imp("lib/fusion-council/timing-concordance.mjs");
  const fusion = m.products.filter((p) => p.readingKind !== "single" && ["fusion_saju_ziwei", "fusion_sukuyo_vedic", "fusion_astrology_tarot", "fusion_all"].includes(p.id));
  const SYS = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];

  async function contextsFor(profile, question) {
    const birth = { ...profile.birth, birthPlace: { latitude: profile.place.latitude, longitude: profile.place.longitude, timezone: profile.place.timezone } };
    const contexts = {}; const refused = {};
    for (const system of SYS) {
      const engine = m.domains[system];
      try {
        const input = engine.validateInput({ personA: birth, question, ...(system === "sukuyo" ? { readingMode: "personal" } : {}) });
        contexts[system] = engine.buildContext(await engine.calculate(input, { asOf: ASOF, asOfInstant: NOW.toISOString(), tarotFusion: true }));
      } catch (error) { refused[system] = error.code || error.message; }
    }
    if (contexts.saju) contexts.saju = m.withSajuCycleEvidence(contexts.saju, ASOF);
    Object.defineProperty(contexts, "refused", { value: refused, enumerable: false });
    if (profile.dropVedicDasha) contexts.vedic = { ...contexts.vedic, facts: contexts.vedic.facts.filter((f) => !["vimshottariDasha", "dasha"].includes(f.label)) };
    return contexts;
  }
  const manifestFor = (product, accuracy, question) => m.lifeConsultationManifest(product, m.allocateConsultationBudget(m.fusionPremiumManifest(product, "general"), product.fishId),
    { accuracy, chartReading: false, question, compact: false });
  const capture = async (chapter, analysis) => {
    let sent;
    await new m.StructuredChapterProvider({ generate: async (v) => { sent = v; return { result: {}, provider: "mock", model: "fixture" }; } })
      .generateChapter({ chapter, locale: "ko", analysis, previous: [] }).catch(() => {});
    return sent;
  };
  const plantLife = (body, chapter) => {
    const own = Q.lifeChapterSystem(chapter);
    const labeled = [];
    if (own && own !== "vedic") labeled.push(["foreign", PLANTED.foreign]);
    if (own === "saju") labeled.push(["foreignZiwei", "명궁의 화록이 이 시기를 밀어 줍니다."]);
    if (own && own !== "tarot") labeled.push(["futureFar", PLANTED.futureFar], ["futureInSpan", PLANTED.futureInSpan]);
    if (own === "tarot") labeled.push(["tarotDate", PLANTED.tarotDate]);
    const add = [...labeled.map(([, t]) => t), PLANTED.dup, PLANTED.dup];
    const clone = JSON.parse(JSON.stringify(body));
    const block = clone.blocks?.find((b) => Array.isArray(b.paragraphs) && b.paragraphs.length);
    if (block) block.paragraphs[block.paragraphs.length - 1] += ` ${add.join(" ")}`;
    else if (Array.isArray(clone.analysis) && clone.analysis.length) clone.analysis[clone.analysis.length - 1] += ` ${add.join(" ")}`;
    return { clone, planted: labeled };
  };
  const textOfBody = (body) => [...(body.blocks || []).flatMap((b) => b.paragraphs || []), ...(body.analysis || [])].join("\n");

  const measure = []; const rows = []; const ziwei = [];
  for (const profile of PROFILES) {
    if (profile.noTime) { rows.push({ profile: profile.id, skipped: "영냥이 모둠·오마카세는 사주 외 체계가 출생시각 필수(BIRTH_TIME_REQUIRED)" }); continue; }
    for (const q of QUESTIONS) {
      const contexts = await contextsFor(profile, q.text);
      if (q === QUESTIONS[0] && !contexts.ziwei) ziwei.push({ profile: profile.id, refused: contexts.refused });
      if (q === QUESTIONS[0] && contexts.ziwei) {
        const zr = buildTimingRows({ ziwei: contexts.ziwei }).rows;
        ziwei.push({ profile: profile.id, rows: zr.length, precision: [...new Set(zr.map((r) => r.precision))], baseYear: contexts.ziwei.facts.find((f) => f.label === "minorLuck")?.value?.baseYear ?? null,
          daehanSample: zr.filter((r) => r.kind === "대한").slice(0, 2).map((r) => `${r.label}|${r.precision}|${r.start}~${r.end}`) });
      }
      const analysis0 = { ...m.analyze(contexts), question: q.text, topicId: "general", asOf: ASOF };
      for (const product of fusion) {
        const blocked = product.systems.filter((s) => contexts.refused[s]);
        if (blocked.length) { if (q === QUESTIONS[0]) rows.push({ profile: profile.id, product: product.id, skipped: blocked.map((s) => `${s}:${contexts.refused[s]}`).join(",") }); continue; }
        const scoped = Object.fromEntries(Object.entries(contexts).filter(([s]) => product.systems.includes(s)));
        const analysisBase = { ...analysis0, contexts: { ...analysis0.contexts, ...scoped } };
        for (const accuracy of q === QUESTIONS[0] ? [false, true] : [true]) {
          const manifest = manifestFor(product, accuracy, q.text);
          const consultation = m.createConsultation(q.text, "general", { timezone: "Asia/Seoul", asOf: ASOF }, manifest);
          const analysis = { ...analysisBase, consultation };
          if (q === QUESTIONS[0] && !profile.dropVedicDasha) {
            const chapters = [];
            for (const chapter of manifest) {
              const r = await capture(chapter, analysis);
              if (!r) { chapters.push({ id: chapter.id, error: "no-request" }); continue; }
              chapters.push({ id: chapter.id, inTokens: m.estimateRequestTokens(r), maxOutputTokens: r.maxOutputTokens, targetMax: chapter.targetChars?.[1] || 0,
                lifeAccuracyChars: (() => { try { const d = JSON.parse(r.domainRules); return d.lifeAccuracy ? JSON.stringify(d.lifeAccuracy).length : 0; } catch { return 0; } })() });
            }
            measure.push({ profile: profile.id, product: product.id, accuracy, chapters });
          }
          if (!accuracy) continue;
          // 품질: 체계 장마다 mock 본문 → 결함 심기 → validateChapter(교정 포함) → 남은 결함.
          const provider = new m.MockChapterProvider();
          for (const chapter of manifest) {
            const own = Q.lifeChapterSystem(chapter);
            if (!own && !(chapter.systems || []).length) continue;
            let body;
            try { body = await provider.generateChapter({ chapter, locale: "ko", analysis, previous: [] }); } catch (e) { rows.push({ profile: profile.id, question: q.id, product: product.id, chapter: chapter.id, error: `mock:${e.code || e.message}` }); continue; }
            const { clone, planted } = plantLife(body, chapter);
            let fixed, error = "";
            try { fixed = m.validateChapter(clone, { chapter, locale: "ko", analysis, previous: [] }); } catch (e) { error = e.code || e.message; }
            const after = fixed ? textOfBody(fixed) : "";
            const before = textOfBody(clone);
            const rowsFor = (() => { try { return buildTimingRows(Object.fromEntries((chapter.systems || []).filter((s) => contexts[s]).map((s) => [s, contexts[s]]))).rows; } catch { return []; } })();
            const allowance = Q.buildTimingAllowance({ rows: rowsFor, now: new Date(`${ASOF}T00:00:00+09:00`), question: q.text });
            let residualTiming = 0, residualForeign = 0;
            for (const sentence of after.split(/(?<=[.!?。])\s+/)) {
              if (Q.timingDefect(sentence, allowance, { tarot: own === "tarot" })) residualTiming += 1;
              if (own && Q.foreignEvidenceTerm(sentence, [own])) residualForeign += 1;
            }
            rows.push({ profile: profile.id, question: q.id, product: product.id, chapter: chapter.id, own, accuracy: Boolean(chapter.accuracyVersion), error,
              empty: fixed ? !after.trim() : null, planted: planted.length,
              left: fixed ? Object.fromEntries(planted.map(([k, t]) => [k, after.includes(t)])) : null,
              dupLeft: fixed ? (after.match(new RegExp(PLANTED.dup.slice(0, 12), "g")) || []).length : null,
              removedChars: fixed ? before.length - after.length : null, beforeChars: before.length, residualTiming, residualForeign });
          }
        }
      }
      process.stdout.write(".");
    }
  }
  process.stdout.write("\n");
  return { measure, rows, ziwei };
}

const started = Date.now();
if (PART === "all" || PART === "fusion") report.fusion = await fusionPart();
if (PART === "all" || PART === "life") report.life = await lifePart();
report.elapsedMs = Date.now() - started;

// 요약(표 작성용)
const summary = {};
if (report.fusion) {
  const b = report.fusion.books.filter((x) => !x.skipped && !x.error);
  const by = (planted) => b.filter((x) => x.planted === planted);
  for (const planted of [false, true]) {
    const list = by(planted);
    summary[`fusion.${planted ? "planted" : "clean"}`] = {
      books: list.length, deliverable: list.filter((x) => x.deliverable).length, council: list.filter((x) => x.council).length,
      residual: list.reduce((a, x) => ({ foreign: a.foreign + x.residual.foreign, timing: a.timing + x.residual.timing, tarotDate: a.tarotDate + x.residual.tarotDate, nyang: a.nyang + x.residual.nyang }), { foreign: 0, timing: 0, tarotDate: 0, nyang: 0 }),
      plantedLeft: planted ? Object.fromEntries(["foreign", "futureFar", "futureInSpan", "tarotDate"].map((k) => [k, list.filter((x) => x.plantedLeft[k]).length]).concat([["nyangTotal", list.reduce((a, x) => a + x.plantedLeft.nyang, 0)]])) : null,
      splitMatch: list.filter((x) => x.splitMatch).length, withContested: list.filter((x) => x.matrixContested.length).length,
      zones: list.filter((x) => x.zones).length, zonesInPrompt: list.filter((x) => x.zonesInPrompt).length,
      coverage: list.reduce((a, x) => [a[0] + x.coverage.found, a[1] + x.coverage.expected], [0, 0]),
      voiceDriftBooks: list.filter((x) => x.voiceDrift.length).length, voiceDriftSample: [...new Set(list.flatMap((x) => x.voiceDrift))].slice(0, 8),
      empty: list.filter((x) => x.empty.length).length,
      dupRate: (() => { const s = list.reduce((a, x) => [a[0] + x.dup.duplicates, a[1] + x.dup.sentences], [0, 0]); return `${s[0]}/${s[1]}`; })(),
      plantedDupLeftAvg: list.length ? list.reduce((a, x) => a + x.dup.plantedDupLeft, 0) / list.length : 0,
      thinFirst: list.filter((x) => x.thinFirst).length, thinFinal: list.filter((x) => x.thinFinal).length,
      repairs: Object.entries(list.flatMap((x) => x.repairs).reduce((a, r) => (a[r] = (a[r] || 0) + 1, a), {})),
      firstIssues: Object.entries(list.flatMap((x) => Object.entries(x.firstIssues).flatMap(([g, codes]) => codes.map((c) => `${g}:${c}`))).reduce((a, r) => (a[r] = (a[r] || 0) + 1, a), {})),
    };
  }
}
if (report.life) {
  const r = report.life.rows.filter((x) => !x.skipped);
  const ok = r.filter((x) => !x.error);
  summary.life = {
    chapters: r.length, errors: Object.entries(r.filter((x) => x.error).reduce((a, x) => (a[x.error] = (a[x.error] || 0) + 1, a), {})),
    systemChapters: ok.filter((x) => x.own).length, empty: ok.filter((x) => x.empty).length,
    planted: ok.reduce((a, x) => { for (const k of Object.keys(x.left || {})) a[k] = (a[k] || 0) + 1; return a; }, {}),
    survived: ok.reduce((a, x) => { for (const [k, v] of Object.entries(x.left || {})) a[k] = (a[k] || 0) + (v ? 1 : 0); return a; }, {}),
    survivedByOwn: ok.reduce((a, x) => { for (const [k, v] of Object.entries(x.left || {})) if (v) { const key = `${x.own}:${k}`; a[key] = (a[key] || 0) + 1; } return a; }, {}),
    dupLeft: ok.reduce((a, x) => a + (x.dupLeft || 0), 0), dupPlanted: ok.length * 2,
    residualTiming: ok.reduce((a, x) => a + x.residualTiming, 0), residualForeign: ok.reduce((a, x) => a + x.residualForeign, 0),
    removedOverBudget: ok.filter((x) => x.removedChars > x.beforeChars * 0.1 + 1).length,
    byOwn: Object.fromEntries(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot", "cross"].map((s) => {
      const list = ok.filter((x) => (x.own || "cross") === s);
      return [s, { n: list.length, residualTiming: list.reduce((a, x) => a + x.residualTiming, 0), residualForeign: list.reduce((a, x) => a + x.residualForeign, 0), dupLeft: list.reduce((a, x) => a + (x.dupLeft || 0), 0) }];
    })),
  };
}
report.summary = summary;
if (OUT) await writeFile(OUT, JSON.stringify(report, null, 1));
console.log(JSON.stringify(summary, null, 1));
console.log(`elapsed ${(report.elapsedMs / 1000).toFixed(1)}s`);
