import { FUSION_PREMIUM_VERSION, FUSION_PREMIUM_V2, FUSION_PREMIUM_TARGETS_V2 as FUSION_PREMIUM_TARGETS, FUSION_DOMAIN_CHAPTERS, FUSION_DEPTH_CHAPTERS, normalizeFusionSubchapters } from "@/lib/fusion-premium-report";
import type { DevPreviewState } from "@/lib/dev-preview/core";

/**
 * 초융합 운세 결과 화면 프리뷰 픽스처.
 *
 * 이 화면은 결과가 있어야 차례 레일(FusionResultRail)·모바일 도크(FusionResultDock)가 그려지는데,
 * 결과를 얻으려면 Gemini 실호출 + 결제를 타야 한다. 레이아웃을 눈으로 확인하려고 매번 그 값을
 * 치를 수는 없어서 다른 8개 결과 화면과 같은 방식(lib/dev-preview)으로 픽스처를 둔다.
 *
 * 🔴 **본문은 프로그램으로 채운다** — 실호출 원문(5만자대)이나 mock 전량 스냅샷을 그대로 박으면
 *    그 덩어리가 프로덕션 번들에 그대로 실린다(픽스처는 정적 임포트다). 레일·도크가 재는 것은
 *    문장의 내용이 아니라 항목 수·글자 수·스크롤 높이라 회전 문단으로 충분하다.
 */

const SENTENCES = [
  "여섯 체계가 같은 곳을 가리킬 때는 설명이 길어질 필요가 없지만, 갈라질 때는 그 간격 자체가 정보가 됩니다.",
  "지금의 흐름은 새로 벌이는 쪽보다 이미 벌여 둔 것을 정리해 형태를 만드는 쪽에 더 힘이 실립니다.",
  "결정을 미루는 습관은 위험을 줄이는 것처럼 보이지만 실제로는 선택지를 하나씩 지우는 방식으로 작동합니다.",
  "관계에서 생기는 마찰은 대개 사건 자체가 아니라 사건을 설명하는 속도의 차이에서 옵니다.",
  "돈의 흐름은 수입의 크기보다 들어오고 나가는 리듬이 일정한지에 더 크게 좌우되는 시기입니다.",
  "몸이 보내는 신호를 뒤로 미루면 판단의 품질이 먼저 떨어지고, 그다음에 관계가 흔들립니다.",
  "한 번에 큰 폭으로 바꾸려는 시도보다 같은 방향으로 여러 번 반복하는 쪽이 이 시기의 성질에 맞습니다.",
  "확신이 서지 않을 때는 결론을 앞당기지 말고 되돌릴 수 있는 크기로 잘라 먼저 시험해 보는 편이 낫습니다.",
  "주변의 조언이 엇갈린다면 누가 옳은지를 따지기보다 각자가 어떤 위험을 보고 있는지를 물어보세요.",
  "당신이 잘하는 방식은 이미 증명돼 있으므로, 새 방법을 배우기보다 쓰던 방법을 더 자주 쓰는 것이 빠릅니다.",
  "기록으로 남기지 않은 판단은 다음 달이면 감정으로 기억되고, 감정으로 기억된 판단은 반복됩니다.",
  "지금 눈에 띄는 기회는 규모보다 되돌릴 수 있는지를 기준으로 골라야 뒤늦은 후회가 생기지 않습니다.",
];

/** seed 로 문장 순서를 돌려 섹션마다 다른 본문을 만든다 — 같은 순서가 반복되면 실제 화면의 스크롤 감각이 안 나온다. */
function body(seed: number, targetChars: number): string {
  const paragraphs: string[] = [];
  let sentences: string[] = [];
  let total = 0;
  for (let index = 0; total < targetChars; index += 1) {
    const sentence = SENTENCES[(seed + index) % SENTENCES.length];
    sentences.push(sentence);
    total += sentence.length + 1;
    if (sentences.length === 4) {
      paragraphs.push(sentences.join(" "));
      sentences = [];
    }
  }
  if (sentences.length) paragraphs.push(sentences.join(" "));
  return paragraphs.join("\n\n");
}

type PreviewSectionKey = "sajuSection" | "ziweiSection" | "vedicSection" | "sukuyoSection" | "astrologySection" | "tarotSection" | "integratedReading";
const SECTION_TITLES: [PreviewSectionKey, string, number][] = [
  ["sajuSection", "사주 — 타고난 결과 지금의 계절", 0],
  ["ziweiSection", "자미두수 — 자리와 역할", 2],
  ["vedicSection", "베다점 — 무의식의 리듬", 4],
  ["sukuyoSection", "숙요점 — 관계의 온도", 6],
  ["astrologySection", "점성술 — 시기의 지도", 8],
  ["tarotSection", "타로 — 지금 이 장면", 10],
  ["integratedReading", "여섯 갈래가 만나는 지점", 1],
];

function section(title: string, seed: number, chars: number) {
  return {
    title,
    content: body(seed, chars),
    keyPoints: [
      "지금은 새로 벌이기보다 벌여 둔 것을 형태로 만드는 시기입니다.",
      "결정을 미루는 것도 선택이며, 이 시기에는 비용이 더 큽니다.",
      "되돌릴 수 있는 크기로 잘라 먼저 시험해 보세요.",
    ],
  };
}

const SYSTEM_SCORES = [
  { key: "saju" as const, label: "사주", score: 82, note: "일간이 힘을 받는 구간" },
  { key: "ziwei" as const, label: "자미두수", score: 74, note: "관록궁 중심의 흐름" },
  { key: "vedic" as const, label: "베다점", score: 68, note: "다샤 전환기" },
  { key: "sukuyo" as const, label: "숙요점", score: 71, note: "관계 축의 재정렬" },
  { key: "astrology" as const, label: "점성술", score: 79, note: "6하우스 강조" },
  { key: "tarot" as const, label: "타로", score: 65, note: "속도 조절 신호" },
];

const MONTH_NOTES = ["정리", "준비", "시험", "확장", "조정", "수확", "휴지", "재정비", "추진", "점검", "마무리", "설계"];

function buildStageOne() {
  const sections = Object.fromEntries(SECTION_TITLES.map(([key, title, seed]) => [key, section(title, seed, key === "integratedReading" ? 4600 : 4200)])) as Record<PreviewSectionKey, ReturnType<typeof section>>;
  return {
    ...sections,
    title: "여섯 체계가 함께 본 당신의 올해",
    openingMessage: body(3, 420),
    visualization: {
      systemScores: SYSTEM_SCORES,
      monthlyTimeline: MONTH_NOTES.map((note, index) => ({
        label: `${index + 1}월`,
        intensity: 40 + ((index * 13) % 55),
        note: `${note}에 무게가 실리는 달입니다.`,
      })),
      crossChecks: {
        aligned: [
          { theme: "일과 성취", systems: ["사주", "자미두수", "점성술"], meaning: "세 체계가 같은 시기에 성과를 가리킵니다." },
          { theme: "건강 리듬", systems: ["베다점", "점성술"], meaning: "회복에 쓰는 시간이 곧 성과의 재료가 됩니다." },
        ],
        divergent: [
          { theme: "관계의 속도", systems: ["숙요점", "타로"], meaning: "한쪽은 진전을, 한쪽은 속도 조절을 말합니다." },
          { theme: "재물의 확장", systems: ["사주", "타로"], meaning: "확장 시점에 대한 판단이 갈립니다." },
        ],
      },
    },
    closingMessage: body(7, 900),
  };
}

function buildStageTwo() {
  return {
    executiveSummary: body(5, 1600),
    timingAndAction: {
      title: "언제 무엇을 할까",
      content: body(9, 3000),
      luckyActions: ["주 1회 판단을 기록으로 남기기", "되돌릴 수 있는 크기로 먼저 시험하기", "조언이 갈릴 때 각자의 위험을 물어보기"],
      cautionPatterns: ["결정을 미루며 선택지를 지우는 것", "한 번에 크게 바꾸려는 시도", "몸의 신호를 뒤로 미루는 습관"],
    },
    finalVerdict: {
      headline: "지금은 넓히는 때가 아니라, 벌여 둔 것을 형태로 만드는 때입니다.",
      confidence: 78,
      systemVerdicts: [
        { key: "saju" as const, label: "사주", stance: "agree" as const, note: "일간이 힘을 받아 실행에 유리한 구간입니다." },
        { key: "ziwei" as const, label: "자미두수", stance: "agree" as const, note: "관록궁 중심이라 성과가 밖으로 드러납니다." },
        { key: "vedic" as const, label: "베다점", stance: "conditional" as const, note: "회복 리듬을 지킨다는 조건에서 동의합니다." },
        { key: "sukuyo" as const, label: "숙요점", stance: "conditional" as const, note: "관계의 속도를 맞출 때만 무리가 없습니다." },
        { key: "astrology" as const, label: "점성술", stance: "agree" as const, note: "정리와 점검에 무게가 실린 시기입니다." },
        { key: "tarot" as const, label: "타로", stance: "caution" as const, note: "확장 시점을 앞당기지 말라고 말합니다." },
      ],
      rationale: body(11, 1500),
      doNow: ["이번 주 안에 벌여 둔 것 중 하나를 끝까지 닫기", "판단을 남길 기록 자리를 하나 정하기", "가장 미뤄 둔 대화를 먼저 꺼내기"],
      avoid: ["규모부터 키우는 결정", "몸의 신호를 미루는 일정"],
    },
    shareText: "여섯 체계가 함께 본 결론 — 지금은 넓히기보다 형태를 만드는 시기.",
  };
}

// `?preview=success&council=v3` — 초융합 v3 마스터 회의(result.council·councilEvidence)가 붙은 결과.
// 서버 근거층(lib/fusion-council/*.mjs)은 워커 계약을 끌어오므로 손으로 쓴 작은 예시를 둔다.
function previewWantsCouncil() {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("council") === "v3";
}
export function buildCouncilPreview() {
  const cells = (agree: string[], conflict: string[] = [], neutral: string[] = []) => Object.fromEntries(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"].map((system) => [system, agree.includes(system) ? "agree" : conflict.includes(system) ? "conflict" : neutral.includes(system) ? "neutral" : "none"]));
  return {
    council: {
      version: "fusion-council.v3",
      turns: [
        { speaker: "neo", domain: "work", line: "사주에서는 2027년 세운이 일의 자리를 흔듭니다. 당신이 옮길 생각이라면 그 해 봄 전에 비교표를 끝내 두는 편이 맞습니다.", evidenceIds: ["o0"] },
        { speaker: "yun", domain: "work", line: "베다의 다샤도 같은 쪽입니다. 2027년 3월부터 일의 집 주인이 바뀌니, 네오의 시기와 겹칩니다. 다만 서양 점성 트랜짓은 이번 계산에 넣지 않았습니다.", evidenceIds: ["o1"] },
        { speaker: "musung", domain: "relationship", line: "자미두수 대한은 관계 쪽에서 오히려 머무르라고 합니다. 일을 옮기는 해에 가까운 사람과의 약속이 먼저 흔들릴 수 있습니다.", evidenceIds: ["o2"] },
        { speaker: "yeoni", domain: "psychology", line: "카드는 선택보다 마음의 속도를 먼저 봅니다. 지금은 결정을 미루는 게 아니라 확인을 하나씩 쌓는 단계예요.", evidenceIds: ["o3"] },
        { speaker: "chair", line: "일의 시기는 사주와 베다가 2027년 봄으로 모였습니다. 관계는 자미두수가 반대 입장이라 갈림으로 남깁니다. 숙요와 타로는 시기 계산이 없어 시기 비교에서 뺐습니다.", evidenceIds: [] },
      ],
      consensus: "일을 옮긴다면 2027년 봄이 가장 많은 체계가 함께 가리키는 때입니다. 그 전까지는 조건을 적고 비교하는 준비가 먼저입니다.",
      split: [{ domain: "relationship", summary: "자미두수는 같은 시기에 관계를 지키라고 하고, 사주는 관계 변화를 크게 보지 않습니다.", criterion: "가까운 사람과의 약속을 옮기는 시기와 겹치는지 먼저 확인합니다." }],
    },
    councilEvidence: {
      version: 1,
      matrix: { domains: {
        timing: { status: "resolved", conclusion: "2027년 봄", cells: cells(["saju", "vedic"], [], ["ziwei"]) },
        relationship: { status: "split", conclusion: null, splitReason: "자미두수와 사주가 반대", cells: cells(["saju"], ["ziwei"], ["tarot"]) },
        psychology: { status: "single", conclusion: "확인을 쌓는 단계", cells: cells(["tarot"]) },
        work: { status: "resolved", conclusion: "옮길 준비", cells: cells(["saju", "vedic", "ziwei"], [], ["sukuyo"]) },
        money: { status: "unstated", conclusion: null, cells: cells([], [], ["saju"]) },
        health: { status: "none", conclusion: null, cells: cells([]) },
      } },
      zones: [
        { kind: "동조", domain: "work", start: "2027-03", end: "2027-09", systems: ["saju", "vedic"] },
        { kind: "엇갈림", domain: "relationship", start: "2026", end: "2027", systems: ["saju", "ziwei"] },
      ],
      timingStatus: { saju: "ok", ziwei: "ok", vedic: "ok", sukuyo: "해당 계산 없음", astrology: "해당 계산 없음", tarot: "해당 계산 없음" },
      timingRows: [
        { id: "saju:daeun:3", system: "saju", kind: "대운", label: "임오 대운", start: "2024", end: "2033" },
        { id: "saju:seun:2027", system: "saju", kind: "세운", label: "2027년 정미 세운", start: "2027", end: "2027" },
        { id: "ziwei:daehan:34", system: "ziwei", kind: "대한", label: "관록궁 대한", start: "2025", end: "2034", precision: "year", startAge: 34, endAge: 43 },
        { id: "vedic:maha:2", system: "vedic", kind: "마하다샤", label: "토성 마하다샤", start: "2019-06", end: "2038-06" },
        { id: "vedic:antar:current", system: "vedic", kind: "안타르다샤", label: "수성 안타르다샤", start: "2027-03", end: "2029-11", approximate: true },
      ],
    },
  };
}
export function buildFusionPreviewResult(state: DevPreviewState, council = previewWantsCouncil()) {
  if (state === "failed") return { ok: false as const, reason: "LLM_ERROR" };
  const first = buildStageOne();
  if (state === "legacy") return { ok: true as const, stageTwoPending: false, result: { ...first, ...buildStageTwo() } };
  for (const [key, , seed] of SECTION_TITLES) {
    const item = first[key];
    if (!item?.content) continue;
    Object.assign(item, normalizeFusionSubchapters({ ...item, content: body(seed, FUSION_PREMIUM_TARGETS[key]), subchapters: ["내가 일을 선택하는 방식", "강점이 부담으로 바뀌는 순간", "남을 때와 옮길 때의 조건", "지금 확인할 작은 행동"].map((title, index) => ({title, start:0, end:0, questionIds:[`q${index % 3 + 1}`],evidenceKeys:[],artKey:key.replace("Section", "")})) }));
  }
  const expert = {
    reportVersion: FUSION_PREMIUM_VERSION,
    consultationPlan: { version: FUSION_PREMIUM_VERSION, question: "이직할까요, 지금 자리에서 조금 더 준비할까요?", questions: [{id:"q1",title:"내 성향과 지금 역할은 어떻게 맞물리나요?"},{id:"q2",title:"남을 때와 옮길 때 무엇을 비교해야 하나요?"},{id:"q3",title:"이번 주에 무엇부터 확인할까요?"}] },
    expertMeta: { version: "fusion-expert.v2", locale: "ko", identity: "local-preview", calculatedAt: "2026-09-09T00:00:00.000Z", pendingStage: 2 as const, complete: state !== "truncated" },
    tarotCards: ["major_fool", "major_magician", "major_high_priestess", "major_empress", "major_emperor", "major_lovers"].map((cardId, i) => ({ cardId, name: ["바보", "마법사", "여사제", "여황제", "황제", "연인"][i], orientation: i % 2 ? "reversed" : "upright", positionKey: ["current", "inner", "obstacle", "external", "choice", "action"][i], meaningSummary: "개발 전용 카드 공개 예시" })),
    evidenceCrossCheck: { aligned: [], divergent: [{ domain: "psychology" as const, period: "current", systems: ["saju", "tarot"] as const, preferredSystems: ["tarot"] as const, positions: [{ system: "saju", summary: "실행을 준비하는 흐름입니다.", evidenceKeys: ["saju.expertEvidence.majorLuck"] }, { system: "tarot", summary: "선택하기 전에 마음의 속도를 돌아봅니다.", evidenceKeys: ["tarot.cards.0.name"] }] }] },
  };
  if (state === "truncated") return { ok: true as const, stageTwoPending: true, result: { ...first, ...expert } };
  const second = buildStageTwo();
  second.executiveSummary = body(5, FUSION_PREMIUM_TARGETS.executiveSummary);
  second.finalVerdict.rationale = body(11, FUSION_PREMIUM_TARGETS.finalVerdict);
  second.timingAndAction = normalizeFusionSubchapters({ ...second.timingAndAction,
    content: body(9, FUSION_PREMIUM_TARGETS.timingAndAction),
    subchapters: ["지금 할 일", "확인할 조건", "멈추거나 바꿀 신호", "한 달 뒤 돌아볼 기록"].map((title, index) => ({ title, start: 0, end: 0, questionIds: [`q${index % 3 + 1}`], evidenceKeys: [], artKey: "action" })),
  });
  first.openingMessage = body(0, FUSION_PREMIUM_TARGETS.openingMessage);
  first.closingMessage = body(3, FUSION_PREMIUM_TARGETS.closingMessage);
  // v2 영역별 8장 — 마지막 장(인간관계)은 비워 "보강 중" 줄을 함께 확인한다.
  const domains = Object.fromEntries(FUSION_DOMAIN_CHAPTERS.slice(0, -1).map((chapter, index) => [chapter.key, normalizeFusionSubchapters({
    ...section(`${chapter.label} — 여섯 체계가 겹치는 자리`, 12 + index, chapter.target), content: body(12 + index, chapter.target),
    subchapters: ["타고난 결", "반복되는 장면", "시기와 조건", "지금 할 한 가지"].map((title, sub) => ({ title, start: 0, end: 0, questionIds: [`q${sub % 3 + 1}`], evidenceKeys: [], artKey: chapter.id })),
  })]));
  // v3 체계 심화 6장 — 회의와 함께만 붙는다(v2 미리보기는 그대로).
  const depth = council ? Object.fromEntries(FUSION_DEPTH_CHAPTERS.map((chapter, index) => [chapter.key, normalizeFusionSubchapters({
    ...section(chapter.label, 30 + index, chapter.target), content: body(30 + index, chapter.target),
    subchapters: ["계산이 가리키는 구조", "생활에서 반복되는 장면", "확인할 조건", "지금 해 볼 한 가지"].map((title, sub) => ({ title, start: 0, end: 0, questionIds: [`q${sub % 3 + 1}`], evidenceKeys: [], artKey: chapter.id })),
  })])) : {};
  return { ok: true as const, stageTwoPending: false, result: { ...first, ...second, ...expert, ...domains, ...depth, reportVersion: FUSION_PREMIUM_V2, ...(council ? buildCouncilPreview() : {}) } };
}
