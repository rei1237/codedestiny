"use client";

// 사주 고급 궁합 입력 화면. prepare → (필요하면) runBillingCoinGate → 첫 /generate 로 상담을 만든 뒤 결과 화면으로 넘긴다.
// 🔴 결제 복귀(usePaidResume)도 게이트를 다시 타지 않고 같은 코어(startGeneration)를 부른다 — 재과금 방지.
// 🔴 월정석은 성공 전달 뒤에만 차감한다: buildBillingGateInput 이 deferUsage + apply_after_success 를 싣는다.
import { useEffect, useRef, useState, type FormEvent } from "react";
import PersonFields from "./PremiumPersonFields";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  primePaymentEligibility,
  runBillingCoinGate,
} from "@/app/_lib/billing-client";
import { FLOW_V2 } from "@/lib/flow-v2/flags.mjs";
import { usePaymentSheetGate } from "@/app/consultations/[slug]/_flow-v2/PaymentSheet";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { friendlyErrorMessage } from "@/app/_lib/friendly-error";
import { runAccessCheckWithTransientRetry } from "@/app/_lib/consultationResultPolling";
import {
  API_BASE,
  CHAPTER_TOTAL,
  FEATURE_AMOUNT_KRW,
  FEATURE_COST,
  FEATURE_KEY,
  FEATURE_MEMBERSHIP_CREDIT_COST,
  FEATURE_REASON,
  LOGIN_REQUIRED_MESSAGE,
  PAYMENT_CANCELLED_MESSAGE,
  PAYMENT_VERIFY_FAILED_MESSAGE,
  RELATION_OPTIONS,
  SERVER_ERROR_MESSAGE,
  buildInputPayload,
  createIdempotencyKey,
  emptyPerson,
  postJson,
  readPremiumPrefill,
  resultHref,
  runPremiumGeneration,
  type PremiumInput,
  type RelationType,
  type SessionPayload,
} from "./_lib/premium-delivery";
import { buildCompatInviteUrl, takeReceivedCompatInvite } from "./_lib/compat-invite";
import styles from "./premium.module.css";

type InputPayload = ReturnType<typeof buildInputPayload>;
type Status = "idle" | "checking" | "payment" | "starting" | "error";

const asRecord = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {});
const toText = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const toNumber = (value: unknown, fallback: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

// 🔴 같은 파일에 둔다 — verify:paid-gate-price-coverage 는 같은 파일의 빌더만 정적으로 풀어 가격 근거를 확인한다.
function buildBillingGateInput(paymentPayload: Record<string, unknown>, idempotencyKey: string) {
  const runtimeGate = asRecord(paymentPayload.runtimeGate);
  return {
    categoryKey: toText(runtimeGate.categoryKey || paymentPayload.categoryKey) || "premium-consultation",
    subFeatureKey: toText(runtimeGate.subFeatureKey || paymentPayload.subFeatureKey) || FEATURE_KEY,
    featureKey: toText(runtimeGate.featureKey || paymentPayload.featureKey) || FEATURE_KEY,
    reason: toText(runtimeGate.reason || paymentPayload.reason) || FEATURE_REASON,
    productId: toText(runtimeGate.productId || paymentPayload.productId) || FEATURE_KEY,
    productType: toText(runtimeGate.productType || paymentPayload.productType) || FEATURE_KEY,
    serviceType: toText(runtimeGate.serviceType || paymentPayload.serviceType) || FEATURE_KEY,
    deferUsage: true,
    usagePolicy: "apply_after_success",
    requestId: idempotencyKey,
    idempotencyKey,
    cost: toNumber(runtimeGate.cost ?? paymentPayload.coinPrice, FEATURE_COST),
    coinPrice: toNumber(runtimeGate.coinPrice ?? paymentPayload.coinPrice, FEATURE_COST),
    amountKRW: toNumber(runtimeGate.amountKRW ?? paymentPayload.amountKRW, FEATURE_AMOUNT_KRW),
    membershipCreditCost: toNumber(runtimeGate.membershipCreditCost ?? paymentPayload.membershipCreditCost, FEATURE_MEMBERSHIP_CREDIT_COST),
  };
}

function validate(input: PremiumInput): string {
  for (const [person, who] of [[input.self, "나"], [input.partner, "상대"]] as const) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(person.birthDate)) return `${who}의 생년월일 여덟 자리를 입력해 주세요.`;
    if (person.gender !== "male" && person.gender !== "female") return `${who}의 성별을 골라 주세요.`;
    if (!person.birthTimeUnknown && person.birthTime && !/^\d{2}:\d{2}$/.test(person.birthTime)) return `${who}의 태어난 시간을 다시 확인해 주세요.`;
  }
  return "";
}

export default function SajuCompatPremiumClient() {
  const [input, setInput] = useState<PremiumInput>(() => ({ self: emptyPerson(), partner: emptyPerson(), relationType: "dating" }));
  const [status, setStatus] = useState<Status>("idle");
  // FLOW_V2(STEP 5b): 결제가 필요할 때 기존 게이트 대신 한 장 결제 시트를 연다(같은 게이트 인자·같은 후속 처리).
  const { openPaymentSheet, paymentSheet } = usePaymentSheetGate();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lockRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [receivedMessage, setReceivedMessage] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  // 사주 탭 무료 궁합에서 넘어왔으면 두 사람 입력을 채운다. 서버 렌더와 어긋나지 않게 마운트 뒤에 한 번만 읽는다(읽으면 지워진다).
  // 궁합 초대 링크(?cp=)로 왔으면 보낸 사람의 정보를 '상대' 칸에 채운다. 이미 채워진 상대 값은 덮지 않는다.
  useEffect(() => {
    const prefill = readPremiumPrefill();
    const invite = takeReceivedCompatInvite();
    if (!prefill && !invite) return;
    setInput((prev) => {
      const base = prefill || prev;
      if (!invite || base.partner.birthDate) return base;
      return { ...base, partner: invite };
    });
    if (invite && !prefill?.partner.birthDate) {
      setReceivedMessage(invite.gender ? "초대한 분의 정보를 상대 칸에 담았어요. 내 정보를 확인해 주세요." : "초대한 분의 생일을 담았어요. 상대의 성별도 골라 주세요.");
    } else if (prefill) {
      setReceivedMessage(invite ? "앞서 입력한 상대의 정보를 유지했어요. 두 사람의 정보를 확인해 주세요." : "앞서 입력한 정보를 불러왔어요. 두 사람의 정보를 확인해 주세요.");
    }
    formRef.current?.scrollIntoView({ block: "start" });
  }, []);

  // 결제 앱에서 이 화면으로 돌아온 경우에도 진행 상태가 바로 보이게 한다.
  useEffect(() => {
    if (status === "starting" || status === "error") {
      formRef.current?.querySelector('button[type="submit"]')?.scrollIntoView({ block: "nearest" });
    }
  }, [status]);

  // 상대의 생년월일을 모를 때: 내 정보를 담은 초대 링크를 보내 상대가 직접 궁합을 보게 한다.
  async function handleShareInvite() {
    const url = buildCompatInviteUrl(window.location.origin, input.self);
    if (!url) {
      setInviteUrl("");
      setInviteMessage("'나' 칸에 생년월일을 먼저 입력해 주세요.");
      return;
    }
    const shareData = {
      title: "사주 고급 궁합 초대",
      text: "내 사주 정보를 담은 궁합 초대예요. 링크를 열고 두 사람의 정보를 확인하면 궁합을 볼 수 있어요.",
      url,
    };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        setInviteUrl("");
        setInviteMessage("초대 링크를 보냈어요.");
        return;
      } catch (caught) {
        if (caught instanceof Error && caught.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setInviteUrl("");
      setInviteMessage("초대 링크를 복사했어요. 메신저에 붙여 넣어 보내 주세요.");
    } catch {
      setInviteUrl(url);
      setInviteMessage("아래 링크를 길게 눌러 복사해 보내 주세요.");
    }
  }
  const idempotencyKeyRef = useRef("");
  const captureDeliveryScope = usePaidDeliveryScope(() => {
    lockRef.current = false;
    idempotencyKeyRef.current = "";
    setStatus("idle");
    setError("");
    setNotice("");
  });

  // 결과 화면으로 넘기기 전에 요청 키를 비운다 — 뒤로 가기로 돌아와 다른 상대로 보내도 이전 키와 충돌하지 않는다.
  function goToResult(sessionId: string) {
    idempotencyKeyRef.current = "";
    window.location.assign(resultHref(sessionId));
  }

  // 게이트 없는 코어: 첫 /generate 로 상담을 만들고 결과 화면으로 넘긴다. 이어 쓰기는 결과 화면이 맡는다.
  async function startGeneration(payload: InputPayload, idempotencyKey: string, extra: { billingGate?: Record<string, unknown> }, isCurrent: () => boolean) {
    setStatus("starting");
    const outcome = await runPremiumGeneration({
      first: { path: `${API_BASE}/generate`, body: { ...payload, ...(extra.billingGate ? { billingGate: extra.billingGate } : {}) }, idempotencyKey },
      isCurrent,
      stopAfterSession: true,
    });
    if (!isCurrent() || outcome.kind === "cancelled") return false;
    if (outcome.kind === "completed" && outcome.payload.sessionId) {
      goToResult(outcome.payload.sessionId);
      return true;
    }
    if (outcome.kind === "stalled") {
      goToResult(outcome.sessionId);
      return true;
    }
    if (outcome.kind === "retry") {
      goToResult(outcome.offer.sessionId);
      return true;
    }
    if (outcome.kind === "payment") throw new Error(PAYMENT_VERIFY_FAILED_MESSAGE);
    throw new Error(outcome.kind === "refund" || outcome.kind === "error" ? outcome.message : SERVER_ERROR_MESSAGE);
  }

  const buildResume = usePaidResume(FEATURE_KEY, async (args, grant) => {
    const isCurrent = captureDeliveryScope();
    const idempotencyKey = typeof args.idempotencyKey === "string" ? args.idempotencyKey : "";
    const payload = unpackPaidResumeArg<InputPayload>(args.payload);
    if (!idempotencyKey || !payload) return false;
    lockRef.current = true;
    idempotencyKeyRef.current = idempotencyKey;
    setError("");
    try {
      return await startGeneration(payload, idempotencyKey, { billingGate: asRecord(grant?.payload) }, isCurrent);
    } catch (caught) {
      if (!isCurrent()) return false;
      setError(friendlyErrorMessage(caught, SERVER_ERROR_MESSAGE));
      setStatus("error");
      return false;
    } finally {
      if (isCurrent()) lockRef.current = false;
    }
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lockRef.current) return;
    const invalid = validate(input);
    if (invalid) {
      setError(invalid);
      event.currentTarget.querySelector<HTMLInputElement>("input:invalid")?.focus();
      return;
    }
    const isCurrent = captureDeliveryScope();
    lockRef.current = true;
    const idempotencyKey = idempotencyKeyRef.current || createIdempotencyKey();
    idempotencyKeyRef.current = idempotencyKey;
    const payload = buildInputPayload(input);
    let paymentAttempted = false;
    let accessConfirmed = false;
    setError("");
    setNotice("");
    setStatus("checking");
    beginPaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: "이용권 확인", reason: FEATURE_REASON, paymentMode: "MEMBERSHIP_PASS" });
    void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey));
    try {
      const checked = await runAccessCheckWithTransientRetry(async () => {
        try {
          const { response, payload: data } = await postJson<SessionPayload>(`${API_BASE}/prepare`, payload, idempotencyKey);
          return { response, data };
        } catch {
          return { status: 503, data: { ok: false as const, reason: "NETWORK_ERROR", retryable: true } };
        }
      });
      const access = checked.data as SessionPayload;
      if (access.ok) {
        accessConfirmed = true;
        completePaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: "이용권 확인 완료", reason: FEATURE_REASON, paymentMode: "MEMBERSHIP_PASS", message: "이용권 확인이 끝났습니다. 두 사람의 궁합을 읽고 있어요." });
        if (!isCurrent()) return;
        await startGeneration(payload, idempotencyKey, {}, isCurrent);
        return;
      }
      if (access.reason === "LOGIN_REQUIRED") throw new Error(LOGIN_REQUIRED_MESSAGE);
      if (access.reason === "INVALID_INPUT" || access.reason === "CALCULATION_FAILED") {
        throw new Error(access.message || "입력한 생년월일로 사주를 계산하지 못했어요. 날짜와 양력/음력을 다시 확인해 주세요.");
      }
      // 이용권 확인 앞단의 일시 장애(degraded)면 막다른 길 대신 결제창을 연다(신년운세와 같은 규칙).
      const degraded = access.retryable === true || access.reason === "DB_DEGRADED";
      if (access.reason === "PAYMENT_REQUIRED" || degraded) {
        paymentAttempted = true;
        setStatus("payment");
        setNotice("이용권 또는 결제 확인이 필요해요. 결제창에서 결제 방법을 골라 주세요.");
        const billingInput = {
          ...buildBillingGateInput(asRecord(access.paymentPayload), idempotencyKey),
          resume: buildResume({ idempotencyKey, payload: packPaidResumeArg(payload) }),
        };
        const gate = FLOW_V2
          ? await openPaymentSheet(billingInput, { productName: FEATURE_REASON })
          : await runBillingCoinGate(billingInput);
        if (!gate.ok || !gate.data) {
          const code = String(gate.error?.code || "").toUpperCase();
          if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(LOGIN_REQUIRED_MESSAGE);
          if (code === "PAYMENT_CANCELLED") throw new Error(PAYMENT_CANCELLED_MESSAGE);
          throw new Error(PAYMENT_VERIFY_FAILED_MESSAGE);
        }
        if (!isCurrent()) return;
        accessConfirmed = true;
        await startGeneration(payload, idempotencyKey, { billingGate: gate.data as Record<string, unknown> }, isCurrent);
        return;
      }
      throw new Error(access.message || SERVER_ERROR_MESSAGE);
    } catch (caught) {
      if (!isCurrent()) return;
      const message = caught instanceof Error ? caught.message : SERVER_ERROR_MESSAGE;
      const known = [LOGIN_REQUIRED_MESSAGE, PAYMENT_CANCELLED_MESSAGE, PAYMENT_VERIFY_FAILED_MESSAGE].includes(message);
      setError(known ? message : paymentAttempted && !accessConfirmed ? PAYMENT_VERIFY_FAILED_MESSAGE : friendlyErrorMessage(caught, message || SERVER_ERROR_MESSAGE));
      setNotice("");
      setStatus("error");
      failPaidFeatureGateCheck({
        featureKey: FEATURE_KEY,
        requestId: idempotencyKey,
        title: accessConfirmed ? "궁합 풀이가 잠시 중단됐어요" : "이용권 확인을 다시 시도해 주세요",
        reason: FEATURE_REASON,
        paymentMode: "MEMBERSHIP_PASS",
        message,
        cancelled: message === PAYMENT_CANCELLED_MESSAGE,
      });
    } finally {
      if (isCurrent()) lockRef.current = false;
    }
  }

  const busy = status === "checking" || status === "payment" || status === "starting";
  const canInvite = /^\d{4}-\d{2}-\d{2}$/.test(input.self.birthDate);
  return (
    <form id="compat-form" className={styles.form} ref={formRef} onSubmit={handleSubmit} noValidate tabIndex={-1} aria-labelledby="scp-title">
      <div>
        <h2 id="scp-title" className={styles.heading}>두 사람의 정보</h2>
        <p className={styles.hint}>시간을 모르면 생년월일만으로 풀이해요.</p>
        {receivedMessage ? <p className={styles.notice} role="status">{receivedMessage}</p> : null}
      </div>
      <div className={styles.people}>
        <PersonFields legend="나" person={input.self} onChange={(self) => {
          setInput((prev) => ({ ...prev, self }));
          setInviteUrl("");
          setInviteMessage("");
        }} />
        <details className={styles.invite}>
          <summary>상대의 생일을 모르세요?</summary>
          <p>초대 링크를 보내면 상대가 직접 정보를 입력할 수 있어요. 풀이는 링크를 연 사람의 보관함에 저장돼요.</p>
          <p id="scp-privacy" className={styles.hint}>링크에 내 이름·생년월일·태어난 시간·성별이 담겨요. 믿을 수 있는 사람에게만 보내 주세요.</p>
          {!canInvite ? <p className={styles.hint}>먼저 내 생년월일을 입력해 주세요.</p> : null}
          <button type="button" className={styles.secondary} onClick={() => void handleShareInvite()} disabled={busy || !canInvite} aria-describedby="scp-privacy">
            궁합 초대 링크 보내기
          </button>
          {inviteMessage ? <p className={styles.notice} role="status">{inviteMessage}</p> : null}
          {inviteUrl ? <input className={styles.inviteUrl} type="text" readOnly value={inviteUrl} aria-label="궁합 초대 링크" onFocus={(event) => event.currentTarget.select()} /> : null}
        </details>
        <PersonFields legend="상대" person={input.partner} onChange={(partner) => setInput((prev) => ({ ...prev, partner }))} />
      </div>
      <label className={styles.field}>
        지금 두 사람의 관계
        <select value={input.relationType} onChange={(event) => setInput((prev) => ({ ...prev, relationType: event.target.value as RelationType }))}>
          {RELATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <section className={styles.review} aria-labelledby="scp-review">
        <h2 id="scp-review" className={styles.heading}>연이의 궁합 풀이 {CHAPTER_TOTAL}장</h2>
        <p>서로 잘 맞는 점, 대화 습관, 신뢰를 쌓는 법과 앞으로 3년의 흐름을 담아 드려요.</p>
        <p className={styles.hint}>완성된 풀이는 보관함에서 다시 볼 수 있어요.</p>
        <p className={styles.amount}>단건 결제 <strong>{FEATURE_AMOUNT_KRW.toLocaleString("ko-KR")}원</strong></p>
        <ul className={styles.promise}>
          <li>이용권·월정석은 풀이가 완성돼 전달된 뒤에만 차감돼요.</li>
          <li>풀이가 끝까지 나오지 않으면 추가 결제·차감 없이 다시 시도하거나 환불을 요청할 수 있어요.</li>
        </ul>
        {notice ? <p className={styles.notice} role="status">{notice}</p> : null}
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        <button type="submit" className={styles.primary} disabled={busy} aria-live="polite">
          {status === "starting" ? "두 사람의 궁합을 읽는 중…" : status === "payment" ? "결제 확인 중…" : busy ? "이용권 확인 중…" : "고급 궁합 보기"}
        </button>
      </section>
      {paymentSheet}
    </form>
  );
}
