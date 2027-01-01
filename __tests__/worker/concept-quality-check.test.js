/** @jest-environment node */
// 컨셉 상담 장 단위 품질 검사 — 분량·근거 인용·입력 모순은 issues, 금지 표현은 결정적 교정. LLM 을 부르지 않는다.
import { checkConceptChapter, dropBannedConceptSentences, dropRepeatedConceptSentences, repairBudget } from "../../worker/lib/concept-consult/quality.js";

const chapter = { id: "first", purpose: "첫인상", evidence: ["dayMaster", "dohwa", "tailType"] };
const evidence = {
  schema: "concept-evidence-v1", product: "fake-charm",
  facts: [
    { id: "dayMaster", label: "일간", value: "갑목", exclusive: ["을목", "병화"] },
    { id: "dohwa", label: "도화", value: "월지 1" },
    { id: "wealth", label: "재성", value: "편재" },
  ],
  derived: [{ id: "tailType", rule: "fakeTail@1", value: { main: "달빛 꼬리", sub: "바람 꼬리" } }],
  timing: [],
  unknown: ["birthTime"],
};
const good = [
  "일간이 갑목이라 처음 만난 자리에서도 곧게 선 나무 같은 인상을 줍니다. 말수가 적어도 자세와 눈빛에서 중심이 느껴져요.",
  "도화가 월지 1 자리에 있어서 가까운 무리 안에서 먼저 눈길을 받습니다. 그래서 모임이 끝난 뒤 따로 연락이 오는 일이 잦아요.",
].join("\n\n");
const check = (body, extra = {}) => checkConceptChapter({ body, chapter, budget: { minChars: 40 }, evidence, ...extra });
const kinds = (result) => result.issues.map((issue) => issue.kind);

describe("checkConceptChapter", () => {
  test("분량·근거·모순이 모두 맞으면 통과하고 본문은 그대로다", () => {
    const result = check(good);
    expect(result).toEqual({ ok: true, issues: [], body: good });
  });

  test("장 하한에 못 미치면 length 를 낸다 — 글자 수 세는 함수는 바꿔 끼울 수 있다", () => {
    const short = check(good, { budget: { minChars: 5000 } });
    expect(kinds(short)).toEqual(["length"]);
    expect(short.issues[0].detail).toMatch(/^\d+\/5000$/);
    expect(check(good, { budget: { minChars: 5000 }, measure: () => 5000 }).ok).toBe(true);
    expect(check(good, { measure: () => 39 }).issues[0]).toEqual({ kind: "length", detail: "39/40" });
  });

  test("그 장의 근거를 2개 이상 짚지 않으면 evidence 를 낸다", () => {
    const one = check("일간이 갑목이라 곧게 선 나무 같은 인상을 줍니다. 말수가 적어도 자세와 눈빛에서 중심이 느껴지고, 그 점이 사람을 편하게 해요.");
    expect(kinds(one)).toEqual(["evidence"]);
    expect(one.issues[0].detail).toContain("1/2");
    // 다른 장의 근거(재성)는 세지 않는다.
    const other = check("재성이 편재라 돈의 흐름을 빨리 읽습니다. 일간 이야기는 이 사람의 중심을 보여 주고, 그 중심이 첫인상을 만들어요. 그래서 오래 기억됩니다.");
    expect(kinds(other)).toEqual(["evidence"]);
    // derived 의 값(유형 이름)도 인용으로 센다. 띄어쓰기는 보지 않는다.
    const derived = check("달빛꼬리 유형답게 은은하게 스며드는 매력이 있습니다. 도화가 그 매력을 가까운 사람에게 먼저 전하고, 시간이 지날수록 더 깊게 남아요.");
    expect(derived.ok).toBe(true);
  });

  test("두 사람 값은 나·상대를 뺀 값으로도 알아본다", () => {
    const pair = { ...evidence, facts: [{ id: "dayMaster", label: "두 사람의 일간", value: "나 병화, 상대 임수" }, evidence.facts[1]] };
    const body = "당신은 병화라 먼저 다가가고 상대는 임수라 한 걸음 뒤에서 지켜봅니다. 도화가 있어 당신의 표정과 말투가 먼저 기억에 남고, 그래서 연락의 시작도 당신 쪽이 잦아요.";
    expect(check(body, { evidence: pair }).ok).toBe(true);
  });

  test("label 뒤에 exclusive 후보 값이 오면 contradiction 을 낸다", () => {
    const wrong = check(`${good}\n\n일간이 을목이라 부드럽게 휘는 면도 있습니다.`);
    expect(kinds(wrong)).toEqual(["contradiction"]);
    expect(wrong.issues[0].detail).toBe("dayMaster: 일간 을목");
    // 후보 값이 label 과 떨어져 나오거나 근거와 같은 값이면 모순이 아니다.
    expect(check(`${good}\n\n을목인 사람과 잘 어울립니다.`).ok).toBe(true);
  });

  test("면책·유보 문장은 지우고 통과시킨다(교정은 issues 에 넣지 않는다)", () => {
    const result = check(good.replace("중심이 느껴져요.", "중심이 느껴져요. 이 풀이는 참고용으로만 봐 주세요."));
    expect(result.ok).toBe(true);
    expect(result.body).not.toContain("참고용");
    expect(result.body).toBe(good);
  });

  test("글자 수 언급과 불행 단정 예언은 문장째 지운다", () => {
    const dirty = good
      .replace("중심이 느껴져요.", "중심이 느껴져요. 이 장은 공백 제외 1,200자 분량으로 썼습니다.")
      .replace("잦아요.", "잦아요. 이대로 가면 반드시 헤어진다는 점을 기억하세요.");
    const result = check(dirty);
    expect(result.ok).toBe(true);
    expect(result.body).toBe(good);
    expect(dropBannedConceptSentences("올해는 크게 다친다. 그래도 봄에는 걸음을 늦추면 됩니다.")).toBe("그래도 봄에는 걸음을 늦추면 됩니다.");
    // 숫자 뒤 "자리" 같은 낱말은 글자 수 언급이 아니다. 금지 문장뿐인 본문은 비우지 않고 그대로 둔다.
    expect(dropBannedConceptSentences("2027년 자리 이동이 있습니다.")).toBe("2027년 자리 이동이 있습니다.");
    expect(dropBannedConceptSentences("반드시 헤어진다.")).toBe("반드시 헤어진다.");
  });

  test("상담자에게 준 메모가 새어 나오면 메모 말만 빼고, 메모뿐인 문장은 지운다", () => {
    const dirty = good
      .replace("일간이 갑목이라", "이 장의 목적에 따라, 일간이 갑목이라")
      .replace("중심이 느껴져요.", "중심이 느껴져요. 이미 지난 달은 권하지 않습니다. 빚은 남겨 두면 불어나요.")
      .replace("그래서 모임이", "앞서 요약한 대로 그래서 모임이");
    expect(check(dirty).body).toBe(good);
    // 별 이름 뒤 밝기 괄호만 뺀다. 지지 묘(卯)는 그대로 둔다.
    expect(check(`${good} 무곡(묘)이 월지(묘)를 비춥니다.`).body).toBe(`${good} 무곡이 월지(묘)를 비춥니다.`);
  });

  test("연말 날짜 메모를 빼고, 두 사람의 십성을 바꿔 부르면 근거 값으로 고친다", () => {
    expect(check(`${good} 올해는 0일 남았으니 다가올 해를 봅니다. 이미 2026년 12월 31일인 올해는 남은 날이 없으므로, 2027년을 봅니다.`).body).toBe(`${good} 다가올 해를 봅니다. 2027년을 봅니다.`);
    const pair = { ...evidence, facts: [...evidence.facts, { id: "pairTenGods", label: "서로에게 놓인 십성", value: "나에게 상대는 편관, 상대에게 나는 편재", detail: { partnerToMe: "편관", meToPartner: "편재" } }] };
    const right = `${good} 상대에게 당신이 편재로 작용하고 당신에게 상대는 편관으로 놓입니다.`;
    expect(check(`${good} 상대에게 당신이 편관으로 작용하고 당신에게 상대는 편재로 놓입니다.`, { evidence: pair }).body).toBe(right);
    expect(check(right, { evidence: pair }).body).toBe(right);
  });

  test("교정으로 줄어든 본문을 기준으로 분량을 잰다", () => {
    const padded = `${good}\n\n이 풀이는 재미로 보는 것이니 가볍게 참고해 주세요.`;
    const seen = [];
    check(padded, { measure: (text) => { seen.push(text); return 999; } });
    expect(seen).toEqual([good]);
  });
});

describe("오타와 되풀이 교정", () => {
  test("뜻이 하나뿐인 오타만 고친다", () => {
    expect(check(`${good}\n\n스스스로 짋어진 짐을 내려놓으면 되요. 첫째, 첫 번째 할 일은 쉬는 것입니다.`).body)
      .toContain("스스로 짊어진 짐을 내려놓으면 돼요. 첫째 할 일은 쉬는 것입니다.");
    expect(check(`${good}\n\n바램을 말해도 되고, 안 되고는 나중 일입니다.`).body).toContain("바램을 말해도 되고, 안 되고는 나중 일입니다.");
  });

  test("깨진 글자가 든 문장은 지우고 한자·로마자는 둔다", () => {
    expect(dropBannedConceptSentences("오래 ꈰ어먹듯 남습니다. 갑목(甲木)은 A처럼 곧습니다.")).toBe("갑목(甲木)은 A처럼 곧습니다.");
  });

  test("문장꼴 판정 이름에 조사가 바로 붙으면 작은따옴표로 묶는다", () => {
    const verdict = { ...evidence, derived: [...evidence.derived, { id: "v", rule: "v@1", value: { label: "다시 맞춘다" } }] };
    expect(check(`${good}\n\n지금은 다시 맞춘다의 때입니다. '다시 맞춘다'로 답합니다.`, { evidence: verdict }).body)
      .toContain("지금은 '다시 맞춘다'의 때입니다. '다시 맞춘다'로 답합니다.");
  });

  test("앞 장에서 한 말을 되풀이한 문장을 지우고, 장의 첫 문장과 짧은 문장은 남긴다", () => {
    const said = "당신은 모임이 끝난 뒤에 혼자 조용히 하루를 정리해야 마음이 편안해지는 사람입니다.";
    expect(dropRepeatedConceptSentences(`새로운 답입니다. ${said} 이어지는 말입니다.`, [said])).toBe("새로운 답입니다. 이어지는 말입니다.");
    expect(dropRepeatedConceptSentences(said, [said])).toBe(said);
    const years = "2027년에는 새로운 자리를 제안받을 때 조건부터 차분히 확인하는 편이 좋습니다. 2028년에는 새로운 자리를 제안받을 때 조건부터 차분히 확인하는 편이 좋습니다.";
    expect(dropRepeatedConceptSentences(years)).toBe(years);
    expect(dropRepeatedConceptSentences("그렇습니다. 답입니다. 그렇습니다.")).toBe("그렇습니다. 답입니다. 그렇습니다.");
  });

  test("되풀이를 지우면 근거 인용이 모자라는 장은 그대로 둔다", () => {
    const result = check(good, { prior: [good] });
    expect(result.body).toBe(good);
    expect(result.ok).toBe(true);
  });
});

describe("말투와 근거 표기 교정", () => {
  const fix = (body, id = "successPath") => checkConceptChapter({
    body, chapter: { id: "c", evidence: [id] }, budget: {},
    evidence: { facts: [], derived: [{ id, value: { type: "한 분야를 깊이 파는 길" } }], timing: [] },
  }).body;

  test("깨진 낱말을 바로잡는다", () => {
    expect(fix("일을 끝낸 홀조함 속에서 시간을 숫자로 환상해 봅니다.")).toBe("일을 끝낸 홀가분함 속에서 시간을 숫자로 환산해 봅니다.");
  });

  test("근거 제목을 출처처럼 댄 말만 빼고, 뜻으로 쓴 문장은 둔다", () => {
    expect(fix("성공으로 가는 길에서 알려주듯 당신은 준비가 깊습니다.")).toBe("당신은 준비가 깊습니다.");
    const kept = "이 행동이 성공으로 가는 길을 받쳐 줍니다.";
    expect(fix(kept)).toBe(kept);
  });

  test("상담받는 사람을 당신으로 부르고, 혼잣말과 '내다'는 둔다", () => {
    expect(fix("내가 거둔 성과와 내 몫을 적습니다.")).toBe("당신이 거둔 성과와 당신의 몫을 적습니다.");
    for (const kept of ['"내 몫은 얼마인가요?"라고 묻습니다.', "시간을 내 일을 정리합니다.", "한 달 내 성과를 봅니다."]) expect(fix(kept)).toBe(kept);
  });

  test("별의 힘은 강하거나 약할 때 처음 한 번만 말한다", () => {
    expect(fix("힘이 보통인 천부와 힘이 약한 천상이 있습니다. 힘이 약한 천상은 조율합니다.")).toBe("천부와 힘이 약한 천상이 있습니다. 천상은 조율합니다.");
  });

  test("궁과 그 궁의 별을 한 문장에서 풀어 쓰면 근거 인용으로 센다", () => {
    const row = { id: "ziweiCareerStars", label: "관록궁의 별", value: "주성 천상(함)", detail: { main: [{ name: "천상" }] } };
    const run = (body) => checkConceptChapter({ body, chapter: { id: "c", evidence: [row.id] }, budget: {}, evidence: { facts: [row] } }).ok;
    expect(run("관록궁에 자리한 천상은 조율하는 힘입니다.")).toBe(true);
    expect(run("관록궁을 봅니다. 천상은 조율하는 힘입니다.")).toBe(false);
  });
});

describe("repairBudget", () => {
  test("보강 횟수는 장 수와 같다(장마다 최대 한 번)", () => {
    const chapters = (count) => ({ chapters: Array.from({ length: count }, (_, index) => ({ id: `c${index}` })) });
    expect(repairBudget(chapters(4))).toBe(4);
    expect(repairBudget(chapters(7))).toBe(7);
    expect(repairBudget(chapters(1))).toBe(1);
    expect(repairBudget({})).toBe(0);
  });
});
