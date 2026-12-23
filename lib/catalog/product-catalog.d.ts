export type CatalogNarrator = 'yeoni' | 'yeongnyangi' | 'neo';
export type CatalogCategory = 'today' | 'love' | 'money-work' | 'life-flow' | 'tarot' | 'compatibility';
export type CatalogInputs = 'me' | 'me+partner' | 'me+question';
export type CatalogDepth = 'base' | 'deep';

export interface CatalogLegacy {
  productId: string;
  tier?: string;
  mode?: string;
}

export interface CatalogDeep {
  price: number;
  labelKey: string;
  extraChapters: number | null;
  legacy?: CatalogLegacy;
}

export interface CatalogItem {
  id: string;
  titleKey: string;
  hookKey: string | null;
  worldNameKey: string | null;
  narrator: CatalogNarrator | null;
  host: string | null;
  category: CatalogCategory;
  price: number;
  deep: CatalogDeep | null;
  inputs: CatalogInputs;
  legacy: CatalogLegacy;
  homeVisible: boolean;
  sortOrder: number;
  /** 컨셉 상담(lib/concept-consult) 에서 펼친 항목. */
  concept?: boolean;
}

export const CATALOG_NARRATORS: readonly CatalogNarrator[];
export const CATALOG_CATEGORIES: readonly CatalogCategory[];
export const CATALOG_INPUTS: readonly CatalogInputs[];
export const HOME_VISIBLE_LIMIT: number;
export const PRODUCT_CATALOG: readonly CatalogItem[];
export function getCatalogItem(id: string): CatalogItem | null;
export function listHomeCatalog(): CatalogItem[];
export function listConceptCatalog(): CatalogItem[];
export function listCatalogByCategory(category: CatalogCategory): CatalogItem[];
export function resolveCatalogPurchase(
  item: CatalogItem | null,
  depth?: CatalogDepth,
): { depth: CatalogDepth; price: number; legacy: CatalogLegacy } | null;
