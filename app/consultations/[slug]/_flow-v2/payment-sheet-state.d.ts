export type SheetOptionId = 'pass-store' | 'direct' | 'monthly' | 'pass-check';
export type SheetSelection = SheetOptionId | 'monthly-discount';
export type SheetPaymentMode = 'MEMBERSHIP_PASS' | 'DIRECT_KRW' | 'MOONLIGHT_STONE';
export type SheetOption = { id: SheetOptionId; allowed: boolean; enabled: boolean };
export type SheetDiscount = { quantity: number; discountKRW: number; payableKRW: number };
export type SheetModel = {
  options: SheetOption[]; auto: SheetSelection; discount: SheetDiscount | null; monthlyFull: boolean; passUsable: boolean;
  native: boolean; ios: boolean; listPriceKRW: number;
};
export type SheetBenefit = { kind: 'pass' | 'pass-check' | 'monthly' | 'monthly-discount'; label: string; amountKRW: number };
export type SheetQuote = {
  selection: SheetSelection; paymentMode: SheetPaymentMode; allowedPaymentModes: string[]; moonstoneQuantity: number;
  disablePassFirst: boolean; finalKRW: number | null; benefit: SheetBenefit | null;
  showMethods: boolean; showConsent: boolean; blocked: boolean; buttonLabel: string;
};
export type SheetStep = { call: 'setSelectedDirectPayMethod' | 'setRefundConsentAgreed' | 'runPaidAccessGate'; args: unknown[] };

export const RECENT_PAY_METHOD_KEY: string;
export const MAX_VISIBLE_PAY_METHODS: number;
export const MIN_DIRECT_PAYABLE_KRW: number;
export const SHEET_FAILURE_MESSAGE: string;
export const SHEET_OPTION_IDS: readonly SheetOptionId[];
export function formatSheetWon(value: number): string;
export function quoteMoonstoneDiscount(input: { listPriceKRW: number; membershipCreditCost: number; balance?: number }): SheetDiscount | null;
export function resolveSheetModel(input: {
  listPriceKRW: number; membershipCreditCost: number;
  policy: { directOnly?: boolean; passExcluded?: boolean; monthlyExcluded?: boolean; discountAllowed?: boolean };
  eligibility?: { passHasActive?: boolean; passCanUse?: boolean; monthlyCanUse?: boolean; monthlyBalance?: number } | null;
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
export function planSheetPay(input: { quote: SheetQuote | null; methodId?: string; gate: Record<string, unknown> }): { blocked: boolean; steps: SheetStep[] };
export function executeSheetPlan(
  steps: SheetStep[],
  impl: Partial<Record<SheetStep['call'], (...args: never[]) => unknown>>,
): Promise<{ ok: boolean; aborted?: string; result?: unknown }>;
