'use client';

// FLOW_V2 상품 화면 입력 초안. 이 탭의 sessionStorage(cd:flowv2:draft:<id>)에만 두고, 저장이 막히면 메모리로만 유지한다.
// 🔴 개인정보를 URL 에 싣지 않는다. 결제는 기존 상품 페이지에서 일어나므로, 이 초안은 그 페이지로 인계(startCheckout)하는
// 순간 지운다 — 인계 뒤의 입력 정본은 기존 페이지의 채널(checkout-adapters.mjs)이다.
import { useCallback, useEffect, useState } from 'react';
import type { CatalogDepth } from '@/lib/catalog/product-catalog';
import type { FlowV2Draft } from '@/lib/catalog/checkout-adapters';

export type CatalogDraftState = FlowV2Draft & { depth: CatalogDepth };

const memory = new Map<string, CatalogDraftState>();
export const catalogDraftKey = (id: string) => `cd:flowv2:draft:${id}`;
const EMPTY: CatalogDraftState = { depth: 'base', me: {}, partner: {}, question: '', cupId: '' };

function read(id: string): CatalogDraftState {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(catalogDraftKey(id)) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        depth: raw.depth === 'deep' ? 'deep' : 'base',
        me: raw.me && typeof raw.me === 'object' ? raw.me : {},
        partner: raw.partner && typeof raw.partner === 'object' ? raw.partner : {},
        question: typeof raw.question === 'string' ? raw.question : '',
        cupId: typeof raw.cupId === 'string' ? raw.cupId : '',
      };
    }
  } catch { /* 저장소가 막히면 메모리 초안을 쓴다. */ }
  return memory.get(id) || EMPTY;
}

export function clearCatalogDraft(id: string) {
  memory.delete(id);
  try { window.sessionStorage.removeItem(catalogDraftKey(id)); } catch { /* optional store */ }
}

export function useCatalogDraft(catalogId: string) {
  const [draft, setDraft] = useState<CatalogDraftState>(EMPTY);
  // 첫 저장은 읽어 온 초안이 화면에 반영된 뒤에만 한다(빈 초안으로 덮어쓰지 않게).
  const [ready, setReady] = useState(false);
  useEffect(() => { setDraft(read(catalogId)); setReady(true); }, [catalogId]);
  useEffect(() => {
    if (!ready) return;
    memory.set(catalogId, draft);
    try { window.sessionStorage.setItem(catalogDraftKey(catalogId), JSON.stringify(draft)); } catch { /* memory only */ }
  }, [catalogId, draft, ready]);
  const update = useCallback((patch: Partial<CatalogDraftState>) => setDraft((prev) => ({ ...prev, ...patch })), []);
  return { draft, update, ready };
}
