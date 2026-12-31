/** @jest-environment node */
// 컨셉 상담 보강 근거 — 일간의 힘·십성이 놓인 자리(사주), 맞은편과 돕는 두 궁의 주성(자미두수). 엔진 결과를 읽기만 한다.
import { CONCEPT_SAJU_DEPTH_FIELDS, buildSajuDepthEvidence } from "../../worker/lib/concept-consult/evidence/saju-depth.js";
import { buildZiweiTriadEvidence } from "../../worker/lib/concept-consult/evidence/ziwei.js";

const pillars = { year: "庚午", month: "辛巳", day: "壬午", hour: "甲辰" };
const fact = (out, id) => out.facts.find((item) => item.id === id);

describe("saju-depth", () => {
  test("십성을 기둥마다 천간과 지지 정기로 나눠 적고, 일간 자신은 세지 않는다", () => {
    const out = buildSajuDepthEvidence({ pillars });
    expect(out.facts.map((item) => item.id)).toEqual([...CONCEPT_SAJU_DEPTH_FIELDS]);
    expect(fact(out, "starPlaces").value).toBe("년주 편인·정재 / 월주 정인·편재 / 일주 정재 / 시주 식신·편관");
    expect(buildSajuDepthEvidence({ pillars })).toEqual(out);
  });

  test("일간의 힘은 공통 해석기의 강약과 태어난 달을 그대로 옮긴다", () => {
    expect(fact(buildSajuDepthEvidence({ pillars }), "dayPower")).toMatchObject({ value: "약한 편 · 사월(여름)에 태어남", detail: { strong: false } });
    // 겨울 물이 물과 쇠를 가득 만난 명식은 강한 쪽이다.
    expect(fact(buildSajuDepthEvidence({ pillars: { year: "庚子", month: "戊子", day: "壬申", hour: "庚子" } }), "dayPower").detail.strong).toBe(true);
  });

  test("태어난 시간을 모르면 시주를 빼고 세 기둥으로 본 결과라고 밝힌다", () => {
    const out = buildSajuDepthEvidence({ pillars, timeKnown: false });
    expect(fact(out, "starPlaces").value).not.toContain("시주");
    expect(fact(out, "dayPower").plain).toContain("세 기둥으로만");
    expect(buildSajuDepthEvidence({ pillars: null })).toEqual({ facts: [] });
  });
});

describe("ziwei-triad", () => {
  const palace = (name, mainStars, brightness = {}) => ({ name, mainStars, brightness });
  const chart = {
    palaces: [palace("노복궁", ["태양"]), palace("형제궁", ["무곡"], { 무곡: "왕" }), palace("자녀궁", []), palace("부모궁", ["탐랑"], { 탐랑: "평" })],
    sanFangSiZheng: { byPalace: { 노복궁: { opposite: "형제궁", palaceNames: ["노복궁", "자녀궁", "부모궁", "형제궁"] } } },
  };

  test("맞은편 궁과 돕는 두 궁의 주성을 적고, 옛 궁 이름은 요즘 이름으로 바꾼다", () => {
    const out = buildZiweiTriadEvidence({ chart });
    expect(out.facts.map((item) => item.id)).toEqual(["ziweiFriendsTriad"]);
    expect(out.facts[0]).toMatchObject({ label: "교우궁을 둘러싼 세 궁", value: "돕는 자리 자녀궁 주성 없음 · 돕는 자리 부모궁 탐랑(평) · 맞은편 형제궁 무곡(왕)" });
    expect(JSON.stringify(out)).not.toContain("노복궁");
  });

  test("세 궁을 모두 찾지 못하거나 시간을 모르면 지어내지 않는다", () => {
    expect(buildZiweiTriadEvidence({ chart: { ...chart, palaces: chart.palaces.slice(0, 3) } }).facts).toEqual([]);
    expect(buildZiweiTriadEvidence({ chart, timeKnown: false })).toEqual({ facts: [], timing: [], unknown: ["birthTime"] });
  });
});
