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

test("아직 안 쓴 마지막 장이나 빈 결과에서는 지어내지 않는다", () => {
  const empty = { verdict: "", detail: "", years: [], months: [], action: "" };
  expect(conceptSummary({ chapters: [{ id: "action-three", body: "" }] })).toEqual(empty);
  expect(conceptSummary()).toEqual(empty);
});
