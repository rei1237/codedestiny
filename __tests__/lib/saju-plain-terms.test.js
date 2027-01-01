import { DAY_MASTER_KB } from "../../worker/lib/trait-profile/saju-kb.js";
import { REUNION_READING_PRODUCT } from "../../lib/concept-consult/products/reunion-reading.mjs";
import { SUCCESS_PATH_PRODUCT } from "../../lib/concept-consult/products/success-path.mjs";
import { DAY_MASTERS, TEN_GOD_MEANINGS, dayMasterOf, dayMasterPlain, dayMasterSentence, natalTerms, tenGodsIn, tenGodsPlain } from "../../lib/saju/plain-terms.mjs";
import { buildConceptChapterTask } from "../../worker/lib/concept-consult/prompt.js";

const SPREAD = "십성은 겁재 3.2, 편재 1.8, 정관 0.4, 정인 0 흐름으로 읽힙니다.";

test("천간 10개와 십성 10개를 모두 풀고, 한자와 한글을 같은 뜻으로 읽는다", () => {
  expect(Object.keys(DAY_MASTERS).sort()).toEqual(Object.keys(DAY_MASTER_KB).sort());
  expect(Object.keys(TEN_GOD_MEANINGS)).toHaveLength(10);
  for (const [hanja, row] of Object.entries(DAY_MASTERS)) for (const key of [hanja, row.ko, row.name]) expect(dayMasterOf(key)).toBe(row);
  expect(dayMasterSentence(dayMasterOf("丙"))).toBe("당신은 만물을 비추는 태양의 기운을 타고났어요.");
  expect(dayMasterPlain("병화")).toContain("병화 — 만물을 비추는 태양의 기운을 타고난 사람");
  expect([dayMasterOf(""), dayMasterPlain("?")]).toEqual([null, ""]);
});

test("명식에 없는 십성(0)은 빼고 뜻을 붙인다", () => {
  expect(tenGodsIn(SPREAD)).toEqual(["겁재", "편재", "정관"]);
  expect(tenGodsPlain("나에게 상대는 편재, 상대에게 나는 정관")).toBe(`편재 = ${TEN_GOD_MEANINGS.편재} / 정관 = ${TEN_GOD_MEANINGS.정관}`);
});

test("결과 화면 칸은 저장된 근거만 읽고, 두 사람 상품은 상대 일간도 함께 푼다", () => {
  const solo = natalTerms([{ id: "dayMaster", value: "丙" }, { id: "tenGods", value: SPREAD }]);
  expect([solo.me.name, solo.partner, solo.gods.map(({ name }) => name)]).toEqual(["병화", null, ["겁재", "편재", "정관"]]);
  expect(natalTerms([{ id: "pairDayMasters", detail: { me: "병", partner: "신" } }])).toMatchObject({ me: { name: "병화" }, partner: { name: "신금" }, gods: [] });
  expect([natalTerms(undefined), natalTerms([{ id: "guardianDeity", value: "토트" }])]).toEqual([null, null]);
});

test.each([[SUCCESS_PATH_PRODUCT, "tenGods"], [REUNION_READING_PRODUCT, "pairDayMasters"]])("용어는 처음 배정된 장에서만 풀고 뒤에서는 되풀이하지 않게 한다 (%#)", (product, id) => {
  const task = (chapter) => buildConceptChapterTask({ product, chapter, chapterTitle: "제목", evidence: { facts: [], derived: [], timing: [] } });
  const [first, ...rest] = product.chapters.filter((chapter) => chapter.evidence.includes(id));
  const opening = id === "tenGods" ? "이름을 부를 때마다" : "자연의 모습으로 먼저 말하고";
  expect(task(first)).toContain(opening);
  for (const chapter of rest) expect(task(chapter)).not.toContain(opening);
});

test('표시가 저장된 새 사주 묶음의 첫 장에만 일간과 십성을 풀라는 줄이 붙고, 이미 시작한 상담에는 붙지 않는다', async () => {
  const { traitPackLines, TRAIT_PACK_VERSION } = await import('../../worker/lib/consultation-trait-lines.js');
  const { SAJU_TERMS_RULE, SAJU_TERMS_VERSION } = await import('../../lib/saju/plain-terms.mjs');
  const row = { role: 'lead', lines: ['[타고난 성향]', '- 대표'], compact: ['[타고난 성향]'] };
  const pack = (terms) => ({ version: TRAIT_PACK_VERSION, systems: ['saju'], terms, subject: 'self', opening: 'a', lead: '대표', head: '- 대표', rows: { a: row, b: row } });
  const has = (terms, id) => traitPackLines(pack(terms), id).join('\n').includes(SAJU_TERMS_RULE);
  expect([has(SAJU_TERMS_VERSION, 'a'), has(SAJU_TERMS_VERSION, 'b'), has(undefined, 'a')]).toEqual([true, false, false]);
});
