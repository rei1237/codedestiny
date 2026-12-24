"use client";

// 컨셉 상담 상품 화면(docs/plans/concept-consult/02-framework.md 10절).
// 위에서 아래로: 질문 → 마스터 한마디 → 알게 되는 것 → 입력 → 맛보기 → 가격 → 결제 버튼 하나 → 차이 한 줄 → 연관 상품.
// 입력은 상품 정의(engines·inputs)가 정한다: 내 생일은 늘 받고, 상대 생일·고민·카드 세 장은 정의가 요구할 때만 받는다.
// 결제는 기존 장치만 부른다: 주문 의도 등록 → useCoinGate(이용권이면 바로 차감, 아니면 단건) → 생성 요청.
// 주소에 ?resultId= 가 있으면 저장된 결과를 연다(결제·생성 없음).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { resolvePassApplicability } from "@/lib/catalog/benefit-eligibility.mjs";
import { decideCheckoutAuth } from "@/lib/catalog/checkout-auth-gate";
import { conceptFeatureKey, conceptInputs, getConceptProduct } from "@/lib/concept-consult/registry.mjs";
import { EGYPT_POSITIONS } from "@/lib/concept-consult/egypt-deck.mjs";
import { consultationSafetyCode, consultationSafetyMessages } from "@/lib/fortune/toss-consultation-safety.mjs";
import { CONCEPT_TIERS, followUpLimit } from "@/lib/concept-consult/tiers.mjs";
import { CURRENT_PASS_PLANS } from "@/lib/payment/pass-policy.js";
import ConceptResultView from "./ConceptResultView";
import EgyptCardDraw from "./EgyptCardDraw";
import { createConceptApi, toConceptPartner, toConceptProfile, type ConceptApi, type ConceptCard, type ConceptFact, type ConceptInput, type ConceptProfile, type ConceptProgress } from "./concept-api";
import { useConceptText } from "./concept-text";
import styles from "./concept.module.css";

const DRAFT_TTL_MS = 30 * 60 * 1000;
// 고민 글자 수는 서버(worker/lib/concept-consult/evidence/egypt.js)와 같다. 넘는 글은 서버가 잘라 쓰므로 입력에서 먼저 막는다.
const QUESTION_MAX = 200;
const QUESTION_MIN = 2;
// 상품마다 이어서 볼 기존 상담 한 곳. 표에 없으면 연애 비책으로 잇는다.
// 오류 문구가 그려진 뒤에 올린다. 먼저 올리면 생기거나 사라진 문구 높이만큼 자리가 어긋난다.
const scrollToSection = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
const LOVE_SECRET = { href: "/consultations/love-secret/", image: { src: "/images/service-introductions/love-secret-ai-640.webp", width: 640, height: 427 } };
const RELATED: Record<string, typeof LOVE_SECRET> = {
  "money-bowl": { href: "/consultations/new-year/", image: { src: "/images/service-introductions/new-year-ai-640.webp", width: 640, height: 427 } },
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

type Product = NonNullable<ReturnType<typeof getConceptProduct>> & { engines?: readonly string[]; inputs?: readonly string[] };
type Draft = { seed: AiPrefillSeed; partnerSeed: AiPrefillSeed; question: string; cards: ConceptCard[] };
type InputErrors = { birthDate?: string; gender?: string; time?: string; partner?: string; question?: string; cards?: string };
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
  const needsTime = engines.includes("ziwei");
  const asksPartner = inputs.includes("partner");
  const asksQuestion = inputs.includes("question");
  const asksCards = inputs.includes("cards");
  const prefix = product.nameKey.replace(/\.name$/, "");
  const draftKey = `cd_concept_draft:${productId}`;
  const t = useConceptText();
  // 상품이 따로 적어 둔 문구가 있으면 그것을, 없으면 공용 문구를 쓴다(사주를 쓰지 않는 상품의 입력·맛보기 안내).
  const ui = (key: string) => t(`${prefix}.${key}`) || t(`concept.ui.${key}`);
  const api = useMemo(() => injected || createConceptApi(productId), [injected, productId]);
  const auth = useAuthStore();
  const authed = auth.authReady && auth.isAuthenticated;
  const { ensurePaidAccess } = useCoinGate();
  const passCovers = usePassCovers(featureKey, CONCEPT_TIERS[product.tier].amountKRW);

  const [seed, setSeed] = useState<AiPrefillSeed>({});
  const [partnerSeed, setPartnerSeed] = useState<AiPrefillSeed>({});
  const [question, setQuestion] = useState("");
  const [cards, setCards] = useState<ConceptCard[]>([]);
  const [errors, setErrors] = useState<InputErrors>({});
  const [view, setView] = useState<View>({ kind: "product" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [sheet, setSheet] = useState(false);
  const [preview, setPreview] = useState<Preview>({ state: "idle" });
  const request = useRef({ input: "", id: "" });
  const profile = useMemo(() => toConceptProfile(seed, { gender: needsGender, time: needsTime }), [seed, needsGender, needsTime]);
  const profileJson = profile ? JSON.stringify(profile) : "";
  const partner = useMemo(() => (asksPartner ? toConceptPartner(partnerSeed) : null), [asksPartner, partnerSeed]);
  const asked = question.trim();
  // 결제 전 등록·생성 요청·결제 복귀가 모두 이 한 묶음을 보낸다. 빠진 입력이 있으면 null.
  const input = useMemo<ConceptInput | null>(() => {
    if (!profile || (asksPartner && !partner) || (asksQuestion && [...asked].length < QUESTION_MIN) || (asksCards && cards.length !== EGYPT_POSITIONS.length)) return null;
    return { profile, ...(partner ? { partner } : {}), ...(asksQuestion ? { question: asked } : {}), ...(asksCards ? { cards } : {}) };
  }, [profile, partner, asked, cards, asksPartner, asksQuestion, asksCards]);
  const inputJson = input ? JSON.stringify(input) : "";

  const showResult = useCallback((key: string, start: () => Promise<ConceptProgress>, initial: ConceptProgress | null = null) => {
    setView({ kind: "result", key, start, initial });
  }, []);
  const rememberResult = useCallback((resultId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("resultId", resultId);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }, []);

  useEffect(() => {
    if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {});
    const resultId = new URLSearchParams(window.location.search).get("resultId");
    if (resultId) { showResult(resultId, () => api.open(resultId)); return; }
    // 로그인하러 다녀온 사람의 입력을 되살린다. 자동 결제는 없다 — 버튼은 본인이 다시 누른다.
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(draftKey) || "null") as ({ at?: number } & Partial<Draft>) | null;
      window.sessionStorage.removeItem(draftKey);
      if (saved?.seed && Date.now() - Number(saved.at) < DRAFT_TTL_MS) {
        setSeed(saved.seed);
        if (saved.partnerSeed) setPartnerSeed(saved.partnerSeed);
        if (typeof saved.question === "string") setQuestion(saved.question);
        if (Array.isArray(saved.cards)) setCards(saved.cards);
      }
    } catch { /* 저장소를 못 쓰면 다시 입력받는다 */ }
  }, [api, draftKey, showResult]);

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

  const askLogin = () => {
    try { window.sessionStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), seed, partnerSeed, question, cards } satisfies Draft & { at: number })); } catch { /* 저장 실패는 재입력으로 이어진다 */ }
    setSheet(true);
  };
  const closeSheet = () => {
    // 로그인하지 않고 닫으면 맡긴 입력을 바로 지운다.
    try { window.sessionStorage.removeItem(draftKey); } catch { /* 무시 */ }
    setSheet(false);
  };

  const pay = async () => {
    if (busy) return;
    setNotice("");
    if (!input) {
      const dated = (value?: string) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
      const next: InputErrors = {
        birthDate: dated(seed.birthDate) ? undefined : t("concept.ui.needBirth"),
        gender: !needsGender || seed.gender === "male" || seed.gender === "female" ? undefined : t("concept.ui.needGender"),
        time: !needsTime || (seed.birthTime && seed.birthTimeUnknown !== true) ? undefined : t("concept.ui.needTime"),
        partner: !asksPartner || dated(partnerSeed.birthDate) ? undefined : t("concept.ui.needPartnerBirth"),
        question: !asksQuestion || [...asked].length >= QUESTION_MIN ? undefined : t("concept.ui.needQuestion"),
        cards: !asksCards || cards.length === EGYPT_POSITIONS.length ? undefined : t("concept.ui.needCards"),
      };
      setErrors(next);
      // 빠진 입력 가운데 가장 위에 있는 곳으로 올린다.
      const where = next.birthDate || next.gender || next.time ? "concept-input" : next.partner ? "concept-partner" : next.question ? "concept-question" : "concept-cards";
      scrollToSection(where);
      return;
    }
    setErrors({});
    // 위기 신호나 위험한 방법을 묻는 글은 결제 전에 안내만 한다. 서버도 같은 기준으로 한 번 더 막는다.
    const safety = asksQuestion ? consultationSafetyCode(asked) : null;
    if (safety) {
      setErrors({ question: (consultationSafetyMessages as Record<string, string>)[safety] });
      scrollToSection("concept-question");
      return;
    }
    setBusy(true);
    try {
      let decision = decideCheckoutAuth(getAuthState());
      if (decision === "refresh") {
        try { await refreshAuth({ silent: true }); } catch { /* 아래에서 다시 시도로 안내 */ }
        decision = decideCheckoutAuth(getAuthState());
      }
      if (decision === "login") { askLogin(); return; }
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
      if (paid.code === "AUTH_REQUIRED") { askLogin(); return; }
      setNotice(paid.message || t("concept.ui.payStopped"));
    } catch (error) {
      setNotice((error instanceof Error && error.message) || t("concept.ui.payStopped"));
    } finally { setBusy(false); }
  };

  if (view.kind === "result") {
    return (
      <main className={styles.page} data-concept-product={productId} data-cd-master={product.master}>
        <h1 className={styles.resultName}>{t(product.nameKey)}</h1>
        <ConceptResultView key={view.key} api={api} t={t} prefix={prefix} master={product.master} start={view.start} initial={view.initial} onResultId={rememberResult} />
      </main>
    );
  }

  const titles = product.chapters.map((chapter: { titleKey: string }) => t(chapter.titleKey));
  const facts = preview.state === "ready" ? preview.facts.map((fact) => ({ title: t(`concept.ui.fact${fact.id[0].toUpperCase()}${fact.id.slice(1)}`) || fact.label, line: fact.value })) : [];
  const related = RELATED[productId] || LOVE_SECRET;
  const previewNote = !authed ? ui("previewLogin") : !profile ? ui(needsTime ? "previewNeedInputTime" : "previewNeedInput")
    : preview.state === "loading" ? ui("previewLoading") : preview.state === "error" ? t("concept.ui.previewError") : "";

  return (
    <main className={styles.page} data-concept-product={productId} data-cd-master={product.master}>
      <header className={styles.head}>
        <p className={styles.name}>{t(product.nameKey)}</p>
        <h1 className={styles.question}>{t(product.questionKey)}</h1>
        {/* 첫 화면에서 얼마에 무엇을 받는지 보인다. 결제 버튼 위 금액은 그대로 둔다. */}
        <p className={styles.meta}>
          <PriceTag featureKey={featureKey} passCovers={passCovers} size="sm" />{" "}
          <span>{t("concept.ui.countLine", { chapters: titles.length, followUps: followUpLimit(product) })}</span>
        </p>
      </header>
      {/* 표정 그림이 없는 마스터(네오)는 말풍선 대신 글만 싣는다. */}
      {isExpertCharacterEnabled(product.master as never)
        ? <MasterBubble master={product.master as never}>{t(`${prefix}.lead`)}</MasterBubble>
        : <p className={styles.lead}>{t(`${prefix}.lead`)}</p>}

      <section className={styles.section} aria-labelledby="concept-learn">
        <h2 id="concept-learn" className={styles.sectionTitle}>{t("concept.ui.learnTitle")}</h2>
        <ol className={styles.learn}>{titles.map((title: string) => <li key={title}>{title}</li>)}</ol>
      </section>

      <section id="concept-input" className={styles.section} aria-labelledby="concept-input-title">
        <h2 id="concept-input-title" className={styles.sectionTitle}>{ui("inputTitle")}</h2>
        {/* 저장된 프로필이 요약 한 줄로 접혀 있어도 시간이 빠졌다는 안내가 보이게 여기서 말한다. */}
        {needsTime ? <p className={styles.note}>{t("concept.ui.timeRequiredNote")}</p> : null}
        <BirthFields value={seed} onChange={setSeed} fields={needsGender ? ["gender", "calendar", "time"] : ["calendar"]} errors={{ birthDate: errors.birthDate, gender: errors.gender, time: errors.time }} />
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
        {/* 장 제목은 위 "알게 되는 것"에 이미 있다. 여기서는 되풀이하지 않고, 금액을 버튼 바로 위에 둔다. */}
        <PaywallPreview facts={facts} lockedChapters={[]} cta={<>
          <div className={styles.price}>
            <h3 className={styles.label}>{t("concept.ui.priceTitle")}</h3>
            <PriceTag featureKey={featureKey} passCovers={passCovers} />
          </div>
          {notice ? <p className={styles.alert} role="alert">{notice}</p> : null}
          <Button tier="primary" size="lg" block loading={busy} data-concept-pay onClick={() => { void pay(); }}>
            {busy ? t("concept.ui.ctaBusy") : passCovers ? t("concept.ui.ctaPass") : t("concept.ui.cta")}
          </Button>
        </>} />
      </section>

      <p className={styles.diff}>{t(`${prefix}.diff`)}</p>

      <section className={styles.section} aria-labelledby="concept-related">
        <h2 id="concept-related" className={styles.sectionTitle}>{t("concept.ui.relatedHeading")}</h2>
        <ProductCard title={t(`${prefix}.relatedTitle`)} question={t(`${prefix}.relatedLine`)} href={related.href} image={{ ...related.image, alt: "" }} />
      </section>

      <LoginSheet open={sheet} productTitle={t(product.nameKey)} nextPath={`/consultations/${productId}/`} onClose={closeSheet} />
    </main>
  );
}
