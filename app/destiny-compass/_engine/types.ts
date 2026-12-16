/**
 * 운명의 나침반 하우스 — Layer 2(해석) 타입 정의.
 * 순수 타입 선언만. 로직 없음(STEP 5-1). 3-레이어: 계산(읽기전용) → 해석(여기) → 연출.
 * 스키마 근거: docs/destiny-compass/step3-architecture.md §1.
 */
import type { AnimalDestinyInput } from "@/app/saju/animal-destiny/lib/types";

// ── 입력 ──────────────────────────────────────────────────────────────
export type EmotionKey =
  | "tired"    // 지침
  | "anxious"  // 불안
  | "confused" // 혼란
  | "numb"     // 무덤덤
  | "hopeful"  // 기대
  | "excited"; // 설렘

export interface FogAnswer {
  /** 질문 식별자 */
  qid: string;
  /** 선택지 값 (결정론 시드에 포함) */
  choice: string;
}

export interface CompassInput {
  birth: AnimalDestinyInput;
  /** 손님이 직접 고른 감정만 담는다. 묻지 않은 흐름에서는 비운다(기본값을 채워 점수나 글에 쓰지 않는다). */
  emotion?: EmotionKey;
  /** 자유 상황 입력(선택) */
  situation?: string;
  /** 안개 걷기 Q&A 응답 3~5개 */
  answers: FogAnswer[];
  /** "YYYY-MM-DD" (KST 민용일) — 일 단위 결정론 시드 */
  dateSeed: string;
  /** 오늘 실제로 뽑은 메이저 카드 번호(0~21). 뽑기는 세션이 하고 엔진은 뽑힌 값만 읽는다. */
  tarotCard?: number;
}

// ── 스코어 ────────────────────────────────────────────────────────────
export type DirectionKey =
  | "career"       // 직장·커리어
  | "venture"      // 창업·도전
  | "study"        // 공부·성장
  | "relationship" // 인간관계
  | "love"         // 연애
  | "wealth"       // 재물
  | "health"       // 건강
  | "rest";        // 정비·휴식

export type SystemKey = "saju" | "ziwei" | "tarot" | "vedic" | "sukuyo";
export type ScoreBand = "strong" | "steady" | "caution";
export type Weather = "storm" | "fog" | "breeze" | "clear"; // 폭풍/안개/순풍/맑음
export type Severity = "low" | "mid" | "high";
export type TimelineKey = "d30" | "d90" | "y1" | "y3";

/** 근거 묶음 — 심층 리포트가 섹션별로 인용할 때 쓰는 분류. */
export type EvidenceGroup = "core" | "structure" | "flow" | "today";
/** 근거의 결(길/흉/중립) — 표시용. 점수에는 영향을 주지 않는다. */
export type EvidenceTone = "positive" | "caution" | "neutral";

/** 결과 근거(원 용어) — 각 엔진이 결론의 뿌리가 된 자기 체계의 용어를 남긴다. */
export interface Evidence {
  system: SystemKey;
  /** 원 용어(예: "각수(角宿)", "정관 투출", "화록입명궁") */
  term: string;
  /** 보조 설명(짧게) */
  detail?: string;
  /**
   * 안정 식별자(예: "saju.fiveElements"). 서버가 근거를 화이트리스트로 잠그고
   * ★평점을 조인할 때의 키. 🔴 evidence[0]은 기존 소비처(CompassReport의 도감 수집·체계별
   * 근거 라벨)가 인덱스로 읽으므로 항목을 앞에 끼워 넣지 말고 뒤에만 append 한다.
   */
  id?: string;
  group?: EvidenceGroup;
  tone?: EvidenceTone;
}

/** 점수를 움직인 계산 사실 하나. points 를 모두 더하면 그 점수가 된다(기준 50). */
export interface ScoreFact {
  id: string;
  points: number;
  /** 언어와 무관한 표기(간지·오행 한자) */
  glyph: string;
  /** 한국어 설명 한 문장 */
  ko: string;
}

/** 순항도를 읽는 시점. now 는 이달이다. */
export type PhaseKey = "now" | TimelineKey;
/** 갈림길의 자세 — 옮겨 가는 길 / 지키는 길 */
export type PathStance = "move" | "stay";
export type SajuRelation = "self" | "output" | "wealth" | "officer" | "parent";
export type ElementKey = "wood" | "fire" | "earth" | "metal" | "water";

export interface SajuPhase {
  key: PhaseKey;
  scope: "month" | "year";
  /** 그 시점의 날짜 "YYYY-MM-DD" */
  date: string;
  /** 판정한 간지(월운 또는 세운) */
  pillar: string;
  year: string;
  decade: string | null;
  verdict: "good" | "mixed" | "caution";
  headline: string;
  facts: ScoreFact[];
  stemRelation: SajuRelation;
  branchRelation: SajuRelation;
  momentum: number;
}

export interface SajuCompassReading {
  dayMaster: { stem: string; element: ElementKey; strong: boolean };
  yongsin: { element: ElementKey; useful: ElementKey[]; avoid: ElementKey[]; reason: string };
  directions: Record<DirectionKey, ScoreFact[]>;
  stance: Record<PathStance, ScoreFact[]>;
  phases: Record<PhaseKey, SajuPhase>;
}

/** 엔진별 어댑터가 반환하는 정규화 기여(각 0..1) */
export interface EngineContribution {
  directions: Partial<Record<DirectionKey, number>>;
  /** 옮겨 가는 길·지키는 길에 이 체계가 주는 힘(0..1) */
  stance?: Record<PathStance, number>;
  /** 사주만 채운다: 방향·자세·시기별 점수 내역 */
  saju?: SajuCompassReading;
  /** 0..1 — 데이터 품질(예: 시주 결측 시 감점) */
  dataQuality: number;
  /** 결과 근거(원 용어) — field.raw에 보존되어 근거 심화·AI 문장화에 사용(선택) */
  evidence?: Evidence[];
}

export interface DirectionScore {
  key: DirectionKey;
  /** 라벨 참조(현재 DirectionKey, i18n 배선 시 사전 키로 승격) */
  labelKey: string;
  /** 0..100 정규화 */
  score: number;
  band: ScoreBand;
  contributingSystems: SystemKey[];
}

export interface TimelinePhase {
  weather: Weather;
  /** 0..100 */
  momentum: number;
  headlineKey: string;
}

/** 행운 가이드는 용신 오행 하나에서 나온다. 장소·시간·색·사람 문구는 _lib/path-copy.ts 가 오행별로 갖는다. */
export interface LuckyGuide {
  element: ElementKey;
}

export interface DirectionField {
  /** 점수 계산 판. 다른 판의 저장 스냅샷은 같은 입력으로 다시 계산한다. */
  engineVersion: string;
  /** score 내림차순 정렬 */
  directions: DirectionScore[];
  primary: DirectionScore;
  blockedArea: { key: DirectionKey; labelKey: string; severity: Severity };
  strongArea: { key: DirectionKey; labelKey: string };
  /** 이달의 순항도 */
  now: TimelinePhase;
  timeline: Record<TimelineKey, TimelinePhase>;
  /** 체계별 정규화 가중치(합 1) */
  weights: Partial<Record<SystemKey, number>>;
  lucky: LuckyGuide;
  /** 0..1 — 별점 = round(confidence*5) */
  confidence: number;
  /** 실제 소비된 엔진 */
  sources: SystemKey[];
  /** 결정론 시드(문서화) */
  seed: string;
  /** 투명성용 원본 기여(연출 레이어는 참조만) */
  raw: Partial<Record<SystemKey, EngineContribution | null>>;
}

// ── 갈림길 / 오늘의 한 걸음 ────────────────────────────────────────────
export interface CrossroadOption {
  id: "A" | "B";
  labelKey: string;
  systemScores: Partial<Record<SystemKey, number>>; // 0..100
  total: number;
  direction: DirectionKey;
  stance: PathStance;
  /** 사주가 이 길의 점수를 움직인 내역 */
  facts: ScoreFact[];
}

/** 손님이 확인한 길의 성격 — 글자만으로는 명식과 이을 수 없어 무엇에 관한 길인지 함께 받는다. */
export interface PathKind {
  direction: DirectionKey;
  stance: PathStance;
}

export interface CrossroadResult {
  options: [CrossroadOption, CrossroadOption];
  recommended: "A" | "B";
  gap: number;
}

export interface TodayStep {
  directionKey: DirectionKey;
  /** 규칙 템플릿 키(AI 실패 시 폴백) */
  actionKey: string;
  /** AI 생성 문구(성공 시) */
  aiText?: string;
  /** dateSeed 기반 — 하루 1회 회전 */
  seed: string;
}
