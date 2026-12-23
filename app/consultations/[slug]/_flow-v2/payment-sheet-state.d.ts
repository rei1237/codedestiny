export type SheetPackOptionId = `pack:${string}`;
export type SheetOptionId = 'pass-store' | 'direct' | 'monthly' | 'event-discount' | 'pass-check' | SheetPackOptionId;
export type SheetSelection = SheetOptionId | 'monthly-discount';
export type SheetPaymentMode = 'MEMBERSHIP_PASS' | 'DIRECT_KRW' | 'MOONLIGHT_STONE' | 'SERVICE_PACK';
export type SheetPackInput = { id: string; label: string; remainingUses: number; available: boolean };
export type SheetPack = { id: string; label: string; remainingUses: number; usable: boolean };
export type SheetOption = { id: SheetOptionId; allowed: boolean; enabled: boolean };
export type SheetDiscount = { quantity: number; discountKRW: number; payableKRW: number };
export type EventMoonstones = { balance: number; expiresAt: string; discount: SheetDiscount | null };
export function eventMoonstonesFor(input: {
  pricing: {featureKey: string; amountKRW: number; membershipCreditCost: number; monthlyExcluded: boolean; monthlyCreditMultiplier: number};
  wallet: unknown; exchange: unknown; now?: number;
}): EventMoonstones | null;
export type SheetModel = {
  eventMoonstones?: EventMoonstones | null;
  options: SheetOption[]; auto: SheetSelection; discount: SheetDiscount | null; monthlyFull: boolean; monthlyUnknown: boolean;
  passUsable: boolean; packs: SheetPack[];
  native: boolean; ios: boolean; listPriceKRW: number;
};
/** 문구 키(catalog.sheet.<key>)와 치환값. amount 는 원 단위 숫자, 나머지는 그대로 넣는다. */
export type SheetCopyRef = { key: string; vars: Record<string, string | number> };
export type SheetBenefit = SheetCopyRef & { kind: 'pass' | 'pass-check' | 'monthly' | 'monthly-discount' | 'event-discount' | 'pack'; amountKRW: number };
export type SheetQuote = {
  selection: SheetSelection; paymentMode: SheetPaymentMode; allowedPaymentModes: string[]; moonstoneQuantity: number;
  disablePassFirst: boolean; finalKRW: number | null; benefit: SheetBenefit | null; packId?: string;
  showMethods: boolean; showConsent: boolean; blocked: boolean; button: SheetCopyRef | null;
};
export type SheetStep = { call: 'setSelectedDirectPayMethod' | 'setRefundConsentAgreed' | 'runPaidAccessGate' | 'redeemServicePack' | 'closeGateOverlay'; args: unknown[] };

export const RECENT_PAY_METHOD_KEY: string;
export const MAX_VISIBLE_PAY_METHODS: number;
export const MIN_DIRECT_PAYABLE_KRW: number;
export const SHEET_FAILURE_KEY: 'failure';
export const SHEET_OPTION_IDS: readonly SheetOptionId[];
export const SHEET_PACK_PREFIX: 'pack:';
export const SHEET_PACK_MODE: 'SERVICE_PACK';
export function quoteMoonstoneDiscount(input: { listPriceKRW: number; membershipCreditCost: number; balance?: number }): SheetDiscount | null;
export function resolveSheetModel(input: {
  listPriceKRW: number; membershipCreditCost: number;
  policy: { directOnly?: boolean; passExcluded?: boolean; monthlyExcluded?: boolean; discountAllowed?: boolean };
  eligibility?: { passHasActive?: boolean; passCanUse?: boolean; monthlyCanUse?: boolean; monthlyBalance?: number; monthlyKnown?: boolean } | null;
  packs?: SheetPackInput[] | null;
  eventMoonstones?: EventMoonstones | null;
  signedIn?: boolean; native?: boolean; ios?: boolean;
}): SheetModel;
export function monthlySelectionFor(model: SheetModel): SheetSelection | '';
export function selectionForOption(model: SheetModel, optionId: SheetOptionId): SheetSelection | '';
export function optionForSelection(selection: SheetSelection): SheetOptionId;
export function quoteSelection(model: SheetModel, selection: SheetSelection): SheetQuote;
export function resolvePayMethods(input: {
  order: readonly string[]; isEnabled: (id: string) => boolean; recent?: string | null; fallback?: string; max?: number;
}): { visible: string[]; selected: string };
export function planSheetOpen(): SheetStep[];
export function planSheetClose(): SheetStep[];
export function planSheetFailure(requestId: string | null | undefined): SheetStep[];
export function planSheetPay(input: { quote: SheetQuote | null; methodId?: string; gate: Record<string, unknown> }): { blocked: boolean; steps: SheetStep[] };
export function executeSheetPlan(
  steps: SheetStep[],
  impl: Partial<Record<SheetStep['call'], (...args: never[]) => unknown>>,
): Promise<{ ok: boolean; aborted?: string; result?: unknown }>;
