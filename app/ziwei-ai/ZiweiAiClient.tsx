"use client";
import MasterInputGuide from '@/app/components/MasterInputGuide';
import MasterKeyCut from '@/app/components/webtoon/MasterKeyCut';
import { birthSummary, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import { focusStoryStart } from "@/app/consultations/story-start";
import { InputLogin, useRestoreInput } from "@/app/components/purchase-flow/InputLogin";
import { ExistingOrder } from "@/app/components/purchase-flow/ExistingOrder";
import {useTossExpertPrice} from "@/app/_lib/use-toss-expert-price";
import type {TossTeaPriceComponent} from "@/src/features/fortune-tea-house/lib/tossPriceSelection";
import {tossExpertResultHref} from "@/lib/fortune/toss-expert-result.mjs";
import dynamic from 'next/dynamic';
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import BirthTimeInput from "@/app/components/BirthTimeInput";
import { ZiweiBirthTimeRequired, ZiweiBirthTimeStatement } from "@/app/components/ziwei/ZiweiBirthTimeNotice";
import { ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, hasZiweiBirthTimeNotice } from "@/lib/ziwei/birth-time-requirement.mjs";


import introductionArt from "@/lib/marketing/service-introduction-art.json";
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import { adviceTopics } from "@/js/recommendations-context.mjs";
import RemedyCaseCards from "@/components/fortune/remedy/RemedyCaseCards";
const PaidResultImageGuide = dynamic(() => import('@/components/fortune/PaidResultImageGuide'), { ssr: false });

import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type FormEvent } from "react";
import { readAiProfileSeed, type AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { tossConsultationCopy, useTossConsultationCopy } from "@/app/_lib/toss-consultation-copy";
import { tossZiweiJapanese } from "@/app/_lib/toss-ziwei-copy";
import { PriceBadge } from "@/app/components/PriceBadge";
import { ExpertStickyCta, ExpertValueCards } from "@/app/components/expert-consulting/ExpertConsultationFrame";
import ExpertCharacterStage from "@/app/components/expert-consulting/ExpertCharacterStage";
import MasterRoomScene from "@/app/components/expert-consulting/MasterRoomScene";
import MasterProfile from "@/components/fortune/MasterProfile";
import { masterProfiles } from "@/components/fortune/master-profiles";
import { getExpertCharacter, getExpertCharacterName, getExpertCharacterTitle, getExpertLine, isExpertCharacterEnabled, MUSUNG_FEATHER_ASPECT, MUSUNG_FEATHER_STAGES } from "@/src/features/expert-characters";
import Image from "next/image";
import { Download, Loader2, Moon, Sparkles, Stars, WalletCards } from "lucide-react";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { authFetch } from "@/app/_lib/auth-client";
import ExpertRetryPanel, { expertRetryHoldOf, probeExpertRetryHold, type ExpertRetryHold } from "@/app/components/ExpertRetryPanel";
import { isRetriableResultPollFailure, runAccessCheckWithTransientRetry } from "@/app/_lib/consultationResultPolling";
import { extractReadableTextFromJsonLike, looksLikeRawJson, toDisplayText } from "@/lib/llm-text";
const ConsultationReading = dynamic(() => import('@/components/fortune/ConsultationReading'), { ssr: false, loading: () => <p role="status">상담 풀이를 준비하고 있어요.</p> });
const AnalysisBasisPanel = dynamic(() => import('@/components/fortune/AnalysisBasisPanel'), { ssr: false, loading: () => <p role="status">풀이 근거를 준비하고 있어요.</p> });
import AnalysisBasisLoading from "@/components/fortune/AnalysisBasisLoading";
import { fetchAnalysisBasis, type AnalysisBasis } from "@/lib/fortune/analysis-basis";
import { readDevPreviewState } from "@/lib/dev-preview/core";
import { buildZiweiPreviewPayload } from "@/lib/dev-preview/fixtures/ziwei";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  holdPaidFeatureGateOpen,
  releasePaidFeatureGate,
  runBillingCoinGate,
  primePaymentEligibility,
} from "@/app/_lib/billing-client";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { getCurrentLoadingLocale, INTL_LOCALE_BY_LOADING_LOCALE, type LoadingLocale } from "@/constants/loadingMessages";
import { getResultReferenceCopy } from "@/lib/i18n/result-reference-copy";
import { withOpenResultReferences } from "@/lib/pdf/with-open-result-references";
import { normalizeCaptureColors } from "@/lib/pdf/normalize-capture-colors";
import { ziweiBirthPlace } from "@/lib/ziwei-birth-place";
import { ZIWEI_AI_SPEAKER, buildZiweiAiPdfChapters, isZiweiAiPlanV2, orderZiweiAiSections } from "@/lib/ziwei/ziwei-ai-chapters";

type ZiweiAiCopy = {
  timelineAria: string;
  cycleAria: (range: string, palaceName: string, isCurrent: boolean) => string;
  profileLoadAria: string;
  recentListAria: string;
  lifePalaceTagAria: string;
  bodyPalaceTagAria: string;
};

const ZIWEI_AI_EN: ZiweiAiCopy = {
  timelineAria: "Major Luck Cycle Timeline — tap a segment to see that palace's stars",
  cycleAria: (range, palaceName, isCurrent) => `Age ${range}, ${palaceName} major luck cycle${isCurrent ? ", currently active" : ""}`,
  profileLoadAria: "Load birth info from your profile card",
  recentListAria: "Review past Zi Wei Dou Shu consultations",
  lifePalaceTagAria: "Life Palace",
  bodyPalaceTagAria: "Body Palace",
};

const ZIWEI_AI_COPY: Partial<Record<LoadingLocale, ZiweiAiCopy>> = {
  ko: {
    timelineAria: "대한 타임라인 — 구간을 누르면 해당 궁의 별이 보입니다",
    cycleAria: (range, palaceName, isCurrent) => `${range}세 ${palaceName} 대한${isCurrent ? ", 현재 진행 중" : ""}`,
    profileLoadAria: "프로필 카드에서 출생 정보 불러오기",
    recentListAria: "지난 자미두수 상담 다시 보기",
    lifePalaceTagAria: "명궁",
    bodyPalaceTagAria: "신궁",
  },
  en: ZIWEI_AI_EN,
  ja: {
    timelineAria: "大限タイムライン — 区間をタップするとその宮の星が表示されます",
    cycleAria: (range, palaceName, isCurrent) => `${range}歳 ${palaceName} 大限${isCurrent ? "、現在進行中" : ""}`,
    profileLoadAria: "プロフィールカードから出生情報を読み込む",
    recentListAria: "過去の紫微斗数相談を見直す",
    lifePalaceTagAria: "命宮",
    bodyPalaceTagAria: "身宮",
  },
  "zh-CN": {
    timelineAria: "大限时间轴 — 点击区间可查看该宫位的星曜",
    cycleAria: (range, palaceName, isCurrent) => `${range}岁 ${palaceName} 大限${isCurrent ? "，当前进行中" : ""}`,
    profileLoadAria: "从个人资料卡加载出生信息",
    recentListAria: "查看以往的紫微斗数咨询",
    lifePalaceTagAria: "命宫",
    bodyPalaceTagAria: "身宫",
  },
  "zh-TW": {
    timelineAria: "大限時間軸 — 點擊區間可查看該宮位的星曜",
    cycleAria: (range, palaceName, isCurrent) => `${range}歲 ${palaceName} 大限${isCurrent ? "，目前進行中" : ""}`,
    profileLoadAria: "從個人資料卡載入出生資訊",
    recentListAria: "查看以往的紫微斗數諮詢",
    lifePalaceTagAria: "命宮",
    bodyPalaceTagAria: "身宮",
  },
  vi: {
    timelineAria: "Dòng thời gian đại hạn — chạm vào một đoạn để xem các sao của cung đó",
    cycleAria: (range, palaceName, isCurrent) => `${range} tuổi, đại hạn cung ${palaceName}${isCurrent ? ", đang diễn ra" : ""}`,
    profileLoadAria: "Tải thông tin sinh từ thẻ hồ sơ",
    recentListAria: "Xem lại các buổi tư vấn Tử Vi Đẩu Số trước đây",
    lifePalaceTagAria: "Mệnh Cung",
    bodyPalaceTagAria: "Thân Cung",
  },
  hi: {
    timelineAria: "ज़ी वेई दोउ शू के दस वर्षीय चक्र। किसी अवधि को चुनकर उस भवन के तारे देखें।",
    cycleAria: (range, palaceName, isCurrent) => `${range} वर्ष, ${palaceName} का दस वर्षीय चक्र${isCurrent ? ", वर्तमान अवधि" : ""}`,
    profileLoadAria: "प्रोफ़ाइल कार्ड से जन्म जानकारी लोड करें",
    recentListAria: "पिछले ज़ी वेई दो शू परामर्श देखें",
    lifePalaceTagAria: "जीवन भवन (मिंग गोंग)",
    bodyPalaceTagAria: "शरीर भवन (शेन गोंग)",
  },
  es: {
    timelineAria: "Línea de tiempo de ciclos de gran fortuna — toca un segmento para ver las estrellas de esa casa",
    cycleAria: (range, palaceName, isCurrent) => `${range} años, ciclo de gran fortuna de ${palaceName}${isCurrent ? ", en curso" : ""}`,
    profileLoadAria: "Cargar información de nacimiento desde tu tarjeta de perfil",
    recentListAria: "Revisar consultas anteriores de Zi Wei Dou Shu",
    lifePalaceTagAria: "Palacio de la Vida",
    bodyPalaceTagAria: "Palacio del Cuerpo",
  },
  fr: {
    timelineAria: "Chronologie des cycles de grande fortune — appuyez sur un segment pour voir les étoiles de ce palais",
    cycleAria: (range, palaceName, isCurrent) => `${range} ans, cycle de grande fortune de ${palaceName}${isCurrent ? ", en cours" : ""}`,
    profileLoadAria: "Charger les informations de naissance depuis votre carte de profil",
    recentListAria: "Consulter les consultations précédentes de Zi Wei Dou Shu",
    lifePalaceTagAria: "Palais de la Vie",
    bodyPalaceTagAria: "Palais du Corps",
  },
  de: {
    timelineAria: "Zeitleiste der großen Glückszyklen — tippen Sie auf einen Abschnitt, um die Sterne dieses Palastes zu sehen",
    cycleAria: (range, palaceName, isCurrent) => `${range} Jahre, großer Glückszyklus von ${palaceName}${isCurrent ? ", derzeit aktiv" : ""}`,
    profileLoadAria: "Geburtsinformationen aus Ihrer Profilkarte laden",
    recentListAria: "Frühere Zi-Wei-Dou-Shu-Beratungen ansehen",
    lifePalaceTagAria: "Lebenspalast",
    bodyPalaceTagAria: "Körperpalast",
  },
  nl: {
    timelineAria: "Tijdlijn van grote geluksscycli — tik op een segment om de sterren van dat paleis te zien",
    cycleAria: (range, palaceName, isCurrent) => `${range} jaar, grote geluksscyclus van ${palaceName}${isCurrent ? ", momenteel actief" : ""}`,
    profileLoadAria: "Geboortegegevens laden vanuit je profielkaart",
    recentListAria: "Eerdere Zi Wei Dou Shu-consulten bekijken",
    lifePalaceTagAria: "Levenspaleis",
    bodyPalaceTagAria: "Lichaamspaleis",
  },
  ms: {
    timelineAria: "Garis masa kitaran nasib besar — ketik segmen untuk melihat bintang istana itu",
    cycleAria: (range, palaceName, isCurrent) => `${range} tahun, kitaran nasib besar ${palaceName}${isCurrent ? ", sedang berlangsung" : ""}`,
    profileLoadAria: "Muatkan maklumat kelahiran daripada kad profil",
    recentListAria: "Semak perundingan Zi Wei Dou Shu yang lalu",
    lifePalaceTagAria: "Istana Kehidupan",
    bodyPalaceTagAria: "Istana Badan",
  },
};

function getZiweiAiCopy(locale: LoadingLocale): ZiweiAiCopy {
  return ZIWEI_AI_COPY[locale] || ZIWEI_AI_EN;
}

function useZiweiAiCopy(): ZiweiAiCopy {
  const [locale, setLocale] = useState<LoadingLocale>("ko");
  useEffect(() => {
    const sync = () => setLocale(getCurrentLoadingLocale());
    sync();
    window.addEventListener("languagechange", sync);
    window.addEventListener("cd:locale-ready", sync);
    return () => {
      window.removeEventListener("languagechange", sync);
      window.removeEventListener("cd:locale-ready", sync);
    };
  }, []);
  return getZiweiAiCopy(locale);
}

type AccessType = "pass" | "paid" | "subscription" | "admin";
type CalendarType = "solar" | "lunar";
type Gender = "female" | "male" | "unknown" | "";
// 🔴 worker/routes/ziwei-ai.js 의 FOCUS_AREA_LABELS 와 같은 키를 가져야 한다.
// 여기만 늘리면 서버가 "상담 주제를 다시 선택해 주세요" 로 되돌려보내고,
// 서버만 늘리면 사용자가 그 주제를 고를 길이 없다(lawsuit·life_direction 이 그랬다).
type FocusArea =
  | "overall" | "personality" | "life_direction"
  | "career" | "study"
  | "money" | "property"
  | "love" | "relationship" | "family" | "children"
  | "health" | "move" | "lawsuit"
  | "custom";
type Phase = "idle" | "checking" | "payment" | "reading" | "ready";

type BirthInfo = {
  name?: string;
  gender: string;
  birthDate: string;
  birthTime?: string;
  birthTimeUnknown?: boolean;
  calendarType: CalendarType;
  isLeapMonth?: boolean;
};

type ZiweiPalace = {
  name: string;
  earthlyBranch?: string;
  mainStars?: string[];
  assistantStars?: string[];
  maleficStars?: string[];
  transformations?: string[];
  brightness?: Record<string, string>;
};

type ZiweiChart = {
  lifePalace?: string;
  bodyPalace?: string;
  palaces?: ZiweiPalace[];
  fourTransformations?: {
    huaLu?: string;
    huaQuan?: string;
    huaKe?: string;
    huaJi?: string;
  };
  majorLuck?: Array<{
    palaceName?: string;
    earthlyBranch?: string;
    range?: string;
    startAge?: number;
    endAge?: number;
    direction?: string;
  }>;
  bureau?: { number?: number; name?: string };
};

type RecentZiweiConsultation = {
  id: string;
  topic: string;
  name: string;
  lifePalace: string;
  chartSummary: string;
  updatedAt?: string;
};

type ConsultationMessage = {
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
};

type Consultation = {
  id: string;
  status?: string;
  saved?: boolean;
  completedGroups?: string[];
  groupPlanVersion?: number;
  accessType?: AccessType;
  birthInfo?: BirthInfo;
  topic?: string;
  userQuestion?: string;
  summaryCards?: {
    lifePalace?: string;
    bodyPalace?: string;
    keyStars?: string[];
    keywords?: string[];
  };
  ziweiChart?: ZiweiChart;
  analysisBasis?: AnalysisBasis | null;
  birthTimeNotice?: string;
  messages?: ConsultationMessage[];
  // 액땜 카드: 상담 시작 때 저장한 computeRemedyCases 결과(옛 상담에는 없다).
  remedyCases?: unknown;
};

type StructuredZiweiResult = {
  meta?: {
    dayun?: {
      current_palace?: string;
      age_range?: string;
      theme?: string;
    };
    scores?: Record<string, unknown>;
  };
  sections?: Record<string, { title?: string; body?: string }>;
};

type ApiResult = {
  calculationReady?: boolean;
  retryable?: boolean;
  resultId?: string;
  ok?: boolean;
  reason?: string;
  message?: string;
  accessToken?: string;
  accessType?: AccessType;
  sessionId?: string;
  status?: string;
  consultation?: Consultation;
  paymentPayload?: Record<string, unknown>;
};

type FormState = {
  name: string;
  gender: Gender;
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  calendarType: CalendarType;
  isLeapMonth: boolean;
  /** 프로필 카드의 출생지(명반 시각 보정용). 화면에 칸이 없으므로 생년월일시를 고치면 비운다. */
  birthPlace: ReturnType<typeof ziweiBirthPlace>;
  focusArea: FocusArea;
  question: string;
};

const BRANCH_RE = /[子丑寅卯辰巳午未申酉戌亥]/;
const HUA_CLASS: Array<[string, string]> = [
  ["화록", "huaLu"], ["禄", "huaLu"], ["祿", "huaLu"], ["록", "huaLu"],
  ["화권", "huaQuan"], ["權", "huaQuan"], ["권", "huaQuan"],
  ["화과", "huaKe"], ["科", "huaKe"], ["과", "huaKe"],
  ["화기", "huaJi"], ["忌", "huaJi"], ["기", "huaJi"],
];
function huaClass(label: string): string {
  for (const [needle, cls] of HUA_CLASS) {
    if (label.includes(needle)) return cls;
  }
  return "";
}

const FEATURE_KEY = "ziwei-ai-consultation";
const FEATURE_REASON = "자미두수 전문가 상담";
const FEATURE_COST = 300;
const FEATURE_AMOUNT_KRW = 30000;
const FEATURE_MEMBERSHIP_CREDIT_COST = 3000;

const ERROR_TEXT: Record<string, string> = {
  LOGIN_REQUIRED: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  PAYMENT_REQUIRED: "이용권 또는 결제가 필요한 상담입니다. 결제 정보를 확인해 주세요.",
  PAYMENT_VERIFY_FAILED: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  PAYMENT_CANCELLED: "결제가 취소되었습니다. 필요할 때 다시 진행할 수 있습니다.",
  INVALID_INPUT: "자미두수 상담에 필요한 정보가 부족해요. 생년월일, 성별, 출생시간 정보를 다시 확인해 주세요.",
  BIRTH_TIME_MISSING: "자미두수는 출생시간이 중요해요. 출생시간을 입력해 주세요.",
  BIRTH_TIME_REQUIRED: ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE,
  CUSTOM_QUESTION_REQUIRED: "별궁에 묻고 싶은 질문을 조금 더 구체적으로 적어 주세요.",
  CALCULATION_FAILED: "자미두수 명반 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  SERVER_ERROR: "자미두수 상담을 준비하는 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.",
  LLM_ERROR: "전문가 상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동으로 복구됩니다.",
  NETWORK_ERROR: "연결이 불안정해요. 잠시 후 다시 시도해 주세요.",
  TEMPORARY_UNAVAILABLE: "지금 접속이 잠시 불안정해요. 이용권은 그대로 보존되니, 잠시 후 다시 시도해 주세요.",
};

const PREVIEW_PALACES = ["명궁", "부모궁", "복덕궁", "전택궁", "형제궁", "관록궁", "부부궁", "노복궁", "자녀궁", "천이궁", "재백궁", "질액궁"];

const ZWV_CSS = `
.zwvPreviewBoard{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;width:min(300px,80%);margin:0 auto 14px;opacity:.75}
.zwvPreviewBoard i{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border:1px solid rgba(139,92,246,.3);border-radius:8px;background:rgba(20,16,44,.5);font-style:normal}
.zwvPreviewBoard i b{font-size:9.5px;font-weight:700;color:rgba(226,222,255,.75)}
.zwvPreviewBoard i span{font-size:10px;color:#c4b5fd}
.zwvPreviewBoard i.isLife{border-color:rgba(251,191,36,.6)}
.zwvPreviewBoard i.isLife b{color:#fbbf24}
.zwvRecentList{margin-top:16px;display:flex;flex-direction:column;gap:8px;width:100%;max-width:340px}
.zwvRecentList>strong{font-size:12px;color:#c4b5fd;letter-spacing:.05em}
.zwvRecentList button{display:flex;flex-direction:column;gap:2px;text-align:left;padding:9px 12px;border-radius:11px;border:1px solid rgba(139,92,246,.32);background:rgba(20,16,44,.55);color:#ece9ff;cursor:pointer;transition:border-color .2s}
.zwvRecentList button:hover{border-color:rgba(251,191,36,.6)}
.zwvRecentList button span{font-size:13px}
.zwvRecentList button small{font-size:10.5px;color:rgba(196,181,253,.7)}
.zwvTimeline{border:1px solid rgba(139,92,246,.3);border-radius:14px;padding:13px 14px;background:rgba(12,9,30,.6)}
.zwvTimelineHead{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.zwvTimelineHead span{font-size:12.5px;font-weight:800;color:#fbbf24;letter-spacing:.06em}
.zwvTimelineHead small{font-size:10.5px;color:rgba(226,222,255,.55)}
.zwvTimelineTrack{display:flex;gap:3px;overflow-x:auto;padding:14px 2px 4px}
.zwvSegment{position:relative;flex:1 0 64px;display:flex;flex-direction:column;gap:2px;align-items:center;padding:8px 4px;border-radius:9px;border:1px solid rgba(139,92,246,.3);background:rgba(30,24,64,.55);color:#ece9ff;cursor:pointer;transition:border-color .2s,transform .15s}
.zwvSegment strong{font-size:10.5px}
.zwvSegment span{font-size:11px;color:rgba(226,222,255,.8)}
.zwvSegment.isCurrent{border-color:#fbbf24;background:rgba(251,191,36,.12)}
.zwvSegment.isSelected{transform:translateY(-2px);border-width:2px}
.zwvSegment.hasJi span{color:#fda4af}
.zwvSegment i{position:absolute;top:-14px;left:50%;transform:translateX(-50%);font-style:normal;font-size:10px;color:#fbbf24;text-shadow:0 0 8px rgba(251,191,36,.8)}
.zwvTimelineInfo{margin:10px 0 0;font-size:12px;line-height:1.6;color:rgba(236,233,255,.85)}
.zwvTimelineInfo strong{color:#fbbf24}
`;

// 대한(10년 주기) 타임라인 — 서버 계산 majorLuck을 나이순으로 그리고 현재 나이를 표시
function MajorLuckTimeline({ chart, birthDate }: { chart?: ZiweiChart; birthDate?: string }) {
  const copy = useZiweiAiCopy();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const cycles = useMemo(() => (
    (chart?.majorLuck || [])
      .filter((cycle) => Number.isFinite(Number(cycle.startAge)))
      .sort((a, b) => Number(a.startAge) - Number(b.startAge))
      .slice(0, 10)
  ), [chart?.majorLuck]);
  if (!cycles.length) return null;

  const birthYear = Number(String(birthDate || "").slice(0, 4));
  const age = Number.isFinite(birthYear) && birthYear > 1900 ? new Date().getFullYear() - birthYear + 1 : null;
  const currentIndex = age != null
    ? cycles.findIndex((cycle) => Number(cycle.startAge) <= age && age <= Number(cycle.endAge))
    : -1;
  const palaceByName = new Map((chart?.palaces || []).map((palace) => [palace.name, palace]));
  const selected = selectedIndex != null ? cycles[selectedIndex] : (currentIndex >= 0 ? cycles[currentIndex] : null);
  const selectedPalace = selected ? palaceByName.get(selected.palaceName || "") : null;

  return (
    <section className="zwvTimeline" data-ziwei-pdf-section aria-label={copy.timelineAria}>
      <div className="zwvTimelineHead">
        <span>대한(大限) 타임라인</span>
        <small>{chart?.bureau?.name ? `${chart.bureau.name} · 첫 대한 ${cycles[0]?.startAge}세` : "10년 주기 흐름"} · ▼ 지금</small>
      </div>
      <div className="zwvTimelineTrack" role="list">
        {cycles.map((cycle, index) => {
          const isCurrent = index === currentIndex;
          const isSelected = selectedIndex === index || (selectedIndex == null && isCurrent);
          const palace = palaceByName.get(cycle.palaceName || "");
          const hasJi = (palace?.transformations || []).some((item) => String(item).includes("화기"));
          return (
            <button
              type="button"
              role="listitem"
              key={`${cycle.palaceName}-${cycle.startAge}`}
              className={`zwvSegment${isSelected ? " isSelected" : ""}${isCurrent ? " isCurrent" : ""}${hasJi ? " hasJi" : ""}`}
              onClick={() => setSelectedIndex(selectedIndex === index ? null : index)}
              aria-label={copy.cycleAria(cycle.range || "", cycle.palaceName || "", isCurrent)}
            >
              {isCurrent ? <i aria-hidden="true">▼</i> : null}
              <strong>{cycle.range}</strong>
              <span>{cycle.palaceName}</span>
            </button>
          );
        })}
      </div>
      {selected ? (
        <p className="zwvTimelineInfo">
          <strong>{selected.range}세 · {selected.palaceName} 대한 ({selected.direction || "순행"})</strong>
          {" — "}
          {(selectedPalace?.mainStars || []).length ? `주성 ${(selectedPalace?.mainStars || []).join(", ")}` : "무주성 궁"}
          {(selectedPalace?.transformations || []).length ? ` · 사화 ${(selectedPalace?.transformations || []).join(", ")}` : ""}
          {currentIndex >= 0 && cycles[currentIndex] === selected ? " · 지금 이 대한을 지나는 중입니다" : ""}
        </p>
      ) : null}
    </section>
  );
}

// 라벨은 서버 FOCUS_AREA_LABELS 와 글자까지 같아야 한다 — 클라이언트가 이 라벨을 topic 으로
// 그대로 올려 보내고, 서버는 TOPICS 화이트리스트로 검사한다.
const FOCUS_OPTIONS: Array<{ value: FocusArea; label: string }> = [
  { value: "overall", label: "전체 명반 해석" },
  { value: "personality", label: "타고난 성향" },
  { value: "life_direction", label: "인생 방향" },
  { value: "career", label: "직업/사업운" },
  { value: "study", label: "학업/시험운" },
  { value: "money", label: "재물운" },
  { value: "property", label: "부동산/전택운" },
  { value: "love", label: "연애/결혼운" },
  { value: "relationship", label: "인간관계" },
  { value: "family", label: "부모/가족운" },
  { value: "children", label: "자녀/출산운" },
  { value: "health", label: "건강/멘탈" },
  { value: "move", label: "이동/이주운" },
  { value: "lawsuit", label: "송사/분쟁" },
  { value: "custom", label: "현재 고민 상담" },
];

const FOCUS_TOPIC: Record<FocusArea, string> = FOCUS_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item.label;
  return acc;
}, {} as Record<FocusArea, string>);

// 섹션 순서·글리프·부 이름은 lib/ziwei/ziwei-ai-chapters.ts(판 1·판 2)에 있다. 본문 있는 키만 통과하는 필터가
// 예전 상담의 빠진 키 폴백 역할을 그대로 한다.
const SCORE_LABELS: Record<string, string> = {
  career: "직업·사업",
  wealth: "재물",
  relationship: "관계·인연",
  health: "건강·멘탈",
};
const LOADING_STAGES = [
  { glyph: "命", label: "자미두수 명반을 세우는 중", sub: "12궁 배치 계산" },
  { glyph: "旺", label: "성계 배치를 확정하는 중", sub: "주성·보성·살성 배치" },
  { glyph: "化", label: "사화의 흐름을 읽는 중", sub: "화록·화권·화과·화기" },
  { glyph: "運", label: "대운의 물길을 찾는 중", sub: "현재 대운 계산" },
  { glyph: "星", label: "별궁 상담을 완성하는 중", sub: "명반 서사 생성" },
];

const defaultForm: FormState = {
  name: "",
  gender: "",
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  calendarType: "solar",
  isLeapMonth: false,
  birthPlace: null,
  focusArea: "overall",
  question: "",
};

function toZiweiGender(value: string | undefined): Gender {
  if (value === "female" || value === "male" || value === "unknown") return value;
  return "";
}

const applyProfileSeedToZiweiForm = (form: FormState, profile: AiPrefillSeed): FormState => {
  if (!profile.name && !profile.gender && !profile.birthDate && !profile.birthTime && !profile.calendarType && profile.birthTimeUnknown === undefined) {
    return form;
  }
  const profileGender = toZiweiGender(profile.gender);
  return {
    ...form,
    name: profile.name ?? form.name,
    gender: profile.gender === undefined ? form.gender : profileGender,
    birthDate: profile.birthDate ?? form.birthDate,
    birthTimeUnknown: profile.birthTimeUnknown ?? form.birthTimeUnknown,
    birthTime:
      profile.birthTimeUnknown === true
        ? ""
        : profile.birthTime ?? form.birthTime,
    calendarType: profile.calendarType || form.calendarType,
    isLeapMonth: profile.isLeapMonth ?? form.isLeapMonth,
    birthPlace: ziweiBirthPlace(profile),
  };
};

const buildInitialZiweiForm = (): FormState => applyProfileSeedToZiweiForm(defaultForm, readAiProfileSeed());

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `zwai-${crypto.randomUUID()}`;
  return `zwai-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function postJson<T>(url: string, body: Record<string, unknown>, idempotencyKey?: string): Promise<{ status: number; data: T }> {
  const response = await authFetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    credentials: "include",
    body: JSON.stringify(body),
  }, { retryOn401: false });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data: data as T };
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

// 생성이 오래 걸릴 때(202) 결과 엔드포인트를 폴링해 수렴시킨다.
// 자미두수는 분량이 가장 커(본문 2만~3만자) 최악 ~8분(240s + grounding 재시도) — 65회로 커버, 1req/0.7~8s.
// 첫 폴은 빠르게(0.7s) 프로브해 조기 완료를 즉시 잡고, 이후 3~8s로 램프한다.
const RESULT_POLL_BACKOFF_MS = [700, 3000, 5000, 8000];
const RESULT_POLL_MAX_ATTEMPTS = 30;

export async function pollZiweiResult(sessionId: string, isCurrent = () => true, onPartial?: (consultation: Consultation) => void): Promise<ApiResult> {
  for (let attempt = 0; attempt < RESULT_POLL_MAX_ATTEMPTS; attempt += 1) {
    await sleep(RESULT_POLL_BACKOFF_MS[Math.min(attempt, RESULT_POLL_BACKOFF_MS.length - 1)]);
    if (!isCurrent()) return { ok: false, reason: "GENERATION_PAUSED" };
    let response: Response;
    try {
      response = await authFetch(`/api/ziwei-ai/result?id=${encodeURIComponent(sessionId)}`, { method: "GET" }, { retryOn401: false });
    } catch {
      continue;
    }
    if (!isCurrent()) return { ok: false, reason: "GENERATION_PAUSED" };
    if (response.status === 202) {
      const partial = await response.json().catch(() => ({}));
      if (!isCurrent()) return { ok: false, reason: "GENERATION_PAUSED" };
      if (partial.consultation) onPartial?.(partial.consultation);
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return { ok: false, reason: "GENERATION_PAUSED" };
      const resumed = await authFetch("/api/ziwei-ai/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeSessionId: sessionId }) });
      const data = await resumed.json().catch(() => ({}));
      if (!isCurrent()) return { ok: false, reason: "GENERATION_PAUSED" };
      if (data.consultation) onPartial?.(data.consultation);
      if (resumed.status === 202 || (resumed.status === 503 && data.retryable)) continue;
      if (!resumed.ok || data.ok === false) throw new Error(data.reason || "SERVER_ERROR");
      return data;
    }
    if (response.status === 429) throw new Error("SERVER_ERROR");
    const data = (await response.json().catch(() => ({}))) as ApiResult;
    if (!isCurrent()) return { ok: false, reason: "GENERATION_PAUSED" };
    if (response.status === 503 && data.retryable) continue;
    if (!response.ok) throw new Error(toText(data.reason) || "SERVER_ERROR");
    return data;
  }
  throw new Error("GENERATION_TIMEOUT");
}

function tossZiweiMessage(code:string) {
  const copy=tossConsultationCopy(getCurrentLoadingLocale());
  if (["LOGIN_REQUIRED","SESSION_EXPIRED"].includes(code)) return copy.login;
  if (["ACCESS_DENIED","ORDER_OWNERSHIP_MISMATCH"].includes(code)) return copy.denied;
  if (["ORDER_REFUNDED","PAYMENT_REVOKED"].includes(code)) return copy.refunded;
  if (code === "USER_CANCELED") return copy.cancelled;
  return copy.uncertain;
}
function tossZiweiFailure(error:unknown){
  const failure=error&&typeof error==='object'?error as {status?:number;code?:string}:{};
  if(failure.status===401||['AUTH_REQUIRED','LOGIN_REQUIRED','SESSION_EXPIRED'].includes(failure.code||''))return 'LOGIN_REQUIRED';
  if(failure.status===403||failure.code==='ACCESS_DENIED')return 'ACCESS_DENIED';
  const code=failure.code||(error instanceof Error?error.message:'REQUEST_FAILED');
  return code==='AUTH_REQUIRED'?'LOGIN_REQUIRED':code;
}
async function readTossZiweiResponse(response:Response):Promise<ApiResult> {
  const data=await response.json().catch(()=>({}));
  if(response.status===401)throw new Error('LOGIN_REQUIRED');
  if(response.status===403)throw new Error('ACCESS_DENIED');
  if((!response.ok||data.ok===false)&&!(response.status===503&&data.retryable))throw new Error(String(data.reason||data.code||data.error?.code||'REQUEST_FAILED'));
  return data as ApiResult;
}
async function pollTossZiweiResult(id:string,isCurrent:()=>boolean,onVerified:()=>void,onPartial:(value:Consultation)=>void):Promise<ApiResult> {
  for(let attempt=0;attempt<RESULT_POLL_MAX_ATTEMPTS;attempt++){
    if(!isCurrent())throw new Error('SESSION_CHANGED');
    const response=await authFetch(`/api/ziwei-ai/result?id=${encodeURIComponent(id)}`,{method:'GET'},{retryOn401:false});
    const data=await readTossZiweiResponse(response);
    if(!isCurrent())throw new Error('SESSION_CHANGED');
    if(response.status===503&&data.retryable){await sleep(RESULT_POLL_BACKOFF_MS[Math.min(attempt,RESULT_POLL_BACKOFF_MS.length-1)]);continue;}
    onVerified();if(data.consultation)onPartial(data.consultation);
    if(response.status!==202)return data;
    if(typeof document!=='undefined'&&document.visibilityState==='hidden')return {ok:false,reason:'GENERATION_PAUSED'};
    const next=await authFetch('/api/ziwei-ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({resumeSessionId:id})},{retryOn401:false});
    const resumed=await readTossZiweiResponse(next);
    if(!isCurrent())throw new Error('SESSION_CHANGED');
    if(resumed.consultation)onPartial(resumed.consultation);
    if(next.status!==202&&!(next.status===503&&resumed.retryable))return resumed;
    await sleep(RESULT_POLL_BACKOFF_MS[Math.min(attempt,RESULT_POLL_BACKOFF_MS.length-1)]);
  }
  throw new Error('GENERATION_TIMEOUT');
}

function toText(value: unknown) {
  return toDisplayText(value);
}

function toNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function buildConsultationPayload(form: FormState, requestId: string) {
  const topic = FOCUS_TOPIC[form.focusArea] || FOCUS_TOPIC.overall;
  return {
    serviceType: FEATURE_KEY,
    consultationType: "ziwei",
    calculationProtocol: "ziwei-prepared-v1",
    userName: form.name.trim() || undefined,
    gender: form.gender,
    birthDate: form.birthDate,
    birthTime: form.birthTimeUnknown ? "" : form.birthTime,
    birthTimeUnknown: form.birthTimeUnknown,
    calendarType: form.calendarType,
    isLeapMonth: form.calendarType === "lunar" ? form.isLeapMonth : false,
    focusArea: form.focusArea,
    question: form.question.trim(),
    locale: "ko",
    requestId,
    idempotencyKey: requestId,
    birthInfo: {
      name: form.name.trim(),
      gender: form.gender,
      birthDate: form.birthDate,
      birthTime: form.birthTimeUnknown ? "" : form.birthTime,
      birthTimeUnknown: form.birthTimeUnknown,
      calendarType: form.calendarType,
      isLeapMonth: form.calendarType === "lunar" ? form.isLeapMonth : false,
      ...(form.birthPlace && !form.birthTimeUnknown ? { birthPlace: form.birthPlace } : {}),
    },
    topic,
    userQuestion: form.question.trim(),
  };
}

function validateForm(form: FormState) {
  if (!form.birthDate || !form.gender || !form.calendarType) return ERROR_TEXT.INVALID_INPUT;
  // 2026-12-17 자미 단독 상품은 생시 필수. 새 결제 전에만 막고, 결제 뒤 이어받기(usePaidResume)는 이 검사를 타지 않는다.
  if (form.birthTimeUnknown) return ERROR_TEXT.BIRTH_TIME_REQUIRED;
  if (!form.birthTime) return ERROR_TEXT.BIRTH_TIME_MISSING;
  if (form.focusArea === "custom" && form.question.trim().length < 2) return ERROR_TEXT.CUSTOM_QUESTION_REQUIRED;
  return "";
}

function mapError(result: ApiResult, status = 0) {
  const reason = String(result?.reason || "").toUpperCase();
  if (reason && ERROR_TEXT[reason]) return ERROR_TEXT[reason];
  if (status === 401) return ERROR_TEXT.LOGIN_REQUIRED;
  if (status === 402) return ERROR_TEXT.PAYMENT_VERIFY_FAILED;
  return result?.message || ERROR_TEXT.SERVER_ERROR;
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
    record.transactionId
    || record.paymentId
    || record.purchaseId
    || payload.transactionId
    || payload.paymentId
    || payload.purchaseId
    || Object.keys(asRecord(payload.accessGrant)).length
    || Object.keys(asRecord(payload.consume)).length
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
    record.paymentId
    || transactionId
    || purchaseId
    || payload.paymentId
    || payment.paymentId
    || payment.impUid
    || payment.merchantUid
    || accessGrant.paymentId
    || ledgerId
    || fallbackRequestId
  );
  return {
    paymentId,
    transactionId,
    purchaseId,
    ledgerId,
    requestId: fallbackRequestId,
    billingEvidence: {
      ...payload,
      paymentId,
      transactionId,
      purchaseId,
      ledgerId,
      payment: { ...payment, paymentId, requestId: fallbackRequestId },
      accessGrant,
      consume,
    },
    payment: { ...payment, paymentId, requestId: fallbackRequestId },
    accessGrant,
    consume,
  };
}

function buildBillingGateInput(paymentPayload: Record<string, unknown>, idempotencyKey: string) {
  const runtimeGate = asRecord(paymentPayload.runtimeGate);
  const cost = toNumber(runtimeGate.cost ?? runtimeGate.coinPrice ?? paymentPayload.cost ?? paymentPayload.coinPrice, FEATURE_COST);
  const amountKRW = toNumber(runtimeGate.amountKRW ?? runtimeGate.amountKrw ?? paymentPayload.amountKRW ?? paymentPayload.amountKrw ?? paymentPayload.paymentAmount, FEATURE_AMOUNT_KRW);
  return {
    categoryKey: toText(runtimeGate.categoryKey ?? paymentPayload.categoryKey) || "premium-consultation",
    subFeatureKey: toText(runtimeGate.subFeatureKey ?? paymentPayload.subFeatureKey) || FEATURE_KEY,
    featureKey: toText(runtimeGate.featureKey ?? paymentPayload.featureKey) || FEATURE_KEY,
    reason: toText(runtimeGate.reason ?? paymentPayload.reason) || FEATURE_REASON,
    productId: toText(runtimeGate.productId ?? paymentPayload.productId) || FEATURE_KEY,
    productType: toText(runtimeGate.productType ?? paymentPayload.productType) || FEATURE_KEY,
    serviceType: toText(runtimeGate.serviceType ?? paymentPayload.serviceType) || FEATURE_KEY,
    requestId: idempotencyKey,
    idempotencyKey,
    cost,
    coinPrice: cost,
    amountKRW,
    amountKrw: amountKRW,
    paymentAmount: amountKRW,
    membershipCreditCost: toNumber(runtimeGate.membershipCreditCost ?? paymentPayload.membershipCreditCost, FEATURE_MEMBERSHIP_CREDIT_COST),
  };
}

function parseStructuredZiweiResult(content: string): StructuredZiweiResult | null {
  const normalized = content.replace(/\r\n/g, "\n").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  if (!normalized.includes("{") || !normalized.includes("}")) return null;
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(normalized.slice(start, end + 1)) as StructuredZiweiResult;
    return parsed?.sections && typeof parsed.sections === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function splitAssistantSections(content: string, planV2 = false) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  const structured = parseStructuredZiweiResult(normalized);
  if (structured) {
    return orderZiweiAiSections(asRecord(structured.sections), planV2);
  }
  const fallbackTitles = [
    "명반의 핵심 결론",
    "명궁이 말하는 나의 기질",
    "지금 질문과 연결된 별",
    "12궁으로 보는 흐름",
    "조심해야 할 패턴",
    "오늘의 선택 조언",
    "별궁의 마지막 한마디",
  ];
  // 구조화 파싱에 실패한 원시(잘린) JSON은 중괄호째 노출하지 않고 읽을 수 있는 문장만 복원한다.
  const proseSource = looksLikeRawJson(normalized) ? extractReadableTextFromJsonLike(normalized) : normalized;
  if (!proseSource) return [];
  const chunks = proseSource.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean);
  return chunks.map((chunk, index) => {
    const lines = chunk.split("\n").map((line) => line.trim()).filter(Boolean);
    const first = lines[0] || "";
    const headingMatch = first.match(/^(?:#{1,3}\s*)?(?:\d+[.)]\s*)?(.{2,42}?)(?:[:：])?$/);
    const hasHeading = Boolean(headingMatch && lines.length > 1 && first.length <= 44);
    return {
      title: hasHeading ? headingMatch?.[1]?.replace(/\*\*/g, "").trim() || fallbackTitles[index % fallbackTitles.length] : fallbackTitles[index % fallbackTitles.length],
      body: hasHeading ? lines.slice(1).join("\n") : chunk,
      glyph: "星",
      isGuide: false,
      kicker: "",
    };
  });
}

function safePdfName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]/g, "_") || "별궁";
}

function formatTransformation(value: string | undefined) {
  return toText(value) || "-";
}

export default function ZiweiAiPage({paymentSurface="web",ProfilePicker,TossPrice}:{paymentSurface?:"web"|"toss";ProfilePicker?:ComponentType<{onSelect:(seed:AiPrefillSeed)=>void}>;TossPrice?:TossTeaPriceComponent}) {
  const price = useTossExpertPrice("ziwei-ai-consultation", paymentSurface === "toss");
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => { setClientReady(true); }, []);
  const copy = useZiweiAiCopy();
  const {locale:tossLocale,copy:tossCopy}=useTossConsultationCopy(paymentSurface === "toss");
  const tossJapanese=paymentSurface === "toss" && tossLocale === "ja" ? tossZiweiJapanese : null;
  const resultCopy = getResultReferenceCopy(getCurrentLoadingLocale());
  const [form, setForm] = useState<FormState>(()=>paymentSurface === "toss" ? {...defaultForm} : buildInitialZiweiForm());
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // 2026-11-20 R10: 생성 실패를 다시 시도로 보류한 건(웹 결제) — 무료 다시 시도·환불 요청 버튼을 보인다.
  const [retryHold, setRetryHold] = useState<ExpertRetryHold | null>(null);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  // 서버가 계산한 명반 근거 — 대기 화면과 결과의 접힌 근거 영역에서 그대로 제공한다.
  const [basis, setBasis] = useState<AnalysisBasis | null>(null);
  const [recentList, setRecentList] = useState<RecentZiweiConsultation[]>([]);
  const [pdfLoading, setPdfLoading] = useState(false);
  const idempotencyRef = useRef("");
  const busyRef = useRef(false);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const { seed: profileSeed, seedVersion, reload: reloadProfileSeed } = useAiProfileSeed({enabled:paymentSurface !== "toss"});
  const formTouchedRef = useRef(false);
  useRestoreInput(paymentSurface !== "toss", FEATURE_KEY, "#ziwei-consultation-form", form, restored => {
    formTouchedRef.current = true;
    setForm(restored);
  });
  const [resumeEpoch, setResumeEpoch] = useState(0);
  const [viewedRecord, setViewedRecord] = useState("");
  const [checkingHistory, setCheckingHistory] = useState(paymentSurface !== "toss");
  const [lookupFailed, setLookupFailed] = useState(false);
  const [tossRecovery,setTossRecovery]=useState<"none"|"checking"|"allowed"|"denied"|"error">(()=>paymentSurface === "toss" && typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("cid")) ? "checking" : "none");
  const tossRevision=useRef(0),tossSubmitRevision=useRef(0),tossViewedId=useRef(''),tossLastError=useRef<{code:string;message:string}|null>(null);
  const captureOwner = usePaidDeliveryScope(() => {
    setConsultation(null); setBasis(null); setRecentList([]); setError(""); setNotice(""); setPhase("idle");
    if(paymentSurface === "toss"){tossRevision.current++;tossSubmitRevision.current++;tossViewedId.current='';tossLastError.current=null;setForm({...defaultForm});formTouchedRef.current=false;setTossRecovery(typeof window !== "undefined" && new URLSearchParams(window.location.search).get("cid") ? "checking" : "none");}
    busyRef.current = false; idempotencyRef.current = ""; setResumeEpoch(value => value + 1);
  });
  const showTossError=(code:string)=>{const message=tossZiweiMessage(code);tossLastError.current={code,message};setError(message);};
  useEffect(()=>{if(paymentSurface !== "toss"||!tossLastError.current)return;const previous=tossLastError.current,message=tossZiweiMessage(previous.code);tossLastError.current={code:previous.code,message};setError(current=>current===previous.message?message:current);},[paymentSurface,tossLocale]);

  // 서버에서 프로필 카드가 뒤늦게 도착해도, 사용자가 입력을 시작하기 전이라면 폼에 반영
  useEffect(() => {
    if (paymentSurface === "toss" || !profileSeed) return;
    setForm((prev) => (formTouchedRef.current ? prev : applyProfileSeedToZiweiForm(prev, profileSeed)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedVersion]);

  // 운명의 섬 12궁 허브에서 넘어온 궁별 프리셋(focusArea + 질문)을 1회 반영. 결제·생성 로직과 무관.
  useEffect(() => {
    if (paymentSurface === "toss" || typeof window === "undefined") return;
    let preset: { focusArea?: string; question?: string } | null = null;
    try {
      const raw = sessionStorage.getItem("ziweiIslandPreset");
      if (raw) {
        preset = JSON.parse(raw);
        sessionStorage.removeItem("ziweiIslandPreset");
      }
    } catch {
      preset = null;
    }
    if (!preset) return;
    const validFocus = FOCUS_OPTIONS.some((o) => o.value === preset?.focusArea) ? (preset.focusArea as FocusArea) : null;
    const presetQuestion = typeof preset.question === "string" ? preset.question.slice(0, 400) : "";
    if (!validFocus && !presetQuestion) return;
    setForm((prev) =>
      formTouchedRef.current
        ? prev
        : { ...prev, focusArea: validFocus || prev.focusArea, question: presetQuestion || prev.question },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadFormFromProfileCard(selectedSeed?: AiPrefillSeed) {
    if(paymentSurface === "toss" && tossRecovery !== "none")return;
    if (selectedSeed) formTouchedRef.current = true;
    void (selectedSeed ? Promise.resolve(selectedSeed) : reloadProfileSeed()).then((seed) => {
      if (seed) setForm((prev) => applyProfileSeedToZiweiForm(prev, seed));
    });
  }

  function rememberConsultationUrl(id: string) {
    if (!id || typeof window === "undefined") return;
    try {
      if (paymentSurface === "toss") {
        window.history.replaceState(null, "", tossExpertResultHref('ziwei',id));
        return;
      }
      const url = new URL(window.location.href);
      url.searchParams.set("cid", id);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // URL 갱신 실패는 무시
    }
  }

  async function resumeTossConsultation(id:string,ownerCurrent:()=>boolean=()=>true){
    if(busyRef.current)return false;
    const revision=++tossRevision.current,owner=captureOwner(),isCurrent=()=>owner()&&ownerCurrent()&&revision===tossRevision.current;
    busyRef.current=true;setConsultation(null);setBasis(null);setTossRecovery('checking');setPhase('reading');setError('');
    try{
      const data=await pollTossZiweiResult(id,isCurrent,()=>setTossRecovery('allowed'),value=>{if(isCurrent())setConsultation(value);});
      if(!isCurrent())return false;
      if(data.consultation)setConsultation(data.consultation);
      setPhase(data.consultation?.status==='completed'?'ready':'idle');
      return data.consultation?.status==='completed';
    }catch(caught){
      if(isCurrent()){const code=tossZiweiFailure(caught);setConsultation(null);setTossRecovery(['ACCESS_DENIED','ORDER_OWNERSHIP_MISMATCH','ORDER_REFUNDED','PAYMENT_REVOKED','LOGIN_REQUIRED','SESSION_EXPIRED','RESULT_NOT_FOUND'].includes(code)?'denied':code==='GENERATION_FAILED'?'allowed':'error');showTossError(code);setPhase('idle');}
      return false;
    }finally{if(isCurrent())busyRef.current=false;}
  }

  // 결제는 그대로 보류됐다 — 같은 건을 이 화면에서 무료로 다시 시도하거나 환불을 요청한다(새 결제·차감 없음).
  function showHeldRetry(hold: ExpertRetryHold) {
    idempotencyRef.current = "";
    rememberConsultationUrl(hold.sessionId);
    setRetryHold(hold); setError(""); setNotice(""); setPhase("idle");
  }
  // 결과 조회가 실패로 끝났을 때 그 건이 다시 시도 보류인지 확인한다(서버 409 본문의 retry). Toss 는 기존 흐름.
  async function heldRetryFor(id: string) {
    return paymentSurface === "toss" || !id ? null : await probeExpertRetryHold(`/api/ziwei-ai/result?id=${encodeURIComponent(id)}`, id);
  }

  async function resumeSavedConsultation(id: string) {
    if (busyRef.current) return false;
    setViewedRecord(id);
    setLookupFailed(false);
    const isCurrent = captureOwner();
    busyRef.current = true; setPhase("reading"); setError(""); setRetryHold(null); rememberConsultationUrl(id);
    try {
      const data = await pollZiweiResult(id, isCurrent, partial => { if (isCurrent()) setConsultation(partial); });
      if (!isCurrent()) return false;
      if (data.consultation) setConsultation(data.consultation);
      setPhase("ready");
      return data.consultation?.status === "completed";
    } catch (caught) {
      const hold = await heldRetryFor(id);
      if (isCurrent()) {
        if (hold) showHeldRetry(hold);
        else { setError(caught instanceof Error ? caught.message : ERROR_TEXT.NETWORK_ERROR); setPhase("idle"); }
      }
      return false;
    } finally { if (isCurrent()) busyRef.current = false; }
  }
  useEffect(() => {
    if(paymentSurface === "toss")return;
    const resume = () => { if (document.visibilityState !== "hidden") setResumeEpoch(value => value + 1); };
    window.addEventListener("online", resume); document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume); window.addEventListener("focus", resume);
    return () => {
      window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume); window.removeEventListener("focus", resume);
    };
  }, [paymentSurface]);
  useEffect(()=>{
    if(paymentSurface !== "toss")return;
    const resume=()=>{const changed=(new URLSearchParams(window.location.search).get('cid')||'')!==tossViewedId.current;if(document.visibilityState!=='hidden'&&(!busyRef.current||changed))setResumeEpoch(current=>current+1);};
    window.addEventListener('online',resume);window.addEventListener('pageshow',resume);window.addEventListener('focus',resume);window.addEventListener('popstate',resume);document.addEventListener('visibilitychange',resume);
    return()=>{window.removeEventListener('online',resume);window.removeEventListener('pageshow',resume);window.removeEventListener('focus',resume);window.removeEventListener('popstate',resume);document.removeEventListener('visibilitychange',resume);};
  },[paymentSurface]);
  useEffect(() => {
    const isCurrent = captureOwner(); let cancelled = false;
    if(paymentSurface === "toss"){
      const cid=new URLSearchParams(window.location.search).get('cid');
      const changed=(cid||'')!==tossViewedId.current;
      if(changed){tossViewedId.current=cid||'';tossRevision.current++;tossSubmitRevision.current++;busyRef.current=false;setConsultation(null);setBasis(null);setError('');}
      else if(busyRef.current)return ()=>{cancelled=true;};
      if(cid)void resumeTossConsultation(cid,()=>!cancelled&&isCurrent());
      else if(changed){setConsultation(null);setTossRecovery('none');}
      const readRevision=tossRevision.current;
      return ()=>{
        cancelled=true;
        if(cid&&tossRevision.current===readRevision){tossRevision.current++;busyRef.current=false;}
      };
    }
    const linked = new URLSearchParams(window.location.search).get("cid");
    if (linked) setViewedRecord(linked);
    (async () => {
      try {
        const response = await authFetch("/api/ziwei-ai/result");
        const data = await response.json().catch(() => ({}));
        if (cancelled || !isCurrent()) return;
        if (!response.ok) { if (linked) setLookupFailed(true); return; }
        if (Array.isArray(data.consultations)) setRecentList(data.consultations);
        const id = new URLSearchParams(window.location.search).get("cid") || data.pendingSessionId;
        if (id) await resumeSavedConsultation(id);
      } catch {
        if (!cancelled && isCurrent() && linked) setLookupFailed(true);
      } finally {
        if (!cancelled && isCurrent()) setCheckingHistory(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeEpoch, captureOwner]);
  async function loadRecentConsultation(id: string) { await resumeSavedConsultation(id); }

  const busy = phase === "checking" || phase === "payment" || phase === "reading";
  const viewingOrder = paymentSurface !== "toss" && Boolean(viewedRecord || consultation || retryHold);
  const summary = consultation?.summaryCards || {};
  const palaces = consultation?.ziweiChart?.palaces || [];
  const fourTransformations = consultation?.ziweiChart?.fourTransformations || {};
  const lifeBranch = (String(consultation?.ziweiChart?.lifePalace || summary.lifePalace || "").match(BRANCH_RE) || [])[0];
  const bodyBranch = (String(consultation?.ziweiChart?.bodyPalace || summary.bodyPalace || "").match(BRANCH_RE) || [])[0];
  const assistantMessages = useMemo(() => consultation?.messages?.filter((message) => message.role === "assistant") || [], [consultation?.messages]);
  const structuredResult = useMemo(() => {
    for (const message of assistantMessages) {
      const parsed = parseStructuredZiweiResult(message.content);
      if (parsed) return parsed;
    }
    return null;
  }, [assistantMessages]);
  const structuredScores = asRecord(structuredResult?.meta?.scores);
  const currentLoadingStage = phase === "payment" ? 1 : phase === "reading" ? 4 : 0;
  // 판 2 상담은 본성·공감 장부터 차례·장 번호·부 이름·무성 표시를 단다. 판 1은 예전 화면 그대로다.
  const planV2 = isZiweiAiPlanV2(consultation);
  const assistantSections = useMemo(() => assistantMessages.flatMap((message, messageIndex) => (
    splitAssistantSections(message.content, planV2).map((section, sectionIndex) => ({
      ...section,
      key: `${message.createdAt || messageIndex}-${sectionIndex}`,
    }))
  )), [assistantMessages, planV2]);
  const readingSections = assistantSections.filter(section => !section.isGuide);
  const isLoadingConsultation = !consultation && (phase === "checking" || phase === "payment" || phase === "reading");
  // 무성 — 본문·워커 요청이 한국어 고정이라 대사도 ko. enabled 를 끄면 기존 12궁 헤더·시길만 남는다.
  // 깃털은 시간이 아니라 실제 단계를 따른다: 확인·결제 중 먹색 → 생성 중 잿빛 → 완성 금빛.
  const musungOn = isExpertCharacterEnabled("musung");
  const musungHero = { ...getExpertCharacter("musung").hero, src: introductionArt["ziwei-ai"].cardImage.replace("-320", "-960"), alt: introductionArt["ziwei-ai"].alt };
  const musungGreet = getExpertLine("musung", "hero");
  const musungLoading = getExpertLine("musung", phase === "reading" ? "loading.stream" : "loading.request");
  const musungEmpty = getExpertLine("musung", "empty");
  const musungError = getExpertLine("musung", "error");
  const musungCompleted = consultation?.status === "completed";
  const musungCover = getExpertLine("musung", musungCompleted ? "result.open" : "loading.stream");
  const musungClose = getExpertLine("musung", "result.close");

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    if(paymentSurface === "toss" && tossRecovery !== "none")return;
    formTouchedRef.current = true;
    const ownBirthEdited = key === "birthDate" || key === "birthTime" || key === "calendarType" || key === "isLeapMonth";
    setForm((current) => ({ ...current, ...(ownBirthEdited ? { birthPlace: null } : {}), [key]: value }));
    if (!busyRef.current) {
      idempotencyRef.current = "";
      setConsultation(null);
      setBasis(null);
      setError("");
      setNotice("");
      setPhase("idle");
    }
  }

  async function generateConsultation(idempotencyKey: string, payload: ReturnType<typeof buildConsultationPayload>, extra: Record<string, unknown>) {
    const isCurrent = captureOwner();
    setPhase("reading"); setNotice("명궁과 신궁의 흐름을 맞춰보는 중..."); setRetryHold(null); releasePaidFeatureGate(idempotencyKey);
    const { status, data } = await postJson<ApiResult>("/api/ziwei-ai/generate", { ...payload, ...extra, idempotencyKey }, idempotencyKey);
    if (!isCurrent()) return false;
    if (data.consultation) { setConsultation(data.consultation); rememberConsultationUrl(data.consultation.id); }
    if (status === 200 && data.ok && data.consultation?.status === "completed") { setPhase("ready"); setNotice(""); return true; }
    const resumeId = data.sessionId || (data.retryable ? data.resultId : "");
    if ((status === 202 || (status === 503 && data.retryable)) && resumeId) {
      rememberConsultationUrl(resumeId);
      let held: ExpertRetryHold | null = null;
      const resolved = await pollZiweiResult(resumeId, isCurrent, partial => { if (isCurrent()) setConsultation(partial); }).catch(async (failure) => {
        held = await heldRetryFor(resumeId);
        if (!held) throw failure;
        return { ok: false } as ApiResult;
      });
      if (!isCurrent()) return false;
      if (held) { showHeldRetry(held); return false; }
      if (resolved.consultation) setConsultation(resolved.consultation);
      setPhase("ready"); setNotice("");
      return resolved.consultation?.status === "completed";
    }
    // 2026-11-20 R10: 웹 결제 건 생성 실패를 서버가 무료 다시 시도로 보류했다(환불 전).
    const hold = paymentSurface === "toss" ? null : expertRetryHoldOf(data);
    if (hold) { showHeldRetry(hold); return false; }
    throw new Error(mapError(data, status));
  }

  // 모바일 PortOne 리다이렉트로 handleSubmit 의 await 가 죽은 뒤, 복귀한 새 문서에서 생성을 이어받는다.
  // 🔴 게이트를 다시 타지 않고 게이트 없는 코어(generateConsultation)를 원래 idempotencyKey 로 부른다.
  const buildResume = usePaidResume(paymentSurface === "toss" ? "" : FEATURE_KEY, async (args, grant) => {
    const idempotencyKey = typeof args.idempotencyKey === "string" ? args.idempotencyKey : "";
    const payload = unpackPaidResumeArg<ReturnType<typeof buildConsultationPayload>>(args.payload);
    if (!idempotencyKey || !payload) return false;
    busyRef.current = true;
    idempotencyRef.current = idempotencyKey;
    setError("");
    try {
      return await generateConsultation(idempotencyKey, payload, extractPayment(grant?.payload, idempotencyKey));
    } catch (caught) {
      setError(caught instanceof TypeError ? ERROR_TEXT.NETWORK_ERROR : caught instanceof Error ? caught.message : ERROR_TEXT.SERVER_ERROR);
      setNotice("");
      setPhase("idle");
      return false;
    } finally {
      busyRef.current = false;
    }
  });

  async function handleTossSubmit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busyRef.current||tossRecovery!=='none')return;
    const validation=validateForm(form);
    if(validation){setError(tossJapanese?.invalid || validation);return;}
    const owner=captureOwner(),revision=++tossSubmitRevision.current,isCurrent=()=>owner()&&revision===tossSubmitRevision.current;
    const idempotencyKey=idempotencyRef.current||createIdempotencyKey();idempotencyRef.current=idempotencyKey;
    const payload=buildConsultationPayload(form,idempotencyKey);
    busyRef.current=true;setPhase('checking');setError('');setNotice(tossCopy.saleChecking);
    let gateStarted=false;
    try{
      gateStarted=true;
      const gate=await runBillingCoinGate({featureKey:FEATURE_KEY,requestId:idempotencyKey,resume:buildResume({idempotencyKey,payload:packPaidResumeArg(payload)})});
      if(!isCurrent())return;
      if(!isPaymentGranted(gate))throw new Error(String(gate.error?.code||'PURCHASE_FAILED'));
      setPhase('reading');setNotice('');
      const response=await authFetch('/api/ziwei-ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},{retryOn401:false});
      const data=await readTossZiweiResponse(response);
      if(!isCurrent())return;
      if(data.consultation){setConsultation(data.consultation);rememberConsultationUrl(data.consultation.id);tossViewedId.current=data.consultation.id;}
      if(response.status===200&&data.consultation?.status==='completed'){setTossRecovery('allowed');setPhase('ready');return;}
      const id=data.sessionId||data.resultId;
      if(!id)throw new Error('RESULT_UNAVAILABLE');
      rememberConsultationUrl(id);setTossRecovery('allowed');
      tossViewedId.current=id;
      const result=await pollTossZiweiResult(id,isCurrent,()=>setTossRecovery('allowed'),value=>{if(isCurrent())setConsultation(value);});
      if(!isCurrent())return;
      if(result.consultation)setConsultation(result.consultation);
      setPhase(result.consultation?.status==='completed'?'ready':'idle');
    }catch(caught){
      if(isCurrent()){const code=tossZiweiFailure(caught);setConsultation(null);setNotice('');if(gateStarted)setTossRecovery(['ACCESS_DENIED','ORDER_OWNERSHIP_MISMATCH','LOGIN_REQUIRED','SESSION_EXPIRED','ORDER_REFUNDED'].includes(code)?'denied':'error');showTossError(code);setPhase('idle');}
    }finally{if(isCurrent())busyRef.current=false;}
  }
  async function retryTossZiwei(){
    if(paymentSurface !== 'toss'||tossRecovery!=='allowed'||busyRef.current)return;
    const id=new URLSearchParams(window.location.search).get('cid');if(!id)return;
    const owner=captureOwner(),revision=++tossRevision.current,isCurrent=()=>owner()&&revision===tossRevision.current;
    busyRef.current=true;setPhase('reading');setError('');
    try{
      const response=await authFetch('/api/ziwei-ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({resumeSessionId:id})},{retryOn401:false});
      const data=await readTossZiweiResponse(response);
      if(!isCurrent())return;
      if(data.consultation?.status==='completed'){setConsultation(data.consultation);setPhase('ready');return;}
      busyRef.current=false;await resumeTossConsultation(id,owner);
    }catch(caught){if(isCurrent()){const code=tossZiweiFailure(caught);setConsultation(null);setTossRecovery(['ACCESS_DENIED','ORDER_OWNERSHIP_MISMATCH','ORDER_REFUNDED','PAYMENT_REVOKED','LOGIN_REQUIRED','SESSION_EXPIRED','RESULT_NOT_FOUND'].includes(code)?'denied':'error');showTossError(code);setPhase('idle');}}
    finally{if(isCurrent())busyRef.current=false;}
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (consultation?.id && consultation.status !== "completed") { await resumeSavedConsultation(consultation.id); return; }
    if (busyRef.current) return;
    busyRef.current = true;
    const idempotencyKey = idempotencyRef.current || createIdempotencyKey();
    idempotencyRef.current = idempotencyKey;
    setError("");
    setNotice("별궁을 열기 위한 정보를 확인하고 있습니다");
    setPhase("checking");
    let gateStarted = false;

    const previewState = readDevPreviewState();
    if (previewState) {
      setPhase("reading");
      const preview = buildZiweiPreviewPayload(previewState);
      if (preview.ok) {
        setConsultation(preview.consultation as Consultation);
        rememberConsultationUrl(preview.consultation.id);
        setPhase("ready");
        setNotice("");
      } else {
        setError(ERROR_TEXT[preview.reason] || ERROR_TEXT.LLM_ERROR);
        setPhase("idle");
      }
      busyRef.current = false;
      return;
    }

    try {
      const validationMessage = validateForm(form);
      if (validationMessage) {
        throw new Error(validationMessage);
      }
      const payload = buildConsultationPayload(form, idempotencyKey);
      // The basis must read the durable preparation used by generation.
      beginPaidFeatureGateCheck({
        featureKey: FEATURE_KEY,
        requestId: idempotencyKey,
        title: "이용권 확인",
        reason: "자미두수 전문가 상담",
        paymentMode: "MEMBERSHIP_PASS",
      });
      // 이용권 판정(unlock-status)을 아래 prepare 왕복과 겹쳐 돌린다 — 결제 게이트가 같은 키로 재사용해 직렬 왕복이 1회 준다.
      void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey));
      gateStarted = true;
      // 확인 완료 후 다음 화면(생성 로딩)이 실제로 뜰 때까지 게이트 오버레이를 유지해 "확인 중 → 공백"을 막는다.
      // release는 generateConsultation의 setPhase("reading")에서 호출한다(안전장치 상한 8초).
      holdPaidFeatureGateOpen({ requestId: idempotencyKey, maxMs: 8000 });
      // 이용권 확인 앞단의 일시적 DB 장애(503 DB_DEGRADED 등)는 재시도로 흡수한다 — 하드 "이용권 확인 실패"로 굳지 않게.
      const { status, data } = await runAccessCheckWithTransientRetry(
        () => postJson<ApiResult>("/api/ziwei-ai/prepare", payload, idempotencyKey),
        { onRetry: () => setNotice("연결이 잠시 불안정해요. 이용권을 다시 확인하는 중입니다.") },
      );
      if (data.calculationReady !== true) throw new Error(mapError(data, status));
      if (data.ok || data.reason === "PAYMENT_REQUIRED") void fetchAnalysisBasis("/api/ziwei-ai/basis", payload).then(setBasis);
      if (data.ok) {
        completePaidFeatureGateCheck({
          featureKey: FEATURE_KEY,
          requestId: idempotencyKey,
          title: "이용권 확인 완료",
          reason: "자미두수 전문가 상담",
          paymentMode: "MEMBERSHIP_PASS",
          message: "이용권 확인이 끝났습니다. 별궁의 흐름을 읽고 있습니다.",
        });
        await generateConsultation(idempotencyKey, payload, { accessToken: data.accessToken, accessType: data.accessType });
        return;
      }
      if (data.reason === "LOGIN_REQUIRED" || status === 401) throw new Error(ERROR_TEXT.LOGIN_REQUIRED);
      if (data.reason === "INVALID_INPUT") throw new Error(mapError(data, status));
      // 재시도를 소진하고도 일시적 장애가 지속되면, dead-end 대신 결제창(단건+월정석)을 연다(요구사항: 이용권 확인
      // 실패 시 무조건 결제창). runBillingCoinGate가 billing.js coin-gate로 pass를 재검사(W2 재시도 포함)해 보유자면
      // 무료 통과, 미커버/장애 지속이면 결제창을 연다. degrade면 paymentPayload가 없어도 buildBillingGateInput의
      // FEATURE_COST 기본값으로 게이트를 구성한다.
      const passGateDegraded = isRetriableResultPollFailure(status, data);
      if (!passGateDegraded && data.reason !== "PAYMENT_REQUIRED") throw new Error(mapError(data, status));

      setPhase("payment");
      setNotice("결제창을 확인해 주세요");
      const gate = await runBillingCoinGate({
        ...buildBillingGateInput(asRecord((data as { paymentPayload?: unknown }).paymentPayload), idempotencyKey),
        resume: buildResume({ idempotencyKey, payload: packPaidResumeArg(payload) }),
      });

      if (!isPaymentGranted(gate)) {
        const code = String(gate.error?.code || "").toUpperCase();
        if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(ERROR_TEXT.LOGIN_REQUIRED);
        if (code === "PAYMENT_CANCELLED") throw new Error(ERROR_TEXT.PAYMENT_CANCELLED);
        if (code === "PAYMENT_REQUIRED" || gate.status === 402) throw new Error(ERROR_TEXT.PAYMENT_VERIFY_FAILED);
        throw new Error(gate.error?.message || ERROR_TEXT.SERVER_ERROR);
      }

      await generateConsultation(idempotencyKey, payload, extractPayment(gate, idempotencyKey));
    } catch (caught) {
      const message = caught instanceof TypeError ? ERROR_TEXT.NETWORK_ERROR : caught instanceof Error ? caught.message : ERROR_TEXT.SERVER_ERROR;
      const paymentCancelled = message === ERROR_TEXT.PAYMENT_CANCELLED;
      // 일시적 접속 장애는 이용권 결함이 아니므로 "이용권 확인 실패"로 표기하지 않는다.
      const isTransient = message === ERROR_TEXT.TEMPORARY_UNAVAILABLE || message === ERROR_TEXT.NETWORK_ERROR;
      setError(message);
      if (gateStarted) {
        failPaidFeatureGateCheck({
          featureKey: FEATURE_KEY,
          requestId: idempotencyKey,
          title: isTransient ? "잠시 후 다시 시도" : "이용권 확인 실패",
          reason: "자미두수 전문가 상담",
          paymentMode: "MEMBERSHIP_PASS",
          message,
          cancelled: paymentCancelled,
        });
      }
      setNotice("");
      setPhase("idle");
    } finally {
      busyRef.current = false;
    }
  }

  async function handlePdfDownload() {
    const element = resultRef.current;
    if (!element || pdfLoading || consultation?.status !== "completed") return;
    setPdfLoading(true);
    setError("");
    try {
      const userName = safePdfName(consultation?.birthInfo?.name || form.name || "자미두수");
      const date = new Date().toLocaleDateString(INTL_LOCALE_BY_LOADING_LOCALE[getCurrentLoadingLocale()]).replace(/\./g, "").replace(/\s/g, "");
      // 받은 상담 전체를 글자로 조판한다. 글꼴을 못 실을 때만 화면 캡처로 되돌아간다.
      const [{ exportConsultationBookPdf }, { PdfFontError }] = await Promise.all([
        import("@/lib/pdf/export-consultation-book-pdf"),
        import("@/lib/pdf/typeset-writer"),
      ]);
      const chapters = buildZiweiAiPdfChapters({ ...consultation, messages: consultation?.messages || [] });
      if (chapters.length) {
        try {
          await exportConsultationBookPdf({
            title: `${userName}님의 자미두수 상담`,
            productLabel: "자미두수 상담",
            byline: ZIWEI_AI_SPEAKER,
            coverTheme: "ziwei",
            date: new Date().toISOString().slice(0, 10),
            fileName: `자미두수_AI_상담_${userName}_${date}.pdf`,
            chapters,
          });
          return;
        } catch (cause) {
          if (!(cause instanceof PdfFontError)) throw cause;
        }
      }
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await withOpenResultReferences(element, () => exportResultPdf({
        captureTargets: [".resultDocument [data-ziwei-pdf-section]"],
        prepareCapture: normalizeCaptureColors,
        fileName: `자미두수_AI_상담_${userName}_${date}.pdf`,
        backgroundColor: "#060712",
        cover: {
          theme: "ziwei",
          title: `${userName}님의 자미두수 상담`,
          subtitle: musungOn ? getExpertLine("musung", "pdf.byline").text : undefined,
          name: userName,
          date: new Date().toISOString().slice(0, 10),
        },
      }));
    } catch {
      setError("PDF 저장 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <main className="ziweiAiShell" lang={paymentSurface === "toss" ? tossLocale : undefined} style={paymentSurface === "toss" ? {paddingBottom:"var(--toss-service-bottom, 0px)"} : undefined}>
      <section className={`ziweiHero${musungOn ? " isMusung" : ""}`}>
        {/* 입장 영상은 히어로 아트 자리에 한 편만. 토스 일본어판은 인사 무대가 없던 그대로 정지 키아트를 쓴다. */}
        {musungOn && !tossJapanese ? (
          <div className="musungHeroFilm">
            <MasterRoomScene master="musung" shot="intro" />
          </div>
        ) : musungOn ? (
          <div className="musungHeroArt">
            <picture>
              <source srcSet={[320, 480, 640, 960].map(width => `${introductionArt["ziwei-ai"].cardImage.replace("-320", `-${width}`)} ${width}w`).join(", ")} sizes="(min-width: 1400px) 1316px, 100vw" />
              <Image src={musungHero.src} alt={tossJapanese?.title || musungHero.alt} fill unoptimized loading="eager" fetchPriority="high" sizes="(min-width: 1400px) 1316px, 100vw" />
            </picture>
          </div>
        ) : (
          <div className="heroConstellation" aria-hidden="true">
            <span className="heroOrbit heroOrbit--outer" />
            <span className="heroOrbit heroOrbit--middle" />
            <span className="heroOrbit heroOrbit--inner" />
            {Array.from({ length: 12 }).map((_, index) => <i key={index} style={{ "--angle": `${index * 30}deg` } as CSSProperties} />)}
            <b>命</b>
          </div>
        )}
        <div className="heroBackdropText" aria-hidden="true">紫微斗數</div>
        <div className="heroCopy">
          <p className="eyebrow"><Stars size={16} /> {tossJapanese?.eyebrow || (musungOn ? `${getExpertCharacterName("musung")} · ${getExpertCharacterTitle("musung")}` : "紫微斗數 · 별궁 상담")}</p>
          <h2>{tossJapanese?.title || '자미두수 상담'}</h2>
          <p>{tossJapanese?.subtitle || '명궁과 12궁의 별 흐름을 따라 지금 가장 궁금한 질문을 차분히 풀어드립니다.'}</p>
        </div>
        {/* heroCopy 밖에 둔다 — 안에 두면 .heroCopy p:last-child 가 대사창 글자를 덮는다. */}
        {!tossJapanese && <ExpertCharacterStage character="musung" mood={musungGreet.mood} line={musungGreet.text} placement="inline" className="musungHeroStage" />}
        <div className="heroSeparator" aria-hidden="true" />
      </section>

      {!consultation && paymentSurface !== "toss" && copy === ZIWEI_AI_COPY.ko && <div className="craftedGuide"><CraftedProductDisclosure featureKey="ziwei-ai-consultation" /></div>}
      <section className="workspace">
        <ExpertValueCards theme={musungOn ? "musung" : "ziwei"} ariaLabel={tossJapanese ? tossCopy.sectionLabel : undefined} points={tossJapanese ? tossJapanese.cards.map(card=>({...card})) : [musungOn ? { title: "막힌 별부터 판결", description: "명반에서 화기(化忌)가 걸린 궁을 먼저 짚고, 그 자리를 화록(化祿)으로 돌릴 구체적인 행동을 처방합니다." } : { title: "명궁의 기질", description: "명궁과 주요 별이 보여주는 기본 반응과 선택 습관을 살핍니다." }, { title: "12궁의 무대", description: "일·돈·관계처럼 지금 질문이 놓인 삶의 영역을 나눠 읽습니다." }, { title: "별의 전환점", description: "현재 흐름에서 서두를 때와 정리할 때를 현실적인 언어로 짚습니다." }]} />
        {paymentSurface === "toss" && <p>{tossCopy.ai}</p>}
        {tossJapanese && <p>{tossJapanese.resultLanguage}</p>}
        {clientReady && (<form data-moonlit-form="" ref={focusStoryStart} id="ziwei-consultation-form" className="consultForm" onSubmit={event=>{if(price.confirm(event))void (paymentSurface === "toss" ? handleTossSubmit(event) : handleSubmit(event));}}>
          {viewingOrder ? (
            <ExistingOrder completed={consultation?.status === "completed"} writing={!!consultation && busy}
              resultId="ziwei-saved-result" needsAttention={Boolean(error || retryHold || lookupFailed)}
              onRefresh={viewedRecord && !busy && !retryHold && (error || lookupFailed) ? () => void resumeSavedConsultation(viewedRecord) : undefined} />
          ) : <>
          <MasterInputGuide service="ziwei"/>
          <div className="formHeader flex-wrap">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Sparkles size={20} />
              <strong>{tossJapanese?.form || '별궁을 열기 위한 정보'}</strong>
            </div>
            {paymentSurface === "toss" ? (tossRecovery === "none" && ProfilePicker && <ProfilePicker onSelect={loadFormFromProfileCard} />) : <SavedBirthProfilePicker onSelect={loadFormFromProfileCard} />}
          </div>
          {form.birthTimeUnknown && !(consultation?.id && consultation.status !== "completed")
            ? <ZiweiBirthTimeRequired onUnknownCleared={busy ? undefined : () => update("birthTimeUnknown", false)} />
            : <ZiweiBirthTimeStatement />}

          <label>
            <span>{tossJapanese?.name || '이름 또는 닉네임'}</span>
            <input value={form.name} onChange={(event) => update("name", event.target.value)} maxLength={80} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")} />
          </label>

          <div className="fieldRow">
            <label>
              <span>{tossJapanese?.gender || '성별'}</span>
              <select value={form.gender} onChange={(event) => update("gender", event.target.value as Gender)} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")}>
                <option value="">{tossJapanese?.select || '선택'}</option>
                <option value="female">{tossJapanese?.female || '여성'}</option>
                <option value="male">{tossJapanese?.male || '남성'}</option>
                <option value="unknown">{tossJapanese?.private || '비공개'}</option>
              </select>
            </label>
            <label>
              <span>{tossJapanese?.birthDate || '생년월일'}</span>
              <input {...birthDateTextInputProps(form.birthDate, (nextBirthDate) => update("birthDate", nextBirthDate))} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")} />
            </label>
          </div>

          <div className="fieldRow">
            <label>
              <span>{tossJapanese?.birthTime || '출생시간'}</span>
              <BirthTimeInput aria-label={tossJapanese?.birthTime} value={form.birthTime} onChange={(event) => update("birthTime", event.target.value)} disabled={busy || form.birthTimeUnknown || (paymentSurface === "toss" && tossRecovery !== "none")} />
            </label>
            <label>
              <span>{tossJapanese?.calendar || '양력/음력'}</span>
              <select value={form.calendarType} onChange={(event) => update("calendarType", event.target.value as CalendarType)} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")}>
                <option value="solar">{tossJapanese?.solar || '양력'}</option>
                <option value="lunar">{tossJapanese?.lunar || '음력'}</option>
              </select>
            </label>
          </div>

          <div className="toggles">
            {form.calendarType === "lunar" && (
              <label className="check">
                <input type="checkbox" checked={form.isLeapMonth} onChange={(event) => update("isLeapMonth", event.target.checked)} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")} />
                <span>{tossJapanese?.leap || '윤달'}</span>
              </label>
            )}
          </div>
          <label>
            <span>{tossJapanese?.topic || '상담 주제'}</span>
            <select value={form.focusArea} onChange={(event) => update("focusArea", event.target.value as FocusArea)} disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")}>
              {FOCUS_OPTIONS.map((topic,index) => <option key={topic.value} value={topic.value}>{tossJapanese?.topics[index] || topic.label}</option>)}
            </select>
          </label>

          <label>
            <span>{tossJapanese?.question || '별궁에 묻고 싶은 질문'}</span>
            <textarea
              value={form.question}
              onChange={(event) => update("question", event.target.value)}
              maxLength={1200}
              rows={5}
              disabled={busy || (paymentSurface === "toss" && tossRecovery !== "none")}
              placeholder={tossJapanese?.placeholder || '지금 마음에 가장 크게 떠오르는 고민을 적어 주세요.'}
            />
          </label>

          {checkingHistory ? <p role="status">지난 상담을 확인하고 있어요.</p> : <>
          <div className="flex items-center justify-end">
            {paymentSurface === "toss" ? (TossPrice && <TossPrice featureKey="ziwei-ai-consultation" onPrice={price.onPrice}/>) : copy === ZIWEI_AI_COPY.ko ? (
              <PurchaseSummary compact featureKey={FEATURE_KEY} service="자미두수 상담" readers={["무성"]}
                before={[{ label: "상담 대상", value: birthSummary(form) }]} receives={["열두 궁에 나타난 성향과 일·재물·인연의 흐름"]} />
            ) : <PriceBadge featureKey="ziwei-ai-consultation" prefix="상담 이용 가격 " />}
          </div>
          <button className="primaryBtn" type="submit" disabled={busy || !price.canStart || (form.birthTimeUnknown && !(consultation?.id && consultation.status !== "completed")) || (paymentSurface === "toss" && tossRecovery !== "none")}>
            {busy ? <Loader2 className="spin" size={18} /> : <WalletCards size={18} />}
            {busy ? (tossJapanese?.busy || '명반의 별을 읽는 중...') : (tossJapanese?.submit || '별궁 상담 받기')}
          </button>
          </>}
          </>}

          {notice && <p className="notice"><Moon size={16} />{notice}</p>}
          {/* 캐릭터 한 줄은 사실 문구 앞에만 둔다 — 결제·재시도 안내는 그대로. */}
          {error && <ExpertCharacterStage character="musung" mood={musungError.mood} line={musungError.text} placement="inline" />}
          {error && <p className="error" role="alert">{error}</p>}
          {paymentSurface !== "toss" && !viewingOrder && error === ERROR_TEXT.LOGIN_REQUIRED &&
            <InputLogin featureKey={FEATURE_KEY} value={form} />}
          {retryHold && paymentSurface !== "toss" && (
            <ExpertRetryPanel
              apiBase="/api/ziwei-ai"
              hold={retryHold}
              onRetried={() => { setRetryHold(null); setResumeEpoch(value => value + 1); }}
              className="ziweiRetryPanel"
              primaryClassName="primaryBtn ziweiRetryAction"
              secondaryClassName="ziweiRetryAction ziweiRetrySecondary"
            />
          )}
          {paymentSurface === "toss" && !consultation && tossRecovery === 'allowed' && <button type="button" style={{minHeight:44}} disabled={busy} onClick={()=>void retryTossZiwei()}>{tossCopy.resume}</button>}
          {paymentSurface === "toss" && error && tossLastError.current?.code === 'LOGIN_REQUIRED' && <a href={'/login/?next='+encodeURIComponent('/ziwei-ai/'+(typeof window !== 'undefined'?window.location.search:''))}>{tossCopy.loginLink}</a>}
          {paymentSurface === "toss" && error && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('cid') && <button type="button" style={{minHeight:44}} disabled={busy} onClick={()=>setResumeEpoch(value=>value+1)}>{tossCopy.retryAuthority}</button>}
          {paymentSurface === "toss" && error && !new URLSearchParams(typeof window !== 'undefined'?window.location.search:'').get('cid') && <a href="/records/">{tossJapanese?.records || '기록 보관함 확인하기'}</a>}
        </form>)}
        {clientReady && !viewingOrder && (<ExpertStickyCta theme={musungOn ? "musung" : "ziwei"} targetId={consultation ? "ziwei-saved-result" : "ziwei-consultation-form"} label={consultation ? (tossJapanese?.saved || '저장된 상담 읽기') : (tossJapanese?.open || '별궁 상담 열기')} price={paymentSurface === "toss" ? null : <PriceBadge featureKey="ziwei-ai-consultation" prefix="상담 이용 가격 " />} />)}

        <div className="resultPane" id="ziwei-saved-result">
          {paymentSurface === "toss" && consultation?.status === 'completed' && <button type="button" style={{minHeight:44}} onClick={()=>{const url=new URL(window.location.href);url.searchParams.delete('cid');url.searchParams.delete('orderId');window.history.replaceState(null,'',url.toString());tossViewedId.current='';tossRevision.current++;idempotencyRef.current='';setConsultation(null);setTossRecovery('none');setPhase('idle');}}>{tossJapanese?.again || '다시 상담하기'}</button>}
          {isLoadingConsultation ? (
            <div className="loadingState">
              {musungOn && !tossJapanese ? (
                <ExpertCharacterStage
                  character="musung"
                  mood={musungLoading.mood}
                  line={musungLoading.text}
                  placement="loading"
                  spriteOverride={MUSUNG_FEATHER_STAGES[phase === "reading" ? 1 : 0]}
                  spriteAspect={MUSUNG_FEATHER_ASPECT}
                />
              ) : (
                <div className="palaceSigil isSpinning" aria-hidden="true">
                  {Array.from({ length: 12 }).map((_, index) => <span key={index} />)}
                </div>
              )}
              {/* 12궁 시길은 그대로 두고, 안쪽 문구만 실제 계산값으로 바꾼다.
                  근거가 아직 없거나 조회에 실패하면 기존 단계 문구로 되돌아간다. */}
              <AnalysisBasisLoading
                basis={basis}
                fallbackLabel={tossJapanese?.busy || LOADING_STAGES[currentLoadingStage].label}
                fallbackDetail={tossJapanese?.resultLanguage || LOADING_STAGES[currentLoadingStage].sub}
              />
            </div>
          ) : !consultation ? (
            <div className="emptyState">
              <div className="zwvPreviewBoard" aria-hidden="true">
                {PREVIEW_PALACES.map((name, index) => (
                  <i key={name} className={index === 0 ? "isLife" : ""}>
                    <b>{tossJapanese?.palaces[index] || name}</b>
                    <span>{index === 0 ? "★" : index % 3 === 0 ? "✦" : "·"}</span>
                  </i>
                ))}
              </div>
              <strong>{tossJapanese?.emptyTitle || '별궁을 펼칠 준비가 되어 있습니다'}</strong>
              <span>{tossJapanese?.emptyText || '상담이 시작되면 이 자리에 당신의 12궁 명반과 주성이 놓입니다.'}</span>
              {!tossJapanese && <ExpertCharacterStage character="musung" mood={musungEmpty.mood} line={musungEmpty.text} placement="inline" className="musungEmptyStage" />}
              {recentList.length > 0 && (
                <div className="zwvRecentList" aria-label={copy.recentListAria}>
                  <strong>지난 별궁 기록 다시 보기</strong>
                  {recentList.slice(0, 5).map((item) => (
                    <button key={item.id} type="button" onClick={() => void loadRecentConsultation(item.id)} disabled={busy}>
                      <span>{item.topic || "자미두수 상담"}{item.name ? ` · ${item.name}` : ""}</span>
                      <small>{item.chartSummary?.slice(0, 60) || item.lifePalace || ""}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {consultation.status !== "completed" && <div role="status" className="notice">저장된 {consultation.completedGroups?.length || 0}/6 묶음부터 읽어 보세요. <button type="button" disabled={busy || (paymentSurface === "toss" && tossRecovery !== "allowed")} onClick={() => void (paymentSurface === "toss" ? resumeTossConsultation(consultation.id) : resumeSavedConsultation(consultation.id))}>이어서 생성하기</button></div>}
              <div className="resultToolbar" data-ziwei-pdf-download="complete-result-v20260630">
                <div>
                  <span>{consultation.status === "completed" ? "완성 상담" : "상담 생성 중"}</span>
                  <strong>{consultation.status === "completed" ? "별궁 기록이 완성되었습니다" : "저장된 챕터부터 확인하세요"}</strong>
                </div>
                <button type="button" onClick={() => void handlePdfDownload()} disabled={pdfLoading || consultation?.status !== "completed"}>
                  {pdfLoading ? <Loader2 className="spin" size={17} /> : <Download size={17} />}
                  {pdfLoading ? "저장 중" : "PDF 다운로드"}
                </button>
              </div>

              {hasZiweiBirthTimeNotice(consultation.birthTimeNotice) && <ZiweiBirthTimeStatement className="zwBirthTimeHead" />}
              <div ref={resultRef} className="resultDocument" data-ziwei-complete-result="ziwei-ai-complete-result-v20260630">
                <section className="resultCover" data-ziwei-pdf-section>
                  <span>紫微斗數</span>
                  <h2>자미두수 별궁 상담</h2>
                  <p>{consultation.birthInfo?.name || form.name || "당신"} · {consultation.birthInfo?.birthDate || form.birthDate || "생년월일"} · {consultation.topic || FOCUS_TOPIC[form.focusArea]}</p>
                  <ExpertCharacterStage
                    character="musung"
                    mood={musungCover.mood}
                    line={musungCover.text}
                    placement="result"
                    spriteOverride={MUSUNG_FEATHER_STAGES[musungCompleted ? 2 : 1]}
                    spriteAspect={MUSUNG_FEATHER_ASPECT}
                    className="musungCoverStage"
                  />
                </section>
                {musungCompleted && <MasterKeyCut master="musung" tone="night" locale={getCurrentLoadingLocale()} />}

                {planV2 && readingSections.length > 1 && (
                  <nav className="zwToc" aria-label="상담 차례">
                    <p className="zwTocHead">차례 · {ZIWEI_AI_SPEAKER}</p>
                    <ol>
                      {readingSections.map((section, sectionIndex) => (
                        <li key={section.key}><a href={`#zw-ch-${sectionIndex + 1}`}><span>{sectionIndex + 1}</span>{section.title}</a></li>
                      ))}
                    </ol>
                  </nav>
                )}
                <div className="chatList" data-ziwei-customer-reading>
                  {readingSections.map((section, sectionIndex) => (
                    <article className="chatCard" key={section.key} data-ziwei-pdf-section id={planV2 ? `zw-ch-${sectionIndex + 1}` : undefined}>
                      {planV2 && (
                        <p className="zwChapterKicker">
                          <span>{sectionIndex + 1}장{section.kicker ? ` · ${section.kicker}` : ""}</span>
                          <span className="zwSpeakerChip">{ZIWEI_AI_SPEAKER}</span>
                        </p>
                      )}
                      <div className="chatCardTitle">
                        <b>{section.glyph || "星"}</b>
                        <h3>{section.title}</h3>
                      </div>
                      <ConsultationReading kind="ziwei" value={section.body} index={sectionIndex} />
                    </article>
                  ))}
                </div>
                {/* PDF 섹션이 아니다 — PDF 서명은 표지 부제가 맡는다. */}
                {musungCompleted && <ExpertCharacterStage character="musung" mood={musungClose.mood} line={musungClose.text} placement="result" className="musungClose" />}

                <details className="resultDetails" data-ziwei-chart-details>
                  <summary>{resultCopy.chartDetails}</summary>
                  <div className="resultDetailsBody">
                    {assistantSections.filter(section => section.isGuide).map((section, sectionIndex) => (
                      <article className="chatCard" key={section.key} data-ziwei-pdf-section>
                        <h3>{section.title}</h3>
                        <ConsultationReading kind="ziwei" value={section.body} index={sectionIndex} />
                      </article>
                    ))}
                <div className="summaryGrid" data-ziwei-pdf-section>
                  <div><span>명궁</span><strong>{summary.lifePalace || consultation.ziweiChart?.lifePalace || "-"}</strong></div>
                  <div><span>신궁</span><strong>{summary.bodyPalace || consultation.ziweiChart?.bodyPalace || "-"}</strong></div>
                  <div><span>핵심 별</span><strong>{(summary.keyStars || []).slice(0, 3).join(" · ") || "-"}</strong></div>
                  <div><span>상담 키워드</span><strong>{(summary.keywords || []).slice(0, 3).join(" · ") || consultation.topic}</strong></div>
                </div>

                <section className="basisPane" data-ziwei-pdf-section>
                  <AnalysisBasisPanel basis={consultation.analysisBasis || basis} />
                </section>

                {Object.keys(structuredScores).length > 0 && (
                  <div className="scoreGrid" data-ziwei-pdf-section>
                    {Object.entries(SCORE_LABELS).map(([key, label]) => {
                      const value = Math.max(0, Math.min(20, toNumber(structuredScores[key], 0)));
                      return (
                        <div key={key} className="scoreItem">
                          <span>{label}</span>
                          <strong>{value}/20</strong>
                          <em style={{ width: `${(value / 20) * 100}%` }} />
                        </div>
                      );
                    })}
                    <div className="overallScore">
                      <span>종합</span>
                      <strong>{Math.max(0, Math.min(100, toNumber(structuredScores.overall, 0)))}/100</strong>
                    </div>
                  </div>
                )}

                {structuredResult?.meta?.dayun && (
                  <section className="dayunBanner" data-ziwei-pdf-section>
                    <span>현재 대운</span>
                    <strong>{structuredResult.meta.dayun.current_palace || "-"} · {structuredResult.meta.dayun.age_range || "-"}</strong>
                    <p>{structuredResult.meta.dayun.theme || "지금의 흐름을 명반 기준으로 살핍니다."}</p>
                  </section>
                )}

                <MajorLuckTimeline chart={consultation.ziweiChart} birthDate={consultation.birthInfo?.birthDate} />

                <section className="chartDataPanel" data-ziwei-pdf-section data-ziwei-chart-data="basic-chart-v20260630">
                  <div className="chartDataHeader">
                    <span>기본 명반 데이터</span>
                    <strong>{consultation.birthInfo?.name || form.name || "당신"} · {consultation.birthInfo?.calendarType === "lunar" ? "음력" : "양력"} {consultation.birthInfo?.birthDate || form.birthDate || "-"}</strong>
                  </div>
                  <div className="chartDataGrid">
                    <div><span>출생시간</span><strong>{consultation.birthInfo?.birthTimeUnknown ? "출생시간 모름" : consultation.birthInfo?.birthTime || form.birthTime || "-"}</strong></div>
                    <div><span>성별</span><strong>{consultation.birthInfo?.gender || form.gender || "-"}</strong></div>
                    <div><span>명궁</span><strong>{summary.lifePalace || consultation.ziweiChart?.lifePalace || "-"}</strong></div>
                    <div><span>신궁</span><strong>{summary.bodyPalace || consultation.ziweiChart?.bodyPalace || "-"}</strong></div>
                    <div><span>화록</span><strong>{formatTransformation(fourTransformations.huaLu)}</strong></div>
                    <div><span>화권</span><strong>{formatTransformation(fourTransformations.huaQuan)}</strong></div>
                    <div><span>화과</span><strong>{formatTransformation(fourTransformations.huaKe)}</strong></div>
                    <div><span>화기</span><strong>{formatTransformation(fourTransformations.huaJi)}</strong></div>
                  </div>
                </section>

                <section className="palaceBoard" data-ziwei-pdf-section>
                  <div className="palaceBoardSky" aria-hidden="true" />
                  <div className="palaceGrid">
                    {palaces.slice(0, 12).map((palace) => {
                      const isLife = Boolean(palace.name?.includes("명궁")) || (Boolean(lifeBranch) && palace.earthlyBranch === lifeBranch);
                      const isBody = Boolean(bodyBranch) && palace.earthlyBranch === bodyBranch;
                      const mainStars = palace.mainStars || [];
                      const badges = palace.transformations || [];
                      const malefic = (palace.maleficStars || []).slice(0, 2);
                      return (
                        <article
                          key={`${palace.name}-${palace.earthlyBranch}`}
                          className={`palaceCard${isLife ? " isLife" : ""}${isBody ? " isBody" : ""}`}
                        >
                          {isLife && <em className="palaceTag" aria-label={copy.lifePalaceTagAria}>命</em>}
                          {isBody && !isLife && <em className="palaceTag isBodyTag" aria-label={copy.bodyPalaceTagAria}>身</em>}
                          <div className="palaceHead">
                            <strong>{palace.name}</strong>
                            <span>{palace.earthlyBranch || ""}</span>
                          </div>
                          <div className="starRow">
                            {mainStars.length
                              ? mainStars.map((star, i) => <span key={i} className="star main">{toText(star)}</span>)
                              : <span className="star empty">주성 없음</span>}
                          </div>
                          {(badges.length > 0 || malefic.length > 0) && (
                            <div className="badgeRow">
                              {badges.map((label, i) => <span key={`h${i}`} className={`hua ${huaClass(label)}`}>{toText(label)}</span>)}
                              {malefic.map((star, i) => <span key={`m${i}`} className="star malefic">{toText(star)}</span>)}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>

                  </div>
                </details>
                {/* 액땜 카드: 저장된 remedyCases 만 그린다(플래그와 무관, 재계산 없음). 없거나 깨지면 카드만 빠지고 칸은 :empty 로 접힌다. 접힌 명반 밖, 캡처 영역 안. */}
                {consultation.remedyCases && typeof consultation.remedyCases === "object" ? <div className="remedySlot" data-ziwei-pdf-section><RemedyCaseCards remedyCases={consultation.remedyCases} narrator="musung" theme="dark" headingLevel={3} /></div> : null}
                <PaidResultImageGuide domain="ziwei" reviewProductId="ziwei" status={consultation.status} content={assistantMessages.map(message=>message.content)} basis={consultation.analysisBasis} toolsLabel={resultCopy.imageTools} />
              </div>
              {consultation.status === "completed" && !busy && <RecommendationResult service="ziwei-ai-consultation" practiceTags={adviceTopics([structuredResult?.sections?.action_plan?.body])}/>}
            </>
          )}
        </div>
      </section>
      {/* 소개용 캐릭터 프로필 — 상담 진행·결과 화면에서는 내린다. */}
      {paymentSurface !== "toss" && musungOn && !consultation && !busy && <MasterProfile profile={masterProfiles.musung} />}

      <style>{ZWV_CSS}</style>
      <style>{`
        /* 한자 폴백을 명시한 본문·제목 스택.
           --font-body 는 "…, system-ui, sans-serif" 로 끝나는데, 그 generic family 가 last-resort 로
           매칭돼 버려서 뒤에 한자 폰트를 더 붙여도 도달하지 못한다. 그래서 변수를 쓰지 않고 여기서 새로 쓴다.
           Pretendard(=CodeDestinyBody)와 세리프 청크(CodeDestinySerifKR)에는 한자 글리프가 없어
           명궁(命宮) 같은 병기가 OS 폰트로 넘어가야 보인다. */
        .ziweiAiShell{--zwv-han:"Apple SD Gothic Neo","Malgun Gothic","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK KR","Noto Sans KR";--zwv-body:"CodeDestinyHan","CodeDestinyBody","Pretendard",var(--zwv-han),system-ui,sans-serif;--zwv-serif:"CodeDestinySerifKR","CodeDestinyHan","Nanum Myeongjo","Noto Serif KR",var(--zwv-han),Georgia,serif;position:relative;min-height:100dvh;overflow:hidden;background:radial-gradient(ellipse at 22% 6%,rgba(116,82,170,.42),transparent 34%),radial-gradient(ellipse at 78% 18%,rgba(212,175,95,.20),transparent 28%),radial-gradient(ellipse at 52% 92%,rgba(83,121,177,.22),transparent 38%),linear-gradient(145deg,#050714 0%,#0d1027 42%,#161033 72%,#060712 100%);color:#f8fafc;padding:22px;font-family:var(--zwv-body)}
        .ziweiAiShell::before{content:"";position:absolute;inset:0;background-image:radial-gradient(circle,rgba(255,255,255,.72) 0 1px,transparent 1.4px),radial-gradient(circle,rgba(250,235,182,.58) 0 1px,transparent 1.2px);background-size:92px 92px,137px 137px;background-position:12px 18px,54px 36px;opacity:.22;pointer-events:none}
        .ziweiAiShell::after{content:"";position:fixed;inset:-15vh -10vw;background:linear-gradient(112deg,transparent 12%,rgba(183,180,232,.10) 36%,rgba(236,204,132,.13) 48%,rgba(130,111,190,.10) 62%,transparent 84%);filter:blur(18px);transform:rotate(-7deg);pointer-events:none}
        .ziweiHero,.workspace,.craftedGuide{position:relative;z-index:1}
        .craftedGuide{max-width:540px;margin:24px auto}
        .ziweiHero{position:relative;min-height:315px;display:flex;align-items:flex-end;overflow:hidden;border:1px solid rgba(226,214,255,.24);border-radius:8px;background:radial-gradient(ellipse at 72% 34%,rgba(245,217,145,.16),transparent 33%),radial-gradient(ellipse at 84% 72%,rgba(143,167,255,.14),transparent 36%),linear-gradient(135deg,#05060d 0%,#111525 52%,#080a14 100%);box-shadow:0 28px 86px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.12)}
        .ziweiHero::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,7,20,.97),rgba(8,9,26,.78) 47%,rgba(8,9,26,.38)),linear-gradient(0deg,rgba(5,7,20,.82),rgba(5,7,20,.18) 55%,rgba(5,7,20,.44));pointer-events:none}
        .ziweiHero::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 16%,rgba(245,217,145,.12) 36%,rgba(224,210,255,.08) 50%,transparent 76%);mix-blend-mode:screen;opacity:.72;pointer-events:none}
        .heroConstellation{position:absolute;right:clamp(18px,6vw,88px);top:50%;z-index:1;width:clamp(246px,40vw,430px);aspect-ratio:1;transform:translateY(-50%);opacity:.84;filter:drop-shadow(0 0 34px rgba(245,217,145,.16))}
        .heroOrbit{position:absolute;inset:0;border-radius:999px;border:1px solid rgba(245,217,145,.25);background:conic-gradient(from 18deg,rgba(245,217,145,.16),transparent 17%,rgba(143,167,255,.14) 36%,transparent 57%,rgba(245,217,145,.11) 77%,transparent)}
        .heroOrbit--middle{inset:16%;border-color:rgba(224,210,255,.18);transform:rotate(18deg)}
        .heroOrbit--inner{inset:32%;border-color:rgba(245,217,145,.18);transform:rotate(-12deg);background:radial-gradient(circle,rgba(245,217,145,.16),transparent 58%)}
        .heroConstellation i{position:absolute;left:50%;top:50%;width:7px;height:7px;border-radius:999px;background:#fff0b8;box-shadow:0 0 16px rgba(245,217,145,.82),0 0 34px rgba(143,167,255,.28);transform:translate(-50%,-50%) rotate(var(--angle)) translateY(clamp(-190px,-18vw,-108px))}
        .heroConstellation b{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:72px;aspect-ratio:1;border:1px solid rgba(245,217,145,.36);border-radius:999px;background:linear-gradient(145deg,rgba(255,240,184,.22),rgba(224,210,255,.08));color:#fff0b8;font-family:var(--font-premium);font-size:34px;font-weight:900;transform:translate(-50%,-50%);box-shadow:0 0 34px rgba(245,217,145,.16),inset 0 1px 0 rgba(255,255,255,.18)}
        .heroBackdropText{position:absolute;right:4%;bottom:8%;z-index:1;color:rgba(235,229,255,.075);font-family:var(--font-premium);font-size:clamp(58px,13vw,172px);font-weight:900;line-height:.82;white-space:nowrap;text-shadow:0 0 38px rgba(216,180,254,.12)}
        .heroCopy{position:relative;z-index:2;max-width:760px;padding:42px 40px 54px}
        .eyebrow{display:inline-flex;align-items:center;gap:8px;margin:0 0 14px;color:#fde8a7;font-size:13px;font-weight:850}
        .heroCopy h2{margin:0;word-break:keep-all;text-wrap:balance;color:#fffaf0;font-family:var(--font-premium);font-size:clamp(40px,7vw,78px);line-height:1.03;letter-spacing:0;text-shadow:0 0 28px rgba(252,211,77,.18)}
        .heroCopy p:last-child{max-width:650px;margin:16px 0 0;color:#e6e0ff;font-size:17px;line-height:1.76;text-shadow:0 2px 18px rgba(3,5,14,.92)}
        .heroSeparator{position:absolute;left:0;right:0;bottom:0;height:54px;background:radial-gradient(ellipse at 30% 100%,rgba(244,214,148,.24),transparent 46%),linear-gradient(180deg,transparent,rgba(9,10,30,.84));pointer-events:none}
        .workspace{display:grid;grid-template-columns:minmax(320px,446px) minmax(0,1fr);gap:18px;max-width:1360px;margin:18px auto 0}
        .consultForm,.resultPane{border:1px solid rgba(224,210,255,.24);border-radius:8px;background:linear-gradient(180deg,rgba(24,23,58,.78),rgba(9,11,30,.88));box-shadow:0 20px 62px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.10);backdrop-filter:blur(22px) saturate(1.18);-webkit-backdrop-filter:blur(22px) saturate(1.18)}
        .consultForm{display:grid;gap:14px;align-self:start;padding:20px;position:sticky;top:16px}
        .formHeader{display:flex;align-items:center;gap:9px;color:#fff0b8;font-family:var(--font-display);font-size:18px}
        .consultForm label{display:grid;gap:7px;color:#ded8ff;font-size:13px;font-weight:820}
        .consultForm input,.consultForm select,.consultForm textarea{width:100%;min-height:46px;border:1px solid rgba(224,210,255,.26);border-radius:8px;background:rgba(5,8,24,.70);color:#fffaf0;padding:11px 12px;font:inherit;font-size:16px;outline:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.06);transition:border-color .18s ease,box-shadow .18s ease,background .18s ease}
        .consultForm textarea{resize:vertical;min-height:132px;line-height:1.62}
        .consultForm input:hover,.consultForm select:hover,.consultForm textarea:hover{border-color:rgba(244,214,148,.42);background:rgba(9,12,32,.82)}
        .consultForm input:focus,.consultForm select:focus,.consultForm textarea:focus{border-color:#f5d991;box-shadow:0 0 0 3px rgba(245,217,145,.16),0 0 24px rgba(181,152,255,.14)}
        .consultForm textarea::placeholder{color:rgba(226,214,255,.54)}
        .fieldRow{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .toggles{display:flex;gap:10px;flex-wrap:wrap}
        .check{display:inline-flex;grid-template-columns:auto 1fr;align-items:center;min-height:44px;gap:9px;border:1px solid rgba(224,210,255,.20);border-radius:8px;background:rgba(255,255,255,.055);padding:10px 11px}
        .check input{width:17px;min-width:17px;height:17px;min-height:17px;padding:0;accent-color:#f5d991}
        .primaryBtn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;border:0;border-radius:8px;background:#d9c7ff;color:#0c1024;font-family:var(--font-display);font-weight:950;cursor:pointer;box-shadow:0 18px 36px rgba(105,88,198,.30),0 0 30px rgba(244,214,148,.16);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
        .primaryBtn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 22px 44px rgba(105,88,198,.38),0 0 36px rgba(244,214,148,.22);background:#e6daff}
        .primaryBtn:disabled{cursor:not-allowed;opacity:.68}
        .notice,.error{display:flex;align-items:center;gap:7px;margin:0;border-radius:8px;padding:10px 11px;font-size:13px;line-height:1.5}
        .notice{border:1px solid rgba(245,217,145,.30);background:rgba(245,217,145,.10);color:#fff0b8}
        .error{border:1px solid rgba(248,113,113,.38);background:rgba(127,29,29,.30);color:#fecaca}
        .ziweiRetryPanel{display:grid;gap:8px;border:1px solid rgba(245,217,145,.30);border-radius:8px;background:rgba(245,217,145,.10);padding:12px;color:#fff0b8;font-size:13px;line-height:1.6;word-break:keep-all}
        .ziweiRetryPanel h2{margin:0;color:#fffaf0;font-family:var(--font-display);font-size:15px}
        .ziweiRetryPanel p{margin:0}
        .ziweiRetryAction{width:100%;min-height:44px}
        .ziweiRetrySecondary{border:1px solid rgba(255,255,255,.30);border-radius:8px;background:transparent;color:#fffaf0;cursor:pointer}
        .ziweiRetryAction:disabled{opacity:.6}
        .resultPane{grid-column:1/-1;min-height:640px;padding:18px}
        .emptyState,.loadingState{min-height:584px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:13px;text-align:center;color:#d7ceff}
        .emptyState strong,.loadingState strong{color:#fffaf0;font-family:var(--font-display);font-size:21px}
        .emptyState span:not(figure *),.loadingState span:not(figure *){max-width:360px;color:#beb8df;line-height:1.65}
        .loadingSteps{display:flex;gap:10px;margin-top:8px}
        .loadingSteps i{display:grid;place-items:center;width:28px;aspect-ratio:1;border:1px solid rgba(224,210,255,.16);border-radius:999px;color:rgba(224,210,255,.38);font-style:normal;font-family:var(--font-premium);font-size:13px;transition:all .24s ease}
        .loadingSteps i.isActive{border-color:rgba(245,217,145,.46);background:rgba(245,217,145,.12);color:#fff0b8;box-shadow:0 0 18px rgba(245,217,145,.18)}
        .palaceSigil{position:relative;width:168px;aspect-ratio:1;border:1px solid rgba(245,217,145,.30);border-radius:999px;background:radial-gradient(circle,rgba(245,217,145,.18),transparent 27%),radial-gradient(circle,rgba(143,167,255,.16),transparent 56%);box-shadow:0 0 42px rgba(168,147,255,.18),inset 0 0 28px rgba(245,217,145,.08)}
        .palaceSigil::before,.palaceSigil::after{content:"";position:absolute;inset:22px;border:1px solid rgba(224,210,255,.18);border-radius:999px}
        .palaceSigil::after{inset:52px;background:rgba(245,217,145,.18);box-shadow:0 0 18px rgba(245,217,145,.30)}
        .palaceSigil span{position:absolute;left:50%;top:50%;width:7px;height:7px;border-radius:999px;background:#fff0b8;box-shadow:0 0 16px rgba(245,217,145,.82);transform:rotate(calc(var(--i,0)*30deg)) translateY(-72px)}
        .palaceSigil span:nth-child(1){--i:0}.palaceSigil span:nth-child(2){--i:1}.palaceSigil span:nth-child(3){--i:2}.palaceSigil span:nth-child(4){--i:3}.palaceSigil span:nth-child(5){--i:4}.palaceSigil span:nth-child(6){--i:5}.palaceSigil span:nth-child(7){--i:6}.palaceSigil span:nth-child(8){--i:7}.palaceSigil span:nth-child(9){--i:8}.palaceSigil span:nth-child(10){--i:9}.palaceSigil span:nth-child(11){--i:10}.palaceSigil span:nth-child(12){--i:11}
        .palaceSigil.isSpinning{animation:ziweiSpin 9s linear infinite}
        .zwBirthTimeHead{margin:0 0 14px !important}
        .resultToolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;border:1px solid rgba(245,217,145,.24);border-radius:8px;background:linear-gradient(145deg,rgba(245,217,145,.12),rgba(143,167,255,.10));padding:12px}
        .resultToolbar span{display:block;color:#cfc7f8;font-size:12px;font-weight:820}
        .resultToolbar strong{display:block;margin-top:3px;color:#fffaf0;font-family:var(--font-display);font-size:16px;line-height:1.35}
        .resultToolbar button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border:1px solid rgba(245,217,145,.42);border-radius:8px;background:rgba(245,217,145,.14);color:#fff0b8;padding:0 13px;font-family:var(--font-display);font-size:13px;font-weight:900;cursor:pointer;white-space:nowrap;box-shadow:0 12px 24px rgba(0,0,0,.18)}
        .resultToolbar button:disabled{cursor:not-allowed;opacity:.62}
        .resultDocument{display:grid;gap:14px;background:#060712;color:#f8fafc}
        .remedySlot{min-width:0}.remedySlot:empty{display:none}
        .resultDetails{border-top:1px solid var(--cd-border)}
        .resultDetails>summary{min-height:44px;padding:12px 0;cursor:pointer;font-family:var(--font-display);font-weight:700}
        .resultDetails>summary:focus-visible{outline:2px solid currentColor;outline-offset:4px}
        .resultDetailsBody{display:grid;gap:14px;padding-bottom:14px}
        .resultCover{display:grid;gap:8px;border:1px solid rgba(245,217,145,.24);border-radius:8px;background:radial-gradient(ellipse at 74% 18%,rgba(245,217,145,.16),transparent 38%),linear-gradient(145deg,rgba(14,16,43,.96),rgba(7,9,25,.98));padding:24px}
        .resultCover>span{color:#fff0b8;font-family:var(--zwv-serif);font-size:19px;font-weight:700;letter-spacing:.22em}
        .resultCover h2{margin:0;color:#fffaf0;font-family:var(--zwv-serif);font-size:31px;font-weight:700;line-height:1.28;letter-spacing:.01em}
        .resultCover>p{margin:0;color:#d9c7ff;line-height:1.65}
        .chartDataPanel{display:grid;gap:13px;border:1px solid rgba(245,217,145,.24);border-radius:8px;background:linear-gradient(145deg,rgba(245,217,145,.11),rgba(32,38,78,.78));padding:16px}
        .chartDataHeader{display:grid;gap:4px}
        .chartDataHeader span{color:#cfc7f8;font-size:12px;font-weight:820}
        .chartDataHeader strong{color:#fffaf0;font-family:var(--font-display);font-size:17px;line-height:1.42}
        .chartDataGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
        .chartDataGrid div{min-height:74px;border:1px solid rgba(224,210,255,.18);border-radius:8px;background:rgba(6,7,18,.46);padding:11px}
        .chartDataGrid span{display:block;color:#cfc7f8;font-size:12px;font-weight:820}
        .chartDataGrid strong{display:block;margin-top:7px;color:#fffaf0;font-size:14px;line-height:1.45;word-break:keep-all}
        .summaryGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
        /* 근거 패널/대기 화면은 색을 currentColor에서만 파생하므로, 여기서 글자색만 정해 주면 된다. */
        .basisPane{color:#e6dfff;margin-bottom:14px;--cd-basis-popover-bg:#161033}
        .loadingState{--cd-basis-popover-bg:#161033}
        .summaryGrid div{min-height:94px;border:1px solid rgba(245,217,145,.22);border-radius:8px;background:linear-gradient(145deg,rgba(245,217,145,.12),rgba(125,103,209,.12));padding:13px}
        .summaryGrid span{display:block;color:#cfc7f8;font-size:12px;font-weight:820}
        .summaryGrid strong{display:block;margin-top:9px;color:#fffaf0;font-size:16px;line-height:1.45;word-break:keep-all}
        .scoreGrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px;margin-bottom:15px}
        .scoreItem,.overallScore{position:relative;overflow:hidden;min-height:78px;border:1px solid rgba(245,217,145,.22);border-radius:8px;background:rgba(255,255,255,.055);padding:11px}
        .scoreItem span,.overallScore span{display:block;color:#cfc7f8;font-size:12px;font-weight:820}
        .scoreItem strong,.overallScore strong{position:relative;z-index:1;display:block;margin-top:9px;color:#fff0b8;font-size:17px}
        .scoreItem em{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#8fa7ff,#fff0b8);box-shadow:0 0 14px rgba(245,217,145,.25)}
        .overallScore{background:linear-gradient(145deg,rgba(245,217,145,.15),rgba(125,103,209,.16))}
        .dayunBanner{display:grid;gap:5px;margin-bottom:15px;border:1px solid rgba(143,167,255,.24);border-radius:8px;background:linear-gradient(145deg,rgba(72,84,168,.22),rgba(245,217,145,.08));padding:14px}
        .dayunBanner span{color:#cfc7f8;font-size:12px;font-weight:820}
        .dayunBanner strong{color:#fffaf0;font-size:16px}
        .dayunBanner p{margin:0;color:#d9c7ff;line-height:1.58}
        .palaceBoard{position:relative;overflow:hidden;margin-bottom:15px;border:1px solid rgba(226,214,255,.16);border-radius:16px;padding:14px;background:radial-gradient(ellipse at 26% 16%,rgba(99,102,241,.20),transparent 52%),radial-gradient(ellipse at 78% 84%,rgba(168,85,247,.17),transparent 55%),radial-gradient(ellipse at 50% 52%,rgba(56,189,248,.10),transparent 62%),linear-gradient(160deg,rgba(9,11,30,.72),rgba(4,5,15,.88))}
        .palaceBoardSky{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,rgba(255,255,255,.9) 0 1px,transparent 1.6px),radial-gradient(circle,rgba(250,235,182,.72) 0 1px,transparent 1.4px);background-size:76px 76px,119px 119px;background-position:11px 14px,47px 35px;opacity:.16;animation:ziweiTwinkle 5.5s ease-in-out infinite}
        .palaceGrid{position:relative;z-index:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
        .palaceCard{position:relative;display:flex;flex-direction:column;overflow:hidden;min-height:118px;border:1px solid rgba(224,210,255,.14);border-radius:12px;background:rgba(255,255,255,.03);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease,background .2s ease}
        .palaceCard:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.28);background:rgba(255,255,255,.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 14px 28px -14px rgba(0,0,0,.65)}
        .palaceCard.isLife{border-color:rgba(252,211,77,.5);background:radial-gradient(ellipse at 50% -10%,rgba(252,211,77,.15),rgba(255,255,255,.03) 62%);box-shadow:0 0 24px -4px rgba(252,211,77,.5),inset 0 1px 0 rgba(255,255,255,.10)}
        .palaceCard.isBody{border-color:rgba(125,211,252,.44);background:radial-gradient(ellipse at 50% -10%,rgba(56,189,248,.12),rgba(255,255,255,.03) 62%);box-shadow:0 0 22px -6px rgba(56,189,248,.5),inset 0 1px 0 rgba(255,255,255,.08)}
        .palaceTag{position:absolute;top:9px;right:9px;display:grid;place-items:center;width:22px;height:22px;border-radius:999px;background:rgba(252,211,77,.16);border:1px solid rgba(252,211,77,.5);color:#ffe9a6;font-family:var(--font-premium);font-size:12px;font-weight:800;font-style:normal;box-shadow:0 0 12px rgba(252,211,77,.35)}
        .palaceTag.isBodyTag{background:rgba(56,189,248,.14);border-color:rgba(125,211,252,.5);color:#bae6fd;box-shadow:0 0 12px rgba(56,189,248,.3)}
        .palaceHead{display:flex;align-items:baseline;gap:7px;margin-bottom:9px}
        .palaceHead strong{color:#fffaf0;font-family:var(--font-display);font-size:15px;font-weight:800}
        .palaceCard.isLife .palaceHead strong{color:#ffe9a6;text-shadow:0 0 12px rgba(252,211,77,.42)}
        .palaceCard.isBody .palaceHead strong{color:#e0f2fe}
        .palaceHead span{color:#a9a2d6;font-size:12px;font-weight:700}
        .starRow{display:flex;flex-wrap:wrap;gap:5px 8px;margin-bottom:8px}
        .star{font-size:12.5px;line-height:1.3;letter-spacing:.2px}
        .star.main{color:#fde8a7;font-weight:700}
        .palaceCard.isLife .star.main{color:#fff2c4;text-shadow:0 0 8px rgba(252,211,77,.5);animation:ziweiGlow 3.4s ease-in-out infinite}
        .palaceCard.isBody .star.main{color:#dbeafe}
        .star.empty{color:#6f6a92;font-weight:600}
        .star.malefic{color:#fca5a5;font-weight:600}
        .badgeRow{display:flex;flex-wrap:wrap;gap:5px;margin-top:auto}
        .hua{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;font-size:11px;font-weight:800;border:1px solid transparent;color:#e6e0ff}
        .hua.huaLu{color:#bbf7d0;background:rgba(34,197,94,.13);border-color:rgba(74,222,128,.35)}
        .hua.huaQuan{color:#e9d5ff;background:rgba(168,85,247,.15);border-color:rgba(192,132,252,.4)}
        .hua.huaKe{color:#bae6fd;background:rgba(56,189,248,.14);border-color:rgba(125,211,252,.4)}
        .hua.huaJi{color:#fecaca;background:rgba(239,68,68,.16);border-color:rgba(248,113,113,.5);animation:ziweiHuaJi 2.4s ease-in-out infinite}
        @keyframes ziweiTwinkle{0%,100%{opacity:.09}50%{opacity:.22}}
        @keyframes ziweiGlow{0%,100%{text-shadow:0 0 6px rgba(252,211,77,.32)}50%{text-shadow:0 0 13px rgba(252,211,77,.7)}}
        @keyframes ziweiHuaJi{0%,100%{box-shadow:0 0 0 rgba(248,113,113,0)}50%{box-shadow:0 0 12px rgba(248,113,113,.55)}}
        @media(prefers-reduced-motion:reduce){.palaceBoardSky,.palaceCard.isLife .star.main,.hua.huaJi,.chatCard{animation:none!important}}
        .chatList{display:grid;gap:18px}
        /* 유리 질감 + 골드 헤어라인. 안쪽 실선 하나를 inset 그림자로 얹어 테두리를 두 겹으로 보이게 한다. */
        .chatCard{position:relative;display:grid;gap:13px;border:1px solid rgba(224,210,255,.20);border-radius:16px;background:linear-gradient(145deg,rgba(8,11,30,.86),rgba(28,26,64,.70));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);padding:24px 22px;color:#f8fafc;box-shadow:inset 0 1px 0 rgba(245,217,145,.14),0 14px 32px rgba(4,6,20,.34);animation:zwvSectionRise 420ms cubic-bezier(.22,1,.36,1) both}
        .chatCard:nth-child(2){animation-delay:60ms}
        .chatCard:nth-child(3){animation-delay:120ms}
        .chatCard:nth-child(4){animation-delay:180ms}
        .chatCard:nth-child(5){animation-delay:240ms}
        .chatCard:nth-child(n+6){animation-delay:300ms}
        @keyframes zwvSectionRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .zwToc{border:1px solid rgba(224,210,255,.18);border-radius:16px;background:rgba(8,11,30,.62);padding:16px 18px;color:#f3efff}
        .zwTocHead{margin:0 0 8px;font-size:13px;letter-spacing:.08em;color:#f5d991}
        .zwToc ol{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
        .zwToc a{display:flex;gap:10px;align-items:baseline;min-height:44px;padding:10px 4px;color:inherit;text-decoration:none;overflow-wrap:anywhere;font-size:15px;line-height:1.5}
        .zwToc a span{flex:0 0 auto;min-width:22px;color:#f5d991;font-variant-numeric:tabular-nums}
        .zwChapterKicker{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0;font-size:13px;letter-spacing:.04em;color:#dacfe9}
        .zwSpeakerChip{border:1px solid rgba(245,217,145,.38);border-radius:999px;padding:3px 10px;color:#f5d991;font-size:12px}
        .chatCard[id]{scroll-margin-top:84px}
        .chatCardTitle{display:flex;align-items:center;gap:8px;color:#fff0b8}
        .chatCardTitle b{display:grid;place-items:center;width:32px;aspect-ratio:1;border-radius:999px;background:rgba(245,217,145,.10);color:#fff0b8;font-family:var(--font-premium);font-size:17px;font-weight:800}
        .chatCardTitle h3{margin:0;font-family:var(--zwv-serif);font-size:19px;font-weight:700;line-height:1.4;letter-spacing:.01em;color:#fff0b8}
        .chatCardTitle svg{color:#f5d991}
        .chatCard p{margin:0;white-space:pre-wrap;font-family:var(--zwv-body);line-height:1.95;font-size:17px;letter-spacing:-.003em;color:#f3efff;word-break:keep-all}
        .chatCard p+p{margin-top:15px}
        /* 한자를 직접 렌더하는 자리들. 브랜드 서체(The Jamsil·Mulmaru)와 세리프 청크 모두 한자 글리프가 없어
           OS 한자 폰트로 넘어가야 命·紫微斗數 가 보인다. 이 규칙이 앞선 font-family 선언을 덮는다. */
        .eyebrow,.heroBackdropText,.heroConstellation b,.palaceTag,.chatCardTitle b,.loadingSteps i,.palaceSigil{font-family:var(--font-premium),var(--zwv-han),serif}
        .palaceHead strong,.summaryGrid strong,.chartDataHeader strong,.resultToolbar strong{font-family:var(--zwv-serif);font-weight:700}
        .summaryGrid strong{letter-spacing:.01em}
        .spin{animation:ziweiSpin 1s linear infinite}
        @keyframes ziweiSpin{to{transform:rotate(360deg)}}
        /* 결과 문서 가로 넘침 차단. 셸이 overflow:hidden 이라 넘친 내용은 스크롤바 없이 그냥 잘린다 —
           ① 암시적 1열 그리드의 min-content 바닥을 0 으로 내려 컨테이너가 내용에 밀리지 않게 하고
           ② 그리드 아이템의 자동 최소폭을 풀고
           ③ AI 본문·사용자 입력의 줄바꿈 불가한 긴 런을 끊는다(word-break:keep-all 만으로는 안 끊긴다.
              break-word 는 min-content 를 안 줄여 효과가 없어 anywhere 를 쓴다). */
        .resultDocument,.resultCover,.chartDataPanel,.chartDataHeader,.dayunBanner,.chatList,.chatCard{grid-template-columns:minmax(0,1fr)}
        .summaryGrid>div,.chartDataGrid>div,.scoreGrid>div,.palaceCard,.chatCard,.chatCardTitle,.resultToolbar>div{min-width:0}
        .chatCard p,.chatCardTitle h3,.summaryGrid strong,.summaryGrid span,.chartDataGrid strong,.resultCover>p,.resultCover h2,.palaceHead strong,.dayunBanner strong{overflow-wrap:anywhere}
        /* 무성 — 12궁 궤도 대신 키아트 배너(점성술 윤달과 같은 구성). 얼굴이 62%/28% 근처라 그쪽으로 맞춘다. */
        .ziweiHero.isMusung{display:block;min-height:0}
        .ziweiHero.isMusung::before,.ziweiHero.isMusung::after{content:none}
        .musungHeroArt{position:relative;width:100%;aspect-ratio:3/2;max-width:960px;margin-inline:auto;overflow:hidden}
        .musungHeroArt img{object-fit:cover;object-position:center}
        .musungHeroArt::after{content:"";position:absolute;inset:auto 0 0;height:42%;background:linear-gradient(0deg,#0a0c18,transparent);pointer-events:none}
        .ziweiHero.isMusung .heroCopy{padding:4px 40px 18px}
        .musungHeroFilm{position:relative;z-index:2;padding:28px 40px 6px}
        .musungHeroStage{position:relative;z-index:2;max-width:620px;margin:0 40px 40px}
        .musungEmptyStage{width:min(100%,440px);margin-top:6px;text-align:left}
        .musungCoverStage{max-width:560px;margin-top:6px}
        .musungClose{justify-self:end;width:min(100%,520px)}
        @media(max-width:980px){.workspace{grid-template-columns:1fr}.consultForm{position:static}.summaryGrid,.scoreGrid,.chartDataGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.palaceGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.resultPane{min-height:520px}.emptyState,.loadingState{min-height:430px}}
        @media(max-width:620px){.ziweiAiShell{padding:10px}.ziweiHero{min-height:248px}.heroCopy{padding:calc(env(safe-area-inset-top,0px) + 54px) 20px 44px}.heroConstellation{right:-86px;top:48%;width:252px;opacity:.45}.heroConstellation i{transform:translate(-50%,-50%) rotate(var(--angle)) translateY(-112px)}.heroConstellation b{width:58px;font-size:27px}.heroBackdropText{right:-10%;bottom:14%;font-size:76px}.fieldRow,.summaryGrid,.chartDataGrid{grid-template-columns:1fr}.palaceGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.palaceBoard{padding:10px}.resultToolbar{align-items:stretch;flex-direction:column}.resultToolbar button{width:100%}.resultCover{padding:18px}.resultCover h2{font-size:24px}.resultPane{min-height:420px;padding:12px}.emptyState,.loadingState{min-height:340px}.palaceSigil{width:138px}.palaceSigil span{transform:rotate(calc(var(--i,0)*30deg)) translateY(-58px)}}
        @media(max-width:620px){.musungHeroArt{aspect-ratio:3/2;max-height:none}.ziweiHero.isMusung .heroCopy{padding:2px 18px 14px}.musungHeroStage{margin:0 18px 26px}.musungHeroFilm{padding:10px 10px 4px}}
      `}</style>
    </main>
  );
}
