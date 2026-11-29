'use client';
import { useEffect, useState } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, refreshAuth, useAuthStore } from '@/app/_lib/auth-store';
import BeautyResultPreview, { type BeautyPreviewResult } from '../dev/yeoni-beauty/BeautyResultPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

type State = { orderId: string; state: string; paymentConfirmed: boolean; result?: BeautyPreviewResult };
const labels: Record<string, string> = {
  awaiting_payment: '결제 확인 전이에요.', funding_pending: '결제를 확인하고 있어요.',
  queued: '관리 정보를 정리할 차례를 기다리고 있어요.', generating: '관리 정보를 정리하고 있어요.',
  completed: '뷰티 레시피가 준비됐어요.', failed: '결과를 저장하지 못했어요.',
  refund_pending: '취소 요청을 접수했어요. 환급을 확인 중이에요.', refund_review: '환급을 확인 중이에요. 고객센터에서 이어서 도와드려요.',
  refunded: '환급 또는 원 차감 복원이 확인됐어요.', unavailable: '현재 이 결과를 열 수 없어요.',
  content_deleted: '개인화 결과를 삭제했어요.',
};

export default function BeautyOrderPanel() {
  const auth = useAuthStore();
  const [initial, setInitial] = useState('');
  const [record, setRecord] = useState<State | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const owner = String(auth.user?.id || auth.user?.userId || '');
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('orderId') || '';
    if (/^yb-[a-f0-9]{32}$/.test(id)) setInitial(id);
    void refreshAuth({ silent: true }).catch(() => {});
  }, []);
  useEffect(() => { setRecord(null); setMessage(''); setConfirmDelete(false); }, [owner]);
  async function action(op: string, orderId?: string) {
    if (busy || !auth.isAuthenticated) return;
    setBusy(true);
    setMessage('');
    try {
      const request = async (name: string, id?: string) => {
        const response = await authFetch(`/api/yeoni-beauty/${name}`, { method: 'POST', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(id ? { orderId: id } : {}) });
        return response.json();
      };
      let result = await request(op, orderId);
      if (result.ok && (op === 'latest' || op === 'status') && result.state === 'completed') result = await request('read', result.orderId);
      if (String(getAuthState().user?.id || getAuthState().user?.userId || '') !== owner) return;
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

  const id = record?.orderId || initial;
  return <section className={styles.panel} aria-labelledby="beauty-owned">
    <h2 id="beauty-owned">내 뷰티 레시피</h2>
    {auth.authReady && !auth.isAuthenticated ? <a className={styles.primary} href="/login/?next=%2Fyeoni-beauty%2F">로그인하고 결과 보기</a>
      : <div className={styles.actions}>
        <button className={styles.primary} disabled={busy || !auth.authReady} onClick={() => void action(id ? 'status' : 'latest', id || undefined)}>내 뷰티 레시피 보기</button>
        {record && ['queued','generating','failed'].includes(record.state) && <>
          <button className={styles.secondary} disabled={busy} onClick={() => void action('retry', id)}>이 주문의 생성 상태 확인</button>
          <button className={styles.secondary} disabled={busy} onClick={() => void action('cancel', id)}>결과 제공 전 취소 요청</button>
        </>}
        {record && <a className={styles.textLink} href="/contact/">하자·누락 및 환급 문의</a>}
      </div>}
    <p role="status" className={styles.feedback}>{message || (busy ? '주문을 확인하고 있어요.' : labels[record?.state || ''])}</p>
    {record?.result && <>
      <BeautyResultPreview mock={false} result={record.result} />
      {confirmDelete ? <div className={styles.actions}>
        <p>개인화 입력과 결과를 삭제하면 다시 열 수 없어요. 결제 내역에서 거래는 확인할 수 있어요.</p>
        <button className={styles.secondary} disabled={busy} onClick={() => void action('erase', id)}>결과 삭제하기</button>
        <button className={styles.secondary} disabled={busy} onClick={() => setConfirmDelete(false)}>돌아가기</button>
      </div> : <button className={styles.secondary} disabled={busy} onClick={() => setConfirmDelete(true)}>내 결과 삭제</button>}
    </>}
    <a className={styles.textLink} href="/records/">보관함 열기</a>
  </section>;
}
