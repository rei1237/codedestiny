'use client';
// '카카오톡으로 받기' — 지금 보고 있는 내 결과의 링크를 내 카카오톡 '나와의 채팅'으로 보낸다.
// 누를 때만 동작한다(자동 발송·타인 전송·광고 없음). 메시지에는 서비스 이름과 버튼만 실리고,
// 질문·본문·주문번호는 실리지 않는다. 서버 스위치(KAKAO_MEMO_SEND)가 꺼져 있으면 아무것도 그리지 않는다.
import { useEffect, useId, useRef, useState } from 'react';
import { authFetch, isMobileAppRuntime } from '../_lib/auth-client';
import { getApiBaseUrl } from '../_lib/api-config';
import { useAuthStore } from '../_lib/auth-store';
import styles from './kakao-send-to-me.module.css';

// 카카오톡으로 보낸다는 것을 한눈에 알 수 있게 쓰는 말풍선 심볼(노란 바탕 위 검정, 장식용).
const KakaoSymbol = () => <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" className={styles.symbol}><path fill="currentColor" d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.85 5.33 4.63 6.74l-1.07 3.93a.38.38 0 0 0 .58.42l4.7-3.12c.38.04.77.06 1.16.06 5.52 0 10-3.58 10-8.03S17.52 3 12 3z"/></svg>;

export const KAKAO_SEND_PREVIEW = '카카오톡 ‘나와의 채팅’에 결과 링크만 보내요. 30일 동안 보내신 계정으로 로그인해 열 수 있어요.';
const OUTCOME: Record<string, string> = {
  sent: '카카오톡 ‘나와의 채팅’으로 보냈어요.',
  declined: '카카오톡 메시지 전송에 동의하지 않아 보내지 않았어요. 결과는 보관함에 그대로 있어요.',
  cancelled: '보내기를 취소했어요. 결과는 보관함에 그대로 있어요.',
  account_mismatch: '로그인한 계정과 다른 카카오 계정이라 보내지 않았어요. 가입한 카카오 계정으로 다시 시도해 주세요.',
  expired: '시간이 지났거나 이미 처리한 요청이에요. 먼저 ‘나와의 채팅’을 확인해 주세요.',
  provider_error: '전송 여부를 확인하지 못했어요. 다시 보내기 전에 ‘나와의 채팅’을 확인해 주세요.',
  unavailable: '지금은 이 결과를 보낼 수 없어요. 보관함에서 상태를 확인해 주세요.',
  login: '로그인한 뒤 다시 눌러 주세요.',
  disabled: '지금은 카카오톡으로 받기를 쓸 수 없어요.',
};
const FAILED = '카카오톡으로 보내지 못했어요. 잠시 뒤 다시 시도해 주세요. 결과는 보관함에 그대로 있어요.';
const REQUEST_ERROR: Record<string, string> = {
  KAKAO_SEND_DISABLED: OUTCOME.disabled,
  KAKAO_NOT_LINKED: '카카오 계정이 연결된 계정에서만 보낼 수 있어요.',
  RESULT_NOT_READY: '완성된 결과만 보낼 수 있어요.',
  RESULT_REVOKED: '취소·환불된 결과는 보낼 수 없어요.',
  RECORD_NOT_FOUND: '이 계정에 저장된 결과만 보낼 수 있어요.',
};

type Availability = { owner: string; memo: boolean; kakaoLinked: boolean };

// 목록에서는 한 번만 조회하고 모든 행에 전달한다. 계정이 바뀌면 이전 조회를 즉시 무시한다.
export function useKakaoMemo(enabled: boolean) {
  const { isAuthenticated, user } = useAuthStore();
  const owner = enabled && isAuthenticated ? String(user?.id || user?.userId || user?._id || user?.uid || '') : '';
  const [state, setState] = useState<Availability | null>(null);
  const [outcome, setOutcome] = useState<{ owner: string; text: string } | null>(null);
  useEffect(() => {
    if (!owner) return;
    const url = new URL(window.location.href), outcome = url.searchParams.get('kakaoSend');
    if (!outcome) return;
    setOutcome({ owner, text: Object.hasOwn(OUTCOME, outcome) ? OUTCOME[outcome] : FAILED });
    url.searchParams.delete('kakaoSend');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [owner]);
  useEffect(() => {
    // OAuth starts with a browser navigation. Native bearer sessions have no web cookie.
    if (!owner || isMobileAppRuntime()) { setState(null); return; }
    let cancelled = false;
    authFetch('/api/kakao-delivery/status', { cache: 'no-store' }, { retryOn401: false })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!cancelled && data) setState({ owner, memo: data.memo === true, kakaoLinked: data.kakaoLinked === true }); })
      .catch(() => { /* 선택 기능이라 실패해도 결과 읽기를 막지 않는다. */ });
    return () => { cancelled = true; };
  }, [owner]);
  return { state: state?.owner === owner ? state : null, outcome: outcome?.owner === owner ? outcome.text : '' };
}

type SendProps = { source: string; id: string; className?: string; availability?: Availability; returnToRecords?: boolean };

export default function KakaoSendToMe(props: SendProps) {
  return props.availability ? <SendPanel {...props} state={props.availability} /> : <SingleSend {...props} />;
}

function SingleSend(props: SendProps) {
  const { state, outcome } = useKakaoMemo(true);
  return <SendPanel key={state?.owner} {...props} state={state} outcome={outcome} />;
}

function SendPanel({ source, id, className = '', availability, state, outcome = '', returnToRecords = false }: SendProps & { state: Availability | null; outcome?: string }) {
  const panelId = useId();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const pending = useRef(false);
  const message = error || outcome;
  useEffect(() => {
    if (!busy) return;
    const reset = () => { pending.current = false; setBusy(false); };
    window.addEventListener('pageshow', reset);
    return () => { window.removeEventListener('pageshow', reset); pending.current = false; };
  }, [busy, source, id]);
  if (!state?.memo || !source || !id) return message ? <p role="status" className={[styles.notice, className].join(' ')}>{message}</p> : null;
  const send = async () => {
    if (pending.current || !state.kakaoLinked) return;
    pending.current = true;
    setBusy(true); setError('');
    try {
      const response = await authFetch('/api/kakao-delivery/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source, id, sendToMe: true }) });
      const data = await response.json().catch(() => ({}));
      if (!pending.current) return;
      if (!response.ok || !/^[a-f0-9]{32}$/.test(data?.requestId || '')) {
        setError(response.status === 429 ? '요청이 많아요. 잠시 후 다시 시도해 주세요.' : response.status === 401 ? OUTCOME.login : REQUEST_ERROR[data?.code] || FAILED);
        pending.current = false; setBusy(false); return;
      }
      // OAuth state에 검색어와 결제 복귀 파라미터를 복사하지 않는다.
      const next = returnToRecords ? '/records/'
        : availability ? (new URLSearchParams(window.location.search).get('source') === 'yeongnyangi' ? '/records/?source=yeongnyangi' : '/records/')
        : source === 'yeongnyangi' ? `/yeongnyangi/result/?id=${encodeURIComponent(id)}` : `/records/view/?${new URLSearchParams({ source, id })}`;
      window.location.assign(`${getApiBaseUrl() || ''}/api/auth/oauth/kakao/start?${new URLSearchParams({ mode: 'talk-memo', delivery: data.requestId, next })}`);
    } catch { pending.current = false; setError(FAILED); setBusy(false); }
  };
  return <section className={[styles.root, returnToRecords ? styles.reader : '', className].join(' ')} aria-label="카카오톡으로 받기">
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(old => !old)}><KakaoSymbol />카카오톡으로 받기</button>
    {open && <div id={panelId} className={styles.panel}>
      <p>{KAKAO_SEND_PREVIEW}</p>
      <div className={styles.card} aria-label="보낼 메시지 미리보기"><strong>꿀꿀운세 · 저장해 둔 결과</strong><span>내 결과 보기</span></div>
      {state.kakaoLinked
        ? <><p className={styles.small}>처음에는 카카오톡 메시지 전송 동의가 필요해요. 질문과 결과 내용은 메시지에 담지 않아요.</p><button type="button" className={styles.send} disabled={busy} onClick={() => void send()}><KakaoSymbol />{busy ? '카카오톡으로 이동 중…' : '나에게 보내기'}</button></>
        : <p className={styles.small}>{REQUEST_ERROR.KAKAO_NOT_LINKED} 지금 계정과 같은 이메일을 쓰는 카카오 계정으로 로그인하면 자동으로 연결돼요.</p>}
    </div>}
    {message && <p role="status" className={styles.notice}>{message}</p>}
  </section>;
}
