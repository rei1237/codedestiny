'use client';
import { useEffect, useRef, useState } from 'react';
import { focusOrderSection } from '@/app/components/purchase-flow/ExistingOrder';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, refreshAuth, useAuthStore } from '@/app/_lib/auth-store';
import { YEONI_BEAUTY_ORDER_ID } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import BeautyResultPreview, { type BeautyPreviewResult } from '../dev/yeoni-beauty/BeautyResultPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

type State = { orderId: string; state: string; deliveryDueAt?: string; paymentConfirmed: boolean; result?: BeautyPreviewResult };
const labels: Record<string, string> = {
  awaiting_payment: '결제 확인 전이에요.', funding_pending: '결제를 확인하고 있어요.',
  queued: '관리 정보를 정리할 차례를 기다리고 있어요.', generating: '관리 정보를 정리하고 있어요.',
  completed: '뷰티 레시피가 준비됐어요.', failed: '결과를 만들지 못했어요. 결제한 수단으로 자동 환불하고, 이용권·월정석은 차감을 복원해 드려요. 결제 취소를 요청하면 더 빨리 처리돼요.',
  refund_pending: '취소 요청을 접수했어요. 환급을 확인 중이에요.', refund_review: '환급을 확인 중이에요. 고객센터에서 이어서 도와드려요.',
  refunded: '환급 또는 원 차감 복원이 확인됐어요.', unavailable: '현재 이 결과를 열 수 없어요.',
  content_deleted: '개인화 결과를 삭제했어요.',
};
const accountId = (user: ReturnType<typeof getAuthState>['user']) => String(user?.id || user?._id || user?.userId || '');

async function request(name: string, id?: string, signal?: AbortSignal) {
  const response = await authFetch(`/api/yeoni-beauty/${name}`, { method: 'POST', cache: 'no-store', signal,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(id ? { orderId: id } : {}) });
  return response.json();
}

export default function BeautyOrderPanel() {
  const auth = useAuthStore();
  const [initial, setInitial] = useState<{ id: string; paymentId: string } | null>(null);
  const [record, setRecord] = useState<State | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const owner = accountId(auth.user);
  const manual = useRef(false);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const id = query.get('orderId') || '';
    const paymentId = query.get('paymentId') || '';
    if (YEONI_BEAUTY_ORDER_ID.test(id)) setInitial({ id, paymentId: /^cd[a-f0-9]{38}$/.test(paymentId) ? paymentId : '' });
    void refreshAuth({ silent: true }).catch(() => {});
  }, []);
  useEffect(() => { setRecord(null); setMessage(''); setConfirmDelete(false); }, [owner]);
  useEffect(() => {
    if (!initial || !owner || !auth.isAuthenticated) return;
    const { id, paymentId } = initial;
    manual.current = false;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function poll() {
      try {
        const result = await request('status', id, controller.signal);
        if (controller.signal.aborted || manual.current || owner !== accountId(getAuthState().user) || !result.ok) return;
        if (result.state === 'completed') {
          const saved = await request('read', id, controller.signal);
          if (controller.signal.aborted || manual.current || owner !== accountId(getAuthState().user)) return;
          if (saved.ok) setRecord(saved);
          else setMessage('주문을 열 수 없어요. 상태를 다시 확인하거나 고객센터에 문의해 주세요.');
          return;
        }
        setRecord(result);
        if (['awaiting_payment', 'funding_pending', 'queued', 'generating'].includes(result.state) && ++attempts < 12)
          timeout = setTimeout(() => void poll(), 5000);
      } catch { /* The manual status action remains available. */ }
    }
    async function resume() {
      if (paymentId) {
        // A redirect identifier is a lookup hint. The common handler still checks the owner and PG facts.
        await authFetch(`/api/payments/orders/${paymentId}/confirm`, {
          method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: '{}',
        }).catch(() => {});
      }
      if (!controller.signal.aborted) await poll();
    }
    void resume();
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [initial, owner, auth.isAuthenticated]);
  async function action(op: string, orderId?: string) {
    if (busy || !auth.isAuthenticated) return;
    manual.current = true;
    setBusy(true);
    setMessage('');
    try {
      let result = await request(op, orderId);
      if (result.ok && (op === 'latest' || op === 'status') && result.state === 'completed') result = await request('read', result.orderId);
      if (accountId(getAuthState().user) !== owner) return;
      if (result.ok) {
        setRecord(result);
        setConfirmDelete(false);
      }
      else setMessage(result.code === 'NOT_FOUND' ? '이 계정에 확인할 주문이 없어요.'
        : result.code === 'CONTACT_SUPPORT_FOR_DELIVERED_RESULT' ? '제공된 결과의 하자나 누락은 고객센터에서 확인해 드려요.'
          : '주문을 열 수 없어요. 상태를 다시 확인하거나 고객센터에 문의해 주세요.');
    } catch { setMessage('잠시 후 주문 상태를 다시 확인해 주세요.'); }
    finally { setBusy(false); }
  }

  const id = record?.orderId || initial?.id;
  return <section ref={initial ? focusOrderSection : undefined} className={styles.panel} aria-labelledby="beauty-owned">
    <h2 id="beauty-owned">내 뷰티 레시피</h2>
    {auth.authReady && !auth.isAuthenticated ? <a className={styles.primary} href={initial ? '/login/?next=' + encodeURIComponent('/yeoni-beauty/?orderId=' + initial.id + (initial.paymentId ? '&paymentId=' + initial.paymentId : '') + '#beauty-owned') : '/login/?next=%2Fyeoni-beauty%2F'}>로그인하고 결과 보기</a>
      : <div className={styles.actions}>
        <button className={record?.state === 'failed' ? styles.secondary : styles.primary} disabled={busy || !auth.authReady} onClick={() => void action(id ? 'status' : 'latest', id || undefined)}>내 뷰티 레시피 보기</button>
        {record && ['queued','generating'].includes(record.state) && <>
          <button className={styles.secondary} disabled={busy} onClick={() => void action('retry', id)}>이 주문의 생성 상태 확인</button>
          <button className={styles.secondary} disabled={busy} onClick={() => void action('cancel', id)}>결과 제공 전 취소 요청</button>
        </>}
        {/* After the final attempt retry has nothing to run, so a failed order offers only the existing cancel and refund path. */}
        {record?.state === 'failed' && <button className={styles.primary} disabled={busy} onClick={() => void action('cancel', id)}>결제 취소 요청하기</button>}
        {record && <a className={styles.textLink} href="/contact/">하자·누락 및 환급 문의</a>}
      </div>}
    <p role="status" className={styles.feedback}>{message || (busy ? '주문을 확인하고 있어요.' : labels[record?.state || ''])}</p>
    {record?.deliveryDueAt && <p>완성본 제공 기한 · {new Date(record.deliveryDueAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })} 자정 전 (한국시간)</p>}
    {record?.result && <>
      <BeautyResultPreview mock={false} result={record.result} />
      {confirmDelete ? <div className={styles.actions}>
        <p>개인화 입력과 결과를 삭제하면 다시 열 수 없어요. 결제 내역에서 거래는 확인할 수 있어요.</p>
        <button className={styles.secondary} disabled={busy} onClick={() => void action('erase', id)}>결과 삭제하기</button>
        <button className={styles.secondary} disabled={busy} onClick={() => setConfirmDelete(false)}>돌아가기</button>
      </div> : <button className={styles.secondary} disabled={busy} onClick={() => setConfirmDelete(true)}>내 결과 삭제</button>}
    </>}
    {/* 주문 주소(?orderId=)로 들어오면 신청 폼이 접힌다. 새로 신청할 길을 항상 둔다. */}
    {initial && <a className={styles.textLink} href="/yeoni-beauty/">새로 신청하기</a>}
    <a className={styles.textLink} href="/records/">보관함 열기</a>
  </section>;
}
