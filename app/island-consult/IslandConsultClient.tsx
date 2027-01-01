"use client";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import BirthTimeInput from "@/app/components/BirthTimeInput";

import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import ReviewRewardBanner from "@/app/components/ReviewRewardBanner";
import { lookupServerCoinPrice } from "@/app/_lib/serviceCoinPrice";


import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { getAuthState, refreshAuth, useAuthStore } from "@/app/_lib/auth-store";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { readIslandDelivery, writeIslandDelivery, clearIslandDelivery, runIslandDelivery } from "@/lib/island-paid-delivery.js";
import { authFetch } from "@/app/_lib/auth-client";
import { isRetriableResultPollFailure, runAccessCheckWithTransientRetry } from "@/app/_lib/consultationResultPolling";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  holdPaidFeatureGateOpen,
  releasePaidFeatureGate,
  runBillingCoinGate,
  primePaymentEligibility,
} from "@/app/_lib/billing-client";
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { usePaidResume, packPaidResumeArg, unpackPaidResumeArg } from "@/app/hooks/usePaidResume";
import { useContentUnlock } from "@/app/_lib/use-content-unlock";
import { hasLedgerUnlock } from "@/app/_lib/optimistic-unlock-ledger";
import PagedResultViewer, { usePagedViewerMode, type ResultViewerPage } from "@/components/fortune/PagedResultViewer";
import AiResultProse from "@/components/fortune/AiResultProse";
import { PriceBadge } from "@/app/components/PriceBadge";
import { ExpertStickyCta, ExpertValueCards } from "@/app/components/expert-consulting/ExpertConsultationFrame";

// ── 상품 상수(레지스트리 ziwei-island-palace-consult와 일치) ──
const FEATURE_KEY = "ziwei-island-palace-consult";
const FEATURE_REASON = "운명의 섬 12궁 심층 상담";
const FEATURE_COST = lookupServerCoinPrice(FEATURE_KEY)!;
const FEATURE_AMOUNT_KRW = FEATURE_COST * 100;
const FEATURE_MEMBERSHIP_CREDIT_COST = FEATURE_COST * 10;
const PREPARE = "/api/ziwei-island-ai/prepare";
const GENERATE = "/api/ziwei-island-ai/generate";
const RESULT = "/api/ziwei-island-ai/result";

// ── 12궁 전체 심층 리포트(영구 해금) — 위 궁 상담과는 별개 상품, 가격은 둘 다 레지스트리 ──
// 상담이 "한 궁을 지금 고민에 맞춰 AI가 새로 쓰는 것"이라면, 리포트는 "열두 궁 전체를
// 명반에서 정밀 판독한 고정 콘텐츠"다. 그래서 회당 결제가 아니라 1회 해금이다.
const REPORT_FEATURE_KEY = "ziwei-island-deep-report";
const REPORT_REASON = "운명의 섬 12궁 심층 리포트";
const REPORT_COIN_PRICE = lookupServerCoinPrice(REPORT_FEATURE_KEY)!;
const REPORT_AMOUNT_KRW = REPORT_COIN_PRICE * 100;
const REPORT_ENDPOINT = "/api/ziwei-island-report";
// 출생 기반 해금(userId + 생년월일)은 저장된 프로필이 있어야 판정·계산된다.
const REPORT_PROFILE_REQUIRED = "프로필을 저장한 뒤 구매해 주세요.";

type ReportSection = { key: string; title: string; body: string };
type ReportPalace = { title: string; focus: string; tier: number; tierLabel: string; sections: ReportSection[] };
type IslandReport = { version: string; signature: string; biome?: { label?: string } | null; season?: string; palaces: Record<string, ReportPalace> };

type IslandConsultCopy = {
  reportOpenAria: string;
  reportCoverAlt: string;
  reportInfoAria: string;
  backToMapAria: string;
  guidesAria: string;
  palaceGridAria: string;
  palaceCardAria: (name: string, title: string) => string;
  genderGroupAria: string;
  calendarGroupAria: string;
  loadingArtAlt: string;
  resultHeroAlt: string;
};

const ISLAND_CONSULT_EN: IslandConsultCopy = {
  reportOpenAria: "12-Palace Full In-Depth Report",
  reportCoverAlt: "Destiny Island constellation report cover",
  reportInfoAria: "About the 12-Palace Full In-Depth Report",
  backToMapAria: "Back to the Destiny Island map",
  guidesAria: "Consultation guides",
  palaceGridAria: "Select a palace",
  palaceCardAria: (name, title) => `Select ${name} — ${title} consultation`,
  genderGroupAria: "Gender",
  calendarGroupAria: "Calendar",
  loadingArtAlt: "Reading the constellation map",
  resultHeroAlt: "Destiny Island constellation map and observation tools",
};

const ISLAND_CONSULT_COPY: Partial<Record<LoadingLocale, IslandConsultCopy>> = {
  ko: {
    reportOpenAria: "12궁 전체 심층 리포트",
    reportCoverAlt: "운명의 섬 별자리 리포트 표지",
    reportInfoAria: "12궁 전체 심층 리포트 안내",
    backToMapAria: "운명의 섬 지도로 돌아가기",
    guidesAria: "상담 안내자",
    palaceGridAria: "12궁 선택",
    palaceCardAria: (name, title) => `${name} ${title} 상담 선택`,
    genderGroupAria: "성별",
    calendarGroupAria: "달력",
    loadingArtAlt: "별자리 지도를 읽는 중",
    resultHeroAlt: "운명의 섬 별자리 지도와 관측 도구",
  },
  en: ISLAND_CONSULT_EN,
  ja: {
    reportOpenAria: "12宮全体の精密レポート",
    reportCoverAlt: "運命の島 星座レポート表紙",
    reportInfoAria: "12宮全体の精密レポート案内",
    backToMapAria: "運命の島マップに戻る",
    guidesAria: "相談ガイド",
    palaceGridAria: "12宮を選択",
    palaceCardAria: (name, title) => `${name} ${title} 相談を選択`,
    genderGroupAria: "性別",
    calendarGroupAria: "暦",
    loadingArtAlt: "星座マップを読み取り中",
    resultHeroAlt: "運命の島 星座マップと観測道具",
  },
  "zh-CN": {
    reportOpenAria: "十二宫全解深度报告",
    reportCoverAlt: "命运之岛星座报告封面",
    reportInfoAria: "十二宫全解深度报告说明",
    backToMapAria: "返回命运之岛地图",
    guidesAria: "咨询向导",
    palaceGridAria: "选择宫位",
    palaceCardAria: (name, title) => `选择${name}（${title}）咨询`,
    genderGroupAria: "性别",
    calendarGroupAria: "历法",
    loadingArtAlt: "正在解读星座地图",
    resultHeroAlt: "命运之岛星座地图与观测工具",
  },
  "zh-TW": {
    reportOpenAria: "十二宮全解深度報告",
    reportCoverAlt: "命運之島星座報告封面",
    reportInfoAria: "十二宮全解深度報告說明",
    backToMapAria: "返回命運之島地圖",
    guidesAria: "諮詢嚮導",
    palaceGridAria: "選擇宮位",
    palaceCardAria: (name, title) => `選擇${name}（${title}）諮詢`,
    genderGroupAria: "性別",
    calendarGroupAria: "曆法",
    loadingArtAlt: "正在解讀星座地圖",
    resultHeroAlt: "命運之島星座地圖與觀測工具",
  },
  vi: {
    reportOpenAria: "Báo cáo chuyên sâu đầy đủ 12 cung",
    reportCoverAlt: "Bìa báo cáo chòm sao Đảo Định Mệnh",
    reportInfoAria: "Giới thiệu báo cáo chuyên sâu đầy đủ 12 cung",
    backToMapAria: "Quay lại bản đồ Đảo Định Mệnh",
    guidesAria: "Người hướng dẫn tư vấn",
    palaceGridAria: "Chọn cung",
    palaceCardAria: (name, title) => `Chọn tư vấn ${name} – ${title}`,
    genderGroupAria: "Giới tính",
    calendarGroupAria: "Lịch",
    loadingArtAlt: "Đang đọc bản đồ chòm sao",
    resultHeroAlt: "Bản đồ chòm sao và dụng cụ quan sát của Đảo Định Mệnh",
  },
  hi: {
    reportOpenAria: "12 भवनों की पूर्ण गहन रिपोर्ट",
    reportCoverAlt: "डेस्टिनी आइलैंड नक्षत्र रिपोर्ट कवर",
    reportInfoAria: "12 भवनों की पूर्ण गहन रिपोर्ट की जानकारी",
    backToMapAria: "डेस्टिनी आइलैंड मानचित्र पर वापस जाएं",
    guidesAria: "परामर्श मार्गदर्शक",
    palaceGridAria: "भवन चुनें",
    palaceCardAria: (name, title) => `${name} — ${title} परामर्श चुनें`,
    genderGroupAria: "लिंग",
    calendarGroupAria: "कैलेंडर",
    loadingArtAlt: "नक्षत्र मानचित्र पढ़ा जा रहा है",
    resultHeroAlt: "डेस्टिनी आइलैंड नक्षत्र मानचित्र और अवलोकन उपकरण",
  },
  es: {
    reportOpenAria: "Informe profundo completo de las 12 casas",
    reportCoverAlt: "Portada del informe de constelaciones de la Isla del Destino",
    reportInfoAria: "Información sobre el informe profundo completo de las 12 casas",
    backToMapAria: "Volver al mapa de la Isla del Destino",
    guidesAria: "Guías de consulta",
    palaceGridAria: "Seleccionar una casa",
    palaceCardAria: (name, title) => `Elegir consulta de ${name} — ${title}`,
    genderGroupAria: "Género",
    calendarGroupAria: "Calendario",
    loadingArtAlt: "Leyendo el mapa de constelaciones",
    resultHeroAlt: "Mapa de constelaciones e instrumentos de observación de la Isla del Destino",
  },
  fr: {
    reportOpenAria: "Rapport approfondi complet des 12 palais",
    reportCoverAlt: "Couverture du rapport des constellations de l'Île du Destin",
    reportInfoAria: "À propos du rapport approfondi complet des 12 palais",
    backToMapAria: "Retour à la carte de l'Île du Destin",
    guidesAria: "Guides de consultation",
    palaceGridAria: "Sélectionner un palais",
    palaceCardAria: (name, title) => `Choisir la consultation ${name} — ${title}`,
    genderGroupAria: "Genre",
    calendarGroupAria: "Calendrier",
    loadingArtAlt: "Lecture de la carte des constellations",
    resultHeroAlt: "Carte des constellations et instruments d'observation de l'Île du Destin",
  },
  de: {
    reportOpenAria: "Vollständiger Tiefenbericht der 12 Paläste",
    reportCoverAlt: "Titelbild des Sternbild-Berichts von Destiny Island",
    reportInfoAria: "Informationen zum vollständigen Tiefenbericht der 12 Paläste",
    backToMapAria: "Zurück zur Karte von Destiny Island",
    guidesAria: "Beratungsbegleiter",
    palaceGridAria: "Palast auswählen",
    palaceCardAria: (name, title) => `${name} – ${title} Beratung auswählen`,
    genderGroupAria: "Geschlecht",
    calendarGroupAria: "Kalender",
    loadingArtAlt: "Sternbildkarte wird gelesen",
    resultHeroAlt: "Sternbildkarte und Beobachtungswerkzeuge von Destiny Island",
  },
  nl: {
    reportOpenAria: "Volledig diepgaand rapport van de 12 paleizen",
    reportCoverAlt: "Omslag van het sterrenbeeldrapport van Destiny Island",
    reportInfoAria: "Over het volledige diepgaande rapport van de 12 paleizen",
    backToMapAria: "Terug naar de kaart van Destiny Island",
    guidesAria: "Consultgidsen",
    palaceGridAria: "Kies een paleis",
    palaceCardAria: (name, title) => `Kies ${name} – ${title} consult`,
    genderGroupAria: "Geslacht",
    calendarGroupAria: "Kalender",
    loadingArtAlt: "Sterrenbeeldkaart wordt gelezen",
    resultHeroAlt: "Sterrenbeeldkaart en observatie-instrumenten van Destiny Island",
  },
  ms: {
    reportOpenAria: "Laporan mendalam penuh 12 istana",
    reportCoverAlt: "Kulit laporan buruj Pulau Destini",
    reportInfoAria: "Mengenai laporan mendalam penuh 12 istana",
    backToMapAria: "Kembali ke peta Pulau Destini",
    guidesAria: "Pemandu perundingan",
    palaceGridAria: "Pilih istana",
    palaceCardAria: (name, title) => `Pilih perundingan ${name} – ${title}`,
    genderGroupAria: "Jantina",
    calendarGroupAria: "Kalendar",
    loadingArtAlt: "Membaca peta buruj",
    resultHeroAlt: "Peta buruj dan alat pemerhatian Pulau Destini",
  },
};

function getIslandConsultCopy(locale: LoadingLocale): IslandConsultCopy {
  return ISLAND_CONSULT_COPY[locale] || ISLAND_CONSULT_EN;
}

function useIslandConsultCopy(): IslandConsultCopy {
  const [locale, setLocale] = useState<LoadingLocale>(() => getCurrentLoadingLocale());
  useEffect(() => {
    const sync = () => setLocale(getCurrentLoadingLocale());
    window.addEventListener("languagechange", sync);
    window.addEventListener("cd:locale-ready", sync);
    return () => {
      window.removeEventListener("languagechange", sync);
      window.removeEventListener("cd:locale-ready", sync);
    };
  }, []);
  return getIslandConsultCopy(locale);
}

type Gender = "female" | "male" | "unknown" | "";
type CalendarType = "solar" | "lunar";
type Phase = "hub" | "form" | "checking" | "payment" | "reading" | "ready";
type SeedLike = { name?: string; gender?: string; birthDate?: string; birthTime?: string; birthTimeUnknown?: boolean; calendarType?: string; isLeapMonth?: boolean; question?: string };
function calLabel(f: { calendarType: CalendarType; isLeapMonth: boolean }) { return f.calendarType === "lunar" ? (f.isLeapMonth ? "윤달" : "음력") : "양력"; }

interface Palace {
  name: string; title: string; icon: string; theme: string; artIndex: number;
}
const PALACES: Palace[] = [
  { name: "명궁", title: "운명의 성", icon: "🏰", theme: "본질·성향·삶의 방향", artIndex: 0 },
  { name: "재백궁", title: "황금 광산", icon: "⛏️", theme: "재물·수입·돈의 흐름", artIndex: 1 },
  { name: "관록궁", title: "전략실", icon: "📐", theme: "직업·성취·진로 전환", artIndex: 2 },
  { name: "부부궁", title: "연인의 정원", icon: "💗", theme: "배우자·연애·인연", artIndex: 3 },
  { name: "천이궁", title: "항구", icon: "⛵", theme: "이동·변화·해외", artIndex: 4 },
  { name: "복덕궁", title: "신비한 도서관", icon: "📚", theme: "내면·정신·취향", artIndex: 5 },
  { name: "질액궁", title: "치유의 성소", icon: "💧", theme: "건강·체질·컨디션", artIndex: 6 },
  { name: "부모궁", title: "고대 신전", icon: "⛩️", theme: "부모·윗사람·뿌리", artIndex: 7 },
  { name: "형제궁", title: "형제의 숲", icon: "🌲", theme: "형제·동년배·협력", artIndex: 8 },
  { name: "노복궁", title: "동료의 광장", icon: "🤝", theme: "동료·인맥·아랫사람", artIndex: 9 },
  { name: "자녀궁", title: "빛의 놀이터", icon: "🎈", theme: "자녀·창작·돌봄", artIndex: 10 },
  { name: "전택궁", title: "고향의 집", icon: "🏡", theme: "거처·부동산·터전", artIndex: 11 },
];

const ISLAND_ASSET_ROOT = "/images/destiny-island";
const CONSULT_HERO = `${ISLAND_ASSET_ROOT}/consult-hero.webp`;
// 12궁 수호자 — 섬 화면(destiny-island.html PALACES)과 같은 캐스트·질문 예시. docs/design/destiny-island/CAST.md
// 결과 끝 보조 링크 — /ziwei-ai 의 ziweiIslandPreset 리더(ZiweiAiClient.tsx)가 읽는 focusArea 값. 결제·생성 로직과 무관
const PALACE_FOCUS: Record<string, string> = {
  "명궁": "personality", "형제궁": "relationship", "부부궁": "love", "자녀궁": "children", "재백궁": "money", "질액궁": "health",
  "천이궁": "move", "노복궁": "relationship", "관록궁": "career", "전택궁": "property", "복덕궁": "overall", "부모궁": "family",
};
function rememberZiweiAiPreset(palaceKey: string, question: string) {
  try {
    sessionStorage.setItem("ziweiIslandPreset", JSON.stringify({ focusArea: PALACE_FOCUS[palaceKey] || "overall", question: String(question || "").slice(0, 400) }));
  } catch {
    // 저장 실패 시 프리셋 없이 이동
  }
}
const GUARDIANS: Record<string, { slug: string; name: string; questions: string[] }> = {
  "명궁": { slug: "ming", name: "성주 백호", questions: ["요즘 나답게 사는 방향이 맞는지 궁금해요","내 강점을 어디에 써야 가장 빛날까요?","올해 내가 집중하면 좋을 한 가지는?"] },
  "형제궁": { slug: "siblings", name: "숲지기 다람쥐", questions: ["형제·가까운 친구와의 거리감을 어떻게 잡을까요?","곁에 오래 남을 인연은 어떤 사람일까요?","가족과 서운한 일이 생겼을 때 먼저 할 일은?"] },
  "부부궁": { slug: "spouse", name: "정원지기 원앙", questions: ["나와 잘 맞는 연인은 어떤 사람일까요?","지금 관계를 더 편안하게 만드는 방법은?","연애할 때 내가 반복하는 패턴이 궁금해요"] },
  "자녀궁": { slug: "children", name: "놀이터지기 수달", questions: ["아이(또는 키우는 일)와 나는 어떤 관계일까요?","새로 시작한 일을 잘 키우려면?","후배·제자에게 나는 어떤 사람일까요?"] },
  "재백궁": { slug: "wealth", name: "광산지기 금두꺼비", questions: ["나에게 맞는 돈 버는 방식은 무엇일까요?","돈이 새는 습관을 줄이려면?","올해 재물 흐름에서 챙길 점은?"] },
  "질액궁": { slug: "health", name: "성소지기 거북", questions: ["지치기 쉬운 때와 회복하는 방법이 궁금해요","내 몸과 마음이 보내는 신호를 어떻게 읽을까요?","무리하지 않는 생활 리듬은?"] },
  "천이궁": { slug: "travel", name: "항구의 전령 제비", questions: ["이직·이사·유학 같은 이동이 나에게 맞을까요?","밖에서 만나는 기회를 잘 잡으려면?","새 환경에 적응하는 나만의 방법은?"] },
  "노복궁": { slug: "friends", name: "광장지기 진돗개", questions: ["직장 동료·친구 관계에서 나의 역할은?","도움을 주고받기 좋은 사람은 어떤 사람일까요?","사람 때문에 지칠 때 어떻게 할까요?"] },
  "관록궁": { slug: "career", name: "전략가 부엉이", questions: ["나에게 맞는 일과 일하는 방식은?","지금 커리어에서 다음 한 수는 무엇일까요?","승진·평가 시기에 무엇을 챙길까요?"] },
  "전택궁": { slug: "home", name: "집지기 반달곰", questions: ["나에게 편안한 집과 공간은 어떤 곳일까요?","집·부동산 결정을 할 때 기준은?","가정의 분위기를 따뜻하게 하려면?"] },
  "복덕궁": { slug: "fortune", name: "사서 두루미", questions: ["마음이 편해지는 나만의 방법이 궁금해요","내가 진짜 즐거워하는 것은 무엇일까요?","생각이 많을 때 마음을 정리하는 법은?"] },
  "부모궁": { slug: "parents", name: "신전지기 흰 사슴", questions: ["부모님과의 관계를 더 편하게 하려면?","윗사람·상사와 잘 지내는 방법은?","내가 물려받은 기질은 어떤 걸까요?"] },
};
const CONSULT_READING = `${ISLAND_ASSET_ROOT}/consult-reading.webp`;
const CONSULT_REPORT_COVER = `${ISLAND_ASSET_ROOT}/consult-report-cover.webp`;
const PALACE_BADGES = `${ISLAND_ASSET_ROOT}/palace-badges.webp`;
  const YEON_AV = "/images/fortune-tea-house/flower-pig-single-a.webp";
  const NEO_AV = "https://assets.code-destiny.com/cdn-cgi/image/width=240,quality=80,format=auto/DestinyWar/" + encodeURIComponent("전략실 네오 메인-Photoroom.webp");
const PALACE_BADGE_POSITIONS = [
  "0% 0%", "33.333% 0%", "66.667% 0%", "100% 0%",
  "0% 50%", "33.333% 50%", "66.667% 50%", "100% 50%",
  "0% 100%", "33.333% 100%", "66.667% 100%", "100% 100%",
];

function PalaceBadge({ palace, size = "card" }: { palace: Palace; size?: "card" | "small" | "result" }) {
  return (
    <span
      className={`ic-palace-art ic-palace-art--${size}`}
      style={{ backgroundImage: `url(${PALACE_BADGES})`, backgroundPosition: PALACE_BADGE_POSITIONS[palace.artIndex] }}
      aria-hidden="true"
    />
  );
}

const ERROR_TEXT: Record<string, string> = {
  LOGIN_REQUIRED: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  PAYMENT_REQUIRED: "이용권 또는 결제가 필요한 상담입니다. 결제 정보를 확인해 주세요.",
  PAYMENT_VERIFY_FAILED: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  PAYMENT_CANCELLED: "결제가 취소되었습니다. 필요할 때 다시 진행할 수 있습니다.",
  INVALID_INPUT: "상담에 필요한 정보가 부족해요. 생년월일·성별·출생시간을 다시 확인해 주세요.",
  CALCULATION_FAILED: "명반 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  SERVER_ERROR: "상담을 준비하는 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.",
  LLM_ERROR: "전문가 상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동으로 복구됩니다.",
};

type ApiResult = {
  ok?: boolean; reason?: string; message?: string; accessToken?: string; accessType?: string;
  sessionId?: string; resultId?: string; status?: string; retryable?: boolean; resumeBody?: Record<string, unknown>; paymentPayload?: unknown;
  legacyDelivery?: { state?: string; supportRequired?: boolean; message?: string } | null;
  consultation?: {
    id: string; status?: string; saved?: boolean; completedParts?: string[]; totalParts?: number; palaceKey: string; palaceTitle: string; sectionKeys: string[];
    result?: { meta?: Record<string, unknown>; sections?: Record<string, { title?: string; body?: string }> } | null;
    topic?: string; userQuestion?: string;
  };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
function toText(v: unknown) { return typeof v === "string" ? v : v == null ? "" : String(v); }
function toNumber(v: unknown, fb = 0) { const n = Number(v); return Number.isFinite(n) ? n : fb; }
function asRecord(v: unknown): Record<string, unknown> { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {}; }
function runtimePayload(result: unknown) {
  const record = asRecord(result); const payload = asRecord(record.payload); const data = asRecord(record.data);
  return Object.keys(payload).length ? payload : (Object.keys(data).length ? data : record);
}
function mapError(result: ApiResult | null, status = 0) {
  const reason = String(result?.reason || "").toUpperCase();
  if (reason && ERROR_TEXT[reason]) return ERROR_TEXT[reason];
  if (status === 401) return ERROR_TEXT.LOGIN_REQUIRED;
  if (status === 402) return ERROR_TEXT.PAYMENT_VERIFY_FAILED;
  return result?.message || ERROR_TEXT.SERVER_ERROR;
}
// ── 결제 게이트 헬퍼(ZiweiAiClient에서 verbatim, 상수만 이 상품으로) ──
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
    cost, coinPrice: cost, amountKRW, amountKrw: amountKRW, paymentAmount: amountKRW,
    membershipCreditCost: toNumber(runtimeGate.membershipCreditCost ?? paymentPayload.membershipCreditCost, FEATURE_MEMBERSHIP_CREDIT_COST),
  };
}
function isPaymentGranted(result: unknown) {
  const record = asRecord(result); const payload = runtimePayload(result);
  const status = toText(record.status || payload.status || payload.paymentStatus).toLowerCase();
  const denied = new Set(["error", "failed", "failure", "payment_required", "cancelled", "canceled"]);
  if (record.ok === false || payload.ok === false || denied.has(status)) return false;
  if (["granted", "paid", "success", "succeeded", "confirmed", "complete", "completed", "approved"].includes(status)) return true;
  return Boolean(record.transactionId || record.paymentId || record.purchaseId || payload.transactionId || payload.paymentId || payload.purchaseId || Object.keys(asRecord(payload.accessGrant)).length || Object.keys(asRecord(payload.consume)).length);
}
function extractPayment(result: unknown, fallbackRequestId: string) {
  const record = asRecord(result); const payload = runtimePayload(result);
  const payment = asRecord(payload.payment); const accessGrant = asRecord(payload.accessGrant); const consume = asRecord(payload.consume);
  const transactionId = toText(record.transactionId || payload.transactionId || accessGrant.transactionId || consume.transactionId);
  const purchaseId = toText(record.purchaseId || payload.purchaseId || accessGrant.purchaseId || consume.purchaseId);
  const ledgerId = toText(record.ledgerId || payload.ledgerId || accessGrant.ledgerId || consume.ledgerId);
  const paymentId = toText(record.paymentId || transactionId || purchaseId || payload.paymentId || payment.paymentId || payment.impUid || payment.merchantUid || accessGrant.paymentId || ledgerId || fallbackRequestId);
  return {
    paymentId, transactionId, purchaseId, ledgerId, requestId: fallbackRequestId,
    billingEvidence: { ...payload, paymentId, transactionId, purchaseId, ledgerId, payment: { ...payment, paymentId, requestId: fallbackRequestId }, accessGrant, consume },
    payment: { ...payment, paymentId, requestId: fallbackRequestId }, accessGrant, consume,
  };
}

function createRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `zwisl-${crypto.randomUUID()}`;
  return `zwisl-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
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

export default function IslandConsultClient() {
  const copy = useIslandConsultCopy();
  const [phase, setPhase] = useState<Phase>("hub");
  const [palace, setPalace] = useState<Palace | null>(null);
  const [form, setForm] = useState({ name: "", gender: "" as Gender, birthDate: "", birthTime: "", birthTimeUnknown: false, calendarType: "solar" as CalendarType, isLeapMonth: false, question: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApiResult["consultation"] | null>(null);
  const [birthEditing, setBirthEditing] = useState(false);
  const busyRef = useRef(false);
  const [pendingConsult, setPendingConsult] = useState(false);
  const { user: deliveryUser } = useAuthStore();
  const deliveryOwner = String(deliveryUser?.id || deliveryUser?.userId || deliveryUser?._id || deliveryUser?.uid || "");
  const captureDelivery = usePaidDeliveryScope(() => {
    setResult(null); setError(""); setNotice(""); setPendingConsult(false); setPhase("hub"); busyRef.current = false;
    setReport(null); setReportError(""); setReportLoading(false); setLedgerUnlocked(false);
    reportFetchedRef.current = false; reportEpoch.current++;
  });
  const recoverRef = useRef<() => Promise<void>>(async () => {});
  const restoredReadingKey = useRef("");
  useEffect(() => {
    if (!deliveryOwner || !result?.id) return;
    const key = `cdIslandReading:${encodeURIComponent(deliveryOwner)}:${encodeURIComponent(result.id)}`;
    let saved = "";
    try { saved = localStorage.getItem(key) || ""; } catch { /* Reader still works without local storage. */ }
    if (restoredReadingKey.current !== key) {
      const target = saved ? document.getElementById(saved) : null;
      if (saved && !target) return; // The saved chapter may belong to the next generation wave.
      target?.scrollIntoView({ block: "start" });
      restoredReadingKey.current = key;
    }
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries.filter(item => item.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (entry) try { localStorage.setItem(key, entry.target.id); } catch { /* Optional reading position. */ }
    }, { rootMargin: "-15% 0px -65% 0px", threshold: 0 });
    document.querySelectorAll("[data-ic-pdf-section]").forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [deliveryOwner, result?.id, result?.completedParts?.length]);
  useEffect(() => { void refreshAuth({ silent: true }).catch(() => {}); }, []);
  useEffect(() => {
    const resume = () => { if (document.visibilityState !== "hidden" && navigator.onLine !== false) void recoverRef.current(); };
    resume(); window.addEventListener("online", resume); document.addEventListener("visibilitychange", resume);
    return () => { window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", resume); };
  }, [deliveryOwner]);
  const formTouchedRef = useRef(false);
  const seedAppliedRef = useRef(false);

  const { seed: profileSeed, seedVersion, choose: chooseProfile } = useAiProfileSeed();
  // 🔴 심층 리포트는 이 저장 프로필의 출생 정보로만 해금 판정·계산된다(폼의 생년월일은 서버가 쓰지 않는다).
  const reportProfileId = profileSeed?.profileId || "";

  // ── 심층 리포트 상태 ──
  const { ensurePaidAccess, isPaying } = useCoinGate();
  const { unlocked, status: unlockStatus, refetch: refetchUnlocks, markOptimisticallyUnlocked } = useContentUnlock([REPORT_FEATURE_KEY]);
  // 원장을 먼저 읽어 첫 페인트에서 잠금 화면이 번쩍이지 않게 한다(LoveSimulationClient 선례).
  const [ledgerUnlocked, setLedgerUnlocked] = useState(false);
  const [report, setReport] = useState<IslandReport | null>(null);
  const [reportError, setReportError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportViewAll, setReportViewAll] = usePagedViewerMode("islandReportViewerModeV1");
  const reportFetchedRef = useRef(false);
  const reportEpoch = useRef(0);
  const selectedReportProfile = useRef(reportProfileId);
  selectedReportProfile.current = reportProfileId;
  const reportRef = useRef<HTMLElement | null>(null);
  const wantsReportViewRef = useRef(false);
  // PDF 저장 상태 — 이미 결제로 열린 두 결과의 무료 부가 기능이다(가격·결제 문구 금지).
  const [reportExporting, setReportExporting] = useState(false);
  const [reportPdfError, setReportPdfError] = useState("");
  const [consultPdfBusy, setConsultPdfBusy] = useState(false);
  const [consultPdfError, setConsultPdfError] = useState("");

  useEffect(() => { if (hasLedgerUnlock(REPORT_FEATURE_KEY)) setLedgerUnlocked(true); }, []);

  // The archive endpoint itself verifies the original account, profile birth and entitlement.
  const reportUnlocked = Boolean(report) || ledgerUnlocked || unlocked[REPORT_FEATURE_KEY] === true;
  // 🔴 "확인 실패"를 "미구매"로 취급하지 않는다 — 서버 판정이 끝났을 때만 잠금으로 본다.
  const reportConfirmedLocked = unlockStatus === "ready" && !reportUnlocked;

  // 생년 정보 완성도 — 리포트 자동조회 이펙트가 참조하므로 이펙트보다 위에서 계산한다.
  const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(form.birthDate);
  const birthComplete = validBirth && !!form.gender && (form.birthTimeUnknown || /^\d{2}:\d{2}$/.test(form.birthTime));
  const showBirthConfirm = birthComplete && !birthEditing;

  // 사용자가 생년 정보를 직접 만지면 시드 자동반영 중단(빈 값만 채우는 원칙)
  function patchForm(patch: Partial<typeof form>) { formTouchedRef.current = true; setForm((f) => ({ ...f, ...patch })); }

  // 프로필 카드/섬 핸드오프 시드를 폼에 채움. 개별 필드 독립 적용(부분 등록 대응), 사용자 편집값 미덮어씀.
  function applySeedToForm(seed: SeedLike | null, force = false) {
    if (!seed) return;
    if (!force && formTouchedRef.current) return;
    setForm((f) => ({
      ...f,
      name: seed.name ?? f.name,
      gender: (seed.gender === "male" || seed.gender === "female" || seed.gender === "unknown") ? seed.gender as Gender : f.gender,
      birthDate: seed.birthDate ?? f.birthDate,
      birthTimeUnknown: seed.birthTimeUnknown ?? f.birthTimeUnknown,
      birthTime: seed.birthTimeUnknown ? "" : (seed.birthTime ?? f.birthTime),
      calendarType: (seed.calendarType === "lunar" ? "lunar" : "solar"),
      isLeapMonth: seed.calendarType === "lunar" ? (seed.isLeapMonth ?? f.isLeapMonth) : false,
      question: seed.question ? String(seed.question).slice(0, 400) : f.question,
    }));
  }

  // 마운트: 섬에서 넘어온 명반 시드(우선) + ?palace= 진입
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("cdIslandConsultSeed");
      if (raw) {
        sessionStorage.removeItem("cdIslandConsultSeed");
        const handoff = JSON.parse(raw) as SeedLike;
        if (handoff && handoff.birthDate) { applySeedToForm(handoff, true); seedAppliedRef.current = true; }
      }
      const params = new URLSearchParams(window.location.search);
      const q = params.get("palace") || "";
      const found = PALACES.find((p) => p.name === q);
      if (found) { setPalace(found); setPhase("form"); }
      if (params.get("view") === "report") wantsReportViewRef.current = true;
    } catch { /* noop */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 프로필 카드 시드가 늦게 도착해도 사용자 입력 전이면 반영(핸드오프가 이미 있으면 스킵)
  useEffect(() => {
    if (seedAppliedRef.current || !profileSeed) return;
    if (profileSeed.birthDate) seedAppliedRef.current = true;
    applySeedToForm(profileSeed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedVersion, profileSeed]);

  // 해금된 사용자의 리포트 본문을 가져온다. 미해금이면 서버가 402를 주므로 잠금 상태를 그대로 둔다.
  async function loadReport(mode: "check" | "archive" = "check") {
    if (reportLoading || !deliveryOwner) return;
    const active = captureDelivery();
    const epoch = ++reportEpoch.current;
    const current = () => active() && epoch === reportEpoch.current && selectedReportProfile.current === reportProfileId;
    if (!reportProfileId) { setReportError(REPORT_PROFILE_REQUIRED); return; }
    setReportLoading(true);
    setReportError("");
    try {
      const { status, data } = await postJson<{ ok?: boolean; report?: IslandReport; reason?: string; requiresProfile?: boolean; message?: string }>(REPORT_ENDPOINT, {
        profileId: reportProfileId,
        birthDate: form.birthDate,
        birthTime: form.birthTimeUnknown ? "" : form.birthTime,
        birthTimeUnknown: form.birthTimeUnknown,
        gender: form.gender,
        calendarType: form.calendarType,
        isLeapMonth: form.calendarType === "lunar" ? form.isLeapMonth : false,
      }, `${REPORT_FEATURE_KEY}:${Date.now()}`);
      if (!current()) return;
      if (data.ok && data.report) { setReport(data.report); reportFetchedRef.current = true; return; }
      if (status === 402 || data.reason === "PAYMENT_REQUIRED") {
        if (mode === "archive") setReportError("이 프로필의 출생정보로 구매한 리포트가 없어요. 구매할 때 사용한 프로필을 선택해 주세요.");
        return;
      }
      if (status === 401 || data.reason === "LOGIN_REQUIRED") { setReportError(ERROR_TEXT.LOGIN_REQUIRED); return; }
      if (data.requiresProfile) { setReportError(String(data.message || "") || REPORT_PROFILE_REQUIRED); return; }
      if (status === 503 || data.reason === "DB_DEGRADED") { setReportError("연결이 잠시 불안정해요. 잠시 후 다시 시도해 주세요."); return; }
      setReportError("리포트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    } catch {
      if (current()) setReportError("리포트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      if (current()) setReportLoading(false);
    }
  }

  // 해금 상태 + 생년 정보가 갖춰지면 한 번만 자동으로 본문을 채운다.
  useEffect(() => {
    if (!reportUnlocked || !birthComplete || report || reportFetchedRef.current || reportLoading) return;
    void loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportUnlocked, birthComplete, report]);

  // ?view=report 로 들어오면 리포트 섹션으로 데려간다(폼 자동 진입 뒤 한 박자 늦게).
  useEffect(() => {
    if (!wantsReportViewRef.current || phase !== "form" || !reportRef.current) return;
    wantsReportViewRef.current = false;
    reportRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [phase, palace]);

  /* 결제 후 자동 재개(리포트) — 모바일 PortOne 리다이렉트가 unlockReport 의 await 를 죽인 뒤의
     복귀 경로다. 영구 해금이라 원장에도 남지만, 복귀 직후의 해금 조회가 결제 확정보다 먼저 끝나면
     "미해금"으로 굳고, 폼(생년)도 시드가 늦게 오면 비어 있어 자동 조회 이펙트가 안 돈다 —
     결제 직전 값을 서술자로 굳혀 되돌린다. 본문 로드는 그 이펙트가 이어받는다. */
  const buildReportResume = usePaidResume(REPORT_FEATURE_KEY, (args) => {
    const birthDate = String(args.birthDate || "");
    if (!birthDate) return false;
    formTouchedRef.current = true;
    setForm((f) => ({
      ...f,
      birthDate,
      birthTime: String(args.birthTime || ""),
      birthTimeUnknown: args.birthTimeUnknown === true,
      gender: (String(args.gender || "") || f.gender) as Gender,
      calendarType: args.calendarType === "lunar" ? "lunar" : "solar",
      isLeapMonth: args.isLeapMonth === true,
    }));
    const restoredPalace = PALACES.find((p) => p.name === String(args.palaceKey || ""));
    if (restoredPalace) { setPalace(restoredPalace); setPhase("form"); }
    markOptimisticallyUnlocked(REPORT_FEATURE_KEY);
    setLedgerUnlocked(true);
    reportFetchedRef.current = false;
    wantsReportViewRef.current = true;
    void refetchUnlocks({ force: true });
    return true;
  });

  async function unlockReport() {
    if (isPaying || reportLoading) return;
    setReportError("");
    if (!reportProfileId) { setReportError(REPORT_PROFILE_REQUIRED); return; }
    const r = await ensurePaidAccess({
      resume: buildReportResume({
        birthDate: form.birthDate,
        birthTime: form.birthTimeUnknown ? "" : form.birthTime,
        birthTimeUnknown: form.birthTimeUnknown,
        gender: form.gender,
        calendarType: form.calendarType,
        isLeapMonth: form.calendarType === "lunar" ? form.isLeapMonth : false,
        palaceKey: palace ? palace.name : "",
      }),
      featureKey: REPORT_FEATURE_KEY,
      coinPrice: REPORT_COIN_PRICE,
      cost: REPORT_COIN_PRICE,
      amountKRW: REPORT_AMOUNT_KRW,
      reason: REPORT_REASON,
      requestId: `${REPORT_FEATURE_KEY}:${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    });
    if (!r.ok) {
      if (r.code === "AUTH_REQUIRED" || r.code === "LOGIN_REQUIRED") { setReportError(ERROR_TEXT.LOGIN_REQUIRED); return; }
      if (r.code !== "PAYMENT_CANCELLED") setReportError(r.message || "결제를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    // 서버 스냅샷이 반영되기 전까지 낙관적으로 열어 둔다(원장에도 기록되어 새로고침·다른 탭에서 유지).
    markOptimisticallyUnlocked(REPORT_FEATURE_KEY);
    setLedgerUnlocked(true);
    reportFetchedRef.current = false;
    await loadReport();
    void refetchUnlocks({ force: true });
  }

  // 12궁 리포트 PDF — 잠금 필터는 이 버튼의 렌더 조건(reportUnlocked && report)이다.
  // 뷰어가 '한 장씩' 모드면 나머지 장이 display:none 이라 빈 캔버스가 되므로,
  // 뷰어가 이미 가진 expandForExport 로 전부 펼친 뒤(2×rAF+120ms) 장 단위로 캡처한다.
  async function saveReportPdf() {
    if (!report || reportExporting) return;
    setReportPdfError("");
    setReportExporting(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      await sleep(120);
      const today = new Date().toISOString().slice(0, 10);
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await exportResultPdf({
        captureTargets: [".ic-report--open [data-ic-report-pdf-page]"],
        fileName: `운명의섬-12궁-심층리포트-${today}.pdf`,
        backgroundColor: "#211a47",
        cover: {
          title: "12궁 전체 심층 리포트",
          subtitle: [report.biome?.label, report.season].filter(Boolean).join(" · "),
          name: form.name.trim() || undefined,
          date: today,
        },
      });
    } catch {
      setReportPdfError("PDF 저장에 실패했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setReportExporting(false);
    }
  }

  // 궁 상담 PDF — 캡처 대상은 본문 섹션(.ic-sec)뿐이다. 히어로 이미지는 마커를 안 붙여
  // 캡처에서 빠지고, 궁 이름·대운은 표지 페이지가 대신 싣는다. 접힌 영역이 없어 펼치기가 필요 없다.
  async function saveConsultPdf() {
    if (!result || consultPdfBusy) return;
    setConsultPdfError("");
    setConsultPdfBusy(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const { exportResultPdf } = await import("@/lib/pdf/export-result-pdf");
      await exportResultPdf({
        captureTargets: [".ic-result [data-ic-pdf-section]"],
        fileName: `운명의섬-${result.palaceKey}-심층상담-${today}.pdf`,
        backgroundColor: "#211a47",
        cover: {
          title: `${result.palaceKey} · ${result.palaceTitle}`,
          subtitle: toText(result.result?.meta?.daeun) || PALACES.find((p) => p.name === result.palaceKey)?.theme || "",
          name: form.name.trim() || undefined,
          date: today,
        },
      });
    } catch {
      setConsultPdfError("PDF 저장에 실패했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setConsultPdfBusy(false);
    }
  }

  function pickPalace(p: Palace) { setPalace(p); setError(""); setPhase("form"); }

  function currentOwner() {
    const user = getAuthState().user;
    return String(user?.id || user?.userId || user?._id || user?.uid || "");
  }
  function displayDelivery(data: ApiResult) {
    if (!data.consultation) return;
    setResult(data.consultation);
    setPalace(PALACES.find(p => p.name === data.consultation?.palaceKey) || null);
    setPhase("ready");
    setNotice(data.consultation.status === "completed" ? "" : `상담 ${data.consultation.completedParts?.length || 0}/${data.consultation.totalParts || 0} 부분을 저장했어요.`);
  }
  async function generate(idempotencyKey: string, payload: Record<string, unknown>, extra: Record<string, unknown>) {
    const active = captureDelivery();
    const owner = currentOwner();
    setPendingConsult(true); setPhase(previous => previous === "ready" ? "ready" : "reading"); setError("");
    releasePaidFeatureGate(idempotencyKey);
    setNotice("궁의 별을 읽고 있어요… 완료된 부분부터 보여 드릴게요.");
    const complete = await runIslandDelivery({ idempotencyKey, payload, extra }, {
      post: (body: Record<string, unknown>) => postJson<ApiResult>(GENERATE, body, idempotencyKey),
      persist: (record: unknown) => { if (active()) writeIslandDelivery(owner, record, localStorage); },
      display: displayDelivery, active,
      visible: () => document.visibilityState !== "hidden" && navigator.onLine !== false,
      wait: sleep,
    });
    if (!active()) return false;
    if (complete) { clearIslandDelivery(owner, localStorage); setPendingConsult(false); return true; }
    setNotice("저장된 부분은 보존했어요. 같은 상담을 이어서 생성할 수 있어요.");
    return false;
  }
  async function recoverConsult() {
    const owner = currentOwner();
    if (!owner || busyRef.current) return;
    const active = captureDelivery();
    busyRef.current = true;
    try {
      let record = readIslandDelivery(owner, localStorage);
      const explicitId = new URLSearchParams(window.location.search).get("sessionId");
      const id = explicitId || record?.payload?.resumeSessionId;
      const response = await authFetch(id ? `${RESULT}?id=${encodeURIComponent(id)}` : `${RESULT}?pending=1`, { method: "GET" }, { retryOn401: false });
      const data = await response.json() as ApiResult;
      if (!active()) return;
      if (!response.ok) throw new Error(mapError(data, response.status));
      displayDelivery(data);
      if (data.consultation?.status === "completed") {
        if (record?.payload?.resumeSessionId === data.consultation.id) clearIslandDelivery(owner, localStorage);
        setPendingConsult(false); return;
      }
      if (data.resumeBody) {
        record = { idempotencyKey: String(data.resumeBody.idempotencyKey), payload: data.resumeBody, extra: record?.extra || {} };
        writeIslandDelivery(owner, record, localStorage);
      }
      // 생성 종료(410) 뒤 멈춘 옛 기록: 저장된 글은 위에 보여 주고, 남은 부분은 고객지원 안내로 닫는다.
      if (data.legacyDelivery?.supportRequired) {
        setPendingConsult(true); setError(""); setNotice(data.legacyDelivery.message || ""); return;
      }
      if (!record) return;
      setPendingConsult(true);
      if (data.retryable === false) { setError("상담 내역 확인이 필요해요. 저장된 부분은 아래에서 읽을 수 있어요."); return; }
      setNotice("새 AI 생성은 종료되었어요. 저장된 내용은 그대로 읽을 수 있어요. 미완료 구매는 고객지원에 문의해 주세요.");
    } catch (err) {
      if (active()) { setError(err instanceof Error ? err.message : "상담을 다시 불러오지 못했어요."); setNotice(""); }
    } finally { if (active()) busyRef.current = false; }
  }
  recoverRef.current = recoverConsult;

  /* 결제 후 자동 재개(심층 상담) — 결제창 뒤의 generate 가 리다이렉트로 죽는 자리다.
     🔴 여기는 서버에 결제 증빙을 다시 실어야 하는 유형이다(없으면 402) — 인페이지 경로의
     extractPayment(gate) 자리에 재개 증빙(grant.payload)을 그대로 끼운다.
     🔴 게이트를 다시 타는 startConsult 가 아니라 코어(generate)를 부른다. */
  const buildConsultResume = usePaidResume(FEATURE_KEY, async (args, grant) => {
    const payload = unpackPaidResumeArg<Record<string, unknown>>(args.payload);
    const idempotencyKey = String(args.idempotencyKey || grant?.requestId || grant?.merchantUid || "");
    if (!payload || !idempotencyKey || busyRef.current) return false;
    const restoredPalace = PALACES.find((p) => p.name === String(args.palaceKey || ""));
    if (restoredPalace) { setPalace(restoredPalace); setPhase("form"); }
    const active = captureDelivery();
    busyRef.current = true;
    try {
      const completed = await generate(
        idempotencyKey,
        payload,
        extractPayment({ payload: grant?.payload || null, transactionId: grant?.merchantUid || "" }, idempotencyKey),
      );
      return completed;
    } catch (err) {
      if (!active()) return false;
      setError(err instanceof Error ? err.message : ERROR_TEXT.SERVER_ERROR);
      setNotice("");
      setPhase(previous => previous === "ready" ? "ready" : "reading");
      return false;
    } finally {
      if (active()) busyRef.current = false;
    }
  });

  async function startConsult(e: FormEvent) {
    e.preventDefault();
    if (busyRef.current || !palace) return;
    const active = captureDelivery();
    setError("");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)) { setError("생년월일을 확인해 주세요."); return; }
    if (!form.gender) { setError("성별을 선택해 주세요."); return; }
    if (!form.birthTimeUnknown && !/^\d{2}:\d{2}$/.test(form.birthTime)) { setError("출생시간을 입력하거나 ‘모름’을 선택해 주세요."); return; }
    busyRef.current = true;
    const idempotencyKey = createRequestId();
    const birthInfo = {
      name: form.name.trim(), gender: form.gender, birthDate: form.birthDate,
      birthTime: form.birthTimeUnknown ? "" : form.birthTime, birthTimeUnknown: form.birthTimeUnknown,
      calendarType: form.calendarType, isLeapMonth: form.calendarType === "lunar" ? form.isLeapMonth : false,
    };
    const payload: Record<string, unknown> = {
      palaceKey: palace.name, serviceType: FEATURE_KEY, ...birthInfo, birthInfo,
      userQuestion: form.question.trim(), question: form.question.trim(), locale: "ko", requestId: idempotencyKey, idempotencyKey,
    };
    let gateStarted = false;
    try {
      setPhase("checking");
      setNotice("이용권을 확인하는 중이에요…");
      beginPaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: "이용권 확인", reason: FEATURE_REASON, paymentMode: "MEMBERSHIP_PASS" });
      // 이용권 판정(unlock-status)을 아래 prepare 왕복과 겹쳐 돌린다 — 결제 게이트가 같은 키로 재사용해 직렬 왕복이 1회 준다.
      void primePaymentEligibility(buildBillingGateInput({}, idempotencyKey));
      gateStarted = true;
      holdPaidFeatureGateOpen({ requestId: idempotencyKey, maxMs: 8000 });
      const { status, data } = await runAccessCheckWithTransientRetry(
        () => postJson<ApiResult>(PREPARE, payload, idempotencyKey),
        { onRetry: () => setNotice("연결이 잠시 불안정해요. 이용권을 다시 확인하는 중이에요.") },
      );
      if (!active()) return;
      if (data.ok) {
        completePaidFeatureGateCheck({ featureKey: FEATURE_KEY, requestId: idempotencyKey, title: "이용권 확인 완료", reason: FEATURE_REASON, paymentMode: "MEMBERSHIP_PASS", message: "확인이 끝났어요. 궁의 별을 읽어 드릴게요." });
        await generate(idempotencyKey, payload, { accessToken: data.accessToken, accessType: data.accessType });
        return;
      }
      if (data.reason === "LOGIN_REQUIRED" || status === 401) throw new Error(ERROR_TEXT.LOGIN_REQUIRED);
      if (data.reason === "INVALID_INPUT") throw new Error(mapError(data, status));
      const degraded = isRetriableResultPollFailure(status, data);
      if (!degraded && data.reason !== "PAYMENT_REQUIRED") throw new Error(mapError(data, status));
      setPhase("payment");
      setNotice("결제창을 확인해 주세요");
      const gate = await runBillingCoinGate({
        ...buildBillingGateInput(asRecord((data as { paymentPayload?: unknown }).paymentPayload), idempotencyKey),
        // 결제 직전 화면 상태를 굳힌다 — 리다이렉트 복귀 문서에는 payload 도 idempotencyKey 도 없다.
        resume: buildConsultResume({
          payload: packPaidResumeArg(payload),
          idempotencyKey,
          palaceKey: palace.name,
        }),
      });
      if (!active()) return;
      if (!isPaymentGranted(gate)) {
        const code = String((gate as { error?: { code?: string } }).error?.code || "").toUpperCase();
        if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(ERROR_TEXT.LOGIN_REQUIRED);
        if (code === "PAYMENT_CANCELLED") throw new Error(ERROR_TEXT.PAYMENT_CANCELLED);
        throw new Error((gate as { error?: { message?: string } }).error?.message || ERROR_TEXT.PAYMENT_VERIFY_FAILED);
      }
      await generate(idempotencyKey, payload, extractPayment(gate, idempotencyKey));
    } catch (err) {
      if (!active()) return;
      if (gateStarted) releasePaidFeatureGate(idempotencyKey);
      setError(err instanceof Error ? err.message : ERROR_TEXT.SERVER_ERROR);
      setNotice("");
      setPhase(previous => previous === "ready" ? "ready" : "form");
    } finally {
      if (active()) busyRef.current = false;
    }
  }

  function reportPages(current: Palace): ResultViewerPage[] {
    if (!report) return [];
    // 용어와 명반 골격을 먼저 알려 주는 안내 장(__intro)이 있으면 맨 앞에 둔다.
    const intro = report.palaces?.__intro;
    const introPage: ResultViewerPage[] = intro
      ? [{
        id: "__intro",
        label: intro.title,
        content: (
          <div data-moon-page className="ic-rpt-page" data-ic-report-pdf-page>
            <h3 className="ic-rpt-page__title"><span className="ic-rpt-page__mark" aria-hidden="true">✦</span> {intro.title}</h3>
            <p className="ic-rpt-page__meta">{intro.focus}</p>
            {intro.sections.map((sec) => (
              <section key={sec.key} className="ic-rpt-sec">
                <h4>{sec.title}</h4>
                <AiResultProse value={sec.body} />
              </section>
            ))}
          </div>
        ),
      }]
      : [];
    // 고른 궁을 맨 앞에 둔다 — 사용자가 그 궁을 보러 들어왔기 때문.
    const order = [current.name, ...PALACES.map((p) => p.name).filter((n) => n !== current.name)];
    return introPage.concat(order.flatMap((name) => {
      const entry = report.palaces?.[name];
      if (!entry) return [];
      const meta = PALACES.find((p) => p.name === name);
      return [{
        id: name,
        label: `${name} · ${entry.title}`,
        content: (
          <div data-moon-page className="ic-rpt-page" data-ic-report-pdf-page>
            <h3 className="ic-rpt-page__title">{meta ? <PalaceBadge palace={meta} size="small" /> : <span className="ic-rpt-page__mark" aria-hidden="true">✦</span>} {name} · {entry.title}</h3>
            <p className="ic-rpt-page__meta">{entry.tierLabel} · {entry.focus}</p>
            {entry.sections.map((sec) => (
              <section key={sec.key} className="ic-rpt-sec">
                <h4>{sec.title}</h4>
                <AiResultProse value={sec.body} />
              </section>
            ))}
          </div>
        ),
      }];
    }));
  }

  function renderReportSection(current: Palace) {
    if (reportUnlocked && report) {
      return (
        <section className="ic-report ic-report--open" ref={reportRef} data-moon-theme="night" data-moon-reader={reportExporting ? undefined : "island"} aria-label={copy.reportOpenAria}>
          <div className="ic-report__visual"><Image src={CONSULT_REPORT_COVER} alt={copy.reportCoverAlt} width={720} height={960} loading="lazy" /></div>
          <div className="ic-report__head">
            <span className="ic-report__tag">열람 중</span>
            <h2 data-moon-title className="ic-report__title">12궁 전체 심층 리포트</h2>
            <p className="ic-report__lead">{report.biome?.label ? `${report.biome.label} · ` : ""}열두 궁을 명반에서 정밀 판독한 결과예요.</p>
          </div>
          {!reportExporting && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
          <PagedResultViewer
            pages={reportPages(current)}
            deckLabel="12궁 전체 심층 리포트"
            viewAll={reportViewAll}
            onViewAllChange={setReportViewAll}
            expandForExport={reportExporting}
          />
          <div className="ic-report__actions">
            <button type="button" className="ic-back-btn" onClick={saveReportPdf} disabled={reportExporting}>
              {reportExporting ? "PDF 만드는 중…" : "📄 PDF로 소장하기"}
            </button>
          </div>
          {reportPdfError && <p className="ic-err" role="alert">{reportPdfError}</p>}
        </section>
      );
    }

    return (
      <section className="ic-report" ref={reportRef} aria-label={copy.reportInfoAria}>
        <div className="ic-report__visual"><Image src={CONSULT_REPORT_COVER} alt={copy.reportCoverAlt} width={720} height={960} loading="lazy" /></div>
        <div className="ic-report__head">
          <span className="ic-report__tag">1회 해금</span>
          <h2 className="ic-report__title">12궁 전체 심층 리포트</h2>
          <p className="ic-report__lead">명궁부터 전택궁까지 <strong>열두 자리를 한 번에</strong> 정밀 판독합니다.</p>
        </div>
        <ul className="ic-report__list">
          <li>궁마다 3~4개 섹션 — 본질 · 강점 · 그림자 · 올해의 과제처럼 자리마다 다른 축</li>
          <li>주성과 밝기, 사화, 살성, 이웃 궁의 공명, 대운 구간을 종합한 판독</li>
          <li>한 번 열면 계속 볼 수 있어요 — 다시 결제하지 않습니다</li>
        </ul>
        {reportError && <p className="ic-err" role="alert">{reportError}</p>}
        {!birthComplete && <p className="ic-report__hint">아래에서 생년 정보를 먼저 확인해 주세요.</p>}
        <button
          type="button"
          className="ic-primary"
          onClick={unlockReport}
          disabled={isPaying || reportLoading || !birthComplete || (!reportConfirmedLocked && unlockStatus === "loading")}
        >
          {reportLoading ? "리포트를 여는 중…" : isPaying ? "결제 확인 중…" : `🗺️ 심층 리포트 열기 · ${REPORT_AMOUNT_KRW.toLocaleString("ko-KR")}원`}
        </button>
        <p className="ic-note">이용권이 있으면 결제 없이 바로 열려요.</p>
      </section>
    );
  }

  if (!result) return (
    <main className="ic-root"><style>{CSS}</style><section className="ic-report">
      <h1>운명의 섬이 무료 탐험으로 바뀌었어요</h1>
      <p>캐릭터와 열두 궁을 여행하며 성향과 시기별 이야기를 바로 읽어보세요. 새 AI 상담과 리포트 구매는 종료되었어요.</p>
      <a className="ic-back-btn" href="/destiny-island.html">무료로 섬 탐험하기</a>
      <a className="ic-back-btn" href="/records/">기존 구매 기록 보기</a>
      {error && <p role="alert">{error}</p>}
      {deliveryOwner ? <section aria-label="구매한 12궁 리포트">
        <SavedBirthProfilePicker label="구매 당시의 프로필" disabled={reportLoading || reportExporting} onSelect={seed => {
          reportEpoch.current++; setReport(null); setReportError(""); setReportLoading(false); reportFetchedRef.current=false;
          chooseProfile(seed); applySeedToForm(seed, true);
        }}/>
        {report ? renderReportSection(palace || PALACES[0]) : <button type="button" className="ic-back-btn" disabled={!reportProfileId || reportLoading} onClick={()=>void loadReport("archive")}>
          {reportLoading ? "구매 권한 확인 중" : "구매한 12궁 리포트 다시 열기"}</button>}
        {reportError && <p role="alert">{reportError}</p>}
      </section> : <a className="ic-back-btn" href="/login/?next=%2Fisland-consult%2F%3Fview%3Dreport">구매한 웹 계정으로 로그인</a>}
    </section></main>
  );

  return (
    <div className="ic-root">
      <style>{CSS}</style>
      <div className="ic-topbar"><a className="ic-topbar__back" href="/destiny-island" aria-label={copy.backToMapAria}>← 운명의 섬</a></div>
      <header className="ic-head">
        <div className="ic-hero-art" aria-hidden="true">
          <Image src={CONSULT_HERO} alt="" fill priority sizes="(max-width: 720px) 100vw, 1040px" />
        </div>
        <div className="ic-head__content">
          <p className="ic-eyebrow">紫微斗數 · 운명의 섬</p>
          <h1 className="ic-title">기존 12궁 상담 다시 보기</h1>
          <p className="ic-sub">과거에 저장된 상담을 그대로 읽는 화면이에요. 새로운 이야기는 무료 섬에서 만나보세요.</p>
          <div className="ic-guides" aria-label={copy.guidesAria}><span><span className="ic-guide__avatar"><Image src={YEON_AV} alt="" width={30} height={30} unoptimized /></span><b>연이</b> 마음의 결을 살펴요</span><span><span className="ic-guide__avatar ic-guide__avatar--neo"><Image src={NEO_AV} alt="" width={30} height={30} unoptimized /></span><b>네오</b> 다음 수를 짚어요</span></div>
        </div>
      </header>

      {pendingConsult && <div className="ic-result" role="status">
        <p>{notice || "생성 중인 상담을 보존하고 있어요."}</p>
        {error && <p className="ic-err" role="alert">{error}</p>}
        <button type="button" className="ic-back-btn" onClick={() => void recoverConsult()}>저장된 내용 새로 확인</button>
      </div>}
      {phase === "hub" && (
        <ul className="ic-grid" aria-label={copy.palaceGridAria}>
          {PALACES.map((p) => (
            <li key={p.name}>
              <button type="button" className="ic-card" onClick={() => pickPalace(p)} aria-label={copy.palaceCardAria(p.name, p.title)}>
                <PalaceBadge palace={p} />
                <span className="ic-card__name">{p.name}</span>
                <span className="ic-card__title">{p.title}</span>
                <span className="ic-card__theme">{p.theme}</span>
                <span className="ic-card__cta" aria-hidden="true">상담 →</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {phase === "form" && palace && !pendingConsult && (
        <div className="ic-stack">
          <div className="ic-picked"><PalaceBadge palace={palace} size="small" /> <strong>{palace.name}</strong> · {palace.title} <button type="button" className="ic-change" onClick={() => { setPhase("hub"); setPalace(null); }}>다른 궁</button></div>

          {!report && getCurrentLoadingLocale() === "ko" && <div data-crafted-island-report style={{width:"100%",maxWidth:540,margin:"0 auto"}}><CraftedProductDisclosure featureKey={REPORT_FEATURE_KEY} /></div>}
          {renderReportSection(palace)}

          {getCurrentLoadingLocale() === "ko" && <div data-crafted-island-consult style={{width:"100%",maxWidth:540,margin:"0 auto"}}><CraftedProductDisclosure featureKey={FEATURE_KEY} /></div>}
          <ExpertValueCards theme="island" points={[{ title: "궁의 주제", description: "12궁 중 지금 질문이 머무는 삶의 영역을 먼저 고릅니다." }, { title: "별과 사화", description: "해당 궁의 별 배치와 움직임을 현재 고민에 맞춰 풀어냅니다." }, { title: "다음 전략", description: "연이의 마음 읽기와 네오의 현실 조언을 한 상담으로 정리합니다." }]} />
          <form data-moonlit-form="" id="island-consultation-form" className="ic-form" onSubmit={startConsult}>
          <div className="ic-lead">
            <span className="ic-lead__tag">심층 상담</span>
            <p className="ic-lead__desc"><strong>{palace.name} 하나</strong>를 지금 고민에 맞춰 연이·네오가 새로 읽어 드려요.</p>
          </div>
          <SavedBirthProfilePicker disabled={reportLoading || reportExporting} onSelect={next=>{setReport(null);setReportError("");reportFetchedRef.current=false;formTouchedRef.current=true;chooseProfile(next);applySeedToForm(next,true);setBirthEditing(true);}} />
          {showBirthConfirm ? (
            <div className="ic-confirm">
              <div className="ic-confirm__head">
                <span className="ic-confirm__badge">✓ 내 프로필 명반</span>
                <button type="button" className="ic-change" onClick={() => setBirthEditing(true)}>정보 변경</button>
              </div>
              <dl className="ic-confirm__dl">
                <div><dt>생년월일</dt><dd>{calLabel(form)} {form.birthDate.replace(/-/g, ".")}</dd></div>
                <div><dt>태어난 시각</dt><dd>{form.birthTimeUnknown ? "모름 (정오 기준)" : (form.birthTime || "—")}</dd></div>
                <div><dt>성별</dt><dd>{form.gender === "male" ? "남성" : form.gender === "female" ? "여성" : "—"}</dd></div>
              </dl>
              <p className="ic-confirm__note">프로필 카드에서 자동으로 불러왔어요. 이대로 상담을 시작할 수 있어요.</p>
            </div>
          ) : (
            <>
              <label className="ic-field"><span>생년월일</span><input {...birthDateTextInputProps(form.birthDate, (nextBirthDate) => patchForm({ birthDate: nextBirthDate }))} required /></label>
              <label className="ic-field"><span>태어난 시간</span><BirthTimeInput  value={form.birthTime} disabled={form.birthTimeUnknown} onChange={(e) => patchForm({ birthTime: e.target.value })} /></label>
              <label className="ic-check"><input type="checkbox" checked={form.birthTimeUnknown} onChange={(e) => patchForm({ birthTimeUnknown: e.target.checked })} /> 태어난 시간을 몰라요 (정오 기준)</label>
              <div className="ic-segrow">
                <div className="ic-seg" role="group" aria-label={copy.genderGroupAria}>
                  <button type="button" className={form.gender === "female" ? "on" : ""} onClick={() => patchForm({ gender: "female" })}>여성</button>
                  <button type="button" className={form.gender === "male" ? "on" : ""} onClick={() => patchForm({ gender: "male" })}>남성</button>
                </div>
                <div className="ic-seg" role="group" aria-label={copy.calendarGroupAria}>
                  <button type="button" className={form.calendarType === "solar" ? "on" : ""} onClick={() => patchForm({ calendarType: "solar" })}>양력</button>
                  <button type="button" className={form.calendarType === "lunar" ? "on" : ""} onClick={() => patchForm({ calendarType: "lunar" })}>음력</button>
                </div>
              </div>
              {form.calendarType === "lunar" && (
                <label className="ic-check"><input type="checkbox" checked={form.isLeapMonth} onChange={(e) => patchForm({ isLeapMonth: e.target.checked })} /> 윤달이에요</label>
              )}
              {birthComplete && <button type="button" className="ic-change ic-change--done" onClick={() => setBirthEditing(false)}>✓ 이 정보로 확인</button>}
            </>
          )}
          {GUARDIANS[palace.name] && (
            <div className="ic-guardian">
              <img className="ic-guardian__portrait" src={`${ISLAND_ASSET_ROOT}/guardians/${GUARDIANS[palace.name].slug}-v1.webp`} alt="" width={64} height={64} loading="lazy" decoding="async" />
              <div className="ic-guardian__body">
                <p className="ic-guardian__name">{GUARDIANS[palace.name].name} <span>· {palace.name} 수호자</span></p>
                <p className="ic-guardian__hint">이렇게 물어봐도 좋아요</p>
                <div className="ic-guardian__qs">
                  {GUARDIANS[palace.name].questions.map((q) => (
                    <button type="button" key={q} className={form.question === q ? "on" : ""} aria-pressed={form.question === q} onClick={() => patchForm({ question: q })}>{q}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <label className="ic-field"><span>이 궁에 묻고 싶은 것 (선택)</span><textarea value={form.question} maxLength={400} rows={2} placeholder={`${palace.name}과 관련해 지금 가장 궁금한 점을 적어주세요`} onChange={(e) => setForm({ ...form, question: e.target.value })} /></label>
          {error && <p className="ic-err" role="alert">{error}</p>}
          <button type="submit" className="ic-primary" disabled={isPaying}>🔮 {palace.name} 심층 상담 시작 · {FEATURE_AMOUNT_KRW.toLocaleString("ko-KR")}원</button>
          <p className="ic-note">이용권·월정석이 있으면 자동으로 먼저 적용돼요. 생성에 실패하면 자동 환불됩니다.</p>
          </form>
          <ExpertStickyCta theme="island" targetId="island-consultation-form" label="별도 한 궁 AI 상담" price={<PriceBadge featureKey={FEATURE_KEY} prefix="상담 이용 가격 " />} />
        </div>
      )}

      {(phase === "checking" || phase === "payment" || phase === "reading") && (
        <div className="ic-loading">
          <div className="ic-loading__art"><Image src={CONSULT_READING} alt={copy.loadingArtAlt} width={720} height={720} loading="lazy" /></div>
          <div className="ic-orb" aria-hidden="true" />
          <p>{notice || "준비하고 있어요…"}</p>
        </div>
      )}

      {phase === "ready" && result && (
        <article className="ic-result" data-moon-theme="night" data-moon-reader={consultPdfBusy ? undefined : "island"} data-delivery-status={result.status || "completed"}>
          <div className="ic-result__hero"><Image src={CONSULT_READING} alt={copy.resultHeroAlt} width={720} height={720} loading="lazy" /></div>
          <div className="ic-result__heading"><PalaceBadge palace={PALACES.find((p) => p.name === result.palaceKey) || PALACES[0]} size="result" /><div><p className="ic-result__eyebrow">당신의 궁이 보내온 편지</p><h2 data-moon-title className="ic-result__title">{result.palaceKey} · {result.palaceTitle}</h2></div></div>
          {result.result?.meta?.daeun ? <p className="ic-result__meta">{toText(result.result.meta.daeun)}</p> : null}
          {!consultPdfBusy && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
          <nav aria-label="상담 목차">{(result.sectionKeys || []).map(key => <a className="ic-back-btn" key={key} href={`#island-section-${key}`}>{result.result?.sections?.[key]?.title || key}</a>)}</nav>
          {(result.sectionKeys || []).map((key) => {
            const sec = result.result?.sections?.[key];
            if (!sec || !sec.body) return null;
            return (
              <section key={key} id={`island-section-${key}`} className="ic-sec" data-ic-pdf-section data-moon-page>
                <h3 data-moon-title>{sec.title || key}</h3>
                {String(sec.body).split(/\n{2,}|\n/).filter(Boolean).map((para, i) => <p data-moon-text key={i}>{para}</p>)}
              </section>
            );
          })}
          <div className="ic-result__foot">
            <button type="button" className="ic-back-btn" onClick={saveConsultPdf} disabled={consultPdfBusy || pendingConsult}>{consultPdfBusy ? "PDF 만드는 중…" : "📄 PDF로 소장하기"}</button>
            <button type="button" className="ic-back-btn" disabled={pendingConsult} onClick={() => { setResult(null); setPhase("hub"); setPalace(null); }}>무료 섬 탐험으로</button>
            <a className="ic-back" href="/ziwei-ai/" onClick={() => rememberZiweiAiPreset(result.palaceKey, form.question)}>명반 전체로 더 묻기 · 심층 상담</a>
            <a className="ic-back" href="/destiny-island">← 운명의 섬으로</a>
          </div>
          {result.status === "completed" && <ReviewRewardBanner afterResult reviewProductId="destiny-island"/>}
          {consultPdfError && <p className="ic-err" role="alert">{consultPdfError}</p>}
        </article>
      )}

      {phase !== "ready" && (
        <footer className="ic-foot"><a className="ic-back" href="/destiny-island">← 운명의 섬으로 돌아가기</a></footer>
      )}
    </div>
  );
}

const CSS = `
/* dvh: 100vh 는 주소창/시스템 바 높이를 빼지 않아 앱(edge-to-edge)에서 화면보다 커진다.
   하단 패딩은 전역 네비(.cd-mnav)까지 감안한다 — --cd-mnav-offset 은 safe-area 를 이미
   포함하고 네비가 없는 뷰포트에서는 0 이라 데스크톱 여백은 종전과 같다. */
.ic-root{min-height:100dvh;padding:calc(24px + env(safe-area-inset-top)) 16px calc(32px + var(--cd-mnav-offset, env(safe-area-inset-bottom)));color:#241f47;
  font-family:'CodeDestinyBody','Pretendard','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif;
  background:radial-gradient(130% 100% at 50% 0%,#cbd0f5 0%,#b9b3ea 42%,#a99fdd 100%)}
.ic-head{max-width:760px;margin:0 auto 20px;text-align:center}
.ic-avatars{display:flex;justify-content:center;margin-bottom:12px}
.ic-av{width:72px;height:72px;border-radius:50%;overflow:hidden;border:2px solid rgba(255,255,255,.75);box-shadow:0 8px 26px rgba(60,40,110,.28);background:#efeaff}
.ic-av--yeon{margin-right:-14px;z-index:2}
.ic-av--neo{border-color:rgba(232,213,163,.9)}
.ic-av :global(img){width:100%;height:100%;object-fit:cover;object-position:50% 18%}
.ic-eyebrow{font-size:.82rem;letter-spacing:.14em;font-weight:700;color:#6a4fb0}
.ic-title{font-family:'CodeDestinyDisplay','Mulmaru','Nanum Myeongjo',serif;font-size:clamp(1.8rem,6vw,2.5rem);font-weight:800;margin:4px 0 8px;color:#2a1f5e;text-shadow:0 2px 14px rgba(255,255,255,.5)}
.ic-sub{max-width:44ch;margin:0 auto;font-size:.96rem;line-height:1.75;color:#3d356e;word-break:keep-all}
.ic-grid{max-width:920px;margin:0 auto;list-style:none;padding:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.ic-card{display:flex;flex-direction:column;align-items:center;gap:3px;width:100%;min-height:150px;padding:18px 12px 14px;border-radius:20px;border:1px solid rgba(255,255,255,.7);cursor:pointer;text-align:center;
  background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(255,255,255,.62));-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  box-shadow:0 10px 26px rgba(70,48,130,.16),inset 0 1px 0 rgba(255,255,255,.9);transition:transform .18s cubic-bezier(.16,1,.3,1),box-shadow .2s,border-color .2s}
.ic-card:hover,.ic-card:focus-visible{transform:translateY(-4px);border-color:#b79cf0;outline:none;box-shadow:0 18px 40px rgba(70,48,130,.26),0 0 0 3px rgba(183,156,240,.35)}
.ic-card__icon{font-size:2rem;filter:drop-shadow(0 3px 6px rgba(90,60,150,.28))}
.ic-card__name{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-weight:800;font-size:1.06rem;color:#2a1f5e;margin-top:6px}
.ic-card__title{font-size:.82rem;color:#6a4fb0;font-weight:700}
.ic-card__theme{font-size:.78rem;color:#5c5488;line-height:1.5;margin-top:2px}
.ic-card__cta{margin-top:auto;font-size:.8rem;font-weight:800;color:#8a5fd0}
.ic-form{max-width:440px;margin:0 auto;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  border:1px solid rgba(255,255,255,.7);border-radius:22px;padding:20px;box-shadow:0 16px 40px rgba(70,48,130,.2)}
.ic-picked{font-weight:700;color:#2a1f5e;margin-bottom:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
/* ── 3단 스택: 궁 헤더 → 12궁 리포트 → 궁 상담 폼 ── */
.ic-stack{max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.ic-stack .ic-picked{max-width:440px;width:100%;margin:0 auto}
.ic-stack .ic-form{width:100%}
/* 두 유료 상품이 나란히 서므로, 각 카드가 자기 범위를 먼저 말한다(넓게 vs 깊게). */
.ic-lead{margin-bottom:14px}
.ic-lead__tag{display:inline-block;font-size:.72rem;font-weight:800;letter-spacing:.06em;color:#6a4fb0;
  background:rgba(138,95,208,.14);border-radius:999px;padding:4px 11px}
.ic-lead__desc{margin:7px 0 0;font-size:.88rem;line-height:1.7;color:#5c5488;word-break:keep-all}
.ic-lead__desc strong{color:#2a1f5e}
.ic-report{max-width:440px;width:100%;margin:0 auto;background:rgba(255,255,255,.72);
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  border:1px solid rgba(255,255,255,.7);border-radius:22px;padding:20px;box-shadow:0 16px 40px rgba(70,48,130,.2)}
.ic-report--open{max-width:680px}
.ic-report__head{margin-bottom:12px}
.ic-report__tag{display:inline-block;font-size:.72rem;font-weight:800;letter-spacing:.06em;color:#6a4fb0;
  background:rgba(138,95,208,.14);border-radius:999px;padding:4px 11px}
.ic-report__title{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-size:1.22rem;color:#2a1f5e;margin:8px 0 4px}
.ic-report__lead{font-size:.9rem;line-height:1.7;color:#5c5488;word-break:keep-all;margin:0}
.ic-report__lead strong{color:#2a1f5e}
.ic-report__list{list-style:none;padding:0;margin:14px 0;display:flex;flex-direction:column;gap:8px}
.ic-report__list li{position:relative;padding-left:15px;font-size:.88rem;line-height:1.7;color:#332b5e;word-break:keep-all}
.ic-report__list li::before{content:"";position:absolute;left:0;top:.66em;width:5px;height:5px;border-radius:50%;background:#8a5fd0}
.ic-report__hint{font-size:.82rem;color:#6a4fb0;margin:0 0 10px;line-height:1.6}
.ic-primary:disabled{opacity:.55;cursor:not-allowed;box-shadow:none}
/* 해금 본문 — PagedResultViewer는 currentColor 기반이라 부모 색만 정해주면 된다. */
.ic-report--open{color:#332b5e}
.ic-rpt-page__title{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-size:1.12rem;color:#2a1f5e;margin:0 0 3px}
.ic-rpt-page__meta{font-size:.82rem;color:#6a4fb0;margin:0 0 14px}
.ic-rpt-sec{margin-bottom:16px}
.ic-rpt-sec h4{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-size:1rem;color:#7a4fc0;margin:0 0 5px}
.ic-rpt-sec p{font-size:.94rem;line-height:1.85;color:#332b5e;word-break:keep-all}
.ic-change{margin-left:auto;font-size:.78rem;color:#6a4fb0;background:none;border:1px solid rgba(106,79,176,.35);border-radius:999px;padding:5px 12px;cursor:pointer;min-height:44px}
.ic-field{display:block;margin-bottom:12px}
.ic-field>span{display:block;font-size:.82rem;font-weight:700;color:#5c5488;margin-bottom:5px}
.ic-field input,.ic-field textarea{width:100%;min-height:46px;padding:10px 12px;border-radius:12px;border:1px solid rgba(106,79,176,.28);background:#fff;color:#241f47;font:inherit;resize:vertical}
.ic-field input:focus,.ic-field textarea:focus{outline:2px solid #b79cf0;outline-offset:1px}
.ic-check{display:flex;align-items:center;gap:8px;font-size:.86rem;color:#5c5488;min-height:44px;margin-bottom:8px}
.ic-check input{width:18px;height:18px;accent-color:#8a5fd0}
.ic-segrow{display:flex;gap:10px;margin-bottom:12px}
.ic-seg{flex:1;display:flex;gap:6px}
.ic-seg button{flex:1;min-height:44px;border-radius:12px;border:1px solid rgba(106,79,176,.28);background:#fff;color:#5c5488;font-weight:700;cursor:pointer}
.ic-seg button.on{background:rgba(138,95,208,.16);color:#2a1f5e;border-color:#b79cf0}
.ic-err{color:#c2410c;font-size:.86rem;margin:4px 0 8px}
.ic-primary{width:100%;min-height:54px;border:0;border-radius:999px;font-weight:800;font-size:1.02rem;cursor:pointer;color:#241a05;
  background:linear-gradient(135deg,#f2d78d,#d4b96a);box-shadow:0 10px 26px rgba(180,150,80,.4)}
.ic-primary:active{transform:scale(.98)}
.ic-note{font-size:.78rem;color:#6a4fb0;text-align:center;margin-top:10px;line-height:1.6}
.ic-loading{max-width:440px;margin:40px auto;text-align:center;color:#3d356e}
.ic-orb{width:60px;height:60px;margin:0 auto 16px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff,#c9b8f5 40%,#8a5fd0 70%,transparent 78%);box-shadow:0 0 40px rgba(138,95,208,.55);animation:icorb 2.2s ease-in-out infinite}
@keyframes icorb{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}
.ic-result{max-width:680px;margin:0 auto;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.75);border-radius:22px;padding:22px;box-shadow:0 16px 44px rgba(70,48,130,.22)}
.ic-result__title{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-size:1.4rem;color:#2a1f5e;margin-bottom:4px}
.ic-result__meta{color:#6a4fb0;font-size:.86rem;margin-bottom:14px}
.ic-result nav{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.ic-sec{margin-bottom:18px;scroll-margin-top:64px}
.ic-sec h3{font-family:'CodeDestinyDisplay','Mulmaru',serif;font-size:1.08rem;color:#7a4fc0;margin-bottom:6px}
.ic-sec p{font-size:.96rem;line-height:1.85;color:#332b5e;margin-bottom:8px;word-break:keep-all;overflow-wrap:anywhere}
.ic-result__foot{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}
.ic-back-btn{min-height:46px;padding:9px 18px;border-radius:999px;border:1px solid #b79cf0;background:rgba(138,95,208,.12);color:#6a4fb0;font-weight:800;cursor:pointer}
.ic-foot{max-width:760px;margin:22px auto 0;text-align:center}
.ic-back{display:inline-block;color:#6a4fb0;font-weight:700;text-decoration:none;padding:9px 18px;border-radius:999px;border:1px solid rgba(106,79,176,.35);min-height:44px;line-height:26px}
.ic-back:hover{background:rgba(255,255,255,.5)}
.ic-topbar{position:sticky;top:calc(8px + env(safe-area-inset-top));z-index:6;max-width:920px;margin:0 auto 12px;display:flex}
.ic-topbar__back{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:9px 18px;border-radius:999px;font-weight:800;font-size:.9rem;text-decoration:none;color:#3d2f7a;
  background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.85);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(70,48,130,.18);transition:transform .16s cubic-bezier(.16,1,.3,1),background .2s}
.ic-topbar__back:hover{background:rgba(255,255,255,.92);transform:translateY(-1px)}
.ic-confirm{border:1px solid rgba(138,95,208,.28);border-radius:16px;padding:15px 16px;margin-bottom:14px;
  background:linear-gradient(180deg,rgba(255,255,255,.8),rgba(244,240,255,.62));box-shadow:inset 0 1px 0 rgba(255,255,255,.9)}
.ic-confirm__head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.ic-confirm__badge{font-size:.76rem;font-weight:800;color:#6a4fb0;background:rgba(138,95,208,.14);border-radius:999px;padding:5px 12px}
.ic-confirm__dl{display:grid;gap:9px;margin:0}
.ic-confirm__dl>div{display:flex;justify-content:space-between;gap:14px;font-size:.92rem;align-items:baseline}
.ic-confirm__dl dt{color:#6a5c9a;font-weight:700;flex:none}
.ic-confirm__dl dd{color:#2a1f5e;font-weight:800;margin:0;text-align:right}
.ic-confirm__note{font-size:.78rem;color:#6a4fb0;margin-top:12px;line-height:1.6}
.ic-change--done{margin:2px 0 12px;width:100%;min-height:44px}
/* ── 별자리 동화책 리디자인 ── */
.ic-root{color:#f6f0ff;background:radial-gradient(120% 70% at 50% -10%,#5b4f91 0%,#2d265e 46%,#14112f 100%);}
.ic-topbar__back{color:#f8edc9;background:rgba(25,19,56,.78);border-color:rgba(232,213,163,.38);box-shadow:0 8px 24px rgba(5,3,18,.32)}
.ic-topbar__back:hover{background:rgba(46,35,86,.92)}
.ic-head{position:relative;isolation:isolate;max-width:1040px;min-height:350px;margin:0 auto 24px;overflow:hidden;text-align:left;border:1px solid rgba(232,213,163,.35);border-radius:30px;background:#211a47;box-shadow:0 24px 70px rgba(5,3,18,.38),0 1px 0 rgba(255,255,255,.12) inset}
.ic-head::after{content:"";position:absolute;inset:0;z-index:0;background:linear-gradient(90deg,rgba(20,15,46,.98) 0%,rgba(20,15,46,.88) 34%,rgba(20,15,46,.18) 68%,rgba(20,15,46,.05) 100%);pointer-events:none}
.ic-hero-art{position:absolute;inset:0;z-index:-1}
.ic-hero-art img{object-fit:cover;object-position:center;opacity:.96}
.ic-head__content{position:relative;z-index:1;width:min(54%,480px);padding:64px 34px 54px 48px}
.ic-eyebrow{color:#f2d994;font-size:.76rem;letter-spacing:.13em}
.ic-title{color:#fff7e1;font-size:clamp(2rem,5vw,3.15rem);line-height:1.18;text-shadow:0 4px 20px rgba(0,0,0,.35)}
.ic-sub{color:#e0d4fa;max-width:38ch;font-size:1rem;line-height:1.8}
.ic-guides{display:flex;gap:7px;flex-wrap:wrap;margin-top:22px}
.ic-guides span{padding:6px 10px;border-radius:999px;border:1px solid rgba(232,213,163,.27);background:rgba(232,213,163,.08);color:#d9cdf1;font-size:.76rem}
.ic-guides .ic-guide__avatar{display:inline-flex;width:30px;height:30px;padding:0;margin:-3px 5px -3px -5px;overflow:hidden;vertical-align:middle;border:1px solid rgba(244,190,209,.48);border-radius:50%;background:rgba(255,255,255,.08)}
.ic-guides .ic-guide__avatar img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}.ic-guides .ic-guide__avatar--neo{border-color:rgba(232,213,163,.52)}
.ic-guides b{color:#f8d9e4;margin-right:4px}.ic-guides span+span b{color:#f3dd9e}
.ic-grid{max-width:1040px;gap:14px}
.ic-card{min-height:190px;padding:18px 12px 15px;border-color:rgba(232,213,163,.24);background:linear-gradient(160deg,rgba(45,35,88,.94),rgba(26,20,56,.96));box-shadow:0 14px 32px rgba(5,3,18,.28),0 1px 0 rgba(255,255,255,.08) inset}
.ic-card:hover,.ic-card:focus-visible{border-color:rgba(232,213,163,.75);box-shadow:0 20px 44px rgba(5,3,18,.42),0 0 0 3px rgba(232,213,163,.16);transform:translateY(-5px)}
.ic-palace-art{display:inline-block;flex:none;width:94px;height:70px;background-repeat:no-repeat;background-size:400% 300%;border-radius:18px;filter:drop-shadow(0 7px 8px rgba(4,2,16,.38))}
.ic-palace-art--small{width:30px;height:23px;border-radius:7px;vertical-align:-6px}
.ic-palace-art--result{width:58px;height:44px;border-radius:12px}
.ic-card__name{color:#fff7e1;font-size:1.08rem;margin-top:8px}
.ic-card__title{color:#f1d99a}.ic-card__theme{color:#c9bae9}.ic-card__cta{color:#f2d994}
.ic-picked{color:#fff4d9}.ic-picked .ic-palace-art--small{margin-right:2px}
.ic-change{color:#e6d59b;border-color:rgba(232,213,163,.4);background:rgba(232,213,163,.06)}
.ic-guardian{display:flex;gap:12px;align-items:flex-start;margin:4px 0 12px;padding:12px;border:1px solid rgba(232,213,163,.24);border-radius:16px;background:rgba(11,8,28,.36)}
.ic-guardian__portrait{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;border:1px solid rgba(232,213,163,.5)}
.ic-guardian__body{min-width:0;flex:1}
.ic-guardian__name{margin:0;font-weight:800;color:#fff4d9;font-size:.92rem}.ic-guardian__name span{font-weight:600;color:#cbbde8;font-size:.8rem;white-space:nowrap}
.ic-guardian__hint{margin:4px 0 8px;font-size:.78rem;color:#cbbde8}
.ic-guardian__qs{display:flex;flex-direction:column;gap:6px}
.ic-guardian__qs button{text-align:left;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid rgba(210,196,255,.26);background:rgba(11,8,28,.42);color:#e9e1fb;font-size:.84rem;line-height:1.5;word-break:keep-all;cursor:pointer}
.ic-guardian__qs button.on{background:rgba(167,139,250,.24);border-color:#bca5ff;color:#fff4d9}
.ic-form,.ic-report,.ic-result{color:#f3edff;background:linear-gradient(165deg,rgba(42,32,82,.96),rgba(24,18,51,.98));border-color:rgba(232,213,163,.3);box-shadow:0 20px 54px rgba(5,3,18,.34),0 1px 0 rgba(255,255,255,.08) inset}
.ic-lead__tag,.ic-report__tag,.ic-confirm__badge{color:#f2d994;background:rgba(232,213,163,.1)}
.ic-lead__desc,.ic-report__lead,.ic-report__list li,.ic-report__hint,.ic-note,.ic-confirm__note{color:#cbbde8}.ic-lead__desc strong,.ic-report__lead strong{color:#fff4d9}
.ic-field>span,.ic-check,.ic-confirm__dl dt{color:#c8b9e6}
.ic-field input,.ic-field textarea{border-color:rgba(210,196,255,.28);background:rgba(11,8,28,.58);color:#f6f0ff}
.ic-field input:focus,.ic-field textarea:focus{outline-color:#f2d994}
.ic-seg button{border-color:rgba(210,196,255,.26);background:rgba(11,8,28,.42);color:#c8b9e6}.ic-seg button.on{background:rgba(167,139,250,.24);border-color:#bca5ff;color:#fff4d9}
.ic-confirm{border-color:rgba(232,213,163,.25);background:rgba(255,255,255,.045);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.ic-confirm__dl dd{color:#fff4d9}.ic-primary{box-shadow:0 12px 30px rgba(180,150,80,.28),0 1px 0 rgba(255,255,255,.45) inset}
.ic-report__visual{height:132px;margin:-5px -5px 16px;overflow:hidden;border-radius:16px;border:1px solid rgba(232,213,163,.24);background:#171131}
.ic-report__visual img{width:100%;height:100%;object-fit:cover;object-position:center 42%;opacity:.9}
.ic-report__title{color:#fff4d9}.ic-report__list li{color:#d9cdef}.ic-report__list li::before{background:#f2d994}
.ic-report--open{color:#efe7ff}.ic-rpt-page__title{display:flex;align-items:center;gap:7px;color:#fff4d9}.ic-rpt-page__mark{color:#f2d994}.ic-rpt-page__meta{color:#cbbde8}.ic-rpt-sec h4{color:#f2d994}.ic-rpt-sec p{color:#e0d5f5}
.ic-loading{color:#e4d8f5}.ic-loading__art{width:min(224px,54vw);aspect-ratio:1;margin:0 auto -22px;overflow:hidden;border-radius:50%;border:1px solid rgba(232,213,163,.4);box-shadow:0 18px 48px rgba(5,3,18,.4),0 0 42px rgba(167,139,250,.2)}
.ic-loading__art img{width:100%;height:100%;object-fit:cover}.ic-orb{position:relative;z-index:1;width:52px;height:52px;margin:0 auto 13px}
.ic-result{max-width:760px;padding:18px}.ic-result__hero{height:190px;margin:-2px -2px 18px;overflow:hidden;border-radius:18px;border:1px solid rgba(232,213,163,.28);background:#171131}.ic-result__hero img{width:100%;height:100%;object-fit:cover;object-position:center 48%;opacity:.9}.ic-result__heading{display:flex;align-items:center;gap:12px;margin:0 4px 5px}.ic-result__eyebrow{margin:0 0 2px;color:#f2d994;font-size:.76rem;font-weight:800;letter-spacing:.08em}.ic-result__title{color:#fff4d9;margin:0}.ic-result__meta{color:#cbbde8}.ic-sec{padding:14px 0 2px;border-top:1px dashed rgba(210,196,255,.2)}.ic-sec h3{color:#f2d994}.ic-sec p{color:#e1d6f6}
.ic-back-btn,.ic-back{color:#f2d994;border-color:rgba(232,213,163,.4);background:rgba(232,213,163,.08)}
.ic-foot{color:#cbbde8}
/* PDF 저장 — 캡처 대상은 마커가 붙은 본문뿐이라 이 버튼 행은 캡처에 실리지 않는다. */
.ic-back-btn:disabled{opacity:.55;cursor:wait}
.ic-report__actions{display:flex;justify-content:flex-end;margin-top:14px}
@media (max-width:720px){.ic-head{min-height:510px;border-radius:24px}.ic-head::after{background:linear-gradient(180deg,rgba(20,15,46,.9) 0%,rgba(20,15,46,.74) 34%,rgba(20,15,46,.08) 75%,rgba(20,15,46,.4) 100%)}.ic-hero-art img{object-position:62% center}.ic-head__content{width:100%;padding:38px 22px 26px}.ic-sub{max-width:32ch}.ic-guides{margin-top:16px}.ic-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ic-card{min-height:176px;padding:14px 8px 12px}.ic-palace-art{width:82px;height:62px}.ic-result__hero{height:148px}.ic-report__visual{height:112px}}
@media (prefers-reduced-motion:reduce){.ic-card,.ic-primary,.ic-topbar__back{transition:none}.ic-orb{animation:none}}
`;
