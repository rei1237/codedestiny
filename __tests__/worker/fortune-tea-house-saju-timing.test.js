/**
 * @jest-environment node
 *
 * 운명 찻집 사주: ① 시기 질문의 근거 테이블(timingFacts)이 실제로 프롬프트에 실리는지
 * ② LLM 섹션 하나가 부실해도 아홉 섹션 전부가 폴백으로 갈아치워지지 않는지 검증한다.
 *
 * 🔴 절대 규칙 1 — 과금 LLM 실호출 없이 gemini 모듈을 목으로 대체한다.
 */

import { jest } from "@jest/globals";
// Multi-part stress fixture; the default one-part contract has separate coverage.
const timeoutPolicy = jest.requireActual('../../worker/lib/sync-llm-timeout.js');
jest.unstable_mockModule('../../worker/lib/sync-llm-timeout.js', () => ({ ...timeoutPolicy, PAID_LLM_PARTS_PER_REQUEST: 4 }));

import createResultStore from "../fixtures/fortune-tea-result-store.cjs";
import teaFixtures from '../fixtures/fortune-tea-llm-payload.cjs';

const USER_ID = "64f0a1b2c3d4e5f678901288";
// 황금 계피차(금전운) 규칙의 정본 섹션 제목 — 개수(12)와 문구가 프롬프트·검증기·폴백에 함께 전파된다.
const SECTION_TITLES = [
  "타고난 결 — 내 명식의 돈 그릇",
  "첫 잔 — 돈 걱정이 놓인 자리",
  "마음의 물길 — 재성을 살리고 새게 하는 십성",
  "잘 풀리는 결 — 돈이 들어오는 방식",
  "삐걱대는 결 — 소비가 새는 패턴",
  "지금 이 시기 — 금전 흐름이 움직이는 지점",
  "돈을 지키는 현실 기준",
  "찻집의 처방 — 지킬 돈과 써도 되는 돈",
  "월별 흐름 — 석 달 동안 돈의 물길",
  "관계 처방 — 돈 앞에서 지킬 관계의 선",
  "실행 체크리스트 — 지출 전에 확인할 것",
  "연이의 한마디",
];

let handleFortuneTeaHouseRoutes;
let callGeminiTextMock;

function createFakeCollection() {
  return {
    async findOne() { return null; },
    async insertOne(doc) { return { insertedId: doc?._id }; },
    async updateOne() { return { matchedCount: 0, upsertedCount: 1 }; },
    async deleteOne() { return { deletedCount: 0 }; },
    find() { return { sort: () => ({ limit: () => ({ toArray: async () => [] }) }), toArray: async () => [] }; },
  };
}

const fakeCollections = new Map();
const fakeDb = {
  collection(name) {
    if (!fakeCollections.has(name)) fakeCollections.set(name, name === "fortune_tea_house_results" ? createResultStore() : createFakeCollection());
    return fakeCollections.get(name);
  },
};

function chainStub(result) {
  const chain = { select: () => chain, sort: () => chain, limit: () => chain, lean: async () => result, exec: async () => result };
  return chain;
}

function modelStub() {
  return {
    findOne: () => chainStub(null),
    findById: () => chainStub(null),
    find: () => chainStub([]),
    exists: async () => null,
    create: async (doc) => doc,
    updateOne: async () => ({ matchedCount: 0 }),
  };
}

// 어댑터(sajuAdapter.ts)가 엔진 대운 목록을 축약해 보내는 형태 그대로.
const DAEWOON_ROWS = Array.from({ length: 9 }, (_, index) => ({
  label: `${20 + index * 10}세 대운`,
  pillar: ["갑자", "을축", "병인", "정묘", "무진", "기사", "경오", "신미", "임신"][index],
  startAge: 20 + index * 10,
  startYear: 2000 + index * 10,
  endYear: 2009 + index * 10,
  isCurrent: index === 2,
}));

function consultBody(overrides = {}) {
  return {
    consultationMode: "saju",
    attemptId: "saju-timing-1",
    selectedTeaCupId: "gold-cinnamon",
    selectedTeaCupName: "황금 계피차",
    selectedTeaCupTopic: "금전운",
    question: "대체 언제쯤 내가 하는 일에서 돈다운 돈을 벌 수 있을까?",
    birthDate: "1990-03-14",
    birthTime: "09:30",
    gender: "여성",
    draftResult: {
      consultationMode: "saju",
      saju: {
        available: true,
        pillars: {
          year: "경오",
          month: "기묘",
          day: "정축",
          hour: "을사",
        },
        daewoon: DAEWOON_ROWS,
        usefulGodEvidence: { yong: "wood", hee: ["wood", "fire"], gi: ["metal"], strength: "weak" },
      },
    },
    ...overrides,
  };
}

async function postConsult(body, env = {}) {
  const response = await handleFortuneTeaHouseRoutes(new Request("https://example.com/api/fortune-tea-house/consult", {
    method: "POST",
    headers: { "content-type": "application/json", 'cf-connecting-ip': body.attemptId },
    body: JSON.stringify(body),
  }), { NODE_ENV: "test", GEMINIF_API_KEY: "test-key", ...env });
  return { status: response.status, payload: await response.json() };
}

beforeAll(async () => {
  jest.unstable_mockModule("../../worker/lib/auth.js", () => ({
    getCurrentUser: jest.fn(async () => ({ userId: USER_ID, role: "admin" })),
    getOptionalUserFromRequest: jest.fn(async () => ({ userId: USER_ID, role: "admin" })),
  }));
  jest.unstable_mockModule("../../worker/lib/db.js", () => ({
    connectDb: jest.fn(async () => undefined),
    mongoose: { connection: { db: fakeDb } },
    resetMongooseConnection: jest.fn(async () => undefined),
    requestPoolRecovery: jest.fn(async () => undefined),
    resolveMongoDbName: jest.fn(() => "test"),
    withMongoRetry: jest.fn(async (env, fn) => fn()),
    isTransientMongoError: jest.fn(() => false),
  }));
  jest.unstable_mockModule("../../worker/lib/paid-feature-access.js", () => ({
    PAID_FEATURE_ACCESS_USER_PROJECTION: {},
    canAccessPaidFeature: jest.fn(async (userId, featureKey) => ({ allowed: true, reason: "license_active", userId, featureKey, pricing: null })),
  }));
  jest.unstable_mockModule("../../worker/lib/models.js", () => ({
    PaidExecutionRecord: modelStub(),
    PointHistory: modelStub(),
    MonthlyCreditLedger: modelStub(),
    Payment: modelStub(),
    User: modelStub(),
    LlmResponseCache: {},
  }));
  jest.unstable_mockModule("../../worker/routes/billing.js", () => ({
    handleBillingRoutes: jest.fn(async () => new Response(JSON.stringify({ ok: true, data: {} }), { status: 200, headers: { "content-type": "application/json" } })),
    BILLING_SNAPSHOT_USER_PROJECTION: {},
  }));
  callGeminiTextMock = jest.fn(async () => ({ ok: false, error: "blocked" }));
  jest.unstable_mockModule("../../worker/lib/gemini.js", () => ({ callGeminiText: callGeminiTextMock }));

  const mod = await import("../../worker/routes/fortune-tea-house.js");
  handleFortuneTeaHouseRoutes = mod.handleFortuneTeaHouseRoutes;
});

beforeEach(() => {
  // LLM resolves immediately in this suite; its losing group deadline must not
  // keep the Node test process alive. This suite checks content, not timeouts.
  jest.useFakeTimers({ doNotFake: ['Date', 'performance', 'nextTick', 'queueMicrotask', 'setImmediate', 'clearImmediate'] });
  fakeCollections.clear();
  callGeminiTextMock.mockReset();
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe("운명 찻집 사주 — 시기 근거 테이블", () => {
  // 세운은 입춘(2월 4일 전후)에 바뀐다. 1월은 아직 지난해 간지다.
  test.each([
    ["입춘 전", "2027-01-15T03:00:00Z", 2026],
    ["입춘 뒤", "2027-03-01T03:00:00Z", 2027],
  ])("대운·다년 세운이 프롬프트의 timingFacts 로 전달된다 (%s)", async (_label, now, sewoonYear) => {
    jest.useFakeTimers({ now: new Date(now), doNotFake: ['performance', 'nextTick', 'queueMicrotask', 'setImmediate', 'clearImmediate'] });
    callGeminiTextMock.mockImplementation(async () => ({ ok: false, error: "blocked" }));

    await postConsult(consultBody());

    expect(callGeminiTextMock.mock.calls.length).toBeGreaterThan(0);
    const prompt = JSON.parse(callGeminiTextMock.mock.calls[0][1]);
    const timingFacts = prompt.sajuFactInput?.timingFacts;
    expect(timingFacts).toBeTruthy();
    // 대운은 최대 8행까지만 싣는다(초안이 9행을 줘도).
    expect(timingFacts.daewoonRows).toHaveLength(8);
    expect(timingFacts.daewoonRows[0]).toMatchObject({ pillar: "갑자", startYear: 2000, endYear: 2009 });
    expect(timingFacts.daewoonRows.some((row) => row.isCurrent === true)).toBe(true);
    // 세운은 지금의 사주 해부터 +5년, 총 6행.
    expect(timingFacts.sewoonRows).toHaveLength(6);
    expect(timingFacts.sewoonRows[0].year).toBe(sewoonYear);
    timingFacts.sewoonRows.forEach((row) => expect(row.pillar).toMatch(/^[가-힣]{2}$/));
    // 대운이 있으면 구간(PERIOD) 해상도까지 답할 수 있다.
    expect(timingFacts.resolution).toBe("PERIOD");
    expect(timingFacts.availableYears).toContain(2027);
    expect(prompt.guestReading.todayKst).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(prompt.guestReading.guests.length).toBeGreaterThan(0);
    expect(prompt.guestReading.guests.length).toBeLessThanOrEqual(12);
    expect(prompt.guestReading.guests.filter(guest => guest.evidence.element === "wood").every(guest => guest.grade === "yong")).toBe(true);
    expect(prompt.sajuFactInput.myeongsikFacts.guestManifest).toBeUndefined();
  });

  test("대운이 없으면 해상도가 연 단위로 내려간다", async () => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: false, error: "blocked" }));

    await postConsult(consultBody({
      attemptId: "saju-timing-none",
      draftResult: { consultationMode: "saju", saju: { available: true } },
    }));

    const prompt = JSON.parse(callGeminiTextMock.mock.calls[0][1]);
    const timingFacts = prompt.sajuFactInput?.timingFacts;
    expect(timingFacts.daewoonRows).toHaveLength(0);
    expect(timingFacts.resolution).toBe("YEAR");
    expect(timingFacts.rule).toContain("실제로 있는 연도");
  });
});

describe("운명 찻집 사주 — 섹션 부분 병합", () => {
  test('all required sections complete across requests and preserve original pillars and timing facts', async () => {
    const body = consultBody({ attemptId: 'saju-complete-parts' });
    const long = (label) => Array.from({length: 17}, (_, index) => `${label} 사례 ${index}에서는 일간과 오행, 십성의 계산 근거를 확인합니다. ${label} 검토 ${index}의 재성, 비겁, 소비, 금전, 투자, 30일 계획은 대운과 세운의 주어진 구간을 기준으로 현실의 수입과 지출을 비교하며 해석하는 예시입니다.`).join('\n');
    let mismatched = false;
    callGeminiTextMock.mockImplementation(async (_env, raw) => {
      const output = JSON.parse(JSON.stringify(teaFixtures.buildLlmPayload('three')).replace(/펜타클 10|황제|컵 5/g, '입력 명식').replace(/카드/g, '명식'));
      output.saju = { title: '명식과 금전의 흐름', summary: long('요약'), oneLineAdvice: '지출 기록으로 작은 기준을 확인하세요.', pillars: { day: '잘못된 계산' }, deepSections: SECTION_TITLES.map((title, index) => ({ id: 'llm-' + index, title, body: long(title) })) };
      output.saju.guests = [{ id: "invented", grade: "gi" }];
      output.saju.usefulGodEvidence = { yong: "metal", gi: ["wood"] };
      if (!mismatched && JSON.parse(raw).groupRule.exactSectionTitle === SECTION_TITLES[0]) {
        mismatched = true;
        output.saju.deepSections[0].body = '경금은 정관입니다. ' + output.saju.deepSections[0].body;
      }
      return { ok: true, provider: 'gemini', text: JSON.stringify(output) };
    });
    let response;
    for (let wave = 0; wave < 12; wave += 1) {
      response = await postConsult(body);
      if (response.status !== 202 || response.payload.retryable === false) break;
    }
    const saved = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    expect({ status: response.status, quality: saved.generationCheckpoint.qualityError }).toEqual({ status: 200, quality: undefined });
    expect(response.payload.result.saju.deepSections.map(section => section.title)).toEqual(SECTION_TITLES);
    expect(response.payload.result.saju.pillars).toEqual(body.draftResult.saju.pillars);
    expect(response.payload.result.saju.daewoon).toEqual(DAEWOON_ROWS);
    expect(response.payload.result.saju.usefulGodEvidence).toEqual(body.draftResult.saju.usefulGodEvidence);
    expect(response.payload.result.saju.guests.length).toBeGreaterThan(0);
    expect(response.payload.result.saju.guests.some(guest => guest.id === "invented")).toBe(false);
    // S16: 근거와 어긋난 문장은 그룹을 다시 생성하지 않고 그 문장만 뺀다(이전 19회 → 18회).
    expect(callGeminiTextMock).toHaveBeenCalledTimes(18);
    expect(response.payload.result.saju.deepSections[0].body).not.toContain('경금은 정관');
  });
  test("일부 섹션만 부실해도 나머지 LLM 섹션은 살아남는다", async () => {
    const strongBody = (title) => Array.from({ length: 16 }, (_, i) => `${title}의 ${i + 1}번째 검토는 입력된 명식의 재성과 일간, 오행을 확인하고 실제 지출의 순서를 비교하는 연습입니다. ${title} 사례 ${i + 1}에서는 단정하지 않고 30일 안에 확인할 수 있는 금전 기록을 근거로 소비와 투자의 선택을 나누어 살펴봅니다.`).join('\n');
    const weakBody = "이 대목은 조금 더 살펴보면 좋겠습니다. 마음이 머무는 자리를 천천히 확인해 보세요. 오늘은 여기까지만 짚어 둡니다.";
    const deepSections = SECTION_TITLES.map((title, index) => ({
      id: `llm-${index + 1}`,
      title,
      body: index % 2 === 0 ? strongBody(title) : weakBody,
    }));

    callGeminiTextMock.mockImplementation(async () => ({
      ok: true,
      provider: "gemini",
      model: "gemini-2.5-flash",
      text: JSON.stringify({ saju: { deepSections } }),
    }));

    const { status, payload } = await postConsult(consultBody({ attemptId: "saju-partial-merge" }));

    expect(status).toBe(202);
    expect(payload.result).toBeUndefined();
    const first = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    const sections = first.generationCheckpoint.parts;
    expect(sections['saju-section-0'].saju.deepSections[0].body).toBe(strongBody(SECTION_TITLES[0]));
    expect(sections['saju-section-1'].saju.deepSections[0].body).toBe(weakBody);
    await postConsult(consultBody({ attemptId: 'saju-partial-merge' }));
    const next = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    expect(next.generationCheckpoint.parts['saju-section-0']).toEqual(sections['saju-section-0']);
    expect(next.generationCheckpoint.attempts['saju-section-0']).toBe(1);
    expect(next.generationCheckpoint.parts['saju-section-1'].saju.deepSections[0].body).toBe(weakBody);
    expect(next.generationCheckpoint.attempts['saju-section-1']).toBe(1);
  });
});

describe("운명 찻집 사주 — 신살 사실 블록(SAJU_SHINSAL_FACTS_V1)", () => {
  const HEADER = "[신살 계산값";
  const QUOTE_SECTION = 2;
  const WEAK_SECTION = 5;
  const headerCount = (raw) => raw.split(HEADER).length - 1;
  const withoutBlock = (raw) => JSON.stringify({ ...JSON.parse(raw), shinsalFacts: undefined }, null, 2);
  const long = (label) => Array.from({ length: 17 }, (_, index) => `${label} 사례 ${index}에서는 일간과 오행, 십성의 계산 근거를 확인합니다. ${label} 검토 ${index}의 재성, 비겁, 소비, 금전, 투자, 30일 계획은 대운과 세운의 주어진 구간을 기준으로 현실의 수입과 지출을 비교하며 해석하는 예시입니다.`).join('\n');

  // 블록이 실린 프롬프트에는 한 섹션이 그 줄을 그대로 인용하고, 한 섹션은 첫 시도만 실패한다(재생성 경로).
  function installMock() {
    const run = { prompts: [], quote: "" };
    let failServed = false;
    callGeminiTextMock.mockImplementation(async (_env, raw) => {
      run.prompts.push(raw);
      const prompt = JSON.parse(raw);
      if (!failServed && prompt.groupRule?.exactSectionTitle === SECTION_TITLES[WEAK_SECTION]) {
        failServed = true;
        return { ok: false, error: "provider_busy" };
      }
      const output = JSON.parse(JSON.stringify(teaFixtures.buildLlmPayload('three')).replace(/펜타클 10|황제|컵 5/g, '입력 명식').replace(/카드/g, '명식'));
      const deepSections = SECTION_TITLES.map((title, index) => ({ id: 'llm-' + index, title, body: long(title) }));
      const line = String(prompt.shinsalFacts || "").split("\n").find(row => row.startsWith("- "));
      if (line) {
        run.quote = `${SECTION_TITLES[QUOTE_SECTION]} 대목에서 서버가 계산한 신살은 ${line.slice(2)} 입니다.`;
        deepSections[QUOTE_SECTION].body = `${run.quote}\n${deepSections[QUOTE_SECTION].body}`;
      }
      output.saju = { title: '명식과 금전의 흐름', summary: long('요약'), oneLineAdvice: '지출 기록으로 작은 기준을 확인하세요.', deepSections };
      return { ok: true, provider: 'gemini', text: JSON.stringify(output) };
    });
    return run;
  }

  async function runWaves(attemptId, envForWave, body = consultBody({ attemptId })) {
    const statuses = [];
    const callsAfterWave = [];
    let response;
    for (let wave = 0; wave < 12; wave += 1) {
      response = await postConsult(body, envForWave(wave));
      statuses.push(response.status);
      callsAfterWave.push(callGeminiTextMock.mock.calls.length);
      if (response.status !== 202 || response.payload.retryable === false) break;
    }
    const saved = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    return { response, statuses, callsAfterWave, checkpoint: saved.generationCheckpoint };
  }

  test("켠 뒤 만든 상담은 신살을 고정하고, 재개·재생성 요청 모두 블록을 한 번 싣고 OFF 와 호출 수가 같다", async () => {
    const offRun = installMock();
    const off = await runWaves("saju-shinsal-pin", () => ({}));
    expect(off.response.status).toBe(200);
    expect(off.checkpoint.shinsalFacts).toBeUndefined();
    expect(offRun.prompts.every(raw => headerCount(raw) === 0)).toBe(true);

    fakeCollections.clear();
    callGeminiTextMock.mockReset();
    const onRun = installMock();
    const env = { SAJU_SHINSAL_FACTS_V1: "tea-house" };
    const on = await runWaves("saju-shinsal-pin", () => env);
    expect(on.statuses.every(status => status === 202 || status === 200)).toBe(true);
    expect({ status: on.response.status, quality: on.checkpoint.qualityError }).toEqual({ status: 200, quality: undefined });
    expect(on.checkpoint.shinsalFacts).toBe("shinsal-facts-v1");
    expect(on.checkpoint.request.teaPromptRevision).toBe(10);
    expect(onRun.prompts.every(raw => JSON.parse(raw).adviceRule.includes("요청한 기간"))).toBe(true);
    expect(onRun.prompts).toHaveLength(offRun.prompts.length);
    expect(on.statuses).toEqual(off.statuses);
    expect(onRun.prompts.every(raw => headerCount(raw) === 1)).toBe(true);
    const weakPrompts = onRun.prompts.filter(raw => JSON.parse(raw).groupRule?.exactSectionTitle === SECTION_TITLES[WEAK_SECTION]);
    expect(weakPrompts.length).toBeGreaterThanOrEqual(2);
    // 블록 키만 빼면 OFF 프롬프트와 바이트가 같고, 늘어난 길이는 키 한 줄뿐이다.
    const block = JSON.parse(onRun.prompts[0]).shinsalFacts;
    const keyLine = `  "shinsalFacts": ${JSON.stringify(block)},\n`;
    onRun.prompts.forEach((raw, index) => {
      expect(withoutBlock(raw)).toBe(offRun.prompts[index]);
      expect(raw.length - offRun.prompts[index].length).toBe(keyLine.length);
    });
    // 블록을 인용한 본문이 출력 검사를 지나 그대로 전달된다.
    expect(onRun.quote).not.toBe("");
    expect(on.response.payload.result.saju.deepSections[QUOTE_SECTION].body).toContain(onRun.quote);
    expect(off.response.payload.result.saju.deepSections[QUOTE_SECTION].body).not.toContain(HEADER);
    // 완료 뒤 같은 시도의 재요청은 저장본을 돌려준다(409·재생성 없음).
    const replay = await postConsult(consultBody({ attemptId: "saju-shinsal-pin" }), env);
    expect(replay.status).toBe(200);
    expect(callGeminiTextMock).toHaveBeenCalledTimes(onRun.prompts.length);
  });

  test("플래그를 켜기 전에 시작한 상담은 이어지는 요청에서 켜져도 블록을 싣지 않는다", async () => {
    const run = installMock();
    const legacy = await runWaves("saju-shinsal-legacy", wave => (wave === 0 ? {} : { SAJU_SHINSAL_FACTS_V1: "tea-house" }));
    expect(legacy.response.status).toBe(200);
    expect(legacy.checkpoint.shinsalFacts).toBeUndefined();
    expect(run.prompts.length).toBeGreaterThan(legacy.callsAfterWave[0]);
    expect(run.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
  });

  test("고정된 상담도 플래그를 끄면 다음 요청부터 블록을 빼고 끝까지 전달한다", async () => {
    const run = installMock();
    const killed = await runWaves("saju-shinsal-kill", wave => (wave === 0 ? { SAJU_SHINSAL_FACTS_V1: "true" } : { SAJU_SHINSAL_FACTS_V1: "" }));
    expect(killed.response.status).toBe(200);
    expect(killed.checkpoint.shinsalFacts).toBe("shinsal-facts-v1");
    const firstWave = killed.callsAfterWave[0];
    expect(firstWave).toBeGreaterThan(0);
    expect(run.prompts.slice(0, firstWave).every(raw => headerCount(raw) === 1)).toBe(true);
    expect(run.prompts.length).toBeGreaterThan(firstWave);
    expect(run.prompts.slice(firstWave).every(raw => headerCount(raw) === 0)).toBe(true);
  });

  test("다른 소비처 id 만 켜져 있으면 찻집은 고정하지 않는다", async () => {
    const run = installMock();
    const other = await runWaves("saju-shinsal-other", () => ({ SAJU_SHINSAL_FACTS_V1: "neo,new-year" }));
    expect(other.response.status).toBe(200);
    expect(other.checkpoint.shinsalFacts).toBeUndefined();
    expect(run.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
  });

  // 성향 묶음(TRAIT_PROFILE_V2 'tea-house', 2026-12-17 2-3a): 새 한국어 사주 상담만 checkpoint 에 묶음과 answer-voice-v6 을 남긴다.
  describe("성향 묶음(TRAIT_PROFILE_V2)", () => {
    const ON = { TRAIT_PROFILE_V2: "tea-house", CONSULTATION_ANSWER_VOICE_V1: "true" }, OFF = { ...ON, TRAIT_PROFILE_V2: "" };
    const systems = () => callGeminiTextMock.mock.calls.map(([, , options]) => options.systemPrompt);

    test("새 상담은 묶음을 한 번 저장해 스위치를 꺼도 그대로 쓰고, 빠진 성향만 완성본에 보탠다", async () => {
      const run = installMock();
      const on = await runWaves("saju-trait-pack", wave => (wave === 0 ? ON : OFF));
      expect(on.response.status).toBe(200);
      expect(on.checkpoint.answerVoice).toBe("answer-voice-v6");
      expect(Object.keys(on.checkpoint.traitPacks)).toEqual(["self"]);
      const { lead } = on.checkpoint.traitPacks.self;
      const evidence = run.prompts.map(raw => JSON.parse(raw).traitEvidence);
      expect(evidence.every(lines => lines[0].startsWith("[타고난 성향"))).toBe(true);
      expect(evidence.filter(lines => lines.some(line => line.startsWith(`- 대표 성향: ${lead}`)))).toHaveLength(1);
      expect(systems().every(text => text.includes("answer-voice-v6"))).toBe(true);
      const { saju } = on.response.payload.result;
      expect(saju.summary.startsWith("먼저 어떤 분인지부터 말할게요.")).toBe(true);
      expect(saju.summary).toContain(on.checkpoint.parts["saju-summary"].saju.summary);
      expect(saju.deepSections.map(section => section.title)).toEqual(SECTION_TITLES);
    });

    test("스위치를 켜기 전에 시작한 상담과 다른 언어 상담은 예전 지시문으로 끝난다", async () => {
      const run = installMock();
      const legacy = await runWaves("saju-trait-legacy", wave => (wave === 0 ? OFF : ON));
      expect(legacy.response.status).toBe(200);
      expect(legacy.checkpoint).not.toHaveProperty("traitPacks");
      expect(run.prompts.every(raw => !raw.includes("traitEvidence"))).toBe(true);
      expect(systems().every(text => !text.includes("answer-voice-v6"))).toBe(true);
      expect(legacy.response.payload.result.saju.summary).not.toContain("먼저 어떤 분인지부터");
      const { __fortuneTeaHouseTestUtils: utils } = await import("../../worker/routes/fortune-tea-house.js");
      const { request, fallback, groups } = legacy.checkpoint;
      expect(utils.teaSajuTraitMeta(ON, request, fallback, groups, "en")).toEqual({});
      expect(utils.teaSajuTraitMeta(ON, request, fallback, groups, "ko").traitPacks.self.opening).toBe("saju-summary");
    });

    test("묶음이 없는 지시문은 기준 커밋과 바이트가 같고, 궁합은 두 사람의 성향을 나눠 싣는다", async () => {
      jest.useFakeTimers({ now: new Date("2026-12-17T03:00:00Z") });
      const { __fortuneTeaHouseTestUtils: utils } = await import("../../worker/routes/fortune-tea-house.js");
      const { createHash } = await import("node:crypto");
      const saju = (year, month, day, hour) => ({ available: true, title: "명식", summary: "요약", pillars: { year, month, day, hour }, daewoon: [] });
      const me = saju("경오", "신사", "경진", "신사"), you = saju("무진", "정사", "을해", "신사");
      const built = (consultationMode, sajuReportVersion) => {
        const request = utils.normalizeRequest({ attemptId: "a", selectedTeaCupId: "star-black-tea", selectedTeaCupName: "별가루 홍차", selectedTeaCupTopic: "진로", question: "이직해도 될까요?", birthDate: "1990-05-15", birthTime: "10:30", gender: "여성", consultationMode, sajuReportVersion });
        const fallback = utils.normalizeDraftResult({ consultationMode, saju: me, ...(consultationMode === "saju" ? {} : { sajuCompatibility: { available: true, user: { name: "나", saju: me }, partner: { name: "상대", saju: you } } }) }, request);
        return { request, fallback, groups: utils.buildTeaCheckpointGroups(request, fallback) };
      };
      const hash = ({ request, fallback, groups }) => createHash("sha256").update(groups.map(group => utils.buildUserPrompt(request, fallback, 0, "", group)).join("\n")).digest("hex").slice(0, 16);
      // 기준 커밋 b4a46ba2e1 에서 잰 값(새 사주 리포트·기존 사주·사주 궁합).
      expect([hash(built("saju", "saju-specialist-v2")), hash(built("saju")), hash(built("sajuCompatibility"))]).toEqual(["6a37807327969e03", "deab23abc179a38b", "5a98f55d7e67a530"]);
      const pair = built("sajuCompatibility");
      const { self, partner } = utils.teaSajuTraitMeta(ON, pair.request, pair.fallback, pair.groups, "ko").traitPacks;
      expect(self.opening).toBe("saju-summary");
      expect(pair.groups.find(group => group.key === partner.opening).sectionTitle).toMatch(/^상대방의 사주/);
      expect(partner.lead).not.toBe(self.lead);
    });
  });
});

describe("운명 찻집 사주 — 액땜 카드(SAJU_REMEDY_FACTS_V1)", () => {
  const HEADER = "[액땜 방법";
  const PRESCRIPTION = 7;
  const headerCount = (raw) => raw.split(HEADER).length - 1;
  const isPrescription = (raw) => JSON.parse(raw).groupRule?.exactSectionTitle === SECTION_TITLES[PRESCRIPTION];
  const withoutBlock = (raw) => JSON.stringify({ ...JSON.parse(raw), remedyFacts: undefined }, null, 2);
  const long = (label) => Array.from({ length: 17 }, (_, index) => `${label} 사례 ${index}에서는 일간과 오행, 십성의 계산 근거를 확인합니다. ${label} 검토 ${index}의 재성, 비겁, 소비, 금전, 투자, 30일 계획은 대운과 세운의 주어진 구간을 기준으로 현실의 수입과 지출을 비교하며 해석하는 예시입니다.`).join('\n');

  // '찻집의 처방' 그룹은 첫 시도만 실패해 재생성 경로에서도 블록이 그대로 실리는지 본다. 블록이 실리면 그 방법을 처방 본문에 인용한다.
  function installMock() {
    const run = { prompts: [], quote: "" };
    let failServed = false;
    callGeminiTextMock.mockImplementation(async (_env, raw) => {
      run.prompts.push(raw);
      if (!failServed && isPrescription(raw)) {
        failServed = true;
        return { ok: false, error: "provider_busy" };
      }
      const output = JSON.parse(JSON.stringify(teaFixtures.buildLlmPayload('three')).replace(/펜타클 10|황제|컵 5/g, '입력 명식').replace(/카드/g, '명식'));
      const deepSections = SECTION_TITLES.map((title, index) => ({ id: 'llm-' + index, title, body: long(title) }));
      const methods = String(JSON.parse(raw).remedyFacts || "").match(/방법: ([^/\n]+)/);
      if (methods) {
        run.quote = `이번 달 처방으로는 ${methods[1].trim()} 가운데 한두 가지를 생활 속에서 먼저 해 보세요. 헌혈은 헌혈 기준과 그날 컨디션을 먼저 확인하세요.`;
        deepSections[PRESCRIPTION].body = `${run.quote}\n${deepSections[PRESCRIPTION].body}`;
      }
      output.saju = { title: '명식과 금전의 흐름', summary: long('요약'), oneLineAdvice: '지출 기록으로 작은 기준을 확인하세요.', deepSections };
      return { ok: true, provider: 'gemini', text: JSON.stringify(output) };
    });
    return run;
  }

  async function runWaves(attemptId, envForWave, body = consultBody({ attemptId })) {
    const statuses = [];
    const callsAfterWave = [];
    let response;
    for (let wave = 0; wave < 12; wave += 1) {
      response = await postConsult(body, envForWave(wave));
      statuses.push(response.status);
      callsAfterWave.push(callGeminiTextMock.mock.calls.length);
      if (response.status !== 202 || response.payload.retryable === false) break;
    }
    const saved = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    return { response, statuses, callsAfterWave, saved, checkpoint: saved.generationCheckpoint };
  }

  async function getDetail(resultId, env = {}) {
    const response = await handleFortuneTeaHouseRoutes(new Request(`https://example.com/api/fortune-tea-house/results/${encodeURIComponent(resultId)}`, {
      method: "GET",
      headers: { 'cf-connecting-ip': resultId },
    }), { NODE_ENV: "test", GEMINIF_API_KEY: "test-key", ...env });
    return { status: response.status, payload: await response.json() };
  }

  test("켠 뒤 만든 상담은 케이스를 고정하고, '찻집의 처방' 프롬프트에만 블록을 싣고, 결과·재열람에 카드 데이터를 남긴다", async () => {
    const offRun = installMock();
    const off = await runWaves("saju-remedy-pin", () => ({}));
    expect(off.response.status).toBe(200);
    expect(off.checkpoint.remedyFacts).toBeUndefined();
    expect(off.response.payload.result.remedyCases).toBeUndefined();
    expect(offRun.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
    const offKeyExtras = callGeminiTextMock.mock.calls.map(call => call[2]?.cache?.keyExtra);

    fakeCollections.clear();
    callGeminiTextMock.mockReset();
    const onRun = installMock();
    const env = { SAJU_REMEDY_FACTS_V1: "tea-house" };
    const on = await runWaves("saju-remedy-pin", () => env);
    expect(on.statuses.every(status => status === 202 || status === 200)).toBe(true);
    expect({ status: on.response.status, quality: on.checkpoint.qualityError, code: on.response.payload.code }).toEqual({ status: 200, quality: undefined, code: undefined });
    expect(on.checkpoint.remedyFacts).toBe("remedy-facts-v1");
    expect(on.checkpoint.remedyCases).toMatchObject({ valid: true, locale: "ko" });
    expect(on.checkpoint.remedyCases.cases.length).toBeGreaterThan(0);
    // 호출 수·상태 흐름·캐시 keyExtra 는 OFF 와 같고, 블록은 '찻집의 처방' 그룹(재생성 포함)에만 한 번 실린다.
    expect(onRun.prompts).toHaveLength(offRun.prompts.length);
    expect(on.statuses).toEqual(off.statuses);
    expect(callGeminiTextMock.mock.calls.map(call => call[2]?.cache?.keyExtra)).toEqual(offKeyExtras);
    const prescriptionPrompts = onRun.prompts.filter(isPrescription);
    expect(prescriptionPrompts.length).toBeGreaterThanOrEqual(2);
    onRun.prompts.forEach((raw, index) => {
      expect(headerCount(raw)).toBe(isPrescription(raw) ? 1 : 0);
      expect(withoutBlock(raw)).toBe(offRun.prompts[index]);
      if (!isPrescription(raw)) expect(raw).toBe(offRun.prompts[index]);
    });
    const block = JSON.parse(prescriptionPrompts[0]).remedyFacts;
    expect(block.length).toBeLessThanOrEqual(500);
    expect(prescriptionPrompts[0].length - offRun.prompts[onRun.prompts.indexOf(prescriptionPrompts[0])].length).toBe(`  "remedyFacts": ${JSON.stringify(block)},\n`.length);
    // 블록 방법을 인용한 처방 본문이 출력 검사를 지나 그대로 전달된다.
    expect(onRun.quote).not.toBe("");
    expect(on.response.payload.result.saju.deepSections[PRESCRIPTION].body).toContain(onRun.quote);
    expect(off.response.payload.result.saju.deepSections[PRESCRIPTION].body).not.toContain("이번 달 처방으로는");
    // 결과 응답·저장본·결과 상세 API 가 같은 케이스를 돌려준다(재계산·LLM 호출 없음).
    expect(on.response.payload.result.remedyCases).toEqual(on.checkpoint.remedyCases);
    expect(on.saved.result.remedyCases).toEqual(on.checkpoint.remedyCases);
    const calls = callGeminiTextMock.mock.calls.length;
    const detail = await getDetail(on.saved.resultId, env);
    expect(detail.status).toBe(200);
    expect(detail.payload.result.remedyCases).toEqual(on.checkpoint.remedyCases);
    // 플래그를 꺼도 저장된 카드 데이터는 그대로 다시 열린다.
    expect((await getDetail(on.saved.resultId, { SAJU_REMEDY_FACTS_V1: "" })).payload.result.remedyCases).toEqual(on.checkpoint.remedyCases);
    const replay = await postConsult(consultBody({ attemptId: "saju-remedy-pin" }), env);
    expect(replay.status).toBe(200);
    expect(replay.payload.result.remedyCases).toEqual(on.checkpoint.remedyCases);
    expect(callGeminiTextMock).toHaveBeenCalledTimes(calls);
  });

  test("플래그를 켜기 전에 시작한 상담은 이어지는 요청에서 켜져도 블록·카드가 없다", async () => {
    const run = installMock();
    const legacy = await runWaves("saju-remedy-legacy", wave => (wave === 0 ? {} : { SAJU_REMEDY_FACTS_V1: "tea-house" }));
    expect(legacy.response.status).toBe(200);
    expect(legacy.checkpoint.remedyFacts).toBeUndefined();
    expect(legacy.checkpoint.remedyCases).toBeUndefined();
    expect(run.prompts.length).toBeGreaterThan(legacy.callsAfterWave[0]);
    expect(run.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
    expect(legacy.response.payload.result.remedyCases).toBeUndefined();
    expect(legacy.saved.result.remedyCases).toBeUndefined();
  });

  test("고정된 상담도 플래그를 끄면 블록은 빠지지만, 이미 계산된 카드 데이터는 결과에 남는다", async () => {
    const run = installMock();
    const killed = await runWaves("saju-remedy-kill", wave => (wave === 0 ? { SAJU_REMEDY_FACTS_V1: "true" } : { SAJU_REMEDY_FACTS_V1: "" }));
    expect(killed.response.status).toBe(200);
    expect(killed.checkpoint.remedyFacts).toBe("remedy-facts-v1");
    // 첫 요청은 앞 그룹만 만들고 '찻집의 처방' 그룹은 뒤 요청에서 만든다 — 그때는 꺼져 있다.
    expect(run.prompts.slice(0, killed.callsAfterWave[0]).some(isPrescription)).toBe(false);
    expect(run.prompts.some(isPrescription)).toBe(true);
    expect(run.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
    expect(killed.response.payload.result.remedyCases).toEqual(killed.checkpoint.remedyCases);
  });

  test("다른 소비처 id 만 켜져 있으면 찻집은 고정하지 않는다", async () => {
    const run = installMock();
    const other = await runWaves("saju-remedy-other", () => ({ SAJU_REMEDY_FACTS_V1: "heukwol,new-year" }));
    expect(other.response.status).toBe(200);
    expect(other.checkpoint.remedyFacts).toBeUndefined();
    expect(run.prompts.every(raw => headerCount(raw) === 0)).toBe(true);
    expect(other.response.payload.result.remedyCases).toBeUndefined();
  });
});

describe("운명 찻집 사주 — 명식 계산 근거", () => {
  // 음력 작은달 30일처럼 양력 검사만 통과한 날짜는 명식 계산이 닫힌 채(available:false) 올라온다.
  // 그 초안으로 상담문이 완성되면 일간·오행·대운 없는 리포트에 100코인이 청구된다.
  test.each([
    ["초안이 아예 없을 때", undefined],
    ["명식이 닫힌 초안일 때", { consultationMode: "saju", saju: { available: false } }],
  ])("%s 유료 사주 상담은 생성 전에 멈춘다", async (_label, draftResult) => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: true, provider: "gemini", text: "{}" }));

    const { status, payload } = await postConsult({
      ...consultBody({ attemptId: `saju-basis-${draftResult ? "closed" : "none"}` }),
      draftResult,
    });

    expect({ status, ok: payload.ok }).toEqual({ status: 422, ok: false });
    expect(payload.message).toContain("사주 명식");
    expect(callGeminiTextMock).not.toHaveBeenCalled();
  });
});

describe("운명 찻집 사주 궁합 — 두 사람 명식 계산 근거", () => {
  // 궁합은 화면이 궁합 폼의 '나' 값을 최상위 birthDate 로 복사해 보내므로 본인 명식은 draft.saju,
  // 상대 명식은 draft.sajuCompatibility.partner.saju 로 올라온다. 상대가 닫히면 프롬프트에서
  // partnerProfile 자체가 빠져 "두 사람의 결" 이 본인 명식 하나로 창작된다.
  function compatConsultBody(attemptId, draftResult) {
    return {
      ...consultBody({ attemptId }),
      consultationMode: "sajuCompatibility",
      sajuCompatibility: {
        user: { name: "나", birthDate: "1990-03-14", birthTime: "09:30", calendarType: "solar", gender: "여성" },
        partner: { name: "상대", birthDate: "1992-08-08", birthTime: "14:00", calendarType: "solar", gender: "남성" },
        relationshipType: "연인",
        focus: "관계의 흐름",
      },
      draftResult,
    };
  }

  function compatDraft({ user = true, partner = true, block = user && partner }) {
    return {
      consultationMode: "sajuCompatibility",
      saju: { available: user, pillars: { year: "경오", month: "기묘", day: "정축", hour: "을사" } },
      sajuCompatibility: {
        available: block,
        user: { name: "나", saju: { available: user, dayMaster: "정(화)" } },
        partner: { name: "상대", saju: { available: partner, dayMaster: "병(화)" } },
      },
    };
  }

  test.each([
    ["초안이 아예 없을 때", "none", undefined],
    ["상대 명식이 닫혔을 때", "partner-closed", compatDraft({ partner: false })],
    ["본인 명식이 닫혔을 때", "user-closed", compatDraft({ user: false })],
    // 두 명식은 채워 놓고 궁합 블록만 닫은 위조 페이로드 — 이게 통과하면 상대 이름·일간을 본문에서
    // 대조하는 유일한 값 게이트(라우트 3434행)가 통째로 꺼진 채 생성된다.
    ["궁합 블록만 닫혔을 때", "block-closed", compatDraft({ block: false })],
  ])("%s 유료 사주 궁합 상담은 생성 전에 멈춘다", async (_label, attemptKey, draftResult) => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: true, provider: "gemini", text: "{}" }));

    const { status, payload } = await postConsult(compatConsultBody(`saju-compat-basis-${attemptKey}`, draftResult));

    expect({ status, ok: payload.ok }).toEqual({ status: 422, ok: false });
    expect(payload.message).toContain("사주 명식");
    expect(callGeminiTextMock).not.toHaveBeenCalled();
  });

  test("두 사람 명식이 모두 열린 궁합 초안은 그대로 생성으로 넘어간다", async () => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: true, provider: "gemini", text: "{}" }));

    const { status } = await postConsult(compatConsultBody("saju-compat-basis-ok", compatDraft({})));

    expect(status).not.toBe(422);
    expect(callGeminiTextMock.mock.calls.length).toBeGreaterThan(0);
  });

  test("궁합 상담은 신살 플래그를 전부 켜도 고정하지 않고 블록도 싣지 않는다", async () => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: true, provider: "gemini", text: "{}" }));

    await postConsult(compatConsultBody("saju-compat-shinsal", compatDraft({})), { SAJU_SHINSAL_FACTS_V1: "true" });

    const saved = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    expect(saved.generationCheckpoint.shinsalFacts).toBeUndefined();
    expect(callGeminiTextMock.mock.calls.length).toBeGreaterThan(0);
    expect(callGeminiTextMock.mock.calls.every(call => !call[1].includes("[신살 계산값"))).toBe(true);
  });

  test("궁합 상담은 액땜 플래그를 전부 켜도 고정하지 않고 블록도 싣지 않는다", async () => {
    callGeminiTextMock.mockImplementation(async () => ({ ok: true, provider: "gemini", text: "{}" }));

    await postConsult(compatConsultBody("saju-compat-remedy", compatDraft({})), { SAJU_REMEDY_FACTS_V1: "true" });

    const saved = await fakeDb.collection('fortune_tea_house_results').find({}).next();
    expect(saved.generationCheckpoint.remedyFacts).toBeUndefined();
    expect(saved.generationCheckpoint.remedyCases).toBeUndefined();
    expect(callGeminiTextMock.mock.calls.length).toBeGreaterThan(0);
    expect(callGeminiTextMock.mock.calls.every(call => !call[1].includes("[액땜 방법"))).toBe(true);
  });
});


test("tea-v2 derives server facts, ignores forged client pillars and snapshots calculation policy", async () => {
  callGeminiTextMock.mockImplementation(async () => ({ok:false,error:"blocked"}));
  const body=consultBody({consultationVersion:"tea-v2",attemptId:"tea-v2-server-facts",birthTimeUnknown:true,
    draftResult:{saju:{available:true,pillars:{day:"위조명식"},daewoon:[{pillar:"위조대운",startYear:1234}]}}});
  const {status}=await postConsult(body);
  expect([202,503]).toContain(status);
  expect(callGeminiTextMock.mock.calls.length).toBeGreaterThan(0);
  const prompt=JSON.parse(callGeminiTextMock.mock.calls[0][1]);
  expect(callGeminiTextMock.mock.calls[0][2].cache.keyExtra).toContain("yeoni-evidence-v2");
  expect(JSON.stringify(prompt)).not.toContain("위조명식");
  expect(JSON.stringify(prompt)).not.toContain("위조대운");
  const saved=await fakeDb.collection('fortune_tea_house_results').find({}).next();
  expect(saved.generationCheckpoint.fallback.calculationSnapshot.policy.policyVersion).toBe("local-mean-minute-shift23-v1");
  expect(saved.generationCheckpoint.fallback.saju.pillars.find(p=>p.key==="hour").available).toBe(false);
});
