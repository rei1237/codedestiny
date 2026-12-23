'use client';
// '카카오톡으로 받기' — 지금 보고 있는 내 결과의 링크를 내 카카오톡 '나와의 채팅'으로 보낸다.
// 누를 때만 동작한다(자동 발송·타인 전송·광고 없음). 메시지에는 서비스 이름과 버튼만 실리고,
// 질문·본문·주문번호는 실리지 않는다. 서버 스위치(KAKAO_MEMO_SEND)가 꺼져 있으면 아무것도 그리지 않는다.
import { useEffect, useId, useState } from 'react';
import { authFetch } from '../_lib/auth-client';
import { getApiBaseUrl } from '../_lib/api-config';
import { useAuthStore } from '../_lib/auth-store';
import styles from './kakao-send-to-me.module.css';

export const KAKAO_SEND_PREVIEW = '내 카카오톡의 ‘나와의 채팅’으로 보내요. 전체 내용은 본인 확인 후 열 수 있어요.';
const OUTCOME: Record<string, string> = {
  sent: '카카오톡 ‘나와의 채팅’으로 보냈어요.',
  declined: '카카오톡 메시지 전송에 동의하지 않아 보내지 않았어요. 결과는 보관함에 그대로 있어요.',
  cancelled: '보내기를 취소했어요. 결과는 보관함에 그대로 있어요.',
  account_mismatch: '로그인한 계정과 다른 카카오 계정이라 보내지 않았어요. 가입한 카카오 계정으로 다시 시도해 주세요.',
  expired: '시간이 지나 보내지 못했어요. 다시 눌러 주세요.',
  unavailable: '지금은 이 결과를 보낼 수 없어요. 보관함에서 상태를 확인해 주세요.',
  login: '로그인한 뒤 다시 눌러 주세요.',
  disabled: '지금은 카카오톡으로 받기를 쓸 수 없어요.',
};
const FAILED = '카카오톡으로 보내지 못했어요. 잠시 뒤 다시 시도해 주세요. 결과는 보관함에 그대로 있어요.';
const REQUEST_ERROR: Record<string, string> = {
  KAKAO_NOT_LINKED: '카카오로 로그인한 계정에서만 보낼 수 있어요.',
  RESULT_NOT_READY: '완성된 결과만 보낼 수 있어요.',
  RESULT_REVOKED: '취소·환불된 결과는 보낼 수 없어요.',
  RECORD_NOT_FOUND: '이 계정에 저장된 결과만 보낼 수 있어요.',
};

export default function KakaoSendToMe({ source, id, className = '' }: { source: string; id: string; className?: string }) {
  const { isAuthenticated } = useAuthStore(), panelId = useId();
  const [state, setState] = useState<{ memo: boolean; kakaoLinked: boolean } | null>(null);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  useEffect(() => {
    const url = new URL(window.location.href), outcome = url.searchParams.get('kakaoSend');
    if (!outcome) return;
    setMessage(OUTCOME[outcome] || FAILED);
    url.searchParams.delete('kakaoSend');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);
  useEffect(() => {
    if (!isAuthenticated) { setState(null); return; }
    let cancelled = false;
    authFetch('/api/kakao-delivery/status', { cache: 'no-store' }, { retryOn401: false })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!cancelled && data) setState({ memo: data.memo === true, kakaoLinked: data.kakaoLinked === true }); })
      .catch(() => { /* 선택 기능이라 실패해도 결과 읽기를 막지 않는다. */ });
    return () => { cancelled = true; };
  }, [isAuthenticated]);
  if (!state?.memo || !source || !id) return message ? <p role="status" className={[styles.notice, className].join(' ')}>{message}</p> : null;
  const send = async () => {
    setBusy(true); setMessage('');
    try {
      const response = await authFetch('/api/kakao-delivery/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source, id }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.requestId) { setMessage(REQUEST_ERROR[data.code] || FAILED); setBusy(false); return; }
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`${getApiBaseUrl() || ''}/api/auth/oauth/kakao/start?${new URLSearchParams({ mode: 'talk-memo', delivery: data.requestId, next })}`);
    } catch { setMessage(FAILED); setBusy(false); }
  };
  return <section className={[styles.root, className].join(' ')} aria-label="카카오톡으로 받기">
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(old => !old)}>카카오톡으로 받기</button>
    {open && <div id={panelId} className={styles.panel}>
      <p>{KAKAO_SEND_PREVIEW}</p>
      <div className={styles.card} aria-label="보낼 메시지 미리보기"><strong>꿀꿀운세 · 저장해 둔 결과</strong><span>내 결과 보기</span></div>
      {state.kakaoLinked
        ? <><p className={styles.small}>보내기를 누르면 카카오톡 메시지 전송 동의를 물어봐요. 질문과 결과 내용은 메시지에 담지 않아요.</p><button type="button" className={styles.send} disabled={busy} onClick={() => void send()}>{busy ? '카카오톡으로 이동 중…' : '나에게 보내기'}</button></>
        : <p className={styles.small}>{REQUEST_ERROR.KAKAO_NOT_LINKED} 결과는 보관함에서 언제든 다시 볼 수 있어요.</p>}
    </div>}
    {message && <p role="status" className={styles.notice}>{message}</p>}
  </section>;
}
