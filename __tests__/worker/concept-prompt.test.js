/** @jest-environment node */
// 컨셉 상담 공통 프롬프트 조립기 — 금지 규칙 문구, 장별 근거 추림, unknown 전달. LLM 을 부르지 않는다.
import {
  buildConceptChapterTask, buildConceptFollowupPrompt, buildConceptSystemPrompt,
  conceptChapterEvidence, conceptChapterOutput, conceptExtendPrompt, conceptExtraCount, conceptParagraphCount, conceptPersona, conceptRepairNote, conceptResponseSchema, conceptVoiceNote,
  extendConceptDraft, isConceptActionChapter, isCutConceptResponse, joinConceptParagraphs,
} from "../../worker/lib/concept-consult/prompt.js";
import { HANBI_PERSONA_KO, MUSUNG_PERSONA_KO } from "../../worker/lib/expert-character-persona-text.js";

const product = {
  id: "fake-charm", brand: "ggulggul", master: "hanbi", engines: ["saju"], tier: "bite",
  chapters: [
    { id: "first", titleKey: "t1", purpose: "첫인상에서 풍기는 분위기", evidence: ["dayMaster", "elementBalance"] },
    { id: "tails", titleKey: "t2", purpose: "주 유형과 부 유형", evidence: ["charmTail", "dohwa", "peakMonths"] },
    { id: "blind", titleKey: "t3", purpose: "내가 모르는 매력", evidence: ["dohwa", "dayMaster"] },
    { id: "todo", titleKey: "t4", purpose: "오늘부터 할 일", evidence: ["elementBalance", "charmTail"] },
  ],
};
const evidence = {
  schema: "concept-evidence-v1", product: "fake-charm", inputDigest: "in-1", engineDigest: "en-1",
  facts: [
    { id: "dayMaster", label: "일간", value: "갑목", plain: "곧게 뻗는 나무", source: "saju.pillars.day.stem" },
    { id: "elementBalance", label: "오행 균형", value: "목 3 · 화 1", plain: "나무 기운이 많다", source: "saju.elements" },
    { id: "dohwa", label: "도화", value: "월지 1", plain: "사람을 끄는 자리", source: "saju.shinsal" },
  ],
  derived: [{ id: "charmTail", rule: "fakeTail@1", value: { main: "달빛 꼬리", sub: "바람 꼬리" }, from: ["dohwa"] }],
  timing: [{ id: "peakMonths", label: "월운", value: ["2027-03", "2027-08"], from: ["luckCycle"] }],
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
    expect(prompt).toContain('9. 질문과 목적에 적힌 "나"·"내"는 상담받는 사람을 가리킵니다. 본문에서는 "당신의 일", "당신이 거둔 성과"처럼 바꿔 부르고');
    expect(prompt).toContain("10. 근거는 문장 속에 풀어 씁니다.");
    expect(prompt).toContain("영어로 적힌 항목 이름은 본문에 쓰지 않습니다.");
    expect(prompt).toContain('연·월·일은 "2027년 3월"처럼 숫자로 씁니다.');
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

  test("서한비의 빚 비유는 한 사람 상담에서 막고, 두 사람 상담에서는 불어난다는 말만 막는다", () => {
    const system = (extra) => buildConceptSystemPrompt({ product: { ...product, ...extra }, masterName: "이름" });
    expect(system({})).toContain("빚·갚는 법·두 달집 비유는 쓰지 않습니다.");
    const pair = system({ inputs: ["me", "partner"] });
    expect(pair).toContain('"빚은 남겨 두면 불어나요"라는 문장은 쓰지 않습니다.');
    expect(pair).not.toContain("이 상담은 한 사람의 이야기입니다.");
    expect(system({ master: "musung" })).not.toContain("두 달집 비유는");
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

  test("그 장의 근거만 추리고, 코드용 id 대신 한국어 이름으로 넘긴다", () => {
    const task = taskFor(1);
    expect(task).toContain("[이번 장]\n질문(제목): 내 꼬리는 어떤 모양일까?\n이 장의 목적: 주 유형과 부 유형\n이 장의 근거: 도화, 꼬리 유형, 월운");
    const bundle = bundleOf(task);
    expect(bundle.facts).toEqual([{ label: "도화", value: "월지 1", plain: "사람을 끄는 자리" }]);
    expect(bundle.derived.map((row) => row.label)).toEqual(["꼬리 유형"]);
    expect(bundle.timing.map((row) => row.label)).toEqual(["월운"]);
    expect(task).not.toMatch(/charmTail|dohwa|peakMonths|luckCycle/);
    expect(task).not.toContain("갑목");
    expect(bundleOf(taskFor(0)).derived).toEqual([]);
  });

  test("두 사람 상담은 근거의 나를 당신으로 바꾸고, 판정이 없는 장에도 판정 방향을 알린다", () => {
    const chapters = [
      { id: "pull", purpose: "끌린 이유", evidence: ["pairDayMasters"] },
      { id: "verdict", purpose: "판독", evidence: ["reunionVerdict"] },
    ];
    const pair = {
      facts: [{ id: "pairDayMasters", label: "상대의 오행과 내 자리", value: "나 병화, 상대 임수", plain: "상대 수가 내 화를 누른다. 나에게 상대는 편관이나 나는 편재다." }],
      derived: [{ id: "reunionVerdict", value: { label: "놓아준다", line: "나부터 챙길 때" } }], timing: [],
    };
    const task = (index, inputs) => buildConceptChapterTask({ product: { inputs }, chapter: chapters[index], chapterTitle: "제목", evidence: pair });
    const first = task(0, ["me", "partner"]);
    expect(bundleOf(first).facts).toEqual([{ label: "상대의 오행과 당신의 자리", value: "당신 병화, 상대 임수", plain: "상대 수가 당신의 화를 누른다. 당신에게 상대는 편관이나 당신은 편재다." }]);
    expect(first).toContain("[이 상담의 판정] 놓아준다 — 당신부터 챙길 때\n이 장의 조언은 이 판정과 같은 방향으로 씁니다.");
    expect(task(1, ["me", "partner"])).not.toContain("[이 상담의 판정]");
    expect(task(0, ["me"])).not.toContain("[이 상담의 판정]");
  });

  test("동사 \"나는\"은 사람을 가리키는 말이 아니라 바꾸지 않는다", () => {
    const task = buildConceptChapterTask({ product: { inputs: ["me"] }, chapter: { id: "years", purpose: "성과", evidence: ["successWindows"] }, chapterTitle: "제목",
      evidence: { derived: [{ id: "successWindows", value: { summary: "성과가 나는 해: 2028년" } }] } });
    expect(bundleOf(task).derived).toEqual([{ label: "성과가 나는 해", value: { summary: "성과가 나는 해: 2028년" } }]);
  });

  test("오늘 날짜를 알려 이미 지난 때를 권하지 않게 하고, 투자 권유를 막는다", () => {
    const task = buildConceptChapterTask({ product, chapter: product.chapters[1], chapterTitle: "제목", evidence, today: "2026-12-10" });
    expect(task).toContain("오늘 날짜: 2026-12-10 (올해는 21일 남음 — 올해 이야기는 한 문장으로 줄이고 다가올 때를 중심으로). 할 일의 기한과 좋은 때는 오늘 이후에서만 고릅니다.\n\n[근거 묶음]");
    const last = buildConceptChapterTask({ product, chapter: product.chapters[1], chapterTitle: "제목", evidence, today: "2026-12-31" });
    expect(last).toContain("오늘 날짜: 2026-12-31 (다가올 해를 중심으로");
    expect(last).not.toMatch(/\d+일 남음/u);
    const early = buildConceptChapterTask({ product, chapter: product.chapters[1], chapterTitle: "제목", evidence, today: "2026-03-02" });
    expect(early).toContain("오늘 날짜: 2026-03-02. 할 일의 기한과");
    const rules = buildConceptSystemPrompt({ product, masterName: "서한비" });
    expect(rules).toContain("- 투자·매수·매도·대출을 권하는 말.");
    expect(rules).toContain("값에 해나 달이 여럿이면 앞의 몇 개만 고르지 않고 모두 말합니다.");
  });

  test("점수·밝기 괄호·지난 달은 말로 바꾸거나 빼고, 간지에 해와 달을 붙여 넘긴다", () => {
    const spread = "십성은 겁재 3.2, 편재 1.8, 정관 0.4, 정인 0 흐름으로 읽힙니다.";
    const raw = {
      facts: [
        { id: "tenGods", label: "십성 분포", value: spread, plain: spread },
        { id: "spouse", label: "배우자궁", value: "무곡(묘), 문창(함). 괄호 안은 별의 밝기(묘·왕·득·리·평·불·함)입니다." },
        { id: "dohwa", label: "도화", value: "월지(묘)" },
      ],
      derived: [],
      timing: [{ id: "months", label: "월운", value: [
        { month: "2026-11", pillar: "기해", past: true, score: 4 }, { month: "2027-02", pillar: "임인", past: false, score: 3 },
      ] }],
    };
    const chapter = { id: "x", purpose: "p", evidence: ["tenGods", "spouse", "dohwa", "months"] };
    const bundle = bundleOf(buildConceptChapterTask({ product, chapter, chapterTitle: "제목", evidence: raw }));
    expect(bundle.facts).toEqual([
      { label: "십성 분포", value: "가장 강함: 겁재 / 뚜렷함: 편재 / 약함: 정관 / 없음: 정인" },
      { label: "배우자궁", value: "힘이 강한 무곡, 힘이 약한 문창." },
      { label: "도화", value: "월지(묘)" },
    ]);
    expect(bundle.timing[0].value).toEqual([{ month: "2027년 2월", pillar: "임인월", past: false }]);
    expect(raw.timing[0].value).toHaveLength(2);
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

describe("근거를 읽는 순서", () => {
  test("강약·계절을 먼저 보라는 지시를 상담마다 싣고, 자체 규칙이 있는 풍수에는 싣지 않는다", () => {
    const system = (id) => buildConceptSystemPrompt({ product: { ...product, id }, masterName: "연이", persona: "말투" });
    expect(system(product.id)).toContain("[근거를 읽는 순서]");
    expect(system(product.id)).toContain("서로 다른 근거 두 개");
    expect(system("feng-shui")).not.toContain("[근거를 읽는 순서]");
  });
});

describe("장 분량과 출력 모양", () => {
  test("문단 수를 지시문과 응답 스키마에 같은 수로 건다", () => {
    expect([604, 972, 1263, 1872, 4000].map(conceptParagraphCount)).toEqual([6, 9, 12, 12, 12]);
    expect(conceptChapterOutput(900)).toContain("문단은 9개입니다");
    expect(conceptResponseSchema(conceptParagraphCount(900)).properties.body).toEqual({ type: "ARRAY", minItems: 9, items: { type: "STRING" } });
  });

  test("장이 정한 마지막 문단이 있으면 첫 생성과 보강이 그 말만 따른다", () => {
    const closing = "버릇이 나오기 직전의 신호 하나.";
    expect(conceptChapterOutput(900, { closing })).toContain(`- 마지막 문단: ${closing}`);
    expect(conceptChapterOutput(900, { closing })).not.toContain("오늘 할 행동 하나");
    expect(conceptExtendPrompt("초안", 2, { closing })).toContain("오늘 할 일·연습·숙제를 넣지 않습니다");
    expect(conceptExtendPrompt("초안", 2)).not.toContain("연습·숙제");
    expect(conceptChapterOutput(900, { closing: "" })).toBe(conceptChapterOutput(900));
  });

  test("판정도 promptFields 로 그 장이 쓸 칸만 넘긴다", () => {
    const chapter = { ...product.chapters[1], promptFields: { charmTail: ["main"] } };
    const task = buildConceptChapterTask({ product, chapter, chapterTitle: "제목", budget: { targetChars: 700, minChars: 500 }, evidence, today: "2027-01-01" });
    const text = JSON.stringify(task);
    expect(text).toContain("달빛 꼬리");
    expect(text).not.toContain("바람 꼬리");
  });

  test("할 일 세 가지 장은 문단 계획과 보강에서 네 번째 할 일을 막는다", () => {
    const chapter = { purpose: "할 일 세 가지와 기한" };
    expect(isConceptActionChapter(chapter)).toBe(true);
    expect(isConceptActionChapter(product.chapters[0])).toBe(false);
    expect(conceptChapterOutput(900, { actions: true })).toContain("네 번째 할 일은 만들지 않습니다.");
    expect(conceptChapterOutput(900)).not.toContain("네 번째 할 일");
    expect(conceptChapterOutput(604, { actions: true })).toContain("문단은 6개입니다");
    expect(conceptParagraphCount(604, { actions: true })).toBe(6);
    expect(conceptExtendPrompt("초안", 2, { actions: true })).toContain("새 할 일을 더하지 않고");
  });

  test("보강 지시는 걸린 까닭마다 할 일을 말한다", () => {
    const note = conceptRepairNote("짧은 초안", [{ kind: "length", detail: "379/777" }, { kind: "contradiction", detail: "dayMaster: 일간 을목" }]);
    expect(note).toContain("[저장된 초안 보완]\n짧은 초안");
    expect(note).toContain("초안이 짧습니다.");
    expect(note).toContain("(dayMaster: 일간 을목)");
    expect(note).not.toMatch(/379|777|두 개 이상 이름으로/);
  });

  test("분량만 모자란 초안에는 새 문단만 받아 마지막 문단 앞에 끼운다", () => {
    expect([-50, 300, 700, 5000].map(conceptExtraCount)).toEqual([2, 3, 7, 8]);
    const prompt = conceptExtendPrompt("답.\n\n행동.", 3);
    expect(prompt).toContain("[이미 쓴 본문]\n답.\n\n행동.");
    expect(prompt).toContain("새 문단만 3개 씁니다.");
    expect(extendConceptDraft("답.\n\n장면 하나.\n\n행동.", "장면  하나.\n\n장면 둘.\n\n장면 셋.\n\n장면 둘.")).toBe("답.\n\n장면 하나.\n\n장면 둘.\n\n장면 셋.\n\n행동.");
  });

  test("잘린 응답과 쉼표만 되풀이한 문단을 알아본다", () => {
    const looped = '{"body":["첫 문단.",",",",",",';
    expect(isCutConceptResponse(looped)).toBe(true);
    expect(JSON.parse(joinConceptParagraphs(looped)).body).toBe("첫 문단.");
    expect(isCutConceptResponse('{"body":["첫 문단."]}')).toBe(false);
    expect(isCutConceptResponse("그냥 글")).toBe(false);
  });

  test("문단 배열은 이어 붙이고, 잘린 응답은 끝난 문단까지 살리고, 문자열 본문은 그대로 둔다", () => {
    expect(JSON.parse(joinConceptParagraphs('{"body":["첫 문단.","둘째\n문단."," "]}')).body).toBe("첫 문단.\n\n둘째\n문단.");
    expect(JSON.parse(joinConceptParagraphs('{"body":["첫 문단.","둘째 문단이 잘')).body).toBe("첫 문단.");
    expect(joinConceptParagraphs('{"body":"한 덩어리"}')).toBe('{"body":"한 덩어리"}');
    expect(joinConceptParagraphs("JSON 이 아닌 글")).toBe("JSON 이 아닌 글");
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
