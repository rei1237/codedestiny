"use client";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import { birthSummary, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import { focusStoryStart } from "@/app/consultations/story-start";
import { InputLogin, useRestoreInput } from "@/app/components/purchase-flow/InputLogin";
import { ExistingOrder } from "@/app/components/purchase-flow/ExistingOrder";
import {tossExpertResultHref} from "@/lib/fortune/toss-expert-result.mjs";
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import BirthTimeInput from "@/app/components/BirthTimeInput";

import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import { sukuyoCompatAdviceTopics } from "@/js/recommendations-context.mjs";
import ReviewRewardBanner from "@/app/components/ReviewRewardBanner";
import MasterKeyCut from "@/app/components/webtoon/MasterKeyCut";

import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { createPortal } from "react-dom";
import { m, useReducedMotion } from "framer-motion";
import { CalendarDays, Download, HeartHandshake, Loader2, Moon, Orbit, Sparkles, X } from "lucide-react";
import { authFetch } from "@/app/_lib/auth-client";
import ExpertRetryPanel, { expertRetryHoldOf, type ExpertRetryHold } from "@/app/components/ExpertRetryPanel";
import { getAuthState } from "@/app/_lib/auth-store";
import { readSukuyoDraft, saveSukuyoDraft, clearSukuyoDraft } from "@/apps/toss/service/sukuyo-draft-bootstrap.mjs";
import { rememberTossTeaPrice, type TossTeaPriceSelection } from "@/src/features/fortune-tea-house/lib/tossPriceSelection";
import { isRetriableResultPollFailure, runAccessCheckWithTransientRetry } from "@/app/_lib/consultationResultPolling";
import { useBodyScrollLock } from "@/app/_lib/body-scroll-lock";
import { extractReadableTextFromJsonLike, looksLikeRawJson, toDisplayText } from "@/lib/llm-text";
import AiResultProse from "@/components/fortune/AiResultProse";
import ConsultationReading from "@/components/fortune/ConsultationReading";
import { SUKUYO_COMPAT_COVER_ART, SUKUYO_COMPAT_PRODUCT_LABEL, SUKUYO_COMPAT_SPEAKER, buildSukuyoCompatPdfChapters, buildSukuyoCompatPdfSummary, orderSukuyoCompatSections } from "@/lib/sukuyo/sukuyo-compat-chapters";
import AnalysisBasisLoading from "@/components/fortune/AnalysisBasisLoading";
import AnalysisBasisPanel from "@/components/fortune/AnalysisBasisPanel";
import ResultReference from '@/components/fortune/ResultReference';
import { fetchAnalysisBasis, type AnalysisBasis } from "@/lib/fortune/analysis-basis";
import ReadingPages, { usePagedViewerMode, type ResultViewerPage } from "@/components/fortune/PagedResultViewer";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  runBillingCoinGate,
  primePaymentEligibility,
} from "@/app/_lib/billing-client";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { readAiProfileSeed, type AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { PriceBadge } from "@/app/components/PriceBadge";
import { readDevPreviewState } from "@/lib/dev-preview/core";
import { buildSukuyoCompatibilityPreviewPayload } from "@/lib/dev-preview/fixtures/sukuyo-compatibility";
import SukuyoWheel from "@/components/fortune/SukuyoWheel";
import { YehwaMotifArt, YehwaSceneArt } from "./_art/YehwaArt";
import {
  SUKUYO_BRIDGE,
  SUKUYO_MOON_BADGE,
  SUKUYO_SCENE_DESKTOP,
  SUKUYO_SCENE_MOBILE,
  SUKUYO_SEAL,
} from "./_art/yehwaScene.generated";
import { pickWelcomeQuote } from "./_data/welcomeQuotes";
import styles from "./SukuyoCompatibilityAiClient.module.css";
import ExpertCharacterStage from "@/app/components/expert-consulting/ExpertCharacterStage";
import MasterRoomScene from "@/app/components/expert-consulting/MasterRoomScene";
import MasterProfile from "@/components/fortune/MasterProfile";
import { masterProfiles } from "@/components/fortune/master-profiles";
import { getExpertLine, isExpertCharacterEnabled } from "@/src/features/expert-characters";
import { getCurrentLoadingLocale, INTL_LOCALE_BY_LOADING_LOCALE, type LoadingLocale } from "@/constants/loadingMessages";

const QUOTE_SEEN_STORAGE_KEY = "cd:sukuyo-compat-result:quote-seen:v1";

// 접근성 속성(aria-label/title)만 다국어화한다 — 이 파일의 본문 표시 텍스트 전체 번역은
// 훨씬 큰 별도 작업이라 이번 범위 밖이다(docs/handoff/global-i18n-audit-remaining.md 참고).
type SukuyoCompatCopy = {
  radarChartAria: string; summaryAria: string; scoreDetailAria: string; compareAria: string;
  headlineAria: string; axisAria: string; insightAria: string; welcomeQuoteAria: string;
  modalAria: string; modalCloseAria: string; detailDisclosureAria: string; chapterNavAria: string;
  heroMetaAria: string; profileLoadAria: string; valueListAria: string;
  recentBoxAria: string;
};

const SUKUYO_COMPAT_EN: SukuyoCompatCopy = {
  radarChartAria: "Compatibility analysis chart", summaryAria: "Compatibility summary",
  scoreDetailAria: "Score breakdown by category", compareAria: "Comparing the two people",
  headlineAria: "One-line relationship summary", axisAria: "Relationship scores",
  insightAria: "Key insight", welcomeQuoteAria: "First-visit welcome message",
  modalAria: "Moonlight compatibility reply", modalCloseAria: "Close result",
  detailDisclosureAria: "Detailed reading", chapterNavAria: "Compatibility report table of contents — tap a chapter to jump",
  heroMetaAria: "Consultation basis",
  profileLoadAria: "Load birth info from profile card", valueListAria: "What you get from this consultation",
  recentBoxAria: "View past compatibility readings",
};

const SUKUYO_COMPAT_COPY: Partial<Record<LoadingLocale, SukuyoCompatCopy>> = {
  ko: {
    radarChartAria: "궁합 분석 차트", summaryAria: "궁합 요약", scoreDetailAria: "항목별 지표", compareAria: "두 사람 비교",
    headlineAria: "관계 한 줄 요약", axisAria: "관계 점수", insightAria: "핵심 인사이트", welcomeQuoteAria: "첫 방문 환영 문구",
    modalAria: "달빛 궁합 답장", modalCloseAria: "결과 닫기", detailDisclosureAria: "상세 해설",
    chapterNavAria: "궁합 리포트 목차 — 장을 눌러 이동", heroMetaAria: "상담 기준",
    profileLoadAria: "프로필 카드에서 출생 정보 불러오기", valueListAria: "이 상담에서 받는 것", recentBoxAria: "지난 궁합 다시 보기",
  },
  ja: {
    radarChartAria: "相性分析チャート", summaryAria: "相性の概要", scoreDetailAria: "項目別指標", compareAria: "二人の比較",
    headlineAria: "関係性の一言まとめ", axisAria: "関係スコア", insightAria: "核心インサイト", welcomeQuoteAria: "初回訪問ウェルカムメッセージ",
    modalAria: "月あかり相性の返信", modalCloseAria: "結果を閉じる", detailDisclosureAria: "詳細解説",
    chapterNavAria: "相性レポート目次 — 章をタップして移動", heroMetaAria: "相談の基準",
    profileLoadAria: "プロフィールカードから生年情報を読み込む", valueListAria: "この相談で得られるもの", recentBoxAria: "過去の相性をもう一度見る",
  },
  "zh-CN": {
    radarChartAria: "缘分分析图表", summaryAria: "缘分摘要", scoreDetailAria: "各项指标", compareAria: "两人比较",
    headlineAria: "关系一句话总结", axisAria: "关系分数", insightAria: "核心洞察", welcomeQuoteAria: "首次访问欢迎语",
    modalAria: "月光缘分回信", modalCloseAria: "关闭结果", detailDisclosureAria: "详细解读",
    chapterNavAria: "缘分报告目录 — 点击章节跳转", heroMetaAria: "咨询依据",
    profileLoadAria: "从档案卡加载出生信息", valueListAria: "本次咨询可获得的内容", recentBoxAria: "再次查看过往缘分",
  },
  "zh-TW": {
    radarChartAria: "緣分分析圖表", summaryAria: "緣分摘要", scoreDetailAria: "各項指標", compareAria: "兩人比較",
    headlineAria: "關係一句話總結", axisAria: "關係分數", insightAria: "核心洞察", welcomeQuoteAria: "首次造訪歡迎語",
    modalAria: "月光緣分回信", modalCloseAria: "關閉結果", detailDisclosureAria: "詳細解讀",
    chapterNavAria: "緣分報告目錄 — 點擊章節跳轉", heroMetaAria: "諮詢依據",
    profileLoadAria: "從檔案卡載入出生資訊", valueListAria: "本次諮詢可獲得的內容", recentBoxAria: "再次查看過往緣分",
  },
  vi: {
    radarChartAria: "Biểu đồ phân tích tương hợp", summaryAria: "Tóm tắt mức độ tương hợp", scoreDetailAria: "Chỉ số theo từng mục",
    compareAria: "So sánh hai người", headlineAria: "Tóm tắt mối quan hệ trong một câu", axisAria: "Điểm số mối quan hệ",
    insightAria: "Nhận định cốt lõi", welcomeQuoteAria: "Lời chào lần đầu ghé thăm", modalAria: "Phản hồi tương hợp ánh trăng",
    modalCloseAria: "Đóng kết quả", detailDisclosureAria: "Giải thích chi tiết",
    chapterNavAria: "Mục lục báo cáo tương hợp — nhấn vào chương để chuyển", heroMetaAria: "Cơ sở tư vấn",
    profileLoadAria: "Tải thông tin sinh từ thẻ hồ sơ",
    valueListAria: "Những gì bạn nhận được từ buổi tư vấn này", recentBoxAria: "Xem lại các lần xem tương hợp trước đây",
  },
  hi: {
    radarChartAria: "अनुकूलता विश्लेषण चार्ट", summaryAria: "अनुकूलता सारांश", scoreDetailAria: "श्रेणी अनुसार संकेतक",
    compareAria: "दोनों व्यक्तियों की तुलना", headlineAria: "रिश्ते का एक-पंक्ति सारांश", axisAria: "रिश्ते के अंक",
    insightAria: "मुख्य अंतर्दृष्टि", welcomeQuoteAria: "पहली बार आने पर स्वागत संदेश", modalAria: "चांदनी अनुकूलता का उत्तर",
    modalCloseAria: "परिणाम बंद करें", detailDisclosureAria: "विस्तृत व्याख्या",
    chapterNavAria: "अनुकूलता रिपोर्ट सूची — अध्याय पर टैप करके जाएँ", heroMetaAria: "परामर्श आधार",
    profileLoadAria: "प्रोफ़ाइल कार्ड से जन्म जानकारी लोड करें",
    valueListAria: "इस परामर्श से आपको क्या मिलता है", recentBoxAria: "पिछली अनुकूलता फिर से देखें",
  },
  es: {
    radarChartAria: "Gráfico de análisis de compatibilidad", summaryAria: "Resumen de compatibilidad",
    scoreDetailAria: "Indicadores por categoría", compareAria: "Comparación de ambas personas",
    headlineAria: "Resumen de la relación en una frase", axisAria: "Puntuaciones de la relación", insightAria: "Idea clave",
    welcomeQuoteAria: "Mensaje de bienvenida de primera visita", modalAria: "Respuesta de compatibilidad lunar",
    modalCloseAria: "Cerrar resultado", detailDisclosureAria: "Explicación detallada",
    chapterNavAria: "Índice del informe de compatibilidad — toca un capítulo para saltar", heroMetaAria: "Base de la consulta",
    profileLoadAria: "Cargar datos de nacimiento desde la tarjeta de perfil",
    valueListAria: "Lo que obtienes de esta consulta", recentBoxAria: "Ver compatibilidades anteriores de nuevo",
  },
  fr: {
    radarChartAria: "Graphique d'analyse de compatibilité", summaryAria: "Résumé de compatibilité",
    scoreDetailAria: "Indicateurs par catégorie", compareAria: "Comparaison des deux personnes",
    headlineAria: "Résumé de la relation en une phrase", axisAria: "Scores de la relation", insightAria: "Idée clé",
    welcomeQuoteAria: "Message de bienvenue pour la première visite", modalAria: "Réponse de compatibilité au clair de lune",
    modalCloseAria: "Fermer le résultat", detailDisclosureAria: "Explication détaillée",
    chapterNavAria: "Sommaire du rapport de compatibilité — appuyez sur un chapitre pour y accéder", heroMetaAria: "Base de la consultation",
    profileLoadAria: "Charger les informations de naissance depuis la carte de profil",
    valueListAria: "Ce que vous obtenez de cette consultation", recentBoxAria: "Revoir les compatibilités précédentes",
  },
  de: {
    radarChartAria: "Kompatibilitätsanalyse-Diagramm", summaryAria: "Kompatibilitätsübersicht",
    scoreDetailAria: "Kennzahlen nach Kategorie", compareAria: "Vergleich der beiden Personen",
    headlineAria: "Ein-Satz-Zusammenfassung der Beziehung", axisAria: "Beziehungswerte", insightAria: "Zentrale Erkenntnis",
    welcomeQuoteAria: "Willkommensnachricht beim ersten Besuch", modalAria: "Mondlicht-Kompatibilitätsantwort",
    modalCloseAria: "Ergebnis schließen", detailDisclosureAria: "Ausführliche Erklärung",
    chapterNavAria: "Inhaltsverzeichnis des Kompatibilitätsberichts — auf ein Kapitel tippen, um zu springen", heroMetaAria: "Grundlage der Beratung",
    profileLoadAria: "Geburtsdaten aus der Profilkarte laden",
    valueListAria: "Was du aus dieser Beratung erhältst", recentBoxAria: "Frühere Kompatibilitäten erneut ansehen",
  },
  nl: {
    radarChartAria: "Compatibiliteitsanalysegrafiek", summaryAria: "Compatibiliteitsoverzicht",
    scoreDetailAria: "Indicatoren per categorie", compareAria: "Vergelijking van de twee personen",
    headlineAria: "Eénregelige samenvatting van de relatie", axisAria: "Relatiescores", insightAria: "Kernidee",
    welcomeQuoteAria: "Welkomstbericht bij eerste bezoek", modalAria: "Maanlicht-compatibiliteitsantwoord",
    modalCloseAria: "Resultaat sluiten", detailDisclosureAria: "Gedetailleerde uitleg",
    chapterNavAria: "Inhoudsopgave compatibiliteitsrapport — tik op een hoofdstuk om te springen", heroMetaAria: "Basis van het consult",
    profileLoadAria: "Geboortegegevens laden vanaf profielkaart",
    valueListAria: "Wat je uit dit consult haalt", recentBoxAria: "Eerdere compatibiliteiten opnieuw bekijken",
  },
  ms: {
    radarChartAria: "Carta analisis keserasian", summaryAria: "Ringkasan keserasian", scoreDetailAria: "Penunjuk mengikut kategori",
    compareAria: "Perbandingan kedua-dua orang", headlineAria: "Ringkasan hubungan dalam satu ayat", axisAria: "Skor hubungan",
    insightAria: "Wawasan utama", welcomeQuoteAria: "Mesej alu-aluan lawatan pertama", modalAria: "Balasan keserasian cahaya bulan",
    modalCloseAria: "Tutup keputusan", detailDisclosureAria: "Penjelasan terperinci",
    chapterNavAria: "Kandungan laporan keserasian — ketik bab untuk melompat", heroMetaAria: "Asas rundingan",
    profileLoadAria: "Muatkan maklumat kelahiran daripada kad profil",
    valueListAria: "Apa yang anda perolehi daripada rundingan ini", recentBoxAria: "Lihat semula keserasian lepas",
  },
};

function getSukuyoCompatCopy(locale: LoadingLocale): SukuyoCompatCopy {
  return SUKUYO_COMPAT_COPY[locale] || SUKUYO_COMPAT_EN;
}

/** 이 파일 전용 로케일 훅 — 여러 하위 컴포넌트가 각자 useState+useEffect를 반복하지 않도록 공용화. */
function useSukuyoCompatLocale(): LoadingLocale {
  const [locale, setLocale] = useState<LoadingLocale>("ko");
  useEffect(() => {
    const sync = () => setLocale(getCurrentLoadingLocale());
    sync();
    window.addEventListener("languagechange", sync);
    window.addEventListener("cd:locale-ready", sync);
    return () => { window.removeEventListener("languagechange", sync); window.removeEventListener("cd:locale-ready", sync); };
  }, []);
  return locale;
}

function useSukuyoCompatCopy(): SukuyoCompatCopy {
  return getSukuyoCompatCopy(useSukuyoCompatLocale());
}

type CalendarType = "solar" | "lunar";
type ConsultationType = "personal" | "compatibility";
type PersonForm = {
  name: string;
  gender: string;
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  calendarType: CalendarType;
  isLeapMonth?: boolean;
};
type ConsultationMessage = {
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
};
type Consultation = {
  idempotencyKey?: string;
  saved?: boolean;
  id: string;
  status?: string;
  consultationType?: ConsultationType;
  personA: { name?: string; shuku?: string };
  personB: { name?: string; shuku?: string };
  sukuyoResult: {
    personAShuku?: string;
    personBShuku?: string;
    relationType?: string;
    distance?: "near" | "middle" | "far" | "";
    distanceLabel?: string;
    direction?: string;
  };
  analysisBasis?: AnalysisBasis | null;
  relationshipType: string;
  topic: string;
  groupPlanVersion?: number;
  messages: ConsultationMessage[];
};
type ScoreKey = "destiny" | "harmony" | "emotion" | "growth" | "stability";
type CompatPersonMeta = {
  name: string;
  sukuyo: string;
  sukuyo_hanja: string;
  // 옛 결과에만 있는 칸(안숙·위험숙·성숙 분류와 음양). 새 결과에는 오지 않는다.
  group?: string;
  element: string;
  yin_yang?: string;
  guardian: string;
  keyword: string;
};
type AxisKey =
  | "emotionBond" | "trust" | "dialogue" | "longevity"
  | "marriage" | "conflictRisk" | "growth" | "karmaBond";
type CompatAxis = { score: number; label?: string; polarity?: "positive" | "inverse" };
type CompatResult = {
  meta: {
    person_a: CompatPersonMeta;
    person_b: CompatPersonMeta;
    relation: {
      type_a_to_b: string;
      type_b_to_a: string;
      distance: number;
      intensity: string;
    };
    scores: Record<ScoreKey, number> & { total: number };
    // 별점 8축. 이 필드가 없는 과거 상담이 그대로 남아 있으므로 전부 옵셔널이다.
    axes?: Partial<Record<AxisKey, CompatAxis>>;
    axesTotal?: number;
  };
  headline?: string;
  insight?: string;
  scoreNotes?: Partial<Record<AxisKey, string>>;
  sections: Record<string, { title: string; body: string }>;
};
type EnsureAccessResult =
  | { ok: true; accessToken: string; accessType: "pass" | "paid" | "subscription" | "admin" }
  | { ok: false; reason: "PAYMENT_REQUIRED"; paymentPayload: Record<string, unknown> }
  | { ok: false; reason: "LOGIN_REQUIRED" }
  | { ok: false; reason: "INVALID_INPUT"; message: string }
  | { ok: false; reason?: string; message?: string };

const FEATURE_KEY = "sukuyo-compatibility-ai";
const FEATURE_REASON = "숙요점 궁합 전문가 상담";
const FEATURE_COST = 300;
const FEATURE_AMOUNT_KRW = 30000;
const FEATURE_MEMBERSHIP_CREDIT_COST = 3000;
const CONSULTATION_VALUES = [
  { title: "관계의 핵심", text: "두 사람을 잇는 27숙의 자리와 그 의미" },
  { title: "감정의 흐름", text: "누가 표현하고 누가 기다리는지, 감정의 방향" },
  { title: "장기 궁합", text: "결혼·동거·사업·친구·직장 다섯 영역별 적합도" },
  { title: "인연의 목적", text: "이번 생에 왜 만났는지 — 카르마 해석" },
];
// 옛 상담(influence_factors·timing·treasure·crisis·moonLetter)도 다시 열리므로 그 키의 글자도 남겨 둔다.
const SECTION_ICONS: Record<string, string> = {
  overview: "☯",
  twoStars: "☽",
  evidence_basis: "◆",
  attraction: "✦",
  emotionalDirection: "⇄",
  communication: "🗣",
  energyFlow: "⟳",
  conflict: "〜",
  caution: "⚠",
  karma: "☸",
  mutualGrowth: "🌙",
  radiantMoment: "✨",
  domains: "💞",
  outlook: "🔭",
  closingLetter: "💌",
  influence_factors: "◇",
  timing: "◎",
  treasure: "◈",
  crisis: "🌪",
  moonLetter: "♡",
};
// 챕터 진입 시 숙요 역술가 보이스 로딩 카피

const SCORE_AXES: { key: ScoreKey; label: string; angle: number }[] = [
  { key: "destiny", label: "운명 인연", angle: -90 },
  { key: "harmony", label: "기질 조화", angle: -18 },
  { key: "emotion", label: "감정 공명", angle: 54 },
  { key: "growth", label: "성장 시너지", angle: 126 },
  { key: "stability", label: "장기 안정", angle: 198 },
];
const BAR_LABELS: Record<ScoreKey, string> = {
  destiny: "운명 인연도",
  harmony: "기질 조화도",
  emotion: "감정 공명도",
  growth: "성장 시너지",
  stability: "장기 안정도",
};
type ScoreTier = "good" | "normal" | "caution";
const SCORE_TIER_LABEL: Record<ScoreTier, string> = { good: "좋음", normal: "보통", caution: "가꾸는 중" };
function scoreStatus(score: number): ScoreTier {
  if (score >= 16) return "good";
  if (score >= 14) return "normal";
  return "caution";
}

// 별점 8축. 순서는 화면에 보이는 순서다. 서버 SUKUYO_AXIS_SPECS 와 키가 일치해야 한다.
const AXIS_ROWS: { key: AxisKey; label: string; hint: string }[] = [
  { key: "emotionBond", label: "감정 궁합", hint: "마음이 닿는 속도" },
  { key: "trust", label: "신뢰", hint: "믿고 기댈 수 있는 정도" },
  { key: "dialogue", label: "대화", hint: "말이 통하는 결" },
  { key: "longevity", label: "장기 지속성", hint: "오래 이어질 힘" },
  { key: "marriage", label: "결혼 적합도", hint: "생활을 함께할 궁합" },
  { key: "conflictRisk", label: "갈등 위험도", hint: "낮을수록 좋아요" },
  { key: "growth", label: "상호 성장", hint: "서로를 키우는 힘" },
  { key: "karmaBond", label: "카르마 연결", hint: "인연의 깊이" },
];
/** master-love-codex codexScoreStars 와 같은 식 — 0~100 을 별 1~5 개로. */
function scoreStars(score: number) {
  return Math.max(1, Math.min(5, Math.round((Number(score) || 0) / 20)));
}
const MOON_PARTICLES = [
  { top: 12, left: 18, delay: 0.2, opacity: 0.68 },
  { top: 22, left: 74, delay: 1.1, opacity: 0.44 },
  { top: 34, left: 14, delay: 2.6, opacity: 0.5 },
  { top: 18, left: 48, delay: 3.2, opacity: 0.72 },
  { top: 42, left: 86, delay: 1.8, opacity: 0.36 },
  { top: 58, left: 22, delay: 0.7, opacity: 0.58 },
  { top: 64, left: 66, delay: 2.2, opacity: 0.62 },
  { top: 76, left: 38, delay: 3.7, opacity: 0.46 },
  { top: 82, left: 82, delay: 1.4, opacity: 0.55 },
  { top: 8, left: 88, delay: 2.9, opacity: 0.4 },
  { top: 48, left: 52, delay: 0.4, opacity: 0.64 },
  { top: 70, left: 8, delay: 3.4, opacity: 0.34 },
];

const EMPTY_PERSON: PersonForm = {
  name: "",
  gender: "unknown",
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  calendarType: "solar",
};

/* 달빛 예화 씬 — 경로는 _art/yehwaScene.generated.ts(생성물)가 소유하고
   여기는 배치와 클래스만 준다. 데스크탑판·모바일판을 둘 다 심고 CSS display 로 고른다
   (리사이즈 리스너·하이드레이션 점프 없이 모바일에서 크롭 구도를 쓰기 위해서다). */
function SukuyoYehwaScene() {
  return (
    <>
      <YehwaSceneArt
        scene={SUKUYO_SCENE_DESKTOP}
        idPrefix="skd"
        classes={{
          root: `${styles.yehwaScene} ${styles.yehwaSceneWide}`,
          aura: styles.sceneAura,
          moon: styles.sceneMoon,
          link: styles.sceneLink,
          spark: styles.sceneSpark,
        }}
      />
      <YehwaSceneArt
        scene={SUKUYO_SCENE_MOBILE}
        idPrefix="skm"
        classes={{ root: `${styles.yehwaScene} ${styles.yehwaSceneNarrow}` }}
      />
    </>
  );
}

/** 히어로 아이브로우의 달 — 모바일 씬 크롭에서 밀려난 달을 글자 옆으로 되돌린 것. */
function SukuyoMoonBadge() {
  return (
    <svg
      className={styles.eyebrowMoon}
      viewBox={SUKUYO_MOON_BADGE.viewBox}
      width="15"
      height="15"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx={SUKUYO_MOON_BADGE.cx} cy={SUKUYO_MOON_BADGE.cy} r={SUKUYO_MOON_BADGE.r} fill="var(--sk-ink-ivory)" />
      <circle
        cx={SUKUYO_MOON_BADGE.cx}
        cy={SUKUYO_MOON_BADGE.cy}
        r={SUKUYO_MOON_BADGE.haloR}
        fill="none"
        stroke="var(--sk-ink-ivory)"
        strokeOpacity={SUKUYO_MOON_BADGE.haloA}
        strokeWidth="1"
      />
    </svg>
  );
}

function LoadingBotanicalScene({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <m.svg
      className={styles.loadingBotanicalScene}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
      animate={reduceMotion ? undefined : { rotate: 360 }}
      transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
    >
      <defs>
        <linearGradient id="sukuyoLoadingPetal" x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD6E7" stopOpacity="0.9" />
          <stop offset="56%" stopColor="#F6B7D2" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#C8A8FF" stopOpacity="0.24" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="24" rx="18" ry="7" fill="url(#sukuyoLoadingPetal)" opacity="0.72" transform="rotate(18 100 24)" />
      <ellipse cx="174" cy="100" rx="18" ry="7" fill="url(#sukuyoLoadingPetal)" opacity="0.5" transform="rotate(92 174 100)" />
      <ellipse cx="100" cy="176" rx="18" ry="7" fill="url(#sukuyoLoadingPetal)" opacity="0.66" transform="rotate(190 100 176)" />
      <ellipse cx="26" cy="100" rx="18" ry="7" fill="url(#sukuyoLoadingPetal)" opacity="0.44" transform="rotate(278 26 100)" />
      <path d="M34 112C72 150 132 150 168 112" fill="none" stroke="#FFE8B6" strokeOpacity="0.22" strokeWidth="1" />
    </m.svg>
  );
}

function applyProfileSeedToPerson(person: PersonForm, profile: AiPrefillSeed): PersonForm {
  if (!profile.name && !profile.gender && !profile.birthDate && !profile.birthTime && !profile.calendarType) {
    return person;
  }
  const birthTimeUnknown = profile.birthTimeUnknown === true;
  return {
    ...person,
    name: profile.name || person.name,
    gender: (profile.gender as PersonForm["gender"]) || person.gender,
    birthDate: profile.birthDate || person.birthDate,
    birthTime: birthTimeUnknown ? "" : profile.birthTime || person.birthTime,
    birthTimeUnknown: profile.birthTimeUnknown ?? person.birthTimeUnknown,
    isLeapMonth: profile.isLeapMonth ?? person.isLeapMonth,
    calendarType: profile.calendarType || person.calendarType,
  };
}

function buildInitialPersonA(): PersonForm {
  return applyProfileSeedToPerson({ ...EMPTY_PERSON }, readAiProfileSeed());
}

const ERROR_TEXT: Record<string, string> = {
  LOGIN_REQUIRED: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  PAYMENT_REQUIRED: "숙요점 궁합 상담 이용권이 필요합니다. 결제창을 열어드릴게요.",
  PAYMENT_VERIFY_FAILED: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  PAYMENT_CANCELLED: "결제가 취소되었습니다. 필요할 때 다시 진행할 수 있습니다.",
  INVALID_INPUT: "상담에 필요한 정보가 부족해요. 두 사람의 생년월일과 달력 기준을 다시 확인해 주세요.",
  CALCULATION_FAILED: "숙요점 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  SERVER_ERROR: "상담 준비 중 문제가 생겼어요. 결제가 완료되었다면 추가 결제하지 말고 고객센터에 문의해 주세요.",
  LLM_FAILED: "상담문을 생성하는 중 문제가 생겼어요. 결제 내역 확인이 필요하면 고객센터에 문의해 주세요.",
  REFUND_REVIEW_REQUIRED: "결제 내역 확인이 필요해요. 추가 결제하지 말고 고객센터에 문의해 주세요.",
  NETWORK_ERROR: "연결이 불안정해요. 잠시 후 다시 시도해 주세요.",
  TEMPORARY_UNAVAILABLE: "지금 접속이 잠시 불안정해요. 이용권은 그대로 보존되니, 잠시 후 다시 시도해 주세요.",
  GENERATION_TIMEOUT: "상담문이 아직 완성되지 않았어요. 이용권은 그대로 보존되니, 잠시 후 다시 시도해 주세요.",
  GENERATION_INTERRUPTED: "상담 생성이 중간에 끊겼어요. 이용권은 그대로 보존되니 다시 시도해 주세요.",
};

const TOSS_ERROR_TEXT: Record<string,string> = {
  LOGIN_REQUIRED: "토스로 로그인한 뒤 상담을 이어가 주세요.",
  ACCESS_DENIED: "이 상담의 접근 권한을 확인할 수 없어요. 구매한 계정을 확인해 주세요.",
  ORDER_REFUNDED: "환불된 상담은 다시 열 수 없어요. 결제 내역을 확인해 주세요.",
  PAYMENT_CANCELLED: "결제를 취소했어요. 필요할 때 다시 시도해 주세요.",
  PAYMENT_STATUS_UNCERTAIN: "결제 상태를 확인하지 못했어요. 추가로 결제하지 말고 구매 내역을 확인해 주세요.",
  RECOVERY_REQUIRED: "새 결제 전에 구매 내역을 확인해 주세요.",
  TOSS_PRICE_CHANGED: "상담 가격을 다시 확인한 뒤 시작해 주세요.",
  GENERATION_REVIEW_REQUIRED: "상담 확인이 필요해요. 추가 결제하지 말고 고객센터에 문의해 주세요.",
  TEMPORARY_UNAVAILABLE: "상담을 확인하지 못했어요. 결제했다면 추가 결제하지 말고 기록을 확인해 주세요.",
  GENERATION_TIMEOUT: "상담이 아직 완성되지 않았어요. 추가 결제하지 말고 기록을 확인해 주세요.",
  GENERATION_INTERRUPTED: "상담 생성이 중단됐어요. 추가 결제하지 말고 기록을 확인해 주세요.",
};
function sukuyoErrorText(code:string,surface:"web"|"toss"){
  return (surface === "toss" && TOSS_ERROR_TEXT[code]) || ERROR_TEXT[code] || ERROR_TEXT.SERVER_ERROR;
}
function tossSukuyoFailure(status:number,value:unknown){
  const data=asRecord(value),code=String(data.code||data.reason||asRecord(data.error).code||"");
  if(status===403 || (status!==401 && code==="ACCESS_DENIED"))return "ACCESS_DENIED";
  if(status===401 || ["LOGIN_REQUIRED","SESSION_EXPIRED"].includes(code))return "LOGIN_REQUIRED";
  if(code==="USER_CANCELED")return "PAYMENT_CANCELLED";
  return code;
}

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sukuyo-ai-${crypto.randomUUID()}`;
  }
  return `sukuyo-ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function toText(value: unknown) {
  return toDisplayText(value);
}

function toNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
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
    record.paymentId
    || transactionId
    || purchaseId
    || payload.paymentId
    || payment.paymentId
    || payment.impUid
    || payment.merchantUid
    || accessGrant.paymentId
    || ledgerId
    || fallbackRequestId,
  );
  return {
    paymentId,
    transactionId,
    purchaseId,
    ledgerId,
    requestId: fallbackRequestId,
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
    serviceType: toText(runtimeGate.serviceType ?? paymentPayload.serviceType) || "sukyo-ai-consultation",
    deferUsage: true,
    usagePolicy: "apply_after_success",
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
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

async function postJson<T>(path: string, body: Record<string, unknown>, idempotencyKey?: string) {
  const response = await authFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
  }, { retryOn401: false });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data: data as T };
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

type StartResult = {
  resultId?: string;
  idempotencyKey?: string;
  ok?: boolean;
  reason?: string;
  message?: string;
  status?: string;
  retryable?: boolean;
  reviewRequired?: boolean;
  sessionId?: string;
  consultation?: Consultation;
};

function distanceLabel(value?: string) {
  if (value === "near") return "근거리";
  if (value === "middle") return "중거리";
  if (value === "far") return "원거리";
  return "";
}

function parseCompatResult(content: string): CompatResult | null {
  const source = content.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(source.slice(start, end + 1)) as CompatResult;
    if (!parsed?.meta?.person_a || !parsed?.meta?.person_b || !parsed?.meta?.scores || !parsed?.sections) return null;
    return parsed;
  } catch {
    return null;
  }
}

function latestAssistantJson(consultation: Consultation | null) {
  const message = [...(consultation?.messages || [])].reverse().find((item) => item.role === "assistant");
  return message ? parseCompatResult(message.content) : null;
}

// 구조화 파싱이 실패한(잘린/부분) assistant 원문을 사용자에게 읽을 수 있는 문장으로 복구한다.
// 원문 JSON 중괄호를 그대로 노출하지 않기 위해 looksLikeRawJson이면 한국어 문장만 추출한다.
function toReadableAssistantText(content: string): string {
  const text = toDisplayText(content) || content || "";
  if (looksLikeRawJson(text)) {
    const recovered = extractReadableTextFromJsonLike(text);
    if (recovered) return recovered;
  }
  return text;
}

// 두 결과 형식 모두 쪽을 넘겨도 읽기 크기를 유지한다. 내보내기용 원본에는 조작부를 넣지 않는다.
function PagedResultViewer(props: ComponentProps<typeof ReadingPages>) {
  return (
    <div data-moon-theme="night" data-moon-reader="sukuyo">
      <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>
      <ReadingPages {...props} />
    </div>
  );
}

// 구조화 파싱이 실패한 폴백 원문을 소제목 없는 장문 상담으로 보고, 문단을 묶어 책장 페이지로 나눈다.
// 각 페이지 본문은 정상 챕터와 동일한 .readingBody 타이포(볼드=골드)로 렌더한다.
const FALLBACK_PARAGRAPHS_PER_PAGE = 4;

function buildFallbackReadingPages(consultation: Consultation): ResultViewerPage[] {
  const assistantText = consultation.messages
    .filter((item) => item.role === "assistant")
    .map((item) => toReadableAssistantText(item.content))
    .filter(Boolean)
    .join("\n\n");
  // 원문 문단 경계(\n\n)로만 나눈다 — 긴 문단의 문장 청킹·볼드·번호목록은 AiResultProse가 처리한다.
  const paragraphs = assistantText.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const source = paragraphs.length ? paragraphs : (assistantText.trim() ? [assistantText.trim()] : []);
  if (!source.length) return [];
  const pages: ResultViewerPage[] = [];
  for (let index = 0; index < source.length; index += FALLBACK_PARAGRAPHS_PER_PAGE) {
    const slice = source.slice(index, index + FALLBACK_PARAGRAPHS_PER_PAGE);
    pages.push({
      id: `sukuyo-reading-${index}`,
      label: `${pages.length + 1}장`,
      content: (
        <div className={styles.readingBody}>
          <AiResultProse value={slice.join("\n\n")} />
        </div>
      ),
    });
  }
  return pages;
}

function MoonLoadingScreen({ basis }: { basis: AnalysisBasis | null }) {
  const reduceMotion = useReducedMotion() === true;
  const locale = useSukuyoCompatLocale();
  const hanbiLine = getExpertLine("hanbi", "loading", locale);
  useBodyScrollLock(true);

  return (
    <div className={styles.loadingScreen} role="status" aria-live="polite">
      <div className={styles.loadingAura} aria-hidden="true" />
      <div className={styles.loadingStars} aria-hidden="true">
        {MOON_PARTICLES.map((particle, index) => (
          <span
            key={index}
            style={{
              top: `${particle.top}%`,
              left: `${particle.left}%`,
              animationDelay: `${particle.delay}s`,
              opacity: particle.opacity,
            }}
          />
        ))}
      </div>
      {/* 서한비 — 분위기 한 줄만. 진행 단계는 아래 AnalysisBasisLoading 이 실제 값으로 보여 준다. */}
      {isExpertCharacterEnabled("hanbi") ? (
        <ExpertCharacterStage character="hanbi" mood={hanbiLine.mood} line={hanbiLine.text} placement="loading" locale={locale} className={styles.hanbiLoadingStage} />
      ) : (
      <div className={styles.loadingMoonWrap}>
        <LoadingBotanicalScene reduceMotion={reduceMotion} />
        <div className={styles.loadingMoon} aria-hidden="true">
          <span />
        </div>
        <svg className={styles.loadingRing} viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="72" fill="none" stroke="url(#moonRing)" strokeWidth="1" strokeDasharray="3 12" />
          <defs>
            <linearGradient id="moonRing" gradientTransform="rotate(90)">
              <stop offset="0%" stopColor="#F4D98B" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#AFA4FF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F4D98B" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      )}
      {/* 달 애니메이션은 그대로 두고, 문구 자리는 서버가 실제로 계산한 두 본명숙과 방위 관계로 채운다.
          🔴 시간만 흐르는 가짜 단계 라벨을 여기에 두지 말 것 — AnalysisBasisLoading 이 실제 계산값을
          단계별로 드러내는 것이 이 프로젝트의 정본이다(components/fortune/AnalysisBasisLoading.tsx). */}
      <div className={styles.loadingText}>
        <AnalysisBasisLoading
          basis={basis}
          fallbackLabel="두 사람의 별자리를 맞춰보고 있어요."
          fallbackDetail="본명숙과 관계 거리 계산"
        />
      </div>
      <div className={styles.loadingBar}>
        <span />
      </div>
      <p className={styles.loadingFoot}>
        열다섯 장을 한꺼번에 나눠 쓰느라 40초에서 길게는 1분쯤 걸려요. 화면을 닫지 말고 편히 기다려 주세요.
      </p>
    </div>
  );
}

function StarCard({ person }: { person: CompatPersonMeta }) {
  return (
    <div className={styles.starCard}>
      <span>{person.name}</span>
      <strong>{person.sukuyo}</strong>
      <em>{person.sukuyo_hanja}</em>
      <p>{person.keyword}</p>
    </div>
  );
}

function ScoreRadarChart({ scores }: { scores: CompatResult["meta"]["scores"] }) {
  const copy = useSukuyoCompatCopy();
  const radius = 100;
  const cx = 160;
  const cy = 160;
  const toXY = (angle: number, r: number) => ({
    x: cx + r * Math.cos((angle * Math.PI) / 180),
    y: cy + r * Math.sin((angle * Math.PI) / 180),
  });
  const dataPoints = SCORE_AXES.map((axis) => toXY(axis.angle, radius * ((scores[axis.key] || 0) / 20)));
  const dataPath = `${dataPoints.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ")} Z`;

  return (
    <svg viewBox="0 0 320 320" className={styles.radarChart} aria-label={copy.radarChartAria}>
      {[0.25, 0.5, 0.75, 1].map((ratio) => {
        const points = SCORE_AXES.map((axis) => toXY(axis.angle, radius * ratio));
        return <polygon key={ratio} points={points.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />;
      })}
      {SCORE_AXES.map((axis) => {
        const end = toXY(axis.angle, radius);
        return <line key={axis.key} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />;
      })}
      <path d={dataPath} fill="rgba(124,58,237,0.22)" stroke="rgba(167,139,250,0.78)" strokeWidth="1.5" />
      {dataPoints.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="3" fill="#a78bfa" />)}
      {SCORE_AXES.map((axis) => {
        const pos = toXY(axis.angle, radius + 22);
        return (
          <text key={axis.key} x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="rgba(255,255,255,0.72)">
            {axis.label}
          </text>
        );
      })}
    </svg>
  );
}

function ScoreBarChart({ scores }: { scores: CompatResult["meta"]["scores"] }) {
  return (
    <div className={styles.scoreBars}>
      {(Object.entries(BAR_LABELS) as [ScoreKey, string][]).map(([key, label]) => {
        const score = scores[key] || 0;
        const tier = scoreStatus(score);
        return (
          <div key={key} className={styles.scoreBarRow}>
            <div>
              <span>{label}</span>
              <span className={styles.scoreBadge} data-tier={tier}>{SCORE_TIER_LABEL[tier]}</span>
              <strong>{score} / 20</strong>
            </div>
            <i><b style={{ width: `${(score / 20) * 100}%` }} /></i>
          </div>
        );
      })}
    </div>
  );
}

function TraitCompareTable({ a, b }: { a: CompatPersonMeta; b: CompatPersonMeta }) {
  const rows = [
    { label: "본명숙", va: `${a.sukuyo} ${a.sukuyo_hanja}`, vb: `${b.sukuyo} ${b.sukuyo_hanja}` },
    { label: "숙 그룹", va: a.group, vb: b.group },
    { label: "오행", va: a.element, vb: b.element },
    { label: "음양", va: a.yin_yang, vb: b.yin_yang },
    { label: "수호신", va: a.guardian, vb: b.guardian },
    { label: "핵심 기질", va: a.keyword, vb: b.keyword },
  ].filter((row) => row.va || row.vb);
  return (
    <div className={styles.traitTable}>
      <div className={styles.traitHead}>
        <span>{a.name}</span>
        <span>구분</span>
        <span>{b.name}</span>
      </div>
      {rows.map((row) => (
        <div key={row.label} className={styles.traitRow}>
          <span>{row.va}</span>
          <em>{row.label}</em>
          <strong>{row.vb}</strong>
        </div>
      ))}
    </div>
  );
}

function chunkReadingSections(sections: Record<string, { title: string; body: string }>) {
  return Object.entries(sections).map((entry) => [entry]);
}

// 요약 헤더: 두 별을 잇는 별자리 라인 + 궁합 게이지 + "운명적 끌림 vs 현실적 조율" 듀얼 미터
function CompatSummaryHeader({ meta }: { meta: CompatResult["meta"] }) {
  const copy = useSukuyoCompatCopy();
  const pull = Math.round(((meta.scores.destiny + meta.scores.emotion) / 40) * 100);
  const tune = Math.round(((meta.scores.stability + meta.scores.harmony) / 40) * 100);
  return (
    <section className={styles.summaryHeaderCard} aria-label={copy.summaryAria}>
      <SukuyoWheel
        myHanja={meta.person_a.sukuyo_hanja}
        partnerHanja={meta.person_b.sukuyo_hanja}
        relationLabel={`${meta.relation.type_a_to_b} · ${meta.relation.intensity} · 거리 ${meta.relation.distance}숙`}
        className={styles.starLineSvg}
      />
      <div className={styles.summaryGauge}>
        <div className={styles.gaugeCircle} role="img" aria-label={`종합 궁합 ${meta.scores.total}점`} style={{ background: `conic-gradient(#FFE8B6 ${meta.scores.total * 3.6}deg, rgba(255,255,255,0.08) 0deg)` }}>
          <span><strong>{meta.scores.total}</strong><small>/100</small></span>
        </div>
        <div className={styles.dualMeter}>
          <div>
            <span>운명적 끌림</span>
            <i><b style={{ width: `${pull}%` }} /></i>
            <em>{pull}%</em>
          </div>
          <div>
            <span>현실적 조율</span>
            <i data-tone="tune"><b style={{ width: `${tune}%` }} /></i>
            <em>{tune}%</em>
          </div>
        </div>
      </div>
    </section>
  );
}

/** speak: 화면(페이지 뷰어)에서만 서한비 말풍선을 끼운다. PDF 캡처 경로는 켜지 않아 PDF 구성이 그대로다. */
function ChapterReadingArticle({ sectionKey, section, chapterLabel = "", speak = false }: { sectionKey: string; section: { title: string; body: string }; chapterLabel?: string; speak?: boolean }) {
  const locale = useSukuyoCompatLocale();
  // 마지막 편지에만 서명한다 — 화면과 PDF 가 같은 컴포넌트를 쓰므로 둘 다 남는다.
  const signoff = sectionKey === "closingLetter" && isExpertCharacterEnabled("hanbi") ? getExpertLine("hanbi", "result.signoff", locale).text : "";
  return (
    <article data-moon-page className={styles.readingSection}>
      {chapterLabel && (
        <p className={styles.chapterKicker}>
          <span>{chapterLabel}</span>
          <span className={styles.speakerChip}>{SUKUYO_COMPAT_SPEAKER}</span>
        </p>
      )}
      <div>
        <span>{SECTION_ICONS[sectionKey] || "✦"}</span>
        <h3 data-moon-title>{section.title}</h3>
      </div>
      <div className={styles.readingBody}><ConsultationReading kind="sukuyo" value={section.body} index={sectionKey === "closingLetter" ? 1 : 0} say={speak ? { sectionKey } : undefined} /></div>
      {signoff && <p className={styles.hanbiSignoff}>{signoff}</p>}
    </article>
  );
}

function ScoreDetailSection({ scores }: { scores: CompatResult["meta"]["scores"] }) {
  const copy = useSukuyoCompatCopy();
  const entries = (Object.entries(BAR_LABELS) as [ScoreKey, string][]).map(([key, label]) => ({
    key,
    label,
    score: scores[key] || 0,
  }));
  const top = entries.reduce((best, item) => (item.score > best.score ? item : best));
  const bottom = entries.reduce((worst, item) => (item.score < worst.score ? item : worst));
  return (
    <section className={styles.scoreDetailSection} aria-label={copy.scoreDetailAria}>
      <h2>항목별 지표</h2>
      <div className={styles.chartGrid}>
        <ScoreRadarChart scores={scores} />
        <ScoreBarChart scores={scores} />
      </div>
      <p className={styles.sectionCaption}>최고 지표 {top.label} {top.score}점 · 보완 지표 {bottom.label} {bottom.score}점</p>
    </section>
  );
}

function CompareSection({ a, b }: { a: CompatPersonMeta; b: CompatPersonMeta }) {
  const copy = useSukuyoCompatCopy();
  const compareKeys: (keyof CompatPersonMeta)[] = ["sukuyo", "group", "element", "yin_yang", "guardian", "keyword"];
  const shownKeys = compareKeys.filter((key) => a[key] || b[key]);
  const sameCount = shownKeys.filter((key) => a[key] === b[key]).length;
  return (
    <section className={styles.compareSection} aria-label={copy.compareAria}>
      <h2>두 사람 비교</h2>
      <TraitCompareTable a={a} b={b} />
      <p className={styles.sectionCaption}>{shownKeys.length}개 항목 중 {sameCount}개 일치</p>
    </section>
  );
}

/**
 * 스크롤에 따라 부드럽게 등장. master-love-codex 의 CodexReveal 과 같은 규약이다.
 *
 * 🔴 PDF 캡처 안전장치: forceVisible 을 주지 않으면 아직 화면에 안 들어온 섹션이 opacity 0 인 채로
 * 캡처돼 그 페이지가 백지로 저장된다.
 */
function SukuyoReveal({ children, className }: {
  children: ReactNode;
  index?: number;
  forceVisible?: boolean;
  className?: string;
}) {
  // 긴 유료 상담은 화면 진입 비율과 관계없이 처음부터 노출한다.
  return <div className={className}>{children}</div>;
}

/** ① 관계 한 줄 요약 — 큰 타이포, 가운데. */
function HeadlineSection({ headline, meta }: { headline: string; meta: CompatResult["meta"] }) {
  const copy = useSukuyoCompatCopy();
  return (
    <section className={styles.headlineSection} aria-label={copy.headlineAria}>
      <span className={styles.headlineEyebrow}>
        {meta.person_a.sukuyo} ✦ {meta.person_b.sukuyo} · {meta.relation.type_a_to_b}
      </span>
      <h2 className={styles.headlineText}>{headline}</h2>
    </section>
  );
}

/**
 * ② 관계 점수 8축.
 *
 * 별점만 나열하면 근거 없는 숫자가 된다 — 축마다 서버가 계산한 점수의 "왜"를 한 줄로 함께 놓는다.
 * 갈등 위험도(polarity: inverse)는 별이 많을수록 나쁘므로 톤과 캡션을 반대로 준다.
 */
function AxisStarSection({ axes, notes, forceVisible = false }: {
  axes: NonNullable<CompatResult["meta"]["axes"]>;
  notes: CompatResult["scoreNotes"];
  forceVisible?: boolean;
}) {
  const copy = useSukuyoCompatCopy();
  const rows = AXIS_ROWS.filter((row) => Number.isFinite(Number(axes[row.key]?.score)));
  if (!rows.length) return null;
  return (
    <section className={styles.axisSection} aria-label={copy.axisAria}>
      <h2>관계 점수</h2>
      <ul className={styles.axisList}>
        {rows.map((row, index) => {
          const axis = axes[row.key] as CompatAxis;
          const stars = scoreStars(axis.score);
          const inverse = axis.polarity === "inverse";
          return (
            <SukuyoReveal key={row.key} index={index} forceVisible={forceVisible}>
              <li className={styles.axisRow} data-polarity={inverse ? "inverse" : "positive"}>
                <div className={styles.axisHead}>
                  <strong>{row.label}</strong>
                  <span className={styles.axisStars} aria-hidden="true">
                    {"★".repeat(stars)}{"☆".repeat(5 - stars)}
                  </span>
                  <span className="sr-only">{`5점 만점에 ${stars}점${inverse ? " — 높을수록 갈등 위험이 큽니다" : ""}`}</span>
                  <em>{row.hint}</em>
                </div>
                {notes?.[row.key] && <p className={styles.axisNote}>{notes[row.key]}</p>}
              </li>
            </SukuyoReveal>
          );
        })}
      </ul>
    </section>
  );
}

/** ③ AI 핵심 인사이트 — 이 관계의 본질 한 문단. */
function InsightSection({ insight }: { insight: string }) {
  const copy = useSukuyoCompatCopy();
  return (
    <section className={styles.insightSection} aria-label={copy.insightAria}>
      <h2>이 관계의 본질</h2>
      <div className={styles.insightBody}><AiResultProse value={insight} /></div>
    </section>
  );
}

function QuoteWelcomeCard({ quote }: { quote: string }) {
  const copy = useSukuyoCompatCopy();
  return (
    <section className={styles.welcomeQuoteCard} aria-label={copy.welcomeQuoteAria}>
      <span aria-hidden="true">☾</span>
      <p>{quote}</p>
    </section>
  );
}

function CompatResultModal({ result, onClose, onDownloadError, basis = null, completed = false, planV2 = false }: { completed?: boolean; result: CompatResult; onClose: () => void; onDownloadError: (message: string) => void; basis?: AnalysisBasis | null; planV2?: boolean }) {
  const locale = useSukuyoCompatLocale();
  const copy = getSukuyoCompatCopy(locale);
  const hanbiOpen = getExpertLine("hanbi", "result.open", locale);
  const [isDownloading, setIsDownloading] = useState(false);
  const { meta, sections } = result;
  // 판 2 상담은 두 별의 본성 장부터 차례·"N장 · 부 이름"·서한비 표시를 단다. 판 1은 예전 순서·화면 그대로다.
  const chapterSections = useMemo(() => (planV2 ? orderSukuyoCompatSections(sections, true) : []), [sections, planV2]);
  const chapterEntries = useMemo(() => (planV2 ? chapterSections.map((section) => [section.key, section] as [string, { title: string; body: string }]) : Object.entries(sections)), [sections, planV2, chapterSections]);
  const readingPages = useMemo(() => (planV2 ? chapterEntries.map((entry) => [entry]) : chunkReadingSections(sections)), [sections, planV2, chapterEntries]);
  const chapterLabel = (index: number) => (planV2 ? `${index + 1}장${chapterSections[index]?.kicker ? ` · ${chapterSections[index].kicker}` : ""}` : "");
  const [activeChapter, setActiveChapter] = useState(0);
  const [chapterViewAll, setChapterViewAll] = usePagedViewerMode("sukuyoCompatChapterViewerV1");
  const [detailOpen, setDetailOpen] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [hasSeenQuote, setHasSeenQuote] = useState(false);
  const initialSeenRef = useRef<boolean | null>(null);
  useBodyScrollLock(true);

  useEffect(() => {
    // StrictMode 등으로 effect가 두 번 실행돼도, 최초 1회 판정한 값을 ref에 고정해
    // 두 번째 실행이 "방금 자신이 쓴 값"을 다시 읽어 뒤집는 것을 방지한다.
    if (initialSeenRef.current === null) {
      let seen = false;
      try {
        seen = window.localStorage.getItem(QUOTE_SEEN_STORAGE_KEY) === "true";
      } catch {
        // 저장소 접근 불가 시 매번 카드 노출(기본값) 유지
      }
      initialSeenRef.current = seen;
      if (!seen) {
        try {
          window.localStorage.setItem(QUOTE_SEEN_STORAGE_KEY, "true");
        } catch {
          // best-effort
        }
      }
    }
    setHasSeenQuote(initialSeenRef.current);
    setMounted(true);
  }, []);

  const openChapter = (index: number) => {
    if (index < 0 || index >= chapterEntries.length) return;
    setActiveChapter(index);
  };

  const handlePDF = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const fileName = `달빛궁합_${meta.person_a.name}_${meta.person_b.name}_${new Date().toLocaleDateString(INTL_LOCALE_BY_LOADING_LOCALE[getCurrentLoadingLocale()]).replace(/\./g, "").replace(/ /g, "")}.pdf`.replace(/[\\/:*?"<>|]/g, "_");
      // 받은 상담 전체를 글자로 조판한다. 글꼴을 못 실을 때만 화면 캡처로 되돌아간다.
      const [{ exportConsultationBookPdf }, { PdfFontError }] = await Promise.all([
        import("@/lib/pdf/export-consultation-book-pdf"),
        import("@/lib/pdf/typeset-writer"),
      ]);
      const bookSource = { groupPlanVersion: planV2 ? 2 : 1, messages: [{ role: "assistant", content: JSON.stringify(result) }] };
      const chapters = buildSukuyoCompatPdfChapters(bookSource);
      if (chapters.length) {
        try {
          await exportConsultationBookPdf({
            title: `${meta.person_a.name}님과 ${meta.person_b.name}님의 ${SUKUYO_COMPAT_PRODUCT_LABEL}`,
            productLabel: SUKUYO_COMPAT_PRODUCT_LABEL,
            byline: SUKUYO_COMPAT_SPEAKER,
            coverTheme: "sukuyo",
            coverArtSrc: SUKUYO_COMPAT_COVER_ART,
            date: new Date().toISOString().slice(0, 10),
            fileName,
            chapters,
            summary: buildSukuyoCompatPdfSummary(bookSource),
          });
          return;
        } catch (cause) {
          if (!(cause instanceof PdfFontError)) throw cause;
        }
      }
      // 캡처 대체: 화면 밖 전체 렌더(#compat-result-body)를 그대로 찍는다.
      if (!document.getElementById("compat-result-body")) throw new Error("PDF source missing");
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await exportResultPdf({
        captureTargets: ["#compat-result-body [data-pdf-section]"],
        fileName,
        backgroundColor: "#060412",
      });
    } catch {
      onDownloadError("PDF 저장 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!mounted) return null;
  return createPortal(
    <div className={styles.resultModal} role="dialog" aria-modal="true" aria-label={copy.modalAria}>
      <header className={styles.modalHeader}>
        <div>
          <h2>달빛 궁합 답장</h2>
          <p>
            {meta.person_a.name} · {meta.person_a.sukuyo}
            <span>✦</span>
            {meta.person_b.name} · {meta.person_b.sukuyo}
          </p>
        </div>
        <div className={styles.modalActions}>
          <button type="button" onClick={handlePDF} disabled={isDownloading}>
            {isDownloading ? <Loader2 size={16} className={styles.spin} /> : <Download size={16} />}
            PDF 저장
          </button>
          <button type="button" onClick={onClose} aria-label={copy.modalCloseAria}>
            <X size={16} />
            닫기
          </button>
        </div>
      </header>

      <div className={styles.modalBody}>
        <ExpertCharacterStage character="hanbi" mood={hanbiOpen.mood} line={hanbiOpen.text} placement="result" locale={locale} />
        {mounted && !hasSeenQuote && (
          <QuoteWelcomeCard quote={pickWelcomeQuote(meta.person_a.name, meta.person_b.name)} />
        )}
        {/* ① 한 줄 요약 → ② 8축 별점 → ③ 핵심 인사이트 → ④ 기존 지표·비교 → ⑤ 근거 → ⑥ 전체 해설 */}
        {result.headline && <HeadlineSection headline={result.headline} meta={meta} />}
        <CompatSummaryHeader meta={meta} />
        {meta.axes && <AxisStarSection axes={meta.axes} notes={result.scoreNotes} />}
        {result.insight && (
          <SukuyoReveal><InsightSection insight={result.insight} /></SukuyoReveal>
        )}
        {completed && <MasterKeyCut master="hanbi" tone="night" locale={locale} />}
        <section className={styles.detailDisclosure} aria-label={copy.detailDisclosureAria}>
          <button
            type="button"
            aria-expanded={detailOpen}
            aria-controls="compat-detail-panel"
            className={styles.detailToggleButton}
            onClick={() => setDetailOpen((prev) => !prev)}
          >
            {detailOpen ? "상세 해설 접기" : `자세히 보기 · ${chapterEntries.length}장 전체 해설`}
          </button>
          {!detailOpen && (
            <nav className={styles.chapterNav} aria-label={`${chapterEntries.length}장 미리보기 — 눌러서 펼치기`}>
              {chapterEntries.map(([key, section], index) => (
                <button
                  key={key}
                  type="button"
                  className={styles.chapterChip}
                  onClick={() => { setDetailOpen(true); openChapter(index); }}
                  aria-label={`${index + 1}장 ${section.title} 펼치기`}
                >
                  <span aria-hidden="true">{SECTION_ICONS[key] || "✦"}</span>
                  {index + 1}장
                </button>
              ))}
            </nav>
          )}
          <div id="compat-detail-panel" hidden={!detailOpen}>
            {planV2 && chapterEntries.length > 1 && (
              <nav className={styles.chapterToc} aria-label="상담 차례">
                <p className={styles.chapterTocHead}>차례 · {SUKUYO_COMPAT_SPEAKER}</p>
                <ol>
                  {chapterEntries.map(([key, section], index) => (
                    <li key={key}>
                      <button type="button" onClick={() => openChapter(index)} aria-current={index === activeChapter ? "true" : undefined}>
                        <span>{index + 1}</span>{section.title}
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <nav className={styles.chapterNav} aria-label={copy.chapterNavAria}>
              {chapterEntries.map(([key, section], index) => (
                <button
                  key={key}
                  type="button"
                  className={`${styles.chapterChip}${index === activeChapter ? ` ${styles.chapterChipActive}` : ""}`}
                  onClick={() => openChapter(index)}
                  aria-current={index === activeChapter ? "true" : undefined}
                  aria-label={`${index + 1}장 ${section.title}`}
                >
                  <span aria-hidden="true">{SECTION_ICONS[key] || "✦"}</span>
                  {index + 1}장
                </button>
              ))}
            </nav>
            <PagedResultViewer
              pages={chapterEntries.map(([key, section], index) => ({
                id: key,
                label: `${index + 1}장`,
                content: <ChapterReadingArticle sectionKey={key} section={section} chapterLabel={chapterLabel(index)} speak />,
              }))}
              deckLabel={`달빛 궁합 ${chapterEntries.length}장 해설`}
              className={styles.pagedViewer}
              pageClassName={styles.pagedPage}
              viewAll={chapterViewAll}
              onViewAllChange={setChapterViewAll}
              activePage={activeChapter}
              onPageChange={setActiveChapter}
            />
          </div>
        </section>
        <ResultReference>
          {basis && <AnalysisBasisPanel basis={basis} />}
          <ScoreDetailSection scores={meta.scores} />
          <CompareSection a={meta.person_a} b={meta.person_b} />
        </ResultReference>
        {completed && <RecommendationResult service="sukuyo-compatibility-ai" practiceTags={sukuyoCompatAdviceTopics(result.sections)}/>}
      </div>

      {/* PDF 저장용 전체 렌더 — 화면 밖에 배치해 html2canvas 캡처에만 사용 */}
      <div id="compat-result-body" className={styles.pdfSource} aria-hidden="true">
        <section className={`${styles.coverSection} ${styles.pdfPage} ${styles.pdfCoverPage}`} data-pdf-section>
          <div className={styles.pdfMoonImage} aria-hidden="true">
            <span />
          </div>
          <div className={styles.pdfCoverDate}>{new Date().toLocaleDateString(INTL_LOCALE_BY_LOADING_LOCALE[getCurrentLoadingLocale()])}</div>
          <div className={styles.starPair}>
            <StarCard person={meta.person_a} />
            <div className={styles.relationBridge}>
              <span>{meta.relation.type_a_to_b.match(/\((.)\)/)?.[1] || "合"}</span>
              <em>{meta.relation.type_a_to_b}</em>
            </div>
            <StarCard person={meta.person_b} />
          </div>
          <div className={styles.pdfCoverScore}>
            <span>종합 궁합</span>
            <strong>{meta.scores.total}</strong>
            <em>/ 100</em>
          </div>
        </section>

        {/* 🔴 PDF 캡처 경로에는 forceVisible 을 준다 — 안 그러면 리빌 섹션이 백지로 저장된다. */}
        {(result.headline || meta.axes || result.insight) && (
          <section className={`${styles.chartSection} ${styles.pdfPage}`} data-pdf-section>
            {result.headline && <HeadlineSection headline={result.headline} meta={meta} />}
            {meta.axes && <AxisStarSection axes={meta.axes} notes={result.scoreNotes} forceVisible />}
            {result.insight && <InsightSection insight={result.insight} />}
          </section>
        )}

        <section className={`${styles.chartSection} ${styles.pdfPage}`} data-pdf-section>
          <h2>궁합 분석 차트</h2>
          <ScoreRadarChart scores={meta.scores} />
          <div className={styles.totalBadge}>
            <span>종합 궁합</span>
            <strong>{meta.scores.total}</strong>
            <em>/ 100</em>
          </div>
          <ScoreBarChart scores={meta.scores} />
          <TraitCompareTable a={meta.person_a} b={meta.person_b} />
        </section>

        {readingPages.map((group, pageIndex) => (
          <section key={pageIndex} className={`${styles.pdfPage} ${styles.pdfReadingPage}`} data-pdf-section>
            {group.map(([key, section]) => (
              <ChapterReadingArticle key={key} sectionKey={key} section={section} />
            ))}
          </section>
        ))}

        <footer className={`${styles.modalFooter} ${styles.pdfPage} ${styles.pdfFooterPage}`} data-pdf-section>
          <strong>꿀꿀운세</strong>
          <span>숙요점 궁합 · {new Date().toLocaleDateString(INTL_LOCALE_BY_LOADING_LOCALE[getCurrentLoadingLocale()])}</span>
          <p>이 해석은 숙요점 상징 체계를 바탕으로 관계의 흐름을 비추는 참고용 상담입니다. 현실의 선택, 동의, 경계, 건강과 법률·재정 판단은 당사자의 충분한 대화와 전문 검토를 함께 따라야 합니다.</p>
        </footer>
      </div>
    </div>, document.body,
  );
}

function FormProgressIndicator({ filled, total }: { filled: number; total: number }) {
  const percent = Math.round((filled / total) * 100);
  return (
    <div className={styles.progressBar} role="status" aria-live="polite">
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ transform: `scaleX(${percent / 100})` }} />
      </div>
      <span className={styles.progressLabel}>{filled}/{total}명 생년월일 입력됨</span>
    </div>
  );
}

type RecentConsultation = {
  id: string;
  personAName: string;
  personAShuku: string;
  personBName: string;
  personBShuku: string;
  relationType: string;
  updatedAt?: string;
};

export default function SukuyoCompatibilityAiClient({paymentSurface="web",draftOwner="",ProfilePicker,TossPrice,recoverPurchase}:{paymentSurface?:"web"|"toss";draftOwner?:string;ProfilePicker?:ComponentType<{onSelect:(seed:AiPrefillSeed)=>void;id:string}>;TossPrice?:ComponentType<{onPrice:(selection:TossTeaPriceSelection|null)=>void}>;recoverPurchase?:(input:Record<string,unknown>,key:string)=>Promise<void>} = {}) {
  const locale = useSukuyoCompatLocale();
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => { setClientReady(true); }, []);
  const copy = getSukuyoCompatCopy(locale);
  // 서한비 — enabled 를 끄면 기존 예화 씬과 문구만 남는다.
  const hanbiOn = isExpertCharacterEnabled("hanbi");
  const hanbiGreet = getExpertLine("hanbi", "hero", locale);
  const hanbiEmpty = getExpertLine("hanbi", "empty", locale);
  const hanbiError = getExpertLine("hanbi", "error", locale);
  const reduceMotion = useReducedMotion() === true;
  const draft = useRef<{personA:PersonForm;personB:PersonForm}|null>(null);
  if (paymentSurface === "toss" && draft.current === null && typeof window !== "undefined") {
    try { draft.current = readSukuyoDraft(window.sessionStorage,{id:draftOwner}) as {personA:PersonForm;personB:PersonForm}|null; } catch { /* Optional local draft. */ }
  }
  const [personA, setPersonA] = useState<PersonForm>(() => paymentSurface === "toss" ? draft.current?.personA || { ...EMPTY_PERSON } : buildInitialPersonA());
  const [personB, setPersonB] = useState<PersonForm>(() => paymentSurface === "toss" ? draft.current?.personB || { ...EMPTY_PERSON } : { ...EMPTY_PERSON });
  const [tossPrice, setTossPrice] = useState<TossTeaPriceSelection|null>(null);
  const tossCheckRevision = useRef(0);
  const relationshipType = "연인";
  const topic = "전체 궁합";
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [directRecord,setDirectRecord]=useState(()=>paymentSurface === "toss" && typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("cid")));
  const [checkingRecord,setCheckingRecord]=useState(directRecord);
  const [webRecordId,setWebRecordId]=useState("");
  const [checkingHistory,setCheckingHistory]=useState(paymentSurface !== "toss");
  const [retryRecord,setRetryRecord]=useState<{id:string;key:string;retryable:boolean}|null>(null);
  // 서버가 계산한 두 별의 근거 — 대기 화면이 실제 값을 단계별로 보여 준다.
  const [basis, setBasis] = useState<AnalysisBasis | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [recentList, setRecentList] = useState<RecentConsultation[]>([]);
  const [phase, setPhase] = useState<"idle" | "access" | "payment" | "start" | "chat">("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // 2026-11-20 R10: 생성 실패를 다시 시도로 보류한 건(웹 결제) — 무료 다시 시도·환불 요청 버튼을 보인다.
  const [retryHold, setRetryHold] = useState<ExpertRetryHold | null>(null);
  const submitKeyRef = useRef("");
  // busy 는 phase 파생값이라 React state 갱신 전에 같은 틱의 두 번째 클릭이 그대로 통과한다.
  // 그러면 생성 요청이 두 번 나가고, 서버의 startLocks 는 인메모리라 다른 isolate 로 갈리면
  // 그룹 6개 생성이 통째로 두 번 돈다. 다른 AI 클라이언트가 쓰는 ref 락 패턴을 맞춘다.
  const submitLockRef = useRef(false);
  const pendingGenerationRef = useRef<{ key: string; body: Record<string, unknown>; access: Record<string, unknown>; sessionId?: string } | null>(null);
  const [resumeEpoch, setResumeEpoch] = useState(0);
  const captureDeliveryScope = usePaidDeliveryScope(() => {
    pendingGenerationRef.current = null; submitKeyRef.current = ""; submitLockRef.current = false;
    if(paymentSurface === "toss"){tossCheckRevision.current++;setPersonA({...EMPTY_PERSON});setPersonB({...EMPTY_PERSON});setTossPrice(null);setResultOpen(false);setRetryRecord(null);setCheckingRecord(false);}
    setConsultation(null); setRecentList([]); setError(""); setNotice(""); setRetryHold(null); setPhase("idle"); setResumeEpoch(value => value + 1);
  });
  const { seed: profileSeed, seedVersion } = useAiProfileSeed({enabled:paymentSurface !== "toss"});
  const formTouchedRef = useRef(false);
  useRestoreInput(paymentSurface !== "toss", FEATURE_KEY, "#sukuyo-consultation-form", { personA, personB }, restored => {
    formTouchedRef.current = true;
    setPersonA(restored.personA);
    setPersonB(restored.personB);
  });

  useEffect(()=>{
    if(paymentSurface !== "toss" || !draftOwner || typeof window === "undefined")return;
    const user=getAuthState().user,owner=String(user?.id||user?.userId||user?._id||user?.uid||"");
    if(owner!==draftOwner)return;
    try{saveSukuyoDraft(window.sessionStorage,{id:draftOwner},personA,personB);}catch{/* Optional local draft. */}
  },[paymentSurface,draftOwner,personA,personB]);

  // 서버에서 프로필 카드가 뒤늦게 도착해도, 사용자가 입력을 시작하기 전이라면 본인(나의 별) 폼에 반영
  useEffect(() => {
    if (paymentSurface === "toss" || !profileSeed) return;
    setPersonA((prev) => (formTouchedRef.current ? prev : applyProfileSeedToPerson(prev, profileSeed)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedVersion]);


  const busy = phase === "access" || phase === "payment" || phase === "start";
  // 새 생성이 시작되면 이전 보류 안내를 내린다(다시 시도 성공·새 상담 모두).
  useEffect(() => { if (phase === "start") setRetryHold(null); }, [phase]);
  const consultationType: ConsultationType = "compatibility";
  const result = useMemo(() => latestAssistantJson(consultation), [consultation]);
  const [fallbackViewAll, setFallbackViewAll] = usePagedViewerMode("sukuyoCompatFallbackViewerV1");
  const fallbackPages = useMemo<ResultViewerPage[]>(
    () => (consultation && !result ? buildFallbackReadingPages(consultation) : []),
    [consultation, result],
  );

  useEffect(() => {
    if (result) setResultOpen(true);
  }, [result]);

  useEffect(()=>{
    if(paymentSurface !== "toss")return;
    const onBack=(event:Event)=>{
      if(resultOpen){event.preventDefault();setResultOpen(false);return;}
      if(busy){event.preventDefault();setNotice("상담을 확인하고 있어요. 잠시 후 다시 시도해 주세요.");return;}
      if(consultation){event.preventDefault();setConsultation(null);setDirectRecord(false);setRetryRecord(null);setError("");setNotice("");try{const url=new URL(window.location.href);url.searchParams.delete("cid");window.history.replaceState(null,"",url.pathname+url.search+url.hash);}catch{/* The saved record remains available. */}}
    };
    window.addEventListener("code-destiny:toss-back",onBack);
    return()=>window.removeEventListener("code-destiny:toss-back",onBack);
  },[paymentSurface,resultOpen,busy,consultation]);

  function rememberConsultationUrl(id: string) {
    if (!id || typeof window === "undefined") return;
    try {
      if (paymentSurface === "toss") {
        window.history.replaceState(null, "", tossExpertResultHref('sukuyo',id));
        return;
      }
      const url = new URL(window.location.href);
      url.searchParams.set("cid", id);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // URL 갱신 실패는 무시
    }
  }

  useEffect(() => {
    let cancelled = false; const ownerCurrent = captureDeliveryScope(), revision = tossCheckRevision.current;
    const linkedRecord = new URLSearchParams(window.location.search).get("cid");
    if (paymentSurface !== "toss" && linkedRecord) setWebRecordId(linkedRecord);
    const isCurrent = () => ownerCurrent() && (paymentSurface !== "toss" || revision === tossCheckRevision.current);
    void (async () => {
      if (submitLockRef.current) return;
      const response = await authFetch("/api/sukuyo-compatibility-ai/result").catch(() => null);
      const data = response ? await response.json().catch(() => ({})) : {};
      if (cancelled || !isCurrent()) return;
      const denied=paymentSurface === "toss" ? tossSukuyoFailure(response?.status||0,data) : "";
      if(denied === "LOGIN_REQUIRED" || denied === "ACCESS_DENIED"){
        tossCheckRevision.current++;pendingGenerationRef.current=null;setConsultation(null);setRecentList([]);setResultOpen(false);setRetryRecord(null);setCheckingRecord(false);setError(sukuyoErrorText(denied,"toss"));return;
      }
      if (Array.isArray(data.consultations)) setRecentList(data.consultations);
      const cid = paymentSurface === "toss" ? data.pendingSessionId || linkedRecord : linkedRecord || data.pendingSessionId;
      setCheckingHistory(false);
      if (cid) void loadRecentConsultation(cid);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeEpoch, captureDeliveryScope]);
  useEffect(() => {
    const resume = () => { if (!document.hidden) setResumeEpoch(value => value + 1); };
    window.addEventListener("online", resume); document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume); window.addEventListener("focus", resume);
    return () => {
      window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume); window.removeEventListener("focus", resume);
    };
  }, []);
  useEffect(()=>{
    if(paymentSurface!=="toss")return;
    const onHistory=()=>{setDirectRecord(Boolean(new URLSearchParams(window.location.search).get("cid")));setRetryRecord(null);};
    window.addEventListener("popstate",onHistory);return()=>window.removeEventListener("popstate",onHistory);
  },[paymentSurface]);

  // 궁합 초대(?cp=) — 공유자(A)의 생일을 상대 칸(personB)에 자동 채움. base64url(JSON), share.js 인코드와 대칭.
  useEffect(() => {
    let cp = "";
    try {
      cp = new URLSearchParams(window.location.search).get("cp") || "";
    } catch {
      return;
    }
    if (!cp) return;
    try {
      let s = cp.replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      const inv = JSON.parse(decodeURIComponent(escape(atob(s)))) as {
        n?: string; y?: number; m?: number; d?: number; h?: number; mi?: number; c?: string;
      };
      if (!inv || !inv.y || !inv.m || !inv.d) return;
      const pad = (n: number) => String(n).padStart(2, "0");
      const hasTime = inv.h != null && inv.mi != null;
      setPersonB((prev) => ({
        ...prev,
        name: inv.n ? String(inv.n).slice(0, 20) : prev.name,
        birthDate: `${inv.y}-${pad(Number(inv.m))}-${pad(Number(inv.d))}`,
        birthTime: hasTime ? `${pad(Number(inv.h))}:${pad(Number(inv.mi))}` : prev.birthTime,
        birthTimeUnknown: hasTime ? false : prev.birthTimeUnknown,
        calendarType: (inv.c === "lunar" || inv.c === "lunar_leap" ? "lunar" : "solar") as CalendarType,
      }));
    } catch {
      // 초대 파싱 실패는 조용히 무시
    }
  }, []);

  // 결제는 그대로 보류됐다 — 같은 건을 이 화면에서 무료로 다시 시도하거나 환불을 요청한다(새 결제·차감 없음). Toss 는 기존 흐름.
  function heldRetryOf(data: unknown, id: string) {
    return paymentSurface === "toss" ? null : expertRetryHoldOf(data, id);
  }
  function showHeldRetry(hold: ExpertRetryHold) {
    pendingGenerationRef.current = null; submitKeyRef.current = "";
    rememberConsultationUrl(hold.sessionId);
    setRetryHold(hold); setError(""); setNotice(""); setPhase("idle");
  }

  async function loadRecentConsultation(id: string) {
    if (submitLockRef.current) return;
    const ownerCurrent = captureDeliveryScope(),revision=paymentSurface === "toss" ? ++tossCheckRevision.current : 0;
    const isCurrent=()=>ownerCurrent()&&(paymentSurface !== "toss" || revision===tossCheckRevision.current);
    submitLockRef.current = true;
    if(paymentSurface === "toss"){setConsultation(null);setResultOpen(false);setRetryRecord(null);setCheckingRecord(true);setError("");}
    else { setWebRecordId(id); setCheckingRecord(true); setError(""); }
    try {
      const response = await authFetch(`/api/sukuyo-compatibility-ai/result?id=${encodeURIComponent(id)}`);
      const data = await response.json().catch(() => ({})) as StartResult;
      if (!isCurrent()) return;
      const denied=paymentSurface === "toss" ? tossSukuyoFailure(response.status,data) : "";
      if(denied === "LOGIN_REQUIRED" || denied === "ACCESS_DENIED" || denied === "ORDER_REFUNDED")throw new Error(denied);
      const savedHold = !data.ok && "retry" in data ? heldRetryOf(data, id) : null;
      if (savedHold) { showHeldRetry(savedHold); return; }
      if (!data.ok) throw new Error(data.reason || "SERVER_ERROR");
      if(paymentSurface === "toss" && data.status === "generation_failed"){
        if(typeof data.sessionId!=="string" || !/^[0-9a-f]{24}$/i.test(data.sessionId) || typeof data.idempotencyKey!=="string" || !data.idempotencyKey)throw new Error("RESULT_MISMATCH");
        setRetryRecord({id:data.sessionId,key:data.idempotencyKey,retryable:data.retryable===true});return;
      }
      if (data.consultation) { setConsultation(data.consultation); rememberConsultationUrl(id); }
      if (response.status === 202) await startConsultation(data.idempotencyKey || data.consultation?.idempotencyKey || submitKeyRef.current || makeIdempotencyKey(), {}, true, { resumeSessionId: id });
    } catch (error) { if (isCurrent()) { const code=error instanceof Error?error.message:"NETWORK_ERROR";if(paymentSurface === "toss"){setConsultation(null);setResultOpen(false);pendingGenerationRef.current=null;}setError(paymentSurface === "toss"?sukuyoErrorText(code,"toss"):code);setPhase("idle"); } }
    finally { if (ownerCurrent()) {submitLockRef.current = false;setCheckingRecord(false);} }
  }

  useEffect(() => {
    document.body.classList.add(styles.fullscreenBody);
    return () => document.body.classList.remove(styles.fullscreenBody);
  }, []);

  const phaseText = useMemo(() => {
    if (phase === "access") return "달빛 상담 준비를 확인하고 있습니다";
    if (phase === "payment") return "결제창을 확인해 주세요";
    if (phase === "start") return "숙요점 상담문을 생성하고 있습니다";
    return "";
  }, [phase]);

  const hiddenQuestion = useMemo(() => {
    const a = personA.name.trim() || "나";
    const b = personB.name.trim() || "상대";
    return `${a}와 ${b}의 숙요점 궁합을 본명숙, 관계 유형, 갈등, 시기, 관계 처방까지 전체적으로 읽어 주세요.`;
  }, [personA.name, personB.name]);

  const payload = useMemo(() => ({
    consultationType,
    userName: personA.name,
    gender: personA.gender,
    birthDate: personA.birthDate,
    birthTime: personA.birthTimeUnknown ? "" : personA.birthTime,
    calendarType: personA.calendarType,
    partnerName: consultationType === "compatibility" ? personB.name : "",
    partnerGender: consultationType === "compatibility" ? personB.gender : "",
    partnerBirthDate: consultationType === "compatibility" ? personB.birthDate : "",
    partnerBirthTime: consultationType === "compatibility" ? (personB.birthTimeUnknown ? "" : personB.birthTime) : "",
    isLeapMonth: personA.calendarType === "lunar" && Boolean(personA.isLeapMonth),
    partnerIsLeapMonth: personB.calendarType === "lunar" && Boolean(personB.isLeapMonth),
    partnerCalendarType: consultationType === "compatibility" ? personB.calendarType : "",
    relationshipType,
    topic,
    question: hiddenQuestion,
    locale: "ko",
    serviceType: "sukyo-ai-consultation",
  }), [consultationType, personA, personB, relationshipType, topic, hiddenQuestion]);

  function resetAttempt() {
    if (busy || pendingGenerationRef.current) return;
    submitKeyRef.current = "";
    setError("");
    setNotice("");
    setConsultation(null);
  }

  function updatePerson(target: "a" | "b", patch: Partial<PersonForm>) {
    formTouchedRef.current = true;
    resetAttempt();
    if (target === "a") setPersonA((current) => ({ ...current, ...patch }));
    if (target === "b") setPersonB((current) => ({ ...current, ...patch }));
  }

  function validatePayload() {
    if (!personA.birthDate || !personA.gender || !personA.calendarType) return false;
    if (consultationType === "compatibility" && (!personB.birthDate || !personB.gender || !personB.calendarType)) return false;
    return Boolean(topic && (consultationType === "personal" || relationshipType));
  }

  function getPersonValidationMessage(target: "a" | "b", value: PersonForm) {
    const owner = target === "a" ? "내" : "상대의";
    if (!value.birthDate) return `${owner} 생년월일을 입력해 주세요.`;
    if (!value.gender) return `${owner} 성별을 선택해 주세요.`;
    if (!value.calendarType) return `${owner} 달력 기준을 선택해 주세요.`;
    return "";
  }

  function getPayloadValidationMessage() {
    return getPersonValidationMessage("a", personA) || getPersonValidationMessage("b", personB) || ERROR_TEXT.INVALID_INPUT;
  }

  const personAComplete = !getPersonValidationMessage("a", personA);
  const personBComplete = !getPersonValidationMessage("b", personB);
  const bothComplete = personAComplete && personBComplete;
  const filledCount = (personA.birthDate ? 1 : 0) + (personB.birthDate ? 1 : 0);
  const filledPercent = Math.round((filledCount / 2) * 100);

  // 🔴 payloadOverride: 결제 복귀 재개는 새 문서라 위 useMemo payload 가 기본 폼으로 되살아나 있다.
  //    재개 경로는 결제 직전에 굳혀 둔 입력을 그대로 넘겨야 다른 사람의 궁합이 생성되지 않는다.
  async function startConsultation(idempotencyKey: string, access: Record<string, unknown>, paymentWasRequired = false, payloadOverride?: Record<string, unknown>, explicitRetry = false) {
    const ownerCurrent = captureDeliveryScope(),revision=tossCheckRevision.current;
    const isCurrent=()=>ownerCurrent()&&(paymentSurface !== "toss" || revision===tossCheckRevision.current);
    pendingGenerationRef.current = { key: idempotencyKey, body: payloadOverride || payload, access };
    setPhase("start");
    let failures = 0;
    for (let wave = 0; wave < 20; wave++) {
      if (!isCurrent()) return false;
      if (document.hidden) { setPhase("idle"); return false; }
      const pending = pendingGenerationRef.current;
      if (!pending) return false;
      let started: { status: number; data: StartResult };
      try {
        const requestBody=pending.sessionId ? { resumeSessionId: pending.sessionId } : { ...pending.body, ...pending.access, idempotencyKey };
        if(explicitRetry){Object.assign(requestBody,{retryGeneration:true});explicitRetry=false;}
        started = await postJson<StartResult>("/api/sukuyo-compatibility-ai/generate", requestBody, idempotencyKey);
      } catch (error) {
        if (!isCurrent()) return false;
        if (++failures > 2) throw error;
        await sleep(failures * 1500); continue;
      }
      if (!isCurrent()) return false;
      const { status, data } = started;
      const denied=paymentSurface === "toss"?tossSukuyoFailure(status,data):"";
      if(denied === "LOGIN_REQUIRED" || denied === "ACCESS_DENIED" || denied === "ORDER_REFUNDED"){
        tossCheckRevision.current++;pendingGenerationRef.current=null;setConsultation(null);setResultOpen(false);throw new Error(denied);
      }
      const sessionId = data.sessionId || data.consultation?.id || (/^[0-9a-f]{24}$/i.test(data.resultId || "") ? data.resultId : "");
      if (sessionId) { pending.sessionId = sessionId; rememberConsultationUrl(sessionId); }
      if (status === 503 && data.reason === "RESULT_STORAGE_UNAVAILABLE" && ++failures <= 2) { await sleep(failures * 1500); continue; }
      // 2026-11-20 R10: 웹 결제 건 생성 실패를 서버가 무료 다시 시도로 보류했다(환불 전).
      const startHold = !data.ok && "retry" in data ? heldRetryOf(data, sessionId || "") : null;
      if (startHold) { showHeldRetry(startHold); return false; }
      if (!data.ok) throw new Error(status === 402 && paymentWasRequired ? "PAYMENT_VERIFY_FAILED" : data.reason || "SERVER_ERROR");
      failures = 0;
      if (data.consultation) setConsultation(data.consultation);
      if (data.reviewRequired) {
        setNotice("저장된 내용은 보관되어 있어요. 나머지 상담을 확인할 수 있도록 고객센터에 문의해 주세요.");
        setPhase("idle");
        return false;
      }
      if (status !== 202 && data.consultation && (!data.consultation.status || data.consultation.status === "completed")) {
        if(paymentSurface === "toss" && typeof window !== "undefined")try{clearSukuyoDraft(window.sessionStorage,{id:draftOwner});}catch{/* Optional local draft. */}
        pendingGenerationRef.current = null; submitKeyRef.current = ""; setError(""); setNotice(""); setPhase("idle"); return true;
      }
      setNotice("완성된 내용을 저장했습니다. 다음 장을 이어서 작성하고 있어요.");
      if (data.status === "generating") await sleep(3000);
    }
    setPhase("idle"); return false;
  }

  async function retrySavedConsultation(){
    if(!retryRecord?.retryable || submitLockRef.current || busy)return;
    const current=captureDeliveryScope(),record=retryRecord;submitLockRef.current=true;setRetryRecord(null);setError("");setNotice("");
    try{await startConsultation(record.key,{},true,{resumeSessionId:record.id},true);}
    catch(caught){if(current()){const code=caught instanceof TypeError?"NETWORK_ERROR":caught instanceof Error?caught.message:"SERVER_ERROR";setError(sukuyoErrorText(code,"toss"));setPhase("idle");}}
    finally{if(current())submitLockRef.current=false;}
  }

  // 모바일 PortOne 리다이렉트로 runSubmit 의 await 가 죽은 뒤, 복귀한 새 문서에서 생성을 이어받는다.
  // 🔴 게이트를 다시 타지 않고 게이트 없는 코어(startConsultation)를 원래 idempotencyKey 로 부른다.
  const buildResume = usePaidResume(FEATURE_KEY, async (args, grant) => {
    const isCurrent = captureDeliveryScope();
    const idempotencyKey = typeof args.idempotencyKey === "string" ? args.idempotencyKey : "";
    const restored = unpackPaidResumeArg<Record<string, unknown>>(args.payload);
    if (!idempotencyKey || !restored) return false;
    submitLockRef.current = true;
    submitKeyRef.current = idempotencyKey;
    setError("");
    setNotice("");
    try {
      const payment = extractPayment(grant?.payload, idempotencyKey);
      return await startConsultation(idempotencyKey, { ...payment, billingGate: asRecord(grant?.payload) }, true, restored);
    } catch (caught) {
      if (!isCurrent()) return false;
      const code = caught instanceof TypeError ? "NETWORK_ERROR" : caught instanceof Error ? caught.message : "SERVER_ERROR";
      setError(sukuyoErrorText(code,paymentSurface));
      setPhase("idle");
      return false;
    } finally {
      if (isCurrent()) submitLockRef.current = false;
    }
  });

  async function handleSubmit() {
    if (submitLockRef.current || busy) return;
    if(paymentSurface === "toss" && recoverPurchase){
      const user=getAuthState().user,owner=String(user?.id||user?.userId||user?._id||user?.uid||"");
      if(!owner||owner!==draftOwner){setError(sukuyoErrorText("LOGIN_REQUIRED","toss"));return;}
      if(!validatePayload()){setError(getPayloadValidationMessage());return;}
      const current=captureDeliveryScope(),key=submitKeyRef.current||makeIdempotencyKey();submitKeyRef.current=key;submitLockRef.current=true;setError("");setNotice("");setPhase("access");
      try{await recoverPurchase(payload,key);}catch(caught){if(current()){const code=caught instanceof TypeError?"NETWORK_ERROR":caught instanceof Error?caught.message:"SERVER_ERROR";setError(sukuyoErrorText(code,"toss"));}}
      finally{if(current()){submitLockRef.current=false;setPhase("idle");}}
      return;
    }
    if(paymentSurface === "toss" && !pendingGenerationRef.current){
      const user=getAuthState().user,owner=String(user?.id||user?.userId||user?._id||user?.uid||"");
      if(!tossPrice||tossPrice.owner!==owner||tossPrice.featureKey!==FEATURE_KEY){setError("상담 가격을 확인한 뒤 다시 시작해 주세요.");return;}
      rememberTossTeaPrice(tossPrice);
    }
    const isCurrent = captureDeliveryScope();
    submitLockRef.current = true;
    try {
      await runSubmit();
    } finally {
      if(paymentSurface === "toss")rememberTossTeaPrice(null);
      if (isCurrent()) submitLockRef.current = false;
    }
  }

  async function runSubmit() {
    const isCurrent = captureDeliveryScope();
    const pending = pendingGenerationRef.current;
    if (pending) {
      try { await startConsultation(pending.key, pending.access, true, pending.sessionId ? { resumeSessionId: pending.sessionId } : pending.body); }
      catch (error) { if (isCurrent()) { const code = error instanceof TypeError ? "NETWORK_ERROR" : error instanceof Error ? error.message : "SERVER_ERROR"; setError(sukuyoErrorText(code,paymentSurface)); setPhase("idle"); } }
      return;
    }
    const previewState = paymentSurface === "toss" ? null : readDevPreviewState();
    if (previewState) {
      setPhase("start");
      const preview = buildSukuyoCompatibilityPreviewPayload(previewState);
      if (preview.ok) {
        setConsultation(preview.consultation as Consultation);
        if (preview.consultation.id) rememberConsultationUrl(preview.consultation.id);
        setError("");
        setNotice("");
      } else {
        setError(ERROR_TEXT[preview.reason] || ERROR_TEXT.LLM_FAILED);
      }
      setPhase("idle");
      return;
    }
    if (!validatePayload()) {
      setError(getPayloadValidationMessage());
      return;
    }
    const idempotencyKey = submitKeyRef.current || makeIdempotencyKey();
    submitKeyRef.current = idempotencyKey;
    setError("");
    setNotice("");
    setPhase("access");
    // 근거는 결제/생성과 무관한 순수 계산이라 기다리지 않고 병렬로 받는다(실패하면 null이라 흐름을 막지 않는다).
    void fetchAnalysisBasis("/api/sukuyo-compatibility-ai/basis", payload).then(value=>{if(isCurrent())setBasis(value);}).catch(()=>{});
    beginPaidFeatureGateCheck({
      featureKey: FEATURE_KEY,
      requestId: idempotencyKey,
      title: "이용권 확인",
      reason: "숙요점 궁합 전문가 상담",
      paymentMode: "MEMBERSHIP_PASS",
    });
    // 이용권 판정(unlock-status)을 아래 접근 확인 왕복과 겹쳐 돌린다 — 결제 게이트가 같은 키로 재사용해 직렬 왕복이 1회 준다.
    if(paymentSurface !== "toss")void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey));
    try {
      // 이용권 확인 앞단의 일시적 DB 장애(503 DB_DEGRADED 등)는 재시도로 흡수한다 — 하드 실패로 굳지 않게.
      const { status, data } = await runAccessCheckWithTransientRetry(
        () => postJson<EnsureAccessResult>(
          "/api/sukuyo-compatibility-ai/prepare",
          { ...payload, idempotencyKey },
          idempotencyKey,
        ),
        { onRetry: () => setNotice("연결이 잠시 불안정해요. 이용권을 다시 확인하는 중입니다.") },
      );
      if (!isCurrent()) return;
      const accessFailure=paymentSurface === "toss"?tossSukuyoFailure(status,data):"";
      if(accessFailure === "LOGIN_REQUIRED" || accessFailure === "ACCESS_DENIED")throw new Error(accessFailure);
      if (data.ok) {
        completePaidFeatureGateCheck({
          featureKey: FEATURE_KEY,
          requestId: idempotencyKey,
          title: "이용권 확인 완료",
          reason: "숙요점 궁합 전문가 상담",
          paymentMode: "MEMBERSHIP_PASS",
          message: "이용권 확인이 끝났습니다. 인연의 흐름을 읽고 있습니다.",
        });
        await startConsultation(idempotencyKey, { accessToken: data.accessToken, accessType: data.accessType });
        return;
      }
      const denied = data as Exclude<EnsureAccessResult, { ok: true }>;
      if (denied.reason === "LOGIN_REQUIRED") throw new Error("LOGIN_REQUIRED");
      if (denied.reason === "INVALID_INPUT") throw new Error("INVALID_INPUT");
      // 재시도를 소진하고도 일시적 장애가 지속되면, dead-end 대신 결제창(단건+월정석)을 연다(요구사항: 이용권 확인
      // 실패 시 무조건 결제창). runBillingCoinGate가 billing.js coin-gate로 pass를 재검사(W2 재시도)해 처리한다.
      const passGateDegraded = isRetriableResultPollFailure(status, denied);
      if (!passGateDegraded && denied.reason !== "PAYMENT_REQUIRED") throw new Error(toText(denied.reason) || "SERVER_ERROR");
      setNotice(paymentSurface === "toss" ? "토스에서 결제 정보를 확인해 주세요." : ERROR_TEXT.PAYMENT_REQUIRED);
      setPhase("payment");
      const paymentPayload = asRecord("paymentPayload" in denied ? denied.paymentPayload : {});
      const runtimeResult = await runBillingCoinGate({
        ...buildBillingGateInput(paymentPayload, idempotencyKey),
        resume: buildResume({ idempotencyKey, payload: packPaidResumeArg(payload) }),
      });
      if (!isCurrent()) return;
      if (!isPaymentGranted(runtimeResult)) {
        const runtimeCode = String(runtimeResult.error?.code || "").toUpperCase();
        if(paymentSurface === "toss")throw new Error(tossSukuyoFailure(runtimeResult.status,runtimeResult.error)||"PAYMENT_VERIFY_FAILED");
        if (runtimeCode === "PAYMENT_CANCELLED") throw new Error("PAYMENT_CANCELLED");
        throw new Error("PAYMENT_VERIFY_FAILED");
      }
      const payment = extractPayment(runtimeResult, idempotencyKey);
      await startConsultation(idempotencyKey, { ...payment, billingGate: asRecord(runtimeResult.data) }, true);
    } catch (caught) {
      if (!isCurrent()) return;
      const code = caught instanceof TypeError ? "NETWORK_ERROR" : caught instanceof Error ? caught.message : "SERVER_ERROR";
      const paymentCancelled = code === "PAYMENT_CANCELLED";
      // 이용권/결제 단계 실패에만 "이용권" 제목을 쓴다 — LLM/서버 오류까지 이용권 실패로 보이던 오표기 방지.
      const entitlementFailure = paymentCancelled || code === "PAYMENT_VERIFY_FAILED" || code === "PAYMENT_REQUIRED" || code === "LOGIN_REQUIRED";
      // 일시적 접속 장애는 이용권/생성 결함이 아니므로 별도 문구로 안내한다.
      const isTransient = code === "TEMPORARY_UNAVAILABLE" || code === "NETWORK_ERROR";
      if(paymentSurface === "toss" && ["LOGIN_REQUIRED","ACCESS_DENIED","ORDER_REFUNDED"].includes(code)){tossCheckRevision.current++;pendingGenerationRef.current=null;setConsultation(null);setResultOpen(false);}
      setError(sukuyoErrorText(code,paymentSurface));
      failPaidFeatureGateCheck({
        featureKey: FEATURE_KEY,
        requestId: idempotencyKey,
        title: isTransient ? "잠시 후 다시 시도" : entitlementFailure ? "이용권 확인 실패" : "상담 생성 실패",
        reason: "숙요점 궁합 전문가 상담",
        paymentMode: "MEMBERSHIP_PASS",
        message: sukuyoErrorText(code,paymentSurface),
        cancelled: paymentCancelled,
      });
      setPhase("idle");
    }
  }

  const renderPersonFields = (target: "a" | "b", value: PersonForm) => {
    const prefix = target === "a" ? "self" : "partner";
    const owner = target === "a" ? "내" : "상대의";
    // 접힘 안으로 들어간 값이 조용히 사라진 것처럼 보이면 안 된다(프로필 카드 불러오기·?cp= 초대 링크가
    // 채워 주는 경로가 있다). summary 에 현재 값을 요약해 둔다. 기본값뿐이면 아무것도 보이지 않는다.
    const detailChips = [
      value.name.trim(),
      value.gender === "female" ? "여성" : value.gender === "male" ? "남성" : "",
      !value.birthTimeUnknown && value.birthTime ? value.birthTime : "",
      value.calendarType === "lunar" ? "음력" : "",
    ].filter(Boolean);
    return (
      <>
        {paymentSurface === "toss" ? ProfilePicker && <ProfilePicker id={`toss-sukuyo-profile-${target}`} onSelect={seed => { formTouchedRef.current = true; (target === "a" ? setPersonA : setPersonB)(applyProfileSeedToPerson({ ...EMPTY_PERSON }, seed)); }}/> : <SavedBirthProfilePicker label={target === "a" ? "나의 저장된 프로필" : "상대의 저장된 프로필"} disabled={busy} onSelect={seed => { formTouchedRef.current = true; (target === "a" ? setPersonA : setPersonB)(applyProfileSeedToPerson({ ...EMPTY_PERSON }, seed)); }} />}
        <div className={`${styles.field} ${styles.primaryField}`}>
          <label htmlFor={`${prefix}-birth-date`}>생년월일</label>
          <input id={`${prefix}-birth-date`} {...birthDateTextInputProps(value.birthDate, (nextBirthDate) => updatePerson(target, { birthDate: nextBirthDate }))} disabled={busy} />
          {!value.birthDate && <span className={styles.fieldHint}>{owner} 생년월일을 입력해 주세요.</span>}
        </div>
        <details className={styles.duoDetails}>
          <summary className={styles.duoSummary}>
            <span>조금 더 정확하게</span>
            {detailChips.length > 0 && <em>{detailChips.join(" · ")}</em>}
            <i aria-hidden="true">＋</i>
          </summary>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label htmlFor={`${prefix}-name`}>이름 또는 닉네임</label>
              <input
                id={`${prefix}-name`}
                value={value.name}
                onChange={(event) => updatePerson(target, { name: event.target.value })}
                maxLength={80}
                disabled={busy}
                placeholder={target === "a" ? "나를 부르는 이름" : "상대를 부르는 이름"}
                autoComplete="name"
              />
              <span className={styles.fieldHint}>이름을 입력하면 상담 문장이 더 자연스러워져요.</span>
            </div>
            <div className={styles.field}>
              <label htmlFor={`${prefix}-gender`}>성별</label>
              <select id={`${prefix}-gender`} value={value.gender} onChange={(event) => updatePerson(target, { gender: event.target.value })} disabled={busy}>
                <option value="">선택</option>
                <option value="female">여성</option>
                <option value="male">남성</option>
                <option value="unknown">비공개</option>
              </select>
            </div>
            <div data-moonlit-form="" className={styles.field}>
              <label htmlFor={`${prefix}-birth-time`}>
                출생시간 <span className={styles.labelOptional}>선택</span>
              </label>
              <div className={styles.segmented} role="group" aria-label={`${owner} 출생시간 인지 여부`}>
                <button
                  type="button"
                  className={value.birthTimeUnknown ? styles.segment : styles.segmentActive}
                  onClick={() => updatePerson(target, { birthTimeUnknown: false })}
                  disabled={busy}
                  aria-pressed={!value.birthTimeUnknown}
                >
                  시간 알아요
                </button>
                <button
                  type="button"
                  className={value.birthTimeUnknown ? styles.segmentActive : styles.segment}
                  onClick={() => updatePerson(target, { birthTimeUnknown: true, birthTime: "" })}
                  disabled={busy}
                  aria-pressed={value.birthTimeUnknown}
                >
                  시간 몰라요
                </button>
              </div>
              {!value.birthTimeUnknown && (
                <BirthTimeInput
                  id={`${prefix}-birth-time`}

                  value={value.birthTime}
                  onChange={(event) => updatePerson(target, { birthTime: event.target.value })}
                  disabled={busy}
                  className={styles.timeInputStandalone}
                />
              )}
              <span className={styles.fieldHint}>숙요점은 시간 없이도 봐요. 알면 조금 더 정밀해져요.</span>
            </div>
            <div className={styles.fieldWide}>
              <span>달력 기준</span>
              {value.calendarType === "lunar" && <label><input type="checkbox" checked={Boolean(value.isLeapMonth)} onChange={event => updatePerson(target, {isLeapMonth:event.target.checked})} disabled={busy}/> 윤달</label>}
              <div className={styles.segmented} role="group" aria-label={`${owner} 달력 기준`}>
                {(["solar", "lunar"] as CalendarType[]).map((calendarType) => (
                  <button
                    key={calendarType}
                    type="button"
                    className={value.calendarType === calendarType ? styles.segmentActive : styles.segment}
                    onClick={() => updatePerson(target, { calendarType })}
                    disabled={busy}
                    aria-pressed={value.calendarType === calendarType}
                  >
                    {calendarType === "solar" ? "양력" : "음력"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>
      </>
    );
  };

  return (
    <main className={styles.screen} data-sukuyo-ai-consultation data-duo-linked={bothComplete ? "true" : undefined} data-character={hanbiOn ? "hanbi" : undefined}>
      <div className={styles.threadLine} />
      <div className={styles.starField} aria-hidden="true" />
      {!consultation && locale === "ko" && paymentSurface !== "toss" && <div className={styles.productGuide}><CraftedProductDisclosure featureKey="sukuyo-compatibility-ai" /></div>}
      <section className={`${styles.shell} mx-auto w-full`}>
        <aside
          className={styles.visualPanel}
        >
          {hanbiOn ? (
            /* 입장 영상은 키아트 자리에 한 편만 — 문구보다 위에 둔다. 말풍선 옆 인사 무대는 스프라이트로 남는다. */
            <div className={styles.hanbiKeyArt}>
              <MasterRoomScene master="hanbi" shot="intro" />
            </div>
          ) : (
            <div className={styles.visualVeil} aria-hidden="true">
              <SukuyoYehwaScene />
            </div>
          )}
          <div
            className={styles.visualCopy}
          >
            <p className={styles.eyebrow}>
              <SukuyoMoonBadge />
              달이 머문 자리에서 읽는 두 사람의 인연
            </p>
            {/* 🔴 h1 은 page.tsx 의 서버 본문이 소유한다 — 여기는 h2 로 유지. */}
            <h2>우리의 인연은<br />어떤 달빛 아래에서<br />이어지고 있을까요?</h2>
            <p>끌림의 이유부터 반복되는 갈등까지. 27숙이 만드는 두 사람의 관계 리듬을 상담처럼 천천히 읽어드립니다.</p>
            <ExpertCharacterStage character="hanbi" mood={hanbiGreet.mood} line={hanbiGreet.text} placement="inline" locale={locale} className={styles.hanbiHeroStage} />
          </div>
        </aside>

        {clientReady && <section id="sukuyo-consultation-form" ref={focusStoryStart} className={`${styles.workPanel}${!consultation ? ` ${styles.workPanelWithCta}` : ""}`}>
          {paymentSurface === "toss" && directRecord && !consultation ? (
            <div className={styles.panelHeader}>
              <h2>결제한 상담 확인</h2>
              {checkingRecord||busy?<p role="status">주문과 상담 상태를 확인하고 있어요.</p>:retryRecord?.retryable?<><p>상담 생성이 멈췄어요. 기존 주문으로 다시 이어갈 수 있어요.</p><button type="button" className={styles.primaryButton} onClick={()=>void retrySavedConsultation()}>기존 상담 다시 만들기</button></>:retryRecord?<><p>상담 확인이 필요해요. 추가 결제하지 말고 고객센터에 문의해 주세요.</p><a href="/support/">고객지원 열기</a></>:<><p role="alert">{error||"상담을 확인하지 못했어요. 추가 결제하지 말고 기록 보관함을 확인해 주세요."}</p><button type="button" onClick={()=>{const id=new URLSearchParams(window.location.search).get("cid");if(id)void loadRecentConsultation(id);}}>다시 확인하기</button></>}
              <a href="/records/">기록 보관함 열기</a>
            </div>
          ) : paymentSurface !== "toss" && !consultation && (webRecordId || retryHold) ? (
            <ExistingOrder writing={busy} needsAttention={Boolean(error || retryHold)}
              onRefresh={error && webRecordId && !checkingRecord && !busy && !retryHold ? () => void loadRecentConsultation(webRecordId) : undefined} />
          ) : !consultation ? (
            <>
              <div className={styles.panelHeader}>
                <p><Sparkles size={15} /> Moonlight Compatibility</p>
                <h2>두 사람의 생년월일</h2>
                <span>생년월일만 있으면 시작할 수 있어요. 성별과 달력 기준은 몰라도 괜찮아요. 본명숙은 음력 생일로 정하며, 달의 위치로 정하던 예전 결과와는 숙이 다를 수 있어요.</span>
              </div>
              <div className={`${styles.duoGrid}${bothComplete ? ` ${styles.duoGridLinked}` : ""}`}>
                <div className={`${styles.duoCard}${personAComplete ? ` ${styles.duoCardComplete}` : ""}`}>
                  <header className={styles.duoCardHead}>
                    <span className={styles.duoSeal} aria-hidden="true">
                      <YehwaMotifArt motif={SUKUYO_SEAL} width={22} height={22} />
                    </span>
                    <strong className="min-w-0 flex-1">나의 별</strong>

                    <em>{personAComplete ? "자리 완성" : "채우는 중"}</em>
                  </header>
                  {renderPersonFields("a", personA)}
                </div>
                <div className={styles.duoBridge} aria-hidden="true">
                  <YehwaMotifArt motif={SUKUYO_BRIDGE} className={styles.duoBridgeArt} width={30} height={74} />
                </div>
                <div className={`${styles.duoCard} ${styles.duoCardPartner}${personBComplete ? ` ${styles.duoCardComplete}` : ""}`}>
                  <header className={styles.duoCardHead}>
                    <span className={styles.duoSeal} aria-hidden="true">
                      <YehwaMotifArt motif={SUKUYO_SEAL} width={22} height={22} />
                    </span>
                    <strong>상대의 별</strong>
                    <em>{personBComplete ? "자리 완성" : "채우는 중"}</em>
                  </header>
                  {renderPersonFields("b", personB)}
                </div>
              </div>

              {checkingHistory ? <p role="status">지난 상담을 확인하고 있어요.</p> : <>
              {paymentSurface !== "toss" && locale === "ko" && <PurchaseSummary compact featureKey={FEATURE_KEY}
                service="숙요점 궁합" readers={["서한비"]} receives={["두 사람의 본명숙과 관계의 특징, 서로에게 맞는 거리와 대화법"]}
                before={[{ label: "나", value: birthSummary(personA, false) }, { label: "상대", value: birthSummary(personB, false) }]} />}
              <div className={styles.actions}>
                {paymentSurface === "toss" ? !recoverPurchase && TossPrice && <TossPrice onPrice={setTossPrice}/> : locale !== "ko" && <PriceBadge featureKey="sukuyo-compatibility-ai" prefix="상담 이용 가격 " className={styles.priceBadgeInline} />}
                <button type="button" className={styles.primaryButton} onClick={handleSubmit} disabled={busy || !bothComplete || (paymentSurface === "toss" && !recoverPurchase && !tossPrice && !pendingGenerationRef.current)}>
                  {busy ? <Loader2 size={18} className={styles.spin} /> : <Sparkles size={18} />}
                  {recoverPurchase?"결제한 상담 이어가기":"두 사람의 인연 읽기"}
                </button>
              </div>
              </>}
              <p className={styles.ctaNote}>
                {paymentSurface === "toss" && <span>AI가 작성한 상담 결과예요.</span>}
                <span>태어난 시간은 필요하지 않습니다.</span>
                <span>관계 지표는 참고로 살피고, 두 사람이 반복해서 만나게 되는 관계의 리듬을 읽습니다.</span>
              </p>
              <div className={styles.heroMeta} aria-label={copy.heroMetaAria}>
                <span><Orbit size={14} /> 27숙 본명숙</span>
                <span><CalendarDays size={14} /> 관계 거리</span>
                <span><HeartHandshake size={14} /> 인연 리듬</span>
                <span><Sparkles size={14} /> 전문가 상담문</span>
              </div>
              <FormProgressIndicator filled={filledCount} total={2} />
              {filledCount === 1 && (
                <ExpertCharacterStage character="hanbi" mood={hanbiEmpty.mood} line={hanbiEmpty.text} placement="inline" locale={locale} className={styles.hanbiInlineStage} />
              )}

              <m.div
                className={`${styles.resultTeaser}${bothComplete ? ` ${styles.resultTeaserReady}` : ""}`}
                animate={reduceMotion ? undefined : { scale: bothComplete ? [1, 1.03, 1] : 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className={styles.teaserTop} aria-hidden="true">
                  <div className={styles.teaserGauge}>
                    <span style={{ background: `conic-gradient(#ffe8b6 ${filledPercent * 3.6}deg, rgba(255,255,255,.08) 0deg)` }} />
                    <em>{filledCount}/2 · {filledPercent}%</em>
                  </div>
                  <div className={styles.teaserLine}>
                    <i className={personAComplete ? styles.teaserDotReady : undefined} />
                    <b />
                    <i className={personBComplete ? styles.teaserDotReady : undefined} />
                  </div>
                </div>
                {/* 폼 진행률 옆에는 "곧 선명해진다"는 예고가 아니라, 실제로 무엇을 받는지를 둔다. */}
                <ul className={styles.valueList} aria-label={copy.valueListAria}>
                  {CONSULTATION_VALUES.map((item) => (
                    <li key={item.title}>
                      <span aria-hidden="true">✔</span>
                      <strong>{item.title}</strong>
                      <em>{item.text}</em>
                    </li>
                  ))}
                </ul>
              </m.div>

              {/* 모바일 전용 하단 고정 CTA. 이 화면은 전역 하단 네비를 숨기므로(.fullscreenBody) 겹칠 상대가 없다.
                  가격은 반드시 PriceBadge(서버 조회)로만 — 숫자를 직접 렌더하지 않는다. */}
              <div className={styles.mobileCta}>
                {paymentSurface === "toss" ? <span className={styles.mobileCtaPrice}>{recoverPurchase?"결제한 주문 연결":tossPrice?.displayAmount || "위에서 상품 상태 확인"}</span> : <PriceBadge featureKey="sukuyo-compatibility-ai" prefix="" className={styles.mobileCtaPrice} />}
                <button type="button" onClick={handleSubmit} disabled={busy || !bothComplete || (paymentSurface === "toss" && !recoverPurchase && !tossPrice && !pendingGenerationRef.current)}>
                  {busy ? <Loader2 size={16} className={styles.spin} /> : <Sparkles size={16} />}
                  {recoverPurchase?"결제한 상담 이어가기":"두 사람의 인연 읽기"}
                </button>
              </div>

              {recentList.length > 0 && (
                <div className={styles.recentBox} aria-label={copy.recentBoxAria}>
                  <strong>지난 달빛 궁합 다시 보기</strong>
                  {recentList.slice(0, 5).map((item) => (
                    <button key={item.id} type="button" className={styles.recentItem} onClick={() => void loadRecentConsultation(item.id)} disabled={busy}>
                      <span>{item.personAName} ✦ {item.personBName}</span>
                      <small>{[item.personAShuku && `${item.personAShuku}·${item.personBShuku}`, item.relationType].filter(Boolean).join(" · ")}</small>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : !result ? (
            <div className={styles.resultPanel}>
              {consultation?.status === "completed" && <ReviewRewardBanner afterResult reviewProductId="sukuyo"/>}
              <div className={styles.resultHeader}>
                <p><Moon size={15} /> 상담실이 열렸습니다</p>
                <h2>두 사람의 달빛 결을 이어 읽습니다</h2>
              </div>
              <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                  <span>{consultation.personA?.name || "나"}</span>
                  <strong>{consultation.sukuyoResult?.personAShuku || consultation.personA?.shuku || "-"}</strong>
                </div>
                <div className={styles.summaryCard}>
                  <span>{consultation.consultationType === "personal" ? "오늘의 달빛 결론" : `${consultation.relationshipType} · ${consultation.topic}`}</span>
                  <strong>{consultation.sukuyoResult?.relationType || "-"}</strong>
                  <em>{consultation.sukuyoResult?.distanceLabel || distanceLabel(consultation.sukuyoResult?.distance) || "출생 정보 기준으로 본 흐름"}</em>
                </div>
                {consultation.consultationType !== "personal" && (
                  <div className={styles.summaryCard}>
                    <span>{consultation.personB?.name || "상대"}</span>
                    <strong>{consultation.sukuyoResult?.personBShuku || consultation.personB?.shuku || "-"}</strong>
                  </div>
                )}
              </div>

              {fallbackPages.length > 0 && (
                <PagedResultViewer
                  pages={fallbackPages}
                  deckLabel="달빛 상담문"
                  className={styles.pagedViewer}
                  pageClassName={styles.pagedPage}
                  viewAll={fallbackViewAll}
                  onViewAllChange={setFallbackViewAll}
                />
              )}
            </div>
          ) : (
            <div className={styles.resultPanel}>
              <div className={styles.resultHeader}>
                <p><Moon size={15} /> {consultation?.status && consultation.status !== "completed" ? "저장된 답장을 읽으며 다음 장을 기다려 주세요" : "달빛 답장이 완성되었습니다"}</p>
                <h2>결과 레이어에서 궁합을 확인하고 PDF로 저장할 수 있습니다</h2>
              </div>
              <div className={styles.actions}>
                <button type="button" className={styles.primaryButton} onClick={() => setResultOpen(true)}>
                  <Moon size={18} />
                  달빛 답장 다시 열기
                </button>
                {consultation?.status && consultation.status !== "completed" && (
                  <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => void handleSubmit()}>
                    이어서 생성하기
                  </button>
                )}
                <button
                  type="button"
                  className={styles.ghostButton}
                  disabled={busy}
                  onClick={() => {
                    setConsultation(null);
                    setResultOpen(false);
                    if (paymentSurface !== "toss") {
                      setWebRecordId("");
                      const url = new URL(window.location.href);
                      url.searchParams.delete("cid");
                      window.history.replaceState(window.history.state, "", url);
                    }
                    submitKeyRef.current = ""; pendingGenerationRef.current = null;
                  }}
                >
                  새 궁합 보기
                </button>
              </div>
            </div>
          )}

          {/* 캐릭터 한 줄은 사실 문구 앞에만 둔다 — 오류 문구·재시도 흐름은 그대로. */}
          {error && (
            <ExpertCharacterStage character="hanbi" mood={hanbiError.mood} line={hanbiError.text} placement="inline" locale={locale} className={styles.hanbiInlineStage} />
          )}
          {(phaseText || notice || error) && (
            <div className={error ? styles.statusError : styles.statusInfo} role="status">
              {phaseText && <span><HeartHandshake size={16} /> {phaseText}</span>}
              {!phaseText && notice && <span>{notice}</span>}
              {error && <span>{error}</span>}
              {paymentSurface !== "toss" && !webRecordId && error === sukuyoErrorText("LOGIN_REQUIRED", paymentSurface) &&
                <InputLogin featureKey={FEATURE_KEY} value={{ personA, personB }} />}
            </div>
          )}
          {retryHold && paymentSurface !== "toss" && (
            <ExpertRetryPanel
              apiBase="/api/sukuyo-compatibility-ai"
              hold={retryHold}
              onRetried={() => { const id = retryHold.sessionId; setRetryHold(null); void loadRecentConsultation(id); }}
              className={styles.retryPanel}
              primaryClassName={`${styles.primaryButton} ${styles.retryAction}`}
              secondaryClassName={`${styles.retryAction} ${styles.retrySecondary}`}
            />
          )}
        </section>}
      </section>
      {/* 소개용 캐릭터 프로필 — 상담 진행·결과 화면에서는 내리고, 사전이 없는 다른 로케일에는 띄우지 않는다. */}
      {clientReady && hanbiOn && locale === "ko" && !busy && !result && <MasterProfile profile={masterProfiles.hanbi} />}
      {phase === "start" && !result && <MoonLoadingScreen basis={basis} />}
      {result && resultOpen && (
        <CompatResultModal
          result={result}
          onClose={() => setResultOpen(false)}
          onDownloadError={setError}
          basis={consultation?.analysisBasis || basis}
          completed={consultation?.status === "completed" && !busy}
          planV2={consultation?.groupPlanVersion === 2}
        />
      )}
    </main>
  );
}

/** Saved records use only the display components, never the access/generation controller. */
export function SavedSukuyoSummary({ value }: { value: unknown }) {
  const result = value && typeof value === 'object' ? value as Partial<CompatResult> : {};
  const meta = result.meta;
  if (!meta?.person_a || !meta.person_b || !meta.relation || !meta.scores || !(['destiny','harmony','emotion','growth','stability','total'] as const).every(key => typeof meta.scores[key] === 'number' && Number.isFinite(meta.scores[key]))) return null;
  return <div><CompatSummaryHeader meta={meta}/>{meta.axes && <AxisStarSection axes={meta.axes} notes={result.scoreNotes} forceVisible/>}<TraitCompareTable a={meta.person_a} b={meta.person_b}/></div>;
}
