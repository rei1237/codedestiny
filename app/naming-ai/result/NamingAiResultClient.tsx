"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Check, Copy, Download, ScrollText } from "lucide-react";
import { getCurrentLoadingLocale, INTL_LOCALE_BY_LOADING_LOCALE } from "@/constants/loadingMessages";
import { authFetch } from "@/app/_lib/auth-client";
import { refreshAuth, useAuthStore, handleSessionInvalidated } from "@/app/_lib/auth-store";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { usePaidResume } from "@/app/hooks/usePaidResume";
import { runNamingReader } from "@/lib/naming-paid-reader.js";
import { friendlyErrorMessage } from "@/app/_lib/friendly-error";
import { clearNamingRetryPayload } from "../retryHandoff";
import ExpertRetryPanel, { expertRetryHoldOf, type ExpertRetryHold } from "@/app/components/ExpertRetryPanel";
import { parseAssistantSections, toDisplayText } from "@/lib/llm-text";
import { currentNamingResultCopy } from "./resultCopy";
import PagedResultViewer, { usePagedViewerMode } from "@/components/fortune/PagedResultViewer";
import AiResultProse from "@/components/fortune/AiResultProse";
import ConsultationShare from "@/components/fortune/ConsultationShare";
import ResultNextSteps from "@/components/fortune/ResultNextSteps";
import { namingShareChoices } from "@/lib/consultation-sharing";
import { withCharacterBreaks, yeoniBreaks } from "@/components/fortune/result-character-breaks";
import dynamic from "next/dynamic";
import { isV2Engine, type V2Engine, type V2Narration } from "../v2/namingV2Types";
import { readNamingEngineOptIn } from "../v2/engineOptIn";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import tone from "../naming-tone.module.css";

// v2 작명서(엔진 결과가 있는 회차)만 받는다 — 기존 v1 결과는 아래 legacy 섹션이 그대로 그린다.
const NamingV2Report = dynamic(() => import("../v2/NamingV2Report"), { ssr: false });

type DesiredNameCandidate = { hangul?: string; hanjaCandidates?: string[]; note?: string };

type NamingInputSnapshot = {
  gender?: string;
  birthDate?: string;
  birthTimeUnknown?: boolean;
  calendarType?: string;
  isLeapMonth?: boolean;
  familyName?: string;
  nameLength?: number;
  desiredType?: string;
  desiredSyllables?: string[];
  requiredSyllables?: string[];
  blockedSyllables?: string[];
  preferredStyle?: string;
  preferredImage?: string[];
  desiredNames?: DesiredNameCandidate[];
  memo?: string;
};

type NamingSajuSnapshot = {
  yearPillar?: string;
  monthPillar?: string;
  dayPillar?: string;
  hourPillar?: string;
  dayMaster?: string;
  fiveElementBalance?: string;
  approvedSaju?: unknown;
  usefulGodCandidates?: string;
  unfavorableGodCandidates?: string;
  recommendedNameElements?: string;
  avoidNameElements?: string;
};

type NamingNameCard = {
  name?: string;
  hanja?: string;
  meaning?: string;
  elements?: string;
  soundFlow?: string;
  suri?: string;
  summary?: string;
};

type NamingFinalPick = { name?: string; reason?: string };

type NamingResult = {
  status?: string; saved?: boolean; completedChapters?: string[]; totalChapters?: number;
  chapters?: Record<string, { id: number; title: string; body: string }>;
  generatedPrompt?: string;
  generatedResult?: string;
  nameCards?: NamingNameCard[];
  finalPick?: NamingFinalPick | null;
  provider?: string;
  model?: string;
  inputSnapshot?: NamingInputSnapshot | null;
  sajuSnapshot?: NamingSajuSnapshot | null;
  /** v2 회차만 있다(워커 engineResultFields). 없으면 legacy v1 렌더 — 저장된 구 결과를 덮어쓰지 않는다. */
  engineVersion?: string;
  engine?: V2Engine | null;
  narration?: V2Narration | null;
  generatedAt?: string | null;
};

type ResultEnvelope = {
  ok?: boolean;
  retryable?: boolean; resumeBody?: Record<string, unknown>;
  result?: NamingResult;
  message?: string;
};

// 🔴 8장 제목·성별·대기 문구는 이제 로케일 카피에서 온다(app/naming-ai/result/resultCopy.ts).
//    워커 프롬프트가 로케일별 작명 전통으로 갈라진 뒤(worker/lib/naming-locale-profile.js)
//    이 화면만 한국어면, 일본어 작명첩이 한국어 껍데기 안에 담겨 나온다.
const COPY = currentNamingResultCopy();

// 작명첩 8장 계약(worker/routes/naming-prompt.js buildGeneratedPrompt)과 동일한 제목.
const FALLBACK_SECTION_TITLES = COPY.chapterTitles;

// 8장 제목에만 맞고 본문 문장에는 잘 걸리지 않도록 제목 문구의 고유한 조각을 쓴다.
// 🔴 예전에는 한국어 패턴만 있었다. 프롬프트가 장 제목을 출력 언어로 옮기라고 지시하므로 비-ko
//    응답에는 그 낱말이 없어, 로케일이 바뀌면 매번 numberedHeadings 폴백(## N.)에 기대야 했다.
//    그 폴백은 모델이 장 번호를 지켰을 때만 듣는다 — 번호를 흘리면 문단 균등 분할로 떨어져
//    내용이 엉뚱한 장 제목 아래로 들어간다. 그래서 로케일별 제목 패턴을 1차 그물로 둔다.
const SECTION_TITLE_KEYWORDS = COPY.chapterTitleKeywords;

const GENDER_LABELS: Record<string, string> = { M: COPY.genderM, F: COPY.genderF, OTHER: COPY.genderOther };

// 생성 대기 중 회전 문구 — 작명가의 실제 작업 순서를 그대로 들려준다.
const WAIT_STEPS = COPY.waitSteps;

// 셸 색은 naming-tone.module.css(--nm-*) — 기본은 네오 밤 값 그대로, v2 작명서일 때만 밝은 연이 표지 값.
// Glow-Not-Shadow: 회색 드롭섀도 대신 평상시 플랫, 강조 지점만 브랜드 색 글로우.
const PANEL = "rounded-[28px] border border-[color:var(--nm-l-c4b5fd-20)] bg-[color:var(--nm-b-13102a-70)]";
const VIOLET_GLOW = "[box-shadow:var(--nm-glow)]";
const MOON_GLOW = "shadow-[0_0_44px_-8px_rgba(232,213,163,0.34),0_0_90px_-30px_rgba(167,139,250,0.28)]";

function toText(value: unknown) {
  return toDisplayText(value);
}

function genderLabel(value?: string) {
  const key = toText(value).toUpperCase();
  return GENDER_LABELS[key] || toText(value) || COPY.notEntered;
}

function calendarLabel(input?: NamingInputSnapshot | null) {
  if (!input) return "";
  const isLunar = toText(input.calendarType).startsWith("lunar");
  return `${isLunar ? COPY.lunar : COPY.solar}${input.isLeapMonth ? COPY.leapSuffix : ""}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 폴백으로 진행
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function buildResultEndpoint(executionId: string) {
  return `/api/naming-prompt/result/${encodeURIComponent(executionId)}`;
}

export type NamingNativeRead=(intentId:string,advance:boolean)=>Promise<{status:number;data:ResultEnvelope}>;
export default function NamingAiResultClient({nativeRead}:{nativeRead?:NamingNativeRead}={}) {
  const [executionId, setExecutionId] = useState("");
  const [queryReady, setQueryReady] = useState(false);
  const [result, setResult] = useState<NamingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  // R10: 웹 회차가 다시 시도 보류면 서버가 retry 를 돌려준다 — 추가 결제·차감 없는 다시 시도·환불 요청 패널을 띄운다.
  const [retryHold, setRetryHold] = useState<ExpertRetryHold | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [viewAll, setViewAll] = usePagedViewerMode("namingAiViewerModeV1");
  const [exportExpand, setExportExpand] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [waitStep, setWaitStep] = useState(0);
  const [readingChapter, setReadingChapter] = useState(1);

  useEffect(() => {
    setExecutionId(toText(new URLSearchParams(window.location.search).get(nativeRead?"intentId":"executionId")));
    setQueryReady(true);
  }, [nativeRead]);

  // 생성 대기 중에만 작명 단계 문구를 회전시킨다.
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => setWaitStep((step) => (step + 1) % WAIT_STEPS.length), 2200);
    return () => window.clearInterval(timer);
  }, [pending]);

  const { user: deliveryUser } = useAuthStore();
  const deliveryOwner = String(deliveryUser?.id || deliveryUser?.userId || deliveryUser?._id || deliveryUser?.uid || "");
  const readingKey = deliveryOwner && executionId ? `namingReadingV1:${encodeURIComponent(deliveryOwner)}:${executionId}` : "";
  useEffect(() => {
    let chapter = 1;
    try { const saved = Number(readingKey && localStorage.getItem(readingKey)); if (Number.isInteger(saved) && saved >= 1 && saved <= 8) chapter = saved; } catch {}
    setReadingChapter(chapter);
  }, [readingKey]);
  const chapterIds = result?.chapters ? Object.keys(result.chapters).map(Number).sort((a, b) => a - b) : [];
  const captureDelivery = usePaidDeliveryScope(() => { setResult(null); setPending(false); setFailed(false); setError(""); setLoading(true); });
  useEffect(() => { void refreshAuth({ silent: true }).catch(() => {}); }, []);
  usePaidResume("premium-naming-prompt", async () => {
    if (result?.status === "completed") return true;
    setRetryKey(key => key + 1); return false;
  });
  useEffect(() => {
    const resume = () => { if (document.visibilityState !== "hidden" && navigator.onLine !== false) setRetryKey(key => key + 1); };
    window.addEventListener("online", resume); document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume); window.addEventListener("focus", resume);
    return () => {
      window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume); window.removeEventListener("focus", resume);
    };
  }, []);
  useEffect(() => {
    if (!queryReady || !deliveryOwner) return;
    if (!executionId) { setError(COPY.errLinkMissing); setLoading(false); return; }
    let alive = true;
    const inScope = captureDelivery();
    const active = () => alive && inScope();
    setError(""); setFailed(false); setPending(true); setRetryHold(null);
    const read = async (url: string, body?: Record<string, unknown>) => {
      const response = await authFetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { method: "GET" });
      if (response.status === 401 && active()) handleSessionInvalidated({ redirect: true });
      return { status: response.status, data: await response.json() as ResultEnvelope };
    };
    void runNamingReader(executionId, {
      get: (id: string) => nativeRead?nativeRead(id,false):read(buildResultEndpoint(id)),
      post: (body: Record<string, unknown>) => nativeRead?nativeRead(executionId,true):read("/api/naming-prompt/generate", body),
      show: (value: NamingResult) => { if (active()) { setResult(value); setLoading(false); } },
      active, visible: () => document.visibilityState !== "hidden" && navigator.onLine !== false,
      wait: (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms)),
    }).then(complete => {
      if (!active()) return;
      setPending(!complete); setLoading(false);
      if (complete) clearNamingRetryPayload(executionId);
    }).catch(caught => {
      if (!active()) return;
      setFailed(true); setError(friendlyErrorMessage(caught, COPY.errGenerateFailed)); setLoading(false);
      if (!nativeRead) setRetryHold(expertRetryHoldOf((caught as { retryHold?: unknown } | null)?.retryHold, executionId));
    });
    return () => { alive = false; };
  }, [queryReady, executionId, retryKey, deliveryOwner, captureDelivery, nativeRead]);

  const sections = useMemo(
    () =>
      result?.chapters ? Object.values(result.chapters).sort((a, b) => a.id - b.id).map(chapter => ({ title: chapter.title, body: chapter.body })) : parseAssistantSections(result?.generatedResult || "", {
        titleKeywords: SECTION_TITLE_KEYWORDS,
        fallbackTitles: FALLBACK_SECTION_TITLES,
        minHeadings: 5,
        numberedHeadings: true,
      }),
    [result?.generatedResult, result?.chapters],
  );

  const nameCards = useMemo(
    () => (Array.isArray(result?.nameCards) ? result.nameCards.filter((card) => toText(card?.name)) : []),
    [result?.nameCards],
  );
  const finalPick = result?.finalPick && toText(result.finalPick.name) ? result.finalPick : null;
  const finalPickCard = useMemo(() => {
    if (!finalPick) return null;
    const pickName = toText(finalPick.name).replace(/\s+/g, "");
    return nameCards.find((card) => toText(card.name).replace(/\s+/g, "") === pickName) || null;
  }, [finalPick, nameCards]);
  const otherCards = useMemo(
    () => (finalPickCard ? nameCards.filter((card) => card !== finalPickCard) : nameCards),
    [nameCards, finalPickCard],
  );

  const input = result?.inputSnapshot || null;
  const saju = result?.sajuSnapshot || null;
  const v2Engine: V2Engine | null = result && isV2Engine(result.engine) ? result.engine : null;
  // 밝은 셸: v2 작명서면 켠다. 결과를 받기 전(대기·오류)에는 같은 탭의 v2 opt-in 을 따른다 — 서버 렌더와 맞추려고 마운트 뒤에 읽는다.
  const [optInTone, setOptInTone] = useState(false);
  useEffect(() => { setOptInTone(readNamingEngineOptIn()); }, []);
  const lightTone = result ? Boolean(v2Engine) : optInTone;
  const familyName = toText(input?.familyName) || COPY.notEntered;
  const generatedAt = result?.generatedAt ? new Date(result.generatedAt) : null;
  const generatedAtIntlLocale = INTL_LOCALE_BY_LOADING_LOCALE[getCurrentLoadingLocale()];
  const generatedAtLabel = generatedAt && !Number.isNaN(generatedAt.getTime())
    ? generatedAt.toLocaleDateString(generatedAtIntlLocale, { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString(generatedAtIntlLocale);

  const preferenceItems = [input?.preferredStyle, ...(input?.preferredImage || [])]
    .filter((item): item is string => Boolean(item))
    .map((item) => toText(item));

  const hasPreferenceCard = Boolean(
    input?.desiredType || preferenceItems.length || input?.desiredNames?.length || input?.memo
    || input?.desiredSyllables?.length || input?.requiredSyllables?.length || input?.blockedSyllables?.length,
  );

  const pillarRows: Array<[string, string | undefined]> = [
    [COPY.rowYearPillar, saju?.yearPillar],
    [COPY.rowMonthPillar, saju?.monthPillar],
    [COPY.rowDayPillar, saju?.dayPillar],
    [COPY.rowHourPillar, saju?.hourPillar],
  ];

  const viewerPages = useMemo(
    () =>
      withCharacterBreaks(
        sections.map((section, index) => ({
          id: `naming-section-${index}`,
          label: toText(section.title).slice(0, 12) || COPY.chapterFallback(index + 1),
          content: <NamingResultSection title={section.title} body={section.body} />,
        })),
        yeoniBreaks,
      ),
    [sections],
  );

  // 실패 상태의 "다시 시도": 폼에서 넘겨준 재시도 페이로드가 있으면 같은 이용권/결제 증거로 /generate를
  // 재호출해 재생성한다(백그라운드 실패/stale 레코드를 인계 → coin-gate 미호출 → 추가 차감 없음).
  // 페이로드가 없으면(URL 직접 진입) 재폴링만 한다. 어느 경우든 폴링 이펙트를 재실행해 상태에 수렴시킨다.
  async function handleRetry() {
    setRetryKey(key => key + 1);
  }

  async function handleCopyPrompt() {
    if (!result?.generatedPrompt) return;
    const ok = await copyTextToClipboard(result.generatedPrompt);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2000);
  }

  async function handlePdfDownload() {
    const element = document.getElementById("naming-ai-result-document");
    if (!element || pdfLoading || !result) return;
    // 페이지 뷰어가 숨긴 장(display:none)과 접힌 프롬프트 섹션은 html2canvas에서 빈 캔버스가 되므로
    // expandForExport로 전부 펼친 뒤 data-naming-pdf-page 마커 블록 단위로 캡처한다(블록마다 새 PDF 페이지).
    const detailsElements = Array.from(element.querySelectorAll("details"));
    const previousOpenStates = detailsElements.map((details) => details.open);
    setPdfLoading(true);
    setPdfError("");
    setExportExpand(true);
    try {
      detailsElements.forEach((details) => {
        details.open = true;
      });
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      await new Promise((resolve) => setTimeout(resolve, 120));
      const date = new Date().toISOString().slice(0, 10);
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await exportResultPdf({
        captureTargets: ["#naming-ai-result-document [data-naming-pdf-page]"],
        fileName: `naming-ai-result-${executionId}.pdf`,
        backgroundColor: lightTone ? "#fffaf7" : "#0a0818",
        cover: {
          title: COPY.pdfTitle(familyName),
          subtitle: `${toText(input?.birthDate) || COPY.birthDateMissing}${calendarLabel(input) ? ` (${calendarLabel(input)})` : ""}${COPY.pdfSubtitleSuffix}`,
          date,
        },
      });
    } catch {
      setPdfError(COPY.errPdfFailed);
    } finally {
      detailsElements.forEach((details, index) => {
        details.open = previousOpenStates[index] ?? details.open;
      });
      setExportExpand(false);
      setPdfLoading(false);
    }
  }

  return (
    <main className={`${tone.shell} ${lightTone ? tone.light : ""} relative min-h-screen overflow-hidden bg-[color:var(--nm-b-0a0818)] text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-body)]`}>
      <div className="pointer-events-none fixed inset-0 [background-image:var(--nm-backdrop-r)]" aria-hidden="true" />
      <div
        className="pointer-events-none fixed inset-0 opacity-70 [background:var(--nm-aura-r)]"
        aria-hidden="true"
      />

      <section className="relative mx-auto w-full max-w-5xl px-4 pb-6 pt-20 sm:px-6 sm:pb-9 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/naming-ai"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[color:var(--nm-l-c4b5fd-25)] bg-[color:var(--nm-b-13102a-60)] px-5 text-sm font-bold text-[color:var(--nm-t-f4eeff)] transition hover:border-[color:var(--nm-l-c4b5fd-55)] hover:bg-[color:var(--nm-b-c4b5fd-10)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {COPY.backToStudio}
          </Link>
          {result && (
            <button
              type="button"
              onClick={() => void handlePdfDownload()}
              disabled={pdfLoading || pending || result?.status !== "completed" && result?.saved === false}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[color:var(--nm-b-c4b5fd)] px-5 text-sm font-black text-[color:var(--nm-t-0a0818)] transition hover:bg-[color:var(--nm-b-d5cafe)] disabled:cursor-not-allowed disabled:opacity-60 ${VIOLET_GLOW}`}
            >
              {pdfLoading
                ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--nm-l-0a0818-30)] border-t-[color:var(--nm-l-0a0818)] motion-reduce:animate-none" aria-hidden="true" />
                : <Download className="h-4 w-4" aria-hidden="true" />}
              {pdfLoading ? COPY.pdfMaking : COPY.pdfSave}
            </button>
          )}
        </div>

        {pending && !loading && <section className={`${PANEL} mb-6 p-5`} aria-live="polite">
          <p>{result?.completedChapters?.length || 0}/8 · {COPY.openingSaved}</p>
          <button type="button" onClick={() => void handleRetry()} className="mt-3 min-h-11 rounded-full border border-[color:var(--nm-l-c4b5fd-40)] px-5">{COPY.retry}</button>
        </section>}
        {loading && (
          <div className={`${PANEL} min-h-[60vh] p-7 sm:p-10`}>
            <p className="text-lg font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)] sm:text-xl" aria-live="polite">
              {pending ? `${WAIT_STEPS[waitStep]}…` : COPY.openingSaved}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[color:var(--nm-t-c8aaff-80)]">
              {COPY.waitingBody}
            </p>
            {pending && (
              <ol className="mt-6 grid gap-2 text-sm" aria-hidden="true">
                {WAIT_STEPS.map((step, index) => (
                  <li
                    key={step}
                    className={`flex items-center gap-2.5 transition-colors duration-200 ${index === waitStep ? "text-[color:var(--nm-t-e8d5a3)]" : "text-[color:var(--nm-t-c8aaff-45)]"}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${index === waitStep ? "bg-[color:var(--nm-b-e8d5a3)]" : "bg-[color:var(--nm-b-c4b5fd-30)]"}`} />
                    {step}
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-8 grid gap-3" aria-hidden="true">
              <div className="h-28 animate-pulse rounded-3xl bg-[color:var(--nm-b-c4b5fd-7)] motion-reduce:animate-none" />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-36 animate-pulse rounded-3xl bg-[color:var(--nm-b-c4b5fd-7)] motion-reduce:animate-none" />
                <div className="h-36 animate-pulse rounded-3xl bg-[color:var(--nm-b-c4b5fd-5)] motion-reduce:animate-none" />
              </div>
              <div className="h-52 animate-pulse rounded-3xl bg-[color:var(--nm-b-c4b5fd-4)] motion-reduce:animate-none" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className={`${PANEL} grid min-h-[60vh] place-items-center p-8 text-center`}>
            <div className="max-w-md">
              <AlertCircle className="mx-auto h-9 w-9 text-[color:var(--nm-t-c4b5fd)]" aria-hidden="true" />
              <h1 className="mt-4 text-2xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">
                {failed ? COPY.headingGenerateFailed : COPY.headingCannotOpen}
              </h1>
              <p className="mt-3 text-sm leading-7 text-[color:var(--nm-t-c8aaff-85)]">{error}</p>
              {retryHold && (
                <ExpertRetryPanel
                  apiBase="/api/naming-prompt"
                  hold={retryHold}
                  onRetried={() => { setRetryHold(null); setRetryKey(key => key + 1); }}
                  className="mt-6 grid gap-3 text-sm leading-7 text-[color:var(--nm-t-c8aaff-85)] [&_h2]:font-black [&_h2]:text-[color:var(--nm-t-f4eeff)]"
                  primaryClassName={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[color:var(--nm-b-c4b5fd)] px-5 text-sm font-black text-[color:var(--nm-t-0a0818)] transition hover:bg-[color:var(--nm-b-d5cafe)] disabled:opacity-60 ${VIOLET_GLOW}`}
                  secondaryClassName="inline-flex min-h-11 items-center justify-center rounded-full border border-[color:var(--nm-l-c4b5fd-25)] px-5 text-sm font-bold text-[color:var(--nm-t-f4eeff)] disabled:opacity-60"
                />
              )}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {!retryHold && <button
                  type="button"
                  onClick={handleRetry}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[color:var(--nm-b-c4b5fd)] px-5 text-sm font-black text-[color:var(--nm-t-0a0818)] transition hover:bg-[color:var(--nm-b-d5cafe)] ${VIOLET_GLOW}`}
                >
                  {COPY.retry}
                </button>}
                <Link
                  href="/naming-ai"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[color:var(--nm-l-c4b5fd-25)] bg-[color:var(--nm-b-13102a-60)] px-5 text-sm font-bold text-[color:var(--nm-t-f4eeff)] transition hover:border-[color:var(--nm-l-c4b5fd-55)]"
                >
                  {COPY.backToStudio}
                </Link>
              </div>
            </div>
          </div>
        )}

        {result && (
          <div id="naming-ai-result-document" data-moon-theme="paper" data-moon-reader={exportExpand ? undefined : "naming"} className="relative space-y-6">
            {!exportExpand && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
            {/* 표지 — 작명첩의 첫 장 */}
            <header data-naming-pdf-page className={`${PANEL} relative overflow-hidden p-7 sm:p-10`}>
              <span
                className="pointer-events-none absolute -right-4 -top-8 select-none text-[9rem] font-black leading-none text-[color:var(--nm-t-e8d5a3-8)] [font-family:var(--font-display)] sm:text-[12rem]"
                aria-hidden="true"
              >
                名
              </span>
              <p className="text-sm font-bold text-[color:var(--nm-t-c8aaff-80)]">{COPY.brandLine}</p>
              <h1 className="mt-3 text-3xl font-black leading-tight text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)] [text-wrap:balance] sm:text-5xl">
                {COPY.pdfTitle(familyName)}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-8 text-[color:var(--nm-t-e6ddfa)]">
                {saju?.approvedSaju ? COPY.coverBodyApproved : COPY.coverBody}
              </p>
              <dl className="mt-6 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <CoverRow label={COPY.rowGender} value={genderLabel(input?.gender)} />
                <CoverRow label={COPY.rowBirthDate} value={`${toText(input?.birthDate) || COPY.notEntered}${calendarLabel(input) ? ` · ${calendarLabel(input)}` : ""}`} />
                <CoverRow label={COPY.rowNameLength} value={input?.nameLength ? COPY.nameLengthValue(input.nameLength) : COPY.notEntered} />
                <CoverRow label={COPY.rowIssuedAt} value={generatedAtLabel} />
              </dl>
            </header>

            {!v2Engine && input?.birthTimeUnknown && (
              <section data-naming-pdf-page className="rounded-3xl border border-[color:var(--nm-l-e8d5a3-25)] bg-[color:var(--nm-b-e8d5a3-7)] p-5 text-sm leading-7 text-[color:var(--nm-t-f2e9d3)]">
                {saju?.approvedSaju ? COPY.hourUnknownNoteApproved : COPY.hourUnknownNote}
              </section>
            )}

            {/* v2 작명서 — 엔진이 계산한 후보·사주·비교·편지. 아래 v1 최종 추천·카드·사주 패널(과 시간 미상 고지)을 대신한다. */}
            {v2Engine && (
              <NamingV2Report engine={v2Engine} narration={result.narration || null} tier="paid" exportExpand={exportExpand} />
            )}

            {/* 최종 추천 — 골드 글로우 히어로 */}
            {!v2Engine && finalPick && (
              <section
                data-naming-pdf-page
                className={`relative overflow-hidden rounded-[28px] border border-[color:var(--nm-l-e8d5a3-40)] bg-[linear-gradient(160deg,rgba(232,213,163,0.12),rgba(19,16,42,0.9)_58%)] p-7 sm:p-10 ${MOON_GLOW}`}
              >
                <p className="text-sm font-bold text-[color:var(--nm-t-e8d5a3)]">{COPY.finalPickLabel}</p>
                <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
                  <h2 className="text-5xl font-black leading-none text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)] sm:text-6xl">
                    {familyName !== COPY.notEntered ? familyName : ""}{toText(finalPick.name)}
                  </h2>
                  {finalPickCard?.hanja && (
                    <p className="text-2xl font-bold text-[color:var(--nm-t-e8d5a3)] sm:text-3xl">{toText(finalPickCard.hanja)}</p>
                  )}
                </div>
                {finalPickCard?.meaning && (
                  <p className="mt-3 text-base font-semibold text-[color:var(--nm-t-e6ddfa)]">{toText(finalPickCard.meaning)}</p>
                )}
                {finalPick.reason && (
                  <p className="mt-4 max-w-3xl text-base leading-8 text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-premium)]">
                    “{toText(finalPick.reason)}”
                  </p>
                )}
                {finalPickCard && <NameCardPills card={finalPickCard} tone="gold" className="mt-5" />}
              </section>
            )}

            {/* 이름 후보 카드 */}
            {!v2Engine && otherCards.length > 0 && (
              <section data-naming-pdf-page className={`${PANEL} p-6 sm:p-8`}>
                <h2 className="text-xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">{COPY.cardsHeading}</h2>
                <p className="mt-2 text-sm leading-7 text-[color:var(--nm-t-c8aaff-80)]">
                  {COPY.cardsSub}
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {otherCards.map((card, index) => (
                    <article
                      key={`${toText(card.name)}-${index}`}
                      className="rounded-3xl border border-[color:var(--nm-l-c4b5fd-20)] bg-[color:var(--nm-b-0a0818-55)] p-5 transition duration-200 hover:border-[color:var(--nm-l-c4b5fd-45)] hover:[box-shadow:var(--nm-hover-glow-r)]"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-2xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">
                          {familyName !== COPY.notEntered ? familyName : ""}{toText(card.name)}
                        </h3>
                        {card.hanja && <p className="text-lg font-bold text-[color:var(--nm-t-c4b5fd)]">{toText(card.hanja)}</p>}
                      </div>
                      {card.meaning && <p className="mt-1.5 text-sm font-semibold text-[color:var(--nm-t-e6ddfa)]">{toText(card.meaning)}</p>}
                      {card.summary && <p className="mt-2 text-sm leading-6 text-[color:var(--nm-t-c8aaff-85)]">{toText(card.summary)}</p>}
                      <NameCardPills card={card} tone="violet" className="mt-3.5" />
                    </article>
                  ))}
                </div>
              </section>
            )}

            {!v2Engine && saju && (
              <section data-naming-pdf-page className={`${PANEL} p-6 sm:p-8`}>
                <h2 className="text-xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">{COPY.sajuHeading}</h2>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
                  {pillarRows.map(([labelText, value]) => (
                    <div key={labelText} className="rounded-2xl border border-[color:var(--nm-l-c4b5fd-15)] bg-[color:var(--nm-b-0a0818-55)] px-2 py-3.5">
                      <p className="text-xs font-bold text-[color:var(--nm-t-c8aaff-70)]">{labelText}</p>
                      <p className="mt-1 font-black text-[color:var(--nm-t-f4eeff)]">{toText(value) || "-"}</p>
                    </div>
                  ))}
                </div>
                <dl className="mt-5 grid gap-x-6 gap-y-2 text-sm leading-7 sm:grid-cols-2">
                  <SajuRow label={COPY.rowDayMaster} value={toText(saju.dayMaster)} />
                  <SajuRow label={COPY.rowFiveElements} value={toText(saju.fiveElementBalance)} />
                  <SajuRow label={COPY.rowUsefulGod} value={toText(saju.usefulGodCandidates)} />
                  <SajuRow label={COPY.rowUnfavorableGod} value={toText(saju.unfavorableGodCandidates)} />
                  <SajuRow label={COPY.rowRecommendedElements} value={toText(saju.recommendedNameElements)} wide />
                  <SajuRow label={COPY.rowAvoidElements} value={toText(saju.avoidNameElements)} wide />
                </dl>
              </section>
            )}

            {hasPreferenceCard && (
              <section data-naming-pdf-page className={`${PANEL} p-6 sm:p-8`}>
                <h2 className="text-xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">{COPY.requestHeading}</h2>
                <dl className="mt-4 grid gap-2 text-sm leading-7">
                  {input?.desiredType && <SajuRow label={COPY.rowDesiredType} value={toText(input.desiredType)} wide />}
                  {preferenceItems.length > 0 && <SajuRow label={COPY.rowPreference} value={preferenceItems.join(", ")} wide />}
                  {input?.desiredSyllables?.length ? <SajuRow label={COPY.rowDesiredSyllables} value={input.desiredSyllables.join(", ")} wide /> : null}
                  {input?.requiredSyllables?.length ? <SajuRow label={COPY.rowRequiredSyllables} value={input.requiredSyllables.join(", ")} wide /> : null}
                  {input?.blockedSyllables?.length ? <SajuRow label={COPY.rowBlockedSyllables} value={input.blockedSyllables.join(", ")} wide /> : null}
                  {input?.desiredNames?.length ? (
                    <div className="sm:col-span-2">
                      <dt className="font-black text-[color:var(--nm-t-c4b5fd)]">{COPY.preThoughtCandidates}</dt>
                      <dd className="mt-1">
                        <ul className="list-disc space-y-1 pl-5 text-[color:var(--nm-t-e6ddfa)]">
                          {input.desiredNames.map((candidate, index) => (
                            <li key={`${candidate.hangul || "candidate"}-${index}`}>
                              {toText(candidate.hangul) || COPY.nameMissing}
                              {candidate.hanjaCandidates?.length ? ` (${candidate.hanjaCandidates.join(", ")})` : ""}
                              {candidate.note ? ` — ${toText(candidate.note)}` : ""}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ) : null}
                  {input?.memo && <SajuRow label={COPY.rowMemo} value={toText(input.memo)} wide />}
                </dl>
              </section>
            )}

            {/* 작명첩 본문 — 8장 책장 뷰어 */}
            <section>
              <PagedResultViewer
                pages={viewerPages}
                activePage={chapterIds.length ? Math.max(0, chapterIds.indexOf(readingChapter)) : readingChapter - 1}
                onPageChange={index => {
                  const chapter = chapterIds[index] || index + 1;
                  setReadingChapter(chapter);
                  if (readingKey) { try { localStorage.setItem(readingKey, String(chapter)); } catch {} }
                }}
                deckLabel={COPY.deckLabel}
                viewAll={viewAll}
                onViewAllChange={setViewAll}
                expandForExport={exportExpand}
              />
            </section>

            {/* 이 작명첩을 만든 프롬프트 — 결과와 함께 제공하는 서비스 */}
            {result.generatedPrompt && (
              <details
                data-naming-pdf-page
                className={`${PANEL} group p-6 sm:p-8`}
                open={promptOpen || exportExpand}
                onToggle={(event) => setPromptOpen(event.currentTarget.open)}
              >
                <summary className="cursor-pointer list-none rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nm-r-c4b5fd-50)] [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3.5">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[color:var(--nm-l-c4b5fd-25)] bg-[color:var(--nm-b-c4b5fd-10)]">
                        <ScrollText className="h-5 w-5 text-[color:var(--nm-t-c4b5fd)]" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-lg font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)]">{COPY.promptHeading}</span>
                        <span className="mt-0.5 block text-xs text-[color:var(--nm-t-c8aaff-70)]">{COPY.promptSub}</span>
                      </span>
                    </span>
                    <span className="text-xs font-bold text-[color:var(--nm-t-c4b5fd)] transition group-open:rotate-180" aria-hidden="true">▾</span>
                  </span>
                </summary>
                <div className="mt-5">
                  <p className="text-sm leading-7 text-[color:var(--nm-t-c8aaff-85)]">
                    {COPY.promptBody}
                  </p>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleCopyPrompt()}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[color:var(--nm-l-c4b5fd-30)] bg-[color:var(--nm-b-c4b5fd-10)] px-4 text-xs font-bold text-[color:var(--nm-t-f4eeff)] transition hover:border-[color:var(--nm-l-c4b5fd-60)] hover:bg-[color:var(--nm-b-c4b5fd-20)]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[color:var(--nm-t-e8d5a3)]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      {copied ? COPY.copied : COPY.copyPrompt}
                    </button>
                  </div>
                  <pre
                    className={`mt-3 whitespace-pre-wrap break-words rounded-3xl border border-[color:var(--nm-l-c4b5fd-15)] bg-[color:var(--nm-b-090718-80)] p-5 text-xs leading-6 text-[color:var(--nm-t-d8cff0)] ${exportExpand ? "" : "max-h-[480px] overflow-auto"}`}
                  >
                    {result.generatedPrompt}
                  </pre>
                  <p className="mt-3 text-xs text-[color:var(--nm-t-c8aaff-55)]">
                    {[result.provider, result.model].filter(Boolean).join(" / ") || COPY.aiGenerated} · {generatedAtLabel}
                  </p>
                </div>
              </details>
            )}

            <footer data-naming-pdf-page className="rounded-3xl border border-[color:var(--nm-l-c4b5fd-15)] bg-[color:var(--nm-b-13102a-45)] p-5 text-xs leading-6 text-[color:var(--nm-t-c8aaff-70)]">
              {COPY.disclaimer(generatedAtLabel)}
            </footer>

            {pdfError && (
              <section className={`rounded-3xl border p-4 text-sm leading-7 ${lightTone ? "border-[color:var(--nm-alert-line)] bg-[color:var(--nm-alert-fill)] text-[color:var(--nm-alert-ink)]" : "border-rose-300/30 bg-rose-400/10 text-rose-50"}`} role="alert">
                {pdfError}
              </section>
            )}
          </div>
        )}
        {!loading && !pending && !error && result && (
          <ConsultationShare brand="naming" reviewProductId="naming" choices={namingShareChoices(result, executionId)} />
        )}
        {!loading && !pending && !error && result && <ResultNextSteps catalogId="baby-naming" />}
      </section>
    </main>
  );
}

function CoverRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2.5">
      <dt className="shrink-0 text-xs font-bold text-[color:var(--nm-t-c8aaff-70)]">{label}</dt>
      <dd className="break-words font-bold text-[color:var(--nm-t-f4eeff)]">{value}</dd>
    </div>
  );
}

function SajuRow({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="inline font-black text-[color:var(--nm-t-c4b5fd)]">{label}</dt>
      <dd className="inline pl-2 text-[color:var(--nm-t-e6ddfa)]">{value || "-"}</dd>
    </div>
  );
}

function NameCardPills({ card, tone, className = "" }: { card: NamingNameCard; tone: "gold" | "violet"; className?: string }) {
  const pills = [
    card.elements ? `${COPY.pillElements} ${toDisplayText(card.elements)}` : "",
    card.soundFlow ? `${COPY.pillSound} ${toDisplayText(card.soundFlow)}` : "",
    card.suri ? `${COPY.pillSuri} ${toDisplayText(card.suri)}` : "",
  ].filter(Boolean);
  if (!pills.length) return null;
  const pillClass = tone === "gold"
    ? "border-[color:var(--nm-l-e8d5a3-35)] bg-[color:var(--nm-b-e8d5a3-10)] text-[color:var(--nm-t-f2e9d3)]"
    : "border-[color:var(--nm-l-c4b5fd-25)] bg-[color:var(--nm-b-c4b5fd-8)] text-[color:var(--nm-t-e6ddfa)]";
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {pills.map((pill) => (
        <li key={pill} className={`rounded-full border px-3 py-1 text-xs font-semibold ${pillClass}`}>
          {pill}
        </li>
      ))}
    </ul>
  );
}

function NamingResultSection({ title, body }: { title: string; body: string }) {
  return (
    <article data-naming-pdf-page data-moon-page className={`${PANEL} p-6 sm:p-8`}>
      <h2 data-moon-title className="text-xl font-black text-[color:var(--nm-t-f4eeff)] [font-family:var(--font-display)] [text-wrap:balance] sm:text-2xl">{title}</h2>
      <div className="mt-4 border-t border-[#c4b5fd]/12 pt-4">
        <AiResultProse value={body} className="text-[color:var(--nm-t-e6ddfa)]" />
      </div>
    </article>
  );
}
