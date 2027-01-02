"use client";
import MasterKeyCut from "@/app/components/webtoon/MasterKeyCut";

import { neoAdviceTopics } from '@/js/recommendations-context.mjs';
import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import ResultNextSteps from "@/components/fortune/ResultNextSteps";
import { GENERATION_ARCHIVE_LABEL, GENERATION_TIME_VARIES } from "@/components/fortune/GenerationProgress";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Download, Loader2, Lock } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { neoRefinementRetryable, neoTossAccessError, receiveNeoBriefing, type NeoRetryOffer } from "./paid-delivery";
import { authFetch } from "@/app/_lib/auth-client";
import { toDisplayText } from "@/lib/llm-text";
import { buildResizedAssetUrl } from "@/lib/r2-public-url";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import LlmParagraphs from "@/components/fortune/LlmParagraphs";
import ConsultationShare from "@/components/fortune/ConsultationShare";
import SavedRecordLink from "@/components/fortune/SavedRecordLink";
import { neoShareChoices } from "@/lib/consultation-sharing";
import { usePagedViewerMode, type ResultViewerPage } from "@/components/fortune/PagedResultViewer";
import { useSpritePlaybackGate } from "@/src/hooks/useSpritePlaybackGate";
import NeoFactPunch from "./components/NeoFactPunch";
import NeoWarRoomAssetImage from "./components/NeoWarRoomAssetImage";
import NeoCompatSummaryCard, { type NeoCompatSummary } from "./components/NeoCompatSummaryCard";
import NeoVisualBriefing, { NeoBriefingArt, neoBriefingExcerpt } from "./components/NeoVisualBriefing";
import NeoResultChapters from "./components/NeoResultChapters";
import { getNeoBookCopy } from "./data/strategy-book";
import { getNeoVisualCopy } from "./data/visual-copy";
import { type NeoWarRoomConsultMode, neoWarRoomAssets } from "./data/assets";
import { getLocalizedNeoWarRoomMethodDefinition, getLocalizedNeoWarRoomMethodRegistry } from "./data/method-registry";
import { getNeoRealityCheckLabel, getNeoFormCopy, getNeoTopicLabel, getNeoErrorCopy } from "./data/form-copy";
import {
  buildNeoSincereLetterParagraphs,
  getNeoResultAdjustWithTiming,
  getNeoResultBadgeVaultAriaLabel,
  getNeoResultCopy,
  getNeoResultGeneratingBody,
  getNeoResultVerdictWithStatus,
} from "./data/result-copy";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import styles from "./neo-operation-room-result.module.css";

// 궁합 모드 챕터 4종. 1인 상담에서는 서버가 이 키들을 빈 값으로 실어 보내므로(궁합 챕터가 아예 안 돈다)
// 화면은 값이 있을 때만 페이지를 만든다. 정본: worker/lib/neo-operation-room-prompt.js 의 mergeNeoCompatSections.
type NeoCompatSide = { title?: string; description?: string; signals?: string[] };
type NeoCompatSections = {
  mutualRead?: { towardPartner?: NeoCompatSide; towardMe?: NeoCompatSide; coreKeyword?: string };
  palaceCross?: Array<{ palace?: string; reading?: string }>;
  conflictPattern?: {
    title?: string;
    trigger?: string;
    escalation?: string;
    dialogue?: Array<{ speaker?: string; line?: string }>;
    resolution?: string;
  };
  relationStrategy?: {
    title?: string;
    situationRead?: string;
    steps?: Array<{ stage?: string; doThis?: string; avoidThis?: string }>;
  };
};

export type NeoBriefing = NeoCompatSections & {
  selectedMethod?: NeoWarRoomConsultMode;
  operationTitle?: string;
  neoOpening?: string;
  frontlineSummary?: string;
  coreDiagnosis?: string;
  repeatedChoice?: { title?: string; description?: string };
  repeatedPattern?: { title?: string; description?: string };
  innateNature?: { title?: string; description?: string; keyTraits?: string[] };
  innateStrength?: { title?: string; description?: string; strongPoints?: string[]; weakPoints?: string[] };
  topicStyle?: { title?: string; description?: string; keyPoints?: string[] };
  topicAreas?: Array<{ area?: string; reading?: string }>;
  topicTiming?: { title?: string; description?: string; windows?: string[] };
  originalStrategy?: { title?: string; description?: string; keyRules?: string[] };
  misalignedFlow?: { title?: string; description?: string };
  currentProblem?: { title?: string; description?: string };
  methodEvidence?: Array<{ method?: string; label?: string; summary?: string }>;
  bluntTruth?: string;
  forbiddenAction?: { title?: string; reason?: string };
  actionOrders?: string[];
  sevenDayMission?: Array<{ day?: number; mission?: string }>;
  realityCheckQuestions?: Array<{ question?: string; whyItMatters?: string }>;
  badge?: { name?: string; description?: string };
  tsundereClosing?: string;
  nextStepPrompt?: string;
};

export type NeoRefinedOrder = {
  selectedMethod?: NeoWarRoomConsultMode;
  operationTitle?: string;
  neoReview?: string;
  verdict?: { status?: string; statement?: string };
  verdictBasis?: string;
  actionAlternatives?: Array<{ timing?: string; action?: string; rationale?: string }>;
  peopleToMeet?: Array<{ role?: string; complementaryEnergy?: string; whereToFind?: string }>;
  thirtyDayStrategy?: string[];
  forbiddenAction?: { title?: string; reason?: string };
  thisWeekFirstStep?: string;
  badge?: { name?: string; description?: string };
  tsundereClosing?: string;
};

export type NeoResultSession = {
  ok: true;
  id?: string;
  sessionId?: string;
  status?: "generating" | "completed" | "generation_failed" | string;
  completedChapters?: string[];
  selectedMethod?: NeoWarRoomConsultMode;
  topic?: string;
  intensity?: string;
  question?: string;
  initialBriefing?: NeoBriefing | null;
  refinedOrder?: NeoRefinedOrder | null;
  refinementAllowance?: {limit:number;used:number;remaining:number};
  refinementHistory?: Array<{order:NeoRefinedOrder;realityCheck?:{freeform?:string};createdAt?:string}>;
  pendingRefinedOrder?: NeoRefinedOrder | null;
  refinementStatus?: string;
  refinementProgress?: string[];
  // 궁합 모드 요약. 상대의 생년월일·출생지는 응답에 없다(상담 문서에만 남는다).
  relationshipMode?: string;
  relationshipStatus?: string;
  compatScores?: NeoCompatSummary["scores"];
  partnerBirthTimeUnknown?: boolean;
  realityCheck?: { selectedChecks?: string[]; freeform?: string } | null;
  generationError?: { message?: string } | null;
  refinementError?: { message?: string } | null;
  badge?: NeoBadgeState | null;
  resultUrl?: string;
  createdAt?: string;
  updatedAt?: string;
};

type NeoResultPreviewMode = "" | "loading" | "briefing" | "reality" | "refined";
// 사자 휘장 서버 상태(계정 귀속 지갑). 미인증 응답은 authenticated:false로 오므로
// 프론트 가드가 이를 검사해 정상 잔량을 0으로 덮지 않는다(꿀방울과 동일 원칙).
type NeoBadgeState = {
  balance?: number;
  totalEarned?: number;
  totalSpent?: number;
  currentBadgeIndex?: number;
  unlocked?: boolean;
  benefitsUnlocked?: boolean;
  awardedNow?: boolean;
  authenticated?: boolean;
  disabled?: boolean;
};
type NeoBadgeAwardState = {
  count: number;
  currentBadgeIndex: number;
  awardedNow: boolean;
};

const realityCheckOptions = [
  "맞다. 요즘 계속 회피하고 있다.",
  "어느 정도 맞지만 전부는 아니다.",
  "나는 오히려 너무 성급하게 움직이는 편이다.",
  "감정적으로 흔들리는 게 가장 크다.",
  "현실 문제보다 관계 문제가 더 크다.",
  "지금은 돈/직업/가족 문제가 더 중요하다.",
  "네오의 말에 반박하고 싶은 부분이 있다.",
] as const;

const NEO_RESULT_PREVIEW_MODES = new Set<NeoResultPreviewMode>(["loading", "briefing", "reality", "refined"]);
const NEO_LETTER_BADGE_COST = 5;
const NEO_RESULT_BADGE_COLUMNS = 4;
const NEO_RESULT_BADGE_ROWS = 3;
const NEO_RESULT_BADGE_COUNT = 10;

const localPreviewBriefing: NeoBriefing = {
  selectedMethod: "saju",
  operationTitle: "흐려진 전선을 다시 잡는 작전",
  neoOpening: "좋다. 지금 네 운은 멈춘 게 아니라, 같은 선택 앞에서 자꾸 힘을 잃고 있다.",
  frontlineSummary: "겉으로는 선택지가 많은데, 실제로는 마음이 편한 쪽으로만 도망가려는 흐름이 강하다.",
  coreDiagnosis: "겉으로는 선택지가 많은데, 실제로는 마음이 편한 쪽으로만 도망가려는 흐름이 강하다.",
  repeatedChoice: {
    title: "반복되는 선택",
    description: "중요한 순간마다 확신을 기다리다가 타이밍을 놓치고, 뒤늦게 스스로를 몰아붙이는 모습이 드러난다.",
  },
  repeatedPattern: {
    title: "반복되는 선택",
    description: "중요한 순간마다 확신을 기다리다가 타이밍을 놓치고, 뒤늦게 스스로를 몰아붙이는 모습이 드러난다.",
  },
  innateNature: {
    title: "타고난 성향의 핵",
    description: "너는 감정이 가라앉은 뒤에 판단이 서는 사람이다. 즉흥보다 기준으로 움직일 때 힘이 붙고, 기준이 흐려지면 곧바로 흔들린다.",
    keyTraits: ["기준으로 움직이는 사람", "감정 정리 후 판단이 서는 구조", "확신을 기다리다 타이밍을 놓치는 경향"],
  },
  innateStrength: {
    title: "타고난 강점과 약점",
    description: "밀어붙일 자리는 기준을 세워 오래 끌고 가는 지구력이고, 지켜야 할 자리는 확신을 기다리며 결정을 미루는 습관이다.",
    strongPoints: ["기준을 세우면 오래 끌고 가는 지구력", "감정에 휩쓸리지 않는 판단력"],
    weakPoints: ["확신을 기다리다 타이밍을 놓치는 결정 지연", "남의 반응에 기준이 흔들리는 지점"],
  },
  topicStyle: {
    title: "이 주제에서 너의 방식",
    description: "이 영역에서 너는 판을 넓게 벌이기보다, 기준이 맞는 한 자리를 오래 파고들 때 성과가 난다.",
    keyPoints: ["한 자리를 오래 파고들 때 성과", "기준이 맞는지부터 확인하는 방식"],
  },
  topicAreas: [
    { area: "중심 자리", reading: "이 주제의 축이 되는 자리가 단단해, 방향만 정하면 밀고 나갈 힘은 충분하다." },
    { area: "흐름 자리", reading: "흐름을 다루는 자리가 약해, 타이밍을 재다가 놓치는 손실이 반복된다." },
  ],
  topicTiming: {
    title: "이 주제의 시기 흐름",
    description: "지금 국면은 재는 때가 아니라 작게라도 벌려 확인하는 때다.",
    windows: ["현재: 작게 벌려 확인하는 확장 국면"],
  },
  originalStrategy: {
    title: "본래 너는 이렇게 살아야 한다",
    description: "감정이 가라앉은 뒤 판단하는 사람이다. 빠른 결정보다 기준을 먼저 세울수록 운이 안정된다.",
    keyRules: ["선택 전에 기준을 적는다", "사람의 반응보다 내 리듬을 먼저 본다", "미룬 질문을 하루 안에 하나만 처리한다"],
  },
  misalignedFlow: {
    title: "지금 흐름이 어긋난 자리",
    description: "정답을 몰라서가 아니라, 답을 고르면 잃을 것이 보이기 때문에 계속 판단을 흐리고 있다.",
  },
  currentProblem: {
    title: "지금 흐름이 어긋난 자리",
    description: "정답을 몰라서가 아니라, 답을 고르면 잃을 것이 보이기 때문에 계속 판단을 흐리고 있다.",
  },
  methodEvidence: [
    { method: "saju", label: "사주 작전 브리핑", summary: "일간의 무기는 기준을 세울 때 살아나고, 계절의 기운은 선택을 오래 붙잡기보다 행동으로 닫을 때 안정된다." },
  ],
  bluntTruth: "너는 아직 준비가 안 된 게 아니다. 준비라는 이름으로 결정을 늦추는 데 익숙해진 거다.",
  forbiddenAction: {
    title: "오늘 금지 행동",
    reason: "상대 반응을 핑계로 내 결정을 다시 무르는 것.",
  },
  actionOrders: ["선택 기준 세 가지를 적어라", "오늘 버릴 선택지 하나를 정해라", "미룬 질문 하나를 밤 전까지 처리해라"],
  sevenDayMission: [
    { day: 1, mission: "가장 미룬 질문 하나를 적어라." },
    { day: 2, mission: "선택 기준 세 가지를 정리해라." },
    { day: 3, mission: "기준에 맞지 않는 선택지를 하나 버려라." },
    { day: 4, mission: "마음이 흔들린 순간과 이유를 한 줄로 남겨라." },
    { day: 5, mission: "남의 반응을 확인하기 전에 네 기준을 먼저 읽어라." },
    { day: 6, mission: "버릴 선택지 하나를 조용히 지워라." },
    { day: 7, mission: "상황이 달라지면 어떤 선택을 다시 살필지 적어라." },
  ],
  realityCheckQuestions: [
    { question: "지금 네가 미루는 선택은 정말 정보가 부족해서냐?", whyItMatters: "부족한 정보와 피하고 싶은 책임은 전혀 다르다." },
    { question: "네가 잃기 싫은 것은 사람의 평가냐, 네가 상상한 안전함이냐?", whyItMatters: "지키는 대상을 잘못 보면 작전이 계속 어긋난다." },
  ],
  badge: {
    name: "안개 절단 휘장",
    description: "흐린 마음을 핑계로 쓰지 않고, 기준을 다시 세운 사람에게 주는 휘장이다.",
  },
  tsundereClosing: "여기까지 봤으면 이제 현실을 대입해라. 인정해도 되고 반박해도 된다. 대신 흐리지 마라.",
  nextStepPrompt: "현실을 대입해라. 인정해도 되고 반박해도 된다. 대신 흐리지 마라.",
};

const localPreviewRefinedOrder: NeoRefinedOrder = {
  selectedMethod: "saju",
  operationTitle: "선택의 안개를 걷는 수정 작전",
  neoReview: "네 답변까지 보면 핵심은 더 분명하다. 문제는 운이 아니라 네가 판단을 멈추는 방식이다.",
  verdict: {
    status: "방향은 맞지만 부족하다",
    statement: "방향은 맞다. 다만 결정을 확신이 올 때까지 미루는 습관이 그 방향을 자꾸 무르게 만든다.",
  },
  verdictBasis: "일간이 약하지 않은데도 판단을 멈추는 건 능력이 아니라 기준의 문제다. 지금 대운 흐름은 벌릴 때지 재는 때가 아니다.",
  actionAlternatives: [
    { timing: "이번 주 ~ 2주 안", action: "미뤄둔 결정 하나를 세 문장으로 적고, 사흘 안에 실행 여부만 정해라.", rationale: "지금 흐름은 확장기라 작게라도 움직여야 판단이 다시 선명해진다." },
    { timing: "이번 달 안", action: "남의 반응을 확인하기 전에 내 기준부터 읽는 순서를 고정해라.", rationale: "관계 반응에 흔들리는 회로가 반복 선택의 방아쇠라서, 순서를 바꾸면 흔들림이 줄어든다." },
  ],
  peopleToMeet: [
    { role: "결정을 빠르게 내리고 실행부터 하는 실무형 사람", complementaryEnergy: "재는 습관을 끊어줄 추진력을 채워준다.", whereToFind: "업계 실무 모임, 사이드 프로젝트 커뮤니티, 소개 자리." },
  ],
  forbiddenAction: {
    title: "오늘 금지 행동",
    reason: "상대 반응을 핑계로 내 결정을 다시 무르는 것.",
  },
  thisWeekFirstStep: "가장 오래 미룬 결정 하나를 오늘 세 문장으로 적어라. 거기서 네가 바꿀 수 있는 조건을 하나 골라라.",
  thirtyDayStrategy: [
    "망설이는 이유가 정보 부족이라면 결정에 필요한 사실 하나부터 확인해라.",
    "남의 반응이 걱정된다면 네가 감당할 수 있는 부담부터 정해라.",
    "새 정보가 들어와도 네 기준을 충족한다면 선택을 이어 가라.",
    "처음 정한 한계를 넘는다면 진행을 멈추고 조건을 다시 조율해라.",
  ],
  badge: {
    name: "안개 절단 휘장",
    description: "흐린 마음을 핑계로 쓰지 않고, 기준을 다시 세운 사람에게 주는 휘장이다.",
  },
  tsundereClosing: "여기까지 봤으면 이제 알겠지. 네가 약한 게 아니라, 계속 같은 방식으로 흔들렸던 거다.",
};

function buildLocalPreviewSession(mode: NeoResultPreviewMode): NeoResultSession {
  const now = new Date().toISOString();
  const showBriefing = mode !== "loading";
  const showRefined = mode === "refined";
  return {
    ok: true,
    id: `local-preview-${mode || "briefing"}`,
    sessionId: `local-preview-${mode || "briefing"}`,
    status: mode === "loading" ? "generating" : "completed",
    selectedMethod: "saju",
    topic: "지금 선택",
    intensity: "standard",
    question: "지금 내가 같은 선택 앞에서 흔들리는 이유를 알고 싶다.",
    initialBriefing: showBriefing ? localPreviewBriefing : null,
    refinedOrder: showRefined ? localPreviewRefinedOrder : null,
    realityCheck: mode === "reality" || mode === "refined"
      ? {
        selectedChecks: ["맞다. 요즘 계속 회피하고 있다.", "감정적으로 흔들리는 게 가장 크다."],
        freeform: "결정하기 전에는 확신을 기다리고, 결정한 뒤에는 주변 반응이 무서워 다시 흔들린다.",
      }
      : null,
    resultUrl: `/neo-operation-room/result?neoPreview=${mode || "briefing"}`,
    createdAt: now,
    updatedAt: now,
  };
}

function asErrorMessage(value: unknown) {
  if (value && typeof value === "object" && "message" in value) return String(value.message || "").trim();
  return "";
}

function methodLabel(method: string | undefined, locale: LoadingLocale) {
  return getLocalizedNeoWarRoomMethodDefinition(method, locale)?.label || getNeoResultCopy(locale).selectedMethodFallback;
}

function safeFilePart(value: string) {
  return String(value || "session")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 80) || "session";
}

function formatDateKey(value?: string | Date) {
  const date = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const month = String(safeDate.getMonth() + 1).padStart(2, "0");
  const day = String(safeDate.getDate()).padStart(2, "0");
  return `${safeDate.getFullYear()}-${month}-${day}`;
}

function todayKey() {
  return formatDateKey();
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("pdf_capture_timeout")), timeoutMs);
    promise
      .then(resolve)
      .catch(reject)
      .finally(() => window.clearTimeout(timer));
  });
}

function getBriefingFrontline(briefing?: NeoBriefing | null) {
  return briefing?.frontlineSummary || briefing?.coreDiagnosis || "";
}

function getBriefingRepeatedChoice(briefing?: NeoBriefing | null) {
  return briefing?.repeatedChoice || briefing?.repeatedPattern || {};
}

function getBriefingMisalignedFlow(briefing?: NeoBriefing | null) {
  return briefing?.misalignedFlow || briefing?.currentProblem || {};
}

function getRefinedStuckPoint(refined: NeoRefinedOrder | null | undefined, locale: LoadingLocale): { title?: string; description?: string } {
  if (refined?.verdict?.statement) return { title: getNeoResultCopy(locale).neoVerdictLabel, description: refined.verdict.statement };
  return {};
}

// 서버 배지 payload → 화면 상태. 미인증(authenticated:false)·일시 오류(disabled)·부재(null)면
// 정상 잔량을 0으로 덮지 않도록 null을 반환해 이전 값을 유지한다(꿀방울과 동일 원칙).
function toBadgeAwardState(badge: NeoBadgeState | null | undefined): NeoBadgeAwardState | null {
  if (!badge || badge.authenticated === false || badge.disabled) return null;
  return {
    count: Math.max(0, Math.floor(Number(badge.balance ?? 0))),
    currentBadgeIndex: Math.max(0, Math.floor(Number(badge.currentBadgeIndex ?? 0))),
    awardedNow: Boolean(badge.awardedNow),
  };
}

function getBadgeStampStyle(index: number) {
  const safeIndex = Math.max(0, Math.min(NEO_RESULT_BADGE_COUNT - 1, index));
  const column = safeIndex % NEO_RESULT_BADGE_COLUMNS;
  const row = Math.floor(safeIndex / NEO_RESULT_BADGE_COLUMNS);
  return {
    "--neo-result-badge-sheet-width": `${NEO_RESULT_BADGE_COLUMNS * 100}%`,
    "--neo-result-badge-sheet-height": `${NEO_RESULT_BADGE_ROWS * 100}%`,
    "--neo-result-badge-x": `${column * -100}%`,
    "--neo-result-badge-y": `${row * -100}%`,
  } as CSSProperties;
}

function buildNeoSincereLetter(session: NeoResultSession, methodName: string, locale: LoadingLocale) {
  const briefing = session.initialBriefing;
  const refined = session.refinedOrder;
  const resultCopy = getNeoResultCopy(locale);
  const title = refined?.operationTitle || briefing?.operationTitle || resultCopy.defaultOperationTitle;
  const opening = briefing?.neoOpening || resultCopy.defaultOpening;
  const frontline = getBriefingFrontline(briefing);
  const stuckPoint = getRefinedStuckPoint(refined, locale);
  const strategy = refined?.actionAlternatives?.[0]?.action || refined?.thirtyDayStrategy?.[0] || briefing?.originalStrategy?.description || "";
  const closing = refined?.tsundereClosing || briefing?.tsundereClosing || briefing?.nextStepPrompt || "";
  return buildNeoSincereLetterParagraphs(
    {
      title,
      methodName,
      opening,
      frontline,
      stuckPointTitle: stuckPoint.title || "",
      stuckPointDescription: stuckPoint.description || "",
      strategy,
      closing,
    },
    locale,
  ).join("\n\n");
}

export default function NeoOperationRoomResultPage({ availability, paymentSurface }: { availability?: { title: string; message: string; action?: { href: string; label: string } }; paymentSurface?: 'toss' } = {}) {
  const searchParams = useSearchParams();
  const attemptId = searchParams?.get("attemptId") || searchParams?.get("id") || "";
  const localPreviewEnabled = process.env.NODE_ENV !== "production";
  const rawPreviewMode = searchParams?.get("neoPreview") || "";
  const localPreviewMode: NeoResultPreviewMode =
    localPreviewEnabled && NEO_RESULT_PREVIEW_MODES.has(rawPreviewMode as NeoResultPreviewMode)
      ? rawPreviewMode as NeoResultPreviewMode
      : "";
  const isLocalPreview = Boolean(localPreviewMode);
  const [dialogueLocale, setDialogueLocale] = useState<LoadingLocale>(() => getCurrentLoadingLocale());
  const resultCopy = getNeoResultCopy(dialogueLocale);
  const [session, setSession] = useState<NeoResultSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // 2026-11-19 R2b 다시 시도 우선: 1차 브리핑 실패에 서버가 연 무료 다시 시도(같은 결제 건). 있으면 '작전 다시 짜기'(새 결제) 대신 다시 시도·환불 요청만 보여 준다.
  const [retryOffer, setRetryOffer] = useState<NeoRetryOffer | null>(null);
  const [retryBusy, setRetryBusy] = useState(false);
  const [showRealityForm, setShowRealityForm] = useState(false);
  const [selectedChecks, setSelectedChecks] = useState<string[]>([]);
  const [freeform, setFreeform] = useState("");
  const [refining, setRefining] = useState(false);
  const [refineError, setRefineError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [viewAll, setViewAll] = usePagedViewerMode("neoOperationRoomViewerModeV1");
  const [exportExpand, setExportExpand] = useState(false);
  const [badgeAward, setBadgeAward] = useState<NeoBadgeAwardState>({
    count: 0,
    currentBadgeIndex: 0,
    awardedNow: false,
  });
  const [neoBenefitsUnlocked, setNeoBenefitsUnlocked] = useState(false);
  const documentRef = useRef<HTMLElement | null>(null);

  const selectedMethod = session?.selectedMethod || session?.initialBriefing?.selectedMethod || session?.refinedOrder?.selectedMethod;
  const selectedMethodDefinition = useMemo(
    () => getLocalizedNeoWarRoomMethodDefinition(selectedMethod, dialogueLocale) ?? getLocalizedNeoWarRoomMethodRegistry(dialogueLocale)[0],
    [selectedMethod, dialogueLocale],
  );

  useEffect(() => {
    const sync = () => setDialogueLocale(getCurrentLoadingLocale());
    sync();
    window.addEventListener("cd:locale-ready", sync);
    return () => {
      window.removeEventListener("cd:locale-ready", sync);
    };
  }, []);

  const [recoveryEpoch, setRecoveryEpoch] = useState(0);
  const accessEpoch = useRef(0);
  const captureOwner = usePaidDeliveryScope(() => {
    accessEpoch.current += 1;
    setSession(null); setSelectedChecks([]); setFreeform(""); setShowRealityForm(false); setPdfLoading(false); setExportExpand(false); setRefining(false);
    setRecoveryEpoch(value => value + 1);
  });
  const captureAccess = useCallback(() => { const owner = captureOwner(), epoch = accessEpoch.current; return () => owner() && epoch === accessEpoch.current; }, [captureOwner]);
  useEffect(() => {
    const recover = () => { if (document.visibilityState !== "hidden" && navigator.onLine) { if (paymentSurface === "toss" && !localPreviewMode) { accessEpoch.current += 1; setSession(null); setLoading(true); setPdfLoading(false); setExportExpand(false); setRefining(false); } setRecoveryEpoch(value => value + 1); } };
    window.addEventListener("online", recover);
    window.addEventListener("pageshow", recover);
    window.addEventListener("focus", recover);
    document.addEventListener("visibilitychange", recover);
    return () => {
      window.removeEventListener("online", recover);
      window.removeEventListener("pageshow", recover);
      window.removeEventListener("focus", recover);
      document.removeEventListener("visibilitychange", recover);
    };
  }, [paymentSurface, localPreviewMode]);
  useEffect(() => {
    let cancelled = false;
    const ownerIsCurrent = captureAccess();
    const isCurrent = () => !cancelled && ownerIsCurrent();
    async function loadResult() {
      if(availability){setLoading(false);setError(availability.message);return;}
      if (localPreviewMode) {
        const previewSession = buildLocalPreviewSession(localPreviewMode);
        setSession(previewSession); setLoading(false); return;
      }
      setError(""); setRetryOffer(null);
      if (paymentSurface === "toss") { setSession(null); setLoading(true); }
      let phase: "briefing" | "refinement" = "briefing";
      try {
        let data = await receiveNeoBriefing<NeoResultSession>(attemptId, partial => {
          if (!isCurrent()) return;
          setSession(partial); setLoading(false);
          if (!attemptId && partial.sessionId) window.history.replaceState(null, "", `/neo-operation-room/result?attemptId=${encodeURIComponent(partial.sessionId)}`);
        }, isCurrent, "", "briefing", paymentSurface === "toss" ? "toss" : "web");
        if (!isCurrent()) return;
        setSession(data);
        if (data.refinementStatus === "generating" && data.sessionId) {
          phase = "refinement";
          data = await receiveNeoBriefing<NeoResultSession>(data.sessionId, partial => { if (isCurrent()) setSession(partial); }, isCurrent, "", "refinement", paymentSurface === "toss" ? "toss" : "web");
          if (!isCurrent()) return;
          setSession(data);
        }
        setSelectedChecks(data.realityCheck?.selectedChecks || []);
        setFreeform(data.realityCheck?.freeform || "");
        setShowRealityForm(!data.refinedOrder); setLoading(false);
      } catch (caught) {
        if (!isCurrent()) return;
        setLoading(false);
        const code = caught instanceof Error ? caught.message : "";
        const accessDenied = ["ORDER_REFUNDED", "ORDER_MISMATCH", "REQUEST_INPUT_MISMATCH"].includes(code);
        const tossDenied = paymentSurface === "toss" && neoTossAccessError(caught);
        // 2026-11-19: 수정 라운드 실패(포함 횟수 미차감)는 첫 브리핑을 그대로 두고 '같은 답변으로 다시 시도' 안내로 바꾼다.
        if (phase === "refinement" && code === "LLM_ERROR" && !tossDenied) { setSession(current => current ? { ...current, refinementStatus: "generation_failed" } : current); return; }
        if (paymentSurface === "toss") { accessEpoch.current += 1; setSession(null); setSelectedChecks([]); setFreeform(""); setShowRealityForm(false); setRefining(false); setPdfLoading(false); setExportExpand(false); }
        // 2026-11-18 S3-H: 1차 브리핑이 서버에서 실패로 종결되면(generation_failed — 서버가 이용권·월정석·카드 결제를 자동으로 되돌린다)
        // '오래 걸린다'가 아니라 실패·환불 안내를 띄우고 부분 본문을 거둔다. 진행 중(GENERATION_PENDING)·2차 점검 실패·토스 표면은 기존 안내 그대로.
        const generationEnded = phase === "briefing" && paymentSurface !== "toss" && ["LLM_ERROR", "CALCULATION_ERROR"].includes(code);
        if (generationEnded) { setSession(null); setShowRealityForm(false); }
        // 다시 시도가 열린 실패는 환불이 아직 일어나지 않았다 — 자동 환불 안내 대신 다시 시도·환불 요청 안내를 띄운다.
        const offer = generationEnded && code === "LLM_ERROR" ? (caught as { retryOffer?: NeoRetryOffer | null }).retryOffer || null : null;
        setRetryOffer(offer);
        setError(code === "LOGIN_REQUIRED" || tossDenied === "LOGIN_REQUIRED" ? resultCopy.loginRequiredError : tossDenied ? getNeoBookCopy(dialogueLocale).unavailable : accessDenied ? getNeoErrorCopy("PAYMENT_VERIFY_FAILED", dialogueLocale) : offer ? resultCopy.briefingRetryAvailable : generationEnded ? resultCopy.generationFailedRefundError : resultCopy.pollTimeoutError);
      }
    }
    void loadResult();
    return () => { cancelled = true; };
  }, [attemptId, localPreviewMode, recoveryEpoch, captureAccess, resultCopy.loginRequiredError, resultCopy.pollTimeoutError, resultCopy.generationFailedRefundError, resultCopy.briefingRetryAvailable, availability, dialogueLocale, paymentSurface]);

  // 무료 다시 시도: 서버가 같은 결제 건을 다시 열고 한 웨이브를 돈다. 결과는 기존 수신 경로(recoveryEpoch)로 이어 받는다 — 결제창·월정석 충전으로 보내지 않는다.
  async function handleBriefingRetry() {
    const sessionId = retryOffer?.sessionId;
    if (!sessionId || retryBusy) return;
    setRetryBusy(true);
    try {
      const response = await authFetch("/api/neo-operation-room/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
      const data = await response.json().catch(() => ({})) as { reason?: string };
      if (data.reason === "RETRY_WINDOW_EXPIRED" || data.reason === "REFUND_STARTED") { setRetryOffer(null); setError(resultCopy.generationFailedRefundError); return; }
      setRetryOffer(null); setError(""); setLoading(true); setRecoveryEpoch(value => value + 1);
    } catch {
      setError(resultCopy.briefingRetryFailed);
    } finally {
      setRetryBusy(false);
    }
  }

  // 다시 시도 대신 환불 요청: 서버가 공용 환불 절차로 넘기고 바로 정산을 시도한다.
  async function handleBriefingRefundRequest() {
    const sessionId = retryOffer?.sessionId;
    if (!sessionId || retryBusy) return;
    setRetryBusy(true);
    try {
      const response = await authFetch("/api/neo-operation-room/refund-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
      const data = await response.json().catch(() => ({})) as { ok?: boolean; refunded?: boolean; reason?: string };
      if (response.ok && data.ok) { setRetryOffer(null); setError(data.refunded === true ? resultCopy.briefingRefunded : resultCopy.briefingRefundRequested); return; }
      // 기한이 지났거나 이미 환불이 시작된 건은 서버가 자동으로 되돌린다.
      if (data.reason === "RETRY_WINDOW_EXPIRED" || data.reason === "REFUND_STARTED") { setRetryOffer(null); setError(resultCopy.generationFailedRefundError); return; }
      setError(resultCopy.briefingRefundRequestFailed);
    } catch {
      setError(resultCopy.briefingRefundRequestFailed);
    } finally {
      setRetryBusy(false);
    }
  }

  // 서버가 수정 라운드 실패를 확정했다: 세션을 실패로 표시해 다시 시도 안내를 띄운다(새로고침 뒤 GET 응답과 같은 모양).
  function markRefinementFailed() {
    setSession(current => current ? { ...current, refinementStatus: "generation_failed" } : current);
    setRefineError("");
  }

  async function handleRefine(options?: { sameAnswer?: boolean }) {
    const isCurrent = captureAccess();
    // 같은 답변 다시 시도는 sessionId 만 보낸다 — 서버가 저장된 답변을 재사용하고 실패한 라운드의 시도 수만 새로 연다.
    const sameAnswer = options?.sameAnswer === true;
    if (!session?.sessionId) return;
    if(session.refinementAllowance?.remaining===0){setRefineError("현실 점검 질문 2회를 모두 마쳤어요. 저장된 답변을 확인해 주세요.");return;}
    if (!sameAnswer && !selectedChecks.length && freeform.trim().length < 4) {
      setRefineError(resultCopy.refineMissingAnswerError);
      return;
    }
    if (isLocalPreview) {
      setRefining(true);
      setRefineError("");
      setSession((current) => ({
        ...(current || buildLocalPreviewSession("reality")),
        status: "completed",
        realityCheck: {
          selectedChecks,
          freeform: freeform.trim(),
        },
        refinedOrder: localPreviewRefinedOrder,
        updatedAt: new Date().toISOString(),
      }));
      setShowRealityForm(false);
      setRefining(false);
      return;
    }
    setRefining(true);
    setRefineError("");
    try {
      let response: Response | null = null;
      let data: Record<string, unknown> = {};
      try {
        response = await authFetch("/api/neo-operation-room/refine", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sameAnswer ? { sessionId: session.sessionId } : {
            sessionId: session.sessionId,
            selectedChecks,
            freeform: freeform.trim(),
          }),
        });
        if (paymentSurface === "toss") { const code = neoTossAccessError(response); if (code) throw new Error(code); }
        data = await response.json().catch(() => ({}));
        if (paymentSurface === "toss") { const code = neoTossAccessError(data); if (code) throw new Error(code); }
      } catch (caught) {
        if (paymentSurface === "toss" && neoTossAccessError(caught)) throw caught;
        // 응답을 못 받았다(네트워크·엣지 컷). /refine 은 8챕터를 동기로 쓰므로 서버는 아직 진행 중일
        // 수 있다 — 단발 실패로 끝내면 사용자는 "재시도를 계속해야 나온다"를 겪는다.
        response = null;
      }
      if (!isCurrent()) return;
      if (response?.ok && (data as { ok?: boolean }).ok && (data as { refinedOrder?: unknown }).refinedOrder) {
        setSession(data as NeoResultSession);
        setShowRealityForm(false);
        return;
      }
      // 202(이미 같은 답변으로 생성 중)·503(일시 장애)·응답 없음은 결과가 나올 수 있다 → 폴링으로 수렴.
      // 그 외 확정 실패(404·422)만 즉시 끝낸다.
      const retriable = !response || response.status === 202 || response.status === 503;
      // 서버가 수정 실패를 확정했다(시도 상한 소진). 폴링하지 않고 서버 안내(포함 횟수 보존·같은 답변 재요청)를 그대로 보인다.
      const refinementFailed = response?.status === 503 && (data as { refinementStatus?: string }).refinementStatus === "generation_failed";
      if (refinementFailed) { markRefinementFailed(); return; }
      if (!retriable) {
        throw new Error(asErrorMessage(data) || resultCopy.refineGenericError);
      }
      const refined = await pollRefinedOrder(session.sessionId);
      if (!isCurrent()) return;
      setSession(refined);
      setShowRealityForm(false);
    } catch (caught) {
      if (isCurrent()) {
        const denied = paymentSurface === "toss" && neoTossAccessError(caught);
        if (denied) { accessEpoch.current += 1; setSession(null); setSelectedChecks([]); setFreeform(""); setShowRealityForm(false); setRefining(false); setPdfLoading(false); setExportExpand(false); setError(denied === "LOGIN_REQUIRED" ? resultCopy.loginRequiredError : getNeoBookCopy(dialogueLocale).unavailable); }
        else if (caught instanceof Error && caught.message === "LLM_ERROR") markRefinementFailed();
        else setRefineError(caught instanceof Error ? caught.message : resultCopy.refineGenericError);
      }
    } finally {
      if (isCurrent()) setRefining(false);
    }
  }

  // 1차 브리핑 로딩이 쓰는 예산(4s × 60)과 같다. refinedOrder 가 붙거나 서버가 실패를 확정할 때까지 본다.
  async function pollRefinedOrder(resultId: string): Promise<NeoResultSession> {
    const isCurrent = captureAccess();
    return receiveNeoBriefing<NeoResultSession>(resultId, partial => { if (isCurrent()) setSession(partial); }, isCurrent, "", "refinement", paymentSurface === "toss" ? "toss" : "web");
  }

  async function handlePdfDownload() {
    const element = documentRef.current;
    if (!element || pdfLoading) return;
    if (!neoBenefitsUnlocked) {
      setPdfError(resultCopy.pdfLockedHint);
      return;
    }
    const isCurrent = captureAccess();
    if (paymentSurface === "toss") {
      setPdfLoading(true); setPdfError("");
      try {
        const id = session?.sessionId || attemptId;
        const response = await authFetch(`/api/neo-operation-room/result${id ? `?attemptId=${encodeURIComponent(id)}` : ""}`, { headers: { Accept: "application/json" } });
        const responseDenied = neoTossAccessError(response); if (responseDenied) throw new Error(responseDenied);
        const verified = await response.json();
        const resultDenied = neoTossAccessError(verified); if (resultDenied) throw new Error(resultDenied);
        if (!isCurrent()) return;
        if (!response.ok || !verified.ok || verified.status !== "completed" || (id && verified.sessionId !== id)) throw new Error("RESULT_RECHECK_FAILED");
      } catch (caught) {
        if (isCurrent()) { const denied = neoTossAccessError(caught); accessEpoch.current += 1; setSession(null); setSelectedChecks([]); setFreeform(""); setShowRealityForm(false); setRefining(false); setExportExpand(false); setError(denied === "LOGIN_REQUIRED" ? resultCopy.loginRequiredError : denied ? getNeoBookCopy(dialogueLocale).unavailable : getNeoBookCopy(dialogueLocale).error); setPdfLoading(false); }
        return;
      }
      if (!isCurrent()) return;
    } else { setPdfLoading(true); setPdfError(""); }
    // 접힌 상담 원문을 전부 펼쳐 캡처한다. exportExpand는 독자의 펼침 상태를 바꾸지 않는다.
    setExportExpand(true);
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    await new Promise((resolve) => setTimeout(resolve, 120));
    try {
      const [{ default: html2canvas }, jsPdfModule] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const JsPDF = jsPdfModule.default || jsPdfModule.jsPDF;
      const pdf = new JsPDF("p", "mm", "a4");
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 8;
      const renderWidth = pageWidth - margin * 2;
      const renderHeight = pageHeight - margin * 2;
      const targets = Array.from(element.querySelectorAll<HTMLElement>("[data-neo-pdf-page]"));
      const pdfTargets = targets.length ? targets : [element];
      let hasPage = false;

      for (const target of pdfTargets) {
        let canvas: HTMLCanvasElement;
        try {
          canvas = await withTimeout(html2canvas(target, {
            backgroundColor: "#070c18",
            imageTimeout: 4000,
            ignoreElements: (node) => node instanceof HTMLImageElement,
            logging: false,
            scale: Math.min(2, window.devicePixelRatio || 2),
            useCORS: true,
            windowWidth: Math.max(document.documentElement.scrollWidth, element.scrollWidth, target.scrollWidth),
          }), 12000);
        } catch {
          continue;
        }
        if (!canvas.width || !canvas.height) continue;
        const imageData = canvas.toDataURL("image/png");
        const imageHeight = (canvas.height * renderWidth) / canvas.width;
        let remainingHeight = imageHeight;
        let position = margin;
        if (hasPage) pdf.addPage();
        pdf.addImage(imageData, "PNG", margin, position, renderWidth, imageHeight);
        hasPage = true;
        remainingHeight -= renderHeight;
        while (remainingHeight > 0) {
          position = margin + remainingHeight - imageHeight;
          pdf.addPage();
          pdf.addImage(imageData, "PNG", margin, position, renderWidth, imageHeight);
          remainingHeight -= renderHeight;
        }
      }

      if (!hasPage) throw new Error("empty_pdf_capture");
      const sessionKey = safeFilePart(session?.sessionId || session?.id || attemptId || "preview");
      const fileName = `neo-operation-order-${sessionKey}-${todayKey()}.pdf`;
      const blob = pdf.output("blob");
      if (!isCurrent()) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      if (isCurrent()) setPdfError(resultCopy.pdfSaveError);
    } finally {
      if (isCurrent()) { setExportExpand(false); setPdfLoading(false); }
    }
  }

  // 2026-11-19 S16 "전체 완료 후 한 번에": 완료 전에는 진행 수만 보이고, completed 가 되면 브리핑 전체를 한 번에 연다.
  // 작성 중인 수정본(pendingRefinedOrder)은 서버가 더 내보내지 않으며 화면도 쓰지 않는다.
  const briefing = session?.status === "completed" ? session?.initialBriefing || null : null;
  const refined = session?.refinementStatus === "generating" ? null : session?.refinedOrder || null;
  const compatSummary: NeoCompatSummary | null = session?.compatScores
    ? {
        scores: session.compatScores,
        relationshipStatus: session.relationshipStatus || "",
        partnerBirthTimeUnknown: session.partnerBirthTimeUnknown === true,
      }
    : null;
  const isGenerating = loading || Boolean(session && session.status !== "completed" && session.status !== "generation_failed") || session?.refinementStatus === "generating";
  const isFailed = Boolean(error) || session?.status === "generation_failed";
  const heroOperationTitle = refined?.operationTitle || briefing?.operationTitle || resultCopy.heroTitle;
  const heroStatus = refined ? resultCopy.actionBarRefinedDone : resultCopy.actionBarInitialDone;

  const neoLetterText = useMemo(
    () => neoBenefitsUnlocked && session ? buildNeoSincereLetter(session, methodLabel(selectedMethod, dialogueLocale), dialogueLocale) : "",
    [neoBenefitsUnlocked, selectedMethod, session, dialogueLocale],
  );
  // 배경은 CSS 변수로 나가 NeoWarRoomAssetImage 를 우회하므로 리사이즈를 여기서 직접 건다.
  const backgroundStyle = {
    "--neo-bg-desktop": `url("${buildResizedAssetUrl(neoWarRoomAssets.backgrounds.desktop.src, { width: 1600, quality: 82 })}")`,
    "--neo-bg-mobile": `url("${buildResizedAssetUrl(neoWarRoomAssets.backgrounds.mobile.src, { width: 820, quality: 82 })}")`,
  } as CSSProperties;

  useEffect(() => {
    if (!session || isGenerating || isFailed) {
      setNeoBenefitsUnlocked(false);
      return;
    }
    if (isLocalPreview) {
      setBadgeAward({ count: 0, currentBadgeIndex: 0, awardedNow: false });
      setNeoBenefitsUnlocked(false);
      return;
    }
    // 휘장 잔량/해금 여부는 서버(session.badge)가 원천. 적립(멱등)은 서버가 이 세션 로드에서 처리한다.
    // 미인증/일시오류로 badge가 없거나 authenticated:false면 이전 값을 유지(0으로 덮지 않음).
    const nextAward = toBadgeAwardState(session.badge);
    if (nextAward) setBadgeAward(nextAward);
    if (session.badge && session.badge.authenticated !== false) {
      setNeoBenefitsUnlocked(Boolean(session.badge.benefitsUnlocked));
    }
  }, [attemptId, isFailed, isGenerating, isLocalPreview, session]);

  return (
    <main className={styles.shell} style={backgroundStyle}>
      <div className={styles.bg} aria-hidden="true" />
      <section className={styles.hero} aria-labelledby="neo-result-title">
        <div className={styles.heroCopy}>
          {!isGenerating && session?.status === "completed" ? <em className={styles.heroStatus}>{heroStatus}</em> : null}
          <h1 id="neo-result-title">{heroOperationTitle}</h1>
          <p>{isGenerating ? resultCopy.heroSubtitleGenerating : resultCopy.heroSubtitleReady}</p>
        </div>
      </section>

      {localPreviewEnabled ? (
        <nav className={styles.localPreviewBar} aria-label="개발 결과 미리보기">
          <strong>개발 결과 미리보기</strong>
          <Link href="/neo-operation-room/result?neoPreview=loading">로딩</Link>
          <Link href="/neo-operation-room/result?neoPreview=briefing">1차 브리핑</Link>
          <Link href="/neo-operation-room/result?neoPreview=reality">현실 점검</Link>
          <Link href="/neo-operation-room/result?neoPreview=refined">2차 명령서</Link>
        </nav>
      ) : null}

      {isGenerating ? (
        <section className={styles.stateCard} aria-live="polite">
          <NeoWarRoomAssetImage
            asset={neoWarRoomAssets.hero.strategyNeoMain}
            fallbackSrc="/neo-operation-room/sprites/transparent/neo-transparent-s1-f01.webp"
            alt=""
            sizes="200px"
            resizeWidth={440}
            className={styles.stateNeo}
            imageClassName={styles.stateNeoImage}
          />
          <h2>{resultCopy.generatingTitle}</h2>
          <p>{session?.refinementStatus === "generating" ? `${session.refinementProgress?.length || 0} / 8` : `${session?.completedChapters?.length || 0} / 14`}</p>
          <p>{selectedMethod
            ? getNeoResultGeneratingBody(methodLabel(selectedMethod, dialogueLocale), dialogueLocale)
            : resultCopy.generatingBodyDefault}</p>
          {/* 1차 브리핑을 쓰는 동안 닫아도 된다는 줄과 보관함 링크(공용 문구). 서버 복구 크론이 이 상품을 마저 쓴다.
              수정 라운드·토스·한국어 밖에는 같은 약속을 확인하지 않아 내지 않는다. */}
          {paymentSurface !== "toss" && dialogueLocale === "ko" && session?.refinementStatus !== "generating" ? (
            <p className={styles.stateLeave}>
              <span>{GENERATION_TIME_VARIES}</span>
              <a href="/records/">{GENERATION_ARCHIVE_LABEL}</a>
            </p>
          ) : null}
          {selectedMethod ? (
            <NeoWarRoomAssetImage
              asset={selectedMethodDefinition.coverAsset}
              alt=""
              sizes="120px"
              resizeWidth={260}
              className={styles.stateMethodChip}
              imageClassName={styles.stateMethodChipImage}
            />
          ) : null}
        </section>
      ) : null}

      {isFailed ? (
        <section className={styles.stateCard} aria-live={availability ? "polite" : "assertive"} aria-labelledby="neo-result-state-title">
          <div className={styles.stateGuide} aria-hidden="true"><NeoBriefingArt pose="explain" /></div>
          <h2 id="neo-result-state-title">{availability?.title || resultCopy.failedTitle}</h2>
          <p>{error || session?.generationError?.message || resultCopy.failedDefaultMessage}</p>
          {availability?.action ? <Link href={availability.action.href}>{availability.action.label}</Link>
            : retryOffer && paymentSurface !== "toss" ? (
              <>
                <button type="button" disabled={retryBusy} onClick={() => void handleBriefingRetry()}>{retryBusy ? <Loader2 size={16} aria-hidden="true" /> : null}{resultCopy.briefingRetryLabel}</button>
                <button type="button" disabled={retryBusy} onClick={() => void handleBriefingRefundRequest()}>{resultCopy.briefingRefundRequestLabel}</button>
              </>
            )
            : <button type="button" onClick={() => setRecoveryEpoch(value => value + 1)}>{resultCopy.retryLink}</button>}
        </section>
      ) : null}

      {session && briefing ? (
        <div className={styles.layout}>
          {paymentSurface === 'toss' && <p role="note">AI가 작성한 상담 결과예요.</p>}
          <aside className={styles.sidePanel}>
            <NeoWarRoomAssetImage
              asset={selectedMethodDefinition.coverAsset}
              alt={`${methodLabel(selectedMethod, dialogueLocale)} ${resultCopy.methodCoverAltSuffix}`}
              sizes="280px"
              resizeWidth={560}
              className={styles.methodCover}
              imageClassName={styles.methodCoverImage}
            />
            <div>
              <span>{resultCopy.selectedMethodFallback}</span>
              <strong>{methodLabel(selectedMethod, dialogueLocale)}</strong>
              <p>{selectedMethodDefinition.resultEvidenceLabel}</p>
              <p>{session.topic ? getNeoTopicLabel(session.topic, dialogueLocale) : resultCopy.topicFallback}</p>
            </div>
          </aside>

          <section id="neo-operation-result-document" ref={documentRef} className={styles.documentStack} data-moon-theme="night" data-moon-reader={exportExpand ? undefined : "strategy"}>
            <ResultSummaryCover
              session={session}
              methodName={methodLabel(selectedMethod, dialogueLocale)}
              locale={dialogueLocale}
              badgeIndex={badgeAward.currentBadgeIndex}
            />
            {!exportExpand && <MasterKeyCut master="neo" locale={dialogueLocale} />}
            {!exportExpand && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
            <nav className={styles.readerNav} aria-label={resultCopy.actionBarAria}>
              <a href="#neo-result-details">{getNeoVisualCopy(dialogueLocale).details}</a>
              <Link href="/neo-operation-room/strategy-books/"><BookOpen size={17} aria-hidden />{getNeoBookCopy(dialogueLocale).title}</Link>
            </nav>
            <details className={styles.strategyOverview} open={exportExpand}>
              <summary><span>{getNeoVisualCopy(dialogueLocale).overview}</span><span aria-hidden="true">＋</span></summary>
              <NeoVisualBriefing briefing={briefing} refined={refined} locale={dialogueLocale} />
            </details>
            {briefing ? (
              <InitialBriefingDocument
                briefing={briefing}
                compat={compatSummary}
                evidenceFallbackLabel={selectedMethodDefinition.resultEvidenceLabel}
                hasRefined={Boolean(refined)}
                badgeIndex={badgeAward.currentBadgeIndex}
                onOpenReality={() => { if (!isGenerating) setShowRealityForm(true); }}
                viewAll={viewAll}
                onViewAllChange={setViewAll}
                expandForExport={exportExpand}
                locale={dialogueLocale}
              />
            ) : null}
            {!isGenerating && briefing && neoRefinementRetryable(session) ? (
              <section className={styles.stateCard} role="status" aria-live="polite" data-neo-refinement-retry>
                <p>{resultCopy.refineGenericErrorRetry}</p>
                <button type="button" disabled={refining} onClick={() => void handleRefine({ sameAnswer: true })}>{resultCopy.refineRetrySameAnswer}</button>
                <p>{resultCopy.refineRetryFreeNote}</p>
              </section>
            ) : null}
            {!isGenerating && showRealityForm && session.refinementAllowance?.remaining!==0 && briefing ? (
              <RealityCheckForm
                selectedChecks={selectedChecks}
                setSelectedChecks={setSelectedChecks}
                freeform={freeform}
                setFreeform={setFreeform}
                refining={refining}
                refineError={refineError}
                onSubmit={handleRefine}
                locale={dialogueLocale}
              />
            ) : null}
            {refined ? (
              <RefinedOrderDocument
                refined={refined}
                badgeIndex={badgeAward.currentBadgeIndex}
                viewAll={viewAll}
                onViewAllChange={setViewAll}
                expandForExport={exportExpand}
                locale={dialogueLocale}
              />
            ) : null}
            <BadgeVaultPanel badgeAward={badgeAward} locale={dialogueLocale} />
            <section className={styles.actionBar} aria-label={resultCopy.actionBarAria}>
              <div className={styles.actionCopy}>
                <span>{isGenerating ? resultCopy.generatingTitle : refined ? "Final Order Ready" : "Briefing Ready"}</span>
                <strong>{isGenerating ? resultCopy.generatingTitle : refined ? resultCopy.actionBarRefinedDone : resultCopy.actionBarInitialDone}</strong>
              </div>
              <div className={styles.actionButtons}>
                <Link className={styles.benefitButton} href="/neo-operation-room/strategy-books/"><BookOpen aria-hidden="true" /><span>{getNeoBookCopy(dialogueLocale).title}</span></Link>
                {neoBenefitsUnlocked && (
                <button
                  type="button"
                  className={styles.pdfButton}
                  data-loading={pdfLoading ? "true" : "false"}
                  data-locked={neoBenefitsUnlocked ? "false" : "true"}
                  disabled={isGenerating || pdfLoading || !neoBenefitsUnlocked}
                  onClick={handlePdfDownload}
                >
                  {pdfLoading ? <Loader2 className={styles.spinIcon} aria-hidden="true" /> : neoBenefitsUnlocked ? <Download aria-hidden="true" /> : <Lock aria-hidden="true" />}
                  <span>{pdfLoading ? resultCopy.pdfBusy : neoBenefitsUnlocked ? resultCopy.pdfReady : resultCopy.pdfLocked}</span>
                </button>) }
              </div>
              {pdfError ? <p className={styles.pdfError} role="alert">{pdfError}</p> : null}
            </section>
            {neoLetterText && <NeoSincereLetter letter={neoLetterText} locale={dialogueLocale} />}
            {!isLocalPreview && !isGenerating && !isFailed && <SavedRecordLink source="neo" id={session.id || session.sessionId || ''} allowKakaoMemo={paymentSurface !== "toss" && session.status === "completed"} />}
            {session.refinementAllowance&&<p>현실 점검 질문 {session.refinementAllowance.remaining} / {session.refinementAllowance.limit}회 남음</p>}
            {session.refinementHistory?.slice(0,session.refinementStatus==='generating'?undefined:-1).map((entry,index)=><details key={index}><summary>이전 현실 점검 {index+1} · {entry.realityCheck?.freeform}</summary><RefinedOrderDocument refined={entry.order} badgeIndex={0} viewAll={true} onViewAllChange={()=>{}} expandForExport={false} locale={dialogueLocale}/></details>)}
            <CtaDeck remaining={session.refinementAllowance?.remaining} attemptId={isLocalPreview ? "" : session.sessionId || attemptId} onOpenReality={() => { if (!isGenerating) setShowRealityForm(true); }} hasRefined={Boolean(refined)} locale={dialogueLocale} />
            {!isGenerating && !isFailed && !isLocalPreview && paymentSurface !== "toss" && <ResultNextSteps catalogId="neo-direct-strategy" />}
            {!isGenerating && !isFailed && !isLocalPreview && <RecommendationResult service="neo-operation-room-consultation" brand="neo" locale={dialogueLocale} practiceTags={neoAdviceTopics(briefing, refined)}/>}
            {!isGenerating && !isFailed ? (
              <ConsultationShare key={`${session.id || session.sessionId}-${Boolean(session.refinedOrder)}`} brand="neo" choices={neoShareChoices(session)} />
            ) : null}
          </section>
        </div>
      ) : null}
    </main>
  );
}

function LionBadgeStamp({ badgeIndex, className = "" }: { badgeIndex: number; className?: string }) {
  const badgeGate = useSpritePlaybackGate<HTMLSpanElement>();
  // "오늘의 등급"(C~EX, 0~9 순환)에는 등급별로 실제 다른 그림인 grades 시트를 써야 한다.
  // resultStamp는 별개 자산(단일 도장 모티프)이라 어느 인덱스를 넣어도 같은 컷처럼 보였다.
  const stampAsset = badgeGate.isMobile ? neoWarRoomAssets.badges.gradesMobile : neoWarRoomAssets.badges.grades;
  return (
    <span ref={badgeGate.ref} className={`${styles.badgeStampFrame} ${className}`} style={getBadgeStampStyle(badgeIndex)}>
      {badgeGate.canLoad ? (
        <NeoWarRoomAssetImage
          asset={stampAsset}
          alt=""
          sizes="144px"
          className={styles.badgeStampSheet}
          imageClassName={styles.badgeStampImage}
          style={{ background: "transparent" }}
        />
      ) : null}
    </span>
  );
}

function BadgeVaultPanel({ badgeAward, locale }: { badgeAward: NeoBadgeAwardState; locale: LoadingLocale }) {
  const resultCopy = getNeoResultCopy(locale);
  const progress = Math.min(NEO_LETTER_BADGE_COST, badgeAward.count);
  const message = getNeoBookCopy(locale).rule;
  return (
    <div className={styles.badgeVault}>
      <LionBadgeStamp badgeIndex={badgeAward.currentBadgeIndex} className={styles.badgeVaultStamp} />
      <div className={styles.badgeVaultCopy}>
        <span>{badgeAward.awardedNow ? resultCopy.badgeVaultAwarded : resultCopy.badgeVaultTitle}</span>
        <strong>{badgeAward.count}{resultCopy.badgeVaultCountSuffix}</strong>
        <p>{message}</p>
      </div>
      <div className={styles.badgeVaultSlots} aria-label={getNeoResultBadgeVaultAriaLabel(progress, NEO_LETTER_BADGE_COST, locale)}>
        {Array.from({ length: NEO_LETTER_BADGE_COST }).map((_, index) => (
          <i key={index} data-filled={index < progress ? "true" : "false"} />
        ))}
      </div>
    </div>
  );
}

function NeoSincereLetter({ letter, locale }: { letter: string; locale: LoadingLocale }) {
  const resultCopy = getNeoResultCopy(locale);
  return (
    <article className={styles.neoLetterCard} data-neo-pdf-page data-moon-page>
      <header className={styles.documentHeader}>
        <h2>{resultCopy.letterOpenedTitle}</h2>
      </header>
      <div className={styles.neoLetterBody}>
        {letter.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </article>
  );
}

function ResultSummaryCover({ session, methodName, locale }: {
  session: NeoResultSession;
  methodName: string;
  badgeIndex: number;
  locale: LoadingLocale;
}) {
  const copy = getNeoVisualCopy(locale);
  const resultCopy = getNeoResultCopy(locale);
  const briefing = session.initialBriefing;
  const refined = session.refinementStatus === "generating" ? null : session.refinedOrder || null;
  const judgement = toDisplayText(refined?.verdict?.statement || getBriefingFrontline(briefing));
  const firstAction = toDisplayText(refined?.thisWeekFirstStep || refined?.actionAlternatives?.[0]?.action || briefing?.actionOrders?.[0]);
  return (
    <article className={`${styles.documentCard} ${styles.summaryCover}`} data-neo-pdf-page data-moon-page>
      {session.question ? <div className={styles.summaryQuestion}><strong>{copy.question}</strong><p>{neoBriefingExcerpt(session.question, 150)}</p></div> : null}
      <div className={styles.briefingSummary}>
          <h2>{copy.verdict}</h2>
        <NeoBriefingArt pose="explain" priority />
      </div>
      {judgement ? <p className={styles.keyJudgement}>{neoBriefingExcerpt(judgement)}</p> : <p>{resultCopy.generatingBodyDefault}</p>}
      {firstAction ? <section className={styles.firstAction}><h3>{copy.firstAction}</h3><p>{neoBriefingExcerpt(firstAction, 180)}</p></section> : null}
      <div className={styles.summaryMeta}><span>{methodName}</span>{session.topic ? <span>{getNeoTopicLabel(session.topic, locale)}</span> : null}<time>{formatDateKey(session.updatedAt || session.createdAt)}</time></div>
    </article>
  );
}

function InitialBriefingDocument({
  briefing,
  compat,
  evidenceFallbackLabel,
  hasRefined,
  badgeIndex,
  onOpenReality,
  viewAll,
  onViewAllChange,
  expandForExport,
  locale,
}: {
  briefing: NeoBriefing;
  compat: NeoCompatSummary | null;
  evidenceFallbackLabel: string;
  hasRefined: boolean;
  badgeIndex: number;
  onOpenReality: () => void;
  viewAll: boolean;
  onViewAllChange: (viewAll: boolean) => void;
  expandForExport: boolean;
  locale: LoadingLocale;
}) {
  const resultCopy = getNeoResultCopy(locale);
  const formCopy = getNeoFormCopy(locale);
  const visualCopy = getNeoVisualCopy(locale);
  const frontlineSummary = getBriefingFrontline(briefing);
  const repeatedChoice = getBriefingRepeatedChoice(briefing);
  const misalignedFlow = getBriefingMisalignedFlow(briefing);
  const bluntTruth = toDisplayText(briefing.bluntTruth);
  const closing = toDisplayText(briefing.tsundereClosing || briefing.nextStepPrompt);
  const pageCandidates: Array<ResultViewerPage & { when: boolean }> = [
    {
      id: "briefing-frontline",
      label: resultCopy.tabFrontline,
      when: Boolean(toDisplayText(frontlineSummary) || bluntTruth),
      content: (
        <>
          <Section title={formCopy["briefing.frontlineLabel"]} body={frontlineSummary} />
          {bluntTruth ? <NeoBluntCallout text={bluntTruth} locale={locale} /> : null}
        </>
      ),
    },
    {
      id: "briefing-orders",
      label: resultCopy.tabUrgentOrders,
      when: Boolean(briefing.actionOrders?.length),
      content: (
        <>
          <Section title={formCopy["briefing.actionOrdersLabel"]} list={briefing.actionOrders} />
          {!hasRefined ? <button type="button" className={styles.primaryCta} onClick={onOpenReality}>{formCopy["realityPanel.submitIdle"]}</button> : null}
        </>
      ),
    },
    {
      id: "briefing-judgement",
      label: resultCopy.tabJudgement,
      when: Boolean(toDisplayText(briefing.neoOpening) || toDisplayText(repeatedChoice.description)),
      content: (
        <>
          <Section title={resultCopy.firstJudgementTitle} body={briefing.neoOpening} />
          <Section title={repeatedChoice.title || formCopy["briefing.repeatedChoiceFallback"]} body={repeatedChoice.description} />
        </>
      ),
    },
    {
      id: "briefing-innate",
      label: resultCopy.tabInnate,
      when: Boolean(toDisplayText(briefing.innateNature?.description) || briefing.innateNature?.keyTraits?.length || toDisplayText(briefing.innateStrength?.description) || briefing.innateStrength?.strongPoints?.length || briefing.innateStrength?.weakPoints?.length),
      content: (
        <>
          <Section title={briefing.innateNature?.title || formCopy["briefing.innateNatureFallback"]} body={briefing.innateNature?.description} list={briefing.innateNature?.keyTraits} />
          <Section
            title={briefing.innateStrength?.title || formCopy["briefing.innateStrengthFallback"]}
            body={briefing.innateStrength?.description}
            list={[
              ...(briefing.innateStrength?.strongPoints || []).map((point) => toDisplayText(point)),
              ...(briefing.innateStrength?.weakPoints || []).map((point) => toDisplayText(point)),
            ]}
          />
        </>
      ),
    },
    {
      id: "briefing-compat-scores",
      label: resultCopy.tabCompatScores,
      when: Boolean(compat?.scores),
      content: (
        <NeoCompatSummaryCard
          scores={compat?.scores}
          relationshipStatus={compat?.relationshipStatus}
          partnerBirthTimeUnknown={compat?.partnerBirthTimeUnknown}
          locale={locale}
        />
      ),
    },
    {
      id: "briefing-compat-mutual",
      label: resultCopy.tabCompatMutual,
      when: Boolean(
        toDisplayText(briefing.mutualRead?.towardPartner?.description)
          || toDisplayText(briefing.mutualRead?.towardMe?.description) || briefing.mutualRead?.towardPartner?.signals?.length || briefing.mutualRead?.towardMe?.signals?.length || toDisplayText(briefing.mutualRead?.coreKeyword),
      ),
      content: (
        <>
          <Section
            title={briefing.mutualRead?.towardPartner?.title || formCopy["briefing.compatTowardPartnerFallback"]}
            body={briefing.mutualRead?.towardPartner?.description}
            list={briefing.mutualRead?.towardPartner?.signals}
          />
          <Section
            title={briefing.mutualRead?.towardMe?.title || formCopy["briefing.compatTowardMeFallback"]}
            body={briefing.mutualRead?.towardMe?.description}
            list={briefing.mutualRead?.towardMe?.signals}
          />
          <Section title={formCopy["briefing.compatCoreKeywordLabel"]} body={briefing.mutualRead?.coreKeyword} />
        </>
      ),
    },
    {
      id: "briefing-compat-palace",
      label: resultCopy.tabCompatPalace,
      when: Boolean(briefing.palaceCross?.length),
      content: (
        <Section
          title={formCopy["briefing.compatPalaceCrossLabel"]}
          list={briefing.palaceCross?.map((item) => `${toDisplayText(item.palace)} — ${toDisplayText(item.reading)}`)}
        />
      ),
    },
    {
      id: "briefing-compat-conflict",
      label: resultCopy.tabCompatConflict,
      when: Boolean(
        toDisplayText(briefing.conflictPattern?.trigger) || toDisplayText(briefing.conflictPattern?.escalation) || briefing.conflictPattern?.dialogue?.length || toDisplayText(briefing.conflictPattern?.resolution),
      ),
      // 챕터 제목(conflictPattern.title)은 목차 라벨이 이미 이름을 대므로 본문에 다시 찍지 않는다.
      content: (
        <>
          <Section title={formCopy["briefing.compatConflictTriggerLabel"]} body={briefing.conflictPattern?.trigger} />
          <Section title={formCopy["briefing.compatConflictEscalationLabel"]} body={briefing.conflictPattern?.escalation} />
          {briefing.conflictPattern?.dialogue?.length ? (
            <Section
              title={formCopy["briefing.compatConflictDialogueLabel"]}
              list={briefing.conflictPattern.dialogue.map((item) => `${toDisplayText(item.speaker)} — ${toDisplayText(item.line)}`)}
            />
          ) : null}
          <Section title={formCopy["briefing.compatConflictResolutionLabel"]} body={briefing.conflictPattern?.resolution} />
        </>
      ),
    },
    {
      id: "briefing-compat-strategy",
      label: resultCopy.tabCompatStrategy,
      when: Boolean(
        toDisplayText(briefing.relationStrategy?.situationRead) || briefing.relationStrategy?.steps?.length,
      ),
      content: (
        <>
          <Section
            title={formCopy["briefing.compatStrategySituationLabel"]}
            body={briefing.relationStrategy?.situationRead}
          />
          {briefing.relationStrategy?.steps?.length ? (
            <div className={styles.gridList}>
              {briefing.relationStrategy.steps.map((step, index) => (
                <Section
                  key={`${index}-${toDisplayText(step.stage).slice(0, 24)}`}
                  title={toDisplayText(step.stage)}
                  list={[
                    toDisplayText(step.doThis) ? `${formCopy["briefing.compatStrategyDoLabel"]} — ${toDisplayText(step.doThis)}` : "",
                    toDisplayText(step.avoidThis) ? `${formCopy["briefing.compatStrategyAvoidLabel"]} — ${toDisplayText(step.avoidThis)}` : "",
                  ]}
                />
              ))}
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: "briefing-topic",
      label: resultCopy.tabTopic,
      when: Boolean(toDisplayText(briefing.topicStyle?.description) || briefing.topicStyle?.keyPoints?.length || briefing.topicAreas?.length),
      content: (
        <>
          <Section title={briefing.topicStyle?.title || formCopy["briefing.topicStyleFallback"]} body={briefing.topicStyle?.description} list={briefing.topicStyle?.keyPoints} />
          {briefing.topicAreas?.length ? (
            <Section title={formCopy["briefing.topicAreasLabel"]} list={briefing.topicAreas.map((item) => `${toDisplayText(item.area)} — ${toDisplayText(item.reading)}`)} />
          ) : null}
        </>
      ),
    },
    {
      id: "briefing-timing",
      label: resultCopy.tabTiming,
      when: Boolean(toDisplayText(briefing.topicTiming?.description) || briefing.topicTiming?.windows?.length || toDisplayText(briefing.originalStrategy?.description) || briefing.originalStrategy?.keyRules?.length),
      content: (
        <>
          <Section title={briefing.topicTiming?.title || formCopy["briefing.topicTimingFallback"]} body={briefing.topicTiming?.description} list={briefing.topicTiming?.windows} />
          <Section title={briefing.originalStrategy?.title || formCopy["briefing.originalStrategyFallback"]} body={briefing.originalStrategy?.description} list={briefing.originalStrategy?.keyRules} />
        </>
      ),
    },
    {
      id: "briefing-evidence",
      label: resultCopy.tabEvidence,
      when: Boolean(toDisplayText(misalignedFlow.description) || briefing.methodEvidence?.length),
      content: (
        <>
          <Section title={misalignedFlow.title || formCopy["briefing.misalignedFlowFallback"]} body={misalignedFlow.description} />
          {briefing.methodEvidence?.length ? (
            <div className={styles.gridList}>
              {briefing.methodEvidence.map((item) => <Section key={`${item.method}-${item.label}`} title={item.label || evidenceFallbackLabel} body={item.summary} />)}
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: "briefing-mission",
      label: resultCopy.tabMission,
      when: Boolean(toDisplayText(briefing.forbiddenAction?.reason) || briefing.sevenDayMission?.length),
      content: (
        <>
          <Section title={briefing.forbiddenAction?.title || formCopy["briefing.forbiddenActionFallback"]} body={briefing.forbiddenAction?.reason} />
          {briefing.sevenDayMission?.length ? (
            <div className={styles.missionGrid}>
              <strong>{formCopy["briefing.sevenDayLabel"]}</strong>
              {briefing.sevenDayMission.map((item, index) => (
                <section key={`${item.day}-${index}`}>
                  <span>{String(item.day || index + 1).padStart(2, "0")}</span>
                  <p>{toDisplayText(item.mission)}</p>
                </section>
              ))}
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: "briefing-reality",
      label: formCopy["realityPanel.eyebrow"],
      when: Boolean(briefing.realityCheckQuestions?.length),
      content: (
        <>
          {briefing.realityCheckQuestions?.length ? (
            <div className={styles.questionList}>
              <strong>{formCopy["briefing.realityQuestionsLabel"]}</strong>
              {briefing.realityCheckQuestions.map((item, index) => (
                <section key={`${index}-${toDisplayText(item.question).slice(0, 24)}`}>
                  <p>{toDisplayText(item.question)}</p>
                  <span>{toDisplayText(item.whyItMatters)}</span>
                </section>
              ))}
            </div>
          ) : null}
          {!hasRefined ? <button type="button" className={styles.primaryCta} onClick={onOpenReality}>{resultCopy.answerThenRefineCta}</button> : null}
        </>
      ),
    },
    {
      id: "briefing-badge",
      label: resultCopy.tabBadge,
      when: Boolean(toDisplayText(briefing.badge?.description) || closing),
      content: (
        <>
          {briefing.badge?.description ? (
            <div className={styles.badgeBlock}>
              <LionBadgeStamp badgeIndex={badgeIndex} className={styles.badgeImageFrame} />
              <div>
                <strong>{formCopy["refinedOrder.badgePrefix"]} · {toDisplayText(briefing.badge.name) || resultCopy.unnamedBadgeFallback}</strong>
                <LlmParagraphs text={briefing.badge.description} />
              </div>
              <LionBadgeStamp badgeIndex={(badgeIndex + 1) % NEO_RESULT_BADGE_COUNT} className={styles.stampImageFrame} />
            </div>
          ) : null}
          {closing ? (
            <NeoFactPunch text={closing} label={formCopy["refinedOrder.closingLabel"]} />
          ) : null}
        </>
      ),
    },
  ];
  const pages: ResultViewerPage[] = pageCandidates
    .filter((page) => page.when)
    .map((page) => ({ id: page.id, label: page.label, content: page.content }));
  return (
    <article id="neo-result-details" className={styles.documentCard} data-neo-pdf-page data-moon-page>
      <header className={styles.documentHeader}>
        <h2>{visualCopy.details}</h2>
      </header>
      <NeoResultChapters
        pages={pages}
        label={resultCopy.docBriefingTocAria}
        viewAll={viewAll}
        onViewAllChange={onViewAllChange}
        expandForExport={expandForExport}
        locale={locale}
      />
    </article>
  );
}

function RealityCheckForm({
  selectedChecks,
  setSelectedChecks,
  freeform,
  setFreeform,
  refining,
  refineError,
  onSubmit,
  locale,
}: {
  selectedChecks: string[];
  setSelectedChecks: (updater: string[] | ((current: string[]) => string[])) => void;
  freeform: string;
  setFreeform: (value: string) => void;
  refining: boolean;
  refineError: string;
  onSubmit: () => void;
  locale: LoadingLocale;
}) {
  const resultCopy = getNeoResultCopy(locale);
  const formCopy = getNeoFormCopy(locale);
  return (
    <article className={styles.documentCard}>
      <header className={styles.documentHeader}>
        <h2>{resultCopy.realityFormTitle}</h2>
      </header>
      <div className={styles.choiceGrid}>
        {realityCheckOptions.map((item) => {
          const active = selectedChecks.includes(item);
          return (
            <button
              key={item}
              type="button"
              data-active={active ? "true" : "false"}
              onClick={() => {
                setSelectedChecks((current) => active ? current.filter((entry) => entry !== item) : [...current, item]);
              }}
            >
              {getNeoRealityCheckLabel(item, locale)}
            </button>
          );
        })}
      </div>
      <textarea
        value={freeform}
        maxLength={1000}
        placeholder={formCopy["realityPanel.freeformPlaceholder"]}
        onChange={(event) => setFreeform(event.target.value)}
      />
      {refineError ? <p className={styles.errorText}>{refineError}</p> : null}
      <button type="button" className={styles.primaryCta} disabled={refining} onClick={onSubmit}>
        {refining ? formCopy["realityPanel.submitBusy"] : formCopy["realityPanel.submitIdle"]}
      </button>
    </article>
  );
}

function RefinedOrderDocument({
  refined,
  badgeIndex,
  viewAll,
  onViewAllChange,
  expandForExport,
  locale,
}: {
  refined: NeoRefinedOrder;
  badgeIndex: number;
  viewAll: boolean;
  onViewAllChange: (viewAll: boolean) => void;
  expandForExport: boolean;
  locale: LoadingLocale;
}) {
  const resultCopy = getNeoResultCopy(locale);
  const formCopy = getNeoFormCopy(locale);
  const closing = toDisplayText(refined.tsundereClosing);
  const pageCandidates: Array<ResultViewerPage & { when: boolean }> = [
    {
      id: "refined-review",
      label: resultCopy.tabReview,
      when: Boolean(toDisplayText(refined.neoReview)),
      content: <Section title={resultCopy.tabReview} body={refined.neoReview} />,
    },
    {
      id: "refined-verdict",
      label: resultCopy.tabVerdict,
      when: Boolean(toDisplayText(refined.verdict?.statement) || toDisplayText(refined.verdictBasis)),
      content: (
        <>
          <Section title={refined.verdict?.status ? getNeoResultVerdictWithStatus(toDisplayText(refined.verdict.status), locale) : resultCopy.tabVerdict} body={refined.verdict?.statement} />
          <Section title={resultCopy.verdictBasisTitle} body={refined.verdictBasis} />
        </>
      ),
    },
    {
      id: "refined-alternatives",
      label: resultCopy.tabAdjust,
      when: Boolean(refined.actionAlternatives?.length),
      content: (
        <div className={styles.gridList}>
          {(refined.actionAlternatives || []).map((item, index) => (
            <Section
              key={`${toDisplayText(item.timing)}-${index}`}
              title={item.timing ? getNeoResultAdjustWithTiming(toDisplayText(item.timing), locale) : resultCopy.tabAdjust}
              body={item.action}
              list={item.rationale ? [toDisplayText(item.rationale)] : undefined}
            />
          ))}
        </div>
      ),
    },
    {
      id: "refined-people",
      label: formCopy["refinedOrder.peopleLabel"],
      when: Boolean(refined.peopleToMeet?.length),
      content: (
        <div className={styles.gridList}>
          {(refined.peopleToMeet || []).map((item, index) => (
            <Section
              key={`${toDisplayText(item.role)}-${index}`}
              title={formCopy["refinedOrder.peopleLabel"]}
              body={item.role}
              list={[toDisplayText(item.complementaryEnergy), item.whereToFind ? `${formCopy["refinedOrder.whereToFindPrefix"]} · ${toDisplayText(item.whereToFind)}` : ""].filter(Boolean)}
            />
          ))}
        </div>
      ),
    },
    {
      id: "refined-thirty",
      label: formCopy["refinedOrder.thirtyDayLabel"],
      when: Boolean(refined.thirtyDayStrategy?.length || toDisplayText(refined.thisWeekFirstStep)),
      content: (
        <>
          <Section title={formCopy["refinedOrder.thirtyDayLabel"]} list={refined.thirtyDayStrategy} />
          <Section title={formCopy["refinedOrder.thisWeekLabel"]} body={refined.thisWeekFirstStep} />
        </>
      ),
    },
    {
      id: "refined-closing",
      label: resultCopy.tabClosing,
      when: true,
      content: (
        <>
          <Section title={refined.forbiddenAction?.title || formCopy["briefing.forbiddenActionFallback"]} body={refined.forbiddenAction?.reason} />
          <div className={styles.badgeBlock}>
            <LionBadgeStamp badgeIndex={badgeIndex} className={styles.badgeImageFrame} />
            <div>
              <strong>{formCopy["refinedOrder.badgePrefix"]} · {toDisplayText(refined.badge?.name) || resultCopy.unnamedBadgeFallback}</strong>
              <LlmParagraphs text={refined.badge?.description} />
            </div>
            <LionBadgeStamp badgeIndex={(badgeIndex + 1) % NEO_RESULT_BADGE_COUNT} className={styles.stampImageFrame} />
          </div>
          {closing ? (
            <NeoFactPunch text={closing} label={formCopy["refinedOrder.closingLabel"]} />
          ) : null}
        </>
      ),
    },
  ];
  const pages: ResultViewerPage[] = pageCandidates
    .filter((page) => page.when)
    .map((page) => ({ id: page.id, label: page.label, content: page.content }));
  return (
    <article className={styles.documentCard} data-version="v2" data-neo-pdf-page data-moon-page>
      <header className={styles.documentHeader}>
        <h2>{toDisplayText(refined.operationTitle) || formCopy["refinedOrder.fallbackTitle"]}</h2>
      </header>
      <NeoResultChapters
        pages={pages}
        label={resultCopy.docRefinedTocAria}
        viewAll={viewAll}
        onViewAllChange={onViewAllChange}
        expandForExport={expandForExport}
        locale={locale}
      />
    </article>
  );
}

function Section({ title, body, list }: { title: string; body?: string; list?: string[] }) {
  // LLM 필드가 객체/배열이거나 저장 단계에서 "[object Object]"로 오염된 경우를 방어한다.
  const bodyText = toDisplayText(body);
  const items = (list || []).map((item) => toDisplayText(item)).filter(Boolean);
  if (!bodyText && !items.length) return null;
  return (
    <section className={styles.sectionCard}>
      <h3>{toDisplayText(title)}</h3>
      <LlmParagraphs text={bodyText} />
      {items.length ? <ul>{items.map((item, index) => <li key={`${index}-${item.slice(0, 24)}`}>{item}</li>)}</ul> : null}
    </section>
  );
}

// 팩폭 콜아웃 이미지 — 재생속도 이슈로 프레임 애니메이션 대신 기본 이미지 한 장만 고정 노출.
const NEO_CALLOUT_IMAGE = "/neo-operation-room/sprites/transparent/neo-transparent-s1-f01.webp";

// 팩폭 한줄 요약을 네오 스티커(고정 이미지) 옆에 배치해 시선이 쉬는 지점을 만든다.
function NeoBluntCallout({ text, locale }: { text: string; locale: LoadingLocale }) {
  return (
    <div className={styles.neoAside}>
      <figure className={styles.neoAsideSprite} data-playing="false">
        <Image
          src={NEO_CALLOUT_IMAGE}
          width={362}
          height={543}
          alt={getNeoResultCopy(locale).bluntCalloutAlt}
          loading="lazy"
        />
      </figure>
      <NeoFactPunch text={text} />
    </div>
  );
}

function CtaDeck({ attemptId, hasRefined, onOpenReality, locale, remaining }: { remaining?:number; attemptId: string; hasRefined: boolean; onOpenReality: () => void; locale: LoadingLocale }) {
  const resultCopy = getNeoResultCopy(locale);
  const formCopy = getNeoFormCopy(locale);
  return (
    <nav className={styles.ctaDeck} aria-label={resultCopy.ctaDeckAria}>
      <button type="button" disabled={remaining===0} onClick={onOpenReality}>{remaining===0?"현실 점검 완료":hasRefined ? resultCopy.realityFormTitle : formCopy["realityPanel.submitIdle"]}</button>
      <Link href="/neo-operation-room" prefetch={false}>{resultCopy.retryLink}</Link>
      <Link href="/fortune-tea-house">{resultCopy.ctaTeaHouse}</Link>
      {attemptId ? <Link href={`/neo-operation-room/result?attemptId=${encodeURIComponent(attemptId)}`}>{resultCopy.ctaReopen}</Link> : null}
    </nav>
  );
}

// Archive presentation only. It never mounts the page's generation, badges,
// refinement or purchase effects; documents share their original renderer.
export function SavedNeoDocuments({ session, locale }: { session: NeoResultSession; locale: LoadingLocale }) {
  const [viewAll, setViewAll] = useState(true);
  const compat = session.compatScores ? { scores: session.compatScores, relationshipStatus: session.relationshipStatus || '', partnerBirthTimeUnknown: session.partnerBirthTimeUnknown === true } : null;
  return <div className={styles.savedDocuments}><div className={styles.documentStack}>
    <ResultSummaryCover session={session} methodName={methodLabel(session.selectedMethod || session.initialBriefing?.selectedMethod, locale)} badgeIndex={0} locale={locale} />
    {session.initialBriefing?.operationTitle && <h2 className="text-xl font-semibold text-[var(--nr-text)]">{session.initialBriefing.operationTitle}</h2>}
    {session.initialBriefing && <InitialBriefingDocument briefing={session.initialBriefing} compat={compat} evidenceFallbackLabel="" hasRefined badgeIndex={0} onOpenReality={() => {}} viewAll={viewAll} onViewAllChange={setViewAll} expandForExport={false} locale={locale} />}
    {session.refinementHistory?.slice(0,-1).map((entry,index)=><details key={index}><summary>이전 현실 점검 {index+1} · {entry.realityCheck?.freeform}</summary><RefinedOrderDocument refined={entry.order} badgeIndex={0} viewAll={viewAll} onViewAllChange={setViewAll} expandForExport={false} locale={locale}/></details>)}
    {session.refinedOrder?.operationTitle && <h2 className="text-xl font-semibold text-[var(--nr-text)]">{session.refinedOrder.operationTitle}</h2>}
    {session.refinedOrder && <RefinedOrderDocument refined={session.refinedOrder} badgeIndex={0} viewAll={viewAll} onViewAllChange={setViewAll} expandForExport={false} locale={locale} />}
  </div></div>;
}
