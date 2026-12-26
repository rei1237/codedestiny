/** @jest-environment node */
// 컨셉 상담 공통 프롬프트 조립기 — 금지 규칙 문구, 장별 근거 추림, unknown 전달. LLM 을 부르지 않는다.
import {
  buildConceptChapterTask, buildConceptFollowupPrompt, buildConceptSystemPrompt,
  conceptChapterEvidence, conceptPersona, conceptVoiceNote,
} from "../../worker/lib/concept-consult/prompt.js";
import { HANBI_PERSONA_KO, MUSUNG_PERSONA_KO } from "../../worker/lib/expert-character-persona-text.js";

const product = {
  id: "fake-charm", brand: "ggulggul", master: "hanbi", engines: ["saju"], tier: "bite",
  chapters: [
    { id: "first", titleKey: "t1", purpose: "첫인상에서 풍기는 분위기", evidence: ["dayMaster", "elementBalance"] },
    { id: "tails", titleKey: "t2", purpose: "주 유형과 부 유형", evidence: ["tailType", "dohwa", "peakMonths"] },
    { id: "blind", titleKey: "t3", purpose: "내가 모르는 매력", evidence: ["dohwa", "dayMaster"] },
    { id: "todo", titleKey: "t4", purpose: "오늘부터 할 일", evidence: ["elementBalance", "tailType"] },
  ],
};
const evidence = {
  schema: "concept-evidence-v1", product: "fake-charm", inputDigest: "in-1", engineDigest: "en-1",
  facts: [
    { id: "dayMaster", label: "일간", value: "갑목", plain: "곧게 뻗는 나무", source: "saju.pillars.day.stem" },
    { id: "elementBalance", label: "오행 균형", value: "목 3 · 화 1", plain: "나무 기운이 많다", source: "saju.elements" },
    { id: "dohwa", label: "도화", value: "월지 1", plain: "사람을 끄는 자리", source: "saju.shinsal" },
  ],
  derived: [{ id: "tailType", rule: "fakeTail@1", value: { main: "달빛 꼬리", sub: "바람 꼬리" }, from: ["dohwa"] }],
  timing: [{ id: "peakMonths", value: ["2027-03", "2027-08"], from: ["luckCycle"] }],
  unknown: ["birthTime"],
  lifeHistory: null,
};

describe("buildConceptSystemPrompt", () => {
  test("공통 규칙과 금지 문구를 7절 그대로 담는다", () => {
    const prompt = buildConceptSystemPrompt({ product, masterName: "서한비" });
    expect(prompt.startsWith("당신은 「서한비」입니다. 아래 [근거 묶음]만 보고 한 사람에게 직접 상담합니다.")).toBe(true);
    expect(prompt).toContain("1. 근거 묶음에 없는 사실을 만들지 않습니다. 날짜·별·살·숫자는 근거 묶음의 값만 씁니다.");
    expect(prompt).toContain("unknown 에 적힌 항목(예: 태어난 시간)에 기대는 말은 하지 않습니다.");
    expect(prompt).toContain("7. derived 의 값(예: 유형)은 이미 정해진 결과입니다. 바꾸거나 다른 유형을 제안하지 않습니다.");
    expect(prompt).toContain('- 불행을 단정하는 예언("반드시 헤어진다", "크게 다친다").');
    expect(prompt).toContain('- "참고용입니다", "정확하지 않을 수 있습니다" 같은 면책·유보 문장, 글자 수 언급.');
    expect(prompt).toContain("- 운명이 정해져 바꿀 수 없다는 말. 흐름을 말하고 선택은 사람에게 둡니다.");
    expect(prompt.indexOf("[지킬 것]")).toBeLessThan(prompt.indexOf("[하지 않는 것]"));
    expect(prompt.indexOf("[하지 않는 것]")).toBeLessThan(prompt.indexOf("[말투]"));
  });

  test("장마다 결론을 먼저 말하고, 두 사람 상담에만 안전 문장을 넣는다", () => {
    const alone = buildConceptSystemPrompt({ product, masterName: "서한비" });
    expect(alone).toContain("3. 첫 두 문장 안에 이 장 질문의 답을 분명하게 말합니다.");
    expect(alone).toContain("양다리 답은 쓰지 않습니다.");
    expect(alone).not.toContain("[두 사람 상담에서 지킬 것]");
    const pair = buildConceptSystemPrompt({ product: { ...product, inputs: ["me", "partner"] }, masterName: "서한비" });
    const rules = pair.slice(pair.indexOf("[두 사람 상담에서 지킬 것]"), pair.indexOf("[말투]"));
    expect(rules).toContain("폭력·협박·통제·스토킹이 보이는 관계에서는");
    expect(rules).toContain("질문자의 안전을 지키는 행동을 먼저 말합니다.");
  });

  test("말투에는 레포 페르소나 원문과 그 마스터의 보충 한 줄만 붙는다", () => {
    const prompt = buildConceptSystemPrompt({ product, masterName: "서한비" });
    const tone = prompt.slice(prompt.indexOf("[말투]"));
    expect(tone).toContain(HANBI_PERSONA_KO);
    expect(tone).toContain("보충: 서한비는 여유 있고 지혜로운 연애 고수로.");
    expect(tone).not.toContain("윤달은");
    expect(tone).not.toContain("무성은");
  });

  test("분량·JSON 출력 지시는 넣지 않는다(서술 엔진 몫)", () => {
    const prompt = buildConceptSystemPrompt({ product, masterName: "서한비" });
    expect(prompt).not.toMatch(/최소\s*\d+자|JSON \{"body"/);
  });
});

describe("conceptPersona", () => {
  test("레포 원문을 그대로 돌려주고, 가져올 수 없는 마스터는 빈 문자열이다", () => {
    expect(conceptPersona("musung")).toBe(MUSUNG_PERSONA_KO);
    expect(conceptPersona("hanbi")).toBe(HANBI_PERSONA_KO);
    expect(conceptPersona("neo")).toBe("");
    expect(conceptPersona("yeongnyangi")).toBe("");
    expect(conceptPersona("nobody")).toBe("");
    expect(conceptVoiceNote("musung")).toContain("친밀감·외모 표현 없이");
    expect(conceptVoiceNote("yeongnyangi")).toBe("");
  });

  test("호출자가 넘긴 persona 가 기본 원문을 대신한다(네오)", () => {
    const prompt = buildConceptSystemPrompt({ product: { ...product, master: "neo" }, masterName: "네오", persona: "네오 원문 자리" });
    const tone = prompt.slice(prompt.indexOf("[말투]"));
    expect(tone).toBe("[말투]\n네오 원문 자리\n보충: 네오는 사실을 돌려 말하지 않되 잘되길 바라는 마음이 보이게, 본문은 존댓말로.");
  });
});

describe("buildConceptChapterTask", () => {
  const taskFor = (index) => buildConceptChapterTask({
    product, chapter: product.chapters[index], chapterTitle: "내 꼬리는 어떤 모양일까?", budget: { minChars: 640 }, evidence,
  });
  const bundleOf = (task) => JSON.parse(task.slice(task.indexOf("[근거 묶음]\n") + "[근거 묶음]\n".length));

  test("그 장의 근거 id 에 해당하는 facts·derived·timing 만 추린다", () => {
    const task = taskFor(1);
    expect(task).toContain("[이번 장]\n질문(제목): 내 꼬리는 어떤 모양일까?\n이 장의 목적: 주 유형과 부 유형\n이 장의 근거: tailType, dohwa, peakMonths");
    const bundle = bundleOf(task);
    expect(bundle.facts.map((row) => row.id)).toEqual(["dohwa"]);
    expect(bundle.derived.map((row) => row.id)).toEqual(["tailType"]);
    expect(bundle.timing.map((row) => row.id)).toEqual(["peakMonths"]);
    expect(task).not.toContain("갑목");
    expect(bundleOf(taskFor(0)).derived).toEqual([]);
  });

  test("unknown 과 lifeHistory 는 장과 무관하게 그대로 전한다", () => {
    const bundle = bundleOf(taskFor(0));
    expect(bundle.unknown).toEqual(["birthTime"]);
    expect(bundle.lifeHistory).toBeNull();
    const withHistory = conceptChapterEvidence({ ...evidence, lifeHistory: { good: [2019] } }, product.chapters[0]);
    expect(withHistory.lifeHistory).toEqual({ good: [2019] });
  });

  test("분량 줄을 넣지 않는다 — 서술 엔진의 minChars 안내와 겹치지 않게", () => {
    const task = taskFor(0);
    expect(task).not.toMatch(/분량|\d+자|640/);
    expect(task).not.toContain("JSON {\"body\"");
  });
});

describe("buildConceptFollowupPrompt", () => {
  test("후속 지시 문구·근거 묶음·요약·질문을 담고 질문은 1200자로 자른다", () => {
    const prompt = buildConceptFollowupPrompt({
      product, masterName: "서한비", evidence, summary: "첫인상은 곧은 나무 같다는 이야기를 했다.", question: `  올해 언제가\n좋을까요? ${"가".repeat(1500)}`,
    });
    expect(prompt).toContain("아래 질문에 [근거 묶음]과 [이미 한 상담 요약] 범위에서 답합니다.");
    expect(prompt).toContain('근거로 답할 수 없는 부분은 "이 상담이 본 근거로는 여기까지 보입니다"라고 한 문장으로 말한 뒤, 근거로 볼 수 있는 쪽을 이어서 답합니다.');
    expect(prompt).toContain("새 계산·새 유형·새 날짜를 만들지 않습니다. 4~6문단.");
    expect(prompt).toContain("[지킬 것]");
    expect(prompt).toContain("[이미 한 상담 요약]\n첫인상은 곧은 나무 같다는 이야기를 했다.");
    expect(prompt).toContain('"unknown":["birthTime"]');
    const asked = /\n질문: ([^\n]*)/.exec(prompt)[1];
    expect(asked.startsWith("올해 언제가 좋을까요? 가")).toBe(true);
    expect(asked).toHaveLength(1200);
  });
});
