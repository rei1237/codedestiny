/**
 * @jest-environment node
 *
 * POST /api/compat-archive/<astro-synastry|astro-direct-synastry|ziwei-compat|saju-compat-light> — 점성술·자미두수·사주 라이트 궁합 결과의 보관함 저장.
 * 상대가 매번 바뀌는 회당 결제라 requestId 는 셸이 결제마다 새로 만든다. 서버는 그 requestId 가
 * 이 사용자·이 기능의 결제인지 확인한 뒤에만 저장하고, 결제 1건 = 기록 1건이다.
 * POST /api/result-archive/<destiny-compass-*> 도 같은 처리기로 운명의 나침반 심화 3종을 남긴다.
 */

import { withSettle } from "../fixtures/per-use-settle-mock.mjs";
import { jest } from "@jest/globals";

const USER_ID = "507f1f77bcf86cd799439011";
const PROFILE_ID = "card-a";
const REQUEST_ID = "astro-synastry-paid:compat-astro-synastry:abc123def456";
const CARD = {
  userId: USER_ID,
  profileId: PROFILE_ID,
  name: "나의 카드",
  gender: "F",
  birth: { year: 1990, month: 5, day: 6, hour: 7, minute: 8, calType: "solar" },
};

const store = { executions: [] };
const verifyPerUsePayment = jest.fn();
const findOneAndUpdate = jest.fn((filter, update) => ({
  lean: async () => {
    let row = store.executions.find((doc) => doc.userId === filter.userId && doc.executionKey === filter.executionKey);
    if (!row) {
      row = { _id: `exec-${store.executions.length + 1}`, ...update.$setOnInsert };
      store.executions.push(row);
    }
    Object.assign(row, update.$set);
    return row;
  },
}));

let handleCompatResultArchiveRoutes;
let handleResultArchiveRoutes;

beforeAll(async () => {
  await jest.unstable_mockModule("../../worker/lib/db.js", () => ({
    connectDb: async () => ({}),
    withMongoRetry: async (_env, operation) => operation(),
  }));
  await jest.unstable_mockModule("../../worker/lib/auth.js", () => ({
    requireUserFromRequest: async () => ({ userId: USER_ID }),
  }));
  await jest.unstable_mockModule("../../worker/lib/models.js", () => ({
    ProfileCard: {
      findOne: (filter) => ({ lean: async () => (filter.userId === USER_ID && filter.profileId === PROFILE_ID ? CARD : null) }),
    },
    ServiceExecutionTransaction: { findOneAndUpdate },
  }));
  await jest.unstable_mockModule("../../worker/lib/nakshatra-paid-access.js", () => withSettle({
    verifyPerUsePayment,
    logPerUsePaymentProof: () => {},
  }));
  ({ handleCompatResultArchiveRoutes, handleResultArchiveRoutes } = await import("../../worker/routes/compat-result-archive.js"));
});

beforeEach(() => {
  jest.clearAllMocks();
  store.executions = [];
  verifyPerUsePayment.mockResolvedValue({ proven: true, source: "payment", transactionId: "pay-1" });
});

function payload(overrides = {}) {
  return {
    requestId: REQUEST_ID,
    profileId: PROFILE_ID,
    facts: { partnerName: "아이유", relationType: "소울메이트", score: 88, partnerSun: "황소자리", secret: "버린다" },
    sections: [{ title: "사랑", body: "서로의 속도를 존중하면 오래갑니다." }],
    ...overrides,
  };
}

function save(body, slug = "astro-synastry", method = "POST") {
  const request = new Request(`https://example.com/api/compat-archive/${slug}`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
  });
  return handleCompatResultArchiveRoutes(request, {});
}

test("결제가 확인되면 그 결제 requestId 로 보관함 모양으로 저장한다", async () => {
  const response = await save(payload());

  expect(response.status).toBe(200);
  expect(verifyPerUsePayment).toHaveBeenCalledTimes(1);
  expect(verifyPerUsePayment).toHaveBeenCalledWith({}, expect.objectContaining({
    userId: USER_ID,
    featureKey: "compat-astro-synastry",
    requestId: REQUEST_ID,
    requireExisting: true,
  }));
  const [row] = store.executions;
  expect(row).toMatchObject({
    featureKey: "compat-astro-synastry",
    profileId: PROFILE_ID,
    idempotencyKey: REQUEST_ID,
    paymentId: "pay-1",
    retentionUntil: null,
  });
  expect(row.metadata.cardName).toBe("나의 카드");
  expect(row.metadata.archive.targetName).toBe("아이유");
  expect(row.metadata.archive.result.astrologyChart).toEqual({ name: "아이유", relationType: "소울메이트", score: 88, sun: "황소자리" });
  expect(JSON.stringify(row)).not.toContain("버린다");
});

test("결제가 확인되지 않으면 403, DB 장애면 503 이고 저장하지 않는다", async () => {
  verifyPerUsePayment.mockResolvedValue({ proven: false, reason: "NO_EXISTING_CONSUMPTION" });
  expect((await save(payload())).status).toBe(403);
  verifyPerUsePayment.mockResolvedValue({ proven: null, reason: "DB_DEGRADED" });
  expect((await save(payload())).status).toBe(503);
  expect(store.executions).toHaveLength(0);
});

test("이용권 즉시 사용은 기록이 아직 없으면 같은 requestId 로 이용권 사용을 확정한다", async () => {
  verifyPerUsePayment
    .mockResolvedValueOnce({ proven: false, reason: "NO_EXISTING_CONSUMPTION" })
    .mockResolvedValueOnce({ proven: true, source: "pass", transactionId: "ph-1" });

  const response = await save(payload({ accessMethod: "pass" }), "ziwei-compat");

  expect(response.status).toBe(200);
  expect(verifyPerUsePayment).toHaveBeenCalledTimes(2);
  expect(verifyPerUsePayment.mock.calls[1][1]).toMatchObject({ featureKey: "compat-ziwei-compatibility", requestId: REQUEST_ID, profileId: PROFILE_ID });
  expect(verifyPerUsePayment.mock.calls[1][1].requireExisting).toBeUndefined();
  expect(store.executions[0].metadata.accessType).toBe("pass");
  expect(store.executions[0].metadata.archive.result.ziweiChart).toEqual({ name: "아이유", score: 88 });
});

test("사주 라이트 궁합은 30코인 결제를 확인한 뒤 등급·점수와 화면 글을 남긴다", async () => {
  const response = await save(payload({
    facts: { partnerName: "지민", relationType: "연애·결혼", grade: "A", label: "잘 맞는 인연", score: 72, secret: "버린다" },
    sections: [{ title: "🌸 두 사람의 타고난 성향·성격", body: "나 · 무토(戊)\n지민 · 신금(辛)" }],
  }), "saju-compat-light");

  expect(response.status).toBe(200);
  expect(verifyPerUsePayment).toHaveBeenCalledWith({}, expect.objectContaining({
    featureKey: "saju-compat-light",
    coinPrice: 30,
    requestId: REQUEST_ID,
    requireExisting: true,
  }));
  const [row] = store.executions;
  expect(row).toMatchObject({ featureKey: "saju-compat-light", retentionUntil: null });
  expect(row.metadata.archive.targetName).toBe("지민");
  expect(row.metadata.archive.result).toMatchObject({
    title: "사주 라이트 궁합",
    summary: "연애·결혼 · A · 72점",
    facts: { partnerName: "지민", relationType: "연애·결혼", grade: "A", label: "잘 맞는 인연", score: 72 },
  });
  expect(row.metadata.archive.result.sections[0].title).toBe("🌸 두 사람의 타고난 성향·성격");
  expect(JSON.stringify(row)).not.toContain("버린다");
});

test("결제가 다르면 기록도 따로, 같은 결제를 다시 저장하면 1건만 남는다", async () => {
  await save(payload());
  await save(payload({ sections: [{ title: "사랑", body: "다시 저장" }] }));
  expect(store.executions).toHaveLength(1);
  expect(store.executions[0].metadata.archive.result.sections[0].body).toBe("다시 저장");

  await save(payload({ requestId: "astro-synastry-paid:compat-astro-synastry:zzz999yyy888" }));
  expect(store.executions).toHaveLength(2);
});

test("requestId·점수·본문이 없거나 HTML 이 섞이면 400, 모르는 기능은 404, GET 은 405", async () => {
  expect((await save(payload({ requestId: "" }))).status).toBe(400);
  expect((await save(payload({ facts: { partnerName: "아이유" } }))).status).toBe(400);
  expect((await save(payload({ sections: [] }))).status).toBe(400);
  expect((await save(payload({ sections: [{ title: "x", body: "<img src=x>" }] }))).status).toBe(400);
  expect((await save(payload(), "palm")).status).toBe(404);
  expect((await save(null, "astro-synastry", "GET")).status).toBe(405);
  expect(verifyPerUsePayment).not.toHaveBeenCalled();
  expect(store.executions).toHaveLength(0);
});

function saveResult(body, slug = "destiny-compass-crossroads") {
  return handleResultArchiveRoutes(new Request(`https://example.com/api/result-archive/${slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }), {});
}

const COMPASS_REQUEST_ID = "destiny-compass-crossroads:1760000000000-abc1234";

test("심층 관상은 본인 결제 1건에 상담 글만 보존하고 재전송으로 원문을 바꾸지 않는다", async () => {
  const slug = "physiognomy-mayi-deep";
  const requestId = slug + ":1760000000000-first";
  const sections = [{ title: "연이의 편지", body: "이번 주에는 한 가지 약속부터 지켜 보세요." }];
  const body = { requestId, sections, facts: { score: 98, coordinates: [1, 2] }, photo: "example-photo" };
  expect((await saveResult(body, slug)).status).toBe(200);
  expect(verifyPerUsePayment.mock.calls[0][1]).toMatchObject({
    userId: USER_ID, requestId, featureKey: slug, coinPrice: 100, requireExisting: true,
  });
  expect((await saveResult({ requestId, sections: [{ title: "수정", body: "다른 사진의 풀이" }] }, slug)).status).toBe(200);
  expect(store.executions).toHaveLength(1);
  expect(store.executions[0]).toMatchObject({ featureKey: slug, retentionUntil: null, paymentId: "pay-1" });
  const { result } = store.executions[0].metadata.archive;
  expect(result.facts).toEqual({});
  expect(result.sections).toEqual(sections);
  expect(JSON.stringify(store.executions)).not.toMatch(/example-photo|coordinates/);
});

test("심층 관상은 사진, 빈 본문, 결제 증빙이 없는 요청을 저장하지 않는다", async () => {
  const slug = "physiognomy-mayi-deep";
  const requestId = slug + ":1760000000000-second";
  expect((await saveResult({ requestId, sections: [] }, slug)).status).toBe(400);
  expect((await saveResult({ requestId, sections: [{ body: "data:image/png;base64,test" }] }, slug)).status).toBe(400);
  expect(verifyPerUsePayment).not.toHaveBeenCalled();
  verifyPerUsePayment.mockResolvedValueOnce({ proven: false });
  expect((await saveResult({ requestId, sections: [{ body: "결제하지 않은 결과" }] }, slug)).status).toBe(403);
  expect(store.executions).toHaveLength(0);
});

test("운명의 나침반 갈림길은 결제 requestId 를 확인한 뒤 프로필 카드 없이도 저장한다", async () => {
  const response = await saveResult({
    requestId: COMPASS_REQUEST_ID,
    facts: { optionA: "이직", optionB: "잔류", recommended: "이직", score: 74, scoreA: 74, scoreB: 61 },
    sections: [{ title: "이직 · 추천", body: "총 기운 74" }],
  });

  expect(response.status).toBe(200);
  expect(verifyPerUsePayment.mock.calls[0][1]).toMatchObject({ featureKey: "destiny-compass-crossroads", requestId: COMPASS_REQUEST_ID, requireExisting: true });
  const [row] = store.executions;
  expect(row.featureKey).toBe("destiny-compass-crossroads");
  expect(row.metadata.archive).toMatchObject({ title: "운명의 나침반 · 갈림길", targetName: "이직 vs 잔류", summary: "이직 · 74점" });
  expect(row.metadata.archive.result.facts).toEqual({ optionA: "이직", optionB: "잔류", recommended: "이직", score: 74, scoreA: 74, scoreB: 61 });
});

test("나침반 시뮬레이션도 이용권 즉시 사용을 같은 requestId 로 확정하고, 궁합 기능 이름은 받지 않는다", async () => {
  verifyPerUsePayment
    .mockResolvedValueOnce({ proven: false, reason: "NO_EXISTING_CONSUMPTION" })
    .mockResolvedValueOnce({ proven: true, source: "pass", transactionId: "ph-2" });
  const body = { requestId: COMPASS_REQUEST_ID, accessMethod: "pass", facts: { score: 62, d30: 58, d90: 66, y1: 71 }, sections: [{ title: "30일", body: "58" }] };

  expect((await saveResult(body, "destiny-compass-future-sim")).status).toBe(200);
  expect(verifyPerUsePayment.mock.calls[1][1]).toMatchObject({ featureKey: "destiny-compass-future-sim" });
  expect(store.executions[0].metadata.archive.summary).toBe("지금 기운 62");

  expect((await saveResult(body, "astro-synastry")).status).toBe(404);
  expect((await save(payload(), "destiny-compass-life-voyage")).status).toBe(404);
});
