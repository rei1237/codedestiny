"use client";
import { useEffect, useState } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { recordPrimaryAction, recordQuietAction } from './RecordFrame';

type Delivery = { id: string; serviceName: string; status: 'pending' | 'completed' | 'review_required'; href: string };

// quietError: 보관함이 이미 오류 카드를 띄운 상태면 진행 상태의 오류 문장은 접는다(오류 두 번 방지). 진행 항목은 그대로 보인다.
export default function DeliveryProgress({ userId, quietError = false, summary = false }: { userId: string; quietError?: boolean; summary?: boolean }) {
  const [snapshot, setSnapshot] = useState<{ owner: string; items: Delivery[]; error: boolean }>({ owner: '', items: [], error: false });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let controller: AbortController | null = null;
    let disposed = false, inFlight = false, timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      clearTimeout(timer);
      if (inFlight || document.hidden || !navigator.onLine) return;
      inFlight = true; controller = new AbortController();
      const active = controller, deadline = setTimeout(() => active.abort(), 25000);
      try {
        const response = await authFetch('/api/records/delivery', { cache: 'no-store', signal: active.signal });
        const data = await response.json();
        if (!response.ok || data?.ok !== true || !Array.isArray(data.items)) throw new Error('DELIVERY_STATUS_UNAVAILABLE');
        if (!disposed) setSnapshot({ owner: userId, items: data.items, error: false });
      } catch {
        if (!disposed) setSnapshot(previous => ({ owner: userId, items: previous.owner === userId ? previous.items : [], error: true }));
      } finally {
        clearTimeout(deadline); inFlight = false;
        if (!disposed) timer = setTimeout(() => void refresh(), 15000);
      }
    };
    const wake = () => { void refresh(); };
    void refresh();
    document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake);
    return () => { disposed = true; controller?.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
  }, [userId, revision]);
  const current: {items:Delivery[]; error:boolean} = snapshot.owner === userId ? snapshot : { items: [], error: false };
  const viewed = (id: string) => { void authFetch('/api/records/delivery/viewed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }), keepalive: true }).catch(() => {}); };
  if (summary) {
    const item = current.items.find(row => row.status !== 'completed') || current.items[0];
    if (!item) return null;
    const review = item.status === 'review_required';
    const ready = item.status === 'completed';
    return <a data-home-delivery="" href={review ? '/points/history/' : item.href}
      onClick={() => { if (ready) viewed(item.id); }}>
      <span>{item.serviceName} · {ready ? '완료' : review ? '확인 필요' : '분석 중'}</span>
      <strong>{ready ? '내 결과 보기' : review ? '결제 내역 확인하기' : '진행 상황 보기'}</strong>
    </a>;
  }
  if (!current.items.length && (!current.error || quietError)) return null;
  return <section aria-labelledby="delivery-progress-title" className="mb-6 space-y-3 break-keep border-b border-[var(--cd-border)] pb-6">
    <h2 id="delivery-progress-title" className="text-lg font-normal [font-family:var(--font-display)]">지금 준비 중인 상담</h2>
    <p className="text-sm leading-relaxed">마스터가 풀이를 쓰는 동안 화면을 닫아도 괜찮아요. 다 쓰면 이 보관함에 그대로 담아 둘게요.</p>
    {current.error && !quietError && <p role="status" className="text-sm">진행 상태를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.</p>}
    <ul className="space-y-4">{current.items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><strong>{item.serviceName}</strong><p className="text-sm">{item.status === 'completed' ? '결과가 준비되었어요.' : item.status === 'review_required' ? '결제 내역과 상담 상태를 확인하고 있어요. 다시 결제하지 않아도 돼요.' : '마스터가 풀이를 쓰고 있어요.'}</p></div>
      <a className={recordPrimaryAction} onClick={() => { if (item.status === 'completed') viewed(item.id); }} href={item.status === 'review_required' ? '/points/history/' : item.href}>{item.status === 'completed' ? '결과 확인하기' : item.status === 'review_required' ? '결제 내역 확인하기' : '저장된 내용 확인하기'}</a>
    </li>)}</ul>
    <button className={recordQuietAction} type="button" onClick={() => setRevision(value => value + 1)}>진행 상태 새로고침</button>
  </section>;
}
