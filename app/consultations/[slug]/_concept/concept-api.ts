// 컨셉 상담 화면이 부르는 서버 창구(worker/routes/concept-consult.js). 개발 확인 화면은 같은 모양의 mock 을 넣는다.
import type { AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";

export type ConceptProfile = {
  birthDate: string; birthTime: string; birthTimeUnknown: boolean;
  calendarType: "solar" | "lunar"; gender: "male" | "female"; isLeapMonth: boolean;
};
export type ConceptFact = { id: string; label: string; value: string };
export type ConceptChapter = { id: string; titleKey: string; body: string };
export type ConceptResult = {
  resultId: string;
  chapters: ConceptChapter[];
  /** 판정 규칙 charmTail 이 정한 주·부 유형. 없으면 공유 카드를 그리지 않는다. */
  tail: { main: string; sub: string } | null;
  followUpLimit: number;
};
export type ConceptProgress = { resultId: string; completed: number; total: number; retryAfterMs: number; result: ConceptResult | null };
export type ConceptFollowUps = { limit: number; exchanges: { id: string; question: string; answer: string }[]; pending: boolean };

/** gone: 다시 시도해도 열리지 않는다(없음·환불). unpaid: 결제 기록이 없다. retry: 다시 시도하면 이어 간다. */
export type ConceptErrorKind = "gone" | "unpaid" | "retry";
export class ConceptApiError extends Error {
  constructor(public kind: ConceptErrorKind, public code: string, public resultId = "") { super(code); }
}

export type ConceptApi = {
  preview(profile: ConceptProfile): Promise<ConceptFact[]>;
  start(requestId: string, profile: ConceptProfile): Promise<ConceptProgress>;
  resume(resultId: string): Promise<ConceptProgress>;
  /** 저장된 원본을 그대로 연다. 결제·생성을 새로 일으키지 않는다. */
  open(resultId: string): Promise<ConceptProgress>;
  followUps(resultId: string): Promise<ConceptFollowUps>;
  ask(resultId: string, questionId: string, question: string): Promise<ConceptFollowUps>;
};

/** 입력이 서버 규칙(생년월일·성별 필수)을 채우면 요청 모양으로 바꾼다. 아니면 null. */
export function toConceptProfile(seed: AiPrefillSeed): ConceptProfile | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seed.birthDate || "") || (seed.gender !== "male" && seed.gender !== "female")) return null;
  const birthTimeUnknown = seed.birthTimeUnknown === true || !seed.birthTime;
  return {
    birthDate: seed.birthDate as string, birthTime: birthTimeUnknown ? "" : String(seed.birthTime), birthTimeUnknown,
    calendarType: seed.calendarType === "lunar" ? "lunar" : "solar", gender: seed.gender, isLeapMonth: seed.isLeapMonth === true,
  };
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
  const evidence = (data.evidence || {}) as { derived?: { id?: string; value?: { main?: string; sub?: string } }[] };
  const tail = (evidence.derived || []).find((item) => item?.id === "charmTail")?.value;
  return {
    resultId: text(data.resultId),
    chapters: (Array.isArray(data.chapters) ? data.chapters : []).map((chapter: Json) => ({ id: text(chapter.id), titleKey: text(chapter.titleKey), body: text(chapter.body) })),
    tail: tail?.main ? { main: tail.main, sub: text(tail.sub) } : null,
    followUpLimit: Number((data.followUps as { limit?: number } | undefined)?.limit) || 0,
  };
}

function toProgress(status: number, data: Json): ConceptProgress {
  if (status !== 200 && status !== 202) throw failure(status, data);
  if (data.ok !== true) throw failure(status, data);
  const done = status === 200 && data.status === "completed";
  const result = done ? toResult(data) : null;
  const total = Number(data.totalParts) || result?.chapters.length || 0;
  return {
    resultId: text(data.resultId), total, result,
    completed: done ? total : Array.isArray(data.completedParts) ? data.completedParts.length : 0,
    retryAfterMs: Math.min(15000, Math.max(1500, Number(data.retryAfterMs) || 3000)),
  };
}

function toFollowUps(data: Json): ConceptFollowUps {
  return {
    limit: Number(data.limit) || 0, pending: Boolean(data.pending),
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
    start: async (requestId, profile) => toProgress(...(await call("", { requestId, profile }))),
    resume: async (resultId) => toProgress(...(await call("", { resumeResultId: resultId }))),
    open: async (resultId) => toProgress(...(await call(`?resultId=${encodeURIComponent(resultId)}`))),
    followUps: (resultId) => followUp(`/followup?resultId=${encodeURIComponent(resultId)}`),
    ask: (resultId, questionId, question) => followUp("/followup", { resultId, questionId, question }),
  };
}
