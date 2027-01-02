"use client";
import MasterInputGuide from '@/app/components/MasterInputGuide';
import MasterKeyCut from '@/app/components/webtoon/MasterKeyCut';
import { focusStoryStart } from "@/app/consultations/story-start";
import { ExistingOrder } from "@/app/components/purchase-flow/ExistingOrder";
import MasterRoomScene from "@/app/components/expert-consulting/MasterRoomScene";
import {useTossExpertPrice} from "@/app/_lib/use-toss-expert-price";
import type {TossTeaPriceComponent} from "@/src/features/fortune-tea-house/lib/tossPriceSelection";
import {tossExpertResultHref} from "@/lib/fortune/toss-expert-result.mjs";
import ResultReference from '@/components/fortune/ResultReference';
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import { trackConsultationCompleted } from '@/lib/analytics';
import BirthTimeInput from "@/app/components/BirthTimeInput";
import { clearLoginWallDraft, goToLoginKeepingDraft, keepLoginWallDraft, mergeDraftShape, revealLoginWallResume, takeLoginWallDraft } from "@/app/_lib/login-wall-draft";

import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import ReviewProof from "@/app/components/ReviewProof";
import { PAID_DELIVERY_PROMISE } from "@/lib/records/delivery-promise";
import ProductMasterStrip from "@/app/components/ProductMasterStrip";
import MasterProfile from "@/components/fortune/MasterProfile";
import { masterAvatars, masterProfiles, productMasters } from "@/components/fortune/master-profiles";
import ReviewRewardBanner from "@/app/components/ReviewRewardBanner";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";

import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { CalendarDays, Download, Loader2, Moon, Share2, Sparkles, WalletCards } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ComponentType, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  runBillingCoinGate,
  primePaymentEligibility,
} from "@/app/_lib/billing-client";
import { FLOW_V2 } from "@/lib/flow-v2/flags.mjs";
import { usePaymentSheetGate } from "@/app/consultations/[slug]/_flow-v2/PaymentSheet";
import { packPaidResumeArg, reportPaidResumeOutcome, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { readAiProfileSeed, type AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { LIFE_CALIBRATION_INPUT_ENABLED } from "@/lib/life-calibration/flags.mjs";
import { authFetch } from "@/app/_lib/auth-client";
import { friendlyErrorMessage } from "@/app/_lib/friendly-error";
import { isRetriableResultPollFailure, runAccessCheckWithTransientRetry } from "@/app/_lib/consultationResultPolling";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { useTossConsultationCopy } from "@/app/_lib/toss-consultation-copy";
import { PriceBadge } from "@/app/components/PriceBadge";
import { defaultNewYearTargetYear, newYearCurrentYear, requestedNewYearTargetYear } from "@/lib/fortune/new-year-target-year.mjs";
import { birthSummary, PurchasePriceLine, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import { storyBenefits } from "@/lib/brand/consultation-stories.mjs";
import ProductJourneyLinks, { useProductView } from "@/app/components/ProductJourneyLinks";
import { ExpertStickyCta } from "@/app/components/expert-consulting/ExpertConsultationFrame";
import { toDisplayText } from "@/lib/llm-text";
import {
  DOMAIN_CARDS,
  MONTHLY_CHAPTER,
  READING_SECTION_TOTAL,
  buildDomainBodies,
  classifySections,
  isGenuineCustomQuestion,
  splitAssistantSections,
  type MonthLetter,
  type ParsedSection,
} from "./_lib/answer-sections";
import ActionPlanBlock from "@/components/fortune/ActionPlanBlock";
import ResultSummaryHeader from "@/components/fortune/ResultSummaryHeader";
import ResultReadingTutorial from "@/components/tutorial/ResultReadingTutorial";
import { buildResultSummary } from "@/lib/consultation/result-summary.mjs";
import AiResultProse from "@/components/fortune/AiResultProse";
import { actionPlanLabels } from "@/lib/consultation/action-plan-labels";
import ConsultationIllustration from "@/components/fortune/ConsultationIllustration";
import GenerationProgress, { GENERATION_ARCHIVE_STATUS_LABEL, GENERATION_TIME_LONG, GENERATION_TIME_VARIES } from "@/components/fortune/GenerationProgress";
import { readDevPreviewState } from "@/lib/dev-preview/core";
import { buildNewYearPreviewPayload } from "@/lib/dev-preview/fixtures/new-year";
import SajuPillarTable from "@/components/fortune/SajuPillarTable";
import { splitGanji, tenGodOfStem } from "@/lib/five-element-colors";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import ChapterReaderDock from "@/components/fortune/reader/ChapterReaderDock";
import RemedyCaseCards from "@/components/fortune/remedy/RemedyCaseCards";
import { FLAGSHIP_CHAPTER_READER_ENABLED } from "@/lib/flagship-premium/flags.mjs";
import ResultNextSteps, { profileDraftFromBirthInfo } from "@/components/fortune/ResultNextSteps";

// 접근성 속성(aria-label/title)만 다국어화한다 — 이 파일의 본문 표시 텍스트 전체 번역은
// 훨씬 큰 별도 작업이라 이번 범위 밖이다(docs/handoff/global-i18n-audit-remaining.md 참고).
type NewYearAiCopy = {
  qaCardAria: string; domainResultsAria: string; progressAria: string; letterAccordionAria: string;
  monthDomainGridAria: string; monthCalendarAria: string; introSectionAria: string; consultCardAria: string;
  heroBadgesAria: string; profileLoadAria: string; yearChipsAria: string; yearInputAria: string;
  categoryGridAria: string; shareCardAria: string; recentListAria: string;
};

const NEW_YEAR_AI_EN: NewYearAiCopy = {
  qaCardAria: "Answer to your own question", domainResultsAria: "Consultation results by category",
  progressAria: "Consultation generation progress", letterAccordionAria: "New year consultation letters — tap a month to expand",
  monthDomainGridAria: "Strengths and basis by domain", monthCalendarAria: "Monthly fortune calendar — tap a month to see fortune by domain",
  introSectionAria: "New year fortune expert consultation", consultCardAria: "Consultation summary",
  heroBadgesAria: "Consultation contents", profileLoadAria: "Load birth info from profile card",
  yearChipsAria: "Select consultation year", yearInputAria: "Enter consultation year manually",
  categoryGridAria: "Focus consultation area", shareCardAria: "Create shareable card image",
  recentListAria: "View past new year fortune consultations",
};

const NEW_YEAR_AI_COPY: Partial<Record<LoadingLocale, NewYearAiCopy>> = {
  ko: {
    qaCardAria: "나만의 질문에 대한 답변", domainResultsAria: "분야별 상담 결과", progressAria: "상담문 생성 진행률",
    letterAccordionAria: "새해 상담 편지지 — 월을 누르면 펼쳐집니다", monthDomainGridAria: "도메인별 강약과 근거",
    monthCalendarAria: "월별 운세 캘린더 — 달을 누르면 도메인별 운세가 열립니다", introSectionAria: "신년운세",
    consultCardAria: "상담 준비 요약", heroBadgesAria: "상담 구성", profileLoadAria: "프로필 카드에서 출생 정보 불러오기",
    yearChipsAria: "상담 연도 선택", yearInputAria: "상담 연도 직접 입력", categoryGridAria: "집중 상담 분야",
    shareCardAria: "공유 카드 이미지 만들기", recentListAria: "지난 신년운세 다시 보기",
  },
  ja: {
    qaCardAria: "あなたの質問への答え", domainResultsAria: "分野別相談結果", progressAria: "相談文生成進行率",
    letterAccordionAria: "新年相談レターシート — 月をタップすると開きます", monthDomainGridAria: "分野別の強弱と根拠",
    monthCalendarAria: "月別運勢カレンダー — 月をタップすると分野別運勢が開きます", introSectionAria: "新年運勢専門家相談",
    consultCardAria: "相談準備の要約", heroBadgesAria: "相談の構成", profileLoadAria: "プロフィールカードから生年情報を読み込む",
    yearChipsAria: "相談年を選択", yearInputAria: "相談年を直接入力", categoryGridAria: "集中相談分野",
    shareCardAria: "共有カード画像を作成", recentListAria: "過去の新年運勢をもう一度見る",
  },
  "zh-CN": {
    qaCardAria: "关于您问题的答案", domainResultsAria: "各领域咨询结果", progressAria: "咨询文生成进度",
    letterAccordionAria: "新年咨询信笺 — 点击月份展开", monthDomainGridAria: "各领域强弱与依据",
    monthCalendarAria: "月度运势日历 — 点击月份查看各领域运势", introSectionAria: "新年运势专家咨询",
    consultCardAria: "咨询准备摘要", heroBadgesAria: "咨询构成", profileLoadAria: "从档案卡加载出生信息",
    yearChipsAria: "选择咨询年份", yearInputAria: "直接输入咨询年份", categoryGridAria: "重点咨询领域",
    shareCardAria: "制作分享卡片图片", recentListAria: "再次查看过往新年运势",
  },
  "zh-TW": {
    qaCardAria: "關於您問題的答案", domainResultsAria: "各領域諮詢結果", progressAria: "諮詢文生成進度",
    letterAccordionAria: "新年諮詢信箋 — 點擊月份展開", monthDomainGridAria: "各領域強弱與依據",
    monthCalendarAria: "月度運勢日曆 — 點擊月份查看各領域運勢", introSectionAria: "新年運勢專家諮詢",
    consultCardAria: "諮詢準備摘要", heroBadgesAria: "諮詢構成", profileLoadAria: "從檔案卡載入出生資訊",
    yearChipsAria: "選擇諮詢年份", yearInputAria: "直接輸入諮詢年份", categoryGridAria: "重點諮詢領域",
    shareCardAria: "製作分享卡片圖片", recentListAria: "再次查看過往新年運勢",
  },
  vi: {
    qaCardAria: "Câu trả lời cho câu hỏi của bạn", domainResultsAria: "Kết quả tư vấn theo từng lĩnh vực",
    progressAria: "Tiến độ tạo nội dung tư vấn", letterAccordionAria: "Thư tư vấn năm mới — nhấn vào tháng để mở",
    monthDomainGridAria: "Điểm mạnh yếu và cơ sở theo từng lĩnh vực",
    monthCalendarAria: "Lịch vận mệnh theo tháng — nhấn vào tháng để xem vận mệnh theo lĩnh vực",
    introSectionAria: "Tư vấn chuyên gia vận mệnh năm mới", consultCardAria: "Tóm tắt chuẩn bị tư vấn",
    heroBadgesAria: "Nội dung tư vấn", profileLoadAria: "Tải thông tin sinh từ thẻ hồ sơ",
    yearChipsAria: "Chọn năm tư vấn", yearInputAria: "Nhập trực tiếp năm tư vấn", categoryGridAria: "Lĩnh vực tư vấn trọng tâm",
    shareCardAria: "Tạo hình ảnh thẻ chia sẻ", recentListAria: "Xem lại các lần xem vận mệnh năm mới trước đây",
  },
  hi: {
    qaCardAria: "आपके प्रश्न का उत्तर", domainResultsAria: "क्षेत्र के अनुसार परामर्श परिणाम",
    progressAria: "परामर्श सामग्री निर्माण प्रगति", letterAccordionAria: "नव वर्ष परामर्श पत्र — महीने पर टैप करके खोलें",
    monthDomainGridAria: "क्षेत्र अनुसार ताकत-कमजोरी और आधार",
    monthCalendarAria: "मासिक भाग्य कैलेंडर — महीने पर टैप करके क्षेत्र अनुसार भाग्य देखें",
    introSectionAria: "नव वर्ष भाग्य विशेषज्ञ परामर्श", consultCardAria: "परामर्श तैयारी सारांश",
    heroBadgesAria: "परामर्श संरचना", profileLoadAria: "प्रोफ़ाइल कार्ड से जन्म जानकारी लोड करें",
    yearChipsAria: "परामर्श वर्ष चुनें", yearInputAria: "परामर्श वर्ष सीधे दर्ज करें", categoryGridAria: "केंद्रित परामर्श क्षेत्र",
    shareCardAria: "साझा कार्ड छवि बनाएँ", recentListAria: "पिछला नव वर्ष भाग्य फिर से देखें",
  },
  es: {
    qaCardAria: "Respuesta a tu pregunta", domainResultsAria: "Resultados de la consulta por categoría",
    progressAria: "Progreso de generación de la consulta", letterAccordionAria: "Cartas de consulta de año nuevo — toca un mes para expandir",
    monthDomainGridAria: "Fortalezas, debilidades y base por categoría",
    monthCalendarAria: "Calendario de fortuna mensual — toca un mes para ver la fortuna por categoría",
    introSectionAria: "Consulta de experto en fortuna de año nuevo", consultCardAria: "Resumen de preparación de la consulta",
    heroBadgesAria: "Contenido de la consulta", profileLoadAria: "Cargar datos de nacimiento desde la tarjeta de perfil",
    yearChipsAria: "Seleccionar año de consulta", yearInputAria: "Introducir el año de consulta manualmente",
    categoryGridAria: "Área de consulta enfocada", shareCardAria: "Crear imagen de tarjeta para compartir",
    recentListAria: "Ver consultas de año nuevo anteriores de nuevo",
  },
  fr: {
    qaCardAria: "Réponse à votre question", domainResultsAria: "Résultats de consultation par catégorie",
    progressAria: "Progression de la génération de la consultation", letterAccordionAria: "Lettres de consultation du Nouvel An — appuyez sur un mois pour développer",
    monthDomainGridAria: "Forces, faiblesses et base par catégorie",
    monthCalendarAria: "Calendrier de fortune mensuel — appuyez sur un mois pour voir la fortune par catégorie",
    introSectionAria: "Consultation d'expert en fortune du Nouvel An", consultCardAria: "Résumé de préparation de la consultation",
    heroBadgesAria: "Contenu de la consultation", profileLoadAria: "Charger les informations de naissance depuis la carte de profil",
    yearChipsAria: "Sélectionner l'année de consultation", yearInputAria: "Saisir l'année de consultation manuellement",
    categoryGridAria: "Domaine de consultation ciblé", shareCardAria: "Créer une image de carte à partager",
    recentListAria: "Revoir les consultations du Nouvel An précédentes",
  },
  de: {
    qaCardAria: "Antwort auf deine Frage", domainResultsAria: "Beratungsergebnisse nach Kategorie",
    progressAria: "Fortschritt der Beratungserstellung", letterAccordionAria: "Neujahrsberatungsbriefe — auf einen Monat tippen zum Aufklappen",
    monthDomainGridAria: "Stärken, Schwächen und Grundlage nach Kategorie",
    monthCalendarAria: "Monatlicher Glückskalender — auf einen Monat tippen, um das Glück nach Kategorie zu sehen",
    introSectionAria: "Neujahrs-Glücksexpertenberatung", consultCardAria: "Zusammenfassung der Beratungsvorbereitung",
    heroBadgesAria: "Beratungsinhalt", profileLoadAria: "Geburtsdaten aus der Profilkarte laden",
    yearChipsAria: "Beratungsjahr auswählen", yearInputAria: "Beratungsjahr manuell eingeben", categoryGridAria: "Fokus-Beratungsbereich",
    shareCardAria: "Freigabekarten-Bild erstellen", recentListAria: "Frühere Neujahrsberatungen erneut ansehen",
  },
  nl: {
    qaCardAria: "Antwoord op jouw vraag", domainResultsAria: "Adviesresultaten per categorie",
    progressAria: "Voortgang van adviesgeneratie", letterAccordionAria: "Nieuwjaarsadviesbrieven — tik op een maand om uit te klappen",
    monthDomainGridAria: "Sterktes, zwaktes en basis per categorie",
    monthCalendarAria: "Maandelijkse fortuinkalender — tik op een maand om het fortuin per categorie te zien",
    introSectionAria: "Nieuwjaarsfortuin-expertadvies", consultCardAria: "Samenvatting adviesvoorbereiding",
    heroBadgesAria: "Adviesinhoud", profileLoadAria: "Geboortegegevens laden vanaf profielkaart",
    yearChipsAria: "Adviesjaar selecteren", yearInputAria: "Adviesjaar handmatig invoeren", categoryGridAria: "Focus adviesgebied",
    shareCardAria: "Deelkaartafbeelding maken", recentListAria: "Eerdere nieuwjaarsfortuinen opnieuw bekijken",
  },
  ms: {
    qaCardAria: "Jawapan kepada soalan anda", domainResultsAria: "Keputusan rundingan mengikut kategori",
    progressAria: "Kemajuan penjanaan rundingan", letterAccordionAria: "Surat rundingan tahun baharu — ketik bulan untuk kembangkan",
    monthDomainGridAria: "Kekuatan, kelemahan dan asas mengikut kategori",
    monthCalendarAria: "Kalendar nasib bulanan — ketik bulan untuk melihat nasib mengikut kategori",
    introSectionAria: "Rundingan pakar nasib tahun baharu", consultCardAria: "Ringkasan persediaan rundingan",
    heroBadgesAria: "Kandungan rundingan", profileLoadAria: "Muatkan maklumat kelahiran daripada kad profil",
    yearChipsAria: "Pilih tahun rundingan", yearInputAria: "Masukkan tahun rundingan secara terus", categoryGridAria: "Bidang rundingan tumpuan",
    shareCardAria: "Cipta imej kad kongsi", recentListAria: "Lihat semula nasib tahun baharu lepas",
  },
};

function getNewYearAiCopy(locale: LoadingLocale): NewYearAiCopy {
  return NEW_YEAR_AI_COPY[locale] || NEW_YEAR_AI_EN;
}

/** 이 파일 전용 로케일 훅 — 여러 하위 컴포넌트가 각자 useState+useEffect를 반복하지 않도록 공용화. */
function useNewYearAiCopy(): NewYearAiCopy {
  const [locale, setLocale] = useState<LoadingLocale>("ko");
  useEffect(() => {
    const sync = () => setLocale(getCurrentLoadingLocale());
    sync();
    window.addEventListener("languagechange", sync);
    window.addEventListener("cd:locale-ready", sync);
    return () => { window.removeEventListener("languagechange", sync); window.removeEventListener("cd:locale-ready", sync); };
  }, []);
  return getNewYearAiCopy(locale);
}

type AccessType = "pass" | "paid" | "subscription" | "admin";
type CalendarType = "solar" | "lunar";
type GenderType = "male" | "female" | "unknown" | "";
type FocusAreaType = "overall" | "love" | "money" | "career" | "health" | "relationship" | "study" | "custom";
type FlowStatus = "idle" | "preparing" | "payment" | "reading" | "ready" | "error";

type ConsultationForm = {
  userName: string;
  gender: GenderType;
  birthDate: string;
  birthTime: string;
  /** 화면 전용 표시. 요청에는 싣지 않는다 — 시간 모름은 지금처럼 birthTime "" 으로만 보낸다(엔진 계약: 시주 null). */
  birthTimeUnknown: boolean;
  calendarType: CalendarType;
  targetYear: string;
  focusArea: FocusAreaType;
  question: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
};

type SajuProfile = {
  /** 3판부터 실리는 표기 이름. 있으면 모르는 값은 칸째 빼고 '힘이 되는 기운'으로 부른다. */
  wording?: string;
  birthInfo?: {
    name?: string;
    gender?: string;
    birthDate?: string;
    birthTime?: string;
    calendarType?: string;
  };
  pillars?: Array<{ label: string; value: string }>;
  dayMaster?: string;
  strength?: string;
  dominantElement?: string;
  balancingElement?: string;
  targetYear?: {
    year?: number | null;
    pillar?: string;
    tenGod?: string;
    relationToDayBranch?: string;
  };
  gyeokguk?: string;
  yongshin?: {
    core?: string;
    heesin?: string;
    gisin?: string;
    reading?: string;
  };
  johu?: {
    urgentElement?: string;
    reading?: string;
  };
  daewoonSewoon?: string;
  monthlyHighlights?: {
    opportunity?: string[];
    caution?: string[];
  };
};

type EnsureAccessResult =
  | { ok: true; accessToken: string; accessType: AccessType }
  | { ok: false; reason: "PAYMENT_REQUIRED"; paymentPayload?: Record<string, unknown> }
  | { ok: false; reason: "LOGIN_REQUIRED"; message?: string }
  | { ok: false; reason: "INVALID_INPUT"; message: string }
  | { ok: false; reason?: string; message?: string };

type MonthDomainSignal = { level: string; basis: string };
type MonthlyDomains = {
  overall?: MonthDomainSignal;
  money?: MonthDomainSignal;
  love?: MonthDomainSignal;
  career?: MonthDomainSignal;
  health?: MonthDomainSignal;
};

type MonthlyFlowRow = {
  month: number;
  pillar: string;
  element: string;
  tenGod: string;
  domain: string;
  relationToDayBranch: string;
  timing: string;
  domains?: MonthlyDomains | null;
};

type TargetYearInfo = {
  year: number | null;
  pillar: string;
  stem: string;
  branch: string;
  stemElement: string;
  tenGod: string;
};

type RecentSession = {
  sessionId: string;
  year: number | null;
  pillar: string;
  name: string;
  updatedAt?: string;
};

// 서버가 분야별로 나눠 생성한 본문. 2026-08 이전 세션에는 없으므로 항상 옵셔널이다.
type ConsultationSection = {
  key: string;
  label: string;
  text: string;
};

type ConsultationResult = {
  ok: boolean;
  sessionId?: string;
  accessType?: AccessType;
  status?: string;
  saved?: boolean;
  resultId?: string;
  progress?: { completed: number; total: number };
  messages?: ChatMessage[];
  sections?: ConsultationSection[];
  sajuProfile?: SajuProfile | null;
  monthlyFlow?: MonthlyFlowRow[];
  // 액땜 카드: 생성 시작 때 서버가 한 번 저장한 값. 옛 기록에는 없어 카드가 안 보인다.
  remedyCases?: unknown;
  /** 3판부터 저장되는 올해의 실천표({period, action, why}[]). */
  actionPlan?: unknown;
  targetYear?: TargetYearInfo | null;
  reason?: string;
  message?: string;
  refundStatus?: string;
  retryable?: boolean;
  refunded?: boolean;
  // 2026-11-19 다시 시도 우선: 서버가 같은 결제 건의 무료 다시 시도를 열면 내려 준다(최상위 retryable 과 다르다).
  retry?: { available?: boolean; refundAt?: string; sessionId?: string };
};

async function readTossNewYearResponse(response:Response):Promise<ConsultationResult> {
  const data=await response.json().catch(()=>({})) as ConsultationResult & {code?:string};
  if(!response.ok||!data.ok){const code=response.status===401?'LOGIN_REQUIRED':response.status===403?'ACCESS_DENIED':data.reason||data.code||'REQUEST_FAILED';throw Object.assign(new Error(code),{code,status:response.status});}
  if(!['completed','generating','partial','delivery_pending'].includes(data.status||'')||(data.status==='completed'&&data.saved!==true))throw Object.assign(new Error('RESULT_UNAVAILABLE'),{code:'RESULT_UNAVAILABLE'});
  return data;
}
function tossNewYearFailure(error:unknown){
  const failure=error&&typeof error==='object'?error as {code?:string;status?:number}:{};
  return failure.status===401?'LOGIN_REQUIRED':failure.status===403?'ACCESS_DENIED':failure.code||'REQUEST_FAILED';
}

const LOGIN_REQUIRED_MESSAGE = "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.";
const PAYMENT_REQUIRED_MESSAGE = "신년운세 이용권이 필요합니다. 결제창을 열어드릴게요.";
const PAYMENT_VERIFY_FAILED_MESSAGE = "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.";
const PAYMENT_CANCELLED_MESSAGE = "결제가 취소되었습니다. 필요할 때 다시 진행할 수 있습니다.";
const SERVER_ERROR_MESSAGE = "상담을 준비하다 연결이 중단됐어요. 같은 상담에서 다시 시도해 주세요. 저장된 내용과 이용 내역을 먼저 확인합니다.";
// 서버는 실패한 생성을 스스로 이어 쓰지 않는다 — 다시 시도·환불 여부는 아래 안내와 버튼으로만 알린다.
const LLM_ERROR_MESSAGE = "전문가 상담문을 생성하지 못했어요. 결제·이용권 처리 상태는 기록 보관함과 결제 내역에서 확인할 수 있어요.";
const REQUIRED_INPUT_MESSAGE = "신년운세 상담에 필요한 정보가 부족해요. 생년월일, 성별, 달력 기준을 다시 확인해 주세요.";
const TARGET_YEAR_REQUIRED_MESSAGE = "상담할 연도를 선택해 주세요.";
const CUSTOM_QUESTION_REQUIRED_MESSAGE = "직접 질문을 선택했다면 궁금한 내용을 짧게 적어 주세요.";
const FEATURE_KEY = "new-year-ai-consultation";
const FEATURE_COST = 300;
const FEATURE_AMOUNT_KRW = 30000;
const FEATURE_MEMBERSHIP_CREDIT_COST = 3000;
const FEATURE_REASON = "신년운세";
const TOSS_NEW_YEAR_JA={title:'新年運勢の専門相談',intro:'転職や人間関係を見直したいとき、新しい年の優先順位を考えたいときに。生まれ持った命式と一年の流れを読み、月ごとの着眼点と行動のヒントを整理します。',badges:['命式','年の流れ','月ごとの流れ','行動のヒント'],form:'相談に必要な情報を入力してください',name:'名前またはニックネーム',gender:'性別',select:'選択',female:'女性',male:'男性',unknown:'非公開',birth:'生年月日',time:'出生時刻',timeUnknown:'出生時刻がわかりません',timeUnknownHint:'時柱を除いて読み解きます。',calendar:'暦',solar:'太陽暦',lunar:'太陰暦',year:'相談する年',thisYear:'今年',nextYear:'来年',otherYear:'別の年',enterYear:'直接入力',customYear:'入力した年の流れを確認します。',focus:'詳しく見たいテーマ',questionTitle:'この質問を優先してお答えします',questionHelp:'現在の状況と迷っている選択を入力してください。',question:'相談したいこと',placeholder:'今の流れについて知りたいこと',start:'新年運勢の相談を始める',reply:'新年の相談結果',empty:'相談結果はここに表示されます。',emptyHelp:'生年月日と質問を入力すると、命式と一年の流れを読み解きます。',resultLanguage:'相談結果は韓国語で生成されます。',records:'記録を確認する',newConsultation:'新しい相談を始める',invalid:'生年月日、性別、暦、相談年と質問の入力内容を確認してください。',statuses:{preparing:'相談を準備しています',payment:'決済画面をご確認ください',reading:'一年の流れを読み解いています',ready:'相談結果をお届けしました',idle:'新年の相談を始められます'},focusNames:{overall:'総合運',love:'恋愛・復縁',money:'金運・収入',career:'仕事・転職',health:'健康・心',relationship:'家族・人間関係',study:'学び・成長',custom:'自由な質問'}} as const;
const FOCUS_AREA_OPTIONS: Array<{ value: FocusAreaType; label: string; prompt: string; glyph: string }> = [
  { value: "overall", label: "종합운", glyph: "年", prompt: "올해 제 명식에서 가장 먼저 붙잡아야 할 흐름과, 무리하지 않아야 할 시기를 함께 짚어주세요." },
  { value: "love", label: "연애/재회", glyph: "緣", prompt: "올해 인연이 열리는 결, 다시 다가오는 마음, 관계에서 서두르지 말아야 할 때를 깊게 봐주세요." },
  { value: "money", label: "재물/수입", glyph: "財", prompt: "올해 돈이 모이는 방식과 새는 자리, 수입을 키우기 좋은 달과 조심할 달을 짚어주세요." },
  { value: "career", label: "직업/이직", glyph: "官", prompt: "올해 일의 방향, 이직과 전환의 타이밍, 제 명식에 맞는 선택 기준을 봐주세요." },
  { value: "health", label: "건강/멘탈", glyph: "身", prompt: "올해 몸과 마음의 기운이 흔들리기 쉬운 시기와 회복을 도울 생활 리듬을 살펴주세요." },
  { value: "relationship", label: "가족/관계", glyph: "和", prompt: "올해 가족과 가까운 사람들 사이에서 풀리는 흐름과 조심해야 할 말의 결을 봐주세요." },
  { value: "study", label: "학업/성장", glyph: "文", prompt: "올해 공부, 자격, 성장운에서 힘을 써야 할 방향과 집중이 잘 열리는 시기를 봐주세요." },
  { value: "custom", label: "직접 질문", glyph: "問", prompt: "새해에 가장 깊게 들여다보고 싶은 흐름을 그대로 적어 주세요." },
];

const QUESTION_PLACEHOLDER_EXAMPLES = [
  "이직해도 될까요?",
  "올해 재회 가능성이 있을까요?",
  "이 사업을 계속해야 할까요?",
];

function getFocusOption(value: FocusAreaType) {
  return FOCUS_AREA_OPTIONS.find((option) => option.value === value) || FOCUS_AREA_OPTIONS[0];
}

const defaultForm = (): ConsultationForm => ({
  userName: "",
  gender: "",
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  calendarType: "solar",
  targetYear: String(defaultNewYearTargetYear()),
  focusArea: "overall",
  question: "",
});

function applyProfileSeedToForm(form: ConsultationForm, profile: AiPrefillSeed): ConsultationForm {
  if (!profile.name && !profile.gender && !profile.birthDate && !profile.birthTime && !profile.calendarType && profile.birthTimeUnknown === undefined) {
    return form;
  }
  return {
    ...form,
    userName: profile.name ?? form.userName,
    gender: (profile.gender as ConsultationForm["gender"]) ?? form.gender,
    birthDate: profile.birthDate ?? form.birthDate,
    birthTime: profile.birthTimeUnknown ? "" : (profile.birthTime ?? form.birthTime),
    calendarType: profile.calendarType || form.calendarType,
  };
}

/** 저장 프로필을 반영하고, 프로필이 "시간 모름"이면 화면의 시간 모름 표시도 함께 켠다(요청 값은 birthTime "" 그대로). */
function applyProfileSeedWithTimeUnknown(form: ConsultationForm, profile: AiPrefillSeed): ConsultationForm {
  const next = applyProfileSeedToForm(form, profile);
  if (next === form) return form;
  return { ...next, birthTimeUnknown: profile.birthTimeUnknown === true ? true : profile.birthTime ? false : form.birthTimeUnknown };
}

function buildInitialForm(): ConsultationForm {
  return applyProfileSeedToForm(defaultForm(), readAiProfileSeed());
}

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `nyai-${crypto.randomUUID()}`;
  return `nyai-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function buildConsultationPayload(form: ConsultationForm) {
  const focusOption = getFocusOption(form.focusArea);
  return {
    serviceType: FEATURE_KEY,
    consultationType: "newYearFortune",
    userName: form.userName.trim(),
    gender: form.gender,
    birthDate: form.birthDate,
    birthTime: form.birthTime,
    calendarType: form.calendarType,
    targetYear: Number(form.targetYear),
    focusArea: form.focusArea,
    question: form.question.trim() || focusOption.prompt,
    hasCustomQuestion: isGenuineCustomQuestion(form.question),
    locale: "ko",
  };
}

function validateConsultationForm(form: ConsultationForm) {
  if (!form.birthDate || !form.gender || !form.calendarType) return REQUIRED_INPUT_MESSAGE;
  const year = Number(form.targetYear);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return TARGET_YEAR_REQUIRED_MESSAGE;
  if (form.focusArea === "custom" && form.question.trim().length < 2) return CUSTOM_QUESTION_REQUIRED_MESSAGE;
  return "";
}

async function postJson<T>(path: string, body: Record<string, unknown>, idempotencyKey?: string): Promise<{ response: Response; payload: T }> {
  const response = await authFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    credentials: "include",
    body: JSON.stringify(idempotencyKey ? { ...body, idempotencyKey } : body),
  });
  const payload = await response.json().catch(() => ({})) as T;
  return { response, payload };
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

// 생성이 오래 걸릴 때(202/generating) 결과 엔드포인트를 폴링해 수렴시킨다.
// CF rate-limit(10초당 100회) 대비 최대 1req/3~8s, 상한 40회. 생성은 요청 안에서 끝나므로
// 이 경로는 동시 요청 중복 방지(202)일 때만 쓰인다 — 서버가 신선도 창(120s)을 넘긴 세션은
// 202 대신 409로 종단하므로 폴링이 5분 내내 헛돌지 않는다.
// 첫 폴은 빠르게(0.7s) 프로브해 조기 완료를 즉시 잡고, 이후 3~8s로 램프한다.
const RESULT_POLL_BACKOFF_MS = [700, 3000, 5000, 8000];
const RESULT_POLL_MAX_ATTEMPTS = 40;

async function pollNewYearResult(sessionId: string, isCurrent = () => true): Promise<ConsultationResult> {
  for (let attempt = 0; attempt < RESULT_POLL_MAX_ATTEMPTS; attempt += 1) {
    if (!isCurrent() || document.hidden) return { ok: true, status: "partial", sessionId };
    await sleep(RESULT_POLL_BACKOFF_MS[Math.min(attempt, RESULT_POLL_BACKOFF_MS.length - 1)]);
    let response: Response;
    try {
      // authFetch로 폴링해 세션 리프레시가 일시 실패한 401을 재시도 가능한 503으로 흡수한다(plain fetch는 완충 없음).
      response = await authFetch(`/api/new-year-ai/result?sessionId=${encodeURIComponent(sessionId)}`);
    } catch {
      continue;
    }
    if (response.status === 429) throw new Error(SERVER_ERROR_MESSAGE);
    const payload = (await response.json().catch(() => ({}))) as ConsultationResult;
    if (response.status === 202 && payload.status === "generating") continue;
    if (response.status === 202 || newYearRetryOffer(payload) || newYearTerminalDelivery(payload)) return payload;
    // 일시적 DB/인증 장애(503·retryable)는 하드 종료하지 말고 계속 폴링해 자가 복구한다.
    if (isRetriableResultPollFailure(response.status, payload)) continue;
    if (!response.ok) throw new Error(payload.message || LLM_ERROR_MESSAGE);
    return payload;
  }
  throw new Error("상담 생성이 평소보다 오래 걸리고 있습니다. 저장된 분야는 그대로 남아 있으니 잠시 후 다시 시도해 주세요. 다시 결제되지 않습니다.");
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

function AssistantMessageContent({ content, sections }: { content: string; sections: ParsedSection[] }) {
  if (!sections.length) {
    return <AiResultProse value={content} />;
  }
  return (
    <div className="nyai-section-list">
      {sections.map((section, index) => (
        <section className="nyai-result-section" data-pdf-section={index + 1} key={`${section.title}-${index}`}>
          <h3>{section.title}</h3>
          <AiResultProse value={section.body} />
        </section>
      ))}
    </div>
  );
}

function NewYearQuestionAnswerCard({ name, question, answer }: { name: string; question: string; answer: string }) {
  const copy = useNewYearAiCopy();
  return (
    <section className="nyai-question-answer" data-pdf-section="question-answer" aria-label={copy.qaCardAria}>
      <span className="nyai-eyebrow">{name ? `${name}님의 질문` : "나만의 질문"}</span>
      <blockquote className="nyai-qa-question">“{question}”</blockquote>
      <AiResultProse value={answer} className="nyai-qa-answer" />
    </section>
  );
}

// 긴 유료 본문은 화면 진입 비율이나 애니메이션 로딩과 관계없이 즉시 읽을 수 있어야 한다.
// 내보내기/레이아웃 클래스와 호출부 계약은 유지한다.
function RevealBlock({ children }: { index?: number; children: ReactNode }) {
  return <div className="nyai-reveal">{children}</div>;
}

// 신년운세의 화자는 네오 한 사람이다. 장 머리마다 같은 칩을 달아 누가 읽어 주는 상담인지 보인다.
function NeoSpeakerChip() {
  return (
    <span className="nyai-speaker-chip">
      <img src={masterAvatars.neoNewYear} alt="" width={22} height={22} decoding="async" />
      네오
    </span>
  );
}

type NewYearChapter = { key: string; label: string; glyph: string; hint: string; kicker: string; body: ReactNode };

/**
 * 분야 카드와 열두 달 흐름을 번호 붙은 장으로 통일한다. 순서는 서버 생성 순서(열두 달은 건강 앞)이고,
 * 본문이 있는 장만 번호를 받는다. 첫 장(타고난 성향)은 강조 카드로 보인다.
 */
// afterLead: 새 판의 질문 답변(타고난 성향 장 바로 뒤), closing: 새 판의 실천표. 앞 판 기록은 둘 다 비어 예전과 같다.
function DomainConsultationCards({ bodies, monthly, reader = false, afterLead = null, closing = null }: { bodies: Map<string, string>; monthly?: ReactNode; reader?: boolean; afterLead?: ReactNode; closing?: ReactNode }) {
  const copy = useNewYearAiCopy();
  const cards = DOMAIN_CARDS.filter((card) => bodies.get(card.key));
  if (!cards.length) return null;
  const chapters: NewYearChapter[] = [];
  const monthlyChapter = monthly ? { ...MONTHLY_CHAPTER, body: monthly } : null;
  for (const card of cards) {
    if (card.key === "health" && monthlyChapter) chapters.push(monthlyChapter);
    chapters.push({ ...card, body: <AiResultProse value={bodies.get(card.key) || ""} /> });
  }
  if (monthlyChapter && !chapters.includes(monthlyChapter)) chapters.push(monthlyChapter);
  return (
    <div className="nyai-domain-report" aria-label={copy.domainResultsAria}>
      {reader && (
        <ChapterReaderDock
          serviceName="신년운세"
          rootSelector=".nyai-domain-report"
          chapters={chapters.map((chapter, index) => ({ key: chapter.key, title: chapter.label, kicker: chapter.kicker, targetId: `nyai-chapter-${index + 1}` }))}
          onSelect={(index) => document.getElementById(`nyai-chapter-${index + 1}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
          cover={{ title: "올해의 흐름을 장마다 펼쳐 읽어요", masters: productMasters.newYear }}
        />
      )}
      <nav className="nyai-toc" aria-label="상담 차례" data-pdf-skip="true">
        <span className="nyai-eyebrow">차례</span>
        <ol>
          {chapters.map((chapter, index) => (
            <li key={chapter.key}>
              <a href={`#nyai-chapter-${index + 1}`}>
                <span className="nyai-toc-no">{String(index + 1).padStart(2, "0")}</span>
                <span className="nyai-toc-title">{chapter.label}</span>
                <small>네오</small>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {chapters.map((chapter, index) => (
        <Fragment key={chapter.key}>
        <RevealBlock index={index}>
          <section
            id={`nyai-chapter-${index + 1}`}
            data-moon-page
            className={`nyai-report-card${chapter.key === "nature" || chapter.key === "opening" ? " nyai-report-card--lead" : ""}`}
            data-pdf-section={chapter.key === MONTHLY_CHAPTER.key ? "monthly-chapter" : `domain-${chapter.key}`}
          >
            <details className="nyai-report-details" open>
              <summary>
                <span className="nyai-chapter-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span className="nyai-report-glyph" aria-hidden="true">{chapter.glyph}</span>
                <span className="nyai-report-heading">
                  <span className="nyai-chapter-kicker">{chapter.kicker}</span>
                  <strong data-moon-title>{chapter.label}</strong>
                  <small>{chapter.hint}</small>
                  <NeoSpeakerChip />
                </span>
              </summary>
              <div className="nyai-report-body">{chapter.body}</div>
            </details>
          </section>
        </RevealBlock>
        {index === 0 && afterLead}
        </Fragment>
      ))}
      {closing}
    </div>
  );
}

// 대기 화면은 공용 GenerationProgress 로 그린다. 막대는 서버가 돌려준 실제 저장 분야 수
// (progress.completed/total)로만 칠하고, 첫 응답이 오기 전에는 끝을 모르는 막대다.
// "보통 N~M분" 은 넣지 않는다 — 남아 있던 실측(40~55초)은 4섹션(V1) 시절 값이라 지금의
// 7섹션·여러 웨이브 구성에는 맞지 않는다.
// 떠남 안내(웹): 다시 열면 sid·pendingSessionId 로 저장된 분야부터 이어 쓰고(loadSession → startConsultation),
// 오래 비우면 consultation-recovery-task 크론(new-year-ai)이 마저 완성해 기록함에 남긴다 → 공용 원문 그대로.
// 토스는 다시 열어도 자동으로 이어 쓰지 않고 '구매한 상담 이어보기' 버튼으로 이어 가므로 그 사실만 말한다.
const NEW_YEAR_TOSS_LEAVE_NOTICE = "다 쓴 분야는 그때그때 저장돼요. 이 상담을 다시 열면 저장된 분야부터 이어서 받을 수 있고, 다시 결제되지 않아요.";

// 결제 뒤 생성(웹): 숨은 탭·일시 장애·긴 생성에서도 생성 화면을 지킨다. 같은 상담(resumeSessionId)·같은 요청 키로만
// 이어 쓰므로 다시 결제되지 않는다. 자동 이어쓰기는 간격을 늘려 몇 번 더 잇고(저장 분야가 늘면 횟수를 되돌린다),
// 그래도 멈추면 저장 보존 안내와 버튼을 보인다. 그동안에도 복구 크론(new-year-ai)이 서버에서 마저 완성한다.
const NEW_YEAR_PAUSED_NOTICE = "화면을 벗어나 생성을 잠시 멈췄어요. 돌아오면 저장된 분야부터 이어서 준비합니다. 다시 결제되지 않습니다.";
const NEW_YEAR_SLOW_NOTICE = "생성이 길어지고 있어요. 저장된 분야는 그대로 두고 잠시 뒤 자동으로 이어 갑니다. 다시 결제되지 않습니다.";
const NEW_YEAR_STALLED_MESSAGE = "생성이 예상보다 오래 멈춰 있어요. 저장된 분야는 그대로 남아 있고 다시 결제되지 않아요. 아래 버튼을 누르면 같은 상담을 이어서 받고, 서버에서도 마저 완성해 기록 보관함에 남겨 둡니다.";
// 생성이 실패로 닫히면 서버가 결제·이용권을 자동으로 되돌린다(settleNewYearFailureRefund·consultationRefundResponse).
const NEW_YEAR_UNCONFIRMED_FAILURE = "새해 상담문을 완성하지 못했어요. 결제·이용권 처리 상태는 기록 보관함에서 확인할 수 있어요.";
const NEW_YEAR_REFUND_PENDING = "환불을 진행하고 있어요.";
const NEW_YEAR_REFUND_REVIEW = "환불 상태를 확인하고 있어요.";
const NEW_YEAR_REFUND_COMPLETE = "결제 또는 이용권을 돌려드렸어요.";
const NEW_YEAR_REFUND_NOTICE = "새해 상담문을 완성하지 못해 결제·이용권을 자동으로 되돌리고 있어요. 처리 상태는 기록 보관함과 결제 내역에서 확인할 수 있어요.";
// 결제(단건·월정석·PG 복귀)·이용권 확인이 끝나 생성을 시작할 때 결제 안내를 이 문구로 바꾼다.
// 2026-11-19 다시 시도 우선: 생성 실패는 바로 환불하지 않고 같은 결제 건으로 빠진 분야만 무료로 다시 쓴다. 기한(일수)은 약속하지 않는다.
const NEW_YEAR_RETRY_MESSAGE = "새해 상담문 일부를 완성하지 못했어요. 이미 쓴 분야는 그대로 두고 빠진 분야만 다시 써 드려요. 추가 결제·차감은 없어요.";
const NEW_YEAR_RETRY_LABEL = "다시 시도 · 추가 결제·차감 없음";
const NEW_YEAR_RETRY_STARTED_NOTICE = "빠진 분야를 다시 쓰고 있어요. 추가 결제·차감은 없어요.";
const NEW_YEAR_RETRY_FAILED_MESSAGE = "다시 시도를 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요. 추가 결제·차감은 없어요.";
const NEW_YEAR_REFUND_REQUEST_LABEL = "다시 시도 대신 환불 요청";
const NEW_YEAR_REFUND_REQUESTED_MESSAGE = "환불 요청을 받았습니다. 처리가 끝나면 이용권과 결제가 되돌아갑니다.";
const NEW_YEAR_REFUNDED_MESSAGE = "이용권과 결제를 되돌려 드렸습니다.";
const NEW_YEAR_REFUND_REQUEST_FAILED_MESSAGE = "환불 요청을 전하지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
const NEW_YEAR_PAID_NOTICE = "결제·이용권 확인이 끝났어요. 새해 상담문을 쓰기 시작했어요. 다 쓴 분야는 바로 저장돼요.";
// 결제한 상담이 멈추거나 환불·다시 시도로 닫힐 때의 문장 — 이 오류 옆에만 보관함 링크를 둔다(입력 검증 오류에는 두지 않는다).
const NEW_YEAR_PAID_ISSUE_MESSAGES = new Set([NEW_YEAR_STALLED_MESSAGE, NEW_YEAR_UNCONFIRMED_FAILURE, NEW_YEAR_REFUND_PENDING, NEW_YEAR_REFUND_REVIEW, NEW_YEAR_REFUND_COMPLETE, NEW_YEAR_REFUND_NOTICE, NEW_YEAR_RETRY_MESSAGE, NEW_YEAR_RETRY_FAILED_MESSAGE]);
const NEW_YEAR_AUTO_RESUME_ROUNDS = 4;
const NEW_YEAR_AUTO_RESUME_DELAY_MS = 15000;

// 무료 다시 시도가 열린 실패면 그 상담 id 를 돌려준다. 환불 안내(newYearRefundNotice)보다 먼저 본다.
function newYearRetryOffer(result: ConsultationResult) {
  if (result.ok || result.retry?.available !== true) return "";
  return String(result.retry.sessionId || result.sessionId || "");
}

// 종결 실패라도 확인된 서버 상태 없이 환불이 진행 중이라고 표시하지 않는다.
function newYearTerminalDelivery(result: ConsultationResult): { status: "failed" | "refunding" | "refunded"; message: string } | null {
  if (result.ok) return null;
  if (result.reason === "PAYMENT_REFUNDED" || result.refundStatus === "refunded" || result.refunded === true) return { status: "refunded", message: NEW_YEAR_REFUND_COMPLETE };
  if (result.refundStatus === "manual_review") return { status: "refunding", message: NEW_YEAR_REFUND_REVIEW };
  if (result.reason === "REFUND_PENDING" || result.refundStatus === "pending") return { status: "refunding", message: NEW_YEAR_REFUND_PENDING };
  if (result.reason === "LLM_ERROR" || result.reason === "GENERATION_FAILED") return { status: "failed", message: NEW_YEAR_UNCONFIRMED_FAILURE };
  return null;
}

function newYearRefundNotice(result: ConsultationResult) {
  return newYearTerminalDelivery(result)?.message || "";
}

// 생성이 시작되면(결제창·이용권 확인 뒤 포함) 생성 중 패널로, 생성이 오류로 닫히면 안내·버튼이 있는 폼으로 화면을 옮긴다.
function newYearScrollTarget(previous: FlowStatus, next: FlowStatus, surface: string): "chat" | "error" | "" {
  if (surface === "toss" || previous === next) return "";
  if (next === "reading") return "chat";
  return next === "error" && previous === "reading" ? "error" : "";
}

// 새로고침·탭 복귀·결제 리다이렉트 뒤에도 같은 상담을 다시 열도록 ?sid= 를 남긴다(loadSession 이 읽는다).
function rememberNewYearSession(sessionId: string) {
  if (!sessionId || typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("sid", sessionId);
    window.history.replaceState(null, "", url.toString());
  } catch {
    // URL 갱신 실패는 무시
  }
}

function NewYearGenerationPanel({ count, toss }: { count: { completed: number; total: number } | null; toss: boolean }) {
  const copy = useNewYearAiCopy();
  return (
    <div data-pdf-skip="true">
      <GenerationProgress
        persona="neo"
        roomMaster="neo"
                counselor={{ src: masterProfiles.neoNewYear.portrait, srcSet: masterProfiles.neoNewYear.portraitSrcSet }}
        title="네오가 새해 상담문을 쓰고 있어요"
        description={`${count?.total || READING_SECTION_TOTAL}개 분야를 나눠 쓰고, 다 쓴 분야부터 저장해요.`}
        status="분야별 상담문을 쓰고 있어요"
        completed={count?.completed}
        total={count?.total}
        countUnit="분야 완성"
        timing
        progressLabel={copy.progressAria}
        leaveNotice={toss ? NEW_YEAR_TOSS_LEAVE_NOTICE : undefined}
        typicalRange={toss ? undefined : GENERATION_TIME_VARIES}
        slowTypicalRange={toss ? undefined : GENERATION_TIME_LONG}
        archiveHref={toss ? undefined : "/records/"}
      />
    </div>
  );
}

function MonthlyLetterAccordion({ rows, letters }: { rows: MonthlyFlowRow[]; letters: Map<number, MonthLetter> }) {
  const copy = useNewYearAiCopy();
  const months = rows.length === 12
    ? rows.map((row) => row.month)
    : Array.from(letters.keys()).sort((a, b) => a - b);
  if (!months.length) return null;
  return (
    <section className="nyai-letter-accordion" data-pdf-section="monthly-letters" aria-label={copy.letterAccordionAria}>
      <div className="nyai-month-head">
        <strong>새해 상담 편지지</strong>
        <span>월을 누르면 그 달의 편지가 펼쳐집니다</span>
      </div>
      <div className="nyai-letter-grid">
        {months.map((month) => {
          const row = rows.find((item) => item.month === month);
          const letter = letters.get(month);
          const ganji = letter?.ganji || row?.pillar || "";
          const keyword = letter?.keyword || row?.domain || "흐름";
          return (
            <details className="nyai-letter-card" key={month}>
              <summary>
                <span className="nyai-letter-month">{month}월</span>
                {ganji ? <span className="nyai-letter-ganji">{ganji}</span> : null}
                <span className="nyai-letter-keyword">{keyword}</span>
              </summary>
              <div className="nyai-letter-body">
                {letter?.body ? (
                  <AiResultProse value={letter.body} />
                ) : (
                  <p>이 달의 상세 문단은 아래 편지 전체에서 확인해 주세요.</p>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

function SajuProfilePanel({ profile }: { profile: SajuProfile | null }) {
  if (!profile) return null;
  const pillars = Array.isArray(profile.pillars) ? profile.pillars.filter((item) => item.value) : [];
  const birth = profile.birthInfo || {};
  const highlights = profile.monthlyHighlights || {};
  const dayStem = splitGanji(pillars.find((item) => item.label === "일주")?.value || "").stem;
  const tenGodOf = (label: string, ganji: string) => {
    if (label === "일주") return "일간";
    const stem = splitGanji(ganji).stem;
    return stem && dayStem ? tenGodOfStem(dayStem, stem) || undefined : undefined;
  };
  return (
    <section className="nyai-saju-profile" data-pdf-section="saju-profile">
      <div className="nyai-saju-head">
        <strong>기본 사주 명식</strong>
        <span>{profile.targetYear?.year ? `${profile.targetYear.year}년 세운 ${profile.targetYear.pillar || ""}` : "세운 요약"}</span>
      </div>
      <div className="nyai-saju-birth">
        {[birth.name, birth.birthDate, birth.birthTime, birth.calendarType === "lunar" ? "음력" : "양력", birth.gender].filter(Boolean).join(" · ")}
      </div>
      <SajuPillarTable
        className="nyai-pillar-grid"
        pillars={pillars.map((pillar) => ({ label: pillar.label, ganji: pillar.value, tenGod: tenGodOf(pillar.label, pillar.value) }))}
      />
      <div className="nyai-saju-facts">
        {profile.wording ? (
          <>
            {profile.dayMaster && <span>일간 {profile.dayMaster}</span>}
            {profile.strength && <span>{profile.strength}</span>}
            {profile.yongshin?.core && <span>힘이 되는 기운 {profile.yongshin.core}</span>}
            {profile.johu?.urgentElement && <span>온도를 맞추는 기운 {profile.johu.urgentElement}</span>}
          </>
        ) : (
          <>
            <span>일간 {profile.dayMaster || "미산출"}</span>
            <span>{profile.strength || "신강·신약 미산출"}</span>
            <span>용신 {profile.yongshin?.core || "미산출"}</span>
            <span>조후 {profile.johu?.urgentElement || "미산출"}</span>
          </>
        )}
      </div>
      <div className="nyai-saju-reading">
        {profile.gyeokguk && <p>{profile.gyeokguk}</p>}
        {profile.yongshin?.reading && <p>{profile.yongshin.reading}</p>}
        {profile.johu?.reading && <p>{profile.johu.reading}</p>}
        {profile.daewoonSewoon && <p>{profile.daewoonSewoon}</p>}
        {(highlights.opportunity?.length || highlights.caution?.length) ? (
          <p>
            {highlights.opportunity?.length ? `기회 월운: ${highlights.opportunity.join(", ")}. ` : ""}
            {highlights.caution?.length ? `주의 월운: ${highlights.caution.join(", ")}.` : ""}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function buildBillingGateInput(paymentPayload: Record<string, unknown>, idempotencyKey: string) {
  const runtimeGate = asRecord(paymentPayload.runtimeGate);
  return {
    categoryKey: toText(runtimeGate.categoryKey || paymentPayload.categoryKey) || "premium-consultation",
    subFeatureKey: toText(runtimeGate.subFeatureKey || paymentPayload.subFeatureKey) || FEATURE_KEY,
    featureKey: toText(runtimeGate.featureKey || paymentPayload.featureKey) || FEATURE_KEY,
    reason: toText(runtimeGate.reason || paymentPayload.reason) || FEATURE_REASON,
    productId: toText(runtimeGate.productId || paymentPayload.productId) || "new-year-ai",
    productType: toText(runtimeGate.productType || paymentPayload.productType) || "new-year-ai",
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

const KO_STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
const KO_BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
const HANJA_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const HANJA_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const BRANCH_ANIMALS = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];

// 연도 간지(입춘 무시, 연 단위 근사 — 시즌 배지/테마용. 명리 계산은 서버가 담당)
function yearGanzi(year: number) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  const stemIndex = (year - 4) % 10;
  const branchIndex = (year - 4) % 12;
  return {
    ko: `${KO_STEMS[stemIndex]}${KO_BRANCHES[branchIndex]}`,
    hanja: `${HANJA_STEMS[stemIndex]}${HANJA_BRANCHES[branchIndex]}`,
    animal: BRANCH_ANIMALS[branchIndex],
    elementIndex: Math.floor(stemIndex / 2), // 0목 1화 2토 3금 4수
  };
}

// 세운 천간 오행 → 시즌 테마 컬러 (목/화/토/금/수).
// 페이지 전반의 강조는 앤틱 골드·옥색으로 고정됐고, 이 표는 월별 캘린더의 기회 칸과
// 공유 카드 배경에서만 소비된다. 채도를 낮춘 앤틱 톤이라 골드 옆에서 튀지 않는다.
// 모든 accent는 딥 버건디 배경 위에서 본문 대비 4.5:1 이상이다.
const ELEMENT_THEMES = [
  { name: "목", accent: "#5ea882", soft: "rgba(94, 168, 130, 0.16)", deep: "#16352a" },
  { name: "화", accent: "#c96a6a", soft: "rgba(201, 106, 106, 0.16)", deep: "#4a1420" },
  { name: "토", accent: "#c9a227", soft: "rgba(201, 162, 39, 0.16)", deep: "#3d2a12" },
  { name: "금", accent: "#b9b3a6", soft: "rgba(185, 179, 166, 0.14)", deep: "#2e2b2c" },
  { name: "수", accent: "#7f86c4", soft: "rgba(127, 134, 196, 0.18)", deep: "#241f3d" },
];

function buildSeasonCountdown(targetYear: number) {
  if (!Number.isInteger(targetYear)) return "";
  const now = new Date();
  const janFirst = new Date(targetYear, 0, 1);
  if (now < janFirst) {
    const days = Math.ceil((janFirst.getTime() - now.getTime()) / 86400000);
    return `${targetYear}년 새해까지 D-${days}`;
  }
  if (now.getFullYear() === targetYear) {
    const yearEnd = new Date(targetYear + 1, 0, 1);
    const percent = Math.min(99, Math.max(1, Math.round(((now.getTime() - janFirst.getTime()) / (yearEnd.getTime() - janFirst.getTime())) * 100)));
    return `${targetYear}년의 ${percent}%를 지나는 중`;
  }
  return `${targetYear}년의 흐름을 되짚어 봅니다`;
}

const TIMING_LABELS: Record<string, string> = { 기회: "기회", 주의: "주의", 정비: "정비" };

function quarterSummaries(rows: MonthlyFlowRow[]) {
  return [0, 1, 2, 3].map((quarter) => {
    const months = rows.filter((row) => Math.floor((row.month - 1) / 3) === quarter);
    const count = (timing: string) => months.filter((row) => row.timing === timing).length;
    const opportunity = months.filter((row) => row.timing === "기회").map((row) => `${row.month}월`);
    return {
      quarter: quarter + 1,
      range: `${quarter * 3 + 1}~${quarter * 3 + 3}월`,
      opportunity: count("기회"),
      caution: count("주의"),
      maintain: count("정비"),
      highlight: opportunity.length ? `${opportunity.join("·")} 기회` : count("주의") ? "속도 조절 구간" : "정비 흐름",
    };
  });
}

const DOMAIN_ORDER: { key: keyof MonthlyDomains; label: string; glyph: string }[] = [
  { key: "overall", label: "총운", glyph: "✦" },
  { key: "money", label: "재물", glyph: "◈" },
  { key: "love", label: "애정", glyph: "❤" },
  { key: "career", label: "직업", glyph: "▲" },
  { key: "health", label: "건강", glyph: "✚" },
];
const DOMAIN_LEVEL_CLASS: Record<string, string> = { 강: "strong", 중: "mid", 약: "weak" };

function MonthDomainCards({ domains }: { domains: MonthlyDomains }) {
  const copy = useNewYearAiCopy();
  const cards = DOMAIN_ORDER.map((item) => ({ ...item, signal: domains[item.key] })).filter((item) => item.signal);
  if (!cards.length) return null;
  return (
    <div className="nyai-domain-grid" role="list" aria-label={copy.monthDomainGridAria}>
      {cards.map(({ key, label, glyph, signal }) => {
        const level = signal?.level || "중";
        return (
          <div className="nyai-domain-card" role="listitem" key={key}>
            <div className="nyai-domain-top">
              <span className="nyai-domain-glyph" aria-hidden="true">{glyph}</span>
              <span className="nyai-domain-label">{label}</span>
              <span className={`nyai-domain-level nyai-domain-level--${DOMAIN_LEVEL_CLASS[level] || "mid"}`}>{level}</span>
            </div>
            <div
              className={`nyai-domain-bar nyai-domain-bar--${DOMAIN_LEVEL_CLASS[level] || "mid"}`}
              role="img"
              aria-label={`${label} ${level}`}
            >
              <i />
            </div>
            {signal?.basis ? <p className="nyai-domain-basis">{signal.basis}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

function MonthlyFlowCalendar({ rows, letters }: { rows: MonthlyFlowRow[]; letters: Map<number, MonthLetter> }) {
  const copy = useNewYearAiCopy();
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  if (rows.length !== 12) return null;
  const selected = selectedMonth ? rows.find((row) => row.month === selectedMonth) : null;
  const selectedLetter = selected ? letters.get(selected.month) : null;
  return (
    <section className="nyai-month-calendar" data-pdf-section="monthly-calendar" aria-label={copy.monthCalendarAria}>
      <div className="nyai-month-head">
        <strong>12개월 운세 캘린더</strong>
        <span>달을 누르면 총운·재물·애정·직업·건강과 그 달의 조언이 열립니다</span>
      </div>
      <div className="nyai-quarter-row">
        {quarterSummaries(rows).map((item) => (
          <div className="nyai-quarter-card" key={item.quarter}>
            <span>{item.quarter}분기 · {item.range}</span>
            <strong>{item.highlight}</strong>
            <small>기회 {item.opportunity} · 주의 {item.caution} · 정비 {item.maintain}</small>
          </div>
        ))}
      </div>
      <div className="nyai-month-grid" role="list">
        {rows.map((row) => (
          <button
            type="button"
            role="listitem"
            key={row.month}
            className={`nyai-month-cell nyai-month-cell--${row.timing === "기회" ? "opportunity" : row.timing === "주의" ? "caution" : "maintain"}${selectedMonth === row.month ? " is-selected" : ""}`}
            onClick={() => setSelectedMonth(selectedMonth === row.month ? null : row.month)}
            aria-label={`${row.month}월 ${row.pillar} ${row.timing}`}
            aria-pressed={selectedMonth === row.month}
          >
            <strong>{row.month}월</strong>
            <span>{row.pillar}</span>
            <small>{TIMING_LABELS[row.timing] || row.timing}</small>
          </button>
        ))}
      </div>
      {selected ? (
        <div className="nyai-month-detail">
          <strong>{selected.month}월 · {selected.pillar} ({selected.element})</strong>
          <p className="nyai-month-meta">십신 {selected.tenGod || "미산출"} — {selected.domain || "생활 리듬 조정"}. {selected.relationToDayBranch}</p>
          {selected.domains ? (
            <MonthDomainCards domains={selected.domains} />
          ) : null}
          {selectedLetter?.body ? (
            <div className="nyai-month-letter">
              <span className="nyai-month-letter-label">{selected.month}월 조언 편지</span>
              <AiResultProse value={selectedLetter.body} />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="nyai-month-hint">색은 계산된 판정입니다 — 밝은 칸은 기회, 붉은 칸은 주의, 회색 칸은 정비의 달.</p>
      )}
    </section>
  );
}

// SNS 공유 카드 (1080×1350) — 캔버스 직접 드로잉, 외부 요청 없음
async function drawShareCard(options: {
  year: number;
  ganziHanja: string;
  ganziKo: string;
  name: string;
  rows: MonthlyFlowRow[];
  theme: { accent: string; deep: string };
}) {
  const { year, ganziHanja, ganziKo, name, rows, theme } = options;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("share canvas unavailable");

  // 공유 카드도 페이지와 같은 칠흑·버건디 베이스에 앤틱 골드·옥색을 쓴다.
  // 세운 오행색(theme.deep)은 중간 정지점에만 남겨 해마다 다른 결을 유지한다.
  const gradient = context.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#100609");
  gradient.addColorStop(0.55, theme.deep);
  gradient.addColorStop(1, "#0a0507");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1080, 1350);

  context.strokeStyle = "#c9a227";
  context.lineWidth = 3;
  context.strokeRect(48, 48, 1080 - 96, 1350 - 96);
  context.strokeStyle = "rgba(201, 162, 39, 0.4)";
  context.lineWidth = 1;
  context.strokeRect(62, 62, 1080 - 124, 1350 - 124);

  context.textAlign = "center";
  context.fillStyle = "#cbb49f";
  context.font = "600 44px 'Noto Sans KR', sans-serif";
  context.fillText("신년운세 전문가 상담", 540, 200);

  context.fillStyle = "#c9a227";
  context.font = "800 220px 'Nanum Myeongjo', 'Noto Serif KR', serif";
  context.fillText(ganziHanja, 540, 560);

  context.fillStyle = "#f2e6d8";
  context.font = "800 88px 'Nanum Myeongjo', 'Noto Serif KR', serif";
  context.fillText(`${year} ${ganziKo}년`, 540, 700);

  if (name) {
    context.fillStyle = "#e3c46a";
    context.font = "600 52px 'Noto Sans KR', sans-serif";
    context.fillText(`${name}님의 새해 흐름`, 540, 800);
  }

  const opportunity = rows.filter((row) => row.timing === "기회").map((row) => `${row.month}월`).slice(0, 4);
  const caution = rows.filter((row) => row.timing === "주의").map((row) => `${row.month}월`).slice(0, 4);
  context.font = "600 46px 'Noto Sans KR', sans-serif";
  context.fillStyle = "#6fb79f";
  context.fillText(opportunity.length ? `기회의 달 · ${opportunity.join(" ")}` : "기회의 달을 함께 찾아드립니다", 540, 950);
  context.fillStyle = "#e08a8a";
  context.fillText(caution.length ? `쉬어갈 달 · ${caution.join(" ")}` : "무리하지 않는 리듬이 열쇠", 540, 1030);

  context.fillStyle = "#cbb49f";
  context.font = "500 38px 'Noto Sans KR', sans-serif";
  context.fillText("code-destiny.com", 540, 1230);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("share blob failed"))), "image/png");
  });
}

// 이 블록에서 --nyai-accent(세운 오행색)는 월별 캘린더 안쪽에서만 쓴다.
// 페이지 전반의 강조는 앤틱 골드(--nyai-gold-*)와 옥색(--nyai-jade-*)으로 고정한다.
const NYAI_SEASON_CSS = `
/* 구매 동선 D5: 가격 한 줄·결제 직전 요약(app/components/purchase-flow)의 색을 이 화면의 금빛·글자색으로 잇는다. */
.nyai-purchase {
  --pe-ink: var(--nyai-text);
  --pe-muted: var(--nyai-text-dim);
  --pe-line: var(--nyai-gold-dim);
}
.nyai-form .nyai-purchase-line { margin: 0 0 18px; }
.nyai-form .nyai-purchase-summary { margin: 18px 0 0; }
/* .nyai-page h3 의 700 은 주아체를 가짜 굵게 만든다 — 요약 제목은 주아 400. */
.nyai-page .nyai-purchase h3 { font-family: var(--font-display); font-weight: 400; }
.nyai-ganzi-chip {
  display: inline-block;
  margin-top: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-family: var(--nyai-serif);
  font-style: normal;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--nyai-gold-bright);
  background: var(--nyai-gold-veil);
  border: 1px solid var(--nyai-gold-dim);
}

.nyai-countdown {
  margin: 8px 0 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--nyai-gold-bright);
}

.nyai-year-field > span {
  display: block;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 8px;
}

/* 폼 열이 좁은 2열(1024~1280, 칸 약 189px)에서는 반 폭에 칩 3개가 52px로 눌리고, 같은 행의 양력/음력 라벨이
   이 필드 높이(261px)까지 늘어나 select가 139px가 됐다. 연도 필드는 한 행을 다 쓴다. */
.nyai-grid > .nyai-year-field { grid-column: 1 / -1; }

.nyai-year-chips {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 8px;
  border: 1px solid color-mix(in srgb, var(--cd-neo-moon-champagne) 18%, transparent);
  border-radius: 12px;
  background:
    radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--cd-neo-moon-champagne) 8%, transparent) 0 1px, transparent 1.5px),
    color-mix(in srgb, var(--cd-neo-moon-paper) 44%, transparent);
  background-size: 14px 14px, auto;
}

.nyai-year-chip {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 44px;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--cd-neo-moon-champagne) 20%, transparent);
  background: color-mix(in srgb, var(--cd-neo-moon-sheet) 55%, transparent);
  color: inherit;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.nyai-year-chip::before {
  content: "";
  position: absolute;
  top: 9px;
  left: 8px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--cd-neo-moon-champagne) 45%, transparent);
}

.nyai-year-chip strong { padding-left: 8px; font-size: 14px; }

.nyai-year-chip small {
  font-size: 12px;
  color: var(--nyai-text-dim);
}

.nyai-year-chip.is-active {
  border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 82%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--cd-neo-moon-champagne) 21%, transparent), color-mix(in srgb, var(--cd-neo-moon-lavender) 28%, transparent));
  box-shadow: inset 0 0 0 1px rgba(255, 242, 194, .1), 0 8px 18px rgba(0, 0, 0, .18);
}

.nyai-year-chip.is-active::before { background: var(--nyai-gold-bright); box-shadow: 0 0 9px var(--nyai-gold); }
.nyai-year-chip:focus-visible { outline: 2px solid var(--nyai-gold-bright); outline-offset: 2px; }
.nyai-year-chip:not(:disabled):active { transform: translateY(1px); }

.nyai-year-status {
  display: block;
  margin-top: 8px;
  color: var(--nyai-text-dim);
  font-size: 14px;
  line-height: 1.45;
}

.nyai-year-field input {
  margin-top: 8px;
  width: 100%;
}

.nyai-result-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.nyai-month-calendar {
  border: 1px solid var(--nyai-gold-hair);
  border-radius: 16px;
  padding: 14px;
  background: color-mix(in srgb, var(--cd-neo-moon-paper) 62%, transparent);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nyai-month-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px;
}

.nyai-month-head strong {
  font-family: var(--nyai-serif);
  font-size: 15px;
  color: var(--nyai-gold-bright);
}

.nyai-month-head span {
  word-break: keep-all;
  font-size: 12px;
  color: var(--nyai-text-dim);
}

.nyai-quarter-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.nyai-quarter-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--cd-neo-moon-ink) 5%, transparent);
  border: 1px solid var(--nyai-gold-hair);
}

.nyai-quarter-card span { font-size: 12px; color: var(--nyai-text-dim); }
/* 세운 오행색 유지 구역 — 분기 요약과 아래 월별 칸이 그 해의 기운을 색으로 전달한다. */
.nyai-quarter-card strong { font-size: 12px; color: var(--nyai-accent, #c9a227); }
.nyai-quarter-card small { font-size: 12px; word-break: keep-all; color: var(--nyai-text-dim); }

.nyai-month-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.nyai-month-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  min-height: 44px;
  padding: 10px 9px;
  border-radius: 12px;
  border: 1px solid var(--nyai-gold-hair);
  background: color-mix(in srgb, var(--cd-neo-moon-ink) 4%, transparent);
  color: inherit;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.2s ease;
}

.nyai-month-cell strong { font-size: 13px; }
.nyai-month-cell span { font-family: var(--nyai-serif); font-size: 12px; color: var(--nyai-text-dim); }
.nyai-month-cell small { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; }

/* 기회 칸은 그 해 세운의 오행색을 그대로 입는다(정보 전달 + 해마다 다른 시즌 아이덴티티). */
.nyai-month-cell--opportunity {
  border-color: var(--nyai-accent, #c9a227);
  background: var(--nyai-accent-soft, color-mix(in srgb, var(--cd-neo-moon-gold) 16%, transparent));
}
/* 세운 오행색을 밝은 잉크에 섞는다. 화(火) 원색은 이 칸 위에서 4.1:1이었다. */
.nyai-month-cell--opportunity small { color: color-mix(in srgb, var(--nyai-accent, #c9a227) 65%, var(--cd-neo-moon-ink)); }

.nyai-month-cell--caution {
  border-color: rgba(224, 138, 138, 0.5);
  background: rgba(150, 40, 55, 0.24);
}
.nyai-month-cell--caution small { color: var(--nyai-danger); }

.nyai-month-cell--maintain {
  border-color: color-mix(in srgb, var(--cd-neo-moon-lavender) 28%, transparent);
  background: color-mix(in srgb, var(--cd-neo-moon-lavender) 8%, transparent);
}
.nyai-month-cell--maintain small { color: var(--nyai-text-dim); }

.nyai-month-cell.is-selected {
  transform: translateY(-2px);
  border-width: 2px;
}

.nyai-month-detail {
  border-radius: 12px;
  border: 1px dashed var(--nyai-gold-dim);
  padding: 10px 12px;
}

.nyai-month-detail strong {
  font-family: var(--nyai-serif);
  font-size: 14px;
  color: var(--nyai-accent, #c9a227);
}

.nyai-month-detail p {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.72;
  color: var(--nyai-text);
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.nyai-month-hint {
  margin: 0;
  font-size: 12px;
  color: var(--nyai-text-dim);
}

.nyai-month-meta {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--nyai-text-dim);
}

.nyai-domain-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}

.nyai-domain-card {
  border-radius: 12px;
  border: 1px solid var(--nyai-gold-hair);
  background: color-mix(in srgb, var(--cd-neo-moon-ink) 4%, transparent);
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nyai-domain-top {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nyai-domain-glyph { font-size: 12px; color: var(--nyai-text-dim); }
.nyai-domain-label { font-size: 12.5px; font-weight: 700; }
.nyai-domain-level {
  margin-left: auto;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  padding: 1px 7px;
  border-radius: 999px;
}
.nyai-domain-level--strong { color: color-mix(in srgb, var(--nyai-accent, #c9a227) 65%, var(--cd-neo-moon-ink)); background: var(--nyai-accent-soft, color-mix(in srgb, var(--cd-neo-moon-gold) 16%, transparent)); }
.nyai-domain-level--mid { color: var(--nyai-text); background: color-mix(in srgb, var(--cd-neo-moon-ink) 10%, transparent); }
.nyai-domain-level--weak { color: var(--nyai-text-dim); background: color-mix(in srgb, var(--cd-neo-moon-lavender) 10%, transparent); }

.nyai-domain-bar {
  height: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--cd-neo-moon-ink) 10%, transparent);
  overflow: hidden;
}
.nyai-domain-bar i {
  display: block;
  height: 100%;
  border-radius: 999px;
}
.nyai-domain-bar--strong i { width: 100%; background: var(--nyai-accent, #c9a227); }
.nyai-domain-bar--mid i { width: 60%; background: color-mix(in srgb, var(--cd-neo-moon-ink) 42%, transparent); }
.nyai-domain-bar--weak i { width: 32%; background: color-mix(in srgb, var(--cd-neo-moon-lavender) 40%, transparent); }

.nyai-domain-basis {
  margin: 0;
  font-size: 12px;
  line-height: 1.62;
  color: var(--nyai-text-dim);
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.nyai-month-letter {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--nyai-gold-hair);
  display: grid;
  gap: 6px;
}

.nyai-month-letter-label {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--nyai-accent, #c9a227);
}

.nyai-question-answer {
  border: 1px solid var(--nyai-jade);
  border-radius: var(--nyai-radius-md, 16px);
  padding: 16px;
  background: var(--nyai-jade-veil);
  display: grid;
  gap: 10px;
}

/* 인용 부호를 대신하는 조판 규칙 — 카드 장식 띠가 아니라 사용자가 남긴 말의 표시다. */
.nyai-qa-question {
  margin: 0;
  padding: 0.1em 0 0.1em 1em;
  border-left: 2px solid var(--nyai-jade);
  font-family: var(--nyai-serif);
  font-size: 15.5px;
  font-weight: 700;
  line-height: 1.7;
  color: var(--nyai-text);
}

.nyai-letter-accordion {
  border: 1px solid var(--nyai-gold-hair);
  border-radius: var(--nyai-radius-md, 16px);
  padding: 14px;
  background: color-mix(in srgb, var(--cd-neo-moon-paper) 62%, transparent);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nyai-letter-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.nyai-letter-card {
  grid-column: span 1;
  border-radius: var(--nyai-radius-md, 16px);
  border: 1px solid var(--nyai-gold-hair);
  background: color-mix(in srgb, var(--cd-neo-moon-ink) 4%, transparent);
}

.nyai-letter-card[open] {
  grid-column: 1 / -1;
  border-color: var(--nyai-gold-dim);
}

.nyai-letter-card summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  min-height: 44px;
  padding: 10px 12px;
  cursor: pointer;
  list-style: none;
}

.nyai-letter-card summary::-webkit-details-marker { display: none; }

.nyai-letter-month {
  font-family: var(--nyai-serif);
  font-size: 14px;
  font-weight: 900;
}

.nyai-letter-ganji {
  font-family: var(--nyai-serif);
  font-size: 12px;
  color: var(--nyai-text-dim);
}

.nyai-letter-keyword {
  font-size: 12px;
  font-weight: 700;
  color: var(--nyai-gold-bright);
  flex-basis: 100%;
}

.nyai-letter-card[open] .nyai-letter-keyword {
  flex-basis: auto;
}

.nyai-letter-body {
  padding: 0 12px 14px;
  font-size: 13.5px;
  line-height: 1.8;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.nyai-recent-list {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.nyai-recent-list > strong {
  font-size: 12px;
  color: var(--nyai-gold-bright);
}

.nyai-recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--nyai-gold-hair);
  background: color-mix(in srgb, var(--cd-neo-moon-sheet) 50%, transparent);
  color: inherit;
  cursor: pointer;
  font-size: 13px;
  transition: border-color 0.2s ease;
}

.nyai-recent-item:hover {
  border-color: var(--nyai-gold);
}

.nyai-recent-item small { color: var(--nyai-text-dim); }

@media (max-width: 720px) {
  .nyai-quarter-row { grid-template-columns: repeat(2, 1fr); }
  .nyai-month-grid { grid-template-columns: repeat(3, 1fr); }
  .nyai-year-chips { grid-template-columns: 1fr 1fr; }
  .nyai-letter-grid { grid-template-columns: repeat(2, 1fr); }
  .nyai-report-details > summary { padding: 14px; }
  .nyai-report-body { padding: 14px 14px 16px; font-size: 15px; }
}
`;

const NYAI_READING_ROOM_CSS = `
.nyai-page .nyai-intro {
  position: relative;
  isolation: isolate;
  min-height: 318px;
  overflow: hidden;
  border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 34%, transparent);
  background: var(--cd-neo-moon-deep);
  box-shadow: 0 22px 56px rgba(0, 0, 0, .42), inset 0 1px 0 rgba(255, 240, 202, .1);
}

.nyai-page .nyai-intro-art {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--cd-neo-moon-paper) 98%, transparent) 0%, color-mix(in srgb, var(--cd-neo-moon-paper) 84%, transparent) 46%, color-mix(in srgb, var(--cd-neo-moon-paper) 16%, transparent) 100%),
    url('/fuctionassets/new-year-almanac-v1.webp') center / cover no-repeat;
}

.nyai-page .nyai-intro > :not(.nyai-intro-art) { position: relative; z-index: 1; }
/* 원 장식은 위 규칙에 relative로 바뀌어 그리드 첫 칸을 차지했고(상담 카드·소개 글이 한 칸씩 밀림),
   그림 속 나침반과 겹쳐 떠도는 고리로 보였다. 그림이 같은 역할을 하므로 뺀다. */
.nyai-page .nyai-intro .nyai-orbit { display: none; }
/* 그림은 왼쪽이 어둡고 오른쪽에 밝은 나침반이 있다. 글은 어두운 왼쪽에 둔다.
   나침반은 판 폭의 약 62~94%를 차지해(원본 1600×900의 x 980~1420, cover로 판 높이에 맞춰진다) 오른쪽 열에 둔 요약 카드가
   그것을 가렸다(2026-10-30 QA). 오른쪽 열은 그림 몫으로 비우고, 카드는 자리가 나는 넓은 화면에서만 글과 나침반 사이에 둔다. */
.nyai-page .nyai-intro { grid-template-columns: minmax(0, 1fr) minmax(210px, 340px); }
@media (max-width: 1199px) { .nyai-page .nyai-intro .nyai-consult-card { display: none; } }
@media (min-width: 1200px) {
  .nyai-page .nyai-intro { grid-template-columns: minmax(0, 1fr) 240px calc(50% - 140px); column-gap: 28px; }
}
.nyai-page .nyai-intro-copy { max-width: 56ch; align-self: center; order: -1; }
.nyai-page .nyai-intro-copy h2 { text-wrap: balance; word-break: keep-all; }
.nyai-page .nyai-intro .nyai-eyebrow { color: var(--cd-neo-moon-gold); font-size: 12px; letter-spacing: .14em; }
.nyai-page .nyai-intro h1 { color: var(--cd-neo-moon-ink); font-size: clamp(2rem, 4vw, 3.4rem); letter-spacing: -.02em; }
.nyai-page .nyai-intro .nyai-consult-card {
  /* stretch면 소개 글 높이(645px)까지 늘어나 줄 아래 250px가 빈 판으로 남았다. */
  align-self: center;
  background: color-mix(in srgb, var(--cd-neo-moon-paper) 76%, transparent);
  border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 25%, transparent);
  backdrop-filter: blur(10px);
}
.nyai-page .nyai-workspace { align-items: start; }
.nyai-page :is(.nyai-form, .nyai-chat) {
  border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 24%, transparent);
  box-shadow: 0 18px 42px rgba(0, 0, 0, .28), inset 0 1px 0 rgba(255, 240, 202, .08);
}
.nyai-page .nyai-primary {
  min-height: 52px;
  border-radius: 14px;
  background: var(--cd-neo-moon-champagne);
  color: var(--cd-neo-moon-paper);
  box-shadow: 0 12px 28px color-mix(in srgb, var(--cd-neo-moon-gold) 18%, transparent);
}
.nyai-page .nyai-primary:hover { background: var(--cd-neo-moon-gold); transform: translateY(-1px); }
.nyai-page .nyai-category-chip.is-active,
.nyai-page .nyai-year-chip.is-active { border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 72%, transparent); background: color-mix(in srgb, var(--cd-neo-moon-champagne) 14%, transparent); }
.nyai-page .nyai-message,
.nyai-page .nyai-month-calendar,
.nyai-page .nyai-report-details { border-color: color-mix(in srgb, var(--cd-neo-moon-champagne) 22%, transparent); background-color: color-mix(in srgb, var(--cd-neo-moon-paper) 68%, transparent); }
@media (max-width: 860px) {
  /* 한 열에서는 상담 대상자 요약이 바로 아래 폼과 같은 값을 "아직 비어 있습니다"로 먼저 보여 제목을 386px 밀어냈다.
     요약은 두 열(데스크톱)에서만 둔다. */
  .nyai-page .nyai-intro { grid-template-columns: minmax(0, 1fr); }
  .nyai-page .nyai-intro .nyai-consult-card,
  .nyai-page .nyai-intro::after { display: none; }
  /* 전폭 글이 그림 오른쪽의 밝은 나침반까지 걸쳐 읽기 어려웠다. 가로 그라데이션 대신 고르게 어둡게 깐다.
     .86은 그림이 거의 안 보여 답답했다. .78에서도 본문이 가장 밝은 배경 픽셀 대비 5.2:1이다(2026-10-31 360·390·768 실측). */
  .nyai-page .nyai-intro-art {
    background:
      linear-gradient(color-mix(in srgb, var(--cd-neo-moon-paper) 78%, transparent), color-mix(in srgb, var(--cd-neo-moon-paper) 78%, transparent)),
      url('/fuctionassets/new-year-almanac-v1-960.webp') 68% center / cover no-repeat;
  }
}
@media (max-width: 720px) {
  .nyai-page .nyai-intro { min-height: 0; }
  .nyai-page .nyai-intro-copy { padding-top: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .nyai-page .nyai-primary { transition: none; }
  .nyai-page .nyai-primary:hover { transform: none; }
}
`;

export default function NewYearAiConsultationPage({paymentSurface="web",ProfilePicker,TossPrice}:{paymentSurface?:"web"|"toss";ProfilePicker?:ComponentType<{onSelect:(seed:AiPrefillSeed)=>void}>;TossPrice?:TossTeaPriceComponent}) {
  const price = useTossExpertPrice("new-year-ai-consultation", paymentSurface === "toss");
  useProductView(paymentSurface === 'toss' ? '' : FEATURE_KEY, 'yearly');
  const [clientReady, setClientReady] = useState(false);
  const copy = useNewYearAiCopy();
  const {locale:tossLocale,copy:tossCopy}=useTossConsultationCopy(paymentSurface === 'toss');
  const tossJapanese=paymentSurface==='toss'&&tossLocale==='ja'?TOSS_NEW_YEAR_JA:null;
  const [form, setForm] = useState<ConsultationForm>(() => paymentSurface === 'toss' ? defaultForm() : applyProfileSeedWithTimeUnknown(buildInitialForm(), readAiProfileSeed()));
  const [birthDateInvalid, setBirthDateInvalid] = useState(false);
  const [status, setStatus] = useState<FlowStatus>("idle");
  // FLOW_V2(STEP 5b): 결제가 필요할 때 기존 게이트 대신 한 장 결제 시트를 연다(같은 게이트 인자·같은 후속 처리).
  const { openPaymentSheet, paymentSheet } = usePaymentSheetGate();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [accessType, setAccessType] = useState<AccessType | "">("");
  // 장 읽기 도구는 서버가 저장을 확정한 결과(completed·saved)에만 붙인다 — 표지의 재열람 안내가 사실이어야 한다.
  const [resultSaved, setResultSaved] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [serverSections, setServerSections] = useState<ConsultationSection[]>([]);
  const [readingCount, setReadingCount] = useState<{ completed: number; total: number } | null>(null);
  const [sajuProfile, setSajuProfile] = useState<SajuProfile | null>(null);
  const [monthlyFlow, setMonthlyFlow] = useState<MonthlyFlowRow[]>([]);
  const [remedyCases, setRemedyCases] = useState<unknown>(null);
  const [actionPlan, setActionPlan] = useState<unknown>(null);
  const [targetYearInfo, setTargetYearInfo] = useState<TargetYearInfo | null>(null);
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
  const [showCustomYear, setShowCustomYear] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const startLockRef = useRef(false);
  const resultLoadScopeRef = useRef<(() => boolean) | null>(null);
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const pendingGenerationRef = useRef<{ payload: Record<string, unknown>; key: string; access: Record<string, unknown> } | null>(null);
  const autoResumeRef = useRef({ timer: 0, rounds: 0, best: 0 });
  // 서버가 연 무료 다시 시도(같은 결제 건)의 상담 id. 있으면 새 결제 대신 빠진 분야 다시 쓰기·환불 요청만 보여 준다.
  const [retryOffer, setRetryOffer] = useState("");
  const [retryBusy, setRetryBusy] = useState(false);
  const [refundRequestNotice, setRefundRequestNotice] = useState("");
  const resumeGenerationRef = useRef<() => void>(() => {});
  const [reloadEpoch, setReloadEpoch] = useState(0);
  const [viewedSession, setViewedSession] = useState("");
  const [checkingHistory, setCheckingHistory] = useState(paymentSurface !== "toss");
  const [tossRecovery,setTossRecovery]=useState<'none'|'checking'|'allowed'|'denied'|'error'>(()=>paymentSurface==='toss'&&typeof window!=='undefined'&&Boolean(new URLSearchParams(window.location.search).get('sid'))?'checking':'none');
  const [tossFailureCode,setTossFailureCode]=useState('');
  const tossRevision=useRef(0),tossBusy=useRef(false),tossViewedId=useRef('');
  const captureDeliveryScope = usePaidDeliveryScope(() => {
    pendingGenerationRef.current = null; startLockRef.current = false; resultLoadScopeRef.current = null;
    window.clearTimeout(autoResumeRef.current.timer); autoResumeRef.current = { timer: 0, rounds: 0, best: 0 };
    idempotencyKeyRef.current = createIdempotencyKey();
    if(paymentSurface==='toss'){tossRevision.current++;tossBusy.current=false;tossViewedId.current='';setForm(defaultForm());setTossFailureCode('');setTossRecovery(typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sid')?'checking':'none');}
    setMessages([]); setServerSections([]); setSajuProfile(null); setMonthlyFlow([]); setRemedyCases(null); setActionPlan(null); setTargetYearInfo(null); setRecentSessions([]);
    setStatus("idle"); setError(""); setNotice(""); setReloadEpoch(value => value + 1);
  });
  const resultRef = useRef<HTMLDivElement | null>(null);
  const { seed: profileSeed, seedVersion, reload: reloadProfileSeed } = useAiProfileSeed({enabled:paymentSurface !== 'toss'});
  const formTouchedRef = useRef(false);
  // 인생 보정: 저장 프로필을 골라 그대로 상담할 때만 그 프로필 id 를 함께 보낸다(서버가 본인·동의를 확인한다).
  const historySeedRef = useRef<AiPrefillSeed | null>(null);

  // 정적 내보내기용 서버 HTML은 그대로 유지하고, 폼이 보이기 전 광고/시즌 링크의 연도를 반영한다.
  // Toss 및 연도 없는 일반 진입은 기존 기본값, 로그인 왕복은 아래의 사용자 입력 복원이 우선한다.
  useEffect(() => {
    if (paymentSurface === "web") {
      const requestedYear = requestedNewYearTargetYear(window.location.search);
      if (requestedYear !== null) {
        const current = newYearCurrentYear();
        setForm((prev) => ({ ...prev, targetYear: String(requestedYear) }));
        setShowCustomYear(requestedYear !== current && requestedYear !== current + 1);
      }
    }
    setClientReady(true);
  }, [paymentSurface]);

  // 서버에서 프로필 카드가 뒤늦게 도착해도, 사용자가 입력을 시작하기 전이라면 폼에 반영
  useEffect(() => {
    if (paymentSurface === 'toss' || !profileSeed) return;
    setForm((prev) => (formTouchedRef.current ? prev : applyProfileSeedWithTimeUnknown(prev, profileSeed)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedVersion]);

  // 저장 프로필을 골라 시각이 채워지면 "시간 모름" 표시를 끈다 — 화면 표시와 요청 값(birthTime)이 어긋나지 않게.
  useEffect(() => {
    if (form.birthTimeUnknown && form.birthTime) setForm((prev) => ({ ...prev, birthTimeUnknown: false }));
  }, [form.birthTime, form.birthTimeUnknown]);

  // 로그인 벽에서 맡겨 둔 입력을 되살린다(로그인하고 같은 주소로 돌아온 경우). 저장 프로필보다 앞선다.
  useEffect(() => {
    if (paymentSurface === 'toss') return;
    const kept = takeLoginWallDraft<ConsultationForm>(FEATURE_KEY);
    if (!kept) return;
    formTouchedRef.current = true;
    setForm((prev) => mergeDraftShape(prev, kept));
    if (/^\d{4}$/.test(kept.targetYear)) {
      const restoredYear = Number(kept.targetYear);
      const current = newYearCurrentYear();
      setShowCustomYear(restoredYear !== current && restoredYear !== current + 1);
    }
    revealLoginWallResume('#new-year-form button[type="submit"]');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadFormFromProfileCard(selectedSeed?: AiPrefillSeed) {
    if (selectedSeed) formTouchedRef.current = true;
    historySeedRef.current = selectedSeed || null;
    void (selectedSeed ? Promise.resolve(selectedSeed) : reloadProfileSeed()).then((seed) => {
      if (seed) setForm((prev) => applyProfileSeedToForm(prev, seed));
    });
  }

  const applyResult = useCallback((result: ConsultationResult) => {
    if (paymentSurface !== 'toss' && result.ok && result.status === 'completed' && (result.sessionId || result.resultId)) {
      trackConsultationCompleted({id:result.sessionId || result.resultId || '',status:'completed',featureKey:FEATURE_KEY});
    }
    setAccessType(result.accessType || "");
    setResultSaved(result.status === "completed" && result.saved === true);
    setMessages(Array.isArray(result.messages) ? result.messages : []);
    setServerSections(Array.isArray(result.sections) ? result.sections : []);
    setReadingCount(result.status && result.status !== "completed" ? result.progress ?? null : null);
    setSajuProfile(result.sajuProfile || null);
    setMonthlyFlow(Array.isArray(result.monthlyFlow) ? result.monthlyFlow : []);
    setRemedyCases(result.remedyCases && typeof result.remedyCases === "object" ? result.remedyCases : null);
    setActionPlan(Array.isArray(result.actionPlan) && result.actionPlan.length ? result.actionPlan : null);
    setTargetYearInfo(result.targetYear || null);
    setNotice("");
    setError("");
    setStatus(result.status && result.status !== "completed" ? "reading" : "ready");
    if (paymentSurface !== "toss" && result.sessionId) rememberNewYearSession(result.sessionId);
  }, [paymentSurface]);

  // 이번 호출로 생성을 끝내지 못하면 오류로 닫지 않고 같은 상담을 잠시 뒤 이어 쓴다. 한도를 넘으면 저장 보존 안내와 버튼으로 바꾼다.
  const scheduleAutoResume = useCallback(() => {
    reportPaidResumeOutcome(FEATURE_KEY, "retrying");
    const state = autoResumeRef.current;
    window.clearTimeout(state.timer);
    const rounds = state.rounds + 1;
    if (rounds > NEW_YEAR_AUTO_RESUME_ROUNDS) {
      autoResumeRef.current = { ...state, rounds, timer: 0 };
      setNotice(""); setError(NEW_YEAR_STALLED_MESSAGE); setStatus("error");
      return false;
    }
    const timer = window.setTimeout(() => {
      autoResumeRef.current = { ...autoResumeRef.current, timer: 0 };
      resumeGenerationRef.current();
    }, NEW_YEAR_AUTO_RESUME_DELAY_MS * rounds);
    autoResumeRef.current = { ...state, rounds, timer };
    setError(""); setNotice(NEW_YEAR_SLOW_NOTICE); setStatus("reading");
    return false;
  }, []);

  const startConsultation = useCallback(async (
    payload: Record<string, unknown>, idempotencyKey: string, access: Record<string, unknown>,
  ) => {
    const isCurrent = captureDeliveryScope();
    pendingGenerationRef.current = { payload, key: idempotencyKey, access };
    setStatus("reading");
    // 결제창의 "이용권이 필요합니다" 안내를 생성 시작 안내로 바꾼다. 같은 상담 이어쓰기(access 없음)는 비운다.
    setError("");
    setNotice(access.billingGate || access.accessToken ? NEW_YEAR_PAID_NOTICE : "");
    const finishTerminalDelivery = (result: ConsultationResult) => {
      const offer = newYearRetryOffer(result);
      const terminal = offer ? null : newYearTerminalDelivery(result);
      if (offer || terminal) {
        pendingGenerationRef.current = null;
        window.clearTimeout(autoResumeRef.current.timer); autoResumeRef.current = { timer: 0, rounds: 0, best: 0 };
        setRetryOffer(offer);
        setNotice(""); setError(terminal?.message || NEW_YEAR_RETRY_MESSAGE); setStatus("error");
        reportPaidResumeOutcome(FEATURE_KEY, terminal?.status || "failed");
        return true;
      }
      return false;
    };
    let transientFailures = 0, pollFailures = 0;
    for (let wave = 0; wave < 18; wave += 1) {
      if (!isCurrent()) return false;
      const pending = pendingGenerationRef.current;
      if (!pending) return false;
      // 숨은 탭: 상담이 이미 있으면 생성 화면을 그대로 두고 멈춘다. 복귀하면 ?sid= 로 저장된 분야부터 이어 쓴다(loadSession).
      // 결제 직후 상담이 아직 없으면 시작 요청은 보내 서버에 상담을 만든다(그 뒤로는 복구 크론도 이어 쓴다).
      const knownSession = typeof pending.payload.resumeSessionId === "string" ? pending.payload.resumeSessionId : "";
      if (document.hidden && knownSession) { rememberNewYearSession(knownSession); setNotice(NEW_YEAR_PAUSED_NOTICE); reportPaidResumeOutcome(FEATURE_KEY, "retrying"); return false; }
      let response: Response, result: ConsultationResult;
      try {
        const started = await postJson<ConsultationResult>("/api/new-year-ai/start", { ...pending.payload, ...pending.access }, pending.key);
        response = started.response; result = started.payload;
      } catch {
        if (!isCurrent()) return false;
        // 연결이 거듭 끊겨도 오류로 닫지 않고 같은 요청 키로 자동 이어쓰기에 넘긴다.
        if (++transientFailures > 2) return scheduleAutoResume();
        await sleep(1500 * transientFailures); continue;
      }
      if (!isCurrent()) return false;
      const sessionId = result.sessionId || result.resultId;
      if (sessionId) {
        pendingGenerationRef.current = { payload: { resumeSessionId: sessionId }, key: idempotencyKey, access: {} };
        rememberNewYearSession(sessionId);
      }
      if (finishTerminalDelivery(result)) return false;
      if (!response.ok || !result.ok) {
        if (!isRetriableResultPollFailure(response.status, result)) throw new Error(result.message || SERVER_ERROR_MESSAGE);
        if (++transientFailures > 2) return scheduleAutoResume();
        await sleep(1500 * transientFailures); continue;
      }
      transientFailures = 0;
      if (result.status === "generating" && result.sessionId) {
        try {
          result = await pollNewYearResult(result.sessionId, isCurrent);
        } catch {
          if (!isCurrent()) return false;
          // 대기 조회가 끝내 실패해도 같은 상담 시작을 다시 불러 서버의 현재 상태를 이어받는다.
          if (++pollFailures > 2) return scheduleAutoResume();
          await sleep(1500 * pollFailures); continue;
        }
      }
      if (!isCurrent()) return false;
      if (finishTerminalDelivery(result)) return false;
      if (result.status === "completed" && result.saved === true) {
        applyResult(result); pendingGenerationRef.current = null;
        window.clearTimeout(autoResumeRef.current.timer); autoResumeRef.current = { timer: 0, rounds: 0, best: 0 };
        return true;
      }
      applyResult(result);
      const saved = result.progress?.completed || 0;
      if (saved > autoResumeRef.current.best) autoResumeRef.current = { ...autoResumeRef.current, best: saved, rounds: 0 };
      setNotice(`저장된 분야 ${saved}/${result.progress?.total || READING_SECTION_TOTAL} · 이어서 준비하고 있습니다.`);
    }
    // 한 번에 끝내지 못한 긴 생성도 멈춘 채 두지 않는다.
    return scheduleAutoResume();
  }, [applyResult, captureDeliveryScope, scheduleAutoResume]);

  const loadSession = useCallback(async (sessionId: string) => {
    // A discarded mount must not keep a read lock alive on the next mount.
    // Active generation and reads in the current owner scope remain exclusive.
    if (startLockRef.current && (!resultLoadScopeRef.current || resultLoadScopeRef.current())) return false;
    const isCurrent = captureDeliveryScope();
    resultLoadScopeRef.current = isCurrent;
    startLockRef.current = true;
    try {
      const response = await authFetch(`/api/new-year-ai/result?sessionId=${encodeURIComponent(sessionId)}`);
      const result = await response.json().catch(() => ({})) as ConsultationResult;
      if (!isCurrent()) return false;
      if (response.status === 202) {
        applyResult(result);
        return await startConsultation({ resumeSessionId: sessionId }, idempotencyKeyRef.current, {});
      }
      if (response.ok && result.ok && result.status === "completed") { applyResult(result); return true; }
      const offer = newYearRetryOffer(result);
      const refund = offer ? NEW_YEAR_RETRY_MESSAGE : newYearRefundNotice(result);
      if (refund) {
        pendingGenerationRef.current = null;
        setRetryOffer(offer);
        setNotice(""); setError(refund); setStatus("error");
        return false;
      }
      if (!response.ok) {
        // 진행 중인 결제 생성의 일시 장애는 생성 화면을 지킨 채 자동 이어쓰기로 넘긴다.
        if (pendingGenerationRef.current && isRetriableResultPollFailure(response.status, result)) return scheduleAutoResume();
        setError(result.message || SERVER_ERROR_MESSAGE);
        setStatus(current => current === "reading" ? "error" : current);
      }
    } catch (caught) {
      if (isCurrent()) { setError(friendlyErrorMessage(caught, SERVER_ERROR_MESSAGE)); setStatus("error"); }
    } finally {
      if (resultLoadScopeRef.current === isCurrent) {
        resultLoadScopeRef.current = null;
        startLockRef.current = false;
      }
    }
    return false;
  }, [applyResult, captureDeliveryScope, scheduleAutoResume, startConsultation]);

  // 멈춘 결제 생성을 같은 상담·같은 요청 키로 잇는다(자동 이어쓰기 타이머와 '다시 시도' 버튼이 함께 쓴다).
  const continuePendingGeneration = useCallback(async () => {
    const pending = pendingGenerationRef.current;
    if (!pending || startLockRef.current) return false;
    const isCurrent = captureDeliveryScope();
    startLockRef.current = true;
    try {
      return await startConsultation(pending.payload, pending.key, pending.access);
    } catch (caught) {
      if (isCurrent()) { setError(friendlyErrorMessage(caught, SERVER_ERROR_MESSAGE)); setStatus("error"); }
      return false;
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  }, [captureDeliveryScope, startConsultation]);
  useEffect(() => { resumeGenerationRef.current = () => { void continuePendingGeneration(); }; }, [continuePendingGeneration]);

  // 무료 다시 시도: 같은 결제 건을 빠진 분야 이어쓰기로 되돌린 뒤, 기존 이어쓰기(resumeSessionId)로 마저 완성한다.
  // 새 결제·차감을 하지 않는다 — 차감은 전달 때 한 번뿐이다.
  const handleFreeRetry = useCallback(async () => {
    const sessionId = retryOffer;
    if (!sessionId || retryBusy || startLockRef.current) return false;
    const isCurrent = captureDeliveryScope();
    startLockRef.current = true;
    setRetryBusy(true); setRefundRequestNotice("");
    setError(""); setNotice(NEW_YEAR_RETRY_STARTED_NOTICE); setStatus("reading");
    try {
      const { response, payload } = await postJson<ConsultationResult>("/api/new-year-ai/retry", { sessionId }, idempotencyKeyRef.current);
      if (!isCurrent()) return false;
      const again = newYearRetryOffer(payload);
      if (again) { setRetryOffer(again); setNotice(""); setError(NEW_YEAR_RETRY_MESSAGE); setStatus("error"); return false; }
      const refund = newYearRefundNotice(payload);
      if (refund || payload.reason === "RETRY_WINDOW_EXPIRED" || payload.reason === "REFUND_STARTED") {
        // 다시 시도 기간이 지났거나 환불이 시작된 건은 환불로 닫힌다(기한이 지나면 서버가 자동으로 되돌린다).
        setRetryOffer(""); setNotice(""); setError(refund || NEW_YEAR_REFUND_NOTICE); setStatus("error");
        return false;
      }
      if (response.ok || response.status === 202 || payload.reason === "GENERATION_IN_PROGRESS") {
        setRetryOffer("");
        return await startConsultation({ resumeSessionId: sessionId }, idempotencyKeyRef.current, {});
      }
      setNotice(""); setError(NEW_YEAR_RETRY_FAILED_MESSAGE); setStatus("error");
    } catch (caught) {
      if (isCurrent()) { setNotice(""); setError(friendlyErrorMessage(caught, NEW_YEAR_RETRY_FAILED_MESSAGE)); setStatus("error"); }
    } finally {
      if (isCurrent()) startLockRef.current = false;
      setRetryBusy(false);
    }
    return false;
  }, [captureDeliveryScope, retryBusy, retryOffer, startConsultation]);

  // 다시 시도 대신 환불 요청: 서버가 공용 환불로 넘기고 바로 정산을 시도한다.
  const handleNewYearRefundRequest = useCallback(async () => {
    const sessionId = retryOffer;
    if (!sessionId || retryBusy) return;
    setRetryBusy(true);
    try {
      const { payload } = await postJson<ConsultationResult>("/api/new-year-ai/refund-request", { sessionId });
      if (payload.ok === true) {
        setRetryOffer(""); setRefundRequestNotice("");
        setError(payload.refunded === true ? NEW_YEAR_REFUNDED_MESSAGE : NEW_YEAR_REFUND_REQUESTED_MESSAGE);
        return;
      }
      if (payload.reason === "PAYMENT_REFUNDED" || payload.reason === "REFUND_PENDING") {
        setRetryOffer(""); setRefundRequestNotice(""); setError(newYearRefundNotice(payload));
        return;
      }
      setRefundRequestNotice(NEW_YEAR_REFUND_REQUEST_FAILED_MESSAGE);
    } catch {
      setRefundRequestNotice(NEW_YEAR_REFUND_REQUEST_FAILED_MESSAGE);
    } finally {
      setRetryBusy(false);
    }
  }, [retryBusy, retryOffer]);
  useEffect(() => {
    const autoResume = autoResumeRef;
    return () => window.clearTimeout(autoResume.current.timer);
  }, []);
  const chatRef = useRef<HTMLElement | null>(null);
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const shownStatusRef = useRef<FlowStatus>(status);
  useEffect(() => {
    const target = newYearScrollTarget(shownStatusRef.current, status, paymentSurface);
    shownStatusRef.current = status;
    const node = target === "chat" ? chatRef.current : target === "error" ? errorRef.current : null;
    node?.scrollIntoView?.({ block: target === "chat" ? "start" : "center" });
  }, [status, paymentSurface]);

  // 재열람: ?sid= 복원 + 지난 상담 목록
  useEffect(() => {
    if(paymentSurface === 'toss')return;
    let cancelled = false;
    const isCurrent = captureDeliveryScope();
    const sid = new URLSearchParams(window.location.search).get("sid");
    if (sid) { setViewedSession(sid); void loadSession(sid); }
    (async () => {
      try {
        const response = await authFetch("/api/new-year-ai/result");
        if (!response.ok) return;
        const data = await response.json().catch(() => ({}));
        if (!cancelled && isCurrent()) {
          if (Array.isArray(data?.sessions)) setRecentSessions(data.sessions);
          if (!sid && data.pendingSessionId) {
            setViewedSession(data.pendingSessionId);
            void loadSession(data.pendingSessionId);
          }
        }
      } catch {
        // 목록 조회 실패는 무시
      } finally {
        if (!cancelled && isCurrent()) setCheckingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadEpoch, captureDeliveryScope, loadSession, paymentSurface]);

  useEffect(() => {
    if(paymentSurface === 'toss')return;
    const resume = () => { if (!document.hidden) setReloadEpoch(value => value + 1); };
    document.addEventListener("visibilitychange", resume); window.addEventListener("online", resume);
    window.addEventListener("pageshow", resume); window.addEventListener("focus", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume); window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume); window.removeEventListener("focus", resume);
    };
  }, [paymentSurface]);

  useEffect(()=>{
    if(paymentSurface!=='toss')return;
    const resume=()=>{const changed=(new URLSearchParams(window.location.search).get('sid')||'')!==tossViewedId.current;if(document.visibilityState!=='hidden'&&(!tossBusy.current||changed))setReloadEpoch(value=>value+1);};
    window.addEventListener('online',resume);window.addEventListener('pageshow',resume);window.addEventListener('focus',resume);window.addEventListener('popstate',resume);document.addEventListener('visibilitychange',resume);
    return()=>{window.removeEventListener('online',resume);window.removeEventListener('pageshow',resume);window.removeEventListener('focus',resume);window.removeEventListener('popstate',resume);document.removeEventListener('visibilitychange',resume);};
  },[paymentSurface]);
  useEffect(()=>{
    if(paymentSurface!=='toss')return;
    const owner=captureDeliveryScope();let cancelled=false;
    const sid=new URLSearchParams(window.location.search).get('sid')||'',changed=sid!==tossViewedId.current;
    if(changed){tossViewedId.current=sid;tossRevision.current++;tossBusy.current=false;setMessages([]);setServerSections([]);setSajuProfile(null);setMonthlyFlow([]);setRemedyCases(null);setActionPlan(null);setTargetYearInfo(null);setError('');}
    else if(tossBusy.current)return()=>{cancelled=true;};
    if(sid)void resumeTossNewYear(sid,()=>!cancelled&&owner());else if(changed){setTossRecovery('none');setStatus('idle');}
    const readRevision=tossRevision.current;
    return()=>{
      cancelled=true;
      if(sid&&tossRevision.current===readRevision){tossRevision.current++;tossBusy.current=false;}
    };
    // The lifecycle epoch and owner scope control revalidation, including native back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[reloadEpoch,captureDeliveryScope,paymentSurface]);

  const statusText = useMemo(() => {
    if (status === "preparing") return tossJapanese?.statuses.preparing || "상담을 준비하고 있습니다";
    if (status === "payment") return tossJapanese?.statuses.payment || "결제창을 확인해 주세요";
    if (status === "reading") return tossJapanese?.statuses.reading || "새해의 기운을 읽는 중...";
    if (status === "ready") return tossJapanese?.statuses.ready || "새해의 답장이 도착했습니다";
    return tossJapanese?.statuses.idle || "새해 상담소가 조용히 열려 있습니다";
  }, [status,tossJapanese]);

  const isBusy = status === "preparing" || status === "payment" || status === "reading";
  const viewingOrder = paymentSurface !== "toss" && Boolean(viewedSession || retryOffer || resultSaved);
  const selectedFocusOption = useMemo(
    () => getFocusOption(form.focusArea),
    [form.focusArea],
  );
  const assistantMessages = useMemo(() => messages.filter((message) => message.role === "assistant"), [messages]);
  const userQuestionText = useMemo(() => messages.find((message) => message.role === "user")?.content || "", [messages]);
  const [placeholderTick, setPlaceholderTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setPlaceholderTick((tick) => tick + 1), 2800);
    return () => window.clearInterval(timer);
  }, []);

  const resetAttempt = useCallback(() => {
    if (isBusy) return;
    idempotencyKeyRef.current = createIdempotencyKey();
    setAccessType("");
    setMessages([]);
    setServerSections([]);
    setReadingCount(null);
    setSajuProfile(null);
    setMonthlyFlow([]);
    setRemedyCases(null);
    setActionPlan(null);
    setTargetYearInfo(null);
    setError("");
    setNotice("");
    setStatus("idle");
  }, [isBusy]);

  const updateField = (field: keyof ConsultationForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    formTouchedRef.current = true;
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    resetAttempt();
  };

  const selectFocusArea = useCallback((value: FocusAreaType) => {
    formTouchedRef.current = true;
    setForm((prev) => ({
      ...prev,
      focusArea: value,
      question: !prev.question.trim() || FOCUS_AREA_OPTIONS.some((option) => option.prompt === prev.question)
        ? FOCUS_AREA_OPTIONS.find((option) => option.value === value)?.prompt || ""
        : prev.question,
    }));
    resetAttempt();
  }, [resetAttempt]);

  // 모바일 PortOne 리다이렉트로 handleSubmit 의 await 가 죽은 뒤, 복귀한 새 문서에서 상담을 이어받는다.
  // 🔴 게이트를 다시 타지 않고 게이트 없는 코어(startConsultation)를 원래 idempotencyKey 로 부른다.
  const buildResume = usePaidResume(paymentSurface === 'toss' ? '' : FEATURE_KEY, async (args, grant) => {
    const isCurrent = captureDeliveryScope();
    const idempotencyKey = typeof args.idempotencyKey === "string" ? args.idempotencyKey : "";
    const payload = unpackPaidResumeArg<ReturnType<typeof buildConsultationPayload>>(args.payload);
    if (!idempotencyKey || !payload) return false;
    startLockRef.current = true;
    idempotencyKeyRef.current = idempotencyKey;
    setError("");
    setNotice("");
    try {
      return await startConsultation(payload, idempotencyKey, { billingGate: asRecord(grant?.payload) });
    } catch (caught) {
      if (!isCurrent()) return false;
      setError(friendlyErrorMessage(caught, SERVER_ERROR_MESSAGE));
      setStatus("error");
      reportPaidResumeOutcome(FEATURE_KEY, "failed");
      return false;
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  });

  function clearTossResult(){setMessages([]);setServerSections([]);setSajuProfile(null);setMonthlyFlow([]);setRemedyCases(null);setActionPlan(null);setTargetYearInfo(null);setAccessType('');}
  function showTossFailure(caught:unknown){
    const code=tossNewYearFailure(caught);
    const denied=['LOGIN_REQUIRED','SESSION_EXPIRED','ACCESS_DENIED','ORDER_OWNERSHIP_MISMATCH','ORDER_REFUNDED','PAYMENT_REVOKED','RESULT_NOT_FOUND'].includes(code);
    clearTossResult();setTossFailureCode(code);setTossRecovery(denied?'denied':'error');setStatus('error');
    setError(['LOGIN_REQUIRED','SESSION_EXPIRED'].includes(code)?tossCopy.login:code==='ACCESS_DENIED'||code==='ORDER_OWNERSHIP_MISMATCH'?tossCopy.denied:code==='ORDER_REFUNDED'||code==='PAYMENT_REVOKED'?tossCopy.refunded:tossCopy.uncertain);
  }
  function applyTossResult(result:ConsultationResult,id:string){
    const nextId=result.sessionId||id;
    if(nextId){tossViewedId.current=nextId;window.history.replaceState(null,'',tossExpertResultHref('new-year',nextId));}
    applyResult(result);setTossFailureCode('');setTossRecovery('allowed');
    if(result.status!=='completed')setStatus('idle');
  }
  async function resumeTossNewYear(id:string,ownerCurrent:()=>boolean=()=>true){
    if(tossBusy.current)return false;
    const revision=++tossRevision.current,owner=captureDeliveryScope(),isCurrent=()=>owner()&&ownerCurrent()&&revision===tossRevision.current;
    tossBusy.current=true;clearTossResult();setTossRecovery('checking');setStatus('reading');setError('');
    try{
      const response=await authFetch(`/api/new-year-ai/result?sessionId=${encodeURIComponent(id)}`);
      const data=await readTossNewYearResponse(response);if(!isCurrent())return false;
      applyTossResult(data,id);return data.status==='completed'&&data.saved===true;
    }catch(caught){if(isCurrent())showTossFailure(caught);return false;}
    finally{if(isCurrent())tossBusy.current=false;}
  }
  async function startTossNewYear(payload:Record<string,unknown>,key:string,ownerCurrent:()=>boolean){
    const response=await authFetch('/api/new-year-ai/start',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({...payload,idempotencyKey:key})});
    const result=await readTossNewYearResponse(response);if(!ownerCurrent())return false;
    const id=result.sessionId||result.resultId||'';if(!id)throw Object.assign(new Error('RESULT_NOT_FOUND'),{code:'RESULT_NOT_FOUND'});
    applyTossResult(result,id);return result.status==='completed'&&result.saved===true;
  }
  async function retryTossNewYear(){
    if(tossRecovery!=='allowed'||tossBusy.current)return;
    const id=new URLSearchParams(window.location.search).get('sid')||'';if(!id)return;
    const revision=++tossRevision.current,owner=captureDeliveryScope(),current=()=>owner()&&revision===tossRevision.current;
    tossBusy.current=true;setError('');setStatus('reading');
    try{await startTossNewYear({resumeSessionId:id},idempotencyKeyRef.current,current);}
    catch(caught){if(current())showTossFailure(caught);}
    finally{if(current())tossBusy.current=false;}
  }
  async function handleTossSubmit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(tossBusy.current||tossRecovery!=='none')return;
    const validation=validateConsultationForm(form);if(validation){setError(tossJapanese?.invalid||validation);setStatus('error');return;}
    const revision=++tossRevision.current,owner=captureDeliveryScope(),current=()=>owner()&&revision===tossRevision.current;
    const key=idempotencyKeyRef.current,payload={...buildConsultationPayload(form),requestId:key};
    tossBusy.current=true;setError('');setNotice('');setStatus('payment');
    try{
      const gate=await runBillingCoinGate({featureKey:FEATURE_KEY,requestId:key,resume:buildResume({idempotencyKey:key,payload:packPaidResumeArg(payload)})});
      if(!current())return;if(!gate.ok||!gate.data)throw Object.assign(new Error(gate.error?.code||'PAYMENT_STATUS_UNCERTAIN'),{code:gate.error?.code,status:gate.status});
      setStatus('reading');await startTossNewYear(payload,key,current);
    }catch(caught){if(current())showTossFailure(caught);}
    finally{if(current())tossBusy.current=false;}
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    if(paymentSurface==='toss')return handleTossSubmit(event);
    event.preventDefault();
    const isCurrent = captureDeliveryScope();
    if (startLockRef.current || isBusy) return;
    if (retryOffer) {
      // 무료 다시 시도가 열려 있으면 새 결제로 가지 않고 같은 결제 건으로 빠진 분야만 다시 쓴다.
      await handleFreeRetry();
      return;
    }
    if (pendingGenerationRef.current) {
      // 사용자가 직접 다시 누르면 자동 이어쓰기 횟수를 새로 센다.
      window.clearTimeout(autoResumeRef.current.timer);
      autoResumeRef.current = { ...autoResumeRef.current, timer: 0, rounds: 0 };
      await continuePendingGeneration();
      return;
    }
    const previewState = readDevPreviewState();
    if (previewState) {
      setStatus("reading");
      const preview = buildNewYearPreviewPayload(previewState);
      if (preview.ok && Array.isArray(preview.messages) && preview.messages.length) {
        applyResult(preview as ConsultationResult);
      } else {
        setError(preview.message || LLM_ERROR_MESSAGE);
        setStatus("error");
      }
      return;
    }
    const validationMessage = validateConsultationForm(form);
    if (validationMessage) {
      setNotice("");
      setError(validationMessage);
      setStatus("error");
      return;
    }
    startLockRef.current = true;
    keepLoginWallDraft(FEATURE_KEY, form);
    const idempotencyKey = idempotencyKeyRef.current;
    const historySeed = historySeedRef.current;
    const sameSelectedBirth = LIFE_CALIBRATION_INPUT_ENABLED && Boolean(historySeed?.profileId)
      && historySeed?.birthDate === form.birthDate && (historySeed?.birthTimeUnknown ? "" : historySeed?.birthTime || "") === form.birthTime
      && !historySeed?.isLeapMonth && historySeed?.calendarType === form.calendarType && historySeed?.gender === form.gender;
    const payload = {
      ...buildConsultationPayload(form),
      ...(sameSelectedBirth ? { historyProfileId: historySeed?.profileId } : {}),
      requestId: idempotencyKey,
    };
    let paymentAttempted = false;
    let accessConfirmed = false;
    setError("");
    setNotice("");
    setStatus("preparing");
    beginPaidFeatureGateCheck({
      featureKey: FEATURE_KEY,
      requestId: idempotencyKey,
      title: "이용권 확인",
      reason: "신년운세",
      paymentMode: "MEMBERSHIP_PASS",
    });
    // 이용권 판정(unlock-status)을 아래 ensure-access 왕복과 겹쳐 돌린다 — 결제 게이트가 같은 키로 재사용해 직렬 왕복이 1회 준다.
    void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey));

    try {
      const checked = await runAccessCheckWithTransientRetry(async () => {
        try {
          const { response, payload: data } = await postJson<EnsureAccessResult>("/api/new-year-ai/ensure-access", payload, idempotencyKey);
          return { response, data };
        } catch {
          return { status: 503, data: { ok: false as const, reason: "NETWORK_ERROR", retryable: true } };
        }
      });
      const access = checked.data as EnsureAccessResult;
      if (access.ok) {
        accessConfirmed = true;
        clearLoginWallDraft(FEATURE_KEY);
        completePaidFeatureGateCheck({
          featureKey: FEATURE_KEY,
          requestId: idempotencyKey,
          title: "이용권 확인 완료",
          reason: "신년운세",
          paymentMode: "MEMBERSHIP_PASS",
          message: "이용권 확인이 끝났습니다. 새해의 흐름을 읽고 있습니다.",
        });
        if (!isCurrent()) return;
        await startConsultation(payload, idempotencyKey, { accessToken: access.accessToken });
        return;
      }
      const denied = access as Exclude<EnsureAccessResult, { ok: true }>;
      if (denied.reason === "LOGIN_REQUIRED") {
        throw new Error(LOGIN_REQUIRED_MESSAGE);
      }
      // 이용권 확인 앞단의 일시 장애(degraded)면 dead-end 대신 결제창(단건+월정석)을 연다(요구사항: 확인 실패 시 무조건 결제창).
      const passGateDegraded = (denied as Record<string, unknown>).retryable === true || String(denied.reason) === "DB_DEGRADED";
      if (denied.reason === "PAYMENT_REQUIRED" || passGateDegraded) {
        paymentAttempted = true;
        setNotice(PAYMENT_REQUIRED_MESSAGE);
        setStatus("payment");
        const paymentPayload = "paymentPayload" in denied ? denied.paymentPayload : {};
        const billingInput = {
          ...buildBillingGateInput(asRecord(paymentPayload), idempotencyKey),
          resume: buildResume({ idempotencyKey, payload: packPaidResumeArg(payload) }),
        };
        // FLOW_V2: ensure-access 가 이용권으로 덮으면 위에서 바로 열리고, 시트는 결제가 필요할 때만 뜬다.
        const gate = FLOW_V2
          ? await openPaymentSheet(billingInput, { productName: FEATURE_REASON, tierName: `${form.targetYear}년` })
          : await runBillingCoinGate(billingInput);
        if (!gate.ok || !gate.data) {
          const code = String(gate.error?.code || "").toUpperCase();
          if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(LOGIN_REQUIRED_MESSAGE);
          if (code === "PAYMENT_CANCELLED") throw new Error(PAYMENT_CANCELLED_MESSAGE);
          throw new Error(PAYMENT_VERIFY_FAILED_MESSAGE);
        }
        if (!isCurrent()) return;
        accessConfirmed = true;
        clearLoginWallDraft(FEATURE_KEY);
        await startConsultation(payload, idempotencyKey, { billingGate: gate.data as Record<string, unknown> });
        return;
      }
      throw new Error("message" in denied ? denied.message || SERVER_ERROR_MESSAGE : SERVER_ERROR_MESSAGE);
    } catch (caught) {
      if (!isCurrent()) return;
      const message = caught instanceof Error ? caught.message : SERVER_ERROR_MESSAGE;
      const paymentCancelled = message === PAYMENT_CANCELLED_MESSAGE;
      setError(
        message === LOGIN_REQUIRED_MESSAGE
          || message === PAYMENT_VERIFY_FAILED_MESSAGE
          || message === PAYMENT_CANCELLED_MESSAGE
          || message === LLM_ERROR_MESSAGE
          ? message
          : paymentAttempted && !accessConfirmed
            ? PAYMENT_VERIFY_FAILED_MESSAGE
          : message.includes("payment")
            ? PAYMENT_VERIFY_FAILED_MESSAGE
            : friendlyErrorMessage(caught, SERVER_ERROR_MESSAGE),
      );
      setStatus("error");
      failPaidFeatureGateCheck({
        featureKey: FEATURE_KEY,
        requestId: idempotencyKey,
        title: accessConfirmed ? "상담 생성이 잠시 중단됐어요" : "이용권 확인을 다시 시도해 주세요",
        reason: "신년운세",
        paymentMode: "MEMBERSHIP_PASS",
        message,
        cancelled: paymentCancelled,
      });
      // 로그인 벽: 입력을 이 탭에 맡기고 로그인 화면으로 보낸다. 돌아오면 위 복원 효과가 입력을 되살린다.
      if (message === LOGIN_REQUIRED_MESSAGE) goToLoginKeepingDraft(FEATURE_KEY, form);
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  };

  const handleDownloadPdf = useCallback(async () => {
    if (!resultRef.current || !assistantMessages.length || isDownloading) return;
    setIsDownloading(true);
    setNotice("");
    setError("");
    // 등장 애니메이션은 뷰포트에 들어온 카드만 불투명하게 만든다. 스크롤하지 않고 바로 저장하면
    // 화면 밖 카드가 opacity:0 인 채로 캡처돼 빈 페이지가 된다 — 내보내는 동안만 강제로 드러낸다.
    const messagesNode = resultRef.current;
    messagesNode.classList.add("is-exporting");
    try {
      const safeName = (form.userName.trim() || "new-year").replace(/[\\/:*?"<>|]/g, "_");
      const pdfTitle = `${form.userName || "당신"}님의 ${form.targetYear}년 신년운세`;
      // 받은 상담 전체를 글자로 조판한다. 글꼴을 못 실을 때만 화면 캡처로 되돌아간다.
      const [{ exportConsultationBookPdf }, { PdfFontError }, { buildNewYearPdfChapters, NEW_YEAR_PDF_SPEAKER }, { sajuChartAppendix, sajuChartFigures }] = await Promise.all([
        import("@/lib/pdf/export-consultation-book-pdf"),
        import("@/lib/pdf/typeset-writer"),
        import("./_lib/new-year-pdf-chapters"),
        import("@/lib/pdf/saju-pillar-figure"),
      ]);
      try {
        await exportConsultationBookPdf({
          title: pdfTitle,
          productLabel: "신년운세",
          byline: NEW_YEAR_PDF_SPEAKER,
          coverTheme: "newYear",
          date: new Date().toISOString().slice(0, 10),
          fileName: `신년운세_${safeName}_${form.targetYear}.pdf`,
          chapters: buildNewYearPdfChapters({ sections: serverSections, messages, actionPlan }),
          // 화면 기본 사주 명식(SajuProfilePanel)과 같은 저장 값. 없으면 이 쪽 없이 예전과 같다.
          appendix: sajuChartAppendix(sajuChartFigures(sajuProfile)),
        });
        return;
      } catch (error) {
        if (!(error instanceof PdfFontError)) throw error;
      }
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await exportResultPdf({
        captureTargets: [".nyai-messages [data-pdf-section]"],
        fileName: `신년운세_${safeName}_${form.targetYear}.pdf`,
        backgroundColor: "#13102a",
        cover: {
          theme: "newYear",
          title: pdfTitle,
          name: form.userName,
          date: new Date().toISOString().slice(0, 10),
        },
      });
    } catch {
      setError("PDF 저장 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      messagesNode.classList.remove("is-exporting");
      setIsDownloading(false);
    }
  }, [assistantMessages.length, form.targetYear, form.userName, isDownloading, messages, serverSections]);

  // 시즌 아이덴티티: 상담 연도의 간지·오행 테마
  const seasonYear = Number(targetYearInfo?.year || form.targetYear);
  const ganzi = useMemo(() => yearGanzi(seasonYear), [seasonYear]);
  const seasonTheme = ELEMENT_THEMES[ganzi?.elementIndex ?? 2] || ELEMENT_THEMES[2];
  const seasonCountdown = useMemo(() => clientReady ? buildSeasonCountdown(seasonYear) : "", [clientReady, seasonYear]);
  const themeVars = {
    "--nyai-accent": seasonTheme.accent,
    "--nyai-accent-soft": seasonTheme.soft,
    "--nyai-accent-deep": seasonTheme.deep,
  } as CSSProperties;
  const currentYear = newYearCurrentYear();

  const selectTargetYear = useCallback((year: number) => {
    formTouchedRef.current = true;
    setForm((prev) => ({ ...prev, targetYear: String(year) }));
    resetAttempt();
  }, [resetAttempt]);

  const handleShareCard = useCallback(async () => {
    if (!assistantMessages.length || isSharing || !ganzi) return;
    setIsSharing(true);
    setError("");
    try {
      const blob = await drawShareCard({
        year: seasonYear,
        ganziHanja: ganzi.hanja,
        ganziKo: ganzi.ko,
        name: form.userName.trim(),
        rows: monthlyFlow,
        theme: seasonTheme,
      });
      const fileName = `신년운세_${seasonYear}_${ganzi.ko}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${seasonYear} ${ganzi.ko}년 신년운세`,
          text: `${seasonYear} ${ganzi.ko}년, 나의 새해 흐름을 확인했어요.`,
        });
      } else {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = fileName;
        anchor.click();
        URL.revokeObjectURL(url);
      }
    } catch (caught) {
      if ((caught as Error)?.name !== "AbortError") {
        setError("공유 카드를 만드는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSharing(false);
    }
  }, [assistantMessages.length, form.userName, ganzi, isSharing, monthlyFlow, seasonTheme, seasonYear]);

  return (
    <main className="nyai-page" lang={paymentSurface==='toss'?tossLocale:undefined} style={paymentSurface==='toss'?{...themeVars,paddingBottom:'var(--toss-service-bottom, 0px)'}:themeVars} data-season-element={seasonTheme.name}>
      <section className="nyai-panel nyai-intro" aria-label={copy.introSectionAria}>
        <div className="nyai-intro-art" aria-hidden="true" />
        <div className="nyai-orbit" aria-hidden="true" />
        {clientReady && !tossJapanese && (<div className="nyai-consult-card" aria-label={copy.consultCardAria}>
          <span className="nyai-eyebrow">상담 대상자 요약</span>
          <div className="nyai-consult-year">
            <span>상담 연도</span>
            <strong>{form.targetYear || "미정"}</strong>
            {ganzi ? (
              <em className="nyai-ganzi-chip" aria-label={`${seasonYear}년 간지 ${ganzi.ko}년`}>
                {ganzi.hanja} · {ganzi.ko}년 ({ganzi.animal}띠)
              </em>
            ) : null}
          </div>
          <div className="nyai-consult-rows">
            <span><b>집중 흐름</b>{selectedFocusOption.label}</span>
            <span><b>이름</b>{form.userName.trim() || "아직 비어 있습니다"}</span>
            <span><b>생년월일</b>{form.birthDate || "아직 비어 있습니다"}</span>
          </div>
        </div>)}
        <div className="nyai-intro-copy">
          {/* While writing, GenerationProgress plays the one waiting film; two Neo films must not run together (2026-11-25). */}
          {status !== "reading" && <MasterRoomScene master="neo" shot="intro" />}
          {!tossJapanese&&<span className="nyai-eyebrow">서비스 소개</span>}
          <h2><Moon size={20} aria-hidden="true" /> {tossJapanese?.title||'신년운세'}</h2>
          {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && <ProductMasterStrip label="신년운세 마스터" masters={productMasters.newYear} profileHref={!isBusy && messages.length === 0 ? "#new-year-master" : undefined} />}
          <p>{tossJapanese?.intro||'이직을 준비할 때, 관계를 돌아볼 때, 새해의 우선순위를 정하고 싶을 때. 내 사주와 한 해의 흐름을 함께 읽고, 월별로 살펴볼 점과 현실적인 행동 조언을 정리해 드립니다.'}</p>
          <div className="nyai-hero-badges" aria-label={copy.heroBadgesAria}>
            {(tossJapanese?.badges||['사주 원국','세운 분석','월별 흐름','행동 전략']).map(label=><span key={label}>{label}</span>)}
          </div>
          <div className="nyai-status" data-status={status}>
            {isBusy && <Loader2 size={16} className="nyai-spin" />}
            {!isBusy && <Sparkles size={16} />}
            <span>{statusText}</span>
          </div>
          {!tossJapanese&&<p className="nyai-countdown">{seasonCountdown || "\u00a0"}</p>}
          {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && !isBusy && <ProductJourneyLinks sampleId="new-year" />}
          {paymentSurface==='toss' && <p>{tossCopy.ai}{tossLocale!=='ko'?' '+(tossJapanese?.resultLanguage||'상담 결과는 한국어로 제공됩니다.'):''}</p>}
          {paymentSurface!=='toss' && accessType && <p className="nyai-access">이용 방식: {accessType}</p>}
        </div>
      </section>

      <section className="nyai-workspace">
        {clientReady && (<form data-moonlit-form="" ref={focusStoryStart} id="new-year-form" className="nyai-form nyai-panel" onSubmit={event=>{if(price.confirm(event))void handleSubmit(event);}}>
          <MasterInputGuide service="new-year-2027" topicId="new-year-ai"/>
          {viewingOrder ? (
            <ExistingOrder completed={status === "ready"} writing={status === "reading"} resultId="new-year-answer"
              needsAttention={Boolean(error || retryOffer)}
              onRefresh={!isBusy && !retryOffer && viewedSession && error ? () => void loadSession(viewedSession) : undefined} />
          ) : <fieldset disabled={paymentSurface==='toss'&&(isBusy||tossRecovery!=='none')} style={{border:0,margin:0,padding:0,minWidth:0}}>
          <div className="nyai-form-title">
            <CalendarDays size={18} />
            <h2>{tossJapanese?.form||'새해 상담에 필요한 정보를 알려주세요'}</h2>
            {paymentSurface!=='toss'&&<SavedBirthProfilePicker calendarMode="lunar" onSelect={(seed?: AiPrefillSeed) => { loadFormFromProfileCard(seed); resetAttempt(); }} />}
          </div>
          {/* D5(카피 덱 #19): 첫 입력 위에서 가격과 이용권 차감을 먼저 보인다. 한국어 웹 화면만. */}
          {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && <PurchasePriceLine featureKey={FEATURE_KEY} className="nyai-purchase nyai-purchase-line" />}
          {paymentSurface==='toss'&&ProfilePicker&&<div style={{marginBottom:16}}><ProfilePicker onSelect={loadFormFromProfileCard}/></div>}
          <div className="nyai-grid">
            <label>
              {tossJapanese?.name||'이름 또는 닉네임'}
              <input value={form.userName} onChange={updateField("userName")} placeholder={tossJapanese?'例：はる':'예: 하린'} maxLength={80} />
            </label>
            <label>
              {tossJapanese?.gender||'성별'}
              <select value={form.gender} onChange={updateField("gender")} required>
                <option value="">{tossJapanese?.select||'선택'}</option>
                <option value="female">{tossJapanese?.female||'여성'}</option>
                <option value="male">{tossJapanese?.male||'남성'}</option>
                <option value="unknown">{tossJapanese?.unknown||'비공개'}</option>
              </select>
            </label>
            <label>
              {tossJapanese?.birth||'생년월일'}
              <input {...birthDateTextInputProps(form.birthDate, (nextBirthDate) => { formTouchedRef.current = true; setForm((prev) => ({ ...prev, birthDate: nextBirthDate })); resetAttempt(); }, setBirthDateInvalid)} aria-describedby={birthDateInvalid ? "nyai-birth-date-error" : undefined} required />
              {birthDateInvalid && <span className="nyai-field-error" id="nyai-birth-date-error" role="alert">{tossJapanese ? '日付をご確認ください。例：1990-05-15' : '날짜를 다시 확인해 주세요. 예: 1990-05-15'}</span>}
            </label>
            <div className="nyai-time-field">
              <label>
                {tossJapanese?.time||'출생시간'}
                <BirthTimeInput value={form.birthTimeUnknown ? "" : form.birthTime} onChange={updateField("birthTime")} disabled={form.birthTimeUnknown} />
              </label>
              <label className="nyai-time-unknown">
                <input type="checkbox" checked={form.birthTimeUnknown} onChange={(event) => { const unknown = event.target.checked; formTouchedRef.current = true; setForm((prev) => ({ ...prev, birthTimeUnknown: unknown, birthTime: unknown ? "" : prev.birthTime })); resetAttempt(); }} />
                {tossJapanese?.timeUnknown||'태어난 시간 모름'}
              </label>
              {form.birthTimeUnknown && <span className="nyai-field-hint">{tossJapanese?.timeUnknownHint||'시주를 빼고 풀어 드려요.'}</span>}
            </div>
            <label>
              {tossJapanese?.calendar||'양력/음력'}
              <select value={form.calendarType} onChange={updateField("calendarType")} required>
                <option value="solar">{tossJapanese?.solar||'양력'}</option>
                <option value="lunar">{tossJapanese?.lunar||'음력'}</option>
              </select>
            </label>
            <div className="nyai-year-field" data-year-mode={showCustomYear ? "custom" : "preset"}>
              <span>{tossJapanese?.year||'상담 연도'}</span>
              <div className="nyai-year-chips" role="radiogroup" aria-label={copy.yearChipsAria}>
                {[currentYear, currentYear + 1].map((year) => {
                  const chipGanzi = yearGanzi(year);
                  const isActive = Number(form.targetYear) === year && !showCustomYear;
                  return (
                    <button
                      type="button"
                      key={year}
                      className={`nyai-year-chip${isActive ? " is-active" : ""}`}
                      role="radio"
                      aria-checked={isActive}
                      disabled={isBusy}
                      onClick={() => {
                        setShowCustomYear(false);
                        selectTargetYear(year);
                      }}
                    >
                      <strong>{year === currentYear ? (tossJapanese?.thisYear||"올해") : (tossJapanese?.nextYear||"내년")} {year}</strong>
                      {chipGanzi&&!tossJapanese ? <small>{chipGanzi.ko}년 · {chipGanzi.animal}띠</small> : null}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`nyai-year-chip${showCustomYear ? " is-active" : ""}`}
                  role="radio"
                  aria-checked={showCustomYear}
                  disabled={isBusy}
                  onClick={() => setShowCustomYear(true)}
                >
                  <strong>{tossJapanese?.otherYear||'다른 연도'}</strong>
                  <small>{tossJapanese?.enterYear||'직접 입력'}</small>
                </button>
              </div>
              {showCustomYear && (
                <input
                  type="number"
                  value={form.targetYear}
                  min="1900"
                  max="2100"
                  onChange={updateField("targetYear")}
                  aria-label={copy.yearInputAria}
                  required
                />
              )}
              <small className="nyai-year-status" aria-live="polite">
                {tossJapanese?(showCustomYear?tossJapanese.customYear:`${form.targetYear || currentYear}年の流れを選択しました。`):(showCustomYear ? "직접 입력한 연도의 흐름을 준비합니다." : `${form.targetYear || currentYear}년 상담 흐름을 선택했습니다.`)}
              </small>
            </div>
          </div>
          <div className="nyai-focus-panel">
            <div className="nyai-focus-head">
              <strong>{tossJapanese?.focus||'더 깊게 보고 싶은 흐름'}</strong>
              <span>{tossJapanese?.focusNames[form.focusArea]||selectedFocusOption.label}</span>
            </div>
            <div className="nyai-category-grid" role="radiogroup" aria-label={copy.categoryGridAria}>
              {FOCUS_AREA_OPTIONS.map((option) => (
                <button
                  type="button"
                  className={`nyai-category-chip${form.focusArea === option.value ? " is-active" : ""}`}
                  key={option.value}
                  onClick={() => selectFocusArea(option.value)}
                  role="radio"
                  aria-checked={form.focusArea === option.value}
                  disabled={isBusy}
                >
                  <span>{option.glyph}</span>
                  {tossJapanese?.focusNames[option.value]||option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="nyai-question-card">
            <div className="nyai-question-head">
              <strong>{tossJapanese?.questionTitle||'이 리포트가 가장 먼저 답할 초점'}</strong>
              <span>{tossJapanese?.questionHelp||'올해 가장 먼저 짚어 볼 고민을 적어 주세요. 이 초점에 먼저 답하고 그 이유를 설명한 뒤, 한 해 전체 흐름을 이어서 읽어요.'}</span>
            </div>
            <label className="nyai-topic">
              {tossJapanese?.question||'리포트의 첫 초점'}
              <textarea
                value={form.question}
                onChange={updateField("question")}
                placeholder={tossJapanese?.placeholder||QUESTION_PLACEHOLDER_EXAMPLES[placeholderTick % QUESTION_PLACEHOLDER_EXAMPLES.length]}
                minLength={form.focusArea === "custom" ? 2 : undefined}
                maxLength={1000}
                required={form.focusArea === "custom"}
              />
            </label>
          </div>
          </fieldset>}
          {notice && <p className="nyai-notice">{notice}</p>}
          {error && <p ref={errorRef} role="alert" className="nyai-error">{error}</p>}
          {/* 결제한 상담(sid)이 멈추거나 환불로 닫히면 그 상태를 다시 볼 곳을 한 줄로 둔다. 토스는 아래 자체 링크. */}
          {paymentSurface!=='toss'&&error&&(Boolean(retryOffer)||NEW_YEAR_PAID_ISSUE_MESSAGES.has(error)||Boolean(new URLSearchParams(typeof window!=='undefined'?window.location.search:'').get('sid')))&&<a className="nyai-records-link" href="/records/">{GENERATION_ARCHIVE_STATUS_LABEL}</a>}
          {paymentSurface!=='toss'&&retryOffer&&(
            <div className="nyai-retry">
              <button type="button" className="nyai-primary" disabled={retryBusy||isBusy} onClick={()=>void handleFreeRetry()}>
                {retryBusy ? <Loader2 size={18} className="nyai-spin" /> : null}
                <span>{NEW_YEAR_RETRY_LABEL}</span>
              </button>
              <button type="button" className="nyai-retry-refund" disabled={retryBusy||isBusy} onClick={()=>void handleNewYearRefundRequest()}>{NEW_YEAR_REFUND_REQUEST_LABEL}</button>
              {refundRequestNotice&&<p role="status" className="nyai-notice">{refundRequestNotice}</p>}
            </div>
          )}
          {paymentSurface==='toss'&&tossRecovery==='checking'&&<p role="status">{tossCopy.checking}</p>}
          {paymentSurface==='toss'&&tossRecovery==='allowed'&&status!=='ready'&&<button type="button" style={{minHeight:44}} disabled={isBusy} onClick={()=>void retryTossNewYear()}>{tossCopy.resume}</button>}
          {paymentSurface==='toss'&&error&&new URLSearchParams(typeof window!=='undefined'?window.location.search:'').get('sid')&&<button type="button" style={{minHeight:44}} disabled={isBusy} onClick={()=>setReloadEpoch(value=>value+1)}>{tossCopy.retryAuthority}</button>}
          {paymentSurface==='toss'&&['LOGIN_REQUIRED','SESSION_EXPIRED'].includes(tossFailureCode)&&<a href={'/login/?next='+encodeURIComponent('/new-year-ai-consultation/'+(typeof window!=='undefined'?window.location.search:''))}>{tossCopy.loginLink}</a>}
          {paymentSurface==='toss'&&error&&<a href="/records/">{tossJapanese?.records||'기록 보관함 확인하기'}</a>}
          {paymentSurface==='toss'&&tossRecovery==='allowed'&&status==='ready'&&<button type="button" style={{minHeight:44}} disabled={isBusy} onClick={()=>{const url=new URL(window.location.href);url.searchParams.delete('sid');url.searchParams.delete('orderId');window.history.replaceState(null,'',url.toString());tossViewedId.current='';tossRevision.current++;tossBusy.current=false;idempotencyKeyRef.current=createIdempotencyKey();clearTossResult();setError('');setNotice('');setStatus('idle');setTossRecovery('none');}}>{tossJapanese?.newConsultation||'새 상담 시작하기'}</button>}
          {/* D5(카피 덱 #20): 한국어 웹은 결제 전에 무엇을 사는지 한 장으로 확인한다. 가격도 이 안에 있다. */}
          {!viewingOrder && checkingHistory && <p role="status">지난 상담을 확인하고 있어요.</p>}
          {!viewingOrder && !checkingHistory && <>
          {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko ? <PurchaseSummary featureKey={FEATURE_KEY} service="신년운세" className="nyai-purchase nyai-purchase-summary"
            readers={productMasters.newYear.map((master) => master.name)} receives={storyBenefits["new-year"]}
            before={[{ label: "상담 대상", value: birthSummary(form) }, { label: "상담 연도", value: /^\d{4}$/.test(form.targetYear) ? `${form.targetYear}년` : "연도를 골라 주세요" }, { label: "먼저 볼 분야", value: selectedFocusOption.label }]} />
          : <div className="flex items-center justify-end">
            {paymentSurface==='toss'?(TossPrice&&<TossPrice featureKey="new-year-ai-consultation" onPrice={price.onPrice}/>):<PriceBadge featureKey="new-year-ai-consultation" prefix="상담 이용 가격 " />}
          </div>}
          {/* 결과를 못 받았을 때의 약속 — 약관 제12조 요약(lib/records/delivery-promise.ts). 대표 6개 CTA 위에 같은 문장. 다른 대표 상담처럼 요약 아래·버튼 바로 위. */}
          {paymentSurface!=='toss'&&<p className="nyai-promise">{PAID_DELIVERY_PROMISE}</p>}
          <button className="nyai-primary" type="submit" disabled={isBusy||!price.canStart||(paymentSurface==='toss'&&tossRecovery!=='none')}>
            {isBusy ? <Loader2 size={18} className="nyai-spin" /> : <WalletCards size={18} />}
            <span>{isBusy ? statusText : (tossJapanese?.start||"신년운세 상담 받기")}</span>
          </button>
          </>}
        </form>)}
        {/* 다른 대표 상담 두 곳과 같은 규칙 — 폼이 아직 아래에 있을 때만, 제출 버튼과 같은 라벨로 뜬다. 폼(.nyai-panel)은 backdrop-filter 라 fixed 기준 상자가 되므로 폼 밖에 둔다. */}
        {!viewingOrder && !isBusy && (paymentSurface!=='toss'||tossRecovery==='none') && (clientReady && (<ExpertStickyCta theme="newYear" targetId="new-year-form" label={tossJapanese?.start||"신년운세 상담 받기"} price={paymentSurface==='toss'?null:<PriceBadge featureKey="new-year-ai-consultation" prefix="상담 이용 가격 " />} />))}

        <section ref={chatRef} className="nyai-chat nyai-panel" id="new-year-answer" data-idle={assistantMessages.length === 0 && status !== "reading" && recentSessions.length === 0 ? "" : undefined} aria-live="polite">
          <div className="nyai-chat-head">
            <div className="nyai-chat-title">
              <Sparkles size={18} />
              <h2>{tossJapanese?.reply||'새해의 첫 번째 답장'}</h2>
            </div>
            {paymentSurface!=='toss' && assistantMessages.length > 0 && (
              <div className="nyai-result-actions">
                <button className="nyai-pdf-button" type="button" onClick={() => void handleShareCard()} disabled={isSharing} aria-label={copy.shareCardAria}>
                  {isSharing ? <Loader2 size={16} className="nyai-spin" /> : <Share2 size={16} />}
                  <span>{isSharing ? "카드 생성 중" : "공유 카드"}</span>
                </button>
                <button className="nyai-pdf-button" type="button" onClick={handleDownloadPdf} disabled={isDownloading}>
                  {isDownloading ? <Loader2 size={16} className="nyai-spin" /> : <Download size={16} />}
                  <span>{isDownloading ? "저장 중" : "PDF 저장"}</span>
                </button>
              </div>
            )}
          </div>
          <div className="nyai-messages" ref={resultRef}>
            {status === "reading" && notice && paymentSurface !== 'toss' ? <p className="nyai-notice">{notice}</p> : null}
            {status === "reading" ? <NewYearGenerationPanel count={readingCount} toss={paymentSurface === 'toss'} /> : null}
            {assistantMessages.length === 0 ? (
              status === "reading" ? null : (
              <div className={recentSessions.length > 0 ? "nyai-empty" : "nyai-empty nyai-empty-compact"}>
                <p>{tossJapanese?.empty||'아직 새해의 첫 문장이 열리지 않았습니다.'}</p>
                <span>{tossJapanese?.emptyHelp||'생년월일과 궁금한 흐름을 남기면, 원국과 세운이 맞물리는 지점부터 차분히 짚어드립니다.'}</span>
                {recentSessions.length > 0 && (
                  <div className="nyai-recent-list" aria-label={copy.recentListAria}>
                    <strong>지난 상담 다시 보기</strong>
                    {recentSessions.map((session) => (
                      <button
                        type="button"
                        key={session.sessionId}
                        className="nyai-recent-item"
                  onClick={() => { setViewedSession(session.sessionId); void loadSession(session.sessionId); }}
                      >
                        <span>{session.year ? `${session.year}년` : "신년운세"}{session.pillar ? ` ${session.pillar}` : ""}</span>
                        <small>{session.name || "무기명"}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              )
            ) : assistantMessages.map((message, index) => {
              const sections = splitAssistantSections(message.content);
              const classified = classifySections(sections);
              const showQuestionCard = index === 0
                && Boolean(classified.questionAnswer)
                && isGenuineCustomQuestion(userQuestionText);
              // 서버 구조화 응답이 있으면 그대로, 없으면(구버전 세션) 조립본을 분야로 되돌린다.
              const domainBodies = buildDomainBodies(index === 0 ? serverSections : [], classified.domains);
              const hasDomainCards = DOMAIN_CARDS.some((card) => domainBodies.get(card.key));
              const monthlyBlock = (
                <>
                  <RevealBlock index={4}>
                    <MonthlyFlowCalendar rows={monthlyFlow} letters={classified.monthLetters} />
                  </RevealBlock>
                  {/* 액땜 카드는 저장된 remedyCases 만 그린다. 없거나 깨지면 카드만 빠지고 칸은 :empty 로 접힌다. */}
                  <div className="nyai-remedy-slot">
                    <RemedyCaseCards remedyCases={remedyCases} narrator="neo" theme="dark" headingLevel={3} />
                  </div>
                  <RevealBlock index={5}>
                    <MonthlyLetterAccordion rows={monthlyFlow} letters={classified.monthLetters} />
                  </RevealBlock>
                </>
              );
              // 새 판은 타고난 성향을 먼저 읽고 질문 답변으로 넘어간다. 앞 판 기록은 답변 카드가 예전처럼 맨 위다.
              const counsel = index === 0 && Boolean(actionPlan) && hasDomainCards;
              const questionCard = showQuestionCard ? (
                <RevealBlock index={0}>
                  <NewYearQuestionAnswerCard
                    name={form.userName.trim()}
                    question={userQuestionText}
                    answer={classified.questionAnswer?.body || ""}
                  />
                </RevealBlock>
              ) : null;
              return (
                <div className="nyai-result-bundle" data-moon-theme="night" data-moon-reader={isDownloading ? undefined : "year"} key={`${message.role}-${index}`}>
                  {/* 맨 위 요약은 저장된 달별 흐름·실천표에서만 뽑는다. 한 줄 결론과 키워드는 이 상품이 저장하지 않아 비운다. */}
                  {index === 0 && (
                    <ResultSummaryHeader
                      tone="night"
                      basis={paymentSurface !== "toss"}
                      summary={buildResultSummary({ good: sajuProfile?.monthlyHighlights?.opportunity, caution: sajuProfile?.monthlyHighlights?.caution, months: monthlyFlow, actionPlan })}
                    />
                  )}
                  {/* 결과 읽는 법은 요약 바로 아래 접힌 한 줄(자동으로는 한 번). PDF 를 만드는 동안에는 그리지 않는다. */}
                  {index === 0 && !isDownloading && <ResultReadingTutorial guide="neo" tone="night" paymentSurface={paymentSurface} />}
                  {!counsel && questionCard}
                  <DomainConsultationCards
                    afterLead={counsel ? questionCard : null}
                    closing={counsel ? <ActionPlanBlock data={{ actionPlan }} tone="night" labels={actionPlanLabels(getCurrentLoadingLocale())} /> : null}
                    bodies={domainBodies} monthly={index === 0 ? monthlyBlock : null} reader={FLAGSHIP_CHAPTER_READER_ENABLED && paymentSurface !== "toss" && index === 0 && status === "ready" && resultSaved} />
                  {index === 0 && (
                    <RevealBlock index={1}>
                      <ResultReference><SajuProfilePanel profile={sajuProfile} /></ResultReference>
                    </RevealBlock>
                  )}

                  {index === 0 && <ConsultationIllustration kind="newYear" />}
                  {index === 0 && <MasterKeyCut master="neo" tone="night" locale={getCurrentLoadingLocale()} />}
                  {/* 분야 카드가 없으면(파싱 실패) 열두 달 흐름은 장 밖에 예전처럼 따로 보인다. */}
                  {index === 0 && !hasDomainCards && monthlyBlock}
                  {/* 분야 카드가 하나도 만들어지지 않은 예외 상황(파싱 실패)에서만 원문 편지를 그대로 보인다 — 결제한 본문을 잃지 않는다. */}
                  {!hasDomainCards && (
                    <article className="nyai-message nyai-message--assistant">
                      <span>새해 상담 편지</span>
                      <AssistantMessageContent content={message.content} sections={classified.restSections} />
                    </article>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </section>

      {/* 후기·구성 공개는 폼 아래(2026-12-07 Phase 3: 390 첫 두 화면 안에 입력 폼). 폭은 위 소개 판·작업 영역과 같은 최대 1180. */}
      {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && !isBusy && messages.length === 0 && <div style={{ width: "100%", maxWidth: 1180, margin: "0 auto" }}><ReviewProof brand="ggulggul" productId="new-year" sampleHref="#service-samples-new-year" /></div>}
      {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && <div style={{ width: "100%", maxWidth: 1180, margin: "24px auto" }}><CraftedProductDisclosure featureKey={FEATURE_KEY} /></div>}
      {paymentSurface!=='toss' && status === "ready" && assistantMessages.length > 0 && <ReviewRewardBanner afterResult reviewProductId="new-year"/>}
      {/* 완료된 답장 아래 이어 볼 상담 한 장(FLOW_V2 STEP 6). 지난 주문을 다시 볼 때는 폼이 그 주문의 정보가 아닐 수 있어 저장 줄을 내지 않는다. */}
      {paymentSurface!=='toss' && status === "ready" && assistantMessages.length > 0 && <ResultNextSteps catalogId="new-year-2027" profileDraft={viewedSession ? null : profileDraftFromBirthInfo({ name: form.userName, gender: form.gender, birthDate: form.birthDate, birthTime: form.birthTime, birthTimeUnknown: form.birthTimeUnknown, calendarType: form.calendarType })} shareContent={{
        // 첫 답변의 앞 두 줄(마크다운 기호 제거). 서버가 160자로 자르고 이름·생년월일을 한 번 더 지운다.
        summary: (assistantMessages[0]?.content || "").split("\n").map((line) => line.replace(/[#*_>`|-]+/g, " ").trim()).filter(Boolean).slice(0, 2).join(" "),
        redactTerms: [form.userName],
      }}/>}
      {/* 소개용 마스터 프로필 — 상담 진행·결과 화면에서는 내리고, 사전이 없는 다른 로케일에는 띄우지 않는다. */}
      {paymentSurface!=='toss' && copy === NEW_YEAR_AI_COPY.ko && !isBusy && messages.length === 0 && <MasterProfile id="new-year-master" palette="page" profile={masterProfiles.neoNewYear} />}
      <style>{NYAI_SEASON_CSS}</style>
      <style>{NYAI_READING_ROOM_CSS}</style>
      <style>{`
        .nyai-page {
          /* 네오 달빛 팔레트(2026-12-16) — styles/theme-tokens.css 의 --cd-neo-moon-* 만 읽는다. 상세 화면과 같은 색이다.
             세운 오행 액센트(--nyai-accent)는 월별 캘린더 안에서만 소비한다. */
          --nyai-ink-0: var(--cd-neo-moon-paper);
          --nyai-ink-1: var(--cd-neo-moon-deep);
          --nyai-ink-2: var(--cd-neo-moon-sheet);
          --nyai-gold: var(--cd-neo-moon-gold);
          --nyai-gold-bright: var(--cd-neo-moon-champagne);
          --nyai-gold-dim: var(--cd-neo-moon-line);
          --nyai-gold-hair: color-mix(in srgb, var(--cd-neo-moon-lavender) 20%, transparent);
          --nyai-gold-veil: color-mix(in srgb, var(--cd-neo-moon-lavender) 10%, transparent);
          --nyai-jade: #4a8f7b;
          --nyai-jade-bright: #6fb79f;
          --nyai-jade-veil: rgba(74, 143, 123, .14);
          --nyai-text: var(--cd-neo-moon-ink);
          --nyai-text-dim: color-mix(in srgb, var(--cd-neo-moon-ink) 80%, var(--cd-neo-moon-paper));
          --nyai-danger: #e08a8a;
          --nyai-radius-md: 16px;
          --nyai-radius-pill: 999px;
          --nyai-label-size: 0.78rem;
          --nyai-serif: var(--font-serif, "Nanum Myeongjo", "Gowun Batang", "Noto Serif KR", Georgia, serif);
          /* 마스터 띠·프로필이 읽는 페이지 토큰 */
          --pe-ink: var(--nyai-text);
          --pe-muted: var(--nyai-text-dim);
          --pe-accent: var(--nyai-gold-bright);
          --pe-line: var(--nyai-gold-dim);
          --pe-accent-ink: var(--nyai-ink-0);
          min-height: 100vh;
          padding: clamp(18px, 3vw, 42px);
          color: var(--nyai-text);
          background:
            radial-gradient(circle at 14% 10%, color-mix(in srgb, var(--cd-neo-moon-gold) 16%, transparent), transparent 30%),
            radial-gradient(circle at 86% 12%, color-mix(in srgb, var(--cd-neo-moon-lavender) 14%, transparent), transparent 36%),
            radial-gradient(circle at 74% 88%, rgba(74, 143, 123, .12), transparent 34%),
            linear-gradient(150deg, var(--nyai-ink-0) 0%, var(--nyai-ink-2) 34%, var(--nyai-ink-1) 66%, var(--nyai-ink-0) 100%);
          font-family: var(--font-body, CodeDestinyBody), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          line-height: 1.78;
          position: relative;
          overflow-x: hidden;
        }

        /* 창호지 격자 — 밝기를 낮춰 텍스트 대비를 갉아먹지 않게 한다. */
        .nyai-page::before {
          content: "";
          position: fixed;
          inset: 0;
          pointer-events: none;
          opacity: .16;
          background:
            linear-gradient(90deg, color-mix(in srgb, var(--cd-neo-moon-gold) 10%, transparent) 1px, transparent 1px),
            linear-gradient(0deg, color-mix(in srgb, var(--cd-neo-moon-gold) 7%, transparent) 1px, transparent 1px),
            radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--cd-neo-moon-gold) 26%, transparent) 0 1px, transparent 2px);
          background-size: 46px 46px, 46px 46px, 104px 104px;
          mix-blend-mode: soft-light;
        }

        .nyai-page h1,
        .nyai-page h2,
        .nyai-page h3 {
          font-family: var(--nyai-serif);
          /* 주아는 400 한 굵기뿐이라 700 은 가짜 굵기로 번진다. */
          font-weight: 400;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }

        .nyai-panel {
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-md);
          background:
            linear-gradient(180deg, color-mix(in srgb, var(--cd-neo-moon-gold) 7%, transparent), color-mix(in srgb, var(--cd-neo-moon-deep) 82%, transparent)),
            repeating-linear-gradient(135deg, color-mix(in srgb, var(--cd-neo-moon-ink) 2.2%, transparent) 0 1px, transparent 1px 13px),
            color-mix(in srgb, var(--cd-neo-moon-paper) 90%, transparent);
          box-shadow: 0 18px 44px rgba(0, 0, 0, .42), inset 0 1px 0 color-mix(in srgb, var(--cd-neo-moon-champagne) 12%, transparent);
          backdrop-filter: blur(16px);
        }

        /* 등장 연출. 화면 밖 카드는 opacity:0 이라 PDF 캡처 직전 강제로 드러내야 한다.
           display:contents 로 두면 박스가 사라져 opacity·transform이 먹지 않으므로 block 을 유지한다. */
        .nyai-reveal {
          display: block;
          min-width: 0;
        }

        .nyai-remedy-slot {
          margin: 14px 0;
          min-width: 0;
        }

        .nyai-remedy-slot:empty {
          display: none;
        }

        .nyai-messages.is-exporting .nyai-reveal,
        .nyai-messages.is-exporting .nyai-reveal > * {
          opacity: 1 !important;
          transform: none !important;
        }

        .nyai-domain-report {
          display: grid;
          gap: 12px;
        }

        .nyai-report-card {
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-md);
          background:
            linear-gradient(180deg, color-mix(in srgb, var(--cd-neo-moon-gold) 7%, transparent), color-mix(in srgb, var(--cd-neo-moon-paper) 50%, transparent)),
            color-mix(in srgb, var(--cd-neo-moon-deep) 70%, transparent);
          overflow: hidden;
        }

        .nyai-report-details > summary {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 15px 16px;
          cursor: pointer;
          list-style: none;
        }

        .nyai-report-details > summary::-webkit-details-marker {
          display: none;
        }

        .nyai-report-glyph {
          display: inline-grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid var(--nyai-gold-dim);
          border-radius: 10px;
          background: var(--nyai-gold-veil);
          color: var(--nyai-gold-bright);
          font-family: var(--nyai-serif);
          font-size: 19px;
        }

        .nyai-report-heading {
          display: grid;
          gap: 2px;
          min-width: 0;
        }

        .nyai-report-heading strong {
          font-family: var(--nyai-serif);
          font-size: 17px;
          color: var(--nyai-gold-bright);
        }

        .nyai-report-heading small {
          font-size: 12px;
          color: var(--nyai-text-dim);
        }

        .nyai-report-details[open] > summary {
          border-bottom: 1px solid var(--nyai-gold-hair);
        }

        .nyai-toc {
          display: grid;
          gap: 8px;
          padding: 14px 16px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-md);
          background: color-mix(in srgb, var(--cd-neo-moon-paper) 55%, transparent);
        }

        .nyai-toc ol {
          display: grid;
          gap: 2px;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .nyai-toc a {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
          min-height: 40px;
          color: var(--nyai-text);
          text-decoration: none;
          border-radius: 8px;
        }

        .nyai-toc a:hover,
        .nyai-toc a:focus-visible {
          color: var(--nyai-gold-bright);
        }

        .nyai-toc-no,
        .nyai-chapter-no {
          font-family: var(--nyai-serif);
          font-variant-numeric: tabular-nums;
          color: var(--nyai-gold);
        }

        .nyai-toc-title {
          font-family: var(--nyai-serif);
          font-size: 15px;
          overflow-wrap: anywhere;
        }

        .nyai-toc small {
          font-size: 12px;
          color: var(--nyai-text-dim);
        }

        .nyai-chapter-no {
          flex-shrink: 0;
          font-size: 22px;
          line-height: 1;
        }

        .nyai-chapter-kicker {
          font-size: 12px;
          letter-spacing: .08em;
          color: var(--nyai-jade-bright);
        }

        .nyai-speaker-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          justify-self: start;
          margin-top: 4px;
          padding: 2px 10px 2px 2px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-pill);
          font-size: 12px;
          color: var(--nyai-text-dim);
        }

        .nyai-speaker-chip img {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          object-fit: cover;
        }

        .nyai-report-card[id] {
          scroll-margin-top: 16px;
        }

        .nyai-report-card--lead {
          border-color: var(--nyai-gold-dim);
          background:
            radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--cd-neo-moon-champagne) 16%, transparent), transparent 46%),
            linear-gradient(180deg, color-mix(in srgb, var(--cd-neo-moon-gold) 10%, transparent), color-mix(in srgb, var(--cd-neo-moon-paper) 50%, transparent)),
            color-mix(in srgb, var(--cd-neo-moon-sheet) 80%, transparent);
          box-shadow: 0 0 0 1px color-mix(in srgb, var(--cd-neo-moon-champagne) 10%, transparent), 0 14px 34px rgba(0, 0, 0, .28);
        }

        .nyai-report-card--lead .nyai-report-heading strong {
          font-size: 19px;
        }

        .nyai-report-body {
          padding: 15px 16px 18px;
          font-size: 14.5px;
          line-height: 1.82;
          color: var(--nyai-text);
        }

        .nyai-report-body p {
          margin: 0;
          max-width: 66ch;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }

        .nyai-report-body p + p {
          margin-top: 12px;
        }

        .nyai-report-body strong {
          color: var(--nyai-gold-bright);
        }

        .nyai-intro {
          display: grid;
          grid-template-columns: minmax(210px, 340px) minmax(0, 1fr);
          gap: clamp(18px, 4vw, 46px);
          align-items: center;
          max-width: 1180px;
          margin: 0 auto clamp(18px, 3vw, 30px);
          padding: clamp(16px, 3vw, 30px);
          position: relative;
          overflow: hidden;
        }

        .nyai-intro::before,
        .nyai-intro::after {
          content: "";
          position: absolute;
          pointer-events: none;
        }

        .nyai-intro::before {
          inset: 12px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
        }

        .nyai-intro::after {
          width: 190px;
          height: 190px;
          right: -46px;
          top: -54px;
          border-radius: 50%;
          background:
            radial-gradient(circle, color-mix(in srgb, var(--cd-neo-moon-gold) 34%, transparent) 0 2px, transparent 3px),
            conic-gradient(from 20deg, transparent 0 18deg, color-mix(in srgb, var(--cd-neo-moon-gold) 16%, transparent) 18deg 24deg, transparent 24deg 48deg);
          background-size: 24px 24px, 100% 100%;
          opacity: .62;
        }

        .nyai-orbit {
          position: absolute;
          width: 118px;
          height: 118px;
          right: 32px;
          bottom: 28px;
          border: 1px solid var(--nyai-gold-dim);
          border-radius: 50%;
          box-shadow: inset 0 0 0 12px color-mix(in srgb, var(--cd-neo-moon-gold) 4%, transparent);
          animation: nyaiSpin 16s linear infinite;
          pointer-events: none;
        }

        .nyai-orbit::before,
        .nyai-orbit::after {
          content: "";
          position: absolute;
          border-radius: 50%;
          background: var(--nyai-gold);
        }

        .nyai-orbit::before {
          width: 7px;
          height: 7px;
          left: 12px;
          top: 14px;
        }

        .nyai-orbit::after {
          width: 4px;
          height: 4px;
          right: 20px;
          bottom: 18px;
        }

        .nyai-eyebrow {
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .08em;
          color: var(--nyai-text-dim);
        }

        .nyai-consult-card {
          position: relative;
          z-index: 1;
          display: grid;
          align-content: start;
          gap: 14px;
          min-height: 300px;
          overflow: hidden;
          padding: 18px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-md, 16px);
          background: color-mix(in srgb, var(--cd-neo-moon-sheet) 42%, transparent);
        }

        .nyai-consult-year span {
          display: block;
          color: var(--nyai-text-dim);
          font-size: var(--nyai-label-size, 0.78rem);
          font-weight: 900;
          letter-spacing: .14em;
          text-transform: uppercase;
        }

        .nyai-consult-year strong {
          display: block;
          margin-top: 8px;
          color: var(--nyai-gold-bright);
          font-family: var(--nyai-serif);
          font-size: clamp(44px, 6vw, 72px);
          line-height: 1;
          letter-spacing: 0;
        }

        .nyai-consult-rows {
          display: grid;
          gap: 8px;
        }

        .nyai-consult-rows span {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 34px;
          padding: 8px 10px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 5%, transparent);
          color: var(--nyai-text);
          font-size: 13px;
          font-weight: 800;
        }

        .nyai-consult-rows b {
          color: var(--nyai-text-dim);
          font-size: 12px;
        }

        .nyai-intro-copy h2 {
          display: flex;
          align-items: center;
          gap: 10px;
          max-width: 780px;
          margin: 8px 0 12px;
          font-family: var(--nyai-serif);
          font-size: clamp(34px, 5vw, 66px);
          line-height: 1.14;
          letter-spacing: 0;
          color: var(--nyai-gold-bright);
          text-shadow: 0 12px 34px rgba(0, 0, 0, .5);
        }

        .nyai-intro-copy h2 svg {
          flex-shrink: 0;
          width: 0.6em;
          height: 0.6em;
        }

        .nyai-intro-copy > p {
          max-width: 62ch;
          margin: 0;
          color: var(--nyai-text-dim);
          font-size: 16px;
          line-height: 1.78;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }

        .nyai-hero-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 16px;
        }

        .nyai-hero-badges span {
          min-height: 28px;
          padding: 6px 10px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
          background: var(--nyai-gold-veil);
          color: var(--nyai-gold-bright);
          font-size: 12px;
          font-weight: 800;
        }

        .nyai-status,
        .nyai-form-title,
        .nyai-chat-title {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .nyai-status {
          margin-top: 18px;
          min-height: 34px;
          padding: 8px 10px;
          border-radius: 8px;
          background: var(--nyai-gold-veil);
          color: var(--nyai-gold-bright);
          font-size: 14px;
          border: 1px solid var(--nyai-gold-hair);
        }

        .nyai-access {
          margin-top: 8px !important;
          font-size: 13px !important;
          color: var(--nyai-jade-bright) !important;
        }

        .nyai-workspace {
          display: grid;
          grid-template-columns: minmax(300px, 440px) minmax(0, 1fr);
          gap: clamp(16px, 3vw, 28px);
          max-width: 1180px;
          margin: 0 auto;
        }

        .nyai-form,
        .nyai-chat {
          padding: clamp(16px, 2.6vw, 24px);
        }

        .nyai-form-title,
        .nyai-chat-head {
          margin-bottom: 16px;
          color: var(--nyai-gold-bright);
        }

        .nyai-chat-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .nyai-form-title h2,
        .nyai-chat-head h2 {
          margin: 0;
          font-size: 18px;
          letter-spacing: 0;
        }

        .nyai-form-title {
          display: flex;
        }

        .nyai-form-title h2 {
          min-width: 0;
          flex: 1;
        }

        .nyai-profile-load {
          flex-shrink: 0;
          min-height: 32px;
          padding: 5px 10px;
          border: 1px solid var(--nyai-gold-dim);
          border-radius: 8px;
          background: var(--nyai-gold-veil);
          color: var(--nyai-gold-bright);
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .nyai-pdf-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-width: 108px;
          min-height: 36px;
          padding: 0 11px;
          border: 1px solid var(--nyai-gold-dim);
          border-radius: 8px;
          background: var(--nyai-gold-veil);
          color: var(--nyai-text);
          font: inherit;
          font-size: 13px;
          font-weight: 850;
          cursor: pointer;
        }

        .nyai-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .nyai-form label {
          display: grid;
          align-content: start;
          gap: 7px;
          color: var(--nyai-text);
          /* 입력 라벨은 도움말(14px)보다 작으면 위계가 뒤집힌다. 굵기·밝은 색으로 구분하고 크기는 같게 둔다. */
          font-size: 0.875rem;
          font-weight: 700;
        }

        .nyai-form input,
        .nyai-form select,
        .nyai-form textarea {
          width: 100%;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 6%, transparent);
          color: var(--nyai-text);
          font: inherit;
          outline: none;
        }

        .nyai-form input:focus,
        .nyai-form select:focus,
        .nyai-form textarea:focus {
          border-color: var(--nyai-gold);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--cd-neo-moon-gold) 18%, transparent);
        }

        .nyai-form input,
        .nyai-form select {
          min-height: 44px;
          padding: 0 12px;
        }

        .nyai-form select option {
          color: #141922;
        }

        .nyai-time-field {
          display: grid;
          gap: 8px;
          align-content: start;
        }

        .nyai-form .nyai-time-unknown {
          display: flex;
          align-items: center;
          gap: 8px;
          min-height: 44px;
          font-weight: 600;
          cursor: pointer;
        }

        .nyai-form .nyai-time-unknown input {
          width: 20px;
          height: 20px;
          min-height: 20px;
          margin: 0;
          padding: 0;
          flex: none;
          accent-color: var(--nyai-gold);
        }

        .nyai-field-error,
        .nyai-field-hint {
          font-size: 0.8125rem;
          font-weight: 500;
          line-height: 1.45;
        }

        .nyai-field-error {
          color: var(--nyai-danger);
        }

        .nyai-field-hint {
          color: var(--nyai-text-dim);
        }

        .nyai-focus-panel {
          display: grid;
          gap: 10px;
          margin-top: 12px;
          padding: 12px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
          background: color-mix(in srgb, var(--cd-neo-moon-paper) 40%, transparent);
        }

        .nyai-focus-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          color: var(--nyai-text-dim);
          font-size: 13px;
        }

        .nyai-focus-head span {
          color: var(--nyai-gold-bright);
          font-weight: 900;
        }

        .nyai-category-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .nyai-category-chip {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-height: 44px;
          padding: 0 12px;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-pill);
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 4%, transparent);
          color: var(--nyai-text-dim);
          font: inherit;
          font-size: 13px;
          font-weight: 850;
          cursor: pointer;
          transition: border-color .15s ease, background .15s ease, color .15s ease, box-shadow .15s ease;
        }

        .nyai-category-chip span {
          display: inline-grid;
          place-items: center;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: radial-gradient(circle at 32% 24%, var(--cd-neo-moon-champagne), var(--nyai-gold) 58%, color-mix(in srgb, var(--cd-neo-moon-gold) 60%, var(--cd-neo-moon-paper)));
          color: var(--cd-neo-moon-paper);
          font-family: var(--nyai-serif);
          font-size: 12px;
          font-weight: 900;
        }

        .nyai-category-chip.is-active {
          border-color: var(--nyai-gold);
          background: color-mix(in srgb, var(--cd-neo-moon-gold) 20%, transparent);
          color: var(--nyai-text);
          font-weight: 900;
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--cd-neo-moon-gold) 14%, transparent), 0 0 18px color-mix(in srgb, var(--cd-neo-moon-gold) 18%, transparent);
        }

        .nyai-question-card {
          margin-top: 14px;
          padding: 14px;
          border: 1px solid var(--nyai-jade);
          border-radius: var(--nyai-radius-md);
          background: var(--nyai-jade-veil);
        }

        .nyai-question-head {
          display: grid;
          gap: 3px;
          margin-bottom: 10px;
        }

        .nyai-question-head strong {
          font-family: var(--nyai-serif);
          font-size: 15px;
          color: var(--nyai-jade-bright);
        }

        .nyai-question-head span {
          font-size: 0.875rem;
          line-height: 1.6;
          color: var(--nyai-text-dim);
        }

        .nyai-topic {
          margin-top: 0;
        }

        .nyai-form textarea {
          min-height: 168px;
          padding: 12px;
          resize: vertical;
          line-height: 1.6;
        }

        .nyai-notice,
        .nyai-error {
          margin: 14px 0 0;
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 14px;
          line-height: 1.55;
        }

        .nyai-notice {
          color: var(--nyai-gold-bright);
          background: var(--nyai-gold-veil);
          border: 1px solid var(--nyai-gold-hair);
        }

        .nyai-error {
          color: var(--nyai-danger);
          background: rgba(96, 20, 38, .34);
          border: 1px solid rgba(224, 138, 138, .28);
        }

        .nyai-promise {
          margin: 14px 0 0;
          font-size: 13px;
          line-height: 1.6;
          color: var(--nyai-gold-bright);
        }

        .nyai-records-link {
          display: inline-flex;
          align-items: center;
          min-height: 44px;
          margin-top: 6px;
          color: var(--nyai-gold-bright);
          font-size: 14px;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .nyai-retry {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
          margin: 12px 0 0;
        }

        .nyai-retry-refund {
          min-height: 44px;
          border: 0;
          background: none;
          color: var(--nyai-gold-bright);
          font-size: 14px;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 4px;
          cursor: pointer;
        }

        .nyai-retry-refund:disabled {
          cursor: not-allowed;
          opacity: .6;
        }

        .nyai-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 48px;
          border: 0;
          border-radius: var(--nyai-radius-pill);
          color: var(--cd-neo-moon-paper);
          background: linear-gradient(135deg, var(--cd-neo-moon-champagne), var(--nyai-gold));
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(0, 0, 0, .38);
          transition: box-shadow .15s ease, transform .15s ease;
        }

        .nyai-primary:hover:not(:disabled),
        .nyai-primary:focus-visible:not(:disabled) {
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--cd-neo-moon-gold) 30%, transparent), 0 12px 28px rgba(0, 0, 0, .45);
        }

        .nyai-primary {
          width: 100%;
          margin-top: 16px;
        }

        .nyai-primary:disabled,
        .nyai-category-chip:disabled,
        .nyai-pdf-button:disabled {
          cursor: not-allowed;
          opacity: .62;
        }

        .nyai-chat {
          min-height: 560px;
          display: flex;
          flex-direction: column;
        }

        .nyai-messages {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 12px;
          overflow: auto;
          padding-right: 4px;
        }

        .nyai-empty {
          display: grid;
          place-content: center;
          min-height: 330px;
          text-align: center;
          color: var(--nyai-text-dim);
        }

        /* B6(Phase 4): 결과도 지난 상담도 없는 구매 전에는 330px 빈 자리 대신 두 줄 안내만 남긴다. */
        .nyai-empty.nyai-empty-compact {
          min-height: 0;
          padding: 18px 8px;
        }

        .nyai-empty p {
          margin: 0 0 8px;
          color: var(--nyai-gold-bright);
          font-family: var(--nyai-serif);
          font-size: 18px;
          font-weight: 800;
        }

        .nyai-empty span {
          font-size: 14px;
          word-break: keep-all;
        }

        .nyai-message {
          max-width: 100%;
          padding: 14px 15px;
          border-radius: 8px;
          white-space: pre-wrap;
          line-height: 1.72;
        }

        .nyai-result-bundle {
          display: grid;
          gap: 20px;
        }

        .nyai-saju-profile {
          padding: 15px;
          border: 1px solid rgba(74, 143, 123, .34);
          border-radius: var(--nyai-radius-md);
          background:
            linear-gradient(180deg, rgba(74, 143, 123, .12), color-mix(in srgb, var(--cd-neo-moon-paper) 50%, transparent)),
            rgba(22, 34, 31, .5);
          color: var(--nyai-text);
          line-height: 1.7;
        }

        .nyai-saju-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 8px;
          color: var(--nyai-jade-bright);
        }

        .nyai-saju-head strong {
          font-family: var(--nyai-serif);
          font-size: 15px;
        }

        .nyai-saju-head span,
        .nyai-saju-birth {
          color: var(--nyai-text-dim);
          font-size: 12px;
        }

        .nyai-saju-birth {
          margin-bottom: 10px;
        }

        .nyai-pillar-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 10px;
        }

        .nyai-pillar {
          display: grid;
          gap: 4px;
          min-height: 58px;
          place-items: center;
          border: 1px solid var(--nyai-gold-hair);
          border-radius: 8px;
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 5%, transparent);
        }

        .nyai-pillar span,
        .nyai-saju-facts span {
          color: var(--nyai-text-dim);
          font-size: 12px;
        }

        .nyai-pillar strong {
          color: var(--nyai-gold-bright);
          font-family: var(--nyai-serif);
          font-size: 19px;
        }

        .nyai-saju-facts {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-bottom: 10px;
        }

        .nyai-saju-facts span {
          padding: 5px 8px;
          border-radius: 8px;
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 6%, transparent);
        }

        .nyai-saju-reading {
          display: grid;
          gap: 7px;
        }

        .nyai-saju-reading p {
          margin: 0;
          color: var(--nyai-text);
          font-size: 13px;
          line-height: 1.75;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }

        .nyai-message > span {
          display: block;
          margin-bottom: 7px;
          color: var(--nyai-gold-bright);
          font-size: 12px;
          font-weight: 800;
        }

        .nyai-message p {
          margin: 0;
          color: var(--nyai-text);
        }

        .nyai-message--assistant {
          align-self: flex-start;
          background: color-mix(in srgb, var(--cd-neo-moon-ink) 5%, transparent);
          border: 1px solid var(--nyai-gold-hair);
        }

        .nyai-message--user {
          align-self: flex-end;
          background: color-mix(in srgb, var(--cd-neo-moon-sheet) 50%, transparent);
          border: 1px solid var(--nyai-gold-hair);
        }

        .nyai-section-list {
          display: grid;
          gap: 10px;
        }

        .nyai-result-section {
          padding: clamp(18px, 3vw, 28px);
          border: 1px solid var(--nyai-gold-hair);
          border-radius: var(--nyai-radius-md);
          background:
            linear-gradient(180deg, color-mix(in srgb, var(--cd-neo-moon-gold) 6%, transparent), color-mix(in srgb, var(--cd-neo-moon-paper) 40%, transparent)),
            color-mix(in srgb, var(--cd-neo-moon-sheet) 40%, transparent);
        }

        .nyai-result-section h3 {
          margin: 0 0 16px;
          color: var(--nyai-gold-bright);
          font-family: var(--nyai-serif);
          font-size: 18px;
          line-height: 1.5;
          letter-spacing: 0;
        }

        .nyai-result-section p {
          margin: 0;
          max-width: 66ch;
          line-height: 1.9;
          word-break: keep-all;
          overflow-wrap: anywhere;
          white-space: pre-line;
        }

        .nyai-result-section p + p {
          margin-top: 16px;
        }

        .nyai-spin {
          animation: nyaiSpin 1s linear infinite;
        }

        @keyframes nyaiSpin {
          to { transform: rotate(360deg); }
        }


        /* 결과 화면 가로 넘침 차단. 전역 overflow-x:clip 이라 넘친 내용은 가로 스크롤바 없이 그냥 잘린다 —
           ① 암시적 1열 그리드의 min-content 바닥을 0 으로 내리고
           ② 자동 최소폭에 밀리는 아이템을 풀고
           ③ 줄바꿈 불가한 긴 런을 끊는다(keep-all 단독은 못 끊고 break-word 는 min-content 를 안 줄인다). */
        .nyai-month-letter,
        .nyai-question-answer,
        .nyai-domain-report,
        .nyai-report-heading,
        .nyai-consult-card,
        .nyai-consult-rows,
        .nyai-focus-panel,
        .nyai-question-head,
        .nyai-result-bundle,
        .nyai-saju-reading,
        .nyai-section-list,
        .nyai-form label {
          grid-template-columns: minmax(0, 1fr);
        }

        .nyai-messages,
        .nyai-result-bundle,
        .nyai-intro-copy,
        .nyai-consult-card,
        .nyai-result-section,
        .nyai-question-answer,
        .nyai-message {
          min-width: 0;
        }

        .nyai-eyebrow,
        .nyai-qa-question,
        .nyai-qa-answer,
        .nyai-qa-answer p,
        .nyai-saju-birth,
        .nyai-message p,
        .nyai-report-heading strong {
          overflow-wrap: anywhere;
        }
        @media (max-width: 860px) {
          .nyai-page {
            padding: 12px;
          }

          .nyai-intro,
          .nyai-workspace {
            grid-template-columns: minmax(0, 1fr);
          }

          .nyai-consult-card {
            min-height: auto;
          }

          .nyai-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .nyai-chat {
            min-height: 460px;
          }

          /* B6(Phase 4): 결과도 지난 상담도 없는 구매 전 휴대폰 화면에서는 460px 빈 패널 대신 안내 두 줄 높이만 쓴다. */
          .nyai-chat[data-idle] {
            min-height: 0;
          }

          .nyai-pillar-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .nyai-saju-head {
            align-items: flex-start;
            flex-direction: column;
          }

          .nyai-report-heading strong {
            font-size: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nyai-orbit {
            animation: none;
          }
        }
      `}</style>
      {paymentSheet}
    </main>
  );
}
