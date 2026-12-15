/** @jest-environment node */
// 2026-11-08 판 2 도입 뒤에도 판 1 심화 리포트가 받는 장 프롬프트 바이트는 그대로여야 한다. 판 2는 질문을 1장에서만 다룬다.
// 2026-12-16 consultation-voice 10·11항: 모든 마스터 페르소나와 공통 계약에 확신·신비로움·중복 금지 줄을 더해 해시를 다시 쟀다.
import { createHash } from "node:crypto";
import { buildZiweiDeepChapterPrompt, ZIWEI_DEEP_CHAPTERS } from "../../worker/lib/ziwei-deep-report-prompt.mjs";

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
