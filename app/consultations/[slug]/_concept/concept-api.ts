// 컨셉 상담 화면이 부르는 서버 창구(worker/routes/concept-consult.js). 개발 확인 화면은 같은 모양의 mock 을 넣는다.
import type { AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { conceptSummary } from "@/lib/concept-consult/summary.mjs";
import { natalTerms } from "@/lib/saju/plain-terms.mjs";
import paidNarrativeRetry, { type PaidNarrativeHold } from "@/js/core/paid-narrative-retry.js";

export type ConceptProfile = {
  birthDate: string; birthTime: string; birthTimeUnknown: boolean;
  /** 명식을 세우지 않는 상품(이집트 신탁)은 성별을 받지 않아 빈 값이다. */
  calendarType: "solar" | "lunar"; gender: "male" | "female" | ""; isLeapMonth: boolean;
};
export type ConceptCard = { position: string; id: string };
/** 결제 전 등록·생성 요청·결제 복귀가 똑같이 보내는 입력. 서버는 요청 본문으로 같은 주문인지 가린다. */
export type ConceptInput = { profile: ConceptProfile; partner?: ConceptProfile; question?: string; cards?: ConceptCard[] };
/** 상품이 받는 본인 입력. 성별은 명식을 세우는 상품만, 태어난 시간은 자미두수를 쓰는 상품만 꼭 받는다. */
export type ConceptProfileNeeds = { gender: boolean; time: boolean };
export type ConceptFact = { id: string; label: string; value: string };
export type ConceptChapter = { id: string; titleKey: string; body: string };
export type ConceptResult = {
  homeFacts?: Array<{ id: string; label: string; value: string | Record<string, unknown>; detail?: { main?: { name: string }[] } }>;
  resultId: string;
  chapters: ConceptChapter[];
  /** 일간과 십성을 쉬운 말로 푼 칸. 명식을 세우지 않는 상품은 null. */
  natal: ReturnType<typeof natalTerms>;
  /** 공유 카드에 넣는 판정: 홀림 사주의 주·부 꼬리, 성공의 길 이름(예전 풀이는 가장 강한 힘). 없으면 카드를 그리지 않는다. */
  tail: { main: string; sub: string } | null;
  followUpLimit: number;
  /** 맨 위 요약. 저장된 판정과 마지막 장에서만 뽑는다. */
  summary: { verdict: string; detail: string; years: number[]; months: string[]; action: string };
};
export type ConceptProgress = {
  resultId: string; completed: number; total: number; retryAfterMs: number;
  /** 다 만들어진 결과. */
  result: ConceptResult | null;
  /** 아직 쓰는 중이지만 먼저 읽을 수 있는 장이 있을 때. 안 된 장은 body 가 비어 있다. */
  partial: ConceptResult | null;
  /** 자동 생성이 멈춰 고객이 무료 재시도나 환불 요청을 골라야 할 때. */
  hold: PaidNarrativeHold | null;
};
/** message: 안전 안내처럼 질문 대신 보여 줄 서버 문장. */
export type ConceptFollowUps = { limit: number; exchanges: { id: string; question: string; answer: string }[]; pending: boolean; message: string };

/** gone: 다시 시도해도 열리지 않는다(없음·환불). unpaid: 결제 기록이 없다. retry: 다시 시도하면 이어 간다. */
export type ConceptErrorKind = "gone" | "unpaid" | "retry";
export class ConceptApiError extends Error {
  constructor(public kind: ConceptErrorKind, public code: string, public resultId = "") { super(code); }
}

export type ConceptApi = {
  preview(profile: ConceptProfile): Promise<ConceptFact[]>;
  start(requestId: string, input: ConceptInput): Promise<ConceptProgress>;
  resume(resultId: string): Promise<ConceptProgress>;
  /** 저장된 원본을 그대로 연다. 결제·생성을 새로 일으키지 않는다. */
  open(resultId: string): Promise<ConceptProgress>;
  /** 이 상품의 가장 최근 상담. 산 적이 없으면 null. */
  latest(): Promise<ConceptProgress | null>;
  followUps(resultId: string): Promise<ConceptFollowUps>;
  ask(resultId: string, questionId: string, question: string): Promise<ConceptFollowUps>;
};

/** 입력이 서버 규칙(생년월일 필수, 상품에 따라 성별·태어난 시간 필수)을 채우면 요청 모양으로 바꾼다. 아니면 null. */
export function toConceptProfile(seed: AiPrefillSeed, needs: ConceptProfileNeeds = { gender: true, time: false }): ConceptProfile | null {
  const gender = seed.gender === "male" || seed.gender === "female" ? seed.gender : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seed.birthDate || "") || (needs.gender && !gender)) return null;
  const birthTimeUnknown = seed.birthTimeUnknown === true || !seed.birthTime;
  if (needs.time && birthTimeUnknown) return null;
  return {
    birthDate: seed.birthDate as string, birthTime: birthTimeUnknown ? "" : String(seed.birthTime), birthTimeUnknown,
    calendarType: seed.calendarType === "lunar" ? "lunar" : "solar", gender: needs.gender ? gender : "", isLeapMonth: seed.isLeapMonth === true,
  };
}

/** 상대는 생년월일과 양력·음력만 받는다. 성별과 태어난 시간은 묻지 않는다. */
export function toConceptPartner(seed: AiPrefillSeed): ConceptProfile | null {
  const profile = toConceptProfile(seed, { gender: false, time: false });
  return profile && { ...profile, birthTime: "", birthTimeUnknown: true };
}

const GONE = new Set(["RESULT_NOT_FOUND", "RESULT_UNAVAILABLE", "PAYMENT_REVOKED", "INPUT_MISMATCH", "REFUND_IN_PROGRESS"]);
type Json = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : "");

function failure(status: number, data: Json): ConceptApiError {
  const code = text(data.reason) || text(data.code) || `HTTP_${status}`;
  const kind: ConceptErrorKind = GONE.has(code) || status === 404 ? "gone" : status === 402 || status === 401 ? "unpaid" : "retry";
  return new ConceptApiError(kind, code, text(data.resultId));
}

function toResult(data: Json): ConceptResult {
  const evidence = (data.evidence || {}) as { facts?: ConceptResult["homeFacts"]; derived?: { id?: string; value?: { main?: string; sub?: string; type?: string; weapon?: { name?: string }; mainSkill?: { name?: string } } }[] };
  const valueOf = (id: string) => (evidence.derived || []).find((item) => item?.id === id)?.value;
  const path = valueOf("successPath");
  // 예전에 산 풀이(sajuTier)는 단계 이름을 화면에 내지 않고 가장 강한 힘만 보인다.
  const power = valueOf("sajuTier")?.weapon?.name;
  const tail = path?.type ? { main: path.type, sub: path.mainSkill?.name } : power ? { main: power, sub: "" } : valueOf("charmTail");
  return {
    resultId: text(data.resultId),
    chapters: (Array.isArray(data.chapters) ? data.chapters : []).map((chapter: Json) => ({ id: text(chapter.id), titleKey: text(chapter.titleKey), body: text(chapter.body) })),
    tail: tail?.main ? { main: tail.main, sub: text(tail.sub) } : null,
    natal: natalTerms(evidence.facts),
    followUpLimit: Number((data.followUps as { limit?: number } | undefined)?.limit) || 0,
    summary: conceptSummary(data as Parameters<typeof conceptSummary>[0]),
    ...((data.product as { id?: string } | undefined)?.id === "feng-shui" && Array.isArray(evidence.facts)
      ? { homeFacts: evidence.facts } : {}),
  };
}

function toProgress(status: number, data: Json): ConceptProgress {
  if (status !== 200 && status !== 202) throw failure(status, data);
  if (data.ok !== true) throw failure(status, data);
  const done = status === 200 && data.status === "completed";
  const result = done ? toResult(data) : null;
  const total = Number(data.totalParts) || result?.chapters.length || 0;
  const completed = done ? total : Array.isArray(data.completedParts) ? data.completedParts.length : 0;
  return {
    resultId: text(data.resultId), total, result, completed,
    partial: !done && completed > 0 ? toResult(data) : null,
    hold: done ? null : paidNarrativeRetry.holdOf(data, text(data.resultId)),
    retryAfterMs: Math.min(15000, Math.max(1500, Number(data.retryAfterMs) || 3000)),
  };
}

function toFollowUps(data: Json): ConceptFollowUps {
  return {
    limit: Number(data.limit) || 0, pending: Boolean(data.pending),
    message: data.reason === "QUESTION_SAFETY" ? text(data.message) : "",
    exchanges: (Array.isArray(data.exchanges) ? data.exchanges : []).map((turn: Json) => ({ id: text(turn.id), question: text(turn.question), answer: text(turn.answer) })),
  };
}

export function createConceptApi(productId: string): ConceptApi {
  const base = `/api/concept-consult/${productId}`;
  const call = async (path: string, body?: Json): Promise<[number, Json]> => {
    const { authFetch } = await import("@/app/_lib/auth-client");
    let response: Response;
    try {
      response = await authFetch(`${base}${path}`, body
        ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : { method: "GET" });
    } catch { throw new ConceptApiError("retry", "NETWORK"); }
    const data = (await response.json().catch(() => ({}))) as Json;
    return [response.status, data && typeof data === "object" ? data : {}];
  };
  const followUp = async (path: string, body?: Json) => {
    const [status, data] = await call(path, body);
    // 202 는 같은 질문의 답을 쓰는 중이다. 409 중 한도·진행 중은 현재 상태를 함께 돌려준다.
    if (status === 200 || status === 202 || Array.isArray(data.exchanges)) return toFollowUps(data);
    throw failure(status, data);
  };
  return {
    async preview(profile) {
      const [status, data] = await call("/preview", { profile });
      if (status !== 200 || data.ok !== true || !Array.isArray(data.facts)) throw failure(status, data);
      return data.facts.map((fact: Json) => ({ id: text(fact.id), label: text(fact.label), value: text(fact.value) }));
    },
    start: async (requestId, input) => toProgress(...(await call("", { requestId, ...input }))),
    resume: async (resultId) => toProgress(...(await call("", { resumeResultId: resultId }))),
    open: async (resultId) => toProgress(...(await call(`?resultId=${encodeURIComponent(resultId)}`))),
    latest: async () => {
      const [status, data] = await call("");
      return status === 404 ? null : toProgress(status, data);
    },
    followUps: (resultId) => followUp(`/followup?resultId=${encodeURIComponent(resultId)}`),
    ask: (resultId, questionId, question) => followUp("/followup", { resultId, questionId, question }),
  };
}
