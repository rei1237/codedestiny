'use client';
// '카카오톡으로 받기' — 지금 보고 있는 내 결과의 링크를 내 카카오톡 '나와의 채팅'으로 보낸다.
// 누를 때만 동작한다(자동 발송·타인 전송·광고 없음). 메시지에는 서비스 이름과 버튼만 실리고,
// 질문·본문·주문번호는 실리지 않는다. 서버 스위치(KAKAO_MEMO_SEND)가 꺼져 있으면 아무것도 그리지 않는다.
import { useEffect, useId, useRef, useState } from 'react';
import { authFetch, isMobileAppRuntime } from '../_lib/auth-client';
import { getApiBaseUrl } from '../_lib/api-config';
import { useAuthStore } from '../_lib/auth-store';
import styles from './kakao-send-to-me.module.css';

export const KAKAO_SEND_PREVIEW = '카카오톡 ‘나와의 채팅’에 결과 링크만 보내요. 질문과 결과 내용은 담지 않아요.';
const OPEN_RULE = '받은 링크는 30일 동안 지금 계정으로 로그인해 열 수 있어요.';
const KakaoMark = () => <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden focusable="false"><path fill="currentColor" d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9l-.9 3.3c-.1.4.3.7.6.5l3.9-2.6c.4 0 .8.1 1.2.1 5 0 9-3.1 9-7.2S17 4 12 4z" /></svg>;
const OUTCOME: Record<string, string> = {
  sent: '카카오톡 ‘나와의 채팅’으로 보냈어요.',
  declined: '카카오톡 메시지 전송에 동의하지 않아 보내지 않았어요. 결과는 보관함에 그대로 있어요.',
  cancelled: '보내기를 취소했어요. 결과는 보관함에 그대로 있어요.',
  account_mismatch: '이 계정에 연결된 카카오 계정과 달라 보내지 않았어요. 연결된 카카오 계정으로 카카오톡에 로그인한 뒤 다시 시도해 주세요.',
  expired: '시간이 지났거나 이미 처리한 요청이에요. 먼저 ‘나와의 채팅’을 확인해 주세요.',
  provider_error: '전송 여부를 확인하지 못했어요. 다시 보내기 전에 ‘나와의 채팅’을 확인해 주세요.',
  unavailable: '지금은 이 결과를 보낼 수 없어요. 보관함에서 상태를 확인해 주세요.',
  login: '로그인한 뒤 다시 눌러 주세요.',
  disabled: '지금은 카카오톡으로 받기를 쓸 수 없어요.',
  notice_on: '신청했어요. 상담이 완성되면 카카오톡 ‘나와의 채팅’으로 한 번 알려 드릴게요.',
};
const FAILED = '카카오톡으로 보내지 못했어요. 잠시 뒤 다시 시도해 주세요. 결과는 보관함에 그대로 있어요.';
const REQUEST_ERROR: Record<string, string> = {
  KAKAO_SEND_DISABLED: OUTCOME.disabled,
  RESULT_NOT_READY: '완성된 결과만 보낼 수 있어요.',
  RESULT_REVOKED: '취소·환불된 결과는 보낼 수 없어요.',
  RECORD_NOT_FOUND: '이 계정에 저장된 결과만 보낼 수 있어요.',
};

type Availability = { owner: string; memo: boolean; kakaoLinked: boolean; completionNotice?: boolean };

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
      .then(data => { if (!cancelled && data) setState({ owner, memo: data.memo === true, kakaoLinked: data.kakaoLinked === true, completionNotice: data.completionNotice === true }); })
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

// 상담 완성 알림 신청. 아직 만들어지는 상담에만 보이고, 서버 스위치가 켜져 있을 때만(completionNotice) 그린다.
// 바로 보내기와 같은 카카오 동의(talk_message)를 받아, 완성되면 '나와의 채팅'으로 한 번 보낸다. 질문·결과 내용은 담지 않는다.
// 동의 결과(notice_on 등)는 보관함 맨 위 문구(useKakaoMemo 의 outcome)로 돌아온다.
const NOTICE_ERROR: Record<string, string> = {
  ALREADY_REQUESTED: '이미 알림을 신청한 상담이에요. 완성되면 카카오톡으로 알려 드릴게요.',
  ALREADY_DELIVERED: '이미 완성된 상담이에요. 보관함에서 바로 열어 보세요.',
  RECORD_NOT_FOUND: '이 계정에 저장된 상담만 알림을 신청할 수 있어요.',
  KAKAO_NOTICE_DISABLED: '지금은 완료 알림을 신청할 수 없어요.',
};
export function KakaoCompletionNotice({ source, id, className = '', availability }: { source: string; id: string; className?: string; availability: Availability | null }) {
  const panelId = useId();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    // 동의 화면에서 뒤로 돌아오면(bfcache) 버튼을 다시 쓸 수 있게 한다.
    if (!busy) return;
    const reset = () => setBusy(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, [busy]);
  if (!availability?.completionNotice || !source || !id) return null;
  const request = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const response = await authFetch('/api/kakao-delivery/completion-notice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source, id }) });
      const data = await response.json().catch(() => ({}));
      if (response.ok && /^[a-f0-9]{32}$/.test(data?.requestId || '')) {
        const next = new URLSearchParams(window.location.search).get('source') === 'yeongnyangi' ? '/records/?source=yeongnyangi' : '/records/';
        window.location.assign(`${getApiBaseUrl() || ''}/api/auth/oauth/kakao/start?${new URLSearchParams({ mode: 'talk-memo', notice: data.requestId, next })}`);
        return;
      }
      setError(response.status === 429 ? '요청이 많아요. 잠시 후 다시 시도해 주세요.' : response.status === 401 ? OUTCOME.login : NOTICE_ERROR[data?.code] || '알림을 신청하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    } catch { setError('알림을 신청하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
    setBusy(false);
  };
  return <section className={[styles.root, className].join(' ')} aria-label="완성되면 카카오톡 알림 받기">
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(old => !old)}><KakaoMark />완성되면 카카오톡 알림 받기<span className={styles.chevron} aria-hidden /></button>
    {open && <div id={panelId} className={styles.panel}>
      <p className={styles.lead}>상담이 완성되면 카카오톡 ‘나와의 채팅’으로 알림을 한 번 보내요. 질문과 결과 내용은 담지 않아요.</p>
      <p className={styles.small}>다음 화면에서 카카오톡 메시지 전송에 동의하면 신청돼요. 동의 정보는 이 알림을 보내는 데만 쓰고 보낸 뒤 바로 지워요. 6시간 안에 완성되지 않으면 보내지 않아요. 알림을 받지 않아도 완성된 상담은 보관함에 그대로 있어요. <a href="/privacy-policy/">개인정보처리방침</a></p>
      <button type="button" className={styles.send} disabled={busy} onClick={() => void request()}><KakaoMark />{busy ? '카카오로 이동하는 중…' : '카카오 동의하고 알림 신청하기'}</button>
    </div>}
    {error && <p role="status" className={styles.notice}>{error}</p>}
  </section>;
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
    if (pending.current) return;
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
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(old => !old)}><KakaoMark />카카오톡으로 받기<span className={styles.chevron} aria-hidden /></button>
    {open && <div id={panelId} className={styles.panel}>
      <p className={styles.lead}>{KAKAO_SEND_PREVIEW}</p>
      <div className={styles.card} aria-label="보낼 메시지 미리보기"><em>미리보기</em><strong>꿀꿀운세 · 저장해 둔 결과</strong><span>내 결과 보기</span></div>
      <p className={styles.small}>{state.kakaoLinked
        ? `처음 한 번만 카카오톡 메시지 전송 동의가 필요해요. ${OPEN_RULE}`
        : `카카오로 가입하지 않았어도 받을 수 있어요. 다음 화면에서 로그인한 카카오톡으로 보내고, 계정은 연결하지 않아요. ${OPEN_RULE}`}</p>
      <button type="button" className={styles.send} disabled={busy} onClick={() => void send()}><KakaoMark />{busy ? '카카오톡으로 이동 중…' : '나에게 보내기'}</button>
      <a className={styles.guide} href="/channel/#kakao-guide">받는 방법 그림으로 보기</a>
    </div>}
    {message && <p role="status" className={styles.notice}>{message}</p>}
  </section>;
}
