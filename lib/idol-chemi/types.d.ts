// 최애 케미 엔진·데이터 공용 타입 (실행 코드는 .js — 워커와 Next 가 함께 import 한다).

export type ElementKey = "wood" | "fire" | "earth" | "metal" | "water";
export type YinYang = "yang" | "yin";
export type CalendarType = "solar" | "lunar" | "lunar_leap";
export type SignalTone = "harmony" | "friction" | "neutral";
export type SignalStrength = "high" | "medium" | "low";
export type PartnerKind = "roster" | "preset";

export type ChemiTypeId =
  | "telepathy"
  | "same-wave"
  | "accel-brake"
  | "locked-in"
  | "quiet-care"
  | "hype-charger"
  | "push-pull"
  | "cross-learn"
  | "slow-burn";

export interface ChemiTypeMeta {
  id: ChemiTypeId;
  order: number;
  nameKo: string;
  shortKo: string;
  ruleKo: string;
}

export interface ChemiPillar {
  stem: string;
  branch: string;
  ganji: string;
  ganjiHanja: string;
  stemElement: ElementKey;
  branchElement: ElementKey;
}

export interface ChemiPillars {
  year: ChemiPillar;
  month: ChemiPillar;
  day: ChemiPillar;
  dayStemElement: ElementKey;
  yinYang: YinYang;
  elementCounts: Record<ElementKey, number>;
  strongest: ElementKey;
  weakest: ElementKey;
  lacking: readonly ElementKey[];
  includeHour: false;
}

export interface ChemiSignal {
  key: string;
  tone: SignalTone;
  weight: number;
  evidenceKo: string;
}

export interface ChemiPartnerRecord {
  kind: PartnerKind;
  id: string;
  displayName: string;
  displayNameEn: string;
  groupLabel: string;
  groupLabelEn: string;
  groupId: string | null;
  category: string;
  birthDate: string;
  birthTimeKnown: false;
  status: "active" | "inactive";
  sourceVersion: string;
  searchText: string;
}

export interface ChemiPartnerRef {
  kind: PartnerKind;
  id: string;
}

export interface ChemiUserInput {
  birthDate: string;
  calendarType?: CalendarType;
  isLeapMonth?: boolean;
  /** 받아도 버린다(대칭 비교). */
  birthTime?: string;
}

export interface ChemiInput {
  user: ChemiUserInput;
  partner: ChemiPartnerRecord;
  /** YYYY-MM-DD. 호출자가 넘긴다(엔진은 시계를 읽지 않음). */
  referenceDate: string;
}

export type ChemiScoreAxis = "emotion" | "excitement" | "stability" | "fanBias" | "longTerm" | "communication";

/** 6축 세부 점수 + 총점(40~99) + 등급. 서버·클라이언트가 같은 명식·신호로 계산한다. */
export type ChemiScore = Readonly<Record<ChemiScoreAxis, number>> & {
  readonly total: number;
  readonly grade: string;
  readonly gradeTitle: string;
  readonly pairingTitle: string;
};

export interface ChemiResult {
  engineVersion: string;
  rulesVersion: string;
  rosterVersion: string;
  inputHash: string;
  copySeed: string;
  chemiTypeId: ChemiTypeId;
  chemiTypeNameKo: string;
  chemiTypeShortKo: string;
  chemiTypeRuleKo: string;
  matchedSignalKeys: readonly string[];
  signalStrength: SignalStrength;
  scoreVersion: string;
  /** score.total 과 같다. */
  chemiIndex: number;
  score: ChemiScore;
  signals: readonly ChemiSignal[];
  dataGaps: readonly string[];
  minorMode: boolean;
  pillars: { user: ChemiPillars; partner: ChemiPillars };
  partner: { kind: PartnerKind; id: string; displayName: string; groupLabel: string; groupId: string | null };
}

export interface ChemiCopyPoint {
  label: string;
  text: string;
  evidenceKo: string;
}

export type ChemiReadingTone = "harmony" | "friction" | "neutral";

export interface ChemiReadingStep {
  key: "dayStem" | "dayBranch" | "zodiac" | "element" | "tenGod";
  label: string;
  /** 이 단계에서 무엇을 보는지(궁합 보는 방식). */
  method: string;
  pair: { me: string; partner: string } | null;
  mark: { tone: ChemiReadingTone; label: string } | null;
  relationKo: string;
  headline: string;
  text: string;
  evidenceKo: string;
}

export interface ChemiReadingRole {
  label: string;
  who: string;
  text: string;
  evidenceKo: string;
}

/** 사주로 보는 궁합 5단계 풀이 + 상상 역할표. chemi-copy-2.1.0 부터 있다. */
export interface ChemiReading {
  label: string;
  summary: {
    headline: string;
    text: string;
    tally: Record<ChemiReadingTone, number>;
    best: string | null;
    watch: string | null;
  };
  steps: ChemiReadingStep[];
  roles: { label: string; items: ChemiReadingRole[] };
}

export interface ChemiCopy {
  copyVersion: string;
  title: string;
  shortTitle: string;
  oneLiner: string;
  points: ChemiCopyPoint[];
  /** 옛 저장 기록(chemi-copy-2.0.0 이하)에는 없다. */
  reading?: ChemiReading;
  scenario: { label: string; setting: string; text: string };
  caution: { label: string; text: string; evidenceKo: string };
  finish: { label: string; text: string };
  notices: string[];
}

export interface RosterGroupSummary {
  id: string;
  nameKo: string;
  nameEn: string;
  debutYear: number;
  memberCount: number;
}
