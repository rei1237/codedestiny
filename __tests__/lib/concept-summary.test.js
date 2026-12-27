import { conceptSummary } from "../../lib/concept-consult/summary.mjs";

const derived = (...items) => ({ derived: items });

test("판정·시기·오늘 할 일을 저장된 값에서만 뽑는다", () => {
  expect(conceptSummary({
    evidence: derived(
      { id: "reunionVerdict", value: { verdict: "release", label: "놓아준다" } },
      { id: "contactWindows", value: { months: [{ month: "2027-01" }, { month: "2027-04" }, { month: "2027-06" }, { month: "2027-09" }] } },
    ),
    chapters: [{ id: "first", body: "가" }, { id: "action-three", body: "무엇을: 안부 한 줄을 적는다.\n언제까지: 이번 주" }],
  })).toEqual({ verdict: "놓아준다", detail: "", years: [], months: ["2027-01", "2027-04", "2027-06"], action: "안부 한 줄을 적는다." });
});

test("해로 답하는 규칙은 해를, 시기 규칙이 없으면 월운의 매력 달을 쓴다", () => {
  expect(conceptSummary({ evidence: derived({ id: "wealthWindows", value: { years: [{ year: 2031 }] } }) }).years).toEqual([2031]);
  const months = conceptSummary({ evidence: { timing: [{ id: "monthLuck", value: [{ month: "2026-11", dohwa: true, past: true }, { month: "2027-02", hongyeom: true }, { month: "2027-03" }] }] } }).months;
  expect(months).toEqual(["2027-02"]);
});

// 아래 문장은 실제 생성 글에서 줄인 것이다. 마지막 장은 대개 "세 가지를 안내해 드리겠습니다"로 시작한다.
test.each([
  ["예고 문장 뒤의 첫 번째 일", "오늘부터 바로 실천할 수 있는 세 가지 구체적인 행동과 확인 방안을 안내해 드리겠습니다. 첫 번째는 눈길 꼬리라는 주 유형과 도화 3점의 매력을 정돈하는 일입니다. 무엇을 할 것인가 하면, 하루에 한 번만 집중합니다.", "눈길 꼬리라는 주 유형과 도화 3점의 매력을 정돈하는 일입니다."],
  ["문단이 나뉜 글", "오늘부터 바로 실천할 수 있는 일 세 가지는 기한과 역할을 분명히 정하는 것입니다.\n\n첫 번째로 해야 할 일은 무엇을 언제까지 마칠지 스스로 기한을 정하는 것입니다. 걱정", "무엇을 언제까지 마칠지 스스로 기한을 정하는 것입니다."],
  ["첫째로", "구체적으로 안내해 드리겠습니다. 첫째로 해야 할 일은 일상에서 생산적 업무를 기록하는 것입니다. 이번 주", "일상에서 생산적 업무를 기록하는 것입니다."],
  ["첫 번째로 확인할 일은", "대화에서 출발합니다. 첫 번째로 확인할 일은 상대가 수평적인 태도를 지녔는지 살피는 것입니다. 비겁", "상대가 수평적인 태도를 지녔는지 살피는 것입니다."],
  ["순서 이름뿐이면 비운다", "오늘부터 당장 시작할 일 세 가지를 알려드립니다. 첫 번째는 무엇을 할지 정하는 단계입니다. 정리를 시작하십시오.", ""],
  ["예고뿐이면 비운다", "오늘부터 할 일 세 가지를 말씀드립니다.", ""],
  ["하는 일이 아니라 무엇인지만 말하면 비운다", "세 가지를 안내해 드립니다. 첫 번째는 내 일상을 돌보는 기록입니다. 이번 주", ""],
  ["바로 할 일로 시작하는 글", "안부 한 줄을 적습니다. 그다음에 쉽니다.", "안부 한 줄을 적습니다."],
])("오늘 할 일: %s", (_name, body, action) => {
  expect(conceptSummary({ chapters: [{ id: "three-actions", body }] }).action).toBe(action);
});

test("아직 안 쓴 마지막 장이나 빈 결과에서는 지어내지 않는다", () => {
  const empty = { verdict: "", detail: "", years: [], months: [], action: "" };
  expect(conceptSummary({ chapters: [{ id: "action-three", body: "" }] })).toEqual(empty);
  expect(conceptSummary()).toEqual(empty);
});
