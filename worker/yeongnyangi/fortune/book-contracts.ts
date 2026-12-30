import type { DomainContext, DomainId, FishId } from "./shared/contracts";
export const BOOK_VERSION = "destiny-book-v2";
export type Theme =
  | "self"
  | "wealth"
  | "love"
  | "career"
  | "relations"
  | "timing"
  | "cross"
  | "action";
export interface ReadingSectionSpec {
  id: string;
  title: string;
  role: 'interpretation' | 'example' | 'action';
  instruction: string;
  minimumChars: number;
  targetChars: [number, number];
}
export interface ChapterSpec {
  /** New preparation only; stored manifests retain their own editorial contract. */
  editorialVersion?: string;
  editorialShape?: 'chapters'|'sections';
  /** LIFE_ACCURACY_VERSION on new fusion life chapters only (flag on). Absent on every stored or flag-off manifest. */
  accuracyVersion?: string;
  /** Deterministic cross-system tables resolved at generation into domainRules.lifeAccuracy. */
  crossFactSelectors?: string[];
  /** 2026-12-03 질문 계층 계약(question-tier.ts). 새 준비 때 플래그가 켜진 주문만 갖는다. */
  questionTier?: {version:string;asOf:string;tier:string;layer:string;monthRows?:'chosen'};
  /** 이 장이 맡은 kind별 필수 기본 장(base-chapters.ts) id. */
  baseChapters?: string[];
  /** 2026-12-18 QUESTION_BRANCHES_VERSION (life-consultation-contract.ts): 새 단일 체계 질문 주문의 장만 갖는다. 저장된 옛 manifest 에는 없다. */
  questionBranches?: string;
  /** 이 장이 먼저 맡을 기본 장 id(base-chapters.ts). 질문 갈래 첫 장이 'lens' 를 맡는다. */
  baseHint?: string[];
  /** 2026-12-15 consultation-voice 2.1b: PRACTICE_PLAN_VERSION on the one closing chapter of a new Korean 영냥이 order (practice-plan.ts). Absent on stored manifests. */
  practiceVersion?: string;
  /** 2.1e: deterministic supplements from stored facts (fortune/reading-supplement.ts); set only on new Korean manifests. */
  supplementVersion?: string;
  /** 2.1g: READING_DEPTH_VERSION on new Korean manifests — paragraph plan, weakness → help, named timing (fortune/reading-depth.ts). */
  depthVersion?: string;
  /** YEONI_ANSWER_VERSION on new 연이 한 질문 orders only (ask/one-question.ts): the answer chapter opens with its conclusion and no shared help lead-in is inserted. */
  answerVersion?: string;
  questionPolicy?: string;
  // QUESTION_LAYOUT_VERSION / FUSION_LAYOUT_VERSION and the chapter's role in that layout (foundation, question, bonus, life, synthesis).
  consultationLayout?: string;
  layoutRole?: string;
  counsel?: {version:string;focus:string;cycleIndexes?:number[]};
  preventionVersion?: string;
  outputBudgetVersion?: string;
  // REPEAT_POLICY (reading-restatement.ts): non-v7 chapters of orders prepared from 2026-10-23 drop repeated sentences.
  repeatPolicy?: string;
  sections?: ReadingSectionSpec[];
  version?: string;
  key?: string;
  // v7 only (reading-v7.ts): the UI dictionary keys for the chapter title and its part head.
  // Absent on v5/v6 manifests, which is how the renderers tell the two apart.
  titleKey?: string;
  partKey?: string;
  tier?: import('./shared/contracts').PackageId;
  factSelectors?: Partial<Record<DomainId, string[]>>;
  excludes?: string[];
  minimumChars?: number;
  targetChars?: [number, number];
  requiredSections?: string[];
  outputTokens?: number;
  systems?:DomainId[];
  factIds?:string[];
  focus?:string;
  periodScope?:string;
  // Fusion ask chapters that answer the question (prepare sets it from consultation.period). Their yearly and
  // monthly luck rows are the requested years and dates; chapters without it read the stored calculation year.
  timeScope?:{years:number[];start:string;end:string};
  id: string;
  title: string;
  part: string;
  theme: Theme;
  ordinal: number;
}
export interface ChapterBody {
  chapterId?: string;
  complete?: boolean;
  deliveryVersion?: string;
  // Server-set when a chapter shorter than the delivery floor was delivered rather than held (D8).
  shortDelivery?: boolean;
  // Server-set when the tuna self-review rewrote the chapter once (tuna-quality.ts); never shown to readers.
  selfReview?: 'rewritten'|'kept'|'deduped';
  title?: string;
  questionAnswers?: { questionId: string; answer: string; reason: string; timing: string; action: string; review?: string; mode?: 'normal' | 'limited' | 'care' }[];
  // palaces: 자미 궁 강조용 선택 필드(fortune/ziwei/block-palaces.ts). 옛 결과에는 없다.
  // pillars·astroPoints·vedicPoints·mansions: 사주·점성·베다·숙요 명반 강조용 선택 필드(fortune/block-anchors.ts). 옛 결과에는 없다.
  blocks?: { id?: string; title: string; paragraphs: string[]; sources?: string[]; palaces?: string[]; pillars?: string[]; astroPoints?: string[]; vedicPoints?: string[]; mansions?: string[] }[];
  // Server-only ask citations kept from validateAskChapter. presentFortune strips it before any client sees the chapter.
  internalBasis?: { questionAnswers: { questionId: string; factIds: string[]; timingIds: string[]; evidenceStatus: 'grounded' | 'limited'; sources: string[] }[] };
  summary: string;
  analysis: string[];
  example: string;
  advice: string;
  highlights: string[];
  sources: string[];
  persona: string;
  topics: string[];
  // Only question-sky v3 uses these fields. They are optional so historical
  // purchases deserialize exactly as originally saved.
  followUpSuggestions?: string[];
  visualSlots?: { opening?: string; verdict?: string; closing?: string; followup?: string };
  // 2026-12-15 consultation-voice 2.1b: the practice plan of the marked closing chapter (practice-plan.ts), already
  // normalized (lib/consultation/action-plan.mjs). Absent on every earlier result, which renders exactly as saved.
  practice?: { strengths: { label: string; score: number; note?: string }[]; improvements: { label: string; score: number; help?: string }[]; actionPlan: { period: string; action: string; why: string }[] };
}
export interface Signal {
  theme: Theme;
  domain: DomainId;
  direction: "support" | "tension";
  source: string;
  label: string;
}
export interface MasterAnalysis {
  // Server only (trait-reading.ts): the trait lines pinned when the order was prepared. Never sent to a client.
  traitReading?: import('./trait-reading').TraitReading;
  consultation?: import('./consultation').Consultation;
  readingMode?: string;
  topicId?:string;
  question?:string;
  asOf?:string;
  contexts: Partial<Record<DomainId, DomainContext>>;
  signals: Signal[];
  themes: {
    theme: Theme;
    agreement: number;
    confidence: "limited" | "mixed" | "supported";
    sources: string[];
  }[];
}
const base = [
  "영냥이의 첫인상",
  "당신의 핵심 성향",
  "가장 강한 운",
  "가장 조심해야 할 운",
  "지금 가장 중요한 조언",
  "타고난 강점",
  "약점과 반복되는 실수",
  "연애 스타일",
  "재물 스타일",
  "직업과 적성",
  "인간관계",
  "가까운 미래 흐름",
  "영냥이의 현실적인 조언",
  "인생 전체 구조",
  "어린 시절의 흐름",
  "20대의 흐름",
  "30대의 흐름",
  "40대의 흐름",
  "중년 이후",
  "돈을 버는 방식",
  "돈을 잃기 쉬운 패턴",
  "연애에서 만나는 사람의 유형",
  "결혼과 동반자",
  "커리어 전환 시기",
  "귀인과 관계의 경계",
  "강하게 움직일 시기",
  "기다릴 시기",
  "향후 중요 연도",
  "실행 전략",
  "영냥이 최종 정리",
];
const parts: [string, Theme, string[]][] = [
  [
    "당신이라는 사람",
    "self",
    [
      "영냥이가 처음 본 당신",
      "타고난 본질",
      "겉으로 보이는 모습",
      "아무도 모르는 내면",
      "욕망",
      "두려움",
      "재능",
      "약점",
      "반복되는 인생 패턴",
      "행복해지는 조건",
    ],
  ],
  [
    "돈",
    "wealth",
    [
      "재물 그릇",
      "돈을 버는 방식",
      "돈을 잃는 방식",
      "직장에서의 수입",
      "사업과 자원",
      "투자 성향",
      "집과 자산을 대하는 태도",
      "큰돈이 움직이는 시기",
      "재정적 주의 시기",
      "평생 재물 전략",
    ],
  ],
  [
    "사랑",
    "love",
    [
      "연애 성향",
      "사랑에 빠지는 과정",
      "끌리는 사람",
      "거리를 둘 관계",
      "관계의 변화와 경계",
      "장기 연애",
      "결혼",
      "배우자와의 생활",
      "인연을 살피는 시기",
      "사랑에서 반복되는 문제",
    ],
  ],
  [
    "직업과 성공",
    "career",
    [
      "천직의 단서",
      "조직 생활",
      "창업",
      "리더십",
      "사회적 주목",
      "전문성을 쌓는 방식",
      "돈과 명예",
      "성공을 막는 패턴",
      "역량을 펼칠 시기",
      "커리어 전략",
    ],
  ],
  [
    "인간관계",
    "relations",
    [
      "친구",
      "가족",
      "직장 인간관계",
      "귀인",
      "관계의 경계",
      "경쟁자",
      "사람들이 나를 보는 방식",
    ],
  ],
  [
    "시간",
    "timing",
    [
      "과거의 흐름",
      "현재의 흐름",
      "가까운 미래",
      "1년 흐름",
      "3년 흐름",
      "5년 흐름",
      "10년 흐름",
      "인생의 주요 전환점",
    ],
  ],
  [
    "다중 점술 교차분석",
    "cross",
    [
      "사주가 말하는 나",
      "자미두수가 말하는 나",
      "숙요가 말하는 나",
      "베다점이 말하는 나",
      "네 체계의 공통점",
      "서로 다른 해석",
      "근거가 겹치는 신호",
      "운명의 공통 패턴",
    ],
  ],
  [
    "영냥이의 결론",
    "action",
    [
      "살펴볼 기회",
      "피해야 할 선택",
      "변화를 만드는 행동",
      "지금 당장 할 일",
      "앞으로 1년 체크리스트",
      "인생 키워드",
      "최종 운명 요약",
    ],
  ],
];
function theme(title: string): Theme {
  return /돈|재물/.test(title)
    ? "wealth"
    : /연애|결혼/.test(title)
      ? "love"
      : /직업|커리어/.test(title)
        ? "career"
        : /관계|귀인/.test(title)
          ? "relations"
          : /시기|흐름|대의|이후|연도/.test(title)
            ? "timing"
            : /조언|전략|정리/.test(title)
              ? "action"
              : "self";
}
export function chapterManifest(tier: FishId): ChapterSpec[] {
  const rows =
    tier === "tuna"
      ? parts.flatMap(([part, theme, titles]) =>
          titles.map((title) => ({ part, theme, title })),
        )
      : base
          .slice(0, { mackerel: 5, salmon: 13, flounder: 30 }[tier])
          .map((title) => ({ title, part: "나의 운세", theme: theme(title) }));
  return rows.map((r, i) => ({
    ...r,
    id: `${tier}-${String(i + 1).padStart(2, "0")}`,
    ordinal: i,
  }));
}
