import { starStrength } from "../../lib/ziwei-star-strength.js";
import { calculateZiweiAiChart, rankZiweiMainPalaces } from "../../worker/lib/ziwei-ai-chart.js";
import { formatZiweiChartForPrompt } from "../../worker/lib/ziwei-deep-report-prompt.mjs";
import { buildNeoBasisPayload } from "../../worker/lib/neo-operation-room-basis.js";
import { buildNeoZiweiCompat } from "../../worker/lib/neo-operation-room-compat.js";
import { NEO_PROMPT_VERSION, NEO_INITIAL_SECTIONS, buildNeoInitialSectionPrompt } from "../../worker/lib/neo-operation-room-prompt.js";
import { __neoOperationRoomTestUtils } from "../../worker/routes/neo-operation-room.js";
import { __ziweiAiTestUtils } from "../../worker/routes/ziwei-ai.js";

const chartAt = birthTime => calculateZiweiAiChart({
  birthDate: "2000-01-01", birthTime, gender: "male", calendarType: "solar",
}, { year: 2026 });

const summaryOf = __neoOperationRoomTestUtils.summarizeZiwei;

function neoPrompt(id, chart) {
  return buildNeoInitialSectionPrompt(NEO_INITIAL_SECTIONS.find(section => section.id === id), {
    neoPromptVersion: NEO_PROMPT_VERSION, selectedMethod: "ziwei", topic: "돈/재물", intensity: "roar", question: "어떤 일을 시작할까?",
    birthInfo: { birthTimeUnknown: false }, methodSummary: summaryOf(chart),
  });
}

test("main-star order uses the brightest resident star and never scores empty seats as weak", () => {
  const palaces = [
    { name: "명궁", mainStars: [], assistantStars: ["문창"], brightness: { 문창: "묘" } },
    { name: "재백궁", mainStars: ["무곡", "칠살"], assistantStars: ["좌보"], brightness: { 무곡: "리", 칠살: "왕" } },
    { name: "관록궁", mainStars: ["태양"], maleficStars: ["경양"], brightness: { 태양: "묘", 경양: "함" } },
    { name: "복덕궁", mainStars: ["자미"], brightness: {} },
    { name: "형제궁", mainStars: ["태음"], brightness: { 태음: "왕" } },
  ];
  const original = structuredClone(palaces);
  expect(rankZiweiMainPalaces(palaces).map(p => p.palace)).toEqual(["관록궁", "재백궁", "형제궁"]);
  expect(palaces).toEqual(original);
});

test("each branch, rated star, and unrated star survives the twelve-palace prompt and the Neo topic table", () => {
  const seen = new Set();
  for (let hour = 0; hour < 24; hour += 2) {
    const chart = chartAt(String(hour).padStart(2, "0") + ":00");
    const before = structuredClone(chart);
    const deep = formatZiweiChartForPrompt(chart).split("\n");
    const facts = __ziweiAiTestUtils.buildCanonicalZiweiFacts(chart);
    const summary = summaryOf(chart);
    const topic = buildNeoBasisPayload(summary).groups.find(group => group.key === "topic");
    const strengths = [];
    expect(chart.palaces).toHaveLength(12);
    for (const p of chart.palaces) {
      const text = topic.items.find(item => item.label === p.name + " 배치").value;
      const line = deep.find(row => row.includes(`${p.name}(${p.earthlyBranch}):`));
      const standard = facts.find(row => row.startsWith(`- ${p.name}(${p.earthlyBranch}):`));
      expect(summary.evidenceSummary).toContain(`${p.name}(${p.earthlyBranch}):`);
      expect(text).toContain(p.earthlyBranch + "궁");
      if (!p.mainStars.length) expect(text).toContain("주성 없음");
      for (const name of [...p.mainStars, ...p.assistantStars, ...p.maleficStars]) {
        const star = starStrength(name, p.branchIndex);
        if (star.status === "rated") {
          seen.add(star.rawKo);
          expect(p.brightness[name]).toBe(star.rawKo);
          expect(text).toContain(`${name}(${star.rawKo})`);
          expect(line).toContain(`${name}(${star.rawKo})`);
          expect(standard).toContain(`${name}(${star.rawKo})`);
        } else {
          expect(text).toContain(name);
          expect(text).not.toContain(name + "(");
          expect(line).not.toContain(name + "(");
          expect(standard).not.toContain(name + "(");
        }
      }
      if (p.mainStars.length) strengths.push({
        name: p.name, rank: Math.min(...p.mainStars.map(star => starStrength(star, p.branchIndex).rank)),
      });
    }
    const top = chart.keyFeatures.strongestPalaces.map(item => strengths.find(p => p.name === item.palace).rank);
    expect(top).toEqual(strengths.map(p => p.rank).sort((a, b) => a - b).slice(0, 3));
    expect(chart).toEqual(before);
  }
  expect(seen).toEqual(new Set(["묘", "왕", "득", "리", "평", "불", "함"]));
});

test("auxiliary and malefic stars never turn an empty life palace into a main-star placement", () => {
  const ming = {
    name: "명궁", earthlyBranch: "자", mainStars: [], assistantStars: ["좌보"], maleficStars: ["지겁"], brightness: {},
  };
  const summary = summaryOf({ lifePalace: "명궁", palaces: [ming] });
  expect(summary.evidenceSummary).toContain("주성: 무주성");
  expect(summary.evidenceSummary).toContain("명궁(자):좌보·지겁");
  const core = buildNeoBasisPayload(summary).groups.find(group => group.key === "core");
  expect(core.items.find(item => item.label === "명궁").value).toContain("주성 없음, 보좌성 좌보, 살성 지겁");
});

test("Neo keeps distinct grades for a pair and limits partner evidence to the three relevant palaces", () => {
  const chart = chartAt("04:00");
  const strength = neoPrompt("innateStrength", chart);
  expect(strength).toContain("천동(왕)·천량(함)");
  expect(strength).not.toMatch(/◎·O|X 함|부부궁 8/);
  const topic = neoPrompt("topicStyle", chart);
  expect(topic).toContain("문창(득)");
  expect(topic).toContain("부모궁 배치");
  expect(neoPrompt("topicTiming", chart)).not.toContain("부모궁 배치");
  const { partnerDigest } = buildNeoZiweiCompat({ selfChart: chartAt("10:00"), partnerChart: chart, partnerGender: "male" });
  expect(partnerDigest.spousePalaceStars).toContain("천동(왕)·천량(함)");
  expect(partnerDigest.spousePalaceStars).toContain("문창(득)");
  expect(partnerDigest).not.toHaveProperty("palaces");
});
