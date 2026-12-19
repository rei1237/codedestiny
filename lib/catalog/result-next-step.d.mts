import type { CatalogItem } from './product-catalog';

export const RESULT_NEXT_STEP: Readonly<Record<string, string>>;
export const LEGACY_PRODUCT_HREF: Readonly<Record<string, string>>;
export function pickNextCatalogItem(currentId: string): CatalogItem | null;
export function catalogItemHref(item: CatalogItem | null, flowV2?: boolean): string;
