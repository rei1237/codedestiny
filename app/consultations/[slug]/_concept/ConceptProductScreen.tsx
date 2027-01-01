"use client";

// 컨셉 상담 상품 화면(docs/plans/concept-consult/02-framework.md 10절).
// 위에서 아래로: 그림·질문·가격 → 마스터 한마디 → 맞는 사람 → 풀이 예시 → 알게 되는 것 → 입력 → 맛보기 → 결제 전 확인 → 질문 셋 → 연관 상품.
// 버튼은 화면 아래에 고정한 하나뿐이다. 빠진 입력이 있으면 그 칸으로 데려가고, 다 찼을 때만 결제로 간다.
// 입력은 상품 정의(engines·inputs)가 정한다: 내 생일은 늘 받고, 상대 생일·고민·카드 세 장은 정의가 요구할 때만 받는다.
// 결제는 기존 장치만 부른다: 주문 의도 등록 → useCoinGate(이용권이면 바로 차감, 아니면 단건) → 생성 요청.
// 주소에 ?resultId= 가 있으면 저장된 결과를 연다(결제·생성 없음).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import BirthFields from "@/app/components/ds/BirthFields/BirthFields";
import Button from "@/app/components/ds/Button/Button";
import MasterBubble from "@/app/components/ds/MasterBubble/MasterBubble";
import { isExpertCharacterEnabled } from "@/src/features/expert-characters";
import PaywallPreview from "@/app/components/ds/PaywallPreview/PaywallPreview";
import PriceTag from "@/app/components/ds/PriceTag/PriceTag";
import ProductCard from "@/app/components/ds/ProductCard/ProductCard";
import LoginSheet from "@/app/components/auth/LoginSheet";
import type { AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { getAuthState, refreshAuth, useAuthStore } from "@/app/_lib/auth-store";
import { readSubscriptionSnapshotForUser } from "@/app/_lib/billing-client";
import { registerPaidNarrativeIntent } from "@/app/_lib/oracle-delivery";
import { lookupServerCoinPrice } from "@/app/_lib/serviceCoinPrice";
import { classifyKnownPaymentFailureStage, paymentFailureStageCopy, paymentStageForbidsRepay, readPaymentFailureStage, type PaymentFailureInput, type PaymentFailureStage } from "@/app/_lib/payment-failure-stage";
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { useServerPrice } from "@/app/hooks/useServerPrice";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { resolvePassApplicability } from "@/lib/catalog/benefit-eligibility.mjs";
import { trackDiscovery, trackEvent } from "@/lib/analytics";
import { decideCheckoutAuth } from "@/lib/catalog/checkout-auth-gate";
import { questionPoster } from "@/lib/catalog/question-shelf.mjs";
import { conceptFeatureKey, conceptInputs, getConceptProduct } from "@/lib/concept-consult/registry.mjs";
import { EGYPT_POSITIONS } from "@/lib/concept-consult/egypt-deck.mjs";
import { consultationSafetyCode, consultationSafetyMessages } from "@/lib/fortune/toss-consultation-safety.mjs";
import { conceptPriceKRW, followUpLimit } from "@/lib/concept-consult/tiers.mjs";
import { dayMasterOf, dayMasterSentence } from "@/lib/saju/plain-terms.mjs";
import { CURRENT_PASS_PLANS } from "@/lib/payment/pass-policy.js";
import ConceptResultView, { ConceptResultHead } from "./ConceptResultView";
import EgyptCardDraw from "./EgyptCardDraw";
import { createConceptApi, toConceptPartner, toConceptProfile, type ConceptApi, type ConceptCard, type ConceptFact, type ConceptInput, type ConceptProfile, type ConceptProgress } from "./concept-api";
import { useLocale } from "@/lib/i18n/useT";
import { conceptPrompts } from "@/lib/marketing/story-prompts.mjs";
import { useConceptText } from "./concept-text";
import { detailTheme } from "../../detail-theme";
import styles from "./concept.module.css";
import { FengShuiStory } from "./FengShuiArt";
import home from "./feng-shui.module.css";

const DRAFT_TTL_MS = 30 * 60 * 1000;
// 고민 글자 수는 서버(worker/lib/concept-consult/evidence/egypt.js)와 같다. 넘는 글은 서버가 잘라 쓰므로 입력에서 먼저 막는다.
const QUESTION_MAX = 200;
const QUESTION_MIN = 2;
// 화면 폭은 560px 한 열이다(concept.module.css .page).
const POSTER_SIZES = "(max-width: 560px) 100vw, 560px";
// 오류 문구가 그려진 뒤에 옮긴다. 먼저 옮기면 생기거나 사라진 문구 높이만큼 자리가 어긋난다.
const goTo = (id: string) => requestAnimationFrame(() => {
  const section = document.getElementById(id);
  if (!section) return;
  const wrong = section.querySelector<HTMLElement>('[aria-invalid="true"]');
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  (wrong || section).scrollIntoView({ block: wrong ? "center" : "start", behavior });
  const field = wrong?.matches("fieldset") ? wrong.querySelector<HTMLElement>("input") : wrong || section.querySelector<HTMLElement>('input[type="text"], textarea') || section.querySelector<HTMLElement>("button");
  field?.focus({ preventScroll: true });
});
// 상품마다 이어서 볼 기존 상담 한 곳. 표에 없으면 연애 비책으로 잇는다.
const LOVE_SECRET = { href: "/consultations/love-secret/", image: { src: "/images/service-introductions/love-secret-ai-640.webp", width: 640, height: 427 } };
const RELATED: Record<string, typeof LOVE_SECRET> = {
  "feng-shui": { href: "/consultations/life-book/", image: { src: "/images/service-introductions/life-book-ai-640.webp", width: 640, height: 427 } },
  "money-bowl": { href: "/consultations/new-year/", image: { src: "/images/service-introductions/new-year-ai-640.webp", width: 640, height: 427 } },
  "success-path": { href: "/consultations/life-golden-map/", image: { src: "/images/home/explore-v2/life-golden-map-640.webp", width: 640, height: 426 } },
  "slump-reading": { href: "/consultations/compatibility/", image: { src: "/images/home/explore-v2/compatibility-640.webp", width: 640, height: 426 } },
  "noble-and-foe": { href: "/consultations/compatibility/", image: { src: "/images/home/explore-v2/compatibility-640.webp", width: 640, height: 426 } },
  "egypt-oracle": { href: "/tarot/mindscan/", image: { src: "/images/service-introductions/tarot-mindscan-640.webp", width: 640, height: 427 } },
};

type View = { kind: "product" } | { kind: "result"; key: string; start: () => Promise<ConceptProgress>; initial: ConceptProgress | null };
type Preview = { state: "idle" | "loading" | "error" } | { state: "ready"; facts: ConceptFact[] };

/** 보유 이용권이 이 결제를 전액 덮는지(표시용). 모르면 덮는다고 말하지 않는다. 실제 판정은 버튼을 누른 뒤 서버가 한다. */
function usePassCovers(featureKey: string, priceKRW: number) {
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    const snapshot = readSubscriptionSnapshotForUser();
    if (!snapshot || snapshot.state !== "active" || snapshot.stale) return;
    const remaining = snapshot.monthlySpendRemainingCoin;
    const plan = (CURRENT_PASS_PLANS as Record<string, { monthlyLimitCoin: number } | undefined>)[snapshot.tier];
    if (!plan || typeof remaining !== "number" || !Number.isFinite(remaining)) return;
    if (snapshot.passLimitCoin && Math.ceil(priceKRW / 100) > snapshot.passLimitCoin) return;
    setCovers(resolvePassApplicability({ featureKey, priceKRW, pass: { tier: snapshot.tier, usedCoinThisMonth: Math.max(0, plan.monthlyLimitCoin - remaining) } }).applies);
  }, [featureKey, priceKRW]);
  return covers;
}

type Product = NonNullable<ReturnType<typeof getConceptProduct>> & { engines?: readonly string[]; inputs?: readonly string[]; optionalBirthTime?: boolean; retired?: boolean; successor?: string };
type Draft = { seed: AiPrefillSeed; partnerSeed: AiPrefillSeed; question: string; cards: ConceptCard[] };
type InputSection = "concept-input" | "concept-partner" | "concept-question" | "concept-cards";
const dated = (value?: string) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
const isEmptyDraft = (draft: Draft) => ![draft.seed, draft.partnerSeed].some((seed) => Object.values(seed).some(Boolean)) && !draft.question && !draft.cards.length;
/** product 는 개발 확인 화면이 아직 등록되지 않은 상품 정의를 넣는 길이다. 서비스 화면은 등록소에서만 찾는다. */
type ScreenProps = { productId: string; api?: ConceptApi; product?: Product };

export default function ConceptProductScreen(props: ScreenProps) {
  const product = props.product || getConceptProduct(props.productId);
  return product ? <ConceptScreen {...props} product={product} /> : null;
}

function ConceptScreen({ productId, api: injected, product }: ScreenProps & { product: Product }) {
  const featureKey = conceptFeatureKey(productId);
  const engines = product.engines || [];
  const inputs = conceptInputs(product) as readonly string[];
  // 서버(worker/routes/concept-consult.js conceptInput)와 같은 기준이다.
  const needsGender = engines.includes("saju") || engines.includes("ziwei");
  const isHome = productId === "feng-shui";
  // 판매를 마친 상품은 이미 산 결과만 연다. 새로 온 사람이 갈 곳(뒤를 이은 상담)이 있으면 그 주소.
  const retiredTo = product.retired && product.successor ? `/consultations/${product.successor}/` : "";
  const needsTime = engines.includes("ziwei") && !product.optionalBirthTime;
  const asksPartner = inputs.includes("partner");
  const asksQuestion = inputs.includes("question");
  const asksCards = inputs.includes("cards");
  const prefix = product.nameKey.replace(/\.name$/, "");
  const draftKey = `cd_concept_draft:${productId}`;
  const t = useConceptText();
  const ko = useLocale() === "ko";
  const copy = ko ? conceptPrompts[productId] : undefined;
  const edit = (part:string) => copy ? { "data-cd-copy": "detail."+productId+"."+part, suppressHydrationWarning:true } : {};
  const lead = copy ? <span {...edit("intro")}>{copy[2]}</span> : t(`${prefix}.lead`);
  // 상품이 따로 적어 둔 문구가 있으면 그것을, 없으면 공용 문구를 쓴다(사주를 쓰지 않는 상품의 입력·맛보기 안내).
  const ui = (key: string) => t(`${prefix}.${key}`) || t(`concept.ui.${key}`);
  const api = useMemo(() => injected || createConceptApi(productId), [injected, productId]);
  const auth = useAuthStore();
  const authed = auth.authReady && auth.isAuthenticated;
  const { ensurePaidAccess } = useCoinGate();
  const passCovers = usePassCovers(featureKey, conceptPriceKRW(product));
  const price = useServerPrice({ featureKey });

  const [seed, setSeed] = useState<AiPrefillSeed>({});
  const [partnerSeed, setPartnerSeed] = useState<AiPrefillSeed>({});
  const [question, setQuestion] = useState("");
  const [cards, setCards] = useState<ConceptCard[]>([]);
  // 오류는 저장하지 않고 매번 계산한다. 칸을 고치면 그 칸의 오류가 바로 사라진다. 여기에는 오류를 보여도 되는 구역만 적는다.
  const [checked, setChecked] = useState<readonly InputSection[]>([]);
  const [unsafe, setUnsafe] = useState("");
  const [view, setView] = useState<View>({ kind: "product" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [stage, setStage] = useState<PaymentFailureStage | null>(null);
  const [sheet, setSheet] = useState(false);
  const [preview, setPreview] = useState<Preview>({ state: "idle" });
  // 결제했지만 아직 다 쓰지 못한 풀이. 창을 닫았다 돌아온 사람이 같은 상담을 다시 사지 않게 먼저 잇는다.
  const [unfinished, setUnfinished] = useState("");
  const [previous, setPrevious] = useState("");
  const request = useRef({ input: "", id: "" });
  const visited = useRef(new Set<InputSection>());
  const drafted = useRef(false);
  // 측정은 상품 키만 보낸다(생일·고민·주문 번호 없음). 결제 시작·완료는 공용 결제 경로가 같은 키로 이미 보낸다.
  const counted = useRef({ arrived: false, input: false });
  // 시각을 모른다고 직접 선택한 경우만 자미두수를 생략한다. 입력 중인 시각으로 주문하지 않는다.
  const timePending = product.optionalBirthTime && !seed.birthTime && !seed.birthTimeUnknown;
  const profile = useMemo(() => timePending ? null : toConceptProfile(seed, { gender: needsGender, time: needsTime }), [seed, needsGender, needsTime, timePending]);
  const profileJson = profile ? JSON.stringify(profile) : "";
  const partner = useMemo(() => (asksPartner ? toConceptPartner(partnerSeed) : null), [asksPartner, partnerSeed]);
  const asked = question.trim();
  // 결제 전 등록·생성 요청·결제 복귀가 모두 이 한 묶음을 보낸다. 빠진 입력이 있으면 null.
  const input = useMemo<ConceptInput | null>(() => {
    if (!profile || (asksPartner && !partner) || (asksQuestion && [...asked].length < QUESTION_MIN) || (asksCards && cards.length !== EGYPT_POSITIONS.length)) return null;
    return { profile, ...(partner ? { partner } : {}), ...(asksQuestion ? { question: asked } : {}), ...(asksCards ? { cards } : {}) };
  }, [profile, partner, asked, cards, asksPartner, asksQuestion, asksCards]);
  const inputJson = input ? JSON.stringify(input) : "";

  const forgetDraft = useCallback(() => {
    try { window.sessionStorage.removeItem(draftKey); } catch { /* 저장소를 못 쓰면 지울 것도 없다 */ }
  }, [draftKey]);
  const showResult = useCallback((key: string, start: () => Promise<ConceptProgress>, initial: ConceptProgress | null = null) => {
    forgetDraft();
    setView({ kind: "result", key, start, initial });
  }, [forgetDraft]);
  const rememberResult = useCallback((resultId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("resultId", resultId);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }, []);

  useEffect(() => {
    if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {});
    const resultId = new URLSearchParams(window.location.search).get("resultId");
    if (resultId) { showResult(resultId, () => api.open(resultId)); return; }
    if (!counted.current.arrived) {
      counted.current.arrived = true;
      trackDiscovery("view_item", { itemId: featureKey, itemListId: "landing", intentId: "consultation" });
    }
    // 로그인·결제창·뒤로가기로 자리를 떴던 사람의 입력을 되살린다. 자동 결제는 없다 — 버튼은 본인이 다시 누른다.
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(draftKey) || "null") as ({ at?: number; counted?: boolean } & Partial<Draft>) | null;
      if (saved?.seed && Date.now() - Number(saved.at) < DRAFT_TTL_MS) {
        counted.current.input = saved.counted === true;
        setSeed(saved.seed);
        if (saved.partnerSeed) setPartnerSeed(saved.partnerSeed);
        if (typeof saved.question === "string") setQuestion(saved.question);
        if (Array.isArray(saved.cards)) setCards(saved.cards);
      }
    } catch { /* 저장소를 못 쓰면 다시 입력받는다 */ }
  }, [api, draftKey, featureKey, showResult]);

  // 미완성 주문은 우선 이어 주고, 완료한 풍수 상담은 본인이 링크를 선택할 때만 다시 연다.
  useEffect(() => {
    if (retiredTo && auth.authReady && !auth.isAuthenticated && view.kind === "product" && !new URLSearchParams(window.location.search).has("resultId")) { window.location.replace(retiredTo); return undefined; }
    if (!authed || view.kind !== "product") { setPrevious(""); return undefined; }
    let alive = true;
    api.latest().then((found) => {
      if (!alive) return;
      setUnfinished(found && !found.result ? found.resultId : "");
      if (retiredTo) {
        // 판매를 마친 상품: 산 사람은 저장된 결과로, 나머지는 뒤를 이은 상담으로 보낸다.
        if (found) { rememberResult(found.resultId); showResult(found.resultId, () => api.open(found.resultId)); }
        else window.location.replace(retiredTo);
        return;
      }
      if (isHome && found?.result) setPrevious(found.resultId);
    }).catch(() => { /* 못 읽으면 새 상담 화면 그대로 */ });
    return () => { alive = false; };
  }, [api, authed, auth.authReady, auth.isAuthenticated, view.kind, isHome, retiredTo, rememberResult, showResult]);

  // 입력이 처음 다 찬 순간을 한 번 센다. 로그인·결제창에서 돌아와 되살린 입력은 다시 세지 않는다.
  useEffect(() => {
    if (!inputJson || counted.current.input) return;
    counted.current.input = true;
    trackEvent("concept_input_complete", { item_id: featureKey });
  }, [featureKey, inputJson]);

  // 입력할 때마다 이 탭에만 적어 둔다(30분). 되살리기 전의 빈 상태로는 덮어쓰지 않는다.
  useEffect(() => {
    if (view.kind === "result") return;
    const draft: Draft = { seed, partnerSeed, question, cards };
    if (isEmptyDraft(draft)) { if (drafted.current) forgetDraft(); return; }
    drafted.current = true;
    try { window.sessionStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), counted: counted.current.input, ...draft })); } catch { /* 저장 실패는 재입력으로 이어진다 */ }
  }, [view.kind, seed, partnerSeed, question, cards, draftKey, forgetDraft]);
  useEffect(() => { setUnsafe(""); }, [question]);
  // 입력을 바꾸면 지난 안내를 지운다. 이미 결제됐거나 결과를 모르는 단계는 남긴다 — 다시 결제하지 않게.
  useEffect(() => { if (!paymentStageForbidsRepay(stage)) { setNotice(""); setStage(null); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [inputJson]);

  // 맛보기: 로그인한 사람의 입력이 갖춰지면 근거 사실만 계산해 온다. LLM 호출이 아니다.
  useEffect(() => {
    if (!authed || !profileJson) { setPreview({ state: "idle" }); return undefined; }
    let alive = true;
    setPreview({ state: "loading" });
    const timer = setTimeout(() => {
      api.preview(JSON.parse(profileJson) as ConceptProfile)
        .then((facts) => { if (alive) setPreview({ state: "ready", facts }); })
        .catch(() => { if (alive) setPreview({ state: "error" }); });
    }, 400);
    return () => { alive = false; clearTimeout(timer); };
  }, [api, authed, profileJson]);

  // 결제창에서 돌아온 문서는 새 문서다. 서술자에 실어 둔 입력으로 생성 요청만 다시 보낸다(게이트를 다시 타지 않는다).
  const buildResume = usePaidResume(featureKey, async (args) => {
    const paid = unpackPaidResumeArg<ConceptInput>(args.input);
    const requestId = typeof args.requestId === "string" ? args.requestId : "";
    if (!paid || !requestId) return false;
    try {
      showResult(requestId, () => api.start(requestId, paid), await api.start(requestId, paid));
      return true;
    } catch { return false; }
  });

  // 무엇이 비었는지. 서버(conceptInput)와 같은 기준이고, 칸은 찼는데 날짜가 맞지 않으면 생년월일 칸으로 돌려보낸다.
  const genderOk = !needsGender || seed.gender === "male" || seed.gender === "female";
  const timeOk = !timePending && (!needsTime || Boolean(seed.birthTime && seed.birthTimeUnknown !== true));
  const missing = {
    birthDate: !dated(seed.birthDate) || (!profile && genderOk && timeOk),
    gender: !genderOk,
    time: !timeOk,
    partner: asksPartner && !partner,
    question: asksQuestion && [...asked].length < QUESTION_MIN,
    cards: asksCards && cards.length !== EGYPT_POSITIONS.length,
  };
  const nextSection: InputSection = !profile ? "concept-input" : missing.partner ? "concept-partner" : missing.question ? "concept-question" : "concept-cards";
  const need = (section: InputSection, isMissing: boolean, key: string) => (isMissing && checked.includes(section) ? t(`concept.ui.${key}`) : undefined);
  const errors = {
    birthDate: need("concept-input", missing.birthDate, "needBirth"),
    gender: need("concept-input", missing.gender, "needGender"),
    time: timePending && checked.includes("concept-input") ? ui("needTime") : need("concept-input", missing.time, "needTime"),
    partner: need("concept-partner", missing.partner, "needPartnerBirth"),
    question: need("concept-question", missing.question, "needQuestion") || unsafe || undefined,
    cards: need("concept-cards", missing.cards, "needCards"),
  };

  // 결제가 멈춘 까닭을 취소·거절·확인 중으로 나눠 말한다. 모르는 까닭은 받은 문장을 그대로 쓴다.
  const stopWith = (cause: PaymentFailureInput & { message?: string }) => {
    const known = readPaymentFailureStage(cause) || classifyKnownPaymentFailureStage(cause);
    const copy = known ? paymentFailureStageCopy(known) : null;
    setStage(known);
    setNotice(copy ? `${copy.title}\n${copy.message}` : cause.message || t("concept.ui.payStopped"));
  };

  /** 고정 버튼 하나의 행동. 처음 데려갈 때는 안내만 하고, 이미 다녀왔거나 적다 만 구역이면 무엇이 빠졌는지 말한다. */
  const press = () => {
    if (busy) return;
    if (unfinished) { showResult(unfinished, () => api.open(unfinished)); return; }
    if (input) { void pay(input); return; }
    const begun = { "concept-input": Object.values(seed).some(Boolean), "concept-partner": Object.values(partnerSeed).some(Boolean), "concept-question": Boolean(question), "concept-cards": cards.length > 0 }[nextSection];
    if (begun || visited.current.has(nextSection)) setChecked((now) => (now.includes(nextSection) ? now : [...now, nextSection]));
    visited.current.add(nextSection);
    goTo(nextSection);
  };

  const pay = async (input: ConceptInput) => {
    setNotice("");
    setStage(null);
    // 위기 신호나 위험한 방법을 묻는 글은 결제 전에 안내만 한다. 서버도 같은 기준으로 한 번 더 막는다.
    const safety = asksQuestion ? consultationSafetyCode(asked) : null;
    if (safety) {
      setUnsafe((consultationSafetyMessages as Record<string, string>)[safety]);
      goTo("concept-question");
      return;
    }
    setBusy(true);
    try {
      let decision = decideCheckoutAuth(getAuthState());
      if (decision === "refresh") {
        try { await refreshAuth({ silent: true }); } catch { /* 아래에서 다시 시도로 안내 */ }
        decision = decideCheckoutAuth(getAuthState());
      }
      if (decision === "login") { setSheet(true); return; }
      if (decision !== "proceed") { setNotice(t("concept.ui.authRetry")); return; }

      // 같은 입력으로 다시 누르면 같은 주문 번호를 쓴다(서버가 한 번만 만든다).
      if (request.current.input !== inputJson) {
        request.current = { input: inputJson, id: `${featureKey}:req:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` };
      }
      const requestId = request.current.id;
      const run = () => showResult(requestId, () => api.start(requestId, input));
      const prepared = await registerPaidNarrativeIntent(featureKey, { requestId, ...input });
      if (prepared.alreadyPaid) { run(); return; }
      const paid = await ensurePaidAccess({
        featureKey, requestId, cost: lookupServerCoinPrice(featureKey), reason: t(product.nameKey),
        resume: buildResume({ requestId, input: packPaidResumeArg(input) }),
      });
      if (paid.ok) { run(); return; }
      if (paid.code === "AUTH_REQUIRED") { setSheet(true); return; }
      stopWith(paid);
    } catch (error) {
      stopWith((error || {}) as PaymentFailureInput & { message?: string });
    } finally { setBusy(false); }
  };

  const link = RELATED[productId] || LOVE_SECRET;
  const related = (
    <section className={styles.section} aria-labelledby="concept-related">
      <h2 id="concept-related" className={styles.sectionTitle}>{t("concept.ui.relatedHeading")}</h2>
      <ProductCard title={t(`${prefix}.relatedTitle`)} question={t(`${prefix}.relatedLine`)} href={link.href} image={{ ...link.image, alt: "" }} />
    </section>
  );
  // 이 주소에는 사이트 머리말과 탭바가 없다. 다른 상담 상세와 같은 두 곳으로 돌아갈 길을 둔다.
  const nav = (
    <nav className={styles.nav} aria-label={t("concept.ui.navLabel")}>
      <a className={styles.link} href="/">{t("concept.ui.navHome")}</a>
      <a className={styles.link} href="/records/">{t("concept.ui.navRecords")}</a>
    </nav>
  );
  if (view.kind === "result") {
    return (
      <main className={styles.page} data-concept-product={productId} data-cd-master={product.master}>
        {nav}
        <ConceptResultHead t={t} product={product} />
        <ConceptResultView key={view.key} featureKey={featureKey} api={api} t={t} prefix={prefix} master={product.master} productId={productId} start={view.start} initial={view.initial} onResultId={rememberResult} footer={related} />
      </main>
    );
  }

  // 일간은 한자 한 글자로 오므로 자연의 모습으로 풀어 보인다.
  const factLine = (fact: ConceptFact) => {
    const row = ko && fact.id === "dayMaster" ? dayMasterOf(fact.value) : null;
    return row ? `${row.name}. ${dayMasterSentence(row)}` : fact.value;
  };
  const titles = product.chapters.map((chapter: { titleKey: string }) => t(chapter.titleKey));
  const facts = preview.state === "ready" ? preview.facts.map((fact) => ({ title: t(`concept.ui.fact${fact.id[0].toUpperCase()}${fact.id.slice(1)}`) || fact.label, line: factLine(fact) })) : [];
  const previewNote = !authed ? ui("previewLogin") : !profile ? ui(needsTime ? "previewNeedInputTime" : "previewNeedInput")
    : preview.state === "loading" ? ui("previewLoading") : preview.state === "error" ? t("concept.ui.previewError") : "";
  const poster = questionPoster(productId);
  // 이어 묻기가 없는 상품은 첫 화면에 장 수만 적고, 결제 전 확인 칸에서 없다고 밝힌다.
  const followUps = followUpLimit(product);
  const countLine = t(followUps ? "concept.ui.countLine" : "concept.ui.countChapters", { chapters: titles.length, followUps });
  const checkLine = followUps ? countLine : t("concept.ui.countNoFollow", { chapters: titles.length });
  // 상품에 문구가 없으면(그림 없는 상품) 그 구역을 그리지 않는다.
  const fits = [1, 2, 3].map((n) => t(`${prefix}.fit${n}`)).filter(Boolean);
  const sample = t(`${prefix}.sample.body`).split("\n\n").filter(Boolean);
  const timeAnswer = needsTime ? "faqTimeRequiredA" : asksPartner ? "faqTimePairA" : needsGender ? "faqTimeOptionalA" : "faqTimeNoneA";
  const faqs = [["faqTimeQ", timeAnswer], ["faqWhereQ", "faqWhereA"]];
  if (copy?.[6] !== "novice") faqs.unshift(["faqNoviceQ", "faqNoviceA"]);
  const settled = paymentStageForbidsRepay(stage);
  const action = busy ? t("concept.ui.ctaBusy")
    : settled ? paymentFailureStageCopy(stage as PaymentFailureStage).action
      : unfinished ? t("concept.ui.ctaResume")
      : !profile ? ui("ctaStart")
        : missing.partner ? t("concept.ui.ctaPartner") : missing.question ? t("concept.ui.ctaQuestion") : missing.cards ? t("concept.ui.ctaCards")
          : passCovers ? t("concept.ui.ctaPassStart") : price.label ? t("concept.ui.ctaPay", { price: price.label }) : t("concept.ui.ctaPayUnknown");

  // 판매를 마친 상품에는 입력과 결제를 두지 않는다. 산 결과가 있으면 위에서 바로 열린다.
  if (retiredTo) return (
    <main className={styles.page} data-concept-product={productId} data-retired="">
      {nav}
      <section className={styles.section}>
        <h1 className={styles.sectionTitle}>{t(`${prefix}.name`)}</h1>
        <p>{t(`${prefix}.lead`)}</p>
        <a className={styles.link} href={retiredTo}>{t("concept.successPath.name")}</a>
      </section>
    </main>
  );

  return (
    <main data-portrait={copy ? productId : undefined} className={`${styles.page}${isHome ? ' ' + home.detail : ''}${ko ? ' moon-paper-field' : ''}`} data-concept-product={productId} data-cd-master={product.master}
      data-moon-detail={ko ? 'concept' : undefined} data-moon-theme={ko ? detailTheme(productId) : undefined}>
      {nav}
      {copy && <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>}
      <header className={isHome ? home.cover : poster ? styles.hero : styles.head} data-moon-cover="">
        {isHome ? (
          <img src="/images/feng-shui/cover.webp" width={1080} height={720} alt={t(`${prefix}.posterAlt`)} fetchPriority="high" decoding="async" />
        ) : poster ? (
          <picture>
            <source type="image/avif" srcSet={poster.avif} sizes={POSTER_SIZES} />
            <img src={poster.src} srcSet={poster.webp} sizes={POSTER_SIZES} width={poster.width} height={poster.height} style={poster.focus ? { "--hero-focus": poster.focus } as CSSProperties : undefined} alt={t(`${prefix}.posterAlt`)} fetchPriority="high" decoding="async" />
          </picture>
        ) : null}
        <div className={styles.headText}>
          <p className={styles.name}>{t(product.nameKey)}</p>
          <h1 className={styles.question} {...edit("title")}>{copy?.[1] ?? t(product.questionKey)}</h1>
          {/* 첫 화면에서 얼마에 무엇을 받는지 보인다. 결제 전 확인 칸의 금액은 그대로 둔다. */}
          <p className={styles.meta}>
            <PriceTag featureKey={featureKey} passCovers={passCovers} />{" "}
            <span>{countLine}</span>
          </p>
          {previous ? <a className={styles.link} href={`?resultId=${encodeURIComponent(previous)}`}>{ui("reopen")}</a> : null}
        </div>
      </header>
      {/* 표정 그림이 없는 마스터(네오)는 말풍선 대신 글만 싣는다. */}
      {isHome ? (
        <>
          <p className={home.intro}><strong>{ui("masters")}</strong>{lead}</p>
          <FengShuiStory t={t} />
        </>
      ) : isExpertCharacterEnabled(product.master as never)
        ? <MasterBubble master={product.master as never}>{lead}</MasterBubble>
        : <p className={styles.lead}>{lead}</p>}

      {fits.length ? (
        <section className={styles.section} aria-labelledby="concept-fit">
          <h2 id="concept-fit" className={styles.sectionTitle}>{t("concept.ui.fitTitle")}</h2>
          <ul className={styles.fits}>{fits.map((line, i) => <li key={line} {...edit("fit"+(i+1))}>{line}</li>)}</ul>
        </section>
      ) : null}

      {sample.length ? (
        <section className={styles.section} aria-labelledby="concept-sample">
          <h2 id="concept-sample" className={styles.sectionTitle}>{t("concept.ui.sampleTitle")}</h2>
          <div className={styles.sample}>
            <h3 className={styles.label}>{t(`${prefix}.sample.title`)}</h3>
            {sample.map((line) => <p key={line} className={styles.para}>{line}</p>)}
          </div>
          <p className={styles.note}>{ui(asksPartner ? "samplePairNote" : "sampleNote")}</p>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="concept-learn">
        <h2 id="concept-learn" className={styles.sectionTitle}>{t("concept.ui.learnTitle")}</h2>
        <ol className={isHome ? `${styles.learn} ${home.contents}` : styles.learn}>{titles.map((title: string, i:number) => <li key={title} {...edit(product.chapters[i].titleKey.slice(prefix.length+1))}>{title}</li>)}</ol>
        <p className={styles.note}>{t(`${prefix}.diff`)}</p>
      </section>

      <section id="concept-input" className={styles.section} aria-labelledby="concept-input-title">
        <h2 id="concept-input-title" className={styles.sectionTitle}>{ui("inputTitle")}</h2>
        {isHome ? (
          <>
            <p className={styles.note}>{ui("timeNote")}</p>
            <p className={styles.note}>{ui("privacy")}{" "}<a className={styles.link} href="/privacy-policy/">{ui("privacyLink")}</a></p>
          </>
        ) : null}
        {needsTime ? <p className={styles.note}>{t("concept.ui.timeRequiredNote")}</p> : null}
        <BirthFields value={seed} onChange={setSeed} fields={needsGender ? ["gender", "calendar", "time"] : ["calendar"]} timeRequired={needsTime}
          errors={{ birthDate: errors.birthDate, gender: errors.gender, time: errors.time }}
          timeNote={needsTime && seed.birthTimeUnknown ? (
            <p className={styles.note}>
              {t("concept.ui.timeWhy")}{" "}
              <a className={styles.link} href="/consultations/nine-charm/">{t("concept.ui.timeAlternative", { name: t("concept.nineCharm.name") })}</a>
            </p>
          ) : null} />
      </section>

      {asksPartner ? (
        <section id="concept-partner" className={styles.section} aria-labelledby="concept-partner-title">
          <h2 id="concept-partner-title" className={styles.sectionTitle}>{t("concept.ui.partnerTitle")}</h2>
          <p className={styles.note}>{t("concept.ui.partnerNote")}</p>
          <BirthFields partner value={partnerSeed} onChange={setPartnerSeed} fields={["calendar"]} errors={{ birthDate: errors.partner }} />
        </section>
      ) : null}

      {asksQuestion ? (
        <section id="concept-question" className={styles.section} aria-labelledby="concept-question-title">
          <h2 id="concept-question-title" className={styles.sectionTitle}>{t("concept.ui.questionTitle")}</h2>
          <label className={styles.note} htmlFor="concept-question-text">{t("concept.ui.questionLabel")}</label>
          <textarea id="concept-question-text" className={styles.textarea} rows={3} maxLength={QUESTION_MAX} value={question}
            placeholder={t("concept.ui.questionExample")} aria-invalid={errors.question ? true : undefined}
            aria-describedby={errors.question ? "concept-question-error" : undefined} onChange={(event) => setQuestion(event.target.value)} />
          {errors.question ? <p id="concept-question-error" className={styles.alert} role="alert">{errors.question}</p> : null}
        </section>
      ) : null}

      {asksCards ? (
        <section id="concept-cards" className={styles.section} aria-labelledby="concept-cards-title">
          <h2 id="concept-cards-title" className={styles.sectionTitle}>{t("concept.ui.cardsTitle")}</h2>
          <EgyptCardDraw value={cards} onChange={setCards} t={t} prefix={prefix} error={errors.cards} />
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="concept-preview">
        <h2 id="concept-preview" className={styles.sectionTitle}>{ui("previewTitle")}</h2>
        {previewNote ? <p className={styles.note} role="status">{previewNote}</p> : null}
        {facts.length ? <PaywallPreview facts={facts} lockedChapters={[]} /> : null}
      </section>

      <section className={styles.section} aria-labelledby="concept-check">
        <h2 id="concept-check" className={styles.sectionTitle}>{t("concept.ui.checkTitle")}</h2>
        <dl className={styles.check}>
          <div><dt>{t("concept.ui.checkProduct")}</dt><dd>{t(product.nameKey)}</dd></div>
          <div><dt>{t("concept.ui.checkGets")}</dt><dd>{checkLine}</dd></div>
          <div><dt>{t("concept.ui.checkAmount")}</dt><dd><PriceTag featureKey={featureKey} passCovers={passCovers} /></dd></div>
          <div><dt>{t("concept.ui.checkMethods")}</dt><dd>{t(passCovers ? "concept.ui.checkMethodsPass" : "concept.ui.checkMethodsValue")}</dd></div>
        </dl>
        <p className={styles.note}>{t("concept.ui.refundPromise")}{" "}<a className={styles.link} href="/refund-policy/">{t("concept.ui.refundLink")}</a></p>
      </section>

      <section className={styles.section} aria-labelledby="concept-faq">
        <h2 id="concept-faq" className={styles.sectionTitle}>{t("concept.ui.faqTitle")}</h2>
        <div className={styles.faq}>
          {copy && <details><summary><span {...edit("question")}>{copy[4]}</span></summary><p className={styles.para} {...edit("answer")}>{copy[5]}</p></details>}
          {faqs.map(([q, a]) => <details key={q}><summary>{t(`concept.ui.${q}`)}</summary><p className={styles.para}>{isHome && q === "faqTimeQ" ? ui("timeNote") : ui(a)}</p></details>)}
        </div>
        <p className={styles.note}>{t("concept.ui.trust")}</p>
      </section>

      {related}

      <div className={styles.startBar}>
        {notice ? <p className={styles.alert} role="alert" data-payment-stage={stage || undefined}>{notice}</p>
          : unfinished ? <p className={styles.resume}>{t("concept.ui.resumeNote")} <button type="button" className={styles.link} onClick={() => { request.current = { input: "", id: "" }; setUnfinished(""); }}>{t("concept.ui.startNew")}</button></p> : null}
        <Button tier="primary" size="lg" block loading={busy} href={settled ? "/records/" : undefined} data-concept-pay onClick={press}>{copy && !busy && !settled && !unfinished && !profile ? <span {...edit("cta")}>{copy[3]}</span> : action}</Button>
      </div>

      <LoginSheet open={sheet} productTitle={t(product.nameKey)} nextPath={`/consultations/${productId}/`} onClose={() => setSheet(false)} />
    </main>
  );
}
