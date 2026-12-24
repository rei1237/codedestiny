import type { CatalogItem } from './product-catalog';

export const RESULT_NEXT_STEP: Readonly<Record<string, string>>;
export const LEGACY_PRODUCT_HREF: Readonly<Record<string, string>>;
export function pickNextCatalogItem(currentId: string): CatalogItem | null;
export type NextRecommendation = { item: CatalogItem; reasonKey: string };
export const RESULT_NEXT_CANDIDATES: Readonly<Record<string, ReadonlyArray<{ id: string; reasonKey: string }>>>;
export const RESULT_NEXT_CONCERN_PRODUCTS: Readonly<Record<string, readonly string[]>>;
export const RESULT_NEXT_CONCERN_REASON: Readonly<Record<string, string>>;
export const RESULT_NEXT_DEFAULT_REASON: string;
export function pickNextRecommendation(
  currentId: string,
  options?: { seenIds?: readonly string[]; concern?: string; dismissedIds?: readonly string[] },
): NextRecommendation | null;
export function catalogItemHref(item: CatalogItem | null, flowV2?: boolean): string;
