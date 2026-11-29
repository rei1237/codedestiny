/**
 * @jest-environment node
 *
 * 사주 AI 상담이 "결제는 됐는데 결과가 안 나오는" 상태로 굳지 않게 하는 계약을 고정한다.
 *
 * 서버 생성이 중단되면 레코드가 generating 으로 남을 수 있다.
 * 정상적인 백그라운드 생성과 저장 여유 시간을 보호한 뒤, 만료된 잠금만 회수한다.
 * 읽기 시점의 stale 판정과 그 뒤 상태 매핑을 검사한다.
 *
 * requestId 우선순위도 함께 고정한다 — 클라이언트 폴링 키가 이 순서를 그대로 따라야 한다.
 * 이 함수는 6개 AI 상담 핸들러가 공유하는 쓰기 키라 바뀌면 재접속이 다른 멱등키로 돌아 이중 차감이 된다.
 */

let isSajuAIPromptStaleGeneratingExecution;
let resolveSajuAIPromptFailureBilling;
let mapSajuAIExecutionStatus;
let buildSajuAIStatusPayload;
let readAIPromptRequestId;

// 백그라운드 생성과 체크포인트 저장을 보호하는 공용 잠금 계약을 사용한다.
let STALE_MS, GENERATION_MS;

beforeAll(async () => {
  const mod = await import("../../worker/routes/fortune.js");
  ({ GGUL_LEASE_MS: STALE_MS, GGUL_GENERATION_MS: GENERATION_MS } = await import("../../worker/lib/ggul-delivery-context.js"));
  ({
    isSajuAIPromptStaleGeneratingExecution,
    resolveSajuAIPromptFailureBilling,
    mapSajuAIExecutionStatus,
    buildSajuAIStatusPayload,
    readAIPromptRequestId,
  } = mod.__fortuneAccessTestUtils);
});

describe("끊긴 생성 레코드 판정", () => {
  const now = new Date("2026-08-13T00:10:00.000Z");
  const at = (msAgo) => new Date(now.getTime() - msAgo).toISOString();

  test("서버 잠금이 만료된 뒤에도 갱신이 멈춘 generating 은 stale 이다", () => {
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generating", updatedAt: at(STALE_MS + 1000) }, now)).toBe(true);
  });

  test("아직 생성 중일 수 있는 레코드는 건드리지 않는다", () => {
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generating", updatedAt: at(STALE_MS - 1000) }, now)).toBe(false);
  });

  test("백그라운드 생성 예산과 잠금 만료 시점까지는 정상 생성을 보호한다", () => {
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generating", updatedAt: at(GENERATION_MS) }, now)).toBe(false);
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generating", updatedAt: at(STALE_MS) }, now)).toBe(false);
  });

  test("generating 이 아닌 레코드는 대상이 아니다", () => {
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "completed", updatedAt: at(STALE_MS + 60000) }, now)).toBe(false);
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generation_failed", updatedAt: at(STALE_MS + 60000) }, now)).toBe(false);
  });

  test("타임스탬프가 없으면 회수하지 않는다(오탐으로 진행 중인 생성을 죽이지 않는다)", () => {
    expect(isSajuAIPromptStaleGeneratingExecution({ status: "generating" }, now)).toBe(false);
    expect(isSajuAIPromptStaleGeneratingExecution(null, now)).toBe(false);
  });
});

describe("2-스트라이크 환불 판정", () => {
  const now = new Date("2026-08-14T00:10:00.000Z");
  const at = (msAgo) => new Date(now.getTime() - msAgo).toISOString();

  test("읽기로 회수한 중단 기록도 생성 실패 스트라이크로 세지 않는다", () => {
    expect(resolveSajuAIPromptFailureBilling({ status: "generation_failed", error: { code: "STALE_GENERATION_RECOVERED" } }, now).refundOnFailure).toBe(false);
  });

  test("첫 시도의 실패는 환불하지 않는다 — 결제를 보존해야 무료 재시도가 실제로 열린다", () => {
    expect(resolveSajuAIPromptFailureBilling(null, now).refundOnFailure).toBe(false);
    expect(resolveSajuAIPromptFailureBilling({ status: "generating", updatedAt: at(1000) }, now).refundOnFailure).toBe(false);
  });

  test("이미 실패한 기록이 있으면(=재시도) 그 실패는 환불한다", () => {
    const decision = resolveSajuAIPromptFailureBilling({ status: "generation_failed", updatedAt: at(60000) }, now);
    expect(decision.refundOnFailure).toBe(true);
    expect(decision.skipCacheRead).toBe(true);
  });

  test("이미 환불한 실패는 스트라이크로 세지 않는다(재결제가 첫 실패에 즉시 환불되면 안 된다)", () => {
    // requestId 는 질문+명식으로 결정적이라 같은 질문을 재결제하면 같은 레코드를 다시 만난다.
    expect(resolveSajuAIPromptFailureBilling({
      status: "generation_failed",
      error: { code: "GENERATION_FAILED_REFUNDED" },
      updatedAt: at(60000),
    }, now).refundOnFailure).toBe(false);
    expect(resolveSajuAIPromptFailureBilling({
      status: "generation_failed",
      result: { order: { paymentStatus: "REFUNDED" } },
      updatedAt: at(60000),
    }, now).refundOnFailure).toBe(false);
  });

  test("끊긴 generating 은 환불 스트라이크가 아니다 — 다만 오염된 캐시는 건너뛴다", () => {
    // 회수 안내가 "결제 권한은 보존되어 추가 결제 없이 다시 생성"이라고 이미 약속했다.
    const decision = resolveSajuAIPromptFailureBilling({ status: "generating", updatedAt: at(STALE_MS + 1000) }, now);
    expect(decision.refundOnFailure).toBe(false);
    expect(decision.skipCacheRead).toBe(true);
  });
});

describe("회수된 레코드가 클라이언트에 전달되는 모양", () => {
  test("generation_failed 는 failed 로 매핑된다", () => {
    expect(mapSajuAIExecutionStatus("generation_failed")).toBe("failed");
  });

  test("결제가 남아 있으면 retryable 로, 사유 코드·문구를 그대로 내보낸다", () => {
    const payload = buildSajuAIStatusPayload({
      executionId: "exec-1",
      requestId: "saju-ai-prompt:abc",
      status: "generation_failed",
      error: { code: "STALE_GENERATION_RECOVERED", message: "상담 생성이 중간에 끊겨 대기 상태를 정리했어요." },
      result: { order: { paymentStatus: "PAID" } },
    });

    expect(payload.status).toBe("failed");
    // 이 세 필드가 클라이언트의 "추가 결제 없이 다시 생성" 인계 조건이다.
    expect(payload.retryable).toBe(true);
    expect(payload.errorCode).toBe("STALE_GENERATION_RECOVERED");
    expect(payload.errorMessage).toContain("끊겨");
  });

  test("환불까지 끝난 실패는 retryable 이 아니고 환불 코드를 그대로 내보낸다", () => {
    const payload = buildSajuAIStatusPayload({
      executionId: "exec-2",
      requestId: "saju-ai-prompt:def",
      status: "generation_failed",
      error: { code: "GENERATION_FAILED_REFUNDED", message: "generation failed" },
      result: { order: { paymentStatus: "REFUNDED" } },
    });

    expect(payload.status).toBe("failed");
    // 이 두 필드가 클라이언트를 "무료 재생성" 대신 "환불 안내 + 일반 구매 흐름"으로 보낸다.
    expect(payload.retryable).toBe(false);
    expect(payload.errorCode).toBe("GENERATION_FAILED_REFUNDED");
  });
});

describe("requestId 우선순위(폴링 키 정본)", () => {
  test("idempotencyKey 가 requestId 를 이긴다", () => {
    expect(readAIPromptRequestId({ requestId: "saju-ai-prompt:abc", idempotencyKey: "saju-ai-prompt:abc:a0" }))
      .toBe("saju-ai-prompt:abc:a0");
  });

  test("_paymentContext.idempotencyKey 도 requestId 보다 앞선다", () => {
    expect(readAIPromptRequestId({ requestId: "saju-ai-prompt:abc", _paymentContext: { idempotencyKey: "saju-ai-prompt:abc:c1" } }))
      .toBe("saju-ai-prompt:abc:c1");
  });

  test("멱등키가 없으면 requestId 를 쓴다", () => {
    expect(readAIPromptRequestId({ requestId: "saju-ai-prompt:abc" })).toBe("saju-ai-prompt:abc");
  });
});
