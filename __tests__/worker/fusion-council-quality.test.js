/** @jest-environment node */
// 초융합 v3·영냥이 정확도 계층 결정적 교정(worker/lib/fusion-council-quality.js). 교정만 하고 비우지 않는다.
import { describe, expect, it } from "@jest/globals";
import { FUSION_PREMIUM_V2, FUSION_PREMIUM_V3 } from "../../lib/fusion-premium-report.js";
import { FUSION_EXPERT_VERSION } from "../../worker/lib/fusion-expert-contract.js";
import {
  applyFusionCouncilQuality, buildTimingAllowance, correctCouncilTurns, correctLifeAccuracyChapter,
  councilDebateMetrics, councilDebateReasons, fixFusionAddress, fixFusionTypos, foreignEvidenceTerm, stripNyangEndings, timingDefect,
} from "../../worker/lib/fusion-council-quality.js";
import { fusionPlan2SoftIssues } from "../../worker/lib/fusion-fortune.js";

const now = new Date("2026-12-03T00:00:00Z");
const filler = "준비를 먼저 끝내고 움직이는 편이 이 흐름과 맞습니다. ".repeat(12);
const context = {
  version: FUSION_EXPERT_VERSION, locale: "ko", reportVersion: FUSION_PREMIUM_V2, questionReportVersion: 1, groupPlanVersion: 2,
  councilVersion: FUSION_PREMIUM_V3, customerQuestion: "2031년에 이직해도 될까요?",
  systems: { ziwei: { expertEvidence: { lifePalace: "명궁 자미·천부" } }, tarot: { cards: [{ name: "마법사", orientation: "upright" }] } },
  tarotSpread: { cards: [{ name: "마법사" }] },
};

// 🔴 2026-12-06 실호출 2회: "호흡을 가듬고/가듬는/가듬으세요" 8건. 확실한 오타만 결정적으로 고친다.
describe("deterministic typo fixes", () => {
  it("fixes 가듬- to 가다듬- without touching correct or unrelated words", () => {
    expect(fixFusionTypos("잠시 멈춰 호흡을 가듬고, 마음을 가듬는 시간을 두고 숨을 가듬으세요.")).toEqual({ text: "잠시 멈춰 호흡을 가다듬고, 마음을 가다듬는 시간을 두고 숨을 가다듬으세요.", count: 3 });
    expect(fixFusionTypos("호흡을 가다듬고 기준을 다듬습니다.")).toEqual({ text: "호흡을 가다듬고 기준을 다듬습니다.", count: 0 });
  });
  // 🔴 2026-12-10 실호출: "기존의 과부화를 정리하고" 1건.
  it("fixes 과부화 to 과부하 and leaves 과부하 alone", () => {
    expect(fixFusionTypos("기존의 과부화를 정리하고 업무과부화 신호를 봅니다.")).toEqual({ text: "기존의 과부하를 정리하고 업무과부하 신호를 봅니다.", count: 2 });
    expect(fixFusionTypos("역할 과부하를 줄입니다.")).toEqual({ text: "역할 과부하를 줄입니다.", count: 0 });
  });
  it("applies to prose chapters and council lines and reports the count", () => {
    const composed = {
      closingMessage: `${filler}마음이 소란스러울 때는 호흡을 가듬고 한 가지에 집중하세요.`,
      council: { turns: [{ speaker: "neo", domain: "work", line: "숨을 가듬은 뒤 범위를 정합니다.", evidenceIds: ["saju.x"] }, { speaker: "yun", domain: "work", line: "준비가 먼저입니다.", evidenceIds: ["vedic.x"] }], consensus: "호흡을 가듬고 작게 시험합니다.", split: [] },
    };
    const report = applyFusionCouncilQuality(composed, context, { proseKeys: ["closingMessage"], now });
    expect(report.typos).toBe(3);
    expect(composed.closingMessage).toContain("호흡을 가다듬고");
    expect(composed.council.turns[0].line).toBe("숨을 가다듬은 뒤 범위를 정합니다.");
    expect(composed.council.consensus).toBe("호흡을 가다듬고 작게 시험합니다.");
  });
});

// 🔴 2026-12-06 실호출 2회차: "질문자께서" 5건·"질문자님을/의" 3건. v3 계약은 존댓말 '당신'이다. 높임 표지가 붙은 2인칭만 조사까지 맞춰 고친다.
describe("deterministic address fixes", () => {
  it("rewrites honorific 질문자 forms to 당신 with matching particles", () => {
    expect(fixFusionAddress("질문자께서 마주한 흔들림은 길로 질문자님을 이끌고, 질문자님의 내면에 남습니다.")).toEqual({ text: "당신이 마주한 흔들림은 길로 당신을 이끌고, 당신의 내면에 남습니다.", count: 3 });
    expect(fixFusionAddress("질문자님께서는 쉬고, 질문자께는 시간이, 질문자분이 정합니다.")).toEqual({ text: "당신은 쉬고, 당신에게는 시간이, 당신이 정합니다.", count: 3 });
  });
  it("leaves bare third-person 질문자 and unrelated words alone", () => {
    const text = "질문자 카드가 바로 섰고, 질문자의 자리는 비어 있습니다. 비질문자님은 없습니다.";
    expect(fixFusionAddress(text)).toEqual({ text, count: 0 });
    expect(fixFusionAddress("당신의 속도로 가세요.")).toEqual({ text: "당신의 속도로 가세요.", count: 0 });
  });
  it("applies to prose chapters, finalVerdict rationale and council lines", () => {
    const composed = {
      closingMessage: `${filler}그 실천이 질문자님을 평온함으로 이끕니다.`,
      finalVerdict: { headline: "준비부터", rationale: `${filler}질문자께서 겪는 혼란은 부족함이 아닙니다.` },
      council: { turns: [{ speaker: "yun", domain: "work", line: "질문자께서 먼저 범위를 정하세요.", evidenceIds: ["vedic.x"] }, { speaker: "neo", domain: "work", line: "준비가 먼저입니다.", evidenceIds: ["saju.x"] }], consensus: "질문자님의 기준을 먼저 세웁니다.", split: [] },
    };
    const report = applyFusionCouncilQuality(composed, context, { proseKeys: ["closingMessage", "finalVerdict"], now });
    expect(report.address).toBe(4);
    expect(composed.closingMessage).toContain("당신을 평온함으로");
    expect(composed.finalVerdict.rationale).toContain("당신이 겪는 혼란");
    expect(composed.council.turns[0].line).toBe("당신이 먼저 범위를 정하세요.");
    expect(composed.council.consensus).toBe("당신의 기준을 먼저 세웁니다.");
  });
});

describe("evidence alignment", () => {
  it("drops another system's term only without attribution", () => {
    expect(foreignEvidenceTerm("지금은 다샤가 바뀌는 때입니다.", ["saju"])).toEqual({ system: "vedic", term: "다샤" });
    expect(foreignEvidenceTerm("베다점의 다샤와 달리 사주는 다르게 봅니다.", ["saju"])).toBeNull();
    expect(foreignEvidenceTerm("윤 님이 말한 다샤와 같은 방향입니다.", ["saju"], ["윤"])).toBeNull();
    expect(foreignEvidenceTerm("대한민국에서 일하는 시기입니다.", ["saju"])).toBeNull();
  });
  it("corrects system sections without emptying them", () => {
    const composed = {
      sajuSection: { title: "사주", content: `${filler}지금은 다샤가 바뀌는 때라 서두르지 마세요.` },
      ziweiSection: { title: "자미", content: `${filler}명궁의 탐랑이 욕심을 키웁니다. 명궁의 자미가 중심을 잡습니다.` },
      tarotSection: { title: "타로", content: `${filler}2027년 3월에 기회가 옵니다. 마법사 카드는 시작을 말합니다. 악마 카드는 집착을 경고합니다.` },
      astrologySection: { title: "점성", content: "다샤가 바뀝니다." },
    };
    const report = applyFusionCouncilQuality(composed, context, { proseKeys: ["sajuSection", "ziweiSection", "tarotSection", "astrologySection"], now });
    expect(composed.sajuSection.content).not.toContain("다샤");
    expect(composed.ziweiSection.content).not.toContain("탐랑");
    expect(composed.ziweiSection.content).toContain("자미가 중심");
    expect(composed.tarotSection.content).not.toContain("2027년");
    expect(composed.tarotSection.content).not.toContain("악마 카드");
    expect(composed.tarotSection.content).toContain("마법사 카드");
    // 한 문장뿐인 장은 비울 수 없어 그대로 둔다.
    expect(composed.astrologySection.content).toBe("다샤가 바뀝니다.");
    expect(report.sections.map((item) => item.key)).toEqual(expect.arrayContaining(["sajuSection", "ziweiSection", "tarotSection"]));
  });
});

describe("timing alignment", () => {
  const allowance = buildTimingAllowance({ rows: [{ precision: "year", start: "2033", end: "2035" }], now, question: "2031년 이직" });
  it("allows past, current+1, question and engine-row years only", () => {
    for (const year of [1995, 2026, 2027, 2031, 2034]) expect(timingDefect(`${year}년에 바뀝니다.`, allowance)).toBeNull();
    expect(timingDefect("2029년에 바뀝니다.", allowance)).toEqual({ kind: "year", year: 2029 });
    expect(timingDefect("2040년에 바뀝니다.", allowance)).toEqual({ kind: "year", year: 2040 });
  });
  it("checks ages only against age rows", () => {
    expect(timingDefect("45세에 바뀝니다.", allowance)).toBeNull();
    const aged = buildTimingAllowance({ rows: [{ precision: "age", startAge: 34, endAge: 43 }], now });
    expect(timingDefect("40세에 바뀝니다.", aged)).toBeNull();
    expect(timingDefect("55세에 바뀝니다.", aged)).toEqual({ kind: "age", age: 55 });
  });
  // 평생 대운·대한이 출생~2100년대를 덮어도 현재·다음 행만 허용해야 미래 연도 교정이 산다(2026-12 mock 결함 ①).
  const daewoon = (start) => ({ id: `saju:daewoon:${start}`, system: "saju", kind: "대운", label: `${start} 대운`, start: String(start), end: String(start + 9), precision: "year" });
  const lifetime = [1999, 2009, 2019, 2029, 2039, 2049, 2059, 2069, 2079].map(daewoon);
  it("allows only the current and next long period of each system", () => {
    const narrow = buildTimingAllowance({ rows: lifetime, now });
    for (const year of [2019, 2028, 2029, 2038]) expect(timingDefect(`${year}년에 바뀝니다.`, narrow)).toBeNull();
    for (const year of [2045, 2069, 2150]) expect(timingDefect(`${year}년에 바뀝니다.`, narrow)).toEqual({ kind: "year", year });
  });
  it("keeps cited rows, concordance zones, shared long-period starts and question years", () => {
    const cited = buildTimingAllowance({ rows: lifetime, now, citedIds: ["saju:daewoon:2059"] });
    expect(timingDefect("2063년에 바뀝니다.", cited)).toBeNull();
    const zoned = buildTimingAllowance({ rows: lifetime, now, zones: [{ start: "2044-01-01", end: "2046-12-31", systems: ["saju", "vedic"] }] });
    expect(timingDefect("2045년에 바뀝니다.", zoned)).toBeNull();
    const shared = buildTimingAllowance({ rows: [...lifetime, { id: "ziwei:x", system: "ziwei", kind: "대한", start: "2034", end: "2043", precision: "year" },
      { id: "vedic:y", system: "vedic", kind: "마하다샤", start: "2034-05-01", end: "2050-05-01", precision: "date" }], now });
    expect(timingDefect("2034년에 큰 주기가 함께 바뀝니다.", shared)).toBeNull();
    const asked = buildTimingAllowance({ rows: lifetime, now, question: "2045년에 이사해도 될까요?" });
    expect(timingDefect("2045년의 이사는 준비가 먼저입니다.", asked)).toBeNull();
  });
  it("does not remove legitimate year sentences in a clean section", () => {
    const fused = { ...context, customerQuestion: "" };
    const content = `${filler}1995년에 태어난 흐름은 2026년과 2027년에 정리됩니다. 2019년의 경험을 떠올리며 준비를 이어 가세요.`;
    const composed = { executiveSummary: content };
    applyFusionCouncilQuality(composed, fused, { proseKeys: ["executiveSummary"], now });
    expect(composed.executiveSummary).toBe(content);
  });
  it("treats every date in tarot as a defect", () => {
    expect(timingDefect("3월에 연락이 옵니다.", allowance, { tarot: true })).toEqual({ kind: "tarot-date" });
    expect(timingDefect("지금 흐름을 지켜보세요.", allowance, { tarot: true })).toBeNull();
  });
});

describe("repeated sentences", () => {
  const repeated = "작은 약속을 지키는 습관이 결국 큰 선택의 기준을 단단하게 만듭니다.";
  it("keeps the first of identical sentences within one section and drops the rest", () => {
    const composed = {
      executiveSummary: `${filler}${repeated}\n\n${repeated} 천천히 가세요. 천천히 가세요.`,
      careerSection: { title: "직업", content: `${filler}\n\n${repeated}`, keyPoints: [repeated] },
    };
    const report = applyFusionCouncilQuality(composed, context, { proseKeys: ["executiveSummary", "careerSection"], now });
    expect(composed.executiveSummary.split(repeated)).toHaveLength(2);
    // 짧은 상투구는 되풀이돼도 둔다.
    expect(composed.executiveSummary.match(/천천히 가세요/g)).toHaveLength(2);
    // 필드 사이 되풀이는 지우지 않는다(보고 대상).
    expect(composed.careerSection.content).toContain(repeated);
    expect(composed.careerSection.keyPoints).toEqual([repeated]);
    // filler 자체도 12번 되풀이되지만 예산(15%)을 넘어 그대로 둔다.
    expect(report.sections.find((item) => item.key === "executiveSummary")).toEqual(expect.objectContaining({ removed: 1, kinds: ["duplicate"] }));
    expect(report.sections.find((item) => item.key === "careerSection")).toEqual(expect.objectContaining({ removed: 0 }));
  });
  it("leaves repetition alone when it would exceed the deletion budget", () => {
    const composed = { executiveSummary: `${repeated} ${repeated} ${repeated}` };
    applyFusionCouncilQuality(composed, context, { proseKeys: ["executiveSummary"], now });
    expect(composed.executiveSummary).toBe(`${repeated} ${repeated} ${repeated}`);
  });
});

describe("voice", () => {
  it("strips 냥 endings but keeps 마냥", () => {
    expect(stripNyangEndings("준비가 먼저입니다냥. 마냥 기다리지 마세요.")).toEqual({ text: "준비가 먼저입니다. 마냥 기다리지 마세요.", count: 1 });
    expect(stripNyangEndings("그저 기다릴 수만은 없어요 마냥.").count).toBe(0);
  });
});

describe("council turns", () => {
  const turn = (speaker, line, extra = {}) => ({ speaker, domain: "work", line, evidenceIds: ["x"], ...extra });
  it("removes defective sentences, drops emptied turns and strips 냥", () => {
    const council = { version: 1, consensus: "같이 갑니다냥.", split: [], turns: [
      turn("neo", "지금은 준비가 먼저입니다냥. 다샤가 바뀌는 때입니다."),
      turn("hanbi", "다샤가 바뀝니다."),
      turn("yun", "다샤 흐름으로는 기다림이 맞습니다."),
      turn("chair", "정리하겠습니다."),
    ] };
    const out = correctCouncilTurns(council, { allowance: buildTimingAllowance({ now }) });
    expect(out.council.turns.map((t) => t.speaker)).toEqual(["neo", "yun", "chair"]);
    expect(out.council.turns[0].line).toBe("지금은 준비가 먼저입니다.");
    expect(out.council.consensus).toBe("같이 갑니다.");
  });
  it("keeps original turns when fewer than two system speakers would remain", () => {
    const council = { turns: [turn("neo", "다샤가 바뀝니다."), turn("hanbi", "다샤가 바뀝니다."), turn("yun", "기다림이 맞습니다.")] };
    const out = correctCouncilTurns(council, { allowance: buildTimingAllowance({ now }) });
    expect(out.council.turns).toHaveLength(3);
    expect(out.removed).toBe(0);
  });
});

describe("debate quality (soft only)", () => {
  const matrix = { domains: { work: { status: "split", cells: { saju: "conflict" } }, money: { status: "resolved", cells: { saju: "agree" } } } };
  it("flags uncontested splits, unsupported turns and duplicated lines", () => {
    const thin = { turns: [
      { speaker: "neo", domain: "work", line: "일은 준비를 먼저 끝내고 움직이는 편이 맞습니다.", evidenceIds: [] },
      { speaker: "hanbi", domain: "money", line: "일은 준비를 먼저 끝내고 움직이는 편이 맞습니다.", evidenceIds: [] },
    ], split: [] };
    const reasons = councilDebateReasons(councilDebateMetrics(thin, matrix));
    expect(reasons).toHaveLength(3);
    const rich = { turns: [
      { speaker: "neo", domain: "work", line: "사주로는 올해 일의 판을 넓히기보다 다지는 쪽입니다.", evidenceIds: ["saju.a"] },
      { speaker: "hanbi", domain: "work", line: "자미의 관록궁은 오히려 움직일 때 기회가 붙는다고 봅니다.", evidenceIds: ["ziwei.b"] },
    ], split: [{ domain: "work" }] };
    expect(councilDebateReasons(councilDebateMetrics(rich, matrix))).toEqual([]);
  });
  it("adds the soft issue to the v3 integration group only", () => {
    const source = { integratedReading: { content: "회의" }, council: { turns: [
      { speaker: "neo", domain: "work", line: "같은 말을 반복합니다. 같은 말을 반복합니다.", evidenceIds: [] },
      { speaker: "hanbi", domain: "work", line: "같은 말을 반복합니다. 같은 말을 반복합니다.", evidenceIds: [] },
    ], split: [] } };
    const group = { id: "integration", keys: ["integratedReading"] };
    expect(fusionPlan2SoftIssues(source, group, context).map((issue) => issue.code)).toContain("COUNCIL_DEBATE_THIN");
    const { councilVersion, ...plan2 } = context;
    expect(fusionPlan2SoftIssues(source, group, plan2).map((issue) => issue.code)).not.toContain("COUNCIL_DEBATE_THIN");
  });
});

describe("영냥이 accuracyVersion chapters", () => {
  const body = () => ({ summary: "요약", analysis: [], blocks: [
    { id: "evidence", paragraphs: [`${filler}지금은 다샤가 바뀌는 때입니다. 2045년에 큰 변화가 옵니다.`], sources: ["saju.a"] },
  ] });
  const chapter = { key: "life-saju-conditions", systems: ["saju"], accuracyVersion: "life-consultation-20261203" };
  it("leaves chapters without the accuracy layer untouched", () => {
    const original = body();
    const { accuracyVersion, ...legacy } = chapter;
    expect(correctLifeAccuracyChapter(original, { chapter: legacy, contexts: {}, asOf: "2026-12-03" }).body).toBe(original);
  });
  it("removes foreign-system and out-of-table year sentences within budget", () => {
    const out = correctLifeAccuracyChapter(body(), { chapter, contexts: { saju: { domain: "saju", facts: [] } }, asOf: "2026-12-03" });
    expect(out.removed).toBe(2);
    expect(out.body.blocks[0].paragraphs[0]).not.toMatch(/다샤|2045년/);
    expect(out.body.blocks[0].paragraphs[0].length).toBeGreaterThan(100);
    expect(out.body.blocks[0].sources).toEqual(["saju.a"]);
  });
  it("drops later copies of a repeated sentence across the chapter's paragraphs", () => {
    const line = "작은 약속을 지키는 습관이 결국 큰 선택의 기준을 단단하게 만듭니다.";
    const repeated = { summary: "요약", analysis: [`${line} 마무리합니다.`], blocks: [
      { id: "evidence", paragraphs: [`${filler}${line}`, `${filler}${line}`], sources: ["saju.a"] },
    ] };
    const out = correctLifeAccuracyChapter(repeated, { chapter, contexts: { saju: { domain: "saju", facts: [] } }, asOf: "2026-12-03" });
    expect(out.removed).toBe(2);
    expect(out.kinds).toEqual(["duplicate"]);
    expect(out.body.blocks[0].paragraphs[0]).toContain(line);
    expect(out.body.blocks[0].paragraphs[1]).not.toContain(line);
    expect(out.body.analysis[0]).toBe("마무리합니다.");
  });
});
