"use client";
import {LETTER_DRAFT_KEY,readGuideQuestion} from "@/lib/fortune/guide-handoff";
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import BirthTimeInput from "@/app/components/BirthTimeInput";

import Link from "next/link";
import salon from "./yeoni-salon.module.css";
import YeoniWelcome from "./YeoniWelcome";

import { guardianTurnBody, readPendingTurn, readRecentTurns, recentTurnsOf, requestGuardianTurn, type RecentTurn } from "./paid-turn-recovery";
import { registerPaidNarrativeIntent } from "../_lib/oracle-delivery";

import BirthPlaceSelect, { type BirthPlace } from "./BirthPlaceSelect";
import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PriceBadge } from "@/app/components/PriceBadge";
import { resolveServerFeaturePricing } from "@/lib/payment/server-feature-pricing";
import { PersonaAvatar } from "./PersonaAvatar";
import { GuardianShareButton } from "./GuardianShareButton";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import type { PaidResumeDescriptor } from "@/js/core/checkout-entry.js";
import styles from "./fortune-chat.module.css";
import PaidNarrativeRetryPanel, { paidNarrativeHoldOf, type PaidNarrativeHold } from "@/app/components/PaidNarrativeRetryPanel";
import { getApiBaseUrl } from "../_lib/api-config";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import { AI_LOCALE_HEADER, toAiLocale } from "@/lib/i18n/ai-locale";
import { detectLocale } from "@/lib/i18n/dictionary";

type FortuneChatCopy = {
  backAria: string;
  newChatAria: string;
  composerAria: string;
  followUpsAria: string;
  topicChipsAria: string;
  categoryChipsAria: string;
  questionInputAria: string;
  localeChanged: string;
};

const FORTUNE_CHAT_EN: FortuneChatCopy = {
  backAria: "Go to previous page",
  newChatAria: "Start a new consultation",
  composerAria: "Consultation input",
  followUpsAria: "Suggested questions",
  topicChipsAria: "Suggested question topics",
  categoryChipsAria: "Choose a consultation system",
  questionInputAria: "Type your consultation question",
  localeChanged: "The language changed while the response was being prepared. Please send your question again.",
};

const FORTUNE_CHAT_COPY: Partial<Record<LoadingLocale, FortuneChatCopy>> = {
  ko: {
    backAria: "이전 페이지로 이동",
    newChatAria: "새 상담 시작",
    composerAria: "상담 입력",
    followUpsAria: "추천 질문",
    topicChipsAria: "추천 질문 분야",
    categoryChipsAria: "상담 체계 선택",
    questionInputAria: "상담 질문 입력",
    localeChanged: "응답을 준비하는 동안 언어가 바뀌었어요. 현재 언어로 다시 질문해 주세요.",
  },
  en: FORTUNE_CHAT_EN,
  ja: {
    backAria: "前のページに戻る",
    newChatAria: "新しい相談を始める",
    composerAria: "相談入力",
    followUpsAria: "おすすめの質問",
    topicChipsAria: "おすすめの質問分野",
    categoryChipsAria: "相談体系を選択",
    questionInputAria: "相談の質問を入力",
    localeChanged: "回答の準備中に言語が変わりました。現在の言語でもう一度質問してください。",
  },
  "zh-CN": {
    backAria: "返回上一页",
    newChatAria: "开始新咨询",
    composerAria: "咨询输入",
    followUpsAria: "推荐问题",
    topicChipsAria: "推荐问题领域",
    categoryChipsAria: "选择咨询体系",
    questionInputAria: "输入咨询问题",
    localeChanged: "准备回复时语言已更改。请用当前语言重新提问。",
  },
  "zh-TW": {
    backAria: "返回上一頁",
    newChatAria: "開始新諮詢",
    composerAria: "諮詢輸入",
    followUpsAria: "推薦問題",
    topicChipsAria: "推薦問題領域",
    categoryChipsAria: "選擇諮詢體系",
    questionInputAria: "輸入諮詢問題",
    localeChanged: "準備回覆時語言已變更。請以目前語言重新提問。",
  },
  vi: {
    backAria: "Về trang trước",
    newChatAria: "Bắt đầu tư vấn mới",
    composerAria: "Ô nhập tư vấn",
    followUpsAria: "Câu hỏi gợi ý",
    topicChipsAria: "Lĩnh vực câu hỏi gợi ý",
    categoryChipsAria: "Chọn hệ thống tư vấn",
    questionInputAria: "Nhập câu hỏi tư vấn",
    localeChanged: "Ngôn ngữ đã thay đổi khi câu trả lời đang được chuẩn bị. Vui lòng hỏi lại bằng ngôn ngữ hiện tại.",
  },
  hi: {
    backAria: "पिछले पृष्ठ पर जाएं",
    newChatAria: "नया परामर्श शुरू करें",
    composerAria: "परामर्श इनपुट",
    followUpsAria: "सुझाए गए प्रश्न",
    topicChipsAria: "सुझाए गए प्रश्न क्षेत्र",
    categoryChipsAria: "परामर्श प्रणाली चुनें",
    questionInputAria: "अपना परामर्श प्रश्न लिखें",
    localeChanged: "जवाब तैयार करते समय भाषा बदल गई। कृपया वर्तमान भाषा में फिर से पूछें।",
  },
  es: {
    backAria: "Ir a la página anterior",
    newChatAria: "Iniciar una nueva consulta",
    composerAria: "Entrada de consulta",
    followUpsAria: "Preguntas sugeridas",
    topicChipsAria: "Temas de preguntas sugeridas",
    categoryChipsAria: "Elegir un sistema de consulta",
    questionInputAria: "Escribe tu pregunta de consulta",
    localeChanged: "El idioma cambió mientras se preparaba la respuesta. Vuelve a enviar tu pregunta en el idioma actual.",
  },
  fr: {
    backAria: "Retour à la page précédente",
    newChatAria: "Démarrer une nouvelle consultation",
    composerAria: "Saisie de la consultation",
    followUpsAria: "Questions suggérées",
    topicChipsAria: "Domaines de questions suggérées",
    categoryChipsAria: "Choisir un système de consultation",
    questionInputAria: "Saisissez votre question de consultation",
    localeChanged: "La langue a changé pendant la préparation de la réponse. Envoyez à nouveau votre question dans la langue actuelle.",
  },
  de: {
    backAria: "Zur vorherigen Seite",
    newChatAria: "Neue Beratung starten",
    composerAria: "Beratungseingabe",
    followUpsAria: "Empfohlene Fragen",
    topicChipsAria: "Empfohlene Fragebereiche",
    categoryChipsAria: "Beratungssystem auswählen",
    questionInputAria: "Ihre Beratungsfrage eingeben",
    localeChanged: "Die Sprache wurde geändert, während die Antwort vorbereitet wurde. Bitte stellen Sie Ihre Frage in der aktuellen Sprache erneut.",
  },
  nl: {
    backAria: "Naar vorige pagina",
    newChatAria: "Nieuw consult starten",
    composerAria: "Consultinvoer",
    followUpsAria: "Voorgestelde vragen",
    topicChipsAria: "Voorgestelde vraaggebieden",
    categoryChipsAria: "Kies een consultsysteem",
    questionInputAria: "Typ je consultvraag",
    localeChanged: "De taal veranderde terwijl het antwoord werd voorbereid. Stel je vraag opnieuw in de huidige taal.",
  },
  ms: {
    backAria: "Kembali ke halaman sebelumnya",
    newChatAria: "Mulakan perundingan baharu",
    composerAria: "Input perundingan",
    followUpsAria: "Soalan dicadangkan",
    topicChipsAria: "Bidang soalan dicadangkan",
    categoryChipsAria: "Pilih sistem perundingan",
    questionInputAria: "Taip soalan perundingan anda",
    localeChanged: "Bahasa berubah semasa jawapan sedang disediakan. Sila hantar semula soalan anda dalam bahasa semasa.",
  },
};

function getFortuneChatCopy(locale: LoadingLocale): FortuneChatCopy {
  return FORTUNE_CHAT_COPY[locale] || FORTUNE_CHAT_EN;
}

function useFortuneChatCopy(): FortuneChatCopy {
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
  return getFortuneChatCopy(locale);
}

type Speaker = "assistant" | "user" | "system";
type Character = "yeoni" | "neo";
type Category = "saju" | "ziwei" | "vedic" | "sukuyo" | "astrology" | "tarot";

// 공유 화면(app/fortune/share/GuardianFortuneShareClient.tsx:205)과 같은 판정이다.
// 서버가 준 경로만 열고, //evil.example 같은 프로토콜 상대 경로는 내부 경로로 치지 않는다.
function isInternalPath(value: unknown): value is string {
  return typeof value === "string" && /^\/[A-Za-z0-9/_?&=.#%-]*$/.test(value) && !value.startsWith("//");
}

function isPlainObject(value: unknown): value is Record<string, string> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type Message = { id: string; speaker: Speaker; text: string; detail?: string; kind?: "reading" | "cta" | "progress"; ctaHref?: string };
type Usage = {
  isLoggedIn: boolean;
  guestFreeRemaining: number;
  dailyFreeRemaining: number;
  canGenerate: boolean;
  nextAction?: string;
  paidFeatureKey?: string;
};
type Bootstrap = {
  session?: { sessionId?: string; messages?: Message[]; characterId?: Character; selectedTopic?: string };
  usage?: Usage;
  fusion?: { canGenerate: boolean; nextAction: string };
};
type Birth = { birthDate: string; birthTime: string; calendarType: "solar" | "lunar"; gender: "female" | "male" | "unknown"; birthPlace?: BirthPlace };

/** 무료 소진 이후의 회당 결제. 가격 정본은 worker/lib/paid-feature-registry.js. */
const PAID_FEATURE_KEY = "fortune-chat-consultation";
const PAID_PRICE = resolveServerFeaturePricing({ featureKey: PAID_FEATURE_KEY });
const PAID_COIN_PRICE = PAID_PRICE?.cost;
const PAID_AMOUNT_KRW = PAID_PRICE?.amountKRW;
/** 서버 검증 상한과 같은 값 — 넘겨 보내면 400 으로 되돌아온다. */
const CONCERN_MAX_LENGTH = 120;

const TOPICS = ["연애와 인연", "재물과 직업", "인간관계", "가까운 미래", "마음과 선택", "종합적인 흐름"] as const;
const TOPIC_MAP: Record<string, string> = { "연애와 인연": "love", "재물과 직업": "money_work", "인간관계": "relationship", "가까운 미래": "daily", "마음과 선택": "mind", "종합적인 흐름": "decision" };

/**
 * 주제별 추천 질문. 🔴 입력창에 자동으로 채우지 않는다 — 사용자가 누른 것만 들어간다.
 * 예전에는 주제 칩이 곧바로 입력창을 덮어써서, 고른 적 없는 문장이 질문으로 나갔다.
 */
const SUGGESTED_QUESTIONS: Record<string, string[]> = {
  "연애와 인연": ["지금 이 인연을 계속 이어가도 될까요?", "새로운 인연은 언제쯤 올까요?", "마음을 먼저 표현해도 괜찮을까요?"],
  "재물과 직업": ["올해 재물 흐름은 언제쯤 풀릴까요?", "지금 이직을 결정해도 될까요?", "돈이 새는 자리가 어디일까요?"],
  "인간관계": ["어긋난 그 사람에게 먼저 다가가도 될까요?", "거리를 둬야 할 사람이 있을까요?", "오해를 푸는 데 좋은 시기는 언제일까요?"],
  "가까운 미래": ["앞으로 석 달, 무엇을 조심하면 좋을까요?", "이번 달 가장 중요한 선택은 무엇일까요?", "지금 흐름은 언제쯤 바뀔까요?"],
  "마음과 선택": ["왜 자꾸 같은 자리에서 망설이게 될까요?", "요즘 마음이 지치는 이유가 무엇일까요?", "둘 중 어느 쪽으로 기울어야 할까요?"],
  "종합적인 흐름": ["지금 제 삶의 큰 흐름은 어디쯤 와 있나요?", "올해 저에게 가장 큰 변화는 무엇일까요?", "반복되는 패턴이 있다면 무엇일까요?"],
};

/**
 * 서버는 상담 체계를 하나만 받고, 고르지 않으면 400 으로 막는다.
 * 사용자가 직접 고르기 전까지는 주제에 가장 가까운 체계를 기본값으로 쓴다 — 대화 흐름을
 * 체계 선택 화면으로 끊지 않기 위해서다.
 */
const CATEGORY_LABEL: Record<Category, string> = { saju: "사주", ziwei: "자미두수", vedic: "베다점", sukuyo: "숙요점", astrology: "점성술", tarot: "타로" };
const CATEGORY_BY_TOPIC: Record<string, Category> = {
  love: "sukuyo",
  relationship: "sukuyo",
  money_work: "saju",
  daily: "tarot",
  mind: "astrology",
  decision: "ziwei",
};

const CHARACTER_LABEL: Record<Character, string> = { yeoni: "연이", neo: "네오" };
const CHARACTER_GREETING: Record<Character, string> = {
  yeoni: "안녕하세요, 연이예요. 마음에 걸리는 한 가지부터 들려주세요. 지금의 흐름과 다음 선택을 다정하게 함께 살펴볼게요.",
  neo: "네오다. 돌려 말하지 않는다. 무엇을 정하지 못하고 있는지부터 말해라. 판세와 다음 수순을 정리해 주지.",
};

function id() { return globalThis.crypto?.randomUUID?.() || `fortune-chat-${Date.now()}-${Math.random()}`; }

/** 결제 게이트와 생성 요청이 **같은 requestId** 를 써야 서버가 증빙을 찾는다. */
function makeRequestId() { return `${PAID_FEATURE_KEY}:${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }


function welcome(character: Character = "yeoni"): Message[] {
  return [{ id: id(), speaker: "assistant", text: CHARACTER_GREETING[character] }];
}

/**
 * 서버가 한국어가 아닌 원문 에러를 흘리면 그대로 보여주지 않는다. 공용 DB 핸들러의
 * 503 은 "Database is temporarily unavailable." 을 그대로 내려보내는데, 그게 한국어 화면에
 * 영문으로 박혔다.
 */
function friendlyError(value: unknown, fallback = "상담 결과를 준비하지 못했어요. 잠시 후 다시 시도해 주세요.") {
  const text = value instanceof Error ? value.message : String(value || "");
  return /[가-힣]/.test(text) ? text : fallback;
}

/**
 * 은퇴한 포맷의 상담 기록. 인사말과 안내 줄이 지금 화면과 달라, 그대로 복원하면 옛 대화가
 * 되살아난다. 지금 클라이언트는 system 말풍선을 만들지 않고 자기소개도 바뀌었다.
 */
function isRetiredSessionFormat(list: Message[]) {
  return list.some((message) => message.speaker === "system"
    || (message.speaker === "assistant" && String(message.text || "").includes("꽃돼지예요")));
}

export default function FortuneChatClient() {
  const copy = useFortuneChatCopy();
  const apiBase = getApiBaseUrl();
  const router = useRouter();
  const params = useSearchParams();
  // 새 탭·공유 링크로 바로 들어와 돌아갈 곳이 없으면 이 방의 입구인 찻집으로 보낸다.
  const leaveRoom = useCallback(() => {
    if (window.history.length <= 1) router.push("/fortune-tea-house/");
    else router.back();
  }, [router]);
  const { ensurePaidAccess, isPaying } = useCoinGate();
  const { seed: profileSeed, seedVersion } = useAiProfileSeed();
  // 상담자는 연이 하나다. 예전 링크의 `?character=neo` 나 네오로 저장된 세션도 연이로 연다(대화 기록은 그대로).
  const [messages, setMessages] = useState<Message[]>(() => welcome("yeoni"));
  const [usage, setUsage] = useState<Usage | null>(null);
  const [topic, setTopic] = useState(params?.get("topic") || "");
  const [category, setCategory] = useState<Category | "">("");
  const [question, setQuestion] = useState("");
  useEffect(() => { if(new URLSearchParams(location.search).get("counsel")==="letter"){const seed=readGuideQuestion(LETTER_DRAFT_KEY);if(seed)setQuestion(seed);} }, []);
  const [character] = useState<Character>("yeoni");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // 생성 한도에 걸려 보류된 유료 상담: 미완성 답 대신 무료 다시 시도·환불 요청 패널만 보인다.
  const [guardianHold, setGuardianHold] = useState<PaidNarrativeHold | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [birth, setBirth] = useState<Birth>({ birthDate: "", birthTime: "", calendarType: "solar", gender: "unknown" });
  const [birthOpen, setBirthOpen] = useState(false);
  /** 상담자가 제안한 다음 질문. 채팅이 한 턴으로 끝나지 않게 하는 동력이다. */
  const [followUps, setFollowUps] = useState<string[]>([]);
  // 서버가 무료 생성분에만 실어 보내는 공유 초안 토큰. 유료 결과에는 아예 오지 않는다.
  const [shareDraftToken, setShareDraftToken] = useState("");
  const birthTouchedRef = useRef(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const persistTimerRef = useRef<number | null>(null);
  // 언어 전환 뒤 도착한 응답은 새 화면에 섞이지 않게 한다. Abort만으로는 이미 resolve 된
  // fetch/json 처리까지 막지 못하므로, 세대 번호도 함께 확인한다.
  const localeRequestEpochRef = useRef(0);
  const activeReadingRef = useRef<{ controller: AbortController; epoch: number } | null>(null);
  const restoredTurnRef = useRef('');
  // 요청 시점의 최신 대화를 읽되 requestReading 을 매 메시지마다 새로 만들지 않기 위한 참조.
  const messagesRef = useRef<Message[]>(messages);
  messagesRef.current = messages;

  const bootstrap = useCallback(async () => {
    const requestedSession = params?.get("session");
    const endpoint = requestedSession ? `${apiBase}/api/fortune-chat/sessions/${encodeURIComponent(requestedSession)}` : `${apiBase}/api/fortune-chat/bootstrap`;
    const response = await fetch(endpoint, { credentials: "include" });
    const payload = await response.json().catch(() => null) as Bootstrap | null;
    if (!response.ok || !payload) throw new Error("상담방 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    if (payload.session?.sessionId) setSessionId(payload.session.sessionId);
    if (payload.usage) setUsage(payload.usage);
    if (payload.session?.selectedTopic) setTopic(payload.session.selectedTopic);
    const stored = payload.session?.messages;
    // 은퇴 포맷 기록은 복원하지 않고 지금 인사말로 새로 연다. 다음 전송의 persist 가 서버
    // 목록을 통째로 교체하므로 여기서 따로 쓰지 않는다(판정은 멱등이라 새로고침해도 같다).
    if (stored?.length) setMessages(isRetiredSessionFormat(stored) ? welcome("yeoni") : stored);
  }, [apiBase, params]);

  useEffect(() => { void bootstrap().catch((reason) => setError(reason instanceof Error ? reason.message : "상담방을 열지 못했어요.")); }, [bootstrap]);
  useEffect(() => {
    const changeAccount = () => {
      localeRequestEpochRef.current += 1;
      activeReadingRef.current?.controller.abort();
      setSessionId(''); setMessages(welcome('yeoni')); setShareDraftToken('');
      void bootstrap().catch(() => setError('현재 계정의 상담방을 다시 열어 주세요.'));
    };
    window.addEventListener('cd:auth-changed', changeAccount);
    return () => window.removeEventListener('cd:auth-changed', changeAccount);
  }, [bootstrap]);
  useEffect(() => { timelineRef.current?.scrollTo({ top: timelineRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => () => { if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current); }, []);
  useEffect(() => {
    const discardForLocaleChange = () => {
      localeRequestEpochRef.current += 1;
      activeReadingRef.current?.controller.abort();
    };
    window.addEventListener("cd:auth-changed", discardForLocaleChange);
    window.addEventListener("languagechange", discardForLocaleChange);
    window.addEventListener("cd:locale-ready", discardForLocaleChange);
    return () => {
      localeRequestEpochRef.current += 1;
      activeReadingRef.current?.controller.abort();
      window.removeEventListener("cd:auth-changed", discardForLocaleChange);
      window.removeEventListener("languagechange", discardForLocaleChange);
      window.removeEventListener("cd:locale-ready", discardForLocaleChange);
    };
  }, []);

  // 프로필 카드에서 생년 정보를 채운다(공용 훅 재사용). 사용자가 직접 건드린 뒤에는 덮지 않는다.
  useEffect(() => {
    if (!profileSeed || birthTouchedRef.current) return;
    setBirth((previous) => ({
      ...previous,
      birthDate: previous.birthDate || profileSeed.birthDate || "",
      birthTime: previous.birthTime || (profileSeed.birthTimeUnknown ? "" : profileSeed.birthTime || ""),
      calendarType: previous.calendarType === "lunar" ? "lunar" : (profileSeed.calendarType || previous.calendarType),
      gender: previous.gender !== "unknown" ? previous.gender : (profileSeed.gender === "female" || profileSeed.gender === "male" ? profileSeed.gender : "unknown"),
    }));
  }, [profileSeed, seedVersion]);

  const persist = useCallback((nextMessages: Message[], nextTopic = topic) => {
    if (!sessionId) return;
    if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      void fetch(`${apiBase}/api/fortune-chat/sessions/${encodeURIComponent(sessionId)}`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-80), selectedTopic: nextTopic }),
      });
    }, 180);
  }, [apiBase, sessionId, topic]);

  const append = useCallback((items: Message[], nextTopic = topic) => {
    setMessages((current) => { const known = new Set(current.map(item => item.id)); const next = [...current, ...items.filter(item => !known.has(item.id))]; persist(next, nextTopic); return next; });
  }, [persist, topic]);

  const topicKey = TOPIC_MAP[topic] || "decision";
  const activeCategory: Category = category || CATEGORY_BY_TOPIC[topicKey] || "saju";
  const freeRemaining = usage ? (usage.isLoggedIn ? usage.dailyFreeRemaining : usage.guestFreeRemaining) : 0;
  const needsPayment = Boolean(usage?.isLoggedIn) && freeRemaining <= 0;

  const usageLabel = useMemo(() => {
    if (!usage) return "상담 가능 여부를 확인하는 중";
    return usage.isLoggedIn ? "상담은 1회씩 결제해요" : "로그인한 뒤 상담할 수 있어요";
  }, [usage]);

  /** 결제 게이트. 이용권 보유자는 여기서 결제 없이 통과한다. */
  const openPaymentGate = useCallback(async (requestId: string, resume?: PaidResumeDescriptor) => {
    const gate = await ensurePaidAccess({
      featureKey: PAID_FEATURE_KEY,
      coinPrice: PAID_COIN_PRICE,
      amountKRW: PAID_AMOUNT_KRW,
      reason: "대화형 운명 상담 1회",
      requestId,
      resume,
    });
    if (gate.ok) return { ok: true as const };
    if (gate.code === "AUTH_REQUIRED") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.setTimeout(() => { window.location.href = `/login?next=${next}`; }, 600);
      return { ok: false as const, message: "로그인이 필요해요. 로그인 화면으로 이동할게요." };
    }
    if (gate.code === "PAYMENT_CANCELLED") return { ok: false as const, message: "" };
    return { ok: false as const, message: gate.message || "결제를 완료하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }, [ensurePaidAccess]);

  /** 상담 1건의 입력 묶음. 재개 경로는 결제 직전 값을 서술자에서 되살려 그대로 넣는다. */
  type ReadingContext = {
    birthDate: string; birthTime: string; calendarType: string; gender: string;
    category: string; topic: string; mode: string; birthPlace?: BirthPlace;
  };

  const requestReading = useCallback(async (requestId: string, concern: string, ctx?: ReadingContext, turns?: RecentTurn[]) => {
    // send 는 질문을 넣기 전에 굳힌 turns(결제 재개 서술자와 같은 값)를 넘긴다. 없으면 지금 대화로 만든다.
    const recentTurns = turns ?? recentTurnsOf(messagesRef.current);
    const controller = new AbortController();
    const localeEpoch = localeRequestEpochRef.current;
    activeReadingRef.current = { controller, epoch: localeEpoch };
    // 이 직접 fetch는 authFetch를 통과하지 않는다. 재개·후속 질문도 매 호출 시 현재 UI 언어를
    // 새로 읽어, 서버의 locale prompt/cache 경계와 동기화한다.
    const aiLocale = toAiLocale(detectLocale());
    // 서버 LLM 예산(worker/lib/guardian-fortune-llm-policy.js: timeoutMs 최대 45초 × maxRetries
    // 최대 1회)을 넉넉히 덮는 안전망. 이게 없으면 연결이 끊겨도 fetch 가 끝없이 대기해
    // "정리 중"에서 영영 빠져나오지 못한다(재시도 버튼도, 취소 버튼도 없어 새 상담 시작 외엔
    // 방법이 없었다).
    const timer = window.setTimeout(() => controller.abort(), 100000);
    try {
      return await requestGuardianTurn({
        url: `${apiBase}/api/fortune/guardian/generate`, sessionId, paid: needsPayment || Boolean(ctx),
        signal: controller.signal,
        active: () => localeRequestEpochRef.current === localeEpoch && toAiLocale(detectLocale()) === aiLocale,
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestId, [AI_LOCALE_HEADER]: aiLocale },
        body: guardianTurnBody(requestId, concern, ctx || { ...birth, category: activeCategory, topic: topicKey, mode: character }, aiLocale, recentTurns),
      });
    } catch (reason) {
      if (localeRequestEpochRef.current !== localeEpoch) {
        return { status: 0, ok: false, payload: null, stale: true };
      }
      throw reason;
    } finally {
      window.clearTimeout(timer);
      if (activeReadingRef.current?.controller === controller) activeReadingRef.current = null;
    }
  }, [apiBase, birth, activeCategory, topicKey, character, sessionId, needsPayment]);

  /* 응답을 화면에 푸는 부분만 떼어낸다 — 결제 후 자동 재개(리다이렉트 복귀)가 게이트를 다시 타지
     않고 이 코어만 부를 수 있어야 한다. 판정·문구는 손대지 않고 위치만 옮겼다. */
  const presentAttempt = useCallback((attempt: Awaited<ReturnType<typeof requestReading>>) => {
    if (attempt.stale) {
      // send/resume 콜백은 전환 전 렌더의 closure일 수 있다. 렌더에 잡힌 copy 대신 지금
      // 확정된 locale을 다시 읽어 안내도 결과 화면 언어와 맞춘다.
      setError(getFortuneChatCopy(getCurrentLoadingLocale()).localeChanged);
      return false;
    }
    // 재시도 신호는 공용 DB 핸들러에서 error 안에 중첩돼 오기도 한다 — 그때 이 분기를
    // 놓치면 아래에서 영문 원문이 그대로 화면에 박힌다.
    const retryable = attempt.payload?.retryable === true || attempt.payload?.error?.retryable === true;
    if (attempt.status >= 500 || retryable) {
      setError(friendlyError(attempt.payload?.message, "지금 상담을 준비하지 못했어요. 잠시 후 다시 시도해 주세요. 같은 상담의 결제 내역과 저장 상태를 다시 확인해 주세요."));
      return false;
    }
    const hold = paidNarrativeHoldOf(attempt.payload);
    if (hold) { setError(""); setGuardianHold(hold); return false; }
    if (!attempt.ok || !attempt.payload?.ok) throw new Error(friendlyError(attempt.payload?.message));
    setGuardianHold(null);

    const result = attempt.payload.result || {};
    // 서버는 고민(topic)별 상품을 premiumCta 로 이미 지목해서 내려보낸다
    // (worker/lib/guardian-fortune-runtime-contract.js 의 GUARDIAN_FORTUNE_CTA_BY_TOPIC).
    // 지금까지 화면은 그걸 버리고 초융합 하나만 권해, 연애 고민에도 같은 문구가 나갔다.
    // 🔴 targetPath 를 새로 만들지 않는다 — allowlist 밖 값은 서버가 이미 걸러낸다.
    const premiumCta = isPlainObject(result.premiumCta) ? result.premiumCta : null;
    const premiumHref = isInternalPath(premiumCta?.targetPath) ? premiumCta.targetPath : "";
    const premiumLabel = premiumHref ? String(premiumCta.label || "").trim() : "";
    const premiumReason = premiumHref ? String(premiumCta.reason || "").trim() : "";
    const evidence = Array.isArray(result.evidenceLines) ? result.evidenceLines : [];
    append([
      { id: String(attempt.payload.requestId || 'reading') + ':1', speaker: "assistant", kind: "reading", text: result.openingLine || "지금의 흐름을 차분히 읽고 있어요.", detail: [result.innerState, result.coreReading, result.topicAdvice].filter(Boolean).join("\n\n") || "결과를 정리하고 있어요." },
      ...(result.cautionPattern ? [{ id: String(attempt.payload.requestId || 'reading') + ':2', speaker: "assistant" as const, kind: "reading" as const, text: "조심해서 볼 반복 패턴", detail: result.cautionPattern }] : []),
      { id: String(attempt.payload.requestId || 'reading') + ':3', speaker: "assistant", kind: "reading", text: "지금 해볼 한 가지", detail: [result.luckyAction, evidence.length ? `읽은 근거\n${evidence.map((line: string) => `· ${line}`).join("\n")}` : ""].filter(Boolean).join("\n\n") || "작은 선택 하나부터 가볍게 시작해 보세요." },
      { id: String(attempt.payload.requestId || 'reading') + ':4', speaker: "assistant", kind: "cta", ctaHref: premiumHref, text: premiumLabel || "이 고민을 더 넓은 흐름까지 이어 볼까요?", detail: premiumReason || "초융합 심층 리딩은 사주·자미두수·베다점·숙요점·점성술·타로의 공통 신호와 차이를 한 번에 연결해, 반복되는 패턴과 다음 시기의 선택 기준을 정리합니다." },
    ]);
    setFollowUps(Array.isArray(result.followUpQuestions) ? result.followUpQuestions.slice(0, 3) : []);
    setQuestion("");
    // 생성 응답이 갱신된 usage 를 이미 싣고 온다. 여기서 bootstrap 을 다시 부르면 턴마다
    // 왕복이 한 번 더 늘고(현재 프로덕션에서 Mongo 조회 1건 ≈ 5초), 그 요청이 12초 op
    // 상한에 걸리면 상담은 성공했는데 화면만 실패로 보인다.
    if (attempt.payload.usage) setUsage(attempt.payload.usage);
    // 유료 생성분에는 토큰이 없다(worker/lib/guardian-fortune-generate.js). 그때는 빈 문자열이
    // 들어가 공유 버튼이 사라지므로, 유료 본문은 어떤 경로로도 공개 스냅샷이 되지 않는다.
    setShareDraftToken(typeof attempt.payload.shareDraftToken === "string" ? attempt.payload.shareDraftToken : "");
    return true;
  }, [append]);

  const recoveryCallbacksRef = useRef({ requestReading, presentAttempt });
  recoveryCallbacksRef.current = { requestReading, presentAttempt };
  useEffect(() => {
    let stopped = false;
    const recover = async () => {
      if (stopped || !sessionId || document.visibilityState === 'hidden' || activeReadingRef.current) return;
      let pending = readPendingTurn(sessionId, true);
      if (!pending) {
        try {
          const response = await fetch(`${apiBase}/api/fortune/guardian/result`, { credentials: 'include', cache: 'no-store' });
          const payload = await response.json();
          if (stopped || !payload?.resumeInputs || !payload.requestId) return;
          pending = { body: { ...payload.resumeInputs, requestId: payload.requestId }, completed: payload.saved === true };
        } catch { return; }
      }
      const requestId = String(pending.body.requestId);
      if (messagesRef.current.some(message => message.id === requestId + ':1')) return;
      if (restoredTurnRef.current === requestId) return;
      restoredTurnRef.current = requestId;
      setBusy(true);
      try {
        const attempt = await recoveryCallbacksRef.current.requestReading(requestId, String(pending.body.concern || ''), pending.body as unknown as ReadingContext);
        if (!stopped) recoveryCallbacksRef.current.presentAttempt(attempt);
      } catch (reason) { if (!stopped) setError(friendlyError(reason, '저장된 상담을 다시 확인해 주세요.')); }
      finally { if (!stopped) setBusy(false); }
    };
    const wake = () => { restoredTurnRef.current = ''; void recover(); };
    void recover();
    window.addEventListener('online', wake);
    window.addEventListener('pageshow', wake);
    window.addEventListener('focus', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      stopped = true;
      window.removeEventListener('online', wake);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('focus', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [sessionId, apiBase]);

  /* 결제 후 자동 재개 — 결제창이 상위 프레임을 리다이렉트하면 send 의 await 가 죽어 상담이
     시작조차 안 된다(결제만 되고 답이 없는 상태). 질문·명식·모드는 결제 직전 값을 서술자에 싣고,
     🔴 게이트를 다시 타는 send 가 아니라 코어(requestReading → presentAttempt)를 부른다. */
  const buildResume = usePaidResume(PAID_FEATURE_KEY, async (args, grant) => {
    const requestId = String(args.requestId || grant?.requestId || grant?.merchantUid || "");
    const birthDate = String(args.birthDate || "");
    if (!requestId || !birthDate) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const attempt = await requestReading(requestId, String(args.concern || ""), {
        birthDate,
        birthTime: String(args.birthTime || ""),
        calendarType: String(args.calendarType || "solar"),
        gender: String(args.gender || "unknown"),
        category: String(args.category || "saju"),
        topic: String(args.topic || "decision"),
        mode: String(args.mode || "yeoni"),
        birthPlace: unpackPaidResumeArg<BirthPlace>(args.birthPlace) || undefined,
      }, readRecentTurns(unpackPaidResumeArg(args.recentTurns)));
      return presentAttempt(attempt);
    } catch (reason) {
      const timedOut = (reason as Error)?.name === "AbortError";
      setError(timedOut ? "응답이 오래 걸려 상담을 멈췄어요. 같은 질문으로 다시 시도해 주세요." : friendlyError(reason, "상담을 다시 시도해 주세요."));
      return false;
    } finally {
      setBusy(false);
    }
  });

  /* 다시 시도가 열리면 같은 requestId 로 코어만 다시 부른다 — 서버가 실행 키로 저장된 장을 찾아 빠진 장만 잇는다.
     🔴 게이트(결제)를 다시 타지 않는다. */
  const resumeHeldGuardian = async () => {
    const pending = readPendingTurn(sessionId, true);
    if (!pending || busy) return;
    setGuardianHold(null); setBusy(true); setError("");
    try { presentAttempt(await requestReading(String(pending.body.requestId), String(pending.body.concern || ""), pending.body as unknown as ReadingContext)); }
    catch (reason) { setError(friendlyError(reason, "저장된 상담을 다시 확인해 주세요.")); }
    finally { setBusy(false); }
  };

  const send = async () => {
    if (busy || isPaying) return;
    const pending = readPendingTurn(sessionId);
    if (pending) {
      setBusy(true); setError("");
      try { presentAttempt(await requestReading(String(pending.body.requestId), String(pending.body.concern || ""), pending.body as unknown as ReadingContext)); }
      catch (reason) { setError(friendlyError(reason, "저장된 상담을 다시 확인해 주세요.")); }
      finally { setBusy(false); }
      return;
    }
    const concern = question.trim().slice(0, CONCERN_MAX_LENGTH);
    if (!topic && !concern) { setError("궁금한 분야를 고르거나, 직접 질문을 적어 주세요."); return; }
    if (!birth.birthDate) {
      setBirthOpen(true);
      setError("생년월일을 알려주시면 그 명식으로 흐름을 읽어드릴게요.");
      return;
    }

    setBusy(true); setError(""); setNotice(""); setShareDraftToken("");
    const label = concern || topic;
    const userMessageId = id();
    // 🔴 이 질문을 넣기 전의 대화를 한 번만 굳힌다. 서버는 recentTurns 를 '이전 대화'로 읽는데, 결제창을
    //    기다리는 동안 다시 그려진 messagesRef 에는 이 질문이 섞인다. 요청 본문과 재개 서술자가 이 값을 같이 쓴다.
    const recentTurns = recentTurnsOf(messagesRef.current);
    append([{ id: userMessageId, speaker: "user", text: label }], topic);
    let delivered = false;

    try {
      let requestId = makeRequestId();

      // 결제 직전 화면 상태를 굳혀 둔다 — 복귀 문서에는 질문도, 이 requestId 도 없고, 대화는
      // bootstrap 이 서버에서 늦게 채워 재개보다 뒤일 수 있다.
      const resumeArgs = {
        concern,
        recentTurns: packPaidResumeArg(recentTurns),
        birthDate: birth.birthDate,
        birthTime: birth.birthTime,
        calendarType: birth.calendarType,
        gender: birth.gender,
        category: activeCategory,
        topic: topicKey,
        mode: character === "neo" ? "neo" : "yeoni",
        birthPlace: packPaidResumeArg(birth.birthPlace),
      };
      const intentContext = { ...resumeArgs, birthPlace: birth.birthPlace };

      // 무료가 남지 않은 게 이미 확실하면 서버를 한 번 헛돌리지 않고 바로 결제창을 연다.
      if (needsPayment) {
        const epoch = localeRequestEpochRef.current;
        const stored = await registerPaidNarrativeIntent(PAID_FEATURE_KEY, guardianTurnBody(requestId, concern, intentContext, toAiLocale(detectLocale()), recentTurns));
        if (epoch !== localeRequestEpochRef.current) return;
        const gate = stored.alreadyPaid ? { ok: true, message: "" } : await openPaymentGate(requestId, buildResume({ ...resumeArgs, requestId }));
        if (!gate.ok) { if (gate.message) setError(gate.message); return; }
      }

      let attempt = await requestReading(requestId, concern, undefined, recentTurns);

      // 스냅샷이 낡아 무료가 남은 줄 알았던 경우. 새 requestId 로 결제하고 그 id 로 재요청한다
      // (앞선 requestId 는 결제 증빙이 없어 재사용할 수 없다).
      if (attempt.status === 402) {
        requestId = makeRequestId();
        const epoch = localeRequestEpochRef.current;
        const stored = await registerPaidNarrativeIntent(PAID_FEATURE_KEY, guardianTurnBody(requestId, concern, intentContext, toAiLocale(detectLocale()), recentTurns));
        if (epoch !== localeRequestEpochRef.current) return;
        const gate = stored.alreadyPaid ? { ok: true, message: "" } : await openPaymentGate(requestId, buildResume({ ...resumeArgs, requestId }));
        if (!gate.ok) { if (gate.message) setError(gate.message); return; }
        attempt = await requestReading(requestId, concern, undefined, recentTurns);
      }

      delivered = presentAttempt(attempt);
    } catch (reason) {
      const timedOut = (reason as Error)?.name === "AbortError";
      setError(timedOut ? "응답이 오래 걸려 상담을 멈췄어요. 같은 질문으로 다시 시도해 주세요." : friendlyError(reason, "상담을 다시 시도해 주세요."));
    } finally {
      // 결과를 받지 못한 질문은 대화에서 되돌리고 입력창에 남긴다. 예전에는 실패해도 말풍선이
      // 남고 입력창도 안 비워져, 재시도할 때마다 같은 질문이 하나씩 쌓였다.
      if (!delivered) setMessages((current) => {
        const next = current.filter((item) => item.id !== userMessageId);
        persist(next, topic);
        return next;
      });
      setBusy(false);
    }
  };

  const beginFusion = () => {
    if (!sessionId) { setError("상담방을 준비한 뒤 다시 시도해 주세요."); return; }
    router.push(`/fusion-fortune?fortuneChatSession=${encodeURIComponent(sessionId)}&topic=${encodeURIComponent(topicKey)}`);
  };

  const selectTopic = (nextTopic: string) => {
    setTopic(nextTopic);
    // 입력창은 건드리지 않는다. 추천 질문은 아래 칩에서 사용자가 고른 것만 들어간다.
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const editBirth = (patch: Partial<Birth>) => {
    birthTouchedRef.current = true;
    setBirth((current) => ({ ...current, ...patch }));
  };


  const startNewChat = () => {
    const next = welcome(character);
    setMessages(next);
    persist(next, "");
    setTopic("");
    setCategory("");
    setQuestion("");
    setError("");
    setNotice("");
    setFollowUps([]);
  };

  const busyLabel = isPaying ? "결제를 확인하고 있어요" : `${CHARACTER_LABEL[character]}가 답을 정리하고 있어요`;

  // 상담을 한 번 받았으면 서버가 준 이어질 질문이, 아직이면 고른 주제의 기본 추천이 뜬다.
  // 어느 쪽이든 누른 것만 입력창에 들어간다.
  const suggestions = followUps.length > 0
    ? { label: "이어서 물어볼까요?", items: followUps }
    : { label: "이런 질문은 어떠세요?", items: SUGGESTED_QUESTIONS[topic] || [] };

  return <main className={`${styles.room} ${character === "yeoni" ? salon.room : ""}`} data-character={character}>
    <header className={`${styles.header} ${salon.header}`}>
      <button className={styles.backButton} type="button" onClick={leaveRoom} aria-label={copy.backAria}>←</button>
      <div className={styles.brand}>
        <PersonaAvatar persona={character} mood="greet" size="sm" decorative />
        <div><strong>{CHARACTER_LABEL[character]} 운명 상담</strong><span>{character === "neo" ? "판세부터 정리해 드릴게요" : "작은 마음부터 천천히 살펴봐요"}</span></div>
      </div>
      <button className={styles.resetButton} type="button" aria-label={copy.newChatAria} onClick={startNewChat}>새 상담</button>
      <Link className={salon.headerLink} href="/records/" prefetch={false}>지난 상담</Link>
      <Link className={salon.headerLink} href="/fortune-tea-house/" prefetch={false}>찻집</Link>
    </header>

    <div className={`${styles.timeline} ${salon.timeline}`} ref={timelineRef} aria-live="polite" aria-relevant="additions">
      {character === "yeoni" ? <YeoniWelcome compact /> : (
      <section className={styles.welcomeCard} aria-labelledby="fortuneChatWelcomeTitle">
        <div>
          <PriceBadge featureKey={PAID_FEATURE_KEY} prefix="연이 단독 상담 · 1회 " className={styles.priceBadge} />
          <h1 id="fortuneChatWelcomeTitle">{character === "neo" ? "무엇을 정하지 못하고 있나요?" : "오늘, 무엇이 가장 마음에 남나요?"}</h1>
          <span>한 가지 질문으로 시작해 현재의 흐름과 다음 선택을 함께 정리해요.</span>
        </div>
        <PersonaAvatar persona={character} mood="greet" size="lg" decorative />
      </section>
      )}
      {getCurrentLoadingLocale() === "ko" && <details className={styles.birthPanel}>
        <summary>상담 구성과 이용 방법 자세히 보기</summary>
        <p>질문 하나를 중심으로 현재 흐름, 반복되는 패턴과 지금 해볼 일을 정리해요. 출생정보를 입력하고 질문을 보내면 상담과 결제 안내를 이어갈 수 있어요.</p>
        <p>사주를 선택해도 연이 단독 상담으로 진행해요. 연이·네오 공동 사주 상담은 별도 상품이에요.</p>
        <p>AI가 작성하는 상담으로, 미래나 상대의 마음을 확정하지 않아요.</p>
      </details>}
      {messages.map((message) => <article key={message.id} className={`${styles.message} ${styles[message.speaker]} ${message.kind ? styles[message.kind] : ""}`}>
        {message.speaker === "assistant" ? <PersonaAvatar persona={character} mood={message.kind === "reading" ? "read" : "listen"} size="sm" decorative /> : null}
        <div className={styles.bubble}><p>{message.text}</p>{message.detail && <details><summary>자세히 보기</summary><p>{message.detail}</p></details>}
          {/* data-cd-cross-sell 은 js/core/analytics.js 의 앵커 위임이 cross_sell_click 으로 집계한다.
              🔴 리스너를 새로 달지 않는다(CLAUDE.md 코딩 원칙 6). 초융합 버튼은 세션을 넘겨야 해서 앵커가 아니다. */}
          {message.kind === "cta" && <div className={styles.actions} data-cd-cross-sell="/fortune-chat">{isInternalPath(message.ctaHref) ? <a href={message.ctaHref}>이 상담 보러 가기 <span aria-hidden>→</span></a> : null}<button type="button" onClick={beginFusion}>초융합 심층 리딩 이어가기 <span aria-hidden>→</span></button><button type="button" onClick={() => setMessages((current) => current.filter((item) => item.id !== message.id))}>여기까지 볼게요</button></div>}
        </div>
      </article>)}
      {shareDraftToken && !busy && !isPaying && <GuardianShareButton apiBase={apiBase} token={shareDraftToken} />}
      {(busy || isPaying) && <article className={`${styles.message} ${styles.assistant}`}><PersonaAvatar persona={character} mood="think" size="sm" decorative /><p className={styles.typing}><i /><i /><i /><span>{busyLabel}</span></p></article>}
      {notice && <p className={styles.ticketStatus} role="status">{notice}</p>}
    </div>

    <section data-moonlit-form="" className={styles.composer} aria-label={copy.composerAria}>
      <div className={styles.policyRow}>
        <p className={styles.policy}>{usageLabel}</p>
        {usage && <PriceBadge featureKey={PAID_FEATURE_KEY} prefix="단건 " className={styles.priceBadge} />}
      </div>

      <details className={styles.birthPanel} open={birthOpen} onToggle={(event) => setBirthOpen((event.currentTarget as HTMLDetailsElement).open)}>
        <summary>{birth.birthDate ? `생년 정보 ${birth.birthDate}${birth.birthTime ? ` ${birth.birthTime}` : " · 시간 모름"}` : "생년 정보를 알려주세요"}</summary>
        <div className={styles.birthGrid}>
          <label>생년월일<input {...birthDateTextInputProps(birth.birthDate, (nextBirthDate) => editBirth({ birthDate: nextBirthDate }))} /></label>
          <label>태어난 시각 <em>(모르면 비워두세요)</em><BirthTimeInput  value={birth.birthTime} onChange={(event) => editBirth({ birthTime: event.target.value })} /></label>
          <label>달력<select value={birth.calendarType} onChange={(event) => editBirth({ calendarType: event.target.value === "lunar" ? "lunar" : "solar" })}><option value="solar">양력</option><option value="lunar">음력</option></select></label>
          {activeCategory === "astrology" && <BirthPlaceSelect value={birth.birthPlace} onChange={(birthPlace) => editBirth({ birthPlace })} />}
          <label>성별 <em>(선택)</em><select value={birth.gender} onChange={(event) => editBirth({ gender: event.target.value as Birth["gender"] })}><option value="unknown">선택 안 함</option><option value="female">여성</option><option value="male">남성</option></select></label>
        </div>
        <SavedBirthProfilePicker calendarMode="lunar" disabled={busy} onSelect={seed => { birthTouchedRef.current = true; setBirth({birthDate:seed.birthDate || "", birthTime:seed.birthTimeUnknown ? "" : seed.birthTime || "", calendarType:seed.calendarType || "solar", gender:seed.gender === "male" || seed.gender === "female" ? seed.gender : "unknown"}); }} />
      </details>

      {suggestions.items.length > 0 && <div className={styles.followUps} aria-label={copy.followUpsAria}>
        <span>{suggestions.label}</span>
        {suggestions.items.map((item) => <button key={item} type="button" onClick={() => { setQuestion(item); window.setTimeout(() => inputRef.current?.focus(), 0); }}>{item}</button>)}
      </div>}

      <div className={styles.chips} aria-label={copy.topicChipsAria}>{TOPICS.map((item) => <button key={item} type="button" aria-pressed={topic === item} onClick={() => selectTopic(item)}>{item}</button>)}</div>
      <div className={styles.chips} aria-label={copy.categoryChipsAria}>{(Object.keys(CATEGORY_LABEL) as Category[]).map((item) => <button key={item} type="button" aria-pressed={activeCategory === item} onClick={() => { setCategory(item); if (item === "astrology" && !birth.birthPlace) setBirthOpen(true); }}>{CATEGORY_LABEL[item]}</button>)}</div>
      <div className={styles.input}>
        <input ref={inputRef} value={question} maxLength={CONCERN_MAX_LENGTH} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void send(); }} placeholder="마음에 남은 질문을 적어 주세요" aria-label={copy.questionInputAria} disabled={busy || isPaying} />
        <button type="button" onClick={() => void send()} disabled={busy || isPaying}>{busy || isPaying ? "정리 중" : "보내기"}</button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {guardianHold && !busy && <PaidNarrativeRetryPanel hold={guardianHold} onResume={() => void resumeHeldGuardian()} className={styles.retryPanel} />}
    </section>
  </main>;
}
