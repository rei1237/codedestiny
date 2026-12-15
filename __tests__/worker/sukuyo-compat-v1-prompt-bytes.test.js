/** @jest-environment node */
// 2026-11-08 판 2 도입 뒤에도 판 1(값 없는 진행 중 상담)이 받는 프롬프트 바이트는 그대로여야 한다. 모킹 없이 실제 빌더를 해시한다.
// 2026-12-16 consultation-voice 2.4-0 의도 변경: 공통 레이어(추론 계약·페르소나·소단락·자미 맥락)의 면책·유보 지시를 걷어 내 모든 판의 해시를 다시 쟀다.
// 계산 context 에 현재 계절이 들어가므로 날짜를 고정한다.
import { jest } from "@jest/globals";
import { __sukuyoCompatibilityAiTestUtils as utils } from "../../worker/routes/sukuyo-compatibility-ai.js";

const BODY = {
  consultationType: "compatibility",
  personA: { name: "나", gender: "female", birthDate: "1993-07-21", calendarType: "solar" },
  personB: { name: "상대", gender: "male", birthDate: "1990-03-08", calendarType: "solar" },
  relationshipType: "연인",
  topic: "전체 궁합",
  question: "이 관계를 오래 이어가려면 무엇을 조심해야 할까요?",
};

afterEach(() => jest.useRealTimers());

it("V1 prompt bytes stay identical for in-flight sessions", async () => {
  const { createHash } = await import("node:crypto");
  const sha = text => createHash("sha256").update(String(text)).digest("hex");
  const input = utils.normalizeInput(BODY);
  const calculation = await utils.calculateSukuyo(input);
  jest.useFakeTimers({ now: new Date("2026-11-08T03:00:00Z"), doNotFake: ["nextTick", "setImmediate"] });
  const groups = Object.fromEntries(utils.SUKUYO_SECTION_GROUPS.map(group => [group.id, sha(utils.buildSectionGroupPrompt(input, calculation, group))]));
  const personal = utils.normalizeInput({ ...BODY, consultationType: "personal", personB: undefined });
  const hashes = {
    ...groups,
    summary: sha(utils.buildSummaryPrompt(input, calculation)),
    first: sha(utils.buildFirstPrompt(input, calculation)),
    personal: personal.ok ? sha(utils.buildFirstPrompt(personal, await utils.calculateSukuyo(personal))) : "invalid",
    system: sha(utils.SYSTEM_PROMPT),
    jsonSystem: sha(utils.COMPATIBILITY_JSON_SYSTEM_PROMPT),
  };
  expect(hashes).toEqual({
    essence: "d3ddbf893de6ecd65b572624be01c4bb8f11e85c4eedb2103e6056953e23deae",
    attraction: "79552bef874852f370717be7f89c164da9de88546d6730d021bddf154824b86a",
    flow: "36a3a867edc7fe64ca2c2beffacca9b96e32c875a2d65d6f1405605036b09785",
    karma: "cc3821605669ef2ad637776c270d4d7008c41a1bed3f9e68de8b22224e20a0f8",
    outlook: "eb40951da72e3b5d9f6b5133ca175e20a431389c050bbb7245f41d009f6bcfef",
    summary: "459ddc6c31948c9c715aaedd0d3966ad5dce83a85d39eafcd1ebb1daba48e3f7",
    first: "2bbaa81fbce4a196ee1d4d219c91aedbe27bcf567dba0ab9512dc2d635a31b6a",
    personal: "b7bab124de7f15bc897c47a83e0f68d0a6761f6a62199c23f560f0418b9141c8",
    system: "2df0f0a5adf68fd28f3ca7237df5582073ad2d013af321dab8a43029fc009d8e",
    jsonSystem: "2813c609bc68dffab1503919ad6520968580eed14330a857ed4a54df8ac0b1f9",
  });
});
