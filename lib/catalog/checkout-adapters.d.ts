import type { CatalogDepth, CatalogItem } from './product-catalog';

export type FlowV2CalendarType = 'solar' | 'lunar' | 'lunar_leap';

export interface FlowV2Person {
  name?: string;
  birthDate?: string;
  birthTime?: string;
  timeUnknown?: boolean;
  calendarType?: FlowV2CalendarType;
  gender?: '' | 'male' | 'female';
  profileId?: string;
}

export interface FlowV2Draft {
  me?: FlowV2Person;
  partner?: FlowV2Person;
  question?: string;
}

export interface CheckoutWrite {
  storage: 'session';
  key: string;
  value: Record<string, unknown>;
}

export interface CheckoutGap {
  channel: 'self' | 'partner' | 'question';
  reason: string;
}

export interface CheckoutPlan {
  productId: string;
  href: string;
  writes: CheckoutWrite[];
  gaps: CheckoutGap[];
}

export const SEO_LANDING_ENTRY_KEY: string;
export const COMPAT_PREMIUM_PREFILL_KEY: string;
export const TEA_QUESTION_DRAFT_KEY: string;
export const YEONGNYANGI_DRAFT_KEY: string;
export const TEA_DEFAULT_CUP_ID: string;
export const TEA_CUP_TOPICS: Readonly<Record<string, string>>;
export function normalizePerson(raw: unknown): Required<FlowV2Person> | null;
export function buildProfileCard(person: FlowV2Person | null | undefined): Record<string, unknown> | null;
export function buildCheckoutPlan(
  item: CatalogItem,
  depth?: CatalogDepth,
  draft?: FlowV2Draft,
  context?: { accountId?: string; now?: number },
): CheckoutPlan;
