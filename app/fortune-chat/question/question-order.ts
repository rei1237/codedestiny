// 한 질문 상담 화면의 규칙. 화면과 테스트가 같은 함수를 쓰고, 서버의 assertQuestionOrder 를 그대로 통과해야 한다.
// 가격·장 수·이어 묻기는 여기에 적지 않는다. 등록소와 ONE_QUESTION_PLANS 에서 읽는다.
import { QUESTION_POLICY_VERSION, questionCandidate, type QuestionDecision } from "@/worker/yeongnyangi/fortune/ask/question-policy";
import { refineQuestion, type Refinement } from "@/worker/yeongnyangi/fortune/ask/question-refine";
import { analyzeQuestionIntent } from "@/worker/lib/question-intent";
import { isOneQuestionPlan, type OneQuestionPlan } from "@/worker/yeongnyangi/fortune/ask/one-question";
import { consultationSafetyCode, consultationSafetyMessages } from "@/lib/fortune/toss-consultation-safety.mjs";
import { classifyKnownPaymentFailureStage, paymentFailureStageCopy, paymentStageForbidsRepay, type PaymentFailureStage } from "@/app/_lib/payment-failure-stage";
import { YEONI_QUESTION_DRAFT_KEY } from "@/lib/fortune/question-entry";
import type { DestinyProfileCard } from "@/app/_lib/profile-card-storage";
import type { ProfileInputDraft } from "@/app/yeongnyangi/_components/ProfileForm";
import type { ChatConsultation, ChatDomain } from "../consultation-api";

export type TopicId = "love" | "reunion" | "marriage" | "work" | "money" | "people" | "self";
type Category = QuestionDecision["category"];
export type Topic = { id: TopicId; label: string; category: Category; examples: readonly string[] };

export const TOPICS: readonly Topic[] = [
  { id: "love", label: "연애", category: "love", examples: ["지금 썸 타는 사람에게 먼저 고백해도 될까요?", "마음이 자꾸 식는데 이 연애를 계속해도 괜찮을까요?", "새로운 사람을 만나려면 무엇부터 바꿔야 할까요?"] },
  { id: "reunion", label: "재회", category: "reunion", examples: ["헤어진 사람에게 먼저 연락해도 될까요?", "다시 만나도 같은 이유로 힘들어질까요?", "미련을 정리하려면 무엇부터 해야 할까요?"] },
  { id: "marriage", label: "결혼", category: "marriage", examples: ["지금 만나는 사람과 결혼을 준비해도 될까요?", "결혼 이야기를 언제 꺼내는 게 좋을까요?", "결혼 전에 꼭 맞춰 봐야 할 것은 무엇일까요?"] },
  { id: "work", label: "일·이직", category: "career", examples: ["지금 회사를 옮기는 게 좋을까요, 남는 게 좋을까요?", "이직 준비를 지금 시작해도 될까요?", "지금 일이 저에게 맞는지 어떻게 알 수 있을까요?"] },
  { id: "money", label: "돈", category: "money", examples: ["지금 모은 돈을 어디부터 지켜야 할까요?", "수입을 늘리려면 지금 무엇을 바꿔야 할까요?", "큰 지출을 앞두고 있는데 지금 써도 괜찮을까요?"] },
  { id: "people", label: "관계", category: "family", examples: ["자꾸 부딪히는 동료와 어떻게 거리를 둬야 할까요?", "멀어진 친구에게 먼저 손을 내밀어도 될까요?", "가족에게 서운한 마음을 어떻게 말하면 좋을까요?"] },
  { id: "self", label: "나", category: "self", examples: ["요즘 자꾸 지치는 이유가 무엇일까요?", "저는 어떤 환경에서 힘이 나는 사람일까요?", "제 장점을 어디에 쓰면 좋을까요?"] },
];
const topicOf = (id: unknown) => TOPICS.find((topic) => topic.id === id);
const TOPIC_FOR: Partial<Record<Category, TopicId>> = {
  ...Object.fromEntries(TOPICS.map((topic) => [topic.category, topic.id])), compatibility: "love", job_change: "work", study: "work", move: "work", business: "money", relationships: "people",
};
/** 주제는 묻지 않고 질문에서 고른다. 뚜렷하지 않으면 고른 예시의 주제, 그것도 없으면 나로 본다. 확인 화면에서 바꿀 수 있다. */
export function guessTopic(question: string, hint?: TopicId | null): TopicId {
  const intent = analyzeQuestionIntent(question, { defaultCategory: "self" });
  const topic = TOPIC_FOR[intent.primary] || "self";
  return hint && (topic === "self" || intent.confidence === "low") ? hint : topic;
}

export type DomainOption = { id: ChatDomain; name: string; hint: string; needs: string };
export const DOMAINS: readonly DomainOption[] = [
  { id: "saju", name: "사주", hint: "타고난 기질과 지금 지나는 시기를 함께 봐요", needs: "생년월일과 성별" },
  { id: "ziwei", name: "자미두수", hint: "삶의 영역마다 어디에 힘이 실리는지 봐요", needs: "생년월일, 성별, 태어난 시간" },
  { id: "vedic", name: "베다 점성술", hint: "인도 별자리로 시기의 흐름을 봐요", needs: "생년월일, 태어난 시간과 곳" },
  { id: "astrology", name: "서양 점성술", hint: "태어난 순간의 별 자리로 마음을 봐요", needs: "생년월일, 태어난 시간과 곳" },
  { id: "sukuyo", name: "숙요점", hint: "태어난 날의 달로 관계의 거리를 봐요", needs: "생년월일, 태어난 시간과 곳" },
  { id: "tarot", name: "타로", hint: "생일 없이 직접 뽑은 카드로 봐요", needs: "카드만 뽑으면 돼요" },
];
const isDomain = (value: unknown): value is ChatDomain => DOMAINS.some((domain) => domain.id === value);

// 문구는 서버 consultationPeriod 가 그대로 읽는 형태다("앞으로 N개월/년").
export const PERIODS = [
  { id: "앞으로 3개월", label: "3개월 안", horizon: "current" },
  { id: "앞으로 1년", label: "1년 안", horizon: "current" },
  { id: "앞으로 3년", label: "3년까지", horizon: "transition" },
] as const;
export type Period = (typeof PERIODS)[number]["id"];
const periodOf = (id: unknown) => PERIODS.find((period) => period.id === id) || PERIODS[0];
const LONG_VIEW: readonly ChatDomain[] = ["saju", "ziwei", "vedic"];
/** 3년 흐름은 큰 시기를 계산하는 체계에서만 답할 수 있다. */
export const supportsPeriod = (domain: ChatDomain, period: Period) => periodOf(period).horizon !== "transition" || LONG_VIEW.includes(domain);

export type QuestionDetails = { period: Period; options: string; constraints: string };
export type QuestionInput = { topic: TopicId; question: string } & QuestionDetails;

const DECISIONS: Partial<Record<Category, string>> = { study: "공부", career: "일", job_change: "이직", money: "돈", business: "사업", move: "이사" };
/** 고른 주제와 질문이 어긋나면, 비교할 조건이 꼭 필요한 주제일 때만 질문 쪽을 따른다. */
export function resolveCategory(topicId: TopicId, question: string): Category {
  const topic = topicOf(topicId) || TOPICS[TOPICS.length - 1];
  const candidate = questionCandidate(question);
  if (candidate && DECISIONS[candidate]) return candidate;
  if (topic.id === "work" && /이직|퇴사|옮기|그만두/.test(question)) return "job_change";
  return topic.category;
}

export function buildDecision(input: QuestionInput): QuestionDecision {
  const period = periodOf(input.period);
  return {
    version: QUESTION_POLICY_VERSION, category: resolveCategory(input.topic, input.question), target: "self", horizon: period.horizon,
    situation: input.question.trim().slice(0, 600), options: input.options.trim().slice(0, 600), period: period.id,
    constraints: input.constraints.trim().slice(0, 600), confirmed: true,
  };
}

export type QuestionGap = "question" | "options" | "constraints";
export type QuestionCheck = {
  gaps: QuestionGap[]; needsDetails: boolean; switchedTo: string | null; safety: string | null;
  notes: string[]; suggestions: Refinement["suggestions"]; narrow: boolean;
};
/** 질문 단계에서 다음으로 갈 수 있는지. 질문은 이 함수 밖으로 나가지 않는다. */
export function checkQuestion(input: QuestionInput): QuestionCheck {
  const question = input.question.trim();
  const category = resolveCategory(input.topic, question);
  const needsDetails = Boolean(question) && Boolean(DECISIONS[category]) && periodOf(input.period).horizon === "current";
  const gaps: QuestionGap[] = [];
  if (!question || question.length > 1000) gaps.push("question");
  if (needsDetails && !input.options.trim()) gaps.push("options");
  if (needsDetails && !input.constraints.trim()) gaps.push("constraints");
  const refined = refineQuestion(question);
  const code = [question, input.options, input.constraints].map(consultationSafetyCode).find(Boolean) || (refined.crisis ? "TOSS_CRISIS_SUPPORT" : null);
  const topic = topicOf(input.topic);
  const switched = question && topic && topic.id !== "work" && category !== topic.category;
  return {
    gaps, needsDetails, switchedTo: switched ? DECISIONS[category] || null : null,
    safety: code ? consultationSafetyMessages[code as keyof typeof consultationSafetyMessages] : null,
    notes: refined.notes, suggestions: refined.suggestions, narrow: refined.issues.includes("multi"),
  };
}

export type BirthGap = "birthDate" | "gender" | "birthTime" | "birthPlace";
export const BIRTH_GAP_LABEL: Record<BirthGap, string> = { birthDate: "생년월일", gender: "성별", birthTime: "태어난 시간", birthPlace: "태어난 곳" };
/** 체계마다 계산에 꼭 필요한 칸(worker/yeongnyangi/shared/input.ts 와 같은 규칙). 결제 전에 묻는다. */
export function missingInputs(domain: ChatDomain, profile?: DestinyProfileCard | null): BirthGap[] {
  if (domain === "tarot") return [];
  const gaps: BirthGap[] = [];
  if (!(profile?.birthDate || profile?.birthIso)) gaps.push("birthDate");
  if ((domain === "saju" || domain === "ziwei") && !["M", "F"].includes(String(profile?.gender || ""))) gaps.push("gender");
  const unknownTime = profile?.timeUnknown || profile?.birthTimeUnknown || profile?.noBirthTime;
  if (domain !== "saju" && (unknownTime || !profile?.birthTime)) gaps.push("birthTime");
  const place = profile?.location as { tz?: unknown; lat?: unknown; lng?: unknown } | undefined;
  const located = Boolean(place?.tz) && [place?.lat, place?.lng].every((value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)));
  if (["vedic", "astrology", "sukuyo"].includes(domain) && !located) gaps.push("birthPlace");
  return gaps;
}

const consultationId = (value: unknown) => (/^[a-f0-9]{64}$/.test(String(value || "")) ? String(value) : "");
/** 주소에서 읽는 것은 체계와 상담 번호뿐이다. 모르는 값은 사주로 연다. */
export function parseEntry(search: string): { domain: ChatDomain; consultationId: string } {
  const params = new URLSearchParams(search);
  const domain = params.get("domain");
  return { domain: isDomain(domain) ? domain : "saju", consultationId: consultationId(params.get("consultation")) };
}

export const DRAFT_KEY = YEONI_QUESTION_DRAFT_KEY;
const DRAFT_MS = 30 * 60 * 1000;
export type Draft = QuestionInput & { domain: ChatDomain; plan: OneQuestionPlan; profileId: string; step: number };
/** 로그인·결제창을 다녀와도 남는 입력. 가격은 담지 않는다(다시 열 때 등록소에서 읽는다). */
export function draftOf(draft: Draft, at = Date.now()): string {
  const { topic, question, period, options, constraints, domain, plan, profileId, step } = draft;
  return JSON.stringify({ topic, question, period, options, constraints, domain, plan, profileId, step, at });
}
/** 단계는 질문(0)과 확인(1) 둘이다. 예전 단계 번호나 영냥이 화면에서 옮겨 온 질문은 확인 화면부터 잇고, 없는 주제는 화면이 질문에서 고른다. */
export function restoreDraft(raw: string | null, now = Date.now()): (Omit<Draft, "topic"> & { topic: TopicId | null }) | null {
  let value: Record<string, unknown> | null = null;
  try { value = JSON.parse(raw || "null"); } catch { return null; }
  if (!value || typeof value !== "object" || typeof value.at !== "number" || now - value.at > DRAFT_MS || now < value.at) return null;
  const topic = topicOf(value.topic);
  const text = (key: string, max: number) => (typeof value![key] === "string" ? String(value![key]).slice(0, max) : "");
  if (!text("question", 1000).trim()) return null;
  return {
    topic: topic?.id || null, question: text("question", 1000), period: periodOf(value.period).id, options: text("options", 600), constraints: text("constraints", 600),
    domain: isDomain(value.domain) ? value.domain : "saju", plan: isOneQuestionPlan(value.plan) ? value.plan : "core",
    profileId: text("profileId", 128), step: value.step === 0 ? 0 : 1,
  };
}

export type OrderInput = QuestionInput & { domain: ChatDomain; plan: OneQuestionPlan; profileId?: string; attemptId: string; tarot?: { tarotSpreadId: string; tarotInputs?: unknown } };
/** 서버에 보내는 주문. 가격·장 수는 보내지 않는다. */
export function orderBody(input: OrderInput) {
  return {
    persona: "yeoni" as const, domain: input.domain, questionPlan: input.plan, question: input.question.trim(), questionDecision: buildDecision(input),
    ...(input.domain === "tarot" ? input.tarot : { profileId: input.profileId }), consultationAttemptId: input.attemptId,
  };
}

export const BIRTH_DRAFT_KEY = "yeoni:one-question-birth";
/** 비회원이 적은 생일. 로그인하고 돌아온 뒤 한 번 채우고 지운다. */
export function birthDraftOf(draft: ProfileInputDraft, at = Date.now()): string {
  const { name, date, time, gender, calendar, place, unknown } = draft;
  return JSON.stringify({ name, date, time, gender, calendar, place, unknown: unknown === true, at });
}
export function restoreBirthDraft(raw: string | null, now = Date.now()): ProfileInputDraft | null {
  let value: Record<string, unknown> | null = null;
  try { value = JSON.parse(raw || "null"); } catch { return null; }
  if (!value || typeof value !== "object" || typeof value.at !== "number" || now - value.at > DRAFT_MS || now < value.at) return null;
  const text = (key: string) => (typeof value![key] === "string" ? String(value![key]).slice(0, 120) : "");
  return { name: text("name"), date: text("date"), time: text("time"), gender: text("gender"), calendar: text("calendar"), place: text("place"), unknown: value.unknown === true };
}

/** 읽는 순서만 바꾼다. 질문에 답하는 장이 맨 앞이고 나머지는 쓴 순서 그대로다. 저장·생성 순서는 건드리지 않는다. */
export function orderForReading<Spec extends { layoutRole?: string }, Chapter>(manifest: readonly Spec[], chapters: readonly Chapter[]) {
  const items = chapters.map((chapter, index) => ({ chapter, spec: manifest[index], index })).filter((item) => Boolean(item.spec));
  return [...items.filter((item) => item.spec.layoutRole === "answer"), ...items.filter((item) => item.spec.layoutRole !== "answer")];
}

/** 결제창이 돌려준 실패를 취소·거절·확인 중으로 나눠 말한다. 모르는 까닭은 받은 문장을 그대로 쓴다. */
/** 확인 중일 때는 바로 아래에 확인 버튼이 있으므로 공용 문구 대신 이 화면에 맞는 말을 쓴다. */
const CHECKING_NOTICE: Partial<Record<PaymentFailureStage, string>> = {
  paidPending: "결제 내용이 상담에 반영되기를 기다리고 있어요. 다시 결제하지 말고, 잠시 뒤 아래에서 확인해 주세요.",
  unknown: "결제가 됐는지 아직 확인하지 못했어요. 다시 결제하지 말고, 아래에서 먼저 확인해 주세요.",
};
export const stageNotice = (stage: PaymentFailureStage) => { const copy = paymentFailureStageCopy(stage); return CHECKING_NOTICE[stage] || `${copy.title}\n${copy.message}`; };
export function paymentStop(gate: { code?: string; message?: string }) {
  const stage = classifyKnownPaymentFailureStage({ code: gate.code, message: gate.message });
  return { stage, notice: stage ? stageNotice(stage) : gate.message || "결제를 완료하지 못했어요. 잠시 후 다시 시도해 주세요." };
}

export const checkingKey = (id: string) => `yeoni:one-question-checking:${id}`;
/** 결제됐을 수 있는 상담의 표시. 새로 고쳐도 결제 버튼 대신 확인 버튼이 남는다. 다시 결제해도 되는 단계면 null 이다. */
export const checkingOf = (stage: PaymentFailureStage | null, at = Date.now()) => (stage && paymentStageForbidsRepay(stage) ? JSON.stringify({ stage, at }) : null);
/** 30분이 지나면 화면은 놓아 주고, 이중 결제는 서버가 결제사에 확인해 막는다. */
export function restoreChecking(raw: string | null, now = Date.now()): PaymentFailureStage | null {
  let value: Record<string, unknown> | null = null;
  try { value = JSON.parse(raw || "null"); } catch { return null; }
  if (!value || typeof value !== "object" || typeof value.at !== "number" || now - value.at > DRAFT_MS || now < value.at) return null;
  return value.stage === "paidPending" || value.stage === "unknown" ? value.stage : null;
}

export type ResultStatus = { kind: "done" | "writing" | "late" | "paused" | "held" | "stopped" | "refunding" | "refunded"; message: string };
type StatusRow = Pick<ChatConsultation, "state" | "errorCode" | "recovery" | "manifest" | "chapters">;

/** 지금 답이 어디까지 왔는지. 환불 문장은 서버가 실제로 환불을 시작했거나 끝냈을 때만 쓴다. */
export function resultStatus(row: StatusRow): ResultStatus {
  const recovery = row.recovery;
  if (row.state === "REFUNDED") return { kind: "refunded", message: "결제한 금액을 모두 돌려드렸어요. 환불된 상담이라 답은 더 이어지지 않아요." };
  if (recovery?.refundPending) return { kind: "refunding", message: "이번 답을 끝내 완성하지 못해서 결제한 금액을 돌려드리고 있어요. 따로 신청하지 않아도 돼요." };
  if (row.state === "COMPLETED" || (row.manifest.length > 0 && row.chapters.length >= row.manifest.length)) return { kind: "done", message: "" };
  if (row.errorCode === "PAYMENT_NOT_ACTIVE") return { kind: "stopped", message: "결제가 취소된 상담이라 답을 더 쓰지 않아요. 취소하신 적이 없다면 문의해 주세요." };
  if (recovery?.canRetryNow) return { kind: "paused", message: "잠깐 멈췄어요. 이어서 쓰기를 누르면 멈춘 곳부터 다시 써요." };
  if (recovery?.reviewRequired) return { kind: "held", message: "답이 예정보다 늦어지고 있어요. 다시 결제하지 않아도 돼요. 확인해서 이어 쓰고, 끝내 쓰지 못하면 결제한 금액을 모두 돌려드려요." };
  if (row.errorCode) return { kind: "late", message: "조금 더 걸리고 있어요. 자동으로 이어서 쓰고 있으니 그대로 두셔도 돼요." };
  return { kind: "writing", message: "" };
}
