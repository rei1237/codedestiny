/** @jest-environment node */

import { describe, expect, it } from "@jest/globals";
import {
  GUARDIAN_FORTUNE_SHARE_TTL_MS,
  createGuardianFortuneShareDraftToken,
  createPaidResultShareSnapshot,
  isRevokedGuardianFortuneShare,
  projectPaidResultShare,
  revokeGuardianFortuneShare,
  createGuardianFortuneShareId,
  createGuardianFortuneShareSnapshot,
  findPublicGuardianFortuneSnapshot,
  isValidGuardianFortuneShareId,
  projectGuardianFortuneShareResult,
  toPublicGuardianFortuneSnapshot,
  verifyGuardianFortuneShareDraftToken,
} from "../../worker/lib/guardian-fortune-share.js";
import { handleFortuneRoutes } from "../../worker/routes/fortune.js";

const ENV = {
  ENABLE_GUARDIAN_FORTUNE_SHARE: "true",
  GUARDIAN_FORTUNE_SHARE_SECRET: "stage10-test-secret",
};
const NOW = new Date("2026-08-02T03:00:00.000Z");
const result = {
  title: "오늘의 흐름을 읽어봤어요",
  openingLine: "오늘은 마음속 우선순위를 천천히 꺼내 보는 흐름이에요.",
  innerState: "겉으로는 차분해 보여도 속으로는 이미 다음 선택의 조건을 정리하고 있는 상태에 가깝습니다.",
  coreReading: "지금의 흐름은 서둘러 결론을 내리기보다, 반복되는 패턴에서 중요한 신호를 골라내는 쪽으로 움직입니다.",
  topicAdvice: "오늘은 작은 행동 하나를 정하고 그 행동이 나에게 어떤 반응을 남기는지 살펴보면 좋습니다.",
  cautionPattern: "상대의 반응을 확인하기 전에 혼자 결론을 크게 키우는 패턴은 잠시 내려놓아 주세요.",
  luckyAction: "메모장에 오늘 꼭 끝낼 일 세 가지를 적고, 첫 번째 일부터 10분만 시작해 보세요.",
  premiumCta: { ctaKey: "life_compass", label: "조작된 외부 링크", targetPath: "https://evil.example", reason: "오늘의 흐름을 더 깊게 살펴볼 수 있어요." },
  shareText: "오늘의 귀인 운세에서 내 흐름을 살펴봤어요.",
};

function createMemorySnapshotModel() {
  const records = [];
  return {
    records,
    findOne(query) {
      return {
        lean: async () => records.find((record) => Object.entries(query).every(([key, value]) => record[key] === value)) || null,
      };
    },
    async updateOne(query, update) {
      const matched = records.filter((record) => Object.entries(query).every(([key, value]) => record[key] === value));
      for (const record of matched) {
        Object.assign(record, update.$set || {});
        for (const key of Object.keys(update.$unset || {})) delete record[key];
      }
      return { matchedCount: matched.length };
    },
    async create(record) {
      if (records.some((item) => item.shareId === record.shareId || (record.sourceRequestId && item.sourceRequestId === record.sourceRequestId))) {
        const error = new Error("duplicate");
        error.code = 11000;
        throw error;
      }
      const saved = { ...record, toObject: undefined };
      records.push(saved);
      return saved;
    },
  };
}

describe("Guardian Fortune Stage 10 share contract", () => {
  it("keeps create and read routes unavailable until both flags are enabled", async () => {
    const createResponse = await handleFortuneRoutes(
      new Request("https://example.test/api/fortune/guardian/share", {
        method: "POST",
        body: JSON.stringify({ shareDraftToken: "not-read-when-disabled" }),
        headers: { "content-type": "application/json" },
      }),
      { ENABLE_GUARDIAN_FORTUNE_API: "true" },
    );
    expect(createResponse.status).toBe(404);

    const readResponse = await handleFortuneRoutes(
      new Request("https://example.test/api/fortune/guardian/share/gf_invalid"),
      { ENABLE_GUARDIAN_FORTUNE_API: "true" },
    );
    expect(readResponse.status).toBe(404);
  });

  it("creates an opaque signed draft token without raw birth input", async () => {
    const token = await createGuardianFortuneShareDraftToken({
      env: ENV,
      requestId: "guardian-request-share-1",
      mode: "yeoni",
      topic: "daily",
      locale: "ko-KR",
      result,
      now: NOW,
    });
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    const verified = await verifyGuardianFortuneShareDraftToken(token, { env: ENV, now: NOW });
    expect(verified.ok).toBe(true);
    expect(JSON.stringify(verified)).not.toMatch(/birthDate|birthTime|concern|evil\.example/);
    expect(verified.payload.result.premiumCta.targetPath).toBe("/destiny-compass");
  });

  it("rejects expired and tampered tokens", async () => {
    const token = await createGuardianFortuneShareDraftToken({ env: ENV, requestId: "guardian-request-share-2", mode: "neo", topic: "love", result, now: NOW });
    await expect(verifyGuardianFortuneShareDraftToken(`${token}tampered`, { env: ENV, now: NOW })).resolves.toMatchObject({ ok: false });
    await expect(verifyGuardianFortuneShareDraftToken(token, { env: ENV, now: new Date(NOW.getTime() + 10 * 60 * 1000 + 1) })).resolves.toMatchObject({ ok: false, errorCode: "GUARDIAN_FORTUNE_SHARE_TOKEN_EXPIRED" });
  });

  it("uses a random share id with a stable public-safe format", () => {
    const first = createGuardianFortuneShareId();
    const second = createGuardianFortuneShareId();
    expect(first).not.toBe(second);
    expect(isValidGuardianFortuneShareId(first)).toBe(true);
    expect(first).not.toMatch(/2026|user|daily|yeoni/);
  });

  it("sanitizes text and remaps CTA paths through the topic allowlist", () => {
    const projected = projectGuardianFortuneShareResult({ ...result, title: "<script>alert(1)</script> 오늘" }, { topic: "love" });
    expect(projected.title).toBe("alert(1) 오늘");
    expect(projected.premiumCta.targetPath).toBe("/love-secret-ai");
    expect(toPublicGuardianFortuneSnapshot({ ...projected, shareId: "gf_123456789012345678901234", mode: "love", topic: "love", createdAt: NOW, expiresAt: new Date(NOW.getTime() + GUARDIAN_FORTUNE_SHARE_TTL_MS), locale: "ko-KR", sourceRequestId: "private" })).not.toHaveProperty("sourceRequestId");
  });

  it("creates one snapshot per request and hides internal fields from public reads", async () => {
    const model = createMemorySnapshotModel();
    const token = await createGuardianFortuneShareDraftToken({ env: ENV, requestId: "guardian-request-share-3", mode: "yeoni", topic: "daily", result, now: NOW });
    const verified = await verifyGuardianFortuneShareDraftToken(token, { env: ENV, now: NOW });
    const first = await createGuardianFortuneShareSnapshot({ draft: verified.payload, requestUrl: "https://code-destiny.com/api/fortune/guardian/share", env: ENV, now: NOW, model });
    const second = await createGuardianFortuneShareSnapshot({ draft: verified.payload, requestUrl: "https://code-destiny.com/api/fortune/guardian/share", env: ENV, now: NOW, model });
    expect(first.reused).toBe(false);
    expect(second.reused).toBe(true);
    expect(model.records).toHaveLength(1);
    expect(first.shareUrl).toContain("/fortune/share/?shareId=gf_");
    expect(await findPublicGuardianFortuneSnapshot({ shareId: first.snapshot.shareId, now: NOW, model })).toMatchObject({ shareId: first.snapshot.shareId, topic: "daily" });
    expect(await findPublicGuardianFortuneSnapshot({ shareId: first.snapshot.shareId, now: new Date(NOW.getTime() + GUARDIAN_FORTUNE_SHARE_TTL_MS + 1), model })).toBeNull();
  });

  it("does not issue a token when the share flag or secret is absent", async () => {
    await expect(createGuardianFortuneShareDraftToken({ env: {}, requestId: "request", mode: "yeoni", topic: "daily", result, now: NOW })).resolves.toBeUndefined();
    await expect(createGuardianFortuneShareDraftToken({ env: { ENABLE_GUARDIAN_FORTUNE_SHARE: "true" }, requestId: "request", mode: "yeoni", topic: "daily", result, now: NOW })).resolves.toBeUndefined();
  });
});

describe("Paid result share (FLOW_V2 STEP 7c)", () => {
  const OWNER = "64f0a1b2c3d4e5f678901234";
  const OTHER = "64f0a1b2c3d4e5f678909999";
  const input = {
    catalogId: "love-now",
    productName: "조작된 상품명",
    summary: "김하늘님과 이준호님은 1995년 4월 12일 오후 3시 20분생의 흐름대로 천천히 가까워지는 관계예요.",
    excerpt: { heading: "김하늘님의 연애 전략", body: "이준호님에게 먼저 짧은 안부를 건네 보세요. ".repeat(20) },
    redactTerms: ["김하늘", "이준호", "나"],
    birthDate: "1995-04-12",
    partnerName: "이준호",
    question: "그 사람이 나를 좋아하나요?",
  };

  it("creates a share, and the recipient view hides names, birth data and the owner", async () => {
    const model = createMemorySnapshotModel();
    const created = await createPaidResultShareSnapshot({ userId: OWNER, input, requestUrl: "https://code-destiny.com/api/fortune/result-share", env: ENV, now: NOW, model });
    expect(created.shareUrl).toContain("/fortune/share/?shareId=gf_");
    expect(model.records[0]).toMatchObject({ kind: "paid_result", ownerUserId: OWNER, status: "active" });
    // 로그인하지 않은 수신자도 같은 공개 읽기로 본다(사용자 인자 없음).
    const view = await findPublicGuardianFortuneSnapshot({ shareId: created.snapshot.shareId, now: NOW, model });
    expect(view).toMatchObject({ kind: "paid_result", catalogId: "love-now", productName: "연애운: 지금 관계와 다가올 인연", title: "연애운: 지금 관계와 다가올 인연" });
    const text = JSON.stringify(view);
    expect(text).not.toMatch(/김하늘|이준호|1995|4월 12일|3시 20분|조작된|그 사람이|ownerUserId|sourceRequestId|64f0a1b2/);
    expect(Array.from(view.summary).length).toBeLessThanOrEqual(160);
    expect(Array.from(view.excerpt.body).length).toBeLessThanOrEqual(300);
    const again = await createPaidResultShareSnapshot({ userId: OWNER, input, requestUrl: "https://code-destiny.com/x", env: ENV, now: NOW, model });
    expect(again).toMatchObject({ reused: true, snapshot: { shareId: created.snapshot.shareId } });
  });

  it("rejects unknown products, empty summaries and sensitive text", () => {
    expect(projectPaidResultShare({ ...input, catalogId: "not-a-product" })).toBeNull();
    expect(projectPaidResultShare({ ...input, summary: "  " })).toBeNull();
    expect(projectPaidResultShare({ ...input, summary: "연락은 010-1234-5678 로 주세요" })).toBeNull();
    expect(projectPaidResultShare({ ...input, summary: "자세한 건 https://example.com 에서" })).toBeNull();
    expect(projectPaidResultShare({ ...input, excerpt: { heading: "첫 장", body: "bit.ly 로 들어와" } })).toBeNull();
    expect(projectPaidResultShare(input)).not.toBeNull();
  });

  it("lets only the owner revoke, and a revoked share is no longer served", async () => {
    const model = createMemorySnapshotModel();
    const { snapshot } = await createPaidResultShareSnapshot({ userId: OWNER, input, requestUrl: "https://code-destiny.com/x", env: ENV, now: NOW, model });
    expect(await revokeGuardianFortuneShare({ shareId: snapshot.shareId, userId: OTHER, model })).toBe(false);
    expect(await findPublicGuardianFortuneSnapshot({ shareId: snapshot.shareId, now: NOW, model })).not.toBeNull();
    expect(await revokeGuardianFortuneShare({ shareId: snapshot.shareId, userId: OWNER, now: NOW, model })).toBe(true);
    expect(await findPublicGuardianFortuneSnapshot({ shareId: snapshot.shareId, now: NOW, model })).toBeNull();
    expect(await isRevokedGuardianFortuneShare({ shareId: snapshot.shareId, model })).toBe(true);
    expect(model.records[0]).not.toHaveProperty("sourceRequestId");
    // 해제 뒤 다시 공유하면 새 링크가 생긴다.
    const reshared = await createPaidResultShareSnapshot({ userId: OWNER, input, requestUrl: "https://code-destiny.com/x", env: ENV, now: NOW, model });
    expect(reshared.reused).toBe(false);
    expect(reshared.snapshot.shareId).not.toBe(snapshot.shareId);
  });

  it("guardian shares without an owner cannot be revoked by anyone", async () => {
    const model = createMemorySnapshotModel();
    const token = await createGuardianFortuneShareDraftToken({ env: ENV, requestId: "guardian-request-share-9", mode: "yeoni", topic: "daily", result, now: NOW });
    const verified = await verifyGuardianFortuneShareDraftToken(token, { env: ENV, now: NOW });
    const { snapshot } = await createGuardianFortuneShareSnapshot({ draft: verified.payload, requestUrl: "https://code-destiny.com/x", env: ENV, now: NOW, model });
    expect(await revokeGuardianFortuneShare({ shareId: snapshot.shareId, userId: OWNER, model })).toBe(false);
  });

  it("requires login to create or revoke a paid share", async () => {
    const env = { ...ENV, ENABLE_GUARDIAN_FORTUNE_API: "true" };
    const create = await handleFortuneRoutes(new Request("https://example.test/api/fortune/result-share", {
      method: "POST", body: JSON.stringify(input), headers: { "content-type": "application/json" },
    }), env);
    expect(create.status).toBe(401);
    const revoke = await handleFortuneRoutes(new Request("https://example.test/api/fortune/result-share/gf_abcdefghijklmnopqrstuvwx/revoke", { method: "POST" }), env);
    expect(revoke.status).toBe(401);
    const disabled = await handleFortuneRoutes(new Request("https://example.test/api/fortune/result-share", { method: "POST", body: "{}" }), { ENABLE_GUARDIAN_FORTUNE_API: "true" });
    expect(disabled.status).toBe(404);
  });
});
