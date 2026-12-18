'use client';

// 새 상품 화면의 CTA → 기존 상품 페이지. 결제창(PG)을 열지 않고 결제·차감 함수를 부르지 않는다.
// 기존 페이지가 읽는 sessionStorage 채널에 입력을 쓰고, 이 화면의 초안을 지운 뒤 문서 이동만 한다.
import { readDestinyProfileAccountId } from '@/app/_lib/profile-card-storage';
import { buildCheckoutPlan, type FlowV2Draft } from '@/lib/catalog/checkout-adapters';
import type { CatalogDepth, CatalogItem } from '@/lib/catalog/product-catalog';
import { clearCatalogDraft } from './useCatalogDraft';

export function startCheckout(item: CatalogItem, depth: CatalogDepth, draft: FlowV2Draft) {
  const plan = buildCheckoutPlan(item, depth, draft, { accountId: readDestinyProfileAccountId(), now: Date.now() });
  for (const write of plan.writes) {
    try { window.sessionStorage.setItem(write.key, JSON.stringify(write.value)); } catch { /* 이동은 그대로 한다. */ }
  }
  clearCatalogDraft(item.id);
  window.location.assign(plan.href);
  return plan;
}
