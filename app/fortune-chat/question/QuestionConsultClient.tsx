"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAuthState, refreshAuth } from "@/app/_lib/auth-store";
import { isMobileAppRuntime } from "@/app/_lib/billing-client";
import { paymentStageForbidsRepay, type PaymentFailureStage } from "@/app/_lib/payment-failure-stage";
import LoginSheet from "@/app/components/auth/LoginSheet";
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { usePaidResume } from "@/app/hooks/usePaidResume";
import type { ProfileInputDraft } from "@/app/yeongnyangi/_components/ProfileForm";
import { emptyTarotPlan, plannedInputs, plannedSpread } from "@/app/yeongnyangi/_components/tarot/TarotSpreadPlanner";
import { profileKey, useProfiles } from "@/app/yeongnyangi/_lib/use-profiles";
import { decideCheckoutAuth } from "@/lib/catalog/checkout-auth-gate";
import { CHAT_ONE_QUESTION_PATH as PATH } from "@/lib/fortune/chat-products";
import { YEONI_QUESTION_PREFIX } from "@/worker/yeongnyangi/payments/catalog";
import { canOfferCheckout, guardCheckout } from "../consultation-access";
import { ConsultationApiError, consultationApi, isConsultationId, type ChatConsultation, type CreateConsultationInput } from "../consultation-api";
import { BIRTH_DRAFT_KEY, DRAFT_KEY, birthDraftOf, checkQuestion, checkingKey, checkingOf, draftOf, guessTopic, missingInputs, orderBody, parseEntry, paymentStop, restoreBirthDraft, restoreChecking, restoreDraft, stageNotice, supportsPeriod, type TopicId } from "./question-order";
import QuestionIntro, { QUESTION_FIELD, TopBar } from "./QuestionIntro";
import QuestionResult from "./QuestionResult";
import { ConfirmStep, PayPanel, TarotDraw, type AskedForm, type PayState, type QuestionForm } from "./QuestionSteps";
import styles from "./question.module.css";

const RESUME_KIND = "yeoni-one-question";
const POLL_MS = 1500;
const HELD_POLL_MS = 30000;
const ACTIVATION_TRIES = Math.ceil(180000 / POLL_MS);
const HELD = ["GENERATION_REVIEW_REQUIRED", "AUTOMATIC_RECOVERY_STOPPED", "ASK_LIMITED_REVIEW_REQUIRED"];
const LOGIN_LOST = "로그인이 풀렸어요. 다시 로그인하면 이 상담을 그대로 이어 볼 수 있어요.";
const CHECKING = "결제를 확인하고 있어요. 이 화면을 닫지 말고 잠시만 기다려 주세요.";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const isOurs = (row: ChatConsultation) => row.productId.startsWith(YEONI_QUESTION_PREFIX);

function setConsultationParam(id: string) {
  try {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("consultation", id); else url.searchParams.delete("consultation");
    window.history.replaceState(window.history.state, "", url.toString());
  } catch { /* 주소를 못 바꿔도 상담은 이어진다 */ }
}
const storage = {
  get(key: string) { try { return window.sessionStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { window.sessionStorage.setItem(key, value); } catch { /* 저장이 막힌 브라우저 */ } },
  drop(key: string) { try { window.sessionStorage.removeItem(key); } catch { /* 저장이 막힌 브라우저 */ } },
};

/** 화면이 준비되기 전에 첫 화면의 칸에 적기 시작한 글을 이어받는다. */
function typedEarly() {
  if (typeof document === "undefined") return { text: "", focused: false };
  const field = document.getElementById(QUESTION_FIELD);
  return { text: field instanceof HTMLTextAreaElement ? field.value : "", focused: field !== null && document.activeElement === field };
}

function same(row: ChatConsultation, id: string) {
  if (row.id !== id) throw new ConsultationApiError("RECOVERY_ID_MISMATCH", "원래 상담과 응답이 일치하지 않아요. 다시 결제하지 말고 문의해 주세요.", 409);
  return row;
}
/** 결제 증빙이 있으면 상담을 열고, 없으면 지금 상태만 읽는다. */
async function readWithEvidence(id: string) {
  try { return same(await consultationApi.activate(id, ""), id); } catch (cause) {
    if (cause instanceof ConsultationApiError && (cause.status === 402 || cause.status === 404)) return same(await consultationApi.read(id), id);
    throw cause;
  }
}
async function waitForActivation(id: string) {
  for (let tries = 0; tries < ACTIVATION_TRIES; tries += 1) {
    try { return same(await consultationApi.activate(id, "checkout"), id); } catch (cause) {
      const waits = cause instanceof ConsultationApiError && (cause.code === "PAYMENT_EVIDENCE_PENDING" || (cause.retryable && cause.status !== 401));
      if (!waits) throw cause;
    }
    await pause(POLL_MS);
  }
  throw new ConsultationApiError("PAYMENT_CONFIRMATION_DELAYED", "결제 확인이 늦어지고 있어요. 다시 결제하지 말고 잠시 후 이 상담을 다시 열어 주세요.", 503, true);
}

export default function QuestionConsultClient() {
  const params = useSearchParams();
  const [entry] = useState(() => parseEntry(params?.toString() || ""));
  const [early] = useState(typedEarly);
  const [form, setForm] = useState<QuestionForm>({ topic: null, question: early.text, period: "앞으로 1년", options: "", constraints: "", domain: entry.domain, plan: "core" });
  // 마지막으로 직접 고른 주제. 질문만으로 뚜렷하지 않을 때 쓴다.
  const [hint, setHint] = useState<TopicId | null>(null);
  const asked = useMemo<AskedForm>(() => ({ ...form, topic: form.topic || guessTopic(form.question, hint) }), [form, hint]);
  // 0 은 질문을 적는 첫 화면, 1 은 확인하고 결제하는 화면이다.
  const [step, setStep] = useState(0);
  const [moved, setMoved] = useState(false);
  const [row, setRow] = useState<ChatConsultation | null>(null);
  // 주소로 다시 열었거나 카드를 뽑은 미결제 상담은 단계 대신 결제 화면을 보인다.
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState<{ id: string; error: string } | null>(entry.consultationId ? { id: entry.consultationId, error: "" } : null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [stage, setStage] = useState<PaymentFailureStage | null>(null);
  const [sheet, setSheet] = useState(false);
  const [closed, setClosed] = useState(false);
  const [birthDraft, setBirthDraft] = useState<ProfileInputDraft>();
  const profiles = useProfiles();
  const { ensurePaidAccess } = useCoinGate();
  const person = profiles.profiles.find((item) => profileKey(item) === profiles.profileId) || null;

  const mounted = useRef(true);
  const lock = useRef(false);
  const current = useRef<ChatConsultation | null>(null);
  const attempt = useRef<{ key: string; id: string } | null>(null);
  const visit = useRef(0);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const show = useCallback((next: ChatConsultation | null) => {
    if (!mounted.current) return;
    current.current = next;
    setRow(next);
    if (next?.paid) { storage.drop(DRAFT_KEY); storage.drop(checkingKey(next.id)); setNotice(""); setStage(null); }
  }, []);
  /** 결제가 멈춘 단계를 상담별로 남긴다. 결제됐을 수 있는 단계만 새로 고친 뒤에도 남는다. */
  const mark = useCallback((id: string, next: PaymentFailureStage | null) => {
    const kept = checkingOf(next);
    if (kept) storage.set(checkingKey(id), kept); else storage.drop(checkingKey(id));
    if (mounted.current) setStage(next);
  }, []);
  const clearNotice = useCallback(() => { setNotice(""); setStage(null); }, []);

  /** 결제가 끝난 뒤의 오류. 이미 결제됐을 수 있으므로 다시 결제하게 하지 않는다. */
  const holdPaid = useCallback((cause: unknown) => {
    if (!mounted.current) return;
    if (cause instanceof ConsultationApiError && cause.status === 401) { setNotice(LOGIN_LOST); setSheet(true); return; }
    setNotice(cause instanceof ConsultationApiError && cause.code === "PAYMENT_CONFIRMATION_DELAYED" ? cause.message : stageNotice("paidPending"));
  }, []);
  const failWith = useCallback((cause: unknown, fallback: string) => {
    if (!mounted.current) return;
    if (cause instanceof ConsultationApiError && cause.status === 401) { setNotice(LOGIN_LOST); setSheet(true); return; }
    setNotice(cause instanceof ConsultationApiError && cause.message ? cause.message : fallback);
  }, []);
  /** 한 번에 한 가지 일만 한다. 두 번 눌러도 주문과 결제창은 하나다. */
  const once = useCallback(async (run: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await run(); } finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, []);

  const buildResume = usePaidResume(RESUME_KIND, async (args) => {
    const id = String(args.consultationId || "");
    if (!isConsultationId(id)) return false;
    setConsultationParam(id); setOpened(true); mark(id, "paidPending"); setNotice(CHECKING);
    try { show(await waitForActivation(id)); setOpening(null); return true; } catch (cause) { holdPaid(cause); return false; }
  });

  const open = useCallback(async (id: string) => {
    const turn = visit.current += 1;
    const stale = () => !mounted.current || turn !== visit.current;
    setOpening({ id, error: "" });
    try {
      // 읽기만으로 끝나야 다시 열 때 결제·생성 요청이 나가지 않는다. 결제 전 주문만 증빙을 확인한다.
      let next = same(await consultationApi.read(id), id);
      if (stale()) return;
      if (!isOurs(next)) { window.location.replace(`/fortune-chat/?consultation=${id}`); return; }
      if (canOfferCheckout(next)) next = await readWithEvidence(id);
      if (stale()) return;
      const kept = next.paid ? null : restoreChecking(storage.get(checkingKey(id)));
      setOpened(true); show(next); setOpening(null); setStage(kept);
      if (kept) setNotice((now) => now || stageNotice(kept));
    } catch (cause) {
      if (stale()) return;
      const lost = cause instanceof ConsultationApiError && cause.status === 401;
      const missing = cause instanceof ConsultationApiError && cause.status === 404;
      setOpening({ id, error: lost ? LOGIN_LOST : missing ? "이 상담을 찾지 못했어요. 결제하셨다면 그때 쓴 계정으로 로그인했는지 확인해 주세요." : "상담을 여는 데 잠시 문제가 생겼어요. 결제와 답은 그대로 있어요." });
      if (lost) setSheet(true);
    }
  }, [show]);

  // 처음 열 때: 상담 주소면 그 상담을, 아니면 30분 안에 적던 내용을 이어 준다.
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (entry.consultationId) { void open(entry.consultationId); return; }
    const birth = restoreBirthDraft(storage.get(BIRTH_DRAFT_KEY));
    storage.drop(BIRTH_DRAFT_KEY);
    if (birth) setBirthDraft(birth);
    const draft = restoreDraft(storage.get(DRAFT_KEY));
    const resume = search.get("resume") === "1";
    if (draft && (resume || !early.text)) {
      const { topic, question, period, options, constraints, domain, plan } = draft;
      setForm({ topic, question, period, options, constraints, plan, domain: search.has("domain") && !resume ? entry.domain : domain });
      if (resume) setStep(draft.step);
    }
    if (resume) window.history.replaceState({ ...window.history.state, yeoniStep: draft?.step || 0 }, "", window.location.pathname);
  }, [early, entry, open]);

  useEffect(() => { if (isMobileAppRuntime()) setClosed(true); void consultationApi.catalog().then((catalog) => { if (mounted.current && catalog) setClosed(isMobileAppRuntime() || !catalog.enabled || !catalog.oneQuestion?.length); }); }, []);

  useEffect(() => {
    if (!asked.question.trim() || row?.paid) return;
    storage.set(DRAFT_KEY, draftOf({ ...asked, profileId: profiles.profileId || "", step }));
  }, [asked, step, row?.paid, profiles.profileId]);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const { consultationId } = parseEntry(window.location.search);
      const to = event.state?.yeoniStep ? 1 : 0;
      setMoved(true);
      if (consultationId) {
        if (current.current?.id === consultationId) setStep(to); else void open(consultationId);
        return;
      }
      visit.current += 1;
      show(null); setOpened(false); setOpening(null); clearNotice(); setStep(to);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [clearNotice, open, show]);

  const go = (to: number) => {
    const state = window.history.state;
    window.history.pushState({ ...state, yeoniStep: to, yeoniDepth: (state?.yeoniDepth || 0) + 1 }, "", window.location.pathname);
    if (!paymentStageForbidsRepay(stage)) clearNotice();
    setMoved(true); setStep(to);
  };
  // 카드 뽑기와 남은 결제는 확인 화면 위에 덮인다. 이전을 누르면 확인 화면으로 돌아간다.
  const covered = Boolean(row) && (opened || row?.state === "AWAITING_DRAW");
  const back = () => {
    if (covered) { clearNotice(); show(null); setOpened(false); setConsultationParam(""); }
    else if (window.history.state?.yeoniDepth > 0) window.history.back();
    else { clearNotice(); setMoved(true); setStep(0); }
  };
  const change = (patch: Partial<QuestionForm>) => {
    setForm((now) => ({ ...now, ...patch }));
    if (patch.topic) setHint(patch.topic); else if (patch.question === "") setHint(null);
    clearNotice();
    if (current.current && !current.current.paid) { show(null); setOpened(false); setConsultationParam(""); }
  };
  const startNew = () => {
    attempt.current = null; storage.drop(DRAFT_KEY); visit.current += 1;
    setForm((now) => ({ ...now, topic: null, question: "", options: "", constraints: "" }));
    setHint(null); show(null); setOpened(false); go(0);
  };

  const signedIn = async () => {
    let decision = decideCheckoutAuth(getAuthState());
    if (decision === "refresh") {
      try { await refreshAuth({ silent: true }); } catch { /* 아래에서 다시 판정한다 */ }
      decision = decideCheckoutAuth(getAuthState());
    }
    if (decision === "login") setSheet(true);
    else if (decision !== "proceed") setNotice("로그인 상태를 확인하지 못했어요. 잠시 후 다시 눌러 주세요.");
    return decision === "proceed";
  };

  const charge = async (id: string) => {
    const kept = restoreChecking(storage.get(checkingKey(id)));
    if (kept) { setStage(kept); setNotice(stageNotice(kept)); return; }
    const guarded = await guardCheckout(() => readWithEvidence(id), (fresh) => ensurePaidAccess({
      featureKey: fresh.paidFeatureKey, coinPrice: fresh.product.priceKRW / 100, amountKRW: fresh.product.priceKRW, reason: "연이 한 질문 상담", requestId: fresh.paymentRequestId,
      allowedPaymentModes: ["direct"], disablePassFirst: true, disablePassChoice: true, resume: buildResume({ consultationId: id }),
    }));
    if (!guarded.opened) {
      if (guarded.row) { show(guarded.row); if (!guarded.row.paid) setNotice("상담 상태가 바뀌어 결제창을 열지 않았어요. 잠시 후 다시 확인해 주세요."); } else failWith(guarded.error, "상담 상태를 확인하지 못해 결제창을 열지 않았어요. 잠시 후 다시 눌러 주세요.");
      return;
    }
    const gate = guarded.result;
    if (!gate.ok) {
      if (gate.code === "AUTH_REQUIRED") { setNotice(LOGIN_LOST); setSheet(true); return; }
      const stopped = paymentStop(gate);
      mark(id, stopped.stage); setNotice(stopped.notice);
      return;
    }
    mark(id, "paidPending"); setNotice(CHECKING);
    try { show(await waitForActivation(id)); } catch (cause) { holdPaid(cause); }
  };

  const submit = () => once(async () => {
    clearNotice();
    // 빈 곳은 확인 화면이 펴서 보여 준다. 여기서는 모자란 주문이 나가지 않게만 막는다.
    const check = checkQuestion(asked);
    const tarot = asked.domain === "tarot";
    if (check.gaps.length || check.safety || !supportsPeriod(asked.domain, asked.period)) return;
    if (!(await signedIn())) return;
    if (!tarot && (!person || missingInputs(asked.domain, person).length)) return;
    try {
      const spread = tarot ? plannedSpread(emptyTarotPlan, asked.question, "mackerel") : null;
      const input = { ...asked, ...(spread ? { tarot: { tarotSpreadId: spread.id, tarotInputs: plannedInputs(emptyTarotPlan, spread) } } : { profileId: profiles.profileId || "" }) };
      const key = JSON.stringify(orderBody({ ...input, attemptId: "" }));
      // 같은 내용으로 다시 누르면 같은 상담이 열린다. 내용이 달라야 새 상담이다.
      if (attempt.current?.key !== key) attempt.current = { key, id: crypto.randomUUID() };
      const next = await consultationApi.create(orderBody({ ...input, attemptId: attempt.current.id }) as CreateConsultationInput);
      setConsultationParam(next.id); show(next);
      if (next.paid || next.state === "AWAITING_DRAW") return;
      await charge(next.id);
    } catch (cause) {
      if (cause instanceof ConsultationApiError && cause.code === "PRODUCT_SALE_DISABLED") setClosed(true);
      failWith(cause, "상담을 준비하지 못했어요. 결제는 되지 않았어요. 잠시 후 다시 눌러 주세요.");
    }
  });
  const payAgain = () => once(async () => {
    const id = current.current?.id;
    if (!id) return;
    clearNotice();
    if (await signedIn()) await charge(id);
  });
  const recheck = () => once(async () => {
    const id = current.current?.id;
    if (!id) { clearNotice(); return; }
    try {
      const next = await readWithEvidence(id);
      show(next);
      if (next.paid) return;
      if (stage === "paidPending" && restoreChecking(storage.get(checkingKey(id)))) setNotice("아직 결제를 확인하는 중이에요. 다시 결제하지 말고 잠시 후 한 번 더 확인해 주세요.");
      else { mark(id, null); setNotice("결제된 내역이 아직 없어요. 결제를 마치지 않으셨다면 다시 결제할 수 있어요."); }
    } catch (cause) { failWith(cause, "결제를 확인하지 못했어요. 잠시 후 다시 확인해 주세요."); }
  });
  const draw = (body: { picks: number[] } | { auto: true }) => once(async () => {
    const id = current.current?.id;
    if (!id) return;
    clearNotice();
    try { const next = await consultationApi.draw(id, body); setOpened(true); show(next); } catch (cause) { failWith(cause, "카드를 정하지 못했어요. 고른 카드는 그대로 있으니 다시 눌러 주세요."); }
  });
  const retry = () => once(async () => {
    const id = current.current?.id;
    if (!id) return;
    setNotice("");
    try { show(same(await consultationApi.generate(id), id)); } catch (cause) { failWith(cause, "이어서 쓰지 못했어요. 잠시 후 다시 눌러 주세요. 다시 결제하지 않아도 돼요."); }
  });

  // 결제한 상담은 다 쓸 때까지 저장된 장을 다시 읽는다. 화면에서 생성을 부르지 않는다.
  useEffect(() => {
    if (!row?.paid || ["COMPLETED", "REFUNDED", "AWAITING_FOLLOWUP"].includes(row.state) || row.errorCode === "PAYMENT_NOT_ACTIVE") return undefined;
    let alive = true;
    const timer = window.setTimeout(() => {
      consultationApi.read(row.id).then((next) => { if (alive) show(same(next, row.id)); }).catch((cause) => {
        if (!alive) return;
        if (cause instanceof ConsultationApiError && cause.status === 401) { setNotice(LOGIN_LOST); setSheet(true); return; }
        setRow({ ...row });
      });
    }, HELD.includes(row.errorCode || "") ? HELD_POLL_MS : POLL_MS);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [row, show]);

  // 다른 탭이나 결제 앱에서 결제를 마치고 돌아오면 바로 이어 연다.
  const unpaidId = row && canOfferCheckout(row) ? row.id : "";
  useEffect(() => {
    if (!unpaidId) return undefined;
    const check = () => {
      if (document.visibilityState !== "visible" || lock.current) return;
      readWithEvidence(unpaidId).then((next) => { if (next.paid && current.current?.id === unpaidId) show(next); }).catch(() => undefined);
    };
    window.addEventListener("focus", check); document.addEventListener("visibilitychange", check);
    return () => { window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", check); };
  }, [show, unpaidId]);

  const pay = useMemo<Omit<PayState, "onCheck">>(() => ({ busy, notice, locked: Boolean(row) && (paymentStageForbidsRepay(stage) || !canOfferCheckout(row!)) }), [busy, notice, row, stage]);
  const login = (draft?: ProfileInputDraft) => {
    if (draft) { storage.set(BIRTH_DRAFT_KEY, birthDraftOf(draft)); setBirthDraft(draft); }
    setSheet(true);
  };

  const openId = row?.id || opening?.id;
  const loginSheet = <LoginSheet open={sheet} productTitle="연이의 한 질문 상담" nextPath={openId ? `${PATH}?consultation=${openId}` : `${PATH}?resume=1`} onClose={() => setSheet(false)} />;
  const finished = row && (row.paid || row.state === "REFUNDED");
  if (!row && !opening && step === 0) return <QuestionIntro question={form.question} closed={closed} focus={moved ? "title" : early.focused ? "question" : undefined} onChange={change} onNext={() => go(1)} />;

  let body;
  if (opening && !row) {
    body = (
      <div className={styles.step} role="status">
        <h1>{opening.error ? "상담을 아직 열지 못했어요" : "상담을 여는 중이에요"}</h1>
        {opening.error && <>
          <p className={styles.notice}>{opening.error}</p>
          <button type="button" className={styles.primary} onClick={() => void open(opening.id)}>다시 열기</button>
        </>}
      </div>
    );
  } else if (row && finished) body = <QuestionResult row={row} busy={busy} notice={notice} onRow={show} onNew={startNew} onRetry={() => void retry()} />;
  else if (row?.state === "AWAITING_DRAW") body = <TarotDraw row={row} busy={busy} notice={notice} onDraw={(picked) => void draw(picked)} />;
  else if (row && opened) body = <PayPanel row={row} pay={{ ...pay, onCheck: () => void recheck() }} onPay={() => void payAgain()} />;
  else body = <ConfirmStep form={asked} profiles={profiles} birthDraft={birthDraft} onDraftUsed={() => setBirthDraft(undefined)} onLogin={login} pay={{ ...pay, onCheck: () => void recheck() }} closed={closed} onChange={change} onPay={() => void submit()} />;

  return (
    <>
      <div className={styles.page}>
        <TopBar onBack={finished || opening || (covered && !step) ? undefined : back} />
        <main className={styles.flow}>{body}</main>
      </div>
      {loginSheet}
    </>
  );
}
