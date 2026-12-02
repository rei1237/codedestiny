export type DomainId = "saju" | "sukuyo" | "vedic" | "astrology" | "ziwei" | "tarot";
export type FishId = "mackerel" | "salmon" | "flounder" | "tuna";
export type PackageId = FishId | 'assorted' | 'omakase';
export interface Place { name?: string; latitude: number; longitude: number; timezone: string; source?: string }
export interface BirthProfile {
  birthDate: string;
  birthTime?: string;
  gender?: "male" | "female";
  calendarType: "solar";
  birthPlace?: Place;
  residence?: Place;
  originalCalendar?: { date: string; type: 'solar' | 'lunar'; leapMonth: boolean };
}
export interface FortuneInput {
  participants?: {self:string;partner:string};
  consultationKind?: string;
  readingMode?: 'personal' | 'compatibility';
  personA?: BirthProfile;
  topicId?: string;
  spreadId?: string;
  personB?: BirthProfile;
  question: string;
}
export interface Evidence {
  id: string;
  label: string;
  value: unknown;
}
export interface DomainContext {
  engineFactProtocol?: "engine-facts-v1";
  engineFacts?: ReturnType<typeof import("../../../lib/engine-fact-snapshot.js").createEngineFactSnapshot>;
  domain: DomainId;
  engineVersion: string;
  calculatedAt: string;
  /** 기준일에 적용한 입춘 세운. 질문용 과거 연도를 덧붙이기 전의 첫 행이다. */
  baseLuckYear?: number;
  facts: Evidence[];
  limitations: string[];
  /** 사주만. 원국 판정 기준(lib/saju/natal-core). 없거나 다르면 이전 기준으로 계산된 저장본이다. */
  natalCore?: { version: string; ruleProfile: string; analysisId: string };
  /** 사주만. 승인 격국·용신 후보로 새로 계산한 결과에만 있다. */
  approvedSajuRules?: string[];
  approvedSajuProjection?: 'candidate-facts-v1';
}
export interface FortuneResult {
  title: string;
  summary: string;
  sections: { title: string; content: string; evidence: string[] }[];
  yeongnyangiComment: string;
  cautions: string[];
}
export interface FortuneLLMRequest {
  deliveryContract?: string;
  outputBudgetVersion?: string;
  locale?: import('../reading-locale').ReadingLocale;
  maxProviderAttempts?: number;
  maxOutputTokens?: number;
  system: string;
  domainRules: string;
  calculatedData: DomainContext;
  userQuestion: string;
  outputSchema: object;
  sectionTitles: string[];
  promptVersion: string;
}
export interface FortuneLLMResponse {
  usage?: { input: number; output: number };
  result: unknown;
  provider: string;
  model: string;
}
export interface LLMProvider {
  generate(request: FortuneLLMRequest): Promise<FortuneLLMResponse>;
}
export interface CalculationOptions { verifiedSukuyo?: boolean; runtimeEnv?: Record<string, unknown>; asOf?: string; /** Order instant (ISO); saju compares 입춘·절입 with it. */ asOfInstant?: string; tarotFusion?: boolean; relationshipReading?: boolean; /** 과거 경험 설문(정규화됨). 대운·세운 해석 보정에만 쓴다. */ experience?: import('../saju/experience').ExperienceAnswer[]; }

export interface FortuneDomain {
  id: DomainId;
  validateInput(input: unknown): FortuneInput;
  calculate(
    input: FortuneInput,
    options?: CalculationOptions,
  ): Promise<DomainContext>;
  buildContext(calculated: DomainContext): DomainContext;
  buildPrompt(
    input: FortuneInput,
    context: DomainContext,
    fish: FishId,
  ): FortuneLLMRequest;
  validateResult(result: unknown, context: DomainContext): FortuneResult;
}
export class FortuneError extends Error {
  // Optional diagnostic token (manifest IDs only, never model text or personal data).
  declare detail?: string;
  constructor(
    public code: string,
    public status = 400,
    detail?: string,
  ) {
    super(code);
    if (detail) this.detail = detail;
  }
}
