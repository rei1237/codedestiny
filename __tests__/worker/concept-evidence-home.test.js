/** @jest-environment node */
import { jest } from "@jest/globals";
import { FENG_SHUI_PRODUCT as product } from "../../lib/concept-consult/products/feng-shui.mjs";
import { validateConceptProduct } from "../../lib/concept-consult/registry.mjs";
import { conceptSummary } from "../../lib/concept-consult/summary.mjs";
import { ELEMENT_GUIDE } from "../../lib/saju/remedy/methods.mjs";
import { calculateNatalSaju } from "../../lib/korean-calendar/natal.js";
import { buildSajuNatalAnalysis } from "../../worker/lib/saju-natal-analysis.js";
import { buildConceptPreviewFacts, CONCEPT_EVIDENCE_FIELDS } from "../../worker/lib/concept-consult/evidence/index.js";
import { buildSajuHomeEvidence, CONCEPT_SAJU_HOME_FIELDS } from "../../worker/lib/concept-consult/evidence/saju-home.js";
import { loadZiweiChart } from "../../worker/lib/concept-consult/evidence/ziwei.js";
import { seedConceptConsult } from "../../worker/routes/concept-consult.js";

const today = "2026-12-28";
const profile = { birthDate: "1990-05-17", birthTime: "08:30", gender: "female", calendarType: "solar" };
const fact = (evidence, id) => evidence.facts.find((row) => row.id === id);
const seed = (patch = {}, loaders = {}) => seedConceptConsult(product, { profile: { ...profile, ...patch } }, { today, loaders });

test.each([
  ["1990-01-01", "fire"], ["1990-01-03", "metal"], ["1990-01-07", "water"], ["1990-01-09", "earth"], ["1990-01-10", "wood"],
])("%s의 희용신 후보와 개운법 정본에서 %s의 색·방위를 읽는다", (birthDate, expected) => {
  const { pillars } = calculateNatalSaju({ ...profile, birthDate });
  const { power } = buildSajuNatalAnalysis(pillars);
  expect(power.yongshin[0]).toBe(expected);
  const home = buildSajuHomeEvidence({ pillars });
  const { el, direction, color } = ELEMENT_GUIDE[expected];
  expect(home.facts.map((row) => row.id)).toEqual([...CONCEPT_SAJU_HOME_FIELDS]);
  expect(fact(home, "homeBalance").value.focus).toBe(el);
  expect(fact(home, "homePalette").value.traditional).toBe(color);
  expect(fact(home, "homeDirection").value.place).toBe(direction);
  expect(fact(home, "homeRoutine").value).toMatchObject({ entrance: expect.stringContaining("현관문"), air: expect.stringContaining("환기") });
  expect(fact(home, "homePet").value.alternative).toBeTruthy();
  expect(fact(home, "homeRegion").value.first).not.toBe(fact(home, "homeRegion").value.second);
});

test("전택궁·복덕궁과 천이궁을 하나의 명반에서 읽고 장마다 지정된 상담자와 근거만 전달한다", async () => {
  const ziwei = jest.fn(loadZiweiChart);
  expect(validateConceptProduct(product, { evidenceFields: CONCEPT_EVIDENCE_FIELDS })).toEqual([]);
  const seeded = await seed({}, { ziwei });
  expect(ziwei).toHaveBeenCalledTimes(1);
  expect(await seed()).toEqual(seeded);
  const { conceptEvidence: evidence, tasks, systemPrompt } = seeded;
  expect(fact(evidence, "ziweiHomeStars").detail.main.map(({ name }) => name)).toEqual(["자미", "천상"]);
  expect(fact(evidence, "ziweiRestStars").detail.main.map(({ name }) => name)).toEqual(["천기", "거문"]);
  expect(fact(evidence, "ziweiTravelPalace").detail.palace).toBe("천이궁");
  expect(fact(evidence, "homeBalance").value).toMatchObject({ day: "임수", focus: "수", season: "여름" });
  expect(systemPrompt).toContain("윤달과 네오");
  expect(systemPrompt).not.toMatch(/하우스|상승궁|행성/);
  expect(tasks).toHaveLength(12);
  for (const [i, chapter] of product.chapters.entries()) {
    const { prompt } = tasks[i];
    expect(prompt).toContain(chapter.master === "neo" ? "담당 상담자: 네오" : "담당 상담자: 윤달");
    const facts = JSON.parse(prompt.split("[근거 묶음]\n")[1]).facts;
    expect(facts.map((row) => row.label).sort()).toEqual(chapter.evidence.map((id) => fact(evidence, id).label).sort());
  }
});

test("출생 시각을 모르면 자미두수 계산과 시주를 생략해도 장별 사주 근거가 남는다", async () => {
  const ziwei = jest.fn();
  const unknown = await seed({ birthTimeUnknown: true }, { ziwei });
  expect(unknown).toEqual(await seed({ birthTime: "" }, { ziwei }));
  expect(ziwei).not.toHaveBeenCalled();
  expect(unknown.conceptEvidence.unknown).toEqual(["birthTime"]);
  expect(unknown.conceptEvidence.facts.some(({ id }) => id === "hourPillar" || id.startsWith("ziwei"))).toBe(false);
  for (const task of unknown.tasks) {
    expect(task.prompt).toContain("세 기둥으로만");
    expect(task.evidence.filter((id) => fact(unknown.conceptEvidence, id)).length).toBeGreaterThanOrEqual(2);
  }
  await expect(seed({ birthTime: "35:00" })).rejects.toMatchObject({ status: 400 });
  expect(() => buildSajuHomeEvidence({ pillars: {} })).toThrow();
});

test.each([true, false])("첫 장은 집의 배치보다 타고난 기질과 맞는 환경을 먼저 읽는다 (생시 입력 %s)", async (known) => {
  const { tasks, systemPrompt } = await seed({ birthTimeUnknown: !known });
  const first = tasks[0];
  expect(first.id).toBe("temperament");
  const labels = JSON.parse(first.prompt.split("[근거 묶음]\n")[1]).facts.map(({ label }) => label);
  expect(labels).toEqual(expect.arrayContaining(["일간", "월주", "월지와 계절", "오행 분포", "십성 분포"]));
  expect(first.evidence.some((id) => id.startsWith("home"))).toBe(false);
  expect(first.prompt).toContain("집 이야기는 마지막 문단에서만");
  expect(first.prompt).toContain("사람들 사이에서");
  expect(systemPrompt).toContain("첫 문장은 따로 읽어도");
  expect(systemPrompt).not.toContain("집 안의 한 장면에서 출발");
});

test("맛보기는 일간만, 유료 결과 요약은 저장된 방위와 색·오늘 할 일만 쓰고 매력 달은 제외한다", async () => {
  const ziwei = jest.fn();
  const preview = await buildConceptPreviewFacts({ product, input: { ...profile, hasBirthTime: true, targetDate: today }, loaders: { ziwei } });
  expect(preview.map(({ id }) => id)).toEqual(["dayMaster"]);
  expect(ziwei).not.toHaveBeenCalled();
  const { conceptEvidence, product: saved } = await seed();
  const evidence = { ...conceptEvidence, timing: [{ id: "monthLuck", value: [{ month: "2027-05", dohwa: true }] }] };
  expect(conceptSummary({ product: saved, evidence })).toEqual({
    verdict: "잠들기 전 시선이 고요해지는 집", detail: "깊은 남색 · 북쪽", action: fact(evidence, "homeRoutine").value.today,
    years: [], months: [],
  });
});
