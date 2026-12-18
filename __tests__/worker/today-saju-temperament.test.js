/**
 * @jest-environment node
 */
// 오늘의 사주 카드의 타고난 결 한 줄(saju.temperament, 3-1b). 네트워크·DB·LLM 0.
// - 한국어 허브 화면에서 4판(고정 판정 판)이 팔리기 시작한 뒤에만 붙고, 원본은 종합 사주·상담과 같은 월령 기준 일간 성향이다.
// - 그 전, 다른 로케일, 영냥이 근거 경로에는 없고 오늘 판정(tier·headline·body)은 바뀌지 않는다.
import { READING_EDITIONS, STATIC_JUDGEMENT_EDITION } from "../../lib/consultation/reading-edition.mjs";
import { buildTemperamentParts } from "../../lib/saju/temperament-headline.mjs";
import { buildTodayFortunes } from "../../worker/routes/fortune-today.js";
import { calculateLifeBookAiSaju } from "../../worker/lib/life-book-ai-saju.js";

const START = Date.parse(READING_EDITIONS.find(({ edition }) => edition === STATIC_JUDGEMENT_EDITION).startsAt);
const today = { year: 2026, month: 12, day: 18 };
const input = { year: 1990, month: 5, day: 14, hour: 9, minute: 30, timeUnknown: false, birthDate: "1990-05-14", birthTime: "09:30", calendarType: "solar", gender: "female" };
const card = async (options) => (await buildTodayFortunes({}, input, today, options)).saju;

test("4판 뒤 한국어 허브에만 타고난 결 한 줄이 붙고, 판정은 그대로다", async () => {
  const after = await card({ hub: true, remedy: true, now: START });
  const before = await card({ hub: true, remedy: true, now: START - 1 });
  const natal = calculateLifeBookAiSaju({ birthDate: "1990-05-14", birthTime: "09:30", birthTimeUnknown: false, calendarType: "solar", gender: "female" });
  const parts = buildTemperamentParts({ dayStem: natal.dayPillar[0], monthBranch: natal.monthPillar[1] });
  expect(after.temperament).toEqual({ label: parts.label, line: parts.scene });
  expect(before.temperament).toBeUndefined();
  const { temperament, ...rest } = after;
  expect(rest).toEqual(before);
});

test("다른 로케일·영냥이 근거 경로에는 없다", async () => {
  expect((await card({ hub: true, remedy: false, now: START })).temperament).toBeUndefined();
  expect((await card({ wantDetail: true, now: START })).temperament).toBeUndefined();
});
