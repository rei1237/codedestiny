'use client';

// FLOW_V2 상품 화면 입력 초안. 이 탭의 sessionStorage(cd:flowv2:draft:<id>)에만 두고, 저장이 막히면 메모리로만 유지한다.
// 🔴 개인정보를 URL 에 싣지 않는다. 결제는 기존 상품 페이지에서 일어나므로, 이 초안은 그 페이지로 인계(startCheckout)하는
// 순간 지운다 — 인계 뒤의 입력 정본은 기존 페이지의 채널(checkout-adapters.mjs)이다.
import { useCallback, useEffect, useState } from 'react';
import { readDestinyProfileAccountId } from '@/app/_lib/profile-card-storage';
import { useAuthStore } from '@/app/_lib/auth-store';
import { LOGIN_RESUME_QUERY } from '@/app/_lib/login-resume-draft';
import type { CatalogDepth } from '@/lib/catalog/product-catalog';
import type { FlowV2Draft } from '@/lib/catalog/checkout-adapters';

export type CatalogDraftState = FlowV2Draft & { depth: CatalogDepth };

type OwnedDraft = CatalogDraftState & { accountId: string };
const memory = new Map<string, OwnedDraft>();
const PREFIX = 'cd:flowv2:draft:';
export const catalogDraftKey = (id: string) => PREFIX + id;
const EMPTY: CatalogDraftState = { depth: 'base', me: {}, partner: {}, question: '', cupId: '' };

function read(id: string, accountId: string): CatalogDraftState {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(catalogDraftKey(id)) || 'null');
    if (raw && raw.accountId === accountId) {
      return {
        depth: raw.depth === 'deep' ? 'deep' : 'base',
        me: raw.me && typeof raw.me === 'object' ? raw.me : {},
        partner: raw.partner && typeof raw.partner === 'object' ? raw.partner : {},
        question: typeof raw.question === 'string' ? raw.question : '',
        cupId: typeof raw.cupId === 'string' ? raw.cupId : '',
      };
    }
  } catch { /* 저장소가 막히면 메모리 초안을 쓴다. */ }
  const cached = memory.get(id);
  return cached?.accountId === accountId ? cached : EMPTY;
}

export function clearCatalogDraft(id: string) {
  memory.delete(id);
  try { window.sessionStorage.removeItem(catalogDraftKey(id)); } catch { /* optional store */ }
}

// 이 탭의 상품 입력만 정리한다. 로그인 복귀 토큰, 결제 복귀와 기존 결과는 별도 경로다.
function discardForeignDrafts(accountId: string) {
  for (const [id, entry] of memory) if (entry.accountId !== accountId) memory.delete(id);
  try {
    const store = window.sessionStorage;
    for (let index = store.length - 1; index >= 0; index--) {
      const key = store.key(index);
      if (!key?.startsWith(PREFIX)) continue;
      let owner: unknown;
      try { owner = JSON.parse(store.getItem(key) || 'null')?.accountId; } catch { /* 소유자 미상 */ }
      if (owner !== accountId) store.removeItem(key);
    }
  } catch { /* 저장소가 막혀도 메모리의 계정 경계는 유지한다. */ }
}

export function useCatalogDraft(catalogId: string) {
  const { authReady, user } = useAuthStore();
  const [entry, setEntry] = useState<{ id: string; owner: string; draft: CatalogDraftState } | null>(null);
  useEffect(() => {
    const sync = () => {
      const owner = readDestinyProfileAccountId();
      discardForeignDrafts(owner);
      const draft = read(catalogId, owner);
      setEntry(prev => prev?.id === catalogId && prev.owner === owner ? prev : { id: catalogId, owner, draft });
    };
    const storage = (event: StorageEvent) => { if (!event.key || event.key === 'fortune_auth_user') sync(); };
    sync();
    window.addEventListener('cd:auth-changed', sync);
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('cd:auth-changed', sync);
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', sync);
    };
  }, [catalogId, user?.id]);
  useEffect(() => {
    if (!entry || entry.id !== catalogId || entry.owner !== readDestinyProfileAccountId()) return;
    const owned = { ...entry.draft, accountId: entry.owner };
    memory.set(catalogId, owned);
    try { window.sessionStorage.setItem(catalogDraftKey(catalogId), JSON.stringify(owned)); } catch { /* memory only */ }
  }, [catalogId, entry]);
  const update = useCallback((patch: Partial<CatalogDraftState>) => {
    const owner = readDestinyProfileAccountId();
    setEntry(prev => prev?.id === catalogId && prev.owner === owner
      ? { ...prev, draft: { ...prev.draft, ...patch } } : prev);
  }, [catalogId]);
  const current = entry?.id === catalogId && entry.owner === readDestinyProfileAccountId();
  // 게스트 초안은 계정으로 복사하지 않는다. 로그인 복귀는 기존 일회용 토큰으로만 복원한다.
  const ready = current && (authReady || !new URLSearchParams(window.location.search).has(LOGIN_RESUME_QUERY));
  return { draft: current ? entry.draft : EMPTY, update, ready };
}
