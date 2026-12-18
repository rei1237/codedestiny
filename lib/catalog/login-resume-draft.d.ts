import type { CatalogDepth } from './product-catalog';
import type { FlowV2Draft } from './checkout-adapters';

export const LOGIN_RESUME_QUERY: 'lw';
export const LOGIN_RESUME_PREFIX: string;
export const LOGIN_RESUME_TTL_MS: number;

export interface LoginResumePayload {
  depth: CatalogDepth;
  draft: FlowV2Draft;
  autoOpen?: boolean;
}

export interface LoginResumeStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function isLoginResumeToken(value: unknown): value is string;
export function buildResumeNextPath(catalogId: string, token: string): string | null;
export function createLoginResumeDraftStore(deps: {
  storages: Array<LoginResumeStorage | null | undefined>;
  now?: () => number;
  randomBytes?: (n: number) => Uint8Array;
}): {
  save(catalogId: string, payload: { depth: CatalogDepth; draft: FlowV2Draft }): string | null;
  take(token: string | null | undefined, catalogId: string): (LoginResumePayload & { autoOpen: boolean }) | null;
  purgeExpired(): void;
};
