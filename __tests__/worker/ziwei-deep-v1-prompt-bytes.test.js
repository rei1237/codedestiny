/** @jest-environment node */
// 2026-11-08 판 2 도입 뒤에도 판 1 심화 리포트가 받는 장 프롬프트 바이트는 그대로여야 한다. 판 2는 질문을 1장에서만 다룬다.
// 2026-12-16 consultation-voice 10·11항: 모든 마스터 페르소나와 공통 계약에 확신·신비로움·중복 금지 줄을 더해 해시를 다시 쟀다.
import { createHash } from "node:crypto";
import { buildZiweiDeepChapterPrompt, ZIWEI_DEEP_CHAPTERS, ZIWEI_DEEP_TRAIT_CHAPTERS } from "../../worker/lib/ziwei-deep-report-prompt.mjs";

const sha = (text) => createHash("sha256").update(String(text)).digest("hex");
const chart = { lifePalace: "명궁", bodyPalace: "부부궁", palaces: [{ name: "명궁", mainStars: ["자미"], earthlyBranch: "자", brightness: { 자미: "묘" } }, { name: "재백궁", mainStars: ["무곡"], earthlyBranch: "진" }], fourTransformations: {} };
const birth = { name: "검사", gender: "female", birthDate: "1993-07-21", birthTime: "09:00", calendarType: "solar" };
const QUESTION = "올해 이직을 해도 될까요?";
const consultation = { topic: "직업", question: QUESTION };

it("V1 deep chapter prompt bytes stay identical", () => {
  const hashes = Object.fromEntries(ZIWEI_DEEP_CHAPTERS.map((chapter) => [chapter.id, sha(buildZiweiDeepChapterPrompt(chart, birth, chapter, consultation, "ko"))]));
  hashes["overview:none"] = sha(buildZiweiDeepChapterPrompt(chart, birth, ZIWEI_DEEP_CHAPTERS[0], null, "ko"));
  expect(hashes).toEqual({
    overview: "cf9338afbd2016f29e272a6bfbb08519b3b9c5f987b5e0a68f2e646f84fc158a", ming: "184c16ae34df53f7a410b67bcb1d533ae9b6db37cf0869e64d324766705a03b8",
    siblings: "84f75df3e3a667cdb6b11a6a9b86cbb9fa952eaf68b35ec3cf3d6ad32fe5fad5", spouse: "2042331e09cfbeff57e2b6d2fc7469b6672fa633d5f722e946551a98a55f0ae7",
    children: "b3d54de24872033549350e5c7d343c001209a3837e6abe26d1ac1d660c95c687", wealth: "c76a76243451fd9a46a12eb8218e97066f0412c30ff3d1280a2eccbe6dc559f9",
    health: "85a978b6f1f137ea5a9a27ffce3d5f85524385d2f330fdacff1dc6dc10014143", travel: "fd76067176c00e083583e0ac6c35478a54600e19e624835c2bbaebb5958162c6",
    friends: "eaa75a6171f6063e91ccab3b79b8cb9db692c2d14e5398368814d94f818e6d5c", career: "8394a98ad79aea005d04ceda5c209edf62daa61ae2ffcfc823a17acc8358e537",
    property: "b85aa2f40f89559082ee02b114f3d33322ee3e128388e383498ccd4b9d8444ff", fortune: "e59500a9a47d47217ee03d7d4d916d7c76b6630495e4e58abd93cd2cc88670bd",
    parents: "248b48998fbcc9958eaa5248181bbfc8ac3fe228e791b2b5f618ef65309420d7", sihua: "cef47838b95faa4fc9c34890b748b48f0a679a8fa4f4205016bf5d5b5a00f2d7",
    masterplan: "8158de131d481bfa0797c5225789a67a964fd84e48cf1004aab3a9ce6df90046", "overview:none": "15314c88c4298e53583835f8bc1c5387d97e360be940f2eceabcfa1f299a4171",
  });
});

it("V2 quotes the question only in the first chapter, which opens with innate nature", () => {
  const [overview, ...rest] = ZIWEI_DEEP_CHAPTERS;
  const first = buildZiweiDeepChapterPrompt(chart, birth, overview, consultation, "ko", { planVersion: 2 });
  expect(first).toContain(QUESTION);
  expect(first).toContain("타고난 본성");
  for (const chapter of rest) expect(buildZiweiDeepChapterPrompt(chart, birth, chapter, consultation, "ko", { planVersion: 2 })).not.toContain(QUESTION);
});

// 2026-12-17 2-4b: 성향 묶음이 없는 판 2 리포트(이미 산 리포트)의 지시문. 값은 묶음을 넣기 직전 소스(6f5835ca93)에서 쟀다.
it("V2 prompts without a trait pack stay byte for byte, and a pack adds traits and timing facts", async () => {
  const prompts = ZIWEI_DEEP_CHAPTERS.map((chapter) => buildZiweiDeepChapterPrompt(chart, birth, chapter, consultation, "ko", { planVersion: 2 }));
  expect(sha(prompts.join("\n"))).toBe("325934c32849b0f7cafe6fd215b2b47318f938daaf6453c5e697c4aebd41d756");
  const { calculateZiweiAiChart } = await import("../../worker/lib/ziwei-ai-chart.js");
  const { ziweiTraitProfileV2 } = await import("../../worker/lib/trait-profile/index.js");
  const { buildTraitPack } = await import("../../worker/lib/consultation-trait-pack.js");
  const calc = (birthTimeUnknown) => calculateZiweiAiChart({ birthInfo: { name: "", gender: "female", birthDate: "1990-05-15", birthTime: birthTimeUnknown ? "" : "10:30", birthTimeUnknown, calendarType: "solar", isLeapMonth: false }, topic: "전체", focusArea: "overall", userQuestion: "" }, { year: 2026 });
  const write = (full, id) => buildZiweiDeepChapterPrompt(full, birth, ZIWEI_DEEP_CHAPTERS.find((row) => row.id === id), consultation, "ko", { planVersion: 2, traitPack: buildTraitPack({ profiles: [ziweiTraitProfileV2(full)], chapters: ZIWEI_DEEP_TRAIT_CHAPTERS }) });
  const known = calc(false);
  const first = write(known, "overview"), last = write(known, "masterplan");
  expect(first).toContain("대표 성향: 헌 집을 허물고 새로 짓는 사람 (근거: 자미두수 · 명궁 파군(묘))");
  expect(first).toContain("answer-voice-v6");
  expect(first).toContain("오행국: 화육국");
  expect(first).not.toMatch(/첫 문장에서 그 질문에 직접|있었을 수 있어요|확률·경향/u);
  expect(last).toContain("현재 대한(올해 세는나이 37세): 세는나이 36-45세 · 자녀궁(유) · 주성 천동");
  expect(last).toContain("올해 2026년 유년사화: 화록 천동(자녀궁), 화권 천기(부모궁), 화과 문창(노복궁), 화기 염정(천이궁)");
  // 생시를 모르면 대한·유년궁·자리는 싣지 않고, 성향은 태어난 해의 사화에서만 나온다.
  const blind = write(calc(true), "masterplan");
  expect(blind).toContain("올해 2026년 유년사화: 화록 천동, 화권 천기, 화과 문창, 화기 염정");
  expect(blind).not.toMatch(/현재 대한\(|유년궁:|올해 소한/u);
  expect(write(calc(true), "overview")).toMatch(/근거: 자미두수 · 태어난 해의 사화/u);
});
