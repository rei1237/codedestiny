"use client";

/**
 * 보관된 인연의 서 — 읽기 전용 몰입 코덱스.
 *
 * 이 라우트는 사이트맵에 없어 서버 렌더 텍스트 하한(1,800자) 대상이 아니다.
 * 그래서 코덱스 아래에 서비스 설명·주의사항을 두지 않는다 — 봉인 문장에서 끝난다.
 * 회당 결제지만 결과는 서버에 영구 저장되므로 이 화면은 재결제 없이 열린다.
 */

import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import { chapterAdviceTopics } from "@/js/recommendations-context.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { isRetriableResultPollFailure } from "@/app/_lib/consultationResultPolling";
// 🔴 이어쓰기 루프의 정본. 진입 화면(MasterLoveCodexPage)과 **같은 함수**를 쓴다 — 여기에
//    사본을 만들면 두 화면의 재시도·정체 예산이 갈라진다.
import { runCodexBatches, fetchCodexSession, postCodexJson, type CodexGenerationProgress } from "@/src/features/master-love-codex/_lib/runCodexBatches";
import { MASTER_LOVE_CODEX_TOTAL_CHAPTERS } from "@/src/features/master-love-codex/constants";
import CodexAmbience from "@/src/features/master-love-codex/components/CodexAmbience";
import CodexReader, { type CodexChapter, type CodexLoveDna } from "@/src/features/master-love-codex/components/CodexReader";
import CodexShell from "@/src/features/master-love-codex/components/CodexShell";
import CodexGenerating from "@/src/features/master-love-codex/components/CodexGenerating";
import ResultNextSteps, { profileDraftFromBirthInfo } from "@/components/fortune/ResultNextSteps";
import { masterLoveCodexBgmTracks } from "@/src/features/master-love-codex/data/assets";
import { type CodexOutlineEntry } from "@/src/features/master-love-codex/data/acts";
import { codexStepLabel, getMasterLoveCodexCopy, useMasterLoveCodexLocale, type MasterLoveCodexCopy } from "@/src/features/master-love-codex/_lib/copy";
import styles from "@/src/features/master-love-codex/styles/codex.module.css";
import { masterLoveCodexBilling } from "@/src/features/master-love-codex/constants";

type SessionState = {
  consultation?: import("@/src/features/master-love-codex/_lib/consultation").CodexConsultation | null;
  sessionId: string;
  status: string;
  /**
   * /session 이 함께 내려주는 생성 토큰(worker/routes/master-love-codex.js sessionWithAccessToken).
   * 🔴 이걸 담아야 이 화면이 재결제 없이 /generate 를 직접 밀 수 있다 — 없으면 이어쓰기 주체가
   *    될 수 없고 예전처럼 "이어 쓰기" 링크로 진입 화면에 되돌려보내는 수밖에 없다.
   */
  accessToken?: string;
  /** 서버가 준 모드 — 궁합판이면 막 제목·표지가 관계 축으로 바뀐다 */
  mode?: "solo" | "compat";
  /** paid / pass / monthly_credit / admin — 리포트 표식의 금액 표기를 가른다 */
  accessType?: string;
  chapters: CodexChapter[];
  /**
   * 서버가 주는 **기대 장 목록**(publicSession 의 outline). 받은 장이 아니라 이쪽이
   * 목차·막 이동·장 수 표기의 정본이다. 🔴 여기서 복사를 빠뜨리면 리더가 다시 "받은 장 =
   * 전체 구성" 으로 되돌아가 1장짜리 책이 완성본처럼 보인다.
   */
  outline?: CodexOutlineEntry[];
  loveDna: CodexLoveDna | null;
  totalCharCount: number;
  generationProgress?: CodexGenerationProgress;
  /** 서버 문서의 마지막 변경 시각 — 늦게 도착한 옛 응답을 가려낸다 */
  updatedAt?: string;
  retryable?: boolean;
  retryAfterMs?: number;
  message?: string;
  /** 닫힌 세션의 사유. GENERATION_FAILED_REFUNDED = 최종 실패 + 자동 환불(S16, 본문 없음) */
  reason?: string;
  /** R7: 다시 시도 보류(reason RETRY_AVAILABLE)일 때만 온다. refundAt 까지 추가 결제·차감 없이 다시 시도할 수 있다. */
  retry?: { available: boolean; refundAt?: string } | null;
  birthInfo: {
    name?: string;
    gender?: string;
    birthDate?: string;
    birthTime?: string;
    birthTimeUnknown?: boolean;
    calendarType?: string;
  } | null;
};

/**
 * 늦게 도착한 옛 응답인가.
 *
 * 이 화면은 `/session` 조회와 `/generate` 이어쓰기를 **동시에** 돌린다. 먼저 떠난 요청이 나중에
 * 도착하는 일이 실제로 일어나고, 그때 옛 응답을 그대로 반영하면 쌓이던 장·진행률이 뒤로 간다.
 * 계정 전환 직후 다른 세션의 응답이 들어오는 경로도 같이 막는다.
 */
export function isStaleCodexUpdate(
  current: { sessionId: string; updatedAt?: string } | null,
  sessionId: string,
  updatedAt?: string | null,
): boolean {
  if (!current) return false;
  if (current.sessionId && sessionId && current.sessionId !== sessionId) return true;
  const incoming = Date.parse(String(updatedAt || ""));
  const seen = Date.parse(String(current.updatedAt || ""));
  // 한쪽이라도 시각이 없으면 비교할 근거가 없다 — 막지 않는다(새 응답을 버리는 쪽이 더 위험하다).
  return Number.isFinite(incoming) && Number.isFinite(seen) && incoming < seen;
}

function buildBirthLine(birthInfo: SessionState["birthInfo"], copy: MasterLoveCodexCopy) {
  if (!birthInfo) return "";
  const parts: string[] = [birthInfo.calendarType === "lunar" ? copy.calendarLunar : copy.calendarSolar];
  if (birthInfo.birthDate) parts.push(birthInfo.birthDate);
  parts.push(birthInfo.birthTimeUnknown ? copy.birthTimeUnknownShort : birthInfo.birthTime || "");
  if (birthInfo.gender) parts.push(birthInfo.gender === "male" ? copy.genderMale : copy.genderFemale);
  return parts.filter(Boolean).join(" · ");
}

export default function MasterLoveCodexResultClient() {
  // 🔴 useMasterLoveCodexCopy() 를 그대로 쓰면 안 된다 — getMasterLoveCodexCopy 가 EN 과 스프레드
  //    병합을 하므로 **렌더마다 새 객체**를 돌려준다. 그 값을 아래 load 의 의존성에 넣는 순간
  //    useCallback 이 매 렌더 새로 만들어지고, 그것을 보는 useEffect 가 다시 돌아 무한 fetch 가 된다.
  //    로케일로 메모해 신원을 고정한다(이 레포의 언어 전환은 경로 이동이라 실제로는 안 바뀐다).
  const locale = useMasterLoveCodexLocale();
  const copy = useMemo(() => getMasterLoveCodexCopy(locale), [locale]);
  const [session, setSession] = useState<SessionState | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // 이어쓰기 상태. `error` 와 섞지 않는다 — 여긴 이미 열린 책이고, 실패해도 지금까지의 장은 읽힌다.
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState("");
  /** R7 다시 시도·환불 요청 전송 상태와 그 실패 안내 */
  const [heldBusy, setHeldBusy] = useState(false);
  const [heldError, setHeldError] = useState("");
  /** 이어쓰기를 이미 건 세션. StrictMode 이중 마운트에서 루프 두 개가 락을 서로 뺏는 것을 막는다. */
  const resumeStartedForRef = useRef("");
  /** 화면을 떠나면 루프를 멈춘다 — 언마운트 뒤 setState 와 유령 /generate 왕복을 남기지 않는다. */
  const stoppedRef = useRef(false);
  const runningRef = useRef(false);
  const loadInFlightRef = useRef<{ epoch: number; isCurrent: () => boolean; promise: Promise<SessionState | undefined> } | null>(null);
  const recoveryInFlightRef = useRef(false);
  const [accountEpoch, setAccountEpoch] = useState(0);
  const captureOwner = usePaidDeliveryScope(() => {
    stoppedRef.current = true; resumeStartedForRef.current = "";
    runningRef.current = false;
    // 이전 소유자의 조회가 끝나기 전에도 새 소유자의 저장본을 다시 읽어야 한다.
    // 오래된 요청은 captureOwner 가 버리고, finally 의 동일성 검사는 새 요청을 보존한다.
    loadInFlightRef.current = null;
    setSession(null); setError(""); setResumeError(""); setResuming(false); setLoading(true);
    setAccountEpoch(value => value + 1);
  });

  const loadSession = useCallback(async () => {
    if (typeof window === "undefined") return;
    const isCurrent = captureOwner();
    const sessionId = new URLSearchParams(window.location.search).get("sessionId") || "";
    if (!sessionId) {
      setError(copy.resultMissingSessionIdError);
      setLoading(false);
      return;
    }
    try {
      const { status, data: payload } = await fetchCodexSession(sessionId);
      if (!isCurrent()) return;
      // S16: 최종 실패로 환불까지 끝난 세션은 본문 없이 환불 안내만 온다(503 이지만 재시도 대상이 아니다).
      if (payload?.reason === "GENERATION_FAILED_REFUNDED" && payload?.status === "generation_failed") {
        setError("");
        const failed: SessionState = {
          sessionId: String(payload.sessionId || sessionId), status: "generation_failed", chapters: [],
          loveDna: null, totalCharCount: 0, retryable: false, reason: "GENERATION_FAILED_REFUNDED",
          message: payload.message ? String(payload.message) : undefined, birthInfo: null,
        };
        setSession((current) => current && current.sessionId === failed.sessionId
          ? { ...current, ...failed, birthInfo: current.birthInfo, mode: current.mode, accessType: current.accessType }
          : failed);
        return failed;
      }
      if (status >= 400 || !payload?.ok) {
        if (isRetriableResultPollFailure(status, payload)) {
          setError(copy.resultUnstableRefreshError);
        } else if (status === 401) {
          setError(copy.errorText.LOGIN_REQUIRED);
        } else if (status === 404) {
          setError(copy.resultNotFoundError);
        } else {
          setError(payload?.message || copy.resultLoadFailedError);
        }
        setLoading(false);
        return;
      }
      setError("");
      const latest: SessionState = {
        sessionId: String(payload.sessionId || sessionId),
        status: String(payload.status || ""),
        accessToken: String(payload.accessToken || ""),
        // 🔴 mode 를 복사하지 않으면 아래 CodexReader 로 항상 undefined 가 내려가,
        //    궁합판 리포트가 개인판 막 제목·표지로 열린다(서버는 정상적으로 내려준다).
        mode: payload.mode === "compat" ? "compat" : "solo",
        accessType: String(payload.accessType || ""),
        chapters: Array.isArray(payload.chapters) ? payload.chapters : [],
        outline: Array.isArray(payload.outline) ? payload.outline : undefined,
        loveDna: payload.loveDna || null,
        totalCharCount: Number(payload.totalCharCount || 0),
        generationProgress: payload.generationProgress,
        updatedAt: payload.updatedAt ? String(payload.updatedAt) : undefined,
        retryable: payload.retryable, retryAfterMs: payload.retryAfterMs, message: payload.message,
        reason: payload.reason ? String(payload.reason) : undefined,
        retry: payload.retry?.available ? { available: true, refundAt: payload.retry.refundAt ? String(payload.retry.refundAt) : undefined } : null,
        birthInfo: payload.birthInfo || null,
        consultation: payload.consultation || null,
      };
      setSession((current) => (isStaleCodexUpdate(current, latest.sessionId, latest.updatedAt) ? current : latest));
      return latest;
    } catch {
      if (isCurrent()) setError(copy.errorText.NETWORK_ERROR);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [captureOwner, copy]);

  const load = useCallback(async () => {
    if (loadInFlightRef.current?.epoch === accountEpoch && loadInFlightRef.current.isCurrent()) return loadInFlightRef.current.promise;
    // 개발 StrictMode 는 effect 를 정리한 직후 다시 설치한다. 그 사이 첫 조회의
    // owner scope 는 무효가 되므로, 같은 계정 번호여도 그 Promise 를 재사용하지 않는다.
    const isCurrent = captureOwner();
    const pending = loadSession();
    loadInFlightRef.current = { epoch: accountEpoch, isCurrent, promise: pending };
    try { return await pending; }
    finally { if (loadInFlightRef.current?.promise === pending) loadInFlightRef.current = null; }
  }, [loadSession, captureOwner, accountEpoch]);

  useEffect(() => { void load(); }, [load, accountEpoch]);
  useEffect(() => () => { stoppedRef.current = true; }, []);

  /**
   * 미완성 세션을 **이 화면에서** 끝까지 쓴다.
   *
   * 원래 배치 루프는 진입 화면에만 있어서, 완주하려면 그 탭이 5~10분 살아 있어야 했다. PG
   * 리다이렉트로 돌아온 모바일 문서가 정확히 그 조건을 못 채워 "결제했는데 책이 미완성"이
   * 반복됐다. 여기서 이으면 사용자가 실제로 머무는 읽기 화면이 완성을 책임진다.
   */
  const resume = useCallback(async (target: SessionState) => {
    if (runningRef.current || target.status === "completed" || target.retryable === false) return;
    const isCurrent = captureOwner();
    const accessToken = String(target.accessToken || "");
    // 토큰이 없으면 서버가 이 세션을 이 문서에 이어쓰도록 허가하지 않은 것이다 — 링크로 돌려보낸다.
    if (!accessToken) return;
    runningRef.current = true;
    setResuming(true);
    setResumeError("");
    try {
      await runCodexBatches({
        sessionId: target.sessionId,
        accessToken,
        seed: { sessionId: target.sessionId, status: target.status, accessToken, chapters: target.chapters, generationProgress: target.generationProgress,
          retryable: target.retryable, retryAfterMs: target.retryAfterMs },
        errorText: copy.errorText,
        shouldStop: () => stoppedRef.current || !isCurrent() || document.hidden || !navigator.onLine,
        onProgress: (next) => {
          if (!isCurrent()) return;
          setSession((current) => {
            if (!current) return current;
            const nextUpdatedAt = next.updatedAt ? String(next.updatedAt) : undefined;
            if (isStaleCodexUpdate(current, String(next.sessionId || current.sessionId), nextUpdatedAt)) return current;
            return {
              ...current,
              status: String(next.status || current.status),
              accessToken: String(next.accessToken || current.accessToken || ""),
              chapters: Array.isArray(next.chapters) ? next.chapters : current.chapters,
              // 🔴 목차도 함께 갱신한다 — 빠뜨리면 이어쓰는 동안 장 상태가 첫 조회 시점에 멈춘다.
              outline: Array.isArray(next.outline) ? next.outline : current.outline,
              loveDna: next.loveDna ?? current.loveDna,
              totalCharCount: Number(next.totalCharCount ?? current.totalCharCount),
              generationProgress: next.generationProgress ?? current.generationProgress,
              updatedAt: nextUpdatedAt ?? current.updatedAt,
              retryable: next.retryable, retryAfterMs: next.retryAfterMs, message: next.message,
              reason: next.reason ? String(next.reason) : undefined,
            };
          });
        },
      });
      // 마지막 배치 응답에는 loveDna·글자수 같은 마무리 필드가 아직 없을 수 있다. 완성본을 한 번 다시 읽는다.
      if (!stoppedRef.current && isCurrent()) await load();
    } catch (caught) {
      if (stoppedRef.current || !isCurrent()) return;
      setResumeError(caught instanceof TypeError
        ? copy.errorText.NETWORK_ERROR
        : caught instanceof Error ? caught.message : copy.errorText.SERVER_ERROR);
      // S16: 최종 실패(자동 환불)로 닫혔으면 세션을 다시 읽어 재시도 없는 환불 안내로 고정한다.
      if (caught instanceof Error && caught.message === copy.errorText.GENERATION_FAILED_REFUNDED) void load();
    } finally {
      if (isCurrent()) runningRef.current = false;
      if (document.hidden || !navigator.onLine) resumeStartedForRef.current = "";
      if (!stoppedRef.current && isCurrent()) setResuming(false);
    }
  }, [captureOwner, copy, load]);

  useEffect(() => {
    if (!session || session.status === "completed" || !session.accessToken || session.retryable === false || document.hidden || !navigator.onLine) return;
    if (resumeStartedForRef.current === session.sessionId) return;
    resumeStartedForRef.current = session.sessionId;
    stoppedRef.current = false;
    void resume(session);
  }, [session, resume]);

  const retryResume = useCallback(async () => {
    if (runningRef.current || recoveryInFlightRef.current) return;
    recoveryInFlightRef.current = true;
    try {
      const latest = await load();
      if (!latest || latest.status === "completed" || latest.retryable === false || document.hidden || !navigator.onLine) return;
      stoppedRef.current = false;
      resumeStartedForRef.current = latest.sessionId;
      await resume(latest);
    } finally { recoveryInFlightRef.current = false; }
  }, [resume, load]);

  /**
   * R7: 보류된 책을 고객이 다시 연다(retry) 또는 환불을 고른다(refund-request). 결제창·이용권 확인을 타지 않는다 —
   * 서버가 소유자·창·환불 마커를 판정한다. 결과와 상관없이 세션을 다시 읽어 서버가 정한 상태를 그대로 보인다.
   */
  const sendHeldAction = useCallback(async (path: "retry" | "refund-request") => {
    if (!session || heldBusy || runningRef.current) return;
    const isCurrent = captureOwner();
    setHeldBusy(true);
    setHeldError("");
    try {
      const { status, data } = await postCodexJson(`/api/master-love-codex/${path}`, { sessionId: session.sessionId });
      if (!isCurrent()) return;
      if (status >= 400 && data?.reason !== "RETRY_WINDOW_EXPIRED") setHeldError(String(data?.message || "") || copy.errorText.SERVER_ERROR);
      resumeStartedForRef.current = "";
      await retryResume();
    } catch {
      if (isCurrent()) setHeldError(copy.errorText.NETWORK_ERROR);
    } finally {
      if (isCurrent()) setHeldBusy(false);
    }
  }, [session, heldBusy, captureOwner, copy, retryResume]);

  useEffect(() => {
    const recover = () => { if (!document.hidden && navigator.onLine) retryResume(); };
    window.addEventListener("online", recover);
    window.addEventListener("pageshow", recover);
    document.addEventListener("visibilitychange", recover);
    return () => { window.removeEventListener("online", recover); window.removeEventListener("pageshow", recover); document.removeEventListener("visibilitychange", recover); };
  }, [retryResume]);

  // 봉인을 여는 동안부터 본문까지 같은 트랙이 이어지도록, 프래그먼트의 첫 자식으로 둔다.
  // (열지 못한 경우에는 붙이지 않는다 — 오류 화면에는 음악을 얹지 않는다.)
  const ambience = <CodexAmbience track={masterLoveCodexBgmTracks.reading} />;

  if (loading) {
    return (
      <>
        {ambience}
        <CodexShell ariaLabel={copy.resultLoadingAriaLabel}>
          <div className="flex min-h-[100svh] items-center justify-center text-center">
            <p
              className={`${styles.numeral} text-[0.9375rem]`}
              style={{ letterSpacing: "0.24em", color: "var(--codex-gold)" }}
              aria-live="polite"
            >
              Unsealing
            </p>
          </div>
        </CodexShell>
      </>
    );
  }

  if (error || !session) {
    return (
      <CodexShell ariaLabel={copy.resultErrorAriaLabel}>
        <div className="flex min-h-[100svh] flex-col items-center justify-center text-center">
          <div className={styles.measure}>
            <p role="alert" className="text-[0.9375rem] leading-8">{error || copy.resultNotFoundFallback}</p>
            <div className="mt-10">
              <button type="button" className={styles.cta} onClick={() => { void load(); }}>{copy.resultResumeRetry}</button>
              <Link href="/master-love-codex" className={styles.cta}>{copy.resultBackToLanding}</Link>
            </div>
          </div>
        </div>
      </CodexShell>
    );
  }

  // 🔴 진행 표시의 정본은 서버 generationProgress 다. 1장이 도착해 화면이 리더로 바뀐 뒤에도
  //    완료가 확정될 때까지 K / N · 단계 · 퍼센트를 계속 싣는다 — 예전에는 리더로 바뀌는 순간
  //    진행 표시가 사라져서, 아직 쓰이는 중인 책이 완성본처럼 보였다(2026-09-19).
  const progress = session.generationProgress || null;
  const progressReady = Math.max(0, Number(progress?.validated ?? progress?.completed ?? session.chapters.length) || 0);
  const progressTotal = Math.max(0, Number(progress?.total ?? MASTER_LOVE_CODEX_TOTAL_CHAPTERS) || 0);
  // 서버가 percent 를 주지 않으면 만들어 내지 않는다 — null 이면 단계 문구만 '구성 확인 중'으로 둔다.
  const rawProgressPercent = Number(progress?.percent);
  const progressPercent = Number.isFinite(rawProgressPercent) ? Math.min(100, Math.max(0, Math.round(rawProgressPercent))) : null;
  const progressStepLabel = codexStepLabel(copy, progressPercent === null ? "" : String(progress?.step || ""));

  // 🔴 S16 (2026-11-19): 완료 전에는 본문을 보여 주지 않는다 — 생성 중 화면만. 서버도 완료 전 본문을 싣지 않는다.
  //    예외는 S16 이전 규칙으로 부분 전달된 채 닫힌 옛 책(generation_failed + 받은 장)뿐이다.
  const closedFailure = session.retryable === false;
  const heldRetry = closedFailure && session.reason === "RETRY_AVAILABLE" && Boolean(session.retry?.available);
  if (session.status !== "completed" && !(session.status === "generation_failed" && session.chapters.length)) {
    return <>{ambience}<CodexShell ariaLabel={copy.generatingAriaLabel(Boolean(resumeError))}>
      <CodexGenerating completed={session.generationProgress?.completed || 0} total={MASTER_LOVE_CODEX_TOTAL_CHAPTERS}
        progress={session.generationProgress}
        latestTitles={[]} name={session.birthInfo?.name || ""} mode={session.mode} accessType={session.accessType}
        error={heldRetry ? heldError || copy.errorText.RETRY_AVAILABLE : closedFailure
          ? (session.reason === "GENERATION_FAILED_REFUNDED" ? copy.errorText.GENERATION_FAILED_REFUNDED : session.message || copy.resultResumeFailedNotice)
          : resumeError || (!resuming ? copy.resultIncompleteNotice : "")}
        onRetry={heldRetry ? () => { void sendHeldAction("retry"); } : closedFailure ? undefined : retryResume}
        retryLabel={heldRetry ? copy.retryHeldButton : undefined}
        onRefundRequest={heldRetry ? () => { void sendHeldAction("refund-request"); } : undefined}
        actionBusy={heldBusy} />
    </CodexShell></>;
  }

  return (
    <>
      <h1 className="sr-only">{masterLoveCodexBilling(session.mode === "compat" ? "compat" : "solo", locale).title}</h1>
      {/*
        미완성 상태를 셋으로 가른다. 예전에는 셋 다 "아직 다 쓰이지 않았습니다 · 이어 쓰기"
        하나로 뭉뚱그려져, 지금 이 화면이 이어쓰는 중인지 멈춘 것인지 사용자가 알 수 없었다.
      */}
      {session.status !== "completed" ? (
        <div className="bg-[#0a0818] pt-6">
          <p className={`${styles.measure} text-center text-[0.8125rem] leading-7`} style={{ color: "#b9ad99" }}>
            {session.retryable === false ? session.message || copy.resultResumeFailedNotice : resumeError ? (
              <>
                {copy.resultResumeFailedNotice}{" "}
                <button
                  type="button"
                  onClick={retryResume}
                  className="underline underline-offset-4"
                  style={{ color: "#e8d5a3" }}
                >
                  {copy.resultResumeRetry}
                </button>
              </>
            ) : resuming ? (
              // aria-live 로 읽어 준다 — 화면을 못 보는 사용자에게도 장이 쌓이는 것이 전달돼야
              // "머물면 완성된다"는 안내가 실제로 지켜지는지 확인할 수 있다.
              <span aria-live="polite">
                {copy.resultResumingNotice(session.generationProgress?.completed || session.chapters.length, MASTER_LOVE_CODEX_TOTAL_CHAPTERS, session.generationProgress?.readable ?? session.chapters.length)}
              </span>
            ) : (
              <>
                {copy.resultIncompleteNotice}{" "}
                <Link href="/master-love-codex" className="underline underline-offset-4" style={{ color: "#e8d5a3" }}>
                  {copy.resultContinueWriting}
                </Link>
              </>
            )}
          </p>
          {/* 어느 갈래든 서버가 본 실제 진행을 함께 싣는다 — 멈춤·이어쓰기 안내만 뜨고 어디까지
              됐는지는 알 수 없던 자리다. 숫자·단계·퍼센트는 전부 서버 값이다. */}
          <p
            className={`${styles.measure} ${styles.numeral} mt-2 text-center text-[0.8125rem] leading-7`}
            style={{ letterSpacing: "0.12em", color: "#e8d5a3" }}
            aria-live="polite"
          >
            {progressReady} / {progressTotal} · {progressStepLabel}
            {progressPercent === null ? null : <> · {progressPercent}%</>}
          </p>
        </div>
      ) : null}
      <CodexReader consultation={session.consultation}
        completed={session.status === "completed"}
        chapters={session.chapters}
        outline={session.outline}
        totalChapters={session.generationProgress?.total}
        loveDna={session.loveDna}
        name={session.birthInfo?.name || ""}
        birthLine={buildBirthLine(session.birthInfo, copy)}
        totalCharCount={session.totalCharCount}
        sessionId={session.sessionId}
        mode={session.mode === "compat" ? "compat" : "solo"}
        accessType={session.accessType || ""}
      />
      {session.status === "completed" && <ResultNextSteps catalogId="love-pattern" profileDraft={profileDraftFromBirthInfo(session.birthInfo)}/>}
      {session.status === "completed" && <RecommendationResult service="master-love-codex" practiceTags={chapterAdviceTopics(session.chapters)}/>}
    </>
  );
}
