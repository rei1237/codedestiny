"use client";
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  심화 자미두수 심층 리포트  (ZIWEI_DEEP_PDF)  —  통합 UI 패널
 * ───────────────────────────────────────────────────────────────────────────
 *  회당 결제 LLM 15챕터 심층 리포트 생성 → 화면 렌더 → PDF 다운로드 → 재열람.
 *  - 결제: featureKey `ziwei-deep-pdf` (300코인=30,000원), 회당 결제.
 *  - 백엔드: /api/ziwei-deep-report/{prepare,generate,result} (worker/routes/ziwei-deep-report.js)
 *  - PDF: html2canvas로 브라우저 렌더(한글 폰트) 캡처 → jsPDF 이미지 페이지.
 *
 *  🔮 통합(2026-08-13): 같은 화면에 따로 있던 "별궁 전문가 상담"(ziwei-ai-consultation,
 *     30,000원)을 여기로 흡수했다. 관심분야·자유질문을 받아 15챕터 전체에 주입하므로
 *     사용자는 30,000원 한 번으로 질문 맞춤 심층 리포트를 받는다.
 *     독립 페이지 /ziwei-ai 는 그대로 살아 있다(별도 상품).
 *
 *  ▶ 접근 키워드: `ZIWEI_DEEP_PDF`, `ziwei-deep-pdf`, `ZiweiDeepPdfPanel`
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./ziwei-consultation.module.css";
import {ZiweiDeepChapters} from "./ZiweiDeepChapters";
import { ZiweiBirthTimeRequired, ZiweiBirthTimeStatement } from "./ZiweiBirthTimeNotice";
import { ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, hasZiweiBirthTimeNotice } from "@/lib/ziwei/birth-time-requirement.mjs";
import { getPremiumZiweiCopy } from "./_lib/advanced-ziwei-copy";
import { Download, History, Loader2, Sparkles } from "lucide-react";
import ExpertCharacterStage from "@/app/components/expert-consulting/ExpertCharacterStage";
import { getExpertCharacter, getExpertLine, isExpertCharacterEnabled, MUSUNG_FEATHER_ASPECT, MUSUNG_FEATHER_STAGES } from "@/src/features/expert-characters";
import { authFetch } from "@/app/_lib/auth-client";
import { PriceBadge } from "@/app/components/PriceBadge";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  runBillingCoinGate,
  primePaymentEligibility,
} from "@/app/_lib/billing-client";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import { getZiweiDeepPdfCopy } from "./_lib/ziwei-deep-pdf-copy";

const FEATURE_KEY = "ziwei-deep-pdf";
const FEATURE_COST = 300;
const FEATURE_AMOUNT_KRW = 30000;

/** 통합 이전 "별궁 전문가 상담"이 받던 관심분야. 15챕터 프롬프트에 그대로 넘어간다. */
type FocusArea = "overall" | "personality" | "career" | "money" | "love" | "relationship" | "health" | "custom";

export interface ZiweiDeepBirthInput {
  name: string;
  gender: "male" | "female";
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM (또는 "")
  birthTimeUnknown: boolean;
  calendarType: "solar" | "lunar";
  isLeapMonth: boolean;
  birthPlace?: { timezone: string; longitude?: number } | null;
}

interface ReportChapter { id: string; title: string; body: string; chars: number; ok?: boolean }
interface DeepReport { label: string; chapters: ReportChapter[]; totalChars: number; generatedAt: string; restored?: boolean; complete?: boolean; birthTimeNotice?: boolean }
interface BatchResult { startIndex: number; nextIndex: number; totalChapters: number; done: boolean; chapters: ReportChapter[] }
interface ReportMeta { label: string; generatedAt: string; minTotalChars: number; chapterCount: number }
interface StoredReportSummary { id: string; name: string; topic: string; question: string; status: string; createdAt: string }

type Phase = "idle" | "checking" | "payment" | "generating" | "ready";

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `zwdp-${crypto.randomUUID()}`;
  return `zwdp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
function toText(value: unknown) { return String(value || "").trim(); }
function toNumber(value: unknown, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

async function postJson<T>(url: string, body: Record<string, unknown>, idempotencyKey?: string): Promise<{ status: number; data: T }> {
  const response = await authFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
    credentials: "include",
    body: JSON.stringify(body),
  }, { retryOn401: false });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data: data as T };
}

function runtimePayload(result: unknown) {
  const record = asRecord(result);
  const payload = asRecord(record.payload);
  const data = asRecord(record.data);
  return Object.keys(payload).length ? payload : (Object.keys(data).length ? data : record);
}
function isPaymentGranted(result: unknown) {
  const record = asRecord(result);
  const payload = runtimePayload(result);
  const status = toText(record.status || payload.status || payload.paymentStatus).toLowerCase();
  const denied = new Set(["error", "failed", "failure", "payment_required", "cancelled", "canceled"]);
  if (record.ok === false || payload.ok === false || denied.has(status)) return false;
  if (["granted", "paid", "success", "succeeded", "confirmed", "complete", "completed", "approved"].includes(status)) return true;
  return Boolean(
    record.transactionId || record.paymentId || record.purchaseId
    || payload.transactionId || payload.paymentId || payload.purchaseId
    || Object.keys(asRecord(payload.accessGrant)).length
    || Object.keys(asRecord(payload.consume)).length,
  );
}
function extractPayment(result: unknown, fallbackRequestId: string) {
  const record = asRecord(result);
  const payload = runtimePayload(result);
  const payment = asRecord(payload.payment);
  const accessGrant = asRecord(payload.accessGrant);
  const consume = asRecord(payload.consume);
  const transactionId = toText(record.transactionId || payload.transactionId || accessGrant.transactionId || consume.transactionId);
  const purchaseId = toText(record.purchaseId || payload.purchaseId || accessGrant.purchaseId || consume.purchaseId);
  const ledgerId = toText(record.ledgerId || payload.ledgerId || accessGrant.ledgerId || consume.ledgerId);
  const paymentId = toText(
    record.paymentId || transactionId || purchaseId || payload.paymentId
    || payment.paymentId || payment.impUid || payment.merchantUid || accessGrant.paymentId || ledgerId || fallbackRequestId,
  );
  return {
    paymentId, transactionId, purchaseId, ledgerId, requestId: fallbackRequestId,
    billingEvidence: { ...payload, paymentId, transactionId, purchaseId, ledgerId, payment: { ...payment, paymentId, requestId: fallbackRequestId }, accessGrant, consume },
    payment: { ...payment, paymentId, requestId: fallbackRequestId }, accessGrant, consume,
  };
}
function buildBillingGateInput(paymentPayload: Record<string, unknown>, idempotencyKey: string, reasonText: string) {
  const runtimeGate = asRecord(paymentPayload.runtimeGate);
  const cost = toNumber(runtimeGate.cost ?? runtimeGate.coinPrice ?? paymentPayload.cost ?? paymentPayload.coinPrice, FEATURE_COST);
  const amountKRW = toNumber(runtimeGate.amountKRW ?? runtimeGate.amountKrw ?? paymentPayload.amountKRW ?? paymentPayload.amountKrw ?? paymentPayload.paymentAmount, FEATURE_AMOUNT_KRW);
  return {
    categoryKey: toText(runtimeGate.categoryKey ?? paymentPayload.categoryKey) || "premium-report",
    subFeatureKey: toText(runtimeGate.subFeatureKey ?? paymentPayload.subFeatureKey) || FEATURE_KEY,
    featureKey: toText(runtimeGate.featureKey ?? paymentPayload.featureKey) || FEATURE_KEY,
    reason: toText(runtimeGate.reason ?? paymentPayload.reason) || reasonText,
    productId: toText(runtimeGate.productId ?? paymentPayload.productId) || FEATURE_KEY,
    productType: toText(runtimeGate.productType ?? paymentPayload.productType) || FEATURE_KEY,
    serviceType: toText(runtimeGate.serviceType ?? paymentPayload.serviceType) || FEATURE_KEY,
    // 🔴 ziwei-deep-pdf 는 회당 결제(per_use)다 — false 면 공용 게이트의 결제창 오픈 분기가
    //    전부 막혀 이용권 미보유 사용자가 결제창을 못 보고 PAYMENT_VERIFY_FAILED 만 받는다.
    //    이용권이 커버하면 게이트가 스스로 forceDeduct 를 낮춰 차감하지 않는다.
    requestId: idempotencyKey,
    idempotencyKey,
    cost,
    coinPrice: cost,
    amountKRW,
    amountKrw: amountKRW,
    paymentAmount: amountKRW,
  };
}

type ApiResult = {
  ok?: boolean; reason?: string; message?: string;
  accessToken?: string; accessType?: string;
  paymentPayload?: Record<string, unknown>;
  batch?: BatchResult;
  reportMeta?: ReportMeta;
  // 저장본 재열람/멱등 재요청 응답(서버의 publicStoredReport).
  restored?: boolean;
  birthTimeNotice?: string;
  reportId?: string;
  chapters?: ReportChapter[];
  nextIndex?: number;
  totalChapters?: number;
  done?: boolean; saved?: boolean; status?: string; resultId?: string; idempotencyKey?: string;
  reports?: StoredReportSummary[];
};

const TOTAL_CHAPTERS = 15;
const MAX_BATCHES = 20; // 터미널 가드: 15챕터 / 최소 1챕터 배치 → 무한루프 방지

interface Props { birth: ZiweiDeepBirthInput; disabled?: boolean; /** 화면 위쪽에 생시 미상 안내가 이미 있으면 같은 안내를 되풀이하지 않는다. */ birthTimeGuideShown?: boolean }

export default function ZiweiDeepPdfPanel({ birth, disabled = false, birthTimeGuideShown = false }: Props) {
  const [locale, setLocale] = useState<LoadingLocale>(() => getCurrentLoadingLocale());
  const copy = getZiweiDeepPdfCopy(locale);
  const ui = getPremiumZiweiCopy(locale);
  const FOCUS_OPTIONS: Array<{ value: FocusArea; label: string }> = [
    { value: "overall", label: copy.focusOptions.overall },
    { value: "personality", label: copy.focusOptions.personality },
    { value: "career", label: copy.focusOptions.career },
    { value: "money", label: copy.focusOptions.money },
    { value: "love", label: copy.focusOptions.love },
    { value: "relationship", label: copy.focusOptions.relationship },
    { value: "health", label: copy.focusOptions.health },
    { value: "custom", label: copy.focusOptions.custom },
  ];
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [report, setReport] = useState<DeepReport | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [genProgress, setGenProgress] = useState({ done: 0, total: TOTAL_CHAPTERS });
  const [focusArea, setFocusArea] = useState<FocusArea>("overall");
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<StoredReportSummary[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const busyRef = useRef(false);
  const idempotencyRef = useRef("");
  const pendingGenerationRef = useRef<{ key: string; body: Record<string, unknown>; extra: Record<string, unknown>; reportId?: string } | null>(null);
  const [resumeEpoch, setResumeEpoch] = useState(0);
  const captureDeliveryScope = usePaidDeliveryScope(() => {
    pendingGenerationRef.current = null; busyRef.current = false; idempotencyRef.current = "";
    setReport(null); setHistory(null); setError(""); setPhase("idle"); setResumeEpoch(value => value + 1);
  });
  const reportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncLocale = () => setLocale(getCurrentLoadingLocale());
    syncLocale();
    window.addEventListener("cd:locale-ready", syncLocale);
    return () => {
      window.removeEventListener("cd:locale-ready", syncLocale);
    };
  }, []);

  const busy = phase === "checking" || phase === "payment" || phase === "generating";
  // 무성 — 깃털은 실제 단계만 따른다: 확인·결제 먹색 → 생성 잿빛 → 완성 금빛.
  const musungOn = isExpertCharacterEnabled("musung");
  const musungGreet = getExpertLine("musung", "hero.sub", locale);
  const musungLoading = getExpertLine("musung", phase === "generating" ? "loading.stream" : "loading.request", locale);
  const musungError = getExpertLine("musung", "error", locale);
  const musungCover = getExpertLine("musung", report?.complete ? "result.open" : "loading.stream", locale);
  const topic =FOCUS_OPTIONS.find((option) => option.value === focusArea)?.label || "";

  const payload = useMemo(() => ({
    serviceType: FEATURE_KEY,
    locale,
    focusArea,
    topic,
    question: question.trim(),
    birthInfo: {
      name: birth.name,
      gender: birth.gender,
      birthDate: birth.birthDate,
      birthTime: birth.birthTimeUnknown ? "" : birth.birthTime,
      birthTimeUnknown: birth.birthTimeUnknown,
      calendarType: birth.calendarType,
      isLeapMonth: birth.calendarType === "lunar" ? birth.isLeapMonth : false,
      ...(birth.birthPlace && !birth.birthTimeUnknown ? { birthPlace: birth.birthPlace } : {}),
    },
  }), [birth, focusArea, locale, topic, question]);

  function cycleSteps() {
    let i = 0;
    const timer = setInterval(() => { i = (i + 1) % copy.loadingSteps.length; setStepIndex(i); }, 3800);
    return () => clearInterval(timer);
  }

  // 🔴 payloadOverride: 결제 복귀 재개는 새 문서라 위 payload 의 재료(birth prop·focusArea·question)가
  //    전부 초기값으로 돌아와 있다. 재개 경로는 결제 직전에 굳혀 둔 입력을 그대로 보낸다.
  async function generate(idempotencyKey: string, extra: Record<string, unknown>, payloadOverride?: Record<string, unknown>) {
    const isCurrent = captureDeliveryScope();
    const body = payloadOverride || payload;
    pendingGenerationRef.current = { key: idempotencyKey, body, extra };
    setPhase("generating");
    setGenProgress({ done: 0, total: TOTAL_CHAPTERS });
    const stop = cycleSteps();
    let failures = 0;
    try {
      for (let guard = 0; guard < MAX_BATCHES; guard += 1) {
        if (!isCurrent()) return false;
        if (document.hidden) { setPhase("ready"); return false; }
        const pending = pendingGenerationRef.current;
        if (!pending) return false;
        let response: { status: number; data: ApiResult };
        try {
          response = await postJson<ApiResult>("/api/ziwei-deep-report/generate",
            pending.reportId ? { resumeReportId: pending.reportId } : { ...pending.body, ...pending.extra, idempotencyKey }, idempotencyKey);
        } catch (error) {
          if (!isCurrent()) return false;
          if (++failures > 2) throw error;
          await new Promise(resolve => setTimeout(resolve, failures * 1500)); continue;
        }
        if (!isCurrent()) return false;
        const { status, data } = response;
        if (data.reportId || data.resultId) pending.reportId = data.reportId || data.resultId;
        if (status === 503 && data.reason === "RESULT_STORAGE_UNAVAILABLE" && ++failures <= 2) { await new Promise(resolve => setTimeout(resolve, failures * 1500)); continue; }
        if (!data.ok) throw new Error(mapError(data, status));
        failures = 0;
        if (data.chapters?.length) {
          applyReport(data.chapters, data.reportMeta || null, data.restored, data.done === true && data.saved === true, data.birthTimeNotice);
          setGenProgress({ done: data.chapters.filter(ch => ch.ok !== false).length, total: data.totalChapters || TOTAL_CHAPTERS });
        }
        if (data.done === true && data.saved === true) { pendingGenerationRef.current = null; return true; }
        setPhase("generating");
        if (data.status === "generating") await new Promise(resolve => setTimeout(resolve, 3000));
      }
      setPhase("ready");
      return false;
    } finally { stop(); }
  }

  function applyReport(chapters: ReportChapter[], meta: ReportMeta | null, restored = false, complete = true, birthTimeNotice?: string) {
    setReport({
      label: meta?.label || copy.reasonText,
      generatedAt: meta?.generatedAt || new Date().toISOString(),
      totalChars: chapters.reduce((sum, ch) => sum + (ch.chars || 0), 0),
      chapters,
      restored,
      complete,
      birthTimeNotice: hasZiweiBirthTimeNotice(birthTimeNotice),
    });
    setPhase("ready");
  }

  function mapError(data: ApiResult, status = 0) {
    const reason = String(data?.reason || "").toUpperCase() as keyof typeof copy.errorText;
    if (reason && copy.errorText[reason]) return copy.errorText[reason];
    if (status === 401) return copy.errorText.LOGIN_REQUIRED;
    if (status === 402) return copy.errorText.PAYMENT_VERIFY_FAILED;
    return data?.message || copy.errorText.SERVER_ERROR;
  }

  /** 내 리포트 목록 — 눌렀을 때만 조회한다(마운트 시 자동 조회 없음). */
  async function loadHistory() {
    if (historyLoading) return;
    const isCurrent = captureDeliveryScope();
    setHistoryLoading(true);
    setError("");
    try {
      const response = await authFetch("/api/ziwei-deep-report/result", { method: "GET" }, { retryOn401: false });
      const data = (await response.json().catch(() => ({}))) as ApiResult;
      if (!response.ok || !data.ok) throw new Error(mapError(data, response.status));
      if (isCurrent()) setHistory(data.reports || []);
    } catch (caught) {
      if (!isCurrent()) return;
      setError(caught instanceof TypeError ? copy.errorText.NETWORK_ERROR : caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR);
    } finally { if (isCurrent()) setHistoryLoading(false); }
  }

  /** 저장본 재열람 — 결제 없이 저장된 리포트를 그대로 다시 연다. */
  async function openStoredReport(reportId: string) {
    if (busyRef.current) return;
    const isCurrent = captureDeliveryScope();
    busyRef.current = true;
    setError("");
    setPhase("generating");
    try {
      const response = await authFetch(`/api/ziwei-deep-report/result?id=${encodeURIComponent(reportId)}`, { method: "GET" }, { retryOn401: false });
      const data = (await response.json().catch(() => ({}))) as ApiResult;
      if (!isCurrent()) return;
      if (!response.ok || !data.ok) throw new Error(mapError(data, response.status));
      if (data.chapters?.length) applyReport(data.chapters, data.reportMeta || null, true, data.done === true, data.birthTimeNotice);
      if (!data.done) await generate(data.idempotencyKey || idempotencyRef.current || createIdempotencyKey(), {}, { resumeReportId: reportId });
    } catch (caught) {
      if (!isCurrent()) return;
      setError(caught instanceof TypeError ? copy.errorText.NETWORK_ERROR : caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR);
      setPhase("idle");
    } finally { if (isCurrent()) busyRef.current = false; }
  }

  useEffect(() => {
    let disposed = false;
    const isCurrent = captureDeliveryScope();
    void (async () => {
      if (busyRef.current) return;
      const response = await authFetch("/api/ziwei-deep-report/result?pending=1").catch(() => null);
      if (!response?.ok || disposed || !isCurrent()) return;
      const data = await response.json().catch(() => ({})) as ApiResult;
      const pending = data.reports?.find(row => ["generating", "partial", "delivery_pending"].includes(row.status));
      if (pending && !disposed && isCurrent()) void openStoredReport(pending.id);
    })();
    return () => { disposed = true; };
    // 저장된 원래 요청으로만 이어받으며 입력 편집은 이 효과를 다시 실행하지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeEpoch, captureDeliveryScope]);
  useEffect(() => {
    const resume = () => { if (!document.hidden) setResumeEpoch(value => value + 1); };
    document.addEventListener("visibilitychange", resume); window.addEventListener("online", resume);
    window.addEventListener("pageshow", resume); window.addEventListener("focus", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume); window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume); window.removeEventListener("focus", resume);
    };
  }, []);

  function validate(): string {
    if (!birth.birthDate || (!birth.birthTime && !birth.birthTimeUnknown)) return copy.errorText.INVALID_INPUT;
    if (focusArea === "custom" && question.trim().length < 2) return copy.errorText.CUSTOM_QUESTION_REQUIRED;
    return "";
  }

  // 모바일 PortOne 리다이렉트로 handleGenerate 의 await 가 죽은 뒤, 복귀한 새 문서에서 생성을 이어받는다.
  // 🔴 게이트를 다시 타지 않고 게이트 없는 코어(generate)를 원래 idempotencyKey 로 부른다.
  const buildResume = usePaidResume(FEATURE_KEY, async (args, grant) => {
    const isCurrent = captureDeliveryScope();
    const idempotencyKey = typeof args.idempotencyKey === "string" ? args.idempotencyKey : "";
    const restoredPayload = unpackPaidResumeArg<Record<string, unknown>>(args.payload);
    if (!idempotencyKey || !restoredPayload) return false;
    busyRef.current = true;
    idempotencyRef.current = idempotencyKey;
    setError("");
    setReport(null);
    if (typeof restoredPayload.focusArea === "string") setFocusArea(restoredPayload.focusArea as FocusArea);
    if (typeof restoredPayload.question === "string") setQuestion(restoredPayload.question);
    try {
      return await generate(idempotencyKey, extractPayment(grant?.payload, idempotencyKey), restoredPayload);
    } catch (caught) {
      if (!isCurrent()) return false;
      setError(caught instanceof TypeError ? copy.errorText.NETWORK_ERROR : caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR);
      setPhase("idle");
      return false;
    } finally { if (isCurrent()) busyRef.current = false; }
  });

  async function handleGenerate() {
    if (busyRef.current || disabled) return;
    const isCurrent = captureDeliveryScope();
    const pending = pendingGenerationRef.current;
    if (pending) {
      busyRef.current = true;
      try { await generate(pending.key, pending.extra, pending.reportId ? { resumeReportId: pending.reportId } : pending.body); }
      catch (caught) { if (isCurrent()) setError(caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR); }
      finally { if (isCurrent()) { busyRef.current = false; setPhase("ready"); } }
      return;
    }
    const validationMessage = validate();
    if (validationMessage) { setError(validationMessage); return; }
    // 2026-12-17 자미 단독 상품은 생시 필수. 새 결제 전에만 막는다(위의 이어받기와 결제 복귀는 통과).
    if (birth.birthTimeUnknown) { setError(ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE); return; }
    busyRef.current = true;
    const idempotencyKey = idempotencyRef.current || createIdempotencyKey();
    idempotencyRef.current = idempotencyKey;
    setError("");
    setReport(null);
    setPhase("checking");
    let gateStarted = false;
    try {
      beginPaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: copy.gateTitleChecking, reason: copy.reasonText, paymentMode: "DIRECT" });
      // 이용권 판정(unlock-status)을 아래 prepare 왕복과 겹쳐 돌린다 — 결제 게이트가 같은 키로 재사용해 직렬 왕복이 1회 준다.
      void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey, copy.reasonText));
      gateStarted = true;
      const { status, data } = await postJson<ApiResult>("/api/ziwei-deep-report/prepare", { ...payload, idempotencyKey }, idempotencyKey);
      if (!isCurrent()) return;
      if (data.ok) {
        completePaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: copy.gateTitleComplete, reason: copy.reasonText, paymentMode: "DIRECT", message: copy.gateMessageGenerating });
        if (!isCurrent()) return;
        await generate(idempotencyKey, { accessToken: data.accessToken, accessType: data.accessType });
        return;
      }
      if (data.reason === "LOGIN_REQUIRED" || status === 401) throw new Error(copy.errorText.LOGIN_REQUIRED);
      if (data.reason === "INVALID_INPUT") throw new Error(mapError(data, status));
      if (data.reason !== "PAYMENT_REQUIRED") throw new Error(mapError(data, status));

      setPhase("payment");
      const gate = await runBillingCoinGate({
        ...buildBillingGateInput(asRecord(data.paymentPayload), idempotencyKey, copy.reasonText),
        resume: buildResume({ idempotencyKey, payload: packPaidResumeArg(payload) }),
      });
      if (!isPaymentGranted(gate)) {
        const code = String((gate as { error?: { code?: string } })?.error?.code || "").toUpperCase();
        if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(copy.errorText.LOGIN_REQUIRED);
        if (code === "PAYMENT_CANCELLED") throw new Error(copy.errorText.PAYMENT_CANCELLED);
        throw new Error(copy.errorText.PAYMENT_VERIFY_FAILED);
      }
      if (!isCurrent()) return;
      await generate(idempotencyKey, extractPayment(gate, idempotencyKey));
    } catch (caught) {
      if (!isCurrent()) return;
      const message = caught instanceof TypeError ? copy.errorText.NETWORK_ERROR : caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR;
      setError(message);
      if (gateStarted) {
        failPaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: copy.gateTitleFailed, reason: copy.reasonText, paymentMode: "DIRECT", message, cancelled: message === copy.errorText.PAYMENT_CANCELLED });
      }
      setPhase("idle");
      if (!pendingGenerationRef.current) idempotencyRef.current = "";
    } finally { if (isCurrent()) busyRef.current = false; }
  }

  async function handlePdfDownload() {
    if (!report || pdfLoading) return;
    setPdfLoading(true);
    setError("");
    try {
      const { exportZiweiReportPdf } = await import("@/lib/pdf/export-ziwei-report-pdf");
      await exportZiweiReportPdf({
        chapters: report.chapters, title: report.label, date: report.generatedAt.slice(0, 10),
        fileName: `${copy.pdfFileNameStem}_${report.generatedAt.slice(0,10)}.pdf`,
        ...(musungOn ? { byline: getExpertLine("musung", "pdf.byline", locale).text, coverArtSrc: getExpertCharacter("musung").hero.src } : {}),
      });
    } catch {
      setError(copy.pdfDownloadError);
    } finally { setPdfLoading(false); }
  }

  return (
    <>
    {phase !== "ready" && locale === "ko" && <div style={{maxWidth:540,margin:"24px auto"}}><CraftedProductDisclosure featureKey={FEATURE_KEY} /></div>}
    <section className={`${styles.surface} rounded-xl border border-white/20 p-5 md:p-7`}>
      <div className="relative z-10">
        <h3 className="font-display mt-2 text-xl font-black text-white md:text-2xl">{copy.title}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-200/85">
          {copy.introPrefix}<b className="text-amber-100">{copy.introBold}</b>{copy.introSuffix}
        </p>
        {phase === "idle" && <ExpertCharacterStage character="musung" mood={musungGreet.mood} line={musungGreet.text} placement="inline" locale={locale} className="mt-4 max-w-xl" />}

        {phase !== "ready" && (
          <div className="mt-5 grid gap-4">
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFocusArea(option.value)}
                  disabled={busy || disabled}
                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition disabled:opacity-60 ${
                    focusArea === option.value
                      ? "border-amber-200/60 bg-amber-200/20 text-amber-50"
                      : "border-white/12 bg-white/5 text-slate-200 hover:border-amber-200/40"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              disabled={busy || disabled}
              aria-label={copy.questionPlaceholder}
              rows={3}
              placeholder={copy.questionPlaceholder}
              className="w-full resize-none rounded-2xl border border-white/12 bg-black/25 px-4 py-3 text-sm leading-7 text-slate-100 placeholder:text-slate-400/70 focus:border-amber-200/50 focus:outline-none"
            />

            {birth.birthTimeUnknown && !pendingGenerationRef.current
              ? (birthTimeGuideShown ? <p className="text-sm leading-7 text-amber-100/90">태어난 시간을 확인하면 이 보고서를 받을 수 있어요.</p> : <ZiweiBirthTimeRequired />)
              : locale === "ko" ? <ZiweiBirthTimeStatement /> : null}

            {/* 생시 미상의 새 주문은 구매 단계를 보이지 않는다. 이미 시작한 생성의 복귀와 지난 보고서 열람은 그대로다. */}
            {!(birth.birthTimeUnknown && !pendingGenerationRef.current) && (<>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={busy || disabled || (birth.birthTimeUnknown && !pendingGenerationRef.current)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-200 via-amber-100 to-sky-200 px-5 py-3 text-sm font-black text-slate-950 shadow-[0_14px_30px_-10px_rgba(250,204,21,.5)] transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {phase === "checking" ? copy.generateButtonChecking : phase === "payment" ? copy.generateButtonPayment : phase === "generating" ? copy.generateButtonGenerating : copy.generateButtonIdle}
              </button>
              <PriceBadge featureKey={FEATURE_KEY} prefix={copy.priceBadgePrefix} />
            </div>
            <p className="text-xs text-slate-300/70">{copy.footnote}</p>
            </>)}

            <div className="border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => void loadHistory()}
                disabled={historyLoading || busy}
                className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-200/40 disabled:opacity-60"
              >
                {historyLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <History className="h-3.5 w-3.5" />}
                {historyLoading ? copy.historyButtonLoading : copy.historyButtonIdle}
              </button>
              {history && !history.length && (
                <p className="mt-2 text-xs text-slate-300/70">{copy.historyEmpty}</p>
              )}
              {history && history.length > 0 && (
                <ul className="mt-3 grid gap-2">
                  {history.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void openStoredReport(item.id)}
                        disabled={busy}
                        className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-left transition hover:border-amber-200/35 disabled:opacity-60"
                      >
                        <span className="block text-sm font-bold text-slate-100">
                          {item.name || copy.historyDefaultName} {copy.historyReportLabel} · {item.topic || copy.focusOptions.overall}
                          {item.status === "partial" ? copy.historyPartialSuffix : ""}
                        </span>
                        {item.question && <span className="mt-0.5 block truncate text-xs text-slate-300/75">{item.question}</span>}
                        <span className="mt-0.5 block text-xs text-slate-400/70">{new Date(item.createdAt).toLocaleDateString("ko-KR")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {busy && (
          <ExpertCharacterStage
            character="musung"
            mood={musungLoading.mood}
            line={musungLoading.text}
            placement="loading"
            locale={locale}
            spriteOverride={MUSUNG_FEATHER_STAGES[phase === "generating" ? 1 : 0]}
            spriteAspect={MUSUNG_FEATHER_ASPECT}
            className="mt-5"
          />
        )}

        {phase === "generating" && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-sky-300/25 bg-sky-400/10 px-4 py-3">
            <Loader2 className="h-4 w-4 animate-spin text-sky-200" />
            <span className="text-sm text-sky-100">
              {copy.loadingSteps[stepIndex]}
              {copy.generatingChapterSuffix(genProgress.done, genProgress.total)}
            </span>
          </div>
        )}

        {error && <ExpertCharacterStage character="musung" mood={musungError.mood} line={musungError.text} placement="inline" locale={locale} className="mt-4" />}
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p>
        )}

        {report && (
          <div className="mt-5">
            {report.birthTimeNotice && locale === "ko" && <ZiweiBirthTimeStatement className="mb-3" />}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/25 bg-amber-200/10 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-amber-100/80">
                  {!report.complete ? copy.historyPartialSuffix : report.restored ? copy.readyStatusRestored : copy.readyStatusComplete} · {copy.readyChapterCountTemplate(report.chapters.length, report.totalChars.toLocaleString("ko-KR"))}
                </p>
                <p className="text-sm font-bold text-white">
                  {!report.complete ? copy.historyPartialSuffix : report.restored ? copy.readyMessageRestored : copy.readyMessageComplete}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handlePdfDownload()}
                disabled={pdfLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-200/45 bg-amber-200/15 px-4 py-2.5 text-sm font-black text-amber-50 transition disabled:opacity-60"
              >
                {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {pdfLoading ? copy.pdfDownloadButtonSaving : copy.pdfDownloadButtonIdle}
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setPhase("idle"); setReport(null); setHistory(null); idempotencyRef.current = ""; pendingGenerationRef.current = null; }}
              className="mt-3 rounded-xl border border-white/12 bg-white/8 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-amber-200/35"
            >
              {copy.retryButton}
            </button>

            <div ref={reportRef} id="ziwei-deep-pdf-report" className="mt-4 grid gap-4">
              <section data-ziwei-pdf-section className={styles.pdfCover}>
                <h4>{report.label}</h4><p>{report.generatedAt.slice(0,10)}</p>
                <ExpertCharacterStage
                  character="musung"
                  mood={musungCover.mood}
                  line={musungCover.text}
                  placement="result"
                  locale={locale}
                  spriteOverride={MUSUNG_FEATHER_STAGES[report.complete ? 2 : 1]}
                  spriteAspect={MUSUNG_FEATHER_ASPECT}
                  className="mt-3"
                />
              </section>
              <ZiweiDeepChapters chapters={report.chapters} openLabel={ui.chapterOpen} className={styles.pdfChapter}/>
            </div>
          </div>
        )}
      </div>
    </section>
    </>
  );
}
