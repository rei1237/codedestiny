import type { DomainContext, DomainId, PackageId } from '../shared/contracts';
import type { RuntimeLocale } from '../../../../lib/i18n/locale-normalize.js';

export const ASK_EVIDENCE_VERSION = 'ask-evidence-v1' as const;
// 2026-12-24 ask-first-chapter-v4. A new ask order pins it on its own packet while YEONGNYANGI_ASK_GUIDE_V4 is on;
// a packet without it (every stored order) keeps the v2/v3 prompt, evidence tags and validator unchanged.
export const ASK_GUIDE_V4 = 'ask-first-chapter-v4' as const;
export const ASK_GUIDE_V4_FLAG = 'YEONGNYANGI_ASK_GUIDE_V4';
import { ASK_CATEGORIES } from '../../../lib/question-intent.js';
export { ASK_CATEGORIES };
export type AskCategory = typeof ASK_CATEGORIES[number];
export type EvidenceSystem = DomainId | 'numerology';
export type EvidenceSubject = 'self' | 'partner' | 'relationship';
export type EvidenceResolution = 'year' | 'month' | 'day' | 'instant' | 'period';
export interface EvidenceSource {
  system: EvidenceSystem;
  contextDomain: DomainId;
  factId: string;
  path: string;
  engineVersion: string;
}
export interface AskFact {
  id: string;
  group: 'structure' | 'relationship' | 'cards' | 'timing';
  label: string;
  value: unknown;
  tags: AskCategory[];
  subject: EvidenceSubject;
  source: EvidenceSource;
  timeDependent: boolean;
  access: 'standard' | 'professional';
}
export interface AskTiming extends AskFact {
  group: 'timing';
  from: string;
  to: string;
  resolution: EvidenceResolution;
}
export interface EvidenceNote {
  code: 'BIRTH_TIME_UNKNOWN' | 'PARTNER_TIME_UNKNOWN' | 'TIME_DEPENDENT_OMITTED'
    | 'TIMING_COVERAGE_PARTIAL' | 'UNVERIFIED_TRANSIT_OMITTED' | 'ENGINE_LIMITATIONS'
    | 'PARTNER_NOT_PROVIDED';
  system?: EvidenceSystem;
}
export interface EvidencePacket {
  packet_version: typeof ASK_EVIDENCE_VERSION;
  guide?: typeof ASK_GUIDE_V4;
  today: string;
  locale: RuntimeLocale;
  engines: DomainId[];
  schools: Partial<Record<DomainId,string>>;
  tier: PackageId;
  window: { from: string; to: string };
  reliability: {
    time_dependent_fields_valid: boolean;
    birth_time_known: boolean;
    notes: EvidenceNote[];
  };
  facts: AskFact[];
  timing: AskTiming[];
  partner: null | { birth_time_known: boolean };
}
// Only engine results enter this boundary. No raw profile, question, or user ID.
export interface PacketInput {
  includeSajuCycles?: boolean;
  /** ask-first-chapter-v4 주문(guide)만 켠다. 꺼져 있으면 패킷은 이전과 같다. */
  includeSajuJudgement?: boolean;
  /** v4: 연애 시기 근거(romanceTiming)를 연애·재회·결혼·궁합 질문에만 싣고, 패킷에 guide 를 남긴다. */
  guide?: typeof ASK_GUIDE_V4;
  contexts: Partial<Record<DomainId, DomainContext>>;
  today: string;
  locale?: string;
  tier: PackageId;
  birthTimeKnown: boolean;
  birthProfileAvailable?: boolean;
  partnerTimeKnown?: boolean;
}
